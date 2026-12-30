import Foundation

// Int(x) di Swift chiude l'app se x è infinito, non è un numero o è troppo grande (PDF con misure assurde, un campo riempito per sbaglio).
// Queste due versioni, valide in tutto Hyper+, si fermano a un limite invece di chiudere tutto.
extension Int {
    init(_ v: Double) { self = v.isNaN ? 0 : Int(exactly: Swift.max(-9e15, Swift.min(9e15, v)).rounded(.towardZero)) ?? 0 }
    init(_ v: CGFloat) { self.init(Double(v)) }
}
extension Int64 { init(_ v: Double) { self = Int64(Int(v)) } }

// HYPER+ TOOLS · motore di calcolo puro (solo Foundation, nessuna interfaccia).
// Unità interne SI: metri, radianti, metri quadri/cubi. Gli arrotondamenti si fanno solo nel testo mostrato,
// tranne i conteggi interi (alzate, tratte, pixel, confezioni) dove il criterio è dichiarato.
// Tolleranza numerica: relativa 1e-9 sui confronti con le soglie (vedi HTTol): serve a non contare
// come superamento l'errore di rappresentazione (3/0,15 = 20,000000000000004 → 20 alzate, non 21),
// e resta molto sotto qualsiasi grandezza misurabile in edilizia (1 nm su 1 m).

let HTEngineVersion = "Hyper+ Tools motore 1.0"

// MARK: - Errori e tolleranze

struct HTError: Error, Equatable {
    let message: String
    init(_ m: String) { message = m }
}

enum HTTol {
    static let rel = 1e-9
    /// Intero superiore che non scatta per errori di rappresentazione.
    static func ceil(_ x: Double) -> Int {
        return Int(Foundation.ceil(x - rel * max(1, abs(x))))
    }
    static func floor(_ x: Double) -> Int {
        return Int(Foundation.floor(x + rel * max(1, abs(x))))
    }
    static func le(_ a: Double, _ b: Double) -> Bool { return a <= b + rel * max(1, abs(b)) }
    static func ge(_ a: Double, _ b: Double) -> Bool { return a >= b - rel * max(1, abs(b)) }
    static func eq(_ a: Double, _ b: Double, _ r: Double = 1e-6) -> Bool { return abs(a - b) <= r * max(1, abs(a), abs(b)) }
}

// MARK: - Lettura dei numeri

enum HTParsed: Equatable {
    case empty
    case value(Double)
    case invalid(String)

    var value: Double? { if case .value(let v) = self { return v }; return nil }
}

enum HTNum {
    /// Valore massimo accettato in un campo (evita overflow e input privi di senso).
    static let maxMagnitude = 1e9

    /// Numero con virgola o punto decimale. Rifiuta separatori delle migliaia (ambigui), lettere, NaN e infiniti.
    static func parse(_ raw: String) -> HTParsed {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if s.isEmpty { return .empty }
        if s.hasPrefix("+") { s.removeFirst() }
        var neg = false
        if s.hasPrefix("-") || s.hasPrefix("\u{2212}") { neg = true; s.removeFirst() }
        if s.isEmpty { return .invalid("manca il numero") }
        let seps = s.filter { $0 == "," || $0 == "." }.count
        if s.contains(",") && s.contains(".") { return .invalid("separatori misti: usa solo la virgola (o il punto) per i decimali, senza migliaia") }
        if seps > 1 { return .invalid("più di un separatore: scrivi i decimali con una sola virgola, senza migliaia") }
        guard s.allSatisfy({ $0.isASCII && ($0.isNumber || $0 == "," || $0 == ".") }) else { return .invalid("non è un numero") }
        if s == "," || s == "." { return .invalid("non è un numero") }
        guard let v = Double(s.replacingOccurrences(of: ",", with: ".")), v.isFinite else { return .invalid("non è un numero") }
        if v > maxMagnitude { return .invalid("valore troppo grande") }
        return .value(neg ? -v : v)
    }

    /// Lunghezza: il suffisso mm/cm/m scritto nel campo prevale sull'unità scelta. Risultato in metri.
    static func length(_ raw: String, factor: Double) -> HTParsed {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if s.isEmpty { return .empty }
        var f = factor
        for (suf, k) in [("mm", 0.001), ("cm", 0.01), ("m", 1.0)] where s.hasSuffix(suf) {
            f = k
            s = String(s.dropLast(suf.count)).trimmingCharacters(in: .whitespaces)
            break
        }
        switch parse(s) {
        case .value(let v): return .value(v * f)
        case .empty: return .invalid("manca il numero")
        case .invalid(let m): return .invalid(m)
        }
    }

    /// Pendenza: "8%" o "30°" (anche "30 gradi"); senza simbolo vale l'unità scelta. Risultato: angolo in radianti.
    static func slope(_ raw: String, percentDefault: Bool) -> HTParsed {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if s.isEmpty { return .empty }
        var pct = percentDefault
        if s.hasSuffix("%") { pct = true; s = String(s.dropLast()) }
        else if s.hasSuffix("°") { pct = false; s = String(s.dropLast()) }
        else if s.hasSuffix("gradi") { pct = false; s = String(s.dropLast(5)) }
        guard let v = parse(s.trimmingCharacters(in: .whitespaces)).value else {
            if case .invalid(let m) = parse(s.trimmingCharacters(in: .whitespaces)) { return .invalid(m) }
            return .invalid("manca il numero")
        }
        if pct { return .value(atan(v / 100)) }
        guard abs(v) <= 90 else { return .invalid("angolo oltre 90°") }
        return .value(v * .pi / 180)
    }
}

// MARK: - Formato italiano

enum HTFormat {
    /// Decimali mostrati (impostabili dall'interfaccia, 0…6).
    static var precision = 3

    static func num(_ v: Double, _ d: Int? = nil) -> String {
        guard v.isFinite else { return v.isNaN ? "—" : (v > 0 ? "∞" : "−∞") }
        let dd = max(0, min(8, d ?? precision))
        var s = String(format: "%.\(dd)f", v)
        if s.hasPrefix("-") {
            if Double(s) == 0 { s.removeFirst() } else { s = "\u{2212}" + String(s.dropFirst()) }
        }
        return s.replacingOccurrences(of: ".", with: ",")
    }

    static func int(_ v: Int) -> String {
        let s = String(abs(v))
        var out = ""
        for (i, c) in s.reversed().enumerated() {
            if i > 0 && i % 3 == 0 { out.append("\u{202F}") }
            out.append(c)
        }
        return (v < 0 ? "\u{2212}" : "") + String(out.reversed())
    }

    static func m(_ v: Double) -> String { return num(v) + " m" }
    static func cm(_ v: Double) -> String { return num(v * 100, max(0, precision - 1)) + " cm" }
    static func m2(_ v: Double) -> String { return num(v, max(2, precision - 1)) + " m²" }
    static func m3(_ v: Double) -> String { return num(v, max(2, precision - 1)) + " m³" }
    static func deg(_ rad: Double) -> String { return num(rad * 180 / .pi, max(2, precision)) + "°" }
    static func pct(_ rad: Double) -> String {
        if abs(abs(rad) - .pi / 2) < 1e-12 { return "verticale" }
        return num(100 * tan(rad), max(2, precision)) + "%"
    }
}

// MARK: - Schemi (modello del disegno, in metri; il disegno vero è in HyperToolsDrawing)

struct HTPt: Equatable { var x: Double; var y: Double; init(_ x: Double, _ y: Double) { self.x = x; self.y = y } }

enum HTStroke { case thin, strong, dashed, accent, faint, solid }   // solid: campitura piena

struct HTPoly { var pts: [HTPt]; var closed: Bool; var stroke: HTStroke; var fill: Bool }
/// Quota: da a a b, spostata di `offset` punti tipografici (positivo a sinistra del verso a→b).
struct HTDim { var a: HTPt; var b: HTPt; var offset: Double; var text: String; var highlight: Bool }
struct HTLabel { var at: HTPt; var text: String; var highlight: Bool; var small: Bool }
struct HTArc { var center: HTPt; var radiusPt: Double; var from: Double; var to: Double; var text: String; var highlight: Bool }

/// Campione di una palette: colore sRGB 0…1 (nil = "altri colori"), quota di superficie 0…1, scritta.
struct HTChip { var rgb: [Double]?; var share: Double; var text: String }

struct HTDrawing {
    var caption: String = ""
    var polys: [HTPoly] = []
    var dims: [HTDim] = []
    var labels: [HTLabel] = []
    var arcs: [HTArc] = []
    var swatch: [Double]? = nil      // campione di colore (r, g, b 0…1) disegnato al posto della geometria
    var palette: [HTChip] = []       // palette con le quote di superficie, disegnata al posto della geometria

    mutating func line(_ a: HTPt, _ b: HTPt, _ s: HTStroke = .thin) { polys.append(HTPoly(pts: [a, b], closed: false, stroke: s, fill: false)) }
    mutating func poly(_ p: [HTPt], closed: Bool = true, _ s: HTStroke = .strong, fill: Bool = false) {
        polys.append(HTPoly(pts: p, closed: closed, stroke: s, fill: fill))
    }
    mutating func dim(_ a: HTPt, _ b: HTPt, _ off: Double, _ t: String, hi: Bool = false) {
        dims.append(HTDim(a: a, b: b, offset: off, text: t, highlight: hi))
    }
    mutating func label(_ p: HTPt, _ t: String, hi: Bool = false, small: Bool = false) {
        labels.append(HTLabel(at: p, text: t, highlight: hi, small: small))
    }
}

// MARK: - Pendenze

struct HTSlope: Equatable {
    var H: Double        // dislivello (con segno: negativo = discesa)
    var L: Double        // proiezione orizzontale (≥ 0)
    var S: Double        // lunghezza inclinata
    var theta: Double    // angolo in radianti, −π/2…π/2
    var vertical: Bool { return abs(abs(theta) - .pi / 2) < 1e-12 }
    var percent: Double? { return vertical ? nil : 100 * tan(theta) }
}

enum HTSlopes {
    /// Risolve con due dati indipendenti tra dislivello, orizzontale, inclinata e angolo.
    /// Con più di due dati usa i primi due (nell'ordine H, L, S, angolo) e controlla che gli altri siano coerenti.
    static func solve(H: Double?, L: Double?, S: Double?, theta: Double?) -> Result<HTSlope, HTError> {
        let given = [H != nil, L != nil, S != nil, theta != nil].filter { $0 }.count
        if given < 2 { return .failure(HTError("servono due dati tra dislivello, lunghezza orizzontale, lunghezza inclinata e pendenza")) }
        if let l = L, l < 0 { return .failure(HTError("la lunghezza orizzontale non può essere negativa")) }
        if let s = S, s < 0 { return .failure(HTError("la lunghezza inclinata non può essere negativa")) }
        var r: Result<HTSlope, HTError>
        if let h = H, let l = L { r = fromHL(h, l) }
        else if let h = H, let s = S { r = fromHS(h, s) }
        else if let h = H, let t = theta { r = fromHT(h, t) }
        else if let l = L, let s = S { r = fromLS(l, s) }
        else if let l = L, let t = theta { r = fromLT(l, t) }
        else { r = fromST(S!, theta!) }
        guard case .success(let v) = r, given > 2 else { return r }
        var bad: [String] = []
        if let h = H, !HTTol.eq(h, v.H) { bad.append("dislivello") }
        if let l = L, !HTTol.eq(l, v.L) { bad.append("orizzontale") }
        if let s = S, !HTTol.eq(s, v.S) { bad.append("inclinata") }
        if let t = theta, !HTTol.eq(t, v.theta, 1e-7) { bad.append("pendenza") }
        if !bad.isEmpty { return .failure(HTError("dati incoerenti tra loro (" + bad.joined(separator: ", ") + "): sblocca uno dei valori")) }
        return r
    }

    static func fromHL(_ h: Double, _ l: Double) -> Result<HTSlope, HTError> {
        if l == 0 && h == 0 { return .failure(HTError("dislivello e lunghezza entrambi nulli: caso degenere")) }
        return .success(HTSlope(H: h, L: l, S: hypot(h, l), theta: atan2(h, l)))
    }
    static func fromHS(_ h: Double, _ s: Double) -> Result<HTSlope, HTError> {
        if s == 0 { return .failure(HTError("lunghezza inclinata nulla: caso degenere")) }
        if !HTTol.ge(s, abs(h)) { return .failure(HTError("la lunghezza inclinata dev'essere almeno pari al dislivello")) }
        let l = sqrt(max(0, s * s - h * h))
        return .success(HTSlope(H: h, L: l, S: s, theta: atan2(h, l)))
    }
    static func fromLS(_ l: Double, _ s: Double) -> Result<HTSlope, HTError> {
        if s == 0 { return .failure(HTError("lunghezza inclinata nulla: caso degenere")) }
        if !HTTol.ge(s, l) { return .failure(HTError("la lunghezza inclinata dev'essere almeno pari all'orizzontale")) }
        let h = sqrt(max(0, s * s - l * l))   // si assume salita
        return .success(HTSlope(H: h, L: l, S: s, theta: atan2(h, l)))
    }
    static func fromHT(_ h: Double, _ t: Double) -> Result<HTSlope, HTError> {
        if t == 0 { return h == 0 ? .failure(HTError("dislivello nullo e pendenza nulla: lunghezza indeterminata")) : .failure(HTError("con pendenza nulla non si supera un dislivello")) }
        if h == 0 { return .success(HTSlope(H: 0, L: 0, S: 0, theta: t)) }
        if (h > 0) != (t > 0) { return .failure(HTError("dislivello e pendenza hanno segno opposto (salita/discesa)")) }
        if abs(abs(t) - .pi / 2) < 1e-12 { return .success(HTSlope(H: h, L: 0, S: abs(h), theta: t)) }
        let l = h / tan(t)
        return .success(HTSlope(H: h, L: l, S: hypot(h, l), theta: t))
    }
    static func fromLT(_ l: Double, _ t: Double) -> Result<HTSlope, HTError> {
        if abs(abs(t) - .pi / 2) < 1e-12 { return .failure(HTError("pendenza verticale: con la sola orizzontale il dislivello è indeterminato")) }
        let h = l * tan(t)
        return .success(HTSlope(H: h, L: l, S: l / cos(t), theta: t))
    }
    static func fromST(_ s: Double, _ t: Double) -> Result<HTSlope, HTError> {
        return .success(HTSlope(H: s * sin(t), L: abs(s * cos(t)), S: s, theta: t))
    }
}

// MARK: - Scale

struct HTStairLimits {
    var aMin: Double? = nil, aMax: Double? = nil
    var pMin: Double? = nil, pMax: Double? = nil
    var bMin: Double? = nil, bMax: Double? = nil
    var bTarget: Double = 0.63
}

struct HTStairOption {
    var n: Int            // alzate
    var a: Double         // alzata
    var p: Double         // pedata
    var treads: Int       // pedate
    var L: Double         // sviluppo orizzontale (rampe + pianerottoli intermedi)
    var issues: [String]
    var ok: Bool { return issues.isEmpty }
    var blondel: Double { return 2 * a + p }
    var pitch: Double { return atan2(a, p) }
}

struct HTStairResult {
    var mode: String
    var chosen: HTStairOption?
    var options: [HTStairOption]
    var flights: [Int]          // alzate per rampa
    var warnings: [String]
}

enum HTStairs {
    /// Distribuzione intera delle alzate tra le rampe: le prime prendono l'alzata in più.
    static func distribute(_ n: Int, flights k: Int) -> [Int] {
        let k = max(1, min(k, n))
        return (0..<k).map { n / k + ($0 < n % k ? 1 : 0) }
    }

    /// Convenzione: ogni rampa arriva a un pianerottolo o al piano, che fa da ultima pedata → pedate = alzate − rampe.
    static func option(H: Double, n: Int, p: Double, flights k: Int, landing r: Double, lim: HTStairLimits) -> HTStairOption {
        let a = H / Double(n)
        let fl = distribute(n, flights: k)
        let treads = n - fl.count
        let L = Double(treads) * p + Double(fl.count - 1) * r
        var iss: [String] = []
        if let x = lim.aMax, !HTTol.le(a, x) { iss.append("alzata oltre il massimo") }
        if let x = lim.aMin, !HTTol.ge(a, x) { iss.append("alzata sotto il minimo") }
        if let x = lim.pMax, !HTTol.le(p, x) { iss.append("pedata oltre il massimo") }
        if let x = lim.pMin, !HTTol.ge(p, x) { iss.append("pedata sotto il minimo") }
        if let x = lim.bMax, !HTTol.le(2 * a + p, x) { iss.append("2a+p oltre il massimo") }
        if let x = lim.bMin, !HTTol.ge(2 * a + p, x) { iss.append("2a+p sotto il minimo") }
        if p <= 0 { iss.append("pedata nulla o negativa") }
        if fl.contains(where: { $0 < 2 }) { iss.append("rampa con meno di due alzate") }
        return HTStairOption(n: n, a: a, p: p, treads: treads, L: L, issues: iss)
    }

    /// n dato → n; altrimenti sviluppo L → elenco; altrimenti alzata massima → minimo numero di alzate.
    static func solve(H: Double, n: Int?, p: Double?, L: Double?, flights: Int, landing: Double, lim: HTStairLimits) -> Result<HTStairResult, HTError> {
        guard H > 0 else { return .failure(HTError("il dislivello dev'essere maggiore di zero")) }
        guard H <= 100 else { return .failure(HTError("dislivello oltre 100 m: controlla le unità")) }
        let k = max(1, flights)
        if landing < 0 { return .failure(HTError("pianerottolo negativo")) }
        guard k <= 20 else { return .failure(HTError("al massimo 20 rampe")) }
        if let n = n, n > 1000 { return .failure(HTError("oltre 1000 alzate: controlla le unità")) }
        if let am = lim.aMax, am > 0, H / am > 1000 { return .failure(HTError("oltre 1000 alzate: controlla le unità")) }
        if let am = lim.aMin, am > 0, H / am > 5000 { return .failure(HTError("alzata minima troppo piccola: controlla le unità")) }
        var warn: [String] = []
        func pedata(_ n: Int) -> Double {
            if let p = p { return p }
            return lim.bTarget - 2 * H / Double(n)
        }
        if let n = n {
            guard n >= 2 else { return .failure(HTError("servono almeno 2 alzate")) }
            guard n >= 2 * k else { return .failure(HTError("troppe rampe per \(n) alzate")) }
            var pp = pedata(n)
            if p == nil, let L = L {
                let t = n - k
                pp = (L - Double(k - 1) * landing) / Double(t)
            }
            let ch = option(H: H, n: n, p: pp, flights: k, landing: landing, lim: lim)
            let alts = [n - 1, n + 1].filter { $0 >= 2 * k }.map { option(H: H, n: $0, p: (p == nil && L != nil) ? (L! - Double(k - 1) * landing) / Double($0 - k) : pedata($0), flights: k, landing: landing, lim: lim) }
            return .success(HTStairResult(mode: "numero di alzate dato", chosen: ch, options: [ch] + alts, flights: distribute(n, flights: k), warnings: warn))
        }
        if let L = L {
            guard L > 0 else { return .failure(HTError("lo sviluppo dev'essere maggiore di zero")) }
            let aMaxScan = lim.aMax ?? 0.25, aMinScan = lim.aMin ?? 0.08
            let lo = max(2 * k, HTTol.ceil(H / aMaxScan) - 2)
            let hi = min(lo + 80, max(lo, HTTol.floor(H / aMinScan) + 2))
            var opts: [HTStairOption] = []
            for n in lo...hi where n - k > 0 {
                let pp = p ?? (L - Double(k - 1) * landing) / Double(n - k)
                opts.append(option(H: H, n: n, p: pp, flights: k, landing: landing, lim: lim))
            }
            if p != nil { warn.append("pedata fissata: lo sviluppo risulta dalle alzate e non coincide necessariamente con quello dato") }
            let sorted = opts.sorted { x, y in
                if x.ok != y.ok { return x.ok }
                return abs(x.blondel - lim.bTarget) < abs(y.blondel - lim.bTarget)
            }
            if !sorted.contains(where: { $0.ok }) {
                if let pMin = lim.pMin, let aMax = lim.aMax {
                    let nMin = max(2 * k, HTTol.ceil(H / aMax))
                    let need = Double(nMin - k) * pMin + Double(k - 1) * landing
                    if need > L { warn.append("sviluppo insufficiente: con questi limiti servono almeno " + HTFormat.m(need)) }
                }
                warn.append("nessuna combinazione rispetta tutti i limiti: le alternative mostrano cosa non va")
            }
            let ch = sorted.first(where: { $0.ok })
            return .success(HTStairResult(mode: "sviluppo dato: tutte le combinazioni", chosen: ch, options: sorted, flights: distribute(ch?.n ?? sorted.first?.n ?? 2, flights: k), warnings: warn))
        }
        if let aMax = lim.aMax {
            guard aMax > 0 else { return .failure(HTError("alzata massima non valida")) }
            let n0 = max(2 * k, HTTol.ceil(H / aMax))
            let opts = (n0...(n0 + 3)).map { option(H: H, n: $0, p: pedata($0), flights: k, landing: landing, lim: lim) }
            let ch = opts[0]
            var all = opts
            if n0 - 1 >= 2 * k { all.append(option(H: H, n: n0 - 1, p: pedata(n0 - 1), flights: k, landing: landing, lim: lim)) }
            return .success(HTStairResult(mode: "alzata massima: numero minimo di alzate", chosen: ch, options: all, flights: distribute(n0, flights: k), warnings: warn))
        }
        return .failure(HTError("oltre al dislivello serve: numero di alzate, oppure alzata massima, oppure sviluppo orizzontale"))
    }
}

// MARK: - Rampe

struct HTRamp {
    var slope: HTSlope
    var runs: Int              // tratte
    var runLength: Double      // proiezione orizzontale di ogni tratta
    var intermediates: Int     // ripiani intermedi
    var develop: Double        // sviluppo complessivo in pianta (tratte + ripiani)
    var footprintX: Double
    var footprintY: Double
}

enum HTRamps {
    enum Config: String { case straight = "rettilinea", ell = "a L", u = "a U" }

    static func solve(slope: HTSlope, lMax: Double?, basisSloped: Bool, landing r: Double, terminals: Int, terminal rt: Double,
                      width w: Double, config: Config) -> Result<HTRamp, HTError> {
        guard slope.L > 0 else { return .failure(HTError("rampa senza sviluppo orizzontale")) }
        guard r >= 0, rt >= 0, w >= 0 else { return .failure(HTError("ripiani e larghezza non possono essere negativi")) }
        var n = 1
        if let m = lMax {
            guard m > 0 else { return .failure(HTError("lunghezza massima della tratta non valida")) }
            let q = (basisSloped ? slope.S : slope.L) / m
            guard q <= 200 else { return .failure(HTError("oltre 200 tratte: controlla le unità")) }
            n = max(1, HTTol.ceil(q))
        }
        let run = slope.L / Double(n)
        let dev = slope.L + Double(n - 1) * r + Double(terminals) * rt
        var fx = dev, fy = w
        switch config {
        case .straight: break
        case .u:
            // tratte affiancate che cambiano verso; i ripiani intermedi stanno alle testate
            fx = run + (n > 1 ? r : 0) + Double(terminals) * rt
            fy = Double(n) * w
        case .ell:
            let first = Double((n + 1) / 2) * run + Double(max(0, (n + 1) / 2 - 1)) * r
            let second = Double(n / 2) * run + Double(max(0, n / 2 - 1)) * r
            fx = first + w + (terminals > 0 ? rt : 0)
            fy = (n > 1 ? second + w : w) + (terminals > 1 ? rt : 0)
        }
        return .success(HTRamp(slope: slope, runs: n, runLength: run, intermediates: n - 1, develop: dev, footprintX: fx, footprintY: fy))
    }
}

// MARK: - Tetti

struct HTFalda {
    var name: String
    var theta: Double
    var proj: Double        // proiezione orizzontale tra appoggio e colmo (o tra i due appoggi)
    var overhang: Double    // sporto orizzontale di gronda
    var length: Double      // lunghezza inclinata appoggio → colmo
    var total: Double       // lunghezza inclinata compreso lo sporto
    var edgeZ: Double       // quota del bordo esterno di gronda
    var area: Double        // superficie inclinata compresi gli sporti
}

struct HTRoof {
    var kind: String
    var faldas: [HTFalda]
    var ridgeZ: Double
    var ridgeX: Double?     // posizione del colmo dal lato 1 (in pianta)
    var ridgeLength: Double
    var hipLength: Double?
    var eavesLength: Double
    var area: Double { return faldas.reduce(0) { $0 + $1.area } }
    var notes: [String]
}

enum HTRoofs {
    static func k(_ t: Double) -> Double { return sqrt(1 + t * t) }

    static func mono(W: Double, D: Double, z1: Double, t: Double, oLow: Double, oHigh: Double, oSide: Double) -> Result<HTRoof, HTError> {
        guard W > 0, D > 0 else { return .failure(HTError("larghezza e lunghezza devono essere maggiori di zero")) }
        guard t > 0 else { return .failure(HTError("pendenza nulla: non è una falda")) }
        guard oLow >= 0, oHigh >= 0, oSide >= 0 else { return .failure(HTError("sporti negativi")) }
        let H = W * t
        let f = HTFalda(name: "Falda", theta: atan(t), proj: W, overhang: oLow, length: W * k(t), total: (W + oLow + oHigh) * k(t),
                        edgeZ: z1 - oLow * t, area: (W + oLow + oHigh) * (D + 2 * oSide) * k(t))
        return .success(HTRoof(kind: "monofalda", faldas: [f], ridgeZ: z1 + H, ridgeX: nil, ridgeLength: D + 2 * oSide,
                               hipLength: nil, eavesLength: D + 2 * oSide,
                               notes: ["quota alta all'appoggio " + HTFormat.m(z1 + H) + ", al bordo alto " + HTFormat.m(z1 + (W + oHigh) * t)]))
    }

    /// Due falde con pendenze note e gronde (appoggi) alle quote z1, z2: x = (z2 − z1 + W·t2)/(t1 + t2).
    static func gable(W: Double, D: Double, z1: Double, z2: Double, t1: Double, t2: Double, o1: Double, o2: Double, oSide: Double) -> Result<HTRoof, HTError> {
        guard W > 0, D > 0 else { return .failure(HTError("larghezza e lunghezza devono essere maggiori di zero")) }
        guard t1 > 0, t2 > 0 else { return .failure(HTError("le pendenze devono essere maggiori di zero")) }
        let x = (z2 - z1 + W * t2) / (t1 + t2)
        guard x > 0, x < W else { return .failure(HTError("con queste quote e pendenze il colmo cade fuori dalla pianta (x = " + HTFormat.m(x) + ")")) }
        return .success(build(W: W, D: D, z1: z1, z2: z2, x: x, t1: t1, t2: t2, o1: o1, o2: o2, oSide: oSide, kind: "due falde"))
    }

    /// Due falde con colmo imposto alla quota zc e alla distanza x dal lato 1: t1 = (zc − z1)/x, t2 = (zc − z2)/(W − x).
    static func gableRidge(W: Double, D: Double, z1: Double, z2: Double, zc: Double, x: Double, o1: Double, o2: Double, oSide: Double) -> Result<HTRoof, HTError> {
        guard W > 0, D > 0 else { return .failure(HTError("larghezza e lunghezza devono essere maggiori di zero")) }
        guard x > 0, x < W else { return .failure(HTError("il colmo dev'essere dentro la pianta (0 < x < larghezza)")) }
        guard zc > z1, zc > z2 else { return .failure(HTError("il colmo dev'essere più alto di entrambe le gronde")) }
        let t1 = (zc - z1) / x, t2 = (zc - z2) / (W - x)
        return .success(build(W: W, D: D, z1: z1, z2: z2, x: x, t1: t1, t2: t2, o1: o1, o2: o2, oSide: oSide, kind: "due falde, colmo imposto"))
    }

    private static func build(W: Double, D: Double, z1: Double, z2: Double, x: Double, t1: Double, t2: Double, o1: Double, o2: Double, oSide: Double, kind: String) -> HTRoof {
        let Dt = D + 2 * oSide
        let zc = z1 + x * t1
        let f1 = HTFalda(name: "Falda 1", theta: atan(t1), proj: x, overhang: o1, length: x * k(t1), total: (x + o1) * k(t1),
                         edgeZ: z1 - o1 * t1, area: (x + o1) * Dt * k(t1))
        let f2 = HTFalda(name: "Falda 2", theta: atan(t2), proj: W - x, overhang: o2, length: (W - x) * k(t2), total: (W - x + o2) * k(t2),
                         edgeZ: z2 - o2 * t2, area: (W - x + o2) * Dt * k(t2))
        return HTRoof(kind: kind, faldas: [f1, f2], ridgeZ: zc, ridgeX: x, ridgeLength: Dt, hipLength: nil, eavesLength: 2 * Dt, notes: [])
    }

    /// Padiglione su pianta rettangolare, gronde alla stessa quota e pendenza uniforme. Gli sporti uniformi allargano
    /// il contorno di gronda: colmo, displuvi e superfici si calcolano su quel contorno; l'altezza del colmo sugli appoggi.
    static func hip(W: Double, D: Double, z: Double, t: Double, o: Double) -> Result<HTRoof, HTError> {
        guard W > 0, D > 0 else { return .failure(HTError("larghezza e lunghezza devono essere maggiori di zero")) }
        guard t > 0 else { return .failure(HTError("la pendenza dev'essere maggiore di zero")) }
        guard o >= 0 else { return .failure(HTError("sporto negativo")) }
        let mn = min(W, D), mx = max(W, D)
        let gMin = mn + 2 * o, gMax = mx + 2 * o
        let H = mn * t / 2
        let ridge = mx - mn
        let m = gMin / 2, Hg = m * t
        let hipLen = sqrt(2 * m * m + Hg * Hg)
        let kk = k(t)
        let trap = (gMax + ridge) / 2 * (gMin / 2) * kk
        let tri = gMin * (gMin / 2) / 2 * kk
        let fl = [
            HTFalda(name: "Falda lunga 1", theta: atan(t), proj: mn / 2, overhang: o, length: mn / 2 * kk, total: m * kk, edgeZ: z - o * t, area: trap),
            HTFalda(name: "Falda lunga 2", theta: atan(t), proj: mn / 2, overhang: o, length: mn / 2 * kk, total: m * kk, edgeZ: z - o * t, area: trap),
            HTFalda(name: "Testata 1", theta: atan(t), proj: mn / 2, overhang: o, length: mn / 2 * kk, total: m * kk, edgeZ: z - o * t, area: tri),
            HTFalda(name: "Testata 2", theta: atan(t), proj: mn / 2, overhang: o, length: mn / 2 * kk, total: m * kk, edgeZ: z - o * t, area: tri)]
        var notes = ["displuvio misurato dal vertice del contorno di gronda all'estremo del colmo"]
        if ridge == 0 { notes.append("pianta quadrata: padiglione a piramide, colmo nullo") }
        return .success(HTRoof(kind: "padiglione", faldas: fl, ridgeZ: z + H, ridgeX: nil, ridgeLength: ridge, hipLength: hipLen,
                               eavesLength: 2 * (gMin + gMax), notes: notes))
    }

    /// Mansarda simmetrica: per lato un tratto basso (proiezione w1, pendenza tLow) e uno alto fino al colmo (tUp).
    static func mansard(W: Double, D: Double, z: Double, w1: Double, tLow: Double, tUp: Double, o: Double, oSide: Double) -> Result<HTRoof, HTError> {
        guard W > 0, D > 0 else { return .failure(HTError("larghezza e lunghezza devono essere maggiori di zero")) }
        let w2 = W / 2 - w1
        guard w1 > 0, w2 > 0 else { return .failure(HTError("la proiezione del tratto basso dev'essere tra 0 e metà larghezza")) }
        guard tLow > 0, tUp > 0 else { return .failure(HTError("le pendenze devono essere maggiori di zero")) }
        let Dt = D + 2 * oSide
        let low = HTFalda(name: "Tratto basso", theta: atan(tLow), proj: w1, overhang: o, length: w1 * k(tLow), total: (w1 + o) * k(tLow),
                          edgeZ: z - o * tLow, area: (w1 + o) * Dt * k(tLow))
        let up = HTFalda(name: "Tratto alto", theta: atan(tUp), proj: w2, overhang: 0, length: w2 * k(tUp), total: w2 * k(tUp),
                         edgeZ: z + w1 * tLow, area: w2 * Dt * k(tUp))
        let H = w1 * tLow + w2 * tUp
        var notes = ["quota del cambio di pendenza " + HTFormat.m(z + w1 * tLow), "superfici per un lato; il tetto ne ha due uguali"]
        if tUp >= tLow { notes.append("il tratto alto non è meno pendente di quello basso: verificare che sia voluto") }
        var l2 = low; l2.name = "Tratto basso (lato 2)"
        var u2 = up; u2.name = "Tratto alto (lato 2)"
        return .success(HTRoof(kind: "mansarda", faldas: [low, up, l2, u2], ridgeZ: z + H, ridgeX: W / 2, ridgeLength: Dt, hipLength: nil,
                               eavesLength: 2 * Dt, notes: notes))
    }

    /// Quantità con sfrido e confezioni intere.
    static func quantity(area: Double, waste: Double, pack: Double?) -> (gross: Double, packs: Int?) {
        let g = area * (1 + waste / 100)
        guard let p = pack, p > 0 else { return (g, nil) }
        return (g, HTTol.ceil(g / p))
    }
}

// MARK: - Sottotetti

struct HTAttic {
    var sectionArea: Double
    var meanHeight: Double
    var volume: Double
    var widthAbove: Double
    var surfaceAbove: Double
    var floorArea: Double
}

enum HTAttics {
    /// Sezione interna lineare a tratti: punti (x, altezza netta) da sinistra a destra.
    /// Sopra la soglia q conta la parte con h ≥ q (o h > q se `strict`): conta solo sui tratti orizzontali.
    static func solve(profile: [HTPt], depth D: Double, threshold q: Double?, strict: Bool) -> Result<HTAttic, HTError> {
        guard profile.count >= 2 else { return .failure(HTError("profilo incompleto")) }
        guard D > 0 else { return .failure(HTError("la profondità dev'essere maggiore di zero")) }
        for i in 1..<profile.count where profile[i].x < profile[i - 1].x { return .failure(HTError("punti del profilo non in ordine")) }
        if profile.contains(where: { $0.y < 0 }) { return .failure(HTError("altezze negative")) }
        let W = profile.last!.x - profile.first!.x
        guard W > 0 else { return .failure(HTError("larghezza nulla")) }
        var area = 0.0, above = 0.0
        for i in 1..<profile.count {
            let a = profile[i - 1], b = profile[i]
            let dx = b.x - a.x
            area += dx * (a.y + b.y) / 2
            guard let q = q else { continue }
            if a.y == b.y {
                if strict ? a.y > q : a.y >= q { above += dx }
            } else {
                let lo = min(a.y, b.y), hi = max(a.y, b.y)
                if q <= lo { above += dx }
                else if q < hi { above += dx * (hi - q) / (hi - lo) }
            }
        }
        return .success(HTAttic(sectionArea: area, meanHeight: area / W, volume: area * D, widthAbove: above,
                                surfaceAbove: above * D, floorArea: W * D))
    }

    static func gable(W: Double, hgL: Double, hgR: Double, hc: Double, xc: Double) -> Result<[HTPt], HTError> {
        guard W > 0 else { return .failure(HTError("la larghezza interna dev'essere maggiore di zero")) }
        guard xc >= 0, xc <= W else { return .failure(HTError("il colmo dev'essere dentro la larghezza")) }
        guard hc >= hgL, hc >= hgR else { return .failure(HTError("il colmo non può essere più basso delle gronde")) }
        var p = [HTPt(0, hgL)]
        if xc > 0 && xc < W { p.append(HTPt(xc, hc)) }
        if xc == 0 { p = [HTPt(0, hc)] }
        p.append(HTPt(W, xc == W ? hc : hgR))
        return .success(p)
    }
}

// MARK: - Pixel e risoluzione

enum HTPixels {
    static let cmPerInch = 2.54
    static func px(cm: Double, ppi: Double) -> Double { return cm / cmPerInch * ppi }
    static func cm(px: Double, ppi: Double) -> Double { return px * cmPerInch / ppi }
    static func ppi(px: Double, cm: Double) -> Double { return px * cmPerInch / cm }
    /// Pixel interi: arrotondamento al più vicino (metà per eccesso), dichiarato nei risultati.
    static func round(_ v: Double) -> Int { return Int((v).rounded(.toNearestOrAwayFromZero)) }
    static func memory(w: Int, h: Int, channels: Int, bytes: Int) -> Double { return Double(w) * Double(h) * Double(channels) * Double(bytes) }

    static let formats: [(name: String, w: Double, h: Double)] = [
        ("A0", 84.1, 118.9), ("A1", 59.4, 84.1), ("A2", 42.0, 59.4), ("A3", 29.7, 42.0), ("A4", 21.0, 29.7), ("A5", 14.8, 21.0),
        ("A6", 10.5, 14.8), ("B0", 100, 141.4), ("B1", 70.7, 100), ("B2", 50, 70.7), ("B3", 35.3, 50), ("B4", 25, 35.3), ("B5", 17.6, 25),
        ("Poster 50×70", 50, 70), ("Poster 70×100", 70, 100), ("Manifesto 100×140", 100, 140)]
    static let ratios: [(name: String, w: Double, h: Double)] = [("16:9", 16, 9), ("4:3", 4, 3), ("3:2", 3, 2), ("1:1", 1, 1), ("9:16", 9, 16)]

    static func bytesText(_ b: Double) -> String {
        if b >= 1024 * 1024 * 1024 { return HTFormat.num(b / 1024 / 1024 / 1024, 2) + " GB" }
        if b >= 1024 * 1024 { return HTFormat.num(b / 1024 / 1024, 1) + " MB" }
        return HTFormat.num(b / 1024, 0) + " KB"
    }
}
