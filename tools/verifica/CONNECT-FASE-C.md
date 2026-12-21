# Hyper+ Connect — Fase C: Hyper+ per Mac (rapporto delle verifiche)

Ramo `connect-spike`, base `main` 8392b04 (2.1.118). `AdminKey.swift` e presenze non toccati; nessuna password nel codice.

## Cosa cambia nell'app
- Nuovo file `Sources/Connect.swift`; ritocchi minimi in `AppCore.swift` (3 agganci + estensione in fondo) e
  `StatusController.swift` (sottomenu "📱 Telefoni").
- Menu "📱 Telefoni": Collega un telefono (codice di 6 cifre, conferma con impronta), Telefoni collegati (elenco,
  scollegamento), Stato, Associa con un codice del NAS, Connect attivo (spegnibile).
- Associazione del Mac al Hub automatica quando l'amministratore apre la finestra sul NAS (`hubd enroll-open`); un Mac
  già associato di una persona si sostituisce solo con un codice del NAS.
- Chiave del Mac: ECDSA P-256 nel portachiavi, non esportabile (Security.framework, disponibile su Mojave).
- Al Hub vanno, in secondo piano e senza mai bloccare la rete tra Mac:
  - i testi, solo se nella conversazione qualcuno ha un telefono collegato;
  - degli allegati solo nome e dimensione; il file sale solo se un telefono lo chiede (fino a 200 MB);
  - "letto" dal Mac, perché il telefono non lo conti più come nuovo.
- Dal Hub arrivano: richieste di associazione dei telefoni, messaggi scritti dai telefoni (inseriti nella chat come
  quelli di rete, con deduplicazione per id), letture fatte sui telefoni (conferme per id), richieste di allegati,
  foto e video dal telefono (salvati in "Dal telefono" nella cartella dei ricevuti).
- Messaggi e foto scritti dal **proprio** telefono: compaiono come inviati e il Mac li porta ai colleghi da Mac a Mac.
- "Il mio Mac": appunti in "Dal telefono/Appunti dal telefono.txt", foto e video nella stessa cartella, con notifica.

## Verifiche fatte
| Verifica | Esito |
|---|---|
| Compilazione Intel (macOS 10.14) e Apple Silicon (macOS 11) su GitHub | ok, solo avvisi "Sendable" innocui |
| Test del motore di Hyper+ Tools | ok |
| Firma di macOS (SecKey, DER) verificata dal Hub reale | ok (`TestSwiftSignature` su macOS) |
| Firma dello studio sull'app | valida, requisito designato soddisfatto |
| Hub: test Go con rilevatore di race, finestra di associazione, telefoni, file troppo grandi | ok |
| App del telefono contro il Hub reale (24 controlli) | ok |

## Non verificato (serve un Mac vero in studio)
- Catena del certificato su **Mojave**: se macOS 10.14 non riconosce l'emittente, Connect resta fermo e lo dice nello
  stato ("Hub non raggiungibile"); Hyper+ tra Mac non cambia. Da provare al primo avvio su un Mac con Mojave.
- Primo accesso al portachiavi: macOS potrebbe chiedere il permesso una volta.
- Prova completa iPhone ↔ Mac (associazione, chat, foto, notifiche).

## Limiti noti della v1
- I messaggi di un Mac non ancora aggiornato non arrivano ai telefoni: vanno aggiornati tutti i Mac.
- Se il Hub resta irraggiungibile per più di ~8 minuti, i testi di quel periodo non arrivano ai telefoni (tra Mac sì).

## Correzioni dopo i rapporti di crash del 21/12/2026 (2.1.151, Mojave 10.14.6)
- `ResocontoWindowController.dataChanged` → `isVisible` su finestra già liberata (EXC_BAD_ACCESS) dopo l'inserimento di
  una chiusura collettiva con il Resoconto chiuso in precedenza. Causa: finestre create in codice con
  `isReleasedWhenClosed` predefinito a vero. Corretto in Resoconto, I miei accessi, Richieste, Le mie richieste,
  Chiusure collettive e nelle schede dei gesti (`isReleasedWhenClosed = false`, come nelle altre finestre).
- `AppCore.addFolderToSidebar` (LSSharedFileList, deprecata) fa chiudere l'app al primo avvio di ogni versione su
  Mojave (StartGuard poi salta il passaggio: era la "chiusura dopo l'installazione"). Disattivata.
- Connect: identità e cartella dei ricevuti lette sul thread principale.
