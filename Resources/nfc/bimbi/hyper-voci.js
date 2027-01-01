/* Nutria Fight Club - chi parla durante l'incontro (file di Hyper+): la super gridata, il nome nuovo di chi muta, l'arbitro.
 * Guarda soltanto lo stato e si accorge dei cambiamenti: non tocca niente, quindi in rete ognuno sente le sue. Le grida stanno in voci-super.js (4 MB), caricato al primo incontro.
 *   HyperVoci.segui(stato, io)   io = 1 o 2, il giocatore di questo Mac     HyperVoci.carica()     HyperVoci.di("sfida")
 */
(function () {
  "use strict";
  var chiesto = false, prima = null;
  // super che restano mute in Dotrina anche se la scritta e' rimasta uguale
  function zitte(id) { return !!window.NFC_DOTRINA && (window.NFC_ZITTI || []).indexOf(id) >= 0; }
  function carica() { if (chiesto) return; chiesto = true; var s = document.createElement("script"); s.src = window.NFC_FILE ? window.NFC_FILE("voci-super.js") : "voci-super.js"; s.onerror = function () { chiesto = false; }; document.head.appendChild(s); }
  function di(chiave, dopo) {
    var N = window.NFC, q = N && N.dati && N.dati[chiave], G = window.NFC_GRIDA || {}, g = G[chiave] || (q && q.costume && G[q.costume]);      // un costume grida come chi lo porta
    if (!g || !window.NFCSuono || !window.NFCSuono.voce) return;
    if (g[0] && q && (zitte(chiave) || q.mosse[4].nome !== g[0])) return;      // la voce dice il nome vero della super: se a schermo ce n'e' un altro, tace
    window.NFCSuono.voce("grida:" + chiave, g[1], dopo);
  }
  function nome(id) { if (window.NFCSuono && window.NFCSuono.nome) window.NFCSuono.nome(id, 0.05); }
  function segui(s, io) {
    carica();
    var d = s.dio, a = { f: s.fase, r: s.round.length, m: s.muta ? s.muta.a : "", d: d && d.tras ? d.tras.n : 0, t: s.fase === "round" ? 85 - s.attesa : -999, s: s.giocatori.map(function (g) { return g.azione === 4 ? g.t : -1; }), v: s.giocatori.map(function (g) { return g.vita; }), id: s.giocatori.map(function (g) { return g.id; }) }, p = prima;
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
    if (!d && p.t < 2 && a.t >= 2 && a.t < 20) di("round");
    if (p.t < 54 && a.t >= 54 && a.t < 80) di("combatemo");
    if (a.f === "esito" && p.f !== "esito" && s.round.length) {
      var u = s.round[s.round.length - 1]; if (u.ko) di("ko", 0.1);
      a.poi = u.vincitore && s.giocatori[u.vincitore - 1].vita === 1000 ? "perfetto" : ""; a.quando = s.tick + 75;
    } else { a.poi = p.poi; a.quando = p.quando; }
    if (a.poi && s.tick >= a.quando) { di(a.poi); a.poi = ""; }
  }
  // aspetta che le voci siano arrivate: serve all'inizio di una sfida, quando si sta ancora caricando
  function attendi(chiave) { var n = 0, t; carica(); t = setInterval(function () { if (++n > 80) return clearInterval(t); if (!window.NFC_GRIDA) return; clearInterval(t); di(chiave); }, 100); }
  window.HyperVoci = { attendi: attendi, segui: segui, carica: carica, di: di, fine: function () { prima = null; } };
})();
