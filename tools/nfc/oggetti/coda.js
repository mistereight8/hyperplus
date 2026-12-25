  const immagini = {};
  const carica = Object.keys(dati).map(
    (n) =>
      new Promise((ok) => {
        const im = new Image();
        im.onload = ok;
        im.onerror = ok; // senza oggetto si gioca lo stesso
        im.src = "data:image/png;base64," + dati[n][6];
        dati[n][6] = "";
        immagini[n] = im;
      })
  );
  N.pronto = Promise.all([N.pronto].concat(carica));
  // Disegna l'oggetto centrato, con raggio r. f = fotogramma (anche con la virgola: si prende il piu' vicino).
  N.oggetto = function (c, nome, f, r) {
    const d = dati[nome],
      im = immagini[nome];
    if (!d || !im || !im.naturalWidth) return false;
    const q = ((Math.floor(f) % d[0]) + d[0]) % d[0],
      k = d[5] * r;
    c.drawImage(im, q * d[1], 0, d[1], d[2], d[3] * r, d[4] * r, d[1] * k, d[2] * k);
    return true;
  };
})(window.NFC);

// Colpi speciali, armi ed energia: chi lancia cosa, con quali scie.
(function (N) {
  "use strict";
  const PI = Math.PI;
  const COSA = {
    "01-nane": "pesce", "02-bepi": "sasso", nfc3: "berretto", nfc5: "catena", nfc6: "grappa", nfc8: "chiodo", nfc9: "vino", nfc10: "asso",
    nfc11: "pesce", nfc12: "stinco", nfc13: "coppe", nfc14: "sfera", nfc15: "balla", nfc16: "sasso", nfc17: "anatra", nfc18: "copertone",
    nfc21: "borsetta", nfc22: "gonna", nfc23: "polenta", nfc24: "oro", nfc26: "disco", nfc27: "ruota", nfc28: "squadra", nfc29: "campana",
    nfc30: "fattura", nfc31: "rotolo", nfc32: "salvagente", nfc34: "pacco", nfc36: "batuffolo", nfc38: "cubi", nfc41: "rosa", nfc43: "catena2",
    nfc45: "rugby", nfc48: "fuso"
  };
  const cache = {};
  function luce(col) {
    // alone colorato, preparato una volta
    if (cache[col]) return cache[col];
    const a = document.createElement("canvas");
    a.width = a.height = 128;
    const c = a.getContext("2d"),
      g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, col);
    g.addColorStop(0.3, col + "a0");
    g.addColorStop(1, col + "00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return (cache[col] = a);
  }
  const caso = (n) => {
    const v = Math.sin(n * 91.7 + 47.3) * 24634.6345;
    return v - Math.floor(v);
  };
  // nastro affusolato lungo una curva: base di vento, scie e fulmini
  function nastro(c, punti, spesso, col, alfa) {
    c.globalAlpha = alfa;
    c.fillStyle = col;
    c.beginPath();
    const n = punti.length - 1;
    const lato = (s) => {
      for (let k = 0; k <= n; k++) {
        const j = s > 0 ? k : n - k,
          p = punti[j],
          a = punti[Math.max(0, j - 1)],
          b = punti[Math.min(n, j + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          w = spesso * Math.sin(PI * Math.pow(j / n, 0.7)) * 0.5 + 0.4;
        c.lineTo(p[0] - (s * (b[1] - a[1]) * w) / l, p[1] + (s * (b[0] - a[0]) * w) / l);
      }
    };
    lato(1);
    lato(-1);
    c.fill();
  }
  function lampo(c, x1, y1, x2, y2, seme, spesso, col) {
    const p = [];
    for (let j = 0; j <= 9; j++) {
      const u = j / 9,
        d = (caso(seme + j * 3.3) - 0.5) * 44 * Math.sin(PI * u);
      p.push([x1 + (x2 - x1) * u - ((y2 - y1) * d) / 160, y1 + (y2 - y1) * u + ((x2 - x1) * d) / 160]);
    }
    c.lineJoin = "round";
    [[spesso * 3, col, 0.35], [spesso, "#ffffff", 0.95]].forEach(([w, q, a]) => {
      c.globalAlpha = a;
      c.strokeStyle = q;
      c.lineWidth = w;
      c.beginPath();
      p.forEach((v) => c.lineTo(v[0], v[1]));
      c.stroke();
    });
  }
  // falce d'energia: bordo d'attacco bianco, corpo pieno, coda che svanisce
  function falce(c, x, r, col, alfa, spesso, t, seme) {
    const g = c.createRadialGradient(x - r * 0.55, 0, r * 0.75, x - r * 0.55, 0, r * 1.02);
    g.addColorStop(0, col + "00");
    g.addColorStop(0.55, col + "b0");
    g.addColorStop(0.86, col);
    g.addColorStop(0.95, "#ffffff");
    g.addColorStop(1, "#ffffff00");
    c.globalAlpha = alfa;
    c.fillStyle = g;
    c.beginPath();
    for (let j = 0; j <= 26; j++) {
      const a = -1.12 + (2.24 * j) / 26,
        q = r + 1.6 * Math.sin(a * 7 + t * 0.5 + seme);
      c.lineTo(x - r * 0.55 + q * Math.cos(a), q * Math.sin(a));
    }
    for (let j = 26; j >= 0; j--) {
      const a = -1.12 + (2.24 * j) / 26,
        q = r - spesso * 1.5 * Math.cos(a * 1.38) - 2 * Math.sin(a * 9 - t * 0.7 + seme) * Math.cos(a * 1.38);
      c.lineTo(x - r * 0.55 + q * Math.cos(a), q * Math.sin(a));
    }
    c.fill();
  }
  const FORZE = {
    // vento rosa del phon: nastri che girano attorno all'asse del colpo
    nfc20: function (c, col, t) {
      for (let j = 0; j < 7; j++) {
        const p = [];
        for (let k = 0; k <= 44; k++) {
          const u = k / 44,
            f = u * 7 + j * 0.9 - t * 0.42;
          p.push([-125 + 205 * u, Math.sin(f) * (18 + 50 * u) * (0.7 + 0.3 * caso(j))]);
        }
        nastro(c, p, 13 + 9 * caso(j + 4), j % 3 ? col : "#ffffff", j % 3 ? 0.75 : 0.9);
      }
      for (let j = 0; j < 9; j++) {
        const u = (caso(j) + t * 0.035) % 1;
        c.globalAlpha = Math.sin(PI * u) * 0.9;
        c.fillStyle = j % 2 ? "#ffe3f4" : "#ff8fd0";
        c.beginPath();
        c.ellipse(-120 + 210 * u, 62 * Math.sin(j * 2.3 + t * 0.2) * (0.4 + u * 0.6), 6, 3, t * 0.2 + j, 0, 7);
        c.fill();
      }
    },
    // subwoofer: fronti sonori e barre dell'equalizzatore
    nfc25: function (c, col, t) {
      for (let j = 0; j < 4; j++) falce(c, -62 + j * 36, 62 + j * 9, col, 0.4 + 0.2 * j, 15 + 4 * j, t, j);
      for (let j = 0; j < 9; j++) {
        const h = 12 + 44 * Math.abs(Math.sin(t * 0.33 + j * 1.7)) * (0.5 + 0.5 * caso(j + 2));
        c.globalAlpha = 0.9;
        c.fillStyle = j % 2 ? "#ffd9c4" : col;
        c.fillRect(-116 + j * 15, -h / 2, 8, h);
      }
    },
    // onda di risorgiva: cresta d'acqua con schiuma
    nfc35: function (c, col, t) {
      for (let j = 0; j < 3; j++) falce(c, -44 + j * 32, 76 + j * 8, j === 1 ? "#1fa6b8" : col, 0.65 + 0.15 * j, 30 + 6 * j, t, j * 2);
      for (let j = 0; j < 22; j++) {
        const a = -1.05 + 2.1 * caso(j),
          r = 88 + 16 * caso(j + 9) + 5 * Math.sin(t * 0.3 + j);
        c.globalAlpha = 0.95;
        c.fillStyle = j % 3 ? "#ffffff" : "#bff7ee";
        c.beginPath();
        c.arc(-28 + r * Math.cos(a), r * Math.sin(a) * 0.95, 3 + 6 * caso(j + 5), 0, 7);
        c.fill();
      }
    },
    // chitarra: onda elettrica con fulmini fra i fronti
    nfc46: function (c, col, t) {
      for (let j = 0; j < 3; j++) falce(c, -46 + j * 36, 68 + j * 10, j === 2 ? "#ffd23c" : "#ff7a1f", 0.55 + 0.2 * j, 20 + 6 * j, t, j);
      const s = Math.floor(t / 3) * 17;
      lampo(c, -118, -30, 62, -44, s, 3.4, "#ffb52e");
      lampo(c, -128, 26, 68, 40, s + 60, 3.4, "#ffb52e");
      lampo(c, -96, 0, 76, 2, s + 120, 2.4, "#ff8a2e");
    }
  };
  // nebbia, vapore: sbuffi volumetrici
  function nube(c, t, tinta, quanti, raggio) {
    for (let j = 0; j < quanti; j++) {
      const a = j * 2.4 + t * 0.045,
        r = raggio * (0.25 + 0.55 * caso(j)),
        x = Math.cos(a) * r - 16 * caso(j + 3),
        y = Math.sin(a) * r * 0.8,
        q = raggio * (0.72 + 0.35 * caso(j + 7));
      if (j % 2) {
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.4;
        c.drawImage(luce(tinta), x - q, y - q, q * 2, q * 2);
        c.globalCompositeOperation = "source-over";
      }
      c.save();
      c.translate(x, y);
      c.rotate(a * 0.35);
      c.globalAlpha = 0.86;
      N.oggetto(c, "fumo", j, q);
      c.restore();
    }
  }
  function raggio(c, x1, x2, col, t, forza) {
    c.globalCompositeOperation = "lighter";
    [[46, 0.16], [27, 0.3], [15, 0.8]].forEach(([w, a]) => {
      c.globalAlpha = a * forza;
      c.fillStyle = col;
      const h = (w * (1 + 0.08 * Math.sin(t * 1.7))) / 2;
      c.beginPath();
      c.moveTo(x1, -h * 0.55);
      c.lineTo(x2 - 12, -h);
      c.quadraticCurveTo(x2 + h, 0, x2 - 12, h);
      c.lineTo(x1, h * 0.55);
      c.fill();
    });
    c.globalAlpha = forza;
    c.fillStyle = "#fff";
    c.fillRect(x1, -2.6, x2 - x1, 5.2);
    c.fillStyle = "#ffd6dc";
    for (let x = x1 + ((t * 23) % 64); x < x2 - 10; x += 64) c.fillRect(x, -5.5, 22, 11);
    c.save();
    c.translate(x2 - 6, 0);
    c.drawImage(luce(col), -80, -80, 160, 160);
    for (let j = 0; j < 4; j++) {
      c.rotate(PI / 4);
      const l = j % 2 ? 40 : 74;
      c.fillStyle = "#fff";
      c.beginPath();
      c.moveTo(-l, 0);
      c.lineTo(0, -3.4);
      c.lineTo(l, 0);
      c.lineTo(0, 3.4);
      c.fill();
    }
    c.restore();
    c.globalCompositeOperation = "source-over";
  }
  // colata di Sergio: pozza filante che resta a terra dietro al formaggio
  N.colata = function (c, p) {
    c.save();
    const y = N.terra + 8,
      l = Math.min(330, p.eta * 16);
    [["#6a3208", 7], ["#ffb92c", 0]].forEach(([q, g]) => {
      c.fillStyle = q;
      c.beginPath();
      c.ellipse(p.x - (p.dir * l) / 2, y, l / 2 + 36 + g, 15 + g, 0, 0, 7);
      c.fill();
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.ellipse(p.x - p.dir * l * caso(j), y + 7 * (caso(j + 3) - 0.3), 44 + 30 * caso(j + 5) + g, 12 + g, 0, 0, 7);
        c.fill();
      }
    });
    c.fillStyle = "#fff0a8";
    c.beginPath();
    c.ellipse(p.x - p.dir * l * 0.4, y - 5, l * 0.3 + 14, 4, 0, 0, 7);
    c.fill();
    c.lineCap = "round";
    for (let j = 0; j < 5; j++) {
      const x = p.x - p.dir * (40 + l * (0.15 + 0.17 * j));
      [[13, "#6a3208"], [8, "#ffb92c"], [2.6, "#fff0a8"]].forEach(([w, q]) => {
        c.lineWidth = w * (1 - j * 0.12);
        c.strokeStyle = q;
        c.beginPath();
        c.moveTo(p.x - p.dir * 34, N.terra - p.y - 22 + j * 11);
        c.quadraticCurveTo((x + p.x) / 2, N.terra - p.y * 0.4 + 22, x, y);
        c.stroke();
      });
    }
    c.restore();
  };
  const chi = {};
  Object.keys(N.dati).forEach((id) => (chi[N.dati[id].num ? N.dati[id].num : N.dati[id].idx] = id));
  const guanto = (c) => c.drawImage(N.immagini["02-bepi"].parti[8], -73, -53, 144, 108);

  const vecchio = N.sparo;
  N.sparo = function (c, d, t, j, grande) {
    const id = d.num ? chi[d.num] : d.key === "rock" ? "02-bepi" : d.key === "fish" ? "01-nane" : "",
      col = d.col || (id === "01-nane" ? "#ffb83a" : "#ffd27a");
    if (!id) return vecchio(c, d, t, j, grande);
    c.save();
    const k = grande ? 1.6 : 1;
    c.scale(k, k);
    // alone e scia affusolata
    const a0 = c.globalAlpha;
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.5 * a0;
    c.drawImage(luce(col), -112, -112, 224, 224);
    if (id !== "nfc40")
      for (let q = 0; q < 6; q++) {
        const y = (caso(q + 2) - 0.5) * 84,
          l = 90 + 95 * caso(q + 6) + 16 * Math.sin(t * 0.5 + q * 2);
        c.globalAlpha = (0.2 + 0.25 * caso(q)) * a0;
        c.fillStyle = q % 3 ? col : "#ffffff";
        c.beginPath();
        c.moveTo(-20 - l, y);
        c.quadraticCurveTo(-60, y - 6, -12, y * 0.8);
        c.quadraticCurveTo(-60, y + 6, -20 - l, y);
        c.fill();
      }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = a0;
    const f = t / 2.4 + j * 2;
    if (FORZE[id]) FORZE[id](c, col, t);
    else if (id === "nfc33") nube(c, t, "#38f0c8", 8, 58);
    else if (id === "nfc39") nube(c, t, "#4fe0c0", 8, 56);
    else if (id === "nfc42") nube(c, t, "#ff9a5c", 7, 54);
    else if (id === "nfc40") raggio(c, -185, 62, "#ff1f3d", t, 1);
    else {
      let nome = COSA[id];
      if (id === "nfc4") nome = j % 2 ? "argento" : "monete";
      if (id === "nfc47") nome = j % 2 ? "raviolo" : "bao";
      if (id === "nfc37") nome = j % 2 ? "rotolo" : "squadra";
      c.rotate(["asso", "coppe", "fattura", "squadra", "chiodo", "pacco", "balla"].includes(nome) ? 0.35 * Math.sin(t * 0.2 + j) : ["bao", "raviolo", "borsetta", "campana", "anatra"].includes(nome) ? 0.5 * Math.sin(t * 0.3 + j) : nome === "catena" || nome === "catena2" ? t * 0.3 : 0.12 * Math.sin(t * 0.3));
      if (!nome) {
        c.rotate(t * 0.14);
        guanto(c);
      } else if (!N.oggetto(c, nome, f, 66)) vecchio(c, d, t, j, false);
      if (nome === "fuso" && j % 2) N.oggetto(c, "taleggio", f, 50);
      if (nome === "batuffolo")
        for (let q = 0; q < 5; q++) {
          // ciuffetti che si staccano e restano indietro
          const u = (caso(q) + t * 0.03) % 1;
          c.save();
          c.globalAlpha = (1 - u) * a0;
          c.translate(-50 - 120 * u, (caso(q + 5) - 0.5) * 90 + 16 * Math.sin(t * 0.2 + q));
          c.rotate(t * 0.1 + q);
          N.oggetto(c, "batuffolo", q + t / 5, 17 + 9 * caso(q + 2));
          c.restore();
        }
      if (["grappa", "vino", "polenta", "rosa", "fuso"].includes(nome)) {
        // goccioline che si staccano
        for (let q = 0; q < 6; q++) {
          const u = (caso(q) + t * 0.045) % 1;
          c.globalAlpha = (1 - u) * a0;
          c.save();
          c.translate(-55 - 95 * u, (caso(q + 5) - 0.5) * 60 + 55 * u * u);
          N.oggetto(c, nome, q, 15 * (1 - u * 0.6));
          c.restore();
        }
      }
    }
    c.restore();
  };

  // Pedalino di Giulio: tre modelli, cavo con jack, spia che lampeggia.
  N.pedale = function (c, p, s) {
    const g = s.giocatori[p.da],
      off = 0,
      x = g.x - 38 * g.verso + off,
      y = 655 - g.y,
      px = p.x,
      py = N.terra - p.y,
      k = Math.floor((p.eta || 0) / 6 + (p.j || 0));
    c.save();
    c.lineCap = "round";
    const cavo = () => {
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + 40 * g.verso, 1000, px - 90 * (p.dir || 1), Math.min(985, py + 170), px - 46 * (p.dir || 1), py - 14);
    };
    [[15, "#0b0910"], [10, "#2b2733"], [3, "#8b8398"]].forEach(([w, col], j) => {
      cavo();
      c.lineWidth = w;
      c.strokeStyle = col;
      if (j === 2) c.translate(-1.5, -2.5);
      c.stroke();
    });
    // corrente che corre nel cavo
    c.globalCompositeOperation = "lighter";
    cavo();
    c.setLineDash([26, 120]);
    c.lineDashOffset = -(p.eta || 0) * 17;
    c.lineWidth = 7;
    c.strokeStyle = "#ffb02e";
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 0.65;
    c.drawImage(luce("#ff9d2b"), px - 130, py - 130, 260, 260);
    c.globalAlpha = 1;
    lampo(c, px - 70, py - 40, px + 74, py - 52, k * 13, 2.6, "#ffb52e");
    lampo(c, px - 74, py + 48, px + 66, py + 58, k * 29 + 7, 2.6, "#ffb52e");
    c.globalCompositeOperation = "source-over";
    c.translate(px, py);
    c.scale(p.dir || 1, 1);
    const n = "pedale" + (((p.j || 0) + (s.round.length || 0)) % 3);
    c.rotate(0.25 * Math.sin((p.eta || 0) * 0.16));
    N.oggetto(c, n, (p.eta || 0) / 2.2, 84);
    c.restore();
  };

  // Laser che parte dallo strumento: usato dai tiri di Ambra.
  N.raggio = (c, x1, x2, y, t, forza) => {
    c.save();
    c.translate(0, y);
    if (x2 < x1) {
      c.scale(-1, 1);
      raggio(c, -x1, -x2, "#ff1f3d", t, forza);
    } else raggio(c, x1, x2, "#ff1f3d", t, forza);
    c.restore();
  };
  // Armi delle mosse ravvicinate. punti = curva di Bezier gia' calcolata [x0,y0,x1,y1,x2,y2,x3,y3]
  N.frusta = function (c, id, b, t) {
    const P = (u) => {
      const v = 1 - u,
        q = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
      return [q[0] * b[0] + q[1] * b[2] + q[2] * b[4] + q[3] * b[6], q[0] * b[1] + q[1] * b[3] + q[2] * b[5] + q[3] * b[7]];
    };
    const n = 40,
      pt = [];
    for (let j = 0; j <= n; j++) pt.push(P(j / n));
    let l = 0;
    for (let j = 1; j <= n; j++) l += Math.hypot(pt[j][0] - pt[j - 1][0], pt[j][1] - pt[j - 1][1]);
    c.save();
    c.lineCap = "round";
    const linea = (w, col, dx, dy, tratti) => {
      c.beginPath();
      pt.forEach((q) => c.lineTo(q[0] + (dx || 0), q[1] + (dy || 0)));
      c.lineWidth = w;
      c.strokeStyle = col;
      c.setLineDash(tratti || []);
      c.stroke();
      c.setLineDash([]);
    };
    if (id === "nfc5" || id === "nfc43") {
      const oro = id === "nfc5",
        passo = 10.5,
        q = Math.max(4, Math.floor(l / passo));
      for (let pari = 0; pari < 2; pari++)
        for (let j = pari; j <= q; j += 2) {
          const u = j / q,
            a = P(u),
            z = P(Math.min(1, u + 0.02)),
            y0 = P(Math.max(0, u - 0.02));
          c.save();
          c.translate(a[0], a[1]);
          c.rotate(Math.atan2(z[1] - y0[1], z[0] - y0[0]));
          [[7.4, "#160c12"], [4.8, oro ? "#a8681a" : "#6d7687"], [2, oro ? "#ffe39a" : "#f2f6ff"]].forEach(([w, col], r) => {
            c.beginPath();
            c.ellipse(0, r === 2 ? -1 : 0, 9.5, j % 2 ? 1.6 : 6, 0, 0, 7);
            c.lineWidth = w;
            c.strokeStyle = col;
            c.stroke();
          });
          c.restore();
        }
    } else if (id === "nfc39") {
      linea(14, "#0f0c14");
      linea(10, "#127a72");
      linea(9, "#0d5450", 0, 0, [2.5, 5]);
      linea(2.6, "#a9fff0", -1, -2.6);
      c.save();
      c.translate(b[6], b[7]);
      [[11, "#160c12"], [8, "#c98a28"], [3, "#ffeaa8"]].forEach(([w, col]) => {
        c.lineWidth = w;
        c.strokeStyle = col;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(20, -3);
        c.stroke();
      });
      c.restore();
      c.globalAlpha = 0.8;
      c.translate(b[6] + 34, b[7] - 8);
      N.oggetto(c, "fumo", t / 4, 24);
    } else {
      // cavo del mouse, con il mouse in fondo
      linea(9, "#0f0c14");
      linea(5.6, "#4a4560");
      linea(1.8, "#b8b0dc", -0.8, -1.6);
      c.translate(b[6] + 8, b[7]);
      c.rotate(0.35 * Math.sin(t * 0.3));
      const g = c.createLinearGradient(0, -14, 0, 14);
      g.addColorStop(0, "#8d86a8");
      g.addColorStop(0.45, "#3a3450");
      g.addColorStop(1, "#15111f");
      c.beginPath();
      c.ellipse(8, 0, 23, 14.5, 0, 0, 7);
      c.fillStyle = g;
      c.fill();
      c.lineWidth = 3.4;
      c.strokeStyle = "#120c18";
      c.stroke();
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(12, 0);
      c.lineTo(31, 0);
      c.moveTo(12, -13);
      c.quadraticCurveTo(7, 0, 12, 13);
      c.stroke();
      ["#ff3fa8", "#30e8d0", "#ffd23c"].forEach((q, j) => {
        c.fillStyle = q;
        c.fillRect(-12 + j * 7, -2.5, 5, 5);
      });
      c.fillStyle = "#ffe9b0";
      c.fillRect(18, -2, 8, 4);
    }
    c.restore();
  };
  N.arma = function (c, id, x, y, a, t) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    N.oggetto(c, id === "nfc10" || id === "nfc31" ? "rotolo" : "mattarello", 0, 58);
    c.restore();
  };
})(window.NFC);
