/* Nutria Fight Club - chi parla durante l'incontro (file di Hyper+): la super gridata, il nome nuovo di chi muta, l'arbitro.
 * Guarda soltanto lo stato e si accorge dei cambiamenti: non tocca niente, quindi in rete ognuno sente le sue. Le grida stanno in voci-super.js (4 MB), caricato al primo incontro.
 *   HyperVoci.segui(stato, io, suoni)   io = 1 o 2, il giocatore di questo Mac     HyperVoci.carica()     HyperVoci.di("sfida")     HyperVoci.pagina("continua", "dei")
 * Le frasi dell'arbitro che mancano tacciono e basta. Le speciali (voci-mosse.js, solo Ostaria) si sentono la prima volta di ogni round e poi una su tre, mai sopra a un'altra voce. Il cronista (voci-cronista.js) parla solo quando tacciono tutti, e chiunque lo puo' interrompere.
 */
(function () {
  "use strict";
  var chiesto = false, prima = null;
  // super che restano mute in Dotrina anche se la scritta e' rimasta uguale
  function zitte(id) { return !!window.NFC_DOTRINA && (window.NFC_ZITTI || []).indexOf(id) >= 0; }
  function carica() { if (chiesto) return; chiesto = true; var s = document.createElement("script"); s.src = window.NFC_FILE ? window.NFC_FILE("voci-super.js") : "voci-super.js"; s.onerror = function () { chiesto = false; }; document.head.appendChild(s); if (!window.NFC_DOTRINA) setTimeout(function () { var m = document.createElement("script"); m.src = "voci-mosse.js"; document.head.appendChild(m); }, 1200);
    setTimeout(function () { var c = document.createElement("script"); c.src = "voci-cronista.js"; document.head.appendChild(c); }, 2600); }
  var cronaca = false, detta = null;      // sta parlando il cronista: chiunque altro puo' togliergli la parola
  function libera(io) { var S = window.NFCSuono; return !!(S && S.voce && (!(S.parlando && S.parlando()) || (cronaca && !io))); }
  // quello che si legge a schermo, se e' stato registrato: speciali e frasi degli Dei
  function leggi(testo, dopo) { var m = window.NFC_MOSSE && window.NFC_MOSSE[testo]; if (!m || window.NFC_DOTRINA || !libera()) return false; cronaca = false; window.NFCSuono.voce("mossa:" + testo, m, dopo); return true; }
  // il cronista: dice la frase che si legge in basso, se e' registrata (quelle coi nomi no) e se non parla nessuno; finche' la scritta e' fresca ci riprova
  function commenta(s) {
    var v = window.NFC.cronista && window.NFC.cronista.voce && window.NFC.cronista.voce(), m; if (!v || v === detta || s.fase === "fine" || s.fase === "round" || s.fase === "chiudi") return;
    if (s.tick - v.t > v.d * 0.5 || s.tick < v.t) { detta = v; return; }
    m = window.NFC_CRONACA && window.NFC_CRONACA[v.testo]; if (!m) { detta = v; return; }
    if (!libera(true)) return; detta = v; cronaca = true; window.NFCSuono.voce("cronaca:" + v.testo, m);
  }
  function di(chiave, dopo) {
    var N = window.NFC, q = N && N.dati && N.dati[chiave], G = window.NFC_GRIDA || {}, g = G[chiave] || (q && q.costume && G[q.costume]);      // un costume grida come chi lo porta
    if (!g || !window.NFCSuono || !window.NFCSuono.voce) return;
    if (g[0] && q && (zitte(chiave) || q.mosse[4].nome !== g[0])) return;      // la voce dice il nome vero della super: se a schermo ce n'e' un altro, tace
    cronaca = false; window.NFCSuono.voce("grida:" + chiave, g[1], dopo);
  }
  function ce(k) { return !!(window.NFC_GRIDA && window.NFC_GRIDA[k]); }
  function nome(id) { cronaca = false; if (window.NFCSuono && window.NFCSuono.nome) window.NFCSuono.nome(id, 0.05); }
  function segui(s, io, suoni) {
    carica();
    var d = s.dio, a = { f: s.fase, r: s.round.length, m: s.muta ? s.muta.a : "", d: d && d.tras ? d.tras.n : 0, t: s.fase === "round" ? 85 - s.attesa : -999, s: s.giocatori.map(function (g) { return g.azione === 4 ? g.t : -1; }), k: s.giocatori.map(function (g) { return g.azione === 2 || g.azione === 3 ? g.azione : 0; }), su: s.giocatori.map(function (g) { return g.super >= 100; }), v: s.giocatori.map(function (g) { return g.vita; }), id: s.giocatori.map(function (g) { return g.id; }) }, p = prima;
    prima = a;
    if (!p || p.r > a.r || s.modo === "allenamento") return;
    if (a.m && !p.m) a.parla = p.parla = 0;
    if (s.muta && s.muta.t > 40 && a.m !== p.detto) { a.detto = a.m; nome(a.m); } else a.detto = a.m ? p.detto : "";
    if (a.d && !p.d) nome(a.d === 1 ? "nfc69" : "nfc70");                 // le due trasformazioni di Imperatore Nutria
    a.s.forEach(function (t, i) {
      if (t >= 0 && (p.s[i] < 0 || t < p.s[i])) di(a.id[i]);
      if (a.id[i] === "nfc149" && p.v[i] >= 500 && a.v[i] < 500 && a.v[i] > 0 && !window.NFC_DOTRINA) nome("furioso");      // Gianni Fagianni perde la pazienza
      if (!d && a.id[i] === "nfc227" && !s.round.length && s.fase === "round" && window.NFC.battute && p.t <= a.t) { var da = window.NFC.battute.durata + a.t; if (da >= 60 && window.NFC.battute.durata + p.t < 60) nome("fenex"); }
    });
    a.dette = p.dette && p.r === a.r ? p.dette : {}; a.pronta = p.pronta; a.fia = p.fia;
    a.k.forEach(function (k, i) {
      if (!k || k === p.k[i] || a.f !== "lotta") return;
      var q = window.NFC.dati[a.id[i]], n = i + "/" + k, v = a.dette[n] = (a.dette[n] || 0) + 1; if (q && v % 3 === 1) leggi(q.mosse[k].nome);
    });
    if (a.f === "lotta" && io && libera()) {
      if (!a.pronta && a.su[io - 1] && !p.su[io - 1]) { a.pronta = 1; di("superpronta"); }
      else if (!a.fia && a.v.some(function (v, i) { return v > 0 && v < 120 && p.v[i] >= 120; })) { a.fia = 1; di("fia"); }
    }
    if (p.t < 2 && a.t >= 2 && a.t < 20) {
      var q = d ? "boss" : s.spareggio ? "spareggio" : s.punti[0] === 1 && s.punti[1] === 1 ? "roundf" : "round" + (s.round.length + 1);
      di(ce(q) || d ? q : "round");
    }
    if (a.f === "chiudi" && p.f !== "chiudi") di("grazia");
    a.no = s.nonna ? 1 : 0; if (a.no && !p.no && ce("nonna" + s.nonna.k)) di("nonna" + s.nonna.k, 0.12);      // la nonna grida quello che tira: 0 salame, 1 ciabatta, 2 porselo
    a.w = s.sfonda ? 1 : 0; if (a.w && !p.w) { var w = "muro" + (s.sfondi || 1); di(ce(w) ? w : "ancora"); }
    a.sec = a.f === "lotta" && s.tempo <= 300 ? Math.ceil(s.tempo / 60) : 0; if (a.sec && a.sec !== p.sec) di("c" + a.sec);      // gli ultimi cinque secondi
    a.zitto = p.zitto > s.tick + 400 ? 0 : p.zitto || 0;      // contro e parate perfette capitano spesso: una voce ogni sei secondi al massimo
    if (suoni && s.tick > a.zitto && a.f === "lotta") { var e = suoni.indexOf("contro") >= 0 ? "contro" : suoni.indexOf("perfetta") >= 0 ? "parata" : ""; if (e && ce(e)) { di(e); a.zitto = s.tick + 360; } }
    if (p.t < 54 && a.t >= 54 && a.t < 80) di("combatemo");
    if (a.f === "esito" && p.f !== "esito" && s.round.length) {
      var u = s.round[s.round.length - 1]; di(u.ko ? "ko" : "tempo", 0.1);
      a.poi = !u.vincitore ? (u.ko && ce("tutido") ? "tutido" : "pari") : s.giocatori[u.vincitore - 1].vita === 1000 ? "perfetto" : ""; a.quando = s.tick + 75;
    } else { a.poi = p.poi; a.quando = p.quando; }
    if (a.poi && s.tick >= a.quando) { di(a.poi); a.poi = ""; }
    if (!a.poi) commenta(s);
  }
  // aspetta che le voci siano arrivate: serve all'inizio di una sfida, quando si sta ancora caricando
  function attendi(chiave) { var n = 0, t; carica(); t = setInterval(function () { if (++n > 80) return clearInterval(t); if (!window.NFC_GRIDA) return; clearInterval(t); di(chiave); }, 100); }
  // schermate fuori dall'incontro: scelta (scelta0..3, una per pagina), torneo ("" , "dei", "bestie", "furia"), sfasciare il plotter
  var PAGINE = { scelta0: "cata0", scelta1: "cata1", scelta2: "cata2", scelta3: "furia", scelta4: "cata4", "tabellone": "torneo", "tabellone-dei": "torneodei", "tabellone-bestie": "bestiario", "tabellone-furia": "furia", "ultimo": "finale", "ultimo-dei": "finale", "ultimo-bestie": "finale", "ultimo-furia": "ultimo",
    "vinto": "campione", "vinto-dei": "paroncieo", "vinto-bestie": "paronstaea", "vinto-furia": "varda" };
  function pagina(p, tipo) { attendi(PAGINE[p + (tipo ? "-" + tipo : "")] || p); }
  window.HyperVoci = { attendi: attendi, pagina: pagina, segui: segui, carica: carica, di: di, leggi: leggi, fine: function () { prima = null; } };
})();
