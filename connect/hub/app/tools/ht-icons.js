// HYPER+ TOOLS sul telefono · icone dell'elenco (come Sources/HyperToolsIcons.swift): piastrella colorata per categoria
// e pittogramma a tratto sottile su griglia 12 × 12, in SVG.
(function (root) {
  "use strict";
  const HT = root.HT;
  const TINT = { "Architettura": "#993c1d", "Urbanistica ed edilizia": "#185fa5", "Energia e impianti": "#ba7517",
    "Geometria e materiali": "#1d9e75", "Economia": "#639922", "Grafica e stampa": "#7f77dd" };
  HT.tint = (cat) => TINT[cat] || "#378add";
  const f2 = (v) => (Math.round(v * 100) / 100).toString();

  HT.iconSVG = function (m, size = 34) {
    const col = HT.tint(m.category);
    const out = [];
    const sw = 1.15;
    const st = (extra) => ' fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || "");
    const P = (p) => f2(p[0]) + " " + f2(p[1]);
    const line = (pts, o = {}) => {
      out.push('<path d="M' + pts.map(P).join(" L") + (o.close ? " Z" : "") + '"' + st(o.dashed ? ' stroke-dasharray="1.6 1.6"' : "") + "/>");
    };
    const fillPoly = (pts) => out.push('<path d="M' + pts.map(P).join(" L") + ' Z" fill="' + col + '"/>');
    const rect = (x, y, w, h, o = {}) => {
      const r = o.radius ? ' rx="' + o.radius + '"' : "";
      out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + r + (o.fill ? ' fill="' + col + '"' : st()) + "/>");
    };
    const circle = (x, y, r, o = {}) => out.push('<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (o.fill ? ' fill="' + col + '"' : st()) + "/>");
    const curve = (from, segs, o = {}) => {
      let d = "M" + P(from);
      for (const s of segs) d += " C" + P(s[1]) + " " + P(s[2]) + " " + P(s[0]);
      if (o.close) d += " Z";
      out.push('<path d="' + d + '"' + (o.fill ? ' fill="' + col + '"' : st()) + "/>");
    };
    const text = (s, size) => out.push('<text x="6" y="6" text-anchor="middle" dominant-baseline="central" font-size="' + size +
      '" font-weight="600" fill="' + col + '" font-family="-apple-system, Helvetica, sans-serif">' + s + "</text>");
    const arrowHead = (tip, dx, dy) => line([[tip[0] - 2.4 * dx + 2.4 * dy, tip[1] - 2.4 * dy - 2.4 * dx], tip, [tip[0] - 2.4 * dx - 2.4 * dy, tip[1] - 2.4 * dy + 2.4 * dx]]);
    const document = () => { line([[2, 0.5], [8, 0.5], [10.5, 3], [10.5, 11.5], [2, 11.5]], { close: true }); line([[8, 0.5], [8, 3], [10.5, 3]]); };
    const window = () => { rect(1.5, 0.5, 9, 11); line([[6, 0.5], [6, 11.5]]); line([[1.5, 6], [10.5, 6]]); };
    const pie = () => { circle(6, 6, 5.3); line([[6, 0.7], [6, 6], [10.6, 8.6]]); };
    const drop = () => curve([6, 0.8], [[[9.6, 7.6], [7.3, 3], [9.6, 5.2]], [[6, 11.3], [9.6, 9.8], [8, 11.3]],
      [[2.4, 7.6], [4, 11.3], [2.4, 9.8]], [[6, 0.8], [2.4, 5.2], [4.7, 3]]], { close: true });
    switch (m.id) {
      case "pendenze": line([[0.8, 11], [11.2, 11], [11.2, 2.5]], {close: true});
        break;
      case "scale": line([[0.5, 11.5], [0.5, 9], [3.5, 9], [3.5, 6.5], [6.5, 6.5], [6.5, 4], [9.5, 4], [9.5, 1.5], [11.5, 1.5]]);
        break;
      case "blondel": line([[0.5, 11.5], [0.5, 6], [6, 6], [6, 0.5], [11.5, 0.5]]); line([[0.5, 6], [6, 0.5]], {dashed: true});
        break;
      case "rampe": line([[0.5, 10.5], [7.5, 4.5], [11.5, 4.5]]); line([[0.5, 10.5], [11.5, 10.5]], {dashed: true});
        break;
      case "tetti": line([[0.5, 6.5], [6, 1.2], [11.5, 6.5]]); line([[2.2, 5], [2.2, 11.5], [9.8, 11.5], [9.8, 5]]);
        break;
      case "sottotetti": line([[0.5, 10], [6, 2.5], [11.5, 10]]); line([[1.5, 10], [10.5, 10]]); line([[6, 2.5], [6, 10]], {dashed: true});
        break;
      case "parapetti": line([[0.5, 2.5], [11.5, 2.5]]); line([[0.5, 11.5], [11.5, 11.5]]);
        for (const x of [1.5, 4.5, 7.5, 10.5]) { line([[x, 2.5], [x, 11.5]]) }
        break;
      case "ergonomia": line([[3, 0.8], [3, 11.5]]); line([[3, 7], [10, 7], [10, 11.5]]);
        break;
      case "pixel": rect(0.8, 0.8, 10.4, 10.4); line([[4.27, 0.8], [4.27, 11.2]]); line([[7.73, 0.8], [7.73, 11.2]]);
        line([[0.8, 4.27], [11.2, 4.27]]); line([[0.8, 7.73], [11.2, 7.73]]); rect(4.27, 4.27, 3.46, 3.46, {fill: true});
        break;
      case "stampa": rect(0.5, 3.5, 11, 5);
        [2.2, 4.1, 6, 7.9, 9.8].forEach((x, i) => line([[x, 3.5], [x, i % 2 === 0 ? 6.3 : 5.2]]));
        break;
      case "ingrandimento": circle(5, 5, 3.9); line([[7.8, 7.8], [11.3, 11.3]]);
        break;
      case "colori": circle(4.3, 4.6, 3.2); circle(7.7, 4.6, 3.2); circle(6, 7.6, 3.2);
        break;
      case "palette": circle(6, 6, 5.4); circle(3.8, 4, 1, {fill: true}); circle(6.8, 3.1, 1, {fill: true}); circle(9, 5.8, 1, {fill: true}); circle(4.2, 8.2, 1.3);
        break;
      case "proporzioni": rect(0.5, 2.5, 11, 7); line([[0.5, 9.5], [11.5, 2.5]]);
        break;
      case "tipografia": text("Aa", 9);
        break;
      case "formati": rect(0.5, 3, 7, 8.5); line([[3, 3], [3, 0.5], [11.5, 0.5], [11.5, 9], [7.5, 9]]);
        break;
      case "distanza": curve([0.5, 6], [[[11.5, 6], [3.5, 1.2], [8.5, 1.2]], [[0.5, 6], [8.5, 10.8], [3.5, 10.8]]], {close: true}); circle(6, 6, 1.8, {fill: true});
        break;
      case "schermi": rect(0.5, 1, 11, 7.5, {radius: 0.8}); line([[6, 8.5], [6, 10.8]]); line([[3.5, 11.2], [8.5, 11.2]]);
        break;
      case "video": rect(0.5, 2, 11, 8, {radius: 1}); fillPoly([[4.6, 4], [4.6, 8], [8.2, 6]]);
        break;
      case "carta": document();
        break;
      case "colonne": rect(0.5, 1, 3, 10); rect(4.5, 1, 3, 10); rect(8.5, 1, 3, 10);
        break;
      case "indici": rect(2, 0.8, 8, 10.7);
        for (const y of [2.8, 5.3, 7.8]) { rect(3.6, y, 1.6, 1.4, {fill: true}); rect(6.8, y, 1.6, 1.4, {fill: true}) }
        break;
      case "standard": rect(0.8, 0.8, 10.4, 10.4, {radius: 2.2}); text("P", 8);
        break;
      case "bilancio": case "riparto": pie();
        break;
      case "rai": rect(5, 0.5, 6.5, 11); line([[8.25, 0.5], [8.25, 11.5]]); line([[0.5, 2.5], [3.5, 4.3]]); line([[0.5, 6], [3.5, 6.4]]); line([[0.5, 9.5], [3.5, 8.5]]);
        break;
      case "serramenti": window();
        break;
      case "idraulica": drop();
        break;
      case "pioggia": rect(0.8, 1.2, 10.4, 5.4, {radius: 2.7});
        for (const x of [3.2, 6.2, 9.2]) { line([[x, 8.6], [x - 0.7, 11.3]]) }
        break;
      case "geometria": circle(4, 7.6, 3.6); line([[5.8, 11.2], [11.5, 11.2], [8.6, 1]], {close: true});
        break;
      case "solidi": rect(0.5, 3.5, 8, 8); line([[0.5, 3.5], [3.5, 0.5], [11.5, 0.5], [8.5, 3.5]]); line([[11.5, 0.5], [11.5, 8.5], [8.5, 11.5]]);
        break;
      case "materiali": rect(0.5, 2, 11, 8); line([[0.5, 6], [11.5, 6]]); line([[6, 2], [6, 6]]); line([[3.3, 6], [3.3, 10]]); line([[8.7, 6], [8.7, 10]]);
        break;
      case "sterri": curve([0.5, 7.5], [[[11.5, 5.5], [4, 1.5], [7.5, 11.5]]]); line([[0.5, 7.5], [11.5, 7.5]], {dashed: true});
        break;
      case "livellazione": line([[0.5, 10], [11.5, 10]]); line([[3.8, 4], [8.2, 4], [6, 8.2]], {close: true}); line([[6, 0.8], [6, 4]]);
        break;
      case "piastrelle": rect(0.5, 0.5, 11, 11); line([[6, 0.5], [6, 11.5]]); line([[0.5, 6], [11.5, 6]]); rect(0.5, 0.5, 5.5, 5.5, {fill: true});
        break;
      case "economia": text("€", 10);
        break;
      case "contributo": circle(6, 6, 5.4); text("€", 7);
        break;
      case "valorecatastale": line([[0.6, 6.2], [6, 1], [11.4, 6.2]]); line([[2.3, 4.8], [2.3, 11.5], [9.7, 11.5], [9.7, 4.8]]); rect(4.9, 7.8, 2.2, 3.7);
        break;
      case "parcella": document(); for (const y of [4.8, 7, 9.2]) { line([[4, y], [8.5, y]]) }
        break;
      case "date": rect(0.5, 2, 11, 9.5, {radius: 1}); line([[0.5, 5], [11.5, 5]]); line([[3.5, 0.5], [3.5, 3.3]]); line([[8.5, 0.5], [8.5, 3.3]]); rect(7, 7, 2.2, 2.2, {fill: true});
        break;
      case "conversioni": line([[1, 4], [11, 4]]); arrowHead([11, 4], 1, 0); line([[11, 8.5], [1, 8.5]]); arrowHead([1, 8.5], -1, 0);
        break;
      case "tolleranze": text("±", 10);
        break;
      case "catastale": rect(0.5, 0.5, 11, 11); line([[6, 0.5], [6, 4.5]]); line([[6, 7], [6, 11.5]]); line([[6, 7], [11.5, 7]]);
        break;
      case "accessibilita": circle(5, 8.2, 3.3); circle(5.6, 1.6, 1.2, {fill: true}); line([[5.6, 3.6], [5.6, 6.6], [9, 6.6], [10.8, 10.8]]);
        break;
      case "distanze": rect(0.5, 3, 3, 8.5); rect(8.5, 3, 3, 8.5); line([[4.3, 7], [7.7, 7]]); arrowHead([7.7, 7], 1, 0); arrowHead([4.3, 7], -1, 0);
        break;
      case "superficiret": rect(0.5, 0.5, 11, 11); line([[0.5, 6], [6, 0.5]]); line([[0.5, 11.5], [11.5, 0.5]]); line([[6, 11.5], [11.5, 6]]);
        break;
      case "requisiti": line([[0.5, 3], [2, 4.5], [4.5, 1.5]]); line([[6.3, 3], [11.5, 3]]); line([[0.5, 8.8], [2, 10.3], [4.5, 7.3]]); line([[6.3, 8.8], [11.5, 8.8]]);
        break;
      case "trasmittanza": rect(0.5, 0.5, 11, 11); line([[4, 0.5], [4, 11.5]]); line([[7.5, 0.5], [7.5, 11.5]]); rect(4, 0.5, 3.5, 11, {fill: true});
        break;
      case "luce": circle(6, 4.8, 4); line([[4.4, 9.6], [7.6, 9.6]]); line([[4.9, 11.4], [7.1, 11.4]]);
        break;
      case "fotovoltaico": circle(6, 6, 2.5);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line([[6 + 3.9 * Math.cos(a), 6 + 3.9 * Math.sin(a)], [6 + 5.6 * Math.cos(a), 6 + 5.6 * Math.sin(a)]]); }
        break;
      case "ricambi":
        for (const y of [2.5, 6, 9.5]) { curve([0.5, y], [[[11.5, y], [4, y - 2.6], [8, y + 2.6]]]) }
        break;
      case "pdf": document(); rect(0.5, 6.4, 8, 3.6, {fill: true});
        break;
      case "immagini": rect(0.5, 1.5, 11, 9, {radius: 1}); line([[1, 10], [4.5, 5.8], [7, 8.3], [8.6, 6.8], [11, 9.5]]); circle(8.6, 4, 1.2, {fill: true});
        break;
      default: circle(6, 6, 4.5);
    }
    // piastrella: 20 unità, pittogramma nel riquadro interno (margine 20 %)
    return '<svg class="ti" width="' + size + '" height="' + size + '" viewBox="0 0 20 20" aria-hidden="true">' +
      '<rect x="0.5" y="0.5" width="19" height="19" rx="5.2" fill="' + col + '" fill-opacity=".13"/>' +
      '<g transform="translate(4 4) scale(1)">' + out.join("") + "</g></svg>";
  };
})(typeof self !== "undefined" ? self : globalThis);
