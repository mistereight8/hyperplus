// HYPER+ TOOLS sul telefono · moduli di Sources/HyperToolsCatalogC.swift (grafica e stampa).
(function (root) {
  "use strict";
  const HT = root.HT;
  const { F, Row, Output, Table, Format: FM, Pt, Drawing, Pixels } = HT;
  const add = (m) => { HT.modules.push(m); return m; };
  const or = (v, d) => (v != null ? v : d);

  const G = (name, px, list) => ({ name, px, list: list.map(([n, w, h]) => ({ name: n, w, h })) });
  const formatGroups = [
    G("Serie A (ISO 216)", false, [["A0", 841, 1189], ["A1", 594, 841], ["A2", 420, 594], ["A3", 297, 420], ["A4", 210, 297], ["A5", 148, 210], ["A6", 105, 148]]),
    G("Serie B (ISO 216)", false, [["B0", 1000, 1414], ["B1", 707, 1000], ["B2", 500, 707], ["B3", 353, 500], ["B4", 250, 353], ["B5", 176, 250], ["B6", 125, 176]]),
    G("Buste (ISO 269)", false, [["C3", 324, 458], ["C4", 229, 324], ["C5", 162, 229], ["C6", 114, 162], ["DL", 110, 220]]),
    G("Nord America", false, [["Letter", 215.9, 279.4], ["Legal", 215.9, 355.6], ["Tabloid", 279.4, 431.8], ["ANSI C", 431.8, 558.8], ["ANSI D", 558.8, 863.6], ["ANSI E", 863.6, 1117.6]]),
    G("Foto", false, [["10×15", 100, 150], ["13×18", 130, 180], ["15×20", 150, 200], ["20×30", 200, 300], ["30×40", 300, 400], ["30×45", 300, 450], ["40×60", 400, 600], ["50×70", 500, 700]]),
    G("Poster e manifesti", false, [["50×70", 500, 700], ["70×100", 700, 1000], ["100×140", 1000, 1400], ["140×200", 1400, 2000], ["Cartellone 6×3 m", 6000, 3000]]),
    G("Schermi e video", true, [["HD 720p", 1280, 720], ["Full HD", 1920, 1080], ["QHD", 2560, 1440], ["4K UHD", 3840, 2160], ["4K DCI", 4096, 2160], ["5K", 5120, 2880], ["8K UHD", 7680, 4320]]),
    G("Social", true, [["Post quadrato", 1080, 1080], ["Post verticale 4:5", 1080, 1350], ["Storie e reel 9:16", 1080, 1920], ["Link condiviso", 1200, 630], ["Miniatura video", 1280, 720], ["Copertina canale", 2560, 1440]]),
  ];
  const paperFormats = (() => {
    const seen = new Set(), out = [];
    for (const g of formatGroups) if (!g.px) for (const f of g.list) if (!seen.has(f.name)) { seen.add(f.name); out.push(f); }
    return out;
  })();
  const paper = (name) => paperFormats.find((f) => f.name === name) || null;
  const mm = (v, d = 1) => FM.num(v, d) + " mm";
  const gcd = (a, b) => { let x = Math.abs(a), y = Math.abs(b); while (y !== 0) { const t = x % y; x = y; y = t; } return x; };
  const isInt = (v) => v === HT.roundAway(v);

  // ---------- Proporzioni ----------
  const rapporti = [["16:9", 16, 9], ["4:3", 4, 3], ["3:2", 3, 2], ["5:4", 5, 4], ["1:1", 1, 1], ["21:9", 21, 9],
    ["Formato A (√2:1)", Math.sqrt(2), 1], ["Sezione aurea (1,618:1)", (1 + Math.sqrt(5)) / 2, 1]];
  const propModi = ["Altro lato da un rapporto", "Ridimensiona in proporzione", "Rapporto di una misura"];
  function rectDrawing(w, h, caption) {
    const d = new Drawing();
    d.caption = caption;
    const s = 100 / Math.max(w, h);
    const W = w * s, H = h * s;
    d.poly([Pt(0, 0), Pt(W, 0), Pt(W, H), Pt(0, H)], true, "strong");
    d.dim(Pt(0, 0), Pt(W, 0), -10, FM.num(w, 2));
    d.dim(Pt(W, 0), Pt(W, H), -10, FM.num(h, 2));
    return d;
  }
  add({
    id: "proporzioni", title: "Proporzioni", category: "Grafica e stampa",
    summary: "L'altro lato da un rapporto (16:9, formato A, sezione aurea…), ridimensionare in proporzione, riconoscere un rapporto.",
    synonyms: ["proporzione", "proporzioni", "rapporto", "aspect ratio", "16:9", "4:3", "sezione aurea", "radice di 2", "ridimensiona", "regola del tre", "ratio"],
    fields: [
      F("modo", "Calcolo", ["choice", propModi], { section: "Calcolo" }),
      F("rap", "Rapporto", ["choice", rapporti.map((r) => r[0]).concat(["Personalizzato"])], { section: "Rapporto", when: ["modo", [propModi[0]]] }),
      F("rw", "Rapporto: larghezza", ["number", ""], { section: "Rapporto", when: ["modo", [propModi[0]]] }),
      F("rh", "Rapporto: altezza", ["number", ""], { section: "Rapporto", when: ["modo", [propModi[0]]] }),
      F("lato", "Lato noto", ["choice", ["Larghezza", "Altezza"]], { section: "Misura", when: ["modo", [propModi[0]]] }),
      F("x", "Misura del lato noto", ["number", ""], { help: "Qualsiasi unità: il risultato è nella stessa", section: "Misura", when: ["modo", [propModi[0]]] }),
      F("w0", "Larghezza originale", ["number", ""], { section: "Misura", when: ["modo", [propModi[1], propModi[2]]] }),
      F("h0", "Altezza originale", ["number", ""], { section: "Misura", when: ["modo", [propModi[1], propModi[2]]] }),
      F("w1", "Nuova larghezza", ["number", ""], { help: "Oppure la nuova altezza", section: "Nuova misura", when: ["modo", [propModi[1]]] }),
      F("h1", "Nuova altezza", ["number", ""], { section: "Nuova misura", when: ["modo", [propModi[1]]] })],
    solve(inp) {
      const o = Output();
      let modo = propModi.indexOf(inp.c("modo")); if (modo < 0) modo = 0;
      if (modo === 0) {
        let rw, rh;
        const r = rapporti.find((x) => x[0] === inp.c("rap"));
        if (r) { rw = r[1]; rh = r[2]; }
        else if (inp.v("rw") != null && inp.v("rh") != null) { rw = inp.v("rw"); rh = inp.v("rh"); }
        else if (inp.c("rap") === "") { rw = 16; rh = 9; }
        else { o.missing = ["i due termini del rapporto"]; return o; }
        if (!(rw > 0 && rh > 0)) { o.error = "i termini del rapporto devono essere maggiori di zero"; return o; }
        const x = inp.v("x");
        if (x == null) { o.missing = ["misura del lato noto"]; return o; }
        if (!(x > 0)) { o.error = "la misura deve essere maggiore di zero"; return o; }
        const isW = inp.c("lato") !== "Altezza";
        const w = isW ? x : x * rw / rh, h = isW ? x * rh / rw : x;
        const gw = isW ? x : x * rh / rw, gh = isW ? x * rw / rh : x;
        o.results = [Row(isW ? "Altezza" : "Larghezza", FM.num(isW ? h : w), true), Row("Misura completa", FM.num(w) + " × " + FM.num(h)),
          Row("Con il rapporto invertito", FM.num(gw) + " × " + FM.num(gh))];
        o.formulas = ["altezza = larghezza · " + FM.num(rh, 4) + " / " + FM.num(rw, 4)];
        o.computed = { w, h };
        o.drawings = [rectDrawing(w, h, "Proporzione " + FM.num(rw, 3) + " : " + FM.num(rh, 3))];
      } else if (modo === 1) {
        const w0 = inp.v("w0"), h0 = inp.v("h0");
        if (w0 == null || h0 == null) { o.missing = ["larghezza e altezza originali"]; return o; }
        if (!(w0 > 0 && h0 > 0)) { o.error = "le misure devono essere maggiori di zero"; return o; }
        const w1 = inp.v("w1"), h1 = inp.v("h1");
        let w, h;
        if (w1 != null) { w = w1; h = w1 * h0 / w0; } else if (h1 != null) { h = h1; w = h1 * w0 / h0; } else { o.missing = ["la nuova larghezza o la nuova altezza"]; return o; }
        if (!(w > 0 && h > 0)) { o.error = "la nuova misura deve essere maggiore di zero"; return o; }
        if (w1 != null && h1 != null && Math.abs(w1 / h1 - w0 / h0) > 1e-6 * (w0 / h0)) {
          o.warnings.push("hai scritto entrambe le nuove misure: vale la larghezza, l'altezza in proporzione è " + FM.num(w1 * h0 / w0));
        }
        o.results = [Row(w1 != null ? "Nuova altezza" : "Nuova larghezza", FM.num(w1 != null ? h : w), true), Row("Nuova misura", FM.num(w) + " × " + FM.num(h)),
          Row("Fattore di scala", FM.num(w / w0 * 100, 2) + " %")];
        o.formulas = ["nuova altezza = nuova larghezza · altezza / larghezza"];
        o.computed = { w, h, pct: w / w0 * 100 };
      } else {
        const w0 = inp.v("w0"), h0 = inp.v("h0");
        if (w0 == null || h0 == null) { o.missing = ["larghezza e altezza"]; return o; }
        if (!(w0 > 0 && h0 > 0)) { o.error = "le misure devono essere maggiori di zero"; return o; }
        const r = w0 / h0;
        if (isInt(w0) && isInt(h0) && w0 < 1e9 && h0 < 1e9) {
          const g = gcd(HT.int(w0), HT.int(h0));
          o.results.push(Row("Rapporto esatto", Math.trunc(HT.int(w0) / g) + ":" + Math.trunc(HT.int(h0) / g)));
        }
        o.results.unshift(Row("Larghezza / altezza", FM.num(r, 4) + " : 1", true));
        const cands = rapporti.concat([["9:16", 9, 16], ["3:4", 3, 4], ["2:3", 2, 3], ["4:5", 4, 5], ["1:√2 (A verticale)", 1, Math.sqrt(2)]]);
        let best = null;
        for (const c of cands) if (best == null || Math.abs(c[1] / c[2] - r) < Math.abs(best[1] / best[2] - r)) best = c;
        const dev = (r / (best[1] / best[2]) - 1) * 100;
        o.results.push(Row("Rapporto standard più vicino", best[0] + (Math.abs(dev) < 0.05 ? " (esatto)" : " (scarto " + FM.num(dev, 2) + " %)")));
        o.computed.dev = dev;
        o.computed.r = r;
      }
      return o;
    },
  });

  // ---------- Ingrandimento e riduzione ----------
  const ingModi = ["Da formato a formato", "Da scala a scala", "Scala dopo una stampa in percentuale"];
  const scaleStd = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 25000];
  add({
    id: "ingrandimento", title: "Ingrandimento e riduzione", category: "Grafica e stampa",
    summary: "La percentuale per passare da un formato a un altro o da una scala a un'altra, e la scala dopo una stampa ridotta.",
    synonyms: ["ingrandimento", "riduzione", "percentuale", "fotocopia", "riduci", "ingrandisci", "a3 a4", "70,7", "141", "cambio scala", "zoom", "adatta"],
    fields: [
      F("modo", "Calcolo", ["choice", ingModi], { section: "Calcolo" }),
      F("da", "Formato di partenza", ["choice", paperFormats.map((f) => f.name)], { initial: "A3", section: "Formati", when: ["modo", [ingModi[0]]] }),
      F("a", "Formato di arrivo", ["choice", paperFormats.map((f) => f.name)], { initial: "A4", section: "Formati", when: ["modo", [ingModi[0]]] }),
      F("N1", "Scala di partenza 1:", ["number", ""], { initial: "100", section: "Scale", presets: ["20", "50", "100", "200", "500"], when: ["modo", [ingModi[1], ingModi[2]]] }),
      F("N2", "Scala voluta 1:", ["number", ""], { initial: "50", section: "Scale", presets: ["20", "50", "100", "200", "500"], when: ["modo", [ingModi[1]]] }),
      F("p", "Stampata al", ["number", "%"], { section: "Scale", presets: ["50", "70,7", "141,4", "200"], when: ["modo", [ingModi[2]]] })],
    solve(inp) {
      const o = Output();
      let modo = ingModi.indexOf(inp.c("modo")); if (modo < 0) modo = 0;
      if (modo === 0) {
        const f1 = paper(inp.c("da") === "" ? "A3" : inp.c("da")), f2 = paper(inp.c("a") === "" ? "A4" : inp.c("a"));
        if (!f1 || !f2) { o.missing = ["i due formati"]; return o; }
        const kw = f2.w / f1.w, kh = f2.h / f1.h;
        const k = Math.min(kw, kh);
        o.results = [Row("Percentuale (adatta, stesso orientamento)", FM.num(k * 100, 1) + " %", true),
          Row("Sulla larghezza / sull'altezza", FM.num(kw * 100, 1) + " % / " + FM.num(kh * 100, 1) + " %")];
        if (Math.abs(kw - kh) > 1e-3) o.warnings.push("proporzioni diverse: adattando avanzano " + FM.num(Math.abs(f2.w - f1.w * k) + Math.abs(f2.h - f1.h * k), 0) + " mm su un lato");
        o.formulas = ["percentuale = min(larghezza arrivo / partenza, altezza arrivo / partenza)"];
        o.assumptions = ["tra due formati A consecutivi: 70,7 % riducendo, 141,4 % ingrandendo (rapporto √2)"];
        o.computed = { k: k * 100 };
      } else if (modo === 1) {
        const n1 = inp.v("N1"), n2 = inp.v("N2");
        if (n1 == null || n2 == null) { o.missing = ["le due scale"]; return o; }
        if (!(n1 > 0 && n2 > 0)) { o.error = "le scale devono essere maggiori di zero"; return o; }
        const k = n1 / n2;
        o.results = [Row("Percentuale di stampa", FM.num(k * 100, 2) + " %", true),
          Row("Il foglio deve essere", k >= 1 ? FM.num(k, 3) + " volte più grande per lato" : FM.num(1 / k, 3) + " volte più piccolo per lato")];
        o.formulas = ["percentuale = N partenza / N voluta · 100"];
        o.computed = { k: k * 100 };
      } else {
        const n1 = inp.v("N1"), p = inp.v("p");
        if (n1 == null || p == null) { o.missing = ["scala originale e percentuale"]; return o; }
        if (!(n1 > 0 && p > 0)) { o.error = "scala e percentuale devono essere maggiori di zero"; return o; }
        const n = n1 * 100 / p;
        let std = null;
        for (const s of scaleStd) if (std == null || Math.abs(s - n) < Math.abs(std - n)) std = s;
        o.results = [Row("Scala del foglio stampato", "1:" + FM.num(n, isInt(n) ? 0 : 2), true)];
        if (Math.abs(std - n) / n > 1e-6) o.warnings.push("non è una scala standard (la più vicina è 1:" + FM.num(std, 0) + "): sulla tavola aggiungi la scala grafica");
        o.formulas = ["N stampata = N originale · 100 / percentuale"];
        o.computed = { N: n };
      }
      return o;
    },
  });

  // ---------- Tipografia ----------
  const mmPerPt = 25.4 / 72, mmPerDidot = 0.376065;
  const tipoUnita = [["punti (pt)", mmPerPt], ["mm", 1], ["pica (12 pt)", 12 * mmPerPt], ["pollici", 25.4], ["punti Didot", mmPerDidot], ["cicero (12 Didot)", 12 * mmPerDidot], ["Q (0,25 mm)", 0.25]];
  const tipoModi = ["Converti una misura", "Altezza del testo stampato", "Corpo per una distanza di lettura"];
  const caratteri = [["Helvetica, Arial", 0.717, 0.523], ["Futura", 0.70, 0.46], ["Times", 0.662, 0.448], ["Garamond", 0.65, 0.40], ["DIN", 0.70, 0.50]].map(([name, cap, x]) => ({ name, cap, x }));
  add({
    id: "tipografia", title: "Tipografia", category: "Grafica e stampa",
    summary: "Punti, mm, pica, Didot e pixel; quanto è alto un testo stampato; corpo minimo per una distanza di lettura.",
    synonyms: ["tipografia", "punti", "pt", "corpo", "carattere", "font", "pica", "didot", "cicero", "altezza testo", "leggibilita", "cartello", "segnaletica", "testo tavole"],
    fields: [
      F("modo", "Calcolo", ["choice", tipoModi], { section: "Calcolo" }),
      F("x", "Valore", ["number", ""], { section: "Misura", when: ["modo", [tipoModi[0]]] }),
      F("u", "Unità", ["choice", tipoUnita.map((u) => u[0]).concat(["pixel"])], { section: "Misura", when: ["modo", [tipoModi[0]]] }),
      F("ppi", "Risoluzione per i pixel", ["number", "ppi"], { initial: "72", section: "Misura", presets: ["72", "96", "150", "300"], when: ["modo", [tipoModi[0]]] }),
      F("pt", "Corpo", ["number", "pt"], { initial: "10", section: "Testo", presets: ["6", "8", "10", "12", "18", "24", "36", "72"], when: ["modo", [tipoModi[1]]] }),
      F("font", "Carattere", ["choice", caratteri.map((c) => c.name)], { section: "Testo", when: ["modo", [tipoModi[1], tipoModi[2]]] }),
      F("D", "Distanza di lettura", "length", { section: "Lettura", presets: ["0,5", "1", "3", "10", "30"], when: ["modo", [tipoModi[2]]] }),
      F("crit", "Criterio", ["choice", ["Cartelli e segnaletica (25 mm ogni 3 m)", "Lettura di testi (occhio della x a 0,2°)"]], { section: "Lettura", when: ["modo", [tipoModi[2]]] })],
    solve(inp) {
      const o = Output();
      let modo = tipoModi.indexOf(inp.c("modo")); if (modo < 0) modo = 0;
      const font = caratteri.find((c) => c.name === inp.c("font")) || caratteri[0];
      if (modo === 0) {
        const x = inp.v("x");
        if (x == null) { o.missing = ["valore"]; return o; }
        if (!(x >= 0)) { o.error = "il valore non può essere negativo"; return o; }
        const ppi = or(inp.v("ppi"), 72);
        if (!(ppi > 0)) { o.error = "la risoluzione deve essere maggiore di zero"; return o; }
        const u = inp.c("u") === "" ? tipoUnita[0][0] : inp.c("u");
        let mmv;
        if (u === "pixel") mmv = x / ppi * 25.4;
        else { const f = tipoUnita.find((t) => t[0] === u); if (!f) { o.error = "unità sconosciuta"; return o; } mmv = x * f[1]; }
        o.results = tipoUnita.map((t) => Row(t[0], FM.num(mmv / t[1], 3), t[0] === u));
        o.results.push(Row("pixel a " + FM.num(ppi, 0) + " ppi", FM.num(mmv / 25.4 * ppi, 1), u === "pixel"));
        o.assumptions = ["punto tipografico DTP = 1/72 di pollice = 0,3528 mm; punto Didot tradizionale = 0,3761 mm"];
        o.computed = { mm: mmv };
      } else if (modo === 1) {
        const pt = inp.v("pt");
        if (pt == null) { o.missing = ["corpo"]; return o; }
        if (!(pt > 0)) { o.error = "il corpo deve essere maggiore di zero"; return o; }
        const body = pt * mmPerPt;
        o.results = [Row("Altezza delle maiuscole", mm(body * font.cap, 2), true), Row("Occhio (altezza della x)", mm(body * font.x, 2)),
          Row("Corpo (riga senza interlinea)", mm(body, 2)), Row("Interlinea consigliata (120 %)", FM.num(pt * 1.2, 1) + " pt = " + mm(body * 1.2, 2))];
        o.assumptions = ["proporzioni medie di " + font.name + ": maiuscole " + FM.num(font.cap * 100, 0) + " % del corpo, x " + FM.num(font.x * 100, 0) + " %; variano un po' tra le versioni"];
        o.computed = { cap: body * font.cap };
      } else {
        const D = inp.v("D");
        if (D == null) { o.missing = ["distanza di lettura"]; return o; }
        if (!(D > 0)) { o.error = "la distanza deve essere maggiore di zero"; return o; }
        const segnal = !inp.c("crit").startsWith("Lettura");
        const cap = segnal ? D * 1000 / 120 : D * 1000 * Math.tan(0.2 * Math.PI / 180) / font.x * font.cap;
        const pt = cap / font.cap / mmPerPt;
        o.results = [Row("Maiuscole alte almeno", mm(cap, 1), true), Row("Corpo minimo (" + font.name + ")", FM.num(pt, 1) + " pt")];
        o.assumptions = segnal ? ["regola pratica della segnaletica: 25 mm di maiuscola ogni 3 m di distanza (1/120), per lettere ben contrastate",
          "per la segnaletica accessibile valgono le indicazioni specifiche del progetto: questo è un minimo di pratica"]
          : ["dimensione critica di lettura: occhio della x che sottende 0,2° (circa 3,5 mm a 1 m); sotto si legge con fatica"];
        o.computed = { cap, pt };
      }
      return o;
    },
  });

  // ---------- Formati ----------
  add({
    id: "formati", title: "Formati", category: "Grafica e stampa",
    summary: "Serie A, B, buste, americani, foto, poster, schermi e social: millimetri, pollici e pixel.",
    synonyms: ["formati", "formato", "a4", "a3", "b2", "buste", "letter", "foto", "poster", "manifesto", "70x100", "full hd", "4k", "instagram", "storie", "social", "schermo"],
    fields: [
      F("g", "Gruppo", ["choice", formatGroups.map((g) => g.name)], { section: "Formati" }),
      F("ppi", "Risoluzione per i pixel", ["number", "ppi"], { initial: "300", section: "Formati", presets: ["72", "150", "300"] })],
    solve(inp) {
      const o = Output();
      const g = formatGroups.find((x) => x.name === inp.c("g")) || formatGroups[0];
      const ppi = or(inp.v("ppi"), 300);
      if (!(ppi > 0)) { o.error = "la risoluzione deve essere maggiore di zero"; return o; }
      if (g.px) {
        o.table = Table(g.name, ["Formato", "Pixel", "Rapporto", "Stampa a " + FM.num(ppi, 0) + " ppi"], g.list.map((f) => {
          const gg = gcd(HT.int(f.w), HT.int(f.h));
          return [f.name, FM.int(HT.int(f.w)) + " × " + FM.int(HT.int(f.h)), Math.trunc(HT.int(f.w) / gg) + ":" + Math.trunc(HT.int(f.h) / gg),
            FM.num(f.w / ppi * 25.4, 0) + " × " + FM.num(f.h / ppi * 25.4, 0) + " mm"];
        }), g.list.map(() => true), null);
        o.assumptions = ["le misure dei social cambiano: verifica le indicazioni attuali della piattaforma"];
      } else {
        o.table = Table(g.name, ["Formato", "mm", "pollici", "Pixel a " + FM.num(ppi, 0) + " ppi"], g.list.map((f) => [f.name,
          FM.num(f.w, isInt(f.w) ? 0 : 1) + " × " + FM.num(f.h, isInt(f.h) ? 0 : 1), FM.num(f.w / 25.4, 2) + " × " + FM.num(f.h / 25.4, 2),
          FM.int(Pixels.round(f.w / 25.4 * ppi)) + " × " + FM.int(Pixels.round(f.h / 25.4 * ppi))]), g.list.map(() => true), null);
        o.assumptions = ["pixel arrotondati al più vicino; misure verticali (larghezza × altezza)"];
      }
      o.results = [Row("Formati", String(g.list.length), true)];
      return o;
    },
  });

  // ---------- Risoluzione e distanza di visione ----------
  const arcmin = Math.PI / 180 / 60;
  const distModi = ["Risoluzione per una distanza", "Distanza per una risoluzione"];
  add({
    id: "distanza", title: "Risoluzione e distanza di visione", category: "Grafica e stampa",
    summary: "Quanti ppi servono per un pannello o un banner visto da lontano, e i pixel del file.",
    synonyms: ["distanza di visione", "banner", "pannello", "cartellone", "cartello di cantiere", "ppi", "dpi", "risoluzione", "telo", "stampa grande", "mostra", "roll up"],
    fields: [
      F("modo", "Calcolo", ["choice", distModi], { section: "Calcolo" }),
      F("D", "Distanza di visione", "length", { section: "Dati", presets: ["0,5", "1", "2", "5", "10", "30"], when: ["modo", [distModi[0]]] }),
      F("ppi", "Risoluzione", ["number", "ppi"], { section: "Dati", presets: ["30", "72", "150", "300"], when: ["modo", [distModi[1]]] }),
      F("acu", "Vista", ["choice", ["Normale (1′ d'arco)", "Molto esigente (0,5′)"]], { section: "Dati" }),
      F("W", "Larghezza del pannello (facoltativa)", "length", { unit: "cm", section: "Pannello" }),
      F("H", "Altezza del pannello", "length", { unit: "cm", section: "Pannello" })],
    solve(inp) {
      const o = Output();
      const a = inp.c("acu").startsWith("Molto") ? arcmin / 2 : arcmin;
      let modo = distModi.indexOf(inp.c("modo")); if (modo < 0) modo = 0;
      let ppi;
      if (modo === 0) {
        const D = inp.v("D");
        if (D == null) { o.missing = ["distanza di visione"]; return o; }
        if (!(D > 0)) { o.error = "la distanza deve essere maggiore di zero"; return o; }
        ppi = 0.0254 / (D * Math.tan(a));
        o.results = [Row("Risoluzione sufficiente", FM.num(ppi, 0) + " ppi", true)];
        if (ppi < 300) o.results.push(Row("Oltre non serve", "più ppi non si vedono da " + FM.m(D)));
        o.formulas = ["ppi = 25,4 mm / (distanza · tan(angolo))"];
      } else {
        const p = inp.v("ppi");
        if (p == null) { o.missing = ["risoluzione"]; return o; }
        if (!(p > 0)) { o.error = "la risoluzione deve essere maggiore di zero"; return o; }
        ppi = p;
        const D = 0.0254 / (p * Math.tan(a));
        o.results = [Row("I pixel non si vedono oltre", FM.m(D), true)];
        o.formulas = ["distanza = 25,4 mm / (ppi · tan(angolo))"];
        o.computed.D = D;
      }
      o.computed.ppi = ppi;
      const W = inp.v("W"), H = inp.v("H");
      if (W != null && H != null && W > 0 && H > 0) {
        const wpx = Pixels.round(W / 0.0254 * ppi), hpx = Pixels.round(H / 0.0254 * ppi);
        o.results.push(Row("File per il pannello", FM.int(wpx) + " × " + FM.int(hpx) + " px"));
        o.results.push(Row("Peso non compresso (RGB 8 bit)", Pixels.bytesText(Pixels.memory(wpx, hpx, 3, 1))));
      }
      o.assumptions = ["acuità visiva normale: 1 minuto d'arco; con distanze diverse (una sala, un cantiere) vale la più corta"];
      return o;
    },
  });

  // ---------- Schermi ----------
  add({
    id: "schermi", title: "Schermi", category: "Grafica e stampa",
    summary: "Dalla diagonale a larghezza e altezza, ppi del monitor e distanza oltre cui i pixel non si vedono.",
    synonyms: ["schermo", "monitor", "televisore", "tv", "diagonale", "pollici", "ppi", "retina", "proiettore", "display"],
    fields: [
      F("d", "Diagonale", ["number", "pollici"], { section: "Schermo", presets: ["13,3", "24", "27", "32", "55", "65", "75"] }),
      F("wpx", "Pixel in larghezza", ["number", "px"], { section: "Schermo", presets: ["1920", "2560", "3840", "5120"] }),
      F("hpx", "Pixel in altezza", ["number", "px"], { section: "Schermo", presets: ["1080", "1440", "2160", "2880"] }),
      F("rap", "Rapporto (se mancano i pixel)", ["choice", ["16:9", "16:10", "21:9", "4:3", "3:2"]], { section: "Schermo" })],
    solve(inp) {
      const o = Output();
      const d = inp.v("d");
      if (d == null) { o.missing = ["diagonale"]; return o; }
      if (!(d > 0)) { o.error = "la diagonale deve essere maggiore di zero"; return o; }
      let rw, rh;
      const wpx = inp.v("wpx"), hpx = inp.v("hpx");
      if (wpx != null && hpx != null) {
        if (!(wpx > 0 && hpx > 0)) { o.error = "i pixel devono essere maggiori di zero"; return o; }
        rw = wpx; rh = hpx;
      } else {
        const p = (inp.c("rap") === "" ? "16:9" : inp.c("rap")).split(":").filter((x) => x !== "").map((x) => (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(x) ? Number(x) : null)).filter((x) => x != null);
        if (p.length !== 2) { o.error = "rapporto non valido"; return o; }
        rw = p[0]; rh = p[1];
      }
      const diag = Math.sqrt(rw * rw + rh * rh);
      const wcm = d * 2.54 * rw / diag, hcm = d * 2.54 * rh / diag;
      o.results = [Row("Larghezza × altezza", FM.num(wcm, 1) + " × " + FM.num(hcm, 1) + " cm", true)];
      o.computed = { w: wcm, h: hcm };
      if (wpx != null && hpx != null) {
        const ppi = wpx / (wcm / 2.54);
        const dist = 0.0254 / (ppi * Math.tan(arcmin));
        o.results.push(Row("Densità", FM.num(ppi, 0) + " ppi"), Row("Pixel invisibili oltre", FM.num(dist * 100, 0) + " cm"));
        o.computed.ppi = ppi;
      } else o.warnings.push("scrivi anche i pixel per avere ppi e distanza");
      o.formulas = ["larghezza = diagonale · rw / √(rw² + rh²)", "ppi = pixel in larghezza / larghezza in pollici"];
      o.assumptions = ["la diagonale dichiarata è quella dell'area visibile; la cornice non è compresa"];
      return o;
    },
  });

  // ---------- Peso dei video ----------
  const videoModi = ["Peso da durata e bitrate", "Bitrate per stare sotto un peso", "Durata massima per un peso"];
  add({
    id: "video", title: "Peso dei video", category: "Grafica e stampa",
    summary: "Peso da durata e bitrate, bitrate per un limite (email, WeTransfer), durata massima.",
    synonyms: ["video", "animazione", "render video", "bitrate", "mbps", "peso file", "mb", "gb", "wetransfer", "email", "durata", "mp4", "h264"],
    fields: [
      F("modo", "Calcolo", ["choice", videoModi], { section: "Calcolo" }),
      F("min", "Durata: minuti", ["number", "min"], { section: "Video", when: ["modo", [videoModi[0], videoModi[1]]] }),
      F("s", "Durata: secondi", ["number", "s"], { section: "Video", when: ["modo", [videoModi[0], videoModi[1]]] }),
      F("vb", "Bitrate video", ["number", "Mbit/s"], { section: "Video", presets: ["5", "8", "16", "35", "45"], when: ["modo", [videoModi[0], videoModi[2]]] }),
      F("ab", "Bitrate audio", ["number", "kbit/s"], { initial: "128", section: "Video", presets: ["0", "128", "192", "320"] }),
      F("lim", "Peso massimo", ["number", "MB"], { section: "Limite", presets: ["10", "25", "100", "2000"], when: ["modo", [videoModi[1], videoModi[2]]] })],
    solve(inp) {
      const o = Output();
      let modo = videoModi.indexOf(inp.c("modo")); if (modo < 0) modo = 0;
      const ab = or(inp.v("ab"), 128) * 1000;
      if (!(ab >= 0)) { o.error = "il bitrate audio non può essere negativo"; return o; }
      const t = or(inp.v("min"), 0) * 60 + or(inp.v("s"), 0);
      if (modo === 0) {
        if (!(t > 0)) { o.missing = ["durata"]; return o; }
        const vb = inp.v("vb");
        if (vb == null) { o.missing = ["bitrate video"]; return o; }
        if (!(vb > 0)) { o.error = "il bitrate deve essere maggiore di zero"; return o; }
        const bytes = (vb * 1e6 + ab) * t / 8;
        o.results = [Row("Peso", FM.num(bytes / 1e6, 1) + " MB", true), Row("Come lo mostra Windows", FM.num(bytes / 1048576, 1) + " MiB")];
        o.computed = { MB: bytes / 1e6 };
      } else if (modo === 1) {
        if (!(t > 0)) { o.missing = ["durata"]; return o; }
        const lim = inp.v("lim");
        if (lim == null) { o.missing = ["peso massimo"]; return o; }
        if (!(lim > 0)) { o.error = "il peso deve essere maggiore di zero"; return o; }
        const vb = (lim * 1e6 * 0.98 * 8 / t - ab) / 1e6;
        if (!(vb > 0)) { o.error = "con questa durata l'audio da solo supera il limite"; return o; }
        o.results = [Row("Bitrate video massimo", FM.num(vb, 2) + " Mbit/s", true)];
        if (vb < 2) o.warnings.push("sotto 2 Mbit/s un Full HD perde molta qualità: riduci la risoluzione o la durata");
        o.computed = { vb };
      } else {
        const vb = inp.v("vb"), lim = inp.v("lim");
        if (vb == null || lim == null) { o.missing = ["bitrate video e peso massimo"]; return o; }
        if (!(vb > 0 && lim > 0)) { o.error = "bitrate e peso devono essere maggiori di zero"; return o; }
        const secs = lim * 1e6 * 0.98 * 8 / (vb * 1e6 + ab);
        const si = HT.int(secs);
        o.results = [Row("Durata massima", Math.trunc(si / 60) + " min " + (si % 60) + " s", true)];
        o.computed = { s: secs };
      }
      o.formulas = ["peso (byte) = (bitrate video + bitrate audio) · durata / 8"];
      o.assumptions = ["MB = 1 000 000 byte; nei calcoli inversi il 2 % resta al contenitore (MP4)", "bitrate di pratica in H.264: Full HD 8 Mbit/s, 4K 35–45 Mbit/s"];
      return o;
    },
  });

  // ---------- Carta ----------
  const carte = [["Usomano, naturale (1,25 cm³/g)", 1.25], ["Patinata opaca (1,0)", 1.0], ["Patinata lucida (0,85)", 0.85], ["Cartoncino (1,3)", 1.3]];
  add({
    id: "carta", title: "Carta", category: "Grafica e stampa",
    summary: "Peso di N fogli di un formato, spessore indicativo dalla grammatura, peso del plico.",
    synonyms: ["carta", "grammatura", "g/m2", "grammi", "spessore", "risma", "peso", "spedizione", "plico", "fogli", "cartoncino"],
    fields: [
      F("gsm", "Grammatura", ["number", "g/m²"], { initial: "80", section: "Carta", presets: ["80", "90", "120", "170", "250", "300"] }),
      F("tipo", "Tipo (per lo spessore)", ["choice", carte.map((c) => c[0])], { section: "Carta" }),
      F("fmt", "Formato", ["choice", paperFormats.map((f) => f.name)], { initial: "A4", section: "Fogli" }),
      F("n", "Numero di fogli", "count", { initial: "500", section: "Fogli", presets: ["1", "10", "100", "500"] })],
    solve(inp) {
      const o = Output();
      const g = inp.v("gsm");
      if (g == null) { o.missing = ["grammatura"]; return o; }
      if (!(g > 0)) { o.error = "la grammatura deve essere maggiore di zero"; return o; }
      const f = paper(inp.c("fmt") === "" ? "A4" : inp.c("fmt")) || paperFormats[4];
      const n = Math.max(0, inp.i("n") != null ? inp.i("n") : 1);
      const bulk = (carte.find((c) => c[0] === inp.c("tipo")) || carte[0])[1];
      const area = f.w * f.h / 1e6;
      const sheet = g * area;
      const um = g * bulk;
      const tot = sheet * n;
      o.results = [Row("Peso di " + n + " fogli", tot >= 1000 ? FM.num(tot / 1000, 2) + " kg" : FM.num(tot, 1) + " g", true),
        Row("Un foglio " + f.name, FM.num(sheet, 2) + " g"), Row("Spessore di un foglio (indicativo)", FM.num(um / 1000, 3) + " mm"),
        Row("Spessore del plico", FM.num(um * n / 1000, 1) + " mm")];
      o.formulas = ["peso = grammatura · area", "spessore (µm) ≈ grammatura · volume specifico"];
      o.assumptions = ["il volume specifico cambia da carta a carta: lo spessore esatto è nella scheda del produttore"];
      o.computed = { g: sheet * n, um };
      return o;
    },
  });

  // ---------- Colonne e griglia ----------
  add({
    id: "colonne", title: "Colonne e griglia", category: "Grafica e stampa",
    summary: "Larghezza delle colonne e dei moduli da formato, margini, canalino; schema della griglia.",
    synonyms: ["colonne", "griglia", "impaginazione", "gabbia", "margini", "canalino", "gutter", "layout", "moduli", "impaginato", "tavola"],
    fields: [
      F("fmt", "Formato", ["choice", paperFormats.map((f) => f.name).concat(["Personalizzato"])], { initial: "A3", section: "Foglio" }),
      F("orient", "Orientamento", ["choice", ["Orizzontale", "Verticale"]], { section: "Foglio" }),
      F("W", "Larghezza (personalizzato)", ["number", "mm"], { section: "Foglio" }),
      F("H", "Altezza (personalizzato)", ["number", "mm"], { section: "Foglio" }),
      F("mt", "Margine superiore", ["number", "mm"], { initial: "15", section: "Margini" }),
      F("mb", "Margine inferiore", ["number", "mm"], { initial: "15", section: "Margini" }),
      F("ml", "Margine sinistro (interno)", ["number", "mm"], { initial: "20", section: "Margini" }),
      F("mr", "Margine destro (esterno)", ["number", "mm"], { initial: "15", section: "Margini" }),
      F("nc", "Colonne", "count", { initial: "6", section: "Griglia", presets: ["2", "3", "4", "6", "12"] }),
      F("nr", "Righe di moduli", "count", { initial: "1", section: "Griglia", presets: ["1", "2", "3", "4", "6"] }),
      F("g", "Canalino", ["number", "mm"], { initial: "5", section: "Griglia", presets: ["3", "4", "5", "8", "10"] })],
    solve(inp) {
      const o = Output();
      let W, H;
      if (inp.c("fmt") === "Personalizzato") {
        if (inp.v("W") == null || inp.v("H") == null) { o.missing = ["larghezza e altezza del foglio"]; return o; }
        W = inp.v("W"); H = inp.v("H");
      } else {
        const f = paper(inp.c("fmt") === "" ? "A3" : inp.c("fmt")) || paperFormats[3];
        const land = inp.c("orient") !== "Verticale";
        W = land ? f.h : f.w; H = land ? f.w : f.h;
      }
      const mt = or(inp.v("mt"), 0), mb = or(inp.v("mb"), 0), ml = or(inp.v("ml"), 0), mr = or(inp.v("mr"), 0);
      const nc = Math.max(1, or(inp.i("nc"), 1)), nr = Math.max(1, or(inp.i("nr"), 1)), g = or(inp.v("g"), 0);
      if (!(W > 0 && H > 0)) { o.error = "il foglio deve avere misure maggiori di zero"; return o; }
      if (![mt, mb, ml, mr, g].every((x) => x >= 0)) { o.error = "margini e canalino non possono essere negativi"; return o; }
      const uw = W - ml - mr, uh = H - mt - mb;
      const cw = (uw - (nc - 1) * g) / nc, rh = (uh - (nr - 1) * g) / nr;
      if (!(uw > 0 && uh > 0)) { o.error = "i margini sono più grandi del foglio"; return o; }
      if (!(cw > 0 && rh > 0)) { o.error = "troppe colonne o canalino troppo largo per lo spazio utile"; return o; }
      o.results = [Row("Colonna", mm(cw, 2), true), Row("Modulo (altezza)", mm(rh, 2)), Row("Area utile", mm(uw, 1) + " × " + mm(uh, 1)), Row("Foglio", mm(W, 0) + " × " + mm(H, 0))];
      const rows = [];
      for (let i = 0; i < nc; i++) { const x = ml + i * (cw + g); rows.push([String(i + 1), FM.num(x, 2), FM.num(x + cw, 2)]); }
      o.table = Table("Inizio delle colonne (da sinistra del foglio)", ["Colonna", "da mm", "a mm"], rows, rows.map(() => true), null);
      o.formulas = ["colonna = (larghezza utile − (colonne − 1) · canalino) / colonne"];
      o.computed = { cw, rh };
      const d = new Drawing();
      d.caption = "Griglia " + nc + " × " + nr;
      const s = 120 / Math.max(W, H);
      d.poly([Pt(0, 0), Pt(W * s, 0), Pt(W * s, H * s), Pt(0, H * s)], true, "strong");
      for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) {
        const x = (ml + i * (cw + g)) * s, y = (mb + j * (rh + g)) * s;
        d.poly([Pt(x, y), Pt(x + cw * s, y), Pt(x + cw * s, y + rh * s), Pt(x, y + rh * s)], true, "faint", true);
      }
      d.dim(Pt(ml * s, H * s), Pt((ml + cw) * s, H * s), 8, FM.num(cw, 1));
      o.drawings = [d];
      return o;
    },
  });
  HT.paperFormats = paperFormats;
})(typeof self !== "undefined" ? self : globalThis);
