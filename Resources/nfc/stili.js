(function (N) {
  "use strict";
  const ids = Object.keys(N.dati),
    id = (g) => N.dati[g.id].idx,
    cap = (x) => Math.min(1, Math.max(0, x)),
    pi = Math.PI;
  const ease = (x) => cap(x) ** 2 * (3 - 2 * cap(x));
  function mossa(i, k, nome, attive, fine, r, danno, stop, spinta) {
    N.dati[ids[i]].mosse[k] = { nome, tipo: "contatto" };
    N.tempi[ids[i]][k] = { attive, fine, r, danno, stop, spinta, geometria: true };
  }
  N.consigli = {
    43: "Frusta alta schivabile abbassandosi. Il nodo prende le gambe e tira a sé.",
    46: "Apri il ventaglio prima dell’impatto per rimandare indietro il tiro."
  };
  mossa(43, 2, "Schiocco di treccia", [[6, 24]], 39, 733, 121, 22, 58);
  mossa(43, 3, "Nodo alla caviglia", [[8, 28]], 64, 615, 85, 49, 0);
  mossa(
    43,
    4,
    "Giro di treccia",
    [
      [6, 26],
      [46, 50]
    ],
    76,
    875,
    156,
    47,
    0
  );
  mossa(46, 3, "Ventaglio di ritorno", [[12, 21]], 39, 405, 119, 24, 64);
  mossa(
    46,
    4,
    "Danza dei due ventagli",
    [
      [8, 15],
      [21, 29],
      [35, 43]
    ],
    65,
    448,
    106,
    20,
    12
  );
  Object.assign(N.tempi[ids[46]][2], {
    attive: [
      [10, 11],
      [24, 25],
      [31, 32]
    ],
    fine: 54
  });
  N.dati[ids[46]].mosse[2].nome = "Baozi e jiaozi";
  const range = (g, t) =>
    N.tempi[g.id][g.azione].r * ease((t - (g.azione === 3 ? 6 : 4)) / (g.azione === 3 ? 20 : 17));
  function tip(g, t) {
    let k = g.azione,
      x = range(g, t),
      u = x / N.tempi[g.id][k].r;
    return [x, k === 3 ? 106 + 57 * (1 - u) : k === 2 ? 348 + 44 * Math.sin(pi * u) : 245 + 93 * (1 - u)];
  }
  N.tocca = (g, b, j) => {
    let d = (b.x - g.x) * g.verso;
    if (id(g) === 43) {
      if (j === 1) return g.connesso != null && d < 490;
      let [x, y] = N.curve["t" + g.azione][g.t];
      g.quotaColpo = y;
      return d >= 0 && x >= d - 79 && x < d + 79 && y > b.y && y < b.y + (b.basso ? 227 : 475);
    }
    let q = N.curve["v" + g.azione][g.t],
      alt = q.y;
    g.quotaColpo = alt;
    return d >= 0 && d <= q.x + q.r + 65 && b.y < alt + 55 && b.y + (b.basso ? 232 : 455) > alt - 50;
  };
  N.trascina = (s) => {
    s.giocatori.forEach((g, n) => {
      let b = s.giocatori[1 - n];
      if (id(g) !== 43 || g.connesso == null || g.azione < 3 || !b.stordito) return;
      let age = g.t - g.connesso;
      if (age >= 8 && age < 31 && g.t < 46) {
        let r = Math.max(0, (b.x - g.x) * g.verso - 239);
        b.x -= g.verso * Math.min(r, Math.floor((r + 30 - age) / (31 - age)));
      }
    });
  };
  N.firma = (a, b, k, m, s) => {
    let i = id(a);
    if (i === 43 && k >= 3 && a.azione === k) {
      if (a.connesso == null) {
        a.connesso = a.t;
        b.vy = 0;
      } else if (k === 4) {
        b.vy = 25;
        b.x = Math.max(210, Math.min(1710, b.x + a.verso * 159));
        a.connesso = null;
      }
    }
    if (i === 46 && k === 4) b.vy = a.t < 15 ? 12 : a.t < 30 ? 5 : 23;
    if (i === 46 && k === 3) b.vy = 17;
    if (i === 35 && k === 2) b.cotone = 60;
    if (i === 39 && k === 2) b.mirino = 135;
    if (i === 39 && k === 3 && b.mirino) {
      b.vy = 26;
      b.stordito += 22;
      b.mirino = 0;
    }
    if (i === 40 && k === 3) b.vy = 21;
    if (i === 41 && k === 2) b.te = 93;
    if (i === 41 && k === 3 && b.te) {
      b.te = 0;
      a.vita = Math.min(1000, a.vita + 68);
    }
    if (i === 47 && k === 2) b.collante = 46;
    if (i === 44 && k === 3) {
      a.placca = 16;
      b.stordito = 32;
    }
    if (i === 37 && k === 3) b.slow = 88;
  };
  N.passoStile = (g, b) => {
    for (let key of ["te", "mirino", "cotone", "collante", "placca", "riflesso"]) if (g[key]) g[key]--;
    if (g.collante && !g.y) {
      g.vx = 0;
      g.vy = 0;
    }
    if (g.cotone) g.vx = ((g.vx * 6) / 10) | 0;
    if (g.placca && !g.stordito) g.vx = 17 * g.verso;
    if (id(g) === 46 && g.azione === 4 && g.t < 37)
      g.vx = Math.max(0, Math.min(17, Math.abs(b.x - g.x) - 246)) * g.verso;
    if (id(g) === 46 && g.azione === 3 && g.t >= 9 && g.t < 15) g.vx = 11 * g.verso;
  };
  N.traiettoria = (p, s) => {
    let i = id(s.giocatori[p.da]),
      t = p.eta;
    if (p.originale) {
      p.y = p.livello;
      return;
    }
    if (i === 46 && p.k === 2) {
      p.vel = p.j === 0 ? 15 : p.j === 1 ? 32 : 26;
      p.y =
        p.j === 0
          ? Math.max(49, 264 + 10 * t - Math.floor((t * t) / 4))
          : Math.max(62, 260 - 8 * t + 36 * (p.j - 1));
    }
    if (i === 39 && p.k === 2) {
      p.y = 326;
      p.vel = 75;
    }
    if (i === 40 && p.k === 2) p.y = 220 + N.curve.b[t];
    if (i === 41 && p.k === 2) p.y = Math.max(55, 281 + 9 * t - Math.floor((38 * t * t) / 100));
    if (i === 47 && p.k === 2) p.y = 48;
  };
  N.devìa = (b, p, s) => {
    if (
      id(b) !== 46 ||
      b.azione !== 3 ||
      b.t < 4 ||
      b.t > 14 ||
      p.k === 4 ||
      p.pedal ||
      p.hit ||
      p.originale ||
      p.dir === b.verso
    )
      return false;
    let d = (p.x - b.x) * b.verso;
    if (d < 0 || d > 318 || p.y < 95 || p.y > 434) return false;
    p.originale = s.giocatori[p.da].id;
    p.livello = p.y;
    p.da = 1 - p.da;
    p.dir = b.verso;
    p.vel = Math.max(31, p.vel + 6);
    b.riflesso = 14;
    s.suoni.push("parata");
    return true;
  };
  // un tasto di pianoforte acceso, in piedi, centrato in basso
  N.tasto = (c, w, h, nero, tinta) => {
    c.lineJoin = "round";
    c.shadowColor = tinta;
    c.shadowBlur = 0;
    c.fillStyle = tinta;
    c.globalAlpha *= 0.45;
    c.fillRect(-w - 9, -h - 9, 2 * w + 18, h + 18);
    c.globalAlpha /= 0.45;
    c.lineWidth = 9;
    c.strokeStyle = "#120a18";
    c.strokeRect(-w, -h, 2 * w, h);
    const f = c.createLinearGradient(0, -h, 0, 0);
    f.addColorStop(0, nero ? "#3a3444" : "#fffdf4");
    f.addColorStop(0.75, nero ? "#15111c" : "#efe4cf");
    f.addColorStop(1, tinta);
    c.fillStyle = f;
    c.fillRect(-w, -h, 2 * w, h);
    c.fillStyle = nero ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.9)";
    c.fillRect(-w + 5, -h + 5, 6, h - 22);
  };
  // coperchio di pentola visto di taglio: r raggio, k quanto e' schiacciato
  N.covercio = (c, r, k) => {
    c.lineWidth = 8;
    c.strokeStyle = "#120a18";
    c.beginPath();
    c.ellipse(0, 0, r, r * k, 0, 0, 7);
    c.stroke();
    const f = c.createLinearGradient(-r, -r * k, r, r * k);
    f.addColorStop(0, "#fff6d2");
    f.addColorStop(0.35, "#e0a32e");
    f.addColorStop(0.6, "#fff0b0");
    f.addColorStop(1, "#8a5a12");
    c.fillStyle = f;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = "rgba(90,50,6,.55)";
    for (let q = 1; q < 4; q++) {
      c.beginPath();
      c.ellipse(0, 0, (r * q) / 4, (r * k * q) / 4, 0, 0, 7);
      c.stroke();
    }
    c.fillStyle = "#120a18";
    c.beginPath();
    c.ellipse(0, -r * k * 0.3, r * 0.2, r * 0.17, 0, 0, 7);
    c.fill();
    c.fillStyle = "#c98f2a";
    c.beginPath();
    c.ellipse(0, -r * k * 0.36, r * 0.13, r * 0.11, 0, 0, 7);
    c.fill();
  };
  // sotto ai lottatori: la tastiera gigante di Andrea e il fantasma di Combo
  N.pavimento = (c, s) => {
    s.giocatori.forEach((g, n) => {
      const b = s.giocatori[1 - n];
      if (id(g) === 62 && g.azione === 4) {
        const t = g.t, m = N.tempi[g.id][4], via = Math.max(0, t - m.fine + 10) / 10, su = 842, giu = 1092, passo = 158, pr = (x, y) => 960 + (x - 960) * (0.74 + (0.26 * (y - su)) / (giu - su));
        const alto = (q) => {
          // quanto e' schiacciato (positivo) o alzato (negativo) ogni tasto
          const x = 960 + (q - 6.5) * passo;
          let z = 0;
          m.attive.forEach((f, j) => {
            const u = t - f[0], sotto = Math.abs((b.x - 960) * 1.12 + 960 - x) < passo * 0.62;
            if (j < 2 && u >= 0 && u < 9 && (q + j) % 2 === 0) z = Math.max(z, 17 * (1 - u / 9));
            if (j === 2 && sotto) z = u < 0 && u > -9 ? 20 * (1 + u / 9) : u >= 0 && u < 24 ? -150 * Math.sin((pi * Math.min(24, u + 3)) / 27) : z;
          });
          return z;
        };
        c.save();
        c.globalAlpha = 1 - via;
        c.lineJoin = "round";
        for (let q = 0; q < 14; q++) {
          const nasce = Math.min(1, Math.max(0, (t - 2 - (g.verso > 0 ? q : 13 - q) * 0.8) / 5));
          if (!nasce) continue;
          const x0 = 960 + (q - 7) * passo, x1 = x0 + passo, z = alto(q) + 60 * (1 - nasce), su1 = su + z * 0.8, giu1 = giu - 34 + z;
          if (z < 0) {
            c.fillStyle = "#7d6f60";
            c.fillRect(pr(x0, giu), giu1, pr(x1, giu) - pr(x0, giu), -z + 40);
          }
          c.beginPath();
          c.moveTo(pr(x0, su), su1);
          c.lineTo(pr(x1, su), su1);
          c.lineTo(pr(x1, giu), giu1);
          c.lineTo(pr(x0, giu), giu1);
          c.closePath();
          c.fillStyle = z > 3 ? "#ffd52b" : z < -3 ? "#fff3b0" : q % 2 ? "#f4ead8" : "#fdf6e8";
          c.fill();
          c.lineWidth = 7;
          c.strokeStyle = "#120a18";
          c.stroke();
          c.fillStyle = z > 3 ? "#c98a10" : "#c9b9a0";
          c.fillRect(pr(x0, giu) + 4, giu1, pr(x1, giu) - pr(x0, giu) - 8, 30);
        }
        for (let q = 0; q < 13; q++) {
          if (q % 7 === 2 || q % 7 === 6 || t < 6 + (g.verso > 0 ? q : 12 - q) * 0.8) continue;
          const x = 960 + (q - 6) * passo, y1 = su + 118, z = Math.min(alto(q), alto(q + 1), 0) * 0.8;
          c.beginPath();
          c.moveTo(pr(x - 40, su), su - 8 + z);
          c.lineTo(pr(x + 40, su), su - 8 + z);
          c.lineTo(pr(x + 40, y1), y1 + z);
          c.lineTo(pr(x - 40, y1), y1 + z);
          c.closePath();
          c.fillStyle = "#1b1624";
          c.fill();
          c.lineWidth = 6;
          c.strokeStyle = "#07040c";
          c.stroke();
          c.fillStyle = "rgba(255,255,255,.2)";
          c.fillRect(pr(x - 28, su), su + 4 + z, 9, 84);
        }
        c.restore();
      }
      const q = g.copia;
      if (q && s.fase === "lotta") {
        const a = q.t < 0 && q.giri === 2 ? (12 + q.t) / 12 : q.giri === 1 && q.t > N.tempi[g.id][q.k].fine - 10 ? (N.tempi[g.id][q.k].fine - q.t) / 10 : 1, f = Object.assign({}, g, { x: q.x, y: 0, vy: 0, verso: q.verso, azione: q.t < 0 ? -1 : q.k, t: Math.max(0, q.t), pose: 0, basso: false, piega: 0, colpito: 0, stordito: 0, andatura: 0, guardia: 0, difesa: 0, inv: 0, rialzo: 0, tenta: 0, senzaOmbra: true, senzaScia: true, vita: 1000 });
        c.save();
        c.globalCompositeOperation = "lighter";
        for (let z = 0; z < 3; z++) {
          const u = ((s.tick + z * 14) % 42) / 42;
          c.beginPath();
          c.ellipse(q.x, N.terra + 4, 70 + 190 * u, 14 + 34 * u, 0, 0, 7);
          c.lineWidth = 9 * (1 - u);
          c.strokeStyle = "rgba(155,140,255," + 0.8 * a * (1 - u) + ")";
          c.stroke();
        }
        c.restore();
        [[-26, 0.16], [26, 0.16], [0, 0.55]].forEach(([dx, al]) => {
          c.save();
          c.globalAlpha = al * a;
          N.figura(c, s, Object.assign({}, f, { x: q.x + dx * (1 + 0.4 * Math.sin(s.tick * 0.2)) }), n);
          c.restore();
        });
      }
    });
    c.globalAlpha = 1;
  };
  // Checco, Controtempo: mentre carica tiene la chitarra davanti. Chi lo colpisce in quel momento (non con la super) sbatte sul manico e si prende subito la risposta.
  N.controtempo = (a, b, h) => {
    if (id(b) !== 58 || b.azione !== 3 || h.k === 4 || b.verso !== -h.dir || b.stordito) return false;
    const via = N.tempi[b.id][3].attive[0][0];
    if (b.t < 3 || b.t >= via) return false;
    b.t = via - 1;
    b.riflesso = 24;
    if (!h.volo && !h.eco && a.azione >= 0) {
      a.azione = -1;
      a.t = 0;
      a.preso = false;
      a.connesso = null;
      a.stordito = Math.max(a.stordito, 9);
    }
    return true;
  };
  // Le figure laterali hanno accessori separati durante l'azione.
  if (N.pronto)
    N.pronto = N.pronto.then(() => {
      for (let i of [43]) {
        let d = N.immagini[ids[i]],
          a = document.createElement("canvas");
        const den = d.posa.width / 256;
        a.width = 256 * den;
        a.height = 320 * den;
        a.lw = 256;
        a.lh = 320;
        let c = a.getContext("2d");
        c.scale(den, den);
        c.drawImage(d.posa, 0, 0, 256, 320);
        c.globalCompositeOperation = "destination-out";
        c.beginPath();
        let contour =
          i === 43
            ? [
                [0, 95],
                [66, 95],
                [80, 91],
                [59, 116],
                [46, 140],
                [42, 160],
                [39, 180],
                [30, 195],
                [21, 207],
                [0, 207]
              ]
            : [
                [162, 102],
                [183, 64],
                [256, 58],
                [256, 141],
                [224, 142],
                [221, 120],
                [204, 117],
                [193, 139],
                [161, 135]
              ];
        contour.forEach(([x, y]) => c.lineTo(x, y));
        c.fill();
        d.posa = a;
      }
    });
  function line(c, col, w, x, y, u, v) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function capelli(c, points) {
    let dist = [0];
    for (let j = 1; j < points.length; j++)
      dist.push(dist[j - 1] + Math.hypot(points[j][0] - points[j - 1][0], points[j][1] - points[j - 1][1]));
    let len = dist[dist.length - 1],
      j = 1;
    c.beginPath();
    points.forEach((p) => c.lineTo(...p));
    c.strokeStyle = "#130d16";
    c.lineJoin = "round";
    c.lineCap = "round";
    c.lineWidth = 28;
    c.stroke();
    for (let v = 0; v < len; v += 13) {
      while (j < dist.length - 1 && dist[j] < v) j++;
      let [x, y] = points[j - 1],
        dx = points[j][0] - x,
        dy = points[j][1] - y,
        q = (v - dist[j - 1]) / (dist[j] - dist[j - 1] || 1);
      c.save();
      c.translate(x + dx * q, y + dy * q);
      c.rotate(Math.atan2(dy, dx));
      c.scale(1, 1.08 - (0.32 * v) / len);
      for (let sign of [-1, 1]) {
        c.save();
        c.translate(sign > 0 ? 6 : 0, sign * 6);
        c.rotate(-sign * 0.54);
        let fill = c.createLinearGradient(0, -10, 0, 10);
        ["#100c16", "#51303a", "#231720", "#0d0a11"].forEach((col, k) => fill.addColorStop(k / 3, col));
        c.fillStyle = fill;
        c.beginPath();
        c.ellipse(0, 0, 17, 10, 0, 0, 2 * pi);
        c.fill();
        for (let z = 0; z < 4; z++) {
          c.beginPath();
          c.moveTo(-14, -1 + z * 2);
          c.quadraticCurveTo(-3, -14 + z * 2, 13, -1 + z);
          c.strokeStyle = z === 1 ? "#bd795c" : "#764641";
          c.lineWidth = z === 1 ? 1.5 : 0.85;
          c.stroke();
        }
        c.restore();
      }
      c.restore();
    }
    let [x, y] = points[j];
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(y - points[j - 1][1], x - points[j - 1][0]));
    for (let m = -11; m <= 11; m++) {
      c.beginPath();
      c.moveTo(-3, m * 0.67);
      c.quadraticCurveTo(29, m * 0.8, 44 + 10 * Math.cos(m), m * 1.7 + 6);
      c.strokeStyle = m % 4 ? "#23141e" : "#995337";
      c.lineWidth = 3;
      c.stroke();
    }
    for (let z = -6; z < 9; z += 5) line(c, z === 4 ? "#ffd88a" : "#c88421", 5, z, -12, z, 12);
    c.restore();
  }
  function treccia(c, g, b, s, front, radice) {
    let k = g.azione,
      t = g.t,
      active = k >= 2,
      pts = [],
      fin = s.fase === "gioia",
      bound = g.connesso != null && k >= 3 && b.stordito;
    let tx = (b.x - g.x) * g.verso,
      ty = b.y + (k === 3 ? 106 : 252);
    let release = k === 4 ? 46 : 47;
    let f = active ? ease((t - 1) / 7) * (1 - ease((t - (k === 2 ? 22 : release)) / 15)) : 0;
    if (fin) {
      t = 143 - s.attesa;
      f = ease(t / 39);
      bound = t >= 39;
    }
    let [x, y] = active ? tip(g, t) : [0, 0];
    if (bound || fin) {
      x = tx;
      y = ty;
    }
    if (!fin && k === 2 && g.preso) {
      x = Math.min(x, tx + 24);
      y = Math.min(y, b.y + 378);
    }
    if (k === 4 && t >= 46 && !fin) {
      x = 242;
      y = 250;
    }
    let rootX = radice ? radice[0] : -89,
      rootY = radice ? radice[1] : 410 + g.y - g.piega * 14;
    c.save();
    c.translate(g.x, N.terra);
    c.scale(g.verso, -1);
    for (let j = 0; j <= 60; j++) {
      let u = j / 60,
        h = Math.sin(pi * u);
      let xx = rootX - u * 126 + Math.sin(s.tick * 0.075 + u * 5) * 22 * u,
        yy = rootY - 263 * u;
      let wx = rootX + (x - rootX) * u - 112 * Math.sin(2 * pi * u) * (1 - cap(x / 725));
      let wy =
        rootY +
        (y - rootY) * u +
        (k === 2 ? 128 * Math.sin(pi * u) * Math.exp(-((u - 0.24) ** 2) / 0.08) : 0) +
        h * ((k === 3 ? 93 : 185) * (1 - cap(x / 970)) + 64 * Math.sin(u * 6 - t * 0.31));
      pts.push([xx + (wx - xx) * f, yy + (wy - yy) * f]);
    }
    if (bound && f > 0.1) {
      let turns = cap((fin ? t - 39 : t - g.connesso) / 12) * f;
      for (let j = 1; j <= 84 * turns; j++) {
        let a = (j / 84) * 4 * pi;
        pts.push([
          x * f + Math.sin(a) * (k === 3 ? 131 : 141) * f,
          y + Math.cos(a) * 16 + j * (k === 3 ? 0.62 : 1.55)
        ]);
      }
    }
    if (front) {
      if (bound && pts.length > 65) {
        for (let j = 60; j < pts.length - 5; j += 42)
          capelli(c, pts.slice(j, Math.min(pts.length, j + 22)));
      }
    } else capelli(c, pts);
    c.restore();
  }
  N.disegnaTreccia = treccia;
  N.intreccio = (c, s) => {
    s.giocatori.forEach((g, n) => {
      if (id(g) === 43 && (g.connesso != null || (s.fase === "gioia" && s.win === n)))
        treccia(c, g, s.giocatori[1 - n], s, true);
    });
  };
  N.accessori = (c, g, b, s, n) => {
    let i = id(g),
      k = g.azione,
      t = g.t;

    if (i === 46) {
      c.save();
      c.translate(g.x, N.terra - g.y + (g.basso ? 95 : 0));
      c.scale(g.verso, 1);
      if (k === 2) {
        for (let z of [-1, 1])
          line(c, "#ffca75", 7, -5, -268, 168, -307 + z * (9 + 6 * Math.cos(t * 0.56)));
      }
      if (g.riflesso) {
        c.fillStyle = "#fff5c3";
        c.font = "italic bold 40px Arial";
        c.scale(g.verso, 1);
        c.fillText("RINVIO!", -75, -522);
      }
      c.restore();
    }
    if (i === 60 && k === 4) {
      // batteria di pentole: cade dal cielo, ogni colpo ne fa saltare una, l'ultimo e' la grancassa
      const att = N.tempi[g.id][4].attive, fine = N.tempi[g.id][4].fine;
      c.save();
      c.translate(g.x + g.verso * 205, N.terra - g.y + 22);
      for (let q = 0; q < 6; q++) {
        const p = [[-128, -196, 60], [128, -206, 60], [-88, -118, 70], [92, -116, 70], [0, -196, 56], [0, -74, 104]][q], f = att[q], u = t - f[0], bot = u >= 0 && u < 9 ? 1 - u / 9 : 0;
        const giu = Math.min(1, Math.max(0, (t - q) / 9)), cade = (1 - giu * giu) * -900, via = Math.max(0, t - fine + 9) / 9;
        c.save();
        c.globalAlpha = 1 - via;
        c.translate(p[0], p[1] + cade + 10 * bot);
        if (q < 2) {
          // coperchi sull'asta: sono i piatti
          c.strokeStyle = "#120a18";
          c.lineWidth = 11;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(0, -p[1] - 4);
          c.stroke();
          c.strokeStyle = "#b9b4bd";
          c.lineWidth = 5;
          c.stroke();
          c.rotate(0.3 * bot * Math.sin(t * 1.9) + (q ? 0.12 : -0.12));
          N.covercio(c, p[2], 0.3);
        } else {
          c.scale(1 + 0.16 * bot, 1 - 0.2 * bot);
          N.oggetto(c, "pentola", 0, p[2]);
        }
        c.restore();
        if (bot) for (let z = 0; z < 2; z++) {
          c.beginPath();
          c.arc(p[0], p[1], p[2] * (0.8 + (u + z * 3) * 0.17), 0, 7);
          c.lineWidth = 12 * bot;
          c.strokeStyle = z ? "rgba(255,255,255," + 0.8 * bot + ")" : "rgba(255,184,74," + bot + ")";
          c.stroke();
        }
      }
      c.restore();
    }
    if (i === 63 && k === 3 && t > 5 && t < 46) {
      // getto di vapore dal pugno: tre sbuffi, uno per colpo
      const att = N.tempi[g.id][3].attive;
      att.forEach((f, j) => {
        for (let q = 0; q < 13; q++) {
          const u = (t - f[0] + 4 - q * 0.45) / 13;
          if (u <= 0 || u >= 1) continue;
          const r = 26 + 92 * u, x = g.x + g.verso * (205 + 470 * (1 - (1 - u) * (1 - u))), y = N.terra - g.y - 318 + (q % 3 - 1) * 66 * u - 40 * u * u + 7 * Math.sin(q * 2.1 + t * 0.4), G = c.createRadialGradient(x, y, 0, x, y, r);
          const a = 0.5 * Math.sin(pi * Math.min(1, u * 1.25 + 0.12)) + 0.08;
          G.addColorStop(0, "rgba(255,255,255," + a + ")"); G.addColorStop(0.55, "rgba(246,240,232," + a * 0.72 + ")"); G.addColorStop(1, "rgba(236,226,216,0)");
          c.fillStyle = G;
          c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        }
      });
    }
    if (i === 65 && k === 2 && t > 4 && t < 34) {
      // sguardo magnetico: un lampo sulle lenti, poi il fascio dorato con le onde che vanno verso l'altro
      const x = g.x + g.verso * 62, y = N.terra - g.y - 366 + (g.piega || 0) * 14, lampo = Math.max(0, 1 - Math.abs(t - 9) / 6), a = Math.min(1, Math.max(0, (t - 9) / 5)) * Math.min(1, Math.max(0, (34 - t) / 8)), L = 600 * Math.min(1, Math.max(0, (t - 8) / 7));
      c.save(); c.translate(x, y); c.scale(g.verso, 1);
      if (L > 1) {
        const G = c.createLinearGradient(0, 0, L, 0); G.addColorStop(0, "rgba(255,214,90," + 0.85 * a + ")"); G.addColorStop(1, "rgba(255,70,110,0)");
        c.fillStyle = G; c.beginPath(); c.moveTo(0, -7); c.lineTo(L, -92); c.lineTo(L, 92); c.lineTo(0, 7); c.closePath(); c.fill();
        for (let q = 0; q < 7; q++) {
          const u = ((t * 0.05 + q / 7) % 1), w = u * L;
          c.globalAlpha = a * (1 - u) * 0.95; c.lineWidth = 9; c.strokeStyle = q % 2 ? "#ff4f78" : "#fff0b4"; c.beginPath(); c.ellipse(w, 0, 10 + 20 * u, 9 + 84 * u, 0, 0, 7); c.stroke();
        }
      }
      if (lampo > 0) { c.globalAlpha = lampo; c.fillStyle = "#fffbe0"; c.rotate(0.3); c.beginPath(); for (let q = 0; q < 8; q++) { const r = q % 2 ? 10 : 78 * lampo; c.lineTo(Math.cos((q * pi) / 4) * r, Math.sin((q * pi) / 4) * r); } c.closePath(); c.fill(); }
      c.restore();
    }
    if (i === 62 && k === 3 && t > 6 && t < 42) {
      // glissando: la scala di tasti che si lascia dietro
      const n = Math.min(9, Math.floor((Math.min(t, 24) - 6) / 1.9)), a = t > 28 ? 1 - (t - 28) / 14 : 1;
      for (let q = 0; q < n; q++) {
        const x = g.x - g.verso * (70 + q * 74), y = N.terra + 14 - 26 * q * (t < 24 ? 0.5 : 0.5 + (t - 24) * 0.05);
        c.save();
        c.globalAlpha = Math.max(0, a * (1 - q * 0.07));
        c.translate(x, y);
        c.rotate(g.verso * (0.1 + 0.05 * Math.sin(t * 0.5 + q)));
        N.tasto(c, 30, 104, q % 3 === 1, ["#ffd52b", "#ff8a3c", "#ff4f7a", "#b45cff", "#4f8dff", "#3ce0d0"][q % 6]);
        c.restore();
      }
    }
    if (i === 59 && k >= 2) {
      // lastre del pavimento che saltano: sotto all'altro, nella super in tutta l'arena a ritmo
      N.tempi[g.id][k].attive.forEach((f, j) => {
        const u = t - f[0];
        if (u < -7 || u > 15) return;
        const largo = k === 4 ? 15 : 7, cx = k === 4 ? 960 : b.x, passo = k === 4 ? 128 : 74;
        for (let q = 0; q < largo; q++) {
          const m = q - (largo - 1) / 2, dopo = u - Math.abs(m) * (k === 4 ? 0.5 : 1), x = cx + m * passo, caso = Math.abs(Math.sin(q * 12.9 + j * 7.7 + k)), forte = k === 4 ? 1 : 1 - Math.abs(m) / 6;
          if (u < 0) {
            // avviso: la polvere balla prima della botta
            c.fillStyle = "rgba(255,240,214," + 0.5 * (1 + u / 8) + ")";
            c.beginPath();
            c.arc(x + 20 * caso, N.terra + 8 - 16 * Math.abs(Math.sin(t * 1.3 + q * 2)), 4 + 4 * caso, 0, 7);
            c.fill();
            continue;
          }
          if (dopo < 0 || dopo > 13) continue;
          const alto = Math.sin((pi * dopo) / 13) * (34 + 62 * caso) * forte, w = passo * 0.46, sotto = 26;
          c.save();
          c.translate(x, N.terra + 26 - alto);
          c.rotate((caso - 0.5) * 0.5 * Math.sin((pi * dopo) / 13));
          c.lineJoin = "round";
          c.lineWidth = 7;
          c.strokeStyle = "#120a18";
          for (const [y, h, tinta] of [[-8, sotto + 8, "#5b4a63"], [-22, 22, j % 2 ? "#d9c7ae" : "#b9a6a0"]]) {
            c.beginPath();
            if (y === -8) { c.moveTo(-w, 0); c.lineTo(w, 0); c.lineTo(w * 0.92, h - 8); c.lineTo(-w * 0.86, h - 4); }
            else { c.moveTo(-w, 0); c.lineTo(-w * 0.72, y); c.lineTo(w * 0.8, y); c.lineTo(w, 0); }
            c.closePath();
            c.stroke();
            c.fillStyle = tinta;
            c.fill();
          }
          c.restore();
        }
      });
    }
    if (i === 58 && g.riflesso) {
      c.save();
      c.translate(g.x, N.terra - g.y);
      c.textAlign = "center";
      c.font = "italic 900 46px NFC,Arial";
      c.lineWidth = 10;
      c.lineJoin = "round";
      c.strokeStyle = "#120a18";
      c.strokeText("CONTROTEMPO!", 0, -540);
      c.fillStyle = "#ffe14a";
      c.fillText("CONTROTEMPO!", 0, -540);
      c.restore();
    }
    if (N.addosso) return;
    if (g.mirino) {
      c.strokeStyle = "#ff253a";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(g.x, 653 - g.y, 65, 0, 7);
      c.stroke();
      line(c, "red", 4, g.x - 89, 653 - g.y, g.x + 89, 653 - g.y);
    }
    if (g.collante || g.cotone || g.te) {
      c.save();
      c.translate(g.x, N.terra - g.y - (g.te ? 360 : 24));
      for (let j = -3; j <= 3; j++) {
        c.fillStyle = g.collante ? "#ffd34d" : g.te ? "#ffdfae85" : "#fff9ef";
        c.beginPath();
        c.ellipse(j * 34, g.te ? -(s.tick + j * 12) % 55 : 0, 39, g.collante ? 13 : 24, 0, 0, 7);
        c.fill();
      }
      c.restore();
    }
  };
})(NFC);
