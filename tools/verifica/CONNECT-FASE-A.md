# Hyper+ Connect — Fase A: analisi dei sorgenti, test, spike push

Base: `main` 8392b04 (2.1.118). Nessuna modifica all'app; `AdminKey.swift` e presenze non toccati.
Riferimento: decisioni della revisione del capitolato del 18/12/2026.

## 1. Come funziona oggi (dai sorgenti)

| Aspetto | Stato | Dove |
|---|---|---|
| Scoperta | Bonjour `_hyperplus._tcp`, nome del servizio = id del Mac | `PeerService.swift` |
| Trasporto | TCP, una connessione per invio: `[4 byte lunghezza][JSON WireHeader][file]`, conferma di 1 byte, ripresa dei file | `PeerService.swift` |
| Sicurezza del trasporto | **nessuna**: niente TLS, niente autenticazione; `fromId` lo dichiara chi scrive | `PeerService.params()` |
| Protocollo | ~40 tipi in `WireHeader.type` (hello, text, read, edit, delete, react, pin, ring, knock, poll…, punch, absreq, db…) | `Model.swift`, `AppCore.swift` |
| Versione | solo `ver` = build del mittente, facoltativo; compatibilità ottenuta con campi opzionali e campi ignoti scartati | `WireHeader` |
| Messaggi | `ChatItem.id` = UUID creato dal mittente (deduplicazione possibile); ordinamento per data del mittente; nessuna sequenza | `AppCore.swift` |
| Conversazioni | `ConvRef` all / group / direct; gruppi = elenco di id di Mac | `Model.swift` |
| Consegna | il mittente invia a ogni destinatario; se è spento, coda (`queue.json`) svuotata al suo `hello` | `AppCore.swift` |
| Archivio | JSON in Application Support, uno per Mac (`history.json`, `queue.json`, `unread.json`…); nessun archivio centrale | `Model.swift` |
| Crittografia disponibile su Mojave | Security.framework `SecKey` (già usato: ECIES P-256 per le presenze). CryptoKit **no** (richiede 10.15) | `Presenze.swift` |
| Test | solo il motore di Hyper+ Tools (251 controlli in CI). Nessun test di rete, protocollo, coda, `AppCore` (2.473 righe), chat (2.564) | `Tests/HyperTools` |

## 2. Criticità per Connect

**C1 — La rete tra i Mac non è autenticata.** Chiunque nella LAN può mandare messaggi a nome di un collega. Connect non
deve appoggiarsi a questo modello: il canale Mac ↔ Hub va fatto con TLS e con una chiave per ogni Mac associato.
L'autenticazione tra Mac resta un problema a sé, fuori da Connect, ma va messo in agenda.

**C2 — Chi inoltra al NAS i messaggi destinati al telefono.** Il telefono è un'estensione di una persona (di un Mac). Se
inoltrasse il Mac del destinatario, servirebbe il suo Mac acceso: no. Proposta: inoltra il **Mac mittente**, come un
destinatario in più, per le persone che hanno almeno un dispositivo associato (elenco pubblicato dal Hub o in `SharedDB`).

**C3 — Dal telefono ai Mac.** Il Hub nel container non vede Bonjour senza rete "host". Proposta: ogni Mac con Connect
attivo tiene **una connessione in uscita verso il Hub** (TLS), su cui riceve i messaggi scritti dai telefoni. Niente mDNS
nel container, niente porte aperte sui Mac.

**C4 — Copia al proprio Mac.** Quello che Giulio scrive dal telefono deve comparire anche nella chat del suo Mac,
altrimenti le storie divergono: il Hub lo consegna anche al Mac proprietario (in coda se è spento).

**C5 — Sequenze.** Tra Mac non esistono; il numero monotono per conversazione lo può dare solo il Hub, e solo per il
flusso verso i telefoni. "Letto fino a N" vale per il telefono; verso i Mac il Hub lo traduce nelle conferme per id
(`read` con `ids`) che i Mac già capiscono.

**C6 — Perimetro della prima versione.** Dei ~40 tipi, al telefono servono: `text`, `read`, file (solo scaricamento in
LAN), chiamata (`ring`/`knock`) come notifica. Modifiche, reazioni, votazioni, Pinboard, presenze: esclusi in modo
esplicito (il Hub li scarta e lo dichiara nella tabella delle capacità), non persi in silenzio.

**C7 — Versione del protocollo in un solo punto: oggi non c'è.** Va introdotta: `proto` nell'intestazione e una tabella
delle capacità in un file solo Foundation, condiviso da app e Hub, con vettori JSON di compatibilità (anche intestazioni
della 1.0.87) provati in CI.

**C8 — Certificato.** Con chiave ECDSA Let's Encrypt firma con intermedi che portano a ISRG Root X2, che i Mac con
Mojave potrebbero non conoscere; con chiave **RSA** si arriva a ISRG Root X1, presente da macOS 10.12.1. Da confermare
sul Mac con Mojave nello spike TLS. DSM non fa DNS-01 per domini propri: client ACME (acme.sh o lego) nel container,
con le API del provider DNS. Rinnovo automatico obbligatorio (durata dei certificati in calo).

**C9 — DNS rebinding: meglio evitarlo del tutto.** Per DNS-01 serve solo il record TXT pubblico; il record A di
`connect.lan.signorottoandpartners.com` può stare **solo nel DNS interno** (router o NAS). Fuori dallo studio il nome non
si risolve: è esattamente il comportamento "solo in studio" voluto, e la protezione anti-rebinding del router non entra
in gioco. Si toglie un dato privato (l'IP interno) dal DNS pubblico.

**C10 — Codice di associazione.** Sei cifre in due minuti sono un milione di combinazioni: senza limite di tentativi in LAN
si indovinano. Limite: 5 tentativi, poi il codice è annullato e va rigenerato sul Mac.

**C11 — Contenuto della notifica.** Il mittente passa da Apple cifrato (RFC 8291: Apple non lo legge) ma compare sul
blocco schermo, anche fuori dallo studio. Se non va bene, la notifica dice solo "Nuovo messaggio su Hyper+".

**C12 — Internet.** Le push passano dal servizio di Apple: il NAS deve poter uscire in HTTPS verso Apple. Senza internet
nello studio, niente notifiche.

**C13 — Mojave/Catalina.** Lato Mac nessun ostacolo noto: `NWConnection` con TLS (10.14), `SecKey` per ECDSA P-256 (10.12),
`URLSession`. Si continua a compilare con destinazione 10.14 come oggi.

**C14 — Motore del Hub.** Per riusarlo su Windows e non dipendere da AppKit, due strade: Swift su Linux (riuso diretto
delle strutture del protocollo) oppure Go (un solo eseguibile, immagini multi-architettura semplici). Va deciso prima
della Fase B, dopo aver saputo il modello del NAS (Container Manager solo su modelli e DSM supportati).

**C15 — Regressioni.** Connect tocca il flusso dei messaggi senza alcun test che lo protegga. Prima di toccare `AppCore`:
estrarre codifica dell'intestazione e regole di inoltro in un file solo Foundation, con test in CI come per Hyper+ Tools.

## 3. Test esistenti
CI su GitHub (macOS 15, Xcode 26): compilazione x86_64 10.14 + arm64 11, firma con il certificato dello studio,
`tools/hypertools-test.sh` 251 controlli superati (2.1.118). Nessuna copertura della rete.

## 4. Spike push — pronto
Kit in `connect/spike/` (vedi `LEGGIMI.md`): PWA di prova su GitHub Pages, invio Web Push con VAPID da GitHub Actions
(Ubuntu, nessuna release). La cifratura coincide byte per byte con l'esempio dell'RFC 8291 §5; firma VAPID verificata;
messaggio decifrato correttamente in prova di andata e ritorno. Undici prove sull'iPhone con criteri di go/no-go.
Lo spike verifica il comportamento di iOS; la parte in LAN (TLS, DNS interno, scaricamento del contenuto) va provata
dopo sul NAS.

## 5. Dati che mancano
1. Modello del Synology e versione di DSM.
2. Provider DNS del dominio (API per ACME).
3. Router: DNS interno configurabile? (per C9)
4. Versione di iOS dell'iPhone di prova (serve 16.4 o successiva).

## 6. Conclusione
L'architettura decisa regge, con quattro correzioni: inoltro dal Mac mittente (C2), connessione in uscita dai Mac verso il
Hub (C3), record A solo nel DNS interno (C9), certificato RSA (C8). Prima di qualsiasi sviluppo esteso: esito dello spike
push e i dati del punto 5.

## 7. Esito dello spike push (21/12/2026, iPhone di Giulio, rete 5G WindTre)

| # | Prova | Esito |
|---|---|---|
| 1, 2 | App chiusa | arrivata |
| 3 | iPhone bloccato | arrivata, ritardo 1,7 s; sul blocco schermo solo mittente e "Nuovo messaggio" |
| 4 | Bloccato da 15 minuti | arrivata, ritardo 1,2 s |
| 9 | 5 + 10 invii a 20 s | 15 su 15, ritardi 0,7–1,8 s |
| — | Numero sull'icona ad app chiusa | corretto (10 dopo la decima) |
| 8 | Dopo il riavvio, app mai aperta | arrivata |
| 11 | Chiave ECDSA non esportabile | ritrovata dopo chiusura e dopo riavvio, stessa impronta; da ricontrollare dopo una settimana |
| 10 | Tocco sulla notifica | apre l'app |
| 5 | Wi-Fi dello studio | arrivate 2 su 2: una in 1,0 s; una con 152 s di ritardo, consegnata insieme all'altra subito dopo il passaggio dal 5G al Wi-Fi all'arrivo in studio (nessuna persa). Da ripetere con l'iPhone già sul Wi-Fi da tempo |
| 6, 7 | Risparmio energetico, Concentrazione | da fare (informative, non bloccanti) |

Totale: 19 notifiche su 19, nessuna persa; ritardo tipico 1 s, un caso di 2,5 minuti durante un cambio di rete.

**Requisito nuovo emerso:** con 13 notifiche mai aperte iOS propone di disattivare temporaneamente le notifiche di Hyper+.
Nell'app vera: una notifica per conversazione (stesso `tag`, si sostituisce invece di impilarsi) e, all'apertura,
chiusura delle notifiche già lette (`getNotifications()` + `close()`) e azzeramento del numero sull'icona.

**Esito: GO** per la consegna delle notifiche via PWA. Da completare: ripetizione sul Wi-Fi dello studio a iPhone bloccato da tempo, chiave dopo una settimana.

**Nota di progetto:** le notifiche possono arrivare in ritardo durante i cambi di rete (Apple le trattiene e le consegna insieme): l'app non deve mai dipendere dall'ordine o dall'ora di arrivo delle notifiche; ordine e stato vengono dalla sincronizzazione a cursore all'apertura.

## 8. Android (richiesto il 21/12/2026)
Stessa PWA e stesso Hub: Web Push standard, il Hub consegna all'endpoint del servizio di Google invece che a quello di
Apple (nessun codice diverso). Differenze da gestire: numero sull'icona spesso sostituito da un pallino (dipende dal
launcher); ottimizzazione della batteria di alcuni produttori che può ritardare le notifiche (da provare per marca);
"DNS privato" impostato su un provider specifico che scavalca il DNS interno dello studio (C9): va lasciato su
Automatico, e la schermata di associazione lo dice. Spike Android: stessa pagina in Chrome, sottoscrizione nel segreto
`HP_PUSH_SUB_ANDROID`.

## 9. NAS (verificato il 21/12/2026, sola lettura salvo installazione Container Manager approvata)
NAS "ServerDOS", 192.168.0.201: Synology DS218+, Celeron J3355 x86_64, 2 GB RAM (1,87 GB utili).

- **DSM**: aggiornato da 7.1.1-42962 Update 9 a **7.2.2-72806 Update 11** (21/12/2026, da Giulio).
- **Container Manager 24.0.2-1543**: installato e in esecuzione su Volume 1, rete bridge predefinita 172.17.0.0/16
  (nessun conflitto con la LAN 192.168.0.x). RAM reale: 31% prima, 33% dopo (circa +40 MB a vuoto).
- **Memoria**: circa 1 GB di cache recuperabile, swap 0. Margine sufficiente per un Hub in Go (50–150 MB).
  Consigliato comunque l'ampliamento a 6 GB (banco da 4 GB), dati gli oltre 30 pacchetti attivi.
- **Il NAS è il server DHCP della LAN** (pacchetto DhcpServer attivo): il DNS interno per
  `connect.lan.signorottoandpartners.com` può stare sul NAS stesso (pacchetto DNS Server), senza toccare il router (C9).
- **Rebinding DNS**: un nome pubblico che risolve a un IP privato (indirizzo QuickConnect "direct" → 192.168.0.201)
  funziona dalla rete dello studio. Nessun filtro anti-rebinding da gestire.
- **QuickConnect attivo** (ID ServerDOS), in contrasto con la decisione di disattivarlo. Va prima capito chi lo usa
  (Photos, File, Drive da fuori). Non è necessario per Connect; spegnerlo è una scelta separata.
- **Pacchetti fermati da DSM 7.2.2** (incompatibili): Plex Media Server, Node.js 12, PHP 7.0. Video Station rimossa.
  Tutti gli altri servizi (DHCP, Directory Server, Hyper Backup, antivirus, SMB, Photos) sono attivi.
- **DNS del dominio**: nameserver Aruba (dns.technorail.com, dns2.technorail.com, dns3.arubadns.net, dns4.arubadns.cz).
  acme.sh ha i provider `dns_aruba` e Aruba Business: va verificato se il contratto dà accesso all'API. In alternativa,
  un CNAME `_acme-challenge.connect.lan` inserito una sola volta che delega la verifica DNS-01 a un servizio dedicato.
- Altri NAS in LAN (non usati per Connect): 192.168.0.202 DS215+ DSM 7.1.1; 192.168.0.203 "ServerSUPER" DS218 ARM DSM 7.2.2.

### 9.1 Certificato e nome (21/12/2026, approvato da Giulio)
- Scelta: **DDNS Synology + Let's Encrypt gestito da DSM** (DNS-01 su synology.me, nessuna porta aperta, nessun
  coinvolgimento di Aruba). Sostituisce `connect.lan.signorottoandpartners.com` delle decisioni del 18/12.
- DDNS `serverdos.synology.me` attivo (stato normale). Certificato "Hyper+ Connect": CN serverdos.synology.me,
  SAN `*.serverdos.synology.me`, chiavi RSA ed ECC, intermedio Let's Encrypt YR2, scadenza 21/03/2027, rinnovo automatico,
  non predefinito e non assegnato a servizi DSM.
- Nome previsto per il Hub: `connect.serverdos.synology.me`, risolto a 192.168.0.201 dal DNS interno sul NAS.
- Da verificare al primo test del Hub: catena RSA servita completa e accettata dai Mac Mojave (C8).
- Porte: DSM non ha regole di inoltro. **QuickConnect ha l'inoltro automatico UPnP attivo** (elenco "cloudstation")
  verso il router NETGEAR D6200: **disattivato il 21/12/2026** (QuickConnect resta attivo tramite relay). Da verificare
  sul router che non restino mappature UPnP verso 192.168.0.201 (porta 6690 Drive); se ci sono, rimuoverle o riavviare il router.

## 10. Fase B — tappa 1: nucleo del Hub (21/12/2026)
Codice in `connect/hub/` (Go, solo libreria standard, binario statico di circa 7 MB). Nessuna modifica all'app Mac.

- Implementati: associazione con codice e conferma sul Mac (C10), richieste firmate con anti-replay, sequenze del Hub e
  deduplicazione (C5), perimetro v1 e capacità (C6, C7), archivio e allegati cifrati, Web Push con VAPID, canale Mac
  in uscita con long-poll (C3), copia al Mac del proprietario (C4), conferme di lettura per id, notifica senza testo,
  nome del mittente disattivabile (C11), certificati RSA ed ECC con ricarica al rinnovo di DSM (C8).
- Verifiche locali: `go vet`, test con rilevatore di race (copertura 83%), esempio RFC 8291 §5 riprodotto, prova del
  binario con TLS: RSA servito di default, ECC solo ai client che lo chiedono.
- Limiti noti, da chiudere nelle tappe successive:
  - i nonce non sopravvivono al riavvio (una richiesta catturata potrebbe essere ripetuta nei 60 s successivi);
  - chi è in LAN può annullare i codici di associazione attivi con cinque tentativi errati (scelta voluta);
  - l'indice di deduplicazione cresce senza limite (trascurabile ai volumi dello studio);
  - le persone senza un Mac associato al Hub non ricevono i messaggi scritti dai telefoni: in Fase C ogni Mac va associato;
  - nomi dei file del certificato RSA/ECC in `_archive/dzozu9` da confermare sul NAS.

### 10.1 Decisione del 21/12/2026: rete dello studio invariata
- Nessun DNS interno, nessuna modifica a router e DHCP. **Fatto alle 16:27**: il nome `serverdos.synology.me` punta all'indirizzo interno
  192.168.0.201 (DDNS Synology, opzione "LAN"); verificato con dns.google: anche `connect.serverdos.synology.me` → 192.168.0.201.
  In studio si risolve con i DNS di sempre, fuori non porta a nulla. Telecamere, QuickConnect e DNS dello studio invariati.
- Fuori dallo studio: notifiche e lettura del testo (il testo viaggia nella notifica, cifrato per il solo telefono,
  fino a 2.800 byte). Risposte e allegati solo in studio. Cambia la decisione del 18/12 "nella notifica solo il mittente".
- Rispondere da fuori richiederebbe una porta sul router verso il solo Hub: rimandato, da valutare dopo l'uso.

## 11. Fase B — tappa 2: Hub installato su ServerDOS (21/12/2026)
- Sorgenti in `/docker/hyperplus-connect/src` (commit 8e76e50, dimensioni verificate file per file); progetto
  `hyperplus-connect` in Container Manager, immagine compilata sul NAS (nessun registro esterno), container in esecuzione.
- Il container ascolta in HTTP solo su 127.0.0.1:8080 del NAS; utente 65532, file system in sola lettura, nessuna
  capability, 256 MB massimo. Dati e segreti in volumi Docker (`hub-data`, `hub-secrets`); chiave dei dati e chiave VAPID
  create sul NAS al primo avvio (VAPID pubblica `BNlpxC-…OG5Q2M`): nessun segreto è passato di mano.
- Reverse proxy DSM "Hyper+ Connect": `https://connect.serverdos.synology.me:443` → `http://127.0.0.1:8080`, HSTS,
  certificato Let's Encrypt `serverdos.synology.me` assegnato solo a questa voce (gli altri servizi invariati).
- Verifica dal Mac di sala: `/v1/caps` risponde con certificato valido e contesto sicuro; richiesta non firmata → 401.
- Da fare: i volumi Docker non sono nella copia di Hyper Backup (dati cifrati; i messaggi restano anche sui Mac);
  la chiave VAPID dello spike e il segreto GitHub `VAPID_PRIVATE`/`HP_PUSH_SUB` non servono più e vanno rimossi.
- Router, DHCP, DNS dello studio, telecamere e QuickConnect: invariati.

### 11.1 Regola sul carico del NAS (richiesta di Giulio, 21/12/2026)
- Tra Mac messaggi e file restano diretti; se il destinatario è spento restano in coda sul Mac mittente (come oggi).
- Al Hub: testo (pochi KB) e solo nome/dimensione degli allegati. Il file sale sul NAS solo se un telefono lo chiede,
  solo quel file, e viene cancellato dopo 24 ore. Caricamenti non richiesti rifiutati (409).
- Fase C: l'inoltro del Mac verso il Hub va in secondo piano con coda propria e non deve mai bloccare la consegna in LAN.
- Foto e video dal telefono (21/12/2026): `PUT /v1/upload`, solo in studio; conversazione "Il mio Mac" (`m:<persona>`).
  Il file resta sul NAS solo finché tutti i Mac destinatari non l'hanno scaricato (poi cancellato subito), al massimo 24 ore.

## 12. Fase B — tappa 3: app del telefono installata (21/12/2026)
- PWA in `connect/hub/app/` (HTML/JS senza dipendenze, CSP restrittiva), dentro l'immagine `hyperplus-connect:3`.
  Funzioni: installazione sulla Home, associazione con codice e impronta, notifiche (una per conversazione, numero
  sull'icona), elenco e chat con copia locale, lettura fuori studio dei testi arrivati con le notifiche, risposta,
  allegati a richiesta, foto e video verso "Il mio Mac" o una chat, scollegamento.
- Prova del client JS (`test/pwa_e2e.mjs`) contro il binario reale: 24 controlli superati, anche in CI.
- Sul NAS: `https://connect.serverdos.synology.me/` mostra la schermata di associazione; chiave VAPID conservata tra le
  ricompilazioni (volumi). Associare un telefono richiede Hyper+ sul Mac con la funzione "Collega un telefono" (Fase C).
- 21/12/2026 18:50: profilo di accesso DSM "Solo studio" (consenti 192.168.0.0/24, rifiuta il resto) applicato alla
  sola regola del proxy inverso "Hyper+ Connect", su conferma esplicita di Giulio.
- 21/12/2026 18:55: Hub aggiornato all'immagine 4 (associazione dei Mac con finestra, elenco telefoni, file troppo grandi).
  Verifica dal Mac di sala con il profilo "Solo studio" attivo: `/v1/caps` 200, chiave VAPID invariata,
  `/v1/mac/phones` senza firma 401, associazione senza codice a finestra chiusa 403.
- Rete: le case sono collegate allo studio via cavo, con Deco TP-Link in modalità access point (stessa rete
  192.168.0.x). Hyper+ tra Mac e Connect funzionano anche da casa; il profilo "Solo studio" comprende le case.
