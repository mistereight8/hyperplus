// HYPER+ TOOLS sul telefono · moduli di Sources/HyperToolsCatalog.swift (pendenze, scale, rampe, tetti, sottotetti, pixel).
(function (root) {
  "use strict";
  const HT = root.HT;
  const { F, Row, Output, Table, Format: FM, Pt, Drawing, Slopes, Stairs, Ramps, Roofs, Attics, Pixels } = HT;
  const add = (m) => { HT.modules.push(m); return m; };

  // ---------- Pendenze ----------
  function triangle(s, given) {
    const d = new Drawing();
    d.caption = "Schema in proporzione";
    const a = Pt(0, 0), b = Pt(s.L, 0), c = Pt(s.L, s.H);
    d.line(a, b, "thin");
    d.line(b, c, "thin");
    d.line(a, c, "strong");
    d.dim(s.H >= 0 ? b : c, s.H >= 0 ? c : b, -22, FM.num(Math.abs(s.H)), !given.has("H"));
    d.dim(a, b, s.H >= 0 ? -22 : 22, FM.num(s.L), !given.has("L"));
    d.dim(a, c, s.H >= 0 ? 18 : -18, FM.num(s.S), !given.has("S"));
    d.arc(a, 34, 0, s.theta * 180 / Math.PI, FM.pct(s.theta) + "  " + FM.deg(s.theta), !given.has("t"));
    return d;
  }

  add({
    id: "pendenze", title: "Pendenze", category: "Architettura",
    summary: "Due dati qualsiasi tra dislivello, orizzontale, inclinata e pendenza: il resto si ricava.",
    synonyms: ["pendenza", "inclinazione", "angolo", "percentuale", "gradi", "dislivello", "ipotenusa", "falda"],
    fields: [
      F("H", "Dislivello", "length", { help: "Negativo per una discesa" }),
      F("L", "Lunghezza orizzontale", "length"),
      F("S", "Lunghezza inclinata", "length"),
      F("t", "Pendenza", "slope", { unit: "%", help: "Scrivi 8% o 30°" })],
    linked: ["H", "L", "S", "t"], dof: 2,
    solve(inp) {
      const o = Output();
      const r = Slopes.solve(inp.v("H"), inp.v("L"), inp.v("S"), inp.v("t"));
      if (!r.ok) {
        if (Object.keys(inp.values).length < 2) o.missing = ["due dati tra dislivello, lunghezza orizzontale, lunghezza inclinata e pendenza"]; else o.error = r.e;
        return o;
      }
      const s = r.v;
      const given = new Set(Object.keys(inp.values));
      o.results = [
        Row("Pendenza", FM.pct(s.theta), !given.has("t")),
        Row("Angolo", FM.deg(s.theta), !given.has("t")),
        Row("Dislivello", FM.m(s.H), !given.has("H")),
        Row("Lunghezza orizzontale", FM.m(s.L), !given.has("L")),
        Row("Lunghezza inclinata", FM.m(s.S), !given.has("S"))];
      if (s.vertical) o.details.push(Row("Nota", "parete verticale: pendenza percentuale non finita"));
      if (s.percent != null && Math.abs(s.percent) > 100) o.details.push(Row("Nota", "pendenza oltre il 100% (angolo oltre 45°)"));
      o.computed = HT.computed({ H: s.H, L: s.L, S: s.S, t: s.theta }, (k) => given.has(k));
      o.formulas = ["p% = 100 · H / L", "θ = atan(H / L)", "S = √(H² + L²)", "H = L · p% / 100 · L = 100 · H / p%"];
      o.drawings = [triangle(s, given)];
      return o;
    },
  });

  // ---------- Scale ----------
  const stairConf = ["Rettilinea", "A L", "A U"];
  const LIM = "Limiti di progetto (modificabili, non normativi)";

  function stairSection(c, flights, r) {
    const d = new Drawing();
    d.caption = "Sezione sviluppata";
    const pts = [Pt(0, 0)];
    let x = 0, z = 0;
    flights.forEach((ni, i) => {
      for (let j = 0; j < ni; j++) {
        z += c.a;
        pts.push(Pt(x, z));
        if (j < ni - 1) { x += c.p; pts.push(Pt(x, z)); }
      }
      if (i < flights.length - 1) { x += r; pts.push(Pt(x, z)); }
    });
    pts.push(Pt(x + Math.max(c.p, 0.3), z));
    d.poly(pts, false, "strong");
    d.line(Pt(-0.3, 0), Pt(0, 0), "thin");
    d.line(Pt(0, 0), Pt(x, z), "dashed");
    d.dim(Pt(0, 0), Pt(x, 0), -24, FM.num(x), true);
    d.dim(Pt(x + Math.max(c.p, 0.3), 0), Pt(x + Math.max(c.p, 0.3), z), -20, FM.num(z));
    if (c.n >= 2 && pts.length > 3) {
      d.dim(pts[1], pts[2], 14, FM.num(c.p * 100, 1), true);
      d.dim(pts[0], pts[1], 14, FM.num(c.a * 100, 1), true);
    }
    d.label(Pt(x / 2, z * 0.55), c.n + " alzate · " + c.treads + " pedate", false, true);
    return d;
  }

  function stairPlan(c, flights, r, w, conf, gap) {
    const d = new Drawing();
    d.caption = "Pianta schematica (" + (conf === "" ? "Rettilinea" : conf).toLowerCase() + ")";
    const flight = (x0, y0, dirX, dirY, steps) => {
      const len = steps * c.p;
      const ex = x0 + dirX * len, ey = y0 + dirY * len;
      const nx = -dirY * w, ny = dirX * w;
      d.poly([Pt(x0, y0), Pt(ex, ey), Pt(ex + nx, ey + ny), Pt(x0 + nx, y0 + ny)], true, "strong");
      if (steps > 1) {
        for (let s = 1; s < steps; s++) {
          const px = x0 + dirX * s * c.p, py = y0 + dirY * s * c.p;
          d.line(Pt(px, py), Pt(px + nx, py + ny), "thin");
        }
      }
      d.line(Pt(x0 + nx / 2, y0 + ny / 2), Pt(ex + nx / 2, ey + ny / 2), "accent");
    };
    let x = 0, y = 0;
    if (conf === "A U") {
      let dir = 1;
      flights.forEach((ni, i) => {
        const steps = ni - 1;
        const yy = i * (w + gap);
        const x0 = dir > 0 ? 0 : steps * c.p;
        flight(x0, yy + (dir > 0 ? 0 : w), dir, 0, steps);
        if (i < flights.length - 1) {
          const lx = dir > 0 ? steps * c.p : -r;
          d.poly([Pt(lx, yy), Pt(lx + r, yy), Pt(lx + r, yy + 2 * w + gap), Pt(lx, yy + 2 * w + gap)], true, "thin", true);
        }
        dir = -dir;
      });
      const total = ((flights.length ? flights[0] : 2) - 1) * c.p;
      d.dim(Pt(0, 0), Pt(total + r, 0), -22, FM.num(total + r));
      d.dim(Pt(total + r, 0), Pt(total + r, flights.length * w + (flights.length - 1) * gap), -18, FM.num(flights.length * w + (flights.length - 1) * gap));
    } else if (conf === "A L") {
      flights.forEach((ni, i) => {
        const steps = ni - 1;
        if (i % 2 === 0) {
          flight(x, y, 1, 0, steps); x += steps * c.p;
          if (i < flights.length - 1) { d.poly([Pt(x, y), Pt(x + w, y), Pt(x + w, y + w), Pt(x, y + w)], true, "thin", true); y += w; x += w; }
        } else {
          flight(x, y, 0, 1, steps);
          y += steps * c.p;
        }
      });
      d.dim(Pt(0, 0), Pt(x, 0), -22, FM.num(x));
      d.dim(Pt(x, 0), Pt(x, Math.max(y, w)), -18, FM.num(Math.max(y, w)));
    } else {
      flights.forEach((ni, i) => {
        const steps = ni - 1;
        flight(x, 0, 1, 0, steps);
        x += steps * c.p;
        if (i < flights.length - 1) { d.poly([Pt(x, 0), Pt(x + r, 0), Pt(x + r, w), Pt(x, w)], true, "thin", true); x += r; }
      });
      d.dim(Pt(0, 0), Pt(x, 0), -22, FM.num(x), true);
      d.dim(Pt(x, 0), Pt(x, w), -18, FM.num(w));
    }
    return d;
  }

  add({
    id: "scale", title: "Scale", category: "Architettura",
    summary: "Alzate, pedate e sviluppo da dislivello e vincoli; tutte le combinazioni ammissibili.",
    synonyms: ["scala", "gradini", "alzata", "pedata", "blondel", "rampa scala", "pianerottolo", "sviluppo"],
    fields: [
      F("H", "Dislivello da piano a piano", "length", { unit: "cm", section: "Dati" }),
      F("n", "Numero di alzate", "count", { help: "Se lo scrivi, comanda lui", section: "Dati" }),
      F("L", "Sviluppo orizzontale", "length", { unit: "cm", help: "Con il dislivello: tutte le combinazioni", section: "Dati" }),
      F("p", "Pedata fissa", "length", { unit: "cm", help: "Vuota: dalla regola 2a + p", section: "Dati" }),
      F("aMax", "Alzata massima", "length", { unit: "cm", initial: "17", section: LIM }),
      F("aMin", "Alzata minima", "length", { unit: "cm", section: LIM }),
      F("pMin", "Pedata minima", "length", { unit: "cm", section: LIM }),
      F("pMax", "Pedata massima", "length", { unit: "cm", section: LIM }),
      F("B", "2a + p di riferimento", "length", { unit: "cm", initial: "63", section: LIM }),
      F("bMin", "2a + p minimo", "length", { unit: "cm", section: LIM }),
      F("bMax", "2a + p massimo", "length", { unit: "cm", section: LIM }),
      F("k", "Numero di rampe", "count", { initial: "1", section: "Forma" }),
      F("r", "Pianerottolo intermedio", "length", { unit: "cm", initial: "100", section: "Forma" }),
      F("conf", "Configurazione", ["choice", stairConf], { section: "Forma" }),
      F("w", "Larghezza della rampa", "length", { unit: "cm", initial: "100", section: "Forma" }),
      F("vano", "Vano tra le rampe (a U)", "length", { unit: "cm", initial: "10", section: "Forma", when: ["conf", ["A U"]] })],
    solve(inp) {
      const o = Output();
      const H = inp.v("H");
      if (H == null) { o.missing = ["dislivello da piano a piano"]; return o; }
      const lim = { aMax: inp.v("aMax"), aMin: inp.v("aMin"), pMin: inp.v("pMin"), pMax: inp.v("pMax"), bMin: inp.v("bMin"), bMax: inp.v("bMax"), bTarget: 0.63 };
      if (inp.v("B") != null) lim.bTarget = inp.v("B");
      const k = Math.max(1, inp.i("k") != null ? inp.i("k") : 1);
      const r = k > 1 ? (inp.v("r") != null ? inp.v("r") : 0) : 0;
      if (k > 1 && inp.v("r") == null) o.warnings.push("pianerottolo non indicato: considerato nullo");
      const res = Stairs.solve(H, inp.i("n"), inp.v("p"), inp.v("L"), k, r, lim);
      if (!res.ok) {
        if (inp.v("n") == null && inp.v("L") == null && inp.v("aMax") == null) o.missing = ["numero di alzate, alzata massima o sviluppo orizzontale"]; else o.error = res.e;
        return o;
      }
      const s = res.v;
      o.warnings = o.warnings.concat(s.warnings);
      const opts = s.options;
      let chosenIdx = null;
      if (s.chosen) { const i = opts.findIndex((x) => x.n === s.chosen.n); chosenIdx = i < 0 ? null : i; }
      o.table = Table("Combinazioni (" + s.mode + ")", ["Alzate", "Alzata", "Pedate", "Pedata", "2a+p", "Sviluppo", "Esito"],
        opts.map((x) => [String(x.n), FM.cm(x.a), String(x.treads), FM.cm(x.p), FM.cm(x.blondel), FM.m(x.L), x.ok ? "ammessa" : x.issues.join(", ")]),
        opts.map((x) => x.ok), chosenIdx);
      o.table.applyKey = "n";
      o.table.applyValues = opts.map((x) => String(x.n));
      const c = s.chosen;
      if (!c) { o.error = "nessuna soluzione rispetta i limiti indicati: vedi le combinazioni"; return o; }
      const fl = Stairs.distribute(c.n, k);
      o.results = [
        Row("Alzate", String(c.n), inp.v("n") == null),
        Row("Alzata", FM.cm(c.a), true),
        Row("Pedate", String(c.treads), true),
        Row("Pedata", FM.cm(c.p), inp.v("p") == null),
        Row("2a + p", FM.cm(c.blondel)),
        Row("Sviluppo orizzontale", FM.m(c.L), inp.v("L") == null),
        Row("Inclinazione linea dei nasi", FM.deg(c.pitch))];
      if (!c.ok) o.warnings.push("la soluzione indicata non rispetta: " + c.issues.join(", "));
      let z = 0;
      fl.forEach((ni, i) => {
        z += ni * c.a;
        o.details.push(Row("Rampa " + (i + 1), ni + " alzate, " + (ni - 1) + " pedate · arrivo a +" + FM.cm(z)));
      });
      o.details.push(Row("Altezza libera", "non calcolata: serve la geometria dell'intradosso"));
      o.computed = HT.computed({ n: c.n, L: c.L, p: c.p }, (key) => inp.values[key] != null);
      o.formulas = ["n min = ⌈H / a max⌉ · a = H / n", "p = (2a + p) − 2a", "pedate = alzate − rampe (il pianerottolo o il piano fa da ultima pedata)",
        "L = pedate · p + pianerottoli", "inclinazione = atan(a / p)"];
      o.assumptions = ["ogni rampa arriva a un pianerottolo o al piano superiore", "alzate distribuite tra le rampe in parti intere (le prime prendono quella in più)",
        "tolleranza sulle soglie: relativa 10⁻⁹ (3 m con alzata max 15 cm dà 20 alzate, non 21)"];
      const w = inp.v("w") != null ? inp.v("w") : 1.0;
      o.drawings = [stairSection(c, fl, r)];
      if (k > 1 || (inp.c("conf") !== "Rettilinea" && inp.c("conf") !== "")) {
        o.drawings.push(stairPlan(c, fl, r, w, inp.c("conf"), inp.v("vano") != null ? inp.v("vano") : 0.1));
      }
      return o;
    },
  });

  // ---------- Rampe ----------
  const rampBases = ["In proiezione orizzontale", "Sulla superficie inclinata"];
  const rampTerminals = ["Nessuno", "Uno", "Due"];
  const confName = { straight: "rettilinea", ell: "a L", u: "a U" };

  function rampPlan(r, conf, landing, terminals, rt, w) {
    const d = new Drawing();
    d.caption = "Pianta (" + confName[conf] + ")";
    const rect = (x, y, dx, dy, fill, accent) => {
      d.poly([Pt(x, y), Pt(x + dx, y), Pt(x + dx, y + dy), Pt(x, y + dy)], true, fill ? "thin" : "strong", fill);
      if (accent) {
        if (Math.abs(dx) >= Math.abs(dy)) d.line(Pt(x + dx * 0.1, y + dy / 2), Pt(x + dx * 0.9, y + dy / 2), "accent");
        else d.line(Pt(x + dx / 2, y + dy * 0.1), Pt(x + dx / 2, y + dy * 0.9), "accent");
      }
    };
    const run = r.runLength;
    let x = 0;
    if (terminals > 0) { rect(-rt, 0, rt, w, true, false); d.label(Pt(-rt / 2, w / 2), "±0", false, true); }
    if (conf === "straight") {
      for (let i = 0; i < r.runs; i++) {
        rect(x, 0, run, w, false, true); x += run;
        if (i < r.runs - 1) { rect(x, 0, landing, w, true, false); x += landing; }
      }
      if (terminals > 1) rect(x, 0, rt, w, true, false);
      d.dim(Pt(0, 0), Pt(x, 0), -22, FM.num(x), true);
      d.dim(Pt(0, w), Pt(run, w), 14, FM.num(run));
    } else if (conf === "u") {
      for (let i = 0; i < r.runs; i++) {
        const y = i * w;
        rect(0, y, run, w, false, true);
        if (i < r.runs - 1) {
          const lx = i % 2 === 0 ? run : -landing;
          rect(lx, y, landing, 2 * w, true, false);
        }
      }
      d.dim(Pt(0, 0), Pt(run, 0), -22, FM.num(run), true);
      d.dim(Pt(run + landing, 0), Pt(run + landing, r.runs * w), -16, FM.num(r.runs * w));
    } else {
      const firstRuns = Math.trunc((r.runs + 1) / 2);
      for (let i = 0; i < firstRuns; i++) {
        rect(x, 0, run, w, false, true); x += run;
        if (i < firstRuns - 1) { rect(x, 0, landing, w, true, false); x += landing; }
      }
      rect(x, 0, w, w, true, false);
      let y = w;
      for (let i = 0; i < r.runs - firstRuns; i++) {
        rect(x, y, w, run, false, true); y += run;
        if (i < r.runs - firstRuns - 1) { rect(x, y, w, landing, true, false); y += landing; }
      }
      d.dim(Pt(0, 0), Pt(x + w, 0), -22, FM.num(x + w), true);
      d.dim(Pt(x + w, 0), Pt(x + w, y), -16, FM.num(y));
    }
    return d;
  }

  add({
    id: "rampe", title: "Rampe", category: "Architettura",
    summary: "Lunghezza, tratte e ripiani di una rampa; ingombro rettilineo, a L o a U.",
    synonyms: ["rampa", "accessibilita", "disabili", "ripiano", "carrabile", "autorimessa", "pendenza rampa", "tratta"],
    fields: [
      F("H", "Dislivello", "length", { section: "Geometria" }),
      F("t", "Pendenza", "slope", { unit: "%", section: "Geometria" }),
      F("L", "Lunghezza orizzontale", "length", { section: "Geometria" }),
      F("S", "Lunghezza inclinata", "length", { section: "Geometria" }),
      F("lmax", "Lunghezza massima di una tratta", "length", { help: "Vuota: una sola tratta", section: "Tratte e ripiani" }),
      F("base", "La lunghezza massima è misurata", ["choice", rampBases], { section: "Tratte e ripiani" }),
      F("r", "Ripiano intermedio", "length", { initial: "1,50", section: "Tratte e ripiani" }),
      F("term", "Ripiani terminali", ["choice", rampTerminals], { section: "Tratte e ripiani" }),
      F("rt", "Lunghezza ripiano terminale", "length", { initial: "1,50", section: "Tratte e ripiani", when: ["term", ["Uno", "Due"]] }),
      F("w", "Larghezza", "length", { initial: "1,50", section: "Forma" }),
      F("conf", "Configurazione", ["choice", ["Rettilinea", "A L", "A U"]], { section: "Forma" })],
    linked: ["H", "t", "L", "S"], dof: 2,
    solve(inp) {
      const o = Output();
      const given = new Set(Object.keys(inp.values));
      const sr = Slopes.solve(inp.v("H"), inp.v("L"), inp.v("S"), inp.v("t"));
      if (!sr.ok) {
        if ([inp.v("H"), inp.v("L"), inp.v("S"), inp.v("t")].filter((x) => x != null).length < 2) o.missing = ["due dati tra dislivello, pendenza, lunghezza orizzontale e inclinata"];
        else o.error = sr.e;
        return o;
      }
      const s = sr.v;
      const conf = inp.c("conf") === "A L" ? "ell" : (inp.c("conf") === "A U" ? "u" : "straight");
      const term = { Nessuno: 0, Uno: 1, Due: 2 }[inp.c("term")] || 0;
      const sloped = inp.c("base") === rampBases[1];
      const nz = (k) => (inp.v(k) != null ? inp.v(k) : 0);
      const rr = Ramps.solve(s, inp.v("lmax"), sloped, nz("r"), term, nz("rt"), nz("w"), conf);
      if (!rr.ok) { o.error = rr.e; return o; }
      const r = rr.v;
      o.results = [
        Row("Pendenza", FM.pct(s.theta) + "  (" + FM.deg(s.theta) + ")", !given.has("t")),
        Row("Lunghezza orizzontale", FM.m(s.L), !given.has("L")),
        Row("Lunghezza inclinata", FM.m(s.S), !given.has("S")),
        Row("Dislivello", FM.m(s.H), !given.has("H")),
        Row("Tratte", r.runs + " da " + FM.m(r.runLength) + " in pianta", true),
        Row("Ripiani intermedi", String(r.intermediates), true),
        Row("Sviluppo in pianta", FM.m(r.develop), true),
        Row("Ingombro", FM.m(r.footprintX) + " × " + FM.m(r.footprintY))];
      if (inp.v("lmax") != null) o.details.push(Row("Lunghezza massima", sloped ? "misurata sulla superficie inclinata (S)" : "misurata in proiezione orizzontale (L)"));
      if (conf === "ell" && r.runs < 2) o.warnings.push("con una sola tratta la rampa a L non ha la svolta: disegnata rettilinea");
      if (conf === "u" && r.runs < 2) o.warnings.push("con una sola tratta la rampa a U non ha la svolta");
      o.computed = HT.computed({ H: s.H, L: s.L, S: s.S, t: s.theta }, (k) => given.has(k));
      o.formulas = ["L = 100 · H / p%", "S = √(H² + L²)", "tratte = max(1, ⌈L / L max⌉) (o ⌈S / L max⌉)", "ripiani intermedi = tratte − 1",
        "sviluppo = L + ripiani intermedi · r + ripiani terminali"];
      o.assumptions = ["i ripiani sono orizzontali e non contribuiscono al dislivello", "tratte di uguale lunghezza",
        "nessun limite normativo applicato: i valori di tratta e ripiano sono quelli scritti nei campi"];
      o.drawings = [rampPlan(r, (r.runs < 2 && conf === "ell") ? "straight" : conf, nz("r"), term, nz("rt"), Math.max(0.3, inp.v("w") != null ? inp.v("w") : 1.5))];
      return o;
    },
  });

  // ---------- Tetti ----------
  const roofTypes = ["Due falde", "Due falde con colmo imposto", "Monofalda", "Padiglione", "Mansarda"];

  function roofSection(r, tipo, W, z1, z2) {
    const d = new Drawing();
    d.caption = "Sezione trasversale";
    const wallH = Math.max(0.6, (r.ridgeZ - Math.min(z1, z2)) * 0.6);
    if (tipo === "Monofalda") {
      const f = r.faldas[0], t = Math.tan(f.theta);
      const o2 = f.total / Math.sqrt(1 + t * t) - W - f.overhang;
      const a = Pt(-f.overhang, f.edgeZ), b = Pt(W + o2, z1 + (W + o2) * t);
      d.poly([a, b], false, "strong");
      d.line(Pt(0, z1), Pt(0, z1 - wallH), "thin"); d.line(Pt(W, z1 + W * t), Pt(W, z1 - wallH), "thin");
      d.dim(Pt(0, z1 - wallH), Pt(W, z1 - wallH), -18, FM.num(W));
      d.dim(Pt(W, z1), Pt(W, z1 + W * t), -26, FM.num(W * t), true);
      d.arc(Pt(0, z1), 30, 0, f.theta * 180 / Math.PI, FM.pct(f.theta), false);
    } else if (tipo === "Padiglione") {
      const f = r.faldas[0];
      const half = f.proj, mid = half, span = 2 * half;
      d.poly([Pt(-f.overhang, f.edgeZ), Pt(mid, r.ridgeZ), Pt(span + f.overhang, f.edgeZ)], false, "strong");
      d.line(Pt(0, z1), Pt(0, z1 - wallH), "thin"); d.line(Pt(span, z1), Pt(span, z1 - wallH), "thin");
      d.dim(Pt(0, z1 - wallH), Pt(span, z1 - wallH), -18, FM.num(span));
      d.dim(Pt(mid, z1), Pt(mid, r.ridgeZ), -14, FM.num(r.ridgeZ - z1), true);
      d.line(Pt(0, z1), Pt(span, z1), "dashed");
    } else if (tipo === "Mansarda") {
      const lo = r.faldas[0];
      const tl = Math.tan(lo.theta);
      const k = Pt(lo.proj, z1 + lo.proj * tl);
      const edge = Pt(-lo.overhang, lo.edgeZ);
      const top = Pt(W / 2, r.ridgeZ);
      d.poly([edge, k, top, Pt(W - k.x, k.y), Pt(W + lo.overhang, lo.edgeZ)], false, "strong");
      d.line(Pt(0, z1), Pt(0, z1 - wallH), "thin"); d.line(Pt(W, z1), Pt(W, z1 - wallH), "thin");
      d.dim(Pt(0, z1 - wallH), Pt(W, z1 - wallH), -18, FM.num(W));
      d.dim(Pt(0, z1), Pt(lo.proj, z1), -12, FM.num(lo.proj));
      d.dim(Pt(W / 2, z1), Pt(W / 2, r.ridgeZ), -14, FM.num(r.ridgeZ - z1), true);
    } else {
      const f1 = r.faldas[0], f2 = r.faldas[1];
      const x = r.ridgeX != null ? r.ridgeX : W / 2;
      d.poly([Pt(-f1.overhang, f1.edgeZ), Pt(x, r.ridgeZ), Pt(W + f2.overhang, f2.edgeZ)], false, "strong");
      d.line(Pt(0, z1), Pt(0, Math.min(z1, z2) - wallH), "thin"); d.line(Pt(W, z2), Pt(W, Math.min(z1, z2) - wallH), "thin");
      const base = Math.min(z1, z2) - wallH;
      d.dim(Pt(0, base), Pt(W, base), -18, FM.num(W));
      d.dim(Pt(0, base), Pt(x, base), 12, FM.num(x), true);
      d.dim(Pt(x, z1), Pt(x, r.ridgeZ), 14, FM.num(r.ridgeZ - z1), true);
      d.line(Pt(0, z1), Pt(x, z1), "dashed");
      if (f1.overhang > 0) d.dim(Pt(-f1.overhang, f1.edgeZ), Pt(0, f1.edgeZ), -14, FM.num(f1.overhang));
      d.arc(Pt(0, z1), 30, 0, f1.theta * 180 / Math.PI, FM.pct(f1.theta), false);
      d.arc(Pt(W, z2), 30, 180 - f2.theta * 180 / Math.PI, 180, FM.pct(f2.theta), false);
    }
    d.label(Pt(r.ridgeX != null ? r.ridgeX : W / 2, r.ridgeZ), "colmo +" + FM.num(r.ridgeZ), true, true);
    return d;
  }

  function roofPlan(r, tipo, W, D, o1, o2, os) {
    const d = new Drawing();
    d.caption = "Pianta della copertura";
    d.poly([Pt(0, 0), Pt(W, 0), Pt(W, D), Pt(0, D)], true, "dashed");
    if (tipo === "Padiglione") {
      const o = o1;
      const gx0 = -o, gy0 = -o, gx1 = W + o, gy1 = D + o;
      d.poly([Pt(gx0, gy0), Pt(gx1, gy0), Pt(gx1, gy1), Pt(gx0, gy1)], true, "strong");
      const gw = gx1 - gx0, gd = gy1 - gy0;
      if (gd >= gw) {
        const a = Pt(gx0 + gw / 2, gy0 + gw / 2), b = Pt(gx0 + gw / 2, gy1 - gw / 2);
        d.line(a, b, "accent");
        d.line(Pt(gx0, gy0), a, "thin"); d.line(Pt(gx1, gy0), a, "thin");
        d.line(Pt(gx0, gy1), b, "thin"); d.line(Pt(gx1, gy1), b, "thin");
        if (r.ridgeLength > 0) d.dim(a, b, 14, FM.num(r.ridgeLength), true);
      } else {
        const a = Pt(gx0 + gd / 2, gy0 + gd / 2), b = Pt(gx1 - gd / 2, gy0 + gd / 2);
        d.line(a, b, "accent");
        d.line(Pt(gx0, gy0), a, "thin"); d.line(Pt(gx0, gy1), a, "thin");
        d.line(Pt(gx1, gy0), b, "thin"); d.line(Pt(gx1, gy1), b, "thin");
        if (r.ridgeLength > 0) d.dim(a, b, 14, FM.num(r.ridgeLength), true);
      }
      d.dim(Pt(gx0, gy0), Pt(gx1, gy0), -18, FM.num(gw));
      d.dim(Pt(gx1, gy0), Pt(gx1, gy1), -18, FM.num(gd));
    } else if (tipo === "Monofalda") {
      d.poly([Pt(-o1, -os), Pt(W + o2, -os), Pt(W + o2, D + os), Pt(-o1, D + os)], true, "strong");
      d.line(Pt(W * 0.2, D / 2), Pt(W * 0.8, D / 2), "accent");
      d.label(Pt(W / 2, D / 2), "↑ sale", false, true);
      d.dim(Pt(-o1, -os), Pt(W + o2, -os), -18, FM.num(W + o1 + o2));
      d.dim(Pt(W + o2, -os), Pt(W + o2, D + os), -18, FM.num(D + 2 * os));
    } else {
      const x = r.ridgeX != null ? r.ridgeX : W / 2;
      const ox2 = tipo === "Mansarda" ? o1 : o2;
      d.poly([Pt(-o1, -os), Pt(W + ox2, -os), Pt(W + ox2, D + os), Pt(-o1, D + os)], true, "strong");
      d.line(Pt(x, -os), Pt(x, D + os), "accent");
      if (tipo === "Mansarda" && r.faldas.length) {
        const lo = r.faldas[0];
        d.line(Pt(lo.proj, -os), Pt(lo.proj, D + os), "thin");
        d.line(Pt(W - lo.proj, -os), Pt(W - lo.proj, D + os), "thin");
      }
      d.dim(Pt(-o1, -os), Pt(W + ox2, -os), -18, FM.num(W + o1 + ox2));
      d.dim(Pt(W + ox2, -os), Pt(W + ox2, D + os), -18, FM.num(D + 2 * os));
      d.dim(Pt(-o1, D + os), Pt(x, D + os), 14, FM.num(x + o1), true);
    }
    return d;
  }

  const QP = "Quote e pendenze";
  add({
    id: "tetti", title: "Tetti", category: "Architettura",
    summary: "Falde, colmo, sporti, superfici e quantità di copertura per i tetti più comuni.",
    synonyms: ["tetto", "falda", "falde", "colmo", "gronda", "sporto", "padiglione", "mansarda", "copertura", "manto", "coppi", "tegole", "displuvio", "monofalda"],
    fields: [
      F("tipo", "Tipo di tetto", ["choice", roofTypes], { section: "Tipo" }),
      F("W", "Larghezza tra gli appoggi", "length", { section: "Pianta" }),
      F("D", "Lunghezza", "length", { section: "Pianta" }),
      F("z1", "Quota appoggio lato 1", "length", { initial: "0", section: QP }),
      F("z2", "Quota appoggio lato 2", "length", { help: "Vuota: come il lato 1", section: QP, when: ["tipo", ["Due falde", "Due falde con colmo imposto"]] }),
      F("t1", "Pendenza", "slope", { unit: "%", initial: "30", section: QP, when: ["tipo", ["Due falde", "Monofalda", "Padiglione"]] }),
      F("t2", "Pendenza falda 2", "slope", { unit: "%", help: "Vuota: uguale alla falda 1", section: QP, when: ["tipo", ["Due falde"]] }),
      F("zc", "Quota del colmo", "length", { section: QP, when: ["tipo", ["Due falde con colmo imposto"]] }),
      F("xc", "Distanza del colmo dal lato 1", "length", { section: QP, when: ["tipo", ["Due falde con colmo imposto"]] }),
      F("w1", "Proiezione del tratto basso", "length", { section: QP, when: ["tipo", ["Mansarda"]] }),
      F("tLow", "Pendenza tratto basso", "slope", { unit: "°", initial: "60", section: QP, when: ["tipo", ["Mansarda"]] }),
      F("tUp", "Pendenza tratto alto", "slope", { unit: "°", initial: "20", section: QP, when: ["tipo", ["Mansarda"]] }),
      F("o1", "Sporto di gronda", "length", { initial: "0", help: "Orizzontale, lungo la pendenza", section: "Sporti" }),
      F("o2", "Sporto lato 2 (o lato alto)", "length", { help: "Vuoto: come il lato 1", section: "Sporti", when: ["tipo", ["Due falde", "Due falde con colmo imposto", "Monofalda"]] }),
      F("os", "Sporto sulle testate", "length", { help: "Vuoto: come la gronda", section: "Sporti", when: ["tipo", ["Due falde", "Due falde con colmo imposto", "Monofalda", "Mansarda"]] }),
      F("waste", "Sfrido", ["number", "%"], { initial: "10", section: "Quantità" }),
      F("pack", "Superficie per confezione", ["number", "m²"], { help: "Facoltativo", section: "Quantità" })],
    solve(inp) {
      const o = Output();
      const W = inp.v("W"), D = inp.v("D");
      if (W == null || D == null) { o.missing = ["larghezza tra gli appoggi e lunghezza"]; return o; }
      const tipo = inp.c("tipo") === "" ? roofTypes[0] : inp.c("tipo");
      const or = (k, d) => (inp.v(k) != null ? inp.v(k) : d);
      const z1 = or("z1", 0), z2 = or("z2", z1);
      const o1 = or("o1", 0), o2 = or("o2", o1), os = or("os", o1);
      let res;
      if (tipo === "Monofalda") {
        const t = inp.v("t1"); if (t == null) { o.missing = ["pendenza"]; return o; }
        res = Roofs.mono(W, D, z1, Math.tan(t), o1, o2, os);
      } else if (tipo === "Padiglione") {
        const t = inp.v("t1"); if (t == null) { o.missing = ["pendenza"]; return o; }
        res = Roofs.hip(W, D, z1, Math.tan(t), o1);
      } else if (tipo === "Mansarda") {
        const w1 = inp.v("w1"), a = inp.v("tLow"), b = inp.v("tUp");
        if (w1 == null || a == null || b == null) { o.missing = ["proiezione e pendenze dei due tratti"]; return o; }
        res = Roofs.mansard(W, D, z1, w1, Math.tan(a), Math.tan(b), o1, os);
      } else if (tipo === "Due falde con colmo imposto") {
        const zc = inp.v("zc"), xc = inp.v("xc");
        if (zc == null || xc == null) { o.missing = ["quota e posizione del colmo"]; return o; }
        res = Roofs.gableRidge(W, D, z1, z2, zc, xc, o1, o2, os);
      } else {
        const a = inp.v("t1"); if (a == null) { o.missing = ["pendenza"]; return o; }
        const b = or("t2", a);
        res = Roofs.gable(W, D, z1, z2, Math.tan(a), Math.tan(b), o1, o2, os);
      }
      if (!res.ok) { o.error = res.e; return o; }
      const r = res.v;
      o.results.push(Row("Quota del colmo", FM.m(r.ridgeZ), true));
      o.results.push(Row("Altezza del colmo sugli appoggi", FM.m(r.ridgeZ - z1), true));
      if (r.ridgeX != null && tipo.startsWith("Due falde")) o.results.push(Row("Colmo dal lato 1", FM.m(r.ridgeX), true));
      o.results.push(Row(tipo === "Padiglione" ? "Lunghezza del colmo" : "Lunghezza del colmo (con sporti)", FM.m(r.ridgeLength)));
      if (r.hipLength != null) o.results.push(Row("Displuvio", FM.m(r.hipLength), true));
      o.results.push(Row("Superficie di copertura", FM.m2(r.area), true));
      o.results.push(Row("Gronde (lunghezza)", FM.m(r.eavesLength)));
      const shown = tipo === "Padiglione" ? [r.faldas[0], r.faldas[2]] : (tipo === "Mansarda" ? r.faldas.slice(0, 2) : r.faldas);
      for (const f of shown) {
        o.details.push(Row(f.name, FM.pct(f.theta) + " (" + FM.deg(f.theta) + ") · proiezione " + FM.m(f.proj)
          + " · inclinata " + FM.m(f.length) + " (con sporto " + FM.m(f.total) + ") · bordo a " + FM.m(f.edgeZ) + " · " + FM.m2(f.area)));
      }
      const q = Roofs.quantity(r.area, or("waste", 0), inp.v("pack"));
      o.details.push(Row("Quantità con sfrido", FM.m2(q.gross) + (q.packs != null ? " · " + q.packs + " confezioni" : "")));
      o.formulas = ["t = p% / 100 · S = proiezione · √(1 + t²)", "due falde: x = (z2 − z1 + W·t2) / (t1 + t2), H = x · t1",
        "colmo imposto: t1 = (zc − z1) / x, t2 = (zc − z2) / (W − x)", "superficie = proiezione / cos θ",
        "padiglione: colmo = lato lungo − lato corto, H = lato corto · t / 2, displuvio = √(2·(m)² + H²)",
        "bordo di gronda = quota appoggio − sporto · t"];
      o.assumptions = ["quote all'appoggio (filo esterno muro o trave), non al bordo esterno della gronda", "sporti misurati in orizzontale",
        "falde piane; nessuno spessore del pacchetto di copertura"].concat(r.notes);
      o.drawings = [roofSection(r, tipo, W, z1, z2), roofPlan(r, tipo, W, D, o1, o2, os)];
      return o;
    },
  });

  // ---------- Sottotetti ----------
  function atticSection(p, q, strict, mean) {
    const d = new Drawing();
    d.caption = "Sezione interna";
    const W = p[p.length - 1].x;
    d.poly([Pt(0, 0)].concat(p, [Pt(W, 0)]), true, "strong");
    if (q != null) {
      const xs = [];
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i];
        if ((a.y - q) * (b.y - q) < 0) xs.push(a.x + (q - a.y) * (b.x - a.x) / (b.y - a.y));
      }
      const ys = p.map((t) => t.y);
      const topMax = ys.length ? Math.max(...ys) : 0;
      if (q < topMax) {
        let region = [];
        if (xs.length >= 2) region = [Pt(xs[0], q)].concat(p.filter((t) => t.y >= q && t.x > xs[0] && t.x < xs[xs.length - 1]), [Pt(xs[xs.length - 1], q)]);
        else if (xs.length === 1) {
          const left = p[0].y >= q;
          region = left ? [Pt(0, q)].concat(p.filter((t) => t.x < xs[0]), [Pt(xs[0], q)]) : [Pt(xs[0], q)].concat(p.filter((t) => t.x > xs[0]), [Pt(W, q)]);
        } else if ((ys.length ? Math.min(...ys) : 0) >= q) region = [Pt(0, q)].concat(p, [Pt(W, q)]);
        if (region.length >= 3) d.poly(region, true, "accent", true);
      }
      d.line(Pt(-0.3, q), Pt(W + 0.3, q), "dashed");
      d.label(Pt(W + 0.35, q), "soglia " + FM.num(q), true, true);
    }
    d.line(Pt(0, mean), Pt(W, mean), "faint");
    d.label(Pt(-0.35, mean), "h media " + FM.num(mean), false, true);
    d.dim(Pt(0, 0), Pt(W, 0), -18, FM.num(W));
    d.dim(Pt(0, 0), Pt(0, p[0].y), 14, FM.num(p[0].y));
    let top = null;
    for (const t of p) if (top == null || t.y > top.y) top = t;   // max(by:) di Swift: a pari merito il primo
    if (top) d.dim(Pt(top.x, 0), top, -12, FM.num(top.y));
    return d;
  }

  const SEZ = "Sezione (misure nette interne)";
  add({
    id: "sottotetti", title: "Sottotetti", category: "Architettura",
    summary: "Altezza media geometrica, volume e superficie sopra una soglia di altezza.",
    synonyms: ["sottotetto", "altezza media", "mansarda abitabile", "volume", "h media", "soglia", "abitabilita", "recupero sottotetti"],
    fields: [
      F("W", "Larghezza interna", "length", { section: SEZ }),
      F("D", "Profondità", "length", { section: SEZ }),
      F("hg1", "Altezza netta alla gronda (sinistra)", "length", { section: SEZ }),
      F("hg2", "Altezza netta alla gronda (destra)", "length", { help: "Vuota: come la sinistra", section: SEZ }),
      F("hc", "Altezza netta al colmo", "length", { section: SEZ }),
      F("xc", "Distanza del colmo da sinistra", "length", { help: "Vuota: a metà", section: SEZ }),
      F("q", "Soglia di altezza", "length", { help: "Facoltativa", section: "Soglia" }),
      F("cmp", "Conta la parte", ["choice", ["Con altezza ≥ soglia", "Con altezza > soglia"]], { section: "Soglia" })],
    solve(inp) {
      const o = Output();
      const W = inp.v("W"), D = inp.v("D"), hg1 = inp.v("hg1"), hc = inp.v("hc");
      if (W == null || D == null || hg1 == null || hc == null) { o.missing = ["larghezza, profondità, altezza alla gronda e al colmo"]; return o; }
      const hg2 = inp.v("hg2") != null ? inp.v("hg2") : hg1;
      const xc = inp.v("xc") != null ? inp.v("xc") : W / 2;
      const strict = inp.c("cmp").includes(">") && !inp.c("cmp").includes("≥");
      const g = Attics.gable(W, hg1, hg2, hc, xc);
      if (!g.ok) { o.error = g.e; return o; }
      const prof = g.v;
      const sr = Attics.solve(prof, D, inp.v("q"), strict);
      if (!sr.ok) { o.error = sr.e; return o; }
      const a = sr.v;
      o.results = [
        Row("Altezza media geometrica", FM.m(a.meanHeight), true),
        Row("Volume interno", FM.m3(a.volume), true),
        Row("Superficie di pavimento", FM.m2(a.floorArea)),
        Row("Area della sezione", FM.m2(a.sectionArea))];
      const q = inp.v("q");
      if (q != null) {
        o.results.push(Row("Superficie " + (strict ? "> " : "≥ ") + FM.m(q), FM.m2(a.surfaceAbove), true));
        o.details.push(Row("Larghezza sopra soglia", FM.m(a.widthAbove) + " su " + FM.m(W) + " (" + FM.num(100 * a.widthAbove / W, 1) + "%)"));
        if (hg1 === hc && hg2 === hc && hc === q) o.warnings.push("soffitto piano esattamente alla soglia: il risultato dipende dalla scelta ≥ / >");
      }
      o.formulas = ["altezza media = area della sezione / larghezza (gronde uguali: (hg + hc) / 2)", "volume = area della sezione · profondità",
        "sopra soglia (gronde uguali, hg < q < hc): W · D · (hc − q) / (hc − hg)"];
      o.assumptions = ["altezze nette: dal pavimento finito all'intradosso finito, non all'estradosso", "sezione costante lungo la profondità",
        "l'altezza media urbanistica o di abitabilità può avere regole diverse (norme regionali e locali): qui è solo geometrica"];
      o.drawings = [atticSection(prof, q, strict, a.meanHeight)];
      return o;
    },
  });

  // ---------- Pixel e risoluzione ----------
  const pixelModes = ["Pixel da formato e risoluzione", "Formato da pixel e risoluzione", "Risoluzione da pixel e formato"];
  const pixelFormats = ["Personalizzato"].concat(Pixels.formats.map((f) => f.name), Pixels.ratios.map((f) => f.name));

  function pixelSolve(inp) {
    const o = Output();
    let mode = pixelModes.indexOf(inp.c("modo")); if (mode < 0) mode = 0;
    let wcm = inp.v("wcm") != null ? inp.v("wcm") * 100 : null, hcm = inp.v("hcm") != null ? inp.v("hcm") * 100 : null;
    let wpx = inp.v("wpx"), hpx = inp.v("hpx");
    const ppi = inp.v("ppi");
    const ratio = Pixels.ratios.find((x) => x.name === inp.c("formato"));
    const landscape = inp.c("orient") === "Orizzontale";
    let rw = ratio ? ratio.w : null, rh = ratio ? ratio.h : null;
    if (landscape && rw != null && rh != null && rw < rh) { const t = rw; rw = rh; rh = t; }
    if (!landscape && rw != null && rh != null && rw > rh && inp.c("formato") !== "16:9" && inp.c("formato") !== "4:3" && inp.c("formato") !== "3:2") { const t = rw; rw = rh; rh = t; }
    const fill = (pair, ref) => {
      if (!ref || !(ref[0] > 0 && ref[1] > 0)) return pair;
      let [a, b] = pair;
      if (a != null && b == null) b = a * ref[1] / ref[0]; else if (b != null && a == null) a = b * ref[0] / ref[1];
      return [a, b];
    };
    const presetRef = rw != null && rh != null ? [rw, rh] : null;
    if (presetRef) { [wcm, hcm] = fill([wcm, hcm], presetRef); [wpx, hpx] = fill([wpx, hpx], presetRef); }
    if (inp.f("prop")) {
      if (wpx != null && hpx != null) [wcm, hcm] = fill([wcm, hcm], [wpx, hpx]);
      if (wcm != null && hcm != null) [wpx, hpx] = fill([wpx, hpx], [wcm, hcm]);
    }
    for (const v of [wcm, hcm, wpx, hpx, ppi]) if (v != null && v <= 0) { o.error = "le misure devono essere maggiori di zero"; return o; }
    const bleedCm = (inp.v("bleed") != null ? inp.v("bleed") : 0) * 100;
    let outW = 0, outH = 0, effX = 0, effY = 0, sizeW = 0, sizeH = 0;
    if (mode === 0) {
      if (wcm == null || hcm == null || ppi == null) { o.missing = ["larghezza e altezza finite (o un formato) e risoluzione"]; return o; }
      if (!(Math.max(Pixels.px(wcm, ppi), Pixels.px(hcm, ppi)) <= 1000000)) { o.error = "oltre un milione di pixel per lato: controlla unità e risoluzione"; return o; }
      outW = Pixels.round(Pixels.px(wcm, ppi)); outH = Pixels.round(Pixels.px(hcm, ppi));
      sizeW = wcm; sizeH = hcm;
      effX = Pixels.ppi(outW, wcm); effY = Pixels.ppi(outH, hcm);
      o.computed = { wpx: outW, hpx: outH };
    } else if (mode === 1) {
      if (wpx == null || hpx == null || ppi == null) { o.missing = ["pixel di larghezza e altezza e risoluzione"]; return o; }
      if (!(Math.max(wpx, hpx) <= 1000000)) { o.error = "oltre un milione di pixel per lato"; return o; }
      outW = Pixels.round(wpx); outH = Pixels.round(hpx);
      sizeW = Pixels.cm(wpx, ppi); sizeH = Pixels.cm(hpx, ppi);
      effX = ppi; effY = ppi;
      o.computed = { wcm: sizeW / 100, hcm: sizeH / 100 };
    } else {
      if (wpx == null || hpx == null || wcm == null || hcm == null) { o.missing = ["pixel e misure finite di larghezza e altezza"]; return o; }
      if (!(Math.max(wpx, hpx) <= 1000000)) { o.error = "oltre un milione di pixel per lato"; return o; }
      outW = Pixels.round(wpx); outH = Pixels.round(hpx);
      sizeW = wcm; sizeH = hcm;
      effX = Pixels.ppi(wpx, wcm); effY = Pixels.ppi(hpx, hcm);
      o.computed = { ppi: Math.min(effX, effY) };
      if (Math.abs(effX - effY) / Math.max(effX, effY) > 0.005) {
        o.warnings.push("le proporzioni di pixel e formato non coincidono: " + FM.num(effX, 1) + " ppi in larghezza, "
          + FM.num(effY, 1) + " ppi in altezza (l'immagine verrebbe distorta o ritagliata)");
      }
    }
    if (!(Math.max(outW, outH) <= 1000000)) { o.error = "oltre un milione di pixel per lato: controlla unità e risoluzione"; o.computed = {}; return o; }
    const resPpi = mode === 1 ? (ppi != null ? ppi : effX) : Math.min(effX, effY);
    const bleedPx = mode === 2 ? Pixels.round(Pixels.px(bleedCm, resPpi)) : Pixels.round(Pixels.px(bleedCm, ppi != null ? ppi : resPpi));
    const chans = inp.c("ch").includes("4") ? 4 : (inp.c("ch").includes("(1)") ? 1 : 3);
    const bytes = inp.c("bit").startsWith("16") ? 2 : (inp.c("bit").startsWith("32") ? 4 : 1);
    const totW = outW + 2 * bleedPx, totH = outH + 2 * bleedPx;
    o.results = [
      Row("Pixel", FM.int(outW) + " × " + FM.int(outH) + " px", mode === 0),
      Row("Formato finito", FM.num(sizeW, 2) + " × " + FM.num(sizeH, 2) + " cm", mode === 1),
      Row("Risoluzione", Math.abs(effX - effY) < 0.05 ? FM.num(effX, 1) + " ppi" : FM.num(effX, 1) + " × " + FM.num(effY, 1) + " ppi", mode === 2),
      Row("Megapixel", FM.num(outW * outH / 1e6, 2) + " MP")];
    if (bleedCm > 0) {
      o.results.push(Row("Con abbondanza", FM.int(totW) + " × " + FM.int(totH) + " px · " + FM.num(sizeW + 2 * bleedCm, 2) + " × " + FM.num(sizeH + 2 * bleedCm, 2) + " cm", true));
    }
    if (inp.v("safe") != null) {
      const sc = inp.v("safe") * 100;
      o.details.push(Row("Area sicura", FM.num(sizeW - 2 * sc, 2) + " × " + FM.num(sizeH - 2 * sc, 2) + " cm, "
        + FM.int(Pixels.round(Pixels.px(sizeW - 2 * sc, resPpi))) + " × " + FM.int(Pixels.round(Pixels.px(sizeH - 2 * sc, resPpi))) + " px"));
    }
    o.details.push(Row("In pollici", FM.num(sizeW / 2.54, 2) + " × " + FM.num(sizeH / 2.54, 2) + " in"));
    o.details.push(Row("Memoria del raster", Pixels.bytesText(Pixels.memory(totW, totH, chans, bytes)) + " (" + chans + " canali, " + (bytes * 8) + " bit)"));
    if (mode === 0) {
      const presets = [72, 96, 150, 200, 300, 600];
      const ci = presets.findIndex((r) => Math.abs(r - (ppi != null ? ppi : 0)) < 0.01);
      o.table = Table("Confronto risoluzioni per " + FM.num(sizeW, 1) + " × " + FM.num(sizeH, 1) + " cm", ["ppi", "Pixel", "Megapixel", "Memoria"],
        presets.map((r) => {
          const w = Pixels.round(Pixels.px(sizeW + 2 * bleedCm, r)), h = Pixels.round(Pixels.px(sizeH + 2 * bleedCm, r));
          return [FM.num(r, 0), FM.int(w) + " × " + FM.int(h), FM.num(w * h / 1e6, 1), Pixels.bytesText(Pixels.memory(w, h, chans, bytes))];
        }), presets.map(() => true), ci < 0 ? null : ci);
      o.table.applyKey = "ppi";
      o.table.applyValues = presets.map((r) => FM.num(r, 0));
    }
    o.formulas = ["px = cm / 2,54 · ppi", "cm = px · 2,54 / ppi", "ppi = px · 2,54 / cm", "memoria = px L · px H · canali · byte per canale"];
    o.assumptions = ["pixel arrotondati all'intero più vicino; la risoluzione effettiva è ricalcolata sui pixel interi",
      "ppi = risoluzione dell'immagine, non i dpi della stampante", "abbondanza aggiunta su ogni lato alla misura finita",
      "la memoria è quella del raster non compresso, non una stima della RAM del motore di render"];
    const d = new Drawing();
    d.caption = "Formato in proporzione";
    const b = bleedCm;
    if (b > 0) d.poly([Pt(-b, -b), Pt(sizeW + b, -b), Pt(sizeW + b, sizeH + b), Pt(-b, sizeH + b)], true, "dashed");
    d.poly([Pt(0, 0), Pt(sizeW, 0), Pt(sizeW, sizeH), Pt(0, sizeH)], true, "strong");
    if (inp.v("safe") != null) {
      const sc = inp.v("safe") * 100;
      if (sc * 2 < Math.min(sizeW, sizeH)) d.poly([Pt(sc, sc), Pt(sizeW - sc, sc), Pt(sizeW - sc, sizeH - sc), Pt(sc, sizeH - sc)], true, "faint");
    }
    d.dim(Pt(0, 0), Pt(sizeW, 0), -18 - (b > 0 ? 8 : 0), FM.num(sizeW, 1) + " cm · " + FM.int(outW) + " px", mode !== 2);
    d.dim(Pt(sizeW, 0), Pt(sizeW, sizeH), -18 - (b > 0 ? 8 : 0), FM.num(sizeH, 1) + " cm · " + FM.int(outH) + " px", mode !== 2);
    d.label(Pt(sizeW / 2, sizeH / 2), FM.num(resPpi, 0) + " ppi", mode === 2);
    o.drawings = [d];
    return o;
  }

  add({
    id: "pixel", title: "Pixel e risoluzione", category: "Grafica e stampa",
    summary: "Pixel, centimetri e ppi in tutte le direzioni; abbondanza, area sicura, memoria del raster.",
    synonyms: ["dpi", "ppi", "pixel", "risoluzione", "stampa", "render", "formato", "a4", "a3", "a0", "poster", "immagine", "dimensione", "corona"],
    fields: [
      F("modo", "Calcola", ["choice", pixelModes], { section: "Calcolo" }),
      F("formato", "Formato", ["choice", pixelFormats], { section: "Calcolo" }),
      F("orient", "Orientamento", ["choice", ["Verticale", "Orizzontale"]], { section: "Calcolo" }),
      F("wcm", "Larghezza finita", "length", { unit: "cm", section: "Misure" }),
      F("hcm", "Altezza finita", "length", { unit: "cm", section: "Misure" }),
      F("wpx", "Larghezza in pixel", ["number", "px"], { section: "Misure" }),
      F("hpx", "Altezza in pixel", ["number", "px"], { section: "Misure" }),
      F("ppi", "Risoluzione", ["number", "ppi"], { initial: "300", section: "Misure", presets: ["72", "96", "150", "200", "300", "600"] }),
      F("prop", "Mantieni le proporzioni", "toggle", { section: "Misure" }),
      F("bleed", "Abbondanza per lato", "length", { unit: "mm", initial: "0", section: "Stampa" }),
      F("safe", "Margine dell'area sicura", "length", { unit: "mm", section: "Stampa" }),
      F("ch", "Canali", ["choice", ["RGB (3)", "RGBA o CMYK (4)", "Scala di grigi (1)"]], { section: "Memoria del raster" }),
      F("bit", "Profondità", ["choice", ["8 bit", "16 bit", "32 bit (float)"]], { section: "Memoria del raster" })],
    autofill(key, value, texts) {
      if (key !== "formato" && key !== "orient") return {};
      const fmt = key === "formato" ? value : (texts.formato || "");
      const land = (key === "orient" ? value : (texts.orient || "")) === "Orizzontale";
      const f = Pixels.formats.find((x) => x.name === fmt);
      if (!f) return {};
      const w = land ? f.h : f.w, h = land ? f.w : f.h;
      return { wcm: FM.num(w, 1), hcm: FM.num(h, 1) };
    },
    solve: pixelSolve,
  });
})(typeof self !== "undefined" ? self : globalThis);
