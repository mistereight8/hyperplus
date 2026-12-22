// HYPER+ TOOLS sul telefono · schemi in SVG (come HTRender in Sources/HyperToolsDrawing.swift): linee fini,
// quote con tratti obliqui, incognite in vermiglio, campioni e palette.
(function (root) {
  "use strict";
  const HT = root.HT;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  // larghezza approssimata del testo (SF/Helvetica): serve per sfondi e margini
  const textW = (s, size) => Array.from(String(s)).length * size * 0.56;
  // colori dal tema con classi CSS (style.css): la CSP dell'app non ammette stili in linea
  function strokeAttr(s) {
    switch (s) {
      case "strong": return ' class="k-ink" stroke-width="1.5"';
      case "dashed": return ' class="k-mut" stroke-width="0.75" stroke-dasharray="5 3"';
      case "accent": return ' class="k-acc" stroke-width="1.25"';
      case "faint": return ' class="k-faint" stroke-width="0.6" stroke-dasharray="2 2"';
      default: return ' class="k-ink" stroke-width="0.75"';
    }
  }

  /// Un disegno in un riquadro W × H (coordinate SVG, y verso il basso). Le formule seguono HTRender con l'asse y ribaltato.
  function drawOne(d, W, H) {
    const out = [];
    const Y = (y) => H - y;                 // da coordinate con origine in basso a SVG
    const rect = { minX: 0, minY: 0, maxX: W, maxY: H, width: W, height: H };
    if (d.caption) out.push('<text x="2" y="' + f1(Y(H - 13) - 2) + '" class="cap">' + esc(d.caption.toUpperCase()) + "</text>");
    if (d.palette && d.palette.length) { palette(d.palette, rect, out, Y); return out.join(""); }
    if (d.swatch && d.swatch.length === 3) {
      const c = d.swatch.map((v) => Math.round(v * 255));
      out.push('<rect x="20" y="' + f1(Y(H - 26)) + '" width="' + f1(W - 40) + '" height="' + f1(H - 46) + '" fill="rgb(' + c.join(",") + ')" class="k-rule"/>');
      return out.join("");
    }
    // limiti senza spread (gli schemi con griglie fitte hanno moltissimi punti)
    let n = 0, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, first = null;
    const see = (p) => { n++; if (!first) first = p; if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y; };
    for (const p of d.polys) for (const q of p.pts) see(q);
    for (const q of d.dims) { see(q.a); see(q.b); }
    for (const l of d.labels) see(l.at);
    for (const a of d.arcs) see(a.center);
    if (!n) return out.join("");
    if (n === 1) see({ x: first.x + 1, y: first.y + 1 });
    if (maxX - minX < 1e-9) { minX -= 0.5; maxX += 0.5; }
    if (maxY - minY < 1e-9) { minY -= 0.5; maxY += 0.5; }
    const box = { x: 46, y: 34, w: Math.max(10, W - 92), h: Math.max(10, H - 34 - 26) };
    const s = Math.min(box.w / (maxX - minX), box.h / (maxY - minY));
    const ox = box.x + box.w / 2 - (minX + maxX) / 2 * s, oy = box.y + box.h / 2 - (minY + maxY) / 2 * s;
    const P = (p) => ({ x: ox + p.x * s, y: oy + p.y * s });
    const path = (ps, close) => "M" + ps.map((p) => f1(p.x) + " " + f1(Y(p.y))).join(" L") + (close ? " Z" : "");

    // sul telefono al massimo 4000 tratti: oltre non si distinguono e il disegno rallenterebbe la pagina
    const polys = d.polys.length > 4000 ? d.polys.slice(0, 4000) : d.polys;
    if (polys.length < d.polys.length) out.push('<text x="' + f1(W - 4) + '" y="' + f1(H - 4) + '" text-anchor="end" class="t mu" font-size="9">schema semplificato</text>');
    for (const p of polys) {
      if (!p.fill || p.pts.length < 3) continue;
      const cls = p.stroke === "accent" ? "f-acc" : "f-ink";
      const op = p.stroke === "solid" ? 1 : p.stroke === "accent" ? 0.14 : 0.06;
      out.push('<path d="' + path(p.pts.map(P), true) + '" class="' + cls + '" fill-opacity="' + op + '"/>');
    }
    for (const p of polys) {
      if (p.pts.length < 2 || p.stroke === "solid") continue;
      out.push('<path d="' + path(p.pts.map(P), p.closed) + '" fill="none"' + strokeAttr(p.stroke) + ' stroke-linecap="round" stroke-linejoin="round"/>');
    }
    for (const a of d.arcs) {
      const c = P(a.center), r = a.radiusPt;
      const lo = Math.min(a.from, a.to), hi = Math.max(a.from, a.to);
      const n = Math.max(2, Math.ceil((hi - lo) / 5));
      const arcPts = [];
      for (let i = 0; i <= n; i++) { const t = (lo + (hi - lo) * i / n) * Math.PI / 180; arcPts.push({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) }); }
      out.push('<path d="' + path(arcPts, false) + '" fill="none"' + strokeAttr(a.highlight ? "accent" : "thin") + ' stroke-linecap="round"/>');
      const mid = (a.from + a.to) / 2 * Math.PI / 180;
      const tx = c.x + (r + 6) * Math.cos(mid), ty = c.y + (r + 6) * Math.sin(mid);
      out.push('<text x="' + f1(tx) + '" y="' + f1(Y(ty)) + '" dominant-baseline="central" text-anchor="' + (Math.cos(mid) < -0.2 ? "end" : "start") +
        '" class="t' + (a.highlight ? " hi" : "") + '" font-size="9.5">' + esc(a.text) + "</text>");
    }
    for (const q of d.dims) dimension(q, P(q.a), P(q.b), out, Y);
    for (const l of d.labels) {
      if (!l.text) continue;
      const size = l.small ? 9 : 11;
      const p = P(l.at), w = textW(l.text, size);
      let x = p.x - w / 2;
      x = Math.min(Math.max(x, 2), W - w - 2);
      out.push('<text x="' + f1(x + w / 2) + '" y="' + f1(Y(p.y + 4)) + '" text-anchor="middle" class="t ' + (l.highlight ? "hi" : "mu") + '" font-size="' + size + '">' + esc(l.text) + "</text>");
    }
    return out.join("");
  }

  function dimension(q, a, b, out, Y) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len <= 0.5) return;
    const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    const off = q.offset, sg = off >= 0 ? 1 : -1;
    const a2 = { x: a.x + nx * off, y: a.y + ny * off }, b2 = { x: b.x + nx * off, y: b.y + ny * off };
    const col = q.highlight ? "k-acc" : "k-ink";
    const L = (p1, p2, w, c) => out.push('<line x1="' + f1(p1.x) + '" y1="' + f1(Y(p1.y)) + '" x2="' + f1(p2.x) + '" y2="' + f1(Y(p2.y)) + '" class="' + c + '" stroke-width="' + w + '"/>');
    L({ x: a.x + nx * 3 * sg, y: a.y + ny * 3 * sg }, { x: a2.x + nx * 3 * sg, y: a2.y + ny * 3 * sg }, 0.5, "k-mut");
    L({ x: b.x + nx * 3 * sg, y: b.y + ny * 3 * sg }, { x: b2.x + nx * 3 * sg, y: b2.y + ny * 3 * sg }, 0.5, "k-mut");
    L({ x: a2.x - ux * 4, y: a2.y - uy * 4 }, { x: b2.x + ux * 4, y: b2.y + uy * 4 }, 0.6, col);
    for (const p of [a2, b2]) {
      const tx = (ux + nx) * 3.5, ty = (uy + ny) * 3.5;
      L({ x: p.x - tx, y: p.y - ty }, { x: p.x + tx, y: p.y + ty }, 1.2, col);
    }
    let ang = Math.atan2(uy, ux);
    if (ang > Math.PI / 2 + 0.001) ang -= Math.PI; else if (ang <= -Math.PI / 2 + 0.001) ang += Math.PI;
    const size = 10, w = textW(q.text, size), h = 13;
    const mid = { x: (a2.x + b2.x) / 2, y: (a2.y + b2.y) / 2 };
    const upX = -Math.sin(ang), upY = Math.cos(ang);
    const above = (nx * sg * upX + ny * sg * upY) >= 0;
    // in SVG la rotazione è oraria: angolo con segno opposto; il testo sta sopra (o sotto) la linea di quota
    const deg = -ang * 180 / Math.PI;
    const yb = above ? -1.5 - h : 1.5;
    out.push('<g transform="translate(' + f1(mid.x) + " " + f1(Y(mid.y)) + ") rotate(" + f1(deg) + ')">' +
      '<rect x="' + f1(-w / 2 - 2) + '" y="' + f1(yb) + '" width="' + f1(w + 4) + '" height="' + h + '" class="f-paper" fill-opacity=".85"/>' +
      '<text x="0" y="' + f1(yb + h - 3) + '" text-anchor="middle" class="t' + (q.highlight ? " hi" : "") + '" font-size="' + size + '">' + esc(q.text) + "</text></g>");
  }

  function palette(chips, rect, out, Y) {
    const fill = (c) => (c.rgb && c.rgb.length === 3 ? "rgb(" + c.rgb.map((v) => Math.round(v * 255)).join(",") + ")" : "#8e8e93");
    const area = { x: rect.minX + 20, y: rect.minY + 14, w: Math.max(10, rect.width - 40), h: Math.max(10, rect.height - 38) };
    const stripH = Math.min(44, area.h * 0.32);
    const strip = { x: area.x, y: area.y + area.h - stripH, w: area.w, h: stripH };
    const total = Math.max(1e-9, chips.reduce((t, c) => t + c.share, 0));
    let x = strip.x;
    for (const c of chips) {
      const wd = strip.w * c.share / total;
      out.push('<rect x="' + f1(x) + '" y="' + f1(Y(strip.y + strip.h)) + '" width="' + f1(wd + 0.3) + '" height="' + f1(strip.h) + '" fill="' + fill(c) + '"' + (c.rgb ? "" : ' fill-opacity=".35"') + "/>");
      x += wd;
    }
    out.push('<rect x="' + f1(strip.x) + '" y="' + f1(Y(strip.y + strip.h)) + '" width="' + f1(strip.w) + '" height="' + f1(strip.h) + '" fill="none" class="k-rule"/>');
    const named = chips.filter((c) => c.rgb);
    if (!named.length) return;
    const gap = 10, below = strip.y - area.y - 14;
    const cw = (area.w - gap * (named.length - 1)) / named.length;
    const showHex = cw >= 58;
    const side = Math.max(8, Math.min(cw, below - (showHex ? 30 : 16)));
    named.forEach((c, i) => {
      const cx = area.x + i * (cw + gap);
      const sq = { x: cx + (cw - side) / 2, y: strip.y - 14 - side };
      out.push('<rect x="' + f1(sq.x) + '" y="' + f1(Y(sq.y + side)) + '" width="' + f1(side) + '" height="' + f1(side) + '" rx="4" fill="' + fill(c) + '" class="k-rule"/>');
      let y = sq.y - 11;
      const mx = sq.x + side / 2;
      if (showHex) { out.push('<text x="' + f1(mx) + '" y="' + f1(Y(y)) + '" text-anchor="middle" class="t" font-size="10"' + (i === 0 ? ' font-weight="600"' : "") + ">" + esc(c.text) + "</text>"); y -= 13; }
      out.push('<text x="' + f1(mx) + '" y="' + f1(Y(y)) + '" text-anchor="middle" class="t ' + (i === 0 ? "hi" : "mu") + '" font-size="9.5">' + esc(HT.Format.num(c.share * 100, 1) + " %") + "</text>");
    });
  }

  /// Tutti gli schemi uno sotto l'altro; larghezza del contenitore, altezza per disegno.
  HT.drawingsSVG = function (drawings, W, Hper) {
    if (!drawings || !drawings.length) return "";
    const gap = 10, H = Hper * drawings.length + gap * (drawings.length - 1);
    const parts = drawings.map((d, i) => '<g transform="translate(0 ' + (i * (Hper + gap)) + ')">' + drawOne(d, W, Hper) + "</g>");
    return '<svg class="draw" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img">' + parts.join("") + "</svg>";
  };
})(typeof self !== "undefined" ? self : globalThis);
