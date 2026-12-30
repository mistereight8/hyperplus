/* Nutria Fight Club dentro Hyper+ Connect: gli sblocchi restano su questo telefono, "chiudi" riporta a Hyper+. Il resto lo fa tools/nfc/solo/solo.js. */
(function () {
  "use strict";
  var CHIAVE = "nfc-progressi", v = "{}";
  try { v = localStorage.getItem(CHIAVE) || "{}"; } catch (e) { /* senza memoria si gioca lo stesso */ }
  window.NFC_SOLO = { salvato: [v], nome: ["Tu"], prova: false, lento: false,
    salva: function (t) { try { localStorage.setItem(CHIAVE, t); } catch (e) { /* come sopra */ } },
    chiudi: function () { location.replace("/"); } };
  // un messaggio toccato mentre si gioca apre la conversazione
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", function (e) { if (e.data && e.data.type === "open") location.replace(e.data.v ? "/?v=" + encodeURIComponent(e.data.v) : "/?c=" + encodeURIComponent(e.data.c || "")); });
})();
