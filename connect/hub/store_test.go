package hub

import (
	"bytes"
	"os"
	"testing"
	"time"
)

// Spegnimento a metà: riga troncata, riga rovinata, stato rimasto indietro. Niente si sposta e niente si blocca.
func TestStoreAfterCrash(t *testing.T) {
	dir, key := t.TempDir(), randBytes(32)
	seal, _ := NewSealer(key)
	open := func() *Store {
		s, err := OpenStore(dir, seal)
		if err != nil {
			t.Fatal(err)
		}
		return s
	}
	add := func(s *Store, text string) Message {
		m, _, err := s.addMessageLocked(Message{ID: newUUID(), Conv: "all", From: "a", Kind: KindText, Text: text, Date: time.Now().UnixMilli()})
		if err != nil {
			t.Fatal(err)
		}
		return m
	}
	s := open()
	var ids []string
	for _, x := range []string{"uno", "due", "tre", "quattro"} {
		ids = append(ids, add(s, x).ID)
	}
	file := convFile(dir, "all")
	state, _ := os.ReadFile(dir + "/state.enc")
	raw, _ := os.ReadFile(file)
	lines := bytes.SplitAfter(raw, []byte("\n"))
	check := func(s *Store, want map[int]string) {
		t.Helper()
		for seq, text := range want {
			m, ok := s.atLocked("all", seq)
			if !ok || m.Text != text || m.Seq != int64(seq) {
				t.Fatalf("posizione %d: %+v", seq, m)
			}
		}
		if s.st.Convs["all"].LastSeq != int64(len(s.msgs["all"])) {
			t.Fatal("ultima sequenza non allineata")
		}
	}
	// ultima riga tagliata in punti diversi: anche dove il pezzo resta base64 valido
	for _, cut := range []int{3, 4, 5, 40} {
		os.WriteFile(dir+"/state.enc", state, 0o600)
		os.WriteFile(file, raw[:len(raw)-cut], 0o600)
		s = open()
		check(s, map[int]string{1: "uno", 3: "tre", 4: ""})
		if m := add(s, "cinque"); m.Seq != 5 {
			t.Fatal("sequenza dopo il taglio", m.Seq)
		}
		check(open(), map[int]string{3: "tre", 5: "cinque"})
	}
	// riga centrale rovinata: le altre restano al loro posto, chi legge "dopo la 2" riceve la 3 e la 4
	bad := append([]byte{}, lines[1]...)
	bad[20] ^= 3
	os.WriteFile(dir+"/state.enc", state, 0o600)
	os.WriteFile(file, bytes.Join([][]byte{lines[0], bad, lines[2], lines[3]}, nil), 0o600)
	s = open()
	check(s, map[int]string{1: "uno", 2: "", 3: "tre", 4: "quattro"})
	if l := s.after("all", 2, 0); len(l) != 2 || l[0].Text != "tre" {
		t.Fatal("lettura dopo la 2", l)
	}
	// stato rimasto indietro di un messaggio
	os.WriteFile(file, raw, 0o600)
	s2, _ := NewSealer(key)
	_ = s2
	s = open()
	s.st.Convs["all"].LastSeq = 3
	delete(s.st.Seen, ids[3])
	s.saveLocked()
	s = open()
	check(s, map[int]string{4: "quattro"})
	if _, dup, _ := s.addMessageLocked(Message{ID: ids[3], Conv: "all", From: "a", Kind: KindText, Text: "quattro"}); !dup {
		t.Fatal("doppione non riconosciuto dopo lo spegnimento")
	}
}
