# Revisione 3 su v1.0.87: stato per punto

Ramo `verifica-1.0.87`, base `9bb5f6d`. Compilazione: una sola build su GitHub Actions (macOS-15, `./build.sh`,
x86_64 macOS 10.14 + arm64 macOS 11), senza pubblicazione: il workflow pubblica solo da `main`.

Prove fatte qui (Linux, senza Mac):
- analisi sintattica di tutti i `.swift` (tree-sitter-swift): nessun errore;
- Cantiere: `node tools/cantiere/build.js` e `node --check` sul JavaScript ES5 incorporato: ok, nessuna sintassi ES6;
- `Sources/AdminKey.swift`: sha256 invariato (`b038e725307b4711…`); `tools/presenze/genkey.py` non eseguito né modificato;
- nessuna password nel codice, nei test o nelle note (ricerca testuale).

Niente è stato eseguito su un Mac: ogni correzione è "da provare su Mac" finché non si fanno le prove qui sotto.
Le prove si fanno con un **utente macOS di prova** (profilo isolato, `~/Library/Application Support/Hyperplus`
vuota), dati sintetici, un calendario creato apposta, mai con i dati dello studio.

Stati: corretto e testato · corretto da provare su Mac · già risolto · non riprodotto · requisito da confermare · ancora aperto

| ID | Stato | Cosa è cambiato | Prova da fare su Mac |
|----|-------|-----------------|----------------------|
| 01 | corretto da provare su Mac | Reset: nel Cestino solo file ricevuti riconosciuti (dentro la cartella, file regolare, stessa dimensione, data d'arrivo), uno per uno; mai la cartella | Cartella ricevuti con 3 file ricevuti + 2 file messi a mano + 1 ricevuto poi modificato: devono andare nel Cestino solo i 2 intatti |
| 21 | corretto da provare su Mac | Reset in due fasi: copia verificata (rilettura byte per byte) dei dati da tenere in `Hyperplus-reset`, poi pulizia; ripresa se interrotto; rifiutato con archivio illeggibile | Interrompere l'app (kill) tra le due fasi e riaprire: pratiche presenti, nessun doppione |
| 22 | corretto da provare su Mac | Passaggio a un altro Mac abilitato: conferma `pack` con gli ID salvati su disco; "completato" solo se coprono tutto entro 25 s | Mac B abilitato con cartella non scrivibile: A deve dire "non verificato" |
| 02 | corretto da provare su Mac | `Archivio`: un JSON illeggibile non viene azzerato né sovrascritto; copia in Recupero, ultima copia valida, avviso | Corrompere a mano `votazioni.json` in un profilo di prova: avviso, file intatto, ripristino funzionante |
| 04 | corretto da provare su Mac | Migrazione allegati con registro `migrazione-allegati.json`: file omonimi rinominati, percorsi corretti, ripresa dopo interruzione | Due cartelle con `Pianta.dwg` diversi, kill a metà, riavvio: entrambi presenti, chat punta ai file giusti |
| 03 | corretto da provare su Mac | Bozza (testo, citazione, messaggio grafico) legata a conversazione + thread; invio rifiutato se la conversazione non esiste più | Scrivere in A, passare a B, tornare: bozze separate; eliminare il gruppo con bozza aperta e premere Invio |
| 23 | corretto da provare su Mac | Calendario: "Nessuno" sospende; rimozione solo con conferma; rimozioni solo se il record risulta davvero chiuso/eliminato; blocco delle rimozioni di massa | Calendario di prova, archivio filtrato o illeggibile: nessun evento rimosso |
| 24 | corretto da provare su Mac | Verbale: destinatario scelto esplicitamente, opzione "solo gli argomenti di questa conversazione" | Riunione con argomenti di due chat |
| 25 | corretto da provare su Mac | Versione del file fissata alla presa in carico (dimensione + data): se cambia, l'invio non parte e lo si dice; chiave di ripresa con data al millesimo e numero del file | Inviare A a due Mac (uno spento), sostituire con B, riaccendere: il secondo riceve errore esplicito, mai B. Copia locale per clonazione **non fatta** |
| 26 | corretto da provare su Mac | La coda si salva su disco prima del primo tentativo | Kill durante un invio lungo, riavvio: l'invio riparte |
| 17 | corretto da provare su Mac | Un'operazione su un messaggio in invio va per conto suo; un fallimento non rimette la copia vecchia | Modificare/eliminare durante l'invio con destinatario che cade |
| 27 | corretto da provare su Mac | Messaggi programmati uno alla volta; conversazione sparita → "⏸ Sospeso" con avviso, non rimossi | Programmare 3 messaggi, eliminare il gruppo di uno |
| 28 | corretto da provare su Mac | Versione dell'uscita conservata per gruppo (`leftGroups`); a parità di versione decide membri + nome | Uscita v3 consegnata prima di un testo v2 in coda: il gruppo non ricompare; rinomina in parallelo su due Mac |
| 51 | corretto da provare su Mac | Nuova ricerca Bonjour: conteggi azzerati, callback dei browser vecchi ignorate, chi non ricompare in 10 s va fuori rete | Staccare/riattaccare Ethernet e Wi-Fi con un collega che si spegne nel frattempo |
| 05 | corretto da provare su Mac | Massimo un nuovo tentativo; risposta senza messaggio iniziale: si mostra il testo invece di aprire il thread | Cercare una risposta il cui messaggio iniziale è uscito dalla cronologia |
| 06 | corretto da provare su Mac | Spunta valida solo se la manda l'assegnatario della riga; dopo modifica/unione le spunte restano solo su righe identiche (stessa persona e testo) | Spuntare, poi l'autore riassegna la riga a un altro: la spunta non passa |
| 07 | corretto da provare su Mac | Numero di revisione delle modifiche; la conferma "vista" vale solo per la revisione attuale; si salva l'ID di chi conferma | Due modifiche ravvicinate con conferma della prima che arriva dopo la seconda |
| 08 | corretto da provare su Mac | Incarichi solo tra i partecipanti; due persone con lo stesso nome = nessun assegnatario; menzioni controllate su tutte le occorrenze | Due "Marco" nello studio; "@Marianna e @Maria" |
| 18 | corretto da provare su Mac · requisito da confermare | La lettura si conferma solo per la vista aperta (chat principale o thread). Da confermare: "letto" = conversazione aperta, non messaggio guardato | Thread non aperto: la risposta non risulta letta |
| 53 | corretto da provare su Mac | Registro dei messaggi assorbiti (non ricompaiono); modifiche più vecchie ignorate; unione rifiutata se un assorbito ha risposte. La parte sul controllo di `run[0]` non è fondata: l'elemento rimosso è già verificato | Unione + modifica consegnate in ordine inverso |
| 54 | corretto da provare su Mac | File e cartelle mandati da un thread restano nel thread (anche da Allega e trascinamento) | Allegare una tavola dentro un thread |
| 09 | corretto da provare su Mac | Messaggio grafico e votazioni: estrazione in cartella temporanea, controllo dei file, poi spostamento; una cartella a metà non vale come "già ricevuto" | Zip troncato: avviso, nessun messaggio fantasma; reinvio corretto: arriva |
| 10 | corretto da provare su Mac | Le operazioni arrivate prima di un messaggio speciale si applicano quando arriva | Fissare un messaggio grafico mentre il destinatario lo sta ancora ricevendo |
| 11 | corretto da provare su Mac | Messaggio grafico: testo mandato solo se il pacchetto è pronto, con thread e citazione | Inviare da un thread con zip che fallisce |
| 12 | corretto da provare su Mac | Altezza del pannello grafico limitata dallo spazio della chat | Finestra al minimo |
| 15 | corretto da provare su Mac | Data di fine automatica marcata come tale; si toglie solo se è ancora quella automatica | Togliere l'inizio dopo aver scritto la fine a mano |
| 16 | corretto da provare su Mac | Stessa finestra temporale per ricerca e scrittura; calendario per identificativo | Scadenza a 2 anni |
| 29 | corretto da provare su Mac | Riunione scrive `assegnatoId` + nome; Handoff legge `assegnatoId` (e i record 1.0.87) | Incarico da riunione → Da fare → Lascia le consegne |
| 30 | corretto da provare su Mac | Cambio reparto: al reparto di prima va solo il riferimento (id + reparto nuovo) e la riga sparisce; assegnatario esterno al nuovo reparto rimosso con avviso | A (due reparti), B (primo, spento), C (secondo). Evento già scritto nel calendario di B: resta (limite) |
| 31 | corretto da provare su Mac | `Decisioni.ask` restituisce la decisione creata; il verbale usa quella | Due decisioni nello stesso istante da Mac diversi |
| 32 | corretto da provare su Mac | Parti oscurate nascoste in promemoria, avvisi dei programmati, slide e verbale; allegati oscurati non proiettati | Promemoria su un messaggio con `||parte||` |
| 48 | corretto da provare su Mac | Menu consegne apre la finestra e il record giusti; ora malformata segnalata (vale 18:00) invece di diventare valida; pratiche chiuse escluse | Da fare con ora "18:75" |
| 55 | corretto da provare su Mac | Modifica inviata ai colleghi solo se il salvataggio è riuscito; ritentativi | Disco pieno simulato (cartella non scrivibile) |
| 57 | corretto da provare su Mac (in parte) | Controllo del contenuto ripetuto dopo la scelta dei file; nomi delle cartelle = .zip. Stato di ogni allegato: sotto il file in chat, non nella consegna | Spuntare "Allega", annullare il pannello, consegna vuota |
| 59 | corretto da provare su Mac | Revoca con data e autore propri (`revokedAt`); nel Radar è un evento distinto; le revoche 1.0.87 senza data non compaiono | Annullare oggi una decisione di settimana scorsa |
| 33 | corretto da provare su Mac | Il PDF esportava già i livelli; ora anche PNG/JPEG includono i segni dei livelli Review accesi | Esportare in PNG una revisione con due livelli |
| 34 | corretto da provare su Mac | In Review il campione del contagocce si pubblica come segno del proprio livello | Campione su un Mac, visibile sull'altro |
| 35 | ancora aperto | Non modificato: va prima misurato su Mac (rotazioni 0/90/180/270 con area di ritaglio non centrata) | Vedi prova della revisione; poi si corregge |
| 36 | corretto da provare su Mac | Esito di ogni PDF controllato; cartelle temporanee uniche; nomi ripuliti ("Cantiere A/B"); errori segnalati | Votazione intitolata "A/B" → tavola con Print+ |
| 13 | corretto da provare su Mac | Pinboard: ♥ uniti voto per voto (ultima azione di ciascuno); a parità di revisione decide chi ha modificato; eliminazione definitiva | Due ♥ contemporanei da due Mac |
| 14 | corretto da provare su Mac | Review: cancellazione vince sempre; a parità "risolta" vince; il disegno resta dell'autore | Cancellare e segnare risolta in parallelo |
| 56 | corretto da provare su Mac · requisito da confermare | Conferma con anteprima prima di fissare; avviso per conversazioni private e parti oscurate; niente percorsi locali nella Pinboard. Da confermare se va vietato del tutto dai privati | Fissare da una chat a due |
| 37 | corretto da provare su Mac | Voti/note/chiusure arrivati prima delle immagini conservati e applicati dopo; per votante vale il voto più recente; dopo la chiusura valgono i voti espressi prima | Voto consegnato prima del pacchetto |
| 38 | corretto da provare su Mac | Aventi diritto fissati alla creazione (votazioni nuove) | Aggiungere un membro al gruppo dopo la creazione |
| 39 | corretto da provare su Mac | Nessuna vincitrice con zero voti o pari merito (dichiarato); riquadro = selezione reale più condivisa, non la media | Due voti su A e B |
| 40 | corretto da provare su Mac | "Voto al buio" con spiegazione; "voto anonimo" tolto | — |
| 60 | corretto da provare su Mac | Un solo controllo di completamento (chat, conteggio, rivelazione) | Confronto a più criteri |
| 41 | corretto da provare su Mac | Permessi uniti per intervallo; tolleranza e arrotondamento sul residuo | Inizio 9:00, ingresso 11:00, permessi 9–10 e 9:30–10:30: copertura 90, residuo 30 |
| 42 | corretto da provare su Mac | CSV raggruppato per ID persona; testo che inizia con = + - @ non diventa formula | Due persone omonime |
| 43 | corretto da provare su Mac (in parte) | Reparto e ruolo salvati in ogni nuova timbratura; il ruolo non si riscrive a posteriori; rapporto con il profilo del mese. Le timbrature 1.0.87 non hanno questi dati: usano il profilo attuale (non ricostruibile) | Gennaio da dipendente, febbraio da collaboratore, riesportare gennaio |
| 44 | corretto da provare su Mac | Ordine totale tra decisioni (data, eliminazione, firma) e tra chiusure; firme e chiave invariate | Due decisioni con lo stesso secondo in ordine opposto |
| 45 | corretto da provare su Mac · requisito da confermare | Causali strutturate; giorni con più causali contati in ciascuna e segnalati "da verificare"; giorni generati solo nel mese, senza tetto a 400. Da confermare il trattamento amministrativo delle sovrapposizioni | Ferie + chiusura nello stesso giorno, ordine invertito |
| 46 | corretto da provare su Mac | Confronti sulla pendenza arrotondata a 4 decimali | `/pendenza 0,30 6` → 5% ✓ |
| 47 | corretto da provare su Mac | `/rampa` con seconda voce errata dà errore; misure oltre 100 km rifiutate; `/scala` mostra il denominatore con la precisione usata | `/rampa 0,60 sei` · `/scala 3:100` |
| 49 | corretto da provare su Mac | Cache anteprime: si tolgono le meno usate; la chat resta dove si sta leggendo (in fondo dopo un proprio invio). Prestazioni da misurare | Chat con 300 render, scorrere in alto mentre arrivano messaggi |
| 50 | corretto da provare su Mac | Passaggi saltati riprovati a ogni nuova versione; voce di menu "Riprova i passaggi saltati" | — |
| 52 | corretto da provare su Mac | Chiamata "consegnata" solo se l'invio riesce; volume ripristinato solo se nessuno l'ha cambiato | Cambiare volume entro 8 s |
| 58 | corretto da provare su Mac | Aeroplanino: tappe già ricevute registrate (60 giorni); presa in carico delle consegne segnata una volta | Ritentare un invio dopo il rilancio |
| 19 | corretto da provare su Mac | Un solo rettangolo per disegno e clic di "Gioca"; risorsa rigenerata | Clic in (30, 270): non parte |
| 20 | corretto da provare su Mac | `shotCd` e `ammo` azzerati a ogni nuova partita | F subito dopo un riavvio: matita |

## Compatibilità
- Tutti i campi nuovi sono facoltativi: gli archivi 1.0.87 si leggono senza conversione; un Mac 1.0.87 ignora le chiavi nuove.
- Durante l'aggiornamento graduale: le conferme `pack` (punto 22) e le revisioni `rev` (07) funzionano solo tra Mac aggiornati;
  verso un Mac 1.0.87 il passaggio presenze risulta "non verificato" e le conferme di modifica senza numero valgono solo per la prima modifica.
- Il riferimento di cambio reparto (30) è ignorato dai Mac 1.0.87.

## Come tornare indietro
Non c'è niente su `main`: basta restare su v1.0.87. Per annullare dopo un'eventuale unione: reinstallare v1.0.87;
gli archivi restano leggibili (campi nuovi ignorati). I file in `Hyperplus-Recupero` non vanno cancellati finché le prove non sono chiuse.
