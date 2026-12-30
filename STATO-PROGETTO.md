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
su GitHub Actions (`.github/workflows/build.yml`): ogni push crea la release `v2.0.<run_number> (dalla 2.0; prima v1.0.<run_number>)`
con dentro `Hyperplus.zip`.

## Stato attuale
- Ultima release: vedi la scheda Releases su GitHub (v1.0.68 a metà dicembre 2026).
- Collegamento con Print+ (`Sources/PrintPlusLink.swift`): *Stampa* sotto PDF e immagini apre il file in Print+.
- **Compila e si pubblica. NON è mai stata provata su un Mac vero** (qui non c'è un Mac).
  Compilare non vuol dire funzionare.

## Hyper+ Tools (ramo `hyper-tools`, dicembre 2026)
Ambiente di strumenti parametrici (∑ accanto al campo di scrittura, menu, `/strumenti`, ⌥⌘T). File `Sources/HyperTools*.swift`;
motore e catalogo solo Foundation, testati da `tools/hypertools-test.sh`. Rapporto e prove su Mac: `tools/verifica/HYPER-TOOLS.md`.

## Revisione 3 (ramo `verifica-1.0.87`, dicembre 2026)
Correzioni dei 60 punti della revisione esterna su v1.0.87 (commit 9bb5f6d). Stato per punto, prove fatte e
mancanti: `tools/verifica/REVISIONE-3.md`. Il ramo si compila su GitHub Actions ma **non pubblica**
(la release si fa solo da `main`). `Sources/AdminKey.swift` e `tools/presenze/genkey.py` non sono stati toccati.
Novità strutturali da conoscere:
- `Sources/Archivi.swift` (`Archivio`): lettura/scrittura di tutti gli archivi JSON con copia di recupero,
  rifiuto di scrivere sopra un file illeggibile, ultima copia valida, avviso con ripristino.
- Reset del Mac in due fasi con area di transito `Hyperplus-reset` (riprende se interrotto).
- Coda invii salvata prima del primo tentativo; versione del file fissata alla presa in carico.
- Passaggio presenze/assenze ai Mac abilitati con conferma di salvataggio (`pack`) per ogni ID.
- Campi nuovi (tutti facoltativi, compatibili con gli archivi 1.0.87): `editRev`/`rev` per le modifiche,
  `leftGroups`, `absorbedIds`, `calendarId`, `Poll.voters/closedAt`, `BoardItem.editor/voteLog`,
  `Decision.revokedAt`, `_teamPrev` nei record, `team`/`ruolo` nelle timbrature.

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
- **Accessi** (ex timbrature; scopo dichiarato da Giulio: sicurezza/chi era in ufficio, es. problemi su file del
  server, e sostituire l'Excel compilato a mano). Icona orologio: "Segna entrata/uscita", non modificabili.
  - Ruolo dipendente / collaboratore esterno: si sceglie in "Rinomina questo computer…" (o al primo accesso).
  - Chi segna vede gli orari solo di oggi; per il resto del **solo mese corrente** ✓/—. Niente ore.
  - Avviso: notifica una volta se nel giorno lavorativo precedente manca entrata/uscita; avviso rosso nel menu
    per le irregolarità del mese; dichiarazione dell'orario dimenticato solo per il giorno lavorativo precedente
    (nel resoconto: "dichiarata dal dipendente, ricevuta il …").
  - Timbrature cifrate (ECIES P-256) ai soli Mac abilitati con password (`Sources/Presenze.swift`,
    `Sources/AdminKey.swift`, generatore `tools/presenze/genkey.py`). Il Mac abilitato annota l'ora di arrivo
    (scarti di orologio / invii tardivi nelle note). Mai sovrascritte; eliminazione solo da Mac abilitato
    (segno "deleted" che si propaga e impedisce il rientro).
  - Resoconto (solo Mac abilitati): ore (pausa tolta oltre 6 h), ritardi e uscite anticipate solo dipendenti
    con "Orario e ritardi…" (default minuti effettivi; arrotondamenti solo se previsti dal CCNL), timbrature
    dimenticate aggiunte dall'ufficio **firmate** (ECDSA) così non si falsificano modificando shared.json,
    export CSV con dipendenti e, a parte, esterni.
  - Da fare prima dell'uso: informativa scritta a dipendenti ed esterni (art. 4 c. 3 L. 300/1970, art. 13 GDPR);
    far confermare al consulente del lavoro il conteggio dei ritardi secondo il CCNL applicato.
  - Limiti noti: password a 6 cifre (ferma i curiosi, non chi estrae la chiave dall'app); orario unico per tutti;
    l'ora è quella del Mac di chi segna (gli scarti si vedono solo se il Mac abilitato era in rete); chi sa
    costruire un pacchetto di rete cifrato potrebbe inviare timbrature con ora di arrivo falsa.
- **Ferie/permessi/malattia e chiusure collettive** (`Sources/Assenze.swift`): richieste cifrate ai Mac abilitati,
  decisioni ed eliminazioni firmate ECDSA (il dipendente accetta solo firme valide), malattia segnabile a posteriori
  senza dati sanitari, chiusure collettive firmate inviate a tutti; integrate in resoconto e CSV. Colleghi non vedono
  le assenze altrui. Niente residui (busta paga).
- **Chat**: modifica/elimina propri messaggi, fissati (barra 📌), reazioni, thread (vista dedicata), promemoria
  (notifica di sistema programmata), messaggi programmati (`Store.scheduled`, partono dal Mac di chi li programma),
  formattazione *grassetto* _corsivo_ `codice`, elenchi, link.
- Gioco "Cantiere": 3 livelli (boss tecnico comunale, capo cantiere, committente) + 2 segreti
  (As built, Impianto fognario), in WKWebView; sorgenti in `tools/cantiere/`; il gioco si scrive in `game.js` e `build.js` lo converte in ES5 per Mojave.

## Da provare sul primo Mac (ordine consigliato)
1. Due Mac si vedono in rete e si scambiano file + messaggi.
2. Accessi: ruolo, segna entrata/uscita, "I miei accessi", abilitazione con password (sbagliata e giusta),
   arrivo nel resoconto da un altro Mac, Mac abilitato spento e poi riacceso, uscita dimenticata (notifica,
   dichiarazione, aggiunta dall'ufficio), eliminazione, export Excel aperto in Excel.
   Ferie: richiesta → notifica sul Mac abilitato → approva → notifica al dipendente; malattia passata; chiusura
   collettiva visibile nel menu di un altro Mac; colonne Assenza/Permesso nel CSV.
   Chat: thread, reazioni, modifica/elimina con un Mac spento (deve arrivare già aggiornato), promemoria, programmati.
3. Ripresa di un file grosso interrotto a metà (staccare il Wi-Fi).
4. Notifiche, voce "ti sta cercando", avvio automatico al login.
5. Il gioco nella finestra WebKit.
6. **Mac con Mojave**: è il più a rischio. Verificare che apra e che la rete funzioni.

Note: l'aggiunta della cartella ricevuti alla barra laterale del Finder usa un'API deprecata
(`LSSharedFileList`); su macOS recenti può non fare nulla, la cartella dei ricevuti è ~/Hyper+ (cartella Inizio; da dic. 2026, prima Download/Hyper+, spostata in automatico).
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

## Aggiunte di dicembre 2026 (v1.0.64–1.0.68)

- Chat: risposta a una frase, spoiler `||testo||` e allegati oscurati, unione dei propri messaggi (`ChatWindowController`).
- Gesti (`Gesti.swift`): bussata, cinque, gettoni simbolici con classifica, Magnet (trascinamento persone nell'elenco).
- Registro decisioni (`Decisioni.swift`): voce, sostituzione con storico, pratica collegata, CSV.
- Confronto e moodboard (`Votazioni.swift`): zip unico delle immagini, voto al buio, divisore, zoom sincronizzato, commenti.
- Lavagna e contagocce (`Lavagna.swift`): annotazioni su immagini/PDF, rinvio collegato, HEX/RGB/HSL/CMYK.
- Tutte le funzioni nuove usano messaggi nuovi: i Mac con versioni precedenti li ignorano. Vanno aggiornati tutti.
- Non provate su un Mac reale al momento del rilascio (compilazione verificata in CI).

## Solidità e stile comune (ramo `connect-spike`, 30 dicembre 2026)

- Archivi (`Archivi.swift`, `Model.swift`): si scrive solo ciò che è cambiato, in secondo piano; coda degli invii sempre su disco subito.
- `Guardia.swift` (riapertura dopo una chiusura inattesa, rapporti, blocchi), `HPTry.m` (eccezioni di sistema dell'audio).
  Unico file non Swift: `build.sh` lo compila per i due processori.
- `HyperToolsMath.swift`: `Int(…)` e `Int64(…)` da un numero con la virgola si fermano a un limite, in tutto il modulo.
- Presenze (30/12/2026): il conto sta tutto in `Cartellino.swift` (orari, regole, festività, saldo, giorni da chiarire, convalida), senza disegno; le prove in
  `tools/connect/vetrina/ProvePresenze.swift` girano a ogni push insieme alle foto. `OrariWindow.swift` è la tabella, `Giornata.swift` il disegno della giornata.
  Messaggio nuovo `orari` tra Mac abilitati (cifrato, righe firmate); le versioni vecchie lo ignorano. Assenza di tipo `smart`: sulle vecchie si legge "Altro".
- `Vesti.swift`: titoli, pulsanti (`PaperButton`), menu a comparsa, elenchi vuoti (`EmptyNote`), tabelle. Le finestre nuove usano questi.
- Aspetto (dal 30/12/2026, uguale su Mac e telefono): carta bianca, nero caldo, colonna nera a sinistra in chat e Strumenti, filo sottile, angoli vivi,
  titolo grande in ogni finestra, numeri grandi e leggeri per i conteggi. Il vermiglio va solo su ciò che chiede attenzione o è scelto.
  I colori stanno in `Tono` (Vesti.swift) e, sul telefono, nel blocco "La tavola" in fondo a `connect/hub/app/style.css`. Niente emoji nei testi dell'app.
- Ore e scadenze si segnano con una **barretta piena**, mai con i trattini obliqui delle quote (si leggono male). `Tempi.swift` disegna la barra dei tempi
  delle pratiche: pieno il tempo passato, chiaro quello che resta. `Retino` è lo stato di una pratica; `Schede` la scelta fra poche voci.
- `TavolaTextView` è il testo della chat: l'ora in colonna, il numero del giorno, il fondo dei messaggi propri. Dentro una sottoclasse di NSTableView
  `Style` è quello di sistema: usare `HPStyle`.
- Prove su un Mac vero di GitHub: `prova-urti.yml` (messaggi senza senso, file rovinati, numeri assurdi, gioco ucciso, riapertura),
  `prova-connect.yml` (telefono, Hub, Mac), `vetrina.yml` (fotografie delle finestre, chiaro e scuro; le immagini escono nel registro).
