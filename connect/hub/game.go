package hub

import (
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

// Il gioco per il telefono (Nutria Fight Club): una cartella di file servita su /nfc/, preparata da
// tools/nfc/telefono/prepara.py. Il primo pezzo del percorso è la versione, che nasce dal contenuto: i file di una versione
// non cambiano mai e il telefono li tiene, quando la cartella cambia cambia l'indirizzo.

var gameVer = regexp.MustCompile(`^[0-9a-f]{12}$`)

// Tipi scritti qui: nell'immagine "scratch" non c'è il registro di sistema e con nosniff un tipo sbagliato non si riproduce.
var gameTypes = map[string]string{
	".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json",
	".jpg": "image/jpeg", ".png": "image/png", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".txt": "text/plain; charset=utf-8",
}

func (h *Hub) game() http.Handler {
	root := http.Dir(h.cfg.GameDir)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			fail(w, http.StatusMethodNotAllowed, "metodo non ammesso")
			return
		}
		b, err := os.ReadFile(filepath.Join(h.cfg.GameDir, "versione"))
		now := strings.TrimSpace(string(b))
		if err != nil || !gameVer.MatchString(now) {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-cache")
		p := strings.TrimPrefix(r.URL.Path, "/nfc/")
		if p == "versione" {
			w.Header().Set("Cache-Control", "no-store")
			w.Header().Set("Content-Type", gameTypes[".txt"])
			_, _ = w.Write([]byte(now))
			return
		}
		ver, file, ok := strings.Cut(p, "/")
		if !ok || !gameVer.MatchString(ver) || (file == "" && ver != now) {
			if p == "" || gameVer.MatchString(ver) && file == "" {
				http.Redirect(w, r, "/nfc/"+now+"/", http.StatusFound)
				return
			}
			http.NotFound(w, r)
			return
		}
		if file == "" {
			file = "index.html"
		}
		ct, known := gameTypes[strings.ToLower(filepath.Ext(file))]
		if !known {
			http.NotFound(w, r)
			return
		}
		f, err := root.Open("/" + file)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		defer f.Close()
		st, err := f.Stat()
		if err != nil || st.IsDir() {
			http.NotFound(w, r)
			return
		}
		// Chi sta giocando durante un aggiornamento continua con l'indirizzo vecchio: i file li riceve, ma non li conserva.
		if ver == now && file != "index.html" {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		}
		w.Header().Set("Content-Type", ct)
		http.ServeContent(w, r, "", st.ModTime(), f)
	})
}
