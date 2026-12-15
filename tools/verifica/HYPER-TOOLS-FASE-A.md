# Hyper+ Tools — Fase A: rapporto

Ramo `hyper-tools`, base 2.0.90 (`2a92dcc`). Nessuna release. `AdminKey.swift` e le presenze non sono stati toccati.
Lo storico della revisione 3 resta in `REVISIONE-3.md`.

## Stato delle verifiche
| Verifica | Esito |
|---|---|
| Analisi sintattica di tutti i `.swift` (tree-sitter-swift) | nessun errore |
| Compilazione `./build.sh` (x86_64 10.14 + arm64 11) | **non eseguita**: il job GitHub non è partito (credito Actions esaurito) |
| Test del motore `tools/hypertools-test.sh` (oltre 110 controlli) | **non eseguiti**, stessa causa |
| Prove dell'interfaccia su Mojave e Apple Silicon | **non eseguite** (nessun Mac disponibile qui) |

Finché la compilazione e i test non passano, la fase A non è chiusa.

## File
- `Sources/HyperToolsMath.swift` — motore puro (Foundation): lettura numeri (virgola/punto, unità, vuoto ≠ 0, rifiuto di NaN/∞/migliaia ambigue), tolleranze, pendenze, scale, rampe, tetti, sottotetti, pixel.
- `Sources/HyperToolsCatalog.swift` — moduli (campi, risolutori, schemi in coordinate reali), testo dei risultati, comandi `/gradini /tetto /dpi`.
- `Sources/HyperToolsDrawing.swift` — disegno degli schemi (quote architettoniche, incognite in vermiglio), lucchetto e stella vettoriali, lettura immagine trascinata.
- `Sources/HyperToolsWindow.swift` — pannello flottante.
- `Sources/HyperToolsExport.swift` — PDF vettoriale A4.
- `Tests/HyperTools/main.swift`, `Tests/HyperTools/expected.py`, `tools/hypertools-test.sh` — test con valori attesi calcolati a parte.
- Modificati: `Calcoli.swift` (instrada i tre comandi nuovi, aiuto), `ChatWindowController.swift` (pulsante ∑, `/strumenti`, inserimento in bozza, avviso di cambio tema), `StatusController.swift` (voce di menu), `AppCore.swift` (scorciatoia), workflow (passo di test, build di prova scaricabile sui rami).

## Prove da fare su Mac (in quest'ordine)
1. `./tools/hypertools-test.sh` → deve stampare "✓ N controlli superati".
2. `./build.sh` → zip con `x86_64 arm64`.
3. Pannello: apertura da ∑, menu, `/strumenti`, ⌥⌘T; ridimensionare sotto 820 px (modalità compatta); tema cianografia, epoche, chiaro/scuro; Tab tra i campi; VoiceOver sui lucchetti.
4. Pendenze: scrivi H e L, poi S → H torna incognita; blocca H, scrivi S → resta L incognita; blocca tre valori incoerenti → messaggio di incoerenza, nessun valore cambiato.
5. Scale 285/17/63 → 17 alzate; L 450 → elenco ordinato; 2 rampe a U con pianta.
6. Tetti: i 5 tipi, sporti, PDF esportato (testi non capovolti, schema in scala, più pagine).
7. Pixel: A4 300 → 2480 × 3508; trascinare un JPEG con e senza ppi dichiarati.
8. Inserisci in chat: con la stessa conversazione, dopo averla cambiata, con la chat chiusa (→ appunti). Mai inviato da solo.
9. Regressione: `/pendenza /rampa /scala`, messaggi, allegati, notifiche.
