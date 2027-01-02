/* Nutria Fight Club - La Furia degli Imperatori (file di Hyper+, non del gioco): sei Dei che mutano a meta' incontro.
 * I disegni sono pose intere (furia/, misure in furia-dati.js, scritti da tools/nfc/arte/furia.py): qui si sceglie la posa giusta e le si da' peso.
 * Ogni forma ha il suo id ("nfc222b" e' la mutazione di "nfc222"). Le forme mutate non compaiono in nessun elenco: ci si arriva solo combattendo.
 * Regole: solo interi, in N.muta (chiamata da motore.js) e N.firma. Il disegno non tocca mai lo stato.
 */
(function (N) {
  "use strict";
  const D = window.NFC_FURIA, NU = N.nuovi;
  if (!D || !NU) return;
  const PI = Math.PI, W = 1920, cl = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)), dolce = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, esce = (u) => 1 - Math.pow(1 - cl(u), 3);
  const caso = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, copia = (x) => JSON.parse(JSON.stringify(x));

  // ================================================================== schede: [id, disegni, nome, sottotitolo, colore, colore 2, passo, speciali (tipo:effetto), nomi dei colpi, scritte, frasi di vittoria, taratura]
  const S = [
    ["nfc222", "fu", "Imperatore Fulminato", "Ga ciapà na scossa, e ghe xe piasesta", "#3f8cff", "#e6f4ff", 12, "T:e NI:e TA", "Pugno de corente|Peada de tron|Saeta|Scossa dal cieo|El tron de l'Imperatore", "ZZZAP!|CIAPA!|TRON!", "Te go fato ciaro?|Co mi no serve e candee!", 105],
    ["nfc222b", "fm", "Imperatore Tempesta", "El se ga dà a scossa da solo", "#ff3b30", "#ffe0da", 12, "R:e C:v SJ", "Sgrafade rosse|Peada rossa|Saete rosse|Assalto|Quatro man de saete", "SGRAF!|BUM!|TUTE E QUATRO!", "Te go fato ciaro?|Desso sì che te si cusinà!", 105],
    ["nfc223", "sc", "Imperatore Gufo", "Serà dentro? No, scampà!", "#8f86d8", "#ffe7a8", 11, "T:s L:e SH", "Onge de note|Peada de note|Tre lune|Cadena longa|Sgrafón de luna", "UUH!|CIAPÀ!|LUNA!", "De note tuti i gati xe grisi. E tuti i gufi, cativi!|Scampo mi, no ti!", 92],
    ["nfc223b", "sm", "Imperatore Eclissi", "Gnanca a cadena lo ga tegnùo", "#e8b23a", "#fff3cf", 11, "V:e L:e TA", "Falsada|Peada scura|Cadene che gira|Do lune in cadena|L'eclisse de note", "SDENG!|SBAM!|NOTE!", "Xe vegnùo note. Par ti!|Spegni a luse co te va fora!", 92],
    ["nfc224", "in", "Imperatore Cervo", "El xe nato co a corona", "#e0213f", "#ffd76a", 9, "T:e C:v SH", "Pugno de rubin|Peada reàl|Rubin che s-ciopa|Mantel in facia|Basa l'aneo", "REÀL!|INCHIN!|BASA!", "In zenocio, e svelto!|A corona pesa, ma e man de più!", 104],
    ["nfc224b", "im", "Re Mantellone", "El mantel ga fame", "#c8102e", "#ffe9b8", 9, "L:c P:t SB", "Onge de osso|Peada de osso|Boconada|Mantel che ciapa|El Re xe drio magnar", "GNAM!|VIEN QUA!|CROC!", "Bon! Ghe xe el bis?|El mantel ringrasia.", 104],
    ["nfc225", "st", "Imperatore Cadene", "Queo che jera ligà", "#ff5a2a", "#ffd9a0", 8, "P:t Q:v SQ", "Onge in cadena|Peada rovente|Cadena rovente|Pugni par tera|Caene e fumo", "VIEN!|TUM!|FUMO!", "Ligà mi, ligà ti!|E cadene xe roto. Desso corì!", 100],
    ["nfc225b", "sx", "Imperatore Quatro Brassi", "Quatro man, quatro pache", "#b040ff", "#f0d0ff", 9, "T:e V:e SJ", "Sgrafón dopio|Peada de spin|Fogo vioea|Quatro onge|Quatro man, quatro pache", "TCIAF!|TCIAF TCIAF!|QUATRO PACHE!", "Quatro man, e gnanca un guanto!|Ligà mi, ligà ti!", 100],
    ["nfc226", "sa", "Imperatore Tridente", "El paron del fogo", "#ff6a1a", "#ffe08a", 8, "L:v NI:v SH", "Onge de cavrón|Peada de cavrón|Tridente|Fogo soto i pie|Forconada", "CIAPÀ!|BRUSA!|SBANG!", "Te speto qua, xe caldo!|Anca el fogo ga un paron. So mi!", 103],
    ["nfc226b", "sd", "Tridente a Tre Teste", "Tre boche e un ocio soeo", "#ff4a12", "#ffd24a", 8, "R:e L:e SL", "Sgrafón|Peada de brase|Tre boche de fogo|Sgrafada longa|L'ocio de fogo", "FOGO!|SGRAF!|VARDA QUA!", "Te go visto ben, co l'ocio bon!|Te speto qua, xe caldo!", 103],
    ["nfc227", "d1", "Imperatore degli Imperatori", "Sete forme, na soea corona", "#ff8a1e", "#fff0c0", 11, "T:e C:v SW", "Pugno de fogo|Peada de fogo|Ala de fogo|Picada bassa|Fogo che torna", "FIAMA!|ZO!|FOGO!", "So l'Imperatore de tuti!|Dopo de mi, pì gnente!", 90],
    ["nfc227b", "d2", "Leone", "El leon che tronisa", "#ffc21e", "#fff6cf", 9, "L:e Q:v SH", "Pugno de tron|Peada de leon|Pugno longo|Rugito|Tron de leon", "TRON!|ROAR!|TRON DE LEON!", "So l'Imperatore de tuti!|Te go rugà in facia!", 90],
    ["nfc227c", "d3", "Tartaruga", "El muro co e gambe", "#e8b020", "#fff2c0", 6, "T:e Q:v SQ", "Pugno de piera|Peston|Scudo che vien|Peston grando|De qua no se passa", "STONK!|TUM!|NO SE PASSA!", "So l'Imperatore de tuti!|De qua no te si passà!", 90],
    ["nfc227d", "d4", "Drago", "Fià curto, fogo longo", "#12c4a4", "#d8fff4", 10, "T:e L:v SL", "Pugno de squama|Peada de drago|Spruzo de fogo|Codada|Fià de drago", "FUUUH!|SCIAF!|FIÀ!", "So l'Imperatore de tuti!|Scusa el fià.", 90],
    ["nfc227e", "d5", "Idra", "Sete teste, gnanca un pensiero", "#8a8f9e", "#ffd86a", 9, "L:k V:e SJ", "Becada longa|Peada nera|Morso longo|Morsi in fila|Sete boche, sete morsi", "SSSS!|GNAC!|SETE MORSI!", "So l'Imperatore de tuti!|Sete boche e gnanca un grasie.", 90],
    ["nfc227f", "d6", "Falena", "El paron dee mosche", "#3ab4ff", "#eaf8ff", 12, "T:s NI:e SD", "Man verta|Peada bianca|Turbine|Ociada|Do de mi", "FRRR!|VARDA!|DOPIO!", "So l'Imperatore de tuti!|Chi xe queo vero? Tuti do!", 90],
    ["nfc227g", "d7", "Aquila", "Sora de lu, pì nissun", "#a23cff", "#ffe9a0", 10, "T:k P:t TA", "Sie pugni|Peada del cosmo|Buso nero|Vien qua|E dopo, pì gnente", "SIE!|VIEN!|PÌ GNENTE!", "Dopo de mi, pì gnente!|So l'Imperatore de tuti i Imperatori!", 90],
    // non sono Dei: hanno la loro pagina, el Brolo. Il Cavaliere muta solo quando e' il computer a farlo (s.brolo); vinto lui, in mano a chi gioca sono due, ognuno per conto suo
    ["nfc228", "kb", "Il Cavaliere del Brolo", "El varda el Brolo, dì e note", "#2f9a5a", "#ffe6a0", 10, "C:v V:e SJ", "Pugno de fero|Peada de cavaeo|Al gaeopo!|Montante del Brolo|Giostra del Brolo", "AL GAEOPO!|CIAPA!|PAR EL BROLO!", "El Brolo no se toca!|Va pian, che te me pesti e piante!", 103]
  ];
  // il Drago del Brolo cambia pelle cinque volte. Sono sei forme con due vite: dentro al Cavaliere del computer (nfc228b...g) e da sole, in mano a chi le ha vinte (nfc229, b...f), dove picchiano un po' meno: cosi' il Drago vale gli altri
  [["kd", "Il Drago del Brolo", "El xe vegnùo fora dal stema", "#e0263a", "#ffd24a", 10, "T:e C:v SL", "Sgrafón de squame|Peada de dragon|Baea de fogo|Voeo radente|Fià del dragon", "FOGO!|ZO!|BRUSA TUTO!", "Go brusà anca l'erba mata!|El Brolo no se toca!", 100],
    ["k3", "Il Drago di Ossidiana", "Piera nera e fogo soto", "#ff6a1a", "#ffd678", 8, "Q:e C:v SQ", "Sgrafón de ossidiana|Peada de lava|Piova de s-ciese|Corni bassi|Cuor de vulcàn", "S-CIESE!|TORO!|VULCÀN!", "Go el fogo in tee coste!|Go brusà anca l'erba mata!", 100],
    ["k4", "Il Drago Divoratore", "El ga na boca anca in pansa", "#d8342a", "#ffb04a", 9, "T:s C:c SL", "Man che ciapa|Peada de corno|Spruzo de pansa|Te magno vivo|Do boche, un fià", "SPUA!|GNAM!|VERTA!", "Go fame anca dopo sena!|Te go magnà anca el nome!", 100],
    ["k5", "L'Idra del Brolo", "Tre teste, un soeo paron", "#b03cff", "#f2c8ff", 10, "R:s V:v SL", "Pugno de l'Idra|Peada vioea|Un fià par testa|Testade in fila|Tre boche in coro", "UNO, DO, TRE!|TESTADA!|IN CORO!", "Tàiame na testa, ghe ne go altre do!|Gavemo votà: te ga perso.", 100],
    ["k6", "Il Drago Revenant", "Xe morto, ma no ghe importa", "#16c4c4", "#c8fff6", 11, "T:s NI:e SL", "Pugno de osso|Peada de osso|Fià de giasso|Oci de morto|Supiro de l'altro mondo", "GIASSO!|VARDAME!|SUPIRA!", "So za morto na volta, no me fa paura gnente!|Fredo, eh?", 100],
    ["k7", "Il Drago dell'Abisso", "Drio de lu se stua el sol", "#e0a020", "#ff4a3a", 11, "NI:e C:v SQ", "Pugno de oro nero|Peada de l'eclisse|L'ocio roso|Voeo scuro|Se stua el sol", "L'OCIO!|SCURO!|NOTE!", "Go stuà el sol. Desso toca a ti.|Dal Brolo no se scampa!", 100]
  ].forEach((r, i, t) => { S.push(["nfc228" + "bcdefg"[i]].concat(r)); if (i === t.length - 1) t.forEach((x, h) => S.push(["nfc229" + ["", "b", "c", "d", "e", "f"][h]].concat(x.slice(0, -1), 88))); });
  // quando si muta: [forma dopo, vita a cui succede]
  const DOPO = { nfc222: ["nfc222b", 380], nfc223: ["nfc223b", 380], nfc224: ["nfc224b", 500], nfc225: ["nfc225b", 500], nfc226: ["nfc226b", 500], nfc227: ["nfc227b", 857], nfc227b: ["nfc227c", 714], nfc227c: ["nfc227d", 571], nfc227d: ["nfc227e", 429], nfc227e: ["nfc227f", 286], nfc227f: ["nfc227g", 143], nfc228: ["nfc228b", 857], nfc228b: ["nfc228c", 714], nfc228c: ["nfc228d", 571], nfc228d: ["nfc228e", 429], nfc228e: ["nfc228f", 286], nfc228f: ["nfc228g", 143],
    nfc229: ["nfc229b", 833], nfc229b: ["nfc229c", 667], nfc229c: ["nfc229d", 500], nfc229d: ["nfc229e", 333], nfc229e: ["nfc229f", 167] };
  const COSA = { sc: "mezaluna", sm: "mezaluna", in: "diamante", im: "dente", st: "catena", sx: "catena", sa: "fiamma", sd: "fiamma", d1: "piuma", d3: "sole", d4: "fiamma", d5: "dente", d6: "piuma", d7: "stella", kb: "foglia", kd: "fiamma", k3: "fiamma", k4: "dente", k5: "diamante", k6: "dente", k7: "mezaluna" };
  const PRIMO = 300, BROLO = ["nfc228", "nfc229"], FF = {}, ID = [], base = N.dati.nfc35;
  S.forEach((r, j) => {
    const id = r[0], v = r[6], F = D.forme[r[1]], capo = id.replace(/[a-g]$/, ""), prima = capo === id, brolo = BROLO.indexOf(capo) >= 0, sp = r[7].split(" ").map((x) => x.split(":")), nomi = r[8].split("|"), frasi = r[10].split("|");
    const q = (FF[id] = { id, capo, prima, j, k: r[1], F, alto: F.alto, z: F.alto / F.h, col: r[4], col2: r[5], tipi: sp.map((x) => x[0]), eff: sp.map((x) => x[1] || "") });
    q.largo = Math.floor(cl(((F.p.g[0] / F.h) * F.alto - 430) / 5 + 12, 8, 46));
    const mosse = [
      { attive: [[6, 11]], fine: 31 - v, r: 336, danno: 104 - 3 * v, spinta: 13, stop: 19 },
      { attive: [[10, 17]], fine: 43 - v, r: 396, danno: 142 - 4 * v, spinta: 38, stop: 22 }].concat(q.tipi.map((t) => copia(NU.MOSSE[t])));
    mosse.forEach((m) => { m.danno = Math.round((m.danno * r[11]) / 100); });
    const dati = Object.assign({}, base, {
      id, nome: r[2], sottotitolo: r[3], num: PRIMO + j, idx: PRIMO + j, col: r[4], key: "wave", h: Math.round(F.alto / 4.38), v, build: 1.3, angle: 0,
      segreto: true, nascosto: true, doppio: false, codice: false, bonus: false, nuovo: brolo ? 4 : 3, costume: "", dio: !brolo, furia: capo, frasi,
      ruolo: v < 8 ? "potenza" : v > 10 ? "mobile" : "distanza", peso: v < 8 ? 3 : 1, scorza: Math.floor(cl(200 + (10 - v) * 4 + (q.largo - 10) * 0.3, 180, 236)),
      mosse: nomi.map((nome, k) => ({ nome, tipo: k > 1 && mosse[k].lancio ? "proiettile" : "contatto" }))
    });
    const viso = document.createElement("canvas"); viso.width = viso.height = 1; viso.vuota = true; let chiesto = false;
    const parti = [null, viso], set = { posa: viso, extra: {} };
    Object.defineProperty(set, "parti", { get: () => { if (!chiesto) { chiesto = true; carica(prima ? "personaggi/" + id + "/ritratto.png" : "furia/r-" + r[1] + ".png", (i) => { if (!i) { chiesto = false; return; } viso.width = 324; viso.height = 294; viso.getContext("2d").drawImage(i, 0, 38, 240, 218, 0, 0, 324, 294); viso.vuota = false; }); } return parti; } });
    // le mutazioni ci sono, ma non si contano: niente griglia, niente dado, niente tornei
    const metti = (o, x) => Object.defineProperty(o, id, { value: x, enumerable: prima, writable: true, configurable: true });
    metti(N.tempi, mosse); metti(N.dati, dati); metti(N.immagini, set);
    if (N.spettacolo) metti(N.spettacolo.dati, [COSA[r[1]] || "saetta", r[4], r[5], r[9].split("|"), ["tagli", "schianto", "fulmini"], ({ fu: "fulmini", fm: "fulmini", d2: "fulmini", d1: "fiamme", sa: "fiamme", sd: "fiamme", d4: "fiamme", st: "fiamme", kd: "fiamme", k3: "fiamme", k4: "fiamme" })[r[1]] || "orbita", ["marcia", "headbang", "pogo", "robot"][j % 4], 34]);
    if (prima && !brolo) ID.push(id);
  });
  const casa0 = N.casa;
  const LUOGHI = { fu: "Temporale", sc: "Restera di notte", in: "Loggia dei Cavalieri", st: "Duomo di Treviso", sa: "Fucina del ferro", d1: "Tempio Sommerso del Sile", kb: "Prato dietro l'ufficio", kd: "Prato dietro l'ufficio" };
  N.nomeVero = (id) => N.dati[FF[id] ? FF[id].capo : id].nome;      // chi e' mutato vince e perde col nome con cui e' entrato
  N.casa = (i) => { const p = N.personaggi && N.personaggi[i], id = p ? p.id : Object.keys(FF).find((k) => N.dati[k].idx === i), q = id && FF[id]; return q ? [LUOGHI[q.k], "", N.dati[q.id].sottotitolo] : casa0(i); };
  const largo0 = N.dio.largo;
  N.dio.largo = (s, g) => (FF[g.id] ? FF[g.id].largo : largo0(s, g));
  N.dio.scarto = (s) => N.dio.largo(s, s.giocatori[0]) + N.dio.largo(s, s.giocatori[1]);
  const volo0 = N.flight, ALTE = [252, 176, 92, 210];
  N.flight = function (p, s) { volo0(p, s); const q = FF[s.giocatori[p.da].id]; if (q && p.k >= 2 && q.tipi[p.k - 2] === "R") p.y = ALTE[p.j % 4]; };
  // cosa lasciano addosso le speciali: stesse lettere di nuovi.js
  const firma0 = N.firma;
  N.firma = function (a, b, k, m, s) {
    firma0(a, b, k, m, s);
    const q = FF[a.id]; if (!q) return;
    const e = q.eff[k - 2], ultimo = m.attive.length < 2 || m.lancio || a.t >= m.attive[m.attive.length - 1][0];
    if (e === "v") b.vy = ultimo ? 23 : 5;
    if (e === "e" && ultimo) b.stordito += 12;
    if (e === "s") b.slow = Math.max(b.slow || 0, 56);
    if (e === "c" && a.vita) a.vita = N.cura(a, 44, s);
    if (e === "k") b.collante = 24;
    if (k === 4 && m.attive.length > 1 && !m.lancio) b.vy = ultimo ? 26 : q.tipi[2] === "SQ" ? 9 : b.vy;
  };

  // ================================================================== la mutazione: il tempo si ferma, lui cambia forma, l'altro viene spinto via
  const LUNGA = 104, CORTA = 84, PELLE = 88, META = (d) => (d === LUNGA ? 62 : 44), dura = (id) => (/^nfc227/.test(id) ? CORTA : /^nfc22(8[b-g]|9)/.test(id) ? PELLE : LUNGA);
  N.muta = function (s) {
    const q = s.muta;
    if (!q) {
      if (s.fase !== "lotta" || s.lancio || s.sfonda || s.crepa || s.gelo) return false;
      for (let i = 0; i < 2; i++) {
        const g = s.giocatori[i], p = DOPO[g.id];
        if (!p || (g.id === "nfc228" && !s.brolo) || !g.vita || g.vita > p[1] || g.finge || g.ingoiato || g.sputato || g.presa || !s.giocatori[1 - i].vita) continue;
        s.muta = { i, t: 0, da: g.id, a: p[0] }; s.proiettili = []; s.nonna = null;
        s.giocatori.forEach((x) => { x.azione = -1; x.t = x.stordito = x.difesa = x.scatto = x.corsa = x.vx = x.tenta = x.vuole = x.rete = x.nodo = x.slow = x.collante = x.andatura = x.colpito = x.combo = x.catena = x.serie = x.blocco = 0; x.connesso = null; x.basso = false; x.preso = false; x.finestra = -1; });
        s.suoni.push("super");
        return true;
      }
      return false;
    }
    const g = s.giocatori[q.i], b = s.giocatori[1 - q.i], D0 = dura(q.da), m = META(D0), t = ++q.t;
    s.giocatori.forEach((x) => { if (x.y > 0) { x.y = Math.max(0, x.y - 18); x.vy = 0; } });
    if (t > 10 && t < m && t % 9 === 0) s.scossa = Math.max(s.scossa, 5);
    if (t === m) { g.id = q.a; s.scossa = 22; s.suoni.push("botto"); }
    if (t > m) { const posto = 420, manca = posto - Math.abs(g.x - b.x), v = b.x < g.x ? -1 : 1; if (manca > 0) { const c = Math.min(24, manca); b.x += v * c; if (b.x < 210 || b.x > 1710) { b.x = cl(b.x, 210, 1710); g.x = cl(g.x - v * c, 210, 1710); } } }
    if (s.scossa) s.scossa--;
    if (t >= D0) { s.muta = null; g.inv = 20; g.verso = b.x < g.x ? -1 : 1; b.verso = -g.verso; }
    return true;
  };

  // ================================================================== immagini: si caricano le pose dei due che combattono, le altre si lasciano
  const im = {};
  function carica(src, ok) { const i = new Image(); let n = 0; i.onload = () => ok(i); i.onerror = () => { if (++n > 60) ok(null); else setTimeout(() => { i.src = src; }, Math.min(5000, 700 * n)); }; i.src = src; }
  function disegno(n) {
    let q = im[n]; if (q) return q.cv ? q : null;
    q = im[n] = { cv: null }; let a = null, b = null, resta = 2;
    const fatto = () => { if (--resta || !a || im[n] !== q) return; const c = document.createElement("canvas"); c.width = a.width; c.height = a.height; const x = c.getContext("2d"); x.drawImage(a, 0, 0); if (b) { x.globalCompositeOperation = "destination-in"; x.drawImage(b, 0, 0); } q.cv = c; };
    carica("furia/" + n + ".jpg", (i) => { a = i; fatto(); }); carica("furia/" + n + ".png", (i) => { b = i; fatto(); });
    return null;
  }
  const catena = (id) => { const l = [id]; while (DOPO[l[l.length - 1]]) l.push(DOPO[l[l.length - 1]][0]); return l; };      // tutte le forme a cui puo' arrivare
  const PEZZI = { sc: ["lune"], sm: ["sole"], d1: ["arco", "cuore"], d3: ["scudo"], d4: ["fiamma"], d6: ["turbine"], d7: ["vortice", "crepa", "rotto"], kd: ["fiamma"], k3: ["fiamma"], k4: ["fiamma"] };
  function servono(id) { const q = FF[id]; return Object.keys(q.F.p).map((l) => q.k + "-" + l).concat((PEZZI[q.k] || []).map((n) => "z-" + n)); }
  let avanti = "";
  function prepara(ids) {                                    // prima la forma in campo, subito dopo quella che verra'
    const k = ids.join(); ids.forEach((id) => { if (FF[id]) { servono(id).forEach(disegno); const d = DOPO[id]; if (d) servono(d[0]).forEach(disegno); } });
    if (k === avanti) return; avanti = k;
    const tieni = {}; ids.forEach((id) => { if (FF[id]) catena(id).slice(0, 3).forEach((x) => servono(x).forEach((n) => (tieni[n] = 1))); });
    Object.keys(im).forEach((n) => { if (!tieni[n] && im[n].cv && n !== "z-cuore") { im[n].cv.width = im[n].cv.height = 0; delete im[n]; } });
    N.specchio && N.specchio.lascia && Object.keys(FF).length && N.specchio.lascia((n) => !/^nfc22[2-9]/.test(n) || tieni[n.split("~")[1]]);
  }
  const prepara0 = N.dio.prepara;
  N.dio.prepara = function (s) { if (s) { const l = s.giocatori.map((g) => g.id); if (l.some((id) => FF[id])) prepara(l); } return prepara0(s); };

  // ================================================================== pennelli
  const rgba = (col, a) => { const v = parseInt(col.slice(1, 7), 16); return "rgba(" + (v >> 16) + "," + ((v >> 8) & 255) + "," + (v & 255) + "," + cl(a) + ")"; };
  function alone(c, x, y, r, col, a) { if (a <= 0.01 || r < 1) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.4, rgba(col, a * 0.4)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const luce = (c, f) => { c.save(); c.globalCompositeOperation = "lighter"; f(); c.restore(); };
  const velo = (c, col, a) => { if (a <= 0.01) return; c.save(); c.globalAlpha = cl(a); c.fillStyle = col; c.fillRect(-60, -60, 2040, 1200); c.restore(); };
  function saetta(c, x1, y1, x2, y2, seme, col, w, a, storta) {
    if (a <= 0.02) return;
    const p = [], n = 11, L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L, ny = (x2 - x1) / L, am = (storta || 0.16) * L;
    for (let j = 0; j <= n; j++) { const u = j / n, d = j && j < n ? (caso(seme * 13 + j) - 0.5) * am : 0; p.push([x1 + (x2 - x1) * u + nx * d, y1 + (y2 - y1) * u + ny * d]); }
    c.save(); c.lineJoin = c.lineCap = "round"; const A = c.globalAlpha;
    [[w * 4.5, col, 0.26], [w * 2, col, 0.75], [w * 0.8, "#ffffff", 1]].forEach((q) => { c.globalAlpha = A * a * q[2]; c.strokeStyle = q[1]; c.lineWidth = q[0]; c.beginPath(); p.forEach((v) => c.lineTo(v[0], v[1])); c.stroke(); });
    for (let j = 2; j < n; j += 3) { const s = caso(seme + j) > 0.5 ? 1 : -1, l = L * 0.12; c.globalAlpha = A * a * 0.8; c.lineWidth = w * 0.7; c.strokeStyle = col; c.beginPath(); c.moveTo(p[j][0], p[j][1]); c.lineTo(p[j][0] + nx * l * s + (x2 - x1) * 0.05, p[j][1] + ny * l * s + (y2 - y1) * 0.05); c.lineTo(p[j][0] + nx * l * 1.5 * s + (x2 - x1) * 0.13, p[j][1] + ny * l * 1.2 * s + (y2 - y1) * 0.13); c.stroke(); }
    c.restore();
  }
  function anello(c, x, y, e, d, r, col, piatto) { if (e < 0 || e > d) return; const u = e / d; c.save(); c.globalCompositeOperation = "lighter"; c.translate(x, y); if (piatto) c.scale(1, 0.2); c.globalAlpha *= Math.pow(1 - u, 1.5); c.lineWidth = 60 * (1 - u) + 5; c.strokeStyle = rgba(col, 0.6); c.beginPath(); c.arc(0, 0, r * esce(u), 0, 7); c.stroke(); c.lineWidth = 14 * (1 - u) + 2; c.strokeStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.arc(0, 0, r * esce(u), 0, 7); c.stroke(); c.restore(); }
  function pezzo(c, n, x, y, h, r, a, v) { const f = disegno("z-" + n); if (!f || a <= 0.01) return false; const w = (h * f.cv.width) / f.cv.height; c.save(); c.globalAlpha *= cl(a); c.translate(x, y); if (v < 0) c.scale(-1, 1); c.rotate(r || 0); c.drawImage(f.cv, -w / 2, -h / 2, w, h); c.restore(); return true; }
  function fiamma(c, x, y, w, h, t, col, col2, a) {            // colonna di fuoco che sale da terra: lingue a punta, dal colore pieno al bianco
    if (a <= 0.02 || h < 6) return;
    c.save(); c.translate(x, y);
    [[1, col, 0.55], [0.72, col, 0.8], [0.46, col2, 0.9], [0.22, "#ffffff", 0.9]].forEach((q, l) => {
      const b = w * q[0], H = h * (1 - 0.13 * l); c.globalAlpha = a * q[2]; c.fillStyle = q[1]; c.beginPath(); c.moveTo(-b / 2, 8);
      for (let j = 0; j <= 6; j++) { const u = j / 6, o = 0.16 * b * Math.sin(t * 0.45 + j * 1.9 + l); c.quadraticCurveTo(-b * (0.62 - 0.5 * u) + o - b * 0.1, -H * (u - 0.1), -b * (0.5 - 0.5 * u) * (j % 2 ? 1.16 : 0.84) + o * u, -H * u); }
      for (let j = 6; j >= 0; j--) { const u = j / 6, o = 0.16 * b * Math.sin(t * 0.45 + j * 1.9 + l + 1); c.quadraticCurveTo(b * (0.62 - 0.5 * u) + o + b * 0.1, -H * (u + 0.06), b * (0.5 - 0.5 * u) * (j % 2 ? 0.84 : 1.16) + o * u, -H * u); }
      c.closePath(); c.fill();
    });
    c.restore();
  }
  function raggio(c, x, y, v, lungo, w, t, col, col2, a) {     // fascio che esce dalla bocca o dall'occhio
    if (a <= 0.02) return;
    c.save(); c.translate(x, y); c.scale(v, 1); c.globalCompositeOperation = "lighter";
    [[1.5, col, 0.35], [1, col, 0.8], [0.62, col2, 0.9], [0.3, "#ffffff", 1]].forEach((q, l) => {
      const b = (w * q[0]) / 2; c.globalAlpha = a * q[2]; c.fillStyle = q[1]; c.beginPath(); c.moveTo(0, -b * 0.18);
      for (let j = 1; j <= 30; j++) c.lineTo((lungo * j) / 30, -b * Math.min(1, 0.3 + j * 0.16) * (1 + 0.14 * Math.sin(j * 1.3 - t * 1.1 + l)));
      for (let j = 30; j >= 1; j--) c.lineTo((lungo * j) / 30, b * Math.min(1, 0.3 + j * 0.16) * (1 + 0.14 * Math.sin(j * 1.5 - t * 1.2 + l + 2)));
      c.lineTo(0, b * 0.18); c.closePath(); c.fill();
    });
    c.globalAlpha = a; alone(c, 0, 0, w * 1.3, col, 0.9); c.restore();
  }
  function artigli(c, x, y, v, p, r, col, n, giro) {            // fendenti: mezzelune sottili che si aprono
    if (p <= 0.03) return;
    c.save(); c.translate(x, y); c.scale(v, 1); c.rotate(giro || 0); c.globalAlpha *= cl(p * 1.5);
    for (let j = 0; j < (n || 3); j++) { const e = (j - ((n || 3) - 1) / 2) * r * 0.3, l = r * (0.7 + 0.5 * p), g = r * 0.12 * (1.2 - 0.4 * p); [[1, col], [0.45, "#ffffff"]].forEach((q) => { c.fillStyle = q[1]; c.beginPath(); c.moveTo(e - l * 0.35, -l); c.quadraticCurveTo(e + l * 0.5 + g * q[0] * 2.4, 0, e - l * 0.35, l); c.quadraticCurveTo(e + l * 0.5 - g * q[0], 0, e - l * 0.35, -l); c.fill(); }); }
    c.restore();
  }
  function rubini(c, x, y, r, p, seme, col, col2) {             // scoppio a punte
    if (p <= 0.02) return;
    c.save(); c.translate(x, y); c.globalAlpha *= cl(p * 1.6);
    [[1, col], [0.66, col2], [0.34, "#ffffff"]].forEach((q) => { c.fillStyle = q[1]; c.beginPath(); for (let j = 0; j < 30; j++) { const a = (j * PI) / 15 + seme, l = (j % 2 ? 0.24 : 0.62 + 0.5 * caso(seme * 7 + j)) * r * q[0] * (0.5 + 0.6 * p); c.lineTo(l * Math.cos(a), l * Math.sin(a)); } c.closePath(); c.fill(); });
    c.restore();
  }
  function cadena(c, x1, y1, x2, y2, molle, a, falce) {          // catena d'oro tesa, con la mezzaluna in punta
    if (a <= 0.02) return;
    const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(L / 26)), pt = (u) => [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + molle * 4 * u * (1 - u)];
    c.save(); c.globalAlpha *= a; c.lineCap = "round";
    for (let i = 0; i < n; i++) { const p = pt(i / n), q = pt((i + 1) / n), g = Math.atan2(q[1] - p[1], q[0] - p[0]); c.save(); c.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.rotate(g); [[12, "#2a1606"], [6, "#e8a72a"]].forEach((k) => { c.lineWidth = k[0]; c.strokeStyle = k[1]; c.beginPath(); if (i % 2) { c.moveTo(-12, 0); c.lineTo(12, 0); } else c.ellipse(0, 0, 15, 8, 0, 0, 7); c.stroke(); }); c.restore(); }
    if (falce) { c.translate(x2, y2); c.rotate(Math.atan2(y2 - y1, x2 - x1)); [[1, "#2a1606"], [0.86, "#f0b838"]].forEach((k) => { c.fillStyle = k[1]; c.beginPath(); c.arc(20, 0, 52 * k[0], -2.2, 2.2); c.quadraticCurveTo(34, 0, 20 + 52 * k[0] * Math.cos(-2.2), 52 * k[0] * Math.sin(-2.2)); c.fill(); }); }
    c.restore();
  }

  // ================================================================== la figura
  const MANO = { fu: [0.9, 0.42], fm: [0.84, 0.42], sc: [0.95, 0.32], sm: [0.97, 0.43], in: [0.89, 0.34], im: [0.95, 0.52], st: [0.95, 0.27], sx: [0.95, 0.24], sa: [0.9, 0.12], sd: [0.95, 0.37], d1: [0.92, 0.33], d2: [0.82, 0.28], d3: [0.86, 0.4], d4: [0.72, 0.27], d5: [0.96, 0.34], d6: [0.84, 0.3], d7: [0.95, 0.3], kb: [0.97, 0.25], kd: [0.96, 0.33], k3: [0.97, 0.4], k4: [0.97, 0.41], k5: [0.97, 0.42], k6: [0.97, 0.42], k7: [0.97, 0.46] };
  const mano = [null, null];
  const falso = (s, n) => N.doppione && N.doppione(s, n);
  function foto(q, l, sp) { const n = q.k + "-" + l, f = disegno(n); if (!f) return null; if (sp && N.specchio) { try { return N.specchio("nfc" + q.id.slice(3) + "-~" + n, f.cv); } catch (e) { /* com'e' */ } } return f.cv; }
  function posa(c, q, l, x, y, v, op, sp) {                  // op: sx sy giro a luce
    if (!q.F.p[l]) l = "g";
    const P = q.F.p[l], f = foto(q, l, sp) || (l !== "g" && foto(q, (l = "g"), sp)); if (!f) return null;
    const p = q.F.p[l]; c.save(); if (op.a !== undefined) c.globalAlpha *= op.a; c.translate(x, y); c.scale(v, 1); c.rotate(op.giro || 0); c.scale(q.z * (op.sx || 1), q.z * (op.sy || 1)); c.translate(-p[2], -p[3]); c.drawImage(f, 0, 0, p[0], p[1]);
    if (op.luce > 0.02) { c.globalCompositeOperation = "lighter"; c.globalAlpha *= cl(op.luce); c.drawImage(f, 0, 0, p[0], p[1]); }
    c.restore(); return P;
  }
  // che posa fare in una speciale: lettere separate da spazio, una per finestra attiva; prima c'e' sempre la carica
  const SPECIE = { fu: ["a", "v", "v"], fm: ["a", "a", "a h a v a v"], sc: ["a", "a", "a"], sm: ["b2", "b3", "e2 e2 e3 e4 e4"], in: ["a", "a", "a"], im: ["b2", "b2", "b2 b3 b2"], st: ["a", "t", "t"], sx: ["a", "a c a", "a v a c a v"], sa: ["a", "v", "a"], sd: ["e1", "g", "e1"], d1: ["a", "c", "a"], d2: ["a", "v", "a"], d3: ["a", "v", "a"], d4: ["a", "a", "a"], d5: ["a", "a c a", "a c a g a a"], d6: ["a", "v", "a"], d7: ["a", "a", "v"], kb: ["c", "a u u", "a k u k2 a k2"], kd: ["b1", "c", "b1"], k3: ["u", "c", "v u v"], k4: ["b1", "c", "b1"], k5: ["b1", "a u a", "b1"], k6: ["b1", "b1", "b1"], k7: ["b1", "c", "v u v"] };
  const CARICA = { sm: ["c", "c", "e1"], im: ["b1", "b1", "c"], sa: ["g", "g", "g"], sd: ["g", "g", "g"], st: ["p", "s", "s"], kd: ["c", "c", "g"], k3: ["c", "c", "c"], k4: ["g", "c", "g"], k5: ["g", "c", "g"], k6: ["g", "g", "g"], k7: ["g", "c", "c"] }, FINE = { im: ["b4", "b4", "b3"] };
  const volta = [{ k: -1, n: 0 }, { k: -1, n: 0 }];            // chi ha due pugni e due calci li alterna (solo disegno)
  const LUNGO = { L: 1, SB: 1, P: 1, SJ: 1, SF: 1, V: 1, SH: 1 };
  function figura(c, s, g, n) {
    const q = FF[g.id], v = g.verso, T = s.tick + n * 41, k = g.azione, m = k >= 0 ? N.tempi[g.id][k] : null, sp = !!s.giocatori[1 - n] && falso(s, n), P = q.F.p, b = s.giocatori[1 - n];
    if (s.muta && s.muta.i === n) return trasforma(c, s, g, n, sp);
    let pulse = 0, prima = 0, quale = 0, x = g.x, y = N.terra - g.y, giro = 0, sx = 1, sy = 1, l = "g";
    if (m) {
      m.attive.forEach((w, j) => { const pre = Math.min(w[0], 6), post = Math.max(1, Math.min(m.fine - w[1] + 1, m.attive.length > 1 ? 5 : k > 1 ? 14 : 9)), p = dolce((g.t - w[0] + pre) / pre) * dolce((w[1] - 1 + post - g.t) / post); if (p > pulse) { pulse = p; quale = j; } });
      prima = Math.sin(PI * cl(g.t / m.attive[0][0]));
    }
    const tipo = k > 1 ? q.tipi[k - 2] : "", finita = s.fase === "esito" || s.fase === "fine", ko = !g.vita && finita ? cl((121 - (s.fase === "fine" ? 0 : s.attesa)) / 48) : 0, hit = (g.colpito || 0) / 11;
    const entra = s.fase === "round" && !s.round.length && s.attesa > 85 && N.battute ? s.attesa - 85 : 0;
    const ombra = (w, a) => { if (!g.senzaOmbra) { c.save(); c.globalAlpha *= 0.42 * (1 - Math.min(0.6, g.y / 700)) * a; c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(x, N.terra + 3, w * q.z * 0.42, 20, 0, 0, 7); c.fill(); c.restore(); } };
    if (!g.senzaScia && !ko) luce(c, () => alone(c, x, y - q.alto * 0.5, q.alto * 0.75, q.col, 0.15 + 0.05 * Math.sin(T * 0.06) + 0.3 * Math.max(pulse, prima) * (k > 1 ? 1 : 0)));
    // entrata: piomba giu' di fronte, si presenta, poi un saltello e si mette in guardia
    if (entra > 22 || g.ballo !== undefined) {
      const tot = N.battute ? N.battute.durata : 345, da = entra ? tot - entra : 99, f = P.f && entra ? "f" : "v"; sy = 1 + 0.009 * Math.sin(T * 0.07); let r = g.ballo || 0;
      if (entra && da < 74 && (q.k === "d1" || q.k === "st")) return nasce(c, q, da, x, y, v, T, sp);
      if (entra && q.k === "sc" && P.n1) { if (da < 112) return scampa(c, q, da, x, y, v, T, sp); }
      if (entra && da > 73 && (q.k === "d1" || q.k === "st" || q.k === "sc")) { if (entra < 40) y -= 80 * Math.sin((PI * (40 - entra)) / 36); }
      else if (entra) { const u = da / 24; if (u < 1) y -= 860 * (1 - u) * (1 - u); else if (da < 42) { const e = (da - 24) / 18; sy *= 1 - 0.12 * Math.sin(PI * Math.min(1, e * 1.3)) * (1 - e); sx = 2 - sy; anello(c, x, N.terra, da - 24, 24, 620, q.col, 1); } if (entra < 40) y -= 80 * Math.sin((PI * (40 - entra)) / 18 / 2); if (da > 40 && entra > 46) r += 0.01 * Math.sin(T * 0.21); }
      ombra(P[f][0], 1); posa(c, q, f, x, y, g.ballo !== undefined ? 1 : v, { sx, sy, giro: r }, sp); viva(c, q, x, y, T, 0.6, v); return;
    }
    if (ko) {
      const u = dolce(ko);
      if (q.k === "d7") return crolla(c, s, q, g, x, y, v, T, sp);
      if (P.o4) return dorme(c, s, q, x, y, v, T, sp);
      if (P.t && q.k === "sx") { const a = dolce((ko - 0.25) / 0.3); ombra(P.t[0], 1); if (a < 1) posa(c, q, "h", x - v * 30 * u, y, v, { giro: -0.35 * u, a: 1 - a }, sp); const t = s.fase === "fine" ? 200 : 121 - s.attesa, e = cl((t - 38) / 36), f = foto(q, "t", sp); if (a > 0 && e <= 0) posa(c, q, "t", x - v * 60, y, v, { a }, sp); else if (e < 1 && a > 0 && f) schegge(c, f, P.t, q, x - v * 60, y, v, e, T, "#8d8790"); return; }
      if (P.z) { const a = dolce((ko - 0.3) / 0.28), e = ko * 48 - 27; ombra(P.z[0] * (0.7 + 0.3 * a), 1); if (a < 1) posa(c, q, "h", x - v * 30 * u, y, v, { giro: -0.3 * u, a: 1 - a * a, sy: 1 - 0.3 * a }, sp); if (a > 0) posa(c, q, "z", x - v * 30, y, v, { a, sy: 1 + 0.25 * (1 - a) + 0.008 * Math.sin(T * 0.06) }, sp); anello(c, x, N.terra, e, 24, 700, q.col, 1); return; }      // crolla, e resta li' sdraiato
      const d = P.h ? "h" : "g", p = P[d]; ombra(p[0], 1);
      posa(c, q, d, x - v * 40 * u, y - p[0] * 0.3 * q.z * Math.sin((PI / 2) * u), v, { giro: -1.42 * u }, sp); return;
    }
    if (m) {
      const pre = CARICA[q.k] || ["c", "c", "c"], sc = k > 1 ? SPECIE[q.k][k - 2].split(" ") : null, primo = m.attive[0][0], fuori = g.t >= m.attive[m.attive.length - 1][1] + (k > 1 ? 9 : 5);
      const w0 = volta[n]; if (g.t <= 2 && (w0.k !== k || w0.t > g.t)) w0.n++; w0.k = k; w0.t = g.t; const due = w0.n % 2;
      if (k === 0) l = pulse > 0.3 ? (due && P.u ? "u" : "a") : fuori ? "g" : P.c ? "c" : "g";
      else if (k === 1) l = P.k ? (pulse > 0.42 ? (due && P.k2 ? "k2" : "k") : P.j && g.t > 1 && (pulse > 0.04 || g.t < primo) ? "j" : "g") : P.c && q.k !== "sx" ? "c" : pulse > 0.25 ? "a" : "g";
      else if (g.t < primo - 3) l = pre[k - 2];
      else if (fuori) l = FINE[q.k] ? FINE[q.k][k - 2] : "g";
      else l = m.attive.length > 1 ? sc[quale % sc.length] : sc[0];
      const e = pulse;
      if (k === 0) { x += v * (34 * e - 16 * prima * (1 - e)); giro = 0.03 * e; }
      else if (k === 1) { if (P.k) { x += v * (40 * e - 12 * prima * (1 - e)); giro = 0.06 * prima * (1 - e) - 0.05 * e; } else { x += v * (96 * e - 26 * prima * (1 - e)); y -= 34 * e; giro = 0.13 * e - 0.07 * prima * (1 - e); } }
      else {
        x += v * (34 * e - 22 * prima * (1 - e)); giro = 0.02 * e - 0.04 * prima * (1 - e); sy *= 1 + 0.03 * e;
        if (LUNGO[tipo] && b && !g.y) { const d = Math.abs(b.x - g.x) - q.alto * 0.55, max = Math.min(m.r, 640) - 260; x += v * cl(d, 0, Math.max(0, max)) * e * 0.8; }      // chi colpisce lontano si allunga fin la'
        if (tipo === "SL" || tipo === "NI") x -= v * 40 * e;
        if (tipo === "C") { giro += 0.1 * e; }
      }
    } else if (hit > 0.15 || (g.stordito && s.fase === "lotta")) { l = P.h ? "h" : "g"; if (l === "g") giro = -0.16 * hit - 0.05; else giro = -0.05 * hit; x -= v * 14 * hit; if (s.gelo && hit > 0.6) x += T % 2 ? 6 : -6; }
    else if (g.y > 0) { l = P.s ? "s" : "c"; giro = g.vy > 0 ? -0.14 : 0.08; if (!P[l]) l = "g"; }
    else if (g.guardia > 2) { l = P.p ? "p" : P.c && g.piega > 2 ? "c" : "g"; giro = l === "p" ? -0.01 * g.guardia : -0.022 * g.guardia; x -= v * 2 * g.guardia; }
    else if (g.piega > 2) l = P.q ? "q" : P.c ? "c" : "g";
    else if (g.tenta || (s.lancio && s.lancio.i === n) || (g.presa && g.presa.misto !== undefined)) l = "a";
    else if (g.corsa > 0 || g.scatto) { l = P.w1 ? "w1" : P.c ? "c" : "g"; y -= 8 * Math.abs(Math.sin(T * 0.5)); }
    else if (g.andatura > 1) { const f = ((g.passi || 0) / 60) * PI; if (P.w2) l = Math.floor((g.passi || 0) / 34) % 2 ? "w1" : "w2"; y -= 13 * Math.abs(Math.sin(f)); giro = 0.03 * Math.sin(f); }
    // sul palco della vittoria: la sua posa, e Dio Scampa' mutato s'inchina, trionfa, evoca e accende il sole nero
    if (g.palco !== undefined && !m && l === "g" && P.v) l = q.k === "sm" ? ["e1", "v", "e3", "e4", "e4"][Math.floor(Math.max(0, g.palco - 46) / 42) % 5] : "v";
    if (!m && !hit && l === "g") { const r = Math.sin(T * 0.07); sy *= 1 + 0.011 * r; sx *= 1 - 0.006 * r; }
    if (g.piega && l === "g") { sy *= 1 - 0.035 * g.piega; sx *= 1 + 0.014 * g.piega; }
    if (g.atterra) { const a = g.atterra / 6; sy *= 1 - 0.07 * a; sx *= 1 + 0.05 * a; }
    if (g.presa) { giro += Math.min(0.5, (g.presa.lean || 0) * 0.6); y += (g.presa.giu || 0) * 0.4; }
    if (!P[l]) l = "g";
    const p = P[l];
    ombra(p[0], 1);
    if (!g.senzaScia) { if (k > 1) sotto(c, s, q, g, b, k, tipo, pulse, prima, quale, x, y, v, T); viva(c, q, x, y, T, 0.5 + Math.max(pulse, prima), v); }
    if (((tipo === "C" || tipo === "SJ") && pulse > 0.3) || g.scatto) { posa(c, q, l, x - v * 80, y, v, { giro, sx, sy, a: 0.14 }, sp); posa(c, q, l, x - v * 42, y, v, { giro, sx, sy, a: 0.24 }, sp); }
    if (q.k === "d6" && tipo === "SD" && b && g.t > 8 && g.t < m.fine - 10) posa(c, q, l, 2 * b.x - x, y, -v, { giro, sx, sy, a: 0.85, luce: 0.25 }, sp);      // do de mi: un altro lui dall'altra parte
    posa(c, q, l, x, y, v, { giro, sx, sy, luce: hit > 0.6 ? 0.35 * hit : k > 1 ? 0.28 * prima * (1 - pulse) * (0.6 + 0.4 * Math.sin(T * 0.8)) : 0 }, sp);
    const M = MANO[q.k], ap = P.a || p, qx = (M[0] * ap[0] - ap[2]) * q.z, qy = (M[1] * ap[1] - ap[3]) * q.z, mx = x + v * qx, my = y + qy;
    mano[n] = [mx, N.terra - my];
    if (!g.senzaScia && m) colpi(c, s, q, g, b, k, tipo, pulse, prima, quale, x, y, v, mx, my, T);
  }
  // due entrate tutte loro: la fenice nasce dal cuore, il maledetto esce dal sigillo e spezza le catene
  function nasce(c, q, da, x, y, v, T, sp) {
    const P = q.F.p, H = q.alto;
    if (q.k === "d1") {
      const u = cl((da - 30) / 34), cy = y - H * 0.6, b = 1 + 0.16 * Math.max(0, Math.sin(da * 0.5)), f = foto(q, "v", sp);
      luce(c, () => alone(c, x, cy, 330 * b * cl(da / 12), da < 34 ? "#3affd8" : q.col, 0.8)); if (da < 60) pezzo(c, "cuore", x, cy, 180 * b * esce(da / 14), 0, cl((60 - da) / 8), 1);
      if (u > 0 && u < 1 && f) schegge(c, f, P.v, q, x, y, v, 1 - u, T, "#ffb03a"); else if (u >= 1) posa(c, q, "v", x, y, v, { luce: cl((74 - da) / 10) * 0.5 }, sp);
      if (da > 24) for (let j = 0; j < 14; j++) { const e = ((da - 24 + j * 3) % 30) / 30, g = j * 0.45 + da * 0.05; c.save(); c.globalAlpha = Math.sin(PI * e) * cl((74 - da) / 12); c.fillStyle = j % 2 ? q.col : "#ffe08a"; c.beginPath(); c.ellipse(x + 300 * e * Math.cos(g), cy + 300 * e * Math.sin(g), 14, 5, g, 0, 7); c.fill(); c.restore(); }
      anello(c, x, cy, da - 58, 26, 900, q.col, 0); return;
    }
    const su = esce((da - 12) / 34), r = 250 * esce(da / 14), a = cl((74 - da) / 16);
    c.save(); c.translate(x, N.terra + 4); c.scale(1, 0.2); c.globalAlpha = a; c.lineJoin = "round"; c.fillStyle = "rgba(20,2,4,.7)"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.rotate(da * 0.02);
    [[26, rgba(q.col, 0.35)], [9, q.col], [3, "#fff0c8"]].forEach((k) => { c.lineWidth = k[0]; c.strokeStyle = k[1]; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.84, 0, 7); c.stroke(); c.beginPath(); for (let j = 0; j < 8; j++) { const g = (j * 6 * PI) / 7; c.lineTo(r * 0.84 * Math.cos(g), r * 0.84 * Math.sin(g)); } c.stroke(); }); c.restore();
    c.save(); c.beginPath(); c.rect(x - 700, -200, 1400, N.terra + 204); c.clip(); posa(c, q, da < 52 ? "f" : "v", x, y + H * 1.04 * (1 - su), v, { luce: 0.3 * (1 - su) }, sp); c.restore();
    for (let j = -2; j < 3; j++) fiamma(c, x + j * 105, N.terra + 8, 100, 230 * Math.sin(PI * cl(da / 62)) * (1 - 0.15 * Math.abs(j)), T + j * 9, q.col, q.col2, 0.85 * a);
    const t = da - 50, k = cl(t / 20); [[-430, -760], [430, -760], [-520, -250], [520, -250]].forEach((d, j) => { if (da > 20 && k < 1) { const X = x + d[0], Y = N.terra + d[1], px = x + d[0] * 0.16, py = y - H * (j < 2 ? 0.62 : 0.5); if (t < 0) cadena(c, X, Y, px, py, 20 * Math.sin(T * 0.8 + j), cl((da - 20) / 8)); else { cadena(c, X + d[0] * k, Y - 90 * k, X + (px - X) * 0.45 + d[0] * k, Y + (py - Y) * 0.45 + 260 * k * k, 60, 1 - k); } } });
    if (t > 0) anello(c, x, y - H * 0.55, t, 22, 820, q.col2, 0);
  }
  const piume = (c, x, y, e, n, seme, a) => { c.save(); for (let j = 0; j < n; j++) { const r = caso(seme + j), u = (e * (0.7 + 0.6 * r)) / 60; if (u <= 0 || u >= 1.6) continue; const X = x + (r - 0.5) * 300 + (caso(seme + j + 30) - 0.5) * 620 * esce(u), Y = Math.min(N.terra - 4, y - 190 * Math.sin(PI * Math.min(1, u)) * caso(seme + j + 9) + 330 * u * u); c.save(); c.globalAlpha *= a * cl((1.6 - u) * 2); c.translate(X, Y); c.rotate(r * 6 + 0.9 * Math.sin(e * 0.09 + j * 2)); c.beginPath(); c.moveTo(-19, 0); c.quadraticCurveTo(-4, -10, 19, 0); c.quadraticCurveTo(-4, 9, -19, 0); c.fillStyle = j % 3 ? "#3a3550" : "#d9cfbf"; c.fill(); c.lineWidth = 2.5; c.strokeStyle = "#120b1c"; c.stroke(); c.restore(); } c.restore(); };
  // Dio Scampà arriva legato come una mummia, trema, spezza le catene, e atterra di schianto
  function scampa(c, q, da, x, y, v, T, sp) {
    const P = q.F.p, H = q.alto, su = esce(da / 20), rompi = da - 50, l = da < 50 ? "n1" : da < 80 ? "n2" : "n3", forza = cl((da - 20) / 30) * (da < 50 ? 1 : 0), Y = y - 760 * (1 - su) - (l === "n2" ? 95 * Math.sin(PI * cl(rompi / 30)) : 0);
    luce(c, () => { alone(c, x, y - H * 0.95, 330 * cl(da / 20), q.col2, 0.45 * cl((112 - da) / 20)); if (da > 20) alone(c, x, Y - H * 0.5, 260 + 130 * forza, "#ffc23a", 0.55 * forza); });
    c.save(); c.globalAlpha *= 0.42 * su; c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(x, N.terra + 3, P[l][0] * q.z * 0.42, 20, 0, 0, 7); c.fill(); c.restore();
    const giu = l === "n3" ? cl(1 - (da - 80) / 9) : 0;
    posa(c, q, l, x + (forza ? 7 * forza * Math.sin(T * 1.9) : 0), Y, v, { sx: 1 + 0.02 * forza * Math.sin(T * 1.3) + 0.06 * giu, sy: 1 - 0.1 * giu, luce: 0.45 * forza * (0.5 + 0.5 * Math.sin(T * 0.6)) + 0.8 * cl(1 - rompi / 8) * (rompi >= 0 ? 1 : 0) }, sp);
    if (rompi >= 0) {
      anello(c, x, y - H * 0.5, rompi, 26, 900, "#ffc23a", 0); anello(c, x, N.terra, da - 80, 24, 720, q.col, 1);
      c.save(); for (let j = 0; j < 16; j++) { const g = (j * PI) / 8 + caso(j), e = rompi, a = cl((40 - e) / 14); if (a <= 0) break; c.save(); c.globalAlpha *= a; c.translate(x + Math.cos(g) * (70 + 15 * e), y - H * 0.55 + Math.sin(g) * (60 + 11 * e) + 0.42 * e * e); c.rotate(g + e * 0.3 * (j % 2 ? 1 : -1)); c.lineWidth = 13; c.strokeStyle = "#2a1606"; c.beginPath(); c.arc(0, 0, 15, 0.5, 5.4); c.stroke(); c.lineWidth = 7; c.strokeStyle = "#f0b838"; c.stroke(); c.restore(); } c.restore();
      piume(c, x, y - H * 0.6, rompi, 12, 3, 1);
    }
  }
  // la sua caduta: se e' mutato torna gufo, cede in ginocchio, e si addormenta
  function dorme(c, s, q, x, y, v, T, sp) {
    const P = q.F.p, t = s.fase === "fine" ? 200 : 121 - s.attesa, L = P.o1 ? [[0, "o1"], [26, "o2"], [52, "o3"], [80, "o4"]] : [[0, "h"], [20, "o3"], [56, "o4"]]; let i = L.length - 1; while (i && t < L[i][0]) i--;
    const l = L[i][1], e = t - L[i][0], u = i ? cl(1 - e / 8) : 0, trema = l === "o1" ? 6 * Math.sin(T * 1.8) : 0;
    c.save(); c.globalAlpha *= 0.4; c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(x, N.terra + 3, P[l][0] * q.z * 0.44, 18, 0, 0, 7); c.fill(); c.restore();
    if (u > 0) posa(c, q, L[i - 1][1], x, y, v, { a: u }, sp);
    posa(c, q, l, x + trema, y, v, { a: i ? cl(e / 5 + 0.3) : 1, sy: 1 - 0.05 * u + (l === "o4" ? 0.012 * Math.sin(T * 0.05) : 0), luce: P.o1 && i === 1 ? 0.7 * u : 0 }, sp);
    if (i) piume(c, x, y - q.alto * 0.45, t - L[1][0], 14, 11, 1);
  }
  // quello che ognuno ha sempre addosso: scariche, braci, piume di luce
  function viva(c, q, x, y, T, a, v) {
    if (N.spoglio) return;
    const H = q.alto;
    if (q.k === "fu" || q.k === "fm") { const n = Math.floor(T / 7); if (caso(n) < 0.3 + 0.5 * a) luce(c, () => { for (let j = 0; j < 2; j++) { const r = n * 3 + j, x1 = x + (caso(r) - 0.5) * H * 0.6, y1 = y - H * (0.3 + 0.5 * caso(r + 9)); saetta(c, x1, y1, x1 + (caso(r + 5) - 0.5) * 230, y1 + (caso(r + 7) - 0.5) * 190, r, q.col, 2.6, 0.4 * a + 0.2, 0.34); } }); }
    else if (/^(st|sx|sa|sd|d1|k[d3-7])$/.test(q.k)) { c.save(); for (let j = 0; j < 9; j++) { const d = 50 + 30 * caso(j), e = (T + caso(j + 20) * d) % d, u = e / d; c.globalAlpha = 0.75 * Math.sin(PI * u); c.fillStyle = j % 3 ? q.col : q.col2; c.beginPath(); c.arc(x + (caso(j + 40 + Math.floor((T + caso(j + 20) * d) / d)) - 0.5) * H * 0.85 + 10 * Math.sin(T * 0.1 + j), y - H * (0.1 + 0.95 * u), 2.5 + 3.5 * caso(j + 3), 0, 7); c.fill(); } c.restore(); }
    else if (q.k === "sm" || q.k === "d7") { c.save(); for (let j = 0; j < 7; j++) { const g = T * 0.02 + (j * PI) / 3.5, r = H * (0.42 + 0.06 * Math.sin(T * 0.05 + j)); c.globalAlpha = 0.5 + 0.4 * Math.sin(T * 0.13 + j * 2); c.fillStyle = q.col2; const px = x + r * Math.cos(g), py = y - H * 0.62 + r * 0.34 * Math.sin(g), z = 5 + 3 * Math.sin(T * 0.2 + j); c.beginPath(); for (let i = 0; i < 8; i++) { const w = (i * PI) / 4, k = i % 2 ? z * 0.3 : z * 1.7; c.lineTo(px + k * Math.cos(w), py + k * Math.sin(w)); } c.fill(); } c.restore(); }
  }
  // effetti dietro al corpo
  function sotto(c, s, q, g, b, k, tipo, p, prima, quale, x, y, v, T) {
    if (N.spoglio) return;
    if (q.k === "k7" && tipo === "SQ") { c.save(); c.globalAlpha = 0.72 * cl(g.t / 12) * cl((N.tempi[g.id][k].fine - g.t) / 10); const b0 = c.createRadialGradient(x, y - 300, 260, x, y - 300, 1000); b0.addColorStop(0, "#05020a"); b0.addColorStop(0.55, "rgba(5,2,10,.85)"); b0.addColorStop(1, "rgba(5,2,10,0)"); c.fillStyle = b0; c.fillRect(x - 1000, y - 1300, 2000, 2000); c.restore(); }      // se stua el sol
    if (tipo === "Q" || tipo === "SQ") {
      const m = N.tempi[g.id][k], r = tipo === "Q" ? 820 : 1500, t0 = m.attive[quale][0], e = cl((g.t - t0 + 4) / (tipo === "Q" ? 22 : 15));
      if (g.t > t0 - 5) { anello(c, x, N.terra, g.t - t0 + 4, 24, r * 0.7, q.col, 1); for (let j = 1; j < (tipo === "Q" ? 8 : 12); j++) { const d = (j * r) / 12, w = cl(1 - Math.abs(e * 1.25 - j / (tipo === "Q" ? 8 : 12)) * 3.4); [1, -1].forEach((z) => { if (x + z * d > -80 && x + z * d < 2000) fiamma(c, x + z * d, N.terra + 8, 74, (150 + 90 * caso(j)) * w * (tipo === "SQ" ? 1.5 : 1), T + j * 7, q.col, q.col2, w); }); } }
    }
    if (q.k === "sc" && tipo === "SH" || q.k === "fu" && tipo === "TA") luce(c, () => alone(c, x, y - q.alto * 0.9, 420, q.col2, 0.6 * Math.max(p, prima)));
  }
  const OCIO = { k6: [592, 196, "#16c4c4", "#c8fff6"], k7: [457, 337, "#ff2a1a", "#ffb0a0"] };
  const BOCCA = { kd: [[485, 150]], k3: [[655, 236]], k4: [[676, 232], [432, 360]], k5: [[744, 232], [520, 118], [448, 205]], k6: [[690, 250]], k7: [[690, 262]] };      // da dove esce il fuoco nella posa col soffio, una voce per bocca
  // effetti davanti al corpo
  function colpi(c, s, q, g, b, k, tipo, p, prima, quale, x, y, v, mx, my, T) {
    if (N.spoglio) return;
    const m = N.tempi[g.id][k], bx = b ? b.x : x + v * 400, by = b ? N.terra - b.y - 230 : y - 230, H = q.alto;
    if (k === 0) { if (p > 0.4) { if (/^(fm|sc|sm|im|st|sx|sd|k[d3-7])$/.test(q.k)) artigli(c, mx - v * 30, my, v, p - 0.3, 74, q.col, 3, 0.2); else if (!/^(d1|d2|d6|in|fu|kb)$/.test(q.k)) luce(c, () => alone(c, mx, my, 110, q.col2, 0.7 * p)); } return; }
    if (k === 1) { if (p > 0.4) { const K = q.F.p.k2 && volta[g === s.giocatori[1] ? 1 : 0].n % 2 ? q.F.p.k2 : q.F.p.k, r = q.F.p.j || q.F.p.k2 || q.F.p.z ? [x + v * (K[0] - K[2] - 30) * q.z, y - H * (q.F.p.z && !q.F.p.k2 ? 0.86 : K === q.F.p.k ? 0.55 : 0.85)] : q.F.p.k ? [x + v * 210, y - H * 0.56] : [x + v * H * 0.42, y - H * 0.42]; c.save(); c.translate(r[0], r[1]); c.scale(v, 1); c.globalAlpha *= p - 0.25; c.strokeStyle = "#ffffff"; c.lineCap = "round"; c.lineWidth = 9; c.beginPath(); c.arc(-40, 0, 96, -1.1, 1.1); c.stroke(); c.strokeStyle = q.col; c.lineWidth = 16; c.beginPath(); c.arc(-56, 0, 112, -0.9, 0.9); c.stroke(); c.restore(); } return; }
    if (!p && prima && k > 1) { luce(c, () => { const r = (k === 4 ? 210 : 130) * prima; alone(c, x + v * H * 0.1, y - H * 0.55, r * 1.6, q.col, 0.6 * prima); alone(c, x + v * H * 0.1, y - H * 0.55, r * 0.5, "#ffffff", 0.6 * prima); }); return; }
    if (tipo === "NI") {                                       // arriva addosso all'altro, ovunque sia entro portata
      const e = g.t - m.attive[0][0], ok = Math.abs(bx - x) < m.r + 90, X = ok ? bx : x + v * 560;
      if (e < -9 || e > 16) return; const a = cl((e + 9) / 5) * cl((16 - e) / 9);
      if (q.k === "fu") luce(c, () => { saetta(c, X - 60, -30, X, N.terra, 7 + (T >> 2), q.col, 13, a); saetta(c, X + 90, -30, X, N.terra, 19 + (T >> 2), q.col, 7, a * 0.8); alone(c, X, N.terra - 40, 260, q.col, a); });
      else if (q.k === "sa") fiamma(c, X, N.terra + 10, 210, 470 * a, T, q.col, q.col2, a);
      else if (OCIO[q.k]) { const w = OCIO[q.k], ox = x + v * (w[0] - q.F.p.b1[2]) * q.z, oy = y + (w[1] - q.F.p.b1[3]) * q.z; luce(c, () => { c.save(); c.translate(ox, oy); c.rotate(Math.atan2(by - oy, v * (X - ox)) * v); raggio(c, 0, 0, v, Math.hypot(X - ox, by - oy), 46, T, w[2], w[3], a); c.restore(); alone(c, X, by, 210, w[2], a); }); }      // lo sguardo: parte dall'occhio e arriva addosso
      else luce(c, () => { const ox = x + v * 30, oy = y - H * 0.72; [-1, 1].forEach((z) => raggio(c, ox + z * 120, oy, v, Math.abs(X - ox) + 40, 34, T + z, q.col, q.col2, a * 0.9)); alone(c, X, by, 190, q.col, a); });
      return;
    }
    if (tipo === "L" || tipo === "P" || tipo === "V") {
      if (q.k === "sc" || q.k === "st") cadena(c, mx - v * 40, my, mx + v * (q.k === "st" ? 250 : 210) * p, my + 20 * Math.sin(T * 0.3), 24 * (1 - p), p, q.k === "sc");
      else if (q.k === "d2") luce(c, () => { for (let j = 0; j < 3; j++) saetta(c, mx, my, mx + v * (210 + 40 * j) * p, my + (j - 1) * 90, j * 5 + (T >> 1), q.col, 8, p, 0.3); alone(c, mx, my, 200, q.col, p); });
      else if (q.k === "d4") artigli(c, x + v * 250, y - 130, v, p, 150, q.col, 1, 1.2);
      else if (q.k === "d7") { luce(c, () => alone(c, mx, my, 240, q.col, p)); pezzo(c, "vortice", mx + v * 110, my, 250 * p, -T * 0.2, p, v); }
      else if (q.k !== "sm" && q.k !== "im" && q.k !== "sa") artigli(c, mx - v * 20, my, v, p, 120, q.col, 3, quale % 2 ? -0.5 : 0.3);
      if (q.k === "sa") luce(c, () => alone(c, mx, my, 190, q.col, p));
      return;
    }
    if (tipo === "C") { luce(c, () => alone(c, x + v * H * 0.35, y - H * 0.5, 230, q.col, 0.8 * p)); return; }
    if (tipo === "SL" && p > 0.03) {
      const B = BOCCA[q.k], da = B ? B.map((w) => [x + v * (w[0] - q.F.p.b1[2]) * q.z, y + (w[1] - q.F.p.b1[3]) * q.z]) : [q.k === "sd" ? [x + v * 55, y - H * 0.58] : [mx - v * 40, my - 6]], o = da[0];
      for (let j = da.length - 1; j >= 0; j--) { c.save(); c.translate(da[j][0], da[j][1]); if (j) c.rotate(v * Math.atan2((o[1] - da[j][1]) * 0.9, 900)); raggio(c, 0, 0, v, 2700, (j ? 95 : 190) * p, T + j * 11, j && q.k === "k4" ? "#ff8a1e" : q.col, q.col2, p); c.restore(); }
      luce(c, () => { for (let j = 0; j < 3; j++) saetta(c, o[0], o[1], o[0] + v * (500 + 300 * j), o[1] + (j - 1) * 130, j + (T >> 1), q.col2, 5, p * 0.7, 0.2); }); return;
    }
    if (tipo === "SH" && p > 0.03) {
      if (q.k === "sc") { pezzo(c, "lune", x + v * (230 + 190 * p), y - H * 0.5, 760 * (0.5 + 0.5 * p), 0, p, v); pezzo(c, "lune", x + v * (130 + 120 * p), y - H * 0.5, 560 * (0.5 + 0.5 * p), 0.3, p * 0.5, v); }
      else if (q.k === "in") { rubini(c, mx + v * 90, my, 300, p, 0.3, q.col, "#ff9aa8"); luce(c, () => alone(c, mx + v * 60, my, 420, q.col, p)); }
      else if (q.k === "sa") { [0, 1, 2].forEach((j) => fiamma(c, x + v * (250 + 170 * j), N.terra + 8, 170, (300 + 90 * j) * p, T + j * 11, q.col, q.col2, p)); rubini(c, mx, my, 220, p, 0.1, q.col, q.col2); }
      else luce(c, () => { for (let j = 0; j < 7; j++) saetta(c, mx, my, mx + v * (520 + 60 * caso(j)) * p, my + (j - 3) * 120, j * 3 + (T >> 1), q.col, 9, p, 0.22); alone(c, mx, my, 380, q.col, p); });
      return;
    }
    if (tipo === "SB" && p > 0.2 && quale !== 1) { rubini(c, bx, by, 200, p * 0.8, quale, q.col, q.col2); return; }
    if (tipo === "SJ" && p > 0.05) {
      const a = [0.3, -0.5, 0.9, -1.0, 0.1, 0][quale], r = quale > 4 ? 260 : 170, X = Math.abs(bx - x) < m.r + 130 ? bx - v * 40 : x + v * 330; artigli(c, X, by - 20 + 40 * Math.sin(quale * 2.4), v, p, r, q.col, q.k === "d5" ? 2 : 4, a);
      luce(c, () => { alone(c, X, by, 240, q.col, 0.7 * p); if (q.k === "fm") for (let j = 0; j < 3; j++) saetta(c, X, by, X + v * (caso(j + quale) - 0.3) * 460, by + (caso(j + 9 + quale) - 0.5) * 460, j + quale * 7 + (T >> 1), q.col, 7, p, 0.3); });
      return;
    }
    if (tipo === "SD" && p > 0.05) { pezzo(c, "turbine", bx + v * 62, by, 380 * (0.5 + 0.5 * p), 0, p, v); pezzo(c, "turbine", bx - v * 62, by, 380 * (0.5 + 0.5 * p), 0, p, -v); }
  }
  // quello che riempie lo schermo sta sopra a tutti
  const davanti0 = N.davanti;
  N.davanti = function (c, s) {
    if (davanti0) davanti0(c, s);
    if (s.fase === "round" && !s.round.length && N.battute && s.attesa > 85) {      // Imperatore degli Imperatori si presenta col nome della prima forma
      const da = N.battute.durata - s.attesa + 85; if (da > 58 && da < 116) s.giocatori.forEach((g) => { if (FF[g.id] && FF[g.id].k === "d1" && !s.dio) targa(c, PRIMA, FF[g.id], da - 58, 58); });
    }
    if (s.fase !== "lotta") return;
    if (s.muta) return cartello(c, s);
    if (N.spoglio) return;
    s.giocatori.forEach((a, n) => {
      const q = FF[a.id]; if (!q || a.azione !== 4) return;
      const m = N.tempi[a.id][4], t = a.t, T = s.tick, b = s.giocatori[1 - n], v = a.verso, by = N.terra - b.y - 230, ultimo = m.attive[m.attive.length - 1][0]; let p = 0, quale = 0;
      m.attive.forEach((w, j) => { const z = cl((t - w[0] + 5) / 5) * cl((w[1] + 7 - t) / 7); if (z > p) { p = z; quale = j; } });
      if (q.k === "fu") {
        velo(c, "#050a20", 0.42 * cl(t / 14) * cl((m.fine - t) / 14));
        luce(c, () => { const X = quale === 4 ? [-150, 0, 150] : [(quale % 2 ? 1 : -1) * 40]; if (p > 0.05) { X.forEach((d, j) => saetta(c, b.x + d * 2.2, -40, b.x + d * 0.4, N.terra, quale * 11 + j * 5 + (t >> 2), q.col, quale === 4 ? 16 : 11, p)); alone(c, b.x, N.terra - 120, 420, q.col, 0.9 * p); } if (t % 11 < 5) saetta(c, 1920 * caso(t - (t % 11)), -40, 1920 * caso(t - (t % 11) + 3), 420 + 300 * caso(t), t - (t % 11), q.col, 5, 0.7); });
        if (quale === 4) velo(c, "#eaf4ff", 0.5 * cl(1 - Math.abs(t - ultimo) / 5));
      } else if (q.k === "sm") {
        const buio = cl(t / 20) * cl((m.fine - t) / 14), cx = 960, cy = 250, r = 150 * esce((t - 8) / 26) * (1 + 0.5 * dolce((t - ultimo + 10) / 12)); velo(c, "#05030f", 0.62 * buio);
        luce(c, () => { alone(c, cx, cy, r * 3.6, q.col, 0.8 * buio); for (let j = 0; j < 26; j++) { const g = (j * PI) / 13 + T * 0.006, l = r * (1.35 + 0.5 * caso(j) + 0.18 * Math.sin(T * 0.2 + j)); c.fillStyle = rgba(j % 2 ? q.col : q.col2, 0.85 * buio); c.beginPath(); c.moveTo(cx + r * 0.98 * Math.cos(g - 0.07), cy + r * 0.98 * Math.sin(g - 0.07)); c.lineTo(cx + l * Math.cos(g), cy + l * Math.sin(g)); c.lineTo(cx + r * 0.98 * Math.cos(g + 0.07), cy + r * 0.98 * Math.sin(g + 0.07)); c.fill(); } });
        if (p > 0.05) { c.save(); c.globalCompositeOperation = "lighter"; const w = quale === 4 ? 210 : 90, g = c.createLinearGradient(cx, cy, b.x, N.terra); g.addColorStop(0, rgba(q.col2, p)); g.addColorStop(1, rgba(q.col, 0.5 * p)); c.fillStyle = g; c.beginPath(); c.moveTo(cx - r * 0.7, cy); c.lineTo(b.x - w, N.terra); c.lineTo(b.x + w, N.terra); c.lineTo(cx + r * 0.7, cy); c.fill(); c.restore(); }
        c.save(); c.globalAlpha *= buio; c.fillStyle = "#07040c"; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = q.col2; c.stroke(); c.restore();
        if (p > 0.05) rubini(c, b.x, by, 190 + 110 * (quale === 4), p, quale, q.col, q.col2);
      } else if (q.k === "d7") {
        const buio = cl(t / 20) * cl((m.fine - t) / 14), r = 120 + 380 * dolce((t - 12) / 40) + 160 * (quale === 4 ? p : 0); velo(c, "#0a0216", 0.55 * buio);
        luce(c, () => alone(c, b.x, by - 30, r * 1.5, q.col, 0.7 * buio));
        pezzo(c, "vortice", b.x, by - 30, r * 1.5, -T * 0.13, buio * 0.9, v); pezzo(c, "vortice", b.x, by - 30, r, -T * 0.2, buio, v);
        c.save(); c.globalAlpha *= buio; c.fillStyle = "#04010a"; c.beginPath(); c.arc(b.x, by - 30, r * 0.16, 0, 7); c.fill(); for (let j = 0; j < 16; j++) { const e = ((T + j * 9) % 46) / 46, g = j * 2.4 + e * 3, l = r * 1.2 * (1 - e); c.fillStyle = j % 2 ? q.col2 : "#ffffff"; c.globalAlpha = buio * Math.sin(PI * e); c.beginPath(); c.arc(b.x + l * Math.cos(g), by - 30 + l * 0.8 * Math.sin(g), 5, 0, 7); c.fill(); } c.restore();
        if (quale === 4) velo(c, "#ffffff", 0.75 * cl(1 - Math.abs(t - ultimo) / 6));
      }
    });
  };

  // ================================================================== trasformazioni
  function schegge(c, f, P, q, x, y, v, u, T, col) {          // il disegno va in pezzi che volano via: u 0 intero, 1 sparito
    const L = 46, z = q.z; c.save(); c.translate(x, y); c.scale(v * z, z); c.translate(-P[2], -P[3]);
    for (let j = 0, yy = 0; yy < P[1]; yy += L) for (let xx = 0; xx < P[0]; xx += L, j++) {
      const r = caso(j * 1.7), e = cl(u * 1.7 - r * 0.7); if (e >= 1) continue; const dx = (xx - P[0] / 2) * e * 0.9 + (caso(j + 50) - 0.5) * 120 * e, dy = (yy - P[1] / 2) * e * 0.7 - 150 * e * e, k = 1 - 0.75 * e;
      c.globalAlpha = 1 - e; c.save(); c.translate(xx + L / 2 + dx, yy + L / 2 + dy); c.rotate((r - 0.5) * 3 * e); c.scale(k, k); if (e > 0.06) { c.beginPath(); c.moveTo(-L * 0.55, -L * 0.3); c.lineTo(0, -L * 0.6); c.lineTo(L * 0.55, 0); c.lineTo(0, L * 0.6); c.closePath(); c.clip(); } c.drawImage(f, xx, yy, L, L, -L / 2, -L / 2, L + 0.6, L + 0.6); if (e > 0.06) { c.globalCompositeOperation = "source-atop"; c.fillStyle = rgba(col, 0.75 * cl(e * 2)); c.fillRect(-L, -L, 2 * L, 2 * L); } c.restore();
    }
    c.restore();
  }
  const SCENA = { fm: ["g", "m2", "m3", "g"], sm: ["g", "m2", "m3", "m4"], im: ["g", "m2", "m3", "g"], sx: ["g", "m2", "m3", "g"], sd: ["g", "m2", "m2", "g"], kd: ["g", "m2", "m3", "g"], k3: ["g", "m1", "m2", "m3", "m4", "g"] }, PELLI = ["g", "m2", "m3", "g"];
  function trasforma(c, s, g, n, sp) {
    const q = s.muta, t = q.t, A = FF[q.da], B = FF[q.a], D0 = dura(q.da), m = META(D0), v = g.verso, T = s.tick, x = g.x + (t < m ? 6 * Math.sin(T * 1.9) * cl(t / 20) : 0), y = N.terra - g.y, H = B.alto;
    luce(c, () => alone(c, x, y - H * 0.5, H * 1.1, t < m ? A.col : B.col, 0.35 + 0.4 * cl(1 - Math.abs(t - m) / 30)));
    c.save(); c.globalAlpha *= 0.4; c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(x, N.terra + 3, 200, 20, 0, 0, 7); c.fill(); c.restore();
    if (D0 === CORTA) {                                        // Imperatore degli Imperatori: in schegge d'oro, resta il cuore, e attorno al cuore nasce l'altra forma
      const fa = foto(A, "g", sp), fb = foto(B, "v", sp) || foto(B, "g", sp), u = cl((t - 4) / 30), w = cl((t - 40) / 28), cy = y - H * 0.6, batte = 1 + 0.18 * Math.max(0, Math.sin(t * 0.42));
      if (u < 1 && fa) schegge(c, fa, A.F.p.g, A, x, y, v, u, T, "#ffcf4a");
      if (t > 12 && t < 64) { luce(c, () => alone(c, x, cy, 260 * batte, "#3affd8", 0.8 * cl((t - 12) / 10) * cl((64 - t) / 10))); pezzo(c, "cuore", x, cy, 170 * batte * esce((t - 12) / 10), 0, cl((64 - t) / 8), 1); }
      if (w > 0) { const l = t > 72 ? "g" : foto(B, "v", sp) ? "v" : "g"; if (w < 1 && fb) schegge(c, fb, B.F.p[l], B, x, y, v, 1 - w, T, "#ffe08a"); else posa(c, B, l, x, y, v, { sy: 1 - 0.05 * Math.sin(PI * cl((t - 72) / 10)) }, sp); }
    } else {
      const l = SCENA[B.k] || PELLI, L = l.length, e = t / (D0 - 8), i = Math.min(L - 1, Math.floor(e * L)), u = e * L - i, su = i === 0 ? A : B, k = dolce((u - 0.72) / 0.28), sc = 1 + 0.03 * Math.sin(t * 0.9);
      posa(c, su, l[i], x, y, v, { sx: sc, sy: 2 - sc, luce: 0.4 * k + 0.15 * (i === L - 2) }, sp); if (i < L - 1 && k > 0) posa(c, B, l[i + 1], x, y, v, { a: k, luce: 0.5 * k }, sp);
      if (t > 8 && t < D0 - 16) luce(c, () => { for (let j = 0; j < 3; j++) { const r = (t >> 2) * 5 + j; saetta(c, x + (caso(r) - 0.5) * 760, i > 1 ? y - H * 1.3 * caso(r + 2) : -30, x + (caso(r + 7) - 0.5) * 200, y - H * (0.2 + 0.6 * caso(r + 4)), r, t < m ? A.col : B.col, 6, 0.75, 0.24); } });
      if (B.k === "sd" || B.k === "sx" || B.k === "im" || /^k[d34]$/.test(B.k)) for (let j = -2; j < 3; j++) fiamma(c, x + j * 130, N.terra + 8, 110, 260 * Math.sin(PI * cl((t - m + 30) / 52)) * (1 - 0.16 * Math.abs(j)), T + j * 9, B.col, B.col2, 0.85);
    }
    anello(c, x, y - H * 0.45, t - m, 30, 1500, B.col, 0); anello(c, x, N.terra, t - m, 34, 1300, B.col2, 1);
    viva(c, t < m ? A : B, x, y, T, 1.2, v); mano[n] = [x, 300];
  }
  const PRIMA = "Fenice";
  function cartello(c, s) {                                   // il nome nuovo, grande, appena ha finito di cambiare
    const q = s.muta, D0 = dura(q.da), m = META(D0), e = q.t - m; velo(c, "#ffffff", 0.7 * cl(1 - Math.abs(e) / 6));
    if (e >= 2) targa(c, N.dati[q.a].nome, FF[q.a], e, D0 - m);
  }
  function targa(c, nome, B, e, dur) {
    const u = esce((e - 2) / 10), a = cl((dur - e) / 7); nome = nome.toUpperCase();
    c.save(); c.globalAlpha *= a; c.translate(960, 250); c.rotate(-0.03); c.fillStyle = "rgba(10,6,20,.72)"; c.fillRect(-1100, -74 * u, 2200, 148 * u); c.fillStyle = B.col; c.fillRect(-1100, -80 * u, 2200, 7); c.fillRect(-1100, 74 * u, 2200, 7);
    c.scale(1.5 - 0.5 * u, 1.5 - 0.5 * u); c.font = "italic 900 104px NFC,'Arial Black',Impact,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 20; c.strokeStyle = "#120a18"; c.strokeText(nome, 0, 4, 1680); c.fillStyle = B.col2; c.fillText(nome, 0, 4, 1680); c.restore();
  }
  function crolla(c, s, q, g, x, y, v, T, sp) {                // la fine di Imperatore degli Imperatori: cede, si inginocchia, si disfa in schegge d'oro, e il cuore si spezza
    const t = s.fase === "fine" ? 200 : (121 - s.attesa) * 1.7, P = q.F.p, l = t < 16 ? "e1" : t < 30 ? "e2" : t < 42 ? "e3" : "e4", u = cl((t - 54) / 34), cy = y - 230, f = foto(q, l, sp);
    c.save(); c.globalAlpha *= 0.4 * (1 - u); c.fillStyle = "#0c0612"; c.beginPath(); c.ellipse(x, N.terra + 3, 230, 20, 0, 0, 7); c.fill(); c.restore();
    if (u <= 0) posa(c, q, l, x, y, v, { giro: t < 16 ? -0.04 * Math.sin(t) : 0 }, sp); else if (u < 1 && f) schegge(c, f, P[l], q, x, y, v, u, T, "#ffcf4a");
    if (t > 58) { const e = t - 58, n = e < 26 ? "cuore" : e < 40 ? "crepa" : "rotto", tr = e > 14 && e < 26 ? 5 * Math.sin(T * 2.3) : 0; luce(c, () => alone(c, x, cy, 280, "#3affd8", 0.7 * cl(e / 10) * cl((64 - e) / 20))); anello(c, x, cy, e - 26, 22, 520, "#3affd8", 0); pezzo(c, n, x + tr, cy + (e > 40 ? (e - 40) * (e - 40) * 0.12 : 0), 190 * esce(e / 10), e > 40 ? 0.01 * (e - 40) : 0, cl((70 - e) / 14), 1); }
  }

  // ------------------------------------------------------------------ colpi in volo
  const sparo0 = N.sparo;
  N.sparo = function (c, d, t, j, grande, mossa) {
    const q = d && FF[d.id]; if (!q) return sparo0(c, d, t, j, grande, mossa);
    const nasce = 0.5 + 0.5 * dolce(t / 8), pz = { sc: ["lune", 210], d1: ["arco", grande ? 520 : 240], d3: ["scudo", 300], d4: ["fiamma", 150], d6: ["turbine", 240], d7: ["vortice", 220], kd: ["fiamma", 190] }[q.k], r = (grande ? 120 : q.tipi[0] === "R" ? 44 : 60) * nasce;
    c.save(); luce(c, () => alone(c, 0, 0, pz ? pz[1] * 0.9 : r * 2.6, q.col, 0.6));
    if (pz) { for (let i = 2; i > 0; i--) pezzo(c, pz[0], -46 * i, 0, pz[1] * nasce * (1 - 0.12 * i), q.k === "d7" ? -t * 0.3 : 0, 0.18, 1); if (!pezzo(c, pz[0], 0, 0, pz[1] * nasce, q.k === "d7" ? -t * 0.3 : 0, 1, 1)) alone(c, 0, 0, r, q.col2, 1); }
    else if (q.k === "fu" || q.k === "fm") luce(c, () => { for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + t * 0.4; saetta(c, 0, 0, r * 1.7 * Math.cos(a) - 30, r * 1.7 * Math.sin(a), i + (t >> 1) + j * 9, q.col, 5, 1, 0.4); } saetta(c, 0, 0, -190 * nasce, 30 * Math.sin(t), j + (t >> 1), q.col, 7, 0.9, 0.3); alone(c, 0, 0, r, "#ffffff", 1); });
    else if (q.k === "in") rubini(c, 0, 0, r * 1.25, 0.9, t * 0.12, q.col, "#ff9aa8");
    else { c.rotate(PI / 2); fiamma(c, 0, r * 0.6, r * 1.9, r * 3.4, t + j * 5, q.col, q.col2, 0.95); c.rotate(-PI / 2); luce(c, () => alone(c, 0, 0, r * 0.9, q.col2, 0.9)); }
    c.restore();
  };
  const tiri0 = N.regiaTiri;
  N.regiaTiri = function (c, s) { if (N.manoVista) s.giocatori.forEach((g, n) => { if (FF[g.id] && mano[n]) N.manoVista[n] = mano[n]; }); return tiri0(c, s); };
  const figura0 = N.figura;
  N.figura = function (c, s, g, n) { return FF[g.id] ? figura(c, s, g, n) : figura0(c, s, g, n); };
  const punti0 = N.puntiPresa;
  N.puntiPresa = (s, g, n) => { const q = FF[g.id]; if (!q) return punti0(s, g, n); const v = g.verso, a = q.alto, P = g.presa || {}, r = Math.min(0.5, (P.lean || 0) * 0.6), C = Math.cos(r), Z = Math.sin(r), pt = (x, y) => [v * (x * C + y * Z), y * C - x * Z - (P.giu || 0) * 1.2]; return { mano: pt(0.42 * a, 0.6 * a), petto: pt(0.1 * a, 0.62 * a), spalla: pt(-0.03 * a, 0.74 * a), sotto: pt(-0.04 * a, 0.36 * a), pancia: pt(0.12 * a, 0.46 * a) }; };
  // figura intera per la pagina della scelta: una tela sua, che non si butta
  function manifesto(id, ok) { const q = FF[id], n = q.k + "-" + (q.F.p.v ? "v" : "g"), t = setInterval(() => { const f = disegno(n); if (!f) return; clearInterval(t); const c = document.createElement("canvas"); c.width = f.cv.width; c.height = f.cv.height; c.getContext("2d").drawImage(f.cv, 0, 0); ok(c); }, 60); }
  N.furia = { manifesto, ampio: (g) => !!FF[g.id] && g.azione === 4 && /^(SL|SD)$/.test(FF[g.id].tipi[2]), ID, FF, DOPO, BROLO, catena, prepara, disegno, mutazioni: S.map((r) => r[0]).filter((id) => /[a-g]$/.test(id)) };
})((window.NFC = window.NFC || {}));
