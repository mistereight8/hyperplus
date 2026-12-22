// Strumenti dell'app del telefono: tutti i moduli si caricano e calcolano senza eccezioni, anche con dati strani.
// Uso: node test/tools_smoke.mjs   (l'equivalenza numerica con il Mac la verifica la CI di Hyper+ su macOS)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.self = globalThis;
for (const f of ["ht-core", "ht-cat-a", "ht-cat-b", "ht-cat-c", "ht-cat-d", "ht-cat-e", "ht-files", "ht-icons", "ht-render", "ht-ui"]) require("../app/tools/" + f + ".js");
const HT = globalThis.HT;
let fails = 0, runs = 0;
const check = (ok, what) => { if (!ok) { fails++; console.log("FAIL " + what); } };
const samples = [{ length: "3", slope: "30%", count: "4", number: "12", date: "15/03/2026" },
  { length: "-2", slope: "-8%", count: "0", number: "-1", date: "31/02/2026" },
  { length: "1,2,3", slope: "abc", count: "2,5", number: "1e400", date: "x" },
  { length: "0", slope: "0", count: "1000", number: "0", date: "01/01/1900" }];
const ids = new Set(HT.modules.map((m) => m.id));
check(ids.size === HT.modules.length, "identificativi unici");
check(HT.modules.length === 51, "51 strumenti (49 del Mac + 2a+p + palette): " + HT.modules.length);
check(ids.has("blondel"), "c'è Alzata e pedata (2a + p)");
for (const m of HT.modules) {
  check(HT.categories.includes(m.category), m.id + ": categoria nota");
  check(HT.iconSVG(m).startsWith("<svg"), m.id + ": icona");
  for (const s of samples) {
    const st = HT.newState(m);
    for (const f of m.fields) { if (s[f.kind] != null) st.texts[f.key] = s[f.kind]; if (f.kind === "lines" && f.example) st.texts[f.key] = f.example; }
    for (const f of m.fields.filter((x) => x.kind === "choice")) for (const c of f.choices) {
      const s2 = JSON.parse(JSON.stringify(st)); HT.setChoice(m, s2, f.key, c);
      try {
        const o = HT.run(m, s2); runs++;
        const svg = HT.drawingsSVG(o.drawings, 360, 220);
        check(!/NaN|undefined|Infinity/.test(svg), m.id + ": schema senza NaN (" + f.key + " = " + c + ")");
        check(!/NaN|undefined/.test(JSON.stringify(o.results)), m.id + ": risultati leggibili");
        HT.outputText(m, s2, o);
      } catch (e) { check(false, m.id + ": " + e.message); }
    }
    try { HT.run(m, st); runs++; } catch (e) { check(false, m.id + ": " + e.message); }
  }
}
// 2a + p: valori noti
const b = HT.module("blondel"), st = HT.newState(b);
st.texts.a = "17";
let o = HT.run(b, st);
check(Math.abs(o.computed.p - 0.29) < 1e-12, "alzata 17 cm → pedata 29 cm");
check(o.results.find((r) => r.label === "Esito").value === "pedata sotto il minimo", "pedata 29 < 30 cm segnalata");
st.texts.a = "16,5"; o = HT.run(b, st);
check(o.results.find((r) => r.label === "Esito").value === "rispetta i limiti", "16,5 / 30 rispetta i limiti");
check(o.table.chosen === 3 && o.table.applyValues[3] === "16,5", "riga scelta nella tabella");
console.log("calcoli: " + runs + " · errori: " + fails);
process.exit(fails ? 1 : 0);
