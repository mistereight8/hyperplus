package hub

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Config del Hub. Nessun segreto ha un valore predefinito nel codice.
type Config struct {
	DataDir    string // archivio cifrato
	DataKey    []byte // 32 byte, da file montato a parte
	VAPID      *VAPID // nil: notifiche disattivate
	ShowSender bool   // nome del mittente sulla schermata bloccata (C11)
	ShowText   bool   // testo nella notifica, cifrato per il solo telefono (lettura fuori dallo studio)
	MaxFile    int64  // byte
	AppDir     string // file della PWA serviti su "/", facoltativo
	GameDir    string // gioco per il telefono servito su "/nfc/", facoltativo
	Now        func() time.Time
	PushClient *http.Client  // sostituibile nei test
	PollWait   time.Duration // attesa massima del long-poll dei Mac
	FileTTL    time.Duration // per quanto il NAS tiene un allegato caricato a richiesta (24 h)
}

type Hub struct {
	cfg    Config
	store  *Store
	pair   *pairing
	push   *Pusher
	tagKey []byte

	nmu    sync.Mutex
	nonces map[string]int64
	waits  map[string]chan struct{}

	pushQ chan pushJob
	wg    sync.WaitGroup

	fmu         sync.Mutex
	fileReq     map[string]int64 // allegati chiesti dal telefono al Mac del mittente (id -> ms)
	asks        *asks            // domande dei telefoni ai Mac, solo in memoria
	enrollUntil int64            // finestra di associazione automatica dei Mac aperta dall'amministratore (ms)
	done        chan struct{}
}

type pushJob struct {
	device  string
	payload []byte
	urgency string
}

func New(cfg Config) (*Hub, error) {
	if cfg.Now == nil {
		cfg.Now = time.Now
	}
	if cfg.MaxFile == 0 {
		cfg.MaxFile = 200 << 20
	}
	if cfg.PollWait == 0 {
		cfg.PollWait = 25 * time.Second
	}
	if cfg.FileTTL == 0 {
		cfg.FileTTL = 24 * time.Hour
	}
	seal, err := NewSealer(cfg.DataKey)
	if err != nil {
		return nil, err
	}
	st, err := OpenStore(cfg.DataDir, seal)
	if err != nil {
		return nil, err
	}
	h := &Hub{cfg: cfg, store: st, pair: newPairing(cfg.Now), nonces: map[string]int64{}, waits: map[string]chan struct{}{},
		tagKey: hkdfExpand(hkdfExtract(nil, cfg.DataKey), []byte("hyperplus connect tag"), 32), pushQ: make(chan pushJob, 1000),
		fileReq: map[string]int64{}, asks: newAsks(), done: make(chan struct{})}
	h.ExpireFiles()
	h.wg.Add(1)
	go func() {
		defer h.wg.Done()
		t := time.NewTicker(time.Hour)
		defer t.Stop()
		for {
			select {
			case <-t.C:
				h.ExpireFiles()
			case <-h.done:
				return
			}
		}
	}()
	if cfg.VAPID != nil {
		h.push = &Pusher{V: cfg.VAPID, Client: cfg.PushClient, Now: cfg.Now}
		h.wg.Add(1)
		go h.pushWorker()
	}
	return h, nil
}

// Close attende l'invio delle notifiche in coda.
func (h *Hub) Close() {
	close(h.done)
	close(h.pushQ)
	h.wg.Wait()
}

// ---------- Allegati a richiesta ----------
// Gli allegati restano sul Mac di chi li manda. Il NAS ne riceve uno solo quando un telefono lo chiede,
// e lo cancella dopo FileTTL. Tra Mac i file non passano mai dal Hub.

const fileReqWindow = 30 * time.Minute

// pendingTTL: attesa massima di un file mandato dal telefono finché il Mac di chi l'ha mandato non lo scarica.
const pendingTTL = 30 * 24 * time.Hour

// requestFile chiede il file al Mac del mittente (al massimo una volta ogni 2 minuti per allegato).
func (h *Hub) requestFile(m Message) bool {
	now := h.cfg.Now().UnixMilli()
	h.fmu.Lock()
	last := h.fileReq[m.ID]
	if now-last < int64(2*time.Minute/time.Millisecond) {
		h.fmu.Unlock()
		h.store.mu.Lock()
		online := h.store.hasMacLocked(m.From)
		h.store.mu.Unlock()
		return online
	}
	h.fileReq[m.ID] = now
	h.fmu.Unlock()
	h.store.mu.Lock()
	online := h.store.hasMacLocked(m.From)
	if online {
		h.store.enqueueLocked(m.From, Event{Type: "fileRequest", Conv: m.Conv, IDs: []string{m.ID}})
		h.store.saveLocked()
	}
	h.store.mu.Unlock()
	if online {
		h.wake(m.From)
	}
	return online
}

func (h *Hub) fileRequested(id string) bool {
	h.fmu.Lock()
	defer h.fmu.Unlock()
	t, ok := h.fileReq[id]
	return ok && h.cfg.Now().UnixMilli()-t < int64(fileReqWindow/time.Millisecond)
}

// ExpireFiles cancella gli allegati caricati da più di FileTTL.
func (h *Hub) ExpireFiles() {
	limit := h.cfg.Now().Add(-h.cfg.FileTTL)
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	for conv, msgs := range h.store.msgs {
		for i := range msgs {
			f := msgs[i].File
			if f == nil || !f.Stored {
				continue
			}
			p := filePath(h.store.dir, msgs[i].ID)
			st, err := os.Stat(p)
			lim := limit
			if isMember(h.store.st.Pending[msgs[i].ID], msgs[i].From) {
				// mandato dal telefono e non ancora scaricato dal Mac di chi l'ha mandato (spento nel fine settimana, ferie):
				// è l'unica copia fuori dal telefono, si tiene più a lungo
				lim = h.cfg.Now().Add(-pendingTTL)
			}
			if err != nil || st.ModTime().Before(lim) {
				os.Remove(p)
				delete(h.store.st.Pending, msgs[i].ID)
				h.store.msgs[conv][i].File.Stored = false
			}
		}
	}
}

// ---------- HTTP ----------

func (h *Hub) Handler() http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("/v1/caps", h.caps)
	m.HandleFunc("/v1/pair/claim", h.pairClaim)
	m.HandleFunc("/v1/pair/status", h.pairStatus)
	m.HandleFunc("/v1/pair/start", h.authed("mac", h.pairStart))
	m.HandleFunc("/v1/pair/decide", h.authed("mac", h.pairDecide))
	m.HandleFunc("/v1/devices", h.authed("mac", h.devices))
	m.HandleFunc("/v1/device/revoke", h.authed("mac", h.revoke))
	m.HandleFunc("/v1/mac/forward", h.authed("mac", h.macForward))
	m.HandleFunc("/v1/mac/file", h.authed("mac", h.macFile))
	m.HandleFunc("/v1/mac/read", h.authed("mac", h.macRead))
	m.HandleFunc("/v1/mac/inbox", h.authed("mac", h.macInbox))
	m.HandleFunc("/v1/mac/answer", h.authed("mac", h.macAnswer))
	m.HandleFunc("/v1/mac/notify", h.authed("mac", h.macNotify))
	m.HandleFunc("/v1/ask", h.authed("phone", h.phoneAsk))
	m.HandleFunc("/v1/mac/phones", h.authed("mac", h.macPhones))
	m.HandleFunc("/v1/push/subscribe", h.authed("phone", h.subscribe))
	m.HandleFunc("/v1/send", h.authed("phone", h.phoneSend))
	m.HandleFunc("/v1/read", h.authed("phone", h.phoneRead))
	m.HandleFunc("/v1/upload", h.authed("phone", h.phoneUpload))
	m.HandleFunc("/v1/convs", h.authed("", h.convs))
	m.HandleFunc("/v1/messages", h.authed("", h.messages))
	m.HandleFunc("/v1/file", h.authed("", h.file))
	if h.cfg.GameDir != "" {
		m.Handle("/nfc/", h.game())
	}
	if h.cfg.AppDir != "" {
		m.Handle("/", noCacheSW(http.FileServer(http.Dir(h.cfg.AppDir))))
	}
	return secureHeaders(m)
}

func secureHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Strict-Transport-Security", "max-age=31536000")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Frame-Options", "DENY")
		if strings.HasPrefix(r.URL.Path, "/v1/") {
			w.Header().Set("Cache-Control", "no-store")
		} else if strings.HasPrefix(r.URL.Path, "/nfc/") {
			// Solo il gioco può scrivere stili in linea e usare immagini e suoni creati in pagina; i programmi restano file del Hub.
			w.Header().Set("Content-Security-Policy", "default-src 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "+
				"script-src 'self'; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
		} else {
			w.Header().Set("Content-Security-Policy", "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self'; "+
				"script-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
		}
		next.ServeHTTP(w, r)
	})
}

func noCacheSW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "sw.js") {
			w.Header().Set("Cache-Control", "no-cache")
		}
		next.ServeHTTP(w, r)
	})
}

type httpErr struct {
	code int
	msg  string
}

func (e httpErr) Error() string { return e.msg }

func fail(w http.ResponseWriter, code int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(map[string]string{"error": msg})
}

func ok(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(v)
}

func readJSON(r *http.Request, body []byte, v any) error {
	if err := json.Unmarshal(body, v); err != nil {
		return httpErr{400, "JSON non valido"}
	}
	return nil
}

// ---------- Richieste firmate ----------
//
// Intestazioni: X-HP-Device, X-HP-Time (ms), X-HP-Nonce (base64url, 16 byte), X-HP-Body (sha256 esadecimale del corpo),
// X-HP-Sig (base64url, r||s oppure DER). Testo firmato:
//   "HP1\n" + metodo + "\n" + percorso?query + "\n" + time + "\n" + nonce + "\n" + body
// Finestra di 60 s; ogni nonce vale una volta sola.

const (
	sigWindow  = 60 * time.Second
	maxJSON    = 1 << 20
	headerAuth = "HP1"
)

func CanonicalRequest(method, uri, ts, nonce, bodyHash string) []byte {
	return []byte(headerAuth + "\n" + method + "\n" + uri + "\n" + ts + "\n" + nonce + "\n" + bodyHash)
}

type authedFn func(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error

// authed verifica la firma. kind "" = qualunque dispositivo attivo. Per /v1/mac/file il corpo non viene letto
// qui: lo legge il gestore in streaming e ne controlla l'hash dichiarato.
func (h *Hub) authed(kind string, fn authedFn) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		d, err := h.verify(r)
		if err != nil {
			fail(w, 401, err.Error())
			return
		}
		if kind != "" && d.Kind != kind {
			fail(w, 403, "operazione non consentita a questo dispositivo")
			return
		}
		var body []byte
		if r.URL.Path != "/v1/mac/file" && r.URL.Path != "/v1/upload" {
			limit := maxJSON
			if r.URL.Path == "/v1/mac/answer" {
				limit = maxAnswer
			}
			body, err = io.ReadAll(io.LimitReader(r.Body, int64(limit)+1))
			if err != nil || len(body) > limit {
				fail(w, 413, "richiesta troppo grande")
				return
			}
			sum := sha256.Sum256(body)
			if !hmac.Equal([]byte(hex.EncodeToString(sum[:])), []byte(r.Header.Get("X-HP-Body"))) {
				fail(w, 401, "corpo non corrispondente alla firma")
				return
			}
		}
		h.store.mu.Lock()
		if dd := h.store.st.Devices[d.ID]; dd != nil {
			dd.LastSeen = h.cfg.Now().UnixMilli()
		}
		h.store.mu.Unlock()
		if err := fn(w, r, d, body); err != nil {
			var he httpErr
			if errors.As(err, &he) {
				fail(w, he.code, he.msg)
			} else {
				log.Printf("errore interno su %s: %v", r.URL.Path, err)
				fail(w, 500, "errore interno")
			}
		}
	}
}

func (h *Hub) verify(r *http.Request) (*Device, error) {
	id, ts, nonce := r.Header.Get("X-HP-Device"), r.Header.Get("X-HP-Time"), r.Header.Get("X-HP-Nonce")
	bh, sigS := r.Header.Get("X-HP-Body"), r.Header.Get("X-HP-Sig")
	if id == "" || ts == "" || nonce == "" || len(bh) != 64 || sigS == "" {
		return nil, errors.New("firma mancante")
	}
	t, err := strconv.ParseInt(ts, 10, 64)
	if err != nil {
		return nil, errors.New("ora non valida")
	}
	now := h.cfg.Now()
	if d := now.Sub(time.UnixMilli(t)); d > sigWindow || d < -sigWindow {
		return nil, errors.New("ora fuori tolleranza: controlla l'orologio del dispositivo")
	}
	if nb, err := unb64u(nonce); err != nil || len(nb) < 12 || len(nb) > 32 {
		return nil, errors.New("nonce non valido")
	}
	sig, err := unb64u(sigS)
	if err != nil {
		return nil, errors.New("firma non valida")
	}
	h.store.mu.Lock()
	dv := h.store.st.Devices[id]
	var d Device
	if dv != nil {
		d = *dv
	}
	h.store.mu.Unlock()
	if dv == nil {
		return nil, errors.New("dispositivo sconosciuto o revocato")
	}
	pk, err := ParsePublicKey(d.Pub)
	if err != nil {
		return nil, err
	}
	if !VerifySig(pk, CanonicalRequest(r.Method, r.URL.RequestURI(), ts, nonce, bh), sig) {
		return nil, errors.New("firma non valida")
	}
	h.nmu.Lock()
	defer h.nmu.Unlock()
	exp := now.Add(2 * sigWindow).UnixMilli()
	for n, e := range h.nonces {
		if e < now.UnixMilli() {
			delete(h.nonces, n)
		}
	}
	key := id + "/" + nonce
	if _, seen := h.nonces[key]; seen {
		return nil, errors.New("richiesta ripetuta")
	}
	h.nonces[key] = exp
	return &d, nil
}

// ---------- Pubblici ----------

func (h *Hub) caps(w http.ResponseWriter, r *http.Request) {
	out := map[string]any{"proto": ProtoVersion, "capabilities": Capabilities}
	if h.cfg.VAPID != nil {
		out["vapid"] = h.cfg.VAPID.PublicKey()
	}
	ok(w, out)
}

func (h *Hub) pairClaim(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		fail(w, 405, "serve POST")
		return
	}
	var in struct {
		Code       string `json:"code"`
		Pub        string `json:"pub"`
		Name       string `json:"name"`
		Person     string `json:"person"`     // solo Mac: id del Mac in Hyper+
		PersonName string `json:"personName"` // solo Mac
	}
	body, _ := io.ReadAll(io.LimitReader(r.Body, 8192))
	if json.Unmarshal(body, &in) != nil || (len(in.Code) != 6 && !(in.Code == "" && in.Person != "")) {
		fail(w, 400, "richiesta non valida")
		return
	}
	if in.Code == "" {
		h.enrollMacInWindow(w, in.Pub, clip(in.Name, 60), in.Person, clip(in.PersonName, 60))
		return
	}
	pub, err := unb64u(in.Pub)
	if err != nil {
		fail(w, 400, "chiave non valida")
		return
	}
	if _, err := ParsePublicKey(pub); err != nil {
		fail(w, 400, err.Error())
		return
	}
	if pk, _ := ParsePublicKey(pub); pk != nil {
		pub = pubRaw(pk)
	}
	req, err := h.pair.claim(in.Code, pub, clip(in.Name, 60))
	if err != nil {
		fail(w, 403, err.Error())
		return
	}
	if req.Kind == "mac" {
		// Codice emesso dall'amministratore sul NAS: vale già come conferma.
		if in.Person == "" || len(in.Person) > 100 {
			h.pair.decide(req.Owner, req.ID, false)
			fail(w, 400, "manca l'id del Mac")
			return
		}
		h.pair.mu.Lock()
		h.pair.reqs[req.ID].Owner = in.Person
		h.pair.mu.Unlock()
		if _, err := h.finishPair(in.Person, req.ID, true, clip(in.PersonName, 60)); err != nil {
			fail(w, 500, "errore interno")
			return
		}
	} else {
		h.store.mu.Lock()
		cp := *req
		h.store.enqueueLocked(req.Owner, Event{Type: "pair", Pair: &cp})
		err := h.store.saveLocked()
		h.store.mu.Unlock()
		if err != nil {
			fail(w, 500, "errore interno")
			return
		}
		h.wake(req.Owner)
	}
	ok(w, map[string]any{"pairId": req.ID, "fingerprint": req.Fingerprint})
}

// enrollMacInWindow: durante la finestra aperta con "hubd enroll-open" un Mac si associa da solo, senza codice,
// ma solo per una persona che non ha ancora un Mac associato (un Mac esistente non si sostituisce così).
func (h *Hub) enrollMacInWindow(w http.ResponseWriter, pubS, name, person, personName string) {
	h.fmu.Lock()
	open := h.cfg.Now().UnixMilli() < h.enrollUntil
	h.fmu.Unlock()
	if !open {
		fail(w, 403, "associazione automatica dei Mac chiusa")
		return
	}
	if len(person) > 100 {
		fail(w, 400, "id del Mac non valido")
		return
	}
	pub, err := unb64u(pubS)
	if err != nil {
		fail(w, 400, "chiave non valida")
		return
	}
	pk, err := ParsePublicKey(pub)
	if err != nil {
		fail(w, 400, err.Error())
		return
	}
	h.store.mu.Lock()
	taken := h.store.hasMacLocked(person)
	h.store.mu.Unlock()
	if taken {
		fail(w, 409, "questa persona ha già un Mac associato: serve un codice dal NAS")
		return
	}
	req, _ := h.pair.start(person, "mac")
	h.pair.mu.Lock()
	r := h.pair.reqs[req.ID]
	r.State, r.pub, r.DeviceName, r.Fingerprint, r.device, r.code = "claimed", pubRaw(pk), name, Fingerprint(pubRaw(pk)), randID(), ""
	h.pair.mu.Unlock()
	if _, err := h.finishPair(person, req.ID, true, personName); err != nil {
		fail(w, 500, "errore interno")
		return
	}
	ok(w, map[string]any{"pairId": req.ID, "fingerprint": Fingerprint(pubRaw(pk))})
}

func (h *Hub) macPhones(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	set := map[string]bool{}
	for _, x := range h.store.st.Devices {
		if x.Kind == "phone" {
			set[x.Owner] = true
		}
	}
	out := []string{}
	for p := range set {
		out = append(out, p)
	}
	sort.Strings(out)
	ok(w, map[string]any{"persons": out, "maxFile": h.cfg.MaxFile})
	return nil
}

func (h *Hub) pairStatus(w http.ResponseWriter, r *http.Request) {
	req := h.pair.get(r.URL.Query().Get("id"))
	if req == nil {
		fail(w, 404, "associazione non trovata o scaduta")
		return
	}
	out := map[string]any{"state": req.State}
	if req.State == "done" {
		out["device"] = req.device
		out["owner"] = req.Owner
		h.pair.mu.Lock()
		delete(h.pair.reqs, req.ID)
		h.pair.mu.Unlock()
	}
	ok(w, out)
}

// finishPair crea il dispositivo quando l'associazione è confermata.
func (h *Hub) finishPair(owner, id string, accept bool, personName string) (*PairReq, error) {
	req, err := h.pair.decide(owner, id, accept)
	if err != nil {
		return nil, httpErr{404, err.Error()}
	}
	if !accept {
		return req, nil
	}
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	if req.Kind == "mac" {
		p := h.store.st.Persons[owner]
		if p == nil {
			p = &Person{ID: owner}
			h.store.st.Persons[owner] = p
		}
		if personName != "" {
			p.Name = personName
		}
		// Un Mac nuovo per la stessa persona sostituisce il precedente.
		for did, d := range h.store.st.Devices {
			if d.Owner == owner && d.Kind == "mac" {
				delete(h.store.st.Devices, did)
			}
		}
	}
	h.store.st.Devices[req.device] = &Device{ID: req.device, Owner: owner, Name: req.DeviceName, Kind: req.Kind,
		Pub: req.pub, Created: h.cfg.Now().UnixMilli()}
	return req, h.store.saveLocked()
}

// ---------- Mac ----------

func (h *Hub) pairStart(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	req, code := h.pair.start(d.Owner, "phone")
	ok(w, map[string]any{"pairId": req.ID, "code": code, "expires": req.Expires})
	return nil
}

func (h *Hub) pairDecide(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in struct {
		PairID string `json:"pairId"`
		Accept bool   `json:"accept"`
	}
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	req, err := h.finishPair(d.Owner, in.PairID, in.Accept, "")
	if err != nil {
		return err
	}
	ok(w, map[string]any{"state": req.State, "device": req.device})
	return nil
}

func (h *Hub) devices(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	var out []map[string]any
	for _, x := range h.store.st.Devices {
		if x.Owner == d.Owner {
			out = append(out, map[string]any{"id": x.ID, "name": x.Name, "kind": x.Kind, "created": x.Created,
				"lastSeen": x.LastSeen, "fingerprint": Fingerprint(x.Pub), "push": x.Sub != nil})
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i]["created"].(int64) < out[j]["created"].(int64) })
	ok(w, map[string]any{"devices": out})
	return nil
}

func (h *Hub) revoke(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in struct {
		Device string `json:"device"`
	}
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	x := h.store.st.Devices[in.Device]
	if x == nil || x.Owner != d.Owner || x.Kind != "phone" {
		return httpErr{404, "dispositivo non trovato"}
	}
	delete(h.store.st.Devices, in.Device)
	ok(w, map[string]any{"revoked": in.Device})
	return h.store.saveLocked()
}

type forwardIn struct {
	ID       string   `json:"id"`
	Conv     string   `json:"conv"`
	Members  []string `json:"members"`  // per i gruppi: elenco aggiornato dei membri
	ConvName string   `json:"convName"` // per i gruppi: nome visualizzato
	FromName string   `json:"fromName"`
	Kind     string   `json:"kind"`
	Text     string   `json:"text"`
	File     *FileRef `json:"file"`
	Date     int64    `json:"date"`
	ReplyTo  string   `json:"replyTo"`
	Quote    string   `json:"quote"`
	QuoteOf  string   `json:"quoteOf"`
	Op       string   `json:"op"`
	Ref      string   `json:"ref"`
	On       bool     `json:"on"`
}

// optRef: id facoltativo (vuoto o UUID valido).
func optRef(s string) bool { return s == "" || validUUID(s) }

// macForward: il Mac mittente inoltra al Hub ciò che ha inviato in LAN (C2).
func (h *Hub) macForward(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in forwardIn
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	if !validUUID(in.ID) || !validConv(in.Conv) {
		return httpErr{400, "id o conversazione non validi"}
	}
	if !kindAllowed(in.Kind) {
		return httpErr{422, "tipo non supportato in Connect v1: " + in.Kind}
	}
	if len(in.Text) > 64<<10 {
		return httpErr{413, "testo troppo lungo"}
	}
	h.store.mu.Lock()
	if in.Conv[:2] == "g:" && len(in.Members) > 0 {
		c := h.store.st.Convs[in.Conv]
		if c == nil {
			c = &Conv{ID: in.Conv}
			h.store.st.Convs[in.Conv] = c
		}
		c.Members = uniq(in.Members)
		if n := clip(in.ConvName, 80); n != "" {
			c.Name = n
		}
	}
	members := h.store.membersLocked(in.Conv)
	h.store.mu.Unlock()
	if !isMember(members, d.Owner) {
		return httpErr{403, "il mittente non fa parte della conversazione"}
	}
	if in.File != nil {
		in.File = &FileRef{Name: clip(in.File.Name, 255), Size: in.File.Size, SHA256: in.File.SHA256}
	}
	if !optRef(in.ReplyTo) || !optRef(in.QuoteOf) {
		return httpErr{400, "riferimento non valido"}
	}
	m := Message{ID: in.ID, Conv: in.Conv, From: d.Owner, FromName: clip(in.FromName, 60), Kind: in.Kind, Text: in.Text,
		File: in.File, Date: in.Date, Via: "mac", ReplyTo: in.ReplyTo, Quote: clip(in.Quote, 300), QuoteOf: in.QuoteOf,
		Op: in.Op, Ref: in.Ref, On: in.On}
	saved, err := h.deliver(m)
	if err != nil {
		return err
	}
	ok(w, map[string]any{"seq": saved.Seq})
	return nil
}

// macFile: il Mac carica il contenuto di un allegato già inoltrato (scaricabile poi solo in LAN dal telefono).
func (h *Hub) macFile(w http.ResponseWriter, r *http.Request, d *Device, _ []byte) error {
	if r.Method != "PUT" {
		return httpErr{405, "serve PUT"}
	}
	id := r.URL.Query().Get("id")
	h.store.mu.Lock()
	ref, ok1 := h.store.st.Seen[id]
	h.store.mu.Unlock()
	if !ok1 {
		return httpErr{404, "messaggio sconosciuto"}
	}
	conv, seq := splitRef(ref)
	h.store.mu.Lock()
	m, found := h.store.atLocked(conv, seq)
	h.store.mu.Unlock()
	if !found {
		return httpErr{404, "messaggio sconosciuto"}
	}
	if m.From != d.Owner || m.Kind != KindFile || m.File == nil {
		return httpErr{403, "allegato non tuo"}
	}
	if !h.fileRequested(id) {
		return httpErr{409, "allegato non richiesto: il Mac lo carica solo quando un telefono lo chiede"}
	}
	size, sum, err := writeFile(h.store.dir, h.store.seal, id, r.Body, h.cfg.MaxFile)
	if err != nil {
		os.Remove(filePath(h.store.dir, id))
		return httpErr{413, err.Error()}
	}
	if sum != r.Header.Get("X-HP-Body") || (m.File.SHA256 != "" && m.File.SHA256 != sum) {
		os.Remove(filePath(h.store.dir, id))
		return httpErr{400, "contenuto non corrispondente all'hash firmato"}
	}
	h.store.mu.Lock()
	if x, ok := h.store.atLocked(conv, seq); ok && x.File != nil {
		x.File.Stored = true
		x.File.Size = size
	}
	h.store.mu.Unlock()
	h.fmu.Lock()
	delete(h.fileReq, id)
	h.fmu.Unlock()
	ok(w, map[string]any{"size": size, "sha256": sum})
	return nil
}

// macRead: letto sul Mac → il telefono della stessa persona non lo segna più come nuovo.
func (h *Hub) macRead(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in struct {
		IDs []string `json:"ids"`
	}
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	h.store.mu.Lock()
	upd := map[string]int64{}
	for _, id := range in.IDs {
		if ref, ok := h.store.st.Seen[id]; ok {
			c, s := splitRef(ref)
			if isMember(h.store.membersLocked(c), d.Owner) && int64(s) > upd[c] {
				upd[c] = int64(s)
			}
		}
	}
	for _, x := range h.store.st.Devices {
		if x.Owner == d.Owner && x.Kind == "phone" {
			for c, s := range upd {
				if x.Read == nil {
					x.Read = map[string]int64{}
				}
				if s > x.Read[c] {
					x.Read[c] = s
				}
			}
		}
	}
	err := h.store.saveLocked()
	h.store.mu.Unlock()
	ok(w, map[string]any{"convs": len(upd)})
	return err
}

// macInbox: long-poll. after = ultimo cursore ricevuto (conferma); restituisce gli eventi successivi.
func (h *Hub) macInbox(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	after, _ := strconv.ParseInt(r.URL.Query().Get("after"), 10, 64)
	wait := h.cfg.PollWait
	if v, err := strconv.Atoi(r.URL.Query().Get("wait")); err == nil && time.Duration(v)*time.Second < wait {
		wait = time.Duration(v) * time.Second
	}
	deadline := time.NewTimer(wait)
	defer deadline.Stop()
	// asks=1: questo Mac sa rispondere alle domande del telefono (Hyper+ dalla 3.0.312)
	asks := r.URL.Query().Get("asks") == "1"
	if asks {
		h.asks.listening(d.Owner, 1, h.cfg.Now().UnixMilli())
		defer func() { h.asks.listening(d.Owner, -1, h.cfg.Now().UnixMilli()) }()
	}
	for {
		ch := h.waiter(d.Owner) // prima di guardare le code: una sveglia che arriva nel mezzo non si perde
		h.store.mu.Lock()
		h.store.ackLocked(d.Owner, after)
		var evs []Event
		for _, e := range h.store.st.MacQ[d.Owner] {
			if e.Cursor > after {
				evs = append(evs, e)
			}
		}
		h.store.mu.Unlock()
		var qs []Ask
		if asks {
			qs = h.asks.take(d.Owner)
		}
		if len(evs) > 0 || len(qs) > 0 {
			out := map[string]any{"events": evs}
			if evs == nil {
				out["events"] = []Event{}
			}
			if len(qs) > 0 {
				out["asks"] = qs
			}
			ok(w, out)
			return nil
		}
		select {
		case <-ch:
		case <-deadline.C:
			ok(w, map[string]any{"events": []Event{}})
			return nil
		case <-r.Context().Done():
			return nil
		}
	}
}

func (h *Hub) waiter(person string) chan struct{} {
	h.nmu.Lock()
	defer h.nmu.Unlock()
	ch := h.waits[person]
	if ch == nil {
		ch = make(chan struct{})
		h.waits[person] = ch
	}
	return ch
}

func (h *Hub) wake(person string) {
	h.nmu.Lock()
	defer h.nmu.Unlock()
	if ch := h.waits[person]; ch != nil {
		close(ch)
		delete(h.waits, person)
	}
}

// ---------- Telefono ----------

func (h *Hub) subscribe(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var sub Subscription
	if err := readJSON(r, body, &sub); err != nil {
		return err
	}
	if !strings.HasPrefix(sub.Endpoint, "https://") || sub.Keys.P256dh == "" || sub.Keys.Auth == "" {
		return httpErr{400, "iscrizione push non valida"}
	}
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	h.store.st.Devices[d.ID].Sub = &sub
	ok(w, map[string]any{"ok": true})
	return h.store.saveLocked()
}

func (h *Hub) phoneSend(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in struct {
		ID      string `json:"id"`
		Conv    string `json:"conv"`
		Kind    string `json:"kind"`
		Text    string `json:"text"`
		Date    int64  `json:"date"`
		Quote   string `json:"quote"`
		QuoteOf string `json:"quoteOf"`
		Op      string `json:"op"`
		Ref     string `json:"ref"`
		On      bool   `json:"on"`
	}
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	if in.Kind == "" {
		in.Kind = KindText
	}
	// Dal telefono: testo, chiamata ("ti sta cercando"), bussata e aggiornamenti (modifica, elimina, reazione,
	// fissa, "Ricevuto"). I file passano da /v1/upload.
	if in.Kind != KindText && in.Kind != KindRing && in.Kind != KindKnock && in.Kind != KindUpdate {
		return httpErr{422, "tipo non supportato dal telefono: " + in.Kind}
	}
	if in.Kind == KindRing || in.Kind == KindKnock {
		in.Text = ""
	}
	if in.Kind != KindText {
		in.Quote, in.QuoteOf = "", ""
	}
	if in.Kind != KindUpdate {
		in.Op, in.Ref, in.On = "", "", false
	}
	if !validUUID(in.ID) || !validConv(in.Conv) || (in.Kind == KindText && strings.TrimSpace(in.Text) == "") || len(in.Text) > 16<<10 || !optRef(in.QuoteOf) {
		return httpErr{400, "messaggio non valido"}
	}
	if in.Kind == KindUpdate && strings.HasPrefix(in.Conv, "m:") {
		return httpErr{400, "aggiornamento non valido"}
	}
	if in.Kind != KindText && strings.HasPrefix(in.Conv, "m:") {
		return httpErr{400, "non puoi chiamare il tuo Mac"}
	}
	h.store.mu.Lock()
	members := h.store.membersLocked(in.Conv)
	name := ""
	if p := h.store.st.Persons[d.Owner]; p != nil {
		name = p.Name
	}
	h.store.mu.Unlock()
	if !isMember(members, d.Owner) {
		return httpErr{403, "non fai parte di questa conversazione"}
	}
	if strings.HasPrefix(in.Conv, "d:") {
		// chat a due iniziata dal telefono: l'altra persona deve esistere (ha un Mac collegato)
		h.store.mu.Lock()
		known := true
		for _, p := range members {
			if h.store.st.Persons[p] == nil {
				known = false
			}
		}
		h.store.mu.Unlock()
		if !known || len(members) != 2 || members[0] >= members[1] {
			return httpErr{400, "destinatario sconosciuto"}
		}
	}
	if in.Date == 0 {
		in.Date = h.cfg.Now().UnixMilli()
	}
	m := Message{ID: in.ID, Conv: in.Conv, From: d.Owner, FromName: name, Kind: in.Kind, Text: in.Text, Date: in.Date, Via: "phone",
		Quote: clip(in.Quote, 300), QuoteOf: in.QuoteOf, Op: in.Op, Ref: in.Ref, On: in.On}
	saved, err := h.deliver(m)
	if err != nil {
		return err
	}
	ok(w, map[string]any{"seq": saved.Seq})
	return nil
}

func (h *Hub) phoneRead(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in struct {
		Conv string `json:"conv"`
		UpTo int64  `json:"upTo"`
	}
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	h.store.mu.Lock()
	members := h.store.membersLocked(in.Conv)
	if !isMember(members, d.Owner) {
		h.store.mu.Unlock()
		return httpErr{403, "non fai parte di questa conversazione"}
	}
	c := h.store.st.Convs[in.Conv]
	if c == nil || in.UpTo < 1 {
		h.store.mu.Unlock()
		ok(w, map[string]any{"read": 0})
		return nil
	}
	if in.UpTo > c.LastSeq {
		in.UpTo = c.LastSeq
	}
	prev := h.store.st.Devices[d.ID].Read[in.Conv]
	// "Letto fino a N" vale per la persona: tutti i suoi telefoni.
	for _, x := range h.store.st.Devices {
		if x.Owner == d.Owner && x.Kind == "phone" {
			if x.Read == nil {
				x.Read = map[string]int64{}
			}
			if in.UpTo > x.Read[in.Conv] {
				x.Read[in.Conv] = in.UpTo
			}
		}
	}
	// Ai Mac la conferma arriva per id, come la capiscono già (C5).
	var ids []string
	if in.UpTo > prev {
		for _, m := range h.store.after(in.Conv, prev, int(in.UpTo-prev)) {
			if m.From != d.Owner {
				ids = append(ids, m.ID)
			}
		}
	}
	woken := []string{}
	if len(ids) > 0 {
		for _, p := range members {
			if h.store.hasMacLocked(p) {
				h.store.enqueueLocked(p, Event{Type: "read", Conv: in.Conv, IDs: ids, By: d.Owner})
				woken = append(woken, p)
			}
		}
	}
	err := h.store.saveLocked()
	h.store.mu.Unlock()
	for _, p := range woken {
		h.wake(p)
	}
	ok(w, map[string]any{"read": in.UpTo})
	return err
}

func (h *Hub) convs(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	type cv struct {
		Conv    string   `json:"conv"`
		Tag     string   `json:"tag"`
		LastSeq int64    `json:"lastSeq"`
		Read    int64    `json:"read"`
		Unread  int      `json:"unread"`
		Members []string `json:"members"`
		Name    string   `json:"name,omitempty"`
	}
	var out []cv
	dev := h.store.st.Devices[d.ID]
	for id, c := range h.store.st.Convs {
		members := h.store.membersLocked(id)
		if !isMember(members, d.Owner) {
			continue
		}
		read := dev.Read[id]
		out = append(out, cv{id, h.convTag(id), c.LastSeq, read, h.store.unreadLocked(id, d.Owner, read), members, c.Name})
	}
	// "Tutti" c'è sempre, anche prima del primo messaggio: dal telefono si può scrivere a tutto lo studio.
	if h.store.st.Convs["all"] == nil {
		out = append(out, cv{"all", h.convTag("all"), 0, 0, 0, h.store.membersLocked("all"), ""})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Conv < out[j].Conv })
	persons := map[string]string{}
	for id, p := range h.store.st.Persons {
		persons[id] = p.Name
	}
	ok(w, map[string]any{"me": d.Owner, "convs": out, "persons": persons, "proto": ProtoVersion})
	return nil
}

func (h *Hub) messages(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	q := r.URL.Query()
	conv := q.Get("conv")
	after, _ := strconv.ParseInt(q.Get("after"), 10, 64)
	limit, _ := strconv.Atoi(q.Get("limit"))
	if limit <= 0 || limit > 200 {
		limit = 200
	}
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	if !isMember(h.store.membersLocked(conv), d.Owner) {
		return httpErr{403, "non fai parte di questa conversazione"}
	}
	msgs := h.store.after(conv, after, limit)
	var last int64
	if c := h.store.st.Convs[conv]; c != nil {
		last = c.LastSeq
	}
	if msgs == nil {
		msgs = []Message{}
	}
	ok(w, map[string]any{"messages": msgs, "lastSeq": last})
	return nil
}

func (h *Hub) file(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	id := r.URL.Query().Get("id")
	h.store.mu.Lock()
	ref, found := h.store.st.Seen[id]
	var m Message
	if found {
		c, s := splitRef(ref)
		m, found = h.store.atLocked(c, s)
		if !isMember(h.store.membersLocked(c), d.Owner) {
			found = false
		}
	}
	h.store.mu.Unlock()
	if !found || m.File == nil {
		return httpErr{404, "allegato non trovato"}
	}
	if !m.File.Stored && m.File.Size > h.cfg.MaxFile {
		return httpErr{413, "file troppo grande per il telefono: aprilo dal Mac"}
	}
	if !m.File.Stored {
		online := h.requestFile(m)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(202)
		json.NewEncoder(w).Encode(map[string]any{"state": "requested", "senderMac": online, "from": m.FromName})
		return nil
	}
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Content-Disposition", "attachment; filename*=UTF-8''"+urlEscape(m.File.Name))
	w.Header().Set("Content-Length", strconv.FormatInt(m.File.Size, 10))
	if m.File.SHA256 != "" {
		w.Header().Set("X-HP-SHA256", m.File.SHA256)
	}
	if err := readFile(h.store.dir, h.store.seal, id, w); err != nil {
		log.Printf("allegato %s: %v", id, err)
		return nil
	}
	if d.Kind == "mac" {
		h.macGotFile(id, d.Owner)
	}
	return nil
}

// macGotFile: un allegato arrivato dal telefono resta sul NAS solo finché tutti i Mac interessati non l'hanno scaricato.
func (h *Hub) macGotFile(id, person string) {
	h.store.mu.Lock()
	defer h.store.mu.Unlock()
	left, ok := h.store.st.Pending[id]
	if !ok {
		return
	}
	var rest []string
	for _, p := range left {
		if p != person {
			rest = append(rest, p)
		}
	}
	if len(rest) > 0 {
		h.store.st.Pending[id] = rest
		h.store.saveLocked()
		return
	}
	delete(h.store.st.Pending, id)
	os.Remove(filePath(h.store.dir, id))
	if ref, ok := h.store.st.Seen[id]; ok {
		c, s := splitRef(ref)
		if x, ok := h.store.atLocked(c, s); ok && x.File != nil {
			x.File.Stored = false
		}
	}
	h.store.saveLocked()
}

// phoneUpload: foto o video dal telefono, solo in studio. Il corpo è il file; X-HP-Body ne dichiara lo sha256 firmato.
func (h *Hub) phoneUpload(w http.ResponseWriter, r *http.Request, d *Device, _ []byte) error {
	if r.Method != "PUT" {
		return httpErr{405, "serve PUT"}
	}
	q := r.URL.Query()
	id, conv, name := q.Get("id"), q.Get("conv"), clip(q.Get("name"), 255)
	if !validUUID(id) || !validConv(conv) || name == "" {
		return httpErr{400, "richiesta non valida"}
	}
	h.store.mu.Lock()
	members := h.store.membersLocked(conv)
	_, dup := h.store.st.Seen[id]
	pname := ""
	if p := h.store.st.Persons[d.Owner]; p != nil {
		pname = p.Name
	}
	h.store.mu.Unlock()
	if !isMember(members, d.Owner) {
		return httpErr{403, "non fai parte di questa conversazione"}
	}
	if dup {
		ok(w, map[string]any{"dup": true})
		return nil
	}
	size, sum, err := writeFile(h.store.dir, h.store.seal, id, r.Body, h.cfg.MaxFile)
	if err != nil {
		os.Remove(filePath(h.store.dir, id))
		return httpErr{413, err.Error()}
	}
	if sum != r.Header.Get("X-HP-Body") {
		os.Remove(filePath(h.store.dir, id))
		return httpErr{400, "contenuto non corrispondente all'hash firmato"}
	}
	h.store.mu.Lock()
	var macs []string
	for _, p := range members {
		if h.store.hasMacLocked(p) {
			macs = append(macs, p)
		}
	}
	if len(macs) > 0 {
		h.store.st.Pending[id] = macs
	}
	h.store.mu.Unlock()
	m := Message{ID: id, Conv: conv, From: d.Owner, FromName: pname, Kind: KindFile, Date: h.uploadDate(q.Get("date")), Via: "phone",
		File: &FileRef{Name: name, Size: size, SHA256: sum, Stored: true}}
	saved, err := h.deliver(m)
	if err != nil {
		return err
	}
	ok(w, map[string]any{"seq": saved.Seq, "size": size})
	return nil
}

// uploadDate: l'ora in cui il file è stato fatto (coda fuori studio), se plausibile; altrimenti adesso.
func (h *Hub) uploadDate(s string) int64 {
	now := h.cfg.Now()
	if v, err := strconv.ParseInt(s, 10, 64); err == nil && v <= now.UnixMilli() && v > now.Add(-60*24*time.Hour).UnixMilli() {
		return v
	}
	return now.UnixMilli()
}

// ---------- Consegna ----------

// deliver salva il messaggio, mette in coda le copie per i Mac e le notifiche per i telefoni.
func (h *Hub) deliver(m Message) (Message, error) {
	h.store.mu.Lock()
	if m.Kind == KindUpdate {
		if m.Op != "edit" && m.Op != "react" {
			m.Text = ""
		}
		m.File = nil
		if err := h.store.checkUpdateLocked(m); err != nil {
			h.store.mu.Unlock()
			return Message{}, err
		}
	}
	saved, dup, err := h.store.addMessageLocked(m)
	if err != nil || dup {
		h.store.mu.Unlock()
		return saved, err
	}
	members := h.store.membersLocked(saved.Conv)
	var wake []string
	if saved.Via == "phone" {
		// Dai telefoni ai Mac (C3), compreso il Mac di chi ha scritto (C4).
		for _, p := range members {
			if h.store.hasMacLocked(p) {
				mm := saved
				h.store.enqueueLocked(p, Event{Type: "message", Message: &mm})
				wake = append(wake, p)
			}
		}
	}
	var jobs []pushJob
	if h.push != nil && saved.Kind != KindUpdate { // gli aggiornamenti non suonano
		for _, p := range members {
			if p == saved.From {
				continue
			}
			for _, x := range h.store.st.Devices {
				if x.Owner == p && x.Kind == "phone" && x.Sub != nil {
					jobs = append(jobs, pushJob{x.ID, h.pushPayloadLocked(saved, x), urgencyFor(saved.Kind)})
				}
			}
		}
	}
	err = h.store.saveLocked()
	h.store.mu.Unlock()
	for _, p := range wake {
		h.wake(p)
	}
	for _, j := range jobs {
		select {
		case h.pushQ <- j:
		default:
			log.Printf("coda notifiche piena: notifica scartata")
		}
	}
	return saved, err
}

func urgencyFor(kind string) string {
	if kind == KindRing || kind == KindKnock {
		return "high"
	}
	return "normal"
}

// Il contenuto della notifica: solo mittente (se ammesso), conversazione opaca, sequenza e numero sull'icona.
func (h *Hub) pushPayloadLocked(m Message, dev *Device) []byte {
	n := 0
	for id := range h.store.st.Convs {
		if isMember(h.store.membersLocked(id), dev.Owner) {
			n += h.store.unreadLocked(id, dev.Owner, dev.Read[id])
		}
	}
	p := map[string]any{"c": h.convTag(m.Conv), "s": m.Seq, "k": m.Kind, "n": n}
	if h.cfg.ShowSender {
		p["f"] = m.FromName
	}
	if h.cfg.ShowText {
		switch m.Kind {
		case KindText:
			p["t"] = clipBytes(m.Text, pushTextMax)
		case KindFile:
			if m.File != nil {
				p["t"] = clipBytes(m.File.Name, 255)
			}
		}
	}
	b, _ := json.Marshal(p)
	return b
}

// pushTextMax: il corpo cifrato deve stare sotto i 4 KB accettati dai servizi push.
const pushTextMax = 2800

// clipBytes taglia a n byte senza spezzare un carattere UTF-8 e segnala il taglio.
func clipBytes(s string, n int) string {
	if len(s) <= n {
		return s
	}
	cut := n - len("…")
	for cut > 0 && (s[cut]&0xC0) == 0x80 {
		cut--
	}
	return s[:cut] + "…"
}

func (h *Hub) convTag(conv string) string {
	mac := hmac.New(sha256.New, h.tagKey)
	mac.Write([]byte(conv))
	return b64u(mac.Sum(nil)[:12])
}

func (h *Hub) pushWorker() {
	defer h.wg.Done()
	for j := range h.pushQ {
		h.store.mu.Lock()
		dev := h.store.st.Devices[j.device]
		var sub *Subscription
		if dev != nil && dev.Sub != nil {
			s := *dev.Sub
			sub = &s
		}
		h.store.mu.Unlock()
		if sub == nil {
			continue
		}
		var err error
		for attempt := 0; attempt < 3; attempt++ {
			if err = h.push.Send(*sub, j.payload, j.urgency, 86400); err == nil || errors.Is(err, ErrGone) {
				break
			}
			time.Sleep(time.Duration(attempt+1) * 2 * time.Second)
		}
		if errors.Is(err, ErrGone) {
			h.store.mu.Lock()
			if d := h.store.st.Devices[j.device]; d != nil {
				d.Sub = nil
				h.store.saveLocked()
			}
			h.store.mu.Unlock()
		} else if err != nil {
			log.Printf("notifica non consegnata a %s: %v", j.device, err)
		}
	}
}

// ---------- Utilità ----------

func (s *Store) hasMacLocked(person string) bool {
	for _, d := range s.st.Devices {
		if d.Owner == person && d.Kind == "mac" {
			return true
		}
	}
	return false
}

func (s *Store) unreadLocked(conv, person string, read int64) int {
	n := 0
	for _, m := range s.after(conv, read, 0) {
		if m.From != person && m.Kind != KindUpdate {
			n++
		}
	}
	return n
}

// checkUpdateLocked: un aggiornamento vale solo su un messaggio della stessa conversazione e, per modifica,
// eliminazione e richiesta di "Ricevuto", solo se viene dal suo autore.
func (s *Store) checkUpdateLocked(m Message) error {
	if !opAllowed(m.Op) || !validUUID(m.Ref) {
		return httpErr{400, "aggiornamento non valido"}
	}
	ref, ok := s.st.Seen[m.Ref]
	if !ok {
		return httpErr{404, "messaggio da aggiornare sconosciuto"}
	}
	conv, seq := splitRef(ref)
	if conv != m.Conv || seq < 1 || seq > len(s.msgs[conv]) {
		return httpErr{400, "il messaggio è in un'altra conversazione"}
	}
	t := s.msgs[conv][seq-1]
	if t.Kind == KindUpdate {
		return httpErr{400, "non si aggiorna un aggiornamento"}
	}
	if opAuthorOnly(m.Op) && t.From != m.From {
		return httpErr{403, "solo l'autore può farlo"}
	}
	if m.Op == "ack" && t.From == m.From {
		return httpErr{400, "l'autore non conferma il proprio messaggio"}
	}
	if m.Op == "react" && !reactionEmoji[m.Text] {
		return httpErr{422, "reazione non ammessa"}
	}
	if m.Op == "edit" && strings.TrimSpace(m.Text) == "" {
		return httpErr{400, "testo vuoto"}
	}
	return nil
}

// atLocked: il messaggio con quella sequenza, senza fidarsi dell'indice.
func (s *Store) atLocked(conv string, seq int) (Message, bool) {
	if l := s.msgs[conv]; seq >= 1 && seq <= len(l) {
		return l[seq-1], true
	}
	return Message{}, false
}

func splitRef(ref string) (string, int) {
	i := strings.IndexByte(ref, 0)
	n, _ := strconv.Atoi(ref[i+1:])
	return ref[:i], n
}

func validUUID(s string) bool {
	if len(s) != 36 {
		return false
	}
	for i, c := range s {
		if i == 8 || i == 13 || i == 18 || i == 23 {
			if c != '-' {
				return false
			}
		} else if !strings.ContainsRune("0123456789abcdefABCDEF", c) {
			return false
		}
	}
	return true
}

func uniq(in []string) []string {
	seen := map[string]bool{}
	var out []string
	for _, s := range in {
		if s != "" && !seen[s] && len(s) <= 100 {
			seen[s] = true
			out = append(out, s)
		}
	}
	sort.Strings(out)
	return out
}

func clip(s string, n int) string {
	r := []rune(strings.TrimSpace(s))
	if len(r) > n {
		r = r[:n]
	}
	return string(r)
}

func urlEscape(s string) string {
	var b strings.Builder
	for _, c := range []byte(s) {
		if c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || strings.IndexByte("-._~", c) >= 0 {
			b.WriteByte(c)
		} else {
			b.WriteString("%" + strings.ToUpper(hex.EncodeToString([]byte{c})))
		}
	}
	return b.String()
}

// ---------- Amministrazione (solo loopback dentro il container) ----------

// AdminHandler: usato da "hubd enroll-mac" e "hubd devices" eseguiti nel container. Non va mai esposto.
func (h *Hub) AdminHandler() http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("/admin/enroll-mac", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" {
			fail(w, 405, "serve POST")
			return
		}
		req, code := h.pair.start("", "mac")
		ok(w, map[string]any{"code": code, "expires": req.Expires})
	})
	m.HandleFunc("/admin/enroll-open", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" {
			fail(w, 405, "serve POST")
			return
		}
		min, _ := strconv.Atoi(r.URL.Query().Get("minutes"))
		if min <= 0 || min > 24*60 {
			min = 60
		}
		until := h.cfg.Now().Add(time.Duration(min) * time.Minute)
		h.fmu.Lock()
		h.enrollUntil = until.UnixMilli()
		h.fmu.Unlock()
		ok(w, map[string]any{"open_until": until.Format(time.RFC3339)})
	})
	m.HandleFunc("/admin/devices", func(w http.ResponseWriter, r *http.Request) {
		h.store.mu.Lock()
		defer h.store.mu.Unlock()
		var out []map[string]any
		for _, d := range h.store.st.Devices {
			name := ""
			if p := h.store.st.Persons[d.Owner]; p != nil {
				name = p.Name
			}
			out = append(out, map[string]any{"id": d.ID, "owner": d.Owner, "person": name, "kind": d.Kind, "name": d.Name,
				"fingerprint": Fingerprint(d.Pub), "lastSeen": d.LastSeen, "push": d.Sub != nil})
		}
		ok(w, map[string]any{"devices": out})
	})
	m.HandleFunc("/admin/revoke", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" {
			fail(w, 405, "serve POST")
			return
		}
		id := r.URL.Query().Get("id")
		h.store.mu.Lock()
		defer h.store.mu.Unlock()
		if h.store.st.Devices[id] == nil {
			fail(w, 404, "dispositivo non trovato")
			return
		}
		delete(h.store.st.Devices, id)
		h.store.saveLocked()
		ok(w, map[string]any{"revoked": id})
	})
	return m
}

// DataKeyFromFile legge la chiave dei dati; se il file non esiste la crea (0600). Va montata separata dai dati.
func DataKeyFromFile(path string) ([]byte, error) {
	b, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		k := randBytes(32)
		if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
			return nil, err
		}
		if err := os.WriteFile(path, []byte(b64u(k)+"\n"), 0o600); err != nil {
			return nil, err
		}
		return k, nil
	}
	if err != nil {
		return nil, err
	}
	k, err := unb64u(strings.TrimSpace(string(b)))
	if err != nil || len(k) != 32 {
		return nil, errors.New("file della chiave dei dati non valido")
	}
	return k, nil
}
