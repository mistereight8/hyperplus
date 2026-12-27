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
    tron: function () { tono(55, 4.9, "sawtooth", 0.035); tono(110, 4.9, "sine", 0.03); tono(220, 1.2, "sawtooth", 0.025, 0.2, 660); tono(260, 1.2, "sawtooth", 0.025, 0.25, 780); },
    varco: function () { tono(70, 2.0, "sawtooth", 0.05, 0, 190); tono(140, 2.0, "sawtooth", 0.025, 0, 420); },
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

  // il banco del gioco (suono.js) ha colpi veri: per i momenti secchi si usa quello, se il suo audio e' gia' sbloccato
  var BANCO = { curva: "scatto", incontro: "contro", lampo: "botto", sangue: "ko" };
  function banco(k) {
    var S = window.NFCSuono, n = BANCO[k];
    if (!n || !S || zittiti || !S.suona || !S.stato) return false;
    try {
      var st = S.stato();
      if (!st || st.audio !== "running" || st.muto) return false;
      S.suona(n, { forza: k === "curva" ? 0.2 : 0.8 });
      return k !== "lampo" && k !== "sangue";                  // questi due tengono anche il rombo sintetico sotto
    } catch (e) { return false; }
  }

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
    var t0 = 0, ora = 0, pronto = false, tLampo = -1, finito = false, salto = 0, tr = null, trc = null, trn = 0;
    var suonati = {}, stelle = [], i;
    for (i = 0; i < 70; i++) stelle.push([Math.random() * W, Math.random() * H * 0.55, Math.random()]);
    var nome1 = ((o.p1 && o.p1.nome) || "1P"), nome2 = ((o.p2 && o.p2.nome) || (online ? "2P" : "CPU"));
    if (!online) nome2 = "CPU";

    // momenti della scena (secondi)
    var T = { tron: 4.95, vortice: 7.65 };                       // tre inquadrature delle moto, poi il vortice
    var BANNER = 1.1, SANGUE_DA = BANNER, DURATA_SANGUE = 1.9;

    var zitta = false;                                         // mentre si disegna il vortice in lontananza il suo suono aspetta
    function suona(k) {
      if (zitta || suonati[k]) return;
      suonati[k] = 1;
      if (!banco(k)) suoni[k]();
    }
    // dettaglio: 2 pieno, 1 meno aloni e particelle, 0 anche tela piu' piccola. Scende da solo se i fotogrammi rallentano.
    var det = 2, lenti = 0, visti = 0, prec = 0;
    function misura(ts) {
      var d = ts - prec; prec = ts;
      if (d <= 0 || d > 400) return;                           // scheda in secondo piano: non conta
      visti++;
      if (d > 27) lenti++;
      if (visti >= 24) { if (lenti > 11 && det > 0) det--; visti = 0; lenti = 0; }
    }
    function dimensiona() {
      var r = det === 2 ? 1 : det === 1 ? 0.8 : 0.62, w0 = cv.clientWidth || innerWidth, h0 = cv.clientHeight || innerHeight;
      var m = Math.min(1, 1600 / Math.max(1, w0)) * r;         // oltre i 1600 punti non si vede differenza, si paga e basta
      var w = Math.max(1, Math.round(w0 * m)), h = Math.max(1, Math.round(h0 * m));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; fermi = {}; }
    }
    // livelli fermi: si disegnano una volta sola per misura dello schermo
    var fermi = {};
    function tela(w, h) { var q = document.createElement("canvas"); q.width = Math.max(1, Math.round(w)); q.height = Math.max(1, Math.round(h)); return q; }
    function fermo(nome, w, h, f) {
      var q = fermi[nome];
      if (!q) { q = fermi[nome] = tela(w, h); f(q.getContext("2d"), q.width, q.height); }
      return q;
    }
    function caso(n) { var v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }
    function palla(col) {                                      // alone tondo riutilizzabile
      return fermo("palla" + col, 128, 128, function (g) {
        var r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.12, "rgba(" + col + ",0.9)"); r.addColorStop(0.4, "rgba(" + col + ",0.25)"); r.addColorStop(1, "rgba(" + col + ",0)");
        g.fillStyle = r; g.fillRect(0, 0, 128, 128);
      });
    }
    function alone(col, x, y, r, a) { c.globalAlpha = a; c.drawImage(palla(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
    function bordi() {                                         // angoli piu' scuri, da cinema
      var w = cv.width, h = cv.height;
      c.drawImage(fermo("bordi", w / 4, h / 4, function (g, a, b) {
        var r = g.createRadialGradient(a / 2, b / 2, b * 0.35, a / 2, b / 2, Math.max(a, b) * 0.62);
        r.addColorStop(0, "rgba(0,0,8,0)"); r.addColorStop(1, "rgba(0,0,8,0.72)"); g.fillStyle = r; g.fillRect(0, 0, a, b);
      }), 0, 0, w, h);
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
    function strada(cur, t) { var v = lato(cur, t); if (!usaMoto) return v; var m = 0.7 - 0.25 * fase(t, 2.6, 3.1); return cur === CURVE1 ? Math.min(v, -m) : Math.max(v, m); }     // con le figure vere si affiancano, non si attraversano
    var MONTI = [0, 0, 0.05, -0.05, 0.09, -0.025, 0.15, -0.10, 0.19, -0.06, 0.23, -0.085, 0.30, -0.02, 0.36, -0.055, 0.41, -0.008, 0.6, -0.008, 0.65, -0.065, 0.69, -0.04, 0.75, -0.115, 0.80, -0.05, 0.86, -0.09, 0.92, -0.03, 0.96, -0.06, 1, 0];
    function sfondoTron(g, w, h) {                             // cielo, polvere di stelle e monti, fermi
      var y0 = h * 0.94, k, r, u = h / 0.4;                    // u = altezza dello schermo
      r = g.createLinearGradient(0, 0, 0, y0);
      r.addColorStop(0, "#01020a"); r.addColorStop(0.45, "#050a2a"); r.addColorStop(0.8, "#0b2f5c"); r.addColorStop(1, "#1a86a8");
      g.fillStyle = r; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      for (k = 0; k < 26; k++) {                               // nebulosa
        var nx = caso(k) * w, ny = y0 * (0.15 + 0.6 * caso(k + 50)) + (nx / w - 0.5) * -y0 * 0.35, nr = u * (0.08 + 0.16 * caso(k + 90));
        r = g.createRadialGradient(nx, ny, 0, nx, ny, nr);
        r.addColorStop(0, k % 3 ? "rgba(70,60,200,0.13)" : "rgba(200,40,170,0.12)"); r.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = r; g.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
      }
      for (k = 0; k < 260; k++) {
        var s = Math.pow(caso(k + 300), 4) * 1.7 + 0.45; g.globalAlpha = 0.25 + 0.75 * caso(k + 900);
        g.fillStyle = k % 7 ? "#dff6ff" : "#ffb8ec"; g.beginPath(); g.arc(caso(k + 400) * w, caso(k + 700) * y0 * 0.9, s * u / 900, 0, 6.3); g.fill();
      }
      g.globalAlpha = 1;
      r = g.createRadialGradient(w / 2, y0, 0, w / 2, y0, w * 0.42);
      r.addColorStop(0, "rgba(170,250,255,0.75)"); r.addColorStop(0.25, "rgba(60,190,255,0.32)"); r.addColorStop(1, "rgba(0,60,160,0)");
      g.fillStyle = r; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over";
      function monti(alt, dx, su, giu, filo, sp) {
        g.beginPath(); g.moveTo(-20, y0);
        for (var m = 0; m < MONTI.length; m += 2) g.lineTo((MONTI[m] * 1.1 - 0.05 + dx) * w, y0 + MONTI[m + 1] * u * alt);
        g.lineTo(w + 20, y0); g.closePath();
        r = g.createLinearGradient(0, y0 - u * 0.12, 0, y0); r.addColorStop(0, su); r.addColorStop(1, giu); g.fillStyle = r; g.fill();
        g.globalCompositeOperation = "lighter"; g.lineJoin = "round";
        g.strokeStyle = filo; g.globalAlpha = 0.16; g.lineWidth = sp * 7; g.stroke(); g.globalAlpha = 0.35; g.lineWidth = sp * 3; g.stroke(); g.globalAlpha = 0.95; g.lineWidth = sp; g.stroke();
        g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      }
      monti(0.72, 0.045, "#0a2450", "#0e4a78", "#3a7bd8", u / 900);
      monti(1, 0, "#02061a", "#062338", "#52ecff", u / 560);
      g.fillStyle = "#c8fbff"; g.fillRect(0, y0 - u / 700, w, Math.max(1, u / 350));
    }
    function insegna(testo, h, col, filo, peso) {              // anno al neon: tubo, alone e bagliore, disegnato una volta
      return fermo("ins" + testo + col, h * 3.2, h * 1.7, function (g, a, b) {
        g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = peso + " " + Math.round(h) + "px -apple-system, 'Helvetica Neue', Arial, sans-serif";
        g.globalCompositeOperation = "lighter"; g.strokeStyle = col;
        [[0.30, 0.05], [0.18, 0.08], [0.10, 0.14], [0.055, 0.30]].forEach(function (q) { g.globalAlpha = q[1]; g.lineWidth = h * q[0]; g.strokeText(testo, a / 2, b / 2); });
        g.globalAlpha = 1; g.strokeStyle = filo; g.lineWidth = Math.max(1.2, h * 0.018); g.strokeText(testo, a / 2, b / 2);
      });
    }
    function motoDietro(x, y, s, piega, col, chiaro, riflessa, chi) { // la moto di luce vista da dietro
      c.save(); c.translate(x, y); if (riflessa) { c.scale(1, -0.55); c.globalAlpha = 0.22; } c.rotate(piega); c.scale(s, s);
      var m;
      c.lineJoin = "round"; c.strokeStyle = chiaro; c.lineWidth = 0.022;
      function pezzo(pt, su, giu) {                            // meta' sagoma, l'altra e' specchiata; curve morbide
        c.beginPath(); c.moveTo(0, pt[0][1]);
        for (m = 1; m < pt.length; m++) c.quadraticCurveTo(pt[m][0], pt[m][1], pt[m][2], pt[m][3]);
        for (m = pt.length - 1; m > 0; m--) c.quadraticCurveTo(-pt[m][0], pt[m][1], m > 1 ? -pt[m - 1][2] : 0, m > 1 ? pt[m - 1][3] : pt[0][1]);
        c.closePath(); var g = c.createLinearGradient(-0.4, su, 0.4, giu); g.addColorStop(0, "#26405e"); g.addColorStop(0.35, "#0a1322"); g.addColorStop(1, "#02040a"); c.fillStyle = g; c.fill(); c.stroke();
      }
      // la nutria di spalle: coda che sventola, testona e orecchie tonde
      var sv = Math.sin(ora * 9 + (chi || 0)) * 0.10, lc = chi ? 1 : -1;
      c.lineCap = "round"; c.beginPath(); c.moveTo(0, -0.86); c.bezierCurveTo(lc * 0.42, -0.80, lc * 0.62, -1.02 + sv, lc * 0.80, -0.80 + sv * 1.6);
      c.strokeStyle = chiaro; c.lineWidth = 0.105; c.stroke(); c.strokeStyle = "#0a1322"; c.lineWidth = 0.062; c.stroke(); c.lineWidth = 0.022; c.strokeStyle = chiaro;
      [-1, 1].forEach(function (q) { c.beginPath(); c.arc(q * 0.215, -1.80, 0.098, 0, 6.3); c.fillStyle = "#0a1322"; c.fill(); c.stroke(); c.beginPath(); c.arc(q * 0.215, -1.80, 0.045, 0, 6.3); c.fillStyle = col; c.fill(); });
      pezzo([[0, -1.92], [0.235, -1.92, 0.265, -1.62], [0.29, -1.33, 0, -1.30]], -1.9, -1.3);                                          // testa
      pezzo([[0, -1.38], [0.20, -1.40, 0.36, -1.24], [0.44, -1.14, 0.40, -0.92], [0.30, -0.86, 0.22, -0.80], [0.1, -0.76, 0, -0.76]], -1.4, -0.8); // schiena china
      pezzo([[0, -0.98], [0.22, -0.98, 0.34, -0.84], [0.50, -0.66, 0.46, -0.42], [0.40, -0.22, 0.24, -0.16], [0.18, -0.5, 0, -0.52]], -1.0, -0.2);  // carena
      c.fillStyle = "#020408"; c.beginPath(); c.ellipse(0, -0.36, 0.17, 0.36, 0, 0, 6.3); c.fill();                                   // ruota larga
      c.globalCompositeOperation = "lighter"; c.strokeStyle = col; c.lineWidth = 0.10; c.beginPath(); c.ellipse(0, -0.36, 0.15, 0.34, 0, 0, 6.3); c.stroke();
      c.strokeStyle = "#fff"; c.lineWidth = 0.028; c.stroke();
      c.strokeStyle = col; c.lineWidth = 0.07; c.beginPath(); c.moveTo(-0.34, -0.70); c.quadraticCurveTo(0, -0.84, 0.34, -0.70); c.moveTo(0, -1.28); c.lineTo(0, -0.98); c.moveTo(-0.28, -1.18); c.lineTo(-0.16, -0.94); c.moveTo(0.28, -1.18); c.lineTo(0.16, -0.94); c.stroke();
      c.strokeStyle = "#fff"; c.lineWidth = 0.022; c.stroke();
      c.restore();
    }
    // ---------------- 1: le due nutrie in moto (figure in demo/moto.jpg, sagome in demo/moto-m.png). Se mancano resta il disegno a linee qui sotto
    function foglio(nome) {
      var a = new Image(), m = new Image(), q = null;
      a.src = "demo/" + nome + ".jpg"; m.src = "demo/" + nome + "-m.png";
      return function () {
        if (q) return q;
        if (!a.complete || !a.naturalWidth || !m.complete || !m.naturalWidth) return null;
        q = tela(a.naturalWidth, a.naturalHeight); var g = q.getContext("2d");
        g.drawImage(a, 0, 0); g.globalCompositeOperation = "destination-in"; g.drawImage(m, 0, 0, q.width, q.height);
        return q;
      };
    }
    var MOTO = foglio("moto"), BASSE = foglio("moto-b"), usaMoto = false, TAGLIO = 1.3, BASSA = 2.35;
    var DAVANTI = [[0, 0], [1.3, 0]], DIETRO = [[1.3, 0], [1.5, 0], [1.75, -0.36], [1.95, -0.36], [2.45, 0.4]];      // 0 = la sua corsia, 1 = al centro
    function disegnaMoto(t) {
      var w = cv.width, h = cv.height, U = Math.max(w / 1672, h / 941), q = MOTO(), dav = t < TAGLIO, YH = -2874, k, y;
      suona("tron"); if (t > TAGLIO && t < TAGLIO + 0.05) suona("curva");
      var bacio = 0, trema = 1.2 * U;
      c.fillStyle = "#010208"; c.fillRect(0, 0, w, h);
      c.save(); c.translate(w / 2 + Math.sin(t * 91) * trema, h / 2 + Math.cos(t * 77) * trema);
      var zoom = dav ? 1.06 - 0.04 * esci(t / TAGLIO) : 1.02; c.scale(U * zoom, U * zoom); c.translate(-836, -470);
      // riflessi lunghi sul pavimento lucido
      function corsia(l0, u, tt) { var cur = dav ? DAVANTI : DIETRO, a = u ? 1222 : 450; return a + (836 - a) * lato(cur, tt) * (l0 || 1); }
      function xDi(u, tt) { return corsia(1, u, tt) + Math.sin(tt * 5.2 + u * 2) * 7; }
      var COL2 = ["20,120,255", "255,30,45"], CH = ["#cfe8ff", "#ffd5d0"];
      c.globalCompositeOperation = "lighter";
      for (k = 0; k < 2; k++) [[-250, 0.30], [215, 0.24], [-120, 0.16], [330, 0.12]].forEach(function (z, j) {
        c.globalAlpha = z[1] * (0.75 + 0.25 * Math.sin(t * 23 + j * 2 + k)); c.drawImage(palla(COL2[k]), xDi(k, t) + (k ? -z[0] : z[0]) - 38, 120 + j * 60, 76, 900); });
      c.globalAlpha = 1;
      // griglia: le righe corrono (davanti risalgono, da dietro scendono), i montanti sono fermi
      var va = (t * (dav ? -4.2 : 6.2)) % 1; if (va < 0) va += 1;
      function griglia(sp, al) {
        c.strokeStyle = "rgba(96,176,255," + al + ")"; c.lineWidth = sp; c.beginPath();
        for (k = -2; k < 9; k++) { y = YH + 1 / (0.00033967 - (k + va) * 0.00001465); c.moveTo(-300, y); c.lineTo(1972, y); }
        for (k = -8; k <= 8; k++) { c.moveTo(836 + k * 0.0668 * (-80 - YH), -80); c.lineTo(836 + k * 0.0668 * (1040 - YH), 1040); }
        c.stroke();
      }
      if (det > 0) griglia(7, 0.10); griglia(1.6, 0.62);
      for (k = -2; k < 9; k++) { y = YH + 1 / (0.00033967 - (k + va) * 0.00001465); for (var n = -8; n <= 8; n++) { c.globalAlpha = 0.8; c.drawImage(palla("150,205,255"), 836 + n * 0.0668 * (y - YH) - 7, y - 7, 14, 14); } }
      c.globalAlpha = 1;
      // strisce di velocita'
      if (det > 0) for (k = 0; k < 34; k++) {
        var fx = caso(k + 11) * 1900 - 110, fv = (caso(k + 60) + t * (1.5 + caso(k) * 1.6)) % 1, fy = dav ? 1060 - fv * 1240 : fv * 1240 - 140, fl = 50 + 120 * caso(k + 5);
        c.strokeStyle = "rgba(170,215,255," + (0.10 + 0.22 * caso(k + 33)) + ")"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(fx, fy); c.lineTo(836 + (fx - 836) * (1 + fl / 3400), fy + fl); c.stroke();
      }
      c.globalCompositeOperation = "source-over";
      // l'anno di oggi, in mezzo
      var ins = insegna(String(anno), 108, "#38b6ff", "#eaf8ff", 300); c.drawImage(ins, 836 - ins.width / 2, (dav ? 190 : 170) - ins.height / 2); c.globalAlpha = 1;
      var entra = esci(fase(t, 0, 0.55));
      for (var u = 0; u < 2; u++) {
        var x = xDi(u, t), vx = (xDi(u, t + 0.03) - xDi(u, t - 0.03)) / 0.06, piega = lim(vx * (dav ? -0.00035 : 0.00035), -0.3, 0.3), S2 = 0.98, cw = q.width / 4, su = dav ? -(1 - entra) * 760 : Math.sin(t * 14 + u) * 2, y0 = 95 + su, yb = y0 + 652 * S2;
        // scia di luce: segue la strada fatta davvero
        var pti = [], da = dav ? y0 + 40 : yb - 8, fino = dav ? -140 : 1080, passi = 14, larg;
        for (k = 0; k <= passi; k++) { y = da + (fino - da) * k / passi; var eta = Math.abs(y - da) / 1500; larg = (dav ? 34 : 42) * (y - YH) / (da - YH); pti.push([xDi(u, Math.max(dav ? 0 : TAGLIO, t - eta)) + (dav ? (u ? -30 : 30) : -Math.sin(piega) * 232 * (1 - k / passi)), y, larg]); }
        c.globalCompositeOperation = "lighter";
        var gr = c.createLinearGradient(0, da, 0, fino); gr.addColorStop(0, "rgba(" + COL2[u] + ",0.85)"); gr.addColorStop(1, "rgba(" + COL2[u] + ",0.35)");
        c.fillStyle = gr; c.beginPath(); for (k = 0; k <= passi; k++) c.lineTo(pti[k][0] - pti[k][2], pti[k][1]); for (k = passi; k >= 0; k--) c.lineTo(pti[k][0] + pti[k][2], pti[k][1]); c.closePath(); c.fill();
        [-1, 1].forEach(function (v) { c.beginPath(); for (k = 0; k <= passi; k++) c.lineTo(pti[k][0] + v * pti[k][2], pti[k][1]); c.lineJoin = "round"; c.strokeStyle = "rgba(" + COL2[u] + ",0.5)"; c.lineWidth = 20; c.stroke(); c.strokeStyle = CH[u]; c.lineWidth = 7; c.stroke(); });
        c.globalAlpha = 0.5; c.drawImage(palla(COL2[u]), x - 330, yb - 330, 660, 480); c.globalAlpha = 0.22; c.drawImage(palla(COL2[u]), x - 420, y0 - 60, 840, 840); c.globalAlpha = 1;
        c.globalCompositeOperation = "source-over";
        c.save(); c.translate(x, y0 + 420); c.rotate(piega); c.scale(u ? -S2 : S2, S2); c.drawImage(q, ((dav ? 0 : 2) + u) * cw, 0, cw, q.height, -cw / 2, -420 / S2, cw, q.height); c.restore();
        // scintille dalla ruota
        if (det > 0) { c.globalCompositeOperation = "lighter"; for (k = 0; k < 26; k++) { var e = (caso(k + 70 + u * 40) + t * 2.6) % 1, an = (caso(k + 20 + u * 9) - 0.5) * 2.3, ds = e * 300 * (0.4 + caso(k + 7)), sx = x + Math.sin(an) * (60 + ds), sy = dav ? yb - 60 - Math.cos(an) * ds * 0.9 : yb - 110 + Math.cos(an) * ds;
          c.strokeStyle = "rgba(" + (u ? "255,120,90" : "120,200,255") + "," + (1 - e) * 0.9 + ")"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.sin(an) * 16, sy + (dav ? -1 : 1) * Math.cos(an) * 16); c.stroke(); } c.globalCompositeOperation = "source-over"; }
      }
      c.restore(); c.globalAlpha = 0.55; bordi(); c.globalAlpha = 1;
      // i nomi, col carattere del gioco: arrivano dai lati e seguono la moto finche' non sterza verso il centro
      var via = 1, en = esci(fase(t, 0.35, 0.7));
      if (via > 0) for (u = 0; u < 2; u++) {
        c.save(); c.globalAlpha = via; c.translate(w / 2, h / 2); c.scale(U, U); c.translate(-836, -470);
        var no = u ? nome2 : nome1; c.font = "italic 900 74px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
        var ln = c.measureText(no).width, kn = ln > 520 ? 520 / ln : 1; c.translate(xDi(u, t) + (u ? 1 : -1) * (1 - en) * 900, 868); c.scale(kn, 1);
        c.lineWidth = 18; c.strokeStyle = "#0a0616"; c.strokeText(no, 0, 0); c.fillStyle = CH[u]; c.fillText(no, 0, 0); c.restore();
      }
      var lm = 1 - Math.min(Math.abs(t - TAGLIO), Math.abs(t - BASSA)) / 0.09; if (lm > 0) { c.fillStyle = "rgba(215,240,255," + lm * 0.85 + ")"; c.fillRect(0, 0, w, h); }   // stacco: da davanti a da dietro
      if (t < 0.3) { c.fillStyle = "rgba(0,0,4," + (1 - t / 0.3) + ")"; c.fillRect(0, 0, w, h); }
    }
    // il vortice del tempo all'orizzonte: m = 1 e' a schermo pieno (e coincide col vortice vero, cosi' ci si entra senza stacco)
    function portale(m, tg, oriz) {
      var w = cv.width, h = cv.height, q = lim((m - 0.2) / 0.8, 0, 1), R0 = m * 0.6 * Math.sqrt(w * w + h * h), M = m * 2.45 * (1 - q) + q, py = (oriz - R0 * 0.45) * (1 - q) + h / 2 * q, cv0 = cv, c0 = c;
      M = Math.max(M, 2 * (Math.min(h, py + R0) - py) / h, 2 * (py - Math.max(0, py - R0)) / h);      // il vortice riempie sempre tutto l'anello
      if (!tr) { tr = document.createElement("canvas"); trc = tr.getContext("2d"); }
      var tw = Math.round(w * (m > 0.45 ? 0.8 : 0.5)), th = Math.round(h * tw / w); if (tr.width !== tw || tr.height !== th) { tr.width = tw; tr.height = th; }
      cv = tr; c = trc; zitta = true; try { disegnaVortice(tg); } finally { cv = cv0; c = c0; zitta = false; }
      c.save(); c.globalCompositeOperation = "lighter"; var vivo = 0.85 + 0.15 * Math.sin(tg * 9);
      alone("70,130,255", w / 2, py, R0 * 2.3, 0.75 * vivo * (1 - q)); alone("255,60,210", w / 2, py, R0 * 1.55, 0.4 * (1 - q));
      c.globalAlpha = 0.5 * vivo * (1 - q); c.drawImage(palla("90,170,255"), w / 2 - R0 * 2.6, oriz - R0 * 0.12, R0 * 5.2, R0 * 1.5); c.globalAlpha = 1;                 // la sua luce sul pavimento
      c.globalCompositeOperation = "source-over"; c.beginPath(); c.arc(w / 2, py, R0, 0, 6.3); c.save(); c.clip(); c.drawImage(tr, w / 2 - w * M / 2, py - h * M / 2, w * M, h * M); c.restore();
      if (q < 1) { c.globalCompositeOperation = "lighter"; [["rgba(255,60,210,0.35)", 0.16], ["rgba(70,170,255,0.6)", 0.075], ["#e6f7ff", 0.022]].forEach(function (z) { c.strokeStyle = z[0]; c.lineWidth = R0 * z[1]; c.beginPath(); c.arc(w / 2, py, R0, 0, 6.3); c.stroke(); }); }
      c.restore();
    }
    function lontano(tt) { return usaMoto ? 3.1 + 46 * Math.pow(fase(tt, 1.7, 3.3), 2.1) : 4.2; }      // quanto le moto sono avanti: si allontanano fino al vortice
    var scintille = [];
    function disegnaTron(t) {
      if (usaMoto && t < BASSA) return disegnaMoto(t);
      var stacco = usaMoto ? 1 - (t - BASSA) / 0.09 : 0, tg = t; t = usaMoto ? t - 1.2 : t * 3.2 / T.tron;       // qui sotto i tempi sono quelli dell'inquadratura bassa: finisce a 3,2 (3,75 con le figure)
      var entra = usaMoto ? fase(t, 3.12, 3.75) : 0, bocca = 0.13 + 0.07 * fase(t, 1.15, 3.12); if (entra > 0) bocca *= Math.pow(1 / 0.2, Math.pow(entra, 1.6));
      var w = cv.width, h = cv.height, cx = w / 2, oriz = h * 0.37, f = h * 1.25, camH = 2.4, vel = 9, AV = lontano(t), j, k;
      suona("tron"); if (usaMoto) suona("varco");
      if ((t > 0.75 && t < 0.8) || (t > 1.55 && t < 1.6)) suona("curva");
      var l1 = strada(CURVE1, t), l2 = strada(CURVE2, t), bacio = usaMoto ? 0 : fase(t, 2.6, 3.2), v1 = (strada(CURVE1, t + 0.04) - strada(CURVE1, t - 0.04)) / 0.08, v2 = (strada(CURVE2, t + 0.04) - strada(CURVE2, t - 0.04)) / 0.08;
      var rollio = Math.sin(t * 1.7) * 0.012 + bacio * 0.02, trema = bacio * bacio * h * 0.008;
      c.fillStyle = "#01030a"; c.fillRect(0, 0, w, h);
      c.save(); c.translate(cx + Math.sin(t * 91) * trema, oriz + Math.cos(t * 77) * trema); c.rotate(rollio); var zoom = 1.05 + esci(fase(t, 0, 2.6)) * 0.035 + bacio * 0.07 + entra * entra * 1.6; c.scale(zoom, zoom); c.translate(-cx, -oriz);
      // cielo, e sotto lo stesso cielo specchiato nel pavimento lucido
      var dietro = fermo("tron", w * 1.12, h * 0.4, sfondoTron), dw = dietro.width, dy = oriz - dietro.height * 0.94, dx = cx - dw / 2 - Math.sin(t * 0.9) * w * 0.012;
      c.fillStyle = "#020714"; c.fillRect(-w * 0.1, oriz, w * 1.2, h);
      c.save(); c.beginPath(); c.rect(-w * 0.1, oriz, w * 1.2, h); c.clip(); c.translate(0, oriz * 2); c.scale(1, -1); c.globalAlpha = 0.42; c.drawImage(dietro, dx, dy - dietro.height * 0.35, dw, dietro.height * 1.35); c.restore();
      c.drawImage(dietro, dx, dy);
      var zc = t * vel;                                            // la telecamera avanza
      function px(X, Z) { var z = Z - zc; return z <= 0.2 ? null : [cx + X / z * f * 0.5, oriz + camH / z * f * 0.5, z]; }
      // pavimento a griglia: le linee in fuga sono ferme, le traverse corrono
      c.drawImage(fermo("griglia", w * 1.2, h * 0.7, function (g, a, b) {
        g.globalCompositeOperation = "lighter";
        for (var gx = -36; gx <= 36; gx += 1.5) {
          var x0 = a / 2 + gx / 90 * f * 0.5, x1 = a / 2 + gx / 0.6 * f * 0.5, yb = camH / 0.6 * f * 0.5, ya = camH / 90 * f * 0.5;
          [[7, 0.05], [3, 0.12], [1, 0.62]].forEach(function (q) { g.strokeStyle = "rgba(60,205,255," + q[1] + ")"; g.lineWidth = q[0] * Math.max(1, h / 900); g.beginPath(); g.moveTo(x0, ya); g.lineTo(x1, yb); g.stroke(); });
        }
      }), cx - Math.round(w * 1.2) / 2, oriz);
      c.globalCompositeOperation = "lighter";
      for (var gz = Math.ceil(zc / 1.5) * 1.5; gz < zc + 70; gz += 1.5) {
        var p = px(0, gz); if (!p || p[1] > h * 1.1) continue;
        var al = Math.max(0.03, 0.8 - (gz - zc) / 38), sp = Math.max(1, h / 900) * Math.min(3, 1 + 3 / p[2]);
        if (p[2] < 9) { c.fillStyle = "rgba(60,205,255," + al * 0.18 + ")"; c.fillRect(-w * 0.1, p[1] - sp * 3, w * 1.2, sp * 6); }
        c.fillStyle = "rgba(130,232,255," + al + ")"; c.fillRect(-w * 0.1, p[1] - sp / 2, w * 1.2, sp);
      }
      if (usaMoto && !entra) { c.globalCompositeOperation = "source-over"; portale(bocca, tg, oriz); c.globalCompositeOperation = "lighter"; }
      // piloni di luce ai lati: danno la velocita'
      for (k = Math.floor(zc / 5) + 12; k > zc / 5; k--) for (j = -1; j < 2; j += 2) {
        var P = px(j * (7.5 + 3 * caso(k + j * 9)), k * 5); if (!P || P[2] < 0.9) continue;
        var u = f * 0.5 / P[2], ph = (2.2 + 4.5 * caso(k * 3 + j)) * u, pw = 0.55 * u, ca = Math.min(1, (62 - P[2]) / 25), arancio = j > 0, cc = arancio ? "255,140,60" : "60,220,255";
        if (ca <= 0) continue;
        c.globalCompositeOperation = "source-over"; c.globalAlpha = ca; c.fillStyle = "#030816"; c.fillRect(P[0] - pw / 2, P[1] - ph, pw, ph);
        c.globalCompositeOperation = "lighter"; c.globalAlpha = 1;
        c.fillStyle = "rgba(" + cc + "," + 0.85 * ca + ")"; c.fillRect(P[0] - j * pw / 2 - pw * 0.05, P[1] - ph, pw * 0.1, ph); c.fillRect(P[0] - pw / 2, P[1] - ph, pw, pw * 0.09);
        if (det > 0) { c.fillStyle = "rgba(" + cc + "," + 0.13 * ca + ")"; c.fillRect(P[0] - j * pw / 2 - pw * 0.3, P[1] - ph, pw * 0.6, ph); c.fillRect(P[0] - j * pw / 2 - pw * 0.12, P[1], pw * 0.24, ph * 0.5); }
        for (var fi = 1; fi < 5 && P[2] < 26; fi++) if (caso(k * 7 + fi + j) > 0.4) { c.fillStyle = "rgba(" + cc + ",0.4)"; c.fillRect(P[0] - pw * 0.28, P[1] - ph * (fi / 5.5), pw * 0.5, pw * 0.05); }
      }
      // anno di oggi: insegna al neon che si accende con due sfarfallii, col suo riflesso
      var acceso = t < 0.10 ? 0 : t < 0.16 ? 0.9 : t < 0.24 ? 0.12 : t < 0.30 ? 0.8 : t < 0.36 ? 0.3 : 0.94 + 0.06 * Math.sin(t * 40), ins; if (usaMoto) acceso = 0;      // con le figure l'anno e' gia' dentro al vortice
      ins = insegna(String(anno), h * 0.15, "#1fc8ff", "#e9fdff", "200");
      c.globalAlpha = acceso; c.drawImage(ins, cx - ins.width / 2, h * 0.165 - ins.height / 2);
      c.save(); c.translate(0, oriz * 2 + h * 0.02); c.scale(1, -1); c.globalAlpha = acceso * 0.09; c.drawImage(ins, cx - ins.width / 2, h * 0.165 - ins.height / 2, ins.width, ins.height); c.restore();
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      // scie (muri di luce) e moto. L'anello sta a BOCCA unita' da noi: chi lo passa sale nel tunnel, verso il centro del vortice
      var R1 = bocca * 0.6 * Math.sqrt(w * w + h * h), cy1 = oriz - R1 * 0.45, BOCCA = camH * f * 0.5 / (R1 * 0.55);
      function px2(X, Z) { var q = px(X, Z); if (q && usaMoto && q[2] > BOCCA) { var kk = 1 - BOCCA / q[2]; kk = kk * kk * (3 - 2 * kk); q[1] += (cy1 + R1 * 0.1 - q[1]) * kk; q[0] += (cx - q[0]) * kk * 0.5; } return q; }
      function moto(cur, col, chiaro, nome, vl) {
        var pts = [], tt, pa = 0.04;
        for (tt = Math.max(0, t - 2.2); tt <= t; tt += pa) { var P1 = px2(strada(cur, tt), tt * vel + lontano(tt)); if (P1) pts.push(P1); }
        var testa = px2(strada(cur, t), t * vel + AV); if (testa) pts.push(testa);
        if (pts.length < 2) return;
        var hW = 0.85, hd = pts[pts.length - 1], s = Math.max(usaMoto ? 0.5 : 4, hW / hd[2] * f * 0.5), dentro = usaMoto ? 1 - fase(t, 3.0, 3.12) : 1, n = pts.length, q;
        function muro(su, a0, a1) {                                // su: altezza in unita' di mondo (negativa = riflesso)
          var g = c.createLinearGradient(0, hd[1] - s * su, 0, hd[1] + s * 0.2); g.addColorStop(0, "rgba(" + col + "," + a1 + ")"); g.addColorStop(1, "rgba(" + col + "," + a0 + ")");
          c.fillStyle = g; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
          for (q = 1; q < n; q++) c.lineTo(pts[q][0], pts[q][1]);
          for (q = n - 1; q >= 0; q--) c.lineTo(pts[q][0], pts[q][1] - hW * su / pts[q][2] * f * 0.5);
          c.closePath(); c.fill();
        }
        if (dentro <= 0) return;
        c.globalCompositeOperation = "lighter"; c.lineJoin = "round"; c.globalAlpha = dentro;
        muro(-0.6, 0.20, 0.05); muro(1, 0.16, 0.62);
        function filo(su) { c.beginPath(); for (q = 0; q < n; q++) { var y = pts[q][1] - hW * su / pts[q][2] * f * 0.5; if (q) c.lineTo(pts[q][0], y); else c.moveTo(pts[q][0], y); } }
        var gr = h / 720;
        filo(1); if (det > 1) { c.strokeStyle = "rgba(" + col + ",0.16)"; c.lineWidth = 16 * gr; c.stroke(); }
        c.strokeStyle = "rgba(" + col + ",0.4)"; c.lineWidth = 7 * gr; c.stroke(); c.strokeStyle = chiaro; c.lineWidth = 2.2 * gr; c.stroke();
        filo(0); c.strokeStyle = "rgba(" + col + ",0.55)"; c.lineWidth = 2 * gr; c.stroke();
        alone(col, hd[0], hd[1] - s * 0.7, s * 3.4, 0.55); alone(col, hd[0], hd[1] + s * 0.25, s * 2.4, 0.22);
        c.globalCompositeOperation = "source-over";
        var piega = lim(vl * 0.045, -0.6, 0.6);
        if (usaMoto) {                                           // la nutria vera, vista da dietro, col suo riflesso
          var fb = BASSE(), fw = fb.width / 2, due = cur === CURVE1 ? 0 : 1, alta = s * 2.75, largo = alta * fw / fb.height; piega = lim(vl * 0.05, -0.32, 0.32);
          c.save(); c.translate(hd[0], hd[1]); c.globalAlpha = 0.2; c.save(); c.scale(1, -0.5); c.rotate(-piega); c.drawImage(fb, due * fw, 0, fw, fb.height, -largo / 2, -alta, largo, alta); c.restore();
          c.globalAlpha = dentro; c.rotate(piega); c.drawImage(fb, due * fw, 0, fw, fb.height, -largo / 2, -alta + Math.sin(t * 40 + due) * h * 0.0012, largo, alta); c.globalCompositeOperation = "lighter"; alone(col, 0, -alta * 0.527, s * 1.15, 0.55 + 0.1 * Math.sin(t * 31 + due)); alone(col, 0, 0, s * 1.5, 0.4); c.globalCompositeOperation = "source-over"; c.restore();
        } else {
        motoDietro(hd[0], hd[1], s * 1.15, -piega, "rgba(" + col + ",0.8)", chiaro, true, col[0] === "0" ? 0 : 1);
        motoDietro(hd[0], hd[1], s * 1.15, piega, "rgba(" + col + ",0.8)", chiaro, false, col[0] === "0" ? 0 : 1);
        }
        if (Math.abs(vl) > 4 && det > 0) for (q = 0; q < 3; q++) scintille.push({ x: hd[0], y: hd[1], vx: (Math.random() - 0.5) * h * 0.5 - vl * h * 0.03, vy: -Math.random() * h * 0.45, t: t, col: col });
        c.globalAlpha = usaMoto ? 1 - fase(AV, 4.5, 8) : 1;                  // il nome sparisce mentre si allontana
        c.font = "italic 900 " + Math.round(Math.max(13, h * (usaMoto ? 0.06 : 0.042))) + "px NFC,'Arial Black',Impact,Arial,sans-serif";
        c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineWidth = 7 * gr; c.strokeStyle = "#0a0616"; c.strokeText(nome, hd[0], hd[1] - s * (usaMoto ? 2.95 : 2.5)); c.fillStyle = chiaro; c.fillText(nome, hd[0], hd[1] - s * (usaMoto ? 2.95 : 2.5)); c.globalAlpha = 1;
      }
      moto(CURVE1, usaMoto ? "20,120,255" : "0,225,255", usaMoto ? "#cfe8ff" : "#c4fbff", nome1, v1);
      moto(CURVE2, usaMoto ? "255,30,45" : "255,130,30", usaMoto ? "#ffd5d0" : "#ffe0b4", nome2, v2);
      c.globalCompositeOperation = "lighter"; c.lineWidth = Math.max(1, h / 500);
      for (k = scintille.length - 1; k >= 0; k--) {
        var sc = scintille[k], e = t - sc.t; if (e > 0.5 || e < 0) { scintille.splice(k, 1); continue; }
        var sx = sc.x + sc.vx * e, sy = sc.y + sc.vy * e + h * 0.9 * e * e; c.strokeStyle = "rgba(" + sc.col + "," + (1 - e * 2) + ")"; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - sc.vx * 0.03, sy - (sc.vy + h * 1.8 * e) * 0.03); c.stroke();
      }
      // strisce d'aria
      if (det > 0) for (k = 0; k < 26; k++) {
        var an = caso(k + 40) * 6.283, q0 = (caso(k + 80) + t * (0.9 + caso(k) * 0.8)) % 1, r0 = (0.12 + q0 * q0) * w * 0.7, r1 = r0 * (1.05 + 0.10 * q0);
        c.strokeStyle = "rgba(190,240,255," + 0.30 * q0 + ")"; c.beginPath(); c.moveTo(cx + Math.cos(an) * r0, oriz + Math.sin(an) * r0); c.lineTo(cx + Math.cos(an) * r1, oriz + Math.sin(an) * r1); c.stroke();
      }
      // le scie si incontrano: si apre il varco
      if (bacio > 0) {
        suona("incontro");
        var P0 = px((l1 + l2) / 2, t * vel + AV) || [cx, oriz + 20], rr = bacio * Math.max(w, h) * 0.5;
        alone("180,120,255", P0[0], P0[1], Math.max(8, rr), Math.min(1, bacio * 1.6)); alone("120,240,255", P0[0], P0[1], Math.max(6, rr * 0.45), 1);
        c.fillStyle = "rgba(210,240,255," + 0.6 * bacio + ")"; c.fillRect(P0[0] - w, P0[1] - h * 0.004 * (1 + bacio * 3), w * 2, h * 0.008 * (1 + bacio * 3)); // lama di luce
        c.strokeStyle = "rgba(230,250,255," + (1 - bacio) + ")"; c.lineWidth = h * 0.012; c.beginPath(); c.ellipse(P0[0], P0[1], rr * 0.9, rr * 0.3, 0, 0, 6.3); c.stroke();
      }
      c.globalCompositeOperation = "source-over"; c.restore();
      if (entra > 0) { suona("incontro"); portale(Math.min(1, bocca), tg, oriz); } else bordi();
      if (t < 0.35) { c.fillStyle = "rgba(0,0,4," + (1 - t / 0.35) + ")"; c.fillRect(0, 0, w, h); }                      // si entra dal nero
      if (stacco > 0) { c.fillStyle = "rgba(215,240,255," + Math.min(1, stacco) * 0.85 + ")"; c.fillRect(0, 0, w, h); }
    }

    // ---------------- 2: il tunnel del tempo, stessi neon di Tron (azzurro, arancione, magenta)
    function neon(px, py, col, largo, fine, alfa) {          // linea doppia: alone largo + filo chiaro
      c.globalAlpha = alfa * 0.25; c.strokeStyle = col; c.lineWidth = largo; c.stroke();
      c.globalAlpha = alfa; c.lineWidth = fine; c.stroke(); c.globalAlpha = 1;
    }
    var annoDis = {};
    function disegnaVortice(t) {
      var w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, R = Math.max(w, h);
      var k = fase(t, T.tron - 0.5, T.vortice), v = 1 + k * 6;
      suona("vortice");
      c.fillStyle = "#01030a"; c.fillRect(0, 0, w, h);
      // gas in due strati che girano a velocita' diverse e corrono incontro
      var gas = fermo("gas", 512, 512, function (g) {
        g.globalCompositeOperation = "lighter";
        for (var b = 0; b < 150; b++) {
          var br = caso(b) * 230 + 14, ba = b * 0.42 + br * 0.018, bx = 256 + Math.cos(ba) * br, by = 256 + Math.sin(ba) * br, bs = 16 + br * 0.24 * (0.5 + caso(b + 60));
          var cg = g.createRadialGradient(bx, by, 0, bx, by, bs), co = b % 4 === 0 ? "255,60,190" : b % 4 === 1 ? "255,120,50" : "50,120,255";
          cg.addColorStop(0, "rgba(" + co + "," + 0.34 * (1 - br / 262) + ")"); cg.addColorStop(1, "rgba(" + co + ",0)"); g.fillStyle = cg; g.fillRect(bx - bs, by - bs, bs * 2, bs * 2);
        }
      });
      c.globalCompositeOperation = "lighter";
      for (var gi = 0; gi < det; gi++) {
        var gf = ((t * (0.35 + k * 0.5) + gi / 2) % 1), gs = R * (0.5 + gf * 1.2);
        c.save(); c.translate(cx, cy); c.rotate(-t * (0.8 + k * 2) + gi * 2.1); c.globalAlpha = (0.55 + 0.45 * k) * Math.sin(gf * Math.PI); c.drawImage(gas, -gs / 2, -gs / 2, gs, gs); c.restore();
      }
      c.globalAlpha = 1;
      // stelle stirate dalla velocita'
      if (det > 0) for (var st = 0; st < 70; st++) {
        var sa = caso(st) * 6.283 - t * 0.3, sq = (caso(st + 200) + t * (0.35 + 0.5 * caso(st + 500)) * v * 0.45) % 1, s0 = R * 0.03 + sq * sq * R * 0.72, s1 = s0 * (1 + 0.05 + 0.16 * k * sq);
        c.strokeStyle = (st % 5 === 0 ? "rgba(255,190,130," : st % 5 === 1 ? "rgba(255,150,235," : "rgba(205,242,255,") + 0.85 * sq + ")"; c.lineWidth = 0.6 + sq * h / 420;
        c.beginPath(); c.moveTo(cx + Math.cos(sa) * s0, cy + Math.sin(sa) * s0); c.lineTo(cx + Math.cos(sa) * s1, cy + Math.sin(sa) * s1); c.stroke();
      }
      c.globalCompositeOperation = "source-over";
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
      scia(usaMoto ? "#2f9bff" : "#38e8ff", 0); scia(usaMoto ? "#ff3b46" : "#ff8a3d", Math.PI);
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
      bordi();
      if (annoDis.y !== y || annoDis.h !== h) {                    // l'insegna dell'anno si ridisegna solo quando l'anno cambia
        var at = annoDis.t || (annoDis.t = tela(1, 1)), ag, ax, ay, u = h / 720, sf = (1.5 + 5 * k) * u;
        at.width = Math.round(fs * 3); at.height = Math.round(fs * 1.5); annoDis.y = y; annoDis.h = h;
        ag = at.getContext("2d"); ax = at.width / 2; ay = at.height / 2;
        ag.textAlign = "center"; ag.textBaseline = "middle"; ag.lineJoin = "round"; ag.font = "300 " + fs + "px -apple-system, 'Helvetica Neue', Arial, sans-serif";
        var tubo = function (l, co, dx) { ag.lineWidth = l * u; ag.strokeStyle = co; ag.strokeText(String(y), ax + dx, ay); };
        tubo(14, "rgba(1,3,10,0.8)", 0); ag.fillStyle = "rgba(1,3,10,0.85)"; ag.fillText(String(y), ax, ay);
        ag.globalCompositeOperation = "lighter"; tubo(4, "rgba(255,40,190,0.75)", sf); tubo(4, "rgba(0,210,255,0.75)", -sf); tubo(22, "rgba(0,160,255,0.14)", 0);   // i colori si separano con la velocita'
        ag.globalCompositeOperation = "source-over"; tubo(9, "rgba(0,200,255,0.35)", 0); tubo(3, "#e6fdff", 0);
      }
      c.drawImage(annoDis.t, cx + sh - annoDis.t.width / 2, cy + sh - annoDis.t.height / 2);
      c.textAlign = "center"; c.textBaseline = "middle";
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
      if (det > 0) {                                               // fosfori: la stessa immagine, piccola e sfumata, sommata sopra
        var pic = fermo("fosfori", W / 4, H / 4, function () { }), pg = pic.getContext("2d");
        pg.globalCompositeOperation = "copy"; pg.drawImage(lo, 0, 0, pic.width, pic.height);
        c.imageSmoothingEnabled = true; c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.34; c.drawImage(pic, x, y, dw, dh); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      }
      c.imageSmoothingEnabled = true;
      c.drawImage(fermo("tubo", dw, dh, function (g, a, b) {
        var pp = Math.max(2, Math.round(s)), yy, r;
        g.fillStyle = "rgba(0,0,0,0.24)"; for (yy = 0; yy < b; yy += pp * 2) g.fillRect(0, yy, a, pp);
        r = g.createRadialGradient(a / 2, b / 2, b * 0.35, a / 2, b / 2, a * 0.72); r.addColorStop(0, "rgba(0,0,0,0)"); r.addColorStop(1, "rgba(0,0,0,0.72)"); g.fillStyle = r; g.fillRect(0, 0, a, b);
        r = g.createLinearGradient(0, 0, a * 0.5, b); r.addColorStop(0, "rgba(255,255,255,0.10)"); r.addColorStop(0.32, "rgba(255,255,255,0.02)"); r.addColorStop(0.33, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, a, b); // riflesso sul vetro
        var an = b * 0.06; g.fillStyle = "#000"; g.beginPath(); g.rect(0, 0, a, b); g.moveTo(an, 0); g.quadraticCurveTo(0, 0, 0, an); g.lineTo(0, b - an); g.quadraticCurveTo(0, b, an, b); g.lineTo(a - an, b); g.quadraticCurveTo(a, b, a, b - an); g.lineTo(a, an); g.quadraticCurveTo(a, 0, a - an, 0); g.closePath(); g.fill("evenodd"); // angoli tondi
      }), x, y, dw, dh);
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
      if (!usaMoto && ora === 0 && !salto) {                    // si aspettano le figure, al massimo un secondo
        if (MOTO() && BASSE()) { usaMoto = true; t0 = ts; } else if (ts - t0 < 1000) return;
        else t0 = ts - 1;
      }
      ora = (ts - t0) / 1000 + salto;
      var t = ora;
      misura(ts);
      dimensiona();
      if (tLampo < 0 && pronto && t >= T.vortice) tLampo = t;            // botto di luce solo con i due Mac pronti
      if (t < T.tron - 0.55 || usaMoto && t < T.tron) disegnaTron(t);
      else if (t < T.tron) {
        disegnaVortice(t);
        if (!tr) { tr = document.createElement("canvas"); trc = tr.getContext("2d"); }
        if (tr.width !== cv.width || tr.height !== cv.height) { tr.width = cv.width; tr.height = cv.height; trn = 0; }
        if (trn++ % 2 === 0) { var cm = c; c = trc; disegnaTron(t); c = cm; }           // un fotogramma si' e uno no: ruota gia' in fretta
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
        if (tc < 0.45) { c.fillStyle = "rgba(255,255,255," + (1 - tc / 0.45) + ")"; c.fillRect(0, 0, cv.width, cv.height);
          c.globalCompositeOperation = "lighter"; c.strokeStyle = "rgba(255,190,240," + 0.8 * (1 - tc / 0.45) + ")"; c.lineWidth = cv.height * 0.05 * (1 - tc / 0.5); c.beginPath(); c.arc(cv.width / 2, cv.height / 2, esci(tc / 0.45) * cv.width * 0.62, 0, 6.3); c.stroke(); c.globalCompositeOperation = "source-over"; }
        if (tc > SANGUE_DA + DURATA_SANGUE - 0.5) { c.fillStyle = "rgba(0,0,0," + fase(tc, SANGUE_DA + DURATA_SANGUE - 0.5, SANGUE_DA + DURATA_SANGUE - 0.1) + ")"; c.fillRect(0, 0, cv.width, cv.height); }     // nero pieno: la sigla si apre dal nero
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
