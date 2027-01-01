/* La nonna si affaccia dall'angolo e tira in campo un salame, una ciabatta o un porselo intero. Solo disegno: lo stato lo muove motore.js. */
(function (N) {
  "use strict";
  function cl(x) { return Math.max(0, Math.min(1, x)); }
  function salame(c) {
    c.lineJoin = c.lineCap = "round"; c.lineWidth = 6; c.strokeStyle = "#1c0f16";
    c.beginPath(); c.moveTo(-74, 0); c.bezierCurveTo(-72, -36, -30, -34, 10, -33); c.bezierCurveTo(52, -33, 76, -26, 76, 0); c.bezierCurveTo(76, 27, 50, 33, 8, 33); c.bezierCurveTo(-32, 34, -72, 36, -74, 0); c.closePath();
    var g = c.createLinearGradient(0, -34, 0, 34); g.addColorStop(0, "#d56a4c"); g.addColorStop(0.45, "#a83a30"); g.addColorStop(1, "#6d1f24"); c.fillStyle = g; c.fill(); c.stroke();
    c.save(); c.clip(); c.fillStyle = "rgba(255,236,220,.6)"; for (var i = 0; i < 16; i++) { c.beginPath(); c.ellipse(-62 + (i * 37) % 128, -24 + (i * 23) % 50, 5 + i % 3 * 2, 3.5, i, 0, 7); c.fill(); }
    c.strokeStyle = "rgba(250,232,200,.9)"; c.lineWidth = 4; c.beginPath(); for (i = -2; i < 3; i++) { c.moveTo(i * 28 - 6, -36); c.quadraticCurveTo(i * 28 + 8, 0, i * 28 - 6, 36); } c.moveTo(-80, 2); c.lineTo(80, 2); c.stroke(); c.restore();
    c.strokeStyle = "#1c0f16"; c.lineWidth = 9; c.beginPath(); c.moveTo(75, 0); c.quadraticCurveTo(100, -20, 92, -42); c.stroke(); c.strokeStyle = "#f3dfb8"; c.lineWidth = 4; c.stroke();
    c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.ellipse(-8, -21, 44, 5, 0, 0, 7); c.fill();
  }
  function ciabatta(c) {
    c.lineJoin = "round"; c.lineWidth = 6; c.strokeStyle = "#1c0f16";
    c.beginPath(); c.moveTo(-84, 14); c.bezierCurveTo(-88, -10, -40, -4, 0, 2); c.bezierCurveTo(40, 8, 88, -6, 88, 14); c.bezierCurveTo(88, 32, 40, 30, 0, 28); c.bezierCurveTo(-40, 32, -80, 34, -84, 14); c.closePath(); c.fillStyle = "#caa06a"; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(6, 6); c.bezierCurveTo(4, -44, 52, -46, 82, -4); c.bezierCurveTo(88, 8, 60, 12, 40, 10); c.closePath(); var g = c.createLinearGradient(0, -40, 0, 12); g.addColorStop(0, "#7fa7e0"); g.addColorStop(1, "#34549a"); c.fillStyle = g; c.fill(); c.stroke();
    c.fillStyle = "#fff"; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (p) { c.beginPath(); c.arc(46 + p[0] * 8, -18 + p[1] * 8, 7, 0, 7); c.fill(); }); c.fillStyle = "#ffd23c"; c.beginPath(); c.arc(46, -18, 6, 0, 7); c.fill();
  }
  // il porselo e' quello di Imperatore Porselo del Can, che corre verso destra. a = passo del galoppo
  function porselo(c, a, w) {
    var q = N.nuovi && N.nuovi.disegno && N.nuovi.disegno("nfc216-c"); if (!q || !q.cv) return;
    var u = Math.sin(a), h = w * q.cv.height / q.cv.width;
    c.save(); c.rotate(0.06 * Math.cos(a)); c.scale(1 + 0.07 * u, 1 - 0.06 * u); c.drawImage(q.cv, -w / 2, -h / 2, w, h); c.restore();
  }
  function grida(c, testo, x, y, px, col, a) {
    c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(-0.05); c.font = "italic 900 " + px + "px " + (N.CARATTERE || "Impact, Arial"); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = px * 0.24; c.strokeStyle = "#17102a"; c.strokeText(testo, 0, 0, 900); c.fillStyle = col; c.fillText(testo, 0, 0, 900); c.restore();
  }
  N.nonna = function (c, s) {
    if ((s.partita >>> 3) % 3 === 2 && N.nuovi && N.nuovi.disegno) N.nuovi.disegno("nfc216-c");      // si apre prima: al lancio deve esserci gia'
    var n = s.nonna; if (!n || s.fase !== "lotta" && s.fase !== "esito") return;
    var t = n.t, im = N.immagini && N.immagini[n.id], x0 = n.dir > 0 ? 0 : 1920;
    // lei: si affaccia, carica il braccio, tira e torna via
    if (t < 74 && im && im.parti) {
      var e = cl(t / 9), u = 1 - Math.pow(1 - e, 3) - Math.pow(cl((t - 60) / 13), 2), sw = t < 34 ? -0.16 * cl((t - 20) / 14) : t < 48 ? -0.16 + 0.44 * cl((t - 38) / 6) : 0.28 * (1 - cl((t - 48) / 10));
      c.save(); c.translate(x0 + n.dir * (-150 + 330 * u), 1010); c.scale(n.dir, 1); c.rotate(0.1 + sw);
      c.drawImage(im.parti[1], -250, -500, 500, 468);
      if (t < 44) { c.save(); c.translate(150, -300 - 60 * cl((t - 20) / 14)); c.rotate(-0.9 - 0.5 * cl((t - 20) / 14)); if (n.k === 2) { c.rotate(0.8); c.translate(10, -50); porselo(c, t * 0.5, 330); } else { c.scale(1.25, 1.25); (n.k ? ciabatta : salame)(c); } c.restore(); }
      c.restore();
      if (t > 8) grida(c, n.k === 2 ? "TE TIRO UN PORSELO!" : n.k ? "CIAPA A SAVATA!" : "MAGNA, CHE TE SI SECO!", x0 + n.dir * 560, 760, 84, n.k ? "#ff7a5a" : "#ffe25a", cl((t - 8) / 6) * cl((72 - t) / 8));
    }
    if (t < 44) return;
    c.save();
    if (N.regia && N.regia.inquadra) N.regia.inquadra(c);
    var y = N.terra - n.y, k = n.preso;
    if (n.k === 2) {                                     // il porselo non si ferma su nessuno: tira dritto
      var vola = t < 74, alto = Math.max(0.35, 1 - n.y / 500);
      c.fillStyle = "rgba(10,6,20,.35)"; c.beginPath(); c.ellipse(n.x, N.terra + 4, 120 * alto, 14 * alto, 0, 0, 7); c.fill();
      if (!vola) for (var j = 0; j < 4; j++) { var v = (t * 3 + j * 23) % 92; c.fillStyle = "rgba(226,206,180," + 0.4 * (1 - v / 92) + ")"; c.beginPath(); c.arc(n.x - n.dir * (110 + v * 1.6), N.terra - 6 - v * 0.35, 12 + v * 0.3, 0, 7); c.fill(); }
      c.save(); c.translate(n.x, y - 88); c.scale(n.dir, 1); if (vola) c.rotate((t - 74) * 0.21); porselo(c, t * 0.45, 400); c.restore();
      if (n.c) grida(c, n.a === 1 ? "PARÀ!" : "SGNEEK!", Math.max(300, Math.min(1620, n.x)), y - 290, 84, n.a === 1 ? "#8fe8ff" : "#ff9aa6", 1);
      else if (!vola && t % 44 < 26) grida(c, "SGNEEK!", Math.max(260, Math.min(1660, n.x)), y - 270, 58, "#ffd0cd", 1);
      c.restore(); return;
    }
    if (!k) {
      if (!n.k && t > 84) {                             // il salame per terra brilla e poi lampeggia prima di sparire
        var b = 0.5 + 0.5 * Math.sin(t * 0.12), q = c.createRadialGradient(n.x, y - 34, 4, n.x, y - 34, 150); q.addColorStop(0, "rgba(255,226,90," + (0.5 + 0.25 * b) + ")"); q.addColorStop(1, "rgba(255,226,90,0)"); c.fillStyle = q; c.fillRect(n.x - 150, y - 184, 300, 300);
        if (t > 420 && t % 10 < 4) { c.restore(); return; }
        c.fillStyle = "#ffe25a"; c.strokeStyle = "#17102a"; c.lineWidth = 6; c.lineJoin = "round"; var fy = y - 140 - 12 * b; c.beginPath(); c.moveTo(n.x - 24, fy); c.lineTo(n.x + 24, fy); c.lineTo(n.x, fy + 30); c.closePath(); c.stroke(); c.fill();
      }
      c.fillStyle = "rgba(10,6,20,.35)"; c.beginPath(); c.ellipse(n.x, N.terra + 4, 70, 11, 0, 0, 7); c.fill();
      if (n.k) { c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 7; c.lineCap = "round"; for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(n.x - n.dir * 90, y - 26 + i * 26); c.lineTo(n.x - n.dir * (180 + 50 * (i % 2)), y - 26 + i * 26); c.stroke(); } }
      c.translate(n.x, y - (n.k ? 0 : 32)); c.rotate(n.k ? t * 0.38 * n.dir : t < 84 ? t * 0.3 * n.dir : -0.12); c.scale(1.1, 1.1); (n.k ? ciabatta : salame)(c);
    } else {
      var g = n.k ? null : s.giocatori[n.a], a = cl((40 - k) / 14);
      if (g) grida(c, "+ VITA!", g.x, N.terra - 470 - k * 2.4, 76, "#8dff7a", a);
      else grida(c, n.a === 1 ? "PARÀ!" : "CIÒ, CIAPA!", Math.max(300, Math.min(1620, n.x)), y - 90 - k * 2, 78, n.a === 1 ? "#8fe8ff" : "#ff7a5a", a);
    }
    c.restore();
  };
})(window.NFC);
