/* Nutria Fight Club - i personaggi del menu nuovo (file di Hyper+, non del gioco).
 * Schede e articolazioni stanno in nuovi-dati.js. Ogni personaggio e' un disegno intero, di fianco: qui lo si piega come un burattino,
 * spostando le articolazioni e tirandosi dietro il disegno con una maglia di quadretti (nessun pezzo tagliato). Le pose gia' piegate si
 * tengono da parte e si riusano. Il frontale serve all'entrata e quando si balla.
 * Regole: solo numeri interi e stessi motori delle nutrie. Il disegno non tocca mai lo stato.
 */
(function (N) {
  "use strict";
  const D = window.NFC_NUOVI;
  if (!D) return;
  const PI = Math.PI, PRIMO = 71;
  const cl = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)), dolce = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, esce = (u) => 1 - Math.pow(1 - cl(u), 3);
  const caso = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // ================================================================== schede e mosse
  const MOSSE = {
    T: { kind: "w", lancio: 27, quota: 205, attive: [[14, 15]], fine: 45, danno: 98, stop: 19, spinta: 22 },
    A: { kind: "s", lancio: 17, quota: 190, attive: [[13, 14]], fine: 46, danno: 102, stop: 20, spinta: 24 },
    G: { kind: "g", lancio: 23, quota: 60, attive: [[14, 15]], fine: 46, danno: 94, stop: 20, spinta: 26 },
    R: { kind: "w", lancio: 27, quota: 200, attive: [[11, 12], [19, 20], [27, 28]], fine: 51, danno: 41, stop: 10, spinta: 10 },
    C: { kind: "d", scivola: 29, attive: [[10, 27]], fine: 50, r: 300, danno: 126, stop: 26, spinta: 108 },
    V: { kind: "", attive: [[9, 12], [17, 20], [26, 30]], fine: 48, r: 405, danno: 48, stop: 13, spinta: 10 },
    L: { kind: "", attive: [[13, 19]], fine: 47, r: 520, danno: 116, stop: 22, spinta: 52 },
    Q: { kind: "q", terra: 44, attive: [[17, 20]], fine: 51, r: 860, danno: 98, stop: 20, spinta: 22 },
    S: { kind: "", attive: [[15, 19]], fine: 48, r: 540, danno: 78, stop: 34, spinta: 8 },
    P: { kind: "", attive: [[13, 18]], fine: 49, r: 540, danno: 88, stop: 30, spinta: -110 },
    O: { kind: "", attive: [[14, 19]], fine: 50, r: 600, danno: 92, stop: 24, spinta: 10 },
    H: { kind: "", attive: [[17, 25]], fine: 52, r: 385, danno: 158, stop: 28, spinta: 112 },
    SW: { kind: "w", lancio: 23, quota: 175, attive: [[21, 22]], fine: 67, danno: 306, stop: 38, spinta: 150 },
    SR: { kind: "w", lancio: 28, quota: 200, attive: [[12, 13], [19, 20], [26, 27], [33, 34]], fine: 64, danno: 84, stop: 11, spinta: 20 },
    SG: { kind: "g", lancio: 28, quota: 60, attive: [[21, 22]], fine: 67, danno: 300, stop: 38, spinta: 150 },
    SQ: { kind: "q", terra: 110, attive: [[18, 20], [29, 31], [40, 43]], fine: 68, r: 1700, danno: 104, stop: 15, spinta: 14 },
    SF: { kind: "", attive: [[10, 13], [18, 21], [26, 29], [36, 40]], fine: 64, r: 500, danno: 80, stop: 13, spinta: 10 },
    SC: { kind: "d", scivola: 38, attive: [[12, 44]], fine: 68, r: 400, danno: 316, stop: 38, spinta: 160 },
    F: { kind: "", attive: [[25, 34]], fine: 50, r: 440, danno: 118, stop: 26, spinta: 60 },
    U: { kind: "", attive: [[9, 34]], fine: 45, r: 360, danno: 92, stop: 20, spinta: 40 },
    SI: { kind: "", attive: [[17, 30]], fine: 90, r: 490, danno: 312, stop: 40, spinta: 0 },
    DB: { kind: "", attive: [[10, 13], [18, 21], [26, 30]], fine: 48, r: 430, danno: 46, stop: 13, spinta: 12 },
    DA: { kind: "", attive: [[15, 21]], fine: 48, r: 470, danno: 118, stop: 24, spinta: 60 },
    SD: { kind: "", attive: [[16, 20], [27, 31], [39, 45]], fine: 68, r: 540, danno: 104, stop: 15, spinta: 20 },
    X: { kind: "", attive: [[28, 32]], fine: 50, r: 420, danno: 92, stop: 26, spinta: 60 },
    XN: { kind: "", attive: [[30, 34]], fine: 52, r: 400, danno: 96, stop: 26, spinta: 60 },
    TS: { kind: "", attive: [[19, 23]], fine: 46, r: 330, danno: 116, stop: 30, spinta: 40 },
    SM: { kind: "d", scivola: 15, attive: [[12, 14], [17, 19], [22, 24], [27, 29], [33, 37]], fine: 76, r: 520, danno: 64, stop: 14, spinta: 8 },
    TF: { kind: "", attive: [[9, 11], [15, 17], [22, 26]], fine: 44, r: 540, danno: 44, stop: 13, spinta: 12 },
    SA: { kind: "q", terra: 110, attive: [[20, 22], [32, 34], [44, 48]], fine: 82, r: 1700, danno: 102, stop: 16, spinta: 24 },
    SV: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [46, 50]], fine: 78, r: 1500, danno: 78, stop: 13, spinta: 10 },
    LA: { kind: "", attive: [[16, 20]], fine: 50, r: 1250, danno: 98, stop: 24, spinta: 70 },
    SL: { kind: "", attive: [[20, 23], [32, 35], [46, 51]], fine: 78, r: 1700, danno: 104, stop: 17, spinta: 30 },
    MT: { kind: "", attive: [[8, 11], [17, 20], [27, 31]], fine: 50, r: 400, danno: 50, stop: 14, spinta: 12 },
    PA: { kind: "", attive: [[20, 24]], fine: 52, r: 900, danno: 106, stop: 26, spinta: 50 },
    PB: { kind: "", attive: [[18, 22]], fine: 50, r: 1000, danno: 98, stop: 24, spinta: 40 },
    SP: { kind: "", attive: [[22, 25], [31, 34], [42, 47]], fine: 80, r: 1300, danno: 104, stop: 17, spinta: 24 },
    NI: { kind: "", attive: [[15, 20]], fine: 50, r: 900, danno: 102, stop: 24, spinta: 34 },
    SN: { kind: "", attive: [[18, 21], [26, 29], [34, 37], [43, 48]], fine: 74, r: 1500, danno: 78, stop: 14, spinta: 16 },
    HM: { kind: "", attive: [[24, 29]], fine: 60, r: 400, danno: 122, stop: 34, spinta: 60 },
    SJ: { kind: "", attive: [[10, 12], [15, 17], [20, 22], [25, 27], [30, 32], [45, 49]], fine: 82, r: 560, danno: 52, stop: 14, spinta: 6 },
    FM: { kind: "", attive: [[32, 37]], fine: 56, r: 420, danno: 112, stop: 28, spinta: 60 },
    SE: { kind: "", attive: [[46, 52]], fine: 88, r: 900, danno: 316, stop: 40, spinta: 170 },
    PV: { kind: "", attive: [[24, 28], [36, 40], [48, 54]], fine: 84, r: 1200, danno: 104, stop: 17, spinta: 26 },
    TA: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    ML: { kind: "d", scivola: 22, attive: [[11, 13], [16, 18], [21, 23], [26, 28], [31, 33], [40, 45]], fine: 78, r: 480, danno: 54, stop: 13, spinta: 6 },
    GT: { kind: "", attive: [[30, 35]], fine: 78, r: 1500, danno: 318, stop: 44, spinta: 30 },
    CE: { kind: "", attive: [[24, 26], [33, 35], [42, 44], [51, 53], [61, 66]], fine: 94, r: 1700, danno: 64, stop: 14, spinta: 10 },
    DS: { kind: "", attive: [[22, 24], [31, 33], [40, 42], [49, 51], [62, 67]], fine: 92, r: 1700, danno: 64, stop: 14, spinta: 10 },
    KP: { kind: "", attive: [[32, 40]], fine: 76, r: 560, danno: 318, stop: 42, spinta: 190 },
    MV: { kind: "", attive: [[26, 30], [42, 45], [58, 63]], fine: 86, r: 900, danno: 108, stop: 20, spinta: 6 },
    VL: { kind: "", attive: [[13, 15], [21, 23], [29, 31], [37, 39], [45, 47], [60, 65]], fine: 84, r: 1700, danno: 53, stop: 12, spinta: 6 },
    FA: { kind: "", attive: [[26, 32]], fine: 62, r: 900, danno: 300, stop: 38, spinta: 120 },
    IE: { kind: "", attive: [[24, 26], [34, 36], [44, 46], [54, 56], [66, 71]], fine: 94, r: 1700, danno: 64, stop: 14, spinta: 10 },
    N1: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    N2: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    N3: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    N4: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    N5: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    N7: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    N8: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    N9: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    NA: { kind: "", attive: [[20, 22], [28, 30], [36, 38], [44, 46], [54, 59]], fine: 88, r: 1700, danno: 64, stop: 14, spinta: 10 },
    SZ: { kind: "", attive: [[24, 31]], fine: 68, r: 860, danno: 286, stop: 46, spinta: 70 },
    SB: { kind: "", attive: [[18, 22], [29, 33], [41, 47]], fine: 72, r: 640, danno: 100, stop: 15, spinta: 16 },
    SH: { kind: "", attive: [[22, 29]], fine: 68, r: 660, danno: 318, stop: 38, spinta: 140 }
  };
  const copia = (x) => JSON.parse(JSON.stringify(x));
  // quanto pesano i colpi di ognuno, in centesimi: tarato facendoli combattere fra loro e contro le nutrie
  const TARA = "101 107 105 97 112 100 111 104 97 105 100 106 105 94 105 98 96 110 98 106 101 104 92 104 89 98 100 107 101 108 106 103 103 104 101 106 97 122 108 103 108 105 116 100 101 104 94 104 89 115 105 108 104 113 101 113 103 110 105 106 111 123 114 110 97 98 100 100 108 104 99 111 104 109 104 95 100 101 96 93 106 106 104 110 101 90 114 101 106 93 102 99 106 95 100 104 119 104 100 104 106 93 100 113 97 98 108 106 106 105 100 102 101 105 101 104 99 100 102 102 92 101 97 117 97 100 102 103 108 101 104 118 101 110 105 103 101 101 102 96 100 97 94 105 102 100 106 102".split(" ").map(Number);
  const LIBERI = /^nfc(21[1289]|221)$/;      // Tomy Immusonà, Gino Scartosso, El Bocia, Toni Polpeta, Ciccio Spusseta: disegnati come questi, ma stanno fra le nutrie e sono di tutti da subito
  const DI = {}, ID = [], NDEI = D.schede.filter((r) => /^Imperat/.test(r[1])).length, IL = D.schede.findIndex((r) => D.figure[r[0] + "b"]);      // prima tutti gli Dei, poi il Bestiario; IL e' il capo, quello con due forme
  const base = N.dati.nfc35;
  D.schede.forEach((r, j) => {
    const id = r[0], v = +r[5], alto = +r[6], F = D.figure[id], mosse = [r[8], r[9], r[10]].map((x) => x.split(":"));
    const veste = D.schede.findIndex((x) => x[1] === r[1]) < j, q = (DI[id] = { id, j, F, alto, stile: r[7], tipi: mosse.map((x) => x[0]), ogg: mosse.map((x) => x[1] || ""), eff: mosse.map((x) => x[2] || ""), col: r[3], col2: r[4], cosa: r[22] });
    ID.push(id);
    q.largo = F.x ? 88 : F.c ? (F.c.w > 500 ? 84 : 50) : Math.floor(cl(((F.w / F.h) * alto - 430) / 5, 0, 56));
    N.tempi[id] = [
      { attive: [[6, 11]], fine: 31 - v, r: 326, danno: 104 - 3 * v, spinta: 13, stop: 19 },
      { attive: [[10, 17]], fine: 43 - v, r: 396, danno: 142 - 4 * v, spinta: 38, stop: 22 }].concat(q.tipi.map((t) => copia(MOSSE[t])));
    N.tempi[id].forEach((m) => { m.danno = Math.round((m.danno * TARA[j]) / 100); });
    N.dati[id] = Object.assign({}, base, {
      id, nome: r[1], sottotitolo: r[2], num: PRIMO + j, idx: PRIMO + j, col: r[3], key: "wave", h: Math.round(alto / 4.38), v, build: 1.3, angle: 0,
      segreto: !LIBERI.test(id), doppio: false, codice: false, bonus: false, nascosto: !LIBERI.test(id), nuovo: LIBERI.test(id) ? 0 : j < NDEI ? 1 : 2, costume: veste ? D.schede.find((x) => x[1] === r[1])[0] : "", dio: !LIBERI.test(id), frasi: [r[26], r[27]],
      ruolo: v < 8 ? "potenza" : v > 10 ? "mobile" : "distanza", peso: v < 8 ? 3 : 1, scorza: Math.floor(cl(200 + (10 - v) * 4 + (q.largo - 10) * 0.3, 180, 236)),
      mosse: r.slice(11, 16).map((nome, k) => ({ nome, tipo: k > 1 && MOSSE[q.tipi[k - 2]].lancio ? "proiettile" : "contatto" }))
    });
    // il ritratto si carica solo quando qualcuno lo guarda (la barra della vita), e chi non e' in campo lo lascia
    const viso = document.createElement("canvas"); viso.width = viso.height = 1; viso.vuota = true; let chiesto = false;
    const parti = [null, viso], set = { posa: viso, extra: {} };
    Object.defineProperty(set, "parti", { get: () => { if (!chiesto) { chiesto = true; carica("personaggi/" + id + "/ritratto.png", (i) => { if (!i) { chiesto = false; return; } viso.width = 324; viso.height = 294; viso.getContext("2d").drawImage(i, 0, 38, 240, 218, 0, 0, 324, 294); viso.vuota = false; }); } return parti; } });
    q.lascia = () => { if (chiesto && !viso.vuota) { viso.width = viso.height = 1; viso.vuota = true; chiesto = false; } };
    N.immagini[id] = set;
    if (N.spettacolo) N.spettacolo.dati[id] = [r[22], r[3], r[4], r.slice(16, 19), r.slice(19, 22), r[23], r[24], +r[25]];
  });
  const mio = (id) => DI[id];
  const casa0 = N.casa, NOMISCENE = N.scene;
  N.casa = (i) => {
    const q = DI[ID[i - PRIMO]];
    if (!q) return casa0(i);
    return [q.j < NDEI || q.j === IL ? NOMISCENE.c93 : NOMISCENE["c" + ((q.j * 7 + 3) % 91)], "", N.dati[q.id].sottotitolo];
  };
  // chi e' largo sta un po' piu' lontano: stessa regola del boss (dio.js)
  const largo0 = N.dio.largo;
  N.dio.largo = (s, g) => (DI[g.id] ? DI[g.id].largo : largo0(s, g));
  N.dio.scarto = (s) => N.dio.largo(s, s.giocatori[0]) + N.dio.largo(s, s.giocatori[1]);
  // raffiche: uno alto, uno medio, uno basso
  const volo0 = N.flight, ALTE = [252, 176, 92, 210];
  N.flight = function (p, s) {
    volo0(p, s);
    const q = DI[s.giocatori[p.da].id];
    if (q && p.k >= 2 && (q.tipi[p.k - 2] === "R" || q.tipi[p.k - 2] === "SR")) p.y = ALTE[p.j % 4];
  };
  // cosa lascia addosso ogni speciale: v fa volare, e intontisce, s rallenta, r ruba la barra, c ruba vita, k incolla, t tira a se', g spinge di piu'
  const firma0 = N.firma;
  N.firma = function (a, b, k, m, s) {
    firma0(a, b, k, m, s);
    const q = DI[a.id];
    if (!q) return;
    const e = q.eff[k - 2], ultimo = m.attive.length < 2 || m.lancio || a.t >= m.attive[m.attive.length - 1][0];
    if (e === "v") b.vy = ultimo ? 23 : 5;
    if (e === "e" && ultimo) b.stordito += 12;
    if (e === "s") b.slow = Math.max(b.slow || 0, 56);
    if (e === "r") { const x = Math.min(b.super, 28); b.super -= x; a.super = Math.min(100, a.super); }
    if (e === "c" && a.vita) a.vita = N.cura(a, 44, s);
    if (e === "k") b.collante = 24;
    if (e === "g") b.x = Math.max(210, Math.min(1710, b.x + a.verso * 70));
    if (e === "b" && !s.dio) { b.buttato = 14; b.voloDir = a.verso; b.vy = 13; }          // scaraventa indietro
    if (e === "z") b.stordito += 26;                                                        // stordimento
    if (k === 4 && /^(SF|SM|SJ|ML|TA|CE|DS|VL|IE|MV|N\w)$/.test(q.tipi[2]) && ultimo) b.vy = 27;
    if (k === 4 && (q.tipi[2] === "SQ" || q.tipi[2] === "SA")) b.vy = ultimo ? 26 : 9;
  };

  // Imperatore Magnon. Fame divina: finche' aspira, chi gli sta davanti viene tirato dentro (meno se para). Divoratore: a bocca aperta mangia i tiri e si rifa' la vita.
  // Abbuffata finale: ingoia, tiene in pancia e risputa infuocato. Tutto a numeri interi: ingoiato e sputato scorrono con lo stato della partita
  const LUDRO = (ID.filter((id) => DI[id].tipi[2] === "SI")[0]), INGOIO = 40;
  const firma1 = N.firma;
  N.firma = function (a, b, k, m, s) {
    firma1(a, b, k, m, s);
    if (a.id === LUDRO && k === 4 && b.vita > 0 && !s.dio) { b.ingoiato = INGOIO; b.stordito = INGOIO + 34; }
  };
  // Porsei in Do: sotto il Rosso, sopra il Blu. Il calcio e' il pugno basso del Rosso: si para solo da abbassati
  const DUE = ID.filter((id) => DI[id].tipi[2] === "SD")[0];
  N.colpoBasso = (g, k) => g.id === DUE && k === 1 && g.pose !== 2;
  // El Banditor, contromossa: mentre tiene la mano all'orecchio i colpi (non le super) gli rimbalzano addosso e la risposta parte subito; i tiri tornano al mittente
  // La stessa cosa fa Gata Indormensada: si finge addormentata, e chi la tocca si prende gli artigli
  const contra = (b) => (DI[b.id] ? DI[b.id].tipi.findIndex((t) => t === "X" || t === "XN") + 2 : 1), pronto = (b) => { const k = contra(b); return k > 1 && b.azione === k && b.t >= 3 && b.t < N.tempi[b.id][k].attive[0][0] && !b.stordito; };
  N.contrattacca = (g) => [0, 0, 64, 72, 0][contra(g)];
  const contro0 = N.controtempo;
  N.controtempo = (a, b, h) => {
    if (h.k === 4 || !pronto(b) || b.verso !== -h.dir) return contro0(a, b, h);
    b.t = N.tempi[b.id][b.azione].attive[0][0] - 1; b.riflesso = 26;
    if (!h.volo && !h.eco && a.azione >= 0) { a.azione = -1; a.t = 0; a.preso = false; a.connesso = null; a.stordito = Math.max(a.stordito, 12); }
    return true;
  };
  // graffio traditore: al fotogramma 12 sparisce e ricompare dall'altra parte (se dietro c'e' il muro, resta davanti)
  function alleSpalle(g, b) {
    if (g.azione === 4 && g.t === 27 && DI[g.id] && DI[g.id].tipi[2] === "KP" && !g.stordito && !b.ingoiato && (b.x - g.x) * g.verso > 0 && Math.abs(b.x - g.x) < 1200) {      // Imperatore Muscoeo: finita la posa, e' gia' li' col piede alzato
      const d = 270 + N.dio.largo({}, g) + N.dio.largo({}, b); if (Math.abs(b.x - g.x) > d) g.x = Math.max(210, Math.min(1710, b.x - g.verso * d));
    }
    if (g.azione < 2 || g.t !== 12 || !DI[g.id] || DI[g.id].tipi[g.azione - 2] !== "TS" || g.stordito || b.ingoiato || Math.abs(b.x - g.x) > 1000) return;
    const d = 250 + N.dio.largo({}, g) + N.dio.largo({}, b), x = b.x + g.verso * d;
    if (x >= 210 && x <= 1710) { g.x = x; g.verso = -g.verso; } else g.x = Math.max(210, Math.min(1710, b.x - g.verso * d));
  }
  // Imperatore Schincion, martello smeraldo: lento, ma chi para lo prende lo stesso
  N.sfondaGuardia = (g, k) => k > 1 && !!DI[g.id] && DI[g.id].tipi[k - 2] === "HM";
  const devia0 = N.devìa;
  N.devìa = function (b, p, s) {
    if (finto(b) && !p.hit && !p.done && !p.fermo) return true;
    if (b.id === LUDRO && b.azione === 3 && b.t >= 5 && b.t <= 38 && !p.hit && !p.done && !p.fermo && (p.x - b.x) * b.verso > -120 && Math.abs(p.x - b.x) < 300 && b.vita > 0) {
      b.vita = N.cura(b, p.k === 4 ? 110 : 60, s); b.magna = 26; p.done = true; s.suoni.push("blocco"); return false;
    }
    if (pronto(b) && p.k !== 4 && !p.pedal && !p.hit && !p.done && !p.fermo && !p.originale && p.dir !== b.verso && (p.x - b.x) * b.verso > 0 && (p.x - b.x) * b.verso < 330) {
      p.originale = s.giocatori[p.da].id; p.livello = p.y; p.da = 1 - p.da; p.dir = b.verso; p.vel = Math.max(31, p.vel + 6); b.riflesso = 26; s.suoni.push("perfetta"); return true;
    }
    return devia0(b, p, s);
  };
  // Imperatore Falso: a meta' della super prende il posto dell'altro (aspetto, corpo e mosse), gli tira subito la sua stessa super e resta travestito per un po'.
  // Tutto nello stato: finge = fotogrammi che mancano. Contro il boss, o contro un altro Falso, non c'e' niente da rubare: la super e' una botta e basta
  const FALSO = ID.filter((id) => DI[id].tipi[2] === "FA")[0], FINGE = 540;
  function ruba(s, g, b) {
    if (g.id === FALSO && !g.finge && g.azione === 4 && g.t === 20 && !g.stordito && !s.dio && !s.sagoma && b.id !== FALSO && !b.finge && b.vita > 0 && !(N.dati[b.id].dio && !DI[b.id])) {
      g.id = b.id; g.finge = FINGE; g.azione = 4; g.t = 0; g.finestra = -1; g.preso = false; g.connesso = null; g.pose = 0; g.prima = 0; s.scossa = 8; s.suoni.push("super");
    } else if (g.finge && s.fase === "lotta") {
      if (g.finge > 1) g.finge--;                           // scaduto: si smaschera appena e' fermo e in piedi
      else if (g.azione < 0 && !g.y && !g.stordito && !g.colpito && !g.presa && !g.tenta && !g.ingoiato && !g.sputato && !g.copia && !s.lancio && !s.proiettili.some((p) => s.giocatori[p.da] === g)) { g.id = FALSO; g.finge = 0; g.prima = 0; s.suoni.push("getto"); }
    }
  }
  const traina0 = N.trascina;
  N.trascina = function (s) { traina0(s); s.giocatori.forEach((g, i) => { fame(g, s.giocatori[1 - i]); ruba(s, g, s.giocatori[1 - i]); }); };
  // Imperatore Scampón: steso per finta non lo si tocca, e i tiri gli passano sopra. Si rialza di colpo, o scoppia
  const finto = (g) => { const t = g.azione > 1 && DI[g.id] ? DI[g.id].tipi[g.azione - 2] : ""; return (t === "FM" || t === "SE") && !g.stordito && g.t >= 4 && g.t < N.tempi[g.id][g.azione].attive[0][0] - 3; };
  function fame(g, b) {
    if (finto(g)) g.inv = Math.max(g.inv || 0, 3);
    alleSpalle(g, b);
    if (g.magna) g.magna--;
    if (g.buttato) { g.buttato--; if (g.presa || g.ingoiato) g.buttato = 0; else g.x = Math.max(210, Math.min(1710, g.x + g.voloDir * 30)); }
    if (g.id === LUDRO && (g.azione === 2 || g.azione === 4) && g.t >= 5 && g.t <= (g.azione === 4 ? 17 : 26) && !b.inv && !b.ingoiato && !b.presa && b.vita > 0 && (b.x - g.x) * g.verso > 0 && Math.abs(b.x - g.x) < 900 && Math.abs(b.x - g.x) > 290 + N.dio.largo({}, b)) b.x -= g.verso * (b.difesa || b.guardia ? 5 : 15);
    if (g.ingoiato) {                                       // in pancia: sta dove sta lui, e non fa niente
      if (b.id !== LUDRO || b.azione !== 4 || !g.vita) { g.ingoiato = 0; return; }
      g.x = Math.max(210, Math.min(1710, b.x + b.verso * (300 + N.dio.largo({}, g) + N.dio.largo({}, b)))); g.y = g.vy = 0; g.azione = -1; g.stordito = Math.max(g.stordito, 20); g.colpito = 0;
      if (!--g.ingoiato) { g.sputato = 22; g.voloDir = b.verso; g.vy = 21; g.y = 1; g.colpito = 11; g.stordito = 40; }
    } else if (g.sputato) { g.sputato--; g.x = Math.max(210, Math.min(1710, g.x + g.voloDir * 34)); g.stordito = Math.max(g.stordito, 12); }
  }

  // ================================================================== disegni: colori in .jpg, trasparenza in .png
  // tetto alla memoria: i telefoni chiudono la pagina quando i disegni pronti sono troppi. Fogli = quanti, pose = quanti pixel
  const TELEFONO = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches, FOGLI = TELEFONO ? 14 : 22, POSE = TELEFONO ? 11e6 : 26e6;
  const viaFoglio = (k) => { [im[k].cv, im[k].senza, im[k].senza2].forEach((z) => { if (z) z.width = z.height = 0; }); delete im[k]; };
  const im = {};
  function carica(src, ok) { const i = new Image(); let n = 0; i.onload = () => ok(i); i.onerror = () => { if (++n > 60) ok(null); else setTimeout(() => { i.src = src; }, Math.min(5000, 700 * n)); }; i.src = src; }
  function disegno(n) {
    let q = im[n];
    if (q) { q.usato = ++giro; return q.cv ? q : null; }
    q = im[n] = { cv: null, usato: ++giro };
    let a = null, b = null, resta = 2;
    const fatto = () => {
      if (--resta || !a || !b) return;
      const c = document.createElement("canvas"); c.width = a.width; c.height = a.height;
      const x = c.getContext("2d"); x.drawImage(a, 0, 0); x.globalCompositeOperation = "destination-in"; x.drawImage(b, 0, 0);
      q.cv = c; a = b = null;
    };
    carica("nuovi/" + n + ".jpg", (i) => { a = i; fatto(); }); carica("nuovi/" + n + ".png", (i) => { b = i; fatto(); });
    // in memoria restano quelli usati da poco: due in campo, i vicini del cursore, i frontali
    const l = Object.keys(im).filter((k) => im[k].cv && k[0] !== "c"); if (l.length > FOGLI) { l.sort((x, y) => im[x].usato - im[y].usato); l.slice(0, l.length - FOGLI).forEach(viaFoglio); }
    return null;
  }
  let giro = 0;

  // ================================================================== il burattino
  // ossa: da, a, quanto e' grosso il corpo li' attorno (in altezze)
  const OSSA = [["P", "N", 0.1], ["N", "T", 0.075], ["S", "E", 0], ["E", "M", 0], ["P", "K", 0.035], ["K", "F", 0.01], ["P", "k", 0.035], ["k", "f", 0.01], ["F", "F", 0.02], ["f", "f", 0.02], ["P", "P", 0.085], ["M", "A", 0]];
  const LATO = 30;
  function seg(x, y, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, u = l ? cl(((x - a[0]) * dx + (y - a[1]) * dy) / l) : 0; return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); }
  // busto d'un pezzo: testa, braccia, mani e roba che tengono girano tutte insieme sul bacino, e niente si stira o si stacca. Restano sciolti solo quelli col braccio pulito, disegnato lontano dal corpo
  const SCIOLTI = "93 94 95 97 106 107 115 116 141 143".split(" ").map((n) => "nfc" + n);
  // tutto d'un pezzo, gambe comprese, nelle pose segnate: K calcio (diventa calcio al volo), W cammina, J salto, g giu'
  const TUTTI = { 73: "K", 79: "KWJg", 80: "K", 87: "Kg", 91: "KJg", 92: "KWJgAH", 96: "WJg", 98: "KAHJg", 99: "WAHDJg", 101: "KJgWAH", 102: "WJgG", 103: "KWJgG", 104: "WJgG", 106: "K", 108: "K", 109: "WJgG", 110: "WJgG", 112: "KWJg", 113: "KWJg", 117: "WJgG", 118: "WJgG", 119: "WJgG", 121: "J", 122: "K", 124: "g", 127: "KJg", 128: "K", 129: "KJg", 130: "KJgAHD", 132: "Jg", 133: "KWJgAHD", 134: "WJgH", 135: "KWJ", 136: "KWJg", 137: "KWJgAH", 138: "KWJgAH", 139: "AHDJg", 140: "KWJgAHD", 145: "Jg", 147: "WJg", 148: "KJgAHD", 149: "KWJgAHD", 151: "KgAHD", 165: "KWJgAHD", 167: "KWJgAHD", 168: "KWJgAHD", 169: "KWJgAHD", 170: "KWJgAHD", 172: "KWJgAHD", 173: "KWJgAHD", 174: "KWJgAHD", 175: "KWJgAHD", 176: "KWJgAHD", 177: "KWJgAHD", 178: "KWJgAHD", 179: "KWJgAHD", 180: "KWJgAHD", 181: "KWJgAHD", 182: "KWJgAHD", 183: "KWJgAHD", 184: "KWJgAHD", 185: "KWJGgAHD", 186: "KWJGgAHD", 187: "KWJgAHD", 188: "KWJgAHD", 189: "KWJgAHD", 190: "KWJgAHD", 191: "KWJgAHD", 192: "KWJgAHD", 193: "KWJgAHD", 194: "KWJgAHD", 195: "KWJgAHD", 196: "KWJgAHD", 197: "KWJgAHD", 198: "KWJgAHD", 199: "KWJgAHD", 200: "KWJgAHD", 201: "KWJgAHD", 202: "KWJgAHD", 203: "KWJgAHD", 204: "KWJgAHD", 205: "KWJgAHD", 206: "KWJgAHD", 207: "KWJgAHD", 208: "KWJgAHD", 209: "KWJgAHD", 210: "KWJgAHD", 211: "KWJgAHD", 212: "KWJgAHD", 213: "KWJgAHD", 214: "KWJgAHD", 215: "KWJgAHD", 216: "KWJgAHD", 217: "KWJgAHD", 218: "KWJgAHD", 219: "KWJgAHD", 220: "KWJgAHD", 221: "KWJgAHD" };
  function pesi(F, pezzo) {                                 // per ogni nodo della maglia, a quali ossa va dietro e quanto
    if (F.pesi) return F.pesi;
    const H = F.h, p = F.p, nx = F.m[0].length + 1, ny = F.m.length + 1, out = [];
    // fra muso e pugno, quando sono vicini, il confine sta a meta' strada: il pugno non si porta via il naso
    let vicini = 1e9;
    if (p.G) for (let j = 0; j <= 6; j++) { const q = [p.M[0] + ((p.A[0] - p.M[0]) * j) / 6, p.M[1] + ((p.A[1] - p.M[1]) * j) / 6]; vicini = Math.min(vicini, seg(q[0], q[1], p.T, p.G)); }
    const meta = cl(vicini / 2 - H * 0.006, H * 0.012, H * 0.078);
    const fermi = "123456".split("").map((k) => p[k]).filter(Boolean);      // pezzi che restano col busto quando il braccio gli passa davanti (campanaccio, altro braccio)
    for (let r = 0; r < ny; r++) for (let q = 0; q < nx; q++) {
      const x = Math.min(F.w, q * LATO), y = Math.min(H, r * LATO);
      if (fermi.some((v) => dist(v, [x, y]) < H * 0.06)) { out.push([[0, 1]]); continue; }
      const d = OSSA.map((o, i) => {
        let v = seg(x, y, p[o[0]], p[o[1]]);
        if (i === 0 && p.X) v = Math.min(v, seg(x, y, p.X, p.Y) + H * 0.03);
        if (i === 1 && p.G) v = Math.min(v, seg(x, y, p.T, p.G) + H * o[2] - meta);
        if (i === 11) { if (p.B) v = Math.min(v, seg(x, y, p.M, p.B)); v = Math.max(0, v - meta); }
        if (i === 8) v = seg(x, y, p.F, [p.F[0] + H * 0.07, p.F[1] + H * 0.03]);
        if (i === 9) v = seg(x, y, p.f, [p.f[0] + H * 0.04, p.f[1] + H * 0.03]);
        return Math.max(0, v - o[2] * H);
      });
      if (pezzo) { d[0] = Math.min(d[0], d[1], d[2], d[3], d[11]); d[1] = d[2] = d[3] = d[11] = 1e9; const dietro = pezzo > 1 && x < p.P[0] - H * 0.15 && y < p.P[1] + H * 0.27 && Math.min(seg(x, y, p.P, p.k), seg(x, y, p.k, p.f)) > H * 0.11; if (dietro) { d[0] = 0; d[10] = 1e9; } if (dietro || y < p.P[1] - H * 0.02) for (let j = 4; j < 10; j++) d[j] = 1e9; }      // sopra ai fianchi e' tutto busto, e cosi' la coda e quel che pende dietro: niente resta meta' di qua e meta' di la'
      const w = d.map((v) => Math.pow(1 / (v * v + H * H * 0.0006), 2.8)), ord = w.map((v, i) => i).sort((a, b) => w[b] - w[a]).slice(0, 4), tot = ord.reduce((a, i) => a + w[i], 0);
      out.push(ord.map((i) => [i, w[i] / tot]).filter((v) => v[1] > 0.01));
    }
    return (F.pesi = out);
  }
  const ruota = (v, c, a) => { const x = v[0] - c[0], y = v[1] - c[1], C = Math.cos(a), S = Math.sin(a); return [c[0] + x * C - y * S, c[1] + x * S + y * C]; };
  const fra = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  function piega(a, m, b, a2, b2) {                         // articolazione di mezzo: stesse lunghezze, stessa parte in cui piegava
    const l1 = dist(a, m), l2 = dist(m, b), d = dist(a2, b2) || 1, lato = (b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0]) < 0 ? -1 : 1;
    if (d >= (l1 + l2) * 0.998) return fra(a2, b2, l1 / (l1 + l2));
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), ux = (b2[0] - a2[0]) / d, uy = (b2[1] - a2[1]) / d;
    return [a2[0] + ux * x - uy * h * lato, a2[1] + uy * x + ux * h * lato];
  }
  // posa: I fermo, W cammina, A colpo di braccio, K calcio, H martellata, D carica, G parata, J salto. u da -1 (carica) a 1 (colpo), giu' da 0 a 1
  function giunti(q, tipo, u, giu) {
    const F = q.F, H = F.h, p = {}, o = F.p, w = Math.max(0, -u), z = Math.max(0, u), arma = q.pezzo ? "r" : F.c ? "g" : q.stile[0], gamba = q.stile[1], alzata = o.F[1] < H * 0.75;
    for (const k in o) p[k] = o[k].slice();
    const SU = ["N", "T", "G", "S", "E", "M", "A", "B"], BR = ["E", "M", "A", "B"];
    const busto = (a, dx, dy) => { SU.forEach((k) => { if (p[k]) p[k] = ruota(p[k], p.P, a); }); SU.concat("P").forEach((k) => { if (p[k]) { p[k][0] += (dx || 0) * H; p[k][1] += (dy || 0) * H; } }); };
    const testa = (a, l) => { if (q.pezzo) return; p.T = ruota(p.T, p.N, a); if (p.G) p.G = ruota(p.G, p.N, a); if (l) p.T = fra(p.N, p.T, 1 + l); };
    const braccio = (a) => BR.forEach((k) => { if (p[k]) p[k] = ruota(p[k], p.S, a); });
    const mano = (t) => {                                   // la mano va in t, il gomito si adegua, l'arma le va dietro (s = arma tenuta con due mani: si sposta tutta insieme, senza girare)
      if (q.pezzo) return;
      if (arma === "s") { const dx = t[0] - p.M[0], dy = t[1] - p.M[1]; BR.forEach((k) => { if (p[k]) { p[k][0] += dx; p[k][1] += dy; } }); return; }
      const e = p.E, m = p.M, e2 = piega(p.S, e, m, p.S, t), g = Math.atan2(t[1] - e2[1], t[0] - e2[0]) - Math.atan2(m[1] - e[1], m[0] - e[0]);
      ["A", "B"].forEach((k) => { if (p[k]) { const v = ruota(p[k], m, g); p[k] = [v[0] + t[0] - m[0], v[1] + t[1] - m[1]]; } });
      p.E = e2; p.M = t.slice();
    };
    const lungo = dist(o.S, o.E) + dist(o.E, o.M), leva = dist(o.P, o.K) + dist(o.K, o.F);
    if (giu) { busto(0.13 * giu, 0.02 * giu, 0.13 * giu); testa(-0.1 * giu); }
    if (tipo === "I" && !F.x) { const s = Math.sin(u * 2 * PI), t = Math.sin(u * 2 * PI - 0.9); busto((q.pezzo ? 0.024 : 0.014) * s, 0, (q.pezzo ? 0.009 : 0.006) * s); if (!q.pezzo) { p.N[1] -= H * 0.005 * s; p.S[1] -= H * 0.006 * s; } testa(0.028 * t); mano([p.M[0] + H * 0.004 * t, p.M[1] + H * 0.009 * t]); }
    if (tipo === "W") {
      const f = u * 2 * PI, s = Math.sin(f), k = Math.cos(f), g = alzata ? 0.5 : 1;
      p.F = [o.F[0] + H * 0.062 * s * g, o.F[1] - H * 0.05 * Math.max(0, k) * g]; p.f = [o.f[0] - H * 0.062 * s * g, o.f[1] - H * 0.05 * Math.max(0, -k) * g];
      busto(0.03 + 0.02 * s, 0, -0.014 * Math.abs(k) + 0.006); testa(-0.03 * s); mano([p.M[0] - H * 0.014 * s, p.M[1] + H * 0.008 * k]);
    }
    if (tipo === "A") {
      if (arma === "r") busto(-0.2 * w + (BRACCIA[q.file] ? 0.21 : 0.29) * z, -0.045 * w + 0.115 * z, 0.02 * z);
      else if (arma === "t") { busto(-0.24 * w + 0.34 * z, -0.03 * w + 0.1 * z, 0.03 * z); testa(-0.2 * w + 0.16 * z, 0.12 * z); mano(fra(p.M, p.S, 0.28 * z)); }
      else if (arma === "s") { busto(-0.2 * w + 0.16 * z, -0.05 * w + 0.09 * z, 0.02 * z); mano([p.M[0] - H * 0.05 * w + H * 0.13 * z, p.M[1] - H * 0.02 * w]); }
      else if (arma === "g") { busto(-0.14 * w + 0.07 * z, -0.02 * w + 0.02 * z); testa(0.06 * w - 0.05 * z); mano([p.M[0] - H * 0.05 * w + H * 0.055 * z, p.M[1] - H * 0.04 * w + H * 0.01 * z]); }      // il padrone tiene il guinzaglio, va il cane
      else if (arma === "o") { busto(-0.12 * w + 0.3 * z, -0.03 * w + 0.06 * z, 0.02 * z); braccio(-0.25 * w + z); }
      else {
        busto(-0.12 * w + 0.14 * z, -0.035 * w + 0.055 * z, 0.012 * z); testa(0.05 * w - 0.08 * z);
        const g = Math.max(lungo * 1.16, H * 0.33), t = [p.S[0] + g, p.S[1] - H * 0.012];
        mano(z ? fra(p.M, t, dolce(z)) : fra(p.M, p.S, 0.32 * w));
      }
      p.F[0] += H * (arma === "r" ? 0.07 : 0.045) * z;
    }
    if (tipo === "K") {
      if (alzata) { busto(-0.2 * z + 0.05 * w, 0.02 * z); p.F = fra(o.F, [p.P[0] + leva * 1.12, p.P[1] - H * 0.06], z); if (w) p.F = fra(o.F, o.P, 0.25 * w); }
      else if (gamba === "k") {
        busto(0.06 * w - 0.27 * z, 0.015 * z, -0.01 * z); testa(0.14 * z);
        const t = [p.P[0] + leva * 1.06, p.P[1] - H * 0.02];
        p.F = z ? fra([o.F[0], o.F[1] - H * 0.06 * Math.sin(PI * z)], t, dolce(z)) : [o.F[0] - H * 0.07 * w, o.F[1] - H * 0.07 * w];
      } else if (gamba === "z") {
        busto(-0.1 * w + 0.16 * z, -0.02 * w + 0.04 * z, 0.035 * z); p.F = [o.F[0] + H * (0.03 * w + 0.09 * z), o.F[1] - H * 0.24 * w];
      } else { busto(-0.1 * w + 0.24 * z, -0.03 * w + 0.13 * z, 0.02 * z); p.F[0] += H * 0.11 * z; }
    }
    if (tipo === "H") {
      busto(-0.26 * w + 0.36 * z, -0.02 * w + 0.06 * z, -0.02 * w + 0.07 * z); testa(-0.1 * w + 0.05 * z);
      if (arma === "o") braccio(-0.3 * w + 1.3 * z);
      else if (arma === "s") { busto(-0.14 * w + 0.16 * z); mano([p.M[0] + H * 0.05 * z, p.M[1] - H * 0.05 * w + H * 0.04 * z]); }
      else if (arma === "g") mano([p.M[0] + H * 0.04 * z, p.M[1] - H * 0.08 * w]);
      else if (arma === "r") busto(-0.1 * w + 0.12 * z, 0.03 * z);
      else mano(w ? fra(p.M, [p.T[0] + H * 0.03, p.T[1] - H * 0.1], 0.75 * w) : fra(p.M, [p.P[0] + H * 0.4, p.P[1] - H * 0.02], 0.9 * z));
      p.F[0] += H * 0.05 * z;
    }
    if (tipo === "D") { busto(-0.12 * w + 0.36 * z, -0.03 * w + 0.07 * z, 0.05 * w + 0.045 * z); testa(-0.18 * z); p.f = [o.f[0] - H * 0.05 * z, o.f[1] - H * 0.02 * z]; p.F[0] += H * 0.07 * z; if (arma !== "s" && arma !== "g") mano(fra(p.M, [p.S[0] + lungo, p.S[1] + H * 0.03], 0.45 * z)); }
    if (tipo === "G") { busto(-0.11 * z, -0.025 * z, 0.015 * z); testa(-0.04 * z); if (arma === "s") mano([p.M[0] - H * 0.02 * z, p.M[1] - H * 0.03 * z]); else if (arma === "g") mano([p.M[0] - H * 0.03 * z, p.M[1] - H * 0.03 * z]); else if (arma !== "o") mano(fra(p.M, [p.T[0] + H * 0.13, p.T[1] + H * 0.07], 0.6 * z)); else braccio(0.25 * z); }
    if (tipo === "J") { busto(0.07, 0, 0); p.F = [o.F[0] - H * 0.02, o.F[1] - H * (alzata ? 0 : 0.1) * z]; p.f = [o.f[0] + H * 0.05, o.f[1] - H * 0.07 * z]; }
    p.K = piega(o.P, o.K, o.F, p.P, p.F); p.k = piega(o.P, o.k, o.f, p.P, p.f);
    return p;
  }
  function matrici(F, p) {                                  // ogni osso: gira, si sposta e semmai si allunga nel suo verso
    const o = F.p, ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
    const r = OSSA.map((q, i) => {
      const a = o[q[0]], b = o[q[1]], a2 = p[q[0]], b2 = p[q[1]];
      let g = 0, s = 1, t = 0;
      if (i < 8) { t = ang(a, b); g = ang(a2, b2) - t; s = dist(a2, b2) / (dist(a, b) || 1); if (i === 1) s = cl(s, 0.9, 1.2); }
      else if (i === 11) { g = ang(p.E, p.M) - ang(o.E, o.M); s = 1; }
      else if (i === 10) g = (ang(p.P, p.N) - ang(o.P, o.N)) * 0.5;
      else { const k = i === 8 ? ["K", "F"] : ["k", "f"], su = cl((o[k[1]][1] - p[k[1]][1]) / (F.h * 0.12)); g = ang(p[k[0]], p[k[1]]) - ang(o[k[0]], o[k[1]]); while (g > PI) g -= 2 * PI; while (g < -PI) g += 2 * PI; g = cl(g, -1.15, 1.15) * su; }
      while (g > PI) g -= 2 * PI;
      while (g < -PI) g += 2 * PI;
      const C = Math.cos(t), S = Math.sin(t), c2 = Math.cos(t + g), s2 = Math.sin(t + g);      // R(t+g) * stira(s,1) * R(-t)
      const m = [c2 * s * C + s2 * S, s2 * s * C - c2 * S, c2 * s * S - s2 * C, s2 * s * S + c2 * C];
      return m.concat([a2[0] - m[0] * a[0] - m[2] * a[1], a2[1] - m[1] * a[0] - m[3] * a[1]]);
    });
    return r;
  }
  // chi ha una scritta addosso: quando guarda a sinistra il disegno si specchia, e il riquadro della scritta si rigira perche' si legga dritta
  const SCRITTE = { nfc143: [341, 147, 112, 94] }; let versoOra = 1;
  // il braccio vero: nei colpi il pezzo dal gomito in giu' (o la spada, il forcone, la panca) si stacca dal disegno e si muove da solo, col braccio che si distende dietro
  const BRACCIA = window.NFC_BRACCIA || {}, GAMBE = window.NFC_GAMBE || {}, norma = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  function braccioIn(b, tipo, u) {                          // dove sta il pezzo: matrice nel disegno, gomito, u da -1 (carica) a 1 (colpo)
    const z = Math.max(0, u), w = Math.max(0, -u), e = b.e, H = tipo === "H"; let e2, g, k = 1;
    if (tipo === "K") {                                     // la gamba: prima sale il ginocchio, poi si stende lo stinco
      const s = b.s, t0 = Math.atan2(e[1] - s[1], e[0] - s[0]), l0 = Math.hypot(e[0] - s[0], e[1] - s[1]), f0 = Math.atan2(b.h[1] - e[1], b.h[0] - e[0]), v = z ? Math.min(1, z * 1.5) : w * 0.45, D0 = b.al === undefined ? -0.12 : b.al, a = t0 + norma(D0 - t0) * v, l = l0 + (b.L - l0) * v;
      e2 = [s[0] + l * Math.cos(a), s[1] + l * Math.sin(a)]; g = z ? norma(D0 - f0) * z * z : (b.al === undefined ? 0.35 : -0.25) * w;
    } else if (b.L) {
      const s = b.s, t0 = Math.atan2(e[1] - s[1], e[0] - s[0]), l0 = Math.hypot(e[0] - s[0], e[1] - s[1]), f0 = Math.atan2(b.h[1] - e[1], b.h[0] - e[0]), al = H ? 0.08 : -0.2;
      if (w && !H) { e2 = [e[0] - 24 * w, e[1] + 6 * w]; g = -0.24 * w; }
      else { const v = z || w * 0.7, a = t0 + norma((z ? al : -0.85) - t0) * v, l = l0 + (b.L - l0) * v; e2 = [s[0] + l * Math.cos(a), s[1] + l * Math.sin(a)]; g = norma((z ? al : -1.5) - f0) * (z || w); }
    } else { const q = z || -(b.ri || 0.3) * w; e2 = [e[0] + (b.dx || 0) * q, e[1] + (b.dy || 0) * q]; g = z ? ((b.gi || 0) + (H ? 0.12 : 0)) * z : b.ri ? 0 : (b.gw || -0.1) * (H ? 1.3 : 1) * w; k = 1 + ((b.st || 1) - 1) * z; }
    const C = Math.cos(g), S = Math.sin(g);
    return { m: [C * k, S * k, -S, C, e2[0] - C * k * e[0] + S * e[1], e2[1] - S * k * e[0] - C * e[1]], e: e2 };
  }
  const pose = {}; let quante = 0, pesano = 0;
  const viaPosa = (n) => { const o = pose[n]; pesano -= o.cv.width * o.cv.height; o.cv.width = o.cv.height = 0; delete pose[n]; quante--; };
  // comincia un incontro (o si torna al menu): restano solo i disegni di chi c'e'
  function sgombera(ids) {
    const file = {}; (ids || []).forEach((id) => { if (DI[id]) { file[DI[id].file] = 1; if (id === CAPO && FURIA) file[FURIA.file] = 1; } });
    const mio = (n) => file[(/^nfc[0-9]+b?/.exec(n) || [""])[0]];
    Object.keys(pose).forEach((n) => { if (!mio(n)) viaPosa(n); });
    Object.keys(im).forEach((k) => { if (im[k].cv && k[0] !== "c" && !mio(k)) viaFoglio(k); });
    if (N.specchio && N.specchio.lascia) N.specchio.lascia(mio);
    [FURIA].concat(ID.map((id) => DI[id])).forEach((q) => { if (!q || (q.file && file[q.file])) return; [q.oro, q.tonda].concat(Object.keys(q.vuote || {}).map((k) => q.vuote[k])).forEach((z) => { if (z) z.width = z.height = 0; }); q.oro = q.tonda = q.vuote = null; if (q.lascia) q.lascia(); });
  }
  function tela(q, tipo, passo, giu, k, sp, bt, bz) {               // la posa gia' piegata: { cv, x, y, k } con x,y = angolo in misure del disegno
    const F = q.F, nome = q.file + "-l", br = bz || (bt && q.id === DUE) ? (bt === "K" ? GAMBE : BRACCIA)[q.file] : null, suf = bt === "K" ? "-k" : "-b", rit = br ? disegno(q.file + suf) : null, chiave = nome + tipo + passo + "/" + giu + "/" + k + (sp ? "*" : "") + (SCRITTE[q.file] && versoOra < 0 ? "r" : "") + (rit ? bt + bz : ""), v = pose[chiave], due = rit && q.id === DUE, sotto = due ? disegno(q.file + (bt === "K" ? "-b" : "-k")) : null;
    if (due && !sotto) return tela(q, tipo, passo, giu, k, sp, "", 0);
    if (v) { v.usato = ++giro; return v; }
    const src = disegno(nome);
    if (!src) return null;
    let img = src.cv;
    if (sp && N.specchio) { try { img = N.specchio(nome, src.cv); } catch (e) { img = src.cv; } }
    const riq = versoOra < 0 && SCRITTE[q.file];
    if (riq) {
      const z = document.createElement("canvas"), o = img, l = o.width / F.w, [rx, ry, rw, rh] = riq.map((e) => e * l); z.width = o.width; z.height = o.height;
      const y = z.getContext("2d"); y.drawImage(o, 0, 0); y.save(); y.beginPath(); y.rect(rx, ry, rw, rh); y.clip(); y.translate(2 * rx + rw, 0); y.scale(-1, 1); y.drawImage(o, 0, 0); y.restore(); img = z;
    }
    let foglio = null;
    if (rit) {                                              // il corpo senza quel braccio
      foglio = rit.cv; if (sp && N.specchio) { try { foglio = N.specchio(q.file + suf, rit.cv); } catch (e) { foglio = rit.cv; } }
      const n2 = sp ? "senza2" : "senza";
      if (!rit[n2]) {
        const z = document.createElement("canvas"), y = z.getContext("2d"); z.width = img.width; z.height = img.height; y.drawImage(img, 0, 0);
        const o = br.t || [0, 0, 1, 1, -9, -9]; y.globalCompositeOperation = "destination-out"; y.drawImage(foglio, o[0], o[1], o[2], o[3], o[4], o[5], o[2], o[3]); if (due) { const w = (bt === "K" ? BRACCIA : GAMBE)[q.file].t; y.drawImage(sp && N.specchio ? N.specchio(q.file + (bt === "K" ? "-b" : "-k"), sotto.cv) : sotto.cv, w[0], w[1], w[2], w[3], w[4], w[5], w[2], w[3]); } y.globalCompositeOperation = "source-over";
        (br.q || []).forEach((o) => y.drawImage(foglio, o[0], o[1], o[2], o[3], o[4], o[5], o[2], o[3])); rit[n2] = z;
      }
      img = rit[n2];
    }
    const p = giunti(q, tipo, tipo === "I" || tipo === "W" ? passo / 16 : passo / 5, giu / 3), M = matrici(F, p), W = pesi(F, q.pezzo), nx = F.m[0].length + 1, X = [], Y = [];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    W.forEach((l, n) => {
      const x = Math.min(F.w, (n % nx) * LATO), y = Math.min(F.h, Math.floor(n / nx) * LATO);
      let a = 0, b = 0;
      l.forEach((e) => { const m = M[e[0]]; a += e[1] * (m[0] * x + m[2] * y + m[4]); b += e[1] * (m[1] * x + m[3] * y + m[5]); });
      X.push(a); Y.push(b);
    });
    F.m.forEach((riga, r) => { for (let c = 0; c < riga.length; c++) if (riga[c] === "1") [r * nx + c, r * nx + c + 1, (r + 1) * nx + c, (r + 1) * nx + c + 1].forEach((n) => { x0 = Math.min(x0, X[n]); x1 = Math.max(x1, X[n]); y0 = Math.min(y0, Y[n]); y1 = Math.max(y1, Y[n]); }); });
    let B = null; const B0 = bt === "K" && !due ? [1, 0, 0, 1, 0, 0] : M[0], gira = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    let B2 = null, br2 = null;
    if (due) {                                              // l'altro braccio: il Blu fermo lo tiene raccolto, nella doppia porcada partono tutti e due
      br2 = (bt === "K" ? BRACCIA : GAMBE)[q.file]; B2 = braccioIn(br2, bt === "K" ? "A" : "K", bt === "2" ? bz / 5 : bt === "K" ? -0.6 : 0); const h = gira(B2.m, br2.h[0], br2.h[1]); p.M2 = gira(B0, h[0], h[1]);
      const o = br2.p; [[o[4], o[5]], [o[4] + o[2], o[5] + o[3]], [o[4] + o[2], o[5]]].forEach((v) => { const a = gira(B2.m, v[0], v[1]), b = gira(B0, a[0], a[1]); x1 = Math.max(x1, b[0]); y0 = Math.min(y0, b[1]); y1 = Math.max(y1, b[1]); });
    }
    if (rit) {
      B = braccioIn(br, due && bt !== "K" ? "A" : bt, due && bt === "I" ? -0.6 : bz / 5);
      const o = br.p; [[o[4], o[5]], [o[4] + o[2], o[5]], [o[4], o[5] + o[3]], [o[4] + o[2], o[5] + o[3]]].forEach((v) => { const a = gira(B.m, v[0], v[1]), b = gira(B0, a[0], a[1]); x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[0]); y0 = Math.min(y0, b[1]); y1 = Math.max(y1, b[1]); });
      const h = br.h || [o[4] + o[2] * 0.85, o[5] + o[3] * 0.5], a = gira(B.m, h[0], h[1]); p.presa = br.L ? null : gira(B0, B.e[0], B.e[1]); p.M = gira(B0, a[0], a[1]); const f = gira(B.m, o[4] + o[2] * 0.95, br.h ? h[1] : o[5] + o[3] * 0.5); p.A = gira(B0, f[0], f[1]);
    }
    x0 -= 3; y0 -= 3; x1 += 3; y1 += 3;
    const cv = document.createElement("canvas"); cv.width = Math.ceil((x1 - x0) * k); cv.height = Math.ceil((y1 - y0) * k);
    const c = cv.getContext("2d"), E = 0.9;
    // triangolo: dal disegno (a, b, d) alla posa
    const tri = (a, b, d, sx, sy, sw, sh) => {
      const [ax, ay, au, av] = a, [bx, by, bu, bv] = b, [dx, dy, du, dv] = d, z = (bu - au) * (dv - av) - (du - au) * (bv - av);
      if (!z) return;
      const m0 = ((bx - ax) * (dv - av) - (dx - ax) * (bv - av)) / z, m2 = ((dx - ax) * (bu - au) - (bx - ax) * (du - au)) / z, m1 = ((by - ay) * (dv - av) - (dy - ay) * (bv - av)) / z, m3 = ((dy - ay) * (bu - au) - (by - ay) * (du - au)) / z;
      const gx = (ax + bx + dx) / 3, gy = (ay + by + dy) / 3, fuori = (x, y) => { const l = Math.hypot(x - gx, y - gy) || 1; return [x + ((x - gx) / l) * 1.3, y + ((y - gy) / l) * 1.3]; };
      c.save(); c.beginPath(); [[ax, ay], [bx, by], [dx, dy]].forEach((q) => { const f = fuori(q[0], q[1]); c.lineTo(f[0], f[1]); }); c.closePath(); c.clip();
      c.transform(m0, m1, m2, m3, ax - m0 * au - m2 * av, ay - m1 * au - m3 * av); c.drawImage(img, sx, sy, sw, sh, sx, sy, sw, sh); c.restore();
    };
    c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    const metti = (l, f2) => (l || []).forEach((o) => c.drawImage(f2 || foglio, o[0], o[1], o[2], o[3], o[4], o[5], o[2], o[3]));
    const arto = (br, B, foglio) => {
      c.save(); c.transform.apply(c, B0);
      if (br.b) { const o = br.b, s = br.s, dx = B.e[0] - s[0], dy = B.e[1] - s[1]; c.save(); c.translate(s[0], s[1]); c.rotate(Math.atan2(dy, dx)); c.scale(Math.hypot(dx, dy) / o[5], 1); c.drawImage(foglio, o[0], o[1], o[2], o[3], -o[4], -o[3] / 2, o[2], o[3]); c.restore(); }
      c.save(); c.transform.apply(c, B.m); metti([br.p], foglio); c.restore(); metti(br.s1, foglio); c.restore();
    }, braccio = () => { if (due) arto(br2, B2, sp && N.specchio ? N.specchio(q.file + (bt === "K" ? "-b" : "-k"), sotto.cv) : sotto.cv); arto(br, B, foglio); };
    if (rit && !br.f) braccio();
    F.m.forEach((riga, r) => {
      for (let q2 = 0; q2 < riga.length; q2++) {
        if (riga[q2] !== "1") continue;
        const a = r * nx + q2, b = a + 1, d = a + nx, e = d + 1, u0 = q2 * LATO, v0 = r * LATO, u1 = Math.min(F.w, u0 + LATO), v1 = Math.min(F.h, v0 + LATO), sw = u1 - u0, sh = v1 - v0;
        if (sw < 1 || sh < 1) continue;
        const sx = Math.max(0, u0 - 2), sy = Math.max(0, v0 - 2), ex = Math.min(F.w, u1 + 2), ey = Math.min(F.h, v1 + 2);
        const storto = Math.hypot(X[a] + X[e] - X[b] - X[d], Y[a] + Y[e] - Y[b] - Y[d]);
        if (storto < 0.7) {                                 // quasi un parallelogramma: una copia sola, senza ritaglio
          const m0 = (X[b] - X[a] + X[e] - X[d]) / 2 / sw, m1 = (Y[b] - Y[a] + Y[e] - Y[d]) / 2 / sw, m2 = (X[d] - X[a] + X[e] - X[b]) / 2 / sh, m3 = (Y[d] - Y[a] + Y[e] - Y[b]) / 2 / sh;
          c.save(); c.transform(m0, m1, m2, m3, X[a] - m0 * u0 - m2 * v0, Y[a] - m1 * u0 - m3 * v0);
          const p0 = Math.max(0, u0 - E), p1 = Math.max(0, v0 - E), p2 = Math.min(F.w, u1 + E), p3 = Math.min(F.h, v1 + E);
          c.drawImage(img, p0, p1, p2 - p0, p3 - p1, p0, p1, p2 - p0, p3 - p1); c.restore();
        } else {
          tri([X[a], Y[a], u0, v0], [X[b], Y[b], u1, v0], [X[d], Y[d], u0, v1], sx, sy, ex - sx, ey - sy);
          tri([X[b], Y[b], u1, v0], [X[e], Y[e], u1, v1], [X[d], Y[d], u0, v1], sx, sy, ex - sx, ey - sy);
        }
      }
    });
    if (rit && br.f) braccio();
    pesano += cv.width * cv.height;
    while (pesano > POSE && quante > 20) { let v2 = null; for (const n in pose) if (!v2 || pose[n].usato < pose[v2].usato) v2 = n; viaPosa(v2); }
    quante++;
    return (pose[chiave] = { cv, x: x0, y: y0, w: cv.width / k, h: cv.height / k, mano: p.M, mano2: p.M2, presa: p.presa || p.M, punta: p.A, testa: p.T, muso: p.G || p.T, usato: ++giro });
  }
  ID.forEach((id) => { DI[id].file = id; });
  // l'ultimo degli Dei cambia aspetto a meta' vita: solo da vedere, piu' un po' di forza in piu' (qui sotto)
  const CAPO = ID[IL], FURIA = Object.assign({}, DI[CAPO], { file: CAPO + "b", F: D.figure[CAPO + "b"], alto: 520, stile: "pc" });
  const furioso = (g) => g.id === CAPO && g.vita > 0 && g.vita <= 500;
  const mossa0 = N.move;
  N.move = (g, k) => { const m = mossa0(g, k); return furioso(g) ? Object.assign({}, m, { danno: Math.floor((m.danno * 118) / 100) }) : m; };

  // ================================================================== oggetti nuovi, disegnati a mano: r = raggio
  const INK = "#150e1c";
  const giro7 = (c, x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b === undefined ? a : b, 0, 0, 7); };
  const riempi = (c, col, l) => { c.fillStyle = col; c.fill(); if (l !== 0) { c.lineWidth = l || 5; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); } };
  const linea = (c, p, col, l) => { c.beginPath(); p.forEach((v) => c.lineTo(v[0], v[1])); c.lineCap = c.lineJoin = "round"; c.lineWidth = l + 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = l; c.strokeStyle = col; c.stroke(); };
  const palla = (c, r, a, b) => { const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.08, 0, 0, r); g.addColorStop(0, a); g.addColorStop(1, b); giro7(c, 0, 0, r); riempi(c, g, r * 0.1); c.fillStyle = "rgba(255,255,255,.7)"; giro7(c, -r * 0.35, -r * 0.45, r * 0.2, r * 0.12); c.fill(); };
  const stella = (c, r, n, dentro) => { c.beginPath(); for (let j = 0; j < n * 2; j++) { const a = (j * PI) / n - PI / 2, l = j % 2 ? r * dentro : r; c.lineTo(l * Math.cos(a), l * Math.sin(a)); } c.closePath(); };
  const taglio = (n) => (c, f, r) => { const q = foto(n); if (q) { c.rotate(f * 0.16); c.drawImage(q, -r, -r, 2 * r, 2 * r); } };
  const foti = {}; function foto(n) { if (foti[n] === undefined) { foti[n] = null; carica("nuovi/c-" + n + ".png", (i) => { foti[n] = i; }); } return foti[n]; }
  const fiamma = (a, b, z) => (c, f, r) => { [[1.15, a], [0.78, b], [0.42, z]].forEach((q, i) => { const k = r * q[0], t = Math.sin(f * 0.9 + i) * k * 0.14; c.beginPath(); c.moveTo(0, -k * 1.25 + t); c.quadraticCurveTo(k * 0.95, -k * 0.2, k * 0.62, k * 0.55); c.quadraticCurveTo(0, k * 1.15, -k * 0.62, k * 0.55); c.quadraticCurveTo(-k * 0.95, -k * 0.1, -k * 0.2 + t, -k * 0.55); c.closePath(); riempi(c, q[1], i ? 0 : 5); }); };
  const COSE = {
    mondo: taglio("mondo"), mondo2: taglio("mondo2"), palla: taglio("palla"),
    boccia: (c, f, r) => { c.rotate(f * 0.2); palla(c, r, "#ffffff", "#69727f"); c.strokeStyle = "rgba(20,24,34,.65)"; c.lineWidth = r * 0.07; [-0.4, 0, 0.4].forEach((k) => { giro7(c, r * k, 0, r * 0.22, r * 0.93); c.stroke(); }); },
    osso: (c, f, r) => { c.rotate(f * 0.25); c.beginPath(); c.moveTo(-r * 0.6, -r * 0.2); c.lineTo(r * 0.6, -r * 0.2); c.arc(r * 0.78, -r * 0.3, r * 0.27, PI * 0.8, PI * 0.35); c.arc(r * 0.78, r * 0.3, r * 0.27, -PI * 0.35, -PI * 0.8 + 2 * PI); c.lineTo(-r * 0.6, r * 0.2); c.arc(-r * 0.78, r * 0.3, r * 0.27, -PI * 0.2, PI * 1.35); c.arc(-r * 0.78, -r * 0.3, r * 0.27, PI * 0.65, PI * 2.2); c.closePath(); riempi(c, "#fff3d6"); },
    uovo: (c, f, r) => { c.rotate(f * 0.18); c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.75, -r, r * 0.95, r * 0.9, 0, r * 0.9); c.bezierCurveTo(-r * 0.95, r * 0.9, -r * 0.75, -r, 0, -r); riempi(c, "#fff6e4"); c.fillStyle = "#d9b48a"; [[-0.3, 0.1], [0.25, 0.35], [0.2, -0.4]].forEach((q) => { giro7(c, q[0] * r, q[1] * r, r * 0.09); c.fill(); }); },
    seme: (c, f, r) => { c.rotate(f * 0.1); c.beginPath(); c.moveTo(r, 0); c.quadraticCurveTo(0, -r * 0.75, -r * 0.8, 0); c.quadraticCurveTo(0, r * 0.75, r, 0); riempi(c, "#fbe9b8"); },
    zucca: (c, f, r) => { c.rotate(f * 0.16); [-0.55, 0.55, 0].forEach((k) => { giro7(c, k * r, 0, r * 0.52, r * 0.82); riempi(c, k ? "#ea6a10" : "#ff8f24"); }); c.fillStyle = "#4b7a22"; c.fillRect(-r * 0.12, -r * 1.12, r * 0.24, r * 0.36); },
    amolo: (c, f, r) => { const k = Math.floor(f / 7) % 3; palla(c, r * 0.85, ["#d28cf0", "#ffe27a", "#ff8a8a"][0], ["#5a1a78", "#c98a10", "#a01428"][0]); if (k >= 0) { c.beginPath(); c.moveTo(0, -r * 0.8); c.quadraticCurveTo(r * 0.5, -r * 1.5, r * 0.95, -r * 1.05); c.quadraticCurveTo(r * 0.55, -r * 0.7, 0, -r * 0.8); riempi(c, "#6cc03a", 4); } },
    perla: (c, f, r) => palla(c, r * 0.85, "#ffffff", "#b79ad0"),
    piuma: (c, f, r) => { c.rotate(0.4 * Math.sin(f * 0.4)); c.beginPath(); c.moveTo(-r, r * 0.12); c.quadraticCurveTo(0, -r * 0.7, r, 0); c.quadraticCurveTo(0, r * 0.62, -r, r * 0.12); riempi(c, "#fffaf0"); linea(c, [[-r * 1.15, r * 0.14], [r * 0.7, 0]], "#b9a58a", 2); },
    spirito: fiamma("#0f8a4a", "#4fff9a", "#eafff2"), fiamma: fiamma("#c22a08", "#ff9a1e", "#fff0a0"), fuoco: fiamma("#5a2ad0", "#6ab8ff", "#ffffff"),
    fango: (c, f, r) => { c.rotate(f * 0.1); c.beginPath(); for (let j = 0; j < 18; j++) { const a = (j * PI) / 9, l = r * (0.72 + 0.3 * caso(j * 3)); c.lineTo(l * Math.cos(a), l * Math.sin(a)); } c.closePath(); riempi(c, "#8a5228"); c.fillStyle = "rgba(255,235,205,.55)"; giro7(c, -r * 0.25, -r * 0.3, r * 0.2, r * 0.11); c.fill(); },
    cacca: (c, f, r) => { [[0.55, 0.95, 0.36], [0.1, 0.72, 0.32], [-0.32, 0.48, 0.27]].forEach((q) => { giro7(c, 0, r * q[0], r * q[1], r * q[2]); riempi(c, "#8a4e22"); }); c.beginPath(); c.moveTo(-r * 0.26, -r * 0.5); c.quadraticCurveTo(-r * 0.05, -r * 1.15, r * 0.2, -r * 0.95); c.quadraticCurveTo(r * 0.3, -r * 0.7, r * 0.24, -r * 0.46); riempi(c, "#9c5c2a"); },
    dado: (c, f, r) => { c.rotate(f * 0.22); c.beginPath(); c.rect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5); riempi(c, "#e0202c", 6); c.fillStyle = "#fff"; [[-0.4, -0.4], [0.4, 0.4], [0, 0], [-0.4, 0.4], [0.4, -0.4]].forEach((q) => { giro7(c, q[0] * r, q[1] * r, r * 0.15); c.fill(); }); },
    zoccolo: (c, f, r) => { c.rotate(f * 0.28); c.beginPath(); c.moveTo(-r, -r * 0.35); c.quadraticCurveTo(-r * 0.6, -r * 0.6, -r * 0.1, -r * 0.25); c.quadraticCurveTo(r * 0.5, -r * 0.75, r * 1.05, -r * 0.05); c.quadraticCurveTo(r * 1.1, r * 0.35, r * 0.6, r * 0.42); c.lineTo(-r * 0.9, r * 0.42); c.closePath(); riempi(c, "#c98a3e"); },
    bigodino: (c, f, r) => { c.rotate(f * 0.25); c.beginPath(); c.rect(-r * 0.9, -r * 0.5, r * 1.8, r); riempi(c, "#ff4aa2"); c.strokeStyle = "rgba(60,0,30,.6)"; c.lineWidth = r * 0.09; for (let j = -3; j < 4; j++) { c.beginPath(); c.moveTo(j * r * 0.24, -r * 0.42); c.lineTo(j * r * 0.24, r * 0.42); c.stroke(); } giro7(c, r * 0.9, 0, r * 0.2, r * 0.5); riempi(c, "#ffb0d8", 4); },
    tarma: (c, f, r) => { const a = Math.sin(f * 1.3) * 0.5; [-1, 1].forEach((k) => { c.save(); c.scale(k, 1); c.rotate(-a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.7, -r * 0.95, r, -r * 0.1); c.quadraticCurveTo(r * 0.6, r * 0.6, 0, r * 0.2); riempi(c, "#c69a58", 4); c.restore(); }); giro7(c, 0, 0, r * 0.18, r * 0.5); riempi(c, "#6a4522", 4); },
    mosca: (c, f, r) => { const a = 0.5 + 0.5 * Math.sin(f * 2.4); [-1, 1].forEach((k) => { giro7(c, k * r * 0.45, -r * 0.4, r * 0.55, r * (0.12 + 0.25 * a)); riempi(c, "rgba(220,240,255,.8)", 3); }); giro7(c, 0, 0, r * 0.5, r * 0.36); riempi(c, "#2c2a38", 3); giro7(c, r * 0.42, -r * 0.05, r * 0.2); riempi(c, "#e0323c", 3); },
    pallon: (c, f, r) => { c.rotate(f * 0.18); palla(c, r * 0.95, "#ffffff", "#c8ccd8"); c.strokeStyle = "#3a56b8"; c.lineWidth = r * 0.1; [0, 2.1, 4.2].forEach((a) => { c.beginPath(); c.arc(r * Math.cos(a), r * Math.sin(a), r * 0.85, a + 2.3, a + 4); c.stroke(); }); },
    multa: (c, f, r) => { c.rotate(0.2 * Math.sin(f * 0.5)); c.beginPath(); c.rect(-r * 0.7, -r * 0.9, r * 1.4, r * 1.8); riempi(c, "#fff6d8"); c.fillStyle = "#e23a3a"; c.fillRect(-r * 0.55, -r * 0.75, r * 1.1, r * 0.3); c.fillStyle = "#9a94a8"; [-0.2, 0.05, 0.3, 0.55].forEach((y) => c.fillRect(-r * 0.5, r * y, r, r * 0.09)); },
    paletta: (c, f, r) => { linea(c, [[0, r * 0.4], [0, r * 1.5]], "#f4f4fa", r * 0.22); giro7(c, 0, 0, r * 0.85); riempi(c, "#ffffff"); giro7(c, 0, 0, r * 0.58); riempi(c, "#e8141c", 0); },
    nuvola: (c, f, r) => { [[-0.55, 0.1, 0.5], [0.5, 0.12, 0.5], [0, -0.22, 0.68], [0, 0.22, 0.55]].forEach((q) => { giro7(c, q[0] * r, q[1] * r, q[2] * r); riempi(c, "#4a4760", 5); }); [[-0.5, 0.1, 0.42], [0.45, 0.12, 0.42], [0, -0.2, 0.58], [0, 0.2, 0.5]].forEach((q) => { giro7(c, q[0] * r, q[1] * r, q[2] * r); riempi(c, "#5a5674", 0); }); c.beginPath(); c.moveTo(r * 0.1, r * 0.4); c.lineTo(-r * 0.25, r * 1); c.lineTo(r * 0.05, r * 0.95); c.lineTo(-r * 0.1, r * 1.5); c.lineTo(r * 0.4, r * 0.8); c.lineTo(r * 0.12, r * 0.82); c.closePath(); riempi(c, "#ffe23c", 4); },
    barattolo: (c, f, r) => { c.rotate(f * 0.2); c.beginPath(); c.rect(-r * 0.6, -r * 0.7, r * 1.2, r * 1.4); riempi(c, "#b4694a"); c.fillStyle = "rgba(255,255,255,.35)"; [-0.45, -0.1, 0.25].forEach((y) => c.fillRect(-r * 0.55, r * y, r * 1.1, r * 0.09)); giro7(c, 0, -r * 0.7, r * 0.6, r * 0.2); riempi(c, "#5a2c1e", 4); },
    canetto: (c, f, r) => { c.rotate(0.12 * Math.sin(f)); giro7(c, -r * 0.3, 0, r * 0.75, r * 0.4); riempi(c, "#fff4e2"); giro7(c, r * 0.55, -r * 0.15, r * 0.42, r * 0.38); riempi(c, "#fff4e2"); giro7(c, r * 0.35, -r * 0.4, r * 0.2, r * 0.3); riempi(c, "#c06a2a", 4); giro7(c, r * 0.95, -r * 0.12, r * 0.12); riempi(c, "#201820", 0); giro7(c, r * 0.65, -r * 0.24, r * 0.07); riempi(c, "#201820", 0); linea(c, [[r * 0.1, -r * 0.2], [-r * 0.6, -r * 0.5], [-r * 1.3, -r * 0.35 + r * 0.2 * Math.sin(f)]], "#d8202c", r * 0.2); },
    limone: null, sorriso: (c, f, r) => { c.beginPath(); c.moveTo(-r, -r * 0.35); c.quadraticCurveTo(0, r * 0.15, r, -r * 0.35); c.quadraticCurveTo(r * 0.75, r * 0.7, 0, r * 0.75); c.quadraticCurveTo(-r * 0.75, r * 0.7, -r, -r * 0.35); riempi(c, "#ffffff"); c.strokeStyle = "rgba(30,20,40,.55)"; c.lineWidth = r * 0.06; [-0.5, -0.2, 0.1, 0.4].forEach((x) => { c.beginPath(); c.moveTo(x * r, -r * 0.2); c.lineTo(x * r, r * 0.65); c.stroke(); }); },
    bolla: (c, f, r) => { giro7(c, 0, 0, r * 0.9); c.fillStyle = "rgba(120,240,190,.42)"; c.fill(); c.lineWidth = r * 0.1; c.strokeStyle = "#d8ffe8"; c.stroke(); c.fillStyle = "#fff"; giro7(c, -r * 0.35, -r * 0.4, r * 0.2, r * 0.12); c.fill(); },
    goccia: (c, f, r) => { c.beginPath(); c.moveTo(-r * 1.2, 0); c.quadraticCurveTo(r * 0.1, -r * 0.8, r * 0.75, 0); c.quadraticCurveTo(r * 0.1, r * 0.8, -r * 1.2, 0); riempi(c, "#58c8ff"); c.fillStyle = "#fff"; giro7(c, r * 0.2, -r * 0.18, r * 0.2, r * 0.1); c.fill(); },
    ghiaccio: (c, f, r) => { c.beginPath(); c.moveTo(r * 1.2, 0); c.lineTo(-r * 0.5, -r * 0.42); c.lineTo(-r * 0.9, 0); c.lineTo(-r * 0.5, r * 0.42); c.closePath(); riempi(c, "#a8e4ff"); c.beginPath(); c.moveTo(r * 1.1, 0); c.lineTo(-r * 0.5, -r * 0.34); c.lineTo(-r * 0.6, 0); c.closePath(); riempi(c, "#f2fcff", 0); },
    mezaluna: (c, f, r) => { c.rotate(f * 0.3); c.beginPath(); c.arc(0, 0, r, 0.6, 5.7); c.arc(r * 0.4, 0, r * 0.72, 5.3, 1, true); c.closePath(); riempi(c, "#b98aff"); },
    saetta: (c, f, r) => { c.beginPath(); [[0.3, -1.1], [-0.6, 0.15], [-0.05, 0.12], [-0.35, 1.1], [0.65, -0.25], [0.1, -0.2]].forEach((q) => c.lineTo(q[0] * r, q[1] * r)); c.closePath(); riempi(c, "#ffe23c"); },
    sole: (c, f, r) => { c.rotate(f * 0.1); stella(c, r * 1.2, 11, 0.62); riempi(c, "#ff8a12"); c.rotate(-f * 0.22); stella(c, r * 0.98, 9, 0.7); riempi(c, "#ffc428", 0); giro7(c, 0, 0, r * 0.5); riempi(c, "#fff3b0", 0); },
    scura: (c, f, r) => { stella(c, r * 1.05, 7, 0.5); riempi(c, "#3a0a66"); c.beginPath(); [[-1.2, -0.25], [-0.25, -0.4], [-0.4, 0.05], [0.5, -0.2], [0.2, 0.2], [1.25, 0.15], [0.1, 0.62], [0.2, 0.3], [-0.75, 0.42], [-0.5, 0]].forEach((q) => c.lineTo(q[0] * r, q[1] * r)); c.closePath(); riempi(c, f % 6 < 3 ? "#c878ff" : "#f2dcff", 4); },
    azura: (c, f, r) => { c.rotate(0.25 * Math.sin(f)); c.beginPath(); [[-1.3, 0.1], [-0.5, -0.55], [-0.35, -0.05], [0.35, -0.6], [0.3, -0.1], [1.3, -0.3], [0.5, 0.5], [0.3, 0.08], [-0.35, 0.62], [-0.45, 0.15]].forEach((q) => c.lineTo(q[0] * r, q[1] * r)); c.closePath(); riempi(c, f % 6 < 3 ? "#35ecff" : "#d8fdff"); },
    spiga: (c, f, r) => { c.rotate(f * 0.14); linea(c, [[-r * 1.2, 0], [r * 0.8, 0]], "#b98420", 4); for (let j = 0; j < 4; j++) [-1, 1].forEach((k) => { c.save(); c.translate(r * (-0.35 + 0.36 * j), k * r * 0.2); c.rotate(k * 0.55); giro7(c, 0, 0, r * 0.32, r * 0.16); riempi(c, "#ffc83a", 3); c.restore(); }); c.save(); c.translate(r, 0); giro7(c, 0, 0, r * 0.3, r * 0.16); riempi(c, "#ffc83a", 3); c.restore(); },
    celeste: (c, f, r) => { const o = 0.16 * Math.sin(f * 0.6); c.beginPath(); c.moveTo(-r * 1.55, r * o); c.quadraticCurveTo(-r * 0.5, -r * 1.05, r * 0.35, -r * 0.72); c.quadraticCurveTo(r * 1.15, -r * 0.4, r * 1.1, 0); c.quadraticCurveTo(r * 1.05, r * 0.72, r * 0.2, r * 0.74); c.quadraticCurveTo(-r * 0.7, r * 0.7, -r * 1.55, r * o); riempi(c, "#1f86ff"); c.beginPath(); c.moveTo(-r * 0.75, r * o * 0.5); c.quadraticCurveTo(0, -r * 0.6, r * 0.55, -r * 0.35); c.quadraticCurveTo(r * 0.95, 0, r * 0.45, r * 0.42); c.quadraticCurveTo(-r * 0.1, r * 0.5, -r * 0.75, r * o * 0.5); riempi(c, "#9fe4ff", 0); giro7(c, r * 0.45, 0, r * 0.3, r * 0.24); riempi(c, "#ffffff", 0); },
    botesea: (c, f, r) => { c.rotate(f * 0.16); c.beginPath(); c.moveTo(-r * 1.05, -r * 0.6); c.quadraticCurveTo(0, -r * 1.02, r * 1.05, -r * 0.6); c.lineTo(r * 1.05, r * 0.6); c.quadraticCurveTo(0, r * 1.02, -r * 1.05, r * 0.6); c.closePath(); riempi(c, "#b5671f"); [-0.35, 0, 0.35].forEach((y) => linea(c, [[-r * 0.98, r * y], [r * 0.98, r * y]], "#6d3a10", 2)); [-0.62, 0.62].forEach((x) => linea(c, [[r * x, -r * 0.74], [r * x, r * 0.74]], "#ffcf4a", 7)); stella(c, r * 0.42, 8, 0.6); riempi(c, "#ffd44a", 2); },
    zoiel: (c, f, r) => { const q = [["#ff3348", "#ffa3ab"], ["#2f7dff", "#aed0ff"], ["#1fc45a", "#a8f5c0"], ["#e04cff", "#f5c0ff"], ["#ffb820", "#ffeaa8"]][Math.floor(f / 9) % 5]; c.rotate(f * 0.12); c.beginPath(); [[-1, 0], [-0.5, -0.72], [0.5, -0.72], [1, 0], [0.5, 0.72], [-0.5, 0.72]].forEach((p) => c.lineTo(p[0] * r, p[1] * r)); c.closePath(); riempi(c, q[0]); c.beginPath(); [[-0.52, 0], [-0.24, -0.4], [0.24, -0.4], [0.52, 0], [0.24, 0.4], [-0.24, 0.4]].forEach((p) => c.lineTo(p[0] * r, p[1] * r)); c.closePath(); riempi(c, q[1], 0); linea(c, [[-r * 0.95, 0], [-r * 0.52, 0]], INK, 2); linea(c, [[r * 0.95, 0], [r * 0.52, 0]], INK, 2); },
    marso: (c, f, r) => { giro7(c, 0, 0, r * (1 + 0.04 * Math.sin(f * 0.5))); riempi(c, "#6fd60f"); [[-0.35, -0.3, 0.28], [0.32, 0.22, 0.34], [-0.28, 0.42, 0.2], [0.4, -0.42, 0.18]].forEach((p, i) => { giro7(c, r * p[0], r * p[1], r * p[2]); riempi(c, i % 2 ? "#3f8f08" : "#d8ff5a", 0); }); [-0.45, 0.1, 0.55].forEach((x, i) => { const l = r * (0.9 + 0.35 * Math.abs(Math.sin(f * 0.13 + i * 2))); linea(c, [[r * x, r * 0.6], [r * x, l]], "#8bee1c", 6); giro7(c, r * x, l, 6); riempi(c, "#8bee1c", 0); }); },
    nota: (c, f, r) => { c.rotate(0.22 * Math.sin(f * 0.35)); const q = ["#ffd23a", "#ff6a5a", "#5ac8ff"][Math.floor(f / 14) % 3], due = Math.floor(f / 28) % 2; c.lineCap = "butt"; if (due) { [[-0.62, 0.62], [0.62, 0.42]].forEach((p) => linea(c, [[r * (p[0] + 0.3), r * p[1]], [r * (p[0] + 0.3), r * (p[1] - 1.5)]], INK, 9)); c.beginPath(); c.moveTo(-r * 0.4, -r * 0.92); c.lineTo(r * 1, -r * 1.12); c.lineTo(r * 1, -r * 0.74); c.lineTo(-r * 0.4, -r * 0.54); c.closePath(); riempi(c, q, 4); [[-0.62, 0.62], [0.62, 0.42]].forEach((p) => { giro7(c, r * p[0], r * p[1], r * 0.42, r * 0.32); riempi(c, q); }); } else { linea(c, [[r * 0.2, r * 0.5], [r * 0.2, -r * 1.1]], INK, 9); c.beginPath(); c.moveTo(r * 0.2, -r * 1.1); c.quadraticCurveTo(r * 1.05, -r * 0.7, r * 0.72, r * 0.02); c.quadraticCurveTo(r * 0.75, -r * 0.42, r * 0.2, -r * 0.5); c.closePath(); riempi(c, q, 4); giro7(c, -r * 0.18, r * 0.58, r * 0.5, r * 0.38); riempi(c, q); } },
    cana: (c, f, r) => { [[-0.62, 1.1], [0, 1.6], [0.62, 1.25]].forEach((p) => { const x = r * p[0], h = r * p[1]; c.beginPath(); c.moveTo(x - r * 0.29, -h); c.lineTo(x + r * 0.29, -h); c.lineTo(x + r * 0.29, r * 0.9); c.lineTo(x, r * 1.25); c.lineTo(x - r * 0.29, r * 0.9); c.closePath(); riempi(c, "#e0a01e", 4); c.fillStyle = "#ffe48a"; c.fillRect(x - r * 0.17, -h + r * 0.12, r * 0.1, h + r * 0.6); c.fillStyle = INK; c.fillRect(x - r * 0.15, r * 0.34, r * 0.3, r * 0.2); giro7(c, x, -h, r * 0.29, r * 0.1); riempi(c, "#7a4a08", 3); }); },
    borsea: (c, f, r) => { c.rotate(0.3 * Math.sin(f * 0.3)); c.beginPath(); c.moveTo(-r * 0.6, -r * 0.35); c.bezierCurveTo(-r * 1.35, r * 0.2, -r * 1.05, r * 1.1, 0, r * 1.1); c.bezierCurveTo(r * 1.05, r * 1.1, r * 1.35, r * 0.2, r * 0.6, -r * 0.35); c.closePath(); riempi(c, "#8a3218"); [-0.45, 0, 0.45].forEach((p) => linea(c, [[r * p * 0.6, -r * 0.2], [r * p, r * 0.35]], "#4a160a", 4)); c.beginPath(); c.ellipse(-r * 0.42, r * 0.5, r * 0.16, r * 0.3, 0.3, 0, 7); c.fillStyle = "#c8623a"; c.fill(); [-0.3, 0, 0.3].forEach((p) => { giro7(c, r * p, -r * 0.55 - (p ? 0 : r * 0.1), r * 0.24, r * 0.2); riempi(c, "#ffd23a", 3); }); giro7(c, 0, -r * 0.36, r * 0.66, r * 0.17); riempi(c, "#e8a818", 4); [-0.13, 0.13].forEach((p) => { giro7(c, r * p, -r * 0.92, r * 0.14, r * 0.14); riempi(c, "#ffd23a", 3); }); },
    capeo: (c, f, r) => { c.rotate(f * 0.32); giro7(c, 0, r * 0.3, r * 1.4, r * 0.42); riempi(c, "#9a5a24"); giro7(c, 0, r * 0.22, r * 1.05, r * 0.24); c.fillStyle = "#6a3a14"; c.fill(); c.beginPath(); c.moveTo(-r * 0.66, r * 0.28); c.bezierCurveTo(-r * 0.7, -r * 0.5, -r * 0.55, -r * 0.95, -r * 0.28, -r * 0.88); c.quadraticCurveTo(0, -r * 0.62, r * 0.28, -r * 0.88); c.bezierCurveTo(r * 0.55, -r * 0.95, r * 0.7, -r * 0.5, r * 0.66, r * 0.28); c.quadraticCurveTo(0, r * 0.5, -r * 0.66, r * 0.28); c.closePath(); riempi(c, "#b06a2c"); c.beginPath(); c.moveTo(-r * 0.67, -r * 0.08); c.quadraticCurveTo(0, r * 0.14, r * 0.67, -r * 0.08); c.lineTo(r * 0.66, r * 0.26); c.quadraticCurveTo(0, r * 0.48, -r * 0.66, r * 0.26); c.closePath(); riempi(c, "#d8322a", 4); },
    dighelo: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("DÌGHELO TI!", 0, 0); c.fillStyle = "#ffd23a"; c.fillText("DÌGHELO TI!", 0, 0); c.restore(); },
    dighel: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("DÌGHEL!", 0, 0); c.fillStyle = "#ff5a4a"; c.fillText("DÌGHEL!", 0, 0); c.restore(); },
    indrio: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("TORNA INDRIO!", 0, 0); c.fillStyle = "#fff5c3"; c.fillText("TORNA INDRIO!", 0, 0); c.restore(); },
    cra: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("CRAAA!", 0, 0); c.fillStyle = "#d08aff"; c.fillText("CRAAA!", 0, 0); c.restore(); },
    ruar: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("ROAAAR!", 0, 0); c.fillStyle = "#ffd84a"; c.fillText("ROAAAR!", 0, 0); c.restore(); },
    bau: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("BAU!", 0, 0); c.fillStyle = "#8ae0ff"; c.fillText("BAU!", 0, 0); c.restore(); },
    amen: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("ZAAAM!", 0, 0); c.fillStyle = "#ffc21e"; c.fillText("ZAAAM!", 0, 0); c.restore(); },
    atenti: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("ATENTI!", 0, 0); c.fillStyle = "#d8e85a"; c.fillText("ATENTI!", 0, 0); c.restore(); },
    mazza: (c, f, r) => { c.rotate(0.6 + 0.25 * Math.sin(f * 0.3)); c.beginPath(); c.rect(-r * 0.16, r * 0.2, r * 0.32, r * 1.3); riempi(c, "#c8901e", 4); for (let j = 0; j < 9; j++) { c.save(); c.rotate((j * PI) / 4.5); c.beginPath(); c.moveTo(-r * 0.2, -r * 0.55); c.lineTo(0, -r * 1.12); c.lineTo(r * 0.2, -r * 0.55); c.closePath(); riempi(c, "#ffd860", 3); c.restore(); } giro7(c, 0, 0, r * 0.68); riempi(c, "#e0a828", 4); giro7(c, -r * 0.22, -r * 0.24, r * 0.2, r * 0.14); c.fillStyle = "#fff0b0"; c.fill(); },
    stema: (c, f, r) => { c.rotate(0.14 * Math.sin(f * 0.25)); const s = (k) => { c.beginPath(); c.moveTo(0, -r * k); c.lineTo(r * 0.85 * k, -r * 0.72 * k); c.quadraticCurveTo(r * 0.9 * k, r * 0.45 * k, 0, r * 1.1 * k); c.quadraticCurveTo(-r * 0.9 * k, r * 0.45 * k, -r * 0.85 * k, -r * 0.72 * k); c.closePath(); }; s(1.05); riempi(c, "#e8b02a"); s(0.8); riempi(c, "#223a86", 3); [-0.4, 0, 0.4].forEach((y) => { giro7(c, 0, r * y, r * 0.34, r * 0.13); riempi(c, "#ffd23a", 2); }); },
    martel: (c, f, r) => { c.rotate(0.1 * Math.sin(f * 0.3)); c.beginPath(); c.moveTo(-r * 1.3, r * 0.5); c.quadraticCurveTo(-r * 0.9, -r * 0.45, -r * 0.2, -r * 0.45); c.lineTo(r * 0.55, -r * 0.4); c.lineTo(r * 0.55, r * 0.2); c.lineTo(r * 0.1, r * 0.4); c.lineTo(-r * 0.35, r * 0.4); c.quadraticCurveTo(-r * 0.5, 0, -r * 0.8, r * 0.1); c.quadraticCurveTo(-r * 1.1, r * 0.25, -r * 1.3, r * 0.5); c.closePath(); riempi(c, "#8d8a92"); c.beginPath(); c.rect(r * 0.5, -r * 0.55, r * 0.5, r * 0.9); riempi(c, "#c4c2ca", 5); giro7(c, 0, -r * 0.24, r * 0.26, r * 0.1); c.fillStyle = INK; c.fill(); },
    atrezo: (c, f, r) => {                                    // cinque attrezzi rotti: sega, manico, cacciavite, pinza, chiave
      const n = Math.floor(f / 1000) % 5; c.rotate((f % 1000) * 0.17 + n);
      if (n === 0) { c.beginPath(); c.moveTo(-r * 0.4, -r * 0.4); c.lineTo(r * 1.1, -r * 0.3); c.lineTo(r * 0.85, -r * 0.05); c.lineTo(r * 1.05, r * 0.1); for (let i = 0; i < 7; i++) { c.lineTo(r * (0.95 - i * 0.2), r * 0.42); c.lineTo(r * (0.85 - i * 0.2), r * 0.22); } c.closePath(); riempi(c, "#c9ced6", 4); c.beginPath(); c.rect(-r * 1.1, -r * 0.5, r * 0.75, r * 0.95); riempi(c, "#b8662a", 4); giro7(c, -r * 0.74, 0, r * 0.18, r * 0.24); c.fillStyle = INK; c.fill(); }
      else if (n === 1) { c.beginPath(); c.moveTo(-r * 1.1, -r * 0.18); c.lineTo(r * 0.6, -r * 0.16); c.lineTo(r * 0.8, -r * 0.3); c.lineTo(r * 0.85, -r * 0.02); c.lineTo(r * 1.1, 0); c.lineTo(r * 0.7, r * 0.18); c.lineTo(-r * 1.1, r * 0.2); c.closePath(); riempi(c, "#c98a48", 4); linea(c, [[-r * 0.9, 0], [r * 0.5, 0]], "#7a4a1c", 3); }
      else if (n === 2) { linea(c, [[0, 0], [r * 0.6, 0], [r * 1.05, -r * 0.4]], "#c9ced6", 9); c.beginPath(); c.rect(-r * 1.1, -r * 0.3, r * 1.1, r * 0.6); riempi(c, "#e8b81e", 4); c.fillStyle = "#c22a1a"; c.fillRect(-r * 0.9, -r * 0.1, r * 0.75, r * 0.18); }
      else if (n === 3) { linea(c, [[-r * 1, r * 0.55], [0, 0], [r * 0.9, -r * 0.35]], "#d8322a", 14); linea(c, [[-r * 1, -r * 0.45], [0, 0], [r * 0.55, r * 0.3]], "#d8322a", 14); giro7(c, r * 0.1, 0, r * 0.26); riempi(c, "#9aa0aa", 4); }
      else { c.beginPath(); c.rect(-r * 0.7, -r * 0.17, r * 1.4, r * 0.34); riempi(c, "#9aa0aa", 4); giro7(c, r * 0.85, 0, r * 0.42); riempi(c, "#9aa0aa", 4); c.beginPath(); c.moveTo(r * 0.75, -r * 0.16); c.lineTo(r * 1.4, -r * 0.24); c.lineTo(r * 1.4, r * 0.24); c.lineTo(r * 0.75, r * 0.16); c.closePath(); c.fillStyle = INK; c.fill(); giro7(c, -r * 0.8, 0, r * 0.3); riempi(c, "#9aa0aa", 4); }
    },
    piron: (c, f, r) => { c.beginPath(); c.moveTo(-r * 1.6, -r * 0.16); c.lineTo(-r * 0.3, -r * 0.08); c.quadraticCurveTo(0, -r * 0.5, r * 0.4, -r * 0.5); for (let j = 0; j < 4; j++) { const y = r * (-0.5 + j * 0.29); c.lineTo(r * 1.5, y); c.lineTo(r * 1.5, y + r * 0.11); if (j < 3) { c.lineTo(r * 0.55, y + r * 0.13); c.lineTo(r * 0.55, y + r * 0.27); } } c.lineTo(r * 0.4, r * 0.5); c.quadraticCurveTo(0, r * 0.5, -r * 0.3, r * 0.08); c.lineTo(-r * 1.6, r * 0.16); c.closePath(); riempi(c, "#d4d2da", 4); },
    lama: (c, f, r) => { c.rotate(f * 0.12); c.beginPath(); c.moveTo(-r * 1.1, -r * 0.35); c.quadraticCurveTo(r * 0.6, -r * 0.95, r * 1.2, r * 0.8); c.quadraticCurveTo(r * 0.45, -r * 0.1, -r * 1.0, r * 0.12); c.closePath(); riempi(c, "#262230"); linea(c, [[-r * 0.9, -r * 0.18], [r * 0.1, -r * 0.36], [r * 0.8, r * 0.2]], "#ffc21e", 3); giro7(c, -r * 1.0, -r * 0.12, r * 0.24); riempi(c, "#e8b02a", 4); },
    aureola: (c, f, r) => { c.rotate(-0.25 + 0.15 * Math.sin(f * 0.2)); [[r * 0.5, INK], [r * 0.3, "#ffd21e"], [r * 0.1, "#fff6b0"]].forEach((e) => { giro7(c, 0, 0, r, r * 0.42); c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); }); },
    ventaglio: (c, f, r) => { c.rotate(0.25 * Math.sin(f * 0.25)); for (let j = 0; j < 9; j++) { const a = -PI + (j * PI) / 9, b = a + PI / 9; c.beginPath(); c.moveTo(0, r * 0.5); c.lineTo(r * 1.3 * Math.cos(a), r * 0.5 + r * 1.3 * Math.sin(a)); c.lineTo(r * 1.38 * Math.cos((a + b) / 2), r * 0.5 + r * 1.38 * Math.sin((a + b) / 2)); c.lineTo(r * 1.3 * Math.cos(b), r * 0.5 + r * 1.3 * Math.sin(b)); c.closePath(); riempi(c, j % 2 ? "#e8508a" : "#ff86b4", 4); } c.beginPath(); c.arc(0, r * 0.5, r * 0.46, PI, 0); c.closePath(); riempi(c, "#e8b02a", 4); giro7(c, 0, r * 0.5, r * 0.14); riempi(c, "#fff0b0", 3); },
    sepia: (c, f, r) => { giro7(c, 0, 0, r * (0.86 + 0.06 * Math.sin(f * 0.5)), r * (0.78 - 0.06 * Math.sin(f * 0.5))); riempi(c, "#2c1c48"); [[-1, 0.4, 0.24], [-1.15, -0.35, 0.17], [-0.6, -0.8, 0.2]].forEach((p) => { giro7(c, r * p[0], r * p[1], r * p[2]); riempi(c, "#2c1c48", 3); }); giro7(c, r * 0.25, -r * 0.3, r * 0.26, r * 0.16); c.fillStyle = "#b9a4e8"; c.fill(); },
    perlanera: (c, f, r) => { palla(c, r, "#8a6aa8", "#120a1e"); giro7(c, -r * 0.3, -r * 0.4, r * 0.26, r * 0.17); c.fillStyle = "#f4e4ff"; c.fill(); },
    tentacoeo: (c, f, r) => { c.lineCap = c.lineJoin = "round"; const s = Math.sin(f * 0.15) * r * 0.2, via = () => { c.beginPath(); c.moveTo(0, r * 1.2); c.bezierCurveTo(-r * 0.9, r * 0.3, r * 0.9 + s, -r * 0.4, s, -r * 1.1); c.bezierCurveTo(-r * 0.5 + s, -r * 1.7, r * 0.7 + s, -r * 1.9, r * 0.45 + s, -r * 1.25); }; [[r * 0.62, INK], [r * 0.44, "#1f6b66"], [r * 0.16, "#4fb0a4"]].forEach((e) => { via(); c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); }); [[-0.08, 0.72], [0.12, 0.2], [0.3, -0.3]].forEach((p) => { giro7(c, r * p[0], r * p[1], r * 0.13); riempi(c, "#e8b8c8", 3); }); },
    falce: (c, f, r) => { c.rotate(f * 0.1); c.beginPath(); c.moveTo(-r * 0.5, r * 1.2); c.lineTo(-r * 0.28, r * 1.25); c.lineTo(-r * 0.1, -r * 0.2); c.quadraticCurveTo(r * 0.9, -r * 0.3, r * 1.2, r * 0.75); c.quadraticCurveTo(r * 1.25, -r * 0.8, r * 0.1, -r * 0.95); c.quadraticCurveTo(-r * 0.7, -r * 0.95, -r * 0.45, -r * 0.4); c.closePath(); riempi(c, "#f0dfba"); linea(c, [[-r * 0.36, r * 0.9], [-r * 0.24, -r * 0.3]], "#a8885a", 3); },
    pugnon: (c, f, r) => { c.beginPath(); c.moveTo(-r * 2.4, -r * 0.42); c.lineTo(-r * 0.6, -r * 0.5); c.lineTo(-r * 0.6, r * 0.5); c.lineTo(-r * 2.4, r * 0.5); c.closePath(); riempi(c, "#d84a5c"); c.beginPath(); c.rect(-r * 1.7, -r * 0.62, r * 0.95, r * 1.24); riempi(c, "#2c2228"); [-1.76, -0.86].forEach((x) => { c.beginPath(); c.rect(r * x, -r * 0.68, r * 0.2, r * 1.36); riempi(c, "#f0b020", 4); }); giro7(c, -r * 1.22, 0, r * 0.3); riempi(c, "#f0b020", 4); [-1.32, -1.12].forEach((x) => { giro7(c, r * x, 0, r * 0.06, r * 0.13); c.fillStyle = INK; c.fill(); }); giro7(c, 0, 0, r * 0.74, r * 0.66); riempi(c, "#e2566a"); [-0.32, 0, 0.32].forEach((y) => linea(c, [[r * 0.2, r * y], [r * 0.66, r * y]], "#7a1a2a", 4)); },
    giada: (c, f, r) => { c.beginPath(); c.rect(-r * 1.5, -r * 0.62, r * 0.62, r * 1.24); riempi(c, "#e8b02a"); giro7(c, r * 0.05, 0, r * 0.98, r * 0.82); riempi(c, "#2f9a5c"); [-0.42, 0.02, 0.44].forEach((y) => { giro7(c, r * 0.82, r * y, r * 0.26, r * 0.23); riempi(c, "#48b876", 4); }); giro7(c, -r * 0.2, -r * 0.38, r * 0.4, r * 0.17); c.fillStyle = "#c8ffe0"; c.fill(); },
    animeta: (c, f, r) => { const s = r * 0.12 * Math.sin(f * 0.2); c.beginPath(); c.moveTo(-r * 0.7, r * 0.8); c.bezierCurveTo(-r * 0.9, -r * 1.3, r * 0.9, -r * 1.3, r * 0.7, r * 0.8); c.quadraticCurveTo(r * 0.45, r * 0.4 + s, r * 0.22, r * 0.85); c.quadraticCurveTo(0, r * 0.45 - s, -r * 0.24, r * 0.85); c.quadraticCurveTo(-r * 0.46, r * 0.4 + s, -r * 0.7, r * 0.8); c.closePath(); riempi(c, "#f4e8ff", 5); c.fillStyle = INK; [-0.24, 0.26].forEach((x) => { giro7(c, r * x, -r * 0.25, r * 0.1, r * 0.15); c.fill(); }); giro7(c, 0, r * 0.12, r * 0.13, r * 0.1); c.fill(); giro7(c, 0, -r * 1.12, r * 0.42, r * 0.13); c.lineWidth = r * 0.12; c.strokeStyle = "#ffd21e"; c.stroke(); },
    turibolo: (c, f, r) => { c.rotate(0.18 * Math.sin(f * 0.25)); [-0.5, 0, 0.5].forEach((x) => linea(c, [[0, -r * 1.7], [r * x, -r * 0.35]], "#e8b02a", 4)); giro7(c, 0, -r * 1.75, r * 0.16); riempi(c, "#ffd860", 3); c.beginPath(); c.moveTo(-r * 0.2, r * 0.75); c.lineTo(r * 0.2, r * 0.75); c.lineTo(r * 0.38, r * 1.12); c.lineTo(-r * 0.38, r * 1.12); c.closePath(); riempi(c, "#c8901e", 4); giro7(c, 0, 0.12 * r, r * 0.8, r * 0.7); riempi(c, "#e8b02a"); c.beginPath(); c.rect(-r * 0.8, -r * 0.02, r * 1.6, r * 0.24); riempi(c, "#c8901e", 3); [-0.5, 0, 0.5].forEach((x) => { giro7(c, r * x, r * 0.1, r * 0.1); c.fillStyle = "#a030d8"; c.fill(); giro7(c, r * x * 0.8, -r * 0.28, r * 0.09, r * 0.13); c.fillStyle = INK; c.fill(); }); for (let j = 0; j < 3; j++) { const u = (f * 0.02 + j / 3) % 1; c.save(); c.globalAlpha *= 0.55 * (1 - u); giro7(c, r * 0.5 * Math.sin(j * 2 + f * 0.05), -r * (0.6 + 1.5 * u), r * (0.2 + 0.4 * u)); c.fillStyle = "#efe6ff"; c.fill(); c.restore(); } },
    diamante: (c, f, r) => { c.rotate(0.12 * Math.sin(f * 0.2)); const P = [[-0.62, -0.7], [0.62, -0.7], [1.05, -0.18], [0, 1.05], [-1.05, -0.18]].map((p) => [r * p[0], r * p[1]]); c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); riempi(c, "#bfe8ff"); [[[-1.05, -0.18], [-0.4, -0.18], [0, 1.05]], [[0.4, -0.18], [1.05, -0.18], [0, 1.05]]].forEach((t, i) => { c.beginPath(); t.forEach((p, j) => (j ? c.lineTo(r * p[0], r * p[1]) : c.moveTo(r * p[0], r * p[1]))); c.closePath(); c.fillStyle = i ? "#7ab8ea" : "#e8f8ff"; c.fill(); }); linea(c, [[-r * 1, -r * 0.18], [r * 1, -r * 0.18]], "#3a6aa8", 2); [[-0.62, -0.7, -0.4], [0, -0.7, -0.4], [0, -0.7, 0.4], [0.62, -0.7, 0.4]].forEach((p) => linea(c, [[r * p[0], r * p[1]], [r * p[2], -r * 0.18]], "#3a6aa8", 2)); const b = Math.max(0, Math.sin(f * 0.18)); c.save(); c.translate(-r * 0.4, -r * 0.45); stella(c, r * 0.42 * b + 0.1, 4, 0.2); c.fillStyle = "#ffffff"; c.fill(); c.restore(); },
    anema: (c, f, r) => { const s = Math.sin(f * 0.25) * r * 0.2; c.beginPath(); c.moveTo(r * 0.85, 0); c.bezierCurveTo(r * 0.8, -r * 0.95, -r * 0.4, -r * 0.95, -r * 0.8, -r * 0.35); c.quadraticCurveTo(-r * 1.5, -r * 0.5 + s, -r * 2.2, -r * 0.1 + s); c.quadraticCurveTo(-r * 1.5, r * 0.1 - s, -r * 1.9, r * 0.6 - s); c.quadraticCurveTo(-r * 1.1, r * 0.5, -r * 0.6, r * 0.62); c.bezierCurveTo(0, r * 1, r * 0.85, r * 0.7, r * 0.85, 0); c.closePath(); riempi(c, "#a040f0", 5); giro7(c, r * 0.15, -r * 0.05, r * 0.52, r * 0.46); c.fillStyle = "#ecd0ff"; c.fill(); c.fillStyle = INK; [[0.36, -0.12], [-0.06, -0.12]].forEach((p) => { giro7(c, r * p[0], r * p[1], r * 0.13, r * 0.17); c.fill(); }); giro7(c, r * 0.18, r * 0.24, r * 0.15, r * 0.1); c.fill(); },
    siabola: (c, f, r) => { c.rotate(f * 0.12); c.beginPath(); c.moveTo(-r * 0.5, -r * 0.13); c.quadraticCurveTo(r * 0.7, -r * 0.3, r * 1.7, r * 0.42); c.quadraticCurveTo(r * 0.6, r * 0.16, -r * 0.5, r * 0.15); c.closePath(); riempi(c, "#dfe4ee", 4); linea(c, [[-r * 0.3, -r * 0.02], [r * 0.9, r * 0.06]], "#ffffff", 3); c.beginPath(); c.arc(-r * 0.75, r * 0.05, r * 0.36, -1.5, 1.5); c.lineWidth = r * 0.24; c.strokeStyle = INK; c.stroke(); c.lineWidth = r * 0.12; c.strokeStyle = "#f0b020"; c.stroke(); c.beginPath(); c.rect(-r * 1.15, -r * 0.1, r * 0.62, r * 0.2); riempi(c, "#7a2a1a", 3); },
    manera: (c, f, r) => { c.rotate(f * 0.1); c.beginPath(); c.rect(-r * 0.12, -r * 1.1, r * 0.24, r * 2.5); riempi(c, "#8a2a1a", 4); c.beginPath(); c.moveTo(-r * 0.1, -r * 0.95); c.quadraticCurveTo(-r * 0.7, -r * 1.35, -r * 0.55, -r * 1.75); c.bezierCurveTo(-r * 1.7, -r * 1.3, -r * 1.7, -r * 0.1, -r * 0.75, r * 0.35); c.quadraticCurveTo(-r * 0.8, -r * 0.2, -r * 0.1, -r * 0.35); c.closePath(); riempi(c, "#8d8f9a"); linea(c, [[-r * 1.05, -r * 0.95], [-r * 0.8, -r * 0.7], [-r * 1.05, -r * 0.45], [-r * 0.82, -r * 0.15]], "#ff8a1a", 5); c.beginPath(); c.moveTo(r * 0.1, -r * 0.85); c.lineTo(r * 0.75, -r * 0.6); c.lineTo(r * 0.1, -r * 0.38); c.closePath(); riempi(c, "#f0b020", 4); },
    martelon: (c, f, r) => { c.rotate(f ? 0.12 * Math.sin(f * 0.25) : 0); c.beginPath(); c.rect(-r * 0.14, -r * 2.4, r * 0.28, r * 1.9); riempi(c, "#a02020"); [-2.4, -0.75].forEach((y) => { c.beginPath(); c.rect(-r * 0.24, r * y, r * 0.48, r * 0.26); riempi(c, "#f0b020", 4); }); c.beginPath(); c.rect(-r * 1.05, -r * 0.55, r * 2.1, r * 1.15); riempi(c, "#7a7884"); [-0.62, 0.42].forEach((x) => { c.beginPath(); c.rect(r * x, -r * 0.6, r * 0.2, r * 1.25); riempi(c, "#e8a81e", 4); }); giro7(c, 0, r * 0.02, r * 0.3); c.lineWidth = r * 0.1; c.strokeStyle = "#ffd860"; c.stroke(); c.beginPath(); c.moveTo(-r * 1.12, -r * 0.3); for (let j = 0; j <= 8; j++) c.quadraticCurveTo(r * (-1.12 + 0.28 * j - 0.14), -r * 0.85, r * (-1.12 + 0.28 * j), -r * (0.34 + 0.12 * (j % 2))); c.closePath(); riempi(c, "#f4fbff", 4); for (let j = 0; j < 7; j++) { const x = r * (-0.95 + 0.31 * j); c.beginPath(); c.moveTo(x - r * 0.1, r * 0.56); c.lineTo(x, r * (0.8 + 0.22 * (j % 3))); c.lineTo(x + r * 0.1, r * 0.56); c.closePath(); riempi(c, "#bfe8ff", 3); } },
    zana: (c, f, r) => { c.rotate(f * 0.14); c.beginPath(); c.moveTo(-r * 0.8, r * 0.55); c.bezierCurveTo(r * 0.5, r * 0.9, r * 1.15, -r * 0.2, r * 0.75, -r * 1.45); c.bezierCurveTo(r * 0.55, -r * 0.4, r * 0.2, -r * 0.05, -r * 0.8, -r * 0.1); c.closePath(); riempi(c, "#f2e2b4"); linea(c, [[-r * 0.4, r * 0.42], [r * 0.3, r * 0.25], [r * 0.7, -r * 0.35]], "#c8a868", 4); c.beginPath(); c.rect(-r * 0.98, -r * 0.2, r * 0.4, r * 0.86); riempi(c, "#f0b020"); giro7(c, -r * 0.78, r * 0.22, r * 0.13); riempi(c, "#d81a3a", 3); },
    mastin: (c, f, r) => { const im = disegno("nfc204-c"), F = DI.nfc204 && DI.nfc204.F.mu; if (!im || !im.cv || !F) return; const w = r * 5, h = (w * F[1]) / F[0]; c.rotate(0.1 * Math.sin(f * 0.4)); c.drawImage(im.cv, -w * 0.72, -h * 0.5, w, h); },
    mascara: (c, f, r) => { const t = f % 2; c.beginPath(); c.moveTo(-r * 0.85, -r); c.quadraticCurveTo(0, -r * 0.72, r * 0.85, -r); c.bezierCurveTo(r * 1.05, r * 0.1, r * 0.6, r * 0.9, 0, r * 1.15); c.bezierCurveTo(-r * 0.6, r * 0.9, -r * 1.05, r * 0.1, -r * 0.85, -r); c.closePath(); riempi(c, "#fbf4e2", 5); c.save(); c.clip(); c.fillStyle = "#e8a81e"; for (let j = -1; j < 2; j++) { c.beginPath(); c.moveTo(j * r * 0.55, -r * 1.05); c.lineTo(j * r * 0.55 + r * 0.2, -r * 0.72); c.lineTo(j * r * 0.55, -r * 0.4); c.lineTo(j * r * 0.55 - r * 0.2, -r * 0.72); c.closePath(); c.fill(); } c.restore(); [-1, 1].forEach((k) => { c.beginPath(); c.moveTo(k * r * 0.16, -r * 0.08); c.quadraticCurveTo(k * r * 0.42, (t ? 0.12 : -0.42) * r, k * r * 0.68, (t ? 0.1 : -0.12) * r); c.quadraticCurveTo(k * r * 0.42, (t ? 0.32 : -0.08) * r, k * r * 0.16, -r * 0.08); c.closePath(); c.fillStyle = INK; c.fill(); }); c.beginPath(); c.moveTo(-r * 0.42, r * (t ? 0.78 : 0.4)); c.quadraticCurveTo(0, r * (t ? 0.3 : 0.98), r * 0.42, r * (t ? 0.78 : 0.4)); c.quadraticCurveTo(0, r * (t ? 0.55 : 0.6), -r * 0.42, r * (t ? 0.78 : 0.4)); c.closePath(); c.fillStyle = INK; c.fill(); },
    fero: (c, f, r) => { c.rotate(f * 0.12); const giro = () => { c.beginPath(); c.arc(0, -r * 0.1, r * 0.72, PI * 0.82, PI * 2.18); c.lineTo(r * 0.52, r * 0.82); c.moveTo(-r * 0.58, r * 0.33); c.lineTo(-r * 0.52, r * 0.82); }; c.lineCap = "round"; c.lineJoin = "round"; [[0.52, INK], [0.4, "#f0a818"], [0.2, "#ffd84a"]].forEach((e) => { giro(); c.lineWidth = r * e[0]; c.strokeStyle = e[1]; c.stroke(); }); for (let j = 0; j < 7; j++) { const a = PI * (0.9 + 0.2 * j); giro7(c, r * 0.72 * Math.cos(a), -r * 0.1 + r * 0.72 * Math.sin(a), r * 0.07); c.fillStyle = INK; c.fill(); } },
    toseg: (c, f, r) => { c.rotate(-1.57 + 0.1 * Math.sin(f * 0.4)); c.beginPath(); c.moveTo(0, -r * 1.3); c.bezierCurveTo(r * 0.35, -r * 0.5, r * 0.85, 0, r * 0.62, r * 0.5); c.bezierCurveTo(r * 0.4, r, -r * 0.4, r, -r * 0.62, r * 0.5); c.bezierCurveTo(-r * 0.85, 0, -r * 0.35, -r * 0.5, 0, -r * 1.3); c.closePath(); riempi(c, "#5ad838"); giro7(c, -r * 0.22, r * 0.35, r * 0.16, r * 0.24); c.fillStyle = "#e4ffc8"; c.fill(); },
    carota: (c, f, r) => { c.rotate(1.57 + 0.12 * Math.sin(f * 0.5)); [-0.4, 0, 0.4].forEach((a) => { c.save(); c.translate(0, r * 0.7); c.rotate(a); c.beginPath(); c.ellipse(0, r * 0.42, r * 0.15, r * 0.48, 0, 0, 7); riempi(c, "#3aa83a", 4); c.restore(); }); c.beginPath(); c.moveTo(0, -r * 1.3); c.bezierCurveTo(r * 0.5, -r * 0.3, r * 0.6, r * 0.6, 0, r * 0.8); c.bezierCurveTo(-r * 0.6, r * 0.6, -r * 0.5, -r * 0.3, 0, -r * 1.3); c.closePath(); riempi(c, "#ff8a1a"); [-0.4, 0, 0.35].forEach((y) => linea(c, [[-r * 0.2, r * y], [r * 0.08, r * (y + 0.05)]], "#c85a08", 3)); },
    malta: (c, f, r) => { c.rotate(0.2 * Math.sin(f * 0.3)); const B = [[-0.45, 0.1, 0.55], [0.4, 0.16, 0.6], [0, -0.28, 0.62], [-0.95, 0.3, 0.24], [0, 0.3, 0.6]]; B.forEach((e) => { giro7(c, e[0] * r, e[1] * r, e[2] * r + r * 0.13, e[2] * r * 0.86 + r * 0.13); c.fillStyle = INK; c.fill(); }); B.forEach((e) => { giro7(c, e[0] * r, e[1] * r, e[2] * r, e[2] * r * 0.86); c.fillStyle = "#a39e94"; c.fill(); }); [[-0.2, -0.45, 0.3], [0.45, -0.05, 0.2]].forEach((e) => { giro7(c, e[0] * r, e[1] * r, e[2] * r, e[2] * r * 0.6); c.fillStyle = "#d0ccc2"; c.fill(); }); for (let j = 0; j < 7; j++) { giro7(c, r * 0.55 * Math.cos(j * 2.1), r * 0.2 + r * 0.4 * Math.sin(j * 1.7), r * 0.06); c.fillStyle = "#5a564e"; c.fill(); } },
    quarel: (c, f, r) => { c.rotate(f * 0.17); c.beginPath(); c.moveTo(-r, -r * 0.3); c.lineTo(-r * 0.7, -r * 0.62); c.lineTo(r * 1.1, -r * 0.62); c.lineTo(r * 1.1, r * 0.2); c.lineTo(r * 0.8, r * 0.56); c.lineTo(-r, r * 0.56); c.closePath(); riempi(c, "#8a2c14", r * 0.14); c.fillStyle = "#d8562a"; c.fillRect(-r * 0.94, -r * 0.27, r * 1.7, r * 0.78); c.fillStyle = "#f0855a"; c.beginPath(); c.moveTo(-r * 0.94, -r * 0.32); c.lineTo(-r * 0.68, -r * 0.57); c.lineTo(r * 1.04, -r * 0.57); c.lineTo(r * 0.78, -r * 0.32); c.closePath(); c.fill(); [-0.5, -0.08, 0.34].forEach((x) => { giro7(c, x * r, r * 0.12, r * 0.13, r * 0.18); c.fillStyle = "#6a1e0c"; c.fill(); }); },
    cicheto: (c, f, r) => { c.rotate(0.24 * Math.sin(f * 0.3)); c.beginPath(); c.ellipse(0, r * 0.4, r * 1.15, r * 0.42, 0, 0, PI); c.lineTo(-r * 1.15, r * 0.1); c.lineTo(r * 1.15, r * 0.1); c.closePath(); riempi(c, "#c8842a", r * 0.13); giro7(c, 0, r * 0.12, r * 1.15, r * 0.36); riempi(c, "#f0c060", r * 0.1); c.beginPath(); for (let j = 0; j <= 16; j++) { const a = PI + (j * PI) / 16, d = 1 + 0.09 * (j % 2); c.lineTo(r * 0.95 * d * Math.cos(a), r * 0.1 + r * 0.72 * d * Math.sin(a)); } c.quadraticCurveTo(0, r * 0.42, -r * 0.95, r * 0.1); c.closePath(); c.lineJoin = "round"; riempi(c, "#fffaf0", r * 0.1); [[-0.4, -0.14], [0.36, -0.1], [0.06, 0.06]].forEach((e) => { giro7(c, e[0] * r, e[1] * r, r * 0.13, r * 0.08); c.fillStyle = "#e0d4bc"; c.fill(); }); [-0.6, 0, 0.6].forEach((a) => { c.save(); c.translate(0, -r * 0.55); c.rotate(a); giro7(c, 0, -r * 0.24, r * 0.15, r * 0.27); riempi(c, "#3aa82a", r * 0.06); c.restore(); }); },
    ombra: (c, f, r) => { c.rotate(0.3 * Math.sin(f * 0.26)); c.lineCap = "round"; [[0.24, INK], [0.1, "#e4f4ff"]].forEach((e) => { c.beginPath(); c.moveTo(0, r * 0.3); c.lineTo(0, r * 1.05); c.moveTo(-r * 0.5, r * 1.1); c.lineTo(r * 0.5, r * 1.1); c.lineWidth = r * e[0]; c.strokeStyle = e[1]; c.stroke(); }); const coppa = () => { c.beginPath(); c.moveTo(-r * 0.62, -r); c.bezierCurveTo(-r * 0.9, r * 0.1, -r * 0.4, r * 0.45, 0, r * 0.45); c.bezierCurveTo(r * 0.4, r * 0.45, r * 0.9, r * 0.1, r * 0.62, -r); c.closePath(); }; coppa(); riempi(c, "#e4f4ff", r * 0.13); c.save(); coppa(); c.clip(); c.fillStyle = "#a8142e"; c.fillRect(-r, -r * 0.42 + r * 0.06 * Math.sin(f * 0.5), r * 2, r * 1.2); c.fillStyle = "#d83a52"; c.fillRect(-r, -r * 0.42 + r * 0.06 * Math.sin(f * 0.5), r * 2, r * 0.1); c.restore(); c.beginPath(); c.moveTo(-r * 0.46, -r * 0.7); c.quadraticCurveTo(-r * 0.58, -r * 0.1, -r * 0.3, r * 0.16); c.lineWidth = r * 0.1; c.strokeStyle = "rgba(255,255,255,.85)"; c.stroke(); },
    nuvoea: (c, f, r) => { const t = f % 24; [[-0.5, 0.25], [0.05, 0.5], [0.55, 0.2]].forEach((e, j) => { const y = r * (0.75 + 0.5 * (((t + j * 8) % 24) / 24)); c.beginPath(); c.moveTo(e[0] * r, y - r * 0.2); c.quadraticCurveTo(e[0] * r + r * 0.16, y + r * 0.12, e[0] * r, y + r * 0.16); c.quadraticCurveTo(e[0] * r - r * 0.16, y + r * 0.12, e[0] * r, y - r * 0.2); riempi(c, "#5ac8ff", 3); }); const g = [[-0.7, 0.18, 0.5], [0.72, 0.16, 0.48], [-0.32, -0.3, 0.56], [0.36, -0.34, 0.54], [0, 0.14, 0.62]]; g.forEach((e) => { giro7(c, e[0] * r, e[1] * r, e[2] * r + 5); c.fillStyle = INK; c.fill(); }); g.forEach((e) => { giro7(c, e[0] * r, e[1] * r, e[2] * r); c.fillStyle = "#4a5470"; c.fill(); }); g.slice(2, 4).forEach((e) => { giro7(c, e[0] * r - r * 0.08, e[1] * r - r * 0.12, e[2] * r * 0.66); c.fillStyle = "#6e7a9a"; c.fill(); }); c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = r * 0.12; [-1, 1].forEach((k) => { c.beginPath(); c.moveTo(k * r * 0.52, -r * 0.24); c.lineTo(k * r * 0.14, -r * 0.04); c.stroke(); giro7(c, k * r * 0.3, r * 0.12, r * 0.09); c.fillStyle = "#ffffff"; c.fill(); }); c.beginPath(); c.arc(0, r * 0.62, r * 0.26, PI * 1.18, PI * 1.82); c.stroke(); },
    caeamaro: (c, f, r) => { c.rotate(f * 0.2); [[0.5, INK], [0.4, "#e08a1a"], [0.24, "#ffc24a"]].forEach((e) => { c.beginPath(); for (let j = 0; j <= 28; j++) { const a = (j * PI) / 14, d = r * (0.72 + 0.06 * (j % 2)); c.lineTo(d * Math.cos(a), d * 0.86 * Math.sin(a)); } c.closePath(); c.lineJoin = "round"; c.lineWidth = r * e[0] * 1.15; c.strokeStyle = e[1]; c.stroke(); }); for (let j = 0; j < 9; j++) { giro7(c, r * 0.74 * Math.cos(j * 0.7), r * 0.64 * Math.sin(j * 0.7), r * 0.06); c.fillStyle = j % 2 ? "#fff0b0" : "#b85a0a"; c.fill(); } },
    gamberon: (c, f, r) => { c.rotate(0.16 * Math.sin(f * 0.4)); c.lineCap = "round"; [[r * 0.15, INK], [r * 0.08, "#ff7a3a"]].forEach((e) => { [-0.5, -0.15].forEach((k) => { c.beginPath(); c.moveTo(r * 0.8, -r * 0.2); c.quadraticCurveTo(r * 1.2, r * (k - 0.8), r * 0.2, r * (k - 1)); c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); }); }); for (let j = 0; j < 5; j++) { c.beginPath(); c.moveTo(r * (0.5 - j * 0.24), r * 0.25); c.lineTo(r * (0.36 - j * 0.24), r * 0.68); c.lineWidth = r * 0.09; c.strokeStyle = "#a82a0a"; c.stroke(); } c.beginPath(); c.moveTo(-r * 0.9, r * 0.5); c.lineTo(-r * 1.4, r * 0.24); c.lineTo(-r * 1.3, r * 0.6); c.lineTo(-r * 1.42, r * 0.96); c.closePath(); riempi(c, "#ff5a2a", r * 0.1); c.beginPath(); c.moveTo(r * 1.15, -r * 0.05); c.bezierCurveTo(r * 0.7, -r * 0.75, -r * 0.6, -r * 0.75, -r * 0.98, r * 0.42); c.lineTo(-r * 0.82, r * 0.66); c.bezierCurveTo(-r * 0.4, r * 0.1, r * 0.4, r * 0.5, r * 1.15, -r * 0.05); c.closePath(); riempi(c, "#ff7a3a", r * 0.12); c.strokeStyle = "#c83a10"; c.lineWidth = r * 0.08; [-0.55, -0.22, 0.1, 0.42].forEach((k) => { c.beginPath(); c.moveTo(r * k, -r * 0.44); c.quadraticCurveTo(r * (k + 0.16), -r * 0.1, r * (k - 0.02), r * 0.16); c.stroke(); }); giro7(c, r * 0.78, -r * 0.18, r * 0.1); c.fillStyle = INK; c.fill(); },
    miasma: (c, f, r) => { c.save(); c.globalCompositeOperation = "lighter"; alone(c, 0, 0, r * 2.2, "#4aff2a", 0.6); c.restore(); palla(c, r, "#d8ffb0", "#1e8a12"); c.save(); c.beginPath(); c.arc(0, 0, r * 0.94, 0, 7); c.clip(); c.lineWidth = r * 0.13; for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(0, 0, r * (0.24 + 0.2 * j), f * 0.2 + j * 1.6, f * 0.2 + j * 1.6 + 3.6); c.strokeStyle = j % 2 ? "rgba(230,255,170,.85)" : "rgba(10,90,20,.7)"; c.stroke(); } c.restore(); giro7(c, -r * 0.34, -r * 0.4, r * 0.2, r * 0.14); c.fillStyle = "#ffffff"; c.fill(); },
    pulze: (c, f, r) => { const s = Math.sin(f * 0.7); c.lineCap = "round"; c.lineJoin = "round"; [[r * 0.22, INK], [r * 0.1, "#c85a3a"]].forEach((e) => { c.lineWidth = e[0]; c.strokeStyle = e[1]; [[0.1, 0.5, 0.42, 0.95], [0.4, 0.42, 0.75, 0.86]].forEach((l) => { c.beginPath(); c.moveTo(r * l[0], r * 0.3); c.lineTo(r * l[1], r * 0.62); c.lineTo(r * (l[2] + 0.06 * s), r * l[3]); c.stroke(); }); c.beginPath(); c.moveTo(-r * 0.25, r * 0.3); c.lineTo(-r * 0.95, -r * (0.15 + 0.12 * s)); c.lineTo(-r * 1.25, r * (0.92 - 0.2 * s)); c.stroke(); }); c.beginPath(); c.moveTo(r * 0.85, r * 0.1); c.bezierCurveTo(r * 0.75, -r * 0.7, -r * 0.6, -r * 1.05, -r * 1.05, -r * 0.1); c.bezierCurveTo(-r * 1.1, r * 0.6, r * 0.4, r * 0.7, r * 0.85, r * 0.1); c.closePath(); riempi(c, "#8a1e3a", r * 0.12); c.strokeStyle = "#d8506a"; c.lineWidth = r * 0.09; [-0.6, -0.25, 0.1].forEach((k) => { c.beginPath(); c.moveTo(r * k, -r * 0.62); c.quadraticCurveTo(r * (k + 0.2), -r * 0.1, r * k, r * 0.38); c.stroke(); }); giro7(c, r * 0.78, r * 0.02, r * 0.32); riempi(c, "#a82a48", r * 0.1); giro7(c, r * 0.88, -r * 0.04, r * 0.1); c.fillStyle = "#8aff3a"; c.fill(); },
    specio: (c, f, r) => { c.beginPath(); c.moveTo(-r * 0.12, r * 0.95); c.lineTo(r * 0.12, r * 0.95); c.lineTo(r * 0.16, r * 1.55); c.lineTo(0, r * 1.75); c.lineTo(-r * 0.16, r * 1.55); c.closePath(); riempi(c, "#e8a41a", 5); for (let j = 0; j < 14; j++) { const a = (j * PI) / 7; giro7(c, r * 0.8 * Math.cos(a), r * 1.05 * Math.sin(a), r * 0.17); riempi(c, j % 2 ? "#ffd24a" : "#e08a12", 4); } giro7(c, 0, 0, r * 0.78, r * 1.02); riempi(c, "#f0b428", 4); giro7(c, 0, 0, r * 0.6, r * 0.84); riempi(c, "#a8bccc", 4); c.save(); c.clip(); c.fillStyle = "rgba(255,255,255,.75)"; const x = ((f * 0.05) % 2.6) * r - r * 1.3; [[0, 0.24], [0.34, 0.1]].forEach((e) => { c.beginPath(); c.moveTo(x + e[0] * r - r * 0.5, r); c.lineTo(x + e[0] * r + r * 0.4, -r); c.lineTo(x + (e[0] + e[1]) * r + r * 0.4, -r); c.lineTo(x + (e[0] + e[1]) * r - r * 0.5, r); c.closePath(); c.fill(); }); c.restore(); giro7(c, 0, -r * 1.12, r * 0.16); riempi(c, "#e0283a", 4); },
    sbrilo: (c, f, r) => { c.save(); c.globalCompositeOperation = "lighter"; alone(c, 0, 0, r * 2, "#ffc84a", 0.75); c.restore(); c.rotate(f * 0.07); stella(c, r * 1.6, 4, 0.24); riempi(c, "#ff9a1e", r * 0.07); c.save(); c.rotate(PI / 4); stella(c, r * 0.95, 4, 0.3); c.fillStyle = "#ffc83a"; c.fill(); c.restore(); stella(c, r * 1.25, 4, 0.2); c.fillStyle = "#fff6c8"; c.fill(); giro7(c, 0, 0, r * 0.3); c.fillStyle = "#ffffff"; c.fill(); },
    uffa: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("UFFA!", 0, 0); c.fillStyle = "#9adcff"; c.fillText("UFFA!", 0, 0); c.restore(); },
    beo: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("COME SO BEO!", 0, 0); c.fillStyle = "#ffd84a"; c.fillText("COME SO BEO!", 0, 0); c.restore(); },
    maron: (c, f, r) => { c.rotate(f * 0.16); c.beginPath(); c.moveTo(0, -r * 1.1); c.quadraticCurveTo(r * 0.14, -r * 0.78, r * 0.5, -r * 0.68); c.bezierCurveTo(r * 1.15, -r * 0.4, r * 1.1, r * 0.75, r * 0.35, r * 0.85); c.quadraticCurveTo(0, r * 0.95, -r * 0.35, r * 0.85); c.bezierCurveTo(-r * 1.1, r * 0.75, -r * 1.15, -r * 0.4, -r * 0.5, -r * 0.68); c.quadraticCurveTo(-r * 0.14, -r * 0.78, 0, -r * 1.1); c.closePath(); riempi(c, "#7a2a12"); giro7(c, 0, r * 0.62, r * 0.56, r * 0.22); riempi(c, "#e0b878", 3); c.beginPath(); c.ellipse(-r * 0.36, -r * 0.16, r * 0.13, r * 0.36, 0.35, 0, 7); c.fillStyle = "#c8663a"; c.fill(); },
    bareta: (c, f, r) => { c.rotate(0.14 * Math.sin(f * 0.25)); c.beginPath(); c.moveTo(-r * 0.7, r * 0.3); c.bezierCurveTo(-r * 1.6, r * 0.1, -r * 1.35, -r * 0.8, -r * 0.2, -r * 0.92); c.bezierCurveTo(r * 0.9, -r * 1, r * 1.45, -r * 0.4, r * 0.8, r * 0.26); c.closePath(); riempi(c, "#66752a"); c.beginPath(); c.moveTo(-r * 0.74, r * 0.12); c.quadraticCurveTo(0, r * 0.34, r * 0.82, r * 0.06); c.lineTo(r * 0.8, r * 0.36); c.quadraticCurveTo(0, r * 0.62, -r * 0.7, r * 0.42); c.closePath(); riempi(c, "#4e5a1e", 4); c.beginPath(); c.moveTo(-r * 0.1, r * 0.5); c.quadraticCurveTo(r * 0.6, r * 0.42, r * 0.84, r * 0.3); c.quadraticCurveTo(r * 1.35, r * 0.62, r * 1.05, r * 0.74); c.quadraticCurveTo(r * 0.5, r * 0.78, -r * 0.1, r * 0.5); c.closePath(); riempi(c, "#17161c", 4); c.save(); c.translate(r * 0.3, -r * 0.36); stella(c, r * 0.32, 5, 0.46); riempi(c, "#ffd23a", 3); c.restore(); },
    sveja: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("CIAPÀ!", 0, 0); c.fillStyle = "#e8a0ff"; c.fillText("CIAPÀ!", 0, 0); c.restore(); },
    zeta: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("Z", 0, 0); c.fillStyle = "#cfe4ff"; c.fillText("Z", 0, 0); c.restore(); },
    prr: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("PRRR", 0, 0); c.fillStyle = "#ffc0e0"; c.fillText("PRRR", 0, 0); c.restore(); },
    granata: (c, f, r) => { c.rotate(0.1 * Math.sin(f * 0.7)); c.beginPath(); c.moveTo(-r, -r * 0.5); c.lineTo(r * 0.2, -r * 0.5); c.quadraticCurveTo(r * 1.05, -r * 0.4, r * 1.35, 0); c.quadraticCurveTo(r * 1.05, r * 0.4, r * 0.2, r * 0.5); c.lineTo(-r, r * 0.5); c.closePath(); riempi(c, "#59634a"); c.beginPath(); c.rect(-r * 0.72, -r * 0.5, r * 0.26, r); riempi(c, "#d9a83a", 4); c.beginPath(); c.moveTo(r * 0.78, -r * 0.34); c.quadraticCurveTo(r * 1.1, -r * 0.24, r * 1.35, 0); c.quadraticCurveTo(r * 1.1, r * 0.24, r * 0.78, r * 0.34); c.closePath(); riempi(c, "#d9a83a", 4); c.beginPath(); c.moveTo(-r * 1.05, -r * 0.34); c.lineTo(-r * (1.7 + 0.4 * Math.abs(Math.sin(f * 0.9))), 0); c.lineTo(-r * 1.05, r * 0.34); c.closePath(); riempi(c, "#ff9a2a", 4); },
    guanton: (c, f, r) => { const rosso = Math.floor(f / 10) % 2, q = rosso ? ["#e0251c", "#ff8f80"] : ["#1f5fd0", "#8fc0ff"]; c.rotate(0.18 * Math.sin(f * 0.5)); c.beginPath(); c.rect(-r * 1.15, -r * 0.42, r * 0.5, r * 0.84); riempi(c, "#fff0d0", 4); giro7(c, r * 0.12, 0, r * 0.82, r * 0.74); riempi(c, q[0]); giro7(c, -r * 0.1, r * 0.4, r * 0.42, r * 0.28); riempi(c, q[0], 4); giro7(c, r * 0.32, -r * 0.3, r * 0.22, r * 0.14); riempi(c, q[1], 0); },
    dente: (c, f, r) => { c.rotate(f * 0.2); c.beginPath(); c.moveTo(-r * 0.6, -r * 0.6); c.quadraticCurveTo(0, -r * 0.95, r * 0.6, -r * 0.6); c.quadraticCurveTo(r * 0.75, 0, r * 0.35, r * 0.95); c.lineTo(0, r * 0.2); c.lineTo(-r * 0.35, r * 0.95); c.quadraticCurveTo(-r * 0.75, 0, -r * 0.6, -r * 0.6); riempi(c, "#fffbea"); },
    foglia: (c, f, r) => { c.rotate(f * 0.15); c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.9, r, 0); c.quadraticCurveTo(0, r * 0.9, -r, 0); riempi(c, "#7cc23a"); linea(c, [[-r * 0.8, 0], [r * 0.7, 0]], "#d8f0a0", 2); },
    sabia: (c, f, r) => { c.lineCap = "round"; for (let i = 0; i < 5; i++) { const w = r * (1 - i * 0.17), y = r * (-0.75 + i * 0.36), g = f * 0.3 + i; [[r * 0.3, INK], [r * 0.18, i % 2 ? "#e8b04a" : "#ffe2a0"]].forEach((l) => { c.beginPath(); c.ellipse(r * 0.08 * Math.sin(g), y, w, r * 0.2, 0, 0.25 * Math.sin(g), 5.4 + 0.25 * Math.sin(g)); c.lineWidth = l[0]; c.strokeStyle = l[1]; c.stroke(); }); } },
    veen: (c, f, r) => { c.beginPath(); c.moveTo(0, -r * 1.15); c.bezierCurveTo(r * 0.3, -r * 0.4, r * 0.85, -r * 0.05, r * 0.72, r * 0.45); c.bezierCurveTo(r * 0.55, r * 1.05, -r * 0.55, r * 1.05, -r * 0.72, r * 0.45); c.bezierCurveTo(-r * 0.85, -r * 0.05, -r * 0.3, -r * 0.4, 0, -r * 1.15); riempi(c, "#6ad01e"); c.fillStyle = INK; [-0.27, 0.27].forEach((x) => { giro7(c, r * x, r * 0.28, r * 0.17); c.fill(); }); c.fillRect(-r * 0.2, r * 0.58, r * 0.4, r * 0.12); giro7(c, -r * 0.34, -r * 0.08, r * 0.11); c.fillStyle = "#f2ffd0"; c.fill(); },
    rosso: (c, f, r) => { c.save(); c.globalCompositeOperation = "lighter"; alone(c, 0, 0, r * 1.7, "#ff1a2a", 0.8); c.restore(); stella(c, r * (0.95 + 0.08 * Math.sin(f)), 9, 0.7); riempi(c, "#ff2a3a", 5); giro7(c, 0, 0, r * 0.46); c.fillStyle = "#fff0ea"; c.fill(); },
    glu: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 58px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("GLU!", 0, 0); c.fillStyle = "#ffd23c"; c.fillText("GLU!", 0, 0); c.restore(); },
    raglio: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("IH-OH!", 0, 0); c.fillStyle = "#cfe4ff"; c.fillText("IH-OH!", 0, 0); c.restore(); },
    qua: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("QUA!", 0, 0); c.fillStyle = "#ffe08a"; c.fillText("QUA!", 0, 0); c.restore(); },
    cip: (c, f, r) => { c.save(); c.scale(r / 50, r / 50); c.font = "italic 900 50px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText("CIP!", 0, 0); c.fillStyle = "#8fe8ff"; c.fillText("CIP!", 0, 0); c.restore(); },
    sguardo: (c, f, r) => { giro7(c, 0, 0, r * 0.85); riempi(c, "#fffaf0"); c.strokeStyle = INK; c.lineWidth = r * 0.1; c.beginPath(); for (let j = 0; j < 40; j++) { const a = j * 0.42 + f * 0.25, l = r * 0.018 * j; c.lineTo(l * Math.cos(a), l * Math.sin(a)); } c.stroke(); },
    scoreggia: (c, f, r) => { [[-0.5, 0.15], [0.45, 0.2], [0, -0.35], [0.1, 0.35]].forEach((q, j) => { giro7(c, q[0] * r, q[1] * r, r * (0.55 + 0.06 * Math.sin(f * 0.4 + j))); c.fillStyle = "rgba(168,206,70,.8)"; c.fill(); c.lineWidth = 4; c.strokeStyle = "rgba(60,80,10,.7)"; c.stroke(); }); },
    raggio: (c, f, r) => { stella(c, r * 1.15, 8, 0.45); riempi(c, "#ffd84a"); giro7(c, 0, 0, r * 0.42); riempi(c, "#ffffff", 0); },
    stella: (c, f, r) => { c.rotate(0.3 * Math.sin(f * 0.3)); stella(c, r, 5, 0.46); riempi(c, "#ffd21e"); },
    lingua: (c, f, r) => { giro7(c, 0, 0, r * 0.7, r * 0.5); riempi(c, "#ff7aa8"); },
    gancio: (c, f, r) => { c.beginPath(); c.arc(0, 0, r * 0.6, -1.2, 2.4); c.lineCap = "round"; c.lineWidth = r * 0.42; c.strokeStyle = INK; c.stroke(); c.lineWidth = r * 0.22; c.strokeStyle = "#d9a24a"; c.stroke(); },
    borchiata: (c, f, r) => { c.rotate(0.2 * Math.sin(f * 0.4)); c.beginPath(); c.arc(0, -r * 0.45, r * 0.5, PI, 0); c.lineWidth = r * 0.26; c.strokeStyle = INK; c.stroke(); c.lineWidth = r * 0.13; c.strokeStyle = "#e8b83a"; c.stroke(); c.beginPath(); c.rect(-r * 0.85, -r * 0.45, r * 1.7, r * 1.25); riempi(c, "#26222e"); c.fillStyle = "#f0c64a"; for (let j = 0; j < 12; j++) { giro7(c, r * (-0.62 + 0.41 * (j % 4)), r * (-0.2 + 0.4 * Math.floor(j / 4)), r * 0.08); c.fill(); } },
    banco: (c, f, r) => { c.beginPath(); c.rect(-r, -r * 0.8, r * 0.3, r * 1.6); riempi(c, "#8a4a1c"); c.beginPath(); c.rect(-r, 0, r * 1.7, r * 0.3); riempi(c, "#a8602a"); c.beginPath(); c.rect(r * 0.5, 0, r * 0.25, r * 0.8); riempi(c, "#8a4a1c"); }
  };
  delete COSE.limone;
  const oggetto0 = N.oggetto;
  N.oggetto = function (c, n, f, r) {
    const q = COSE[n];
    if (!q) return oggetto0(c, n, f, r);
    c.save(); q(c, f || 0, r); c.restore();
    return true;
  };

  // ================================================================== colpi in volo
  const rgba = (col, a) => { const v = parseInt(col.slice(1, 7), 16); return "rgba(" + (v >> 16) + "," + ((v >> 8) & 255) + "," + (v & 255) + "," + cl(a) + ")"; };
  function alone(c, x, y, r, col, a) { if (a <= 0.01) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.4, rgba(col, a * 0.4)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const sparo0 = N.sparo;
  N.sparo = function (c, d, t, j, grande, mossa) {
    const q = d && DI[d.id];
    if (!q) return sparo0(c, d, t, j, grande, mossa);
    const k = (mossa || (grande ? 4 : 2)) - 2, n = q.ogg[k] || q.cosa, tipo = q.tipi[k], r = (k === 2 && tipo !== "SR" ? 118 : 46) * (0.5 + 0.5 * dolce(t / 8));
    c.save();
    c.globalCompositeOperation = "lighter"; alone(c, 0, 0, r * 2.1, q.col, 0.55); c.globalCompositeOperation = "source-over";
    for (let i = 3; i > 0; i--) { c.globalAlpha = 0.13 * (4 - i); c.fillStyle = q.col2; c.beginPath(); c.ellipse(-r * 0.55 * i, 0, r * (0.8 - 0.14 * i), r * (0.62 - 0.12 * i), 0, 0, 7); c.fill(); }
    c.globalAlpha = 1; N.oggetto(c, n, t + j * (n === "atrezo" ? 1000 : 5), r); c.restore();
  };
  [FURIA].concat(ID.map((id) => DI[id])).forEach((q) => { const n = q === FURIA ? 150 : +q.id.slice(3); q.pezzo = q.F.c || SCIOLTI.indexOf("nfc" + n) >= 0 ? 0 : [96,99,132,134,151,152,153,154,156,158,159,161,162,163,165,167,168,169,170,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,215,218,219,220,221].indexOf(n) >= 0 ? 2 : 1; /* 2: la coda grossa segue il busto */ q.tutto = TUTTI[n] || ""; });
  // Chei Cani: tre pose disegnate (seduti, in marcia, all'attacco). Morti e cani sono pezzi separati, la catena si tende fra le mani e i collari
  const BRANCO = window.NFC_BRANCO; if (BRANCO) { DI[CAPO].branco = true; DI[CAPO].tutto = ""; }
  const catena = (c, f, a, b, molle) => {
    const o = BRANCO.cat, p = BRANCO.passo * 0.92, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + molle * 2, pt = (u) => [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * b[1]];
    let l = 0, prima = a; for (let i = 1; i <= 12; i++) { const q = pt(i / 12); l += dist(prima, q); prima = q; }
    const n = Math.max(1, Math.round(l / p));
    for (let i = 0; i < n; i++) { const x = pt(i / n), y = pt((i + 1) / n), d = dist(x, y); c.save(); c.translate(x[0], x[1]); c.rotate(Math.atan2(y[1] - x[1], y[0] - x[0])); c.drawImage(f, o[0] + (i % 2) * (o[2] / 2), o[1], o[2] / 2, o[3], -0.6, -o[7] / 2, d + 1.2, o[7]); c.restore(); }
  };
  function branco(c, sp, P, u, passo, T, ko, tiro) {        // misure del foglio, origine fra i piedi: rende mano e bocca, in quelle misure
    const im0 = disegno(DI[CAPO].file + "-p"); if (!im0) return null;
    let f = im0.cv; if (sp && N.specchio) { try { f = N.specchio("nfc150-p", f); } catch (e) { f = im0.cv; } }
    const pez = (n, base, dx, dy, k, r, sy) => { const o = BRANCO[n], x = o[4] - 280, y = o[5] - base, ax = x + o[6] / 2, ay = y + o[7]; k = k || 1; c.save(); c.translate(ax + dx, ay + dy); if (r) c.rotate(r); c.scale(k, k * (sy || 1)); c.drawImage(f, o[0], o[1], o[2], o[3], -o[6] / 2, -o[7], o[6], o[7]); c.restore(); };
    const nuota = 4 * Math.sin(T * 0.07);
    if (ko) { c.save(); c.globalAlpha *= 1 - ko; pez("g2", 675, -18 * ko, -90 * ko, 1 + 0.12 * ko); c.restore(); pez("d1", 331, 0, 0, 1, 0, 1 - 0.24 * ko); return { mano: [40, -200], bocca: [230, -80] }; }
    const marcia = (dx, dy, r) => { pez("g2", 675, 0, nuota); pez("c2", 675, dx, dy, 1, r); catena(c, f, [46, -204 + nuota], [122 + dx, -176 + dy], 14); catena(c, f, [-76, -195 + nuota], [23 + dx, -76 + dy], 16); return { mano: [50, -204], bocca: [312 + dx, -92 + dy] }; };
    const assalto = (naso, dy, r) => {                      // due cani lanciati: naso = fin dove arriva quello davanti
      const k = 0.82, ga = BRANCO.c3a, gb = BRANCO.c3b, met = (g, x, y) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(k, k); return g; }, lega = (o, nx, x, y, e) => { const X = (e[0] - nx) * k, Y = (e[1] - o) * k, C = Math.cos(r), S = Math.sin(r); return [x + X * C - Y * S, y + X * S + Y * C]; };
      pez("g3", 1013, 0, nuota);
      const xa = naso + 34, ya = dy - 74, xb = naso, yb = dy;
      met(ga, xa, ya); c.drawImage(f, ga[0], ga[1], ga[2], ga[3], ga[4] - 1322, ga[5] - 893, ga[6], ga[7]); c.restore();
      const ea = lega(893, 1322, xa, ya, [986, 788]); catena(c, f, [78, -200 + nuota], ea, Math.max(2, 22 - 0.06 * dist([78, -200], ea)));
      met(gb, xb, yb); c.drawImage(f, gb[0], gb[1], gb[2], gb[3], gb[4] - 1183, gb[5] - 1016, gb[6], gb[7]); c.restore();
      const eb = lega(1016, 1183, xb, yb, [836, 901]); catena(c, f, [-73, -193 + nuota], eb, Math.max(3, 30 - 0.06 * dist([-73, -193], eb)));
      return { mano: [80, -200], bocca: lega(1016, 1183, xb, yb, [1160, 925]) };
    };
    if (P === "J") return assalto(250, -26, -0.1);
    if (P === "D") return u > 0.05 ? assalto(270 + 60 * u, -8, -0.03) : marcia(-90, 0, 0);
    if (P === "W") { const w = passo * 0.785; return marcia(-66 + 7 * Math.sin(w), -5 * Math.abs(Math.sin(w)), 0.02 * Math.sin(w)); }
    if (/[AKH]/.test(P) && u > 0.02) {
      if (tiro) { const m = marcia(-96 + 14 * u, 0, -0.02 * u); return { mano: m.mano, bocca: m.bocca }; }
      if (u < 0.3) return marcia(-70 + 150 * u, 0, 0);
      const e = (u - 0.3) / 0.7; return P === "K" ? assalto(262 + 120 * e, -40 - 170 * Math.sin(PI * (0.18 + 0.62 * Math.min(1, e))), -0.3 + 0.42 * e) : P === "H" ? assalto(280 + 110 * e, -110 * Math.sin(PI * Math.min(1, e)), 0.12 * e - 0.06) : assalto(275 + 85 * e, -34 * Math.min(1, e), -0.06);
    }
    pez("r1", 331, u < 0 ? 14 * u : 0, 0, 1, 0, 1 + 0.05 * Math.min(0, u)); return { mano: [20, -190], bocca: [235, -70] };
  }
  const mano = [null, null], tiri0 = N.regiaTiri;
  N.regiaTiri = function (c, s) { if (N.manoVista) s.giocatori.forEach((g, n) => { if (DI[g.id] && mano[n]) N.manoVista[n] = mano[n]; }); return tiri0(c, s); };

  // ================================================================== la figura
  function preso(q, g) { return furioso(g) ? FURIA : q; }
  function figura(c, s, g, n) {
    const q = preso(DI[g.id], g), F = q.F, v = g.verso, T = s.tick + n * 41, k = g.azione, m = k >= 0 ? N.tempi[g.id][k] : null, H = F.h;
    if (!F) return;
    versoOra = v;
    const altro = s.giocatori[1 - n], sp = !!altro && N.doppione(s, n);
    let pulse = 0, prima = 0, quale = 0;
    if (m) {
      m.attive.forEach((w, j) => { const pre = Math.min(w[0], 7), post = Math.max(1, Math.min(m.fine - w[1] + 1, m.attive.length > 1 ? 5 : k > 1 ? 14 : 9)), p = dolce((g.t - w[0] + pre) / pre) * dolce((w[1] - 1 + post - g.t) / post); if (p > pulse) { pulse = p; quale = j; } });
      prima = Math.sin(PI * cl(g.t / m.attive[0][0]));
    }
    const tipo = k > 1 ? q.tipi[k - 2] : "", ko = !g.vita && (s.fase === "esito" || s.fase === "fine") ? cl((121 - (s.fase === "fine" ? 0 : s.attesa)) / 45) : 0, hit = (g.colpito || 0) / 11;
    // entrata: di fronte, poi un saltello e si mette in guardia
    const entra = s.fase === "round" && !s.round.length && s.attesa > 85 && N.battute ? s.attesa - 85 : 0;
    // Imperatore Scampón: spaccone a mani sui fianchi finche' non prende il primo colpo; poi trema. Steso quando finge, e quando ci resta
    if (F.g) {
      if (finto(g) || ko > 0.3) { if (sdraiato(c, q, g, v, T, finto(g) ? cl((g.t - 3) / 7) : cl((ko - 0.3) / 0.3), sp, tipo, finto(g))) return; }
      else if (g.vita === 1000 && k < 0 && !ko && !hit && !g.y && !(g.andatura > 1) && !(g.guardia > 1) && !g.presa && !g.tenta && !g.stordito && s.fase !== "esito" && fronte(c, s, g, n, q, 0)) return;
    }
    // Imperatore Caro: apre la ruota (disegno di fronte) e abbaglia
    if (tipo === "PV" && g.t > 8 && g.t < 66 && !ko && !hit && fronte(c, s, g, n, q, 0)) { if (pulse > 0.08) scopio(c, g.x, N.terra - g.y - q.alto * 0.55, 1000, 0.75 * pulse, g.t - m.attive[quale][0] + 6, ["#0f8a4a", "#ffc83a", "#fffbe0"]); return; }
    // Imperatore Muscoeo: prima si mette in posa (disegno di fronte), poi tira il calcio
    if (tipo === "KP" && g.t < 24 && !ko && !hit && fronte(c, s, g, n, q, 0)) return;
    // Imperatore Lepre: durante la super e' troppo veloce per vederlo
    if (tipo === "VL" && g.t > 9 && g.t < 58 && !ko && !hit) return;
    // Sensa-manego: mentre viene giu' tutto si gratta la testa (disegno di fronte)
    if (tipo === "SV" && g.t > 12 && g.t < 70 && !ko && !hit && fronte(c, s, g, n, q, 0)) return;
    // Gata Indormensada: finge di dormire, e dopo la raffica torna a fare le fusa (disegno di fronte)
    const nana = tipo === "XN" && g.t > 1 && g.t < m.attive[0][0] - 3, fusa = tipo === "SM" && g.t > 46;
    if ((nana || fusa) && !ko && !hit && fronte(c, s, g, n, q, 0)) {
      if (g.riflesso) torna(c, q, g, g.x, N.terra - g.y);
      if (q.cosa === "cuore") for (let j = 0; j < 3; j++) { const u = ((g.t + j * 11) % 33) / 33; c.save(); c.globalAlpha *= Math.sin(PI * u); c.translate(g.x + v * (70 + 90 * u + 12 * Math.sin(u * 7 + j)), N.terra - g.y - q.alto * 0.86 - 130 * u); N.oggetto(c, nana ? "zeta" : j % 2 ? "cuore" : "prr", g.t, 26 + 26 * u); c.restore(); }
      return;
    }
    const soffio = tipo === "TS" && g.t > 6 && g.t < 18 ? Math.min(1, Math.abs(g.t - 12) / 6) : 1;      // sparisce e ricompare
    if (soffio < 1) { c.save(); c.globalCompositeOperation = "lighter"; alone(c, g.x, N.terra - g.y - q.alto * 0.45, q.alto * 0.6, q.col, 0.9 * (1 - soffio)); c.restore(); }
    if (entra > 24 || g.ballo !== undefined) { if (entra && T % 2) scalda(q, cl(Math.round(((c.canvas ? c.canvas.width : 1920) / 1920) * (q.alto / H) * 5) / 5, 0.4, 1), sp); if (fronte(c, s, g, n, q, entra)) return; }
    let P = "I", passo = (Math.floor(T / 11) % 8) * 2;
    if (g.y > 0 && k < 0) { P = "J"; passo = 5; }
    else if (g.andatura > 1 && !g.y && k < 0) { P = "W"; passo = Math.floor(((g.passi || 0) % 240) / 24) * 1.6; if (g.passoDir < 0) passo = 14.4 - passo; }
    else if (g.guardia > 1 && k < 0) { P = "G"; passo = Math.round((5 * g.guardia) / 6); }
    else if (g.tenta || (s.lancio && s.lancio.i === n)) { P = "A"; passo = 4; }
    else if (g.presa && g.presa.misto !== undefined) { P = "A"; passo = Math.round(4 * (1 - 0.6 * cl(g.presa.misto))); }
    if (m) {
      P = k === 0 ? "A" : k === 1 ? "K" : tipo === "C" || tipo === "SC" ? "D" : tipo[0] === "H" || tipo === "SH" || tipo === "Q" || tipo === "SQ" ? "H" : tipo === "V" || tipo === "SF" ? ["A", "K", "A", "H"][quale] : tipo === "DB" || tipo === "KP" ? "K" : "A";
      if (tipo === "LA" || tipo === "SL" || tipo === "NI" || tipo === "SN") P = "I";          // chi spara non si allunga: rincula
      if (q.id === DUE && k === 0 && g.basso) P = "K";     // da abbassati picchia il Rosso
      passo = Math.round(5 * (pulse > 0.02 ? pulse : -prima));
    }
    if (q.id === LUDRO && altro && altro.sputato) { P = "A"; passo = Math.round(5 * Math.min(1, altro.sputato / 12)); }
    const gamba = P === "K" && GAMBE[q.file], intero = gamba || q.tutto.indexOf(P) >= 0 || (q.tutto.indexOf("g") >= 0 && g.piega > 0), posaVera = P, passoVero = passo;
    if (intero && (P !== "G" || q.tutto.indexOf("G") >= 0)) { P = "I"; passo = 4; }
    const giu = q.tutto.indexOf("g") >= 0 ? 0 : Math.round((g.piega || 0) / 2), k2 = cl(Math.round(((c.canvas ? c.canvas.width : 1920) / 1920) * (q.alto / H) * 5) / 5, 0.4, 1), braccia = BRACCIA[q.file] && (posaVera === "A" || posaVera === "H" || posaVera === "D"), fatto = q.branco ? { x: 0, w: F.w, mano: F.p.M, punta: F.p.A, testa: F.p.T, muso: F.p.G } : null, t = fatto || tela(q, P, passo, giu, k2, sp, q.id === DUE ? (gamba ? "K" : tipo === "SD" ? "2" : braccia && m ? "A" : "I") : gamba ? "K" : braccia ? (posaVera === "H" ? "H" : "A") : "", gamba || braccia ? passoVero : 0);
    let x = g.x, y = N.terra - g.y, giro3 = 0, sx = 1, sy = 1;
    if (P === "I" && !m && !ko && g.vita) { const r = Math.sin(T * 0.0714); sy *= 1 + 0.011 * r; sx *= 1 - 0.006 * r; }      // il respiro, a ogni fotogramma
    if (g.piega) { sy *= 1 - (giu || !g.piega ? 0.022 : 0.036) * g.piega; sx *= 1 + (giu ? 0.006 : 0.012) * g.piega; }
    if (intero) {
      if (posaVera === "W") { const f = passoVero * 0.785; y -= 11 * Math.abs(Math.sin(f)); giro3 += 0.035 * Math.sin(f); }
      else if (posaVera === "K" && F.x) { const e = pulse > 0.02 ? pulse : 0; giro3 += e ? -0.2 * e : 0.03 * prima; x += v * (70 * e - 20 * (e ? 0 : prima)); y -= 46 * e; }      // l'impennata
      else if (gamba && q.id === DUE) { const e = pulse > 0.02 ? pulse : -0.6 * prima; giro3 += 0.07 * e; x += v * 40 * e; }
      else if (gamba) { const e = pulse > 0.02 ? pulse : 0; giro3 += e ? -0.17 * e : 0.07 * prima; x += v * (42 * e - 12 * (e ? 0 : prima)); y -= Math.abs(F.p.F[0] - F.p.f[0]) * (q.alto / H) * 0.5 * Math.sin(0.17 * e); }      // pianta il piede di dietro e stende l'altro
      else if (posaVera === "K") { const e = pulse > 0.02 ? pulse : 0; giro3 += e ? -0.46 * e : 0.12 * prima; x += v * (95 * e - 16 * (e ? 0 : prima)); y -= 74 * e; }
      else if (posaVera === "J") giro3 += 0.07;
      else if (posaVera === "G" && P === "I") { giro3 -= 0.012 * g.guardia; y -= Math.abs(F.p.F[0] - F.p.f[0]) * (q.alto / H) * 0.5 * Math.sin(0.012 * g.guardia); }
      else if (posaVera === "A" || posaVera === "H" || posaVera === "D") { const e = pulse > 0.02 ? pulse : -0.6 * prima; giro3 += 0.2 * e; x += v * 44 * e; if (e > 0) y -= Math.abs(F.p.F[0] - F.p.f[0]) * (q.alto / H) * 0.5 * Math.sin(0.2 * e); }
    }
    if (tipo === "LA" || tipo === "SL" || tipo === "NI" || tipo === "SN") { const e = Math.max(0, pulse); x -= v * 46 * e; giro3 -= 0.07 * e; }
    if (q.pezzo && (posaVera === "A" || posaVera === "H") && pulse > 0.02) x += v * 26 * pulse;
    if (P === "D") x += v * 20 * pulse;
    if (hit) { giro3 -= 0.12 * hit; x -= v * 12 * hit; sy *= 1 - 0.03 * hit; }
    if (g.vita && s.gelo && hit > 0.6) x += T % 2 ? 5 : -5;
    if (g.atterra) { const a = g.atterra / 6; sy *= 1 - 0.07 * a; sx *= 1 + 0.05 * a; }
    if (g.ballo) giro3 += g.ballo;
    if (g.presa) { giro3 += Math.min(0.5, (g.presa.lean || 0) * 0.6); y += (g.presa.giu || 0) * 0.4; sy *= 1 - 0.0016 * (g.presa.giu || 0); }
    if (altro && altro.ingoiato && s.fase === "lotta") { const e = Math.min(1, (INGOIO - altro.ingoiato) / 8), b2 = 0.05 * Math.sin(T * 0.55); sx *= 1 + e * (0.09 + b2); sy *= 1 - e * b2; }      // la pancia piena si muove
    const z = q.alto / H, px = (F.p.F[1] < H * 0.75 ? F.p.f[0] + H * 0.06 : (F.p.F[0] + F.p.f[0]) / 2) + (F.c ? 45 : 0), larga = ((F.w * z) / 2) * 0.8;
    if (!m && T % 2 && s.fase !== "esito" && !q.branco) scalda(q, k2, sp);
    if (!g.senzaOmbra) { c.save(); c.globalAlpha *= 0.42 * (1 - Math.min(0.6, g.y / 700)); c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(x - v * 0.34 * q.alto * dolce(ko), N.terra + 3, larga * (1 + 0.35 * ko), 20, 0, 0, 7); c.fill(); c.restore(); }
    if (!t) return;
    const u = dolce(ko);
    if (ko && F.x) { giro3 = -0.1 * u; sy *= 1 - 0.4 * u; sx *= 1 + 0.08 * u; }      // la carriola si affloscia, non si ribalta
    else if (ko && !q.branco) { const l = steso(q, px); x -= v * 40 * u; giro3 = l.giro * u; y -= l.sotto(giro3) * z; }
    let bocca = null; const colto = m ? (pulse > 0.02 ? pulse : -0.35 * prima) : 0, lungi = tipo === "L" || tipo === "SC" ? 1.7 : 1;
    const volo = tipo && VOLI[tipo], vuota = volo && !ko && g.t > 5 && g.t < m.fine - 12 ? svuota(q, t, volo) : null;      // i passeggeri in volo non sono piu' in carriola
    const corpo = (dx, a, luce) => { a *= soffio; c.save(); if (a !== 1) c.globalAlpha *= a; c.translate(x + dx, y); c.scale(v, 1); c.rotate(giro3); c.scale(z * sx, z * sy); c.translate(-px, -H); if (luce) c.globalCompositeOperation = "lighter"; if (q.branco) { const k3 = H / 327; c.translate(px, H); c.scale(k3, k3); const e = branco(c, sp, P, colto * lungi, passo, T, u, k > 1 && N.tempi[g.id][k].lancio); if (e) { const F2 = (a) => [px + a[0] * k3, H + a[1] * k3]; t.mano = t.punta = F2(e.mano); bocca = k > 1 && N.tempi[g.id][k].lancio ? null : F2(e.bocca); } } else { c.drawImage(vuota && P === "I" ? vuota : t.cv, t.x, t.y, t.w, t.h); if (F.x) rotola(c, q, F, ((x + dx) * v) / (F.x.r * z)); } if (F.c) bocca = cane(c, q, F, t.mano, px, P, colto * lungi, passo, giu, T, ko, g, n); c.restore(); };
    if ((q.j < NDEI || q.j === IL) && !ko && !g.senzaScia) { c.save(); c.globalCompositeOperation = "lighter"; alone(c, x, y - q.alto * 0.5, q.alto * 0.72, q.col, 0.16 + 0.05 * Math.sin(T * 0.06) + 0.25 * Math.max(pulse, prima) * (k > 1 ? 1 : 0)); c.restore(); }
    if (P === "D" && pulse > 0.3 && !g.senzaScia) { corpo(-v * 70, 0.16); corpo(-v * 38, 0.26); }
    if (tipo === "SA" && !ko) antenati(c, s, q, g, m, v, T);
    if (tipo && !ko && (tipo === "Q" || tipo === "SQ")) scossa(c, q, g, m, k, x, v);
    corpo(0, 1);
    if (hit > 0.6 && !ko) corpo(0, 0.35 * hit, true);
    // dov'e' la mano: da li' partono i colpi
    const qui = (p) => { const a = (p[0] - px) * z * sx, b = (p[1] - H) * z * sy, C0 = Math.cos(giro3), S0 = Math.sin(giro3); return [x + v * (a * C0 - b * S0), y + a * S0 + b * C0]; }, M = qui(bocca || (q.stile[0] === "t" && !gamba ? t.muso : t.mano)), A = qui(bocca || t.punta), C = qui(t.testa); speciale.muso = qui(t.muso); speciale.mano2 = t.mano2 ? qui(t.mano2) : M; speciale.coda = qui([F.w * 0.235, H * 0.46]);
    if (!gamba) mano[n] = [M[0], N.terra - M[1]];
    if (ko) return;
    if (k === 0 && q.tipi[2] === "SV" && pulse > 0.15) { c.save(); c.translate(M[0] + v * 26, M[1]); c.scale(v, 1); N.oggetto(c, "martel", 0, 46 * Math.min(1, pulse * 1.6)); c.restore(); }      // il pugno rinforzato con la testa del martello
    if (k === 0 && q.cosa === "lama") { if (pulse > 0.2) fendenti(c, q, [M[0] + v * 40, M[1] + 30], v, pulse, 1, 135, "#c89a1e"); }      // lame del giudizio: doppio fendente
    else if (k === 0 || k === 1) { if (pulse > 0.45) sferzata(c, gamba || q.branco ? M : k ? intero ? F.p.F[1] < H * 0.75 ? [x + v * 0.4 * q.alto, y - 0.55 * q.alto] : [x + v * 0.24 * q.alto, y - 0.12 * q.alto] : [x + v * 175 * z * 1.6, y - q.alto * 0.42] : q.pezzo ? (intero ? [qui([t.x + t.w, t.mano[1]])[0] - v * 12, M[1]] : [x + v * ((t.x + t.w - px) * z - 12), M[1]]) : q.stile[0] === "t" ? C : M, v, pulse, k ? 105 : 78, q.col2); }
    else if (k > 1) speciale(c, s, q, g, k, tipo, m, pulse, prima, quale, x, y, v, M, A, C, T);
    if (q.id === TRIPLO && k > 1) treBocche(c, q, g, k, C, pulse, prima, T);
    compagni(c, q, g, C, T, z);
  }
  // ------------------------------------------------------------------ veicoli: la ruota gira di quanto si sono mossi, i passeggeri saltano fuori
  const VOLI = { PA: [0], PB: [2], SP: [0, 1, 2] }, traccia = (c, L) => { c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  function rotola(c, q, F, ang) {
    const X = F.x, R = X.r, im = disegno(q.file + "-l"); if (!im) return;
    if (!q.tonda) {                                          // la meta' davanti si vede tutta: quella dietro e' la stessa, girata
      const o = (q.tonda = document.createElement("canvas")), d = o.getContext("2d"); o.width = o.height = 2 * R + 4; d.translate(R + 2, R + 2);
      for (let j = 0; j < 2; j++) { d.save(); d.rotate(j * PI); d.beginPath(); d.arc(0, 0, R, -PI / 2 - 0.01, PI / 2 + 0.01); d.closePath(); d.clip(); d.drawImage(im.cv, -X.c[0], -X.c[1], F.w, F.h); d.restore(); }
    }
    c.save(); c.translate(X.c[0], X.c[1]); c.rotate(ang % (2 * PI)); c.drawImage(q.tonda, -R - 2, -R - 2); c.restore();
    X.a.forEach((L) => { c.save(); traccia(c, L); c.clip(); c.drawImage(im.cv, 0, 0, F.w, F.h); c.restore(); });
  }
  function svuota(q, t, chi) {
    const n = chi.join(""), o = (q.vuote = q.vuote || {})[n]; if (o) return o;
    const im = disegno(q.file + "-l"); if (!im) return null;
    const cv = (q.vuote[n] = document.createElement("canvas")), d = cv.getContext("2d"); cv.width = t.cv.width; cv.height = t.cv.height;
    d.drawImage(t.cv, 0, 0); d.scale(cv.width / t.w, cv.height / t.h); d.translate(-t.x, -t.y); d.globalCompositeOperation = "destination-out"; chi.forEach((j) => { traccia(d, q.F.x.p[j]); d.fill(); }); return cv;
  }
  function assalto(c, q, g, b, m, v, T) {                      // agnello, gatto e colomba partono dalla carriola, picchiano e svaniscono in una nuvoletta
    const F = q.F, X = F.x, im = disegno(q.file + "-l"); if (!im) return;
    const z = q.alto / F.h, px = (F.p.F[0] + F.p.f[0]) / 2;
    VOLI[q.tipi[g.azione - 2]].forEach((j, i) => {
      const L = X.p[j], x0 = L.reduce((a, p) => a + p[0], 0) / L.length, y0 = L.reduce((a, p) => a + p[1], 0) / L.length, via = 5 + i * 2, t1 = m.attive[i][0], e = (g.t - via) / (t1 - via), da = [g.x + v * (x0 - px) * z, N.terra - g.y - (F.h - y0) * z], a = [b.x - v * 70, N.terra - b.y - [230, 330, 400][j]];
      if (e <= 0) return;
      const dopo = Math.max(0, g.t - t1 - 2) / 16; if (dopo >= 1) return;
      const u = Math.min(1, e), x = da[0] + (a[0] - da[0]) * u - v * 130 * dopo, y = da[1] + (a[1] - da[1]) * u - (q.tipi[g.azione - 2] === "SP" ? 80 : 140) * Math.sin(PI * u) - 90 * dopo + 130 * dopo * dopo, r = j === 2 ? 0.28 * Math.sin(u * PI) : (u * 2 + dopo) * PI, k = z * (1.15 + 0.25 * u);
      c.save(); c.globalAlpha *= 1 - dopo * dopo; c.translate(x, y); c.scale(v, 1); c.rotate(u < 1 && j !== 2 ? r : j === 2 ? r : dopo * 0.8); c.scale(k, k); c.translate(-x0, -y0); traccia(c, L); c.clip(); c.drawImage(im.cv, 0, 0, F.w, F.h); c.restore();
      if (dopo > 0) { c.save(); c.globalAlpha *= 0.8 * (1 - dopo); for (let h = 0; h < 6; h++) { const w = (h * PI) / 3; giro7(c, a[0] + Math.cos(w) * 90 * dopo, a[1] + Math.sin(w) * 60 * dopo, 26 * (1 - dopo * 0.5)); c.fillStyle = "#fff7e0"; c.fill(); } c.restore(); }
    });
  }
  // K.O.: cade di schiena girando sul piede di dietro finche' non tocca terra anche la schiena, e a ogni istante il punto piu' basso sta sul pavimento
  function steso(q, px) {
    if (q.giacente) return q.giacente;
    const F = q.F, H = F.h, P = [];
    F.m.forEach((riga, r) => { for (let c = 0; c < riga.length; c++) if (riga[c] === "1") P.push([(c + 0.5) * LATO - px, Math.min(H, (r + 0.6) * LATO) - H]); });
    const piede = P.filter((e) => e[1] > -H * 0.16).sort((a, b) => a[0] - b[0])[0] || [0, 0];
    let giro = -2.05;
    P.forEach((e) => { if (e[1] < -H * 0.55) giro = Math.max(giro, -PI - Math.atan2(e[1] - piede[1], e[0] - piede[0])); });
    return (q.giacente = { giro: cl(giro, -2.05, -1.3), sotto: (a) => { const C = Math.cos(a), S = Math.sin(a); return Math.max.apply(null, P.map((e) => e[0] * S + e[1] * C)); } });
  }
  function sdraiato(c, q, g, v, T, u, sp, tipo, finge) {
    const im0 = disegno(q.file + "-m"); if (!im0) return false;
    let f = im0.cv; if (sp && N.specchio) { try { f = N.specchio(q.file + "-m", im0.cv); } catch (e) { f = im0.cv; } }
    const z = q.alto / q.F.h, w = q.F.g[0] * z, h = q.F.g[1] * z, su = 210 * (1 - u) * (1 - u), b = u >= 1 ? 1 : 1 - 0.1 * Math.sin(PI * u), y = N.terra - g.y - su;
    if (!g.senzaOmbra) { c.save(); c.globalAlpha *= 0.42; c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(g.x, N.terra + 3, w * 0.42, 18, 0, 0, 7); c.fill(); c.restore(); }
    c.save(); c.translate(g.x, y); c.scale(-v, b); c.rotate(0.5 * (1 - u)); c.drawImage(f, -w / 2, -h, w, h); c.restore();      // la testa casca dalla parte opposta all'avversario
    if (finge && u >= 1) {
      const e = (g.t % 40) / 40; c.save(); c.globalAlpha *= Math.sin(PI * e); c.translate(g.x - v * w * 0.3, N.terra - h - 60 - 90 * e); N.oggetto(c, "animeta", T, 34); c.restore();
      if (tipo === "SE") { const a = cl((g.t - 18) / 24); c.save(); c.globalCompositeOperation = "lighter"; alone(c, g.x, N.terra - h * 0.5, 120 + 260 * a, "#a030ff", 0.8 * a); c.restore(); }
    }
    return true;
  }
  // l'esplosione viola di «Fasso finta de dormir!»
  function scopio(c, x, y, r, p, t, col) {
    const q3 = col || ["#7a1ad8", "#c060ff", "#f0d0ff"];
    const u = cl(t / 14); c.save(); c.globalCompositeOperation = "lighter"; alone(c, x, y, r * (0.5 + 0.6 * u), q3[1], 0.95 * p); c.globalCompositeOperation = "source-over"; c.globalAlpha *= p;
    for (let j = 0; j < 14; j++) { const a = (j * PI) / 7 + 0.2, l = r * (0.35 + 0.55 * u) * (0.75 + 0.5 * caso(j)), w = 0.1 + 0.05 * caso(j * 3); [[1, INK], [0.93, j % 2 ? q3[0] : q3[1]], [0.6, q3[2]]].forEach((e, i) => { const k = l * e[0], q = w * (1 - 0.25 * i); c.beginPath(); c.moveTo(x + 40 * Math.cos(a - q * 3), y + 40 * Math.sin(a - q * 3)); c.lineTo(x + k * Math.cos(a), y + k * Math.sin(a)); c.lineTo(x + 40 * Math.cos(a + q * 3), y + 40 * Math.sin(a + q * 3)); c.closePath(); c.fillStyle = e[1]; c.fill(); }); }
    [[18, INK], [10, q3[2]]].forEach((e) => { c.beginPath(); c.ellipse(x, y, r * u, r * u * 0.62, 0, 0, 7); c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); });
    c.translate(x, y); stella(c, 150 * p, 12, 0.6); riempi(c, q3[1], 6); stella(c, 92 * p, 12, 0.6); riempi(c, "#ffffff", 0); c.restore();
  }
  // il cane al guinzaglio: pezzo a se', davanti al padrone. Salta, morde basso, si alza a parare; il guinzaglio va dalla mano al collare e si tende
  // quanto gioca al guinzaglio: avanti corre davanti e tende la catena, indietro viene tirato, da fermo va e viene per conto suo.
  // Solo disegno: insegue piano la meta e se la tiene qui, fuori dallo stato della partita (in rete non conta)
  const gioco = {};
  function guinzaglio(q, n, g, K, T) {
    const o = gioco[q.id + "/" + n] || (gioco[q.id + "/" + n] = { T: -99, v: 0, d: 0 }), av = 128, die = Math.min(70, 14 + K.d * 0.22), w = g ? cl((g.andatura || 0) / 6) : 0;
    if (T === o.T) return o;
    const giro = Math.sin(T * 0.021) + 0.55 * Math.sin(T * 0.047 + 1.3), fermo = giro > 0 ? 62 * giro : 34 * giro, su = g && (g.corsa || g.scatto) ? 1.06 : 1;
    const meta = fermo * (1 - w) + (g && g.passoDir < 0 ? -die : av * su) * w, dt = T - o.T;
    if (dt < 0 || dt > 20) { o.v = meta; o.d = 0; } else for (let i = 0; i < dt; i++) { o.d += (cl((meta - o.v) * 0.11, -11, 11) - o.d) * 0.3; o.v += o.d; }
    o.T = T; return o;
  }
  function cane(c, q, F, mano, px, P, u, passo, giu, T, ko, g, lato) {
    const K = F.c, im = disegno(q.file + "-c"), H = F.h, s = Math.sin(T * 0.13);
    if (!im || (g && g.azione === 4 && q.tipi[2] === "N4" && g.t > 9 && g.t < 76)) return;      // Can sensa paron: il cane e' via, a fare la super
    let x = px - 45 + K.d, y = H, a = 0, sy = 1 + 0.012 * s;
    const o = guinzaglio(q, lato, g, K, T), libero = (1 - cl(Math.abs(u))) * (1 - ko), corre = cl(Math.abs(o.d) / 2.2);
    if (/^[KDHA]$/.test(P) && u > 0) x += Math.max(0, o.v * (1 - ko) - (P === "K" || P === "A" ? 135 : 90) * u); else x += o.v * libero;      // nel colpo non torna mai indietro: parte da dov'e'
    y -= 13 * corre * libero * Math.abs(Math.sin(o.v * 0.085)); a -= libero * (0.05 * cl((o.v - 70) / 40) + 0.05 * cl(-o.d / 4) - 0.03 * corre * Math.sin(o.v * 0.17));      // i saltelli vanno a distanza, non a tempo: non scivola
    if (P === "W") { y -= 7 * Math.abs(Math.sin(passo * 0.785)); a += 0.025 * Math.sin(passo * 1.57); }
    else if (P === "J") { a -= 0.16; x -= 20; }
    else if (P === "G") { a -= 0.03 * passo; x -= 16 * passo; y -= 3 * passo; }
    else if (P === "K") { x += 135 * u; a = 0.05 * u; sy -= 0.05 * Math.max(0, u); }
    else if (P === "D") { x += 90 * u; y -= 40 * Math.max(0, u); a = -0.1 * u; }
    else if (P === "H") { x += 90 * u; y -= 150 * Math.max(0, u); a = 0.16 * u; }
    else if (P === "A") { x += 135 * u; y -= (u > 1 ? 105 : 120) * Math.max(0, u); a = -0.2 * Math.min(1, u); }
    if (u < 0) { y = H; sy *= 1 + 0.16 * u; a *= libero; }
    sy *= 1 - 0.05 * giu; if (ko) { y -= 60 * ko; a -= 0.5 * ko; }
    const C = Math.cos(a), S = Math.sin(a), rx = K.x - K.w * 0.3, ry = (K.y - K.h) * sy, ax = x - K.w * 0.2 + rx * C - ry * S, ay = y + rx * S + ry * C;      // l'anello, girando sulle zampe di dietro
    c.save(); c.translate(x - K.w * 0.2, y); c.rotate(a); c.scale(1, sy); c.drawImage(im.cv, -K.w * 0.3, -K.h, K.w, K.h); c.restore();
    const d = Math.hypot(ax - mano[0], ay - mano[1]), molle = 10 + 0.34 * Math.max(0, 330 - d) * (1 - 0.75 * libero * cl(-o.d / 3)) * (1 - 0.85 * cl((o.v - 25) / 70)), n = Math.max(4, Math.round((d + molle) / 25)), bx = (ax + mano[0]) / 2, by = (ay + mano[1]) / 2 + 2 * molle;
    const pt = (v) => [(1 - v) * (1 - v) * mano[0] + 2 * v * (1 - v) * bx + v * v * ax, (1 - v) * (1 - v) * mano[1] + 2 * v * (1 - v) * by + v * v * ay];
    c.save(); c.lineCap = "round";
    if (K.t === "corda") [[17, INK], [10, "#6b3a20"], [3, "#a8683c"]].forEach((l) => { c.beginPath(); c.moveTo(mano[0], mano[1]); c.quadraticCurveTo(bx, by, ax, ay); c.lineWidth = l[0]; c.strokeStyle = l[1]; c.stroke(); });
    else for (let i = 0; i < n; i++) {
      const o = pt((i + 0.5) / n), e = pt((i + 0.4) / n), z = d / n + 9;
      c.save(); c.translate(o[0], o[1]); c.rotate(Math.atan2(o[1] - e[1], o[0] - e[0])); c.scale(z / 30, 1);
      (K.t === "oro" ? [[13, INK], [7, "#e8a41a"], [2.4, "#fff0a0"]] : [[11, INK], [5.5, "#8d8791"], [1.8, "#d8d3da"]]).forEach((l) => { c.beginPath(); if (i % 2) { c.moveTo(-10, 0); c.lineTo(10, 0); } else c.ellipse(0, 0, 13, 7.5, 0, 0, 7); c.lineWidth = l[0]; c.strokeStyle = l[1]; c.stroke(); });
      c.restore();
    }
    c.restore();
    const mx = K.w * 0.66, my = -K.h * 0.62; return [x - K.w * 0.2 + mx * C - my * S, y + mx * S + my * C];
  }
  // le pose che serviranno fra poco si piegano prima, una ogni tanto: cosi' il primo colpo non singhiozza
  function scalda(q, k, sp) {
    if (q.id === DUE) {                                     // i suoi disegni: due braccia per volta
      const l = [["I", 4, "K", 5], ["I", 4, "K", 3], ["I", 4, "K", -3], ["A", 5, "A", 5], ["A", 3, "A", 3], ["A", -3, "A", -3], ["A", 5, "2", 5], ["A", 3, "2", 3], ["A", -3, "2", -3], ["I", 0, "I", 0], ["J", 5, "I", 0]];
      for (let i = 0; i < l.length; i++) { const e = l[i]; if (!im[q.file + "-b"] || !im[q.file + "-b"].cv || !im[q.file + "-k"] || !im[q.file + "-k"].cv) { disegno(q.file + "-b"); disegno(q.file + "-k"); return; } if (!pose[q.file + "-l" + e[0] + e[1] + "/0/" + k + (sp ? "*" : "") + e[2] + e[3]]) { tela(q, e[0], e[1], 0, k, sp, e[2], e[3]); return; } }
      return;
    }
    const t = q.tipi, l = q.lista || (q.lista = [["A", [-2, 1, 3, 4, 5, 2, -1, -3]], ["K", [-3, 1, 3, 5, 4, 2, -1, -2]], ["W", [0, 1.6, 3.2, 4.8, 6.4, 8, 9.6, 11.2, 12.8, 14.4]], ["G", [5, 3]], ["J", [5]]].concat(t.indexOf("C") >= 0 || t[2] === "SC" ? [["D", [-2, 2, 4, 5]]] : [], t.some((x) => /H|Q/.test(x)) || t[2] === "SF" ? [["H", [-4, -2, 2, 4, 5]]] : []).reduce((a, v) => a.concat(v[1].map((n) => [v[0], n])), []));
    if (BRACCIA[q.file]) disegno(q.file + "-b");
    if (GAMBE[q.file]) disegno(q.file + "-k");
    for (let i = 0; i < l.length; i++) {
      const P = l[i][0], u = l[i][1], gamba = P === "K" && GAMBE[q.file], colpo = gamba || (BRACCIA[q.file] && /[AHD]/.test(P)), intero = gamba || q.tutto.indexOf(P) >= 0;      // le stesse scelte di figura()
      if (intero && !colpo) continue;
      const P2 = intero ? "I" : P, u2 = intero ? 4 : u, bt = gamba ? "K" : colpo ? (P === "H" ? "H" : "A") : "", bz = colpo ? u : 0, rit = bz ? im[q.file + (gamba ? "-k" : "-b")] : null;
      if (!pose[q.file + "-l" + P2 + u2 + "/0/" + k + (sp ? "*" : "") + (SCRITTE[q.file] && versoOra < 0 ? "r" : "") + (rit && rit.cv ? bt + bz : "")]) { tela(q, P2, u2, 0, k, sp, bt, bz); return; }
    }
  }
  function sferzata(c, p, v, a, r, col) { c.save(); c.translate(p[0], p[1]); c.scale(v, 1); c.globalAlpha *= (a - 0.45) * 1.4; c.lineCap = "round"; [[1, 13, col], [0.8, 5, "#ffffff"]].forEach((q) => { c.beginPath(); c.arc(-r * 0.75, 0, r * q[0] * 1.15, -0.85, 0.85); c.lineWidth = q[1]; c.strokeStyle = q[2]; c.stroke(); }); c.restore(); }
  // il risucchio: spirali di fuoco che entrano in bocca
  function vortice(c, b, v, lungo, a, T) {
    c.save(); c.translate(b[0], b[1]); c.scale(v, 1); c.lineCap = "round"; c.globalAlpha *= a;
    const g0 = c.createLinearGradient(0, 0, lungo, 0); g0.addColorStop(0, "rgba(255,150,40,.6)"); g0.addColorStop(0.5, "rgba(255,80,20,.26)"); g0.addColorStop(1, "rgba(120,10,0,0)");
    c.fillStyle = g0; c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(lungo * 0.5, -60, lungo, -190 + 12 * Math.sin(T * 0.4)); c.lineTo(lungo, 190 + 12 * Math.sin(T * 0.4 + 1)); c.quadraticCurveTo(lungo * 0.5, 60, 0, 26); c.closePath(); c.fill();
    for (let j = 0; j < 7; j++) {                           // anelli storti che si stringono verso la bocca
      const u = 1 - ((T * 0.03 + j / 7) % 1), x = 14 + lungo * u, y = 20 + 150 * u * (0.4 + 0.6 * u), f = T * 0.5 + j * 1.7;
      c.globalAlpha = a * Math.min(1, (1 - u) * 4) * 0.95;
      [[17, "#5a0c04"], [11, j % 2 ? "#ff5a1a" : "#ff9a2a"], [4, "#fff0b8"]].forEach((e) => { c.lineWidth = e[0] * (0.45 + 0.75 * u); c.strokeStyle = e[1]; c.beginPath(); c.ellipse(x, 0, y * 0.3, y, 0, f, f + 4.1); c.stroke(); });
    }
    c.globalAlpha = a; c.globalCompositeOperation = "lighter"; alone(c, 0, 0, 90 + 16 * Math.sin(T * 0.5), "#ff5a1e", 0.8); c.restore();
  }
  // Zampata Suprema: dalle zampe fuoco e fulmini, dalla coda il veleno, intrecciati in un getto solo
  function bastardata(c, da, v, lungo, p, T, alto, C0) {
    const n = 26, l = lungo * esce(p), pt = (i, fase) => { const u = i / n, a = u * 9 - T * 0.42 + fase; return [da[0] + v * l * u, da[1] + Math.sin(a) * (16 + 58 * u) * p]; };
    c.save(); c.lineCap = c.lineJoin = "round"; c.globalCompositeOperation = "lighter"; for (let i = 3; i < n; i += 5) alone(c, da[0] + v * (l * i) / n, da[1], 120 * p, i % 2 ? "#ff6a1a" : "#5a7aff", 0.35 * p); c.globalCompositeOperation = "source-over";
    const riga = (P, s, col) => { c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.lineWidth = s * p; c.strokeStyle = col; c.stroke(); };
    const fuoco = [], lampo = [], veleno = []; for (let i = 0; i <= n; i++) { fuoco.push(pt(i, 0)); const b = pt(i, 2.1); lampo.push([b[0], b[1] + (i % 2 ? 17 : -17) * (0.5 + caso(i + (T >> 1)))]); veleno.push(pt(i, 4.2)); }
    const arco = []; for (let i = 0; i <= 24; i++) { const u = i / 24; arco.push([C0[0] + (da[0] - C0[0]) * u, C0[1] + (da[1] - C0[1]) * u - Math.sin(PI * Math.pow(u, 0.8)) * 0.27 * alto]); }
    const verde = arco.concat(veleno); riga(verde, 34, INK); riga(verde, 23, "#4fbf10"); riga(verde, 9, "#dcff6a");
    riga(fuoco, 50, INK); riga(fuoco, 38, "#ff4a12"); riga(fuoco, 21, "#ffb02a"); riga(fuoco, 8, "#fff3c0");
    riga(lampo, 27, INK); riga(lampo, 16, "#3a7dff"); riga(lampo, 7, "#eaf6ff");
    for (let i = 4; i <= n; i += 4) { c.save(); c.translate(fuoco[i][0], fuoco[i][1] - 12); c.scale(v, 1); N.oggetto(c, "fiamma", T + i * 3, 20 + 22 * (i / n)); c.restore(); const g = veleno[i]; giro7(c, g[0], g[1] + 20 + ((T * 3 + i * 17) % 44), 7); riempi(c, "#7fe01e", 3); }
    c.restore();
  }
  // «Ti e tuta la to fameja!»: tre antenati, statue d'oro della stessa stirpe, arrivano da dietro uno alla volta e travolgono l'avversario
  function antenati(c, s, q, g, m, v, T, davanti) {
    const b = s.giocatori[s.giocatori[0] === g ? 1 : 0], F = q.F, t = tela(q, "I", 4, 0, 0.8, false, "", 0);
    if (!t) return;
    if (!q.oro) {
      const o = document.createElement("canvas"), d = (q.oro = o).getContext("2d"); o.width = t.cv.width; o.height = t.cv.height;
      d.drawImage(t.cv, 0, 0); d.globalCompositeOperation = "color"; d.fillStyle = "#e8a010"; d.fillRect(0, 0, o.width, o.height); d.globalCompositeOperation = "source-over"; d.fillStyle = "rgba(255,206,90,.24)"; d.fillRect(0, 0, o.width, o.height); d.globalCompositeOperation = "destination-in"; d.drawImage(t.cv, 0, 0); q.oroM = [t.x, t.y, t.w, t.h];
    }
    const z = q.alto / F.h, M = q.oroM, da = g.x - v * 420;
    m.attive.forEach((f, j) => {
      const e = (g.t - f[0] + 14) / 14; if (e <= 0 || e >= 2 || e >= 0.55 !== !!davanti) return;
      const x = da + (b.x - v * 90 - da) * e, a = Math.min(1, e * 4) * Math.min(1, (2 - e) * 1.6), y = N.terra - 30 * Math.abs(Math.sin(e * 6)) + (j - 1) * 10, k = [0.88, 0.95, 1.06][j];
      c.save(); c.globalAlpha *= a; c.globalCompositeOperation = "lighter"; alone(c, x, y - q.alto * 0.5, q.alto * 0.55, "#ffb020", 0.35); c.globalCompositeOperation = "source-over";
      const corpo = (dx, l) => { c.save(); c.globalAlpha *= l; c.translate(x + dx, y); c.scale(v, 1); c.rotate(0.13 + 0.05 * Math.sin(e * 12)); c.scale(z * k, z * k); c.translate(-F.w * 0.42, -F.h); c.drawImage(q.oro, M[0], M[1], M[2], M[3]); c.restore(); };
      corpo(-v * 60, 0.2); corpo(0, 1); c.restore();
    });
  }
  // «No son bon de gnente!»: gli cascano addosso, a tutti e due, gli attrezzi dello scaffale
  function valanga(c, g, b, T) {
    const da = Math.min(g.x, b.x) - 40, a = Math.max(g.x, b.x) + 190, c0 = b.x;
    for (let j = 0; j < 38; j++) {
      const t = g.t - 7 - j * 1.15; if (t < 0 || t > 34) continue;
      const x = j % 3 ? c0 + (caso(j * 3) - 0.5) * 420 : da + (a - da) * caso(j * 7), suolo = N.terra - 14 - 30 * caso(j), giu = 11 + 4 * caso(j * 5), u = t / giu, r = 46 + 34 * caso(j * 11);
      const y = u < 1 ? -90 + (suolo + 90) * u * u : suolo - 60 * Math.max(0, Math.sin(Math.min(1, (t - giu) / 9) * PI)); c.save(); c.globalAlpha *= Math.min(1, (34 - t) / 7); c.translate(x + (u < 1 ? 0 : (caso(j * 13) - 0.5) * 9 * Math.min(9, t - giu)), y); N.oggetto(c, "atrezo", (j % 5) * 1000 + (u < 1 ? t : giu) * 3 + j * 11, r); c.restore();
    }
  }
  // il fulmine dello schioppo: parte dalla chela e traversa l'arena; la forma cambia da un colpo all'altro, non trema
  function saetta(c, A, v, lungo, p, seme, w) {
    const P = [[0, 0]], R = [], n = 9; for (let j = 1; j <= n; j++) P.push([(lungo * j) / n, j === n ? 0 : (caso(j * 3.1 + seme) - 0.5) * 105]);
    for (let j = 2; j < n; j += 2) R.push([P[j], [P[j][0] + 90, P[j][1] + (caso(j + seme) > 0.5 ? 1 : -1) * (70 + 50 * caso(j * 5 + seme))], [P[j][0] + 170, P[j][1] + (caso(j + seme) > 0.5 ? 1 : -1) * 120]]);
    c.save(); c.translate(A[0], A[1]); c.scale(v, 1); c.globalAlpha *= Math.min(1, p * 1.3); c.lineJoin = c.lineCap = "round";
    const giu = (L) => { c.beginPath(); L.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); };
    [[34, INK], [24, "#2a74ff"], [13, "#a8dcff"], [6, "#ffffff"]].forEach((e) => { c.lineWidth = e[0] * w; c.strokeStyle = e[1]; giu(P); c.lineWidth = e[0] * w * 0.42; R.forEach(giu); });
    c.globalCompositeOperation = "lighter"; alone(c, 0, 0, 150 * w, "#4aa0ff", 0.9 * p); c.globalCompositeOperation = "source-over";
    stella(c, 92 * w * p, 9, 0.45); riempi(c, "#ffd23a", 5); stella(c, 52 * w * p, 9, 0.45); riempi(c, "#ffffff", 0);      // la vampata
    c.restore();
  }
  // nero di seppia: un getto che si allarga e finisce a schizzi
  function incio(c, A, v, lungo, p, T, w) {
    c.save(); c.translate(A[0], A[1]); c.scale(v, 1); c.globalAlpha *= Math.min(1, p * 1.5);
    [[1, INK], [0.8, "#2c1c48"], [0.42, "#5a3f8a"], [0.14, "#b9a4e8"]].forEach((e) => {
      const a = 13 * w * e[0], b = 46 * w * e[0]; c.beginPath(); c.moveTo(-6, -a);
      for (let j = 1; j <= 8; j++) { const u = j / 8, y = a + (b - a) * u + 9 * w * e[0] * Math.sin(j * 2.1 - T * 0.5); c.quadraticCurveTo(lungo * (u - 0.06), -y * 1.15, lungo * u, -y); }
      c.arc(lungo, 0, b, -PI / 2, PI / 2);
      for (let j = 8; j >= 1; j--) { const u = j / 8, y = a + (b - a) * u + 9 * w * e[0] * Math.sin(j * 1.7 + T * 0.5); c.quadraticCurveTo(lungo * (u - 0.06), y * 1.15, lungo * (u - 0.1), y); }
      c.closePath(); c.fillStyle = e[1]; c.fill();
    });
    for (let j = 0; j < 9; j++) { const u = (T * 0.05 + j / 9) % 1, y = (caso(j) - 0.5) * 210 * w * u; giro7(c, lungo * (0.35 + 0.7 * u), y, (7 + 9 * caso(j * 3)) * w); riempi(c, "#2c1c48", 3); }
    c.restore();
  }
  // Dio Maledetto: le anime gli girano attorno, poi vanno tutte addosso all'altro
  function anime(c, q, g, b, m, T) {
    const X = g.x, Y = N.terra - g.y - q.alto * 0.5, BX = b.x, BY = N.terra - b.y - 230;
    c.save(); c.globalCompositeOperation = "lighter"; alone(c, X, Y, 420, "#9a30ff", 0.5 * cl(g.t / 12) * cl((84 - g.t) / 14)); c.restore();
    for (let j = 0; j < 22; j++) {
      const via = 12 + j * 1.9, u = (g.t - via) / 17, a = g.t * 0.16 + j * 1.9, rx = 190 + 90 * caso(j), ry = 130 + 90 * caso(j * 3);
      if (u >= 1.25) continue;
      const x0 = X + rx * Math.cos(a), y0 = Y + ry * Math.sin(a), e = cl(u), w = e * e * (3 - 2 * e), x = x0 + (BX + (caso(j * 5) - 0.5) * 150 - x0) * w, y = y0 + (BY + (caso(j * 7) - 0.5) * 220 - y0) * w - 90 * Math.sin(PI * w) * (caso(j * 9) - 0.3);
      c.save(); c.globalAlpha *= cl(g.t / 10) * cl((1.25 - Math.max(0, u)) * 4); c.translate(x, y); c.scale(BX > X ? 1 : -1, 1); N.oggetto(c, "anema", T + j * 9, 30 + 16 * caso(j * 11)); c.restore();
    }
  }
  // Imperatore Brigante: lame da tutte le parti
  function milelame(c, q, g, b, T) {
    const BX = b.x, BY = N.terra - b.y - 220;
    for (let j = 0; j < 26; j++) {
      const u = (g.t - 7 - j * 1.35) / 9; if (u <= 0 || u >= 1.6) continue;
      const a = caso(j * 3) * 2 * PI, l = 620 * (1 - u), x = BX - Math.cos(a) * l, y = BY - Math.sin(a) * l * 0.6; if (y > N.terra - 10) continue;
      c.save(); c.globalAlpha *= Math.min(1, u * 5) * cl((1.6 - u) * 3); c.translate(x, y); c.rotate(a);
      c.save(); c.globalAlpha *= 0.5; c.beginPath(); c.moveTo(-170, 0); c.lineTo(20, -7); c.lineTo(20, 7); c.closePath(); c.fillStyle = j % 3 ? "#ffffff" : "#ffd23a"; c.fill(); c.restore(); N.oggetto(c, "siabola", 0, 56); c.restore();
    }
  }
  // cala dal cielo: il martello dell'inverno eterno, o la ghigliottina coi suoi pali
  function piomba(c, q, g, b, m, T) {
    const n = q.ogg[2], d = g.t - m.attive[0][0], X = b.x, su = N.terra - b.y * 0, via = cl((m.fine - 8 - g.t) / 10), gelo = n === "martelon"; if (g.t < 5) return;
    const cade = d < 0 ? 1 - cl((d + 9) / 9) : 0, giu = cade * cade;
    c.save(); c.globalAlpha *= via; c.globalCompositeOperation = "lighter"; alone(c, X, N.terra - 200, 420, gelo ? "#5ab0ff" : "#ff5a1a", 0.55 * cl((g.t - 4) / 12)); c.globalCompositeOperation = "source-over";
    if (!gelo) {
      const h = 640 * dolce((g.t - 5) / 14); [-1, 1].forEach((k) => { c.beginPath(); c.rect(X + k * 170 - 21, su - h, 42, h); riempi(c, "#5a2f1a"); c.fillStyle = "#8a4a26"; c.fillRect(X + k * 170 - 12, su - h + 8, 8, Math.max(0, h - 12)); }); if (h > 600) { c.beginPath(); c.rect(X - 215, su - h - 34, 430, 48); riempi(c, "#7a4222"); }
      const y = su - 560 + 330 * (1 - giu) * (d >= -9 ? 1 : 0), w = 148; c.beginPath(); c.moveTo(X - w, y - 96); c.lineTo(X + w, y - 96); c.lineTo(X + w, y + 24); c.lineTo(X - w, y + 116); c.closePath(); if (g.t > 12) { riempi(c, "#b8bcc8"); c.beginPath(); c.moveTo(X + w, y + 24); c.lineTo(X - w, y + 116); c.lineTo(X - w, y + 88); c.lineTo(X + w, y - 2); c.closePath(); c.fillStyle = "#ff8a2a"; c.fill(); [-80, 0, 80].forEach((k) => linea(c, [[X + k, y - 84], [X + k + 20, y - 46], [X + k - 6, y - 22]], "#ff6a1a", 5)); }
      if (d >= 0) for (let j = 0; j < 9; j++) { const u = cl((d + 2) / 16), a = -PI * (0.1 + 0.1 * j); c.save(); c.globalAlpha *= 1 - u; c.translate(X + 330 * u * Math.cos(a), su - 60 + 240 * u * Math.sin(a)); N.oggetto(c, "fiamma", T + j * 5, 34 * (1.2 - u)); c.restore(); }
    } else {
      const y = su - 150 - 1000 * giu; if (d >= -9) { c.save(); c.translate(X, y); c.scale(BSEGNO(g), 1); N.oggetto(c, "martelon", 0, 170); c.restore(); }
      if (d >= 0) { const u = dolce(cl(d / 9)); for (let j = 0; j < 11; j++) { const k = j - 5, x = X + k * 74, h = (210 - 24 * Math.abs(k)) * u * (0.8 + 0.4 * caso(j)); if (h < 4) continue; c.beginPath(); c.moveTo(x - 34, su + 8); c.lineTo(x + k * 9, su - h); c.lineTo(x + 34, su + 8); c.closePath(); riempi(c, j % 2 ? "#8ad0ff" : "#c8ecff", 5); linea(c, [[x + 6, su - 6], [x + k * 9, su - h * 0.8]], "#ffffff", 4); } }
    }
    c.restore();
  }
  // Imperatore Cinghial: dove passa, il pavimento si apre e sotto c'e' la lava
  function squarcio(c, g, m, T) {
    const t = g.t - 11; if (t <= 0) return;
    const v = BSEGNO(g), via = cl((m.fine - 4 - g.t) / 12), l = Math.min(960, t * 34), K = 58, a = g.x + v * 170, da = Math.floor((v > 0 ? a - l : a) / K), n = Math.ceil(l / K), Y = N.terra + 26, p = [];
    for (let j = 0; j <= n; j++) { const i = da + j; p.push([i * K + 22 * (caso(i) - 0.5), Y + (i % 2 ? 1 : -1) * (6 + 12 * caso(i * 3))]); }
    c.save(); c.globalAlpha *= via; c.globalCompositeOperation = "lighter"; alone(c, a - v * l * 0.4, Y - 40, 260 + l * 0.35, "#ff5a10", 0.5); c.globalCompositeOperation = "source-over";
    for (let j = 0; j <= n; j++) {                          // le lastre che saltano su
      const i = da + j, vecchia = (v > 0 ? n - j : j) / 3, h = (38 + 74 * caso(i * 5)) * dolce(cl(vecchia)), x = i * K; if (h < 4) continue;
      const s = caso(i * 7) > 0.5 ? 1 : -1, y = Y - 6; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - 14 + s * 20, y - h); c.lineTo(x + 16 + s * 20, y - h * 0.78); c.lineTo(x + 34, y); c.closePath(); riempi(c, i % 2 ? "#3a2a2c" : "#54383a", 5); linea(c, [[x - 4, y - 6], [x + s * 12, y - h * 0.6]], "#ff7a1a", 4);
    }
    [[44, INK], [30, "#e83a0a"], [16, "#ff9a1a"], [6, "#fff0a0"]].forEach((e) => { c.beginPath(); p.forEach((q) => c.lineTo(q[0], q[1])); c.lineCap = c.lineJoin = "round"; c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); });
    for (let j = 0; j <= n; j++) {                          // lingue di fuoco che escono dalla crepa
      const i = da + j, w = 11 + 13 * caso(i * 13), h = (50 + 90 * caso(i * 17)) * (0.75 + 0.25 * Math.sin(T * 0.5 + i * 2)), x = i * K + 30 * (caso(i * 11) - 0.5), d = 14 * Math.sin(T * 0.35 + i);
      [[1.25, INK], [1, "#f0480e"], [0.55, "#ffd040"]].forEach((e) => { const a = w * e[0], b = h * (0.35 + 0.65 * e[0]); c.beginPath(); c.moveTo(x - a, Y); c.bezierCurveTo(x - a * 1.5, Y - b * 0.45, x - a * 0.1 + d, Y - b * 0.55, x + d, Y - b); c.bezierCurveTo(x + a * 0.5 + d * 0.4, Y - b * 0.6, x + a * 1.6, Y - b * 0.4, x + a, Y); c.closePath(); c.fillStyle = e[1]; c.fill(); });
    }
    c.restore();
  }
  // Imperatore Can moltiplicà par mile: si fa notte, e dal mantello esce la muta intera
  function muta(c, q, g, b, T) {
    const im = disegno(q.file + "-c"), v = BSEGNO(g), u = cl(g.t / 14) * cl((92 - g.t) / 12), mx = (g.x + b.x) / 2; if (u <= 0) return;
    c.save(); c.globalAlpha *= u; const n = c.createLinearGradient(0, N.terra - 1000, 0, N.terra - 250); n.addColorStop(0, "rgba(4,8,46,.95)"); n.addColorStop(0.55, "rgba(6,14,70,.78)"); n.addColorStop(1, "rgba(8,20,90,0)"); c.fillStyle = n; c.fillRect(mx - 1700, N.terra - 1300, 3400, 1060);
    for (let j = 0; j < 40; j++) { const x = mx - 1000 + 2000 * caso(j * 3), y = N.terra - 900 + 420 * caso(j * 5), r = 2 + 4 * caso(j * 7); c.globalAlpha = u * (0.5 + 0.5 * Math.sin(T * 0.12 + j)); stella(c, 0, 4, 0.3); c.save(); c.translate(x, y); stella(c, r * 2, 4, 0.3); c.fillStyle = "#d8f0ff"; c.fill(); c.restore(); }
    c.restore(); if (!im || !im.cv || !q.F.mu) return;
    const da = g.x - v * 760, a = b.x + v * 1000;
    for (let j = 0; j < 24; j++) {
      const e = (g.t - 9 - j * 2.5) / 26; if (e <= 0 || e >= 1) continue;
      const k = 0.62 + 0.5 * caso(j * 3), w = 430 * k, h = (w * q.F.mu[1]) / q.F.mu[0], fila = [0.06, 0.55, 0.28, 0.8, 0.42][j % 5], x = da + (a - da) * e, y = N.terra - 60 - 440 * fila - 34 * Math.abs(Math.sin(e * 11 + j));
      c.save(); c.globalAlpha *= 0.95 * cl(e * 6) * cl((1 - e) * 5); c.translate(x, y); c.scale(v, 1); c.rotate(0.13 * Math.cos(e * 11 + j)); c.drawImage(im.cv, -w * 0.6, -h * 0.5, w, h); c.globalCompositeOperation = "lighter"; c.globalAlpha *= 0.35; c.drawImage(im.cv, -w * 0.6, -h * 0.5, w, h); c.restore();
    }
  }
  // Imperatore Dodese Stele: la corona si allarga, le dodici stelle partono una alla volta e l'ultima fa scoppiare l'aureola
  function dodici(c, q, g, b, T) {
    const X = g.x, Y = N.terra - g.y - q.alto * 0.74, BX = b.x, BY = N.terra - b.y - 220, u = dolce(cl(g.t / 14)), R = 110 + 105 * u, via = cl((90 - g.t) / 8);
    c.save(); c.globalAlpha *= via; c.save(); c.globalCompositeOperation = "lighter"; alone(c, X, Y, 420, "#ffd860", 0.55 * u * cl((62 - g.t) / 12)); c.restore();
    const resta = cl((62 - g.t) / 12) * u; if (resta > 0) { c.save(); c.globalAlpha *= resta; [[12, INK], [6, "#ffd84a"]].forEach((e) => { c.beginPath(); c.ellipse(X, Y, R, R * 0.92, 0, 0, 7); c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); }); c.restore(); }
    for (let j = 0; j < 12; j++) {
      const parte = 14 + j * 3.6, a = (j * PI) / 6 - PI / 2 + g.t * 0.045, x0 = X + R * Math.cos(a), y0 = Y + R * 0.92 * Math.sin(a), e = (g.t - parte) / 9;
      const tx = BX + (caso(j * 3) - 0.5) * 130, ty = BY + (caso(j * 5) - 0.5) * 230;
      if (e >= 1.7) continue;
      if (e >= 1) { const z = (e - 1) / 0.7; c.save(); c.globalAlpha *= 1 - z; c.translate(tx, ty); stella(c, 60 + 70 * z, 8, 0.45); riempi(c, "#ffe88a", 5); c.restore(); continue; }
      const w = cl(e) * cl(e), x = x0 + (tx - x0) * w, y = y0 + (ty - y0) * w - 200 * Math.sin(PI * w);
      if (e > 0) for (let k = 1; k < 5; k++) { const z = Math.max(0, cl(e) - k * 0.09), o = z * z; c.save(); c.globalAlpha *= 0.4 - 0.08 * k; c.translate(x0 + (tx - x0) * o, y0 + (ty - y0) * o - 200 * Math.sin(PI * o)); c.rotate(T * 0.2 - k * 0.3); stella(c, 34 - 5 * k, 5, 0.48); c.fillStyle = "#fff0a0"; c.fill(); c.restore(); }
      c.save(); c.globalAlpha *= u; c.translate(x, y); c.rotate(e > 0 ? T * 0.25 : 0); stella(c, 24 + 16 * u + (e > 0 ? 8 : 0), 5, 0.48); riempi(c, "#ffc81e", 6); stella(c, 12 + 8 * u, 5, 0.48); c.fillStyle = "#fff2a8"; c.fill(); c.restore();
    }
    c.restore();
    if (g.t >= 60 && g.t < 84) scopio(c, BX, BY, 360, cl((84 - g.t) / 12), g.t - 60, ["#2a5ae8", "#ffd84a", "#fff6c8"]);
  }
  // una lingua di fuoco: x e' il centro alla base, h l'altezza, d di quanto pende la punta
  function lingua(c, x, Y, w, h, d) {
    [[1.25, INK], [1, "#e8300a"], [0.68, "#ff8a1a"], [0.36, "#ffe070"]].forEach((e) => { const a = w * e[0], b = h * (0.3 + 0.7 * e[0]); c.beginPath(); c.moveTo(x - a, Y); c.bezierCurveTo(x - a * 1.5, Y - b * 0.42, x - a * 0.2 + d, Y - b * 0.55, x + d, Y - b); c.bezierCurveTo(x + a * 0.5 + d * 0.4, Y - b * 0.62, x + a * 1.6, Y - b * 0.38, x + a, Y); c.closePath(); c.fillStyle = e[1]; c.fill(); });
  }
  // Imperatore Fogo: cielo rosso e colonne di fuoco che corrono dall'uno all'altro, poi l'ultima che si mangia l'avversario
  function inferno(c, g, b, T) {
    const u = cl(g.t / 12) * cl((92 - g.t) / 12), mx = (g.x + b.x) / 2, v = BSEGNO(g), Y = N.terra + 24; if (u <= 0) return;
    c.save(); c.globalAlpha *= u; const n = c.createLinearGradient(0, N.terra - 1000, 0, N.terra + 160); n.addColorStop(0, "rgba(60,0,0,.9)"); n.addColorStop(0.5, "rgba(120,10,0,.45)"); n.addColorStop(1, "rgba(255,70,0,.3)"); c.fillStyle = n; c.fillRect(mx - 1700, N.terra - 1300, 3400, 1500);
    for (let j = 0; j < 13; j++) {
      const x = g.x + v * (230 + j * 118), via = 13 + j * 1.6, e = cl((g.t - via) / 7); if (e <= 0) continue;
      const ond = 0.7 + 0.3 * Math.sin(T * 0.34 + j * 1.9), h = (190 + 210 * caso(j * 3)) * e * ond; lingua(c, x, Y - 26, 34 + 20 * caso(j * 5), h * 0.8, 24 * Math.sin(T * 0.21 + j));
      lingua(c, x + 40, Y + 12 * (j % 2), 30 + 18 * caso(j * 7), h * 0.55, 18 * Math.sin(T * 0.27 + j * 2));
    }
    const f = cl((g.t - 60) / 6) * cl((88 - g.t) / 10); if (f > 0) { c.save(); c.globalAlpha *= 0.92; [[-90, 0.7], [90, 0.74], [0, 1]].forEach((k, j) => lingua(c, b.x + k[0], Y, 88 * k[1], 760 * f * k[1] * (0.92 + 0.08 * Math.sin(T * 0.5 + j)), 40 * Math.sin(T * 0.3 + j * 2))); c.restore(); }
    c.globalCompositeOperation = "lighter"; for (let j = 0; j < 26; j++) { const t = ((T * (1.4 + caso(j)) + j * 47) % 130) / 130; c.globalAlpha = u * (1 - t); c.fillStyle = j % 2 ? "#ffb030" : "#ff6a1a"; const r = 5 + 6 * caso(j * 3); c.fillRect(mx - 900 + 1800 * caso(j * 7) + 40 * Math.sin(t * 9 + j), N.terra - 760 * t, r, r); }
    c.restore();
  }
  // Imperatore Lepre: passa e ripassa piu' svelto dell'occhio
  function luce(c, q, g, b, T) {
    const im = disegno(q.file + "-l"), z = q.alto / q.F.h, w = q.F.w * z, h = q.alto, BX = b.x, u = cl((g.t - 6) / 6) * cl((70 - g.t) / 8);
    if (u > 0) { c.save(); c.globalAlpha *= 0.42 * u; c.fillStyle = "#fff6d0"; c.fillRect(BX - 1700, N.terra - 1300, 3400, 1500); c.restore(); }
    for (let j = 0; j < 7; j++) {
      const e = (g.t - 9 - j * 7.6) / 10; if (e <= 0 || e >= 1.6) continue;
      const d = j % 2 ? -1 : 1, da = BX - d * 1050, a = BX + d * 1050, p = cl(e), x = da + (a - da) * p, y = N.terra - 30 - 170 * [0, 0.9, 0.35, 1.1, 0.15, 0.7, 0.5][j], f = cl((1.6 - e) * 1.7), coda = da + (a - da) * cl(e - 0.75);
      c.save(); c.globalAlpha *= f; [[70, "#ff9a1a", 0.35], [40, "#ffd84a", 0.75], [14, "#ffffff", 1]].forEach((k) => { c.save(); c.globalAlpha *= k[2]; c.beginPath(); c.moveTo(coda, y - h * 0.42); c.lineTo(x, y - h * 0.42 - k[0]); c.lineTo(x + d * 60, y - h * 0.42); c.lineTo(x, y - h * 0.42 + k[0]); c.closePath(); c.fillStyle = k[1]; c.fill(); c.restore(); });
      if (im && p < 1) for (let i = 3; i >= 0; i--) { c.save(); c.globalAlpha *= i ? 0.32 - 0.08 * i : 1; c.translate(x - d * i * 70, y); c.scale(d, 1); c.rotate(0.12); c.drawImage(im.cv, -w * 0.5, -h, w, h); c.restore(); }
      c.restore();
    }
    if (g.t >= 58 && g.t < 80) scopio(c, BX, N.terra - b.y - 230, 420, cl((80 - g.t) / 12), g.t - 58, ["#ff9a1a", "#ffd84a", "#fffbe0"]);
  }
  // Imperatore Mostro: due mascelle di spirito si chiudono sull'altro, e il veleno resta a bollire
  function veleno(c, g, b, T) {
    const v = BSEGNO(g), X = b.x, Y = N.terra - b.y - 235, ap = g.t < 22 ? 1 : g.t < 27 ? 1 - (g.t - 22) / 5 : 0, u = cl((g.t - 6) / 8) * cl((44 - g.t) / 9);
    const nube = cl((g.t - 27) / 8) * cl((86 - g.t) / 14);
    if (nube > 0) { c.save(); c.globalCompositeOperation = "lighter"; alone(c, X, Y, 330, "#4aff3a", 0.5 * nube); c.restore(); for (let j = 0; j < 26; j++) { const t = ((g.t * (1.1 + 0.8 * caso(j)) + j * 23) % 60) / 60, r = (16 + 34 * caso(j * 3)) * (0.5 + t), x = X + (caso(j * 7) - 0.5) * 420 + 20 * Math.sin(t * 8 + j), y = N.terra - 20 - 470 * t; c.save(); c.globalAlpha *= nube * Math.sin(PI * t) * 0.9; giro7(c, x, y, r); riempi(c, j % 3 ? "#58d838" : "#2a9a3a", 5); giro7(c, x - r * 0.3, y - r * 0.35, r * 0.24); c.fillStyle = "#e0ffc0"; c.fill(); c.restore(); } }
    if (u <= 0) return;
    c.save(); c.globalAlpha *= 0.94 * u; c.translate(X, Y); c.scale(v, 1); const S = 1 + 0.08 * Math.sin(T * 0.8) * ap;
    [-1, 1].forEach((k) => {                                 // sopra e sotto: la gola sta dietro, il muso guarda da dove arriva
      c.save(); c.rotate(-k * 0.42 * ap); c.translate(0, k * (24 + 190 * ap)); c.scale(S, k);
      c.beginPath(); c.moveTo(-330, 0); c.bezierCurveTo(-340, 120, -240, 230, -40, 238); c.bezierCurveTo(150, 246, 300, 190, 345, 60); c.quadraticCurveTo(352, 20, 330, 0); c.closePath(); riempi(c, k < 0 ? "#3a6a2c" : "#5a7a34", 9);
      for (let j = 0; j < 9; j++) { giro7(c, -230 + 58 * j, 120 + 40 * Math.sin(j * 1.3), 15 + 6 * caso(j)); c.fillStyle = "rgba(20,40,16,.45)"; c.fill(); }
      c.beginPath(); c.moveTo(-318, 0); c.quadraticCurveTo(0, 54, 322, 0); c.closePath(); riempi(c, "#c8283a", 6);
      for (let j = 0; j < 9; j++) { const x = -270 + 67 * j, l = 74 + 44 * ((j * 5) % 3) / 2; c.beginPath(); c.moveTo(x - 25, 16); c.quadraticCurveTo(x - 6, -l * 0.4, x - 12, -l); c.quadraticCurveTo(x + 22, -l * 0.35, x + 25, 16); c.closePath(); riempi(c, "#f4ecc8", 6); }
      if (k < 0) { giro7(c, 150, 158, 34, 24); riempi(c, "#ffb020", 6); c.beginPath(); c.ellipse(150, 158, 7, 22, 0, 0, 7); c.fillStyle = INK; c.fill(); }
      c.restore();
    });
    c.restore();
  }
  // Imperatore Muscoeo: luccica in posa, poi il ferro di cavallo d'oro stampato addosso
  function perfetto(c, q, g, b, m, T) {
    const X = g.x, Y = N.terra - g.y - q.alto * 0.55, p = cl(g.t / 8) * cl((28 - g.t) / 6), d = g.t - m.attive[0][0];
    if (p > 0) {
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, X, Y, 460, "#ffe08a", 0.6 * p); c.restore();
      for (let j = 0; j < 9; j++) { const a = j * 2.4, t = ((g.t + j * 5) % 18) / 18; c.save(); c.globalAlpha *= p * Math.sin(PI * t); c.translate(X + (170 + 70 * caso(j)) * Math.cos(a), Y + 230 * Math.sin(a)); c.rotate(0.2 * j); stella(c, 56 * Math.sin(PI * t) + 10, 4, 0.22); riempi(c, "#ffffff", 4); c.restore(); }
      for (let j = 0; j < 16; j++) { const t = ((g.t * 1.6 + j * 9) % 46) / 46; c.save(); c.globalAlpha *= p; c.translate(X - 330 + 660 * caso(j * 3) + 30 * Math.sin(t * 6 + j), N.terra - 640 + 620 * t); c.rotate(t * 5 + j); c.beginPath(); c.ellipse(0, 0, 17, 9, 0, 0, 7); riempi(c, j % 2 ? "#ff7a9a" : "#e8385a", 3); c.restore(); }
    }
    if (d >= -2 && d < 26) {
      const e = dolce(cl((d + 2) / 6)), f = cl((26 - d) / 12), BX = b.x, BY = N.terra - b.y - 240; c.save(); c.globalAlpha *= f;
      for (let j = 0; j < 12; j++) { const a = (j * PI) / 6 + 0.1, r0 = 135, r1 = 135 + 330 * e * (0.7 + 0.5 * caso(j)); c.beginPath(); c.moveTo(BX + r0 * Math.cos(a - 0.05), BY + r0 * Math.sin(a - 0.05)); c.lineTo(BX + r1 * Math.cos(a), BY + r1 * Math.sin(a)); c.lineTo(BX + r0 * Math.cos(a + 0.05), BY + r0 * Math.sin(a + 0.05)); c.closePath(); riempi(c, j % 2 ? "#ffd84a" : "#ffffff", 4); }
      c.translate(BX, BY); c.rotate(-0.2 * BSEGNO(g)); N.oggetto(c, "fero", 0, 118 * (1.7 - 0.7 * e)); c.restore();
    }
  }
  // Imperatore Falso: le maschere gli girano attorno prima dello scambio
  function sfoglia(c, q, g, T) {
    const X = g.x, Y = N.terra - g.y - q.alto * 0.5, p = cl(g.t / 8) * cl((60 - g.t) / 10), r = 250 * (1 - 0.55 * cl((g.t - 10) / 12));
    c.save(); c.globalAlpha *= p; c.save(); c.globalCompositeOperation = "lighter"; alone(c, X, Y, 420, "#a030ff", 0.6); c.restore();
    for (let j = 0; j < 8; j++) { const a = g.t * 0.24 + (j * PI) / 4; c.save(); c.translate(X + r * Math.cos(a), Y + r * 0.8 * Math.sin(a)); c.scale(Math.cos(a * 2) > 0 ? 1 : -1, 1); N.oggetto(c, "mascara", j, 52); c.restore(); }
    c.restore();
  }
  // Tomy Immusonà: el muso longo. Una nuvola imbronciata grande come una casa si ferma sopra l'altro, piove, e a ogni colpo un fulmine
  function muso(c, g, b, m, T) {
    const X = b.x, Y = N.terra - 490 - 400 * (1 - dolce(cl(g.t / 16))), u = cl(g.t / 12) * cl((86 - g.t) / 10); if (u <= 0) return;
    c.save(); c.globalAlpha *= u; const n = c.createLinearGradient(0, N.terra - 1100, 0, N.terra); n.addColorStop(0, "rgba(10,16,34,.86)"); n.addColorStop(1, "rgba(20,34,60,.32)"); c.fillStyle = n; c.fillRect(X - 1900, N.terra - 1300, 3800, 1700);
    c.lineCap = "round"; for (let j = 0; j < 46; j++) { const x = X + (caso(j * 3) - 0.5) * 560, t = ((g.t * 0.075 + caso(j * 7)) % 1), y = Y + 90 + (N.terra - Y - 90) * t; if (g.t < 12) break; c.strokeStyle = j % 3 ? "#7ad0ff" : "#d8f2ff"; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 46); c.stroke(); }
    c.beginPath(); c.ellipse(X, N.terra + 4, 330 * cl((g.t - 14) / 30), 24, 0, 0, 7); c.fillStyle = "rgba(90,190,255,.6)"; c.fill();
    m.attive.forEach((a, j) => { const d = g.t - a[0]; if (d < 0 || d > 9) return; const x0 = X + (caso(j * 5) - 0.5) * 220, P = [[x0, Y + 80]]; for (let i = 1; i < 7; i++) P.push([x0 + (X - x0) * (i / 6) + (i < 6 ? (caso(j * 9 + i) - 0.5) * 110 : 0), Y + 80 + ((N.terra - b.y - 150 - Y - 80) * i) / 6]); c.save(); c.globalAlpha *= 1 - d / 10; c.lineJoin = "round"; [[j === 4 ? 52 : 34, INK], [j === 4 ? 38 : 24, "#ffd23a"], [10, "#ffffff"]].forEach((e) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); }); c.restore(); });
    c.save(); c.translate(X + 10 * Math.sin(T * 0.08), Y); c.scale(1.45, 1); N.oggetto(c, "nuvoea", T, 132); c.restore(); c.restore();
    if (g.t >= 54 && g.t < 76) scopio(c, X, N.terra - b.y - 190, 340, cl((76 - g.t) / 12), g.t - 54, ["#2a86a8", "#ffd23a", "#ffffff"]);
  }
  // Gino Scartosso: lo scartosso gigante si rovescia sopra l'altro, anelli e gamberi, e alla fine una strizzata di limone
  function fritura(c, g, b, T) {
    const X = b.x, v = BSEGNO(g), e = dolce(cl(g.t / 15)), via = cl((84 - g.t) / 8), Y = N.terra - 560 - 480 * (1 - e), gi = v * (0.4 + 1.95 * dolce(cl((g.t - 8) / 12))); if (via <= 0) return;
    for (let j = 0; j < 34; j++) {
      const t0 = 14 + j * 1.2, u = (g.t - t0) / 13; if (u <= 0 || u > 1.5) continue; const w = cl(u), x = X - v * 40 + (caso(j * 3) - 0.5) * 420 * w, y = Y + 110 + (N.terra - 40 - 250 * caso(j * 5) - Y - 110) * w * w;
      c.save(); c.globalAlpha *= via * cl((1.5 - u) * 3); c.translate(x, y - (u > 1 ? 90 * Math.sin(PI * (u - 1)) : 0)); if (j % 4 === 1) { c.rotate(j + g.t * 0.2); N.oggetto(c, "gamberon", T + j, 46); } else N.oggetto(c, "caeamaro", T + j * 5, 34 + 16 * caso(j * 7)); c.restore();
    }
    c.save(); c.globalAlpha *= via; c.translate(X - v * 90, Y); c.rotate(gi); c.scale(0.85, 0.85);
    [[-70, -150], [0, -172], [70, -150], [-35, -128], [38, -126]].forEach((k, j) => { c.save(); c.translate(k[0], k[1]); if (j === 1) { c.rotate(-1); N.oggetto(c, "gamberon", T, 52); } else N.oggetto(c, "caeamaro", 0, 42); c.restore(); });
    c.beginPath(); c.moveTo(-128, -138); c.quadraticCurveTo(0, -70, 128, -150); c.lineTo(14, 210); c.lineTo(-6, 210); c.closePath(); riempi(c, "#f0b428", 9); c.beginPath(); c.moveTo(-104, -100); c.quadraticCurveTo(-30, -30, 118, -140); c.lineTo(6, 200); c.closePath(); c.fillStyle = "#ffd05a"; c.fill(); c.lineWidth = 5; c.strokeStyle = "rgba(140,80,0,.55)"; c.beginPath(); c.moveTo(-100, -92); c.quadraticCurveTo(10, 0, 12, 190); c.stroke(); c.restore();
    const l = cl((g.t - 44) / 6) * cl((78 - g.t) / 6);
    if (l > 0) { const s = 1 - 0.3 * cl((g.t - 52) / 5), y = N.terra - b.y - 520; c.save(); c.globalAlpha *= l; for (let j = 0; j < 16; j++) { const t = ((g.t * 0.09 + caso(j)) % 1); if (g.t < 52) break; c.save(); c.translate(X + v * 130 - v * 170 * t + (caso(j * 3) - 0.5) * 160, y + 60 + 380 * t); giro7(c, 0, 0, 10, 18); riempi(c, "#fff25a", 4); c.restore(); }
      c.translate(X + v * 130, y); c.rotate(v * 0.5); c.scale(1.1, s); giro7(c, 0, 0, 96); riempi(c, "#ffd81e", 8); giro7(c, 0, 0, 80); c.fillStyle = "#fffbd8"; c.fill(); for (let j = 0; j < 8; j++) { const a = (j * PI) / 4; c.beginPath(); c.moveTo(8 * Math.cos(a), 8 * Math.sin(a)); c.arc(0, 0, 70, a - 0.33, a + 0.33); c.closePath(); c.fillStyle = "#ffe84a"; c.fill(); } c.restore(); }
    if (g.t >= 54 && g.t < 78) scopio(c, X, N.terra - b.y - 200, 360, cl((78 - g.t) / 12), g.t - 54, ["#f0781a", "#ffd23a", "#fff8c8"]);
  }
  // Imperatore Pestifero: le pulci partono a salti, si attaccano addosso, e sotto bolle il miasma
  function peste(c, q, g, b, T) {
    const X = g.x, BX = b.x, BY = N.terra - b.y, u = cl(g.t / 12) * cl((86 - g.t) / 10), v = BSEGNO(g); if (u <= 0) return;
    c.save(); c.globalAlpha *= u; const n = c.createLinearGradient(0, N.terra - 900, 0, N.terra); n.addColorStop(0, "rgba(16,40,8,0)"); n.addColorStop(1, "rgba(40,120,10,.55)"); c.fillStyle = n; c.fillRect(BX - 1800, N.terra - 900, 3600, 1300);
    for (let j = 0; j < 22; j++) { const t = ((g.t * (0.9 + 0.7 * caso(j)) + j * 19) % 54) / 54, r = (14 + 30 * caso(j * 3)) * (0.5 + t); c.save(); c.globalAlpha *= Math.sin(PI * t) * 0.85; giro7(c, BX + (caso(j * 7) - 0.5) * 520, N.terra - 10 - 420 * t, r); riempi(c, j % 2 ? "#5ad82a" : "#a8f05a", 5); c.restore(); }
    for (let j = 0; j < 30; j++) {
      const t0 = 9 + j * 1.35, e = (g.t - t0) / 18; if (e <= 0) continue; const w = cl(e), tx = BX + (caso(j * 3) - 0.5) * 230, ty = BY - 60 - 370 * caso(j * 5), x0 = X + v * 60, y0 = N.terra - g.y - q.alto * 0.45, salti = 2, h = Math.abs(Math.sin(PI * w * salti)) * (230 + 160 * caso(j * 9)) * (1 - 0.4 * w), x = x0 + (tx - x0) * w, y = y0 + (ty - y0) * w - h;
      const via2 = g.t > 60 ? (g.t - 60) / 20 : 0; c.save(); c.translate(x + (tx - BX) * 5 * via2, y - 320 * via2 * (1 - via2) + (w >= 1 ? 5 * Math.sin(T * 0.9 + j) : 0)); c.scale(j % 3 ? v : -v, 1); c.rotate(w >= 1 ? j : 0.7 * Math.cos(PI * 2 * w)); N.oggetto(c, "pulze", T + j * 3, 24 + 22 * caso(j * 11)); c.restore();
    }
    c.restore(); if (g.t >= 56 && g.t < 80) scopio(c, BX, BY - 220, 360, cl((80 - g.t) / 12), g.t - 56, ["#8a1e42", "#6aff3a", "#eaffc8"]);
  }
  // Imperatore Can del Porselo: la catena si spezza e il mastino, grande il triplo, attraversa lo schermo avanti e indietro
  function sbrana(c, q, g, b, m, T) {
    const im = disegno(q.file + "-c"), K = q.F.c, v = BSEGNO(g), BX = b.x, z = 1.5, w = K.w * z, h = K.h * z; if (!im || !im.cv) return;
    const buio = cl((g.t - 4) / 8) * cl((84 - g.t) / 10); if (buio > 0) { c.save(); c.globalAlpha *= 0.42 * buio; c.fillStyle = "#2a0208"; c.fillRect(BX - 1900, N.terra - 1300, 3800, 1500); c.restore(); }
    for (let j = 0; j < 9; j++) { const e = (g.t - 9) / 22; if (e <= 0 || e >= 1) break; const a = j * 0.7; c.save(); c.globalAlpha *= 1 - e; c.translate(g.x + v * (150 + 260 * e * Math.cos(a)), N.terra - g.y - 260 - 200 * Math.sin(a) * e + 300 * e * e); c.rotate(a + e * 6); c.beginPath(); c.ellipse(0, 0, 22, 13, 0, 0, 7); c.lineWidth = 15; c.strokeStyle = INK; c.stroke(); c.lineWidth = 8; c.strokeStyle = "#ffc21e"; c.stroke(); c.restore(); }
    [[13, 1], [28, -1], [43, 1]].forEach((p, j) => {
      const e = (g.t - p[0]) / (j === 2 ? 26 : 17), d = v * p[1]; if (e <= 0 || e >= 1) return; const da = j ? BX - d * 1250 : g.x, x = da + (BX + d * 1300 - da) * e, y = N.terra + 6 - 70 * Math.abs(Math.sin(e * 9));
      for (let i = 3; i >= 0; i--) { c.save(); c.globalAlpha *= i ? 0.26 - 0.06 * i : 1; c.translate(x - d * i * 90, y); c.scale(d, 1); c.rotate(0.07 * Math.sin(e * 18)); c.drawImage(im.cv, -w * 0.55, -h, w, h); c.restore(); }
    });
    m.attive.forEach((a, j) => { const d = g.t - a[0]; if (d < 0 || d > 11) return; fendenti(c, q, [BX, N.terra - b.y - 230], j % 2 ? -v : v, 1 - d / 12, j % 2 ? -1 : 1, 230, j % 2 ? "#ffc21e" : "#e8202a"); });
    if (g.t >= 54 && g.t < 78) scopio(c, BX, N.terra - b.y - 210, 400, cl((78 - g.t) / 12), g.t - 54, ["#c81e2a", "#ffc21e", "#fff4c8"]);
  }
  // Imperatore Bel: la luce scende sullo specchio, e rimbalza da uno specchio all'altro finche' non finisce tutta addosso all'avversario
  function speci(c, q, g, b, m, T) {
    const v = BSEGNO(g), X = b.x, Y = N.terra - b.y - 230, S = [g.x + v * 0.34 * q.alto, N.terra - g.y - 0.66 * q.alto], u = cl((g.t - 3) / 9) * cl((82 - g.t) / 8); if (u <= 0) return;
    const P = [[S[0] - v * 260, N.terra - 1250], S], n = 5; for (let j = 0; j < n; j++) { const a = -PI / 2 + (((j * 2) % 5) * 2 * PI) / 5 + 0.3; P.push([X + 400 * Math.cos(a), Y + 250 * Math.sin(a) - 40]); } P.push([X, Y]);
    c.save(); c.globalAlpha *= u; c.save(); c.globalAlpha *= 0.4; c.fillStyle = "#1a0a2e"; c.fillRect(X - 1900, N.terra - 1300, 3800, 1500); c.restore();
    const quanto = cl((g.t - 9) / 45) * (P.length - 1); c.save(); c.lineCap = "round"; c.lineJoin = "round"; const L = []; P.forEach((p, i) => { if (i <= quanto) L.push(p); else if (i - 1 < quanto) { const f = quanto - i + 1, o = P[i - 1]; L.push([o[0] + (p[0] - o[0]) * f, o[1] + (p[1] - o[1]) * f]); } });
    [[46, "rgba(255,150,30,.35)"], [26, "#ffb81e"], [12, "#ffffff"]].forEach((e) => { c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineWidth = e[0] * (1 + 0.12 * Math.sin(T * 0.9)); c.strokeStyle = e[1]; c.stroke(); }); c.restore();
    for (let j = 0; j < n; j++) { const p = P[j + 2], e = dolce(cl((g.t - 6 - j * 2) / 9)); if (e <= 0) continue; c.save(); c.translate(p[0], p[1]); c.rotate(0.12 * Math.sin(T * 0.1 + j)); c.scale(e, e); N.oggetto(c, "specio", T + j * 13, 74); c.restore(); }
    L.slice(1).forEach((p, i) => { c.save(); c.translate(p[0], p[1]); N.oggetto(c, "sbrilo", T + i * 7, 26 + 8 * Math.sin(T * 0.6 + i)); c.restore(); });
    c.restore(); m.attive.forEach((a, j) => { const d = g.t - a[0]; if (j < 4 && d >= 0 && d < 9) scopio(c, X, Y, 170, 1 - d / 9, d, ["#ff8a1a", "#ffd84a", "#ffffff"]); });
    if (g.t >= 54 && g.t < 80) scopio(c, X, Y, 440, cl((80 - g.t) / 12), g.t - 54, ["#ff8a1a", "#ffe04a", "#ffffff"]);
  }
  // El Bocia: el ponteggio. Tubi, tavole e quarei vengono giu' a pezzi, e alla fine il secchio di malta
  function ponteggio(c, g, b, T) {
    const X = b.x, TT = N.terra, u = cl(g.t / 10) * cl((86 - g.t) / 9); if (u <= 0) return; const tubo = (x0, y0, x1, y1, col, s) => { [[s + 9, INK], [s, col], [s * 0.3, "rgba(255,255,255,.5)"]].forEach((e) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); }); };
    c.save(); c.globalAlpha *= u; c.save(); c.globalAlpha *= 0.4; c.fillStyle = "#1c1a16"; c.fillRect(X - 1900, TT - 1300, 3800, 1700); c.restore(); c.lineCap = "round";
    const su = dolce(cl(g.t / 13)), cade = g.t > 18 ? (g.t - 18) : 0;
    for (let j = 0; j < 14; j++) {                          // i pezzi: prima montati dietro, poi ognuno cade per conto suo
      const p = j < 4 ? [[-260, 0], [-90, 0], [90, 0], [260, 0]][j] : j < 8 ? [0, 0] : [0, 0], t = Math.max(0, cade - j * 2.1), giu = 1.15 * t * t, gi = (caso(j * 7) - 0.5) * 0.07 * t, lun = j < 4 ? 560 : 600; let x, y, a;
      if (j < 4) { x = X + p[0]; y = TT - 280 * su; a = PI / 2; } else { x = X; y = TT - su * [130, 290, 450, 560, 200, 370, 510, 90, 330, 480][j - 4]; a = j > 7 && j < 11 ? (j % 2 ? 0.6 : -0.6) : 0; }
      y += giu; x += (caso(j * 3) - 0.5) * 9 * t; if (y > TT + 60) { y = TT - 12; if (t > 34) continue; }
      c.save(); c.translate(x, y); c.rotate(a + gi); if (j > 3 && j < 8) { c.beginPath(); c.rect(-lun / 2, -13, lun, 26); riempi(c, j % 2 ? "#d8a04a" : "#c0883a", 7); } else tubo(-lun / 2, 0, lun / 2, 0, j % 3 ? "#e8b01e" : "#a8b0ba", 13); c.restore();
    }
    for (let j = 0; j < 26; j++) { const e = (g.t - 17 - j * 1.35) / 11; if (e <= 0 || e >= 1.7) continue; const w = Math.min(1, e), y0 = TT - 820, y1 = TT - 30 - 330 * caso(j * 5) * (j % 2), x = X + (caso(j * 3) - 0.5) * 460; c.save(); c.globalAlpha *= cl((1.7 - e) * 3); c.translate(x + (e > 1 ? (caso(j) - 0.5) * 260 * (e - 1) : 0), y0 + (y1 - y0) * w * w - (e > 1 ? 70 * Math.sin(PI * (e - 1) / 0.7) : 0)); N.oggetto(c, j % 5 ? "quarel" : "malta", T + j * 7, 30 + 14 * caso(j * 11)); c.restore(); }
    const s = (g.t - 45) / 9; if (s > 0 && g.t < 80) { const y = TT - b.y - 520 - 420 * (1 - cl(s)), cola = cl((g.t - 54) / 8); c.save(); c.translate(X, y); if (cola > 0) { c.beginPath(); c.moveTo(-86, 60); for (let j = 0; j <= 8; j++) c.quadraticCurveTo(-92 + j * 22, 90 + 250 * cola * (0.5 + 0.5 * caso(j * 3)), -76 + j * 21, 70); c.lineTo(90, 40); c.closePath(); riempi(c, "#9a968e", 7); } c.beginPath(); c.moveTo(-78, -78); c.lineTo(78, -78); c.lineTo(104, 72); c.lineTo(-104, 72); c.closePath(); riempi(c, "#3a3e46", 8); c.fillStyle = "#5e6470"; c.fillRect(-60, -66, 26, 126); c.beginPath(); c.moveTo(-108, 72); c.lineTo(108, 72); c.lineWidth = 16; c.strokeStyle = INK; c.stroke(); c.lineWidth = 8; c.strokeStyle = "#8a92a0"; c.stroke(); c.restore(); }
    c.restore(); if (g.t >= 54 && g.t < 78) scopio(c, X, TT - b.y - 190, 370, cl((78 - g.t) / 12), g.t - 54, ["#d8562a", "#ffc81e", "#fff8d8"]);
  }
  // Toni Polpeta: giro de ombre. Una damigiana si versa dall'alto, piovono bicchieri e cicheti, e il vino sale fino alle ginocchia
  function ombre(c, g, b, T) {
    const X = b.x, TT = N.terra, v = BSEGNO(g), u = cl(g.t / 10) * cl((86 - g.t) / 9); if (u <= 0) return; const su = dolce(cl((g.t - 16) / 34)), Y = TT - 560 - 480 * (1 - dolce(cl(g.t / 14))), versa = cl((g.t - 15) / 6) * cl((74 - g.t) / 6);
    c.save(); c.globalAlpha *= u; c.save(); c.globalAlpha *= 0.4; c.fillStyle = "#2a0410"; c.fillRect(X - 1900, TT - 1300, 3800, 1700); c.restore();
    if (versa > 0) { c.beginPath(); c.moveTo(X - 34 - v * 20, Y + 60); for (let y = Y + 60; y <= TT; y += 40) c.lineTo(X - 40 + 9 * Math.sin(y * 0.03 - T * 0.7), y); for (let y = TT; y >= Y + 60; y -= 40) c.lineTo(X + 40 + 9 * Math.sin(y * 0.03 - T * 0.7 + 1), y); c.closePath(); c.save(); c.globalAlpha *= versa; riempi(c, "#a8142e", 8); c.fillStyle = "#e0546a"; c.fillRect(X - 14, Y + 90, 12, TT - Y - 90); c.restore(); }
    for (let j = 0; j < 24; j++) { const e = (g.t - 14 - j * 1.6) / 13; if (e <= 0 || e >= 1.6) continue; const w = Math.min(1, e), x = X + (caso(j * 3) - 0.5) * 540, y0 = TT - 840, y1 = TT - 60 - 300 * caso(j * 5); c.save(); c.globalAlpha *= cl((1.6 - e) * 3); c.translate(x, y0 + (y1 - y0) * w * w - (e > 1 ? 60 * Math.sin(PI * (e - 1) / 0.6) : 0)); c.rotate(0.5 * Math.sin(j + e * 4)); N.oggetto(c, j % 3 ? "ombra" : "cicheto", T + j * 5, 32 + 14 * caso(j * 11)); c.restore(); }
    c.save(); c.translate(X - v * 130, Y - 30); c.scale(v, 1); c.rotate(2.05); c.beginPath(); c.moveTo(-24, -190); c.lineTo(24, -190); c.lineTo(26, -120); c.bezierCurveTo(150, -80, 140, 130, 0, 134); c.bezierCurveTo(-140, 130, -150, -80, -26, -120); c.closePath(); riempi(c, "#2e7a4a", 9); c.save(); c.clip(); c.fillStyle = "#7a1024"; c.fillRect(-160, -40 + 90 * su, 320, 260); c.restore(); c.beginPath(); c.moveTo(-122, 20); c.bezierCurveTo(-120, 160, 120, 160, 122, 20); c.closePath(); riempi(c, "#d8a860", 8); c.lineWidth = 5; c.strokeStyle = "#8a5a20"; for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(-116 + j * 8, 40 + j * 24); c.lineTo(116 - j * 8, 40 + j * 24); c.stroke(); } c.beginPath(); c.moveTo(-70, -60); c.quadraticCurveTo(-104, -10, -98, 14); c.lineWidth = 12; c.strokeStyle = "rgba(255,255,255,.5)"; c.stroke(); c.restore();
    if (su > 0) { const y = TT - 118 * su, L = 760 * su + 60; c.save(); c.globalAlpha *= 0.86; c.beginPath(); c.moveTo(X - L, TT + 26); for (let j = 0; j <= 24; j++) { const x = X - L + (2 * L * j) / 24; c.lineTo(x, y + (TT + 20 - y) * Math.pow(Math.abs(j / 12 - 1), 3) + 13 * Math.sin(j * 1.3 + T * 0.35)); } c.lineTo(X + L, TT + 26); c.closePath(); c.lineJoin = "round"; riempi(c, "#a8142e", 8); c.restore(); for (let j = 0; j < 14; j++) { const t = (g.t * 0.05 + caso(j)) % 1; c.save(); c.globalAlpha *= Math.sin(PI * t) * su; giro7(c, X + (caso(j * 3) - 0.5) * L * 1.3, TT - 20 - 130 * t, 8 + 10 * caso(j * 5)); riempi(c, "#e0546a", 3); c.restore(); } }
    c.restore(); if (g.t >= 54 && g.t < 78) scopio(c, X, TT - b.y - 200, 370, cl((78 - g.t) / 12), g.t - 54, ["#a8142e", "#ff6a7a", "#fff0e0"]);
  }
  // Imperatore Impantanà: il paltàn sale attorno all'altro, bolle, e da sotto spuntano le corna d'oro che lo buttano in aria
  function paltan(c, g, b, T) {
    const X = b.x, TT = N.terra, u = cl(g.t / 10) * cl((88 - g.t) / 9); if (u <= 0) return; const su = dolce(cl((g.t - 5) / 30)), giu = cl((88 - g.t) / 14), alto = (70 + 150 * su) * giu;
    c.save(); c.globalAlpha *= u; c.save(); c.globalAlpha *= 0.42; c.fillStyle = "#180c04"; c.fillRect(X - 1900, TT - 1300, 3800, 1700); c.restore(); c.lineJoin = c.lineCap = "round";
    for (let j = 0; j < 22; j++) { const e = ((g.t * (0.035 + 0.02 * caso(j)) + caso(j * 3)) % 1), x = X + (caso(j * 7) - 0.5) * 900; c.save(); c.globalAlpha *= cl(e * 5) * cl((1 - e) * 5) * 0.95; c.translate(x, TT - 900 + 880 * e * e); c.beginPath(); c.moveTo(0, -46 - 20 * e); c.quadraticCurveTo(15, 4, 0, 14); c.quadraticCurveTo(-15, 4, 0, -46 - 20 * e); riempi(c, "#7a4220", 5); c.restore(); }
    const h = dolce(cl((g.t - 40) / 14)) * cl((86 - g.t) / 8);                  // le corna: vengono su prima piano, poi di colpo
    if (h > 0) { c.save(); c.translate(X, TT - 10 - 330 * h); c.save(); c.globalCompositeOperation = "lighter"; alone(c, 0, 60, 380, "#ff8a1a", 0.5 * h); c.restore();
      c.beginPath(); c.ellipse(0, 190, 210, 190, 0, PI, 2 * PI); c.lineTo(230, 345); c.lineTo(-230, 345); c.closePath(); riempi(c, "#4a2814", 10);
      [-1, 1].forEach((k) => { c.save(); c.scale(k, 1); c.beginPath(); c.moveTo(90, 60); c.bezierCurveTo(260, 80, 430, 10, 400, -150); c.bezierCurveTo(385, -215, 320, -235, 268, -210); c.bezierCurveTo(330, -185, 345, -120, 300, -70); c.bezierCurveTo(250, -20, 160, -20, 60, -14); c.closePath(); riempi(c, "#e8a01e", 10); c.lineWidth = 9; c.strokeStyle = "#8a5210"; [[150, 40, 146, -8], [225, 38, 214, -26], [300, 8, 272, -46], [356, -48, 306, -84], [382, -120, 322, -128]].forEach((q) => { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); }); c.beginPath(); c.moveTo(110, 66); c.quadraticCurveTo(118, 130, 128, 150); c.quadraticCurveTo(140, 126, 146, 66); c.moveTo(230, 52); c.quadraticCurveTo(236, 100, 244, 112); c.quadraticCurveTo(252, 96, 256, 40); riempi(c, "#7a4220", 5); c.beginPath(); c.moveTo(44, 104); c.lineTo(122, 78); c.quadraticCurveTo(116, 136, 60, 128); c.closePath(); riempi(c, "#ffb81e", 7); giro7(c, 86, 108, 11, 16); c.fillStyle = "#fff6c0"; c.fill(); c.restore(); });
      c.beginPath(); c.moveTo(-60, -14); [-44, -22, 0, 22, 44].forEach((x, j) => { c.lineTo(x - 9, -30); c.lineTo(x, -80 - (j === 2 ? 34 : j % 2 ? 16 : 0)); c.lineTo(x + 9, -30); }); c.lineTo(60, -14); c.closePath(); riempi(c, "#ffc83a", 7); giro7(c, 0, -14, 17); riempi(c, "#ff6a1a", 6); c.restore(); }
    if (alto > 4) { const L = 300 + 520 * su, y = TT - alto; c.beginPath(); c.moveTo(X - L, TT + 40); for (let j = 0; j <= 26; j++) { const x = X - L + (2 * L * j) / 26, q = 1 - Math.pow(Math.abs(j / 13 - 1), 2.6); c.lineTo(x, TT + 34 - (TT + 34 - y) * q + 9 * Math.sin(j * 1.7 + T * 0.18)); } c.lineTo(X + L, TT + 40); c.closePath(); riempi(c, "#6a3a1c", 9);
      c.save(); c.clip(); c.strokeStyle = "#a0653a"; c.lineWidth = 12; [0.3, 0.62].forEach((k) => { c.beginPath(); for (let j = 0; j <= 20; j++) { const x = X - L * 0.8 + (1.6 * L * j) / 20; c.lineTo(x, y + alto * k + 12 * Math.sin(j * 1.2 + T * 0.12 + k * 9)); } c.stroke(); }); c.restore();
      for (let j = 0; j < 12; j++) { const t = ((g.t * 0.045 + caso(j * 5)) % 1), r = (16 + 26 * caso(j * 3)) * Math.min(1, t * 1.6), x = X + (caso(j * 9) - 0.5) * L * 1.3; c.save(); c.globalAlpha *= cl((1 - t) * 6); giro7(c, x, y + 26 + 30 * caso(j), r, r * 0.86); riempi(c, "#8a4f2a", 6); giro7(c, x - r * 0.3, y + 20 + 30 * caso(j), r * 0.24); c.fillStyle = "#d8a884"; c.fill(); c.restore(); } }
    c.restore(); if (g.t >= 54 && g.t < 80) scopio(c, X, TT - b.y - 220, 400, cl((80 - g.t) / 12), g.t - 54, ["#6a3a1c", "#ffae2a", "#fff4d0"]);
  }
  // Ciccio Spusseta, poso nero: il tombino salta, e da sotto viene su tutto, con la carta che svolazza
  function poso(c, g, b, T) {
    const X = b.x, TT = N.terra, u = cl(g.t / 10) * cl((88 - g.t) / 9); if (u <= 0) return; const su = dolce(cl((g.t - 16) / 9)) * cl((80 - g.t) / 10), H = 560 * su, tr = g.t < 17 ? 5 * Math.sin(g.t * 2.2) * cl(g.t / 12) : 0;
    c.save(); c.globalAlpha *= u; c.save(); c.globalAlpha *= 0.4; c.fillStyle = "#14160a"; c.fillRect(X - 1900, TT - 1300, 3800, 1700); c.restore(); c.lineJoin = c.lineCap = "round";
    giro7(c, X, TT + 8, 190, 40); riempi(c, "#6a6e74", 9); giro7(c, X, TT + 8, 160, 30); c.fillStyle = "#160c06"; c.fill();
    if (H > 6) {
      const yy = TT - H, orlo = (k, y) => X + k * (118 + 60 * Math.pow((TT - y) / 560, 2) + 12 * Math.sin(y * 0.022 + T * 0.55 + k)); c.beginPath(); c.moveTo(orlo(-1, TT), TT + 8); for (let y = TT; y > yy; y -= 32) c.lineTo(orlo(-1, y), y);
      const P = [-1, -0.5, 0, 0.5, 1].map((q, j) => [X + q * 178, yy - 34 - 24 * Math.sin(T * 0.5 + j * 2)]); P.forEach((p, j) => { if (j) { const o = P[j - 1]; c.quadraticCurveTo((o[0] + p[0]) / 2, Math.min(o[1], p[1]) - 78, p[0], p[1]); } else c.lineTo(p[0], p[1]); }); for (let y = yy; y <= TT; y += 32) c.lineTo(orlo(1, y), y); c.lineTo(orlo(1, TT), TT + 8); c.closePath(); riempi(c, "#6e431c", 10);
      c.save(); c.clip(); [[-0.55, "#8f5c2c", 26], [0.1, "#a87038", 18], [0.55, "#55310f", 24]].forEach((q, j) => { c.beginPath(); for (let y = TT; y > yy; y -= 36) c.lineTo(X + q[0] * 130 + 15 * Math.sin(y * 0.025 + T * 0.6 + j * 2), y); c.lineWidth = q[2]; c.strokeStyle = q[1]; c.stroke(); }); c.restore();
      [-1, 1].forEach((k) => { const via = () => { c.beginPath(); for (let j = 0; j <= 16; j++) { const w = j / 16; c.lineTo(X + k * (90 + 430 * w), yy + 60 - 210 * Math.sin(PI * w * 0.8) + 34 * Math.sin(w * 9 - T * 0.3)); } }; [[42, INK], [30, "#f4efe4"]].forEach((e) => { via(); c.lineWidth = e[0]; c.strokeStyle = e[1]; c.stroke(); }); });
      for (let j = 0; j < 22; j++) { const t = ((g.t * 0.042 + caso(j)) % 1), k = caso(j * 3) - 0.5, x = X + k * 1000 * t, y = yy - 40 - 230 * Math.sin(PI * Math.min(1, t * 1.25)) * (0.5 + 0.5 * caso(j * 5)) + (TT - yy) * t * t; c.save(); c.globalAlpha *= cl((1 - t) * 6) * cl(t * 8); c.translate(x, y); if (j % 4 === 2) { c.rotate(j + g.t * 0.12); N.oggetto(c, "rotolo", T + j, 34); } else if (j % 3) { c.rotate(1.1 * Math.sin(j + g.t * 0.2)); N.oggetto(c, "cacca", T + j, 30 + 16 * caso(j * 7)); } else { giro7(c, 0, 0, 15 + 12 * caso(j * 9)); riempi(c, "#8f5c2c", 5); } c.restore(); }
    }
    const v = Math.max(0, g.t - 16), ty = v ? TT - 6 - 46 * v + 0.62 * v * v : TT + 2 + tr; if (ty <= TT + 4) { c.save(); c.translate(X + 5 * v, ty); c.rotate(0.17 * v); giro7(c, 0, 0, 166, 32 + 60 * Math.abs(Math.sin(0.17 * v))); riempi(c, "#8a8f97", 9); giro7(c, 0, 0, 128, 20 + 46 * Math.abs(Math.sin(0.17 * v))); c.lineWidth = 7; c.strokeStyle = "#5a5f67"; c.stroke(); c.restore(); }
    c.restore(); if (g.t >= 54 && g.t < 78) scopio(c, X, TT - b.y - 220, 370, cl((78 - g.t) / 12), g.t - 54, ["#6e431c", "#ffc81e", "#f6ffc8"]);
  }
  const BSEGNO = (g) => (g.verso > 0 ? 1 : -1);
  function fendenti(c, q, P, v, p, su, r, col) {             // tre artigli, o le due lame d'ossidiana di Imperatore Mantide
    c.save(); c.translate(P[0], P[1]); c.scale(v, su); c.rotate(0.75); c.globalAlpha *= p;
    (q.cosa === "lama" ? [-0.55, 0.55] : [-1, 0, 1]).forEach((j) => { const g = q.cosa === "lama" ? 1.35 : 1; [[26 * g, INK], [17 * g, col], [7 * g, "#ffffff"]].forEach((e) => { const h = r * (1 - 0.16 * Math.abs(j)); c.beginPath(); c.moveTo(-h, j * 46); c.quadraticCurveTo(0, j * 46 - e[0] * 1.5, h, j * 46); c.quadraticCurveTo(0, j * 46 + e[0] * 0.5, -h, j * 46); c.fillStyle = e[1]; c.fill(); }); });
    c.restore();
  }
  function torna(c, q, g, x, y) { c.save(); c.translate(x, y - q.alto - 26 - (26 - g.riflesso)); c.globalAlpha *= cl(g.riflesso / 8); c.scale(1.15, 1.15); N.oggetto(c, q.cosa === "lama" ? "amen" : contra(g) === 2 ? "sveja" : "indrio", 0, 50); c.restore(); }
  // quello che si vede delle speciali di contatto: catene e lingue tese, onde di voce, spazzate, colpi pesanti
  function speciale(c, s, q, g, k, tipo, m, p, prima, quale, x, y, v, M, A, C, T) {
    const n = q.ogg[k - 2] || q.cosa;
    c.save();
    if (tipo === "TF" && p > 0.1) {                         // tre stoccate dritte, una per altezza
      const Y = M[1] + [-70, 10, -30][quale], l = 330 * esce(p); c.save(); c.globalAlpha *= p; [[30, INK], [20, q.col], [8, "#ffffff"]].forEach((e) => { c.beginPath(); c.moveTo(M[0] - v * 60, Y - e[0] / 2); c.quadraticCurveTo(M[0] + v * l * 0.5, Y - e[0] * 0.7, M[0] + v * l, Y); c.quadraticCurveTo(M[0] + v * l * 0.5, Y + e[0] * 0.7, M[0] - v * 60, Y + e[0] / 2); c.closePath(); c.fillStyle = e[1]; c.fill(); }); c.restore();
    }
    if ((tipo === "LA" || tipo === "SL") && p > 0.12) saetta(c, [A[0] - v * 10, A[1]], v, m.r - 100, p, 7 + quale * 5, tipo === "SL" ? 1.45 : 1);
    if (tipo === "MT" && p > 0.45) sferzata(c, A, v, p, 150, q.col2);
    if ((tipo === "NI" || tipo === "SN") && p > 0.08) incio(c, speciale.muso, v, (m.r - 120) * esce(p), p, T, tipo === "SN" ? 1.5 : 1);
    if (tipo === "SJ" && p > 0.2) {                         // pugni di giada a raffica, l'ultimo per terra
      const giu = quale === 5, Y = giu ? N.terra - 40 : M[1] + [-110, 60, -40, 120, 0][quale] , Xp = M[0] + v * (giu ? 30 : 120 * p);
      if (!giu) { c.save(); c.globalAlpha *= 0.7 * p; c.lineCap = "round"; [0, 1, 2].forEach((j) => { c.beginPath(); c.ellipse(Xp - v * (30 + 46 * j), Y, 16 + 6 * j, 54 + 16 * j, 0, 0, 7); c.lineWidth = 9 - 2 * j; c.strokeStyle = j % 2 ? "#ffffff" : "#7affc0"; c.stroke(); }); c.restore(); }
      c.save(); c.globalAlpha *= p; c.translate(Xp, Y); c.scale(v, 1); if (giu) c.rotate(1.2); N.oggetto(c, "giada", 0, giu ? 120 : 74); c.restore();
      if (giu) { c.save(); c.globalAlpha *= p; for (let j = 0; j < 9; j++) { const a = -PI * (0.08 + 0.105 * j), l = 120 + 160 * caso(j) * p; linea(c, [[Xp + 60 * Math.cos(a), N.terra - 6 + 40 * Math.sin(a)], [Xp + l * 1.6 * Math.cos(a), N.terra + l * Math.sin(a)]], j % 2 ? "#ffe28a" : "#7affc0", 9); } c.restore(); }
    }
    if (q.cosa === "pugnon" && quale % 2 && p > 0.2 && tipo === "MT") { c.save(); c.globalAlpha *= p; c.translate(M[0] - v * 30, M[1] + 120); c.scale(v, 1); N.oggetto(c, "pugnon", 0, 62); c.restore(); }      // l'altro paio di braccia
    if (tipo === "SE" && p > 0.08) scopio(c, x, y - q.alto * 0.42, m.r * 0.85, p, g.t - m.attive[0][0] + 6);
    if (tipo === "FM" && p > 0.45) sferzata(c, M, v, p, 170, "#c060ff");
    if (tipo === "ML" && p > 0.3) fendenti(c, q, [M[0] + v * 60, M[1] - 20], v, p, quale % 2 ? -1 : 1, 210, quale % 2 ? "#ffc21e" : "#d8dce8");
    if (tipo === "SB" && p > 0.05) { bastardata(c, M, v, m.r - 60, p, T, q.alto, speciale.coda); }
    if (tipo === "DB" || tipo === "DA" || tipo === "SD") {
      if (p > 0.45) { if (tipo !== "DB") sferzata(c, M, v, p, 130, "#4aa0ff"); if (tipo !== "DA") sferzata(c, tipo === "DB" ? M : speciale.mano2, v, p, 120, "#ff4a3a"); }
    }
    if (!p && prima > 0.1) { c.globalCompositeOperation = "lighter"; alone(c, M[0], M[1], 60 + 90 * prima, q.col, 0.7 * prima); alone(c, M[0], M[1], 40 * prima + 10, "#ffffff", 0.7 * prima); c.globalCompositeOperation = "source-over"; }
    if (p > 0.05 && (tipo === "L" || tipo === "P" || tipo === "O")) {
      const da = n === "lingua" || tipo === "O" ? speciale.muso : M, lungo = m.r * esce(p), X = x + v * lungo, Y = da[1] + 26 * (1 - p), rosa = n === "lingua" || tipo === "O";
      if (v * (X - da[0]) > 20) {
        if (rosa) linea(c, [da, [(da[0] + X) / 2, Y - 30 * Math.sin(T * 0.6)], [X, Y]], tipo === "O" ? "#e0a0b8" : "#ff7aa8", 24);
        else if (/caten|gancio|palla|fango/.test(n)) { linea(c, [da, [X, Y]], n === "fango" ? "#8a5228" : "#b8c0cc", n === "fango" ? 30 : 9); if (n !== "fango") { c.setLineDash([16, 15]); c.lineWidth = 17; c.strokeStyle = "#6a7280"; c.beginPath(); c.moveTo(da[0], da[1]); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); } }
        else { const w = 44 * p; c.globalAlpha *= 0.85 * p; [[1, q.col], [0.5, "#ffffff"]].forEach((e) => { c.fillStyle = e[1]; c.beginPath(); c.moveTo(da[0], da[1] - 6); c.quadraticCurveTo((da[0] + X) / 2, Y - w * e[0] * 1.6, X, Y); c.quadraticCurveTo((da[0] + X) / 2, Y + w * e[0], da[0], da[1] + 6); c.fill(); }); }
        c.save(); c.translate(X, Y); c.scale(v, 1); if (q.ogg[k - 2]) N.oggetto(c, n, T, rosa ? 34 : 42); c.restore();
      }
    }
    if ((tipo === "F" || tipo === "U" || tipo === "SI") && g.t < m.attive[0][1]) vortice(c, speciale.muso, v, tipo === "U" ? 260 : 620, cl(g.t / 10) * cl((m.attive[0][1] - g.t) / 6), T);
    if (tipo === "X" && n === "beo") {                       // Imperatore Bel: lo specio de parada si apre davanti, grande come lui
      const u = dolce(cl(g.t / 5)) * cl((m.fine - 4 - g.t) / 7), z = q.alto / 500; if (u > 0) { c.save(); c.translate(x + v * 205 * z, y - q.alto * 0.52); c.scale(u, u * (1 + 0.02 * Math.sin(T * 0.4))); c.save(); c.globalCompositeOperation = "lighter"; alone(c, 0, 0, 330 * z, "#ffd860", 0.6); c.restore(); N.oggetto(c, "specio", T * 3, 168 * z); c.translate(70 * z, -80 * z); N.oggetto(c, "sbrilo", T, 40 + 14 * Math.sin(T * 0.5)); c.restore(); }
    }
    if (tipo === "X" && n !== "beo" && g.t < m.attive[0][0]) {              // la mano all'orecchio: un muro di voce davanti
      const e = cl(g.t / 4); c.save(); c.translate(x + v * 120, y - q.alto * 0.5); c.scale(v, 1); c.lineCap = "round";
      for (let j = 0; j < 3; j++) { c.globalAlpha = e * (0.85 - 0.22 * j); c.beginPath(); c.ellipse(0, 0, 60 + j * 26 + 5 * Math.sin(T * 0.6 + j), q.alto * (0.44 + 0.03 * j), 0, -1.25, 1.25); c.lineWidth = 15 - 4 * j; c.strokeStyle = INK; c.stroke(); c.lineWidth = 9 - 3 * j; c.strokeStyle = j % 2 ? "#ffffff" : "#ffd23a"; c.stroke(); }
      c.restore();
    }
    if (g.riflesso) torna(c, q, g, x, y);
    if (p > 0.3 && tipo === "TS" && q.tipi.indexOf("XN") < 0) { c.save(); c.translate(M[0], M[1]); stella(c, 96 * p, 9, 0.5); riempi(c, q.col, 5); stella(c, 52 * p, 9, 0.5); riempi(c, "#ffffff", 0); c.restore(); }
    if (p > 0.05 && (tipo === "XN" || (tipo === "TS" && q.tipi.indexOf("XN") >= 0) || tipo === "SM")) {      // unghiate (o fendenti) parallele
      const su = quale % 2 ? -1 : 1;
      fendenti(c, q, [M[0] + v * 10, M[1] + (tipo === "SM" ? 40 * su : 20)], v, p, su, tipo === "SM" ? 230 : 210, q.cosa === "lama" ? (su > 0 ? "#e01a3c" : "#ffc21e") : q.col);
    }
    if (p > 0.05 && (tipo === "S" || tipo === "X" || tipo === "SZ")) {                         // onde a ventaglio davanti, con dentro l'oggetto
      const e = Math.max(0, g.t - m.attive[0][0] + 5);
      for (let j = 0; j < 4; j++) { const u = cl((e - j * 3) / 15); if (u <= 0 || u >= 1) continue; c.save(); c.globalAlpha *= (1 - u) * 0.9; c.translate(C[0], C[1]); c.scale(v, 1); c.beginPath(); c.arc(0, 0, 70 + m.r * u, -0.5, 0.5); c.lineWidth = 22 * (1 - u) + 5; c.strokeStyle = j % 2 ? "#ffffff" : q.col; c.stroke(); c.restore(); }
      for (let j = 0; j < 3; j++) { const u = cl((e - j * 4) / 16); if (u <= 0 || u >= 1) continue; c.save(); c.globalAlpha *= Math.sin(PI * u); c.translate(C[0] + v * (90 + (m.r - 60) * u), C[1] + (j - 1) * 84 * u); if (!/glu|raglio|cip|qua|dighel|atenti|amen|cra|bau|ruar|uffa|beo/.test(n)) c.scale(v, 1); N.oggetto(c, n, T + j * 9, 34 + 26 * u); c.restore(); }
    }
    if (p > 0.1 && (tipo === "V" || tipo === "SF")) {
      c.translate(x + v * 90, y - q.alto * (0.62 - 0.12 * (quale % 3))); c.scale(v, 0.62); c.rotate((quale % 2 ? -1 : 1) * 0.5); c.globalAlpha *= p; c.lineCap = "round";
      const a = -1.7 + 3 * p; [[1, 34, q.col], [0.93, 16, q.col2], [0.88, 6, "#ffffff"]].forEach((e) => { c.beginPath(); c.arc(0, 0, m.r * 0.82 * e[0], a - 1.5, a); c.lineWidth = e[1]; c.strokeStyle = e[2]; c.stroke(); });
      if (q.ogg[k - 2]) { c.translate(m.r * 0.86 * Math.cos(a), m.r * 0.86 * Math.sin(a)); c.scale(1, 1.6); N.oggetto(c, n, T, 52); }
    }
    if (p > 0.1 && (tipo === "C" || tipo === "SC")) {
      c.globalAlpha *= 0.8 * p; c.fillStyle = q.col2;
      for (let j = 0; j < 12; j++) { const l = 120 + 240 * caso(j + (T >> 1)); c.fillRect(x - v * (90 + 200 * caso(j * 3)) - (v > 0 ? l : 0), y - q.alto * (0.08 + 0.9 * caso(j * 7)), l, 5); }
      c.globalCompositeOperation = "lighter"; alone(c, C[0] + v * 40, C[1] + 60, tipo === "SC" ? 330 : 190, q.col, 0.8);
    }
    if (p > 0.3 && (tipo === "H" || tipo === "SH" || tipo === "HM")) {
      const gr = tipo === "SH" ? 1.8 : 1, X = x + v * m.r * 0.72, Y = y - q.alto * 0.34; c.translate(X, Y); c.rotate(T * 0.02); c.globalAlpha *= p;
      stella(c, 108 * gr * p, 11, 0.52); c.fillStyle = q.col; c.fill(); stella(c, 70 * gr * p, 11, 0.5); c.fillStyle = "#ffffff"; c.fill();
      if (q.ogg[k - 2]) N.oggetto(c, n, 0, 70);
    }
    c.restore();
  }
  function scossa(c, q, g, m, k, x, v) {                    // la scossa corre sul pavimento; con un oggetto, spunta quello
    const n = q.ogg[k - 2], due = m.r > 1200;
    m.attive.forEach((f, j) => {
      const e = g.t - f[0] + 3;
      if (e < 0 || e > 22) return;
      const u = e / 22, fin = m.r * esce(u);
      c.save(); c.globalAlpha *= 1 - u * u;
      (due ? [1, -1] : [v]).forEach((d) => {
        c.beginPath(); c.moveTo(x, N.terra + 14);
        for (let i = 1; i <= 14; i++) c.lineTo(x + (d * fin * i) / 14, N.terra + 14 + (i % 2 ? -9 : 9) * (1 + 0.6 * caso(i + j)));
        c.lineJoin = "round"; c.lineWidth = 26; c.strokeStyle = INK; c.stroke(); c.lineWidth = 12; c.strokeStyle = q.col; c.stroke(); c.lineWidth = 4; c.strokeStyle = "#ffffff"; c.stroke();
        for (let i = 1; i < (due ? 9 : 7); i++) {
          const w = i / (due ? 9 : 7), t = cl((esce(u) - w) * 3 + 0.12), X = x + d * m.r * w;
          if (t <= 0 || X < -100 || X > 2020) continue;
          const h = Math.sin(PI * Math.min(1, t)) * (due ? 210 : 120);
          c.save(); c.translate(X, N.terra + 10);
          if (n) { c.translate(0, -h * 0.6); N.oggetto(c, n, g.t + i * 3, due ? 58 : 44); }
          else { c.beginPath(); c.moveTo(-46, 12); c.lineTo(-20 + 30 * caso(i), -h); c.lineTo(8, -h * 0.55); c.lineTo(30, -h * 0.85); c.lineTo(48, 12); c.closePath(); riempi(c, "#6a5a4c", 6); c.beginPath(); c.moveTo(-20 + 30 * caso(i), -h); c.lineTo(8, -h * 0.55); c.lineTo(-6, 10); c.closePath(); riempi(c, q.col, 0); }
          c.restore();
        }
      });
      c.restore();
    });
  }
  const TRIPLO = ID.filter((id) => DI[id].ogg.indexOf("rosso") >= 0)[0], BOCCHE = [[0.077, 0.075], [-0.092, 0.148], [0.235, 0.215]];      // le tre bocche, rispetto alla testa di mezzo
  function treBocche(c, q, g, k, C, p, prima, T) {          // si accendono e sparano insieme
    const f = p > 0.05 ? p : prima * 0.6; if (f < 0.08) return;
    c.save(); c.globalCompositeOperation = "lighter";
    BOCCHE.forEach((b, i) => {
      const x = C[0] + g.verso * b[0] * q.alto, y = C[1] + b[1] * q.alto;
      alone(c, x, y, 40 + 70 * f, "#ff1a2a", 0.9 * f); alone(c, x, y, 16 + 22 * f, "#fff0ea", f);
      if (p > 0.05) { const l = (k === 4 ? 420 : 250) * p; c.beginPath(); c.moveTo(x, y - 13 * p); c.lineTo(x + g.verso * l, y + (i - 1) * 16 - 4); c.lineTo(x + g.verso * l, y + (i - 1) * 16 + 4); c.lineTo(x, y + 13 * p); c.closePath(); c.fillStyle = "rgba(255,40,56," + 0.75 * p + ")"; c.fill(); c.beginPath(); c.moveTo(x, y - 5 * p); c.lineTo(x + g.verso * l * 0.8, y + (i - 1) * 13); c.lineTo(x, y + 5 * p); c.closePath(); c.fillStyle = "rgba(255,240,230," + p + ")"; c.fill(); }
    });
    c.restore();
  }
  const BAUCO = ID.filter((id) => DI[id].ogg.indexOf("mosca") >= 0)[0], SUONATO = ID.filter((id) => DI[id].cosa === "stella")[0];
  function compagni(c, q, g, C, T, z) {                     // la mosca e le stelle: girano per conto loro
    if (q.id === BAUCO) { c.save(); c.translate(C[0] + g.verso * 90 + 70 * Math.sin(T * 0.071), C[1] - 40 + 46 * Math.sin(T * 0.113)); c.scale(Math.cos(T * 0.071) < 0 ? -1 : 1, 1); N.oggetto(c, "mosca", T, 24); c.restore(); }
    if (q.id === SUONATO || q.id === "nfc187") for (let j = 0; j < 4; j++) { const a = T * (g.colpito ? 0.2 : 0.085) + (j * PI) / 2; c.save(); c.globalAlpha *= Math.sin(a) < 0 ? 0.55 : 1; c.translate(C[0] + 112 * Math.cos(a), C[1] - 100 * z - 30 + 26 * Math.sin(a)); N.oggetto(c, "stella", T, 19); c.restore(); }
  }
  // di fronte: cade in campo, respira, e mentre balla si dondola. Il disegno frontale non si specchia mai: ci sono scritte
  function fronte(c, s, g, n, q, entra) {
    const f = disegno(q.file + "-f");
    if (!f) return false;
    const T = s.tick + n * 41, tot = N.battute ? N.battute.durata : 345, da = entra ? tot - entra : 99, h = q.alto * (q.stile[1] === "c" ? 1.06 : 1.09), w = (h * f.cv.width) / f.cv.height;
    let y = N.terra - g.y, sx = 1, sy = 1 + 0.009 * Math.sin(T * 0.07), a = 1, r = g.ballo || 0;
    if (entra) {
      const u = da / 24;
      if (u < 1) y -= 820 * (1 - u) * (1 - u); else if (da < 40) { const e = (da - 24) / 16; sy *= 1 - 0.13 * Math.sin(PI * Math.min(1, e * 1.3)) * (1 - e); sx = 2 - sy; }
      if (entra < 40) { const e = (40 - entra) / 16; y -= 90 * Math.sin((PI * e) / 2); sx *= 1 - 0.45 * e; sy *= 1 + 0.05 * e; }      // il saltello: in aria si gira
      const parla = Math.sin(T * 0.21); if (da > 40 && entra > 46) r += 0.012 * parla;
      if (da > 22 && da < 46) { c.save(); c.globalAlpha *= 1 - (da - 22) / 24; for (let j = 0; j < 10; j++) { const e = (da - 22) / 24, d = (j - 4.5) * 40 * (0.5 + e); c.fillStyle = "rgba(214,196,170,.75)"; c.beginPath(); c.arc(g.x + d, N.terra - 8 - 40 * e * caso(j), 14 + 26 * e, 0, 7); c.fill(); } c.restore(); }
    }
    if (g.piega) { sy *= 1 - 0.03 * g.piega; sx *= 1 + 0.018 * g.piega; }
    if (!g.senzaOmbra) { c.save(); c.globalAlpha *= 0.42; c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(g.x, N.terra + 3, w * 0.42, 20, 0, 0, 7); c.fill(); c.restore(); }
    if (q.j < NDEI || q.j === IL) { c.save(); c.globalCompositeOperation = "lighter"; alone(c, g.x, y - h * 0.5, h * 0.8, q.col, 0.22 + 0.08 * Math.sin(T * 0.08) + (entra && da > 20 && da < 60 ? 0.5 * (1 - (da - 20) / 40) : 0)); c.restore(); }
    c.save(); c.globalAlpha *= a; c.translate(g.x, y); c.rotate(r); c.scale(q.branco ? sx * g.verso : sx, sy); c.drawImage(f.cv, -w / 2, -h, w, h); c.restore();
    return true;
  }
  const figura0 = N.figura;
  const intera = (c, s, g, n) => (DI[g.id] ? figura(c, s, g, n) : figura0(c, s, g, n));
  N.figura = function (c, s, g, n) {
    const a = s.giocatori[1 - n];
    if (g.ingoiato && a && s.fase === "lotta") {                                  // sta entrando in bocca, poi non si vede piu'
      const e = (INGOIO - g.ingoiato) / 8; if (e >= 1) return;
      const q = DI[a.id], bx = a.x + a.verso * 0.3 * q.alto, by = N.terra - a.y - 0.72 * q.alto; c.save(); c.translate(bx, by); c.scale(1 - e, 1 - e); c.rotate(a.verso * 2.2 * e); c.translate(-g.x, -(N.terra - 230)); intera(c, s, g, n); c.restore(); return;
    }
    if (g.sputato && s.fase === "lotta") {                   // palla di fuoco: gira su se stesso avvolto dalle fiamme
      const T = s.tick, y = N.terra - g.y - 230, d = g.voloDir || 1; c.save();
      for (let i = 4; i > 0; i--) { c.save(); c.globalAlpha *= 0.2 * (5 - i); c.translate(g.x - d * 52 * i, y + 6 * i); N.oggetto(c, "fiamma", T + i * 5, 150 - 20 * i); c.restore(); }
      c.save(); c.translate(g.x, y); N.oggetto(c, "sole", T * 2, 205); c.restore();
      c.translate(g.x, y); c.rotate(d * T * 0.42); c.scale(0.8, 0.8); c.translate(-g.x, -y); const o = g.senzaOmbra; g.senzaOmbra = true; intera(c, s, g, n); if (o === undefined) delete g.senzaOmbra; else g.senzaOmbra = o; c.restore();
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, g.x, y, 250 + 20 * Math.sin(T * 0.8), "#ff6a14", 0.55); c.restore();
      if (a && g.sputato > 3) { const q = DI[a.id], e = (22 - g.sputato) / 19; c.save(); c.translate(a.x + a.verso * 0.42 * (q ? q.alto : 480), N.terra - a.y - (q ? q.alto : 480) * 0.9 - 40 * e); c.rotate(-0.08); c.scale(1.1 + 0.5 * Math.sin(PI * e), 1.1 + 0.5 * Math.sin(PI * e)); c.font = "italic 900 78px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 20; c.strokeStyle = INK; c.strokeText("BUUURP!", 0, 0); c.fillStyle = "#ffb43a"; c.fillText("BUUURP!", 0, 0); c.restore(); }
      return;
    }
    intera(c, s, g, n); const dg = DI[g.id]; if (dg && dg.F && dg.F.mu) disegno(dg.file + "-c"); if (dg && dg.F && dg.F.g) disegno(dg.file + "-m");
    if (g.magna) { const u = 1 - g.magna / 26, q = DI[g.id]; c.save(); c.globalAlpha *= 1 - u; c.globalCompositeOperation = "lighter"; alone(c, g.x, N.terra - g.y - q.alto * 0.45, 180 + 200 * u, "#6aff7a", 0.8); c.restore(); }
  };  // antenati e valanghe passano davanti a chi le prende
  // chiamata dalla regia dopo i due lottatori: sta sopra a tutti, senza prendere il lampo di chi e' colpito e senza tagli ai lati
  N.davanti = function (c, s) {
    if (s.fase !== "lotta") return;
    s.giocatori.forEach((a) => {                            // Imperatore Falso travestito: la maschera sopra la testa, che lampeggia quando sta per cadere
      if (!a.finge) return;
      const x = a.x, y = N.terra - a.y - Math.min(545, 4 * ((N.dati[a.id] || {}).h || 110) + 60) + 8 * Math.sin(s.tick * 0.09), e = FINGE - a.finge;
      if (e < 26) { const u = e / 26; c.save(); c.globalAlpha *= 1 - u; for (let j = 0; j < 14; j++) { const w = (j * PI) / 7 + u, l = 60 + 380 * u; c.save(); c.translate(x + l * Math.cos(w), N.terra - a.y - 230 + l * 0.7 * Math.sin(w)); c.rotate(w + u * 3); N.oggetto(c, "mascara", j, 40); c.restore(); } c.restore(); }
      if (a.finge > 90 || a.finge % 14 > 5) { c.save(); c.globalAlpha *= 0.95; c.translate(x, y); N.oggetto(c, "mascara", 0, 34); c.restore(); }
    });
    s.giocatori.forEach((a, n) => {
      const q = DI[a.id], g = s.giocatori[1 - n], w = q && a.azione > 1 && q.tipi[a.azione - 2]; if (!w) return;
      const m = N.tempi[a.id][a.azione];
      if (w === "SA") antenati(c, s, q, a, m, a.verso, s.tick, true);
      if (w === "SV") valanga(c, a, g, s.tick);
      if (w === "TA") anime(c, q, a, g, m, s.tick);
      if (w === "ML") milelame(c, q, a, g, s.tick);
      if (w === "SC" && q.ogg[2] === "zana") squarcio(c, a, m, s.tick);
      if (w === "KP") perfetto(c, q, a, g, m, s.tick);
      if (w === "MV") veleno(c, a, g, s.tick);
      if (w === "VL") luce(c, q, a, g, s.tick);
      if (w === "IE") inferno(c, a, g, s.tick);
      if (w === "FA") sfoglia(c, q, a, s.tick);
      if (w === "DS") dodici(c, q, a, g, s.tick);
      if (w === "CE") muta(c, q, a, g, s.tick);
      if (w === "N1") muso(c, a, g, m, s.tick);
      if (w === "N2") fritura(c, a, g, s.tick);
      if (w === "N3") peste(c, q, a, g, s.tick);
      if (w === "N4") sbrana(c, q, a, g, m, s.tick);
      if (w === "N7") ponteggio(c, a, g, s.tick);
      if (w === "N9") paltan(c, a, g, s.tick);
      if (w === "N8") ombre(c, a, g, s.tick);
      if (w === "NA") poso(c, a, g, s.tick);
      if (w === "N5") speci(c, q, a, g, m, s.tick);
      if (w === "GT") piomba(c, q, a, g, m, s.tick);
      if (VOLI[w]) assalto(c, q, a, g, m, a.verso, s.tick);
    });
  };

  // dove si afferrano (li chiede la regia per le prese): misure dal punto fra i piedi, in altezze del corpo. La mano e' quella del pugno a mezza corsa
  const punti0 = N.puntiPresa;
  N.puntiPresa = (s, g, n) => {
    const q = DI[g.id]; if (!q) return punti0(s, g, n);
    const v = g.verso, F = q.F, H = F.h, z = q.alto / H, t = tela(q, "A", 4, 0, 0.4, false, "A", BRACCIA[q.file] ? 4 : 0), px = F.p.F[1] < H * 0.75 ? F.p.f[0] + H * 0.06 : (F.p.F[0] + F.p.f[0]) / 2, a = q.alto, P = g.presa || {}, r = Math.min(0.5, (P.lean || 0) * 0.6), C = Math.cos(r), S = Math.sin(r);
    const pt = (x, y) => [v * (x * C + y * S), y * C - x * S - (P.giu || 0) * 1.2];
    return { mano: t ? pt(cl((t.presa[0] - px) * z, 0.2 * a, 0.6 * a), cl((H - t.presa[1]) * z, 0.4 * a, 0.9 * a)) : pt(0.4 * a, 0.62 * a), petto: pt(0.1 * a, 0.64 * a), spalla: pt(-0.03 * a, 0.76 * a), sotto: pt(-0.04 * a, 0.36 * a), pancia: pt(0.12 * a, 0.48 * a) };
  };
  const prepara0 = N.dio.prepara;
  N.dio.prepara = function (s) { if (s) s.giocatori.forEach((g) => { const q = DI[g.id]; if (!q) return; disegno(q.file + "-l"); disegno(q.file + "-f"); if (q.F.c) disegno(q.file + "-c"); if (q.id === CAPO) { disegno(FURIA.file + "-l"); disegno(CAPO + "-p"); } q.ogg.forEach((n) => { if (/^(mondo2?|palla)$/.test(n)) foto(n); }); }); return prepara0(s); };
  N.nuovi = { MOSSE, tela, ID, DI, di: mio, dei: ID.slice(0, NDEI), capo: CAPO, disegno, sgombera, memoria: () => ({ quante, pesano, fogli: Object.keys(im).length }), scarta: () => Object.keys(pose).forEach(viaPosa) };
})((window.NFC = window.NFC || {}));
