// HYPER+ TOOLS sul telefono · palette di un'immagine (come HTPalette in Sources/HyperToolsFiles.swift): istogramma a 5 bit
// per canale su una copia ridotta a 256 px, k-means in CIELAB, fusione dei gruppi con ΔE76 < 8. Tutto sul telefono.
// PDF e conversioni di immagini restano sul Mac (servono i file del disco e le librerie di macOS).
(function (root) {
  "use strict";
  const HT = root.HT;
  const { F, Row, Output, Table, Format: FM, Drawing } = HT;

  function lab(r, g, b) {
    const lin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const R = lin(r), G = lin(g), B = lin(b);
    const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
    const Yv = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116);
    const fx = f(X), fy = f(Yv), fz = f(Z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  const d2 = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return x * x + y * y + z * z; };

  /// pixels: RGBA non premoltiplicati (getImageData), w × h della copia ridotta.
  HT.paletteExtract = function (pixels, w, h, ignoreWhite) {
    const bins = 32768;
    const cnt = new Float64Array(bins), sr = new Float64Array(bins), sg = new Float64Array(bins), sb = new Float64Array(bins);
    let used = 0, skipped = 0;
    for (let i = 0; i < w * h; i++) {
      const a = pixels[i * 4 + 3];
      if (a < 128) { skipped++; continue; }
      const r = pixels[i * 4], g = pixels[i * 4 + 1], b = pixels[i * 4 + 2];
      if (ignoreWhite && r >= 242 && g >= 242 && b >= 242) { skipped++; continue; }
      const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      cnt[k]++; sr[k] += r; sg[k] += g; sb[k] += b;
      used++;
    }
    const all = used + skipped;
    if (used === 0) return { colors: [], excluded: all > 0 ? skipped / all : 0 };
    const pts = [];
    for (let k = 0; k < bins; k++) {
      if (cnt[k] <= 0) continue;
      const c = [sr[k] / cnt[k], sg[k] / cnt[k], sb[k] / cnt[k]];
      pts.push({ rgb: c, lab: lab(c[0], c[1], c[2]), w: cnt[k] });
    }
    const K = Math.min(pts.length, 16);
    let heavy = pts[0];
    for (const p of pts) if (p.w > heavy.w) heavy = p;      // la prima cella più pesante
    const centers = [heavy.lab];
    const near = pts.map((p) => d2(p.lab, centers[0]));
    while (centers.length < K) {
      let best = -1, bi = 0;
      pts.forEach((q, i) => { const s = near[i] * q.w; if (s > best) { best = s; bi = i; } });
      if (best <= 0) break;
      centers.push(pts[bi].lab);
      for (let i = 0; i < pts.length; i++) near[i] = Math.min(near[i], d2(pts[i].lab, pts[bi].lab));
    }
    const assign = new Array(pts.length).fill(0);
    for (let it = 0; it < 24; it++) {
      let changed = false;
      pts.forEach((q, i) => {
        let bj = 0, bd = Number.MAX_VALUE;
        centers.forEach((c, j) => { const dd = d2(q.lab, c); if (dd < bd) { bd = dd; bj = j; } });
        if (assign[i] !== bj) { assign[i] = bj; changed = true; }
      });
      const acc = centers.map(() => [0, 0, 0, 0]);
      pts.forEach((q, i) => { const a = acc[assign[i]]; a[0] += q.lab[0] * q.w; a[1] += q.lab[1] * q.w; a[2] += q.lab[2] * q.w; a[3] += q.w; });
      centers.forEach((_, j) => { if (acc[j][3] > 0) centers[j] = [acc[j][0] / acc[j][3], acc[j][1] / acc[j][3], acc[j][2] / acc[j][3]]; });
      if (!changed) break;
    }
    let groups = centers.map(() => ({ lab: [0, 0, 0], r: 0, g: 0, b: 0, w: 0 }));
    pts.forEach((q, i) => { const g = groups[assign[i]]; g.r += q.rgb[0] * q.w; g.g += q.rgb[1] * q.w; g.b += q.rgb[2] * q.w; g.w += q.w; });
    groups = groups.filter((g) => g.w > 0).map((g) => { const x = { r: g.r / g.w, g: g.g / g.w, b: g.b / g.w, w: g.w }; x.lab = lab(x.r, x.g, x.b); return x; });
    let merged = true;
    while (merged && groups.length > 1) {
      merged = false;
      let bi = 0, bj = 0, bd = Number.MAX_VALUE;
      for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) { const dd = d2(groups[i].lab, groups[j].lab); if (dd < bd) { bd = dd; bi = i; bj = j; } }
      if (bd < 64) {
        const a = groups[bi], b = groups[bj], W = a.w + b.w;
        const m = { r: (a.r * a.w + b.r * b.w) / W, g: (a.g * a.w + b.g * b.w) / W, b: (a.b * a.w + b.b * b.w) / W, w: W };
        m.lab = lab(m.r, m.g, m.b);
        groups[bi] = m;
        groups.splice(bj, 1);
        merged = true;
      }
    }
    const colors = groups.slice().sort((x, y) => y.w - x.w).map((g) => ({ rgb: { r: g.r, g: g.g, b: g.b }, share: g.w / used }));
    return { colors, excluded: all > 0 ? skipped / all : 0 };
  };

  HT.modules.push({
    id: "palette", title: "Palette di un'immagine", category: "Grafica e stampa",
    summary: "I colori principali di un'immagine con la percentuale di superficie che occupano: HEX, RGB e campioni.",
    synonyms: ["palette", "colori principali", "colori dominanti", "percentuale", "estrai colori", "campionario", "moodboard",
      "foto", "render", "immagine", "tavolozza", "cartella colori"],
    fields: [
      F("files", "Immagine", "files", { section: "Immagine" }),
      F("n", "Quanti colori", "count", { initial: "5", section: "Opzioni", presets: ["3", "5", "8"] }),
      F("bg", "Ignora lo sfondo bianco", "toggle", { help: "Esclude i bianchi quasi puri (fondi di loghi, scontorni, tavole).", section: "Opzioni" })],
    solve(inp) {
      const o = Output();
      const img = inp.images && inp.images.files;
      if (!img) { o.missing = ["un'immagine (dalla libreria o dalla fotocamera)"]; return o; }
      const n = inp.i("n") != null ? inp.i("n") : 5;
      if (!(n >= 1 && n <= 12)) { o.error = "i colori vanno da 1 a 12"; return o; }
      if (img.error) { o.error = img.name + ": non è un'immagine leggibile"; return o; }
      const r = HT.paletteExtract(img.pixels, img.w, img.h, inp.f("bg"));
      if (!r.colors.length) { o.error = "nessun pixel utile: l'immagine è trasparente" + (inp.f("bg") ? " o tutta bianca" : ""); return o; }
      const top = r.colors.slice(0, n);
      const rest = Math.max(0, 1 - top.reduce((t, c) => t + c.share, 0));
      const rows = [];
      top.forEach((c, i) => {
        const hex = HT.Colors.hexText(c.rgb);
        o.results.push(Row((i + 1) + "°", hex + "   " + FM.num(c.share * 100, 1) + " %", i === 0));
        rows.push([String(i + 1), hex, HT.iround(c.rgb.r) + ", " + HT.iround(c.rgb.g) + ", " + HT.iround(c.rgb.b), FM.num(c.share * 100, 1) + " %"]);
      });
      if (rest >= 0.0005) {
        o.results.push(Row("Altri colori", FM.num(rest * 100, 1) + " %"));
        rows.push(["", "altri", "", FM.num(rest * 100, 1) + " %"]);
      }
      o.table = Table("Palette", ["#", "HEX", "RGB", "Superficie"], rows, rows.map(() => true), null);
      o.table.swatches = top.map((c) => HT.Colors.hexText(c.rgb));
      if (r.colors.length < n) o.warnings.push("l'immagine ha solo " + r.colors.length + " colori distinguibili");
      if (rest > 0.3) o.warnings.push("immagine molto varia: i primi " + top.length + " colori coprono il " + FM.num((1 - rest) * 100, 0) + " % della superficie");
      if (r.excluded > 0.0005) o.details.push(Row("Escluso (trasparente" + (inp.f("bg") ? " o bianco" : "") + ")", FM.num(r.excluded * 100, 1) + " % dell'immagine"));
      o.details.push(Row("Immagine", FM.int(img.px[0]) + " × " + FM.int(img.px[1]) + " px"));
      const d = new Drawing();
      d.caption = "Palette (sRGB) · superficie";
      d.palette = top.map((c) => ({ rgb: [c.rgb.r / 255, c.rgb.g / 255, c.rgb.b / 255], share: c.share, text: HT.Colors.hexText(c.rgb) }));
      if (rest >= 0.005) d.palette.push({ rgb: null, share: rest, text: "altri" });
      o.drawings = [d];
      o.assumptions = ["analisi su una copia ridotta (lato 256 px) convertita in sRGB: l'originale non si tocca e non esce dal telefono",
        "percentuali di superficie occupata, non di importanza visiva",
        "colori molto simili riuniti in uno solo (differenza ΔE < 8)", "zone trasparenti escluse"];
      o.warnings.push("HEX e RGB sono sRGB: nessuna corrispondenza RAL, NCS o Pantone garantita");
      return o;
    },
  });
})(typeof self !== "undefined" ? self : globalThis);
