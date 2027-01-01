window.NFC.illustrate = [
  "c0",
  "c1",
  "c2",
  "c3",
  "c4",
  "c5",
  "c6",
  "c7",
  "c8",
  "c9",
  "c10",
  "c11",
  "c12",
  "c13",
  "c14",
  "c15",
  "c16",
  "c17",
  "c18",
  "c19",
  "c20",
  "c21",
  "c22",
  "c23",
  "c24",
  "c25",
  "c26",
  "c27",
  "c28",
  "c29",
  "c30",
  "c31",
  "c32",
  "c33",
  "c34",
  "c35",
  "c36",
  "c37",
  "c38",
  "c39",
  "c40",
  "c41",
  "c42",
  "c43",
  "c44",
  "c45",
  "c46",
  "c47",
  "c48",
  "c49",
  "c50",
  "c51",
  "c52",
  "c53",
  "c54",
  "c55",
  "c56",
  "c57",
  "c58",
  "c59",
  "c60",
  "c61",
  "c62",
  "c63",
  "c64",
  "c65",
  "c66",
  "c67",
  "c68",
  "c69",
  "c70",
  "c71",
  "c72",
  "c73",
  "c74",
  "c75",
  "c76",
  "c77",
  "c78",
  "c79",
  "c80",
  "c81",
  "c82",
  "c83",
  "c84",
  "c85",
  "c86",
  "c87",
  "c88",
  "c89",
  "c90",
  "c91",
  "c92",
  "c94",
  "00-palestra",
  "01-restera",
  "02-notte",
  "03-tempesta"
];
(function (N) {
  "use strict";
  const old = N.fondale,
    imgs = {},
    keys = N.illustrate;
  // gli sfondi in grande (8 MB l'uno, aperti) si caricano solo quando servono, e restano in memoria gli ultimi cinque usati
  // (sul telefono ultimi tre: la scelta ne chiede al massimo due insieme)
  const TANTE = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? 3 : 5;
  let usate = [];
  const lascia = (id) => { if (imgs[id]) { imgs[id].removeAttribute("src"); delete imgs[id]; } usate = usate.filter((k) => k !== id); };
  N.arenaGrande = (id) => {
    if (keys.indexOf(id) < 0) return null;
    let im = imgs[id];
    if (!im) {
      im = imgs[id] = new Image();
      let n = 0;
      im.onerror = () => {
        if (++n < 60 && imgs[id] === im) setTimeout(() => { if (imgs[id] === im) im.src = "scene/" + id + "/arena.jpg"; }, Math.min(5000, 700 * n));
      };
      im.src = "scene/" + id + "/arena.jpg";
    }
    if (usate[usate.length - 1] !== id) {
      usate = usate.filter((k) => k !== id).concat(id);
      while (usate.length > TANTE) lascia(usate[0]);
    }
    return im;
  };
  // le misure si sanno gia' a meta' caricamento: copiata allora, l'arena resterebbe nera per tutto l'incontro
  const arrivata = (im) => im.complete && im.naturalWidth > 0;
  // chiede lo sfondo (se manca parte il caricamento) e dice se si puo' gia' disegnare
  N.sfondoPronto = (id) => {
    if (pronte.some((p) => p.id === id)) return true;  // gia' preparato: l'originale non si riapre
    const im = N.arenaGrande(id);
    return !im || arrivata(im);
  };
  const water = ["c0", "c10", "c14", "c31", "c32", "c34", "c45", "c48", "c53", "c56", "c57", "01-restera", "02-notte", "03-tempesta"];
  const vento = [
    "c6",
    "c8",
    "c16",
    "c17",
    "c18",
    "c20",
    "c22",
    "c26",
    "c28",
    "c36",
    "c41",
    "c44",
    "c47",
    "c48",
    "c53",
    "c56",
    "c57",
    "c59",
    "c60",
    "c61",
    "c62",
    "c63",
    "c64",
    "c65",
    "c66",
    "c67",
    "c68",
    "c69",
    "c70",
    "c71",
    "c72",
    "c73",
    "c74",
    "c75",
    "c76",
    "c77",
    "c78",
    "c79",
    "c80",
    "c81",
    "c82",
    "c83",
    "c84",
    "c85",
    "c86",
    "c87",
    "c88",
    "c89",
    "c90",
    "c91",
    "c92",
    "c94",
    "01-restera"
  ];
  const pioggia = ["03-tempesta", "c2", "c29"];           // c15 sta sotto al viadotto: li' non piove
  // da dove comincia il pavimento che scorre in prospettiva: piu' in basso dove acqua ed erba arrivano fin li'
  const PAVIMENTO = { c86: 912, c74: 880, c72: 892, c73: 890, c85: 860, c0: 880, c31: 820, c32: 840, c34: 820, c50: 868, c56: 862, c62: 872, c65: 850, c68: 850, c69: 840, c71: 866, c75: 850, c76: 862, c77: 846, c78: 866, c87: 874, c88: 862, c83: 872, "01-restera": 920, "02-notte": 880, "03-tempesta": 900 };
  const nebbia = ["c32", "c38", "c34", "c5", "c1", "c39"];
  const neve = ["c33", "c35"];
  const luce = ["c13", "c19", "c24", "c25", "c30", "c37", "c40", "c43", "c45", "c46"];
  // Arene pronte: quella in corso e la prossima, se si sfonda. Le altre lasciano la memoria.
  let pronte = [];
  function pronta(id, im) {
    let q = pronte.find((p) => p.id === id);
    if (!q) {
      const cv = document.createElement("canvas");
      cv.width = 2050;
      cv.height = 1104;
      const k = cv.getContext("2d");
      k.drawImage(im, 0, 0, 2050, 1104);
      if (N.regia) {
        // lo sfondo arretra di mezzo tono: i personaggi si staccano
        k.fillStyle = "rgba(14,8,34,.13)";
        k.fillRect(0, 0, 2050, 1104);
      }
      pronte.push((q = { id, cv }));
      if (pronte.length > 2) scorda(pronte.shift());
      lascia(id);                                      // lo sfondo e' nella tela: l'originale aperto (7 MB) non serve piu'
    } else if (pronte[pronte.length - 1] !== q) {
      pronte.splice(pronte.indexOf(q), 1);
      pronte.push(q);
    }
    // appena la copia in immagine e' arrivata la tela (9 MB) si svuota: si disegna sempre dalla stessa copia
    if (q.cv.getContext && N.fissa) {
      const f = N.fissa(q.cv, "image/jpeg");
      if (f !== q.cv && f.naturalWidth) { q.cv.width = q.cv.height = 0; q.cv = f; }
    }
    return q.cv;
  }
  function scorda(p) { if (p.cv.getContext) p.cv.width = p.cv.height = 0; else p.cv.removeAttribute("src"); }
  // inizio incontro: resta solo l'arena scelta
  N.liberaArene = (id, prima) => {
    pronte = pronte.filter((p) => p.id === id || p.id === prima || void scorda(p));
    usate.filter((k) => k !== id && k !== prima).forEach(lascia);
  };
  let velo = null;
  N.fondale = function (c, s, p) {
    const id = s.scena, gia = pronte.some((p) => p.id === id), im = gia ? null : N.arenaGrande(id);
    if (im && !arrivata(im)) {
      const q = pronte[pronte.length - 1];              // sta arrivando: intanto resta l'arena di prima
      if (q && (q.cv.naturalWidth || q.cv.getContext && q.cv.width > 1)) return void c.drawImage(q.cv, 65, 12, 1920, 1080, 0, 0, 1920, 1080);
      c.fillStyle = "#0c0a18";
      return void c.fillRect(-200, -200, 2320, 1480);
    }
    if (!im && !gia) return old(c, s, p);
    const cached = pronta(id, im);
    const t = s.tick,
      x = Math.max(-1, Math.min(1, (s.giocatori[0].x + s.giocatori[1].x - 1920) / 1340));
    c.save();
    c.beginPath();
    c.rect(0, 0, 1920, 1080);
    c.clip();
    const layer = (y, h, d) => {
      c.drawImage(N.fissa ? N.fissa(cached, "image/jpeg") : cached, Math.round(65 + d * x), y + 12, 1920, h, 0, y, 1920, h);
    };
    const pav = PAVIMENTO[id] || 800;
    layer(0, pav, 15);
    if (N.vita) N.vita(c, s, cached, 15 * x);
    // Prospettiva del piano calpestabile
    for (let j = 0; pav + j * 20 < 1080; j++) layer(pav + j * 20, 20, 16 + j * 3);
    if (N.vita) N.vita(c, s, cached, 15 * x, true);
    if (N.pubblico) N.pubblico(c, s, 16 * x);
    if (water.includes(id) && !(N.vita && N.regia && N.regia.dettaglio > 1)) {
      for (let j = 0; j < 16; j++) {
        let y = 560 + j * 11,
          u = 890 + 230 * Math.sin(j * 17) + 44 * Math.sin(t * 0.013 + j);
        c.fillStyle = "rgba(255,236,176," + (0.11 + 0.095 * Math.cos(j + t * 0.041)) + ")";
        c.fillRect(u - x * 18, y, 22 + 18 * Math.sin(t * 0.053 + j), 2);
      }
    }
    if (nebbia.includes(id)) {
      for (let j = 0; j < 3; j++) {
        let u = 900 + 840 * Math.sin(0.003 * t + 2 * j) - x * 25,
          v = 625 + j * 36;
        c.save();
        c.translate(u, v);
        c.scale(1, 0.21);
        if (!velo) {
          velo = c.createRadialGradient(0, 0, 0, 0, 0, 600);
          velo.addColorStop(0, "#ffe6bf27");
          velo.addColorStop(1, "#ffe6bf00");
        }
        c.fillStyle = velo;
        c.fillRect(-600, -600, 1200, 1200);
        c.restore();
      }
    }
    if (luce.includes(id)) {
      c.save();
      c.globalCompositeOperation = "screen";
      for (let j = 0; j < 2; j++) {
        let u = 220 + j * 1480 - 20 * x,
          v = 295 + 48 * Math.sin(t * 0.013 + j);
        let g = c.createRadialGradient(u, v, 0, u, v, 290);
        g.addColorStop(0, j ? "#ff91464d" : "#9772ff44");
        g.addColorStop(1, "#cecfff00");
        c.globalAlpha = 0.55 + 0.39 * Math.sin(t * 0.023 + j);
        c.fillStyle = g;
        c.fillRect(u - 290, v - 290, 580, 580);
      }
      c.restore();
    }
    if (pioggia.includes(id)) {
      c.strokeStyle = "#dcecff4a";
      c.lineWidth = 2;
      c.beginPath();
      for (let j = 0; j < (id === "03-tempesta" ? 142 : 54); j++) {
        let y = (j * 239 + t * (17 + (j % 9))) % 1070,
          u = ((j * 937 + 2000 - 0.26 * y) % 2040) - 60 - x * 42;
        c.moveTo(u, y);
        c.lineTo(u - 7, y + 28);
      }
      c.stroke();
      if (id === "03-tempesta" && t % 571 < 6) {
        c.fillStyle = "#bedaff31";
        c.fillRect(0, 0, 1920, 1080);
      }
    } else {
      let foglia = vento.includes(id),
        fiocco = neve.includes(id),
        petalo = id === "c71",                         // i ciliegi di Piazza Pola
        brace = id === "c42" || id === "c4";
      for (let j = 0; j < (petalo ? 26 : foglia ? 10 : fiocco ? 45 : 23); j++) {
        let u =
          ((j * 587 + t * (foglia ? 1.4 : 0.18)) % 2130) -
          105 -
          x * (20 + (j % 5) * 10) +
          29 * Math.sin(t * 0.022 + j);
        let v = (j * 97 + t * (foglia ? 1.1 : fiocco ? 1.6 : 0.47)) % 865;
        if (brace || (!foglia && !fiocco)) v = 852 - v;
        c.save();
        c.translate(u, v);
        c.rotate(t * 0.026 + j);
        c.fillStyle = petalo
          ? j % 3
            ? "#ff9fc8d8"
            : "#ffdbe9d8"
          : fiocco
          ? "#fffcf2bc"
          : foglia
            ? j % 2
              ? "#e7b347b5"
              : "#98af45bf"
            : brace
              ? "#ff8a26ce"
              : "#ffeba783";
        c.beginPath();
        c.ellipse(0, 0, foglia ? 7 : fiocco ? 3 : 2, petalo ? 4 : foglia ? 2.6 : brace ? 5 : 2, 0, 0, 7);
        c.fill();
        c.restore();
      }
    }
    c.restore();
  };
})(window.NFC);
