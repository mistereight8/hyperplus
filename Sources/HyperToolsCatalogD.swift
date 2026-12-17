import Foundation

// HYPER+ TOOLS · fase D, strumenti per architetti (1/2, solo Foundation): tolleranze costruttive, superficie
// catastale, trasmittanza, serramenti, contributo di costruzione, accessibilità, distanze, sterri e riporti,
// valore catastale, superfici del Regolamento edilizio tipo.
// Ogni modulo dichiara la norma da cui prende i valori. Dove decide il Comune (tariffe, regolamento) il valore
// si scrive a mano: nessun numero inventato. Verifiche normative fatte a dicembre 2026.

enum HTCatalogD {
    static let modules: [HTModule] = [tolleranze, catastale, trasmittanza, serramenti, contributo, accessibilita,
                                      distanze, sterri, valoreCatastale, superficiRET]

    static func eur(_ v: Double) -> String { return HTMoney.text(HTMoney.dec(v)) }
    static func pct(_ v: Double, _ d: Int = 2) -> String { return HTFormat.num(v, d) + " %" }
    static func m2(_ v: Double) -> String { return HTFormat.m2(v) }
    static func cm(_ v: Double) -> String { return HTFormat.num(v, 0) + " cm" }

    /// Righe "nome; numero; testo": il numero in mezzo, il testo libero in fondo (tipo di superficie ecc.).
    static func taggedLines(_ text: String) -> (rows: [(name: String, value: Double, tag: String)], errors: [String]) {
        var rows: [(name: String, value: Double, tag: String)] = [], errs: [String] = []
        for (i, raw) in text.components(separatedBy: .newlines).enumerated() {
            let l = raw.trimmingCharacters(in: .whitespaces)
            if l.isEmpty || l.hasPrefix("#") { continue }
            let p = l.split(separator: ";", omittingEmptySubsequences: false).map { $0.trimmingCharacters(in: .whitespaces) }
            guard p.count == 3 else { errs.append("riga \(i + 1): servono 3 voci separate da ; (nome; superficie; tipo)"); continue }
            switch HTNum.parse(p[1]) {
            case .value(let v): rows.append((p[0].isEmpty ? "Riga \(i + 1)" : p[0], v, p[2]))
            case .empty: errs.append("riga \(i + 1): manca la superficie")
            case .invalid(let m): errs.append("riga \(i + 1): " + m)
            }
        }
        return (rows, errs)
    }

    // MARK: Tolleranze costruttive (art. 34-bis DPR 380/2001)

    static let tolDate = ["Realizzato entro il 24 maggio 2024", "Realizzato dopo il 24 maggio 2024"]

    /// Percentuale di tolleranza: 2 % fisso dopo il 24/5/2024; prima, a scaglioni di superficie utile (comma 1-bis).
    static func tolleranza(su: Double?, entro2024: Bool) -> (pct: Double, rule: String, boundary: Bool) {
        guard entro2024, let s = su else { return (2, "2 % (comma 1)", false) }
        let b = [60.0, 100, 300, 500].contains { abs(s - $0) < 1e-9 }
        if s > 500 { return (2, "2 %: superficie utile oltre 500 m² (comma 1-bis, lett. a)", b) }
        if s >= 300 { return (3, "3 %: superficie utile tra 300 e 500 m² (lett. b)", b) }
        if s >= 100 { return (4, "4 %: superficie utile tra 100 e 300 m² (lett. c)", b) }
        if s >= 60 { return (5, "5 %: superficie utile tra 60 e 100 m² (lett. d)", b) }
        return (6, "6 %: superficie utile sotto i 60 m² (lett. d-bis)", b)
    }

    static let tolleranze = HTModule(
        id: "tolleranze", title: "Tolleranze costruttive", category: "Urbanistica ed edilizia",
        summary: "Se lo scostamento tra misura di progetto e misura rilevata rientra nelle tolleranze dell'art. 34-bis (Salva Casa).",
        synonyms: ["tolleranze", "tolleranza", "34-bis", "34 bis", "salva casa", "difformita", "scostamento", "2%", "rilievo", "stato legittimo", "difformità"],
        fields: [
            HTField("prog", "Misura nel titolo abilitativo", .number(""), help: "Altezza, distacco, cubatura, superficie coperta… in qualsiasi unità", section: "Misura"),
            HTField("ril", "Misura rilevata", .number(""), help: "Nella stessa unità", section: "Misura"),
            HTField("su", "Superficie utile dell'unità immobiliare", .number("m²"), section: "Unità immobiliare"),
            HTField("data", "Intervento", .choice(tolDate), section: "Unità immobiliare")],
        solve: { inp in
            var o = HTOutput()
            guard let p = inp.v("prog"), let r = inp.v("ril") else { o.missing = ["misura di progetto e misura rilevata"]; return o }
            guard p > 0, r >= 0 else { o.error = "la misura di progetto deve essere maggiore di zero"; return o }
            let entro = inp.c("data") != tolDate[1]
            let su = inp.v("su")
            if entro && su == nil { o.missing = ["superficie utile dell'unità (serve per gli interventi entro il 24/5/2024)"]; return o }
            if let s = su, s <= 0 { o.error = "la superficie utile deve essere maggiore di zero"; return o }
            let t = tolleranza(su: su, entro2024: entro)
            let dev = (r - p) / p * 100
            let ok = abs(dev) <= t.pct + 1e-9
            o.results = [HTRow(label: "Scostamento", value: (dev >= 0 ? "+" : "") + pct(dev), highlight: true),
                         HTRow(label: "Tolleranza ammessa", value: pct(t.pct, 0)),
                         HTRow(label: "Esito", value: ok ? "entro la tolleranza" : "oltre la tolleranza", highlight: true),
                         HTRow(label: "Misure ammesse", value: HTFormat.num(p * (1 - t.pct / 100)) + " – " + HTFormat.num(p * (1 + t.pct / 100)))]
            o.formulas = ["scostamento = (rilevata − progetto) / progetto · 100"]
            o.assumptions = [t.rule,
                             "la tolleranza vale per ogni singola misura (altezza, distacchi, cubatura, superficie coperta e ogni altro parametro) del titolo abilitativo",
                             "non sono tolleranze le difformità che violano la disciplina urbanistica o le norme tecniche: il comma 2 (tolleranze esecutive) e i commi 2-bis, 3-bis e 3-ter vanno verificati a parte"]
            if t.boundary { o.warnings.append("superficie utile esattamente sul limite di uno scaglione: la lettura della norma qui segue le linee guida del MIT (scaglione superiore incluso); verificala con il Comune") }
            if !ok { o.warnings.append("oltre la tolleranza: serve valutare la difformità (artt. 34, 36-bis DPR 380/2001)") }
            o.computed = ["dev": dev, "tol": t.pct]
            return o
        })

    // MARK: Superficie catastale (DPR 138/1998, allegato C, gruppo R)

    static let catastale = HTModule(
        id: "catastale", title: "Superficie catastale e commerciale", category: "Urbanistica ed edilizia",
        summary: "Superficie delle abitazioni con i coefficienti del DPR 138/1998 (allegato C): accessori, balconi, giardini.",
        synonyms: ["superficie commerciale", "superficie catastale", "dpr 138", "138/98", "balconi", "terrazze", "giardino", "cantina", "soffitta", "valutazione", "compravendita", "omi", "tari"],
        fields: [
            HTField("a", "Vani principali e accessori diretti (lordi)", .number("m²"), help: "Muri interni e perimetrali fino a 50 cm, muri in comune al 50 % fino a 25 cm", section: "Superfici"),
            HTField("bc", "Cantine e soffitte comunicanti", .number("m²"), section: "Accessori indiretti"),
            HTField("bn", "Cantine e soffitte non comunicanti", .number("m²"), section: "Accessori indiretti"),
            HTField("cc", "Balconi e terrazze comunicanti", .number("m²"), section: "Balconi e terrazze"),
            HTField("cn", "Balconi e terrazze non comunicanti", .number("m²"), section: "Balconi e terrazze"),
            HTField("d", "Giardino o corte esclusivi", .number("m²"), section: "Aree scoperte")],
        solve: { inp in
            var o = HTOutput()
            guard let a = inp.v("a") else { o.missing = ["superficie dei vani principali"]; return o }
            let bc = inp.v("bc") ?? 0, bn = inp.v("bn") ?? 0, cc = inp.v("cc") ?? 0, cn = inp.v("cn") ?? 0, d = inp.v("d") ?? 0
            guard [a, bc, bn, cc, cn, d].allSatisfy({ $0 >= 0 }) else { o.error = "le superfici non possono essere negative"; return o }
            var rows: [(String, Double, String, Double)] = [("Vani principali e accessori diretti", a, "100 %", a),
                                                           ("Cantine, soffitte comunicanti", bc, "50 %", bc * 0.5),
                                                           ("Cantine, soffitte non comunicanti", bn, "25 %", bn * 0.25)]
            // balconi: 30 % fino a 25 m² e 10 % oltre (comunicanti); 15 % e 5 % (non comunicanti). Lo scaglione dei 25 m²
            // si applica ai comunicanti per primi.
            let c25 = min(cc, 25), cRest = cc - c25
            let n25 = min(cn, max(0, 25 - cc)), nRest = cn - n25
            if cc > 0 { rows.append(("Balconi comunicanti (fino a 25 m² / oltre)", cc, "30 % / 10 %", c25 * 0.30 + cRest * 0.10)) }
            if cn > 0 { rows.append(("Balconi non comunicanti (fino a 25 m² / oltre)", cn, "15 % / 5 %", n25 * 0.15 + nRest * 0.05)) }
            if d > 0 {
                let d1 = min(d, a), d2 = d - d1
                rows.append(("Giardino (fino alla superficie dei vani / oltre)", d, "10 % / 2 %", d1 * 0.10 + d2 * 0.02))
            }
            let tot = rows.reduce(0) { $0 + $1.3 }
            o.results = [HTRow(label: "Superficie catastale", value: HTFormat.num(tot.rounded(.toNearestOrAwayFromZero), 0) + " m²", highlight: true),
                         HTRow(label: "Prima dell'arrotondamento", value: m2(tot))]
            o.table = HTTable(title: "Voci", headers: ["Voce", "Superficie", "Coefficiente", "Computata"],
                              rows: rows.map { [$0.0, m2($0.1), $0.2, m2($0.3)] }, ok: rows.map { _ in true }, chosen: nil)
            o.assumptions = ["DPR 138/1998, allegato C, unità a destinazione abitativa (gruppo R, oggi categorie A escluso A/10)",
                             "lo scaglione dei 25 m² per balconi e terrazze è uno solo: qui si consuma prima con quelli comunicanti",
                             "la superficie catastale si arrotonda al metro quadrato; box e posti auto accatastati a parte (C/6) non sono compresi",
                             "per le stime di mercato si usano spesso coefficienti diversi (prassi locali, OMI): questo è il criterio catastale"]
            o.computed = ["tot": tot]
            return o
        })

    // MARK: Trasmittanza U (UNI EN ISO 6946; limiti DM 26/6/2015)

    static let zone = ["A e B", "C", "D", "E", "F"]
    static let elementi = ["Parete verso l'esterno", "Copertura", "Pavimento verso l'esterno o non climatizzato", "Serramento"]
    /// Limiti dal 2021 (W/m²K). Appendice B: riqualificazione; Appendice A: edificio di riferimento (nuove costruzioni).
    static let limitiB: [[Double]] = [[0.40, 0.36, 0.32, 0.28, 0.26], [0.32, 0.32, 0.26, 0.24, 0.22], [0.42, 0.38, 0.32, 0.29, 0.28], [3.00, 2.00, 1.80, 1.40, 1.00]]
    static let limitiA: [[Double]] = [[0.43, 0.34, 0.29, 0.26, 0.24], [0.35, 0.33, 0.26, 0.22, 0.20], [0.44, 0.38, 0.29, 0.26, 0.24], [3.00, 2.20, 1.80, 1.40, 1.10]]
    static let verifiche = ["Riqualificazione (DM 26/6/2015, appendice B)", "Nuova costruzione: edificio di riferimento (appendice A)"]

    static func limiteU(elemento: Int, zona: Int, nuovo: Bool) -> Double {
        let t = nuovo ? limitiA : limitiB
        return t[max(0, min(3, elemento))][max(0, min(4, zona))]
    }

    static let trasmittanza = HTModule(
        id: "trasmittanza", title: "Trasmittanza delle pareti", category: "Energia e impianti",
        summary: "U di una stratigrafia, confronto con i limiti del DM 26/6/2015 per zona climatica, isolante che manca.",
        synonyms: ["trasmittanza", "u", "stratigrafia", "isolamento", "cappotto", "lambda", "conducibilita", "resistenza termica", "requisiti minimi", "dm 26 giugno 2015", "zona climatica", "parete", "copertura"],
        fields: [
            HTField("el", "Elemento", .choice(Array(elementi.prefix(3))), section: "Elemento"),
            HTField("zona", "Zona climatica", .choice(zone), initial: "E", help: "Treviso è in zona E", section: "Elemento"),
            HTField("ver", "Verifica", .choice(verifiche), section: "Elemento"),
            HTField("rows", "Strati (dall'interno)", .lines("Intonaco; 1,5; 0,70\nLaterizio; 25; 0,30\nEPS; 12; 0,035\nRasatura; 0,5; 0,90"),
                    help: "Una riga per strato: nome; spessore in cm; λ in W/mK", section: "Stratigrafia"),
            HTField("rx", "Altre resistenze (intercapedini)", .number("m²K/W"), section: "Stratigrafia"),
            HTField("lis", "λ dell'isolante da aggiungere", .number("W/mK"), initial: "0,035", section: "Se non basta", presets: ["0,022", "0,031", "0,035", "0,040"])],
        solve: { inp in
            var o = HTOutput()
            let el = max(0, elementi.firstIndex(of: inp.c("el")) ?? 0)
            let zi = zone.firstIndex(of: inp.c("zona")) ?? 3
            let nuovo = inp.c("ver") == verifiche[1]
            let (rows, errs) = HTLines.parse(inp.t("rows"), numbers: 2)
            if !errs.isEmpty { o.error = errs.joined(separator: "; "); return o }
            guard !rows.isEmpty else { o.missing = ["almeno uno strato"]; return o }
            for r in rows where r.values[0] <= 0 || r.values[1] <= 0 { o.error = r.name + ": spessore e λ devono essere maggiori di zero"; return o }
            let rx = inp.v("rx") ?? 0
            guard rx >= 0 else { o.error = "le resistenze aggiuntive non possono essere negative"; return o }
            let rsi = el == 1 ? 0.10 : (el == 2 ? 0.17 : 0.13), rse = 0.04
            let layers = rows.map { (name: $0.name, s: $0.values[0], l: $0.values[1], r: $0.values[0] / 100 / $0.values[1]) }
            let rt = rsi + rse + rx + layers.reduce(0) { $0 + $1.r }
            let u = 1 / rt
            let lim = limiteU(elemento: el, zona: zi, nuovo: nuovo)
            let ok = u <= lim + 1e-9
            o.results = [HTRow(label: "Trasmittanza U", value: HTFormat.num(u, 3) + " W/m²K", highlight: true),
                         HTRow(label: "Limite (zona " + zone[zi] + ")", value: HTFormat.num(lim, 2) + " W/m²K"),
                         HTRow(label: "Esito", value: ok ? "rispettato" : "non rispettato", highlight: true),
                         HTRow(label: "Resistenza totale", value: HTFormat.num(rt, 3) + " m²K/W"),
                         HTRow(label: "Spessore totale", value: HTFormat.num(layers.reduce(0) { $0 + $1.s }, 1) + " cm")]
            if !ok, let li = inp.v("lis"), li > 0 {
                let add = li * (1 / lim - rt) * 100
                o.results.append(HTRow(label: "Isolante da aggiungere (λ " + HTFormat.num(li, 3) + ")", value: "almeno " + HTFormat.num(ceil(add * 10) / 10, 1) + " cm", highlight: true))
                o.computed["add"] = add
            }
            var trows = [["Superficie interna", "—", "—", HTFormat.num(rsi, 2)]]
            trows += layers.map { [$0.name, HTFormat.num($0.s, 1), HTFormat.num($0.l, 3), HTFormat.num($0.r, 3)] }
            if rx > 0 { trows.append(["Intercapedini", "—", "—", HTFormat.num(rx, 3)]) }
            trows.append(["Superficie esterna", "—", "—", HTFormat.num(rse, 2)])
            o.table = HTTable(title: "Strati", headers: ["Strato", "cm", "λ", "R m²K/W"], rows: trows, ok: trows.map { _ in true }, chosen: nil)
            o.formulas = ["R strato = spessore / λ", "U = 1 / (Rsi + Σ R + Rse)", "isolante = λ · (1 / U limite − R totale)"]
            o.assumptions = ["Rsi " + HTFormat.num(rsi, 2) + " e Rse 0,04 m²K/W (UNI EN ISO 6946, flusso " + (el == 1 ? "ascendente" : el == 2 ? "discendente" : "orizzontale") + ")",
                             "limiti dal 1/1/2021, " + (nuovo ? "appendice A (edificio di riferimento, ponti termici esclusi)" : "appendice B (riqualificazione, ponti termici compresi)"),
                             "verso ambienti non climatizzati o contro terra si usa la stessa Rse per semplicità: il calcolo è a favore di sicurezza solo in parte",
                             "λ di progetto dalle schede dei produttori; detrazioni fiscali e regolamenti locali possono chiedere limiti più bassi"]
            o.computed["u"] = u
            return o
        })

    // MARK: Serramenti (UNI EN ISO 10077-1)

    static let serrModi = ["Da misure (una specchiatura)", "Da aree"]
    static let serramenti = HTModule(
        id: "serramenti", title: "Trasmittanza dei serramenti", category: "Energia e impianti",
        summary: "Uw da vetro, telaio e distanziatore (UNI EN ISO 10077-1) e confronto con i limiti per zona climatica.",
        synonyms: ["serramento", "serramenti", "finestra", "uw", "ug", "uf", "infissi", "vetrocamera", "distanziatore", "psi", "trasmittanza finestra", "telaio"],
        fields: [
            HTField("modo", "Dati", .choice(serrModi), section: "Serramento"),
            HTField("W", "Larghezza", .length, unit: "cm", section: "Serramento", when: ("modo", [serrModi[0]])),
            HTField("H", "Altezza", .length, unit: "cm", section: "Serramento", when: ("modo", [serrModi[0]])),
            HTField("f", "Telaio in vista (per lato)", .length, unit: "cm", initial: "11", section: "Serramento", when: ("modo", [serrModi[0]])),
            HTField("Ag", "Area del vetro", .number("m²"), section: "Serramento", when: ("modo", [serrModi[1]])),
            HTField("Af", "Area del telaio", .number("m²"), section: "Serramento", when: ("modo", [serrModi[1]])),
            HTField("lg", "Perimetro del vetro", .number("m"), section: "Serramento", when: ("modo", [serrModi[1]])),
            HTField("Ug", "Ug del vetro", .number("W/m²K"), initial: "1,0", section: "Prestazioni", presets: ["0,5", "0,6", "1,0", "1,1"]),
            HTField("Uf", "Uf del telaio", .number("W/m²K"), initial: "1,3", section: "Prestazioni", presets: ["0,9", "1,1", "1,3", "1,6"]),
            HTField("psi", "Ψ del distanziatore", .number("W/mK"), initial: "0,04", section: "Prestazioni", presets: ["0,03", "0,04", "0,06", "0,08"]),
            HTField("zona", "Zona climatica", .choice(zone), initial: "E", section: "Verifica"),
            HTField("ver", "Verifica", .choice(verifiche), section: "Verifica")],
        solve: { inp in
            var o = HTOutput()
            var Ag: Double, Af: Double, lg: Double
            if inp.c("modo") == serrModi[1] {
                guard let a = inp.v("Ag"), let b = inp.v("Af"), let l = inp.v("lg") else { o.missing = ["area del vetro, del telaio e perimetro del vetro"]; return o }
                Ag = a; Af = b; lg = l
            } else {
                guard let W = inp.v("W"), let H = inp.v("H") else { o.missing = ["larghezza e altezza del serramento"]; return o }
                let f = inp.v("f") ?? 0.11
                guard W > 2 * f, H > 2 * f, f >= 0 else { o.error = "il telaio è più largo del serramento"; return o }
                Ag = (W - 2 * f) * (H - 2 * f); Af = W * H - Ag; lg = 2 * (W - 2 * f + H - 2 * f)
            }
            guard Ag >= 0, Af >= 0, lg >= 0, Ag + Af > 0 else { o.error = "aree e perimetro non possono essere negativi"; return o }
            guard let ug = inp.v("Ug"), let uf = inp.v("Uf") else { o.missing = ["Ug e Uf"]; return o }
            let psi = inp.v("psi") ?? 0
            let uw = (Ag * ug + Af * uf + lg * psi) / (Ag + Af)
            let zi = zone.firstIndex(of: inp.c("zona")) ?? 3
            let lim = limiteU(elemento: 3, zona: zi, nuovo: inp.c("ver") == verifiche[1])
            let ok = uw <= lim + 1e-9
            o.results = [HTRow(label: "Uw", value: HTFormat.num(uw, 2) + " W/m²K", highlight: true),
                         HTRow(label: "Limite (zona " + zone[zi] + ")", value: HTFormat.num(lim, 2) + " W/m²K"),
                         HTRow(label: "Esito", value: ok ? "rispettato" : "non rispettato", highlight: true),
                         HTRow(label: "Vetro / telaio", value: HTFormat.num(Ag / (Ag + Af) * 100, 0) + " % / " + HTFormat.num(Af / (Ag + Af) * 100, 0) + " %")]
            o.formulas = ["Uw = (Ag·Ug + Af·Uf + lg·Ψg) / (Ag + Af)"]
            o.assumptions = ["UNI EN ISO 10077-1, metodo semplificato; il valore dichiarato dal produttore prevale",
                             "limite dal 2021 del DM 26/6/2015 (chiusure trasparenti comprensive degli infissi)",
                             "le detrazioni fiscali hanno limiti propri (DM 6/8/2020): verificali a parte"]
            o.computed = ["uw": uw]
            return o
        })

    // MARK: Contributo di costruzione (L. 10/1977, DM 10/5/1977 n. 801; DPR 380/2001 art. 16)

    /// Incremento per classi di superficie utile degli alloggi (art. 5).
    static func incrementoSu(_ su: Double) -> Double {
        if su <= 95 { return 0 }
        if su <= 110 { return 5 }
        if su <= 130 { return 15 }
        if su <= 160 { return 30 }
        return 50
    }
    /// Incremento per il rapporto Snr/Su (art. 6).
    static func incrementoSnr(_ r: Double) -> Double {
        if r <= 50 { return 0 }
        if r <= 75 { return 10 }
        if r <= 100 { return 20 }
        return 30
    }
    /// Classe dell'edificio e maggiorazione (art. 8): fino al 5 % classe I senza maggiorazione, poi 5 punti per classe fino all'XI.
    static func classe(_ i: Double) -> (n: Int, m: Double) {
        if i <= 5 + 1e-9 { return (1, 0) }
        let k = min(10, Int(ceil((i - 5) / 5 - 1e-9)))
        return (k + 1, Double(k) * 5)
    }
    static let romani = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]

    static let contributo = HTModule(
        id: "contributo", title: "Contributo di costruzione", category: "Economia",
        summary: "Oneri di urbanizzazione con le tariffe del Comune e costo di costruzione con la classe dell'edificio (DM 10/5/1977).",
        synonyms: ["contributo di costruzione", "oneri", "oneri di urbanizzazione", "costo di costruzione", "bucalossi", "dm 801", "classe edificio", "permesso di costruire", "tabella ministeriale", "urbanizzazione primaria", "secondaria"],
        fields: [
            HTField("V", "Volume o superficie per gli oneri", .number("m³ o m²"), section: "Oneri di urbanizzazione"),
            HTField("tp", "Tariffa primaria", .number("€/unità"), help: "Dalla delibera del Comune", section: "Oneri di urbanizzazione"),
            HTField("ts", "Tariffa secondaria", .number("€/unità"), section: "Oneri di urbanizzazione"),
            HTField("rows", "Alloggi (superficie utile abitabile)", .lines("Alloggio 1; 85\nAlloggio 2; 120"),
                    help: "Una riga per alloggio: nome; Su in m²", section: "Costo di costruzione"),
            HTField("snr", "Superficie non residenziale (Snr)", .number("m²"), help: "Cantine, soffitte, autorimesse, androni, logge, balconi", section: "Costo di costruzione"),
            HTField("car", "Caratteristiche particolari (art. 7)", .count, initial: "0", help: "Quante tra: più ascensori per scala sotto 6 piani, scala di servizio non obbligatoria, altezza netta oltre 3 m, piscina, alloggio di custodia (per meno di 15 unità)", section: "Costo di costruzione"),
            HTField("A", "Costo base di costruzione", .number("€/m²"), help: "Aggiornato dalla Regione o dal Comune", section: "Costo di costruzione"),
            HTField("al", "Aliquota del contributo", .number("%"), help: "Dal 5 al 20 %, la fissa il Comune", section: "Costo di costruzione")],
        solve: { inp in
            var o = HTOutput()
            var tot = 0.0, any = false
            if let V = inp.v("V"), V > 0, inp.v("tp") != nil || inp.v("ts") != nil {
                let p = V * (inp.v("tp") ?? 0), s = V * (inp.v("ts") ?? 0)
                o.results += [HTRow(label: "Urbanizzazione primaria", value: eur(p)), HTRow(label: "Urbanizzazione secondaria", value: eur(s))]
                tot += p + s; any = true
            }
            let (rows, errs) = HTLines.parse(inp.t("rows"), numbers: 1)
            if !errs.isEmpty { o.error = errs.joined(separator: "; "); return o }
            if !rows.isEmpty {
                let sus = rows.map { $0.values[0] }
                guard sus.allSatisfy({ $0 > 0 }) else { o.error = "le superfici degli alloggi devono essere maggiori di zero"; return o }
                let su = sus.reduce(0, +)
                let i1 = sus.reduce(0) { $0 + $1 / su * incrementoSu($1) }
                let snr = max(0, inp.v("snr") ?? 0)
                let i2 = incrementoSnr(snr / su * 100)
                let i3 = Double(min(5, max(0, inp.i("car") ?? 0))) * 10
                let I = i1 + i2 + i3
                let c = classe(I)
                let sc = su + 0.6 * snr
                o.details = [HTRow(label: "Su totale", value: m2(su)), HTRow(label: "Sc = Su + 60 % Snr", value: m2(sc)),
                             HTRow(label: "i1 (superficie degli alloggi)", value: pct(i1)), HTRow(label: "i2 (Snr/Su " + HTFormat.num(snr / su * 100, 1) + " %)", value: pct(i2, 0)),
                             HTRow(label: "i3 (caratteristiche)", value: pct(i3, 0))]
                o.results.append(HTRow(label: "Classe dell'edificio", value: romani[c.n - 1] + " (incremento " + pct(I) + ", maggiorazione " + pct(c.m, 0) + ")", highlight: true))
                o.computed = ["i1": i1, "I": I, "M": c.m, "sc": sc]
                if let A = inp.v("A"), A > 0 {
                    let B = A * (1 + c.m / 100), C = sc * B
                    o.results += [HTRow(label: "Costo maggiorato", value: eur(B) + "/m²"), HTRow(label: "Costo di costruzione dell'edificio", value: eur(C))]
                    if let al = inp.v("al") {
                        guard al >= 0, al <= 100 else { o.error = "aliquota tra 0 e 100 %"; return o }
                        let q = C * al / 100
                        o.results.append(HTRow(label: "Quota sul costo di costruzione", value: eur(q), highlight: true))
                        tot += q; any = true
                        o.computed["q"] = q
                    } else { o.missing.append("aliquota del Comune per la quota sul costo di costruzione") }
                } else { o.missing.append("costo base di costruzione per l'importo") }
                o.table = HTTable(title: "Alloggi (art. 5)", headers: ["Alloggio", "Su", "Incremento"],
                                  rows: rows.map { [$0.name, m2($0.values[0]), pct(incrementoSu($0.values[0]), 0)] }, ok: rows.map { _ in true }, chosen: nil)
            }
            if any { o.results.insert(HTRow(label: "Contributo totale", value: eur(tot), highlight: true), at: 0); o.computed["tot"] = tot }
            if !any && rows.isEmpty { o.missing = ["tariffe e volume per gli oneri, oppure gli alloggi per il costo di costruzione"]; return o }
            o.formulas = ["oneri = quantità · (tariffa primaria + secondaria)", "costo = Sc · costo base · (1 + maggiorazione)", "quota = costo · aliquota"]
            o.assumptions = ["DM 10/5/1977 n. 801 per gli edifici residenziali; superfici turistiche, commerciali e direzionali nel residenziale (St, art. 9) non comprese",
                             "riduzioni, esenzioni (art. 17 DPR 380/2001) e scomputi si applicano a parte; il calcolo che vale è quello del Comune"]
            return o
        })

    // MARK: Accessibilità (DM 236/1989)

    static let accTipi = ["Nuovo edificio residenziale", "Nuovo edificio non residenziale", "Adeguamento di edificio esistente"]
    static let accessibilita = HTModule(
        id: "accessibilita", title: "Accessibilità", category: "Urbanistica ed edilizia",
        summary: "Porte, corridoi, spazi di rotazione, bagno, ascensore e parapetti confrontati con i minimi del DM 236/1989.",
        synonyms: ["accessibilita", "barriere architettoniche", "dm 236", "236/89", "disabili", "carrozzina", "sedia a ruote", "ascensore", "bagno disabili", "porte", "corridoio", "rotazione", "legge 13", "adattabilita", "visitabilita"],
        fields: [
            HTField("tipo", "Intervento", .choice(accTipi), section: "Edificio"),
            HTField("pi", "Porta d'ingresso (luce netta)", .number("cm"), section: "Porte e percorsi"),
            HTField("pa", "Porte interne (luce netta minima)", .number("cm"), section: "Porte e percorsi"),
            HTField("co", "Corridoi (larghezza minima)", .number("cm"), section: "Porte e percorsi"),
            HTField("rot", "Spazio di rotazione libero (lato minore)", .number("cm"), section: "Porte e percorsi"),
            HTField("cl", "Cabina ascensore: larghezza", .number("cm"), section: "Ascensore"),
            HTField("cp", "Cabina ascensore: profondità", .number("cm"), section: "Ascensore"),
            HTField("cpo", "Porta della cabina (luce netta)", .number("cm"), section: "Ascensore"),
            HTField("pia", "Piattaforma davanti alla porta (lato minore)", .number("cm"), section: "Ascensore"),
            HTField("wc", "Asse del wc dalla parete laterale", .number("cm"), section: "Bagno"),
            HTField("acc", "Spazio di accostamento laterale al wc", .number("cm"), help: "Misurato dall'asse del wc", section: "Bagno"),
            HTField("lav", "Spazio frontale al lavabo", .number("cm"), help: "Dal bordo anteriore", section: "Bagno"),
            HTField("par", "Parapetti di balconi e terrazze", .number("cm"), section: "Balconi")],
        solve: { inp in
            var o = HTOutput()
            let t = accTipi.firstIndex(of: inp.c("tipo")) ?? 0
            // ascensore (8.1.12): a) non residenziale 140×110, porta 80, piattaforma 150; b) residenziale 130×95, porta 80,
            // piattaforma 150; c) adeguamento 120×80, porta 75, piattaforma 140
            let asc: (l: Double, p: Double, po: Double, pi: Double) = t == 1 ? (110, 140, 80, 150) : (t == 0 ? (95, 130, 80, 150) : (80, 120, 75, 140))
            let checks: [(String, String, Double, String)] = [
                ("pi", "Porta d'ingresso", 80, "8.1.1"), ("pa", "Porte interne", 75, "8.1.1"), ("co", "Corridoi", 100, "8.1.9"),
                ("rot", "Rotazione di 360°", t == 2 ? 140 : 150, "8.0.2"),
                ("cl", "Cabina: larghezza", asc.l, "8.1.12"), ("cp", "Cabina: profondità", asc.p, "8.1.12"),
                ("cpo", "Porta della cabina", asc.po, "8.1.12"), ("pia", "Piattaforma davanti alla cabina", asc.pi, "8.1.12"),
                ("wc", "Asse wc dalla parete", 40, "8.1.6"), ("acc", "Accostamento laterale al wc", 100, "8.1.6"),
                ("lav", "Spazio frontale al lavabo", 80, "8.1.6"), ("par", "Parapetto", 100, "8.1.8")]
            var rows: [[String]] = [], oks: [Bool] = []
            for (k, name, minv, ref) in checks {
                guard let v = inp.v(k) else { continue }
                let ok = v >= minv - 1e-9
                rows.append([name, cm(v), "≥ " + cm(minv), ref, ok ? "sì" : "manca " + cm(minv - v)])
                oks.append(ok)
            }
            guard !rows.isEmpty else { o.missing = ["almeno una misura da controllare"]; return o }
            let bad = oks.filter { !$0 }.count
            o.results = [HTRow(label: "Esito", value: bad == 0 ? "tutte le misure rispettano i minimi" : "\(bad) misure sotto il minimo", highlight: true),
                         HTRow(label: "Misure controllate", value: "\(rows.count)")]
            o.table = HTTable(title: "DM 236/1989", headers: ["Misura", "Progetto", "Minimo", "Punto", "Esito"], rows: rows, ok: oks, chosen: nil)
            o.assumptions = ["valori minimi del DM 236/1989; nell'adeguamento sono ammessi spazi di manovra ridotti (8.0.2) e l'ascensore del punto 8.1.12 c",
                             "parapetto: altezza almeno 100 cm e inattraversabile da una sfera di 10 cm (8.1.8)",
                             "il controllo non sostituisce la verifica di accessibilità, visitabilità e adattabilità richiesta dal progetto"]
            o.computed = ["bad": Double(bad)]
            return o
        })

    // MARK: Distanze

    static let distZone = ["Nuovi edifici (DM 1444/1968, art. 9: 10 m tra pareti finestrate)", "Zona C (altezza del più alto, se oltre 10 m)", "Zona A (non meno delle distanze esistenti)"]
    static let distanze = HTModule(
        id: "distanze", title: "Distanze", category: "Urbanistica ed edilizia",
        summary: "Distanza tra pareti finestrate (DM 1444/1968), dai confini e delle vedute (Codice civile), con il regolamento comunale.",
        synonyms: ["distanze", "distanza", "confini", "dm 1444", "10 metri", "pareti finestrate", "vedute", "codice civile", "873", "905", "906", "907", "distacchi", "fabbricati"],
        fields: [
            HTField("z", "Situazione", .choice(distZone), section: "Tra edifici"),
            HTField("dF", "Distanza tra le pareti", .length, section: "Tra edifici"),
            HTField("fin", "Almeno una parete finestrata", .toggle, initial: "1", section: "Tra edifici"),
            HTField("Hmax", "Altezza dell'edificio più alto", .length, section: "Tra edifici", when: ("z", [distZone[1]])),
            HTField("dEs", "Distanza esistente", .length, section: "Tra edifici", when: ("z", [distZone[2]])),
            HTField("dC", "Distanza dal confine", .length, section: "Dal confine"),
            HTField("rC", "Minimo del regolamento dal confine", .length, help: "Dalle NTA o dal regolamento edilizio", section: "Dal confine"),
            HTField("vD", "Veduta diretta: distanza dal confine", .length, section: "Vedute"),
            HTField("vO", "Veduta obliqua: distanza dal confine", .length, section: "Vedute")],
        solve: { inp in
            var o = HTOutput()
            var rows: [[String]] = [], oks: [Bool] = []
            func add(_ name: String, _ v: Double, _ minv: Double, _ ref: String) {
                let ok = v >= minv - 1e-9
                rows.append([name, HTFormat.m(v), "≥ " + HTFormat.m(minv), ref, ok ? "sì" : "manca " + HTFormat.m(minv - v)]); oks.append(ok)
            }
            let zi = distZone.firstIndex(of: inp.c("z")) ?? 0
            if let d = inp.v("dF") {
                switch zi {
                case 1:
                    let h = inp.v("Hmax") ?? 0
                    if inp.f("fin") { add("Tra pareti finestrate (zona C)", d, max(10, h), "DM 1444/68 art. 9 n. 3") }
                    add("Tra costruzioni (Codice civile)", d, 3, "c.c. art. 873")
                case 2:
                    if let e = inp.v("dEs") { add("Tra edifici (zona A)", d, e, "DM 1444/68 art. 9 n. 1") }
                default:
                    if inp.f("fin") { add("Tra pareti finestrate", d, 10, "DM 1444/68 art. 9 n. 2") }
                    add("Tra costruzioni (Codice civile)", d, 3, "c.c. art. 873")
                }
            }
            if let d = inp.v("dC") {
                if let r = inp.v("rC") { add("Dal confine (regolamento)", d, r, "NTA / regolamento") }
                else { o.warnings.append("dal confine il minimo lo fissa lo strumento urbanistico: scrivilo per il controllo") }
            }
            if let v = inp.v("vD") { add("Veduta diretta dal confine", v, 1.5, "c.c. art. 905") }
            if let v = inp.v("vO") { add("Veduta obliqua dal confine", v, 0.75, "c.c. art. 906") }
            guard !rows.isEmpty else { o.missing = ["almeno una distanza"]; return o }
            let bad = oks.filter { !$0 }.count
            o.results = [HTRow(label: "Esito", value: bad == 0 ? "distanze rispettate" : "\(bad) distanze insufficienti", highlight: true)]
            o.table = HTTable(title: "Distanze", headers: ["Distanza", "Progetto", "Minimo", "Norma", "Esito"], rows: rows, ok: oks, chosen: nil)
            o.assumptions = ["DM 1444/1968 art. 9: distanza minima assoluta di 10 m tra pareti finestrate e pareti di edifici antistanti (inderogabile salvo piani attuativi e art. 2-bis DPR 380/2001)",
                             "Codice civile: 3 m tra costruzioni (art. 873) salvo distanze maggiori dei regolamenti; vedute dirette 1,5 m (905) e oblique 0,75 m (906) dal confine",
                             "le distanze si misurano in modo radiale o lineare a seconda del regolamento comunale: verifica quale si applica"]
            o.computed = ["bad": Double(bad)]
            return o
        })

    // MARK: Sterri e riporti (griglia di quote)

    static func gridParse(_ text: String) -> (rows: [[Double]], error: String?) {
        var rows: [[Double]] = []
        for (i, raw) in text.components(separatedBy: .newlines).enumerated() {
            let l = raw.trimmingCharacters(in: .whitespaces)
            if l.isEmpty || l.hasPrefix("#") { continue }
            var r: [Double] = []
            for p in l.split(separator: ";").map({ $0.trimmingCharacters(in: .whitespaces) }) {
                guard case .value(let v) = HTNum.parse(p) else { return ([], "riga \(i + 1): «" + p + "» non è una quota") }
                r.append(v)
            }
            rows.append(r)
        }
        if let n = rows.first?.count, rows.contains(where: { $0.count != n }) { return ([], "tutte le righe devono avere lo stesso numero di quote") }
        return (rows, nil)
    }

    /// Volumi di scavo e riporto con il metodo dei prismi: celle tutte in scavo o in riporto = area · media;
    /// celle miste = area/4 · (Σ positivi)² / Σ|d| (e analogo per i negativi).
    static func cutFill(_ g: [[Double]], step: Double, design: Double) -> (cut: Double, fill: Double) {
        var cut = 0.0, fill = 0.0
        let A = step * step
        guard g.count >= 2, let n = g.first?.count, n >= 2 else { return (0, 0) }
        for i in 0..<(g.count - 1) {
            for j in 0..<(n - 1) {
                let d = [g[i][j], g[i][j + 1], g[i + 1][j], g[i + 1][j + 1]].map { $0 - design }
                let pos = d.filter { $0 > 0 }.reduce(0, +), neg = -d.filter { $0 < 0 }.reduce(0, +)
                if neg == 0 { cut += A * pos / 4 }
                else if pos == 0 { fill += A * neg / 4 }
                else {
                    let s = pos + neg
                    cut += A / 4 * pos * pos / s
                    fill += A / 4 * neg * neg / s
                }
            }
        }
        return (cut, fill)
    }

    static let sterri = HTModule(
        id: "sterri", title: "Sterri e riporti", category: "Geometria e materiali",
        summary: "Volumi di scavo e di riempimento da una griglia di quote del terreno e dalla quota di progetto.",
        synonyms: ["sterri", "riporti", "scavo", "scavi", "riempimento", "movimento terra", "sbancamento", "quote", "griglia", "computo", "rinterro", "piano quotato"],
        fields: [
            HTField("rows", "Quote del terreno (righe della griglia)", .lines("10,40; 10,55; 10,70\n10,30; 10,45; 10,60\n10,20; 10,35; 10,50"),
                    help: "Una riga per fila di punti, quote separate da ; (stesso numero in ogni riga)", section: "Terreno"),
            HTField("p", "Passo della griglia", .length, initial: "5", section: "Terreno"),
            HTField("q", "Quota di progetto", .length, section: "Progetto"),
            HTField("k", "Coefficiente di rigonfiamento", .number(""), initial: "1,25", help: "Per il volume da trasportare", section: "Progetto", presets: ["1,10", "1,25", "1,40"])],
        solve: { inp in
            var o = HTOutput()
            let (g, err) = gridParse(inp.t("rows"))
            if let e = err { o.error = e; return o }
            guard g.count >= 2, (g.first?.count ?? 0) >= 2 else { o.missing = ["almeno 2 righe da 2 quote"]; return o }
            guard let p = inp.v("p"), p > 0 else { o.missing = ["passo della griglia"]; return o }
            guard let q = inp.v("q") else { o.missing = ["quota di progetto"]; return o }
            let r = cutFill(g, step: p, design: q)
            let k = inp.v("k") ?? 1
            o.results = [HTRow(label: "Scavo (in banco)", value: HTFormat.m3(r.cut), highlight: true),
                         HTRow(label: "Riporto", value: HTFormat.m3(r.fill), highlight: true),
                         HTRow(label: "Differenza", value: (r.cut >= r.fill ? "eccedenza di scavo " : "terra da portare ") + HTFormat.m3(abs(r.cut - r.fill))),
                         HTRow(label: "Scavo da trasportare (sciolto)", value: HTFormat.m3(r.cut * k))]
            let all = g.flatMap { $0 }
            o.details = [HTRow(label: "Area della griglia", value: m2(Double(g.count - 1) * Double(g[0].count - 1) * p * p)),
                         HTRow(label: "Quote del terreno", value: HTFormat.num(all.min() ?? 0, 2) + " – " + HTFormat.num(all.max() ?? 0, 2) + " m")]
            o.formulas = ["cella intera: V = A · media(d)", "cella mista: V scavo = A/4 · (Σd+)² / Σ|d|, V riporto = A/4 · (Σd−)² / Σ|d|"]
            o.assumptions = ["metodo dei prismi a base quadrata; d = quota del terreno − quota di progetto", "scarpate e piani inclinati non sono compresi: per quelli servono le sezioni"]
            o.computed = ["cut": r.cut, "fill": r.fill]
            return o
        })

    // MARK: Valore catastale

    static let catCategorie: [(name: String, imu: Double, reg: Double?)] = [
        ("A/2–A/7, A/11 (abitazioni)", 160, 120), ("A/1, A/8, A/9 (abitazioni di lusso)", 160, 120), ("A/10 (uffici)", 80, 60),
        ("B (uso collettivo)", 140, 168), ("C/1 (negozi)", 55, 40.8), ("C/2, C/6, C/7 (magazzini, autorimesse, tettoie)", 160, 120),
        ("C/3, C/4, C/5 (laboratori, palestre)", 140, 120), ("D/5 (banche, assicurazioni)", 80, nil), ("D (escluso D/5)", 65, nil)]
    static let valoreCatastale = HTModule(
        id: "valorecatastale", title: "Valore catastale", category: "Economia",
        summary: "Dalla rendita la base imponibile IMU e il valore catastale per l'imposta di registro (prezzo-valore).",
        synonyms: ["valore catastale", "rendita", "rendita catastale", "imu", "moltiplicatore", "imposta di registro", "prezzo valore", "prima casa", "base imponibile", "catasto"],
        fields: [
            HTField("r", "Rendita catastale", .number("€")),
            HTField("cat", "Categoria", .choice(catCategorie.map { $0.name })),
            HTField("pc", "Prima casa (per il registro)", .toggle)],
        solve: { inp in
            var o = HTOutput()
            guard let r = inp.v("r") else { o.missing = ["rendita catastale"]; return o }
            guard r > 0 else { o.error = "la rendita deve essere maggiore di zero"; return o }
            let c = catCategorie.first { $0.name == inp.c("cat") } ?? catCategorie[0]
            let riv = r * 1.05
            o.results = [HTRow(label: "Base imponibile IMU", value: eur(riv * c.imu), highlight: true),
                         HTRow(label: "Rendita rivalutata del 5 %", value: eur(riv))]
            let pc = inp.f("pc")
            let eligible = c.name.hasPrefix("A/2") || c.name.hasPrefix("C/2")
            if pc && !eligible {
                o.warnings.append("l'agevolazione prima casa non vale per A/1, A/8, A/9 né per categorie diverse dalle abitazioni e dalle loro pertinenze")
            }
            if let reg = c.reg {
                let k = pc && eligible ? 110 : reg
                o.results.append(HTRow(label: "Valore per il registro (prezzo-valore)", value: eur(riv * k), highlight: true))
                o.details = [HTRow(label: "Moltiplicatore IMU", value: HTFormat.num(c.imu, 0)),
                             HTRow(label: "Moltiplicatore registro", value: HTFormat.num(k, 1))]
                o.computed["reg"] = riv * k
            } else {
                o.details = [HTRow(label: "Moltiplicatore IMU", value: HTFormat.num(c.imu, 0))]
                o.warnings.append("per le categorie D il valore ai fini del registro va verificato caso per caso")
            }
            o.formulas = ["base IMU = rendita · 1,05 · moltiplicatore"]
            o.assumptions = ["moltiplicatori IMU della L. 160/2019 (c. 745); registro: 110 prima casa, 120 altre abitazioni e pertinenze",
                             "il prezzo-valore vale solo per le cessioni a persone fisiche di abitazioni e pertinenze: per l'atto decide il notaio"]
            o.computed["imu"] = riv * c.imu
            return o
        })

    // MARK: Superfici del Regolamento edilizio tipo (Intesa 20/10/2016, definizioni 14–16)

    static let superficiRET = HTModule(
        id: "superficiret", title: "Superfici RET", category: "Urbanistica ed edilizia",
        summary: "Superficie utile, accessoria e complessiva (SC = SU + 60 % SA) dall'elenco dei locali, secondo le definizioni uniformi.",
        synonyms: ["superficie utile", "superficie accessoria", "superficie complessiva", "su", "sa", "sc", "ret", "regolamento edilizio tipo", "definizioni uniformi", "snr", "60%"],
        fields: [
            HTField("rows", "Locali", .lines("Soggiorno; 28,5; U\nCamera; 14; U\nBagno; 5,2; U\nBalcone; 8; A\nCantina; 6; A"),
                    help: "Una riga per locale: nome; superficie netta in m²; U (utile) o A (accessoria)", section: "Locali")],
        solve: { inp in
            var o = HTOutput()
            let (rows, errs) = taggedLines(inp.t("rows"))
            if !errs.isEmpty { o.error = errs.joined(separator: "; "); return o }
            guard !rows.isEmpty else { o.missing = ["almeno un locale"]; return o }
            var su = 0.0, sa = 0.0, unknown: [String] = []
            for r in rows {
                guard r.value >= 0 else { o.error = r.name + ": superficie negativa"; return o }
                switch r.tag.uppercased() {
                case "U": su += r.value
                case "A": sa += r.value
                default: unknown.append(r.name)
                }
            }
            if !unknown.isEmpty { o.error = "tipo da indicare con U o A: " + unknown.joined(separator: ", "); return o }
            let sc = su + 0.6 * sa
            o.results = [HTRow(label: "Superficie complessiva SC", value: m2(sc), highlight: true),
                         HTRow(label: "Superficie utile SU", value: m2(su)),
                         HTRow(label: "Superficie accessoria SA", value: m2(sa)),
                         HTRow(label: "SA / SU", value: su > 0 ? pct(sa / su * 100, 1) : "—")]
            o.table = HTTable(title: "Locali", headers: ["Locale", "m²", "Tipo"],
                              rows: rows.map { [$0.name, m2($0.value), $0.tag.uppercased() == "U" ? "utile" : "accessoria"] }, ok: rows.map { _ in true }, chosen: nil)
            o.formulas = ["SC = SU + 60 % SA"]
            o.assumptions = ["definizioni uniformi del Regolamento edilizio tipo (n. 14 SU, 15 SA, 16 SC), recepite in Veneto",
                             "SU e SA al netto di murature, pilastri, tramezzi, sguinci e vani di porte e finestre",
                             "sono accessorie tra l'altro logge, balconi, terrazze, portici, cantine, soffitte, autorimesse e vani scala: l'elenco esatto e le esclusioni sono nel regolamento comunale"]
            o.computed = ["sc": sc, "su": su, "sa": sa]
            return o
        })
}
