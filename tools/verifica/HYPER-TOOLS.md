# Hyper+ Tools — rapporto (fasi A, B, C)

Ramo `hyper-tools`, base 2.0.90 (`2a92dcc`). Pubblicato come 2.1 su richiesta, senza le prove su Mac (vedi sotto). `AdminKey.swift` e le presenze non sono stati toccati.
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
- **PDF, immagini e utilità**: PDF (unisci, estrai, ruota, riordina, dividi), Immagini (ridimensiona, ritaglia, converti, comprimi), Date e scadenze, Conversioni.
- Trasversali: ricerca con sinonimi, preferiti, recenti, cronologia locale disattivabile, precisione, Copia / Inserisci in chat / PDF / DXF, scorciatoia globale (Carbon) configurabile, comandi `/strumenti /gradini /tetto /dpi`.

## Ancora aperti
- Misura su immagine calibrata e contagocce su immagine (serve un'area di disegno interattiva).
- Tetti complessi a poligoni di falda e compluvi; sottotetti a sezione poligonale libera.
- Lucchetti solo su pendenze e rampe; negli altri moduli calcolo inverso con modalità esplicite.
- Preset normativi (DM 236/1989, norme venete, regolamenti locali): non inseriti finché le fonti non sono verificate.
- Fase D (schede condivise in chat, confronto documenti): richiede approvazione perché cambia il protocollo tra i Mac.

## Fase D — dicembre 2026: 29 strumenti nuovi

Ramo `tools2`, base 2.1.116. `AdminKey.swift` e le presenze non toccati. File nuovi solo Foundation (`HyperToolsCatalogC/D/E.swift`),
compilati anche nei test. Nuova categoria del pannello: **Energia e impianti**.

**Grafica e stampa (9):** Proporzioni, Ingrandimento e riduzione, Tipografia, Formati (A, B, buste, americani, foto, poster,
schermi, social), Risoluzione e distanza di visione, Schermi, Peso dei video, Carta, Colonne e griglia. Pixel e Scale di stampa
hanno in più A6, serie B e poster.

**Architetti (20):** Tolleranze costruttive (art. 34-bis DPR 380/2001 dopo il Salva Casa), Superficie catastale (DPR 138/1998
all. C), Trasmittanza delle pareti e dei serramenti (UNI EN ISO 6946 e 10077-1, limiti DM 26/6/2015 dal 2021, appendici A e B),
Contributo di costruzione (DM 10/5/1977 n. 801, tariffe e aliquota del Comune scritte a mano), Accessibilità (DM 236/1989),
Distanze (DM 1444/1968 art. 9, c.c. 873, 905, 906), Sterri e riporti (prismi), Valore catastale (IMU L. 160/2019, registro),
Superfici RET (SC = SU + 60 % SA), Requisiti degli alloggi (DM 5/7/1975 e art. 24 c. 5-bis), Parcella (DM 17/6/2016),
Illuminotecnica (flusso totale, UNI EN 12464-1), Parapetti (NTC 2018 tab. 3.1.II, DM 236 8.1.8), Livellazione,
Ergonomia e arredo (indicativo), Piastrelle e posa, Fotovoltaico (All. III D.Lgs. 199/2021 come modificato dal D.Lgs. 5/2026),
Recupero dell'acqua piovana (metodo semplificato), Ricambi d'aria (UNI EN 16798-1 app. B).

**Fonti verificate (dicembre 2026):** linee guida MIT sul Salva Casa (scaglioni 2–6 %), testo del DM 801/1977, DM 236/1989,
art. 24 DPR 380/2001 (deroghe 2,40 m e 20/28 m²), tavole Z-1 e Z-2 del DM 17/6/2016 (il P per V = 200 000 € coincide con
quello dei calcolatori pubblicati, 10,5786 %), moltiplicatori IMU dei Comuni, D.Lgs. 5/2026 (k 0,05 / 0,025, dal 3/8/2026).
Valori presi dalla memoria e non ritrovati in una fonte primaria: limiti di coperture e pavimenti dell'appendice B (2021) e
G di E.05–E.07 confermati solo da fonti secondarie; indicati come da verificare nel modulo.

**Test:** ~90 controlli nuovi in `Tests/HyperTools/main.swift`, valori attesi in `expected.py`.

**Da provare su Mac:** apertura dei nuovi moduli dal pannello, scelte con valore iniziale (zona E, A3), tabelle lunghe
(Parcella), esportazione PDF degli schemi di Proporzioni e Colonne.

## Prove da fare su Mac (in quest'ordine)
1. `./tools/hypertools-test.sh` → "✓ 151 controlli superati".
2. Pannello: apertura da ∑, menu, `/strumenti`, ⌥⌘T anche con un'altra app davanti; modalità compatta sotto 820 px; temi; Tab e VoiceOver.
3. Pendenze: lucchetti, incoerenza segnalata senza cambiare i valori bloccati.
4. Scale 285/17/63 → 17 alzate; clic su una riga delle combinazioni; 2 rampe a U.
5. Tetti: i 5 tipi; PDF (testi dritti, più pagine) e DXF aperto in AutoCAD (metri, layer GEOMETRIA/QUOTE/TESTI).
6. Pixel: A4 300 → 2480 × 3508; immagine trascinata con e senza ppi; clic sulle righe del confronto.
7. PDF: unione nell'ordine scritto; file protetto (password chiesta, non salvata); estrazione 1-3,5; divisione; avviso con firme o moduli.
8. Immagini: copia ridimensionata e ritagliata, con e senza metadati; originale invariato.
9. Inserisci in chat: stessa conversazione, conversazione cambiata, chat chiusa. Mai inviato da solo.
10. Regressione: `/pendenza /rampa /scala`, messaggi, allegati, notifiche, presenze.
