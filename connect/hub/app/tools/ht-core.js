// HYPER+ TOOLS sul telefono · motore di calcolo. Copia fedele di Sources/HyperToolsMath.swift e dei moduli Swift:
// stessi testi, stessi arrotondamenti (anche quello di printf sui casi a metà), stesse soglie. Funziona senza rete.
// Il controllo in CI (Tests/HyperTools/golden.swift + tools/check.js) confronta ogni modulo con il motore del Mac.
(function (root) {
  "use strict";
  const HT = root.HT || (root.HT = {});
  HT.engineVersion = "Hyper+ Tools motore 1.0";

  // ---------- Errori, risultati, tolleranze ----------
  const ok = (v) => ({ ok: true, v });
  const fail = (m) => ({ ok: false, e: m });
  HT.ok = ok; HT.fail = fail;

  const rel = 1e-9;
  const Tol = {
    rel,
    ceil: (x) => Math.trunc(Math.ceil(x - rel * Math.max(1, Math.abs(x)))),
    floor: (x) => Math.trunc(Math.floor(x + rel * Math.max(1, Math.abs(x)))),
    le: (a, b) => a <= b + rel * Math.max(1, Math.abs(b)),
    ge: (a, b) => a >= b - rel * Math.max(1, Math.abs(b)),
    eq: (a, b, r = 1e-6) => Math.abs(a - b) <= r * Math.max(1, Math.abs(a), Math.abs(b)),
  };
  HT.Tol = Tol;

  /// Arrotondamento di Swift .rounded(): metà lontano da zero (x + 0,5 esatto anche per 0,49999999999999994).
  HT.roundAway = (x) => {
    const a = Math.abs(x), f = Math.floor(a);
    const r = a - f >= 0.5 ? f + 1 : f;
    return r === 0 ? 0 : (x < 0 ? -r : r);
  };
  /// Int(x) di Swift: troncamento verso zero.
  HT.int = (x) => { const t = Math.trunc(x); return t === 0 ? 0 : t; };
  HT.iround = (x) => HT.int(HT.roundAway(x));

  // ---------- Testi come Foundation ----------
  /// trimmingCharacters(in: .whitespaces): spazi Unicode (Zs) e tabulazione
  HT.trimWS = (s) => String(s).replace(/^[\t\p{Zs}]+|[\t\p{Zs}]+$/gu, "");
  /// components(separatedBy: .newlines): ogni carattere di a capo separa (anche \r\n conta due volte)
  HT.splitNL = (s) => String(s).split(/[\n\u000B\u000C\r\u0085\u2028\u2029]/);

  // ---------- Lettura dei numeri ----------
  const isDigit = (c) => c >= "0" && c <= "9";
  const Num = {
    maxMagnitude: 1e9,
    parse(raw) {
      let s = String(raw == null ? "" : raw).trim();
      if (s === "") return { empty: true };
      if (s.startsWith("+")) s = s.slice(1);
      let neg = false;
      if (s.startsWith("-") || s.startsWith("\u2212")) { neg = true; s = s.slice(1); }
      if (s === "") return { invalid: "manca il numero" };
      const seps = Array.from(s).filter((c) => c === "," || c === ".").length;
      if (s.includes(",") && s.includes(".")) return { invalid: "separatori misti: usa solo la virgola (o il punto) per i decimali, senza migliaia" };
      if (seps > 1) return { invalid: "più di un separatore: scrivi i decimali con una sola virgola, senza migliaia" };
      if (!Array.from(s).every((c) => isDigit(c) || c === "," || c === ".")) return { invalid: "non è un numero" };
      if (s === "," || s === ".") return { invalid: "non è un numero" };
      const v = Number(s.replace(",", "."));
      if (!isFinite(v)) return { invalid: "non è un numero" };
      if (v > Num.maxMagnitude) return { invalid: "valore troppo grande" };
      return { value: neg ? -v : v };
    },
    length(raw, factor) {
      let s = String(raw == null ? "" : raw).trim().toLowerCase();
      if (s === "") return { empty: true };
      let f = factor;
      for (const [suf, k] of [["mm", 0.001], ["cm", 0.01], ["m", 1.0]]) {
        if (s.endsWith(suf)) { f = k; s = s.slice(0, -suf.length).trim(); break; }
      }
      const p = Num.parse(s);
      if ("value" in p) return { value: p.value * f };
      if (p.empty) return { invalid: "manca il numero" };
      return p;
    },
    slope(raw, percentDefault) {
      let s = String(raw == null ? "" : raw).trim().toLowerCase();
      if (s === "") return { empty: true };
      let pct = percentDefault;
      if (s.endsWith("%")) { pct = true; s = s.slice(0, -1); }
      else if (s.endsWith("°")) { pct = false; s = s.slice(0, -1); }
      else if (s.endsWith("gradi")) { pct = false; s = s.slice(0, -5); }
      const p = Num.parse(s.trim());
      if (!("value" in p)) { if (p.invalid) return p; return { invalid: "manca il numero" }; }
      const v = p.value;
      if (pct) return { value: Math.atan(v / 100) };
      if (!(Math.abs(v) <= 90)) return { invalid: "angolo oltre 90°" };
      return { value: v * Math.PI / 180 };
    },
  };
  HT.Num = Num;

  // ---------- Formato italiano (come printf: metà esatte al pari più vicino) ----------
  const big10 = [];
  const pow10 = (d) => big10[d] || (big10[d] = 10n ** BigInt(d));
  /// Testo con d decimali del valore binario esatto di v (come String(format: "%.df")). Senza segno.
  function fixedAbs(v, d) {
    if (v === 0) return d > 0 ? "0." + "0".repeat(d) : "0";
    const buf = new DataView(new ArrayBuffer(8));
    buf.setFloat64(0, v);
    const hi = buf.getUint32(0), lo = buf.getUint32(4);
    const expBits = (hi >>> 20) & 0x7ff;
    let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
    let e;
    if (expBits === 0) e = -1074; else { mant |= 1n << 52n; e = expBits - 1075; }
    let q;
    if (e >= 0) q = (mant << BigInt(e)) * pow10(d);
    else {
      const den = 1n << BigInt(-e);
      const n = mant * pow10(d);
      q = n / den;
      const r2 = (n % den) * 2n;
      if (r2 > den || (r2 === den && (q & 1n) === 1n)) q += 1n;
    }
    let s = q.toString();
    if (d === 0) return s;
    if (s.length <= d) s = "0".repeat(d - s.length + 1) + s;
    return s.slice(0, s.length - d) + "." + s.slice(s.length - d);
  }
  HT.fixedAbs = fixedAbs;

  const Format = {
    precision: 3,
    num(v, d) {
      if (!isFinite(v)) return isNaN(v) ? "—" : (v > 0 ? "∞" : "−∞");
      const dd = Math.max(0, Math.min(8, d == null ? Format.precision : d));
      let s = fixedAbs(Math.abs(v), dd);
      const neg = v < 0 || Object.is(v, -0);
      if (neg && /[1-9]/.test(s)) s = "\u2212" + s;
      return s.replace(".", ",");
    },
    int(v) {
      const s = String(Math.abs(v));
      let out = "";
      const rev = Array.from(s).reverse();
      rev.forEach((c, i) => { if (i > 0 && i % 3 === 0) out += "\u202F"; out += c; });
      return (v < 0 ? "\u2212" : "") + Array.from(out).reverse().join("");
    },
    m: (v) => Format.num(v) + " m",
    cm: (v) => Format.num(v * 100, Math.max(0, Format.precision - 1)) + " cm",
    m2: (v) => Format.num(v, Math.max(2, Format.precision - 1)) + " m²",
    m3: (v) => Format.num(v, Math.max(2, Format.precision - 1)) + " m³",
    deg: (rad) => Format.num(rad * 180 / Math.PI, Math.max(2, Format.precision)) + "°",
    pct(rad) {
      if (Math.abs(Math.abs(rad) - Math.PI / 2) < 1e-12) return "verticale";
      return Format.num(100 * Math.tan(rad), Math.max(2, Format.precision)) + "%";
    },
  };
  HT.Format = Format;

  // ---------- Schemi ----------
  const Pt = (x, y) => ({ x, y });
  HT.Pt = Pt;
  class Drawing {
    constructor() { this.caption = ""; this.polys = []; this.dims = []; this.labels = []; this.arcs = []; this.swatch = null; this.palette = []; }
    line(a, b, s = "thin") { this.polys.push({ pts: [a, b], closed: false, stroke: s, fill: false }); }
    poly(p, closed = true, s = "strong", fill = false) { this.polys.push({ pts: p, closed, stroke: s, fill }); }
    dim(a, b, off, t, hi = false) { this.dims.push({ a, b, offset: off, text: t, highlight: hi }); }
    label(p, t, hi = false, small = false) { this.labels.push({ at: p, text: t, highlight: hi, small }); }
    arc(center, radiusPt, from, to, text, highlight) { this.arcs.push({ center, radiusPt, from, to, text, highlight }); }
  }
  HT.Drawing = Drawing;

  // ---------- Campi, ingressi, risultati ----------
  /// kind: "length" | "slope" | "count" | ["number", unità] | ["choice", [...]] | "toggle" | ["lines", esempio] | "files" | "date"
  HT.F = (key, label, kind, o = {}) => ({
    key, label, kind: Array.isArray(kind) ? kind[0] : kind,
    numUnit: Array.isArray(kind) && kind[0] === "number" ? kind[1] : undefined,
    choices: Array.isArray(kind) && kind[0] === "choice" ? kind[1] : [],
    example: Array.isArray(kind) && kind[0] === "lines" ? kind[1] : undefined,
    unit: o.unit || "m", initial: o.initial, help: o.help || "", section: o.section || "", presets: o.presets || [],
    visibleWhen: o.when ? { key: o.when[0], values: o.when[1] } : null,
  });
  HT.lengthFactor = (u) => ({ cm: 0.01, mm: 0.001, in: 0.0254 }[u] || 1);

  class Inputs {
    constructor() { this.values = {}; this.choices = {}; this.flags = {}; this.texts = {}; }
    v(k) { return Object.prototype.hasOwnProperty.call(this.values, k) ? this.values[k] : null; }
    t(k) { return this.texts[k] || ""; }
    i(k) { const v = this.v(k); return v == null ? null : HT.iround(v); }
    c(k) { return this.choices[k] || ""; }
    f(k) { return !!this.flags[k]; }
    has(k) { return this.v(k) != null; }
  }
  HT.Inputs = Inputs;

  HT.Row = (label, value, highlight = false) => ({ label, value, highlight });
  HT.Output = () => ({ results: [], details: [], table: null, formulas: [], assumptions: [], warnings: [], missing: [], error: null, computed: {}, drawings: [] });
  HT.Table = (title, headers, rows, ok, chosen) => ({ title, headers, rows, ok, chosen: chosen == null ? null : chosen, applyKey: null, applyValues: [] });
  /// computed senza le chiavi date
  HT.computed = (obj, given) => { const o = {}; for (const k of Object.keys(obj)) if (!given(k)) o[k] = obj[k]; return o; };

  // ---------- Pendenze ----------
  const Slope = (H, L, S, theta) => {
    const s = { H, L, S, theta };
    s.vertical = Math.abs(Math.abs(theta) - Math.PI / 2) < 1e-12;
    s.percent = s.vertical ? null : 100 * Math.tan(theta);
    return s;
  };
  const Slopes = {
    solve(H, L, S, theta) {
      const given = [H != null, L != null, S != null, theta != null].filter((x) => x).length;
      if (given < 2) return fail("servono due dati tra dislivello, lunghezza orizzontale, lunghezza inclinata e pendenza");
      if (L != null && L < 0) return fail("la lunghezza orizzontale non può essere negativa");
      if (S != null && S < 0) return fail("la lunghezza inclinata non può essere negativa");
      let r;
      if (H != null && L != null) r = Slopes.fromHL(H, L);
      else if (H != null && S != null) r = Slopes.fromHS(H, S);
      else if (H != null && theta != null) r = Slopes.fromHT(H, theta);
      else if (L != null && S != null) r = Slopes.fromLS(L, S);
      else if (L != null && theta != null) r = Slopes.fromLT(L, theta);
      else r = Slopes.fromST(S, theta);
      if (!r.ok || !(given > 2)) return r;
      const v = r.v, bad = [];
      if (H != null && !Tol.eq(H, v.H)) bad.push("dislivello");
      if (L != null && !Tol.eq(L, v.L)) bad.push("orizzontale");
      if (S != null && !Tol.eq(S, v.S)) bad.push("inclinata");
      if (theta != null && !Tol.eq(theta, v.theta, 1e-7)) bad.push("pendenza");
      if (bad.length) return fail("dati incoerenti tra loro (" + bad.join(", ") + "): sblocca uno dei valori");
      return r;
    },
    fromHL(h, l) {
      if (l === 0 && h === 0) return fail("dislivello e lunghezza entrambi nulli: caso degenere");
      return ok(Slope(h, l, Math.hypot(h, l), Math.atan2(h, l)));
    },
    fromHS(h, s) {
      if (s === 0) return fail("lunghezza inclinata nulla: caso degenere");
      if (!Tol.ge(s, Math.abs(h))) return fail("la lunghezza inclinata dev'essere almeno pari al dislivello");
      const l = Math.sqrt(Math.max(0, s * s - h * h));
      return ok(Slope(h, l, s, Math.atan2(h, l)));
    },
    fromLS(l, s) {
      if (s === 0) return fail("lunghezza inclinata nulla: caso degenere");
      if (!Tol.ge(s, l)) return fail("la lunghezza inclinata dev'essere almeno pari all'orizzontale");
      const h = Math.sqrt(Math.max(0, s * s - l * l));
      return ok(Slope(h, l, s, Math.atan2(h, l)));
    },
    fromHT(h, t) {
      if (t === 0) return h === 0 ? fail("dislivello nullo e pendenza nulla: lunghezza indeterminata") : fail("con pendenza nulla non si supera un dislivello");
      if (h === 0) return ok(Slope(0, 0, 0, t));
      if ((h > 0) !== (t > 0)) return fail("dislivello e pendenza hanno segno opposto (salita/discesa)");
      if (Math.abs(Math.abs(t) - Math.PI / 2) < 1e-12) return ok(Slope(h, 0, Math.abs(h), t));
      const l = h / Math.tan(t);
      return ok(Slope(h, l, Math.hypot(h, l), t));
    },
    fromLT(l, t) {
      if (Math.abs(Math.abs(t) - Math.PI / 2) < 1e-12) return fail("pendenza verticale: con la sola orizzontale il dislivello è indeterminato");
      const h = l * Math.tan(t);
      return ok(Slope(h, l, l / Math.cos(t), t));
    },
    fromST(s, t) { return ok(Slope(s * Math.sin(t), Math.abs(s * Math.cos(t)), s, t)); },
  };
  HT.Slopes = Slopes;

  // ---------- Scale ----------
  const Stairs = {
    distribute(n, k) {
      k = Math.max(1, Math.min(k, n));
      const out = [];
      for (let i = 0; i < k; i++) out.push(Math.trunc(n / k) + (i < n % k ? 1 : 0));
      return out;
    },
    option(H, n, p, k, r, lim) {
      const a = H / n;
      const fl = Stairs.distribute(n, k);
      const treads = n - fl.length;
      const L = treads * p + (fl.length - 1) * r;
      const iss = [];
      if (lim.aMax != null && !Tol.le(a, lim.aMax)) iss.push("alzata oltre il massimo");
      if (lim.aMin != null && !Tol.ge(a, lim.aMin)) iss.push("alzata sotto il minimo");
      if (lim.pMax != null && !Tol.le(p, lim.pMax)) iss.push("pedata oltre il massimo");
      if (lim.pMin != null && !Tol.ge(p, lim.pMin)) iss.push("pedata sotto il minimo");
      if (lim.bMax != null && !Tol.le(2 * a + p, lim.bMax)) iss.push("2a+p oltre il massimo");
      if (lim.bMin != null && !Tol.ge(2 * a + p, lim.bMin)) iss.push("2a+p sotto il minimo");
      if (p <= 0) iss.push("pedata nulla o negativa");
      if (fl.some((x) => x < 2)) iss.push("rampa con meno di due alzate");
      return { n, a, p, treads, L, issues: iss, ok: iss.length === 0, blondel: 2 * a + p, pitch: Math.atan2(a, p) };
    },
    solve(H, n, p, L, flights, landing, lim) {
      if (!(H > 0)) return fail("il dislivello dev'essere maggiore di zero");
      if (!(H <= 100)) return fail("dislivello oltre 100 m: controlla le unità");
      const k = Math.max(1, flights);
      if (landing < 0) return fail("pianerottolo negativo");
      if (!(k <= 20)) return fail("al massimo 20 rampe");
      if (n != null && n > 1000) return fail("oltre 1000 alzate: controlla le unità");
      if (lim.aMax != null && lim.aMax > 0 && H / lim.aMax > 1000) return fail("oltre 1000 alzate: controlla le unità");
      if (lim.aMin != null && lim.aMin > 0 && H / lim.aMin > 5000) return fail("alzata minima troppo piccola: controlla le unità");
      const warn = [];
      const pedata = (n) => (p != null ? p : lim.bTarget - 2 * H / n);
      if (n != null) {
        if (!(n >= 2)) return fail("servono almeno 2 alzate");
        if (!(n >= 2 * k)) return fail("troppe rampe per " + n + " alzate");
        let pp = pedata(n);
        if (p == null && L != null) pp = (L - (k - 1) * landing) / (n - k);
        const ch = Stairs.option(H, n, pp, k, landing, lim);
        const alts = [n - 1, n + 1].filter((x) => x >= 2 * k)
          .map((x) => Stairs.option(H, x, (p == null && L != null) ? (L - (k - 1) * landing) / (x - k) : pedata(x), k, landing, lim));
        return ok({ mode: "numero di alzate dato", chosen: ch, options: [ch].concat(alts), flights: Stairs.distribute(n, k), warnings: warn });
      }
      if (L != null) {
        if (!(L > 0)) return fail("lo sviluppo dev'essere maggiore di zero");
        const aMaxScan = lim.aMax != null ? lim.aMax : 0.25, aMinScan = lim.aMin != null ? lim.aMin : 0.08;
        const lo = Math.max(2 * k, Tol.ceil(H / aMaxScan) - 2);
        const hi = Math.min(lo + 80, Math.max(lo, Tol.floor(H / aMinScan) + 2));
        const opts = [];
        for (let nn = lo; nn <= hi; nn++) {
          if (!(nn - k > 0)) continue;
          const pp = p != null ? p : (L - (k - 1) * landing) / (nn - k);
          opts.push(Stairs.option(H, nn, pp, k, landing, lim));
        }
        if (p != null) warn.push("pedata fissata: lo sviluppo risulta dalle alzate e non coincide necessariamente con quello dato");
        const sorted = opts.slice().sort((x, y) => {
          if (x.ok !== y.ok) return x.ok ? -1 : 1;
          const dx = Math.abs(x.blondel - lim.bTarget), dy = Math.abs(y.blondel - lim.bTarget);
          return dx < dy ? -1 : (dy < dx ? 1 : 0);
        });
        if (!sorted.some((x) => x.ok)) {
          if (lim.pMin != null && lim.aMax != null) {
            const nMin = Math.max(2 * k, Tol.ceil(H / lim.aMax));
            const need = (nMin - k) * lim.pMin + (k - 1) * landing;
            if (need > L) warn.push("sviluppo insufficiente: con questi limiti servono almeno " + Format.m(need));
          }
          warn.push("nessuna combinazione rispetta tutti i limiti: le alternative mostrano cosa non va");
        }
        const ch = sorted.find((x) => x.ok) || null;
        return ok({ mode: "sviluppo dato: tutte le combinazioni", chosen: ch, options: sorted,
          flights: Stairs.distribute(ch ? ch.n : (sorted[0] ? sorted[0].n : 2), k), warnings: warn });
      }
      if (lim.aMax != null) {
        if (!(lim.aMax > 0)) return fail("alzata massima non valida");
        const n0 = Math.max(2 * k, Tol.ceil(H / lim.aMax));
        const opts = [];
        for (let x = n0; x <= n0 + 3; x++) opts.push(Stairs.option(H, x, pedata(x), k, landing, lim));
        const ch = opts[0];
        const all = opts.slice();
        if (n0 - 1 >= 2 * k) all.push(Stairs.option(H, n0 - 1, pedata(n0 - 1), k, landing, lim));
        return ok({ mode: "alzata massima: numero minimo di alzate", chosen: ch, options: all, flights: Stairs.distribute(n0, k), warnings: warn });
      }
      return fail("oltre al dislivello serve: numero di alzate, oppure alzata massima, oppure sviluppo orizzontale");
    },
  };
  HT.Stairs = Stairs;

  // ---------- Rampe ----------
  const Ramps = {
    solve(slope, lMax, basisSloped, r, terminals, rt, w, config) {
      if (!(slope.L > 0)) return fail("rampa senza sviluppo orizzontale");
      if (!(r >= 0 && rt >= 0 && w >= 0)) return fail("ripiani e larghezza non possono essere negativi");
      let n = 1;
      if (lMax != null) {
        if (!(lMax > 0)) return fail("lunghezza massima della tratta non valida");
        const q = (basisSloped ? slope.S : slope.L) / lMax;
        if (!(q <= 200)) return fail("oltre 200 tratte: controlla le unità");
        n = Math.max(1, Tol.ceil(q));
      }
      const run = slope.L / n;
      const dev = slope.L + (n - 1) * r + terminals * rt;
      let fx = dev, fy = w;
      if (config === "u") {
        fx = run + (n > 1 ? r : 0) + terminals * rt;
        fy = n * w;
      } else if (config === "ell") {
        const h1 = Math.trunc((n + 1) / 2), h2 = Math.trunc(n / 2);
        const first = h1 * run + Math.max(0, h1 - 1) * r;
        const second = h2 * run + Math.max(0, h2 - 1) * r;
        fx = first + w + (terminals > 0 ? rt : 0);
        fy = (n > 1 ? second + w : w) + (terminals > 1 ? rt : 0);
      }
      return ok({ slope, runs: n, runLength: run, intermediates: n - 1, develop: dev, footprintX: fx, footprintY: fy });
    },
  };
  HT.Ramps = Ramps;

  // ---------- Tetti ----------
  const kk = (t) => Math.sqrt(1 + t * t);
  const Falda = (name, theta, proj, overhang, length, total, edgeZ, area) => ({ name, theta, proj, overhang, length, total, edgeZ, area });
  const Roof = (kind, faldas, ridgeZ, ridgeX, ridgeLength, hipLength, eavesLength, notes) =>
    ({ kind, faldas, ridgeZ, ridgeX, ridgeLength, hipLength, eavesLength, notes, area: faldas.reduce((s, f) => s + f.area, 0) });
  const Roofs = {
    mono(W, D, z1, t, oLow, oHigh, oSide) {
      if (!(W > 0 && D > 0)) return fail("larghezza e lunghezza devono essere maggiori di zero");
      if (!(t > 0)) return fail("pendenza nulla: non è una falda");
      if (!(oLow >= 0 && oHigh >= 0 && oSide >= 0)) return fail("sporti negativi");
      const H = W * t;
      const f = Falda("Falda", Math.atan(t), W, oLow, W * kk(t), (W + oLow + oHigh) * kk(t), z1 - oLow * t, (W + oLow + oHigh) * (D + 2 * oSide) * kk(t));
      return ok(Roof("monofalda", [f], z1 + H, null, D + 2 * oSide, null, D + 2 * oSide,
        ["quota alta all'appoggio " + Format.m(z1 + H) + ", al bordo alto " + Format.m(z1 + (W + oHigh) * t)]));
    },
    gable(W, D, z1, z2, t1, t2, o1, o2, oSide) {
      if (!(W > 0 && D > 0)) return fail("larghezza e lunghezza devono essere maggiori di zero");
      if (!(t1 > 0 && t2 > 0)) return fail("le pendenze devono essere maggiori di zero");
      const x = (z2 - z1 + W * t2) / (t1 + t2);
      if (!(x > 0 && x < W)) return fail("con queste quote e pendenze il colmo cade fuori dalla pianta (x = " + Format.m(x) + ")");
      return ok(Roofs.build(W, D, z1, z2, x, t1, t2, o1, o2, oSide, "due falde"));
    },
    gableRidge(W, D, z1, z2, zc, x, o1, o2, oSide) {
      if (!(W > 0 && D > 0)) return fail("larghezza e lunghezza devono essere maggiori di zero");
      if (!(x > 0 && x < W)) return fail("il colmo dev'essere dentro la pianta (0 < x < larghezza)");
      if (!(zc > z1 && zc > z2)) return fail("il colmo dev'essere più alto di entrambe le gronde");
      const t1 = (zc - z1) / x, t2 = (zc - z2) / (W - x);
      return ok(Roofs.build(W, D, z1, z2, x, t1, t2, o1, o2, oSide, "due falde, colmo imposto"));
    },
    build(W, D, z1, z2, x, t1, t2, o1, o2, oSide, kind) {
      const Dt = D + 2 * oSide;
      const zc = z1 + x * t1;
      const f1 = Falda("Falda 1", Math.atan(t1), x, o1, x * kk(t1), (x + o1) * kk(t1), z1 - o1 * t1, (x + o1) * Dt * kk(t1));
      const f2 = Falda("Falda 2", Math.atan(t2), W - x, o2, (W - x) * kk(t2), (W - x + o2) * kk(t2), z2 - o2 * t2, (W - x + o2) * Dt * kk(t2));
      return Roof(kind, [f1, f2], zc, x, Dt, null, 2 * Dt, []);
    },
    hip(W, D, z, t, o) {
      if (!(W > 0 && D > 0)) return fail("larghezza e lunghezza devono essere maggiori di zero");
      if (!(t > 0)) return fail("la pendenza dev'essere maggiore di zero");
      if (!(o >= 0)) return fail("sporto negativo");
      const mn = Math.min(W, D), mx = Math.max(W, D);
      const gMin = mn + 2 * o, gMax = mx + 2 * o;
      const H = mn * t / 2;
      const ridge = mx - mn;
      const m = gMin / 2, Hg = m * t;
      const hipLen = Math.sqrt(2 * m * m + Hg * Hg);
      const k = kk(t);
      const trap = (gMax + ridge) / 2 * (gMin / 2) * k;
      const tri = gMin * (gMin / 2) / 2 * k;
      const mk = (name, area) => Falda(name, Math.atan(t), mn / 2, o, mn / 2 * k, m * k, z - o * t, area);
      const fl = [mk("Falda lunga 1", trap), mk("Falda lunga 2", trap), mk("Testata 1", tri), mk("Testata 2", tri)];
      const notes = ["displuvio misurato dal vertice del contorno di gronda all'estremo del colmo"];
      if (ridge === 0) notes.push("pianta quadrata: padiglione a piramide, colmo nullo");
      return ok(Roof("padiglione", fl, z + H, null, ridge, hipLen, 2 * (gMin + gMax), notes));
    },
    mansard(W, D, z, w1, tLow, tUp, o, oSide) {
      if (!(W > 0 && D > 0)) return fail("larghezza e lunghezza devono essere maggiori di zero");
      const w2 = W / 2 - w1;
      if (!(w1 > 0 && w2 > 0)) return fail("la proiezione del tratto basso dev'essere tra 0 e metà larghezza");
      if (!(tLow > 0 && tUp > 0)) return fail("le pendenze devono essere maggiori di zero");
      const Dt = D + 2 * oSide;
      const low = Falda("Tratto basso", Math.atan(tLow), w1, o, w1 * kk(tLow), (w1 + o) * kk(tLow), z - o * tLow, (w1 + o) * Dt * kk(tLow));
      const up = Falda("Tratto alto", Math.atan(tUp), w2, 0, w2 * kk(tUp), w2 * kk(tUp), z + w1 * tLow, w2 * Dt * kk(tUp));
      const H = w1 * tLow + w2 * tUp;
      const notes = ["quota del cambio di pendenza " + Format.m(z + w1 * tLow), "superfici per un lato; il tetto ne ha due uguali"];
      if (tUp >= tLow) notes.push("il tratto alto non è meno pendente di quello basso: verificare che sia voluto");
      const l2 = Object.assign({}, low, { name: "Tratto basso (lato 2)" });
      const u2 = Object.assign({}, up, { name: "Tratto alto (lato 2)" });
      return ok(Roof("mansarda", [low, up, l2, u2], z + H, W / 2, Dt, null, 2 * Dt, notes));
    },
    quantity(area, waste, pack) {
      const g = area * (1 + waste / 100);
      if (pack == null || !(pack > 0)) return { gross: g, packs: null };
      return { gross: g, packs: Tol.ceil(g / pack) };
    },
  };
  HT.Roofs = Roofs;

  // ---------- Sottotetti ----------
  const Attics = {
    solve(profile, D, q, strict) {
      if (profile.length < 2) return fail("profilo incompleto");
      if (!(D > 0)) return fail("la profondità dev'essere maggiore di zero");
      for (let i = 1; i < profile.length; i++) if (profile[i].x < profile[i - 1].x) return fail("punti del profilo non in ordine");
      if (profile.some((p) => p.y < 0)) return fail("altezze negative");
      const W = profile[profile.length - 1].x - profile[0].x;
      if (!(W > 0)) return fail("larghezza nulla");
      let area = 0, above = 0;
      for (let i = 1; i < profile.length; i++) {
        const a = profile[i - 1], b = profile[i];
        const dx = b.x - a.x;
        area += dx * (a.y + b.y) / 2;
        if (q == null) continue;
        if (a.y === b.y) {
          if (strict ? a.y > q : a.y >= q) above += dx;
        } else {
          const lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y);
          if (q <= lo) above += dx;
          else if (q < hi) above += dx * (hi - q) / (hi - lo);
        }
      }
      return ok({ sectionArea: area, meanHeight: area / W, volume: area * D, widthAbove: above, surfaceAbove: above * D, floorArea: W * D });
    },
    gable(W, hgL, hgR, hc, xc) {
      if (!(W > 0)) return fail("la larghezza interna dev'essere maggiore di zero");
      if (!(xc >= 0 && xc <= W)) return fail("il colmo dev'essere dentro la larghezza");
      if (!(hc >= hgL && hc >= hgR)) return fail("il colmo non può essere più basso delle gronde");
      let p = [Pt(0, hgL)];
      if (xc > 0 && xc < W) p.push(Pt(xc, hc));
      if (xc === 0) p = [Pt(0, hc)];
      p.push(Pt(W, xc === W ? hc : hgR));
      return ok(p);
    },
  };
  HT.Attics = Attics;

  // ---------- Pixel ----------
  const Pixels = {
    cmPerInch: 2.54,
    px: (cm, ppi) => cm / 2.54 * ppi,
    cm: (px, ppi) => px * 2.54 / ppi,
    ppi: (px, cm) => px * 2.54 / cm,
    round: (v) => HT.iround(v),
    memory: (w, h, channels, bytes) => w * h * channels * bytes,
    formats: [["A0", 84.1, 118.9], ["A1", 59.4, 84.1], ["A2", 42.0, 59.4], ["A3", 29.7, 42.0], ["A4", 21.0, 29.7], ["A5", 14.8, 21.0],
      ["A6", 10.5, 14.8], ["B0", 100, 141.4], ["B1", 70.7, 100], ["B2", 50, 70.7], ["B3", 35.3, 50], ["B4", 25, 35.3], ["B5", 17.6, 25],
      ["Poster 50×70", 50, 70], ["Poster 70×100", 70, 100], ["Manifesto 100×140", 100, 140]].map(([name, w, h]) => ({ name, w, h })),
    ratios: [["16:9", 16, 9], ["4:3", 4, 3], ["3:2", 3, 2], ["1:1", 1, 1], ["9:16", 9, 16]].map(([name, w, h]) => ({ name, w, h })),
    bytesText(b) {
      if (b >= 1024 * 1024 * 1024) return Format.num(b / 1024 / 1024 / 1024, 2) + " GB";
      if (b >= 1024 * 1024) return Format.num(b / 1024 / 1024, 1) + " MB";
      return Format.num(b / 1024, 0) + " KB";
    },
  };
  HT.Pixels = Pixels;

  HT.modules = HT.modules || [];
  HT.categories = ["Architettura", "Urbanistica ed edilizia", "Energia e impianti", "Geometria e materiali", "Economia", "Grafica e stampa", "PDF, immagini e utilità"];

  if (typeof module !== "undefined" && module.exports) module.exports = HT;
})(typeof self !== "undefined" ? self : globalThis);
