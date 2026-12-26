/* Tasti: due schemi pronti e tasti a piacere, uguali per partita, scuola, scelta e pausa. Solo su questo Mac: in rete viaggiano i comandi, non i tasti.
   Regola dei due schemi: fila bassa pugno, calcio, presa; fila alta speciale 1, speciale 2, super; pollice parata.
   HyperTasti.usa(testo salvato) - .mappa() -> { codice: azione } - .nome(azione) - .testo("Premi {S1}") - .comandi() - .apri(dove, fine)
   .cambiati = function (testo da salvare) {}   (hyper-host.html) */
(function () {
  "use strict";
  var BIT = { sx: 1, dx: 2, su: 4, giu: 8, pugno: 16, calcio: 32, presa: 48, spec1: 64, spec2: 72, super: 80, parata: 128 };
  var DETTI = { sx: "sinistra", dx: "destra", su: "salta", giu: "giù", pugno: "pugno", calcio: "calcio", presa: "presa", spec1: "speciale 1", spec2: "speciale 2", super: "super", parata: "parata" };
  var SCHEMI = {
    wasd: { sx: "KeyA", dx: "KeyD", su: "KeyW", giu: "KeyS", pugno: "KeyJ", calcio: "KeyK", presa: "KeyL", spec1: "KeyU", spec2: "KeyI", super: "KeyO", parata: "Space" },
    frecce: { sx: "ArrowLeft", dx: "ArrowRight", su: "ArrowUp", giu: "ArrowDown", pugno: "KeyA", calcio: "KeyS", presa: "KeyD", spec1: "KeyQ", spec2: "KeyW", super: "KeyE", parata: "Space" }
  };
  var RISERVATI = { KeyP: "la pausa", KeyM: "l’audio", KeyC: "il cronista", KeyN: "la scuola", KeyB: "la scuola", Enter: "confermare", NumpadEnter: "confermare", Escape: "uscire" };
  var NOMI = { Space: "SPAZIO", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", ShiftLeft: "MAIUSC SX", ShiftRight: "MAIUSC DX", AltLeft: "ALT SX", AltRight: "ALT DX", Tab: "TAB", Backspace: "CANC" };
  var base = "wasd", t = copia(SCHEMI.wasd), nomi = {};
  function copia(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }
  function uguale(a, b) { for (var k in BIT) if (a[k] !== b[k]) return false; return true; }
  function schema() { return uguale(t, SCHEMI.wasd) ? "wasd" : uguale(t, SCHEMI.frecce) ? "frecce" : "miei"; }
  function etichetta(c) { return NOMI[c] || nomi[c] || c.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "NUM ").toUpperCase(); }
  function nome(a) { return etichetta(t[a]); }
  function usa(s) {                                       // quello salvato, se e' intero: altrimenti restano i tasti di base
    try {
      var o = typeof s === "string" ? JSON.parse(s) : s, visti = {}, k;
      if (!o || !o.t) return;
      for (k in BIT) { if (typeof o.t[k] !== "string" || visti[o.t[k]] || RISERVATI[o.t[k]]) return; visti[o.t[k]] = 1; }
      t = {}; for (k in BIT) t[k] = o.t[k];
      base = o.base === "frecce" ? "frecce" : "wasd"; nomi = o.nomi || {};
    } catch (e) { /* salvataggio rovinato */ }
  }
  function mappa() {                                      // frecce e Invio valgono sempre, se non servono ad altro
    var m = { ArrowLeft: "sx", ArrowRight: "dx", ArrowUp: "su", ArrowDown: "giu", Enter: "pugno", NumpadEnter: "pugno" };
    for (var k in BIT) m[t[k]] = k;
    return m;
  }
  function testo(s) {
    var A = { P: "pugno", K: "calcio", PR: "presa", S1: "spec1", S2: "spec2", SU: "super", G: "parata", GIU: "giu", SX: "sx", DX: "dx", W: "su" };
    return s.replace(/\{(\w+)\}/g, function (x, k) { return A[k] ? nome(A[k]) : x; });
  }
  function comandi() {
    var l = [["sx  dx", "muovi"], ["dx dx", "scatto"], ["su", "salta"], ["giu", "giù"], ["pugno", "pugno"], ["calcio", "calcio"], ["presa", "presa"], ["spec1", "speciale 1"], ["spec2", "speciale 2"], ["super", "super"], ["parata", "parata"]]
      .map(function (r) { return [r[0].replace(/\w+/g, nome), r[1]]; });
    l.presa = nome("presa");
    return l;
  }
  function salva() { if (api.cambiati) api.cambiati(JSON.stringify({ base: base, t: t, nomi: nomi })); }

  // ------------------------------------------------------------------ schermata
  var CSS = ".ht { position: absolute; left: 0; top: 0; width: 100%; height: 100%; z-index: 30; display: flex; align-items: center; justify-content: center; background: rgba(8,5,20,.9); color: #fff4d8; font: 700 1em Arial, Helvetica, sans-serif; }" +
    ".ht h1 { margin: 0 0 .25em; font: italic 900 2.5em NFC, 'Arial Narrow', Impact, Arial, sans-serif; letter-spacing: .04em; color: #ffce42; text-align: center; }" +
    ".ht .ht-riga { display: flex; justify-content: center; align-items: center; }" +
    ".ht button { margin: 0 .35em; padding: .45em 1.1em .4em; cursor: pointer; color: #fff4d8; border: .12em solid #ffb545; border-radius: .2em; outline: none; background: linear-gradient(#3b2a63, #1a1233); font: 900 1.05em NFC, 'Arial Narrow', Impact, Arial, sans-serif; letter-spacing: .04em; text-transform: uppercase; -webkit-appearance: none; }" +
    ".ht button.qui { color: #2a0f12; border-color: #fff1c4; background: linear-gradient(#fff0b8, #ff9a35); }" +
    ".ht .ht-mani { display: flex; justify-content: center; align-items: center; margin: 1.3em 0 .9em; } .ht .ht-mano { margin: 0 2.2em; } .ht .ht-mani.gira .ht-mano:first-child { order: 2; }" +
    ".ht .ht-t { display: inline-block; vertical-align: top; width: 5.2em; margin: .3em .28em; text-align: center; cursor: pointer; }" +
    ".ht .ht-t kbd { display: block; font: 900 1.45em/2.2em Arial, Helvetica, sans-serif; color: #15102a; background: #fff4d8; border: 0; border-bottom: .2em solid #b9a67c; border-radius: .22em; white-space: nowrap; overflow: hidden; }" +
    ".ht .ht-t kbd.lungo { font-size: .9em; line-height: 3.4em;}" +
    ".ht .ht-t span { display: block; margin-top: .3em; font-size: .86em; color: #cfc6ea; } .ht .ht-t:hover kbd { background: #ffe28a; }" +
    ".ht .ht-t.giu kbd { background: #6affef; border-bottom-color: #1f9d92; } .ht .ht-t.attende kbd { color: #fff; background: #ff5a30; border-bottom-color: #92200e; -webkit-animation: htb .45s infinite alternate; animation: htb .45s infinite alternate; }" +
    ".ht .ht-t.larga { width: 16.7em; } .ht p { margin: .2em 0 .9em; min-height: 1.3em; text-align: center; color: #cfc6ea; font-weight: 600; } .ht p.no { color: #ff9b7d; } .ht p b { color: #ffce42; }" +
    "@-webkit-keyframes htb { to { opacity: .55; } } @keyframes htb { to { opacity: .55; } }";
  var el = null, attende = "", fine = null, giu = {};
  function tastoHtml(a, larga) { var n = nome(a); return '<div class="ht-t' + (larga ? " larga" : "") + (attende === a ? " attende" : giu[t[a]] ? " giu" : "") + '" data-a="' + a + '"><kbd class="' + (n.length > 5 && !larga ? "lungo" : "") + '"></kbd><span>' + DETTI[a] + "</span></div>"; }
  function mostra(messaggio, no) {
    var s = schema(), mani = el.querySelector(".ht-mani");
    mani.className = "ht-mani" + (base === "frecce" ? " gira" : "");
    mani.innerHTML = '<div class="ht-mano" style="text-align:center"><div>' + tastoHtml("su") + "</div><div>" + tastoHtml("sx") + tastoHtml("giu") + tastoHtml("dx") + "</div></div>" +
      '<div class="ht-mano" style="text-align:center"><div>' + tastoHtml("spec1") + tastoHtml("spec2") + tastoHtml("super") + "</div><div>" + tastoHtml("pugno") + tastoHtml("calcio") + tastoHtml("presa") + "</div><div>" + tastoHtml("parata", true) + "</div></div>";
    [].forEach.call(mani.querySelectorAll(".ht-t"), function (d) { d.firstChild.textContent = attende === d.getAttribute("data-a") ? "?" : nome(d.getAttribute("data-a")); });
    [].forEach.call(el.querySelectorAll("[data-s]"), function (b) { b.className = b.getAttribute("data-s") === s ? "qui" : ""; });
    var p = el.querySelector("p"); p.className = no ? "no" : "";
    p.innerHTML = messaggio || (attende ? "Premi il tasto per <b>" + DETTI[attende] + "</b> (Esc per lasciare com’è)" : "Clicca un comando per cambiarlo. Premi i tasti, anche insieme: quelli che la tastiera legge si accendono.");
  }
  function misura() { if (el && el.parentNode) el.style.fontSize = Math.max(11, Math.min(26, el.offsetHeight * 0.0275, el.offsetWidth * 0.0175)) + "px"; }
  function prendi(q) { base = q; t = copia(SCHEMI[q]); attende = ""; salva(); mostra(); }
  function apri(dove, dopo) {
    if (!document.getElementById("ht-stile")) { var st = document.createElement("style"); st.id = "ht-stile"; st.textContent = CSS; document.head.appendChild(st); addEventListener("resize", misura); }
    if (!el) {
      el = document.createElement("div"); el.className = "ht";
      el.innerHTML = '<div><h1>TASTI</h1><div class="ht-riga"><button type="button" data-s="wasd">WASD</button><button type="button" data-s="frecce">Frecce</button></div><div class="ht-mani"></div><p></p><div class="ht-riga"><button type="button" data-f>Fatto</button></div></div>';
      el.addEventListener("click", function (e) {
        var q = e.target;
        e.stopPropagation();
        if (q.hasAttribute("data-s")) return prendi(q.getAttribute("data-s"));
        if (q.hasAttribute("data-f")) return chiudi();
        while (q && q !== el && !q.hasAttribute("data-a")) q = q.parentNode;
        if (q && q !== el) { var a = q.getAttribute("data-a"); attende = attende === a ? "" : a; giu = {}; mostra(); }
      });
    }
    fine = dopo; attende = ""; giu = {};
    (dove || document.body).appendChild(el); misura(); mostra();
  }
  function chiudi() { if (!el || !el.parentNode) return; el.parentNode.removeChild(el); attende = ""; giu = {}; var f = fine; fine = null; if (f) f(); }
  function tasto(e, su) {                                  // e = evento della tastiera mentre la schermata e' aperta
    var c = e.code, k, altra;
    e.preventDefault();
    if (su) { if (giu[c]) { delete giu[c]; if (!attende) mostra(); } return; }
    if (e.repeat) return;
    if (!attende) { if (c === "Escape" || c === "Enter" || c === "NumpadEnter") return chiudi(); giu[c] = 1; return mostra(); }
    if (c === "Escape") { attende = ""; return mostra(); }
    if (RISERVATI[c]) return mostra(etichettaDi(c) + " serve per " + RISERVATI[c] + ": scegline un altro.", true);
    if (!c || /^(Meta|Control|OS|CapsLock|Fn|F\d|Lang|Intl.*Ro)/.test(c)) return mostra("Questo tasto lo usa il Mac: scegline un altro.", true);
    for (k in BIT) if (t[k] === c && k !== attende) altra = k;
    if (altra) t[altra] = t[attende];
    t[attende] = c;
    if (!NOMI[c] && !/^(Key|Digit|Numpad\d)/.test(c)) nomi[c] = e.key && e.key.length === 1 ? e.key.toUpperCase() : c;
    var fatto = attende; attende = ""; salva();
    mostra(altra ? "Scambiati: <b>" + DETTI[fatto] + "</b> e <b>" + DETTI[altra] + "</b>." : "");
  }
  function etichettaDi(c) { return c === "Enter" || c === "NumpadEnter" ? "Invio" : etichetta(c); }
  var api = window.HyperTasti = { BIT: BIT, usa: usa, mappa: mappa, nome: nome, testo: testo, comandi: comandi, schema: schema, apri: apri, chiudi: chiudi, tasto: tasto, aperta: function () { return !!(el && el.parentNode); }, cambiati: null };
})();
