import Foundation

// HYPER+ TOOLS · fase D, strumenti per architetti (2/2, solo Foundation): requisiti degli alloggi, parcella,
// illuminotecnica, parapetti, livellazione, ergonomia e arredo, piastrelle, fotovoltaico, acqua piovana, ricambi d'aria.
// I valori di manualistica (ergonomia, illuminazione delle abitazioni) sono dichiarati come indicativi.

enum HTCatalogE {
    static let modules: [HTModule] = [blondel, requisiti, parcella, luce, parapetti, livellazione, ergonomia, piastrelle,
                                      fotovoltaico, pioggia, ricambi]

    static func eur(_ v: Double) -> String { return HTCatalogD.eur(v) }
    static func m2(_ v: Double) -> String { return HTFormat.m2(v) }

    // MARK: Alzata e pedata (2a + p; DM 236/1989 punto 8.1.10)

    static let blondelTipi = ["Scala comune o di uso pubblico (pedata ≥ 30 cm)", "Scala interna all'unità (pedata ≥ 25 cm)"]
    static let blondelLim = "Limiti (modificabili)"
    static let blondel = HTModule(
        id: "blondel", title: "Alzata e pedata (2a + p)", category: "Architettura",
        summary: "Dall'alzata la pedata o dalla pedata l'alzata con la regola 2a + p; verifica di una coppia e combinazioni pronte.",
        synonyms: ["2a+p", "2a + p", "blondel", "alzata", "pedata", "gradino", "gradini", "rapporto alzata pedata", "passo", "62 64", "scala"],
        fields: [
            HTField("a", "Alzata", .length, unit: "cm", help: "Scrivi l'alzata, la pedata o entrambe", section: "Gradino"),
            HTField("p", "Pedata", .length, unit: "cm", section: "Gradino"),
            HTField("tipo", "Scala", .choice(blondelTipi), section: "Gradino"),
            HTField("B", "2a + p di riferimento", .length, unit: "cm", initial: "63", section: blondelLim),
            HTField("bMin", "2a + p minimo", .length, unit: "cm", initial: "62", section: blondelLim),
            HTField("bMax", "2a + p massimo", .length, unit: "cm", initial: "64", section: blondelLim),
            HTField("pMin", "Pedata minima", .length, unit: "cm", help: "Vuota: 30 cm per le scale comuni, 25 cm per quelle interne", section: blondelLim),
            HTField("aMax", "Alzata massima", .length, unit: "cm", help: "Facoltativa: regolamento edilizio", section: blondelLim)],
        solve: { inp in
            var o = HTOutput()
            let B = inp.v("B") ?? 0.63
            guard B > 0 else { o.error = "il 2a + p di riferimento deve essere maggiore di zero"; return o }
            var a = inp.v("a"), p = inp.v("p")
            if a == nil && p == nil { o.missing = ["l'alzata, la pedata o entrambe"]; return o }
            if let x = a, p == nil { p = B - 2 * x; o.computed["p"] = p }
            else if let y = p, a == nil { a = (B - y) / 2; o.computed["a"] = a }
            guard let A = a, let P = p, A > 0, P > 0 else { o.error = "con questi valori l'alzata o la pedata risultano nulle o negative"; return o }
            let interna = inp.c("tipo") == blondelTipi[1]
            let pMin = inp.v("pMin") ?? (interna ? 0.25 : 0.30)
            let bMin = inp.v("bMin"), bMax = inp.v("bMax"), aMax = inp.v("aMax")
            func issues(_ a: Double, _ p: Double) -> [String] {
                var r: [String] = []
                if let x = bMin, !HTTol.ge(2 * a + p, x) { r.append("2a + p sotto il minimo") }
                if let x = bMax, !HTTol.le(2 * a + p, x) { r.append("2a + p oltre il massimo") }
                if !HTTol.ge(p, pMin) { r.append("pedata sotto il minimo") }
                if let x = aMax, !HTTol.le(a, x) { r.append("alzata oltre il massimo") }
                return r
            }
            let iss = issues(A, P)
            let ang: Double = atan2(A, P)
            let incl: String = HTFormat.deg(ang) + " (" + HTFormat.pct(ang) + ")"
            o.results = [HTRow(label: "Alzata", value: HTFormat.cm(A), highlight: o.computed["a"] != nil),
                         HTRow(label: "Pedata", value: HTFormat.cm(P), highlight: o.computed["p"] != nil),
                         HTRow(label: "2a + p", value: HTFormat.cm(2 * A + P), highlight: true),
                         HTRow(label: "Inclinazione", value: incl),
                         HTRow(label: "Esito", value: iss.isEmpty ? "rispetta i limiti" : iss.joined(separator: ", "), highlight: true)]
            if inp.v("a") != nil && inp.v("p") != nil {
                let conP: String = "pedata " + HTFormat.cm(B - 2 * A) + " per questa alzata"
                let conA: String = "alzata " + HTFormat.cm((B - P) / 2) + " per questa pedata"
                o.details.append(HTRow(label: "Con 2a + p = " + HTFormat.cm(B), value: conP + ", " + conA))
            }
            // combinazioni pronte: alzate da 15 a 19 cm ogni 0,5 cm, pedata dalla regola
            let alzate = (0...8).map { 0.15 + Double($0) * 0.005 }
            o.table = HTTable(title: "Combinazioni con 2a + p = " + HTFormat.cm(B), headers: ["Alzata", "Pedata", "2a + p", "Inclinazione", "Esito"],
                              rows: alzate.map { x -> [String] in
                                  let y: Double = B - 2 * x
                                  let r: [String] = y > 0 ? issues(x, y) : ["pedata nulla"]
                                  let inc: String = y > 0 ? HTFormat.deg(atan2(x, y)) : "—"
                                  let esito: String = r.isEmpty ? "ammessa" : r.joined(separator: ", ")
                                  return [HTFormat.cm(x), HTFormat.cm(y), HTFormat.cm(2 * x + y), inc, esito] },
                              ok: alzate.map { x in B - 2 * x > 0 && issues(x, B - 2 * x).isEmpty },
                              chosen: alzate.firstIndex { abs($0 - A) < 1e-9 })
            o.table?.applyKey = "a"
            o.table?.applyValues = alzate.map { HTFormat.num($0 * 100, 1) }
            var d = HTDrawing()
            d.caption = "Tre gradini in proporzione"
            var pts = [HTPt(0, 0)]
            for i in 0..<3 { pts.append(HTPt(Double(i) * P, Double(i + 1) * A)); pts.append(HTPt(Double(i + 1) * P, Double(i + 1) * A)) }
            d.poly(pts, closed: false, .strong)
            d.line(HTPt(0, A), HTPt(2 * P, 3 * A), .dashed)
            d.dim(HTPt(0, 0), HTPt(0, A), 14, HTFormat.num(A * 100, 1), hi: o.computed["a"] != nil)
            d.dim(HTPt(0, A), HTPt(P, A), 12, HTFormat.num(P * 100, 1), hi: o.computed["p"] != nil)
            d.label(HTPt(2 * P, A * 0.6), "2a + p = " + HTFormat.num((2 * A + P) * 100, 1), hi: true, small: true)
            o.drawings = [d]
            o.formulas = ["2a + p = passo di riferimento (regola di Blondel)", "pedata = (2a + p) − 2 · alzata", "alzata = ((2a + p) − pedata) / 2", "inclinazione = atan(alzata / pedata)"]
            o.assumptions = ["DM 236/1989, punto 8.1.10 (richiamato per gli edifici pubblici dall'art. 7 del DPR 503/1996): nelle scale comuni o di uso pubblico pedata di almeno 30 cm e 2a + p tra 62 e 64 cm; il punto 4.1.10 dà i criteri generali (andamento regolare e omogeneo)",
                             "stesso punto 8.1.10: nelle scale che non sono parte comune né di uso pubblico larghezza minima 0,80 m e stesso rapporto tra alzata e pedata, con pedata di almeno 25 cm; in Veneto per gli edifici aperti al pubblico vale anche la DGR 1428/2011",
                             "regolamenti edilizi e norme per i luoghi di lavoro possono fissare valori diversi: i limiti si cambiano nei campi",
                             "per dividere un dislivello in alzate uguali usa lo strumento Scale"]
            return o
        })

    // MARK: Requisiti degli alloggi (DM 5/7/1975; art. 24 c. 5-bis DPR 380/2001)

    static let reqModi = ["Alloggio con stanze", "Alloggio monostanza"]
    static let requisiti = HTModule(
        id: "requisiti", title: "Requisiti degli alloggi", category: "Urbanistica ed edilizia",
        summary: "Superfici minime per abitante, camere, soggiorno, monolocali e altezze (DM 5/7/1975), con le deroghe del Salva Casa.",
        synonyms: ["requisiti igienico sanitari", "dm 5 luglio 1975", "altezza minima", "2,70", "2,40", "monolocale", "monostanza", "camera da letto", "9 mq", "14 mq", "28 mq", "agibilita", "abitabilita", "salva casa"],
        fields: [
            HTField("modo", "Alloggio", .choice(reqModi), section: "Alloggio"),
            HTField("n", "Persone", .count, initial: "2", section: "Alloggio"),
            HTField("sab", "Superficie abitabile", .number("m²"), help: "Somma dei locali abitabili, al netto", section: "Alloggio", when: ("modo", [reqModi[0]])),
            HTField("sog", "Soggiorno", .number("m²"), section: "Alloggio", when: ("modo", [reqModi[0]])),
            HTField("rows", "Camere da letto", .lines("Camera matrimoniale; 14; 2\nCamera; 9; 1"),
                    help: "Una riga per camera: nome; superficie; posti letto", section: "Alloggio", when: ("modo", [reqModi[0]])),
            HTField("smono", "Superficie del monolocale, servizi compresi", .number("m²"), section: "Alloggio", when: ("modo", [reqModi[1]])),
            HTField("ha", "Altezza dei locali abitabili", .length, section: "Altezze"),
            HTField("hs", "Altezza di bagni, corridoi, ripostigli", .length, section: "Altezze"),
            HTField("der", "Applica le deroghe dell'art. 24 c. 5-bis (Salva Casa)", .toggle, section: "Deroghe")],
        solve: { inp in
            var o = HTOutput()
            let der = inp.f("der")
            let n = max(0, inp.i("n") ?? 0)
            var rows: [[String]] = [], oks: [Bool] = []
            func add(_ name: String, _ v: Double, _ minv: Double, _ unit: String, _ ref: String) {
                let ok = v >= minv - 1e-9
                rows.append([name, HTFormat.num(v, 2) + unit, "≥ " + HTFormat.num(minv, 2) + unit, ref, ok ? "sì" : "manca " + HTFormat.num(minv - v, 2) + unit])
                oks.append(ok)
            }
            if inp.c("modo") == reqModi[1] {
                if let s = inp.v("smono") {
                    guard n == 1 || n == 2 else { o.error = "il monostanza è previsto per 1 o 2 persone"; return o }
                    let minv = n == 1 ? (der ? 20.0 : 28.0) : (der ? 28.0 : 38.0)
                    add("Monostanza per \(n) " + (n == 1 ? "persona" : "persone"), s, minv, " m²", der ? "art. 24 c. 5-bis" : "DM 5/7/75 art. 3")
                }
            } else {
                if let s = inp.v("sab"), n > 0 {
                    add("Superficie abitabile per \(n) persone", s, 14 * Double(min(n, 4)) + 10 * Double(max(0, n - 4)), " m²", "DM 5/7/75 art. 2")
                }
                if let s = inp.v("sog") { add("Soggiorno", s, 14, " m²", "DM 5/7/75 art. 2") }
                let (cam, errs) = HTLines.parse(inp.t("rows"), numbers: 2)
                if !errs.isEmpty { o.error = errs.joined(separator: "; "); return o }
                for c in cam {
                    let posti = Int(c.values[1].rounded())
                    guard posti == 1 || posti == 2 else { o.error = c.name + ": posti letto 1 o 2"; return o }
                    add(c.name + " (\(posti) " + (posti == 1 ? "posto" : "posti") + ")", c.values[0], posti == 1 ? 9 : 14, " m²", "DM 5/7/75 art. 2")
                }
            }
            if let h = inp.v("ha") { add("Altezza dei locali abitabili", h, der ? 2.40 : 2.70, " m", der ? "art. 24 c. 5-bis" : "DM 5/7/75 art. 1") }
            if let h = inp.v("hs") { add("Altezza di servizi e corridoi", h, 2.40, " m", "DM 5/7/75 art. 1") }
            guard !rows.isEmpty else { o.missing = ["almeno una superficie o un'altezza"]; return o }
            let bad = oks.filter { !$0 }.count
            o.results = [HTRow(label: "Esito", value: bad == 0 ? "requisiti rispettati" : "\(bad) requisiti non rispettati", highlight: true)]
            o.table = HTTable(title: "Requisiti", headers: ["Requisito", "Progetto", "Minimo", "Norma", "Esito"], rows: rows, ok: oks, chosen: nil)
            o.assumptions = ["DM 5/7/1975: 14 m² per abitante per i primi quattro e 10 m² per i successivi; camere 9 m² (una persona) e 14 m² (due); soggiorno 14 m²; altezza 2,70 m (2,40 m per servizi e disimpegni)",
                             "nei Comuni montani sopra i 1000 m l'altezza può scendere a 2,55 m; regolamenti edilizi e leggi regionali (per esempio sui sottotetti) possono fissare valori diversi"]
            if der {
                o.warnings.append("deroghe dell'art. 24 c. 5-bis e 5-ter: valgono solo nelle ipotesi previste (requisiti di adattabilità del DM 236/1989, interventi di recupero, ventilazione e soluzioni alternative asseverate) e fino al nuovo decreto sui requisiti igienico-sanitari")
            }
            o.computed = ["bad": Double(bad)]
            return o
        })

    // MARK: Parcella (DM 17/6/2016)

    static let gradi: [(name: String, g: Double)] = [
        ("E.01 – Edifici rurali, industriali semplici", 0.65), ("E.02 – Edifici rurali, industriali complessi", 0.95),
        ("E.03 – Ostelli, ristoranti, negozi semplici", 0.95), ("E.04 – Alberghi, centri commerciali", 1.20),
        ("E.05 – Edifici e pertinenze semplici", 0.65), ("E.06 – Residenza di tipo corrente", 0.95),
        ("E.07 – Residenza di pregio", 1.20), ("E.20 – Interventi su edifici esistenti", 0.95),
        ("E.21 – Interventi su edifici esistenti di interesse", 1.20), ("E.22 – Interventi su edifici vincolati", 1.55)]
    static let prestazioni: [(code: String, name: String, q: Double, phase: String)] = [
        ("QbI.01", "Relazioni, planimetrie, elaborati grafici", 0.09, "Progetto di fattibilità"),
        ("QbI.02", "Calcolo sommario della spesa, quadro economico", 0.01, "Progetto di fattibilità"),
        ("QbI.16", "Prime indicazioni per il PSC", 0.01, "Progetto di fattibilità"),
        ("QbII.01", "Relazioni, elaborati grafici, calcoli", 0.23, "Progetto definitivo"),
        ("QbII.03", "Disciplinare descrittivo e prestazionale", 0.01, "Progetto definitivo"),
        ("QbII.05", "Elenco prezzi, computo metrico, quadro economico", 0.07, "Progetto definitivo"),
        ("QbII.18", "Elaborati di progettazione antincendio", 0.06, "Progetto definitivo"),
        ("QbII.19", "Relazione paesaggistica", 0.02, "Progetto definitivo"),
        ("QbII.20", "Requisiti acustici", 0.02, "Progetto definitivo"),
        ("QbII.21", "Relazione energetica", 0.03, "Progetto definitivo"),
        ("QbII.23", "Aggiornamento delle indicazioni per il PSC", 0.01, "Progetto definitivo"),
        ("QbIII.01", "Relazioni, elaborati grafici, calcoli esecutivi", 0.07, "Progetto esecutivo"),
        ("QbIII.02", "Particolari costruttivi e decorativi", 0.13, "Progetto esecutivo"),
        ("QbIII.03", "Computo metrico estimativo, incidenza manodopera", 0.04, "Progetto esecutivo"),
        ("QbIII.04", "Schema di contratto, capitolato, cronoprogramma", 0.02, "Progetto esecutivo"),
        ("QbIII.05", "Piano di manutenzione", 0.02, "Progetto esecutivo"),
        ("QbIII.07", "Piano di sicurezza e coordinamento", 0.10, "Progetto esecutivo"),
        ("QcI.01", "Direzione lavori, assistenza al collaudo", 0.32, "Esecuzione"),
        ("QcI.02", "Liquidazione e rendicontazione", 0.03, "Esecuzione"),
        ("QcI.11", "Certificato di regolare esecuzione", 0.04, "Esecuzione"),
        ("QcI.12", "Coordinamento della sicurezza in esecuzione", 0.25, "Esecuzione")]
    static func qKey(_ code: String) -> String { return "q" + code.replacingOccurrences(of: ".", with: "") }
    static let qDefault: Set<String> = ["QbII.01", "QbIII.01", "QbIII.02", "QcI.01"]

    /// Parametro P (art. 4) e limite delle spese forfettarie (art. 5).
    static func parametroP(_ V: Double) -> Double { return 0.03 + 10 / pow(V, 0.4) }
    static func speseMax(_ V: Double) -> Double {
        if V <= 1_000_000 { return 25 }
        if V >= 25_000_000 { return 10 }
        return 25 - 15 * (V - 1_000_000) / 24_000_000
    }

    static func parcellaFields() -> [HTField] {
        var f: [HTField] = [HTField("V", "Costo delle opere (V)", .number("€"), section: "Opera"),
                            HTField("cat", "Categoria (grado di complessità G)", .choice(gradi.map { $0.name }), initial: gradi[5].name, section: "Opera")]
        for p in prestazioni {
            let label: String = p.code + " · " + p.name + " (Q " + HTFormat.num(p.q, 2) + ")"
            f.append(HTField(qKey(p.code), label, .toggle, initial: qDefault.contains(p.code) ? "1" : nil, section: p.phase))
        }
        f.append(HTField("sp", "Spese e oneri accessori", .number("%"), help: "Vuoto = il massimo dell'art. 5", section: "Totale"))
        f.append(HTField("cnp", "Contributo integrativo 4 %", .toggle, initial: "1", section: "Totale"))
        f.append(HTField("iva", "IVA 22 %", .toggle, initial: "1", section: "Totale"))
        return f
    }

    static let parcella = HTModule(
        id: "parcella", title: "Parcella (DM 17/6/2016)", category: "Economia",
        summary: "Compenso professionale con i parametri V · G · Q · P, spese forfettarie, contributo integrativo e IVA.",
        synonyms: ["parcella", "compenso", "onorario", "dm 17 giugno 2016", "parametri", "preventivo", "direzione lavori", "progettazione", "tariffa", "corrispettivo", "inarcassa", "dm 143"],
        fields: parcellaFields(),
        solve: { inp in
            var o = HTOutput()
            guard let V = inp.v("V") else { o.missing = ["costo delle opere"]; return o }
            guard V > 0 else { o.error = "il costo delle opere deve essere maggiore di zero"; return o }
            let G = (gradi.first { $0.name == inp.c("cat") } ?? gradi[5]).g
            let P = parametroP(V)
            let scelte = prestazioni.filter { inp.f(qKey($0.code)) }
            guard !scelte.isEmpty else { o.missing = ["almeno una prestazione"]; return o }
            let righe = scelte.map { (p: $0, cp: V * G * $0.q * P) }
            let cp = righe.reduce(0) { $0 + $1.cp }
            let smax = speseMax(V)
            let sp = inp.v("sp") ?? smax
            guard sp >= 0 else { o.error = "le spese non possono essere negative"; return o }
            if sp > smax + 1e-9 { o.warnings.append("spese oltre il massimo dell'art. 5 (" + HTCatalogD.pct(smax) + ")") }
            let spese = cp * sp / 100
            let imp = cp + spese
            let cnp = inp.f("cnp") ? imp * 0.04 : 0
            let iva = inp.f("iva") ? (imp + cnp) * 0.22 : 0
            o.results = [HTRow(label: "Compenso (CP)", value: eur(cp), highlight: true),
                         HTRow(label: "Spese e oneri (" + HTCatalogD.pct(sp) + ")", value: eur(spese)),
                         HTRow(label: "Imponibile", value: eur(imp))]
            if cnp > 0 { o.results.append(HTRow(label: "Contributo integrativo 4 %", value: eur(cnp))) }
            if iva > 0 { o.results.append(HTRow(label: "IVA 22 %", value: eur(iva))) }
            o.results.append(HTRow(label: "Totale", value: eur(imp + cnp + iva), highlight: true))
            o.details = [HTRow(label: "P", value: HTFormat.num(P * 100, 4) + " %"), HTRow(label: "G", value: HTFormat.num(G, 2)),
                         HTRow(label: "Σ Q", value: HTFormat.num(scelte.reduce(0) { $0 + $1.q }, 3))]
            o.table = HTTable(title: "Prestazioni", headers: ["Codice", "Prestazione", "Q", "Importo"],
                              rows: righe.map { [$0.p.code, $0.p.name, HTFormat.num($0.p.q, 3), eur($0.cp)] }, ok: righe.map { _ in true }, chosen: nil)
            o.formulas = ["CP = Σ V · G · Q · P", "P = 0,03 + 10 / V^0,4", "spese ≤ 25 % fino a 1 M€, ≤ 10 % oltre 25 M€, interpolate in mezzo"]
            o.assumptions = ["DM 17/6/2016, tavole Z-1 e Z-2, categoria edilizia; per gli appalti pubblici vale l'allegato I.13 del D.Lgs. 36/2023, che unisce le fasi di fattibilità e definitivo",
                             "per gli incarichi privati il compenso è libero: il decreto è un riferimento, non una tariffa obbligatoria",
                             "contributo integrativo calcolato sull'imponibile, IVA su imponibile e contributo"]
            o.computed = ["cp": cp, "P": P, "tot": imp + cnp + iva]
            return o
        })

    // MARK: Illuminotecnica (metodo del flusso totale)

    static let ambientiLux: [(name: String, lx: Double)] = [
        ("Ufficio: scrittura, lettura, computer", 500), ("Sala riunioni", 500), ("Disegno tecnico", 750), ("Reception", 300),
        ("Corridoi e disimpegni", 100), ("Scale", 150), ("Servizi igienici", 200), ("Magazzino", 100), ("Negozio: area vendita", 300),
        ("Abitazione: soggiorno (indicativo)", 200), ("Abitazione: cucina, piano di lavoro (indicativo)", 500), ("Personalizzato", 0)]
    static let luce = HTModule(
        id: "luce", title: "Illuminotecnica", category: "Energia e impianti",
        summary: "Dai lux richiesti al flusso luminoso e al numero di apparecchi, con potenza e disposizione indicativa.",
        synonyms: ["illuminazione", "lux", "lumen", "illuminotecnica", "apparecchi", "faretti", "lampade", "12464", "flusso luminoso", "luce", "led", "plafoniere"],
        fields: [
            HTField("amb", "Ambiente", .choice(ambientiLux.map { $0.name }), section: "Ambiente"),
            HTField("E", "Illuminamento medio", .number("lx"), help: "Vuoto = valore dell'ambiente scelto", section: "Ambiente"),
            HTField("L", "Lunghezza", .length, section: "Ambiente"),
            HTField("W", "Larghezza", .length, section: "Ambiente"),
            HTField("cu", "Fattore di utilizzazione", .number(""), initial: "0,5", help: "Dipende da apparecchio, locale e riflessioni: 0,4–0,7", section: "Apparecchi", presets: ["0,4", "0,5", "0,6", "0,7"]),
            HTField("mf", "Fattore di manutenzione", .number(""), initial: "0,8", section: "Apparecchi", presets: ["0,7", "0,8", "0,9"]),
            HTField("phi", "Flusso di un apparecchio", .number("lm"), section: "Apparecchi", presets: ["800", "1500", "3000", "4000"]),
            HTField("eff", "Efficienza", .number("lm/W"), section: "Apparecchi", presets: ["80", "100", "120", "140"])],
        solve: { inp in
            var o = HTOutput()
            let amb = ambientiLux.first { $0.name == inp.c("amb") } ?? ambientiLux[0]
            let E = inp.v("E") ?? amb.lx
            guard E > 0 else { o.missing = ["illuminamento in lux"]; return o }
            guard let L = inp.v("L"), let W = inp.v("W") else { o.missing = ["lunghezza e larghezza del locale"]; return o }
            guard L > 0, W > 0 else { o.error = "le misure devono essere maggiori di zero"; return o }
            let cu = inp.v("cu") ?? 0.5, mf = inp.v("mf") ?? 0.8
            guard cu > 0, cu <= 1, mf > 0, mf <= 1 else { o.error = "i fattori vanno da 0 a 1"; return o }
            let A = L * W
            let tot = E * A / (cu * mf)
            o.results = [HTRow(label: "Flusso totale", value: HTFormat.num(tot, 0) + " lm", highlight: true),
                         HTRow(label: "Superficie", value: m2(A))]
            o.computed = ["phi": tot]
            if let phi = inp.v("phi"), phi > 0 {
                let n = max(1, HTTol.ceil(tot / phi))
                var nx = max(1, Int((Double(n) * L / W).squareRoot().rounded()))
                if nx > n { nx = n }
                let ny = Int(ceil(Double(n) / Double(nx)))
                o.results.insert(HTRow(label: "Apparecchi", value: "\(n)", highlight: true), at: 1)
                o.results.append(HTRow(label: "Disposizione", value: "\(nx) × \(ny), passo " + HTFormat.num(L / Double(nx), 2) + " × " + HTFormat.num(W / Double(ny), 2) + " m"))
                o.results.append(HTRow(label: "Illuminamento ottenuto", value: HTFormat.num(Double(n) * phi * cu * mf / A, 0) + " lx"))
                if let eff = inp.v("eff"), eff > 0 {
                    let w = Double(n) * phi / eff
                    o.results.append(HTRow(label: "Potenza", value: HTFormat.num(w, 0) + " W (" + HTFormat.num(w / A, 1) + " W/m²)"))
                }
                o.computed["n"] = Double(n)
            }
            o.formulas = ["Φ totale = E · A / (U · M)", "apparecchi = Φ totale / Φ apparecchio, per eccesso"]
            o.assumptions = ["valori dei luoghi di lavoro dalla UNI EN 12464-1; per le abitazioni non c'è una norma: i valori sono indicativi",
                             "metodo del flusso totale: buono per l'ordine di grandezza, non per l'uniformità; per il progetto serve il calcolo illuminotecnico"]
            return o
        })

    // MARK: Parapetti (NTC 2018 §3.1.4; DM 236/1989 8.1.8)

    static let parCat: [(name: String, hk: Double?)] = [
        ("A – abitazioni e alberghi", 1.0), ("A – scale comuni, balconi, ballatoi", 2.0),
        ("B – uffici", 1.0), ("B – scale comuni, balconi, ballatoi", 2.0), ("Altro (scrivi Hk)", nil)]
    static let parapetti = HTModule(
        id: "parapetti", title: "Parapetti e ringhiere", category: "Architettura",
        summary: "Altezza minima, aperture e spinta orizzontale (NTC 2018) con forza e momento sul montante.",
        synonyms: ["parapetto", "parapetti", "ringhiera", "balaustra", "corrimano", "hk", "spinta orizzontale", "ntc 2018", "montante", "sfera 10 cm", "balcone"],
        fields: [
            HTField("cat", "Categoria d'uso", .choice(parCat.map { $0.name }), section: "Parapetto"),
            HTField("hk", "Hk", .number("kN/m"), section: "Parapetto", when: ("cat", ["Altro (scrivi Hk)"])),
            HTField("h", "Altezza del parapetto", .length, initial: "1,00", section: "Parapetto"),
            HTField("i", "Interasse dei montanti", .length, section: "Parapetto"),
            HTField("ap", "Apertura massima tra gli elementi", .number("cm"), section: "Parapetto")],
        solve: { inp in
            var o = HTOutput()
            let c = parCat.first { $0.name == inp.c("cat") } ?? parCat[0]
            guard let hk = c.hk ?? inp.v("hk"), hk > 0 else { o.missing = ["carico orizzontale Hk"]; return o }
            var rows: [[String]] = [], oks: [Bool] = []
            if let h = inp.v("h") {
                let ok = h >= 1.0 - 1e-9
                rows.append(["Altezza", HTFormat.m(h), "≥ 1,00 m", ok ? "sì" : "no"]); oks.append(ok)
                if let i = inp.v("i"), i > 0 {
                    let F = hk * i, M = F * h
                    o.results = [HTRow(label: "Forza su un montante", value: HTFormat.num(F, 2) + " kN", highlight: true),
                                 HTRow(label: "Momento alla base (caratteristico)", value: HTFormat.num(M, 2) + " kNm"),
                                 HTRow(label: "Momento di progetto (γQ 1,5)", value: HTFormat.num(M * 1.5, 2) + " kNm", highlight: true)]
                    o.computed = ["F": F, "M": M]
                }
            }
            if let a = inp.v("ap") {
                let ok = a < 10
                rows.append(["Apertura", HTFormat.num(a, 1) + " cm", "< 10 cm", ok ? "sì" : "no"]); oks.append(ok)
            }
            guard !rows.isEmpty || !o.results.isEmpty else { o.missing = ["altezza, interasse o apertura"]; return o }
            o.results.insert(HTRow(label: "Hk", value: HTFormat.num(hk, 2) + " kN/m"), at: 0)
            if !rows.isEmpty { o.table = HTTable(title: "Verifiche geometriche", headers: ["Verifica", "Progetto", "Minimo", "Esito"], rows: rows, ok: oks, chosen: nil) }
            o.formulas = ["F = Hk · interasse", "M = F · altezza (carico al bordo superiore)"]
            o.assumptions = ["NTC 2018, tab. 3.1.II: Hk applicato alla quota del bordo superiore (§3.1.4.3)",
                             "DM 236/1989 (8.1.8): parapetto alto almeno 100 cm e inattraversabile da una sfera di 10 cm; regolamenti edilizi e la UNI 10809 possono chiedere di più",
                             "il momento è per il montante a sbalzo: fissaggi, vetri e corrimano vanno verificati a parte da un tecnico strutturista"]
            return o
        })

    // MARK: Livellazione

    static let livellazione = HTModule(
        id: "livellazione", title: "Livellazione e quote", category: "Geometria e materiali",
        summary: "Quote dei punti da letture indietro e avanti (livellazione dal mezzo), errore di chiusura e compensazione.",
        synonyms: ["livellazione", "livello", "quote", "letture", "stadia", "dislivello", "caposaldo", "rilievo", "chiusura", "livello laser", "autolivello"],
        fields: [
            HTField("q0", "Quota del punto di partenza", .length, initial: "0", section: "Partenza"),
            HTField("rows", "Stazioni", .lines("A; 1,425; 0,982\nB; 1,610; 1,204\nC; 0,875; 1,733"),
                    help: "Una riga per stazione: punto battuto in avanti; lettura indietro; lettura avanti (m)", section: "Letture"),
            HTField("qf", "Quota nota dell'ultimo punto (facoltativa)", .length, section: "Chiusura")],
        solve: { inp in
            var o = HTOutput()
            let (rows, errs) = HTLines.parse(inp.t("rows"), numbers: 2)
            if !errs.isEmpty { o.error = errs.joined(separator: "; "); return o }
            guard !rows.isEmpty else { o.missing = ["almeno una stazione"]; return o }
            let q0 = inp.v("q0") ?? 0
            var q = q0
            var quote: [(String, Double, Double)] = []
            for r in rows {
                let d = r.values[0] - r.values[1]
                q += d
                quote.append((r.name, d, q))
            }
            var corr = Array(repeating: 0.0, count: quote.count)
            if let qf = inp.v("qf") {
                let err = q - qf
                for k in 0..<quote.count { corr[k] = -err * Double(k + 1) / Double(quote.count) }
                o.results.append(HTRow(label: "Errore di chiusura", value: HTFormat.num(err * 1000, 1) + " mm", highlight: true))
                o.computed["err"] = err
            }
            o.results.insert(HTRow(label: "Quota dell'ultimo punto", value: HTFormat.num(q, 3) + " m", highlight: true), at: 0)
            o.results.append(HTRow(label: "Dislivello totale", value: HTFormat.num(q - q0, 3) + " m"))
            o.table = HTTable(title: "Quote", headers: ["Punto", "Dislivello", "Quota", "Compensata"],
                              rows: quote.enumerated().map { k, x in [x.0, HTFormat.num(x.1, 3), HTFormat.num(x.2, 3), HTFormat.num(x.2 + corr[k], 3)] },
                              ok: quote.map { _ in true }, chosen: nil)
            o.formulas = ["dislivello = lettura indietro − lettura avanti", "compensazione in parti uguali per stazione"]
            o.assumptions = ["livellazione geometrica dal mezzo; letture in metri", "la tolleranza ammessa dipende dallo strumento e dalla lunghezza del percorso"]
            o.computed["q"] = q
            return o
        })

    // MARK: Ergonomia e arredo (valori di manualistica, indicativi)

    static let ergModi = ["Tavolo da pranzo", "Cucina: triangolo di lavoro", "Misure di riferimento"]
    static let tavoli = ["Rettangolare, con le testate", "Rettangolare, solo sui lati lunghi", "Rotondo"]
    static let ergonomia = HTModule(
        id: "ergonomia", title: "Ergonomia e arredo", category: "Architettura",
        summary: "Tavolo per N persone e spazio intorno, triangolo di lavoro della cucina, misure di riferimento per l'arredo.",
        synonyms: ["ergonomia", "arredo", "tavolo", "persone a tavola", "cucina", "triangolo di lavoro", "neufert", "passaggi", "interni", "interior", "sedie", "letto"],
        fields: [
            HTField("modo", "Tema", .choice(ergModi), section: "Tema"),
            HTField("n", "Persone", .count, initial: "6", section: "Tavolo", when: ("modo", [ergModi[0]])),
            HTField("forma", "Forma", .choice(tavoli), section: "Tavolo", when: ("modo", [ergModi[0]])),
            HTField("w", "Spazio per persona", .number("cm"), initial: "60", section: "Tavolo", presets: ["55", "60", "70"], when: ("modo", [ergModi[0]])),
            HTField("lib", "Spazio libero intorno", .number("cm"), initial: "90", help: "Sedia scostata e passaggio", section: "Tavolo", presets: ["75", "90", "110"], when: ("modo", [ergModi[0]])),
            HTField("a", "Lavello – piano cottura", .length, section: "Cucina", when: ("modo", [ergModi[1]])),
            HTField("b", "Piano cottura – frigorifero", .length, section: "Cucina", when: ("modo", [ergModi[1]])),
            HTField("c", "Frigorifero – lavello", .length, section: "Cucina", when: ("modo", [ergModi[1]]))],
        solve: { inp in
            var o = HTOutput()
            let modo = ergModi.firstIndex(of: inp.c("modo")) ?? 0
            switch modo {
            case 0:
                let n = max(1, inp.i("n") ?? 1)
                let w = (inp.v("w") ?? 60) / 100, lib = (inp.v("lib") ?? 90) / 100
                guard w > 0, lib >= 0 else { o.error = "misure non valide"; return o }
                var L: Double, W: Double
                switch tavoli.firstIndex(of: inp.c("forma")) ?? 0 {
                case 2:
                    let d = max(0.9, Double(n) * w / .pi)
                    L = d; W = d
                    o.results = [HTRow(label: "Diametro del tavolo", value: HTFormat.num(d * 100, 0) + " cm", highlight: true)]
                case 1:
                    L = max(1.2, Double((n + 1) / 2) * w); W = 0.85
                    o.results = [HTRow(label: "Tavolo", value: HTFormat.num(L * 100, 0) + " × " + HTFormat.num(W * 100, 0) + " cm", highlight: true)]
                default:
                    let side = n > 2 ? (n - 2 + 1) / 2 : 1
                    L = max(1.2, Double(side) * w); W = n >= 8 ? 0.95 : 0.85
                    o.results = [HTRow(label: "Tavolo", value: HTFormat.num(L * 100, 0) + " × " + HTFormat.num(W * 100, 0) + " cm", highlight: true)]
                }
                o.results.append(HTRow(label: "Ingombro con lo spazio intorno", value: HTFormat.num(L + 2 * lib, 2) + " × " + HTFormat.num(W + 2 * lib, 2) + " m"))
                o.computed = ["L": L, "W": W]
            case 1:
                guard let a = inp.v("a"), let b = inp.v("b"), let c = inp.v("c") else { o.missing = ["i tre lati del triangolo"]; return o }
                let sides = [("Lavello – piano cottura", a), ("Piano cottura – frigorifero", b), ("Frigorifero – lavello", c)]
                let rows = sides.map { [$0.0, HTFormat.m($0.1), "1,20 – 2,70 m"] }
                let oks = sides.map { $0.1 >= 1.2 - 1e-9 && $0.1 <= 2.7 + 1e-9 }
                let p = a + b + c
                o.results = [HTRow(label: "Perimetro", value: HTFormat.m(p), highlight: true),
                             HTRow(label: "Esito", value: (p >= 4.0 && p <= 7.9 && !oks.contains(false)) ? "triangolo equilibrato" : "fuori dagli intervalli consigliati", highlight: true)]
                o.table = HTTable(title: "Lati", headers: ["Lato", "Misura", "Consigliato"], rows: rows, ok: oks, chosen: nil)
                o.assumptions = ["indicazioni NKBA: ogni lato tra 1,2 e 2,7 m, perimetro tra 4,0 e 7,9 m"]
                o.computed = ["p": p]
            default:
                let ref: [[String]] = [["Piano di lavoro della cucina", "altezza 90 cm (85–95)"], ["Tavolo da pranzo, scrivania", "altezza 72–76 cm"],
                                       ["Seduta di sedia", "altezza 44–47 cm"], ["Passaggio tra due banchi della cucina", "100–120 cm"],
                                       ["Passaggio di servizio", "almeno 60 cm"], ["Passaggio principale", "almeno 90 cm"],
                                       ["Spazio ai lati del letto", "60–70 cm"], ["Davanti all'armadio", "almeno 90 cm"],
                                       ["Davanti a wc e lavabo", "almeno 60 cm (accessibile: vedi Accessibilità)"], ["Divano – tavolino", "40–45 cm"]]
                o.results = [HTRow(label: "Misure", value: "\(ref.count)", highlight: true)]
                o.table = HTTable(title: "Riferimenti", headers: ["Elemento", "Misura"], rows: ref, ok: ref.map { _ in true }, chosen: nil)
            }
            o.assumptions.append("valori di manualistica (Neufert e pratica dell'arredo): indicativi, non requisiti di legge")
            return o
        })

    // MARK: Piastrelle e posa

    static let pose: [(name: String, sf: Double)] = [("Dritta (sfrido 10 %)", 10), ("Diagonale (15 %)", 15), ("Spina di pesce (15 %)", 15), ("Grandi formati (8 %)", 8)]
    static let piastrelle = HTModule(
        id: "piastrelle", title: "Piastrelle e posa", category: "Geometria e materiali",
        summary: "Pezzi, metri quadri e scatole da comprare con lo sfrido della posa, e lo stucco per le fughe.",
        synonyms: ["piastrelle", "pavimento", "rivestimento", "gres", "posa", "fughe", "stucco", "sfrido", "scatole", "mattonelle", "diagonale", "spina di pesce"],
        fields: [
            HTField("A", "Superficie da rivestire", .number("m²"), section: "Superficie"),
            HTField("a", "Piastrella: lato 1", .number("cm"), initial: "60", section: "Piastrella", presets: ["20", "30", "60", "120"]),
            HTField("b", "Piastrella: lato 2", .number("cm"), initial: "60", section: "Piastrella", presets: ["20", "60", "120"]),
            HTField("s", "Spessore", .number("mm"), initial: "10", section: "Piastrella", presets: ["6", "9", "10", "20"]),
            HTField("f", "Fuga", .number("mm"), initial: "3", section: "Piastrella", presets: ["2", "3", "5"]),
            HTField("posa", "Posa", .choice(pose.map { $0.name }), section: "Posa"),
            HTField("box", "m² per scatola", .number("m²"), section: "Posa", presets: ["1,08", "1,44"])],
        solve: { inp in
            var o = HTOutput()
            guard let A = inp.v("A") else { o.missing = ["superficie"]; return o }
            guard let a = inp.v("a"), let b = inp.v("b"), A > 0, a > 0, b > 0 else { o.error = "superficie e lati devono essere maggiori di zero"; return o }
            let f = max(0, inp.v("f") ?? 0), s = max(0, inp.v("s") ?? 0)
            let sf = (pose.first { $0.name == inp.c("posa") } ?? pose[0]).sf
            let cell = (a * 10 + f) * (b * 10 + f) / 1e6
            let pezzi = HTTol.ceil(A / cell * (1 + sf / 100))
            let buy = A * (1 + sf / 100)
            o.results = [HTRow(label: "Pezzi", value: "\(pezzi)", highlight: true),
                         HTRow(label: "Da comprare", value: m2(buy), highlight: true)]
            if let box = inp.v("box"), box > 0 { o.results.append(HTRow(label: "Scatole", value: "\(HTTol.ceil(buy / box))")) }
            if f > 0, s > 0 {
                let kg = (a * 10 + b * 10) / (a * 10 * b * 10) * s * f * 1.6 * A
                o.results.append(HTRow(label: "Stucco per le fughe", value: HTFormat.num(kg, 1) + " kg"))
                o.computed["kg"] = kg
            }
            o.formulas = ["pezzi = superficie / ((lato1 + fuga)(lato2 + fuga)) · (1 + sfrido)", "stucco kg = (A + B) / (A · B) · spessore · fuga · 1,6 · superficie (mm)"]
            o.assumptions = ["sfrido di pratica secondo la posa; tagli particolari, zoccolini e scorte non compresi", "densità dello stucco 1,6 kg/dm³: quella esatta è nella scheda del prodotto"]
            o.computed["pezzi"] = Double(pezzi)
            return o
        })

    // MARK: Fotovoltaico (D.Lgs. 199/2021, allegato III come modificato dal D.Lgs. 5/2026)

    static let fvTipi = ["Edificio nuovo (k 0,05 kW/m²)", "Edificio esistente (k 0,025 kW/m²)"]
    static let fotovoltaico = HTModule(
        id: "fotovoltaico", title: "Fotovoltaico e obbligo rinnovabili", category: "Energia e impianti",
        summary: "Potenza elettrica minima da rinnovabili (P = k · S), moduli, superficie di tetto e produzione annua.",
        synonyms: ["fotovoltaico", "rinnovabili", "fer", "obbligo rinnovabili", "199/2021", "kwp", "pannelli", "moduli", "potenza", "producibilita", "solare", "red iii"],
        fields: [
            HTField("tipo", "Edificio", .choice(fvTipi), section: "Obbligo"),
            HTField("S", "Superficie in pianta dell'edificio al suolo", .number("m²"), section: "Obbligo"),
            HTField("pub", "Edificio pubblico (+10 %)", .toggle, section: "Obbligo"),
            HTField("wp", "Potenza di un modulo", .number("Wp"), initial: "430", section: "Moduli", presets: ["400", "430", "450", "500"]),
            HTField("am", "Superficie di un modulo", .number("m²"), initial: "1,95", section: "Moduli"),
            HTField("y", "Producibilità del sito", .number("kWh/kWp·anno"), help: "Da PVGIS per orientamento e inclinazione reali", section: "Produzione", presets: ["1100", "1200", "1300"])],
        solve: { inp in
            var o = HTOutput()
            guard let S = inp.v("S") else { o.missing = ["superficie in pianta dell'edificio"]; return o }
            guard S > 0 else { o.error = "la superficie deve essere maggiore di zero"; return o }
            let k = inp.c("tipo") == fvTipi[1] ? 0.025 : 0.05
            let P = k * S * (inp.f("pub") ? 1.1 : 1)
            o.results = [HTRow(label: "Potenza minima", value: HTFormat.num(P, 2) + " kW", highlight: true)]
            if let wp = inp.v("wp"), wp > 0 {
                let n = HTTol.ceil(P * 1000 / wp)
                o.results.append(HTRow(label: "Moduli", value: "\(n) (" + HTFormat.num(Double(n) * wp / 1000, 2) + " kWp)", highlight: true))
                if let am = inp.v("am"), am > 0 { o.results.append(HTRow(label: "Superficie dei moduli", value: m2(Double(n) * am))) }
                if let y = inp.v("y"), y > 0 { o.results.append(HTRow(label: "Produzione annua stimata", value: HTFormat.num(Double(n) * wp / 1000 * y, 0) + " kWh")) }
                o.computed["n"] = Double(n)
            }
            o.formulas = ["P = k · S"]
            o.assumptions = ["D.Lgs. 199/2021, allegato III, come modificato dal D.Lgs. 5/2026: si applica ai titoli edilizi richiesti dal 3 agosto 2026",
                             "S = superficie in pianta dell'edificio al livello del terreno (proiezione della sagoma), pertinenze escluse",
                             "a parte c'è l'obbligo di copertura dei consumi termici: 60 % per i nuovi edifici, 40 % per le ristrutturazioni importanti di primo livello, 15 % per quelle di secondo livello e per la ristrutturazione dell'impianto (+5 punti per gli edifici pubblici)"]
            o.computed["P"] = P
            return o
        })

    // MARK: Recupero dell'acqua piovana (metodo semplificato)

    static let coperture: [(name: String, c: Double)] = [("Tetto a falde (tegole, lamiera) 0,8", 0.8), ("Tetto piano non ghiaiato 0,8", 0.8),
                                                         ("Tetto piano ghiaiato 0,6", 0.6), ("Tetto verde estensivo 0,5", 0.5), ("Tetto verde intensivo 0,3", 0.3)]
    static let pioggia = HTModule(
        id: "pioggia", title: "Recupero dell'acqua piovana", category: "Energia e impianti",
        summary: "Acqua raccolta in un anno, fabbisogno per wc e giardino, volume della cisterna.",
        synonyms: ["acqua piovana", "recupero", "cisterna", "serbatoio", "raccolta", "pioggia", "irrigazione", "11445", "riuso", "accumulo"],
        fields: [
            HTField("A", "Superficie di copertura (in pianta)", .number("m²"), section: "Raccolta"),
            HTField("cop", "Copertura", .choice(coperture.map { $0.name }), section: "Raccolta"),
            HTField("h", "Pioggia annua", .number("mm"), help: "Dato della stazione meteo più vicina", section: "Raccolta", presets: ["800", "1000", "1200"]),
            HTField("n", "Persone", .count, section: "Fabbisogno"),
            HTField("lpg", "Litri al giorno per persona", .number("L"), initial: "24", help: "Scarichi del wc; con la lavatrice circa 35", section: "Fabbisogno", presets: ["24", "35"]),
            HTField("g", "Giardino da irrigare", .number("m²"), section: "Fabbisogno"),
            HTField("lg", "Irrigazione", .number("L/m²·anno"), initial: "60", section: "Fabbisogno")],
        solve: { inp in
            var o = HTOutput()
            guard let A = inp.v("A"), let h = inp.v("h") else { o.missing = ["superficie e pioggia annua"]; return o }
            guard A > 0, h > 0 else { o.error = "superficie e pioggia devono essere maggiori di zero"; return o }
            let c = (coperture.first { $0.name == inp.c("cop") } ?? coperture[0]).c
            let resa = A * h / 1000 * c * 0.9
            let n = Double(max(0, inp.i("n") ?? 0))
            let fab = n * (inp.v("lpg") ?? 24) * 365 / 1000 + (inp.v("g") ?? 0) * (inp.v("lg") ?? 60) / 1000
            o.results = [HTRow(label: "Acqua raccolta in un anno", value: HTFormat.num(resa, 1) + " m³")]
            if fab > 0 {
                let v = 0.06 * min(resa, fab)
                o.results.insert(HTRow(label: "Volume della cisterna", value: HTFormat.num(v, 2) + " m³ (" + HTFormat.num(v * 1000, 0) + " L)", highlight: true), at: 0)
                o.results.append(HTRow(label: "Fabbisogno annuo", value: HTFormat.num(fab, 1) + " m³"))
                o.results.append(HTRow(label: "Copertura del fabbisogno", value: HTFormat.num(min(100, resa / fab * 100), 0) + " %"))
                o.computed["v"] = v
            } else { o.missing = ["persone o giardino per il fabbisogno"] }
            o.formulas = ["resa = superficie · pioggia · coefficiente · 0,9 (filtro)", "cisterna = 6 % del minore tra resa e fabbisogno (circa tre settimane)"]
            o.assumptions = ["metodo semplificato (DIN 1989-1); per il progetto dell'impianto vale la UNI/TS 11445", "si sceglie il serbatoio commerciale subito più grande"]
            o.computed["resa"] = resa
            return o
        })

    // MARK: Ricambi d'aria (UNI EN 16798-1, appendice B)

    static let catAria = ["I (alta)", "II (normale)", "III (moderata)"]
    static let inquinamento = ["Edificio a inquinamento molto basso", "Edificio a basso inquinamento", "Edificio non a basso inquinamento"]
    static let qPers: [Double] = [10, 7, 4]
    static let qSup: [[Double]] = [[0.5, 0.35, 0.2], [1.0, 0.7, 0.4], [2.0, 1.4, 0.8]]
    static let ricambi = HTModule(
        id: "ricambi", title: "Ricambi d'aria", category: "Energia e impianti",
        summary: "Portata di aria esterna per persone e superficie (UNI EN 16798-1) e ricambi orari del locale.",
        synonyms: ["ricambi d'aria", "ventilazione", "vmc", "portata", "aria esterna", "16798", "10339", "ricambi orari", "qualita dell'aria", "aerazione"],
        fields: [
            HTField("L", "Lunghezza", .length, section: "Locale"),
            HTField("W", "Larghezza", .length, section: "Locale"),
            HTField("H", "Altezza", .length, initial: "2,70", section: "Locale"),
            HTField("n", "Persone", .count, section: "Uso"),
            HTField("cat", "Categoria", .choice(catAria), initial: catAria[1], section: "Uso"),
            HTField("inq", "Materiali e arredi", .choice(inquinamento), initial: inquinamento[1], section: "Uso")],
        solve: { inp in
            var o = HTOutput()
            guard let L = inp.v("L"), let W = inp.v("W"), let H = inp.v("H") else { o.missing = ["misure del locale"]; return o }
            guard L > 0, W > 0, H > 0 else { o.error = "le misure devono essere maggiori di zero"; return o }
            let ci = catAria.firstIndex(of: inp.c("cat")) ?? 1, ii = inquinamento.firstIndex(of: inp.c("inq")) ?? 1
            let n = Double(max(0, inp.i("n") ?? 0))
            let A = L * W, V = A * H
            let q = n * qPers[ci] + A * qSup[ii][ci]
            o.results = [HTRow(label: "Portata d'aria esterna", value: HTFormat.num(q, 1) + " L/s (" + HTFormat.num(q * 3.6, 0) + " m³/h)", highlight: true),
                         HTRow(label: "Ricambi orari", value: HTFormat.num(q * 3.6 / V, 2) + " vol/h", highlight: true),
                         HTRow(label: "Volume del locale", value: HTFormat.m3(V))]
            o.formulas = ["q = persone · qp + superficie · qB", "ricambi = q (m³/h) / volume"]
            o.assumptions = ["valori predefiniti dell'appendice B della UNI EN 16798-1: qp " + HTFormat.num(qPers[ci], 0) + " L/s a persona, qB " + HTFormat.num(qSup[ii][ci], 2) + " L/s·m²",
                             "nelle abitazioni si usa spesso un ricambio minimo di 0,5 vol/h; regolamenti e progetto della VMC possono chiedere altro"]
            o.computed = ["q": q, "ach": q * 3.6 / V]
            return o
        })
}
