package hub

import (
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestGame(t *testing.T) {
	dir := t.TempDir()
	put := func(name, text string) {
		p := filepath.Join(dir, name)
		if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(p, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	const v1, v2 = "0123456789ab", "ba9876543210"
	put("index.html", "<title>gioco</title>")
	put("demo/a.mp3", "0123456789")
	put("segreto.key", "x")
	h := &Hub{cfg: Config{GameDir: dir}}
	srv := httptest.NewServer(secureHeaders(h.game()))
	defer srv.Close()
	cl := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	get := func(method, path, rng string) (*http.Response, string) {
		req, _ := http.NewRequest(method, srv.URL+path, nil)
		if rng != "" {
			req.Header.Set("Range", rng)
		}
		r, err := cl.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer r.Body.Close()
		b, _ := io.ReadAll(r.Body)
		return r, string(b)
	}
	want := func(path string, code int) (*http.Response, string) {
		t.Helper()
		r, b := get("GET", path, "")
		if r.StatusCode != code {
			t.Fatalf("%s: %d invece di %d", path, r.StatusCode, code)
		}
		return r, b
	}
	// senza versione il gioco non c'è
	want("/nfc/", 404)
	want("/nfc/versione", 404)
	put("versione", v1)
	if _, b := want("/nfc/versione", 200); b != v1 {
		t.Fatal("versione", b)
	}
	if r, _ := want("/nfc/", 302); r.Header.Get("Location") != "/nfc/"+v1+"/" {
		t.Fatal("rinvio", r.Header.Get("Location"))
	}
	r, b := want("/nfc/"+v1+"/", 200)
	if !strings.Contains(b, "gioco") || r.Header.Get("Cache-Control") != "no-cache" || !strings.HasPrefix(r.Header.Get("Content-Type"), "text/html") {
		t.Fatal("pagina", r.Header)
	}
	if c := r.Header.Get("Content-Security-Policy"); !strings.Contains(c, "script-src 'self';") || !strings.Contains(c, "frame-ancestors 'none'") {
		t.Fatal("regole della pagina", c)
	}
	r, _ = want("/nfc/"+v1+"/demo/a.mp3", 200)
	if r.Header.Get("Content-Type") != "audio/mpeg" || !strings.Contains(r.Header.Get("Cache-Control"), "immutable") {
		t.Fatal("suono", r.Header)
	}
	if r, b := get("GET", "/nfc/"+v1+"/demo/a.mp3", "bytes=2-4"); r.StatusCode != 206 || b != "234" {
		t.Fatal("pezzo di file", r.StatusCode, b)
	}
	// niente elenchi, tipi sconosciuti, uscite dalla cartella o scritture
	for _, p := range []string{"/nfc/" + v1 + "/demo/", "/nfc/" + v1 + "/demo", "/nfc/" + v1 + "/segreto.key", "/nfc/" + v1 + "/versione", "/nfc/index.html", "/nfc/altro/index.html",
		"/nfc/" + v1 + "/%2e%2e/%2e%2e/etc/passwd.txt", "/nfc/" + v1 + "/manca.js"} {
		want(p, 404)
	}
	if r, _ := get("POST", "/nfc/", ""); r.StatusCode != 405 {
		t.Fatal("POST", r.StatusCode)
	}
	// gioco aggiornato: la pagina vecchia rinvia, i suoi file arrivano ancora ma non si conservano
	put("versione", v2)
	if r, _ := want("/nfc/"+v1+"/", 302); r.Header.Get("Location") != "/nfc/"+v2+"/" {
		t.Fatal("rinvio dopo l'aggiornamento")
	}
	if r, _ := want("/nfc/"+v1+"/demo/a.mp3", 200); r.Header.Get("Cache-Control") != "no-cache" {
		t.Fatal("file vecchio conservato")
	}
}
