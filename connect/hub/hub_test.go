package hub

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/sha256"
	"encoding/asn1"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"
	"unicode/utf8"
)

func mustB64(t *testing.T, s string) []byte {
	b, err := unb64u(s)
	if err != nil {
		t.Fatal(err)
	}
	return b
}

// ---------- Crittografia ----------

func TestWebPushRFC8291Example(t *testing.T) {
	ua := mustB64(t, "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4")
	as, err := ecdh.P256().NewPrivateKey(mustB64(t, "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"))
	if err != nil {
		t.Fatal(err)
	}
	out, err := EncryptPush([]byte("When I grow up, I want to be a watermelon"), ua, mustB64(t, "BTBZMqHH6r4Tts7J_aSIgg"), as,
		mustB64(t, "DGv6ra1nlYgDCS1FRnbzlw"))
	if err != nil {
		t.Fatal(err)
	}
	exp := "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBr" +
		"u3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN"
	if b64u(out) != exp {
		t.Fatalf("il messaggio non coincide con l'esempio dell'RFC 8291 §5")
	}
}

func decryptPush(t *testing.T, body []byte, ua *ecdh.PrivateKey, auth []byte) []byte {
	salt, idlen := body[:16], int(body[20])
	asPub := body[21 : 21+idlen]
	ct := body[21+idlen:]
	pk, err := ecdh.P256().NewPublicKey(asPub)
	if err != nil {
		t.Fatal(err)
	}
	shared, _ := ua.ECDH(pk)
	info := append(append([]byte("WebPush: info\x00"), ua.PublicKey().Bytes()...), asPub...)
	prk := hkdfExtract(salt, hkdfExpand(hkdfExtract(auth, shared), info, 32))
	blk, _ := aes.NewCipher(hkdfExpand(prk, []byte("Content-Encoding: aes128gcm\x00"), 16))
	g, _ := cipher.NewGCM(blk)
	pt, err := g.Open(nil, hkdfExpand(prk, []byte("Content-Encoding: nonce\x00"), 12), ct, nil)
	if err != nil {
		t.Fatalf("notifica non decifrabile: %v", err)
	}
	if pt[len(pt)-1] != 2 {
		t.Fatal("delimitatore di record mancante")
	}
	return pt[:len(pt)-1]
}

func TestVAPIDHeader(t *testing.T) {
	k, _ := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	v, err := LoadVAPID(b64u(k.D.FillBytes(make([]byte, 32))), "mailto:test@example.com")
	if err != nil {
		t.Fatal(err)
	}
	if v.PublicKey() != b64u(pubRaw(&k.PublicKey)) {
		t.Fatal("chiave pubblica VAPID errata")
	}
	h, err := v.Header("https://web.push.apple.com/abc", time.Unix(1000, 0))
	if err != nil {
		t.Fatal(err)
	}
	jwt := strings.TrimPrefix(strings.SplitN(h, ", k=", 2)[0], "vapid t=")
	parts := strings.Split(jwt, ".")
	claims, _ := unb64u(parts[1])
	var c map[string]any
	json.Unmarshal(claims, &c)
	if c["aud"] != "https://web.push.apple.com" || c["exp"].(float64) != 1000+12*3600 {
		t.Fatalf("claim errati: %v", c)
	}
	if !VerifySig(&k.PublicKey, []byte(parts[0]+"."+parts[1]), mustB64(t, parts[2])) {
		t.Fatal("firma VAPID non valida")
	}
	if _, err := v.Header("http://insicuro", time.Now()); err == nil {
		t.Fatal("endpoint http accettato")
	}
}

func TestSignatureFormats(t *testing.T) {
	k, _ := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	msg := []byte("ciao")
	p1363, _ := signP1363(k, msg)
	h := sha256.Sum256(msg)
	r, s, _ := ecdsa.Sign(rand.Reader, k, h[:])
	der, _ := asn1.Marshal(struct{ R, S *big.Int }{r, s})
	pk, err := ParsePublicKey(pubRaw(&k.PublicKey))
	if err != nil {
		t.Fatal(err)
	}
	if !VerifySig(pk, msg, p1363) || !VerifySig(pk, msg, der) {
		t.Fatal("firma valida rifiutata")
	}
	if VerifySig(pk, []byte("altro"), p1363) || VerifySig(pk, msg, der[:len(der)-1]) {
		t.Fatal("firma non valida accettata")
	}
	bad := pubRaw(&k.PublicKey)
	bad[40] ^= 1
	if _, err := ParsePublicKey(bad); err == nil {
		t.Fatal("punto fuori curva accettato")
	}
}

func TestSealer(t *testing.T) {
	s, _ := NewSealer(randBytes(32))
	c := s.Seal([]byte("segreto"), "a")
	if p, err := s.Open(c, "a"); err != nil || string(p) != "segreto" {
		t.Fatal("decifratura fallita")
	}
	if _, err := s.Open(c, "b"); err == nil {
		t.Fatal("contesto diverso accettato")
	}
	c[len(c)-1] ^= 1
	if _, err := s.Open(c, "a"); err == nil {
		t.Fatal("dato alterato accettato")
	}
	if _, err := NewSealer(make([]byte, 16)); err == nil {
		t.Fatal("chiave corta accettata")
	}
}

// ---------- Archivio ----------

func TestStorePersistence(t *testing.T) {
	dir := t.TempDir()
	key := randBytes(32)
	seal, _ := NewSealer(key)
	st, err := OpenStore(dir, seal)
	if err != nil {
		t.Fatal(err)
	}
	ids := []string{newUUID(), newUUID(), newUUID()}
	st.mu.Lock()
	for i, id := range ids {
		m, dup, err := st.addMessageLocked(Message{ID: id, Conv: "all", Kind: KindText, Text: fmt.Sprint("segreto-in-chiaro ", i)})
		if err != nil || dup || m.Seq != int64(i+1) {
			t.Fatalf("seq %d dup %v err %v", m.Seq, dup, err)
		}
	}
	m, dup, _ := st.addMessageLocked(Message{ID: ids[1], Conv: "all", Kind: KindText, Text: "doppione"})
	st.mu.Unlock()
	if !dup || m.Seq != 2 || m.Text != "segreto-in-chiaro 1" {
		t.Fatal("deduplicazione per id non riuscita")
	}
	// Nulla in chiaro sul disco.
	filepath.Walk(dir, func(p string, info os.FileInfo, err error) error {
		if info != nil && !info.IsDir() {
			b, _ := os.ReadFile(p)
			if bytes.Contains(b, []byte("segreto-in-chiaro")) || bytes.Contains(b, []byte(`"conv"`)) {
				t.Fatalf("testo in chiaro in %s", p)
			}
		}
		return nil
	})
	st2, err := OpenStore(dir, seal)
	if err != nil {
		t.Fatal(err)
	}
	st2.mu.Lock()
	m4, _, _ := st2.addMessageLocked(Message{ID: newUUID(), Conv: "all", Kind: KindText})
	st2.mu.Unlock()
	if m4.Seq != 4 || len(st2.after("all", 0, 0)) != 4 {
		t.Fatal("la sequenza non riprende dopo la riapertura")
	}
	other, _ := NewSealer(randBytes(32))
	if _, err := OpenStore(dir, other); err == nil {
		t.Fatal("archivio aperto con la chiave sbagliata")
	}
	// Una riga troncata in coda (spegnimento improvviso) non blocca l'avvio.
	f, _ := os.OpenFile(convFile(dir, "all"), os.O_APPEND|os.O_WRONLY, 0)
	f.WriteString("AAAA%%")
	f.Close()
	if st3, err := OpenStore(dir, seal); err != nil || len(st3.after("all", 0, 0)) != 4 {
		t.Fatal("riga troncata non tollerata")
	}
}

func TestFiles(t *testing.T) {
	dir := t.TempDir()
	os.MkdirAll(filepath.Join(dir, "files"), 0o700)
	seal, _ := NewSealer(randBytes(32))
	for _, n := range []int{0, 1, fileChunk - 1, fileChunk, fileChunk + 1, 3*fileChunk + 17} {
		data := randBytes(n)
		size, sum, err := writeFile(dir, seal, "id", bytes.NewReader(data), 1<<30)
		h := sha256.Sum256(data)
		if err != nil || size != int64(n) || sum != hex.EncodeToString(h[:]) {
			t.Fatalf("scrittura %d: %v", n, err)
		}
		var out bytes.Buffer
		if err := readFile(dir, seal, "id", &out); err != nil || !bytes.Equal(out.Bytes(), data) {
			t.Fatalf("lettura %d: %v", n, err)
		}
		raw, _ := os.ReadFile(filePath(dir, "id"))
		if n > 32 && bytes.Contains(raw, data[:32]) {
			t.Fatal("allegato in chiaro su disco")
		}
	}
	data := randBytes(3 * fileChunk)
	writeFile(dir, seal, "x", bytes.NewReader(data), 1<<30)
	raw, _ := os.ReadFile(filePath(dir, "x"))
	os.WriteFile(filePath(dir, "x"), raw[:len(raw)/2], 0o600) // troncato
	if err := readFile(dir, seal, "x", io.Discard); err == nil {
		t.Fatal("allegato troncato accettato")
	}
	raw[100] ^= 1
	os.WriteFile(filePath(dir, "x"), raw, 0o600)
	if err := readFile(dir, seal, "x", io.Discard); err == nil {
		t.Fatal("allegato alterato accettato")
	}
	if _, _, err := writeFile(dir, seal, "big", bytes.NewReader(randBytes(100)), 50); err == nil {
		t.Fatal("limite di dimensione ignorato")
	}
}

// ---------- Associazione ----------

func TestPairing(t *testing.T) {
	now := time.Unix(1_800_000_000, 0)
	p := newPairing(func() time.Time { return now })
	pub := pubRaw(&mustKey(t).PublicKey)
	r, code := p.start("giulio", "phone")
	if len(code) != 6 {
		t.Fatal("codice non di 6 cifre")
	}
	if _, err := p.claim(code, pub, "iPhone"); err != nil {
		t.Fatal(err)
	}
	if _, err := p.claim(code, pub, "iPhone"); err == nil {
		t.Fatal("codice usato due volte")
	}
	if _, err := p.decide("anna", r.ID, true); err == nil {
		t.Fatal("conferma da un altro proprietario accettata")
	}
	if d, err := p.decide("giulio", r.ID, true); err != nil || d.State != "done" {
		t.Fatal("conferma non riuscita")
	}
	// Scadenza dopo 2 minuti.
	_, code2 := p.start("giulio", "phone")
	now = now.Add(PairTTL + time.Second)
	if _, err := p.claim(code2, pub, "x"); err == nil {
		t.Fatal("codice scaduto accettato")
	}
	// Cinque tentativi errati annullano i codici attivi.
	_, code3 := p.start("giulio", "phone")
	wrong := "000000"
	if wrong == code3 {
		wrong = "000001"
	}
	for i := 0; i < PairMaxAttempts; i++ {
		p.claim(wrong, pub, "x")
	}
	if _, err := p.claim(code3, pub, "x"); err == nil {
		t.Fatal("codice ancora valido dopo 5 tentativi errati")
	}
}

func mustKey(t *testing.T) *ecdsa.PrivateKey {
	k, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	return k
}

func newUUID() string {
	b := randBytes(16)
	h := hex.EncodeToString(b)
	return h[:8] + "-" + h[8:12] + "-" + h[12:16] + "-" + h[16:20] + "-" + h[20:]
}

// ---------- Fine a fine ----------

type client struct {
	t   *testing.T
	srv *httptest.Server
	key *ecdsa.PrivateKey
	id  string
	now func() time.Time
}

func (c *client) do(method, uri string, body []byte, mutate func(*http.Request)) (int, map[string]any) {
	if body == nil {
		body = []byte{}
	}
	sum := sha256.Sum256(body)
	bh := hex.EncodeToString(sum[:])
	ts := strconv.FormatInt(c.now().UnixMilli(), 10)
	nonce := b64u(randBytes(16))
	sig, _ := signP1363(c.key, CanonicalRequest(method, uri, ts, nonce, bh))
	req, _ := http.NewRequest(method, c.srv.URL+uri, bytes.NewReader(body))
	req.Header.Set("X-HP-Device", c.id)
	req.Header.Set("X-HP-Time", ts)
	req.Header.Set("X-HP-Nonce", nonce)
	req.Header.Set("X-HP-Body", bh)
	req.Header.Set("X-HP-Sig", b64u(sig))
	if mutate != nil {
		mutate(req)
	}
	resp, err := c.srv.Client().Do(req)
	if err != nil {
		c.t.Fatal(err)
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(resp.Body)
	var out map[string]any
	json.Unmarshal(raw, &out)
	if out == nil {
		out = map[string]any{"_raw": string(raw)}
	}
	return resp.StatusCode, out
}

func (c *client) post(uri string, v any) (int, map[string]any) {
	b, _ := json.Marshal(v)
	return c.do("POST", uri, b, nil)
}

func plainPost(t *testing.T, srv *httptest.Server, path string, v any) (int, map[string]any) {
	b, _ := json.Marshal(v)
	resp, err := srv.Client().Post(srv.URL+path, "application/json", bytes.NewReader(b))
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var out map[string]any
	json.NewDecoder(resp.Body).Decode(&out)
	return resp.StatusCode, out
}

func plainGet(t *testing.T, srv *httptest.Server, path string) (int, map[string]any) {
	resp, err := srv.Client().Get(srv.URL + path)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var out map[string]any
	json.NewDecoder(resp.Body).Decode(&out)
	return resp.StatusCode, out
}

type pushBox struct {
	mu     sync.Mutex
	bodies [][]byte
	status int
	auth   []string
}

func (p *pushBox) last() []byte {
	p.mu.Lock()
	defer p.mu.Unlock()
	if len(p.bodies) == 0 {
		return nil
	}
	return p.bodies[len(p.bodies)-1]
}

func (p *pushBox) count() int { p.mu.Lock(); defer p.mu.Unlock(); return len(p.bodies) }

func waitFor(t *testing.T, what string, cond func() bool) {
	for i := 0; i < 200; i++ {
		if cond() {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatalf("attesa scaduta: %s", what)
}

type world struct {
	t        *testing.T
	dir, kf  string
	key      []byte
	vapid    *VAPID
	box      *pushBox
	pushSrv  *httptest.Server
	hub      *Hub
	srv      *httptest.Server
	adminSrv *httptest.Server
	now      time.Time
	showText bool
}

func newWorld(t *testing.T) *world {
	w := &world{t: t, dir: t.TempDir(), key: randBytes(32), box: &pushBox{status: 201}, now: time.Now()}
	vk := mustKey(t)
	w.vapid, _ = LoadVAPID(b64u(vk.D.FillBytes(make([]byte, 32))), "mailto:test@example.com")
	w.pushSrv = httptest.NewTLSServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		b, _ := io.ReadAll(r.Body)
		w.box.mu.Lock()
		w.box.bodies = append(w.box.bodies, b)
		w.box.auth = append(w.box.auth, r.Header.Get("Authorization"))
		st := w.box.status
		w.box.mu.Unlock()
		rw.WriteHeader(st)
	}))
	t.Cleanup(w.pushSrv.Close)
	w.start()
	return w
}

func (w *world) start() {
	h, err := New(Config{DataDir: w.dir, DataKey: w.key, VAPID: w.vapid, ShowSender: true, ShowText: w.showText, PushClient: w.pushSrv.Client(),
		Now: func() time.Time { return w.now }, PollWait: 3 * time.Second, MaxFile: 1 << 20})
	if err != nil {
		w.t.Fatal(err)
	}
	w.hub = h
	w.srv = httptest.NewTLSServer(h.Handler())
	w.adminSrv = httptest.NewServer(h.AdminHandler())
}

func (w *world) stop() {
	w.srv.Close()
	w.adminSrv.Close()
	w.hub.Close()
}

func (w *world) client(id string, key *ecdsa.PrivateKey) *client {
	return &client{t: w.t, srv: w.srv, key: key, id: id, now: func() time.Time { return w.now }}
}

func (w *world) enrollMac(person, name string) *client {
	resp, err := http.Post(w.adminSrv.URL+"/admin/enroll-mac", "application/json", nil)
	if err != nil {
		w.t.Fatal(err)
	}
	var out map[string]any
	json.NewDecoder(resp.Body).Decode(&out)
	resp.Body.Close()
	k := mustKey(w.t)
	st, res := plainPost(w.t, w.srv, "/v1/pair/claim", map[string]any{"code": out["code"], "pub": b64u(pubRaw(&k.PublicKey)),
		"name": "Mac di " + name, "person": person, "personName": name})
	if st != 200 {
		w.t.Fatalf("associazione Mac: %d %v", st, res)
	}
	st, s := plainGet(w.t, w.srv, "/v1/pair/status?id="+res["pairId"].(string))
	if st != 200 || s["state"] != "done" || s["owner"] != person {
		w.t.Fatalf("stato associazione Mac: %v", s)
	}
	return w.client(s["device"].(string), k)
}

func inbox(t *testing.T, mac *client, after int64) []map[string]any {
	st, out := mac.do("GET", fmt.Sprintf("/v1/mac/inbox?after=%d&wait=0", after), nil, nil)
	if st != 200 {
		t.Fatalf("inbox: %d %v", st, out)
	}
	var evs []map[string]any
	for _, e := range out["events"].([]any) {
		evs = append(evs, e.(map[string]any))
	}
	return evs
}

func TestEndToEnd(t *testing.T) {
	w := newWorld(t)
	defer func() { w.stop() }()

	macG := w.enrollMac("mac-giulio", "Giulio")
	macA := w.enrollMac("mac-anna", "Anna")
	macL := w.enrollMac("mac-luca", "Luca")

	// --- Associazione del telefono di Giulio, confermata dal suo Mac ---
	st, start := macG.post("/v1/pair/start", map[string]any{})
	if st != 200 || len(start["code"].(string)) != 6 {
		t.Fatalf("pair/start: %d %v", st, start)
	}
	phoneKey := mustKey(t)
	st, claim := plainPost(t, w.srv, "/v1/pair/claim", map[string]any{"code": start["code"], "pub": b64u(pubRaw(&phoneKey.PublicKey)), "name": "iPhone di Giulio"})
	if st != 200 || claim["fingerprint"] != Fingerprint(pubRaw(&phoneKey.PublicKey)) {
		t.Fatalf("pair/claim: %d %v", st, claim)
	}
	evs := inbox(t, macG, 0)
	if len(evs) != 1 || evs[0]["type"] != "pair" || evs[0]["pair"].(map[string]any)["fingerprint"] != claim["fingerprint"] {
		t.Fatalf("il Mac non vede la richiesta con l'impronta: %v", evs)
	}
	cursorG := int64(evs[0]["cursor"].(float64))
	if st, _ := plainGet(t, w.srv, "/v1/pair/status?id="+claim["pairId"].(string)); st != 200 {
		t.Fatal("stato in attesa non leggibile")
	}
	if st, _ := macA.post("/v1/pair/decide", map[string]any{"pairId": claim["pairId"], "accept": true}); st != 404 {
		t.Fatal("un altro Mac ha confermato l'associazione di Giulio")
	}
	if st, _ := macG.post("/v1/pair/decide", map[string]any{"pairId": claim["pairId"], "accept": true}); st != 200 {
		t.Fatal("conferma rifiutata")
	}
	st, ps := plainGet(t, w.srv, "/v1/pair/status?id="+claim["pairId"].(string))
	if st != 200 || ps["state"] != "done" {
		t.Fatalf("stato finale: %v", ps)
	}
	if st, _ := plainGet(t, w.srv, "/v1/pair/status?id="+claim["pairId"].(string)); st != 404 {
		t.Fatal("l'id del dispositivo è leggibile due volte")
	}
	phone := w.client(ps["device"].(string), phoneKey)

	// --- Iscrizione alle notifiche ---
	ua, _ := ecdh.P256().GenerateKey(rand.Reader)
	auth := randBytes(16)
	sub := map[string]any{"endpoint": w.pushSrv.URL + "/push/1", "keys": map[string]string{"p256dh": b64u(ua.PublicKey().Bytes()), "auth": b64u(auth)}}
	if st, out := phone.post("/v1/push/subscribe", sub); st != 200 {
		t.Fatalf("subscribe: %v", out)
	}

	// --- Anna scrive a Giulio dal Mac: il Mac inoltra al Hub ---
	conv, _ := ConvID("direct", "", "mac-giulio", "mac-anna")
	id1 := newUUID()
	st, f1 := macA.post("/v1/mac/forward", map[string]any{"id": id1, "conv": conv, "fromName": "Anna", "kind": "text", "text": "Ciao Giulio", "date": w.now.UnixMilli()})
	if st != 200 || f1["seq"].(float64) != 1 {
		t.Fatalf("forward: %d %v", st, f1)
	}
	waitFor(t, "notifica", func() bool { return w.box.count() == 1 })
	var pl map[string]any
	json.Unmarshal(decryptPush(t, w.box.last(), ua, auth), &pl)
	if pl["f"] != "Anna" || pl["n"].(float64) != 1 || pl["s"].(float64) != 1 || pl["k"] != "text" {
		t.Fatalf("contenuto notifica: %v", pl)
	}
	if bytes.Contains(w.box.last(), []byte("Ciao")) || pl["text"] != nil {
		t.Fatal("il testo è finito nella notifica")
	}
	if !strings.HasPrefix(w.box.auth[0], "vapid t=") {
		t.Fatal("intestazione VAPID mancante")
	}
	// Doppione: stesso id, stessa sequenza, nessuna seconda notifica.
	if _, f := macA.post("/v1/mac/forward", map[string]any{"id": id1, "conv": conv, "fromName": "Anna", "kind": "text", "text": "Ciao Giulio"}); f["seq"].(float64) != 1 {
		t.Fatal("doppione con nuova sequenza")
	}
	time.Sleep(50 * time.Millisecond)
	if w.box.count() != 1 {
		t.Fatal("doppione notificato")
	}
	// Tipi esclusi dalla v1.
	if st, _ := macA.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": conv, "kind": "react"}); st != 422 {
		t.Fatal("tipo escluso accettato")
	}
	// Mittente non membro.
	if st, _ := macL.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": conv, "kind": "text", "text": "intruso"}); st != 403 {
		t.Fatal("Luca ha scritto in una conversazione non sua")
	}

	// --- Il telefono sincronizza ---
	_, cv := phone.do("GET", "/v1/convs", nil, nil)
	cs := cv["convs"].([]any)
	if len(cs) != 2 || cs[0].(map[string]any)["conv"] != "all" || cs[0].(map[string]any)["lastSeq"].(float64) != 0 ||
		cs[1].(map[string]any)["unread"].(float64) != 1 || cs[1].(map[string]any)["tag"] != pl["c"] {
		t.Fatalf("convs (con \"Tutti\" sempre presente): %v", cv)
	}
	if cv["persons"].(map[string]any)["mac-anna"] != "Anna" {
		t.Fatal("nomi delle persone mancanti")
	}
	_, ms := phone.do("GET", "/v1/messages?conv="+urlEscape(conv)+"&after=0", nil, nil)
	if msgs := ms["messages"].([]any); len(msgs) != 1 || msgs[0].(map[string]any)["text"] != "Ciao Giulio" {
		t.Fatalf("messages: %v", ms)
	}
	other, _ := ConvID("direct", "", "mac-anna", "mac-luca")
	if st, _ := phone.do("GET", "/v1/messages?conv="+urlEscape(other)+"&after=0", nil, nil); st != 403 {
		t.Fatal("letta una conversazione altrui")
	}

	// --- Long-poll: il Mac di Anna attende, Giulio risponde dal telefono ---
	got := make(chan []any, 1)
	go func() {
		_, out := macA.do("GET", "/v1/mac/inbox?after=0&wait=3", nil, nil)
		got <- out["events"].([]any)
	}()
	time.Sleep(100 * time.Millisecond)
	t0 := time.Now()
	id2 := newUUID()
	if st, out := phone.post("/v1/send", map[string]any{"id": id2, "conv": conv, "text": "Ciao Anna, arrivo"}); st != 200 || out["seq"].(float64) != 2 {
		t.Fatalf("send: %d %v", st, out)
	}
	ev := <-got
	if time.Since(t0) > 2*time.Second || len(ev) != 1 || ev[0].(map[string]any)["message"].(map[string]any)["text"] != "Ciao Anna, arrivo" {
		t.Fatalf("il Mac di Anna non ha ricevuto subito: %v", ev)
	}
	// Copia al Mac di Giulio (C4), dopo l'evento di associazione già confermato.
	evs = inbox(t, macG, cursorG)
	if len(evs) != 1 || evs[0]["message"].(map[string]any)["via"] != "phone" {
		t.Fatalf("copia al Mac del proprietario: %v", evs)
	}
	if len(inbox(t, macL, 0)) != 0 {
		t.Fatal("Luca ha ricevuto un messaggio non suo")
	}
	// Nessuna notifica a chi ha scritto.
	time.Sleep(50 * time.Millisecond)
	if w.box.count() != 1 {
		t.Fatal("notifica al mittente")
	}
	if st, _ := phone.post("/v1/send", map[string]any{"id": newUUID(), "conv": other, "text": "x"}); st != 403 {
		t.Fatal("inviato in una conversazione altrui")
	}
	// Chat nuova iniziata dal telefono con Luca: arriva al suo Mac.
	withLuca, _ := ConvID("direct", "", "mac-giulio", "mac-luca")
	if st, _ := phone.post("/v1/send", map[string]any{"id": newUUID(), "conv": withLuca, "text": "Ciao Luca"}); st != 200 {
		t.Fatal("chat nuova dal telefono rifiutata")
	}
	if evL := inbox(t, macL, 0); len(evL) != 1 || evL[0]["message"].(map[string]any)["text"] != "Ciao Luca" {
		t.Fatalf("Luca non ha ricevuto la chat nuova: %v", evL)
	}
	evs = inbox(t, macG, cursorG)
	cursorG = int64(evs[len(evs)-1]["cursor"].(float64))
	// Chiamata dal telefono: arriva al Mac di Luca come "ring", senza testo; al proprio Mac non si chiama.
	ringID := newUUID()
	if st, _ := phone.post("/v1/send", map[string]any{"id": ringID, "conv": withLuca, "kind": "ring", "text": "ignorato"}); st != 200 {
		t.Fatal("chiamata dal telefono rifiutata")
	}
	if evL := inbox(t, macL, 0); len(evL) != 2 || evL[1]["message"].(map[string]any)["kind"] != "ring" || evL[1]["message"].(map[string]any)["text"] != nil {
		t.Fatalf("chiamata non arrivata al Mac di Luca: %v", evL)
	}
	evs = inbox(t, macG, cursorG)
	cursorG = int64(evs[len(evs)-1]["cursor"].(float64))
	if st, _ := phone.post("/v1/send", map[string]any{"id": newUUID(), "conv": "m:mac-giulio", "kind": "ring"}); st != 400 {
		t.Fatal("chiamata al proprio Mac accettata")
	}
	if st, _ := phone.post("/v1/send", map[string]any{"id": newUUID(), "conv": withLuca, "kind": "react"}); st != 422 {
		t.Fatal("tipo non previsto accettato dal telefono")
	}
	// Destinatario inesistente o conversazione scritta male.
	for _, bad := range []string{"d:mac-giulio|mac-nessuno", "d:mac-luca|mac-giulio"} {
		if st, _ := phone.post("/v1/send", map[string]any{"id": newUUID(), "conv": bad, "text": "x"}); st != 400 {
			t.Fatalf("%s accettata", bad)
		}
	}

	// --- Letto fino a 1: conferma per id ai Mac ---
	_, a1 := macA.do("GET", "/v1/mac/inbox?after=0&wait=0", nil, nil)
	cursorA := int64(a1["events"].([]any)[0].(map[string]any)["cursor"].(float64))
	if st, _ := phone.post("/v1/read", map[string]any{"conv": conv, "upTo": 2}); st != 200 {
		t.Fatal("read")
	}
	evs = inbox(t, macA, cursorA)
	if len(evs) != 1 || evs[0]["type"] != "read" || evs[0]["ids"].([]any)[0] != id1 || len(evs[0]["ids"].([]any)) != 1 || evs[0]["by"] != "mac-giulio" {
		t.Fatalf("conferma di lettura: %v", evs)
	}
	_, cv = phone.do("GET", "/v1/convs", nil, nil)
	if findConv(cv, conv)["unread"].(float64) != 0 {
		t.Fatal("ancora non letto")
	}

	// --- Sicurezza delle richieste ---
	body := []byte{}
	sum := sha256.Sum256(body)
	ts := strconv.FormatInt(w.now.UnixMilli(), 10)
	nonce := b64u(randBytes(16))
	sig, _ := signP1363(phoneKey, CanonicalRequest("GET", "/v1/convs", ts, nonce, hex.EncodeToString(sum[:])))
	replay := func() int {
		req, _ := http.NewRequest("GET", w.srv.URL+"/v1/convs", nil)
		req.Header.Set("X-HP-Device", phone.id)
		req.Header.Set("X-HP-Time", ts)
		req.Header.Set("X-HP-Nonce", nonce)
		req.Header.Set("X-HP-Body", hex.EncodeToString(sum[:]))
		req.Header.Set("X-HP-Sig", b64u(sig))
		resp, err := w.srv.Client().Do(req)
		if err != nil {
			t.Fatal(err)
		}
		resp.Body.Close()
		return resp.StatusCode
	}
	if replay() != 200 || replay() != 401 {
		t.Fatal("richiesta ripetuta accettata")
	}
	if st, _ := phone.do("POST", "/v1/send", []byte(`{"id":"`+newUUID()+`","conv":"`+conv+`","text":"a"}`), func(r *http.Request) {
		r.Body = io.NopCloser(strings.NewReader(`{"id":"` + newUUID() + `","conv":"` + conv + `","text":"b"}`))
	}); st != 401 {
		t.Fatal("corpo alterato accettato")
	}
	old := w.client(phone.id, phoneKey)
	old.now = func() time.Time { return w.now.Add(-2 * time.Minute) }
	if st, _ := old.do("GET", "/v1/convs", nil, nil); st != 401 {
		t.Fatal("firma vecchia accettata")
	}
	if st, _ := w.client(phone.id, mustKey(t)).do("GET", "/v1/convs", nil, nil); st != 401 {
		t.Fatal("chiave sbagliata accettata")
	}
	if st, _ := phone.post("/v1/pair/start", map[string]any{}); st != 403 {
		t.Fatal("il telefono ha avviato un'associazione")
	}
	if st, _ := phone.do("GET", "/v1/mac/inbox?after=0&wait=0", nil, nil); st != 403 {
		t.Fatal("il telefono ha letto la coda del Mac")
	}
	if st, _ := macG.post("/v1/send", map[string]any{"id": newUUID(), "conv": conv, "text": "x"}); st != 403 {
		t.Fatal("un Mac ha usato l'invio del telefono")
	}

	// --- Allegato: caricato dal Mac di Anna, scaricato dal telefono ---
	data := randBytes(150_000)
	dsum := sha256.Sum256(data)
	fid := newUUID()
	if st, _ := macA.post("/v1/mac/forward", map[string]any{"id": fid, "conv": conv, "fromName": "Anna", "kind": "file",
		"file": map[string]any{"name": "Tavola 1.pdf", "size": len(data), "sha256": hex.EncodeToString(dsum[:])}}); st != 200 {
		t.Fatal("forward file")
	}
	if st, _ := macA.do("PUT", "/v1/mac/file?id="+fid, data, nil); st != 409 {
		t.Fatal("caricato un allegato che nessuno ha chiesto")
	}
	_, a0 := macA.do("GET", "/v1/mac/inbox?after=0&wait=0", nil, nil)
	baseA := int64(0)
	for _, e := range a0["events"].([]any) {
		baseA = int64(e.(map[string]any)["cursor"].(float64))
	}
	if st, out := phone.do("GET", "/v1/file?id="+fid, nil, nil); st != 202 || out["senderMac"] != true {
		t.Fatalf("richiesta allegato: %d %v", st, out)
	}
	evs = inbox(t, macA, baseA)
	if len(evs) != 1 || evs[0]["type"] != "fileRequest" || evs[0]["ids"].([]any)[0] != fid {
		t.Fatalf("il Mac di Anna non riceve la richiesta del file: %v", evs)
	}
	phone.do("GET", "/v1/file?id="+fid, nil, nil) // seconda richiesta ravvicinata: nessun nuovo evento
	if len(inbox(t, macA, baseA+1)) != 0 {
		t.Fatal("richiesta del file ripetuta al Mac")
	}
	if st, _ := macG.do("PUT", "/v1/mac/file?id="+fid, data, nil); st != 403 {
		t.Fatal("caricato l'allegato di un altro")
	}
	if st, out := macA.do("PUT", "/v1/mac/file?id="+fid, data, nil); st != 200 || out["sha256"] != hex.EncodeToString(dsum[:]) {
		t.Fatalf("upload: %d %v", st, out)
	}
	req := func(c *client, uri string) (int, []byte) {
		sum := sha256.Sum256(nil)
		ts := strconv.FormatInt(w.now.UnixMilli(), 10)
		nonce := b64u(randBytes(16))
		sig, _ := signP1363(c.key, CanonicalRequest("GET", uri, ts, nonce, hex.EncodeToString(sum[:])))
		r, _ := http.NewRequest("GET", w.srv.URL+uri, nil)
		r.Header.Set("X-HP-Device", c.id)
		r.Header.Set("X-HP-Time", ts)
		r.Header.Set("X-HP-Nonce", nonce)
		r.Header.Set("X-HP-Body", hex.EncodeToString(sum[:]))
		r.Header.Set("X-HP-Sig", b64u(sig))
		resp, err := w.srv.Client().Do(r)
		if err != nil {
			t.Fatal(err)
		}
		defer resp.Body.Close()
		b, _ := io.ReadAll(resp.Body)
		return resp.StatusCode, b
	}
	if st, b := req(phone, "/v1/file?id="+fid); st != 200 || !bytes.Equal(b, data) {
		t.Fatalf("download: %d, %d byte", st, len(b))
	}
	fid2 := newUUID()
	macA.post("/v1/mac/forward", map[string]any{"id": fid2, "conv": conv, "kind": "file", "file": map[string]any{"name": "a", "sha256": strings.Repeat("0", 64)}})
	phone.do("GET", "/v1/file?id="+fid2, nil, nil)
	if st, _ := macA.do("PUT", "/v1/mac/file?id="+fid2, data, nil); st != 400 {
		t.Fatal("contenuto diverso dall'hash dichiarato accettato")
	}

	// --- Letto sul Mac di Giulio: il telefono non lo conta più ---
	_, cv = phone.do("GET", "/v1/convs", nil, nil)
	if findConv(cv, conv)["unread"].(float64) != 2 {
		t.Fatalf("non letti prima: %v", cv)
	}
	macG.post("/v1/mac/read", map[string]any{"ids": []string{fid2}})
	_, cv = phone.do("GET", "/v1/convs", nil, nil)
	if findConv(cv, conv)["unread"].(float64) != 0 {
		t.Fatalf("non letti dopo la lettura sul Mac: %v", cv)
	}

	// --- Chiamata: urgenza alta ---
	n0 := w.box.count()
	macA.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": conv, "fromName": "Anna", "kind": "ring"})
	waitFor(t, "notifica chiamata", func() bool { return w.box.count() == n0+1 })

	// --- Riavvio del Hub: tutto resta ---
	w.stop()
	w.start()
	macG.srv, macA.srv, phone.srv = w.srv, w.srv, w.srv
	_, cv = phone.do("GET", "/v1/convs", nil, nil)
	if c0 := findConv(cv, conv); c0["lastSeq"].(float64) != 5 || c0["unread"].(float64) != 1 {
		t.Fatalf("dopo il riavvio: %v", cv)
	}
	if st, b := req(phone, "/v1/file?id="+fid); st != 200 || !bytes.Equal(b, data) {
		t.Fatal("allegato perso al riavvio")
	}
	// Dopo 24 ore il NAS cancella l'allegato: torna disponibile solo a richiesta.
	w.now = w.now.Add(25 * time.Hour)
	w.hub.ExpireFiles()
	if _, err := os.Stat(filePath(w.dir, fid)); !os.IsNotExist(err) {
		t.Fatal("allegato ancora sul NAS dopo 24 ore")
	}
	if st, _ := req(phone, "/v1/file?id="+fid); st != 202 {
		t.Fatal("allegato scaduto ancora servito")
	}
	w.now = w.now.Add(-25 * time.Hour)
	if _, out := phone.post("/v1/send", map[string]any{"id": newUUID(), "conv": conv, "text": "dopo il riavvio"}); out["seq"].(float64) != 6 {
		t.Fatalf("sequenza dopo il riavvio: %v", out)
	}

	// --- Iscrizione scaduta (410): rimossa ---
	w.box.mu.Lock()
	w.box.status = 410
	w.box.mu.Unlock()
	macA.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": conv, "fromName": "Anna", "kind": "text", "text": "x"})
	waitFor(t, "rimozione iscrizione", func() bool {
		_, d := macG.do("GET", "/v1/devices", nil, nil)
		for _, x := range d["devices"].([]any) {
			if x.(map[string]any)["kind"] == "phone" {
				return x.(map[string]any)["push"] == false
			}
		}
		return false
	})

	// --- Revoca dal Mac di Giulio ---
	if st, _ := macA.post("/v1/device/revoke", map[string]any{"device": phone.id}); st != 404 {
		t.Fatal("Anna ha revocato il telefono di Giulio")
	}
	if st, _ := macG.post("/v1/device/revoke", map[string]any{"device": phone.id}); st != 200 {
		t.Fatal("revoca")
	}
	if st, _ := phone.do("GET", "/v1/convs", nil, nil); st != 401 {
		t.Fatal("dispositivo revocato ancora attivo")
	}
}

func TestPairingRefusedAndCaps(t *testing.T) {
	w := newWorld(t)
	defer w.stop()
	mac := w.enrollMac("mac-giulio", "Giulio")
	_, start := mac.post("/v1/pair/start", map[string]any{})
	k := mustKey(t)
	_, claim := plainPost(t, w.srv, "/v1/pair/claim", map[string]any{"code": start["code"], "pub": b64u(pubRaw(&k.PublicKey)), "name": "x"})
	mac.post("/v1/pair/decide", map[string]any{"pairId": claim["pairId"], "accept": false})
	if _, s := plainGet(t, w.srv, "/v1/pair/status?id="+claim["pairId"].(string)); s["state"] != "refused" || s["device"] != nil {
		t.Fatalf("rifiuto: %v", s)
	}
	_, caps := plainGet(t, w.srv, "/v1/caps")
	if caps["proto"].(float64) != ProtoVersion || caps["vapid"] != w.vapid.PublicKey() {
		t.Fatalf("caps: %v", caps)
	}
	// Mac: un secondo Mac della stessa persona sostituisce il primo.
	mac2 := w.enrollMac("mac-giulio", "Giulio")
	if st, _ := mac.do("GET", "/v1/devices", nil, nil); st != 401 {
		t.Fatal("il Mac sostituito è ancora attivo")
	}
	if st, _ := mac2.do("GET", "/v1/devices", nil, nil); st != 200 {
		t.Fatal("il nuovo Mac non funziona")
	}
	// Codice di un Mac senza id: rifiutato.
	resp, err := http.Post(w.adminSrv.URL+"/admin/enroll-mac", "application/json", nil)
	if err != nil {
		t.Fatal(err)
	}
	var out map[string]any
	json.NewDecoder(resp.Body).Decode(&out)
	if st, _ := plainPost(t, w.srv, "/v1/pair/claim", map[string]any{"code": out["code"], "pub": b64u(pubRaw(&k.PublicKey))}); st != 400 {
		t.Fatal("Mac senza id accettato")
	}
}

func TestGroupMembership(t *testing.T) {
	w := newWorld(t)
	defer w.stop()
	g := w.enrollMac("mac-giulio", "Giulio")
	a := w.enrollMac("mac-anna", "Anna")
	l := w.enrollMac("mac-luca", "Luca")
	conv, _ := ConvID("group", "progetto-jlr", "", "")
	if st, _ := g.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": conv, "members": []string{"mac-giulio", "mac-anna"}, "convName": "Progetto JLR", "kind": "text", "text": "x"}); st != 200 {
		t.Fatal("forward gruppo")
	}
	if st, _ := l.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": conv, "kind": "text", "text": "x"}); st != 403 {
		t.Fatal("non membro ha scritto nel gruppo")
	}
	if st, _ := a.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": conv, "kind": "text", "text": "y"}); st != 200 {
		t.Fatal("membro rifiutato")
	}
	_, cv := g.do("GET", "/v1/convs", nil, nil)
	if c0 := findConv(cv, conv); c0["name"] != "Progetto JLR" {
		t.Fatalf("nome del gruppo: %v", c0)
	}
	// "all": tutte le persone con un Mac associato.
	if st, _ := l.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": "all", "kind": "text", "text": "a tutti"}); st != 200 {
		t.Fatal("all")
	}
}

func TestPushText(t *testing.T) {
	w := newWorld(t)
	w.stop()
	w.showText = true
	w.start()
	defer w.stop()
	g := w.enrollMac("mac-giulio", "Giulio")
	a := w.enrollMac("mac-anna", "Anna")
	_, start := g.post("/v1/pair/start", map[string]any{})
	k := mustKey(t)
	_, claim := plainPost(t, w.srv, "/v1/pair/claim", map[string]any{"code": start["code"], "pub": b64u(pubRaw(&k.PublicKey)), "name": "x"})
	g.post("/v1/pair/decide", map[string]any{"pairId": claim["pairId"], "accept": true})
	_, ps := plainGet(t, w.srv, "/v1/pair/status?id="+claim["pairId"].(string))
	phone := w.client(ps["device"].(string), k)
	ua, _ := ecdh.P256().GenerateKey(rand.Reader)
	auth := randBytes(16)
	phone.post("/v1/push/subscribe", map[string]any{"endpoint": w.pushSrv.URL + "/p", "keys": map[string]string{"p256dh": b64u(ua.PublicKey().Bytes()), "auth": b64u(auth)}})
	conv, _ := ConvID("direct", "", "mac-giulio", "mac-anna")
	long := strings.Repeat("è", 3000) // 6000 byte: va tagliato
	for i, text := range []string{"Ciao, la tavola è pronta", long} {
		a.post("/v1/mac/forward", map[string]any{"id": newUUID(), "conv": conv, "fromName": "Anna", "kind": "text", "text": text})
		waitFor(t, "notifica", func() bool { return w.box.count() == i+1 })
		body := w.box.last()
		if len(body) > 4096 {
			t.Fatalf("notifica di %d byte, oltre il limite", len(body))
		}
		if bytes.Contains(body, []byte("tavola")) {
			t.Fatal("testo in chiaro nel corpo cifrato")
		}
		var pl map[string]any
		json.Unmarshal(decryptPush(t, body, ua, auth), &pl)
		got := pl["t"].(string)
		if i == 0 && got != text {
			t.Fatalf("testo: %q", got)
		}
		if i == 1 && (len(got) > pushTextMax || !strings.HasSuffix(got, "…") || !utf8.ValidString(got)) {
			t.Fatalf("taglio errato: %d byte", len(got))
		}
	}
}

func TestLoadOrCreateVAPID(t *testing.T) {
	p := filepath.Join(t.TempDir(), "s", "vapid.txt")
	v1, err := LoadOrCreateVAPID(p, "mailto:a@b.c")
	if err != nil {
		t.Fatal(err)
	}
	st, _ := os.Stat(p)
	if st.Mode().Perm() != 0o600 {
		t.Fatalf("permessi %v", st.Mode().Perm())
	}
	v2, _ := LoadOrCreateVAPID(p, "mailto:a@b.c")
	if v1.PublicKey() != v2.PublicKey() {
		t.Fatal("chiave VAPID rigenerata al secondo avvio")
	}
}

func TestPhotoFromPhone(t *testing.T) {
	w := newWorld(t)
	defer w.stop()
	g := w.enrollMac("mac-giulio", "Giulio")
	a := w.enrollMac("mac-anna", "Anna")
	_, start := g.post("/v1/pair/start", map[string]any{})
	k := mustKey(t)
	_, claim := plainPost(t, w.srv, "/v1/pair/claim", map[string]any{"code": start["code"], "pub": b64u(pubRaw(&k.PublicKey)), "name": "x"})
	g.post("/v1/pair/decide", map[string]any{"pairId": claim["pairId"], "accept": true})
	_, ps := plainGet(t, w.srv, "/v1/pair/status?id="+claim["pairId"].(string))
	phone := w.client(ps["device"].(string), k)
	photo := randBytes(300_000)
	upload := func(c *client, conv, id string, body []byte, mutate func(*http.Request)) int {
		st, _ := c.do("PUT", "/v1/upload?conv="+urlEscape(conv)+"&id="+id+"&name=IMG_0001.HEIC", body, mutate)
		return st
	}
	// Al proprio Mac
	me, _ := ConvID("me", "mac-giulio", "", "")
	id1 := newUUID()
	if st := upload(phone, me, id1, photo, nil); st != 200 {
		t.Fatalf("upload: %d", st)
	}
	evs := inbox(t, g, 1) // dopo l'evento di associazione
	if len(evs) != 1 || evs[0]["message"].(map[string]any)["file"].(map[string]any)["name"] != "IMG_0001.HEIC" {
		t.Fatalf("il Mac non riceve la foto: %v", evs)
	}
	if len(inbox(t, a, 0)) != 0 {
		t.Fatal("la foto per il proprio Mac è arrivata ad Anna")
	}
	if st, _ := a.do("GET", "/v1/file?id="+id1, nil, nil); st != 404 {
		t.Fatal("Anna può scaricare la foto privata di Giulio")
	}
	sum := sha256.Sum256(nil)
	get := func(c *client, id string) (int, []byte) {
		ts := strconv.FormatInt(w.now.UnixMilli(), 10)
		nonce := b64u(randBytes(16))
		uri := "/v1/file?id=" + id
		sig, _ := signP1363(c.key, CanonicalRequest("GET", uri, ts, nonce, hex.EncodeToString(sum[:])))
		r, _ := http.NewRequest("GET", w.srv.URL+uri, nil)
		r.Header.Set("X-HP-Device", c.id)
		r.Header.Set("X-HP-Time", ts)
		r.Header.Set("X-HP-Nonce", nonce)
		r.Header.Set("X-HP-Body", hex.EncodeToString(sum[:]))
		r.Header.Set("X-HP-Sig", b64u(sig))
		resp, err := w.srv.Client().Do(r)
		if err != nil {
			t.Fatal(err)
		}
		defer resp.Body.Close()
		b, _ := io.ReadAll(resp.Body)
		return resp.StatusCode, b
	}
	if st, b := get(g, id1); st != 200 || !bytes.Equal(b, photo) {
		t.Fatalf("il Mac non scarica la foto: %d", st)
	}
	if _, err := os.Stat(filePath(w.dir, id1)); !os.IsNotExist(err) {
		t.Fatal("la foto è rimasta sul NAS dopo la consegna al Mac")
	}
	// In una chat: resta finché entrambi i Mac non l'hanno presa.
	conv, _ := ConvID("direct", "", "mac-giulio", "mac-anna")
	id2 := newUUID()
	if st := upload(phone, conv, id2, photo, nil); st != 200 {
		t.Fatal("upload in chat")
	}
	get(a, id2)
	if _, err := os.Stat(filePath(w.dir, id2)); err != nil {
		t.Fatal("cancellata prima che il Mac di Giulio la scaricasse")
	}
	get(g, id2)
	if _, err := os.Stat(filePath(w.dir, id2)); !os.IsNotExist(err) {
		t.Fatal("non cancellata dopo la consegna a tutti i Mac")
	}
	// Corpo diverso dall'hash firmato.
	if st := upload(phone, me, newUUID(), photo, func(r *http.Request) {
		alt := randBytes(len(photo))
		r.Body = io.NopCloser(bytes.NewReader(alt))
		r.GetBody = nil
	}); st != 401 && st != 400 {
		t.Fatalf("corpo alterato accettato: %d", st)
	}
	// Conversazione altrui.
	other, _ := ConvID("me", "mac-anna", "", "")
	if st := upload(phone, other, newUUID(), photo, nil); st != 403 {
		t.Fatal("foto mandata al Mac di un altro")
	}
	// Dopo la riapertura gli allegati in attesa restano tracciati.
	id3 := newUUID()
	upload(phone, conv, id3, photo, nil)
	w.stop()
	w.start()
	g.srv, a.srv = w.srv, w.srv
	get(g, id3)
	get(a, id3)
	if _, err := os.Stat(filePath(w.dir, id3)); !os.IsNotExist(err) {
		t.Fatal("stato degli allegati in attesa perso al riavvio")
	}
}

func TestEnrollWindowAndPhones(t *testing.T) {
	w := newWorld(t)
	defer w.stop()
	k := mustKey(t)
	claim := func(person string, key *ecdsa.PrivateKey) (int, map[string]any) {
		return plainPost(t, w.srv, "/v1/pair/claim", map[string]any{"code": "", "pub": b64u(pubRaw(&key.PublicKey)), "name": "Mac", "person": person, "personName": "P " + person})
	}
	if st, _ := claim("mac-x", k); st != 403 {
		t.Fatal("associazione senza codice a finestra chiusa")
	}
	resp, err := http.Post(w.adminSrv.URL+"/admin/enroll-open?minutes=30", "application/json", nil)
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	st, out := claim("mac-x", k)
	if st != 200 {
		t.Fatalf("finestra aperta: %d %v", st, out)
	}
	_, s := plainGet(t, w.srv, "/v1/pair/status?id="+out["pairId"].(string))
	mac := w.client(s["device"].(string), k)
	if st, _ := claim("mac-x", mustKey(t)); st != 409 {
		t.Fatal("sostituito un Mac esistente senza codice")
	}
	_, ph := mac.do("GET", "/v1/mac/phones", nil, nil)
	if len(ph["persons"].([]any)) != 0 {
		t.Fatal("telefoni inesistenti")
	}
	_, start := mac.post("/v1/pair/start", map[string]any{})
	pk := mustKey(t)
	_, c := plainPost(t, w.srv, "/v1/pair/claim", map[string]any{"code": start["code"], "pub": b64u(pubRaw(&pk.PublicKey)), "name": "iPhone"})
	mac.post("/v1/pair/decide", map[string]any{"pairId": c["pairId"], "accept": true})
	_, ph = mac.do("GET", "/v1/mac/phones", nil, nil)
	if p := ph["persons"].([]any); len(p) != 1 || p[0] != "mac-x" {
		t.Fatalf("telefoni: %v", ph)
	}
	w.now = w.now.Add(31 * time.Minute)
	if st, _ := claim("mac-y", mustKey(t)); st != 403 {
		t.Fatal("finestra non scaduta")
	}
	w.now = w.now.Add(-31 * time.Minute)
	// File troppo grande: il telefono lo sa subito, il Mac non viene disturbato.
	conv, _ := ConvID("me", "mac-x", "", "")
	fid := newUUID()
	mac.post("/v1/mac/forward", map[string]any{"id": fid, "conv": conv, "kind": "file", "file": map[string]any{"name": "rilievo.zip", "size": 5 << 30}})
	phone := w.client(s["device"].(string), k) // il Mac stesso legge come membro
	if st, _ := phone.do("GET", "/v1/file?id="+fid, nil, nil); st != 413 {
		t.Fatalf("file da 5 GB chiesto al Mac: %d", st)
	}
}

// Firma prodotta da macOS (SecKey, come in Hyper+): la esegue la CI su macOS con tools/connect-sig.swift.
func TestSwiftSignature(t *testing.T) {
	pubS, msgS, sigS := os.Getenv("HP_SWIFT_PUB"), os.Getenv("HP_SWIFT_MSG"), os.Getenv("HP_SWIFT_SIG")
	if pubS == "" {
		t.Skip("solo in CI su macOS")
	}
	pub, msg, sig := mustB64(t, pubS), mustB64(t, msgS), mustB64(t, sigS)
	pk, err := ParsePublicKey(pub)
	if err != nil {
		t.Fatalf("chiave di macOS non accettata: %v", err)
	}
	if len(sig) == 64 {
		t.Fatal("atteso DER da SecKey")
	}
	if !VerifySig(pk, msg, sig) {
		t.Fatal("firma di macOS non verificata dal Hub")
	}
	msg[0] ^= 1
	if VerifySig(pk, msg, sig) {
		t.Fatal("messaggio alterato accettato")
	}
}

// findConv: la voce di una conversazione nella risposta di /v1/convs (vuota se manca).
func findConv(cv map[string]any, conv string) map[string]any {
	for _, c := range cv["convs"].([]any) {
		if m := c.(map[string]any); m["conv"] == conv {
			return m
		}
	}
	return map[string]any{"unread": -1.0}
}

// Aggiornamenti (modifica, elimina, reazione, fissa, "Ricevuto"), risposte e citazioni, in entrambe le direzioni.
func TestUpdatesAndQuotes(t *testing.T) {
	w := newWorld(t)
	defer w.stop()
	g := w.enrollMac("mac-giulio", "Giulio")
	a := w.enrollMac("mac-anna", "Anna")
	_, start := g.post("/v1/pair/start", map[string]any{})
	k := mustKey(t)
	_, claim := plainPost(t, w.srv, "/v1/pair/claim", map[string]any{"code": start["code"], "pub": b64u(pubRaw(&k.PublicKey)), "name": "x"})
	g.post("/v1/pair/decide", map[string]any{"pairId": claim["pairId"], "accept": true})
	_, ps := plainGet(t, w.srv, "/v1/pair/status?id="+claim["pairId"].(string))
	phone := w.client(ps["device"].(string), k)
	conv, _ := ConvID("direct", "", "mac-giulio", "mac-anna")

	// Anna scrive dal Mac, con citazione di una frase
	m1, m2 := newUUID(), newUUID()
	if st, out := a.post("/v1/mac/forward", map[string]any{"id": m1, "conv": conv, "fromName": "Anna", "kind": "text", "text": "Tavola A1 pronta"}); st != 200 {
		t.Fatalf("forward: %v", out)
	}
	if st, out := a.post("/v1/mac/forward", map[string]any{"id": m2, "conv": conv, "fromName": "Anna", "kind": "text", "text": "sì", "quote": "pronta", "quoteOf": m1}); st != 200 {
		t.Fatalf("forward con citazione: %v", out)
	}
	upd := func(c *client, path, op, ref, text string, on bool) int {
		st, _ := c.post(path, map[string]any{"id": newUUID(), "conv": conv, "fromName": "x", "kind": "update", "op": op, "ref": ref, "text": text, "on": on})
		return st
	}
	// Anna modifica il suo messaggio dal Mac: ammesso; Giulio dal telefono no
	if st := upd(a, "/v1/mac/forward", "edit", m1, "Tavola A1 e A2 pronte", false); st != 200 {
		t.Fatalf("modifica dell'autore: %d", st)
	}
	if st := upd(phone, "/v1/send", "edit", m1, "hackerato", false); st != 403 {
		t.Fatalf("modifica di un altro accettata: %d", st)
	}
	if st := upd(phone, "/v1/send", "delete", m1, "", false); st != 403 {
		t.Fatalf("eliminazione di un altro accettata: %d", st)
	}
	// reazione e "Ricevuto" dal telefono di Giulio: ammessi; reazione inventata no
	if st := upd(phone, "/v1/send", "react", m1, "👍", true); st != 200 {
		t.Fatalf("reazione: %d", st)
	}
	if st := upd(phone, "/v1/send", "react", m1, "<script>", true); st != 422 {
		t.Fatalf("reazione non ammessa accettata: %d", st)
	}
	if st := upd(a, "/v1/mac/forward", "askack", m1, "", true); st != 200 {
		t.Fatalf("richiesta di Ricevuto: %d", st)
	}
	if st := upd(phone, "/v1/send", "ack", m1, "", true); st != 200 {
		t.Fatalf("Ricevuto: %d", st)
	}
	if st := upd(a, "/v1/mac/forward", "ack", m1, "", true); st != 400 {
		t.Fatalf("l'autore conferma da sé: %d", st)
	}
	if st := upd(phone, "/v1/send", "pin", newUUID(), "", true); st != 404 {
		t.Fatalf("aggiornamento di un messaggio inesistente: %d", st)
	}
	other, _ := ConvID("all", "", "", "")
	if st, _ := phone.post("/v1/send", map[string]any{"id": newUUID(), "conv": other, "kind": "update", "op": "pin", "ref": m1, "on": true}); st != 400 {
		t.Fatalf("aggiornamento da un'altra conversazione: %d", st)
	}
	// gli aggiornamenti non contano come non letti
	_, cs := phone.do("GET", "/v1/convs", nil, nil)
	cv := findConv(cs, conv)
	if cv == nil || cv["unread"].(float64) != 2 {
		t.Fatalf("non letti con gli aggiornamenti: %v", cv)
	}
	// il telefono riceve citazione e aggiornamenti nella cronologia
	_, ms := phone.do("GET", "/v1/messages?conv="+urlEscape(conv)+"&after=0", nil, nil)
	list := ms["messages"].([]any)
	if len(list) != 6 || list[1].(map[string]any)["quoteOf"] != m1 || list[2].(map[string]any)["op"] != "edit" {
		t.Fatalf("cronologia: %v", list)
	}
	// il Mac di Giulio riceve gli aggiornamenti fatti dal suo telefono
	evs := inbox(t, g, 1)
	var ops []string
	for _, e := range evs {
		if m, ok := e["message"].(map[string]any); ok && m["kind"] == "update" {
			ops = append(ops, m["op"].(string))
		}
	}
	if strings.Join(ops, ",") != "react,ack" {
		t.Fatalf("aggiornamenti verso il Mac: %v", ops)
	}
	// risposta con citazione dal telefono
	if st, out := phone.post("/v1/send", map[string]any{"id": newUUID(), "conv": conv, "text": "ok", "quote": "Tavola A1", "quoteOf": m1}); st != 200 {
		t.Fatalf("citazione dal telefono: %v", out)
	}
}
