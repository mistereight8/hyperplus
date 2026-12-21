package hub

import (
	"bufio"
	"bytes"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"sync"
)

// Person è una persona dello studio, identificata dall'id del suo Mac.
type Person struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// Device è un telefono o un Mac associato, con la sua chiave pubblica P-256.
type Device struct {
	ID       string           `json:"id"`
	Owner    string           `json:"owner"`
	Name     string           `json:"name"`
	Kind     string           `json:"kind"` // "phone" o "mac"
	Pub      []byte           `json:"pub"`  // punto non compresso, 65 byte
	Created  int64            `json:"created"`
	LastSeen int64            `json:"lastSeen"`
	Sub      *Subscription    `json:"sub,omitempty"`
	Read     map[string]int64 `json:"read,omitempty"` // "letto fino a N" per conversazione
}

// Conv conserva membri e ultima sequenza di una conversazione.
type Conv struct {
	ID      string   `json:"id"`
	Members []string `json:"members,omitempty"` // vuoto per "all": tutte le persone
	Name    string   `json:"name,omitempty"`    // nome del gruppo, dal Mac
	LastSeq int64    `json:"lastSeq"`
}

type state struct {
	Persons map[string]*Person  `json:"persons"`
	Devices map[string]*Device  `json:"devices"`
	Convs   map[string]*Conv    `json:"convs"`
	Seen    map[string]string   `json:"seen"`    // id messaggio -> "conv\x00seq" (deduplicazione)
	Pending map[string][]string `json:"pending"` // allegati dal telefono: persone il cui Mac non l'ha ancora scaricato
	MacNext map[string]int64    `json:"macNext"` // prossimo cursore per persona
	MacQ    map[string][]Event  `json:"macQ"`    // eventi non ancora confermati, per persona
}

// Store: stato in un file cifrato, messaggi in un registro cifrato per conversazione (solo aggiunte).
type Store struct {
	mu   sync.Mutex
	dir  string
	seal *Sealer
	st   state
	msgs map[string][]Message
}

func OpenStore(dir string, seal *Sealer) (*Store, error) {
	if err := os.MkdirAll(filepath.Join(dir, "msgs"), 0o700); err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Join(dir, "files"), 0o700); err != nil {
		return nil, err
	}
	s := &Store{dir: dir, seal: seal, msgs: map[string][]Message{}}
	s.st = state{Persons: map[string]*Person{}, Devices: map[string]*Device{}, Convs: map[string]*Conv{},
		Seen: map[string]string{}, Pending: map[string][]string{}, MacNext: map[string]int64{}, MacQ: map[string][]Event{}}
	raw, err := os.ReadFile(filepath.Join(dir, "state.enc"))
	if err == nil {
		plain, err := seal.Open(raw, "state")
		if err != nil {
			return nil, errors.New("stato illeggibile: chiave dei dati errata o file danneggiato")
		}
		if err := json.Unmarshal(plain, &s.st); err != nil {
			return nil, err
		}
	} else if !os.IsNotExist(err) {
		return nil, err
	}
	if s.st.Pending == nil {
		s.st.Pending = map[string][]string{}
	}
	for id := range s.st.Convs {
		if err := s.loadConv(id); err != nil {
			return nil, err
		}
	}
	return s, nil
}

func convFile(dir, conv string) string {
	h := sha256.Sum256([]byte(conv))
	return filepath.Join(dir, "msgs", hex.EncodeToString(h[:12])+".log")
}

func (s *Store) loadConv(conv string) error {
	f, err := os.Open(convFile(s.dir, conv))
	if os.IsNotExist(err) {
		return nil
	}
	if err != nil {
		return err
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	sc.Buffer(make([]byte, 1<<20), 1<<24)
	for sc.Scan() {
		line := bytes.TrimSpace(sc.Bytes())
		if len(line) == 0 {
			continue
		}
		raw, err := base64.StdEncoding.DecodeString(string(line))
		if err != nil {
			continue // riga troncata da uno spegnimento: si scarta, le altre restano valide
		}
		plain, err := s.seal.Open(raw, "msg:"+conv)
		if err != nil {
			return fmt.Errorf("conversazione %q illeggibile", conv)
		}
		var m Message
		if json.Unmarshal(plain, &m) == nil {
			if m.File != nil { // il registro è solo in aggiunta: lo stato "caricato" si ricava dal file
				_, err := os.Stat(filePath(s.dir, m.ID))
				m.File.Stored = err == nil
			}
			s.msgs[conv] = append(s.msgs[conv], m)
		}
	}
	return sc.Err()
}

// saveLocked scrive lo stato in modo atomico (file temporaneo + rinomina).
func (s *Store) saveLocked() error {
	plain, err := json.Marshal(&s.st)
	if err != nil {
		return err
	}
	tmp := filepath.Join(s.dir, "state.enc.tmp")
	if err := os.WriteFile(tmp, s.seal.Seal(plain, "state"), 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, filepath.Join(s.dir, "state.enc"))
}

func (s *Store) appendLocked(m Message) error {
	plain, _ := json.Marshal(m)
	line := base64.StdEncoding.EncodeToString(s.seal.Seal(plain, "msg:"+m.Conv)) + "\n"
	f, err := os.OpenFile(convFile(s.dir, m.Conv), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	defer f.Close()
	if _, err := f.WriteString(line); err != nil {
		return err
	}
	return f.Sync()
}

// ---- Conversazioni ----

// ConvID normalizza il riferimento di conversazione. kind: all, group, direct.
func ConvID(kind, id string, a, b string) (string, error) {
	switch kind {
	case "all":
		return "all", nil
	case "group":
		if id == "" {
			return "", errors.New("gruppo senza id")
		}
		return "g:" + id, nil
	case "me":
		if id == "" {
			return "", errors.New("persona mancante")
		}
		return "m:" + id, nil
	case "direct":
		if a == "" || b == "" || a == b {
			return "", errors.New("conversazione diretta non valida")
		}
		if a > b {
			a, b = b, a
		}
		return "d:" + a + "|" + b, nil
	}
	return "", errors.New("tipo di conversazione sconosciuto")
}

func validConv(c string) bool {
	if c == "all" {
		return true
	}
	if len(c) > 2 && (c[:2] == "g:" || c[:2] == "d:" || c[:2] == "m:") {
		return len(c) < 300
	}
	return false
}

// membersLocked: chi fa parte della conversazione.
func (s *Store) membersLocked(conv string) []string {
	if len(conv) > 2 && conv[:2] == "m:" { // "Il mio Mac": solo la persona stessa
		return []string{conv[2:]}
	}
	if conv == "all" {
		out := make([]string, 0, len(s.st.Persons))
		for id := range s.st.Persons {
			out = append(out, id)
		}
		sort.Strings(out)
		return out
	}
	if len(conv) > 2 && conv[:2] == "d:" {
		for i := 2; i < len(conv); i++ {
			if conv[i] == '|' {
				return []string{conv[2:i], conv[i+1:]}
			}
		}
	}
	if c := s.st.Convs[conv]; c != nil {
		return append([]string{}, c.Members...)
	}
	return nil
}

func isMember(members []string, p string) bool {
	for _, m := range members {
		if m == p {
			return true
		}
	}
	return false
}

// AddMessage assegna la sequenza e salva. Se l'id c'è già restituisce il messaggio esistente e dup=true.
func (s *Store) addMessageLocked(m Message) (Message, bool, error) {
	if ref, ok := s.st.Seen[m.ID]; ok {
		for i := 0; i < len(ref); i++ {
			if ref[i] == 0 {
				conv := ref[:i]
				var seq int64
				fmt.Sscan(ref[i+1:], &seq)
				if seq >= 1 && int(seq) <= len(s.msgs[conv]) {
					return s.msgs[conv][seq-1], true, nil
				}
			}
		}
	}
	c := s.st.Convs[m.Conv]
	if c == nil {
		c = &Conv{ID: m.Conv}
		s.st.Convs[m.Conv] = c
	}
	m.Seq = c.LastSeq + 1
	if err := s.appendLocked(m); err != nil {
		return Message{}, false, err
	}
	c.LastSeq = m.Seq
	s.msgs[m.Conv] = append(s.msgs[m.Conv], m)
	s.st.Seen[m.ID] = m.Conv + "\x00" + fmt.Sprint(m.Seq)
	return m, false, s.saveLocked()
}

func (s *Store) after(conv string, seq int64, limit int) []Message {
	all := s.msgs[conv]
	if seq < 0 {
		seq = 0
	}
	if int(seq) >= len(all) {
		return nil
	}
	out := all[seq:]
	if limit > 0 && len(out) > limit {
		out = out[:limit]
	}
	return append([]Message{}, out...)
}

// ---- Coda verso i Mac ----

func (s *Store) enqueueLocked(person string, ev Event) {
	s.st.MacNext[person]++
	ev.Cursor = s.st.MacNext[person]
	q := append(s.st.MacQ[person], ev)
	if len(q) > 5000 { // un Mac spento per mesi non fa crescere lo stato senza limite
		q = q[len(q)-5000:]
	}
	s.st.MacQ[person] = q
}

// ackLocked toglie gli eventi fino al cursore confermato.
func (s *Store) ackLocked(person string, upTo int64) {
	q := s.st.MacQ[person]
	i := 0
	for i < len(q) && q[i].Cursor <= upTo {
		i++
	}
	if i > 0 {
		s.st.MacQ[person] = append([]Event{}, q[i:]...)
	}
}
