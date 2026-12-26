(function (N) {
  const luoghi = [
    "Via Canova",
    "Via Jacopo Riccati",
    "Ponte sul canale",
    "Porta San Tomaso",
    "Piazza dei Signori",
    "Fontana delle Tette"
  ];
  let tavola, ultima, grad;
  const sfondi = [],
    old = N.fondale,
    pi = Math.PI,
    cos = Math.cos,
    sin = Math.sin;
  N.treviso = luoghi;
  N.pronto = Promise.all([
    N.pronto,
    ...luoghi.map(
      (name, i) =>
        new Promise((ok, no) => {
          N.scene["tv" + i] = name;
          let img = (sfondi[i] = new Image()),
            src = "scene/tv" + i + "/sfondo.jpg";
          img.onload = ok;
          img.onerror = no;
          img.src = window.NFC_IMAGES ? window.NFC_IMAGES[src] : src;
        })
    )
  ]);
  function dot(c, x, y, r, f, ry = r) {
    c.fillStyle = f;
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, 2 * pi);
    c.fill();
  }
  function str(c, f, w, ...a) {
    c.lineWidth = w;
    c.strokeStyle = f;
    c.beginPath();
    for (let j = 0; j < a.length; j += 2) c.lineTo(a[j], a[j + 1]);
    c.stroke();
  }
  function glow(c, x, y, r, a) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,211,117," + a + ")");
    g.addColorStop(1, "#ffb64100");
    dot(c, x, y, r, g);
  }
  function bici(c, t, h) {
    let x = ((t * 4.8 + 418) % 3600) - 172;
    if (x > 2100) return;
    c.save();
    c.translate(x, h);
    c.scale(0.78, 0.78);
    dot(c, 0, 3, 118, "#210e244d", 10);
    for (let z of [-58, 58]) {
      for (let j = 0; j < 7; j++) {
        let a = t * 0.15 + j * 0.9;
        str(c, "#f8eaca9d", 1, z, -39, z + 38 * cos(a), -39 + 38 * sin(a));
      }
      dot(c, z, -39, 6, "#1c1421");
      c.beginPath();
      c.arc(z, -39, 39, 0, 2 * pi);
      c.lineWidth = 7;
      c.strokeStyle = "#211726";
      c.stroke();
      c.lineWidth = 1.6;
      c.strokeStyle = "#e49e67";
      c.stroke();
    }
    for (let w of [9, 4])
      str(
        c,
        w === 9 ? "#25172a" : "#e05433",
        w,
        -58,
        -39,
        -18,
        -96,
        37,
        -95,
        0,
        -40,
        -58,
        -39,
        0,
        -40,
        -25,
        -115,
        -13,
        -99,
        35,
        -97,
        58,
        -39,
        28,
        -128,
        51,
        -130
      );
    let q = sin(t * 0.15);
    str(c, "#352438", 23, -22, -111, 14, -86 + q * 12, 18 * cos(t * 0.15), -47 + q * 17);
    dot(c, -19, -129, 30, "#a04c2a", 34);
    dot(c, -20, -140, 33, "#315565", 26);
    str(c, "#172235", 16, -10, -148, 22, -118, 46, -129);
    c.drawImage(N.immagini.nfc3.parti[1], -55, -216 + q * 3, 98, 88);
    str(c, "#352238", 8, -42, -114, -82, -120, -106, -144, -139, -129);
    c.restore();
  }
  N.fondale = function (c, s, p) {
    if (!/^tv[0-5]$/.test(s.scena)) return old(c, s, p);
    let i = +s.scena[2],
      im = sfondi[i],
      t = s.tick;
    let span = [1130, 1100, 1040, 1170, 1120, 1020][i],
      end = [376, 351, 365, 363, 363, 350][i],
      h = [777, 764, 771, 794, 773, 792][i];
    let x0 = (1280 - span) / 2 + (s.giocatori[0].x + s.giocatori[1].x - 1920) * 0.023;
    let X = (x) => (((x * 1280) / 1672 - x0) * 1920) / span,
      Y = (y) => (y * h) / end;
    c.save();
    c.lineCap = "round";
    if (ultima !== im) {
      tavola = tavola || document.createElement("canvas");
      tavola.width = Math.ceil((1280 * 1920) / span);
      tavola.height = 1080;
      const ctx = tavola.getContext("2d");
      const d = im.width / 1280;                    // illustrazioni ad alta definizione, misure sempre su 1280
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(im, 0, 0, im.width, end * d, 0, 0, tavola.width, h);
      ctx.drawImage(im, 0, end * d, im.width, im.height - end * d, 0, h, tavola.width, 1080 - h);
      ultima = im;
    }
    c.drawImage(tavola, Math.round((x0 * 1920) / span), 0, 1920, 1080, 0, 0, 1920, 1080);
    if (i === 2) {
      for (let j = 0; j < 93; j++) {
        let y = 255 + ((j * 59) % 95),
          u = (y - 255) / 95,
          x = 838 + (95 + 171 * u) * sin(j * 3.1 + t * 0.011);
        str(
          c,
          j % 4 ? "#ffeabc75" : "#4058707a",
          1 + (j % 3),
          X(x),
          Y(y) + sin(t * 0.08 + j) * 2,
          X(x) + 8 + (j % 31),
          Y(y)
        );
      }
    }
    if (i === 1) {
      for (let j = 0; j < 330; j++) {
        let x = ((((j * 573 + 2100 - t * 2.7) % 2100) + 2100) % 2100) - 80,
          y = (j * 397 + t * (13 + (j % 6))) % 1080;
        str(c, "#beeaff60", 1.7, x, y, x - 5, y + 24);
        if (j < 40) {
          let k = (j * 9 + t) % 34;
          c.beginPath();
          c.ellipse((j * 691) % 1920, 771 + ((j * 743) % 300), k * 0.71, 1 + k * 0.17, 0, 0, 7);
          c.strokeStyle = "rgba(206,232,255," + (0.45 - k * 0.013) + ")";
          c.stroke();
        }
      }
      glow(c, X(142), 188, 141, 0.42 + 0.14 * sin(t * 0.09));
    }
    if (i === 0) bici(c, t, 797);
    if (i === 3 || i === 4 || i === 2) {
      for (let j = 0; j < 6; j++) {
        let x = ((t * 2.3 + 180 * j + 543) % 2450) - 200,
          y = 193 + 67 * sin(0.014 * t + j) + j * 12,
          v = 13 * sin(t * 0.21 + j);
        str(
          c,
          "#201934c9",
          3.3,
          x - 16,
          y - v,
          x - 6,
          y - v * 0.43,
          x,
          y + 3,
          x + 8,
          y - v * 0.65,
          x + 16,
          y - v
        );
      }
    }
    if (i === 3) {
      for (let x of [248, 1443, 546, 1136])
        glow(c, X(x), Y(x === 248 || x === 1443 ? 115 : 235), 112, 0.34 + 0.09 * sin(t * 0.12 + x));
      for (let j = 0; j < 47; j++)
        dot(
          c,
          43 * j + 35 * sin(t * 0.035 + j),
          591 + 133 * cos(j * 7 + 0.02 * t),
          2 + (j % 3),
          "rgba(255,218,101," + (0.35 + 0.32 * sin(j + t * 0.046)) + ")"
        );
    }
    if (i === 4) {
      let x = X(988),
        y = Y(237);
      str(c, "#3b2732", 4, x + 42, y - 23, x, y - 85);
      for (let j = 0; j < 69; j++) {
        let dy = sin(t * 0.103 - j * 0.11) * j * 0.135 + j * 0.1;
        str(
          c,
          ["#327457", "#fcebd3", "#c7362b"][Math.floor(j / 23)],
          2.5,
          x - j,
          y - 82 + dy,
          x - j,
          y - 49 + dy
        );
      }
    }
    if (i === 5) {
      let party =
        s.giocatori.some((g) => g.combo >= 2 || g.azione === 4) || s.fase === "esito" || s.fase === "gioia";
      for (let sign of [-1, 1]) {
        let x = X(840 + sign * 20),
          y = Y(179),
          r = 142 + 14 * sin(0.05 * t);
        for (let j = 0; j < 70; j++) {
          let u = j / 70,
            dx = x + sign * u * r,
            dy = y + u * u * 254 - (party ? 162 : 84) * u * (1 - u);
          let col = party ? (sign > 0 ? "#d52b59" : "#ffd468") : "#aee7fa";
          c.globalAlpha = party ? 0.9 : 0.42;             // acqua: velo trasparente col filo di luce che scorre
          dot(c, dx, dy, 2.6 + u * 3.4, col);
          c.globalAlpha = 0.45 + 0.4 * sin(j * 0.8 - t * 0.34);
          dot(c, dx + sin(j * 0.8 - t * 0.34) * 1.4, dy, 1.1 + u, "#ffffff");
          c.globalAlpha = 1;
          if (j < 24) {
            let a = (t * 0.04 + j * 0.67) % 1;
            dot(c, x + sign * r + sin(j * 2.6) * a * 54, y + 254 - a * (1 - a) * 125, 3 * (1 - a), col);
          }
        }
      }
    }
    if (i !== 1) {
      for (let j = 0; j < 19; j++) {
        let x = ((j * 419 + t * 1.7 + 49 * sin(t * 0.024 + j)) % 2040) - 50,
          y = (j * 251 + t * (0.63 + (j % 5) * 0.21)) % 891;
        c.save();
        c.translate(x, y);
        c.rotate(t * 0.048 + j);
        dot(c, 0, 0, 5 + (j % 6), j % 3 ? "#eb9e3cb8" : "#b48435c2", 2 + 2 * Math.abs(sin(j + t * 0.06)));
        c.restore();
      }
    }
    if (N.cielo && (!N.regia || N.regia.dettaglio > 1)) {
      const lw = (1280 * 1920) / span, lx = (-x0 * 1920) / span;
      N.cielo(c, s.scena, t, lx, 0, lw, (432 * h) / end);
      N.fronde(c, s.scena, t, tavola, lx, 0, lw, 1080, (432 * h) / end);
      N.bagnato(c, s.scena, t, tavola, lx, 0, lw, 1080);
    }
    if (N.pubblico) N.pubblico(c, s, (s.giocatori[0].x + s.giocatori[1].x - 1920) * 0.03);
    if (!grad) {
      grad = c.createLinearGradient(0, 0, 0, 1080);
      [
        [0, "#120d29b0"],
        [0.24, "#1d103324"],
        [0.55, "#240f303f"],
        [0.78, "#1b102738"],
        [1, "#130d28ad"]
      ].forEach(([u, k]) => grad.addColorStop(u, k));
    }
    c.fillStyle = grad;
    c.fillRect(0, 0, 1920, 1080);
    c.restore();
  };
})(NFC);
