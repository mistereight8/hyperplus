/* Nutria Fight Club - Dio Nutria, il boss finale del torneo (file di Hyper+, non del gioco).
 * Tre forme (nfc68 argento, nfc69 oro, nfc70 titano) piu' il costume bianco del titano (nfc71). Chi lo batte le sblocca una alla volta e ci gioca
 * come con le altre nutrie: stesse regole, 1000 di vita. Nell'incontro col boss (modo "dio") invece ha 3000 di vita, cambia forma al 60 e al 40 per
 * cento, e' enorme, non si fa interrompere mentre attacca e fa cadere i fulmini.
 * Tutto quello che conta sta in s.dio, solo interi: motore.js chiama decidi, tieni, passo, incassa. Il resto e' disegno e non tocca lo stato.
 * Figure intere, niente pezzi snodati: respiro, affondo, acqua che scorre, riflessi e braci sono strati di luce sopra al disegno.
 */
(function (N) {
  "use strict";
  const ID = ["nfc68", "nfc69", "nfc70", "nfc71"], PI = Math.PI, W = 1920;
  const cl = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)), dolce = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, esce = (u) => 1 - Math.pow(1 - cl(u), 3);
  const caso = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const forma = (id) => ID.indexOf(id);

  // ================================================================== dati
  const normali = (r1, r2, d1, d2) => [
    { attive: [[6, 11]], fine: 22, r: r1, danno: d1, spinta: 12, stop: 18 },
    { attive: [[10, 17]], fine: 33, r: r2, danno: d2, spinta: 42, stop: 20 }];
  const MOSSE = {
    nfc68: normali(340, 408, 95, 130).concat([
      { kind: "w", lancio: 27, quota: 250, attive: [[15, 16]], fine: 45, danno: 96, stop: 19, spinta: 22 },
      { kind: "w", lancio: 18, quota: 100, attive: [[17, 18]], fine: 49, danno: 110, stop: 22, spinta: 44 },
      { kind: "w", lancio: 29, quota: 190, attive: [[22, 23]], fine: 66, danno: 292, stop: 38, spinta: 140 }]),
    nfc69: normali(340, 408, 82, 112).concat([
      { kind: "w", lancio: 27, quota: 250, attive: [[12, 13], [22, 23], [32, 33]], fine: 56, danno: 42, stop: 4, spinta: 8 },
      { kind: "w", lancio: 25, quota: 110, attive: [[17, 18]], fine: 48, danno: 112, stop: 21, spinta: 58 },
      { kind: "w", lancio: 22, quota: 70, attive: [[18, 19], [34, 35], [50, 51]], fine: 78, danno: 104, stop: 16, spinta: 40 }]),
    nfc70: normali(350, 412, 98, 136).concat([
      { kind: "w", lancio: 23, quota: 250, attive: [[17, 18]], fine: 50, danno: 112, stop: 22, spinta: 36 },
      { kind: "w", lancio: 35, quota: 104, attive: [[22, 23]], fine: 52, danno: 100, stop: 20, spinta: 30 },
      { kind: "w", lancio: 19, quota: 190, attive: [[26, 27]], fine: 72, danno: 306, stop: 40, spinta: 150 }])
  };
  MOSSE.nfc71 = MOSSE.nfc70;
  const NOMI = {
    nfc68: ["Dio Nutria", "El paron de l'aqua", ["Pugno de risorgiva", "Peada de marea", "Vortice del Sile", "Lama de marea", "Drago dea piena"], "#8fe8d8", 9],
    nfc69: ["Dio Nutria Dorato", "Tuto oro coeà", ["Pugno d'oro", "Peada d'oro", "Triplo vortice", "Onda divina", "Diluvio universae"], "#ffd23c", 10],
    nfc70: ["Titano Devastatore", "El Sile co ghe gira mae", ["Pugno de lava", "Teremoto", "Demone del Sile", "Falce rossa", "Maglio rosso"], "#ff3a2a", 7],
    nfc71: ["Titano Bianco", "Lavà co a varechina", ["Pugno de smeraldo", "Teremoto", "Demone del Sile", "Falce rossa", "Maglio rosso"], "#58ff8a", 7]
  };
  // detti trevigiani e veneti (raccolti in rete e rimessi in bocca a lui)
  const VITTORIA = {
    nfc68: ["Come te go fato, te go desfà!", "In prinsipio gera l'aqua. Dopo i ga inventà el spriss!"],
    nfc69: ["Go fato el mondo in sie dì. El setimo, in ostaria!", "Parché o digo mi, e basta!"],
    nfc70: ["Amen. E paga da bevar!", "Te poi pianzar anca in greco: no te compro gnente!"],
    nfc71: ["Neto mi, neto ti: par tera ghe go passà el strasso!", "Amen. E paga da bevar!"]
  };
  const base = N.dati.nfc35;
  ID.forEach((id, j) => {
    const q = NOMI[id];
    N.tempi[id] = MOSSE[id];
    N.dati[id] = Object.assign({}, base, {
      id, nome: q[0], sottotitolo: q[1], num: 67 + j, idx: 67 + j, col: q[3], key: "wave", h: j > 1 ? 122 : 116, v: q[4], build: 1.41, angle: 0,
      segreto: true, doppio: false, codice: false, bonus: false, nascosto: true, costume: j === 3 ? "nfc70" : "", dio: true, frasi: VITTORIA[id],
      ruolo: j > 1 ? "potenza" : "distanza", peso: j > 1 ? 3 : 1, mosse: q[2].map((nome, k) => ({ nome, tipo: k > 1 ? "proiettile" : "contatto" }))
    });
    const viso = document.createElement("canvas"); viso.width = 324; viso.height = 294;
    N.immagini[id] = { posa: viso, parti: [null, viso], extra: {} };
  });
  if (N.spettacolo) Object.assign(N.spettacolo.dati, {
    nfc68: ["sile", "#8fe8d8", "#ffffff", ["RISORGIVA!", "MAREA!", "A PIENA!"], ["geyser", "geyser", "piena"], "bolle", "valzer", 34],
    nfc69: ["sile", "#ffd23c", "#fff6c0", ["UN, DO, TRE!", "ONDA DIVINA!", "DILUVIO!"], ["vortice", "geyser", "piena"], "fulmini", "marcia", 30],
    nfc70: ["vino", "#ff3a2a", "#ffd0c0", ["DEMONE!", "FALCE!", "MAGLIO!"], ["fiammata", "tagli", "crollo"], "fiamme", "robot", 34],
    nfc71: ["vino", "#ff3a2a", "#e8ffe8", ["DEMONE!", "FALCE!", "MAGLIO!"], ["fiammata", "tagli", "crollo"], "fiamme", "robot", 34]
  });
  // il tempio: ci si arriva sfidando lui, o col dado quando si ha la prima forma
  if (N.scene && !Array.isArray(N.scene)) N.scene.c93 = "Tempio Sommerso del Sile";
  if (N.arenePremio) N.arenePremio.c93 = "nfc68";
  const casa0 = N.casa, TEMPIO = ["Tempio Sommerso del Sile", "tempio", "Il principio e la fine"];
  N.casa = (i) => (i >= 67 && i < 71 ? TEMPIO : casa0(i));

  // ================================================================== regole dell'incontro col boss (solo interi)
  const VITA = 3000, SOGLIE = [1800, 1200], INGRESSO = 540, CAMBIO = [0, 130, 190], PIENO = [0, 78, 118];
  const LARGO = { nfc68: 40, nfc69: 60, nfc70: 90, nfc71: 90 }, GRANDE = [170, 230, 320];
  function largo(s, g) { const f = forma(g.id); return f < 0 ? 0 : s.dio && g === s.giocatori[1] ? GRANDE[s.dio.f] : LARGO[g.id]; }
  function estrai(s, m) { s.seme = (Math.imul(s.seme, 1664525) + 1013904223) >>> 0; return s.seme % m; }
  function nuovo() { return { f: 0, cd: 70, car: null, tras: null, fulmini: [], ultima: -600, voce: -1, dal: 0, giro: 0 }; }
  const CARICA = [16, 18, 26, 28, 46];                      // preavviso di ogni attacco, prima che parta
  // chi guida il boss: niente comandi di tasti per gli attacchi, li sceglie da solo e li annuncia
  function decidi(s, i) {
    const a = s.giocatori[i], b = s.giocatori[1 - i], D = s.dio, l = s.difficolta, d = Math.abs(a.x - b.x) - largo(s, a) - largo(s, b), avanti = a.verso > 0 ? 2 : 1, indietro = 3 - avanti;
    if (a.azione >= 0 || a.stordito) return 0;
    if (D.car) {
      if (++D.car.t < D.car.fine) return 0;
      const k = D.car.k;
      D.car = null;
      if (k === 5) { fulmini(s); D.cd = riposo(s) + 20; return 0; }
      a.azione = k; a.t = 0; a.finestra = -1; a.preso = false; a.pose = 0; a.connesso = null;
      D.cd = riposo(s) + (k === 4 ? 40 : 0);
      if (k === 4) D.ultima = s.tick;
      if (D.f === 2 && k > 1 && k < 4 && estrai(s, 100) < 20 + 12 * l) D.cd = 6;            // il titano incatena
      s.suoni.push(k === 4 ? "super" : "fendente");
      return 0;
    }
    if (D.cd > 0) {
      D.cd--;
      if (D.giro > 0) { D.giro--; return d > 330 ? avanti : 0; }
      if (D.giro < 0) { D.giro++; return a.x > 420 && a.x < 1500 ? indietro : 0; }
      if (!estrai(s, 40)) D.giro = d > 520 ? 34 : d < 300 && D.f < 2 ? -26 : 0;
      return 0;
    }
    const q = estrai(s, 100), pronta = s.tick - D.ultima > [900, 760, 640][l - 1];
    let k;
    if (d < 330) k = q < 36 ? 0 : q < 62 ? 1 : q < 78 ? 2 : q < 90 ? 3 : 5;
    else k = q < 34 ? 2 : q < 64 ? 3 : q < 84 ? 5 : 2;
    if (pronta && estrai(s, 100) < 45) k = 4;
    D.car = { k, t: 0, fine: Math.floor(((k === 5 ? 12 : CARICA[k]) * [135, 100, 82][l - 1] * (D.f === 1 ? 80 : 100)) / 10000) };
    if (k === 4) s.suoni.push("super");
    return 0;
  }
  function riposo(s) { return Math.floor(([84, 56, 36][s.difficolta - 1] * [100, 78, 88][s.dio.f]) / 100) + estrai(s, 22); }
  function fulmini(s) {
    const g = s.giocatori[0], D = s.dio;
    (D.f === 0 ? [0] : D.f === 1 ? [0, 270] : [0, -280, 280]).forEach((x, j) => D.fulmini.push({ x: cl(g.x + x, 150, 1770), t: -j * 9, segue: j ? 0 : 1 }));
  }
  const CADE = 50;
  // un tick di incontro, dopo i colpi: soglie, fulmini, e il boss non si sposta e non si impiglia
  function passo(s, effetto, para) {
    const D = s.dio, a = s.giocatori[1], b = s.giocatori[0];
    a.y = a.vy = a.rete = a.nodo = a.collante = a.slow = a.super = a.tenta = a.basso = 0;
    a.basso = false;
    if (D.f < 2) a.vita = Math.max(1, a.vita);              // non si salta nessuna forma
    a.x = cl(a.x, 380, 1540);
    D.fulmini = D.fulmini.filter((q) => {
      q.t++;
      if (q.segue && q.t > 0 && q.t < 24) q.x += cl(b.x - q.x, -9, 9);
      if (q.t === CADE) {
        s.scossa = Math.max(s.scossa, 12); s.suoni.push("botto"); effetto("polvere", q.x, 0, 1, 19);
        if (Math.abs(b.x - q.x) < 112 && !b.inv && b.vita) para(b, [104, 96, 100][D.f], b.x < q.x ? -1 : 1, q.x);
      }
      return q.t < CADE + 16;
    });
    if (!D.tras && D.f < 2 && a.vita <= SOGLIE[D.f] && !a.stordito) comincia(s);
    if (D.voce >= 0 && s.tick - D.dal > 210) D.voce = -1;
    if (D.voce < 0 && s.tick - D.dal > 760 && !estrai(s, 90)) parla(s, estrai(s, 90));
  }
  function parla(s, v) { s.dio.voce = v; s.dio.dal = s.tick; }
  function comincia(s) {
    const D = s.dio;
    D.tras = { n: D.f + 1, t: 0 }; D.car = null; D.cd = 60; D.fulmini = [];
    parla(s, 100 + D.f);
    s.proiettili = []; s.lancio = null; s.gelo = 0;
    s.giocatori.forEach((g) => { g.azione = -1; g.t = g.stordito = g.difesa = g.scatto = g.corsa = g.vx = g.tenta = g.vuole = g.rete = g.nodo = g.slow = g.andatura = g.colpito = g.combo = g.catena = 0; g.connesso = null; g.basso = false; g.preso = false; });
    s.suoni.push("super");
  }
  // durante la trasformazione il tempo e' fermo: torna true finche' dura
  function tieni(s) {
    const D = s.dio, q = D.tras;
    if (!q) return false;
    const a = s.giocatori[1], b = s.giocatori[0], t = ++q.t;
    if (b.y > 0) { b.y = Math.max(0, b.y - 16); b.vy = 0; }
    if (t === PIENO[q.n]) { D.f = q.n; a.id = ID[q.n]; s.scossa = 24; s.suoni.push("botto"); }
    if (t > 20 && t < PIENO[q.n] && t % (q.n === 2 ? 8 : 16) === 0) s.scossa = Math.max(s.scossa, q.n === 2 ? 8 : 4);
    if (t > PIENO[q.n]) {                                   // si fa largo: chi gli sta addosso viene spinto via dall'onda
      const posto = 240 + GRANDE[q.n], manca = posto - Math.abs(a.x - b.x), v = b.x < a.x ? -1 : 1;
      if (manca > 0) { const c = Math.min(26, manca); b.x += v * c; if (b.x < 210 || b.x > 1710) { b.x = cl(b.x, 210, 1710); a.x = cl(a.x - v * c, 380, 1540); } }
    }
    if (s.scossa) s.scossa--;
    if (t >= CAMBIO[q.n]) { D.tras = null; D.cd = 46; a.inv = 0; }
    return true;
  }
  // colpo preso dal boss. Se sta attaccando non molla; da fermo si puo' incalzare per qualche colpo, poi si scrolla di dosso l'avversario
  function incassa(s, a, b, prima) {
    const D = s.dio;
    b.x = prima.x; b.y = b.vy = 0;
    if (D.car || prima.azione >= 0) { b.azione = prima.azione; b.t = prima.t; b.finestra = prima.finestra; b.preso = prima.preso; b.stordito = 0; }
    else b.stordito = Math.min(b.stordito, 15);
    b.colpito = 9;
    if (b.serie >= 5) {
      b.serie = 0; b.inv = 40; b.stordito = 0; D.cd = Math.min(D.cd, 12);
      const v = a.x < b.x ? -1 : 1;
      a.x = cl(a.x + v * 230, 210, 1710); a.stordito = Math.max(a.stordito, 9); a.azione = -1; a.t = 0; a.preso = false;
      s.scossa = Math.max(s.scossa, 12); s.suoni.push("sfonda");
    }
  }
  const PELLE = 62;                                            // quanto passa dei colpi che prende: ha la pelle dura
  const forza = (s) => Math.floor(([46, 58, 62][s.difficolta - 1] * [100, 112, 124][s.dio.f]) / 100);
  function salta(s, c) {                                    // l'ingresso si puo' saltare con un colpo, dopo un attimo
    if (s.attesa > 115 && s.attesa < 85 + INGRESSO - 70 && c & 112 && !(s.giocatori[0].ultimo & 112)) s.attesa = 115;
    s.giocatori[0].ultimo = c;
  }
  const volo0 = N.flight;
  N.flight = function (p, s) {
    volo0(p, s);
    const id = s.giocatori[p.da].id;
    if (id === "nfc69" && p.k === 2 && p.j % 3 === 1) p.y = 92;         // il vortice di mezzo va basso: giu', salto, giu'
  };

  // ================================================================== immagini: colori in .jpg, trasparenza in .png; si caricano solo quando servono
  const im = {}, FOGLI = { f1: 1, f2: 1, f4: 1 };
  function carica(src, ok) { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }
  function figuraDi(n) {
    if (im[n]) return im[n].pronta ? im[n] : null;
    const q = (im[n] = { pronta: false, strati: {} });
    let a = null, b = null, resta = 2;
    const fatto = () => {
      if (--resta || !a) return;
      const c = document.createElement("canvas"); c.width = a.width; c.height = a.height;
      const x = c.getContext("2d"); x.drawImage(a, 0, 0);
      if (b) { x.globalCompositeOperation = "destination-in"; x.drawImage(b, 0, 0); }
      q.cv = c; q.pronta = true;
    };
    carica("dio/" + n + ".jpg", (i) => { a = i; fatto(); });
    carica("dio/" + n + ".png", (i) => { b = i; fatto(); });
    return null;
  }
  function strato(n, q) { const k = n + "-" + q; if (im[k] === undefined) { im[k] = null; carica("dio/" + k + ".png", (i) => { im[k] = i; }); } return im[k]; }
  // pose, nelle misure dei disegni: centro fra i piedi, suolo, altezza del corpo, mano (da dove esce il colpo), occhio, punti che luccicano
  const POSE = {
    argento: { w: 1448, h: 1086, x: 742, y: 1066, a: 1062, mano: [1275, 405], occhio: [817, 272], punti: [[795, 203], [826, 470], [700, 40], [470, 200], [905, 210], [560, 400], [960, 400], [760, 660], [365, 850], [1110, 830], [1150, 500], [590, 470]] },
    argento2: { w: 1536, h: 1024, x: 690, y: 1008, a: 1004, mano: [1400, 440], occhio: [925, 295], punti: [[903, 226], [919, 462], [817, 25], [620, 170], [985, 190], [700, 400], [860, 420], [715, 690], [230, 850], [1030, 850], [1190, 400], [1110, 610]] },
    oro: { w: 1536, h: 1024, x: 790, y: 1006, a: 1000, mano: [1435, 455], occhio: [942, 312], punti: [[923, 236], [808, 696], [831, 35], [640, 170], [1000, 200], [600, 420], [900, 500], [330, 300], [260, 886], [1262, 768], [1210, 480], [130, 640], [450, 260], [700, 330]] },
    oro2: { w: 1536, h: 1024, x: 690, y: 1008, a: 1004, mano: [1400, 440], occhio: [925, 295], punti: [[903, 226], [919, 462], [817, 25], [620, 170], [985, 190], [700, 400], [450, 330], [715, 690], [230, 850], [1030, 850], [1190, 400], [1110, 610], [330, 260], [800, 560]] },
    titano: { w: 1536, h: 1024, x: 800, y: 1008, a: 1004, mano: [1420, 640], occhio: [1065, 265], punti: [[1064, 178], [1003, 474], [970, 32], [957, 653], [326, 552], [396, 830], [1286, 832], [1133, 188], [785, 164], [1234, 657]] },
    bianco: { w: 1536, h: 1024, x: 800, y: 1008, a: 1004, mano: [1420, 640], occhio: [1020, 248], punti: [[1005, 188], [986, 462], [935, 25], [935, 650], [341, 558], [322, 845], [1290, 812], [1147, 932], [790, 100], [1070, 100]] }
  };
  const RIPOSO = ["argento", "oro", "titano", "bianco"], COLPO = ["argento2", "oro2", "titano", "bianco"], LUCE = ["rgba(255,244,200,", "rgba(255,255,226,", "rgba(255,214,206,", "rgba(255,255,255,"], BRACE = ["", "", "#ff4a1c", "#38ff62"], OCCHI = ["70,255,200", "60,255,150", "255,50,30", "60,255,110"];
  function prepara(s) {
    const l = s && s.dio ? [0, 1, 2] : s ? s.giocatori.map((g) => forma(g.id)).filter((f) => f >= 0) : [0, 1, 2];
    l.forEach((f) => { figuraDi(RIPOSO[f]); figuraDi(COLPO[f]); ["luce", "acqua", "brace"].forEach((q) => { if (q !== "brace" || f > 1) { strato(RIPOSO[f], q); strato(COLPO[f], q); } }); });
    (s && !s.dio ? [] : Object.keys(FOGLI)).forEach(figuraDi);
    Object.keys(TIRI).forEach((id) => { if (l.indexOf(forma(id)) >= 0) TIRI[id].forEach((q) => q && figuraDi(q[0])); });
    if (!s || s.dio) notte();
  }
  function visi() {                                          // i musi per le barre
    ID.forEach((id, j) => {
      carica("personaggi/" + id + "/ritratto.png", (i) => { if (!i) return; const v = N.immagini[id].parti[1], r = [[92, 18, 138], [94, 8, 138], [82, 42, 156], [84, 56, 190]][j]; v.getContext("2d").drawImage(i, r[0], r[1], r[2], r[2] * 0.94, 0, 0, 324, 294); });
    });
  }
  visi();
  let buio = null;
  function notte() { if (buio === null) { buio = false; carica("scene/c93/notte.jpg", (i) => { buio = i; }); } return buio || null; }

  // ------------------------------------------------------------------ strati di luce: l'acqua scorre, il riflesso corre sul metallo, le crepe pulsano
  let tmp = null, righe = null;
  function strisce() {                                       // acqua che cade, si ripete in altezza
    if (righe) return righe;
    righe = document.createElement("canvas"); righe.width = 128; righe.height = 256;
    const c = righe.getContext("2d");
    for (let j = 0; j < 130; j++) {
      const x = caso(j) * 128, y = caso(j + 200) * 256, l = 24 + 110 * caso(j + 400), g = c.createLinearGradient(0, y, 0, y + l), a = 0.35 + 0.65 * caso(j + 600);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.6, "rgba(255,255,255," + a + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(x, y, 1 + 2.4 * caso(j + 800), l);
      c.save(); c.translate(0, -256); c.fillRect(x, y, 1 + 2.4 * caso(j + 800), l); c.restore();
    }
    return righe;
  }
  function maschera(i) {
    if (!tmp) tmp = document.createElement("canvas");
    if (tmp.width !== i.width || tmp.height !== i.height) { tmp.width = i.width; tmp.height = i.height; }
    const x = tmp.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "copy"; x.drawImage(i, 0, 0); x.globalCompositeOperation = "source-in";
    return x;
  }
  function brilla(c, n, f, t, forte) {
    const q = POSE[n], a = c.globalAlpha;
    c.globalCompositeOperation = "lighter";
    const ac = strato(n, "acqua");
    if (ac) {
      const x = maschera(ac), v = (t * (f > 1 ? 5 : 3.4)) % 256;
      x.fillStyle = x.createPattern(strisce(), "repeat"); x.translate(0, v); x.fillRect(0, -256, ac.width, ac.height + 512); x.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = a * (f > 1 ? 0.85 : 0.7); c.drawImage(tmp, 0, 0, q.w, q.h);
    }
    const lu = strato(n, "luce");
    if (lu) {
      const giro = f === 1 ? 170 : 230, u = (t % giro) / giro, L = lu.width * 1.9, p = -lu.width * 0.6 + u * L * 1.5;
      if (p < lu.width * 1.5) {
        const x = maschera(lu), g = x.createLinearGradient(p, 0, p + lu.width * 0.34, lu.width * 0.13);
        g.addColorStop(0, LUCE[f] + "0)"); g.addColorStop(0.5, LUCE[f] + (f === 1 ? 0.95 : 0.8) + ")"); g.addColorStop(1, LUCE[f] + "0)");
        x.fillStyle = g; x.fillRect(0, 0, lu.width, lu.height);
        c.globalAlpha = a; c.drawImage(tmp, 0, 0, q.w, q.h);
      }
    }
    const br = f > 1 && strato(n, "brace");
    if (br) {
      const x = maschera(br);
      x.fillStyle = BRACE[f]; x.fillRect(0, 0, br.width, br.height);
      c.globalAlpha = a * cl(0.45 + 0.4 * Math.sin(t * 0.085) + forte * 0.6);
      c.drawImage(tmp, 0, 0, q.w, q.h);
      if (forte > 0.05) [[545, 610], [1420, 640]].forEach((m) => alone(c, m[0], m[1], 260, f > 2 ? "70,255,110" : "255,70,20", 0.55 * forte * a));
    }
    // occhi accesi
    const o = 0.55 + 0.25 * Math.sin(t * 0.11) + 0.5 * forte;
    alone(c, q.occhio[0], q.occhio[1], 46, OCCHI[f], cl(o) * a);
    // stelline sui punti che luccicano, una alla volta
    q.punti.forEach((m, j) => {
      const e = (t + j * 37) % (q.punti.length * 26);
      if (e > 24) return;
      const k = Math.sin((PI * e) / 24), r = (f === 1 ? 62 : 46) * k;
      c.globalAlpha = a * k; c.fillStyle = f > 2 ? "#e6ffee" : f > 1 ? "#ffe2da" : "#fffdf0";
      c.beginPath();
      for (let z = 0; z < 8; z++) { const g = (z * PI) / 4 + e * 0.02, l = z % 2 ? r * 0.12 : r; c.lineTo(m[0] + Math.cos(g) * l, m[1] + Math.sin(g) * l); }
      c.closePath(); c.fill();
    });
    c.globalAlpha = a; c.globalCompositeOperation = "source-over";
  }
  function alone(c, x, y, r, rgb, a) {
    if (a <= 0.01) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r), p = c.globalAlpha;
    g.addColorStop(0, "rgba(" + rgb + "," + cl(a) + ")"); g.addColorStop(0.35, "rgba(" + rgb + "," + cl(a) * 0.4 + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = p;
  }

  // ================================================================== la figura
  const ALTO = { nfc68: 500, nfc69: 500, nfc70: 540, nfc71: 540 }, ALTO_BOSS = [690, 720, 850];
  const mano = [null, null];
  function posa(c, n, f, x, y, q, verso, op, t) {            // op: sx sy giro trema forte alfa ombra
    const P = POSE[n], F = figuraDi(n);
    if (!F) return false;
    c.save();
    c.globalAlpha *= op.alfa === undefined ? 1 : op.alfa;
    c.translate(x, y); c.scale(verso, 1); c.rotate(op.giro || 0); c.scale(q * (op.sx || 1), q * (op.sy || 1)); c.translate(-P.x, -P.y);
    c.drawImage(F.cv, 0, 0, P.w, P.h);
    if (op.lampo > 0) { c.globalCompositeOperation = "lighter"; const a = c.globalAlpha; c.globalAlpha = a * cl(op.lampo); c.drawImage(F.cv, 0, 0, P.w, P.h); c.globalAlpha = a; c.globalCompositeOperation = "source-over"; }
    if (!op.piatta) brilla(c, n, f, t, op.forte || 0);
    c.restore();
    return true;
  }
  function gorgo(c, x, y, r, t, col, a) {                    // acqua che gira sotto ai piedi mentre scivola: niente passi che slittano
    if (a <= 0.02) return;
    c.save(); c.translate(x, y); c.scale(1, 0.17); c.globalAlpha *= a; c.lineCap = "round";
    for (let j = 0; j < 9; j++) {
      const b = t * (0.1 + 0.012 * j) + j * 1.7, k = r * (0.42 + 0.075 * j);
      c.lineWidth = 16 - j; c.strokeStyle = j % 3 ? col : "#ffffff"; c.beginPath(); c.arc(0, 0, k, b, b + 1.5 + 0.5 * Math.sin(j)); c.stroke();
    }
    c.restore();
  }
  const COL = ["#58d8c0", "#ffd860", "#ff5a3a", "#8affae"];
  function figura(c, s, g, n) {
    const f = forma(g.id), boss = s.dio && n === 1, k = g.azione, m = k >= 0 ? N.tempi[g.id][k] : null, t = s.tick + n * 41, D = s.dio, car = boss && D.car;
    let pulse = 0, prima = 0;
    if (m) {
      m.attive.forEach((w) => { const pre = Math.min(w[0], 8), post = Math.max(1, Math.min(m.fine - w[1] + 1, k > 1 ? 16 : 9)); pulse = Math.max(pulse, dolce((g.t - w[0] + pre) / pre) * dolce((w[1] - 1 + post - g.t) / post)); });
      prima = Math.sin(PI * cl(g.t / m.attive[0][0]));
    } else if (car) prima = dolce(car.t / Math.max(8, car.fine * 0.6));
    const ko = !g.vita && (s.fase === "esito" || s.fase === "fine") ? cl((121 - (s.fase === "fine" ? 0 : s.attesa)) / (boss ? 100 : 45)) : 0;
    const lancia = (m && k > 1) || (car && car.k > 1), nome = (lancia ? COLPO : RIPOSO)[f], P = POSE[nome], alto = boss ? ALTO_BOSS[D.f] : ALTO[g.id], q = alto / P.a;
    const muove = (g.andatura || 0) / 6, giu = (g.piega || 0) / 6, hit = (g.colpito || 0) / 11, v = g.verso, tit = f > 1, gr = boss ? 1.4 : 1;
    const respiro = Math.sin(t * (tit ? 0.05 : 0.065));
    let x = g.x, y = N.terra - g.y, giro = 0, sx = 1, sy = 1 + 0.008 * respiro, forte = Math.max(pulse, prima * 0.8);
    if (tit) y -= Math.abs(Math.sin(((g.passi || 0) * PI) / 60)) * 15 * muove * gr;
    else y -= (7 + 5 * Math.sin(t * 0.06)) * muove * gr;
    if (k === 0) { x += v * (74 * pulse - 26 * prima * (1 - pulse)) * gr; giro = 0.09 * pulse - 0.05 * prima * (1 - pulse); }
    else if (k === 1) {
      if (tit) { y -= 60 * prima * (1 - pulse) * gr; sy *= 1 - 0.05 * pulse; giro = -0.05 * prima * (1 - pulse); }
      else { x += v * (54 * pulse - 20 * prima * (1 - pulse)) * gr; giro = -0.07 * pulse; }
    } else if (lancia) { x += v * (26 * pulse - 18 * prima * (1 - pulse)) * gr; giro = tit ? 0.05 * pulse - 0.04 * prima * (1 - pulse) : 0.02 * pulse; }
    if (car && car.k === 5) giro -= 0.05 * prima;
    if (giu) { sy *= 1 - 0.17 * giu; sx *= 1 + 0.05 * giu; }
    if (g.guardia) giro -= 0.05 * (g.guardia / 6);
    if (hit) { giro -= 0.07 * hit; x -= v * 10 * hit; }
    if (g.vita && s.gelo && hit > 0.6) x += t % 2 ? 5 : -5;
    if (g.y > 0 && !ko) giro += 0.05;
    if (g.ballo) giro += g.ballo;
    // chi e' stato afferrato o lanciato segue comunque il punto deciso dalla regia
    if (!g.senzaOmbra) { c.save(); c.globalAlpha *= 0.45; c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(x, N.terra + 3, P.w * q * 0.36, 24 * gr, 0, 0, 7); c.fill(); c.restore(); }
    if (ko) {
      if (boss) {                                             // si scioglie nell'acqua da cui e' venuto
        const u = dolce(ko);
        gorgo(c, x, N.terra + 4, 460, t, COL[f], cl(ko * 3) * (1 - cl((ko - 0.85) / 0.15)));
        c.save(); c.beginPath(); c.rect(-200, -400, 2400, N.terra + 408); c.clip();
        posa(c, nome, f, x + 8 * Math.sin(t * 0.8) * (1 - u), y + alto * 1.02 * u, q, v, { alfa: 1 - 0.55 * u, lampo: 0.6 * u, forte: 1 - u, giro: 0.06 * Math.sin(t * 0.1) * u }, t);
        c.restore();
        schizzi(c, x, N.terra, 520, t, COL[f], 1 - u);
        return;
      }
      const u = dolce(ko);
      posa(c, nome, f, x - v * 40 * u, y - 60 * u, q, v, { giro: -1.45 * u, piatta: ko > 0.9 }, t);
      return;
    }
    if (!tit) gorgo(c, x, N.terra - g.y + 4, (boss ? 330 : 230), t, COL[f], 0.85 * muove * (g.y ? 0 : 1));
    if (k === 1 && !tit) onda(c, x, y, v, pulse, gr, t, f);
    const ok = posa(c, nome, f, x, y, q, v, { sx, sy, giro, forte, lampo: hit > 0.5 ? 0.35 * hit : boss && car ? 0.12 * prima * (1 + Math.sin(t * 0.7)) : 0 }, t);
    if (!ok) return;
    // sfera che cresce sulla mano mentre carica: si vede cosa sta per arrivare
    const mx = x + v * (P.mano[0] - P.x) * q, my = y - (P.y - P.mano[1]) * q;
    mano[n] = [mx, N.terra - my];
    if (lancia && !pulse) {
      c.save(); c.globalCompositeOperation = "lighter";
      const r = (40 + 110 * prima) * gr * (0.9 + 0.1 * Math.sin(t * 0.9));
      alone(c, mx, my, r * 1.5, OCCHI[f], 0.5 * prima); alone(c, mx, my, r * 0.6, "255,255,255", 0.8 * prima);
      c.restore();
    }
    if (tit && k === 1 && pulse > 0.1) schianto(c, x + v * 190 * gr, pulse, gr, t, f);
  }
  function onda(c, x, y, v, p, gr, t, f) {                    // il calcio: una falce d'acqua bassa davanti ai piedi
    const F = figuraDi(f ? "c-onda" : "c-lama");
    if (!F || p < 0.05) return;
    c.save(); c.globalAlpha *= p; c.translate(x + v * (150 + 150 * p) * gr, y - 96 * gr); c.scale(v * gr, gr); c.rotate(0.12 * Math.sin(t * 0.5)); c.drawImage(F.cv, -190, -105, 380, 210); c.restore();
  }
  function schianto(c, x, p, gr, t, f) {
    c.save(); c.globalAlpha *= p; c.strokeStyle = BRACE[f]; c.lineWidth = 9; c.lineJoin = "round";
    for (let j = 0; j < 7; j++) { const a = (j / 6 - 0.5) * 2.6; c.beginPath(); c.moveTo(x, N.terra + 6); c.lineTo(x + 130 * gr * a, N.terra + 14 - 10 * (j % 2)); c.lineTo(x + 240 * gr * a, N.terra + 4 + 16 * (j % 3)); c.stroke(); }
    c.restore(); schizzi(c, x, N.terra, 260 * gr, t, "#c9b8b0", p);
  }
  function schizzi(c, x, y, largo, t, col, a) {
    if (a <= 0.02) return;
    c.save(); c.globalAlpha *= a; c.fillStyle = col;
    for (let j = 0; j < 26; j++) { const e = (t + caso(j) * 34) % 34, w = (caso(j + 50) - 0.5) * largo * (0.6 + e / 40), h = e * (9 + 10 * caso(j + 90)) - 0.42 * e * e; c.beginPath(); c.arc(x + w, y - Math.max(0, h), 4 + 7 * caso(j + 7), 0, 7); c.fill(); }
    c.restore();
  }

  // ================================================================== colpi in volo: [figura, larghezza, dove sta la testa 0..1, giri]
  const TIRI = {
    nfc68: [null, null, ["c-vortice", 430, 0.8], ["c-lama", 330, 0.86], ["c-drago", 720, 0.8]],
    nfc69: [null, null, ["c-vortice", 360, 0.8], ["c-onda", 470, 0.86], ["c-drago", 640, 0.8]],
    nfc70: [null, null, ["c-demone", 480, 0.8], ["c-falce", 640, 0.9], ["c-maglio", 620, 0.74]]
  };
  TIRI.nfc71 = TIRI.nfc70;
  const sparo0 = N.sparo;
  N.sparo = function (c, d, t, j, grande, mossa) {
    const l = d && TIRI[d.id], q = l && l[mossa || (grande ? 4 : 2)];
    if (!q) return sparo0(c, d, t, j, grande, mossa);
    const F = figuraDi(q[0]);
    if (!F) return;
    const nasce = dolce(t / 7), k = (0.45 + 0.55 * nasce) * scala, w = q[1] * k, h = (w * F.cv.height) / F.cv.width, batte = 1 + 0.035 * Math.sin(t * 0.55 + j), su = 5 * Math.sin(t * 0.33 + j);
    c.save(); c.globalAlpha *= cl(0.3 + nasce); c.translate(0, su);
    c.drawImage(F.cv, -w * q[2], (-h * batte) / 2, w, h * batte);
    c.globalCompositeOperation = "lighter"; c.globalAlpha *= 0.28 + 0.18 * Math.sin(t * 0.8);
    c.drawImage(F.cv, -w * q[2], (-h * batte) / 2, w, h * batte);
    alone(c, 0, 0, h * 0.75, OCCHI[forma(d.id)], 0.45);
    c.restore();
  };
  let scala = 1;
  const tiri0 = N.regiaTiri;
  N.regiaTiri = function (c, s) {
    if (s.dio && N.manoVista) N.manoVista[1] = mano[1];
    if (!s.dio) { s.giocatori.forEach((g, n) => { if (forma(g.id) >= 0 && N.manoVista) N.manoVista[n] = mano[n]; }); return tiri0(c, s); }
    const a = s.proiettili.filter((p) => p.da === 1), b = s.proiettili.filter((p) => p.da !== 1);
    if (b.length) tiri0(c, Object.assign({}, s, { proiettili: b }));
    if (a.length) { scala = [1.35, 1.35, 1.5][s.dio.f]; tiri0(c, Object.assign({}, s, { proiettili: a })); scala = 1; }
  };

  // ================================================================== il tempio
  const CASCATE = [[190, 250, 354, 592], [308, 360, 394, 590], [430, 472, 424, 590], [1208, 1260, 420, 586], [648, 1022, 478, 516], [590, 1082, 520, 558], [530, 1132, 562, 604], [462, 1192, 610, 656]];
  let giorno = null;
  const eclisse = (s) => { const D = s.dio; if (!D) return s.giocatori.some((g) => forma(g.id) > 1) ? 1 : 0; if (D.tras && D.tras.n === 2) return D.tras.t >= 84 ? 1 : 0; return D.f === 2 ? 1 : 0; };
  const penombra = (s) => { const q = s.dio && s.dio.tras; return q && q.n === 2 ? 0.94 * dolce((q.t - 24) / 50) * (1 - dolce((q.t - 104) / 62)) : 0; };
  const fondo0 = N.fondale;
  N.fondale = function (c, s, p) {
    if (s.scena !== "c93") return fondo0(c, s, p);
    const nero = eclisse(s), t = s.tick, k = W / 1672;
    if (giorno === null) { giorno = false; carica("scene/c93/arena.jpg", (i) => { giorno = i; }); }
    const i = nero ? notte() : giorno;
    c.fillStyle = "#101018"; c.fillRect(0, 0, W, 1080);
    if (i) c.drawImage(i, 0, 0, W, 941 * k); else if (nero && giorno) c.drawImage(giorno, 0, 0, W, 941 * k);
    c.save(); c.scale(k, k);
    c.globalCompositeOperation = "lighter";
    // cascate che scorrono
    const m = c.createPattern(strisce(), "repeat");
    CASCATE.forEach((q, j) => { c.save(); c.beginPath(); c.rect(q[0], q[2], q[1] - q[0], q[3] - q[2]); c.clip(); c.globalAlpha = nero ? 0.2 : 0.26; const v = (t * (j < 4 ? 5 : 3.2) + j * 40) % 256; c.translate(0, v); c.fillStyle = m; c.fillRect(q[0], q[2] - 256, q[1] - q[0], q[3] - q[2] + 256); c.restore(); });
    // luccichii sullo stagno e sul pavimento bagnato
    for (let j = 0; j < 34; j++) {
      const e = (t + j * 23) % 90, a = Math.sin((PI * e) / 90), basso = j % 3 === 0, x = basso ? 120 + caso(j + Math.floor((t + j * 23) / 90) * 7) * 1430 : (j % 2 ? 130 + 330 * caso(j * 3) : 1250 + 300 * caso(j * 3)), y = basso ? 700 + 150 * caso(j * 5) : 600 + 76 * caso(j * 5);
      c.globalAlpha = 0.5 * a; c.fillStyle = nero ? (j % 4 ? "#a8b4d8" : "#ff4a3a") : "#fff2c0"; c.fillRect(x - 16 * a, y, 32 * a, 2.4);
    }
    // sole che respira, o corona dell'eclissi e lampi
    if (nero) {
      alone(c, 1386, 78, 190 + 26 * Math.sin(t * 0.06), "255,30,20", 0.5 + 0.16 * Math.sin(t * 0.09));
      const n = Math.floor(t / 190), e = t % 190;
      if (e < 14) { c.globalAlpha = 1; saetta(c, 200 + 1250 * caso(n * 3), -10, 260 + 1150 * caso(n * 3 + 1), 330, n, "#ff5a4a", 5, 1 - e / 14); c.globalAlpha = 0.16 * (1 - e / 14); c.fillStyle = "#c0c8ff"; c.fillRect(0, 0, 1672, 941); }
      [[681, 226], [725, 190], [776, 160], [836, 122], [897, 160], [947, 190], [991, 226]].forEach((q, j) => alone(c, q[0], q[1], 34, "255,40,40", 0.5 + 0.4 * Math.sin(t * 0.07 + j)));
    } else {
      alone(c, 1409, 98, 220 + 18 * Math.sin(t * 0.04), "255,220,130", 0.42);
      [[681, 226], [725, 190], [776, 160], [836, 122], [897, 160], [947, 190], [991, 226]].forEach((q, j) => alone(c, q[0], q[1], 30, "60,255,160", 0.35 + 0.35 * Math.sin(t * 0.06 + j)));
    }
    c.restore();
    const b = penombra(s);
    if (b > 0) { c.save(); c.globalAlpha = b; c.fillStyle = "#04020a"; c.fillRect(-60, -60, 2040, 1200); c.restore(); }
  };
  function saetta(c, x1, y1, x2, y2, seme, col, w, a) {
    const p = [], n = 12;
    for (let j = 0; j <= n; j++) { const u = j / n; p.push([x1 + (x2 - x1) * u + (j && j < n ? (caso(seme * 13 + j) - 0.5) * 90 : 0), y1 + (y2 - y1) * u]); }
    c.save(); c.lineJoin = c.lineCap = "round";
    [[w * 4.5, col, 0.28], [w * 2, col, 0.7], [w * 0.8, "#ffffff", 1]].forEach((q) => { c.globalAlpha = a * q[2]; c.strokeStyle = q[1]; c.lineWidth = q[0]; c.beginPath(); p.forEach((v) => c.lineTo(v[0], v[1])); c.stroke(); });
    for (let j = 2; j < n; j += 3) { const s = caso(seme + j) > 0.5 ? 1 : -1; c.globalAlpha = a * 0.7; c.lineWidth = w * 0.7; c.strokeStyle = col; c.beginPath(); c.moveTo(p[j][0], p[j][1]); c.lineTo(p[j][0] + 60 * s, p[j][1] + 60); c.lineTo(p[j][0] + 80 * s, p[j][1] + 130); c.stroke(); }
    c.restore();
  }

  // ================================================================== ingresso, trasformazioni, fulmini
  function cella(c, n, j, x, y, q, verso, a, nera) {        // fotogramma j del foglio n, piedi in (x, y)
    const F = figuraDi(n);
    if (!F || a <= 0.01) return;
    j = cl(Math.floor(j), 0, 23);
    const r = Math.floor(j / 6), y0 = n === "f4" ? [4, 262, 518, 773][r] : r * 256, al = n === "f4" ? [256, 255, 254, 244][r] : 256, su = n === "f4" ? 4 - al : -243;
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(verso * q, q);
    if (nera) {
      if (!tmp) tmp = document.createElement("canvas");
      if (tmp.width !== 256 || tmp.height !== 256) { tmp.width = tmp.height = 256; }
      const z = tmp.getContext("2d"); z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = 1; z.globalCompositeOperation = "copy"; z.drawImage(F.cv, (j % 6) * 256, y0, 256, al, 0, 0, 256, al); z.globalCompositeOperation = "source-atop"; z.fillStyle = "rgba(8,4,12," + nera + ")"; z.fillRect(0, 0, 256, 256);
      c.drawImage(tmp, -128, su, 256, 256);
    } else c.drawImage(F.cv, (j % 6) * 256, y0, 256, al, -128, su, 256, al);
    c.restore();
  }
  function ingresso(c, s, g) {
    const t = 85 + INGRESSO - s.attesa, T = s.tick;
    if (s.attesa <= 85) return figura(c, s, g, 1);
    if (t < 170) {                                            // risveglio: esce dalla vasca davanti al trono
      const j = t / 7.2; schizzi(c, 960, 800, 360, T, COL[0], 0.6 * cl(t / 30));
      cella(c, "f1", j, 960, 806, 1.3, -1, 1); return;
    }
    if (t < 330) {                                            // ascensione: sale nell'aura d'oro e viene avanti
      const u = (t - 170) / 160, e = dolce(u), x = 960 + 180 * e, y = 806 + 40 * e, q = 1.3 + 0.75 * e;
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, x, y - 150 * q, 520 * q * 0.6, "255,210,90", 0.55 * u); c.restore();
      if (t % 26 < 7) saetta(c, x + (caso(Math.floor(t / 26)) - 0.5) * 900, -20, x + (caso(Math.floor(t / 26) + 9) - 0.5) * 300, y - 120, Math.floor(t / 26), "#ffd860", 6, 1 - (t % 26) / 7);
      cella(c, "f2", u * 23.9, x, y, q, -1, 1); return;
    }
    if (t < 470) {                                            // discesa: torna in guardia davanti all'altro
      const u = (t - 330) / 140, e = dolce(u), x = 1140 + (g.x - 1140) * e, y = 846 + (N.terra - 846) * e, q = 2.05 + 1.05 * e;
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, x, y - 150 * q, 300 * q, "255,210,90", 0.5 + 0.5 * dolce((t - 440) / 26)); c.restore();
      gorgo(c, x, y + 6, 420 * e, T, COL[0], e);
      cella(c, "f2", 23.9 * (1 - u), x, y, q, -1, 1);
      bagliore(c, "#fffbe0", 0.94 * dolce((t - 448) / 21));   // lo scambio fra il piccolo e il grande succede dentro al lampo
      return;
    }
    const e = cl((t - 470) / 26);
    figura(c, s, g, 1);
    schizzi(c, g.x, N.terra, 900, T, COL[0], 1 - e);
    bagliore(c, "#fffbe0", 0.94 * (1 - e));
  }
  function bagliore(c, col, a) { if (a <= 0.01) return; c.save(); c.globalAlpha = cl(a); c.fillStyle = col; c.fillRect(-60, -60, 2040, 1200); c.restore(); }
  const prova = {};                                           // tele di lavoro delle trasformazioni
  function tela(k, w, h) { let q = prova[k]; if (!q) q = prova[k] = document.createElement("canvas"); if (q.width !== w || q.height !== h) { q.width = w; q.height = h; } const x = q.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, w, h); return x; }
  function trasforma(c, s, g) {
    const q = s.dio.tras, t = q.t, T = s.tick, v = g.verso, x = g.x + (t < PIENO[q.n] ? 7 * Math.sin(T * 1.7) * cl(t / 40) : 0), y = N.terra;
    if (q.n === 1) {                                          // l'oro sale dalle mani e copre il pelo
      const k = (ALTO_BOSS[0] + (ALTO_BOSS[1] - ALTO_BOSS[0]) * dolce(t / 110)) / 1004, P = POSE.argento2, A = figuraDi("argento2"), O = figuraDi("oro2"), u = dolce((t - 26) / 52);
      if (!A || !O) return figura(c, s, g, 1);
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, x, y - 360, 760, "255,200,70", 0.6 * cl(t / 50) * (1 - cl((t - 100) / 30))); c.restore();
      if (t > 104) { figura(c, s, g, 1); }
      const a = 1 - cl((t - 104) / 14);
      if (a > 0) {
        c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(v * k, k); c.translate(-P.x, -P.y);
        c.drawImage(A.cv, 0, 0, P.w, P.h);
        if (u > 0) {
          const z = tela("oro", 768, 512); z.scale(0.5, 0.5);
          [[1400, 310], [1345, 590]].forEach((m) => { const r = 60 + 1560 * u, h = z.createRadialGradient(m[0], m[1], Math.max(0, r - 130), m[0], m[1], r); h.addColorStop(0, "#fff"); h.addColorStop(1, "rgba(255,255,255,0)"); z.fillStyle = h; z.beginPath(); z.arc(m[0], m[1], r, 0, 7); z.fill(); });
          z.globalCompositeOperation = "source-in"; z.drawImage(O.cv, 0, 0, P.w, P.h);
          c.drawImage(prova.oro, 0, 0, P.w, P.h);
          if (u < 1) {                                        // il bordo dell'oro che avanza e' incandescente
            const w = tela("bordo", 768, 512); w.scale(0.5, 0.5);
            [[1400, 310], [1345, 590]].forEach((m) => { const r = 30 + 1560 * u, h = w.createRadialGradient(m[0], m[1], Math.max(0, r - 150), m[0], m[1], r + 60); h.addColorStop(0, "rgba(255,220,120,0)"); h.addColorStop(0.7, "rgba(255,238,170,.85)"); h.addColorStop(1, "rgba(255,238,170,0)"); w.fillStyle = h; w.beginPath(); w.arc(m[0], m[1], r + 60, 0, 7); w.fill(); });
            w.globalCompositeOperation = "destination-in"; w.drawImage(A.cv, 0, 0, P.w, P.h);
            c.globalCompositeOperation = "lighter"; c.drawImage(prova.bordo, 0, 0, P.w, P.h); c.globalCompositeOperation = "source-over";
          }
        }
        [[1400, 310], [1345, 590]].forEach((m) => { c.globalCompositeOperation = "lighter"; alone(c, m[0], m[1], 260 + 40 * Math.sin(T * 0.6), "255,220,110", cl(t / 26)); });
        c.restore();
      }
      if (t % 18 < 6 && t < 100) saetta(c, x + (caso(t - (t % 18)) - 0.5) * 700, -20, x + (caso(t - (t % 18) + 3) - 0.5) * 260, y - 500, t - (t % 18), "#ffd860", 7, 1 - (t % 18) / 6);
      const l = 1 - Math.abs(t - PIENO[1]) / 12;
      if (l > 0) { c.save(); c.globalAlpha = 0.75 * l; c.fillStyle = "#fff6cc"; c.fillRect(-60, -60, 2040, 1200); c.restore(); }
      return;
    }
    // dall'oro al titano: l'eclissi copre tutto, si vede solo la sagoma che cresce con le crepe accese, poi torna la luce
    const buio2 = penombra(s) / 0.94, F = figuraDi("titano");
    if (t < 54) {
      const k = 1 + 0.02 * Math.sin(T * 1.1), a = t < 54 ? 1 : 0;
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, x, y - 380, 720, "255,40,20", 0.7 * cl(t / 40)); c.restore();
      if (a > 0) { c.save(); c.globalAlpha *= a; posa(c, "oro2", 1, x, y, (ALTO_BOSS[1] / 1004) * k, v, { forte: 1, lampo: 0.3 * cl(t / 40) }, T); c.restore(); }
      bagliore(c, "#ff5a30", 0.92 * dolce((t - 40) / 14) * (t < 54 ? 1 : 0));
    } else if (t < 116) {
      const u = (t - 54) / 62;
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, x, y - 430, 900 + 160 * u, "255,46,20", 0.95); alone(c, x, y - 430, 560, "255,120,60", 0.5 + 0.2 * Math.sin(T * 0.5)); c.restore();
      cella(c, "f4", 7 + 12 * u, x, y, 5.0 - 1.15 * dolce(u), v, 1, 0.9);
    }
    if (t >= 54 && t < 68) bagliore(c, "#ff5a30", 0.92 * (1 - (t - 54) / 14));
    if (t >= 116 && F) {
      const u = dolce((t - 114) / 50), P = POSE.titano, k = (ALTO_BOSS[2] / P.a) * (0.9 + 0.1 * esce((t - 112) / 36) + 0.03 * Math.sin(cl((t - 118) / 26) * PI));
      const z = tela("tit", 768, 512); z.scale(0.5, 0.5); z.drawImage(F.cv, 0, 0, P.w, P.h); z.globalCompositeOperation = "source-atop"; z.fillStyle = "rgba(6,3,10," + 0.93 * (1 - u) + ")"; z.fillRect(0, 0, P.w, P.h);
      c.save(); c.globalAlpha *= 1; c.translate(x, y); c.scale(v * k, k); c.translate(-P.x, -P.y);
      c.drawImage(u < 1 ? prova.tit : F.cv, 0, 0, P.w, P.h); brilla(c, "titano", 2, T, 1 - 0.7 * cl((t - 150) / 30)); c.restore();
      schizzi(c, x, N.terra, 1100, T, "#b8c4d8", 1 - cl((t - 118) / 40));
    }
    if (t % 14 < 5 && t > 40 && t < 160) saetta(c, x + (caso(t - (t % 14)) - 0.5) * 1100, -20, x + (caso(t - (t % 14) + 3) - 0.5) * 700, y - 60, t - (t % 14), "#ff3a2a", 8, 1 - (t % 14) / 5);
    const l = 1.2 - Math.abs(t - PIENO[2]) / 10;
    if (l > 0) { c.save(); c.globalAlpha = 0.9 * cl(l); c.fillStyle = "#ff3a24"; c.fillRect(-60, -60, 2040, 1200); c.restore(); }
  }
  function segni(c, s) {                                      // dove cade il fulmine, un secondo prima
    s.dio.fulmini.forEach((q) => {
      if (q.t < 0 || q.t >= CADE) return;
      const u = q.t / CADE, col = ["90,240,255", "255,214,70", "255,50,30"][s.dio.f];
      c.save(); c.translate(q.x, N.terra + 6); c.scale(1, 0.24);
      c.lineWidth = 12; c.strokeStyle = "rgba(" + col + "," + (0.5 + 0.5 * Math.sin(s.tick * (0.3 + u * 0.8))) + ")"; c.beginPath(); c.arc(0, 0, 118, 0, 7); c.stroke();
      c.fillStyle = "rgba(" + col + "," + (0.12 + 0.4 * u) + ")"; c.beginPath(); c.arc(0, 0, 118 * u, 0, 7); c.fill(); c.restore();
      c.save(); c.globalCompositeOperation = "lighter"; const g = c.createLinearGradient(0, 0, 0, N.terra); g.addColorStop(0, "rgba(" + col + "," + 0.34 * u + ")"); g.addColorStop(1, "rgba(" + col + ",0)"); c.fillStyle = g; c.fillRect(q.x - 60, 0, 120, N.terra); c.restore();
    });
  }
  function cadute(c, s) {
    s.dio.fulmini.forEach((q) => {
      if (q.t < CADE) return;
      const e = q.t - CADE, a = 1 - e / 16, col = ["#5af0ff", "#ffd646", "#ff3a24"][s.dio.f];
      for (let j = 0; j < 2; j++) saetta(c, q.x + (j - 0.5) * 120, -30, q.x, N.terra, q.x + j * 5 + (e >> 2), col, 13, a);
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, q.x, N.terra - 30, 300, ["90,240,255", "255,214,70", "255,60,30"][s.dio.f], a); c.restore();
      if (e < 4) { c.save(); c.globalAlpha = 0.22; c.fillStyle = "#fff"; c.fillRect(-60, -60, 2040, 1200); c.restore(); }
    });
  }

  // ================================================================== quello che dice
  const VOCI = {
    ingresso: ["Te vol un fià de aqua?", "Mi so el prinsipio, a fine, e tuto queo che ghe sta in mezo!"],
    cambio: ["Desso me rabio. Vara che robe: tuto oro coeà!", "TE LA GA VUESTA! Desso te fasso veder el Sile co ghe gira mae!"],
    mai: [
      ["Come te go fato, te desfo!", "Prega el to dio... ah no, che so mi!", "In ostaria i me nomina tuto el dì, e mai par far del ben!", "Te gaeo batezà co l'aqua dei folpi?", "Go fato el mondo in sie dì. Ti in do minuti, e se vede!", "Inzenocite, che cussì te si za a mezo!", "Mi segno tuto: anca queo che te ga dito co te ga pestà el deo!", "Aqua santa? Questa xe del Sile, bevi e tasi!"],
      ["Parché o digo mi, e basta!", "Te dò un stramuson che el muro te ne dà n'altro!", "Varda e no tocar, che po' resta e diate!", "El mona sa tuto. Mi de più!", "A tera a xe mia: ti te si in afito!", "Credito che i schei cressa sui alberi? Mi sì!", "Un miracoeo? Co te sta in pie xe za tanto!"],
      ["Desso tiro fora a savata!", "Va via, prima che te copo!", "Te poi pianzar anca in greco!", "Te si inutie come el paltan!", "Mejo che te scampi co tute e gambe che te ga!", "Vara che te riva na man roversa!", "No xe l'apocaisse: xe che me go svejà storto!", "Mi el Piave o bevo a coeasion!"]
    ]
  };
  function detto(s) {
    const D = s.dio;
    if (s.fase === "round") { const t = 85 + INGRESSO - s.attesa; return t > 96 && t < 170 ? [VOCI.ingresso[0], (t - 96) / 74, 1] : t > 352 && t < 520 ? [VOCI.ingresso[1], (t - 352) / 168, 1] : null; }
    if (D.voce < 0 || !s.giocatori[1].vita) return null;
    const e = s.tick - D.dal, dura = D.voce >= 100 ? 130 : 200;
    if (e > dura) return null;
    const l = VOCI.mai[D.f];
    return [D.voce >= 100 ? VOCI.cambio[D.voce - 100] : l[D.voce % l.length], e / dura, D.voce >= 100 ? 1 : 0];
  }
  function fumetto(c, s) {
    const q = detto(s);
    if (!q) return;
    const g = s.giocatori[1], a = cl(q[1] * 9) * cl((1 - q[1]) * 9), corpo = q[2] ? 50 : 40, max = q[2] ? 900 : 620, col = ["#58d8c0", "#ffc72e", "#ff3a24"][s.dio.f];
    c.save(); c.font = "italic 900 " + corpo + "px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const r = [""];
    q[0].split(" ").forEach((p) => { const u = r[r.length - 1]; if (u && c.measureText(u + " " + p).width > max) r.push(p); else r[r.length - 1] = u ? u + " " + p : p; });
    const w = Math.max.apply(null, r.map((x) => c.measureText(x).width)) + 64, h = r.length * (corpo + 6) + 34, x = q[2] ? (s.fase === "round" ? 640 : 960) : cl(g.x - 420, w / 2 + 40, 1880 - w / 2), y = q[2] ? 262 : 268, k = 0.8 + 0.2 * esce(q[1] * 9);
    c.globalAlpha = a; c.translate(x, y); c.scale(k, k); c.rotate(-0.012);
    c.beginPath(); c.moveTo(-w / 2 + 24, -h / 2); c.arcTo(w / 2, -h / 2, w / 2, h / 2, 24); c.arcTo(w / 2, h / 2, -w / 2, h / 2, 24); c.arcTo(-w / 2, h / 2, -w / 2, -h / 2, 24); c.arcTo(-w / 2, -h / 2, w / 2, -h / 2, 24); c.closePath();
    c.save(); c.translate(8, 10); c.fillStyle = col; c.fill(); c.restore(); c.fillStyle = "#14101f"; c.fill(); c.lineWidth = 6; c.strokeStyle = col; c.stroke();
    c.fillStyle = s.dio.f === 1 ? "#fff0b8" : s.dio.f ? "#ffe0d8" : "#eafffa"; r.forEach((z, j) => c.fillText(z, 0, (j - (r.length - 1) / 2) * (corpo + 6) + 2));
    c.restore();
  }

  // ================================================================== barra della vita: tre tratti, uno per forma
  const vista = { v: VITA, t: 0, p: -1 };
  function barra(c, s) {
    const g = s.giocatori[1], D = s.dio, X0 = 1082, L = 652, x1 = X0 + L, col = ["#58d8c0", "#ffd23c", "#ff3a24"][D.f];
    if (vista.p !== s.partita || s.tick < vista.t || s.tick - vista.t > 200) { vista.p = s.partita; vista.v = g.vita; vista.t = s.tick; }
    if (s.tick !== vista.t) { if (vista.v > g.vita) vista.v = Math.max(g.vita, vista.v - 9 * Math.min(6, s.tick - vista.t)); vista.t = s.tick; }
    const w = (v) => (L * v) / VITA, trema = g.colpito > 5 ? (s.tick % 2 ? 4 : -4) : 0;
    c.save(); c.translate(trema, 0);
    c.fillStyle = "#0d0a18"; c.fillRect(X0 - 10, 72, L + 20, 56); c.strokeStyle = col; c.lineWidth = 4; c.strokeRect(X0 - 10, 72, L + 20, 56);
    c.fillStyle = "#2a1626"; c.fillRect(X0, 82, L, 36);
    c.fillStyle = "#fff4f0"; c.fillRect(X0, 82, w(vista.v), 36);
    [["#0d6e60", "#7ff5de", 1800, 3000], ["#a86a08", "#ffe27a", 1200, 1800], ["#8a0c10", "#ff6a4a", 0, 1200]].forEach((q) => { const a = Math.min(g.vita, q[3]); if (a <= q[2]) return; const h = c.createLinearGradient(0, 82, 0, 118); h.addColorStop(0, q[1]); h.addColorStop(1, q[0]); c.fillStyle = h; c.fillRect(X0 + w(q[2]), 82, w(a - q[2]), 36); });
    c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(X0, 84, w(g.vita), 8);
    c.fillStyle = "#0d0a18"; [1200, 1800].forEach((v) => { c.fillRect(X0 + w(v) - 3, 78, 6, 44); });
    c.beginPath(); c.arc(1813, 108, 84, 0, 7); c.fillStyle = "#0d0a18"; c.fill();
    c.save(); c.beginPath(); c.arc(1813, 108, 75, 0, 7); c.fillStyle = ["#0f4a48", "#6a4408", "#3a0a10"][D.f]; c.fill(); c.clip(); c.translate(1813, 108); c.scale(-1, 1); c.drawImage(N.immagini[g.id].parti[1], -86, -80, 172, 156); if (g.colpito > 5) { c.fillStyle = "rgba(255,60,40,.4)"; c.fillRect(-90, -90, 180, 180); } c.restore();
    c.beginPath(); c.arc(1813, 108, 79, 0, 7); c.lineWidth = 8; c.strokeStyle = col; c.stroke();
    c.font = "italic 900 40px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "right"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 9; c.strokeStyle = "#120a18"; const nome = N.dati[g.id].nome.toUpperCase();
    c.strokeText(nome, 1722, 46, 600); c.fillStyle = "#fff8df"; c.fillText(nome, 1722, 46, 600);
    c.font = "italic 900 27px NFC,'Arial Black',Impact,Arial,sans-serif"; c.strokeText(N.dati[g.id].sottotitolo.toUpperCase(), 1716, 152, 470); c.fillStyle = col; c.fillText(N.dati[g.id].sottotitolo.toUpperCase(), 1716, 152, 470);
    const q = D.car && D.car.k < 5 ? D.car.k : g.azione;
    if (q >= 2 && s.fase === "lotta" && g.azione !== 4) { c.font = "italic 900 38px NFC,'Arial Black',Impact,Arial,sans-serif"; const m = N.dati[g.id].mosse[q].nome.toUpperCase(); c.strokeText(m, 1864, 1000, 720); c.fillStyle = "#fff5d0"; c.fillText(m, 1864, 1000, 720); }
    c.restore();
  }

  // ------------------------------------------------------------------ figure: le sue le disegna questo file, le altre come sempre
  const figura0 = N.figura;
  N.figura = function (c, s, g, n) { return forma(g.id) < 0 ? figura0(c, s, g, n) : figura(c, s, g, n); };
  // nell'incontro col boss la regia lascia qui i personaggi: lui dietro, l'avversario davanti
  function attori(c, s, attore, ombra) {
    const g = s.giocatori[1], D = s.dio, p = s.giocatori[0];
    if (N.pavimento) try { N.pavimento(c, s); } catch (e) { /* senza riflessi */ }
    if (D.fulmini.length) segni(c, s);
    const b = penombra(s);
    if (b > 0.02) {                                           // nel buio dell'eclissi l'avversario resta in ombra, dietro ai lampi
      ombra(c, p.x, p.y); c.globalAlpha = 1; attore(c, s, 0); bagliore(c, "#04020a", b * 0.62); trasforma(c, s, g);
      return;
    }
    if (s.fase === "round") ingresso(c, s, g); else if (D.tras) trasforma(c, s, g); else figura(c, s, g, 1);
    ombra(c, p.x, p.y); c.globalAlpha = 1;
    attore(c, s, 0);
    if (D.fulmini.length) cadute(c, s);
  }
  function sopra(c, s) { fumetto(c, s); }

  N.dio = { ID, VITA, PELLE, INGRESSO, CADE, largo, scarto: (s) => largo(s, s.giocatori[0]) + largo(s, s.giocatori[1]), nuovo, decidi, passo, tieni, incassa, forza, salta, prepara, attori, barra, sopra, voci: VOCI, figuraDi, ritratto: (c, f, x, y, h, a) => { const n = "r-" + RIPOSO[Math.min(2, f)], F = figuraDi(n); if (!F) return; c.save(); c.globalAlpha *= a === undefined ? 1 : a; const w = (h * F.cv.width) / F.cv.height; c.drawImage(F.cv, x - w / 2, y - h, w, h); c.restore(); } };
})((window.NFC = window.NFC || {}));
