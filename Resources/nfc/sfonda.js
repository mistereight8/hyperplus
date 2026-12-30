/* Si sfonda l'arena: crepe, macerie, scritta e tendina fra un'arena e l'altra. Solo disegno: lo stato lo muove motore.js. */
(function (N) {
  "use strict";
  function caso(n) { var x = Math.sin(n * 91.17 + 4.7) * 43758.5453; return x - Math.floor(x); }
  function cl(x) { return Math.max(0, Math.min(1, x)); }
  var scaldata = "", lasciata = "", CONTI = ["SFONDÀ!", "SFONDÀ!", "E DO!", "E TRE!", "E QUATRO!", "E SINQUE!", "E SIE!", "E SETE!", "E OTO!", "E NOVE!", "E DIESE!"];
  N.sfonda = function (c, s) {
    // la prossima arena si prepara prima: al momento buono non deve esserci lo scatto
    if (s.crepa && scaldata !== s.partita + s.crepa.a) {
      scaldata = s.partita + s.crepa.a;
      try {
        var m = document.createElement("canvas"); m.width = 96; m.height = 54;
        var k0 = m.getContext("2d"); k0.scale(0.05, 0.05);
        N.fondale(k0, Object.assign({}, s, { scena: s.crepa.a }), N.immagini);
      } catch (x) { /* si prepara al volo */ }
    }
    var p = s.sfonda; if (!p) return;
    // muro dopo muro: in memoria restano solo l'arena dove si e' arrivati e quella di prima
    if (p.t > 70 && N.liberaArene && lasciata !== s.partita + "-" + s.sfondi) { lasciata = s.partita + "-" + s.sfondi; N.liberaArene(s.scena, p.da); }
    var t = p.t, d = p.dir, bordo = d > 0 ? 1920 : 0, i, q, e;
    c.save();
    if (t < 40) {
      // crepe dal punto dell'urto
      var u = cl(t / 6), a = 1 - cl((t - 26) / 12);
      c.globalAlpha = a; c.lineJoin = "round";
      for (var g = 0; g < 2; g++) {
        c.strokeStyle = g ? "#fff6dc" : "#120b1c"; c.lineWidth = g ? 5 : 15; c.beginPath();
        for (i = 0; i < 13; i++) {
          var x = bordo, y = 560, an = (d > 0 ? Math.PI : 0) + (i / 12 - 0.5) * 2.9, L = (90 + 210 * caso(i * 3)) * u;
          c.moveTo(x, y);
          for (var j = 0; j < 4; j++) { an += (caso(i * 7 + j) - 0.5) * 0.9; x += Math.cos(an) * L / 3; y += Math.sin(an) * L / 3; c.lineTo(x, y); }
        }
        c.stroke();
      }
      // il buco nero dietro
      if (t > 7) {
        c.fillStyle = "#0c0714"; c.beginPath();
        for (i = 0; i <= 14; i++) { var k = (i / 14 - 0.5) * Math.PI, R = (250 + 90 * caso(i * 5)) * cl((t - 7) / 4); c.lineTo(bordo - d * Math.cos(k) * R * 0.62, 560 + Math.sin(k) * R * 1.35); }
        c.closePath(); c.fill(); c.strokeStyle = "#fff6dc"; c.lineWidth = 6; c.stroke();
      }
      c.globalAlpha = 1;
      // macerie: verso di noi e verso l'interno
      if (t > 7) for (i = 0; i < 34; i++) {
        q = t - 7; var vx = -d * (6 + 26 * caso(i)) , vy = -(6 + 22 * caso(i + 50)), gr = 26 + 70 * caso(i + 9);
        c.save(); c.translate(bordo + vx * q, 560 + (caso(i + 77) - 0.5) * 420 + vy * q + 0.95 * q * q); c.rotate(i + q * (caso(i + 3) - 0.5) * 0.5); var z = 1 + q * 0.03 * caso(i + 21); c.scale(z, z);
        c.fillStyle = ["#b4553a", "#8d3f2c", "#c9b89b", "#7a6d63"][i % 4]; c.strokeStyle = "#1a0f1d"; c.lineWidth = 6;
        c.beginPath(); c.moveTo(-gr * 0.6, -gr * 0.3); c.lineTo(gr * 0.5, -gr * 0.36); c.lineTo(gr * 0.62, gr * 0.2); c.lineTo(-gr * 0.1, gr * 0.38); c.lineTo(-gr * 0.66, gr * 0.22); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(-gr * 0.5, -gr * 0.27, gr * 0.9, gr * 0.1); c.restore();
      }
      // polvere
      if (t > 7) for (i = 0; i < 9; i++) { q = t - 7; var r = (60 + 14 * q) * (0.6 + 0.6 * caso(i + 31)); e = c.createRadialGradient(0, 0, 0, 0, 0, r); e.addColorStop(0, "rgba(226,206,180," + 0.42 * a + ")"); e.addColorStop(1, "rgba(226,206,180,0)"); c.save(); c.translate(bordo - d * q * (4 + 16 * caso(i + 13)), 640 + (caso(i + 40) - 0.5) * 520); c.fillStyle = e; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); }
      if (t < 12) { c.globalAlpha = 0.85 * (t < 8 ? cl(1 - t / 3) : 1 - (t - 8) / 4); c.fillStyle = "#fff"; c.fillRect(0, 0, 1920, 1080); c.globalAlpha = 1; }
    }
    // tendina di tre fasce inclinate, che corre dalla parte in cui si vola
    if (t > 26 && t < 58) {
      ["#ff4a2e", "#ffc83a", "#120b1c"].forEach(function (col, n) {
        var w = cl((t - 27 - n * 2) / 9), f = cl((t - 43 + (2 - n) * 2) / 11), da = -400 + 2720 * f, a = -400 + 2720 * w;
        if (a <= da) return;
        c.fillStyle = col; c.beginPath();
        var X = function (v) { return d > 0 ? v : 1920 - v; };
        c.moveTo(X(da + 200), -10); c.lineTo(X(a + 200), -10); c.lineTo(X(a - 200), 1090); c.lineTo(X(da - 200), 1090); c.closePath(); c.fill();
      });
    }
    // scritta
    if (t > 9 && t < 60) {
      var en = cl((t - 9) / 7), us = cl((t - 52) / 8), sc = 1 + 1.5 * Math.pow(1 - en, 3);
      c.save(); c.globalAlpha = en * (1 - us); c.translate(960 + d * 700 * us * us, 500); c.rotate(-0.07); c.scale(sc, sc);
      c.font = "italic 900 250px " + (N.CARATTERE || "Impact, Arial Black, Arial"); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.lineWidth = 34; c.strokeStyle = "#120b1c"; var detto = CONTI[s.sfondi || 1] || "ANCORA!"; c.strokeText(detto, 0, 0);
      var gd = c.createLinearGradient(0, -110, 0, 110); gd.addColorStop(0, "#fff7c9"); gd.addColorStop(0.5, "#ffc93c"); gd.addColorStop(1, "#ff5a26"); c.fillStyle = gd; c.fillText(detto, 0, 0);
      c.restore();
    }
    c.restore();
  };
})(window.NFC);
