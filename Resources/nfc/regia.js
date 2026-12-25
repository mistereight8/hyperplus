/* Regia: telecamera, luci, ombre, impatti, scie, barre e scritte.
   Solo disegno: legge lo stato della partita e non lo tocca mai, quindi non pesa sulla sincronia fra i Mac.
   La memoria visiva (M) serve solo ad ammorbidire i movimenti e avanza coi tick, non col tempo reale. */
(function (N) {
  "use strict";
  const PI = Math.PI;
  const clamp = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x));
  const dolce = (x) => x * x * (3 - 2 * x);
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
  const lucidi = ["00-palestra", "c2", "c13", "c15", "c19", "c24", "c25", "c29", "c30", "c37", "c40", "c43", "c46", "03-tempesta", "c6", "c10", "c23", "c32", "tv1", "tv3"];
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
  function vignetta(c, z, ox, oy) {
    const w = Math.max(1, Math.round(1920 * z)),
      h = Math.max(1, Math.round(1080 * z));
    if (!bordo || bordo.width !== w || bordo.height !== h) {
      bordo = document.createElement("canvas");
      bordo.width = w;
      bordo.height = h;
      const b = bordo.getContext("2d");
      b.scale(w / 480, h / 270);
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
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(N.fissa(bordo), Math.round(ox), Math.round(oy));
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
    }
    M.round = s.round.length;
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
            M.eventi.push({ id: att.id, k: sp.k, vittima: i, x: g.x, dir: att.x <= g.x ? 1 : -1, nato: s.tick, seme: (s.tick * 7) % 997 });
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
      if (g.vita < m.prima) M.steso[i] = s.lancio ? "Lancio" : N.dati[lui.id].mosse[lui.azione >= 0 ? lui.azione : M.g[1 - i].ultima || 2].nome;
      m.prima = g.vita;
      // barra della vita: la parte persa resta rossa un attimo, poi scende
      if (g.vita >= m.vita) m.vita = g.vita;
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
      z = 1.2;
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
      M.effetti[k2] = { off: e.tipo === "polvere" ? 0 : M.g[c1].off, forza, visto: s.tick };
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
  function attore(c, s, n) {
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
    const rialzo = s.fase === "lotta" && g0.rialzo;
    if (!lancio && !g0.tenta && !rialzo) return N.figura(c, s, g, n);
    const preso = lancio && n !== lancio.i;
    const u = lancio ? Math.max(0, lancio.t - 10) / 24 : 0;
    const piega = rialzo ? dolce(Math.min(1, rialzo / 17)) : 0;
    const rotazione = preso
      ? -lancio.verso * 1.5 * PI * dolce(u)
      : rialzo
        ? (-g.latoCaduta * PI * piega) / 2
        : g.verso * (g.tenta ? 0.045 * (6 - g.tenta) : 0.16 - Math.sin(PI * u) * 0.46);
    if (preso) g.verso = -lancio.verso;
    if (rialzo && rialzo > 3) g.verso = g.latoCaduta;
    if (preso || rialzo) {
      g.piega = Math.round(preso ? 5 * Math.sin(PI * u) : 4 * piega);
      g.colpito = 0;
    }
    c.save();
    const centro = preso || rialzo ? 210 : 20,
      y = N.terra - g.y - centro,
      discesa = preso ? dolce(Math.max(0, (u - 0.8) * 5)) : piega;
    c.translate(x, y + discesa * 28);
    c.rotate(rotazione);
    if (rialzo && g.latoCaduta !== g0.verso && rialzo <= 6) c.scale(0.55 + (0.45 * Math.abs(rialzo - 3)) / 3, 1);
    if (lancio && !preso && lancio.dir !== lancio.verso) c.scale(0.62 + 0.38 * Math.min(1, Math.abs(lancio.t - 22) / 4), 1);
    c.translate(-x, -y);
    N.figura(c, s, g, n);
    c.restore();
  }
  // Prima dell'incontro si disegnano in piccolo le pose dei due lottatori: ritagli e luci sono pronti al primo colpo.
  N.prepara = function (s) {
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
  function attori(c, s, matrice) {
    const lancio = s.lancio,
      l = luci[s.scena];
    const fronte = lancio ? (lancio.t < 20 ? lancio.i : 1 - lancio.i) : s.giocatori[1].tenta ? 1 : s.giocatori[0].tenta ? 0 : s.giocatori[0].azione >= 0 || s.giocatori[0].y ? 0 : 1;
    const balla = s.fase === "esito" && s.attesa < 78 && s.round.length ? s.round[s.round.length - 1].vincitore - 1 : -1;
    s.giocatori.forEach((g, n) => n !== balla && ombra(c, g.x + M.g[n].off, g.y));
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
        const q = g.azione >= 0 || g.colpito || g.stordito || g.verso !== 1 && g.verso !== -1 ? 860 : 470;
        return [g.x + M.g[n].off - q, g.x + M.g[n].off + q, N.terra - g.y - 850];
      });
      bx = Math.min(lati[0][0], lati[1][0]);
      bw = Math.max(lati[0][1], lati[1][1]) - bx;
      by = Math.min(lati[0][2], lati[1][2]);
      bh = N.terra + 110 - by;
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
    const buio = clamp(0.62 - l[2]),
      g1 = t.createLinearGradient(0, 380, 0, 930);
    g1.addColorStop(0, "#" + l[0] + esa(0.1 + buio * 0.35));
    g1.addColorStop(0.55, "#" + l[0] + esa(0.05 + buio * 0.3));
    g1.addColorStop(0.86, "#" + l[1] + esa(0.16 + buio * 0.35));
    g1.addColorStop(1, "#1c1020" + esa(0.3));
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
  // un lato delle barre (nome, vita, ritratto, round, speciale)
  function lato(c, s, i, tick) {
    const g = s.giocatori[i];
    {
      const m = M.g[i],
        d = N.dati[g.id],
        col = i ? "#ff7850" : "#4fe6dc",
        bassa = g.vita > 0 && g.vita <= 280,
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
      c.fillStyle = "#e8322c";
      c.fillRect(x0 - w(m.vita), 82, w(m.vita), 36);
      c.fillStyle = bassa ? sfuma(c, 82, 36, "#ffb08a", "#ff5a30", "#b92516") : sfuma(c, 82, 36, "#fff6b8", "#ffd23c", "#e08a12");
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
      c.drawImage(N.fissa(i && s.giocatori[0].id === g.id ? N.specchio(g.id + (g.id[0] === "n" ? "viso" : "1"), viso) : viso), 28, 30, 166, 156);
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
      vivo = g.super === 100 || (g.vita > 0 && g.vita <= 280),
      tick = vivo ? s.tick & ~3 : 0,
      chiave = [g.id, s.giocatori[1 - i].id === g.id, g.nome, g.vita, Math.round(m.vita), g.super, s.punti[i], g.colpito > 5, tick, z, s.giocatori.some((q) => q.azione === 4 && q.t < 34)].join("|"),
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
        sh = Math.floor((y1 - y0) * z);
      c.drawImage(p.cv, 0, sy, w, sh, Math.round(ox + 960 * z * i + scuoti), Math.round(oy + y0 * z), w, sh);
    });
    c.restore();
  }
  function hud(c, s) {
    s.giocatori.forEach((g, i) => {
      const m = M.g[i],
        d = N.dati[g.id],
        lato = i ? "right" : "left";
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
      annuncio(c, s.spareggio ? "SPAREGGIO!" : s.punti[0] === 1 && s.punti[1] === 1 ? "ROUND FINALE" : "ROUND " + (s.round.length + 1), t, 50, 176, s.spareggio ? "#ffd0c0" : "#ffe9b8", s.spareggio ? "#ff4a26" : "#ffb93c");
      if (s.spareggio) annuncio(c, "PARI FIN DESSO: CHI VINCE QUESTO, VINCE TUTO", t - 6, 44, 50, "#fff", "#ffb93c", 170);
      annuncio(c, "COMBATTI!", t - 52, 60, 190, "#ffd23c", "#ff6a2a");
    }
    if (s.fase === "lotta" && s.tempo > 99 * 60 - 18 && s.modo !== "allenamento") annuncio(c, "COMBATTI!", 33 + (99 * 60 - s.tempo), 51, 190, "#ffd23c", "#ff6a2a");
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
    if (s.fase === "esito" && ult) {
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
      else if (ult.vincitore && eta > 50) testo(c, N.dati[s.giocatori[ult.vincitore - 1].id].nome.toUpperCase() + " VINCE IL ROUND", 960, 262, 62, "#ffe9a8", "center", 1500, clamp((eta - 50) / 8));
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
        const px = 520;
        c.save();
        c.translate(0, 40);
        N.spettacolo.palco(c, g.id, px, eta, -1, u);
        N.spettacolo.balla(c, s, v - 1, px, eta, N.spettacolo.scala(g.id));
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
        testo(c, N.dati[g.id].nome.toUpperCase(), 1050, 420, 104, "#ffd34a", "left", 820);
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
        testo(c, N.dati[perso.id].nome + (ko && con ? ": K.O. con " + con : " battuto"), 1018, quante === 3 ? 724 : 712, 32, N.dati[g.id].col || "#ffbf39", "left", 860, clamp((eta - 30) / 8));
      } else {
        testo(c, "PAREGGIO", 960, 408, 130, "#ffd34a", "center", 1400);
        testo(c, "Nessun vincitore   " + s.punti.join(" – "), 960, 530, 52, "#ffffff", "center", 1180);
      }
      c.restore();
    }
    // promemoria dei comandi, solo all'inizio del primo round (li passa chi ospita il gioco)
    if (N.comandi && !s.round.length && (s.fase === "round" || (s.fase === "lotta" && s.tempo > 95 * 60))) {
      const a = s.fase === "round" ? clamp((85 - s.attesa) / 20) : clamp((s.tempo - 95 * 60) / 40);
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
      sy = s.scossa ? Math.cos(s.tick * 3.7) * s.scossa * 0.6 : 0,
      tx = 960 - v.x * v.z + sx,
      ty = 540 - v.y * v.z + sy;
    c.translate(tx, ty);
    c.scale(v.z, v.z);
    // quello che serve all'ultimo passaggio sulla scheda video, in coordinate dello schermo 1920x1080
    const chi = s.fase === "lotta" && s.giocatori.find((g) => g.azione === 4 && g.t < 40);
    R.scena = {
      z, ox, oy, sx: chi ? tx + v.z * chi.x : 960, sy: ty + v.z * 640, scossa: s.scossa ? Math.min(3.2, s.scossa * 0.24) : 0,
      sup: chi ? clamp(chi.t / 5) * clamp((40 - chi.t) / 8) * M.eventi.reduce((a, q) => (q.nato >= s.tick - chi.t - 45 ? Math.min(a, clamp(1 - (s.tick - q.nato) / 4)) : a), 1) : 0,
      onde: M.onde.map((q) => ({ x: tx + v.z * q.x, y: ty + v.z * q.y, eta: s.tick - q.nato, forza: q.forza, col: q.col }))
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
      M.eventi.forEach((q) => sp.impatto(c, Object.assign({}, q, { x: s.giocatori[q.vittima].x + M.g[q.vittima].off }), s.tick, k));
    };
    strato(-1);
    attori(c, s, [z * v.z, ox + z * tx, oy + z * ty]);
    if (R.misura) R.misura("luce", c);

    strato(1);
    if (sp && festa) sp.palco(c, s.giocatori[ult.vincitore - 1].id, s.giocatori[ult.vincitore - 1].x, s.tick - M.inizio, 1, festa);
    N.intreccio(c, s);
    if (N.regiaTiri) N.regiaTiri(c, s);
    impatti(c, s);
    c.restore();
    if (R.misura) R.misura("impatti", c);

    if (R.dettaglio > 0 && !(N.schermo && N.schermo.attivo)) vignetta(c, z, ox, oy);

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
      const l = s.lancio;
      testo(c, l.t <= 10 ? "LIBERATI!  PUGNO + CALCIO" : l.dir === l.verso ? "LANCIO!" : "ROVESCIATA!", 960, 232, 52, l.t <= 10 ? "#7af5ff" : "#ffdc77", "center", 900);
    }
    if (N.pubblico) N.pubblico.voci(c, s);
    scritte(c, s);
    c.restore();
  };
})(window.NFC);
