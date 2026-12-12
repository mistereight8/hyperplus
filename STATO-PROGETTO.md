# Hyper+ — stato del progetto

Nota per riprendere il lavoro in una nuova conversazione. L'app è tutta in questo repo
(`mistereight8/hyperplus`); leggere anche `README.md` per la descrizione delle funzioni.

## Cos'è
App Mac per l'ufficio (studio Signorotto + Partners, ~15 Mac, dal più vecchio con Mojave 10.14
fino all'ultimo macOS). Vive nella barra dei menu. Funzioni: invio file e chat in rete locale
(Bonjour), gruppi, pratiche condivise con scadenze, timbrature presenze, e un gioco easter egg
("Cantiere") che si apre scrivendo `cantiere di merda` in una chat.

Swift/AppKit compilato senza progetto Xcode (`swiftc`), binario universale x86_64 + arm64,
niente Swift concurrency (compatibilità Mojave). La compilazione e la pubblicazione avvengono
su GitHub Actions (`.github/workflows/build.yml`): ogni push crea la release `v1.0.<run_number>`
con dentro `Hyperplus.zip`.

## Stato attuale
- Ultima release: **v1.0.31**.
- **Compila e si pubblica. NON è mai stata provata su un Mac vero** (qui non c'è un Mac).
  Compilare non vuol dire funzionare.

## Fatto
- Invio file/cartelle e messaggi in LAN, con gruppi; trascinamento sull'icona.
- Rinomina del computer, loghi (Signorotto / Super Connective / eight o' clock), modalità cianografia.
- Pratiche in Comune (solo chi ha il dipartimento Signorotto): nome, progetto, titolo, stato, date,
  termini PdC calcolati (art. 15 DPR 380/2001, termini massimi, non sovrascrivono date a mano),
  avvisi scadenze a tutti, export CSV, scadenze opzionali nel Calendario iCloud (le scrive un solo Mac).
- "Da fare" diviso per dipartimento, con colore per persona.
- Foto persona ritagliata sul volto, compleanni, chiamata vocale "ti sta cercando" (anche multipla).
- Trasferimenti robusti: ripresa dei file interrotti, barra con velocità/tempo, ritentativi.
  Dalla 1.0.31: lettura/scrittura file con funzioni POSIX (un errore di disco non chiude più l'app),
  controllo spazio libero prima di ricevere (+200 MB di margine, avviso max ogni 30 min),
  scarto dei doppioni per msgId (conferma persa → ritentativo), invii con file sparito segnati in chat.
- Chat: ricerca (⌘F), menzioni @nome con Tab, conferma "Letto", aggiunta persone ai gruppi.
- Avviso (solo avviso) quando in rete c'è una versione più nuova.
- Timbrature presenze: icona orologio a sé, entrata/uscita non modificabili (registrano l'ora del
  momento). **Il dipendente vede gli orari solo del giorno corrente; per il resto del mese solo ✓ entrata / ✓ uscita, niente ore.** Le timbrature vanno cifrate
  (ECIES P-256, Security framework) ai soli Mac abilitati con password (`Sources/Presenze.swift`,
  `Sources/AdminKey.swift`, generatore `tools/presenze/genkey.py`); lì c'è il resoconto mensile con ore,
  note su orologio/arrivo in ritardo ed export Excel. Decisione di Giulio (dic. 2026): sostituisce il foglio
  Excel compilato a mano. Da fare prima dell'uso: informativa scritta ai dipendenti (art. 4 c. 3 L. 300/1970,
  art. 13 GDPR); timbratura solo per i dipendenti, non per i collaboratori a partita IVA.
  Password scelta a 6 cifre: ferma i curiosi, non chi estrae la chiave dall'app e la attacca con un PC.
- Gioco "Cantiere": 3 livelli (boss tecnico comunale, capo cantiere, committente) + 2 segreti
  (As built, Impianto fognario), in WKWebView; sorgenti in `tools/cantiere/`.

## Da provare sul primo Mac (ordine consigliato)
1. Due Mac si vedono in rete e si scambiano file + messaggi.
2. Timbratura entrata/uscita, "Le mie timbrature" (solo spunte), abilitazione con password e resoconto
   (le timbrature di un altro Mac devono arrivare; export Excel).
3. Ripresa di un file grosso interrotto a metà (staccare il Wi-Fi).
4. Notifiche, voce "ti sta cercando", avvio automatico al login.
5. Il gioco nella finestra WebKit.
6. **Mac con Mojave**: è il più a rischio. Verificare che apra e che la rete funzioni.

Note: l'aggiunta della cartella ricevuti alla barra laterale del Finder usa un'API deprecata
(`LSSharedFileList`); su macOS recenti può non fare nulla, la cartella resta comunque in Download/Hyper+.
Ripresa trasferimenti, "Letto" e avviso versione funzionano solo tra Mac già aggiornati alla 1.0.27+.

## Deciso di NON fare (non riproporlo come "verifica" o "solo le mie macchine")
Monitoraggio dell'attività del personale tramite mouse/tastiera (ora del primo movimento,
inattività in pausa pranzo, ecc.), anche nascosto dietro password. È **controllo a distanza occulto
dell'attività dei lavoratori**, vietato senza accordo sindacale/INL e senza informativa
(art. 4 L. 300/1970 + GDPR); vale anche per collaboratori e anche se i Mac sono di proprietà.
Un dato così raccolto è prova illecita, inutilizzabile. La versione lecita è la **timbratura
dichiarata** (già fatta); un eventuale registro accensione/spegnimento va fatto solo se visibile a tutti.

## Comandi utili
Build e attesa dell'ultima run:
```
RID=$(gh api repos/mistereight8/hyperplus/actions/runs -q '.workflow_runs[0].id')
gh run watch $RID -R mistereight8/hyperplus --exit-status --interval 20
```
Commit (autore):
```
git -c user.name="mistereight8" -c user.email="mistereight8@users.noreply.github.com" commit -m "..."
```
Errori di compilazione dell'ultima run:
```
gh run view $RID -R mistereight8/hyperplus --log | grep "error:" | sort -u
```
Release e asset: `gh api repos/mistereight8/hyperplus/releases` (GraphQL è bloccato, quindi
`gh release list` non funziona).
