// HYPER+ TOOLS sul telefono · moduli di Sources/HyperToolsCatalogD.swift (strumenti per architetti, 1/2).
(function (root) {
  "use strict";
  const HT = root.HT;
  const { F, Row, Output, Table, Format: FM, Num, Lines, Money } = HT;
  const add = (m) => { HT.modules.push(m); return m; };
  const or = (v, d) => (v != null ? v : d);
  const eur = (v) => Money.text(Money.dec(v));
  const pct = (v, d = 2) => FM.num(v, d) + " %";
  const m2 = (v) => FM.m2(v);
  const cm = (v) => FM.num(v, 0) + " cm";

  function taggedLines(text) {
    const rows = [], errs = [];
    HT.splitNL(text).forEach((raw, i) => {
      const l = HT.trimWS(raw);
      if (l === "" || l.startsWith("#")) return;
      const p = l.split(";").map((x) => HT.trimWS(x));
      if (p.length !== 3) { errs.push("riga " + (i + 1) + ": servono 3 voci separate da ; (nome; superficie; tipo)"); return; }
      const r = Num.parse(p[1]);
      if ("value" in r) rows.push({ name: p[0] === "" ? "Riga " + (i + 1) : p[0], value: r.value, tag: p[2] });
      else if (r.empty) errs.push("riga " + (i + 1) + ": manca la superficie");
      else errs.push("riga " + (i + 1) + ": " + r.invalid);
    });
    return { rows, errors: errs };
  }

  // ---------- Tolleranze costruttive ----------
  const tolDate = ["Realizzato entro il 24 maggio 2024", "Realizzato dopo il 24 maggio 2024"];
  function tolleranza(su, entro) {
    if (!entro || su == null) return { pct: 2, rule: "2 % (comma 1)", boundary: false };
    const s = su;
    const b = [60, 100, 300, 500].some((x) => Math.abs(s - x) < 1e-9);
    if (s > 500) return { pct: 2, rule: "2 %: superficie utile oltre 500 m² (comma 1-bis, lett. a)", boundary: b };
    if (s >= 300) return { pct: 3, rule: "3 %: superficie utile tra 300 e 500 m² (lett. b)", boundary: b };
    if (s >= 100) return { pct: 4, rule: "4 %: superficie utile tra 100 e 300 m² (lett. c)", boundary: b };
    if (s >= 60) return { pct: 5, rule: "5 %: superficie utile tra 60 e 100 m² (lett. d)", boundary: b };
    return { pct: 6, rule: "6 %: superficie utile sotto i 60 m² (lett. d-bis)", boundary: b };
  }
  add({
    id: "tolleranze", title: "Tolleranze costruttive", category: "Urbanistica ed edilizia",
    summary: "Se lo scostamento tra misura di progetto e misura rilevata rientra nelle tolleranze dell'art. 34-bis (Salva Casa).",
    synonyms: ["tolleranze", "tolleranza", "34-bis", "34 bis", "salva casa", "difformita", "scostamento", "2%", "rilievo", "stato legittimo", "difformità"],
    fields: [
      F("prog", "Misura nel titolo abilitativo", ["number", ""], { help: "Altezza, distacco, cubatura, superficie coperta… in qualsiasi unità", section: "Misura" }),
      F("ril", "Misura rilevata", ["number", ""], { help: "Nella stessa unità", section: "Misura" }),
      F("su", "Superficie utile dell'unità immobiliare", ["number", "m²"], { section: "Unità immobiliare" }),
      F("data", "Intervento", ["choice", tolDate], { section: "Unità immobiliare" })],
    solve(inp) {
      const o = Output();
      const p = inp.v("prog"), r = inp.v("ril");
      if (p == null || r == null) { o.missing = ["misura di progetto e misura rilevata"]; return o; }
      if (!(p > 0 && r >= 0)) { o.error = "la misura di progetto deve essere maggiore di zero"; return o; }
      const entro = inp.c("data") !== tolDate[1];
      const su = inp.v("su");
      if (entro && su == null) { o.missing = ["superficie utile dell'unità (serve per gli interventi entro il 24/5/2024)"]; return o; }
      if (su != null && su <= 0) { o.error = "la superficie utile deve essere maggiore di zero"; return o; }
      const t = tolleranza(su, entro);
      const dev = (r - p) / p * 100;
      const ok = Math.abs(dev) <= t.pct + 1e-9;
      o.results = [Row("Scostamento", (dev >= 0 ? "+" : "") + pct(dev), true), Row("Tolleranza ammessa", pct(t.pct, 0)),
        Row("Esito", ok ? "entro la tolleranza" : "oltre la tolleranza", true),
        Row("Misure ammesse", FM.num(p * (1 - t.pct / 100)) + " – " + FM.num(p * (1 + t.pct / 100)))];
      o.formulas = ["scostamento = (rilevata − progetto) / progetto · 100"];
      o.assumptions = [t.rule,
        "la tolleranza vale per ogni singola misura (altezza, distacchi, cubatura, superficie coperta e ogni altro parametro) del titolo abilitativo",
        "non sono tolleranze le difformità che violano la disciplina urbanistica o le norme tecniche: il comma 2 (tolleranze esecutive) e i commi 2-bis, 3-bis e 3-ter vanno verificati a parte"];
      if (t.boundary) o.warnings.push("superficie utile esattamente sul limite di uno scaglione: la lettura della norma qui segue le linee guida del MIT (scaglione superiore incluso); verificala con il Comune");
      if (!ok) o.warnings.push("oltre la tolleranza: serve valutare la difformità (artt. 34, 36-bis DPR 380/2001)");
      o.computed = { dev, tol: t.pct };
      return o;
    },
  });

  // ---------- Superficie catastale ----------
  add({
    id: "catastale", title: "Superficie catastale e commerciale", category: "Urbanistica ed edilizia",
    summary: "Superficie delle abitazioni con i coefficienti del DPR 138/1998 (allegato C): accessori, balconi, giardini.",
    synonyms: ["superficie commerciale", "superficie catastale", "dpr 138", "138/98", "balconi", "terrazze", "giardino", "cantina", "soffitta", "valutazione", "compravendita", "omi", "tari"],
    fields: [
      F("a", "Vani principali e accessori diretti (lordi)", ["number", "m²"], { help: "Muri interni e perimetrali fino a 50 cm, muri in comune al 50 % fino a 25 cm", section: "Superfici" }),
      F("bc", "Cantine e soffitte comunicanti", ["number", "m²"], { section: "Accessori indiretti" }),
      F("bn", "Cantine e soffitte non comunicanti", ["number", "m²"], { section: "Accessori indiretti" }),
      F("cc", "Balconi e terrazze comunicanti", ["number", "m²"], { section: "Balconi e terrazze" }),
      F("cn", "Balconi e terrazze non comunicanti", ["number", "m²"], { section: "Balconi e terrazze" }),
      F("d", "Giardino o corte esclusivi", ["number", "m²"], { section: "Aree scoperte" })],
    solve(inp) {
      const o = Output();
      const a = inp.v("a");
      if (a == null) { o.missing = ["superficie dei vani principali"]; return o; }
      const bc = or(inp.v("bc"), 0), bn = or(inp.v("bn"), 0), cc = or(inp.v("cc"), 0), cn = or(inp.v("cn"), 0), d = or(inp.v("d"), 0);
      if (![a, bc, bn, cc, cn, d].every((x) => x >= 0)) { o.error = "le superfici non possono essere negative"; return o; }
      const rows = [["Vani principali e accessori diretti", a, "100 %", a], ["Cantine, soffitte comunicanti", bc, "50 %", bc * 0.5],
        ["Cantine, soffitte non comunicanti", bn, "25 %", bn * 0.25]];
      const c25 = Math.min(cc, 25), cRest = cc - c25;
      const n25 = Math.min(cn, Math.max(0, 25 - cc)), nRest = cn - n25;
      if (cc > 0) rows.push(["Balconi comunicanti (fino a 25 m² / oltre)", cc, "30 % / 10 %", c25 * 0.30 + cRest * 0.10]);
      if (cn > 0) rows.push(["Balconi non comunicanti (fino a 25 m² / oltre)", cn, "15 % / 5 %", n25 * 0.15 + nRest * 0.05]);
      if (d > 0) { const d1 = Math.min(d, a), d2 = d - d1; rows.push(["Giardino (fino alla superficie dei vani / oltre)", d, "10 % / 2 %", d1 * 0.10 + d2 * 0.02]); }
      const tot = rows.reduce((s, r) => s + r[3], 0);
      o.results = [Row("Superficie catastale", FM.num(HT.roundAway(tot), 0) + " m²", true), Row("Prima dell'arrotondamento", m2(tot))];
      o.table = Table("Voci", ["Voce", "Superficie", "Coefficiente", "Computata"], rows.map((r) => [r[0], m2(r[1]), r[2], m2(r[3])]), rows.map(() => true), null);
      o.assumptions = ["DPR 138/1998, allegato C, unità a destinazione abitativa (gruppo R, oggi categorie A escluso A/10)",
        "lo scaglione dei 25 m² per balconi e terrazze è uno solo: qui si consuma prima con quelli comunicanti",
        "la superficie catastale si arrotonda al metro quadrato; box e posti auto accatastati a parte (C/6) non sono compresi",
        "per le stime di mercato si usano spesso coefficienti diversi (prassi locali, OMI): questo è il criterio catastale"];
      o.computed = { tot };
      return o;
    },
  });

  // ---------- Trasmittanza ----------
  const zone = ["A e B", "C", "D", "E", "F"];
  const elementi = ["Parete verso l'esterno", "Copertura", "Pavimento verso l'esterno o non climatizzato", "Serramento"];
  const limitiB = [[0.40, 0.36, 0.32, 0.28, 0.26], [0.32, 0.32, 0.26, 0.24, 0.22], [0.42, 0.38, 0.32, 0.29, 0.28], [3.00, 2.00, 1.80, 1.40, 1.00]];
  const limitiA = [[0.43, 0.34, 0.29, 0.26, 0.24], [0.35, 0.33, 0.26, 0.22, 0.20], [0.44, 0.38, 0.29, 0.26, 0.24], [3.00, 2.20, 1.80, 1.40, 1.10]];
  const verifiche = ["Riqualificazione (DM 26/6/2015, appendice B)", "Nuova costruzione: edificio di riferimento (appendice A)"];
  const limiteU = (el, zi, nuovo) => (nuovo ? limitiA : limitiB)[Math.max(0, Math.min(3, el))][Math.max(0, Math.min(4, zi))];
  const idx = (list, v, d) => { const i = list.indexOf(v); return i < 0 ? d : i; };

  add({
    id: "trasmittanza", title: "Trasmittanza delle pareti", category: "Energia e impianti",
    summary: "U di una stratigrafia, confronto con i limiti del DM 26/6/2015 per zona climatica, isolante che manca.",
    synonyms: ["trasmittanza", "u", "stratigrafia", "isolamento", "cappotto", "lambda", "conducibilita", "resistenza termica", "requisiti minimi", "dm 26 giugno 2015", "zona climatica", "parete", "copertura"],
    fields: [
      F("el", "Elemento", ["choice", elementi.slice(0, 3)], { section: "Elemento" }),
      F("zona", "Zona climatica", ["choice", zone], { initial: "E", help: "Treviso è in zona E", section: "Elemento" }),
      F("ver", "Verifica", ["choice", verifiche], { section: "Elemento" }),
      F("rows", "Strati (dall'interno)", ["lines", "Intonaco; 1,5; 0,70\nLaterizio; 25; 0,30\nEPS; 12; 0,035\nRasatura; 0,5; 0,90"],
        { help: "Una riga per strato: nome; spessore in cm; λ in W/mK", section: "Stratigrafia" }),
      F("rx", "Altre resistenze (intercapedini)", ["number", "m²K/W"], { section: "Stratigrafia" }),
      F("lis", "λ dell'isolante da aggiungere", ["number", "W/mK"], { initial: "0,035", section: "Se non basta", presets: ["0,022", "0,031", "0,035", "0,040"] })],
    solve(inp) {
      const o = Output();
      const el = Math.max(0, idx(elementi, inp.c("el"), 0));
      const zi = idx(zone, inp.c("zona"), 3);
      const nuovo = inp.c("ver") === verifiche[1];
      const { rows, errors } = Lines.parse(inp.t("rows"), 2);
      if (errors.length) { o.error = errors.join("; "); return o; }
      if (!rows.length) { o.missing = ["almeno uno strato"]; return o; }
      for (const r of rows) if (r.values[0] <= 0 || r.values[1] <= 0) { o.error = r.name + ": spessore e λ devono essere maggiori di zero"; return o; }
      const rx = or(inp.v("rx"), 0);
      if (!(rx >= 0)) { o.error = "le resistenze aggiuntive non possono essere negative"; return o; }
      const rsi = el === 1 ? 0.10 : (el === 2 ? 0.17 : 0.13), rse = 0.04;
      const layers = rows.map((r) => ({ name: r.name, s: r.values[0], l: r.values[1], r: r.values[0] / 100 / r.values[1] }));
      const rt = rsi + rse + rx + layers.reduce((s, x) => s + x.r, 0);
      const u = 1 / rt;
      const lim = limiteU(el, zi, nuovo);
      const ok = u <= lim + 1e-9;
      o.results = [Row("Trasmittanza U", FM.num(u, 3) + " W/m²K", true), Row("Limite (zona " + zone[zi] + ")", FM.num(lim, 2) + " W/m²K"),
        Row("Esito", ok ? "rispettato" : "non rispettato", true), Row("Resistenza totale", FM.num(rt, 3) + " m²K/W"),
        Row("Spessore totale", FM.num(layers.reduce((s, x) => s + x.s, 0), 1) + " cm")];
      const li = inp.v("lis");
      if (!ok && li != null && li > 0) {
        const ad = li * (1 / lim - rt) * 100;
        o.results.push(Row("Isolante da aggiungere (λ " + FM.num(li, 3) + ")", "almeno " + FM.num(Math.ceil(ad * 10) / 10, 1) + " cm", true));
        o.computed.add = ad;
      }
      const trows = [["Superficie interna", "—", "—", FM.num(rsi, 2)]].concat(layers.map((x) => [x.name, FM.num(x.s, 1), FM.num(x.l, 3), FM.num(x.r, 3)]));
      if (rx > 0) trows.push(["Intercapedini", "—", "—", FM.num(rx, 3)]);
      trows.push(["Superficie esterna", "—", "—", FM.num(rse, 2)]);
      o.table = Table("Strati", ["Strato", "cm", "λ", "R m²K/W"], trows, trows.map(() => true), null);
      o.formulas = ["R strato = spessore / λ", "U = 1 / (Rsi + Σ R + Rse)", "isolante = λ · (1 / U limite − R totale)"];
      o.assumptions = ["Rsi " + FM.num(rsi, 2) + " e Rse 0,04 m²K/W (UNI EN ISO 6946, flusso " + (el === 1 ? "ascendente" : el === 2 ? "discendente" : "orizzontale") + ")",
        "limiti dal 1/1/2021, " + (nuovo ? "appendice A (edificio di riferimento, ponti termici esclusi)" : "appendice B (riqualificazione, ponti termici compresi)"),
        "verso ambienti non climatizzati o contro terra si usa la stessa Rse per semplicità: il calcolo è a favore di sicurezza solo in parte",
        "λ di progetto dalle schede dei produttori; detrazioni fiscali e regolamenti locali possono chiedere limiti più bassi"];
      o.computed.u = u;
      return o;
    },
  });

  // ---------- Serramenti ----------
  const serrModi = ["Da misure (una specchiatura)", "Da aree"];
  add({
    id: "serramenti", title: "Trasmittanza dei serramenti", category: "Energia e impianti",
    summary: "Uw da vetro, telaio e distanziatore (UNI EN ISO 10077-1) e confronto con i limiti per zona climatica.",
    synonyms: ["serramento", "serramenti", "finestra", "uw", "ug", "uf", "infissi", "vetrocamera", "distanziatore", "psi", "trasmittanza finestra", "telaio"],
    fields: [
      F("modo", "Dati", ["choice", serrModi], { section: "Serramento" }),
      F("W", "Larghezza", "length", { unit: "cm", section: "Serramento", when: ["modo", [serrModi[0]]] }),
      F("H", "Altezza", "length", { unit: "cm", section: "Serramento", when: ["modo", [serrModi[0]]] }),
      F("f", "Telaio in vista (per lato)", "length", { unit: "cm", initial: "11", section: "Serramento", when: ["modo", [serrModi[0]]] }),
      F("Ag", "Area del vetro", ["number", "m²"], { section: "Serramento", when: ["modo", [serrModi[1]]] }),
      F("Af", "Area del telaio", ["number", "m²"], { section: "Serramento", when: ["modo", [serrModi[1]]] }),
      F("lg", "Perimetro del vetro", ["number", "m"], { section: "Serramento", when: ["modo", [serrModi[1]]] }),
      F("Ug", "Ug del vetro", ["number", "W/m²K"], { initial: "1,0", section: "Prestazioni", presets: ["0,5", "0,6", "1,0", "1,1"] }),
      F("Uf", "Uf del telaio", ["number", "W/m²K"], { initial: "1,3", section: "Prestazioni", presets: ["0,9", "1,1", "1,3", "1,6"] }),
      F("psi", "Ψ del distanziatore", ["number", "W/mK"], { initial: "0,04", section: "Prestazioni", presets: ["0,03", "0,04", "0,06", "0,08"] }),
      F("zona", "Zona climatica", ["choice", zone], { initial: "E", section: "Verifica" }),
      F("ver", "Verifica", ["choice", verifiche], { section: "Verifica" })],
    solve(inp) {
      const o = Output();
      let Ag, Af, lg;
      if (inp.c("modo") === serrModi[1]) {
        if (inp.v("Ag") == null || inp.v("Af") == null || inp.v("lg") == null) { o.missing = ["area del vetro, del telaio e perimetro del vetro"]; return o; }
        Ag = inp.v("Ag"); Af = inp.v("Af"); lg = inp.v("lg");
      } else {
        const W = inp.v("W"), H = inp.v("H");
        if (W == null || H == null) { o.missing = ["larghezza e altezza del serramento"]; return o; }
        const f = or(inp.v("f"), 0.11);
        if (!(W > 2 * f && H > 2 * f && f >= 0)) { o.error = "il telaio è più largo del serramento"; return o; }
        Ag = (W - 2 * f) * (H - 2 * f); Af = W * H - Ag; lg = 2 * (W - 2 * f + H - 2 * f);
      }
      if (!(Ag >= 0 && Af >= 0 && lg >= 0 && Ag + Af > 0)) { o.error = "aree e perimetro non possono essere negativi"; return o; }
      const ug = inp.v("Ug"), uf = inp.v("Uf");
      if (ug == null || uf == null) { o.missing = ["Ug e Uf"]; return o; }
      const psi = or(inp.v("psi"), 0);
      const uw = (Ag * ug + Af * uf + lg * psi) / (Ag + Af);
      const zi = idx(zone, inp.c("zona"), 3);
      const lim = limiteU(3, zi, inp.c("ver") === verifiche[1]);
      const ok = uw <= lim + 1e-9;
      o.results = [Row("Uw", FM.num(uw, 2) + " W/m²K", true), Row("Limite (zona " + zone[zi] + ")", FM.num(lim, 2) + " W/m²K"),
        Row("Esito", ok ? "rispettato" : "non rispettato", true),
        Row("Vetro / telaio", FM.num(Ag / (Ag + Af) * 100, 0) + " % / " + FM.num(Af / (Ag + Af) * 100, 0) + " %")];
      o.formulas = ["Uw = (Ag·Ug + Af·Uf + lg·Ψg) / (Ag + Af)"];
      o.assumptions = ["UNI EN ISO 10077-1, metodo semplificato; il valore dichiarato dal produttore prevale",
        "limite dal 2021 del DM 26/6/2015 (chiusure trasparenti comprensive degli infissi)",
        "le detrazioni fiscali hanno limiti propri (DM 6/8/2020): verificali a parte"];
      o.computed = { uw };
      return o;
    },
  });

  // ---------- Contributo di costruzione ----------
  const incrementoSu = (su) => (su <= 95 ? 0 : su <= 110 ? 5 : su <= 130 ? 15 : su <= 160 ? 30 : 50);
  const incrementoSnr = (r) => (r <= 50 ? 0 : r <= 75 ? 10 : r <= 100 ? 20 : 30);
  const classe = (i) => {
    if (i <= 5 + 1e-9) return { n: 1, m: 0 };
    const k = Math.min(10, HT.int(Math.ceil((i - 5) / 5 - 1e-9)));
    return { n: k + 1, m: k * 5 };
  };
  const romani = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  add({
    id: "contributo", title: "Contributo di costruzione", category: "Economia",
    summary: "Oneri di urbanizzazione con le tariffe del Comune e costo di costruzione con la classe dell'edificio (DM 10/5/1977).",
    synonyms: ["contributo di costruzione", "oneri", "oneri di urbanizzazione", "costo di costruzione", "bucalossi", "dm 801", "classe edificio", "permesso di costruire", "tabella ministeriale", "urbanizzazione primaria", "secondaria"],
    fields: [
      F("V", "Volume o superficie per gli oneri", ["number", "m³ o m²"], { section: "Oneri di urbanizzazione" }),
      F("tp", "Tariffa primaria", ["number", "€/unità"], { help: "Dalla delibera del Comune", section: "Oneri di urbanizzazione" }),
      F("ts", "Tariffa secondaria", ["number", "€/unità"], { section: "Oneri di urbanizzazione" }),
      F("rows", "Alloggi (superficie utile abitabile)", ["lines", "Alloggio 1; 85\nAlloggio 2; 120"], { help: "Una riga per alloggio: nome; Su in m²", section: "Costo di costruzione" }),
      F("snr", "Superficie non residenziale (Snr)", ["number", "m²"], { help: "Cantine, soffitte, autorimesse, androni, logge, balconi", section: "Costo di costruzione" }),
      F("car", "Caratteristiche particolari (art. 7)", "count", { initial: "0", help: "Quante tra: più ascensori per scala sotto 6 piani, scala di servizio non obbligatoria, altezza netta oltre 3 m, piscina, alloggio di custodia (per meno di 15 unità)", section: "Costo di costruzione" }),
      F("A", "Costo base di costruzione", ["number", "€/m²"], { help: "Aggiornato dalla Regione o dal Comune", section: "Costo di costruzione" }),
      F("al", "Aliquota del contributo", ["number", "%"], { help: "Dal 5 al 20 %, la fissa il Comune", section: "Costo di costruzione" })],
    solve(inp) {
      const o = Output();
      let tot = 0, any = false;
      const V = inp.v("V");
      if (V != null && V > 0 && (inp.v("tp") != null || inp.v("ts") != null)) {
        const p = V * or(inp.v("tp"), 0), s = V * or(inp.v("ts"), 0);
        o.results.push(Row("Urbanizzazione primaria", eur(p)), Row("Urbanizzazione secondaria", eur(s)));
        tot += p + s; any = true;
      }
      const { rows, errors } = Lines.parse(inp.t("rows"), 1);
      if (errors.length) { o.error = errors.join("; "); return o; }
      if (rows.length) {
        const sus = rows.map((r) => r.values[0]);
        if (!sus.every((x) => x > 0)) { o.error = "le superfici degli alloggi devono essere maggiori di zero"; return o; }
        const su = sus.reduce((a, b) => a + b, 0);
        const i1 = sus.reduce((s, x) => s + x / su * incrementoSu(x), 0);
        const snr = Math.max(0, or(inp.v("snr"), 0));
        const i2 = incrementoSnr(snr / su * 100);
        const i3 = Math.min(5, Math.max(0, or(inp.i("car"), 0))) * 10;
        const I = i1 + i2 + i3;
        const c = classe(I);
        const sc = su + 0.6 * snr;
        o.details = [Row("Su totale", m2(su)), Row("Sc = Su + 60 % Snr", m2(sc)), Row("i1 (superficie degli alloggi)", pct(i1)),
          Row("i2 (Snr/Su " + FM.num(snr / su * 100, 1) + " %)", pct(i2, 0)), Row("i3 (caratteristiche)", pct(i3, 0))];
        o.results.push(Row("Classe dell'edificio", romani[c.n - 1] + " (incremento " + pct(I) + ", maggiorazione " + pct(c.m, 0) + ")", true));
        o.computed = { i1, I, M: c.m, sc };
        const A = inp.v("A");
        if (A != null && A > 0) {
          const B = A * (1 + c.m / 100), C = sc * B;
          o.results.push(Row("Costo maggiorato", eur(B) + "/m²"), Row("Costo di costruzione dell'edificio", eur(C)));
          const al = inp.v("al");
          if (al != null) {
            if (!(al >= 0 && al <= 100)) { o.error = "aliquota tra 0 e 100 %"; return o; }
            const q = C * al / 100;
            o.results.push(Row("Quota sul costo di costruzione", eur(q), true));
            tot += q; any = true;
            o.computed.q = q;
          } else o.missing.push("aliquota del Comune per la quota sul costo di costruzione");
        } else o.missing.push("costo base di costruzione per l'importo");
        o.table = Table("Alloggi (art. 5)", ["Alloggio", "Su", "Incremento"], rows.map((r) => [r.name, m2(r.values[0]), pct(incrementoSu(r.values[0]), 0)]), rows.map(() => true), null);
      }
      if (any) { o.results.unshift(Row("Contributo totale", eur(tot), true)); o.computed.tot = tot; }
      if (!any && !rows.length) { o.missing = ["tariffe e volume per gli oneri, oppure gli alloggi per il costo di costruzione"]; return o; }
      o.formulas = ["oneri = quantità · (tariffa primaria + secondaria)", "costo = Sc · costo base · (1 + maggiorazione)", "quota = costo · aliquota"];
      o.assumptions = ["DM 10/5/1977 n. 801 per gli edifici residenziali; superfici turistiche, commerciali e direzionali nel residenziale (St, art. 9) non comprese",
        "riduzioni, esenzioni (art. 17 DPR 380/2001) e scomputi si applicano a parte; il calcolo che vale è quello del Comune"];
      return o;
    },
  });

  // ---------- Accessibilità ----------
  const accTipi = ["Nuovo edificio residenziale", "Nuovo edificio non residenziale", "Adeguamento di edificio esistente"];
  const PP = "Porte e percorsi";
  add({
    id: "accessibilita", title: "Accessibilità", category: "Urbanistica ed edilizia",
    summary: "Porte, corridoi, spazi di rotazione, bagno, ascensore e parapetti confrontati con i minimi del DM 236/1989.",
    synonyms: ["accessibilita", "barriere architettoniche", "dm 236", "236/89", "disabili", "carrozzina", "sedia a ruote", "ascensore", "bagno disabili", "porte", "corridoio", "rotazione", "legge 13", "adattabilita", "visitabilita"],
    fields: [
      F("tipo", "Intervento", ["choice", accTipi], { section: "Edificio" }),
      F("pi", "Porta d'ingresso (luce netta)", ["number", "cm"], { section: PP }),
      F("pa", "Porte interne (luce netta minima)", ["number", "cm"], { section: PP }),
      F("co", "Corridoi (larghezza minima)", ["number", "cm"], { section: PP }),
      F("rot", "Spazio di rotazione libero (lato minore)", ["number", "cm"], { section: PP }),
      F("cl", "Cabina ascensore: larghezza", ["number", "cm"], { section: "Ascensore" }),
      F("cp", "Cabina ascensore: profondità", ["number", "cm"], { section: "Ascensore" }),
      F("cpo", "Porta della cabina (luce netta)", ["number", "cm"], { section: "Ascensore" }),
      F("pia", "Piattaforma davanti alla porta (lato minore)", ["number", "cm"], { section: "Ascensore" }),
      F("wc", "Asse del wc dalla parete laterale", ["number", "cm"], { section: "Bagno" }),
      F("acc", "Spazio di accostamento laterale al wc", ["number", "cm"], { help: "Misurato dall'asse del wc", section: "Bagno" }),
      F("lav", "Spazio frontale al lavabo", ["number", "cm"], { help: "Dal bordo anteriore", section: "Bagno" }),
      F("par", "Parapetti di balconi e terrazze", ["number", "cm"], { section: "Balconi" })],
    solve(inp) {
      const o = Output();
      const t = idx(accTipi, inp.c("tipo"), 0);
      const asc = t === 1 ? [110, 140, 80, 150] : (t === 0 ? [95, 130, 80, 150] : [80, 120, 75, 140]);
      const checks = [["pi", "Porta d'ingresso", 80, "8.1.1"], ["pa", "Porte interne", 75, "8.1.1"], ["co", "Corridoi", 100, "8.1.9"],
        ["rot", "Rotazione di 360°", t === 2 ? 140 : 150, "8.0.2"], ["cl", "Cabina: larghezza", asc[0], "8.1.12"], ["cp", "Cabina: profondità", asc[1], "8.1.12"],
        ["cpo", "Porta della cabina", asc[2], "8.1.12"], ["pia", "Piattaforma davanti alla cabina", asc[3], "8.1.12"],
        ["wc", "Asse wc dalla parete", 40, "8.1.6"], ["acc", "Accostamento laterale al wc", 100, "8.1.6"],
        ["lav", "Spazio frontale al lavabo", 80, "8.1.6"], ["par", "Parapetto", 100, "8.1.8"]];
      const rows = [], oks = [];
      for (const [k, name, minv, ref] of checks) {
        const v = inp.v(k);
        if (v == null) continue;
        const ok = v >= minv - 1e-9;
        rows.push([name, cm(v), "≥ " + cm(minv), ref, ok ? "sì" : "manca " + cm(minv - v)]);
        oks.push(ok);
      }
      if (!rows.length) { o.missing = ["almeno una misura da controllare"]; return o; }
      const bad = oks.filter((x) => !x).length;
      o.results = [Row("Esito", bad === 0 ? "tutte le misure rispettano i minimi" : bad + " misure sotto il minimo", true), Row("Misure controllate", String(rows.length))];
      o.table = Table("DM 236/1989", ["Misura", "Progetto", "Minimo", "Punto", "Esito"], rows, oks, null);
      o.assumptions = ["valori minimi del DM 236/1989; nell'adeguamento sono ammessi spazi di manovra ridotti (8.0.2) e l'ascensore del punto 8.1.12 c",
        "parapetto: altezza almeno 100 cm e inattraversabile da una sfera di 10 cm (8.1.8)",
        "il controllo non sostituisce la verifica di accessibilità, visitabilità e adattabilità richiesta dal progetto"];
      o.computed = { bad };
      return o;
    },
  });

  // ---------- Distanze ----------
  const distZone = ["Nuovi edifici (DM 1444/1968, art. 9: 10 m tra pareti finestrate)", "Zona C (altezza del più alto, se oltre 10 m)", "Zona A (non meno delle distanze esistenti)"];
  add({
    id: "distanze", title: "Distanze", category: "Urbanistica ed edilizia",
    summary: "Distanza tra pareti finestrate (DM 1444/1968), dai confini e delle vedute (Codice civile), con il regolamento comunale.",
    synonyms: ["distanze", "distanza", "confini", "dm 1444", "10 metri", "pareti finestrate", "vedute", "codice civile", "873", "905", "906", "907", "distacchi", "fabbricati"],
    fields: [
      F("z", "Situazione", ["choice", distZone], { section: "Tra edifici" }),
      F("dF", "Distanza tra le pareti", "length", { section: "Tra edifici" }),
      F("fin", "Almeno una parete finestrata", "toggle", { initial: "1", section: "Tra edifici" }),
      F("Hmax", "Altezza dell'edificio più alto", "length", { section: "Tra edifici", when: ["z", [distZone[1]]] }),
      F("dEs", "Distanza esistente", "length", { section: "Tra edifici", when: ["z", [distZone[2]]] }),
      F("dC", "Distanza dal confine", "length", { section: "Dal confine" }),
      F("rC", "Minimo del regolamento dal confine", "length", { help: "Dalle NTA o dal regolamento edilizio", section: "Dal confine" }),
      F("vD", "Veduta diretta: distanza dal confine", "length", { section: "Vedute" }),
      F("vO", "Veduta obliqua: distanza dal confine", "length", { section: "Vedute" })],
    solve(inp) {
      const o = Output();
      const rows = [], oks = [];
      const ad = (name, v, minv, ref) => {
        const ok = v >= minv - 1e-9;
        rows.push([name, FM.m(v), "≥ " + FM.m(minv), ref, ok ? "sì" : "manca " + FM.m(minv - v)]); oks.push(ok);
      };
      const zi = idx(distZone, inp.c("z"), 0);
      const d = inp.v("dF");
      if (d != null) {
        if (zi === 1) {
          const h = or(inp.v("Hmax"), 0);
          if (inp.f("fin")) ad("Tra pareti finestrate (zona C)", d, Math.max(10, h), "DM 1444/68 art. 9 n. 3");
          ad("Tra costruzioni (Codice civile)", d, 3, "c.c. art. 873");
        } else if (zi === 2) {
          if (inp.v("dEs") != null) ad("Tra edifici (zona A)", d, inp.v("dEs"), "DM 1444/68 art. 9 n. 1");
        } else {
          if (inp.f("fin")) ad("Tra pareti finestrate", d, 10, "DM 1444/68 art. 9 n. 2");
          ad("Tra costruzioni (Codice civile)", d, 3, "c.c. art. 873");
        }
      }
      if (inp.v("dC") != null) {
        if (inp.v("rC") != null) ad("Dal confine (regolamento)", inp.v("dC"), inp.v("rC"), "NTA / regolamento");
        else o.warnings.push("dal confine il minimo lo fissa lo strumento urbanistico: scrivilo per il controllo");
      }
      if (inp.v("vD") != null) ad("Veduta diretta dal confine", inp.v("vD"), 1.5, "c.c. art. 905");
      if (inp.v("vO") != null) ad("Veduta obliqua dal confine", inp.v("vO"), 0.75, "c.c. art. 906");
      if (!rows.length) { o.missing = ["almeno una distanza"]; return o; }
      const bad = oks.filter((x) => !x).length;
      o.results = [Row("Esito", bad === 0 ? "distanze rispettate" : bad + " distanze insufficienti", true)];
      o.table = Table("Distanze", ["Distanza", "Progetto", "Minimo", "Norma", "Esito"], rows, oks, null);
      o.assumptions = ["DM 1444/1968 art. 9: distanza minima assoluta di 10 m tra pareti finestrate e pareti di edifici antistanti (inderogabile salvo piani attuativi e art. 2-bis DPR 380/2001)",
        "Codice civile: 3 m tra costruzioni (art. 873) salvo distanze maggiori dei regolamenti; vedute dirette 1,5 m (905) e oblique 0,75 m (906) dal confine",
        "le distanze si misurano in modo radiale o lineare a seconda del regolamento comunale: verifica quale si applica"];
      o.computed = { bad };
      return o;
    },
  });

  // ---------- Sterri e riporti ----------
  function gridParse(text) {
    const rows = [];
    const lines = HT.splitNL(text);
    for (let i = 0; i < lines.length; i++) {
      const l = HT.trimWS(lines[i]);
      if (l === "" || l.startsWith("#")) continue;
      const r = [];
      for (const p of l.split(";").filter((x) => x !== "").map((x) => HT.trimWS(x))) {
        const v = Num.parse(p);
        if (!("value" in v)) return { rows: [], error: "riga " + (i + 1) + ": «" + p + "» non è una quota" };
        r.push(v.value);
      }
      rows.push(r);
    }
    if (rows.length && rows.some((x) => x.length !== rows[0].length)) return { rows: [], error: "tutte le righe devono avere lo stesso numero di quote" };
    return { rows, error: null };
  }
  function cutFill(g, step, design) {
    let cut = 0, fill = 0;
    const A = step * step;
    if (g.length < 2 || !g[0] || g[0].length < 2) return { cut: 0, fill: 0 };
    const n = g[0].length;
    for (let i = 0; i < g.length - 1; i++) for (let j = 0; j < n - 1; j++) {
      const d = [g[i][j], g[i][j + 1], g[i + 1][j], g[i + 1][j + 1]].map((x) => x - design);
      const pos = d.filter((x) => x > 0).reduce((a, b) => a + b, 0), neg = -d.filter((x) => x < 0).reduce((a, b) => a + b, 0);
      if (neg === 0) cut += A * pos / 4;
      else if (pos === 0) fill += A * neg / 4;
      else { const s = pos + neg; cut += A / 4 * pos * pos / s; fill += A / 4 * neg * neg / s; }
    }
    return { cut, fill };
  }
  add({
    id: "sterri", title: "Sterri e riporti", category: "Geometria e materiali",
    summary: "Volumi di scavo e di riempimento da una griglia di quote del terreno e dalla quota di progetto.",
    synonyms: ["sterri", "riporti", "scavo", "scavi", "riempimento", "movimento terra", "sbancamento", "quote", "griglia", "computo", "rinterro", "piano quotato"],
    fields: [
      F("rows", "Quote del terreno (righe della griglia)", ["lines", "10,40; 10,55; 10,70\n10,30; 10,45; 10,60\n10,20; 10,35; 10,50"],
        { help: "Una riga per fila di punti, quote separate da ; (stesso numero in ogni riga)", section: "Terreno" }),
      F("p", "Passo della griglia", "length", { initial: "5", section: "Terreno" }),
      F("q", "Quota di progetto", "length", { section: "Progetto" }),
      F("k", "Coefficiente di rigonfiamento", ["number", ""], { initial: "1,25", help: "Per il volume da trasportare", section: "Progetto", presets: ["1,10", "1,25", "1,40"] })],
    solve(inp) {
      const o = Output();
      const { rows: g, error } = gridParse(inp.t("rows"));
      if (error) { o.error = error; return o; }
      if (g.length < 2 || (g[0] ? g[0].length : 0) < 2) { o.missing = ["almeno 2 righe da 2 quote"]; return o; }
      const p = inp.v("p");
      if (p == null || !(p > 0)) { o.missing = ["passo della griglia"]; return o; }
      const q = inp.v("q");
      if (q == null) { o.missing = ["quota di progetto"]; return o; }
      const r = cutFill(g, p, q);
      const k = or(inp.v("k"), 1);
      o.results = [Row("Scavo (in banco)", FM.m3(r.cut), true), Row("Riporto", FM.m3(r.fill), true),
        Row("Differenza", (r.cut >= r.fill ? "eccedenza di scavo " : "terra da portare ") + FM.m3(Math.abs(r.cut - r.fill))),
        Row("Scavo da trasportare (sciolto)", FM.m3(r.cut * k))];
      const all = [].concat(...g);
      o.details = [Row("Area della griglia", m2((g.length - 1) * (g[0].length - 1) * p * p)),
        Row("Quote del terreno", FM.num(all.length ? Math.min(...all) : 0, 2) + " – " + FM.num(all.length ? Math.max(...all) : 0, 2) + " m")];
      o.formulas = ["cella intera: V = A · media(d)", "cella mista: V scavo = A/4 · (Σd+)² / Σ|d|, V riporto = A/4 · (Σd−)² / Σ|d|"];
      o.assumptions = ["metodo dei prismi a base quadrata; d = quota del terreno − quota di progetto", "scarpate e piani inclinati non sono compresi: per quelli servono le sezioni"];
      o.computed = { cut: r.cut, fill: r.fill };
      return o;
    },
  });

  // ---------- Valore catastale ----------
  const catCategorie = [["A/2–A/7, A/11 (abitazioni)", 160, 120], ["A/1, A/8, A/9 (abitazioni di lusso)", 160, 120], ["A/10 (uffici)", 80, 60],
    ["B (uso collettivo)", 140, 168], ["C/1 (negozi)", 55, 40.8], ["C/2, C/6, C/7 (magazzini, autorimesse, tettoie)", 160, 120],
    ["C/3, C/4, C/5 (laboratori, palestre)", 140, 120], ["D/5 (banche, assicurazioni)", 80, null], ["D (escluso D/5)", 65, null]].map(([name, imu, reg]) => ({ name, imu, reg }));
  add({
    id: "valorecatastale", title: "Valore catastale", category: "Economia",
    summary: "Dalla rendita la base imponibile IMU e il valore catastale per l'imposta di registro (prezzo-valore).",
    synonyms: ["valore catastale", "rendita", "rendita catastale", "imu", "moltiplicatore", "imposta di registro", "prezzo valore", "prima casa", "base imponibile", "catasto"],
    fields: [
      F("r", "Rendita catastale", ["number", "€"]),
      F("cat", "Categoria", ["choice", catCategorie.map((c) => c.name)]),
      F("pc", "Prima casa (per il registro)", "toggle")],
    solve(inp) {
      const o = Output();
      const r = inp.v("r");
      if (r == null) { o.missing = ["rendita catastale"]; return o; }
      if (!(r > 0)) { o.error = "la rendita deve essere maggiore di zero"; return o; }
      const c = catCategorie.find((x) => x.name === inp.c("cat")) || catCategorie[0];
      const riv = r * 1.05;
      o.results = [Row("Base imponibile IMU", eur(riv * c.imu), true), Row("Rendita rivalutata del 5 %", eur(riv))];
      const pc = inp.f("pc");
      const eligible = c.name.startsWith("A/2") || c.name.startsWith("C/2");
      if (pc && !eligible) o.warnings.push("l'agevolazione prima casa non vale per A/1, A/8, A/9 né per categorie diverse dalle abitazioni e dalle loro pertinenze");
      if (c.reg != null) {
        const k = pc && eligible ? 110 : c.reg;
        o.results.push(Row("Valore per il registro (prezzo-valore)", eur(riv * k), true));
        o.details = [Row("Moltiplicatore IMU", FM.num(c.imu, 0)), Row("Moltiplicatore registro", FM.num(k, 1))];
        o.computed.reg = riv * k;
      } else {
        o.details = [Row("Moltiplicatore IMU", FM.num(c.imu, 0))];
        o.warnings.push("per le categorie D il valore ai fini del registro va verificato caso per caso");
      }
      o.formulas = ["base IMU = rendita · 1,05 · moltiplicatore"];
      o.assumptions = ["moltiplicatori IMU della L. 160/2019 (c. 745); registro: 110 prima casa, 120 altre abitazioni e pertinenze",
        "il prezzo-valore vale solo per le cessioni a persone fisiche di abitazioni e pertinenze: per l'atto decide il notaio"];
      o.computed.imu = riv * c.imu;
      return o;
    },
  });

  // ---------- Superfici RET ----------
  add({
    id: "superficiret", title: "Superfici RET", category: "Urbanistica ed edilizia",
    summary: "Superficie utile, accessoria e complessiva (SC = SU + 60 % SA) dall'elenco dei locali, secondo le definizioni uniformi.",
    synonyms: ["superficie utile", "superficie accessoria", "superficie complessiva", "su", "sa", "sc", "ret", "regolamento edilizio tipo", "definizioni uniformi", "snr", "60%"],
    fields: [
      F("rows", "Locali", ["lines", "Soggiorno; 28,5; U\nCamera; 14; U\nBagno; 5,2; U\nBalcone; 8; A\nCantina; 6; A"],
        { help: "Una riga per locale: nome; superficie netta in m²; U (utile) o A (accessoria)", section: "Locali" })],
    solve(inp) {
      const o = Output();
      const { rows, errors } = taggedLines(inp.t("rows"));
      if (errors.length) { o.error = errors.join("; "); return o; }
      if (!rows.length) { o.missing = ["almeno un locale"]; return o; }
      let su = 0, sa = 0; const unknown = [];
      for (const r of rows) {
        if (!(r.value >= 0)) { o.error = r.name + ": superficie negativa"; return o; }
        const t = r.tag.toUpperCase();
        if (t === "U") su += r.value; else if (t === "A") sa += r.value; else unknown.push(r.name);
      }
      if (unknown.length) { o.error = "tipo da indicare con U o A: " + unknown.join(", "); return o; }
      const sc = su + 0.6 * sa;
      o.results = [Row("Superficie complessiva SC", m2(sc), true), Row("Superficie utile SU", m2(su)), Row("Superficie accessoria SA", m2(sa)),
        Row("SA / SU", su > 0 ? pct(sa / su * 100, 1) : "—")];
      o.table = Table("Locali", ["Locale", "m²", "Tipo"], rows.map((r) => [r.name, m2(r.value), r.tag.toUpperCase() === "U" ? "utile" : "accessoria"]), rows.map(() => true), null);
      o.formulas = ["SC = SU + 60 % SA"];
      o.assumptions = ["definizioni uniformi del Regolamento edilizio tipo (n. 14 SU, 15 SA, 16 SC), recepite in Veneto",
        "SU e SA al netto di murature, pilastri, tramezzi, sguinci e vani di porte e finestre",
        "sono accessorie tra l'altro logge, balconi, terrazze, portici, cantine, soffitte, autorimesse e vani scala: l'elenco esatto e le esclusioni sono nel regolamento comunale"];
      o.computed = { sc, su, sa };
      return o;
    },
  });
})(typeof self !== "undefined" ? self : globalThis);
