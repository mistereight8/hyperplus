/* Pagina di prova: menu, comandi a schermo e palco sempre in orizzontale. Il gioco e' in host.js e negli altri file. */
(function () {
  "use strict";
  var SCRIPT = ["dati.js", "curve.js", "ia.js", "motore.js", "personaggi.js", "carattere.js", "scene.js", "interfaccia.js", "cast.js", "sblocchi.js", "luoghi.js", "duello.js", "stili.js", "vivi.js", "treviso.js", "fondali.js", "cielo.js", "mezzi.js", "vita.js", "taratura.js", "oggetti.js", "spettacolo.js", "regia.js", "schermo.js", "hyper.js", "battute.js", "cronista.js", "sfonda.js", "nonna.js"], TUTTI = ["01-nane", "02-bepi", "nfc10", "nfc11", "nfc12", "nfc13", "nfc14", "nfc15", "nfc16", "nfc17", "nfc18", "nfc19", "nfc20", "nfc21", "nfc22", "nfc23", "nfc24", "nfc25", "nfc26", "nfc27", "nfc28", "nfc29", "nfc3", "nfc30", "nfc31", "nfc32", "nfc33", "nfc34", "nfc35", "nfc36", "nfc37", "nfc38", "nfc39", "nfc4", "nfc40", "nfc41", "nfc42", "nfc43", "nfc44", "nfc45", "nfc46", "nfc47", "nfc48", "nfc49", "nfc50", "nfc51", "nfc52", "nfc53", "nfc54", "nfc55", "nfc56", "nfc57", "nfc58", "nfc59", "nfc60", "nfc61", "nfc62", "nfc63", "nfc5", "nfc6", "nfc7", "nfc8", "nfc9"];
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

  // le immagini stanno in pochi file: si caricano subito, mentre si guarda la copertina
  var PACCHI = 16, fatti = 0, pr = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  Object.defineProperty(HTMLImageElement.prototype, "src", { configurable: true, get: pr.get, set: function (v) { pr.set.call(this, (window.NFC_IMG && window.NFC_IMG[String(v).replace(/^\.\//, "")]) || v); } });
  function pacco(n, volte) {
    var x = document.createElement("script"); x.src = "immagini-" + n + ".js";
    x.onload = function () { fatti++; if (fatti < PACCHI) inizio.invito("Carico le nutrie… " + Math.round(fatti / PACCHI * 100) + "%"); else inizio.invito(tocca ? "Tocca per iniziare" : "Premi Invio per iniziare", true); };
    x.onerror = function () { if (volte < 3) setTimeout(function () { pacco(n, volte + 1); }, 1500); else inizio.invito("Una parte non si è caricata: ricarica la pagina"); };
    document.body.appendChild(x);
  }
  for (var n = 1; n <= PACCHI; n++) pacco(n, 0);

  function parti() {
    if (via || fatti < PACCHI) return;
    via = true;
    HyperIntro.tono(880, 0.08, "square", 0.05);                 // il tocco sblocca l'audio del telefono
    var s = $("sigla"); s.src = "demo/Sile.mp4"; var q = s.play(); if (q && q.catch) q.catch(function () {});
    inizio.nascondi();
    var io = { personaggio: "nfc46", nome: "Tu" }, cpu = { personaggio: "nfc" + (3 + Math.floor(Math.random() * 28)), nome: "CPU" }, tutti = { p1: TUTTI, p2: TUTTI };
    window.NFC_SCRIPTS = SCRIPT;
    window.NFC_MATCH = { seme: 1 + Math.floor(Math.random() * 2e9), me: 1, online: false, cpu: 2, difficolta: 2, modo: "partita", p1: io, p2: cpu, come: {}, tocco: tocca,
      menu: { cpu: { modo: "partita", p1: io, p2: cpu, scelta: tutti }, torneo: { modo: "partita", p1: io, p2: cpu, scelta: tutti, torneo: true },
        plotter: { modo: "bonus-plotter", p1: io, p2: { personaggio: "nfc31", nome: "CPU" }, scelta: { p1: TUTTI } },
        scuola: { modo: "partita", p1: io, p2: { personaggio: "nfc12", nome: "Manichino" }, scuola: true, dopo: tutti, scena: "00-palestra" } } };
    var h = document.createElement("script"); h.src = "host.js"; document.body.appendChild(h);
    setInterval(aggiorna, 200);
  }
  inizio.el.addEventListener("click", parti);
  addEventListener("keydown", function (e) { if (!via && !e.repeat && (e.code === "Enter" || e.code === "Space" || e.code === "NumpadEnter")) parti(); });
  $("ferma").onclick = function () { tasto(true, "KeyP"); };
  $("ancora").onclick = function () { tasto(true, "Enter"); tasto(false, "Enter"); };
  $("esci").onclick = function () { NFCHost.menu(); };

  var NOMI = { KeyJ: ["PUGNO", "OK"], KeyK: ["CALCIO", ""], KeyL: ["SPEC. 1", "A CASO"], KeyO: ["SPEC. 2", ""], KeyU: ["SUPER", ""], Space: ["PARATA", "INDIETRO"], "KeyJ KeyK": ["PRESA", ""] };
  function aggiorna() {
    var i = info();
    if (!i) return;
    if (!$("manca")) { var m = document.createElement("div"); m.id = "manca"; $("tocco").appendChild(m); }
    $("carico").style.display = i.intro && !i.stato ? "block" : "none";
    $("tocco").style.display = tocca && i.intro && i.stato && !i.finita && !i.torneo && !i.pausa && !(NFCHost.scuola() && NFCHost.scuola().finito) ? "block" : "none";
    var parlano = i.incontro && i.stato.s && i.stato.s.fase === "round" && i.stato.s.attesa > 85;      // mentre si beccano niente pulsante sopra al fumetto
    $("ferma").style.display = i.incontro && !NFCHost.scuola() && !parlano && !i.finita && !i.torneo && !i.pausa ? "block" : "none";
    $("ancora").firstChild.textContent = i.T ? "Continua" : "Gioca ancora";
    $("fine").style.display = i.finita && !i.replay && i.stato && !i.torneo ? "block" : "none";
    if (i.finita) $("msg").innerHTML = "";
    palco.querySelectorAll("i[data-k]").forEach(function (b) {
      var n = NOMI[b.dataset.k][i.incontro ? 0 : 1];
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
    if (i.replay) { tasto(true, "Enter"); return setTimeout(function () { tasto(false, "Enter"); }, 60); }
    if (NFCHost.scuola && NFCHost.scuola()) { NFCHost.tocca(x, y); return; }
    if (!s) return;
    function conferma() { tasto(true, "Enter"); setTimeout(function () { tasto(false, "Enter"); }, 60); }
    if (s.fase === 0) {
      var n = HyperScelta.cella(x, y), chi = s.ok[0] ? 1 : 0;
      if (n < 0 || n >= TUTTI.length || s.ok[chi]) return;
      if (s.c[chi] === n) conferma(); else NFCHost._altera(function (q) { q.c.c[chi] = n; });
    } else if (s.fase === 3) {
      var l = HyperScelta.livello(x, y);
      if (!l) return;
      if (s.liv === l) conferma(); else NFCHost._altera(function (q) { q.c.liv = l; });
    } else if (s.fase === 4) {
      if (Date.now() - strisciato < 400) return;
      var a = HyperScelta.arena(x, y, NFC.scene.length);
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
