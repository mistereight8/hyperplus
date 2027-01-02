/* Codici di sblocco: si scrivono dal menu. Qui ci sono solo le impronte (FNV-1a del testo in minuscolo, senza spazi): il codice non si legge nei sorgenti.
   HyperCodice.apri({ dove, prova: function (premio) { return "testo"; } }) - premio: "tutti" (le nutrie), "nuovi" (Dei e Bestiario Veneto), "ogni" (proprio tutto) o l'elenco delle nutrie. Un codice nuovo = una riga in CODICI - .tasto(evento) - .aperta() */
(function () {
  "use strict";
  var CODICI = {
    "3729889233": "tutti",
    "80777981": "ogni",
    "2922578957": "ogni",
    "4008306282": "ogni",
    "4007244394": "nuovi",
    "4009327117": ["nfc38", "nfc39", "nfc41"],
    "1556344955": ["nfc36", "nfc37", "nfc40", "nfc44", "nfc45", "nfc46", "nfc47", "nfc48"],
    "3573187696": ["nfc42", "nfc43", "nfc49"],
    "1377633321": ["nfc54", "nfc55", "nfc56", "nfc57", "nfc58"],
    "2685595460": ["nfc46", "nfc59", "nfc60", "nfc61", "nfc62", "nfc63"],
    "1546307843": ["nfc67"]
  };
  var CSS = ".hk { position: absolute; left: 0; top: 0; width: 100%; height: 100%; z-index: 30; display: flex; align-items: center; justify-content: center; background: rgba(8,5,20,.9); color: #fff4d8; font: 700 1em Arial, Helvetica, sans-serif; text-align: center; }" +
    ".hk h1 { margin: 0 0 .4em; font: italic 900 2.7em NFC, 'Arial Narrow', Impact, Arial, sans-serif; letter-spacing: .04em; color: #ffce42; }" +
    ".hk input { display: block; width: 11em; margin: 0 auto; padding: .4em .5em; box-sizing: border-box; font: 900 1.9em Arial, Helvetica, sans-serif; letter-spacing: .06em; text-align: center; text-transform: uppercase; color: #15102a; background: #fff4d8; border: .1em solid #ffb545; border-radius: .2em; outline: none; -webkit-appearance: none; -webkit-user-select: text; user-select: text; }" +
    ".hk.no input { border-color: #ff5a30; background: #ffd9c9; }" +
    ".hk p { margin: .9em auto; max-width: 26em; line-height: 1.35; min-height: 1.3em; color: #cfc6ea; font-size: 1.1em; } .hk.no p { color: #ff9b7d; } .hk.si p { color: #7dffb0; font-size: 1.4em; }" +
    ".hk button { margin: 0 .35em; padding: .45em 1.2em .4em; cursor: pointer; color: #fff4d8; border: .12em solid #ffb545; border-radius: .2em; outline: none; background: linear-gradient(#3b2a63, #1a1233); font: 900 1.15em NFC, 'Arial Narrow', Impact, Arial, sans-serif; letter-spacing: .04em; text-transform: uppercase; -webkit-appearance: none; }" +
    ".hk button.ok { color: #2a0f12; border-color: #fff1c4; background: linear-gradient(#fff0b8, #ff9a35); } .hk.si input, .hk.si .ok { display: none; }";
  var el = null, o = null, campo, scritta;
  function impronta(t) { t = String(t).toLowerCase().replace(/[^a-z0-9]/g, ""); for (var h = 2166136261, i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  function misura() { if (el) el.style.fontSize = Math.max(12, Math.min(28, el.offsetHeight * 0.03, el.offsetWidth * 0.022)) + "px"; }
  function chiudi() { if (!el) return; var q = o; campo.blur(); el.parentNode.removeChild(el); el = o = null; if (q.fine) q.fine(); }
  function dici(stato, t) { el.className = "hk " + stato; scritta.textContent = t; }
  function prova() {
    if (el.className === "hk si") return chiudi();
    if (!campo.value.trim()) return campo.focus();
    var h = String(impronta(campo.value)), p = o.solo && h !== o.solo ? null : CODICI[h];
    if (!p) { dici("no", "Codice sbagliato: riprova."); if (window.HyperVoci) window.HyperVoci.attendi("nocodice"); campo.select(); return; }
    campo.blur(); el.querySelector(".via").textContent = "Fatto";
    dici("si", o.prova(p)); if (window.HyperVoci) window.HyperVoci.attendi(p === "ogni" ? "tutoverto" : "codice");
  }
  function apri(op) {
    if (el) return;
    if (!document.getElementById("hk-stile")) { var st = document.createElement("style"); st.id = "hk-stile"; st.textContent = CSS; document.head.appendChild(st); addEventListener("resize", misura); }
    o = op; el = document.createElement("div"); el.className = "hk";
    el.innerHTML = '<div><h1></h1><input type="text" maxlength="24" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Codice"><p></p><button type="button" class="ok"></button><button type="button" class="via">Annulla</button></div>';
    el.querySelector("h1").textContent = op.titolo || "CODICE"; el.querySelector(".ok").textContent = op.bottone || "Sblocca"; campo = el.querySelector("input"); scritta = el.querySelector("p");
    dici("", op.invito || "Scrivi il codice e premi Invio.");
    campo.addEventListener("input", function () { if (el && el.className === "hk no") dici("", ""); });
    ["mousedown", "touchstart", "touchend", "click"].forEach(function (n) { el.addEventListener(n, function (e) { e.stopPropagation(); }); });
    el.addEventListener("click", function (e) { if (e.target.className === "ok") prova(); else if (e.target.className === "via") chiudi(); });
    (op.dove || document.body).appendChild(el); misura(); campo.focus();
  }
  function tasto(e) {                                     // le lettere vanno nel campo: qui solo Invio ed Esc
    if (e.repeat) return;
    if (e.code === "Escape" || e.key === "Escape") { e.preventDefault(); chiudi(); }
    else if (e.key === "Enter") { e.preventDefault(); prova(); }
  }
  window.HyperCodice = { apri: apri, tasto: tasto, aperta: function () { return !!el; } };
})();
