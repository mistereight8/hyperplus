// HYPER+ TOOLS sul telefono · moduli di Sources/HyperToolsCatalogE.swift (strumenti per architetti, 2/2, e alzata–pedata).
(function (root) {
  "use strict";
  const HT = root.HT;
  const { F, Row, Output, Table, Format: FM, Pt, Drawing, Tol, Lines, Money } = HT;
  const add = (m) => { HT.modules.push(m); return m; };
  const or = (v, d) => (v != null ? v : d);
  const eur = (v) => Money.text(Money.dec(v));
  const pct = (v, d = 2) => FM.num(v, d) + " %";
  const m2 = (v) => FM.m2(v);
  const idx = (list, v, d) => { const i = list.indexOf(v); return i < 0 ? d : i; };

  // ---------- Alzata e pedata ----------
  const blondelTipi = ["Scala comune o di uso pubblico (pedata ≥ 30 cm)", "Scala interna all'unità (pedata ≥ 25 cm)"];
  const LIM = "Limiti (modificabili)";
  add({
    id: "blondel", title: "Alzata e pedata (2a + p)", category: "Architettura",
    summary: "Dall'alzata la pedata o dalla pedata l'alzata con la regola 2a + p; verifica di una coppia e combinazioni pronte.",
    synonyms: ["2a+p", "2a + p", "blondel", "alzata", "pedata", "gradino", "gradini", "rapporto alzata pedata", "passo", "62 64", "scala"],
    fields: [
      F("a", "Alzata", "length", { unit: "cm", help: "Scrivi l'alzata, la pedata o entrambe", section: "Gradino" }),
      F("p", "Pedata", "length", { unit: "cm", section: "Gradino" }),
      F("tipo", "Scala", ["choice", blondelTipi], { section: "Gradino" }),
      F("B", "2a + p di riferimento", "length", { unit: "cm", initial: "63", section: LIM }),
      F("bMin", "2a + p minimo", "length", { unit: "cm", initial: "62", section: LIM }),
      F("bMax", "2a + p massimo", "length", { unit: "cm", initial: "64", section: LIM }),
      F("pMin", "Pedata minima", "length", { unit: "cm", help: "Vuota: 30 cm per le scale comuni, 25 cm per quelle interne", section: LIM }),
      F("aMax", "Alzata massima", "length", { unit: "cm", help: "Facoltativa: regolamento edilizio", section: LIM })],
    solve(inp) {
      const o = Output();
      const B = or(inp.v("B"), 0.63);
      if (!(B > 0)) { o.error = "il 2a + p di riferimento deve essere maggiore di zero"; return o; }
      let a = inp.v("a"), p = inp.v("p");
      if (a == null && p == null) { o.missing = ["l'alzata, la pedata o entrambe"]; return o; }
      if (a != null && p == null) { p = B - 2 * a; o.computed.p = p; }
      else if (p != null && a == null) { a = (B - p) / 2; o.computed.a = a; }
      if (!(a > 0 && p > 0)) { o.error = "con questi valori l'alzata o la pedata risultano nulle o negative"; return o; }
      const A = a, P = p;
      const interna = inp.c("tipo") === blondelTipi[1];
      const pMin = or(inp.v("pMin"), interna ? 0.25 : 0.30);
      const bMin = inp.v("bMin"), bMax = inp.v("bMax"), aMax = inp.v("aMax");
      const issues = (x, y) => {
        const r = [];
        if (bMin != null && !Tol.ge(2 * x + y, bMin)) r.push("2a + p sotto il minimo");
        if (bMax != null && !Tol.le(2 * x + y, bMax)) r.push("2a + p oltre il massimo");
        if (!Tol.ge(y, pMin)) r.push("pedata sotto il minimo");
        if (aMax != null && !Tol.le(x, aMax)) r.push("alzata oltre il massimo");
        return r;
      };
      const iss = issues(A, P);
      o.results = [Row("Alzata", FM.cm(A), o.computed.a != null), Row("Pedata", FM.cm(P), o.computed.p != null), Row("2a + p", FM.cm(2 * A + P), true),
        Row("Inclinazione", FM.deg(Math.atan2(A, P)) + " (" + FM.pct(Math.atan2(A, P)) + ")"),
        Row("Esito", iss.length === 0 ? "rispetta i limiti" : iss.join(", "), true)];
      if (inp.v("a") != null && inp.v("p") != null) {
        o.details.push(Row("Con 2a + p = " + FM.cm(B), "pedata " + FM.cm(B - 2 * A) + " per questa alzata, alzata " + FM.cm((B - P) / 2) + " per questa pedata"));
      }
      const alzate = [];
      for (let i = 0; i <= 8; i++) alzate.push(0.15 + i * 0.005);
      const ci = alzate.findIndex((x) => Math.abs(x - A) < 1e-9);
      o.table = Table("Combinazioni con 2a + p = " + FM.cm(B), ["Alzata", "Pedata", "2a + p", "Inclinazione", "Esito"], alzate.map((x) => {
        const y = B - 2 * x;
        const r = y > 0 ? issues(x, y) : ["pedata nulla"];
        return [FM.cm(x), FM.cm(y), FM.cm(2 * x + y), y > 0 ? FM.deg(Math.atan2(x, y)) : "—", r.length === 0 ? "ammessa" : r.join(", ")];
      }), alzate.map((x) => B - 2 * x > 0 && issues(x, B - 2 * x).length === 0), ci < 0 ? null : ci);
      o.table.applyKey = "a";
      o.table.applyValues = alzate.map((x) => FM.num(x * 100, 1));
      const d = new Drawing();
      d.caption = "Tre gradini in proporzione";
      const pts = [Pt(0, 0)];
      for (let i = 0; i < 3; i++) { pts.push(Pt(i * P, (i + 1) * A)); pts.push(Pt((i + 1) * P, (i + 1) * A)); }
      d.poly(pts, false, "strong");
      d.line(Pt(0, A), Pt(2 * P, 3 * A), "dashed");
      d.dim(Pt(0, 0), Pt(0, A), 14, FM.num(A * 100, 1), o.computed.a != null);
      d.dim(Pt(0, A), Pt(P, A), 12, FM.num(P * 100, 1), o.computed.p != null);
      d.label(Pt(2 * P, A * 0.6), "2a + p = " + FM.num((2 * A + P) * 100, 1), true, true);
      o.drawings = [d];
      o.formulas = ["2a + p = passo di riferimento (regola di Blondel)", "pedata = (2a + p) − 2 · alzata", "alzata = ((2a + p) − pedata) / 2", "inclinazione = atan(alzata / pedata)"];
      o.assumptions = ["DM 236/1989, punto 8.1.10 (richiamato per gli edifici pubblici dall'art. 7 del DPR 503/1996): nelle scale comuni o di uso pubblico pedata di almeno 30 cm e 2a + p tra 62 e 64 cm; il punto 4.1.10 dà i criteri generali (andamento regolare e omogeneo)",
        "stesso punto 8.1.10: nelle scale che non sono parte comune né di uso pubblico larghezza minima 0,80 m e stesso rapporto tra alzata e pedata, con pedata di almeno 25 cm; in Veneto per gli edifici aperti al pubblico vale anche la DGR 1428/2011",
        "regolamenti edilizi e norme per i luoghi di lavoro possono fissare valori diversi: i limiti si cambiano nei campi",
        "per dividere un dislivello in alzate uguali usa lo strumento Scale"];
      return o;
    },
  });

  // ---------- Requisiti degli alloggi ----------
  const reqModi = ["Alloggio con stanze", "Alloggio monostanza"];
  add({
    id: "requisiti", title: "Requisiti degli alloggi", category: "Urbanistica ed edilizia",
    summary: "Superfici minime per abitante, camere, soggiorno, monolocali e altezze (DM 5/7/1975), con le deroghe del Salva Casa.",
    synonyms: ["requisiti igienico sanitari", "dm 5 luglio 1975", "altezza minima", "2,70", "2,40", "monolocale", "monostanza", "camera da letto", "9 mq", "14 mq", "28 mq", "agibilita", "abitabilita", "salva casa"],
    fields: [
      F("modo", "Alloggio", ["choice", reqModi], { section: "Alloggio" }),
      F("n", "Persone", "count", { initial: "2", section: "Alloggio" }),
      F("sab", "Superficie abitabile", ["number", "m²"], { help: "Somma dei locali abitabili, al netto", section: "Alloggio", when: ["modo", [reqModi[0]]] }),
      F("sog", "Soggiorno", ["number", "m²"], { section: "Alloggio", when: ["modo", [reqModi[0]]] }),
      F("rows", "Camere da letto", ["lines", "Camera matrimoniale; 14; 2\nCamera; 9; 1"], { help: "Una riga per camera: nome; superficie; posti letto", section: "Alloggio", when: ["modo", [reqModi[0]]] }),
      F("smono", "Superficie del monolocale, servizi compresi", ["number", "m²"], { section: "Alloggio", when: ["modo", [reqModi[1]]] }),
      F("ha", "Altezza dei locali abitabili", "length", { section: "Altezze" }),
      F("hs", "Altezza di bagni, corridoi, ripostigli", "length", { section: "Altezze" }),
      F("der", "Applica le deroghe dell'art. 24 c. 5-bis (Salva Casa)", "toggle", { section: "Deroghe" })],
    solve(inp) {
      const o = Output();
      const der = inp.f("der");
      const n = Math.max(0, or(inp.i("n"), 0));
      const rows = [], oks = [];
      const ad = (name, v, minv, unit, ref) => {
        const ok = v >= minv - 1e-9;
        rows.push([name, FM.num(v, 2) + unit, "≥ " + FM.num(minv, 2) + unit, ref, ok ? "sì" : "manca " + FM.num(minv - v, 2) + unit]);
        oks.push(ok);
      };
      if (inp.c("modo") === reqModi[1]) {
        const s = inp.v("smono");
        if (s != null) {
          if (!(n === 1 || n === 2)) { o.error = "il monostanza è previsto per 1 o 2 persone"; return o; }
          const minv = n === 1 ? (der ? 20 : 28) : (der ? 28 : 38);
          ad("Monostanza per " + n + " " + (n === 1 ? "persona" : "persone"), s, minv, " m²", der ? "art. 24 c. 5-bis" : "DM 5/7/75 art. 3");
        }
      } else {
        if (inp.v("sab") != null && n > 0) ad("Superficie abitabile per " + n + " persone", inp.v("sab"), 14 * Math.min(n, 4) + 10 * Math.max(0, n - 4), " m²", "DM 5/7/75 art. 2");
        if (inp.v("sog") != null) ad("Soggiorno", inp.v("sog"), 14, " m²", "DM 5/7/75 art. 2");
        const { rows: cam, errors } = Lines.parse(inp.t("rows"), 2);
        if (errors.length) { o.error = errors.join("; "); return o; }
        for (const c of cam) {
          const posti = HT.iround(c.values[1]);
          if (!(posti === 1 || posti === 2)) { o.error = c.name + ": posti letto 1 o 2"; return o; }
          ad(c.name + " (" + posti + " " + (posti === 1 ? "posto" : "posti") + ")", c.values[0], posti === 1 ? 9 : 14, " m²", "DM 5/7/75 art. 2");
        }
      }
      if (inp.v("ha") != null) ad("Altezza dei locali abitabili", inp.v("ha"), der ? 2.40 : 2.70, " m", der ? "art. 24 c. 5-bis" : "DM 5/7/75 art. 1");
      if (inp.v("hs") != null) ad("Altezza di servizi e corridoi", inp.v("hs"), 2.40, " m", "DM 5/7/75 art. 1");
      if (!rows.length) { o.missing = ["almeno una superficie o un'altezza"]; return o; }
      const bad = oks.filter((x) => !x).length;
      o.results = [Row("Esito", bad === 0 ? "requisiti rispettati" : bad + " requisiti non rispettati", true)];
      o.table = Table("Requisiti", ["Requisito", "Progetto", "Minimo", "Norma", "Esito"], rows, oks, null);
      o.assumptions = ["DM 5/7/1975: 14 m² per abitante per i primi quattro e 10 m² per i successivi; camere 9 m² (una persona) e 14 m² (due); soggiorno 14 m²; altezza 2,70 m (2,40 m per servizi e disimpegni)",
        "nei Comuni montani sopra i 1000 m l'altezza può scendere a 2,55 m; regolamenti edilizi e leggi regionali (per esempio sui sottotetti) possono fissare valori diversi"];
      if (der) o.warnings.push("deroghe dell'art. 24 c. 5-bis e 5-ter: valgono solo nelle ipotesi previste (requisiti di adattabilità del DM 236/1989, interventi di recupero, ventilazione e soluzioni alternative asseverate) e fino al nuovo decreto sui requisiti igienico-sanitari");
      o.computed = { bad };
      return o;
    },
  });

  // ---------- Parcella ----------
  const gradi = [["E.01 – Edifici rurali, industriali semplici", 0.65], ["E.02 – Edifici rurali, industriali complessi", 0.95],
    ["E.03 – Ostelli, ristoranti, negozi semplici", 0.95], ["E.04 – Alberghi, centri commerciali", 1.20], ["E.05 – Edifici e pertinenze semplici", 0.65],
    ["E.06 – Residenza di tipo corrente", 0.95], ["E.07 – Residenza di pregio", 1.20], ["E.20 – Interventi su edifici esistenti", 0.95],
    ["E.21 – Interventi su edifici esistenti di interesse", 1.20], ["E.22 – Interventi su edifici vincolati", 1.55]].map(([name, g]) => ({ name, g }));
  const PF = "Progetto di fattibilità", PD = "Progetto definitivo", PE = "Progetto esecutivo", EX = "Esecuzione";
  const prestazioni = [["QbI.01", "Relazioni, planimetrie, elaborati grafici", 0.09, PF], ["QbI.02", "Calcolo sommario della spesa, quadro economico", 0.01, PF],
    ["QbI.16", "Prime indicazioni per il PSC", 0.01, PF], ["QbII.01", "Relazioni, elaborati grafici, calcoli", 0.23, PD],
    ["QbII.03", "Disciplinare descrittivo e prestazionale", 0.01, PD], ["QbII.05", "Elenco prezzi, computo metrico, quadro economico", 0.07, PD],
    ["QbII.18", "Elaborati di progettazione antincendio", 0.06, PD], ["QbII.19", "Relazione paesaggistica", 0.02, PD], ["QbII.20", "Requisiti acustici", 0.02, PD],
    ["QbII.21", "Relazione energetica", 0.03, PD], ["QbII.23", "Aggiornamento delle indicazioni per il PSC", 0.01, PD],
    ["QbIII.01", "Relazioni, elaborati grafici, calcoli esecutivi", 0.07, PE], ["QbIII.02", "Particolari costruttivi e decorativi", 0.13, PE],
    ["QbIII.03", "Computo metrico estimativo, incidenza manodopera", 0.04, PE], ["QbIII.04", "Schema di contratto, capitolato, cronoprogramma", 0.02, PE],
    ["QbIII.05", "Piano di manutenzione", 0.02, PE], ["QbIII.07", "Piano di sicurezza e coordinamento", 0.10, PE],
    ["QcI.01", "Direzione lavori, assistenza al collaudo", 0.32, EX], ["QcI.02", "Liquidazione e rendicontazione", 0.03, EX],
    ["QcI.11", "Certificato di regolare esecuzione", 0.04, EX], ["QcI.12", "Coordinamento della sicurezza in esecuzione", 0.25, EX]].map(([code, name, q, phase]) => ({ code, name, q, phase }));
  const qKey = (code) => "q" + code.split(".").join("");
  const qDefault = new Set(["QbII.01", "QbIII.01", "QbIII.02", "QcI.01"]);
  const parametroP = (V) => 0.03 + 10 / Math.pow(V, 0.4);
  const speseMax = (V) => (V <= 1000000 ? 25 : V >= 25000000 ? 10 : 25 - 15 * (V - 1000000) / 24000000);
  const parcellaFields = () => {
    const f = [F("V", "Costo delle opere (V)", ["number", "€"], { section: "Opera" }),
      F("cat", "Categoria (grado di complessità G)", ["choice", gradi.map((g) => g.name)], { initial: gradi[5].name, section: "Opera" })];
    for (const p of prestazioni) f.push(F(qKey(p.code), p.code + " · " + p.name + " (Q " + FM.num(p.q, 2) + ")", "toggle", { initial: qDefault.has(p.code) ? "1" : undefined, section: p.phase }));
    f.push(F("sp", "Spese e oneri accessori", ["number", "%"], { help: "Vuoto = il massimo dell'art. 5", section: "Totale" }));
    f.push(F("cnp", "Contributo integrativo 4 %", "toggle", { initial: "1", section: "Totale" }));
    f.push(F("iva", "IVA 22 %", "toggle", { initial: "1", section: "Totale" }));
    return f;
  };
  add({
    id: "parcella", title: "Parcella (DM 17/6/2016)", category: "Economia",
    summary: "Compenso professionale con i parametri V · G · Q · P, spese forfettarie, contributo integrativo e IVA.",
    synonyms: ["parcella", "compenso", "onorario", "dm 17 giugno 2016", "parametri", "preventivo", "direzione lavori", "progettazione", "tariffa", "corrispettivo", "inarcassa", "dm 143"],
    fields: parcellaFields(),
    solve(inp) {
      const o = Output();
      const V = inp.v("V");
      if (V == null) { o.missing = ["costo delle opere"]; return o; }
      if (!(V > 0)) { o.error = "il costo delle opere deve essere maggiore di zero"; return o; }
      const G = (gradi.find((g) => g.name === inp.c("cat")) || gradi[5]).g;
      const P = parametroP(V);
      const scelte = prestazioni.filter((p) => inp.f(qKey(p.code)));
      if (!scelte.length) { o.missing = ["almeno una prestazione"]; return o; }
      const righe = scelte.map((p) => ({ p, cp: V * G * p.q * P }));
      const cp = righe.reduce((s, r) => s + r.cp, 0);
      const smax = speseMax(V);
      const sp = or(inp.v("sp"), smax);
      if (!(sp >= 0)) { o.error = "le spese non possono essere negative"; return o; }
      if (sp > smax + 1e-9) o.warnings.push("spese oltre il massimo dell'art. 5 (" + pct(smax) + ")");
      const spese = cp * sp / 100;
      const imp = cp + spese;
      const cnp = inp.f("cnp") ? imp * 0.04 : 0;
      const iva = inp.f("iva") ? (imp + cnp) * 0.22 : 0;
      o.results = [Row("Compenso (CP)", eur(cp), true), Row("Spese e oneri (" + pct(sp) + ")", eur(spese)), Row("Imponibile", eur(imp))];
      if (cnp > 0) o.results.push(Row("Contributo integrativo 4 %", eur(cnp)));
      if (iva > 0) o.results.push(Row("IVA 22 %", eur(iva)));
      o.results.push(Row("Totale", eur(imp + cnp + iva), true));
      o.details = [Row("P", FM.num(P * 100, 4) + " %"), Row("G", FM.num(G, 2)), Row("Σ Q", FM.num(scelte.reduce((s, p) => s + p.q, 0), 3))];
      o.table = Table("Prestazioni", ["Codice", "Prestazione", "Q", "Importo"], righe.map((r) => [r.p.code, r.p.name, FM.num(r.p.q, 3), eur(r.cp)]), righe.map(() => true), null);
      o.formulas = ["CP = Σ V · G · Q · P", "P = 0,03 + 10 / V^0,4", "spese ≤ 25 % fino a 1 M€, ≤ 10 % oltre 25 M€, interpolate in mezzo"];
      o.assumptions = ["DM 17/6/2016, tavole Z-1 e Z-2, categoria edilizia; per gli appalti pubblici vale l'allegato I.13 del D.Lgs. 36/2023, che unisce le fasi di fattibilità e definitivo",
        "per gli incarichi privati il compenso è libero: il decreto è un riferimento, non una tariffa obbligatoria",
        "contributo integrativo calcolato sull'imponibile, IVA su imponibile e contributo"];
      o.computed = { cp, P, tot: imp + cnp + iva };
      return o;
    },
  });

  // ---------- Illuminotecnica ----------
  const ambientiLux = [["Ufficio: scrittura, lettura, computer", 500], ["Sala riunioni", 500], ["Disegno tecnico", 750], ["Reception", 300],
    ["Corridoi e disimpegni", 100], ["Scale", 150], ["Servizi igienici", 200], ["Magazzino", 100], ["Negozio: area vendita", 300],
    ["Abitazione: soggiorno (indicativo)", 200], ["Abitazione: cucina, piano di lavoro (indicativo)", 500], ["Personalizzato", 0]];
  add({
    id: "luce", title: "Illuminotecnica", category: "Energia e impianti",
    summary: "Dai lux richiesti al flusso luminoso e al numero di apparecchi, con potenza e disposizione indicativa.",
    synonyms: ["illuminazione", "lux", "lumen", "illuminotecnica", "apparecchi", "faretti", "lampade", "12464", "flusso luminoso", "luce", "led", "plafoniere"],
    fields: [
      F("amb", "Ambiente", ["choice", ambientiLux.map((a) => a[0])], { section: "Ambiente" }),
      F("E", "Illuminamento medio", ["number", "lx"], { help: "Vuoto = valore dell'ambiente scelto", section: "Ambiente" }),
      F("L", "Lunghezza", "length", { section: "Ambiente" }),
      F("W", "Larghezza", "length", { section: "Ambiente" }),
      F("cu", "Fattore di utilizzazione", ["number", ""], { initial: "0,5", help: "Dipende da apparecchio, locale e riflessioni: 0,4–0,7", section: "Apparecchi", presets: ["0,4", "0,5", "0,6", "0,7"] }),
      F("mf", "Fattore di manutenzione", ["number", ""], { initial: "0,8", section: "Apparecchi", presets: ["0,7", "0,8", "0,9"] }),
      F("phi", "Flusso di un apparecchio", ["number", "lm"], { section: "Apparecchi", presets: ["800", "1500", "3000", "4000"] }),
      F("eff", "Efficienza", ["number", "lm/W"], { section: "Apparecchi", presets: ["80", "100", "120", "140"] })],
    solve(inp) {
      const o = Output();
      const amb = ambientiLux.find((a) => a[0] === inp.c("amb")) || ambientiLux[0];
      const E = or(inp.v("E"), amb[1]);
      if (!(E > 0)) { o.missing = ["illuminamento in lux"]; return o; }
      const L = inp.v("L"), W = inp.v("W");
      if (L == null || W == null) { o.missing = ["lunghezza e larghezza del locale"]; return o; }
      if (!(L > 0 && W > 0)) { o.error = "le misure devono essere maggiori di zero"; return o; }
      const cu = or(inp.v("cu"), 0.5), mf = or(inp.v("mf"), 0.8);
      if (!(cu > 0 && cu <= 1 && mf > 0 && mf <= 1)) { o.error = "i fattori vanno da 0 a 1"; return o; }
      const A = L * W;
      const tot = E * A / (cu * mf);
      o.results = [Row("Flusso totale", FM.num(tot, 0) + " lm", true), Row("Superficie", m2(A))];
      o.computed = { phi: tot };
      const phi = inp.v("phi");
      if (phi != null && phi > 0) {
        const n = Math.max(1, Tol.ceil(tot / phi));
        let nx = Math.max(1, HT.iround(Math.sqrt(n * L / W)));
        if (nx > n) nx = n;
        const ny = HT.int(Math.ceil(n / nx));
        o.results.splice(1, 0, Row("Apparecchi", String(n), true));
        o.results.push(Row("Disposizione", nx + " × " + ny + ", passo " + FM.num(L / nx, 2) + " × " + FM.num(W / ny, 2) + " m"));
        o.results.push(Row("Illuminamento ottenuto", FM.num(n * phi * cu * mf / A, 0) + " lx"));
        const eff = inp.v("eff");
        if (eff != null && eff > 0) { const w = n * phi / eff; o.results.push(Row("Potenza", FM.num(w, 0) + " W (" + FM.num(w / A, 1) + " W/m²)")); }
        o.computed.n = n;
      }
      o.formulas = ["Φ totale = E · A / (U · M)", "apparecchi = Φ totale / Φ apparecchio, per eccesso"];
      o.assumptions = ["valori dei luoghi di lavoro dalla UNI EN 12464-1; per le abitazioni non c'è una norma: i valori sono indicativi",
        "metodo del flusso totale: buono per l'ordine di grandezza, non per l'uniformità; per il progetto serve il calcolo illuminotecnico"];
      return o;
    },
  });

  // ---------- Parapetti ----------
  const parCat = [["A – abitazioni e alberghi", 1.0], ["A – scale comuni, balconi, ballatoi", 2.0], ["B – uffici", 1.0], ["B – scale comuni, balconi, ballatoi", 2.0], ["Altro (scrivi Hk)", null]];
  add({
    id: "parapetti", title: "Parapetti e ringhiere", category: "Architettura",
    summary: "Altezza minima, aperture e spinta orizzontale (NTC 2018) con forza e momento sul montante.",
    synonyms: ["parapetto", "parapetti", "ringhiera", "balaustra", "corrimano", "hk", "spinta orizzontale", "ntc 2018", "montante", "sfera 10 cm", "balcone"],
    fields: [
      F("cat", "Categoria d'uso", ["choice", parCat.map((c) => c[0])], { section: "Parapetto" }),
      F("hk", "Hk", ["number", "kN/m"], { section: "Parapetto", when: ["cat", ["Altro (scrivi Hk)"]] }),
      F("h", "Altezza del parapetto", "length", { initial: "1,00", section: "Parapetto" }),
      F("i", "Interasse dei montanti", "length", { section: "Parapetto" }),
      F("ap", "Apertura massima tra gli elementi", ["number", "cm"], { section: "Parapetto" })],
    solve(inp) {
      const o = Output();
      const c = parCat.find((x) => x[0] === inp.c("cat")) || parCat[0];
      const hk = c[1] != null ? c[1] : inp.v("hk");
      if (hk == null || !(hk > 0)) { o.missing = ["carico orizzontale Hk"]; return o; }
      const rows = [], oks = [];
      const h = inp.v("h");
      if (h != null) {
        const ok = h >= 1.0 - 1e-9;
        rows.push(["Altezza", FM.m(h), "≥ 1,00 m", ok ? "sì" : "no"]); oks.push(ok);
        const i = inp.v("i");
        if (i != null && i > 0) {
          const Fz = hk * i, M = Fz * h;
          o.results = [Row("Forza su un montante", FM.num(Fz, 2) + " kN", true), Row("Momento alla base (caratteristico)", FM.num(M, 2) + " kNm"),
            Row("Momento di progetto (γQ 1,5)", FM.num(M * 1.5, 2) + " kNm", true)];
          o.computed = { F: Fz, M };
        }
      }
      const a = inp.v("ap");
      if (a != null) { const ok = a < 10; rows.push(["Apertura", FM.num(a, 1) + " cm", "< 10 cm", ok ? "sì" : "no"]); oks.push(ok); }
      if (!rows.length && !o.results.length) { o.missing = ["altezza, interasse o apertura"]; return o; }
      o.results.unshift(Row("Hk", FM.num(hk, 2) + " kN/m"));
      if (rows.length) o.table = Table("Verifiche geometriche", ["Verifica", "Progetto", "Minimo", "Esito"], rows, oks, null);
      o.formulas = ["F = Hk · interasse", "M = F · altezza (carico al bordo superiore)"];
      o.assumptions = ["NTC 2018, tab. 3.1.II: Hk applicato alla quota del bordo superiore (§3.1.4.3)",
        "DM 236/1989 (8.1.8): parapetto alto almeno 100 cm e inattraversabile da una sfera di 10 cm; regolamenti edilizi e la UNI 10809 possono chiedere di più",
        "il momento è per il montante a sbalzo: fissaggi, vetri e corrimano vanno verificati a parte da un tecnico strutturista"];
      return o;
    },
  });

  // ---------- Livellazione ----------
  add({
    id: "livellazione", title: "Livellazione e quote", category: "Geometria e materiali",
    summary: "Quote dei punti da letture indietro e avanti (livellazione dal mezzo), errore di chiusura e compensazione.",
    synonyms: ["livellazione", "livello", "quote", "letture", "stadia", "dislivello", "caposaldo", "rilievo", "chiusura", "livello laser", "autolivello"],
    fields: [
      F("q0", "Quota del punto di partenza", "length", { initial: "0", section: "Partenza" }),
      F("rows", "Stazioni", ["lines", "A; 1,425; 0,982\nB; 1,610; 1,204\nC; 0,875; 1,733"], { help: "Una riga per stazione: punto battuto in avanti; lettura indietro; lettura avanti (m)", section: "Letture" }),
      F("qf", "Quota nota dell'ultimo punto (facoltativa)", "length", { section: "Chiusura" })],
    solve(inp) {
      const o = Output();
      const { rows, errors } = Lines.parse(inp.t("rows"), 2);
      if (errors.length) { o.error = errors.join("; "); return o; }
      if (!rows.length) { o.missing = ["almeno una stazione"]; return o; }
      const q0 = or(inp.v("q0"), 0);
      let q = q0;
      const quote = [];
      for (const r of rows) { const d = r.values[0] - r.values[1]; q += d; quote.push([r.name, d, q]); }
      const corr = quote.map(() => 0);
      const qf = inp.v("qf");
      if (qf != null) {
        const err = q - qf;
        for (let k = 0; k < quote.length; k++) corr[k] = -err * (k + 1) / quote.length;
        o.results.push(Row("Errore di chiusura", FM.num(err * 1000, 1) + " mm", true));
        o.computed.err = err;
      }
      o.results.unshift(Row("Quota dell'ultimo punto", FM.num(q, 3) + " m", true));
      o.results.push(Row("Dislivello totale", FM.num(q - q0, 3) + " m"));
      o.table = Table("Quote", ["Punto", "Dislivello", "Quota", "Compensata"], quote.map((x, k) => [x[0], FM.num(x[1], 3), FM.num(x[2], 3), FM.num(x[2] + corr[k], 3)]), quote.map(() => true), null);
      o.formulas = ["dislivello = lettura indietro − lettura avanti", "compensazione in parti uguali per stazione"];
      o.assumptions = ["livellazione geometrica dal mezzo; letture in metri", "la tolleranza ammessa dipende dallo strumento e dalla lunghezza del percorso"];
      o.computed.q = q;
      return o;
    },
  });

  // ---------- Ergonomia ----------
  const ergModi = ["Tavolo da pranzo", "Cucina: triangolo di lavoro", "Misure di riferimento"];
  const tavoli = ["Rettangolare, con le testate", "Rettangolare, solo sui lati lunghi", "Rotondo"];
  add({
    id: "ergonomia", title: "Ergonomia e arredo", category: "Architettura",
    summary: "Tavolo per N persone e spazio intorno, triangolo di lavoro della cucina, misure di riferimento per l'arredo.",
    synonyms: ["ergonomia", "arredo", "tavolo", "persone a tavola", "cucina", "triangolo di lavoro", "neufert", "passaggi", "interni", "interior", "sedie", "letto"],
    fields: [
      F("modo", "Tema", ["choice", ergModi], { section: "Tema" }),
      F("n", "Persone", "count", { initial: "6", section: "Tavolo", when: ["modo", [ergModi[0]]] }),
      F("forma", "Forma", ["choice", tavoli], { section: "Tavolo", when: ["modo", [ergModi[0]]] }),
      F("w", "Spazio per persona", ["number", "cm"], { initial: "60", section: "Tavolo", presets: ["55", "60", "70"], when: ["modo", [ergModi[0]]] }),
      F("lib", "Spazio libero intorno", ["number", "cm"], { initial: "90", help: "Sedia scostata e passaggio", section: "Tavolo", presets: ["75", "90", "110"], when: ["modo", [ergModi[0]]] }),
      F("a", "Lavello – piano cottura", "length", { section: "Cucina", when: ["modo", [ergModi[1]]] }),
      F("b", "Piano cottura – frigorifero", "length", { section: "Cucina", when: ["modo", [ergModi[1]]] }),
      F("c", "Frigorifero – lavello", "length", { section: "Cucina", when: ["modo", [ergModi[1]]] })],
    solve(inp) {
      const o = Output();
      const modo = idx(ergModi, inp.c("modo"), 0);
      if (modo === 0) {
        const n = Math.max(1, or(inp.i("n"), 1));
        const w = or(inp.v("w"), 60) / 100, lib = or(inp.v("lib"), 90) / 100;
        if (!(w > 0 && lib >= 0)) { o.error = "misure non valide"; return o; }
        let L, W;
        const forma = idx(tavoli, inp.c("forma"), 0);
        if (forma === 2) {
          const d = Math.max(0.9, n * w / Math.PI);
          L = d; W = d;
          o.results = [Row("Diametro del tavolo", FM.num(d * 100, 0) + " cm", true)];
        } else if (forma === 1) {
          L = Math.max(1.2, Math.trunc((n + 1) / 2) * w); W = 0.85;
          o.results = [Row("Tavolo", FM.num(L * 100, 0) + " × " + FM.num(W * 100, 0) + " cm", true)];
        } else {
          const side = n > 2 ? Math.trunc((n - 2 + 1) / 2) : 1;
          L = Math.max(1.2, side * w); W = n >= 8 ? 0.95 : 0.85;
          o.results = [Row("Tavolo", FM.num(L * 100, 0) + " × " + FM.num(W * 100, 0) + " cm", true)];
        }
        o.results.push(Row("Ingombro con lo spazio intorno", FM.num(L + 2 * lib, 2) + " × " + FM.num(W + 2 * lib, 2) + " m"));
        o.computed = { L, W };
      } else if (modo === 1) {
        const a = inp.v("a"), b = inp.v("b"), c = inp.v("c");
        if (a == null || b == null || c == null) { o.missing = ["i tre lati del triangolo"]; return o; }
        const sides = [["Lavello – piano cottura", a], ["Piano cottura – frigorifero", b], ["Frigorifero – lavello", c]];
        const rows = sides.map((s) => [s[0], FM.m(s[1]), "1,20 – 2,70 m"]);
        const oks = sides.map((s) => s[1] >= 1.2 - 1e-9 && s[1] <= 2.7 + 1e-9);
        const p = a + b + c;
        o.results = [Row("Perimetro", FM.m(p), true), Row("Esito", (p >= 4.0 && p <= 7.9 && !oks.includes(false)) ? "triangolo equilibrato" : "fuori dagli intervalli consigliati", true)];
        o.table = Table("Lati", ["Lato", "Misura", "Consigliato"], rows, oks, null);
        o.assumptions = ["indicazioni NKBA: ogni lato tra 1,2 e 2,7 m, perimetro tra 4,0 e 7,9 m"];
        o.computed = { p };
      } else {
        const ref = [["Piano di lavoro della cucina", "altezza 90 cm (85–95)"], ["Tavolo da pranzo, scrivania", "altezza 72–76 cm"],
          ["Seduta di sedia", "altezza 44–47 cm"], ["Passaggio tra due banchi della cucina", "100–120 cm"], ["Passaggio di servizio", "almeno 60 cm"],
          ["Passaggio principale", "almeno 90 cm"], ["Spazio ai lati del letto", "60–70 cm"], ["Davanti all'armadio", "almeno 90 cm"],
          ["Davanti a wc e lavabo", "almeno 60 cm (accessibile: vedi Accessibilità)"], ["Divano – tavolino", "40–45 cm"]];
        o.results = [Row("Misure", String(ref.length), true)];
        o.table = Table("Riferimenti", ["Elemento", "Misura"], ref, ref.map(() => true), null);
      }
      o.assumptions.push("valori di manualistica (Neufert e pratica dell'arredo): indicativi, non requisiti di legge");
      return o;
    },
  });

  // ---------- Piastrelle ----------
  const pose = [["Dritta (sfrido 10 %)", 10], ["Diagonale (15 %)", 15], ["Spina di pesce (15 %)", 15], ["Grandi formati (8 %)", 8]];
  add({
    id: "piastrelle", title: "Piastrelle e posa", category: "Geometria e materiali",
    summary: "Pezzi, metri quadri e scatole da comprare con lo sfrido della posa, e lo stucco per le fughe.",
    synonyms: ["piastrelle", "pavimento", "rivestimento", "gres", "posa", "fughe", "stucco", "sfrido", "scatole", "mattonelle", "diagonale", "spina di pesce"],
    fields: [
      F("A", "Superficie da rivestire", ["number", "m²"], { section: "Superficie" }),
      F("a", "Piastrella: lato 1", ["number", "cm"], { initial: "60", section: "Piastrella", presets: ["20", "30", "60", "120"] }),
      F("b", "Piastrella: lato 2", ["number", "cm"], { initial: "60", section: "Piastrella", presets: ["20", "60", "120"] }),
      F("s", "Spessore", ["number", "mm"], { initial: "10", section: "Piastrella", presets: ["6", "9", "10", "20"] }),
      F("f", "Fuga", ["number", "mm"], { initial: "3", section: "Piastrella", presets: ["2", "3", "5"] }),
      F("posa", "Posa", ["choice", pose.map((p) => p[0])], { section: "Posa" }),
      F("box", "m² per scatola", ["number", "m²"], { section: "Posa", presets: ["1,08", "1,44"] })],
    solve(inp) {
      const o = Output();
      const A = inp.v("A");
      if (A == null) { o.missing = ["superficie"]; return o; }
      const a = inp.v("a"), b = inp.v("b");
      if (a == null || b == null || !(A > 0) || !(a > 0) || !(b > 0)) { o.error = "superficie e lati devono essere maggiori di zero"; return o; }
      const f = Math.max(0, or(inp.v("f"), 0)), s = Math.max(0, or(inp.v("s"), 0));
      const sf = (pose.find((p) => p[0] === inp.c("posa")) || pose[0])[1];
      const cell = (a * 10 + f) * (b * 10 + f) / 1e6;
      const pezzi = Tol.ceil(A / cell * (1 + sf / 100));
      const buy = A * (1 + sf / 100);
      o.results = [Row("Pezzi", String(pezzi), true), Row("Da comprare", m2(buy), true)];
      const box = inp.v("box");
      if (box != null && box > 0) o.results.push(Row("Scatole", String(Tol.ceil(buy / box))));
      if (f > 0 && s > 0) {
        const kg = (a * 10 + b * 10) / (a * 10 * b * 10) * s * f * 1.6 * A;
        o.results.push(Row("Stucco per le fughe", FM.num(kg, 1) + " kg"));
        o.computed.kg = kg;
      }
      o.formulas = ["pezzi = superficie / ((lato1 + fuga)(lato2 + fuga)) · (1 + sfrido)", "stucco kg = (A + B) / (A · B) · spessore · fuga · 1,6 · superficie (mm)"];
      o.assumptions = ["sfrido di pratica secondo la posa; tagli particolari, zoccolini e scorte non compresi", "densità dello stucco 1,6 kg/dm³: quella esatta è nella scheda del prodotto"];
      o.computed.pezzi = pezzi;
      return o;
    },
  });

  // ---------- Fotovoltaico ----------
  const fvTipi = ["Edificio nuovo (k 0,05 kW/m²)", "Edificio esistente (k 0,025 kW/m²)"];
  add({
    id: "fotovoltaico", title: "Fotovoltaico e obbligo rinnovabili", category: "Energia e impianti",
    summary: "Potenza elettrica minima da rinnovabili (P = k · S), moduli, superficie di tetto e produzione annua.",
    synonyms: ["fotovoltaico", "rinnovabili", "fer", "obbligo rinnovabili", "199/2021", "kwp", "pannelli", "moduli", "potenza", "producibilita", "solare", "red iii"],
    fields: [
      F("tipo", "Edificio", ["choice", fvTipi], { section: "Obbligo" }),
      F("S", "Superficie in pianta dell'edificio al suolo", ["number", "m²"], { section: "Obbligo" }),
      F("pub", "Edificio pubblico (+10 %)", "toggle", { section: "Obbligo" }),
      F("wp", "Potenza di un modulo", ["number", "Wp"], { initial: "430", section: "Moduli", presets: ["400", "430", "450", "500"] }),
      F("am", "Superficie di un modulo", ["number", "m²"], { initial: "1,95", section: "Moduli" }),
      F("y", "Producibilità del sito", ["number", "kWh/kWp·anno"], { help: "Da PVGIS per orientamento e inclinazione reali", section: "Produzione", presets: ["1100", "1200", "1300"] })],
    solve(inp) {
      const o = Output();
      const S = inp.v("S");
      if (S == null) { o.missing = ["superficie in pianta dell'edificio"]; return o; }
      if (!(S > 0)) { o.error = "la superficie deve essere maggiore di zero"; return o; }
      const k = inp.c("tipo") === fvTipi[1] ? 0.025 : 0.05;
      const P = k * S * (inp.f("pub") ? 1.1 : 1);
      o.results = [Row("Potenza minima", FM.num(P, 2) + " kW", true)];
      const wp = inp.v("wp");
      if (wp != null && wp > 0) {
        const n = Tol.ceil(P * 1000 / wp);
        o.results.push(Row("Moduli", n + " (" + FM.num(n * wp / 1000, 2) + " kWp)", true));
        const am = inp.v("am"), y = inp.v("y");
        if (am != null && am > 0) o.results.push(Row("Superficie dei moduli", m2(n * am)));
        if (y != null && y > 0) o.results.push(Row("Produzione annua stimata", FM.num(n * wp / 1000 * y, 0) + " kWh"));
        o.computed.n = n;
      }
      o.formulas = ["P = k · S"];
      o.assumptions = ["D.Lgs. 199/2021, allegato III, come modificato dal D.Lgs. 5/2026: si applica ai titoli edilizi richiesti dal 3 agosto 2026",
        "S = superficie in pianta dell'edificio al livello del terreno (proiezione della sagoma), pertinenze escluse",
        "a parte c'è l'obbligo di copertura dei consumi termici: 60 % per i nuovi edifici, 40 % per le ristrutturazioni importanti di primo livello, 15 % per quelle di secondo livello e per la ristrutturazione dell'impianto (+5 punti per gli edifici pubblici)"];
      o.computed.P = P;
      return o;
    },
  });

  // ---------- Acqua piovana ----------
  const coperture = [["Tetto a falde (tegole, lamiera) 0,8", 0.8], ["Tetto piano non ghiaiato 0,8", 0.8], ["Tetto piano ghiaiato 0,6", 0.6], ["Tetto verde estensivo 0,5", 0.5], ["Tetto verde intensivo 0,3", 0.3]];
  add({
    id: "pioggia", title: "Recupero dell'acqua piovana", category: "Energia e impianti",
    summary: "Acqua raccolta in un anno, fabbisogno per wc e giardino, volume della cisterna.",
    synonyms: ["acqua piovana", "recupero", "cisterna", "serbatoio", "raccolta", "pioggia", "irrigazione", "11445", "riuso", "accumulo"],
    fields: [
      F("A", "Superficie di copertura (in pianta)", ["number", "m²"], { section: "Raccolta" }),
      F("cop", "Copertura", ["choice", coperture.map((c) => c[0])], { section: "Raccolta" }),
      F("h", "Pioggia annua", ["number", "mm"], { help: "Dato della stazione meteo più vicina", section: "Raccolta", presets: ["800", "1000", "1200"] }),
      F("n", "Persone", "count", { section: "Fabbisogno" }),
      F("lpg", "Litri al giorno per persona", ["number", "L"], { initial: "24", help: "Scarichi del wc; con la lavatrice circa 35", section: "Fabbisogno", presets: ["24", "35"] }),
      F("g", "Giardino da irrigare", ["number", "m²"], { section: "Fabbisogno" }),
      F("lg", "Irrigazione", ["number", "L/m²·anno"], { initial: "60", section: "Fabbisogno" })],
    solve(inp) {
      const o = Output();
      const A = inp.v("A"), h = inp.v("h");
      if (A == null || h == null) { o.missing = ["superficie e pioggia annua"]; return o; }
      if (!(A > 0 && h > 0)) { o.error = "superficie e pioggia devono essere maggiori di zero"; return o; }
      const c = (coperture.find((x) => x[0] === inp.c("cop")) || coperture[0])[1];
      const resa = A * h / 1000 * c * 0.9;
      const n = Math.max(0, or(inp.i("n"), 0));
      const fab = n * or(inp.v("lpg"), 24) * 365 / 1000 + or(inp.v("g"), 0) * or(inp.v("lg"), 60) / 1000;
      o.results = [Row("Acqua raccolta in un anno", FM.num(resa, 1) + " m³")];
      if (fab > 0) {
        const v = 0.06 * Math.min(resa, fab);
        o.results.unshift(Row("Volume della cisterna", FM.num(v, 2) + " m³ (" + FM.num(v * 1000, 0) + " L)", true));
        o.results.push(Row("Fabbisogno annuo", FM.num(fab, 1) + " m³"));
        o.results.push(Row("Copertura del fabbisogno", FM.num(Math.min(100, resa / fab * 100), 0) + " %"));
        o.computed.v = v;
      } else o.missing = ["persone o giardino per il fabbisogno"];
      o.formulas = ["resa = superficie · pioggia · coefficiente · 0,9 (filtro)", "cisterna = 6 % del minore tra resa e fabbisogno (circa tre settimane)"];
      o.assumptions = ["metodo semplificato (DIN 1989-1); per il progetto dell'impianto vale la UNI/TS 11445", "si sceglie il serbatoio commerciale subito più grande"];
      o.computed.resa = resa;
      return o;
    },
  });

  // ---------- Ricambi d'aria ----------
  const catAria = ["I (alta)", "II (normale)", "III (moderata)"];
  const inquinamento = ["Edificio a inquinamento molto basso", "Edificio a basso inquinamento", "Edificio non a basso inquinamento"];
  const qPers = [10, 7, 4];
  const qSup = [[0.5, 0.35, 0.2], [1.0, 0.7, 0.4], [2.0, 1.4, 0.8]];
  add({
    id: "ricambi", title: "Ricambi d'aria", category: "Energia e impianti",
    summary: "Portata di aria esterna per persone e superficie (UNI EN 16798-1) e ricambi orari del locale.",
    synonyms: ["ricambi d'aria", "ventilazione", "vmc", "portata", "aria esterna", "16798", "10339", "ricambi orari", "qualita dell'aria", "aerazione"],
    fields: [
      F("L", "Lunghezza", "length", { section: "Locale" }),
      F("W", "Larghezza", "length", { section: "Locale" }),
      F("H", "Altezza", "length", { initial: "2,70", section: "Locale" }),
      F("n", "Persone", "count", { section: "Uso" }),
      F("cat", "Categoria", ["choice", catAria], { initial: catAria[1], section: "Uso" }),
      F("inq", "Materiali e arredi", ["choice", inquinamento], { initial: inquinamento[1], section: "Uso" })],
    solve(inp) {
      const o = Output();
      const L = inp.v("L"), W = inp.v("W"), H = inp.v("H");
      if (L == null || W == null || H == null) { o.missing = ["misure del locale"]; return o; }
      if (!(L > 0 && W > 0 && H > 0)) { o.error = "le misure devono essere maggiori di zero"; return o; }
      const ci = idx(catAria, inp.c("cat"), 1), ii = idx(inquinamento, inp.c("inq"), 1);
      const n = Math.max(0, or(inp.i("n"), 0));
      const A = L * W, V = A * H;
      const q = n * qPers[ci] + A * qSup[ii][ci];
      o.results = [Row("Portata d'aria esterna", FM.num(q, 1) + " L/s (" + FM.num(q * 3.6, 0) + " m³/h)", true),
        Row("Ricambi orari", FM.num(q * 3.6 / V, 2) + " vol/h", true), Row("Volume del locale", FM.m3(V))];
      o.formulas = ["q = persone · qp + superficie · qB", "ricambi = q (m³/h) / volume"];
      o.assumptions = ["valori predefiniti dell'appendice B della UNI EN 16798-1: qp " + FM.num(qPers[ci], 0) + " L/s a persona, qB " + FM.num(qSup[ii][ci], 2) + " L/s·m²",
        "nelle abitazioni si usa spesso un ricambio minimo di 0,5 vol/h; regolamenti e progetto della VMC possono chiedere altro"];
      o.computed = { q, ach: q * 3.6 / V };
      return o;
    },
  });
})(typeof self !== "undefined" ? self : globalThis);
