// Equivalenza tra Hyper+ Tools sul Mac (Swift) e sul telefono (JavaScript, connect/hub/app/tools).
//   node tools/hypertools-golden.mjs cases <casi.json>              → scrive i casi di prova
//   node tools/hypertools-golden.mjs check <casi.json> <swift.json> → calcola in JS e confronta con l'uscita Swift
// Confronto: testi identici (risultati, avvisi, tabelle, formule, ipotesi, scritte degli schemi); numeri
// (valori calcolati e coordinate degli schemi) con tolleranza relativa 1e-9.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "connect", "hub", "app", "tools");
globalThis.self = globalThis;
for (const f of ["ht-core", "ht-cat-a", "ht-cat-b", "ht-cat-c", "ht-cat-d", "ht-cat-e", "ht-ui"]) require(join(dir, f + ".js"));
const HT = globalThis.HT;

// ---------- Casi ----------
function makeCases() {
  const cases = [];
  const add = (m, name, texts = {}, extra = {}) => {
    const st = HT.newState(m);
    Object.assign(st.texts, texts);
    Object.assign(st.units, extra.units || {});
    cases.push({ id: m.id, name, texts: st.texts, units: st.units, locks: extra.locks || [], order: extra.order || [] });
  };
  const sets = [
    { length: "3", slope: "30%", count: "4", number: "12", date: "15/03/2026" },
    { length: "1,25", slope: "8%", count: "2", number: "250", date: "01/01/2027" },
    { length: "12", slope: "45°", count: "10", number: "0,5", date: "29/02/2028" },
    { length: "0,87", slope: "2,5%", count: "1", number: "1830", date: "24/12/2026" },
  ];
  const fill = (m, s, base = {}) => {
    const st = HT.newState(m);
    const t = Object.assign({}, base);
    for (const f of m.fields) {
      if (t[f.key] != null) continue;
      if (s[f.kind] && !st.texts[f.key]) t[f.key] = s[f.kind];
      if (f.kind === "lines" && f.example) t[f.key] = f.example;
    }
    return t;
  };
  for (const m of HT.modules) {
    if (m.fields.some((f) => f.kind === "files")) continue;       // file e immagini: solo sul dispositivo
    add(m, "iniziale");
    sets.forEach((s, i) => add(m, "dati " + (i + 1), fill(m, s)));
    // ogni scelta, con i dati della prima serie e con i valori iniziali
    for (const f of m.fields.filter((x) => x.kind === "choice")) {
      for (const c of f.choices) {
        add(m, f.key + " = " + c, Object.assign(fill(m, sets[0]), { [f.key]: c }));
        add(m, f.key + " = " + c + " (iniziale)", { [f.key]: c });
      }
    }
    // interruttori accesi
    const toggles = m.fields.filter((f) => f.kind === "toggle");
    if (toggles.length) add(m, "interruttori accesi", Object.assign(fill(m, sets[1]), Object.fromEntries(toggles.map((f) => [f.key, "1"]))));
    // un campo alla volta: gli altri vuoti (incognite, dati mancanti)
    for (const f of m.fields.filter((x) => ["length", "slope", "count", "number", "date"].includes(x.kind))) {
      add(m, "solo " + f.key, { [f.key]: sets[2][f.kind] });
    }
    // errori di lettura: numero scritto male, intero con decimali, unità diverse
    const nf = m.fields.find((x) => ["length", "number"].includes(x.kind));
    if (nf) add(m, "numero scritto male", Object.assign(fill(m, sets[0]), { [nf.key]: "1,2,3" }));
    const cf = m.fields.find((x) => x.kind === "count");
    if (cf) add(m, "intero con decimali", Object.assign(fill(m, sets[0]), { [cf.key]: "2,5" }));
    const lf = m.fields.filter((x) => x.kind === "length");
    if (lf.length) add(m, "unità in mm", fill(m, sets[1]), { units: Object.fromEntries(lf.map((f) => [f.key, "mm"])) });
  }
  // casi mirati
  const M = (id) => HT.module(id);
  add(M("blondel"), "alzata 17", { a: "17" });
  add(M("blondel"), "pedata 30", { p: "30" });
  add(M("blondel"), "coppia 17,5 / 29", { a: "17,5", p: "29" });
  add(M("blondel"), "interna 19 / 25", { a: "19", p: "25", tipo: "Scala interna all'unità (pedata ≥ 25 cm)" });
  add(M("blondel"), "alzata massima 17", { a: "18", aMax: "17" });
  add(M("blondel"), "in metri", { a: "0,165" }, { units: { a: "m" } });
  add(M("pendenze"), "tre dati, ordine", { H: "1", L: "10", S: "12" }, { order: ["L", "S", "H"] });
  add(M("pendenze"), "tre dati, bloccati", { H: "1", L: "10", t: "8%" }, { locks: ["H", "t"], order: ["t", "L", "H"] });
  add(M("scale"), "dislivello 3,05", { H: "3,05" });
  add(M("parcella"), "300.000 € con DL", { V: "300000", qQcI12: "1", qQbIII07: "1" });
  add(M("parcella"), "spese oltre il massimo", { V: "2500000", sp: "30" });
  add(M("requisiti"), "monostanza 1 persona", { modo: "Alloggio monostanza", n: "1", smono: "27", der: "1" });
  add(M("livellazione"), "chiusura", { q0: "10", qf: "9,995" });
  add(M("date"), "lavorativi", { d1: "20/12/2026", d2: "10/01/2027" });
  return cases;
}

// ---------- Uscita JS nello stesso formato del dumper Swift ----------
const rows = (r) => r.map((x) => ({ label: x.label, value: x.value, highlight: !!x.highlight }));
function outJSON(o) {
  const t = o.table;
  return {
    results: rows(o.results), details: rows(o.details), formulas: o.formulas, assumptions: o.assumptions, warnings: o.warnings,
    missing: o.missing, error: o.error == null ? null : o.error, computed: o.computed,
    table: t ? { title: t.title, headers: t.headers, rows: t.rows, ok: t.ok, chosen: t.chosen == null ? null : t.chosen, applyKey: t.applyKey == null ? null : t.applyKey, applyValues: t.applyValues || [] } : null,
    drawings: o.drawings.map((d) => ({
      caption: d.caption,
      polys: d.polys.map((p) => ({ pts: p.pts.map((q) => [q.x, q.y]), closed: !!p.closed, stroke: p.stroke, fill: !!p.fill })),
      dims: d.dims.map((q) => ({ a: [q.a.x, q.a.y], b: [q.b.x, q.b.y], offset: q.offset, text: q.text, highlight: !!q.highlight })),
      labels: d.labels.map((l) => ({ at: [l.at.x, l.at.y], text: l.text, highlight: !!l.highlight, small: !!l.small })),
      arcs: d.arcs.map((a) => ({ center: [a.center.x, a.center.y], radiusPt: a.radiusPt, from: a.from, to: a.to, text: a.text, highlight: !!a.highlight })),
      swatch: d.swatch || null,
    })),
  };
}

// Le date sono secondi dal 1970: Swift usa il fuso di Roma, il telefono il mezzogiorno UTC. Conta solo il giorno.
const dateKeys = new Set();
for (const m of HT.modules) for (const f of m.fields) if (f.kind === "date") dateKeys.add(m.id + "." + f.key);

function diff(a, b, path, out, ctx) {
  if (out.length > 6) return;
  if (typeof a === "number" || typeof b === "number") {
    if (typeof a !== "number" || typeof b !== "number") { out.push(path + ": " + JSON.stringify(a) + " ≠ " + JSON.stringify(b)); return; }
    if (ctx.dateish && Math.abs(a - b) < 86400 / 2) return;
    if (!(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)))) out.push(path + ": " + a + " ≠ " + b);
    return;
  }
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    if (a !== b) out.push(path + ": " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
    return;
  }
  if (Array.isArray(a) !== Array.isArray(b)) { out.push(path + ": tipo diverso"); return; }
  if (Array.isArray(a)) {
    if (a.length !== b.length) out.push(path + ": lunghezza " + a.length + " ≠ " + b.length);
    for (let i = 0; i < Math.min(a.length, b.length); i++) diff(a[i], b[i], path + "[" + i + "]", out, ctx);
    return;
  }
  const keys = new Set(Object.keys(a).concat(Object.keys(b)));
  for (const k of keys) {
    if (!(k in a)) { out.push(path + "." + k + ": solo in JS"); continue; }
    if (!(k in b)) { out.push(path + "." + k + ": solo in Swift"); continue; }
    diff(a[k], b[k], path + "." + k, out, { dateish: ctx.dateish || (path.endsWith(".computed") && ctx.dateKeys && ctx.dateKeys.has(k)) });
  }
}

const [mode, casesPath, swiftPath] = process.argv.slice(2);
if (mode === "cases") {
  const cs = makeCases();
  writeFileSync(casesPath, JSON.stringify(cs));
  console.log("casi scritti: " + cs.length + " su " + HT.modules.length + " moduli");
} else if (mode === "js") {
  // uscita del motore JavaScript nello stesso formato di quella Swift (per provare il confronto)
  const cases = JSON.parse(readFileSync(casesPath, "utf8"));
  writeFileSync(swiftPath, JSON.stringify(cases.map((c) => ({ id: c.id, name: c.name,
    out: outJSON(HT.run(HT.module(c.id), { texts: c.texts, units: c.units, locks: c.locks, order: c.order, images: {} })) }))));
} else if (mode === "check") {
  const cases = JSON.parse(readFileSync(casesPath, "utf8"));
  const swift = JSON.parse(readFileSync(swiftPath, "utf8"));
  if (swift.length !== cases.length) { console.log("FAIL numero di casi diverso: " + swift.length + " ≠ " + cases.length); process.exit(1); }
  let fails = 0, absent = 0;
  const perModule = {};
  cases.forEach((c, i) => {
    const s = swift[i];
    if (s.absent) { absent++; console.log("FAIL modulo assente in Swift: " + c.id); fails++; return; }
    const m = HT.module(c.id);
    const st = { texts: c.texts, units: c.units, locks: c.locks, order: c.order, images: {} };
    const js = outJSON(HT.run(m, st));
    const d = [];
    const dk = new Set([...dateKeys].filter((k) => k.startsWith(c.id + ".")).map((k) => k.split(".")[1]));
    // in "date" anche i valori calcolati sono date
    diff(js, s.out, "", d, { dateish: false, dateKeys: c.id === "date" ? new Set(Object.keys(js.computed)) : dk });
    perModule[c.id] = (perModule[c.id] || 0) + 1;
    if (d.length) { fails++; console.log("FAIL " + c.id + " · " + c.name + "\n     " + d.join("\n     ")); }
  });
  const swiftIds = new Set(swift.filter((s) => !s.absent).map((s) => s.id));
  console.log("casi: " + cases.length + " · moduli confrontati: " + swiftIds.size + " · differenze: " + fails + (absent ? " · assenti: " + absent : ""));
  process.exit(fails ? 1 : 0);
} else {
  console.log("uso: node tools/hypertools-golden.mjs cases <casi.json> | check <casi.json> <swift.json>");
  process.exit(2);
}
