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
      qui(c, 250, 106, r, () => {
        filo(c, t, { alto: 74, onda: 13, w: 8.4, va: 6, v: 1, s: 0.4, a: 1, col: "255,244,226" });
        filo(c, t, { alto: 52, onda: 9, w: 5, va: -6, v: 1.25, s: 2.9, a: 0.8, col: "250,226,206" });
      });
      qui(c, 212, 90, r, () => filo(c, t, { alto: 20, onda: 3.4, w: 2, va: 2, v: 1.3, s: 5, a: 0.55, col: "255,244,226" }));       // un filo dal coperchio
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
        [[144, 154], [156, 158], [162, 168], [174, 166], [168, 174], [157, 186], [149, 200], [144, 214], [137, 214], [134, 202], [132, 190], [138, 184], [144, 178], [144, 166]].forEach((p) => c.lineTo(p[0], p[1]));
        c.clip();
        c.globalCompositeOperation = "lighter";
        const x = 122 + 62 * u, g = c.createLinearGradient(x - 9, 0, x + 9, 7);
        g.addColorStop(0, "rgba(190,205,235,0)");
        g.addColorStop(0.5, "rgba(190,205,235," + 0.42 * sin(PI * u) + ")");
        g.addColorStop(1, "rgba(190,205,235,0)");
        c.fillStyle = g;
        c.fillRect(110, 146, 80, 75);
      }
      c.restore();
      c.save();
      c.strokeStyle = "rgba(255,250,225,.5)";
      c.lineWidth = 0.45;
      for (let j = 0; j < 4; j++) {
        const b = 0.9 * sin(t * 0.9 + j * 1.7) * (0.35 + 0.65 * Math.abs(sin(t * 0.021 + j)));
        c.beginPath();
        c.moveTo(151 + j * 1.9, 148 + j * 2.3);
        c.quadraticCurveTo(175 + j * 1.7 + b, 122.5 + j * 2.1 + b, 198.5 + j * 1.6, 97.5 + j * 2);
        c.stroke();
      }
      c.restore();
      const l = (t + 40) % 330;
      if (l < 26) qui(c, 243, 60, r, () => lampo(c, 6.5 * sin((PI * l) / 26), 0.95));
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
  // ---- occhi: angolo dietro, angolo davanti, un punto del bordo alto, uno del bordo basso (pixel della posa) e colore della palpebra
  const OCCHI = {
    nfc3: [126.2, 76.7, 137.5, 79.6, 131.1, 75.4, 131.8, 81.5, "#835027"],
    nfc4: [111.6, 71.8, 127.5, 73.6, 120.3, 69, 122.2, 76.4, "#a06c45"],
    nfc5: [125.5, 59.7, 138.9, 61.7, 131.2, 57.1, 133.2, 63, "#88502a"],
    nfc6: [112.4, 73.5, 124.2, 72.7, 119.1, 70.8, 119.5, 75.4, "#9f6031"],
    nfc7: [140.2, 52.7, 152.5, 55.8, 144.5, 50.6, 146.8, 56.5, "#6f3c1c"],
    nfc8: [139.7, 45.5, 151.8, 47.5, 144.7, 44, 146.2, 49.2, "#935625"],
    nfc9: [114.7, 44.7, 125.8, 45.2, 120.5, 41.5, 121.2, 46.4, "#975e30"],
    nfc10: [128.5, 74.2, 140.2, 75.5, 133.5, 71.8, 134.6, 77, "#8f582d"],
    nfc11: [124.7, 84.7, 139.1, 85.6, 131.2, 82.4, 131.6, 87.3, "#9a5b2f"],
    nfc12: [121.1, 53.2, 134, 55, 127.6, 51, 129.2, 55.8, "#8a502b"],
    nfc13: [131.6, 76.4, 142.8, 78.2, 137.5, 74.1, 138.6, 79, "#633718"],
    nfc14: [123.7, 71.4, 134.9, 73.8, 129.2, 69.7, 129.6, 75, "#8e532f"],
    nfc15: [122.2, 73.4, 138.9, 78.5, 128.5, 72, 129.7, 80.2, "#a76534"],
    nfc16: [130.1, 79.5, 145.5, 83.5, 136.7, 78.2, 138.2, 85.5, "#935727"],
    nfc17: [121.2, 77.5, 133.7, 81.5, 127.2, 76.2, 127.6, 82.7, "#95572a"],
    nfc18: [128.2, 76.5, 145, 81.5, 135.1, 75, 136.2, 82.5, "#915226"],
    nfc19: [120.8, 69.2, 136.5, 74.2, 127.3, 67.6, 128.1, 74.7, "#ae5333"],
    nfc20: [122.3, 71.3, 137.3, 76.7, 129.1, 69.9, 130.2, 77.2, "#ae4936"],
    nfc21: [130.5, 84.8, 140.8, 87.5, 135.5, 83.2, 135.8, 89.5, "#9b5326"],
    nfc22: [124.6, 69.8, 139.6, 75.2, 131.1, 68.2, 131.1, 76.2, "#a35832"],
    nfc23: [120.9, 81.7, 135.9, 86.3, 127.1, 80.2, 127.5, 87.6, "#b05b39"],
    nfc24: [130.4, 80.2, 150.4, 81.3, 140.2, 78.8, 140.2, 86.2, "#9a5966"],
    nfc27: [130.2, 74.4, 143.9, 76.1, 135.5, 71.9, 137, 77.8, "#904e1d"],
    nfc28: [116.5, 72.5, 129, 74.8, 121.1, 70.4, 123, 76.2, "#b1743f"],
    nfc29: [123.2, 59.9, 136.4, 62.2, 128.8, 57.8, 130.7, 63.5, "#975a2e"],
    nfc30: [114.6, 71.2, 127.5, 72.4, 121.2, 69.2, 122.4, 74.5, "#96502e"],
    nfc32: [117.9, 52.2, 129.2, 54.3, 122.7, 50.7, 123.8, 56.4, "#8f4f1c"],
    nfc34: [137.5, 61, 149.1, 63.5, 142.5, 59.2, 143.6, 64.2, "#9a5927"],
    nfc36: [156.7, 47.4, 168.4, 49.1, 163.5, 44.5, 163.1, 50, "#be794b"],
    nfc37: [146.9, 55.6, 159.7, 55.9, 154.7, 52.8, 153.8, 56.5, "#c0705a"], gior2: [176.3, 54.3, 182.8, 53.9, 180.5, 52.6, 180, 55.3, "#b0644a"],
    nfc38: [157.8, 37.8, 168.2, 39, 162.4, 35.5, 163.5, 42.6, "#b5774b"],
    nfc39: [150.9, 51.1, 166.8, 56.8, 158.6, 49.5, 157.1, 57, "#c68960"],
    nfc40: [149.6, 40.2, 166, 44.8, 157.8, 38.4, 157, 45.5, "#c38054"],
    nfc41: [147.8, 50.7, 159.1, 54.2, 153.2, 47.5, 152.6, 54.9, "#d8905c"],
    nfc42: [136.4, 53.2, 149.5, 54.3, 144.5, 50.4, 144, 54.7, "#c07a48"], ale2: [162, 52.5, 167.4, 50.4, 165.3, 49.5, 165.1, 53.3, "#b87040"],
    nfc43: [152.5, 33.7, 167.2, 37.5, 158.7, 30.8, 159.5, 38.1, "#a76338"],
    nfc44: [143.9, 49.3, 159.7, 52.8, 151.1, 45.9, 151.8, 52.9, "#c17c4d"],
    nfc45: [147.8, 51.2, 158.5, 50.8, 152.8, 46.8, 152.8, 54.7, "#cf9973"],
    nfc46: [151, 45.3, 159.8, 47.8, 156.9, 44.5, 156, 48.1, "#b4683a"],
    nfc47: [126.2, 42.2, 138.5, 45.4, 131.7, 39.8, 132.9, 44.7, "#b87848"], lim2: [150, 43.2, 152.1, 44.4, 151.3, 42.3, 151.2, 44.6, "#a8683c"],
    nfc48: [135.2, 45, 149.8, 45.2, 139.7, 42.4, 140.1, 45.8, "#b06f3b"],
    nfc49: [118, 63.2, 126.2, 63.6, 122.4, 60.8, 122, 66.2, "#a8683a"], ludo2: [137, 62.4, 140.8, 64, 138.8, 60.9, 138.4, 65.6, "#8f5630"],
    nfc50: [121.5, 45.4, 129, 47, 125.5, 41.9, 125, 47.8, "#b4672f"],
    nfc51: [116.6, 44.6, 124.3, 45, 120, 42.2, 120.5, 46.2, "#a8653c"], gian2: [133.4, 43.6, 139.5, 43.1, 136.5, 41, 136.5, 45, "#a8653c"],
    nfc52: [111.2, 41.4, 120.8, 43.7, 116, 39.4, 116.6, 44.2, "#b06f40"], laura2: [127.2, 41, 131, 43, 129, 39.4, 129.5, 43.8, "#9a5e36"],
    nfc53: [121.4, 42.3, 129, 44, 125.5, 40.3, 125.4, 45.4, "#b0713c"],
    nfc54: [151.4, 55.2, 157, 56, 154.2, 53.5, 154, 57, "#b0683c"],
    nfc55: [124.6, 59.6, 130, 61.6, 127.8, 57.9, 127, 62.6, "#9a5630"],
    nfc56: [169.4, 80.6, 181.6, 85.8, 175.8, 76.8, 174.2, 86.6, "#b4683a"],
    nfc56b: [156.4, 88.1, 168.6, 93.3, 162.8, 84.3, 161.2, 94.1, "#b4683a"],
    nfc57: [203.4, 71.8, 217, 77.6, 211.4, 68.6, 209.6, 76.4, "#b07238"],
    nfc62: [135.4, 84.2, 142.8, 84.4, 139, 82, 139.4, 86.2, "#a06a42"], nfc63: [142, 95.2, 149.8, 94.4, 146.2, 92.2, 146.4, 97.4, "#a86a3a"], andrea2: [157.4, 91.9, 162.2, 91.2, 160.2, 89, 160, 93, "#a86a3a"],
    nfc60: [117, 90.2, 124.6, 90.4, 121, 88.2, 121.2, 92, "#a8764e"],
    nfc59: [122.8, 73, 134.6, 73.6, 128.8, 70.4, 128.8, 75.6, "#a8683f"],
    nfc58: [139.6, 82.2, 146, 83.4, 143, 80.2, 142.6, 84.4, "#b0643a"], rosa2: [152.8, 81, 156.2, 83, 154.6, 79.6, 154.4, 83.6, "#a05a34"],
    "01-nane": [229, 140, 261, 150, 245, 134.5, 244, 157, "#a8683a"],
    "02-bepi": [224, 188, 270, 201, 247, 185, 248, 206, "#8f4a2a"],
    bepi2: [326, 201, 352, 189, 338, 186, 341, 205, "#8f4a2a"]
  };
  // la lente del monocolo di nfc4 passa davanti all'occhio: li' la palpebra non si disegna
  const LENTI = { nfc4: [[115.6, 68], [117.9, 68], [118.4, 82], [116, 82]] };
  const ACCESI = { nfc65: [170.5, 84.8, 6, "255,60,20"], nfc65b: [170.5, 84.8, 6, "255,60,20"], nfc64: [162.3, 126.8, 6, "255,40,20"], nfc64b: [162.3, 126.8, 6, "255,40,20"], nfc31: [137.5, 46.5, 8, "255,70,20"], nfc33: [117.5, 60, 10, "190,255,240"], nfc35: [148.5, 67, 9, "170,255,60"] };
  const scurisci = (col, k) => "rgb(" + [1, 3, 5].map((j) => Math.round(parseInt(col.substr(j, 2), 16) * k)).join(",") + ")";
  // quanto e' chiuso l'occhio al tick t: un battito ogni due-tre secondi, ogni tanto doppio. Ognuno ha i suoi tempi.
  function battito(t, seme) {
    const G = 168, k = Math.floor((t + seme * 61) / G), u = (t + seme * 61) - k * G - 30 - 110 * caso(k * 3.7 + seme), uno = (v) => (v < 0 || v > 12 ? 0 : v < 4 ? liscia(v / 4) : v < 7 ? 1 : 1 - liscia((v - 7) / 5));
    return Math.max(uno(u), caso(k * 5.3 + seme) > 0.72 ? uno(u - 15) : 0);
  }
  function palpebra(c, o, q, r) {                         // scende dal bordo alto a quello basso, con le ciglia sul filo
    const [ax, ay, bx, by, sx, sy, gx, gy, col] = o, mx = (ax + bx) / 2, my = (ay + by) / 2,
      s = [2 * sx - mx, 2 * sy - my], g = [2 * gx - mx, 2 * gy - my], f = [s[0] + (g[0] - s[0]) * q, s[1] + (g[1] - s[1]) * q];
    const alto = Math.min(ay, by, sy) - 0.6, basso = Math.max(gy, sy + 1), tinta = c.createLinearGradient(0, alto, 0, basso);
    tinta.addColorStop(0, scurisci(col, 0.5));
    tinta.addColorStop(0.35, scurisci(col, 0.8));
    tinta.addColorStop(0.75, col);
    tinta.addColorStop(1, scurisci(col, 0.86));
    c.beginPath();
    c.moveTo(ax - 0.5, ay);
    c.quadraticCurveTo(s[0], s[1] - 0.8, bx + 0.5, by);
    c.quadraticCurveTo(f[0], f[1], ax - 0.5, ay);
    c.fillStyle = tinta;
    c.fill();
    c.beginPath();
    c.moveTo(ax - 0.9, ay - 0.1);
    c.quadraticCurveTo(f[0], f[1], bx + 0.7, by);
    c.lineWidth = (bx - ax) * 0.085;
    c.lineCap = "round";
    c.strokeStyle = "#160a08";
    c.stroke();
  }
  // stretti = 1 quando prende un colpo o e' a terra. Nei pixel della posa, attaccato alla testa.
  N.occhi = function (c, id, t, stretti, r) {
    const acceso = ACCESI[id];
    if (acceso) {                                         // occhi che ardono: respirano, non battono
      const k = (0.5 + 0.5 * sin(t * 0.07)) * (1 - 0.7 * stretti);
      c.save();
      c.globalCompositeOperation = "lighter";
      qui(c, acceso[0], acceso[1], r, () => { sbuffo(c, 0, 0, acceso[2] * (1.5 + 0.5 * k), acceso[3], 0.16 + 0.42 * k); });
      c.restore();
      return;
    }
    const o = OCCHI[id];
    if (!o) return;
    const q = Math.max(stretti, battito(t, (id.charCodeAt(id.length - 1) * 7 + id.charCodeAt(id.length - 2) * 3) % 97));
    if (q < 0.04) return;
    c.save();
    const l = LENTI[id];
    if (l) {
      c.beginPath();
      c.rect(o[0] - 20, o[1] - 30, 80, 60);
      l.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.closePath();
      c.clip("evenodd");
    }
    palpebra(c, o, q, r);
    if (id === "02-bepi") palpebra(c, OCCHI.bepi2, q, r);
    const altro = { nfc37: "gior2", nfc42: "ale2", nfc47: "lim2", nfc49: "ludo2", nfc51: "gian2", nfc52: "laura2", nfc58: "rosa2", nfc63: "andrea2" }[id];
    if (altro) palpebra(c, OCCHI[altro], q, r);
    c.restore();
  };
  N.occhi.dati = OCCHI;
  N.occhi.battito = battito;
  // c e' gia' nei pixel della posa; r = larghezza vera di un pixel rispetto all'altezza
  // riflessi che ogni tanto passano su ori, fibbie e lenti: [x, y, raggio], uno alla volta
  const LUCI = {
    nfc3: [[122, 217, 6], [77, 146, 5]], nfc4: [[135, 64, 5.5]], nfc5: [[129, 163, 8], [59, 184, 6]], nfc9: [[138, 207, 6]], nfc10: [[131, 220, 6]], nfc13: [[138, 61, 7]], nfc14: [[82, 100, 6]],
    nfc17: [[142, 201, 6]], nfc18: [[131, 48, 7]], nfc19: [[80, 105, 7]], nfc20: [[81, 118, 8]], nfc21: [[142, 83, 5], [117, 163, 6]], nfc22: [[82, 108, 7], [137, 201, 7]], nfc23: [[80, 112, 7]],
    nfc24: [[134, 68, 7], [94, 107, 6]], nfc25: [[122, 71, 9], [119, 147, 6]], nfc26: [[138, 78, 8], [123, 146, 6]], nfc27: [[150, 54, 7]], nfc28: [[134, 65, 5.5], [68, 192, 6]], nfc29: [[130, 183, 9]],
    nfc30: [[123, 201, 6]], nfc32: [[111, 27, 8]], nfc34: [[169, 192, 8]], nfc38: [[172, 33, 5]], nfc39: [[117, 84, 6]], nfc41: [[158, 47, 6], [113, 80, 5]], nfc44: [[102, 90, 6]], nfc45: [[158, 50, 5.5]], nfc47: [[62, 20, 8], [87, 74, 5]], nfc49: [[127, 62, 6]], nfc50: [[95, 61, 6]], nfc51: [[125, 165, 6]], nfc52: [[140, 164, 6]], nfc53: [[131, 40, 6]], nfc56: [[176, 172, 7]], nfc57: [[82, 149, 7]], nfc58: [[122, 164, 5]]
  };
  function luccica(c, id, t, r) {
    const l = LUCI[id], G = 132, seme = id.charCodeAt(id.length - 1) * 13 + id.charCodeAt(3) * 5, k = Math.floor((t + seme) / G), u = (t + seme) - k * G - 80 * caso(k + seme), p = l[k % l.length];
    if (u < 0 || u > 26) return;
    const v = sin((PI * u) / 26);
    qui(c, p[0], p[1], r, () => { c.rotate(u * 0.02); lampo(c, p[2] * v, 0.95 * v); });
  }
  // la pipa di Nane (pixel della testa); a = quanto se ne vede
  N.pipa = function (c, t, a) {
    if (a < 0.03) return;
    c.save();
    c.globalAlpha *= a;
    qui(c, 409, 284, 1, () => {
      filo(c, t, { alto: 150, onda: 26, w: 15, va: 16, v: 0.8, s: 0.7, a: 0.85, col: "232,232,240" });
      filo(c, t, { alto: 96, onda: 15, w: 8, va: -10, v: 1.1, s: 3.3, a: 0.7, col: "214,220,234" });
      sbuffo(c, 0, 2, 13 + 3 * sin(t * 0.05), "255,120,30", 0.35 + 0.25 * sin(t * 0.05));
    });
    c.restore();
  };
  N.vivo = function (c, id, t, r, busto, im) {
    if (busto && LUCI[id]) luccica(c, id, t, r);
    const f = (busto ? BUSTO : MANO)[id];
    if (!f) return;
    c.save();
    f(c, t, r, im);
    c.restore();
  };
  N.vivo.mano = MANO;
  N.vivo.busto = BUSTO;
})(window.NFC);
