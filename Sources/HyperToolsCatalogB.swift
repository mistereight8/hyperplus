import Foundation

// HYPER+ TOOLS · fase B e C (solo Foundation): urbanistica, RAI, idraulica, geometria, solidi, materiali,
// economia (Decimal), riparti, scale di stampa, colori, date, conversioni; scrittura DXF.
// Ogni preset è un valore di partenza modificabile, con l'indicazione "da verificare": nessun bollino di conformità.

// MARK: - Righe di tabella scritte nel campo ("nome; valore; valore")

enum HTLines {
    struct Row { var name: String; var values: [Double]; var line: Int }

    /// Legge le righe; restituisce anche gli errori riga per riga (non scarta in silenzio).
    static func parse(_ text: String, numbers: Int, named: Bool = true) -> (rows: [Row], errors: [String]) {
        var rows: [Row] = [], errs: [String] = []
        for (i, raw) in text.components(separatedBy: .newlines).enumerated() {
            let l = raw.trimmingCharacters(in: .whitespaces)
            if l.isEmpty || l.hasPrefix("#") { continue }
            var parts = l.split(separator: ";", omittingEmptySubsequences: false).map { $0.trimmingCharacters(in: .whitespaces) }
            var name = ""
            if named {
                if parts.count == numbers + 1 { name = parts.removeFirst() } else if parts.count != numbers { errs.append("riga \(i + 1): servono \(numbers + (named ? 1 : 0)) voci separate da ;"); continue }
            } else if parts.count != numbers { errs.append("riga \(i + 1): servono \(numbers) numeri separati da ;"); continue }
            var vals: [Double] = []
            for p in parts {
                switch HTNum.parse(p) {
                case .value(let v): vals.append(v)
                case .empty: errs.append("riga \(i + 1): manca un numero")
                case .invalid(let m): errs.append("riga \(i + 1): " + m)
                }
            }
            if vals.count == numbers { rows.append(Row(name: name.isEmpty ? "Riga \(i + 1)" : name, values: vals, line: i + 1)) }
        }
        return (rows, errs)
    }
}

// MARK: - Denaro (Decimal, arrotondamento commerciale al centesimo)

enum HTMoney {
    static func dec(_ v: Double) -> Decimal { return Decimal(string: String(format: "%.10f", v), locale: Locale(identifier: "en_US_POSIX")) ?? Decimal(v) }

    /// Valore scritto nel campo come Decimal esatto (senza passare da Double).
    static func parse(_ s: String) -> Decimal? {
        guard case .value = HTNum.parse(s) else { return nil }
        var t = s.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: ",", with: ".").replacingOccurrences(of: "\u{2212}", with: "-")
        if t.hasPrefix("+") { t.removeFirst() }
        return Decimal(string: t, locale: Locale(identifier: "en_US_POSIX"))
    }

    static func round(_ d: Decimal, _ scale: Int = 2) -> Decimal {
        var x = d, r = Decimal()
        NSDecimalRound(&r, &x, scale, .plain)
        return r
    }
    static func floor(_ d: Decimal, _ scale: Int = 2) -> Decimal {
        var x = d, r = Decimal()
        NSDecimalRound(&r, &x, scale, d < 0 ? .up : .down)
        return r
    }

    static func text(_ d: Decimal, _ scale: Int = 2) -> String {
        let r = round(d, scale)
        let n = NSDecimalNumber(decimal: r)
        let f = NumberFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.numberStyle = .decimal
        f.minimumFractionDigits = scale
        f.maximumFractionDigits = scale
        f.usesGroupingSeparator = true
        return (f.string(from: n) ?? n.stringValue) + " €"
    }

    /// Riparto di un importo per quote (millesimi) con denominatore dichiarato: si tronca al centesimo e i centesimi
    /// residui vanno alle quote con il resto più alto (a parità, nell'ordine dell'elenco). La somma è esatta.
    static func split(total: Decimal, shares: [Decimal], denominator: Decimal) -> (parts: [Decimal], unassigned: Decimal)? {
        guard denominator > 0, !shares.isEmpty, shares.allSatisfy({ $0 >= 0 }) else { return nil }
        let assignedShare = shares.reduce(0, +)
        guard assignedShare <= denominator else { return nil }
        let target = round(total * assignedShare / denominator)
        let exact: [Decimal] = shares.map { total * $0 / denominator }
        var parts = exact.map { floor($0) }
        var rest = target - parts.reduce(0, +)
        let cent = Decimal(string: "0.01")!
        let order = exact.indices.sorted { a, b in
            let ra = exact[a] - parts[a], rb = exact[b] - parts[b]
            return ra != rb ? ra > rb : a < b
        }
        var k = 0
        while rest >= cent && !order.isEmpty {
            parts[order[k % order.count]] += cent
            rest -= cent
            k += 1
        }
        return (parts, total - parts.reduce(0, +))
    }
}

// MARK: - Date

enum HTDates {
    static let tz = TimeZone(identifier: "Europe/Rome")!
    static var cal: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = tz; return c }

    static func parse(_ s: String) -> HTParsed {
        let t = s.trimmingCharacters(in: .whitespaces)
        if t.isEmpty { return .empty }
        let p = t.split(whereSeparator: { $0 == "/" || $0 == "-" || $0 == "." }).map(String.init)
        guard p.count == 3, let d = Int(p[0]), let m = Int(p[1]), var y = Int(p[2]) else { return .invalid("scrivi la data come gg/mm/aaaa") }
        if y < 100 { y += 2000 }
        var c = DateComponents(); c.year = y; c.month = m; c.day = d; c.hour = 12
        guard let date = cal.date(from: c), cal.component(.day, from: date) == d, cal.component(.month, from: date) == m else { return .invalid("data inesistente") }
        return .value(date.timeIntervalSince1970)
    }

    static func text(_ t: Double) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT"); f.timeZone = tz
        f.dateFormat = "EEEE d MMMM yyyy"
        return f.string(from: Date(timeIntervalSince1970: t))
    }

    /// Pasqua (calendario gregoriano, algoritmo di Meeus/Jones/Butcher).
    static func easter(_ y: Int) -> (Int, Int) {
        let a = y % 19, b = y / 100, c = y % 100, d = b / 4, e = b % 4, f = (b + 8) / 25, g = (b - f + 1) / 3
        let h = (19 * a + b - d - g + 15) % 30, i = c / 4, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7
        let m = (a + 11 * h + 22 * l) / 451
        return ((h + l - 7 * m + 114) / 31, (h + l - 7 * m + 114) % 31 + 1)
    }

    /// Festività nazionali italiane + quelle aggiunte ("gg/mm" fisse o date complete).
    static func holidays(_ year: Int, extra: [String]) -> Set<String> {
        var s = Set(["01-01", "06-01", "25-04", "01-05", "02-06", "15-08", "01-11", "08-12", "25-12", "26-12"].map { "\(year)-" + $0 })
        if year >= 2026 { s.insert("\(year)-04-10") }   // San Francesco, legge 151/2025
        let (em, ed) = easter(year)
        var c = DateComponents(); c.year = year; c.month = em; c.day = ed; c.hour = 12
        if let e = cal.date(from: c) {
            s.insert(key(e))
            if let mon = cal.date(byAdding: .day, value: 1, to: e) { s.insert(key(mon)) }
        }
        for x in extra {
            let p = x.split(separator: "/").map { String($0).trimmingCharacters(in: .whitespaces) }
            if p.count == 2, let d = Int(p[0]), let m = Int(p[1]) { s.insert(String(format: "%d-%02d-%02d", year, d, m)) }
            if p.count == 3, case .value(let t) = parse(x) { s.insert(key(Date(timeIntervalSince1970: t))) }
        }
        return s
    }

    static func key(_ d: Date) -> String {
        let c = cal.dateComponents([.year, .month, .day], from: d)
        return String(format: "%d-%02d-%02d", c.year!, c.day!, c.month!)
    }

    static func isWorkday(_ d: Date, extra: [String], saturday: Bool) -> Bool {
        let wd = cal.component(.weekday, from: d)   // 1 = domenica
        if wd == 1 || (wd == 7 && !saturday) { return false }
        return !holidays(cal.component(.year, from: d), extra: extra).contains(key(d))
    }

    /// Giorni lavorativi nell'intervallo (inizio escluso, fine inclusa).
    static func workdays(from a: Date, to b: Date, extra: [String], saturday: Bool) -> Int {
        guard a < b else { return a == b ? 0 : -workdays(from: b, to: a, extra: extra, saturday: saturday) }
        var n = 0, d = a
        var guardCount = 0
        while let next = cal.date(byAdding: .day, value: 1, to: d), next <= b, guardCount < 40000 {
            d = next; guardCount += 1
            if isWorkday(d, extra: extra, saturday: saturday) { n += 1 }
        }
        return n
    }

    static func addWorkdays(_ a: Date, _ n: Int, extra: [String], saturday: Bool) -> Date {
        var d = a, left = abs(n), step = n >= 0 ? 1 : -1, guardCount = 0
        while left > 0, guardCount < 40000, let next = cal.date(byAdding: .day, value: step, to: d) {
            d = next; guardCount += 1
            if isWorkday(d, extra: extra, saturday: saturday) { left -= 1 }
        }
        return d
    }
}

// MARK: - Colori

enum HTColors {
    struct RGB { var r: Double; var g: Double; var b: Double }   // 0…255

    static func hex(_ s: String) -> RGB? {
        var t = s.trimmingCharacters(in: .whitespaces).uppercased()
        if t.hasPrefix("#") { t.removeFirst() }
        if t.count == 3 { t = t.map { "\($0)\($0)" }.joined() }
        guard t.count == 6, let v = Int(t, radix: 16) else { return nil }
        return RGB(r: Double((v >> 16) & 255), g: Double((v >> 8) & 255), b: Double(v & 255))
    }
    static func hexText(_ c: RGB) -> String {
        return String(format: "#%02X%02X%02X", Int(c.r.rounded()), Int(c.g.rounded()), Int(c.b.rounded()))
    }
    static func hsl(_ c: RGB) -> (Double, Double, Double) {
        let r = c.r / 255, g = c.g / 255, b = c.b / 255
        let mx = max(r, g, b), mn = min(r, g, b), l = (mx + mn) / 2
        guard mx != mn else { return (0, 0, l * 100) }
        let d = mx - mn
        let s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
        var h: Double
        if mx == r { h = (g - b) / d + (g < b ? 6 : 0) } else if mx == g { h = (b - r) / d + 2 } else { h = (r - g) / d + 4 }
        h *= 60
        return (h, s * 100, l * 100)
    }
    static func fromHSL(_ h: Double, _ s: Double, _ l: Double) -> RGB {
        let S = s / 100, L = l / 100
        let c = (1 - abs(2 * L - 1)) * S, hp = (h.truncatingRemainder(dividingBy: 360) + 360).truncatingRemainder(dividingBy: 360) / 60
        let x = c * (1 - abs(hp.truncatingRemainder(dividingBy: 2) - 1)), m = L - c / 2
        var (r, g, b) = (0.0, 0.0, 0.0)
        switch Int(hp) { case 0: (r, g, b) = (c, x, 0); case 1: (r, g, b) = (x, c, 0); case 2: (r, g, b) = (0, c, x)
        case 3: (r, g, b) = (0, x, c); case 4: (r, g, b) = (x, 0, c); default: (r, g, b) = (c, 0, x) }
        return RGB(r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255)
    }
    static func hsv(_ c: RGB) -> (Double, Double, Double) {
        let r = c.r / 255, g = c.g / 255, b = c.b / 255
        let mx = max(r, g, b), mn = min(r, g, b), d = mx - mn
        return (hsl(c).0, mx == 0 ? 0 : d / mx * 100, mx * 100)
    }
    /// CMYK senza profilo: approssimazione dichiarata, non utilizzabile per la stampa.
    static func naiveCMYK(_ c: RGB) -> (Double, Double, Double, Double) {
        let r = c.r / 255, g = c.g / 255, b = c.b / 255
        let k = 1 - max(r, g, b)
        guard k < 1 else { return (0, 0, 0, 100) }
        return ((1 - r - k) / (1 - k) * 100, (1 - g - k) / (1 - k) * 100, (1 - b - k) / (1 - k) * 100, k * 100)
    }
}

// MARK: - Geometria

enum HTGeo {
    static func shoelace(_ p: [HTPt]) -> Double {
        guard p.count >= 3 else { return 0 }
        var s = 0.0
        for i in 0..<p.count { let a = p[i], b = p[(i + 1) % p.count]; s += a.x * b.y - b.x * a.y }
        return s / 2
    }
    static func perimeter(_ p: [HTPt], closed: Bool = true) -> Double {
        guard p.count >= 2 else { return 0 }
        var s = 0.0
        for i in 0..<(closed ? p.count : p.count - 1) { let a = p[i], b = p[(i + 1) % p.count]; s += hypot(b.x - a.x, b.y - a.y) }
        return s
    }
    /// Lati non consecutivi che si toccano o si incrociano.
    static func selfIntersects(_ p: [HTPt]) -> Bool {
        let n = p.count
        guard n >= 4 else { return false }
        func orient(_ a: HTPt, _ b: HTPt, _ c: HTPt) -> Double { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) }
        func onSeg(_ a: HTPt, _ b: HTPt, _ c: HTPt) -> Bool { return min(a.x, b.x) - 1e-12 <= c.x && c.x <= max(a.x, b.x) + 1e-12 && min(a.y, b.y) - 1e-12 <= c.y && c.y <= max(a.y, b.y) + 1e-12 }
        func cross(_ p1: HTPt, _ p2: HTPt, _ q1: HTPt, _ q2: HTPt) -> Bool {
            let d1 = orient(q1, q2, p1), d2 = orient(q1, q2, p2), d3 = orient(p1, p2, q1), d4 = orient(p1, p2, q2)
            if ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0)) { return true }
            if d1 == 0 && onSeg(q1, q2, p1) { return true }
            if d2 == 0 && onSeg(q1, q2, p2) { return true }
            if d3 == 0 && onSeg(p1, p2, q1) { return true }
            if d4 == 0 && onSeg(p1, p2, q2) { return true }
            return false
        }
        for i in 0..<n {
            for j in (i + 1)..<n {
                if j == i + 1 || (i == 0 && j == n - 1) { continue }
                if cross(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n]) { return true }
            }
        }
        return false
    }
    /// Erone con controllo della disuguaglianza triangolare (degenere = area nulla).
    static func heron(_ a: Double, _ b: Double, _ c: Double) -> Result<Double, HTError> {
        guard a > 0, b > 0, c > 0 else { return .failure(HTError("i lati devono essere maggiori di zero")) }
        let s = [a, b, c].sorted()
        guard HTTol.le(s[2], s[0] + s[1]) else { return .failure(HTError("i tre lati non formano un triangolo (il maggiore supera la somma degli altri)")) }
        if HTTol.eq(s[2], s[0] + s[1], 1e-12) { return .success(0) }
        // forma stabile (Kahan)
        let (x, y, z) = (s[2], s[1], s[0])
        let v = (x + (y + z)) * (z - (x - y)) * (z + (x - y)) * (x + (y - z))
        return .success(sqrt(max(0, v)) / 4)
    }
}

// MARK: - DXF (ASCII R12, unità metri, layer GEOMETRIA / QUOTE / TESTI)

enum HTDXF {
    /// Geometria in scala 1:1 (metri). Le quote diventano linee e testi: non sono quote associative di AutoCAD.
    static func write(_ drawings: [HTDrawing], title: String) -> String {
        var out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$DWGCODEPAGE", "3", "ANSI_1252", "9", "$INSUNITS", "70", "6", "0", "ENDSEC",
                   "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "3"]
        for (name, color) in [("GEOMETRIA", 7), ("QUOTE", 1), ("TESTI", 8)] {
            out += ["0", "LAYER", "2", name, "70", "0", "62", String(color), "6", "CONTINUOUS"]
        }
        out += ["0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"]
        func n(_ v: Double) -> String { return String(format: "%.6f", v) }
        func line(_ a: HTPt, _ b: HTPt, _ layer: String) { out += ["0", "LINE", "8", layer, "10", n(a.x), "20", n(a.y), "30", "0", "11", n(b.x), "21", n(b.y), "31", "0"] }
        func text(_ p: HTPt, _ t: String, _ h: Double, _ layer: String, rot: Double = 0) {
            let clean = t.replacingOccurrences(of: "\n", with: " ")
            out += ["0", "TEXT", "8", layer, "10", n(p.x), "20", n(p.y), "30", "0", "40", n(h), "1", clean, "50", n(rot)]
        }
        var oy = 0.0
        for d in drawings {
            let pts = d.polys.flatMap { $0.pts } + d.dims.flatMap { [$0.a, $0.b] }
            guard let minY = pts.map({ $0.y }).min(), let maxY = pts.map({ $0.y }).max(),
                  let minX = pts.map({ $0.x }).min(), let maxX = pts.map({ $0.x }).max() else { continue }
            let size = max(maxX - minX, maxY - minY, 0.01)
            let k = size / 400            // punti tipografici dello schermo → metri
            let th = max(0.01, size / 60) // altezza dei testi
            let dy = oy - minY
            func P(_ p: HTPt) -> HTPt { return HTPt(p.x - minX, p.y + dy) }
            for p in d.polys where p.pts.count >= 2 {
                for i in 0..<(p.pts.count - 1) { line(P(p.pts[i]), P(p.pts[i + 1]), "GEOMETRIA") }
                if p.closed && p.pts.count > 2 { line(P(p.pts[p.pts.count - 1]), P(p.pts[0]), "GEOMETRIA") }
            }
            for q in d.dims {
                let a = P(q.a), b = P(q.b)
                let len = hypot(b.x - a.x, b.y - a.y)
                guard len > 0 else { continue }
                let ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, nx = -uy, ny = ux
                let o = q.offset * k
                let a2 = HTPt(a.x + nx * o, a.y + ny * o), b2 = HTPt(b.x + nx * o, b.y + ny * o)
                line(a, a2, "QUOTE"); line(b, b2, "QUOTE"); line(a2, b2, "QUOTE")
                let t = th * 0.5
                line(HTPt(a2.x - (ux + nx) * t, a2.y - (uy + ny) * t), HTPt(a2.x + (ux + nx) * t, a2.y + (uy + ny) * t), "QUOTE")
                line(HTPt(b2.x - (ux + nx) * t, b2.y - (uy + ny) * t), HTPt(b2.x + (ux + nx) * t, b2.y + (uy + ny) * t), "QUOTE")
                var ang = atan2(uy, ux) * 180 / .pi
                if ang > 90.001 { ang -= 180 } else if ang <= -90 { ang += 180 }
                let side = o >= 0 ? 1.0 : -1.0
                text(HTPt((a2.x + b2.x) / 2 + nx * th * 0.4 * side, (a2.y + b2.y) / 2 + ny * th * 0.4 * side), q.text, th, "QUOTE", rot: ang)
            }
            for l in d.labels where !l.text.isEmpty { text(P(l.at), l.text, th * 0.8, "TESTI") }
            if !d.caption.isEmpty { text(HTPt(0, maxY + dy + th * 2), d.caption.uppercased(), th, "TESTI") }
            oy += (maxY - minY) + size * 0.35 + th * 4
        }
        text(HTPt(0, -max(0.05, oy * 0.04) - 0.2), title + " · " + HTEngineVersion + " · metri, scala 1:1 · non è un elaborato esecutivo", 0.08, "TESTI")
        out += ["0", "ENDSEC", "0", "EOF"]
        return out.joined(separator: "\r\n") + "\r\n"
    }
}

// MARK: - Moduli

enum HTCatalogB {
    static let modules: [HTModule] = [indici, standard, bilancio, rai, idraulica, geometria, solidi, materiali,
                                      economia, riparto, stampa, colori, date, conversioni]

    static func m2(_ v: Double) -> String { return HTFormat.m2(v) }

    // MARK: Indici urbanistici

    static let indiciModi = ["Capacità edificatoria ammessa", "Indice necessario", "Superficie necessaria"]
    static let indici = HTModule(
        id: "indici", title: "Indici urbanistici", category: "Urbanistica ed edilizia",
        summary: "Volume o superficie ammessi, residuo, coperto e permeabile; anche al contrario.",
        synonyms: ["indice", "volume", "slp", "superficie lorda", "it", "if", "territoriale", "fondiaria", "rapporto di copertura", "rc", "permeabile", "residuo", "cubatura", "edificabilita", "potenzialita"],
        fields: [
            HTField("modo", "Calcola", .choice(indiciModi), section: "Calcolo"),
            HTField("def", "Superficie di riferimento", .choice(["Fondiaria (SF)", "Territoriale (ST)"]), section: "Calcolo"),
            HTField("tipo", "Grandezza", .choice(["Volume (m³)", "Superficie (m²)"]), section: "Calcolo"),
            HTField("S", "Superficie di riferimento", .number("m²"), section: "Dati"),
            HTField("I", "Indice", .number("m³/m² o m²/m²"), section: "Dati", when: ("modo", ["Capacità edificatoria ammessa", "Superficie necessaria"])),
            HTField("Q", "Quantità da realizzare", .number("m³ o m²"), section: "Dati", when: ("modo", ["Indice necessario", "Superficie necessaria"])),
            HTField("es", "Esistente da mantenere", .number("m³ o m²"), section: "Dati"),
            HTField("pr", "Di progetto", .number("m³ o m²"), section: "Dati"),
            HTField("rc", "Rapporto di copertura", .number("%"), section: "Copertura e permeabilità"),
            HTField("rp", "Superficie permeabile minima", .number("%"), section: "Copertura e permeabilità")],
        solve: { inp in
            var o = HTOutput()
            let modo = indiciModi.firstIndex(of: inp.c("modo")) ?? 0
            let vol = !inp.c("tipo").hasPrefix("Superficie")
            let u = vol ? " m³" : " m²"
            let ref = inp.c("def").hasPrefix("Territoriale") ? "ST" : "SF"
            func q(_ v: Double) -> String { return HTFormat.num(v, 2) + u }
            switch modo {
            case 1:
                guard let S = inp.v("S"), let Q = inp.v("Q") else { o.missing = ["superficie di riferimento e quantità"]; return o }
                guard S > 0 else { o.error = "la superficie deve essere maggiore di zero"; return o }
                o.results = [HTRow(label: "Indice necessario", value: HTFormat.num(Q / S, 4) + (vol ? " m³/m²" : " m²/m²"), highlight: true)]
                o.formulas = ["indice = quantità / " + ref]
            case 2:
                guard let I = inp.v("I"), let Q = inp.v("Q") else { o.missing = ["indice e quantità"]; return o }
                guard I > 0 else { o.error = "l'indice deve essere maggiore di zero"; return o }
                o.results = [HTRow(label: "Superficie " + ref + " necessaria", value: m2(Q / I), highlight: true)]
                o.formulas = [ref + " = quantità / indice"]
            default:
                guard let S = inp.v("S"), let I = inp.v("I") else { o.missing = ["superficie di riferimento e indice"]; return o }
                guard S > 0, I >= 0 else { o.error = "superficie e indice non validi"; return o }
                let amm = S * I
                let used = (inp.v("es") ?? 0) + (inp.v("pr") ?? 0)
                o.results = [HTRow(label: (vol ? "Volume" : "Superficie") + " ammesso", value: q(amm), highlight: true),
                             HTRow(label: "Residuo", value: q(amm - used), highlight: true)]
                if amm - used < 0 { o.warnings.append("esistente e progetto superano la capacità ammessa di " + q(used - amm)) }
                o.formulas = ["ammesso = " + ref + " · indice", "residuo = ammesso − esistente − progetto"]
            }
            if let S = inp.v("S") {
                if let rc = inp.v("rc") { o.details.append(HTRow(label: "Superficie coperta massima", value: m2(S * rc / 100))) }
                if let rp = inp.v("rp") { o.details.append(HTRow(label: "Superficie permeabile minima", value: m2(S * rp / 100))) }
            }
            o.assumptions = ["indice riferito a " + (ref == "ST" ? "superficie territoriale" : "superficie fondiaria") + ", come scelto: verificare la definizione nelle NTA",
                             "volume e superfici secondo le definizioni del regolamento edilizio vigente (non sommare categorie sovrapposte)",
                             "nessuna verifica normativa: è solo il prodotto indice × superficie"]
            return o
        })

    // MARK: Standard e parcheggi

    static let stdUnits = ["m² per abitante", "m² ogni 100 m² di superficie", "m² ogni 100 m³ di volume", "m² per m² di superficie"]
    static let standard = HTModule(
        id: "standard", title: "Standard e parcheggi", category: "Urbanistica ed edilizia",
        summary: "Superficie a standard da quantità e coefficiente; posti auto teorici da stallo e corsie.",
        synonyms: ["standard", "parcheggi", "posti auto", "stalli", "dotazioni", "verde", "abitanti", "parcheggio pertinenziale", "1 mq ogni 10 mc"],
        fields: [
            HTField("Q", "Quantità di riferimento", .number("ab., m² o m³"), section: "Standard"),
            HTField("u", "Coefficiente espresso in", .choice(stdUnits), section: "Standard"),
            HTField("k", "Coefficiente", .number(""), section: "Standard"),
            HTField("sw", "Larghezza stallo", .length, initial: "2,50", section: "Parcheggi (teorici)"),
            HTField("sl", "Lunghezza stallo", .length, initial: "5,00", section: "Parcheggi (teorici)"),
            HTField("cor", "Quota di corsie e manovra", .number("%"), initial: "40", section: "Parcheggi (teorici)"),
            HTField("ceil", "Posti arrotondati per eccesso", .toggle, section: "Parcheggi (teorici)")],
        solve: { inp in
            var o = HTOutput()
            guard let Q = inp.v("Q"), let k = inp.v("k") else { o.missing = ["quantità di riferimento e coefficiente"]; return o }
            guard Q >= 0, k >= 0 else { o.error = "valori negativi"; return o }
            let idx = stdUnits.firstIndex(of: inp.c("u")) ?? 0
            let A = (idx == 1 || idx == 2) ? Q / 100 * k : Q * k
            o.results = [HTRow(label: "Superficie a standard", value: m2(A), highlight: true)]
            o.formulas = ["standard = quantità · coefficiente" + ((idx == 1 || idx == 2) ? " / 100" : "")]
            if let w = inp.v("sw"), let l = inp.v("sl"), w > 0, l > 0 {
                let c = min(90, max(0, inp.v("cor") ?? 0))
                let per = w * l / (1 - c / 100)
                let raw = A / per
                let n = inp.f("ceil") ? Double(HTTol.ceil(raw)) : raw
                o.results.append(HTRow(label: "Posti auto teorici", value: inp.f("ceil") ? String(Int(n)) : HTFormat.num(raw, 2), highlight: true))
                o.details = [HTRow(label: "Superficie lorda per posto", value: m2(per) + " (stallo " + m2(w * l) + " + " + HTFormat.num(c, 0) + "% corsie)")]
                o.formulas.append("posti = standard / (stallo / (1 − quota corsie))")
            }
            o.assumptions = ["coefficiente e unità da NTA, regolamento o legge regionale: da verificare", "posti teorici: nessun layout garantito, servono corsie, manovre e posti accessibili reali"]
            return o
        })

    // MARK: Bilancio aree

    static let bilancio = HTModule(
        id: "bilancio", title: "Bilancio delle aree", category: "Urbanistica ed edilizia",
        summary: "Somma delle aree con controllo sul totale del lotto; percentuali per voce.",
        synonyms: ["bilancio", "aree", "superfici", "lotto", "ripartizione", "verde", "strade", "somma superfici", "tabella aree"],
        fields: [
            HTField("rows", "Aree (nome; m²)", .lines("Lotto edificabile; 1200\nStrade; 340\nVerde; 260"), section: "Elenco"),
            HTField("T", "Totale atteso", .number("m²"), help: "Facoltativo: superficie del comparto", section: "Controllo")],
        solve: { inp in
            var o = HTOutput()
            let p = HTLines.parse(inp.t("rows"), numbers: 1)
            o.warnings = p.errors
            guard !p.rows.isEmpty else { o.missing = ["almeno una riga «nome; m²»"]; return o }
            let tot = p.rows.reduce(0) { $0 + $1.values[0] }
            o.results = [HTRow(label: "Totale delle voci", value: m2(tot), highlight: true)]
            o.table = HTTable(title: "Voci", headers: ["Voce", "m²", "%"], rows: p.rows.map { [$0.name, HTFormat.num($0.values[0], 2), tot > 0 ? HTFormat.num(100 * $0.values[0] / tot, 2) + "%" : "—"] },
                              ok: p.rows.map { $0.values[0] >= 0 }, chosen: nil)
            if let T = inp.v("T") {
                let d = T - tot
                o.results.append(HTRow(label: "Differenza dal totale", value: m2(d), highlight: abs(d) > 0.005))
                if abs(d) > 0.005 { o.warnings.append("le voci non tornano con il totale: " + (d > 0 ? "mancano " : "eccedono ") + m2(abs(d))) }
            }
            if p.rows.contains(where: { $0.values[0] < 0 }) { o.warnings.append("ci sono aree negative") }
            o.assumptions = ["le voci non devono sovrapporsi: la somma non lo controlla"]
            return o
        })

    // MARK: RAI

    static let rai = HTModule(
        id: "rai", title: "Rapporti aeroilluminanti", category: "Urbanistica ed edilizia",
        summary: "Illuminazione e aerazione per locale, separate, con superficie mancante e locale massimo.",
        synonyms: ["rai", "aeroilluminante", "illuminazione", "aerazione", "finestre", "1/8", "superficie finestrata", "locali", "luce naturale"],
        fields: [
            HTField("rows", "Locali (nome; pavimento m²; illuminante utile m²; aerante utile m²)", .lines("Soggiorno; 28; 3,6; 3,6\nCamera; 14; 1,5; 1,8"), section: "Locali"),
            HTField("si", "Soglia illuminazione (1/n)", .number("n"), initial: "8", help: "Preset 1/8 da verificare sul regolamento locale", section: "Soglie (da verificare)"),
            HTField("sa", "Soglia aerazione (1/n)", .number("n"), initial: "8", help: "Preset 1/8 da verificare sul regolamento locale", section: "Soglie (da verificare)")],
        solve: { inp in
            var o = HTOutput()
            let p = HTLines.parse(inp.t("rows"), numbers: 3)
            o.warnings = p.errors
            guard let ni = inp.v("si"), let na = inp.v("sa"), ni > 0, na > 0 else { o.missing = ["soglie di illuminazione e aerazione"]; return o }
            guard !p.rows.isEmpty else { o.missing = ["almeno un locale «nome; pavimento; illuminante; aerante»"]; return o }
            var rows: [[String]] = [], ok: [Bool] = []
            var fails = 0
            for r in p.rows {
                let S = r.values[0], il = r.values[1], ae = r.values[2]
                guard S > 0 else { rows.append([r.name, "pavimento nullo", "", "", "", ""]); ok.append(false); fails += 1; continue }
                let ri = il / S, ra = ae / S
                let mi = max(0, S / ni - il), ma = max(0, S / na - ae)
                let good = HTTol.ge(ri, 1 / ni) && HTTol.ge(ra, 1 / na)
                if !good { fails += 1 }
                rows.append([r.name, HTFormat.num(S, 2), "1/" + HTFormat.num(ri > 0 ? 1 / ri : .infinity, 1) + (mi > 0 ? "  manca " + HTFormat.num(mi, 2) : ""),
                             "1/" + HTFormat.num(ra > 0 ? 1 / ra : .infinity, 1) + (ma > 0 ? "  manca " + HTFormat.num(ma, 2) : ""),
                             HTFormat.num(min(il * ni, ae * na), 2), good ? "raggiunge" : "non raggiunge"])
                ok.append(good)
            }
            o.table = HTTable(title: "Per locale (nessuna compensazione tra locali)", headers: ["Locale", "Pav. m²", "Illum.", "Aeraz.", "Pav. max m²", "Soglie"], rows: rows, ok: ok, chosen: nil)
            o.results = [HTRow(label: "Locali che raggiungono le soglie", value: "\(p.rows.count - fails) su \(p.rows.count)", highlight: fails > 0)]
            o.formulas = ["rapporto = superficie utile / superficie di pavimento (illuminazione e aerazione separate)",
                          "mancante = max(0, pavimento / n − superficie utile)", "pavimento massimo = superficie utile · n"]
            o.assumptions = ["superfici utili già al netto di telai, parti non apribili, coefficienti e ostacoli: è il dato da inserire",
                             "soglie 1/8 solo come preset: requisiti, deroghe e casi particolari da regolamento edilizio e norme igienico-sanitarie vigenti",
                             "confronto con la soglia scelta, non attestazione di conformità"]
            return o
        })

    // MARK: Idraulica

    static let idraulica = HTModule(
        id: "idraulica", title: "Acque meteoriche", category: "Urbanistica ed edilizia",
        summary: "Volume di pioggia, portata con il metodo razionale, volume d'accumulo con deflusso limitato.",
        synonyms: ["idraulica", "pioggia", "invarianza", "laminazione", "portata", "metodo razionale", "coefficiente di deflusso", "vasca", "accumulo", "meteoriche"],
        fields: [
            HTField("rows", "Superfici (nome; m²; coefficiente C)", .lines("Tetto; 150; 0,9\nPiazzale; 300; 0,8\nVerde; 200; 0,2"), section: "Superfici"),
            HTField("h", "Altezza di pioggia dell'evento", .number("mm"), section: "Evento (dati del progetto)"),
            HTField("i", "Intensità di pioggia", .number("mm/h"), section: "Evento (dati del progetto)"),
            HTField("d", "Durata dell'evento", .number("min"), section: "Evento (dati del progetto)"),
            HTField("qo", "Portata di scarico ammessa", .number("L/s"), section: "Accumulo")],
        solve: { inp in
            var o = HTOutput()
            let p = HTLines.parse(inp.t("rows"), numbers: 2)
            o.warnings = p.errors
            guard !p.rows.isEmpty else { o.missing = ["almeno una superficie «nome; m²; C»"]; return o }
            if p.rows.contains(where: { $0.values[1] < 0 || $0.values[1] > 1 }) { o.error = "il coefficiente di deflusso va da 0 a 1"; return o }
            let A = p.rows.reduce(0) { $0 + $1.values[0] }
            let AC = p.rows.reduce(0) { $0 + $1.values[0] * $1.values[1] }
            o.results = [HTRow(label: "Superficie totale", value: m2(A)),
                         HTRow(label: "Superficie efficace (Σ A·C)", value: m2(AC)),
                         HTRow(label: "Coefficiente medio", value: A > 0 ? HTFormat.num(AC / A, 3) : "—")]
            if let h = inp.v("h") {
                o.results.append(HTRow(label: "Volume di pioggia", value: HTFormat.m3(AC * h / 1000), highlight: true))
            }
            var qin: Double?
            if let i = inp.v("i") {
                qin = AC * i / 3600
                o.results.append(HTRow(label: "Portata (metodo razionale)", value: HTFormat.num(qin!, 2) + " L/s", highlight: true))
            }
            if let q = qin, let d = inp.v("d"), let qo = inp.v("qo") {
                let v = max(0, (q - qo) * d * 60 / 1000)
                o.results.append(HTRow(label: "Volume d'accumulo", value: HTFormat.m3(v), highlight: true))
                o.details.append(HTRow(label: "Bilancio", value: "(Q entrante − Q uscente) · durata, a intensità costante (passo unico di " + HTFormat.num(d, 0) + " min)"))
                if qo >= q { o.details.append(HTRow(label: "Nota", value: "lo scarico ammesso supera la portata: nessun accumulo per questo evento")) }
            }
            if inp.v("h") == nil && inp.v("i") == nil { o.missing = ["altezza di pioggia (volume) o intensità (portata)"] }
            o.formulas = ["V = Σ(A · C) · h (h in m)", "Q = Σ(A · C) · i / 3600 (L/s con i in mm/h e A in m²)", "V accumulo = (Q in − Q out) · t"]
            o.assumptions = ["coefficienti ed eventi sono dati di progetto: nessun valore universale",
                             "stima di prima approssimazione: non sostituisce la valutazione di compatibilità idraulica né le prescrizioni del gestore o del consorzio"]
            return o
        })

    // MARK: Geometria piana

    static let figure = ["Rettangolo", "Triangolo (base e altezza)", "Triangolo (tre lati)", "Triangolo (due lati e angolo compreso)",
                         "Trapezio", "Cerchio", "Settore circolare", "Poligono da coordinate", "Distanza tra due punti"]
    static let geometria = HTModule(
        id: "geometria", title: "Geometria piana", category: "Geometria e materiali",
        summary: "Aree, perimetri e misure inverse di figure piane e poligoni da coordinate.",
        synonyms: ["area", "perimetro", "rettangolo", "triangolo", "erone", "trapezio", "cerchio", "raggio", "settore", "poligono", "coordinate", "shoelace", "distanza", "diagonale", "pitagora"],
        fields: [
            HTField("fig", "Figura", .choice(figure), section: "Figura"),
            HTField("a", "Lato a / base", .length, section: "Misure", when: ("fig", ["Rettangolo", "Triangolo (base e altezza)", "Triangolo (tre lati)", "Triangolo (due lati e angolo compreso)", "Trapezio"])),
            HTField("b", "Lato b / base minore", .length, section: "Misure", when: ("fig", ["Rettangolo", "Triangolo (tre lati)", "Triangolo (due lati e angolo compreso)", "Trapezio"])),
            HTField("c", "Lato c", .length, section: "Misure", when: ("fig", ["Triangolo (tre lati)"])),
            HTField("h", "Altezza", .length, section: "Misure", when: ("fig", ["Triangolo (base e altezza)", "Trapezio"])),
            HTField("ang", "Angolo compreso / del settore", .number("°"), section: "Misure", when: ("fig", ["Triangolo (due lati e angolo compreso)", "Settore circolare"])),
            HTField("r", "Raggio", .length, section: "Misure", when: ("fig", ["Cerchio", "Settore circolare"])),
            HTField("A", "Area (per il calcolo inverso)", .number("m²"), help: "Rettangolo con un lato, cerchio senza raggio", section: "Misure", when: ("fig", ["Rettangolo", "Cerchio"])),
            HTField("pts", "Punti (x; y in metri, uno per riga)", .lines("0; 0\n12; 0\n12; 8\n0; 8"), section: "Coordinate", when: ("fig", ["Poligono da coordinate", "Distanza tra due punti"])),
            HTField("z3", "Punti in 3D (x; y; z)", .toggle, section: "Coordinate", when: ("fig", ["Distanza tra due punti"]))],
        solve: { inp in geoSolve(inp) })

    static func geoSolve(_ inp: HTInputs) -> HTOutput {
        var o = HTOutput()
        var inp = inp
        if let a = inp.values["ang"] { inp.values["ang"] = a * .pi / 180 }
        let fig = inp.c("fig").isEmpty ? figure[0] : inp.c("fig")
        var d = HTDrawing()
        d.caption = fig
        func done(_ area: Double, _ per: Double?) {
            o.results.insert(HTRow(label: "Area", value: HTFormat.m2(area), highlight: true), at: 0)
            if let p = per { o.results.insert(HTRow(label: "Perimetro", value: HTFormat.m(p), highlight: true), at: 1) }
        }
        switch fig {
        case "Rettangolo":
            var a = inp.v("a"), b = inp.v("b")
            if let A = inp.v("A") {
                if a != nil && b == nil { b = A / a!; o.computed["b"] = b }
                else if b != nil && a == nil { a = A / b!; o.computed["a"] = a }
                else if a != nil && b != nil && !HTTol.eq(a! * b!, A) { o.error = "area e lati incoerenti: togli un dato"; return o }
            }
            guard let x = a, let y = b, x > 0, y > 0 else { o.missing = ["due lati, oppure un lato e l'area"]; return o }
            done(x * y, 2 * (x + y))
            o.results.append(HTRow(label: "Diagonale", value: HTFormat.m(hypot(x, y))))
            d.poly([HTPt(0, 0), HTPt(x, 0), HTPt(x, y), HTPt(0, y)])
            d.line(HTPt(0, 0), HTPt(x, y), .dashed)
            d.dim(HTPt(0, 0), HTPt(x, 0), -18, HTFormat.num(x), hi: o.computed["a"] != nil)
            d.dim(HTPt(x, 0), HTPt(x, y), -18, HTFormat.num(y), hi: o.computed["b"] != nil)
            o.formulas = ["A = a · b", "P = 2 (a + b)", "d = √(a² + b²)"]
        case "Triangolo (base e altezza)":
            guard let b = inp.v("a"), let h = inp.v("h"), b > 0, h > 0 else { o.missing = ["base e altezza"]; return o }
            done(b * h / 2, nil)
            d.poly([HTPt(0, 0), HTPt(b, 0), HTPt(b * 0.35, h)])
            d.line(HTPt(b * 0.35, 0), HTPt(b * 0.35, h), .dashed)
            d.dim(HTPt(0, 0), HTPt(b, 0), -18, HTFormat.num(b))
            d.dim(HTPt(b * 0.35, 0), HTPt(b * 0.35, h), 12, HTFormat.num(h))
            o.formulas = ["A = b · h / 2"]
            o.assumptions = ["per il perimetro servono i tre lati"]
        case "Triangolo (tre lati)":
            guard let a = inp.v("a"), let b = inp.v("b"), let c = inp.v("c") else { o.missing = ["tre lati"]; return o }
            switch HTGeo.heron(a, b, c) {
            case .failure(let e): o.error = e.message; return o
            case .success(let A):
                done(A, a + b + c)
                if A == 0 { o.warnings.append("triangolo degenere: i tre punti sono allineati") }
                // vertici: A(0,0) B(a,0), C da b (lato AC) e c (lato BC)
                let x = (a * a + b * b - c * c) / (2 * a), y = sqrt(max(0, b * b - x * x))
                d.poly([HTPt(0, 0), HTPt(a, 0), HTPt(x, y)])
                d.dim(HTPt(0, 0), HTPt(a, 0), -18, HTFormat.num(a))
                d.dim(HTPt(x, y), HTPt(0, 0), -14, HTFormat.num(b))
                d.dim(HTPt(a, 0), HTPt(x, y), -14, HTFormat.num(c))
                let angA = acos(max(-1, min(1, x / b)))
                o.details = [HTRow(label: "Angolo opposto ad a", value: HTFormat.deg(acos(max(-1, min(1, (b * b + c * c - a * a) / (2 * b * c)))))),
                             HTRow(label: "Angolo tra a e b", value: HTFormat.deg(angA))]
                o.formulas = ["Erone: A = √(s (s−a)(s−b)(s−c)), s = semiperimetro (calcolato in forma stabile)"]
            }
        case "Triangolo (due lati e angolo compreso)":
            guard let a = inp.v("a"), let b = inp.v("b"), let g = inp.v("ang"), a > 0, b > 0 else { o.missing = ["due lati e l'angolo tra loro"]; return o }
            guard g > 0, g < .pi else { o.error = "l'angolo compreso dev'essere tra 0° e 180°"; return o }
            let c = sqrt(a * a + b * b - 2 * a * b * cos(g))
            done(a * b * sin(g) / 2, a + b + c)
            o.details = [HTRow(label: "Terzo lato", value: HTFormat.m(c), highlight: true)]
            d.poly([HTPt(0, 0), HTPt(a, 0), HTPt(b * cos(g), b * sin(g))])
            d.dim(HTPt(0, 0), HTPt(a, 0), -18, HTFormat.num(a))
            d.dim(HTPt(b * cos(g), b * sin(g)), HTPt(0, 0), -14, HTFormat.num(b))
            o.formulas = ["A = a · b · sin γ / 2", "c = √(a² + b² − 2ab cos γ)"]
            o.assumptions = ["con due lati e un angolo non compreso (caso LLA) le soluzioni possono essere due: qui serve l'angolo tra i lati"]
        case "Trapezio":
            guard let B = inp.v("a"), let b = inp.v("b"), let h = inp.v("h"), B > 0, b >= 0, h > 0 else { o.missing = ["basi e altezza"]; return o }
            done((B + b) / 2 * h, nil)
            let off = (B - b) / 2
            d.poly([HTPt(0, 0), HTPt(B, 0), HTPt(off + b, h), HTPt(off, h)])
            d.dim(HTPt(0, 0), HTPt(B, 0), -18, HTFormat.num(B))
            d.dim(HTPt(off, h), HTPt(off + b, h), 14, HTFormat.num(b))
            o.details = [HTRow(label: "Lati obliqui (se isoscele)", value: HTFormat.m(hypot(off, h)))]
            o.formulas = ["A = (B + b) · h / 2"]
        case "Cerchio":
            var r = inp.v("r")
            if r == nil, let A = inp.v("A") { guard A > 0 else { o.error = "area non valida"; return o }; r = sqrt(A / .pi); o.computed["r"] = r }
            guard let R = r, R > 0 else { o.missing = ["raggio oppure area"]; return o }
            done(.pi * R * R, 2 * .pi * R)
            o.results.append(HTRow(label: "Diametro", value: HTFormat.m(2 * R), highlight: o.computed["r"] != nil))
            d.poly((0..<72).map { HTPt(R * cos(Double($0) * .pi / 36), R * sin(Double($0) * .pi / 36)) })
            d.dim(HTPt(0, 0), HTPt(R, 0), 12, HTFormat.num(R), hi: o.computed["r"] != nil)
            o.formulas = ["A = π r²", "P = 2 π r", "r = √(A / π)"]
        case "Settore circolare":
            guard let R = inp.v("r"), let g = inp.v("ang"), R > 0, g > 0 else { o.missing = ["raggio e angolo"]; return o }
            done(g / 2 * R * R, 2 * R + g * R)
            o.details = [HTRow(label: "Arco", value: HTFormat.m(g * R)), HTRow(label: "Corda", value: HTFormat.m(2 * R * sin(g / 2)))]
            d.poly([HTPt(0, 0)] + (0...36).map { HTPt(R * cos(g * Double($0) / 36), R * sin(g * Double($0) / 36)) })
            d.dim(HTPt(0, 0), HTPt(R, 0), -14, HTFormat.num(R))
            o.formulas = ["A = θ r² / 2 (θ in radianti)", "arco = θ r"]
        case "Distanza tra due punti":
            let three = inp.f("z3")
            let p = HTLines.parse(inp.t("pts"), numbers: three ? 3 : 2, named: false)
            o.warnings = p.errors
            guard p.rows.count == 2 else { o.missing = ["esattamente due punti"]; return o }
            let a = p.rows[0].values, b = p.rows[1].values
            let dz = three ? b[2] - a[2] : 0
            let dist = sqrt(pow(b[0] - a[0], 2) + pow(b[1] - a[1], 2) + dz * dz)
            o.results = [HTRow(label: "Distanza", value: HTFormat.m(dist), highlight: true),
                         HTRow(label: "Distanza in pianta", value: HTFormat.m(hypot(b[0] - a[0], b[1] - a[1])))]
            if three { o.results.append(HTRow(label: "Dislivello", value: HTFormat.m(dz))) }
            d.line(HTPt(a[0], a[1]), HTPt(b[0], b[1]), .strong)
            d.dim(HTPt(a[0], a[1]), HTPt(b[0], b[1]), 14, HTFormat.num(hypot(b[0] - a[0], b[1] - a[1])))
            o.formulas = ["d = √(Δx² + Δy² + Δz²)"]
        default:
            let p = HTLines.parse(inp.t("pts"), numbers: 2, named: false)
            o.warnings = p.errors
            let pts = p.rows.map { HTPt($0.values[0], $0.values[1]) }
            guard pts.count >= 3 else { o.missing = ["almeno tre punti «x; y»"]; return o }
            if HTGeo.selfIntersects(pts) { o.error = "il poligono si autointerseca: l'area non è definita in modo univoco"; d.poly(pts, closed: true, .accent); o.drawings = [d]; return o }
            let s = HTGeo.shoelace(pts)
            done(abs(s), HTGeo.perimeter(pts))
            o.details = [HTRow(label: "Verso dei vertici", value: s >= 0 ? "antiorario" : "orario")]
            d.poly(pts)
            for (i, q) in pts.enumerated() { d.label(q, "\(i + 1)", small: true) }
            o.formulas = ["A = ½ |Σ (x_i · y_{i+1} − x_{i+1} · y_i)| (formula di Gauss)"]
        }
        o.drawings = [d]
        return o
    }

    // MARK: Solidi

    static let solidiTipi = ["Prisma o parallelepipedo", "Cilindro", "Cono", "Tronco di cono", "Piramide"]
    static let solidi = HTModule(
        id: "solidi", title: "Volumi dei solidi", category: "Geometria e materiali",
        summary: "Volumi e superfici di prismi, cilindri, coni, tronchi e piramidi; altezza dal volume.",
        synonyms: ["volume", "solido", "prisma", "parallelepipedo", "cilindro", "cono", "tronco di cono", "piramide", "scavo", "getto", "serbatoio", "metri cubi"],
        fields: [
            HTField("tipo", "Solido", .choice(solidiTipi), section: "Solido"),
            HTField("Ab", "Area di base", .number("m²"), help: "Per prisma e piramide", section: "Misure", when: ("tipo", ["Prisma o parallelepipedo", "Piramide"])),
            HTField("R", "Raggio (di base)", .length, section: "Misure", when: ("tipo", ["Cilindro", "Cono", "Tronco di cono"])),
            HTField("r2", "Raggio superiore", .length, section: "Misure", when: ("tipo", ["Tronco di cono"])),
            HTField("h", "Altezza", .length, section: "Misure"),
            HTField("V", "Volume (per ricavare l'altezza)", .number("m³"), section: "Misure")],
        solve: { inp in
            var o = HTOutput()
            let t = inp.c("tipo").isEmpty ? solidiTipi[0] : inp.c("tipo")
            // volume per unità di altezza
            var perH: Double?
            var lateral: ((Double) -> Double)?
            switch t {
            case "Cilindro": if let r = inp.v("R") { perH = .pi * r * r; lateral = { h in 2 * .pi * r * h } }
            case "Cono": if let r = inp.v("R") { perH = .pi * r * r / 3; lateral = { h in .pi * r * hypot(r, h) } }
            case "Tronco di cono":
                if let R = inp.v("R"), let r = inp.v("r2") { perH = .pi * (R * R + R * r + r * r) / 3; lateral = { h in .pi * (R + r) * hypot(R - r, h) } }
            case "Piramide": if let a = inp.v("Ab") { perH = a / 3 }
            default: if let a = inp.v("Ab") { perH = a }
            }
            guard let k = perH, k > 0 else { o.missing = ["misure della base"]; return o }
            var h = inp.v("h")
            if let V = inp.v("V") {
                if h == nil { h = V / k; o.computed["h"] = h }
                else if !HTTol.eq(V, k * h!) { o.error = "volume e altezza incoerenti: togli un dato"; return o }
            }
            guard let H = h, H > 0 else { o.missing = ["altezza oppure volume"]; return o }
            o.results = [HTRow(label: "Volume", value: HTFormat.m3(k * H), highlight: inp.v("V") == nil),
                         HTRow(label: "Altezza", value: HTFormat.m(H), highlight: o.computed["h"] != nil)]
            if let l = lateral { o.details = [HTRow(label: "Superficie laterale", value: HTFormat.m2(l(H)))] }
            if t == "Cono", let r = inp.v("R") { o.details.append(HTRow(label: "Apotema", value: HTFormat.m(hypot(r, H)))) }
            o.formulas = ["prisma V = Ab · h", "cilindro V = π r² h", "cono V = π r² h / 3", "tronco V = π h (R² + R r + r²) / 3", "piramide V = Ab · h / 3"]
            return o
        })

    // MARK: Materiali

    static let densita = ["2500|Calcestruzzo armato", "2400|Calcestruzzo", "1800|Laterizio pieno", "7850|Acciaio", "450|Abete", "470|Legno lamellare",
                          "1700|Ghiaia", "1600|Sabbia", "1000|Acqua", "35|XPS", "20|EPS", "100|Lana di roccia"]
    static let materiali = HTModule(
        id: "materiali", title: "Materiali e quantità", category: "Geometria e materiali",
        summary: "Volume, massa, peso, sfrido, confezioni e costo di un materiale.",
        synonyms: ["materiali", "massa", "peso", "densita", "peso specifico", "sfrido", "confezioni", "sacchi", "quantita", "costo", "calcestruzzo", "massetto", "isolante"],
        fields: [
            HTField("A", "Superficie", .number("m²"), section: "Quantità"),
            HTField("s", "Spessore", .length, unit: "cm", section: "Quantità"),
            HTField("V", "Volume (se già noto)", .number("m³"), section: "Quantità"),
            HTField("rho", "Densità", .number("kg/m³"), help: "Valori tipici indicativi: usa quello della scheda tecnica", section: "Materiale", presets: densita),
            HTField("base", "Quantità ordinata in", .choice(["m²", "m³", "kg"]), section: "Ordine"),
            HTField("w", "Sfrido", .number("%"), initial: "5", section: "Ordine"),
            HTField("pack", "Contenuto della confezione", .number("nella stessa unità"), section: "Ordine"),
            HTField("pu", "Prezzo unitario", .number("€ per unità"), section: "Ordine")],
        solve: { inp in
            var o = HTOutput()
            var V = inp.v("V")
            if V == nil, let A = inp.v("A"), let s = inp.v("s") { V = A * s; o.computed["V"] = V }
            if let v = V, let A = inp.v("A"), let s = inp.v("s"), inp.v("V") != nil, !HTTol.eq(v, A * s) { o.warnings.append("il volume scritto non coincide con superficie × spessore: vale il volume scritto") }
            guard V != nil || inp.v("A") != nil else { o.missing = ["superficie e spessore, oppure volume"]; return o }
            let base = inp.c("base").isEmpty ? "m²" : inp.c("base")
            if let v = V {
                o.results.append(HTRow(label: "Volume", value: HTFormat.m3(v), highlight: inp.v("V") == nil))
                if let r = inp.v("rho") {
                    o.results.append(HTRow(label: "Massa", value: HTFormat.num(v * r, 1) + " kg", highlight: true))
                    o.results.append(HTRow(label: "Peso (forza)", value: HTFormat.num(v * r * 9.80665 / 1000, 2) + " kN"))
                }
            }
            var q: Double?
            switch base {
            case "m³": q = V
            case "kg": if let v = V, let r = inp.v("rho") { q = v * r }
            default: q = inp.v("A")
            }
            if let q0 = q {
                let r = HTRoofs.quantity(area: q0, waste: inp.v("w") ?? 0, pack: inp.v("pack"))
                o.results.append(HTRow(label: "Quantità con sfrido", value: HTFormat.num(r.gross, 2) + " " + base, highlight: true))
                if let p = r.packs { o.results.append(HTRow(label: "Confezioni", value: String(p), highlight: true)) }
                if let pu = inp.v("pu") {
                    let units = r.packs.map { Double($0) * (inp.v("pack") ?? 1) } ?? r.gross
                    o.results.append(HTRow(label: "Costo", value: HTMoney.text(HTMoney.dec(units) * HTMoney.dec(pu)), highlight: true))
                    if r.packs != nil { o.details.append(HTRow(label: "Costo", value: "calcolato sulle confezioni intere")) }
                }
            } else {
                o.missing.append("per ordinare in " + base + " serve " + (base == "kg" ? "la densità" : "il volume"))
            }
            o.formulas = ["V = superficie · spessore", "massa = V · densità", "peso = massa · 9,80665 m/s²", "quantità = netto · (1 + sfrido)", "confezioni = ⌈quantità / contenuto⌉"]
            o.assumptions = ["densità indicative, da sostituire con quella della scheda tecnica del prodotto (nessuna certificazione)", "costo: arrotondamento al centesimo sul totale"]
            return o
        })

    // MARK: Economia

    static let ecoModi = ["IVA da imponibile", "Scorporo IVA dal lordo", "Sconti successivi", "Variazione percentuale", "Valore prima della variazione", "Costo unitario"]
    static let economia = HTModule(
        id: "economia", title: "IVA, sconti e costi", category: "Economia",
        summary: "IVA e scorporo, sconti in cascata, variazioni percentuali e costi unitari, al centesimo.",
        synonyms: ["iva", "scorporo", "imponibile", "lordo", "sconto", "ribasso", "percentuale", "variazione", "costo al metro", "euro al mq", "prezzo", "preventivo"],
        fields: [
            HTField("modo", "Calcolo", .choice(ecoModi), section: "Calcolo"),
            HTField("x", "Importo", .number("€"), section: "Dati", when: ("modo", ["IVA da imponibile", "Scorporo IVA dal lordo", "Sconti successivi", "Costo unitario"])),
            HTField("al", "Aliquota IVA", .number("%"), initial: "22", section: "Dati", presets: ["22", "10", "5", "4"], when: ("modo", ["IVA da imponibile", "Scorporo IVA dal lordo"])),
            HTField("sc", "Sconti (es. 10+20)", .lines("10+20"), section: "Dati", when: ("modo", ["Sconti successivi"])),
            HTField("v0", "Valore iniziale", .number(""), section: "Dati", when: ("modo", ["Variazione percentuale"])),
            HTField("v1", "Valore finale", .number(""), section: "Dati", when: ("modo", ["Variazione percentuale", "Valore prima della variazione"])),
            HTField("p", "Variazione", .number("%"), section: "Dati", when: ("modo", ["Valore prima della variazione"])),
            HTField("q", "Quantità", .number(""), section: "Dati", when: ("modo", ["Costo unitario"])),
            HTField("u", "Unità", .choice(["m²", "m³", "m (ml)", "pezzo"]), section: "Dati", when: ("modo", ["Costo unitario"]))],
        solve: { inp in
            var o = HTOutput()
            let modo = ecoModi.firstIndex(of: inp.c("modo")) ?? 0
            func D(_ k: String) -> Decimal? { return inp.v(k).map { HTMoney.dec($0) } }
            switch modo {
            case 0, 1:
                guard let x = D("x"), let a = D("al") else { o.missing = ["importo e aliquota"]; return o }
                guard a >= 0 else { o.error = "aliquota negativa"; return o }
                let imp = modo == 0 ? HTMoney.round(x) : HTMoney.round(x / (1 + a / 100))
                let lordo = modo == 0 ? HTMoney.round(imp * (1 + a / 100)) : HTMoney.round(x)
                let iva = lordo - imp
                o.results = [HTRow(label: "Imponibile", value: HTMoney.text(imp), highlight: modo == 1),
                             HTRow(label: "IVA " + HTFormat.num(inp.v("al") ?? 0, 0) + "%", value: HTMoney.text(iva), highlight: true),
                             HTRow(label: "Totale", value: HTMoney.text(lordo), highlight: modo == 0)]
                o.formulas = modo == 0 ? ["IVA = imponibile · aliquota", "totale = imponibile + IVA"] : ["imponibile = lordo / (1 + aliquota)", "IVA = lordo − imponibile"]
                o.assumptions = ["arrotondamento commerciale al centesimo; IVA come differenza, così la somma torna esatta", "nessuna valutazione fiscale: aliquota e regime da verificare"]
            case 2:
                guard let x = D("x") else { o.missing = ["importo"]; return o }
                let parts = inp.t("sc").components(separatedBy: CharacterSet(charactersIn: "+;\n")).map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
                var cur = x, list: [String] = []
                for p in parts {
                    guard let s = HTMoney.parse(p.replacingOccurrences(of: "%", with: "")), s >= 0, s <= 100 else { o.error = "sconto non valido: «" + p + "»"; return o }
                    cur = cur * (1 - s / 100); list.append(p.replacingOccurrences(of: "%", with: "") + "%")
                }
                let fin = HTMoney.round(cur)
                o.results = [HTRow(label: "Importo scontato", value: HTMoney.text(fin), highlight: true),
                             HTRow(label: "Sconto complessivo", value: HTMoney.text(HTMoney.round(x) - fin) + (x != 0 ? " (" + HTFormat.num(NSDecimalNumber(decimal: (x - cur) / x * 100).doubleValue, 4) + "%)" : ""))]
                o.formulas = ["sconti in cascata: importo · (1 − s1) · (1 − s2) …, non sommati"]
                o.details = [HTRow(label: "Sconti applicati", value: list.isEmpty ? "nessuno" : list.joined(separator: " + "))]
            case 3:
                guard let a = inp.v("v0"), let b = inp.v("v1") else { o.missing = ["valore iniziale e finale"]; return o }
                guard a != 0 else { o.error = "variazione percentuale non definita con valore iniziale zero"; return o }
                o.results = [HTRow(label: "Variazione", value: HTFormat.num((b - a) / abs(a) * 100, 4) + "%", highlight: true),
                             HTRow(label: "Differenza", value: HTFormat.num(b - a, 2))]
                o.formulas = ["variazione = (finale − iniziale) / |iniziale|"]
            case 4:
                guard let b = inp.v("v1"), let p = inp.v("p") else { o.missing = ["valore finale e variazione"]; return o }
                guard p > -100 else { o.error = "con una variazione di −100% o meno il valore di partenza non è determinabile"; return o }
                o.results = [HTRow(label: "Valore di partenza", value: HTFormat.num(b / (1 + p / 100), 4), highlight: true)]
                o.formulas = ["iniziale = finale / (1 + variazione)"]
            default:
                guard let x = D("x"), let q = inp.v("q") else { o.missing = ["importo e quantità"]; return o }
                guard q > 0 else { o.error = "la quantità dev'essere maggiore di zero"; return o }
                let u = inp.c("u").isEmpty ? "m²" : inp.c("u")
                o.results = [HTRow(label: "Costo unitario", value: HTMoney.text(x / HTMoney.dec(q)) + " / " + u, highlight: true)]
                o.formulas = ["costo unitario = importo / quantità"]
            }
            return o
        })

    // MARK: Riparto

    static let riparto = HTModule(
        id: "riparto", title: "Riparto per millesimi", category: "Economia",
        summary: "Divide una spesa per quote con denominatore dichiarato; i centesimi tornano sempre.",
        synonyms: ["millesimi", "riparto", "condominio", "quote", "ripartizione spese", "tabella millesimale"],
        fields: [
            HTField("T", "Importo da ripartire", .number("€"), section: "Dati"),
            HTField("den", "Denominatore", .number(""), initial: "1000", section: "Dati"),
            HTField("rows", "Quote (nome; millesimi)", .lines("Interno 1; 250\nInterno 2; 333,33\nInterno 3; 416,67"), section: "Quote")],
        solve: { inp in
            var o = HTOutput()
            let p = HTLines.parse(inp.t("rows"), numbers: 1)
            o.warnings = p.errors
            guard let T = inp.v("T"), let den = inp.v("den") else { o.missing = ["importo e denominatore"]; return o }
            guard !p.rows.isEmpty else { o.missing = ["almeno una quota «nome; millesimi»"]; return o }
            let shares = p.rows.map { HTMoney.dec($0.values[0]) }
            guard let r = HTMoney.split(total: HTMoney.round(HTMoney.dec(T)), shares: shares, denominator: HTMoney.dec(den)) else {
                o.error = "quote non valide: negative o con somma oltre il denominatore"; return o
            }
            let sum = p.rows.reduce(0) { $0 + $1.values[0] }
            o.table = HTTable(title: "Riparto", headers: ["Quota", "Millesimi", "Importo"], rows: zip(p.rows, r.parts).map { [$0.0.name, HTFormat.num($0.0.values[0], 3), HTMoney.text($0.1)] },
                              ok: p.rows.map { _ in true }, chosen: nil)
            o.results = [HTRow(label: "Ripartito", value: HTMoney.text(r.parts.reduce(0, +)), highlight: true),
                         HTRow(label: "Millesimi assegnati", value: HTFormat.num(sum, 3) + " su " + HTFormat.num(den, 3))]
            if r.unassigned != 0 { o.warnings.append("quote inferiori al denominatore: restano da attribuire " + HTMoney.text(r.unassigned)) }
            o.assumptions = ["ogni quota troncata al centesimo; i centesimi residui alle quote con il resto più alto, a parità nell'ordine dell'elenco"]
            return o
        })

    // MARK: Scale di stampa

    static let scaleStd: [Double] = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 25000]
    static let stampaModi = ["Da misura reale a misura su carta", "Da misura su carta a misura reale", "Scala per far stare il disegno nel foglio"]
    static let stampa = HTModule(
        id: "stampa", title: "Scale di stampa", category: "Grafica e stampa",
        summary: "Misure su carta e reali a 1:N, scala per far stare un disegno nel foglio, scala grafica.",
        synonyms: ["scala", "1:100", "1:50", "stampa", "plotter", "formato", "a1", "a0", "foglio", "impaginare", "scala grafica", "autocad", "layout"],
        fields: [
            HTField("modo", "Calcolo", .choice(stampaModi), section: "Calcolo"),
            HTField("N", "Scala 1:", .number(""), initial: "100", section: "Dati", presets: ["20", "50", "100", "200", "500", "1000", "2000"], when: ("modo", ["Da misura reale a misura su carta", "Da misura su carta a misura reale"])),
            HTField("Lr", "Misura reale", .length, section: "Dati", when: ("modo", ["Da misura reale a misura su carta"])),
            HTField("Lc", "Misura su carta", .number("mm"), section: "Dati", when: ("modo", ["Da misura su carta a misura reale"])),
            HTField("W", "Ingombro reale: larghezza", .length, section: "Dati", when: ("modo", ["Scala per far stare il disegno nel foglio"])),
            HTField("H", "Ingombro reale: altezza", .length, section: "Dati", when: ("modo", ["Scala per far stare il disegno nel foglio"])),
            HTField("fmt", "Foglio", .choice(HTPixels.formats.map { $0.name }), section: "Dati", when: ("modo", ["Scala per far stare il disegno nel foglio"])),
            HTField("mar", "Margine per lato (con cartiglio)", .number("mm"), initial: "15", section: "Dati", when: ("modo", ["Scala per far stare il disegno nel foglio"]))],
        solve: { inp in
            var o = HTOutput()
            let modo = stampaModi.firstIndex(of: inp.c("modo")) ?? 0
            switch modo {
            case 0, 1:
                guard let N = inp.v("N"), N > 0 else { o.missing = ["scala"]; return o }
                if modo == 0 {
                    guard let L = inp.v("Lr") else { o.missing = ["misura reale"]; return o }
                    o.results = [HTRow(label: "Su carta", value: HTFormat.num(L * 1000 / N, 2) + " mm", highlight: true)]
                } else {
                    guard let c = inp.v("Lc") else { o.missing = ["misura su carta"]; return o }
                    o.results = [HTRow(label: "Misura reale", value: HTFormat.m(c * N / 1000), highlight: true)]
                }
                o.formulas = ["carta (mm) = reale (m) · 1000 / N", "reale (m) = carta (mm) · N / 1000"]
                o.drawings = [scaleBar(N)]
            default:
                guard let W = inp.v("W"), let H = inp.v("H"), W > 0, H > 0 else { o.missing = ["larghezza e altezza reali"]; return o }
                let f = HTPixels.formats.first { $0.name == inp.c("fmt") } ?? HTPixels.formats[1]
                let m = inp.v("mar") ?? 0
                var opts: [(String, Double, Double, Double)] = []   // orientamento, Nmin, utile W, utile H
                for (name, fw, fh) in [("verticale", f.w * 10, f.h * 10), ("orizzontale", f.h * 10, f.w * 10)] {
                    let uw = fw - 2 * m, uh = fh - 2 * m
                    guard uw > 0, uh > 0 else { continue }
                    opts.append((name, max(W * 1000 / uw, H * 1000 / uh), uw, uh))
                }
                guard let best = opts.min(by: { $0.1 < $1.1 }) else { o.error = "margini più grandi del foglio"; return o }
                let std = scaleStd.first { HTTol.ge($0, best.1) }
                o.results = [HTRow(label: "Denominatore minimo", value: "1:" + HTFormat.num(best.1, 1) + " (" + best.0 + ")"),
                             HTRow(label: "Scala standard", value: std.map { "1:" + HTFormat.num($0, 0) } ?? "oltre 1:25000", highlight: true)]
                o.table = HTTable(title: "Orientamenti", headers: ["Foglio", "Area utile mm", "1:N minimo", "Scala"],
                                  rows: opts.map { x -> [String] in [f.name + " " + x.0, HTFormat.num(x.2, 0) + " × " + HTFormat.num(x.3, 0), HTFormat.num(x.1, 1), ""] },
                                  ok: opts.map { _ in true }, chosen: opts.firstIndex { $0.0 == best.0 })
                for i in 0..<opts.count { o.table?.rows[i][3] = scaleStd.first { HTTol.ge($0, opts[i].1) }.map { "1:" + HTFormat.num($0, 0) } ?? "—" }
                o.formulas = ["N min = max(L reale mm / L utile, H reale mm / H utile)", "si sceglie la prima scala standard ≥ N min"]
                o.assumptions = ["formato UNI EN ISO 216; margini uguali sui quattro lati", "AutoCAD con disegno in metri: nel layout 1 mm sulla carta = N/1000 unità (il comando /scala lo spiega)"]
                if let s = std { o.drawings = [scaleBar(s)] }
            }
            return o
        })

    /// Scala grafica in millimetri di carta (si esporta in PDF e DXF).
    static func scaleBar(_ N: Double) -> HTDrawing {
        var d = HTDrawing()
        d.caption = "Scala grafica 1:" + HTFormat.num(N, 0) + " (misure su carta in mm)"
        let steps: [Double] = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000]
        let unit = steps.first { $0 * 1000 / N >= 10 } ?? 1000      // tacca di almeno 10 mm
        let mm = unit * 1000 / N
        for i in 0..<5 {
            let x = Double(i) * mm
            d.poly([HTPt(x, 0), HTPt(x + mm, 0), HTPt(x + mm, 3), HTPt(x, 3)], closed: true, i % 2 == 0 ? .strong : .thin, fill: i % 2 == 0)
            d.label(HTPt(x, 4), HTFormat.num(unit * Double(i), unit < 1 ? 1 : 0), small: true)
        }
        d.label(HTPt(5 * mm, 4), HTFormat.num(unit * 5, unit < 1 ? 1 : 0) + " m", small: true)
        return d
    }

    // MARK: Colori

    static let colori = HTModule(
        id: "colori", title: "Colori", category: "Grafica e stampa",
        summary: "HEX, RGB, HSL e HSV in tutte le direzioni; CMYK solo come approssimazione dichiarata.",
        synonyms: ["colore", "colori", "hex", "rgb", "hsl", "hsv", "cmyk", "esadecimale", "palette", "ral"],
        fields: [
            HTField("hex", "HEX", .lines("#D85A30"), section: "Colore (scrivi in uno dei modi)"),
            HTField("r", "R", .number("0–255"), section: "Colore (scrivi in uno dei modi)"),
            HTField("g", "G", .number("0–255"), section: "Colore (scrivi in uno dei modi)"),
            HTField("b", "B", .number("0–255"), section: "Colore (scrivi in uno dei modi)"),
            HTField("h", "Tonalità (HSL)", .number("°"), section: "Colore (scrivi in uno dei modi)"),
            HTField("s", "Saturazione (HSL)", .number("%"), section: "Colore (scrivi in uno dei modi)"),
            HTField("l", "Luminosità (HSL)", .number("%"), section: "Colore (scrivi in uno dei modi)")],
        solve: { inp in
            var o = HTOutput()
            var c: HTColors.RGB?
            let hx = inp.t("hex").trimmingCharacters(in: .whitespacesAndNewlines)
            if let r = inp.v("r"), let g = inp.v("g"), let b = inp.v("b") {
                guard [r, g, b].allSatisfy({ $0 >= 0 && $0 <= 255 }) else { o.error = "R, G e B vanno da 0 a 255"; return o }
                c = HTColors.RGB(r: r, g: g, b: b)
            } else if let h = inp.v("h"), let s = inp.v("s"), let l = inp.v("l") {
                guard s >= 0, s <= 100, l >= 0, l <= 100 else { o.error = "saturazione e luminosità vanno da 0 a 100"; return o }
                c = HTColors.fromHSL(h, s, l)
            } else if !hx.isEmpty {
                guard let x = HTColors.hex(hx) else { o.error = "HEX non valido: scrivi #RRGGBB o #RGB"; return o }
                c = x
            }
            guard let col = c else { o.missing = ["un colore in HEX, RGB o HSL"]; return o }
            let (h, s, l) = HTColors.hsl(col), (_, sv, v) = HTColors.hsv(col), (cc, m, y, k) = HTColors.naiveCMYK(col)
            o.results = [HTRow(label: "HEX", value: HTColors.hexText(col), highlight: true),
                         HTRow(label: "RGB", value: "\(Int(col.r.rounded())), \(Int(col.g.rounded())), \(Int(col.b.rounded()))", highlight: true),
                         HTRow(label: "HSL", value: HTFormat.num(h, 0) + "°, " + HTFormat.num(s, 0) + "%, " + HTFormat.num(l, 0) + "%"),
                         HTRow(label: "HSV", value: HTFormat.num(h, 0) + "°, " + HTFormat.num(sv, 0) + "%, " + HTFormat.num(v, 0) + "%"),
                         HTRow(label: "CMYK approssimato", value: [cc, m, y, k].map { HTFormat.num($0, 0) }.joined(separator: ", ") + " %")]
            o.warnings = ["CMYK calcolato senza profilo ICC: solo indicativo, non usarlo per la stampa", "nessuna corrispondenza RAL o Pantone garantita"]
            var d = HTDrawing()
            d.caption = "Campione (sRGB)"
            d.swatch = [col.r / 255, col.g / 255, col.b / 255]
            o.drawings = [d]
            return o
        })

    // MARK: Date

    static let dateModi = ["Giorni tra due date", "Data più (o meno) N giorni"]
    static let date = HTModule(
        id: "date", title: "Date e scadenze", category: "PDF, immagini e utilità",
        summary: "Giorni solari e lavorativi tra date, scadenze a N giorni, con festività italiane e aggiuntive.",
        synonyms: ["date", "giorni", "scadenza", "lavorativi", "festivi", "calendario", "termine", "giorni solari", "pasqua", "festivita"],
        fields: [
            HTField("modo", "Calcolo", .choice(dateModi), section: "Calcolo"),
            HTField("d1", "Data di partenza", .date, section: "Date"),
            HTField("d2", "Data di arrivo", .date, section: "Date", when: ("modo", ["Giorni tra due date"])),
            HTField("n", "Giorni da aggiungere (negativi per togliere)", .number("giorni"), section: "Date", when: ("modo", ["Data più (o meno) N giorni"])),
            HTField("tipo", "Giorni", .choice(["Solari", "Lavorativi"]), section: "Regole"),
            HTField("sab", "Il sabato è lavorativo", .toggle, section: "Regole"),
            HTField("fest", "Altre festività (gg/mm, una per riga)", .lines("27/04"), help: "Es. il patrono: da indicare", section: "Regole")],
        solve: { inp in
            var o = HTOutput()
            let extra = inp.t("fest").components(separatedBy: .newlines).map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
            let work = inp.c("tipo") == "Lavorativi"
            let sat = inp.f("sab")
            guard let t1 = inp.v("d1") else { o.missing = ["data di partenza"]; return o }
            let a = Date(timeIntervalSince1970: t1)
            if inp.c("modo") == dateModi[1] {
                guard let n0 = inp.v("n") else { o.missing = ["numero di giorni"]; return o }
                guard n0 == n0.rounded(), abs(n0) <= 36500 else { o.error = "serve un numero intero di giorni (al massimo 100 anni)"; return o }
                let n = Int(n0)
                let r = work ? HTDates.addWorkdays(a, n, extra: extra, saturday: sat) : HTDates.cal.date(byAdding: .day, value: n, to: a)!
                o.results = [HTRow(label: "Data", value: HTDates.text(r.timeIntervalSince1970), highlight: true)]
                if !work && !HTDates.isWorkday(r, extra: extra, saturday: sat) { o.warnings.append("la data cade in un giorno non lavorativo") }
            } else {
                guard let t2 = inp.v("d2") else { o.missing = ["data di arrivo"]; return o }
                let b = Date(timeIntervalSince1970: t2)
                let solar = HTDates.cal.dateComponents([.day], from: HTDates.cal.startOfDay(for: a), to: HTDates.cal.startOfDay(for: b)).day ?? 0
                let wd = HTDates.workdays(from: a, to: b, extra: extra, saturday: sat)
                o.results = [HTRow(label: "Giorni solari", value: String(solar), highlight: !work), HTRow(label: "Giorni lavorativi", value: String(wd), highlight: work)]
                o.details = [HTRow(label: "Dal", value: HTDates.text(t1)), HTRow(label: "Al", value: HTDates.text(t2))]
            }
            o.assumptions = ["calendario gregoriano, fuso Europe/Rome", "conteggio con il giorno di partenza escluso e quello di arrivo incluso",
                             "festività nazionali italiane (con Lunedì dell'Angelo e, dal 2026, San Francesco) più quelle indicate; il patrono va scritto a mano",
                             "non è il calcolo di un termine legale o processuale: quelli hanno regole proprie (sospensioni, proroghe, sabato)"]
            return o
        })

    // MARK: Conversioni

    static let convUnits: [String: [(String, Double)]] = [
        "Lunghezza": [("mm", 0.001), ("cm", 0.01), ("m", 1), ("km", 1000), ("pollici", 0.0254), ("piedi", 0.3048)],
        "Superficie": [("mm²", 1e-6), ("cm²", 1e-4), ("m²", 1), ("ettari", 1e4), ("km²", 1e6), ("piedi²", 0.09290304)],
        "Volume": [("cm³", 1e-6), ("litri", 0.001), ("m³", 1), ("piedi³", 0.028316846592)],
        "Angolo": [("gradi", .pi / 180), ("radianti", 1), ("gon", .pi / 200)]]
    static let convKinds = ["Lunghezza", "Superficie", "Volume", "Angolo"]
    static let conversioni = HTModule(
        id: "conversioni", title: "Conversioni", category: "PDF, immagini e utilità",
        summary: "Lunghezze, superfici, volumi e angoli in tutte le unità.",
        synonyms: ["conversione", "converti", "unita", "pollici", "piedi", "ettari", "litri", "radianti", "gon", "mq", "mc"],
        fields: [
            HTField("k", "Grandezza", .choice(convKinds), section: "Conversione"),
            HTField("x", "Valore", .number(""), section: "Conversione"),
            HTField("u", "Unità del valore", .choice(["mm", "cm", "m", "km", "pollici", "piedi", "mm²", "cm²", "m²", "ettari", "km²", "piedi²", "cm³", "litri", "m³", "piedi³", "gradi", "radianti", "gon"]), section: "Conversione")],
        solve: { inp in
            var o = HTOutput()
            let k = inp.c("k").isEmpty ? "Lunghezza" : inp.c("k")
            guard let x = inp.v("x") else { o.missing = ["valore"]; return o }
            let list = convUnits[k] ?? []
            guard let f = list.first(where: { $0.0 == inp.c("u") })?.1 else { o.error = "l'unità «" + inp.c("u") + "» non è una " + k.lowercased(); return o }
            let si = x * f
            o.results = list.map { HTRow(label: $0.0, value: HTFormat.num(si / $0.1, max(3, HTFormat.precision)), highlight: $0.0 == inp.c("u")) }
            return o
        })
}
