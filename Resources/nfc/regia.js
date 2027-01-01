/* Regia: telecamera, luci, ombre, impatti, scie, barre e scritte.
   Solo disegno: legge lo stato della partita e non lo tocca mai, quindi non pesa sulla sincronia fra i Mac.
   La memoria visiva (M) serve solo ad ammorbidire i movimenti e avanza coi tick, non col tempo reale. */
(function (N) {
  "use strict";
  const PI = Math.PI;
  const clamp = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x));
  const dolce = (x) => x * x * (3 - 2 * x);
  const nomeVero = (id) => (N.nomeVero ? N.nomeVero(id) : N.dati[id].nome);
  const uscita = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const caso = (n) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const R = (N.regia = { dettaglio: 3, scena: null, misura: null }); // 3 anche la scheda video (schermo.js), 2 tutto il resto, 1 senza luci sui personaggi, 0 essenziale
  // [colore della luce, colore del suolo, luminosita'] di ogni arena, misurati sulle immagini
  const luci = {
    "00-palestra":["66371e","8f3f16",0.3],
    "01-restera":["865835","955c30",0.42],
    "02-notte":["3d3c45","6b4844",0.25],
    "03-tempesta":["524a60","664a4b",0.33],
    "c0":["92655b","8e5546",0.48],
    "c1":["7f616d","a96e60",0.44],
    "c10":["946259","8f5a55",0.48],
    "c11":["956752","8a534f",0.48],
    "c12":["7c5245","b26c56",0.4],
    "c13":["5e285a","7f327b",0.27],
    "c14":["85625c","974d36",0.45],
    "c15":["7e606f","8f5a47",0.44],
    "c16":["825b3c","8e4c2d",0.42],
    "c17":["877e7f","b05e31",0.51],
    "c18":["885e40","af765e",0.44],
    "c19":["993550","c2576d",0.41],
    "c2":["7b3e2e","804742",0.35],
    "c20":["826b50","a37670",0.45],
    "c21":["845949","a8776e",0.42],
    "c22":["7e5e47","88615e",0.42],
    "c23":["987069","9d6a68",0.51],
    "c24":["543854","663b4a",0.28],
    "c25":["834954","965045",0.4],
    "c26":["987559","915f50",0.52],
    "c27":["816252","ae7d69",0.44],
    "c28":["83463f","88432c",0.39],
    "c29":["7f554e","8b5852",0.41],
    "c3":["65331c","975641",0.29],
    "c30":["5c4a55","955f47",0.33],
    "c31":["72896b","a27867",0.51],
    "c32":["63566e","764c52",0.38],
    "c33":["6c4d50","a16e77",0.36],
    "c34":["756a5a","956e63",0.43],
    "c35":["885f4e","834a35",0.45],
    "c36":["6b4f60","3c3919",0.37],
    "c37":["473e50","584659",0.28],
    "c38":["835141","724a52",0.41],
    "c39":["8b7773","85543f",0.5],
    "c4":["5b403f","764c43",0.3],
    "c40":["a25546","cf646a",0.47],
    "c41":["91735a","a57672",0.5],
    "c42":["78422b","96584a",0.35],
    "c43":["46375e","4d3958",0.28],
    "c44":["807475","67640b",0.48],
    "c45":["79574f","94483f",0.4],
    "c46":["9b4630","9b524e",0.43],
    "c47":["785945","a2613f",0.4],
    "c48":["8f6146","a26d5d",0.43],
    "c49":["8f6154","9d6763",0.44],
    "c50":["a16b5e","a47466",0.47],
    "c51":["8b5a50","936063",0.41],
    "c52":["956c5c","b78681",0.48],
    "c53":["836346","a96f59",0.43],
    "c54":["845342","bd7960",0.4],
    "c55":["976a59","a3726b",0.46],
    "c56":["856364","9e6e5f",0.43],
    "c57":["946757","ad7668",0.45],
    "c58":["866370","8d616e",0.44],
    "c59":["9e8380","a2726a",0.54],
    "c61":["827a5c","ae9085",0.48],
    "c94":["636761","9f7552",0.4],
    "c92":["6a4b42","774b3b",0.32],
    "c91":["725641","ab7c5a",0.38],
    "c90":["9b7f65","987d7a",0.52],
    "c89":["918d8d","7e6664",0.55],
    "c88":["8a8e97","a38777",0.54],
    "c87":["888276","a59078",0.51],
    "c86":["b6a7a2","cfb3ab",0.68],
    "c85":["a48f82","b19892",0.58],
    "c84":["77735d","927369",0.46],
    "c83":["7b6561","825b5e",0.42],
    "c82":["7f6551","b4908d",0.44],
    "c81":["8c7359","70585d",0.47],
    "c80":["847593","7d637a",0.49],
    "c77":["6d555a","8e6d74",0.37],
    "c78":["b67c7d","a47668",0.54],
    "c79":["9b7d72","92685d",0.52],
    "c73":["a26f57","94554b",0.48],
    "c74":["9a887c","bd927d",0.55],
    "c75":["8c6b62","8c5c57",0.45],
    "c76":["948580","958686",0.53],
    "c71":["ae8a83","8a6f77",0.57],
    "c72":["8b645a","977874",0.43],
    "c70":["564342","49415a",0.28],
    "c62":["ad7461","7e5550",0.50],
    "c63":["85746f","85777f",0.48],
    "c64":["725a32","865952",0.38],
    "c65":["a35f5c","8e4f4b",0.44],
    "c66":["714d35","6f4648",0.34],
    "c67":["7c565d","835659",0.39],
    "c68":["695435","a17d78",0.36],
    "c69":["8b867c","847572",0.52],
    "c5":["855c52","9a604e",0.44],
    "c6":["774d3e","935c52",0.38],
    "c7":["795f57","915a41",0.42],
    "c8":["906240","9e634d",0.46],
    "c9":["582721","743a2c",0.24],
    "tv0":["724837","674b4d",0.36],
    "tv1":["5c3629","543535",0.28],
    "tv2":["755a51","724c4e",0.4],
    "tv3":["563847","5f3540",0.28],
    "tv4":["865e5c","64444a",0.44],
    "tv5":["693e27","654649",0.32]
  };
  const lucidi = ["00-palestra", "c2", "c13", "c15", "c19", "c24", "c25", "c29", "c30", "c37", "c40", "c43", "c46", "c49", "c52", "c54", "c58", "c60", "c67", "c69", "c72", "c80", "03-tempesta", "c6", "c10", "c23", "c32", "tv1", "tv3"];
  let M = null,
    tela = null;

  // ------------------------------------------------------------------ sprite sfumati, preparati una volta sola
  const sprite = {};
  function alone(colore) {
    if (sprite[colore]) return N.fissa(sprite[colore]);
    const a = document.createElement("canvas");
    a.width = a.height = 128;
    const c = a.getContext("2d"),
      g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(" + colore + ",1)");
    g.addColorStop(0.35, "rgba(" + colore + ",.55)");
    g.addColorStop(1, "rgba(" + colore + ",0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return (sprite[colore] = a);
  }
  function macchia(c, colore, x, y, w, h, alfa) {
    if (alfa <= 0.01) return;
    c.globalAlpha = Math.min(1, alfa);
    c.drawImage(alone(colore), x - w / 2, y - h / 2, w, h);
  }
  let bordo = null;
  function senzaVignetta() {                           // la fa gia' la scheda video: la copia grande quanto lo schermo non serve
    if (!bordo) return;
    bordo.forEach((q) => (q[0].width = 0));
    bordo = null;
  }
  function vignetta(c, z, ox, oy) {
    const w = Math.max(1, Math.round(1920 * z)),
      h = Math.max(1, Math.round(1080 * z));
    if (!bordo || bordo.w !== w || bordo.h !== h) {
      senzaVignetta();
      // al centro la vignetta e' del tutto trasparente: si preparano solo i quattro lati, il buco non si disegna
      const x0 = Math.ceil((w * 152) / 480), x1 = Math.floor((w * 328) / 480), y0 = Math.ceil((h * 61) / 270), y1 = Math.floor((h * 219) / 270);
      bordo = [[0, 0, w, y0], [0, y1, w, h - y1], [0, y0, x0, y1 - y0], [x1, y0, w - x1, y1 - y0]].filter((q) => q[2] > 0 && q[3] > 0).map(([x, y, l, a]) => {
      const cv = document.createElement("canvas");
      cv.width = l;
      cv.height = a;
      const b = cv.getContext("2d");
      b.setTransform(w / 480, 0, 0, h / 270, -x, -y);
      let g = b.createRadialGradient(240, 140, 120, 240, 140, 300);
      g.addColorStop(0, "rgba(8,4,20,0)");
      g.addColorStop(1, "rgba(8,4,20,.5)");
      b.fillStyle = g;
      b.fillRect(0, 0, 480, 270);
      g = b.createLinearGradient(0, 0, 0, 60);
      g.addColorStop(0, "rgba(8,4,20,.5)");
      g.addColorStop(1, "rgba(8,4,20,0)");
      b.fillStyle = g;
      b.fillRect(0, 0, 480, 60);
      return [cv, x, y];
      });
      bordo.w = w;
      bordo.h = h;
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    bordo.forEach((q) => c.drawImage(N.fissa(q[0]), Math.round(ox) + q[1], Math.round(oy) + q[2]));
    c.restore();
  }

  // ------------------------------------------------------------------ memoria visiva
  function nuova(s) {
    return {
      partita: s.partita, tick: s.tick, fase: s.fase, inizio: s.tick, round: s.round.length,
      cam: { x: 960, y: 540, z: 1, urto: 0 },
      g: s.giocatori.map((g) => ({ x: g.x, y: g.y, vy: 0, off: 0, vita: g.vita, prima: g.vita, ultima: 0, ferma: 0, combo: 0, scatto: 0, quando: -99, scia: [], colpito: 0, speciale: null, piatto: 0 })),
      effetti: {}, polvere: [], eventi: [], onde: [], steso: ["", ""]
    };
  }
  function sbuffo(x, verso, quanti, forza) {
    M.polvere.push({ x, verso, quanti, forza, nato: M.tick });
    if (M.polvere.length > 14) M.polvere.shift();
  }
  function aggiorna(s) {
    if (!M || M.partita !== s.partita || s.tick < M.tick || s.tick - M.tick > 120 || M.round > s.round.length) M = nuova(s);
    if (M.fase !== s.fase) {
      if (s.fase === "round") {
        const cam = M.cam;
        M = nuova(s);
        M.cam = cam;
      }
      M.fase = s.fase;
      M.inizio = s.tick;
      if (s.fase === "chiudi") M.alzato = 1;
    }
    M.round = s.round.length;
    M.dio = s.dio && s.fase !== "fine" ? N.dio.camera(s) : null;
    const n = Math.min(12, s.tick - M.tick);
    if (!n) return;
    M.tick = s.tick;
    // spinte: chi viene colpito scivola indietro invece di comparire piu' in la'
    s.giocatori.forEach((g, i) => {
      const m = M.g[i],
        salto = g.x - m.x;
      if (!s.lancio && (g.colpito || g.difesa > 1 || g.stordito || g.inv) && Math.abs(salto) > 13 * n && Math.abs(salto) < 420) {
        m.off = clamp(m.off - salto, -190, 190);
        if (!g.y && Math.abs(salto) > 30) sbuffo(g.x - salto, -Math.sign(salto), 5, 0.8);
      }
      if (s.gelo < 1) m.off *= Math.pow(0.76, n);
      if (s.lancio || Math.abs(m.off) < 0.6) m.off = 0;
      if (g.vy > 20 && m.vy <= 0 && g.y < 90) sbuffo(g.x, 0, 6, 0.8);
      if (g.scatto && !m.scatto) sbuffo(g.x, -g.scattoD, 7, 1);
      // mosse speciali andate a segno: da qui parte la scena d'impatto
      if (g.azione >= 2) m.speciale = { k: g.azione, tick: s.tick };
      if (g.colpito > m.colpito && g.colpito > 9 && !s.lancio) {
        const a = M.g[1 - i],
          att = s.giocatori[1 - i],
          sp = a.speciale;
        if (sp && s.tick - sp.tick < 150 && (att.azione >= 2 || att.azione < 0 || s.proiettili.length || s.tick - sp.tick < 70) && !(att.azione >= 0 && att.azione < 2)) {
          const ult = M.eventi[M.eventi.length - 1],
            stesso = ult && ult.id === att.id && ult.k === sp.k && s.tick - ult.nato < 60;
          if (!stesso) {
            M.eventi.push({ id: att.id, su: g.id, k: sp.k, vittima: i, x: g.x, dir: att.x <= g.x ? 1 : -1, nato: s.tick, seme: (s.tick * 7) % 997 });
            if (M.eventi.length > 3) M.eventi.shift();
          }
        }
      }
      m.colpito = g.colpito;
      const ev = M.eventi[M.eventi.length - 1];
      if (ev && ev.vittima === i && ev.k === 4) {
        // sotto un copertone, una campana o una trave ci si schiaccia come nei cartoni, poi si torna su a molla
        const nome = N.spettacolo.dati[ev.id][4][2],
          q = s.tick - ev.nato - (nome === "gru" ? 11 : nome === "rotola" ? 15 : 7);
        m.piatto = ["schianto", "rotola", "gru", "campanone", "timbro", "sommerge", "stampa"].includes(nome) && q > 0 && q < 40 ? (q < 14 ? Math.min(1, q / 2) : Math.exp(-(q - 14) * 0.22) * Math.cos((q - 14) * 0.55)) : 0;
      } else m.piatto = 0;
      m.scatto = g.scatto || 0;
      m.vy = g.vy;
      m.x = g.x;
      // con che mossa arriva l'ultimo colpo: si legge nella schermata finale
      const lui = s.giocatori[1 - i];
      if (lui.azione >= 2) M.g[1 - i].ultima = lui.azione;
      if (g.vita < m.prima) M.steso[i] = s.lancio || g.rialzo > 23 ? "Lancio" : N.dati[lui.id].mosse[lui.azione >= 0 ? lui.azione : M.g[1 - i].ultima || 2].nome;
      m.prima = g.vita;
      // barra della vita: la parte persa resta chiara un attimo, poi scende. Al K.O. si svuota subito: a vita zero non deve sembrare che ne resti
      if (g.vita >= m.vita) m.vita = g.vita;
      else if (!g.vita) m.vita = Math.max(0, m.vita - 16 * n);
      else if (g.colpito > 8 || g.stordito > 6) m.ferma = 22;
      else if (m.ferma > 0) m.ferma -= n;
      else m.vita = Math.max(g.vita, m.vita - 9 * n);
      if (g.combo !== m.combo) {
        if (g.combo > m.combo) m.quando = s.tick;
        m.combo = g.combo;
      }
      // scia dei movimenti veloci
      const svelto = g.scatto > 3 || (g.azione >= 2 && Math.abs(g.vx) > 15) || (g.azione === 4 && g.t < 30);
      if (svelto) {
        m.scia.unshift(g.x);
        m.scia.length = Math.min(7, m.scia.length);
      } else if (m.scia.length) m.scia.length = Math.max(0, m.scia.length - 2 * n);
    });
    // prese: polvere sotto i piedi quando si carica il peso, quando si scaglia e quando l'altro tocca terra
    const tl = s.lancio ? s.lancio.t : 0, prima = M.presa || 0;
    if (s.lancio) {
      const p = s.lancio, a = s.giocatori[p.i];
      if (prima < 15 && tl >= 15) sbuffo(a.x, 0, 4, 0.6);
      // il pesista ricade: tonfo e polvere
      if (prima < 33 && tl >= 33 && N.corpoPresa(a.id).forma && !N.corpoPresa(a.id).leva && !N.corpoPresa(a.id).cavo) {
        sbuffo(a.x, 0, 12, 1.2);
        M.cam.urto = Math.max(M.cam.urto, 0.035);
      }
      if (prima < 37 && tl >= 37) sbuffo(a.x, -p.dir, 6, 0.9);
    } else if (prima > 40) {
      const b = s.giocatori.find((g) => g.rialzo > 20);
      if (b) {
        const kb = N.corpoPresa(b.id), forza = clamp(kb.massa / 105, 0.7, 1.35);
        sbuffo(b.x, 0, 14, 1.5 * forza);
        M.botta = { x: b.x, nato: s.tick, forza };
        M.cam.urto = Math.max(M.cam.urto, 0.075 * forza);
        M.rimbalzo = { x: b.x, dir: Math.sign(b.x - s.giocatori[s.giocatori.indexOf(b) ? 0 : 1].x) || 1, r: 1 };
      }
    }
    if (s.sfonda && s.sfonda.t >= 66 && s.sfonda.t < 74 && !(M.botta && s.tick - M.botta.nato < 30)) {
      const b = s.giocatori[s.sfonda.i];
      M.botta = { x: b.x, nato: s.tick, forza: 1.1 };
      sbuffo(b.x, 0, 14, 1.5);
    }
    M.presa = tl;
    if (M.rimbalzo && s.giocatori.some((g) => g.rialzo && g.rialzo <= 15)) {
      sbuffo(M.rimbalzo.x, M.rimbalzo.dir, 6, 0.8);
      M.rimbalzo = null;
    }
    // telecamera
    const a = s.giocatori[0],
      b = s.giocatori[1],
      cam = M.cam,
      d = Math.abs(a.x - b.x);
    let z = 1.17 - 0.17 * dolce(clamp((d - 430) / 760)),
      x = (a.x + b.x) / 2,
      passo = 0.07,
      alto = Math.max(a.y, b.y);
    const re = s.giocatori.find((g) => g.azione === 4 && g.t < 26),
      ult = s.round[s.round.length - 1],
      eta = s.tick - M.inizio;
    if (s.fase === "round") {
      z = 1 + 0.1 * dolce(clamp((s.attesa - 20) / 60));
      if (s.attesa > 80) cam.z = 1.24;
    } else if (s.fase === "lotta" && re) {
      z = 1.36;
      x = re.x + re.verso * 170;
      passo = 0.17;
    } else if (s.lancio) {
      z = N.corpoPresa(s.giocatori[s.lancio.i].id).cavo ? 1.01 : 1.09; // legato al cavo gira largo: serve aria sopra
      x = a.x * 0.5 + b.x * 0.5;
      passo = 0.12;
      alto *= 0.5;
    } else if (s.fase === "esito" && ult && ult.ko && ult.vincitore) {
      const w = s.giocatori[ult.vincitore - 1],
        v = s.giocatori[2 - ult.vincitore];
      z = eta < 46 ? 1.34 : 1.24;
      x = eta < 46 ? v.x * 0.7 + w.x * 0.3 : w.x * 0.75 + v.x * 0.25;
      passo = eta < 46 ? 0.2 : 0.06;
    } else if (s.fase === "chiudi" || s.fase === "gioia") z = 1.08;
    else if (s.fase === "fine") z = 1.12;
    const k = 1 - Math.pow(1 - passo, n);
    cam.z += (z - cam.z) * k;
    cam.x += (x - cam.x) * (1 - Math.pow(1 - Math.max(0.12, passo), n));
    cam.alto = (cam.alto || 0) + (alto - (cam.alto || 0)) * (1 - Math.pow(0.86, n));
    cam.urto *= Math.pow(0.7, n);
    // impatti nuovi: si ricordano forza e scarto, per disegnarli dove il colpo e' arrivato davvero
    s.effetti.forEach((e) => {
      const k2 = e.tipo + e.x + "," + e.y,
        gia = M.effetti[k2];
      if (gia && s.tick - gia.visto < 6) {
        gia.visto = s.tick;
        return;
      }
      const c1 = s.giocatori[0].colpito + s.giocatori[0].difesa > s.giocatori[1].colpito + s.giocatori[1].difesa ? 0 : 1,
        forza = s.scossa >= 11 || s.gelo >= 8 ? 2 : s.giocatori[1 - c1].azione === 1 ? 1 : 0;
      const giu = s.giocatori.find((g) => g.rialzo > 22), lato = giu && Math.sign(giu.x - s.giocatori[s.giocatori[0] === giu ? 1 : 0].x);
      M.effetti[k2] = { off: e.tipo === "polvere" ? 0 : giu ? oltre(N.corpoPresa(giu.id), giu.x, lato, lato === giu.latoCaduta) * 0.8 : M.g[c1].off, forza, visto: s.tick };
      if (e.tipo !== "polvere")
        M.onde.push({ x: e.x + M.g[c1].off, y: N.terra - e.y, nato: s.tick, forza: e.tipo === "perfetta" ? 0.8 : e.tipo === "contro" ? 0.7 : e.tipo === "colpo" ? [0.2, 0.42, 1][forza] : 0.16, col: e.tipo === "colpo" ? "#ffb45a" : e.tipo === "contro" ? "#ff5a3a" : "#7ab8ff" });
      if (e.tipo !== "polvere" && e.tipo !== "blocco") cam.urto = Math.max(cam.urto, e.tipo === "colpo" ? [0.014, 0.026, 0.06][forza] : 0.045);
    });
    Object.keys(M.effetti).forEach((q) => {
      if (s.tick - M.effetti[q].visto > 30) delete M.effetti[q];
    });
    M.eventi = M.eventi.filter((q) => s.tick - q.nato < 90);
    M.onde = M.onde.filter((q) => s.tick - q.nato < 34).slice(-4);
    M.polvere = M.polvere.filter((p) => s.tick - p.nato < 26);
  }
  const dato = (e) => M.effetti[e.tipo + e.x + "," + e.y] || { off: 0, forza: 0 };

  // Applica la telecamera al contesto: serve anche alle scene finali disegnate dopo.
  R.vista = () => {
    if (R.dettaglio < 1) return { z: 1, x: 960, y: 540 };
    if (M && M.dio) return M.dio;                            // il boss ha la sua inquadratura (dio.js)
    const cam = M ? M.cam : { x: 960, z: 1, urto: 0, alto: 0 },
      z = Math.max(1, cam.z + cam.urto);
    const mx = 960 / z,
      my = 540 / z;
    return { z, x: clamp(cam.x, mx, 1920 - mx), y: clamp(1080 - my - (cam.alto || 0) * 0.32, my, 1080 - my) };
  };
  R.inquadra = (c) => {
    const v = R.vista();
    c.translate(960, 540);
    c.scale(v.z, v.z);
    c.translate(-v.x, -v.y);
  };

  // ------------------------------------------------------------------ ombre, personaggi, luci
  function ombra(c, x, y) {
    // ellissi sovrapposte: sfumatura morbida senza immagini da ingrandire
    const q = clamp(1 - y / 620, 0.35, 1);
    c.fillStyle = "#0c0612";
    [[196, 27, 0.13], [172, 22, 0.15], [146, 17, 0.17], [118, 12, 0.2], [88, 8, 0.22]].forEach(([a, b, alfa]) => {
      c.globalAlpha = alfa * q;
      c.beginPath();
      c.ellipse(x, N.terra + 3, a * q, b * q, 0, 0, PI * 2);
      c.fill();
    });
    c.globalAlpha = 1;
  }
  // ------------------------------------------------------------------ prese
  // Solo disegno: chi lancia segue una tabella di pose, la vittima e' appesa alla sua mano nel punto preso, poi vola.
  // u = tick dopo la finestra per liberarsi (0-27 in mano, 27-40 in volo). Colonne:
  // [u, angolo mano, distesa, busto, ginocchia, tutto il corpo indietro, giro della vittima in gradi]
  const STACCO = 27, FINE = 40;
  // All'indietro dallo stacco in poi vale "seguito": chi lancia e' gia' voltato, con la stessa inclinazione vista da fuori.
  const presaBassa = [0, 4, 0.92, 0.08, 6, 0, -7], seguito = [[32, -20, 0.95, 0.38, 17, -0.07, 0], [40, 0, 0.5, 0, 0, 0, 0]];
  // In avanti non si ripassa mai in piedi: le gambe vanno su, la testa sotto, e cade di schiena dall'altra parte (-274 = steso).
  const pose = {
    // alzata sopra la testa e scaraventato
    grande: [presaBassa, [5, -10, 0.88, 0.16, 24, 0, -13], [14, 74, 1, -0.05, 0, 0.02, -72], [18, 98, 1, -0.24, 7, 0.08, -88], [27, 58, 1, 0.2, 4, -0.05, -122]].concat(seguito),
    // lancio di spalla: caricato all'altezza della spalla e spinto via
    medio: [presaBassa, [5, -14, 0.8, 0.15, 22, 0, -14], [14, 58, 1, -0.05, 3, 0.03, -52], [18, 86, 0.95, -0.24, 11, 0.09, -66], [27, 54, 1, 0.22, 3, -0.05, -118]].concat(seguito),
    // sgambetto: lo tira giu' per il bavero, gli falcia le gambe e lo ribalta
    piccolo: [presaBassa, [6, -8, 0.72, -0.12, 14, 0.05, -18], [12, 10, 0.88, 0, 8, 0.02, -4], [18, 24, 1, 0.1, 4, -0.02, 32], [27, 36, 1, 0.2, 4, -0.04, 54]].concat(seguito),
    // all'indietro: gli passa sopra la testa
    grandeD: [presaBassa, [5, -10, 0.88, 0.16, 24, 0, -13], [14, 74, 1, -0.06, 0, 0.03, -74], [20, 108, 1, -0.22, 8, 0.1, -102], [27, 142, 1, -0.32, 12, 0.16, -138]],
    medioD: [presaBassa, [5, -14, 0.8, 0.15, 24, 0, -15], [14, 64, 0.95, -0.02, 12, 0.03, -68], [20, 104, 0.95, -0.2, 14, 0.11, -106], [27, 140, 1, -0.32, 14, 0.16, -142]],
    // chi ha un oggetto in mano non puo' alzare il braccio: se lo carica sulle spalle e da li' lo scaraventa
    carico: [presaBassa, [5, -10, 0.85, 0.2, 22, 0, -24], [13, 18, 0.6, 0.08, 14, 0, -84], [18, 20, 0.5, -0.1, 16, 0.06, -92], [27, 14, 1, 0.26, 3, -0.06, -124]].concat(seguito),
    caricoD: [presaBassa, [5, -10, 0.85, 0.2, 24, 0, -24], [13, 18, 0.6, 0.06, 14, 0, -84], [18, 20, 0.5, -0.1, 18, 0.07, -98], [27, 24, 0.5, -0.26, 8, 0.15, -142]],
    // pesista: giu' a fondo, l'oggetto sotto; su di scatto inarcato e coi piedi per aria; ricade e il busto frusta in avanti.
    // Ultima colonna: il saltello, in pixel. La vittima sta di traverso con la testa in fuori.
    forma: [[0, 4, 0.9, 0.08, 6, 0, -5, 0], [7, 0, 0.9, 0.4, 52, 0, 12, 0], [10, 0, 0.9, 0.42, 54, 0, 20, 0], [18, 0, 0.9, -0.5, -9, 0.1, 64, 56], [23, 0, 0.9, -0.38, 26, 0.02, 60, 0], [27, 0, 0.9, 0.14, 2, -0.03, 50, 0], [31, 0, 0.9, 0.5, 14, -0.05, 0, 0], [40, 0, 0.5, 0, 0, 0, 0, 0]],
    formaD: [[0, 4, 0.9, 0.08, 6, 0, -5, 0], [7, 0, 0.9, 0.4, 52, 0, 12, 0], [10, 0, 0.9, 0.42, 54, 0, 20, 0], [18, 0, 0.9, -0.55, -9, 0.12, 46, 56], [27, 0, 0.9, -0.8, 6, 0.28, -62, 0]],
    // DJ: si butta indietro sul cavo, si abbassa, strattona inarcandosi e poi frusta in avanti
    cavo: [[0, 4, 0.9, -0.1, 8, 0.02, 0, 0], [6, 0, 0.9, 0.3, 21, 0, 0, 0], [9, 0, 0.9, 0.24, 21, 0, 0, 0], [16, 0, 0.9, -0.5, 4, 0.12, 0, 0], [19, 0, 0.9, -0.42, 8, 0.09, 0, 0], [27, 0, 0.9, 0.42, 10, -0.05, 0, 0], [31, 0, 0.9, 0.46, 14, -0.05, 0, 0], [40, 0, 0.5, 0, 0, 0, 0, 0]],
    cavoD: [[0, 4, 0.9, -0.1, 8, 0.02, 0, 0], [6, 0, 0.9, 0.3, 21, 0, 0, 0], [9, 0, 0.9, 0.24, 21, 0, 0, 0], [17, 0, 0.9, -0.4, 4, 0.08, 0, 0], [27, 0, 0.9, -0.7, 10, 0.24, 0, 0]],
    // Cesare: massiccio, uno strattone secco e corto, poi lo fa girare sopra la testa come un martello
    mouse: [[0, 4, 0.9, 0.04, 8, 0, 0, 0], [4, 0, 0.9, 0.2, 21, 0, 0, 0], [8, 0, 0.9, -0.34, 14, 0.07, 0, 0], [16, 0, 0.9, -0.3, 4, 0.1, 0, 0], [27, 0, 0.9, 0.34, 12, -0.04, 0, 0], [31, 0, 0.9, 0.4, 16, -0.05, 0, 0], [40, 0, 0.5, 0, 0, 0, 0, 0]],
    mouseD: [[0, 4, 0.9, 0.04, 8, 0, 0, 0], [4, 0, 0.9, 0.2, 21, 0, 0, 0], [8, 0, 0.9, -0.34, 14, 0.07, 0, 0], [16, 0, 0.9, -0.06, 6, 0, 0, 0], [27, 0, 0.9, -0.55, 12, 0.16, 0, 0]],
    piccoloD: [presaBassa, [6, -4, 0.75, 0.05, 26, 0.02, -24], [14, 58, 1, -0.02, 24, 0.05, -72], [20, 102, 1, -0.16, 20, 0.11, -112], [27, 138, 1, -0.28, 14, 0.15, -148]]
  };
  // Attrezzi piu' lunghi delle gambe (badile, bastone, treppiede, gomma): chi li tiene si china meno, o la punta finisce sotto terra.
  const lunghi = { nfc16: 1, nfc18: 1, nfc21: 1, nfc40: 1 };
  // Gambe di chi e' steso sulla schiena: quella di sotto non affonda.
  const sdraiate = [[17, 12], [-3, 20]];
  const stile = (k) => (k.vecchio ? "grande" : !k.libero ? "carico" : k.ruolo === "potenza" || ((k.ruolo === "presa" || k.ruolo === "assalto") && k.massa >= 118) ? "grande" : k.ruolo === "mobile" || k.massa < 90 ? "piccolo" : "medio");
  function chiave(tab, u) {
    let j = 0;
    while (j < tab.length - 2 && u > tab[j + 1][0]) j++;
    const a = tab[j], b = tab[j + 1], f = clamp((u - a[0]) / (b[0] - a[0])), e = b[0] === STACCO ? f * f * (1.6 - 0.6 * f) : dolce(f);
    return a.map((x, q) => x + (b[q] - x) * e);
  }
  // Ambra. [u, dove sono piantati i puntali, inclinazione del treppiede, busto, 1 = treppiede staccato da terra, ginocchia, bacino, tutto il corpo indietro, giro della vittima]
  const leva = [[0, 125, 0, 0.06, 0, 0, 0, 0, -6], [7, 58, 50, 0.36, 0, 0, 0, 0, -30], [10, 55, 54, 0.42, 0, 0, 0, 0, -42], [18, 55, 29, -0.2, 0, 0, 0, 0.02, -70], [21, 55, 26, -0.24, 0, 0, 0, 0.03, -76], [27, 55, 50, 0.4, 0, 0, 0, -0.03, -112], [31, 57, 54, 0.46, 0, 0, 0, -0.04, 0], [40, 125, 0, 0.06, 0, 0, 0, 0, 0]],
    levaD = leva.slice(0, 3).concat([[17, 55, 28, -0.2, 0, 0, 0, 0.03, -72], [27, 55, -44, -0.62, 1, 5, -6, 0.24, -152]]),
    levaV = [[27, 57, 44, 0.5, 1, 5, 6, -0.06, 0], [31, 57, 54, 0.46, 0, 0, 0, -0.04, 0], [40, 125, 0, 0.06, 0, 0, 0, 0, 0]];
  const gira = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const mezzo = (k) => (k.vecchio ? 208 : 100 * k.u), steso = (k) => (k.vecchio ? 138 : Math.min(172, 56 * k.u * k.b));
  // Da steso il corpo sta oltre il punto in cui si rialzera': i piedi restano li', la schiena e' piu' lontana da chi lancia.
  const oltre = (k, x, dir, indietro) => clamp(x + dir * (indietro ? 85 : 0.62 * mezzo(k)), 120, 1800) - x;
  // Quanto scivola dopo la botta: contro il bordo quasi niente, o finirebbe sotto chi lancia.
  const scivolata = (x) => (x < 216 || x > 1704 ? 10 : 46);
  // Le gambe cadono sempre verso terra, qualunque sia il giro del corpo; "vivo" = quanto scalcia.
  const pende = (gradi, t, vivo) => {
    const a = Math.sin((-gradi * PI) / 180), su = Math.max(0, -Math.cos((gradi * PI) / 180));
    return [0, 1].map((f) => [24 * a * (f ? 1.15 : 0.8) + 17 * vivo * Math.sin(t * 0.62 + f * PI), 5 + 12 * su + 11 * vivo * Math.max(0, Math.cos(t * 0.62 + f * PI))]);
  };
  const vestito = (g, x, extra) => Object.assign({}, g, { azione: -1, t: 0, x, y: 0, vy: 0, piega: 0, colpito: 0, guardia: 0, difesa: 0, atterra: 0, andatura: 0, inv: 0, pose: 0, basso: false, scatto: 0, senzaOmbra: true }, extra);
  // Quanto ripiegare la coda perche' non passi sotto terra: si guardano punta e meta' coda, distese e ripiegate.
  function coda(V, k) {
    if (k.vecchio) return V;
    const alto = (x, y) => V.y + gira(V.g.verso * x * k.u * k.b - V.gx, y * k.u + V.gy, V.giro)[1];
    V.g.piegaCoda = 0;
    [[-149, -15, -46, 14], [-100, -30, -48, -30]].forEach((p) => {
      const a = alto(p[0], p[1]), b = alto(p[2], p[3]);
      if (a > -14 && a > b) V.g.piegaCoda = Math.max(V.g.piegaCoda, clamp((a + 14) / (a - b)));
    });
    return V;
  }
  let presaVista = null;
  // Tutto quello che serve per disegnare i due in un certo istante della presa.
  function scenaPresa(s) {
    const p = s.lancio, i = p.i, a = s.giocatori[i], b = s.giocatori[1 - i], v = p.verso, indietro = p.dir !== v;
    const chi = p.x + "," + p.dx + "," + a.id + b.id + i + p.dir + s.partita;
    const ka = N.corpoPresa(a.id), kb = N.corpoPresa(b.id), tab = pose[(ka.cavo === 2 ? "mouse" : ka.cavo ? "cavo" : ka.forma ? "forma" : stile(ka)) + (indietro ? "D" : "")];
    const finto = Object.assign({}, s, { lancio: null, fase: "lotta" });
    const carico = clamp((kb.massa / ka.massa - 0.75) / 0.7);
    const passoIn = clamp(Math.abs(p.dx) - 205, 0, 62);
    // Finestra per liberarsi: un tira e molla lento. 1 = la vittima si butta indietro e trascina, -1 = chi prende strattona verso di se'.
    const conta = p.t + (p.t >= 9 ? 9 - (p.tregua || 0) : 0), corso = clamp((conta - 2) / 32), lotta = p.t > 9 ? 0 : 1.6 * Math.sin(4 * PI * (0.5 * corso + 0.5 * dolce(corso)));
    // dove deve arrivare il petto della vittima quando e' in mano
    const lancia = (t, u, tira) => {
      const voltato = indietro && u > STACCO, ultima = tab[tab.length - 1], tabella = voltato ? [[STACCO, ka.libero ? 180 - ultima[1] : 24, 1, -ultima[3], ultima[4], -ultima[5], 0, 0]].concat(seguito.map((x) => x.concat(0))) : tab;
      // uno pesante sale tardi: prima cedono le ginocchia, poi la schiena lo tira su
      let extraGambe = null;
      const k = chiave(tabella, ka.forma ? (u > 10 && u < 18 ? u + 0.95 * carico * Math.sin((PI * (u - 10)) / 4) : u) : u < 18 ? u - 1.7 * carico * Math.sin((PI * u) / 18) : u), vv = voltato ? -v : v, q = clamp(1 - (u - 30) / 9);
      if (ka.vecchio) k[5] -= k[3] * 0.8;
      if (!ka.forma && u > 2 && u < STACCO) k[4] += (4 + 15 * carico) * Math.pow(Math.sin((PI * (u - 2)) / 25), 2);
      if (lunghi[a.id]) {
        k[4] *= k[4] > 0 ? (ka.forma ? 0.12 : 0.3) : 1;
        k[3] *= k[3] > 0 ? (ka.forma ? 0.15 : 0.5) : 1;
      }
      if (ka.forma) {
        // Sergio scende piu' di tutti: allarga i piedi e si siede fra le ginocchia
        k[4] = Math.min(k[4], ka.fondo ? 60 : 21);
        if (!ka.fondo && k[3] > 0) k[3] *= 0.75;
        const largo = (ka.fondo ? 0.2 : 0.12) * Math.max(0, k[4] - 6) * (lunghi[a.id] ? 0 : 1);
        extraGambe = largo > 0.5 ? [[-largo, 0], [largo, 0]] : null;
      }
      const F = ka.leva ? chiave(voltato ? levaV : indietro ? levaD : leva, u > 10 && u < 18 ? u + 0.95 * carico * Math.sin((PI * (u - 10)) / 4) : u) : null;
      if (F) {
        k[3] = F[3];
        k[4] = 0;
        k[5] = F[7];
        k[6] = F[8];
        k[7] = 0;
        const largo = 0.11 * Math.max(0, F[2]);
        extraGambe = largo > 0.5 ? [[-largo, 0], [0.4 * largo, 0]] : null;
      }
      // sotto sforzo: un tremito lento e piccolo, solo coi pesanti
      if (ka.forma && u > 11 && u < 18) k[3] += 0.022 * carico * Math.sin(1.7 * u) * Math.sin((PI * (u - 11)) / 7);
      if (lunghi[b.id]) k[6] *= 0.3 + 0.7 * clamp((u - 2) / 7);
      // un corpo grande lo tiene piu' vicino a se', o la testa finisce sotto le barre
      if (ka.libero && k[1] > 25) k[2] *= 1 - 0.27 * clamp((kb.u * kb.b - 1.95) / 0.6) * clamp((k[1] - 25) / 40);
      const P = { q, ang: k[1], est: k[2], lean: k[3], giu: k[4] + presaVista.chino * clamp(t / 5) * (1 - dolce(clamp((u - 3) / 8))), misto: 0 }, extra = { presa: P };
      if (ka.forma) {
        P.intero = 1;
        if (F) P.leva = { x: F[1], a: ((F[2] + 4 * tira) * PI) / 180, libero: F[4], bend: F[5], peso: F[6] };
        if (F || ka.cavo) P.dopo = 1;
        if (ka.cavo === 2) P.capo = u < 37;
        if (extraGambe) extra.gambe = extraGambe;
        P.k = u > STACCO ? 1 - dolce(clamp((u - 30) / 10)) : dolce(clamp(u / 7));
      }
      if (tira) {
        if (ka.vecchio) k[5] -= 0.037 * tira;
        else P.lean += (ka.libero ? 0.06 : 0.085) * tira;
        P.giu += 5 * Math.max(0, -tira);
      }
      if (t < 10 || u < 5) {
        P.misto = 1 - dolce(clamp(u / 5));
        P.punto = [Math.max(Math.min(Math.abs(p.dx) - 60, 190), Math.min(236, 66 * ka.u * ka.b + 45)) + 11 * tira, petto0[1]];
      }
      if (stile(ka) === "piccolo" && !indietro && u > 5 && u < 21) {
        // la falciata: gamba bassa che aggancia il piede dell'altro
        const m = N.tempi[a.id][1], f = m.attive[0];
        extra.azione = 1;
        extra.pose = 1;
        P.giu *= 1 - 0.8 * Math.sin((PI * (u - 5)) / 16); // la gamba tesa non affonda
        extra.t = u < 13 ? ((u - 5) / 8) * f[0] : u < 16 ? f[0] : f[1] + ((u - 16) / 5) * (m.fine - f[1]);
      }
      const sposta = v * presaVista.passo * dolce(clamp(t / 5)) * (1 - dolce(clamp((u - (ka.forma ? 10 : 3)) / 12)));
      const cammina = !ka.forma && Math.abs(a.x - p.x) > 4 && u > 4 && u < STACCO;
      if (cammina) Object.assign(extra, { andatura: 5, passi: Math.round(Math.abs(a.x - p.x) * 1.4), passoDir: a.x > p.x === vv > 0 ? 1 : -1 });
      // il pesista tiene i piedi fermi finche' e' giu': lo spostamento lo fa nel saltello
      const g = vestito(a, (ka.forma ? p.x + (a.x - p.x) * dolce(clamp((u - 10) / 12)) : a.x) + sposta, extra);
      g.verso = vv;
      return { g, hop: k[7] || 0, giro: -vv * k[5], perno: (k[5] > 0 ? -vv : vv) * 40 * ka.u * ka.b, gradi: k[6], u, t };
    };
    const pettoFermo = N.puntiPresa(finto, vestito(b, b.x, { verso: 1, presa: { q: 0, ang: 0, est: 0, lean: 0.1, giu: 2 } }), 1 - i).petto, petto0 = pettoFermo;
    const mano = (L) => {
      const q = N.puntiPresa(finto, L.g, i), fuori = (m) => {
        const r = gira(m[0] - L.perno, -m[1], L.giro);
        return [L.g.x + L.perno + r[0], r[1] - L.hop];
      };
      const H = fuori(q.mano);
      if (ka.libero || ka.forma || L.u < 5 || L.u > STACCO) return H;
      // dalla mano alle spalle, e poi via: all'indietro rotola giu' dalla schiena, in avanti passa sopra la testa
      const S = fuori(q.spalla), su = dolce(clamp((L.u - 4) / 12)), f = clamp((L.u - 18) / 9), via = f * f * (1.6 - 0.6 * f);
      L.spalla = su;
      L.g.presa.carica = su * (1 - via);
      const x = H[0] + (S[0] - H[0]) * su; let y = H[1] + (S[1] - H[1]) * su - 26 * Math.sin(PI * su);
      y -= 105 * clamp((2.1 - kb.u * kb.b) / 0.55) * su * (indietro ? 1 : 1 - via); // uno piccolo sparirebbe dietro la testa: piu' in alto
      return indietro ? [x - v * 60 * via, y + 10 * via] : [x + (H[0] - S[0]) * via, y - 40 * Math.sin(PI * via) + 0.3 * (H[1] - S[1]) * via];
    };
    const appesa = (L, H) => {
      // corpo della vittima col punto preso esattamente nella mano
      let gr = L.gradi; const u = L.u, vivo = 0.9 * clamp(u / 6);
      // tirato di "strappo" pixel: si piegano busto e corpo quanto basta perche' i piedi restino puntati dove sono
      const strappo = L.strappo || 0, busto = kb.vecchio ? 0 : 0.6, puntati = 9 * clamp(L.t / 6) * (1 - clamp(u / 5));
      gr += (strappo * (1 - busto) * 180) / PI / Math.max(120, presaVista.alto);
      const P = { q: 0.75 * clamp(u / 8), ang: 28 + 34 * Math.sin(L.t * 0.5), est: 0.82, lean: 0.16 * Math.sin((-gr * PI) / 180) + (lunghi[b.id] ? 0.03 : 0.14) * (1 - clamp(u / 10)) - (strappo * busto) / (46 * kb.u), giu: 3 + 0.5 * Math.max(0, strappo) };
      const g = vestito(b, 0, { presa: P, verso: -v, gambe: u > 4 ? pende(gr, L.t, vivo) : kb.vecchio ? undefined : [[puntati, 0], [-puntati, 0]] });
      const su = L.g.presa.intero ? L.g.presa.k : 0;
      if (su) P.lean += (ka.leva ? 0.24 : -0.2) * su * Math.abs(Math.sin((gr * PI) / 180)); // rovesciato di schiena sopra l'oggetto, o piegato in due sulla leva
      const tocca = N.puntiPresa(finto, g, 1 - i), punta = ka.leva ? tocca.pancia : tocca.sotto, testa = tocca.petto, giu = petto0[1] - testa[1], alta = presaVista.alto - giu - 34 * kb.u * (L.spalla || 0);
      return coda({ g, gx: testa[0] + (punta[0] - testa[0]) * su, gy: alta + (punta[1] - alta) * su, x: H[0], y: H[1], giro: (v * gr * PI) / 180 }, kb);
    };
    // a che altezza lo tiene: la mano di chi lancia nel momento della stretta, senza uscire dal busto della vittima
    if (!presaVista || presaVista.chi !== chi) {
      presaVista = { chi, alto: 0, chino: 0, passo: passoIn, stacco: null };
      // con un oggetto in mano non puo' abbassare il braccio: davanti a uno piccolo piega le ginocchia
      const prima = -mano(lancia(10, 0, 0))[1];
      presaVista.chino = ka.leva || ka.cavo ? 0 : clamp((prima - petto0[1] - 20) / ka.u, 0, 24);
      const m = mano(lancia(10, 0, 0));
      presaVista.alto = clamp(-m[1], petto0[1] - 95 * kb.u / 2.1, petto0[1] + 26);
      // chi prende fa solo il passo che gli serve: l'altro resta coi piedi dov'era, non viene spinto via
      const A = appesa(lancia(10, 0, 0), m), piedi = A.x + gira(-A.gx, A.gy, A.giro)[0];
      presaVista.passo = ka.cavo ? 0 : clamp(passoIn - v * (piedi - p.x - p.dx), 0, passoIn);
    }
    const t = p.t, u = Math.max(0, t - 10);
    const L = lancia(t, u, lotta), H = mano(L);
    if (lotta) L.strappo = v * (H[0] - mano(lancia(t, u, 0))[0]);
    let V;
    // Il DJ non solleva: lega l'altro col cavo e lo fa girare. Qui dov'e' il centro del corpo legato e quanto e' girato.
    const legata = (e, Le, tira) => {
      const cx = Le.g.x + v * 30, cy = 262, piedi = p.x + p.dx, ritto = (6 + 5 * tira) * clamp(t / 6) * (1 - dolce(clamp((e - 4) / 5))), rad = (ritto * PI) / 180, m = mezzo(kb),
        s0 = [piedi + v * m * Math.sin(rad), m * Math.cos(rad)], r0 = Math.hypot(s0[0] - cx, s0[1] - cy), f0 = Math.atan2(s0[1] - cy, v * (s0[0] - cx));
      if (ka.cavo === 2) {
        // strattone, su in alto, poi mezzo giro largo sopra la testa: in avanti parte da dietro, all'indietro da davanti
        const d = Le.g.x, secco = dolce(clamp((e - 4) / 4)), alza = dolce(clamp((e - 7) / 12)), z = clamp((e - 16) / 11), gira2 = z * z * (1.6 - 0.6 * z), da = indietro ? 320 : -100, verso2 = indietro ? -230 : 320;
        const x1 = v * (s0[0] - d) + (195 - v * (s0[0] - d)) * secco, y1 = s0[1] + (m + 55 - s0[1]) * secco, f1 = Math.atan2(y1 - cy, x1 - 30), f2 = Math.atan2(620 - cy, da - 30), r1 = Math.hypot(x1 - 30, y1 - cy), r2 = Math.hypot(da - 30, 620 - cy),
          f = f1 + (f2 - f1) * alza, R = r1 + (r2 - r1) * dolce(clamp((e - 7) / 9)), giro = clamp((e - 16) / 24), gradi = ritto - 96 * dolce(clamp((e - 4) / 11)) - 538 * (0.9 * giro + 0.1 * dolce(giro)), a1 = (gradi * PI) / 180;
        let y = cy + R * Math.sin(f) - 40 * Math.sin(PI * gira2) - 40 * gira2;
        if (e > 4) y = Math.max(y, m * Math.abs(Math.cos(a1)) + 0.55 * m * Math.abs(Math.sin(a1)) - 6);
        return { x: d + v * (30 + R * Math.cos(f) + (verso2 - da) * gira2), y: -y, gradi };
      }
      const go = clamp((e - 7) / (indietro ? 20 : 11)), su = indietro ? go * go * (1.75 - 0.75 * go) : dolce(go), torna = indietro ? 0 : Math.pow(clamp((e - 14) / 13), 1.3),
        f = f0 + ((indietro ? 2.5 : 1.8) - f0) * su - 1.05 * torna, R = r0 + (335 - r0) * dolce(clamp((e - 7) / 9));
      const giro = clamp((e - 15) / 25), via = -104 * dolce(clamp((e - 7) / 9)), trottola = -530 * (0.88 * giro + 0.12 * dolce(giro));
      const gradi = ritto + via + trottola, a1 = (gradi * PI) / 180, x = cx + v * R * Math.cos(f); let y = cy + R * Math.sin(f);
      if (e > 4) y = Math.max(y, m * Math.abs(Math.cos(a1)) + 0.55 * m * Math.abs(Math.sin(a1)) - 6);
      return { x, y: -y, gradi };
    };
    if (ka.cavo && u <= STACCO) {
      const D = legata(u, L, lotta), puntati = 11 * clamp(t / 6) * (1 - clamp((u - 5) / 3));
      const P = { q: 0.75 * clamp((u - 3) / 6), ang: 40 + 40 * Math.sin(t * 0.5), est: 0.82, lean: -0.05 * lotta + 0.22 * clamp((u - 6) / 6), giu: 3 + 4 * Math.max(0, lotta) };
      V = coda({ g: vestito(b, 0, { presa: P, verso: -v, gambe: u > 6 ? pende(D.gradi, t, 0.9) : kb.vecchio ? undefined : [[puntati, 0], [-puntati, 0]] }), gx: 0, gy: mezzo(kb), x: D.x, y: D.y, giro: (v * D.gradi * PI) / 180 }, kb);
    } else if (u <= STACCO) {
      V = appesa(L, H);
      if (t < 6) {
        // la mano sta ancora arrivando: dai piedi fermi si piega verso la presa
        const k = dolce(t / 6), fermo = p.x + p.dx + V.gx, su = -V.gy;
        V.x = fermo + (V.x - fermo) * k;
        V.y = su + (V.y - su) * k;
      }
      // i piedi non affondano mai nel terreno: prima piega le ginocchia, poi la mano scivola un poco piu' in basso sul corpo
      const sotto0 = Math.max.apply(null, [-36 - 26 * clamp((u - 4) / 5), 54 + 10 * clamp((u - 4) / 5)].map((x) => V.y + gira(-v * x * kb.u * kb.b - V.gx, V.gy, V.giro)[1])) - 12 + 8 * clamp((u - 4) / 8);
      if (sotto0 > -90) {
        const morbido = 42 * clamp((u - 5) / 4), sotto = (sotto0 + Math.sqrt(sotto0 * sotto0 + morbido * morbido)) / 2; // si stacca da terra senza scatto
        const giu = Math.min(16, sotto / kb.u) * clamp((9 - u) / 5);
        V.g.presa.giu += giu;
        const ritto = Math.pow(Math.max(0, Math.cos(V.giro)), 2);
        V.gy -= sotto * ritto;
        V.y -= sotto * (1 - ritto * Math.cos(V.giro));
      }
      // nemmeno la testa, quando chi lancia e' basso
      const testa = Math.max.apply(null, [-34, 34].map((x) => V.y + gira(x * kb.u * kb.b - V.gx, V.gy - 208 * (kb.vecchio ? 2 : kb.u), V.giro)[1])) + 6;
      if (testa > 0) V.y -= testa;
    } else {
      // volo: il centro del corpo fa un arco dal punto di stacco a terra, il giro e' uno solo
      if (!presaVista.stacco) {
        const dove = (e) => {
          if (ka.cavo) {
            const Lc = lancia(10 + e, e, 0), D = legata(e, Lc, 0);
            return [D.x - Lc.g.x, D.y, D.gradi];
          }
          const L0 = lancia(10 + e, e, 0), H0 = mano(L0), A = appesa(L0, H0), r = gira(-A.gx, A.gy - mezzo(kb), A.giro);
          return [H0[0] - L0.g.x + r[0], H0[1] + r[1], L0.gradi];
        };
        const A = dove(STACCO), B = dove(STACCO - 1);
        presaVista.stacco = [A[0], A[1], A[2], A[0] - B[0], A[1] - B[1]]; // dov'e', quanto e' girato e a che velocita' va
      }
      const w = (u - STACCO) / (FINE - STACCO), q = presaVista.stacco, arrivo = clamp(p.x + p.dir * 600, 210, 1710), fine = arrivo + oltre(kb, arrivo, p.dir, indietro) - p.dir * scivolata(arrivo);
      const x0 = a.x + q[0], y1 = -steso(kb), ruzzola = q[2] < 0, gradi = ka.cavo ? legata(u, L, 0).gradi : q[2] + ((ruzzola ? -274 : 86) - q[2]) * (ruzzola ? 0.6 * w + 0.4 * dolce(w) : 0.8 * w + 0.2 * dolce(w)) + (ka.forma && !ruzzola ? 60 * Math.sin(PI * w) * (1 - w) : 0);
      // parte con la velocita' che aveva in mano piu' la spinta, arriva a terra in picchiata
      const T = FINE - STACCO, h1 = w * w * (3 - 2 * w), m0 = w * (1 - w) * (1 - w), m1 = w * w * (w - 1), via = fine - x0, spinta = (indietro ? 330 : stile(ka) === "piccolo" ? 620 : ka.libero ? 470 : ka.forma ? 440 : 400) + clamp((300 - Math.abs(via)) * 0.9, 0, 150);
      const x = x0 + via * h1 + m0 * (0.4 * q[3] * T + 0.8 * via) + m1 * 0.72 * via;
      let y = q[1] + (y1 - q[1]) * h1 + m0 * (0.4 * q[4] * T - spinta) + m1 * 560;
      // nemmeno in volo i piedi passano sotto terra
      const basso = Math.max.apply(null, [-36, 36].map((f) => y + gira(f * kb.u * kb.b, mezzo(kb), (v * gradi * PI) / 180)[1]).concat(y - mezzo(kb) * 1.08 * Math.cos((gradi * PI) / 180) + 12 + 60 * w)) - 2 - 60 * w;
      if (basso > 0) y -= basso;
      const P = { q: 0.8 * (1 - 0.5 * w), ang: 75 + 40 * Math.sin(t * 0.45), est: 0.85, lean: ruzzola ? 0.24 * Math.sin(PI * w) : -0.12 * w, giu: 3 + 13 * Math.sin(PI * w) };
      V = { g: vestito(b, 0, { presa: P, verso: -v, gambe: pende(gradi * 0.6, t, 0.8 * (1 - w)) }), gx: 0, gy: mezzo(kb), x, y, giro: (v * gradi * PI) / 180, w };
      coda(V, kb);
      V.g.gambe.forEach((f, j) => {
        f[1] += 14 * Math.sin(PI * w);
        const e = dolce(w * 1.6 - 0.6);
        f[0] += (sdraiate[j][0] - f[0]) * e;
        f[1] += (sdraiate[j][1] - f[1]) * e;
      });
    }
    return { L, V, H, i, indietro, v, u, t, lotta, cavo: ka.cavo };
  }
  // Corpo con un punto (gx, gy dai piedi) inchiodato in x,y e girato attorno a quello.
  function inchioda(c, s, V, n) {
    c.save();
    c.translate(V.x, N.terra + V.y);
    c.rotate(V.giro);
    c.translate(-V.gx, V.gy - N.terra);
    N.figura(c, s, V.g, n);
    c.restore();
  }
  function lanciatore(c, s, S, n) {
    const L = S.L, x = L.g.x;
    c.save();
    c.translate(x + L.perno, N.terra - L.hop);
    c.rotate(L.giro);
    c.translate(-L.perno, 0);
    c.translate(-x, -N.terra);
    N.figura(c, s, L.g, n);
    c.restore();
  }
  // Cavo audio: contorno scuro, anima nera, filo rosa. "strada" traccia il percorso.
  function filo(c, strada, largo, luci) {
    c.lineCap = "round";
    c.lineJoin = "round";
    (luci === undefined ? [["#17102a", 15], ["#07050c", 10], ["#ff3fa4", 4]] : [["#17102a", 14], ["#4a4a58", 9]]).forEach(([tinta, w]) => {
      c.strokeStyle = tinta;
      c.lineWidth = w * (largo || 1);
      c.beginPath();
      strada();
      c.stroke();
    });
    if (luci === undefined) return;
    // luce arcobaleno che scorre lungo il cavetto, come sui tasti
    ["#ff3b3b", "#ffb02e", "#f8f546", "#3ee86a", "#39b6ff", "#c04dff"].forEach((tinta, j) => {
      c.strokeStyle = tinta;
      c.lineWidth = 4 * (largo || 1);
      c.lineCap = "butt";
      c.setLineDash([13, 65]);
      c.lineDashOffset = -j * 13 - luci * 3;
      c.beginPath();
      strada();
      c.stroke();
    });
    c.setLineDash([]);
  }
  function jack(c, x, y, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.strokeStyle = "#17102a";
    c.lineWidth = 4;
    [["#ff3fa4", 0, -8, 18, 16], ["#f3c04a", 18, -5, 20, 10], ["#ffe9a6", 38, -3.5, 9, 7]].forEach(([tinta, x0, y0, w, h]) => {
      c.fillStyle = tinta;
      c.beginPath();
      c.rect(x0, y0, w, h);
      c.stroke();
      c.fill();
    });
    c.restore();
  }
  function cavo(c, s, S) {
    const O = [S.H[0], N.terra + S.H[1]], V = S.V, k = N.corpoPresa(V.g.id), W = [V.x, N.terra + V.y], u = S.u, t = S.t, dir = S.L.g.verso;
    // mezza vita davanti e dietro, nel sistema del corpo (che guarda verso V.g.verso)
    const avanti = (k.vecchio ? 78 : Math.max(44, 48 * k.u * k.b * 0.62 + 14)) + (V.g.id === "nfc12" ? 62 : 0), dietro = k.vecchio ? 74 : 36 * k.u * k.b * 0.95 + (V.g.id === "nfc12" ? 34 : 0), lato = V.g.verso, luci = S.cavo === 2 ? s.tick : undefined,
      punta = (x, y, a) => {
        if (S.cavo !== 2) return jack(c, x, y, a);
        c.save();
        c.translate(x, y);
        N.topo(c, dir, a - PI / 2);
        c.restore();
      };
    const giri = u > 0 ? 2 * (1 - clamp((u - 17) / 9)) : 2 * clamp((t - 3) / 5);
    c.save();
    if (giri > 0.02) {
      c.save();
      c.translate(W[0], W[1]);
      c.rotate(V.giro);
      for (let j = 0; j < 2; j++) {
        const q = clamp(giri - j);
        if (q <= 0) continue;
        const y = 16 - 26 * j, x0 = -dietro * lato, x1 = avanti * lato, xf = x1 + (x0 - x1) * q;
        filo(c, () => {
          c.moveTo(x1, y - 5);
          c.quadraticCurveTo(x1 + (xf - x1) * 0.5, y + 22 * q, xf, y - 3);
        }, 0.95, luci);
      }
      if (giri > 1.6 && u < 18) punta(avanti * 0.25 * lato, 24, PI / 2 + 0.25 * Math.sin(s.tick * 0.2));
      c.restore();
    }
    const via = Math.atan2(O[1] - W[1], O[0] - W[0]);
    let F = [W[0] + 0.55 * (avanti + dietro) * 0.5 * Math.cos(via), W[1] + 0.35 * avanti * Math.sin(via)], molle = 0, libero = false;
    if (u === 0 && t < 5) {
      // il lazo parte dalla console, si apre e arriva alla vita
      const q = dolce(clamp(t / 5));
      F = [O[0] + (F[0] - O[0]) * q, O[1] + (F[1] - O[1]) * q - 90 * Math.sin(PI * q)];
      const rx = 26 + 46 * Math.sin(PI * clamp(q)), cx = F[0] + dir * rx;
      filo(c, () => c.ellipse(cx, F[1], rx, rx * 0.42, 0.25 * dir, 0, PI * 2), 0.9, luci);
      if (S.cavo === 2) punta(cx + dir * rx, F[1], 0.5 * dir + PI / 2);
      molle = 40 * (1 - q);
    } else if (u > 26) {
      // srotolato: il capo libero torna alla console come una frusta
      if (presaVista && !presaVista.capo) presaVista.capo = [F[0] - O[0], F[1] - O[1]];
      const q = clamp((u - 26) / 11), e = q * q * (3 - 2 * q), da = presaVista ? presaVista.capo : [0, 0];
      F = [O[0] + da[0] * (1 - e) + dir * 70 * Math.sin(PI * q), O[1] + da[1] * (1 - e) + 60 * Math.sin(2 * PI * q)];
      molle = 90 * Math.sin(PI * q);
      libero = true;
      if (q >= 1) return c.restore();
    } else if (u === 0) molle = 26 * Math.max(0, -S.lotta) + 5;
    else molle = 34 * Math.sin(PI * clamp((u - 1) / 6)) * (u < 7 ? 1 : 0);
    const dx = F[0] - O[0], dy = F[1] - O[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, vibra = u === 0 && t >= 5 ? 3.5 * Math.abs(S.lotta) * Math.sin(s.tick * 0.9) : 0,
      C1 = [O[0] + dx * 0.33 + nx * vibra + (libero ? nx * molle : 0), O[1] + dy * 0.33 + ny * vibra + (libero ? ny * molle : molle)],
      C2 = [O[0] + dx * 0.67 - nx * vibra - (libero ? nx * molle : 0), O[1] + dy * 0.67 - ny * vibra + (libero ? -ny * molle : molle)];
    filo(c, () => {
      c.moveTo(O[0], O[1]);
      c.bezierCurveTo(C1[0], C1[1], C2[0], C2[1], F[0], F[1]);
    }, 1, luci);
    if (libero) punta(F[0], F[1], Math.atan2(F[1] - C2[1], F[0] - C2[0]));
    if (S.cavo === 2) return c.restore();
    // presa sulla console
    c.fillStyle = "#17102a";
    c.beginPath();
    c.arc(O[0], O[1], 11, 0, PI * 2);
    c.fill();
    c.fillStyle = "#f3c04a";
    c.beginPath();
    c.arc(O[0], O[1], 6, 0, PI * 2);
    c.fill();
    c.restore();
  }
  // Dopo l'impatto: rimbalzo, scivolata e ci si rialza. r = rialzo che cala da 24 a 0; v = verso di chi ha lanciato.
  function caduto(c, s, g0, n, r, x) {
    const v = -g0.latoCaduta, k = N.corpoPresa(g0.id), dir = g0.verso === -v ? 1 : -1, giu = clamp((24 - r) / 9), su = dolce(clamp((12 - r) / 12));
    const due = clamp((15 - r) / 5), leggero = clamp(1.5 - k.massa / 130, 0.45, 1), salto = 74 * leggero * Math.sin(PI * giu) * (giu < 1 ? 1 : 0) + 15 * leggero * Math.sin(PI * due) * (due < 1 ? 1 : 0), scivola = -dir * v * scivolata(x) * (1 - uscita(giu)), fermo = s.gelo && r === 24;
    const gradi = (fermo || r === 24 ? 86 : 90 + 13 * Math.sin(PI * giu)) * (1 - su), mez = steso(k) + (mezzo(k) - steso(k)) * Math.min(1, su * 1.25);
    const gambe = [0, 1].map((f) => [sdraiate[f][0] * (1 - su), (10 + 26 * Math.sin(PI * giu) + (f ? 9 : 0)) * (1 - su) + 20 * Math.sin(PI * su)]);
    const g = vestito(g0, 0, { verso: r < 6 ? g0.verso : -v, gambe, colpito: 0, presa: { q: 0.55 * (1 - su), ang: 95, est: 0.8, lean: 0.3 * Math.sin(PI * su) - 0.08 * (1 - su), giu: 14 * Math.sin(PI * su) + 3 * (1 - su) } });
    c.save();
    inchioda(c, s, coda({ g, gx: 0, gy: mezzo(k), x: x + scivola + oltre(k, x, dir * v, dir < 0) * (1 - su), y: -mez - salto, giro: (v * gradi * PI) / 180 }, k), n);
    c.restore();
  }
  // Scaraventato fuori dall'arena e dentro quella accanto: ruzzola all'indietro e arriva di schiena, dove poi lo riprende "caduto".
  function sfondato(c, s, n) {
    const p = s.sfonda, t = p.t, v = p.dir, b = s.giocatori[n], k = N.corpoPresa(b.id), dentro = t >= 40, w = dentro ? (t - 40) / 26 : 0, e = dolce(clamp((t - 46) / 20));
    const gradi = dentro ? -274 + 14 * (66 - t) - 40 * (1 - w) * w : -10 - 15 * (t - 9), a = (gradi * PI) / 180;
    const x = b.x + e * (oltre(k, b.x, v, false) - v * scivolata(b.x)), y = -(b.y + mezzo(k) + (steso(k) - mezzo(k)) * e);
    const g = vestito(b, 0, { verso: -v, gambe: pende(gradi * 0.6, t, 0.9 * (1 - e)), presa: { q: 0.8, ang: 75 + 45 * Math.sin(t * 0.5), est: 0.85, lean: 0.22 * (1 - e), giu: 14 * (1 - e) + 3 } });
    g.gambe.forEach((f, j) => {
      f[0] += (sdraiate[j][0] - f[0]) * e;
      f[1] += (sdraiate[j][1] - f[1]) * e + 14 * (1 - e);
    });
    const V = { g, gx: 0, gy: mezzo(k), x, y, giro: v * a };
    // testa e piedi non passano sotto terra
    const basso = Math.max(y + mezzo(k) * Math.abs(Math.cos(a)) * 0.95, y + 0.36 * mezzo(k)) - 30 * w;
    if (dentro && basso > 0) V.y -= basso * (1 - e);
    inchioda(c, s, coda(V, k), n);
  }
  // Scia del corpo che vola: tre archi lungo la strada appena fatta.
  function sciaVolo(c, S, col) {
    const st = presaVista && presaVista.stacco;
    if (!st || !S.V.w) return;
    const h = presaVista.via || (presaVista.via = []);
    if (!h.length || h[h.length - 1][2] !== S.u) h.push([S.V.x, S.V.y, S.u]);
    if (h.length > 9) h.shift();
    if (h.length < 3) return;
    c.save();
    c.lineCap = "round";
    [[-62, 9, "#ffffff", 0.34], [4, 15, col, 0.4], [64, 8, "#ffffff", 0.3]].forEach(([dy, largo, tinta, alfa]) => {
      c.strokeStyle = tinta;
      for (let j = 1; j < h.length; j++) {
        c.globalAlpha = (alfa * j) / h.length;
        c.lineWidth = (largo * j) / h.length;
        c.beginPath();
        c.moveTo(h[j - 1][0], N.terra + h[j - 1][1] + dy);
        c.lineTo(h[j][0], N.terra + h[j][1] + dy);
        c.stroke();
      }
    });
    c.restore();
  }
  // Il pavimento dove si schianta: crepe, onda radente e sassi che saltano.
  function botta(c, tick) {
    const q = M.botta, eta = q ? tick - q.nato : 99;
    if (eta < 0 || eta > 46) return;
    const u = eta / 46, e = uscita(clamp(eta / 16)), f = q.forza, y0 = N.terra + 6;
    c.save();
    c.translate(q.x, y0);
    c.strokeStyle = "#1a0d14";
    c.lineCap = "round";
    c.globalAlpha = 0.85 * clamp((1 - u) * 2.2);
    for (let j = 0; j < 9; j++) {
      const a = (j * 2 * PI) / 9 + 0.5 * caso(j + q.nato), l = (130 + 150 * caso(j * 3 + q.nato)) * f * clamp(eta / 5), x = Math.cos(a), y = 0.27 * Math.sin(a);
      c.lineWidth = 7 * (1 - 0.5 * u);
      c.beginPath();
      c.moveTo(20 * x, 20 * y);
      c.lineTo(l * 0.5 * x + 12 * (caso(j) - 0.5), l * 0.5 * y + 5 * (caso(j + 9) - 0.5));
      c.lineTo(l * x, l * y);
      c.stroke();
    }
    c.strokeStyle = "#ffe9c4";
    c.globalAlpha = 0.7 * (1 - e);
    c.lineWidth = 16 * (1 - e) + 1;
    c.beginPath();
    c.ellipse(0, 0, 70 + 380 * f * e, 12 + 52 * f * e, 0, 0, PI * 2);
    c.stroke();
    c.restore();
  }
  // I sassi stanno davanti a tutti: e' quello che fa sentire il colpo.
  function sassi(c, tick) {
    const q = M.botta, eta = q ? tick - q.nato : 99, f = q ? q.forza : 1;
    if (eta < 0 || eta > 40) return;
    c.save();
    c.translate(q.x, N.terra + 14);
    c.lineWidth = 2.5;
    c.strokeStyle = "#1a0d14";
    for (let j = 0; j < 16; j++) {
      const v = (caso(j * 5 + q.nato) - 0.5) * 34, su = (12 + 13 * caso(j * 7 + q.nato)) * f, y = -su * eta + 0.75 * eta * eta;
      if (y > 0) continue;
      const l = 9 + 15 * caso(j + 31);
      c.save();
      c.translate(v * eta, y);
      c.rotate(eta * 0.3 + j);
      c.fillStyle = j % 3 ? "#8a6a58" : "#c9a888";
      c.beginPath();
      c.moveTo(-l / 2, -l * 0.3);
      c.lineTo(l * 0.2, -l / 2);
      c.lineTo(l / 2, l * 0.1);
      c.lineTo(-l * 0.1, l / 2);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
    c.restore();
  }
  let atto = null; // la presa in corso, calcolata una volta per fotogramma
  function attore(c, s, n) {
    if (s.lancio && atto && atto.L.g.presa.dopo) {
      // chi lancia, poi la vittima, poi quello che la tiene: braccio e treppiede, o il cavo
      if (n !== atto.i) return;
      N.sopraPresa = null;
      // in cima al giro del cavo l'altro passa dietro la testa di chi lo fa roteare, che cosi' resta scoperta
      const dietro = atto.cavo && atto.u >= (atto.indietro ? 20 : 14) && (atto.indietro || atto.u <= 23);
      if (dietro) inchioda(c, s, atto.V, 1 - n);
      lanciatore(c, s, atto, n);
      if (!dietro) inchioda(c, s, atto.V, 1 - n);
      if (N.sopraPresa) N.sopraPresa();
      N.sopraPresa = null;
      if (atto.cavo) cavo(c, s, atto);
      return;
    }
    if (s.lancio && atto) return n === atto.i ? lanciatore(c, s, atto, n) : inchioda(c, s, atto.V, n);
    if (s.sfonda && n === s.sfonda.i && s.sfonda.t > 8 && s.sfonda.t < 66) return sfondato(c, s, n);
    const g0 = s.giocatori[n],
      m = M.g[n],
      lancio = s.lancio;
    let x = g0.x + m.off;
    if (s.gelo && g0.colpito > 8 && s.fase === "lotta") x += (s.tick % 2 ? 7 : -7);
    const g = Object.assign({}, g0, { x, senzaOmbra: true });
    const ult = s.round[s.round.length - 1];
    if (s.fase === "esito" && ult && ult.vincitore === n + 1 && s.attesa < 78 && N.spettacolo) return N.spettacolo.balla(c, s, n, g0.x, s.tick - M.inizio, 1);
    if (m.piatto) {
      c.save();
      c.translate(x, N.terra);
      c.scale(1 + 0.5 * m.piatto, 1 - 0.72 * m.piatto);
      c.translate(-x, -N.terra);
      N.figura(c, s, g, n);
      c.restore();
      return;
    }
    if (g0.scatto && g0.scattoD) {
      // scatto: busto in avanti e passo lungo
      const u = Math.sin(PI * clamp((14 - g0.scatto) / 14));
      g.andatura = 6;
      g.passoDir = g0.scattoD * g0.verso;
      c.save();
      c.translate(x, N.terra - 20);
      c.rotate(0.13 * u * g0.scattoD);
      c.translate(-x, 20 - N.terra);
      N.figura(c, s, g, n);
      c.restore();
      return;
    }
    // finito al tappeto da un lancio: resta steso, e col colpo di grazia in arrivo si rialza barcollando
    const rialzo = g0.rialzo && (s.fase === "lotta" ? g0.rialzo : s.fase === "chiudi" ? Math.max(0, 24 - (s.tick - M.inizio)) : s.fase === "esito" && M.steso[n] === "Lancio" && !M.alzato ? Math.max(15, 24 - (s.tick - M.inizio)) : 0);
    if (rialzo) return caduto(c, Object.assign({}, s, { fase: "lotta" }), g0, n, rialzo, x);
    if (!g0.tenta) return N.figura(c, s, g, n);
    // sta allungando la mano per afferrare
    const q = (6 - g0.tenta) / 5;
    g.presa = { q, ang: 4, est: 0.92, lean: 0.08 * q, giu: 6 * q, misto: 0 };
    N.figura(c, s, g, n);
  }
  // Prima dell'incontro si disegnano in piccolo le pose dei due lottatori: ritagli e luci sono pronti al primo colpo.
  N.prepara = function (s) {
    if (N.dio && (s.dio || s.giocatori.some((g) => N.dati[g.id].dio))) N.dio.prepara(s);
    else if (N.dio && N.dio.lascia) N.dio.lascia([], s.scena);
    // incontro nuovo: si lascia la memoria di chi non combatte e delle arene di prima
    if (N.liberaFigure) N.liberaFigure(s.giocatori.map((g) => g.id));
    if (N.liberaArene) N.liberaArene(s.scena);
    try {
      const a = document.createElement("canvas");
      a.width = a.height = 48;
      const c = a.getContext("2d");
      c.scale(0.025, 0.025);
      N.fondale(c, s, N.immagini);
      s.giocatori.forEach((g, n) => {
        [[-1, 0, 0], [-1, 0, 1], [0, 0.3, 0], [0, 0.6, 1], [1, 0.3, 0], [1, 0.6, 0], [2, 0.5, 0], [3, 0.5, 0], [4, 0.4, 0]].forEach(([az, u, giu]) => {
          const m = az < 0 ? null : N.tempi[g.id][az];
          N.figura(c, Object.assign({}, s, { fase: "lotta", tick: 9 }), Object.assign({}, g, { azione: az, t: m ? Math.floor(m.fine * u) : 0, basso: !!giu, pose: giu }), n);
        });
        N.figura(c, Object.assign({}, s, { fase: "lotta" }), Object.assign({}, g, { y: 160, vy: 4 }), n);
      });
    } catch (e) {
      // si prepareranno strada facendo
    }
  };
  let campo = null;
  R.pulisci = () => { tela = null; campo = null; };    // dopo un disegno interrotto a meta' il livello dei lottatori si rifa' da capo
  const tinte = {};                                    // la luce di ogni arena sui lottatori, preparata una volta
  function attori(c, s, matrice) {
    if (s.dio) return N.dio.attori(c, s, attore, ombra);
    const lancio = s.lancio,
      l = luci[s.scena];
    atto = lancio ? scenaPresa(s) : null;
    if (N.pavimento) N.pavimento(c, s);
    botta(c, s.tick);
    const fronte = lancio ? lancio.i : s.giocatori[1].tenta ? 1 : s.giocatori[0].tenta ? 0 : s.giocatori[0].azione >= 0 || s.giocatori[0].y ? 0 : 1;
    const balla = s.fase === "esito" && s.attesa < 78 && s.round.length ? s.round[s.round.length - 1].vincitore - 1 : -1;
    if (atto) {
      const V = atto.V, k = N.corpoPresa(V.g.id), r = gira(-V.gx, V.gy - mezzo(k), V.giro);
      ombra(c, atto.L.g.x, atto.L.hop);
      ombra(c, V.x + r[0], Math.max(0, -V.y - r[1] - mezzo(k)));
      sciaVolo(c, atto, N.dati[V.g.id].col || "#ffd9a0");
    } else s.giocatori.forEach((g, n) => n !== balla && ombra(c, g.x + M.g[n].off, g.y));
    c.globalAlpha = 1;
    if (R.dettaglio > 1)
      s.giocatori.forEach((g, n) => {
        const h = M.g[n].scia;
        for (let j = h.length - 1; j > 0; j -= 3) {
          c.save();
          c.globalAlpha = 0.2 - 0.022 * j;
          N.figura(c, s, Object.assign({}, g, { x: h[j], senzaOmbra: true }), n);
          c.restore();
        }
      });
    if (R.dettaglio < 2 || !l) {
      attore(c, s, 1 - fronte);
      attore(c, s, fronte);
      return;
    }
    // i due lottatori vanno su un livello loro, cosi' prendono la luce dell'arena senza toccare lo sfondo
    const cv = c.canvas;
    if (!tela) tela = document.createElement("canvas");
    if (tela.width !== cv.width || tela.height !== cv.height) {
      tela.width = cv.width;
      tela.height = cv.height;
    }
    const t = tela.getContext("2d");
    t.setTransform(1, 0, 0, 1, 0, 0);
    if (campo && campo[4] === tela) t.clearRect(campo[0], campo[1], campo[2], campo[3]);
    // si lavora solo nel riquadro che contiene i lottatori: il resto dello schermo non costa niente
    let bx = -300, by = -300, bw = 2600, bh = 1700;
    if (!R.pieno && !lancio && balla < 0) {
      const lati = s.giocatori.map((g, n) => {
        const q = N.furia && N.furia.ampio(g) ? 1920 : g.azione >= 0 || g.colpito || g.stordito || g.verso !== 1 && g.verso !== -1 ? 860 : 470;
        return [g.x + M.g[n].off - q, g.x + M.g[n].off + q, N.terra - g.y - 850];
      });
      bx = Math.min(lati[0][0], lati[1][0]);
      bw = Math.max(lati[0][1], lati[1][1]) - bx;
      by = Math.min(lati[0][2], lati[1][2]);
      bh = N.terra + 110 - by;
    } else if (atto && !R.pieno) {
      const x1 = atto.L.g.x, x2 = atto.V.x;
      bx = Math.min(x1, x2) - 640;
      bw = Math.max(x1, x2) + 640 - bx;
    }
    const px = Math.max(0, Math.floor(bx * matrice[0] + matrice[1])),
      py = Math.max(0, Math.floor(by * matrice[0] + matrice[2])),
      pw = Math.min(tela.width, Math.ceil((bx + bw) * matrice[0] + matrice[1])) - px,
      ph = Math.min(tela.height, Math.ceil((by + bh) * matrice[0] + matrice[2])) - py;
    if (pw < 1 || ph < 1) return;
    campo = [px, py, pw, ph, tela];
    t.save();
    t.beginPath();
    t.rect(px, py, pw, ph);
    t.clip();
    [1 - fronte, fronte].forEach((n) => {
      t.setTransform(matrice[0], 0, 0, matrice[0], matrice[1], matrice[2]);
      const g = s.giocatori[n];
      attore(t, s, n);
      if (R.misura) R.misura("figura", t);
      // lampo sul corpo di chi e' appena stato colpito
      if (n !== fronte && g.colpito > 9 && s.fase === "lotta" && (s.gelo > 2 || g.colpito > 10)) {
        t.save();
        t.globalCompositeOperation = "source-atop";
        t.fillStyle = s.gelo > 3 ? "rgba(255,246,220,.42)" : "rgba(255,170,90,.2)";
        t.fillRect(bx, by, bw, bh);
        t.restore();
      }
    });
    t.setTransform(matrice[0], 0, 0, matrice[0], matrice[1], matrice[2]);
    t.globalCompositeOperation = "source-atop";
    let g1 = tinte[s.scena];
    if (!g1) {
      const buio = clamp(0.62 - l[2]);
      g1 = tinte[s.scena] = t.createLinearGradient(0, 380, 0, 930);
      g1.addColorStop(0, "#" + l[0] + esa(0.1 + buio * 0.35));
      g1.addColorStop(0.55, "#" + l[0] + esa(0.05 + buio * 0.3));
      g1.addColorStop(0.86, "#" + l[1] + esa(0.16 + buio * 0.35));
      g1.addColorStop(1, "#1c1020" + esa(0.3));
    }
    t.fillStyle = g1;
    t.fillRect(bx, by, bw, bh);
    t.globalCompositeOperation = "source-over";
    t.restore();
    if (R.dettaglio > 1 && lucidi.includes(s.scena)) {
      // riflesso leggero sui pavimenti lucidi
      const riga = matrice[0] * (N.terra + 2) + matrice[2];
      c.save();
      c.beginPath();
      c.rect(-300, N.terra + 2, 2600, 200);
      c.clip();
      c.globalAlpha = N.bagnate && N.bagnate[s.scena] ? 0.22 : 0.13;
      c.setTransform(1, 0, 0, -1, 0, 2 * riga);
      c.drawImage(tela, px, py, pw, ph, px, py, pw, ph);
      c.restore();
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(tela, px, py, pw, ph, px, py, pw, ph);
    c.restore();
  }
  function esa(a) {
    const v = Math.round(clamp(a) * 255).toString(16);
    return v.length < 2 ? "0" + v : v;
  }

  // ------------------------------------------------------------------ impatti e polvere
  function stella(c, r, r2, punte) {
    c.beginPath();
    for (let j = 0; j < punte * 2; j++) {
      const q = j % 2 ? r2 : r * (0.72 + 0.28 * ((j / 2) % 2)),
        a = (PI * j) / punte;
      c.lineTo(q * Math.cos(a), q * Math.sin(a));
    }
    c.closePath();
  }
  function scintille(c, seme, quante, u, verso, forza, colori) {
    c.lineCap = "round";
    for (let j = 0; j < quante; j++) {
      const r1 = caso(seme + j * 7.3),
        r2 = caso(seme + j * 3.1 + 50);
      const a = (r1 - 0.5) * 2.7 + (verso > 0 ? 0 : PI),
        v = (150 + 260 * r2) * (1 + 0.35 * forza),
        e = uscita(u * 1.1),
        x = Math.cos(a) * v * e,
        y = Math.sin(a) * v * e * 0.8 + 190 * u * u,
        l = (0.2 + 0.3 * r2) * (1 - u) * v * 0.5;
      c.globalAlpha = clamp((1 - u) * 1.5);
      c.strokeStyle = colori[j % colori.length];
      c.lineWidth = (3 + 5 * r2) * (1 - u * 0.7);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - Math.cos(a) * l, y - Math.sin(a) * l * 0.8 - 26 * u);
      c.stroke();
    }
  }
  function impatti(c, s) {
    c.save();
    M.polvere.forEach((p) => {
      const u = clamp((M.tick - p.nato) / 26),
        e = uscita(u);
      for (let j = 0; j < p.quanti; j++) {
        const v = p.verso || (j % 2 ? 1 : -1),
          r = caso(p.nato + j * 5.7);
        macchia(c, "226,202,170", p.x + v * (22 + e * (50 + 120 * r) * p.forza), N.terra - 8 - e * (18 + 40 * caso(j + p.nato)), (46 + 90 * e) * p.forza, (34 + 62 * e) * p.forza, 0.34 * (1 - u));
      }
    });
    c.globalAlpha = 1;
    s.effetti.forEach((e) => {
      const u = clamp(e.eta / e.vita),
        d = dato(e),
        seme = (e.x * 13 + e.y) % 977,
        f = d.forza,
        q = uscita(u);
      c.save();
      c.translate(e.x + d.off, N.terra - e.y);
      if (e.tipo === "polvere") {
        for (let j = 0; j < 10; j++) {
          const v = j % 2 ? 1 : -1;
          macchia(c, "226,202,170", v * (30 + q * (70 + 150 * caso(j + seme))), -10 - q * (14 + 34 * caso(j * 3 + seme)), 60 + 110 * q, 40 + 70 * q, 0.36 * (1 - u));
        }
      } else if (e.tipo === "perfetta") {
        // scudo di luce a esagono che si spalanca, raggi netti e scritta
        const v = e.verso || 1;
        c.globalCompositeOperation = "lighter";
        macchia(c, "150,235,255", 0, 0, 520 + 260 * q, 520 + 260 * q, 1.1 * (1 - u) * (1 - u));
        for (let j = 0; j < 3; j++) {
          const r = 70 + 62 * j + 170 * q;
          c.globalAlpha = Math.pow(1 - u, 1.4) * (1 - j * 0.22);
          c.strokeStyle = j ? "#58d6ff" : "#ffffff";
          c.lineWidth = (17 - 5 * j) * (1 - u) + 1;
          c.beginPath();
          for (let i = 0; i < 6; i++) c.lineTo(r * 0.62 * Math.cos((i * PI) / 3 + PI / 6), r * Math.sin((i * PI) / 3 + PI / 6));
          c.closePath();
          c.stroke();
        }
        c.fillStyle = "#e9fdff";
        for (let j = 0; j < 12; j++) {
          const a = (j * PI) / 6 + 0.26, r0 = 90 + 330 * q, r1 = r0 + 170 * (1 - u) * (0.6 + 0.6 * caso(j + seme));
          c.globalAlpha = 1 - u;
          c.beginPath();
          c.moveTo(r0 * Math.cos(a - 0.03), r0 * Math.sin(a - 0.03));
          c.lineTo(r1 * Math.cos(a), r1 * Math.sin(a));
          c.lineTo(r0 * Math.cos(a + 0.03), r0 * Math.sin(a + 0.03));
          c.fill();
        }
        c.globalCompositeOperation = "source-over";
        scintille(c, seme, 14, u, -v, 1, ["#ffffff", "#8feaff", "#ffe98a"]);
        const k = 1 + 0.7 * Math.pow(1 - clamp(u * 5), 2);
        testo(c, "PARATA PERFETTA!", -v * 60, -250 - 26 * q, 54 * k, "#baf6ff", "center", 760, clamp((1 - u) * 3));
      } else if (e.tipo === "blocco") {
        c.globalCompositeOperation = "lighter";
        macchia(c, "70,190,255", 0, 0, 260 + 90 * q, 260 + 90 * q, 0.75 * (1 - u));
        c.globalAlpha = 1 - u;
        c.strokeStyle = "#c9f6ff";
        const lato = e.verso > 0 ? 0 : PI;
        for (let j = 0; j < 2; j++) {
          c.lineWidth = (13 - 7 * j) * (1 - u) + 1;
          c.beginPath();
          c.arc(-60 * (e.verso || 1), 0, 92 + 46 * j + 40 * q, lato - 1.05 + 0.2 * j, lato + 1.05 - 0.2 * j);
          c.stroke();
        }
        scintille(c, seme, 7, u, -(e.verso || 1), 0, ["#ffffff", "#8feaff"]);
      } else {
        c.globalCompositeOperation = "lighter";
        macchia(c, "255,140,40", 0, 0, (330 + 150 * f) * (0.6 + 0.5 * q), (330 + 150 * f) * (0.6 + 0.5 * q), 0.95 * (1 - u) * (1 - u));
        // onda d'urto
        c.globalAlpha = Math.pow(1 - u, 2.4) * (f > 1 ? 0.6 : 0.9);
        c.strokeStyle = f > 1 ? "#ffe9b0" : "#ffcf86";
        c.lineWidth = (12 + 3 * f) * (1 - u) + 1;
        c.beginPath();
        c.ellipse(0, 0, (54 + 26 * f + (130 + 26 * f) * q) * 0.82, 54 + 26 * f + (130 + 26 * f) * q, 0, 0, PI * 2);
        c.stroke();
        c.globalCompositeOperation = "source-over";
        if (u < 0.45) {
          // nucleo del colpo: contorno scuro, arancio, bianco
          const k = (1 - u / 0.45) * (0.75 + 0.25 * f);
          c.save();
          c.rotate(seme);
          c.globalAlpha = 1;
          c.fillStyle = "#2a0f12";
          stella(c, 150 * k + 14, 46 * k + 8, 7);
          c.fill();
          c.fillStyle = "#ff9d2b";
          stella(c, 150 * k, 44 * k, 7);
          c.fill();
          c.fillStyle = "#fffbe8";
          stella(c, 96 * k, 30 * k, 7);
          c.fill();
          c.restore();
        }
        scintille(c, seme, 9 + 7 * f, u, e.verso || 1, f, ["#fff7d6", "#ffc34d", "#ff7a2a"]);
        if (e.tipo === "contro") {
          // colpo d'incontro: lama rossa di traverso e scritta
          c.save();
          c.rotate(-0.32 * (e.verso || 1));
          c.globalAlpha = Math.pow(1 - u, 1.6);
          c.fillStyle = "#ff3d2a";
          c.beginPath();
          c.ellipse(0, 0, 420 * q + 60, 26 * (1 - u), 0, 0, 7);
          c.fill();
          c.fillStyle = "#fff";
          c.beginPath();
          c.ellipse(0, 0, 360 * q + 40, 10 * (1 - u), 0, 0, 7);
          c.fill();
          c.restore();
          testo(c, "CONTRO!", 0, -230 - 30 * q, 60 * (1 + 0.8 * Math.pow(1 - clamp(u * 5), 2)), "#ff8a5a", "center", 600, clamp((1 - u) * 3));
        }
      }
      c.restore();
    });
    c.restore();
  }
  // Scia di un colpo: falce che segue la punta del piede (coordinate vere, gia' proporzionate).
  R.falce = (c, raggio, angolo, ampiezza, alfa, colore) => {
    if (alfa < 0.04 || ampiezza < 0.06) return;
    c.save();
    [[1, colore, 0.55, 46], [0.8, "#ffffff", 0.6, 17]].forEach(([k, col, a, spesso]) => {
      c.globalAlpha = alfa * a;
      c.fillStyle = col;
      c.beginPath();
      const n = 12;
      for (let j = 0; j <= n; j++) {
        const t = angolo + (ampiezza * k * j) / n;
        c.lineTo((raggio + 9) * Math.cos(t), (raggio + 9) * Math.sin(t));
      }
      for (let j = n; j >= 0; j--) {
        const t = angolo + (ampiezza * k * j) / n,
          r = raggio + 9 - spesso * Math.pow(1 - j / n, 0.8);
        c.lineTo(r * Math.cos(t), r * Math.sin(t));
      }
      c.fill();
    });
    c.restore();
  };
  // Scia di un pugno: due strisce sopra e sotto il braccio. Sul braccio niente, o sembra di vetro.
  R.strisce = (c, x, y, lunga, alfa, colore) => {
    if (alfa < 0.05) return;
    c.save();
    [[-27, 5, 0.8, 0.5, "#ffffff"], [-34, 4, 0.5, 0.6, colore], [25, 5, 0.88, 0.5, "#ffffff"], [32, 4, 0.55, 0.6, colore]].forEach(([dy, h, k, a, tinta]) => {
      c.globalAlpha = alfa * a;
      c.fillStyle = tinta;
      c.beginPath();
      c.moveTo(x - lunga * k, y + dy);
      c.quadraticCurveTo(x - lunga * 0.3, y + dy - h, x + 3, y + dy);
      c.quadraticCurveTo(x - lunga * 0.3, y + dy + h, x - lunga * k, y + dy);
      c.fill();
    });
    c.restore();
  };

  // ------------------------------------------------------------------ scritte e barre
  const CARATTERE = 'NFC,"Arial Black","Impact",Arial,sans-serif';
  function testo(c, str, x, y, size, colore, align, max, alfa) {
    c.save();
    if (alfa !== undefined) c.globalAlpha = alfa;
    c.translate(x, y);
    c.transform(1, 0, -0.14, 1, 0, 0);
    c.font = "900 " + size + "px " + CARATTERE;
    c.textAlign = align || "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.strokeStyle = "#0d0a18";
    c.lineWidth = Math.max(5, size * 0.15);
    c.strokeText(str, 0, size * 0.04, max || 1820);
    c.fillStyle = colore;
    c.fillText(str, 0, 0, max || 1820);
    c.restore();
  }
  // Annuncio grande: entra di colpo, resta, esce. t in tick dall'inizio, durata totale.
  function annuncio(c, str, t, durata, size, c1, c2, y) {
    if (t < 0 || t > durata) return;
    str = str.split("").join("\u200a");              // un filo d'aria: col bordo doppio le lettere non devono toccarsi
    const e = clamp(t / 7),
      esce = clamp((t - durata + 8) / 8),
      k = 1 + 1.5 * Math.pow(1 - e, 2) + 0.03 * Math.sin(clamp((t - 7) / 9) * PI) + 0.5 * esce * esce,
      a = clamp(e * 1.6) * (1 - esce);
    y = y || 372;
    c.save();
    c.globalAlpha = 0.72 * a;
    c.fillStyle = "#0d0a18";
    const h = size * 0.62 * uscita(t / 9);
    c.beginPath();
    c.moveTo(0, y - h + 26);
    c.lineTo(1920, y - h - 26);
    c.lineTo(1920, y + h - 26);
    c.lineTo(0, y + h + 26);
    c.fill();
    c.fillStyle = c2;
    c.fillRect(0, 0, 0, 0);
    c.beginPath();
    c.moveTo(0, y + h + 26);
    c.lineTo(1920, y + h - 26);
    c.lineTo(1920, y + h - 18);
    c.lineTo(0, y + h + 36);
    c.moveTo(0, y - h + 26);
    c.lineTo(1920, y - h - 26);
    c.lineTo(1920, y - h - 34);
    c.lineTo(0, y - h + 16);
    c.fill();
    c.translate(960, y);
    c.rotate(-0.027);
    c.scale(k, k);
    c.transform(1, 0, -0.16, 1, 0, 0);
    c.globalAlpha = a;
    c.font = "900 " + size * 1.12 + "px " + CARATTERE;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = size * 0.17;
    c.strokeStyle = "#0d0a18";
    c.strokeText(str, 0, size * 0.05, 1640);
    if (size > 120) {
      c.lineWidth = size * 0.035;
      c.strokeStyle = "#ffffff";
      c.strokeText(str, 0, 0, 1640);
    }
    const g = c.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
    g.addColorStop(0, "#fffbe0");
    g.addColorStop(0.48, c1);
    g.addColorStop(0.52, c2);
    g.addColorStop(1, c1);
    c.fillStyle = g;
    c.fillText(str, 0, 0, 1640);
    c.restore();
  }
  const forma = (c, x, y, w, h, k) => {
    c.beginPath();
    c.moveTo(x + k, y);
    c.lineTo(x + w + k, y);
    c.lineTo(x + w - k, y + h);
    c.lineTo(x - k, y + h);
    c.closePath();
  };
  function sfuma(c, y, h, a, b, d) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a);
    g.addColorStop(0.45, b);
    g.addColorStop(1, d);
    return g;
  }
  const ROSSO = 330;
  // un lato delle barre (nome, vita, ritratto, round, speciale)
  function lato(c, s, i, tick) {
    const g = s.giocatori[i];
    {
      const m = M.g[i],
        d = N.dati[g.id],
        col = i ? "#ff7850" : "#4fe6dc",
        // rosso: una super puo' bastare (la piu' forte toglie 322). Arancio: meta' vita
        bassa = g.vita > 0 && g.vita <= ROSSO,
        media = g.vita <= 500,
        batte = 0.5 + 0.5 * Math.sin(tick * 0.22);
      c.save();
      if (i) {
        c.translate(1920, 0);
        c.scale(-1, 1);
      }
      // barra della vita
      forma(c, 176, 74, 672, 52, 9);
      c.fillStyle = "#0d0a18";
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = bassa ? "rgba(255,90,60," + (0.5 + 0.5 * batte) + ")" : "#f4e6c8";
      c.stroke();
      forma(c, 186, 82, 652, 36, 6);
      c.fillStyle = "#3b1722";
      c.fill();
      c.save();
      c.clip();
      const w = (v) => (652 * v) / 1000 + 14,
        x0 = 838 + 7;
      c.fillStyle = "#fff4f0";
      if (m.vita > g.vita) c.fillRect(x0 - w(m.vita), 82, w(m.vita), 36);
      c.fillStyle = bassa ? sfuma(c, 82, 36, "#ff8f7a", "#f02a1c", "#96100c") : media ? sfuma(c, 82, 36, "#ffd9a0", "#ff9226", "#c4540c") : sfuma(c, 82, 36, "#fff6b8", "#ffd23c", "#e08a12");
      if (g.vita > 0) c.fillRect(x0 - w(g.vita), 82, w(g.vita), 36);
      c.fillStyle = "rgba(255,255,255,.28)";
      if (g.vita > 0) c.fillRect(x0 - w(g.vita), 84, w(g.vita), 9);
      c.fillStyle = "rgba(20,8,20,.28)";
      for (let j = 1; j < 10; j++) c.fillRect(186 + 65.2 * j, 82, 3, 36);
      c.restore();
      // ritratto
      c.beginPath();
      c.arc(107, 108, 84, 0, PI * 2);
      c.fillStyle = "#0d0a18";
      c.fill();
      c.save();
      c.beginPath();
      c.arc(107, 108, 75, 0, PI * 2);
      c.fillStyle = i ? "#5a2a26" : "#174a52";
      c.fill();
      c.clip();
      const viso = N.immagini[g.id].parti[1];
      c.drawImage(N.fissa(N.doppione(s, i) && !viso.vuota ? N.specchio(g.id + (g.id[0] === "n" ? "viso" : "1"), viso) : viso), 28, 30, 166, 156);
      if (g.colpito > 5) {
        c.fillStyle = "rgba(255,60,40,.4)";
        c.fillRect(20, 20, 180, 180);
      }
      c.restore();
      c.beginPath();
      c.arc(107, 108, 79, 0, PI * 2);
      c.lineWidth = 8;
      c.strokeStyle = col;
      c.stroke();
      // round vinti
      for (let j = 0; j < 2; j++) {
        c.save();
        c.translate(822 - j * 44, 152);
        c.rotate(PI / 4);
        c.fillStyle = "#0d0a18";
        c.fillRect(-15, -15, 30, 30);
        c.fillStyle = s.punti[i] > j ? "#ffd437" : "#3a3550";
        c.fillRect(-10, -10, 20, 20);
        if (s.punti[i] > j) {
          c.fillStyle = "#fff6c4";
          c.fillRect(-10, -10, 20, 7);
        }
        c.restore();
      }
      // speciale: sette tacche, una per colpo a segno
      const tacche = Math.round((g.super * 7) / 100),
        pieno = g.super === 100;
      forma(c, 52, 984, 520, 38, 6);
      c.fillStyle = "#0d0a18";
      c.fill();
      if (pieno) {
        c.lineWidth = 4;
        c.strokeStyle = "rgba(255,240,140," + (0.45 + 0.55 * batte) + ")";
        c.stroke();
      }
      for (let j = 0; j < 7; j++) {
        forma(c, 60 + j * 72.6, 991, 67, 24, 4);
        c.fillStyle = j < tacche ? (pieno ? (((tick >> 2) + j) % 7 === 0 ? "#ffffff" : "#ffdc4a") : col) : "#2c2940";
        c.fill();
        if (j < tacche) {
          c.fillStyle = "rgba(255,255,255,.35)";
          c.fillRect(62 + j * 72.6, 992, 62, 7);
        }
      }
      c.restore();
      const verso = i ? "right" : "left";
      testo(c, d.nome.toUpperCase(), i ? 1730 : 190, 48, 40, "#fff8df", verso, 600);
      testo(c, g.nome.toUpperCase(), i ? 1722 : 198, 152, 27, col, verso, 470);
      if (!s.giocatori.some((q) => q.azione === 4 && q.t < 34)) testo(c, pieno ? "SPECIALE PRONTO!" : "SPECIALE", i ? 1866 : 54, 958, pieno ? 30 : 24, pieno ? (batte > 0.5 ? "#fff" : "#ffe05a") : "#d9cfe6", verso, 500);
    }
  }
  // le barre costano decine di forme e scritte: si tengono pronte e si rifanno solo quando cambia qualcosa
  const FASCE = [[0, 186, 0], [930, 1040, 186]],
    pronti = [null, null];
  function barre(c, s, i) {
    const g = s.giocatori[i],
      m = M.g[i],
      T = c.getTransform ? c.getTransform() : null,
      z = R.scena ? R.scena.z : T ? T.a : 1,
      ox = R.scena ? R.scena.ox : T ? T.e : 0,
      oy = R.scena ? R.scena.oy : T ? T.f : 0,
      vivo = g.super === 100 || (g.vita > 0 && g.vita <= ROSSO),
      tick = vivo ? s.tick & ~3 : 0,
      chiave = [g.id, !!(N.immagini[g.id] && N.immagini[g.id].parti[1] && N.immagini[g.id].parti[1].vuota), N.doppione(s, i), g.nome, g.vita, Math.round(m.vita), g.super, s.punti[i], g.colpito > 5, tick, z, s.giocatori.some((q) => q.azione === 4 && q.t < 34)].join("|"),
      w = Math.ceil(960 * z),
      h = Math.ceil(296 * z);
    let p = pronti[i];
    if (!p) {
      p = pronti[i] = { cv: document.createElement("canvas"), k: "" };
      p.c = p.cv.getContext("2d");
    }
    if (p.k !== chiave) {
      if (p.cv.width !== w || p.cv.height !== h) {
        p.cv.width = w;
        p.cv.height = h;
      }
      p.k = chiave;
      p.c.setTransform(1, 0, 0, 1, 0, 0);
      p.c.clearRect(0, 0, w, h);
      FASCE.forEach(([y0, y1, a]) => {
        p.c.save();
        p.c.setTransform(z, 0, 0, z, -960 * z * i, (a - y0) * z);
        p.c.beginPath();
        p.c.rect(960 * i, y0, 960, y1 - y0);
        p.c.clip();
        lato(p.c, s, i, tick);
        p.c.restore();
      });
    }
    const scuoti = g.colpito > 5 && s.fase === "lotta" ? (s.tick % 2 ? 5 : -5) * z : 0;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    FASCE.forEach(([y0, y1, a]) => {
      const sy = Math.round(a * z),
        sh = Math.floor((y1 - y0) * z),
        // in basso c'e' solo la barra dello speciale, dalla parte del bordo: il resto della fascia e' vuoto
        l = a ? Math.ceil(640 * z) : w,
        sx = a && i ? w - l : 0;
      c.drawImage(p.cv, sx, sy, l, sh, Math.round(ox + 960 * z * i + scuoti) + sx, Math.round(oy + y0 * z), l, sh);
    });
    c.restore();
  }
  function hud(c, s) {
    if (s.replay) return;                               // nella pellicola del replay niente barre
    if (s.dio && N.dio.cinema(c, s)) return;
    s.giocatori.forEach((g, i) => {
      const m = M.g[i],
        d = N.dati[g.id],
        lato = i ? "right" : "left";
      if (s.dio && i) return N.dio.barra(c, s);
      barre(c, s, i);
      // speciale chiesta a barra vuota: la barra trema e dice quanto manca (solo per chi ha premuto)
      const vuota = N.vuota && N.vuota.g === i ? performance.now() - N.vuota.t : 1e9;
      if (vuota < 1100 && g.super < 100 && s.fase === "lotta") {
        const manca = 7 - Math.round((g.super * 7) / 100), a = clamp((1100 - vuota) / 300);
        c.save();
        c.globalAlpha = 0.75 * a * (0.6 + 0.4 * Math.sin(vuota * 0.03));
        c.fillStyle = "#ff3b2a";
        c.fillRect((i ? 1920 - 574 : 52) + (vuota < 260 ? 9 * Math.sin(vuota * 0.09) : 0), 984, 522, 38);
        c.restore();
        testo(c, manca > 1 ? "ANCORA " + manca + " COLPI" : "ANCORA UN COLPO", i ? 1590 : 330, 1005, 32, "#fff", "center", 480, a);
      }
      if (g.combo > 1) {
        const k = 1 + 0.8 * Math.pow(1 - clamp((s.tick - m.quando) / 8), 2);
        c.save();
        c.translate(i ? 1850 : 70, 262);
        c.scale(k, k);
        const largo = g.combo > 9 ? 158 : 90;
        testo(c, String(g.combo), i ? -178 : 0, 0, 96, "#ffdf57", lato);
        testo(c, "COLPI", i ? 0 : largo, 14, 42, "#fff6dc", lato);
        c.restore();
      }
      if (g.azione >= 2 && g.azione < 4 && s.fase === "lotta")
        testo(c, d.mosse[g.azione].nome.toUpperCase(), i ? 1864 : 56, 906, 38, "#fff5d0", lato, 720, clamp(g.t / 5));
    });
    // tempo
    const sec = Math.ceil(s.tempo / 60),
      stretto = s.modo !== "allenamento" && sec <= 10 && s.fase === "lotta";
    c.beginPath();
    c.moveTo(866, 0);
    c.lineTo(1054, 0);
    c.lineTo(1030, 146);
    c.lineTo(960, 172);
    c.lineTo(890, 146);
    c.closePath();
    c.fillStyle = "#0d0a18";
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = stretto ? "#ff5537" : "#f4e6c8";
    c.stroke();
    const k = stretto ? 1 + 0.16 * (1 - (((s.tempo % 60) + 60) % 60) / 60 < 0.5 ? 1 : 0) : 1;
    testo(c, s.modo === "allenamento" ? "∞" : String(sec), 958, 84, 88 * k, stretto ? "#ff7a5a" : "#fff8df");
  }
  function scritte(c, s) {
    const eta = s.tick - M.inizio,
      ult = s.round[s.round.length - 1];
    if (s.fase === "round") {
      const t = 85 - s.attesa;
      if (s.dio) annuncio(c, "BOSS FINALE", t, 50, 170, "#e8fff8", "#38d6c4");
      else annuncio(c, s.spareggio ? "SPAREGGIO!" : s.punti[0] === 1 && s.punti[1] === 1 ? "ROUND FINALE" : "ROUND " + (s.round.length + 1), t, 50, 176, s.spareggio ? "#ffd0c0" : "#ffe9b8", s.spareggio ? "#ff4a26" : "#ffb93c");
      if (s.spareggio) annuncio(c, "PARI FIN DESSO: CHI VINCE QUESTO, VINCE TUTO", t - 6, 44, 50, "#fff", "#ffb93c", 170);
      annuncio(c, "COMBATÉMO!", t - 52, 60, 190, "#ffd23c", "#ff6a2a");
    }
    if (s.fase === "lotta" && s.tempo > 99 * 60 - 18 && s.modo !== "allenamento") annuncio(c, "COMBATÉMO!", 33 + (99 * 60 - s.tempo), 51, 190, "#ffd23c", "#ff6a2a");
    // ultimi dieci secondi: numeri enormi dietro ai pugni e bordo rosso che pulsa
    if (s.fase === "lotta" && s.modo !== "allenamento" && s.tempo <= 600 && s.tempo > 0) {
      const sec = Math.ceil(s.tempo / 60), u = 1 - (s.tempo - (sec - 1) * 60) / 60, k = 1 + 0.9 * Math.pow(1 - clamp(u * 4), 3), rosso = clamp((11 - sec) / 8);
      c.save();
      const g = c.createRadialGradient(960, 540, 560, 960, 540, 1130);
      g.addColorStop(0, "rgba(255,30,10,0)");
      g.addColorStop(1, "rgba(255,30,10,.7)");
      c.globalAlpha = (0.16 + 0.5 * rosso) * (1 - 0.7 * u);
      c.fillStyle = g;
      c.fillRect(0, 0, 1920, 1080);
      c.restore();
      testo(c, String(sec), 960, 330, (210 + 90 * rosso) * k, sec > 5 ? "#fff3cf" : sec > 3 ? "#ffb93c" : "#ff4a2e", "center", 900, (sec > 3 ? 0.72 : 0.92) * clamp((1 - u) * 2.4));
    }
    // colpo di grazia: l'avversario barcolla, tre secondi per finirlo con la super
    if (s.fase === "chiudi") {
      const t = 170 - s.attesa, sec = Math.ceil(s.attesa / 60), u = 1 - (s.attesa - (sec - 1) * 60) / 60, e = uscita(t / 9), q = 0.5 + 0.5 * Math.sin(t * 0.32);
      c.save();
      c.globalAlpha = 0.5 * clamp(t / 12);
      const g = c.createRadialGradient(960, 560, 260, 960, 560, 1150);
      g.addColorStop(0, "rgba(60,0,10,0)");
      g.addColorStop(1, "rgba(60,0,10,1)");
      c.fillStyle = g;
      c.fillRect(0, 0, 1920, 1080);
      c.restore();
      const mossa = t < 40 ? (40 - t) * 0.22 * Math.sin(t * 2.3) : 0;
      testo(c, "DAGHE EL COLPO DE GRASSIA!", 960 + mossa, 296, 118 + 90 * (1 - e), q > 0.5 ? "#ffef9a" : "#ff5a34", "center", 1640, clamp(t / 6));
      testo(c, "PREMI SPECIALE", 960, 394, 48, "#fff", "center", 900, clamp((t - 14) / 8) * (0.6 + 0.4 * q));
      testo(c, String(sec), 960, 520, 130 * (1 + 0.6 * Math.pow(1 - clamp(u * 4), 3)), "#ffd23c", "center", 400, 0.9 * clamp((1 - u) * 2.5));
    }
    if (s.fase === "esito" && ult && !s.replay) {
      const ko = ult.ko;
      if (eta < 5 && ko) {
        c.save();
        c.globalAlpha = 0.75 * (1 - eta / 5);
        c.fillStyle = "#fff";
        c.fillRect(0, 0, 1920, 1080);
        c.restore();
      }
      annuncio(c, ko ? "K.O.!" : "TEMPO!", eta, 46, 230, "#ffe05a", "#ff4a26");
      const perfetto = ult.vincitore && s.giocatori[ult.vincitore - 1].vita === 1000;
      if (!ult.vincitore) annuncio(c, s.round.length >= 3 && s.punti[0] === s.punti[1] && !s.spareggio ? "PARI! SI VA ALLO SPAREGGIO" : "PARI!", eta - 48, 66, 92, "#eafff9", "#38d6c4", 236);
      if (perfetto) annuncio(c, "PERFETTO!", eta - 48, 60, 96, "#eafff9", "#38d6c4", 236);
      else if (ult.vincitore && eta > 50) testo(c, nomeVero(s.giocatori[ult.vincitore - 1].id).toUpperCase() + " VINCE IL ROUND", 960, 262, 62, "#ffe9a8", "center", 1500, clamp((eta - 50) / 8));
      // a tempo scaduto si dice perche': vince chi ha piu' energia
      if (!ko && ult.vincitore && eta > 50) {
        const v = ult.vite[ult.vincitore - 1], q = ult.vite[2 - ult.vincitore], fini = Math.ceil(v / 10) === Math.ceil(q / 10),
          pc = (x) => (fini ? (x / 10).toFixed(1).replace(".", ",") : String(Math.ceil(x / 10))) + "%";
        testo(c, "TEMPO SCADUTO: " + pc(v) + " DI ENERGIA CONTRO " + pc(q), 960, 318, 40, "#ffffff", "center", 1500, clamp((eta - 56) / 8));
      }
    }
    if (s.fase === "fine") {
      // la partita e' finita e la logica e' ferma: il ballo va a tempo di orologio, non di fotogrammi
      if (!M.finale) M.finale = performance.now();
      const eta = 1 + Math.floor((performance.now() - M.finale) * 0.06),
        v = s.risultato.vincitore,
        g = s.giocatori[(v || 1) - 1],
        u = uscita(eta / 14);
      c.save();
      c.globalAlpha = (v ? 0.86 : 0.7) * clamp(u * 1.3);
      c.fillStyle = "#0a0620";
      c.fillRect(0, 0, 1920, 1080);
      c.restore();
      if (v && N.spettacolo) {
        const px = 520, grosso = N.dio && N.dio.largo ? N.dio.largo(s, g) : 0;     // chi e' largo balla un po' piu' a sinistra e un po' piu' piccolo: il cartello non deve coprirgli la faccia
        c.save();
        c.translate(0, 40);
        N.spettacolo.palco(c, g.id, px, eta, -1, u);
        N.spettacolo.balla(c, s, v - 1, px - (N.nuovi && N.nuovi.DI[g.id] ? Math.min(170, 90 + grosso * 1.6) : Math.min(120, grosso * 2)), eta, N.spettacolo.scala(g.id) * (N.nuovi && N.nuovi.DI[g.id] ? 0.94 - Math.min(0.12, grosso * 0.0024) : 1 - Math.min(0.16, grosso * 0.0028)));
        N.spettacolo.palco(c, g.id, px, eta, 1, u);
        c.restore();
      }
      const lato = (1 - u) * 1100;
      c.save();
      c.translate(lato, 0);
      if (v) {
        c.beginPath();
        c.moveTo(1010, 250);
        c.lineTo(1960, 220);
        c.lineTo(1960, 742);
        c.lineTo(960, 772);
        c.closePath();
        c.fillStyle = "rgba(14,9,30,.88)";
        c.fill();
        c.lineWidth = 9;
        c.strokeStyle = N.dati[g.id].col || "#ffbf39";
        c.stroke();
        testo(c, "VINCE", 1062, 318, 58, "#ffffff", "left", 700);
        testo(c, nomeVero(g.id).toUpperCase(), 1050, 420, 104, "#ffd34a", "left", 820);
        testo(c, g.nome.toUpperCase() + "   " + s.punti.join(" – "), 1040, 526, 50, v === 2 ? "#ff9a78" : "#6ff0e6", "left", 820);
        // la battuta di chi vince: grande, su due righe se serve, spezzata dove le righe vengono pari
        const detto = "“" + N.dati[g.id].frasi[s.seme % 2] + "”",
          parole = detto.split(" ");
        // una riga fino a 25 lettere, due fino a 62, poi tre piu' piccole; ogni riga lunga quanto le altre
        const quante = detto.length > 62 ? 3 : detto.length > 25 ? 2 : 1,
          dividi = (da, n) => {
            if (n === 1) return [parole.slice(da).join(" ")];
            let meglio = null, corta = 999;
            for (let q = da + 1; q <= parole.length - n + 1; q++) {
              const prova = [parole.slice(da, q).join(" ")].concat(dividi(q, n - 1)),
                lunga = Math.max.apply(null, prova.map((r) => r.length));
              if (lunga < corta) {
                corta = lunga;
                meglio = prova;
              }
            }
            return meglio;
          },
          righe = dividi(0, quante),
          corpo = quante === 3 ? 42 : 52,
          passo = quante === 3 ? 43 : 56;
        righe.forEach((riga, j) => testo(c, riga, 1034 - 5 * j, [618, 592, 581][quante - 1] + passo * j, corpo, "#fff4d8", "left", 850, clamp((eta - 16 - 5 * j) / 8)));
        const perso = s.giocatori[2 - v];
        c.beginPath();
        c.arc(1110, 700, 0, 0, 7);
        const con = M.steso[2 - v],
          ko = s.round.length && s.round[s.round.length - 1].ko;
        testo(c, nomeVero(perso.id) + (ko && con ? ": K.O. con " + con : " battuto"), 1018, quante === 3 ? 724 : 712, 32, N.dati[g.id].col || "#ffbf39", "left", 860, clamp((eta - 30) / 8));
      } else {
        testo(c, "PAREGGIO", 960, 408, 130, "#ffd34a", "center", 1400);
        testo(c, "Nessun vincitore   " + s.punti.join(" – "), 960, 530, 52, "#ffffff", "center", 1180);
      }
      c.restore();
    }
    // promemoria dei comandi, solo all'inizio del primo round (li passa chi ospita il gioco)
    if (N.comandi && !s.replay && !s.round.length && (s.fase === "round" || (s.fase === "lotta" && s.tempo > (s.dio ? 196 : 95) * 60))) {
      const a = s.fase === "round" ? clamp((85 - s.attesa) / 20) : clamp((s.tempo - (s.dio ? 196 : 95) * 60) / 40);
      c.save();
      c.globalAlpha = a * 0.92;
      let w = 0;
      c.font = "900 25px NFC,Arial,sans-serif";
      const voci = N.comandi.map(([t, v]) => [t, v, c.measureText(t).width + 26, c.measureText(v).width]);
      voci.forEach((q) => (w += q[2] + q[3] + 40));
      let x = 960 - w / 2 + 15;
      c.fillStyle = "rgba(13,10,24,.78)";
      c.fillRect(x - 24, 1030, w + 18, 46);
      c.textBaseline = "middle";
      voci.forEach((q) => {
        c.fillStyle = "#f4e6c8";
        c.fillRect(x, 1037, q[2], 32);
        c.fillStyle = "#1a1428";
        c.textAlign = "center";
        c.fillText(q[0], x + q[2] / 2, 1054);
        c.fillStyle = "#fff";
        c.textAlign = "left";
        c.fillText(q[1], x + q[2] + 10, 1054);
        x += q[2] + q[3] + 40;
      });
      c.restore();
    }
  }

  // ------------------------------------------------------------------ il fotogramma
  R.disegna = function (canvas, s) {
    const c = canvas.getContext("2d"),
      z = Math.min(canvas.width / 1920, canvas.height / 1080),
      ox = (canvas.width - 1920 * z) / 2,
      oy = (canvas.height - 1080 * z) / 2;
    aggiorna(s);
    c.save();
    if (R.misura) R.misura("inizio", c);

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#000";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.setTransform(z, 0, 0, z, ox, oy);
    c.beginPath();
    c.rect(0, 0, 1920, 1080);
    c.clip();
    c.save();
    const v = R.vista(),
      sx = s.scossa ? Math.sin(s.tick * 2.3) * s.scossa * 0.9 : 0,
      // la botta a terra di un lancio fa sobbalzare tutto in verticale, poi si smorza
      sobbalzo = M.botta && s.tick - M.botta.nato < 22 ? 15 * M.botta.forza * Math.exp(-(s.tick - M.botta.nato) * 0.17) * Math.cos((s.tick - M.botta.nato) * 1.5) : 0,
      sy = sobbalzo + (s.scossa ? Math.cos(s.tick * 3.7) * s.scossa * 0.6 : 0),
      tx = 960 - v.x * v.z + sx,
      ty = 540 - v.y * v.z + sy;
    c.translate(tx, ty);
    c.scale(v.z, v.z);
    // quello che serve all'ultimo passaggio sulla scheda video, in coordinate dello schermo 1920x1080
    const chi = s.fase === "lotta" && s.giocatori.find((g) => g.azione === 4 && g.t < 40);
    R.scena = {
      z, ox, oy, sx: chi ? tx + v.z * chi.x : 960, sy: ty + v.z * 640, scossa: s.scossa ? Math.min(3.2, s.scossa * 0.24) : 0,
      sup: chi ? clamp(chi.t / 5) * clamp((40 - chi.t) / 8) * M.eventi.reduce((a, q) => (q.nato >= s.tick - chi.t - 45 ? Math.min(a, clamp(1 - (s.tick - q.nato) / 4)) : a), 1) : 0,
      onde: M.onde.map((q) => ({ x: tx + v.z * q.x, y: ty + v.z * q.y, eta: Math.max(0, s.tick - q.nato), forza: q.forza, col: q.col }))
    };
    // a scena finale aperta l'arena e' tutta coperta: non la si disegna piu'
    if (s.fase === "fine" && s.risultato && s.risultato.vincitore && N.spettacolo && M.finale && performance.now() - M.finale > 320) {
      R.scena.sup = 0;
      R.scena.onde = [];
      c.restore();
      if (R.dettaglio > 0 && !(N.schermo && N.schermo.attivo)) vignetta(c, z, ox, oy);
      scritte(c, s);
      c.restore();
      return;
    }
    N.fondale(c, s, N.immagini);
    if (R.misura) R.misura("fondale", c);

    const cine = s.fase === "lotta" && s.giocatori.find((g) => g.azione === 4 && g.t < 34);
    if (cine) {
      const col = N.dati[cine.id].col || "#ffbf39",
        a = Math.min(1, (34 - cine.t) / 10) * clamp(cine.t / 3);
      c.save();
      c.globalAlpha = a;
      c.fillStyle = "#0d0622b8";
      c.fillRect(-40, -40, 2000, 1160);
      c.translate(cine.x, 675 - cine.y);
      c.globalCompositeOperation = "lighter";
      macchia(c, "255,190,90", 0, 0, 1100, 900, 0.4 * a);
      c.globalAlpha = a * 0.6;
      c.fillStyle = col;
      for (let i = 0; i < 26; i++) {
        c.save();
        c.rotate(i * 2.4 + caso(i + (s.tick >> 1)) * 0.2);
        const r = 250 + 260 * caso(i * 3 + (s.tick >> 1));
        c.beginPath();
        c.moveTo(r, 0);
        c.lineTo(1900, -11);
        c.lineTo(1900, 13);
        c.fill();
        c.restore();
      }
      c.restore();
    }
    const sp = N.spettacolo,
      ult = s.round[s.round.length - 1],
      festa = s.fase === "esito" && ult && ult.vincitore && s.attesa < 88 ? clamp((88 - s.attesa) / 14) : 0;
    if (sp && festa) {
      c.save();
      c.globalAlpha = 0.55 * festa;
      c.fillStyle = "#0a0620";
      c.fillRect(-40, -40, 2000, 1160);
      c.restore();
      sp.palco(c, s.giocatori[ult.vincitore - 1].id, s.giocatori[ult.vincitore - 1].x, s.tick - M.inizio, -1, festa);
    }
    const strato = (k) => {
      if (!sp) return;
      if (s.fase === "lotta") s.giocatori.forEach((g, n) => sp.carica(c, g, g.x + M.g[n].off, s.tick, k));
      M.eventi.forEach((q) => sp.impatto(c, Object.assign({}, q, { x: s.giocatori[q.vittima].x + M.g[q.vittima].off, h: N.dati[s.giocatori[q.vittima].id].h }), s.tick, k));
    };
    strato(-1);
    attori(c, s, [z * v.z, ox + z * tx, oy + z * ty]);
    if (N.davanti) { c.save(); c.globalAlpha = 1; N.davanti(c, s); c.restore(); }
    if (R.misura) R.misura("luce", c);

    strato(1);
    if (sp && festa) sp.palco(c, s.giocatori[ult.vincitore - 1].id, s.giocatori[ult.vincitore - 1].x, s.tick - M.inizio, 1, festa);
    N.intreccio(c, s);
    if (N.regiaTiri) N.regiaTiri(c, s);
    impatti(c, s);
    sassi(c, s.tick);
    c.restore();
    if (R.misura) R.misura("impatti", c);

    if (N.schermo && N.schermo.attivo) senzaVignetta();
    else if (R.dettaglio > 0) vignetta(c, z, ox, oy);

    if (R.misura) R.misura("vignetta", c);
    if (cine) {
      // bande da cinema e nome della mossa
      const a = Math.min(1, (34 - cine.t) / 8) * clamp(cine.t / 5),
        d = N.dati[cine.id],
        dir = s.giocatori[0] === cine ? -1 : 1;
      c.save();
      c.fillStyle = "#07040f";
      c.fillRect(0, 1080 - 118 * a, 1920, 118);
      c.globalAlpha = a;
      c.fillStyle = d.col || "#ffbf39";
      c.fillRect(0, 1080 - 124 * a, 1920, 6);
      c.restore();
      testo(c, d.mosse[4].nome.toUpperCase(), 960 + dir * 800 * (1 - uscita(cine.t / 9)), 1022, 62, "#fff1c6", "center", 720, a);
    }
    if (sp) M.eventi.forEach((q) => sp.scritta(c, Object.assign({}, q, { x: s.giocatori[q.vittima].x + M.g[q.vittima].off }), s.tick, v));
    hud(c, s);
    if (R.misura) R.misura("barre", c);

    if (s.lancio) {
      const l = s.lancio, Y = N.comandi ? 232 : 336;                 // sul telefono li' c'e' il tasto della pausa
      const libero = l.t <= 9, io = s.cpu === 2 ? l.i === 1 : s.cpu === 1 ? l.i === 0 : true;       // contro la CPU l'invito compare solo a chi e' stato preso
      if (libero && io) {
        const k = clamp(1 - (l.t + (l.t >= 9 ? 25 - (l.tregua || 0) : 0)) / 34), batte = 1 + 0.07 * Math.sin(s.tick * 0.55);
        testo(c, N.comandi ? "LIBERATI!  BATTI  " + (N.comandi.presa || "PRESA") : "LIBERATI!  BATTI  PRESA", 960, Y, 62 * batte, "#7af5ff", "center", 900, 1);
        c.fillStyle = "rgba(13,8,26,.8)"; c.fillRect(730, Y + 44, 460, 22);
        c.fillStyle = k > 0.35 ? "#7af5ff" : "#ff6a4a"; c.fillRect(734, Y + 48, 452 * k, 14);
      } else if (!libero) testo(c, l.dir === l.verso ? "LANCIO!" : "ROVESCIATA!", 960, Y, 52, "#ffdc77", "center", 900, clamp((23 - l.t) / 5));
    }
    if (N.pubblico && !s.dio) N.pubblico.voci(c, s);
    if (s.dio) N.dio.sopra(c, s);
    scritte(c, s);
    c.restore();
  };
})(window.NFC);
