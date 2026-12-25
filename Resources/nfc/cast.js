(function (N) {
  "use strict";
  const table = `Tony Bareta|Berretto volante|Testa dura|Testata di quartiere|cap|da|ffa744|10|95
Gianni Peoco|Spiccioli|Scippo|Pioggia di schei|coin|pt|ffdc55|11|92
Franco Ganassa|Catenata|Spallata|Diretto del gradasso|chain|ld|ff673e|9|103
Gino Sgnapa|Goccia di fuoco|Sbandata|Giro di grappa|drop|sd|a6e352|9|94
Renzo Barufa|Uno due|Gomitata|Rissa al bancone|fist|fd|ff5731|10|99
Lino Ciodo|Calcio a forbice|Scivolata|Calcio chilometrico|nail|la|6adaff|12|109
Mario Ombreta|Schizzo di vino|Risucchio|Onda di rosso|drop|wt|fc527c|8|99
Piero Scarsèo|Carta truccata|Passo falso|Asso nella manica|card|st|ffcc7c|10|101
Rino Sardèa|Sardina a razzo|Morso|Morso del molo|fish|pd|65e4eb|12|87
Poldo Panza|Panciata|Calpestata|Panciata reale|meat|hg|ff9a44|7|104
Sandro Briscola|Tre di coppe|Taglio del mazzo|Asso di bastoni|card|pl|ffe576|9|92
Walter Flipper|Sfera cromata|Tilt|Multiball|ball|sl|aadaff|10|102
Tano Forcon|Affondo|Rastrellata|Raccolto furioso|fork|lt|ffca63|8|106
Dino Badìl|Badilata|Faglia|Terremoto|rock|hg|ff975d|8|97
Silvano S-ciopo|Richiamo|Trappola|Battuta nel bosco|leaf|pt|bce34a|10|102
Aldo Trator|Copertone|Marcia bassa|Aratura totale|tire|gd|ffc24d|7|105
Gina Sberla|Manrovescio|Schiaffo doppio|Cinque dita|fist|hf|ff685d|9|102
Betta Greza|Colpo di phon|Piega a caldo|Ciclone cotonatura|wind|wf|ff4faf|11|100
Nonna Bisi|Bastonata|Scippo inverso|Borsettata finale|bag|lt|ec94ff|9|81
Eva Cotoea|Ruota di gonna|Piroetta|Vortice scarlatto|skirt|fd|ff5045|12|96
Mamma Polenta|Polenta calda|Mestolata|Paiolo bollente|drop|sh|ffca24|8|100
Peocina Magnaschei|Ducati|Borsa o vita|Ballo in maschera|coin|pt|ec95ff|10|101
Gigi Tamarro|Subwoofer|Sgommata|Scarico libero|wave|wd|ff6555|10|100
DJ Pantegana|Scratch|Doppio piatto|Bassi profondi|disc|pf|f06bff|11|97
Gino Volata|Ruota libera|Sprint|Scatto sulla Restera|wheel|gd|ffda44|13|100
Tina Sbarbatea|Squadra volante|Sezione|Prospettiva a fuga|tri|wl|66f7ff|10|98
Don Piero|Rintocco|Campanata|Campane a festa|bell|wh|ffda6b|8|100
El Parón|Fatture|Valigetta|Fatturato record|card|ph|67ffa7|9|103
Plotterone|Rullo|Carta continua|Stampa infinita|paper|lt|8aeafd|8|110
Ciccio Nèga|Ciambella|Tuffo|Alta marea|ring|sd|4ecfff|9|99
Il Fantasma del Sile|Nebbia|Remata|Risucchio del Sile|mist|sl|78ffef|11|104
Babbo Nutria|Pacco sorpresa|Sacco pieno|Slavina di regali|gift|sh|ff4646|8|105
La Gran Nutria del Sile|Onda di risorgiva|Argine rotto|Piena millenaria|wave|wg|67ffd5|8|119
Bistecca Cricetone|Sputacotone|Guance gonfie|Valanga di ovatta|cotton|ps|fff8e5|9|88
Giorgio El Costruttor|Tavola tecnica|Demolizione|Variante in corso|tri|wh|ffc761|9|105
Cesare Smanetton|Glitch|Mouse a frusta|Schermata blu|pixel|pl|589bff|10|99
Gizem Calìgo|Nebbia del Sile|Spira del tubo|Calìgo assoluto|mist|st|75ffe3|11|97
Ambra Piantapicheti|Raggio laser|Treppiedata|Esproprio immediato|laser|wl|ff5053|10|96
Leti Bibitona|Getto a pressione|Borracciata|Diluvio rosa|drop|wh|ff86ca|10|99
Ale Scotadéo|Tè bollente|Teierata|Infusione infernale|steam|sf|ff9960|10|94
Albi Pissèt de Fero|Pizzettata|Gancio di barba|Pissèt infrangibile|chain|lt|e1f0ff|9|99
Flavia Tressalonga|Frustata|Nodo|Vortice nero|braid|lt|cc8cff|12|103
Jack Spaccaossi|Pallonata|Mischia|Placcaggio Spaccaossi|rugby|wd|62ffc2|11|109
Giulio Sbregacasse|Pedale Boss a ritorno|Chitarrata|Distorsione totale|wave|wl|ffbe44|10|102
Liming Sbregavento|Raffica de raviòi|Ventaglio|Tempesta di seta|bao|pf|ff7954|12|96
Sergio Taleggio|Colata filante|Taleggiata|Stagionatura estrema|cheese|gh|ffe575|9|105`.split("\n"),
    old = N.figura,
    ready = [N.pronto],
    PI = Math.PI;
  const extra = {
    3: "Ogni scheo conta!",
    11: "Ghe xe posto par el dolce?",
    18: "Varda che man!",
    19: "Te sistemo mi!",
    20: "Varda che te vedo.",
    22: "La polenta xe pronta!",
    26: "Scia libera!",
    35: "Basta un fià de coton.",
    36: "Variante approvata!",
    37: "Speta che riavìo!",
    38: "Sparìo nel calìgo.",
    39: "Misura due volte.",
    40: "No sta sporcarme el vestìo!",
    41: "Vuto un tè?",
    43: "Un nodo e via!",
    44: "Meta!",
    45: "Ancora un giro!",
    46: "Atu fame, ceo?",
    47: "Stagionatura perfetta!"
  };
  const canvas = (w, h) => {
    let a = document.createElement("canvas");
    a.width = w;
    a.height = h;
    return a;
  };
  function stroke(c, co, w, ...p) {
    c.beginPath();
    c.strokeStyle = co;
    c.lineWidth = w;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.moveTo(p[0], p[1]);
    for (let j = 2; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]);
    c.stroke();
  }
  function oval(c, x, y, w, h, col, br, l) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * PI);
    if (col) {
      c.fillStyle = col;
      c.fill();
    }
    if (br) {
      c.strokeStyle = br;
      c.lineWidth = l || 2;
      c.stroke();
    }
  }
  const ink = "#241529",
    white = "#fff9df";
  function paintShot(c, d, t, j, superhit) {
    const key = d.key,
      col = d.col;
    c.save();
    c.scale(superhit ? 1.68 : 1, superhit ? 1.68 : 1);
    c.globalCompositeOperation = "lighter";
    let grad = c.createRadialGradient(0, 0, 1, 0, 0, 99);
    grad.addColorStop(0, col);
    grad.addColorStop(1, col + "00");
    oval(c, 0, 0, 100, 100, grad);
    for (let i = 0; i < 5; i++) {
      let z = Math.sin(t * 0.2 + i) * 52;
      stroke(c, col + "85", 5, -90 - i * 18, z, 0, z * 0.6);
    }
    c.globalCompositeOperation = "source-over";
    const line = (...a) => stroke(c, ...a),
      O = (...a) => oval(c, ...a);
    c.rotate(
      [
        "wave",
        "laser",
        "wind",
        "mist",
        "steam",
        "pixel",
        "cotton",
        "drop",
        "bao",
        "cheese",
        "fish",
        "rugby",
        "paper"
      ].includes(key)
        ? 0.13 * Math.sin(t * 0.3)
        : t * 0.14
    );
    if (key === "fist" || key === "bag" || key === "meat") {
      c.drawImage(N.immagini["02-bepi"].parti[8], -73, -53, 144, 108);
    } else if (key === "chain" || key === "braid" || key === "nail" || key === "fork") {
      for (let a = -3; a < 4; a++)
        O(a * 16, 14 * Math.sin(a * 0.75 + t * 0.25), 15, 11, key === "braid" ? ink : "#586174", col, 4);
    } else if (key === "leaf" || key === "skirt") {
      for (let z = 0; z < 7; z++) {
        c.rotate(0.898);
        O(0, 33, 13, 35, col, white, 2);
      }
      O(0, 0, 15, 15, "#ffcc37");
    } else if (key === "rock") {
      c.drawImage(N.immagini["02-bepi"].extra[4], -105, -56, 210, 112);
    } else if (key === "bell") {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(-44, 22);
      c.lineTo(-33, -30);
      c.quadraticCurveTo(0, -68, 33, -30);
      c.lineTo(44, 22);
      c.fill();
      O(0, 23, 50, 14, ink, col, 5);
      O(0, 36, 10, 10, col);
    } else if (key === "drop") {
      O(0, 0, 61, 34, col, white, 3);
      O(-17, -11, 23, 6, "#fffc");
      for (let a = 0; a < 4; a++) O(-68 - a * 16, 23 * Math.sin(t * 0.27 + a), 10, 7, col);
    } else if (key === "wave" || key === "wind") {
      for (let a = 0; a < 4; a++) {
        c.beginPath();
        c.arc(-95 + a * 31, 0, 68, -1.28, 1.28);
        c.strokeStyle = a === 3 ? white : col;
        c.lineWidth = 9;
        c.stroke();
      }
    } else if (key === "laser") {
      line(col, 23, -185, 0, 55, 0);
      line("white", 7, -185, 0, 55, 0);
    } else if (key === "tri") {
      line(ink, 23, -39, -47, -39, 46, 51, 46, -39, -47);
      line(col, 15, -39, -47, -39, 46, 51, 46, -39, -47);
    } else if (key === "pixel") {
      for (let i = 0; i < 22; i++) {
        c.fillStyle = i % 3 ? col : white;
        c.fillRect(50 * Math.sin(t * 0.09 + i * 7), 48 * Math.cos(i * 2), 14, 14);
      }
    } else if (key === "card" || key === "gift" || key === "paper") {
      c.fillStyle = white;
      c.fillRect(-33, -45, 66, 90);
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.strokeRect(-33, -45, 66, 90);
      if (key === "gift") {
        line(col, 16, 0, -45, 0, 45);
        line(col, 16, -33, 0, 33, 0);
      } else {
        c.fillStyle = "#ba222e";
        c.font = "bold 50px serif";
        c.fillText(key === "card" ? "♦" : "≡", -15, 16);
      }
    } else if (key === "bao") {
      O(0, 0, 48, j % 2 ? 25 : 42, white, "#b76d32", 4);
      for (let a = -2; a <= 2; a++) line("#db9a57", 4, a * 16, -17, a * 8, -25 - (j % 2 ? 0 : 15));
      if (!(j % 2)) O(0, -35, 13, 7, "#c67b42");
    } else if (key === "mist" || key === "steam" || key === "cotton") {
      for (let i = 0; i < 9; i++)
        O(
          Math.sin(i * 7 + t * 0.05) * 38,
          Math.cos(i * 7 + t * 0.05) * 33,
          34,
          31,
          i % 2 ? white : col + "ca"
        );
      O(0, 0, 44, 44, white);
    } else if (key === "cheese") {
      c.fillStyle = "#cb692f";
      c.fillRect(-50, -34, 105, 70);
      c.fillStyle = "#ffdc73";
      c.fillRect(-45, -18, 95, 52);
      for (let x of [-21, 6, 30]) O(x, 7 + (x % 14), 7, 6, "#d68a37");
    } else if (key === "rugby" || key === "fish") {
      O(0, 0, 67, 33, key === "rugby" ? "#963c21" : col, ink, 5);
      line(white, 4, -22, 0, 22, 0);
      if (key === "fish") {
        O(44, -6, 6, 6, ink);
        line(col, 12, -49, 0, -82, -20, -82, 20, -49, 0);
      } else for (let i = -2; i <= 2; i++) line(white, 3, 8 * i, -7, 8 * i, 7);
    } else if (["ring", "wheel", "tire", "disc", "coin", "ball"].includes(key)) {
      O(
        0,
        0,
        48,
        key === "coin" ? 38 : 48,
        key === "coin" ? col : key === "disc" ? ink : null,
        key === "ring" ? "#ff5847" : ink,
        16
      );
      O(0, 0, 41, 41, null, white, 4);
      for (let i = 0; i < 8; i++) {
        c.rotate(PI / 4);
        line(white, 3, 0, 0, 0, 39);
      }
      O(0, 0, 13, 13, col, ink);
    } else if (key === "cap") {
      O(0, 0, 52, 35, "#8b6647", ink, 4);
      line(ink, 16, -45, 17, 70, 17);
    } else {
      O(0, 0, 50, 42, col, white, 4);
      O(20, -16, 12, 9, "#fff9");
    }
    c.restore();
  }
  N.sparo = paintShot;
  function data(i, row) {
    let [nome, prima, seconda, supernome, key, style, hex, v, h] = row.split("|"),
      id = "nfc" + (i + 1),
      col = "#" + hex;
    function attack(kind, k) {
      let m = { kind, attive: [[10, 17]], fine: 39, r: 390, danno: 122, stop: 19, spinta: 48 };
      if ("pswg".includes(kind))
        Object.assign(m, {
          lancio: kind === "p" ? 24 : kind === "s" ? 15 : kind === "g" ? 19 : 28,
          attive:
            kind === "p"
              ? [
                  [11, 12],
                  [19, 20],
                  [27, 28]
                ]
              : [[15, 16]],
          fine: kind === "p" ? 55 : 46,
          danno: kind === "p" ? 42 : 108,
          spinta: 22,
          stop: kind === "p" ? 11 : 20
        });
      if (kind === "f")
        Object.assign(m, {
          attive: [
            [7, 11],
            [13, 17],
            [20, 24]
          ],
          fine: 40,
          r: 353,
          danno: 46,
          spinta: 15,
          stop: 12
        });
      if (kind === "t") Object.assign(m, { r: 502, stop: 31, spinta: -86, danno: 89, fine: 49 });
      if (kind === "l") Object.assign(m, { r: 530, attive: [[14, 21]], fine: 49, danno: 128 });
      if (kind === "h")
        Object.assign(m, { r: 376, attive: [[17, 26]], fine: 53, spinta: 117, danno: 181, stop: 30 });
      if (kind === "d" || kind === "a")
        Object.assign(m, { r: 292, attive: [[10, 31]], fine: 53, spinta: 120, danno: 144, stop: 28 });
      if (k === 4) {
        m.fine = 67;
        m.danno = kind === "p" ? 83 : kind === "f" ? 104 : 322;
        m.stop = kind === "p" ? 12 : kind === "f" ? 15 : 36;
        m.spinta = "pf".includes(kind) ? 19 : 151;
        m.attive =
          kind === "p"
            ? [
                [12, 13],
                [21, 22],
                [30, 31],
                [39, 40]
              ]
            : kind === "f"
              ? [
                  [8, 14],
                  [18, 24],
                  [29, 36]
                ]
              : kind === "d"
                ? [[9, 44]]
                : [[19, 31]];
        if (!m.lancio) m.r = kind === "d" ? 386 : 645;
      }
      return m;
    }
    let sup = [2, 6, 11, 17, 44].includes(i)
      ? "d"
      : [5, 12, 13, 30, 35, 37, 40, 43, 46].includes(i)
        ? "p"
        : [7, 18, 19, 21, 42].includes(i)
          ? "f"
          : [15, 25, 31, 34, 47].includes(i)
            ? "g"
            : "w";
    let ms = (N.tempi[id] = [
      { attive: [[5, 11]], fine: 31 - v, r: 318, danno: 106 - 3 * v, spinta: 13, stop: 18 },
      { attive: [[9, 17]], fine: 43 - v, r: 390, danno: 146 - 4 * v, spinta: 37, stop: 22 },
      attack(style[0], 2),
      attack(style[1], 3),
      attack(sup, 4)
    ]);
    // Profili ordinati come il roster. Velocità proiettile o portata, durata di recupero, quota o spinta, firma della super.
    const profiles = [
      [425, 42, 106, "ariete"],
      [29, 51, 175, "ventaglio"],
      [488, 47, 51, "ariete"],
      [16, 45, 224, "arco"],
      [371, 38, 12, "ariete"],
      [553, 52, 38, "scia"],
      [22, 43, 244, "onda"],
      [17, 48, 215, "ventaglio"],
      [28, 49, 146, "arco"],
      [393, 53, 158, "ariete"],
      [27, 53, 172, "ventaglio"],
      [19, 47, 252, "rimbalzo"],
      [567, 54, 68, "scia"],
      [410, 55, 124, "sisma"],
      [23, 50, 181, "ventaglio"],
      [21, 49, 93, "ariete"],
      [350, 49, 121, "ritmo"],
      [30, 49, 245, "raffica"],
      [491, 46, 36, "ritmo"],
      [399, 43, 17, "rapida"],
      [15, 42, 186, "arco"],
      [29, 52, 203, "ventaglio"],
      [31, 44, 176, "onda"],
      [26, 51, 203, "rimbalzo"],
      [28, 46, 124, "ariete"],
      [32, 45, 255, "scia"],
      [21, 55, 193, "onda"],
      [27, 52, 174, "ventaglio"],
      [570, 55, 48, "raffica"],
      [16, 48, 203, "rimbalzo"],
      [18, 55, 178, "onda"],
      [17, 48, 248, "arco"],
      [28, 51, 212, "sisma"],
      [20, 57, 226, "raffica"],
      [27, 46, 254, "scia"],
      [32, 53, 212, "ventaglio"],
      [18, 42, 247, "onda"],
      [44, 51, 241, "scia"],
      [32, 43, 185, "raffica"],
      [17, 45, 210, "arco"],
      [530, 49, 42, "ritmo"],
      [590, 52, 29, "ventaglio"],
      [33, 49, 225, "ariete"],
      [29, 44, 242, "onda"],
      [25, 49, 224, "raffica"],
      [17, 43, 88, "sisma"]
    ];
    let [power, recovery, height, signature] = profiles[i - 2],
      spec = ms[2],
      ult = ms[4];
    spec.fine = recovery;
    if (spec.lancio) {
      spec.lancio = power;
      spec.quota = height;
    } else {
      spec.r = power;
      spec.spinta = height;
    }
    if (i === 2) {
      spec.kind = "w";
      spec.lancio = 25;
      spec.quota = 246;
      spec.attive = [[12, 13]];
      spec.danno = 98;
    }
    if (i === 35 || i === 43 || i === 38) ms[3].stop = 38;
    if (i === 44) ms[3].spinta = 181;
    if (i === 39) spec.stop = 11;
    if (i === 34) {
      spec.spinta = 143;
      spec.danno = 148;
    }
    if (i === 7) {
      ms[1].r = 437;
      ms[1].danno = 119;
    }
    if (i === 40 || i === 41 || i === 47) ms[3].spinta = 132;
    if (ult.lancio) {
      ult.lancio = Math.min(43, 16 + Math.floor((power * 53) / 100));
      ult.quota = height;
      if (signature === "ventaglio" || signature === "raffica") {
        ult.kind = "p";
        ult.lancio = 21 + (+v - 7);
        ult.attive = [
          [11, 12],
          [18, 19],
          [25, 26],
          [32, 33]
        ];
        ult.danno = 84;
        ult.spinta = 21;
        ult.stop = 10;
      }
      if (signature === "arco") {
        ult.kind = "s";
        ult.lancio = 23;
        ult.danno = 315;
        ult.spinta = 162;
      }
      if (signature === "rimbalzo") {
        ult.kind = "g";
        ult.lancio = 31;
        ult.attive = [
          [11, 12],
          [27, 28]
        ];
        ult.spinta = 55;
        ult.danno = 164;
      }
      if (signature === "onda") {
        ult.kind = "w";
        ult.quota = 166;
        ult.spinta = 194;
      }
      if (signature === "sisma") {
        ult.kind = "g";
        ult.lancio = 23;
        ult.spinta = 155;
      }
      if (signature === "scia") {
        ult.lancio = i === 39 ? 52 : 39;
      }
    }
    if (ult.kind === "d") {
      ult.spinta = 100 + Number(h);
      ult.r = 320 + +v * 4;
    }
    if (ult.kind === "f") {
      ult.r = 468;
      ult.spinta = 24;
    }

    let d = (N.dati[id] = {
      id,
      nome,
      num: i,
      col,
      key,
      h: +h,
      v: +v,
      segreto: i >= 30,
      sottotitolo: supernome,
      frasi: [extra[i] || supernome + "!", extra[i] || prima + "!"],
      mosse: ["Diretto", "Calcio", prima, seconda, supernome].map((nome, k) => ({
        nome,
        tipo: ms[k].lancio ? "proiettile" : "contatto"
      }))
    });
    let set = (N.immagini[id] = { posa: new Image(), parti: [], extra: {} });
    ready.push(
      new Promise((ok, no) => {
        let im = set.posa;
        im.onload = () => {
          let face = (set.parti[1] = canvas(162, 147));
          face
            .getContext("2d")
            .drawImage(
              im,
              im.width * 0.15,
              im.height * 0.012,
              im.width * 0.75,
              im.height * 0.38,
              0,
              0,
              162,
              147
            );
          ok();
        };
        im.onerror = () => no(Error("Immagine " + i));
        im.src = "personaggi/" + id + "/parti/posa.png";
      })
    );
  }
  table.forEach((r, j) => data(j + 2, r));
  N.pronto = Promise.all(ready);
  function net(c, h, w = 1) {
    c.save();
    c.translate(0, -h / 2);
    c.scale(w, 1);
    const rx = 146,
      ry = h * 0.515;
    oval(c, 0, 0, rx, ry, null, "#543019", 8);
    oval(c, 0, 0, rx, ry, null, "#f9c76b", 4);
    for (let k = 0; k < 24; k++) {
      let a = (k * PI) / 12;
      oval(c, rx * Math.cos(a), ry * Math.sin(a), 5, 5, "#ffe195", "#5f3721", 2);
    }

    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, 7);
    c.clip();
    c.fillStyle = "#37202533";
    c.fillRect(-rx, -ry, 2 * rx, 2 * ry);
    for (let sign of [1, -1])
      for (let j = -11; j <= 11; j++) {
        c.beginPath();
        c.moveTo(-rx, j * 52 - sign * 145);
        c.quadraticCurveTo(0, j * 52 + 65, rx, j * 52 + sign * 145);
        for (let k of [6, 3]) {
          c.lineWidth = k;
          c.strokeStyle = k === 6 ? "#382118" : "#ffdf90";
          c.stroke();
        }
      }
    for (let y of [-0.72, -0.25, 0.35, 0.8]) {
      let x = rx * Math.sqrt(1 - y * y);
      c.beginPath();
      c.moveTo(-x, y * ry);
      c.quadraticCurveTo(0, y * ry + 49, x, y * ry);
      c.strokeStyle = "#f2b663";
      c.lineWidth = 9;
      c.stroke();
    }
    c.restore();
  }
  N.mesh = (c, g) => {
    c.save();
    c.scale(1 / 0.411, 1 / 0.411);
    net(c, 550, 1.32 + 0.03 * Math.cos(g.rete * 0.6) + Math.max(0, g.rete - 47) * 0.012);
    c.restore();
  };
  const clamp = (x) => Math.max(0, Math.min(x, 1));
  function part(c, im, x, y, w, h, ax, ay, rot, dx, dy) {
    c.save();
    c.translate(ax + dx, ay + dy);
    c.rotate(rot);
    ritaglio(
      c, im,
      (x * im.width) / 144,
      (y * im.height) / 256,
      (w * im.width) / 144,
      (h * im.height) / 256,
      x - ax,
      y - ay,
      w,
      h
    );
    c.restore();
  }
  const maniche = (
    "L392e2b Cfff1d2 Cac2921 C597144 N000000 L204896 Cfff3de Lcd9250 " +
    "C273a75 Ce88524 Cffe3b4 C495583 Cb62c20 Cffefca N000000 C263959 " +
    "N000000 Cc08436 Lf3d9b3 Cffe6ca Cffedbc L673080 Cbb2420 Lce3772 " +
    "Cf8c132 Cffedd5 L292335 L252533 L696974 N000000 L56c7c1 Lb42c22 " +
    "L77662b C233263 L484146 L242124 L137981 Cfff5e0 Ldd5986 C385593 " +
    "C283876 L28222b C165737 C221e22 Cae1523 C282533"
  ).split(" ");
  function closeUp(c, d, mode, t, pulse, def, hop, bend, mano, suo) {
    let i = d.num,
      reach = mode === "l" || mode === "t",
      scale = d.h / 100,
      x = def ? 119 : hop ? 97 : 112 + (pulse * (reach ? 110 : 59)) / scale,
      y = def ? 69 : hop ? 92 + hop * 59 : 119 + bend - pulse * 21;
    c.save();
    const m0 = mano || [55, 127];
    if (suo) {
      // l'arma e' quella che ha in mano: qui resta solo il segno del colpo
      x = mano[0] + 34;
      y = mano[1];
    } else if (reach && pulse > 0.12) {
      let whip = [38, 42, 43, 37, 4].includes(i);
      if (whip) {
        if (N.frusta && i !== 43) {
          const px = mano ? mano[0] : 86, py = mano ? mano[1] : 113 + bend;
          N.frusta(c, "nfc" + (i + 1), [px, py, mano ? px + 14 : 112, mano ? py + 22 : 143, 165, 95 + 67 * Math.sin(t * 0.28), x, y], t);
        } else for (let w of [13, 8, 4]) {
          c.beginPath();
          if (mano) c.moveTo(mano[0], mano[1]); else c.moveTo(86, 113 + bend);
          c.bezierCurveTo(mano ? mano[0] + 14 : 112, mano ? mano[1] + 22 : 143, 165, 95 + 67 * Math.sin(t * 0.28), x, y);
          c.lineWidth = w;
          c.strokeStyle =
            w === 13 ? ink : w === 8 ? (i === 43 ? "#35263a" : d.col) : i === 43 ? "#957e87" : white;
          if (w === 4) c.setLineDash([2, 7]);
          c.stroke();
          c.setLineDash([]);
        }
      } else if (i === 45) {
        c.save();
        c.translate(x - 54, y + 7);
        c.rotate(-0.65 + 0.55 * pulse);
        stroke(c, ink, 11, -107, 0, 45, 0);
        stroke(c, "#eca75b", 7, -107, 0, 45, 0);
        oval(c, 45, 0, 32, 25, "#171522", "#ffd88a", 2);
        oval(c, 20, -13, 19, 11, "#171522");
        oval(c, 33, 0, 18, 14, white);
        c.restore();
      } else {
        if (mano) { m0[0] = mano[0] - 22; m0[1] = mano[1] + 5; }
        if (N.arma && ![14, 39, 46].includes(i)) {
          N.arma(c, "nfc" + (i + 1), m0[0] + 58, m0[1] - 22, Math.atan2(99 - m0[1], x - m0[0]) + 0.17, t);
          c.restore();
          return;
        }
        stroke(c, ink, 12, m0[0], m0[1], x, 99);
        stroke(c, i === 46 ? "#cb1e38" : "#d69854", 8, m0[0], m0[1], x, 99);
        stroke(c, "#ffe2aa", 2, m0[0], m0[1] - 2, x, 97);
        if (i === 14 || i === 39)
          for (let j = -1; j <= 1; j++)
            stroke(c, "#dbe7ed", 4, x - 12, 99, x + 10, 99 + 11 * j, x + 34, 99 + 11 * j);
        if (i === 46) {
          c.fillStyle = "#d01c37";
          c.beginPath();
          c.moveTo(x, 99);
          c.arc(x, 99, 54, -2.3, 0.35);
          c.fill();
          for (let k = -2.3; k < 0.4; k += 0.28)
            stroke(c, "#ffd370", 1, x, 99, x + 52 * Math.cos(k), 99 + 52 * Math.sin(k));
        }
      }
    } else {
      let elbowX = 109 + 24 * pulse,
        elbowY = 128 + bend - 23 * pulse + hop * 10;
      // Colore della stoffa e lunghezza della manica in ordine di roster.
      const tessuto = maniche[i - 2];
      const lungo = tessuto[0] === "L";
      const tinta = "#" + tessuto.slice(1);
      const segment = (ax, ay, bx, by, avambraccio) => {
        c.save();
        c.translate(ax, ay);
        c.rotate(Math.atan2(by - ay, bx - ax));
        const l = Math.hypot(bx - ax, by - ay),
          r = avambraccio ? 12 : 14;
        if (!lungo) {
          c.save();
          c.rotate(-PI / 2);
          const fur = N.immagini["02-bepi"].parti[4];
          ritaglio(c, fur, 0, 0, fur.width, fur.height * 0.74, -r, -12, r * 2, l + 20);
          c.restore();
        }
        if (lungo || (!avambraccio && tessuto[0] === "C")) {
          const w = lungo ? l : l * 0.87;
          const grad = c.createLinearGradient(0, -r, 0, r);
          grad.addColorStop(0, "#1b1420");
          grad.addColorStop(0.12, tinta);
          grad.addColorStop(0.64, tinta);
          grad.addColorStop(1, "#211821");
          c.beginPath();
          c.moveTo(0, -r);
          c.lineTo(w, -r * 0.91);
          c.lineTo(w, r * 0.91);
          c.lineTo(0, r);
          c.arc(0, 0, r, PI / 2, PI * 1.5);
          c.closePath();
          c.fillStyle = grad;
          c.fill();
          c.strokeStyle = "#251826";
          c.lineWidth = 1.3;
          c.stroke();
          c.save();
          c.clip();
          if (i === 36) {
            const stoffa = N.immagini.nfc37.posa;
            c.drawImage(
              stoffa,
              stoffa.width * 0.237,
              stoffa.height * 0.37,
              stoffa.width * 0.12,
              stoffa.height * 0.095,
              -r,
              -r,
              w + r,
              r * 2
            );
          }
          stroke(c, "#ffe9bd77", 1.8, -7, -r + 4, w - 2, -r + 3);
          for (let k = 0; k < 3; k++) stroke(c, "#100d1855", 1.7, w * 0.3 + k * 4, 9, w * 0.15 + k * 4, 1);
          if (i === 44 || i === 26) stroke(c, "#faf4e5", 5, w * 0.55, -r, w * 0.55, r);
          stroke(c, "#190e19", 2, w - 3, -r, w - 3, r);
          if (avambraccio && [9, 28, 29, 36, 40].includes(i)) {
            c.fillStyle = "#ffeed7";
            c.fillRect(w - 7, -r, 7, 2 * r);
            for (let j = 0; j < 3; j++) oval(c, w - 12 - j * 5, 7, 1.9, 1.9, "#ebbc6a", "#35201a", 0.9);
          }
          c.restore();
        }
        c.restore();
      };
      c.globalAlpha *= def || hop ? 1 : Math.min(1, pulse * 3);
      if (tessuto[0] !== "N" || def) segment(96, 103 + bend, elbowX, elbowY, false);
      else {
        elbowX = 112;
        elbowY = 100 + bend;
      }
      segment(elbowX, elbowY, x - 10, y, true);
      c.drawImage(N.immagini["01-nane"].parti[8], x - 21, y - 18, 43, 34);
    }
    if (pulse > 0.35 && !N.regia) {
      c.beginPath();
      c.arc(x - 11, y, 29, -1.2, 1.1);
      c.strokeStyle = d.col;
      c.lineWidth = 4;
      c.stroke();
    }
    c.restore();
  }

  // Coordinate in pixel delle pose sorgente. Ogni ritaglio resta rigido.
  // Il punto di presa è l'asse della rotazione della mano.
  const accessori = {
    nfc45: [204,137, "M194 103 L206 102 210 77 256 77 256 172 209 172 197 160 204 143 191 123Z"],
    nfc47: [200,144, "M160 112 L181 73 202 63 256 63 256 152 189 163 181 148 161 142Z"],
    nfc40: [191,128, "M186 92 L195 33 256 33 256 320 209 320 204 158 183 209 170 200 191 144 179 143 182 121 190 109Z"],
    nfc16: [181,175, "M164 121 L224 121 224 196 195 214 183 289 204 292 196 357 169 384 122 384 121 291 153 285 175 205 160 169Z"],
    nfc21: [183,201, "M159 164 L224 164 224 384 184 384 188 221 158 215Z"],
    nfc28: [164,188, "M136 148 L224 73 224 212 150 219 141 189 158 172Z"],
    nfc38: [222,140, "M212 140 L256 115 256 224 216 224 218 162Z"],
    nfc39: [177,151, "M177 148 L191 118 186 20 256 20 256 210 185 202 165 163Z"],
    nfc41: [175,129, "M167 111 L181 87 189 82 204 16 256 16 256 188 178 188 178 145 156 144Z"]
  };
  // Personaggi a mani libere: l'avambraccio disegnato nella posa, dal gomito al pugno, si stacca e colpisce lui.
  // [gomito, centro del pugno, contorno] in pixel della posa. Il resto del braccio sta dietro il busto.
  const avambracci = {
    nfc3: [[170,206],[192,163], "M170 138 L224 138 224 228 163 228 158 200 170 186Z M162 228 H168 V233 H162 Z"],
    nfc5: [[175,186],[197,148], "M177 126 L224 126 224 202 168 202 164 180 180 165Z"],
    nfc7: [[172,194],[200,133], "M176 108 L224 108 224 212 166 212 150 200 143 172 148 152 178 160Z M174 125 H178 V136 H174 Z"],
    nfc8: [[120,190],[149,132], "M130 112 L172 112 172 180 125 207 108 202 112 180 129 163Z"],
    nfc10: [[174,200],[197,152], "M174 130 L224 130 224 217 168 217 164 195 176 172Z"],
    nfc12: [[196,164],[203,124], "M180 104 L224 104 224 178 210 178 208 171 200 163 191 153 183 142 180 134Z"],
    nfc17: [[172,210],[191,168], "M172 146 L215 146 215 230 165 230 160 205 172 188Z M170 157 H173 V168 H170 Z"],
    nfc19: [[166,190],[197,127], "M177 92 L224 92 224 180 178 208 156 208 151 187 170 172 182 158Z"],
    nfc22: [[182,188],[200,148], "M180 124 L224 124 224 202 178 202 172 186 180 168Z"],
    nfc35: [[190,206],[202,155], "M180 130 L224 130 224 220 182 220 178 185Z M212 220 H220 V243 H212 Z"],
    nfc36: [[196,168],[219,120], "M198 98 L256 98 256 187 188 187 182 160 196 140Z"],
    nfc43: [[190,154],[221,109], "M198 86 L256 86 256 172 180 172 176 148 196 130Z"],
    nfc44: [[182,158],[210,106], "M190 84 L240 84 240 174 176 174 168 150 188 126Z"],
    nfc41: [[0,0],[0,0], "M108 148 L154 130 160 106 176 101 187 92 192 60 200 20 256 20 256 190 184 190 186 158 160 172 118 176 108 166Z M176 88 H188 V101 H176 Z", { sopra: 1, tira: [116, 158], avanti: 30 }],
    nfc40: [[0,0],[0,0], "M150 128 L184 106 188 98 188 60 195 20 256 20 256 320 232 320 224 289 206 289 206 268 202 212 184 205 172 209 168 196 184 150 164 164 148 160Z", { sopra: 1, tira: [152, 178], avanti: 28 }],
    nfc45: [[0,0],[0,0], "M184 128 L200 118 194 108 212 82 256 82 256 132 236 152 216 158 204 174 180 180 172 170 180 150Z M197 115 H200 V118 H197 Z M198 117 H201 V120 H198 Z M171 170 H174 V173 H171 Z", { sopra: 1, tira: [184, 206], sopraY: 127, avanti: 24 }],
    nfc47: [[0,0],[0,0], "M140 144 L168 152 182 141 159 141 161 130 166 116 172 96 186 60 256 60 256 122 226 144 196 164 164 184 140 166Z M171 93 H174 V96 H171 Z M161 94 H173 V127 H161 Z", { sopra: 1, tira: [146, 188], sopraY: 140, avanti: 28 }],
    nfc37: [[0,0],[0,0], "M196 118 L240 40 256 40 256 126 234 140 238 160 220 174 202 186 184 194 182 172 192 166 193 152 202 142Z M205 98 H208 V101 H205 Z M192 99 H207 V120 H192 Z", { sopra: 1, tira: [195, 205], sopraY: 130, avanti: 22 }],
    nfc28: [[140,206],[178,160], "M134 150 L210 86 224 86 224 150 200 172 188 188 160 206 142 216 126 206 126 190 150 180 160 164Z M137 152 H144 V157 H137 Z M143 155 H146 V158 H143 Z M151 210 H154 V213 H151 Z", { angolo: 0.6 }],
    nfc16: [[0,0],[0,0], "M150 136 L166 138 184 130 224 124 224 196 195 214 183 284 198 287 193 318 184 340 169 362 155 377 138 375 126 350 127 310 136 282 159 284 172 208 150 212Z", { sopra: 1, tira: [150, 170], avanti: 20, arnese: ["M168 162 L167 148 171 138 180 131 190 129 202 131 210 138 214 148 213 158 207 172 197 185 192 194 191 204 189 215 184 245 181 268 176 288 180 292 195 291 198 298 191 330 184 343 172 362 160 374 148 377 138 373 128 361 124 345 127 312 137 289 155 289 161 287 163 268 170 232 175 205 176 190 176 183 171 172Z", "M148 128 L172 134 180 160 179 200 172 210 148 214Z"], buco: ["M160 205 L178 205 182 216 191 218 187 290 150 290Z", 36, 0], dietro: ["M130 282 L200 282 198 340 176 374 136 374 130 340Z", 122, 0] }],
    nfc21: [[0,0],[0,0], "M148 178 L172 164 224 164 224 384 184 384 186 221 166 218 148 214Z", { sopra: 1, tira: [150, 168], avanti: 24, arnese: ["M163 184 L170 176 182 172 196 174 204 182 206 192 205 202 207 208 206 218 202 226 200 280 199 384 184 384 187 280 189 226 192 210 176 208 168 202 164 194Z", "M148 170 L166 170 176 186 178 208 170 222 148 232Z"], perno: [184, 192], lungo: 126, peso: [0.8, 1.2] }],
    // chi tiene qualcosa colpisce con quello che ha in mano (o col pugno libero)
    nfc4: [[146,204],[187,139], "M166 98 L206 98 206 170 160 212 138 212 126 190 134 172 160 160Z"],
    nfc6: [[180,212],[200,160], "M160 120 L224 120 224 222 172 222 166 190 160 186Z"],
    nfc9: [[178,196],[198,136], "M168 78 L224 78 224 205 172 205 168 170 174 150Z"],
    nfc11: [[162,208],[182,188], "M160 150 L185 135 212 130 212 210 178 222 160 258 124 262 130 235 142 215 140 180Z M163 146 H166 V149 H163 Z M160 148 H163 V151 H160 Z M157 151 H160 V154 H157 Z M156 152 H159 V155 H156 Z", { sopra: 1, angolo: 0.75, buco: ["M126 258 L158 256 176 220 160 200 142 205Z", "#33476f"] }],
    nfc13: [[134,218],[172,180], "M122 128 L150 122 216 122 216 186 172 200 150 224 128 228 120 205 140 190 130 160Z M169 202 H172 V205 H169 Z M128 226 H140 V230 H128 Z", { angolo: 0.75 }],
    nfc14: [[168,204],[199,140], "M178 98 L224 98 224 175 190 205 160 210 160 188 172 172Z"],
    nfc15: [[166,206],[186,178], "M181 82 L224 82 224 250 160 250 166 222 156 214 156 190 164 165 180 150Z M176 120 H181 V137 H176 Z", { angolo: 1.5 }],
    nfc18: [[0,0],[0,0], "M150 172 L172 156 224 166 224 341 190 341 179 334 175 300 171 276 160 246 148 224 138 205 134 190Z", { sopra: 1, tira: [140, 153], avanti: 12, sotto: 188, buco: ["M150 250 L186 250 190 336 172 336 160 276Z", 44, 0], dietro: ["M134 190 L156 176 172 210 188 290 190 336 172 336 160 276 148 240Z", 44, -42] }],
    nfc20: [[168,206],[186,165], "M150 124 L172 116 224 106 224 235 178 235 160 214 158 180 168 160Z M154 134 H162 V148 H154 Z M160 146 H163 V149 H160 Z M165 156 H169 V163 H165 Z", { angolo: 0.35 }],
    nfc23: [[172,182],[201,152], "M180 130 L224 130 224 180 172 184 160 178 176 165Z"],
    nfc24: [[172,206],[195,155], "M176 130 L224 130 224 215 190 225 160 218 156 195 166 175 178 172Z M175 145 H178 V152 H175 Z"],
    nfc25: [[170,204],[191,155], "M170 130 L224 130 224 216 162 216 160 196 172 180Z"],
    nfc26: [[0,0],[0,0], "M42 194 L58 186 100 178 140 194 152 172 166 140 196 128 224 150 224 250 65 270 42 214Z", { sopra: 1, tira: [46, 74], avanti: 20, buco: ["M42 190 L60 182 100 178 138 190 138 262 65 270Z", 0, 44], dietro: ["M136 184 L154 168 164 134 192 124 204 150 204 200 196 256 136 262Z", 128, 14] }],
    nfc27: [[152,202],[190,158], "M168 130 L224 130 224 190 170 215 140 212 142 185 160 172Z M144 212 H156 V216 H144 Z"],
    nfc29: [[180,210],[190,162], "M168 106 L224 106 224 225 170 225 166 200 176 178Z M171 148 H174 V157 H171 Z M172 155 H175 V159 H172 Z"],
    nfc30: [[175,204],[192,145], "M166 55 L224 55 224 215 166 215 162 190 172 165Z M165 127 H172 V155 H165 Z"],
    nfc31: [[198,200],[194,131], "M172 106 L224 106 224 214 186 214 182 170 176 150Z"],
    nfc32: [[172,176],[182,122], "M160 96 L206 96 206 186 166 186 158 165 172 142Z"],
    nfc33: [[168,196],[170,146], "M160 10 L224 10 224 120 205 200 164 200 140 262 118 262 128 230 146 165 150 125 160 90Z", { sopra: 1, avanti: 24, angolo: 1.15, buco: ["M120 260 L140 260 162 200 174 196 172 164 154 162 130 230Z", "#2c9c8a"] }],
    nfc34: [[187,196],[199,136], "M178 110 L224 110 224 200 180 200 174 178 184 158Z"],
    nfc38: [[0,0],[0,0], "M84 148 L122 150 126 148 196 84 256 84 256 215 196 215 205 165 170 190 124 186 100 180 84 172Z", { sopra: 1, tira: [86, 124], avanti: 30, buco: ["M120 150 L164 116 174 150 170 190 124 186Z", 44, 0] }],
    nfc39: [[166,160],[205,165], "M190 20 L256 20 256 202 200 202 184 190 172 184 160 174 160 150 176 132 190 112Z", { angolo: 0.3 }],
    nfc42: [[0,0],[0,0], "M100 142 L116 136 168 130 168 106 186 98 186 30 256 30 256 172 200 178 150 188 100 176Z M164 116 H169 V132 H164 Z", { sopra: 1, tira: [120, 162], avanti: 30 }],
    nfc46: [[109,170],[200,110], "M88 160 L104 156 122 132 136 122 142 130 144 140 184 94 200 76 204 50 236 40 256 40 256 84 232 96 212 118 206 140 196 150 176 168 150 178 168 178 166 188 142 208 132 238 104 248 84 242 64 212 62 186Z M190 154 H193 V157 H190 Z M189 155 H192 V158 H189 Z M188 156 H191 V159 H188 Z M187 157 H190 V160 H187 Z M186 158 H189 V161 H186 Z M154 159 H188 V179 H154 Z M162 190 H165 V193 H162 Z M161 191 H164 V194 H161 Z M160 192 H163 V195 H160 Z M159 193 H162 V196 H159 Z M158 194 H161 V197 H158 Z M155 195 H160 V199 H155 Z M154 197 H157 V200 H154 Z M115 243 H118 V246 H115 Z M104 244 H117 V250 H104 Z", { sopra: 1, angolo: 0.5, avanti: 20, mano: ["M44 138 L80 136 130 156 130 194 104 194 66 180 44 172Z", 62, 98], buco: ["M62 188 L88 158 122 128 148 118 160 150 170 186 142 208 124 240 104 248 84 242 62 212Z", "#1c1a1d"] }],
    nfc48: [[0,0],[0,0], "M72 156 L122 168 130 132 157 97 176 93 256 88 256 205 240 222 212 222 205 190 160 208 136 206 116 197 84 178 72 171Z M158 93 H172 V98 H158 Z M165 190 H206 V208 H165 Z M163 206 H166 V209 H163 Z", { sopra: 1, tira: [74, 122], avanti: 26, buco: ["M118 126 L150 97 160 112 163 140 160 152 118 152Z", 46, -6], dietro: ["M116 130 L150 97 C166 106 174 134 171 164 L164 200 150 208 116 206Z", "#211d20"] }],
  };
  // WebKit copia un canvas ogni volta che lo si usa come sorgente: i ritagli, che non cambiano piu', diventano immagini.
  const fissi = new WeakMap();
  function fissa(im, tipo) {
    if (!im.getContext || N.senzaFissi) return im;
    let q = fissi.get(im);
    if (q === undefined) {
      fissi.set(im, (q = null));
      try {
        const v = new Image();
        v.onload = () => fissi.set(im, v);
        v.src = tipo ? im.toDataURL(tipo, 0.94) : im.toDataURL();
      } catch (e) {
        // ritaglio non leggibile: si continua con il canvas
      }
    }
    return q || im;
  }
  N.fissa = fissa;
  // Disegna una porzione di immagine. WebKit prepara da capo ogni porzione a ogni disegno: qui le porzioni si tagliano una
  // volta, a pixel interi, e poi si disegnano sempre intere.
  const tagli0 = new WeakMap();
  function ritaglio(c, im, sx, sy, sw, sh, dx, dy, dw, dh) {
    if (dh === undefined || N.senzaFette) return dh === undefined ? c.drawImage(fissa(im), sx, sy, sw, sh) : c.drawImage(fissa(im), sx, sy, sw, sh, dx, dy, dw, dh);
    const x0 = Math.max(0, Math.floor(sx + 0.001)),
      y0 = Math.max(0, Math.floor(sy + 0.001)),
      x1 = Math.min(im.width, Math.ceil(sx + sw - 0.001)),
      y1 = Math.min(im.height, Math.ceil(sy + sh - 0.001));
    if (x1 <= x0 || y1 <= y0) return;
    let q = tagli0.get(im);
    if (!q) tagli0.set(im, (q = { n: 0 }));
    const k = x0 + "," + y0 + "," + x1 + "," + y1;
    let f = q[k];
    if (!f) {
      if (q.n > 700) return c.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh);
      f = q[k] = canvas(x1 - x0, y1 - y0);
      f.getContext("2d").drawImage(im, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
      q.n++;
    }
    const ux = dw / sw, uy = dh / sh;
    c.drawImage(N.fetteImmagini ? fissa(f) : f, dx + (x0 - sx) * ux, dy + (y0 - sy) * uy, (x1 - x0) * ux, (y1 - y0) * uy);
  }
  // Da dove si copia la manica (o il pelo) per la parte alta del braccio: x, y, larghezza, altezza nella posa.
  const maniche2 = {
    nfc3: [40,110,26,34], nfc4: [24,128,26,44], nfc5: [36,112,30,34], nfc6: [28,116,36,44], nfc7: [34,104,30,36], nfc8: [58,112,20,40],
    nfc9: [30,98,34,60], nfc10: [40,112,26,40], nfc12: [32,84,32,36], nfc13: [28,118,30,60], nfc14: [30,110,32,38], nfc15: [32,110,30,44],
    nfc17: [42,114,36,44], nfc19: [40,120,28,44], nfc20: [30,134,28,50], nfc22: [36,132,32,44], nfc23: [30,128,38,38], nfc24: [32,140,34,36],
    nfc25: [30,118,26,54], nfc27: [30,122,26,40], nfc28: [22,132,28,44], nfc29: [30,146,36,70], nfc30: [32,116,38,66], nfc31: [38,72,40,60],
    nfc32: [30,108,38,48], nfc34: [30,110,28,60], nfc35: [42,122,32,44], nfc36: [60,108,30,60], nfc39: [84,116,24,40], nfc43: [60,74,32,38],
    nfc44: [108,128,40,30]
  };
  // Misurati sulle pose: quanto manca al suolo (unita' su 256) e dove si separano davvero le gambe, a meta' polpaccio e ai piedi.
  const suolo = { nfc21: 2, nfc22: 2, nfc31: 11.3, nfc32: 6.6, nfc33: 7.3, nfc34: 12 };
  const gambe = {
    nfc3: [63,59], nfc4: [51,51], nfc5: [58,55], nfc6: [67,60], nfc7: [62,61], nfc8: [59,55], nfc9: [62,56], nfc10: [76,65],
    nfc11: [65,59], nfc12: [69,59], nfc13: [63,57], nfc14: [64,62], nfc15: [67,60], nfc16: [65,61], nfc17: [67,61], nfc18: [61,58],
    nfc19: [66,62], nfc20: [65,62], nfc21: [0,60], nfc23: [0,60], nfc25: [64,60], nfc26: [71,63], nfc27: [62,58], nfc28: [58,54],
    nfc30: [76,63], nfc31: [65,78], nfc32: [63,65], nfc33: [58,73], nfc34: [63,74], nfc35: [0,64], nfc36: [69,69], nfc37: [68,68],
    nfc38: [66,68], nfc39: [64,65], nfc40: [60,60], nfc41: [70,69], nfc42: [89,67], nfc43: [66,68], nfc44: [72,73], nfc45: [68,70],
    nfc46: [59,60], nfc47: [92,94], nfc48: [64,63]
  };
  const partiRigide = new WeakMap();
  function separa(im, spec) {
    if (partiRigide.has(im)) return partiRigide.get(im);
    const corpo = canvas(im.width, im.height), pezzo = canvas(im.width, im.height);
    const maschera = new Path2D(spec[2]);
    const a = corpo.getContext("2d"), b = pezzo.getContext("2d");
    a.drawImage(im,0,0);
    a.globalCompositeOperation = "destination-out";
    a.fill(maschera);
    if (spec[3]) {
      // sotto l'oggetto che si muove resta il vestito, non un buco
      a.globalCompositeOperation = "destination-over";
      for (const t of [spec[3], spec[6]]) {
        if (!t) continue;
        if (typeof t[1] === "number") {
          // stoffa vera, copiata dal vestito li' accanto
          a.save();
          a.clip(new Path2D(t[0]));
          a.drawImage(im, t[1], t[2]);
          a.restore();
        } else {
          a.fillStyle = t[1];
          a.fill(new Path2D(t[0]));
        }
      }
    }
    b.clip(maschera);
    b.drawImage(im,0,0);
    const parti = {corpo, pezzo};
    if (spec[5] && (!spec[7] || spec[7] === 130)) {
      // sotto il tratto che si stira resta il braccio originale: nessuno spiraglio
      a.globalCompositeOperation = "destination-over";
      a.save();
      a.beginPath();
      a.rect(0, spec[7] && 142, spec[5][1] - 2, spec[8] || im.height);
      a.clip();
      a.clip(maschera);
      a.drawImage(im,0,0);
      a.restore();
    }
    if (spec[9]) {
      // attrezzo staccato dal braccio (la mano sta con l'attrezzo): puo' inclinarsi da solo
      parti.arnese = canvas(im.width, im.height);
      const e = parti.arnese.getContext("2d");
      e.clip(new Path2D(spec[9][0]));
      e.drawImage(im,0,0);
      b.setTransform(1,0,0,1,0,0);
      b.globalCompositeOperation = "destination-in";
      b.fill(new Path2D(spec[9][1]));
    }
    if (spec[4]) {
      // seconda mano su un livello suo: resta attaccata al braccio mentre l'oggetto ruota
      const via = new Path2D(spec[4][0]);
      parti.mano = canvas(im.width, im.height);
      const e = parti.mano.getContext("2d");
      e.clip(via);
      e.drawImage(im,0,0);
      a.save();
      a.globalCompositeOperation = "destination-out";
      a.fill(via);
      a.globalCompositeOperation = "destination-over";
      a.fillStyle = spec[3][1];
      a.fill(via);
      a.restore();
    }
    partiRigide.set(im,parti);
    return parti;
  }
  N.figura = function (c, s, g, n) {
    let d = N.dati[g.id],
      i = d.num;
    // Presa: "tiene" = quanto il braccio e' teso sull'avversario, "solleva" = quanto lo accompagna in alto.
    const la = s.lancio && s.lancio.i === n ? s.lancio : null, corsa = la ? clamp((la.t - 10) / 24) : 0;
    const tiene = la ? 1 - clamp((corsa - 0.42) / 0.25) : g.tenta ? (6 - g.tenta) / 5 : 0,
      solleva = la ? Math.sin(Math.PI * clamp(corsa / 0.7)) : 0;
    // Esultanza: braccio (o oggetto) che sale e scende. "ballo" lo mette solo la scena della vittoria.
    const esulta = g.ballo === undefined ? 0 : clamp(g.andatura / 2) * (0.5 + 0.5 * Math.sin(s.tick * 0.17));
    if (i < 2 || !i) {
      if (esulta) g = Object.assign({}, g, { guardia: 6 * esulta, difesa: esulta > 0.5 ? 1 : 0 });
      const mm = tiene > 0.3 && N.tempi[g.id][0];
      return old(c, s, mm ? Object.assign({}, g, { azione: 0, t: mm.attive[0][0], pose: solleva > 0.4 ? 0 : 0 }) : g, n);
    }
    let im = N.immagini[g.id].posa,
      t = g.t,
      k = g.azione,
      m = N.tempi[g.id][k],
      q = s.tick,
      walk = g.andatura > 0 && !g.y,
      ph = (g.passi * PI) / 120,
      pulse = 0,
      kind = m && m.kind,
      superhit = k === 4,
      ko = !g.vita && ["esito", "fine"].includes(s.fase) ? clamp((121 - s.attesa) / 45) : 0;
    const smooth = (x) => x * x * (3 - 2 * x),
      gait = g.andatura / 6,
      duck = g.piega / 6,
      guard = g.guardia / 6,
      hit = g.colpito / 11,
      air = clamp(g.y / 64);
    if (m)
      for (let f of m.attive) {
        let pre = Math.min(f[0], k === 0 ? 5 : k === 1 ? 8 : 10),
          post = Math.max(1, Math.min(m.fine - f[1] + 1, k === 0 ? 7 : 11));
        pulse = Math.max(
          pulse,
          smooth(clamp((t - f[0] + pre) / pre)) * smooth(clamp((f[1] - 1 + post - t) / post))
        );
      }
    let wind = m ? Math.sin(PI * clamp(t / m.attive[0][0])) : 0,
      weight = d.peso,
      recoil = hit * (0.25 + 0.013 * (3 - weight));
    let kick = k === 1 || kind === "a" || (i === 7 && k >= 2),
      rush = kind === "d",
      jab = !kick && k >= 0 && !m.lancio && !rush ? pulse : 0,
      hop = i === 44 && s.fase === "round" ? Math.abs(Math.sin(q * 0.21)) : 0,
      lean =
        [43, 46].includes(i) && k >= 2
          ? 0
          : -recoil -
            guard * 0.09 +
            jab * (0.25 + d.angle * 0.21) +
            (rush ? 0.39 : 0) * pulse +
            (m && m.lancio ? (kind === "g" ? 0.39 : kind === "s" ? -0.1 : 0.19) : 0) * pulse -
            0.13 * wind +
            (k === 1 ? -0.14 * pulse : 0) +
            0.055 * air +
            (k < 0 ? d.angle * 0.13 : 0);
    if (k >= 2 && i !== 43 && i !== 46) {
      if (kind === "g" || kind === "h") lean += 0.13 * wind - 0.15 * pulse;
      if (kind === "s") lean += 0.19 * wind - 0.22 * pulse;
      if (kind === "t") lean -= 0.3 * clamp((t - m.attive[0][1]) / 6) * clamp((m.fine - t) / 8);
      if (i === 44 && rush) lean += 0.18 * pulse;
      if (i === 45 && k === 2) lean += 0.19 * Math.sin(t * 0.16);
      if (i === 35 && k === 2) lean -= 0.22 * pulse;
    }
    // Ginocchio in anticipo e rientro raccolto. L'estensione coincide col contatto.
    const finestra = kick ? m.attive[0] : null;
    const alza = kick
      ? smooth(clamp(t / Math.max(1, finestra[0] - 3))) *
        smooth(clamp((m.fine - t) / Math.max(1, m.fine - finestra[1] - 3)))
      : 0;
    const distendi = kick
      ? smooth(clamp((t - finestra[0] + 4) / 4)) * smooth(clamp((finestra[1] + 5 - t) / 6))
      : 0;
    const raccogli = alza * (1 - distendi);
    if (kick) lean = -0.08 * alza - 0.12 * distendi + 0.05 * raccogli;
    if (i === 39) lean *= 0.42;
    if (g.ballo) lean += g.ballo;
    let size = (2.1 * d.h) / 100,
      bend =
        39 * duck +
        8 * guard +
        8 * wind +
        10 * Math.sin((g.atterra * PI) / 6) +
        5 * hit +
        (walk ? (4 + weight * 0.45) * gait * Math.abs(Math.cos(ph)) : 0) +
        hop * 22 +
        (rush ? 15 * pulse : kind === "g" ? 17 * pulse : kind === "s" ? -6 * pulse : 0) +
        Math.sin(q * 0.075 + i) * 2;
    c.save();
    c.translate(g.x, N.terra);
    if (!g.senzaOmbra) oval(c, 0, 1, 154, 22, "#11081388");
    c.translate(0, -g.y);
    c.scale(g.verso * size * d.build, size);
    if (ko) {
      c.translate(40 * ko, -(8 + 42 * d.build) * ko);
      c.scale(1 / d.build, 1);
      c.rotate(-1.53 * ko);
      c.scale(d.build, 1);
    }
    if (i === 32) c.globalAlpha = 0.88;
    if (g.id === s.giocatori[1 - n].id && n === 1) im = N.specchio(g.id, im);
    const avam = avambracci[g.id];
    const spec = accessori[g.id] && !avam ? accessori[g.id] : avam && [0, 0, avam[2], avam[3] && avam[3].buco, avam[3] && avam[3].mano, avam[3] && avam[3].tira, avam[3] && avam[3].dietro, (avam[3] && avam[3].sopraY) || 0, { nfc16: 212, nfc18: 186 }[g.id], avam[3] && avam[3].arnese];
    const parti = spec && separa(im, spec);
    if (parti) im = parti.corpo;
    const presa = [44,46,39,15,20,27,40].includes(i);
    if (superhit) {
      for (let j = 0; j < 4; j++) oval(c, 0, -110, 86 + j * 10, 124 + j * 8, null, d.col + "9a", 1.6);
    }
    // Larghezza e altezza della posa hanno scale diverse: le rotazioni ampie si fanno in proporzioni vere.
    const B = d.build;
    let tail = Math.sin(q * 0.055 + i) * 12;
    if (i < 35 && ko < 0.5) {
      c.beginPath();
      c.moveTo(-19, -99 + bend);
      c.bezierCurveTo(-160, -65, -84, -7 + tail, -149, -22 + tail);
      c.lineCap = "round";
      c.lineWidth = 8;
      c.strokeStyle = "#401e21";
      c.stroke();
      c.lineWidth = 5;
      c.strokeStyle = "#b96d52";
      c.stroke();
    }
    c.translate(-72, -249 + (suolo[g.id] || 0));
    // Numeri di selezione (1..48). La presa illustrata contiene già la mano.
    // Evitare il braccio generico anche nella transizione dalla guardia.
    const occupato = [4,6,9,11,13,14,15,16,18,20,21,23,24,25,26,27,28,29,
      30,31,32,33,34,37,38,39,40,41,42,45,46,47,48].includes(i+1);
    const affondo = occupato && !avam && !presa && i !== 36 && k === 0;
    const peso = kick ? -9 * alza + 5 * distendi :
      affondo ? (i === 38 ? 42 : i === 45 ? 34 : 38)*jab - 6*wind : i === 44 && k === 0 ? 26*jab : 0;
    if ((i === 44 || avam) && k === 0) lean *= 0.67;
    if (affondo) {
      // Mantieni vassoi e recipienti più vicini alla verticale.
      lean *= [8,22,38,41,47].includes(i) ? 0.32 : 0.67;
      bend += jab*(g.pose === 1 ? 8 : g.pose === 2 ? 12 : -5);
    }
    if (i===39 && k===0) lean *= 0.45;
    if (duck && [20,21,22,23,28,32,41].includes(i)) bend=Math.min(bend,22);
    if (duck) {
      // accucciato: meno schiacciamento, piu' ginocchio e busto in avanti
      bend = Math.min(bend, 38);
      if (!kick) lean += 0.07 * duck;
    }
    if (kick) bend += 3 * raccogli - 3 * distendi;

    // Poldo ha solo 41 unità fra cavallo e pavimento. Mantieni spazio per la scarpa.
    const poldoBasso = i === 11 && duck > 0;
    if (poldoBasso) {
      bend = Math.min(bend, 12);
      lean += duck * 0.075;
    }
    // Radice sulla nuca nella stessa trasformazione del busto, prima del corpo.
    if (i === 43 && N.disegnaTreccia) {
      const rx = 49-72, ry = 66-154;
      const x = peso-9*hit-5*wind + rx*Math.cos(lean)-ry*Math.sin(lean);
      const y = 154+bend-249 + rx*Math.sin(lean)+ry*Math.cos(lean);
      c.save();
      c.translate(72,249);
      c.scale(1/(size*d.build),-1/size);
      c.scale(g.verso,-1);
      c.translate(-g.x,-N.terra+g.y);
      N.disegnaTreccia(c,g,s.giocatori[1-n],s,false,[x*size*d.build,g.y-y*size]);
      c.restore();
    }
    const skirt = [20, 21, 22, 23, 28, 32, 41, 46].includes(i),
      split = i === 46 ? 88 : i === 39 ? 70 : i === 40 ? 80 : 73;
    const tagli = gambe[g.id] || [0, 0];
    const taglia = (y) => {
      if (kick && y < 212) return split;
      if (y >= 231 - (suolo[g.id] || 0)) return tagli[1] || split;
      if (!tagli[0]) return split;
      const u = clamp((y - hip) / Math.max(1, 214 - hip));
      return Math.round(split + (tagli[0] - split) * u);
    };
    const hip = i === 46 ? 177 : skirt ? 207 : i === 11 ? 208 : i === 17 || i === 34 ? 197 : 183;
    for (let f of [1, 0]) {
      let x = f ? split : 0,
        w = f ? 144 - split : split,
        bone = f ? 104 : 31,
        F = ph + PI * f,
        swing = walk ? Math.sin(F) : 0,
        giro = (((F / PI) % 2) + 2) % 2,
        ampio = Math.min(33, 60 / (size * d.build)),
        step = walk ? (giro < 1 ? -Math.cos(F) : 3 - 2 * giro) * g.passoDir * ampio * gait : 0,
        rise = walk ? Math.pow(Math.max(0, swing), 2) * (21 - weight) * gait : 0;
      if (g.y) {
        const raccolta = air * (g.vy > -20 ? 1 : clamp((g.vy + 32) / 12));
        rise = raccolta * (f ? 34 + g.vy * 0.1 : 27 - g.vy * 0.12);
        step = raccolta * (f ? -13 : 15);
      }
      if (ko) step = ko * (f ? -16 : 24);
      if (kick && f) continue;
      if (kick) {
        step = 0;
        rise = g.y ? air * 14 : 0;
      }
      // Trasforma ogni sezione a partire dalla stessa matrice del busto.
      // L'apertura del passo cresce solo sotto il cavallo. Le scarpe restano rigide.
      const alto = 146,
        fondo = 231 - (suolo[g.id] || 0),
        dx = 72 + peso - 9 * hit - 5 * wind;
      function punto(y) {
        const u = clamp((y - alto) / (fondo - alto)),
          v = smooth(clamp((y - hip) / (fondo - hip)));
        const rot = lean * (1 - smooth(u)),
          spinta = Math.max(0, bend + rise * v) * (g.y ? 0.5 : 0.28 + 0.1 * duck) * Math.sin(PI * u);
        return [
          dx + (72 - dx) * u + step * v + spinta - (y - 154) * Math.sin(rot),
          154 + (y - 154) * Math.cos(rot) + bend * (1 - u) - Math.min(rise, (fondo - hip) * (g.y ? 0.6 : 0.43)) * v,
          rot
        ];
      }
      for (let y = alto; y < 256;) {
        const h = y >= fondo ? 256 - y : Math.min(6, fondo - y, y < hip ? hip - y : 6),
          [ax, ay, r] = punto(y),
          [bx, by] = punto(y + h);
        if (!kick && y < hip) {
          if (!f) {
            y += h;
            continue;
          }
          x = 0;
          w = 144;
        } else {
          const t0 = taglia(y);
          x = f ? t0 : 0;
          w = f ? 144 - t0 : t0;
        }
        c.save();
        c.transform(Math.cos(r), Math.sin(r), (bx - ax) / h, (by - ay) / h, ax, ay);
        const over = Math.min(256 - y, h + Math.ceil(1.3 + Math.abs(r) * 6)); // a passi interi: pochi ritagli diversi
        ritaglio(
          c, im,
          (x * im.width) / 144,
          (y * im.height) / 256,
          (w * im.width) / 144,
          (over * im.height) / 256,
          x - 72,
          0,
          w,
          over
        );
        c.restore();
        y += h;
      }
    }
    // Il bacino resta solidale al busto fino alla biforcazione dei pantaloni.
    c.save();
    c.translate(72 + peso - 9 * hit - 5 * wind, 154 + bend);
    c.rotate(lean);
    if (poldoBasso) {
      c.translate(0, 54);
      c.scale(1, 1 - duck * 0.115);
      c.translate(0, -54);
    }
    c.translate(-72, -154);
    // Giorgio avanza con il pugno che stringe la squadra. Si separa la mano originale
    // lungo il bordo della giacca, prima di traslarla con lo stesso accessorio.
    const squadra = i === 36 && k === 0 && !avam;
    const contorno = () => {
      c.moveTo(107, 93);
      c.lineTo(113, 64);
      c.lineTo(136, 22);
      c.lineTo(144, 22);
      c.lineTo(144, 152);
      c.lineTo(110, 152);
      c.lineTo(110, 137);
      c.lineTo(105, 115);
      c.lineTo(109, 112);
      c.closePath();
    };
    if (squadra) {
      c.save();
      c.beginPath();
      c.rect(-2, -2, 150, 260);
      contorno();
      c.clip("evenodd");
    }
    const mod = (avam && avam[3]) || {};
    // Braccio che si allunga: fino alla prima ascissa sta fermo, fra le due si stira la sua stessa immagine,
    // oltre la seconda mano e oggetto avanzano interi. Niente giunte, quindi niente mani staccate.
    const stira = (pezzo, da, a, dx, dy, alto, sotto) => {
      // sopra "alto" c'e' solo l'oggetto (ventaglio, squadra): non si stira, avanza intero
      // sotto "sotto" c'e' solo l'attrezzo (pala, gomma): anche quello avanza intero
      const w = im.width, uh = 256 / im.height, h = sotto || im.height, ux = 144 / w, l = (a - da) * ux;
      if (sotto) ritaglio(c, pezzo, 0, h - 1, a + 1, im.height - h + 1, dx, (h - 1) * uh + dy, (a + 1) * ux, (im.height - h + 1) * uh);
      ritaglio(c, pezzo, 0, alto || 0, da, h - (alto || 0), 0, (alto || 0) * uh, da * ux, (h - (alto || 0)) * uh);
      c.save();
      c.transform((l + dx) / l, dy / l, 0, 1, da * ux, 0);
      const y0 = alto || 0, uy = uh;
      ritaglio(c, pezzo, da, y0, a - da, h - y0, 0, y0 * uy, l, (h - y0) * uy);
      c.restore();
      if (y0) ritaglio(c, pezzo, 0, 0, a + 1, y0, dx, dy, (a + 1) * ux, y0 * uy);
      ritaglio(c, pezzo, a, 0, w - a, im.height, a * ux + dx - 0.3, dy, 144 - a * ux, 256);
    };
    const conOggetto = [3, 5, 8, 10, 12, 13, 14, 16, 19, 27, 28, 29, 32, 38].includes(i);
    const alLancio = k >= 2 && m.lancio && avam && i !== 35 && i !== 43 ? pulse : 0,
      inAlto = kind === "s" ? alLancio : 0,
      respiro = k < 0 && !g.y && !ko ? Math.sin(q * 0.062 + i) : 0,
      dondola = walk ? 0.07 * gait * Math.sin(ph) : 0,
      colpo = Math.max(jab, (mod.tira || !mod.sopra ? (conOggetto ? 0.62 : 0.5) : 0.2) * esulta, tiene * 0.72, alLancio * (kind === "g" ? 0.45 : 0.75));
    // punto della mano, per far partire da li' armi e lanci
    let puntoMano = null;
    const posato = [15, 17, 20, 39].includes(i) && !g.y && !ko ? Math.max(0, bend + 34 * Math.sin(lean) - (i === 17 ? 10 : 0) + 0) * (1 - tiene) : 0;
    const segnaMano = (x, y) => {
      const ox = x - 72, oy = y - 154;
      puntoMano = [72 + peso - 9 * hit - 5 * wind + ox * Math.cos(lean) - oy * Math.sin(lean), 154 + bend + ox * Math.sin(lean) + oy * Math.cos(lean)];
    };
    // Pala: la mano resta all'altezza della spalla e il manico s'inclina finche' la punta tocca terra.
    const pala = () => {
      const fermo = g.y || ko ? 0 : 1, cala = Math.max(0, bend + 50 * Math.sin(lean)) * fermo,
        alza1 = solleva * tiene, basso = g.pose === 1,
        dx = (mod.avanti * colpo - 4 * wind * (1 - colpo)) / Math.sqrt(B),
        dy = -Math.min(8, cala) * (1 - duck) - 16 * alza1 - 6 * esulta - 3 * hit + (basso ? 0 : -6 * jab);
      const L = mod.lungo || 153, perno = mod.perno || [190, 150];
      const inclina = Math.max(0, Math.acos(clamp((L - 2 - cala - dy) / L)) - 0.13) * duck;
      const gira = inclina - (basso ? (mod.perno ? 0.5 * jab : 0) : (mod.perno ? 1.45 : 1.05) * jab) - 0.5 * tiene - 0.9 * alza1 - 0.5 * esulta + 0.14 * wind * (1 - jab) - lean * fermo;
      const fx = (perno[0] * 144) / im.width, fy = (perno[1] * 256) / im.height;
      stira(parti.pezzo, mod.tira[0], mod.tira[1], dx, dy);
      c.save();
      c.translate(fx + dx - 7 * (basso ? 0 : jab), fy + dy + 3 * (basso ? 0 : jab));
      c.scale(1 / B, 1);
      c.rotate(gira);
      c.scale(B, 1);
      ritaglio(c, parti.arnese, -fx, -fy, 144, 256);
      c.restore();
      segnaMano(fx + dx, fy + dy);
    };
    const braccio = () => {
      if (parti.arnese) return pala();
      if (mod.tira) {
        const indietro = wind * (1 - colpo);
        stira(parti.pezzo, mod.tira[0], mod.tira[1], (mod.avanti * colpo - 4 * indietro) / Math.sqrt(B),
          colpo * (posato && g.pose === 1 ? -3 : g.pose === 1 ? 10 : g.pose === 2 ? 14 : -7) - 26 * solleva * tiene - 16 * inAlto - (i === 47 ? 3 : 24) * esulta - 5 * hit + (posato ? 0 : 1.5 * respiro + 14 * dondola) - posato, mod.sopraY, mod.sotto);
        segnaMano(((mod.tira[1] + 16) * 144) / im.width + (mod.avanti * colpo) / Math.sqrt(B), 122 - 16 * inAlto);
        return;
      }
      const ux = 144 / im.width, uy = 256 / im.height,
        ex = avam[0][0] * ux, ey = avam[0][1] * uy,
        dritto = colpo,
        riposo = Math.atan2((avam[1][1] - avam[0][1]) * uy, (avam[1][0] - avam[0][0]) * ux * B),
        mira = (g.pose === 1 ? 0.2 : g.pose === 2 ? 0.3 : -0.06) - lean,
        // prima si distende il gomito, poi la spalla accompagna
        ruota = mod.angolo === undefined ? mira - riposo : mod.angolo + (g.pose === 1 ? 0.12 : g.pose === 2 ? 0.2 : 0),
        giro = ruota * Math.min(1, dritto * 1.25) - 0.55 * solleva * tiene - 0.6 * inAlto - (mod.sopra ? 0.3 : conOggetto ? -0.1 : 0.85) * esulta - 0.22 * hit + (mod.sopra ? 0.012 : 0.024) * respiro + (mod.sopra ? 0.3 : 0.8) * dondola - (mod.sopra ? 0.24 : 0.16) * wind * (1 - dritto) - (mod.sopra ? 0 : 0.14 * guard),
        avanti = ((mod.avanti || 30) * dritto - 5 * wind * (1 - dritto) - 5 * guard) / B,
        su = dritto * (g.pose === 1 ? 4 : mod.sopra ? -4 : -13) - 16 * solleva * tiene - (mod.sopra && !conOggetto ? 9 : conOggetto ? 26 : 16) * esulta - 4 * hit + respiro - (mod.sopra ? 0 : 9 * guard);
      if ((dritto > 0.05 || esulta > 0.12) && !mod.sopra) {
        // omero: parte dietro il petto e segue il gomito
        const stoffa = maniche[i - 2], magro = i === 7, sx = ex - (magro ? 26 : 30) / B, sy = ey - (magro ? 44 : 30);
        const vx = (ex + avanti - sx) * B, vy = ey + su - sy, l = Math.sqrt(vx * vx + vy * vy);
        c.save();
        c.translate(sx, sy);
        c.scale(1 / B, 1);
        c.rotate(Math.atan2(vy, vx));
        const g2 = c.createLinearGradient(0, -13, 0, 13), tinta = stoffa[0] === "N" ? "#b5713f" : "#" + stoffa.slice(1);
        g2.addColorStop(0, "#1b1420"); g2.addColorStop(0.16, tinta); g2.addColorStop(0.6, tinta); g2.addColorStop(1, "#1d141c");
        c.fillStyle = g2;
        c.beginPath();
        const r1 = magro ? 9 : 14, r2 = magro ? 8 : 11;
        c.arc(0, 0, r1, PI / 2, PI * 1.5); c.lineTo(l, -r2); c.arc(l, 0, r2, -PI / 2, PI / 2); c.closePath();
        c.fill();
        const m2 = maniche2[g.id];
        c.clip();
        c.rotate(-PI / 2);
        if (m2) {
          ritaglio(c, im, m2[0], m2[1], m2[2], m2[3], -r1 - 1, -r1, r1 * 2 + 2, l + r1 + r2 + 2);
          // un filo d'ombra sui bordi, per dare volume
          const g3 = c.createLinearGradient(-r1, 0, r1, 0);
          g3.addColorStop(0, "rgba(20,10,16,0.55)"); g3.addColorStop(0.25, "rgba(20,10,16,0)");
          g3.addColorStop(0.72, "rgba(20,10,16,0)"); g3.addColorStop(1, "rgba(20,10,16,0.6)");
          c.fillStyle = g3;
          c.fillRect(-r1 - 1, -r1, r1 * 2 + 2, l + r1 + r2 + 2);
        }
        if (stoffa[0] === "C" || (stoffa[0] === "N" && !m2)) {
          const fur = N.immagini["02-bepi"].parti[4];
          ritaglio(c, fur, 0, 0, fur.width, fur.height * 0.74, -13, l * (stoffa[0] === "C" ? 0.62 : 0), 26, l * 0.6 + 14);
        }
        c.restore();
      }
      c.save();
      c.translate(ex + avanti, ey + su);
      c.scale(1 / B, 1);
      c.rotate(giro);
      c.scale(B, 1);
      ritaglio(c, parti.pezzo, -ex, -ey, 144, 256);
      c.restore();
      const fx = (avam[1][0] - avam[0][0]) * ux * B, fy = (avam[1][1] - avam[0][1]) * uy;
      segnaMano(ex + avanti + (fx * Math.cos(giro) - fy * Math.sin(giro)) / B, ey + su + fx * Math.sin(giro) + fy * Math.cos(giro));
      if (parti.mano) stira(parti.mano, mod.mano[1], mod.mano[2], avanti, su);
    };
    if (avam && !mod.sopra) braccio();
    const end = kick ? hip + 8 : 151;
    ritaglio(c, im, 0, 0, im.width, (end * im.height) / 256, 0, 0, 144, end);
    if (avam && mod.sopra && !(kick && [15, 20, 39].includes(i))) braccio();
    if (parti && !avam) {
      const px = spec[0] * 144 / im.width, py = spec[1] * 256 / im.height;
      const attacco = k === 0 ? jab : i === 40 ? pulse*(k>=2 ? 0.8 : 0) : 0;
      const spinta = presa ? attacco * (i === 39 ? 24 : i === 44 ? 12 : 38) : 0;
      const salita = attacco * (g.pose === 1 ? 12 : g.pose === 2 ? 17 : -9);
      c.save();
      if (i === 39) {
        // La stazione si appoggia sul terreno anche durante il calcio.
        c.translate(px,py);
        c.rotate(-lean);
        c.translate(-px,-py);
      }
      if (spinta > 0) {
        const a = px-13, b = py+3;
        stroke(c, "#351c1a", 21, a,b,px+spinta,py+salita);
        stroke(c, i===40?"#d85482":"#b56b38", 18,a,b,px+spinta,py+salita);
        stroke(c, i===40?"#ffacc4":"#e7a061", 4,a,b-5,px+spinta,py+salita-5);
      }
      if (spinta > 0) {
        c.save();
        c.translate(px-13, py+3);
        c.rotate(Math.atan2(salita-3,spinta+13));
        const l = Math.hypot(salita-3,spinta+13);
        c.beginPath();
        c.rect(-2,-9,l+3,18);
        c.clip();
        if (i === 40) {
          ritaglio(c, im,105,143,39,22,-2,-10,l+5,20);
          stroke(c,"#ffdfb6",1.3,l-8,-8,l-8,8);
          for (let j=0;j<3;j++) oval(c,l-12-j*4,5,1.3,1.3,"#fbd491");
        } else {
          const fur = N.immagini["02-bepi"].parti[4];
          c.rotate(-PI/2);
          ritaglio(c, fur,0,0,fur.width,fur.height*.74,-11,-4,22,l+10);
        }
        c.restore();
      }
      if (i === 44 && spinta>0) {
        // Manica da rugby, fascia bianca fino al bordo esterno del bicipite.
        c.save();
        c.translate(px-16,py+4);
        c.rotate(Math.atan2(salita-4,spinta+16));
        const l=(spinta+16)*0.63;
        stroke(c,"#11241e",27,0,0,l,0);
        stroke(c,"#17513a",24,0,0,l,0);
        c.beginPath();
        c.rect(-3,-11,l+5,22);
        c.clip();
        ritaglio(c, im,61,97,37,33,-4,-12,l+7,24);
        stroke(c,"#fff4d7",3,l*.48,-10,l*.48,10);
        stroke(c,"#ded1ab",3,l,-10,l,10);
        c.restore();
      }
      c.translate(px+spinta,py+(presa?salita:0));
      if (i===46) c.rotate(0.39*attacco+0.22*wind+0.07*Math.sin(q*0.08));
      if (i===44) c.rotate(-0.25*attacco);
      if (i !== 46 || k < 3) ritaglio(c, parti.pezzo,-px,-py,144,256);
      c.restore();
    }
    if (squadra) {
      c.restore();
      const dx = 32 * jab,
        dy = (g.pose === 1 ? 10 : g.pose === 2 ? 14 : -11) * jab;
      if (jab > 0) {
        c.save();
        c.translate(103, 129);
        c.rotate(Math.atan2(dy, dx + 8));
        const l = Math.hypot(dx + 8, dy);
        c.beginPath();
        c.rect(-3, -13, l + 9, 26);
        c.clip();
        ritaglio(
          c, im,
          im.width * 0.236,
          im.height * 0.37,
          im.width * 0.123,
          im.height * 0.103,
          -4,
          -14,
          l + 13,
          28
        );
        stroke(c, "#b0977c", 1, 0, -12, l, -12);
        stroke(c, "#241b1e", 2, 0, 12, l, 12);
        for (let j = 0; j < 3; j++) oval(c, l - 7 - j * 4, 7, 1.5, 1.5, "#dbac56");
        c.restore();
      }
      c.save();
      c.translate(dx, dy);
      c.beginPath();
      contorno();
      c.clip();
      ritaglio(c, im, 0, 0, 144, 256);
      c.restore();
    }
    c.restore();
    if (kick) {
      // Fasce tangenti alla curva dell'anca. Nessuna porzione di cintura ruota col piede.
      const pivot = i === 46 ? 99 : i === 11 ? 112 : 105,
        low = g.pose === 1,
        fly = g.pose === 2;
      const theta = distendi * (low ? (i === 11 ? 1.62 : 1.32) : fly ? 1.35 : 1.62 + d.angle * 0.24);
      let px =
          72 + peso - 9 * hit - 5 * wind + (pivot - 72) * Math.cos(lean) - (hip - 154) * Math.sin(lean),
        py = 154 + bend + (pivot - 72) * Math.sin(lean) + (hip - 154) * Math.cos(lean);
      // Raccordo dell'anca sovrapposto sotto la coscia.
      c.save();
      c.beginPath();
      c.ellipse(px - 5, py + 1, 26, 21, 0, 0, PI * 2);
      c.clip();
      ritaglio(
        c, im,
        ((pivot - 22) * im.width) / 144,
        ((hip - 10) * im.height) / 256,
        (36 * im.width) / 144,
        (20 * im.height) / 256,
        px - 31,
        py - 20,
        55,
        43
      );
      c.restore();
      const caviglia = 229 - (suolo[g.id] || 0);
      const piega = (u) =>
        lean * (1 - u) - theta * (0.46 + 0.54 * Math.min(1, u * 1.95)) -
        raccogli * (u < 0.44 ? 0.45 * Math.sin((PI * u) / 0.44) : -0.25 * Math.sin((PI * (u - 0.44)) / 0.56));
      let corta = 1;
      if (!g.y) {
        let giu = 0;
        const quanto = (1 + (0.24 + (hip - 183) * 0.011) * distendi) * (1 - bend * 0.008 * (1 - distendi) - 0.22 * raccogli) * (poldoBasso ? 1 - (1 - distendi) * 0.18 : 1);
        for (let y = hip; y < caviglia; y++) giu += Math.cos(piega((y - hip) / (256 - hip))) * quanto;
        const a = piega(1), tacco = (pivot - (tagli[1] || split) - 14) * B * Math.max(0, Math.sin(-a)),
          posto = 252.5 - (suolo[g.id] || 0) - py - tacco - (252.5 - (suolo[g.id] || 0) - caviglia) * Math.max(0, Math.cos(a));
        if (giu > posto && giu > 1) corta = Math.max(0.62, posto / giu);
      }
      for (let y = hip; y < 256; ) {
        const scarpa = y >= caviglia,
          h = scarpa ? 256 - y : 1,
          u = scarpa ? 1 : (y - hip) / (256 - hip);
        const angle =
          lean * (1 - u) -
          theta * (0.46 + 0.54 * Math.min(1, u * 1.95)) -
          raccogli *
            (u < 0.44 ? 0.45 * Math.sin((PI * u) / 0.44) : -0.25 * Math.sin((PI * (u - 0.44)) / 0.56));
        const scale = scarpa ? 1 : corta *
          (poldoBasso ? 1 - (1 - distendi) * 0.18 : 1) *
          (1 + (0.24 + (hip - 183) * 0.011) * distendi) *
          (1 - bend * 0.008 * (1 - distendi) - 0.22 * raccogli);
        const dx = (-Math.sin(angle) * scale) / B,
          dy = Math.cos(angle) * scale;
        c.save();
        c.transform(Math.cos(angle), Math.sin(angle) * B, dx, dy, px, py);
        const hh = Math.min(256 - y, h + 1.6 * alza + 0.6);
        const inner = Math.min(split, taglia(y)) + distendi * Math.max(0, 1 - u * (i === 44 || i === 6 ? 1.7 : 2.7)) * (i === 44 ? 30 : i === 6 ? 24 : 16);
        ritaglio(
          c, im,
          (inner * im.width) / 144,
          (y * im.height) / 256,
          ((144 - inner) * im.width) / 144,
          (hh * im.height) / 256,
          inner - pivot,
          0,
          144 - inner,
          hh
        );
        c.restore();
        px += dx * h;
        py += dy * h;
        y += h;
      }
      if (N.regia && !g.senzaScia && distendi > 0.05) {
        // falce dietro al piede, solo mentre la gamba si apre e colpisce
        const ax = 72 + peso - 9 * hit - 5 * wind + (pivot - 72) * Math.cos(lean) - (hip - 154) * Math.sin(lean),
          ay = 154 + bend + (pivot - 72) * Math.sin(lean) + (hip - 154) * Math.cos(lean),
          vx = (px - ax) * B, vy = py - ay,
          chiude = clamp((finestra[1] + 2 - t) / 4);
        c.save();
        c.translate(ax, ay);
        c.scale(1 / B, 1);
        N.regia.falce(c, Math.sqrt(vx * vx + vy * vy), Math.atan2(vy, vx), 1.15 * distendi, distendi * chiude, d.col);
        c.restore();
      }
    }
    if (kick && avam && parti && [15, 20, 39].includes(i)) {
      // pala, bastone e treppiede stanno davanti alla gamba, anche mentre calcia
      c.save();
      c.translate(72 + peso - 9 * hit - 5 * wind, 154 + bend);
      c.rotate(lean);
      c.translate(-72, -154);
      braccio();
      c.restore();
    }
    if (N.regia && k === 0 && jab > 0.3 && puntoMano && t < m.attive[0][1] + 2) {
      c.save();
      c.translate(puntoMano[0], puntoMano[1]);
      c.scale(1 / B, 1);
      c.rotate(g.pose === 1 ? 0.25 : g.pose === 2 ? 0.35 : -0.03);
      N.regia.strisce(c, -14, 0, 92, (jab - 0.3) * 1.2, d.col);
      c.restore();
    }
    if (guard) {
      c.save();
      c.globalAlpha = guard;
      c.translate(0, duck * 52);
      oval(c, 134, 135, 20, 84 - duck * 20, "#65cefa2b", "#aff7ffa0", 1.6);
      c.restore();
    }
    if (k >= 2 && m.lancio && pulse > 0.06 && i !== 46 && i !== 45 && i !== 43 && i !== 39) {
      c.save();
      if (puntoMano && kind !== "g" && i !== 35) c.translate(puntoMano[0] + 12, puntoMano[1] - 4);
      else c.translate(128, kind === "g" ? 208 : kind === "s" ? 68 : i === 35 ? 69 : 126);
      c.scale(0.27 * pulse, 0.27 * pulse);
      c.globalAlpha = pulse;
      N.sparo(c, d, t, 0, false);
      c.restore();
    }
    if (
      ((!occupato && !avam) || (k >= 2 && (kind === "l" || kind === "t") && jab>0.02)) &&
      !([43, 46].includes(i) && k >= 2) &&
      (jab > 0.02 || g.difesa || hop) &&
      !(i === 43 && k >= 2)
    ) {
      c.save();
      c.translate(62, 105 + bend);
      if (!puntoMano) c.rotate(jab * (g.pose === 2 ? 0.27 : g.pose === 1 ? 0.18 : d.angle * 0.24));
      c.translate(-62, -105 - bend);
      closeUp(c, d, kind, t, jab, g.difesa, hop, bend, puntoMano, puntoMano && [14, 20, 27, 32, 39, 45].includes(i));
      c.restore();
    }
    if (g.inv > 6) {
      c.strokeStyle = "#fff1ac";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(74, 141, 87, 0, (Math.PI * 2 * g.inv) / 24);
      c.stroke();
    }
    if (g.colpito > 6 && !N.regia) {
      c.globalAlpha = 0.4;
      c.globalAlpha = clamp((g.colpito - 6) / 2);
      c.translate(118, 92);
      c.scale(1 / B, 1);
      c.rotate(0.3 * g.colpito);
      for (const [r1, r2, tinta] of [[34, 13, "#2a1020"], [28, 10, "#ffb83d"], [17, 6, "#fff7d6"]]) {
        c.beginPath();
        for (let j = 0; j < 16; j++) {
          const rr = j % 2 ? r2 : j % 4 ? r1 * 0.72 : r1;
          c.lineTo(rr * Math.cos((j * PI) / 8), rr * Math.sin((j * PI) / 8));
        }
        c.closePath();
        c.fillStyle = tinta;
        c.fill();
      }
    }
    c.restore();
    if (g.rete) {
      c.save();
      c.translate(g.x, N.terra - g.y);
      const tension = Math.min(1, g.rete / 8);
      if (g.rete < 9) c.globalAlpha = tension;
      net(
        c,
        247 * size,
        (0.98 + 0.03 * Math.cos(g.rete * 0.55) + Math.max(0, g.rete - 49) * 0.022) * (size / 2.1)
      );
      c.restore();
    }
    if (pulse > 0.12 && rush) {
      c.save();
      c.translate(g.x, N.terra - g.y - 195);
      c.scale(g.verso, 1);
      c.globalAlpha = pulse;
      for (let u = 0; u < 9; u++) {
        let x = -175 - 75 * Math.cos(13 * u + q * 0.51);
        stroke(c, d.col, 4 + (u % 3), x, 28 * u - 100, x - 103 - u * 13, 28 * u - 88);
      }
      c.restore();
    }
    if (i === 46 && k === 2 && t < 35) {
      c.save();
      c.fillStyle = white;
      c.font = "italic 900 36px Arial";
      c.textAlign = "center";
      c.strokeStyle = ink;
      c.lineWidth = 9;
      c.strokeText("Atu fame, ceo?", g.x, 309);
      c.fillText("Atu fame, ceo?", g.x, 309);
      c.restore();
    }
  };
})(window.NFC);
