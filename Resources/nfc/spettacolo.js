/* Spettacolo: cosa succede in scena quando una mossa speciale va a segno, e i balletti di chi vince.
   Solo disegno, a partire dagli eventi raccolti dalla regia. Danni, tempi e portata restano quelli del motore. */
(function (N) {
  "use strict";
  const PI = Math.PI,
    T0 = () => N.terra;
  const cl = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x));
  const dolce = (x) => ((x = cl(x)), x * x * (3 - 2 * x));
  const esce = (x) => 1 - Math.pow(1 - cl(x), 3);
  const caso = (n) => {
    const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const S = (N.spettacolo = {});
  // id: [oggetto, colore, colore2, [scritta 1, 2, super], [scena 1, 2, super], carica, ballo, tempo]
  const TAB = {
    "01-nane": ["pesce", "#38b6ff", "#dff6ff", ["CIAPA!", "BÒTA!", "ONDA DEL SILE!"], ["esplode", "stelle", "onda"], "bolle", "valzer", 46],
    "02-bepi": ["sasso", "#ffb02e", "#fff0c0", ["TRRRRR!", "SPOSTATI!", "ZÓ TUTO!"], ["crepa", "stelle", "crollo"], "scosse", "pogo", 30],
    nfc3: ["berretto", "#ff9d4a", "#ffe6c4", ["ÒCIO!", "TESTATA!", "TESTA DURA!"], ["esplode", "stelle", "schianto"], "fiamme", "twist", 34],
    nfc4: ["monete", "#ffd23c", "#fff6c0", ["SCHÈI!", "ZAC!", "PIOVA DE SCHÈI!"], ["esplode", "raffica", "pioggia"], "orbita", "moonwalk", 44],
    nfc5: ["catena", "#ff5a3c", "#ffd9a0", ["SBRANG!", "BONK!", "IN CATENA!"], ["catene", "stelle", "catene"], "fiamme", "discoteca", 36],
    nfc6: ["grappa", "#a8ff2e", "#f2ffd0", ["BRUSA!", "HIC!", "GRAPPA!"], ["fiammata", "stelle", "fiammata"], "bolle", "barcolla", 52],
    nfc7: ["guanto", "#ff4a2e", "#ffe0c0", ["PACA!", "BÒTA!", "CIAPA! CIAPA! CIAPA!"], ["raffica", "stelle", "raffica"], "fiamme", "pugile", 24],
    nfc8: ["chiodo", "#46c8ff", "#eafaff", ["ZAN!", "PEÀDA!", "INCIODÀ!"], ["tagli", "tagli", "inchioda"], "vento", "cancan", 28],
    nfc9: ["vino", "#ff2e63", "#ffd0dc", ["CIN CIN!", "SLURP!", "ACQUA ALTA DI VINO!"], ["esplode", "vortice", "onda"], "bolle", "valzer", 50],
    nfc10: ["asso", "#ffe08a", "#ffffff", ["IMBROJÓN!", "TEH!", "ASSO!"], ["ventaglio", "stelle", "ventaglio"], "orbita", "moonwalk", 40],
    nfc11: ["pesce", "#3ee6ff", "#e6ffff", ["SARDÈLA!", "GNAM!", "IL BRANCO!"], ["raffica", "morso", "stormo"], "bolle", "discoteca", 32],
    nfc12: ["stinco", "#ff8a2e", "#ffe6b8", ["PANCIATA!", "SQUISH!", "GELATINA!"], ["budino", "budino", "schianto"], "scosse", "budino", 38],
    nfc13: ["coppe", "#ffe65c", "#fffbe0", ["TRE DI COPPE!", "TAJA!", "BRISCOLA!"], ["ventaglio", "tagli", "pioggia"], "orbita", "robot", 32],
    nfc14: ["sfera", "#7ab8ff", "#ffffff", ["DING!", "TILT!", "MULTIBALL!"], ["rimbalzi", "scossa", "rimbalzi"], "cerchi", "discoteca", 30],
    nfc15: ["balla", "#ffc83c", "#fff2c0", ["FORCÓN!", "RESTÈL!", "FIENAGIONE!"], ["esplode", "tagli", "rotola"], "vento", "cancan", 34],
    nfc16: ["sasso", "#ff8f5a", "#ffe0cc", ["EL BAÍL!", "S-CIOPA!", "TERREMOTO!"], ["esplode", "crepa", "crepa"], "scosse", "pogo", 34],
    nfc17: ["anatra", "#9be03c", "#f4ffd8", ["QUA!", "CLAC!", "QUA QUA QUA!"], ["raffica", "morso", "stormo"], "orbita", "marcia", 36],
    nfc18: ["copertone", "#ffb02e", "#fff0c4", ["RÒDA!", "SGNACK!", "SPIANATO!"], ["rotola", "crepa", "rotola"], "vento", "robot", 40],
    nfc19: ["guanto", "#ff4a5a", "#ffe0e0", ["SBERLA!", "S-CIAFA!", "CINQUE DITA!"], ["raffica", "raffica", "sberlone"], "fiamme", "twist", 28],
    nfc20: ["cotone", "#ff4fb8", "#ffe0f4", ["FFFFFF!", "PIEGA!", "MESSA IN PIEGA!"], ["tornado", "tagli", "tornado"], "vento", "discoteca", 32],
    nfc21: ["borsetta", "#d08aff", "#f8e8ff", ["VERGOGNA!", "IN GALERA!", "ALLA MIA ETÀ!"], ["stelle", "raffica", "schianto"], "cerchi", "twist", 30],
    nfc22: ["petalo", "#ff3c2e", "#ffd8a0", ["OLÉ!", "GIRA GIRA!", "OLÉ OLÉ!"], ["tornado", "vortice", "vortice"], "fiamme", "giravolta", 34],
    nfc23: ["polenta", "#ffc21e", "#fff4c0", ["MAGNA!", "CIOK!", "ANCORA POLÉNTA!"], ["esplode", "stelle", "sommerge"], "bolle", "marcia", 34],
    nfc24: ["oro", "#ffcf3c", "#fff8d0", ["DUCATI!", "O LA BORSA...", "CARNEVALE!"], ["esplode", "stelle", "pioggia"], "orbita", "valzer", 48],
    nfc25: ["disco", "#ff5a4a", "#ffe0d8", ["TUNZ!", "SGOMMA!", "TUNZ TUNZ TUNZ!"], ["sonoro", "rotola", "sonoro"], "cerchi", "discoteca", 26],
    nfc26: ["disco", "#c05aff", "#f0d8ff", ["SCRATCH!", "WIKI WIKI!", "DROP THE BASS!"], ["raffica", "sonoro", "sonoro"], "cerchi", "breakdance", 30],
    nfc27: ["ruota", "#ffe03c", "#ffffe0", ["DRIN DRIN!", "VOLATA!", "GRAN PREMIO!"], ["rotola", "tagli", "stormo"], "vento", "cancan", 24],
    nfc28: ["squadra", "#3ce0ff", "#eaffff", ["A 45°!", "SEZIONE A-A!", "FUORI SCALA!"], ["raffica", "tagli", "progetto"], "orbita", "robot", 30],
    nfc29: ["campana", "#ffc84a", "#fff6d8", ["DON!", "DLEN DLEN!", "DOOOONG!"], ["sonoro", "stelle", "campanone"], "cerchi", "valzer", 54],
    nfc30: ["fattura", "#3cffa0", "#eafff4", ["PAGA!", "+ IVA!", "DA PAGARE!"], ["esplode", "stelle", "timbro"], "orbita", "moonwalk", 42],
    nfc31: ["rotolo", "#5ad8ff", "#eefcff", ["STAMPA!", "INCEPPATO!", "SCALA 1:1!"], ["rotola", "tagli", "stampa"], "fulmini", "robot", 24],
    nfc32: ["salvagente", "#3cb8ff", "#eaf8ff", ["CIAMBELLA!", "SPLASH!", "ALTA MAREA!"], ["esplode", "onda", "onda"], "bolle", "budino", 40],
    nfc33: ["cotone", "#3cffcf", "#e8fff8", ["BUUU!", "SCIAF!", "BUUUUUU!"], ["spettri", "onda", "spettri"], "vento", "fantasma", 60],
    nfc34: ["pacco", "#ff3c4a", "#fff0d8", ["TANTI AUGURI!", "SACCATA!", "HO! HO! HO!"], ["esplode", "stelle", "pioggia"], "neve", "marcia", 36],
    nfc35: ["pesce", "#3cffc8", "#e4fff6", ["RISORGIVA!", "SPLASH!", "IL SILE SI ALZA!"], ["onda", "geyser", "piena"], "bolle", "pogo", 46],
    nfc36: ["batuffolo", "#ffffff", "#ffe9d0", ["SPUT!", "PFFFF!", "TUTTI IN TANA!"], ["esplode", "sepolto", "sepolto"], "orbita", "criceto", 26],
    nfc37: ["rotolo", "#ffb84a", "#fff0d0", ["TAVOLA 01!", "DEMOLIRE!", "VARIANTE IN CORSO D'OPERA!"], ["raffica", "crepa", "gru"], "orbita", "marcia", 38],
    nfc38: ["cubi", "#4a8cff", "#ff4fc0", ["GLITCH!", "CLICK!", "ERROR 404!"], ["glitch", "scossa", "glitch"], "fulmini", "robot", 20],
    nfc39: ["cotone", "#4fe0c8", "#eafffa", ["PUFFF!", "GIRO DI TUBO!", "CAÌGO!"], ["nebbia", "vortice", "nebbia"], "vento", "fantasma", 48],
    nfc40: ["cotone", "#ff2e4a", "#ffd8dc", ["ZZZAP!", "PICCHETTA!", "PUNTO BATTUTO!"], ["raggi", "stelle", "raggi"], "fulmini", "robot", 28],
    nfc41: ["rosa", "#ff6ac8", "#ffe4f6", ["GLU GLU!", "BONK!", "IDRATATI!"], ["geyser", "stelle", "geyser"], "bolle", "twist", 26],
    nfc42: ["cotone", "#ff8a4a", "#fff0e0", ["SCOTA!", "CIOK!", "ORA DEL TÈ!"], ["nebbia", "esplode", "teiera"], "bolle", "valzer", 44],
    nfc43: ["catena2", "#dfe8ff", "#ff5a3c", ["PISSÈT!", "GANCIO!", "HEAVY METAL!"], ["catene", "tagli", "fulmini"], "fiamme", "headbang", 22],
    nfc44: ["cotone", "#b05aff", "#f0dcff", ["SCIACK!", "GRÓPO!", "GIRO DI TRECCIA!"], ["tagli", "vortice", "tornado"], "vento", "giravolta", 30],
    nfc45: ["rugby", "#3cff9d", "#eafff2", ["PALLA!", "MISCHIA!", "META!!!"], ["raffica", "budino", "mischia"], "scosse", "pogo", 28],
    nfc46: ["pedale0", "#ffb02e", "#fff2c8", ["FEEDBACK!", "SDENG!", "SBREGA TUTO!"], ["fulmini", "sonoro", "concerto"], "fulmini", "headbang", 26],
    nfc47: ["gonna", "#ff4a3c", "#ffe08a", ["BAOZI!", "VENTAGLIO!", "CENTO VENTAGLI!"], ["esplode", "tagli", "petali"], "orbita", "ventaglio", 40],
    nfc48: ["fuso", "#ffc02e", "#fff4c0", ["FILA!", "TALEGGIATA!", "FORMÀJO!"], ["colata", "stelle", "colata"], "bolle", "budino", 34]
  };
  S.dati = TAB;
  const OBJ = (c, n, f, r) => {
    if (n === "guanto") {
      const k = r / 70;
      c.drawImage(N.immagini["02-bepi"].parti[8], -73 * k, -53 * k, 144 * k, 108 * k);
    } else N.oggetto(c, n, f, r);
  };
  const LIQUIDI = { sile: ["#159a84", "#e4fff6"], acqua: ["#1f9fd8", "#d8fbff"], rosa: ["#f04ab4", "#ffe6f8"], grappa: ["#8fdc1c", "#f6ffd8"], vino: ["#a80f2c", "#ff9aa8"] };
  // goccia in volo: punta indietro, corpo trasparente, bordo scuro sottile e due riflessi
  function goccia(c, q, x, y, r, a, alfa) {
    c.save();
    c.globalAlpha = Math.min(1, alfa === undefined ? 1 : alfa);
    c.translate(x, y);
    c.rotate(a || 0);
    const g = c.createRadialGradient(r * 0.1, -r * 0.1, r * 0.04, r * 0.05, 0, r * 0.75);
    g.addColorStop(0, q[1]);
    g.addColorStop(0.45, q[0] + "b0");
    g.addColorStop(0.85, q[0] + "e8");
    g.addColorStop(1, q[1]);
    c.beginPath();
    c.moveTo(-r * 1.35, 0);
    c.bezierCurveTo(-r * 0.5, -r * 0.12, -r * 0.35, -r * 0.46, r * 0.1, -r * 0.46);
    c.bezierCurveTo(r * 0.72, -r * 0.46, r * 0.72, r * 0.46, r * 0.1, r * 0.46);
    c.bezierCurveTo(-r * 0.35, r * 0.46, -r * 0.5, r * 0.12, -r * 1.35, 0);
    c.fillStyle = g;
    c.fill();
    c.fillStyle = "rgba(255,255,255,.9)";
    c.beginPath();
    c.ellipse(r * 0.22, -r * 0.2, r * 0.17, r * 0.08, -0.4, 0, 7);
    c.fill();
    c.restore();
  }
  function ogg(c, n, f, x, y, r, a, alfa) {
    if (alfa <= 0.02) return;
    if (n === "petalo") {
      // petalo di rosa che gira su se stesso
      c.save();
      c.globalAlpha = Math.min(1, alfa === undefined ? 1 : alfa);
      c.translate(x, y);
      c.rotate((a || 0) + f * 0.35);
      c.scale(r * 0.5, r * 0.5 * (0.35 + 0.65 * Math.abs(Math.cos(f * 0.5))));
      const g = c.createLinearGradient(-0.6, -1, 0.5, 1);
      g.addColorStop(0, "#ff8a7a");
      g.addColorStop(0.45, "#e01c2c");
      g.addColorStop(1, "#6e0616");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 1);
      c.bezierCurveTo(-1.3, 0.3, -1, -1, -0.2, -0.85);
      c.quadraticCurveTo(0, -0.7, 0.2, -0.88);
      c.bezierCurveTo(1.05, -0.95, 1.2, 0.4, 0, 1);
      c.fill();
      c.lineWidth = 0.09;
      c.strokeStyle = "#3a0410";
      c.stroke();
      c.restore();
      return;
    }
    if (LIQUIDI[n]) return goccia(c, LIQUIDI[n], x, y, r * 0.62, a, alfa);
    c.save();
    c.globalAlpha = Math.min(1, alfa === undefined ? 1 : alfa);
    c.translate(x, y);
    if (a) c.rotate(a);
    OBJ(c, n, f, r);
    c.restore();
  }
  const aloni = {};
  function alone(col) {
    if (aloni[col]) return N.fissa(aloni[col]);
    const a = document.createElement("canvas");
    a.width = a.height = 96;
    const c = a.getContext("2d"),
      g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, col);
    g.addColorStop(0.35, col + "90");
    g.addColorStop(1, col + "00");
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
    return (aloni[col] = a);
  }
  function luce(c, col, x, y, w, h, a) {
    if (a <= 0.02) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = Math.min(1, a);
    c.drawImage(alone(col), x - w / 2, y - h / 2, w, h);
    c.restore();
  }
  function fumo(c, col, k, x, y, r, a) {
    if (a <= 0.02) return;
    c.save();
    c.globalAlpha = Math.min(1, a);
    c.translate(x, y);
    c.rotate(k * 1.3);
    N.oggetto(c, "fumo", k, r);
    c.restore();
    if (col) luce(c, col, x, y, r * 1.7, r * 1.7, a * 0.35);
  }
  function anello(c, col, x, y, r, sp, a, sch) {
    if (a <= 0.02 || r <= 1) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = a;
    c.strokeStyle = col;
    c.lineWidth = sp;
    c.beginPath();
    c.ellipse(x, y, r, r * (sch || 1), 0, 0, 2 * PI);
    c.stroke();
    c.restore();
  }
  function fulmine(c, x1, y1, x2, y2, seme, sp, col, a) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.lineJoin = "round";
    const p = [],
      n = 11,
      l = Math.hypot(x2 - x1, y2 - y1) || 1,
      nx = -(y2 - y1) / l,
      ny = (x2 - x1) / l;
    for (let j = 0; j <= n; j++) {
      const u = j / n,
        d = (caso(seme + j * 5.7) - 0.5) * l * 0.2 * Math.sin(PI * u);
      p.push([x1 + (x2 - x1) * u + nx * d, y1 + (y2 - y1) * u + ny * d]);
    }
    const via = (q) => {
      c.beginPath();
      q.forEach((v) => c.lineTo(v[0], v[1]));
      c.stroke();
    };
    [[sp * 5, col, 0.22], [sp * 2.2, col, 0.6], [sp * 0.8, "#ffffff", 1]].forEach(([w, q, b]) => {
      c.lineWidth = w;
      c.strokeStyle = q;
      c.globalAlpha = a * b;
      via(p);
      if (w < sp * 3)
        for (let j = 3; j < n; j += 3) {
          const s = caso(seme + j) > 0.5 ? 1 : -1;
          via([p[j], [p[j][0] + nx * s * 38 + 14, p[j][1] + ny * s * 38 + 34], [p[j][0] + nx * s * 60 + 8, p[j][1] + ny * s * 60 + 78]]);
        }
    });
    c.restore();
  }
  function crepe(c, x, seme, u, a, col) {
    // spaccature nel suolo, in prospettiva
    c.save();
    c.translate(x, T0() + 8);
    c.scale(1, 0.26);
    c.lineJoin = "round";
    [[15, "#0c0610", 0], [5, col, 0.75]].forEach(([w, q, k]) => {
      c.globalAlpha = a * (k || 1);
      c.strokeStyle = q;
      for (let j = 0; j < 9; j++) {
        let g = (j * 2 * PI) / 9 + caso(seme + j) * 0.5,
          r = 0,
          px = 0,
          py = 0;
        c.lineWidth = w * (0.5 + 0.7 * caso(seme + j * 2));
        c.beginPath();
        c.moveTo(0, 0);
        for (let q2 = 0; q2 < 5; q2++) {
          r = (330 * u * (0.55 + 0.45 * caso(seme + j * 7)) * (q2 + 1)) / 5;
          g += (caso(seme + j * 11 + q2) - 0.5) * 0.7;
          px = Math.cos(g) * r;
          py = Math.sin(g) * r;
          c.lineTo(px, py);
        }
        c.stroke();
      }
    });
    c.restore();
  }
  // Scritta da fumetto: scoppio dietro, lettere storte e pesanti davanti.
  function fumetto(c, str, x, y, e, dura, col, col2, k) {
    const u = e / dura;
    if (u < 0 || u >= 1) return;
    const entra = cl(e / 6),
      s = k * (entra < 1 ? 0.3 + 1.05 * esce(entra) : 1.0 + 0.35 * Math.exp(-(e - 6) * 0.35) * Math.cos((e - 6) * 0.9)) * (1 - 0.6 * dolce((u - 0.86) / 0.14)),
      a = cl(entra * 2) * (1 - dolce((u - 0.86) / 0.14)),
      seme = str.length * 7.3 + str.charCodeAt(0);
    c.save();
    c.globalAlpha = a;
    c.translate(x, y);
    c.rotate((caso(seme) - 0.5) * 0.2 - 0.05);
    c.scale(s, s);
    c.font = "900 92px 'Arial Black',Impact,Arial,sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const w = Math.min(980, c.measureText(str).width),
      stella = (g, q) => {
        c.beginPath();
        const n = 26;
        for (let j = 0; j < n * 2; j++) {
          const r = j % 2 ? 0.8 : 1.04 + 0.2 * caso(seme + j),
            t = (PI * j) / n;
          c.lineTo(Math.cos(t) * (w * 0.6 + 52 + g) * r, Math.sin(t) * (78 + g) * r);
        }
        c.closePath();
        c.fillStyle = q;
        c.fill();
      };
    stella(16, "#120a18");
    stella(4, col);
    stella(-13, "#fffaf0");
    c.lineJoin = "round";
    c.lineWidth = 25;
    c.strokeStyle = "#120a18";
    c.strokeText(str, 0, 6, 980);
    const g = c.createLinearGradient(0, -46, 0, 46);
    g.addColorStop(0, col2);
    g.addColorStop(0.5, col);
    g.addColorStop(1, "#ff5a1e");
    c.fillStyle = g;
    c.fillText(str, 0, 0, 980);
    c.lineWidth = 2.5;
    c.strokeStyle = "rgba(255,255,255,.75)";
    c.strokeText(str, 0, -2, 980);
    c.restore();
  }
  S.fumetto = fumetto;

  // ------------------------------------------------------------------ scene d'impatto
  // e = tick dall'impatto, E = {x: vittima, dir, o, col, col2, seme, q: 1 super, .5 speciale}, strato -1 dietro ai lottatori, 1 davanti
  const F = {};
  const cadi = (e, da, a, durata) => da + (a - da) * Math.pow(cl(e / durata), 2);
  F.esplode = (c, e, E, s) => {
    if (s < 0) return;
    const n = Math.round(9 + 13 * E.q);
    for (let j = 0; j < n; j++) {
      const a = -PI * (0.08 + 0.84 * caso(E.seme + j)),
        v = 12 + 15 * caso(E.seme + j * 3),
        x = E.x + Math.cos(a) * v * e,
        y0 = T0() - 230 + Math.sin(a) * v * e + 0.62 * e * e,
        suolo = T0() - 26,
        y = y0 > suolo ? suolo - Math.abs(Math.sin((y0 - suolo) * 0.012)) * 40 : y0;
      ogg(c, E.o, e / 2.5 + j, x, y, 26 + 24 * caso(E.seme + j * 5), (caso(j) - 0.5) * e * 0.12, cl((E.fine - e) / 12));
    }
  };
  F.pioggia = (c, e, E, s) => {
    const n = 34 * E.q;
    for (let j = 0; j < n; j++) {
      const dietro = j % 3 === 0;
      if (dietro !== s < 0) continue;
      const t = e - caso(E.seme + j) * 30;
      if (t < 0) continue;
      const x = E.x + (caso(E.seme + j * 2.7) - 0.5) * 860,
        suolo = T0() - 24 + (dietro ? -34 : 26 * caso(j)),
        cade = 11 + 5 * caso(j + 4),
        y = t < cade ? cadi(t, -160, suolo, cade) : suolo - 95 * Math.exp(-(t - cade) * 0.13) * Math.abs(Math.sin((t - cade) * 0.36)),
        r = (dietro ? 34 : 48) * (0.75 + 0.5 * caso(j + 9));
      ogg(c, E.o, t / 2 + j, x, y, r, t < cade ? 0.3 * Math.sin(j) : 0.25 * Math.sin(j), cl((E.fine - e) / 10));
    }
  };
  F.vortice = (c, e, E, s) => {
    const n = Math.round(10 + 14 * E.q);
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * PI) / n + e * 0.24 + j * 0.4,
        dav = Math.sin(a) >= 0;
      if (dav !== s > 0) continue;
      const h = ((j / n) * 470 + e * 6) % 470,
        r = (110 + h * 0.42) * esce(e / 10) * (1 + 1.6 * dolce((e - E.fine + 14) / 14));
      ogg(c, E.o, e / 2 + j, E.x + Math.cos(a) * r, T0() - 20 - h + Math.sin(a) * 34, (dav ? 46 : 33) * (0.8 + 0.3 * caso(j)), a, cl((E.fine - e) / 10) * cl(e / 5));
    }
  };
  F.tornado = (c, e, E, s) => {
    c.save();
    c.globalCompositeOperation = s < 0 ? "source-over" : "lighter";
    const al = cl(e / 6) * cl((E.fine - e) / 12);
    for (let j = 0; j < 26; j++) {
      const u = j / 26,
        y = T0() - 10 - u * 640,
        r = 46 + 210 * u * u + 18 * Math.sin(e * 0.4 + j),
        x = E.x + 34 * Math.sin(e * 0.2 + u * 5) * u;
      c.globalAlpha = al * (s < 0 ? 0.5 : 0.42);
      c.strokeStyle = j % 3 ? E.col : E.col2;
      c.lineWidth = 9 + 13 * u;
      c.lineCap = "round";
      c.beginPath();
      const g = e * 0.7 + j * 0.8;
      c.ellipse(x, y, r, r * 0.22, 0, s < 0 ? PI : 0, s < 0 ? 2 * PI : PI);
      c.setLineDash([60 + 60 * caso(j), 30 + 40 * caso(j + 3)]);
      c.lineDashOffset = -g * 34;
      c.stroke();
    }
    c.restore();
    F.vortice(c, e, Object.assign({}, E, { q: E.q * 0.35 }), s);
  };
  F.rotola = (c, e, E, s) => {
    if (s < 0) return;
    const R = 120 + 90 * E.q,
      dur = 34,
      x = E.x - E.dir * 760 + E.dir * 1720 * (e / dur),
      y = T0() - R * 0.92 - 40 * Math.abs(Math.sin(e * 0.5)) * cl((e - 13) / 4);
    for (let j = 1; j < 9; j++) fumo(c, null, j, x - E.dir * (R * 0.8 + j * 46), T0() - 26 - 9 * j, 46 + 12 * j, 0.55 - 0.05 * j);
    if (e < dur + 6) {
      c.save();
      c.fillStyle = "rgba(10,5,14,.5)";
      c.beginPath();
      c.ellipse(x, T0() + 6, R, 26, 0, 0, 7);
      c.fill();
      c.restore();
      ogg(c, E.o, 0, x, y, R * 1.08, E.dir * e * 0.3, 1);
    }
    // impronte
    c.save();
    c.globalAlpha = 0.5 * cl((E.fine - e) / 14);
    c.fillStyle = "#140b12";
    for (let j = 0; j < 26; j++) {
      const px = E.x - E.dir * 640 + E.dir * j * 50;
      if ((x - px) * E.dir > 0) c.fillRect(px, T0() + 6 + (j % 2) * 9, 28, 7);
    }
    c.restore();
  };
  F.schianto = (c, e, E, s) => {
    const cade = 7,
      R = 215;
    if (s < 0) {
      if (e >= cade) crepe(c, E.x, E.seme, esce((e - cade) / 8), cl((E.fine - e) / 14), E.col);
      return;
    }
    const t = e - cade,
      y = e < cade ? cadi(e, -320, T0() - R * 0.72, cade) : T0() - R * 0.72 - 120 * Math.exp(-t * 0.16) * Math.abs(Math.sin(t * 0.26)) - 900 * dolce((e - 40) / 14);
    if (e > 1) ogg(c, E.o, 0, E.x, y, R, 0.16 * Math.sin(t * 0.5) * Math.exp(-Math.max(0, t) * 0.06), 1);
    if (t >= 0) {
      for (let j = 0; j < 14; j++) {
        const v = j % 2 ? 1 : -1,
          q = esce(t / 22);
        fumo(c, null, j, E.x + v * (90 + (120 + 26 * j) * q), T0() - 20 - 40 * caso(j) * q, 50 + 50 * q, 0.75 * (1 - t / 30));
      }
      anello(c, E.col2, E.x, T0(), 90 + 520 * esce(t / 14), 26 * (1 - t / 16), cl(1 - t / 16), 0.2);
      F.stelle(c, t, Object.assign({}, E, { q: 0.6 }), 1);
    }
  };
  // mano aperta di nutria, palmo in vista: cinque dita, polpastrelli rosa e unghie
  function manona(c, R) {
    const dita = [[-0.5, -0.36, -0.98, 0.17, 0.62], [-0.17, -0.5, -0.2, 0.18, 0.78], [0.16, -0.52, 0.06, 0.18, 0.82], [0.47, -0.4, 0.32, 0.17, 0.68], [0.62, 0.12, 1.12, 0.17, 0.52]];
    const forma = (g) => {
      dita.forEach(([x, y, a, w, l]) => {
        c.save();
        c.translate(x * R, y * R);
        c.rotate(a);
        c.beginPath();
        c.moveTo(-w * R - g, 0.25 * R);
        c.lineTo(-w * R * 0.86 - g, -l * R);
        c.quadraticCurveTo(0, -(l + 0.3) * R - g * 1.6, w * R * 0.86 + g, -l * R);
        c.lineTo(w * R + g, 0.25 * R);
        c.fill();
        c.restore();
      });
      c.beginPath();
      c.moveTo(-0.62 * R - g, -0.35 * R);
      c.bezierCurveTo(-0.8 * R - g, 0.4 * R, -0.5 * R - g, 0.86 * R, -0.38 * R - g, 1.25 * R + g);
      c.lineTo(0.38 * R + g, 1.25 * R + g);
      c.bezierCurveTo(0.6 * R + g, 0.8 * R, 0.86 * R + g, 0.3 * R, 0.62 * R + g, -0.4 * R);
      c.quadraticCurveTo(0, -0.72 * R - g, -0.62 * R - g, -0.35 * R);
      c.fill();
    };
    c.fillStyle = "#160b10";
    forma(R * 0.055);
    const g = c.createLinearGradient(-R, -R, R, R);
    g.addColorStop(0, "#e0a06a");
    g.addColorStop(0.5, "#b9723e");
    g.addColorStop(1, "#6e3a1e");
    c.fillStyle = g;
    forma(0);
    // polpastrelli e palmo
    const rosa = c.createRadialGradient(-0.1 * R, 0.1 * R, 0.05 * R, 0, 0.2 * R, 0.62 * R);
    rosa.addColorStop(0, "#ffd0bc");
    rosa.addColorStop(1, "#e08a78");
    c.fillStyle = rosa;
    c.beginPath();
    c.moveTo(-0.42 * R, -0.2 * R);
    c.bezierCurveTo(-0.6 * R, 0.5 * R, -0.2 * R, 0.86 * R, 0.05 * R, 0.8 * R);
    c.bezierCurveTo(0.5 * R, 0.78 * R, 0.62 * R, 0.1 * R, 0.42 * R, -0.22 * R);
    c.quadraticCurveTo(0, -0.44 * R, -0.42 * R, -0.2 * R);
    c.fill();
    dita.forEach(([x, y, a, w, l]) => {
      c.save();
      c.translate(x * R, y * R);
      c.rotate(a);
      c.fillStyle = "#f0a490";
      c.beginPath();
      c.ellipse(0, -l * 0.86 * R, w * 0.62 * R, 0.17 * R, 0, 0, 7);
      c.fill();
      c.beginPath();
      c.ellipse(0, -l * 0.36 * R, w * 0.56 * R, 0.13 * R, 0, 0, 7);
      c.fill();
      c.fillStyle = "#3a2018";
      c.beginPath();
      c.moveTo(-0.05 * R, -(l + 0.12) * R);
      c.quadraticCurveTo(0, -(l + 0.38) * R, 0.05 * R, -(l + 0.12) * R);
      c.fill();
      c.restore();
    });
    c.strokeStyle = "rgba(150,60,50,.55)";
    c.lineWidth = R * 0.025;
    c.lineCap = "round";
    [[-0.34, 0.02, -0.05, -0.12, 0.36, -0.06], [-0.3, 0.22, 0.02, 0.1, 0.34, 0.2], [0.26, -0.02, 0.0, 0.3, 0.1, 0.7]].forEach((q) => {
      c.beginPath();
      c.moveTo(q[0] * R, q[1] * R);
      c.quadraticCurveTo(q[2] * R, q[3] * R, q[4] * R, q[5] * R);
      c.stroke();
    });
    // peli sul bordo
    c.strokeStyle = "rgba(255,214,160,.5)";
    c.lineWidth = R * 0.014;
    for (let j = 0; j < 22; j++) {
      const y = (-0.2 + 1.35 * caso(j)) * R, x = -(0.66 - 0.2 * cl((y / R - 0.4) * 1.4)) * R;
      c.beginPath();
      c.moveTo(x + 0.02 * R, y);
      c.lineTo(x + 0.13 * R, y + 0.07 * R);
      c.stroke();
    }
  }
  F.sberlone = (c, e, E, s) => {
    if (s < 0) return;
    // guantone gigante che arriva di lato
    const u = cl(e / 8),
      x = E.x - E.dir * (760 * (1 - u * u) + 110) + E.dir * 170 * dolce((e - 8) / 10),
      R = 230;
    c.save();
    c.globalAlpha = cl((38 - e) / 8);
    for (let j = 3; j >= 0; j--) {
      c.save();
      c.globalAlpha *= j ? 0.16 : 1;
      c.translate(x - E.dir * j * 70, T0() - 300);
      c.scale(E.dir, 1);
      c.rotate(-0.5 + 0.9 * u);
      manona(c, R);
      c.restore();
    }
    c.restore();
    if (e > 7) F.stelle(c, e - 7, E, 1);
  };
  F.raffica = (c, e, E, s) => {
    if (s < 0) return;
    const n = Math.round(7 + 11 * E.q);
    for (let j = 0; j < n; j++) {
      const t = e - j * (E.q > 0.6 ? 2.6 : 1.8);
      if (t < 0 || t > 15) continue;
      const tx = E.x + (caso(E.seme + j) - 0.5) * 210,
        ty = T0() - 90 - 330 * caso(E.seme + j * 2),
        u = cl(t / 5),
        x = tx - E.dir * 520 * (1 - u),
        y = ty + 70 * (1 - u) * (caso(j) - 0.5);
      if (t < 11) {
        c.save();
        c.translate(x, y);
        c.scale(E.dir, 1);
        c.globalAlpha = cl((11 - t) / 4);
        for (let q = 1; q < 4 && t < 6; q++) {
          c.fillStyle = E.col;
          c.globalAlpha = 0.24;
          c.fillRect(-90 - 90 * q, -5 + (q - 2) * 20, 120, 7);
        }
        c.globalAlpha = cl((11 - t) / 4);
        if (E.o !== "guanto") c.rotate(t * 0.12);
        OBJ(c, E.o, t + j, 62);
        c.restore();
      }
      if (t >= 5) scoppio(c, tx, ty, t - 5, 10, E.col, 62);
    }
  };
  function scoppio(c, x, y, t, d, col, r) {
    const u = t / d;
    if (u < 0 || u >= 1) return;
    c.save();
    c.translate(x, y);
    c.rotate(x);
    const k = r * (0.6 + 0.8 * esce(u)) * (1 - u * u);
    [["#120a18", 1.22], [col, 1.05], ["#fffbe8", 0.6]].forEach(([q, w]) => {
      c.fillStyle = q;
      c.beginPath();
      for (let j = 0; j < 16; j++) {
        const a = (PI * j) / 8,
          g = (j % 2 ? 0.45 : 1) * k * w;
        c.lineTo(Math.cos(a) * g, Math.sin(a) * g);
      }
      c.fill();
    });
    c.restore();
  }
  F.stelle = (c, e, E, s) => {
    // stelle e oggettini che girano in testa
    const al = cl(e / 5) * cl((E.fine - e) / 10);
    for (let j = 0; j < 7; j++) {
      const a = e * 0.17 + (j * 2 * PI) / 7;
      if (Math.sin(a) >= 0 !== s > 0) continue;
      const x = E.x + Math.cos(a) * 135,
        y = T0() - 455 + Math.sin(a) * 30;
      if (j % 2) ogg(c, E.o, e / 2 + j, x, y, 31, 0, al);
      else {
        c.save();
        c.globalAlpha = al;
        c.translate(x, y);
        c.rotate(e * 0.1 + j);
        [["#120a18", 34], ["#ffd23c", 26], ["#fff6c4", 13]].forEach(([q, r]) => {
          c.fillStyle = q;
          c.beginPath();
          for (let z = 0; z < 10; z++) c.lineTo(Math.cos((z * PI) / 5) * (z % 2 ? r * 0.45 : r), Math.sin((z * PI) / 5) * (z % 2 ? r * 0.45 : r));
          c.fill();
        });
        c.restore();
      }
    }
  };
  F.onda = (c, e, E, s) => {
    const dur = 44,
      x = E.x - E.dir * 900 + E.dir * 1900 * (e / dur),
      H = (230 + 260 * E.q) * dolce(e / 9) * dolce((dur + 6 - e) / 14);
    if (H < 4) return;
    c.save();
    c.translate(x, T0() + 40);
    c.scale(E.dir, 1);
    const k = s < 0 ? 1.12 : 0.86,
      g = c.createLinearGradient(0, -H * k, 0, 30);
    g.addColorStop(0, E.col2);
    g.addColorStop(0.16, E.col);
    g.addColorStop(1, s < 0 ? "#0a2438" : E.col + "66");
    c.globalAlpha = s < 0 ? 0.96 : 0.74;
    c.fillStyle = g;
    const prof = (q) => {
      // cresta che si arriccia in avanti
      const u = cl((q + 620) / 760);
      return -H * k * Math.pow(u, 1.7) + 9 * Math.sin(q * 0.03 + e * 0.5);
    };
    c.beginPath();
    c.moveTo(-900, 60);
    for (let q = -900; q <= 140; q += 26) c.lineTo(q, q < -620 ? 12 * Math.sin(q * 0.03 + e * 0.5) : prof(q));
    c.bezierCurveTo(250, -H * k * 1.02, 290, -H * k * 0.7, 215, -H * k * 0.56);
    c.bezierCurveTo(150, -H * k * 0.66, 110, -H * k * 0.36, 175, 60);
    c.fill();
    c.lineCap = "round";
    for (let j = 0; j < 9; j++) {
      c.globalAlpha = 0.3;
      c.strokeStyle = E.col2;
      c.lineWidth = 4 + 5 * caso(j);
      c.beginPath();
      for (let q = -520 + j * 40; q < 110; q += 40) c.lineTo(q, prof(q) * (0.9 - j * 0.09));
      c.stroke();
    }
    // schiuma: velo morbido lungo tutta la cresta, poi spruzzi che si staccano
    for (let j = 0; j < 46; j++) {
      const u = j / 45,
        q = u < 0.72 ? -520 + 900 * u : 128 + 130 * Math.sin((u - 0.72) * 5.6),
        yy = u < 0.72 ? prof(Math.min(q, 140)) : -H * k * (1.02 - 1.5 * (u - 0.72)),
        rr = (10 + 34 * u * (0.5 + caso(j))) * (0.6 + 0.5 * E.q);
      const g2 = c.createRadialGradient(q, yy, 0, q, yy, rr);
      g2.addColorStop(0, "rgba(255,255,255,.95)");
      g2.addColorStop(0.5, "rgba(244,253,255,.7)");
      g2.addColorStop(1, "rgba(220,246,255,0)");
      c.globalAlpha = 0.9;
      c.fillStyle = g2;
      c.beginPath();
      c.arc(q, yy + 4 * Math.sin(e * 0.5 + j), rr, 0, 7);
      c.fill();
    }
    for (let j = 0; j < 26; j++) {
      const t = (e * 0.9 + 9 * caso(j)) % 12,
        q = 150 + 170 * caso(j + 2) + 7 * t,
        yy = -H * k * (1.02 - 0.5 * caso(j + 4)) - 9 * t + 1.1 * t * t;
      c.globalAlpha = 0.9 * (1 - t / 12);
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(q, yy, 2 + 6 * caso(j + 9), 0, 7);
      c.fill();
    }
    if (s > 0)
      for (let j = 0; j < 7 * E.q; j++) {
        const q = -430 + 90 * j;
        ogg(c, E.o, e / 2 + j, q, prof(q) * 0.93 - 14, 44, 0.3 * Math.sin(e * 0.3 + j) - 0.3, 1);
      }
    c.restore();
  };
  function getto(c, e, E, s, liquido, altezza) {
    const al = cl(e / 5) * cl((E.fine - e) / 12),
      H = altezza * esce(e / 9) * (1 - 0.7 * dolce((e - E.fine + 14) / 14));
    if (s < 0) {
      c.save();
      c.globalAlpha = al;
      for (let j = 0; j < 3; j++) {
        const w = [165, 118, 58][j],
          g = c.createLinearGradient(E.x - w, 0, E.x + w, 0);
        g.addColorStop(0, E.col + "00");
        g.addColorStop(0.25, E.col);
        g.addColorStop(0.5, j ? E.col2 : E.col);
        g.addColorStop(0.75, E.col);
        g.addColorStop(1, E.col + "00");
        c.fillStyle = g;
        c.beginPath();
        for (let q = 0; q <= 14; q++) c.lineTo(E.x - w * (1 + 0.5 * Math.pow(q / 14, 3)) + 13 * Math.sin(q + e * 0.8 + j), T0() + 14 - (H * q) / 14);
        for (let q = 14; q >= 0; q--) c.lineTo(E.x + w * (1 + 0.5 * Math.pow(q / 14, 3)) + 13 * Math.sin(q * 1.2 + e * 0.8 + j), T0() + 14 - (H * q) / 14);
        c.fill();
      }
      c.restore();
      luce(c, E.col, E.x, T0() - H * 0.5, 620, H * 1.3, 0.5 * al);
      return;
    }
    for (let j = 0; j < 26; j++) {
      const per = 26,
        t = (e + caso(j) * per) % per;
      if (e < t) continue;
      const v = (caso(j * 3 + 1) - 0.5) * 34,
        vy = 25 + 9 * caso(j * 5),
        x = E.x + v * t,
        y = T0() - 60 - vy * t + 0.95 * t * t - H * 0.18;
      if (y > T0() + 10) continue;
      ogg(c, liquido, t / 2 + j, x, y, 30 + 34 * caso(j + 7), Math.atan2(-vy + 1.9 * t, v), al);
    }
    // pozza
    c.save();
    c.globalAlpha = 0.85 * al;
    c.fillStyle = E.col;
    c.beginPath();
    c.ellipse(E.x, T0() + 14, 330 * esce(e / 16), 32 * esce(e / 16), 0, 0, 7);
    c.fill();
    c.globalAlpha = 0.6 * al;
    c.fillStyle = E.col2;
    c.beginPath();
    c.ellipse(E.x - 60, T0() + 7, 190 * esce(e / 16), 9 * esce(e / 16), 0, 0, 7);
    c.fill();
    c.restore();
  }
  F.geyser = (c, e, E, s) => getto(c, e, E, s, E.o === "pesce" ? (s && caso(e) > 2 ? "" : "acqua") : E.o, 330 + 420 * E.q);
  F.piena = (c, e, E, s) => {
    F.onda(c, e, E, s);
    getto(c, e, E, s, s && caso(e) > 2 ? "" : "sile", 330 + 420 * 0.8);
    if (s > 0) for (let j = 0; j < 6; j++) { const a = e * 0.12 + j * 1.05; ogg(c, "pesce", e / 2 + j, E.x + Math.cos(a) * 270, T0() - 330 + Math.sin(a) * 210, 48, a + PI / 2, cl(e / 6) * cl((E.fine - e) / 8)); }
  };
  F.colata = (c, e, E, s) => {
    getto(c, e, E, s, "fuso", 300 + 380 * E.q);
    if (s < 0) return;
    // colata di formaggio fuso: calotta sulla testa e lingue che scendono, tutto un pezzo
    const giu = esce(e / 22),
      R0 = 150 + 45 * E.q,
      cima = T0() - 585,
      lingue = 7;
    const sagoma = (g) => {
      c.beginPath();
      c.moveTo(E.x - R0 - g, cima + 120);
      c.bezierCurveTo(E.x - R0 - g, cima - 26 - g, E.x + R0 + g, cima - 26 - g, E.x + R0 + g, cima + 120);
      const w = (2 * (R0 + g)) / lingue;
      for (let q = lingue - 1; q >= 0; q--) {
        const xs = E.x - R0 - g + q * w,
          l = cima + 150 + (90 + 250 * E.q * (0.35 + 0.65 * caso(q * 3 + 2))) * giu + 9 * Math.sin(e * 0.13 + q * 2) + g,
          m = w * 0.13;
        c.lineTo(xs + w - m + g * 0.4, cima + 150);
        c.bezierCurveTo(xs + w - m * 1.6 + g * 0.4, l - 60, xs + w - m * 0.4 + g * 0.4, l, xs + w / 2, l);
        c.bezierCurveTo(xs + m * 0.4 - g * 0.4, l, xs + m * 1.6 - g * 0.4, l - 60, xs + m - g * 0.4, cima + 150);
        if (q) c.quadraticCurveTo(xs, cima + 112, xs - m, cima + 150);
      }
      c.closePath();
    };
    c.save();
    c.globalAlpha = cl(e / 6) * cl((E.fine - e) / 10);
    c.fillStyle = "#5a2a08";
    sagoma(8);
    c.fill();
    const oro = c.createLinearGradient(0, cima, 0, cima + 460);
    oro.addColorStop(0, "#ffe27a");
    oro.addColorStop(0.35, "#ffbe2e");
    oro.addColorStop(1, "#ee8f12");
    c.fillStyle = oro;
    sagoma(0);
    c.fill();
    c.lineCap = "round";
    c.strokeStyle = "rgba(255,250,214,.9)";
    for (let q = 0; q < lingue; q++) {
      const w = (2 * R0) / lingue,
        x = E.x - R0 + (q + 0.32) * w,
        l = (60 + 190 * E.q * (0.35 + 0.65 * caso(q * 3 + 2))) * giu;
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(x, cima + 120 - 22 * Math.sin((PI * (q + 0.5)) / lingue));
      c.lineTo(x + 2, cima + 130 + l);
      c.stroke();
    }
    c.fillStyle = "rgba(255,255,236,.85)";
    c.beginPath();
    c.ellipse(E.x - R0 * 0.42, cima + 44, 46, 15, -0.45, 0, 7);
    c.fill();
    c.restore();
    for (let j = 0; j < 7; j++) {
      const t = (e + j * 7) % 26;
      if (e > 12) ogg(c, "fuso", t / 3 + j, E.x + (caso(j) - 0.5) * 2 * R0, T0() - 330 + 0.5 * t * t, 34, 0, cl((26 - t) / 6) * cl((E.fine - e) / 10));
    }
  };
  F.sommerge = (c, e, E, s) => {
    // cupola di polenta che cade e cola
    if (s < 0) return;
    const y = e < 7 ? cadi(e, -300, T0() - 330, 7) : T0() - 330 + 60 * dolce((e - 7) / 30);
    ogg(c, "polenta", e / 3, E.x, y, 235, PI / 2 + 0.06 * Math.sin(e * 0.4), cl((E.fine - e) / 10));
    if (e > 7) getto(c, e - 7, Object.assign({}, E, { fine: E.fine - 7 }), 1, "polenta", 200);
  };
  F.fiammata = (c, e, E, s) => {
    const al = cl(e / 5) * cl((E.fine - e) / 12),
      H = 240 + 320 * E.q;
    c.save();
    c.globalCompositeOperation = "lighter";
    // lingue morbide: sbuffi che salgono, si stringono e cambiano colore; il cuore chiaro resta in basso
    for (let j = 0; j < 34; j++) {
      if (j % 2 !== (s < 0 ? 0 : 1)) continue;
      const per = 18 + 8 * caso(j + 4),
        t = ((e + caso(j) * per) % per) / per,
        largo = 330 * (1 - 0.75 * t),
        x = E.x + (caso(j * 3) - 0.5) * largo + 30 * Math.sin(t * 8 + j),
        y = T0() - 20 - H * 1.15 * t,
        r = (118 - 78 * t) * (0.7 + 0.5 * caso(j + 2));
      c.save();
      c.translate(x, y);
      c.scale(0.72, 1.35);
      luce(c, t < 0.12 && j % 3 === 0 ? E.col2 : t < 0.55 ? E.col : "#1f9a3a", 0, 0, r * 1.7, r * 1.9, al * 0.62 * Math.sin(PI * Math.min(1, t + 0.12)));
      c.restore();
    }
    for (let j = 0; j < 16 && s > 0; j++) {
      const t = ((e + caso(j + 9) * 24) % 24) / 24;
      c.globalAlpha = al * (1 - t);
      c.fillStyle = E.col2;
      c.fillRect(E.x + (caso(j) - 0.5) * 380 + 40 * Math.sin(t * 6 + j), T0() - 40 - H * 1.7 * t, 7, 7);
    }
    c.restore();
    luce(c, E.col, E.x, T0() - 200, 900, 800, 0.4 * al);
    if (s > 0) F.esplode(c, e, Object.assign({}, E, { q: 0.2 }), 1);
  };
  F.stormo = (c, e, E, s) => {
    const n = Math.round(7 + 10 * E.q);
    for (let j = 0; j < n; j++) {
      const fila = Math.ceil(j / 2),
        lato = j % 2 ? 1 : -1;
      if ((lato > 0) !== s > 0) continue;
      const t = e - fila * 2.6,
        u = t / 26,
        x = E.x + E.dir * (-900 + 1800 * u),
        y = T0() - 210 - 520 * Math.pow(Math.abs(u - 0.5) * 2, 1.7) + lato * fila * 26 + 14 * Math.sin(e * 0.7 + j);
      if (u < -0.1 || u > 1.15) continue;
      c.save();
      c.translate(x, y);
      c.scale(E.dir, 1);
      c.rotate((u < 0.5 ? 1 : -1) * 0.5 * Math.abs(u - 0.5) * 2 + 0.12 * Math.sin(e + j));
      if (E.o === "anatra") {
        // ali che battono
        const b = Math.sin(e * 1.1 + j) * 62;
        [["#120a18", 6], ["#a89072", 0]].forEach(([q, g]) => {
          c.fillStyle = q;
          c.beginPath();
          c.moveTo(-24 - g, -10);
          c.quadraticCurveTo(-46, -30 - b, -62 - g, -26 - b * 1.5);
          c.quadraticCurveTo(4 + g, -40 - b * 0.6, 24 + g, -8);
          c.fill();
        });
      }
      OBJ(c, E.o, e / 2 + j, 64);
      c.restore();
      if (Math.abs(u - 0.5) < 0.06) scoppio(c, E.x, y, 3, 10, E.col, 70);
    }
  };
  F.morso = (c, e, E, s) => {
    if (s < 0) return;
    // tagliola: due file di denti che si chiudono
    const u = e < 6 ? cl(e / 6) : 1,
      a = cl((26 - e) / 8),
      y = T0() - 230;
    if (a <= 0) return;
    c.save();
    c.globalAlpha = a;
    for (let v = -1; v <= 1; v += 2) {
      c.save();
      c.translate(E.x, y + v * (300 * (1 - u * u) + 6));
      [["#120a18", 9], ["#fffbe8", 0]].forEach(([q, g]) => {
        c.fillStyle = q;
        c.beginPath();
        c.moveTo(-180 - g, v * (70 + g));
        for (let j = 0; j < 7; j++) {
          c.lineTo(-180 + j * 51.4 + 25.7, -v * (58 + g));
          c.lineTo(-180 + (j + 1) * 51.4, v * 30);
        }
        c.lineTo(180 + g, v * (70 + g));
        c.fill();
      });
      c.fillStyle = E.col;
      c.fillRect(-186, v > 0 ? 62 : -92, 372, 30);
      c.restore();
    }
    c.restore();
    if (e > 5) F.esplode(c, e - 5, Object.assign({}, E, { q: 0.05 }), 1);
  };
  F.tagli = (c, e, E, s) => {
    if (s < 0) return;
    const n = 6;
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let j = 0; j < n; j++) {
      const t = e - j * 2.6;
      if (t < 0 || t > 13) continue;
      const a = -0.9 + 1.9 * caso(E.seme + j) + (j % 2 ? PI / 2 : 0),
        l = 420 * esce(t / 4),
        w = 26 * (1 - t / 13);
      c.save();
      c.translate(E.x + (caso(j + E.seme) - 0.5) * 90, T0() - 240 + (caso(j * 4) - 0.5) * 160);
      c.rotate(a);
      [[E.col, w * 1.9, 0.5], ["#ffffff", w * 0.7, 1]].forEach(([q, h, b]) => {
        c.globalAlpha = b * (1 - t / 13);
        c.fillStyle = q;
        c.beginPath();
        c.moveTo(-l, 0);
        c.quadraticCurveTo(0, -h, l, 0);
        c.quadraticCurveTo(0, h, -l, 0);
        c.fill();
      });
      c.restore();
    }
    c.restore();
    F.esplode(c, e, Object.assign({}, E, { q: 0.05 }), 1);
  };
  F.catene = (c, e, E, s) => {
    const id = E.o === "catena2" ? "nfc43" : "nfc5",
      al = cl((E.fine - e) / 8),
      u = esce(e / 8),
      n = E.q > 0.6 ? 6 : 3;
    c.save();
    c.globalAlpha = al;
    for (let j = 0; j < n; j++) {
      if ((j % 2 ? 1 : -1) !== s) continue;
      const a = (j * 2 * PI) / n + 0.5,
        x0 = E.x + Math.cos(a) * 1000,
        y0 = T0() - 240 - Math.abs(Math.sin(a)) * 900,
        y1 = T0() - 90 - 300 * caso(j);
      c.save();
      c.translate(E.x, y1);
      c.scale(2.1, 2.1);
      const fx = ((x0 - E.x) / 2.1) * (1 - u) + (-95 * Math.sign(Math.cos(a))) * u;
      N.frusta(c, id, [(x0 - E.x) / 2.1, (y0 - y1) / 2.1, (x0 - E.x) / 5, 40 * (1 - u), 20 * Math.sin(e * 0.9 + j) * (1 - u), 26, fx, 6], e);
      c.restore();
    }
    // giri attorno al corpo
    if (e > 6)
      for (let j = 0; j < 3; j++) {
        c.save();
        c.translate(E.x, T0() - 130 - j * 95);
        c.scale(1.9, 1.9);
        N.frusta(c, id, s < 0 ? [-62, 0, -56, -22, 56, -22, 62, 0] : [-62, 0, -56, 24, 56, 24, 62, 0], e);
        c.restore();
      }
    c.restore();
    if (s > 0 && e < 14) scoppio(c, E.x, T0() - 240, e - 6, 12, E.col, 150);
  };
  F.inchioda = (c, e, E, s) => {
    if (s < 0) return;
    for (let j = 0; j < 13; j++) {
      const t = e - j * 2,
        a = -PI * (j / 12),
        x = E.x + Math.cos(a) * 190,
        y = T0() - 210 + Math.sin(a) * 250;
      if (t < 0) continue;
      const u = Math.pow(cl(t / 4), 2);
      ogg(c, "chiodo", 0, x + Math.cos(a) * 620 * (1 - u), y + Math.sin(a) * 620 * (1 - u), 66, a + PI / 2 - 0.45, cl((E.fine - e) / 8));
      if (t > 3) scoppio(c, x, y, t - 4, 8, E.col, 42);
    }
  };
  F.ventaglio = (c, e, E, s) => {
    const n = E.q > 0.6 ? 13 : 7,
      ap = esce(e / 10),
      via = Math.max(0, e - 22);
    for (let j = 0; j < n; j++) {
      const a = -PI / 2 + (j - (n - 1) / 2) * 0.23 * ap,
        t = Math.max(0, via - j * 1.1),
        r = 300 * cl(e / 6) + t * 34;
      if (t > 0 !== s > 0 && !(t === 0 && s < 0)) continue;
      ogg(c, E.o, t > 0 ? t : e < 10 ? 1 : 0, E.x + Math.cos(a) * r, T0() - 210 + Math.sin(a) * r, 92, a + PI / 2 + t * 0.22, cl((E.fine - e) / 8));
    }
    if (s > 0 && E.q > 0.6 && e > 8) F.stelle(c, e - 8, E, 1);
  };
  F.rimbalzi = (c, e, E, s) => {
    const fun = [[-250, -480], [250, -430], [0, -640]],
      al = cl(e / 5) * cl((E.fine - e) / 8);
    if (s < 0) {
      fun.forEach(([dx, dy], j) => {
        const acc = Math.sin(e * 0.9 + j * 2) > 0.2;
        c.save();
        c.globalAlpha = al;
        c.translate(E.x + dx, T0() + dy);
        luce(c, acc ? "#ff4a8a" : "#4ac8ff", 0, 0, 280, 280, al * (acc ? 0.9 : 0.4));
        [[74, "#120a18"], [66, "#e8ecf6"], [54, acc ? "#ff3c78" : "#8a1f4a"], [36, "#fff4d0"], [22, acc ? "#ffd23c" : "#c0501e"]].forEach(([r, q]) => {
          c.fillStyle = q;
          c.beginPath();
          c.arc(0, 0, r * (acc ? 1.08 : 1), 0, 7);
          c.fill();
        });
        c.restore();
      });
      return;
    }
    const tappe = [[0, -240], [-250, -480], [180, -120], [250, -430], [-120, -90], [0, -640], [60, -240]],
      quante = E.q > 0.6 ? 3 : 1;
    for (let b = 0; b < quante; b++) {
      const t = (e + b * 9) / 6,
        k = Math.floor(t) % (tappe.length - 1),
        u = t - Math.floor(t),
        p = tappe[k],
        q = tappe[k + 1];
      for (let j = 4; j >= 0; j--) {
        const w = Math.max(0, u - j * 0.09);
        ogg(c, "sfera", 0, E.x + p[0] + (q[0] - p[0]) * w, T0() + p[1] + (q[1] - p[1]) * w, 40, 0, al * (j ? 0.16 : 1));
      }
      c.save();
      c.globalAlpha = al * (1 - u);
      c.font = "900 54px 'Arial Black',Impact,Arial";
      c.textAlign = "center";
      c.lineWidth = 11;
      c.strokeStyle = "#120a18";
      const pt = [100, 500, 1000, 250, 5000, 750][(k + b) % 6];
      c.strokeText(pt, E.x + p[0], T0() + p[1] - 74 - 50 * u);
      c.fillStyle = "#ffe63c";
      c.fillText(pt, E.x + p[0], T0() + p[1] - 74 - 50 * u);
      c.restore();
    }
  };
  F.scossa = (c, e, E, s) => {
    if (s < 0) return crepe(c, E.x, E.seme, esce(e / 8), 0.7 * cl((E.fine - e) / 10), E.col);
    for (let j = 0; j < 3; j++) if ((e + j) % 5 < 3) fulmine(c, E.x + (caso(e + j) - 0.5) * 300, T0() - 480, E.x + (caso(e * 2 + j) - 0.5) * 220, T0(), Math.floor(e / 2) + j * 31, 4, E.col, cl((24 - e) / 8));
  };
  F.crepa = (c, e, E, s) => {
    if (s < 0) return crepe(c, E.x, E.seme, esce(e / 8), cl((E.fine - e) / 12), E.col);
    for (let j = 0; j < 12; j++) {
      const v = j % 2 ? 1 : -1,
        q = esce(e / 24);
      fumo(c, null, j, E.x + v * (40 + (60 + 30 * j) * q), T0() - 14 - 70 * q * caso(j), 34 + 46 * q, 0.7 * (1 - e / 32));
    }
    F.esplode(c, e, Object.assign({}, E, { o: "sasso", q: 0.05 }), 1);
  };
  F.crollo = (c, e, E, s) => {
    F.crepa(c, e, E, s);
    F.pioggia(c, e, Object.assign({}, E, { o: "sasso", q: 0.9 }), s);
    // punte di roccia dal suolo
    for (let j = 0; j < 9; j++) {
      if ((j % 2 ? 1 : -1) !== s) continue;
      const h = (110 + 190 * caso(j)) * esce((e - j) / 6) * dolce((E.fine - e) / 12),
        x = E.x + (j - 4) * 78,
        w = 0;
      if (h < 3 + w) continue;
      c.save();
      c.beginPath();
      c.rect(x - 300, T0() - 900, 600, 918);
      c.clip();
      ogg(c, "spuntone", 0, x, T0() + 170 - h, 175 + 30 * caso(j + 2), (j - 4) * 0.07, 1);
      c.restore();
    }
  };
  F.budino = (c, e, E, s) => {
    if (s < 0) return;
    for (let j = 0; j < 4; j++) {
      const t = e - j * 5;
      if (t > 0 && t < 18) anello(c, j % 2 ? E.col2 : E.col, E.x, T0() - 210, 60 + 300 * esce(t / 16), 24 * (1 - t / 18), 1 - t / 18, 0.8 + 0.2 * Math.sin(t));
    }
    F.stelle(c, e, E, 1);
  };
  F.sonoro = (c, e, E, s) => {
    const al = cl(e / 4) * cl((E.fine - e) / 10);
    if (s < 0) {
      // muro di casse con equalizzatore
      const n = E.q > 0.6 ? 15 : 9;
      c.save();
      for (let j = 0; j < n; j++) {
        const x = E.x + (j - (n - 1) / 2) * 62,
          v = Math.abs(Math.sin(e * 0.42 + j * 1.3)) * (0.4 + 0.6 * caso(j + Math.floor(e / 6))),
          p = Math.ceil(v * 11);
        for (let k = 0; k < p; k++) {
          c.globalAlpha = al * 0.95;
          c.fillStyle = k > 8 ? "#ff3c4a" : k > 5 ? "#ffd23c" : E.col;
          c.fillRect(x - 25, T0() - 40 - k * 44, 50, 34);
          c.fillStyle = "rgba(255,255,255,.4)";
          c.fillRect(x - 25, T0() - 40 - k * 44, 50, 8);
        }
      }
      c.restore();
      return;
    }
    for (let j = 0; j < 6; j++) {
      const t = (e + j * 5) % 30;
      if (e < t) continue;
      anello(c, j % 2 ? E.col2 : E.col, E.x, T0() - 230, 40 + t * 15, 20 * (1 - t / 30), al * (1 - t / 30));
    }
    note(c, e, E, al);
    if (E.o === "disco" && E.q > 0.6) F.vortice(c, e, Object.assign({}, E, { q: 0.1 }), 1);
  };
  function note(c, e, E, al) {
    c.save();
    c.font = "900 78px Arial";
    c.textAlign = "center";
    for (let j = 0; j < 12; j++) {
      const t = (e + caso(j) * 40) % 40,
        x = E.x + (caso(j * 3) - 0.5) * 520 + 34 * Math.sin(t * 0.2 + j),
        y = T0() - 60 - t * 13;
      c.globalAlpha = al * (1 - t / 40) * cl(t / 5);
      c.lineWidth = 10;
      c.strokeStyle = "#120a18";
      const g = ["♪", "♫", "♬"][j % 3];
      c.strokeText(g, x, y);
      c.fillStyle = ["#ffd23c", E.col, "#46e4da", "#ff5a9a"][j % 4];
      c.fillText(g, x, y);
    }
    c.restore();
  }
  F.fulmini = (c, e, E, s) => {
    if (s < 0) return crepe(c, E.x, E.seme, esce(e / 6), cl((E.fine - e) / 12), E.col);
    const n = E.q > 0.6 ? 6 : 3;
    for (let j = 0; j < n; j++) {
      const t = e - j * 6;
      if (t < 0 || t > 12 || (t > 4 && t % 3 === 0)) continue;
      const x = E.x + (j % 2 ? 1 : -1) * 190 * caso(E.seme + j);
      fulmine(c, x + 160 * (caso(j) - 0.5), -60, x, T0(), E.seme + j * 17 + Math.floor(t / 3), 7, E.col, 1 - t / 13);
      luce(c, "#ffffff", x, T0(), 460, 200, 0.9 * (1 - t / 12));
    }
    F.esplode(c, e, Object.assign({}, E, { q: 0.1 }), 1);
  };
  F.concerto = (c, e, E, s) => {
    // fari da palco, fulmini, note e pedalini che piovono
    if (s < 0) {
      c.save();
      c.globalCompositeOperation = "lighter";
      const al = cl(e / 5) * cl((E.fine - e) / 10);
      for (let j = 0; j < 7; j++) {
        const x = E.x + (j - 3) * 170,
          a = 0.5 * Math.sin(e * 0.13 + j * 1.1),
          q = ["#ff4a3c", "#ffc23c", "#4ac8ff", "#ff4fc0"][j % 4];
        c.save();
        c.translate(x, -80);
        c.rotate(a);
        const g = c.createLinearGradient(0, 0, 0, 1050);
        g.addColorStop(0, q);
        g.addColorStop(1, q + "00");
        c.globalAlpha = 0.5 * al;
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-16, 0);
        c.lineTo(16, 0);
        c.lineTo(150, 1050);
        c.lineTo(-150, 1050);
        c.fill();
        c.restore();
      }
      c.restore();
      F.sonoro(c, e, E, -1);
      return;
    }
    F.fulmini(c, e, Object.assign({}, E, { q: 1, o: "pedale1" }), 1);
    ["pedale0", "pedale1", "pedale2"].forEach((o, j) => F.pioggia(c, e, Object.assign({}, E, { o, q: 0.22, seme: E.seme + j * 40 }), 1));
    note(c, e, E, cl(e / 5) * cl((E.fine - e) / 10));
  };
  F.raggi = (c, e, E, s) => {
    if (s < 0) return;
    const n = E.q > 0.6 ? 7 : 3,
      al = cl((E.fine - e) / 8),
      cy = T0() - 240;
    for (let j = 0; j < n; j++) {
      const t = e - j * 3;
      if (t < 0) continue;
      c.save();
      c.translate(E.x, cy);
      c.rotate((j * PI) / n + 0.25 + 0.05 * Math.sin(e * 0.2 + j));
      c.globalAlpha = al;
      N.raggio(c, -1300, 1300 * cl(t / 4), 0, e, al * (t < 14 ? 1 : 0.45));
      c.restore();
    }
    // mirino e quote del rilievo
    c.save();
    c.globalAlpha = al * cl(e / 5);
    c.translate(E.x, cy);
    c.strokeStyle = "#fff";
    c.lineWidth = 5;
    for (let j = 0; j < 2; j++) {
      c.save();
      c.rotate((j ? -1 : 1) * e * 0.06);
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.arc(0, 0, 130 + j * 48, (k * PI) / 2 + 0.2, (k * PI) / 2 + 1.15);
        c.stroke();
      }
      c.restore();
    }
    c.font = "bold 34px 'Courier New',monospace";
    c.fillStyle = "#ffd8dc";
    ["H +" + (e * 0.37).toFixed(2), "N 45°39'57\"", "E 12°14'42\"", "DIST " + (e * 1.31).toFixed(3)].forEach((q, j) => c.fillText(q, 210, -120 + j * 42));
    c.restore();
    scoppio(c, E.x, cy, (e % 9) + 1, 10, E.col, 110);
  };
  F.progetto = (c, e, E, s) => {
    const al = cl(e / 6) * cl((E.fine - e) / 8);
    if (s < 0) {
      // la scena diventa un disegno tecnico
      c.save();
      c.globalAlpha = 0.62 * al;
      c.fillStyle = "#0b3a78";
      c.fillRect(-100, -100, 2200, 1300);
      c.globalAlpha = 0.5 * al;
      c.strokeStyle = "#8fd8ff";
      c.lineWidth = 1.5;
      c.beginPath();
      for (let x = 0; x < 1960; x += 60) {
        c.moveTo(x, 0);
        c.lineTo(x, 1080);
      }
      for (let y = 0; y < 1080; y += 60) {
        c.moveTo(0, y);
        c.lineTo(1920, y);
      }
      c.stroke();
      c.globalAlpha = al;
      c.lineWidth = 3;
      c.strokeStyle = "#e8fbff";
      const p = 1500 * esce(e / 16);
      c.beginPath();
      for (let j = 0; j < 14; j++) {
        const a = (j * PI) / 7;
        c.moveTo(E.x, T0() - 330);
        c.lineTo(E.x + Math.cos(a) * p, T0() - 330 + Math.sin(a) * p);
      }
      c.stroke();
      c.restore();
      return;
    }
    c.save();
    c.globalAlpha = al;
    c.strokeStyle = c.fillStyle = "#e8fbff";
    c.lineWidth = 4;
    const w = 190 * esce(e / 10);
    c.setLineDash([18, 10]);
    c.strokeRect(E.x - w, T0() - 500, 2 * w, 510);
    c.setLineDash([]);
    c.beginPath();
    c.moveTo(E.x - w, T0() - 545);
    c.lineTo(E.x + w, T0() - 545);
    c.moveTo(E.x + w + 44, T0() - 500);
    c.lineTo(E.x + w + 44, T0());
    c.stroke();
    c.font = "bold 40px 'Courier New',monospace";
    c.textAlign = "center";
    c.fillText((w / 100).toFixed(2) + " m", E.x, T0() - 562);
    c.save();
    c.translate(E.x + w + 88, T0() - 250);
    c.rotate(-PI / 2);
    c.fillText("ABUSO EDILIZIO", 0, 0);
    c.restore();
    c.restore();
    F.raffica(c, e - 8, E, 1);
  };
  F.gru = (c, e, E, s) => {
    if (s < 0) return e > 11 ? crepe(c, E.x, E.seme, esce((e - 11) / 8), cl((E.fine - e) / 12), E.col) : 0;
    // la gru sgancia una trave di cantiere
    const cala = e < 6 ? 0 : cl((e - 6) / 5),
      y = -40 + 60 * Math.sin(e * 0.3) * (1 - cala) + (T0() - 130) * cala * cala,
      su = dolce((e - 42) / 12) * 1100;
    c.save();
    c.globalAlpha = cl((E.fine - e) / 6);
    c.translate(E.x, y - su);
    c.strokeStyle = "#120a18";
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(-300, -40);
    c.lineTo(0, -260);
    c.lineTo(300, -40);
    c.moveTo(0, -260);
    c.lineTo(0, -1400);
    c.stroke();
    c.rotate(0.03 * Math.sin(e * 0.8));
    c.fillStyle = "#120a18";
    c.fillRect(-368, -52, 736, 112);
    const g = c.createLinearGradient(0, -44, 0, 52);
    g.addColorStop(0, "#ffd24a");
    g.addColorStop(0.18, "#f0a01e");
    g.addColorStop(0.2, "#a85a10");
    g.addColorStop(0.8, "#c87418");
    g.addColorStop(0.82, "#ffc23c");
    g.addColorStop(1, "#8a4408");
    c.fillStyle = g;
    c.fillRect(-360, -44, 720, 96);
    c.fillStyle = "#1a1018";
    for (let j = 0; j < 9; j++) {
      c.beginPath();
      c.moveTo(-350 + j * 80, 28);
      c.lineTo(-318 + j * 80, 28);
      c.lineTo(-340 + j * 80, -20);
      c.lineTo(-372 + j * 80 + 12, -20);
      c.fill();
    }
    c.fillStyle = "#fff4d0";
    c.font = "900 50px 'Arial Black',Impact,Arial";
    c.textAlign = "center";
    c.lineWidth = 12;
    c.strokeText("SCIA IN SANATORIA", 0, 20, 660);
    c.fillText("SCIA IN SANATORIA", 0, 20, 660);
    c.restore();
    if (e > 11) {
      for (let j = 0; j < 16; j++) fumo(c, null, j, E.x + (j % 2 ? 1 : -1) * (100 + 36 * j * esce((e - 11) / 18)), T0() - 24, 62 + 30 * esce((e - 11) / 18), 0.8 * (1 - (e - 11) / 26));
      F.pioggia(c, e - 11, Object.assign({}, E, { o: "rotolo", q: 0.4 }), 1);
    }
  };
  F.timbro = (c, e, E, s) => {
    F.pioggia(c, e, Object.assign({}, E, { q: 0.8 }), s);
    if (s < 0) return;
    const giu = e < 9 ? Math.pow(e / 9, 3) : 1 - dolce((e - 13) / 10),
      y = T0() - 1050 + 760 * giu;
    if (e > 8) {
      c.save();
      c.globalAlpha = cl((E.fine - e) / 8) * 0.95;
      c.translate(E.x + E.dir * 40, T0() - 96);
      c.rotate(-0.12);
      const k = 1 + 0.4 * Math.exp(-(e - 9) * 0.5);
      c.scale(k, k);
      c.strokeStyle = c.fillStyle = "#e01e28";
      c.lineWidth = 15;
      c.strokeRect(-300, -84, 600, 168);
      c.lineWidth = 5;
      c.strokeRect(-280, -64, 560, 128);
      c.font = "900 92px 'Arial Black',Impact,Arial";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("DA PAGARE", 0, 5, 530);
      c.restore();
    }
    if (e < 24) {
      c.save();
      c.translate(E.x, y);
      c.fillStyle = "#120a18";
      c.fillRect(-318, 150, 636, 104);
      c.fillStyle = "#7a2a1a";
      c.fillRect(-308, 158, 616, 86);
      c.fillStyle = "#b0482a";
      c.fillRect(-308, 158, 616, 22);
      c.beginPath();
      c.moveTo(-70, 158);
      c.bezierCurveTo(-34, 60, -84, -20, -92, -90);
      c.arc(0, -100, 96, PI, 0);
      c.bezierCurveTo(84, -20, 34, 60, 70, 158);
      const g = c.createLinearGradient(-96, 0, 96, 0);
      g.addColorStop(0, "#ffb46a");
      g.addColorStop(0.4, "#a8481e");
      g.addColorStop(1, "#3c1410");
      c.fillStyle = g;
      c.fill();
      c.lineWidth = 9;
      c.strokeStyle = "#120a18";
      c.stroke();
      c.restore();
    }
  };
  F.stampa = (c, e, E, s) => {
    // foglio gigante che si srotola sulla vittima, con la pianta stampata sopra
    if (s < 0) return;
    const L = 1560 * esce(e / 22),
      x0 = E.x - E.dir * 800,
      x1 = x0 + E.dir * L,
      al = cl((E.fine - e) / 8),
      onda = (x) => 9 * Math.sin(x * 0.012 - e * 0.35) * cl(1.3 - e / 30),
      h = 172;
    c.save();
    c.globalAlpha = al;
    const bordo = (g) => {
      c.beginPath();
      const a = Math.min(x0, x1) - g, b = Math.max(x0, x1) + g;
      for (let x = a; x < b; x += 40) c.lineTo(x, T0() - h - g + onda(x));
      c.lineTo(b, T0() - h - g + onda(b));
      for (let x = b; x > a; x -= 40) c.lineTo(x, T0() + 22 + g + onda(x + 90));
      c.lineTo(a, T0() + 22 + g + onda(a + 90));
      c.closePath();
    };
    c.fillStyle = "#120a18";
    bordo(7);
    c.fill();
    const carta = c.createLinearGradient(0, T0() - h, 0, T0() + 22);
    carta.addColorStop(0, "#fffdf4");
    carta.addColorStop(0.7, "#efe6d0");
    carta.addColorStop(1, "#c9b996");
    c.fillStyle = carta;
    bordo(0);
    c.fill();
    c.clip();
    // prospetto: ogni casa ha altezza, tetto, finestre e portico propri
    let x = E.x - 790;
    for (let k = 0; x < E.x + 800; k++) {
      const w = 96 + 62 * caso(k * 3 + 1), hh = 74 + 58 * caso(k * 5 + 2), y = T0() - 4 + onda(x), n = w > 128 ? 3 : 2, p = w / n;
      c.fillStyle = ["#f3c9a0", "#e9a98a", "#f2deac", "#c9d6c0", "#e6b7b0"][k % 5];
      c.fillRect(x, y - hh, w, hh);
      c.fillStyle = "#b4573a";
      c.beginPath();
      c.moveTo(x - 7, y - hh);
      c.lineTo(x + w * 0.5, y - hh - 22);
      c.lineTo(x + w + 7, y - hh);
      c.fill();
      c.strokeStyle = "#22304e";
      c.lineWidth = 3;
      c.strokeRect(x, y - hh, w, hh);
      c.stroke();
      for (let q = 0; q < n; q++) {
        const cx = x + p * (q + 0.5);
        c.fillStyle = "#33446a";
        c.beginPath();
        c.arc(cx, y - 26, p * 0.3, PI, 0);
        c.lineTo(cx + p * 0.3, y);
        c.lineTo(cx - p * 0.3, y);
        c.fill();
        for (let f = y - 62; f > y - hh + 8; f -= 34) {
          c.fillRect(cx - 7, f - 12, 14, 22);
          c.fillStyle = "#3f7a5c";
          c.fillRect(cx - 15, f - 12, 7, 22);
          c.fillRect(cx + 8, f - 12, 7, 22);
          c.fillStyle = "#33446a";
        }
      }
      x += w;
    }
    // quota generale
    c.strokeStyle = c.fillStyle = "#c22434";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(E.x - 760, T0() + 10);
    c.lineTo(E.x + 760, T0() + 10);
    c.stroke();
    c.restore();
    c.save();
    c.globalAlpha = al * cl((e - 12) / 3);
    c.translate(E.x + E.dir * 250, T0() - 96);
    c.rotate(-0.12);
    const kk = 1 + 1.2 * Math.exp(-(e - 12) * 0.5);
    c.scale(kk, kk);
    c.strokeStyle = c.fillStyle = "#e01e28";
    c.lineWidth = 9;
    c.strokeRect(-140, -42, 280, 84);
    c.font = "900 64px 'Arial Black',Impact,Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("BOZZA", 0, 4, 250);
    c.restore();
    ogg(c, "rotolo", 0, x1, T0() - 90, 175, (PI / 2) * 0.98 + e * 0.1, al);
    // testina di stampa
    luce(c, E.col, x1, T0() - 80, 300, 460, al);
  };
  F.campanone = (c, e, E, s) => {
    const cade = 7;
    if (s < 0) return e > cade ? crepe(c, E.x, E.seme, esce((e - cade) / 8), cl((E.fine - e) / 12), E.col) : 0;
    const t = Math.max(0, e - cade),
      su = dolce((e - 46) / 12);
    c.save();
    c.translate(E.x, (e < cade ? cadi(e, -900, 0, cade) : 0) + T0() - 318 - 900 * su);
    c.rotate(0.13 * Math.sin(t * 0.55) * Math.exp(-t * 0.02));
    N.oggetto(c, "campana", 0, 285);
    c.restore();
    if (e >= cade)
      for (let j = 0; j < 5; j++) {
        const q = (t + j * 9) % 45;
        if (t >= q) anello(c, j % 2 ? E.col2 : E.col, E.x, T0() - 260, 200 + q * 17, 24 * (1 - q / 45), (1 - q / 45) * (1 - su), 0.8);
      }
  };
  F.spettri = (c, e, E, s) => {
    const al = cl(e / 8) * cl((E.fine - e) / 10);
    F.nebbia(c, e, Object.assign({}, E, { q: E.q * 0.7 }), s);
    const n = Math.round(3 + 5 * E.q);
    for (let j = 0; j < n; j++) {
      if ((j % 2 ? 1 : -1) !== s) continue;
      const a = e * 0.09 + (j * 2 * PI) / n,
        x = E.x + Math.cos(a) * (190 + 46 * j),
        y = T0() - 300 - 40 * j + 50 * Math.sin(e * 0.13 + j),
        r = 58 + 22 * caso(j);
      c.save();
      c.globalAlpha = 0.86 * al;
      c.translate(x, y);
      c.scale(Math.sin(a) > 0 ? -1 : 1, 1);
      luce(c, E.col, 0, 0, r * 5, r * 5, 0.5 * al);
      const g = c.createLinearGradient(0, -r, 0, r * 1.8);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.5, E.col);
      g.addColorStop(1, E.col + "00");
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, r, PI, 0);
      for (let k = 0; k <= 6; k++) c.lineTo(r - (k * r) / 3, r * 1.5 + (k % 2 ? -18 : 20) + 9 * Math.sin(e * 0.4 + k));
      c.fill();
      c.fillStyle = "#06201c";
      c.beginPath();
      c.ellipse(-r * 0.32, -r * 0.1, r * 0.16, r * 0.24, 0, 0, 7);
      c.ellipse(r * 0.32, -r * 0.1, r * 0.16, r * 0.24, 0, 0, 7);
      c.ellipse(0, r * 0.45, r * 0.25, r * (0.2 + 0.12 * Math.sin(e * 0.5)), 0, 0, 7);
      c.fill();
      c.fillStyle = "#ff9a2e";
      c.fillRect(-r * 0.15, r * 0.24, r * 0.13, r * 0.26);
      c.fillRect(r * 0.02, r * 0.24, r * 0.13, r * 0.26);
      c.restore();
    }
  };
  F.nebbia = (c, e, E, s) => {
    const al = cl(e / 8) * cl((E.fine - e) / 14),
      n = Math.round(10 + 14 * E.q);
    for (let j = 0; j < n; j++) {
      if ((j % 2 ? 1 : -1) !== s) continue;
      const t = (e + caso(j) * 50) % 50;
      fumo(c, E.col, j, E.x + (caso(j * 3) - 0.5) * 420 + 60 * Math.sin(t * 0.08 + j), T0() - 40 - t * 9 * (0.5 + caso(j)), 80 + 60 * caso(j + 5) + t, al * 0.85 * Math.sin((PI * t) / 50));
    }
  };
  F.teiera = (c, e, E, s) => {
    F.nebbia(c, e, E, s);
    if (s < 0) return;
    // tazza da tè gigante che si rovescia
    const g0 = dolce((e - 8) / 12) * (1 - dolce((e - 44) / 10));
    c.save();
    c.globalAlpha = cl(e / 5) * cl((E.fine - e) / 6);
    if (e > 14) {
      c.globalAlpha *= 0.8;
      const w = 44 * g0;
      const q = c.createLinearGradient(E.x - w, 0, E.x + w, 0);
      q.addColorStop(0, "#c8641e");
      q.addColorStop(0.3, "#ffe0a0");
      q.addColorStop(0.55, "#f09a3c");
      q.addColorStop(1, "#b8541466");
      c.fillStyle = q;
      const y0 = T0() - 520, y1 = T0() - 40;
      c.beginPath();
      for (let q = 0; q <= 12; q++) c.lineTo(E.x - w * (0.55 + 0.55 * Math.pow(q / 12, 2)) + 9 * Math.sin(q * 1.3 - e * 0.9), y0 + ((y1 - y0) * q) / 12);
      for (let q = 12; q >= 0; q--) c.lineTo(E.x + w * (0.55 + 0.55 * Math.pow(q / 12, 2)) + 9 * Math.sin(q * 1.1 - e * 0.9), y0 + ((y1 - y0) * q) / 12);
      c.fill();
      c.fillStyle = "#ffdf9e";
      c.beginPath();
      c.ellipse(E.x, y1, w * 2.6, 20, 0, 0, 7);
      c.fill();
      for (let j = 0; j < 14; j++) {
        const t = (e + j * 3) % 14, v = (caso(j) - 0.5) * 34;
        c.beginPath();
        c.arc(E.x + v * t, y1 - (12 + 9 * caso(j + 4)) * t + 1.1 * t * t, 5 + 7 * caso(j + 8), 0, 7);
        c.fill();
      }
    }
    c.translate(E.x - E.dir * 128, T0() - 505);
    c.scale(0.7, 0.7);
    c.rotate(E.dir * 1.15 * g0);
    c.lineWidth = 12;
    c.strokeStyle = "#120a18";
    c.beginPath();
    c.arc(-E.dir * 178, 14, 62, 0, 7);
    c.lineWidth = 42;
    c.stroke();
    c.lineWidth = 22;
    c.strokeStyle = "#f6ead2";
    c.stroke();
    c.beginPath();
    c.moveTo(-170, -90);
    c.bezierCurveTo(-160, 130, -80, 150, 0, 150);
    c.bezierCurveTo(80, 150, 160, 130, 170, -90);
    c.closePath();
    const h = c.createLinearGradient(-170, 0, 170, 0);
    h.addColorStop(0, "#fffaf0");
    h.addColorStop(0.55, "#efdcc0");
    h.addColorStop(1, "#a8886c");
    c.fillStyle = h;
    c.fill();
    c.lineWidth = 11;
    c.strokeStyle = "#120a18";
    c.stroke();
    c.fillStyle = "#c8742a";
    c.beginPath();
    c.ellipse(0, -90, 170, 34, 0, 0, 7);
    c.fill();
    c.stroke();
    for (let j = 0; j < 5; j++) {
      c.fillStyle = j % 2 ? "#e04a6a" : "#ff9a3c";
      for (let k = 0; k < 5; k++) {
        c.beginPath();
        c.arc(-110 + j * 55 + 13 * Math.cos(k * 1.256), 26 + (j % 2) * 34 + 13 * Math.sin(k * 1.256), 10, 0, 7);
        c.fill();
      }
      c.fillStyle = "#fff0a0";
      c.beginPath();
      c.arc(-110 + j * 55, 26 + (j % 2) * 34, 8, 0, 7);
      c.fill();
    }
    c.restore();
  };
  F.sepolto = (c, e, E, s) => {
    // la tana: batuffoli che si accumulano fino a coprire, poi esplodono
    const n = Math.round(12 + 26 * E.q),
      bum = E.q > 0.6 ? 42 : 24;
    for (let j = 0; j < n; j++) {
      const d = j % 4 === 0;
      if (d !== s < 0) continue;
      const t = e - (j / n) * (bum - 14),
        riga = Math.floor(Math.sqrt(j) * 1.05),
        x = E.x + (((j * 0.618) % 1) - 0.5) * (440 - riga * 46),
        y = T0() - 30 - riga * 70 * (0.7 + 0.6 * E.q);
      if (t < 0) continue;
      if (e < bum) {
        const tremo = e > bum - 10 ? 7 * Math.sin(e * 2.3 + j) : 0;
        ogg(c, E.o, j + (t < 7 ? t : 7), x + tremo, cadi(t, -200, y, 7) + (t > 7 ? 10 * Math.sin((t - 7) * 0.8) * Math.exp(-(t - 7) * 0.25) : 0), 100 + 34 * caso(j), j, 1);
      } else {
        const q = e - bum,
          a = Math.atan2(y - (T0() - 200), x - E.x);
        ogg(c, E.o, j + q / 2, x + Math.cos(a) * 30 * q, y + Math.sin(a) * 26 * q + 0.5 * q * q, 72, j + q * 0.2, cl(1 - q / 18));
      }
    }
    if (s > 0 && e >= bum) anello(c, "#ffffff", E.x, T0() - 200, 100 + 40 * (e - bum), 26 * (1 - (e - bum) / 16), cl(1 - (e - bum) / 16));
  };
  F.glitch = (c, e, E, s) => {
    if (s < 0) return;
    const al = cl(e / 3) * cl((E.fine - e) / 8);
    F.esplode(c, e, Object.assign({}, E, { q: 0.4 * E.q }), 1);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let j = 0; j < 16; j++) {
      const k = Math.floor(e / 2) * 31 + j;
      c.globalAlpha = 0.4 * al * caso(k);
      c.fillStyle = ["#ff2e88", "#2effe0", "#3c6aff"][j % 3];
      c.fillRect(E.x - 420 + 700 * caso(k + 1), T0() - 560 + 580 * caso(k + 2), 60 + 320 * caso(k + 3), 6 + 26 * caso(k + 4));
    }
    c.restore();
    if (E.q > 0.6)
      for (let j = 0; j < 3; j++) {
        const t = e - 5 - j * 7;
        if (t < 0) continue;
        const x = E.x - 250 + E.dir * [215, -70, 150][j],
          y = T0() - [470, 262, 150][j],
          k = 0.72 * (0.7 + 0.3 * esce(t / 4));
        c.save();
        c.globalAlpha = al;
        c.translate(x + 250, y + 90);
        c.scale(k, k);
        c.translate(-250, -90);
        c.fillStyle = "#120a18";
        c.fillRect(-7, -7, 514, 194);
        c.fillStyle = "#e6e2ee";
        c.fillRect(0, 0, 500, 180);
        c.fillStyle = "#2f5cff";
        c.fillRect(0, 0, 500, 42);
        c.fillStyle = "#fff";
        c.font = "bold 25px Arial";
        c.fillText("Nutria.exe non risponde", 14, 30);
        c.fillStyle = "#ff3c4a";
        c.fillRect(456, 6, 34, 30);
        c.fillStyle = "#1a1424";
        c.font = "bold 28px Arial";
        c.fillText(["Hai provato a riavviare?", "Memoria: 0 neuroni", "Vuoi altre botte?"][j], 26, 92);
        c.fillStyle = "#c8c2d8";
        c.fillRect(180, 116, 140, 46);
        c.fillStyle = "#1a1424";
        c.fillText(j === 2 ? "S\u00cc" : "OK", 230, 149);
        c.restore();
      }
  };
  F.mischia = (c, e, E, s) => {
    F.stormo(c, e, Object.assign({}, E, { q: 0.4 }), s);
    if (s < 0) return;
    // porta da rugby e palla in mezzo ai pali
    const al = cl(e / 6) * cl((E.fine - e) / 8);
    c.save();
    c.globalAlpha = al;
    c.lineCap = "round";
    [[30, "#120a18"], [18, "#fffbe8"]].forEach(([w, q]) => {
      c.lineWidth = w;
      c.strokeStyle = q;
      c.beginPath();
      c.moveTo(E.x - 260, T0() + 10);
      c.lineTo(E.x - 260, T0() - 830 * esce(e / 8));
      c.moveTo(E.x + 260, T0() + 10);
      c.lineTo(E.x + 260, T0() - 830 * esce(e / 8));
      c.moveTo(E.x - 260, T0() - 470);
      c.lineTo(E.x + 260, T0() - 470);
      c.stroke();
    });
    c.restore();
    ogg(c, "rugby", e / 2, E.x, T0() - 260 - 520 * Math.sin((PI * cl((e - 6) / 34)) / 2), 100 + 30 * Math.sin(e * 0.1), 0, al);
    for (let j = 0; j < 12; j++) fumo(c, null, j, E.x + (caso(j) - 0.5) * 700, T0() - 20, 60, 0.6 * al * Math.abs(Math.sin(e * 0.2 + j)));
  };
  F.petali = (c, e, E, s) => {
    // ventagli rossi che si aprono in cerchio, con petali al vento
    const al = cl(e / 5) * cl((E.fine - e) / 10);
    if (s < 0) {
      for (let j = 0; j < 9; j++) {
        const a = -PI + (j * PI) / 8,
          ap = 1.1 * esce((e - j * 1.3) / 8);
        if (ap <= 0) continue;
        c.save();
        c.globalAlpha = al;
        c.translate(E.x + Math.cos(a) * 250, T0() - 210 + Math.sin(a) * 260);
        c.rotate(a + PI / 2 + 0.1 * Math.sin(e * 0.3 + j));
        c.lineWidth = 7;
        c.strokeStyle = "#120a18";
        for (let k = 0; k < 12; k++) {
          const b = -PI / 2 - ap + (2 * ap * k) / 12;
          c.beginPath();
          c.moveTo(0, 0);
          c.arc(0, 0, 165, b, b + (2 * ap) / 12 + 0.01);
          c.closePath();
          c.fillStyle = k % 2 ? "#a80f22" : "#ea2a34";
          c.fill();
        }
        c.beginPath();
        c.arc(0, 0, 165, -PI / 2 - ap, -PI / 2 + ap);
        c.stroke();
        c.lineWidth = 12;
        c.strokeStyle = "#ffc84a";
        c.beginPath();
        c.arc(0, 0, 150, -PI / 2 - ap, -PI / 2 + ap);
        c.stroke();
        c.restore();
      }
      return;
    }
    c.save();
    for (let j = 0; j < 40; j++) {
      const t = e * 0.9 + caso(j) * 60,
        x = E.x - 560 + ((caso(j * 3) * 1100 + t * 13 * E.dir + 2200) % 1100),
        y = T0() - 640 + ((caso(j * 5) * 600 + t * 6) % 660);
      c.save();
      c.globalAlpha = al;
      c.translate(x, y);
      c.rotate(t * 0.1 + j);
      c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 0.12 + j)));
      c.fillStyle = j % 3 ? "#ff7a9a" : "#ffd0da";
      c.beginPath();
      c.ellipse(0, 0, 15, 9, 0, 0, 7);
      c.fill();
      c.restore();
    }
    c.restore();
    [["bao", 0], ["raviolo", 1]].forEach(([o, j]) => F.pioggia(c, e, Object.assign({}, E, { o, q: 0.25, seme: E.seme + j * 9 }), 1));
  };

  // ------------------------------------------------------------------ carica: l'aria attorno a chi prepara la mossa
  const C = {
    fiamme: (c, t, x, y, E, s) => {
      c.save();
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < 20; j++) {
        if (j % 2 !== (s < 0 ? 0 : 1)) continue;
        const u = ((t + caso(j) * 16) % 16) / 16,
          r = (50 - 30 * u) * (0.6 + 0.6 * caso(j + 2)),
          px = x + (caso(j * 3) - 0.5) * 300,
          py = y - 480 * u;
        c.globalAlpha = 0.42 * (1 - u);
        c.fillStyle = u < 0.12 ? E.col2 : E.col;
        c.beginPath();
        c.moveTo(px, py - r * 2);
        c.quadraticCurveTo(px + r, py, px, py + r);
        c.quadraticCurveTo(px - r, py, px, py - r * 2);
        c.fill();
      }
      c.restore();
    },
    orbita: (c, t, x, y, E, s) => {
      for (let j = 0; j < 8; j++) {
        const a = t * 0.26 + (j * PI) / 4,
          r = 250 * (1 - 0.72 * cl(t / 20));
        if (Math.sin(a) >= 0 === s > 0) ogg(c, E.o, t / 2 + j, x + Math.cos(a) * r, y - 240 + Math.sin(a) * r * 0.35, 38, 0, cl(t / 4) * cl((26 - t) / 5));
      }
    },
    cerchi: (c, t, x, y, E, s) => {
      if (s < 0) for (let j = 0; j < 4; j++) { const q = 1 - (((t + j * 6) % 24) / 24); anello(c, j % 2 ? E.col2 : E.col, x, y, 360 * q, 12 * (1 - q) + 3, (1 - q) * 0.9, 0.24); }
      else anello(c, E.col, x, y - 240, 330 * (1 - cl(t / 22)), 9, cl(t / 6) * cl((24 - t) / 6));
    },
    fulmini: (c, t, x, y, E, s) => {
      if (s < 0) return luce(c, E.col, x, y - 230, 620, 720, 0.5);
      for (let j = 0; j < 3; j++) { const a = caso(Math.floor(t / 2) * 7 + j) * 2 * PI; fulmine(c, x + Math.cos(a) * 60, y - 240 + Math.sin(a) * 120, x + Math.cos(a) * 270, y - 240 + Math.sin(a) * 300, Math.floor(t / 2) * 5 + j * 9, 3.4, E.col, 0.9); }
    },
    bolle: (c, t, x, y, E, s) => {
      for (let j = 0; j < 14; j++) {
        if (j % 2 !== (s < 0 ? 0 : 1)) continue;
        const u = ((t + caso(j) * 22) % 22) / 22,
          r = 12 + 24 * caso(j + 4),
          px = x + (caso(j * 3) - 0.5) * 340 + 16 * Math.sin(u * 9 + j),
          py = y - 460 * u;
        c.save();
        c.globalAlpha = 0.75 * (1 - u);
        c.lineWidth = 4;
        c.strokeStyle = E.col2;
        c.fillStyle = E.col + "55";
        c.beginPath();
        c.arc(px, py, r, 0, 7);
        c.fill();
        c.stroke();
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(px - r * 0.35, py - r * 0.35, r * 0.22, 0, 7);
        c.fill();
        c.restore();
      }
    },
    vento: (c, t, x, y, E, s) => {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.lineCap = "round";
      for (let j = 0; j < 9; j++) {
        c.globalAlpha = 0.55;
        c.strokeStyle = j % 3 ? E.col : E.col2;
        c.lineWidth = 7 + 6 * caso(j);
        c.setLineDash([80, 50]);
        c.lineDashOffset = -t * 26 + j * 40;
        c.beginPath();
        c.ellipse(x, y - 30 - j * 52, 150 + 26 * Math.sin(j + t * 0.2), 32, 0, s < 0 ? PI : 0, s < 0 ? 2 * PI : PI);
        c.stroke();
      }
      c.restore();
    },
    scosse: (c, t, x, y, E, s) => {
      if (s < 0) return crepe(c, x, 7, esce(t / 14), 0.7 * cl((24 - t) / 6), E.col);
      for (let j = 0; j < 9; j++) ogg(c, "sasso", j + t / 3, x + (caso(j) - 0.5) * 360, y - 30 - 260 * cl(t / 20) * (0.4 + caso(j + 2)) + 8 * Math.sin(t * 0.6 + j), 17 + 13 * caso(j), 0, cl(t / 4) * cl((25 - t) / 5));
    },
    neve: (c, t, x, y, E, s) => {
      if (s < 0) return;
      c.save();
      c.fillStyle = "#fff";
      for (let j = 0; j < 40; j++) { c.globalAlpha = 0.9 * cl((26 - t) / 6); c.beginPath(); c.arc(x + (caso(j) - 0.5) * 620 + 20 * Math.sin(t * 0.2 + j), y - 640 + ((caso(j * 3) * 640 + t * 16) % 640), 4 + 7 * caso(j + 6), 0, 7); c.fill(); }
      c.restore();
    }
  };
  const scheda = (id) => {
    const t = TAB[id];
    return { o: t[0], col: t[1], col2: t[2], t: t[3], i: t[4], carica: t[5], ballo: t[6], tempo: t[7] };
  };
  S.durata = (k) => (k === 4 ? 62 : 38);
  // ev = {id, k, x, dir, nato, seme}
  S.impatto = (c, ev, tick, strato) => {
    const q = scheda(ev.id),
      e = tick - ev.nato,
      fine = S.durata(ev.k),
      nome = q.i[ev.k - 2];
    if (e < 0 || e >= fine || !F[nome]) return;
    const E = { x: ev.x, dir: ev.dir, o: q.o, col: q.col, col2: q.col2, seme: ev.seme, q: ev.k === 4 ? 1 : 0.45, fine };
    c.save();
    F[nome](c, e, E, strato);
    c.restore();
  };
  S.scritta = (c, ev, tick, vista) => {
    const q = scheda(ev.id),
      str = q.t[ev.k - 2],
      e = tick - ev.nato - 3,
      grande = ev.k === 4;
    // in coordinate schermo, sempre dentro il quadro
    const x = cl((ev.x - vista.x) * vista.z + 960, 470, 1450);
    fumetto(c, str, x, grande ? 232 : 226, e, grande ? 42 : 28, q.col === "#ffffff" ? "#ff9a4a" : q.col, q.col2, grande ? 0.74 : 0.54);
  };
  S.carica = (c, g, x, tick, strato) => {
    const q = scheda(g.id),
      t = g.t;
    if (g.azione < 2 || t > 24) return;
    c.save();
    if (g.azione === 2) c.globalAlpha = 0.8;
    C[q.carica](c, t, x, T0() - g.y, q, strato);
    c.restore();
  };

  // ------------------------------------------------------------------ balletti della vittoria
  // t = tick, da = coordinate: disegna il vincitore che balla in (x, terra). k = scala della scena
  const B = {
    twist: (b, q) => ({ lean: 0.2 * Math.sin(b), x: 22 * Math.sin(b), sy: 1 - 0.09 * Math.abs(Math.sin(b)), piega: 2.5 + 2.5 * Math.sin(b * 0.5), passi: b * 38, and: 5 }),
    discoteca: (b) => ({ lean: 0.12 * Math.sin(b), x: 60 * Math.sin(b * 0.5), y: 14 * Math.abs(Math.sin(b)), passi: b * 38, and: 6, ballo: 1, verso: Math.sin(b * 0.25) > 0 ? 1 : -1 }),
    robot: (b) => { const s = Math.floor(b / (PI / 2)); return { lean: [0.16, 0, -0.16, 0.05][s & 3], x: [30, 30, -30, -30][s & 3], y: s & 1 ? 0 : 6, piega: [0, 3, 0, 5][s & 3], az: (s & 3) === 1 ? 0 : -1, quando: 0.5, verso: s & 4 ? 1 : -1 }; },
    moonwalk: (b) => { const u = (b / (2 * PI)) % 4, d = u < 2 ? u : 4 - u; return { x: (d - 1) * -210 * (u < 2 ? 1 : 1), passi: b * 44, and: 6, lean: 0.09, verso: u < 2 ? 1 : -1 }; },
    valzer: (b) => ({ x: 110 * Math.cos(b * 0.5), z: Math.sin(b * 0.5), sx: Math.cos(b * 0.5 + 0.4), lean: 0.08 * Math.sin(b), y: 10 * Math.abs(Math.sin(b)), passi: b * 40, and: 4, ballo: 1 }),
    headbang: (b) => ({ lean: 0.3 * Math.pow(Math.max(0, Math.sin(b)), 0.6), y: 0, piega: 2 + 2 * Math.max(0, Math.sin(b)), az: Math.floor(b / (2 * PI)) % 2 ? 0 : -1, quando: 0.4 + 0.2 * Math.sin(b * 2) }),
    cancan: (b) => { const s = Math.floor(b / PI); return { az: 1, quando: ((b / PI) % 1) * 1, y: 26 * Math.abs(Math.sin(b)), verso: Math.floor(s / 4) % 2 ? 1 : -1 }; },
    breakdance: (b) => { const f = (b / (2 * PI)) % 4; return f < 2 ? { giro: b * 1.5, alto: 150 } : { lean: 0.15 * Math.sin(b * 2), piega: 6, passi: b * 60, and: 6, x: 90 * Math.sin(b) }; },
    giravolta: (b) => { const f = (b / (2 * PI)) % 3; return { sx: Math.cos(b * (f > 2 ? 2 : 1)), y: 40 * Math.abs(Math.sin(b * 0.5)), lean: 0.1 * Math.sin(b), ballo: 1 }; },
    pogo: (b) => ({ y: 130 * Math.abs(Math.sin(b * 0.5)), sy: 1 + 0.1 * Math.cos(b), lean: 0.12 * Math.sin(b * 0.5), piega: 5 * Math.pow(1 - Math.abs(Math.sin(b * 0.5)), 3), ballo: 1 }),
    marcia: (b) => ({ x: 150 * Math.sin(b * 0.14), passi: b * 38, and: 6, y: 9 * Math.abs(Math.sin(b)), lean: -0.05, verso: Math.cos(b * 0.14) > 0 ? 1 : -1, ballo: 1 }),
    barcolla: (b) => ({ x: 120 * Math.sin(b * 0.31) + 30 * Math.sin(b * 0.9), lean: 0.24 * Math.sin(b * 0.62), passi: b * 24, and: 5, piega: 2 + 2 * Math.sin(b * 0.4) }),
    pugile: (b) => ({ x: 26 * Math.sin(b * 0.5), y: 20 * Math.abs(Math.sin(b)), az: Math.floor(b / PI) % 3 ? 0 : -1, quando: (b / PI) % 1, passi: b * 30, and: 4 }),
    budino: (b) => ({ sy: 1 + 0.13 * Math.sin(b), sx2: 1 - 0.1 * Math.sin(b), x: 40 * Math.sin(b * 0.5), lean: 0.1 * Math.sin(b * 0.5), y: 22 * Math.max(0, Math.sin(b)) }),
    fantasma: (b) => ({ y: 60 + 34 * Math.sin(b), x: 170 * Math.sin(b * 0.4), lean: 0.14 * Math.cos(b * 0.4), sx: Math.cos(b * 0.4) > 0 ? 1 : -1, alfa: 0.75 + 0.25 * Math.sin(b * 1.7) }),
    criceto: (b) => ({ x: 0, passi: b * 95, and: 6, y: 12 * Math.abs(Math.sin(b * 2)), lean: 0.12, ruota: b * 0.7 }),
    ventaglio: (b) => ({ x: 70 * Math.sin(b * 0.5), lean: 0.16 * Math.sin(b * 0.5), sx: Math.cos(b * 0.25) > 0 ? 1 : -1, piega: 2 + 2 * Math.sin(b), y: 8 * Math.abs(Math.sin(b)), ballo: 1, passi: b * 28, and: 4 })
  };
  // Frasi di chi vince, due a testa. Quelle in veneto sono detti raccolti in rete o parole trovate nei dizionari
  // (dialetto-veneto.it, veja.it, aforisticamente.com, asparagobranco.it, babbel.com, barcon.it), qualcuna con la coda.
  const FRASI = {
    "01-nane": ["Chi dorme no ciapa pessi.", "El Sile no perdona."],
    "02-bepi": ["Far e desfar xe tuto un laorar!", "Cantier serà!"],
    nfc3: ["Muso duro e bareta fracada!", "A bareta non se ga gnaca mossa."],
    nfc4: ["A torghene e no metarghene el mucio caea.", "Schei e paura, mai avui!"],
    nfc5: ["Can che baja no mòrsega. Mi sì!", "Soto n'altro!"],
    nfc6: ["Meio morir bevui che magnai!", "Bevo rosso fin che posso, bevo bianco co so stanco."],
    nfc7: ["Do s-ciafe e tuti a casa!", "Vien fora, se te ga corajo!"],
    nfc8: ["I bauchi casca sempre par tera!", "Seco come un ciodo, ma no me piego!"],
    nfc9: ["Bevi vin che l'aqua marsise i pai!", "A chi che no ghe piase el vin, che Dio ghe toga anca l'aqua."],
    nfc10: ["Mi no baro: so bravo!", "Varda e carte, no e me man!"],
    nfc11: ["Pesse grosso magna pesse picoeo!", "L'ospite xe come el pesse: dopo tri dì el taca a spuzare."],
    nfc12: ["Chi xe lento a magnar, xe lento a menar!", "Omo de panza, omo de sostanza!"],
    nfc13: ["Te conti come el do de cope co ndemo a bastoni!", "Come fa a far 15 più 18 non fa 36? Dio ti maledica, te do un sciafon che te impituro su pal muro!"],
    nfc14: ["Muso da tre bae un franco!", "Te ga na testa che gnaca i porsei!"],
    nfc15: ["I cojoni del can e i schei del vian i xe i primi mostrà!", "Campa, cavaeo, che l'erba cresse!"],
    nfc16: ["Bon da gnente come el paltan!", "Mi a to età saltavo i fossi par longo!"],
    nfc17: ["Te staco i brassi e te i meto in man!", "S-ciopo, femena e cavài, no i se impresta mai."],
    nfc18: ["Xe inutile fermar el treno col cueo!", "Quando e nuvole va in montagna, ciapa a zapa e va in campagna!"],
    nfc19: ["Cagate in man e tirate na s-ciafa!", "Te ne do a do a do, fin che e deventa dispari!"],
    nfc20: ["Te vanto e te giro come un calseto!", "Te do na petenada!"],
    nfc21: ["Desso tiro fora a savata!", "To nona in carioea!"],
    nfc22: ["Rossa de peo, mata par l'oseo!", "Dona nana, tuta tana!"],
    nfc23: ["Come te go fato, te desfo!", "Ti, sta casa no xe un albergo!"],
    nfc24: ["Do schei de mona in scarsea no fa mai mal!", "Articolo quinto: chi ga i schei ga sempre vinto!"],
    nfc25: ["Ghe sboro!", "Te cavo i oci e me i magno col brodeto!"],
    nfc26: ["Co el gato dorme, i sorzi baea!", "Finia a festa, finie e candee!"],
    nfc27: ["Chi no ga testa, ga gambe!", "Te ga vouo a bicicleta? Desso pedaea!"],
    nfc28: ["A ocio no se va gnaca in mona!", "Chi sbaja de testa, paga de scarsea!"],
    nfc29: ["Campane a ore, calcun che more!", "Fa de più el prete co a perpetua, che el prete da soeo!"],
    nfc30: ["El can de do paroni more de fame!", "Tuti xe paroni a casa soa!"],
    nfc31: ["Carta canta, vian dorme!", "Te ga butà tuto in vaca!"],
    nfc32: ["Co l'aqua toca el cueo, tuti impara a nuar!", "A tirarse massa indrio, se finisse col cueo in rio!"],
    nfc33: ["Co poco se vive, co gnente se more!", "I morti verze i oci ai vivi!"],
    nfc34: ["No se pol far Nadal sensa schei!", "Te si durà da Nadal a San Stefano!"],
    nfc35: ["Te go tirà zo dae spese!", "Te go dà na man de bianco!"],
    nfc36: ["A Santa Cristina semo i mejo!", "El blues xe a vera musica, no quee cagae che te scolti ti!"],
    nfc37: ["Te si tera, fango e aqua morta!", "E desso... atu fato?!"],
    nfc38: ["Te renderizo el serveo!", "Te si pèso de quei de Casae, te ga na testa da batar pai!"],
    nfc39: ["Te si perso pal caìgo!", "Tuto fumo e gnente rosto!"],
    nfc40: ["Te go pichetà sul posto!", "Te go messo a 90, in boea col strumento!"],
    nfc41: ["Te si cibo pal me can Spriss!", "Xe stà più facie coparte che bevar tuto sto bibiton!"],
    nfc42: ["Te manca un bojo!", "Te lavo a testa co l'aqua de bojo!"],
    nfc43: ["Te stampo un sciafon in quadricromia!", "Te stampo sul muro, fronte e retro!"],
    nfc44: ["Tuti i gropi vien al petene!", "Te go fato peo e contropeo!"],
    nfc45: ["Te ga più tera che denti in boca!", "El terso tempo te o paghi ti!"],
    nfc46: ["Xe pèso el tacòn del sbrego!", "Te sbrego e rece!"],
    nfc47: ["Te ga pissà a stravento!", "Te go fato su come un baozi!"],
    nfc48: ["A boca no xe straca, se no a sa da vaca!", "Xe rivà queo del formaio!"]
  };
  Object.keys(FRASI).forEach((id) => (N.dati[id].frasi = FRASI[id]));
  // Nomi di pugno e calcio, uno per personaggio (Nane e Bepi li avevano gia'), e qualche speciale che ripeteva la super.
  const COLPI = {
    nfc3: ["Diretto di quartiere", "Pedata da marciapiede"],
    nfc4: ["Pugno al risparmio", "Calcio di resto"],
    nfc5: ["Pugno spaccone", "Calcio da bullo"],
    nfc6: ["Pugno a 40 gradi", "Calcio traballante"],
    nfc7: ["Gancio da osteria", "Pedata da sgabello"],
    nfc8: ["Pugno a martello", "Calcio inchiodato"],
    nfc9: ["Brindisi in faccia", "Calcio di botte"],
    nfc10: ["Pugno nascosto", "Calcio sottobanco"],
    nfc11: ["Pesce in faccia", "Calcio da banchina"],
    nfc12: ["Pugno alla griglia", "Calcio digestivo"],
    nfc13: ["Carta in faccia", "Calcio di picche"],
    nfc14: ["Pugno a molla", "Calcio d'aletta"],
    nfc15: ["Forcata", "Calcio di zolla"],
    nfc16: ["Colpo di badile", "Scarpone da scavo"],
    nfc17: ["Pugno mimetico", "Stivale da palude"],
    nfc18: ["Pugno di copertone", "Calcio a trazione"],
    nfc19: ["Sberla secca", "Calcio di tacco"],
    nfc20: ["Colpo di spazzola", "Calcio cotonato"],
    nfc21: ["Punta del bastone", "Calcetto della nonna"],
    nfc22: ["Nacchera in faccia", "Calcio di volant"],
    nfc23: ["Colpo di paiolo", "Calcio della cuoca"],
    nfc24: ["Guanto di sfida", "Calcio di corte"],
    nfc25: ["Cassa dritta", "Calcio tamarro"],
    nfc26: ["Pugno sul beat", "Calcio fuori tempo"],
    nfc27: ["Pugno in volata", "Colpo di pedale"],
    nfc28: ["Angolo retto", "Calcio in scala"],
    nfc29: ["Benedizione secca", "Calcio del sagrato"],
    nfc30: ["Acconto", "Saldo"],
    nfc31: ["Testina di stampa", "Carrello carta"],
    nfc32: ["Pugno bagnato", "Calcio a rana"],
    nfc33: ["Pugno di foschia", "Calcio dall'aldilà"],
    nfc34: ["Pugno incartato", "Stivale di Natale"],
    nfc35: ["Zampata del fiume", "Calcio d'argine"],
    nfc36: ["Pugno imbottito", "Calcio di segatura"],
    nfc37: ["Squadra in faccia", "Calcio di fondazione"],
    nfc38: ["Tastierata", "Ctrl Alt Calcio"],
    nfc39: ["Boccata in faccia", "Calcio nella foschia"],
    nfc40: ["Colpo di mira", "Calcio di picchetto"],
    nfc41: ["Borraccia in faccia", "Calcio in rosa"],
    nfc42: ["Colpo di teiera", "Calcio delle cinque"],
    nfc43: ["Pugno di ferro", "Calcio borchiato"],
    nfc44: ["Colpo di scena", "Calcio rock"],
    nfc45: ["Colpo di palla ovale", "Calcio di trasformazione"],
    nfc46: ["Accordo secco", "Calcio a tempo"],
    nfc47: ["Colpo di ventaglio", "Calcio di seta"],
    nfc48: ["Colpo di forma", "Calcio stagionato"]
  };
  Object.keys(COLPI).forEach((id) => COLPI[id].forEach((nome, k) => (N.dati[id].mosse[k].nome = nome)));
  [["nfc11", 3, "Morso alla caviglia"], ["nfc12", 2, "Rimbalzo di pancia"], ["nfc33", 2, "Nebbia gelata"], ["nfc46", 2, "Pedale Sbrega a ritorno"]].forEach(([id, k, nome]) => (N.dati[id].mosse[k].nome = nome));

  S.balla = (c, s, n, x, t, k) => {
    const g = s.giocatori[n],
      q = scheda(g.id),
      b = (2 * PI * t) / q.tempo,
      p = B[q.ballo](b),
      m0 = N.tempi[g.id][0],
      m1 = N.tempi[g.id][1];
    const az = p.az === undefined ? -1 : p.az,
      m = az === 0 ? m0 : az === 1 ? m1 : null;
    const f = Object.assign({}, g, {
      azione: az, t: m ? Math.floor(m.fine * p.quando) : 0, pose: 0, stordito: 0, colpito: 0, guardia: 0, difesa: 0, basso: false, inv: 0, slow: 0, rete: 0, nodo: 0, collante: 0, cotone: 0, te: 0, mirino: 0,
      atterra: 0, connesso: null, vy: 0, y: p.y || 0, x: 0, passi: p.passi || 0, passoDir: 1, andatura: p.and || 0, piega: p.piega || 0, verso: p.verso || g.verso, scatto: 0, rialzo: 0, tenta: 0, senzaOmbra: true, senzaScia: true, vita: Math.max(1, g.vita)
    });
    if (p.ballo) { f.ballo = 0.001; f.andatura = Math.max(2, f.andatura); }
    const px = x + (p.x || 0) * k,
      sx = p.sx === undefined ? 1 : Math.max(0.5, Math.abs(p.sx)) * (p.sx < 0 ? -1 : 1);
    if (p.ruota) ruotaCriceto(c, px, k, p.ruota);
    c.save();
    c.translate(px, T0());
    c.scale(k, k);
    c.save();
    c.globalAlpha = 0.45 * (1 - cl((p.y || 0) / 400));
    c.fillStyle = "#0a0510";
    c.beginPath();
    c.ellipse(0, 4, 165, 24, 0, 0, 7);
    c.fill();
    c.restore();
    if (p.alfa) c.globalAlpha = p.alfa;
    if (p.giro) {
      c.translate(0, -p.alto);
      c.rotate(p.giro);
      c.scale(1, -1);
      c.translate(0, p.alto + 60);
    }
    c.rotate(p.lean || 0);
    c.scale(sx * (p.sx2 || 1), p.sy || 1);
    c.translate(0, -T0());
    N.figura(c, Object.assign({}, s, { fase: "lotta", tick: t, lancio: null }), f, n);
    c.restore();
  };
  function ruotaCriceto(c, x, k, a) {
    // Bistecca corre nella ruota
    c.save();
    c.translate(x, T0() - 262 * k);
    c.scale(k, k);
    [[24, "#120a18"], [13, "#d8dce8"]].forEach(([w, q]) => {
      c.lineWidth = w;
      c.strokeStyle = q;
      c.beginPath();
      c.arc(0, 0, 282, 0, 7);
      c.stroke();
      c.lineWidth = w * 0.6;
      c.beginPath();
      for (let j = 0; j < 22; j++) {
        const g = a + (j * 2 * PI) / 22;
        c.moveTo(Math.cos(g) * 266, Math.sin(g) * 266);
        c.lineTo(Math.cos(g) * 298, Math.sin(g) * 298);
      }
      for (let j = 0; j < 3; j++) {
        const g = a + (j * PI) / 3;
        c.moveTo(Math.cos(g) * 270, Math.sin(g) * 270);
        c.lineTo(-Math.cos(g) * 270, -Math.sin(g) * 270);
      }
      c.stroke();
    });
    c.restore();
  }
  // Palco: faro, luci colorate a tempo, coriandoli e gli oggetti del vincitore che saltano a ritmo
  S.palco = (c, id, x, t, strato, alfa) => {
    const q = scheda(id),
      b = (2 * PI * t) / q.tempo,
      cols = ["#ff3c7a", "#ffc23c", "#3cd8ff", "#7aff5a", "#b05aff"];
    c.save();
    if (strato < 0) {
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < 6; j++) {
        const px = x + (j - 2.5) * 260;
        c.save();
        c.translate(px, -60);
        c.rotate(0.42 * Math.sin(b * 0.5 + j * 1.3) + (x - px) * 0.0003);
        const g = c.createLinearGradient(0, 0, 0, 1080);
        g.addColorStop(0, cols[(j + Math.floor(b / PI)) % 5]);
        g.addColorStop(1, cols[(j + Math.floor(b / PI)) % 5] + "00");
        c.globalAlpha = 0.34 * alfa;
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-14, 0);
        c.lineTo(14, 0);
        c.lineTo(150, 1080);
        c.lineTo(-150, 1080);
        c.fill();
        c.restore();
      }
      const g = c.createLinearGradient(0, 0, 0, T0());
      g.addColorStop(0, "rgba(255,246,214,.5)");
      g.addColorStop(1, "rgba(255,246,214,.12)");
      c.globalAlpha = 0.75 * alfa;
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 46, -40);
      c.lineTo(x + 46, -40);
      c.lineTo(x + 290, T0() + 20);
      c.lineTo(x - 290, T0() + 20);
      c.fill();
      // pista a quadri che lampeggia
      c.translate(x, T0() + 16);
      for (let r = 0; r < 3; r++)
        for (let j = -5; j < 5; j++) {
          const on = (j + r + Math.floor(b / PI)) & 1,
            y0 = -20 + r * 26,
            y1 = y0 + 24,
            k0 = 1 + y0 * 0.006,
            k1 = 1 + y1 * 0.006;
          c.globalAlpha = (on ? 0.6 : 0.16) * alfa;
          c.fillStyle = cols[(j + 10 + r * 2 + Math.floor(b / PI)) % 5];
          c.beginPath();
          c.moveTo(j * 86 * k0 + 3, y0);
          c.lineTo((j + 1) * 86 * k0 - 3, y0);
          c.lineTo((j + 1) * 86 * k1 - 3, y1);
          c.lineTo(j * 86 * k1 + 3, y1);
          c.fill();
        }
    } else {
      c.globalAlpha = alfa;
      for (let j = 0; j < 8; j++) {
        const lato = j % 2 ? 1 : -1,
          px = x + lato * (300 + 74 * Math.floor(j / 2)),
          salto = Math.abs(Math.sin(b * 0.5 + j * 0.7));
        ogg(c, q.o, t / 3 + j * 2, px, T0() - 40 - 190 * salto, 44, 0.3 * Math.sin(b + j), alfa);
      }
      for (let j = 0; j < 70; j++) {
        const v = 4 + 4 * caso(j),
          y = ((caso(j * 3) * 1100 + t * v) % 1100) - 30,
          px = x + (caso(j) - 0.5) * 1700 + 40 * Math.sin(t * 0.05 + j);
        c.save();
        c.translate(px, y);
        c.rotate(t * 0.08 * (j % 2 ? 1 : -1) + j);
        c.scale(1, Math.cos(t * 0.13 + j * 2));
        c.fillStyle = cols[j % 5];
        if (j % 4) c.fillRect(-9, -5, 18, 10);
        else {
          c.beginPath();
          c.arc(0, 0, 8, 0, 7);
          c.fill();
        }
        c.restore();
      }
    }
    c.restore();
  };

  // ------------------------------------------------------------------ cosa resta addosso a chi e' stato colpito
  N.addosso = (c, g, b, s) => {
    const x = g.x,
      y = T0() - g.y,
      t = s.tick;
    if (g.collante) {
      const a = cl(g.collante / 12);
      c.save();
      c.globalAlpha = a;
      c.fillStyle = "#6a3208";
      c.beginPath();
      c.ellipse(x, y + 8, 172, 27, 0, 0, 7);
      c.fill();
      c.fillStyle = "#ffbe2e";
      c.beginPath();
      c.ellipse(x, y + 6, 163, 21, 0, 0, 7);
      c.fill();
      c.fillStyle = "#fff0a8";
      c.beginPath();
      c.ellipse(x - 34, y, 86, 6, 0, 0, 7);
      c.fill();
      c.lineCap = "round";
      // formaggio che si tira: larghi in basso, sottili dove restano attaccati alle gambe
      for (let j = 0; j < 6; j++) {
        const px = x + (j - 2.5) * 50 + 14 * (caso(j) - 0.5),
          tx = x + (j - 2.5) * 30 + 5 * Math.sin(t * 0.2 + j),
          h = 46 + 74 * caso(j * 2 + 1);
        [[7, "#6a3208"], [0, "#ffbe2e"]].forEach(([g2, q]) => {
          c.fillStyle = q;
          c.beginPath();
          c.moveTo(px - 30 - g2, y + 6);
          c.quadraticCurveTo(px - 7 - g2, y - 4, tx - 5 - g2, y - h - g2);
          c.quadraticCurveTo(tx, y - h - 9 - g2, tx + 5 + g2, y - h - g2);
          c.quadraticCurveTo(px + 7 + g2, y - 4, px + 30 + g2, y + 6);
          c.fill();
        });
        c.strokeStyle = "#fff0a8";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(tx - 1, y - h + 6);
        c.quadraticCurveTo(px - 3, y - 8, px - 14, y + 1);
        c.stroke();
      }
      c.restore();
      ogg(c, "fuso", t / 4, x - 8, y - 350, 92, 0.1 * Math.sin(t * 0.2), a);
      ogg(c, "fuso", t / 4 + 3, x + 52, y - 205, 58, -0.2, a);
    }
    if (g.cotone) for (let j = 0; j < 9; j++) ogg(c, "batuffolo", j + t / 9, x + (j - 4) * 41, y - 22 - 34 * caso(j) - (j % 3 === 1 ? 190 + 60 * caso(j + 2) : 0), 44 + 20 * caso(j + 5), j, cl(g.cotone / 10));
    if (g.te) for (let j = 0; j < 9; j++) { const u = ((t + j * 7) % 44) / 44; fumo(c, "#ff8a3c", j, x + (j - 4) * 34, y - 180 - 330 * u, 44 + 50 * u, cl(g.te / 10) * 0.8 * Math.sin(PI * u)); }
    if (g.slow) {
      // rallentato: orologi di fumo, gocce di sudore e scia pesante ai piedi
      const col = TAB[b.id][1];
      c.save();
      c.globalAlpha = 0.8 * cl(g.slow / 10);
      c.lineCap = "round";
      for (let j = 0; j < 5; j++) {
        const u = ((t * 0.6 + j * 8) % 40) / 40;
        c.strokeStyle = col;
        c.lineWidth = 7 * (1 - u) + 1;
        c.beginPath();
        c.ellipse(x, y - 14 - u * 150, 128 - 40 * u, 19 - 5 * u, 0, t * 0.09 + j, t * 0.09 + j + 3.4);
        c.stroke();
      }
      c.restore();
    }
    if (g.mirino) {
      c.save();
      c.translate(x, y - 260);
      c.globalCompositeOperation = "lighter";
      c.strokeStyle = "#ff2440";
      for (let j = 0; j < 2; j++) {
        c.save();
        c.rotate((j ? -1 : 1) * t * 0.07);
        c.lineWidth = j ? 4 : 8;
        for (let q = 0; q < 3; q++) {
          c.beginPath();
          c.arc(0, 0, 66 + j * 24, q * 2.094, q * 2.094 + 1.4);
          c.stroke();
        }
        c.restore();
      }
      c.fillStyle = "#ffd0d6";
      for (let q = 0; q < 4; q++) {
        c.rotate(PI / 2);
        c.fillRect(34, -2.5, 70, 5);
      }
      c.restore();
    }
  };
})(window.NFC);
