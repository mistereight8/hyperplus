// hubd: il Hub di Hyper+ Connect. Configurazione solo da variabili d'ambiente e file montati; nessun segreto nel codice.
//
//	hubd                 avvia il servizio
//	hubd enroll-mac      stampa un codice (2 minuti) per associare un Mac
//	hubd enroll-open [m] per m minuti (60) i Mac nuovi si associano da soli, senza codice
//	hubd devices         elenca i dispositivi associati
//	hubd revoke <id>     revoca un dispositivo
package main

import (
	"crypto/tls"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	hub "hyperplus/connect/hub"
)

func env(k, def string) string {
	if v := strings.TrimSpace(os.Getenv(k)); v != "" {
		return v
	}
	return def
}

func main() {
	log.SetFlags(log.LstdFlags | log.LUTC)
	admin := env("HUB_ADMIN", "127.0.0.1:8444")
	if len(os.Args) > 1 {
		os.Exit(adminCmd(admin, os.Args[1:]))
	}
	key, err := hub.DataKeyFromFile(env("HUB_KEY_FILE", "/secrets/data.key"))
	if err != nil {
		log.Fatalf("chiave dei dati: %v", err)
	}
	cfg := hub.Config{DataDir: env("HUB_DATA", "/data"), DataKey: key, AppDir: env("HUB_APP_DIR", ""), GameDir: env("HUB_GAME_DIR", ""),
		ShowSender: env("HUB_SHOW_SENDER", "1") == "1", ShowText: env("HUB_PUSH_TEXT", "1") == "1"}
	if vf := env("HUB_VAPID_FILE", "/secrets/vapid-private.txt"); vf != "off" {
		v, err := hub.LoadOrCreateVAPID(vf, env("HUB_VAPID_SUBJECT", "mailto:info@signorottoandpartners.com"))
		if err != nil {
			log.Fatalf("VAPID: %v", err)
		}
		cfg.VAPID = v
		log.Printf("notifiche attive, chiave pubblica VAPID %s", v.PublicKey())
	}
	h, err := hub.New(cfg)
	if err != nil {
		log.Fatalf("avvio: %v", err)
	}
	go func() {
		if !strings.HasPrefix(admin, "127.0.0.1:") && !strings.HasPrefix(admin, "[::1]:") {
			log.Fatalf("HUB_ADMIN deve restare su loopback")
		}
		log.Fatal(http.ListenAndServe(admin, h.AdminHandler()))
	}()
	listen := env("HUB_LISTEN", ":8443")
	srv := &http.Server{Addr: listen, Handler: h.Handler(), ReadHeaderTimeout: 10 * time.Second, IdleTimeout: 120 * time.Second}
	if env("HUB_INSECURE_HTTP", "") == "1" {
		log.Printf("HTTP senza TLS su %s: solo dietro il reverse proxy di DSM (porta pubblicata su 127.0.0.1) o per prove", listen)
		log.Fatal(srv.ListenAndServe())
	}
	cs, err := newCertSet(env("HUB_TLS_CERTS", ""))
	if err != nil {
		log.Fatalf("certificati: %v", err)
	}
	srv.TLSConfig = &tls.Config{MinVersion: tls.VersionTLS12, GetCertificate: cs.get}
	log.Printf("Hub Connect protocollo %d in ascolto su %s", hub.ProtoVersion, listen)
	log.Fatal(srv.ListenAndServeTLS("", ""))
}

// certSet: coppie "cert.pem:key.pem" separate da virgole, in ordine di preferenza (RSA prima, per i Mac con Mojave).
// I file sono quelli che DSM rinnova: si ricaricano quando cambiano.
type certSet struct {
	mu    sync.Mutex
	pairs [][2]string
	certs []*tls.Certificate
	mtime []time.Time
	check time.Time
}

func newCertSet(spec string) (*certSet, error) {
	cs := &certSet{}
	for _, p := range strings.Split(spec, ",") {
		if p = strings.TrimSpace(p); p == "" {
			continue
		}
		f := strings.SplitN(p, ":", 2)
		if len(f) != 2 {
			return nil, fmt.Errorf("coppia non valida %q (serve cert.pem:key.pem)", p)
		}
		cs.pairs = append(cs.pairs, [2]string{f[0], f[1]})
	}
	if len(cs.pairs) == 0 {
		return nil, fmt.Errorf("HUB_TLS_CERTS vuota")
	}
	cs.certs = make([]*tls.Certificate, len(cs.pairs))
	cs.mtime = make([]time.Time, len(cs.pairs))
	return cs, cs.reload(true)
}

func (cs *certSet) reload(must bool) error {
	for i, p := range cs.pairs {
		st, err := os.Stat(p[0])
		if err != nil {
			if must {
				return err
			}
			continue
		}
		if st.ModTime().Equal(cs.mtime[i]) {
			continue
		}
		c, err := tls.LoadX509KeyPair(p[0], p[1])
		if err != nil {
			if must {
				return err
			}
			log.Printf("certificato %s non ricaricato: %v", p[0], err)
			continue
		}
		cs.certs[i], cs.mtime[i] = &c, st.ModTime()
		log.Printf("certificato caricato: %s", p[0])
	}
	return nil
}

func (cs *certSet) get(hello *tls.ClientHelloInfo) (*tls.Certificate, error) {
	cs.mu.Lock()
	defer cs.mu.Unlock()
	if time.Since(cs.check) > 10*time.Minute {
		cs.check = time.Now()
		cs.reload(false)
	}
	for _, c := range cs.certs {
		if c != nil && hello.SupportsCertificate(c) == nil {
			return c, nil
		}
	}
	return cs.certs[0], nil
}

func adminCmd(addr string, args []string) int {
	var resp *http.Response
	var err error
	switch args[0] {
	case "enroll-mac":
		resp, err = http.Post("http://"+addr+"/admin/enroll-mac", "application/json", nil)
	case "enroll-open":
		min := "60"
		if len(args) > 1 {
			min = args[1]
		}
		resp, err = http.Post("http://"+addr+"/admin/enroll-open?minutes="+min, "application/json", nil)
	case "devices":
		resp, err = http.Get("http://" + addr + "/admin/devices")
	case "revoke":
		if len(args) < 2 {
			fmt.Fprintln(os.Stderr, "uso: hubd revoke <id>")
			return 2
		}
		resp, err = http.Post("http://"+addr+"/admin/revoke?id="+args[1], "application/json", nil)
	default:
		fmt.Fprintln(os.Stderr, "comandi: enroll-mac, enroll-open [minuti], devices, revoke <id>")
		return 2
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "Hub non raggiungibile:", err)
		return 1
	}
	defer resp.Body.Close()
	io.Copy(os.Stdout, resp.Body)
	if resp.StatusCode >= 300 {
		return 1
	}
	return 0
}
