# Hyper+

App per Mac per inviare file, cartelle e messaggi tra i computer della stessa rete dell'ufficio.
Non usa internet né server: i computer si trovano da soli in rete (Bonjour) e si parlano direttamente.

Compatibile da **macOS 10.14.6 Mojave** fino all'ultimo macOS, su Mac Intel e Apple Silicon.

## Funzioni

- Icona nella barra in alto. **Trascina file o cartelle sull'icona** e scegli a chi mandarli:
  Tutti, un gruppo o un singolo computer. Le cartelle vengono compresse in .zip in automatico.
- Finestra chat (menu dell'icona > *Apri chat*): conversazioni con **Tutti**, **gruppi fissi** e **singoli computer**.
  Puoi anche trascinare file direttamente nella finestra o usare *Allega…*.
- **Gruppi**: *Nuovo gruppo…* > nome + computer. Il gruppo compare anche sui Mac dei membri.
  Tasto destro su un gruppo: *Modifica gruppo…* / *Esci dal gruppo*.
- **Reset di questo Mac…** (menu dell'icona, serve la password dei Mac abilitati): per cambio postazione o dipendente
  che va via. Prima consegna accessi e richieste ai Mac abilitati (avvisa se nessuno conferma), poi cancella nome, ruolo,
  foto, chat, gruppi, programmati, promemoria, accessi, richieste ed eventuale abilitazione; restano pratiche e "Da fare".
  Gli altri Mac tolgono la postazione dall'elenco. Facoltativo: file ricevuti nel Cestino. L'app riparte come nuova.
- **Nome del computer**: menu dell'icona > *Rinomina questo computer…*. Gli altri vedono quel nome.
- **Coda**: se un destinatario ha il Mac spento, l'invio resta in coda e parte quando torna in rete
  (serve che anche il tuo Mac sia acceso in quel momento).
- File ricevuti nella cartella `Hyper+` dentro la cartella Inizio dell'utente (quella col nome dell'utente; modificabile dal menu).
  Chi aveva `Download/Hyper+` se la ritrova spostata lì, con i file e i collegamenti della chat aggiornati. Clic sul nome di un file
  nella chat per mostrarlo nel Finder.
- **Calcoli tecnici** (il risultato lo vede solo chi lo chiede, con *Invia in chat* per condividerlo):
  `/pendenza 0,45 6` (pendenza, gradi, 1:n e verifiche DGR Veneto 1428/2011 art. 20, DM 236/89, autorimesse),
  `/pendenza 0,45 8%` (lunghezza necessaria), `/pendenza 8% 6` (dislivello),
  `/rampa 0,60` o `/rampa 0,60 6%` (lunghezza e ripiani), `/scala 1:100` (AutoCAD con disegno in metri: mm = unità,
  ZOOM xp, altezze testi, LTSCALE), `/scala A3 25x18` (scala per far stare il disegno nel formato), `/calcoli` (aiuto).
- **Anteprime dei file** in chat: prima pagina dei PDF, immagini e, tramite Quick Look, i formati che il Mac sa
  mostrare (Word, Excel, video; DWG solo se c'è un plugin). Clic sull'anteprima = apri il file. Generate in background.
- **Clic destro su un messaggio**: *Modifica messaggio…* e *Elimina per tutti…* (solo i propri; compare "(modificato)" o
  "Messaggio eliminato"), *Fissa in alto* / *Togli dai fissati* (chiunque, vale per tutta la conversazione: barra 📌 sopra
  i messaggi, clic per andarci), *Copia testo*.
- **Messaggi in arrivo**: oltre alla notifica di macOS compare un'anteprima sotto il **+** (mittente e testo, 7 secondi,
  clic per aprire la conversazione) e accanto al + il numero delle conversazioni da leggere.
- Icona **+**: clic = apre la chat; clic destro (o ctrl-clic) = menu con impostazioni, invio, accessi, reset.
- Notifiche per messaggi e file in arrivo; pallino sull'icona quando c'è qualcosa da leggere.
- Menu "+" > *La mia foto…*: la tua foto, ritagliata quadrata, sostituisce le iniziali nella chat degli altri.
- *Apri all'avvio del Mac*: attivo di default, si disattiva dal menu dell'icona.
- Suono all'arrivo di file (più marcato) e messaggi; si disattiva dal menu dell'icona.
- Sotto ogni file nella chat: *Apri*, *Mostra nel Finder*, *Inoltra* (a un'altra persona o gruppo) e *Condividi* (AirDrop, Mail, Messaggi…). Gli stessi pulsanti compaiono nella notifica di un file ricevuto.
- **Stampa con Print+**: sotto PDF e immagini compare *Stampa* (anche nel clic destro sul messaggio, *Stampa con Print+…*).
  Il file si apre in Print+ già caricato; stampante, formato, scala e copie si scelgono lì. Il pulsante compare solo
  sui Mac dove Print+ è installata (`it.signorottoandpartners.printplus`); sugli altri la voce del menu è disattivata.

## Logo

Ognuno sceglie il logo che compare in alto a sinistra nella finestra dal menu dell'icona > *Logo nella finestra*:
Signorotto + Partners (predefinito), Super Connective, eight o' clock, nessun logo, oppure *Scegli un file…*
(PNG, JPEG, PDF: l'app lo converte in un logo monocromatico su fondo trasparente).
I loghi inclusi sono in `Resources/Logo-*.png`; per aggiungerne uno fisso va aggiunto anche in `Style.bundledLogos`.

## Compilazione

Il codice va compilato su un Mac con **Xcode 26** (o 16). Xcode 27 non accetta più app per macOS
inferiori a 12 e quindi escluderebbe Mojave.

### Opzione A — GitHub (consigliata, non serve installare nulla)

1. Crea un repository su GitHub (anche privato) e carica tutti i file di questa cartella,
   compresa la cartella nascosta `.github`.
2. Il workflow *Compila Hyperplus* parte da solo (scheda **Actions**).
3. A fine compilazione, nella pagina dell'esecuzione, scarica l'artefatto **Hyperplus**:
   contiene `Hyperplus.zip` con dentro `Hyper+.app`.

### Opzione B — sul Mac

Con Xcode 26 installato: `./build.sh`. Il risultato è in `build/Hyperplus.zip`.

## Installazione su ogni Mac

1. Scompatta e trascina `Hyper+.app` in **Applicazioni**.
2. Primo avvio (l'app non è firmata con un account sviluppatore Apple, quindi macOS la blocca una volta):
   - **Mojave / Catalina / Big Sur…**: tasto destro sull'app > *Apri* > *Apri*.
   - **macOS recenti (Sequoia e successivi)**: doppio clic, poi *Impostazioni di Sistema > Privacy e sicurezza*
     > in fondo *Apri comunque*.
   - In alternativa, da Terminale: `xattr -dr com.apple.quarantine /Applications/Hyper+.app`
3. Accetta le richieste di sistema:
   - **Rete locale** (macOS recenti): *Consenti*. Se negato, quel Mac non vede gli altri.
   - **Firewall** (se attivo): *Consenti connessioni in entrata*.
   - **Notifiche**: *Consenti*.
4. Dal menu dell'icona: *Rinomina questo computer…* (l'apertura all'avvio del Mac è già attiva).

Dopo il primo Mac, l'app si può distribuire agli altri con Hyperplus stesso, purché ci sia già
installata, oppure con una chiavetta o una cartella condivisa.

## Limiti noti

- Nessuna cifratura dei dati in transito: pensata per la rete interna e fidata dell'ufficio.
- I nomi dei computer sono dichiarati da chi li usa e non vengono verificati.
- Un file in coda viene letto dal percorso originale al momento dell'invio: se lo sposti o lo cancelli
  prima che il destinatario torni in rete, quell'invio salta. Se lo **modifichi** dopo averlo mandato,
  l'invio a chi non l'ha ancora ricevuto non parte (avviso + "non inviato" sotto il messaggio): così nessuno
  riceve una versione diversa da quella mandata. Va rimandato a mano.
- Archivi illeggibili: il file originale si copia in `~/Library/Application Support/Hyperplus-Recupero` e
  non viene più sovrascritto; Hyper+ propone di ripristinare l'ultima copia valida (`*.ultima-valida`).
- "Letto" vuol dire che il messaggio era nella vista aperta (chat principale o thread), non che è stato
  davvero guardato. Le risposte in un thread si confermano quando si apre il thread.
- Voto "al buio": i risultati si vedono alla chiusura o quando hanno votato tutti, e l'app non mostra chi
  ha votato cosa; ma ogni voto parte dal Mac di chi vota, quindi non è anonimo in senso tecnico.
- Lo storico delle chat è salvato su ciascun Mac (`~/Library/Application Support/Hyperplus`), non è condiviso.
- Se la rete isola i dispositivi tra loro (Wi-Fi "ospiti", VLAN separate) i computer non si trovano.

## Struttura del codice

| File | Contenuto |
|---|---|
| `Sources/PeerService.swift` | Rete: annuncio/ricerca Bonjour, invio e ricezione TCP |
| `Sources/AppCore.swift` | Logica: destinatari, coda, gruppi, storico, notifiche |
| `Sources/StatusController.swift` | Icona barra menu, trascinamento, menu |
| `Sources/ChatWindowController.swift` | Finestra chat |
| `Sources/Dialogs.swift` | Finestre per rinomina e gruppi |
| `Sources/Model.swift` | Tipi di dati e salvataggio |
| `Sources/Finestre.swift` | Disposizione delle finestre (Accessibilità, scorciatoie ⌃⌥, trascinamento ai bordi) |
| `Sources/main.swift` | Avvio app, notifiche, menu Modifica |

## Pratiche e Da fare (dati condivisi)

- **△** nella barra in alto: registro **Pratiche** (pallino: una pratica scade entro 7 giorni). Compare solo a chi ha spuntato Signorotto + Partners in *Dipartimenti*,
  e i dati delle pratiche viaggiano solo tra quei Mac. Nota: è una separazione pratica, non una protezione:
  chiunque spunti quel dipartimento entra nel gruppo.
- **○** nella barra in alto: elenco **Da fare** (pallino quando qualcosa scade entro domani). L'elenco è separato per dipartimento: ognuno vede e riceve solo quelli dei dipartimenti
  spuntati in menu "+" > *Dipartimenti* (anche più di una; all'inizio vale quella del logo). Chi ne segue più di una
  ha la colonna *Dipartimento* e il filtro *Tutti i dipartimenti*. Il logo è solo estetico.
- Ognuno ha un **colore personale** (menu "+" > *Il mio colore*). Nei "Da fare" un clic sulla colonna *Assegnato a*
  apre l'elenco delle persone della società con il loro colore; *Solo i miei* mostra solo i lavori assegnati a te.
- Doppio clic su una cella per modificarla; date come 3/5/2026 o 03/05/26. Ordinamento cliccando sull'intestazione.
- Tasto destro: *Storico modifiche…* (chi ha cambiato cosa e quando), *Elimina*. Le righe eliminate restano in *Eliminate*
  e si ripristinano.
- Avvisi a tutti: fine lavori a 30, 7, 1 giorno e il giorno stesso; "Da fare" il giorno prima e il giorno stesso; consegne a 3 e 1 giorno,
  il giorno stesso e nelle ultime tre ore se c'è l'ora.
- **Integrazioni entro**: scegliendo lo stato *Integrazione richiesta* Hyper+ chiede il termine scritto nella richiesta del Comune e avvisa a 15, 7, 3,
  1 giorno, il giorno stesso e una volta se è passato (anche nel calendario). Consegnate le integrazioni si rimette *Depositata*: la data resta, in grigio.
- *Esporta per Excel*: file CSV che Excel apre direttamente.
- Copia di sicurezza automatica ogni giorno in `~/Library/Application Support/Hyperplus/Backup` (ultimi 30 giorni).
- Sincronizzazione campo per campo: se due persone modificano campi diversi della stessa riga, restano entrambe le modifiche.
  Se modificano lo stesso campo mentre sono scollegate, vale l'ultima.

## Ferie, permessi, malattia e chiusure collettive

- Menu dell'icona Accessi (arco): *Richiedi ferie o permesso…* (ferie da/a, permesso a ore, altro con motivo; da oggi in poi),
  *Segna malattia…* (solo date, anche passate, nessun dato sanitario), *Le mie richieste…* (stato, annullamento se
  ancora da decidere). I colleghi non vedono le assenze degli altri.
- Le richieste viaggiano cifrate ai soli Mac abilitati, che le approvano o rifiutano (*Ferie, permessi e malattie…*).
  Le decisioni sono **firmate**: il dipendente e gli altri Mac abilitati accettano solo decisioni con firma valida.
- *Chiusure collettive…* (solo Mac abilitati): Natale, agosto, ponti. Firmate, arrivano a tutti i Mac; nel menu
  compare la chiusura in corso o entro 30 giorni.
- Nel resoconto e nel CSV: colonna *Assenza* (ferie, permesso, malattia, chiusura), giorni di assenza anche senza
  accessi (solo quelli in cui la persona deve lavorare), un permesso approvato copre ritardo/uscita anticipata nelle stesse ore; nei totali i giorni
  di ferie, malattia e chiusura e i minuti di permesso. Niente conteggio dei residui (stanno in busta paga).

## Confronto immagini e moodboard

Dal **+** accanto al campo di scrittura:

- **Confronto immagini A/B/C/D** (da 2 a 6 render o varianti; i PDF diventano immagini della prima pagina).
  Ognuno vota la sua preferita; *Due a confronto* mette due immagini una sull'altra con un divisore scorrevole.
  Rotella o pinch ingrandiscono **tutte le immagini insieme sullo stesso punto**; trascinando si spostano; doppio clic le
  rimette intere. Clic destro su un punto: *Commenta questo punto* (un numero sull'immagine, visibile a tutti).
- **Al buio** (proposto di default): nessuno vede i voti finché non hanno votato tutti o chi l'ha proposto non chiude;
  i risultati compaiono con le barre che crescono. Altrimenti ciascuno li vede dopo aver votato.
- **Moodboard** (fino a 40 immagini): ognuno le sfoglia con le frecce → mi piace, ← scarta, ↑ preferita,
  ↓ da approfondire. Quando hanno finito tutti (o alla chiusura) si vedono le percentuali di consenso e i "match"
  (piaciute a tutti).
- L'app non mostra mai chi ha votato cosa, ma il voto è "anonimo" solo nell'interfaccia: parte comunque dal Mac di chi
  vota. Le immagini viaggiano in un unico .zip, con ripresa se l'invio si interrompe.

## Lavagna e contagocce

- Sotto immagini e PDF in chat c'è **Annota** (anche nel clic destro, *Annota sulla lavagna…*): penna, evidenziatore,
  frecce, rettangoli, cerchi e testi in cinque colori e tre spessori; ⌘Z annulla l'ultimo segno.
- **Rimanda in chat** manda la versione annotata nella stessa conversazione, collegata al file originale (la citazione
  sopra il file riporta all'originale). *Salva come…* la salva dove vuoi.
- Le immagini escono alla risoluzione originale (PNG, o JPEG sopra i 12 megapixel); i PDF restano vettoriali, con le note
  sopra la pagina annotata (una pagina alla volta).
- **Contagocce** (strumento della lavagna, o clic destro *Contagocce…*): clic su un punto e dà HEX, RGB, HSL e CMYK con il
  profilo scelto tra quelli installati sul Mac (CMYK generico, Coated FOGRA39 se presente…). Il valore è quello visto a
  schermo in sRGB: per il colore di stampa vale la conversione del profilo, non una misura. *Metti un campione sulla
  lavagna* aggiunge il quadratino con il codice.

## Peek, Compare, Review

- **Peek**: con il campo di scrittura vuoto, la **barra spaziatrice** apre l'anteprima Quick Look di tutti gli allegati
  della conversazione (anche di settimane prima); frecce per scorrerli. Anche dal clic destro su un file.
- **Compare**: creando un confronto si possono indicare delle **voci** (es. Pavimento, Divano, Illuminazione,
  Composizione). Si sceglie la voce in alto e si trascina sull'immagine la parte preferita (clic = tutta l'immagine).
  Alla fine, per ogni voce, la porzione più scelta finisce nella **tavola riepilogativa** A3 (PDF o Print+).
- **Review**: sotto immagini e PDF c'è *Revisione*: ognuno annota sul proprio livello e i segni arrivano a tutti i
  membri della conversazione. A destra si accendono o spengono i livelli e si spunta ogni osservazione come risolta.
  ⌘Z e *Cancella tutto* toccano solo i propri segni. Sotto il file in chat compare lo stato della revisione.

## Incarichi e modifiche

- **Incarichi in un messaggio**: se almeno due righe iniziano con `@nome` (es. `@Marco aggiorna le piante`), ognuna diventa
  un incarico con la casella. Solo la persona indicata può spuntare la sua riga; sotto compare *Incarichi 2/3*.
- **Modifica con le differenze**: quando chi ha scritto modifica un messaggio, chi lo legge vede il testo tolto barrato e
  quello nuovo evidenziato, con *✓ Ho visto la modifica*. Chi ha scritto vede "Modifica vista da …".

## Lavoro di studio: cronometro, Handoff, Radar, Meeting, Pinboard, Live Message

- **Cronometro delle consegne**: nelle Pratiche e nei Da fare ci sono *Consegna* (data), *Ora* (se vuota: 18:00) ed
  *Elaborati fatti/totali* (es. 14/18). La colonna *Cronometro consegna* mostra "Consegna tra 2 giorni, 4 ore e 32 minuti
  · 14/18 elaborati" e si aggiorna ogni minuto; le tre consegne più vicine compaiono anche nel menu del +.
- **Handoff** (menu del +, *Lascia le consegne…*): a chi, istruzioni, attività aperte (proposte dai tuoi Da fare) e file.
  Chi le riceve le trova riassunte la mattina dopo (all'apertura o dopo le 7) e le prende in carico: chi le ha lasciate lo sa.
- **Radar dello studio** (menu del +): file pubblicati, votazioni, decisioni, revisioni, pratiche aggiornate e scadenze
  modificate negli ultimi 14 giorni, filtrabili per persona e commessa; doppio clic per aprire.
- **Meeting**: clic destro sui messaggi → *Aggiungi alla riunione*; poi + → *Riunione…*: presentazione a schermo intero con
  il logo; D = decisione (nel registro), I = incarico (nei Da fare), N = nota; Esc chiude e produce il verbale (PDF, chat
  o Print+).
- **Pinboard dello studio** (+ → *Pinboard dello studio*, o clic destro → *Metti sulla Pinboard*): superficie unica per
  tutto lo studio con immagini (ridotte a 2000 px), post-it, testi, frecce, quote, campioni colore, collegamenti ai
  messaggi, ♥ sugli elementi, cursori colorati di chi la sta guardando; esportazione PDF e Print+.
- **Live Message** (+ → *Messaggio grafico*): sopra il campo di scrittura si apre una superficie dove incollare o trascinare
  immagini e aggiungere testi, frecce, quote e campioni; Invio manda un unico messaggio grafico. Sotto, *Modifica e rispondi
  sulla composizione* apre una copia modificabile: la risposta resta collegata all'originale.

## Dal telefono (Hyper+ Connect)

- **Coda**: testi, foto, file e note vocali scritti fuori studio restano sul telefono e partono quando si riapre Hyper+ sul Wi-Fi dello studio.
- **Sopralluogo**: foto con didascalia e segni (freccia, misura, penna), note, misure e voci, anche senza rete. Sul Mac arrivano nella cartella dei ricevuti,
  in *Sopralluoghi/data lavoro*, con `Sopralluogo.pdf` e `Note e misure.txt`. Il telefono li dà per consegnati solo quando il Mac conferma.
- **Studio**: Da fare (si spuntano e si aggiungono), Pratiche e Decisioni in sola lettura, Votazioni (si vota), Stampa (il file si apre in Print+). I dati li dà il
  proprio Mac al momento, che dev'essere acceso; il NAS fa da passaggio e non ne tiene copia. Codice: `Sources/ConnectDati.swift`, `connect/hub/asks.go`.
- **Scadenze**: gli avvisi delle pratiche e dei lavori propri arrivano anche sul telefono. Partono dal Mac: se è spento, non partono.

## Registro decisioni

- Clic destro su un messaggio, *Registra decisione…*: si indica la **voce** (es. "Rivestimento facciata"), il testo (già
  compilato con il messaggio, modificabile) e, per Signorotto + Partners, la pratica collegata.
- Una decisione nuova sulla stessa voce **sostituisce** quella in vigore; la precedente resta nello storico come
  "sostituita il …". Le voci si riconoscono anche con maiuscole o accenti diversi.
- Il registro è per conversazione (pulsante *⚖︎ Decisioni* in alto) e arriva a tutti i suoi membri, anche a chi era spento.
  Mostra le decisioni in vigore o tutto lo storico, di una conversazione o di tutte; doppio clic = vai al messaggio;
  *Annulla la selezionata* (resta nello storico come annullata); *Esporta CSV* per Excel.
- Sotto il messaggio compare "⚖︎ Decisione · voce · in vigore/sostituita".

## Sorprese

- **Logo**: 5 clic rapidi = cianografia. 7 clic = tema multicolore; un clic lo spegne; altri 7 clic e il logo diventa
  una cacchina; un clic ancora e torna normale, e si sblocca la **modalità colore** (nomi e messaggi nel colore di ogni
  persona, poi attivabile dal menu del + accanto al campo di scrittura). Il logo si può anche afferrare e tirare: è elastico.
- **Razzo**: tieni premuto il pulsante di invio per 5 secondi (si riempie di colore): il messaggio parte come un razzo,
  e il razzo passa anche sullo schermo di chi lo riceve se ha la chat aperta.
- In cima a ogni conversazione: *Prima di questo c'era il fax.*
- Afferra una persona nell'elenco e scuotila velocemente: trema tutta la finestra.
- `/plot`: la conversazione diventa una tavola tecnica (quote, simboli CAD, retini, crocini, cartiglio con revisione =
  numero di messaggi), esportabile in PDF o da stampare con Print+. `/matrix`: pioggia di caratteri verdi.
  `/corona`: finto render progressivo dell'interfaccia (Pass 1, 4, 16, 64, denoising). Un clic li interrompe.
- `/undo`: macchina del tempo; ogni `/undo` porta l'interfaccia un'epoca indietro (2010 skeuomorfismo, 2000 plastica,
  1995 desktop grigio, 1984 Macintosh, 1970 terminale verde, 1450 carta e inchiostro, 30.000 a.C. incisioni rupestri).
  30 secondi dopo l'ultimo `/undo` torna tutto normale.
- **⌘⌥⇧E** = gomma magica: cancellando la grafica compare il progetto esecutivo della finestra (griglia, ingombri, quote,
  caratteri, colori, allineamenti). Esc per chiudere.
- **Aurora**: quando nella stessa conversazione scrivono almeno 2 persone, dietro i messaggi compare un'aurora nei loro
  colori, più intensa se sono di più. Sotto il titolo compare "Marco sta scrivendo…".
- **Aeroplanino di carta** (menu del +): vola a un collega a caso, che aggiunge una frase e lo rilancia (se resta fermo 4
  ore riparte da solo); quando ha fatto il giro torna da chi l'ha lanciato con le frasi e la mappa del viaggio.
- **Quarta parete**: bussa (clic) più volte sul bordo destro della finestra: si crepa e poi si rompe. Dietro c'è una
  stanza in cemento a vista, stile Sottosopra; dietro la porta, ogni settimana, qualcosa di diverso.

## 1% Club

Effetti rari, una volta su cento, uguali su tutti i Mac per lo stesso messaggio (decide l'id del messaggio):
una reazione diventa dorata ✨, un messaggio arriva con un aeroplanino di carta che attraversa la finestra, l'avatar
accanto a un messaggio porta gli occhiali da sole, una foto ricevuta esce da una stampantina istantanea. Dopo un invio,
una volta su cento il pulsante di invio diventa un pulsante rosso meccanico fino all'invio successivo.

## Gesti tra colleghi

- **Bussa alla scrivania**: doppio clic su una persona nell'elenco (o clic destro, *Bussa alla scrivania*). Sul suo Mac
  compare la tua foto in una scheda in alto a destra che trema, con due colpi sordi (niente suono se è in call o ha i suoni
  spenti). Solo a chi è in rete; al massimo una bussata ogni 20 secondi dalla stessa persona.
- **Cinque**: clic destro su una persona, *Batti il cinque*. Lei ha 10 secondi per premere *Ricambia*: le due mani si
  incontrano su entrambi i Mac. Altrimenti resti con la mano alzata.
- **Gettoni** (solo per gioco, non valgono niente): 10 a settimana da regalare (clic destro su una persona), con un
  motivo facoltativo. Nel menu del + c'è la classifica del mese. Ogni Mac comunica agli altri quanti ne ha ricevuti.
- **Magnet**: trascina una persona dell'elenco sopra un'altra e nasce il gruppo a tre; trascinala sopra un gruppo e viene
  aggiunta.

## Chat: thread, reazioni, promemoria, messaggi programmati, formattazione

- Clic destro su un messaggio: *Rispondi nel thread* (le risposte non riempiono la chat: sotto il messaggio compare
  "💬 N risposte"), *Reazione* (👍 ✅ 👀 ❤️ 😂 🙏; clic sulla reazione per aggiungere/togliere la propria),
  *Ricordamelo* (tra 1 ora, oggi alle 15, domani alle 9, lunedì alle 9, data a scelta: notifica di sistema).
- ⏱ accanto al tasto invio: programma l'invio del testo scritto. Parte da questo Mac all'ora scelta (se è spento,
  appena si riaccende); in fondo alla chat i programmati con *Annulla*.
- Formattazione: `*grassetto*`, `_corsivo_`, `` `codice` ``, righe che iniziano con "- " diventano elenchi, link cliccabili.
- Spoiler: `||testo||` resta coperto finché chi legge non ci clicca. Gli allegati si oscurano con la casella *Oscura* quando
  si sceglie il file con il +, oppure dopo con il clic destro *Oscura per gli altri* (solo chi l'ha inviato).
- Risposta a una frase: seleziona una parte di un messaggio, clic destro *Rispondi a questa frase*. La frase compare sopra
  la risposta; cliccandola si torna al messaggio originale.
- Unisci messaggi: clic destro sull'ultimo di più messaggi tuoi consecutivi, *Unisci con i N messaggi precedenti*
  (massimo 10, non quelli con risposte in thread). Diventano un messaggio solo, anche sugli altri Mac.

## Chiamate e compleanni

- **Chiama** (in alto nella chat di una persona o di un gruppo, oppure ⌥ sul nome nel menu "+"): il Mac dell'altro
  suona e una voce dice "<nome di chi chiama> ti sta cercando". Non si disattiva. Se il volume è sotto 1/4 o in muto,
  lo porta a 1/4 per l'annuncio e poi lo rimette com'era. Se la fotocamera o il microfono sono in uso (sei in call),
  niente suono: arriva solo la notifica.
- **Il mio compleanno…** (menu "+"): giorno e mese. Quel giorno gli altri ricevono un avviso (clic per scrivere gli auguri)
  e al festeggiato l'app suona, dice "Tanti auguri" e mostra un messaggio.

## Se Hyper+ si chiude da solo

- All'avvio parte una piccola guardia che dorme finché Hyper+ è aperto. Se il programma si chiude senza che nessuno l'abbia chiesto,
  lo riapre in pochi secondi; dopo tre chiusure in dieci minuti non insiste. «Esci», riavvio e spegnimento non contano.
- I rapporti finiscono in `~/Library/Application Support/Hyperplus/Chiusure` (gli ultimi 10). Se ce ne sono, nel menu compare
  «Chiusure inattese (n)…», che apre la cartella. Se il programma resta bloccato per 25 secondi si salva una fotografia di cosa faceva.
- Nutria Fight Club e Cantiere girano in un processo separato: se si bloccano o si chiudono, sparisce solo la loro finestra.
- Le conversazioni oltre i 2.000 messaggi (i fissati restano) passano in `storico/*.jsonl`, un file per conversazione: non si perde niente.

## Easter egg "Cantiere"

Scrivi `cantiere di merda` in una chat. Il gioco è `Resources/cantiere.html` (un'unica pagina con motore e livelli) e
l'app lo apre in una finestra WebKit, passando le persone dell'ufficio con le loro foto: il primo personaggio è chi usa il Mac.

- Livello 1 · Permesso di costruire: bosco → studio → cantiere, boss il tecnico comunale
- Livello 2 · Strutture: pallet della gru, boss il capo cantiere
- Livello 3 · Finiture: ascensori di cantiere e cavi scoperti, boss il committente che vuole l'agibilità
- Segreto "As built": porta nascosta in alto nel livello 1 (porta al livello 2)
- Segreto segreto "Impianto fognario": tombino nascosto dentro l'As built (porta al livello 3)

I sorgenti per rigenerare la pagina sono in `tools/cantiere/` (`levels.py` crea i livelli, `engine.js` è il motore).
Il gioco vero e proprio si modifica in `tools/cantiere/game.js` (JavaScript moderno), poi si rigenera la pagina con
`npm i @babel/core @babel/preset-env && node tools/cantiere/build.js`: Babel lo converte in ES5 e lo inserisce in
`cantiere.html` tra i marcatori `GIOCO:INIZIO`/`GIOCO:FINE`. Serve per il WebKit di macOS 10.14 Mojave, dove il codice
moderno non partiva (finestra blu). Gli errori del gioco compaiono in un riquadro rosso con il messaggio completo.

## Disposizione delle finestre

Menu "+" > *▦ Disposizione finestre*: sposta e ridimensiona la finestra in primo piano di qualsiasi app (come BetterTouchTool o Rectangle).

- Scorciatoie: ⌃⌥← / ⌃⌥→ metà sinistra / destra (ripetendo: 2/3, poi 1/3), ⌃⌥↑ / ⌃⌥↓ metà alta / bassa, ⌃⌥↩ massimo,
  ⌃⌥C al centro, ⌃⌥U I J K quarti, ⌃⌥D F G terzi, ⌃⌥E R due terzi, ⌃⌥⌘← / ⌃⌥⌘→ sull'altro schermo, ⌃⌥⌫ torna com'era.
- Trascinando una finestra dalla barra del titolo contro il bordo dello schermo: sinistra o destra = metà, in alto = massimo,
  negli angoli = quarti. Mentre si trascina compare l'anteprima della zona nel colore dell'app.
- Serve il permesso in Preferenze di Sistema › Sicurezza e privacy › Privacy › Accessibilità (Hyper+ lo chiede al primo uso).
  Le versioni compilate su GitHub sono firmate con il certificato dello studio (autofirmato, segreti `HP_SIGN_P12` e
  `HP_SIGN_PASS` del repository): l'identità resta la stessa e il permesso vale anche per gli aggiornamenti. Senza
  certificato (firma ad hoc, per esempio compilando con ./build.sh) il permesso va tolto con «−» e ridato dopo ogni
  aggiornamento; Hyper+ lo segnala con le istruzioni.
- Le due funzioni si spengono dallo stesso menu. Finestre a tutto schermo e a misura fissa: solo spostate o lasciate stare.

## Accessi (timbratura)

**Scopo**: nato come registro accessi per sicurezza; dal 30/12/2026 serve anche a controllare ore, ritardi e assenze del mese da passare al
consulente del lavoro. Le paghe, gli straordinari e i residui di ferie restano al consulente. **Dipendente o collaboratore esterno**: si indica in *Rinomina questo computer…* (e la prima volta che si
segna un accesso). Per gli esterni funziona tutto uguale; nel resoconto stanno in fondo e nel CSV in una sezione a parte,
senza conteggio ore.

Icona Accessi (arco) a sé nella barra: un portale vuoto se oggi non si è timbrato, con un puntino ciano dopo l'entrata e
magenta dopo l'uscita, pallino se manca una timbratura dei giorni passati. Dal menu: "Timbra entrata" / "Timbra uscita". Registra l'ora attuale (niente date da inserire, quindi niente timbrature anticipate o retroattive), con conferma perché non è modificabile.

- **Chi timbra** vede gli orari di entrata e uscita del giorno corrente (menu dell'icona Accessi e *Le mie timbrature*);
  per gli altri giorni del mese solo se ha timbrato (✓ / —). Niente ore né totali.
- **Timbratura dimenticata**: se nel giorno lavorativo precedente (di lunedì il venerdì) manca l'uscita o l'entrata,
  al primo avvio arriva una notifica, una sola volta. Nel menu dell'icona Accessi un avviso rosso ⚠︎ elenca le timbrature
  incomplete del mese in corso. Entro il giorno lavorativo successivo il dipendente può *dichiarare* l'orario dimenticato
  (solo per il giorno lavorativo precedente, una volta): nel resoconto compare "dichiarata dal dipendente il …", non come
  timbratura, e non è modificabile. Dopo, solo l'ufficio può aggiungerla.
- **Timbratura dimenticata** (solo Mac abilitati): nel resoconto *+ Timbratura dimenticata* > persona, entrata/uscita,
  giorno e ora. Entra nel resoconto marcata "aggiunta a mano (chi, quando)", va agli altri Mac abilitati e al Mac della
  persona (che vede la spunta e non ha più l'avviso; se è spento, appena torna in rete). Le timbrature originali non cambiano.
- **Aspetto** (menu del +): *Come il Mac*, *Chiaro* o *Scuro*. Vale solo su quel Mac; l'icona in alto segue sempre la barra dei menu.
- **Resoconto accessi**: solo sui Mac abilitati dal menu dell'icona Accessi > *Abilita resoconto su questo Mac…* (serve la password).
  Si guarda **una persona alla volta**: i nomi nella colonna nera (in vermiglio i giorni da chiarire, la spunta se il mese è convalidato), a destra
  il mese intero con fascia dell'orario previsto e barretta di quello fatto, entrata, uscita, ore previste, fatte (mai oltre l'orario), ritardo, uscita
  anticipata, giustificativo, note. *Excel per il consulente…* esporta il mese: un file CSV per ogni società (o una sola, o tutte insieme), dipendenti con totali e poi gli esterni.
- **Orari di ciascuno…**: tabella persone per giorni. Nella cella si scrive `9-13 14-18`, `8:30-12:30`, o niente se quel giorno non lavora (Tab e
  Invio per spostarsi). La pausa pranzo non si timbra: nella colonna **Pausa** si scrive a che ora è
  (`13-14`, `13-13:30`) e vale in tutti i giorni della persona, tranne le mezze giornate; con i soli minuti (`60`) si tolgono oltre le 6 ore. Un giorno diverso si
  scrive per intero (`9-13 14-18`). Chi entra prima dell'inizio non guadagna minuti.
  La prima riga vale per chi non ha un orario suo. Si salva scegliendo **da quando vale**: i giorni prima non cambiano. Firmata, cifrata, uguale su
  tutti i Mac abilitati. Finché non si scrive la prima riga vale l'orario unico impostato in passato su quel Mac.
- Nella stessa tabella: **Società** (chi assume la persona dalla data scelta; vale più dei *Dipartimenti* del suo Mac, che restano per le Pratiche) e
  **Buono da** (ore di lavoro nel giorno da cui spetta il buono pasto; vuoto = non spetta). I buoni si contano dal lunedì al venerdì, non in ferie,
  festività o chiusure; quelli in smart working sono indicati a parte. Le trasferte con pasto rimborsato si tolgono a mano.
- *Dati per il consulente…* (tabella Orari, sulla riga scelta): codice fiscale, che compare solo nei file per il consulente, e da dove si scalano ritardi e uscite
  anticipate: ROL, o ex festività per chi non ha ancora ROL (nel commercio i primi due anni). I valori si scrivono lì, mai nel codice del programma.
- **ROL ed ex festività**: si scelgono segnando il permesso o approvando la richiesta.
  Ritardi e uscite anticipate non giustificati si contano da soli come ROL (o ex festività, secondo la persona), al minuto. Chi resta oltre l'orario non accumula ore e non recupera un ritardo;
  chi lavora in una festività, per il patrono o di domenica ha le ore segnate come *Lavoro festivo*; sabato, ferie e giorni liberi in una voce separata. Entrate e uscite restano sempre quelle vere.
- **Foglio per il consulente**: insieme al dettaglio esce *Foglio Accessi aaaa-mm Società.csv*, una colonna per giorno come nel calendario del cedolino: ore in
  centesimi, sigle (R, Z, F, FE, RO, EO…), lavoro festivo e in altri giorni non previsti, buoni pasto, stato della convalida.
- **Giorni da chiarire**: giorno di lavoro passato senza timbrature né assenze, o con una sola timbratura. Si sistema con *+ Smart working, ferie,
  malattia…* (o doppio clic sul giorno) o con la timbratura dimenticata. Partono dal primo accesso conosciuto della persona.
- **Smart working**: lo segna un Mac abilitato, per un giorno o un periodo. Contano le ore timbrate, senza ritardi e senza saldo; se non ci sono
  timbrature il giorno è da chiarire.
- **Festività**: nazionali (4 ottobre compreso, dal 2026: legge 151/2025) e San Liberale, patrono di Treviso (27 aprile), riconosciute da sole.
- **Convalida del mese**: a mese finito e senza giorni da chiarire. Se poi cambia un dato (timbratura, orario, assenza) la convalida decade e si vede.
  Nel CSV ogni totale dice se è convalidato. Tasto destro: togliere un giustificativo o eliminare gli accessi (vale su tutti i Mac abilitati).
- Chi segna gli accessi vede solo il **mese corrente** (*I miei accessi*).
- Le timbrature viaggiano **cifrate** verso i Mac abilitati (chiave pubblica nell'app, chiave privata sbloccata dalla password):
  un Mac che si finge abilitato riceve solo dati illeggibili. Se il Mac abilitato è spento, arrivano quando torna in rete
  (riprova al suo arrivo e ogni 10 minuti, ultimi 62 giorni).
- Una timbratura già ricevuta non viene più modificata. Il Mac abilitato annota l'ora di arrivo: nelle *Note* compaiono
  "orologio del Mac avanti di N min" (ora dichiarata nel futuro) e "ricevuta il …" (arrivata più di 15 minuti dopo, per esempio
  perché il Mac era fuori rete o l'orologio era indietro).
- Password e chiavi: `tools/presenze/genkey.py` genera una nuova coppia e riscrive `Sources/AdminKey.swift`; la password non
  è salvata da nessuna parte. Cambiare password = nuova coppia: dopo l'aggiornamento i Mac abilitati vanno riabilitati.
