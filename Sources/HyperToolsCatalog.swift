import Foundation

// HYPER+ TOOLS · catalogo dei moduli (campi, risolutori, schemi, testo dei risultati, comandi /).
// Solo Foundation: si compila anche nei test senza interfaccia (tools/hypertools-test.sh).

// MARK: - Campi

enum HTFieldKind: Equatable {
    case length            // m / cm / mm (anche suffisso scritto nel campo)
    case slope             // % / °
    case count             // intero ≥ 0
    case number(String)    // numero con unità fissa mostrata accanto
    case choice([String])
    case toggle
    case lines(String)     // più righe (tabelle: "nome; valore; valore"); la stringa è l'esempio
    case files             // elenco di file (uno per riga), anche trascinati
    case date              // gg/mm/aaaa
}

struct HTField {
    let key: String
    let label: String
    let kind: HTFieldKind
    var unit: String = "m"
    var initial: String? = nil
    var help: String = ""
    var section: String = ""
    var presets: [String] = []
    /// Il campo si vede solo quando la scelta `key` vale uno dei valori indicati.
    var visibleWhen: (key: String, values: [String])? = nil

    init(_ key: String, _ label: String, _ kind: HTFieldKind, unit: String = "m", initial: String? = nil,
         help: String = "", section: String = "", presets: [String] = [], when: (String, [String])? = nil) {
        self.key = key; self.label = label; self.kind = kind; self.unit = unit; self.initial = initial
        self.help = help; self.section = section; self.presets = presets
        if let w = when { visibleWhen = (key: w.0, values: w.1) }
    }

    var isChoice: Bool { if case .choice = kind { return true }; return false }
    var isToggle: Bool { return kind == .toggle }
    var choices: [String] { if case .choice(let c) = kind { return c }; return [] }

    static func lengthFactor(_ unit: String) -> Double {
        switch unit { case "cm": return 0.01; case "mm": return 0.001; case "in": return 0.0254; default: return 1 }
    }
}

/// Valori letti dai campi (già in unità SI) che il risolutore deve considerare dati.
struct HTInputs {
    var values: [String: Double] = [:]
    var choices: [String: String] = [:]
    var flags: [String: Bool] = [:]
    var texts: [String: String] = [:]      // campi a più righe ed elenchi di file
    func v(_ k: String) -> Double? { return values[k] }
    func t(_ k: String) -> String { return texts[k] ?? "" }
    func i(_ k: String) -> Int? { return values[k].map { Int($0.rounded()) } }
    func c(_ k: String) -> String { return choices[k] ?? "" }
    func f(_ k: String) -> Bool { return flags[k] ?? false }
}

extension HTInputs {
    /// Testi dei campi → ingressi del modulo, come li legge la finestra (e l'app del telefono, che fa lo stesso in JavaScript):
    /// solo i campi visibili; nei campi collegati contano i bloccati e gli ultimi modificati, fino ai gradi di libertà.
    /// Gli errori di lettura tornano nell'ordine dei campi.
    static func build(_ module: HTModule, texts: [String: String], units: [String: String], locks: Set<String>, order: [String]) -> (HTInputs, [(String, String)]) {
        var inp = HTInputs()
        var errors: [(String, String)] = []
        func take(_ k: String, _ r: HTParsed) {
            switch r {
            case .value(let v): inp.values[k] = v
            case .invalid(let m): errors.append((k, m))
            case .empty: break
            }
        }
        for f in module.fields {
            if let w = f.visibleWhen, !w.values.contains(texts[w.key] ?? "") { continue }
            let raw = texts[f.key] ?? ""
            switch f.kind {
            case .choice: inp.choices[f.key] = raw
            case .toggle: inp.flags[f.key] = raw == "1"
            case .length: take(f.key, HTNum.length(raw, factor: HTField.lengthFactor(units[f.key] ?? f.unit)))
            case .slope: take(f.key, HTNum.slope(raw, percentDefault: (units[f.key] ?? f.unit) == "%"))
            case .count:
                switch HTNum.parse(raw) {
                case .value(let v):
                    if v < 0 || v != v.rounded() { errors.append((f.key, "serve un numero intero")) } else { inp.values[f.key] = v }
                case .invalid(let m): errors.append((f.key, m))
                case .empty: break
                }
            case .number: take(f.key, HTNum.parse(raw))
            case .lines, .files: inp.texts[f.key] = raw
            case .date: take(f.key, HTDates.parse(raw))
            }
        }
        if !module.linked.isEmpty {
            let filled = module.linked.filter { inp.values[$0] != nil }
            if filled.count > module.dof {
                let lockedKeys = filled.filter { locks.contains($0) }
                // dal più recente; i campi mai modificati in questa sessione contano come i più vecchi
                let recent = order.reversed().filter { filled.contains($0) && !locks.contains($0) }
                    + filled.filter { !order.contains($0) && !locks.contains($0) }
                let active = lockedKeys.count >= module.dof ? lockedKeys : lockedKeys + Array(recent.prefix(module.dof - lockedKeys.count))
                for k in filled where !active.contains(k) { inp.values.removeValue(forKey: k) }
            }
        }
        return (inp, errors)
    }

    /// Calcolo completo: ingressi, modulo, errori di lettura in cima agli avvisi (nell'ordine dei campi).
    static func run(_ module: HTModule, texts: [String: String], units: [String: String], locks: Set<String>, order: [String]) -> HTOutput {
        let (inp, errors) = build(module, texts: texts, units: units, locks: locks, order: order)
        var output = module.solve(inp)
        for (k, m) in errors.reversed() { output.warnings.insert((module.field(k)?.label ?? k) + ": " + m, at: 0) }
        return output
    }
}

struct HTRow { var label: String; var value: String; var highlight: Bool = false }
struct HTTable {
    var title: String; var headers: [String]; var rows: [[String]]; var ok: [Bool]; var chosen: Int?
    var applyKey: String? = nil            // clic su una riga: il valore va in questo campo (confronto alternative)
    var applyValues: [String] = []
}

/// Operazione su file (PDF, immagini): la esegue l'app, mai da sola; scrive solo dove sceglie l'utente.
struct HTAction {
    let title: String
    let perform: (HTInputs, @escaping (String) -> Void) -> Void
}

struct HTOutput {
    var results: [HTRow] = []
    var details: [HTRow] = []
    var table: HTTable? = nil
    var formulas: [String] = []
    var assumptions: [String] = []
    var warnings: [String] = []
    var missing: [String] = []
    var error: String? = nil
    var computed: [String: Double] = [:]
    var drawings: [HTDrawing] = []
    var hasResult: Bool { return !results.isEmpty }
}

struct HTModule {
    let id: String
    let title: String
    let category: String
    let summary: String
    let synonyms: [String]
    let fields: [HTField]
    var linked: [String] = []
    var dof: Int = 0
    /// Scelta cambiata → testi da scrivere in altri campi (formati, preset).
    var autofill: ((String, String, [String: String]) -> [String: String])? = nil
    var action: HTAction? = nil
    var dxf: Bool = false
    let solve: (HTInputs) -> HTOutput

    func field(_ k: String) -> HTField? { return fields.first { $0.key == k } }
}

// MARK: - Catalogo

enum HTCatalog {
    static let categories = ["Architettura", "Urbanistica ed edilizia", "Energia e impianti", "Geometria e materiali", "Economia", "Grafica e stampa", "PDF, immagini e utilità"]

    static let core: [HTModule] = [scale, pendenze, rampe, tetti, sottotetti].map { m -> HTModule in var x = m; x.dxf = true; return x } + [pixel]
    /// Moduli che usano AppKit (PDF, immagini): li registra l'app all'avvio.
    static var appModules: [HTModule] = []
    static var all: [HTModule] { return core + HTCatalogB.modules + HTCatalogC.modules + HTCatalogD.modules + HTCatalogE.modules + appModules }

    static func module(_ id: String) -> HTModule? { return all.first { $0.id == id } }

    /// Ricerca con sinonimi italiani, senza accenti e senza maiuscole.
    static func search(_ q: String) -> [HTModule] {
        let n = norm(q)
        guard !n.isEmpty else { return all }
        let words = n.split(separator: " ").map(String.init)
        return all.filter { m in
            let hay = norm(([m.title, m.summary, m.category] + m.synonyms).joined(separator: " "))
            return words.allSatisfy { hay.contains($0) }
        }
    }

    static func norm(_ s: String) -> String {
        return s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "it_IT"))
            .trimmingCharacters(in: .whitespaces)
    }

    // MARK: Pendenze

    static let pendenze = HTModule(
        id: "pendenze", title: "Pendenze", category: "Architettura",
        summary: "Due dati qualsiasi tra dislivello, orizzontale, inclinata e pendenza: il resto si ricava.",
        synonyms: ["pendenza", "inclinazione", "angolo", "percentuale", "gradi", "dislivello", "ipotenusa", "falda"],
        fields: [
            HTField("H", "Dislivello", .length, help: "Negativo per una discesa"),
            HTField("L", "Lunghezza orizzontale", .length),
            HTField("S", "Lunghezza inclinata", .length),
            HTField("t", "Pendenza", .slope, unit: "%", help: "Scrivi 8% o 30°")],
        linked: ["H", "L", "S", "t"], dof: 2,
        solve: { inp in
            var o = HTOutput()
            let r = HTSlopes.solve(H: inp.v("H"), L: inp.v("L"), S: inp.v("S"), theta: inp.v("t"))
            switch r {
            case .failure(let e):
                if inp.values.count < 2 { o.missing = ["due dati tra dislivello, lunghezza orizzontale, lunghezza inclinata e pendenza"] } else { o.error = e.message }
            case .success(let s):
                let given = Set(inp.values.keys)
                o.results = [
                    HTRow(label: "Pendenza", value: HTFormat.pct(s.theta), highlight: !given.contains("t")),
                    HTRow(label: "Angolo", value: HTFormat.deg(s.theta), highlight: !given.contains("t")),
                    HTRow(label: "Dislivello", value: HTFormat.m(s.H), highlight: !given.contains("H")),
                    HTRow(label: "Lunghezza orizzontale", value: HTFormat.m(s.L), highlight: !given.contains("L")),
                    HTRow(label: "Lunghezza inclinata", value: HTFormat.m(s.S), highlight: !given.contains("S"))]
                if s.vertical { o.details.append(HTRow(label: "Nota", value: "parete verticale: pendenza percentuale non finita")) }
                if let p = s.percent, abs(p) > 100 { o.details.append(HTRow(label: "Nota", value: "pendenza oltre il 100% (angolo oltre 45°)")) }
                o.computed = ["H": s.H, "L": s.L, "S": s.S, "t": s.theta].filter { !given.contains($0.key) }
                o.formulas = ["p% = 100 · H / L", "θ = atan(H / L)", "S = √(H² + L²)", "H = L · p% / 100 · L = 100 · H / p%"]
                o.drawings = [triangle(s, given: given)]
            }
            return o
        })

    static func triangle(_ s: HTSlope, given: Set<String>) -> HTDrawing {
        var d = HTDrawing()
        d.caption = "Schema in proporzione"
        let a = HTPt(0, 0), b = HTPt(s.L, 0), c = HTPt(s.L, s.H)
        d.line(a, b, .thin)
        d.line(b, c, .thin)
        d.line(a, c, .strong)
        d.dim(s.H >= 0 ? b : c, s.H >= 0 ? c : b, -22, HTFormat.num(abs(s.H)), hi: !given.contains("H"))
        d.dim(a, b, s.H >= 0 ? -22 : 22, HTFormat.num(s.L), hi: !given.contains("L"))
        d.dim(a, c, s.H >= 0 ? 18 : -18, HTFormat.num(s.S), hi: !given.contains("S"))
        d.arcs.append(HTArc(center: a, radiusPt: 34, from: 0, to: s.theta * 180 / .pi,
                            text: HTFormat.pct(s.theta) + "  " + HTFormat.deg(s.theta), highlight: !given.contains("t")))
        return d
    }

    // MARK: Scale

    static let stairConf = ["Rettilinea", "A L", "A U"]

    static let scale = HTModule(
        id: "scale", title: "Scale", category: "Architettura",
        summary: "Alzate, pedate e sviluppo da dislivello e vincoli; tutte le combinazioni ammissibili.",
        synonyms: ["scala", "gradini", "alzata", "pedata", "blondel", "rampa scala", "pianerottolo", "sviluppo"],
        fields: [
            HTField("H", "Dislivello da piano a piano", .length, unit: "cm", section: "Dati"),
            HTField("n", "Numero di alzate", .count, help: "Se lo scrivi, comanda lui", section: "Dati"),
            HTField("L", "Sviluppo orizzontale", .length, unit: "cm", help: "Con il dislivello: tutte le combinazioni", section: "Dati"),
            HTField("p", "Pedata fissa", .length, unit: "cm", help: "Vuota: dalla regola 2a + p", section: "Dati"),
            HTField("aMax", "Alzata massima", .length, unit: "cm", initial: "17", section: "Limiti di progetto (modificabili, non normativi)"),
            HTField("aMin", "Alzata minima", .length, unit: "cm", section: "Limiti di progetto (modificabili, non normativi)"),
            HTField("pMin", "Pedata minima", .length, unit: "cm", section: "Limiti di progetto (modificabili, non normativi)"),
            HTField("pMax", "Pedata massima", .length, unit: "cm", section: "Limiti di progetto (modificabili, non normativi)"),
            HTField("B", "2a + p di riferimento", .length, unit: "cm", initial: "63", section: "Limiti di progetto (modificabili, non normativi)"),
            HTField("bMin", "2a + p minimo", .length, unit: "cm", section: "Limiti di progetto (modificabili, non normativi)"),
            HTField("bMax", "2a + p massimo", .length, unit: "cm", section: "Limiti di progetto (modificabili, non normativi)"),
            HTField("k", "Numero di rampe", .count, initial: "1", section: "Forma"),
            HTField("r", "Pianerottolo intermedio", .length, unit: "cm", initial: "100", section: "Forma"),
            HTField("conf", "Configurazione", .choice(stairConf), section: "Forma"),
            HTField("w", "Larghezza della rampa", .length, unit: "cm", initial: "100", section: "Forma"),
            HTField("vano", "Vano tra le rampe (a U)", .length, unit: "cm", initial: "10", section: "Forma", when: ("conf", ["A U"]))],
        solve: { inp in
            var o = HTOutput()
            guard let H = inp.v("H") else { o.missing = ["dislivello da piano a piano"]; return o }
            var lim = HTStairLimits()
            lim.aMax = inp.v("aMax"); lim.aMin = inp.v("aMin"); lim.pMin = inp.v("pMin"); lim.pMax = inp.v("pMax")
            lim.bMin = inp.v("bMin"); lim.bMax = inp.v("bMax")
            if let b = inp.v("B") { lim.bTarget = b }
            let k = max(1, inp.i("k") ?? 1)
            let r = k > 1 ? (inp.v("r") ?? 0) : 0
            if k > 1 && inp.v("r") == nil { o.warnings.append("pianerottolo non indicato: considerato nullo") }
            let res = HTStairs.solve(H: H, n: inp.i("n"), p: inp.v("p"), L: inp.v("L"), flights: k, landing: r, lim: lim)
            switch res {
            case .failure(let e):
                if inp.v("n") == nil && inp.v("L") == nil && inp.v("aMax") == nil { o.missing = ["numero di alzate, alzata massima o sviluppo orizzontale"] } else { o.error = e.message }
            case .success(let s):
                o.warnings += s.warnings
                let opts = s.options
                o.table = HTTable(title: "Combinazioni (" + s.mode + ")", headers: ["Alzate", "Alzata", "Pedate", "Pedata", "2a+p", "Sviluppo", "Esito"],
                                  rows: opts.map { x in [String(x.n), HTFormat.cm(x.a), String(x.treads), HTFormat.cm(x.p), HTFormat.cm(x.blondel),
                                                         HTFormat.m(x.L), x.ok ? "ammessa" : x.issues.joined(separator: ", ")] },
                                  ok: opts.map { $0.ok }, chosen: s.chosen.flatMap { c in opts.firstIndex { $0.n == c.n } })
                o.table?.applyKey = "n"          // clic su una riga: si prova quel numero di alzate
                o.table?.applyValues = opts.map { String($0.n) }
                guard let c = s.chosen else {
                    o.error = "nessuna soluzione rispetta i limiti indicati: vedi le combinazioni"
                    return o
                }
                let fl = HTStairs.distribute(c.n, flights: k)
                o.results = [
                    HTRow(label: "Alzate", value: String(c.n), highlight: inp.v("n") == nil),
                    HTRow(label: "Alzata", value: HTFormat.cm(c.a), highlight: true),
                    HTRow(label: "Pedate", value: String(c.treads), highlight: true),
                    HTRow(label: "Pedata", value: HTFormat.cm(c.p), highlight: inp.v("p") == nil),
                    HTRow(label: "2a + p", value: HTFormat.cm(c.blondel)),
                    HTRow(label: "Sviluppo orizzontale", value: HTFormat.m(c.L), highlight: inp.v("L") == nil),
                    HTRow(label: "Inclinazione linea dei nasi", value: HTFormat.deg(c.pitch))]
                if !c.ok { o.warnings.append("la soluzione indicata non rispetta: " + c.issues.joined(separator: ", ")) }
                var z = 0.0
                for (i, ni) in fl.enumerated() {
                    z += Double(ni) * c.a
                    o.details.append(HTRow(label: "Rampa \(i + 1)", value: "\(ni) alzate, \(ni - 1) pedate · arrivo a +" + HTFormat.cm(z)))
                }
                o.details.append(HTRow(label: "Altezza libera", value: "non calcolata: serve la geometria dell'intradosso"))
                o.computed = ["n": Double(c.n), "L": c.L, "p": c.p].filter { inp.values[$0.key] == nil }
                o.formulas = ["n min = ⌈H / a max⌉ · a = H / n", "p = (2a + p) − 2a", "pedate = alzate − rampe (il pianerottolo o il piano fa da ultima pedata)",
                              "L = pedate · p + pianerottoli", "inclinazione = atan(a / p)"]
                o.assumptions = ["ogni rampa arriva a un pianerottolo o al piano superiore", "alzate distribuite tra le rampe in parti intere (le prime prendono quella in più)",
                                 "tolleranza sulle soglie: relativa 10⁻⁹ (3 m con alzata max 15 cm dà 20 alzate, non 21)"]
                let w = inp.v("w") ?? 1.0
                o.drawings = [stairSection(c, flights: fl, landing: r)]
                if k > 1 || inp.c("conf") != "Rettilinea" && !inp.c("conf").isEmpty {
                    o.drawings.append(stairPlan(c, flights: fl, landing: r, width: w, conf: inp.c("conf"), gap: inp.v("vano") ?? 0.1))
                }
            }
            return o
        })

    static func stairSection(_ c: HTStairOption, flights: [Int], landing r: Double) -> HTDrawing {
        var d = HTDrawing()
        d.caption = "Sezione sviluppata"
        var pts = [HTPt(0, 0)]
        var x = 0.0, z = 0.0
        for (i, ni) in flights.enumerated() {
            for j in 0..<ni {
                z += c.a
                pts.append(HTPt(x, z))
                if j < ni - 1 { x += c.p; pts.append(HTPt(x, z)) }
            }
            if i < flights.count - 1 { x += r; pts.append(HTPt(x, z)) }
        }
        pts.append(HTPt(x + max(c.p, 0.3), z))
        d.poly(pts, closed: false, .strong)
        d.line(HTPt(-0.3, 0), HTPt(0, 0), .thin)
        d.line(HTPt(0, 0), HTPt(x, z), .dashed)
        d.dim(HTPt(0, 0), HTPt(x, 0), -24, HTFormat.num(x), hi: true)
        d.dim(HTPt(x + max(c.p, 0.3), 0), HTPt(x + max(c.p, 0.3), z), -20, HTFormat.num(z))
        if c.n >= 2 && pts.count > 3 {
            d.dim(pts[1], pts[2], 14, HTFormat.num(c.p * 100, 1), hi: true)
            d.dim(pts[0], pts[1], 14, HTFormat.num(c.a * 100, 1), hi: true)
        }
        d.label(HTPt(x / 2, z * 0.55), "\(c.n) alzate · \(c.treads) pedate", hi: false, small: true)
        return d
    }

    static func stairPlan(_ c: HTStairOption, flights: [Int], landing r: Double, width w: Double, conf: String, gap: Double) -> HTDrawing {
        var d = HTDrawing()
        d.caption = "Pianta schematica (" + (conf.isEmpty ? "Rettilinea" : conf).lowercased() + ")"
        func flight(_ x0: Double, _ y0: Double, _ dirX: Double, _ dirY: Double, _ steps: Int) {
            let len = Double(steps) * c.p
            let ex = x0 + dirX * len, ey = y0 + dirY * len
            let nx = -dirY * w, ny = dirX * w
            d.poly([HTPt(x0, y0), HTPt(ex, ey), HTPt(ex + nx, ey + ny), HTPt(x0 + nx, y0 + ny)], closed: true, .strong)
            if steps > 1 {
                for s in 1..<steps {
                    let px = x0 + dirX * Double(s) * c.p, py = y0 + dirY * Double(s) * c.p
                    d.line(HTPt(px, py), HTPt(px + nx, py + ny), .thin)
                }
            }
            d.line(HTPt(x0 + nx / 2, y0 + ny / 2), HTPt(ex + nx / 2, ey + ny / 2), .accent)
        }
        var x = 0.0, y = 0.0
        switch conf {
        case "A U":
            var dir = 1.0
            for (i, ni) in flights.enumerated() {
                let steps = ni - 1
                let yy = Double(i) * (w + gap)
                let x0 = dir > 0 ? 0 : Double(steps) * c.p
                flight(x0, yy + (dir > 0 ? 0 : w), dir, 0, steps)
                if i < flights.count - 1 {
                    let lx = dir > 0 ? Double(steps) * c.p : -r
                    d.poly([HTPt(lx, yy), HTPt(lx + r, yy), HTPt(lx + r, yy + 2 * w + gap), HTPt(lx, yy + 2 * w + gap)], closed: true, .thin, fill: true)
                }
                dir = -dir
            }
            let total = Double((flights.first ?? 2) - 1) * c.p
            d.dim(HTPt(0, 0), HTPt(total + r, 0), -22, HTFormat.num(total + r))
            d.dim(HTPt(total + r, 0), HTPt(total + r, Double(flights.count) * w + Double(flights.count - 1) * gap), -18,
                  HTFormat.num(Double(flights.count) * w + Double(flights.count - 1) * gap))
        case "A L":
            for (i, ni) in flights.enumerated() {
                let steps = ni - 1
                if i % 2 == 0 {
                    flight(x, y, 1, 0, steps); x += Double(steps) * c.p
                    if i < flights.count - 1 { d.poly([HTPt(x, y), HTPt(x + w, y), HTPt(x + w, y + w), HTPt(x, y + w)], closed: true, .thin, fill: true); y += w; x += w }
                } else {
                    flight(x, y, 0, 1, steps)
                    y += Double(steps) * c.p
                }
            }
            d.dim(HTPt(0, 0), HTPt(x, 0), -22, HTFormat.num(x))
            d.dim(HTPt(x, 0), HTPt(x, max(y, w)), -18, HTFormat.num(max(y, w)))
        default:
            for (i, ni) in flights.enumerated() {
                let steps = ni - 1
                flight(x, 0, 1, 0, steps)
                x += Double(steps) * c.p
                if i < flights.count - 1 { d.poly([HTPt(x, 0), HTPt(x + r, 0), HTPt(x + r, w), HTPt(x, w)], closed: true, .thin, fill: true); x += r }
            }
            d.dim(HTPt(0, 0), HTPt(x, 0), -22, HTFormat.num(x), hi: true)
            d.dim(HTPt(x, 0), HTPt(x, w), -18, HTFormat.num(w))
        }
        return d
    }

    // MARK: Rampe

    static let rampBases = ["In proiezione orizzontale", "Sulla superficie inclinata"]
    static let rampTerminals = ["Nessuno", "Uno", "Due"]

    static let rampe = HTModule(
        id: "rampe", title: "Rampe", category: "Architettura",
        summary: "Lunghezza, tratte e ripiani di una rampa; ingombro rettilineo, a L o a U.",
        synonyms: ["rampa", "accessibilita", "disabili", "ripiano", "carrabile", "autorimessa", "pendenza rampa", "tratta"],
        fields: [
            HTField("H", "Dislivello", .length, section: "Geometria"),
            HTField("t", "Pendenza", .slope, unit: "%", section: "Geometria"),
            HTField("L", "Lunghezza orizzontale", .length, section: "Geometria"),
            HTField("S", "Lunghezza inclinata", .length, section: "Geometria"),
            HTField("lmax", "Lunghezza massima di una tratta", .length, help: "Vuota: una sola tratta", section: "Tratte e ripiani"),
            HTField("base", "La lunghezza massima è misurata", .choice(rampBases), section: "Tratte e ripiani"),
            HTField("r", "Ripiano intermedio", .length, initial: "1,50", section: "Tratte e ripiani"),
            HTField("term", "Ripiani terminali", .choice(rampTerminals), section: "Tratte e ripiani"),
            HTField("rt", "Lunghezza ripiano terminale", .length, initial: "1,50", section: "Tratte e ripiani", when: ("term", ["Uno", "Due"])),
            HTField("w", "Larghezza", .length, initial: "1,50", section: "Forma"),
            HTField("conf", "Configurazione", .choice(["Rettilinea", "A L", "A U"]), section: "Forma")],
        linked: ["H", "t", "L", "S"], dof: 2,
        solve: { inp in
            var o = HTOutput()
            let given = Set(inp.values.keys)
            let sr = HTSlopes.solve(H: inp.v("H"), L: inp.v("L"), S: inp.v("S"), theta: inp.v("t"))
            guard case .success(let s) = sr else {
                if case .failure(let e) = sr {
                    if [inp.v("H"), inp.v("L"), inp.v("S"), inp.v("t")].compactMap({ $0 }).count < 2 { o.missing = ["due dati tra dislivello, pendenza, lunghezza orizzontale e inclinata"] }
                    else { o.error = e.message }
                }
                return o
            }
            let conf: HTRamps.Config = inp.c("conf") == "A L" ? .ell : (inp.c("conf") == "A U" ? .u : .straight)
            let term = ["Nessuno": 0, "Uno": 1, "Due": 2][inp.c("term")] ?? 0
            let sloped = inp.c("base") == rampBases[1]
            let rr = HTRamps.solve(slope: s, lMax: inp.v("lmax"), basisSloped: sloped, landing: inp.v("r") ?? 0, terminals: term,
                                   terminal: inp.v("rt") ?? 0, width: inp.v("w") ?? 0, config: conf)
            switch rr {
            case .failure(let e): o.error = e.message
            case .success(let r):
                o.results = [
                    HTRow(label: "Pendenza", value: HTFormat.pct(s.theta) + "  (" + HTFormat.deg(s.theta) + ")", highlight: !given.contains("t")),
                    HTRow(label: "Lunghezza orizzontale", value: HTFormat.m(s.L), highlight: !given.contains("L")),
                    HTRow(label: "Lunghezza inclinata", value: HTFormat.m(s.S), highlight: !given.contains("S")),
                    HTRow(label: "Dislivello", value: HTFormat.m(s.H), highlight: !given.contains("H")),
                    HTRow(label: "Tratte", value: "\(r.runs) da " + HTFormat.m(r.runLength) + " in pianta", highlight: true),
                    HTRow(label: "Ripiani intermedi", value: String(r.intermediates), highlight: true),
                    HTRow(label: "Sviluppo in pianta", value: HTFormat.m(r.develop), highlight: true),
                    HTRow(label: "Ingombro", value: HTFormat.m(r.footprintX) + " × " + HTFormat.m(r.footprintY))]
                if inp.v("lmax") != nil {
                    o.details.append(HTRow(label: "Lunghezza massima", value: sloped ? "misurata sulla superficie inclinata (S)" : "misurata in proiezione orizzontale (L)"))
                }
                if conf == .ell && r.runs < 2 { o.warnings.append("con una sola tratta la rampa a L non ha la svolta: disegnata rettilinea") }
                if conf == .u && r.runs < 2 { o.warnings.append("con una sola tratta la rampa a U non ha la svolta") }
                o.computed = ["H": s.H, "L": s.L, "S": s.S, "t": s.theta].filter { !given.contains($0.key) }
                o.formulas = ["L = 100 · H / p%", "S = √(H² + L²)", "tratte = max(1, ⌈L / L max⌉) (o ⌈S / L max⌉)", "ripiani intermedi = tratte − 1",
                              "sviluppo = L + ripiani intermedi · r + ripiani terminali"]
                o.assumptions = ["i ripiani sono orizzontali e non contribuiscono al dislivello", "tratte di uguale lunghezza",
                                 "nessun limite normativo applicato: i valori di tratta e ripiano sono quelli scritti nei campi"]
                o.drawings = [rampPlan(r, conf: (r.runs < 2 && conf == .ell) ? .straight : conf, landing: inp.v("r") ?? 0, terminals: term, rt: inp.v("rt") ?? 0, width: max(0.3, inp.v("w") ?? 1.5))]
            }
            return o
        })

    static func rampPlan(_ r: HTRamp, conf: HTRamps.Config, landing: Double, terminals: Int, rt: Double, width w: Double) -> HTDrawing {
        var d = HTDrawing()
        d.caption = "Pianta (" + conf.rawValue + ")"
        func rect(_ x: Double, _ y: Double, _ dx: Double, _ dy: Double, fill: Bool, accent: Bool) {
            d.poly([HTPt(x, y), HTPt(x + dx, y), HTPt(x + dx, y + dy), HTPt(x, y + dy)], closed: true, fill ? .thin : .strong, fill: fill)
            if accent {
                let horizontal = abs(dx) >= abs(dy)
                if horizontal { d.line(HTPt(x + dx * 0.1, y + dy / 2), HTPt(x + dx * 0.9, y + dy / 2), .accent) }
                else { d.line(HTPt(x + dx / 2, y + dy * 0.1), HTPt(x + dx / 2, y + dy * 0.9), .accent) }
            }
        }
        let run = r.runLength
        var x = 0.0
        if terminals > 0 { rect(-rt, 0, rt, w, fill: true, accent: false); d.label(HTPt(-rt / 2, w / 2), "±0", small: true) }
        switch conf {
        case .straight:
            for i in 0..<r.runs {
                rect(x, 0, run, w, fill: false, accent: true); x += run
                if i < r.runs - 1 { rect(x, 0, landing, w, fill: true, accent: false); x += landing }
            }
            if terminals > 1 { rect(x, 0, rt, w, fill: true, accent: false) }
            d.dim(HTPt(0, 0), HTPt(x, 0), -22, HTFormat.num(x), hi: true)
            d.dim(HTPt(0, w), HTPt(run, w), 14, HTFormat.num(run))
        case .u:
            for i in 0..<r.runs {
                let y = Double(i) * w
                rect(0, y, run, w, fill: false, accent: true)
                if i < r.runs - 1 {
                    let lx = i % 2 == 0 ? run : -landing
                    rect(lx, y, landing, 2 * w, fill: true, accent: false)
                }
            }
            d.dim(HTPt(0, 0), HTPt(run, 0), -22, HTFormat.num(run), hi: true)
            d.dim(HTPt(run + landing, 0), HTPt(run + landing, Double(r.runs) * w), -16, HTFormat.num(Double(r.runs) * w))
        case .ell:
            let firstRuns = (r.runs + 1) / 2
            for i in 0..<firstRuns {
                rect(x, 0, run, w, fill: false, accent: true); x += run
                if i < firstRuns - 1 { rect(x, 0, landing, w, fill: true, accent: false); x += landing }
            }
            rect(x, 0, w, w, fill: true, accent: false)
            var y = w
            for i in 0..<(r.runs - firstRuns) {
                rect(x, y, w, run, fill: false, accent: true); y += run
                if i < r.runs - firstRuns - 1 { rect(x, y, w, landing, fill: true, accent: false); y += landing }
            }
            d.dim(HTPt(0, 0), HTPt(x + w, 0), -22, HTFormat.num(x + w), hi: true)
            d.dim(HTPt(x + w, 0), HTPt(x + w, y), -16, HTFormat.num(y))
        }
        return d
    }

    // MARK: Tetti

    static let roofTypes = ["Due falde", "Due falde con colmo imposto", "Monofalda", "Padiglione", "Mansarda"]

    static let tetti = HTModule(
        id: "tetti", title: "Tetti", category: "Architettura",
        summary: "Falde, colmo, sporti, superfici e quantità di copertura per i tetti più comuni.",
        synonyms: ["tetto", "falda", "falde", "colmo", "gronda", "sporto", "padiglione", "mansarda", "copertura", "manto", "coppi", "tegole", "displuvio", "monofalda"],
        fields: [
            HTField("tipo", "Tipo di tetto", .choice(roofTypes), section: "Tipo"),
            HTField("W", "Larghezza tra gli appoggi", .length, section: "Pianta"),
            HTField("D", "Lunghezza", .length, section: "Pianta"),
            HTField("z1", "Quota appoggio lato 1", .length, initial: "0", section: "Quote e pendenze"),
            HTField("z2", "Quota appoggio lato 2", .length, help: "Vuota: come il lato 1", section: "Quote e pendenze",
                    when: ("tipo", ["Due falde", "Due falde con colmo imposto"])),
            HTField("t1", "Pendenza", .slope, unit: "%", initial: "30", section: "Quote e pendenze",
                    when: ("tipo", ["Due falde", "Monofalda", "Padiglione"])),
            HTField("t2", "Pendenza falda 2", .slope, unit: "%", help: "Vuota: uguale alla falda 1", section: "Quote e pendenze", when: ("tipo", ["Due falde"])),
            HTField("zc", "Quota del colmo", .length, section: "Quote e pendenze", when: ("tipo", ["Due falde con colmo imposto"])),
            HTField("xc", "Distanza del colmo dal lato 1", .length, section: "Quote e pendenze", when: ("tipo", ["Due falde con colmo imposto"])),
            HTField("w1", "Proiezione del tratto basso", .length, section: "Quote e pendenze", when: ("tipo", ["Mansarda"])),
            HTField("tLow", "Pendenza tratto basso", .slope, unit: "°", initial: "60", section: "Quote e pendenze", when: ("tipo", ["Mansarda"])),
            HTField("tUp", "Pendenza tratto alto", .slope, unit: "°", initial: "20", section: "Quote e pendenze", when: ("tipo", ["Mansarda"])),
            HTField("o1", "Sporto di gronda", .length, initial: "0", help: "Orizzontale, lungo la pendenza", section: "Sporti"),
            HTField("o2", "Sporto lato 2 (o lato alto)", .length, help: "Vuoto: come il lato 1", section: "Sporti",
                    when: ("tipo", ["Due falde", "Due falde con colmo imposto", "Monofalda"])),
            HTField("os", "Sporto sulle testate", .length, help: "Vuoto: come la gronda", section: "Sporti",
                    when: ("tipo", ["Due falde", "Due falde con colmo imposto", "Monofalda", "Mansarda"])),
            HTField("waste", "Sfrido", .number("%"), initial: "10", section: "Quantità"),
            HTField("pack", "Superficie per confezione", .number("m²"), help: "Facoltativo", section: "Quantità")],
        solve: { inp in
            var o = HTOutput()
            guard let W = inp.v("W"), let D = inp.v("D") else { o.missing = ["larghezza tra gli appoggi e lunghezza"]; return o }
            let tipo = inp.c("tipo").isEmpty ? roofTypes[0] : inp.c("tipo")
            let z1 = inp.v("z1") ?? 0, z2 = inp.v("z2") ?? z1
            let o1 = inp.v("o1") ?? 0, o2 = inp.v("o2") ?? o1, os = inp.v("os") ?? o1
            var res: Result<HTRoof, HTError>
            switch tipo {
            case "Monofalda":
                guard let t = inp.v("t1") else { o.missing = ["pendenza"]; return o }
                res = HTRoofs.mono(W: W, D: D, z1: z1, t: tan(t), oLow: o1, oHigh: o2, oSide: os)
            case "Padiglione":
                guard let t = inp.v("t1") else { o.missing = ["pendenza"]; return o }
                res = HTRoofs.hip(W: W, D: D, z: z1, t: tan(t), o: o1)
            case "Mansarda":
                guard let w1 = inp.v("w1"), let a = inp.v("tLow"), let b = inp.v("tUp") else { o.missing = ["proiezione e pendenze dei due tratti"]; return o }
                res = HTRoofs.mansard(W: W, D: D, z: z1, w1: w1, tLow: tan(a), tUp: tan(b), o: o1, oSide: os)
            case "Due falde con colmo imposto":
                guard let zc = inp.v("zc"), let xc = inp.v("xc") else { o.missing = ["quota e posizione del colmo"]; return o }
                res = HTRoofs.gableRidge(W: W, D: D, z1: z1, z2: z2, zc: zc, x: xc, o1: o1, o2: o2, oSide: os)
            default:
                guard let a = inp.v("t1") else { o.missing = ["pendenza"]; return o }
                let b = inp.v("t2") ?? a
                res = HTRoofs.gable(W: W, D: D, z1: z1, z2: z2, t1: tan(a), t2: tan(b), o1: o1, o2: o2, oSide: os)
            }
            switch res {
            case .failure(let e): o.error = e.message
            case .success(let r):
                o.results.append(HTRow(label: "Quota del colmo", value: HTFormat.m(r.ridgeZ), highlight: true))
                o.results.append(HTRow(label: "Altezza del colmo sugli appoggi", value: HTFormat.m(r.ridgeZ - z1), highlight: true))
                if let x = r.ridgeX, tipo.hasPrefix("Due falde") {
                    o.results.append(HTRow(label: "Colmo dal lato 1", value: HTFormat.m(x), highlight: true))
                }
                o.results.append(HTRow(label: tipo == "Padiglione" ? "Lunghezza del colmo" : "Lunghezza del colmo (con sporti)", value: HTFormat.m(r.ridgeLength)))
                if let h = r.hipLength { o.results.append(HTRow(label: "Displuvio", value: HTFormat.m(h), highlight: true)) }
                o.results.append(HTRow(label: "Superficie di copertura", value: HTFormat.m2(r.area), highlight: true))
                o.results.append(HTRow(label: "Gronde (lunghezza)", value: HTFormat.m(r.eavesLength)))
                let shown = tipo == "Padiglione" ? Array(r.faldas.prefix(1)) + [r.faldas[2]] : (tipo == "Mansarda" ? Array(r.faldas.prefix(2)) : r.faldas)
                for f in shown {
                    o.details.append(HTRow(label: f.name, value: HTFormat.pct(f.theta) + " (" + HTFormat.deg(f.theta) + ") · proiezione " + HTFormat.m(f.proj)
                                           + " · inclinata " + HTFormat.m(f.length) + " (con sporto " + HTFormat.m(f.total) + ") · bordo a " + HTFormat.m(f.edgeZ)
                                           + " · " + HTFormat.m2(f.area)))
                }
                let q = HTRoofs.quantity(area: r.area, waste: inp.v("waste") ?? 0, pack: inp.v("pack"))
                o.details.append(HTRow(label: "Quantità con sfrido", value: HTFormat.m2(q.gross) + (q.packs.map { " · \($0) confezioni" } ?? "")))
                o.formulas = ["t = p% / 100 · S = proiezione · √(1 + t²)", "due falde: x = (z2 − z1 + W·t2) / (t1 + t2), H = x · t1",
                              "colmo imposto: t1 = (zc − z1) / x, t2 = (zc − z2) / (W − x)", "superficie = proiezione / cos θ",
                              "padiglione: colmo = lato lungo − lato corto, H = lato corto · t / 2, displuvio = √(2·(m)² + H²)",
                              "bordo di gronda = quota appoggio − sporto · t"]
                o.assumptions = ["quote all'appoggio (filo esterno muro o trave), non al bordo esterno della gronda", "sporti misurati in orizzontale",
                                 "falde piane; nessuno spessore del pacchetto di copertura"] + r.notes
                o.drawings = [roofSection(r, tipo: tipo, W: W, z1: z1, z2: z2), roofPlan(r, tipo: tipo, W: W, D: D, o1: o1, o2: o2, os: os)]
            }
            return o
        })

    static func roofSection(_ r: HTRoof, tipo: String, W: Double, z1: Double, z2: Double) -> HTDrawing {
        var d = HTDrawing()
        d.caption = "Sezione trasversale"
        let wallH = max(0.6, (r.ridgeZ - min(z1, z2)) * 0.6)
        switch tipo {
        case "Monofalda":
            let f = r.faldas[0], t = tan(f.theta)
            let o2 = f.total / sqrt(1 + t * t) - W - f.overhang
            let a = HTPt(-f.overhang, f.edgeZ), b = HTPt(W + o2, z1 + (W + o2) * t)
            d.poly([a, b], closed: false, .strong)
            d.line(HTPt(0, z1), HTPt(0, z1 - wallH), .thin); d.line(HTPt(W, z1 + W * t), HTPt(W, z1 - wallH), .thin)
            d.dim(HTPt(0, z1 - wallH), HTPt(W, z1 - wallH), -18, HTFormat.num(W))
            d.dim(HTPt(W, z1), HTPt(W, z1 + W * t), -26, HTFormat.num(W * t), hi: true)
            d.arcs.append(HTArc(center: HTPt(0, z1), radiusPt: 30, from: 0, to: f.theta * 180 / .pi, text: HTFormat.pct(f.theta), highlight: false))
        case "Padiglione":
            let f = r.faldas[0], t = tan(f.theta)
            let half = f.proj, mid = half
            let span = 2 * half
            d.poly([HTPt(-f.overhang, f.edgeZ), HTPt(mid, r.ridgeZ), HTPt(span + f.overhang, f.edgeZ)], closed: false, .strong)
            d.line(HTPt(0, z1), HTPt(0, z1 - wallH), .thin); d.line(HTPt(span, z1), HTPt(span, z1 - wallH), .thin)
            d.dim(HTPt(0, z1 - wallH), HTPt(span, z1 - wallH), -18, HTFormat.num(span))
            d.dim(HTPt(mid, z1), HTPt(mid, r.ridgeZ), -14, HTFormat.num(r.ridgeZ - z1), hi: true)
            d.line(HTPt(0, z1), HTPt(span, z1), .dashed)
            _ = t
        case "Mansarda":
            let lo = r.faldas[0], up = r.faldas[1]
            let tl = tan(lo.theta)
            let k = HTPt(lo.proj, z1 + lo.proj * tl)
            let edge = HTPt(-lo.overhang, lo.edgeZ)
            let top = HTPt(W / 2, r.ridgeZ)
            d.poly([edge, k, top, HTPt(W - k.x, k.y), HTPt(W + lo.overhang, lo.edgeZ)], closed: false, .strong)
            d.line(HTPt(0, z1), HTPt(0, z1 - wallH), .thin); d.line(HTPt(W, z1), HTPt(W, z1 - wallH), .thin)
            d.dim(HTPt(0, z1 - wallH), HTPt(W, z1 - wallH), -18, HTFormat.num(W))
            d.dim(HTPt(0, z1), HTPt(lo.proj, z1), -12, HTFormat.num(lo.proj))
            d.dim(HTPt(W / 2, z1), HTPt(W / 2, r.ridgeZ), -14, HTFormat.num(r.ridgeZ - z1), hi: true)
            _ = up
        default:
            let f1 = r.faldas[0], f2 = r.faldas[1]
            let x = r.ridgeX ?? W / 2
            d.poly([HTPt(-f1.overhang, f1.edgeZ), HTPt(x, r.ridgeZ), HTPt(W + f2.overhang, f2.edgeZ)], closed: false, .strong)
            d.line(HTPt(0, z1), HTPt(0, min(z1, z2) - wallH), .thin); d.line(HTPt(W, z2), HTPt(W, min(z1, z2) - wallH), .thin)
            let base = min(z1, z2) - wallH
            d.dim(HTPt(0, base), HTPt(W, base), -18, HTFormat.num(W))
            d.dim(HTPt(0, base), HTPt(x, base), 12, HTFormat.num(x), hi: true)
            d.dim(HTPt(x, z1), HTPt(x, r.ridgeZ), 14, HTFormat.num(r.ridgeZ - z1), hi: true)
            d.line(HTPt(0, z1), HTPt(x, z1), .dashed)
            if f1.overhang > 0 { d.dim(HTPt(-f1.overhang, f1.edgeZ), HTPt(0, f1.edgeZ), -14, HTFormat.num(f1.overhang)) }
            d.arcs.append(HTArc(center: HTPt(0, z1), radiusPt: 30, from: 0, to: f1.theta * 180 / .pi, text: HTFormat.pct(f1.theta), highlight: false))
            d.arcs.append(HTArc(center: HTPt(W, z2), radiusPt: 30, from: 180 - f2.theta * 180 / .pi, to: 180, text: HTFormat.pct(f2.theta), highlight: false))
        }
        d.label(HTPt(r.ridgeX ?? W / 2, r.ridgeZ), "colmo +" + HTFormat.num(r.ridgeZ), hi: true, small: true)
        return d
    }

    static func roofPlan(_ r: HTRoof, tipo: String, W: Double, D: Double, o1: Double, o2: Double, os: Double) -> HTDrawing {
        var d = HTDrawing()
        d.caption = "Pianta della copertura"
        // muri d'appoggio
        d.poly([HTPt(0, 0), HTPt(W, 0), HTPt(W, D), HTPt(0, D)], closed: true, .dashed)
        switch tipo {
        case "Padiglione":
            let o = o1
            let gx0 = -o, gy0 = -o, gx1 = W + o, gy1 = D + o
            d.poly([HTPt(gx0, gy0), HTPt(gx1, gy0), HTPt(gx1, gy1), HTPt(gx0, gy1)], closed: true, .strong)
            let gw = gx1 - gx0, gd = gy1 - gy0
            if gd >= gw {
                let a = HTPt(gx0 + gw / 2, gy0 + gw / 2), b = HTPt(gx0 + gw / 2, gy1 - gw / 2)
                d.line(a, b, .accent)
                d.line(HTPt(gx0, gy0), a, .thin); d.line(HTPt(gx1, gy0), a, .thin)
                d.line(HTPt(gx0, gy1), b, .thin); d.line(HTPt(gx1, gy1), b, .thin)
                if r.ridgeLength > 0 { d.dim(a, b, 14, HTFormat.num(r.ridgeLength), hi: true) }
            } else {
                let a = HTPt(gx0 + gd / 2, gy0 + gd / 2), b = HTPt(gx1 - gd / 2, gy0 + gd / 2)
                d.line(a, b, .accent)
                d.line(HTPt(gx0, gy0), a, .thin); d.line(HTPt(gx0, gy1), a, .thin)
                d.line(HTPt(gx1, gy0), b, .thin); d.line(HTPt(gx1, gy1), b, .thin)
                if r.ridgeLength > 0 { d.dim(a, b, 14, HTFormat.num(r.ridgeLength), hi: true) }
            }
            d.dim(HTPt(gx0, gy0), HTPt(gx1, gy0), -18, HTFormat.num(gw))
            d.dim(HTPt(gx1, gy0), HTPt(gx1, gy1), -18, HTFormat.num(gd))
        case "Monofalda":
            d.poly([HTPt(-o1, -os), HTPt(W + o2, -os), HTPt(W + o2, D + os), HTPt(-o1, D + os)], closed: true, .strong)
            d.line(HTPt(W * 0.2, D / 2), HTPt(W * 0.8, D / 2), .accent)
            d.label(HTPt(W / 2, D / 2), "↑ sale", small: true)
            d.dim(HTPt(-o1, -os), HTPt(W + o2, -os), -18, HTFormat.num(W + o1 + o2))
            d.dim(HTPt(W + o2, -os), HTPt(W + o2, D + os), -18, HTFormat.num(D + 2 * os))
        default:
            let x = r.ridgeX ?? W / 2
            let ox2 = tipo == "Mansarda" ? o1 : o2
            d.poly([HTPt(-o1, -os), HTPt(W + ox2, -os), HTPt(W + ox2, D + os), HTPt(-o1, D + os)], closed: true, .strong)
            d.line(HTPt(x, -os), HTPt(x, D + os), .accent)
            if tipo == "Mansarda", let lo = r.faldas.first {
                d.line(HTPt(lo.proj, -os), HTPt(lo.proj, D + os), .thin)
                d.line(HTPt(W - lo.proj, -os), HTPt(W - lo.proj, D + os), .thin)
            }
            d.dim(HTPt(-o1, -os), HTPt(W + ox2, -os), -18, HTFormat.num(W + o1 + ox2))
            d.dim(HTPt(W + ox2, -os), HTPt(W + ox2, D + os), -18, HTFormat.num(D + 2 * os))
            d.dim(HTPt(-o1, D + os), HTPt(x, D + os), 14, HTFormat.num(x + o1), hi: true)
        }
        return d
    }

    // MARK: Sottotetti

    static let sottotetti = HTModule(
        id: "sottotetti", title: "Sottotetti", category: "Architettura",
        summary: "Altezza media geometrica, volume e superficie sopra una soglia di altezza.",
        synonyms: ["sottotetto", "altezza media", "mansarda abitabile", "volume", "h media", "soglia", "abitabilita", "recupero sottotetti"],
        fields: [
            HTField("W", "Larghezza interna", .length, section: "Sezione (misure nette interne)"),
            HTField("D", "Profondità", .length, section: "Sezione (misure nette interne)"),
            HTField("hg1", "Altezza netta alla gronda (sinistra)", .length, section: "Sezione (misure nette interne)"),
            HTField("hg2", "Altezza netta alla gronda (destra)", .length, help: "Vuota: come la sinistra", section: "Sezione (misure nette interne)"),
            HTField("hc", "Altezza netta al colmo", .length, section: "Sezione (misure nette interne)"),
            HTField("xc", "Distanza del colmo da sinistra", .length, help: "Vuota: a metà", section: "Sezione (misure nette interne)"),
            HTField("q", "Soglia di altezza", .length, help: "Facoltativa", section: "Soglia"),
            HTField("cmp", "Conta la parte", .choice(["Con altezza ≥ soglia", "Con altezza > soglia"]), section: "Soglia")],
        solve: { inp in
            var o = HTOutput()
            guard let W = inp.v("W"), let D = inp.v("D"), let hg1 = inp.v("hg1"), let hc = inp.v("hc") else {
                o.missing = ["larghezza, profondità, altezza alla gronda e al colmo"]; return o
            }
            let hg2 = inp.v("hg2") ?? hg1
            let xc = inp.v("xc") ?? W / 2
            let strict = inp.c("cmp").contains(">") && !inp.c("cmp").contains("≥")
            switch HTAttics.gable(W: W, hgL: hg1, hgR: hg2, hc: hc, xc: xc) {
            case .failure(let e): o.error = e.message
            case .success(let prof):
                switch HTAttics.solve(profile: prof, depth: D, threshold: inp.v("q"), strict: strict) {
                case .failure(let e): o.error = e.message
                case .success(let a):
                    o.results = [
                        HTRow(label: "Altezza media geometrica", value: HTFormat.m(a.meanHeight), highlight: true),
                        HTRow(label: "Volume interno", value: HTFormat.m3(a.volume), highlight: true),
                        HTRow(label: "Superficie di pavimento", value: HTFormat.m2(a.floorArea)),
                        HTRow(label: "Area della sezione", value: HTFormat.m2(a.sectionArea))]
                    if let q = inp.v("q") {
                        o.results.append(HTRow(label: "Superficie " + (strict ? "> " : "≥ ") + HTFormat.m(q), value: HTFormat.m2(a.surfaceAbove), highlight: true))
                        o.details.append(HTRow(label: "Larghezza sopra soglia", value: HTFormat.m(a.widthAbove) + " su " + HTFormat.m(W)
                                               + " (" + HTFormat.num(100 * a.widthAbove / W, 1) + "%)"))
                        if hg1 == hc && hg2 == hc && hc == q {
                            o.warnings.append("soffitto piano esattamente alla soglia: il risultato dipende dalla scelta ≥ / >")
                        }
                    }
                    o.formulas = ["altezza media = area della sezione / larghezza (gronde uguali: (hg + hc) / 2)", "volume = area della sezione · profondità",
                                  "sopra soglia (gronde uguali, hg < q < hc): W · D · (hc − q) / (hc − hg)"]
                    o.assumptions = ["altezze nette: dal pavimento finito all'intradosso finito, non all'estradosso", "sezione costante lungo la profondità",
                                     "l'altezza media urbanistica o di abitabilità può avere regole diverse (norme regionali e locali): qui è solo geometrica"]
                    o.drawings = [atticSection(prof, q: inp.v("q"), strict: strict, mean: a.meanHeight)]
                }
            }
            return o
        })

    static func atticSection(_ p: [HTPt], q: Double?, strict: Bool, mean: Double) -> HTDrawing {
        var d = HTDrawing()
        d.caption = "Sezione interna"
        let W = p.last!.x
        d.poly([HTPt(0, 0)] + p + [HTPt(W, 0)], closed: true, .strong)
        if let q = q {
            // fascia sopra soglia, campita
            var xs: [Double] = []
            for i in 1..<p.count {
                let a = p[i - 1], b = p[i]
                if (a.y - q) * (b.y - q) < 0 { xs.append(a.x + (q - a.y) * (b.x - a.x) / (b.y - a.y)) }
            }
            let topMax = p.map { $0.y }.max() ?? 0
            if q < topMax {
                var region: [HTPt] = []
                if xs.count >= 2 { region = [HTPt(xs[0], q)] + p.filter { $0.y >= q && $0.x > xs[0] && $0.x < xs[xs.count - 1] } + [HTPt(xs[xs.count - 1], q)] }
                else if xs.count == 1 {
                    let left = p.first!.y >= q
                    region = left ? [HTPt(0, q)] + p.filter { $0.x < xs[0] } + [HTPt(xs[0], q)] : [HTPt(xs[0], q)] + p.filter { $0.x > xs[0] } + [HTPt(W, q)]
                } else if (p.map { $0.y }.min() ?? 0) >= q { region = [HTPt(0, q)] + p + [HTPt(W, q)] }
                if region.count >= 3 { d.poly(region, closed: true, .accent, fill: true) }
            }
            d.line(HTPt(-0.3, q), HTPt(W + 0.3, q), .dashed)
            d.label(HTPt(W + 0.35, q), "soglia " + HTFormat.num(q), hi: true, small: true)
        }
        d.line(HTPt(0, mean), HTPt(W, mean), .faint)
        d.label(HTPt(-0.35, mean), "h media " + HTFormat.num(mean), small: true)
        d.dim(HTPt(0, 0), HTPt(W, 0), -18, HTFormat.num(W))
        d.dim(HTPt(0, 0), HTPt(0, p.first!.y), 14, HTFormat.num(p.first!.y))
        if let top = p.max(by: { $0.y < $1.y }) { d.dim(HTPt(top.x, 0), top, -12, HTFormat.num(top.y)) }
        return d
    }

    // MARK: Pixel e risoluzione

    static let pixelModes = ["Pixel da formato e risoluzione", "Formato da pixel e risoluzione", "Risoluzione da pixel e formato"]
    static let pixelFormats = ["Personalizzato"] + HTPixels.formats.map { $0.name } + HTPixels.ratios.map { $0.name }

    static let pixel = HTModule(
        id: "pixel", title: "Pixel e risoluzione", category: "Grafica e stampa",
        summary: "Pixel, centimetri e ppi in tutte le direzioni; abbondanza, area sicura, memoria del raster.",
        synonyms: ["dpi", "ppi", "pixel", "risoluzione", "stampa", "render", "formato", "a4", "a3", "a0", "poster", "immagine", "dimensione", "corona"],
        fields: [
            HTField("modo", "Calcola", .choice(pixelModes), section: "Calcolo"),
            HTField("formato", "Formato", .choice(pixelFormats), section: "Calcolo"),
            HTField("orient", "Orientamento", .choice(["Verticale", "Orizzontale"]), section: "Calcolo"),
            HTField("wcm", "Larghezza finita", .length, unit: "cm", section: "Misure"),
            HTField("hcm", "Altezza finita", .length, unit: "cm", section: "Misure"),
            HTField("wpx", "Larghezza in pixel", .number("px"), section: "Misure"),
            HTField("hpx", "Altezza in pixel", .number("px"), section: "Misure"),
            HTField("ppi", "Risoluzione", .number("ppi"), initial: "300", section: "Misure", presets: ["72", "96", "150", "200", "300", "600"]),
            HTField("prop", "Mantieni le proporzioni", .toggle, section: "Misure"),
            HTField("bleed", "Abbondanza per lato", .length, unit: "mm", initial: "0", section: "Stampa"),
            HTField("safe", "Margine dell'area sicura", .length, unit: "mm", section: "Stampa"),
            HTField("ch", "Canali", .choice(["RGB (3)", "RGBA o CMYK (4)", "Scala di grigi (1)"]), section: "Memoria del raster"),
            HTField("bit", "Profondità", .choice(["8 bit", "16 bit", "32 bit (float)"]), section: "Memoria del raster")],
        autofill: { key, value, texts in
            guard key == "formato" || key == "orient" else { return [:] }
            let fmt = key == "formato" ? value : (texts["formato"] ?? "")
            let land = (key == "orient" ? value : (texts["orient"] ?? "")) == "Orizzontale"
            guard let f = HTPixels.formats.first(where: { $0.name == fmt }) else { return [:] }
            let w = land ? f.h : f.w, h = land ? f.w : f.h
            return ["wcm": HTFormat.num(w, 1), "hcm": HTFormat.num(h, 1)]
        },
        solve: { inp in pixelSolve(inp) })

    static func pixelSolve(_ inp: HTInputs) -> HTOutput {
        var o = HTOutput()
        let mode = pixelModes.firstIndex(of: inp.c("modo")) ?? 0
        var wcm = inp.v("wcm").map { $0 * 100 }, hcm = inp.v("hcm").map { $0 * 100 }
        var wpx = inp.v("wpx"), hpx = inp.v("hpx")
        let ppi = inp.v("ppi")
        let ratio = HTPixels.ratios.first { $0.name == inp.c("formato") }
        let landscape = inp.c("orient") == "Orizzontale"
        var rw = ratio?.w, rh = ratio?.h
        if landscape, let a = rw, let b = rh, a < b { rw = b; rh = a }
        if !landscape, let a = rw, let b = rh, a > b, inp.c("formato") != "16:9" && inp.c("formato") != "4:3" && inp.c("formato") != "3:2" { rw = b; rh = a }
        // proporzioni: da preset o dall'altra coppia
        func fill(_ a: inout Double?, _ b: inout Double?, ref: (Double, Double)?) {
            guard let r = ref, r.0 > 0, r.1 > 0 else { return }
            if a != nil && b == nil { b = a! * r.1 / r.0 } else if b != nil && a == nil { a = b! * r.0 / r.1 }
        }
        let presetRef: (Double, Double)? = (rw != nil && rh != nil) ? (rw!, rh!) : nil
        if let pr = presetRef { fill(&wcm, &hcm, ref: pr); fill(&wpx, &hpx, ref: pr) }
        if inp.f("prop") {
            if let a = wpx, let b = hpx { fill(&wcm, &hcm, ref: (a, b)) }
            if let a = wcm, let b = hcm { fill(&wpx, &hpx, ref: (a, b)) }
        }
        for v in [wcm, hcm, wpx, hpx, ppi].compactMap({ $0 }) where v <= 0 { o.error = "le misure devono essere maggiori di zero"; return o }
        let bleedCm = (inp.v("bleed") ?? 0) * 100
        var outW = 0, outH = 0, effX = 0.0, effY = 0.0, sizeW = 0.0, sizeH = 0.0
        switch mode {
        case 0:
            guard let w = wcm, let h = hcm, let r = ppi else { o.missing = ["larghezza e altezza finite (o un formato) e risoluzione"]; return o }
            guard max(HTPixels.px(cm: w, ppi: r), HTPixels.px(cm: h, ppi: r)) <= 1_000_000 else { o.error = "oltre un milione di pixel per lato: controlla unità e risoluzione"; return o }
            outW = HTPixels.round(HTPixels.px(cm: w, ppi: r)); outH = HTPixels.round(HTPixels.px(cm: h, ppi: r))
            sizeW = w; sizeH = h
            effX = HTPixels.ppi(px: Double(outW), cm: w); effY = HTPixels.ppi(px: Double(outH), cm: h)
            o.computed = ["wpx": Double(outW), "hpx": Double(outH)]
        case 1:
            guard let a = wpx, let b = hpx, let r = ppi else { o.missing = ["pixel di larghezza e altezza e risoluzione"]; return o }
            guard max(a, b) <= 1_000_000 else { o.error = "oltre un milione di pixel per lato"; return o }
            outW = HTPixels.round(a); outH = HTPixels.round(b)
            sizeW = HTPixels.cm(px: a, ppi: r); sizeH = HTPixels.cm(px: b, ppi: r)
            effX = r; effY = r
            o.computed = ["wcm": sizeW / 100, "hcm": sizeH / 100]
        default:
            guard let a = wpx, let b = hpx, let w = wcm, let h = hcm else { o.missing = ["pixel e misure finite di larghezza e altezza"]; return o }
            guard max(a, b) <= 1_000_000 else { o.error = "oltre un milione di pixel per lato"; return o }
            outW = HTPixels.round(a); outH = HTPixels.round(b)
            sizeW = w; sizeH = h
            effX = HTPixels.ppi(px: a, cm: w); effY = HTPixels.ppi(px: b, cm: h)
            o.computed = ["ppi": min(effX, effY)]
            if abs(effX - effY) / max(effX, effY) > 0.005 {
                o.warnings.append("le proporzioni di pixel e formato non coincidono: " + HTFormat.num(effX, 1) + " ppi in larghezza, "
                                  + HTFormat.num(effY, 1) + " ppi in altezza (l'immagine verrebbe distorta o ritagliata)")
            }
        }
        guard max(outW, outH) <= 1_000_000 else { o.error = "oltre un milione di pixel per lato: controlla unità e risoluzione"; o.computed = [:]; return o }
        let resPpi = mode == 1 ? (ppi ?? effX) : min(effX, effY)
        let bleedPx = mode == 2 ? HTPixels.round(HTPixels.px(cm: bleedCm, ppi: resPpi)) : HTPixels.round(HTPixels.px(cm: bleedCm, ppi: ppi ?? resPpi))
        let chans = inp.c("ch").contains("4") ? 4 : (inp.c("ch").contains("(1)") ? 1 : 3)
        let bytes = inp.c("bit").hasPrefix("16") ? 2 : (inp.c("bit").hasPrefix("32") ? 4 : 1)
        let totW = outW + 2 * bleedPx, totH = outH + 2 * bleedPx
        o.results = [
            HTRow(label: "Pixel", value: HTFormat.int(outW) + " × " + HTFormat.int(outH) + " px", highlight: mode == 0),
            HTRow(label: "Formato finito", value: HTFormat.num(sizeW, 2) + " × " + HTFormat.num(sizeH, 2) + " cm", highlight: mode == 1),
            HTRow(label: "Risoluzione", value: abs(effX - effY) < 0.05 ? HTFormat.num(effX, 1) + " ppi" : HTFormat.num(effX, 1) + " × " + HTFormat.num(effY, 1) + " ppi", highlight: mode == 2),
            HTRow(label: "Megapixel", value: HTFormat.num(Double(outW) * Double(outH) / 1e6, 2) + " MP")]
        if bleedCm > 0 {
            o.results.append(HTRow(label: "Con abbondanza", value: HTFormat.int(totW) + " × " + HTFormat.int(totH) + " px · "
                                   + HTFormat.num(sizeW + 2 * bleedCm, 2) + " × " + HTFormat.num(sizeH + 2 * bleedCm, 2) + " cm", highlight: true))
        }
        if let s = inp.v("safe") {
            let sc = s * 100
            o.details.append(HTRow(label: "Area sicura", value: HTFormat.num(sizeW - 2 * sc, 2) + " × " + HTFormat.num(sizeH - 2 * sc, 2) + " cm, "
                                   + HTFormat.int(HTPixels.round(HTPixels.px(cm: sizeW - 2 * sc, ppi: resPpi))) + " × "
                                   + HTFormat.int(HTPixels.round(HTPixels.px(cm: sizeH - 2 * sc, ppi: resPpi))) + " px"))
        }
        o.details.append(HTRow(label: "In pollici", value: HTFormat.num(sizeW / 2.54, 2) + " × " + HTFormat.num(sizeH / 2.54, 2) + " in"))
        o.details.append(HTRow(label: "Memoria del raster", value: HTPixels.bytesText(HTPixels.memory(w: totW, h: totH, channels: chans, bytes: bytes))
                               + " (\(chans) canali, \(bytes * 8) bit)"))
        if mode == 0 {
            // confronto tra risoluzioni (ottimizzazione del render): stessi centimetri, ppi diversi
            let presets: [Double] = [72, 96, 150, 200, 300, 600]
            o.table = HTTable(title: "Confronto risoluzioni per " + HTFormat.num(sizeW, 1) + " × " + HTFormat.num(sizeH, 1) + " cm",
                              headers: ["ppi", "Pixel", "Megapixel", "Memoria"],
                              rows: presets.map { r -> [String] in
                                  let w = HTPixels.round(HTPixels.px(cm: sizeW + 2 * bleedCm, ppi: r)), h = HTPixels.round(HTPixels.px(cm: sizeH + 2 * bleedCm, ppi: r))
                                  return [HTFormat.num(r, 0), HTFormat.int(w) + " × " + HTFormat.int(h), HTFormat.num(Double(w) * Double(h) / 1e6, 1),
                                          HTPixels.bytesText(HTPixels.memory(w: w, h: h, channels: chans, bytes: bytes))]
                              },
                              ok: presets.map { _ in true }, chosen: presets.firstIndex { abs($0 - (ppi ?? 0)) < 0.01 })
            o.table?.applyKey = "ppi"
            o.table?.applyValues = presets.map { HTFormat.num($0, 0) }
        }
        o.formulas = ["px = cm / 2,54 · ppi", "cm = px · 2,54 / ppi", "ppi = px · 2,54 / cm", "memoria = px L · px H · canali · byte per canale"]
        o.assumptions = ["pixel arrotondati all'intero più vicino; la risoluzione effettiva è ricalcolata sui pixel interi",
                         "ppi = risoluzione dell'immagine, non i dpi della stampante", "abbondanza aggiunta su ogni lato alla misura finita",
                         "la memoria è quella del raster non compresso, non una stima della RAM del motore di render"]
        var d = HTDrawing()
        d.caption = "Formato in proporzione"
        let b = bleedCm
        if b > 0 { d.poly([HTPt(-b, -b), HTPt(sizeW + b, -b), HTPt(sizeW + b, sizeH + b), HTPt(-b, sizeH + b)], closed: true, .dashed) }
        d.poly([HTPt(0, 0), HTPt(sizeW, 0), HTPt(sizeW, sizeH), HTPt(0, sizeH)], closed: true, .strong)
        if let s = inp.v("safe") {
            let sc = s * 100
            if sc * 2 < min(sizeW, sizeH) { d.poly([HTPt(sc, sc), HTPt(sizeW - sc, sc), HTPt(sizeW - sc, sizeH - sc), HTPt(sc, sizeH - sc)], closed: true, .faint) }
        }
        d.dim(HTPt(0, 0), HTPt(sizeW, 0), -18 - (b > 0 ? 8 : 0), HTFormat.num(sizeW, 1) + " cm · " + HTFormat.int(outW) + " px", hi: mode != 2)
        d.dim(HTPt(sizeW, 0), HTPt(sizeW, sizeH), -18 - (b > 0 ? 8 : 0), HTFormat.num(sizeH, 1) + " cm · " + HTFormat.int(outH) + " px", hi: mode != 2)
        d.label(HTPt(sizeW / 2, sizeH / 2), HTFormat.num(resPpi, 0) + " ppi", hi: mode == 2)
        o.drawings = [d]
        return o
    }
}

// MARK: - Testo dei risultati (Copia, Inserisci in chat, PDF)

enum HTReport {
    static func text(module m: HTModule, inputs: [(String, String)], output o: HTOutput, date: Date = Date()) -> String {
        var s = "∑ " + m.title.uppercased() + " · Hyper+ Tools\n"
        if !inputs.isEmpty { s += "Dati: " + inputs.map { $0.0 + " " + $0.1 }.joined(separator: "; ") + "\n" }
        if let e = o.error { s += "Impossibile: " + e + "\n" }
        if !o.missing.isEmpty { s += "Manca: " + o.missing.joined(separator: "; ") + "\n" }
        for r in o.results { s += r.label + ": " + r.value + "\n" }
        for r in o.details { s += r.label + ": " + r.value + "\n" }
        for w in o.warnings { s += "⚠ " + w + "\n" }
        if !o.assumptions.isEmpty { s += "Assunzioni: " + o.assumptions.joined(separator: "; ") + "\n" }
        let df = DateFormatter()
        df.locale = Locale(identifier: "it_IT")
        df.dateFormat = "d/M/yyyy HH:mm"
        s += "(" + HTEngineVersion + ", " + df.string(from: date) + ". Calcolo geometrico: non è una verifica di conformità.)"
        return s
    }
}

// MARK: - Comandi / in chat

enum HTCommands {
    static let help = """
    /gradini 2,85 17cm  →  alzate e pedate per 2,85 m con alzata massima 17 cm (terzo dato facoltativo: 2a+p, es. 63cm)
    /tetto 10 30% 15 0,5  →  tetto a due falde: larghezza, pendenza, lunghezza e sporto (gli ultimi due facoltativi)
    /dpi A4 300  ·  /dpi 21x29,7 300  →  pixel per stampare a 300 ppi (misure in cm)
    /dpi 2480x3508px 300  →  formato di stampa  ·  /dpi 2480x3508px 21x29,7  →  risoluzione
    /strumenti  →  apre Hyper+ Tools
    """

    static func run(_ cmd: String, _ args: [String]) -> String? {
        switch cmd {
        case "/gradini": return gradini(args)
        case "/tetto": return tetto(args)
        case "/dpi": return dpi(args)
        default: return nil
        }
    }

    static func len(_ s: String) -> Double? {
        if case .value(let v) = HTNum.length(s, factor: 1) { return v }
        return nil
    }

    static func gradini(_ a: [String]) -> String {
        let usage = "Scrivi:  /gradini 2,85 17cm   (dislivello e alzata massima; facoltativo 2a+p, es. 63cm)"
        guard a.count >= 2, a.count <= 3, let H = len(a[0]), let am = len(a[1]), H > 0, am > 0 else { return usage }
        var lim = HTStairLimits()
        lim.aMax = am
        if a.count == 3 { guard let b = len(a[2]), b > 0 else { return usage }; lim.bTarget = b }
        guard case .success(let r) = HTStairs.solve(H: H, n: nil, p: nil, L: nil, flights: 1, landing: 0, lim: lim), let c = r.chosen else { return usage }
        var s = "Scala: " + HTFormat.m(H) + " con alzata massima " + HTFormat.cm(am) + "\n"
        s += "→ \(c.n) alzate da " + HTFormat.cm(c.a) + ", \(c.treads) pedate da " + HTFormat.cm(c.p) + " (2a+p = " + HTFormat.cm(lim.bTarget) + ")\n"
        s += "→ sviluppo " + HTFormat.m(c.L) + ", inclinazione " + HTFormat.deg(c.pitch)
        if c.n > 2 {
            let less = c.n - 1
            s += "\nCon \(less) alzate l'alzata sarebbe " + HTFormat.cm(H / Double(less)) + ": oltre il massimo"
        }
        s += "\nPer più rampe, pianerottoli e tutte le combinazioni: /strumenti"
        return s
    }

    static func tetto(_ a: [String]) -> String {
        let usage = "Scrivi:  /tetto 10 30% 15 0,5   (larghezza, pendenza in % o °, lunghezza e sporto facoltativi)"
        guard a.count >= 2, a.count <= 4, let W = len(a[0]), W > 0, let t = HTNum.slope(a[1], percentDefault: true).value, t > 0 else { return usage }
        let D = a.count > 2 ? len(a[2]) : nil
        let o = a.count > 3 ? (len(a[3]) ?? 0) : 0
        if a.count > 2 && D == nil { return usage }
        guard case .success(let r) = HTRoofs.gable(W: W, D: D ?? 1, z1: 0, z2: 0, t1: tan(t), t2: tan(t), o1: o, o2: o, oSide: o) else { return usage }
        let f = r.faldas[0]
        var s = "Tetto a due falde: larghezza " + HTFormat.m(W) + ", pendenza " + HTFormat.pct(t) + " (" + HTFormat.deg(t) + ")\n"
        s += "→ colmo a " + HTFormat.m(r.ridgeZ) + " sopra gli appoggi; falda inclinata " + HTFormat.m(f.length)
        if o > 0 { s += " (con sporto " + HTFormat.m(f.total) + ", bordo a " + HTFormat.m(f.edgeZ) + ")" }
        if D != nil { s += "\n→ superficie di copertura " + HTFormat.m2(r.area) + (o > 0 ? " compresi gli sporti" : "") }
        return s
    }

    static func dpi(_ a: [String]) -> String {
        let usage = "Scrivi:  /dpi A4 300  ·  /dpi 21x29,7 300  ·  /dpi 2480x3508px 300  ·  /dpi 2480x3508px 21x29,7"
        guard a.count == 2 else { return usage }
        func pair(_ s: String) -> (Double, Double, Bool)? {
            var t = s.lowercased()
            var px = false
            if t.hasSuffix("px") { px = true; t = String(t.dropLast(2)) } else if t.hasSuffix("cm") { t = String(t.dropLast(2)) }
            if let f = HTPixels.formats.first(where: { $0.name.lowercased() == t }) { return (f.w, f.h, false) }
            let p = t.split(separator: "x").map(String.init)
            guard p.count == 2, let x = HTNum.parse(p[0]).value, let y = HTNum.parse(p[1]).value, x > 0, y > 0 else { return nil }
            return (x, y, px)
        }
        guard let first = pair(a[0]) else { return usage }
        if !first.2 {
            guard let r = HTNum.parse(a[1]).value, r > 0, max(HTPixels.px(cm: first.0, ppi: r), HTPixels.px(cm: first.1, ppi: r)) <= 1_000_000 else { return usage }
            let w = HTPixels.round(HTPixels.px(cm: first.0, ppi: r)), h = HTPixels.round(HTPixels.px(cm: first.1, ppi: r))
            return HTFormat.num(first.0, 1) + " × " + HTFormat.num(first.1, 1) + " cm a " + HTFormat.num(r, 0) + " ppi → "
                + HTFormat.int(w) + " × " + HTFormat.int(h) + " px (" + HTFormat.num(Double(w) * Double(h) / 1e6, 1) + " MP)"
        }
        if let second = pair(a[1]), !second.2, a[1].contains("x") || HTPixels.formats.contains(where: { $0.name.lowercased() == a[1].lowercased() }) {
            let rx = HTPixels.ppi(px: first.0, cm: second.0), ry = HTPixels.ppi(px: first.1, cm: second.1)
            var s = HTFormat.int(Int(first.0)) + " × " + HTFormat.int(Int(first.1)) + " px su " + HTFormat.num(second.0, 1) + " × " + HTFormat.num(second.1, 1)
                + " cm → " + HTFormat.num(min(rx, ry), 1) + " ppi"
            if abs(rx - ry) / max(rx, ry) > 0.005 { s += "\nAttenzione: proporzioni diverse (" + HTFormat.num(rx, 1) + " ppi in larghezza, " + HTFormat.num(ry, 1) + " in altezza)" }
            return s
        }
        guard let r = HTNum.parse(a[1]).value, r > 0 else { return usage }
        return HTFormat.int(Int(first.0)) + " × " + HTFormat.int(Int(first.1)) + " px a " + HTFormat.num(r, 0) + " ppi → "
            + HTFormat.num(HTPixels.cm(px: first.0, ppi: r), 2) + " × " + HTFormat.num(HTPixels.cm(px: first.1, ppi: r), 2) + " cm"
    }
}
