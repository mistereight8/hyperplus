(function (N) {
  const ids = Object.keys(N.dati);
  const widths = [
    100, 100, 110, 80, 111, 105, 115, 85, 108, 92, 88, 123, 91, 94, 106, 114, 96, 115, 110, 92, 106, 89,
    117, 88, 105, 95, 82, 83, 98, 112, 119, 105, 87, 125, 117, 121, 112, 106, 85, 91, 90, 101, 94, 79, 113,
    88, 84, 109, 104, 98, 106, 112, 110, 112, 100, 88, 84, 112, 112, 106, 106, 108, 112, 118, 112, 100, 78
  ];
  const hits =
    "net quake return tax pull dizzy lift slide slow feint lift bounce tax bounce pull quake trap slide dizzy wind steal spin slow tax push spin slide lift dizzy tax trap bounce phase bounce push trap quake glitch trap stun push slow pull knot lift push spin slow slow spin lift quake tax quake spin slow push slow push quake stun phase lift quake stun dizzy lift".split(
      " "
    );
  ids.forEach((id, i) => {
    let d = N.dati[id],
      ms = N.tempi[id];
    d.idx = i;
    d.build = widths[i] / 100;
    d.angle = [-0.29, 0.16, -0.12, 0.29, -0.23, 0.09, 0.01][(i * 3) % 7];
    d.col = d.col || "#ffb938";
    if (i < 2) return;
    d.h = [
      100, 100, 92, 82, 109, 89, 104, 111, 97, 102, 86, 96, 87, 99, 114, 97, 101, 110, 98, 105, 78, 97, 89,
      106, 103, 91, 108, 94, 103, 105, 118, 95, 111, 99, 121, 83, 111, 96, 91, 101, 96, 88, 104, 106, 114,
      102, 93, 109, 107, 101, 109, 105, 107, 111, 103, 54, 76, 97, 114, 118, 108, 112, 106, 138, 118, 104, 72
    ][i];
    if (i >= 35)
      d.build = [1.55, 1.42, 1.37, 1.35, 1.32, 1.31, 1.41, 1.41, 1.21, 1.44, 1.37, 1.28, 1.23, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41, 1.41][i - 35];
    for (let k = 0; k < 4; k++) {
      let m = ms[k],
        off = ((i * 7 + k * 5) % 5) - 2;
      m.attive = m.attive.map((f) => f.map((v) => v + off));
      m.fine += off;
      if (k < 2) {
        m.r +=
          Math.floor(
            (((i >= 35
              ? [155, 142, 137, 135, 132, 131, 141, 141, 121, 144, 137, 128, 123, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141, 141][i - 35]
              : widths[i]) -
              100) *
              97 +
              50) /
              100
          ) +
          ((i * 13) % 37) -
          17;
        m.stop += i % 3;
      } else if (k === 3) {
        if (m.lancio) m.lancio += i % 7;
        else m.r += ((i * 23) % 86) - 37;
      }
    }
    if (i === 43) Object.assign(ms[3], { r: 562, stop: 48, spinta: -121 });
  });
  N.move = (g, k) => {
    let m = N.tempi[g.id][k];
    if (k >= 2) return m;
    let low = g.pose === 1,
      air = g.pose === 2;
    return Object.assign({}, m, {
      alt: low ? (k ? 51 : 127) : air ? (k ? 45 : 162) : k ? 180 : 269,
      r: m.r + (low ? (k ? 49 : -17) : air ? 29 : 0),
      danno: m.danno + (low ? (k ? 4 : -9) : air ? 12 : 0),
      spinta: low && k ? 80 : m.spinta
    });
  };
  N.flight = (p, s) => {
    let i = N.dati[s.giocatori[p.da].id].idx,
      t = p.eta;
    if (i === 2 && t === 26) p.dir *= -1;
    if (i === 13 || i === 31) p.y = 68 + N.curve.r[t];
    if (i === 37) p.y += (t >> 2) % 2 ? 44 : -44;
    if (i === 46) p.y += N.curve["j" + p.j][t];
    if ([5, 9, 22, 33, 41].includes(i)) p.y = Math.max(38, p.y - Math.floor((t * t * ((i % 4) + 1)) / 24));
    if (i === 10 || i === 25 || i === 38) p.x += Math.floor((t * 41) / 100) * p.dir;
    if (i === 32) p.y = 145 + N.curve.c[t];
    if (i === 35 && p.k === 2) p.y = 309 - p.j * 66;
    if (i === 66) { p.y = 232 + 11 * t - Math.floor(t * t / 2); if (p.y < 40) p.done = true; }      // parabola da tre
    if (i === 63 && p.k === 2) p.y = (p.j % 2 ? 150 : 300);     // prima tazzina alta, seconda bassa
    if (i === 62 && p.k === 2) p.y = p.j % 2 ? 312 : 118;                  // alti (ci si abbassa) e bassi (si saltano)
    if ((i === 45 && p.k === 2) || (i === 60 && p.k === 3)) {
      let g = s.giocatori[p.da];
      p.pedal = true;
      p.y = 185 + N.curve.p[p.eta];
      if (p.eta >= 26 || p.x < 94 || p.x > 1826) p.back = true;
      if (p.back) {
        p.dir = Math.sign(g.x - p.x);
        p.vel = 38;
        if (Math.abs(g.x - p.x) < 45) p.done = true;
      }
    }
  };
  N.impact = (a, b, k, m) => {
    let i = N.dati[a.id].idx,
      h = hits[i],
      level = k === 4 ? 2 : 1;
    if (i === 43 || i === 46) return;
    if (i >= 48) {                                     // Ludovic rallenta col formaggio, Diego col caramello; sul bagnato di Tania si salta per aria
      if ((i === 48 && k === 3) || (i === 52 && k === 2)) b.slow = Math.max(b.slow || 0, i === 48 ? 80 : 55);
      if ((i === 55 || i === 57) && k === 3) b.slow = Math.max(b.slow || 0, i === 55 ? 75 : 34);      // il pianto di Gio e il rostbif di Rosanna: a pancia piena si rallenta
      if (i === 49 && k === 3) b.vy = 17;
      if (i === 59) {                                  // Fede: la prima scossa alza, il contrattempo intontisce chi sta atterrando, il terremoto fa ballare a ritmo
        const atterra = k === 3 && (b.atterra > 0 || b.y > 0);
        b.vy = k === 2 ? 15 : atterra ? 13 : k === 3 ? 0 : 9;
        if (atterra) b.stordito += 16;
      }
      if (i === 60 && k === 4) b.vy = a.t > 46 ? 24 : 0;                  // Ale: l'ultimo colpo di grancassa
      if (i === 64 && k >= 3) b.stordito += k === 3 ? 4 : 6;                  // Amplificator: la scossa intontisce
      if (i === 65) {                                  // Gino: lo sguardo intontisce, l'ultima giravolta manda per aria
        if (k === 2) b.stordito += 13;
        if (k === 4) b.vy = a.t >= N.tempi[a.id][4].attive[3][0] ? 27 : 9;
      }
      if (i === 66) {                                  // Pie': il palleggio passa fra le gambe, la schiacciata pianta per terra e poi rimbalza
        if (k === 3) b.slow = Math.max(b.slow || 0, 30);
        if (k === 4) b.vy = a.t >= N.tempi[a.id][4].attive[1][0] ? 31 : 0;
      }
      if (i === 63) {                                  // Magnificator S: il vapore appanna e rallenta, l'ultima colata sbalza
        if (k === 3) b.slow = Math.max(b.slow || 0, 46);
        if (k === 4) b.vy = a.t >= N.tempi[a.id][4].attive[3][0] ? 26 : 0;
      }
      if (i === 62 && k === 4) {                                         // Andrea: i primi tasti fanno saltellare, l'ultimo catapulta
        const via = a.t >= N.tempi[a.id][4].attive[2][0];
        b.vy = via ? 32 : 8;
        if (via) b.stordito += 14;
      }
      return;
    }
    if (h === "tax" || h === "steal") {
      b.slow = Math.max(b.slow || 0, level * 22);
    }
    if (h === "slow" || h === "trap" || h === "glitch") b.slow = 40 + level * (i + 13);
    if (h === "lift" || h === "bounce" || (h === "quake" && k > 2) || h === "spin")
      b.vy = 12 + (i % 9) + level * 3;
    if (h === "dizzy" || h === "stun" || h === "phase") b.stordito += 7 * level;
    if (h === "pull" || h === "wind" || (h === "knot" && k === 3))
      b.x += Math.sign(a.x - b.x) * Math.min(140, Math.max(0, Math.abs(b.x - a.x) - 222));
    if (h === "slide" || h === "push") b.x += a.verso * (i + 31) * level;
    if (h === "feint" && k === 3) a.x = Math.min(1710, Math.max(210, b.x + a.verso * 220));
  };
  function cord(c, points) {
    c.lineCap = "round";
    c.lineJoin = "round";
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      points.forEach(([x, y]) => c.lineTo(x, y));
      c.strokeStyle = ["#100c1a", "#39273a", "#926d78"][j];
      c.lineWidth = [26, 19, 11][j];
      c.setLineDash(j === 2 ? [6, 10] : []);
      c.stroke();
    }
    c.setLineDash([]);
  }
  const fig = N.figura;
  N.figura = (c, s, g, n) => {
    let d = N.dati[g.id],
      i = d.idx,
      k = g.azione,
      t = g.t,
      b = s.giocatori[1 - n],
      fin = s.fase === "gioia",
      p = fin ? Math.max(0, (99 - s.attesa) / 99) : 0;
    c.save();
    if (fin && s.win !== n) {
      let j = N.dati[b.id].idx,
        u = Math.sin(p * Math.PI),
        x = g.x,
        y = N.terra;
      c.translate(x, y - 200);
      switch (hits[j]) {
        case "tax":
        case "trap":
        case "knot":
        case "net":
        case "slow":
          c.scale(1 + 0.45 * u, 1 - 0.86 * u);
          break;
        case "bounce":
        case "quake":
        case "lift":
        case "push":
          c.translate(0, -520 * Math.abs(Math.sin(p * Math.PI * 2)));
          c.rotate(2 * Math.PI * p);
          break;
        default:
          c.translate(Math.sin(6.28 * p) * 145, -290 * u);
          c.rotate((j % 2 ? 1 : -1) * Math.PI * 2 * p);
          c.scale(1 - 0.68 * u, 1 - 0.68 * u);
      }
      c.translate(-x, 200 - y);
      if (!j) g = Object.assign({}, g, { rete: 30 });
    }
    if (i === 43) N.accessori(c, g, b, s, n);
    fig(c, s, g, n);
    if (i !== 43) N.accessori(c, g, b, s, n);
    if (N.addosso) N.addosso(c, g, b, s);
    else if (g.slow) {
      c.fillStyle = "#9cedffaf";
      for (let j = 0; j < 8; j++)
        c.fillRect(g.x + 118 * Math.sin(j * 4 + s.tick * 0.07), 882 - j * 12, 12, 12);
    }
    c.restore();
  };
  let draw = N.disegna;
  N.disegna = (canvas, s) => {
    draw(canvas, s);
    let c = canvas.getContext("2d");
    c.save();
    let z = Math.min(canvas.width / 1920, canvas.height / 1080);
    c.setTransform(z, 0, 0, z, (canvas.width - 1920 * z) / 2, (canvas.height - 1080 * z) / 2);
    c.beginPath();
    c.rect(0, 0, 1920, 1080);
    c.clip();
    function label(y, txt, w, col) {
      c.fillStyle = "#110d22ea";
      c.fillRect(960 - w / 2, y - 43, w, 76);
      c.fillStyle = col;
      c.font = "italic 900 42px NFC,Arial";
      c.textAlign = "center";
      c.fillText(txt, 960, y + 9, w - 36);
    }
    if (s.fase === "chiudi")
      if (!N.regia) label(320, "P" + (s.win + 1) + "   •   PREMI SPECIALE   " + Math.ceil(s.attesa / 60), 810, "#ffda63");
    if (s.fase === "gioia") {
      c.save();
      if (N.regia) N.regia.inquadra(c);
      let g = s.giocatori[s.win],
        v = s.giocatori[1 - s.win],
        d = N.dati[g.id],
        i = d.idx,
        t = 143 - s.attesa;
      if (i === 45) {
        for (let j = 0; j < 3; j++) {
          let u = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - j * 10) / 112)));
          N.pedale(
            c,
            { da: s.win, eta: t + j * 6, x: g.x + (v.x - g.x) * u, y: 168 + u * (120 + j * 123) },
            s
          );
        }
      } else if (i === 39) {
        let aim = Math.min(1, t / 42),
          gx = g.x + (v.x - g.x) * aim,
          gy = 693 + Math.cos(t * 0.18) * 61;
        c.save();
        c.strokeStyle = "#ff264b";
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(g.x, 592);
        c.lineTo(gx, gy);
        c.stroke();
        c.translate(gx, gy);
        c.rotate(t * 0.05);
        for (let j = 0; j < 4; j++) {
          c.rotate(Math.PI / 2);
          c.beginPath();
          c.arc(0, 0, 88 + 120 * (1 - aim), 0.15, 1.42);
          c.stroke();
          c.fillStyle = "white";
          c.fillRect(59, -2, 62, 4);
        }
        c.restore();
      } else if (i === 44) {
        c.save();
        c.translate(
          g.x + (v.x - g.x) * Math.min(1, t / 56),
          740 - 542 * Math.abs(Math.sin((Math.PI * t) / 56))
        );
        c.rotate(t * 0.19);
        N.sparo(c, d, t, 0, true);
        c.restore();
      } else if (i === 47) {
        for (let j = -3; j <= 3; j++) {
          let h = (t * 13 + Math.abs(j) * 99) % 680;
          c.save();
          c.translate(v.x + j * 79, 206 + h);
          c.rotate(j * 0.38);
          N.sparo(c, d, t, j, false);
          c.restore();
        }
      } else if (i !== 43 && i !== 46)
        for (let j = 0; j < 7 + (i % 5); j++) {
          let a = j * 2.4 + t * 0.057,
            r = 143 + 76 * Math.cos(j + t * 0.073);
          c.save();
          let style = hits[i],
            w = Math.min(1, t / 44),
            u = Math.sin((Math.PI * t) / 143),
            xx = g.x + (v.x - g.x) * w,
            yy = 650;
          if (["tax", "steal", "glitch", "trap"].includes(style)) {
            xx += ((j * 137) % 540) - 270;
            yy = 165 + ((t * 13 + 177 * j) % 710);
          } else if (["lift", "bounce", "quake", "push"].includes(style)) {
            xx += (j - 4) * 94;
            yy = 877 - Math.abs(Math.sin(0.055 * t + j * 0.34)) * 640 * u;
          } else if (["slide", "pull", "wind", "return"].includes(style)) {
            xx += Math.cos(a) * 320 * u;
            yy += Math.sin(a) * 94 - 21 * j;
          } else if (["dizzy", "slow", "phase", "spin"].includes(style)) {
            xx += r * Math.cos(a) * 1.6;
            yy += r * Math.sin(a) - 140 * u;
          } else {
            xx += r * Math.cos(a);
            yy += r * Math.sin(a) - 135 * u;
          }
          c.globalAlpha = Math.min(1, t / 12, (143 - t) / 14);
          c.translate(xx, yy);
          c.scale(0.81, 0.81);
          N.sparo(c, i > 1 ? d : Object.assign({}, d, { key: i ? "rock" : "fish" }), t, j, false);
          c.restore();
        }
      c.restore();
      const casa = N.casa(i), nome = (casa && casa[2]) || d.sottotitolo || d.nome;      // una scritta che manca non deve mai fermare il disegno
      if (!s.replay) label(275, String(nome).toUpperCase(), 830, d.col);
    }
    c.restore();
  };
})(NFC);
(function (N) {
  N.ritratto = (i) => {
    let src = "personaggi/" + Object.keys(N.dati)[i] + "/ritratto.png";
    return window.NFC_IMAGES ? window.NFC_IMAGES[src] : src;
  };
  N.pedale = (c, p, s) => {
    let g = s.giocatori[p.da],
      x = g.x - 38 * g.verso,
      y = 655 - g.y;
    c.save();
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x, 1002, p.x - 64 * p.dir, 851, p.x, N.terra - p.y);
    c.strokeStyle = "#130f1d";
    c.lineWidth = 12;
    c.stroke();
    c.strokeStyle = "#766579";
    c.lineWidth = 3;
    c.stroke();
    c.translate(p.x, N.terra - p.y);
    c.rotate(p.eta * 0.28);
    c.fillStyle = "#0c0c12";
    c.fillRect(-49, -66, 98, 132);
    c.fillStyle = "#ffab24";
    c.fillRect(-44, -61, 88, 122);
    c.fillStyle = "#191723";
    c.fillRect(-37, -52, 74, 29);
    c.fillRect(-38, 1, 76, 54);
    c.fillStyle = "white";
    c.font = "bold 21px Arial";
    c.textAlign = "center";
    c.fillText("BOSS", 0, 35);
    for (let x of [-23, 0, 23]) {
      c.beginPath();
      c.arc(x, -38, 8, 0, 7);
      c.fill();
    }
    c.restore();
  };
})(NFC);

// Festeggiamento puramente visivo. La finestra del finisher resta prioritaria.
(function (N) {
  const figura = N.figura;
  const stili = [
    1, 3, 2, 1, 3, 0, 3, 1, 0, 4, 1, 3, 4, 2, 0, 3, 1, 3, 2, 4, 0, 4, 0, 4, 2, 2, 1, 4, 0, 0, 5, 3, 5, 0, 3,
    3, 0, 5, 4, 1, 4, 4, 3, 4, 3, 2, 4, 0, 3, 4, 0, 5, 1, 0, 3, 2, 1, 5, 3, 5, 5, 0, 4
  ];
  N.figura = function (c, s, g, n) {
    const ultimo = s.round[s.round.length - 1];
    if (s.fase !== "esito" || !ultimo || ultimo.vincitore !== n + 1 || s.attesa > 110)
      return figura(c, s, g, n);
    const id = N.dati[g.id].idx,
      st = stili[id % stili.length],
      rem = s.attesa;
    const amp = Math.min(1, (111 - rem) / 10, rem / 9),
      beat = (2 * Math.PI * rem) / [51, 37, 33, 48, 42, 38][st];
    const sx = Math.sin(beat),
      bounce = Math.max(0, Math.sin(2 * beat)),
      peso = 1 - Math.abs(sx);
    const side = [15, 40, 18, 16, 45, 20][st] * sx * amp;
    const salto = [0, 24, 6, 54, 0, 36][st] * bounce * amp;
    const visuale = Object.assign({}, g, {
      azione: -1,
      t: 0,
      pose: 0,
      stordito: 0,
      colpito: 0,
      guardia: 0,
      difesa: 0,
      basso: false,
      inv: 0,
      slow: 0,
      rete: 0,
      nodo: 0,
      atterra: 0,
      connesso: null,
      x: g.x + side,
      y: salto,
      vy: 0,
      passi: (beat * 120) / Math.PI,
      passoDir: 1,
      andatura: amp * [2, 6, 3, 4, 5, 2][st],
      piega: amp * (st === 5 ? (sx > 0 ? 1.6 : 0) : peso * [1.1, 1, 1.9, 1.8, 1, 1][st]),
      ballo:
        amp *
        [0.07 * sx, 0.06 * sx, 0.17 * Math.sin(2 * beat), 0.08 * sx, 0.16 * sx, 0.12 * Math.sign(sx)][st]
    });
    c.save();
    for (let j = 0; j < 20; j++) {
      let u = (((121 - rem) * 3 + j * 83) % 340) / 340;
      c.save();
      c.globalAlpha = amp * (1 - u * 0.65);
      c.translate(g.x + ((j * 139) % 540) - 270 + 27 * Math.sin(beat + j), 175 + u * 530);
      c.rotate(beat + j);
      c.fillStyle = ["#ffd05b", "#fff7db", "#46e4da", "#f95373"][j % 4];
      c.fillRect(-6, -3, 13, 7);
      c.restore();
    }
    figura(c, Object.assign({}, s, { fase: "lotta" }), visuale, n);
    c.restore();
  };
})(window.NFC);
