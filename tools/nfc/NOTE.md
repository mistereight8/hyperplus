# Nutria Fight Club: a che punto siamo (notte 25-26 dicembre 2026)

Tutto il lavoro sta nel ramo `connect-spike`. Su `main` (cioe' agli uffici) non va niente senza il si' esplicito di Giulio dopo il rapporto delle verifiche.

Regole ferme: non leggere ne' toccare `Sources/AdminKey.swift`; niente password in codice, note o log; Swift 5, Mojave Intel e Apple Silicon; niente rete, AI o dipendenze esterne nel gioco; il disegno non cambia mai lo stato (gioco in rete a passi sincronizzati: tutti i Mac con la stessa versione); JavaScript compatibile Safari 12.

## File nuovi in Resources/nfc
- `cielo.js` nuvole, stelle, foglie al vento, pavimenti bagnati, ruote dei mulini (sagome fatte con `tools/nfc/arte/masc.py` e `fronde.py`)
- `vita.js` acqua, fuoco, fumo, luci per arena; pubblico di nutrie, grida, nonna che spunta
- `suono.js` tutti i suoni e le musiche (`NFCSuono`); `musica.js` non c'e' piu'
- `carattere.js` carattere Anton (licenza OFL)
- `battute.js` battibecchi prima del round; `hyper-scuola.js` scuola di rissa, 16 lezioni
- `hyper-scelta.js` rifatto: scelta, livello, ruota delle arene, VS
- `cronista.js` 520 frasi del cronista in fondo allo schermo (C lo spegne); `replay.js` K.O. rivisto al rallentatore
- `sfonda.js` disegno di quando si sfonda l'arena (le regole sono in `motore.js`: incrina, cede, volo; una volta per incontro)
- `hyper-sfascia.js` livello bonus: 30 secondi per sfasciare il plotter, poi esce Plotterone. Si genera da `tools/nfc/arte/sfascia.src.js` + `plotter.py`: modificare quelli
- `demo/Sile.mp4` nuovo ingresso con lo studio vero (script in `tools/nfc/arte/studio`); `tools/nfc/sigla.py` e' superato
- `hyper-menu.js` menu del gioco da soli, dopo la sigla (`M.menu` = impostazioni di cpu, torneo, plotter, scuola; le manda `NFCCenter.training(menu:)`). Esc a fine partita o in pausa torna qui, Esc qui chiude. La copertina e' l'ultimo fotogramma della sigla (`tools/nfc/arte/sigla/edizione.py`)
- `vivi.js` oggetti vivi in mano e addosso (vapore, fumo, formaggio che cola, condensa, tastiera, vino, woofer...). Fumo e gocce non sono piu' nelle pose: le toglie `tools/nfc/arte/oggetti-vivi.py`, che fa anche nero il battipenna di Giulio
- `mezzi.js` macchine degli sfondi che lavorano: ruspa e nastro (c1), ruspetta e gancio (c15), benna della gru (c39), ruota del mulino intera (c22, 01-restera, prende il posto di N.ruota), bilancia (c3). Pezzi ritagliati con gli script in `tools/nfc/arte/mezzi`; non tenere mai `base` da un fotogramma all'altro
- immagini: arene 1760 px, personaggi al doppio (ricostruite in locale con Real-ESRGAN, `tools/nfc/arte/tutto.py`)

## Regole di gioco cambiate
- parata perfetta, colpo d'incontro, super con U, speciale 2 con O, presa con H (o J e K entro 5 fotogrammi)
- presa: aspetta 9 fotogrammi se chiesta presto, fa un passo avanti, un terzo di secondo per liberarsi
- colpi in volo piu' pronti e tesi fino a terra
- pari dopo tre round: SPAREGGIO; ultimi 10 secondi col conto gigante; colpo di grazia
- `s.partita` identifica l'incontro (`s.seme` avanza a ogni scelta della CPU: non usarlo per riconoscerlo)

## Stato (26 dicembre 2026)
- Prese nuove finite per tutti e 48. Chi ha un oggetto in mano lo usa: Sergio solleva col formaggio a corpo intero, Ambra fa leva col treppiede, DJ e Cesare legano col cavo e col mouse. Mai ritagliare braccia: Giulio vede subito quando si spezzano.
- Per liberarsi: 34 tick, un tocco di PRESA o tre colpi (motore `TREGUA`, `STRAPPI`).
- La nonna tira salame o savata (`nonna.js`, motore `chiamaNonna`): Giulio non l'aveva chiesta, se non gli piace si toglie.
- Idee ferme finche' Giulio non le sceglie: rabbia, un colpo e basta, scontro a scommessa, fantasma del collega, compare.
- Frasi scritte da Claude e mai riviste da Giulio: cronista, battute nuove, scritte di sfonda, sfascia e nonna.
- 26/12 revisione: 11 errori corretti (scatto a fine sfondamento, suoni ripetuti contro la CPU, presa chiesta durante il fermo, CPU che non poteva liberarsi, tempo scaduto mentre cede il muro, ultimi comandi in rete). Memoria: vivono solo le figure degli ultimi 8 personaggi e due arene (`N.liberaFigure`, `N.liberaArene`).
- Mai provato: Mac dell'ufficio (Intel, Mojave), Safari vero, controller, partita vera fra due Mac.

## Prove
Regole: `casi.cjs`, `sincronia.cjs`, `invarianti.cjs`, `equilibrio.cjs` (solo Node, usano `lib.cjs`). Pagina vera: `ospite.mjs`, `menu.mjs`. **Dopo ogni modifica a cast.js guardare tutti e 48 in grande**: `tutti48.mjs calcio` e `tutti48.mjs pugno`, poi `zoom48.mjs` sui sospetti: in miniatura il ginocchio di Liming non si vedeva. Sono in `tools/nfc/prove` (Playwright, percorsi della macchina di sviluppo in testa ai file). `python3 tools/nfc/controlla.py Resources/nfc` controlla che non manchi niente.

## Mai provato
Mac Intel vero dell'ufficio, Mojave, Safari vero, controller vero, partita vera fra due Mac, audio a orecchio.

## Dopo la 3.1 (1 gennaio 2027, sera)

- Calci della Furia: `arte/furia-calci.py` stacca la gamba dalla guardia e la tende (pose `k` e `j`). Va rilanciato dopo ogni `furia.py` (che riscrive `furia-dati.js` solo per le forme chieste), poi `solo/bimbi.py`.
- Dio Scampa': entrata `n1`-`n3` (legato, spezza le catene, atterra) e caduta `o1`-`o4`.
- `N.nomeVero(id)`: nelle schermate di vittoria chi e' mutato ha il nome con cui e' entrato.
- Mai nero: se l'arena dopo non e' ancora caricata resta quella di prima (`fondali.js`); se un disegno si interrompe si rifa' subito senza effetti (`hyper-host.html`, `N.spoglio`). Il nero visto da Giulio sulla speciale di Dio de Dio non si e' riprodotto in Chrome: se ricapita, il messaggio «disegno: …» e' nel registro di sistema del Mac (Hyper+ NFC).
- Il modo si cambia sempre col codice, in tutti e due i versi; il tasto sta in alto a sinistra.

## Versione 3.1 (1 gennaio 2027)

Etichetta 3.1.<compilazione>: il confronto resta sul solo numero di compilazione, quindi i Mac con 3.0 vedono la nuova versione (la loro scritta dice ancora 3.0.<numero>). Dentro: la Furia degli Dei, modo Ostaria/Dotrina, super e arbitro a voce. L'installabile da solo vive nel repository Nutria-fight-club, con un'apertura e tre arene sue: qui l'ufficio resta.

## Versione 3.0 (26 dicembre 2026)

Etichetta 3.0.<compilazione>: gli aggiornamenti confrontano solo il numero di compilazione, quindi i Mac con 2.2 vedono la nuova versione (la loro scritta dice ancora 2.2.<numero>).

## Occhi, riflessi e scelta (26 dicembre 2026, pomeriggio)

- `vivi.js`: `N.occhi` abbassa la palpebra (tabella `OCCHI`: angolo dietro, angolo davanti, un punto del bordo alto, uno del basso, colore; si rifa' con `arte/tabella-occhi.py`). Battito ogni 2-3 secondi, ognuno coi suoi tempi, da `s.tick`. Occhi strizzati quando si prende un colpo, chiusi a terra. Plotterone, Fantasma e Gran Nutria non battono: gli occhi respirano di luce.
- `LUCI`: un riflesso ogni tanto su ori, fibbie, orecchini e lenti. `N.pipa`: fumo della pipa di Nane.
- Scelta dei personaggi: il bordo luminoso si rifa' sempre insieme alla figura (prima una volta su tre: restava indietro e braccia e gambe lampeggiavano); la figura rientra dietro alla griglia sfumando; nelle fessure fra le caselle non spunta niente.
- `cast.js`, `separa`: al gomito il corpo tiene tre pixel in piu' sotto all'avambraccio (`lembo`), solo a braccio raccolto: niente fessure che lasciano passare il colore di dietro. `BRICIOLE`: schegge che restavano sospese col braccio teso.
- Prove: `prove/occhi.mjs` (aperto, a meta', chiuso, tutti e 48), `prove/scelta-fotogrammi.mjs` (fotogrammi consecutivi della scelta), `prove/schegge.mjs`.

## Mouse (26 dicembre 2026)

- Scelta: un clic porta il cursore sulla nutria o sul livello, un altro (o doppio clic) conferma, tasto destro = indietro. Il clic viaggia negli otto bit alti del comando (`salto << 8`: 1-48 caselle, 201-203 livelli), quindi in rete i due Mac restano identici; nell'incontro quei bit si buttano. Un clic vale anche per tabellone, replay, cartello della scuola e «ancora». Prova: `prove/mouse.mjs`.

## Dopo la 3.0 (26 dicembre 2026, pomeriggio)

- Tasti: `hyper-tasti.js` (schemi WASD e frecce, tasti a piacere, salvati in Hyper+ con `NFCGame.keys`). Tutto il gioco legge da li' i nomi dei tasti. Riservati: P M C N B Invio Esc; T apre la schermata da menu e pausa.
- Vita: il pezzo appena perso e' chiaro (prima rosso pieno, sembrava energia rimasta), al K.O. si svuota subito; giallo oltre meta', arancio, rosso sotto 330 (la super piu' forte toglie 322). A tempo scaduto si leggono le due percentuali.
- Sblocchi: la pagina riceve l'elenco aggiornato (`sbloccati`) dopo ogni vittoria e a ogni ritorno al menu. Colleghi: battendoli in sfida o battendo il loro personaggio in torneo (due per torneo, prima quelli da sbloccare). Diploma: una nutria a scelta (`hyper-premio.js`), una volta per Mac. I campi nuovi di `Progress` sono facoltativi: senza, i progressi salvati andrebbero persi.
- Replay: rifa' il colpo di grazia, se c'e' stato, altrimenti l'ultimo colpo con la caduta.
- Musica: cinque brani nuovi (`arte/musica/pezzi2.py`), mai due volte di fila; squillo a ogni round vinto e festa gia' durante il ballo dell'ultimo.
- Arene: senza maschera di contrasto e mescolate all'originale (`arte/ammorbidisci.py`). Gli originali sono larghi solo 822 px.
- Musica per arena: `LOTTA` in `suono.js` assegna un brano a ognuna delle 65 arene; quando si sfonda il muro si passa a quello dell'arena accanto (se e' lo stesso, al brano di riserva). Quattro brani nuovi in `arte/musica/pezzi3.py`. Arena nuova = una sigla in piu' in `LOTTA` (`prove/codice.mjs` controlla che non ne manchi nessuna).
- Codici: `hyper-codice.js`, tasto "Codice" nel menu. Nei sorgenti solo le impronte, mai il testo dei codici; `NFCUnlocks.redeem` salva le nutrie sbloccate su quel Mac.
- Ludovic Panduro (`nfc49`, 49esimo): disegni di partenza e script in `arte/ludovic/` e `arte/nuovi/figura.py` (`fai.py` posa e ritratto, `pane.py` baguette, pan a chocolate e camembert). La baguette nella posa e' raddrizzata di 13 gradi per stare nel quadro. In `cast.js`: `mazza` (pugno e baguette girano insieme sul polso), perno del calcio a 88. Mosse: "Pan a chocolate" (lancio), "Formajo che spussa" (nuvola che rallenta, `N.impact`), "Baguette sul cueo" (carica; scena `F.baguettata`). Casa in Piazza dei Signori: niente arena c48.
- Aggiungere un personaggio: riga nella tabella e nei `profiles` di `cast.js`, gli elenchi per posizione di `duello.js` (4), `taratura.js` (3) e `sblocchi.js`, poi le tabelle per id (`grep nfc49`). La griglia della scelta e' 10 x 6 (`COL`, `GRIGLIA`; ora 11 x 6).
- Doppio lucchetto: Tania Netatuto (`nfc50`), Gian Fringueo (`nfc51`), Laura Picchio (`nfc52`), Diego Biscottin (`nfc53`). `doppio` in `cast.js` e `NFCUnlocks.doubleLocked`: si aprono insieme quando si hanno tutti gli altri 49 (niente torneo, niente diploma); schermata `HyperPremio.svela`, una volta sola. Script di pose e oggetti in `arte/nuovi/` (i disegni di partenza, 12 MB, restano fuori dal repository: li ha Giulio) (`fai.py`, `oggetti.py`; secchio, uccellino, tastiera e tasto in `oggetti/r.c`). Solo nome e soprannome, niente cognomi ne' marchi: il repository e' pubblico.
- Arene c48-c54 (65 in tutto): forno, studio, sagrato, buco in piazza, ufficio, prato, sala delle mappe. Script `arte/arene-nuove.py` e `arte/innesta-cielo.py`. In `luoghi.js` la tabella `CASA` lega un'arena al personaggio quando la posizione non coincide; in `motore.js` `accanto()` manda da c52 a c53 e viceversa (stesso edificio, dentro e fuori). Un'arena nuova va anche nel controllo "Scena non disponibile" di `motore.js`, in `LOTTA`, `vita.js`, `cielo.js`, `fondali.js`, `regia.js`.
- Solo con un codice (`codice` in `cast.js`, `NFCUnlocks.codeOnly`): Marco Saeame (`nfc54`), Simon Limon (`nfc55`), Gio Prosiuto (`nfc56`), Gil Stecchetto (`nfc57`), Rosanna Fonghi (`nfc58`). Niente torneo ne' diploma, non contano per il premio finale. Pose in `arte/nuovi/altri.py`, oggetti in `altri_oggetti.py`. Simon: busto di un disegno sulle gambe dell'altro; dai vestiti sono tolti i disegni di terzi; le rughe di Rosanna nella guardia sono dipinte dallo script.
- Super segreti (due lucchetti): si vincono anche battendo in 1 contro 1 chi li sta usando (`Progress.duels`, dal campo `chi` del messaggio `fine`).
- Gio ha due pose: `posa.png` (guardia) e `colpo.png` (braccio teso, voce `nfc56b` in `avambracci`); il prosciutto del colpo e' l'oggetto `clava`. Prima del via Gil palleggia e tira in cielo (`pallonata` in `cast.js`, contatto a `attesa` 45, suono in `segui`): solo disegno.
- `VISI` in `cast.js`: riquadro del viso accanto alla barra della vita, senza schiacciarlo.
- `prove/mosse.mjs cosa id`: foto delle mosse di un personaggio in partita vera.
- Disegni nuovi di Giulio, Liming, Giorgio e Ale: `arte/nuovi/quattro.py`, sull'impronta dei vecchi. Il fumo della teiera non sta nella posa: lo disegna il gioco. Le calze di Liming ora sono nel disegno, `costume.js` non c'e' piu'. `coperto` = tinta dell'oggetto sotto alla mano, `altro` = avambraccio dietro che si stira per conto suo.
- `arte/aloni.py`: ha tolto l'alone chiaro e chiuso i buchi nei ritratti vecchi (13-36, 39, 41, 43-45). Gia' applicato: rifarlo solo partendo dai ritratti di prima (commit 0c6ae9b).
- Calcio di chi ha la gamba davanti molto piegata (Giulio, Ludovic, Gian, Laura, Diego, Marco): `snodi` + `gambaSnodata` in `cast.js`, anca, ginocchio e caviglia in pixel della posa. A fasce orizzontali il ginocchio si piegava al contrario. Per un disegno nuovo cosi' basta una riga in `snodi`.
- Checco Peà (`nfc59`) e Fede Babbamia (`nfc60`): solo con codice come i cinque prima, casa sul palco di Giulio. Disegni in `arte/nuovi/quattro.py`. Controtempo = `N.controtempo` in `stili.js` (mentre carica para ogni colpo tranne la super e risponde subito); scosse di Fede = `terra` nei tempi della mossa (altezza sotto la quale la scossa prende), lastre disegnate in `stili.js`. Prova: `prove/band.cjs`. 
- `scheda()` in `spettacolo.js`: un id senza scheda non ferma piu' il gioco, usa quella di nfc3 e lo scrive nel registro (visto una volta sul Mac Intel di prova, mai riprodotto).
- Ale Battipentoe (`nfc61`), Combo (`nfc62`), Andrea Tastierón (`nfc63`): solo con codice, come Checco e Fede; lo stesso codice apre anche Giulio. Piatto = stesso giro del pedale di Giulio (`N.flight`, `p.pedal`). Combo: `eco` nei tempi = il colpo si ripete da solo dopo N passi (`p.fermo`), `copia` = fantasma che rifa' due volte l'ultima mossa (`g.copia`, `g.prima`, in `motore.js`), `crescendo` = ondate sempre piu' forti (`p.forza`). Andrea: `scivola` = velocita' della corsa; tastiera gigante in `N.pavimento` (`stili.js`), disegnata sotto ai lottatori. Prova `band.cjs`.
- `stecca` in `avambracci`: pezzo rigido a parte (bacchetta dietro di Ale, synth di Andrea); con la coscia ridisegnata sotto al synth per il calcio.
- La band sta anche tra il pubblico (`BAND` in `vita.js`); sul palco sul Sile due posti sono sempre suoi. In battaglia ha tre brani suoi a turno (`delleBand` in `suono.js`: Temporae, Maree, Tramontana), in qualunque arena, e una festa sua quando vince (Arcobaen).
- Arene c55-c60 (71 in tutto): Buranelli e San Tomaso al tramonto, riviera, outlet, Duomo, piazzale. Case dei cinque in `CASA`.
- Musica della scelta: cinque brani a turno (`delMenu`), uno nuovo ogni volta e a fine giro. Brani in `arte/musica/pezzi4.py`, controlli `esame4.py`.
- Musica in due: i ping portano l'ora dei due Mac (`sentiOra` in `hyper-host.html`), il giocatore 1 dice brano e inizio (`detta`/`segueAltro` in `suono.js`), ognuno corregge la velocita' fino al 5% o salta se e' fuori di piu' di 0,2 s. Niente accelerata a fine round quando si gioca in due. Prova `musica-insieme.mjs`.
- Un errore nel disegno non ferma piu' il gioco (`guasto` in `hyper-host.html`). Elenco dei balli in `duello.js` (`stili`): una voce per nutria. Prova `fine-round.mjs`: ogni nutria vince round e incontro mentre si pigiano le speciali.
- Feste per chi vince: otto a turno piu' quella della band (`festa` in `suono.js`; brani in `arte/musica/pezzi5.py`, i due post rock in `pezzi6.py`).
- Sigla nel pozzo (`demo/Sile.mp4`, 702 fotogrammi, 29,25 s): prato, volo sul buco, scavo dietro a Nane, caverna, poi un volo unico a spirale tra quattro nicchie (Nane, Jack, Gran Nutria, Giulio contro il plotter) fino al titolo in fondo. Script in `arte/sigla/giu`: `cammino.js` camera del prato, `prato.js` + `gira-volo.cjs` volo in canvas sui fili d'erba di `scena.js`, `tunnel.c` scavo, `pozzo.c` caverna e giri (raymarching, `gcc -O3 -march=native -ffast-math -lm -lpthread`; `caverna.c` e' la prima versione, serve da base), `materiali.mjs`, `prese.mjs`, `titolo.mjs` lotte e sagome prese dal gioco, `audio.py` + `audio2.py` suono (`gioco.js` = suoni di `suono.js` fuori tempo reale), `monta.py` + `monta2.py` montaggio. Battito 0,4545 s: arrivi a 12,683 / 16,320 / 19,956 / 23,592. Il limite di sicurezza in `hyper-host.html` resta 40 s. `copertina.jpg` = ultimo fotogramma
- Nane: il gomito del braccio dietro si piegava all'insu' (`giunto` in `personaggi.js`); ora sta in basso come nel disegno. Bepi resta com'era
- Arene c61-c92 (103 in tutto): Villa Margherita, Piazza Borsa, Piazza Rinaldi, Giardinetti Sant'Andrea, Piazza San Vito, Via Roma, Stazione di Treviso, Le mura, Pescheria, Zen garden (notte: le stelle le mette `masc.py`), Piazza Pola (petali rosa in `fondali.js`), Piazza delle Istituzioni, Porta Santi Quaranta, Piazza Università, Loggia dei Cavalieri, Buranelli (di giorno), Villaggio Gescal, Piazza Santa Maria Maggiore (la campana dondola), Piazza San Leonardo, Ospedale Ca' Foncello, Via Ronchese, Chiostro San Francesco, Via Pisa, Piazza Martiri di Belfiore, Stazione corriere, Piazza Santa Maria dei Battuti, Castello Romano, Il Gazzettino, Piazza Vittoria, Osteria Tocai, Torrefazione, Sala Valvole. c58 si chiama Parma Retail, c60 Centro Canova. Per aggiungerne: `arene-nuove.py`, `masc.py`, `fronde.py`, `innesta-cielo.py`, poi `luoghi.js` (righe, `CASA`, ciclo), `motore.js` (ciclo di `accanto` e controllo della scena), `fondali.js`, `regia.js`, `vita.js`, `suono.js`
- Scelta dell'arena contro il computer (fase 4 in `hyper-scelta.js`, dopo il livello): si sfogliano tutte, la casella 0 e' il dado. `S.ar` = casella, `S.ak` = confermata. Chi sceglie vede solo gli ultimi scatti della ruota (`S.att` parte da 46), col dado la ruota gira intera. In sfida tra due la fase non c'e': decide sempre la ruota. Coordinate da toccare in `HyperScelta.arena`; prove in `mouse.mjs`
- Grana da fotografia: le arene c58, c60-c84 sono ripassate con `arte/pennello/pennello.py` (pennellate piatte e contorni scuri). Si parte sempre dagli originali tagliati, mai due volte sulla stessa. Le immagini gia' dipinte (c85-c90) non ne hanno bisogno.
- c86: tolte le due panche in primo piano (finivano sotto i piedi dei lottatori). c87: parapetto alzato e pavimento allungato per lo stesso motivo. c88: l'insegna del giornale e' storpiata (niente marchi veri nel repo pubblico).
- Sfida tra colleghi (invito, apertura, rifiuto): `hyper-pixel.js` ha le 67 nutrie a pixel ricavate dalle figure vere (`arte/pixel/pose.mjs` poi `pixel.py`; da rifare se si aggiunge o ridisegna un personaggio). Nell'invito si vede quella di chi sfida (`pers`) e la propria (`mio`), nel rifiuto quella di chi rifiuta. Sulle moto due nutrie di spalle. Prove: `sfida-foto.mjs` (orologio finto), `sfida-due.mjs` (due pagine collegate dall'apertura alla lotta).
- `sincronia.mjs` legge il gioco vero (prima una copia in /tmp/pg) e gira su tutte le nutrie e tutte le arene.
- Apertura della sfida, tre inquadrature (di fronte, dall alto, da dietro): le nutrie in moto vengono da tre immagini di Giulio (`arte/sfida/moto.py` e `basse.py` -> `demo/moto*.jpg` e le sagome `*-m.png`); `disegnaMoto` in `hyper-intro.js` le muove su una griglia con la stessa prospettiva. Se i file mancano resta il disegno a linee.
- Revisione arene c55-c90: uccelli solo dove c'e' cielo, tolto l'ondeggiare a pezzi di edificio (`arte/fronde-tolte.py`), pavimento e pubblico di c72-c74 e c86.
- Rifiuto della sfida: figure di Giulio (`arte/sfida/rifiuto.py` -> `demo/rifiuto*.jpg/png`), scena `scenaDisegnata` in `hyper-rifiuto.html` (13 secondi; se i file mancano resta la mucca a quadretti). Le nutrie a pixel stanno nell'invito e nel rifiuto, non su COMBATTETE.
- Vortice in lontananza nell'inquadratura bassa: `portale` ridisegna il vortice vero dentro all'anello, che cresce fino a coincidere con lo schermo.
- Revisione personaggi 50-63: attacco della coscia ridisegnato nei calci (`gambaSnodata`; non dove lo strumento copre l'anca), salto senza stinchi a fisarmonica, gamba di Simon con la sua riga in `snodi`, orlo di Rosanna, manica di Gil, stoffa vera sotto agli strumenti della band. Restano: spigolo della coscia nel calcio basso di Giulio, Fede e Combo; bordo doppio del synth di Andrea da accucciato; pantaloncini e orli a gradini nel calcio di Tania e Rosanna.
- Magnificator S (`nfc64`, 64esimo; disegni di Giulio): si vince rifacendo la sfida di Plotterone quando Plotterone c'e' gia' (`capo()` in `hyper-host.html`; `bonus` in `cast.js`; `NFCUnlocks.magnificator`, campo facoltativo `Progress.magnificator`). Finche' non e' battuto la scelta mostra ancora Plotterone: e' la sorpresa. Non conta per il premio finale (chi lo aveva gia' lo perderebbe), niente torneo ne' diploma.
- `hyper-macchina.js` (da `arte/macchina.src.js` + `arte/nuovi/trasforma.py`): stessa forma di `hyper-sfascia.js`; una macchina del caffe' da sfasciare che alle prime botte (o dopo 7 secondi) si trasforma, 24 fotogrammi. Prova: `prove/macchina.mjs [cartella foto]`.
- Pose in `arte/nuovi/magnificator.py` (coda arricciata e manico della tazza innestati dal ritratto; `colpo.png` = pugno disteso, anche per vapore e super). `snodi` ha due campi in piu': [7] strumento davanti all'anca, [8] coscia piu' sottile del polpaccio. Super: scena `F.ristreto`; tazzina `N.tazza` in `oggetti.js`, disegnata, non un'immagine. Casa: Torrefazione (`c91`).
- Amplificator (`nfc65`, 65esimo): lo trova chi rifa' la sfida di Plotterone con uno della band (`capo()` in `hyper-host.html`). Pose in `arte/nuovi/amplificator.py`: il pugno disteso e' l'avambraccio della guardia girato; nei disegni c'era una marca vera di amplificatori, `targa()` la sostituisce con SILE CITY dappertutto (anche nei fotogrammi, a specchio perche' li' la figura e' girata, e nell'arena). Super: scena `F.ondese`. Casa: Sala Valvole (`c92`, 103 arene in tutto).
- Arene premio (`N.arenePremio` in `luoghi.js`): c91 e c92 non sono nella griglia della scelta (`HyperScelta.quante`), non ci si arriva sfondando il muro (`accanto()`), e il dado le pesca solo se uno dei due giocatori ha gia' il loro personaggio. Un'arena nuova normale va messa prima di queste due nel conto di `accanto()`.
- Chi batte in 1 contro 1 una nutria che non ha, se la prende: vale per tutte (`Progress.duels`), comprese quelle col codice, i super segreti e i cyborg.
- Brani `Inceppato` (Plotterone, brostep), `CafeCorreto` (Magnificator S), `Ondese` (Amplificator): `arte/musica/pezzi7.py`, scelti da `CAPI` in `suono.js` prima della band e dell'arena.
- `nfc51` ora si chiama Gian Fringueo.
- Gino Peafighe (`nfc66`): libero da subito; nella griglia sta con quelle di tutti, subito prima di Plotterone (`hyper-scelta.js` mette prima le libere). Casa: Sagra del panino (`N.casa` in `luoghi.js`: chi arriva dopo la fine delle righe prende un'arena che c'e' gia'). Pose in `arte/nuovi/gino.py`: guardia e pugno (`colpo.png`) escono dallo stesso affondo, la rosa del pugno e' l'oggetto `fiore` e gira sul polso (`clava`, `cosa`, `giri` in `avambracci`). In `battute.js` parla sempre per primo: le frasi spinte (`SPINTE`) solo con le nutrie inventate, ai colleghi solo la frase d'ingresso, ai piccoli (`PICCOLI`) niente corteggiamenti.
- Pie' (`nfc67`): `nascosto`. Finche' non lo si ha non sta nella griglia, negli aiuti, nella collezione ne' nel conto; lo aprono il suo codice e quello di tutte. Quando uno dei due giocatori ce l'ha la griglia passa da 11 a 12 colonne (`ORA` in `hyper-scelta.js`). In 1 contro 1 si vince come gli altri. Seconda posa col pallone: spostata di 37 unita' perche' le scarpe restino ferme.
- Calcio in due pezzi (`gambaInDue`, ultimi tre campi di `snodi`): coscia e stinco ritagliati col loro contorno, per pantaloni a zampa e braghe corte. Calci in fila: `passo` nella mossa (Liscio Letale).
- Peso: `arte/alleggerisci.py` riduce le figure a 256 colori scelti pesando le zone piccole di colore raro (occhi, gioielli) e lascia intere quelle dove la tinta cambierebbe a vista. Da rilanciare quando si aggiunge un personaggio. Musiche a 96 kbps ricodificate dagli originali, sigla a crf 31.
- Dio Nutria, boss finale (`dio.js`; disegni e video di Giulio, `arte/nuovi/dio.py` -> `Resources/nfc/dio/`: colori in .jpg, trasparenza in .png a parte). Compare a chi vince il torneo senza mai usare "continua?" (`T.dio` in `hyper-torneo.js`); perso contro di lui si puo' riprovare subito. Modo `dio` del motore: un round, 200 secondi, 3000 di vita, tre forme (`nfc68` argento, `nfc69` oro da 1800, `nfc70` titano da 1200), mai due cambi insieme. Stato in `s.dio`, solo interi: `f` forma, `car` colpo annunciato, `tras` cambio in corso (il motore sta fermo: `tieni`), `fulmini`, `voce`. Non si lancia e non molla mentre attacca; da fermo si puo' incalzare per cinque colpi (`incassa`). `forza` e `PELLE` sono le manopole della difficolta': `prove/dio.cjs 60` dice quante volte lo batte un giocatore finto.
- Ogni vittoria sblocca una forma (`Progress.god`, `NFCUnlocks.gods`, tutte `hidden`); la quarta e' il vestito bianco del titano (`nfc71`, `costume` in `dio.js`): non ha casella, nella scelta si conferma il titano col CALCIO (`S.ok` = 2). In 1 contro 1 non si vincono. Il codice di tutte le apre.
- Figure intere senza pezzi snodati (`posa`): respiro, affondo, e strati di luce con le maschere `-acqua` (scorre), `-luce` (riflesso che passa), `-brace` (crepe). Chi e' grosso tiene l'altro piu' lontano: `N.dio.scarto` entra in distanza minima, portate, prese e CPU; fra due nutrie normali vale 0.
- Arena premio c93 (Tempio Sommerso): `notte.jpg` con l'eclissi quando c'e' un titano, cascate e luccichii in `N.fondale` di `dio.js`. Brano `AquaEterna`: `arte/musica/pezzi8.py`. Il cronista usa il nome intero e nell'incontro col boss tace.
- Ingresso di Dio Nutria (`ingresso`, tempi in `TI`, 540 passi): getto d'acqua dove combattera', risveglio (`f1`), aura a fiamme e ascensione (`f2`), scoppio, atterraggio gia' in guardia. Barre nascoste (`cinema`), inquadratura propria (`camera`). I fogli `e1`-`e6` in `dio/` hanno 48 fotogrammi per sequenza: i 24 di Giulio ingranditi e uno di mezzo calcolato col flusso ottico (`arte/nuovi/dio-fogli.py`). `aura()`: lingue disegnate in piccolo e ingrandite; fissa per la forma d'oro, per le altre quando caricano.
- Pie' e' alto come Gil (72 in `duello.js`, stessa altezza sullo schermo) e prima del via palleggia e scaglia via la palla da basket (`canestrata` in `cast.js`).

## Dei e Bestiario (27-28 dicembre 2026)
- Dei e Bestiario, su due pagine nuove della scelta. Tutto sta in `nuovi.js` (motore delle marionette, mosse, super, oggetti) e `nuovi-dati.js` (generato). Disegni di Giulio: gli originali restano fuori dal repo.
- Catena: `arte/aggiungi.py` (ritaglio, snodi, pezzi di braccio e gamba) -> `arte/dati.json`; `arte/elenco.txt` (una riga per personaggio: nome, colori, mosse, frasi) -> `arte/nuovi-dati.py`; `arte/braccia.py` ridisegna braccia e gambe dei colpi. L'equilibrio e' la stringa `TARA`, un numero per riga dell'elenco (108 = normale).
- Immagini: colori in .jpg, trasparenza in .png. `-l` di profilo, `-f` di fronte, `-b` braccio, `-k` gamba, `-m` da steso, `-c` ritaglio in piu' (il mastino della Caccia Eterna).
- Le super grandi si disegnano in `N.davanti`, chiamata da `regia.js` dopo i due lottatori: prima stavano sul loro foglio, prendevano il lampo di chi e' colpito e venivano tagliate ai lati.
- Dio Falso (`FA`): al fotogramma 20 della super prende `id` e mosse dell'altro, gli tira subito la sua stessa super e resta travestito `FINGE` fotogrammi (`g.finge`, nello stato). `N.doppione(s, n)` dice chi dei due va tinto; a round finito lo smaschera `smaschera()` in `motore.js`. Contro il boss e contro un altro Falso la super e' una botta normale. Prova: `prove/falso.cjs`.
- Memoria: `FOGLI` e `POSE` sono i tetti (telefoni piu' bassi), `N.sgombera(ids)` lascia andare quello che non serve all'inizio dell'incontro, `libera()` in `hyper-scelta.js` svuota la scelta.
- In `Sources/NFC.swift` la lista `fresh` copre gli id da 72 a 260: oltre va alzata.

## Vita doppia e peso (28 dicembre 2026, notte)
- Vita: la barra resta a 1000 per tutti, cambia quanto pesa una botta. `scorza` (in `taratura.js` e in `nuovi.js`): 200 = il doppio di prima, da 180 (piccoli e svelti) a 232 (grossi). Tutti i danni passano da `N.botta`, le cure da `N.cura`. Chi ha piu' scorza picchia in proporzione piu' piano, cosi' l'equilibrio non si sposta. Il boss Dio Nutria ha i conti suoi, come prima. Nei due bonus (`hyper-sfascia.js`, `hyper-macchina.js`) il danno si conta doppio per lasciarli com'erano.
- Misure: `prove/durata.cjs` (durata dei round e speciali a testa), `prove/ritara.cjs parte parti` (cerca il numero di `TARA` di ogni nuovo: fra 45 e 56 per cento contro 14 nutrie di riferimento). Round medio da 14 a 33 secondi, speciali e super a testa da 0,8 a 2.
- Memoria: del boss restano aperti due fogli su sei (`apriFoglio`, `richiudi`, `lascia` in `dio.js`); una copia sola dell'arena (`fondali.js`); il foglio della macchina sta in `macchina-nfc64.js` e `macchina-nfc65.js`, chiesti solo dal bonus. Se si rigenera `hyper-macchina.js` con `arte/nuovi/trasforma.py`, poi va rilanciato `arte/macchina-a-parte.py Resources/nfc`.
- Peso: `arte/leggeri.py Resources/nfc --scrivi` ricomprime senza perdita, dopo ogni aggiunta. Non tocca i JPG di boss e arene: il formato progressivo chiede piu' memoria mentre si apre.

## 72 per pagina (29 dicembre 2026, notte)
- Tre griglie da 72 caselle (12 x 6). Nutrie: cinque arrivate con la catena di `aggiungi.py` ma di tutti da subito (`LIBERI` in `nuovi.js`, tolte da `fresh` in `Sources/NFC.swift`): Tomy Immusonà 211, Gino Scartosso 212, El Bocia 218, Toni Cicchetto 219, Ciccio Merda 221. Dei: Pestifero 213, Can del Porco 214, Bel 215, Porco del Can 216, Can del Porco Can 217, Impantanà 220.
- Dio Nutria e le sue evoluzioni (68-71) stanno nella pagina dei Dei, ma solo quando quella pagina c'e' (`ciSono` in `hyper-scelta.js`): chi batte il boss senza avere i Dei le trova ancora fra le nutrie.
- Chi tiene una bestia al guinzaglio: `cane=dict(k, anello, d, t)` in `aggiungi.py` stacca il terzo disegno del foglio in `-c`, e `cane()` lo muove da solo. Tutti i colpi li da' la bestia. `via` toglie la catena disegnata, che nel gioco si ridisegna.
- Super nuove: `N1`-`N5`, `N7`-`N9`, `NA` in `MOSSE`, disegnate in `N.davanti` (muso, fritura, peste, sbrana, speci, ponteggio, ombre, paltan, poso). Dio Bel: speciale 2 `X` con lo specchio, rimanda indietro i tiri.
- Dopo `nuovi-dati.py` va SEMPRE rilanciato `braccia.py`: riscrive in coda le tabelle di braccia e gambe. `SOLO=nfc221 python3 aggiungi.py ...` rifa' i disegni di uno solo.
- Filmato di apertura: Nane entrava nella nicchia attraverso la roccia. Nuovo percorso in `sigla/giu/pozzo.c` (passa davanti alla terrazza ed entra dall'apertura) e in `materiali.mjs` resta nascosto nel quadro finche' non atterra. Rifatti i fotogrammi 184-216.
- Guinzaglio (29 dicembre, mattina): `guinzaglio()` in `nuovi.js` fa correre avanti la bestia quando si avanza (catena tesa), la richiama quando si arretra, da ferma la fa andare e venire. E' solo disegno: la posizione sta in `gioco`, fuori dallo stato, e la portata dei colpi non cambia.

## Voci dei nomi

`Resources/nfc/voci.js` ha il nome di ogni personaggio detto a voce; lo suona `NFCSuono.nome(id)` quando si conferma la scelta. Lo scrive `tools/nfc/voci.py elenco.json presa.mp3`: una registrazione con piu' nomi separati da pause. Si puo' rifare anche un nome solo: gli altri restano. Un personaggio senza voce resta muto. Nella versione da solo per bambini `solo/bimbi.py` toglie le voci di chi ha cambiato nome.

Il titolo «Nutria Fight Club» e' detto dentro all'audio di `demo/Sile.mp4` (NUTRIA a 24,0 s, FIGHT CLUB a 25,6 s: `arte/sigla/voce-titolo.py` tiene ferma la prima parola finche' la voce arriva alla seconda, e sposta anche il colpo): se si rifa' la sigla va rimesso.

## Arene segrete

`N.areneSegrete` in `luoghi.js` (arena -> personaggio): compaiono in fondo alla griglia solo quando uno dei due che combattono e' il loro personaggio; col dado e con la ruota escono una volta su tre. Stanno anche in `N.arenePremio` e in `NFCUnlocks.prizeScenes`, cosi' tornei, inviti e sfondamenti le saltano. Prima: c94 Santa Cristina, di Bistecca (nfc36).

## Sul telefono, dentro Hyper+ Connect

`python3 tools/nfc/telefono/prepara.py` scrive `connect/hub/nfc` (fuori da git): il gioco com'e' in `Resources/nfc`, piu' la pagina coi comandi a schermo (`telefono/`) e la preparazione della partita di `solo/solo.js`. Il Hub la serve su `/nfc/`. Si gioca solo contro il computer; gli sblocchi stanno nel telefono. Se cambia il gioco: rifare la cartella e l'immagine del Hub.

## Muri a catena, porco e fumetti (30 dicembre 2026, sera)
- Si sfonda quante volte si vuole: `s.sfondi` conta i muri, `s.tregua` e' il passo prima del quale il muro tiene (quattro secondi dopo l'arrivo). `s.sfondato = 1` ormai vuol dire solo "qui non si sfonda" (livelli bonus). Arene a passi di 41 su cento, mai la stessa. Premio: tre tacche al primo muro, poi una. In `sfonda.js` le scritte col conto (`CONTI`); in memoria restano l'arena di adesso e quella di prima (`N.liberaArene(id, prima)`).
- Nonna: `k` = 0 salame, 1 savata, 2 porco. Il porco e' il ritaglio `nfc216-c`, corre per tutto il campo, prende ognuno una volta sola (`c` = chi ha gia' preso), si para e si salta, non manda al tappeto. Suono `porco`. Nella versione per bambini diventa "porselo".
- `fondali.js`, `arrivata`: un'arena si copia solo a caricamento finito (`complete`), altrimenti ogni tanto restava nera per tutto l'incontro.
- Fumetti: il colore di chi parla e' un filo attorno, non piu' una sagoma spostata (sembrava un secondo fumetto).

## La Furia degli Dei, Ostaria/Dotrina, voci delle super (1 gennaio 2027)
- **furia.js + furia-dati.js + furia/**: sei Dei (nfc222-227) a pose intere, quarta pagina della scelta (`nuovo: 3`) e torneo `furia` (sei incontri, sempre nello stesso ordine). Ogni forma mutata ha un id suo (`nfc222b`, `nfc227b`...`nfc227g`), non enumerabile: esiste in `N.dati`/`N.tempi` ma nessun elenco la vede.
- **Mutazione**: `N.muta(s)`, chiamata da motore.js in testa al passo, ferma tutto per 104 passi (84 per Dio de Dio) e cambia `g.id`; `s.muta = {i, t, da, a}`. Al round nuovo la forma torna quella scelta (nuovoRound riparte da `s.scelte`). Le soglie stanno in `DOPO`.
- **Disegni**: `tools/nfc/arte/furia.py <cartella fonti>` ritaglia i fogli, porta le pose alla stessa scala e scrive tutto; `... visi` rifa' i ritratti. L'altezza nel gioco e' `alto` in `FORME`. Le fonti non stanno nel repo.
- **Bilanciamento**: `prove/bil-furia.cjs 5` dice il danno che serve (ultimo numero di ogni riga di `S`), bersaglio 46-57%.
- **Sblocchi**: pagina e torneo per chi ha battuto Dio Nutria; ognuno si usa dopo averlo battuto nel suo torneo, o col codice di tutto.
- **Voci**: `voci-super.js` (4 MB, caricato al primo incontro) ha la super di ciascuno e l'arbitro; `hyper-voci.js` guarda lo stato e parla. La voce tace se la scritta a schermo non e' quella registrata. Si rifa' con `tools/nfc/voci_furia.py <registrazioni>`.
- **Ostaria / Dotrina**: stesso gioco, nomi e frasi diversi. `tools/nfc/solo/bimbi.py` applica `bimbi.txt` e scrive `Resources/nfc/bimbi/`: **va rilanciato dopo ogni modifica a un file del gioco** (`prove/furia.cjs` se ne accorge). La pagina carica gli uni o gli altri (`NFC_FILE`), cambiando modo si ricarica. Lo ricorda l'app (`hp.nfc.dotrina`, `p.dotrina` nell'installabile). In rete ognuno vede i nomi del suo modo: cambiano solo i testi.
- **Installabile da solo**: uno per tutti, nomi originali e tasto Ostaria/Dotrina; firma Hyper Studios (`solo/copertina.jpg`, `solo/Sile.mp4`, fatti con `arte/sigla/hyper-studios.py`). Chi aveva quello per bambini resta in Dotrina.
- **Voci di Dotrina** (1 gennaio, sera): voce tutta sua in `voci-bimbi.js` e `voci-super-bimbi.js`, scritte da `tools/nfc/voci_bimbi.py <registrazioni>`; la pagina le carica al posto di `voci.js` e `voci-super.js`, che dicono i nomi veri. Il nome tace se a schermo ce n'e' un altro (`NFC_VOCI_DI`). `prove/furia.cjs` controlla che ogni voce dica quello che si legge.
- **Arbitro completo**: 57 frasi, chiavi in `ARBITRO` (`voci_bimbi.py`), momenti in `hyper-voci.js`. In Ostaria ne sono registrate sei, le altre tacciono finche' non entrano in `voci-super.js` con le stesse chiavi. Ancora senza un posto: `sfidante`, `steghe`, `rifiutata` (stanno nelle finestre di sfida di Hyper+).

## El Brolo (2 gennaio 2027)
- Quinta pagina della scelta (`nuovo: 4`, `N.furia.BROLO` = nfc228 Cavaliere, nfc229 Drago; stessi disegni e regole di furia.js, ma non sono Dei e non stanno in `N.furia.ID`). Nessuna voce nel menu.
- La pagina c'e' solo per chi ha tutti e sei gli Dei della Furia. Dentro si vede il Cavaliere chiuso: si sceglie come avversario contro il computer (hyper-host lo aggiunge a `elenco2`), e vinto l'incontro `prendi(BROLO)` li apre tutti e due.
- Sette forme: Cavaliere, Drago rosso, Ossidiana, Divoratore, Idra, Revenant, Abisso (`kb kd k3..k7`, fogli in `fonti/draghi`, nati da `arte/furia.py`). Due catene con gli stessi disegni: nfc228b...g dentro al Cavaliere del computer, nfc229...f per il Drago vinto, che muta cinque volte in mano a chi lo usa (danno 88 invece di 100: cosi' vince come gli altri).
- Il Cavaliere muta solo se lo guida il computer: `brolo: true` nelle regole, `s.brolo` nello stato. In mano a chi gioca, e in rete, non muta. Il codice di tutto apre anche loro.
- Sul palco della vittoria `figura` riceve `g.palco` (fotogrammi dall'inizio del ballo): chi ha la posa `v` la usa, Dio Scampa' mutato fa inchino, trionfo, evocazione e sole nero.
- Chi parla: Gianluigi i nomi (e tutto, in Dotrina), Nonno Ben arbitro, super e speciali. `voci_ben.py` (dopo voci_furia e voci_bimbi) taglia la presa unica da 625 frasi e quella di Gianluigi sul Brolo; il taglio e' stato ricontrollato tutto con un riconoscitore in locale. Le speciali stanno in `voci-mosse.js` (testo a schermo -> mp3, solo Ostaria).
- Una voce per volta: le speciali si sentono la prima volta di ogni round e poi una su tre, e solo se non sta parlando nessuno (`NFCSuono.parlando`).
- Musica: `SACRE` non aveva brani per la pagina 3, quindi negli incontri della Furia il regista del suono andava in errore a ogni passo (anche nella 3.1.371). Ora 3 e 4 hanno i loro.
- Installabile: `senza-ufficio.py` deve cambiare anche "Prato dietro l'ufficio" in furia.js.
- Cronista a voce: le 312 frasi senza nomi stanno in `scorta/voci/cronista.txt` (come si leggono a schermo) e `cronista-letto.txt` (stesso ordine, scritte per la pronuncia: xe -> zé, articoli con la elle, accenti tonici). Voce: Davide.
- Cronista montato: `voci_cronista.py` scrive `voci-cronista.js` (312 frasi, anche in Dotrina dove la frase non cambia). Presa buona 8694c2ed; le ultime tre vengono dalla prima. I tagli nascono dal confronto col riconoscitore (`cronista-tagli.json`), perche' Davide fa pause uguali dentro e fra le frasi. Parla solo quando tacciono tutti.
- La nonna (voce Tosca): chiavi `nonna0` salame, `nonna1` ciabatta, `nonna2` porco in voci-super.js; in Dotrina solo le prime due.
- **Pagina di prova nel browser** (artefatto di Giulio, privato): `telefono/artefatto.py <radice dell'installabile> <destinazione>` parte da `prepara.py` e mette le immagini in pacchetti `aN.js` (partenza) e `pN.js` (quando servono). Limiti: 256 MB a versione, 64 a invio; i file vecchi vanno tolti nello stesso invio. Tutto aperto tranne el Brolo. `prepara.py` ora scrive anche `modo.js` (Ostaria/Dotrina): senza, la pagina del telefono non partiva piu'.
- **Schermo nero nel colpo di grazia (risolto, gennaio 2027)**: con gli ultimi Dei, il Cavaliere e il Drago (idx da 300) `N.casa(i)` tornava vuoto, perche' la ricerca andava per posizione e non per `idx`; la scritta col nome della mossa in `duello.js` dava errore a ogni fotogramma. Con la scheda video attiva si vedeva l'ultimo fotogramma fermo, con gli effetti ridotti tutto nero. Ora `N.casa` risponde per tutti, la scritta ha un ripiego, e `saltato()` tiene il disegno fin dove e' arrivato e rifa' la tela al massimo una volta a fotogramma. Prova: `prove/grazia.mjs 0/4` … `3/4` (tutti i 249, dai due lati).
