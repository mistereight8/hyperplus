/* Livello bonus: prima si sfascia il plotter a tempo, poi dal fumo salta fuori Plotterone.
   Il motore resta quello dell'incontro: il plotter e' un bersaglio fermo al posto del secondo lottatore. Solo contro il computer.
   I pezzi del plotter sono ritagliati dall'arena "Copisteria notturna" (tools/nfc/arte/plotter.py). */
(function () {
  "use strict";
  var PEZZI = /*PEZZI*/, IMG = "/*IMG*/";
  var ORDINE = ["gambaD", "rulli", "gambaS", "barra", "testaD", "carta", "torreS"], TEMPO = 30 * 60, DURO = 2900, K = 0.76, SX = 790, BANDA = 84, FINE = 190;
  var PERNO = { gambaD: [960, 520], rulli: [400, 600], gambaS: [200, 610], barra: [380, 140], testaD: [900, 130], carta: [560, 215], torreS: [190, 235] };
  var INCHIOSTRI = ["#00a7d8", "#e0218a", "#f7d20a", "#15131c"];
  var atlante = null;
  function cl(x) { return Math.max(0, Math.min(1, x)); }
  function morb(a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function caso(n) { var x = Math.sin(n * 57.31 + 3.1) * 43758.5453; return x - Math.floor(x); }
  function crea(N, o) {
    if (!atlante) { atlante = new Image(); atlante.src = IMG; }
    var g = N.crea({ seme: o.seme, modo: "partita", cpu: null, scena: o.scena, p1: { personaggio: o.p1, nome: o.nome }, p2: { personaggio: "nfc31", nome: "" } });
    var t = 0, fase = 0, resta = TEMPO, vita = DURO, prima = 0, botte = [], pezzi = [], macchie = [], scossa = 0, vista = 0, finito = false, esito = null, boom = 0, contati = 0, suoni = [];
    var s0 = g.stato(); s0.fase = "lotta"; s0.attesa = 0; s0.sfondato = 1; s0.tempo = 98 * 60; s0.giocatori[0].x = 430; fissa(s0); g.carica(s0);
    function fissa(s) {
      var a = s.giocatori[0], b = s.giocatori[1];
      a.x = Math.min(a.x, 716); a.tenta = a.vuole = 0; a.vita = 1000;
      b.x = 940; b.y = b.vy = b.stordito = b.inv = b.serie = b.respiro = b.rete = b.nodo = b.collante = b.slow = b.rialzo = b.difesa = b.blocco = 0; b.verso = -1; b.azione = -1; b.super = 0;
      b.vita = 1000; s.lancio = null; s.crepa = null;
      s.tempo = Math.max(2, fase === 1 ? resta : fase ? resta : TEMPO);
    }
    function schegge(n, x, y, forza) {
      for (var i = 0; i < n; i++) { var q = caso(t * 3.7 + i * 11 + pezzi.length); pezzi.push({ t: t, x: x, y: y, vx: (caso(t + i * 5) - 0.42) * 22 * forza, vy: -(5 + 15 * caso(t * 2 + i)) * forza, r: caso(i + t) * 6, w: (caso(i * 3 + t) - 0.5) * 0.5, d: 7 + 17 * caso(i * 9 + t), k: q < 0.42 ? 0 : q < 0.62 ? 1 : q < 0.86 ? 2 : 3, c: i % 4 }); }
      if (pezzi.length > 220) pezzi.splice(0, pezzi.length - 220);
    }
    function passo(a) {
      if (finito) return;
      t++;
      suoni = [];
      if (fase === 0 && t >= BANDA) { fase = 1; suoni.push("gong"); }
      g.passo(fase === 1 ? a : 0, 0);
      suoni = suoni.concat(g.suoni());
      var s = g.stato(), fatto = s.danni.p1 - prima;
      prima = s.danni.p1;
      if (fase === 1) {
        resta--;
        if (fatto > 0) {
          contati++; vita = Math.max(0, vita - fatto); scossa = Math.min(16, 5 + fatto / 14);
          var y = 120 + 380 * caso(contati * 1.7), x = 50 + 250 * caso(contati * 2.9), d = 1 - vita / DURO;
          botte.push([x, y, 14 + Math.min(34, fatto / 5), contati]); if (botte.length > 16) botte.shift();
          schegge(5 + Math.min(14, Math.floor(fatto / 12)), SX + x * K, 0.76 * y, 0.8 + fatto / 260);
          if (d > 0.28 && macchie.length < 22) macchie.push([80 + 880 * caso(contati * 5.1), 90 + 440 * caso(contati * 3.3), 14 + 40 * caso(contati * 7.7), contati % 4, t]);
        }
        if (!vita || !resta) { fase = 2; boom = t; if (!vita) { suoni.push("ko"); s.scossa = 26; for (var i = 0; i < 4; i++) schegge(40, SX + (120 + 220 * i) * K, 190 + 60 * (i % 2), 1.9); } }
      } else if (fase === 2) {
        if (t - boom === 96) { suoni.push("super"); s.scossa = 14; }
        if (t - boom >= FINE) { finito = true; esito = { sfasciato: !vita, resta: resta, vita: vita ? 1000 : 1000 - Math.min(300, 60 + Math.floor(resta / 6)), carico: !!vita }; }
      }
      scossa *= 0.86; vista += (1 - vita / DURO - vista) * 0.16;
      fissa(s); g.carica(s);
    }
    function pezzo(c, k, d, via) {
      var p = PEZZI.p[k], v = PERNO[k], r = 0, dx = 0, dy = 0, tr = scossa ? Math.sin(t * 2.6 + v[0]) * scossa : 0;
      if (k === "torreS") { r = -0.16 * morb(0.3, 0.45, d) - 0.2 * morb(0.62, 0.78, d); dy = 18 * morb(0.3, 0.45, d) + 44 * morb(0.62, 0.78, d); dx = -14 * morb(0.3, 0.45, d) - 22 * morb(0.62, 0.78, d); }
      else if (k === "testaD") { r = 0.7 * morb(0.42, 0.56, d) + 0.9 * morb(0.74, 0.88, d); dy = 52 * morb(0.42, 0.56, d) + 190 * morb(0.74, 0.88, d) + (d > 0.5 && d < 0.8 ? 5 * Math.sin(t * 0.09) : 0); dx = 22 * morb(0.42, 0.56, d) + 40 * morb(0.74, 0.88, d); }
      else if (k === "barra") { r = 0.1 * morb(0.34, 0.52, d) + 0.16 * morb(0.68, 0.86, d); dy = 18 * morb(0.34, 0.52, d) + 46 * morb(0.68, 0.86, d); }
      else if (k === "carta") { r = 0.06 * morb(0.15, 0.26, d) + 0.2 * morb(0.5, 0.7, d); dy = 14 * morb(0.15, 0.26, d) + 62 * morb(0.5, 0.7, d); dx = 10 * Math.sin(t * 0.05) * morb(0.2, 0.4, d); }
      else if (k === "gambaS") r = -0.075 * morb(0.55, 0.8, d);
      else if (k === "gambaD") r = 0.16 * morb(0.6, 0.85, d);
      else { r = 0.09 * morb(0.45, 0.75, d); dy = 22 * morb(0.45, 0.75, d); }
      if (via) { var q = via, an = -Math.PI / 2 + (v[0] - 520) / 620 + (caso(v[0]) - 0.5) * 0.5, f = 15 + 14 * caso(v[1]); dx += Math.cos(an) * f * q; dy += Math.sin(an) * f * q * 1.25 + 0.75 * q * q; r += (caso(v[0] + 3) - 0.5) * 0.3 * q; }
      c.save();
      c.translate(v[0] + dx + tr * 0.8, v[1] + dy + tr * 0.35);
      c.rotate(r + tr * 0.0016);
      c.drawImage(atlante, p[0], p[1], p[2], p[3], p[4] - v[0], p[5] - v[1], p[2], p[3]);
      if (k === "torreS" || k === "gambaS") ammacca(c, k, v);
      c.restore();
    }
    function ammacca(c, k, v) {                           // ammaccature e crepe dove si e' picchiato
      botte.forEach(function (b) {
        if ((b[1] < 232) !== (k === "torreS") || b[1] > 560) return;
        var x = (k === "gambaS" ? 110 + (b[0] - 50) * 0.72 : b[0]) - v[0], y = b[1] - v[1], r = b[2], q = c.createRadialGradient(x - r * 0.2, y - r * 0.2, 1, x, y, r);
        q.addColorStop(0, "rgba(8,5,14,.72)"); q.addColorStop(0.7, "rgba(8,5,14,.34)"); q.addColorStop(1, "rgba(8,5,14,0)");
        c.fillStyle = q; c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0.4, 0, 7); c.fill();
        c.strokeStyle = "rgba(255,240,214,.55)"; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, y, r * 0.86, r * 0.68, 0.4, 0.3, 2.4); c.stroke();
        c.strokeStyle = "#0b0711"; c.lineWidth = 3; c.lineJoin = "round"; c.beginPath();
        for (var i = 0; i < 4; i++) { var a = i * 1.6 + caso(b[3] + i) * 1.2, l = r * (0.9 + 0.9 * caso(b[3] * 3 + i)); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l * 0.5 + 4, y + Math.sin(a) * l * 0.5 - 3); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
        c.stroke();
      });
    }
    function fumo(c, x, y, n, forza, chiaro) {
      for (var i = 0; i < n; i++) {
        var q = ((t * 0.011 + i / n) % 1), r = (24 + 120 * q) * forza, a = 0.42 * Math.sin(Math.PI * q), X = x + Math.sin(i * 2.4 + t * 0.013) * 46 * q + (caso(i) - 0.5) * 60 * forza, Y = y - 330 * q * forza, h = c.createRadialGradient(X, Y, 1, X, Y, r);
        h.addColorStop(0, chiaro ? "rgba(236,226,222," + a + ")" : "rgba(46,38,52," + a * 1.3 + ")"); h.addColorStop(1, chiaro ? "rgba(236,226,222,0)" : "rgba(46,38,52,0)");
        c.fillStyle = h; c.fillRect(X - r, Y - r, 2 * r, 2 * r);
      }
    }
    function plotter(c) {
      if (!atlante.naturalWidth) return;
      var d = vista, e = fase === 2 && !vita ? t - boom : -1;
      c.save();
      c.translate(SX, N.terra + 24 - 618 * K); c.scale(K, K);
      if (e < 60) {
        c.fillStyle = "rgba(10,6,18," + 0.5 * (1 - cl(e / 20)) + ")"; c.beginPath(); c.ellipse(560, 590, 520, 40, -0.07, 0, 7); c.fill();
      }
      // la carta che si srotola per terra
      var sr = morb(0.3, 0.6, d);
      if (sr > 0 && e < 4) {
        c.save(); c.translate(520, 560); c.fillStyle = "#efe7ee"; c.strokeStyle = "#2a2036"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0);
        var L = 430 * sr; c.quadraticCurveTo(-60, 56, -20 + L * 0.2, 62); c.lineTo(L, 40 + 6 * Math.sin(t * 0.06)); c.lineTo(L + 60, -6); c.lineTo(420, -46); c.closePath(); c.fill(); c.stroke();
        c.lineWidth = 2; c.strokeStyle = "rgba(60,44,90,.5)"; c.beginPath(); for (var j = 0; j < 7; j++) { c.moveTo(20 + j * L / 7, 50 - j * 2); c.lineTo(50 + j * L / 7, 0 - j * 4); } c.stroke(); c.restore();
      }
      if (e < 70) ORDINE.forEach(function (k) { pezzo(c, k, d, e > 0 ? e : 0); });
      // inchiostro
      if (e < 4) macchie.forEach(function (m) {
        var u = cl((t - m[4]) / 8), r = m[2] * u; c.fillStyle = INCHIOSTRI[m[3]]; c.globalAlpha = 0.88; c.beginPath();
        for (var i = 0; i <= 14; i++) { var a = i / 14 * 6.2832, z = r * (0.68 + 0.5 * caso(m[0] + (i % 14) * 3)); c[i ? "lineTo" : "moveTo"](m[0] + Math.cos(a) * z, m[1] + Math.sin(a) * z * 0.86); }
        c.fill(); c.fillRect(m[0] - r * 0.12, m[1], r * 0.24, r * (1 + 1.5 * cl((t - m[4]) / 90))); c.globalAlpha = 1;
      });
      // cavo e scintille
      if (d > 0.5 && e < 4) {
        [[330, 90], [900, 190], [430, 320]].forEach(function (p, i) {
          if (d < 0.5 + i * 0.13 || caso(Math.floor(t / 3) + i * 17) < 0.45) return;
          c.strokeStyle = caso(t + i) > 0.5 ? "#fff6c2" : "#7fe6ff"; c.lineWidth = 4; c.beginPath();
          for (var j = 0; j < 5; j++) { var a = caso(t * 3 + j + i * 9) * 6.28, l = 20 + 50 * caso(t + j * 7); c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.cos(a) * l * 0.5 + 6, p[1] + Math.sin(a) * l * 0.5); c.lineTo(p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l); } c.stroke();
        });
      }
      if (d > 0.45 && e < 4) { fumo(c, 250, 90, 7, 0.5 + 0.8 * d); if (d > 0.66) fumo(c, 760, 130, 7, 0.7 + 0.5 * d); }
      c.restore();
    }
    function volanti(c) {                                 // viti, lamiere, gocce e fogli
      pezzi.forEach(function (p) {
        var q = t - p.t, x = p.x + p.vx * q * (p.k === 3 ? 0.55 : 1), y = N.terra + 24 - 618 * K + p.y + p.vy * q + (p.k === 3 ? 0.12 : 0.62) * q * q, giu = N.terra + 30 + 60 * caso(p.d);
        if (q > 130 || x < -60 || x > 1980) return;
        if (y > giu) y = giu;
        c.save(); c.globalAlpha = cl((130 - q) / 20); c.translate(x, y); c.rotate(p.r + (y === giu ? 0 : p.w * q));
        if (p.k === 2) { c.fillStyle = INCHIOSTRI[p.c]; c.beginPath(); c.ellipse(0, 0, p.d * (y === giu ? 1.1 : 0.6), p.d * (y === giu ? 0.24 : 0.5), y === giu ? -p.r : 0, 0, 7); c.fill(); }
        else if (p.k === 3) { c.fillStyle = "#f6f0f4"; c.strokeStyle = "#2a2036"; c.lineWidth = 2.5; c.beginPath(); c.rect(-p.d * 1.3, -p.d * 0.9, p.d * 2.6, p.d * 1.8); c.fill(); c.stroke(); c.fillStyle = "rgba(60,44,90,.55)"; c.fillRect(-p.d * 0.9, -p.d * 0.4, p.d * 1.5, 2); c.fillRect(-p.d * 0.9, 0, p.d * 1.1, 2); }
        else { c.fillStyle = p.k ? "#d9a441" : ["#5c5866", "#8d8797", "#37333f", "#b9b2c0"][p.c]; c.strokeStyle = "#0f0a16"; c.lineWidth = 3; c.beginPath(); c.moveTo(-p.d, -p.d * 0.4); c.lineTo(p.d * 0.7, -p.d * 0.6); c.lineTo(p.d, p.d * 0.3); c.lineTo(-p.d * 0.5, p.d * 0.6); c.closePath(); c.fill(); c.stroke(); }
        c.restore();
      });
    }
    function scritta(c, testo, y, px, col, k, sotto) {
      c.save(); c.translate(960, y); c.rotate(-0.045); c.scale(k, k); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.font = "italic 900 " + px + "px " + (N.CARATTERE || "Impact, Arial Black, Arial"); c.lineWidth = px * 0.15; c.strokeStyle = "#120b1c"; c.strokeText(testo, 0, 0, 1800);
      var q = c.createLinearGradient(0, -px * 0.45, 0, px * 0.45); q.addColorStop(0, "#fffbe0"); q.addColorStop(1, col); c.fillStyle = q; c.fillText(testo, 0, 0, 1800);
      if (sotto) { c.font = "italic 900 " + px * 0.34 + "px " + (N.CARATTERE || "Arial Black, Arial"); c.lineWidth = px * 0.07; c.strokeText(sotto, 0, px * 0.78, 1700); c.fillStyle = "#fff"; c.fillText(sotto, 0, px * 0.78, 1700); }
      c.restore();
    }
    function disegna(tela) {
      var s = g.stato(), vera = N.figura, nome = N.dati.nfc31.nome, voci = N.pubblico && N.pubblico.voci, e = fase === 2 ? t - boom : -1, disegnato = false;
      s.giocatori[1].x = 1180; s.giocatori[1].colpito = 0; s.giocatori[1].vita = Math.ceil(vita / DURO * 1000);
      N.dati.nfc31.nome = "Plotter";
      N.figura = function (c, s1, g1, n) {
        if (n !== 1) return vera(c, s1, g1, n);
        if (disegnato) return; disegnato = true;
        if (e < 60 || (vita && e < 80)) plotter(c);
        if (e > (vita ? 80 : 60)) {                       // dal fumo salta fuori lui
          var u = cl((e - 60) / 40); c.save(); c.globalAlpha = u;
          var g2 = Object.assign({}, g1, { id: "nfc31", x: 1240, y: Math.max(0, 260 * Math.sin(Math.PI * cl((e - 66) / 36))), verso: -1, azione: -1 }); vera(c, s1, g2, 1); c.restore();
        }
        if (e >= 0 && e < 34 && !vita) {                  // la palla di fuoco
          for (var i = 0; i < 9; i++) {
            var w = cl((e - i * 1.5) / 12), R = (120 + 170 * caso(i)) * w * (1 - 0.3 * cl((e - 18) / 16)), X = SX + (140 + 640 * caso(i * 3 + 1)) * K, Y = N.terra - 330 * caso(i * 5 + 2) - e * 3; if (R < 2) continue;
            c.globalAlpha = 1 - cl((e - 14) / 20); var h = c.createRadialGradient(X, Y, 1, X, Y, R); h.addColorStop(0, "#fffbe0"); h.addColorStop(0.35, "#ffd23c"); h.addColorStop(0.7, "#ff6a1f"); h.addColorStop(1, "rgba(120,20,10,0)"); c.fillStyle = h; c.fillRect(X - R, Y - R, 2 * R, 2 * R);
          }
          c.globalAlpha = 1;
        }
        volanti(c);
        if (e > 0 && !vita) { c.save(); var f = 1 - cl((e - 120) / 50); c.globalAlpha = f; fumo(c, 1200, N.terra, 16, 2.4 * cl(e / 26), e > 30); fumo(c, 1080, N.terra - 60, 12, 2 * cl(e / 26), true); c.restore(); }
        if (e > 60 && vita) { c.save(); c.globalAlpha = 1 - cl((e - 120) / 50); fumo(c, 1200, N.terra, 16, 2.2, true); c.restore(); }
      };
      try { N.disegna(tela, s); } finally { N.figura = vera; N.dati.nfc31.nome = nome; if (voci) N.pubblico.voci = voci; }
      var c = tela.getContext("2d"), z = Math.min(tela.width / 1920, tela.height / 1080);
      c.save(); c.setTransform(z, 0, 0, z, (tela.width - 1920 * z) / 2, (tela.height - 1080 * z) / 2);
      if (e >= 0 && e < 12 && !vita) { c.globalAlpha = 1 - e / 12; c.fillStyle = "#fff"; c.fillRect(0, 0, 1920, 1080); c.globalAlpha = 1; }
      if (t < BANDA) { var q = cl(t / 9), us = cl((t - BANDA + 10) / 10); c.globalAlpha = q * (1 - us); scritta(c, "SFASSA EL PLOTTER!", 480, 190, "#ffb52e", 1 + 1.4 * Math.pow(1 - q, 3), "TRENTA SECONDI: PUGNI, CALCI E SPECIALI"); }
      if (e >= 6 && e < 92) { var q2 = cl((e - 6) / 8); c.globalAlpha = q2 * (1 - cl((e - 80) / 12)); if (!vita) scritta(c, "SFASSÀ!", 440, 250, "#ff5a26", 1 + 1.3 * Math.pow(1 - q2, 3), "IN " + ((TEMPO - resta) / 60).toFixed(1).replace(".", ",") + " SECONDI"); else scritta(c, "GA TEGNÙO DURO!", 440, 190, "#7fd4ff", 1 + 1.3 * Math.pow(1 - q2, 3), "SFASSÀ AL " + Math.round(100 - vita / DURO * 100) + "%"); }
      if (e >= 100) { var q3 = cl((e - 100) / 8); c.globalAlpha = q3 * (1 - cl((e - FINE + 10) / 10)); scritta(c, "PLOTTERONE SE GA INRABIÀ!", 262, 140, "#ff3b2e", 1 + 0.9 * Math.pow(1 - q3, 3), vita ? "E EL PARTE CARICO!" : "MA EL XE ZA AMACÀ!"); }
      c.restore();
    }
    return {
      sfascia: true, passo: passo, disegna: disegna,
      stato: function () { return g.stato(); }, carica: function () {}, suoni: function () { return suoni; }, finita: function () { return null; },
      get finito() { return finito; }, get esito() { return esito; }, get danno() { return 1 - vita / DURO; }, _salta: function (v, r) { vita = v; resta = r; }
    };
  }
  window.HyperSfascia = { crea: crea };
})();
