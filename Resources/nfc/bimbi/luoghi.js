(function (N) {
  const rows = `Pontile delle reti|acqua|In scatola!
Cava di ghiaia|gru|Asfalto fresco
Bar del capolinea|bar|Giù il cappello
Banco dei pegni|via|Conto salato
Officina delle catene|garage|Lucchetto
Aranciata dei colli|bar|Giro della casa
Trattoria del gomito|bar|Fuori dal locale
Campetto dei Ciodi|sport|Fuorigioco
Vigne al tramonto|campo|Vendemmia
Tavolo dei bari|bar|Carta straccia
Pescheria sul canale|acqua|Sotto sale
Sagra del panino|via|Doppio ripieno
Circolo della briscola|bar|Cappotto
Sala giochi 1986|neon|Pallina persa
Fienile sul Piave|campo|Balla di fieno
Scavi del sottopasso|gru|Buco con vista
Radura dei richiami|bosco|Nido a sorpresa
Solco di mezzogiorno|campo|Spremitura
Cortile dei panni|via|Steso al sole
Salone lacca e neon|neon|Piega permanente
Mercato dei bisi|via|Tutti nel baccello
Atelier delle gonne|via|Orlo a ruota
Mulino della polenta|acqua|Fetta biscottata
Loggia dei ducati|via|Salvadanaio
Raduno al parcheggio|garage|Lucidatura
Consolle sul tetto|neon|Disco rotto
Velodromo sull’argine|sport|Giro d’onore
Aula di disegno|studio|Fuori squadra
Campanile alla sera|via|Ora della sveglia
Distretto industriale|gru|Timbro pagato
Copisteria notturna|studio|Formato A zero
Spiaggetta dei tuffi|acqua|Salvagente
Ansa nella nebbia|acqua|Sparizione
Boschetto di Natale|bosco|Pacco regalo
Chiusa delle risorgive|acqua|Acqua alta
Magazzino del cotone|garage|Batuffolone
Studio sul prato|vetro|Piano aggiunto
Render farm|studio|Riavvio forzato
Terrazza del calìgo|neon|Bolla di fumo
Cantiere del rilievo|gru|Quota zero
Lounge in rosa|neon|Shakerata
Giardino del tè|bosco|Infusione
Fucina del ferro|garage|Nastro d’acciaio
Passerella di mezzanotte|neon|Fiocco nero
Meta biancoverde|sport|Trasformazione
Palco sul Sile|neon|Amplificatore rotto
Corte delle lanterne|via|Cestello al vapore
Malga del Taleggio|campo|Fonduta
Forno sul Sile|acqua|Briciole
Studio lavato di fresco|studio|Risciacquo
Sagrato dei piccioni|via|Fuori scala
Buco in piazza|gru|Buca chiusa
Ufficio del Piano|vetro|Esproprio
Sagra del panino|via|Affettato misto
Sala delle mappe|studio|Spremuta
Fienile sul Piave|campo|Merenda finita
Prato dietro l'ufficio|campo|Gol
Radura dei richiami|bosco|Cestino pieno
Parma Retail|neon|In levare
Riviera sul Sile|acqua|Trema tuto
Duomo di Treviso|via|Rullo finale
Buranelli al tramonto|acqua|Eco lunga
San Tomaso al tramonto|acqua|Ottava alta
Centro Canova|neon|Serranda
Villa Margherita|campo|Passeggiata finita
Piazza Borsa|via|Alzabandiera
Piazza Rinaldi|via|Ciottolata
Giardinetti Sant'Andrea|bosco|Doccia fredda
Piazza San Vito|via|Torre contro torre
Via Roma|via|Giro della sfera
Stazione di Treviso|vetro|Treno perso
Le mura|bosco|Fuori dalle mura
Pescheria|acqua|Pesce in faccia
Zen garden|campo|Sasso dopo sasso
Piazza Pola|via|Petali e sberle
Piazza delle Istituzioni|vetro|Carta bollata
Porta Santi Quaranta|via|Porta in faccia
Piazza Università|via|Bocciato
Loggia dei Cavalieri|via|Cavaliere a terra
Buranelli|acqua|Tuffo nel canale
Villaggio Gescal|via|Sfratto
Piazza Santa Maria Maggiore|via|Campana finita
Piazza San Leonardo|via|Bagno in fontana
Ospedale Ca' Foncello|vetro|Pronto soccorso
Via Ronchese|via|Riunione di condominio
Chiostro San Francesco|campo|Tuti a nana
Via Pisa|via|Quindicesimo piano
Piazza Martiri di Belfiore|piazza|Bagno in fontana
Stazione corriere|piazza|Ultima corsa
Piazza Santa Maria dei Battuti|piazza|Voce de paese
Castello Romano|castello|Assedio al castello
Il Gazzettino|piazza|Edizione straordinaria
Piazza Vittoria|piazza|Vitoria totale
Trattoria del Sil|bar|N'altro giro de gelati
Torrefazione|bar|Ristreto dopio
Sala Valvole|neon|Volume a ondese`
    .split("\n")
    .map((r) => r.split("|"));
  N.luoghi = rows;
  // casa di ognuno: la riga col suo numero, tranne per chi e' arrivato dopo e ne ha presa una che c'era gia'
  const CASE = { 65: "Sagra del panino", 66: "Campetto dei Ciodi" };
  N.casa = (i) => (CASE[i] ? rows.find((r) => r[0] === CASE[i]) : rows[i]);
  const ids = Object.keys(N.dati);
  // arena -> riga di chi ci sta di casa: fino a c52 e' la stessa posizione, poi c'e' chi gioca in una che c'era gia'
  const CASA = { 53: 56, 54: 54, 55: 61, 56: 62, 57: 59, 58: 58, 59: 60, 60: 63, 61: 64, 62: 65, 63: 66, 64: 67, 65: 68, 66: 69, 67: 70, 68: 71, 69: 72, 70: 73, 71: 74, 72: 75, 73: 76, 74: 77, 75: 78, 76: 79, 77: 80, 78: 81, 79: 82, 80: 83, 81: 84, 82: 85, 83: 86, 84: 87, 85: 88, 86: 89, 87: 90, 88: 91, 89: 92, 90: 93, 91: 94, 92: 95 }, riga = (i) => (CASA[i] === undefined ? i : CASA[i]);
  for (let i = 0; i < 93; i++) N.scene["c" + i] = rows[riga(i)][0];
  // case dei due cyborg: non stanno nella griglia; ci si va nel livello bonus, o col dado quando si ha il personaggio (hyper-scelta.js)
  N.arenePremio = { c91: "nfc64", c92: "nfc65" };
  // arene segrete: compaiono nella scelta solo quando combatte il loro personaggio (hyper-scelta.js). Stanno anche tra le premio, cosi' tutti gli altri le saltano
  N.areneSegrete = { c94: "nfc36" };
  N.scene.c94 = "Santa Cristina";
  Object.keys(N.areneSegrete).forEach((a) => { N.arenePremio[a] = N.areneSegrete[a]; });
  const prev = N.fondale;
  let last, cache;
  function make(i) {
    let [name, type] = rows[riga(i)],
      d = N.dati[ids[riga(i)]] || {},
      col = d.col || "#ffb545",
      night = ["neon", "garage", "studio", "bar"].includes(type) || [28, 32, 33].includes(i),
      seed = i + 37;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    let a = document.createElement("canvas");
    a.width = 1440;
    a.height = 810;
    let c = a.getContext("2d", { willReadFrequently: true });
    c.scale(0.75, 0.75);
    const box = (x, y, w, h, f) => {
        c.fillStyle = f;
        c.fillRect(x, y, w, h);
      },
      dot = (x, y, r, f) => {
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fillStyle = f;
        c.fill();
      },
      line = (x, y, u, v, w, f) => {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(u, v);
        c.strokeStyle = f;
        c.lineWidth = w;
        c.stroke();
      },
      grad = (y, h, ...p) => {
        let g = c.createLinearGradient(0, y, 0, y + h);
        p.forEach((x, k) => g.addColorStop(k / (p.length - 1), x));
        return g;
      },
      ink = "#191931",
      cream = "#ffe6aa";
    box(
      0,
      0,
      1920,
      1080,
      grad(
        0,
        750,
        night ? "#0b0b24" : ["#334677", "#357497", "#4f548b"][i % 3],
        night ? "#4c3160" : "#ffbb83",
        night ? col : "#ffe6b1"
      )
    );
    dot(345 + ((i * 283) % 1200), 280 + (i % 4) * 42, 89, night ? "#fff3db" : cream);
    for (let j = 0; j < 180; j++)
      box(rand() * 1920, rand() * 480, night ? 3 : rand() * 215, night ? 3 : rand() * 8, "#fffdd52f");
    function tree(x, y, h) {
      line(x, y, x - 9, y - h * 0.82, h * 0.055, "#352737");
      for (let j = 0; j < 48; j++) {
        let u = rand() - 0.5,
          v = rand();
        dot(
          x + u * h * 0.55,
          y - h * (0.55 + v * 0.39),
          h * (0.025 + rand() * 0.09),
          v > 0.75 ? "#878d4f99" : u < 0 ? "#263940cc" : "#445546d9"
        );
      }
    }
    for (let j = 0; j < 48; j++) tree(rand() * 1920, 726, 100 + rand() * 220);
    if (type === "vetro") {
      box(0, 654, 1920, 420, grad(655, 350, "#aabb51", "#455c38", "#22283a"));
      tree(599, 600, 376);
      tree(1432, 583, 319);
      box(110, 488, 1686, 177, ink);
      box(135, 503, 1040, 148, grad(500, 150, "#2e465a", "#a2babe", "#53604c"));
      for (let j = 0; j < 19; j++) {
        let x = 130 + j * 56;
        box(x, 502, 5, 150, ink);
        box(x + 5, 502, 3, 150, cream);
        box(x + 8, 509, 46, 130, rand() > 0.55 ? "#fff8b328" : "#15363444");
        line(x + 11, 530, x + 51, 514, 5, "#ffffff40");
      }
      box(1166, 459, 578, 194, grad(450, 220, "#fff3d2", "#b7afa0"));
      box(1147, 442, 611, 19, ink);
      for (let x = 1202; x < 1730; x += 89) {
        box(x, 490, 28, 139, ink);
        box(x + 3, 502, 18, 121, "#475266");
      }
      box(93, 470, 1090, 22, "#e6dec4");
      box(95, 489, 1083, 10, ink);
      box(92, 653, 1670, 8, cream);
      box(599, 491, 27, 166, "#c3baa9");
      box(127, 665, 1670, 22, "#14223877");
    } else if (type === "acqua") {
      c.drawImage(N.immagini.fiume, (-i % 5) * 36, -30, 2110, 1120);
      box(0, 0, 1920, 800, night ? "#18143993" : col + "27");
      for (let j = 0; j < 7; j++) {
        let x = 35 + j * 302;
        box(x, 617 + (i % 4) * 17, 42, 203, "#392a31");
        box(x, 617 + (i % 4) * 17, 42, 12, cream);
      }
    } else if (["bar", "garage", "studio", "neon"].includes(type)) {
      box(0, 0, 1920, 780, grad(0, 780, ink, "#282036", "#553d48"));
      for (let x = 25; x < 1900; x += 235) {
        box(x, 211, 205, 444, ink);
        box(x + 11, 224, 182, 415, grad(211, 420, col + "88", "#152237"));
        for (let y = 270; y < 634; y += 90) {
          if (type === "bar") {
            for (let z = 0; z < 7; z++) {
              let u = x + 18 + 24 * z,
                f = [cream, col, "#59a994"][(rand() * 3) | 0];
              box(u, y - 35, 13, 35, f);
              box(u + 4, y - 45, 5, 20, f);
              box(u, y - 25, 13, 12, ink);
            }
          }
          if (type === "studio") {
            for (let j = 0; j < 14; j++) box(x + 24, y - 35 + j * 4, rand() * 145, 2, cream);
          }
          if (type === "garage") {
            dot(x + 100, y + 13, 49, ink);
            dot(x + 100, y + 13, 25, "#807a78");
            dot(x + 100, y + 13, 17, ink);
          }
          box(x, y, 205, 9, ink);
        }
        if (type === "neon") {
          dot(x + 105, 410, 89, ink);
          dot(x + 105, 410, 76, col);
          dot(x + 105, 410, 70, ink);
          dot(x + 105, 410, 28, col);
        }
        c.shadowColor = col;
        c.shadowBlur = 0;
        box(x, 200, 207, 9, col);
        c.shadowBlur = 0;
      }
      box(0, 653, 1920, 118, ink);
      box(0, 652, 1920, 8, col);
    } else if (type === "via") {
      for (let x = -45; x < 1920; x += 300) {
        let y = 200 + rand() * 166;
        box(x, y, 299, 544, grad(y, 540, ["#dd8750", "#c17660", "#be925f"][(rand() * 3) | 0], "#452338"));
        box(x - 10, y, 320, 24, ink);
        for (let j = 0; j < 3; j++) {
          let b = x + 33 + 90 * j;
          box(b, y + 59, 56, 92, ink);
          box(b + 9, y + 66, 36, 75, cream);
          box(b + 22, y + 66, 6, 75, ink);
        }
        dot(x + 150, 646, 104, ink);
        box(x + 46, 645, 208, 120, ink);
        for (let j = 0; j < 10; j++) box(x + 15 + j * 27, 524, 27, 56, j % 2 ? cream : col);
      }
      if (i === 28) {
        box(460, 90, 176, 659, "#a96952");
        dot(548, 225, 58, cream);
        line(548, 225, 534, 186, 7, ink);
        line(548, 225, 572, 237, 7, ink);
      }
    } else if (type === "gru") {
      for (let x = 0; x < 1920; x += 155) {
        let y = 404 + rand() * 175;
        box(x, y, 145, 380, "#4c4150");
        for (let j = 0; j < 3; j++) box(x + 14 + j * 42, y + 23, 29, 178, ink);
      }
      let x = 325 + ((i * 103) % 940);
      box(x, 142, 36, 620, "#f4a338");
      box(x - 317, 209, 988, 32, "#ffba41");
      line(x, 143, x + 669, 208, 5, ink);
      line(x + 490, 242, x + 490, 487, 5, ink);
      box(x + 449, 487, 87, 45, ink);
    } else if (type === "sport") {
      for (let j = 0; j < 12; j++) {
        box(0, 390 + j * 28, 1920, 26, ink);
        for (let z = 0; z < 130; z++) dot(rand() * 1920, 399 + j * 28, 8, rand() < 0.5 ? col : cream);
      }
      for (let x of [276, 1644]) {
        box(x, 143, 16, 600, cream);
        for (let j = 0; j < 6; j++) dot(x - 77 + j * 34, 155, 15, "#fffff7");
      }
      box(0, 720, 1920, 360, "#358256");
      box(948, 720, 20, 355, cream);
    } else {
      box(0, 632, 1920, 444, grad(632, 444, "#d7b552", "#48633b", ink));
      if (type === "bosco") for (let j = 0; j < 19; j++) tree(rand() * 1920, 768, 270 + rand() * 467);
      else for (let j = -20; j <= 20; j++) line(880 + j * 18, 634, 960 + j * 264, 866, 17, "#85482b");
    }
    if (type !== "sport") {
      box(0, 776, 1920, 316, grad(776, 310, type === "vetro" ? "#b49b80" : "#806051", "#392f3d", ink));
      box(0, 776, 1920, 7, cream);
      for (let j = -9; j <= 9; j++) line(960 + 134 * j, 780, 960 + 240 * j, 1080, 3, "#17112689");
      for (let y of [809, 862, 949, 1070]) box(0, y, 1920, 4, "#19142099");
    }
    for (let j = 0; j < 11000; j++)
      box(
        rand() * 1920,
        rand() * 1080,
        1 + rand() * 9,
        rand() * 3,
        rand() > 0.5 ? "#ffffdf17" : "#11061917"
      );
    function wheel(x, y, r, spokes) {
      dot(x, y, r + 10, ink);
      dot(x, y, r, col);
      dot(x, y, r - 9, "#252039");
      for (let j = 0; j < spokes; j++)
        line(
          x,
          y,
          x + (r - 7) * Math.cos((j * 6.283) / spokes),
          y + (r - 7) * Math.sin((j * 6.283) / spokes),
          7,
          cream
        );
      dot(x, y, 19, col);
    }
    function barrel(x, y) {
      box(x - 65, y - 151, 130, 150, "#693520");
      for (let j = -59; j < 64; j += 18) box(x + j, y - 150, 13, 147, "#a85c2f");
      for (let z of [-136, -32]) box(x - 68, y + z, 137, 13, ink);
    }
    function lamp(x, y) {
      box(x - 5, y - 110, 10, 68, ink);
      c.shadowBlur = 0;
      c.shadowColor = col;
      dot(x, y, 51, col);
      box(x - 23, y - 54, 46, 11, ink);
      box(x - 23, y + 46, 46, 11, ink);
      c.shadowBlur = 0;
    }
    function flag(x, y) {
      line(x, y, x, y + 324, 9, ink);
      box(x + 4, y, 150, 95, col);
      box(x + 4, y + 31, 150, 28, cream);
    }
    function boxset(x, y) {
      for (let j = 0; j < 3; j++) {
        let u = x + (j % 2) * 121,
          v = y - 106 * (j === 2 ? 2 : 1);
        box(u, v, 116, 103, ink);
        box(u + 6, v + 6, 104, 91, "#9d6343");
        line(u + 6, v + 6, u + 108, v + 98, 11, "#db9a62");
        line(u + 108, v + 6, u + 6, v + 98, 11, "#db9a62");
      }
    }
    switch (i) {
      case 0:
        for (let z = 0; z < 13; z++) {
          line(0, 399 + z * 24, 358, 572 + z * 14, 4, cream);
          line(z * 29, 409 + z * 13, z * 29, 698 + z * 5, 3, cream);
        }
        break;
      case 1:
      case 15:
      case 39:
        for (let x = 60; x < 1860; x += 196) {
          box(x, 681, 143, 52, ink);
          for (let z = 0; z < 5; z++) line(x + 28 * z, 731, x + 28 * z + 23, 683, 13, col);
          box(x + 65, 731, 12, 51, ink);
        }
        if (i === 39) flag(1500, 456);
        break;
      case 2:
      case 27:
      case 30:
      case 37:
      case 13:
        for (let j = 0; j < 3 + (i % 3); j++) {
          let x = 69 + j * 313,
            y = 411 + 49 * (j % 2);
          box(x, y, 249, 207, ink);
          box(x + 10, y + 9, 229, 155, "#182639");
          if (i === 2) wheel(x + 125, y + 84, 59, 12);
          else for (let k = 0; k < 13; k++) box(x + 28, y + 24 + k * 10, rand() * 170 + 24, 4, col);
          box(x + 91, y + 206, 67, 91, ink);
        }
        break;
      case 3:
      case 23:
      case 29:
        for (let j = 0; j < 16; j++) {
          let x = rand() * 1700;
          for (let k = 0; k < rand() * 19; k++) {
            box(x, 756 - k * 9, 87, 9, "#a75620");
            box(x, 756 - k * 9, 81, 5, cream);
          }
        }
        break;
      case 4:
      case 17:
      case 24:
      case 26:
      case 42:
        wheel(171, 636, 122, 7 + (i % 6));
        wheel(1704, 636, 122, 9);
        if (i === 26) flag(1444, 433);
        break;
      case 5:
      case 8:
      case 22:
      case 47:
        for (let k = 0; k < 4; k++) barrel(94 + k * 151, 774);
        if (i === 8)
          for (let j = 0; j < 14; j++) {
            let x = 76 + 136 * j;
            box(x, 468, 11, 262, ink);
            dot(x, 489, 61, "#454739");
            dot(x, 535, 28, "#653357");
          }
        break;
      case 6:
      case 9:
      case 12:
      case 20:
      case 41:
        for (let x of [60, 1240]) {
          box(x, 640, 575, 43, "#b97241");
          box(x + 31, 683, 33, 90, ink);
          box(x + 495, 683, 33, 90, ink);
          for (let k = 0; k < 4; k++) {
            let u = x + 105 * k + 39;
            box(u, 568, 62, 71, cream);
            dot(u + 32, 599, 17, col);
            if (i === 9 || i === 12) {
              c.font = "bold 47px serif";
              c.fillStyle = ink;
              c.fillText(i === 12 ? "♣" : "♦", u + 9, 624);
            }
          }
        }
        break;
      case 7:
      case 44:
        for (let x of [174, 1530]) {
          flag(x, 438);
          if (i === 44) {
            box(x + 96, 327, 14, 442, cream);
            box(x + 247, 327, 14, 442, cream);
            box(x + 96, 508, 164, 12, cream);
          }
        }
        break;
      case 10:
      case 11:
      case 14:
      case 16:
      case 35:
        boxset(94, 764);
        boxset(1620, 764);
        if (i === 35)
          for (let j = 0; j < 41; j++) dot(1570 + rand() * 291, 589 + rand() * 130, 39, "#fff8ea");
        break;
      case 18:
      case 19:
      case 21:
      case 25:
      case 33:
      case 38:
      case 40:
      case 43:
      case 45:
      case 46:
        for (let j = 0; j < 11; j++) {
          let x = j * 184 + 34,
            y = 350 + 74 * Math.cos(j * 1.2 + i);
          lamp(x, y);
        }
        if (i === 45 || i === 25)
          for (let x of [18, 1575]) {
            box(x, 377, 322, 396, ink);
            wheel(x + 160, 635, 116, 6);
            wheel(x + 160, 441, 59, 4);
          }
        break;
      case 28:
        for (let x of [102, 1590]) {
          box(x, 288, 192, 468, "#b69069");
          box(x + 33, 315, 126, 184, ink);
          dot(x + 96, 413, 45, cream);
          box(x + 31, 447, 131, 22, cream);
        }
        break;
      case 31:
        wheel(1698, 567, 105, 4);
        flag(150, 410);
        break;
      case 32:
        for (let j = 0; j < 80; j++) box(rand() * 1920, rand() * 360 + 339, rand() * 683, 25, "#a8faff0c");
        break;
      case 34:
        for (let x = 0; x < 1920; x += 175) {
          box(x, 480, 23, 297, ink);
          box(x, 495, 175, 38, "#493b39");
          box(x + 47, 548, 93, 231, "#9de4ff78");
        }
        break;
    }
    if (type !== "vetro") {
      c.save();
      c.translate(960, 262);
      c.transform(1, 0, -0.12, 1, 0, 0);
      box(-327, -50, 654, 100, ink);
      box(-327, 45, 654, 5, col);
      c.textAlign = "center";
      c.font = "italic 900 47px Arial";
      c.fillStyle = cream;
      c.fillText(name.toUpperCase(), 0, 15, 601);
      c.restore();
    }
    box(0, 0, 1920, 1080, grad(0, 1080, "#08071de0", "#0c092317", "#0a0d2633", "#0806198f"));
    return a;
  }
  N.fondale = function (c, s, p) {
    if (s.scena[0] !== "c") return prev(c, s, p);
    let i = +s.scena.slice(1);
    if (last !== i) {
      cache = make(i);
      last = i;
    }
    c.drawImage(cache, -60 - (s.giocatori[0].x + s.giocatori[1].x - 1920) * 0.032, 0, 2040, 1080);
    for (let j = 0; j < 35; j++) {
      c.fillStyle = "#ffefab80";
      c.fillRect(
        (j * 251 + s.tick * 0.42) % 1920,
        340 + ((j * 71) % 423) + 20 * Math.sin(j + s.tick * 0.025),
        4,
        4
      );
    }
  };
})(NFC);
