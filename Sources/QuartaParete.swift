import Cocoa

// Quarta parete: bussando sul bordo destro della finestra compare una crepa; continuando, l'interfaccia
// si rompe e dietro c'è una stanza in cemento a vista, con lucernario, una poltrona e una porta.
// Atmosfera "Sottosopra": luce fredda, spore sospese, lampi rossi, lucine che compitano parole.
// Dietro la porta, ogni settimana, c'è qualcosa di diverso.

final class QuartaParete {
    static let shared = QuartaParete()
    private var knocks: [Date] = []
    private var crack: CrackView?
    private weak var room: RoomView?
    private var heal: Timer?

    /// Clic sul bordo destro (coordinate della vista "host").
    func knock(at p: NSPoint, in host: NSView) {
        guard room == nil else { return }
        let now = Date()
        knocks = knocks.filter { now.timeIntervalSince($0) < 6 } + [now]
        if AppCore.shared.soundsOn { Gesti.playKnock() }
        heal?.invalidate()
        heal = Timer.scheduledTimer(withTimeInterval: 8, repeats: false) { [weak self] _ in self?.healCrack() }
        let n = knocks.count
        if n >= 3 {
            if crack == nil {
                let c = CrackView(frame: host.bounds, origin: p)
                c.autoresizingMask = [.width, .height]
                host.addSubview(c)
                crack = c
            }
            crack?.grow(to: n - 2)
        }
        if n >= 8 { breakThrough(host) }
    }

    private func healCrack() {
        knocks = []
        guard let c = crack else { return }
        crack = nil
        NSAnimationContext.runAnimationGroup({ ctx in ctx.duration = 1.2; c.animator().alphaValue = 0 }, completionHandler: { c.removeFromSuperview() })
    }

    private func breakThrough(_ host: NSView) {
        heal?.invalidate()
        knocks = []
        if AppCore.shared.soundsOn { NSSound(named: "Basso")?.play() }
        let r = RoomView(frame: host.bounds)
        r.autoresizingMask = [.width, .height]
        r.alphaValue = 0
        r.onExit = { [weak self, weak r] in
            guard let r = r else { return }
            NSAnimationContext.runAnimationGroup({ c in c.duration = 0.8; r.animator().alphaValue = 0 }, completionHandler: {
                r.removeFromSuperview()
                self?.healCrack()
            })
        }
        host.addSubview(r)
        room = r
        crack?.shatter()
        NSAnimationContext.runAnimationGroup({ c in c.duration = 1.0; r.animator().alphaValue = 1 }, completionHandler: nil)
        host.window?.makeFirstResponder(r)
    }
}

// MARK: - Crepa

final class CrackView: NSView {
    private var branches: [[NSPoint]] = []
    private let origin: NSPoint
    private var shattered = false

    init(frame: NSRect, origin: NSPoint) {
        self.origin = origin
        super.init(frame: frame)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override var isFlipped: Bool { return true }
    override func hitTest(_ point: NSPoint) -> NSView? { return nil }

    /// Ogni colpo aggiunge rami alla crepa.
    func grow(to level: Int) {
        while branches.count < level * 3 {
            var pts = [NSPoint(x: bounds.width - 2, y: origin.y)]
            var p = pts[0]
            var ang = CGFloat.pi + CGFloat.random(in: -0.9...0.9)
            let len = CGFloat(level) * CGFloat.random(in: 25...55)
            var done: CGFloat = 0
            while done < len {
                let step = CGFloat.random(in: 8...18)
                ang += CGFloat.random(in: -0.5...0.5)
                p = NSPoint(x: p.x + cos(ang) * step, y: p.y + sin(ang) * step)
                pts.append(p)
                done += step
            }
            branches.append(pts)
        }
        needsDisplay = true
    }

    func shatter() {
        shattered = true
        needsDisplay = true
    }

    override func draw(_ dirtyRect: NSRect) {
        for b in branches {
            let path = NSBezierPath()
            path.move(to: b[0])
            for q in b.dropFirst() { path.line(to: q) }
            path.lineWidth = shattered ? 2.4 : 1.4
            NSColor(white: 0, alpha: 0.75).setStroke(); path.stroke()
            path.lineWidth = 0.6
            NSColor(white: 1, alpha: 0.7).setStroke()
            let t = NSAffineTransform(); t.translateX(by: 1, yBy: 1)
            (t.transform(path) as NSBezierPath).stroke()
        }
    }
}

// MARK: - La stanza

final class RoomView: NSView {
    var onExit: (() -> Void)?
    private var timer: Timer?
    private var t: Double = 0
    private var spores: [(x: CGFloat, y: CGFloat, r: CGFloat, v: CGFloat)] = []
    private var doorOpen = false
    private var flash: CGFloat = 0
    private var nextFlash: Double = 4
    private var doorRect = NSRect.zero
    private var exitRect = NSRect.zero

    static let apparitions: [(String, String)] = [
        ("🌀", "Il Sottosopra dello studio: tutte le pratiche archiviate, ma al contrario."),
        ("📠", "Il fax. Sta ancora ricevendo qualcosa, dal 1998."),
        ("🐾", "La nutria. Approva in silenzio."),
        ("🏛️", "Un tecnico comunale. Ti aspetta da martedì per un'integrazione."),
        ("💺", "La sedia del direttore. Nessuno ha mai osato sedersi."),
        ("📐", "Il tuo primo DWG. Ha 4.312 errori e ti sta guardando."),
        ("👾", "Il Demogorgone dell'abuso edilizio. Chiede un condono."),
        ("🗝️", "Una chiave. Apre l'armadio delle pratiche del 2003."),
        ("☕", "Una tazza di caffè ancora calda. Di chi è?"),
        ("🕯️", "Una candela e un rotolo di carta da lucido. Qualcuno stava ricalcando."),
    ]
    static let words = ["RENDER", "SCADENZA", "VARIANTE", "CONDONO", "AIUTO", "SCAPPA", "PLASTICO", "AGIBILE"]

    private static var week: Int {
        var cal = Calendar(identifier: .iso8601)
        cal.timeZone = TimeZone.current
        return cal.component(.weekOfYear, from: Date()) + cal.component(.yearForWeekOfYear, from: Date()) * 53
    }

    override init(frame: NSRect) {
        super.init(frame: frame)
        spores = (0..<70).map { _ in (CGFloat.random(in: 0...1), CGFloat.random(in: 0...1), CGFloat.random(in: 0.6...2.4), CGFloat.random(in: 0.0004...0.0016)) }
        timer = Timer.scheduledTimer(withTimeInterval: 1.0 / 30, repeats: true) { [weak self] _ in self?.tick() }
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override var isFlipped: Bool { return false }
    override var acceptsFirstResponder: Bool { return true }

    override func removeFromSuperview() {
        timer?.invalidate()
        super.removeFromSuperview()
    }

    private func tick() {
        t += 1.0 / 30
        for i in spores.indices {
            spores[i].y += spores[i].v
            spores[i].x += CGFloat(sin(t * 0.7 + Double(i))) * 0.0004
            if spores[i].y > 1 { spores[i].y = 0; spores[i].x = CGFloat.random(in: 0...1) }
        }
        if t > nextFlash {
            flash = 1
            nextFlash = t + Double.random(in: 5...11)
            if AppCore.shared.soundsOn { NSSound(named: "Basso")?.play() }
        }
        flash *= 0.88
        needsDisplay = true
    }

    override func keyDown(with e: NSEvent) { if e.keyCode == 53 { onExit?() } else { super.keyDown(with: e) } }

    override func mouseDown(with e: NSEvent) {
        let p = convert(e.locationInWindow, from: nil)
        if exitRect.contains(p) { onExit?(); return }
        if doorRect.contains(p) {
            doorOpen.toggle()
            if AppCore.shared.soundsOn { NSSound(named: doorOpen ? "Submarine" : "Pop")?.play() }
        }
    }

    private func poly(_ pts: [NSPoint], _ c: NSColor) {
        let p = NSBezierPath(); p.move(to: pts[0]); for q in pts.dropFirst() { p.line(to: q) }; p.close()
        c.setFill(); p.fill()
    }

    override func draw(_ dirtyRect: NSRect) {
        let W = bounds.width, H = bounds.height
        // parete di fondo (prospettiva centrale)
        let back = NSRect(x: W * 0.28, y: H * 0.26, width: W * 0.44, height: H * 0.5)
        let concrete = NSColor(srgbRed: 0.42, green: 0.43, blue: 0.47, alpha: 1)
        poly([NSPoint(x: 0, y: 0), NSPoint(x: W, y: 0), NSPoint(x: back.maxX, y: back.minY), NSPoint(x: back.minX, y: back.minY)],
             NSColor(srgbRed: 0.27, green: 0.28, blue: 0.31, alpha: 1))                                   // pavimento
        poly([NSPoint(x: 0, y: H), NSPoint(x: W, y: H), NSPoint(x: back.maxX, y: back.maxY), NSPoint(x: back.minX, y: back.maxY)],
             NSColor(srgbRed: 0.33, green: 0.34, blue: 0.38, alpha: 1))                                   // soffitto
        poly([NSPoint(x: 0, y: 0), NSPoint(x: back.minX, y: back.minY), NSPoint(x: back.minX, y: back.maxY), NSPoint(x: 0, y: H)],
             concrete.blended(withFraction: 0.15, of: .black) ?? concrete)                               // parete sinistra
        poly([NSPoint(x: W, y: 0), NSPoint(x: back.maxX, y: back.minY), NSPoint(x: back.maxX, y: back.maxY), NSPoint(x: W, y: H)],
             concrete.blended(withFraction: 0.25, of: .black) ?? concrete)                               // parete destra
        concrete.setFill(); NSBezierPath.fill(back)
        // cassero: righe delle tavole e fori dei distanziatori
        NSColor(white: 0, alpha: 0.12).setStroke()
        var y = back.minY + 18
        while y < back.maxY {
            let l = NSBezierPath(); l.move(to: NSPoint(x: back.minX, y: y)); l.line(to: NSPoint(x: back.maxX, y: y)); l.lineWidth = 0.6; l.stroke()
            y += 18
        }
        NSColor(white: 0, alpha: 0.3).setFill()
        for i in 0..<4 { for j in 0..<3 {
            let cx = back.minX + back.width * (CGFloat(i) + 0.5) / 4, cy = back.minY + back.height * (CGFloat(j) + 0.5) / 3
            NSBezierPath(ovalIn: NSRect(x: cx - 3, y: cy - 3, width: 6, height: 6)).fill()
        } }
        // lucernario e fascio di luce
        let sky = [NSPoint(x: W * 0.4, y: H * 0.93), NSPoint(x: W * 0.6, y: H * 0.93), NSPoint(x: W * 0.58, y: H * 0.84), NSPoint(x: W * 0.42, y: H * 0.84)]
        poly(sky, NSColor(srgbRed: 0.75 + 0.25 * flash, green: 0.82 - 0.5 * flash, blue: 0.95 - 0.6 * flash, alpha: 1))
        let beam = NSBezierPath()
        beam.move(to: sky[3]); beam.line(to: sky[2]); beam.line(to: NSPoint(x: W * 0.66, y: H * 0.08)); beam.line(to: NSPoint(x: W * 0.38, y: H * 0.08)); beam.close()
        NSGradient(colors: [NSColor(srgbRed: 0.8, green: 0.85, blue: 1, alpha: 0.22), NSColor(srgbRed: 0.8, green: 0.85, blue: 1, alpha: 0.02)])?.draw(in: beam, angle: -90)
        // lucine sulla parete, con le lettere: compitano la parola della settimana
        let word = Array(RoomView.words[abs(RoomView.week) % RoomView.words.count])
        let letters = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
        let k = Int(t / 0.9) % (word.count + 2)
        let showing = k < word.count
        let lit: Character? = showing ? word[k] : nil
        let bulbs = [NSColor.red, .yellow, .green, .blue, .orange, .magenta]
        for (i, ch) in letters.enumerated() {
            let row = i / 13, col = i % 13
            let x = back.minX + 14 + CGFloat(col) * (back.width - 28) / 12
            let yy = back.maxY - 22 - CGFloat(row) * 34
            let on = showing && ch == lit
            bulbs[i % bulbs.count].withAlphaComponent(on ? 1 : 0.22).setFill()
            NSBezierPath(ovalIn: NSRect(x: x - 4, y: yy, width: 8, height: 11)).fill()
            if on { bulbs[i % bulbs.count].withAlphaComponent(0.35).setFill(); NSBezierPath(ovalIn: NSRect(x: x - 12, y: yy - 8, width: 24, height: 27)).fill() }
            NSAttributedString(string: String(ch), attributes: [.font: NSFont(name: "Chalkduster", size: 10) ?? NSFont.systemFont(ofSize: 10),
                                                                .foregroundColor: NSColor(white: 0.1, alpha: 0.8)]).draw(at: NSPoint(x: x - 4, y: yy - 13))
        }
        // porta
        doorRect = NSRect(x: back.minX + back.width * 0.1, y: back.minY, width: back.width * 0.2, height: back.height * 0.55)
        NSColor(srgbRed: 0.18, green: 0.17, blue: 0.18, alpha: 1).setFill(); NSBezierPath.fill(doorRect.insetBy(dx: -4, dy: -2))
        if doorOpen {
            NSGradient(colors: [NSColor(srgbRed: 0.6, green: 0.05, blue: 0.05, alpha: 1), NSColor(srgbRed: 0.05, green: 0, blue: 0.02, alpha: 1)])?
                .draw(in: doorRect, relativeCenterPosition: NSPoint(x: 0, y: -0.3))
            let a = RoomView.apparitions[abs(RoomView.week) % RoomView.apparitions.count]
            let e = NSAttributedString(string: a.0, attributes: [.font: NSFont.systemFont(ofSize: min(46, doorRect.width * 0.5))])
            e.draw(at: NSPoint(x: doorRect.midX - e.size().width / 2, y: doorRect.midY - e.size().height / 2 + 10))
            let p = NSMutableParagraphStyle(); p.alignment = .center
            let cap = NSAttributedString(string: a.1, attributes: [.font: Style.font(12, medium: true), .foregroundColor: NSColor(white: 0.95, alpha: 1), .paragraphStyle: p])
            cap.draw(with: NSRect(x: W * 0.2, y: back.minY - 64, width: W * 0.6, height: 54), options: [.usesLineFragmentOrigin])
        } else {
            NSColor(srgbRed: 0.5, green: 0.48, blue: 0.45, alpha: 1).setFill(); NSBezierPath.fill(doorRect)
            NSColor(srgbRed: 0.9, green: 0.15, blue: 0.1, alpha: 0.5 + 0.3 * CGFloat(sin(t * 2))).setFill()
            NSBezierPath.fill(NSRect(x: doorRect.minX, y: doorRect.minY, width: doorRect.width, height: 2))     // luce rossa sotto la porta
            NSColor(white: 0.15, alpha: 1).setFill()
            NSBezierPath(ovalIn: NSRect(x: doorRect.maxX - 12, y: doorRect.midY - 3, width: 6, height: 6)).fill()
        }
        // poltrona
        let ax = W * 0.6, ay = H * 0.16, aw = W * 0.16, ah = H * 0.12
        let chair = NSColor(srgbRed: 0.24, green: 0.16, blue: 0.13, alpha: 1)
        chair.setFill()
        NSBezierPath(roundedRect: NSRect(x: ax, y: ay + ah * 0.35, width: aw, height: ah * 0.9), xRadius: 8, yRadius: 8).fill()          // schienale
        (chair.blended(withFraction: 0.2, of: .white) ?? chair).setFill()
        NSBezierPath(roundedRect: NSRect(x: ax + aw * 0.08, y: ay + ah * 0.1, width: aw * 0.84, height: ah * 0.4), xRadius: 6, yRadius: 6).fill()  // seduta
        chair.setFill()
        NSBezierPath(roundedRect: NSRect(x: ax - aw * 0.06, y: ay, width: aw * 0.16, height: ah * 0.75), xRadius: 6, yRadius: 6).fill()
        NSBezierPath(roundedRect: NSRect(x: ax + aw * 0.9, y: ay, width: aw * 0.16, height: ah * 0.75), xRadius: 6, yRadius: 6).fill()
        NSColor(white: 0, alpha: 0.25).setFill()
        NSBezierPath(ovalIn: NSRect(x: ax - aw * 0.1, y: ay - 10, width: aw * 1.2, height: 16)).fill()
        // atmosfera del Sottosopra: velo freddo, lampo rosso, spore
        NSColor(srgbRed: 0.05, green: 0.08, blue: 0.2, alpha: 0.38).setFill(); NSBezierPath.fill(bounds)
        if flash > 0.02 { NSColor(srgbRed: 0.9, green: 0.1, blue: 0.1, alpha: 0.28 * flash).setFill(); NSBezierPath.fill(bounds) }
        for s in spores {
            NSColor(white: 0.92, alpha: 0.55).setFill()
            NSBezierPath(ovalIn: NSRect(x: s.x * W, y: s.y * H, width: s.r, height: s.r)).fill()
        }
        // didascalie
        let small: [NSAttributedString.Key: Any] = [.font: Style.font(11, medium: true), .foregroundColor: NSColor(white: 0.85, alpha: 0.85)]
        NSAttributedString(string: "DIETRO L'INTERFACCIA  ·  clic sulla porta", attributes: small).draw(at: NSPoint(x: 18, y: H - 28))
        let ex = NSAttributedString(string: "↩︎  Torna in ufficio (Esc)", attributes: small)
        exitRect = NSRect(x: W - ex.size().width - 22, y: 14, width: ex.size().width + 8, height: ex.size().height + 6)
        ex.draw(at: NSPoint(x: exitRect.minX + 4, y: exitRect.minY + 3))
    }
}
