package hub

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
)

// Allegati cifrati a blocchi da 64 KiB: si scrivono e si leggono in streaming, senza tenerli in memoria.
// Formato: ripetizione di [4 byte lunghezza][blocco sigillato], contesto "file:<id>:<n>"; l'ultimo blocco
// ha contesto "file:<id>:<n>:end" così un file troncato non passa per completo.

const fileChunk = 64 << 10

func filePath(dir, id string) string {
	h := sha256.Sum256([]byte(id))
	return filepath.Join(dir, "files", hex.EncodeToString(h[:12])+".bin")
}

// writeFile legge r fino a max byte e restituisce dimensione e sha256 in chiaro.
func writeFile(dir string, seal *Sealer, id string, r io.Reader, max int64) (int64, string, error) {
	tmp := filePath(dir, id) + ".tmp"
	f, err := os.OpenFile(tmp, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return 0, "", err
	}
	defer os.Remove(tmp)
	h := sha256.New()
	buf := make([]byte, fileChunk)
	var total int64
	var n int64
	pending, have := []byte(nil), false
	flush := func(last bool) error {
		ctx := fmt.Sprintf("file:%s:%d", id, n)
		if last {
			ctx += ":end"
		}
		sealed := seal.Seal(pending, ctx)
		var l [4]byte
		binary.BigEndian.PutUint32(l[:], uint32(len(sealed)))
		if _, err := f.Write(l[:]); err != nil {
			return err
		}
		_, err := f.Write(sealed)
		n++
		return err
	}
	for {
		k, rerr := io.ReadFull(r, buf)
		if k > 0 {
			total += int64(k)
			if total > max {
				f.Close()
				return 0, "", errors.New("allegato troppo grande")
			}
			h.Write(buf[:k])
			if have {
				if err := flush(false); err != nil {
					f.Close()
					return 0, "", err
				}
			}
			pending, have = append([]byte{}, buf[:k]...), true
		}
		if rerr == io.EOF || rerr == io.ErrUnexpectedEOF {
			break
		}
		if rerr != nil {
			f.Close()
			return 0, "", rerr
		}
	}
	if err := flush(true); err != nil { // anche un file vuoto ha il suo blocco finale
		f.Close()
		return 0, "", err
	}
	if err := f.Sync(); err != nil {
		f.Close()
		return 0, "", err
	}
	f.Close()
	return total, hex.EncodeToString(h.Sum(nil)), os.Rename(tmp, filePath(dir, id))
}

// readFile decifra l'allegato su w. Errore se manca, è stato alterato o è troncato.
func readFile(dir string, seal *Sealer, id string, w io.Writer) error {
	f, err := os.Open(filePath(dir, id))
	if err != nil {
		return err
	}
	defer f.Close()
	var l [4]byte
	for n := 0; ; n++ {
		if _, err := io.ReadFull(f, l[:]); err != nil {
			return errors.New("allegato troncato")
		}
		sealed := make([]byte, binary.BigEndian.Uint32(l[:]))
		if _, err := io.ReadFull(f, sealed); err != nil {
			return errors.New("allegato troncato")
		}
		ctx := fmt.Sprintf("file:%s:%d", id, n)
		if plain, err := seal.Open(sealed, ctx); err == nil {
			if _, err := w.Write(plain); err != nil {
				return err
			}
			continue
		}
		plain, err := seal.Open(sealed, ctx+":end")
		if err != nil {
			return errors.New("allegato alterato")
		}
		_, err = w.Write(plain)
		return err
	}
}
