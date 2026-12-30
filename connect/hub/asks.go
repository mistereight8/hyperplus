package hub

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"
)

// Domande del telefono al proprio Mac (pratiche, lavori da fare, votazioni, decisioni). Il Hub fa solo da passaggio:
// domanda e risposta stanno in memoria finché servono e non si scrivono mai sul NAS. Se il Mac è spento il telefono lo sa subito.

const (
	maxAnswer  = 8 << 20 // una risposta (le immagini delle votazioni passano di qui, una alla volta)
	maxAskArgs = 64 << 10
	asksPerson = 12 // domande aperte insieme per persona
)

// Ask è ciò che il Mac riceve insieme agli eventi della sua coda.
type Ask struct {
	ID    string          `json:"id"`
	Op    string          `json:"op"`
	Args  json.RawMessage `json:"args,omitempty"`
	Phone string          `json:"phone"` // nome del dispositivo che chiede
}

type askWait struct {
	owner string
	reply chan json.RawMessage
}

type asks struct {
	mu   sync.Mutex
	todo map[string][]Ask    // persona -> domande non ancora consegnate al Mac
	open map[string]*askWait // id -> chi aspetta
	seen map[string]int64    // persona -> ultima volta che un Mac capace di rispondere era in ascolto (ms)
	busy map[string]int      // persona -> Mac in ascolto proprio adesso
}

func newAsks() *asks {
	return &asks{todo: map[string][]Ask{}, open: map[string]*askWait{}, seen: map[string]int64{}, busy: map[string]int{}}
}

// take consegna al Mac le domande in attesa (una volta sola).
func (a *asks) take(person string) []Ask {
	a.mu.Lock()
	defer a.mu.Unlock()
	l := a.todo[person]
	delete(a.todo, person)
	return l
}

func (a *asks) listening(person string, delta int, now int64) {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.busy[person] += delta
	if a.busy[person] <= 0 {
		delete(a.busy, person)
	}
	a.seen[person] = now
}

// ready: un Mac di questa persona è in ascolto, o lo era pochi secondi fa (tra un'attesa e l'altra).
func (a *asks) ready(person string, now int64) bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.busy[person] > 0 || now-a.seen[person] < 15000
}

func validOp(op string) bool {
	if op == "" || len(op) > 40 {
		return false
	}
	for _, c := range op {
		if (c < 'a' || c > 'z') && c != '.' {
			return false
		}
	}
	return true
}

// phoneAsk: la richiesta resta aperta finché il Mac risponde (o fino all'attesa massima).
func (h *Hub) phoneAsk(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in struct {
		ID   string          `json:"id"`
		Op   string          `json:"op"`
		Args json.RawMessage `json:"args"`
	}
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	if !validUUID(in.ID) || !validOp(in.Op) || len(in.Args) > maxAskArgs {
		return httpErr{400, "domanda non valida"}
	}
	if !h.asks.ready(d.Owner, h.cfg.Now().UnixMilli()) {
		return httpErr{409, "il tuo Mac non è in ascolto"}
	}
	aw := &askWait{owner: d.Owner, reply: make(chan json.RawMessage, 1)}
	h.asks.mu.Lock()
	n := 0
	for _, x := range h.asks.open {
		if x.owner == d.Owner {
			n++
		}
	}
	if _, dup := h.asks.open[in.ID]; dup || n >= asksPerson {
		h.asks.mu.Unlock()
		return httpErr{429, "troppe domande insieme: riprova"}
	}
	h.asks.open[in.ID] = aw
	h.asks.todo[d.Owner] = append(h.asks.todo[d.Owner], Ask{ID: in.ID, Op: in.Op, Args: in.Args, Phone: d.Name})
	h.asks.mu.Unlock()
	defer func() {
		h.asks.mu.Lock()
		delete(h.asks.open, in.ID)
		l := h.asks.todo[d.Owner][:0:0]
		for _, x := range h.asks.todo[d.Owner] {
			if x.ID != in.ID {
				l = append(l, x)
			}
		}
		if len(l) == 0 {
			delete(h.asks.todo, d.Owner)
		} else {
			h.asks.todo[d.Owner] = l
		}
		h.asks.mu.Unlock()
	}()
	h.wake(d.Owner)
	t := time.NewTimer(h.cfg.PollWait)
	defer t.Stop()
	select {
	case b := <-aw.reply:
		ok(w, b)
	case <-t.C:
		return httpErr{504, "il tuo Mac non ha risposto"}
	case <-r.Context().Done():
	}
	return nil
}

func (h *Hub) macAnswer(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in struct {
		ID   string          `json:"id"`
		Body json.RawMessage `json:"body"`
	}
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	h.asks.mu.Lock()
	aw := h.asks.open[in.ID]
	h.asks.mu.Unlock()
	if aw == nil || aw.owner != d.Owner || len(in.Body) == 0 {
		return httpErr{404, "nessuno aspetta questa risposta"}
	}
	select {
	case aw.reply <- in.Body:
	default:
	}
	ok(w, map[string]any{"ok": true})
	return nil
}

// macNotify: un avviso del proprio Mac (scadenze) ai propri telefoni. Non si conserva: parte solo la notifica.
func (h *Hub) macNotify(w http.ResponseWriter, r *http.Request, d *Device, body []byte) error {
	var in struct {
		ID    string `json:"id"`
		Title string `json:"title"`
		Body  string `json:"body"`
		View  string `json:"view"` // sezione da aprire nell'app
	}
	if err := readJSON(r, body, &in); err != nil {
		return err
	}
	if !validUUID(in.ID) || in.Title == "" || (in.View != "" && !validOp(in.View)) {
		return httpErr{400, "avviso non valido"}
	}
	p := map[string]any{"k": "avviso", "id": in.ID, "f": clip(in.Title, 120), "v": in.View}
	if h.cfg.ShowText {
		p["t"] = clipBytes(in.Body, 1000)
	}
	b, _ := json.Marshal(p)
	n := 0
	h.store.mu.Lock()
	var to []string
	for _, x := range h.store.st.Devices {
		if x.Owner == d.Owner && x.Kind == "phone" && x.Sub != nil {
			to = append(to, x.ID)
		}
	}
	h.store.mu.Unlock()
	if h.push != nil {
		for _, id := range to {
			select {
			case h.pushQ <- pushJob{id, b, "normal"}:
				n++
			default:
			}
		}
	}
	ok(w, map[string]any{"phones": n})
	return nil
}
