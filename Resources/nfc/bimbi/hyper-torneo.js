/* Nutria Fight Club - torneo contro il computer (file di Hyper+, non del gioco).
 * Sette avversari sempre piu' forti, l'ultimo e' La Gran Nutria del Sile. Qui ci sono l'elenco, i conti e le schermate
 * tra un incontro e l'altro (tabellone, "continua?", finale); chi fa partire gli incontri e' hyper-host.html.
 * Chi vince tutti e sette senza mai usare "continua?" trova il boss finale (dio.js): se lo batte sblocca una forma alla volta.
 * Solo da soli: in rete non si usa, quindi puo' leggere l'orologio. JavaScript ES2017 (Safari di macOS Mojave).
 */
(function () {
  "use strict";
  var W = 1920, H = 1080, ORO = "#ffce42", CREMA = "#fff4d8", FONT = "NFC,'Arial Black',Impact,Arial,sans-serif";
  var SCALA = [[1, 1, 1, 1, 1, 2, 2], [1, 1, 2, 2, 2, 2, 3], [2, 2, 3, 3, 3, 3, 3]], BOSS = "nfc35", DIO = ["nfc68", "nfc69", "nfc70", "nfc71"];

  function crea(o) {
    var N = o.nfc, tono = window.HyperIntro ? window.HyperIntro.tono : function () {}, rumore = window.HyperIntro ? window.HyperIntro.rumore : function () {};
    var T = { n: 0, io: null, livello: 2, elenco: [], continua: 0, perfetti: 0, passi: 0, pagina: "", nato: 0, scelta: false, dio: false, battuto: false, aperto: "" };
    // sei avversari a caso, poi il capo. Due sono colleghi, prima quelli ancora da sbloccare: chi si batte si sblocca (lo segna Hyper+)
    var chiusi = o.chiusi || [], colleghi = o.colleghi || [];
    function mescola(l) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), q = l[i]; l[i] = l[j]; l[j] = q; } return l; }
    function daSbloccare(id) { return chiusi.indexOf(id) >= 0; }
    var due = mescola(colleghi.filter(daSbloccare)).concat(mescola(colleghi.filter(function (id) { return !daSbloccare(id); }))).slice(0, 2);
    var l = mescola(o.elenco.filter(function (id) { return id !== BOSS && id !== "nfc31" && colleghi.indexOf(id) < 0; }));
    T.elenco = mescola(due.concat(l).slice(0, 6)).concat([BOSS]);
    if (o.dei) {                                                 // i due tornei nuovi. Dei: sei a caso e in fondo Imperatore Triplo Porselin. Bestiario Veneto: Basabanchi sulla porta, Porselo Fogoso a meta' e in fondo Chei Cani
      var U = N.nuovi, di = function (n) { return U.ID.filter(function (id) { return N.dati[id].nome === n; })[0]; }, porta = di("Basabanchi"), guardia = di("Porselo Fogoso"), re = di("Imperatore Triplo Porselin"), q;
      if (o.dei === "furia") T.elenco = N.furia.ID.slice();          // la Furia degli Imperatori: sempre in quest'ordine, e ognuno muta
      else if (o.dei === "dei") T.elenco = mescola(U.dei.filter(function (id) { return id !== re; })).slice(0, 6).concat([re]);
      else { q = mescola(U.ID.filter(function (id) { return U.dei.indexOf(id) < 0 && N.dati[id].nuovo && [porta, guardia, U.capo].indexOf(id) < 0 && !N.dati[id].costume; })); T.elenco = [porta, q[0], q[1], guardia, q[2], q[3], U.capo]; }
    }
    var BESTIE = o.dei === "bestie", FURIA = o.dei === "furia", TOT = T.elenco.length;

    var ritratti = {};
    function ritratto(id) {
      if (!ritratti[id]) { var im = new Image(); im.src = "personaggi/" + id + "/ritratto.png"; ritratti[id] = im; }
      return ritratti[id];
    }
    T.elenco.forEach(ritratto);
    // dopo la Gran Nutria, a chi ha vinto tutto senza rivincite si presenta il boss finale (dio.js)
    function lui() { return T.dio ? DIO[0] : T.elenco[T.n]; }
    function pagina(p) { T.pagina = p; voce(p); T.nato = Date.now(); suonato = -1; }
    function voce(p) {                                           // l'arbitro presenta il torneo, l'ultimo incontro e com'e' finita
      var V = window.HyperVoci; if (!V) return;
      if (p === "tabellone") { if (T.n === 0) V.pagina("tabellone", o.dei); else if (T.n === TOT - 1) V.pagina("ultimo", o.dei); }
      else if (p === "vinto" || p === "continua") V.pagina(p, p === "vinto" ? o.dei : ""); else if (p === "boss") V.pagina("boss"); else if (p === "perso") V.pagina("finezogo");
      if (p === "vinto" && T.record) setTimeout(function () { if (T.pagina === "vinto") V.di("record"); }, 2600);
    }
    function eta() { return (Date.now() - T.nato) * 0.06; }      // in sessantesimi, come il gioco
    var suonato = -1;

    // ------------------------------------------------------------------ disegno
    function testo(c, t, x, y, corpo, colore, lato, largo, bordo) {
      c.font = "italic 900 " + corpo + "px " + FONT; c.textAlign = lato || "left"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.lineWidth = bordo || Math.max(5, corpo * 0.2); c.strokeStyle = "#120a18";
      c.strokeText(t, x, y, largo || 1700); c.fillStyle = colore; c.fillText(t, x, y, largo || 1700);
    }
    function lamina(c, x, y, w, h, k, col) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w + k, y); c.lineTo(x + w - k, y + h); c.lineTo(x - k, y + h); c.closePath(); c.fillStyle = col; c.fill(); }
    function esce(u) { u = Math.max(0, Math.min(1, u)); return 1 - Math.pow(1 - u, 3); }
    var fondi = {};
    function luogo(id) {                                         // arena di casa del personaggio, dietro al tabellone
      var k = -1, a = null;
      N.personaggi.forEach(function (p, i) { if (p.id === id) k = i; });
      var n = N.casa && N.casa(k) && N.casa(k)[0];
      N.scene.forEach(function (s) { if (s.nome === n) a = s.id; });
      a = a || "01-restera";
      if (N.sfondoPronto) N.sfondoPronto(a);      // intanto arriva quello in grande per l'incontro
      if (!fondi[a]) { var im = new Image(); im.src = "scene/" + a + "/arena.jpg"; fondi[a] = im; }
      return fondi[a];
    }
    function sfondo(c, id, t) {
      c.fillStyle = "#0f0e1c"; c.fillRect(0, 0, W, H);
      var im = luogo(id);
      if (im.complete && im.naturalWidth) { var k = 1.06 + 0.04 * Math.sin(t * 0.008); c.drawImage(im, W / 2 - W * k / 2 + 30 * Math.sin(t * 0.005), H / 2 - H * k / 2, W * k, H * k); }
      var g = c.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "rgba(10,7,24,.97)"); g.addColorStop(0.44, "rgba(12,8,28,.86)"); g.addColorStop(1, "rgba(12,8,28,.22)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    var base = null;
    function figura(c, id, x, y, k, t, nero, ballo) {
      if (!base) base = N.crea({ seme: 1, p1: { personaggio: "01-nane" }, p2: { personaggio: "02-bepi" }, scena: "00-palestra", modo: "partita" }).stato();
      var g = Object.assign({}, base.giocatori[1], { id: id, x: 0, y: 0, verso: ballo ? 1 : -1 }), altro = Object.assign({}, base.giocatori[0], { id: id === "nfc7" ? "nfc8" : "nfc7" });
      var s = Object.assign({}, base, { fase: "lotta", tick: Math.floor(t), giocatori: [altro, g], proiettili: [], effetti: [], gelo: 0, scossa: 0 });
      c.save();
      try {
        if (ballo) N.spettacolo.balla(c, s, 1, x, Math.floor(t), k);
        else { c.translate(x, y); c.scale(k, k); c.translate(0, -N.terra); N.figura(c, s, g, 1); }
      } catch (e) { /* senza figura */ }
      c.restore();
    }
    function caselle(c, t) {                                     // il tabellone: dal basso verso il capo in cima
      T.elenco.forEach(function (id, i) {
        var y = 930 - i * 122, u = esce((t - i * 3) / 14), x = 120 + i * 13 - (1 - u) * 900, ora = i === T.n, fatto = i < T.n, capo = i === TOT - 1, noto = fatto || ora || !capo;
        lamina(c, x - 6, y - 56, 652, 108, 14, "#0a0716"); lamina(c, x, y - 50, 640, 96, 13, ora ? "#a8371c" : fatto ? "#2b2742" : "#1d1a33");
        if (ora) { c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.14); lamina(c, x, y - 50, 640, 96, 13, ORO); c.globalAlpha = 1; }
        c.save(); c.beginPath(); c.arc(x + 74, y - 2, 42, 0, 7); c.fillStyle = "#3a3158"; c.fill(); c.clip();
        var im = ritratto(id);
        if (im.complete && im.naturalWidth) {
          if (!noto) c.globalAlpha = 0.16;
          c.drawImage(im, x + 74 - 62, y - (FURIA ? 78 : 50), 124, 124 * im.naturalHeight / im.naturalWidth);
          c.globalAlpha = 1;
        }
        if (fatto) { c.fillStyle = "rgba(20,14,40,.55)"; c.fillRect(x, y - 60, 200, 120); }
        c.restore();
        c.beginPath(); c.arc(x + 74, y - 2, 43, 0, 7); c.lineWidth = 5; c.strokeStyle = ora ? ORO : fatto ? "#6a6390" : "#8d7650"; c.stroke();
        testo(c, noto ? N.dati[id].nome.toUpperCase() : "???", x + 142, y - 2, 34, fatto ? "#8f88b2" : "#fff8df", "left", 400);
        if (fatto) { c.save(); c.translate(x + 585, y - 2); c.rotate(-0.12); testo(c, "K.O.", 0, 0, 40, "#ff5a3c", "center"); c.restore(); }
        else testo(c, String(i + 1), x + 590, y - 2, 44, ora ? "#fff" : "#5c5580", "center");
      });
    }
    function tabellone(c, t) {
      var id = T.elenco[T.n], capo = T.n === TOT - 1;
      sfondo(c, id, t); caselle(c, t);
      var u = esce((t - 10) / 18), x = 1380 + (1 - u) * 900;
      c.globalAlpha = 0.6; c.fillStyle = "#08050f"; c.beginPath(); c.ellipse(x, 902, 290, 38, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      figura(c, id, x, 900, capo ? 0.98 : 1.2, t);
      testo(c, capo ? (FURIA ? "L’ULTIMO IMPERATORE" : BESTIE ? "FINALE DEL BESTIARIO" : o.dei ? "FINALE DEGLI IMPERATORI" : "FINALE") : "INCONTRO " + (T.n + 1) + " DI " + TOT, 1380, 92, 46, ORO, "center");
      testo(c, N.dati[id].nome.toUpperCase(), 1380, 164, 84, "#fff8df", "center", 1000);
      if (capo && t > 26) testo(c, FURIA ? "“Sete volte me copi, sete volte torno.”" : BESTIE ? "“Buuu! Ve speto tuti.”" : o.dei ? "“Semo in tre, e gavemo fame.”" : "“Il fiume è mio.”", 1380, 246, 40, "#8ff5dc", "center");
      var luogoN = -1; N.personaggi.forEach(function (p, i) { if (p.id === id) luogoN = i; });
      if (N.casa && N.casa(luogoN) && !capo) testo(c, N.casa(luogoN)[0], 1380, 236, 32, "#cfc6ea", "center", 900);
      if (t > 26 && (o.dei ? !mio(id) : daSbloccare(id) && colleghi.indexOf(id) >= 0)) testo(c, o.dei ? BESTIE ? "SE VINCI, LA BESTIA È TUA" : "SE VINCI, L’IMPERATORE È TUO" : "NUTRIA DA SBLOCCARE: SE VINCI È TUA", 1380, 288, 34, "#6affef", "center", 1000);
      if (t > 50 && Math.floor(t / 22) % 2) testo(c, o.tocco ? "TOCCA PER COMBATTERE" : "INVIO PER COMBATTERE", 1380, 1010, 40, ORO, "center");
    }
    function boss(c, t) {                                        // la Gran Nutria era solo la portinaia
      sfondo(c, DIO[0], t);
      c.fillStyle = "rgba(4,8,20," + (0.35 + 0.2 * Math.sin(t * 0.05)) + ")"; c.fillRect(0, 0, W, H);
      var u = esce((t - 16) / 40), e = t % 140;
      N.dio.ritratto(c, 0, 1390, 1130 + (1 - u) * 260, 1010 + 8 * Math.sin(t * 0.04), u);
      if (e < 9 && t > 30) { c.fillStyle = "rgba(220,255,248," + 0.3 * (1 - e / 9) + ")"; c.fillRect(0, 0, W, H); }
      testo(c, "SETTE SU SETTE, SENZA RIVINCITE", 110, 170, 44, ORO, "left", 900);
      testo(c, "BOSS FINALE", 104, 290, 130, "#8ff5dc", "left", 900);
      testo(c, "IMPERATORE NUTRIA", 108, 420, 100, "#fff8df", "left", 900);
      ["La Gran Nutria? Na portinara.", "El paron so mi. Vien su, che te bagno."].forEach(function (r, i) { if (t > 50 + i * 40) testo(c, r, 110, 550 + i * 62, 46, "#fff8df", "left", 860); });
      if (t > 130) testo(c, avuti() < 4 ? "SE LO BATTI: " + N.dati[DIO[avuti()]].nome.toUpperCase() + (avuti() === 3 ? ", IL VESTITO NUOVO" : " È TUO") : "Tre forme, una vita lunga tre volte la tua.", 110, 730, 38, "#6affef", "left", 860);
      if (t > 60 && Math.floor(t / 22) % 2) testo(c, o.tocco ? "TOCCA PER COMBATTERE" : "INVIO PER COMBATTERE", 110, 960, 44, ORO, "left");
    }
    function mio(id) { return (o.miei ? o.miei() : []).indexOf(id) >= 0; }
    function avuti() { return DIO.filter(function (id) { return (o.miei ? o.miei() : []).indexOf(id) >= 0; }).length; }
    function continua(c, t) {
      var id = lui(), resta = Math.max(0, 9 - Math.floor(t / 60));
      sfondo(c, id, t);
      c.fillStyle = "rgba(10,6,22,.6)"; c.fillRect(0, 0, W, H);
      figura(c, T.io, 560, 940, 1.25, t * 0.5);
      testo(c, "CONTINUA?", 1330, 330, 130, "#fff8df", "center", 1000);
      var k = 1 + 0.5 * Math.pow(1 - (t % 60) / 60, 5);
      c.save(); c.translate(1330, 570); c.scale(k, k); testo(c, String(resta), 0, 0, 280, resta < 4 ? "#ff5a3c" : ORO, "center"); c.restore();
      testo(c, o.tocco ? "TOCCA: RIVINCITA" : "INVIO: RIVINCITA", 1330, 800, 48, "#fff8df", "center");
      testo(c, "contro " + N.dati[id].nome, 1330, 866, 34, "#cfc6ea", "center", 900);
      if (suonato !== resta) { suonato = resta; tono(resta < 4 ? 660 : 440, 0.12, "square", 0.06); }
    }
    function conti() {
      var s = Math.round(T.passi / 60), m = Math.floor(s / 60);
      return [["TEMPO", m + ":" + String(100 + s % 60).slice(1)], ["ROUND PERFETTI", String(T.perfetti)], ["RIVINCITE", String(T.continua)], ["LIVELLO", ["FACILE", "NORMALE", "DIFFICILE"][T.livello - 1]]];
    }
    function titoli(c, t, vinto) {
      sfondo(c, T.io, t);
      if (vinto) {
        c.fillStyle = "rgba(10,6,32,.72)"; c.fillRect(0, 0, W, H);
        c.save(); c.translate(0, 40);
        N.spettacolo.palco(c, T.io, 560, Math.floor(t), -1, esce(t / 20)); figura(c, T.io, 560, 0, 1.2, t, false, true); N.spettacolo.palco(c, T.io, 560, Math.floor(t), 1, esce(t / 20));
        c.restore();
      } else { c.fillStyle = "rgba(10,6,22,.6)"; c.fillRect(0, 0, W, H); figura(c, T.io, 560, 940, 1.2, t * 0.4); }
      var u = esce(t / 16), x = 1330 + (1 - u) * 1000;
      testo(c, vinto ? FURIA ? "L’IMPERATORE TE VARDA E TASE" : BESTIE ? "PARON DEA STÀEA" : o.dei ? "PARON DEL CIEO" : T.battuto ? "PIÙ DE IMPERATORE NUTRIA" : "CAMPIONE DEL SILE" : "FINE DEL TORNEO", x, 190, 96, vinto ? ORO : "#ff8a5c", "center", 1080);
      testo(c, N.dati[T.io].nome.toUpperCase(), x, 288, 62, "#fff8df", "center", 1000);
      testo(c, vinto ? T.battuto ? "Tre forme, un’eclissi, e sei ancora in piedi." : FURIA ? "Sei Imperatori, diciassette forme. Sora de ti, pì nissun." : BESTIE ? "Sette su sette: le bestie mangiano dalla tua mano." : o.dei ? "Sette su sette: in cielo comandi tu." : T.dio ? "Il torneo è tuo. Lui, per stavolta, resta sul trono." : T.continua ? "Sette su sette! Vinci senza rivincite: c’è qualcuno più in alto." : "Sette su sette: il fiume ha un nuovo re." : "Arrivi all’incontro " + (T.n + 1) + " di 7.", x, 366, 34, "#cfc6ea", "center", 1000);
      conti().forEach(function (r, i) {
        var q = esce((t - 24 - i * 9) / 12), yy = (T.premio ? 508 : 480) + i * 88, xx = 1330 + (1 - q) * 1100;
        lamina(c, xx - 400, yy - 36, 800, 72, 10, "rgba(18,12,38,.92)");
        testo(c, r[0], xx - 370, yy, 34, "#cfc6ea", "left", 420); testo(c, r[1], xx + 370, yy, 44, ORO, "right", 360);
      });
      if (T.premio && t > 60) testo(c, T.premio, 1330, 420, 36, "#6affef", "center", 1060);
      if (T.aperto && t > 80) testo(c, T.aperto, 1330, 924, 38, "#6affef", "center", 1060);
      if (T.record && t > 70) testo(c, "NUOVO RECORD!", 1330, 868, 48, Math.floor(t / 10) % 2 ? "#fff" : "#7af5e0", "center");
      if (t > 90 && Math.floor(t / 24) % 2) testo(c, o.tocco ? "TOCCA PER UN NUOVO TORNEO" : "INVIO: NUOVO TORNEO     ESC: CHIUDI", 1330, 980, 36, ORO, "center");
    }
    function disegna(cv) {
      var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
      if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
      var c = cv.getContext("2d"), z = Math.min(cv.width / W, cv.height / H), t = eta();
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, cv.width, cv.height);
      c.save(); c.setTransform(z, 0, 0, z, (cv.width - W * z) / 2, (cv.height - H * z) / 2);
      c.beginPath(); c.rect(0, 0, W, H); c.clip();
      if (T.pagina === "tabellone") tabellone(c, t); else if (T.pagina === "boss") boss(c, t); else if (T.pagina === "continua") continua(c, t); else titoli(c, t, T.pagina === "vinto");
      c.restore();
    }

    // ------------------------------------------------------------------ andamento
    return {
      T: T,
      aggiorna: function (c) { chiusi = c; },                      // qualcuno si e' appena sbloccato
      primo: function () { return T.elenco[0]; },
      pagina: function () { return T.pagina; },
      inizia: function (io, livello) { T.io = io; T.livello = livello; ritratto(io); pagina("tabellone"); },
      sfida: function () { T.pagina = ""; return { io: T.io, lui: lui(), dio: T.dio, livello: T.dio ? T.livello : (FURIA ? SCALA[T.livello - 1][Math.min(6, T.n + 1)] : SCALA[T.livello - 1][T.n]) }; },
      esito: function (r, passi) {                                // chiamato quando il giocatore lascia il ballo della vittoria
        T.passi += passi;
        T.pagina = "";
        if (T.dio) {
          if (r.vincitore === 1) { T.battuto = true; T.premio = T.prima < 4 ? "SBLOCCATO: " + N.dati[DIO[T.prima]].nome.toUpperCase() + (T.prima < 3 ? "  –  battilo ancora: ne hai " + (T.prima + 1) + " su 4" : "  –  nella scelta, confermalo col CALCIO") : ""; return pagina("vinto"); }
          suonato = -1;
          return pagina("continua");
        }
        if (r.vincitore === 1) {
          if (r.danni && r.danni.p2 === 0) T.perfetti++;
          if (++T.n >= TOT) { T.n = TOT; T.aperto = (o.apre && o.apre()) || ""; T.record = segna(); if (T.continua || !N.dio || o.dei) return pagina("vinto"); T.dio = true; T.prima = avuti(); N.dio.prepara(null); return pagina("boss"); }
          return pagina("tabellone");
        }
        suonato = -1;
        pagina("continua");
      },
      disegna: disegna,
      // passo del tempo: "sfida" quando si deve combattere, "nuovo" per ricominciare da capo
      avanti: function (premuto) {
        var t = eta();
        if (T.pagina === "tabellone" || T.pagina === "boss") { if ((premuto && t > (T.dio ? 60 : 40)) || t > (T.dio ? 900 : 420)) { rumore(0.3, 0.12, 0, 900); tono(196, 0.5, "square", 0.05, 0, 98); return "sfida"; } }
        else if (T.pagina === "continua") {
          if (premuto && t > 30) { T.continua++; return "sfida"; }
          if (t > 600) { pagina(T.dio ? "vinto" : "perso"); tono(196, 1.2, "sine", 0.2, 0, 55); }
        } else if (T.pagina && premuto && t > 90) return "nuovo";
        return "";
      }
    };
    function segna() {                                            // record personale di tempo per livello, solo su questo Mac
      var k = "nfc-torneo-" + (o.dei ? o.dei + "-" : "") + T.livello, v = 0;
      try { v = +localStorage.getItem(k) || 0; if (!v || T.passi < v) { localStorage.setItem(k, T.passi); return true; } } catch (e) { /* senza record */ }
      return false;
    }
  }
  window.HyperTorneo = { crea: crea };
})();
