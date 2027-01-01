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
    nfc6: ["grappa", "#a8ff2e", "#f2ffd0", ["BRUSA!", "BLUP!", "GASOSA!"], ["fiammata", "stelle", "fiammata"], "bolle", "barcolla", 52],
    nfc7: ["guanto", "#ff4a2e", "#ffe0c0", ["PACA!", "BÒTA!", "CIAPA! CIAPA! CIAPA!"], ["raffica", "stelle", "raffica"], "fiamme", "pugile", 24],
    nfc8: ["chiodo", "#46c8ff", "#eafaff", ["ZAN!", "PEÀDA!", "INCIODÀ!"], ["tagli", "tagli", "inchioda"], "vento", "cancan", 28],
    nfc9: ["vino", "#ff2e63", "#ffd0dc", ["CIN CIN!", "SLURP!", "AQUA ALTA DE AMARENA!"], ["esplode", "vortice", "onda"], "bolle", "valzer", 50],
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
    nfc20: ["cotone", "#ff4fb8", "#ffe0f4", ["FFFFFF!", "PIEGA!", "PIEGA FATA!"], ["tornado", "tagli", "tornado"], "vento", "discoteca", 32],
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
    nfc48: ["fuso", "#ffc02e", "#fff4c0", ["FILA!", "TALEGGIATA!", "FORMÀJO!"], ["colata", "stelle", "colata"], "bolle", "budino", 34],
    nfc49: ["pancioco", "#5f9dff", "#fff1d6", ["COA CIOCOEATA!", "CHE SPUSSA!", "SUA CRAPA!"], ["esplode", "puzza", "baguettata"], "orbita", "cancan", 30],
    nfc50: ["secia", "#2fd0c4", "#eafffb", ["SPLASH!", "XE BAGNÀ!", "NETO!"], ["secchiata", "schiuma", "mociada"], "bolle", "giravolta", 32],
    nfc51: ["scaimetro", "#ffcf5a", "#fff6d8", ["UNO A UN!", "FORA SCAEA!", "VARDA EL FRINGUEO!"], ["esplode", "stelle", "stormo"], "orbita", "marcia", 36],
    nfc52: ["tasto", "#ff8a2a", "#fff0dc", ["INVIO!", "TOC TOC TOC!", "PICCHIO!"], ["esplode", "raffica", "picchio"], "scosse", "headbang", 24],
    nfc53: ["cuore", "#ff4a5e", "#ffe0e6", ["CIUCIA!", "FORA DAL PIANO!", "ADOTÀ!"], ["esplode", "librata", "schianto"], "orbita", "twist", 34],
    nfc54: ["canoeo", "#ff8a4a", "#fff3dc", ["CANÒEO!", "SAEAME!", "SAEAMADA!"], ["esplode", "schianto", "salumeria"], "orbita", "valzer", 40],
    nfc55: ["limone", "#ffd21a", "#fffbd0", ["ASPRO!", "SCIAC!", "SPREMUDA!"], ["esplode", "tagli", "spremuta"], "orbita", "pugile", 24],
    nfc56: ["ciucio", "#b8dc18", "#f6ffd0", ["CIUCIA!", "UÈÈÈÈÈ!", "PROSIUTO!"], ["esplode", "pianto", "schianto"], "bolle", "budino", 26],
    nfc57: ["balon", "#4f8bff", "#fff6c0", ["GOOOL!", "SCIVOEADA!", "FULMINE!"], ["rimbalzi", "crepa", "fulmini"], "fulmini", "breakdance", 22],
    nfc58: ["fongo", "#f0b02a", "#fff2cc", ["COI FONGHI!", "AL SANGUE!", "MAGNA!"], ["esplode", "schianto", "ragu"], "orbita", "twist", 34],
    nfc59: ["nota", "#ffd21e", "#c8fff0", ["TWANG!", "CONTROTEMPO!", "SUPER PEÀ!"], ["sonoro", "stelle", "accordi"], "cerchi", "headbang", 24],
    nfc60: ["nota", "#4f8dff", "#fff4dc", ["SLAP!", "CONTRATTEMPO!", "TERREMOTO IN MI!"], ["crepa", "crepa", "bassi"], "scosse", "pogo", 28],
    nfc61: ["pentola", "#ffb84a", "#fff0cf", ["RULLATA!", "PIATTO VOLANTE!", "BATTERIA DE PENTOE!"], ["raffica", "stelle", "pioggia"], "cerchi", "headbang", 24],
    nfc62: ["nota", "#9b8cff", "#ffffff", ["DELAY... LAY... AY...", "RIVERBERO!", "MURO DI SUONO!"], ["sonoro", "vortice", "accordi"], "cerchi", "headbang", 32],
    nfc63: ["nota", "#ffd52b", "#ffffff", ["ARPEGGIO!", "GLISSANDO!", "EL TASTÓN!"], ["stelle", "tagli", "bassi"], "bolle", "twist", 24],
    nfc64: ["tassina", "#ff5a2a", "#ffe9cf", ["DOPIO!", "PSSSSSS!", "RISTRETO!"], ["esplode", "nebbia", "ristreto"], "bolle", "robot", 28],
    nfc65: ["nota", "#ff9a1e", "#fff0c8", ["FIIIIIIS-CIO!", "BZZZZT!", "ONDESE!"], ["sonoro", "scossa", "ondese"], "fulmini", "headbang", 26],
    nfc66: ["fiore", "#ff3b5c", "#ffe3a0", ["TE ME VARDI?", "UN DO TRE!", "EL LIMÓN!"], ["sguardo", "mazurca", "limonfatal"], "orbita", "valzer", 32],
    nfc67: ["basket", "#ff8a2a", "#fff0dc", ["CIUFF!", "TUM TUM TUM!", "S-CIACIADA!"], ["canestro", "rimbalzi", "sciaciada"], "scosse", "pogo", 24]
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
    c.font = "900 92px NFC,'Arial Black',Impact,Arial,sans-serif";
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
        ogg(c, E.o === "basket" ? "basket" : "sfera", 0, E.x + p[0] + (q[0] - p[0]) * w, T0() + p[1] + (q[1] - p[1]) * w, 40, 0, al * (j ? 0.16 : 1));
      }
      c.save();
      c.globalAlpha = al * (1 - u);
      c.font = "900 54px NFC,'Arial Black',Impact,Arial";
      c.textAlign = "center";
      c.lineWidth = 11;
      c.strokeStyle = "#120a18";
      const pt = E.o === "basket" ? "TUM!" : [100, 500, 1000, 250, 5000, 750][(k + b) % 6];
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
    c.font = "900 78px NFC,Arial";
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
  // raffica di accordi: casse e fari dietro, note grosse che piovono, nessun pedalino
  F.accordi = (c, e, E, s) => {
    if (s < 0) return F.concerto(c, e, E, s);
    F.sonoro(c, e, E, s);
    note(c, e + 17, Object.assign({}, E, { col: E.col2 }), cl(e / 5) * cl((E.fine - e) / 10));
    if (e > 34) F.stelle(c, e - 34, Object.assign({}, E, { fine: E.fine - 34 }), 1);
  };
  // terremoto in Mi: crepe, casse a tutto volume e note basse
  F.bassi = (c, e, E, s) => {
    if (s < 0) { F.crepa(c, e, E, s); return F.sonoro(c, e, E, s); }
    F.crepa(c, e, E, s);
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
    c.font = "900 50px NFC,'Arial Black',Impact,Arial";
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
      c.font = "900 92px NFC,'Arial Black',Impact,Arial";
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
    c.font = "900 64px NFC,'Arial Black',Impact,Arial";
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
  const bolle = (c, e, E, n, su, seme) => {
    for (let j = 0; j < n; j++) {
      const t = e - caso(seme + j) * 16;
      if (t < 0) continue;
      const x = E.x + (caso(seme + j * 3) - 0.5) * 460 + 16 * Math.sin(t * 0.2 + j), y = T0() - 40 - t * su * (0.5 + caso(j + 5)), r = 10 + 24 * caso(j + 2);
      c.globalAlpha = cl(t / 4) * cl((E.fine - e) / 8);
      if (c.globalAlpha > 0.02) N.bolla(c, x, y, r);
    }
  };
  // secchiata: l'acqua schizza e il secchio resta in testa
  F.secchiata = (c, e, E, s) => {
    getto(c, e, E, s, "acqua", 260);
    if (s < 0) return;
    c.save();
    bolle(c, e, E, 16, 7, E.seme);
    c.restore();
    const y = e < 6 ? cadi(e, -200, T0() - 420, 6) : T0() - 420 - 26 * Math.abs(Math.sin((e - 6) * 0.4)) * Math.exp(-(e - 6) * 0.12);
    ogg(c, "secia", 0, E.x, y, 92, PI + 0.2 * Math.sin(e * 0.5) * Math.exp(-e * 0.05), cl((E.fine - e) / 8));
  };
  F.schiuma = (c, e, E, s) => {
    F.nebbia(c, e, Object.assign({}, E, { col: "#bfeeff", q: 0.5 }), s);
    if (s < 0) return;
    c.save();
    bolle(c, e, E, 30, 9, E.seme + 7);
    c.restore();
  };
  // "Te neto via": il mocio gigante strofina tre volte e lascia tutto che brilla
  F.mociada = (c, e, E, s) => {
    if (s < 0) return F.nebbia(c, e, Object.assign({}, E, { col: "#bfeeff", q: 0.6 }), s);
    const entra = esce(e / 7), via = dolce((e - 44) / 12), x = E.x + 190 * Math.sin(e * 0.36) * (1 - via), y = T0() - 250 + 120 * Math.sin(e * 0.72), R = 470, disegna = (q, alfa) => {
      const x1 = E.x + 190 * Math.sin(q * 0.36) * (1 - via), y1 = T0() - 250 + 120 * Math.sin(q * 0.72);
      c.save();
      c.globalAlpha = alfa;
      c.translate(x1, y1 - 900 * (1 - entra) - 1100 * via);
      c.rotate(PI / 2 + 0.24 * Math.cos(q * 0.36));
      N.oggetto2(c, "mocio", -R * 0.82, 0, R);
      c.restore();
    };
    c.save();
    bolle(c, e, E, 34, 8, E.seme);
    c.restore();
    if (e > 7 && e < 44) for (let j = 2; j > 0; j--) disegna(e - j * 1.4, 0.2);
    disegna(e, 1);
    if (e > 5 && e < 46 && e % 9 < 5) scoppio(c, x, y, (e % 9) + 1, 7, E.col2, 90);
    if (e > 40) for (let j = 0; j < 7; j++) {
      // luccica
      const t = e - 40 - j * 1.6, r = 46 * Math.sin(PI * cl(t / 12));
      if (r <= 0) continue;
      c.save();
      c.translate(E.x + (caso(j + E.seme) - 0.5) * 340, T0() - 90 - 380 * caso(j * 3 + E.seme));
      c.rotate(t * 0.06);
      c.fillStyle = "#ffffff";
      c.beginPath();
      for (let z = 0; z < 8; z++) c.lineTo(Math.cos((z * PI) / 4) * (z % 2 ? r * 0.16 : r), Math.sin((z * PI) / 4) * (z % 2 ? r * 0.16 : r));
      c.fill();
      c.restore();
    }
  };
  // piovono cannoli e salami, l'ultimo salame e' quello grosso
  F.salumeria = (c, e, E, s) => {
    F.pioggia(c, e, Object.assign({}, E, { o: "canoeo" }), s);
    F.pioggia(c, e, Object.assign({}, E, { o: "saame", seme: E.seme + 50, q: 0.5 }), s);
    if (e > 16) F.schianto(c, e - 16, Object.assign({}, E, { o: "saame", fine: E.fine - 16 }), s);
  };
  // pianto: urlo a cerchi e lacrime a fontana
  F.pianto = (c, e, E, s) => {
    getto(c, e, Object.assign({}, E, { col: "#4fb4f0", col2: "#e4f8ff" }), s, "acqua", 380);
    if (s > 0) for (let j = 0; j < 4; j++) {
      const t = e - j * 7;
      if (t > 0 && t < 22) anello(c, j % 2 ? "#8fd8ff" : E.col2, E.x, T0() - 330, 50 + 330 * esce(t / 22), 22 * (1 - t / 22), cl(1 - t / 22), 1);
    }
  };
  // spremuta: due mezzi colpi di mano strizzano un limone gigante sopra alla testa
  F.spremuta = (c, e, E, s) => {
    const strizza = (t) => Math.max(0, Math.sin((t - 8) * 0.42)), giu = esce(e / 7), y = T0() - 590, cala = cl((E.fine - e) / 9);
    if (s < 0) {
      // pozza di succo
      const q = esce((e - 10) / 26);
      if (q <= 0) return;
      c.save();
      c.globalAlpha = 0.85 * cala;
      c.fillStyle = "#e8a800";
      c.beginPath();
      c.ellipse(E.x, T0() + 4, 330 * q, 36 * q, 0, 0, 7);
      c.fill();
      c.fillStyle = "#ffe24a";
      c.beginPath();
      c.ellipse(E.x - 6, T0() - 1, 300 * q, 28 * q, 0, 0, 7);
      c.fill();
      c.restore();
      return;
    }
    const z = strizza(e);
    c.save();
    c.globalAlpha = cala;
    if (e > 8) for (let j = 0; j < 46; j++) {
      const t = (e - 8 - caso(j + E.seme) * 34);
      if (t < 0 || t > 17) continue;
      const x = E.x + (caso(j * 3) - 0.5) * (110 + 16 * t), y1 = y + 70 + 14 * t + 1.35 * t * t, r = 9 + 13 * caso(j + 2);
      if (y1 > T0()) continue;
      c.fillStyle = "#a86f00";
      c.beginPath();
      c.ellipse(x, y1, r + 4, (r + 4) * 1.5, 0, 0, 7);
      c.fill();
      c.fillStyle = j % 4 ? "#ffd21a" : "#fffbd0";
      c.beginPath();
      c.ellipse(x, y1, r, r * 1.5, 0, 0, 7);
      c.fill();
    }
    c.translate(E.x + (z > 0.3 ? 5 * Math.sin(e * 2.4) : 0), y - 700 * (1 - giu));
    c.scale(1 + 0.16 * z, 1 - 0.34 * z);
    N.oggetto(c, "limone", 0, 128);
    c.restore();
    if (e > 40) F.stelle(c, e - 40, Object.assign({}, E, { fine: E.fine - 40 }), 1);
  };
  // "Go fato el ragu'": la pentola arriva, si rovescia e il ragu' copre tutto
  F.ragu = (c, e, E, s) => {
    const R = 176, gira = dolce((e - 9) / 9) * (1 - dolce((e - 46) / 8)), px = E.x - E.dir * 215, py = T0() - 640 - 700 * (1 - esce(e / 8)) - 800 * dolce((e - 50) / 12), q = esce((e - 16) / 24), cala = cl((E.fine - e) / 9);
    const ragu = (x, y, rx, ry) => {
      c.fillStyle = "#4a0d06";
      c.beginPath();
      c.ellipse(x, y, rx + 6, ry + 6, 0, 0, 7);
      c.fill();
      c.fillStyle = "#c8301a";
      c.beginPath();
      c.ellipse(x, y - ry * 0.12, rx, ry * 0.86, 0, 0, 7);
      c.fill();
      c.fillStyle = "rgba(255,170,110,.5)";
      c.beginPath();
      c.ellipse(x - rx * 0.25, y - ry * 0.45, rx * 0.4, ry * 0.18, -0.1, 0, 7);
      c.fill();
    };
    c.save();
    c.globalAlpha = cala;
    if (s < 0) {
      if (q > 0) ragu(E.x, T0() + 6, 390 * q, 50 * q);
      c.restore();
      return;
    }
    if (e > 14 && e < 52) {
      // colata dal bordo della pentola alla testa
      const w = 74 * dolce((e - 14) / 5) * (1 - dolce((e - 44) / 8)), x0 = px + E.dir * 150, y0 = T0() - 590, y1 = T0() - 470 + 90 * (1 - dolce((e - 14) / 5)) * -1;
      for (const [k, col] of [[8, "#4a0d06"], [0, "#c8301a"], [-w * 0.55, "#ee6a3c"]]) {
        if (w + k < 2) continue;
        c.strokeStyle = col;
        c.lineWidth = w + k;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(x0, y0);
        c.quadraticCurveTo(E.x - E.dir * 10, y0 + 6, E.x + 7 * Math.sin(e * 0.7), y1);
        c.stroke();
      }
    }
    if (q > 0) {
      // calotta in testa, lingue che colano, polpettine
      for (let j = 0; j < 7; j++) {
        const a = (j - 3) / 3, l = (120 + 170 * caso(j + E.seme)) * esce((e - 18 - j) / 24);
        c.strokeStyle = "#4a0d06"; c.lineCap = "round"; c.lineWidth = 46; c.beginPath(); c.moveTo(E.x + a * 118, T0() - 460 + 30 * a * a); c.lineTo(E.x + a * 132, T0() - 450 + 30 * a * a + l); c.stroke();
      }
      ragu(E.x, T0() - 470, 165 * q, 62 * q);
      for (let j = 0; j < 16; j++) {
        // carne trita
        c.fillStyle = j % 3 ? "#7a2a12" : "#f08a4a";
        c.beginPath();
        c.ellipse(E.x + (caso(j) - 0.5) * 240 * q, T0() - 474 + (caso(j + 9) - 0.5) * 62 * q, 11, 7, j, 0, 7);
        c.fill();
      }
      for (let j = 0; j < 7; j++) {
        const a = (j - 3) / 3, l = (120 + 170 * caso(j + E.seme)) * esce((e - 18 - j) / 24);
        c.strokeStyle = j % 2 ? "#c8301a" : "#b02413"; c.lineCap = "round"; c.lineWidth = 34; c.beginPath(); c.moveTo(E.x + a * 118, T0() - 462 + 30 * a * a); c.lineTo(E.x + a * 132, T0() - 450 + 30 * a * a + l); c.stroke();
      }
    }
    for (let j = 0; j < 26; j++) {
      const t = e - 17 - caso(j) * 22;
      if (t < 0 || t > 22) continue;
      const g = -PI * (0.08 + 0.84 * caso(j + E.seme)), w = 9 + 15 * caso(j * 3), x = E.x + Math.cos(g) * w * t, y = T0() - 480 + Math.sin(g) * w * t + 0.8 * t * t, r = 9 + 15 * caso(j * 7);
      if (y < T0()) ragu(x, y, r, r * (j % 3 ? 0.8 : 1));
    }
    c.restore();
    ogg(c, "pentola", 0, px, py, R, E.dir * 1.75 * gira, cala);
  };
  // ristreto: il gruppo cala dall'alto, la tazza gigante si chiude attorno all'altro e si riempie fino alla crema
  F.ristreto = (c, e, E, s) => {
    const cala = cl((E.fine - e) / 9), giu = esce(e / 9), su = dolce((e - 50) / 12), pieno = 0.86 * dolce((e - 12) / 34), y0 = T0() - 590 - 760 * (1 - giu) - 820 * su, L = 236, H = 470, vibra = e > 12 && e < 50 ? 3 * Math.sin(e * 2.3) : 0;
    c.save();
    c.globalAlpha = cala;
    if (s < 0) {
      // piattino e retro della tazza
      c.fillStyle = "#120a10"; c.beginPath(); c.ellipse(E.x, T0() + 8, 360 * giu, 44 * giu, 0, 0, 7); c.fill();
      c.fillStyle = "#cfd6dc"; c.beginPath(); c.ellipse(E.x, T0() + 2, 350 * giu, 37 * giu, 0, 0, 7); c.fill();
      c.fillStyle = "#f4f7f9"; c.beginPath(); c.ellipse(E.x, T0() - 2, 300 * giu, 25 * giu, 0, 0, 7); c.fill();
      c.restore();
      return;
    }
    // due getti
    const ap = dolce((e - 10) / 4) * (1 - dolce((e - 46) / 6)), fondo = T0() - H * (0.1 + 0.78 * pieno);
    if (ap > 0) for (const d of [-54, 54]) for (const [w, col] of [[34, "#1c0903"], [25, "#5a2408"], [9, "#d98a26"]]) {
      c.strokeStyle = col; c.lineWidth = w * ap; c.lineCap = "round"; c.beginPath(); c.moveTo(E.x + d, y0 + 92);
      for (let q = 1; q <= 6; q++) c.lineTo(E.x + d + 4 * Math.sin(e * 0.9 + q * 1.4 + d), y0 + 92 + ((fondo - y0 - 92) * q) / 6);
      c.stroke();
    }
    c.save();
    c.globalAlpha = 0.9 * cala * giu;
    c.translate(E.x, T0() + 4 - 640 * (1 - giu));
    N.tazza(c, L, H, pieno, 9);
    c.restore();
    // schizzi dove cade
    if (ap > 0.2) for (let j = 0; j < 14; j++) {
      const t = (e * 1.0 + caso(j) * 13) % 13, a = -PI * (0.15 + 0.7 * caso(j + E.seme)), w = 8 + 9 * caso(j * 3), r = (11 - t * 0.6) * (0.6 + caso(j + 4));
      c.fillStyle = j % 3 ? "#3a1406" : "#e8a040";
      c.beginPath(); c.arc(E.x + (j % 2 ? 54 : -54) + Math.cos(a) * w * t, fondo + Math.sin(a) * w * t + 0.7 * t * t, Math.max(1, r), 0, 7); c.fill();
    }
    // vapore dalla bocca
    if (e > 22) for (let j = 0; j < 9; j++) {
      const u = ((e - 22) / 34 + caso(j)) % 1;
      const x = E.x + (caso(j + 3) - 0.5) * 380 + 30 * Math.sin(u * 5 + j), y = T0() - H - 20 - 260 * u, r = 50 + 70 * u, g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,250,240," + 0.34 * Math.sin(PI * u) * cala + ")"); g.addColorStop(1, "rgba(255,250,240,0)");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    // gruppo cromato col braccetto
    c.translate(E.x + vibra, y0);
    c.lineJoin = "round";
    const cromo = (x, y, w, h, r) => {
      const g = c.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "#5c6068"); g.addColorStop(0.18, "#f6f8fa"); g.addColorStop(0.42, "#9aa1a9"); g.addColorStop(0.7, "#e8ecef"); g.addColorStop(1, "#4a4d55");
      c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
      c.lineWidth = 12; c.strokeStyle = "#120a10"; c.stroke(); c.fillStyle = g; c.fill();
    };
    c.save(); c.scale(E.dir, 1);
    cromo(118, -22, 70, 34, 8);
    c.beginPath(); c.moveTo(180, -30); c.lineTo(350, -2); c.quadraticCurveTo(378, 14, 350, 34); c.lineTo(180, 20); c.closePath();
    c.lineWidth = 12; c.strokeStyle = "#120a10"; c.stroke(); c.fillStyle = "#26222b"; c.fill();
    c.fillStyle = "rgba(255,255,255,.28)"; c.beginPath(); c.moveTo(190, -18); c.lineTo(344, 6); c.lineTo(340, 13); c.lineTo(190, -8); c.closePath(); c.fill();
    c.restore();
    cromo(-150, -210, 300, 150, 18);
    cromo(-128, -62, 256, 82, 20);
    cromo(-70, 18, 32, 74, 8); cromo(38, 18, 32, 74, 8);
    // manometro
    c.beginPath(); c.arc(0, -136, 58, 0, 7); c.lineWidth = 12; c.strokeStyle = "#120a10"; c.stroke(); c.fillStyle = "#f7f4ea"; c.fill();
    c.strokeStyle = "#ff3a22"; c.lineWidth = 8; c.beginPath(); c.arc(0, -136, 44, -0.5, 0.75); c.stroke();
    c.save(); c.translate(0, -136); c.rotate(-2.5 + 3 * dolce((e - 6) / 26) + 0.06 * Math.sin(e * 2)); c.strokeStyle = "#120a10"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(-10, 0); c.lineTo(42, 0); c.stroke(); c.restore();
    c.fillStyle = "#120a10"; c.beginPath(); c.arc(0, -136, 8, 0, 7); c.fill();
    c.restore();
  };
  // ondese: dietro all'altro si alza un muro di casse, le valvole si arroventano e la manopola passa il dieci
  F.ondese = (c, e, E, s) => {
    const cala = cl((E.fine - e) / 9), caldo = dolce((e - 6) / 34), colpo = (n) => Math.exp(-Math.max(0, e - n) * 0.16) * (e >= n ? 1 : 0), b = Math.max(colpo(0), colpo(10), colpo(21)), L = 172, H = 176;
    c.save();
    c.globalAlpha = cala;
    if (s < 0) {
      for (let r = 0; r < 4; r++) for (let j = 0; j < 5; j++) {
        const su = esce((e - r * 2.5 - Math.abs(j - 2)) / 10), x = E.x + (j - 2) * (L + 5), testa = r === 3, h = testa ? 92 : H, y = T0() + 10 - (r < 3 ? r * (H + 3) : 3 * (H + 3)) + 760 * (1 - su), z = 1 + 0.03 * b * Math.sin(e * 2 + j + r);
        if (su <= 0) continue;
        c.save(); c.translate(x, y - h / 2); c.scale(z, z);
        c.fillStyle = "#0c080e"; c.fillRect(-L / 2 - 4, -h / 2 - 4, L + 8, h + 8);
        c.fillStyle = "#2a2430"; c.fillRect(-L / 2, -h / 2, L, h);
        if (testa) {
          c.fillStyle = "#bdb4a6"; c.fillRect(-L / 2 + 12, 2, L - 24, 28);
          for (let k = 0; k < 6; k++) { c.fillStyle = "#15111a"; c.beginPath(); c.arc(-L / 2 + 30 + k * 20, 16, 7, 0, 7); c.fill(); }
          c.fillStyle = e % 8 < 5 ? "#ffb030" : "#c85a10"; c.beginPath(); c.arc(L / 2 - 24, 16, 8, 0, 7); c.fill();
          c.fillStyle = "#e9e0cf"; c.font = "900 24px NFC,Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SILE CITY", 0, -20, L - 40);
        } else {
          c.fillStyle = "#6d6455"; c.fillRect(-L / 2 + 10, -h / 2 + 10, L - 20, h - 20);
          c.fillStyle = "rgba(20,14,20,.32)"; for (let k = 0; k < 9; k++) { c.fillRect(-L / 2 + 10, -h / 2 + 12 + k * 18, L - 20, 5); }
          const g = c.createRadialGradient(0, 0, 4, 0, 0, 66 + 8 * b); g.addColorStop(0, "#1a141c"); g.addColorStop(0.3, "#463b40"); g.addColorStop(0.9, "#1d161e"); g.addColorStop(1, "rgba(29,22,30,0)");
          c.fillStyle = g; c.beginPath(); c.arc(0, 0, 66 + 8 * b, 0, 7); c.fill();
          if (b > 0.1) { c.globalAlpha = cala * b * 0.7; c.strokeStyle = E.col; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 70 + 18 * b, 0, 7); c.stroke(); }
        }
        c.restore();
      }
      c.restore();
      return;
    }
    // tre onde quadre che lo attraversano
    [0, 10, 21].forEach((n, q) => {
      const t = e - n;
      if (t < 0 || t > 22) return;
      for (let j = 0; j < 3; j++) anello(c, j % 2 ? "#ffffff" : j ? "#ff5a1e" : E.col, E.x, T0() - 260, 60 + (34 + 6 * q) * Math.max(0, t - j * 2), (26 + 6 * q) * (1 - t / 23), cala * cl(1 - t / 22), 1);
      c.strokeStyle = q % 2 ? "#fff0c8" : E.col; c.lineWidth = 12 * (1 - t / 23) + 2; c.lineJoin = "round"; c.globalAlpha = cala * (1 - t / 23); c.beginPath();
      for (let j = 0; j <= 28; j++) { const x = E.x - 560 + j * 40, a = (j % 2 ? 1 : -1) * (60 + 26 * q) * Math.sin((PI * j) / 28) * (1 - t / 30); c.lineTo(x, T0() - 260 + a); c.lineTo(x + 40, T0() - 260 + a); }
      c.stroke(); c.globalAlpha = cala;
    });
    // valvole ai lati, sempre piu' calde
    for (const lato of [-1, 1]) {
      const x = E.x + lato * 300, y = T0() - 60 + 500 * (1 - esce(e / 9));
      c.save(); c.translate(x, y);
      const g = c.createRadialGradient(0, -110, 4, 0, -110, 150 + 60 * caldo); g.addColorStop(0, "rgba(255,190,70," + (0.35 + 0.5 * caldo) + ")"); g.addColorStop(1, "rgba(255,90,10,0)"); c.fillStyle = g; c.fillRect(-220, -330, 440, 440);
      c.fillStyle = "#0c080e"; c.fillRect(-46, -4, 92, 56); c.fillStyle = "#8c7f70"; c.fillRect(-40, 2, 80, 44); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-30, 2, 12, 44);
      c.beginPath(); c.moveTo(-40, 0); c.lineTo(-40, -150); c.quadraticCurveTo(-40, -206, 0, -212); c.quadraticCurveTo(40, -206, 40, -150); c.lineTo(40, 0); c.closePath();
      c.fillStyle = "rgba(255,210,140," + (0.22 + 0.3 * caldo) + ")"; c.fill(); c.lineWidth = 7; c.strokeStyle = "#0c080e"; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = "rgba(255,255,255,.8)"; c.stroke();
      c.strokeStyle = caldo > 0.6 ? "#fff6d0" : "#ffb030"; c.lineWidth = 6; c.beginPath(); for (let k = 0; k <= 10; k++) c.lineTo(k % 2 ? 20 : -20, -36 - k * 11); c.stroke();
      c.restore();
    }
    // la manopola: dieci, undici
    c.translate(E.x + E.dir * 300, T0() - 400 - 700 * (1 - esce(e / 8)) + 4 * Math.sin(e * 2.2) * b);
    const giro = -2.4 + 5.2 * dolce((e - 2) / 24);
    c.beginPath(); c.arc(0, 0, 92, 0, 7); c.fillStyle = "#0c080e"; c.fill(); c.beginPath(); c.arc(0, 0, 80, 0, 7); c.fillStyle = "#d9d0c0"; c.fill();
    for (let k = 0; k <= 11; k++) { const a = -PI / 2 - 2.4 + (4.8 * k) / 11; c.save(); c.rotate(a + PI / 2); c.fillStyle = k === 11 ? "#ff2a1a" : "#2a2430"; c.fillRect(-4, -76, 8, k === 11 ? 24 : 15); c.restore(); }
    c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fillStyle = "#1a141c"; c.fill(); c.save(); c.rotate(Math.min(2.45, giro)); c.fillStyle = "#fff6d0"; c.fillRect(-5, -50, 10, 34); c.restore();
    if (e > 24) { c.font = "italic 900 84px NFC,Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 14; c.strokeStyle = "#0c080e"; c.lineJoin = "round"; c.strokeText("11!", 150, -10); c.fillStyle = "#ff3a1a"; c.fillText("11!", 150, -10); }
    c.restore();
  };
  // picchio: becca sempre nello stesso punto, poi cede il pavimento
  F.picchio = (c, e, E, s) => {
    if (s < 0) {
      if (e > 6) crepe(c, E.x, E.seme, esce((e - 6) / 34), cl((E.fine - e) / 12), E.col);
      return;
    }
    const n = Math.floor(e / 4);
    for (let j = Math.max(0, n - 2); j <= Math.min(n, 11); j++) {
      const t = e - j * 4, x = E.x - E.dir * 40 + (caso(j + E.seme) - 0.5) * 60, y = T0() - 400 + (caso(j * 5 + E.seme) - 0.5) * 70;
      scoppio(c, x, y, t, 9, j % 2 ? E.col : E.col2, 100 + j * 5);
      for (let k = 0; k < 3; k++) {
        const g = -PI * (0.1 + 0.8 * caso(k * 7 + j * 3)), w = 16 + 12 * caso(k + j);
        ogg(c, "tasto", e / 2 + k, x + Math.cos(g) * w * t, y + Math.sin(g) * w * t + 0.8 * t * t, 24, 0, cl((13 - t) / 5));
      }
    }
    if (e > 46) F.stelle(c, e - 46, Object.assign({}, E, { o: "tasto", fine: E.fine - 46 }), 1);
  };
  // librata: il Piano arriva di piatto e volano i fogli
  F.librata = (c, e, E, s) => {
    if (s < 0) return;
    const u = cl(e / 5), x = E.x - E.dir * (560 * (1 - u) + 40) - E.dir * 300 * dolce((e - 18) / 10), y = T0() - 330 - 60 * (1 - u);
    for (let j = 0; j < 16; j++) {
      const t = e - 5;
      if (t < 0) break;
      const g = -PI * caso(j + E.seme), w = 8 + 15 * caso(j * 3), fx = E.x + Math.cos(g) * w * t * 0.8, fy = T0() - 330 + Math.sin(g) * w * t * 0.7 + 0.32 * t * t;
      c.save();
      c.globalAlpha = cl((E.fine - e) / 9);
      c.translate(fx, fy);
      c.rotate(j + t * 0.12 * (j % 2 ? 1 : -1));
      c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 0.17 + j)));
      c.fillStyle = "#1a1220";
      c.fillRect(-23, -30, 46, 60);
      c.fillStyle = "#fff8e6";
      c.fillRect(-20, -27, 40, 54);
      c.fillStyle = j % 3 ? "#7fb3d8" : "#e88a6a";
      for (let k = 0; k < 4; k++) c.fillRect(-14, -20 + k * 11, 14 + 13 * caso(j + k), 4);
      c.restore();
    }
    if (e >= 5) scoppio(c, E.x, y, e - 4, 11, E.col2, 150);
    ogg(c, "libro", 0, x, y, 150, E.dir * (0.5 - 0.7 * u + 0.5 * dolce((e - 18) / 10)), cl((28 - e) / 8));
  };
  // camembert che si apre: nuvola verde, righe di puzza e mosche
  F.puzza = (c, e, E, s) => {
    F.nebbia(c, e, Object.assign({}, E, { col: "#5fae12", q: Math.max(E.q, 0.7) }), s);
    if (s < 0) return;
    const al = cl(e / 6) * cl((E.fine - e) / 10);
    c.save();
    c.lineCap = "round";
    for (let j = 0; j < 5; j++) {
      const x = E.x + (j - 2) * 74, y = T0() - 150 - e * 5 - 50 * caso(j);
      [["#17300a", 17], ["#c9f26a", 9]].forEach(([col, w]) => {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.globalAlpha = al * 0.9;
        c.beginPath();
        for (let q = 0; q <= 36; q++) c.lineTo(x + 22 * Math.sin(q * 0.28 + e * 0.32 + j), y - q * 5);
        c.stroke();
      });
    }
    for (let j = 0; j < 6; j++) {
      const a = e * (0.2 + 0.05 * caso(j)) + j * 1.7, x = E.x + Math.cos(a) * (120 + 60 * caso(j + 3)), y = T0() - 330 + Math.sin(a * 1.7 + j) * 110;
      c.globalAlpha = al;
      c.fillStyle = "rgba(235,245,255,.85)";
      c.beginPath();
      c.ellipse(x - 5, y - 8, 9, 4 + 3 * Math.abs(Math.sin(e * 1.9 + j)), -0.7, 0, 7);
      c.ellipse(x + 5, y - 8, 9, 4 + 3 * Math.abs(Math.sin(e * 1.9 + j)), 0.7, 0, 7);
      c.fill();
      c.fillStyle = "#17131c";
      c.beginPath();
      c.ellipse(x, y, 9, 6, 0, 0, 7);
      c.fill();
    }
    c.restore();
    ogg(c, "camembert", 0, E.x, T0() - 60 + 12 * Math.sin(e * 0.5) * Math.exp(-e * 0.1), 62, 0, al);
  };
  // "Baguette sua crapa": la baguette gigante arriva da dietro e batte tre volte, l'ultima piu' forte
  F.baguettata = (c, e, E, s) => {
    const COLPI3 = [6, 20, 38], R = 300, px = E.x + E.dir * 470, py = T0() - 640, bx = E.x + E.dir * 70, by = T0() - 205;
    if (s < 0) {
      COLPI3.forEach((q, j) => { if (e >= q) anello(c, E.col2, bx, by, 60 + (260 + 160 * (j > 1)) * esce((e - q) / 12), 24 * (1 - (e - q) / 14), cl(1 - (e - q) / 14), 0.8); });
      if (e >= 38) crepe(c, E.x, E.seme, esce((e - 38) / 8), cl((E.fine - e) / 10), E.col);
      return;
    }
    // angolo: 0 = a segno (dalla cerniera in alto dietro alla vittima fino al sedere), 1 = tutta indietro
    const su = (t) => {
      let v = 1;
      COLPI3.forEach((q, j) => {
        const pre = j ? q - COLPI3[j - 1] - 5 : 6;
        if (t <= q && t > q - pre) v = 1 - Math.pow(1 - (q - t) / pre, 3);
        else if (t > q && t <= q + 5) v = j > 1 ? 0.12 * Math.sin((t - q) * 1.3) : dolce((t - q) / 5);
        else if (j > 1 && t > q + 5) v = 0;
      });
      return v;
    };
    const via = dolce((e - 48) / 12), base = Math.atan2(by - py, bx - px), disegna = (v, alfa) => {
      const a = base - E.dir * 1.25 * v;
      const l = Math.hypot(bx - px, by - py) - 30;
      c.save();
      c.globalAlpha = alfa;
      c.translate(px + E.dir * 500 * via, py - 260 * via);
      c.rotate(a);
      N.oggetto2(c, "baguette", l - R * 0.55, 0, R);
      c.restore();
    };
    const v = su(e), prima = su(e - 1);
    if (Math.abs(prima - v) > 0.1) for (let j = 3; j > 0; j--) disegna(v + ((prima - v) * j) / 3.2, 0.2);
    disegna(v, cl(e / 3) * (1 - via));
    COLPI3.forEach((q, j) => {
      const t = e - q;
      if (t < 0 || t > 26) return;
      if (t < 7) scoppio(c, bx, by, t + 1, 9, E.col2, 90 + 50 * (j > 1));
      // briciole
      for (let k = 0; k < 13 + 9 * (j > 1); k++) {
        const g = -PI * (0.05 + 0.9 * caso(E.seme + k + j * 31)), w = 9 + 17 * caso(k * 3 + j), x = bx + Math.cos(g) * w * t, y = by + Math.sin(g) * w * t + 0.75 * t * t, r = 6 + 11 * caso(k * 7 + j);
        if (y > T0() + 6) continue;
        c.save();
        c.globalAlpha = cl((26 - t) / 8);
        c.translate(x, y);
        c.rotate(t * 0.3 + k);
        c.fillStyle = "#5a2a0c";
        c.fillRect(-r * 0.62, -r * 0.5, r * 1.24, r);
        c.fillStyle = k % 3 ? "#e79a3c" : "#ffe2a4";
        c.fillRect(-r * 0.45, -r * 0.34, r * 0.9, r * 0.66);
        c.restore();
      }
    });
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
  // ---------------------------------------------------------------- Gino Rubacuori
  let limoni = false;                                    // coi piccoli niente cuori: al loro posto limoni
  function cuor(c, x, y, r, col, alfa, giro) {
    if (alfa <= 0.02 || r < 1) return;
    if (limoni) return ogg(c, "limone", 0, x, y, r * 1.15, giro || 0, alfa);
    c.save();
    c.globalAlpha *= Math.min(1, alfa);
    c.translate(x, y); c.rotate(giro || 0); c.scale(r, r);
    c.beginPath(); c.moveTo(0, 0.95); c.bezierCurveTo(-1.5, -0.1, -0.95, -1.15, 0, -0.42); c.bezierCurveTo(0.95, -1.15, 1.5, -0.1, 0, 0.95); c.closePath();
    c.lineWidth = 0.2; c.lineJoin = "round"; c.strokeStyle = "#2a0614"; c.stroke();
    const g = c.createLinearGradient(-0.6, -0.9, 0.5, 0.9);
    g.addColorStop(0, "#ff9db0"); g.addColorStop(0.35, col); g.addColorStop(1, "#8e0a28"); c.fillStyle = g; c.fill();
    c.beginPath(); c.ellipse(-0.48, -0.38, 0.2, 0.11, -0.6, 0, 7); c.fillStyle = "rgba(255,255,255,.85)"; c.fill();
    c.restore();
  }
  // sguardo: chi lo prende negli occhi vede cerchi e cuori
  F.sguardo = (c, e, E, s) => {
    limoni = E.piccolo;
    const al = cl(e / 4) * cl((E.fine - e) / 9), y = T0() - 330;
    if (s < 0) {
      c.save();
      for (let j = 0; j < 6; j++) {
        const r = ((e * 5 + j * 52) % 312) + 14;
        c.globalAlpha = al * 0.75 * (1 - r / 330);
        c.lineWidth = 20; c.strokeStyle = j % 2 ? "#ffb52e" : "#ff3b5c";
        c.beginPath(); c.arc(E.x, y, r, 0, 7); c.stroke();
      }
      c.restore();
    }
    for (let j = 0; j < 9; j++) {
      const a = (j * 2 * PI) / 9 + e * 0.13, dav = Math.sin(a) >= 0;
      if (dav !== s > 0) continue;
      cuor(c, E.x + Math.cos(a) * 150 * esce(e / 8), y - 60 + Math.sin(a) * 42 - e * 1.1, 20 + 8 * caso(j), j % 3 ? "#ff3b5c" : "#ff7aa0", al, 0.35 * Math.sin(e * 0.2 + j));
    }
  };
  // mazurca: le note saltano fuori a ogni pedata, col giro di stelle
  F.mazurca = (c, e, E, s) => {
    F.stelle(c, e, E, s);
    if (s < 0) return;
    for (let j = 0; j < 8; j++) {
      const t = e - (j % 3) * 4, u = t / 30, a = -PI * (0.12 + 0.76 * ((j * 0.37) % 1));
      if (t < 0 || u >= 1) continue;
      ogg(c, "nota", j, E.x + Math.cos(a) * 330 * esce(u), T0() - 230 + Math.sin(a) * 290 * esce(u) + 90 * u * u, 34, 0.4 * Math.sin(t * 0.35 + j), 1 - dolce((u - 0.6) / 0.4));
    }
  };
  // el limón fatal: boccetta di dopobarba che spruzza, cuore gigante dietro, cuori rose e petali che girano attorno a chi lo prende
  F.limonfatal = (c, e, E, s) => {
    limoni = E.piccolo;
    const al = cl(e / 5) * cl((E.fine - e) / 10), batte = 1 + 0.07 * Math.sin(e * 0.55);
    if (s < 0) {
      cuor(c, E.x, T0() - 330, 330 * esce(e / 11) * batte, "#ff2f58", al * 0.92, 0.04 * Math.sin(e * 0.2));
      cuor(c, E.x, T0() - 330, 225 * esce(e / 14) * batte, "#ff86a4", al * 0.7, 0.04 * Math.sin(e * 0.2));
    }
    const n = 30;
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * PI) / n * 3 + e * 0.21, dav = Math.sin(a) >= 0;
      if (dav !== s > 0) continue;
      const h = ((j / n) * 560 + e * 7) % 560, r = (120 + h * 0.5) * esce(e / 11) * (1 + 1.5 * dolce((e - E.fine + 14) / 14)), x = E.x + Math.cos(a) * r, y = T0() - 10 - h + Math.sin(a) * 40, k = dav ? 1 : 0.75;
      if (j % 3 === 0) cuor(c, x, y, 27 * k * (0.8 + 0.5 * caso(j)), "#ff3b5c", al, 0.4 * Math.sin(e * 0.2 + j));
      else if (j % 3 === 1) ogg(c, "fiore", 0, x, y, 210 * k, a + e * 0.05, al);
      else ogg(c, "petalo", e / 2 + j, x, y, 34 * k, a, al);
    }
    if (s < 0) return;
    // nuvola di profumo e boccetta
    const su = esce(e / 9), bx = E.x - E.dir * 390, by = T0() - 505 + 900 * (1 - su) * (e < 9 ? 1 : 0), preme = Math.max(0, Math.sin(e * 0.62)), via = 700 * dolce((e - 50) / 11);
    for (let j = 0; j < 16; j++) {
      const u = ((e + caso(j) * 17) % 17) / 17, x = bx + E.dir * (60 + 330 * u), y = by - 78 + (caso(j + 4) - 0.35) * 240 * u, r = 16 + 62 * u, g = c.createRadialGradient(x, y, 0, x, y, r), q = 0.5 * al * Math.sin(PI * u) * cl((e - 8) / 5);
      g.addColorStop(0, "rgba(250,255,190," + q + ")"); g.addColorStop(1, "rgba(214,240,120,0)");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    c.save();
    c.globalAlpha = al; c.translate(bx, by - via); c.scale(E.dir * 0.8, 0.8); c.rotate(0.14 + 0.03 * Math.sin(e * 0.6)); c.lineJoin = "round";
    const scat = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
      tinta = (a, b, d) => { const g = c.createLinearGradient(-84, 0, 84, 0); g.addColorStop(0, a); g.addColorStop(0.35, b); g.addColorStop(1, d); c.fillStyle = g; };
    c.lineWidth = 13; c.strokeStyle = "#1a0c12";
    scat(-24, -92 + 14 * preme, 70, 34, 9); c.stroke(); tinta("#8a5a12", "#ffe59a", "#a86c14"); c.fill();                  // spruzzino
    scat(-20, -62, 40, 30, 6); c.stroke(); tinta("#7a4c0c", "#ffd566", "#94600f"); c.fill();
    scat(-84, -36, 168, 196, 30); c.stroke(); tinta("#7fae1e", "#f0ff9a", "#8dbb22"); c.fill();
    c.globalAlpha = al * 0.35; scat(-68, -20, 30, 160, 14); c.fillStyle = "#ffffff"; c.fill(); c.globalAlpha = al;
    scat(-64, 30, 128, 84, 10); c.fillStyle = "#fff6dc"; c.fill(); c.lineWidth = 4; c.strokeStyle = "#8e0a28"; c.stroke();
    c.scale(E.dir, 1);                                       // la scritta si legge sempre dritta
    c.fillStyle = "#8e0a28"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 24px NFC,'Arial Black',Impact,Arial"; c.fillText("EL LIMÓN", 0, 58, 112);
    c.font = "900 17px NFC,'Arial Black',Impact,Arial"; c.fillText("DOPOBARBA", 0, 88, 104);
    c.restore();
  };
  // ---------------------------------------------------------------- Pie'
  // tabellone e canestro: dietro il tabellone e mezzo ferro, davanti rete e l'altro mezzo
  function canestro(c, x, y, k, dir, s, rete, trema) {
    c.save(); c.translate(x, y); c.scale(dir * k, k); c.rotate(trema || 0); c.lineJoin = "round"; c.lineCap = "round";
    if (s < 0) {
      c.fillStyle = "#e9eef4"; c.lineWidth = 12; c.strokeStyle = "#140c16"; c.beginPath(); c.rect(-190, -250, 380, 236); c.stroke(); c.fill();
      const g = c.createLinearGradient(0, -250, 0, -14); g.addColorStop(0, "rgba(120,190,240,.42)"); g.addColorStop(1, "rgba(255,255,255,.1)"); c.fillStyle = g; c.fill();
      c.lineWidth = 9; c.strokeStyle = "#ff6a1e"; c.strokeRect(-178, -238, 356, 212); c.strokeRect(-70, -132, 140, 98);
      c.lineWidth = 17; c.strokeStyle = "#140c16"; c.beginPath(); c.ellipse(0, 10, 92, 22, 0, PI, 2 * PI); c.stroke();
      c.lineWidth = 9; c.strokeStyle = "#c93a10"; c.stroke();
    } else {
      const giu = 118 + 34 * rete;
      c.lineWidth = 6; c.strokeStyle = "#ffffff";
      for (let j = 0; j <= 8; j++) for (const d of [-1, 1]) {
        const a = -88 + j * 22, b = Math.max(-1, Math.min(1, (a + d * 46) / 88)) * (50 + 16 * rete);
        c.beginPath(); c.moveTo(a, 12 + 20 * Math.sqrt(Math.max(0, 1 - (a / 90) * (a / 90)))); c.quadraticCurveTo((a + b) / 2 * (1 + 0.16 * rete), 70, b, giu); c.stroke();
      }
      c.lineWidth = 17; c.strokeStyle = "#140c16"; c.beginPath(); c.ellipse(0, 10, 92, 22, 0, 0, PI); c.stroke();
      c.lineWidth = 9; c.strokeStyle = "#ff6a1e"; c.stroke();
    }
    c.restore();
  }
  // tiro da tre: il canestro scende sopra la testa e la palla ci passa dentro
  F.canestro = (c, e, E, s) => {
    const y = T0() - 560 - 420 * (1 - esce(e / 6)) - 520 * dolce((e - 30) / 8), dentro = cl(1 - Math.abs(e - 13) / 6), al = cl((E.fine - e) / 4);
    c.save(); c.globalAlpha = al;
    canestro(c, E.x, y, 0.86, E.dir, s, dentro, 0);
    if (s > 0 && e > 5) {
      const py = e < 11 ? cadi(e - 5, y - 330, y - 30, 6) : e < 17 ? y - 30 + 190 * ((e - 11) / 6) : T0() - 390 - 14 * (e - 17) + 1.3 * (e - 17) * (e - 17), px = e < 17 ? E.x : E.x + E.dir * 13 * (e - 17);
      ogg(c, "basket", 0, px, py, 52, e * 0.2, al);
      if (dentro > 0) canestro(c, E.x, y, 0.86, E.dir, s, dentro, 0);
      if (e > 17) F.stelle(c, e - 17, Object.assign({}, E, { q: 0.35 }), 1);
    }
    c.restore();
  };
  // s-ciaciada: canestro gigante dietro, pallone enorme che lo sfonda, tabellone in mille tochi
  F.sciaciada = (c, e, E, s) => {
    const cade = 9, t = e - cade, y = T0() - 470 - 500 * (1 - esce(e / 7)), al = cl((E.fine - e) / 9);
    c.save(); c.globalAlpha = al;
    if (s < 0) {
      if (t < 2) canestro(c, E.x, y, 1.75, E.dir, -1, 0, 0);
      if (t >= 0) crepe(c, E.x, E.seme, esce(t / 8), al, E.col);
      c.restore();
      return;
    }
    if (t >= 1) for (let j = 0; j < 26; j++) {               // vetri del tabellone
      const a = -PI * caso(j * 3 + E.seme), v = 14 + 24 * caso(j + 2), r = 20 + 34 * caso(j * 5), x = E.x + (caso(j) - 0.5) * 520 + Math.cos(a) * v * t, h = y - 230 + 360 * caso(j + 9) + Math.sin(a) * v * t * 0.7 + 0.62 * t * t;
      c.save(); c.translate(x, h); c.rotate(j + t * 0.16 * (j % 2 ? 1 : -1)); c.beginPath(); c.moveTo(-r, r * 0.5); c.lineTo(r * 0.2, -r); c.lineTo(r, r * 0.6); c.closePath();
      c.lineWidth = 5; c.strokeStyle = "#140c16"; c.stroke(); c.fillStyle = j % 4 ? "#d9ecf8" : "#ff6a1e"; c.fill(); c.restore();
    }
    const R = 190, by = e < cade ? cadi(e, -300, T0() - R * 0.75, cade) : T0() - R * 0.75 - 210 * Math.exp(-t * 0.07) * Math.abs(Math.sin(t * 0.2)) - 900 * dolce((e - 46) / 14);
    if (e > 1) { c.save(); c.translate(E.x, by); if (t >= 0 && t < 5) c.scale(1.18 - t * 0.036, 0.78 + t * 0.044); ogg(c, "basket", 0, 0, 0, R, e * 0.07, al); c.restore(); }
    if (t >= 0) {
      for (let j = 0; j < 14; j++) { const v = j % 2 ? 1 : -1, q = esce(t / 22); fumo(c, null, j, E.x + v * (90 + (130 + 26 * j) * q), T0() - 20 - 40 * caso(j) * q, 50 + 50 * q, 0.7 * (1 - t / 30)); }
      anello(c, E.col2, E.x, T0(), 90 + 560 * esce(t / 14), 26 * (1 - t / 16), cl(1 - t / 16), 0.2);
      F.stelle(c, t, Object.assign({}, E, { q: 0.6 }), 1);
    }
    c.restore();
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
  const PEZZI = { nfc49: ["pancioco", "camembert", "baguette"], nfc50: ["secia", "secia", "mocio"], nfc51: ["scaimetro", "scaimetro", "oseo"], nfc52: ["tasto", "guanto", "tasto"], nfc53: ["cuore", "libro", "libro"], nfc54: ["canoeo", "saame", "saame"], nfc56: ["ciucio", "acqua", "persuto"], nfc58: ["fongo", "rostbif", "pentola"], nfc64: ["tassina", "fumo", "tassina"], nfc66: ["fiore", "petalo", "fiore"] };      // chi lancia una cosa diversa per ogni speciale
  const scheda = (id) => {
    // visto una volta sola, su un Mac Intel di prova: senza scheda l'effetto si disegna lo stesso, la partita non si ferma, e resta scritto nel registro
    const t = TAB[id] || (N.avviso && N.avviso("effetti senza scheda: " + id), TAB.nfc3);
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
    const E = { x: ev.x, dir: ev.dir, o: PEZZI[ev.id] ? PEZZI[ev.id][ev.k - 2] : q.o, col: q.col, col2: q.col2, seme: ev.seme, q: ev.k === 4 ? 1 : 0.45, fine, piccolo: /^nfc(56|57|67)$/.test(ev.su || "") };
    c.save();
    if (ev.h && ev.h < 78) {
      // chi e' piccolo si prende una scena piccola: secchi, pentole e salami gli arrivano in testa, non sopra
      const z = cl((ev.h + 12) / 90, 0.6, 1);
      c.translate(E.x, T0());
      c.scale(z, z);
      c.translate(-E.x, -T0());
    }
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

  // Frasi di chi vince, due a testa. Quelle in veneto sono detti raccolti in rete o parole trovate nei dizionari
  // (dialetto-veneto.it, veja.it, aforisticamente.com, asparagobranco.it, babbel.com, barcon.it), qualcuna con la coda.
  const FRASI = {
    "01-nane": ["Chi dorme no ciapa pessi.", "El Sile no perdona."],
    "02-bepi": ["Far e desfar xe tuto un laorar!", "Cantier serà!"],
    nfc3: ["Muso duro e bareta fracada!", "A bareta non se ga gnaca mossa."],
    nfc4: ["A torghene e no metarghene el mucio caea.", "Schei e paura, mai avui!"],
    nfc5: ["Can che baja no mòrsega. Mi sì!", "Soto n'altro!"],
    nfc6: ["Mejo gasosa che aqua del Sil!", "Bevo amarena fin che posso, dopo dormo come un sasso."],
    nfc7: ["Do s-ciafe e tuti a casa!", "Vien fora, se te ga corajo!"],
    nfc8: ["I bauchi casca sempre par tera!", "Seco come un ciodo, ma no me piego!"],
    nfc9: ["Bevi amarena, che te vien i mostaci rossi!", "A chi che no ghe piase l'amarena, aqua de rubineto!"],
    nfc10: ["Mi no baro: so bravo!", "Varda e carte, no e me man!"],
    nfc11: ["Pesse grosso magna pesse picoeo!", "L'ospite xe come el pesse: dopo tri dì el taca a spuzare."],
    nfc12: ["Chi xe lento a magnar, xe lento a menar!", "Omo de panza, omo de sostanza!"],
    nfc13: ["Te conti come el do de cope co ndemo a bastoni!", "Come fa a far 15 più 18 non fa 36? Torna a scoea, che te do anca i conpiti!"],
    nfc14: ["Muso da tre bae un franco!", "Te ga na testa che gnaca i porsei!"],
    nfc15: ["A coa del can e i schei del vian i xe i primi mostrà!", "Campa, cavaeo, che l'erba cresse!"],
    nfc16: ["Bon da gnente come el paltan!", "Mi a to età saltavo i fossi par longo!"],
    nfc17: ["Te staco i brassi e te i meto in man!", "S-ciopo, stivai e cavài, no i se impresta mai."],
    nfc18: ["Xe inutile fermar el treno co a man!", "Quando e nuvole va in montagna, ciapa a zapa e va in campagna!"],
    nfc19: ["Date na sveiada e tirate na s-ciafa!", "Te ne do a do a do, fin che e deventa dispari!"],
    nfc20: ["Te vanto e te giro come un calseto!", "Te do na petenada!"],
    nfc21: ["Desso tiro fora a savata!", "To nona in carioea!"],
    nfc22: ["Rossa de vestito, e baeo senpre pulito!", "Picoea mi? Ma bona de menar!"],
    nfc23: ["Come te go fato, te desfo!", "Ti, sta casa no xe un albergo!"],
    nfc24: ["Do schei de bauco in scarsea no fa mai mal!", "Articolo quinto: chi ga i schei ga sempre vinto!"],
    nfc25: ["Ghe sprusso!", "Te cavo el capeo e me o meto mi!"],
    nfc26: ["Co el gato dorme, i sorzi baea!", "Finia a festa, finie e candee!"],
    nfc27: ["Chi no ga testa, ga gambe!", "Te ga vouo a bicicleta? Desso pedaea!"],
    nfc28: ["A ocio no se va da nissuna parte!", "Chi sbaja de testa, paga de scarsea!"],
    nfc29: ["Campane a ore, xe ora de disnar!", "Fa de più do campane insieme, che una da soea!"],
    nfc30: ["El can de do paroni more de fame!", "Tuti xe paroni a casa soa!"],
    nfc31: ["Carta canta, vian dorme!", "Te ga butà tuto in fosso!"],
    nfc32: ["Co l'aqua toca el naso, tuti impara a nuar!", "A tirarse massa indrio, se finisse co i piè in rio!"],
    nfc33: ["Co poco se vive, co gnente se sbadaja!", "I fantasmi verze i oci ai vivi!"],
    nfc34: ["No se pol far Nadal sensa schei!", "Te si durà da Nadal a San Stefano!"],
    nfc35: ["Te go tirà zo dae spese!", "Te go dà na man de bianco!"],
    nfc36: ["A Santa Cristina semo i mejo!", "El blues xe a vera musica, no quee robe che te scolti ti!"],
    nfc37: ["Te si tera, fango e aqua morta!", "E desso... atu fato?!"],
    nfc38: ["Te renderizo el serveo!", "Te si pèso de quei de Casae, te ga na testa da batar pai!"],
    nfc39: ["Te si perso pal caìgo!", "Tuto fumo e gnente rosto!"],
    nfc40: ["Te go pichetà sul posto!", "Te go messo drito, in boea col strumento!"],
    nfc41: ["Te si cibo pal me can Birilo!", "Xe stà più facie baterte che bevar tuto sto bibiton!"],
    nfc42: ["Te manca un bojo!", "Te lavo a testa co l'aqua de bojo!"],
    nfc43: ["Te stampo un sciafon in quadricromia!", "Te stampo sul muro, fronte e retro!"],
    nfc44: ["Tuti i gropi vien al petene!", "Te go fato peo e contropeo!"],
    nfc45: ["Te ga più tera che denti in boca!", "El terso tempo te o paghi ti!"],
    nfc46: ["Xe pèso el tacòn del sbrego!", "Te sbrego e rece!"],
    nfc47: ["Te ga spuà controvento!", "Te go fato su come un baozi!"],
    nfc48: ["A boca no xe straca, se no a sa da formajo!", "Xe rivà queo del formaio!"],
    nfc49: ["Vuto el pan coa ciocoeata?", "Voilà, ciapa e porta a casa!"],
    nfc50: ["Desso te lustro come un specio!", "Go netà anca ti!"],
    nfc51: ["Varda el fringueo!", "Te si fora scaea!"],
    nfc52: ["Toc toc! Chi xe? So mi!", "Dai e dai, el muro casca!"],
    nfc53: ["Dolse mi, amaro ti!", "Te si fora dal Piano!"],
    nfc54: ["Dolse prima, saeà dopo!", "Baciamo le mani... e i denti!"],
    nfc55: ["Te struco fin aea scorsa!", "Sintura nera, limon zalo!"],
    nfc56: ["Bubù! Uèèèè!", "Mio prosiuto!"],
    nfc57: ["Fulmine e gol!", "Dies a zero!"],
    nfc58: ["Go fato el ragù: magna!", "El posto dei fonghi no se dixe!"],
    nfc59: ["Peà mi, spetenà ti!", "Bis? No, te ga xà ciapà bastansa!"],
    nfc60: ["Babbamia che bota!", "Senti el Mi? Xe a to testa che sona!"],
    nfc61: ["Concerto finìo: desso lava e pentoe!", "Bachete mie, ossi tui!"],
    nfc62: ["Te go batuo... batuo... batuo...", "Bis? O ga za fato a copia!"],
    nfc63: ["Te go sonà tuta a scaea!", "Bianco, nero e viola: el to ocio!"],
    nfc64: ["Servìo al banco. Al tapeto, ansi!", "Dopio, ristreto, e ti destirà!"],
    nfc65: ["Bis no se fa: go zà brusà e valvole!", "Te go sentìo distorto... desso anca visto!"],
    nfc66: ["Tre rose, na Barchetta e desso anca ti!", "El do de picche? Mai acetà!"],
    nfc67: ["Canestro! E el tabeon ringrassia!", "Tre ponti, e casa!"]
  };
  Object.keys(FRASI).forEach((id) => (N.dati[id].frasi = FRASI[id]));
  // Nomi di pugno e calcio, uno per personaggio (Nane e Bepi li avevano gia'), e qualche speciale che ripeteva la super.
  const COLPI = {
    nfc3: ["Diretto di quartiere", "Pedata da marciapiede"],
    nfc4: ["Pugno al risparmio", "Calcio di resto"],
    nfc5: ["Pugno spaccone", "Calcio da bullo"],
    nfc6: ["Pugno co e boeisine", "Calcio traballante"],
    nfc7: ["Gancio da trattoria", "Pedata da sgabello"],
    nfc8: ["Pugno a martello", "Calcio inchiodato"],
    nfc9: ["Amarena in faccia", "Calcio di barattolo"],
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
    nfc48: ["Colpo di forma", "Calcio stagionato"],
    nfc49: ["Filone in testa", "Calcio alla francese"],
    nfc50: ["Colpo di mocio", "Calcio lucidante"],
    nfc51: ["Benedizione in scala", "Calcio 1:1"],
    nfc52: ["Pugno da cantiere", "Scarpone antinfortunistico"],
    nfc53: ["Lecca lecca in testa", "Calcio in variante"],
    nfc54: ["Manada da Palermo", "Pedata da cantier"],
    nfc55: ["Taglio aspro", "Calcio in kimono"],
    nfc56: ["Prosiutada", "Calcetto"],
    nfc57: ["Pugno col fulmine", "Calcio d'angolo"],
    nfc58: ["No, no e no!", "Zavatada"],
    nfc59: ["Manico in facia", "Calcio in levare"],
    nfc60: ["Manico de basso", "Calcio in Mi"],
    nfc61: ["Bacheta in fronte", "Gran cassa"],
    nfc62: ["Manico storto", "Calcio in riverbero"],
    nfc63: ["Pugno staccato", "Pedale de l'organo"],
    nfc64: ["Pugno pressà", "Scarponada"],
    nfc65: ["Pugno a valvole", "Calcio sul pedae"],
    nfc66: ["Rosa Traditrice", "Peada de mocassin"],
    nfc67: ["Pugneto", "Scarpa da basket"]
  };
  Object.keys(COLPI).forEach((id) => COLPI[id].forEach((nome, k) => (N.dati[id].mosse[k].nome = nome)));
  [["nfc11", 3, "Morso alla caviglia"], ["nfc12", 2, "Rimbalzo di pancia"], ["nfc33", 2, "Nebbia gelata"], ["nfc46", 2, "Pedale Sbrega a ritorno"]].forEach(([id, k, nome]) => (N.dati[id].mosse[k].nome = nome));

  // ------------------------------------------------------------------ scena della vittoria
  // Il vincitore piomba sul palco e balla per pose: una posa a battuta, presa di scatto e tenuta, come nei picchiaduro.
  // Non si volta mai: una figura disegnata di lato, se si ribalta, sembra di cartone.
  // posa = [x, fianchi, ginocchia, busto, salto, colpo]   (colpo: -1 niente, 0 pugno, 1 calcio)
  const B = {
    twist: [[-70, 0.13, 4, 0.05, 0, -1], [70, -0.13, 1, -0.05, 0, -1], [-70, 0.15, 5, 0.06, 0, -1], [0, 0, 0, -0.04, 0, 0], [70, -0.13, 4, -0.05, 0, -1], [-70, 0.13, 1, 0.05, 0, -1], [0, -0.06, 6, 0.06, 0, -1], [0, 0, 0, 0, 230, 1]],
    discoteca: [[60, 0.1, 3, 0.05, 0, -1], [120, -0.1, 0, -0.04, 0, 0], [60, 0.1, 3, 0.05, 0, -1], [0, -0.1, 0, -0.05, 0, 0], [-60, 0.1, 3, 0.05, 0, -1], [-120, -0.1, 0, -0.04, 0, 0], [-60, 0.08, 6, 0.07, 0, -1], [0, 0, 0, 0, 220, -1]],
    robot: [[0, 0.09, 0, 0, 0, -1], [0, 0.09, 6, 0, 0, -1], [70, 0, 0, 0, 0, 0], [70, -0.1, 0, 0, 0, -1], [0, -0.1, 6, 0, 0, -1], [-70, 0, 0, 0, 0, 0], [-70, 0.1, 3, 0, 0, 1], [0, 0, 6, 0.03, 0, -1]],
    moonwalk: [[-60, 0.1, 1, 0.07, 0, -1], [-120, -0.06, 3, 0.02, 0, -1], [-180, 0.1, 1, 0.07, 0, -1], [-180, 0, 0, -0.05, 0, 1], [-90, -0.1, 3, -0.03, 0, -1], [20, 0.08, 1, 0.05, 0, -1], [20, 0, 6, 0.05, 0, -1], [0, 0, 0, -0.04, 170, 0]],
    valzer: [[-90, 0.09, 1, 0.03, 30, -1], [-30, -0.05, 4, 0, 0, -1], [-30, 0.05, 1, -0.03, 0, -1], [90, -0.09, 1, -0.03, 30, -1], [30, 0.05, 4, 0, 0, -1], [30, -0.05, 1, 0.03, 0, 0], [0, 0.06, 6, 0.08, 0, -1], [0, 0, 0, -0.03, 120, -1]],
    headbang: [[0, 0.07, 5, 0.15, 0, -1], [0, -0.04, 0, -0.07, 0, -1], [0, 0.07, 5, 0.16, 0, -1], [0, -0.04, 0, -0.08, 0, 0], [40, 0.07, 5, 0.15, 0, -1], [40, -0.04, 0, -0.07, 0, -1], [0, 0.09, 6, 0.17, 0, -1], [0, 0, 0, -0.06, 260, 1]],
    cancan: [[0, 0.04, 2, 0, 50, 1], [0, -0.06, 4, 0, 0, -1], [50, 0.04, 2, 0, 60, 1], [50, -0.06, 4, 0, 0, -1], [0, 0.04, 2, 0, 50, 1], [-50, -0.06, 4, 0, 0, -1], [0, 0.06, 6, 0.05, 0, -1], [0, 0, 0, 0, 240, 1]],
    breakdance: [[-110, 0.12, 6, 0.08, 0, -1], [110, -0.12, 6, -0.04, 0, -1], [-60, 0.1, 6, 0.08, 0, 1], [60, -0.1, 6, 0, 0, 1], [0, 0.1, 2, 0.05, 0, 0], [0, -0.1, 2, -0.05, 0, 0], [0, 0, 6, 0.08, 0, -1], [0, 0, 0, 0, 280, 1]],
    giravolta: [[70, 0.12, 2, 0.03, 0, -1], [-70, -0.13, 2, -0.04, 0, -1], [70, 0.14, 4, 0.04, 0, -1], [0, 0, 0, -0.05, 40, 0], [-70, -0.13, 2, -0.04, 0, -1], [70, 0.13, 2, 0.04, 0, -1], [0, 0.1, 6, 0.07, 0, -1], [0, -0.04, 0, -0.04, 190, 0]],
    pogo: [[-40, 0.04, 0, 0.04, 150, -1], [40, -0.04, 0, -0.04, 150, -1], [-40, 0.04, 0, 0.04, 170, -1], [0, 0, 3, 0.05, 0, 0], [40, -0.04, 0, -0.04, 150, -1], [-40, 0.04, 0, 0.04, 150, -1], [0, 0, 6, 0.08, 0, -1], [0, 0, 0, 0, 320, 1]],
    marcia: [[60, 0.05, 1, -0.02, 14, -1], [120, -0.05, 1, 0.02, 14, -1], [180, 0.05, 1, -0.02, 14, -1], [180, 0, 0, -0.05, 0, 0], [90, 0.05, 1, 0.02, 14, -1], [0, -0.05, 1, -0.02, 14, -1], [0, 0, 6, 0.05, 0, -1], [0, 0, 0, -0.05, 150, 1]],
    barcolla: [[-80, 0.2, 2, 0.08, 0, -1], [30, -0.18, 4, -0.07, 0, -1], [120, 0.2, 1, 0.09, 0, -1], [60, -0.2, 5, -0.08, 0, -1], [-50, 0.16, 2, 0.05, 0, 0], [-110, -0.2, 4, -0.09, 0, -1], [0, 0.18, 6, 0.1, 0, -1], [0, -0.05, 0, -0.05, 90, 0]],
    pugile: [[30, 0.06, 2, 0.05, 26, -1], [30, 0, 0, 0.03, 0, 0], [-30, -0.06, 2, 0, 26, -1], [-30, 0, 0, 0.03, 0, 0], [40, 0.05, 3, 0.05, 0, 0], [70, 0, 0, 0.05, 0, 0], [0, -0.06, 6, 0, 0, -1], [0, 0, 0, -0.06, 200, 0]],
    budino: [[-50, 0.14, 6, 0, 0, -1], [50, -0.14, 0, 0, 34, -1], [-50, 0.16, 6, 0, 0, -1], [50, -0.16, 0, 0, 40, -1], [0, 0.1, 6, 0.04, 0, -1], [0, -0.06, 0, -0.05, 0, 0], [0, 0.04, 6, 0.04, 0, -1], [0, 0, 0, 0, 200, -1]],
    fantasma: [[-120, 0.16, 0, 0.08, 40, -1], [-40, -0.1, 0, 0, 70, -1], [90, -0.16, 0, -0.08, 40, -1], [90, 0, 0, 0, 80, 0], [0, 0.14, 0, 0.06, 40, -1], [-90, 0.1, 0, 0.08, 70, -1], [0, 0, 4, 0.06, 10, -1], [0, 0, 0, -0.06, 210, 0]],
    criceto: [[0, 0.04, 1, 0.07, 0, -1], [0, -0.02, 3, 0.05, 0, -1], [0, 0.04, 1, 0.07, 0, -1], [0, -0.02, 3, 0.05, 0, -1], [0, 0.04, 1, 0.07, 0, -1], [0, -0.02, 3, 0.05, 0, -1], [0, 0.04, 1, 0.07, 0, -1], [0, -0.02, 3, 0.05, 0, -1]],
    ventaglio: [[60, 0.14, 3, 0.05, 0, -1], [-20, -0.12, 1, -0.04, 0, 0], [-90, 0.12, 4, 0.06, 0, -1], [-20, 0, 0, -0.04, 30, 0], [60, -0.14, 3, 0, 0, -1], [0, 0.12, 1, 0.05, 0, 1], [0, -0.06, 6, 0.04, 0, -1], [0, 0, 0, -0.05, 180, 0]]
  };
  const ARRIVO = 20,                                     // fotogrammi di caduta prima di toccare il palco
    PRIMA = 46;                                          // da qui parte la musica del ballo
  const batte = (q) => cl(q.tempo * 0.9, 24, 40);
  const scatto = (u) => { const a = cl(u / 0.42) - 1; return 1 + 2.6 * a * a * a + 1.6 * a * a; };  // arriva deciso, supera appena e torna
  // colpi di scena: quando atterra e a ogni posa forte. Restituisce da quanti fotogrammi e' successo e quanto pesa
  function accento(q, t) {
    if (t < ARRIVO) return [99, 0];
    if (t < PRIMA + 4) return [t - ARRIVO, 1];
    const T = batte(q),
      n = Math.floor((t - PRIMA) / T),
      p = B[q.ballo][n % 8],
      e = t - PRIMA - n * T;
    if (p[4] > 100 && e > T * 0.78) return [e - T * 0.78, 0.8];     // ricade
    if (n % 8 === 0 && n && B[q.ballo][7][4] > 100) return [e + T * 0.22, 0.8];
    return p[5] >= 0 ? [e - 6, 0.45] : [99, 0];
  }
  function posa(id, q, t) {
    if (t < ARRIVO) return { x: 0, y: 1150 * Math.pow(1 - t / ARRIVO, 1.25), piega: 0, busto: 0, fianchi: 0, sy: 1.1, az: -1, passi: 0, and: 0 };
    if (t < PRIMA) {
      const e = t - ARRIVO, giu = Math.exp(-e / 7) * Math.cos(e * 0.24);
      return { x: 0, y: 0, piega: 6 * cl(1 - e / 24), busto: 0.05 * giu, fianchi: 0, sy: 1 - 0.13 * giu, az: -1, passi: 0, and: 0 };
    }
    const T = batte(q), n = Math.floor((t - PRIMA) / T), e = t - PRIMA - n * T, u = e / T, L = B[q.ballo],
      a = n ? L[(n + 7) % 8] : [0, 0, 0, 0, 0, -1], b = L[n % 8], k = scatto(u), mix = (j) => a[j] + (b[j] - a[j]) * k,
      volo = b[4] ? 4 * cl(u / 0.78) * (1 - cl(u / 0.78)) : 0, m = b[5] >= 0 ? N.tempi[id][b[5]] : null;
    // il colpo si distende in un lampo, resta fermo a lungo e si ritira
    let tc = 0;
    if (m) {
      const f0 = m.attive[0][0] + 1;
      tc = u < 0.22 ? f0 * (u / 0.22) : u < 0.74 ? f0 : f0 + ((u - 0.74) / 0.26) * (m.fine - 1 - f0);
    }
    const molla = Math.sin(PI * cl(u / 0.5)) * 0.045 * (b[4] ? -1.4 : 1), ricade = b[4] > 100 && u > 0.78 ? Math.sin(PI * (u - 0.78) / 0.22) : 0;
    return {
      x: mix(0), fianchi: mix(1), piega: cl(mix(2) + 5 * ricade, 0, 6), busto: mix(3), y: b[4] * volo,
      sy: 1 - molla - 0.1 * ricade + 0.012 * Math.sin((2 * PI * t) / T), az: m && tc >= 1 ? b[5] : -1, tc: Math.floor(tc),
      passi: mix(0) * 1.6 + (b[0] === a[0] ? 0 : 0), and: Math.abs(b[0] - a[0]) > 20 && u < 0.5 && !b[4] ? 6 * Math.sin(PI * u / 0.5) : 0
    };
  }
  // copia piccola del vincitore, tinta di un colore: serve per il contorno, le scie e le ombre giganti
  const copie = { id: "", t: -1, l: [] };
  const LC = 460, AC = 470, KC = 0.5;                    // misure della copia; il piede sta a (LC / 2, AC - 40)
  function copia(fn, col, j) {
    let o = copie.l[j];
    if (!o) {
      o = copie.l[j] = { c: document.createElement("canvas") };
      o.c.width = LC;
      o.c.height = AC;
    }
    const c = o.c.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.clearRect(0, 0, LC, AC);
    c.save();
    c.translate(LC / 2, AC - 40);
    c.scale(KC, KC);
    fn(c);
    c.restore();
    c.globalCompositeOperation = "source-in";
    c.fillStyle = col;
    c.fillRect(0, 0, LC, AC);
    return o;
  }
  const incolla = (c, o, x, y, k) => c.drawImage(o.c, x - (LC / 2) * k / KC, y - (AC - 40) * k / KC, (LC * k) / KC, (AC * k) / KC);
  function figuraFinale(c, s, n, t, p) {
    const g = s.giocatori[n];
    const f = Object.assign({}, g, {
      azione: p.az, t: p.tc || 0, pose: 0, stordito: 0, colpito: 0, guardia: 0, difesa: 0, basso: false, inv: 0, slow: 0, rete: 0, nodo: 0, collante: 0, cotone: 0, te: 0, mirino: 0,
      atterra: 0, connesso: null, vy: 0, y: 0, x: 0, passi: p.passi, passoDir: 1, andatura: p.and, piega: p.piega, verso: 1, scatto: 0, rialzo: 0, tenta: 0, palco: t, senzaOmbra: true, senzaScia: true, vita: Math.max(1, g.vita)
    });
    c.save();
    c.transform(1, 0, -p.fianchi, 1, 0, 0);              // i piedi restano a terra, il corpo ondeggia
    c.rotate(p.busto);
    c.scale(2 - p.sy, p.sy);
    c.translate(0, -T0());
    N.figura(c, Object.assign({}, s, { fase: "lotta", tick: t, lancio: null }), f, n);
    c.restore();
  }
  const vicino = (c, q, t, x) => {                       // la camera stringe un poco sui colpi di scena
    const [e, forza] = accento(q, t);
    const z = 1 + 0.055 * forza * Math.exp(-Math.max(0, e) / 7) * (e >= 0 ? 1 : 0), tr = e >= 0 && forza > 0.7 ? 9 * Math.exp(-e / 4) : 0;
    c.translate(x + tr * Math.sin(e * 2.3), 640 + tr * Math.cos(e * 3.1));
    c.scale(z, z);
    c.translate(-x, -640);
  };
  S.scala = (id) => 1.16 * cl(108 / (N.dati[id].h || 108), 1, 1.32);      // sul palco i piccoli si vedono bene quanto i grandi
  S.balla = (c, s, n, x, t, k) => {
    const g = s.giocatori[n], q = scheda(g.id), p = posa(g.id, q, t), T = batte(q), ricca = !N.regia || N.regia.dettaglio > 0;
    if (q.ballo === "criceto" && t >= PRIMA) { p.passi = (t - PRIMA) * 15; p.and = 6; }
    const px = x + p.x * k, py = T0() - p.y * k;
    c.save();
    vicino(c, q, t, x);
    if (q.ballo === "criceto" && t >= PRIMA) ruotaCriceto(c, px, k, (t - PRIMA) * 0.11);
    // ombra a terra, piu' piccola quando e' in aria
    c.globalAlpha = 0.55 * cl(1 - p.y / 700);
    c.fillStyle = "#05020c";
    c.beginPath();
    c.ellipse(px, T0() + 5, 178 * k * cl(1 - p.y / 1400), 25 * k, 0, 0, 7);
    c.fill();
    if (ricca) {
      // scie colorate: dove si trovava pochi fotogrammi fa
      if (t > ARRIVO - 12)
        [[9, 0.2], [5, 0.34]].forEach(([d, a], j) => {
          const v = posa(g.id, q, Math.max(0, t - d)), dx = v.x - p.x, dy = v.y - p.y, via = Math.abs(dx) + Math.abs(dy);
          if (via < 14) return;
          const o = copia((w) => figuraFinale(w, s, n, t - d, v), j ? q.col : q.col2, 1 + j);
          c.globalAlpha = a * cl(via / 60);
          incolla(c, o, x + v.x * k, T0() - v.y * k, k);
        });
      // contorno luminoso, come un adesivo
      const o = copia((w) => figuraFinale(w, s, n, t, p), q.col, 0);
      c.globalAlpha = p.az >= 0 ? 0.9 : 0.6;
      const r = 5 + 2 * Math.sin((2 * PI * t) / T);
      for (let j = 0; j < 8; j++) incolla(c, o, px + r * Math.cos(j * PI / 4), py + r * Math.sin(j * PI / 4), k);
    }
    c.globalAlpha = q.ballo === "fantasma" ? 0.86 : 1;
    c.translate(px, py);
    c.scale(k, k);
    figuraFinale(c, s, n, t, p);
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
  // Palco: raggi del colore del vincitore, nome gigante che scorre, ombre alte che ballano con lui, lampi e oggetti a ogni posa forte
  const quinte = {};
  function scuro(col, k) {
    const v = parseInt(col.slice(1, 7), 16);
    return "rgb(" + [v >> 16, (v >> 8) & 255, v & 255].map((w) => Math.round(w * k)).join(",") + ")";
  }
  function retino(col) {                                 // puntini da fumetto, sempre piu' grossi verso il basso
    if (quinte.col === col) return quinte.c;
    const o = document.createElement("canvas"), c = o.getContext("2d");
    o.width = 960;
    o.height = 300;
    c.fillStyle = col;
    for (let r = 0; r < 17; r++)
      for (let j = -1; j < 54; j++) {
        c.beginPath();
        c.arc(j * 18 + (r & 1) * 9, r * 18, 0.6 + r * 0.5, 0, 7);
        c.fill();
      }
    quinte.col = col;
    return (quinte.c = o);
  }
  S.palco = (c, id, x, t, strato, alfa) => {
    const q = scheda(id), T = batte(q), [e, forza] = accento(q, t), caldo = N.regia ? N.regia.dettaglio > 0 : true,
      b = t < PRIMA ? 0 : ((t - PRIMA) % T) / T, colpo = Math.exp(-b * 5) * (t < PRIMA ? 0 : 1);
    c.save();
    if (strato < 0) {
      c.globalAlpha = alfa;
      const f = c.createRadialGradient(x, 600, 60, x, 600, 1250);
      f.addColorStop(0, scuro(q.col, 0.62));
      f.addColorStop(0.45, scuro(q.col, 0.26));
      f.addColorStop(1, "#080312");
      c.fillStyle = f;
      c.fillRect(-20, -60, 1960, 1200);
      vicino(c, q, t, x);
      // raggi che girano piano e respirano sul tempo
      c.fillStyle = q.col;
      c.globalAlpha = (0.12 + 0.1 * colpo) * alfa;
      c.beginPath();
      for (let j = 0; j < 14; j++) {
        const a = t * 0.004 + (j * 2 * PI) / 14;
        c.moveTo(x, 600);
        c.lineTo(x + 1700 * Math.cos(a), 600 + 1700 * Math.sin(a));
        c.lineTo(x + 1700 * Math.cos(a + 0.2), 600 + 1700 * Math.sin(a + 0.2));
      }
      c.fill();
      c.globalAlpha = 0.34 * alfa;
      c.drawImage(retino(q.col), -20, 560, 1960, 580);
      if (caldo) {
        // nome gigante, solo contorno, che scorre dietro
        c.save();
        c.translate(x, 330);
        c.rotate(-0.1);
        c.font = 'italic 900 250px NFC, "Arial Black", Arial, sans-serif';
        c.textBaseline = "middle";
        c.lineWidth = 5;
        c.strokeStyle = q.col2;
        const nome = (N.nomeVero ? N.nomeVero(id) : N.dati[id].nome).toUpperCase() + "   ";
        if (quinte.nome !== nome) { quinte.nome = nome; quinte.l = Math.max(200, c.measureText(nome).width); }
        c.globalAlpha = 0.2 * alfa;
        for (let r = 0; r < 2; r++) {
          let u = -900 - ((((r ? -1 : 1) * t * 2.2) % quinte.l) + quinte.l) % quinte.l;
          for (; u < 1500; u += quinte.l) c.strokeText(nome, u, r * 270 - 60);
        }
        c.restore();
      }
      // pedana: bordo acceso e onde che partono a ogni battuta
      const y = T0() + 18;
      c.globalAlpha = 0.92 * alfa;
      c.fillStyle = "#0b0518";
      c.beginPath();
      c.ellipse(x, y + 26, 520, 70, 0, 0, 7);
      c.fill();
      const lu = c.createRadialGradient(x, y, 20, x, y, 500);
      lu.addColorStop(0, scuro(q.col, 0.95));
      lu.addColorStop(1, scuro(q.col, 0.16));
      c.fillStyle = lu;
      c.beginPath();
      c.ellipse(x, y, 520, 66, 0, 0, 7);
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = q.col2;
      c.globalAlpha = (0.55 + 0.45 * colpo) * alfa;
      c.stroke();
      c.lineWidth = 7 * (1 - b);
      c.globalAlpha = 0.6 * (1 - b) * alfa * (t < PRIMA ? 0 : 1);
      c.beginPath();
      c.ellipse(x, y, 160 + 350 * b, (160 + 350 * b) * 0.127, 0, 0, 7);
      if (b < 0.98) c.stroke();
      // fascio di luce dall'alto
      const g = c.createLinearGradient(0, -60, 0, T0());
      g.addColorStop(0, "rgba(255,250,230,.42)");
      g.addColorStop(1, "rgba(255,250,230,.04)");
      c.globalAlpha = alfa;
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 70, -80);
      c.lineTo(x + 70, -80);
      c.lineTo(x + 370, T0() + 20);
      c.lineTo(x - 370, T0() + 20);
      c.fill();
      // lampo a stella dietro la posa
      if (e >= 0 && e < 16) {
        const u = e / 16, r = (260 + 420 * Math.sqrt(u)) * (0.6 + 0.6 * forza), xs = x + posa(id, q, t).x * S.scala(id);
        c.globalAlpha = (1 - u) * 0.85 * alfa;
        c.fillStyle = q.col2;
        c.beginPath();
        for (let j = 0; j < 28; j++) {
          const a = (j * PI) / 14 + 0.1, w = j & 1 ? r * 0.52 : r * (0.85 + 0.3 * caso(j + Math.floor(t / 40)));
          c.lineTo(xs + w * Math.cos(a), 640 + w * Math.sin(a) * 0.9);
        }
        c.fill();
      }
    } else {
      vicino(c, q, t, x);
      // atterraggio: onda e polvere
      if (e >= 0 && e < 26 && forza > 0.7) {
        const u = e / 26;
        c.globalAlpha = (1 - u) * alfa;
        c.strokeStyle = "#fff";
        c.lineWidth = 16 * (1 - u);
        c.beginPath();
        c.ellipse(x, T0() + 8, 120 + 560 * Math.sqrt(u), 16 + 74 * Math.sqrt(u), 0, 0, 7);
        c.stroke();
        c.fillStyle = q.col2;
        for (let j = 0; j < 16; j++) {
          const l = j & 1 ? 1 : -1, d = (90 + 420 * caso(j)) * Math.sqrt(u);
          c.globalAlpha = 0.5 * (1 - u) * alfa;
          c.beginPath();
          c.arc(x + l * (70 + d), T0() - 60 * caso(j * 3) * Math.sin(PI * u), (14 + 26 * caso(j * 7)) * (0.5 + u), 0, 7);
          c.fill();
        }
      }
      // gli oggetti del vincitore schizzano fuori a fontana quando atterra
      if (t > ARRIVO) {
        const giro = T * 8, tt = t < PRIMA + T * 7.78 ? t - ARRIVO : (t - PRIMA - T * 7.78) % giro;
        if (tt < 78)
          for (let j = 0; j < 14; j++) {
            const vx = (j - 6.5) * 1.5 + 2 * (caso(j) - 0.5), vy = 23 + 9 * caso(j * 5);
            const oy = T0() - 60 - vy * tt + 0.42 * tt * tt;
            if (oy < T0() + 30) ogg(c, q.o, tt / 3 + j * 2, x + vx * tt * 1.15, oy, 40 + 16 * caso(j * 11), tt * 0.07 * (j & 1 ? 1 : -1) + j, cl((78 - tt) / 14) * alfa);
          }
      }
      // scintille lente che salgono
      c.fillStyle = q.col2;
      for (let j = 0; j < 26; j++) {
        const v = 1.2 + 2 * caso(j), y = T0() + 30 - ((caso(j * 3) * 1000 + t * v) % 1000), r = 2 + 4 * caso(j * 9);
        c.globalAlpha = 0.75 * alfa * cl((y - 40) / 300) * (0.6 + 0.4 * Math.sin(t * 0.1 + j));
        c.beginPath();
        c.arc(x + (caso(j) - 0.5) * 1050 + 26 * Math.sin(t * 0.03 + j), y, r, 0, 7);
        c.fill();
      }
      if (t >= ARRIVO && t < ARRIVO + 7) {
        c.globalAlpha = 0.8 * (1 - (t - ARRIVO) / 7) * alfa;
        c.fillStyle = "#fff";
        c.fillRect(-60, -100, 2040, 1300);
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

// I tiri escono dalla mano: nei primi istanti si vedono partire da li', poi raggiungono la loro traiettoria. Solo disegno.
(function (N) {
  "use strict";
  const tiri = N.regiaTiri;
  if (!tiri) return;
  N.regiaTiri = function (c, s) {
    const volo = [];
    s.proiettili.forEach((p) => {
      const da = s.giocatori[p.da], m = N.manoVista && N.manoVista[p.da];
      if (p.pedal || p.originale || !m || p.eta >= 9 || !da || !N.dati[da.id].num || N.dati[da.id].key === "laser") return volo.push(p);
      const u = p.eta / 9, e = u * u * (3 - 2 * u), k = 0.57 + 0.43 * e;
      c.save();
      c.translate(m[0] + (p.x - m[0]) * e, N.terra - (m[1] + (p.y - m[1]) * e));
      c.scale(k, k);
      c.translate(-p.x, p.y - N.terra);
      tiri(c, Object.assign({}, s, { proiettili: [p] }));
      c.restore();
    });
    if (volo.length) tiri(c, volo.length === s.proiettili.length ? s : Object.assign({}, s, { proiettili: volo }));
  };
})(window.NFC);
