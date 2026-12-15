# Hyper+ Tools — rapporto (fasi A, B, C)

Ramo `hyper-tools`, base 2.0.90 (`2a92dcc`). Nessuna release. `AdminKey.swift` e le presenze non sono stati toccati.
Lo storico della revisione 3 resta in `REVISIONE-3.md`.

## Stato delle verifiche
| Verifica | Esito |
|---|---|
| Analisi sintattica di tutti i `.swift` | nessun errore |
| Compilazione `./build.sh` su GitHub (Xcode 26, x86_64 10.14 + arm64 11) | riuscita, file universale `x86_64 arm64`, firma verificata, nessun avviso nei file nuovi |
| Test del motore `tools/hypertools-test.sh` (valori attesi calcolati a parte, `Tests/HyperTools/expected.py`) | 151 controlli superati |
| Interfaccia, PDF, immagini, QR, DXF in AutoCAD, Mojave reale, Apple Silicon reale | **da fare su Mac** |

## Moduli
- **Architettura**: Scale, Pendenze, Rampe, Tetti, Sottotetti (schemi quotati, PDF e DXF).
- **Urbanistica ed edilizia**: Indici urbanistici, Standard e parcheggi, Bilancio delle aree, Rapporti aeroilluminanti, Acque meteoriche.
- **Geometria e materiali**: Geometria piana (anche poligono da coordinate), Volumi dei solidi, Materiali e quantità.
- **Economia**: IVA, sconti e costi (Decimal, centesimo commerciale), Riparto per millesimi (somma esatta).
- **Grafica e stampa**: Pixel e risoluzione (confronto risoluzioni, immagine trascinata), Scale di stampa (scala grafica), Colori.
- **PDF, immagini e utilità**: PDF (unisci, estrai, ruota, riordina, dividi), Immagini (ridimensiona, ritaglia, converti, comprimi), Codice QR, Date e scadenze, Conversioni.
- Trasversali: ricerca con sinonimi, preferiti, recenti, cronologia locale disattivabile, precisione, Copia / Inserisci in chat / PDF / DXF, scorciatoia globale (Carbon) configurabile, comandi `/strumenti /gradini /tetto /dpi`.

## Ancora aperti
- Misura su immagine calibrata e contagocce su immagine (serve un'area di disegno interattiva).
- Tetti complessi a poligoni di falda e compluvi; sottotetti a sezione poligonale libera.
- Lucchetti solo su pendenze e rampe; negli altri moduli calcolo inverso con modalità esplicite.
- Preset normativi (DM 236/1989, norme venete, regolamenti locali): non inseriti finché le fonti non sono verificate.
- Fase D (schede condivise in chat, confronto documenti): richiede approvazione perché cambia il protocollo tra i Mac.

## Prove da fare su Mac (in quest'ordine)
1. `./tools/hypertools-test.sh` → "✓ 151 controlli superati".
2. Pannello: apertura da ∑, menu, `/strumenti`, ⌥⌘T anche con un'altra app davanti; modalità compatta sotto 820 px; temi; Tab e VoiceOver.
3. Pendenze: lucchetti, incoerenza segnalata senza cambiare i valori bloccati.
4. Scale 285/17/63 → 17 alzate; clic su una riga delle combinazioni; 2 rampe a U.
5. Tetti: i 5 tipi; PDF (testi dritti, più pagine) e DXF aperto in AutoCAD (metri, layer GEOMETRIA/QUOTE/TESTI).
6. Pixel: A4 300 → 2480 × 3508; immagine trascinata con e senza ppi; clic sulle righe del confronto.
7. PDF: unione nell'ordine scritto; file protetto (password chiesta, non salvata); estrazione 1-3,5; divisione; avviso con firme o moduli.
8. Immagini: copia ridimensionata e ritagliata, con e senza metadati; originale invariato.
9. QR: lettura con il telefono del PNG e del PDF.
10. Inserisci in chat: stessa conversazione, conversazione cambiata, chat chiusa. Mai inviato da solo.
11. Regressione: `/pendenza /rampa /scala`, messaggi, allegati, notifiche, presenze.
