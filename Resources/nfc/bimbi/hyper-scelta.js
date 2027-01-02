/* Nutria Fight Club - scelta dei personaggi e dell'arena (file di Hyper+, non del gioco).
 * Si comporta come il gioco: avanza solo con passo(c1, c2), quindi in rete i due Mac vedono la stessa cosa.
 * Logica con soli numeri interi e generatore con seme; tutto lo stato sta in stato() e si ricarica con carica().
 *
 *   var s = HyperScelta.crea({ nfc, seme, me: 1|2, cpu: null|2, nomi: ["Giulio", "Flavia"],
 *     elenco1: [id...], elenco2: [id...],      // personaggi sbloccati da ciascuno (senza elenco: quelli non segreti)
 *     iniziale1: id, iniziale2: id,            // dove partono i cursori
 *     fisso2: id | null, scena: id | null,     // avversario e arena già decisi (livello del plotter)
 *     livello: 1|2|3,                          // contro il computer: livello proposto, poi si sceglie qui
 *     tempo: 1200,                             // passi per scegliere, 0 = senza limite
 *     tocco: true,                             // comandi a schermo (senza: lo dice NFC_MATCH.tocco)
 *     come: { id: "batti Flavia in una sfida" } });
 *   s.passo(c1, c2); s.disegna(canvas); s.stato(); s.carica(x); s.finita() -> null | { p1, p2, scena, livello }
 *
 * Tasti: frecce = muovi, PUGNO o CALCIO = conferma, SPECIALE = a caso, PARATA = torna indietro.
 * Contro il computer i tasti del giocatore 1 scelgono il proprio personaggio, poi l'avversario, poi il livello.
 * Contro il computer si sceglie anche l'arena: la casella 0 e' il dado (a caso), le altre si sfogliano. In sfida decide sempre la ruota.
 * Tocchi: HyperScelta.cella(x, y), HyperScelta.livello(x, y) e HyperScelta.arena(x, y, quante) dicono cosa c'e' in un punto del quadro 1920x1080.
 * Suoni: li fa suono.js (NFCSuono.suona); se manca restano i bip di SUONI.
 * JavaScript ES2017 (Safari di macOS Mojave).
 */
(function () {
  "use strict";
  var QUANTE = 0;      // arene nella griglia di adesso
  var PRONTI = 40, RUOTA = 185;
  var COLORI = ["#6affef", "#ff9167"], LIVELLI = ["FACILE", "NORMALE", "DIFFICILE"];
  // geometria toccabile, nel quadro 1920x1080
  var GRIGLIA = { x: 464, y: 128, px: 90, py: 126, lw: 83, lh: 118, k: 6 }, FITTA = { x: 464, y: 128, px: 82.5, py: 126, lw: 76, lh: 118, k: 6 }, FITTISSIMA = { x: 464, y: 128, px: 76.2, py: 126, lw: 70, lh: 118, k: 6 }, LIVRIGA = { x: 660, x1: 1260, y: 320, passo: 126 };
  var ORA = { G: GRIGLIA, COL: 11, quanti: 66, base: 0, due: false };              // griglia aperta adesso: 11 colonne, 12 quando c'e' anche chi di solito sta nascosto
  var TAVOLA = { col: 14, x: 64, y: 626, px: 128, alta: 440, max: 73, frecce: [230, 1690], fy: 330 };
  var FY = 470;                                               // quota delle frecce che girano pagina
  var FRECCIA = 250, INDIETRO = 251, PAGINE = ["NUTRIE", "IMPERATORI", "BESTIARIO", "FURIA", "BROLO"], TITOLI = ["SCEGLI LA TUA NUTRIA", "SCEGLI IL TUO IMPERATORE", "SCEGLI LA TUA BESTIA", "LA FURIA DEGLI IMPERATORI", "EL BROLO"];                                          // comando del clic sulla freccia che gira pagina
  function passoY(n) { return Math.min(TAVOLA.max, TAVOLA.alta / Math.ceil(n / TAVOLA.col)); }
  var CX = 226, PIEDI = 862, ENTRA = 12, RULLO = 20;       // centro del lottatore, quota dei piedi, durata dell'entrata e del giro a caso
  // dove sta il muso nel ritratto: centro x, centro y, larghezza inquadrata, in centesimi dell'immagine
  var TESTE = {
    "01-nane": [50, 21, 62], "02-bepi": [51, 20, 60], nfc3: [52, 21, 62], nfc4: [51, 18, 56], nfc5: [50, 17, 56], nfc6: [56, 19, 58], nfc7: [50, 17, 56], nfc8: [30, 15, 52],
    nfc9: [53, 16, 56], nfc10: [55, 19, 60], nfc11: [46, 19, 60], nfc12: [52, 17, 56], nfc13: [53, 22, 66], nfc14: [50, 21, 60], nfc15: [42, 21, 66], nfc16: [49, 20, 62],
    nfc17: [53, 21, 66], nfc18: [44, 18, 58], nfc19: [60, 19, 62], nfc20: [44, 20, 70], nfc21: [56, 20, 62], nfc22: [48, 18, 58], nfc23: [52, 20, 66], nfc24: [52, 20, 64],
    nfc25: [44, 21, 66], nfc26: [52, 21, 64], nfc27: [43, 19, 58], nfc28: [48, 21, 64], nfc29: [55, 18, 58], nfc30: [46, 18, 58], nfc31: [54, 17, 58], nfc32: [49, 19, 60],
    nfc33: [56, 21, 66], nfc34: [60, 21, 64], nfc35: [51, 22, 64], nfc36: [51, 17, 56], nfc37: [51, 17, 62], nfc38: [62, 17, 56], nfc39: [46, 18, 58], nfc40: [42, 18, 58],
    nfc41: [62, 18, 58], nfc42: [49, 17, 62], nfc43: [56, 18, 58], nfc44: [49, 19, 60], nfc45: [52, 19, 60], nfc46: [46, 16, 62], nfc47: [52, 17, 62], nfc48: [51, 16, 54], nfc49: [41, 17, 58], nfc50: [44, 15, 60], nfc51: [52, 12, 54], nfc52: [48, 13, 60], nfc53: [46, 17, 56], nfc54: [51, 13, 54], nfc55: [56, 11, 52], nfc56: [48, 21, 78], nfc57: [50, 15, 58], nfc58: [54, 14, 56], nfc59: [48, 15, 60], nfc60: [45, 14, 60], nfc61: [51, 11, 58], nfc62: [41, 14, 60], nfc63: [51, 13, 62], nfc64: [59, 25, 50], nfc65: [49, 21, 54], nfc66: [47, 17, 60], nfc67: [50, 19, 62]
  };
  Object.assign(TESTE, { nfc68: [49, 24, 60], nfc69: [50, 18, 60], nfc70: [49, 25, 64], nfc211: [50, 50, 90], nfc212: [50, 50, 90], nfc218: [50, 50, 90], nfc219: [50, 50, 90], nfc221: [50, 50, 90] });
  var CALCI = ["nfc5", "nfc8", "nfc22", "nfc27", "nfc32", "nfc38", "nfc44", "nfc45", "nfc47"];                 // chi conferma con un calcio
  var OGGETTI = { nfc47: "bao", nfc48: "taleggio", nfc44: "sfera", nfc20: "fumo", nfc33: "fumo", nfc39: "fumo", nfc42: "fumo", nfc40: "squadra", nfc49: "baguette", nfc50: "secia", nfc51: "oseo", nfc52: "tastiera", nfc53: "cuore", nfc54: "canoeo", nfc55: "limone", nfc56: "ciucio", nfc57: "balon", nfc58: "fongo", nfc64: "tassina", nfc65: "nota", nfc66: "fiore", nfc67: "basket" }, LARGHI = {};
  // pose che l'incontro usera' subito: [azione, punto dell'animazione, altezza]
  var POSE = [[-1, 0, 0], [-1, 0, 1], [0, 0.3, 0], [1, 0.3, 0], [0, 0.6, 1], [1, 0.6, 0], [2, 0.5, 0], [3, 0.5, 0], [4, 0.4, 0]];
  // evento della schermata -> suono di suono.js
  var PIANO = { forza: 0.35 }, VOCE = { muovi: ["muovi"], conferma: ["conferma"], annulla: ["annulla"], negato: ["nega"], rullo: ["caso"], fermo: ["conferma", { forza: 0.5 }], scorre: ["muovi", PIANO], tempo: ["muovi"],
    pannello: ["muovi"], livello: ["muovi"], deciso: ["conferma"], scatto: ["muovi", PIANO], arena: ["gettone"], vs: ["vs"], scontro: ["conferma"] };
  // riserva senza suono.js: un bip per ogni cosa che succede; nascono dai cambiamenti di stato, cosi' in rete li sentono tutti e due
  var SUONI = {
    muovi: function (t, r, i) { t(i ? 620 : 780, 0.045, "square", 0.035); r(0.05, 0.03, 0, 2600); },
    conferma: function (t, r, i) { r(0.06, 0.16, 0, 1600); r(0.2, 0.16, 0, 380); t(150, 0.2, "sine", 0.26, 0, 44); t(523, 0.07, "square", 0.05, 0.03); t(784, 0.07, "square", 0.05, 0.1); t(i ? 988 : 1046, 0.24, "square", 0.05, 0.17); },
    annulla: function (t) { t(330, 0.12, "square", 0.04, 0, 220); },
    negato: function (t, r) { t(140, 0.18, "square", 0.06); t(96, 0.2, "square", 0.06, 0.08); r(0.12, 0.05, 0, 400); },
    rullo: function (t, r) { r(0.3, 0.05, 0, 3200); },
    scorre: function (t) { t(1180, 0.025, "square", 0.035); },
    fermo: function (t, r) { r(0.09, 0.12, 0, 520); t(660, 0.06, "square", 0.05); t(990, 0.14, "square", 0.05, 0.06); },
    tempo: function (t, r, s) { t(s < 3 ? 990 : 740, 0.09, "square", 0.05); },
    pannello: function (t, r) { r(0.22, 0.07, 0, 1200); t(240, 0.18, "sawtooth", 0.03, 0, 520); },
    livello: function (t, r, l) { t(520 + l * 110, 0.06, "square", 0.045); if (l === 3) t(82, 0.4, "sawtooth", 0.07, 0, 58); },
    deciso: function (t, r) { r(0.1, 0.12, 0, 700); t(1046, 0.25, "square", 0.05); },
    scatto: function (t, r, u) { t(700 + 500 * (u || 0), 0.028, "square", 0.04); },
    arena: function (t, r) { r(0.35, 0.18, 0, 260); t(98, 0.5, "sine", 0.26, 0, 40); t(392, 0.12, "square", 0.06); t(784, 0.4, "square", 0.06, 0.12); },
    vs: function (t, r) { r(0.07, 0.2, 0, 1800); r(0.6, 0.22, 0, 200); t(84, 0.7, "sine", 0.32, 0, 27); t(196, 0.6, "sawtooth", 0.05, 0, 98); },
    scontro: function (t, r) { r(0.05, 0.2, 0, 2200); r(0.45, 0.24, 0, 420); t(160, 0.4, "sine", 0.32, 0, 36); t(1400, 0.35, "sawtooth", 0.03, 0, 160); }
  };

  function crea(o) {
    // chi e' nascosto non compare finche' uno dei due non ce l'ha (in rete gli elenchi li hanno tutti e due uguali, quindi la griglia e' la stessa)
    var chiHa = (o.elenco1 || []).concat(o.elenco2 || [], o.fisso2 || []);
    // la quinta pagina, el Brolo, c'e' per chi ha battuto tutti e sei: prima il Cavaliere chiuso, che si sfida da avversario; vinto lui, lui e il Drago
    var N = o.nfc, furia = (N.furia && N.furia.ID) || [], haFuria = chiHa.some(function (id) { return id === "nfc68" || furia.indexOf(id) >= 0; }),      // la quarta pagina c'e' per chi ha battuto Imperatore Nutria: i sei si vedono tutti, si usano quelli vinti
      haBrolo = furia.length && [o.elenco1, o.elenco2].some(function (l) { return l && furia.every(function (id) { return l.indexOf(id) >= 0; }); }),
      visti = N.personaggi.filter(function (p) { return !p.costume && (!p.nascosto || (haBrolo && p.id === N.furia.BROLO[0]) || chiHa.indexOf(p.id) >= 0 || (haFuria && furia.indexOf(p.id) >= 0)); }),
      tutti = visti.filter(function (p) { return !p.segreto; }).concat(visti.filter(function (p) { return p.segreto; })),      // prima quelle di tutti, poi quelle da sbloccare
      ciSono = visti.some(function (p) { return (N.dati[p.id] || {}).nuovo === 1; }),
      nuovo = function (p) { return ciSono && /^nfc(68|69|70|71)$/.test(p.id) ? 1 : (N.dati[p.id] || {}).nuovo | 0; };      // 0 nutria, 1 dio, 2 bestiario veneto. Imperatore Nutria e le sue evoluzioni stanno fra i Dei, appena quella pagina c'e'
    tutti = [0, 1, 2, 3, 4].reduce(function (l, k) { return l.concat(tutti.filter(function (p) { return nuovo(p) === k; })); }, []);
    // tre pagine: le nutrie, e (per chi ha il codice) gli Dei e il Bestiario Veneto. Si gira con le frecce, o passando il bordo della griglia
    var numero = tutti.map(function (p) { return N.personaggi.indexOf(p); }), quanti = tutti.length;
    function facciata(base, n, k) {
      if (!k) { var col = n > 72 ? 13 : n > 66 ? 12 : 11; return { base: base, n: n, COL: col, righe: Math.ceil(n / col), G: col > 12 ? FITTISSIMA : col > 11 ? FITTA : GRIGLIA, k: k }; }
      if (k === 3) return { base: base, n: n, COL: 3, righe: Math.ceil(n / 3), G: { x: 470, y: 150, px: 326, py: 364, lw: 316, lh: 354, k: 12 }, k: k };      // la Furia: caselle grandi, figura intera
      if (k === 4) return { base: base, n: n, COL: n, righe: 1, G: { x: n > 1 ? 470 : 715, y: 156, px: 492, py: 700, lw: 480, lh: 690, k: 14 }, k: k };      // el Brolo: uno, poi due, grandi
      for (var q = 7, px, py; q < 13; q++) { px = 990 / q; py = Math.round(px * 1.4); if (Math.ceil(n / q) * py <= 756) break; }      // le caselle piu' grandi che ci stanno
      q = Math.min(q, 12);
      return { base: base, n: n, COL: q, righe: Math.ceil(n / q), G: { x: 464, y: 128 + Math.max(0, Math.round((756 - Math.ceil(n / q) * py) * 0.4)), px: px, py: py, lw: px - 7, lh: py - 8, k: 6 }, k: k };
    }
    var PAG = [];
    [0, 1, 2, 3, 4].forEach(function (k) { var l = tutti.filter(function (p) { return nuovo(p) === k; }).length; if (l) PAG.push(facciata(PAG.length ? PAG[PAG.length - 1].base + PAG[PAG.length - 1].n : 0, l, k)); });
    function pagDi(n) { for (var p = PAG.length - 1; p > 0 && n < PAG[p].base;) p--; return p; }
    var COL = PAG[0].COL, righeG = PAG[0].righe, BASE = 0, QP = PAG[0].n, pagina = 0;
    // le arene premio non si vedono nella griglia: le puo' pescare solo il dado (o la ruota), e solo se uno dei due ha gia' il loro personaggio
    var premi = N.arenePremio || {}, hanno = (o.elenco1 || []).concat(o.elenco2 || []),
      segrete = N.areneSegrete || {}, SOLITE = N.scene.filter(function (a) { return !premi[a.id]; }),
      vinte = N.scene.filter(function (a) { return premi[a.id] && !segrete[a.id] && hanno.indexOf(premi[a.id]) >= 0; }), aperte = SOLITE, arene = SOLITE.concat(vinte);
    QUANTE = SOLITE.length;
    // le arene segrete entrano nella griglia, in fondo, solo se uno dei due che combattono e' il loro personaggio: si rifa' l'elenco quando la scelta e' chiusa
    function elenca() {
      var l = [vestito(0), vestito(1)];
      aperte = SOLITE.concat(N.scene.filter(function (a) { return segrete[a.id] && l.indexOf(segrete[a.id]) >= 0; })); arene = aperte.concat(vinte);
      if (S.ar > aperte.length) S.ar = 0;
      QUANTE = aperte.length; tavola = null;
    }
    function pesca() {                                         // a caso: se c'e' la segreta, una volta su tre esce lei
      var n = aperte.length - SOLITE.length, k;
      if (n && estrai(3) === 0) return SOLITE.length + estrai(n);
      k = estrai(arene.length - n);
      return k < SOLITE.length ? k : k + n;
    }

    // ================================================================== logica (deterministica, solo interi)
    // un costume non ha la sua casella: si mette confermando col CALCIO la nutria a cui appartiene, se si e' sbloccato
    var COSTUMI = {}, DI = {}, armadio = [o.elenco1 || [], o.elenco2 || []];
    N.personaggi.forEach(function (p) { if (p.costume) { COSTUMI[p.costume] = p.id; DI[p.id] = p.costume; } });
    function costume(i) { var v = COSTUMI[tutti[S.c[i]].id]; return v && armadio[i].indexOf(v) >= 0 ? v : ""; }
    function vestito(i) { return S.ok[i] === 2 ? COSTUMI[tutti[S.c[i]].id] : tutti[S.c[i]].id; }
    function indice(id) { id = DI[id] || id; for (var i = 0; i < quanti; i++) if (tutti[i].id === id) return i; return -1; }
    function permessi(elenco) {
      var ok = [], q = 0, i;
      for (i = 0; i < quanti; i++) ok.push(false);
      (elenco || []).forEach(function (id) { var j = indice(id); if (j >= 0 && !ok[j]) { ok[j] = true; q++; } });
      if (!q) for (i = 0; i < quanti; i++) ok[i] = !tutti[i].segreto;
      return ok;
    }
    var ammessi = [permessi(o.elenco1), permessi(o.elenco2)];
    function partenza(i, id) {
      var j = indice(id);
      if (j >= 0 && (ammessi[i][j] || (i === 1 && o.fisso2))) return j;
      return Math.max(0, ammessi[i].indexOf(true));
    }
    var S = { tick: 0, fase: 0, att: 0, tempo: o.tempo | 0, rng: ((o.seme ^ 0x5bd1e995) >>> 0) || 1,
      c: [partenza(0, o.iniziale1), partenza(1, o.fisso2 || o.iniziale2)], ok: [0, o.fisso2 ? 1 : 0],
      prec: [0, 0], rip: [0, 0], no: [0, 0], arena: 0, ar: 0, ak: 0, liv: Math.max(1, Math.min(3, o.livello | 0 || 2)) };

    function estrai(m) { var x = S.rng; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; S.rng = x >>> 0; return S.rng % m; }
    function acaso(i) {
      var l = [];
      for (var j = 0; j < quanti; j++) if (ammessi[i][j] && pagDi(j) === pagDi(S.c[i])) l.push(j);
      return l.length ? l[estrai(l.length)] : Math.max(0, ammessi[i].indexOf(true));
    }
    function gira(i, r, k) {                                 // k -1 pagina dopo, 1 pagina prima: stessa riga, dal lato da cui si entra
      var q = PAG[(pagDi(S.c[i]) + PAG.length - k) % PAG.length];
      S.c[i] = q.base + Math.min(q.n - 1, Math.min(q.righe - 1, r) * q.COL + (k < 0 ? 0 : q.COL - 1));
    }
    function direzione(b) { return b & 1 ? 1 : b & 2 ? 2 : b & 4 ? 4 : b & 8 ? 8 : 0; }
    function sposta(i, d) {
      var q = PAG[pagDi(S.c[i])], n = S.c[i] - q.base, r = (n / q.COL) | 0, k = n % q.COL;
      if (PAG.length > 1 && ((d === 1 && !k) || (d === 2 && (k === q.COL - 1 || n === q.n - 1)))) return gira(i, r, d === 1 ? 1 : -1);
      if (d === 1) k = (k + q.COL - 1) % q.COL; else if (d === 2) k = (k + 1) % q.COL;
      else if (d === 4) r = (r + q.righe - 1) % q.righe; else r = (r + 1) % q.righe;
      S.c[i] = q.base + Math.min(q.n - 1, r * q.COL + k);
    }
    function annullabile() { return !o.tempo || S.tempo > 0; }
    // i = giocatore di cui si muove il cursore, q = tastiera da cui arrivano i tasti
    function comanda(i, q, tasti) {
      var nuovi = tasti & ~S.prec[q], d = direzione(nuovi);
      if (S.ok[i]) { if ((nuovi & 128) && annullabile()) S.ok[i] = 0; return; }
      var salto = tasti >> 8;                                   // clic del mouse: numero della casella + 1, negli otto bit alti
      if ((salto === FRECCIA || salto === INDIETRO) && PAG.length > 1) { if (salto !== S.prec[q] >> 8) { gira(i, 0, salto === FRECCIA ? -1 : 1); if (salto === INDIETRO) S.c[i] = PAG[pagDi(S.c[i])].base; S.rip[i] = 0; } }
      else if (salto && salto <= quanti && salto !== S.prec[q] >> 8) { S.c[i] = salto - 1; S.rip[i] = 0; }
      if (d) { sposta(i, d); S.rip[i] = 0; }
      else if (tasti & 15) { if (++S.rip[i] >= 18) { sposta(i, direzione(tasti)); S.rip[i] = 12; } }
      else S.rip[i] = 0;
      if (nuovi & 64) S.c[i] = acaso(i);
      if (nuovi & 48) { if (ammessi[i][S.c[i]]) S.ok[i] = nuovi & 32 && costume(i) ? 2 : 1; else S.no[i] = 24; }
    }
    // fasi: 0 personaggi, 3 livello (solo contro il computer), 4 arena (idem), 1 ruota delle arene, 2 finito
    function avanti() { S.att = 0; elenca(); if (o.scena) S.fase = 2; else if (o.cpu) { S.fase = 4; S.ak = 0; S.rip[0] = 0; } else { S.fase = 1; S.arena = pesca(); } }
    function sfoglia(d) {                                    // caselle in fila, a capo in fondo alla riga come se fossero una sola striscia
      var n = aperte.length + 1, K = TAVOLA.col, r = Math.ceil(n / K), v = S.ar;
      if (d === 1) v = (v + n - 1) % n; else if (d === 2) v = (v + 1) % n;
      else { var k = v % K, q = ((v / K) | 0) + (d === 4 ? r - 1 : 1); v = Math.min(n - 1, (q % r) * K + k); }
      S.ar = v;
    }
    function proponi(tasti) {
      var nuovi = tasti & ~S.prec[0], d = direzione(nuovi), salto = tasti >> 8;
      if (nuovi & 128) { if (S.ak) S.ak = 0; else S.fase = 3; return; }
      if (S.ak) return;
      if (salto && salto <= aperte.length + 1 && salto !== S.prec[0] >> 8) { S.ar = salto - 1; S.rip[0] = 0; }
      if (d) { sfoglia(d); S.rip[0] = 0; }
      else if (tasti & 15) { if (++S.rip[0] >= 18) { sfoglia(direzione(tasti)); S.rip[0] = 13; } }
      else S.rip[0] = 0;
      if (nuovi & 64) { S.ar = 0; S.ak = 1; } else if (nuovi & 48) S.ak = 1;
    }
    function decidi() {                                         // il dado fa girare la ruota intera, un'arena scelta solo gli ultimi scatti
      S.fase = 1; S.att = S.ar ? 46 : 0; S.arena = S.ar ? S.ar - 1 : pesca();
    }
    function passo(a, b) {
      S.tick++;
      if (S.fase === 0) {
        if (S.no[0]) S.no[0]--;
        if (S.no[1]) S.no[1]--;
        if (o.cpu) {
          var indietro = (a & ~S.prec[0]) & 128;
          if (!S.ok[0]) comanda(0, 0, a);
          else if (o.fisso2) { if (indietro) S.ok[0] = 0; }
          else if (!S.ok[1]) { if (indietro) S.ok[0] = 0; else comanda(1, 0, a); }
          else if (indietro) S.ok[1] = 0;
        } else { comanda(0, 0, a); comanda(1, 1, b); }
        S.prec = [a, b];
        if (S.ok[0] && S.ok[1]) {
          if (++S.att >= PRONTI) { if (o.cpu) { S.att = 0; S.fase = 3; } else avanti(); }
        } else {
          S.att = 0;
          if (S.tempo > 0 && --S.tempo === 0)
            for (var i = 0; i < 2; i++) if (!S.ok[i]) { if (!ammessi[i][S.c[i]]) S.c[i] = acaso(i); S.ok[i] = 1; }
        }
      } else if (S.fase === 3) {
        var n = a & ~S.prec[0], cliccato = (a >> 8) - 200;      // 201, 202, 203: livello cliccato
        if (cliccato > 0 && cliccato < 4) { S.liv = cliccato; n = 0; }
        S.prec = [a, b];
        if (n & 5) S.liv = Math.max(1, S.liv - 1);
        else if (n & 10) S.liv = Math.min(3, S.liv + 1);
        if (n & 128) { S.fase = 0; S.ok[o.fisso2 ? 0 : 1] = 0; }
        else if (n & 48) avanti();
      } else if (S.fase === 4) {
        proponi(a);
        S.prec = [a, b];
        if (S.fase === 4 && S.ak) { if (++S.att >= 14) decidi(); } else S.att = 0;
      } else if (S.fase === 1) { if (++S.att >= RUOTA) S.fase = 2; }
    }
    function finita() {
      if (S.fase !== 2) return null;
      return { p1: vestito(0), p2: vestito(1), scena: o.scena || arene[S.arena].id, livello: S.liv };
    }

    // ================================================================== disegno (non tocca mai la logica)
    // La memoria visiva V ricorda solo QUANDO e' cambiato qualcosa: le animazioni si ricavano da li' e dal tick.
    // Quello che non si muove (fondali, griglia, scritte, schede) si prepara una volta in tele alla misura dello schermo.
    var tono = window.HyperIntro.tono, rumore = window.HyperIntro.rumore;
    var W = 1920, H = 1080, G = PAG[0].G, CARATTERE = N.CARATTERE || 'NFC,"Arial Black",Impact,Arial,sans-serif';
    var ORO = "#ffce42", CREMA = "#fff4d8", FONDO = "#0f0e1c", SCURO = "#0d0a18", PI = Math.PI;
    var tocco = o.tocco !== undefined ? !!o.tocco : !!(window.NFC_MATCH && window.NFC_MATCH.tocco);
    var io = o.cpu ? 0 : (o.me || 1) - 1;                       // i lucchetti sono quelli di chi guarda
    var z = 1, ex = 0, ey = 0, OX = 0, OY = 0, T = 0, caldo = 3;  // scala, margini oltre il 16:9, tick, dettaglio
    function lim(x, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)); }
    function esce(u) { return 1 - Math.pow(1 - lim(u), 3); }
    function dolce(u) { u = lim(u); return u * u * (3 - 2 * u); }
    function caso(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
    var vive = [];                                              // le tele grandi: a scelta fatta si svuotano subito, senza aspettare il browser
    function tela(w, h) { var x = document.createElement("canvas"); x.width = Math.max(1, Math.round(w)); x.height = Math.max(1, Math.round(h)); if (w * h > 20000) { vive.push(x); if (vive.length > 500) vive.shift(); } return x; }
    function scuro(col, k) { var v = parseInt(col.slice(1, 7), 16); return "rgb(" + [v >> 16, (v >> 8) & 255, v & 255].map(function (w) { return Math.round(Math.min(255, w * k)); }).join(",") + ")"; }

    // ------------------------------------------------------------------ immagini
    var ritratti = [], viste = {}, grandi = {}, caricati = 0;
    function immagine(src, fatto) { var im = new Image(); im.onload = function () { fatto(im); }; im.src = src; }
    tutti.forEach(function (p, i) { immagine(N.ritratto ? N.ritratto(numero[i]) || "personaggi/" + p.id + "/ritratto.png" : "personaggi/" + p.id + "/ritratto.png", function (im) { ritratti[i] = im; caricati++; }); });
    var attese = quanti + arene.length + Object.keys(segrete).length;
    arene.concat(N.scene.filter(function (a) { return segrete[a.id]; })).forEach(function (a) { immagine("scene/" + a.id + "/anteprima.jpg", function (im) { viste[a.id] = im; caricati++; }); });
    function luogo(i) {                                         // arena di casa del personaggio
      var n = N.casa && N.casa(numero[i]) && N.casa(numero[i])[0];
      for (var j = 0; j < N.scene.length; j++) if (premi[N.scene[j].id] === tutti[i].id || (N.scene[j].nome === n && !(N.dati[tutti[i].id] || {}).bonus)) return N.scene[j];
      return null;
    }
    var luoghi = tutti.map(function (p, i) { return luogo(i); });
    function grande(a) {                                        // la stessa in formato grande, solo quando serve
      if (!a) return null;
      if (/^tv/.test(a.id)) return viste[a.id];                  // quelle di Treviso hanno solo l'anteprima
      var g = N.arenaGrande && N.arenaGrande(a.id);             // le tiene il gioco, e libera quelle vecchie
      if (g) return g.naturalWidth ? g : viste[a.id];
      if (!grandi[a.id]) { grandi[a.id] = "attesa"; immagine("scene/" + a.id + "/arena.jpg", function (im) { grandi[a.id] = im; }); }
      return grandi[a.id] === "attesa" ? viste[a.id] : grandi[a.id];
    }
    function copri(c, im, x, y, w, h) {                         // riempie il riquadro senza deformare
      var k = Math.max(w / im.width, h / im.height), a = w / k, b = h / k;
      c.drawImage(im, (im.width - a) / 2, (im.height - b) / 2, a, b, x, y, w, h);
    }
    var schede = tutti.map(function (p) {                       // colori, oggetto e colpo della posa di ognuno
      var t = N.spettacolo && N.spettacolo.dati && N.spettacolo.dati[p.id], d = N.dati[p.id];
      var ogg = OGGETTI[p.id] || (t ? t[0] : "fumo");
      return { o: ogg, col: t ? (t[1] === "#ffffff" ? "#ffb0c8" : t[1]) : d.col || ORO, col2: t ? t[2] : CREMA, calcio: CALCI.indexOf(p.id) >= 0,
        k: 1.17 * lim(106 / (d.h || 106), 0.92, 1.24) * (LARGHI[p.id] || 1) };
    });
    var MUTO = { col: "#6a5fa0", col2: "#a79dd8" };
    function tinta(i) { return !attivo(i) || bloccato(i) ? MUTO : schede[S.c[i]]; }
    function bloccato(i) { return !ammessi[i][S.c[i]] && !(i && o.fisso2); }
    function attivo(i) { return !(o.cpu && i === 1 && !S.ok[0] && !o.fisso2); }

    // ------------------------------------------------------------------ scritte: bordo scuro e inclinazione del gioco, ognuna preparata una volta
    var scritte = {}, quante = 0;
    function scritta(t, corpo, col, max, contorno) {
      var chiave = t + "|" + corpo + "|" + col + "|" + (max || 0) + "|" + (contorno || 0), q = scritte[chiave];
      if (q) return q;
      if (++quante > 160) { scritte = {}; quante = 1; }
      var p = tela(8, 8).getContext("2d");
      p.font = "900 " + corpo + "px " + CARATTERE;
      var m = p.measureText(t).width, f = corpo;
      if (max && m > max) { f = corpo * max / m; m = max; }
      var bordo = Math.max(4, f * 0.15), lato = bordo + f * 0.14, r = Math.min(2, z * (corpo > 90 ? 1 : 1.12));
      q = { c: null, m: m, w: m + lato * 2, h: f * 1.5, dx: lato };
      q.c = tela(q.w * r, q.h * r);
      var c = q.c.getContext("2d");
      c.setTransform(r, 0, -0.14 * r, r, (lato + 0.14 * q.h / 2) * r, 0);
      c.font = "900 " + f + "px " + CARATTERE; c.textAlign = "left"; c.textBaseline = "middle"; c.lineJoin = "round";
      if (contorno) { c.lineWidth = contorno; c.strokeStyle = col; c.strokeText(t, 0, q.h / 2); }
      else {
        c.lineWidth = bordo; c.strokeStyle = SCURO; c.strokeText(t, 0, q.h / 2 + f * 0.05);
        c.fillStyle = col; c.fillText(t, 0, q.h / 2);
      }
      return (scritte[chiave] = q);
    }
    function metti(c, q, x, y, lato, k, a, giro) {              // k ingrandisce attorno al punto dato
      if (a !== undefined && a <= 0.01) return;
      var s = lato === "left" ? q.dx : lato === "right" ? q.w - q.dx : q.w / 2, prima = c.globalAlpha;
      if (a !== undefined) c.globalAlpha = prima * Math.min(1, a);
      if (giro) { c.save(); c.translate(x, y); c.rotate(giro); x = y = 0; }
      k = k || 1;
      c.drawImage(q.c, x - s * k, y - q.h * k / 2, q.w * k, q.h * k);
      if (giro) c.restore();
      c.globalAlpha = prima;
    }
    function testo(c, t, x, y, corpo, col, lato, max, a) { metti(c, scritta(t, corpo, col, max), x, y, lato, 1, a); }
    function lamina(c, x, y, w, h, k) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w + k, y); c.lineTo(x + w - k, y + h); c.lineTo(x - k, y + h); c.closePath(); }
    function righe(t, max, quante) {                            // va a capo per lettere, al massimo "quante" righe
      var r = [""];
      t.split(" ").forEach(function (p) { var u = r[r.length - 1]; if (u && (u + " " + p).length > max && r.length < quante) r.push(p); else r[r.length - 1] = u ? u + " " + p : p; });
      return r;
    }
    function lucchetto(c, x, y, k, col) {
      c.strokeStyle = SCURO; c.lineWidth = 4.4 * k; c.beginPath(); c.arc(x, y - 2 * k, 3.2 * k, PI, 0); c.stroke();
      c.fillStyle = SCURO; c.fillRect(x - 6.4 * k, y - 3.4 * k, 12.8 * k, 9.8 * k);
      c.strokeStyle = col; c.lineWidth = 2 * k; c.beginPath(); c.arc(x, y - 2 * k, 3.2 * k, PI, 0); c.stroke();
      c.fillStyle = col; c.fillRect(x - 5 * k, y - 2 * k, 10 * k, 7 * k); c.fillStyle = SCURO; c.fillRect(x - k, y, 2 * k, 3 * k);
    }
    function lucchetti(c, n, x, y, k, col) { if (tutti[n].doppio) lucchetto(c, x - 14.5 * k, y, k, col); lucchetto(c, x, y, k, col); }      // due: premio finale, o si vincono in 1 contro 1
    function retino(c, col, x, y, w, h, passo, r0, r1) {        // puntini da fumetto che crescono verso il basso
      c.fillStyle = col; c.beginPath();
      for (var r = 0, n = Math.ceil(h / passo); r < n; r++)
        for (var j = -1; j * passo < w + passo; j++) { var a = x + j * passo + (r & 1) * passo / 2, b = y + r * passo, q = r0 + (r1 - r0) * r / n; c.moveTo(a + q, b); c.arc(a, b, q, 0, 7); }
      c.fill();
    }

    // ------------------------------------------------------------------ memoria visiva: quando e' cambiato cosa
    var V = null;
    function guarda() {
      var i;
      if (!V) V = { tick: S.tick, nato: S.tick, c: S.c.slice(), da: [S.tick, S.tick], prima: S.c.slice(), ok: S.ok.slice(), okDa: [S.ok[0] ? S.tick - 99 : -999, S.ok[1] ? S.tick - 99 : -999], via: [-999, -999],
        no: [-999, -999], n: S.no.slice(), giro: [-999, -999], fase: S.fase, faseDa: S.tick - 99, daFase: S.fase, liv: S.liv, livDa: S.tick, ar: S.ar, arPrima: S.ar, arDa: S.tick - 99, ak: S.ak, att2: attivo(1) };
      if (S.tick < V.tick) {                                    // stato riallineato dalla rete: si spostano indietro anche i ricordi
        var d = V.tick - S.tick;
        ["da", "okDa", "via", "no", "giro"].forEach(function (k) { V[k][0] -= d; V[k][1] -= d; });
        V.faseDa -= d; V.livDa -= d; V.nato -= d; V.arDa -= d;
      }
      V.tick = S.tick;
      for (i = 0; i < 2; i++) {
        if (S.c[i] !== V.c[i]) {
          V.prima[i] = V.c[i]; V.c[i] = S.c[i]; V.da[i] = S.tick;
          V.giro[i] = (S.prec[o.cpu ? 0 : i] & 64) && S.fase === 0 ? S.tick : -999;
          if (V.giro[i] > 0) { V.da[i] += RULLO; dice("rullo", i); } else dice("muovi", i);
        }
        if (S.ok[i] && !V.ok[i]) { V.okDa[i] = S.tick; if (V.da[i] > S.tick) V.da[i] = S.tick; V.giro[i] = -999; dice("conferma", i); if (window.NFCSuono && NFCSuono.nome) NFCSuono.nome(vestito(i), 0.12); }
        if (!S.ok[i] && V.ok[i]) { V.via[i] = S.tick; dice("annulla", i); }
        V.ok[i] = S.ok[i];
        if (S.no[i] > V.n[i]) { V.no[i] = S.tick; dice("negato", i); }
        V.n[i] = S.no[i];
        if (V.giro[i] > 0 && S.tick - V.giro[i] < RULLO && (S.tick - V.giro[i]) % 3 === 0 && V.batte !== S.tick) { V.batte = S.tick; dice("scorre", i); }
        if (V.giro[i] > 0 && S.tick - V.giro[i] >= RULLO) { V.giro[i] = -999; dice("fermo", i); }
      }
      if (attivo(1) !== V.att2) { V.att2 = attivo(1); V.da[1] = S.tick; }
      if (S.ar !== V.ar) { V.arPrima = V.ar; V.ar = S.ar; V.arDa = S.tick; dice("muovi", 0); }
      if (S.ak !== V.ak) { V.ak = S.ak; if (S.fase === 4) dice(S.ak ? "conferma" : "annulla", 0); }
      if (S.liv !== V.liv) { V.liv = S.liv; V.livDa = S.tick; dice("livello", S.liv); }
      if (S.fase !== V.fase) {
        if (S.fase >= 3 && !V.fase && S.ok[0] && (S.ok[1] || !o.fisso2)) {      // scelti i due: gli altri lasciano la memoria (solo disegno, chi serve si rifa')
          var due = [vestito(0), o.fisso2 || vestito(1)];
          if (N.liberaFigure) N.liberaFigure(due);
          if (N.nuovi && N.nuovi.sgombera) N.nuovi.sgombera(due);
        }
        V.daFase = V.fase; V.fase = S.fase; V.faseDa = S.tick; V.livDa = S.tick; V.passata = -1; V.fatti = {};
        if (S.fase === 3) dice("pannello");
        if (V.daFase === 3 && S.fase === 4) dice("deciso", S.liv);
      }
    }
    function dice(nome, a) {                                    // il motore audio nuovo; i bip restano solo dove manca
      var M = window.NFCSuono, q = VOCE[nome], f = SUONI[nome];
      try { if (M && M.suona) { if (q) M.suona(q[0], q[1]); } else if (f) f(tono, rumore, a); } catch (e) { /* senza suono */ }
    }
    function unaVolta(nome) { if (V.fatti && !V.fatti[nome]) { V.fatti[nome] = 1; dice(nome); } }

    // ------------------------------------------------------------------ lottatori vivi: li disegna il gioco su una tela, qui si muovono e si contornano
    var base = null, L = 860, P = [null, null];                 // la tela e' L x L, i piedi a (L/2, L-70)
    function comodo(dueId, tick) {
      if (!base) base = N.crea({ seme: 1, p1: { personaggio: tutti[0].id }, p2: { personaggio: tutti[1].id }, scena: "00-palestra", modo: "partita", cpu: null }).stato();
      return Object.assign({}, base, { tick: tick, fase: "lotta", attesa: 0, round: [], proiettili: [], effetti: [], gelo: 0, scossa: 0, lancio: null,
        giocatori: [0, 1].map(function (n) { return Object.assign({}, base.giocatori[n], { id: dueId[n], x: 0, y: 0, verso: n ? -1 : 1, senzaOmbra: true, senzaScia: true, vita: 1000 }); }) });
    }
    function dipingi(i, p, fuori, nero, ris) {                  // rinfresca la tela del giocatore i nella posa p
      if (!N.caricato || !N.figura) return null;
      var n = S.c[i], id = vestito(i), f = P[i], lato = Math.round(L * ris);
      if (!f || f.lato !== lato) f = P[i] = { lato: lato, a: tela(lato, lato), b: tela(lato * 0.4, lato * 0.4), d: tela(lato * 0.4, lato * 0.4), chiave: "" };
      var chi = id + (nero ? "*" : "") + "/" + tutti[S.c[1 - i]].id + fuori, giu = Math.round(p.piega / 1.7) * 1.7, posa = p.az + "," + p.tc + "," + giu + "," + Math.round(p.and * 2);
      var ogni = p.az >= 0 ? 4 : p.vanto >= 0 ? (caldo > 2 ? 1 : 2) : caldo > 2 ? 2 : caldo > 1 ? 3 : 5;
      if (f.chiave === chi && f.posa === posa && (T + i) % ogni) return f;
      if (f.quando === T && f.chiave === chi && f.posa === posa) return f;
      f.chiave = chi; f.posa = posa; f.quando = T;
      var s = comodo([vestito(0), vestito(1)], T + i * 40), g = s.giocatori[i], c = f.a.getContext("2d");
      g.azione = p.az; g.t = p.tc; g.piega = giu; g.andatura = p.and; g.passi = p.passi || 0;
      if (p.ballo !== undefined) g.ballo = p.ballo;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, lato, lato);
      c.save(); c.scale(ris, ris); c.translate(L / 2, L - 70);
      if (N.furia && N.furia.FF[vestito(i)]) c.scale(0.9, 0.9);      // i sei della Furia sono piu' alti: sul podio devono starci interi
      c.translate(0, -N.terra);
      var R = N.regia || {}, strisce = R.strisce;               // qui le posizioni si tengono ferme: niente strisce del pugno
      R.strisce = function () {};
      try { N.figura(c, s, g, i); } catch (e) { /* senza figura */ } finally { R.strisce = strisce; }
      c.restore();
      if (nero) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = "#0b0818"; c.fillRect(0, 0, lato, lato); c.globalCompositeOperation = "source-over"; c.drawImage(f.a, 0, 0); c.drawImage(f.a, 0, 0); }
      if (caldo) {                                              // sagoma a colore pieno, poi allargata: e' il bordo da adesivo
        var b = f.b.getContext("2d"), d = f.d.getContext("2d"), m = f.b.width, r = 7.5 * ris * 0.4;
        b.globalCompositeOperation = "copy"; b.drawImage(f.a, 0, 0, m, m); b.globalCompositeOperation = "source-in"; b.fillStyle = fuori; b.fillRect(0, 0, m, m);
        d.clearRect(0, 0, m, m);
        for (var j = 0; j < 8; j++) d.drawImage(f.b, r * Math.cos(j * PI / 4), r * Math.sin(j * PI / 4));   // si rifa' sempre insieme alla figura: se resta indietro, braccia e gambe lampeggiano
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "destination-over"; c.globalAlpha = nero ? 0.75 : 1; c.drawImage(f.d, 0, 0, lato, lato);
      }
      return f;
    }
    function incolla(c, im, x, y, k, p, a) {                    // la tela con inclinazione, schiacciamento e rotazione attorno ai piedi
      if (a <= 0.01) return;
      c.save(); c.globalAlpha *= Math.min(1, a);
      c.translate(x + p.x, y - p.y); c.transform(1, 0, -p.fianchi, 1, 0, 0); c.rotate(p.busto); c.scale(k * (2 - p.sy) * (p.sx || 1), k * p.sy);
      if (p.az >= 0) c.drawImage(im, -L / 2, 70 - L, L, L);
      else { var q = im.width / L; c.drawImage(im, 80 * q, 50 * q, (L - 160) * q, (L - 50) * q, 80 - L / 2, 120 - L, L - 160, L - 50); }   // da fermo i bordi sono vuoti
      c.restore();
    }

    // Posa: t = da quanto e' sul palco, e = da quanto ha confermato (negativo: non ancora). d = verso in cui guarda.
    function posa(i, t, e) {
      var q = schede[S.c[i]], id = tutti[S.c[i]].id, d = i ? -1 : 1, m = N.tempi[id];
      var p = { x: 0, y: 0, busto: 0, fianchi: 0, sy: 1, az: -1, tc: 0, piega: 0, and: 0, passi: 0, colpo: 99, forza: 0, vanto: -1 };
      if (t < 0) t = 0;
      if (e >= 0) {                                             // confermato: colpo secco tenuto fermo, poi si pavoneggia
        var giro = 170, r = e < 64 ? e : (e - 64) % giro, az = q.calcio ? 1 : 0;
        if (e >= 64 && Math.floor((e - 64) / giro) % 2) az = 1 - az;
        if (e >= 64) r -= giro - 64;
        if (r >= 0 && r < 64) {
          var f0 = m[az].attive[0][0] + 1, fine = m[az].fine - 1;
          p.az = az; p.tc = Math.floor(r < 4 ? f0 * (0.45 + 0.55 * r / 4) : r < 40 ? f0 : Math.min(fine, f0 + (r - 40) / 16 * (fine - f0)));
          if (r > 56) p.az = -1;
          p.colpo = r - 3; p.forza = e < 64 ? 1 : 0.4;
          p.fronte = (e < 64 ? 1 : dolce(r / 5)) * (1 - dolce((r - 44) / 16));   // davanti alla griglia finche' il colpo e' teso, poi rientra sfumando
          var u = r < 3 ? -r / 3 : Math.exp(-(r - 3) / 16);
          p.x = d * 34 * u * p.forza; p.busto = d * 0.05 * u; p.sy = 1 + 0.05 * p.forza * Math.exp(-Math.max(0, r - 3) / 5) * Math.cos(r * 0.7);
        } else vanta(p, d, r < 0 ? r + giro - 64 : r);
        return p;
      }
      if (t < ENTRA) {                                          // piomba dentro da fuori campo: in quattro fotogrammi si vede gia' chi e'
        var v = 1 - esce((t + 1) / 9);
        p.x = -d * 330 * v; p.busto = d * 0.2 * v; p.sy = 1 - 0.1 * v; p.piega = 3 * v; p.arriva = v;
      }
      var a = t - 7;
      if (a >= 0 && a < 26) { p.colpo = a; p.forza = 0.6; p.sy = 1 - 0.09 * Math.exp(-a / 5) * Math.cos(a * 0.5); p.piega = 5 * lim(1 - a / 12); p.fianchi = -d * 0.05 * Math.exp(-a / 6) * Math.cos(a * 0.45); }
      if (t >= 34) {
        var w = (t - 34) % 330;
        if (w > 30 && w < 128) vanta(p, d, w - 30);
        else if (w > 200 && w < 262) {                          // mossa firmata, con calma
          var k = q.calcio ? 0 : 1, g = w - 200, f1 = m[k].attive[0][0] + 1;
          p.az = k; p.tc = Math.floor(g < 7 ? f1 * g / 7 : g < 36 ? f1 : f1 + (g - 36) / 26 * (m[k].fine - 1 - f1)); p.colpo = g - 7; p.forza = 0.3;
        } else p.fianchi = 0.018 * Math.sin(t * 0.045);
        p.sy *= 1 + 0.008 * Math.sin(t * 0.085);
      }
      return p;
    }
    function vanta(p, d, w) {                                   // braccio o arma al cielo, saltello, oggetti in aria
      var a = dolce(w / 10) * dolce((98 - w) / 12), b = w * 0.17;
      p.and = 2 * a; p.ballo = d * 0; p.fianchi = 0.045 * Math.sin(b) * a; p.sy = 1 + 0.018 * Math.sin(b * 2) * a; p.y = 16 * a * Math.max(0, Math.sin(b * 2)); p.vanto = w;
    }
    function oggetto(c, n, f, x, y, r, a, alfa) {
      if (alfa <= 0.02) return;
      c.save(); c.globalAlpha *= Math.min(1, alfa); c.translate(x, y); c.rotate(a);
      if (n === "guanto") { var k = r / 70, im = N.immagini["02-bepi"].parti[8]; if (im) c.drawImage(im, -73 * k, -53 * k, 144 * k, 108 * k); }
      else if (n === "petalo") { c.fillStyle = "#e01c2c"; c.strokeStyle = "#3a0410"; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, r * 0.62, r * 0.34 * (0.4 + 0.6 * Math.abs(Math.cos(f * 0.4))), 0, 0, 7); c.fill(); c.stroke(); }
      else if (!N.oggetto || !N.oggetto(c, n, f, r)) { c.fillStyle = ORO; c.beginPath(); c.arc(0, 0, r * 0.4, 0, 7); c.fill(); }
      c.restore();
    }
    function stella(c, x, y, r, seme, col, a) {                 // lampo a punte, dietro alla figura
      if (a <= 0.02) return;
      c.save(); c.globalAlpha *= a; c.fillStyle = col; c.beginPath();
      for (var j = 0; j < 28; j++) { var g = j * PI / 14 + 0.1, w = j & 1 ? r * 0.52 : r * (0.85 + 0.35 * caso(j + seme)); c.lineTo(x + w * Math.cos(g), y + w * Math.sin(g)); }
      c.fill(); c.restore();
    }
    function fontana(c, n, x, y, t, quanti, larga, seme) {      // oggetti del personaggio che schizzano in alto e ricadono
      for (var j = 0; j < quanti; j++) {
        var vx = (j - (quanti - 1) / 2) * larga + 2 * (caso(j + seme) - 0.5), vy = 19 + 10 * caso(j * 5 + seme), oy = y - vy * t + 0.46 * t * t;
        if (oy < y + 260) oggetto(c, n, t / 3 + j * 2, x + vx * t, oy, 34 + 14 * caso(j * 11), t * 0.07 * (j & 1 ? 1 : -1) + j, lim((62 - t) / 12));
      }
    }

    // ------------------------------------------------------------------ quinte: il luogo del personaggio nei suoi colori
    var quinte = [null, null], LQ = 720;                        // larghezza oltre il bordo del 16:9
    function preparaQuinta(i) {
      var att = attivo(i), n = S.c[i], q = tinta(i), im = att ? grande(luoghi[n]) : null, chiave = (att ? n : -1) + "|" + (att && bloccato(i)) + "|" + !!im + (im ? im.width : 0), k = quinte[i];
      if (k && (k.chiave === chiave || rulloDi(i) >= 0)) return k;
      if (!k) k = quinte[i] = { chiave: "", ora: tela((LQ + ex) * z, (H + 2 * ey) * z), prima: null };
      if (k.chiave && V.da[i] === T) { var v = k.prima || tela(k.ora.width, k.ora.height); k.prima = k.ora; k.ora = v; k.cambio = T; }
      k.chiave = chiave;
      var c = k.ora.getContext("2d"), w = LQ + ex, h = H + 2 * ey, cx = centroX(i) - (i ? W - LQ : -ex), g;
      c.setTransform(z, 0, 0, z, 0, 0); c.globalAlpha = 1; c.fillStyle = FONDO; c.fillRect(0, 0, w, h);
      if (im) { c.globalAlpha = bloccato(i) ? 0.35 : 0.85; copri(c, im, i ? 0 : 0, 0, w, h); c.globalAlpha = 1; }
      g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, scuro(q.col, 0.12)); g.addColorStop(0.55, scuro(q.col, 0.4)); g.addColorStop(1, scuro(q.col, 0.16));
      c.globalAlpha = att ? 0.52 : 0.4; c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalAlpha = 0.3; retino(c, q.col, 0, ey + 420, w, h - 420 - ey, 20, 0.8, 9);
      c.globalAlpha = 1;                                        // pedana
      c.fillStyle = "rgba(9,5,22,.85)"; c.beginPath(); c.ellipse(cx, ey + PIEDI + 16, 262, 40, 0, 0, 7); c.fill();
      g = c.createRadialGradient(cx, ey + PIEDI, 10, cx, ey + PIEDI, 250); g.addColorStop(0, scuro(q.col, 0.95)); g.addColorStop(1, scuro(q.col, 0.2));
      c.fillStyle = g; c.beginPath(); c.ellipse(cx, ey + PIEDI + 2, 250, 34, 0, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = q.col2; c.stroke();
      c.fillStyle = "rgba(9,5,22,.6)"; c.beginPath(); c.ellipse(cx, ey + PIEDI + 4, 150, 17, 0, 0, 7); c.fill();
      g = i ? c.createLinearGradient(w * 0.42, 0, 110, 0) : c.createLinearGradient(w * 0.58, 0, w - 110, 0);
      g.addColorStop(0, "rgba(15,14,28,0)"); g.addColorStop(1, FONDO); c.fillStyle = g; c.fillRect(0, 0, w, h);
      g = c.createLinearGradient(0, 0, 0, 230 + ey); g.addColorStop(0, "rgba(15,14,28,.92)"); g.addColorStop(1, "rgba(15,14,28,0)"); c.fillStyle = g; c.fillRect(0, 0, w, 230 + ey);
      g = c.createLinearGradient(0, h - ey - 230, 0, h - ey - 40); g.addColorStop(0, "rgba(15,14,28,0)"); g.addColorStop(1, "rgba(15,14,28,.95)"); c.fillStyle = g; c.fillRect(0, h - ey - 230, w, 230 + ey);
      c.fillStyle = FONDO; c.fillRect(i ? -2 : w - 100, 0, 102, h);
      return k;
    }
    var veli = [null, null];
    function sfumata(i) {                                       // i raggi si spengono verso la griglia
      if (veli[i]) return veli[i];
      var v = veli[i] = tela(190 * z, (H + 2 * ey) * z), c = v.getContext("2d"), g = c.createLinearGradient(i ? v.width : 0, 0, i ? 0 : v.width, 0);
      g.addColorStop(0, "rgba(15,14,28,0)"); g.addColorStop(0.9, FONDO); c.fillStyle = g; c.fillRect(0, 0, v.width, v.height);
      return v;
    }
    function netto(x) { return (Math.round(x * z + OX) - OX) / z; }         // sul bordo di un pixel intero: nessuna riga sottile
    function posaTela(c, im, x, y) {                            // una tela gia' a misura si copia punto per punto: costa poco
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(im, Math.round(OX + x * z), Math.round(OY + y * z)); c.restore();
    }
    function sfondo(c) {
      c.fillStyle = FONDO; c.fillRect(-ex, -ey, W + 2 * ex, H + 2 * ey);
      for (var i = 0; i < 2; i++) {
        var k = preparaQuinta(i), x = i ? W - LQ : -ex, w = LQ + ex, u = k.prima && k.cambio !== undefined ? (T - k.cambio) / 9 : 1;
        if (u < 1 && u >= 0) {                                  // il luogo nuovo entra di taglio, dal lato del personaggio
          posaTela(c, k.prima, x, -ey);
          var a = (w + 260) * esce(u + 0.12), b = i ? W + ex - a : -ex + a, s = i ? 1 : -1;
          c.save(); c.beginPath(); c.moveTo(i ? W + ex : -ex, -ey); c.lineTo(b - 130 * s, -ey); c.lineTo(b + 130 * s, H + ey); c.lineTo(i ? W + ex : -ex, H + ey); c.closePath(); c.clip();
          posaTela(c, k.ora, x, -ey); c.restore();
          c.save(); c.beginPath(); c.rect(i ? G.x + COL * G.px : -ex, -ey, G.x + ex, H + 2 * ey); c.clip(); c.globalAlpha = 1 - u; c.strokeStyle = tinta(i).col2; c.lineWidth = 16 * (1 - u) + 2; c.beginPath(); c.moveTo(b - 130 * s, -ey); c.lineTo(b + 130 * s, H + ey); c.stroke(); c.restore();
        } else posaTela(c, k.ora, x, -ey);
      }
    }

    // ------------------------------------------------------------------ un lato: raggi, nome gigante, lottatore, oggetti, timbro
    function centroX(i) { return (i ? W - CX : CX) + (i ? 1 : -1) * Math.min(70, ex * 0.35); }
    function rulloDi(i) { var r = T - V.giro[i]; return V.giro[i] > 0 && r >= 0 && r < RULLO ? r : -1; }
    var davanti = [null, null];
    function verso(a, b, u) {                                   // colore a strada u fra due
      var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
      return "rgb(" + [16, 8, 0].map(function (m) { var v = (x >> m) & 255; return Math.round(v + (((y >> m) & 255) - v) * lim(u)); }).join(",") + ")";
    }
    function dietro(c, i, f) {                                  // la griglia e' un pannello: nelle fessure fra le caselle non spunta niente
      var a = netto(G.x + 5), b = netto(G.x + COL * G.px - 13), su = G.y - 4, giu = G.y + righeG * G.py - 6, X0 = -ex - 60, X1 = W + ex + 60;
      c.save(); c.beginPath(); c.rect(X0, -ey - 60, X1 - X0, su + ey + 60); c.rect(X0, giu, X1 - X0, H + ey + 60 - giu);
      if (i) c.rect(b, su, X1 - b, giu - su); else c.rect(X0, su, a - X0, giu - su);
      c.clip(); f(); c.restore();
    }
    function lato(c, i) {
      var att = attivo(i), n = S.c[i], q = tinta(i), cx = centroX(i), d = i ? -1 : 1, t = T - V.da[i], e = S.ok[i] && att ? T - V.okDa[i] : -1, nero = bloccato(i), rul = rulloDi(i), x0 = i ? W - LQ + 110 : -ex, lw = LQ + ex - 110, j;
      if (o.fisso2 && i) e = S.ok[0] ? T - V.okDa[0] : -1;      // l'avversario fisso risponde quando si conferma
      c.save(); c.beginPath(); c.rect(netto(x0), -ey, netto(x0 + lw) - netto(x0), H + 2 * ey); c.clip();
      var urto = e >= 0 && e < 22 ? Math.exp(-e / 5) : 0;
      if (V.no[i] > 0 && T - V.no[i] < 18) c.translate(14 * Math.sin((T - V.no[i]) * 2.4) * (1 - (T - V.no[i]) / 18), 0);
      if (urto) { c.translate(cx, 560); c.scale(1 + 0.05 * urto, 1 + 0.05 * urto); c.translate(-cx + 9 * urto * Math.sin(e * 2.3), -560 + 9 * urto * Math.cos(e * 3.1)); }
      if (caldo > 1 && att) {
        c.globalAlpha = 0.1 + (e >= 0 ? 0.07 + 0.05 * Math.sin(e * 0.2) : 0); c.fillStyle = q.col; c.beginPath();
        for (j = 0; j < 12; j++) { var g = T * 0.004 * d + j * PI / 6; c.moveTo(cx, 540); c.lineTo(cx + 900 * Math.cos(g), 540 + 900 * Math.sin(g)); c.lineTo(cx + 900 * Math.cos(g + 0.22), 540 + 900 * Math.sin(g + 0.22)); }
        c.fill();
        if (caldo > 2 && t > 12 && rul < 0) {                   // nome gigante, solo contorno, che scorre dietro
          var nome = scritta(tutti[n].nome.toUpperCase(), 210, q.col2, 0, 4), giro = nome.m + 120, u = ((T * 1.6) % giro + giro) % giro;
          for (var s = -u - 200; s < lw + 200; s += giro) metti(c, nome, x0 + (i ? lw - s - giro : s), 250 - 0, "left", 1, 0.2 * lim((t - 12) / 14));
        }
      }
      c.globalAlpha = 1;
      function sfuma() { if (caldo > 0) posaTela(c, sfumata(i), i ? W - LQ + 100 : LQ - 290, -ey); }
      if (!att) { attesa(c, cx); c.restore(); return; }
      if (rul >= 0) { sfuma(); rullo(c, i, cx, rul); c.restore(); return; }
      var p = nero ? { x: t < ENTRA ? -d * 200 * (1 - esce((t + 1) / 9)) : 0, y: 0, busto: 0, fianchi: 0.012 * Math.sin(t * 0.05), sy: 1 + 0.006 * Math.sin(t * 0.08), az: -1, tc: 0, piega: 0, and: 0, colpo: t - 7, forza: 0.35, vanto: -1 } : posa(i, t, e);
      if (e < 0 && T - V.via[i] < 14) { var w = (T - V.via[i]) / 14; p.y = 60 * 4 * w * (1 - w); p.x = -d * 26 * (1 - w); }
      umore(i, p);
      var k = schede[n].k, forte = e >= 0 && e < 46, sotto = e >= 0 && e < 40 ? "#ffffff" : forte ? verso("#ffffff", i ? COLORI[1] : COLORI[0], Math.floor((e - 38) / 2) / 5) : nero ? "#7d70c4" : S.ok[i] ? i ? COLORI[1] : COLORI[0] : q.col2;
      // lampo e onda sulla pedana quando atterra o colpisce
      if (p.colpo >= 0 && p.colpo < 18) {
        var v = p.colpo / 18;
        stella(c, cx + p.x * 0.4, 560, (190 + 330 * Math.sqrt(v)) * (0.6 + 0.6 * p.forza), V.da[i] % 97, q.col2, (1 - v) * (0.35 + 0.6 * p.forza));
        c.globalAlpha = (1 - v) * lim(p.forza + 0.3); c.strokeStyle = "#fff"; c.lineWidth = 12 * (1 - v); c.beginPath(); c.ellipse(cx, PIEDI + 4, 90 + 260 * Math.sqrt(v), 12 + 32 * Math.sqrt(v), 0, 0, 7); c.stroke(); c.globalAlpha = 1;
      }
      if (e >= 0 && e < 9) { c.globalAlpha = 0.85 * (1 - e / 9); c.fillStyle = "#fff"; c.fillRect(x0 - 30, -ey - 30, lw + 60, H + 2 * ey + 60); c.globalAlpha = 1; }
      sfuma();
      // gli oggetti stanno dietro: il muso non si copre mai
      dietro(c, i, function () {
      if (!nero && p.vanto >= 6 && p.vanto < 70) fontana(c, q.o, cx, PIEDI - 330, p.vanto - 6, caldo > 0 ? 5 : 3, 2.6, n);
      if (e >= 3 && e < 66 && !nero) fontana(c, q.o, cx, PIEDI - 250, e - 3, caldo > 0 ? 11 : 5, 1.35, n + 7);
      });
      var f = dipingi(i, p, sotto, nero, Math.min(1.3, z * 1.25));
      if (f) {
        if (p.arriva > 0.02 && caldo > 0) {                     // scia: dov'era poco fa, in tinta unita
          for (j = 2; j > 0; j--) { var r = posa(i, Math.max(0, t - j * 1.3), -1); incolla(c, f.d, cx - d * 34 * j * p.arriva, PIEDI, k, r, 0.44 - j * 0.13); }
          c.save(); c.globalAlpha = 0.8 * p.arriva; c.fillStyle = q.col2;
          for (j = 0; j < 7; j++) { var ry = 250 + 90 * j + 40 * caso(j + n), rl = 200 + 240 * caso(j * 3 + n); c.fillRect(cx + p.x - d * 60 - (d > 0 ? rl : 0), ry, rl, 3 + 5 * caso(j * 7)); }
          c.restore();
        }
        // il colpo della conferma esce dalla cornice e passa davanti alla griglia
        if (p.fronte > 0.02 && !nero) davanti[i] = function () { incolla(c, f.a, cx, PIEDI, k, p, p.fronte); };
        if (!(p.fronte >= 1 && !nero)) dietro(c, i, function () { incolla(c, f.a, cx, PIEDI, k, p, 1); });
      }
      if (nero && t > 5) timbro(c, "BLOCCATO", cx, 640, "#ff6b5e", t - 5, V.no[i] > 0 && T - V.no[i] < 20 ? 1.16 : 1);
      c.restore();
    }
    function sopra(c, i) {                                      // quello che passa davanti a tutto: colpo e timbro
      if (davanti[i]) davanti[i]();
      davanti[i] = null;
      if (!attivo(i) || bloccato(i) || !S.ok[i] || (i && o.fisso2) || T - V.okDa[i] < 7) return;
      var e = T - V.okDa[i] - 7;
      timbro(c, "PRONTO!", centroX(i), tocco ? 596 : 742, i ? "#ffb08c" : "#8ffff2", e, 1 + 0.02 * Math.sin(e * 0.16));
    }
    function timbro(c, t, x, y, col, eta, k) {
      var s = scritta(t, 92, col, 400), a = lim(eta / 4);
      metti(c, s, x, y, "center", k * (1 + 1.6 * Math.pow(1 - lim(eta / 7), 2)), a, -0.09);
    }
    function umore(i, p) {                                      // scelta del livello: l'avversario reagisce
      if (S.fase !== 3 || i !== 1) return;
      var t = T - V.livDa;
      if (S.liv === 3) { p.x += 2.5 * Math.sin(T * 1.9); if (t < 40 && p.az < 0) { var m = N.tempi[tutti[S.c[1]].id][0]; p.az = 0; p.tc = m.attive[0][0] + 1; } p.colpo = Math.min(p.colpo, t); p.forza = Math.max(p.forza, t < 18 ? 0.9 : 0); }
      else if (S.liv === 1) { p.az = -1; p.tc = 0; p.piega = 4; p.vanto = -1; p.colpo = 99; p.and = 0; p.fianchi = 0.07 * Math.sin(T * 0.05); }
    }
    function attesa(c, cx) {                                    // il posto dell'avversario prima che tocchi a lui
      metti(c, scritta("?", 430, "#5a4f8e"), cx, 520, "center", 1 + 0.03 * Math.sin(T * 0.06), 1, 0.05 * Math.sin(T * 0.03));
    }
    function rullo(c, i, cx, r) {                               // "a caso": le nutrie scorrono come in una slot, poi piomba quella giusta
      var u = r / RULLO, pos = 9 * (1 - Math.pow(1 - u, 2)), h = 462;
      c.save(); lamina(c, cx - 200, 190, 400, 610, 26); c.fillStyle = "#0b0718"; c.fill(); c.lineWidth = 8; c.strokeStyle = COLORI[i]; c.stroke(); c.clip();
      for (var j = -1; j < 3; j++) {
        var k = Math.floor(pos) + j, n = k === 9 ? S.c[i] : PAG[pagDi(S.c[i])].base + Math.floor(caso(k + V.giro[i]) * PAG[pagDi(S.c[i])].n), y = 495 + (k - pos) * h;
        if (y > 1240 || y < -40) continue;
        c.save(); c.translate(cx, y - h / 2); c.scale(3.86, 3.86); cella(c, n, -G.lw / 2, 0, 0, !ammessi[i][n], true); c.restore();
      }
      c.restore();
    }

    // ------------------------------------------------------------------ griglia
    var foglio = {}, sagoma = null;
    function apriPagina(p) { var q = PAG[p]; pagina = p; G = q.G; COL = q.COL; righeG = q.righe; BASE = q.base; QP = q.n; ORA = { G: G, COL: COL, quanti: QP, base: BASE, due: PAG.length > 1 }; }
    function voceP() { if (PAG.length && window.HyperVoci && !S.ok[0]) window.HyperVoci.pagina(PAG[pagina].k === 4 && bloccato(0) && bloccato(io) ? "chiuso4" : "scelta" + PAG[pagina].k); }      // "Cata fora la to nutria!"
    function pagVista() { return PAG.length > 1 ? pagDi(S.c[o.cpu ? (S.ok[0] && !o.fisso2 ? 1 : 0) : io]) : 0; }
    function chiGuarda() { return o.cpu ? (S.ok[0] && !o.fisso2 ? 1 : 0) : io; }     // scegliendo l'avversario valgono i suoi lucchetti
    function cella(c, i, x, y, k, chiuso, pulita) {
      var im = ritratti[i], q = schede[i], v = TESTE[tutti[i].id] || (nuovo(tutti[i]) ? [50, 50, 90] : [50, 20, 60]), g;
      c.save(); lamina(c, x, y, G.lw, G.lh, k); c.clip();
      g = c.createLinearGradient(x, y, x + 30, y + G.lh);
      if (chiuso) { g.addColorStop(0, "#9a8ee0"); g.addColorStop(1, "#4b4192"); } else { g.addColorStop(0, scuro(q.col, 0.95)); g.addColorStop(1, scuro(q.col, 0.22)); }
      c.fillStyle = g; c.fillRect(x - 10, y, G.lw + 20, G.lh);
      var grande = nuovo(tutti[i]) > 2 && manifesti[tutti[i].id];
      if (nuovo(tutti[i]) > 2 && !grande) im = null;
      if (grande) {                                             // la Furia degli Imperatori: figura intera, piedi sul bordo basso. Chiuso = solo la sagoma
        var due = G.lw > 400 ? 64 : 0, kg = Math.min((G.lh - 14 - due) / grande.height, (G.lw + (due ? 120 : 26)) / grande.width), wg = grande.width * kg, hg = grande.height * kg, sg = grande;
        if (chiuso) { sg = tela(Math.ceil(wg * 2), Math.ceil(hg * 2)); var ag = sg.getContext("2d"); ag.drawImage(grande, 0, 0, sg.width, sg.height); ag.globalCompositeOperation = "source-in"; ag.fillStyle = "#0b0818"; ag.fillRect(0, 0, sg.width, sg.height); }
        c.drawImage(sg, x + G.lw / 2 - wg / 2, y + G.lh - hg - 4 - due, wg, hg);
        var ng = tutti[i].nome.toUpperCase(); c.fillStyle = "rgba(20,14,46,.86)"; var ag2 = due || 44; c.fillRect(x - 14, y + G.lh - ag2, G.lw + 28, ag2 + 2); testo(c, ng, x + G.lw / 2, y + G.lh - ag2 / 2 + 1, due ? 44 : 31, chiuso ? "#cfc8f0" : "#ffffff", "center", G.lw - 30);
        c.restore(); return;
      }
      if (im) {                                                 // inquadratura sul muso: centro e larghezza in centesimi del ritratto
        var l = im.width * (chiuso ? 92 : v[2]) / 100, w = G.lw + 14, h = l * G.lh / w, sx = im.width * v[0] / 100 - l / 2, sy = Math.max(0, im.height * v[1] / 100 - h * 0.52), s = w / l;
        if (chiuso) {
          if (!sagoma) sagoma = tela(280, 260);
          var a = sagoma.getContext("2d");
          a.globalCompositeOperation = "source-over"; a.clearRect(0, 0, 280, 260); a.drawImage(im, -sx * s * 2, -sy * s * 2, im.width * s * 2, im.height * s * 2);
          a.globalCompositeOperation = "source-in"; a.fillStyle = "#0b0818"; a.fillRect(0, 0, 280, 260);
          c.drawImage(sagoma, x - 7, y, 140, 130);
        } else c.drawImage(im, x - 7 - sx * s, y - sy * s, im.width * s, im.height * s);
      }
      if (chiuso && !pulita) {
        var r = righe(tutti[i].nome.toUpperCase(), 11, 2);
        c.fillStyle = "rgba(20,14,46,.9)"; c.fillRect(x - 10, y + G.lh - 8 - r.length * 19, G.lw + 20, 60);
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#cfc8f0";
        r.forEach(function (t, j) { c.font = "900 19px " + CARATTERE; c.fillText(t, x + G.lw / 2 - 2, y + G.lh - 13 - (r.length - 1 - j) * 19, G.lw - 22); });
      }
      c.restore();
    }
    // le figure intere della quarta pagina: arrivano da furia.js, e quando ci sono si rifa' la griglia
    var manifesti = {};
    if (N.furia) tutti.forEach(function (p) { if (nuovo(p) > 2) N.furia.manifesto(p.id, function (f) { manifesti[p.id] = f; foglio = {}; }); });
    function preparaGriglia() {
      var g = chiGuarda(), casella = g + "/" + pagina, f = foglio[casella];
      if (f && (f.fatta === caricati || (caricati < attese && T % 20))) return f;
      if (!f) f = foglio[casella] = { c: tela((COL * G.px + 40) * z, (righeG * G.py + 40) * z) };
      f.fatta = caricati;
      var c = f.c.getContext("2d");
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, f.c.width, f.c.height); c.setTransform(z, 0, 0, z, 20 * z, 20 * z);
      for (var j = 0; j < QP; j++) {
        var i = BASE + j, x = (j % COL) * G.px, y = ((j / COL) | 0) * G.py, chiuso = !ammessi[g][i];
        lamina(c, x - 1, y - 1, G.lw + 2, G.lh + 5, G.k); c.fillStyle = "#07040f"; c.fill();
        cella(c, i, x, y, G.k, chiuso);
        lamina(c, x + 1.5, y + 1.5, G.lw - 3, G.lh - 3, G.k); c.lineWidth = 3; c.strokeStyle = chiuso ? "#4c4380" : scuro(schede[i].col, 0.62); c.stroke();
        if (chiuso) lucchetti(c, i, x + G.lw - 15, y + 19, 1.9, "#ffce42");
      }
      return f;
    }
    function posto(n) { n = Math.max(0, n - BASE); return [G.x + (n % COL) * G.px, G.y + ((n / COL) | 0) * G.py]; }
    function griglia(c, via) {                                  // via: 0 al suo posto, 1 uscita di scena
      var f = preparaGriglia(), eta = T - V.nato, i, q;
      if (V.pagina === undefined) { V.pagina = pagina; voceP(); }
      if (V.pagina !== pagina) { V.pagPrima = V.pagina; V.pagina = pagina; V.giraDa = T; V.girato = false; dice("pannello"); voceP(); }
      var gp = T - (V.giraDa === undefined ? -99 : V.giraDa);
      if (!via && gp >= 0 && gp < 18) {                         // si ribalta come una carta: prima sparisce la pagina vecchia, poi si apre la nuova
        var nuova = pagina, u0 = gp / 18, lato0 = u0 < 0.5;
        if (lato0) { apriPagina(V.pagPrima); f = preparaGriglia(); }
        var mezzo = G.x + (COL * G.px) / 2, sx = Math.max(0.02, Math.abs(Math.cos(PI * u0))), alza = 1 + 0.05 * Math.sin(PI * u0);
        c.save(); c.translate(mezzo, 520); c.transform(sx, (lato0 ? -0.05 : 0.05) * (1 - sx), 0, alza, 0, 0); c.translate(-mezzo, -520); c.drawImage(f.c, G.x - 20, G.y - 20, f.c.width / z, f.c.height / z);
        c.globalAlpha = 0.5 * (1 - sx); c.fillStyle = "#07040f"; c.fillRect(G.x - 8, G.y, COL * G.px, righeG * G.py); c.restore();
        if (lato0) apriPagina(nuova);
        freccePagina(c); return;
      }
      if (via) { c.save(); c.globalAlpha = 1 - via; posaTela(c, f.c, G.x - 20, G.y - 20 + 260 * via * via); c.restore(); return; }
      if (eta < 34) {                                           // apertura: le caselle arrivano a ventaglio
        for (i = 0; i < QP; i++) {
          var u = esce((eta - (i % COL) - ((i / COL) | 0) * 2) / 12), r = z;
          if (!u) continue;
          q = posto(BASE + i);
          var sw = G.px * r, sh = G.py * r, sx = (20 + (i % COL) * G.px - 4) * r, sy = (20 + ((i / COL) | 0) * G.py - 3) * r, w = G.px * (0.6 + 0.4 * u), h = G.py * (0.6 + 0.4 * u);
          c.globalAlpha = u; c.drawImage(f.c, sx, sy, sw, sh, q[0] - 4 + (G.px - w) / 2, q[1] - 3 + (G.py - h) / 2 + 60 * (1 - u), w, h);
        }
        c.globalAlpha = 1;
      } else posaTela(c, f.c, G.x - 20, G.y - 20);
      if (caldo > 0 && eta > 34) {                              // un riflesso che passa ogni tanto
        var s = (T % 260) / 60;
        if (s < 1) { var rx = G.x - 200 + s * (COL * G.px + 400); c.save(); c.beginPath(); c.rect(G.x - 6, G.y, COL * G.px, righeG * G.py - 6); c.clip(); c.globalAlpha = 0.13; c.fillStyle = "#fff"; lamina(c, rx, G.y, 90, righeG * G.py, 90); c.fill(); c.restore(); }
      }
      function qui(i) { return PAG.length < 2 || pagDi(S.c[i]) === pagina; }
      for (i = 1; i >= 0; i--) if (attivo(i) && !(i && o.fisso2) && qui(i)) cursore(c, i);
      if (attivo(1) && !o.fisso2) { for (i = 1; i >= 0; i--) if (qui(i)) targa(c, i); }
      else if (qui(0)) targa(c, 0);
      freccePagina(c);                                          // per ultime: la casella scelta, che e' piu' grande, non le copre
    }
    function freccePagina(c) {                                  // le due frecce ai lati, e sotto a loro dove portano
      if (PAG.length < 2) return;
      for (var i = 0; i < 2; i++) {
        var x = i ? G.x + COL * G.px + 34 : G.x - 44, y = FY, d = i ? 1 : -1, b = 6 * Math.abs(Math.sin(T * 0.08)) * d;
        c.beginPath(); c.arc(x, y, 40, 0, 7); c.fillStyle = "rgba(13,10,26,.92)"; c.fill(); c.lineWidth = 5; c.strokeStyle = ORO; c.stroke();
        c.beginPath(); c.moveTo(x - d * 10 + b, y - 18); c.lineTo(x + d * 12 + b, y); c.lineTo(x - d * 10 + b, y + 18); c.lineWidth = 10; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#ffffff"; c.stroke();
        testo(c, PAGINE[PAG[(pagina + PAG.length + d) % PAG.length].k], x, y + 62, 30, ORO, "center", 82);
      }
    }
    function doveCursore(i) {                                   // scivola verso la casella nuova; nel giro a caso rimbalza qua e la'
      var r = rulloDi(i), t = T - V.da[i], a = posto(S.c[i]), b = posto(V.prima[i]);
      if (r >= 0) return posto(BASE + Math.floor(caso(Math.floor(r / 3) + V.giro[i]) * QP)).concat(0);
      var u = esce((t + 1.5) / 5);
      if (pagDi(S.c[i]) !== pagDi(V.prima[i]) || Math.abs(a[0] - b[0]) > G.px * 1.5 || Math.abs(a[1] - b[1]) > G.py * 1.5) u = 1;
      return [b[0] + (a[0] - b[0]) * u, b[1] + (a[1] - b[1]) * u, t];
    }
    function cursore(c, i) {
      var q = doveCursore(i), t = q[2], n = S.c[i], ok = S.ok[i], col = COLORI[i], insieme = S.c[0] === S.c[1] && attivo(1) && rulloDi(0) < 0 && rulloDi(1) < 0, e = ok ? T - V.okDa[i] : 99, no = V.no[i] > 0 ? T - V.no[i] : 99;
      var x = q[0], y = q[1], mx = x + G.lw / 2, my = y + G.lh / 2, grande = G.lw > 200, k = (grande ? 1.045 : 1.13) + (grande ? 0.05 : 0.12) * Math.exp(-t / 4) + (ok ? 0.16 * Math.exp(-e / 5) : 0.015 * Math.sin(T * 0.12));
      if (no < 18) x += 9 * Math.sin(no * 2.2) * (1 - no / 18);
      c.save(); c.translate(mx + x - q[0], my); c.scale(k, k); c.translate(-G.lw / 2, -G.lh / 2);
      if (insieme) {                                            // stessa casella: mezza cornice a testa
        c.beginPath();
        if (i) { c.moveTo(G.lw + 40, -40); c.lineTo(G.lw + 40, G.lh + 40); c.lineTo(-40, G.lh + 40); } else { c.moveTo(-40, -40); c.lineTo(G.lw + 40, -40); c.lineTo(-40, G.lh + 40); }
        c.closePath(); c.clip();
      }
      if (rulloDi(i) < 0) {
        cella(c, n, 0, 0, G.k, !ammessi[chiGuarda()][n]);
        if (ok) { c.globalAlpha = 0.16 + 0.8 * Math.exp(-e / 4); lamina(c, 0, 0, G.lw, G.lh, G.k); c.fillStyle = col; c.fill(); c.globalAlpha = 1; }
        if (!ammessi[chiGuarda()][n]) lucchetti(c, n, G.lw - 16, 20, no < 24 ? 2.5 : 2, no < 24 ? "#ff5a48" : ORO);
      }
      lamina(c, 0, 0, G.lw, G.lh, G.k); c.lineWidth = 15; c.strokeStyle = SCURO; c.stroke();
      c.lineWidth = 8; c.strokeStyle = no < 18 ? "#ff5a48" : t < 3 ? "#fff" : col; c.stroke();
      if (!ok) {                                                // cornice che respira: si trova con la coda dell'occhio
        var a = (T % 46) / 46; c.globalAlpha = 0.8 * (1 - a); c.lineWidth = 4; lamina(c, -16 * a, -16 * a, G.lw + 32 * a, G.lh + 32 * a, G.k); c.stroke(); c.globalAlpha = 1;
      }
      c.restore();
    }
    function targa(c, i) {                                      // etichetta fuori dalla cornice: 1P in alto a sinistra, 2P in basso a destra
      var q = doveCursore(i), ok = S.ok[i], nome = o.cpu ? (i ? "CPU" : "1P") : String((o.nomi && o.nomi[i]) || (i ? "2P" : "1P")).toUpperCase().slice(0, 9);
      var t = scritta(ok ? "OK" : nome, 28, "#ffffff", 150), w = Math.max(54, t.m + 26), h = 34, x = i ? q[0] + G.lw + 14 - w : q[0] - 14, y = i ? q[1] + G.lh - 12 : q[1] - 22, salta = ok ? 0 : 3 * Math.abs(Math.sin(T * 0.1));
      if (i) y += salta; else y -= salta;
      lamina(c, x - 3, y - 3, w + 6, h + 6, 5); c.fillStyle = SCURO; c.fill(); lamina(c, x, y, w, h, 4.5); c.fillStyle = i ? "#e8562c" : "#0c9d92"; c.fill();
      metti(c, t, x + w / 2, y + h / 2, "center");
    }

    // ------------------------------------------------------------------ schede in basso: nome, mosse e doti (sul telefono stanno fra i comandi a schermo)
    var VOCI = tocco || !window.HyperTasti ? ["SPEC. 1", "SPEC. 2", "SUPER"] : ["spec1", "spec2", "super"].map(function (a) { return window.HyperTasti.nome(a); }), carte = [null, null];
    var SX = tocco ? 236 : 24, DX = tocco ? 1700 : W - 24, YC = 888, AC = 182;
    var doti = (function () {                                   // ricavate dai numeri veri del combattimento, da 3 a 10 tacche
      var v = tutti.map(function (p) {
        var m = N.tempi[p.id], danno = 0, tempo = 0, r = 0;
        m.forEach(function (x, k) { danno += x.danno * x.attive.length * (k === 4 ? 0.5 : 1); tempo += (x.attive[0][0] + x.fine) * (k < 2 ? 2 : 1); r += x.lancio ? 620 : Math.min(620, x.r || 300); });
        return [danno, -tempo, r];
      });
      return v.map(function (x) { return x.map(function (y, k) { var sotto = v.filter(function (w) { return w[k] < y; }).length; return 3 + Math.round(7 * sotto / (quanti - 1)); }); });
    })();
    function carta(c, i, su) {
      if (attivo(i) && !S.ok[i]) window.HyperScelta.cambio = !!costume(i);      // sul telefono il tasto CALCIO serve solo qui
      var att = attivo(i), n = S.c[i], chiuso = att && bloccato(i), q = tinta(i), x = i ? 972 : SX, w = i ? DX - 972 : 948 - SX, chiave = rulloDi(i) >= 0 ? "rullo" : att ? n + "|" + chiuso + (S.ok[i] === 2 ? "|2" : "") : "-", k = carte[i], t = T - V.da[i], e = S.ok[i] ? T - V.okDa[i] : 99, j;
      if (rulloDi(i) >= 0) { t = -1; }
      if (!k || k.chiave !== chiave) {
        if (!k) k = carte[i] = { c: tela((w + 24) * z, AC * z) };
        k.chiave = chiave;
        var g = k.c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, k.c.width, k.c.height); g.setTransform(z, 0, 0, z, 12 * z, 0);
        lamina(g, 0, 0, w, AC - 6, 9); g.fillStyle = "rgba(13,10,26,.93)"; g.fill();
        g.save(); g.clip(); g.fillStyle = scuro(q.col, 0.3); g.fillRect(-20, 0, w + 40, 62); g.globalAlpha = 0.35; retino(g, scuro(q.col, 0.6), i ? 0 : w * 0.5, 0, w * 0.5, 62, 13, 1, 5); g.restore();
        g.fillStyle = COLORI[i]; lamina(g, -7.5, AC - 12, w, 6, 0.5); g.fill();
        if (chiave === "rullo") testo(g, "CHI SARÀ?", i ? w - 26 : 22, 106, 58, "#8f86bd", i ? "right" : "left", w - 60);
        else if (!att) { testo(g, "AVVERSARIO", w - 26, 34, 50, "#8f86bd", "right", w - 60); testo(g, "Prima scegli chi mena", w - 26, 110, 36, "#cfc8f0", "right", w - 60); }
        else if (chiuso) {
          var come = righe((o.come && o.come[tutti[n].id]) || (nuovo(tutti[n]) === 4 ? "sfidalo contro il computer e battilo" : nuovo(tutti[n]) === 3 ? "battilo nel torneo La Furia degli Imperatori" : "sfidando i colleghi"), w > 800 ? 50 : 36, 2);
          testo(g, "COME SI SBLOCCA", i ? w - 26 : 22, 84, 28, "#ff8f82", i ? "right" : "left", w - 60);
          come.forEach(function (r, h) { testo(g, r, i ? w - 26 : 22, 116 + h * 32, 33, CREMA, i ? "right" : "left", w - 50); });
        } else {
          var d = N.dati[(S.ok[i] === 2 && costume(i)) || tutti[n].id], lm = Math.min(500, w * 0.55), xm = i ? w - lm - 14 : 18, xd = i ? 18 : lm + 34;
          for (j = 0; j < 3; j++) {
            var y = 83 + j * 31, lt = Math.max(46, larga(VOCI[j]) + 20), so = j === 2;
            lamina(g, xm, y - 14, lt, 28, 3); g.fillStyle = so ? ORO : CREMA; g.fill();
            g.font = "900 21px " + CARATTERE; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#15102a"; g.fillText(VOCI[j], xm + lt / 2, y + 1);
            testo(g, d.mosse[j + 2].nome, xm + lt + 14, y, 32, so ? ORO : CREMA, "left", lm - lt - 18);
            testo(g, ["FORZA", "RAPIDITÀ", "PORTATA"][j], xd, y, 25, "#cfc6ea", "left", 100);
          }
        }
      }
      var ca = su ? 1 - su : 1, yy = YC + 200 * (su || 0) + 60 * (1 - esce((T - V.nato) / 14));
      if (ca <= 0) return;
      c.save(); c.globalAlpha = ca; posaTela(c, k.c, x - 12, yy);
      if (att && t >= 0) {
        // il nome sbatte sulla scheda e la fa tremare; alla conferma sbatte di nuovo
        var u = lim(t / 6), s = 1 + 1.1 * Math.pow(1 - u, 2) + (e < 14 ? 0.55 * Math.exp(-e / 3) : 0), nome = scritta((S.ok[i] === 2 && costume(i) ? N.dati[costume(i)].nome : tutti[n].nome).toUpperCase(), 68, e < 20 && (T >> 1) & 1 ? ORO : "#ffffff", w - (w > 800 ? 330 : 70));
        var tr = (t > 4 && t < 12 ? 5 * (1 - (t - 4) / 8) * Math.sin(t * 2.6) : 0);
        metti(c, nome, i ? x + w - 24 : x + 20, yy + 33 + tr, i ? "right" : "left", s, u * 1.5);
        if (!chiuso && costume(i)) testo(c, (N.dati[tutti[n].id] || {}).nuovo ? (S.ok[i] === 2 ? "CAVEI LONGHI" : S.ok[i] ? "CAVEI CURTI" : "PUGNO: CAVEI CURTI   CALCIO: LONGHI") : S.ok[i] === 2 ? "VESTITO BIANCO" : S.ok[i] ? "VESTITO NERO" : "PUGNO: NERO   CALCIO: BIANCO", i ? x + w - 24 : x + 20, yy - 24, 34, S.ok[i] ? "#ffffff" : ORO, i ? "right" : "left", w - 60);
        if (w > 800) testo(c, chiuso ? "???" : N.casa && N.casa(numero[n]) ? N.casa(numero[n])[0] : "", i ? x + 24 : x + w - 30, yy + 34, 30, q.col2, i ? "left" : "right", 270, lim((t - 5) / 6));
        if (!chiuso) {
          var lm2 = Math.min(500, w * 0.55), xb = (i ? 18 : lm2 + 34) + x + 102, lb = w - lm2 - 34 - 102 - 30, pz = lb / 10;
          for (j = 0; j < 3; j++) for (var h = 0; h < 10; h++) {   // le tacche si riempiono una dopo l'altra
            var acc = h < doti[n][j] && t > 4 + h + j * 2; lamina(c, xb + h * pz, yy + 83 + j * 31 - 8, pz - 4, 16, 2.5); c.fillStyle = acc ? (h > 7 ? ORO : q.col) : "rgba(255,255,255,.14)"; c.fill();
          }
        }
      }
      c.restore();
    }
    var righello = null;
    function larga(t) { if (!righello) righello = tela(4, 4).getContext("2d"); righello.font = "900 21px " + CARATTERE; return righello.measureText(t).width; }

    function diTasto(a) { return window.HyperTasti ? window.HyperTasti.nome(a) : ""; }
    function testata(c, titolo, sotto, alfa) {
      var i, a = alfa === undefined ? 1 : alfa;
      for (i = 0; i < 2; i++) {
        var x = i ? W + Math.min(70, ex) * 0.6 - 30 : 30 - Math.min(70, ex) * 0.6, l = i ? "right" : "left", s = scritta(i ? "2P" : "1P", 74, COLORI[i]);
        metti(c, s, x, 50, l, 1, attivo(i) ? 1 : 0.45);
        testo(c, String((o.nomi && o.nomi[i]) || ""), i ? x - s.m - 18 : x + s.m + 18, 54, 42, CREMA, l, 270, attivo(i) ? 1 : 0.45);
      }
      if (titolo) { var u = lim((T - Math.max(V.faseDa, V.nato, V.titoloDa || 0)) / 8); metti(c, scritta(titolo, 66, ORO, o.tempo ? 720 : 900), W / 2 - (o.tempo ? 60 : 0), 48, "center", 1 + 0.5 * Math.pow(1 - u, 2), a * u * 1.4); }
      if (sotto) testo(c, sotto, W / 2, 104, 28, "#d6cff2", "center", 940, a);
    }
    function orologio(c) {
      var sec = Math.ceil(S.tempo / 60), corre = sec <= 5 && !(S.ok[0] && S.ok[1]), u = (S.tempo % 60) / 60, x = 1404, y = 56;
      c.beginPath(); c.arc(x, y, 47, 0, 7); c.fillStyle = "rgba(13,10,26,.94)"; c.fill();
      c.beginPath(); c.arc(x, y, 43, -PI / 2, -PI / 2 + 2 * PI * S.tempo / o.tempo); c.lineWidth = 7; c.strokeStyle = corre ? "#ff5a48" : ORO; c.stroke();
      metti(c, scritta(String(sec), 50, corre ? "#ff5a48" : "#ffffff"), x, y, "center", corre ? 1 + 0.35 * Math.pow(u, 4) : 1);
      if (corre && V.sec !== sec) { V.sec = sec; if (sec) dice("tempo", sec); }
    }

    // ------------------------------------------------------------------ livello della CPU
    var LIV = [["#7df08c", "Per scaldare le zampe"], [ORO, "Un incontro vero"], ["#ff6b5e", "Nessuna pietà"]];
    function livelli(c) {
      var t = T - V.faseDa, i, h = T - V.livDa;
      for (i = 0; i < 3; i++) {
        var qui = S.liv === i + 1, y = LIVRIGA.y + i * LIVRIGA.passo, u = esce((t - i * 3) / 11), x = W / 2 + (1 - u) * (i & 1 ? 1300 : -1300), k = qui ? 1.05 + 0.1 * Math.exp(-h / 4) : 1, col = LIV[i][0];
        c.save(); c.translate(x, y + 50); c.scale(k, k);
        lamina(c, -306, -54, 612, 116, 12); c.fillStyle = "#07040f"; c.fill();
        lamina(c, -298, -50, 596, 100, 11); c.fillStyle = qui ? col : "#1b1730"; c.fill();
        c.save(); c.clip();
        c.globalAlpha = qui ? 0.3 : 0.16; c.fillStyle = qui ? "#fff" : col;
        for (var j = 0; j <= i; j++) { lamina(c, 150 + j * 46, -60, 24, 120, 14); c.fill(); }          // una, due, tre artigliate
        if (qui) { var s = ((T - V.livDa) % 90) / 26; if (s < 1) { c.globalAlpha = 0.5; lamina(c, -420 + 900 * s, -60, 60, 120, 14); c.fill(); } }
        c.restore();
        lamina(c, -298 - 9, 42, 596, 8, 1); c.fillStyle = qui ? "#fff" : col; c.fill();
        metti(c, scritta(LIVELLI[i], 66, qui ? "#ffffff" : "#b9b1dc"), -262, -6, "left");
        c.restore();
      }
      var d = LIV[S.liv - 1], b = lim(h / 6);
      metti(c, scritta(d[1], 54, d[0]), W / 2, 744, "center", 1 + 0.3 * Math.pow(1 - b, 2), b);
      var premio = o.cpu && !o.fisso2 && indice("nfc32") >= 0 && !ammessi[0][indice("nfc32")] && o.come && o.come.nfc32;
      if (premio) righe("Ciccio Negà: " + premio, 52, 2).forEach(function (r, j) { testo(c, r, W / 2, 816 + j * 38, 33, ORO, "center", 960, lim((t - 14) / 10)); });
    }

    // ------------------------------------------------------------------ arena, VS e passaggio all'incontro (RUOTA passi in tutto, decisi dalla logica)
    var FERMA = 70, VS0 = 96, CARICA = 146, URTO = 156, meta = [null, null], campo = null, scaldati = 0;
    function arenaScelta(c) {
      var t = S.att, a = arene[S.arena], n = arene.length, giri = 26, u = Math.min(1, t / FERMA), pos = giri * (1 - Math.pow(1 - u, 2.6)), dopo = t - FERMA, LA = 860, HA = 484, passo = 930, j;
      grande(a); prepara(t);
      posaTela(c, preparaSala(), -ex, -ey);
      var v = Math.round(pos), im, sc = dopo > 0 ? 1 + 0.05 * Math.exp(-dopo / 6) * Math.cos(dopo * 0.5) + 0.03 : 1, esceDi = dopo > 0 ? esce(dopo / 10) * 500 : 0;
      if (caldo > 0) {                                          // righe di velocita' finche' corre
        c.fillStyle = "#8a7ad8"; c.globalAlpha = 0.5 * (1 - u);
        for (j = 0; j < 16; j++) { var ly = -ey + (H + 2 * ey) * caso(j * 3), lx = ((caso(j) * 2600 - t * (60 + 60 * caso(j * 7))) % 2600 + 2600) % 2600 - 400 - ex; c.fillRect(lx, ly, 260 + 300 * caso(j * 5), 4); }
        c.globalAlpha = 1;
      }
      if (V.passata !== v) { V.passata = v; dice("scatto", v / giri); }
      for (j = -1; j <= 1; j++) {
        var k = v + j, ar = arene[((S.arena - giri + k) % n + n) % n], x = W / 2 + (k - pos) * passo + j * esceDi;
        if (x + LA / 2 < -ex || x - LA / 2 > W + ex) continue;
        im = k === giri && u > 0.9 ? grande(ar) : viste[ar.id];
        var q = k === giri ? sc : 1, w = LA * q, h = HA * q, y = 500 - h / 2;
        lamina(c, x - w / 2 - 12, y - 12, w + 24, h + 24, 34); c.fillStyle = k === giri && dopo > 0 && dopo < 16 && (dopo >> 1) & 1 ? "#fff" : k === giri && dopo >= 0 ? ORO : "#4c4380"; c.fill();
        c.save(); lamina(c, x - w / 2, y, w, h, 33); c.clip();
        if (im) copri(c, im, x - w / 2 - 34, y, w + 68, h); else { c.fillStyle = "#241c44"; c.fillRect(x - w, y, w * 2, h); }
        c.restore();
      }
      if (dopo >= 0) {
        unaVolta("arena");
        if (dopo < 8) { c.globalAlpha = 0.7 * (1 - dopo / 8); c.fillStyle = "#fff"; c.fillRect(-ex, -ey, W + 2 * ex, H + 2 * ey); c.globalAlpha = 1; }
        metti(c, scritta(a.nome.toUpperCase(), 128, "#fff6dc", 1500), W / 2, 846, "center", 1 + 1.3 * Math.pow(1 - lim(dopo / 7), 2), lim(dopo / 3));
      } else testo(c, arene[((S.arena - giri + v) % n + n) % n].nome.toUpperCase(), W / 2, 830, 72, "#b9b1dc", "center", 1300);
      metti(c, scritta("ARENA", 90, ORO), W / 2, 150, "center", 1, lim(t / 8));
      for (j = 0; j < 2; j++) testo(c, tutti[S.c[j]].nome.toUpperCase(), j ? W - 60 : 60, 990, 58, COLORI[j], j ? "right" : "left", 760, lim(t / 10));
    }
    // ------------------------------------------------------------------ scelta dell'arena: una grande da sfogliare, sotto tutte le miniature, la prima e' il dado
    function dado(c, x, y, r, faccia, giro) {
      c.save(); c.translate(x, y); c.rotate(giro || 0);
      var q = r * 0.3, i, P2 = [[0, 0, 0, 0, 1, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 1], [1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 0, 1, 0, 0, 0, 1, 0, 1], [1, 0, 1, 0, 1, 0, 1, 0, 1], [1, 0, 1, 1, 0, 1, 1, 0, 1]][faccia];
      function quadro(k) { c.beginPath(); c.moveTo(-r * k + q, -r * k); c.arcTo(r * k, -r * k, r * k, r * k, q); c.arcTo(r * k, r * k, -r * k, r * k, q); c.arcTo(-r * k, r * k, -r * k, -r * k, q); c.arcTo(-r * k, -r * k, r * k, -r * k, q); c.closePath(); }
      quadro(1.1); c.fillStyle = SCURO; c.fill(); quadro(1); c.fillStyle = CREMA; c.fill();
      c.fillStyle = "#c8402e"; c.beginPath();
      for (i = 0; i < 9; i++) if (P2[i]) { var a = (i % 3 - 1) * r * 0.55, b = (((i / 3) | 0) - 1) * r * 0.55; c.moveTo(a + r * 0.17, b); c.arc(a, b, r * 0.17, 0, 7); }
      c.fill(); c.restore();
    }
    var tavola = null, tavolaN = -1;
    function preparaTavola() {                                  // le miniature stanno ferme: una tela sola
      if (tavola && (tavolaN === caricati || T % 10)) return tavola;
      tavolaN = caricati;
      var n = aperte.length + 1, py = passoY(n), h = py * Math.ceil(n / TAVOLA.col) + 20, i;
      tavola = tela(W * z, h * z);
      var c = tavola.getContext("2d"); c.setTransform(z, 0, 0, z, 0, 10 * z);
      for (i = 0; i < n; i++) miniatura(c, i, TAVOLA.x + (i % TAVOLA.col) * TAVOLA.px, ((i / TAVOLA.col) | 0) * py, TAVOLA.px - 8, py - 8, 0.62);
      return tavola;
    }
    function miniatura(c, i, x, y, w, h, a) {
      var im = i && viste[arene[i - 1].id];
      lamina(c, x + 1, y, w, h, 5); c.fillStyle = i ? "#241c44" : "#5a2a86"; c.fill();
      c.save(); lamina(c, x + 1, y, w, h, 5); c.clip();
      if (im) { c.globalAlpha = a; copri(c, im, x - 6, y, w + 14, h); c.globalAlpha = 1; }
      c.restore();
      if (!i) dado(c, x + w / 2, y + h / 2, h * 0.33, 4, -0.12);
    }
    function vetrina(c, v, x, y, w, h, bordo, nitida) {      // un'arena in grande (o il dado che rotola)
      lamina(c, x - w / 2 - 9, y - h / 2 - 9, w + 18, h + 18, h * 0.07); c.fillStyle = bordo; c.fill();
      c.save(); lamina(c, x - w / 2, y - h / 2, w, h, h * 0.068); c.clip();
      if (v) {
        var a = arene[v - 1], im = nitida ? grande(a) : viste[a.id];
        if (im) copri(c, im, x - w / 2 - h * 0.07, y - h / 2, w + h * 0.14, h); else { c.fillStyle = "#241c44"; c.fillRect(x - w, y - h, w * 2, h * 2); }
      } else {
        var g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, "#7a3cb4"); g.addColorStop(1, "#2a1450"); c.fillStyle = g; c.fillRect(x - w, y - h / 2, w * 2, h);
        c.globalAlpha = 0.3; retino(c, "#ffce42", x - w / 2 - 40, y, w + 80, h / 2, 22, 0.5, 9); c.globalAlpha = 1;
        var t = nitida ? T % 100 : 60, u = lim(t / 26), salta = Math.abs(Math.sin(u * PI * 2)) * (1 - u) * h * 0.22;
        dado(c, x, y - salta, h * 0.24, t < 26 ? ((T / 4) | 0) % 6 : (Math.floor(T / 100) * 5 + 4) % 6, nitida ? (1 - u) * 7 - 0.12 : -0.12);
      }
      c.restore();
    }
    function scegliArena(c) {
      var n = aperte.length + 1, py = passoY(n), i, j, K = TAVOLA.col, v = S.ar, h = T - V.arDa, ok = S.ak, x = W / 2;
      prepara(T - V.faseDa);
      posaTela(c, preparaSala(), -ex, -ey);
      testata(c, "SCEGLI L\u2019ARENA", tocco ? "Scorri o tocca un\u2019arena, toccala di nuovo per confermare   \u2022   il dado va a caso" : "FRECCE per sfogliare, INVIO per confermare   \u2022   il dado, o " + diTasto("spec1") + ", va a caso   \u2022   " + diTasto("parata") + " indietro");
      var batte = ok ? 1.04 : 1 + 0.05 * Math.exp(-h / 4), d = v - V.arPrima; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
      var s = Math.abs(d) === 1 && h < 9 ? d * Math.pow(1 - h / 9, 2) : 0;
      for (j = -2; j <= 2; j++) if (j) { var xx = x + (j + s) * 590 + (j > 0 ? 40 : -40); if (Math.abs(xx - x) > 380 && xx > -400 - ex && xx < W + 400 + ex) { c.globalAlpha = 0.5; vetrina(c, ((v + j) % n + n) % n, xx, 326, 440, 248, "#2c2450", false); c.globalAlpha = 1; } }
      x += s * 120;
      vetrina(c, v, x, 326, 700 * batte, 394 * batte, ok && !((T >> 2) & 1) ? ORO : "#ffffff", true);
      metti(c, scritta(v ? arene[v - 1].nome.toUpperCase() : "A CASO", 72, ok ? ORO : "#fff6dc", 1500), W / 2, 566, "center", 1 + 0.25 * Math.pow(1 - lim(h / 6), 2));
      if (!ok) for (i = 0; i < 2; i++) {           // le due frecce, anche da toccare
        var fx = TAVOLA.frecce[i] + (i ? 1 : -1) * 6 * Math.abs(Math.sin(T * 0.08)), g = i ? 1 : -1;
        c.beginPath(); c.arc(TAVOLA.frecce[i], TAVOLA.fy, 58, 0, 7); c.fillStyle = "rgba(13,10,26,.86)"; c.fill(); c.lineWidth = 5; c.strokeStyle = ORO; c.stroke();
        c.beginPath(); c.moveTo(fx - g * 15, TAVOLA.fy - 26); c.lineTo(fx + g * 17, TAVOLA.fy); c.lineTo(fx - g * 15, TAVOLA.fy + 26); c.lineWidth = 13; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
      }
      posaTela(c, preparaTavola(), 0, TAVOLA.y - 10);
      var k = 1.3 + 0.12 * Math.exp(-h / 3), cw = (TAVOLA.px - 8) * k, ch = (py - 8) * k, cx = TAVOLA.x + (v % K) * TAVOLA.px + TAVOLA.px / 2 - 4, cy = TAVOLA.y + ((v / K) | 0) * py + py / 2 - 4;
      lamina(c, cx - cw / 2 - 6, cy - ch / 2 - 6, cw + 12, ch + 12, 7); c.fillStyle = ok || (T >> 3) & 1 ? ORO : "#ffffff"; c.fill();
      miniatura(c, v, cx - cw / 2, cy - ch / 2, cw, ch, 1);
    }
    var sala = null;
    function preparaSala() {                                    // fondo della ruota: i colori dei due che si incontrano
      if (sala) return sala;
      sala = tela((W + 2 * ex) * z, (H + 2 * ey) * z);
      var c = sala.getContext("2d"), i, g, a = schede[S.c[0]].col, b = schede[S.c[1]].col;
      c.setTransform(z, 0, 0, z, ex * z, ey * z);
      g = c.createLinearGradient(-ex, 0, W + ex, 0); g.addColorStop(0, scuro(a, 0.42)); g.addColorStop(0.42, "#0b0718"); g.addColorStop(0.58, "#0b0718"); g.addColorStop(1, scuro(b, 0.42));
      c.fillStyle = g; c.fillRect(-ex, -ey, W + 2 * ex, H + 2 * ey);
      for (i = 0; i < 2; i++) { c.save(); c.beginPath(); c.rect(i ? W / 2 : -ex, -ey, W / 2 + ex, H + 2 * ey); c.clip(); c.globalAlpha = 0.16; retino(c, i ? b : a, -ex, 560, W + 2 * ex, 540 + ey, 24, 0.5, 11); c.restore(); }
      g = c.createLinearGradient(W * 0.2, 0, W * 0.8, 0); g.addColorStop(0, "rgba(11,7,24,0)"); g.addColorStop(0.4, "#0b0718"); g.addColorStop(0.6, "#0b0718"); g.addColorStop(1, "rgba(11,7,24,0)");
      c.fillStyle = g; c.fillRect(W * 0.2, -ey, W * 0.6, H + 2 * ey);
      return sala;
    }
    function diagonale(y) { return W / 2 + 190 - 380 * (y / H); }  // il taglio fra i due pannelli
    function preparaMeta(i) {
      if (meta[i]) return meta[i];
      var n = S.c[i], q = schede[n], w = W / 2 + 330 + ex, h = H + 2 * ey, m = meta[i] = tela(w * z, h * z), c = m.getContext("2d"), dx = i ? -(W / 2 - 330) : ex, cx = i ? 1430 : 490, j, im = grande(luoghi[n]);
      c.setTransform(z, 0, 0, z, dx * z, ey * z);
      function taglio() { c.moveTo(diagonale(-ey), -ey); c.lineTo(diagonale(H + ey), H + ey); }
      c.save(); c.beginPath(); taglio(); c.lineTo(i ? W + ex : -ex, H + ey); c.lineTo(i ? W + ex : -ex, -ey); c.closePath(); c.clip();
      if (im) copri(c, im, i ? W / 2 - 330 : -ex, -ey, w, h);
      var g = c.createLinearGradient(0, -ey, 0, H + ey); g.addColorStop(0, scuro(q.col, 0.2)); g.addColorStop(0.6, scuro(q.col, 0.7)); g.addColorStop(1, scuro(q.col, 0.1));
      c.globalAlpha = 0.66; c.fillStyle = g; c.fillRect(-ex, -ey, W + 2 * ex, h);
      c.globalAlpha = 0.2; c.fillStyle = q.col2; c.beginPath();
      for (j = 0; j < 16; j++) { var a = j * PI / 8 + 0.1; c.moveTo(cx, 520); c.lineTo(cx + 1700 * Math.cos(a), 520 + 1700 * Math.sin(a)); c.lineTo(cx + 1700 * Math.cos(a + 0.18), 520 + 1700 * Math.sin(a + 0.18)); }
      c.fill();
      c.globalAlpha = 0.34; retino(c, q.col, -ex, 480, W + 2 * ex, 600 + ey, 26, 1, 12);
      c.globalAlpha = 1; g = c.createLinearGradient(0, 700, 0, H + ey); g.addColorStop(0, "rgba(9,5,22,0)"); g.addColorStop(0.7, "rgba(9,5,22,.92)"); c.fillStyle = g; c.fillRect(-ex, 700, W + 2 * ex, 400 + ey);
      c.restore();
      c.translate(i ? 8 : -8, 0); c.beginPath(); taglio(); c.lineWidth = 26; c.strokeStyle = SCURO; c.stroke(); c.lineWidth = 12; c.strokeStyle = COLORI[i]; c.stroke();
      return m;
    }
    // Lavori pesanti spalmati un pezzo per fotogramma mentre gira la ruota: cosi' ne' il VS ne' l'incontro partono con uno strappo.
    function arenaPronta() { return !N.sfondoPronto || N.sfondoPronto(arene[S.arena].id); }      // lo chiede in anticipo: quando serve c'e' gia'
    function prepara(t) {
      if (S.fase === 4) t = Math.min(t, 73); else if (t >= 1) arenaPronta();      // finche' si sceglie, l'arena vera non si sa ancora
      if (t >= 4 && !meta[0]) { preparaMeta(0); return; }
      if (t >= 10 && !meta[1]) { preparaMeta(1); return; }
      if (t === 74) { preparaCampo(); return; }
      if (t < 14 || !N.caricato || scaldati >= 2 * POSE.length || V.scaldato === T) return;
      V.scaldato = T;
      try {
        var k = scaldati++, n = k & 1, q = POSE[k >> 1], s = comodo([tutti[S.c[0]].id, tutti[S.c[1]].id], 9), g = s.giocatori[n], m = q[0] < 0 ? null : N.tempi[g.id][q[0]];
        if (!prepara.c) prepara.c = tela(48, 48).getContext("2d");
        g.azione = q[0]; g.t = m ? Math.floor(m.fine * q[1]) : 0; g.basso = !!q[2]; g.pose = q[2];
        prepara.c.setTransform(0.025, 0, 0, 0.025, 0, 0); N.figura(prepara.c, s, g, n);
      } catch (e) { /* si prepareranno strada facendo */ }
    }
    function preparaCampo() {                                   // il primo fotogramma dell'incontro, senza barre: ci si arriva senza stacco
      if (campo && campo.a === S.arena && (campo.vero || !arenaPronta())) return campo;           // fotografata senza sfondo: si rifa' appena arriva
      campo = { a: S.arena, c: tela(W * z, H * z), s: null, vero: arenaPronta() };
      var c = campo.c.getContext("2d"), a = arene[S.arena], im = grande(a);
      c.setTransform(z, 0, 0, z, 0, 0); c.fillStyle = FONDO; c.fillRect(0, 0, W, H);
      if (im) copri(c, im, 0, 0, W, H);
      try {
        campo.s = N.crea({ seme: o.seme, p1: { personaggio: vestito(0) }, p2: { personaggio: vestito(1) }, scena: a.id, modo: "partita", cpu: null }).stato();
        if (campo.vero) { c.save(); N.fondale(c, campo.s, N.immagini); c.restore(); }
      } catch (e) { /* resta l'immagine dell'arena */ }
      return campo;
    }
    function versus(c) {
      var t = S.att - VS0, u = esce((t + 1) / 9), urto = S.att - URTO, via = S.att > URTO ? Math.pow((S.att - URTO) / 15, 1.7) : 0, i, j, a;
      if (urto >= 0) {                                          // sotto c'e' gia' l'arena vera, con i due in guardia
        var f = preparaCampo(), q = 1 + 0.14 * Math.pow(1 - lim(urto / 24), 3);
        c.fillStyle = "#000"; c.fillRect(-ex, -ey, W + 2 * ex, H + 2 * ey);
        c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.translate(W / 2, 700); c.scale(q, q); c.translate(-W / 2, -700);
        if (q > 1.001) c.drawImage(f.c, 0, 0, W, H); else posaTela(c, f.c, 0, 0);
        if (f.s) { var s = Object.assign({}, f.s, { tick: Math.max(0, S.att - RUOTA + 1), fase: "round" }); for (i = 0; i < 2; i++) try { N.figura(c, s, s.giocatori[i], i); } catch (e) { /* senza figura */ } }
        c.restore();
      } else if (t < 10) copri(c, preparaCampo().c, -ex, -ey, W + 2 * ex, H + 2 * ey);
      if (via < 1) {
        var tr = t >= 9 && t < 24 ? 16 * Math.exp(-(t - 9) / 5) : urto >= 0 ? 22 * Math.exp(-urto / 5) : 0;
        c.save(); c.translate(tr * Math.sin(t * 2.3), tr * Math.cos(t * 3.1));
        for (i = 0; i < 2; i++) {
          var d = i ? -1 : 1, x = -d * (1500 + ex) * (1 - u) - d * (1300 + ex) * via, m = preparaMeta(i), n = S.c[i], carica = lim((S.att - CARICA) / (URTO - CARICA));
          posaTela(c, m, (i ? W / 2 - 330 : -ex) + x, -ey);
          c.save(); c.beginPath(); c.moveTo(diagonale(-ey) + x, -ey); c.lineTo(diagonale(H + ey) + x, H + ey); c.lineTo(i ? W + ex + 40 + x : -ex - 40 + x, H + ey); c.lineTo(i ? W + ex + 40 + x : -ex - 40 + x, -ey); c.closePath();
          if (carica < 0.4) c.clip();                           // quando caricano sfondano il taglio
          var p = { x: 0, y: 0, busto: 0, fianchi: 0.02 * Math.sin(t * 0.1 + i), sy: 1 + 0.01 * Math.sin(t * 0.16), az: -1, tc: 0, piega: 0, and: 0 };
          if (S.att >= CARICA) { var mo = N.tempi[tutti[n].id][0], f0 = mo.attive[0][0] + 1; p.az = 0; p.tc = Math.floor(Math.min(f0, f0 * carica * 1.5)); p.x = d * 120 * (carica * carica) - (carica < 0.35 ? d * 40 : 0); p.busto = d * 0.07 * carica; }
          var fi = dipingi(i, p, "#ffffff", false, Math.min(1.5, z * 1.7)), kv = schede[n].k * 1.72;
          if (fi) { var fx = (i ? 1476 : 444) + d * t * 0.7 + x * 1.12, fy = 1255; incolla(c, fi.a, fx, fy, kv, p, 1); }
          c.restore();
        }
        for (i = 0; i < 2; i++) {                               // nomi su una fascia scura, davanti a tutti e due
          d = i ? -1 : 1; n = S.c[i]; x = -d * (1500 + ex) * (1 - esce((t - 5) / 9)) - d * (1300 + ex) * via;
          var fa = 720, xf = i ? W - fa : -ex - 40, lf = i ? fa + ex + 60 : fa + ex;
          c.beginPath(); c.moveTo(xf + x + (i ? 34 : 0), 896); c.lineTo(xf + x + lf + 34, 896); c.lineTo(xf + x + lf - 34, H + ey + 30); c.lineTo(xf + x - (i ? 34 : 0), H + ey + 30); c.closePath(); c.fillStyle = "rgba(11,7,24,.9)"; c.fill();
          c.fillStyle = COLORI[i]; c.fillRect(xf + x + (i ? 34 : 0), 890, lf + (i ? 0 : 34), 8);
          var ns = lim((t - 12 - i * 5) / 7);
          metti(c, scritta(tutti[n].nome.toUpperCase(), 118, "#ffffff", i ? 690 : 610), (i ? W - 50 : 50) + x, 966, i ? "right" : "left", 1 + 1.4 * Math.pow(1 - ns, 2), ns * 2);
          testo(c, String((o.nomi && o.nomi[i]) || ""), (i ? W - 60 : 60) + x, 1044, 46, COLORI[i], i ? "right" : "left", 500, lim((t - 20) / 6));
        }
        if (t >= 6) {                                           // VS: cade dall'alto della scala e fa tremare tutto
          var r = lim((t - 6) / 5), kk = 1 + 3.4 * Math.pow(1 - r, 2) + 0.03 * Math.sin(t * 0.3) + (urto > 0 ? urto * 0.32 : 0), al = r * (urto > 0 ? 1 - urto / 8 : 1);
          if (t >= 11 && t < 30 && caldo > 0) stella(c, W / 2, 700, 250 + 26 * (t - 11), 5, "#fff4d8", 0.8 * (1 - (t - 11) / 19));
          metti(c, scritta("VS", 350, ORO), W / 2, 700, "center", kk, al, -0.06);
          if (t >= 11 && t < 15 && !urto) unaVolta("vs");
          if (t >= 11) unaVolta("vs");
        }
        if (caldo > 0 && t > 11) {                              // scintille lungo il taglio
          c.fillStyle = "#fff";
          for (j = 0; j < 14; j++) { var e = ((t * (0.6 + caso(j)) + j * 9) % 34) / 34, sy = H * caso(j * 3), sx = diagonale(sy) + (caso(j * 5) - 0.5) * 420 * e; c.globalAlpha = (1 - e) * (1 - via); c.fillRect(sx, sy + 60 * e, 26 * (1 - e) + 3, 7); }
          c.globalAlpha = 1;
        }
        c.restore();
      }
      if (t >= 9 && t < 17) velo(c, 0.8 * (1 - (t - 9) / 8));
      if (urto >= 0) { unaVolta("scontro"); velo(c, 1 - urto / 11); }
    }
    function velo(c, a) { if (a <= 0) return; c.save(); c.globalAlpha = lim(a); c.fillStyle = "#fff"; c.fillRect(-ex, -ey, W + 2 * ex, H + 2 * ey); c.restore(); }

    // ------------------------------------------------------------------ il fotogramma
    function misura(cv) {
      var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
      if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
      var k = Math.min(cv.width / W, cv.height / H);
      if (k === z && misura.w === cv.width && misura.h === cv.height) return;
      misura.w = cv.width; misura.h = cv.height; z = k;
      OX = (cv.width - W * z) / 2; OY = (cv.height - H * z) / 2; ex = OX / z; ey = OY / z;
      scritte = {}; quante = 0; tavola = null; quinte = [null, null]; foglio = {}; carte = [null, null]; meta = [null, null]; campo = null; sala = null; P = [null, null]; veli = [null, null];
    }
    function vicine() {                                         // da fermi si preparano le nutrie accanto al cursore: il primo spostamento non singhiozza
      var i = o.cpu ? (S.ok[0] ? 1 : 0) : io, t = T - V.da[i];
      if (S.fase || S.ok[i] || t < 16 || t > 40 || t % 6 || !N.caricato || V.vicina === T) return;
      V.vicina = T;
      var n = S.c[i] - BASE, r = (n / COL) | 0, k = n % COL, q = [r * COL + (k + 1) % COL, r * COL + (k + COL - 1) % COL, ((r + 1) % righeG) * COL + k, ((r + righeG - 1) % righeG) * COL + k][((t - 16) / 6) | 0];
      if (n < 0 || n >= QP || q === undefined || q >= QP || pronte[q + BASE]) return;
      q += BASE;
      pronte[q] = 1; grande(luoghi[q]);
      try { var s = comodo([tutti[q].id, tutti[(q + 1) % quanti].id], 9); if (!prepara.c) prepara.c = tela(48, 48).getContext("2d"); prepara.c.setTransform(0.025, 0, 0, 0.025, 0, 0); N.figura(prepara.c, s, s.giocatori[0], 0); } catch (e) { /* pazienza */ }
    }
    var pronte = {}, orme = [], ultima = 0, tolti = 0;
    // Se il computer non tiene il passo si toglie un gradino di effetti alla volta (nome gigante, raggi, bordi): conta solo per chi guarda.
    function freno() {
      var ora = performance.now(), d = ora - ultima; ultima = ora;
      if (o.prova || d <= 0 || d > 200 || tolti >= 3) return tolti;
      orme.push(d);
      if (orme.length >= 50) { orme.sort(function (a, b) { return a - b; }); if (orme[25] > 21) tolti++; orme = []; }
      return tolti;
    }
    function disegna(cv) {
      misura(cv); T = S.tick; apriPagina(pagVista()); guarda();
      caldo = Math.max(0, (N.regia ? N.regia.dettaglio : 3) - freno());
      var c = cv.getContext("2d"), f = S.fase, t = T - V.faseDa;
      c.setTransform(z, 0, 0, z, OX, OY); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.imageSmoothingEnabled = true;
      c.save();
      if (f === 0 || f === 3) {
        meta = [null, null]; campo = null; sala = null; scaldati = 0;
        sfondo(c); lato(c, 0); lato(c, 1);
        if (f === 0) {
          var altro = o.cpu && S.ok[0] && !o.fisso2;
          if (V.altro !== altro) { V.altro = altro; V.titoloDa = T; }
          testata(c, altro ? "SCEGLI L’AVVERSARIO" : TITOLI[PAG[pagina].k], tocco ? "Tocca un personaggio, toccalo di nuovo per confermare" : "CLICCA un personaggio, di nuovo per confermare   •   oppure FRECCE e INVIO   •   " + diTasto("spec1") + " a caso   •   " + diTasto("parata") + " indietro");
          if (o.tempo) orologio(c);
          griglia(c, 0);
        } else {
          if (V.daFase === 0 && t < 10) griglia(c, (t + 1) / 10);
          testata(c, "LIVELLO DELLA CPU", tocco ? "Tocca il livello, toccalo di nuovo per confermare" : "CLICCA il livello, di nuovo per confermare   •   oppure FRECCE e INVIO   •   " + diTasto("parata") + " indietro");
          livelli(c);
        }
        sopra(c, 0); sopra(c, 1);
        carta(c, 0, 0); carta(c, 1, 0);
        vicine();
      } else if (f === 4) scegliArena(c);
      else if (o.scena || S.att >= VS0) versus(c);
      else arenaScelta(c);
      if ((f === 1 && V.daFase !== 4 || f === 4) && t < 8) velo(c, 0.75 * (1 - t / 8));
      c.restore();
    }

    return {
      passo: passo, disegna: disegna, finita: finita,
      stato: function () { return JSON.parse(JSON.stringify(S)); },
      carica: function (x) { S = JSON.parse(JSON.stringify(x)); if (S.fase === 1 || S.fase === 2 || S.fase === 4) elenca(); },
      suoni: function () { return []; },
      libera: function () { vive.forEach(function (x) { x.width = x.height = 1; }); vive = []; ritratti = []; viste = {}; grandi = {}; }      // dopo non si usa piu'
    };
  }

  window.HyperScelta = {
    crea: crea, griglia: GRIGLIA,
    cella: function (x, y) {                                  // numero della casella sotto il punto, -1 se fuori
      var G = ORA.G, k = Math.floor((x - G.x) / G.px), r = Math.floor((y - G.y) / G.py), n = r * ORA.COL + k;
      if (ORA.due && Math.hypot(x - (G.x - 44), y - FY - 20) < 66) return INDIETRO - 1;      // le frecce che girano pagina
      if (ORA.due && Math.hypot(x - (G.x + ORA.COL * G.px + 34), y - FY - 20) < 66) return FRECCIA - 1;
      return k < 0 || k >= ORA.COL || r < 0 || n >= ORA.quanti ? -1 : n + ORA.base;
    },
    livello: function (x, y) {                                // 1, 2, 3 oppure 0
      var l = Math.floor((y - LIVRIGA.y) / LIVRIGA.passo) + 1;
      return x < LIVRIGA.x || x > LIVRIGA.x1 || l < 1 || l > 3 ? 0 : l;
    },
    // quante arene si vedono nella griglia
    quante: function (N) { if (QUANTE) return QUANTE; var p = N.arenePremio || {}; return N.scene.filter(function (a) { return !p[a.id]; }).length; },
    arena: function (x, y, quante) {                    // casella + 1 (1 = dado), -1 e -2 le frecce, -3 la vetrina, 0 niente
      var n = quante + 1, k = Math.floor((x - TAVOLA.x) / TAVOLA.px), r = Math.floor((y - TAVOLA.y) / passoY(n)), v = r * TAVOLA.col + k;
      if (k >= 0 && k < TAVOLA.col && r >= 0 && v < n) return v + 1;
      if (Math.abs(y - TAVOLA.fy) < 170) { if (x < 590) return -1; if (x > 1330) return -2; return -3; }
      return 0;
    }
  };
})();
