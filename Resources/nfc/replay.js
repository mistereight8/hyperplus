/* Replay del K.O. L'incontro si rigioca da solo: si tengono una fotografia dello stato ogni mezzo secondo e i tasti premuti,
   e un secondo motore rifa' gli ultimi istanti al rallentatore. Non tocca la partita vera: solo disegno, a partita gia' finita. */
(function () {
  "use strict";
  var FOTO = 30, PRIMA = 54, DOPO = 9;
  function crea(N, opzioni) {
    var foto = [], tasti = [], ko = -1, via = 0, giro = null, stati = null, attivo = false, fatto = null, colpo = false, ultimaFase = "";
    var R = {
      attivo: function () { return attivo; },
      // a ogni passo dell'incontro, subito prima e subito dopo
      prima: function (s, a, b) {
        if (s.fase !== "lotta") return;
        if (s.tick % FOTO === 0 || !foto.length) { foto.push(s); if (foto.length > 6) foto.shift(); }
        tasti.push([s.tick, a, b]); if (tasti.length > 200) tasti.shift();
      },
      dopo: function (s) {
        if (ultimaFase === "lotta" && s.fase !== "lotta") ko = s.round.length && s.round[s.round.length - 1].ko ? s.tick : -1;
        if (s.fase === "round" && ultimaFase !== "round") { foto = []; tasti = []; }
        ultimaFase = s.fase;
      },
      // prepara gli ultimi istanti; falso se non c'e' un K.O. da rivedere
      parti: function (alTermine) {
        if (ko < 0 || !foto.length) return false;
        var da = Math.max(foto[0].tick, ko - PRIMA), base = foto[0];
        foto.forEach(function (q) { if (q.tick <= da) base = q; });
        try {
          giro = N.crea(opzioni); giro.carica(base); stati = [];
          tasti.forEach(function (t) {
            if (t[0] < base.tick) return;
            var q = giro.stato(); if (q.tick !== t[0] || q.fase !== "lotta") return;
            if (q.tick >= da) stati.push(q);
            giro.passo(t[1], t[2]);
          });
          for (var i = 0; i < DOPO; i++) { var z = giro.stato(); z.fase = "lotta"; z.effetti = z.effetti || []; stati.push(z); giro.passo(0, 0); }
        } catch (e) { return false; }
        if (stati.length < 24) return false;
        via = performance.now(); attivo = true; colpo = false; fatto = alTermine;
        return true;
      },
      salta: function () { if (attivo && performance.now() - via > 350) chiudi(); },
      disegna: function (tela) {
        var n = stati.length - DOPO, p = posto((performance.now() - via) * 0.06, n);
        if (p >= stati.length - 1) { chiudi(); return false; }
        var j = Math.floor(p), u = p - j, a = stati[j], b = stati[j + 1], s = JSON.parse(JSON.stringify(a));
        // tra un passo e l'altro i corpi scorrono: al rallentatore non si vedono gli scatti
        s.giocatori.forEach(function (g, i) { var h = b.giocatori[i]; if (Math.abs(h.x - g.x) < 90) g.x += (h.x - g.x) * u; if (Math.abs(h.y - g.y) < 90) g.y += (h.y - g.y) * u; });
        s.proiettili.forEach(function (q, i) { var h = b.proiettili[i]; if (h && h.da === q.da && Math.abs(h.x - q.x) < 90) { q.x += (h.x - q.x) * u; q.y += (h.y - q.y) * u; } });
        var voci = N.pubblico && N.pubblico.voci; if (voci) N.pubblico.voci = function () {};
        N.disegna(tela, s);
        if (voci) N.pubblico.voci = voci;
        if (!colpo && j >= n - 1) { colpo = true; if (window.NFCSuono) window.NFCSuono.suona("ko"); }
        cornice(tela, p, n);
        return true;
      }
    };
    function chiudi() { attivo = false; giro = stati = null; foto = []; tasti = []; ko = -1; var q = fatto; fatto = null; if (q) q(); }
    // tempo della pellicola: svelta all'inizio, lentissima attorno al colpo
    function posto(t, n) {
      var a = Math.max(0, n - 15), t1 = a / 0.72, t2 = t1 + (n + 5 - a) / 0.2;
      return t < t1 ? t * 0.72 : t < t2 ? a + (t - t1) * 0.2 : n + 5 + (t - t2) * 0.4;
    }
    function cornice(tela, p, n) {
      var c = tela.getContext("2d"), z = Math.min(tela.width / 1920, tela.height / 1080), T = performance.now() - via;
      c.save(); c.setTransform(z, 0, 0, z, (tela.width - 1920 * z) / 2, (tela.height - 1080 * z) / 2);
      var e = Math.min(1, T / 180), g = c.createLinearGradient(0, 0, 0, 1080);
      c.fillStyle = "#07050f"; c.fillRect(-900, -2, 3720, 172 * e); c.fillRect(-900, 1082 - 132 * e, 3720, 140);
      g.addColorStop(0, "rgba(20,16,60,.34)"); g.addColorStop(0.5, "rgba(20,16,60,0)"); g.addColorStop(1, "rgba(20,16,60,.34)");
      c.fillStyle = g; c.fillRect(0, 0, 1920, 1080);
      if (Math.abs(p - n) < 0.55) { c.globalAlpha = 0.5 * (1 - Math.abs(p - n) / 0.55); c.fillStyle = "#fff"; c.fillRect(-900, 0, 3720, 1080); c.globalAlpha = 1; }
      c.globalAlpha = e; c.textBaseline = "middle"; c.lineJoin = "round";
      if (Math.floor(T / 420) % 2 === 0) { c.fillStyle = "#ff3b2e"; c.beginPath(); c.arc(86, 86, 21, 0, 7); c.fill(); }
      c.font = "italic 900 84px " + (N.CARATTERE || "Arial Black, Arial"); c.textAlign = "left"; c.fillStyle = "#fff8df"; c.fillText("REPLAY", 128, 90);
      c.textAlign = "right"; c.font = "italic 900 46px " + (N.CARATTERE || "Arial Black, Arial"); c.fillStyle = "#ffce42"; c.fillText("VARDA CHE BOTA!", 1850, 90);
      c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(70, 1012, 1780, 8); c.fillStyle = "#ffce42"; c.fillRect(70, 1012, 1780 * Math.min(1, p / (stati.length - 1)), 8);
      c.restore();
    }
    return R;
  }
  window.HyperReplay = { crea: crea };
})();
