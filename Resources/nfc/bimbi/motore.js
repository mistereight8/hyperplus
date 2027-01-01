/* Nutria Fight Club • simulazione a 60 Hz. Tutte le quantità di gioco
   sono intere, comprese le durate in tick. Le immagini non sono necessarie. */
(function (N) {
  "use strict";
  const limite = (x, a, b) => Math.max(a, Math.min(b, x));
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const durata = 99 * 60;
  const NET = "01-nane";
  // Le finestre sono [inizio, fine). Più finestre consentono colpi multipli.
  // distanza dal centro avversario, danno per colpo, spinta e stordimento.
  const mosse = {
    "01-nane": [
      { attive: [[5, 10]], fine: 21, r: 307, danno: 65, spinta: 12, stop: 18 },
      { attive: [[9, 16]], fine: 32, r: 369, danno: 104, spinta: 42, stop: 20 },
      { attive: [[17, 18]], fine: 49, lancio: 16, danno: 45, spinta: 0, stop: 62 },
      {
        attive: [
          [12, 19],
          [26, 33]
        ],
        fine: 54,
        r: 480,
        danno: 78,
        spinta: 24,
        stop: 18
      },
      { attive: [[21, 22]], fine: 65, lancio: 23, danno: 306, spinta: 146, stop: 38 }
    ],
    "02-bepi": [
      { attive: [[7, 13]], fine: 25, r: 316, danno: 83, spinta: 16, stop: 20 },
      { attive: [[12, 20]], fine: 39, r: 379, danno: 128, spinta: 57, stop: 23 },
      {
        attive: [
          [10, 14],
          [18, 22],
          [26, 30]
        ],
        fine: 55,
        r: 360,
        danno: 55,
        spinta: 10,
        stop: 14
      },
      { attive: [[14, 39]], fine: 62, r: 273, danno: 162, spinta: 145, stop: 29 },
      { attive: [[24, 25]], fine: 72, lancio: 30, danno: 340, spinta: 110, stop: 44 }
    ]
  };
  N.tempi = mosse;
  function lottatore(op, i) {
    if (!mosse[op.personaggio]) throw new Error("Personaggio non disponibile");
    return {
      id: op.personaggio,
      nome: String(op.nome || "P" + (i + 1)),
      x: i ? 1400 : 520,
      verso: i ? -1 : 1,
      y: 0,
      vy: 0,
      vx: 0,
      passi: 0,
      vita: 1000,
      super: 0,
      azione: -1,
      t: 0,
      finestra: -1,
      preso: false,
      rialzo: 0, latoCaduta: 0, tenta: 0, inverso: false,
      stordito: 0,
      rete: 0,
      difesa: 0,
      basso: false,
      combo: 0,
      catena: 0,
      ultimo: 0,
      coda: -1,
      scade: 0,
      colpito: 0,
      guardia: 0,
      piega: 0,
      andatura: 0,
      atterra: 0,
      passoDir: 1,
      blocco: 0,
      serie: 0,
      respiro: 0,
      inv: 0,
      down: -100,
      link: -100,
      toccoD: 0, toccoT: -100, corsa: 0, scatto: 0, scattoD: 0,
      scudo: -100,
        tocP: -100,                                      // ultimi tocchi di pugno e calcio, per la presa
        tocK: -200,
        vuole: 0, scudoOk: 0,
      pose: 0,
      connesso: null,
      box: [0, 438]
    };
  }
  // due figure uguali in campo: una delle due e' tinta. Di solito la seconda; se una e' Imperatore Falso travestito, lui
  N.doppione = (s, n) => {
    const g = s.giocatori[n], b = s.giocatori[1 - n];
    return !!b && g.id === b.id && (g.finge ? true : b.finge ? false : n === 1);
  };
  // Quanta vita ha ognuno. La barra resta a 1000 per tutti: cambia quanto pesa una botta. 200 = il doppio di una volta; i grossi arrivano a 232, i piccoli a 180.
  // Chi ne ha di piu' della media picchia un po' piu' piano e viceversa, cosi' l'equilibrio fra i personaggi non si sposta. Contro il boss i conti sono i suoi.
  N.scorza = (g) => (N.dati && N.dati[g.id] && N.dati[g.id].scorza) || 200;
  N.botta = (n, a, b, s) => (s.dio || n <= 0 ? n : Math.max(1, Math.floor((n * 100 * (a ? 200 : 1)) / (N.scorza(b) * (a ? N.scorza(a) : 1)))));
  N.cura = (g, n, s) => Math.min(1000, g.vita + (s && s.dio ? n : Math.floor((n * 100) / N.scorza(g))));
  N.crea = function (op) {
    op = op || {};
    // Sfida secca contro Plotterone, o contro i cyborg per chi l'ha gia' battuto. Solo Hyper+ decide lo sblocco.
    const cyborg = { nfc64: ["c91", "Magnificator S"], nfc65: ["c92", "Amplificator"] }[(op.p2 || {}).personaggio];
    if (op.modo === "bonus-plotter")
      op = Object.assign({}, op, {
        cpu: 2,
        scena: op.scena || (cyborg ? cyborg[0] : "c27"),
        p2: cyborg ? { personaggio: op.p2.personaggio, nome: cyborg[1] } : { personaggio: "nfc31", nome: "Plotterone" }
      });
    // il boss finale: tre forme una dietro l'altra, un round solo (dio.js)
    if (op.modo === "dio") op = Object.assign({}, op, { cpu: 2, scena: "c93", p2: { personaggio: "nfc68", nome: "CPU" } });
    const secco = op.modo === "bonus-plotter" || op.modo === "dio";
    const scelte = [op.p1 || { personaggio: NET }, op.p2 || { personaggio: "02-bepi" }].map(copia);
    const allenamento = op.modo === "allenamento";
    if (op.modo && !allenamento && op.modo !== "partita" && !secco)
      throw new Error("Modalità non inclusa nella tappa 1: " + op.modo);
    let s = {
      scelte: scelte.map((p, i) => ({ personaggio: p.personaggio, nome: String(p.nome || "P" + (i + 1)) })),
      seme: op.seme >>> 0,
      partita: op.seme >>> 0,                        // non cambia mai: seme invece avanza a ogni scelta della CPU
      cpu: op.cpu === 1 || op.cpu === 2 ? op.cpu : null,
      difficolta: limite(op.difficolta | 0 || 2, 1, 3),
      modo: op.modo || "partita",
      brolo: op.brolo ? 1 : 0,                       // il Cavaliere del computer, che si trasforma
      scena: op.scena || "01-restera",
      tick: 0,
      tempo: 0,
      round: [],
      punti: [0, 0],
      fase: "",
      attesa: 0,
      gelo: 0,
      scossa: 0,
      giocatori: [],
      proiettili: [],
      effetti: [],
      suoni: [],
      danni: { p1: 0, p2: 0 },
      spareggio: 0,
      sfondato: 0,                                   // 1 = qui non si sfonda (livelli bonus)
      sfondi: 0,                                     // quanti muri sono venuti giu'
      tregua: 0,                                     // fino a questo passo il muro tiene
      risultato: null
    };
    if (
      !/^tv[0-5]$/.test(s.scena) &&
      !/^c([0-9]|[1-8][0-9]|9[0-4])$/.test(s.scena) &&
      s.scena !== "02-notte" &&
      s.scena !== "03-tempesta" &&
      s.scena !== "01-restera" &&
      s.scena !== "00-palestra"
    )
      throw new Error("Scena non disponibile");
    // a round finito Imperatore Falso torna lui
    function smaschera() { s.giocatori.forEach((g, i) => { if (g.finge) { g.id = s.scelte[i].personaggio; g.finge = 0; } }); }
    function nuovoRound() {
      s.giocatori = s.scelte.map(lottatore);
      s.ia = { attesa: 0, tieni: 0 };
      if (s.modo === "dio") { s.dio = N.dio.nuovo(); s.giocatori[1].vita = N.dio.VITA; s.giocatori[1].x = 1480; s.giocatori[0].x = 480; }
      s.effetti = [];
      s.proiettili = [];
      s.lancio = null;
      s.crepa = s.sfonda = s.nonna = null;
      s.tempo = durata;
      if (s.spareggio) {
        // spareggio: poca vita, mezzo minuto e speciale gia' carica per tutti e due
        s.tempo = 30 * 60;
        s.giocatori.forEach((g) => {
          g.vita = 300;
          g.super = 100;
        });
      }
      s.gelo = 0;
      s.scossa = 0;
      s.fase = s.modo === "allenamento" ? "lotta" : "round";
      s.attesa = s.modo === "allenamento" ? 0 : s.dio ? 85 + N.dio.INGRESSO : 85;
      if (s.dio) s.tempo = 200 * 60;
    }
    nuovoRound();
    // chi e' piu' grosso sta piu' lontano: di quanto si allungano distanza minima e portate (0 fra due nutrie normali)
    const scarto = () => (N.dio ? N.dio.scarto(s) : 0), grosso = (g) => (N.dio ? N.dio.largo(s, g) : 0);
    // fulmine del boss: si para, e il danno non dipende dalle mosse
    function parato(g, danno, dir, x) {
      const para = g.difesa > 0 && !g.stordito && !g.y, d = Math.min(g.vita, Math.floor((danno * N.dio.forza(s)) / (para ? 900 : 100)));
      g.vita -= d; s.danni.p2 += d;
      if (para) { g.difesa = 9; s.suoni.push("parata"); }
      else { g.azione = -1; g.t = g.difesa = g.scatto = g.corsa = 0; g.connesso = null; g.preso = g.basso = false; g.stordito = 24; g.colpito = 11; g.vy = g.y ? g.vy : 9; s.suoni.push("colpo"); }
      s.gelo = Math.max(s.gelo, para ? 3 : 7);
      effetto(para ? "blocco" : "colpo", x, 230, dir, 16);
    }
    function effetto(tipo, x, y, verso, vita) {
      s.effetti.push({ tipo, x, y, verso, vita, eta: 0 });
    }
    function animaEffetti() {
      s.effetti = s.effetti.filter((e) => ++e.eta < e.vita);
      if (s.scossa) s.scossa--;
    }
    // I fronti di pressione restano in memoria anche durante la pausa d'impatto.
    // P+K. Le dita non arrivano mai insieme: i due tocchi valgono come uno solo se stanno entro 5 tick, anche se il primo tasto e' gia' stato lasciato.
    function insieme(g, c) {
      const bordo = c & ~g.ultimo;
      if (bordo & 16) g.tocP = s.tick;
      if (bordo & 32) g.tocK = s.tick;
      return !!(bordo & 48) && !(c & 64) && Math.abs(g.tocP - g.tocK) <= 5;
    }
    // Chiesta un attimo troppo presto (sto ancora finendo un colpo o una parata) la presa aspetta 9 tick e parte appena si puo'.
    function chiedePresa(g, c) {
      if (!insieme(g, c) || c & 4 || g.y || g.vy) return false;
      g.vuole = 9;
      return true;
    }
    function preparaPresa(g, c) {
      if (!chiedePresa(g, c) && g.vuole) g.vuole--;
      if (!g.vuole || g.y || g.vy ||
          g.stordito || g.rete || g.nodo || g.inv || g.tenta || g.difesa > 1 ||
          (g.azione >= 0 && (g.azione > 1 || g.t > 5))) return false;
      g.vuole = 0;
      g.azione = -1;
      g.t = g.scade = g.difesa = g.guardia = 0;
      g.ultimo = c;
      g.tenta = 5;
      g.inverso = !!(c & (g.verso > 0 ? 1 : 2));
      return true;
    }
    function libera() {
      s.giocatori.forEach(g => {
        g.tenta = g.scade = g.piega = 0;
        g.stordito = 10;
        g.inv = 15;
        g.x = limite(g.x - g.verso * 83,210,1710);
      });
      s.lancio = null;
      s.suoni.push("parata");
      effetto("blocco",Math.floor((s.giocatori[0].x+s.giocatori[1].x)/2),234,1,14);
    }
    function aggancia() {
      const coppia = s.giocatori;
      for (let i=0;i<2;i++) {
        const a=coppia[i], b=coppia[1-i];
        if (!a.tenta) continue;
        if (a.stordito || !a.vita) { a.tenta=0; continue; }
        if (--a.tenta) continue;
        const ruolo=N.dati[a.id].ruolo;
        if (Math.abs(a.x-b.x) > (ruolo==="presa"?298:275)+scarto() || s.dio || b.y || b.vy ||
            !b.vita || b.inv || b.stordito || b.rete || b.nodo) {
          a.stordito=19;
          a.atterra=6;
          continue;
        }
        if (b.tenta) { libera(); return; }
        const verso=a.x<b.x?1:-1;
        s.lancio={i,t:0,tregua:TREGUA,strappi:0,dir:a.inverso?-verso:verso,verso,x:a.x,dx:b.x-a.x,
          alto:ruolo==="potenza"?350:ruolo==="mobile"?290:235};
        s.gelo=0;                                        // durante la presa il fermo non scorre: resterebbe acceso e la CPU non potrebbe liberarsi
        coppia.forEach(g=>{
          g.azione=-1;
          g.connesso=null;
          g.preso=g.basso=false;
          g.t=g.serie=g.tenta=g.piega=g.combo=g.catena=g.scade=g.difesa=g.guardia=g.andatura=g.vx=g.scatto=g.corsa=0;
        });
        a.verso=verso;
        b.verso=-verso;
        return;
      }
    }
    // Da afferrato hai 34 tick, poco piu' di mezzo secondo: il tempo di accorgersene e reagire.
    // Basta un tocco di PRESA (pugno e calcio insieme), oppure tre colpi di qualunque tasto dati alla svelta.
    const TREGUA = 25, STRAPPI = 3;
    function siLibera(b, input, p) {
      if (insieme(b, input)) return true;
      if (input & ~b.ultimo & 176) { p.strappi++; s.scossa = Math.max(s.scossa, 4); }
      return p.strappi >= STRAPPI;
    }
    function proietta(c) {
      const p=s.lancio, a=s.giocatori[p.i], b=s.giocatori[1-p.i];
      const input=c[1-p.i];
      const uscita=p.t<=9 && siLibera(b,input,p);
      a.ultimo=c[p.i];
      b.ultimo=input;
      if (p.t<=9 && uscita) { libera(); return; }
      if (p.t===9 && p.tregua) { p.tregua--; return; }
      // Dopo la presa 40 tick: 27 in mano (solleva, carica, scaglia) e 13 in volo. Il corpo vero lo disegna la regia.
      const t=++p.t;
      const u=limite(t-10,0,40), w=limite(u-27,0,13), d=p.dir;
      const partenza=p.verso*158;
      const arrivo=limite(p.x+d*600,210,1710);
      const base=limite(arrivo-d*(d===p.verso?380:440),210,1710);   // vicino al bordo chi lancia arretra: serve posto per il volo
      const centro=d>0?Math.min(p.x,base):Math.max(p.x,base);
      const passo=limite(u-4,0,20), stacco=d===p.verso?partenza:-Math.floor(partenza/2);
      a.x=p.x+Math.floor((centro-p.x)*passo/20);
      a.piega=t<=10?3:u<8?5:0;
      if (t<=10) b.x=p.x+p.dx+Math.floor((partenza-p.dx)*t/10);
      else if (!w) b.x=a.x+partenza+Math.floor((stacco-partenza)*u/27);
      else b.x=centro+stacco+Math.floor((arrivo-centro-stacco)*w/13);
      b.y=w?Math.floor(p.alto*(169-w*w)/169):Math.floor(p.alto*Math.min(u,14)/14);
      if (u>27) { a.verso=d; b.verso=-d; }
      if (t===2 || t===30) s.suoni.push("fendente");
      if (u<40) return;
      const danno=Math.min(b.vita,N.botta(d===p.verso?130:120,a,b,s));
      b.vita-=danno;
      s.danni[p.i?"p2":"p1"]+=danno;
      b.rialzo=24;
      b.latoCaduta=-p.verso;
      b.stordito=24;
      b.inv=30;
      b.colpito=11;
      a.stordito=12;
      a.piega=0;
      s.gelo=6;
      s.scossa=12;
      s.suoni.push("botto");
      effetto("colpo",b.x,60,d,18);
      s.lancio=null;
      if (b.vita<420) incrina(1-p.i,d);
    }
    // ---------------------------------------------------- si sfonda l'arena
    // Spalle all'angolo e una botta grossa: il bordo cede e si vola nell'arena accanto, e da li' in un'altra ancora. Fra un muro e l'altro passano almeno quattro secondi.
    function incrina(i, dir) {
      const b = s.giocatori[i];
      if (allenamento || s.dio || s.sfondato || s.tick < s.tregua || s.crepa || !b.vita || (dir > 0 ? b.x < 1700 : b.x > 220)) return;
      s.crepa = { i, dir, t: 0, a: accanto() };
    }
    function accanto() {
      const l = ["01-restera", "02-notte", "03-tempesta"];
      if (!s.sfondi && (s.scena === "c52" || s.scena === "c53")) return s.scena === "c52" ? "c53" : "c52";   // l'ufficio e il suo prato: si sfonda la vetrata
      for (let i = 0; i < 91; i++) l.push("c" + i);                      // c91 e c92 (case dei cyborg) no: di li' non si passa
      for (let i = 0; i < 6; i++) l.push("tv" + i);
      let k = (s.partita + s.sfondi * 41) % l.length;                    // sono cento: a passi di 41 non si ripassa mai per la stessa
      if (l[k] === s.scena) k = (k + 7) % l.length;
      return l[k];
    }
    // il muro aspetta che il colpo sia finito, poi cede
    function cede() {
      const p = s.crepa, b = s.giocatori[p.i], a = s.giocatori[1 - p.i];
      if (!b.vita || !a.vita || s.tempo <= 1) { s.crepa = null; return; }     // K.O. o tempo scaduto: il muro resta su
      b.stordito = Math.max(b.stordito, 3);
      b.x = p.dir > 0 ? 1710 : 210;
      const f = a.azione >= 2 && mosse[a.id][a.azione].attive, finito = !f || a.t >= f[f.length - 1][1];
      if (++p.t < 45 && (!finito || s.proiettili.some((q) => q.da === 1 - p.i))) return;
      s.crepa = null;
      s.sfondi++;
      s.sfonda = { i: p.i, dir: p.dir, t: 0, da: s.scena, a: p.a, x: a.x };
      s.proiettili = [];
      s.nonna = null;
      s.giocatori.forEach((g) => {
        g.azione = -1;
        g.connesso = null;
        g.preso = g.basso = false;
        g.t = g.y = g.vy = g.vx = g.serie = g.respiro = g.tenta = g.vuole = g.piega = g.combo = g.catena = g.scade = g.difesa = g.guardia = g.andatura = g.scatto = g.corsa = g.rete = g.nodo = g.collante = g.slow = g.rialzo = g.stordito = g.pose = g.atterra = 0;
      });
      a.verso = p.dir;
      b.verso = -p.dir;
      s.scossa = 22;
      s.suoni.push("botto", "sfonda");
      effetto("colpo", b.x - p.dir * 40, 250, p.dir, 18);
    }
    function volo(c) {
      const p = s.sfonda, d = p.dir, b = s.giocatori[p.i], a = s.giocatori[1 - p.i], t = ++p.t;
      s.giocatori.forEach((g, i) => { g.ultimo = c[i]; g.blocco = 0; });       // il volo dura piu' del limite di stordimento
      if (b.rialzo) b.rialzo--;
      if (a.atterra) a.atterra--;
      b.colpito = t < 66 ? 6 : 0;
      b.stordito = 20;
      if (t <= 8) { s.scossa = Math.max(s.scossa, 10); return; }
      if (t < 40) {                                    // fuori, di schiena
        const u = t - 8;
        b.x = (d > 0 ? 1710 : 210) + d * 34 * u;
        b.y = Math.max(0, 27 * u - Math.floor(u * u * 3 / 5));
        if (t > 20) a.x = limite(p.x + d * 16 * (t - 20), 210, 1710);
        return;
      }
      if (t === 40) s.scena = p.a;
      if (t <= 66) {                                   // dentro, dall'altra parte
        const u = t - 40;
        b.x = 960 - d * 1120 + Math.floor(d * 1310 * u / 26);
        b.y = Math.max(0, Math.floor(430 * (676 - u * u) / 676));
        if (t === 66) {
          const danno = Math.min(b.vita - 1, N.botta(40, null, b, s));
          b.vita -= danno;
          s.danni[p.i ? "p1" : "p2"] += danno;
          b.rialzo = 24;
          b.latoCaduta = -d;
          s.scossa = 16;
          s.suoni.push("botto");
          effetto("polvere", b.x, 0, 1, 19);
        }
      }
      if (t < 58) a.x = 960 - d * 1120;
      else if (t <= 84) {
        const u = t - 58;
        a.x = 960 - d * 1120 + Math.floor(d * 930 * u / 26);
        a.y = Math.floor(300 * (169 - (u - 13) * (u - 13)) / 169);
        a.vy = t < 84 ? 13 - u : 0;
        if (t === 84) { a.atterra = 6; s.suoni.push("terra"); effetto("polvere", a.x, 0, 1, 19); }
      }
      if (t < 92) return;
      a.super = Math.floor((Math.min(7, Math.floor((a.super * 7 + 50) / 100) + (s.sfondi > 1 ? 1 : 3)) * 100) / 7);     // il premio: tre tacche al primo muro, poi una
      b.stordito = 14;
      b.inv = 24;
      s.tregua = s.tick + 240;
      s.sfonda = null;
    }
    // ---------------------------------------------------- la nonna tira roba in campo
    // Una volta per incontro: un salame, che ridà vita a chi lo prende, una ciabatta, che va a chi sta vincendo, o un porselo (k = 2), che corre per tutto il campo e travolge chi non salta.
    function chiamaNonna() {
      if (s.modo !== "partita" || s.spareggio || s.nonna || s.crepa || s.round.length !== s.partita % 2) return;
      if (durata - s.tempo !== 480 + (s.partita % 1009) % 840) return;
      const id = ["nfc21", "nfc23"].filter((k) => !s.giocatori.some((g) => g.id === k))[0];
      if (!id) return;
      const a = s.giocatori[0], b = s.giocatori[1], avanti = a.vita === b.vita ? s.partita % 2 : a.vita > b.vita ? 0 : 1, k = (s.partita >>> 3) % 3, primo = s.giocatori[k ? avanti : 1 - avanti], altro = s.giocatori[k ? 1 - avanti : avanti];
      s.nonna = { id, k, t: 0, dir: (primo.x < altro.x) === !!k ? 1 : -1, x: 0, y: 0, a: 0, preso: 0, c: 0 };      // la ciabatta arriva dalle spalle di chi vince, il salame passa sopra a tutti e due
    }
    function passaNonna() {
      const n = s.nonna, t = ++n.t;
      if (t < 44) return;
      if (t === 44) {
        n.x = n.dir > 0 ? 150 : 1770;
        n.y = 330;
        n.a = n.k ? 0 : limite(s.giocatori[s.giocatori[0].vita < s.giocatori[1].vita || (s.giocatori[0].vita === s.giocatori[1].vita && !(s.partita % 2)) ? 0 : 1].x + 250 * n.dir, 260, 1660);
        s.suoni.push(n.k === 2 ? "porco" : "fendente");
        return;
      }
      const u = t - 44;
      if (n.preso) { if (++n.preso > 40) s.nonna = null; return; }
      if (n.k === 2) {                                 // vola, casca e corre fuori dall'altra parte
        n.x += (u < 30 ? 13 : 17) * n.dir;
        const z = (u - 30) % 14;
        n.y = u < 30 ? Math.max(0, 330 + 9 * u - Math.floor(u * u * 2 / 3)) : Math.floor(z * (14 - z) / 2);
        if (u === 30) { s.suoni.push("terra"); s.scossa = Math.max(s.scossa, 8); effetto("polvere", n.x, 0, 1, 19); }
        s.giocatori.forEach((g, i) => {
          if ((n.c >> i) & 1 || s.lancio || g.inv || !g.vita || Math.abs(g.x - n.x) > 104 || g.y > n.y + 70 || n.y > g.y + (g.basso ? 231 : 438)) return;
          const para = g.difesa > 0 && !g.stordito;
          n.c |= 1 << i;
          n.a = para ? 1 : 2;
          n.preso = 0;
          if (para) { g.difesa = 9; g.x = limite(g.x + 30 * n.dir, 210, 1710); s.suoni.push("parata"); }
          else {
            g.vita = Math.max(1, g.vita - N.botta(80, null, g, s));
            g.azione = -1; g.t = g.difesa = g.scatto = g.corsa = 0; g.connesso = null; g.basso = false;
            g.stordito = Math.max(g.stordito, 26); g.colpito = 11;
            g.x = limite(g.x + 70 * n.dir, 210, 1710);
            s.gelo = Math.max(s.gelo, 7); s.scossa = Math.max(s.scossa, 12); s.suoni.push("colpo", "porco");
          }
          effetto(para ? "blocco" : "colpo", g.x, 120, n.dir, 16);
        });
        if (n.x < -200 || n.x > 2120) s.nonna = null;
        return;
      }
      if (n.k) {
        n.x += 27 * n.dir;
        n.y = 330 - Math.floor(u * 2);
        const i = s.giocatori.findIndex((g) => !s.lancio && Math.abs(g.x - n.x) < 96 && n.y >= g.y && n.y <= g.y + (g.basso ? 231 : 438) && !g.inv);
        if (i >= 0) {
          const g = s.giocatori[i], para = g.difesa > 0 && !g.stordito;
          n.preso = 1;
          n.a = para ? 1 : 2;
          if (para) { g.difesa = 9; s.suoni.push("parata"); }
          else {
            g.vita = Math.max(1, g.vita - N.botta(70, null, g, s));
            g.azione = -1; g.t = g.difesa = g.scatto = g.corsa = 0; g.connesso = null; g.basso = false;
            g.stordito = Math.max(g.stordito, 22); g.colpito = 11;
            s.gelo = Math.max(s.gelo, 6); s.scossa = Math.max(s.scossa, 9); s.suoni.push("colpo");
          }
          effetto(para ? "blocco" : "colpo", n.x, n.y, n.dir, 16);
        } else if (n.x < -120 || n.x > 2040) s.nonna = null;
        return;
      }
      if (u <= 40) {
        n.x = (n.dir > 0 ? 150 : 1770) + Math.floor((n.a - (n.dir > 0 ? 150 : 1770)) * u / 40);
        n.y = Math.max(0, Math.floor(330 * (40 - u) / 40) + Math.floor(u * (40 - u) * 3 / 5));
        if (u === 40) s.suoni.push("terra");
        return;
      }
      const chi = s.giocatori.findIndex((g) => !s.lancio && !g.y && !g.stordito && g.vita && Math.abs(g.x - n.x) < 104);
      if (chi >= 0) {
        const g = s.giocatori[chi];
        g.vita = N.cura(g, 130, s);
        n.preso = 1;
        n.a = chi;
        s.suoni.push("piena");
      } else if (u > 460) s.nonna = null;
    }
    function leggi(g, c) {
      const tasti = c & ~g.ultimo;
      g.ultimo = c;
      // doppio tocco avanti o indietro: scatto o schivata
      const verso = tasti & 2 ? 1 : tasti & 1 ? -1 : 0;
      if (verso) {
        if (g.toccoD === verso && s.tick - g.toccoT < 14 && !(c & 140)) g.corsa = 6 * verso;
        g.toccoD = verso;
        g.toccoT = s.tick;
      } else if (tasti) g.toccoD = 0;
      if (tasti & 8) g.down = s.tick;
      // Parata perfetta: vale il primo tocco del tasto, non chi lo martella.
      if (tasti & 128) {
        g.scudoOk = s.tick - g.scudo > 22 ? 1 : 0;
        g.scudo = s.tick;
      }
      // SPEC. e PUGNO non arrivano mai nello stesso istante: se il secondo tasto segue di poco, la speciale diventa super.
      if (c & 64 && c & 48 && tasti & 112 && (g.azione === 2 || g.azione === 3) && g.t <= 4 && !g.y) {
        g.azione = 4;
        g.t = 0;
        g.finestra = -1;
        g.scade = 0;
        g.preso = false;
        s.scossa = 8;
        s.suoni.push("super");
        return;
      }
      if (tasti & (g.verso === 1 ? 2 : 1) && s.tick - g.down < 19) g.link = s.tick;
      if (tasti & 112) {
        // Un comando SPEC a barra vuota non prenota il prossimo attacco.
        if (c & 64 && g.super < 100) return;
        const superPronta = g.super >= 100 && ((c & 80) === 80 || (c & 96) === 96);
        g.coda = superPronta ? 4 : c & 64 ? (c & 8 ? 3 : 2) : tasti & 32 ? 1 : 0;
        if (g.super === 100 && !g.y && s.tick - g.link < 14 && tasti & 48 && !(c & 64)) {
          g.coda = tasti & 16 ? 2 : 3;
          g.link = -100;
          g.down = -100;
        }
        g.scade = g.coda >= 2 ? 16 : 9;
      }
    }
    function avanza(g, altro) {
      const c = g.ultimo;
      g.vx = 0;
      g.basso = g.azione >= 0 && g.pose === 1;
      if (g.catena > 0 && --g.catena === 0) g.combo = 0;
      if (g.colpito > 0) g.colpito--;
      if (g.atterra) g.atterra--;
      if (g.rialzo) g.rialzo--;
      if (g.inv) g.inv--;
      if (g.respiro && !--g.respiro) g.serie = 0;
      if (g.nodo) g.nodo--;
      if (g.slow) g.slow--;
      if (g.rete > 0) g.rete--;
      if (g.difesa > 1) g.difesa--;
      else g.difesa = 0;
      // colpo in volo: la gamba resta tesa finche' non tocca lui o terra, come in ogni picchiaduro
      const teso = g.pose === 2 && g.y > 0 && (g.azione === 0 || g.azione === 1) && g.finestra < 0 && g.t === mosse[g.id][g.azione].attive[0][1] - 1;
      if (g.azione >= 0 && !teso && ++g.t >= mosse[g.id][g.azione].fine) {
        g.connesso = null;
        g.azione = -1;
        g.t = 0;
        g.preso = false;
      }
      if (g.tenta) {
        // un passo lungo in avanti: la presa va a cercare l'altro, non serve stargli addosso
        const manca = Math.abs(altro.x - g.x) - 240;
        if (manca > 0 && manca < 190 && !altro.y) g.x = limite(g.x + g.verso * Math.min(32, manca), 210, 1710);
        g.piega=2; g.andatura=g.scatto=g.corsa=0; return;
      }
      if (g.stordito > 0) {
        g.stordito--;
        g.scatto = g.corsa = 0;
      } else {
        if (g.azione < 0 && !g.y) {
          g.pose = 0;
        }
        if (g.azione < 0 && !g.y) g.verso = g.x < altro.x ? 1 : -1;
        if (!g.y && g.azione < 0 && g.difesa < 2 && g.scade && g.coda < 2 && c & 4 && !(c & 136)) {
          g.vy = 31;
          g.difesa = 0;
        }
        const concatena =
          g.preso &&
          (g.azione === 0 || g.azione === 1) &&
          g.coda > g.azione &&
          g.t <= (g.azione === 0 ? 17 : 23);
        if (
          g.scade &&
          g.coda >= 2 &&
          s.proiettili.some((p) => s.giocatori[p.da] === g && !p.hit) &&
          g.coda !== 4
        )
          g.scade = 0;
        if (
          g.scade &&
          (g.azione < 0 || concatena || (g.coda === 4 && g.azione < 2 && g.t <= 5 && !g.y)) &&
          g.difesa < 2 &&
          (!g.scatto || (g.scattoD === g.verso ? g.scatto < 11 : g.scatto < 2)) &&
          (!g.y || g.coda < 2) &&
          (g.coda < 2 || g.super === 100)
        ) {
          g.pose = g.coda >= 2 ? 0 : g.y || g.vy > 0 ? 2 : c & 8 ? 1 : 0;
          g.basso = g.pose === 1;
          g.connesso = null;
          g.azione = g.coda;
          g.quotaColpo = 0;
          g.t = g.pose === 2 ? (g.azione ? 4 : 2) : 0;   // in volo il colpo parte prima
          g.finestra = -1;
          g.preso = false;
          g.scade = 0;
          g.difesa = 0;
          if (g.azione >= 2) g.super = 0;
          if (g.azione === 4) {
            s.scossa = 8;
          }
          s.suoni.push(g.azione === 4 ? "super" : "fendente");
        }
        if (g.azione < 0 && !g.y && g.difesa < 2) {
          const dir = (c & 2 ? 1 : 0) - (c & 1 ? 1 : 0);
          g.basso = !!(c & 8);
          g.difesa = c & 128 || dir === -g.verso ? 1 : 0;
          if (!g.basso && !(c & 128)) {
            g.vx = dir * (g.difesa ? 5 : g.id === NET ? 9 : (N.dati && N.dati[g.id].v) || 8);
            if (c & 4) {
              g.vy = 31;
              g.difesa = 0;
              s.suoni.push("salto");
            }
          }
        }
        if (g.id === "02-bepi" && g.azione === 3 && g.t >= 12 && g.t < 36 && !g.preso) g.vx = 22 * g.verso;
        // Scatto: 14 tick. In avanti si puo' attaccare dopo 4, indietro solo alla fine; i primi 5 indietro non si e' colpibili.
        if (g.corsa) {
          if (g.azione < 0 && !g.y && !g.vy && !g.scatto && !(c & 136) && g.difesa < 2 && !g.slow && !g.nodo && !g.rete) {
            g.scatto = 14;
            g.scattoD = Math.sign(g.corsa);
            g.corsa = 0;
            if (g.scattoD !== g.verso) g.inv = Math.max(g.inv, 5);
            s.suoni.push("scatto");
          } else g.corsa -= Math.sign(g.corsa);
        }
        if (g.scatto) {
          if (g.azione >= 0 || g.y || g.vy || c & 136) g.scatto = 0;
          else {
            const avanti = g.scattoD === g.verso;
            g.vx = g.scattoD * (avanti ? (g.scatto > 9 ? 27 : g.scatto > 4 ? 19 : 10) : g.scatto > 9 ? 24 : g.scatto > 4 ? 15 : 6);
            g.difesa = 0;
            g.scatto--;
          }
        }
        const step = mosse[g.id][g.azione];
        if (
          step &&
          (step.kind === "d" || step.kind === "a") &&
          !g.preso &&
          g.t >= 7 &&
          g.t < step.attive[0][1]
        )
          g.vx = (step.scivola || (g.azione === 4 ? 39 : step.kind === "a" ? 18 : 26)) * g.verso;
        if (step && step.kind === "f" && g.t < 15) g.vx = 5 * g.verso;
      }
      N.passoStile(g, altro);
      if (g.scade) g.scade--;
      if (g.y && !g.stordito) {
        const lato = (c & 2 ? 1 : 0) - (c & 1 ? 1 : 0);
        g.vx = lato * 8;
        if (g.azione >= 0 && g.azione < 2 && g.pose === 2 && lato !== -g.verso) g.vx = g.verso * (lato ? 11 : 6);
      }
      if (g.y || g.vy) {
        g.y += g.vy;
        g.vy -= 2;
        if (g.y <= 0) {
          g.y = g.vy = 0;
          g.atterra = 6;
          if (g.pose === 2 && g.azione >= 0 && g.azione < 2) g.t = Math.max(g.t, mosse[g.id][g.azione].fine - 9);
          effetto("polvere", g.x, 0, 1, 19);
          s.suoni.push("terra");
        }
      }
      if (g.slow) g.vx = Math.floor((45 * g.vx + 50) / 100);
      g.x = limite(g.x + g.vx, 210, 1710);
      const marcia = g.vx && !g.y && g.azione < 0 && !g.stordito;
      if (marcia) {
        g.passoDir = Math.sign(g.vx) * g.verso;
        g.passi = (g.passi + Math.abs(g.vx)) % 240;
      }
      g.andatura = limite(g.andatura + (marcia ? 2 : -1), 0, 6);
      g.guardia = limite(g.guardia + (g.difesa ? 3 : -2), 0, 6);
      g.piega = limite(g.piega + (g.basso ? 2 : -2), 0, 6);
    }
    function separa() {
      let a = s.giocatori[0],
        b = s.giocatori[1];
      if (a.x > b.x || (a.x === b.x && a.verso < 0)) {
        const t = a;
        a = b;
        b = t;
      }
      const m = 222 + scarto();
      if (b.x - a.x < m && (s.dio || Math.abs(a.y - b.y) < 230)) {
        if (s.dio) {                                   // il boss non si sposta: cede chi gli sta davanti
          const h = s.giocatori[0], q = s.giocatori[1];
          h.x = limite(h === a ? q.x - m : q.x + m, 210, 1710);
          if (Math.abs(q.x - h.x) < m) q.x = h === a ? h.x + m : h.x - m;
        } else {
          a.x = limite(Math.floor((a.x + b.x - m) / 2), 210, 1710 - m);
          b.x = a.x + m;
        }
      }
    }
    // Prima si raccolgono TUTTI i contatti, poi si applicano in blocco.
    // Consente lo scambio simultaneo e il doppio K.O.
    function attacchi() {
      const lista = [];
      s.giocatori.forEach((g) => {
        g.box = [g.y, g.y + (g.basso ? 231 : 438)];
      });
      function contatto(i, k, dir, p) {
        const b = s.giocatori[1 - i];
        if (b.inv) return;
        lista.push({
          i,
          k,
          dir,
          origine: p && p.originale,
          quota: p && p.y,
          volo: p ? p.eta : 0,
          forza: (p && p.forza) || 100,
          eco: !!(p && p.eco),
          parato:
            !(
              k < 2 &&
              (((s.giocatori[i].pose === 1 || (N.colpoBasso && N.colpoBasso(s.giocatori[i], k))) && !b.basso) || (s.giocatori[i].pose === 2 && b.basso))
            ) &&
            b.difesa > 0 &&
            !(N.sfondaGuardia && N.sfondaGuardia(s.giocatori[i], k)) &&
            !b.stordito &&
            !b.y &&
            b.verso === -dir
        });
      }
      function ripeti(attesa) {
        const p = s.proiettili[s.proiettili.length - 1];
        s.proiettili.push(Object.assign({}, p, { fermo: attesa, j: p.j + 1 }));
      }
      s.giocatori.forEach(function (g, i) {
        const q = g.copia, b = s.giocatori[1 - i];
        if (!q) return;
        if (!q.t || q.t < 0) q.verso = b.x < q.x ? -1 : 1;
        const m = mosse[g.id][q.k];
        if (++q.t >= m.fine) {
          q.t = -10;
          q.preso = false;
          if (!--q.giri) delete g.copia;
          return;
        }
        m.attive.forEach((f) => {
          if (q.t < f[0] || q.t >= f[1] || q.preso) return;
          if (m.lancio) {
            q.preso = true;
            s.proiettili.push({ da: i, k: q.k, dir: q.verso, x: q.x + 140 * q.verso, y: 218, quota: m.quota || 178, vel: m.lancio, j: 0, eta: 0, kind: m.kind || "", forza: 60, eco: true });
            s.suoni.push("getto");
            return;
          }
          const d = (b.x - q.x) * q.verso - grosso(b);
          if (d >= -55 && d <= m.r && b.y < 260) {
            q.preso = true;
            contatto(i, q.k, q.verso, { eta: 0, y: q.k ? 180 : 269, forza: 60, eco: true });
          }
        });
      });
      s.giocatori.forEach(function (g, i) {
        const k = g.azione,
          b = s.giocatori[1 - i];
        if (k < 0) return;
        if (k < 3 && mosse[g.id][3].copia) g.prima = k;
        const m = N.move(g, k);
        m.attive.forEach(function (f, j) {
          if (g.t < f[0] || g.t >= f[1] || g.finestra === j) return;
          if (m.copia) {                               // Combo: qui resta un fantasma che rifa' due volte l'ultima mossa
            g.finestra = j;
            g.copia = { x: g.x, verso: g.verso, k: g.prima || 0, t: -12, giri: 2, preso: false };
            s.suoni.push("getto");
            return;
          }
          if (m.lancio) {
            g.finestra = j;
            s.proiettili.push({
              da: i,
              k,
              dir: g.verso,
              x: g.x + (140 + Math.floor(grosso(g) * 0.7)) * g.verso,
              y: m.kind === "g" ? 68 : m.kind === "s" ? 165 : k === 2 ? 218 : 145,
              quota: m.quota || 178,
              vel: m.lancio,
              j,
              eta: 0,
              kind: m.kind || ""
            });
            if (m.crescendo) s.proiettili[s.proiettili.length - 1].forza = 60 + 27 * j;
            if (m.eco) ripeti(m.eco);
            s.suoni.push("getto");
          } else {
            const d = (b.x - g.x) * g.verso - scarto();
            if (
              m.geometria
                ? N.tocca(g, scarto() ? Object.assign({}, b, { x: b.x - g.verso * scarto() }) : b, j)
                : d >= (g.pose === 2 ? -140 : -55) &&
                  d <= m.r &&
                  (m.terra ? b.y < m.terra : k > 1 ? Math.abs(b.y - g.y) < 260 : g.y + m.alt >= b.box[0] && g.y + m.alt <= b.box[1])
            ) {
              g.finestra = j;
              contatto(i, k, g.verso);
            }
          }
        });
      });
      s.proiettili = s.proiettili.filter(function (p) {
        if (p.fermo) {                                 // l'eco aspetta il suo momento, poi parte come il primo
          if (!--p.fermo) s.suoni.push("getto");
          return true;
        }
        p.x += p.dir * p.vel;
        p.eta++;
        if (p.kind === "w") p.y = p.quota;
        if (p.kind === "s") p.y = Math.max(56, p.quota + 10 * p.eta - Math.floor((p.eta * p.eta) / 6));
        if (p.kind === "p") p.y = p.quota - 55 + 61 * (p.j % 3);
        if (p.kind === "g") p.y = 64 + Math.abs((p.eta % 24) - 12) * 4;
        N.flight(p, s);
        N.traiettoria(p, s);
        const b = s.giocatori[1 - p.da];
        if (N.devìa(b, p, s)) return true;
        if (p.done) return false;
        if (p.hit) return true;
        if (
          Math.abs(b.x - p.x) < (p.k === 4 ? 170 : 96) + grosso(b) &&
          (!b.basso || p.y < 242) &&
          b.y < p.y + (p.k === 4 ? 115 : 50)
        ) {
          contatto(p.da, p.k, p.dir, p);
          if (p.pedal) {
            p.hit = p.back = true;
            return true;
          }
          return false;
        }
        return p.x > -270 && p.x < 2190;
      });
      lista.forEach(function (h) {
        const a = s.giocatori[h.i],
          b = s.giocatori[1 - h.i],
          m = N.move(h.origine ? { id: h.origine } : a, h.k),
          prima = s.dio && !h.i ? { x: b.x, azione: b.azione, t: b.t, finestra: b.finestra, preso: b.preso } : null;
        if (N.controtempo(a, b, h)) {
          s.gelo = Math.max(s.gelo, 8);
          s.scossa = Math.max(s.scossa, 5);
          s.suoni.push("perfetta");
          effetto("perfetta", b.x - h.dir * 105, h.quota || b.y + 225, h.dir, 26);
          return;
        }
        // Distanza in passi di volo. Le raffiche lasciano una finestra di parata.
        const tiro = h.k !== 4 && h.volo > 0;
        const raffica = tiro && m.attive.length > 1;
        const calo = tiro ? Math.min(30, Math.max(0, h.volo - 12) * 2) : 0;
        const base = Math.floor((Math.floor((m.danno * (s.dio ? (h.i ? N.dio.forza(s) : Math.floor(h.forza * N.dio.PELLE / 100)) : h.forza)) / 100) * (100 - calo)) / 100);
        const perfetta = h.parato && b.scudoOk && s.tick - b.scudo <= 8 &&
          (s.cpu !== 2 - h.i || (s.difficolta === 3 && s.seme % 4 === 0));
        // Colpo d'incontro: chi viene preso mentre sta caricando resta stordito piu' a lungo. Il danno non cambia.
        const contro = !h.parato && h.k < 2 && b.azione >= 0 && b.t < mosse[b.id][b.azione].attive[0][0];
        const danno = perfetta ? 0 : Math.min(
          b.vita,
          N.botta(h.parato
            ? h.k >= 2
              ? Math.max(1, Math.floor(base / 9))
              : Math.max(1, Math.floor(m.danno / 16))
            : Math.floor((base * Math.max(60, 100 - b.serie * 7)) / 100), a, b, s)
        );
        b.vita -= danno;
        s.danni[h.i ? "p2" : "p1"] += danno;
        if (perfetta) {
          b.difesa = 1;
          b.super = Math.floor((Math.min(7, Math.floor((b.super * 7 + 50) / 100) + 1) * 100) / 7);
          if (!h.volo && !h.eco && a.azione >= 0 && !a.y) {
            a.azione = -1;
            a.t = 0;
            a.preso = false;
            a.connesso = null;
            a.stordito = Math.max(a.stordito, 20);
          }
          s.suoni.push("perfetta");
        } else if (h.parato) {
          b.difesa = raffica ? 4 : 9;
          s.suoni.push("parata");
        } else {
          b.serie++;
          b.respiro = 24 + m.stop;
          b.stordito = m.stop + (contro ? 7 : 0);
          b.colpito = 11;
          b.connesso = null;
          b.azione = -1;
          b.t = 0;
          b.difesa = 0;
          b.basso = false;
          b.scatto = b.corsa = 0;
          if (h.k === 2 && (h.origine || a.id) === NET) b.rete = m.stop;
          if (h.k >= 2 && !h.origine) {
            N.impact(a, b, h.k, m);
            N.firma(a, b, h.k, m, s);
          } else if (h.k < 2 && a.pose === 1 && h.k === 1) b.vy = 10;
          if (raffica) {
            b.stordito = Math.min(b.stordito, 4);
            b.slow = Math.min(b.slow || 0, 9);
          }
          if (!m.lancio && !h.eco && a.azione === h.k) a.preso = true;
          a.combo++;
          a.catena = 40;
          s.suoni.push(h.k === 4 ? "botto" : "colpo");
          if (contro) s.suoni.push("contro");
        }
        if (!h.parato && b.serie >= 6) {
          b.inv = 24;
          b.stordito = 8;
          b.vy = 13;
          b.rete = b.nodo = b.collante = b.slow = 0;
          b.serie = 0;
        }
        const spinta = h.parato ? 16 : b.inv ? 164 : m.spinta;
        b.x = limite(b.x + h.dir * spinta, 210, 1710);
        if (!h.parato && !b.inv && (h.k === 4 || (h.k >= 2 && b.vita < 420))) incrina(1 - h.i, h.dir);
        // Sette tacche esatte. Soltanto un normale a segno, mai una parata.
        if (h.k < 2 && !h.parato && danno > 0)
          a.super = Math.floor((Math.min(7, Math.floor((a.super * 7 + 50) / 100) + 1) * 100) / 7);
        s.gelo = Math.max(s.gelo, perfetta ? 10 : h.parato ? 3 : h.k === 4 ? 9 : contro ? 9 : 5);
        s.scossa = Math.max(s.scossa, h.parato ? 2 : h.k === 4 ? 16 : 8);
        effetto(
          perfetta ? "perfetta" : h.parato ? "blocco" : contro ? "contro" : "colpo",
          b.x - h.dir * 105,
          Math.min(h.quota || (m.alt ? a.y + m.alt : a.quotaColpo || b.y + 225), b.y + 4 * ((N.dati && N.dati[b.id].h) || 100)),   // sui piccoli la botta si vede addosso, non sopra alla testa
          h.dir,
          perfetta ? 26 : 16
        );
        if (prima && !h.parato) N.dio.incassa(s, a, b, prima);
      });
    }
    function esito() {
      const vite = s.giocatori.map((g, i) => (s.dio && i ? Math.ceil(g.vita / 3) : g.vita));
      const v = vite[0] === vite[1] ? 0 : vite[0] > vite[1] ? 1 : 2;
      if (v) s.punti[v - 1]++;
      s.round.push({ vincitore: v, vite, tempo: s.tempo, ko: vite.indexOf(0) >= 0 });
      smaschera(); s.fase = "esito";
      s.attesa = 121;
      s.suoni.push("ko");
      s.gelo = 0;
      if (v && s.punti[v - 1] === 2 && vite[2 - v] === 0) {
        s.fase = "chiudi";
        s.attesa = 170;
        s.win = v - 1;
        s.proiettili = [];
        s.effetti = [];
        s.giocatori.forEach((g) => {
          g.y = g.vy = g.rete = g.nodo = g.azione = g.t = g.difesa = g.colpito = 0;
          g.azione = -1;
          g.basso = false;
          g.piega = g.guardia = g.andatura = g.pose = g.vx = g.vy = g.atterra = g.scatto = 0;
        });
      }
    }
    function passo(c1, c2) {
      if (s.risultato) return;
      s.tick++;
      s.suoni = [];
      if (s.fase === "lotta")
        s.giocatori.forEach((g, i) => {
          if (!g.stordito) {
            g.blocco = 0;
            return;
          }
          if (++g.blocco >= 84) {
            g.stordito = g.rete = g.collante = g.nodo = g.slow = g.serie = g.blocco = 0;
            g.inv = 26;
            g.vy = 12;
            const a = s.giocatori[1 - i];
            a.connesso = null;
            a.x = limite(a.x + (a.x < g.x ? -116 : 116), 210, 1710);
          }
        });
      if (s.fase === "chiudi") {
        const w = s.giocatori[s.win],
          v = s.win ? c2 : c1;
        if (!(v & 64)) s.ready = true;
        if (s.cpu === s.win + 1 ? s.attesa === 121 : s.ready && v & 64) {
          s.fase = "gioia";
          s.attesa = 143;
          s.suoni.push("super");
          w.azione = 4;
        } else if (!--s.attesa) {
          smaschera(); s.fase = "esito";
          s.attesa = 75;
        }
        return;
      }
      if (s.fase === "gioia") {
        let a = s.giocatori[s.win];
        a.t = Math.min(mosse[a.id][4].fine - 1, Math.floor(((143 - s.attesa) * mosse[a.id][4].fine) / 95));
        if (s.attesa === 98) s.suoni.push("botto");
        if (!--s.attesa) {
          smaschera(); s.fase = "esito";
          s.attesa = 65;
          a.azione = -1;
        }
        return;
      }
      if (s.fase === "round") {
        if (s.dio) N.dio.salta(s, c1 & 255);
        if (--s.attesa === 32) s.suoni.push("gong");
        if (!s.attesa) s.fase = "lotta";
        return;
      }
      if (s.fase === "esito") {
        if (s.attesa % 4 === 0) animaEffetti();
        if (--s.attesa === 0) {
          const a = s.punti[0],
            b = s.punti[1];
          if (!secco && a === b && s.round.length === 3) {
            s.spareggio = 1;
            nuovoRound();
          } else if (secco || a === 2 || b === 2 || s.round.length >= 3) {
            s.fase = "fine";
            s.risultato = {
              // pari anche allo spareggio: decide chi ha fatto piu' danni in tutto l'incontro
              vincitore: a !== b ? (a > b ? 1 : 2) : !s.spareggio || s.danni.p1 === s.danni.p2 ? 0 : s.danni.p1 > s.danni.p2 ? 1 : 2,
              round: s.round.map((r, i) => ({
                round: i + 1,
                vincitore: r.vincitore,
                come: r.ko ? "ko" : "tempo"
              })),
              danni: copia(s.danni)
            };
          } else nuovoRound();
        }
        return;
      }
      const c = [c1 & 255, c2 & 255];
      if (N.muta && N.muta(s)) { animaEffetti(); s.giocatori.forEach((g, i) => { g.ultimo = c[i]; }); return; }
      if (s.dio && N.dio.tieni(s)) { animaEffetti(); s.giocatori[0].ultimo = c[0]; return; }
      if (s.cpu && !s.gelo) c[s.cpu - 1] = s.dio ? N.dio.decidi(s, 1) : N.decidi(s, s.cpu - 1);
      else if (s.cpu) c[s.cpu - 1] = s.giocatori[s.cpu - 1].ultimo;
      if (s.sfonda) {
        animaEffetti();
        volo(c);
        return;
      }
      if (s.lancio) {
        animaEffetti();
        if (s.nonna) passaNonna();                    // durante una presa la nonna va avanti, ma non tocca nessuno
        proietta(c);
        if (!s.lancio && !allenamento && s.giocatori.some(g=>!g.vita)) esito();
        return;
      }
      s.giocatori.forEach((g, i) => {
        if (g.tenta) { g.ultimo=c[i]; return; }
        if (s.gelo && g.azione < 0) chiedePresa(g,c[i]);  // chiesta durante il fermo del colpo: parte appena finisce. Chi sta colpendo tiene la combo
        if (s.gelo || !preparaPresa(g,c[i])) {
          leggi(g,c[i]);
          if (g.vuole && g.coda < 2) g.scade = 0;        // sta aspettando la presa: niente pugno al suo posto
        }
      });
      if (s.gelo) {
        s.gelo--;
        return;
      }
      animaEffetti();
      const posizioni = s.giocatori.map((g) => ({ x: g.x }));
      s.giocatori.forEach((g, i) => avanza(g, posizioni[1 - i]));
      N.trascina(s);
      separa();
      attacchi();
      if (s.dio) N.dio.passo(s, effetto, parato);
      if (s.nonna) passaNonna();
      else chiamaNonna();
      if (s.crepa) cede();
      else if (allenamento || s.tempo>1) aggancia();
      if (s.modo === "allenamento") {
        s.giocatori.forEach((g) => {
          if (!g.vita || (!g.stordito && g.vita < 1000)) g.vita = 1000;
        });
      } else if (--s.tempo === 0 || s.giocatori.some((g) => !g.vita)) esito();
      else if (s.tempo <= 600 && s.tempo % 60 === 0) s.suoni.push("tic");
    }
    return {
      carica: (d) => {
        s = copia(d);
      },
      passo,
      suoni: () => s.suoni.slice(),
      disegna: (canvas) => {
        const r = Math.min(2, window.devicePixelRatio || 1),
          w = Math.round(canvas.clientWidth * r),
          h = Math.round(canvas.clientHeight * r);
        if (w && h) {
          if (canvas.width !== w) canvas.width = w;
          if (canvas.height !== h) canvas.height = h;
        }
        if (N.caricato) N.disegna(canvas, s);
      },
      stato: () => copia(s),
      finita: () => (s.risultato ? copia(s.risultato) : null)
    };
  };
})((window.NFC = window.NFC || {}));
