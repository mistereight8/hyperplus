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
- immagini: arene 1760 px, personaggi al doppio (ricostruite in locale con Real-ESRGAN, `tools/nfc/arte/tutto.py`)

## Regole di gioco cambiate
- parata perfetta, colpo d'incontro, super con U, speciale 2 con O, presa con H (o J e K entro 5 fotogrammi)
- presa: aspetta 9 fotogrammi se chiesta presto, fa un passo avanti, un terzo di secondo per liberarsi
- colpi in volo piu' pronti e tesi fino a terra
- pari dopo tre round: SPAREGGIO; ultimi 10 secondi col conto gigante; colpo di grazia
- `s.partita` identifica l'incontro (`s.seme` avanza a ogni scelta della CPU: non usarlo per riconoscerlo)

## Prove
Sono in `tools/nfc/prove` (Playwright, percorsi della macchina di sviluppo in testa ai file). `python3 tools/nfc/controlla.py Resources/nfc` controlla che non manchi niente.

## Mai provato
Mac Intel vero dell'ufficio, Mojave, Safari vero, controller vero, partita vera fra due Mac, audio a orecchio.
