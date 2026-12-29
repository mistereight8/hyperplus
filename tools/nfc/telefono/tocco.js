/* Nutria Fight Club dentro Hyper+ Connect: comandi a schermo, palco sempre in orizzontale, caricamento. Il gioco e' in host.js e negli altri file. */
(function () {
  "use strict";
  function $(i) { return document.getElementById(i); }
  var inizio = null, palco = $("palco"), girato = false, L = 0, A = 0, via = false, tocca = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;

  // telefono in verticale: il palco si gira da solo, basta ruotare il telefono in mano
  function sistema() {
    var w = innerWidth, h = innerHeight;
    girato = tocca && h > w; L = girato ? h : w; A = girato ? w : h;
    palco.style.width = L + "px"; palco.style.height = A + "px";
    palco.style.transform = girato ? "translateX(" + w + "px) rotate(90deg)" : "none";
    if (inizio) inizio.sistema();
  }
  function punto(e) { return girato ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; }
  // prima schermata: un tocco (serve al telefono per dare l'audio), poi sigla, menu e gioco li fa host.js come nell'app
  inizio = HyperMenu.crea({ dove: palco });
  sistema(); addEventListener("resize", sistema);
  inizio.mostra(); inizio.invito("Carico le nutrie… 0%");

  function tasto(giu, code) { window.dispatchEvent(new KeyboardEvent(giu ? "keydown" : "keyup", { code: code, cancelable: true })); }
  function info() { return window.NFCHost ? NFCHost.info() : null; }

  // le immagini della partenza si scaricano mentre si guarda la copertina: poi il gioco le trova gia' in casa. Il resto arriva quando serve
  var LISTA = NFC_SOLO.avvio, fatti = 0, preso = 0, pronto = false;
  function pezzo() {
    if (preso >= LISTA.length) return;
    var u = LISTA[preso++];
    (function prova(volte) {
      var x = new XMLHttpRequest(), chiuso = false; x.open("GET", u); x.responseType = "blob"; x.timeout = 20000;
      function dopo(bene) {
        if (chiuso) return; chiuso = true;
        if (!bene && volte < 4) { inizio.invito("Linea lenta, riprovo…"); return setTimeout(function () { prova(volte + 1); }, 800); }
        if (!bene) return inizio.invito("Il NAS non risponde: controlla il Wi-Fi dello studio e riapri");
        fatti++;
        if (fatti < LISTA.length) { inizio.invito("Carico le nutrie… " + Math.floor(fatti / LISTA.length * 100) + "%"); pezzo(); }
        else { pronto = true; inizio.invito(tocca ? "Tocca per iniziare" : "Premi Invio per iniziare", true); }
      }
      x.onload = function () { dopo(x.status === 200); }; x.onerror = x.ontimeout = function () { dopo(false); }; x.send();
    })(0);
  }
  for (var q = 0; q < 6; q++) pezzo();

  function parti() {
    if (via || !pronto) return;
    via = true;
    HyperIntro.tono(880, 0.08, "square", 0.05);                 // il tocco sblocca l'audio del telefono
    var s = $("sigla"); s.src = "demo/Sile.mp4"; var q = s.play(); if (q && q.catch) q.catch(function () {});
    inizio.nascondi();
    window.NFC_MATCH.tocco = tocca;                             // la partita e gli sblocchi li prepara solo.js
    var h = document.createElement("script"); h.src = "host.js"; document.body.appendChild(h);
    setInterval(aggiorna, 200);
  }
  inizio.el.addEventListener("click", parti);
  addEventListener("keydown", function (e) { if (!via && !e.repeat && (e.code === "Enter" || e.code === "Space" || e.code === "NumpadEnter")) parti(); });
  $("ferma").onclick = function () { tasto(true, "KeyP"); };
  $("ancora").onclick = function () { tasto(true, "Enter"); tasto(false, "Enter"); };
  $("esci").onclick = function () { NFCHost.menu(); };
  $("via").onclick = function (e) { e.stopPropagation(); NFC_SOLO.chiudi(); };
  $("via").style.display = "block";                             // si esce dalla copertina e dal menu

  var NOMI = { KeyJ: ["PUGNO", "OK"], KeyK: ["CALCIO", ""], KeyL: ["SPEC. 1", "A CASO"], KeyO: ["SPEC. 2", ""], KeyU: ["SUPER", ""], Space: ["PARATA", "INDIETRO"], "KeyJ KeyK": ["PRESA", ""] };
  function aggiorna() {
    var i = info();
    if (!i) return;
    $("via").style.display = i.menu && !i.sigla ? "block" : "none";
    if (!$("manca")) { var m = document.createElement("div"); m.id = "manca"; $("tocco").appendChild(m); }
    $("carico").style.display = i.intro && !i.stato ? "block" : "none";
    var arriva = !!(i.incontro && i.stato && i.stato.s && i.stato.s.dio && i.stato.s.fase === "round" && i.stato.s.attesa > 85);      // ingresso del boss: niente tasti sopra, un tocco lo salta
    $("tocco").style.display = !arriva && tocca && i.intro && i.stato && !i.finita && !i.torneo && !i.pausa && !(NFCHost.scuola() && NFCHost.scuola().finito) ? "block" : "none";
    var parlano = i.incontro && i.stato.s && i.stato.s.fase === "round" && i.stato.s.attesa > 85;      // mentre si beccano niente pulsante sopra al fumetto
    $("ferma").style.display = i.incontro && !NFCHost.scuola() && !parlano && !i.finita && !i.torneo && !i.pausa ? "block" : "none";
    $("ancora").firstChild.textContent = i.T ? "Continua" : "Gioca ancora";
    $("fine").style.display = i.finita && !i.replay && i.stato && !i.torneo ? "block" : "none";
    if (i.finita) $("msg").innerHTML = "";
    palco.querySelectorAll("i[data-k]").forEach(function (b) {
      var n = NOMI[b.dataset.k][i.incontro ? 0 : 1];
      if (b.dataset.k === "KeyK" && !i.incontro && i.stato && i.stato.c && i.stato.c.fase === 0 && HyperScelta.cambio) n = "COSTUME";
      if (b.dataset.n !== n) { b.dataset.n = n; b.innerHTML = n + (b.classList.contains("spec") ? '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/></svg>' : ""); }
      b.style.visibility = n ? "visible" : "hidden";
      if (b.classList.contains("spec")) {
        var q = i.incontro ? carica(i) : 0;
        b.classList.toggle("pronta", q >= 1);
        b.querySelector("circle").style.strokeDasharray = Math.round(q * 290) + " 400";
      }
    });
  }

  // carica della speciale da 0 a 1; nel colpo di grazia basta premere
  function carica(i) { var s = i.stato && i.stato.s; return !s ? 0 : s.fase === "chiudi" ? 1 : s.giocatori[0].super / 100; }
  // sul telefono il dito arriva sempre un attimo prima o dopo: la speciale si riprova finche' non parte, per sette decimi
  function speciale(b, k) {
    var i = info(), s = i && i.stato && i.stato.s;
    if (!s) { tasto(true, k); return; }
    if (carica(i) < 1) {
      var n = 7 - Math.round(s.giocatori[0].super * 7 / 100), m = $("manca");
      b.classList.remove("no"); void b.offsetWidth; b.classList.add("no");
      m.textContent = n > 1 ? "Ancora " + n + " colpi a segno" : "Ancora un colpo a segno"; m.style.opacity = 1;
      clearTimeout(m.t); m.t = setTimeout(function () { m.style.opacity = 0; }, 1300);
      if (navigator.vibrate) navigator.vibrate(30);
      tasto(true, k); tasto(false, k);
      return;
    }
    var fine = Date.now() + 700;
    clearInterval(b.riprova);
    (function batti() {
      var i = info(), s = i && i.stato && i.stato.s, g = s && s.giocatori[0];
      if (!g || !i.incontro || g.azione >= 2 || carica(i) < 1 || (Date.now() > fine && !b.classList.contains("giu"))) return;
      tasto(true, k); setTimeout(function () { tasto(false, k); }, 34);
      b.riprova = setTimeout(batti, 84);
    })();
  }
  // pulsanti: il dito puo' scivolare fuori, il tasto si lascia quando si alza
  palco.querySelectorAll("i[data-k]").forEach(function (b) {
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } b.classList.add("giu"); if (b.classList.contains("spec") && b.dataset.k !== "KeyL" || b.classList.contains("spec") && (info() || {}).incontro) return speciale(b, b.dataset.k); b.dataset.k.split(" ").forEach(function (k) { tasto(true, k); }); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { b.addEventListener(t, function () { if (b.classList.contains("giu")) { b.classList.remove("giu"); b.dataset.k.split(" ").forEach(function (k) { tasto(false, k); }); } }); });
  });
  var croce = $("croce"), dir = {}, dito = null;
  function direzioni(n) { ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].forEach(function (k) { if (!!n[k] !== !!dir[k]) tasto(!!n[k], k); }); dir = n; }
  function muovi(e) {
    var p = punto(e), x = p[0] - (croce.offsetLeft + croce.offsetWidth / 2), y = p[1] - (croce.offsetTop + croce.offsetHeight / 2), d = Math.sqrt(x * x + y * y), n = {};
    if (d > 14) {
      var i = info(), soglia = i && i.incontro ? 0.42 : 0.72;    // nella scelta niente diagonali
      if (x / d < -soglia) n.ArrowLeft = 1; if (x / d > soglia) n.ArrowRight = 1; if (y / d < -soglia) n.ArrowUp = 1; if (y / d > soglia) n.ArrowDown = 1;
    }
    direzioni(n);
  }
  croce.addEventListener("pointerdown", function (e) { e.preventDefault(); dito = e.pointerId; try { croce.setPointerCapture(dito); } catch (x) { /* */ } croce.classList.add("giu"); muovi(e); });
  croce.addEventListener("pointermove", function (e) { if (e.pointerId === dito) muovi(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { croce.addEventListener(t, function (e) { if (e.pointerId === dito) { dito = null; croce.classList.remove("giu"); direzioni({}); } }); });

  // scelta: si tocca direttamente la nutria (secondo tocco = conferma) o il livello
  $("c").addEventListener("click", function (e) {
    if (!tocca) return;                                 // col mouse ci pensa il gioco (hyper-host.html)
    var i = info(), s = i && i.stato && i.stato.c;
    if (i && i.torneo) { tasto(true, "Enter"); return setTimeout(function () { tasto(false, "Enter"); }, 60); }
    if (!i || !i.intro) return;
    var p = punto(e), z = Math.min(L / 1920, A / 1080), x = (p[0] - (L - 1920 * z) / 2) / z, y = (p[1] - (A - 1080 * z) / 2) / z;
    if (i.incontro && i.stato && i.stato.s && i.stato.s.dio && i.stato.s.fase === "round" && i.stato.s.attesa > 85) { tasto(true, "KeyJ"); return setTimeout(function () { tasto(false, "KeyJ"); }, 80); }
    if (i.replay) { tasto(true, "Enter"); return setTimeout(function () { tasto(false, "Enter"); }, 60); }
    if (NFCHost.scuola && NFCHost.scuola()) { NFCHost.tocca(x, y); return; }
    if (!s) return;
    function conferma() { tasto(true, "Enter"); setTimeout(function () { tasto(false, "Enter"); }, 60); }
    if (s.fase === 0) {
      var n = HyperScelta.cella(x, y), chi = s.ok[0] ? 1 : 0;
      if (n < 0 || s.ok[chi]) return;
      if (n === 249 || n === 250) return NFCHost.girapagina(n + 1);
      if (s.c[chi] === n) conferma(); else NFCHost._altera(function (q) { q.c.c[chi] = n; });
    } else if (s.fase === 3) {
      var l = HyperScelta.livello(x, y);
      if (!l) return;
      if (s.liv === l) conferma(); else NFCHost._altera(function (q) { q.c.liv = l; });
    } else if (s.fase === 4) {
      if (Date.now() - strisciato < 400) return;
      var a = HyperScelta.arena(x, y, HyperScelta.quante(NFC));
      if (a > 0 && s.ar !== a - 1) NFCHost._altera(function (q) { q.c.ar = a - 1; });
      else if (a > 0 || a === -3) conferma();
      else if (a) freccia(a === -1 ? "ArrowLeft" : "ArrowRight");
    }
  });
  // le arene si sfogliano anche strisciando il dito
  var strisciato = 0, parte = null;
  function freccia(k) { tasto(true, k); setTimeout(function () { tasto(false, k); }, 50); }
  $("c").addEventListener("pointerdown", function (e) { parte = punto(e); });
  $("c").addEventListener("pointerup", function (e) {
    var i = info(), s = i && i.stato && i.stato.c, p = punto(e), dx = parte ? p[0] - parte[0] : 0; parte = null;
    if (!tocca || !i || !i.intro || !s || s.fase !== 4 || Math.abs(dx) < 45) return;
    strisciato = Date.now(); freccia(dx < 0 ? "ArrowRight" : "ArrowLeft");
  });
  // la musica sul telefono parte solo dentro un tocco: a ogni dito alzato si riprova
  addEventListener("touchend", function () { var i = info(); if (i && i.intro && !i.finita) tasto(true, "KeyZ"); }, { passive: true });
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
})();
