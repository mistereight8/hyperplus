import Cocoa

// Ricorrenze: per un giorno solo l'app cambia vestito (accento, saluto, una breve animazione all'apertura della chat).
// Feste del calendario, San Marco, San Liberale, Pasqua e Carnevale (calcolati), inizi di stagione (equinozi e solstizi
// calcolati, ora di Roma), Giornata dell'architettura e il proprio compleanno (solo sul proprio Mac).
// Si spegne da menu ("Temi delle ricorrenze"); con /festa si vede in anteprima quella di oggi o una a scelta.

extension Notification.Name {
    static let festaChanged = Notification.Name("HyperplusFestaChanged")
}

struct Festa {
    let id: String
    let nome: String
    let saluto: String
    let accent: NSColor
    let simboli: [String]
    let moto: Moto
    enum Moto { case giu, su, attraverso }   // neve e foglie scendono, palloncini e pipistrelli salgono, i pesci nuotano
}

enum Ricorrenze {
    private static func c(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat) -> NSColor { return NSColor(srgbRed: r, green: g, blue: b, alpha: 1) }

    static let tutte: [Festa] = [
        Festa(id: "capodanno", nome: "Capodanno", saluto: "Buon anno", accent: c(0.78, 0.6, 0.2), simboli: ["✨", "🎆", "✨", "🥂"], moto: .su),
        Festa(id: "epifania", nome: "Epifania", saluto: "Buona Epifania", accent: c(0.2, 0.25, 0.55), simboli: ["⭐︎", "🧦", "✨"], moto: .giu),
        Festa(id: "carnevale", nome: "Carnevale", saluto: "Buon Carnevale", accent: c(0.8, 0.2, 0.6), simboli: ["🎭", "✦", "✦", "🎉"], moto: .giu),
        Festa(id: "sanvalentino", nome: "San Valentino", saluto: "Buon San Valentino", accent: c(0.85, 0.15, 0.3), simboli: ["♥︎", "♥︎", "🌹"], moto: .su),
        Festa(id: "primavera", nome: "Primavera", saluto: "Inizia la primavera", accent: c(0.86, 0.45, 0.6), simboli: ["🌸", "🌸", "🌿"], moto: .giu),
        Festa(id: "pesce", nome: "Pesce d'aprile", saluto: "Pesce d'aprile!", accent: c(0.1, 0.5, 0.75), simboli: ["🐟", "🐠", "🐟"], moto: .attraverso),
        Festa(id: "pasqua", nome: "Pasqua", saluto: "Buona Pasqua", accent: c(0.42, 0.62, 0.35), simboli: ["🌷", "🐣", "🌼"], moto: .giu),
        Festa(id: "sanmarco", nome: "San Marco", saluto: "Viva San Marco", accent: c(0.72, 0.1, 0.12), simboli: ["🦁", "🦁", "🌹"], moto: .giu),
        Festa(id: "sanliberale", nome: "San Liberale", saluto: "Buona festa di San Liberale", accent: c(0.62, 0.48, 0.15), simboli: ["✦", "⭐︎", "✦"], moto: .giu),
        Festa(id: "lavoro", nome: "Primo maggio", saluto: "Buon Primo maggio", accent: c(0.75, 0.2, 0.15), simboli: ["📐", "✏️", "📏"], moto: .giu),
        Festa(id: "repubblica", nome: "Festa della Repubblica", saluto: "Buona Festa della Repubblica", accent: c(0.0, 0.55, 0.27), simboli: ["🇮🇹", "✦"], moto: .giu),
        Festa(id: "estate", nome: "Estate", saluto: "Inizia l'estate", accent: c(0.93, 0.62, 0.1), simboli: ["☀︎", "🌻", "🍋"], moto: .giu),
        Festa(id: "ferragosto", nome: "Ferragosto", saluto: "Buon Ferragosto", accent: c(0.1, 0.55, 0.75), simboli: ["🌊", "🍉", "⛱️"], moto: .attraverso),
        Festa(id: "autunno", nome: "Autunno", saluto: "Inizia l'autunno", accent: c(0.75, 0.38, 0.12), simboli: ["🍂", "🍁", "🍂"], moto: .giu),
        Festa(id: "architettura", nome: "Giornata mondiale dell'architettura", saluto: "Buona Giornata dell'architettura", accent: c(0.15, 0.2, 0.3),
              simboli: ["📐", "📏", "✏️"], moto: .giu),
        Festa(id: "halloween", nome: "Halloween", saluto: "Buon Halloween", accent: c(0.93, 0.47, 0.06), simboli: ["🎃", "🦇", "🦇", "👻"], moto: .su),
        Festa(id: "inverno", nome: "Inverno", saluto: "Inizia l'inverno", accent: c(0.3, 0.55, 0.8), simboli: ["❄︎", "❅", "❆"], moto: .giu),
        Festa(id: "vigilia", nome: "Vigilia di Natale", saluto: "Buona Vigilia", accent: c(0.75, 0.12, 0.16), simboli: ["❄︎", "⭐︎", "🎁"], moto: .giu),
        Festa(id: "natale", nome: "Natale", saluto: "Buon Natale", accent: c(0.75, 0.12, 0.16), simboli: ["❄︎", "❅", "🎄", "⭐︎"], moto: .giu),
        Festa(id: "santostefano", nome: "Santo Stefano", saluto: "Buon Santo Stefano", accent: c(0.55, 0.12, 0.2), simboli: ["❄︎", "❅", "🎁"], moto: .giu),
        Festa(id: "sansilvestro", nome: "San Silvestro", saluto: "Ultimo giorno dell'anno", accent: c(0.78, 0.6, 0.2), simboli: ["✨", "🥂", "✦"], moto: .su)]

    /// Compleanno ("MM-dd") e nome di chi usa questo Mac: li aggiorna AppCore.
    static var mioCompleanno: String?
    static var mioNome = ""

    /// Tema del compleanno: solo sul Mac di chi festeggia, con il suo nome.
    static func compleanno(_ nome: String) -> Festa {
        return Festa(id: "compleanno", nome: "Compleanno", saluto: "Buon compleanno, " + nome, accent: c(0.9, 0.35, 0.45),
                     simboli: ["🎈", "🎈", "🎂", "🎉"], moto: .su)
    }

    /// Chi compie gli anni oggi tra i colleghi (dal compleanno che ognuno ha indicato su "Il mio compleanno…").
    static var compleanniColleghi: [String] {
        guard enabled else { return [] }
        let k = todayKey()
        return AppCore.shared.store.peers.values.filter { $0.birthday == k }.map { $0.name }.sorted()
    }

    private static func todayKey() -> String {
        let c = cal.dateComponents([.month, .day], from: Date())
        return String(format: "%02d-%02d", c.month ?? 0, c.day ?? 0)
    }

    static var enabled: Bool {
        get { return UserDefaults.standard.object(forKey: "hp.feste") as? Bool ?? true }
        set {
            UserDefaults.standard.set(newValue, forKey: "hp.feste")
            cacheUntil = .distantPast
            NotificationCenter.default.post(name: .festaChanged, object: nil)
        }
    }

    /// Anteprima (/festa): vale fino a `previewUntil`, poi torna il giorno vero.
    private static var preview: Festa?
    private static var previewUntil = Date.distantPast

    private static var cached: Festa?
    private static var cacheUntil = Date.distantPast
    private static let tz = TimeZone(identifier: "Europe/Rome")!
    private static var cal: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = tz; return c }

    /// La festa di oggi (nil nei giorni normali o se i temi sono spenti). Si ricalcola a mezzanotte.
    static var active: Festa? {
        let now = Date()
        if let p = preview, now < previewUntil { return p }
        guard enabled else { return nil }
        // il proprio compleanno vince su tutto, ma solo su questo Mac (dati copiati da AppCore: qui non lo si tocca,
        // perché Style.accent si legge anche mentre AppCore si sta ancora creando)
        if let b = mioCompleanno, b == todayKey() { return compleanno(mioNome) }
        if now >= cacheUntil {
            cached = festa(for: now)
            cacheUntil = cal.startOfDay(for: cal.date(byAdding: .day, value: 1, to: now) ?? now.addingTimeInterval(3600))
        }
        return cached
    }

    static func showPreview(_ f: Festa, seconds: Double = 60) {
        preview = f
        previewUntil = Date().addingTimeInterval(seconds)
        NotificationCenter.default.post(name: .festaChanged, object: nil)
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds + 0.2) {
            NotificationCenter.default.post(name: .festaChanged, object: nil)
        }
    }

    static func festa(for d: Date) -> Festa? {
        let c = cal.dateComponents([.year, .month, .day], from: d)
        guard let y = c.year, let m = c.month, let g = c.day else { return nil }
        func f(_ id: String) -> Festa? { return tutte.first { $0.id == id } }
        switch (m, g) {
        case (1, 1): return f("capodanno")
        case (1, 6): return f("epifania")
        case (2, 14): return f("sanvalentino")
        case (4, 1): return f("pesce")
        case (4, 25): return f("sanmarco")
        case (4, 27): return f("sanliberale")
        case (5, 1): return f("lavoro")
        case (6, 2): return f("repubblica")
        case (8, 15): return f("ferragosto")
        case (10, 31): return f("halloween")
        case (12, 24): return f("vigilia")
        case (12, 25): return f("natale")
        case (12, 26): return f("santostefano")
        case (12, 31): return f("sansilvestro")
        default: break
        }
        let (em, ed) = HTDates.easter(y)
        var ec = DateComponents(); ec.year = y; ec.month = em; ec.day = ed; ec.hour = 12
        if let easter = cal.date(from: ec) {
            if m == em && g == ed { return f("pasqua") }
            // martedì grasso: 47 giorni prima di Pasqua (rito romano)
            if let mg = cal.date(byAdding: .day, value: -47, to: easter) {
                let k = cal.dateComponents([.month, .day], from: mg)
                if k.month == m && k.day == g { return f("carnevale") }
            }
        }
        // primo lunedì di ottobre: Giornata mondiale dell'architettura (UIA)
        if m == 10 && g <= 7, cal.component(.weekday, from: d) == 2 { return f("architettura") }
        // inizio delle stagioni: il giorno (ora di Roma) dell'equinozio o del solstizio
        for (k, id) in [(0, "primavera"), (1, "estate"), (2, "autunno"), (3, "inverno")] {
            let e = cal.dateComponents([.month, .day], from: stagione(y, k))
            if e.month == m && e.day == g { return f(id) }
        }
        return nil
    }

    /// Equinozi e solstizi (Meeus, "Astronomical Algorithms", cap. 27, anni 1000–3000; errore di un paio di minuti).
    /// k: 0 marzo, 1 giugno, 2 settembre, 3 dicembre.
    static func stagione(_ year: Int, _ k: Int) -> Date {
        let Y = (Double(year) - 2000) / 1000
        let C: [[Double]] = [[2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057],
                             [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.00030],
                             [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078],
                             [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032]]
        let a = C[max(0, min(3, k))]
        let j0 = a[0] + a[1] * Y + a[2] * Y * Y + a[3] * Y * Y * Y + a[4] * Y * Y * Y * Y
        let t = (j0 - 2451545.0) / 36525
        let w = (35999.373 * t - 2.47) * .pi / 180
        let dl = 1 + 0.0334 * cos(w) + 0.0007 * cos(2 * w)
        let terms: [(Double, Double, Double)] = [
            (485, 324.96, 1934.136), (203, 337.23, 32964.467), (199, 342.08, 20.186), (182, 27.85, 445267.112),
            (156, 73.14, 45036.886), (136, 171.52, 22518.443), (77, 222.54, 65928.934), (74, 296.72, 3034.906),
            (70, 243.58, 9037.513), (58, 119.81, 33718.147), (52, 297.17, 150.678), (50, 21.02, 2281.226),
            (45, 247.54, 29929.562), (44, 325.15, 31555.956), (29, 60.93, 4443.417), (18, 155.12, 67555.328),
            (17, 288.79, 4562.452), (16, 198.04, 62894.029), (14, 199.76, 31436.921), (12, 95.39, 14577.848),
            (12, 287.11, 31931.756), (12, 320.81, 34777.259), (9, 227.73, 1222.114), (8, 15.45, 16859.074)]
        let s = terms.reduce(0.0) { $0 + $1.0 * cos(($1.1 + $1.2 * t) * .pi / 180) }
        let jde = j0 + 0.00001 * s / dl
        return Date(timeIntervalSince1970: (jde - 2440587.5) * 86400)
    }

    /// Animazione una volta al giorno all'apertura della chat (non con "riduci movimento").
    static func greetIfNeeded(on v: NSView) {
        guard let f = active else { return }
        let key = cal.dateComponents([.year, .month, .day], from: Date())
        let day = "\(key.year ?? 0)-\(key.month ?? 0)-\(key.day ?? 0)-" + f.id
        let isPreview = preview != nil && Date() < previewUntil
        guard isPreview || UserDefaults.standard.string(forKey: "hp.feste.shown") != day else { return }
        if !isPreview { UserDefaults.standard.set(day, forKey: "hp.feste.shown") }
        guard !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion else { return }
        FestaOverlay.run(on: v, festa: f)
    }
}

/// Figure leggere che attraversano la finestra per qualche secondo; i clic passano sotto (la chat resta usabile).
final class FestaOverlay: NSView {
    private struct P { var x: CGFloat; var y: CGFloat; var vx: CGFloat; var vy: CGFloat; var drift: CGFloat; var phase: CGFloat; var size: CGFloat; var glyph: String; var rot: CGFloat }
    private var parts: [P] = []
    private var timer: Timer?
    private var t0 = Date()
    private let duration: Double = 9
    private var festa: Festa!

    static func run(on v: NSView, festa: Festa) {
        v.subviews.filter { $0 is FestaOverlay }.forEach { $0.removeFromSuperview() }
        let o = FestaOverlay(frame: v.bounds)
        o.autoresizingMask = [.width, .height]
        o.festa = festa
        v.addSubview(o)
        o.start()
    }

    override var isFlipped: Bool { return true }
    override func hitTest(_ point: NSPoint) -> NSView? { return nil }

    private func start() {
        let n = max(14, min(34, Int(bounds.width * bounds.height / 26000)))
        let W = bounds.width, H = bounds.height
        parts = (0..<n).map { _ in
            let size = CGFloat.random(in: 13...24)
            let g = festa.simboli.randomElement() ?? "✦", ph = CGFloat.random(in: 0...6.28), rot = CGFloat.random(in: -0.5...0.5)
            switch festa.moto {
            case .giu: return P(x: .random(in: 0...W), y: .random(in: -H...(-20)), vx: 0, vy: .random(in: 0.7...1.9), drift: .random(in: 0.3...1.2), phase: ph, size: size, glyph: g, rot: rot)
            case .su: return P(x: .random(in: 0...W), y: H + CGFloat.random(in: 20...H), vx: 0, vy: -CGFloat.random(in: 0.7...1.9), drift: .random(in: 0.3...1.2), phase: ph, size: size, glyph: g, rot: rot)
            case .attraverso: return P(x: -CGFloat.random(in: 20...W), y: .random(in: 20...max(21, H - 20)), vx: .random(in: 1.0...2.4), vy: 0, drift: .random(in: 0.3...0.9), phase: ph, size: size, glyph: g, rot: 0)
            }
        }
        t0 = Date()
        timer = Timer.scheduledTimer(withTimeInterval: 1.0 / 30, repeats: true) { [weak self] _ in self?.step() }
    }

    private func step() {
        let el = CGFloat(Date().timeIntervalSince(t0))
        for i in parts.indices {
            parts[i].y += parts[i].vy * 1.6
            parts[i].x += parts[i].vx * 1.6
            if parts[i].vx != 0 { parts[i].y += sin(el * 2 + parts[i].phase) * parts[i].drift }
            else { parts[i].x += sin(el * 1.3 + parts[i].phase) * parts[i].drift }
        }
        needsDisplay = true
        if Double(el) > duration { timer?.invalidate(); timer = nil; removeFromSuperview() }
    }

    override func draw(_ dirtyRect: NSRect) {
        let el = Date().timeIntervalSince(t0)
        let fade = CGFloat(max(0, min(1, el / 0.8, (duration - el) / 1.5)))
        let el2 = CGFloat(el)
        for p in parts {
            let font = NSFont.systemFont(ofSize: p.size)
            let mono = ["❄︎", "❅", "❆", "☀︎", "⭐︎", "✦", "♥︎"].contains(p.glyph)   // simboli di testo: nel colore della festa
            let s = NSAttributedString(string: p.glyph, attributes: [.font: font,
                .foregroundColor: (mono ? festa.accent : NSColor.labelColor).withAlphaComponent(0.75 * fade)])
            NSGraphicsContext.saveGraphicsState()
            let t = NSAffineTransform()
            t.translateX(by: p.x, yBy: p.y)
            t.rotate(byRadians: p.rot + sin(el2 + p.phase) * 0.25)
            t.concat()
            if !mono { NSGraphicsContext.current?.cgContext.setAlpha(0.8 * fade) }
            s.draw(at: NSPoint(x: -p.size / 2, y: -p.size / 2))
            NSGraphicsContext.restoreGraphicsState()
        }
        // saluto al centro, sobrio
        let g = NSAttributedString(string: festa.saluto, attributes: [.font: Style.font(30, medium: true), .foregroundColor: festa.accent.withAlphaComponent(0.9 * fade),
                                                                       .kern: -0.4])
        let sz = g.size()
        let box = NSRect(x: bounds.midX - sz.width / 2 - 22, y: bounds.midY - sz.height / 2 - 12, width: sz.width + 44, height: sz.height + 24)
        Style.paper.withAlphaComponent(0.88 * fade).setFill()
        NSBezierPath(roundedRect: box, xRadius: 6, yRadius: 6).fill()
        g.draw(at: NSPoint(x: bounds.midX - sz.width / 2, y: bounds.midY - sz.height / 2))
    }
}
