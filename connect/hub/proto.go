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
	"asks":      {"mac"},                  // domande dal telefono al proprio Mac (asks.go)
	"phone_out": {"text", "read", "file"}, // ciò che un telefono può inviare (file: foto e video, solo in studio)
}

// Tipi di elemento ammessi in una conversazione.
const (
	KindText  = "text"
	KindFile  = "file"
	KindRing  = "ring"
	KindKnock = "knock"
	// KindUpdate modifica un elemento già mandato (Ref): Op = edit, delete, react, pin, askack, ack.
	// Il registro resta in sola aggiunta: i client applicano gli aggiornamenti nell'ordine delle sequenze.
	KindUpdate = "update"
)

func kindAllowed(k string) bool {
	switch k {
	case KindText, KindFile, KindRing, KindKnock, KindUpdate:
		return true
	}
	return false
}

// Operazioni di aggiornamento: chi può farle e cosa portano.
func opAllowed(op string) bool {
	switch op {
	case "edit", "delete", "react", "pin", "askack", "ack":
		return true
	}
	return false
}

// Solo l'autore del messaggio può modificarlo, eliminarlo o chiedere "Ricevuto"; "Ricevuto" lo dà chi l'ha ricevuto.
func opAuthorOnly(op string) bool { return op == "edit" || op == "delete" || op == "askack" }

// Reazioni ammesse (le stesse del Mac, più la nutria disegnata dall'app).
var reactionEmoji = map[string]bool{"👍": true, "nutria": true, "✅": true, "👀": true, "❤️": true, "😂": true, "🤣": true, "🙏": true,
	"🔥": true, "🎉": true, "🥳": true, "🤔": true, "😅": true, "🙄": true, "😱": true, "🤬": true, "🖕": true, "💩": true, "☕": true, "🍺": true, "🏗️": true}

// Message è un elemento di conversazione come lo conserva il Hub.
type Message struct {
	Seq      int64    `json:"seq"`               // assegnato dal Hub, monotono per conversazione (C5)
	ID       string   `json:"id"`                // UUID del client: deduplicazione
	Conv     string   `json:"conv"`              // "all", "g:<id>", "d:<a>|<b>", "m:<persona>" (dal telefono al proprio Mac)
	From     string   `json:"from"`              // id della persona (id del suo Mac)
	FromName string   `json:"fromName"`          // nome visualizzato
	Kind     string   `json:"kind"`              // text, file, ring, knock
	Text     string   `json:"text,omitempty"`    //
	File     *FileRef `json:"file,omitempty"`    //
	Date     int64    `json:"date"`              // ms, data del mittente
	Via      string   `json:"via"`               // "mac" o "phone"
	ReplyTo  string   `json:"replyTo,omitempty"` // risposta in thread: id del messaggio iniziale
	Quote    string   `json:"quote,omitempty"`   // risposta a una frase: la frase citata
	QuoteOf  string   `json:"quoteOf,omitempty"` // id del messaggio citato
	Op       string   `json:"op,omitempty"`      // per "update"
	Ref      string   `json:"ref,omitempty"`     // per "update": id del messaggio interessato
	On       bool     `json:"on,omitempty"`      // per "update": reazione/fissato/richiesta attivi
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
