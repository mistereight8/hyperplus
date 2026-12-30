// HYPER+ TOOLS sul telefono · moduli di Sources/HyperToolsCatalogB.swift (urbanistica, RAI, idraulica, geometria, solidi,
// materiali, economia al centesimo, riparti, scale di stampa, colori, date, conversioni).
(function (root) {
  "use strict";
  const HT = root.HT;
  const { F, Row, Output, Table, Format: FM, Pt, Drawing, Tol, Num, Pixels, Roofs } = HT;
  const add = (m) => { HT.modules.push(m); return m; };
  const m2 = (v) => FM.m2(v);

  // ---------- Righe di tabella scritte nel campo ("nome; valore; valore") ----------
  const Lines = {
    parse(text, numbers, named = true) {
      const rows = [], errs = [];
      HT.splitNL(text || "").forEach((raw, i) => {
        const l = HT.trimWS(raw);
        if (l === "" || l.startsWith("#")) return;
        let parts = l.split(";").map((x) => HT.trimWS(x));
        let name = "";
        if (named) {
          if (parts.length === numbers + 1) name = parts.shift();
          else if (parts.length !== numbers) { errs.push("riga " + (i + 1) + ": servono " + (numbers + 1) + " voci separate da ;"); return; }
        } else if (parts.length !== numbers) { errs.push("riga " + (i + 1) + ": servono " + numbers + " numeri separati da ;"); return; }
        const vals = [];
        for (const p of parts) {
          const r = Num.parse(p);
          if ("value" in r) vals.push(r.value);
          else if (r.empty) errs.push("riga " + (i + 1) + ": manca un numero");
          else errs.push("riga " + (i + 1) + ": " + r.invalid);
        }
        if (vals.length === numbers) rows.push({ name: name === "" ? "Riga " + (i + 1) : name, values: vals, line: i + 1 });
      });
      return { rows, errors: errs };
    },
  };
  HT.Lines = Lines;

  // ---------- Decimali esatti (come Decimal di Swift, 38 cifre) ----------
  class Dec {
    constructor(m, e) { this.m = m; this.e = e; }   // valore = m · 10^-e
    static of(s) {
      const t = String(s).trim();
      const mm = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(t);
      if (!mm || (mm[2] === "" && (mm[3] || "") === "")) return null;
      const frac = mm[3] || "";
      let m = BigInt((mm[2] || "0") + frac);
      if (mm[1] === "-") m = -m;
      return new Dec(m, frac.length).norm();
    }
    static int(n) { return new Dec(BigInt(n), 0); }
    norm() {
      let m = this.m, e = this.e;
      while (e > 0 && m % 10n === 0n) { m /= 10n; e--; }
      return new Dec(m, e);
    }
    static align(a, b) {
      const e = Math.max(a.e, b.e);
      return [a.m * 10n ** BigInt(e - a.e), b.m * 10n ** BigInt(e - b.e), e];
    }
    add(b) { const [x, y, e] = Dec.align(this, b); return new Dec(x + y, e).norm(); }
    sub(b) { const [x, y, e] = Dec.align(this, b); return new Dec(x - y, e).norm(); }
    mul(b) { return new Dec(this.m * b.m, this.e + b.e).limit(); }
    div(b) {
      if (b.m === 0n) return new Dec(0n, 0);
      // 40 cifre significative, poi arrotondamento a 38 come NSDecimal
      const extra = 45;
      const num = this.m * 10n ** BigInt(extra + b.e);
      const q = num / (b.m * 10n ** BigInt(this.e));
      return new Dec(q, extra).limit();
    }
    limit() {
      let m = this.m, e = this.e;
      const neg = m < 0n; if (neg) m = -m;
      const digits = m.toString().length;
      if (digits > 38) {
        const cut = digits - 38;
        const p = 10n ** BigInt(cut);
        let q = m / p; const r = m % p;
        if (r * 2n >= p) q += 1n;
        m = q; e -= cut;
      }
      return new Dec(neg ? -m : m, e).norm();
    }
    cmp(b) { const [x, y] = Dec.align(this, b); return x < y ? -1 : (x > y ? 1 : 0); }
    isZero() { return this.m === 0n; }
    neg() { return this.m < 0n; }
    /// arrotondamento a scale cifre: "plain" (metà lontano da zero) o "trunc" (verso zero)
    round(scale, mode = "plain") {
      if (this.e <= scale) return this;
      const p = 10n ** BigInt(this.e - scale);
      let m = this.m; const neg = m < 0n; if (neg) m = -m;
      let q = m / p; const r = m % p;
      if (mode === "plain" && r * 2n >= p) q += 1n;
      return new Dec(neg ? -q : q, scale).norm();
    }
    toNumber() { return Number(this.toString()); }
    toString() {
      let m = this.m; const neg = m < 0n; if (neg) m = -m;
      let s = m.toString();
      if (this.e > 0) { if (s.length <= this.e) s = "0".repeat(this.e - s.length + 1) + s; s = s.slice(0, s.length - this.e) + "." + s.slice(s.length - this.e); }
      else if (this.e < 0) s = s + "0".repeat(-this.e);
      return (neg ? "-" : "") + s;
    }
  }
  HT.Dec = Dec;
  const D0 = Dec.int(0), D1 = Dec.int(1), D100 = Dec.int(100);

  const Money = {
    dec(v) { return Dec.of((v < 0 ? "-" : "") + HT.fixedAbs(Math.abs(v), 10)); },
    parse(s) {
      if (!("value" in Num.parse(s))) return null;
      let t = HT.trimWS(s).split(",").join(".").split("\u2212").join("-");
      if (t.startsWith("+")) t = t.slice(1);
      return Dec.of(t);
    },
    round: (d, scale = 2) => d.round(scale, "plain"),
    floor: (d, scale = 2) => d.round(scale, "trunc"),
    text(d, scale = 2) {
      const r = Money.round(d, scale);
      let s = r.toString();
      const neg = s.startsWith("-"); if (neg) s = s.slice(1);
      let [i, f = ""] = s.split(".");
      f = (f + "0".repeat(scale)).slice(0, scale);
      // come NumberFormatter it_IT di macOS (CLDR: raggruppamento minimo di 2 cifre): 1872,00 ma 12.345,00
      if (i.length >= 5) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
      return (neg && !/^[0.]*$/.test(i + f) ? "-" : "") + i + (scale > 0 ? "," + f : "") + " €";
    },
    split(total, shares, den) {
      if (!(den.cmp(D0) > 0) || !shares.length || !shares.every((x) => x.cmp(D0) >= 0)) return null;
      const assigned = shares.reduce((a, b) => a.add(b), D0);
      if (assigned.cmp(den) > 0) return null;
      const target = Money.round(total.mul(assigned).div(den));
      const exact = shares.map((x) => total.mul(x).div(den));
      const parts = exact.map((x) => Money.floor(x));
      let rest = target.sub(parts.reduce((a, b) => a.add(b), D0));
      const cent = Dec.of("0.01");
      const order = exact.map((_, i) => i).sort((a, b) => {
        const ra = exact[a].sub(parts[a]), rb = exact[b].sub(parts[b]);
        const c = ra.cmp(rb);
        return c !== 0 ? -c : a - b;
      });
      let k = 0;
      while (rest.cmp(cent) >= 0 && order.length) {
        const i = order[k % order.length];
        parts[i] = parts[i].add(cent);
        rest = rest.sub(cent);
        k++;
      }
      return { parts, unassigned: total.sub(parts.reduce((a, b) => a.add(b), D0)) };
    },
  };
  HT.Money = Money;

  // ---------- Date (giorni di calendario; fuso Europe/Rome ininfluente a mezzogiorno) ----------
  const DAY = 86400;
  const WD = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
  const MO = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  const Dates = {
    /// valore: secondi dal 1970 al mezzogiorno (UTC) del giorno: serve solo dentro il motore
    make: (y, m, d) => Date.UTC(y, m - 1, d, 12) / 1000,
    ymd(t) { const x = new Date(t * 1000); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate(), x.getUTCDay()]; },
    parse(s) {
      const t = HT.trimWS(s == null ? "" : s);
      if (t === "") return { empty: true };
      const p = t.split(/[\/\-.]/).filter((x) => x !== "");
      const int = (x) => (/^[+-]?\d+$/.test(x) ? parseInt(x, 10) : null);
      if (p.length !== 3) return { invalid: "scrivi la data come gg/mm/aaaa" };
      const d = int(p[0]), m = int(p[1]); let y = int(p[2]);
      if (d == null || m == null || y == null) return { invalid: "scrivi la data come gg/mm/aaaa" };
      if (y < 100) y += 2000;
      const v = new Date(0); v.setUTCFullYear(y, m - 1, d); v.setUTCHours(12, 0, 0, 0);
      if (v.getUTCDate() !== d || v.getUTCMonth() + 1 !== m) return { invalid: "data inesistente" };
      return { value: v.getTime() / 1000 };
    },
    text(t) { const [y, m, d, w] = Dates.ymd(t); return WD[w] + " " + d + " " + MO[m - 1] + " " + y; },
    easter(y) {
      const a = y % 19, b = Math.trunc(y / 100), c = y % 100, d = Math.trunc(b / 4), e = b % 4, f = Math.trunc((b + 8) / 25), g = Math.trunc((b - f + 1) / 3);
      const h = (19 * a + b - d - g + 15) % 30, i = Math.trunc(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
      const m = Math.trunc((a + 11 * h + 22 * l) / 451);
      return [Math.trunc((h + l - 7 * m + 114) / 31), (h + l - 7 * m + 114) % 31 + 1];
    },
    key(t) { const [y, m, d] = Dates.ymd(t); return y + "-" + String(d).padStart(2, "0") + "-" + String(m).padStart(2, "0"); },
    holidays(year, extra) {
      const s = new Set(["01-01", "06-01", "25-04", "01-05", "02-06", "15-08", "01-11", "08-12", "25-12", "26-12"].map((x) => year + "-" + x));
      if (year >= 2026) s.add(year + "-04-10");   // San Francesco, legge 151/2025
      const [em, ed] = Dates.easter(year);
      const e = Dates.make(year, em, ed);
      s.add(Dates.key(e)); s.add(Dates.key(e + DAY));
      for (const x of extra) {
        const p = x.split("/").map((q) => q.trim());
        const int = (q) => (/^[+-]?\d+$/.test(q) ? parseInt(q, 10) : null);
        if (p.length === 2 && int(p[0]) != null && int(p[1]) != null) s.add(year + "-" + String(int(p[0])).padStart(2, "0") + "-" + String(int(p[1])).padStart(2, "0"));
        if (p.length === 3) { const r = Dates.parse(x); if ("value" in r) s.add(Dates.key(r.value)); }
      }
      return s;
    },
    isWorkday(t, extra, saturday) {
      const [y, , , w] = Dates.ymd(t);
      if (w === 0 || (w === 6 && !saturday)) return false;
      return !Dates.holidays(y, extra).has(Dates.key(t));
    },
    workdays(a, b, extra, saturday) {
      if (!(a < b)) return a === b ? 0 : -Dates.workdays(b, a, extra, saturday);
      let n = 0, d = a, g = 0;
      while (d + DAY <= b && g < 40000) { d += DAY; g++; if (Dates.isWorkday(d, extra, saturday)) n++; }
      return n;
    },
    addWorkdays(a, n, extra, saturday) {
      let d = a, left = Math.abs(n), g = 0;
      const step = n >= 0 ? 1 : -1;
      while (left > 0 && g < 40000) { d += step * DAY; g++; if (Dates.isWorkday(d, extra, saturday)) left--; }
      return d;
    },
  };
  HT.Dates = Dates;

  // ---------- Colori ----------
  const Colors = {
    hex(s) {
      let t = HT.trimWS(s).toUpperCase();
      if (t.startsWith("#")) t = t.slice(1);
      if (Array.from(t).length === 3) t = Array.from(t).map((c) => c + c).join("");
      if (Array.from(t).length !== 6 || !/^[+-]?[0-9A-F]+$/.test(t)) return null;
      const v = parseInt(t, 16);
      return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
    },
    hexText(c) {
      const h = (x) => HT.iround(x).toString(16).toUpperCase().padStart(2, "0");
      return "#" + h(c.r) + h(c.g) + h(c.b);
    },
    hsl(c) {
      const r = c.r / 255, g = c.g / 255, b = c.b / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
      if (mx === mn) return [0, 0, l * 100];
      const d = mx - mn;
      const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      let h;
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h *= 60;
      return [h, s * 100, l * 100];
    },
    fromHSL(h, s, l) {
      const S = s / 100, L = l / 100;
      const c = (1 - Math.abs(2 * L - 1)) * S, hp = ((h % 360) + 360) % 360 / 60;
      const x = c * (1 - Math.abs(hp % 2 - 1)), m = L - c / 2;
      let r = 0, g = 0, b = 0;
      switch (Math.trunc(hp)) {
        case 0: [r, g, b] = [c, x, 0]; break;
        case 1: [r, g, b] = [x, c, 0]; break;
        case 2: [r, g, b] = [0, c, x]; break;
        case 3: [r, g, b] = [0, x, c]; break;
        case 4: [r, g, b] = [x, 0, c]; break;
        default: [r, g, b] = [c, 0, x];
      }
      return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
    },
    hsv(c) {
      const r = c.r / 255, g = c.g / 255, b = c.b / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      return [Colors.hsl(c)[0], mx === 0 ? 0 : d / mx * 100, mx * 100];
    },
    naiveCMYK(c) {
      const r = c.r / 255, g = c.g / 255, b = c.b / 255;
      const k = 1 - Math.max(r, g, b);
      if (!(k < 1)) return [0, 0, 0, 100];
      return [(1 - r - k) / (1 - k) * 100, (1 - g - k) / (1 - k) * 100, (1 - b - k) / (1 - k) * 100, k * 100];
    },
  };
  HT.Colors = Colors;

  // ---------- Geometria ----------
  const Geo = {
    shoelace(p) {
      if (p.length < 3) return 0;
      let s = 0;
      for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; }
      return s / 2;
    },
    perimeter(p, closed = true) {
      if (p.length < 2) return 0;
      let s = 0;
      for (let i = 0; i < (closed ? p.length : p.length - 1); i++) { const a = p[i], b = p[(i + 1) % p.length]; s += Math.hypot(b.x - a.x, b.y - a.y); }
      return s;
    },
    selfIntersects(p) {
      const n = p.length;
      if (n < 4) return false;
      const orient = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      const onSeg = (a, b, c) => Math.min(a.x, b.x) - 1e-12 <= c.x && c.x <= Math.max(a.x, b.x) + 1e-12 && Math.min(a.y, b.y) - 1e-12 <= c.y && c.y <= Math.max(a.y, b.y) + 1e-12;
      const cross = (p1, p2, q1, q2) => {
        const d1 = orient(q1, q2, p1), d2 = orient(q1, q2, p2), d3 = orient(p1, p2, q1), d4 = orient(p1, p2, q2);
        if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
        if (d1 === 0 && onSeg(q1, q2, p1)) return true;
        if (d2 === 0 && onSeg(q1, q2, p2)) return true;
        if (d3 === 0 && onSeg(p1, p2, q1)) return true;
        if (d4 === 0 && onSeg(p1, p2, q2)) return true;
        return false;
      };
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        if (j === i + 1 || (i === 0 && j === n - 1)) continue;
        if (cross(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return true;
      }
      return false;
    },
    heron(a, b, c) {
      if (!(a > 0 && b > 0 && c > 0)) return HT.fail("i lati devono essere maggiori di zero");
      const s = [a, b, c].sort((x, y) => x - y);
      if (!Tol.le(s[2], s[0] + s[1])) return HT.fail("i tre lati non formano un triangolo (il maggiore supera la somma degli altri)");
      if (Tol.eq(s[2], s[0] + s[1], 1e-12)) return HT.ok(0);
      const x = s[2], y = s[1], z = s[0];
      const v = (x + (y + z)) * (z - (x - y)) * (z + (x - y)) * (x + (y - z));
      return HT.ok(Math.sqrt(Math.max(0, v)) / 4);
    },
  };
  HT.Geo = Geo;

  // ---------- Indici urbanistici ----------
  const indiciModi = ["Capacità edificatoria ammessa", "Indice necessario", "Superficie necessaria"];
  add({
    id: "indici", title: "Indici urbanistici", category: "Urbanistica ed edilizia",
    summary: "Volume o superficie ammessi, residuo, coperto e permeabile; anche al contrario.",
    synonyms: ["indice", "volume", "slp", "superficie lorda", "it", "if", "territoriale", "fondiaria", "rapporto di copertura", "rc", "permeabile", "residuo", "cubatura", "edificabilita", "potenzialita"],
    fields: [
      F("modo", "Calcola", ["choice", indiciModi], { section: "Calcolo" }),
      F("def", "Superficie di riferimento", ["choice", ["Fondiaria (SF)", "Territoriale (ST)"]], { section: "Calcolo" }),
      F("tipo", "Grandezza", ["choice", ["Volume (m³)", "Superficie (m²)"]], { section: "Calcolo" }),
      F("S", "Superficie di riferimento", ["number", "m²"], { section: "Dati" }),
      F("I", "Indice", ["number", "m³/m² o m²/m²"], { section: "Dati", when: ["modo", ["Capacità edificatoria ammessa", "Superficie necessaria"]] }),
      F("Q", "Quantità da realizzare", ["number", "m³ o m²"], { section: "Dati", when: ["modo", ["Indice necessario", "Superficie necessaria"]] }),
      F("es", "Esistente da mantenere", ["number", "m³ o m²"], { section: "Dati" }),
      F("pr", "Di progetto", ["number", "m³ o m²"], { section: "Dati" }),
      F("rc", "Rapporto di copertura", ["number", "%"], { section: "Copertura e permeabilità" }),
      F("rp", "Superficie permeabile minima", ["number", "%"], { section: "Copertura e permeabilità" })],
    solve(inp) {
      const o = Output();
      let modo = indiciModi.indexOf(inp.c("modo")); if (modo < 0) modo = 0;
      const vol = !inp.c("tipo").startsWith("Superficie");
      const u = vol ? " m³" : " m²";
      const ref = inp.c("def").startsWith("Territoriale") ? "ST" : "SF";
      const q = (v) => FM.num(v, 2) + u;
      if (modo === 1) {
        const S = inp.v("S"), Q = inp.v("Q");
        if (S == null || Q == null) { o.missing = ["superficie di riferimento e quantità"]; return o; }
        if (!(S > 0)) { o.error = "la superficie deve essere maggiore di zero"; return o; }
        o.results = [Row("Indice necessario", FM.num(Q / S, 4) + (vol ? " m³/m²" : " m²/m²"), true)];
        o.formulas = ["indice = quantità / " + ref];
      } else if (modo === 2) {
        const I = inp.v("I"), Q = inp.v("Q");
        if (I == null || Q == null) { o.missing = ["indice e quantità"]; return o; }
        if (!(I > 0)) { o.error = "l'indice deve essere maggiore di zero"; return o; }
        o.results = [Row("Superficie " + ref + " necessaria", m2(Q / I), true)];
        o.formulas = [ref + " = quantità / indice"];
      } else {
        const S = inp.v("S"), I = inp.v("I");
        if (S == null || I == null) { o.missing = ["superficie di riferimento e indice"]; return o; }
        if (!(S > 0 && I >= 0)) { o.error = "superficie e indice non validi"; return o; }
        const amm = S * I;
        const used = (inp.v("es") != null ? inp.v("es") : 0) + (inp.v("pr") != null ? inp.v("pr") : 0);
        o.results = [Row((vol ? "Volume" : "Superficie") + " ammesso", q(amm), true), Row("Residuo", q(amm - used), true)];
        if (amm - used < 0) o.warnings.push("esistente e progetto superano la capacità ammessa di " + q(used - amm));
        o.formulas = ["ammesso = " + ref + " · indice", "residuo = ammesso − esistente − progetto"];
      }
      const S = inp.v("S");
      if (S != null) {
        if (inp.v("rc") != null) o.details.push(Row("Superficie coperta massima", m2(S * inp.v("rc") / 100)));
        if (inp.v("rp") != null) o.details.push(Row("Superficie permeabile minima", m2(S * inp.v("rp") / 100)));
      }
      o.assumptions = ["indice riferito a " + (ref === "ST" ? "superficie territoriale" : "superficie fondiaria") + ", come scelto: verificare la definizione nelle NTA",
        "volume e superfici secondo le definizioni del regolamento edilizio vigente (non sommare categorie sovrapposte)",
        "nessuna verifica normativa: è solo il prodotto indice × superficie"];
      return o;
    },
  });

  // ---------- Standard e parcheggi ----------
  const stdUnits = ["m² per abitante", "m² ogni 100 m² di superficie", "m² ogni 100 m³ di volume", "m² per m² di superficie"];
  add({
    id: "standard", title: "Standard e parcheggi", category: "Urbanistica ed edilizia",
    summary: "Superficie a standard da quantità e coefficiente; posti auto teorici da stallo e corsie.",
    synonyms: ["standard", "parcheggi", "posti auto", "stalli", "dotazioni", "verde", "abitanti", "parcheggio pertinenziale", "1 mq ogni 10 mc"],
    fields: [
      F("Q", "Quantità di riferimento", ["number", "ab., m² o m³"], { section: "Standard" }),
      F("u", "Coefficiente espresso in", ["choice", stdUnits], { section: "Standard" }),
      F("k", "Coefficiente", ["number", ""], { section: "Standard" }),
      F("sw", "Larghezza stallo", "length", { initial: "2,50", section: "Parcheggi (teorici)" }),
      F("sl", "Lunghezza stallo", "length", { initial: "5,00", section: "Parcheggi (teorici)" }),
      F("cor", "Quota di corsie e manovra", ["number", "%"], { initial: "40", section: "Parcheggi (teorici)" }),
      F("ceil", "Posti arrotondati per eccesso", "toggle", { section: "Parcheggi (teorici)" })],
    solve(inp) {
      const o = Output();
      const Q = inp.v("Q"), k = inp.v("k");
      if (Q == null || k == null) { o.missing = ["quantità di riferimento e coefficiente"]; return o; }
      if (!(Q >= 0 && k >= 0)) { o.error = "valori negativi"; return o; }
      let idx = stdUnits.indexOf(inp.c("u")); if (idx < 0) idx = 0;
      const A = (idx === 1 || idx === 2) ? Q / 100 * k : Q * k;
      o.results = [Row("Superficie a standard", m2(A), true)];
      o.formulas = ["standard = quantità · coefficiente" + ((idx === 1 || idx === 2) ? " / 100" : "")];
      const w = inp.v("sw"), l = inp.v("sl");
      if (w != null && l != null && w > 0 && l > 0) {
        const c = Math.min(90, Math.max(0, inp.v("cor") != null ? inp.v("cor") : 0));
        const per = w * l / (1 - c / 100);
        const raw = A / per;
        const n = inp.f("ceil") ? Tol.ceil(raw) : raw;
        o.results.push(Row("Posti auto teorici", inp.f("ceil") ? String(HT.int(n)) : FM.num(raw, 2), true));
        o.details = [Row("Superficie lorda per posto", m2(per) + " (stallo " + m2(w * l) + " + " + FM.num(c, 0) + "% corsie)")];
        o.formulas.push("posti = standard / (stallo / (1 − quota corsie))");
      }
      o.assumptions = ["coefficiente e unità da NTA, regolamento o legge regionale: da verificare", "posti teorici: nessun layout garantito, servono corsie, manovre e posti accessibili reali"];
      return o;
    },
  });

  // ---------- Bilancio aree ----------
  add({
    id: "bilancio", title: "Bilancio delle aree", category: "Urbanistica ed edilizia",
    summary: "Somma delle aree con controllo sul totale del lotto; percentuali per voce.",
    synonyms: ["bilancio", "aree", "superfici", "lotto", "ripartizione", "verde", "strade", "somma superfici", "tabella aree"],
    fields: [
      F("rows", "Aree (nome; m²)", ["lines", "Lotto edificabile; 1200\nStrade; 340\nVerde; 260"], { section: "Elenco" }),
      F("T", "Totale atteso", ["number", "m²"], { help: "Facoltativo: superficie del comparto", section: "Controllo" })],
    solve(inp) {
      const o = Output();
      const p = Lines.parse(inp.t("rows"), 1);
      o.warnings = p.errors;
      if (!p.rows.length) { o.missing = ["almeno una riga «nome; m²»"]; return o; }
      const tot = p.rows.reduce((s, r) => s + r.values[0], 0);
      o.results = [Row("Totale delle voci", m2(tot), true)];
      o.table = Table("Voci", ["Voce", "m²", "%"], p.rows.map((r) => [r.name, FM.num(r.values[0], 2), tot > 0 ? FM.num(100 * r.values[0] / tot, 2) + "%" : "—"]),
        p.rows.map((r) => r.values[0] >= 0), null);
      if (inp.v("T") != null) {
        const d = inp.v("T") - tot;
        o.results.push(Row("Differenza dal totale", m2(d), Math.abs(d) > 0.005));
        if (Math.abs(d) > 0.005) o.warnings.push("le voci non tornano con il totale: " + (d > 0 ? "mancano " : "eccedono ") + m2(Math.abs(d)));
      }
      if (p.rows.some((r) => r.values[0] < 0)) o.warnings.push("ci sono aree negative");
      o.assumptions = ["le voci non devono sovrapporsi: la somma non lo controlla"];
      return o;
    },
  });

  // ---------- RAI ----------
  add({
    id: "rai", title: "Rapporti aeroilluminanti", category: "Urbanistica ed edilizia",
    summary: "Illuminazione e aerazione per locale, separate, con superficie mancante e locale massimo.",
    synonyms: ["rai", "aeroilluminante", "illuminazione", "aerazione", "finestre", "1/8", "superficie finestrata", "locali", "luce naturale"],
    fields: [
      F("rows", "Locali (nome; pavimento m²; illuminante utile m²; aerante utile m²)", ["lines", "Soggiorno; 28; 3,6; 3,6\nCamera; 14; 1,5; 1,8"], { section: "Locali" }),
      F("si", "Soglia illuminazione (1/n)", ["number", "n"], { initial: "8", help: "Preset 1/8 da verificare sul regolamento locale", section: "Soglie (da verificare)" }),
      F("sa", "Soglia aerazione (1/n)", ["number", "n"], { initial: "8", help: "Preset 1/8 da verificare sul regolamento locale", section: "Soglie (da verificare)" })],
    solve(inp) {
      const o = Output();
      const p = Lines.parse(inp.t("rows"), 3);
      o.warnings = p.errors;
      const ni = inp.v("si"), na = inp.v("sa");
      if (ni == null || na == null || !(ni > 0) || !(na > 0)) { o.missing = ["soglie di illuminazione e aerazione"]; return o; }
      if (!p.rows.length) { o.missing = ["almeno un locale «nome; pavimento; illuminante; aerante»"]; return o; }
      const rows = [], ok = [];
      let fails = 0;
      for (const r of p.rows) {
        const S = r.values[0], il = r.values[1], ae = r.values[2];
        if (!(S > 0)) { rows.push([r.name, "pavimento nullo", "", "", "", ""]); ok.push(false); fails++; continue; }
        const ri = il / S, ra = ae / S;
        const mi = Math.max(0, S / ni - il), ma = Math.max(0, S / na - ae);
        const good = Tol.ge(ri, 1 / ni) && Tol.ge(ra, 1 / na);
        if (!good) fails++;
        rows.push([r.name, FM.num(S, 2), "1/" + FM.num(ri > 0 ? 1 / ri : Infinity, 1) + (mi > 0 ? "  manca " + FM.num(mi, 2) : ""),
          "1/" + FM.num(ra > 0 ? 1 / ra : Infinity, 1) + (ma > 0 ? "  manca " + FM.num(ma, 2) : ""),
          FM.num(Math.min(il * ni, ae * na), 2), good ? "raggiunge" : "non raggiunge"]);
        ok.push(good);
      }
      o.table = Table("Per locale (nessuna compensazione tra locali)", ["Locale", "Pav. m²", "Illum.", "Aeraz.", "Pav. max m²", "Soglie"], rows, ok, null);
      o.results = [Row("Locali che raggiungono le soglie", (p.rows.length - fails) + " su " + p.rows.length, fails > 0)];
      o.formulas = ["rapporto = superficie utile / superficie di pavimento (illuminazione e aerazione separate)",
        "mancante = max(0, pavimento / n − superficie utile)", "pavimento massimo = superficie utile · n"];
      o.assumptions = ["superfici utili già al netto di telai, parti non apribili, coefficienti e ostacoli: è il dato da inserire",
        "soglie 1/8 solo come preset: requisiti, deroghe e casi particolari da regolamento edilizio e norme igienico-sanitarie vigenti",
        "confronto con la soglia scelta, non attestazione di conformità"];
      return o;
    },
  });

  // ---------- Acque meteoriche ----------
  const EV = "Evento (dati del progetto)";
  add({
    id: "idraulica", title: "Acque meteoriche", category: "Urbanistica ed edilizia",
    summary: "Volume di pioggia, portata con il metodo razionale, volume d'accumulo con deflusso limitato.",
    synonyms: ["idraulica", "pioggia", "invarianza", "laminazione", "portata", "metodo razionale", "coefficiente di deflusso", "vasca", "accumulo", "meteoriche"],
    fields: [
      F("rows", "Superfici (nome; m²; coefficiente C)", ["lines", "Tetto; 150; 0,9\nPiazzale; 300; 0,8\nVerde; 200; 0,2"], { section: "Superfici" }),
      F("h", "Altezza di pioggia dell'evento", ["number", "mm"], { section: EV }),
      F("i", "Intensità di pioggia", ["number", "mm/h"], { section: EV }),
      F("d", "Durata dell'evento", ["number", "min"], { section: EV }),
      F("qo", "Portata di scarico ammessa", ["number", "L/s"], { section: "Accumulo" })],
    solve(inp) {
      const o = Output();
      const p = Lines.parse(inp.t("rows"), 2);
      o.warnings = p.errors;
      if (!p.rows.length) { o.missing = ["almeno una superficie «nome; m²; C»"]; return o; }
      if (p.rows.some((r) => r.values[1] < 0 || r.values[1] > 1)) { o.error = "il coefficiente di deflusso va da 0 a 1"; return o; }
      const A = p.rows.reduce((s, r) => s + r.values[0], 0);
      const AC = p.rows.reduce((s, r) => s + r.values[0] * r.values[1], 0);
      o.results = [Row("Superficie totale", m2(A)), Row("Superficie efficace (Σ A·C)", m2(AC)), Row("Coefficiente medio", A > 0 ? FM.num(AC / A, 3) : "—")];
      if (inp.v("h") != null) o.results.push(Row("Volume di pioggia", FM.m3(AC * inp.v("h") / 1000), true));
      let qin = null;
      if (inp.v("i") != null) {
        qin = AC * inp.v("i") / 3600;
        o.results.push(Row("Portata (metodo razionale)", FM.num(qin, 2) + " L/s", true));
      }
      const d = inp.v("d"), qo = inp.v("qo");
      if (qin != null && d != null && qo != null) {
        const v = Math.max(0, (qin - qo) * d * 60 / 1000);
        o.results.push(Row("Volume d'accumulo", FM.m3(v), true));
        o.details.push(Row("Bilancio", "(Q entrante − Q uscente) · durata, a intensità costante (passo unico di " + FM.num(d, 0) + " min)"));
        if (qo >= qin) o.details.push(Row("Nota", "lo scarico ammesso supera la portata: nessun accumulo per questo evento"));
      }
      if (inp.v("h") == null && inp.v("i") == null) o.missing = ["altezza di pioggia (volume) o intensità (portata)"];
      o.formulas = ["V = Σ(A · C) · h (h in m)", "Q = Σ(A · C) · i / 3600 (L/s con i in mm/h e A in m²)", "V accumulo = (Q in − Q out) · t"];
      o.assumptions = ["coefficienti ed eventi sono dati di progetto: nessun valore universale",
        "stima di prima approssimazione: non sostituisce la valutazione di compatibilità idraulica né le prescrizioni del gestore o del consorzio"];
      return o;
    },
  });

  // ---------- Geometria piana ----------
  const figure = ["Rettangolo", "Triangolo (base e altezza)", "Triangolo (tre lati)", "Triangolo (due lati e angolo compreso)",
    "Trapezio", "Cerchio", "Settore circolare", "Poligono da coordinate", "Distanza tra due punti"];

  function geoSolve(inp0) {
    const o = Output();
    const inp = new HT.Inputs();
    Object.assign(inp.values, inp0.values); Object.assign(inp.choices, inp0.choices); Object.assign(inp.flags, inp0.flags); Object.assign(inp.texts, inp0.texts);
    if (inp.values.ang != null) inp.values.ang = inp.values.ang * Math.PI / 180;
    const fig = inp.c("fig") === "" ? figure[0] : inp.c("fig");
    const d = new Drawing();
    d.caption = fig;
    const done = (area, per) => {
      o.results.unshift(Row("Area", FM.m2(area), true));
      if (per != null) o.results.splice(1, 0, Row("Perimetro", FM.m(per), true));
    };
    switch (fig) {
      case "Rettangolo": {
        let a = inp.v("a"), b = inp.v("b");
        const A = inp.v("A");
        if (A != null) {
          if (a != null && b == null) { b = A / a; o.computed.b = b; }
          else if (b != null && a == null) { a = A / b; o.computed.a = a; }
          else if (a != null && b != null && !Tol.eq(a * b, A)) { o.error = "area e lati incoerenti: togli un dato"; return o; }
        }
        if (a == null || b == null || !(a > 0) || !(b > 0)) { o.missing = ["due lati, oppure un lato e l'area"]; return o; }
        const x = a, y = b;
        done(x * y, 2 * (x + y));
        o.results.push(Row("Diagonale", FM.m(Math.hypot(x, y))));
        d.poly([Pt(0, 0), Pt(x, 0), Pt(x, y), Pt(0, y)]);
        d.line(Pt(0, 0), Pt(x, y), "dashed");
        d.dim(Pt(0, 0), Pt(x, 0), -18, FM.num(x), o.computed.a != null);
        d.dim(Pt(x, 0), Pt(x, y), -18, FM.num(y), o.computed.b != null);
        o.formulas = ["A = a · b", "P = 2 (a + b)", "d = √(a² + b²)"];
        break;
      }
      case "Triangolo (base e altezza)": {
        const b = inp.v("a"), h = inp.v("h");
        if (b == null || h == null || !(b > 0) || !(h > 0)) { o.missing = ["base e altezza"]; return o; }
        done(b * h / 2, null);
        d.poly([Pt(0, 0), Pt(b, 0), Pt(b * 0.35, h)]);
        d.line(Pt(b * 0.35, 0), Pt(b * 0.35, h), "dashed");
        d.dim(Pt(0, 0), Pt(b, 0), -18, FM.num(b));
        d.dim(Pt(b * 0.35, 0), Pt(b * 0.35, h), 12, FM.num(h));
        o.formulas = ["A = b · h / 2"];
        o.assumptions = ["per il perimetro servono i tre lati"];
        break;
      }
      case "Triangolo (tre lati)": {
        const a = inp.v("a"), b = inp.v("b"), c = inp.v("c");
        if (a == null || b == null || c == null) { o.missing = ["tre lati"]; return o; }
        const r = Geo.heron(a, b, c);
        if (!r.ok) { o.error = r.e; return o; }
        const A = r.v;
        done(A, a + b + c);
        if (A === 0) o.warnings.push("triangolo degenere: i tre punti sono allineati");
        const x = (a * a + b * b - c * c) / (2 * a), y = Math.sqrt(Math.max(0, b * b - x * x));
        d.poly([Pt(0, 0), Pt(a, 0), Pt(x, y)]);
        d.dim(Pt(0, 0), Pt(a, 0), -18, FM.num(a));
        d.dim(Pt(x, y), Pt(0, 0), -14, FM.num(b));
        d.dim(Pt(a, 0), Pt(x, y), -14, FM.num(c));
        const angA = Math.acos(Math.max(-1, Math.min(1, x / b)));
        o.details = [Row("Angolo opposto ad a", FM.deg(Math.acos(Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)))))),
          Row("Angolo tra a e b", FM.deg(angA))];
        o.formulas = ["Erone: A = √(s (s−a)(s−b)(s−c)), s = semiperimetro (calcolato in forma stabile)"];
        break;
      }
      case "Triangolo (due lati e angolo compreso)": {
        const a = inp.v("a"), b = inp.v("b"), g = inp.v("ang");
        if (a == null || b == null || g == null || !(a > 0) || !(b > 0)) { o.missing = ["due lati e l'angolo tra loro"]; return o; }
        if (!(g > 0 && g < Math.PI)) { o.error = "l'angolo compreso dev'essere tra 0° e 180°"; return o; }
        const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(g));
        done(a * b * Math.sin(g) / 2, a + b + c);
        o.details = [Row("Terzo lato", FM.m(c), true)];
        d.poly([Pt(0, 0), Pt(a, 0), Pt(b * Math.cos(g), b * Math.sin(g))]);
        d.dim(Pt(0, 0), Pt(a, 0), -18, FM.num(a));
        d.dim(Pt(b * Math.cos(g), b * Math.sin(g)), Pt(0, 0), -14, FM.num(b));
        o.formulas = ["A = a · b · sin γ / 2", "c = √(a² + b² − 2ab cos γ)"];
        o.assumptions = ["con due lati e un angolo non compreso (caso LLA) le soluzioni possono essere due: qui serve l'angolo tra i lati"];
        break;
      }
      case "Trapezio": {
        const B = inp.v("a"), b = inp.v("b"), h = inp.v("h");
        if (B == null || b == null || h == null || !(B > 0) || !(b >= 0) || !(h > 0)) { o.missing = ["basi e altezza"]; return o; }
        done((B + b) / 2 * h, null);
        const off = (B - b) / 2;
        d.poly([Pt(0, 0), Pt(B, 0), Pt(off + b, h), Pt(off, h)]);
        d.dim(Pt(0, 0), Pt(B, 0), -18, FM.num(B));
        d.dim(Pt(off, h), Pt(off + b, h), 14, FM.num(b));
        o.details = [Row("Lati obliqui (se isoscele)", FM.m(Math.hypot(off, h)))];
        o.formulas = ["A = (B + b) · h / 2"];
        break;
      }
      case "Cerchio": {
        let r = inp.v("r");
        if (r == null && inp.v("A") != null) {
          const A = inp.v("A");
          if (!(A > 0)) { o.error = "area non valida"; return o; }
          r = Math.sqrt(A / Math.PI); o.computed.r = r;
        }
        if (r == null || !(r > 0)) { o.missing = ["raggio oppure area"]; return o; }
        const R = r;
        done(Math.PI * R * R, 2 * Math.PI * R);
        o.results.push(Row("Diametro", FM.m(2 * R), o.computed.r != null));
        const pts = [];
        for (let i = 0; i < 72; i++) pts.push(Pt(R * Math.cos(i * Math.PI / 36), R * Math.sin(i * Math.PI / 36)));
        d.poly(pts);
        d.dim(Pt(0, 0), Pt(R, 0), 12, FM.num(R), o.computed.r != null);
        o.formulas = ["A = π r²", "P = 2 π r", "r = √(A / π)"];
        break;
      }
      case "Settore circolare": {
        const R = inp.v("r"), g = inp.v("ang");
        if (R == null || g == null || !(R > 0) || !(g > 0)) { o.missing = ["raggio e angolo"]; return o; }
        done(g / 2 * R * R, 2 * R + g * R);
        o.details = [Row("Arco", FM.m(g * R)), Row("Corda", FM.m(2 * R * Math.sin(g / 2)))];
        const pts = [Pt(0, 0)];
        for (let i = 0; i <= 36; i++) pts.push(Pt(R * Math.cos(g * i / 36), R * Math.sin(g * i / 36)));
        d.poly(pts);
        d.dim(Pt(0, 0), Pt(R, 0), -14, FM.num(R));
        o.formulas = ["A = θ r² / 2 (θ in radianti)", "arco = θ r"];
        break;
      }
      case "Distanza tra due punti": {
        const three = inp.f("z3");
        const p = Lines.parse(inp.t("pts"), three ? 3 : 2, false);
        o.warnings = p.errors;
        if (p.rows.length !== 2) { o.missing = ["esattamente due punti"]; return o; }
        const a = p.rows[0].values, b = p.rows[1].values;
        const dz = three ? b[2] - a[2] : 0;
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        o.results = [Row("Distanza", FM.m(dist), true), Row("Distanza in pianta", FM.m(Math.hypot(dx, dy)))];
        if (three) o.results.push(Row("Dislivello", FM.m(dz)));
        d.line(Pt(a[0], a[1]), Pt(b[0], b[1]), "strong");
        d.dim(Pt(a[0], a[1]), Pt(b[0], b[1]), 14, FM.num(Math.hypot(dx, dy)));
        o.formulas = ["d = √(Δx² + Δy² + Δz²)"];
        break;
      }
      default: {
        const p = Lines.parse(inp.t("pts"), 2, false);
        o.warnings = p.errors;
        const pts = p.rows.map((r) => Pt(r.values[0], r.values[1]));
        if (pts.length < 3) { o.missing = ["almeno tre punti «x; y»"]; return o; }
        if (Geo.selfIntersects(pts)) { o.error = "il poligono si autointerseca: l'area non è definita in modo univoco"; d.poly(pts, true, "accent"); o.drawings = [d]; return o; }
        const s = Geo.shoelace(pts);
        done(Math.abs(s), Geo.perimeter(pts));
        o.details = [Row("Verso dei vertici", s >= 0 ? "antiorario" : "orario")];
        d.poly(pts);
        pts.forEach((q, i) => d.label(q, String(i + 1), false, true));
        o.formulas = ["A = ½ |Σ (x_i · y_{i+1} − x_{i+1} · y_i)| (formula di Gauss)"];
      }
    }
    o.drawings = [d];
    return o;
  }

  add({
    id: "geometria", title: "Geometria piana", category: "Geometria e materiali",
    summary: "Aree, perimetri e misure inverse di figure piane e poligoni da coordinate.",
    synonyms: ["area", "perimetro", "rettangolo", "triangolo", "erone", "trapezio", "cerchio", "raggio", "settore", "poligono", "coordinate", "shoelace", "distanza", "diagonale", "pitagora"],
    fields: [
      F("fig", "Figura", ["choice", figure], { section: "Figura" }),
      F("a", "Lato a / base", "length", { section: "Misure", when: ["fig", ["Rettangolo", "Triangolo (base e altezza)", "Triangolo (tre lati)", "Triangolo (due lati e angolo compreso)", "Trapezio"]] }),
      F("b", "Lato b / base minore", "length", { section: "Misure", when: ["fig", ["Rettangolo", "Triangolo (tre lati)", "Triangolo (due lati e angolo compreso)", "Trapezio"]] }),
      F("c", "Lato c", "length", { section: "Misure", when: ["fig", ["Triangolo (tre lati)"]] }),
      F("h", "Altezza", "length", { section: "Misure", when: ["fig", ["Triangolo (base e altezza)", "Trapezio"]] }),
      F("ang", "Angolo compreso / del settore", ["number", "°"], { section: "Misure", when: ["fig", ["Triangolo (due lati e angolo compreso)", "Settore circolare"]] }),
      F("r", "Raggio", "length", { section: "Misure", when: ["fig", ["Cerchio", "Settore circolare"]] }),
      F("A", "Area (per il calcolo inverso)", ["number", "m²"], { help: "Rettangolo con un lato, cerchio senza raggio", section: "Misure", when: ["fig", ["Rettangolo", "Cerchio"]] }),
      F("pts", "Punti (x; y in metri, uno per riga)", ["lines", "0; 0\n12; 0\n12; 8\n0; 8"], { section: "Coordinate", when: ["fig", ["Poligono da coordinate", "Distanza tra due punti"]] }),
      F("z3", "Punti in 3D (x; y; z)", "toggle", { section: "Coordinate", when: ["fig", ["Distanza tra due punti"]] })],
    solve: geoSolve,
  });

  // ---------- Solidi ----------
  const solidiTipi = ["Prisma o parallelepipedo", "Cilindro", "Cono", "Tronco di cono", "Piramide"];
  add({
    id: "solidi", title: "Volumi dei solidi", category: "Geometria e materiali",
    summary: "Volumi e superfici di prismi, cilindri, coni, tronchi e piramidi; altezza dal volume.",
    synonyms: ["volume", "solido", "prisma", "parallelepipedo", "cilindro", "cono", "tronco di cono", "piramide", "scavo", "getto", "serbatoio", "metri cubi"],
    fields: [
      F("tipo", "Solido", ["choice", solidiTipi], { section: "Solido" }),
      F("Ab", "Area di base", ["number", "m²"], { help: "Per prisma e piramide", section: "Misure", when: ["tipo", ["Prisma o parallelepipedo", "Piramide"]] }),
      F("R", "Raggio (di base)", "length", { section: "Misure", when: ["tipo", ["Cilindro", "Cono", "Tronco di cono"]] }),
      F("r2", "Raggio superiore", "length", { section: "Misure", when: ["tipo", ["Tronco di cono"]] }),
      F("h", "Altezza", "length", { section: "Misure" }),
      F("V", "Volume (per ricavare l'altezza)", ["number", "m³"], { section: "Misure" })],
    solve(inp) {
      const o = Output();
      const t = inp.c("tipo") === "" ? solidiTipi[0] : inp.c("tipo");
      let perH = null, lateral = null;
      const R = inp.v("R");
      if (t === "Cilindro") { if (R != null) { perH = Math.PI * R * R; lateral = (h) => 2 * Math.PI * R * h; } }
      else if (t === "Cono") { if (R != null) { perH = Math.PI * R * R / 3; lateral = (h) => Math.PI * R * Math.hypot(R, h); } }
      else if (t === "Tronco di cono") {
        const r = inp.v("r2");
        if (R != null && r != null) { perH = Math.PI * (R * R + R * r + r * r) / 3; lateral = (h) => Math.PI * (R + r) * Math.hypot(R - r, h); }
      } else if (t === "Piramide") { if (inp.v("Ab") != null) perH = inp.v("Ab") / 3; }
      else if (inp.v("Ab") != null) perH = inp.v("Ab");
      if (perH == null || !(perH > 0)) { o.missing = ["misure della base"]; return o; }
      const k = perH;
      let h = inp.v("h");
      const V = inp.v("V");
      if (V != null) {
        if (h == null) { h = V / k; o.computed.h = h; }
        else if (!Tol.eq(V, k * h)) { o.error = "volume e altezza incoerenti: togli un dato"; return o; }
      }
      if (h == null || !(h > 0)) { o.missing = ["altezza oppure volume"]; return o; }
      const H = h;
      o.results = [Row("Volume", FM.m3(k * H), inp.v("V") == null), Row("Altezza", FM.m(H), o.computed.h != null)];
      if (lateral) o.details = [Row("Superficie laterale", FM.m2(lateral(H)))];
      if (t === "Cono" && R != null) o.details.push(Row("Apotema", FM.m(Math.hypot(R, H))));
      o.formulas = ["prisma V = Ab · h", "cilindro V = π r² h", "cono V = π r² h / 3", "tronco V = π h (R² + R r + r²) / 3", "piramide V = Ab · h / 3"];
      return o;
    },
  });

  // ---------- Materiali ----------
  const densita = ["2500|Calcestruzzo armato", "2400|Calcestruzzo", "1800|Laterizio pieno", "7850|Acciaio", "450|Abete", "470|Legno lamellare",
    "1700|Ghiaia", "1600|Sabbia", "1000|Acqua", "35|XPS", "20|EPS", "100|Lana di roccia"];
  add({
    id: "materiali", title: "Materiali e quantità", category: "Geometria e materiali",
    summary: "Volume, massa, peso, sfrido, confezioni e costo di un materiale.",
    synonyms: ["materiali", "massa", "peso", "densita", "peso specifico", "sfrido", "confezioni", "sacchi", "quantita", "costo", "calcestruzzo", "massetto", "isolante"],
    fields: [
      F("A", "Superficie", ["number", "m²"], { section: "Quantità" }),
      F("s", "Spessore", "length", { unit: "cm", section: "Quantità" }),
      F("V", "Volume (se già noto)", ["number", "m³"], { section: "Quantità" }),
      F("rho", "Densità", ["number", "kg/m³"], { help: "Valori tipici indicativi: usa quello della scheda tecnica", section: "Materiale", presets: densita }),
      F("base", "Quantità ordinata in", ["choice", ["m²", "m³", "kg"]], { section: "Ordine" }),
      F("w", "Sfrido", ["number", "%"], { initial: "5", section: "Ordine" }),
      F("pack", "Contenuto della confezione", ["number", "nella stessa unità"], { section: "Ordine" }),
      F("pu", "Prezzo unitario", ["number", "€ per unità"], { section: "Ordine" })],
    solve(inp) {
      const o = Output();
      let V = inp.v("V");
      const A = inp.v("A"), s = inp.v("s");
      if (V == null && A != null && s != null) { V = A * s; o.computed.V = V; }
      if (V != null && A != null && s != null && inp.v("V") != null && !Tol.eq(V, A * s)) o.warnings.push("il volume scritto non coincide con superficie × spessore: vale il volume scritto");
      if (V == null && A == null) { o.missing = ["superficie e spessore, oppure volume"]; return o; }
      const base = inp.c("base") === "" ? "m²" : inp.c("base");
      const r = inp.v("rho");
      if (V != null) {
        o.results.push(Row("Volume", FM.m3(V), inp.v("V") == null));
        if (r != null) {
          o.results.push(Row("Massa", FM.num(V * r, 1) + " kg", true));
          o.results.push(Row("Peso (forza)", FM.num(V * r * 9.80665 / 1000, 2) + " kN"));
        }
      }
      let q = null;
      if (base === "m³") q = V;
      else if (base === "kg") { if (V != null && r != null) q = V * r; }
      else q = A;
      if (q != null) {
        const rr = Roofs.quantity(q, inp.v("w") != null ? inp.v("w") : 0, inp.v("pack"));
        o.results.push(Row("Quantità con sfrido", FM.num(rr.gross, 2) + " " + base, true));
        if (rr.packs != null) o.results.push(Row("Confezioni", String(rr.packs), true));
        if (inp.v("pu") != null) {
          const units = rr.packs != null ? rr.packs * (inp.v("pack") != null ? inp.v("pack") : 1) : rr.gross;
          o.results.push(Row("Costo", Money.text(Money.dec(units).mul(Money.dec(inp.v("pu")))), true));
          if (rr.packs != null) o.details.push(Row("Costo", "calcolato sulle confezioni intere"));
        }
      } else {
        o.missing.push("per ordinare in " + base + " serve " + (base === "kg" ? "la densità" : "il volume"));
      }
      o.formulas = ["V = superficie · spessore", "massa = V · densità", "peso = massa · 9,80665 m/s²", "quantità = netto · (1 + sfrido)", "confezioni = ⌈quantità / contenuto⌉"];
      o.assumptions = ["densità indicative, da sostituire con quella della scheda tecnica del prodotto (nessuna certificazione)", "costo: arrotondamento al centesimo sul totale"];
      return o;
    },
  });

  // ---------- Economia ----------
  const ecoModi = ["IVA da imponibile", "Scorporo IVA dal lordo", "Sconti successivi", "Variazione percentuale", "Valore prima della variazione", "Costo unitario"];
  add({
    id: "economia", title: "IVA, sconti e costi", category: "Economia",
    summary: "IVA e scorporo, sconti in cascata, variazioni percentuali e costi unitari, al centesimo.",
    synonyms: ["iva", "scorporo", "imponibile", "lordo", "sconto", "ribasso", "percentuale", "variazione", "costo al metro", "euro al mq", "prezzo", "preventivo"],
    fields: [
      F("modo", "Calcolo", ["choice", ecoModi], { section: "Calcolo" }),
      F("x", "Importo", ["number", "€"], { section: "Dati", when: ["modo", ["IVA da imponibile", "Scorporo IVA dal lordo", "Sconti successivi", "Costo unitario"]] }),
      F("al", "Aliquota IVA", ["number", "%"], { initial: "22", section: "Dati", presets: ["22", "10", "5", "4"], when: ["modo", ["IVA da imponibile", "Scorporo IVA dal lordo"]] }),
      F("sc", "Sconti (es. 10+20)", ["lines", "10+20"], { section: "Dati", when: ["modo", ["Sconti successivi"]] }),
      F("v0", "Valore iniziale", ["number", ""], { section: "Dati", when: ["modo", ["Variazione percentuale"]] }),
      F("v1", "Valore finale", ["number", ""], { section: "Dati", when: ["modo", ["Variazione percentuale", "Valore prima della variazione"]] }),
      F("p", "Variazione", ["number", "%"], { section: "Dati", when: ["modo", ["Valore prima della variazione"]] }),
      F("q", "Quantità", ["number", ""], { section: "Dati", when: ["modo", ["Costo unitario"]] }),
      F("u", "Unità", ["choice", ["m²", "m³", "m (ml)", "pezzo"]], { section: "Dati", when: ["modo", ["Costo unitario"]] })],
    solve(inp) {
      const o = Output();
      let modo = ecoModi.indexOf(inp.c("modo")); if (modo < 0) modo = 0;
      const D = (k) => (inp.v(k) != null ? Money.dec(inp.v(k)) : null);
      if (modo === 0 || modo === 1) {
        const x = D("x"), a = D("al");
        if (x == null || a == null) { o.missing = ["importo e aliquota"]; return o; }
        if (a.neg()) { o.error = "aliquota negativa"; return o; }
        const f = D1.add(a.div(D100));
        const imp = modo === 0 ? Money.round(x) : Money.round(x.div(f));
        const lordo = modo === 0 ? Money.round(imp.mul(f)) : Money.round(x);
        const iva = lordo.sub(imp);
        o.results = [Row("Imponibile", Money.text(imp), modo === 1), Row("IVA " + FM.num(inp.v("al") != null ? inp.v("al") : 0, 0) + "%", Money.text(iva), true),
          Row("Totale", Money.text(lordo), modo === 0)];
        o.formulas = modo === 0 ? ["IVA = imponibile · aliquota", "totale = imponibile + IVA"] : ["imponibile = lordo / (1 + aliquota)", "IVA = lordo − imponibile"];
        o.assumptions = ["arrotondamento commerciale al centesimo; IVA come differenza, così la somma torna esatta", "nessuna valutazione fiscale: aliquota e regime da verificare"];
      } else if (modo === 2) {
        const x = D("x");
        if (x == null) { o.missing = ["importo"]; return o; }
        const parts = inp.t("sc").split(/[+;\n]/).map((p) => HT.trimWS(p)).filter((p) => p !== "");
        let cur = x; const list = [];
        for (const p of parts) {
          const s = Money.parse(p.split("%").join(""));
          if (s == null || s.neg() || s.cmp(D100) > 0) { o.error = "sconto non valido: «" + p + "»"; return o; }
          cur = cur.mul(D1.sub(s.div(D100))); list.push(p.split("%").join("") + "%");
        }
        const fin = Money.round(cur);
        o.results = [Row("Importo scontato", Money.text(fin), true),
          Row("Sconto complessivo", Money.text(Money.round(x).sub(fin)) + (!x.isZero() ? " (" + FM.num(x.sub(cur).div(x).mul(D100).toNumber(), 4) + "%)" : ""))];
        o.formulas = ["sconti in cascata: importo · (1 − s1) · (1 − s2) …, non sommati"];
        o.details = [Row("Sconti applicati", list.length ? list.join(" + ") : "nessuno")];
      } else if (modo === 3) {
        const a = inp.v("v0"), b = inp.v("v1");
        if (a == null || b == null) { o.missing = ["valore iniziale e finale"]; return o; }
        if (a === 0) { o.error = "variazione percentuale non definita con valore iniziale zero"; return o; }
        o.results = [Row("Variazione", FM.num((b - a) / Math.abs(a) * 100, 4) + "%", true), Row("Differenza", FM.num(b - a, 2))];
        o.formulas = ["variazione = (finale − iniziale) / |iniziale|"];
      } else if (modo === 4) {
        const b = inp.v("v1"), p = inp.v("p");
        if (b == null || p == null) { o.missing = ["valore finale e variazione"]; return o; }
        if (!(p > -100)) { o.error = "con una variazione di −100% o meno il valore di partenza non è determinabile"; return o; }
        o.results = [Row("Valore di partenza", FM.num(b / (1 + p / 100), 4), true)];
        o.formulas = ["iniziale = finale / (1 + variazione)"];
      } else {
        const x = D("x"), q = inp.v("q");
        if (x == null || q == null) { o.missing = ["importo e quantità"]; return o; }
        if (!(q > 0)) { o.error = "la quantità dev'essere maggiore di zero"; return o; }
        const u = inp.c("u") === "" ? "m²" : inp.c("u");
        o.results = [Row("Costo unitario", Money.text(x.div(Money.dec(q))) + " / " + u, true)];
        o.formulas = ["costo unitario = importo / quantità"];
      }
      return o;
    },
  });

  // ---------- Riparto ----------
  add({
    id: "riparto", title: "Riparto per millesimi", category: "Economia",
    summary: "Divide una spesa per quote con denominatore dichiarato; i centesimi tornano sempre.",
    synonyms: ["millesimi", "riparto", "condominio", "quote", "ripartizione spese", "tabella millesimale"],
    fields: [
      F("T", "Importo da ripartire", ["number", "€"], { section: "Dati" }),
      F("den", "Denominatore", ["number", ""], { initial: "1000", section: "Dati" }),
      F("rows", "Quote (nome; millesimi)", ["lines", "Interno 1; 250\nInterno 2; 333,33\nInterno 3; 416,67"], { section: "Quote" })],
    solve(inp) {
      const o = Output();
      const p = Lines.parse(inp.t("rows"), 1);
      o.warnings = p.errors;
      const T = inp.v("T"), den = inp.v("den");
      if (T == null || den == null) { o.missing = ["importo e denominatore"]; return o; }
      if (!p.rows.length) { o.missing = ["almeno una quota «nome; millesimi»"]; return o; }
      const shares = p.rows.map((r) => Money.dec(r.values[0]));
      const r = Money.split(Money.round(Money.dec(T)), shares, Money.dec(den));
      if (!r) { o.error = "quote non valide: negative o con somma oltre il denominatore"; return o; }
      const sum = p.rows.reduce((s, x) => s + x.values[0], 0);
      o.table = Table("Riparto", ["Quota", "Millesimi", "Importo"], p.rows.map((x, i) => [x.name, FM.num(x.values[0], 3), Money.text(r.parts[i])]), p.rows.map(() => true), null);
      o.results = [Row("Ripartito", Money.text(r.parts.reduce((a, b) => a.add(b), D0)), true), Row("Millesimi assegnati", FM.num(sum, 3) + " su " + FM.num(den, 3))];
      if (!r.unassigned.isZero()) o.warnings.push("quote inferiori al denominatore: restano da attribuire " + Money.text(r.unassigned));
      o.assumptions = ["ogni quota troncata al centesimo; i centesimi residui alle quote con il resto più alto, a parità nell'ordine dell'elenco"];
      return o;
    },
  });

  // ---------- Scale di stampa ----------
  const scaleStd = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 25000];
  const stampaModi = ["Da misura reale a misura su carta", "Da misura su carta a misura reale", "Scala per far stare il disegno nel foglio"];
  function scaleBar(N) {
    const d = new Drawing();
    d.caption = "Scala grafica 1:" + FM.num(N, 0) + " (misure su carta in mm)";
    const steps = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
    const st = steps.find((s) => s * 1000 / N >= 10);
    const unit = st != null ? st : 1000;
    const mm = unit * 1000 / N;
    for (let i = 0; i < 5; i++) {
      const x = i * mm;
      d.poly([Pt(x, 0), Pt(x + mm, 0), Pt(x + mm, 3), Pt(x, 3)], true, i % 2 === 0 ? "strong" : "thin", i % 2 === 0);
      d.label(Pt(x, 4), FM.num(unit * i, unit < 1 ? 1 : 0), false, true);
    }
    d.label(Pt(5 * mm, 4), FM.num(unit * 5, unit < 1 ? 1 : 0) + " m", false, true);
    return d;
  }
  HT.scaleBar = scaleBar;
  const SM = (i) => ["modo", i.map((k) => stampaModi[k])];
  add({
    id: "stampa", title: "Scale di stampa", category: "Grafica e stampa",
    summary: "Misure su carta e reali a 1:N, scala per far stare un disegno nel foglio, scala grafica.",
    synonyms: ["scala", "1:100", "1:50", "stampa", "plotter", "formato", "a1", "a0", "foglio", "impaginare", "scala grafica", "autocad", "layout"],
    fields: [
      F("modo", "Calcolo", ["choice", stampaModi], { section: "Calcolo" }),
      F("N", "Scala 1:", ["number", ""], { initial: "100", section: "Dati", presets: ["20", "50", "100", "200", "500", "1000", "2000"], when: SM([0, 1]) }),
      F("Lr", "Misura reale", "length", { section: "Dati", when: SM([0]) }),
      F("Lc", "Misura su carta", ["number", "mm"], { section: "Dati", when: SM([1]) }),
      F("W", "Ingombro reale: larghezza", "length", { section: "Dati", when: SM([2]) }),
      F("H", "Ingombro reale: altezza", "length", { section: "Dati", when: SM([2]) }),
      F("fmt", "Foglio", ["choice", Pixels.formats.map((f) => f.name)], { section: "Dati", when: SM([2]) }),
      F("mar", "Margine per lato (con cartiglio)", ["number", "mm"], { initial: "15", section: "Dati", when: SM([2]) })],
    solve(inp) {
      const o = Output();
      let modo = stampaModi.indexOf(inp.c("modo")); if (modo < 0) modo = 0;
      if (modo === 0 || modo === 1) {
        const N = inp.v("N");
        if (N == null || !(N > 0)) { o.missing = ["scala"]; return o; }
        if (modo === 0) {
          const L = inp.v("Lr"); if (L == null) { o.missing = ["misura reale"]; return o; }
          o.results = [Row("Su carta", FM.num(L * 1000 / N, 2) + " mm", true)];
        } else {
          const c = inp.v("Lc"); if (c == null) { o.missing = ["misura su carta"]; return o; }
          o.results = [Row("Misura reale", FM.m(c * N / 1000), true)];
        }
        o.formulas = ["carta (mm) = reale (m) · 1000 / N", "reale (m) = carta (mm) · N / 1000"];
        o.drawings = [scaleBar(N)];
      } else {
        const W = inp.v("W"), H = inp.v("H");
        if (W == null || H == null || !(W > 0) || !(H > 0)) { o.missing = ["larghezza e altezza reali"]; return o; }
        const f = Pixels.formats.find((x) => x.name === inp.c("fmt")) || Pixels.formats[1];
        const m = inp.v("mar") != null ? inp.v("mar") : 0;
        const opts = [];
        for (const [name, fw, fh] of [["verticale", f.w * 10, f.h * 10], ["orizzontale", f.h * 10, f.w * 10]]) {
          const uw = fw - 2 * m, uh = fh - 2 * m;
          if (!(uw > 0 && uh > 0)) continue;
          opts.push([name, Math.max(W * 1000 / uw, H * 1000 / uh), uw, uh]);
        }
        let best = null;
        for (const x of opts) if (best == null || x[1] < best[1]) best = x;
        if (!best) { o.error = "margini più grandi del foglio"; return o; }
        const std = scaleStd.find((s) => Tol.ge(s, best[1]));
        o.results = [Row("Denominatore minimo", "1:" + FM.num(best[1], 1) + " (" + best[0] + ")"),
          Row("Scala standard", std != null ? "1:" + FM.num(std, 0) : "oltre 1:25000", true)];
        const ci = opts.findIndex((x) => x[0] === best[0]);
        o.table = Table("Orientamenti", ["Foglio", "Area utile mm", "1:N minimo", "Scala"],
          opts.map((x) => [f.name + " " + x[0], FM.num(x[2], 0) + " × " + FM.num(x[3], 0), FM.num(x[1], 1), ""]), opts.map(() => true), ci < 0 ? null : ci);
        opts.forEach((x, i) => { const s = scaleStd.find((q) => Tol.ge(q, x[1])); o.table.rows[i][3] = s != null ? "1:" + FM.num(s, 0) : "—"; });
        o.formulas = ["N min = max(L reale mm / L utile, H reale mm / H utile)", "si sceglie la prima scala standard ≥ N min"];
        o.assumptions = ["formato UNI EN ISO 216; margini uguali sui quattro lati", "AutoCAD con disegno in metri: nel layout 1 mm sulla carta = N/1000 unità (il comando /scala lo spiega)"];
        if (std != null) o.drawings = [scaleBar(std)];
      }
      return o;
    },
  });

  // ---------- Colori ----------
  const CS = "Colore (scrivi in uno dei modi)";
  add({
    id: "colori", title: "Colori", category: "Grafica e stampa",
    summary: "HEX, RGB, HSL e HSV in tutte le direzioni; CMYK solo come approssimazione dichiarata.",
    synonyms: ["colore", "colori", "hex", "rgb", "hsl", "hsv", "cmyk", "esadecimale", "palette", "ral"],
    fields: [
      F("hex", "HEX", ["lines", "#D85A30"], { section: CS }),
      F("r", "R", ["number", "0–255"], { section: CS }),
      F("g", "G", ["number", "0–255"], { section: CS }),
      F("b", "B", ["number", "0–255"], { section: CS }),
      F("h", "Tonalità (HSL)", ["number", "°"], { section: CS }),
      F("s", "Saturazione (HSL)", ["number", "%"], { section: CS }),
      F("l", "Luminosità (HSL)", ["number", "%"], { section: CS })],
    solve(inp) {
      const o = Output();
      let c = null;
      const hx = inp.t("hex").trim();
      const r = inp.v("r"), g = inp.v("g"), b = inp.v("b"), h = inp.v("h"), s = inp.v("s"), l = inp.v("l");
      if (r != null && g != null && b != null) {
        if (![r, g, b].every((x) => x >= 0 && x <= 255)) { o.error = "R, G e B vanno da 0 a 255"; return o; }
        c = { r, g, b };
      } else if (h != null && s != null && l != null) {
        if (!(s >= 0 && s <= 100 && l >= 0 && l <= 100)) { o.error = "saturazione e luminosità vanno da 0 a 100"; return o; }
        c = Colors.fromHSL(h, s, l);
      } else if (hx !== "") {
        const x = Colors.hex(hx);
        if (!x) { o.error = "HEX non valido: scrivi #RRGGBB o #RGB"; return o; }
        c = x;
      }
      if (!c) { o.missing = ["un colore in HEX, RGB o HSL"]; return o; }
      const [H, S, L] = Colors.hsl(c), [, sv, v] = Colors.hsv(c), cmyk = Colors.naiveCMYK(c);
      o.results = [Row("HEX", Colors.hexText(c), true),
        Row("RGB", HT.iround(c.r) + ", " + HT.iround(c.g) + ", " + HT.iround(c.b), true),
        Row("HSL", FM.num(H, 0) + "°, " + FM.num(S, 0) + "%, " + FM.num(L, 0) + "%"),
        Row("HSV", FM.num(H, 0) + "°, " + FM.num(sv, 0) + "%, " + FM.num(v, 0) + "%"),
        Row("CMYK approssimato", cmyk.map((x) => FM.num(x, 0)).join(", ") + " %")];
      o.warnings = ["CMYK calcolato senza profilo ICC: solo indicativo, non usarlo per la stampa", "nessuna corrispondenza RAL o Pantone garantita"];
      const d = new Drawing();
      d.caption = "Campione (sRGB)";
      d.swatch = [c.r / 255, c.g / 255, c.b / 255];
      o.drawings = [d];
      return o;
    },
  });

  // ---------- Date ----------
  const dateModi = ["Giorni tra due date", "Data più (o meno) N giorni"];
  add({
    id: "date", title: "Date e scadenze", category: "PDF, immagini e utilità",
    summary: "Giorni solari e lavorativi tra date, scadenze a N giorni, con festività italiane e aggiuntive.",
    synonyms: ["date", "giorni", "scadenza", "lavorativi", "festivi", "calendario", "termine", "giorni solari", "pasqua", "festivita"],
    fields: [
      F("modo", "Calcolo", ["choice", dateModi], { section: "Calcolo" }),
      F("d1", "Data di partenza", "date", { section: "Date" }),
      F("d2", "Data di arrivo", "date", { section: "Date", when: ["modo", ["Giorni tra due date"]] }),
      F("n", "Giorni da aggiungere (negativi per togliere)", ["number", "giorni"], { section: "Date", when: ["modo", ["Data più (o meno) N giorni"]] }),
      F("tipo", "Giorni", ["choice", ["Solari", "Lavorativi"]], { section: "Regole" }),
      F("sab", "Il sabato è lavorativo", "toggle", { section: "Regole" }),
      F("fest", "Altre festività (gg/mm, una per riga)", ["lines", "27/04"], { help: "Es. il patrono: da indicare", section: "Regole" })],
    solve(inp) {
      const o = Output();
      const extra = HT.splitNL(inp.t("fest")).map((x) => HT.trimWS(x)).filter((x) => x !== "");
      const work = inp.c("tipo") === "Lavorativi";
      const sat = inp.f("sab");
      const t1 = inp.v("d1");
      if (t1 == null) { o.missing = ["data di partenza"]; return o; }
      if (inp.c("modo") === dateModi[1]) {
        const n0 = inp.v("n");
        if (n0 == null) { o.missing = ["numero di giorni"]; return o; }
        if (!(n0 === HT.roundAway(n0) && Math.abs(n0) <= 36500)) { o.error = "serve un numero intero di giorni (al massimo 100 anni)"; return o; }
        const n = HT.int(n0);
        const r = work ? Dates.addWorkdays(t1, n, extra, sat) : t1 + n * DAY;
        o.results = [Row("Data", Dates.text(r), true)];
        if (!work && !Dates.isWorkday(r, extra, sat)) o.warnings.push("la data cade in un giorno non lavorativo");
      } else {
        const t2 = inp.v("d2");
        if (t2 == null) { o.missing = ["data di arrivo"]; return o; }
        const solar = Math.round((t2 - t1) / DAY);
        const wd = Dates.workdays(t1, t2, extra, sat);
        o.results = [Row("Giorni solari", String(solar), !work), Row("Giorni lavorativi", String(wd), work)];
        o.details = [Row("Dal", Dates.text(t1)), Row("Al", Dates.text(t2))];
      }
      o.assumptions = ["calendario gregoriano, fuso Europe/Rome", "conteggio con il giorno di partenza escluso e quello di arrivo incluso",
        "festività nazionali italiane (con Lunedì dell'Angelo e, dal 2026, San Francesco) più quelle indicate; il patrono va scritto a mano",
        "non è il calcolo di un termine legale o processuale: quelli hanno regole proprie (sospensioni, proroghe, sabato)"];
      return o;
    },
  });

  // ---------- Conversioni ----------
  const convUnits = {
    Lunghezza: [["mm", 0.001], ["cm", 0.01], ["m", 1], ["km", 1000], ["pollici", 0.0254], ["piedi", 0.3048]],
    Superficie: [["mm²", 1e-6], ["cm²", 1e-4], ["m²", 1], ["ettari", 1e4], ["km²", 1e6], ["piedi²", 0.09290304]],
    Volume: [["cm³", 1e-6], ["litri", 0.001], ["m³", 1], ["piedi³", 0.028316846592]],
    Angolo: [["gradi", Math.PI / 180], ["radianti", 1], ["gon", Math.PI / 200]],
  };
  const convKinds = ["Lunghezza", "Superficie", "Volume", "Angolo"];
  add({
    id: "conversioni", title: "Conversioni", category: "PDF, immagini e utilità",
    summary: "Lunghezze, superfici, volumi e angoli in tutte le unità.",
    synonyms: ["conversione", "converti", "unita", "pollici", "piedi", "ettari", "litri", "radianti", "gon", "mq", "mc"],
    fields: [
      F("k", "Grandezza", ["choice", convKinds], { section: "Conversione" }),
      F("x", "Valore", ["number", ""], { section: "Conversione" }),
      F("u", "Unità del valore", ["choice", ["mm", "cm", "m", "km", "pollici", "piedi", "mm²", "cm²", "m²", "ettari", "km²", "piedi²", "cm³", "litri", "m³", "piedi³", "gradi", "radianti", "gon"]], { section: "Conversione" })],
    solve(inp) {
      const o = Output();
      const k = inp.c("k") === "" ? "Lunghezza" : inp.c("k");
      const x = inp.v("x");
      if (x == null) { o.missing = ["valore"]; return o; }
      const list = convUnits[k] || [];
      const hit = list.find((u) => u[0] === inp.c("u"));
      if (!hit) { o.error = "l'unità «" + inp.c("u") + "» non è una " + k.toLowerCase(); return o; }
      const si = x * hit[1];
      o.results = list.map((u) => Row(u[0], FM.num(si / u[1], Math.max(3, FM.precision)), u[0] === inp.c("u")));
      return o;
    },
  });
})(typeof self !== "undefined" ? self : globalThis);
