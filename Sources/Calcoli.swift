import Foundation

/// Calcoli tecnici dalla chat: si scrivono come comandi che iniziano con "/" e il risultato compare
/// solo a chi lo chiede (con "Invia in chat" per condividerlo).
///   /pendenza 0,45 6        dislivello e lunghezza (m; anche "45cm")  → pendenza e verifiche
///   /rampa 0,60             dislivello → lunghezze al 5% e all'8% con i ripiani
///   /rampa 0,60 6%          dislivello e pendenza → lunghezza
///   /scala 1:100            impostazioni AutoCAD per disegni in metri
///   /scala A3 25x18         scala massima per far stare 25 × 18 m in un A3 (senza formato: tutti)
enum Calcoli {
    static let help = """
    Calcoli disponibili (il risultato lo vedi solo tu):
    /pendenza 0,45 6  →  pendenza di 45 cm su 6 m, con verifiche di norma
    /pendenza 0,45 8%  →  quanto deve essere lunga all'8% (anche /rampa 0,45 8%)
    /pendenza 8% 6  →  dislivello che si supera all'8% in 6 m
    /rampa 0,60  →  lunghezza della rampa al 5% e all'8%, con i ripiani
    /rampa 0,60 6%  →  lunghezza a una pendenza data
    /scala 1:100  →  impostazioni di stampa AutoCAD (disegno in metri)
    /scala A3 25x18  →  scala per far stare 25 × 18 m in un A3 (senza formato: tutti i formati)
    Misure in metri; si può scrivere anche 45cm o 450mm. Virgola o punto vanno bene.
    """

    /// nil = non è un comando di calcolo
    static func run(_ input: String) -> String? {
        let parts = input.trimmingCharacters(in: .whitespaces).lowercased()
            .split(whereSeparator: { $0 == " " }).map(String.init)
        guard let cmd = parts.first, cmd.hasPrefix("/") else { return nil }
        let args = Array(parts.dropFirst())
        switch cmd {
        case "/pendenza": return pendenza(args)
        case "/rampa": return rampa(args)
        case "/scala": return scala(args)
        case "/calcoli", "/aiuto", "/?", "/help": return help + "\n" + HTCommands.help
        case "/gradini", "/tetto", "/dpi": return HTCommands.run(cmd, args)   // Hyper+ Tools
        default: return nil
        }
    }

    // MARK: - Numeri

    /// "0,45" "45cm" "450mm" "0.45m" → metri
    static func meters(_ s: String) -> Double? {
        var t = s.replacingOccurrences(of: ",", with: ".")
        var k = 1.0
        if t.hasSuffix("mm") { k = 0.001; t = String(t.dropLast(2)) }
        else if t.hasSuffix("cm") { k = 0.01; t = String(t.dropLast(2)) }
        else if t.hasSuffix("m") { t = String(t.dropLast(1)) }
        // valori plausibili per un edificio: oltre 100 km il dato è certamente sbagliato (e i conteggi interi resterebbero sicuri)
        guard let v = Double(t), v.isFinite, v >= 0, v * k <= 100_000 else { return nil }
        return v * k
    }

    static func percent(_ s: String) -> Double? {
        guard s.hasSuffix("%") else { return nil }
        guard let v = Double(String(s.dropLast()).replacingOccurrences(of: ",", with: ".")), v > 0, v < 100 else { return nil }
        return v
    }

    static func f(_ v: Double, _ dec: Int = 2) -> String {
        let n = NumberFormatter()
        n.locale = Locale(identifier: "it_IT")
        n.minimumFractionDigits = dec
        n.maximumFractionDigits = dec
        n.usesGroupingSeparator = true
        return n.string(from: NSNumber(value: v)) ?? String(v)
    }

    // MARK: - Pendenze e rampe

    /// Distanza massima tra le soste nei percorsi esterni (DM 236/89, 8.2.1): 15 m al 5%, fino a 10 m all'8%.
    static func sostaPercorsi(_ p: Double) -> Double? {
        guard p >= 5, p <= 8 else { return nil }
        return 15 - (p - 5) / 3 * 5
    }

    static func ok(_ b: Bool) -> String { return b ? "✓" : "✗" }

    static func verifiche(_ p0: Double) -> String {
        // confronto sul valore arrotondato: 0,30 su 6 m dà 5,000000000000001 e non deve risultare oltre il 5% (punto 46)
        let p = (p0 * 10000).rounded() / 10000
        var out: [String] = []
        out.append("\(ok(p <= 5)) Veneto, DGR 1428/2011 all. B art. 20 – nuove costruzioni: max 5%")
        out.append("\(ok(p <= 8)) Veneto, DGR 1428/2011 art. 20 – ristrutturazioni, e DM 236/89 p. 8.1.11: max 8%")
        if let d = sostaPercorsi(p) {
            out.append("  Percorsi esterni (DM 236/89 p. 8.2.1): sosta ogni \(f(d, 1)) m al massimo")
        } else if p > 8 {
            out.append("  Oltre l'8%: solo adeguamenti, con lunghezza ridotta secondo il grafico del DM 236/89")
        }
        out.append("\(ok(p <= 20)) Rampa carrabile di autorimessa: max 20% (DM 1/2/1986 p. 3.7.2, se applicabile)")
        return out.joined(separator: "\n")
    }

    /// Ripiani intermedi per uno sviluppo inclinato (uno ogni 10 m).
    static func ripiani(_ lunghezza: Double) -> Int {
        guard lunghezza > 10 + 1e-9 else { return 0 }
        return Int(ceil(lunghezza / 10 - 1e-9)) - 1
    }

    static func pendenza(_ a: [String]) -> String {
        // dislivello e pendenza → lunghezza (come /rampa)
        if a.count == 2, percent(a[1]) != nil {
            return rampa(a)
        }
        // pendenza e lunghezza → dislivello
        if a.count == 2, let pc = percent(a[0]), let l = meters(a[1]), l > 0 {
            let h = l * pc / 100
            return "Al \(f(pc, pc == pc.rounded() ? 0 : 1))% su \(f(l)) m in pianta il dislivello è \(f(h)) m (\(f(h * 100, 1)) cm)\n\n" + verifiche(pc)
        }
        guard a.count == 2, let h = meters(a[0]), let l = meters(a[1]), l > 0, h / l < 10 else {
            return "Scrivi dislivello e lunghezza in pianta (/pendenza 0,45 6), dislivello e pendenza (/pendenza 0,45 8%) oppure pendenza e lunghezza (/pendenza 8% 6)"
        }
        let p = h / l * 100
        let deg = atan(h / l) * 180 / .pi
        var s = "Pendenza: \(f(p))%  ·  \(f(deg))°"
        if h > 0 { s += "  ·  1:\(f(l / h, 1))" }
        s += "\nDislivello \(f(h)) m su \(f(l)) m in pianta (sviluppo inclinato \(f(sqrt(h * h + l * l))) m)\n\n"
        s += verifiche(p)
        let n = ripiani(l)
        if n > 0 { s += "\nRipiani intermedi (≥ 1,50 m ogni 10 m di rampa): \(n)" }
        if h > 3.20 { s += "\n✗ Dislivello oltre 3,20 m: con sole rampe non è accessibile (DM 236/89 p. 8.1.11)" }
        return s
    }

    static func rampa(_ a: [String]) -> String {
        guard a.count <= 2, let first = a.first, let h = meters(first), h > 0 else {
            return "Scrivi il dislivello, per esempio:  /rampa 0,60   oppure   /rampa 0,60 6%"
        }
        var list: [Double] = [5, 8]
        if a.count > 1 {
            // una seconda voce scritta male non fa partire il calcolo con le percentuali d'esempio (punto 47)
            guard let p = percent(a[1]) ?? Double(a[1].replacingOccurrences(of: ",", with: ".")).flatMap({ $0 > 0 && $0 < 100 ? $0 : nil }) else {
                return "Pendenza non valida: \u{201C}" + a[1] + "\u{201D}. Scrivi per esempio  /rampa 0,60 6%"
            }
            list = [p]
        }
        var s = "Rampa per \(f(h)) m di dislivello:\n"
        for p in list {
            let l = h / (p / 100)
            let n = ripiani(l)
            let tot = l + Double(n) * 1.5
            s += "\n• al \(f(p, p == p.rounded() ? 0 : 1))%: \(f(l)) m in pianta"
            if n > 0 { s += " + \(n) ripian\(n == 1 ? "o" : "i") intermedi\(n == 1 ? "o" : "") da 1,50 m = \(f(tot)) m" }
            s += "\n  pianerottoli di partenza e di arrivo da aggiungere (Veneto: art. 20 DGR 1428/2011)"
            if list.count == 1 { s += "\n\n" + verifiche(p) }
        }
        if list.count == 2 {
            s += "\n\nVeneto (DGR 1428/2011 art. 20): 5% nelle nuove costruzioni, 8% nelle ristrutturazioni."
        }
        if h > 3.20 { s += "\n✗ Oltre 3,20 m di dislivello le sole rampe non bastano (DM 236/89 p. 8.1.11)." }
        return s
    }

    // MARK: - Scala di stampa AutoCAD (disegno in metri, carta in mm)

    static let formati: [(String, Double, Double)] = [("A4", 297, 210), ("A3", 420, 297), ("A2", 594, 420),
                                                      ("A1", 841, 594), ("A0", 1189, 841)]
    static let scaleStandard: [Double] = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000]

    static func scala(_ a: [String]) -> String {
        if a.count == 1, a[0].contains(":") {
            let p = a[0].split(separator: ":")
            guard p.count == 2, let x = Double(p[0].replacingOccurrences(of: ",", with: ".")),
                  let y = Double(p[1].replacingOccurrences(of: ",", with: ".")), x > 0, y > 0, x.isFinite, y.isFinite,
                  y / x >= 0.01, y / x <= 1_000_000 else {
                return "Scrivi la scala così:  /scala 1:100"
            }
            return impostazioni(y / x)
        }
        // /scala [formato] LxH
        var fmt: String? = nil
        var dims = a
        if let first = a.first, formati.contains(where: { $0.0.lowercased() == first }) {
            fmt = first.uppercased()
            dims = Array(a.dropFirst())
        }
        let joined = dims.joined(separator: "x").replacingOccurrences(of: "×", with: "x").replacingOccurrences(of: "*", with: "x")
        let p = joined.split(separator: "x").map(String.init)
        guard p.count == 2, let w = meters(p[0]), let h = meters(p[1]), w > 0, h > 0 else {
            return "Scrivi le dimensioni del disegno in metri, per esempio:  /scala A3 25x18   oppure   /scala 25x18"
        }
        let margin = 10.0   // mm per lato
        var s = "Disegno \(f(w)) × \(f(h)) m (margini di \(Int(margin)) mm per lato):\n"
        for (name, fw, fh) in formati where fmt == nil || name == fmt {
            var best: (Double, Bool)? = nil   // scala, verticale
            for vertical in [false, true] {
                let uw = (vertical ? fh : fw) - 2 * margin
                let uh = (vertical ? fw : fh) - 2 * margin
                let need = max(w * 1000 / uw, h * 1000 / uh)
                if let sc = scaleStandard.first(where: { $0 >= need - 1e-9 }), best == nil || sc < best!.0 { best = (sc, vertical) }
            }
            if let b = best {
                s += "\n• \(name) \(b.1 ? "verticale" : "orizzontale"): 1:\(Int(b.0))"
            } else {
                s += "\n• \(name): oltre 1:10.000"
            }
        }
        s += "\n\nPer le impostazioni di stampa:  /scala 1:N"
        return s
    }

    /// Impostazioni per disegni in metri stampati in mm.
    static func impostazioni(_ n: Double) -> String {
        let mm = 1000 / n          // mm di carta per 1 m di disegno
        let unit = n / 1000        // unità di disegno per 1 mm di carta
        // denominatore mostrato con la precisione con cui si calcola (prima 1:33,3 per 1:33,333…)
        let nStr = n == n.rounded() ? String(Int(n)) : f(n, 4).replacingOccurrences(of: "0+$", with: "", options: .regularExpression)
        var s = "Scala 1:\(nStr), disegno in metri, carta in mm\n"
        s += "\nStampa dal modello: \(f(mm, 3)) mm = 1 unità  (cioè 1 mm = \(f(unit, 4)) unità)"
        s += "\nFinestra nel layout: ZOOM \(f(mm, 3))xp"
        s += "\nTesti in carta → altezza nel modello:"
        for t in [1.8, 2.5, 3.5, 5.0] { s += "\n  \(f(t, 1)) mm → \(f(t * unit, 3)) m" }
        s += "\nLTSCALE (tipi di linea in mm, stampa dal modello): \(f(unit, 4))"
        s += "\n1 cm sulla carta = \(f(n / 100, 2)) m reali"
        return s
    }
}
