/* Oggetti vivi: vapore della teiera, fumo del narghile', formaggio che cola, condensa sul bibitone, tastiera, vino, woofer...
   Le pose non hanno piu' fumo e gocce dipinti (tools/nfc/arte/oggetti-vivi.py): qui si muovono, attaccati all'oggetto.
   cast.js chiama N.vivo dove disegna l'oggetto, gia' nei pixel della posa: 256x320, o 224x384 per i personaggi fino al 35.
   Solo disegno: legge s.tick e non cambia mai lo stato. */
(function (N) {
  "use strict";
  const PI = Math.PI, sin = Math.sin, cos = Math.cos,
    caso = (n) => { const x = sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); },
    cl = (x) => Math.max(0, Math.min(1, x)), liscia = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  // filo di vapore che sale da (0,0): largo in mezzo, sottile in cima, ondeggia dal basso verso l'alto
  function filo(c, t, o) {
    const n = 20, a = [], b = [];
    for (let j = 0; j <= n; j++) {
      const u = j / n, y = -u * o.alto, x = o.va * u * u + o.onda * Math.pow(u, 0.8) * (0.72 * sin(u * 5.4 - t * 0.055 * o.v + o.s) + 0.34 * sin(u * 10.3 - t * 0.083 * o.v + o.s * 2.3)),
        w = o.w * (0.28 + 1.15 * u) * Math.sqrt(1 - u * u * u) * (0.86 + 0.14 * sin(u * 8 - t * 0.07 + o.s));
      a.push([x - w, y]);
      b.push([x + w, y]);
    }
    [[1, o.a * 0.42], [0.62, o.a * 0.5], [0.28, o.a * 0.55]].forEach(([k, alfa]) => {
      const g = c.createLinearGradient(0, 0, 0, -o.alto);
      g.addColorStop(0, "rgba(" + o.col + ",0)");
      g.addColorStop(0.12, "rgba(" + o.col + "," + alfa + ")");
      g.addColorStop(0.55, "rgba(" + o.col + "," + alfa * 0.8 + ")");
      g.addColorStop(1, "rgba(" + o.col + ",0)");
      c.fillStyle = g;
      c.beginPath();
      for (let j = 0; j <= n; j++) { const m = (a[j][0] + b[j][0]) / 2; c.lineTo(m + (a[j][0] - m) * k, a[j][1]); }
      for (let j = n; j >= 0; j--) { const m = (a[j][0] + b[j][0]) / 2; c.lineTo(m + (b[j][0] - m) * k, b[j][1]); }
      c.fill();
    });
  }
  function sbuffo(c, x, y, r, col, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(" + col + "," + a + ")");
    g.addColorStop(0.6, "rgba(" + col + "," + a * 0.45 + ")");
    g.addColorStop(1, "rgba(" + col + ",0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  // da qui in poi le misure sono in pixel della posa anche in orizzontale: r = quanto e' largo un pixel rispetto all'altezza
  const qui = (c, x, y, r, f) => { c.save(); c.translate(x, y); c.scale(1 / r, 1); f(); c.restore(); };
  function lampo(c, r, k) {                               // stellina di riflesso
    c.beginPath();
    for (let j = 0; j < 8; j++) { const a = (j * PI) / 4, q = j % 2 ? r * 0.16 : r; c.lineTo(cos(a) * q, sin(a) * q); }
    c.closePath();
    c.globalAlpha = k;
    c.fillStyle = "#fffdf2";
    c.fill();
  }

  // ---- in mano (si muovono con l'oggetto)
  const MANO = {
    // Ale: la teiera fuma dal beccuccio
    nfc42(c, t, r) {
      qui(c, 253.5, 107.5, r, () => {
        filo(c, t, { alto: 74, onda: 13, w: 8.4, va: 6, v: 1, s: 0.4, a: 1, col: "255,244,226" });
        filo(c, t, { alto: 52, onda: 9, w: 5, va: -6, v: 1.25, s: 2.9, a: 0.8, col: "250,226,206" });
      });
      qui(c, 214, 92, r, () => filo(c, t, { alto: 20, onda: 3.4, w: 2, va: 2, v: 1.3, s: 5, a: 0.55, col: "255,244,226" }));       // un filo dal coperchio
    },
    // Gizem: brace che respirano e fumo dal braciere, ogni tanto uno sbuffo piu' grosso
    nfc39(c, t, r) {
      const respiro = 0.5 + 0.5 * sin(t * 0.045);
      qui(c, 214, 50, r, () => {
        filo(c, t, { alto: 78, onda: 12, w: 9, va: 9, v: 0.8, s: 1.2, a: 0.95, col: "236,232,242" });
        filo(c, t, { alto: 56, onda: 9, w: 5, va: -9, v: 1, s: 4.1, a: 0.8, col: "214,220,236" });
        for (let j = 0; j < 4; j++) { const u = (t / 130 + j / 4) % 1; sbuffo(c, 13 * sin(u * 4 + j * 2.1) * u, -8 - 62 * u, 4 + 11 * u, "232,230,242", 0.4 * sin(PI * u)); }
        c.fillStyle = "#2a1310";
        [[-5.6, 0.2, 3.6], [0.4, -1.4, 4.2], [6, 0.3, 3.4]].forEach(([x, y, q], j) => {
          c.beginPath(); c.ellipse(x, y, q, q * 0.74, 0, 0, 7); c.fill();
          c.save(); c.globalAlpha = 0.6 + 0.4 * sin(t * 0.06 + j * 1.9); c.fillStyle = j === 1 ? "#ff7a1c" : "#f0501a"; c.beginPath(); c.ellipse(x + 0.3, y - 0.3, q * 0.7, q * 0.46, 0, 0, 7); c.fill(); c.restore();
        });
        c.globalCompositeOperation = "lighter";
        sbuffo(c, 0, -1, 13, "255,110,30", 0.16 + 0.2 * respiro);
      });
    },
    // Sergio: il taleggio fila. La colata si allunga, fa la goccia, la goccia si stacca e il filo risale
    nfc48(c, t, r) {
      colata(c, r, 214.5, 178, 5.4, 12, 34, t, 210);
      colata(c, r, 224.5, 175, 3.4, 7, 15, t + 95, 170);
      // riflessi che scendono sulla pasta fusa
      c.save();
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < 3; j++) {
        const u = (t / 150 + j / 3) % 1, x = 224 - 9 * u * u + (j - 1) * 3.5, y = 146 + 32 * u;
        c.globalAlpha = 0.34 * sin(PI * u);
        c.fillStyle = "#fff0a8";
        c.beginPath();
        c.ellipse(x, y, 1.7, 5.4, 0.22, 0, 7);
        c.fill();
      }
      c.restore();
    },
    // Leti: condensa sul bibitone. Le gocce si gonfiano, poi una alla volta scivolano giu' lasciando la riga
    nfc41(c, t, r) {
      for (let j = 0; j < 11; j++) goccia(c, r, 203 + 32 * caso(j * 3 + 1), 86 + 78 * caso(j * 5 + 2), 1.1 + 0.9 * caso(j + 9), 0.8);
      for (let j = 0; j < 4; j++) {
        const giro = 260 + 40 * j, k = Math.floor((t + j * 83) / giro), u = ((t + j * 83) % giro) / giro, x = 205 + 28 * caso(k * 7 + j * 13), y0 = 84 + 20 * caso(k * 3 + j), corsa = 58 + 16 * caso(k + j * 5);
        const v = liscia((u - 0.4) / 0.42), y = y0 + corsa * v + 1.2 * sin(v * 26) * (v < 1 ? 1 : 0), q = 0.7 + 1.7 * cl(u / 0.35), via = cl((1 - u) / 0.12);
        if (v > 0.02) {
          const g = c.createLinearGradient(0, y0, 0, y);
          g.addColorStop(0, "rgba(255,255,255,0)");
          g.addColorStop(1, "rgba(255,255,255," + 0.34 * via + ")");
          c.fillStyle = g;
          c.fillRect(x - 0.6 / r, y0, 1.2 / r, y - y0);
        }
        goccia(c, r, x + 0.5 * sin(v * 19), y, q, via);
      }
      // aria fredda che scende dal coperchio
      c.save();
      for (let j = 0; j < 3; j++) { const u = (t / 190 + j / 3) % 1; qui(c, 214 + 9 * (j - 1), 84 + 26 * u, r, () => sbuffo(c, 0, 0, 5 + 5 * u, "255,246,250", 0.17 * sin(PI * u))); }
      c.restore();
    },
    // Giulio: un riflesso corre sul battipenna e sui tasti, le corde vibrano
    nfc46(c, t, r) {
      const u = (t % 260) / 90;
      c.save();
      if (u < 1) {
        c.beginPath();
        [[126, 166], [134, 175], [141, 177], [144, 180], [151, 184], [160, 180], [164, 174], [161, 190], [148, 196], [137, 202], [126, 226], [116, 237], [111, 233], [112, 210], [118, 200], [125, 190]].forEach((p) => c.lineTo(p[0], p[1]));
        c.clip();
        c.globalCompositeOperation = "lighter";
        const x = 100 + 80 * u, g = c.createLinearGradient(x - 9, 0, x + 9, 7);
        g.addColorStop(0, "rgba(190,205,235,0)");
        g.addColorStop(0.5, "rgba(190,205,235," + 0.42 * sin(PI * u) + ")");
        g.addColorStop(1, "rgba(190,205,235,0)");
        c.fillStyle = g;
        c.fillRect(100, 150, 80, 95);
      }
      c.restore();
      c.save();
      c.strokeStyle = "rgba(255,250,225,.5)";
      c.lineWidth = 0.45;
      for (let j = 0; j < 4; j++) {
        const b = 0.9 * sin(t * 0.9 + j * 1.7) * (0.35 + 0.65 * Math.abs(sin(t * 0.021 + j)));
        c.beginPath();
        c.moveTo(136.5 + j * 1.9, 161 + j * 2.3);
        c.quadraticCurveTo(165 + j + b, 127 + j * 1.6 + b, 194 + j * 1.2, 92 + j * 1.6);
        c.stroke();
      }
      c.restore();
      const l = (t + 40) % 330;
      if (l < 26) qui(c, 236, 52, r, () => lampo(c, 6.5 * sin((PI * l) / 26), 0.95));
    },
    // Cesare: l'onda di luce passa sulla tastiera, il mouse respira
    nfc38(c, t, r) {
      c.save();
      c.beginPath();
      [[137, 143], [217, 93], [235, 122], [164, 167]].forEach((p) => c.lineTo(p[0], p[1]));
      c.clip();
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < 2; j++) {
        const u = ((t / 110 + j / 2) % 1) * 1.5 - 0.25, x = 137 + 90 * u, y = 156 - 50 * u, g = c.createLinearGradient(x - 11, y + 6, x + 11, y - 6), q = "hsla(" + Math.round((t * 1.4 + j * 150) % 360) + ",100%,62%,";
        g.addColorStop(0, q + "0)");
        g.addColorStop(0.5, q + ".5)");
        g.addColorStop(1, q + "0)");
        c.fillStyle = g;
        c.fillRect(130, 86, 112, 88);
      }
      c.restore();
    },
    // DJ: le spie del mixer vanno a tempo
    nfc26(c, t) {
      const L = [[137, 201, "#ff4fc0"], [149, 197, "#6affef"], [127, 204, "#ffe24a"], [164, 206, "#ff4fc0"], [151, 216, "#ff4fc0"], [139, 214, "#6affef"], [163, 228, "#ff7ad2"], [175, 230, "#6affef"], [204, 232, "#ff3b3b"]];
      c.save();
      c.globalCompositeOperation = "lighter";
      L.forEach((q, j) => {
        const b = Math.floor(t / 14), k = caso(b * 3 + j) > 0.45 ? 1 - ((t % 14) / 14) * 0.6 : 0.12;
        c.globalAlpha = k;
        c.fillStyle = q[2];
        c.beginPath();
        c.ellipse(q[0], q[1], 1.7, 1.4, 0, 0, 7);
        c.fill();
        c.globalAlpha = k * 0.28;
        c.beginPath();
        c.ellipse(q[0], q[1], 4.6, 4, 0, 0, 7);
        c.fill();
      });
      c.restore();
    },
    // Mario: il vino dondola nel calice
    nfc9(c, t, r) {
      const a = 1.7 * sin(t * 0.047) + 0.5 * sin(t * 0.11), y = 98.6;
      c.save();
      c.beginPath();
      c.moveTo(172.6, 90); c.lineTo(204.6, 90); c.quadraticCurveTo(207, 98, 205, 106); c.lineTo(173, 106); c.quadraticCurveTo(170.6, 98, 172.6, 90);
      c.clip();
      c.fillStyle = "#c9b9ae";                           // il vetro dove il vino si abbassa
      c.fillRect(172, y - 3, 34, 3.4);
      c.fillStyle = "#6d0c1c";
      c.beginPath();
      c.moveTo(170, y + a); c.quadraticCurveTo(188, y - a * 0.4, 208, y - a); c.lineTo(208, y + 4); c.lineTo(170, y + 4);
      c.fill();
      c.strokeStyle = "rgba(230,90,100,.75)";
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(170, y + a); c.quadraticCurveTo(188, y - a * 0.4, 208, y - a);
      c.stroke();
      c.strokeStyle = "rgba(255,255,255,.55)";           // i riflessi del vetro restano davanti
      c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(178, 92); c.lineTo(177.4, 104); c.moveTo(199, 92); c.lineTo(199.6, 102); c.stroke();
      c.restore();
    },
    // Walter: la pallina d'acciaio luccica
    nfc14(c, t, r) {
      const a = t * 0.02, l = t % 170;
      qui(c, 200 + 3.4 * cos(a), 113 + 2 * sin(a), r, () => sbuffo(c, 0, 0, 6.5, "255,255,255", 0.5));
      if (l < 24) qui(c, 192, 106, r, () => lampo(c, 8.5 * sin((PI * l) / 24), 0.95));
    },
    // Betta: il phon soffia
    nfc20(c, t, r) {
      qui(c, 220, 122, r, () => {
        c.rotate(-0.1);
        c.lineCap = "round";
        for (let j = 0; j < 5; j++) {
          const u = (t / 46 + j / 5) % 1, y = (j - 2) * 3.6;
          c.strokeStyle = "rgba(255,240,248," + 0.55 * sin(PI * u) + ")";
          c.lineWidth = 1.3;
          c.beginPath();
          for (let k = 0; k <= 6; k++) { const x = 3 + 34 * u + k * 3; c.lineTo(x, y * (1 + x / 40) + 1.5 * sin(x * 0.32 - t * 0.2 + j)); }
          c.stroke();
        }
      });
    },
    // Ambra: la lente cattura la luce
    nfc40(c, t, r) {
      const l = (t + 60) % 230;
      qui(c, 238, 62, r, () => sbuffo(c, 0, 0, 9, "110,240,235", 0.22 + 0.16 * sin(t * 0.05)));
      if (l < 30) qui(c, 240, 57, r, () => lampo(c, 9 * sin((PI * l) / 30), 0.95));
    },
    // El Paron: la spia del telefonino
    nfc30(c, t, r) { if (t % 70 < 34) qui(c, 197, 98, r, () => { c.globalCompositeOperation = "lighter"; sbuffo(c, 0, 0, 5, "120,255,120", 0.75); }); }
  };
  // ---- addosso (stanno col busto)
  const BUSTO = {
    // Mamma Polenta: la polenta fuma e fa le bolle
    nfc23(c, t, r) {
      for (let j = 0; j < 4; j++) {
        const u = ((t + j * 41) % 120) / 120, k = Math.floor((t + j * 41) / 120), x = 146 + 46 * caso(k * 5 + j), y = 189 + 9 * caso(k * 3 + j * 7), q = 2 + 2.6 * liscia(u / 0.7);
        qui(c, x, y, r, () => {
          if (u < 0.74) {
            c.fillStyle = "#ffd23a"; c.beginPath(); c.ellipse(0, 0, q, q * 0.72, 0, PI, 0); c.ellipse(0, 0, q, q * 0.3, 0, 0, PI); c.fill();
            c.strokeStyle = "rgba(170,95,10,.6)"; c.lineWidth = 0.6; c.stroke();
            c.fillStyle = "rgba(255,255,235,.9)"; c.beginPath(); c.ellipse(-q * 0.35, -q * 0.36, q * 0.22, q * 0.14, -0.5, 0, 7); c.fill();
          } else {
            c.strokeStyle = "rgba(170,95,10," + 0.7 * (1 - (u - 0.74) / 0.26) + ")"; c.lineWidth = 0.7;
            c.beginPath(); c.ellipse(0, 0, q * (1 + (u - 0.74) * 2), q * 0.34 * (1 + (u - 0.74) * 2), 0, 0, 7); c.stroke();
          }
        });
      }
      [[150, 0.3], [172, 2.7], [192, 5]].forEach(([x, s], j) => qui(c, x, 189, r, () => filo(c, t, { alto: 44 + 8 * (j % 2), onda: 6, w: 4.4, va: 4 - 3 * j, v: 0.9 + 0.15 * j, s, a: 0.7, col: "255,246,222" })));
    },
    // Gigi: il woofer pompa
    nfc25(c, t, r, im) {
      const b = Math.pow(Math.max(0, cos((t * PI) / 26)), 3), q = 1 + 0.075 * b, D = im ? im.width / 224 : 0;
      if (!D) return;
      c.save();
      c.translate(97, 207);
      c.scale(1 / r, 1);
      c.beginPath();
      c.arc(0, 0, 20.5, 0, 7);
      c.clip();
      c.scale(r * q, q);
      c.drawImage(im, (97 - 21 / r) * D, 186 * D, (42 / r) * D, 42 * D, -21 / r, -21, 42 / r, 42);
      c.restore();
      qui(c, 97, 207, r, () => { c.globalCompositeOperation = "lighter"; sbuffo(c, 0, 0, 21, "255,190,60", 0.2 * b); });
    },
    // DJ: l'onda sulla maglietta si muove
    nfc26(c, t) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "#e23cf0";
      for (let j = 0; j < 15; j++) {
        const h = (2 + 11 * Math.pow(sin((j + 0.5) / 15 * PI), 1.3) * (0.45 + 0.55 * caso(j * 7))) * (0.35 + 0.65 * Math.abs(sin(t * 0.13 + j * 1.3) * cos(t * 0.047 + j * 0.6)));
        c.globalAlpha = 0.62;
        c.fillRect(104 + j * 2.6, 170.5 - h, 1.5, h * 2);
      }
      c.restore();
    },
    // Plotterone: le spie del pannello
    nfc31(c, t) {
      c.save();
      c.globalCompositeOperation = "lighter";
      [[129.5, "#bfe3ff"], [135.5, "#5fa8ff"], [141.5, "#ffb52e"], [147.5, "#ffb52e"], [154, "#ff7a1c"], [163, "#ff9a2e"], [171, "#ff3a2a"]].forEach(([x, col], j) => {
        const k = caso(Math.floor(t / 17 + j * 0.37) * 5 + j) > 0.4 ? 0.85 : 0.1;
        c.globalAlpha = k * 0.75; c.fillStyle = col; c.fillRect(x - 2, 147, 4, 4);
        c.globalAlpha = k * 0.22; c.fillRect(x - 4, 145, 8, 8);
      });
      c.restore();
    }
  };
  function goccia(c, r, x, y, q, a) {
    qui(c, x, y, r, () => {
      c.globalAlpha *= a;
      c.fillStyle = "rgba(120,10,60,.55)"; c.beginPath(); c.ellipse(0.25, 0.4, q * 0.92, q * 1.16, 0, 0, 7); c.fill();
      c.fillStyle = "rgba(255,214,232,.62)"; c.beginPath(); c.ellipse(0, 0, q * 0.82, q * 1.02, 0, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-q * 0.26, -q * 0.36, q * 0.3, q * 0.38, 0, 0, 7); c.fill();
    });
  }
  // un filo di formaggio da (x,y): largo w, corto da a lungo a+b, un ciclo ogni "giro" tick
  function colata(c, r, x, y, w, corto, lungo, t, giro) {
    const u = (t % giro) / giro, cade = 0.76, tira = u < cade ? liscia(u / cade) : 1 - liscia((u - cade) / 0.1) * 1.0 + 0.1 * sin((u - cade) * 60) * Math.exp(-(u - cade) * 26),
      l = corto + lungo * tira, collo = w * (0.62 - 0.4 * tira), palla = w * (0.5 + 0.34 * tira) * (u < cade ? 1 : 0.62), dondola = 1.1 * sin(t * 0.05 + x) * tira;
    qui(c, x, y, r, () => {
      const forma = (g) => {
        const q = w + g, k = collo + g, p = palla + g, d = dondola;
        c.beginPath();
        c.moveTo(-q, -2);
        c.quadraticCurveTo(0, -7, q, -2);
        c.moveTo(-q, -2);
        c.bezierCurveTo(-q, 5, -k, l * 0.22 + 3, d - k, l * 0.62);
        c.bezierCurveTo(d - k, l * 0.8, d - p, l - p * 1.3, d - p, l);
        c.arc(d, l, p, PI, 0, true);
        c.bezierCurveTo(d + p, l - p * 1.3, d + k, l * 0.8, d + k, l * 0.62);
        c.bezierCurveTo(k, l * 0.22 + 3, q, 5, q, -2);
        c.closePath();
      };
      c.save();                                           // il contorno comincia dove il filo esce dalla forma
      c.beginPath();
      c.rect(-40, 2.5, 80, 200);
      c.clip();
      forma(0.8);
      c.fillStyle = "#a8661a";
      c.fill();
      c.restore();
      forma(0);
      const g = c.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, "#e9a22e");
      g.addColorStop(0.38, "#ffe58c");
      g.addColorStop(0.62, "#fbcb52");
      g.addColorStop(1, "#d98a22");
      c.fillStyle = g;
      c.fill();
      const alto = c.createLinearGradient(0, -4, 0, 9);  // in cima ha il colore della pasta fusa
      alto.addColorStop(0, "rgba(247,222,120,1)");
      alto.addColorStop(0.4, "rgba(247,222,120,.85)");
      alto.addColorStop(1, "rgba(247,222,120,0)");
      c.fillStyle = alto;
      c.fill();
      c.fillStyle = "rgba(255,253,225,.85)";
      c.beginPath();
      c.ellipse(dondola - palla * 0.32, l - palla * 0.2, palla * 0.24, palla * 0.42, 0.2, 0, 7);
      c.fill();
      if (u >= cade) {                                    // la goccia che si e' staccata cade e si allunga
        const v = (u - cade) * giro, yy = corto + lungo + 0.16 * v * v, a = cl(1 - (yy - 84) / 26), p = w * 0.72;
        if (a > 0) {
          c.globalAlpha *= a;
          c.fillStyle = "#a8661a"; c.beginPath(); c.moveTo(0, yy - p * 2.7); c.quadraticCurveTo(p + 0.8, yy - p * 0.6, p + 0.7, yy); c.arc(0, yy, p + 0.7, 0, PI); c.quadraticCurveTo(-p - 0.8, yy - p * 0.6, 0, yy - p * 2.7); c.fill();
          c.fillStyle = "#ffd460"; c.beginPath(); c.moveTo(0, yy - p * 2.2); c.quadraticCurveTo(p, yy - p * 0.6, p, yy); c.arc(0, yy, p, 0, PI); c.quadraticCurveTo(-p, yy - p * 0.6, 0, yy - p * 2.2); c.fill();
          c.fillStyle = "rgba(255,253,225,.85)"; c.beginPath(); c.arc(-p * 0.3, yy - p * 0.1, p * 0.24, 0, 7); c.fill();
        }
      }
    });
  }
  // c e' gia' nei pixel della posa; r = larghezza vera di un pixel rispetto all'altezza
  N.vivo = function (c, id, t, r, busto, im) {
    const f = (busto ? BUSTO : MANO)[id];
    if (!f) return;
    c.save();
    f(c, t, r, im);
    c.restore();
  };
  N.vivo.mano = MANO;
  N.vivo.busto = BUSTO;
})(window.NFC);
