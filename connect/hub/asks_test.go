package hub

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"
	"testing"
	"time"
)

// phoneFor collega un telefono al Mac dato.
func (w *world) phoneFor(mac *client) *client {
	st, out := mac.post("/v1/pair/start", map[string]any{})
	if st != 200 {
		w.t.Fatal(out)
	}
	k := mustKey(w.t)
	st, res := plainPost(w.t, w.srv, "/v1/pair/claim", map[string]any{"code": out["code"], "pub": b64u(pubRaw(&k.PublicKey)), "name": "iPhone"})
	if st != 200 {
		w.t.Fatal(res)
	}
	mac.post("/v1/pair/decide", map[string]any{"pairId": res["pairId"], "accept": true})
	_, s := plainGet(w.t, w.srv, "/v1/pair/status?id="+res["pairId"].(string))
	return w.client(s["device"].(string), k)
}

func TestAsks(t *testing.T) {
	w := newWorld(t)
	defer w.stop()
	mac, other := w.enrollMac("mac-a", "Anna"), w.enrollMac("mac-b", "Bruno")
	phone := w.phoneFor(mac)
	ask := func(id string) (int, map[string]any) {
		return phone.post("/v1/ask", map[string]any{"id": id, "op": "lavori", "args": map[string]any{"x": 1}})
	}
	// nessun Mac in ascolto: risposta immediata
	t0 := time.Now()
	if st, _ := ask(newUUID()); st != 409 || time.Since(t0) > time.Second {
		t.Fatalf("Mac spento: %d dopo %v", st, time.Since(t0))
	}
	// un Mac con una versione vecchia riceve i suoi eventi ma non le domande, e non conta come pronto
	inbox(t, mac, 0)
	if st, _ := ask(newUUID()); st != 409 {
		t.Fatal("versione vecchia considerata pronta", st)
	}
	// Mac nuovo in attesa: domanda, risposta
	last := int64(0)
	for _, e := range inbox(t, mac, 0) {
		last = int64(e["cursor"].(float64))
	}
	poll := func(m *client) []any {
		st, out := m.do("GET", fmt.Sprintf("/v1/mac/inbox?after=%d&wait=2&asks=1", last), nil, nil)
		if st != 200 {
			t.Errorf("attesa: %d", st)
		}
		l, _ := out["asks"].([]any)
		return l
	}
	id := newUUID()
	done := make(chan struct{})
	go func() {
		defer close(done)
		l := poll(mac)
		if len(l) != 1 {
			t.Errorf("domande arrivate: %v", l)
			return
		}
		q := l[0].(map[string]any)
		if q["id"] != id || q["op"] != "lavori" || q["args"].(map[string]any)["x"].(float64) != 1 || q["phone"] != "iPhone" {
			t.Errorf("domanda: %v", q)
		}
		// il Mac di un altro non può rispondere al posto suo
		if st, _ := other.post("/v1/mac/answer", map[string]any{"id": id, "body": map[string]any{"falso": true}}); st != 404 {
			t.Errorf("risposta di un altro Mac: %d", st)
		}
		if st, _ := mac.post("/v1/mac/answer", map[string]any{"id": id, "body": map[string]any{"grande": strings.Repeat("a", 3<<20)}}); st != 200 {
			t.Errorf("risposta: %d", st)
		}
	}()
	time.Sleep(200 * time.Millisecond)
	st, out := ask(id)
	<-done
	if st != 200 || len(out["grande"].(string)) != 3<<20 {
		t.Fatalf("risposta al telefono: %d", st)
	}
	// Mac in ascolto che non risponde: scade, e la domanda non resta in giro
	go poll(mac)
	time.Sleep(200 * time.Millisecond)
	if st, _ := ask(newUUID()); st != 504 {
		t.Fatal("scadenza", st)
	}
	w.hub.asks.mu.Lock()
	n := len(w.hub.asks.open) + len(w.hub.asks.todo)
	w.hub.asks.mu.Unlock()
	if n != 0 {
		t.Fatal("domande rimaste in memoria", n)
	}
	// un Mac non può fare domande, un telefono non può rispondere
	if st, _ := mac.post("/v1/ask", map[string]any{"id": newUUID(), "op": "lavori"}); st != 403 {
		t.Fatal("Mac che chiede", st)
	}
	if st, _ := phone.post("/v1/mac/answer", map[string]any{"id": newUUID(), "body": 1}); st != 403 {
		t.Fatal("telefono che risponde", st)
	}
	if st, _ := phone.post("/v1/ask", map[string]any{"id": newUUID(), "op": "../x"}); st != 400 {
		t.Fatal("operazione strana", st)
	}
	// niente di tutto questo finisce sul disco
	raw, _ := os.ReadFile(w.dir + "/state.enc")
	plain, err := w.hub.store.seal.Open(raw, "state")
	if err != nil || bytes.Contains(plain, []byte("lavori")) || bytes.Contains(plain, []byte("grande")) {
		t.Fatal("domande scritte sul NAS", err)
	}
}

func TestNotifyAndPending(t *testing.T) {
	w := newWorld(t)
	w.showText = true
	w.hub.cfg.ShowText = true
	defer w.stop()
	mac, other := w.enrollMac("mac-a", "Anna"), w.enrollMac("mac-b", "Bruno")
	phone := w.phoneFor(mac)
	// avviso: senza iscrizione non parte niente, con l'iscrizione arriva cifrato
	n := map[string]any{"id": newUUID(), "title": "Fine lavori domani", "body": "Casa Rossi", "view": "pratiche"}
	if _, out := mac.post("/v1/mac/notify", n); out["phones"].(float64) != 0 {
		t.Fatal("avviso senza telefoni", out)
	}
	ua := mustKey(t)
	ec, _ := ua.ECDH()
	auth := randBytes(16)
	if st, out := phone.post("/v1/push/subscribe", map[string]any{"endpoint": w.pushSrv.URL + "/p", "keys": map[string]any{"p256dh": b64u(pubRaw(&ua.PublicKey)), "auth": b64u(auth)}}); st != 200 {
		t.Fatal(out)
	}
	if _, out := mac.post("/v1/mac/notify", n); out["phones"].(float64) != 1 {
		t.Fatal("avviso", out)
	}
	if _, out := other.post("/v1/mac/notify", n); out["phones"].(float64) != 0 {
		t.Fatal("avviso di un altro Mac sul mio telefono", out)
	}
	waitFor(t, "avviso", func() bool { return w.box.count() == 1 })
	var p map[string]any
	json.Unmarshal(decryptPush(t, w.box.last(), ec, auth), &p)
	if p["k"] != "avviso" || p["f"] != "Fine lavori domani" || p["t"] != "Casa Rossi" || p["v"] != "pratiche" || p["c"] != nil {
		t.Fatal("contenuto dell'avviso", p)
	}
	// foto dal telefono con il Mac spento da giorni: resta finché il Mac la prende, e porta l'ora in cui è stata fatta
	id, data := newUUID(), randBytes(5000)
	at := w.now.Add(-48 * time.Hour).UnixMilli()
	sum := sha256.Sum256(data)
	st, out := phone.do("PUT", fmt.Sprintf("/v1/upload?conv=%s&id=%s&name=foto.jpg&date=%d", urlEscape("m:mac-a"), id, at), data, func(r *http.Request) { r.Header.Set("X-HP-Body", hex.EncodeToString(sum[:])) })
	if st != 200 {
		t.Fatal(st, out)
	}
	w.now = w.now.Add(5 * 24 * time.Hour)
	w.hub.ExpireFiles()
	if _, err := os.Stat(filePath(w.dir, id)); err != nil {
		t.Fatal("foto mai scaricata cancellata dopo 5 giorni")
	}
	found := false
	for _, e := range inbox(t, mac, 0) {
		if m, _ := e["message"].(map[string]any); m != nil && m["id"] == id {
			found = int64(m["date"].(float64)) == at
		}
	}
	if !found {
		t.Fatal("ora della foto persa")
	}
	w.now = w.now.Add(31 * 24 * time.Hour)
	w.hub.ExpireFiles()
	if _, err := os.Stat(filePath(w.dir, id)); !os.IsNotExist(err) {
		t.Fatal("foto ancora sul NAS dopo un mese")
	}
	if len(w.hub.store.st.Pending) != 0 {
		t.Fatal("attese non ripulite")
	}
}
