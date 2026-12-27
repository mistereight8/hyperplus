/* Rivincita del livello bonus: chi ha gia' Plotterone trova la torrefazione e una macchina del caffe' che sembra innocua. Alla prima botta si trasforma in Magnificator S.
   Stessa forma di hyper-sfascia.js: il motore resta quello dell'incontro, solo contro il computer.
   I 24 fotogrammi li ha disegnati Giulio; qui entrano da tools/nfc/arte/nuovi/trasforma.py: sopra i colori, sotto la maschera. */
(function () {
  "use strict";
  var IMG = "/*IMG*/", CELLA = /*CELLA*/, FOGLI = 24, COL = 6, S = 1.16, BANDA = 84, TEMPO = 30 * 60, PAZIENZA = 7 * 60, DURO = 260;
  //          ferma, manopola rossa, si apre ...           piedi, gambe           coda      braccia       pugni       coperchio, testa       tazza in testa   occhi rossi, guardia
  var DURA = [0, 26, 9, 10, 15, 13, 8, 7, 7, 8, 8, 9, 9, 7, 10, 10, 11, 20, 9, 10, 10, 9, 16, 26];
  var INIZIO = [0], i0; for (i0 = 1; i0 <= FOGLI; i0++) INIZIO.push(INIZIO[i0 - 1] + DURA[i0 - 1]);
  var TUTTO = INIZIO[FOGLI], VAPORE = TUTTO - 12, FINE = TUTTO + 92;
  var COLPI = { 1: "tic", 3: "parata", 4: "botto", 5: "pugno_p", 8: "fendente_l", 10: "pugno_m", 12: "scatto", 15: "parata", 17: "ooh", 18: "pugno_p", 22: "super" };
  var foglio = null, tela24 = null;
  function cl(x) { return Math.max(0, Math.min(1, x)); }
  function esce(x) { x = cl(x); return 1 - (1 - x) * (1 - x) * (1 - x); }
  function caso(n) { var x = Math.sin(n * 57.31 + 3.1) * 43758.5453; return x - Math.floor(x); }
  function prepara() {                                   // colori + maschera -> un foglio trasparente, una volta sola
    if (tela24 || !foglio || !foglio.naturalWidth) return tela24;
    var W = foglio.naturalWidth, H = foglio.naturalHeight / 2, a = document.createElement("canvas"), b = document.createElement("canvas");
    a.width = b.width = W; a.height = b.height = H;
    var x = a.getContext("2d"), y = b.getContext("2d");
    x.drawImage(foglio, 0, 0); y.drawImage(foglio, 0, -H);
    try {
      for (var r = 0; r < 4; r++) {                      // a strisce: meno memoria tutta insieme
        var h = H / 4, p = x.getImageData(0, r * h, W, h), q = y.getImageData(0, r * h, W, h), P = p.data, Q = q.data;
        for (var j = 0; j < P.length; j += 4) P[j + 3] = Q[j] < 8 ? 0 : Q[j];
        x.putImageData(p, 0, r * h);
      }
    } catch (e) { return null; }                         // pagina aperta da file: il chiamante disegna subito Magnificator
    b.width = b.height = 1;
    return (tela24 = a);
  }
  function figura(c, k, x, terra, alfa) {                // guarda a sinistra, verso chi gioca
    var w = CELLA[0], h = CELLA[1];
    c.save(); c.globalAlpha *= alfa; c.translate(x, terra); c.scale(-S, S);
    c.drawImage(tela24, (k % COL) * w, Math.floor(k / COL) * h, w, h, -w / 2, -h + 10, w, h);
    c.restore();
  }
  function crea(N, o) {
    if (!foglio) { foglio = new Image(); foglio.onload = prepara; foglio.src = IMG; }
    var g = N.crea({ seme: o.seme, modo: "partita", cpu: null, scena: o.scena, p1: { personaggio: o.p1, nome: o.nome }, p2: { personaggio: "nfc64", nome: "" } });
    var t = 0, fase = 0, resta = TEMPO, botte = 0, vita = 1000, prima = 0, scossa = 0, inizio = 0, finito = false, chicchi = [], suoni = [], tasti = 0;
    var s0 = g.stato(), X1 = s0.giocatori[0].x, X2 = s0.giocatori[1].x, CX = Math.min(X2, 1330);
    s0.fase = "lotta"; s0.attesa = 0; s0.sfondato = 1; s0.tempo = 98 * 60; s0.giocatori[0].x = 430; fissa(s0); g.carica(s0);
    function fissa(s) {
      var a = s.giocatori[0], b = s.giocatori[1];
      a.x = Math.min(a.x, CX - 420); a.tenta = a.vuole = 0; a.vita = 1000;
      if (fase === 2 && t - inizio > 6 && a.x > X1) a.x = Math.max(X1, a.x - Math.max(2, (a.x - X1) * 0.09));      // il vapore lo spinge al suo posto
      b.x = CX - 190; b.y = b.vy = b.stordito = b.inv = b.serie = b.respiro = b.rete = b.nodo = b.collante = b.slow = b.rialzo = b.difesa = b.blocco = 0; b.verso = -1; b.azione = -1; b.super = 0;
      b.vita = 1000; s.lancio = null; s.crepa = null;
      s.tempo = Math.max(2, resta);
    }
    function semina(n, forza) {
      for (var i = 0; i < n; i++) chicchi.push({ t: t, x: CX + 60 + (caso(t + i) - 0.5) * 120, y: N.terra - 380 + 60 * caso(i * 3 + t), vx: (caso(t * 2 + i * 7) - 0.62) * 22 * forza, vy: -(6 + 14 * caso(t + i * 5)) * forza, r: caso(i) * 6, w: (caso(i * 3 + t) - 0.5) * 0.7, d: 7 + 5 * caso(i * 9) });
      if (chicchi.length > 140) chicchi.splice(0, chicchi.length - 140);
    }
    function quale() { var e = t - inizio, k = 1; while (k < FOGLI - 1 && e >= INIZIO[k + 1]) k++; return k; }
    function passo(a) {
      if (finito) return;
      t++; suoni = [];
      if (fase === 0 && t >= BANDA) { fase = 1; suoni.push("gong"); }
      g.passo(fase === 1 ? a : 0, 0);
      suoni = suoni.concat(g.suoni());
      var s = g.stato(), fatto = s.danni.p1 - prima, premuto = a & 112 & ~tasti;
      tasti = a & 112; prima = s.danni.p1;
      if (fase === 1) {
        resta--;
        if (fatto > 0) { botte += fatto; vita = Math.max(600, vita - fatto); scossa = 14; semina(8, 0.8); }
        if (botte >= DURO || (botte && fatto <= 0 && t % 90 === 0) || TEMPO - resta >= PAZIENZA) { fase = 2; inizio = t; s.scossa = 10; suoni.push("carica_scosse"); }
      } else if (fase === 2) {
        var e = t - inizio;
        for (var k = 1; k < FOGLI; k++) if (e === INIZIO[k] && COLPI[k]) { suoni.push(COLPI[k]); if (k === 4 || k === 5 || k === 18) { s.scossa = 12; scossa = 8; } if (k === 4) semina(26, 1); }
        if (e === VAPORE) { suoni.push("carica_vento"); s.scossa = 16; }
        if (e > INIZIO[14]) vita = Math.min(1000, vita + 8);
        if (e >= FINE || (premuto && e > TUTTO + 20)) finito = true;
      }
      scossa *= 0.86;
      fissa(s); g.carica(s);
    }
    function sbuffo(c, x, y, r, alfa) {
      if (alfa <= 0.01) return;
      var h = c.createRadialGradient(x, y, 1, x, y, r); h.addColorStop(0, "rgba(255,250,244," + alfa + ")"); h.addColorStop(0.5, "rgba(244,236,228," + alfa * 0.6 + ")"); h.addColorStop(1, "rgba(236,226,216,0)");
      c.fillStyle = h; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function getti(c, e) {                               // sfiati ai lati mentre si apre, nuvola quando scatta in guardia
      var i, u;
      if (e < TUTTO) for (i = 0; i < 16; i++) {
        u = (t * 0.028 + i / 16) % 1; var lato = i % 2 ? 1 : -1, forza = cl(e / 20) * (1 - cl((e - VAPORE) / 14));
        sbuffo(c, CX + lato * (110 + 230 * u), N.terra - 150 - 120 * (i % 3) - 90 * u * u, 30 + 90 * u, 0.42 * Math.sin(Math.PI * u) * forza);
      }
      if (e > VAPORE - 8) for (i = 0; i < 30; i++) {
        u = cl((e - VAPORE + 8 - i * 0.25) / 62); var an = i * 2.399, R = 330 * esce(u) * (0.35 + 0.65 * caso(i));
        sbuffo(c, CX + Math.cos(an) * R, N.terra - 270 + Math.sin(an) * R * 0.8 - 70 * u, 90 + 110 * u, 0.85 * Math.sin(Math.PI * Math.min(1, u * 1.6 + 0.02)) * (u < 1 ? 1 : 0));
      }
    }
    function volanti(c) {
      chicchi.forEach(function (p) {
        var q = t - p.t, x = p.x + p.vx * q, y = p.y + p.vy * q + 0.62 * q * q, giu = N.terra + 20 + 50 * caso(p.d);
        if (q > 120 || x < -40 || x > 1960) return;
        var fermo = y > giu; if (fermo) y = giu;
        c.save(); c.globalAlpha = cl((120 - q) / 20); c.translate(x, y); c.rotate(p.r + (fermo ? 0 : p.w * q));
        c.fillStyle = "#4a2411"; c.strokeStyle = "#160a06"; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, p.d, p.d * 0.66, 0, 0, 7); c.fill(); c.stroke();
        c.lineWidth = 2; c.beginPath(); c.moveTo(-p.d * 0.8, 0); c.quadraticCurveTo(0, p.d * 0.3, p.d * 0.8, 0); c.stroke(); c.restore();
      });
    }
    function scritta(c, testo, y, px, col, k, sotto) {
      c.save(); c.translate(960, y); c.rotate(-0.045); c.scale(k, k); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.font = "italic 900 " + px + "px " + (N.CARATTERE || "Impact, Arial Black, Arial"); c.lineWidth = px * 0.15; c.strokeStyle = "#120b1c"; c.strokeText(testo, 0, 0, 1800);
      var q = c.createLinearGradient(0, -px * 0.45, 0, px * 0.45); q.addColorStop(0, "#fffbe0"); q.addColorStop(1, col); c.fillStyle = q; c.fillText(testo, 0, 0, 1800);
      if (sotto) { c.font = "italic 900 " + px * 0.34 + "px " + (N.CARATTERE || "Arial Black, Arial"); c.lineWidth = px * 0.07; c.strokeText(sotto, 0, px * 0.78, 1700); c.fillStyle = "#fff"; c.fillText(sotto, 0, px * 0.78, 1700); }
      c.restore();
    }
    var visi = N.immagini && N.immagini.nfc64 && N.immagini.nfc64.parti, vero = visi && Object.getOwnPropertyDescriptor(visi, 1), muso = null;
    function finto() {                                   // finche' e' una macchina, accanto alla vita c'e' la macchina
      if (!muso && tela24) { muso = document.createElement("canvas"); muso.width = 324; muso.height = 294; muso.getContext("2d").drawImage(tela24, CELLA[0] * 0.16, CELLA[1] * 0.3, CELLA[0] * 0.7, CELLA[0] * 0.635, 0, 0, 324, 294); }
      return muso;
    }
    function disegna(tela) {
      prepara();
      var s = g.stato(), vera = N.figura, d = N.dati.nfc64, nome = d.nome, voci = N.pubblico && N.pubblico.voci, e = fase === 2 ? t - inizio : -1, disegnato = false, nuovo = e >= VAPORE + 14 || !tela24, viso = nuovo || o.p1 === "nfc64" ? null : finto();
      s.giocatori[1].colpito = 0; s.giocatori[1].vita = Math.ceil(vita); s.giocatori[1].nome = nuovo ? "CPU" : "???";      // il nome cambia: la barra della vita si ridisegna anche col viso nuovo
      if (!nuovo) d.nome = "Machina del cafè";
      N.figura = function (c, s1, g1, n) {
        if (n !== 1) return vera(c, s1, g1, n);
        if (disegnato) return; disegnato = true;
        if (nuovo) vera(c, s1, Object.assign({}, g1, { x: CX, y: 0, verso: -1, azione: -1 }), 1);
        else {
          var k = fase === 2 ? quale() : 0, x = CX + (scossa > 0.3 ? Math.sin(t * 2.6) * scossa : 0) + (e >= 0 && e < INIZIO[4] ? 3.4 * Math.sin(t * 1.9) : 0), y = N.terra;
          c.save(); c.fillStyle = "rgba(10,6,18,.5)"; c.beginPath(); c.ellipse(CX, N.terra + 4, k < 4 ? 210 : 250, 24, 0, 0, 7); c.fill(); c.restore();
          if (k === 4) y -= 70 * Math.sin(Math.PI * cl((e - INIZIO[4]) / DURA[4]));       // salta su e atterra sui piedi
          figura(c, k, x, y, 1);
          var manca = INIZIO[k + 1] - e;
          if (e >= 0 && k < FOGLI - 1 && k !== 3 && k !== 4 && manca <= 3) figura(c, k + 1, x, y, 1 - manca / 4);
          if (e >= 0 && e < INIZIO[2] + 6) {               // la manopola si accende
            var a = cl(e / 6) * (0.55 + 0.45 * Math.sin(e * 0.7)), h = c.createRadialGradient(CX - 72, N.terra - 212, 2, CX - 72, N.terra - 212, 90); h.addColorStop(0, "rgba(255,60,30," + 0.8 * a + ")"); h.addColorStop(1, "rgba(255,40,20,0)"); c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = h; c.fillRect(CX - 170, N.terra - 310, 200, 200); c.restore();
          }
        }
        volanti(c);
        if (e > 0) getti(c, e);
      };
      if (viso) Object.defineProperty(visi, 1, { configurable: true, enumerable: true, value: viso });
      try { N.disegna(tela, s); } finally { N.figura = vera; d.nome = nome; if (viso && vero) Object.defineProperty(visi, 1, vero); if (voci) N.pubblico.voci = voci; }
      var c = tela.getContext("2d"), z = Math.min(tela.width / 1920, tela.height / 1080), q;
      c.save(); c.setTransform(z, 0, 0, z, (tela.width - 1920 * z) / 2, (tela.height - 1080 * z) / 2);
      if (t < BANDA) { q = cl(t / 9); c.globalAlpha = q * (1 - cl((t - BANDA + 10) / 10)); scritta(c, "SFASSA A MACHINETA!", 400, 180, "#ffb52e", 1 + 1.4 * Math.pow(1 - q, 3), "TRENTA SECONDI: PUGNI, CALCI E SPECIALI"); }
      if (e >= 10 && e < 74) { q = cl((e - 10) / 8); c.globalAlpha = q * (1 - cl((e - 62) / 12)); scritta(c, "OSTREGHETA...", 300, 130, "#7fd4ff", 1 + 0.8 * Math.pow(1 - q, 3)); }
      if (e >= VAPORE + 6) { q = cl((e - VAPORE - 6) / 8); c.globalAlpha = q * (1 - cl((e - FINE + 10) / 10)); scritta(c, "MAGNIFICATOR S", 262, 176, "#ff3b2e", 1 + 1.1 * Math.pow(1 - q, 3), "A MACHINA DEL CAFÈ CYBORG"); }
      c.restore();
    }
    return {
      sfascia: true, macchina: true, passo: passo, disegna: disegna,
      stato: function () { return g.stato(); }, carica: function () {}, suoni: function () { return suoni; }, finita: function () { return null; },
      get finito() { return finito; }, get esito() { return { vita: 1000, carico: false }; }, get fase() { return fase; }, get quando() { return fase === 2 ? t - inizio : -1; }, tutto: TUTTO, fine: FINE
    };
  }
  window.HyperMacchina = { crea: crea };
})();
