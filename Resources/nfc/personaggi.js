/* Caricamento e regia dei personaggi. Le misure interne sono pixel delle
   illustrazioni (circa 1.350 px in piedi). Niente collisioni in questo file. */
(function (N) {
  "use strict";
  const risorse = (N.immagini = {}),
    promesse = [];
  function carica(dest, k, src) {
    const img = new Image();
    promesse.push(
      new Promise(function (ok, ko) {
        img.onload = ok;
        img.onerror = () => ko(new Error("Immagine mancante: " + src));
      })
    );
    dest[k] = img;
    img.src = src;
  }
  carica(risorse, "fiume", "scene/01-restera/sfondo.jpg");
  Object.keys(N.dati).forEach(function (id) {
    const dir = "personaggi/" + id + "/",
      d = N.dati[id];
    const set = (risorse[id] = { parti: [], extra: {}, snodi: [] });
    carica(set, "posa", dir + "posa.png");
    Object.keys(d.articolazioni)
      .sort()
      .forEach(function (k, i) {
        set.snodi[i + 1] = d.articolazioni[k];
        carica(set.parti, i + 1, dir + "parti/" + k + ".png");
      });
    d.mosse.forEach(function (m, i) {
      if (m.extra) carica(set.extra, i, dir + m.extra);
    });
  });
  N.pronto = Promise.all(promesse);

  const PI = Math.PI,
    sin = Math.sin,
    cos = Math.cos;
  const somma = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const meno = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const lung = (v) => Math.sqrt(v[0] * v[0] + v[1] * v[1]);
  const ang = (v) => Math.atan2(v[1], v[0]);
  const ruota = (v, a) => [v[0] * cos(a) - v[1] * sin(a), v[0] * sin(a) + v[1] * cos(a)];
  const sat = (x) => Math.min(1, Math.max(0, x));
  const interp = (v, w, k) => v + (w - v) * k;
  const mescola = (p, q, k) => [interp(p[0], q[0], k), interp(p[1], q[1], k)];
  function curva(t) {
    const x = sat(t);
    return x * x * (3 - 2 * x);
  }
  function impulso(t, a, b, c, d) {
    return curva((t - a) / (b - a)) * (1 - curva((t - c) / (d - c)));
  }

  // Cinematica inversa analitica a due segmenti. La radice resta al busto.
  // Se il bersaglio è lontano si distende l'arto fino alla presa richiesta.
  function giunto(p, q, l1, l2, lato) {
    const v = meno(q, p),
      d = Math.max(1, lung(v));
    const a = Math.max(0, Math.min(d, (d * d + l1 * l1 - l2 * l2) / (2 * d)));
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * lato;
    return somma(p, ruota([a, h], ang(v)));
  }
  N.figura = function (c, s, g, indice) {
    const set = risorse[g.id],
      img =
        indice === 1 && s.giocatori[0].id === g.id
          ? set.bis || (set.bis = set.parti.map((im, j) => N.specchio(g.id + j, im)))
          : set.parti,
      sn = set.snodi,
      b = g.id === "02-bepi";
    // Nel rallentatore il vincitore completa il recupero localmente.
    // Nessuna scrittura sullo stato condiviso e nessun nuovo impatto.
    if (s.fase === "esito" || s.fase === "fine") {
      const lento = Math.floor((121 - s.attesa) / 4);
      const m = N.tempi[g.id][g.azione];
      g = Object.assign({}, g, {
        vx: 0,
        t: g.t + lento,
        colpito: Math.max(0, g.colpito - lento),
        azione: m && g.t + lento < m.fine ? g.azione : -1,
        y: Math.max(0, g.y - lento * lento)
      });
    }
    const k = g.azione,
      t = g.t,
      suolo = N.terra,
      inAria = g.y > 0;
    const fase = (g.passi * PI) / 120,
      cammina = g.andatura > 0 && !inAria;
    const fiato = sin(s.tick * 0.087 + indice * 2);
    const ko = !g.vita && (s.fase === "esito" || s.fase === "fine");
    const caduta = ko ? curva((120 - s.attesa) / 81) : 0;
    const mossa = N.tempi[g.id][k],
      f0 = mossa && mossa.attive[0];
    const pugno = k === 0 ? impulso(t, 0, f0[0], f0[1] - 1, mossa.fine - 2) : 0;
    const calcio = k === 1 ? impulso(t, 2, f0[0], f0[1] - 1, mossa.fine - 2) : 0;
    const lancio = k === 2 && !b ? impulso(t, 3, 17, 22, 44) : 0;
    const trapano = k === 2 && b ? impulso(t, 1, 10, 31, 51) : 0;
    const carica = k === 3 && b ? impulso(t, 0, 13, 35, 57) : 0;
    const mulinello = k === 3 && !b ? impulso(t, 1, 10, 34, 51) : 0;
    const piena = k === 4 ? impulso(t, 0, 17, 32, 63) : 0;
    const colpo = g.colpito / 11,
      difesa = g.guardia / 6;
    const piega =
      (225 * g.piega) / 6 +
      58 * sin((PI * g.atterra) / 6) +
      difesa * 62 +
      carica * 115 +
      colpo * 55 +
      (cammina ? Math.abs(sin(fase)) * 29 : 0) +
      (inAria ? 50 : 0);
    const inclinazione =
      (inAria ? 0.16 + 0.16 * calcio : 0.03 + (0.16 * g.piega) / 6) +
      carica * 0.36 +
      calcio * 0.14 +
      pugno * 0.24 +
      trapano * 0.11 +
      lancio * 0.2 -
      colpo * 0.29 +
      difesa * 0.07;
    const centro = [-28 * calcio + 45 * carica, -536 + piega + fiato * 10];
    const origine = b ? [332, 516] : [353, 578];
    const punto = (nome) => somma(centro, ruota(meno(sn[3][nome], origine), inclinazione));
    const asse = (n) => meno(sn[n].punta, sn[n].attacco);
    // Ogni immagine ruota intorno al suo punto di attacco in pixel.
    function parte(n, p, a, pivot) {
      const o = pivot || sn[n].attacco;
      c.save();
      c.translate(p[0], p[1]);
      c.rotate(a);
      c.drawImage(img[n], -o[0], -o[1]);
      c.restore();
    }
    function segmento(n, p, q) {
      const v = meno(q, p),
        f = asse(n),
        a = ang(f),
        o = sn[n].attacco;
      c.save();
      c.translate(p[0], p[1]);
      c.rotate(ang(v));
      c.scale(lung(v) / lung(f), 1);
      c.rotate(-a);
      c.drawImage(img[n], -o[0], -o[1]);
      c.restore();
    }
    c.save();
    // Piccola panoramica al K.O. per mantenere entrambi i corpi nel campo.
    const sconfitto = s.giocatori.find((p) => p.vita === 0);
    const pan = sconfitto
      ? Math.max(-255, Math.min(255, 960 - sconfitto.x)) * curva((120 - s.attesa) / 81)
      : 0;
    c.translate(g.x + pan, suolo);
    c.fillStyle = "rgba(15,9,16,.39)";
    c.beginPath();
    c.ellipse(0, 0, 192 - g.y * 0.19, 27, 0, 0, 2 * PI);
    if (!g.senzaOmbra) c.fill();
    c.translate(0, -g.y * (1 - caduta));
    c.scale(g.verso * 0.411, 0.411);
    if (ko) {
      c.translate(438 * caduta, -312 * caduta);
      c.rotate(-caduta * 1.51);
    }
    // Coda articolata, con sfasamento crescente verso la punta.
    let base = punto("coda");
    for (let i = 17; i <= 19; i++) {
      const a =
        [2.89, 2.26, 1.38][i - 17] +
        sin(s.tick * 0.069 - i * 0.53) * 0.18 +
        (inAria ? 0.43 : 0) +
        (g.basso ? 0.59 : 0);
      const fine = somma(base, ruota([lung(asse(i)), 0], a));
      // Il dorso della coda si incurva verso l'esterno. Invertiamo
      // il lato della curva nei primi due segmenti mantenendo i perni.
      if (i === 19) segmento(i, base, fine);
      else {
        const f = asse(i),
          o = sn[i].attacco;
        c.save();
        c.translate(base[0], base[1]);
        c.rotate(a);
        c.scale(1, -1);
        c.rotate(-ang(f));
        c.drawImage(img[i], -o[0], -o[1]);
        c.restore();
      }
      base = fine;
    }
    function gamba(vicina) {
      const j = vicina ? 0 : 1,
        anca = punto(vicina ? "anca_vicina" : "anca_lontana");
      const piede = 15 + j;
      // Oscillazione alternata con rullata in appoggio. La suola determina la quota.
      const f = fase + j * PI,
        lato = g.passoDir;
      const solleva = cammina ? (Math.pow(Math.max(0, sin(f)), 2) * 95 * g.andatura) / 6 : 0;
      const passo = cammina ? (-cos(f) * lato * 126 * g.andatura) / 6 : 0;
      let p = [(vicina ? -284 : 232) + passo, -img[piede].height + sn[piede].attacco[1] - solleva];
      let a = -solleva * 0.003;
      if (inAria) {
        p = [vicina ? -215 : 232, vicina ? -199 : -317];
        a = vicina ? 0.42 : -0.25;
      }
      if (vicina && calcio) {
        const car = impulso(t, 0, 5, 6, 12);
        p = mescola(p, [5, -359], car);
        p = mescola(
          p,
          [b ? 586 : 571, g.pose === 1 ? -117 : g.pose === 2 ? -115 : b ? -471 : -475],
          calcio
        );
        a = (g.pose === 1 ? -0.06 : g.pose === 2 ? 0.18 : -0.48) * calcio;
      }
      const ginocchio = giunto(anca, p, lung(asse(11 + j)), lung(asse(13 + j)), -1);
      parte(piede, p, a);
      segmento(13 + j, ginocchio, p);
      segmento(11 + j, anca, ginocchio);
    }
    gamba(false);
    gamba(true);

    // Impugnature solidali allo stesso attrezzo. Svincolo la mano davanti
    // solo nei fotogrammi del diretto e del lancio della rete.
    let a = b ? 0.18 : -0.57,
      presa = b ? [-174, -665] : [-99, -649];
    presa = somma(presa, [carica * 92 - colpo * 58, piega + fiato * 14]);
    a += fiato * 0.026 - 0.54 * difesa + 0.23 * colpo;
    presa[1] -= difesa * 183;
    if (k === 3 && !b) {
      // Due giri passano per la posizione orizzontale nelle finestre attive.
      const rotazione = 2 * PI * (sat((t - 6) / 14) + sat((t - 20) / 14));
      a += rotazione + PI * mulinello + 0.57 * mulinello;
      presa = mescola(presa, meno([100, -758], ruota([205, 0], a)), mulinello);
    }
    if (trapano) {
      a = interp(a, 0.49, trapano);
      presa[0] += trapano * (68 + sin((t * PI) / 4) * 34);
      presa[1] -= trapano * 39;
    }
    if (piena) {
      const car = impulso(t, 0, 12, 14, 23);
      a = interp(a, b ? -0.04 : 0.32, piena) - car * (b ? 0.53 : 1.04);
      presa[0] += piena * 88 - 55 * car;
      presa[1] -= car * 191;
    }
    const libero = Math.max(lancio, pugno);
    a += (b ? 0.23 : 0.5) * libero + 0.34 * calcio;
    presa[1] += libero * 65 - 127 * calcio;
    const presa2 = somma(presa, ruota(b ? [394, -160] : [462, 0], a));
    const mano = mescola(
      presa,
      [
        b ? 445 : 424,
        pugno ? (g.pose === 1 ? -312 : g.pose === 2 ? -410 : -659) : (b ? -805 : -907) + piega
      ],
      libero
    );
    // Nane: la mano davanti prende il remo da sotto. Il manico entra fra pollice e indice ed esce dal mignolo, il polso resta sotto al manico, in linea con la manica
    const giro2 = b ? 0.05 + difesa * 0.21 : a - 1.12 + 0.35 * difesa;
    const polso1 = somma(mano, [-53, -12]),
      polso2 = b ? somma(presa2, [-28, 31]) : meno(presa2, ruota([50, -60], giro2));
    function braccio(vicino) {
      const j = vicino ? 0 : 1,
        spalla = punto(vicino ? "spalla_vicina" : "spalla_lontana");
      const polso = vicino ? polso1 : polso2;
      const gomito = giunto(spalla, polso, lung(asse(4 + j)), lung(asse(6 + j)), vicino || !b ? 1 : -1);        // Nane: anche il gomito dietro sta in basso, come nel disegno
      segmento(4 + j, spalla, gomito);
      segmento(6 + j, gomito, polso);
    }
    braccio(false);
    parte(3, centro, inclinazione, origine);
    const urlo = (k >= 2 && t >= 7 && t < 37) || colpo > 0.3 || ko;
    const testa = inclinazione * 0.38 + fiato * 0.019 - 0.19 * colpo - 0.16 * piena;
    parte(urlo ? 2 : 1, punto("collo"), testa);
    if (!urlo && N.occhi) {                                // le palpebre, attaccate alla testa
      const p = punto("collo"), o = sn[1].attacco;
      c.save();
      c.translate(p[0], p[1]);
      c.rotate(testa);
      c.translate(-o[0], -o[1]);
      N.occhi(c, g.id, s.tick, 0, 1);
      if (!b) N.pipa(c, s.tick, k >= 2 ? Math.max(1 - t / 7, Math.min(1, (t - 36) / 14)) : 1 - colpo / 0.3);
      c.restore();
    }
    braccio(true);
    parte(20, presa, a);
    parte(10, polso2, giro2);
    parte(lancio > 0.42 ? 9 : 8, polso1, -0.12 - 0.18 * libero);
    if (trapano > 0.72) c.drawImage(set.extra[2], 300, -350, 625, 320);
    if (g.rete > 0) N.mesh ? N.mesh(c, g) : c.drawImage(risorse["01-nane"].extra[2], -422, -1120, 920, 935);
    c.restore();
  };
})(window.NFC);
