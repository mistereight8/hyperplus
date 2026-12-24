/* Nutria Fight Club - animazione di apertura di Hyper+ (file di Hyper+, non del gioco).
 * Viaggio nel tempo: dall'anno di oggi, dentro un vortice, fino a una sala giochi del 1991;
 * titolo da cabinato, gettone, schermata VS a pixel con il "modem" che collega i due Mac.
 * Mentre scorre, i due Mac si collegano davvero: la scena finale aspetta che siano pronti tutti e due.
 * Solo disegno: non tocca la partita e non influisce sulla sincronia. JavaScript ES2017 (Safari di Mojave).
 *
 *   var intro = HyperIntro.avvia({ canvas, p1:{nome,personaggio}, p2:{...}, me:1|2, online, fine: function(){} });
 *   intro.pronti();          // i due Mac sono collegati e il gioco è caricato
 *   intro.ritardo(ms);       // ritardo di rete misurato
 *   intro.personaggio(id)    // -> nome del personaggio (facoltativo, dal gioco)
 *   intro.salta();           // tasto premuto: accorcia l'animazione
 */
(function () {
  "use strict";

  // ------------------------------------------------------------------ carattere a pixel 5x7
  var G = {
    A: ".###.#...##...#######...##...##...#", B: "####.#...##...#####.#...##...#####.", C: ".###.#...##....#....#....#...#.###.",
    D: "####.#...##...##...##...##...#####.", E: "######....#....####.#....#....#####", F: "######....#....####.#....#....#....",
    G: ".###.#...##....#.####...##...#.####", H: "#...##...##...#######...##...##...#", I: ".###...#....#....#....#....#...###.",
    J: "..###...#....#....#....##..#..##...", K: "#...##..#.#.#..##...#.#..#..#.#...#", L: "#....#....#....#....#....#....#####",
    M: "#...###.###.#.##.#.##...##...##...#", N: "#...##...###..##.#.##..###...##...#", O: ".###.#...##...##...##...##...#.###.",
    P: "####.#...##...#####.#....#....#....", Q: ".###.#...##...##...##.#.##..#..##.#", R: "####.#...##...#####.#.#..#..#.#...#",
    S: ".#####....#.....###.....#....#####.", T: "#####..#....#....#....#....#....#..", U: "#...##...##...##...##...##...#.###.",
    V: "#...##...##...#.#.#..#.#..#.#...#..", W: "#...##...##...##.#.##.#.##.#.#.#.#.", X: "#...##...#.#.#...#...#.#.#...##...#",
    Y: "#...##...#.#.#...#....#....#....#..", Z: "#####....#...#...#...#...#....#####",
    "0": ".###.#...##..###.#.###..##...#.###.", "1": "..#...##....#....#....#....#...###.", "2": ".###.#...#....#...#...#...#...#####",
    "3": "####.....#....#.###.....#....#####.", "4": "...#...##..#.#.#..#.#####...#....#.", "5": "######....####.....#....##...#.###.",
    "6": ".###.#....#....####.#...##...#.###.", "7": "#####....#...#...#...#....#....#...", "8": ".###.#...##...#.###.#...##...#.###.",
    "9": ".###.#...##...#.####....#....#.###.", " ": "...................................", ".": "................................#..",
    ",": "...........................#...#...", ":": ".......#...................#.......", "!": "..#....#....#....#....#.........#..",
    "?": ".###.#...#....#...#...#.........#..", "-": "...............#####...............", "'": "..#....#...........................",
    "/": "....#....#...#...#...#...#....#....", "+": ".......#....#..#####..#....#.......", "%": "##..###..#...#...#...#...#..###..##",
    "(": "...#...#...#....#....#.....#.....#.", ")": ".#.....#.....#....#....#...#...#...", ">": ".#.....#.....#.....#...#...#...#...",
    "<": "...#...#...#...#.....#.....#.....#.",
    "=": "..........#####.....#####.........."
  };
  function pulisci(s) {
    s = String(s).toUpperCase();
    try { s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) { /* senza accenti */ }
    return s;
  }
  function larghezza(s, k) { return pulisci(s).length * 6 * k - k; }
  function scrivi(c, s, x, y, k, col, allinea) {
    s = pulisci(s);
    if (allinea === "centro") x -= larghezza(s, k) / 2;
    else if (allinea === "destra") x -= larghezza(s, k);
    c.fillStyle = col;
    for (var i = 0; i < s.length; i++) {
      var g = G[s[i]] || G[" "];
      for (var p = 0; p < 35 && p < g.length; p++) if (g[p] === "#") c.fillRect(Math.round(x + (p % 5) * k), Math.round(y + ((p / 5) | 0) * k), k, k);
      x += 6 * k;
    }
  }
  function celle(s, x, y, k, allinea) {          // posizioni dei "pixel" di una scritta
    s = pulisci(s);
    if (allinea === "centro") x -= larghezza(s, k) / 2;
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var g = G[s[i]] || G[" "];
      for (var p = 0; p < 35; p++) if (g[p] === "#") out.push([Math.round(x + (p % 5) * k), Math.round(y + ((p / 5) | 0) * k), i, p]);
      x += 6 * k;
    }
    return out;
  }
  function scriviOmbra(c, s, x, y, k, col, ombra, allinea) { scrivi(c, s, x + k, y + k, k, ombra, allinea); scrivi(c, s, x, y, k, col, allinea); }

  // ------------------------------------------------------------------ suoni sintetizzati (facoltativi)
  var AC = null;
  function audio() {
    if (AC) return AC;
    try { var K = window.AudioContext || window.webkitAudioContext; AC = new K(); } catch (e) { AC = null; }
    return AC;
  }
  function tono(freq, dur, tipo, vol, a, fineFreq) {
    var c = audio(); if (!c) return;
    try {
      if (c.state === "suspended") c.resume();
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (a || 0);
      o.type = tipo || "square"; o.frequency.setValueAtTime(freq, t);
      if (fineFreq) o.frequency.exponentialRampToValueAtTime(fineFreq, t + dur);
      g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* senza suono */ }
  }
  function rumore(dur, vol, a, passa) {
    var c = audio(); if (!c) return;
    try {
      var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      var s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), t = c.currentTime + (a || 0);
      f.type = "bandpass"; f.frequency.value = passa || 1800;
      s.buffer = b; g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
    } catch (e) { /* senza suono */ }
  }
  var suoni = {
    glitch: function () { rumore(0.25, 0.06, 0, 3000); tono(90, 0.25, "sawtooth", 0.05); },
    vortice: function () { tono(900, 2.9, "sawtooth", 0.045, 0, 55); tono(1350, 2.9, "sine", 0.03, 0, 80); rumore(3.0, 0.03, 0, 500); },
    lampo: function () { rumore(0.6, 0.09, 0, 900); tono(60, 0.7, "sine", 0.18, 0, 30); },
    logo: function () { tono(220, 0.12, "square", 0.06); tono(330, 0.12, "square", 0.06, 0.12); tono(440, 0.12, "square", 0.06, 0.24); tono(880, 0.35, "square", 0.06, 0.36); },
    gettone: function () { tono(1975, 0.08, "square", 0.06); tono(2637, 0.4, "square", 0.06, 0.08); },
    vs: function () { rumore(0.35, 0.1, 0, 400); tono(110, 0.5, "square", 0.08, 0, 55); },
    modem: function () {
      var f = [697, 1209, 770, 1336, 852, 1477, 941, 1209, 697, 1336];
      for (var i = 0; i < f.length; i++) tono(f[i], 0.07, "sine", 0.05, i * 0.09);
      tono(2100, 0.5, "sine", 0.04, 1.1); tono(1200, 0.3, "square", 0.025, 1.65, 2400); rumore(0.7, 0.04, 1.95, 2600);
    },
    via: function () { tono(523, 0.12, "square", 0.07); tono(659, 0.12, "square", 0.07, 0.12); tono(784, 0.12, "square", 0.07, 0.24); tono(1046, 0.5, "square", 0.08, 0.36); },
    sangue: function () {
      tono(70, 0.6, "sine", 0.22, 0, 32); rumore(0.45, 0.12, 0, 320);
      for (var i = 0; i < 7; i++) rumore(0.06, 0.07, 0.12 + i * 0.07 + Math.random() * 0.04, 1200 + Math.random() * 2400);
      rumore(0.9, 0.05, 0.35, 180);
    }
  };

  // ------------------------------------------------------------------ utilità
  function lim(x, a, b) { return x < a ? a : x > b ? b : x; }
  function fase(t, a, b) { return lim((t - a) / (b - a), 0, 1); }
  function esci(x) { return 1 - Math.pow(1 - x, 3); }
  function rimbalzo(x) { var c = 1.70158 * 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }

  // ------------------------------------------------------------------ animazione
  function avvia(o) {
    var cv = o.canvas, c = cv.getContext("2d");
    var W = 480, H = 270;                                    // schermo "1991": bassa risoluzione, ingrandita a pixel
    var lo = document.createElement("canvas"); lo.width = W; lo.height = H;
    var l = lo.getContext("2d");
    var anno = new Date().getFullYear(), ARRIVO = 1991;
    var online = !!o.online, me = o.me || 1, altro = (me === 1 ? o.p2 : o.p1) || { nome: "?" };
    var t0 = 0, ora = 0, pronto = false, tPronto = -1, tVia = -1, finito = false, ping = -1, salto = 0;
    var suonati = {}, stelle = [], i;
    for (i = 0; i < 70; i++) stelle.push([Math.random() * W, Math.random() * H * 0.55, Math.random()]);
    var nomiPers = { 1: "", 2: "" };

    // momenti della scena (secondi)
    var T = { glitch: 0.8, vortice: 3.9, lampo: 4.15, titolo: 6.9, minVS: online ? 9.4 : 7.9 };

    // ritratti: ritratto.png del personaggio, altrimenti la posa; ridotti a pixel
    var ritr = { 1: null, 2: null };
    function carica(n, id) {
      if (!id) return;
      var prove = ["personaggi/" + id + "/ritratto.png", "personaggi/" + id + "/posa.png", "personaggi/" + id + "/parti/posa.png"];
      (function prova(k) {
        if (k >= prove.length) return;
        var im = new Image();
        im.onload = function () { ritr[n] = pixel(im, 74); };
        im.onerror = function () { prova(k + 1); };
        im.src = prove[k];
      })(0);
    }
    function pixel(im, alt) {                                   // immagine ridotta a "alt" pixel di altezza
      var r = alt / im.height, w = Math.max(1, Math.round(im.width * r)), h = alt;
      var x = document.createElement("canvas"); x.width = w; x.height = h;
      var xc = x.getContext("2d"); xc.imageSmoothingEnabled = true; xc.drawImage(im, 0, 0, w, h);
      return x;
    }
    carica(1, o.p1 && o.p1.personaggio); carica(2, o.p2 && o.p2.personaggio);

    function suona(k) { if (!suonati[k]) { suonati[k] = 1; suoni[k](); } }
    function dimensiona() {
      var w = Math.max(1, cv.clientWidth || innerWidth), h = Math.max(1, cv.clientHeight || innerHeight);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    }

    // ---------------- 1: oggi, con il segnale che si guasta
    function disegnaOggi(t) {
      var w = cv.width, h = cv.height, k = fase(t, 0.15, T.glitch);
      c.fillStyle = "#0b0d12"; c.fillRect(0, 0, w, h);
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "200 " + Math.round(h * 0.22) + "px -apple-system, 'Helvetica Neue', Arial, sans-serif";
      c.fillStyle = "#f2f2f2"; c.fillText(String(anno), w / 2, h * 0.47);
      c.font = "500 " + Math.round(h * 0.03) + "px -apple-system, 'Helvetica Neue', Arial, sans-serif";
      c.fillStyle = "#8a8f99"; c.fillText("Hyper+  ·  Nutria Fight Club", w / 2, h * 0.64);
      if (k > 0) {                                                    // strisce spostate e colori separati
        suona("glitch");
        var n = 4 + Math.floor(k * 14);
        for (var j = 0; j < n; j++) {
          var y = Math.random() * h, hh = 4 + Math.random() * h * 0.06 * k, dx = (Math.random() - 0.5) * w * 0.12 * k;
          try { c.drawImage(cv, 0, y, w, hh, dx, y, w, hh); } catch (e) { /* */ }
        }
        c.globalCompositeOperation = "lighter";
        c.fillStyle = "rgba(255,0,80," + (0.25 * k) + ")"; c.fillRect(-k * 12, 0, w, h);
        c.fillStyle = "rgba(0,200,255," + (0.25 * k) + ")"; c.fillRect(k * 12, 0, w, h);
        c.globalCompositeOperation = "source-over";
      }
    }

    // ---------------- 2: il vortice della macchina del tempo
    function disegnaVortice(t) {
      var w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, R = Math.max(w, h);
      var k = fase(t, T.glitch, T.vortice), v = 1 + k * 7;           // accelera
      suona("vortice");
      c.fillStyle = "#020008"; c.fillRect(0, 0, w, h);
      c.save(); c.translate(cx, cy); c.rotate(-t * (0.6 + k * 2.2));
      c.globalCompositeOperation = "lighter";
      // anelli che arrivano verso chi guarda
      for (var j = 0; j < 26; j++) {
        var z = ((j / 26) - t * 0.35 * v) % 1; if (z < 0) z += 1;
        var r = R * 0.02 / (z + 0.02), hue = (j * 23 + t * 160) % 360;
        c.strokeStyle = "hsla(" + hue + ",100%,60%," + (0.15 + 0.6 * (1 - z)) + ")";
        c.lineWidth = Math.max(1, 14 * (1 - z));
        c.beginPath();
        for (var a = 0; a <= 6; a++) {                                // esagoni ruotati
          var ang = a / 6 * Math.PI * 2 + z * 3;
          var px = Math.cos(ang) * r, py = Math.sin(ang) * r;
          if (a === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.stroke();
      }
      // scie a spirale
      for (var s = 0; s < 64; s++) {
        var base = s / 64 * Math.PI * 2, z1 = ((s * 0.137) - t * 0.9 * v) % 1; if (z1 < 0) z1 += 1;
        var r1 = R * 0.03 / (z1 + 0.03), r2 = r1 * (1.25 + k), tw = 0.5;
        c.strokeStyle = s % 2 ? "rgba(0,240,255,0.55)" : "rgba(255,40,200,0.55)";
        c.lineWidth = 2 + 3 * (1 - z1);
        c.beginPath();
        c.moveTo(Math.cos(base + z1 * tw) * r1, Math.sin(base + z1 * tw) * r1);
        c.lineTo(Math.cos(base + z1 * tw + 0.25) * r2, Math.sin(base + z1 * tw + 0.25) * r2);
        c.stroke();
      }
      c.restore();
      // cuore luminoso
      var g = c.createRadialGradient(cx, cy, 0, cx, cy, R * (0.08 + k * 0.25));
      g.addColorStop(0, "rgba(255,255,255," + (0.6 + 0.4 * k) + ")"); g.addColorStop(0.4, "rgba(150,120,255,0.35)"); g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "source-over";
      // orologio che gira all'indietro e anno che scende
      var a2 = fase(t, T.glitch + 0.2, T.vortice - 0.25), y = Math.round(anno - (anno - ARRIVO) * esci(a2));
      var fs = Math.round(h * 0.2), sh = (Math.random() - 0.5) * 10 * k;
      c.save(); c.translate(cx, cy);
      c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = Math.max(2, h * 0.006);
      c.beginPath(); c.arc(0, 0, h * 0.3, 0, Math.PI * 2); c.stroke();
      for (var m = 0; m < 12; m++) { var am = m / 12 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(am) * h * 0.27, Math.sin(am) * h * 0.27); c.lineTo(Math.cos(am) * h * 0.3, Math.sin(am) * h * 0.3); c.stroke(); }
      var ah = -t * 9 * v, am2 = -t * 40 * v;
      c.lineWidth = Math.max(3, h * 0.012); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ah) * h * 0.15, Math.sin(ah) * h * 0.15); c.stroke();
      c.lineWidth = Math.max(2, h * 0.007); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(am2) * h * 0.25, Math.sin(am2) * h * 0.25); c.stroke();
      c.restore();
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "900 " + fs + "px 'Arial Black', Impact, Arial, sans-serif";
      c.lineWidth = fs * 0.08; c.strokeStyle = "#1a0030"; c.strokeText(String(y), cx + sh, cy + sh);
      c.fillStyle = "#fff"; c.fillText(String(y), cx + sh, cy + sh);
      c.font = "900 " + Math.round(h * 0.045) + "px 'Arial Black', Impact, Arial, sans-serif";
      c.fillStyle = "#00f0ff"; c.fillText("VIAGGIO NEL TEMPO", cx, cy + h * 0.21);
      if (k > 0.82) { c.fillStyle = "rgba(255,255,255," + ((k - 0.82) / 0.18) + ")"; c.fillRect(0, 0, w, h); }
    }

    // ---------------- 3: arrivo nel 1991, sfondo synthwave
    function cielo(t, scuro) {
      var g = l.createLinearGradient(0, 0, 0, H * 0.62);
      g.addColorStop(0, "#12002b"); g.addColorStop(0.55, "#5a0a6b"); g.addColorStop(0.85, "#ff3d7f"); g.addColorStop(1, "#ffb347");
      l.fillStyle = g; l.fillRect(0, 0, W, H);
      for (var j = 0; j < stelle.length; j++) {
        var s = stelle[j]; if ((Math.sin(t * 3 + s[2] * 20) + 1) * 0.5 > 0.3) { l.fillStyle = s[2] > 0.7 ? "#fff" : "#b9a6ff"; l.fillRect(s[0] | 0, s[1] | 0, 1, 1); }
      }
      // sole a righe
      var sx = W / 2, sy = H * 0.6, sr = 54;
      var gs = l.createLinearGradient(0, sy - sr, 0, sy);
      gs.addColorStop(0, "#fff36b"); gs.addColorStop(1, "#ff2d95");
      l.fillStyle = gs;
      for (var yy = -sr; yy < 0; yy++) {
        var gap = yy > -sr * 0.55 && ((yy + 200 + Math.floor(t * 8)) % 7) < 2 + Math.floor((yy + sr) / 14);
        if (gap) continue;
        var half = Math.sqrt(sr * sr - yy * yy);
        l.fillRect(Math.round(sx - half), sy + yy, Math.round(half * 2), 1);
      }
      // montagne
      l.fillStyle = "#1b0533";
      l.beginPath(); l.moveTo(0, H * 0.62);
      var pk = [0, 0.56, 0.07, 0.5, 0.15, 0.57, 0.24, 0.47, 0.33, 0.58, 0.41, 0.52, 0.5, 0.6, 0.6, 0.5, 0.7, 0.56, 0.79, 0.46, 0.88, 0.55, 1, 0.5];
      for (var p = 0; p < pk.length; p += 2) l.lineTo(pk[p] * W, pk[p + 1] * H + 4);
      l.lineTo(W, H * 0.62); l.fill();
      // griglia al neon
      var oy = H * 0.62;
      l.fillStyle = "#0a0016"; l.fillRect(0, oy, W, H - oy);
      l.strokeStyle = "#ff2bd6"; l.lineWidth = 1;
      for (var q = -14; q <= 14; q++) { l.beginPath(); l.moveTo(W / 2 + q * 8, oy); l.lineTo(W / 2 + q * 60, H); l.stroke(); }
      var sc = (t * 0.9) % 1;
      for (var r = 0; r < 12; r++) { var zz = (r + sc) / 12, yl = oy + (H - oy) * zz * zz; l.strokeStyle = "rgba(0,240,255," + (0.3 + zz * 0.7) + ")"; l.beginPath(); l.moveTo(0, Math.round(yl) + 0.5); l.lineTo(W, Math.round(yl) + 0.5); l.stroke(); }
      if (scuro) { l.fillStyle = "rgba(5,0,15," + scuro + ")"; l.fillRect(0, 0, W, H); }
    }
    function logo(t, y0) {
      var dr = rimbalzo(fase(t, T.lampo + 0.25, T.lampo + 1.05)), y = Math.round(-60 + (y0 + 60) * dr);
      if (t > T.lampo + 0.6) suona("logo");
      var tmp = document.createElement("canvas"); tmp.width = W; tmp.height = 60;
      var tc = tmp.getContext("2d");
      scrivi(tc, "NUTRIA", W / 2, 2, 5, "#fff", "centro");
      scrivi(tc, "FIGHT CLUB", W / 2, 41, 2, "#fff", "centro");
      tc.globalCompositeOperation = "source-in";
      var gg = tc.createLinearGradient(0, 0, 0, 60);
      gg.addColorStop(0, "#e8f7ff"); gg.addColorStop(0.45, "#7fb7ff"); gg.addColorStop(0.5, "#2a1a5e"); gg.addColorStop(0.62, "#ffd36b"); gg.addColorStop(1, "#ff7b2e");
      tc.fillStyle = gg; tc.fillRect(0, 0, W, 60);
      var lx = ((t - T.lampo) * 220) % (W * 2) - W * 0.3;             // riflesso che passa (solo sulle lettere)
      tc.globalCompositeOperation = "source-atop";
      tc.fillStyle = "rgba(255,255,255,0.85)"; tc.beginPath(); tc.moveTo(lx, 0); tc.lineTo(lx + 14, 0); tc.lineTo(lx - 10, 60); tc.lineTo(lx - 24, 60); tc.fill();
      scrivi(l, "NUTRIA", W / 2 + 3, y + 5, 5, "#14002e", "centro");            // ombra
      scrivi(l, "FIGHT CLUB", W / 2 + 2, y + 43, 2, "#14002e", "centro");
      l.drawImage(tmp, 0, y);
    }
    function disegnaTitolo(t) {
      cielo(t, 0);
      logo(t, 52);
      var k = t - T.lampo;
      if (k > 1.2) scriviOmbra(l, online ? "SFIDA IN RETE" : "ALLENAMENTO", W / 2, 128, 2, "#00f0ff", "#14002e", "centro");
      if (online) {
        var tg = T.lampo + 1.9;
        if (t < tg + 0.5) { if (Math.floor(t * 3) % 2 === 0 && k > 1.3) scriviOmbra(l, "INSERISCI GETTONE", W / 2, 160, 2, "#fff36b", "#14002e", "centro"); }
        // moneta che cade nella fessura
        var cy = 140 + Math.min(1, fase(t, tg - 0.4, tg)) * 52;
        if (t > tg - 0.4 && t < tg + 0.05) moneta(W / 2, cy, t);
        l.fillStyle = "#222"; l.fillRect(W / 2 - 10, 194, 20, 4); l.fillStyle = "#ff3d3d"; l.fillRect(W / 2 - 12, 192, 24, 2);
        if (t >= tg) {
          suona("gettone");
          scriviOmbra(l, "GETTONE IN PALIO: 1", W / 2, 208, 2, "#fff36b", "#14002e", "centro");
          scrivi(l, "CREDITI 01", W - 8, 6, 1, "#fff", "destra");
        }
      } else if (k > 1.6) scriviOmbra(l, "1 GIOCATORE", W / 2, 170, 2, "#fff36b", "#14002e", "centro");
      scrivi(l, "(C) " + ARRIVO + " SIGNOROTTO+PARTNERS", W / 2, H - 12, 1, "#c9a8ff", "centro");
    }
    function moneta(x, y, t) {
      var lw = Math.max(1, Math.round(Math.abs(Math.cos(t * 14)) * 9));
      l.fillStyle = "#8a5a00"; l.fillRect(x - lw - 1, y - 9, lw * 2 + 2, 18);
      l.fillStyle = "#ffd23a"; l.fillRect(x - lw, y - 8, lw * 2, 16);
      l.fillStyle = "#fff6b0"; if (lw > 3) l.fillRect(x - lw + 2, y - 6, 2, 10);
    }

    // ---------------- 4: schermata VS e "modem"
    function riquadro(n, x, colore, t, entra) {
      var y = 46, w = 120, h = 104, dx = Math.round((1 - esci(entra)) * (n === 1 ? -220 : 220));
      x += dx;
      l.fillStyle = colore; l.fillRect(x - 3, y - 3, w + 6, h + 6);
      l.fillStyle = "#0b0420"; l.fillRect(x, y, w, h);
      var im = ritr[n];
      if (im) {
        l.save(); l.beginPath(); l.rect(x, y, w, h); l.clip();
        var s = Math.min(1.35, (h + 18) / im.height), iw = im.width * s, ih = im.height * s;
        l.imageSmoothingEnabled = false;
        if (n === 2) { l.translate(x + w, 0); l.scale(-1, 1); l.drawImage(im, Math.round((w - iw) / 2), y + h - ih + 10, iw, ih); }
        else l.drawImage(im, Math.round(x + (w - iw) / 2), y + h - ih + 10, iw, ih);
        l.restore();
      } else {                                                          // senza ritratto: sagoma di nutria
        l.fillStyle = colore; var cx = x + w / 2;
        l.fillRect(cx - 26, y + 34, 52, 44); l.fillRect(cx - 30, y + 30, 10, 10); l.fillRect(cx + 20, y + 30, 10, 10);
        l.fillRect(cx - 34, y + 78, 68, 26); l.fillStyle = "#fff"; l.fillRect(cx - 6, y + 64, 5, 9); l.fillRect(cx + 1, y + 64, 5, 9);
        l.fillStyle = "#0b0420"; l.fillRect(cx - 14, y + 48, 6, 6); l.fillRect(cx + 8, y + 48, 6, 6);
      }
      var p = n === 1 ? o.p1 : o.p2, nome = (p && p.nome) || (n === 1 ? "P1" : "P2");
      scriviOmbra(l, nome.slice(0, 12), x + w / 2, y + h + 9, 2, "#fff", "#14002e", "centro");
      var pers = nomiPers[n] || "";
      if (pers) scrivi(l, pers.slice(0, 22), x + w / 2, y + h + 28, 1, colore, "centro");
      scrivi(l, n === 1 ? "1P" : "2P", x + 4, y + 4, 1, colore);
      if ((online && n === me) || (!online && n === 1)) { if (Math.floor(t * 4) % 2) scriviOmbra(l, "TU", x + w - 4, y + 4, 1, "#fff36b", "#000", "destra"); }
    }
    function disegnaVS(t) {
      cielo(t, 0.55);
      var k = t - T.titolo, entra = fase(t, T.titolo, T.titolo + 0.45);
      if (!nomiPers[1] && o.personaggio) { nomiPers[1] = o.personaggio(o.p1 && o.p1.personaggio) || ""; nomiPers[2] = o.personaggio(o.p2 && o.p2.personaggio) || ""; }
      riquadro(1, 34, "#38e8ff", t, entra);
      riquadro(2, W - 34 - 120, "#ff8a3d", t, entra);
      // VS che si schianta
      if (k > 0.45) {
        suona("vs");
        var sc = Math.max(1, 4 - (k - 0.45) * 14), jit = k < 0.9 ? (Math.random() - 0.5) * 6 : 0;
        var col = Math.floor(t * 8) % 2 ? "#fff36b" : "#ff3d3d";
        var kk = Math.round(5 * sc);
        scriviOmbra(l, "VS", W / 2 + jit, 82 - kk * 3 + jit, kk, col, "#14002e", "centro");
        // fulmini
        if (Math.random() < 0.5) {
          l.strokeStyle = "#e6f6ff"; l.lineWidth = 1; l.beginPath();
          var fx = W / 2 + (Math.random() - 0.5) * 60, fy = 30; l.moveTo(fx, fy);
          for (var j = 0; j < 6; j++) { fx += (Math.random() - 0.5) * 22; fy += 14; l.lineTo(fx, fy); }
          l.stroke();
        }
      }
      // pannello del modem
      if (k > 0.9) {
        var by = 206; l.fillStyle = "rgba(5,0,18,0.85)"; l.fillRect(28, by, W - 56, 50);
        l.strokeStyle = "#00f0ff"; l.strokeRect(28.5, by + 0.5, W - 57, 49);
        var righe;
        if (online) {
          suona("modem");
          var nomeAltro = (altro.nome || "COLLEGA");
          var fr = ["COMPONGO IL NUMERO DI " + nomeAltro + "...", "HANDSHAKE A 56K IN CORSO...", "LUCIDO GLI INCISIVI...", "ALLONTANO I CIGNI DELLA RESTERA...",
            "SINCRONIZZO I BAFFI...", "CONTROLLO CHE IL GETTONE SIA VERO...", nomeAltro + " STA CERCANDO LE CIABATTE..."];
          var idx = Math.min(fr.length - 1, Math.floor((k - 0.9) / 1.1));
          righe = pronto && t > T.minVS ? "CONNESSO!" + (ping >= 0 ? "  RITARDO " + ping + " MS" : "") : fr[idx];
          if (!pronto && k > 9) righe = fr[3 + (Math.floor(k / 1.4) % 4)];
        } else {
          var d = ["FACILE", "NORMALE", "DIFFICILE"][(o.difficolta || 2) - 1] || "NORMALE";
          righe = pronto && t > T.minVS ? "AVVERSARIO PRONTO. LIVELLO " + d : "ACCENDO IL COMPUTER AVVERSARIO...";
        }
        scrivi(l, righe.slice(0, 44), 38, by + 9, 1, "#00f0ff");
        // barre di segnale
        var tacche = pronto && t > T.minVS ? 10 : Math.floor(((k * 5) % 11));
        for (var b = 0; b < 10; b++) { l.fillStyle = b < tacche ? (b < 7 ? "#39ff6a" : "#fff36b") : "#24204a"; l.fillRect(38 + b * 9, by + 24, 7, 14); }
        scrivi(l, online ? "MAC 1P <====> MAC 2P" : "MAC <====> CPU", W - 38, by + 28, 1, "#c9a8ff", "destra");
        if (Math.floor(t * 2) % 2) l.fillStyle = "#ff3d3d", l.fillRect(W - 40, by + 9, 4, 4);
      }
      if (tVia > 0) {
        suona("via");
        var kv = t - tVia, aperta = Math.min(1, kv / 0.15);
        l.fillStyle = "rgba(10,0,24,0.88)"; l.fillRect(0, 112 - 22 * aperta, W, 44 * aperta);     // fascia da cabinato
        l.fillStyle = "#ff2d95"; l.fillRect(0, 112 - 22 * aperta, W, 2); l.fillRect(0, 110 + 22 * aperta, W, 2);
        if (kv < 0.5) scriviOmbra(l, "PRONTI?", W / 2, 98, 4, "#fff", "#14002e", "centro");
        else if (kv < SANGUE) { if (Math.floor(t * 10) % 2 === 0 || kv > 0.9) scriviOmbra(l, "COMBATTETE!", W / 2, 98, 4, "#fff36b", "#ff2d95", "centro"); }
        else sangue(kv - SANGUE);
      }
    }

    // ---------------- la scritta diventa sangue: cola, si sgretola, lo schermo va al nero
    var SANGUE = 1.35, DURATA_SANGUE = 1.9, pezzi = null, gocce = null, schizzi = null;
    function preparaSangue() {
      var K = 4, cel = celle("COMBATTETE!", W / 2, 98, K, "centro"), mappa = {};
      for (var i = 0; i < cel.length; i++) mappa[cel[i][0] + "," + cel[i][1]] = 1;
      pezzi = []; gocce = []; schizzi = [];
      for (i = 0; i < cel.length; i++) {
        var x = cel[i][0], y = cel[i][1];
        pezzi.push({ x: x, y: y, via: 0.45 + (x - 90) / 300 * 0.45 + Math.random() * 0.2,      // si stacca da sinistra a destra
          vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 70, r: Math.random() });
        if (!mappa[x + "," + (y + K)] && Math.random() < 0.55)                            // sotto non c'è altro: cola
          gocce.push({ x: x + 1 + Math.floor(Math.random() * 2), y: y + K, da: Math.random() * 0.3, v: 26 + Math.random() * 60, max: 18 + Math.random() * 90, w: Math.random() < 0.35 ? 2 : 1 });
      }
      for (i = 0; i < 46; i++) {                                                            // schizzi
        var p = cel[Math.floor(Math.random() * cel.length)];
        schizzi.push({ x: p[0], y: p[1], vx: (Math.random() - 0.5) * 420, vy: -60 - Math.random() * 220, da: 0.4 + Math.random() * 0.35, s: Math.random() < 0.3 ? 2 : 1 });
      }
    }
    function sangue(k) {
      if (!pezzi) preparaSangue();
      if (k > 0.05) suona("sangue");
      var G2 = 620;
      // la scena sparisce nel buio
      l.fillStyle = "rgba(0,0,0," + (0.93 * fase(k, 0.15, 0.9)) + ")"; l.fillRect(0, 0, W, H);
      if (k < 0.12) { l.fillStyle = "rgba(255,0,20," + (0.35 * (1 - k / 0.12)) + ")"; l.fillRect(0, 0, W, H); }   // lampo rosso
      var rosso = fase(k, 0, 0.3);
      // colate (attaccate alle lettere finché non si staccano)
      for (var i = 0; i < gocce.length; i++) {
        var g = gocce[i], dt = k - g.da; if (dt <= 0) continue;
        var len = Math.min(g.max, g.v * Math.pow(dt, 1.25));
        l.fillStyle = "#7a000c"; l.fillRect(g.x, g.y, g.w, Math.round(len));
        l.fillStyle = "#c4001a"; l.fillRect(g.x - (g.w > 1 ? 0 : 0), g.y + Math.round(len), g.w + 1, 2);
      }
      // pezzi delle lettere
      for (i = 0; i < pezzi.length; i++) {
        var p = pezzi[i], x = p.x, y = p.y, a = 1;
        var col = rosso < 1 ? (rosso < 0.5 ? "#ff6a3d" : "#e0001e") : (p.r < 0.25 ? "#ff2a3a" : p.r < 0.7 ? "#b00012" : "#7a000c");
        if (k > p.via) {
          var d = k - p.via;
          x += p.vx * d; y += p.vy * d + 0.5 * G2 * d * d;
          a = Math.max(0, 1 - d / 1.1);
          if (y > H) continue;
        }
        l.globalAlpha = a; l.fillStyle = col; l.fillRect(Math.round(x), Math.round(y), 4, 4);
        if (k <= p.via) { l.fillStyle = "rgba(255,255,255,0.25)"; l.fillRect(Math.round(x), Math.round(y), 1, 1); }
      }
      l.globalAlpha = 1;
      for (i = 0; i < schizzi.length; i++) {
        var sz = schizzi[i], ds = k - sz.da; if (ds <= 0) continue;
        var sx = sz.x + sz.vx * ds, sy = sz.y + sz.vy * ds + 0.5 * G2 * ds * ds;
        if (sy > H) continue;
        l.fillStyle = ds < 0.15 ? "#ff2a3a" : "#9a0010"; l.fillRect(Math.round(sx), Math.round(sy), sz.s, sz.s);
      }
      // ultimo istante: nero pieno
      if (k > DURATA_SANGUE - 0.35) { l.fillStyle = "rgba(0,0,0," + fase(k, DURATA_SANGUE - 0.35, DURATA_SANGUE) + ")"; l.fillRect(0, 0, W, H); }
    }

    // ---------------- effetto tubo catodico e spegnimento
    function mostraLo(spegni) {
      var w = cv.width, h = cv.height, s = Math.min(w / W, h / H), dw = W * s, dh = H * s, x = (w - dw) / 2, y = (h - dh) / 2;
      c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
      c.imageSmoothingEnabled = false;
      if (spegni > 0) {                                                 // si chiude a riga, poi a punto
        var sy = Math.max(0.004, 1 - fase(spegni, 0, 0.6)), sx = spegni > 0.6 ? Math.max(0, 1 - fase(spegni, 0.6, 0.9)) : 1;
        c.save(); c.translate(w / 2, h / 2); c.scale(sx, sy); c.drawImage(lo, -dw / 2, -dh / 2, dw, dh); c.restore();
        c.fillStyle = "rgba(255,255,255," + (0.6 * fase(spegni, 0.4, 0.8)) + ")"; c.fillRect(w / 2 - dw * sx / 2, h / 2 - 2, dw * sx, 4);
        return;
      }
      c.drawImage(lo, x, y, dw, dh);
      c.fillStyle = "rgba(0,0,0,0.22)";                                  // righe
      var passo = Math.max(2, Math.round(s));
      for (var yy = y; yy < y + dh; yy += passo * 2) c.fillRect(x, yy, dw, passo);
      var g = c.createRadialGradient(w / 2, h / 2, Math.min(dw, dh) * 0.35, w / 2, h / 2, Math.max(dw, dh) * 0.75);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.65)");
      c.fillStyle = g; c.fillRect(x, y, dw, dh);
      if (Math.random() < 0.06) { c.fillStyle = "rgba(255,255,255,0.03)"; c.fillRect(x, y, dw, dh); }
    }

    function giro(ts) {
      if (finito) return;
      if (!t0) t0 = ts;
      ora = (ts - t0) / 1000 + salto;
      var t = ora;
      dimensiona();
      if (pronto && tVia < 0 && t > T.minVS) tVia = t;
      if (t < T.glitch) disegnaOggi(t);
      else if (t < T.vortice) disegnaVortice(t);
      else {
        if (t < T.lampo + 0.05) suona("lampo");
        if (t < T.titolo) disegnaTitolo(t); else disegnaVS(t);
        mostraLo(0);
        if (t < T.lampo + 0.35) { c.fillStyle = "rgba(255,255,255," + (1 - fase(t, T.vortice, T.lampo + 0.35)) + ")"; c.fillRect(0, 0, cv.width, cv.height); }
        if (tVia > 0 && t - tVia > SANGUE + DURATA_SANGUE) { finito = true; c.fillStyle = "#000"; c.fillRect(0, 0, cv.width, cv.height); if (o.fine) o.fine(); return; }
      }
      requestAnimationFrame(giro);
    }
    requestAnimationFrame(giro);

    return {
      pronti: function () { pronto = true; },
      ritardo: function (ms) { ping = Math.round(ms); },
      salta: function () {                     // un tasto: si salta al VS (in allenamento anche al via)
        if (ora < T.titolo) salto += T.titolo - ora;
        else if (!online && pronto && tVia < 0) tVia = ora;
      },
      finita: function () { return finito; }
    };
  }

  window.HyperIntro = { avvia: avvia };
})();
