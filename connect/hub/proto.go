// Package hub è il motore di Hyper+ Connect: associazione dei dispositivi, sequenze per conversazione,
// archivio cifrato, notifiche Web Push e canale verso i Mac. Solo libreria standard di Go.
package hub

// Versione del protocollo Connect. È l'unico punto in cui si dichiara: app, PWA e Hub la confrontano
// con /v1/caps. Si aumenta solo per cambi incompatibili; le aggiunte compatibili vanno nelle capacità.
const ProtoVersion = 1

// Capacità della prima versione (C6). I tipi non elencati vengono scartati dal Hub e dichiarati qui,
// non persi in silenzio.
var Capabilities = map[string][]string{
	"supported": {"text", "read", "file", "ring", "knock"},
	"excluded":  {"edit", "delete", "react", "pin", "poll", "punch", "absreq", "db"},
	"phone_out": {"text", "read", "file"}, // ciò che un telefono può inviare (file: foto e video, solo in studio)
}

// Tipi di elemento ammessi in una conversazione.
const (
	KindText  = "text"
	KindFile  = "file"
	KindRing  = "ring"
	KindKnock = "knock"
)

func kindAllowed(k string) bool {
	switch k {
	case KindText, KindFile, KindRing, KindKnock:
		return true
	}
	return false
}

// Message è un elemento di conversazione come lo conserva il Hub.
type Message struct {
	Seq      int64    `json:"seq"`            // assegnato dal Hub, monotono per conversazione (C5)
	ID       string   `json:"id"`             // UUID del client: deduplicazione
	Conv     string   `json:"conv"`           // "all", "g:<id>", "d:<a>|<b>", "m:<persona>" (dal telefono al proprio Mac)
	From     string   `json:"from"`           // id della persona (id del suo Mac)
	FromName string   `json:"fromName"`       // nome visualizzato
	Kind     string   `json:"kind"`           // text, file, ring, knock
	Text     string   `json:"text,omitempty"` //
	File     *FileRef `json:"file,omitempty"` //
	Date     int64    `json:"date"`           // ms, data del mittente
	Via      string   `json:"via"`            // "mac" o "phone"
}

// FileRef descrive un allegato; il contenuto si scarica solo in LAN da /v1/file/<id>.
type FileRef struct {
	Name   string `json:"name"`
	Size   int64  `json:"size"`
	SHA256 string `json:"sha256,omitempty"`
	Stored bool   `json:"stored"` // vero quando il Mac ha caricato il contenuto
}

// Event è ciò che un Mac riceve dalla sua coda sul Hub.
type Event struct {
	Cursor  int64    `json:"cursor"`
	Type    string   `json:"type"` // "message", "read", "pair"
	Message *Message `json:"message,omitempty"`
	Conv    string   `json:"conv,omitempty"`
	IDs     []string `json:"ids,omitempty"` // per "read": id dei messaggi letti
	By      string   `json:"by,omitempty"`  // per "read": chi ha letto
	Pair    *PairReq `json:"pair,omitempty"`
}
