/* Nutria Fight Club - Scuola di rissa: allenamento guidato (file di Hyper+, non del gioco).
 * Sedici lezioni brevi: chi parte da zero in tre minuti sa fare tutto. Qui ci sono le lezioni, il manichino e il cartello;
 * chi fa avanzare l'incontro e' hyper-host.html. L'incontro va creato con modo "allenamento" e cpu null.
 *
 *   var scuola = HyperScuola.crea({ nfc: NFC, tocco: false, io: 0, nome: "Giulio" });
 *   ogni passo:  lotta.passo(miei, suoi); var s = lotta.stato(); suoi = scuola.passo(s, miei);
 *                if (scuola.prepara) { scuola.preparaStato(s); lotta.carica(s); }
 *   ogni quadro: scuola.disegna(ctx, stato, t)      // ctx gia' in coordinate 1920x1080, t in sessantesimi
 *   scuola.finito, .esito, .lezione, .lezioni, .salta(), .indietro(), .vai(n), .tocca(x, y)
 *
 * Tutto si capisce dallo stato del motore. Solo da soli: in rete non si usa. JavaScript ES2017 (Safari di macOS Mojave).
 */
(function () {
  "use strict";
  var W = 1920, H = 1080, ORO = "#ffce42", CREMA = "#fff4d8", ACQUA = "#6affef", NERO = "#120a18", VERDE = "#5dea7a";
  var PESANTE = "NFC,'Arial Black',Impact,Arial,sans-serif", LEGGERO = "'Helvetica Neue',Helvetica,Arial,sans-serif";
  var CARTA = { x: 420, y: 186, w: 1080, h: 118 }, SOTTO = { x: 604, y: 934, w: 712, h: 134 };
  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function esce(u) { u = lim(u, 0, 1); return 1 - Math.pow(1 - u, 3); }
  function molla(u) { u = lim(u, 0, 1); return 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); }

  // nomi dei comandi: tastiera del Mac oppure pulsanti sul telefono
  var TASTI = { P: "pugno", K: "calcio", G: "parata", S1: "spec1", S2: "spec2", SU: "super", PR: "presa" };   // i nomi veri li sa hyper-tasti.js
  function deiTasti(s) { return window.HyperTasti ? window.HyperTasti.testo(s) : s; }
  var DITA = { P: "PUGNO", K: "CALCIO", G: "PARATA", PR: "PRESA", S1: "SPEC. 1", S2: "SPEC. 2", SU: "SUPER" };

  /* Ogni lezione: titolo, riga (tastiera, telefono), voci [comandi, testo, quante volte], brava (complimento).
   * barra: speciale da avere all'inizio. ritmo: il manichino attacca a tempo. */
  var LEZIONI = [
    { id: "passi", titolo: "PRIMI PASSI", riga: ["Cammina avanti e indietro, poi abbassati.", "Usa la croce: avanti, indietro, poi giù."],
      voci: [[["av"], "AVANTI", 1], [["in"], "INDIETRO", 1], [["giu"], "GIÙ", 1]], brava: "Le gambe funzionano. Buon segno!" },
    { id: "salto", titolo: "IL SALTO", riga: ["Salta sul posto, poi salta tenendo premuto avanti.", "Croce in su per saltare, in diagonale per avanzare."],
      voci: [[["su"], "SALTA", 2], [["su", "+", "av"], "SALTA AVANTI", 1]], brava: "Che molla! Sembravi più pesante." },
    { id: "pugno", titolo: "IL PUGNO", riga: ["Vai vicino e colpisci con {P}: è il colpo più veloce.", "Vai vicino e tocca PUGNO: è il colpo più veloce."],
      voci: [[["P"], "PUGNI A SEGNO", 3]], brava: "Bel gancio! L’hanno sentito fin sul Sile." },
    { id: "calcio", titolo: "IL CALCIO", riga: ["{K} tira un calcio: più lento, ma lungo e pesante.", "CALCIO è più lento, ma lungo e pesante."],
      voci: [[["K"], "CALCI A SEGNO", 3]], brava: "Pedata da manuale!" },
    { id: "altobasso", titolo: "SOPRA E SOTTO", riga: ["Colpisci da abbassato, poi mentre sei in volo.", "Colpisci tenendo giù, poi mentre sei in volo."],
      voci: [[["giu", "+", "K"], "COLPO BASSO", 2], [["su", ">", "K"], "COLPO IN VOLO", 2]], brava: "Sopra e sotto: non sa più dove guardare." },
    { id: "parata", titolo: "LA PARATA", ritmo: 1, riga: ["Tieni premuto {G}. Se tira basso, tieni anche {GIU}.", "Tieni premuto PARATA. Se tira basso, tieni anche giù."],
      voci: [[["G"], "PARA IN PIEDI", 2], [["giu", "+", "G"], "PARA IN BASSO", 2]], brava: "Nemmeno un graffio. Che pellaccia!" },
    { id: "scatto", titolo: "SCATTO E SCHIVATA", riga: ["Premi due volte di fila la direzione, in fretta.", "Batti due volte di fila la croce, in fretta."],
      voci: [[["av", "av"], "SCATTO", 2], [["in", "in"], "SCHIVATA", 2]], brava: "Più svelto di chi scappa dal conto." },
    { id: "presa", titolo: "LA PRESA", ritmo: 1, riga: ["Vicino a lui, premi {PR}. Quando afferra lui, rifallo!", "Da vicino, tocca PRESA. Quando afferra lui, rifallo!"],
      voci: [[["PR"], "LANCIALO", 2], [["PR"], "LIBERATI", 1]], brava: "Volato via come un tappeto da sbattere." },
    { id: "barra", titolo: "CARICA LA SPECIALE", barra: 0, riga: ["Sette colpi a segno riempiono la barra qui sotto.", "Sette colpi a segno riempiono la barra qui sotto."],
      voci: [[["P", "K"], "COLPI A SEGNO", 7]], brava: "Barra piena: adesso viene il bello." },
    { id: "speciale1", titolo: "SPECIALE 1", barra: 100, mossa: 2, riga: ["Barra piena? Premi {S1}. Ti ricarico io.", "Barra piena? Tocca SPEC. 1. Ti ricarico io."],
      voci: [[["S1"], "", 2]], brava: "Speciale da applausi!" },
    { id: "speciale2", titolo: "SPECIALE 2", barra: 100, mossa: 3, riga: ["Premi {S2}, oppure {GIU} e {S1} insieme.", "Tocca SPEC. 2: è un’altra mossa, stessa barra."],
      voci: [[["S2"], "", 2]], brava: "E con questa ne hai due in tasca." },
    { id: "super", titolo: "LA SUPER", barra: 100, mossa: 4, riga: ["Premi {SU}, oppure {S1} e {P} insieme. Mettiti comodo.", "Tocca SUPER e mettiti comodo."],
      voci: [[["SU"], "", 1]], brava: "Tremano i vetri di mezza Treviso!" },
    { id: "combo", titolo: "LA COMBO", riga: ["Appena il pugno arriva, premi {K}: non può più parare.", "Appena il pugno arriva, tocca CALCIO: non può più parare."],
      voci: [[["P", ">", "K"], "PUGNO E CALCIO", 3]], brava: "Pugno e calcio: servizio completo." },
    { id: "perfetta", titolo: "PARATA PERFETTA", ritmo: 1, riga: ["Premi e tieni {G} quando il cerchio si chiude.", "Tieni PARATA proprio quando il cerchio si chiude."],
      voci: [[["G"], "AL MOMENTO GIUSTO", 2]], brava: "Che occhio! E lui resta lì imbambolato." },
    { id: "contro", titolo: "COLPO D’INCONTRO", ritmo: 1, riga: ["Lui carica il calcio: anticipalo col pugno.", "Lui carica il calcio: anticipalo col pugno."],
      voci: [[["P"], "ANTICIPALO", 2]], brava: "Colpito prima di colpire. Da maestri!" },
    { id: "libera", titolo: "RISSA LIBERA", barra: 0, riga: ["Adesso si difende. Fagli vedere cosa hai imparato!", "Adesso si difende. Fagli vedere cosa hai imparato!"],
      voci: [[["P", "K"], "COLPI", 12], [["G"], "PARATE", 2], [["S1", "S2"], "SPECIALE", 1]], brava: "Promozione meritata!" }
  ];

  function crea(op) {
    var N = op.nfc, io = op.io ? 1 : 0, lui = 1 - io, tocco = !!op.tocco, MAESTRA = op.maestra || "nfc21";
    var tono = window.HyperIntro ? window.HyperIntro.tono : function () {};
    var L, n = -1, fase = "", eta = 0, conti = [], parte = [], scatti = [], fatte = LEZIONI.map(function () { return 0; });   // 1 fatta, 2 saltata
    var prima = null, prepara = true, ricarica = false, finito = false, esito = null, tick = 0;
    var consiglio = "", consiglioT = 0, avuti = {};
    var conta = { colpi: 0, parate: 0, perfette: 0, contro: 0, prese: 0, combo: 0, passi: 0 };

    // ------------------------------------------------------------------ andamento
    function apri(k) {
      n = lim(k, 0, LEZIONI.length - 1);
      L = LEZIONI[n]; fase = "prova"; eta = 0; prepara = true; ricarica = false;
      conti = L.voci.map(function () { return 0; }); parte = conti.slice(); scatti = L.voci.map(function () { return -99; });
      consiglio = ""; consiglioT = 0; avuti = {};
      F = { fase: "vieni", t: 0, resta: -1 }; volo = null; mossa = null; pugnoT = -99; vuoti = 0; giro = 0; lontano = 0; calma = 0;
    }
    function avanti() { if (n + 1 < LEZIONI.length) { apri(n + 1); tono(587, 0.08, "square", 0.04); } else chiudi(); }
    function chiudi() {
      if (finito) return;
      finito = true; fase = "fine"; eta = 0;
      var saltate = LEZIONI.filter(function (l, i) { return fatte[i] !== 1; }).map(function (l) { return l.id; });
      esito = Object.assign({ completate: LEZIONI.length - saltate.length, saltate: saltate, lezioni: LEZIONI.length, tempo: Math.round(conta.passi / 60),
        voto: saltate.length ? saltate.length > 5 ? 1 : 2 : 3 }, conta);
      [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]].forEach(function (x) { tono(x[0], 0.18, "square", 0.05, x[1]); });
    }
    function segna(i, quanto) {
      if (fase !== "prova" || conti[i] >= L.voci[i][2]) return;
      conti[i] = Math.min(L.voci[i][2], quanto === undefined ? conti[i] + 1 : quanto); scatti[i] = tick;
      vuoti = 0; if (consiglioT < 200) consiglioT = 0;
      if (conti.every(function (q, j) { return q >= L.voci[j][2]; })) {
        fase = "brava"; eta = 0; fatte[n] = 1; calma = 0;
        tono(784, 0.09, "square", 0.05); tono(1175, 0.2, "square", 0.05, 0.09);
      } else tono(conti[i] >= L.voci[i][2] ? 988 : 740, 0.09, "square", 0.045);
    }
    function dillo(testo, durata) { if (consiglio !== testo || !consiglioT) avuti[testo] = (avuti[testo] || 0) + 1; consiglio = testo; consiglioT = durata || 130; }

    // ------------------------------------------------------------------ manichino
    function piu(s) { return N.dio && N.dio.scarto ? N.dio.scarto(s) : 0; }      // chi e' largo sta piu' lontano per forza
    // F: "vieni" si avvicina, "conto" alla rovescia, "colpo" sta tirando, "pausa". resta = passi che mancano all'impatto
    var F, volo, mossa, pugnoT, vuoti, giro, lontano, calma, camminaT = -99, camminava = 0, ultimoC = 0;
    function cammina(verso) {                                  // mai due tocchi vicini: diventerebbe uno scatto
      var b = verso > 0 ? 2 : 1;
      if (camminava !== b && tick - camminaT < 16) return 0;
      if (camminava !== b) camminaT = tick;
      return b;
    }
    function tranquillo(g) { return g.azione < 0 && !g.stordito && !g.y && !g.vy && !g.tenta && !g.inv && !g.atterra; }
    function vicino(s, max) {
      var a = s.giocatori[io], b = s.giocatori[lui], d = Math.abs(a.x - b.x);
      return d > max ? cammina(a.x - b.x) : 0;
    }
    var ATTACCHI = {
      calcio: { bit: 32, vieni: 320, tiene: 345, a: function (g) { return N.tempi[g.id][1].attive[0][0]; } },
      basso: { bit: 40, vieni: 320, tiene: 345, a: function (g) { return N.tempi[g.id][1].attive[0][0]; } },
      presa: { bit: 48, vieni: 240, tiene: 252, a: function () { return 14; } }
    };
    function ritmo(s, tipo, max) {
      var A = ATTACCHI[tipo], b = s.giocatori[lui], a = s.giocatori[io], q = !s.lancio && tranquillo(b);
      if (F.resta > 0 && !s.gelo) F.resta--;
      if (F.fase === "conto" && !q) { F = { fase: "pausa", t: 34, resta: -1 }; }
      if (F.fase === "vieni") {
        if (!q || a.stordito || a.y || s.gelo) return 0;
        var p = vicino(s, (max || A.vieni) + piu(s));
        if (p || Math.abs(a.x - b.x) > ((max || A.vieni) + piu(s))) return p;
        F = { fase: "conto", t: 78, tipo: tipo, resta: 79 + A.a(b), tocchi: 0 };
        return 0;
      }
      if (F.fase === "conto") {
        if (--F.t > 0) return F.t > 12 ? vicino(s, (max || A.tiene) + piu(s)) : 0;
        if (Math.abs(a.x - b.x) > (max || A.tiene) + piu(s) + 30 || a.y > 60 && tipo === "presa") { F = { fase: "vieni", t: 0, resta: -1 }; return 0; }
        F.fase = "colpo"; F.t = 0;
        return A.bit;
      }
      if (F.fase === "colpo") {
        if (++F.t > 6 && q && !s.gelo) F = { fase: "pausa", t: 22, resta: -1 };
        return tipo === "basso" && F.t < 14 ? 8 : 0;
      }
      if (!s.gelo && --F.t <= 0) F = { fase: "vieni", t: 0, resta: -1 };
      return 0;
    }
    // sta fermo; se il giocatore resta lontano a lungo, o le speciali non arrivano, si mette lui alla distanza giusta
    function fermo(s, serve) {
      var d = Math.abs(s.giocatori[0].x - s.giocatori[1].x);
      lontano = d > 480 ? lontano + 1 : 0;
      if (serve && d > serve + piu(s)) { return tranquillo(s.giocatori[lui]) ? vicino(s, serve + piu(s)) : 0; }
      if (lontano > 210 && tranquillo(s.giocatori[lui])) return vicino(s, 430 + piu(s));
      return 0;
    }
    var mente = { attesa: 40, tieni: 0 }, semeMio = (op.seme || 4177) >>> 0;
    function rissa(s) {                                        // la CPU facile del gioco, con memoria sua
      var x = Object.assign({}, s, { ia: mente, seme: semeMio, difficolta: 1 });
      if (s.gelo) return s.giocatori[lui].ultimo;
      var b = N.decidi(x, lui); semeMio = x.seme; mente = x.ia;
      return b;
    }

    // ------------------------------------------------------------------ che cosa e' successo in questo passo
    function fatti(s, c) {
      var a = s.giocatori[io], b = s.giocatori[lui], pa = prima.giocatori[io], pb = prima.giocatori[lui], gelato = prima.gelo > 0 && !prima.lancio, e = {};
      var nuovi = gelato ? [] : s.effetti.filter(function (q) { return q.eta === 0; });
      // si contano solo le mosse partite dentro la lezione
      if (a.azione >= 0 && (pa.azione !== a.azione || a.t < pa.t)) { mossa = { k: a.azione, nata: tick, eta: eta, a: false }; e.parte = a.azione; }
      if (mossa && !mossa.a && pa.azione >= 0 && a.azione < 0 && !a.stordito && mossa.k < 2) e.vuoto = mossa.k;
      if (!gelato && !prima.lancio && b.colpito === 11) {
        var k = a.azione >= 0 ? a.azione : pa.azione, normale = k >= 0 && k < 2 && pa.finestra === -1 && (a.finestra === 0 || a.azione < 0);
        if (normale || mossa && mossa.k > 1) {
          e.colpo = { k: normale ? k : mossa.k, posa: a.azione >= 0 ? a.pose : pa.pose, primo: !!mossa && !mossa.a, valido: !!mossa && mossa.eta > 0, inCombo: pb.stordito > 0 };
          if (mossa) mossa.a = true;
        }
      }
      if (!gelato && !prima.lancio && a.colpito === 11) e.preso = true;
      nuovi.forEach(function (q) {
        if (q.tipo === "perfetta" && q.verso === pb.verso && s.tick - a.scudo <= 8) e.perfetta = true;
        if (q.tipo === "contro" && q.verso === pa.verso && e.colpo) e.contro = true;
      });
      if (!gelato && !prima.lancio && a.difesa === 9) e.parata = { bassa: pb.pose === 1 && b.azione === 1, tasto: !!(c & 128) };
      if (prima.lancio && !s.lancio) { if (b.colpito === 11 && prima.lancio.i === io) e.lancio = true; else if (a.colpito === 11 && prima.lancio.i === lui) e.lanciato = true; }
      if (!gelato && !s.lancio && [a, b].every(function (g) { return g.stordito === 10 && g.inv === 15; }) && (prima.lancio || pa.tenta || pb.tenta)) e.libero = true;
      if (pa.tenta && !a.tenta && !s.lancio && a.stordito === 19) e.presaVuota = Math.abs(a.x - b.x);
      if (a.scatto > pa.scatto) e.scatto = a.scattoD === a.verso ? 1 : -1;
      if (a.y > 0 && !pa.y && !a.stordito && a.vy > 0) volo = { av: pa.verso > 0 ? 2 : 1, n: 0, eta: eta };
      if (volo && a.y > 0 && c & volo.av) volo.n++;
      if (!a.y && pa.y > 0 && volo) { e.salto = volo.eta > 0 ? { avanti: volo.n > 9 } : null; volo = null; }
      return e;
    }

    // ------------------------------------------------------------------ le regole di ogni lezione
    var SPECIALI = { 2: [2, "S1"], 3: [3, "S2"], 4: [4, "SU"] };
    function nomeTasto(k) { return tocco ? DITA[k] : window.HyperTasti ? window.HyperTasti.nome(TASTI[k]) : TASTI[k]; }
    function verifica(s, c, e) {
      var a = s.giocatori[io], d = Math.abs(a.x - s.giocatori[lui].x), ok = e.colpo && e.colpo.valido && e.colpo.primo;
      if (e.vuoto !== undefined && ++vuoti >= 2 && d > 330 && n > 1) dillo("Troppo lontano: fatti sotto!");
      switch (L.id) {
        case "passi": {
          var passo = a.vx * a.verso, terra = !a.y && !a.stordito && a.azione < 0;
          [terra && passo > 0, terra && passo < 0, terra && a.piega === 6 && c & 8].forEach(function (si, i) {
            if (!si || conti[i]) return;
            parte[i] += 1 / (i === 2 ? 14 : 34); if (parte[i] >= 1) segna(i);
          });
          break; }
        case "salto": if (e.salto) { segna(0); if (e.salto.avanti) segna(1); else if (conti[0] >= 2) dillo("Tieni premuto avanti mentre salti."); } break;
        case "pugno": if (ok && e.colpo.k === 0) segna(0); else if (ok && e.colpo.k === 1) dillo("Quello era un calcio: qui serve " + nomeTasto("P") + "."); break;
        case "calcio": if (ok && e.colpo.k === 1) segna(0); else if (ok && e.colpo.k === 0) dillo("Quello era un pugno: qui serve " + nomeTasto("K") + "."); break;
        case "altobasso":
          if (ok && e.colpo.k < 2) {
            if (e.colpo.posa === 1) segna(0); else if (e.colpo.posa === 2) segna(1);
            else dillo(conti[0] < 2 ? "Prima abbassati, poi colpisci." : "Prima salta, poi colpisci in aria.");
          }
          break;
        case "parata":
          if (e.parata) {
            if (!e.parata.tasto) dillo("Così arretri e basta: tieni " + (tocco ? "PARATA." : deiTasti("{G}.")));
            else if (e.parata.bassa) segna(1); else segna(0);
          } else if (e.perfetta) segna(conti[0] < 2 ? 0 : 1);
          else if (e.preso) dillo(conti[0] >= 2 ? "Quello era basso: tieni giù mentre pari!" : "Ahia! Tieni premuto prima che arrivi.");
          break;
        case "scatto":
          if (e.scatto) segna(e.scatto > 0 ? 0 : 1);
          break;
        case "presa":
          if (e.lancio) segna(0);
          else if (e.presaVuota > 270) dillo("Più vicino: quasi muso contro muso.");
          if (e.libero && conti[0] >= 2) segna(1);
          else if (e.lanciato) dillo(tocco ? "Appena ti afferra, tocca PRESA!" : deiTasti("Appena ti afferra, premi {PR}!"));
          break;
        case "barra": {
          var tacche = Math.round(a.super * 7 / 100);
          if (e.parte > 1 && tacche < conti[0]) { conti[0] = tacche; dillo("L’hai già usata! Riempila di nuovo."); }
          if (tacche > conti[0]) segna(0, tacche);
          break; }
        case "speciale1": case "speciale2": case "super":
          if (ok && e.colpo.k === L.mossa) segna(0);
          else if (e.parte > 1 && e.parte !== L.mossa) dillo("Bella, ma non era questa: serve " + nomeTasto(SPECIALI[L.mossa][1]) + ".");
          // barra vuota: si ricarica quando la mossa e' finita davvero; se ha mancato, il manichino si fa sotto
          if (a.super < 100 && a.azione < 0 && !s.gelo && !s.proiettili.some(function (p) { return p.da === io; }) && (!mossa || tick - mossa.nata > 45)) {
            ricarica = prepara = true;
            if (mossa && mossa.k === L.mossa && !mossa.a) { giro++; dillo("Mancato! Riprova: si avvicina lui."); }
          }
          break;
        case "combo":
          if (e.colpo && e.colpo.valido) {
            if (e.colpo.k === 0) pugnoT = tick;
            else if (e.colpo.k === 1 && e.colpo.inCombo && tick - pugnoT < 45) { segna(0); pugnoT = -99; }
            else if (e.colpo.k === 1) dillo("Prima il pugno, e subito dopo il calcio.");
          }
          if (pugnoT > 0 && tick - pugnoT === 46) { pugnoT = -99; dillo("Troppo lento: " + nomeTasto("K") + " appena il pugno tocca."); }
          break;
        case "perfetta":
          if (c & 128 && !(ultimoC & 128) && F.resta >= 0) F.tocchi++;
          if (e.perfetta && F.tocchi < 2) segna(0);
          else if (e.perfetta) dillo("Fortuna! Una volta sola, senza martellare.");
          else if (e.parata) dillo(e.parata.tasto ? "Troppo presto: aspetta che il cerchio si chiuda." : "Non arretrare: usa la parata.");
          else if (e.preso) { var da = s.tick - a.scudo; dillo(da < 0 || da > 60 ? "Troppo tardi! Un attimo prima." : da > 9 ? "Troppo presto: aspetta che il cerchio si chiuda." : "Tempo giusto, ma tieni premuto un attimo di più!"); }
          break;
        case "contro":
          if (e.contro) segna(0);
          else if (e.colpo) dillo("Troppo presto: aspetta che parta il calcio.");
          else if (e.preso) dillo("Troppo tardi! Pugno appena il cerchio si accende.");
          break;
        case "libera":
          if (e.colpo) segna(0);
          if (e.parata || e.perfetta) segna(1);
          if (e.colpo && e.colpo.k > 1 && e.colpo.primo) segna(2);
          break;
      }
      if (L.ritmo && e.colpo && L.id !== "contro" && !(L.id === "presa" && conti[0] < 2) && ++giro % 4 === 3) dillo("Giù le mani: qui tocca a lui attaccare.");
    }
    function risposta(s) {
      if (fase !== "prova" || eta < 24) return 0;
      switch (L.id) {
        case "parata": return ritmo(s, conti[0] < 2 ? "calcio" : "basso");
        case "presa": return conti[0] < 2 ? fermo(s) : ritmo(s, "presa");
        case "perfetta": return ritmo(s, "calcio");
        case "contro": return ritmo(s, "calcio", 300);
        case "libera": return rissa(s);
        case "passi": case "salto": case "scatto": return 0;
        case "speciale1": case "speciale2": case "super": return fermo(s, giro ? 240 : 0);
        default: return fermo(s);
      }
    }

    // ------------------------------------------------------------------ passo
    function passo(s, c) {
      tick++; eta++;
      if (finito) return 0;
      c |= 0;
      conta.passi++;
      var b = 0, e = prima ? fatti(s, c) : {};
      if (e.colpo) { conta.colpi++; conta.combo = Math.max(conta.combo, s.giocatori[io].combo); }
      if (e.parata) conta.parate++;
      if (e.perfetta) conta.perfette++;
      if (e.contro) conta.contro++;
      if (e.lancio) conta.prese++;
      if (consiglioT) consiglioT--;
      if (fase === "prova") { if (eta > 1) verifica(s, c, e); }
      else if (fase === "brava") {
        // si passa alla prossima quando i due sono fermi: mai tagliare una mossa a meta'
        calma = !s.lancio && !s.gelo && !s.proiettili.length && s.giocatori.every(tranquillo) ? calma + 1 : 0;
        if (eta > durataBrava() && calma > 6 || eta > 420) avanti();
      }
      if (!finito) b = risposta(s);
      F.resta = F.fase === "conto" || F.fase === "colpo" ? F.resta : -1;
      camminava = b & 3; ultimoC = c;
      prima = s;
      return b;
    }
    function durataBrava() { return L.mossa ? 165 : 100; }
    // cambi da caricare nel motore: barra della speciale, ferite e impicci della lezione prima
    function preparaStato(s) {
      if (ricarica) s.giocatori[io].super = 100;
      else {
        s.proiettili = []; s.lancio = null; s.gelo = 0;
        s.giocatori.forEach(function (g) {
          g.vita = 1000; g.serie = g.respiro = g.stordito = g.blocco = g.rete = g.tenta = g.scade = g.rialzo = 0; g.coda = -1;
          ["nodo", "slow", "collante", "cotone", "mirino", "te", "placca"].forEach(function (k) { if (g[k]) g[k] = 0; });
        });
        if (L.barra !== undefined) s.giocatori[io].super = L.barra;
        s.giocatori[lui].super = 0;
      }
      prepara = ricarica = false;
      prima = s;
      return s;
    }

    // ------------------------------------------------------------------ disegno
    function scrivi(c, t, x, y, corpo, colore, lato, largo, dritto) {
      c.font = (dritto ? "700 " : "italic 900 ") + corpo + "px " + (dritto ? LEGGERO : PESANTE);
      c.textAlign = lato || "left"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.lineWidth = dritto ? 7 : Math.max(6, corpo * 0.2); c.strokeStyle = NERO;
      c.strokeText(t, x, y, largo || 1700); c.fillStyle = colore; c.fillText(t, x, y, largo || 1700);
    }
    function lamina(c, x, y, w, h, k, col) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w + k, y); c.lineTo(x + w - k, y + h); c.lineTo(x - k, y + h); c.closePath(); c.fillStyle = col; c.fill(); }
    function tondo(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function freccia(c, x, y, r, verso) {                       // 0 destra, 1 giu', 2 sinistra, 3 su
      c.save(); c.translate(x, y); c.rotate(verso * Math.PI / 2);
      c.beginPath(); c.moveTo(r, 0); c.lineTo(-r * 0.62, -r * 0.86); c.lineTo(-r * 0.62, r * 0.86); c.closePath(); c.fill(); c.restore();
    }
    // tasto o pulsante, col centro in x: restituisce la larghezza
    function nomeDi(k, verso) {
      if (k === "av" || k === "in") return { freccia: (k === "av") === verso > 0 ? 0 : 2, t: (k === "av") === verso > 0 ? deiTasti("{DX}") : deiTasti("{SX}") };
      if (k === "su") return { freccia: 3, t: deiTasti("{W}") };
      if (k === "giu") return { freccia: 1, t: deiTasti("{GIU}") };
      return { t: nomeTasto(k) };
    }
    function lungo(c, q) { c.font = "900 " + (tocco ? 30 : 38) + "px Arial,Helvetica,sans-serif"; return q.freccia !== undefined && tocco ? 62 : Math.max(tocco ? 96 : 62, c.measureText(q.t).width + (tocco ? 34 : 32)); }
    function pulsante(c, q, x, y, giu) {
      var w = lungo(c, q), h = 60, s = giu ? 5 : 0;
      if (tocco) {
        tondo(c, x - w / 2, y - h / 2, w, h, 30); c.fillStyle = giu ? "#ffce42" : "#2d2752"; c.fill(); c.lineWidth = 5; c.strokeStyle = CREMA; c.stroke();
        c.fillStyle = giu ? NERO : CREMA;
      } else {
        tondo(c, x - w / 2, y - h / 2 + 7, w, h, 11); c.fillStyle = "#a8925f"; c.fill();
        tondo(c, x - w / 2, y - h / 2 + s, w, h, 11); c.fillStyle = giu ? "#ffe28a" : CREMA; c.fill(); c.lineWidth = 3; c.strokeStyle = NERO; c.stroke();
        c.fillStyle = NERO;
      }
      if (q.freccia !== undefined && tocco) freccia(c, x, y, 17, q.freccia);
      else { c.font = "900 " + (tocco ? 30 : 38) + "px Arial,Helvetica,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(q.t, x, y + s + 2); }
      return w;
    }
    // riga di comandi; "passo" e' il tasto che si abbassa per far vedere il ritmo
    function comandi(c, elenco, x, y, verso, t, vivo) {
      var l = [], tot = 0, i = 0;
      elenco.forEach(function (k) {
        
        l.push(k === "+" || k === ">" ? { s: k } : { k: k });
      });
      l = l.reduce(function (r, q) { if (r.length && !q.s && !r[r.length - 1].s) r.push({ s: " " }); r.push(q); return r; }, []);
      l.forEach(function (q) { if (q.k) { q.q = nomeDi(q.k, verso); q.w = lungo(c, q.q); } else q.w = q.s === " " ? 14 : 40; tot += q.w; });
      var insieme = l.some(function (q) { return q.s === "+"; }), quanti = l.filter(function (q) { return q.k; }).length, f = Math.floor(t / 13) % (insieme ? 5 : quanti * 2 + 3);
      x -= tot / 2;
      l.forEach(function (q) {
        if (q.k) { pulsante(c, q.q, x + q.w / 2, y, vivo && (insieme ? f < 2 : f === i * 2)); i++; }
        else if (q.s === "+") scrivi(c, "+", x + 20, y, 36, CREMA, "center");
        else if (q.s === ">") { c.fillStyle = CREMA; freccia(c, x + 20, y, 11, 0); }
        x += q.w;
      });
      return tot;
    }
    function spunta(c, x, y, r, u) {                            // segno di fatto che si disegna da solo
      c.save(); c.translate(x, y); var k = u < 1 ? molla(u) : 1; c.scale(k, k);
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = "#1c8f43"; c.fill(); c.lineWidth = 5; c.strokeStyle = CREMA; c.stroke();
      var p = lim((u - 0.25) / 0.75, 0, 1), a = [-0.46, 0.04], m = [-0.12, 0.4], z = [0.5, -0.36], q1 = Math.min(1, p / 0.4), q2 = Math.max(0, (p - 0.4) / 0.6);
      c.beginPath(); c.moveTo(a[0] * r, a[1] * r); c.lineTo((a[0] + (m[0] - a[0]) * q1) * r, (a[1] + (m[1] - a[1]) * q1) * r);
      if (q2) c.lineTo((m[0] + (z[0] - m[0]) * q2) * r, (m[1] + (z[1] - m[1]) * q2) * r);
      c.lineWidth = r * 0.26; c.lineCap = c.lineJoin = "round"; c.strokeStyle = "#fff"; if (p > 0) c.stroke();
      c.restore();
    }
    function viso(c, x, y, r, festa) {                          // la maestra: Nonna Bisi, che di sberle se ne intende
      var im = N.immagini && N.immagini[MAESTRA], p = im && im.parti && im.parti[1];
      c.beginPath(); c.arc(x, y, r + 6, 0, 7); c.fillStyle = NERO; c.fill();
      c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = festa ? "#a83215" : "#3a2a66"; c.fill(); c.clip();
      try { if (p) c.drawImage(p, x - r * 1.05, y - r * 1.02, r * 2.2, r * 2.07); } catch (e) { /* senza ritratto */ }
      c.restore();
      c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = 6; c.strokeStyle = ORO; c.stroke();
    }

    // Il fondo dei cartelli (scritte comprese) si prepara una volta e si ricopia: rifarlo a ogni quadro costerebbe troppo.
    var pronti = {};
    function pronto(c, nome, chiave, r, fai) {
      var z = N.regia && N.regia.scena ? N.regia.scena.z : c.getTransform ? c.getTransform().a : 1, m = 30, p = pronti[nome];
      z = lim(z || 1, 0.3, 2); chiave += "|" + z;
      if (!p) { p = pronti[nome] = { cv: document.createElement("canvas"), k: "" }; }
      if (p.k !== chiave) {
        p.k = chiave; p.cv.width = Math.ceil((r.w + 2 * m) * z); p.cv.height = Math.ceil((r.h + 2 * m) * z);
        var d = p.cv.getContext("2d"); d.setTransform(z, 0, 0, z, (m - r.x) * z, (m - r.y) * z); fai(d);
      }
      c.drawImage(p.cv, r.x - m, r.y - m, p.cv.width / z, p.cv.height / z);
    }

    // il cartello lascia il posto a chi salta, alle scritte dei colpi e alle super
    var velo = 1, vistoT = 0;
    function trasparenza(s, t) {
      var v = N.regia && N.regia.vista ? N.regia.vista() : { z: 1, x: 960, y: 540 }, via = 1;
      s.giocatori.forEach(function (g) {
        var y = 540 + (913 - g.y - 470 - v.y) * v.z, x = 960 + (g.x - v.x) * v.z;
        if (g.y > 40 && y < CARTA.y + CARTA.h && x > CARTA.x - 120 && x < CARTA.x + CARTA.w + 120) via = Math.min(via, 0.3);
        if (g.azione > 1 && g.t < 50) via = 0;
      });
      if (s.lancio || mossa && mossa.k > 1 && mossa.a && tick - mossa.nata < 75) via = 0;
      if (s.effetti.some(function (e) { return e.tipo === "perfetta" || e.tipo === "contro"; })) via = Math.min(via, 0.25);
      velo += (via - velo) * (1 - Math.pow(0.8, lim(t - vistoT, 0, 6))); vistoT = t;
      return velo < 0.02 ? 0 : velo;
    }
    function cartello(c, s, t) {
      var u = esce(eta / 16), fatto = fase === "brava", mostra = fatto && eta > (L.mossa ? 60 : 8), a = trasparenza(s, t);
      if (!a) return;
      var R = CARTA, testo = mostra ? L.brava : consiglioT ? consiglio : deiTasti(L.riga[tocco ? 1 : 0]), tipo = mostra ? 2 : consiglioT ? 1 : 0;
      c.save(); c.globalAlpha = a * (fatto ? 1 : u); c.translate(0, fatto ? 0 : -46 * (1 - u));
      if (consiglioT > 118 && tipo === 1) c.translate(Math.sin(consiglioT * 1.7) * 5, 0);
      pronto(c, "alto", [n, testo, tipo, fatte.join("")].join("|"), R, function (d) {
        lamina(d, R.x, R.y, R.w, R.h, 10, "rgba(10,6,22,.94)");
        lamina(d, R.x + 6, R.y + 6, R.w - 12, R.h - 12, 9, tipo === 2 ? "#7a2814" : "#241b45");
        for (var i = 0; i < LEZIONI.length; i++)                  // una tacca per lezione lungo il bordo
          lamina(d, R.x + 140 + i * 58.2, R.y + R.h - 16, 52, 9, 1, fatte[i] === 1 ? VERDE : i === n ? ORO : fatte[i] === 2 ? "#a35a44" : "#4d4378");
        viso(d, R.x + 74, R.y + 50, 47, tipo === 2);
        scrivi(d, (n + 1) + "/" + LEZIONI.length, R.x + 72, R.y + 98, 32, ACQUA, "center", 120);
        scrivi(d, tipo === 2 ? "BEN FATTO!" : L.titolo, R.x + 146, R.y + 32, 42, ORO, "left", 590);
        scrivi(d, testo, R.x + 140, R.y + 74, 37, tipo === 1 ? "#ffb06a" : "#ffffff", "left", 912, true);
        if (tocco) {
          lamina(d, R.x + 760, R.y + 12, 166, 38, 3, "#463b75"); lamina(d, R.x + 938, R.y + 12, 120, 38, 3, "#463b75");
          scrivi(d, "INDIETRO", R.x + 843, R.y + 32, 30, n ? CREMA : "#8a80b4", "center", 140);
          scrivi(d, "SALTA", R.x + 998, R.y + 32, 30, CREMA, "center", 104);
        } else {
          [[op.tastoIndietro || "B", "indietro", 762], [op.tastoSalta || "N", "salta", 930]].forEach(function (v) {
            tondo(d, R.x + v[2], R.y + 15, 34, 34, 6); d.fillStyle = CREMA; d.fill();
            d.font = "900 30px Arial,Helvetica,sans-serif"; d.textAlign = "center"; d.fillStyle = NERO; d.fillText(v[0], R.x + v[2] + 17, R.y + 33);
            scrivi(d, v[1], R.x + v[2] + 42, R.y + 32, 30, "#d9cff5", "left", 116, true);
          });
        }
      });
      c.restore();
      if (mostra) {
        c.save(); c.globalAlpha = a; c.translate(R.x + 116, R.y + 18);
        spunta(c, 0, 0, 27, (eta - (L.mossa ? 60 : 8)) / 18); c.restore();
      }
    }
    function elenco(c, s, t) {                                  // comandi e conti, in basso tra le due barre
      if (s.giocatori.some(function (g) { return g.azione === 4 && g.t < 40; })) return;     // li' passa il nome della super
      var R = SOTTO, u = esce((eta - 4) / 16), g = s.giocatori[io], largo = R.w / L.voci.length, verso = g.verso;
      c.save();
      if (fase === "prova") { c.globalAlpha = u; c.translate(0, 60 * (1 - u)); }
      pronto(c, "basso", [n, conti.join(), io, tocco].join("|"), R, function (d) {
        lamina(d, R.x, R.y, R.w, R.h, 11, "rgba(10,6,22,.92)");
        lamina(d, R.x + 6, R.y + 6, R.w - 12, R.h - 12, 10, "#1d1638");
        L.voci.forEach(function (v, i) {
          var x = R.x + largo * (i + 0.5), pieno = conti[i] >= v[2], q = v[1] || N.dati[g.id].mosse[L.mossa].nome.toUpperCase();
          if (i) lamina(d, R.x + largo * i - 2, R.y + 22, 4, R.h - 44, 6, "#463b75");
          q += v[2] > 1 ? "  " + conti[i] + "/" + v[2] : "";
          scrivi(d, q, x, R.y + 105, 34, pieno ? VERDE : "#ffffff", "center", largo - 34);
        });
      });
      L.voci.forEach(function (v, i) {
        var x = R.x + largo * (i + 0.5), pieno = conti[i] >= v[2], turno = !pieno && conti.slice(0, i).every(function (q, j) { return q >= L.voci[j][2]; });
        var pop = tick - scatti[i], k = 1 + (pop < 14 ? 0.16 * Math.sin(pop / 14 * Math.PI) : 0);
        c.save(); c.translate(x, R.y + 45); c.scale(k, k);
        if (pieno) c.globalAlpha *= 0.45;
        var w = comandi(c, v[0], 0, 0, verso, t, turno && fase === "prova");
        c.restore();
        if (parte[i] > 0 && !pieno) { c.fillStyle = NERO; c.fillRect(x - 74, R.y + 80, 148, 8); c.fillStyle = VERDE; c.fillRect(x - 74, R.y + 80, 148 * Math.min(1, parte[i]), 8); }
        if (pieno) spunta(c, Math.min(x + w / 2 + 6, R.x + largo * (i + 1) - 34), R.y + 40, 27, pop / 18);
      });
      c.restore();
    }
    // Cerchio che si stringe sul manichino: quando tocca quello fermo, e' il momento. Verde = premi adesso.
    var FINESTRE = { parata: [0, 45], presa: [1, 40], perfetta: [1, 9], contro: null };
    function cerchio(c, s) {
      if (fase !== "prova" || !L.ritmo || F.resta < 0 || L.id === "presa" && conti[0] < 2) return;
      var b = s.giocatori[lui], f = FINESTRE[L.id];
      if (!f) { var p = N.tempi[s.giocatori[io].id][0].attive[0][0], q = N.tempi[b.id][1].attive[0][0]; f = [p + 2, p + 1 + q]; }
      var r0 = 78, fin = L.id === "contro" ? f[0] : f[0], resta = F.resta, r = r0 + Math.max(0, resta - (L.id === "parata" ? 4 : fin)) * 4.6, ora = resta >= f[0] && resta <= f[1];
      if (resta > 88) return;
      c.save();
      if (N.regia && N.regia.inquadra) N.regia.inquadra(c);
      c.translate(b.x + b.verso * 20, 913 - b.y - 250);
      var a = lim((88 - resta) / 12, 0, 1);
      c.globalAlpha = a;
      [[r0, ora ? VERDE : CREMA, ora ? 11 : 6], [r, ora ? "#ffffff" : ORO, 7]].forEach(function (x) {
        c.beginPath(); c.arc(0, 0, x[0], 0, 7); c.lineWidth = x[2] + 7; c.strokeStyle = "rgba(18,10,24,.8)"; c.stroke(); c.lineWidth = x[2]; c.strokeStyle = x[1]; c.stroke();
      });
      var basso = F.tipo === "basso", testo = ora ? L.id === "parata" ? basso ? "PARA IN BASSO!" : "PARA!" : "ORA!" : "ASPETTA...";
      scrivi(c, testo, 0, basso ? 6 : -4, ora ? 50 : 34, ora ? VERDE : CREMA, "center", 330);
      c.restore();
    }
    function diploma(c, t) {
      var u = esce(eta0(t) / 20), id = op.personaggio, E = esito, x = 960, voto = ["RIMANDATO A SETTEMBRE", "PROMOSSO", "PROMOSSO CON LODE"][E.voto - 1];
      c.save(); c.globalAlpha = 0.78 * u; c.fillStyle = "#0a0618"; c.fillRect(0, 0, W, H);
      c.globalAlpha = 1; c.translate(960, 560 - 900 * (1 - u)); c.rotate(-0.012); c.translate(-960, -560);
      lamina(c, 330, 150, 1260, 800, 18, NERO); lamina(c, 342, 162, 1236, 776, 17, "#f6e7c1"); lamina(c, 364, 184, 1192, 732, 16, "#a83215"); lamina(c, 371, 191, 1178, 718, 16, "#fff6dd");
      function riga(testo, xx, y, corpo, col, lato, largo, font) { c.font = font || "italic 900 " + corpo + "px " + PESANTE; c.textAlign = lato || "center"; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(testo, xx, y, largo || 1080); }
      riga("SCUOLA DI RISSA DI NONNA BISI", x, 246, 38, "#a83215"); riga("DIPLOMA", x, 344, 128, "#2a1f4a");
      riga(String(op.nome || (id && N.dati[id] ? N.dati[id].nome : "Nutria promettente")).toUpperCase(), x, 456, 58, "#c0421f"); riga(voto, x, 528, 42, "#2a1f4a");
      var m = Math.floor(E.tempo / 60);
      [["Lezioni superate", E.completate + " su " + E.lezioni], ["Tempo", m + ":" + String(100 + E.tempo % 60).slice(1)], ["Colpi a segno", E.colpi], ["Parate", E.parate + E.perfette], ["Parate perfette", E.perfette], ["Combo più lunga", E.combo]].forEach(function (r, i) {
        var xx = i % 2 ? 990 : 440, y = 612 + Math.floor(i / 2) * 66, q = lim((eta0(t) - 26 - i * 6) / 12, 0, 1);
        c.globalAlpha = q; c.fillStyle = "rgba(42,31,74,.1)"; c.fillRect(xx, y - 28, 490, 56);
        riga(r[0], xx + 18, y, 34, "#2a1f4a", "left", 300, "700 34px " + LEGGERO); riga(String(r[1]), xx + 472, y, 40, "#a83215", "right", 170);
      });
      c.globalAlpha = 1;
      var k = lim((eta0(t) - 66) / 10, 0, 1);
      if (k) {                                                   // il timbro arriva per ultimo, di schianto
        c.save(); c.translate(1440, 300); c.rotate(0.2); c.scale(2.2 - 1.2 * esce(k), 2.2 - 1.2 * esce(k)); c.globalAlpha = k;
        viso(c, 0, 0, 84, true); c.restore();
      }
      if (eta0(t) > 80 && Math.floor(t / 26) % 2) riga(op.invito || (tocco ? "TOCCA PER CONTINUARE" : "INVIO PER CONTINUARE"), x, 852, 36, "#2a1f4a");
      c.restore();
    }
    var fineT = null;
    function eta0(t) { if (fineT === null) fineT = t; return t - fineT; }
    function disegna(c, s, t) {
      if (t === undefined) t = tick;
      c.save(); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      if (finito) diploma(c, t);
      else { cerchio(c, s); cartello(c, s, t); elenco(c, s, t); }
      c.restore();
    }
    // tocco sul cartello (coordinate 1920x1080): zone larghe quanto un dito
    function tocca(x, y) {
      if (finito || y < CARTA.y - 24 || y > CARTA.y + CARTA.h - 10) return "";
      if (x > CARTA.x + 932 && x < CARTA.x + CARTA.w + 40) { salta(); return "salta"; }
      if (x > CARTA.x + 750 && x <= CARTA.x + 932) { indietro(); return "indietro"; }
      return "";
    }
    function salta() { if (finito) return; if (fatte[n] !== 1) fatte[n] = 2; avanti(); }
    function indietro() { if (finito) return; if (fatte[n] === 2) fatte[n] = 0; apri(n - 1); }

    apri(op.lezione | 0);
    return {
      get finito() { return finito; },
      get esito() { return esito; },
      get lezione() { return n; },
      get fase() { return fase; },
      get conti() { return conti.slice(); },
      get prepara() { return prepara; },
      get resta() { return F.resta; },
      get consiglio() { return consiglioT ? consiglio : ""; },
      lezioni: LEZIONI.map(function (l) { return { id: l.id, titolo: l.titolo }; }),
      passo: passo, preparaStato: preparaStato, disegna: disegna, salta: salta, indietro: indietro, tocca: tocca,
      vai: function (k) { finito = false; esito = null; fineT = null; apri(k); }
    };
  }
  window.HyperScuola = { crea: crea };
})();
