# Hub di Hyper+ Connect

Servizio in Go (solo libreria standard) che gira in un container sul NAS ServerDOS. Serve ai telefoni; tra i Mac la
rete resta diretta. Protocollo versione `1` (`proto.go`, l'unico punto in cui si dichiara).

## Cosa fa

- **Associazione**: il Mac chiede un codice di 6 cifre (2 minuti); il telefono lo inserisce con la sua chiave pubblica
  P-256; il Mac vede l'impronta e conferma. Cinque codici errati annullano i codici attivi. I Mac si associano con un
  codice emesso sul NAS (`hubd enroll-mac`), che vale già come conferma.
- **Richieste firmate**: ogni chiamata porta `X-HP-Device`, `X-HP-Time`, `X-HP-Nonce`, `X-HP-Body` (sha256 del corpo) e
  `X-HP-Sig` su `HP1\n metodo\n percorso\n ora\n nonce\n hash`. Finestra 60 s, ogni nonce una volta sola. Firma r||s
  (WebCrypto) o DER (SecKey su Mojave).
- **Sequenze**: numero monotono per conversazione assegnato dal Hub; deduplicazione per UUID del client.
- **Archivio cifrato**: stato e messaggi in AES-256-GCM; allegati cifrati a blocchi da 64 KiB. La chiave sta in un file
  montato a parte (`/secrets/data.key`), creato al primo avvio.
- **Notifiche**: Web Push aes128gcm + VAPID. La notifica contiene mittente e testo (fino a 2.800 byte; entrambi disattivabili con `HUB_SHOW_SENDER` e `HUB_PUSH_TEXT`), conversazione opaca,
  sequenza, tipo e numero sull'icona. Il contenuto è cifrato per il solo telefono: Apple e Google non lo leggono. Risposte e allegati solo in LAN.
- **Mac**: il Mac mittente inoltra (`/v1/mac/forward`); ogni Mac tiene un long-poll verso `/v1/mac/inbox` e riceve i
  messaggi scritti dai telefoni, compresa la copia di ciò che ha scritto il proprio telefono, e le conferme di lettura per id.

- **Allegati a richiesta**: tra Mac i file non passano mai dal Hub. Al Hub arrivano solo nome e dimensione; quando un
  telefono tocca un allegato, il Hub lo chiede al Mac del mittente (evento `fileRequest`), il Mac carica quel solo file e
  il NAS lo cancella dopo 24 ore. Un caricamento non richiesto viene rifiutato.

- **Gioco**: `HUB_GAME_DIR` è la cartella di Nutria Fight Club servita su `/nfc/` (`game.go`). La scrive
  `python3 tools/nfc/telefono/prepara.py` in `connect/hub/nfc` (163 MB, fuori da git) prima di costruire l'immagine; se è
  vuota il pulsante sul telefono non compare. L'indirizzo contiene la versione, ricavata dal contenuto: il telefono tiene i
  file finché non cambiano. Si gioca da soli, solo in LAN; gli sblocchi stanno nel telefono, separati da quelli del Mac.

## API v1

| Chi | Metodo e percorso | Scopo |
|---|---|---|
| tutti | `GET /v1/caps` | versione, capacità, chiave pubblica VAPID |
| nuovo dispositivo | `POST /v1/pair/claim`, `GET /v1/pair/status?id=` | associazione |
| Mac | `POST /v1/pair/start`, `POST /v1/pair/decide` | codice e conferma |
| Mac | `GET /v1/devices`, `POST /v1/device/revoke` | dispositivi della persona |
| Mac | `POST /v1/mac/forward`, `PUT /v1/mac/file?id=`, `POST /v1/mac/read`, `GET /v1/mac/inbox?after=&wait=` | canale Mac |
| telefono | `POST /v1/push/subscribe`, `POST /v1/send`, `POST /v1/read` | notifiche, invio, letto fino a N |
| telefono e Mac | `GET /v1/convs`, `GET /v1/messages?conv=&after=`, `GET /v1/file?id=` | sincronizzazione |

Fuori perimetro v1 (dichiarato in `/v1/caps`): modifiche, eliminazioni, reazioni, Pinboard, votazioni, presenze.

## Avvio

Variabili: `HUB_LISTEN`, `HUB_DATA`, `HUB_KEY_FILE`, `HUB_VAPID_FILE`, `HUB_VAPID_SUBJECT`, `HUB_SHOW_SENDER`,
`HUB_APP_DIR`, `HUB_GAME_DIR`, `HUB_TLS_CERTS` (coppie `cert:key` separate da virgole, RSA per prima). L'amministrazione ascolta solo su
loopback dentro il container:

    docker exec hyperplus-connect /hubd enroll-mac
    docker exec hyperplus-connect /hubd devices
    docker exec hyperplus-connect /hubd revoke <id>

Test: `go test -race ./...` (anche in CI, workflow `connect-hub.yml`).

Prova del gioco: `node test/gioco_e2e.mjs <hubd> [cartella schermate]` (playwright; `MOTORE=webkit` per il motore di Safari).
