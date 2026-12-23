import Cocoa

/// Lancio: una pallina di carta (o un aeroplanino) parte dallo schermo di chi lancia verso la scrivania del collega,
/// nella direzione vera della pianta, ed entra nel suo schermo dal lato da cui arriva, dopo il tempo del volo.
/// Il testo, se c'è, arriva anche come messaggio normale nella chat, quindi non si perde.
enum Lancio {
    enum Kind: String { case carta, aereo }

    static let outTime = 0.9        // secondi di volo sullo schermo di chi lancia
    static let speed = 9.0          // metri al secondo tra una scrivania e l'altra

    /// Direzione sullo schermo (y in alto) e distanza in metri da un Mac a un altro, secondo la pianta.
    static func path(from a: String, to b: String) -> (dir: CGVector, meters: Double) {
        let v = Pianta.vector(from: Pianta.place(a), to: Pianta.place(b))
        var m = 8.0
        if let d = Pianta.drawing { m = v.dist * Double(hypot(d.w, d.h)) }
        guard v.dir.dx != 0 || v.dir.dy != 0 else { return (CGVector(dx: 1, dy: 0), max(2, m)) }
        return (CGVector(dx: v.dir.dx, dy: -v.dir.dy), max(1, m))
    }

    /// Lancia al collega della conversazione diretta.
    static func throwTo(_ peer: String, kind: Kind, text: String?) {
        let core = AppCore.shared
        if let t = text?.trimmingCharacters(in: .whitespacesAndNewlines), !t.isEmpty {
            core.sendText(t, to: ConvRef(kind: .direct, id: peer))
        }
        animate(to: peer, kind: kind)
    }

    /// Solo il volo (per esempio l'aeroplanino a catena): esce dal mio schermo e, se il collega è acceso, entra nel suo.
    static func animate(to peer: String, kind: Kind) {
        let core = AppCore.shared
        let p = path(from: core.myId, to: peer)
        TossOverlay.play(kind: kind, outgoing: true, dir: p.dir, delay: 0)
        guard core.net.isOnline(peer), core.peerCan(peer, "lancio") else { return }
        var h = WireHeader(type: "toss", fromId: core.myId, fromName: core.myName)
        h.text = kind.rawValue
        h.date = Date()
        core.net.send(to: peer, header: h, fileURL: nil, label: "") { _ in }
    }

    static func receive(_ h: WireHeader) {
        let core = AppCore.shared
        let sent = h.date ?? Date()
        guard Date().timeIntervalSince(sent) < 15 else { return }      // arrivato troppo tardi: niente animazione
        let p = path(from: h.fromId, to: core.myId)
        let arrive = sent.addingTimeInterval(outTime + p.meters / speed)
        TossOverlay.play(kind: Kind(rawValue: h.text ?? "") ?? .carta, outgoing: false, dir: p.dir,
                         delay: max(0, arrive.timeIntervalSinceNow))
    }
}

/// Finestra trasparente sopra a tutto, che non prende i clic: ci vola la pallina.
final class TossOverlay: NSWindow {
    private static var live: [TossOverlay] = []

    static func play(kind: Lancio.Kind, outgoing: Bool, dir: CGVector, delay: Double) {
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) {
            guard let s = NSScreen.main else { return }
            let w = TossOverlay(screen: s, kind: kind, outgoing: outgoing, dir: dir)
            live.append(w)
            w.orderFrontRegardless()
        }
    }

    private let view: TossView

    init(screen: NSScreen, kind: Lancio.Kind, outgoing: Bool, dir: CGVector) {
        view = TossView(frame: NSRect(origin: .zero, size: screen.frame.size), kind: kind, outgoing: outgoing, dir: dir)
        super.init(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        ignoresMouseEvents = true
        level = .statusBar
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary]
        isReleasedWhenClosed = false
        contentView = view
        view.onDone = { [weak self] in
            guard let self = self else { return }
            self.orderOut(nil)
            TossOverlay.live.removeAll { $0 === self }
        }
        view.start()
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
}

private final class TossView: NSView {
    var onDone: (() -> Void)?
    private let kind: Lancio.Kind
    private let outgoing: Bool
    private let dir: CGVector
    private var t0 = Date()
    private var timer: Timer?
    private var landSound = false
    private let seed = Int.random(in: 0..<1_000_000)
    private lazy var ball: NSBezierPath = makeBall()

    init(frame: NSRect, kind: Lancio.Kind, outgoing: Bool, dir: CGVector) {
        self.kind = kind; self.outgoing = outgoing
        let n = max(0.0001, hypot(dir.dx, dir.dy))
        self.dir = CGVector(dx: dir.dx / n, dy: dir.dy / n)
        super.init(frame: frame)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    func start() {
        t0 = Date()
        let tm = Timer(timeInterval: 1.0 / 60, repeats: true) { [weak self] _ in self?.needsDisplay = true }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
        if AppCore.shared.soundsOn { _ = NSSound(named: outgoing ? "Morse" : "Bottle")?.play() }
    }

    private var size: CGFloat { return min(bounds.width, bounds.height) * 0.045 }

    /// Pallina di carta accartocciata: contorno irregolare, sempre uguale per questo lancio.
    private func makeBall() -> NSBezierPath {
        let p = NSBezierPath()
        let n = 14
        var r = [CGFloat]()
        var s = UInt64(seed)
        for _ in 0..<n { s = s &* 6364136223846793005 &+ 1442695040888963407; r.append(0.78 + CGFloat(s >> 40) / CGFloat(1 << 24) * 0.32) }
        for i in 0...n {
            let a = CGFloat(i % n) / CGFloat(n) * 2 * .pi
            let pt = NSPoint(x: cos(a) * r[i % n], y: sin(a) * r[i % n])
            if i == 0 { p.move(to: pt) } else { p.line(to: pt) }
        }
        p.close()
        return p
    }

    override func draw(_ dirtyRect: NSRect) {
        let t = Date().timeIntervalSince(t0)
        let b = bounds
        let R = hypot(b.width, b.height) * 0.6
        var pos = NSPoint.zero
        var rot: CGFloat = 0
        var alpha: CGFloat = 1
        var vel = dir
        if outgoing {
            // dal basso al centro verso il bordo, con un arco
            let u = CGFloat(min(1, t / Lancio.outTime))
            let start = NSPoint(x: b.midX, y: b.minY + b.height * 0.12)
            pos = NSPoint(x: start.x + dir.dx * R * u, y: start.y + dir.dy * R * u + b.height * 0.28 * sin(.pi * u))
            rot = u * 9
            vel = CGVector(dx: dir.dx, dy: dir.dy + 0.9 * cos(.pi * u))
            if t > Lancio.outTime + 0.1 { finish(); return }
        } else {
            // entra dal lato da cui arriva il collega, atterra, rimbalza due volte, si ferma e svanisce
            let land = NSPoint(x: b.midX - dir.dx * b.width * 0.12, y: b.minY + b.height * 0.16)
            let entry = NSPoint(x: land.x - dir.dx * R, y: land.y - dir.dy * R + b.height * 0.1)
            let fly = 0.75
            if t < fly {
                let u = CGFloat(t / fly)
                pos = NSPoint(x: entry.x + (land.x - entry.x) * u, y: entry.y + (land.y - entry.y) * u + b.height * 0.3 * sin(.pi * u))
                rot = u * 8
                vel = CGVector(dx: land.x - entry.x, dy: land.y - entry.y + b.height * 0.9 * cos(.pi * u))
            } else {
                if !landSound { landSound = true; if AppCore.shared.soundsOn { NSSound(named: "Pop")?.play() } }
                let tb = t - fly
                var hop: CGFloat = 0
                if tb < 0.35 { hop = sin(.pi * CGFloat(tb / 0.35)) * size * 2.2 }
                else if tb < 0.55 { hop = sin(.pi * CGFloat((tb - 0.35) / 0.2)) * size * 0.8 }
                let roll = CGFloat(min(tb, 0.9) / 0.9)
                pos = NSPoint(x: land.x + dir.dx * size * 3 * (1 - pow(1 - roll, 2)), y: land.y + hop)
                rot = 8 + roll * 2
                vel = CGVector(dx: dir.dx, dy: 0)
                if tb > 3.2 { alpha = CGFloat(max(0, 1 - (tb - 3.2) / 0.8)) }
                if tb > 4.0 { finish(); return }
            }
        }
        // ombra
        let sh = NSBezierPath(ovalIn: NSRect(x: pos.x - size, y: b.minY + b.height * 0.16 - size * 1.2, width: size * 2, height: size * 0.5))
        NSColor(white: 0, alpha: 0.12 * alpha).setFill(); sh.fill()
        NSGraphicsContext.saveGraphicsState()
        let tr = NSAffineTransform()
        tr.translateX(by: pos.x, yBy: pos.y)
        if kind == .aereo { tr.rotate(byRadians: atan2(vel.dy, vel.dx)) } else { tr.rotate(byRadians: rot) }
        tr.scale(by: size)
        tr.concat()
        if kind == .aereo { drawPlane(alpha) } else { drawBall(alpha) }
        NSGraphicsContext.restoreGraphicsState()
    }

    private func drawBall(_ a: CGFloat) {
        let paper = NSColor(srgbRed: 0.97, green: 0.96, blue: 0.93, alpha: a)
        if let g = NSGradient(colors: [paper, NSColor(srgbRed: 0.82, green: 0.81, blue: 0.78, alpha: a)]) {
            g.draw(in: ball, relativeCenterPosition: NSPoint(x: -0.35, y: 0.4))
        }
        NSColor(white: 0.35, alpha: 0.7 * a).setStroke()
        ball.lineWidth = 0.04; ball.stroke()
        // pieghe della carta
        let c = NSBezierPath()
        var s = UInt64(seed &+ 99)
        func rnd() -> CGFloat { s = s &* 6364136223846793005 &+ 1442695040888963407; return CGFloat(s >> 40) / CGFloat(1 << 24) * 1.4 - 0.7 }
        for _ in 0..<6 { c.move(to: NSPoint(x: rnd(), y: rnd())); c.line(to: NSPoint(x: rnd(), y: rnd())); c.line(to: NSPoint(x: rnd(), y: rnd())) }
        NSColor(white: 0.5, alpha: 0.45 * a).setStroke()
        c.lineWidth = 0.03; c.stroke()
        // un filo di vermiglio: è carta di Hyper+
        let mark = NSBezierPath(); mark.move(to: NSPoint(x: -0.3, y: -0.2)); mark.line(to: NSPoint(x: 0.25, y: 0.05))
        Style.accent.withAlphaComponent(0.8 * a).setStroke(); mark.lineWidth = 0.06; mark.stroke()
    }

    private func drawPlane(_ a: CGFloat) {
        let top = NSBezierPath()
        top.move(to: NSPoint(x: 1.6, y: 0)); top.line(to: NSPoint(x: -1.2, y: 0.9)); top.line(to: NSPoint(x: -0.7, y: 0)); top.close()
        let low = NSBezierPath()
        low.move(to: NSPoint(x: 1.6, y: 0)); low.line(to: NSPoint(x: -1.2, y: -0.5)); low.line(to: NSPoint(x: -0.7, y: 0)); low.close()
        NSColor(srgbRed: 0.98, green: 0.97, blue: 0.95, alpha: a).setFill(); top.fill()
        NSColor(srgbRed: 0.84, green: 0.83, blue: 0.8, alpha: a).setFill(); low.fill()
        NSColor(white: 0.3, alpha: 0.8 * a).setStroke()
        top.lineWidth = 0.04; low.lineWidth = 0.04; top.stroke(); low.stroke()
        let fold = NSBezierPath(); fold.move(to: NSPoint(x: 1.6, y: 0)); fold.line(to: NSPoint(x: -0.7, y: 0))
        Style.accent.withAlphaComponent(0.9 * a).setStroke(); fold.lineWidth = 0.05; fold.stroke()
    }

    private func finish() {
        timer?.invalidate(); timer = nil
        onDone?()
    }
}
