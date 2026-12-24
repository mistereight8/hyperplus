/* Nutria Fight Club - animazione di apertura di Hyper+ (file di Hyper+, non del gioco).
 * Griglia stile Tron con le due moto di luce (una per giocatore) nell'anno di oggi; le scie si incontrano e aprono
 * il vortice del tempo: gli anni scendono fino al 1990. Botto di luce, arrivo nel 1990, COMBATTETE! che si sgretola
 * in sangue; poi tocca al gioco (sigla e partita). Mentre scorre, i due Mac si collegano davvero: il botto di luce
 * aspetta che siano pronti tutti e due (intanto il vortice continua a girare sul 1990).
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
    J: "....#....#....#....##...##...#.###.", K: "#...##..#.#.#..##...#.#..#..#.#...#", L: "#....#....#....#....#....#....#####",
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
  var AC = null, zittiti = false;
  function audio() {
    if (zittiti) return null;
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
    tron: function () { tono(55, 3.2, "sawtooth", 0.035); tono(110, 3.2, "sine", 0.03); tono(220, 1.2, "sawtooth", 0.025, 0.2, 660); tono(260, 1.2, "sawtooth", 0.025, 0.25, 780); },
    curva: function () { tono(700, 0.18, "sawtooth", 0.03, 0, 300); },
    incontro: function () { rumore(0.5, 0.07, 0, 2500); tono(1200, 0.6, "sine", 0.05, 0, 200); },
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
    var W = 480, H = 270;                                    // schermo del 1990: bassa risoluzione, ingrandita a pixel
    var lo = document.createElement("canvas"); lo.width = W; lo.height = H;
    var l = lo.getContext("2d");
    var anno = new Date().getFullYear(), ARRIVO = 1990;
    var online = !!o.online, me = o.me || 1;
    var t0 = 0, ora = 0, pronto = false, tLampo = -1, finito = false, salto = 0, tr = null, trc = null;
    var suonati = {}, stelle = [], i;
    for (i = 0; i < 70; i++) stelle.push([Math.random() * W, Math.random() * H * 0.55, Math.random()]);
    var nome1 = ((o.p1 && o.p1.nome) || "1P"), nome2 = ((o.p2 && o.p2.nome) || (online ? "2P" : "CPU"));
    if (!online) nome2 = "CPU";

    // momenti della scena (secondi)
    var T = { tron: 3.2, vortice: 5.9 };
    var BANNER = 1.1, SANGUE_DA = BANNER, DURATA_SANGUE = 1.9;

    function suona(k) { if (!suonati[k]) { suonati[k] = 1; suoni[k](); } }
    function dimensiona() {
      var w = Math.max(1, cv.clientWidth || innerWidth), h = Math.max(1, cv.clientHeight || innerHeight);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    }

    // ---------------- 1: Tron, nell'anno di oggi
    // percorso laterale delle due moto (curve a 90 gradi), in unità di mondo; si incontrano al centro alla fine
    var CURVE1 = [[0, -3.4], [0.75, -3.4], [0.85, -1.2], [1.55, -1.2], [1.65, -2.6], [2.25, -2.6], [2.75, 0]];
    var CURVE2 = [[0, 3.4], [0.55, 3.4], [0.65, 1.7], [1.35, 1.7], [1.45, 3.0], [2.1, 3.0], [2.75, 0]];
    function lato(cur, t) {
      if (t <= cur[0][0]) return cur[0][1];
      for (var j = 1; j < cur.length; j++) if (t <= cur[j][0]) { var a = cur[j - 1], b = cur[j]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }
      return cur[cur.length - 1][1];
    }
    function disegnaTron(t) {
      var w = cv.width, h = cv.height, cx = w / 2, oriz = h * 0.36, f = h * 1.25, camH = 2.4, vel = 9, AV = 4.2;
      suona("tron");
      if ((t > 0.75 && t < 0.8) || (t > 1.55 && t < 1.6)) suona("curva");
      c.fillStyle = "#01030a"; c.fillRect(0, 0, w, h);
      var cielo = c.createLinearGradient(0, 0, 0, oriz);
      cielo.addColorStop(0, "#000"); cielo.addColorStop(1, "#04223a");
      c.fillStyle = cielo; c.fillRect(0, 0, w, oriz);
      var zc = t * vel;                                            // la telecamera avanza
      function px(X, Z) { var z = Z - zc; return z <= 0.2 ? null : [cx + X / z * f * 0.5, oriz + camH / z * f * 0.5, z]; }
      // pavimento a griglia
      c.lineWidth = 1;
      c.globalCompositeOperation = "lighter";
      for (var gx = -30; gx <= 30; gx += 1.5) {
        var a = px(gx, zc + 0.6), b = px(gx, zc + 90);
        c.strokeStyle = "rgba(0,170,255,0.18)"; c.lineWidth = 4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        c.strokeStyle = "rgba(90,220,255,0.55)"; c.lineWidth = 1; c.stroke();
      }
      var primo = Math.ceil(zc / 1.5) * 1.5;
      for (var gz = primo; gz < zc + 90; gz += 1.5) {
        var p = px(-30, gz), q = px(30, gz); if (!p) continue;
        var al = Math.max(0.04, 0.75 - (gz - zc) / 60);
        c.strokeStyle = "rgba(0,170,255," + (al * 0.3) + ")"; c.lineWidth = 4; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
        c.strokeStyle = "rgba(90,220,255," + al + ")"; c.lineWidth = 1; c.stroke();
      }
      c.globalCompositeOperation = "source-over";
      // montagne al neon all'orizzonte
      c.strokeStyle = "rgba(0,220,255,0.8)"; c.lineWidth = 2; c.beginPath();
      var mt = [0, 0, 0.06, -0.05, 0.11, -0.02, 0.18, -0.09, 0.26, -0.03, 0.33, -0.07, 0.4, -0.01, 0.6, -0.01, 0.67, -0.08, 0.74, -0.03, 0.82, -0.1, 0.89, -0.04, 0.95, -0.06, 1, 0];
      for (var mi = 0; mi < mt.length; mi += 2) { var mx = mt[mi] * w, my = oriz + mt[mi + 1] * h; if (mi) c.lineTo(mx, my); else c.moveTo(mx, my); }
      c.stroke();
      c.fillStyle = "rgba(0,220,255,0.9)"; c.fillRect(0, oriz - 1, w, 2);               // orizzonte
      // scie (muri di luce) e moto
      function moto(cur, colore, chiaro, nome) {
        var pts = [], tt;
        for (tt = Math.max(0, t - 2.2); tt <= t; tt += 0.02) { var P = px(lato(cur, tt), tt * vel + AV); if (P) pts.push(P); }
        var testa = px(lato(cur, t), t * vel + AV); if (testa) pts.push(testa);
        if (pts.length < 2) return;
        var hW = 0.75;                                             // altezza del muro
        c.globalCompositeOperation = "lighter";
        c.fillStyle = colore.replace("A", "0.22");
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
        for (var j = 1; j < pts.length; j++) c.lineTo(pts[j][0], pts[j][1]);
        for (j = pts.length - 1; j >= 0; j--) c.lineTo(pts[j][0], pts[j][1] - hW / pts[j][2] * f * 0.5);
        c.closePath(); c.fill();
        c.strokeStyle = colore.replace("A", "0.35"); c.lineWidth = 7;
        c.beginPath(); for (j = 0; j < pts.length; j++) { var y = pts[j][1] - hW / pts[j][2] * f * 0.5; if (j) c.lineTo(pts[j][0], y); else c.moveTo(pts[j][0], y); } c.stroke();
        c.strokeStyle = chiaro; c.lineWidth = 2; c.stroke();
        // la moto: punta luminosa
        var hd = pts[pts.length - 1], s = Math.max(4, 0.7 / hd[2] * f * 0.5);
        var g = c.createRadialGradient(hd[0], hd[1] - s * 0.5, 0, hd[0], hd[1] - s * 0.5, s * 3);
        g.addColorStop(0, "#fff"); g.addColorStop(0.3, chiaro); g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g; c.beginPath(); c.arc(hd[0], hd[1] - s * 0.5, s * 3, 0, Math.PI * 2); c.fill();
        c.globalCompositeOperation = "source-over";
        c.fillStyle = "#fff"; c.fillRect(hd[0] - s * 0.6, hd[1] - s, s * 1.2, s);
        c.font = "700 " + Math.round(Math.max(11, h * 0.024)) + "px -apple-system, 'Helvetica Neue', Arial, sans-serif";
        c.textAlign = "center"; c.fillStyle = chiaro; c.fillText(nome, hd[0], hd[1] - s * 2.4);
      }
      moto(CURVE1, "rgba(0,230,255,A)", "#7ff4ff", nome1);
      moto(CURVE2, "rgba(255,140,40,A)", "#ffc27a", nome2);
      // anno di oggi, in neon sottile
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "200 " + Math.round(h * 0.13) + "px -apple-system, 'Helvetica Neue', Arial, sans-serif";
      c.lineWidth = 6; c.strokeStyle = "rgba(0,200,255,0.25)"; c.strokeText(String(anno), cx, h * 0.18);
      c.lineWidth = 1.5; c.strokeStyle = "#bff8ff"; c.strokeText(String(anno), cx, h * 0.18);
      // le scie si incontrano: si apre il varco
      var k = fase(t, 2.6, T.tron);
      if (k > 0) {
        suona("incontro");
        var P0 = px(0, t * vel + AV) || [cx, oriz + 20], r = k * Math.max(w, h) * 0.25;
        c.globalCompositeOperation = "lighter";
        var gg = c.createRadialGradient(P0[0], P0[1], 0, P0[0], P0[1], Math.max(4, r));
        gg.addColorStop(0, "rgba(255,255,255,1)"); gg.addColorStop(0.5, "rgba(180,120,255," + (0.6 * k) + ")"); gg.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = gg; c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = "source-over";
      }
    }

    // ---------------- 2: il tunnel del tempo, stessi neon di Tron (azzurro, arancione, magenta)
    function neon(px, py, col, largo, fine, alfa) {          // linea doppia: alone largo + filo chiaro
      c.globalAlpha = alfa * 0.25; c.strokeStyle = col; c.lineWidth = largo; c.stroke();
      c.globalAlpha = alfa; c.lineWidth = fine; c.stroke(); c.globalAlpha = 1;
    }
    function disegnaVortice(t) {
      var w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, R = Math.max(w, h);
      var k = fase(t, T.tron - 0.5, T.vortice), v = 1 + k * 6;
      suona("vortice");
      c.fillStyle = "#01030a"; c.fillRect(0, 0, w, h);
      c.save(); c.translate(cx, cy); c.rotate(-t * (0.35 + k * 1.6));
      c.globalCompositeOperation = "lighter";
      // anelli ottagonali del tunnel
      for (var j = 0; j < 30; j++) {
        var z = ((j / 30) - t * 0.42 * v) % 1; if (z < 0) z += 1;
        var r = R * 0.035 / (z + 0.035), col = j % 5 === 0 ? "#ff2bd6" : "#38e8ff";
        c.beginPath();
        for (var a = 0; a <= 8; a++) { var ang = a / 8 * Math.PI * 2 + Math.PI / 8; if (a) c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); else c.moveTo(Math.cos(ang) * r, Math.sin(ang) * r); }
        neon(0, 0, col, Math.max(3, 12 * (1 - z)), Math.max(1, 2.5 * (1 - z)), 0.15 + 0.7 * (1 - z));
      }
      // raggi: la griglia di Tron arrotolata
      for (var sp = 0; sp < 16; sp++) {
        var as = sp / 16 * Math.PI * 2 + Math.PI / 16;
        c.beginPath(); c.moveTo(Math.cos(as) * R * 0.03, Math.sin(as) * R * 0.03); c.lineTo(Math.cos(as) * R, Math.sin(as) * R);
        neon(0, 0, "#38e8ff", 5, 1, 0.35);
      }
      // le due scie delle moto che continuano a spirale dentro il tunnel
      function scia(col, base) {
        c.beginPath();
        for (var u = 0; u <= 1.0001; u += 0.01) {
          var zz = 1 - u, rr = R * 0.03 / (zz * 0.97 + 0.03), aa = base + u * 7 - t * (2 + 3 * k);
          if (u) c.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); else c.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        }
        neon(0, 0, col, 14, 3, 0.9);
      }
      scia("#38e8ff", 0); scia("#ff8a3d", Math.PI);
      c.restore();
      // luce in fondo al tunnel
      var g = c.createRadialGradient(cx, cy, 0, cx, cy, R * (0.06 + k * 0.22));
      g.addColorStop(0, "rgba(255,255,255," + (0.3 + 0.35 * k) + ")"); g.addColorStop(0.45, "rgba(120,200,255,0.2)"); g.addColorStop(1, "rgba(0,0,0,0)");
      c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "source-over";
      // quadrante sottile che gira all'indietro
      c.save(); c.translate(cx, cy);
      c.beginPath(); c.arc(0, 0, h * 0.3, 0, Math.PI * 2); neon(0, 0, "#7ff4ff", 6, 1.2, 0.7);
      for (var m = 0; m < 12; m++) { var am = m / 12 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(am) * h * 0.27, Math.sin(am) * h * 0.27); c.lineTo(Math.cos(am) * h * 0.3, Math.sin(am) * h * 0.3); neon(0, 0, "#7ff4ff", 4, 1.2, 0.7); }
      var ah = -t * 9 * v, am2 = -t * 40 * v;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ah) * h * 0.15, Math.sin(ah) * h * 0.15); neon(0, 0, "#ff8a3d", 8, 2.5, 0.9);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(am2) * h * 0.25, Math.sin(am2) * h * 0.25); neon(0, 0, "#38e8ff", 6, 1.6, 0.9);
      c.restore();
      // anni in neon sottile, come l'anno di Tron
      var a2 = fase(t, T.tron + 0.15, T.vortice - 0.2), y = Math.round(anno - (anno - ARRIVO) * esci(a2));
      var fs = Math.round(h * 0.22), sh = (Math.random() - 0.5) * 8 * k;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "300 " + fs + "px -apple-system, 'Helvetica Neue', Arial, sans-serif";
      c.lineWidth = 14; c.strokeStyle = "rgba(1,3,10,0.8)"; c.strokeText(String(y), cx + sh, cy + sh);
      c.fillStyle = "rgba(1,3,10,0.85)"; c.fillText(String(y), cx + sh, cy + sh);
      c.lineWidth = 9; c.strokeStyle = "rgba(0,200,255,0.35)"; c.strokeText(String(y), cx + sh, cy + sh);
      c.lineWidth = 3; c.strokeStyle = "#e6fdff"; c.strokeText(String(y), cx + sh, cy + sh);
      if (t > T.vortice + 0.6 && !pronto) {
        c.font = "600 " + Math.round(h * 0.025) + "px -apple-system, 'Helvetica Neue', Arial, sans-serif";
        c.fillStyle = "rgba(191,248,255," + (0.5 + 0.3 * Math.sin(t * 4)) + ")";
        c.fillText(online ? "In attesa di " + (me === 1 ? nome2 : nome1) + "…" : "Caricamento…", cx, h * 0.9);
      }
    }

    // ---------------- 3: arrivo nel 1990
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

    function disegnaArrivo(tc) {
      cielo(tc, 0.35);
      var aperta = Math.min(1, tc / 0.15);
      l.fillStyle = "rgba(10,0,24,0.88)"; l.fillRect(0, 112 - 22 * aperta, W, 44 * aperta);     // fascia da cabinato
      l.fillStyle = "#ff2d95"; l.fillRect(0, 112 - 22 * aperta, W, 2); l.fillRect(0, 110 + 22 * aperta, W, 2);
      if (tc < SANGUE_DA) { if (tc > 0.12 && (Math.floor(tc * 10) % 2 === 0 || tc > 0.55)) scriviOmbra(l, "COMBATTETE!", W / 2, 98, 4, "#fff36b", "#ff2d95", "centro"); }
      else sangue(tc - SANGUE_DA);
    }
    var pezzi = null, gocce = null, schizzi = null;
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


    // ---------------- schermo a tubo catodico
    function mostraLo() {
      var w = cv.width, h = cv.height, s = Math.min(w / W, h / H), dw = W * s, dh = H * s, x = (w - dw) / 2, y = (h - dh) / 2;
      c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
      c.imageSmoothingEnabled = false;
      c.drawImage(lo, x, y, dw, dh);
      c.fillStyle = "rgba(0,0,0,0.22)";
      var passo = Math.max(2, Math.round(s));
      for (var yy = y; yy < y + dh; yy += passo * 2) c.fillRect(x, yy, dw, passo);
      var g = c.createRadialGradient(w / 2, h / 2, Math.min(dw, dh) * 0.35, w / 2, h / 2, Math.max(dw, dh) * 0.75);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.65)");
      c.fillStyle = g; c.fillRect(x, y, dw, dh);
    }

    function giro(ts) {
      if (finito) return;
      try { passo(ts); } catch (e) {                                   // qualsiasi problema: si chiude e parte la partita
        finito = true;
        try { c.fillStyle = "#000"; c.fillRect(0, 0, cv.width, cv.height); } catch (e2) { /* */ }
        if (o.fine) o.fine();
        return;
      }
      if (!finito) requestAnimationFrame(giro);
    }
    function passo(ts) {
      if (!t0) t0 = ts;
      ora = (ts - t0) / 1000 + salto;
      var t = ora;
      dimensiona();
      if (tLampo < 0 && pronto && t >= T.vortice) tLampo = t;            // botto di luce solo con i due Mac pronti
      if (t < T.tron - 0.55) disegnaTron(t);
      else if (t < T.tron) {
        disegnaVortice(t);
        if (!tr) { tr = document.createElement("canvas"); trc = tr.getContext("2d"); }
        if (tr.width !== cv.width || tr.height !== cv.height) { tr.width = cv.width; tr.height = cv.height; }
        var cm = c; c = trc; disegnaTron(t); c = cm;
        var kk = fase(t, T.tron - 0.55, T.tron), mx = cv.width / 2, my = cv.height * 0.4;
        c.save(); c.globalAlpha = 1 - kk; c.translate(mx, my); c.rotate(kk * kk * Math.PI * 0.9); c.scale(1 + kk * kk * 2.5, 1 + kk * kk * 2.5);
        c.drawImage(tr, -mx, -my); c.restore();
      }
      else if (tLampo < 0 || t < tLampo + 0.12) disegnaVortice(t);
      else {
        var tc = t - tLampo - 0.12;
        suona("lampo");
        disegnaArrivo(tc);
        mostraLo();
        if (tc < 0.45) { c.fillStyle = "rgba(255,255,255," + (1 - tc / 0.45) + ")"; c.fillRect(0, 0, cv.width, cv.height); }
        if (tc > SANGUE_DA + DURATA_SANGUE) { finito = true; c.fillStyle = "#000"; c.fillRect(0, 0, cv.width, cv.height); if (o.fine) o.fine(); return; }
      }
      if (tLampo >= 0 && t >= tLampo && t < tLampo + 0.12) { c.fillStyle = "rgba(255,255,255," + fase(t, tLampo, tLampo + 0.12) + ")"; c.fillRect(0, 0, cv.width, cv.height); }
    }
    requestAnimationFrame(giro);

    return {
      pronti: function () { pronto = true; },
      ferma: function () { finito = true; },                     // la partita non si fa più: basta disegnare
      ritardo: function () { /* non mostrato */ },
      salta: function () { if (ora < T.vortice - 0.5) salto += (T.vortice - 0.5) - ora; },     // un tasto: dritti agli ultimi anni
      finita: function () { return finito; }
    };
  }

  window.HyperIntro = { avvia: avvia, pixel: { scrivi: scrivi, scriviOmbra: scriviOmbra, larghezza: larghezza }, tono: tono, rumore: rumore, zitto: function (b) { zittiti = !!b; } };
})();
