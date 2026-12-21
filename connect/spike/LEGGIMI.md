# Hyper+ Connect · spike push (go/no-go)

Scopo: capire, con un iPhone vero e bloccato, se le notifiche Web Push di una PWA bastano per Connect.
Nessun messaggio vero passa da qui; il NAS non serve ancora. La prova della rete dello studio (punto 5 della pagina)
si fa dopo, quando la PWA sarà servita dal NAS.

## Pezzi
- `web/`: PWA di prova (pagina, service worker, manifest, icone). Va su `gh-pages`: https://mistereight8.github.io/hyperplus/
- `webpush.py`: invio Web Push cifrato aes128gcm (RFC 8291) con VAPID (RFC 8292), solo `cryptography`.
  `selftest` lo confronta con l'esempio dell'RFC 8291 §5 (byte per byte).
- `send/richiesta.json`: una modifica di questo file sul ramo `connect-spike` fa partire l'invio
  (workflow `.github/workflows/connect-spike.yml`, Ubuntu, nessuna release). Prima aspetta `attesa_secondi`, per dare
  il tempo di bloccare l'iPhone.

## Una volta sola (Giulio)
1. GitHub › hyperplus › Settings › Pages › Build and deployment: *Deploy from a branch*, ramo `gh-pages`, cartella `/ (root)`.
2. Settings › Secrets and variables › Actions: segreto `VAPID_PRIVATE` (file `VAPID_PRIVATE.txt`, una riga).
3. Su iPhone, in Safari: https://mistereight8.github.io/hyperplus/ › Condividi › Aggiungi alla schermata Home.
4. Apri l'icona Hyper+ › *Attiva le notifiche* › Consenti › *Invia la sottoscrizione* › Copia.
5. Nuovo segreto `HP_PUSH_SUB` con il testo copiato.

## Prove (le avvia Claude modificando richiesta.json; Giulio segna l'esito)
| # | Condizione | Atteso |
|---|---|---|
| 1 | App aperta | notifica e numero sull'icona |
| 2 | App chiusa, iPhone sbloccato | notifica entro 10 s |
| 3 | iPhone bloccato da 1 minuto | notifica entro 10 s, sul blocco schermo solo mittente e "Nuovo messaggio" |
| 4 | iPhone bloccato da 15 minuti, in carica e no | come 3 |
| 5 | Wi-Fi dello studio / rete cellulare | come 3 |
| 6 | Risparmio energetico attivo | annotare |
| 7 | Concentrazione attiva (Hyper+ non consentita) | arriva nel riepilogo: annotare |
| 8 | Dopo il riavvio dell'iPhone, senza aprire l'app | notifica entro 10 s |
| 9 | 10 invii a 20 s l'uno dall'altro | 10 su 10, numero sull'icona corretto |
| 10 | Tocco sulla notifica | si apre l'app; il numero si azzera |
| 11 | Chiave del dispositivo (punto 4) dopo riavvio e dopo una settimana | stessa impronta, non esportabile |

Ritardi: la pagina, al punto 6, mostra per ogni notifica il ritardo tra invio e arrivo.

## Esito
- **Go**: prove 3, 4, 5, 8, 9 tutte riuscite, ritardo tipico sotto 10 s, chiave stabile.
- **No-go**: notifiche perse da bloccato o dopo il riavvio, o chiave persa: Connect via PWA non è affidabile e
  serve un'altra strada (app nativa iOS, con i suoi costi).

## Dopo lo spike
Togliere il segreto `HP_PUSH_SUB`, disattivare Pages, cancellare i rami `gh-pages` e `connect-spike` se non servono più.
