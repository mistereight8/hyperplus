package hub

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/binary"
	"errors"
	"fmt"
	"sync"
	"time"
)

const (
	PairTTL         = 2 * time.Minute
	PairMaxAttempts = 5 // tentativi errati per codice; al quinto tutti i codici attivi decadono (C10)
)

// PairReq è un'associazione in corso, mostrata al Mac per la conferma.
type PairReq struct {
	ID          string `json:"id"`
	Owner       string `json:"owner"`
	Kind        string `json:"kind"` // "phone" o "mac"
	DeviceName  string `json:"deviceName,omitempty"`
	Fingerprint string `json:"fingerprint,omitempty"`
	State       string `json:"state"` // "waiting" (codice emesso), "claimed" (in attesa di conferma), "done", "refused"
	Expires     int64  `json:"expires"`

	code   string
	pub    []byte
	device string
}

type pairing struct {
	mu       sync.Mutex
	reqs     map[string]*PairReq
	failures int
	now      func() time.Time
}

func newPairing(now func() time.Time) *pairing {
	return &pairing{reqs: map[string]*PairReq{}, now: now}
}

func sixDigits() string {
	var b [8]byte
	rand.Read(b[:])
	return fmt.Sprintf("%06d", binary.BigEndian.Uint64(b[:])%1000000)
}

func (p *pairing) gcLocked() {
	now := p.now().UnixMilli()
	for id, r := range p.reqs {
		expired := r.Expires < now
		if expired && r.State == "waiting" || r.Expires+int64(PairTTL/time.Millisecond) < now {
			delete(p.reqs, id)
		}
	}
	if len(p.reqs) == 0 {
		p.failures = 0
	}
}

// start: il Mac del proprietario (o la riga di comando per i Mac) chiede un codice.
func (p *pairing) start(owner, kind string) (*PairReq, string) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.gcLocked()
	code := sixDigits()
	for p.codeInUseLocked(code) {
		code = sixDigits()
	}
	r := &PairReq{ID: randID(), Owner: owner, Kind: kind, State: "waiting", Expires: p.now().Add(PairTTL).UnixMilli(), code: code}
	p.reqs[r.ID] = r
	return r, code
}

func (p *pairing) codeInUseLocked(code string) bool {
	for _, r := range p.reqs {
		if r.State == "waiting" && r.code == code {
			return true
		}
	}
	return false
}

var errPairCode = errors.New("codice non valido o scaduto")

// claim: il dispositivo nuovo presenta il codice e la sua chiave pubblica.
func (p *pairing) claim(code string, pub []byte, name string) (*PairReq, error) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.gcLocked()
	now := p.now().UnixMilli()
	for _, r := range p.reqs {
		if r.State == "waiting" && r.Expires >= now && subtle.ConstantTimeCompare([]byte(r.code), []byte(code)) == 1 {
			r.State = "claimed"
			r.pub = pub
			r.DeviceName = name
			r.Fingerprint = Fingerprint(pub)
			r.device = randID()
			r.code = ""
			return r, nil
		}
	}
	p.failures++
	if p.failures >= PairMaxAttempts {
		for id, r := range p.reqs {
			if r.State == "waiting" {
				delete(p.reqs, id)
			}
		}
		p.failures = 0
	}
	return nil, errPairCode
}

// decide: il Mac del proprietario conferma o rifiuta (confronta l'impronta mostrata dal telefono).
func (p *pairing) decide(owner, id string, ok bool) (*PairReq, error) {
	p.mu.Lock()
	defer p.mu.Unlock()
	r := p.reqs[id]
	if r == nil || r.Owner != owner || r.State != "claimed" {
		return nil, errors.New("associazione non trovata")
	}
	if ok {
		r.State = "done"
	} else {
		r.State = "refused"
	}
	cp := *r
	return &cp, nil
}

func (p *pairing) get(id string) *PairReq {
	p.mu.Lock()
	defer p.mu.Unlock()
	if r := p.reqs[id]; r != nil {
		cp := *r
		return &cp
	}
	return nil
}
