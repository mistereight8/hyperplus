import Cocoa
import IOKit.pwr_mgt
import Quartz

// L'onda dello studio.
//
// Pianta: ognuno trascina i computer dello studio nella loro posizione (si condivide tra i Mac come le pratiche).
// In chat: un messaggio a "Tutti" non arriva su tutti gli schermi nello stesso istante, parte dalla scrivania di chi
// scrive e si allarga per lo studio: chi è vicino lo vede prima, sullo schermo entra un'onda vermiglia dal lato da
// cui arriva. Inaugurazione (/inaugurazione, modalità segreta): tutti i Mac a schermo intero con il logo dello studio;
// un fronte d'onda attraversa la pianta a ciclo continuo e accende gli schermi uno dopo l'altro, nell'ordine in cui
// stanno nella stanza. Esc (o un clic) chiude su quel Mac; "/inaugurazione stop" chiude su tutti.

enum Pianta {
    static let col = "pianta"

    /// Posizione nella pianta (0…1, origine in alto a sinistra), se qualcuno l'ha messa.
    static func position(_ id: String) -> CGPoint? {
        guard let r = SharedDB.shared.recs["pianta-" + id], SharedDB.val(r, "_del") != "1",
              let x = Double(SharedDB.val(r, "x")), let y = Double(SharedDB.val(r, "y")) else { return nil }
        return CGPoint(x: min(1, max(0, x)), y: min(1, max(0, y)))
    }

    static func set(_ id: String, name: String, _ p: CGPoint?) {
        if let p = p {
            SharedDB.shared.set("pianta-" + id, col: col, ["_del": "0", "_team": "tutti", "nome": name,
                                                           "x": String(format: "%.4f", Double(p.x)), "y": String(format: "%.4f", Double(p.y))])
        } else {
            SharedDB.shared.set("pianta-" + id, col: col, ["_del": "1"])
        }
    }

    // MARK: Sfondo: la pianta vera dello studio (da PDF o immagine), condivisa tra i Mac come tratto su trasparente

    private static var bgCache: (key: String, image: NSImage?) = ("", nil)

    /// Disegno della pianta (tratto nero su trasparente: si ricolora con il tema), se qualcuno l'ha scelto.
    static var background: NSImage? {
        guard let r = SharedDB.shared.recs["pianta-sfondo"], SharedDB.val(r, "_del") != "1", !SharedDB.val(r, "png").isEmpty else { return nil }
        let b64 = SharedDB.val(r, "png")
        let key = String(b64.count) + (r.f["png"].map { String($0.s.c) + $0.s.n } ?? "")
        if bgCache.key == key { return bgCache.image }
        let img = Data(base64Encoded: b64).flatMap { NSImage(data: $0) }
        bgCache = (key, img)
        return img
    }

    /// Larghezza / altezza della pianta: serve a misurare le distanze nelle giuste proporzioni.
    static var aspect: CGFloat {
        if let v = drawing, v.h > 0 { return v.w / v.h }
        guard let b = background, b.size.height > 0 else { return 1.6 }
        return b.size.width / b.size.height
    }

    /// PDF (prima pagina) o immagine → tratto su trasparente, largo al massimo 2400 px.
    static func loadBackground(from url: URL) -> Data? {
        var draw: ((NSRect) -> Void)?
        var size = NSSize.zero
        if url.pathExtension.lowercased() == "pdf" {
            guard let doc = PDFDocument(url: url), let page = doc.page(at: 0) else { return nil }
            let b = page.bounds(for: .mediaBox)
            let rot = page.rotation % 180 != 0
            size = rot ? NSSize(width: b.height, height: b.width) : b.size
            draw = { r in
                guard let ctx = NSGraphicsContext.current?.cgContext else { return }
                ctx.saveGState()
                ctx.scaleBy(x: r.width / size.width, y: r.height / size.height)
                page.draw(with: .mediaBox, to: ctx)
                ctx.restoreGState()
            }
        } else {
            guard let img = NSImage(contentsOf: url), img.size.width > 0 else { return nil }
            size = img.size
            draw = { r in img.draw(in: r) }
        }
        guard size.width > 0, size.height > 0, let paint = draw else { return nil }
        let w = min(2400, max(800, Int(size.width * 2))), h = max(1, Int(CGFloat(w) * size.height / size.width))
        guard let src = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4,
                                         hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
              let ctx = NSGraphicsContext(bitmapImageRep: src) else { return nil }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = ctx
        NSColor.white.setFill()
        NSRect(x: 0, y: 0, width: w, height: h).fill()
        paint(NSRect(x: 0, y: 0, width: w, height: h))
        NSGraphicsContext.restoreGraphicsState()
        guard let dst = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4,
                                         hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
              let sp = src.bitmapData, let dp = dst.bitmapData else { return nil }
        let sbr = src.bytesPerRow, dbr = dst.bytesPerRow
        for y in 0..<h {
            for x in 0..<w {
                let i = y * sbr + x * 4
                let lum = 0.299 * Double(sp[i]) + 0.587 * Double(sp[i + 1]) + 0.114 * Double(sp[i + 2])
                let a = UInt8(max(0, min(255, (255 - lum) * 1.6)))
                let o = y * dbr + x * 4
                dp[o] = 0; dp[o + 1] = 0; dp[o + 2] = 0; dp[o + 3] = a
            }
        }
        return dst.representation(using: .png, properties: [:])
    }

    static func setBackground(_ png: Data?) {
        if let d = png {
            SharedDB.shared.set("pianta-sfondo", col: col, ["_del": "0", "_team": "tutti", "png": d.base64EncodedString(), "vec": ""])
        } else {
            SharedDB.shared.set("pianta-sfondo", col: col, ["_del": "1", "png": "", "vec": ""])
        }
    }

    // MARK: Pianta disegnata (file .hppianta): muri, vetrate, arredi, esterni e nomi in metri; l'app la disegna
    // con i colori del tema, quindi resta nitida a ogni zoom e cambia con chiaro/scuro e con le epoche.

    private static var vecCache: (key: String, plan: PlanDrawing?) = ("", nil)

    static var drawing: PlanDrawing? {
        guard let r = SharedDB.shared.recs["pianta-sfondo"], SharedDB.val(r, "_del") != "1" else { return nil }
        let js = SharedDB.val(r, "vec")
        guard !js.isEmpty else { return nil }
        let key = String(js.count) + (r.f["vec"].map { String($0.s.c) + $0.s.n } ?? "")
        if vecCache.key == key { return vecCache.plan }
        let p = PlanDrawing(json: Data(js.utf8))
        vecCache = (key, p)
        return p
    }

    static func setDrawing(_ json: Data) {
        SharedDB.shared.set("pianta-sfondo", col: col, ["_del": "0", "_team": "tutti", "png": "", "vec": String(decoding: json, as: UTF8.self)])
    }

    /// Distanza nella pianta in proporzione reale (0…1 = diagonale), e direzione.
    static func vector(from a: CGPoint, to b: CGPoint) -> (dist: Double, dir: CGVector) {
        let k = aspect
        let dx = (b.x - a.x) * k, dy = b.y - a.y
        let d = sqrt(dx * dx + dy * dy)
        let diag = sqrt(k * k + 1)
        return (Double(d / diag), d < 0.0001 ? CGVector(dx: 0, dy: 0) : CGVector(dx: dx / d, dy: dy / d))
    }

    /// Posizione da usare per l'onda: quella della pianta, oppure una di ripiego in fila per nome (così l'inaugurazione
    /// funziona anche prima di disegnare la pianta).
    static func place(_ id: String) -> CGPoint {
        if let p = position(id) { return p }
        let core = AppCore.shared
        let ids = ([core.myId] + core.store.peers.keys.filter { $0 != core.myId }).sorted { core.peerName($0) < core.peerName($1) }
        let i = ids.firstIndex(of: id) ?? 0
        return CGPoint(x: (Double(i) + 0.5) / Double(max(1, ids.count)), y: 0.5)
    }
}

final class Onda: NSObject {
    static let shared = Onda()
    private let core = AppCore.shared

    /// Onda per i messaggi a "Tutti" (si spegne dal menu).
    static var enabled: Bool {
        get { return UserDefaults.standard.object(forKey: "hp.onda") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "hp.onda") }
    }

    // MARK: - In chat

    private var lastWave = Date.distantPast

    /// Messaggio a "Tutti": l'onda arriva su questo schermo con il ritardo della distanza da chi l'ha scritto.
    func messageToAll(from sender: String, sentAt: Date) {
        guard Onda.enabled, Date().timeIntervalSince(sentAt) < 20, Date().timeIntervalSince(lastWave) > 4 else { return }
        lastWave = Date()
        let v = Pianta.vector(from: Pianta.place(sender), to: Pianta.place(core.myId))
        // circa 1,2 secondi per attraversare tutta la pianta in diagonale
        let at = sentAt.addingTimeInterval(sender == core.myId ? 0 : 0.12 + v.dist * 1.1)
        let dir = v.dist < 0.01 ? CGVector(dx: 0, dy: 0) : v.dir
        let delay = max(0, at.timeIntervalSinceNow)
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) {
            WaveOverlay.play(direction: dir, fromHere: sender == self.core.myId)
        }
    }

    // MARK: - Inaugurazione

    static let period = 7.0
    private var loopWindows: [LoopWindow] = []
    private var assertion: IOPMAssertionID = 0

    var looping: Bool { return !loopWindows.isEmpty }
    /// Istante zero del loop in corso: un Mac che entra dopo riceve questo e si mette allo stesso punto del ciclo.
    private var loopT0: Date?

    /// Un Mac è appena comparso in rete: se qui l'inaugurazione è in corso, lo aggancio al loop.
    /// Aspetto il suo saluto (che porta le capacità); se è una versione senza onda non gli mando nulla.
    func peerJoined(_ id: String, attempt: Int = 0) {
        guard looping, let t0 = loopT0 else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
            guard let self = self, self.looping, self.loopT0 == t0, self.core.net.onlineIds.contains(id) else { return }
            guard self.core.peerCan(id, "onda") else {
                if attempt < 3 { self.peerJoined(id, attempt: attempt + 1) }
                return
            }
            var h = WireHeader(type: "waveloop", fromId: self.core.myId, fromName: self.core.myName)
            h.text = "start"
            h.date = t0
            self.core.net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
        }
    }

    /// Parte (o si ferma) su tutti i Mac in rete, allo stesso istante.
    func broadcastLoop(_ on: Bool) {
        let t0 = Date().addingTimeInterval(on ? 1.5 : 0)
        var h = WireHeader(type: "waveloop", fromId: core.myId, fromName: core.myName)
        h.text = on ? "start" : "stop"
        h.date = t0
        for p in core.net.onlineIds where core.peerCan(p, "onda") { core.net.send(to: p, header: h, fileURL: nil, label: "") { _ in } }
        if on { startLoop(t0) } else { stopLoop() }
    }

    func receiveLoop(_ h: WireHeader) {
        if h.text == "start" {
            let t0 = h.date ?? Date()
            // più Mac possono agganciarmi insieme: se sono già sullo stesso loop non riparto (niente sfarfallio)
            if looping, let cur = loopT0, abs(cur.timeIntervalSince(t0)) < 0.05 { return }
            startLoop(t0)
        } else { stopLoop() }
    }

    func startLoop(_ t0: Date) {
        stopLoop()
        loopT0 = t0
        let me = Pianta.place(core.myId)
        for s in NSScreen.screens {
            let w = LoopWindow(screen: s, t0: t0, place: me)
            w.onClose = { [weak self] in self?.stopLoop() }
            loopWindows.append(w)
            w.makeKeyAndOrderFront(nil)
        }
        NSApp.activate(ignoringOtherApps: true)
        NSCursor.hide()
        // schermi sempre accesi finché dura
        _ = IOPMAssertionCreateWithName(kIOPMAssertionTypeNoDisplaySleep as CFString, IOPMAssertionLevel(kIOPMAssertionLevelOn),
                                        "Hyper+: inaugurazione" as CFString, &assertion)
    }

    func stopLoop() {
        loopT0 = nil
        guard !loopWindows.isEmpty else { return }
        let ws = loopWindows
        loopWindows = []
        ws.forEach { $0.stop(); $0.orderOut(nil) }
        NSCursor.unhide()
        if assertion != 0 { IOPMAssertionRelease(assertion); assertion = 0 }
    }
}

// MARK: - Onda sullo schermo (messaggi a "Tutti")

/// Finestra trasparente sopra a tutto, che non prende i clic: una fascia vermiglia attraversa lo schermo
/// nella direzione da cui arriva il messaggio (o si allarga dal centro, per chi l'ha scritto).
final class WaveOverlay: NSWindow {
    private static var current: [WaveOverlay] = []
    private let view: WaveView

    static func play(direction: CGVector, fromHere: Bool) {
        guard let s = NSScreen.main else { return }
        let w = WaveOverlay(screen: s, direction: direction, ring: fromHere || (direction.dx == 0 && direction.dy == 0))
        current.append(w)
        w.orderFrontRegardless()
        w.view.start { [weak w] in
            guard let w = w else { return }
            w.orderOut(nil)
            WaveOverlay.current.removeAll { $0 === w }
        }
    }

    private init(screen: NSScreen, direction: CGVector, ring: Bool) {
        view = WaveView(frame: NSRect(origin: .zero, size: screen.frame.size), direction: direction, ring: ring)
        super.init(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        isReleasedWhenClosed = false
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        ignoresMouseEvents = true
        level = .statusBar
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        contentView = view
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
}

private final class WaveView: NSView {
    private let dir: CGVector     // direzione di arrivo nella pianta (x a destra, y in basso)
    private let ring: Bool
    private var t: Double = 0
    private var timer: Timer?
    private var started = Date()
    private var done: (() -> Void)?
    static let duration = 1.25

    init(frame: NSRect, direction: CGVector, ring: Bool) {
        dir = direction
        self.ring = ring
        super.init(frame: frame)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    func start(_ done: @escaping () -> Void) {
        self.done = done
        started = Date()
        let tm = Timer(timeInterval: 1.0 / 60, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
    }

    private func tick() {
        t = Date().timeIntervalSince(started) / WaveView.duration
        if t >= 1 { timer?.invalidate(); timer = nil; done?(); return }
        needsDisplay = true
    }

    override func draw(_ dirtyRect: NSRect) {
        let b = bounds
        let fade = CGFloat(sin(Double.pi * min(1, max(0, t))))   // entra e si spegne
        let acc = Style.accent
        guard let g = NSGradient(colors: [acc.withAlphaComponent(0), acc.withAlphaComponent(0.32 * fade), acc.withAlphaComponent(0)]) else { return }
        if ring {
            // dalla mia scrivania: un anello che si allarga dal centro dello schermo
            let maxR = hypot(b.width, b.height) / 2
            let r = CGFloat(t) * maxR * 1.1
            let band: CGFloat = 140
            let path = NSBezierPath(ovalIn: NSRect(x: b.midX - r, y: b.midY - r, width: 2 * r, height: 2 * r))
            path.append(NSBezierPath(ovalIn: NSRect(x: b.midX - max(0, r - band), y: b.midY - max(0, r - band), width: 2 * max(0, r - band), height: 2 * max(0, r - band))).reversed)
            g.draw(in: path, relativeCenterPosition: .zero)
            acc.withAlphaComponent(0.45 * fade).setStroke()
            let edge = NSBezierPath(ovalIn: NSRect(x: b.midX - r, y: b.midY - r, width: 2 * r, height: 2 * r))
            edge.lineWidth = 1.5
            edge.stroke()
            return
        }
        // fascia che attraversa lo schermo: entra dal lato da cui arriva il messaggio
        // (la pianta ha y verso il basso, lo schermo verso l'alto)
        let ux = dir.dx, uy = -dir.dy
        let angle = atan2(uy, ux) * 180 / .pi
        let diag = hypot(b.width, b.height)
        let pos = (CGFloat(t) * 1.4 - 0.2) * diag - diag / 2   // centro della fascia lungo la direzione
        let band = diag * 0.22
        NSGraphicsContext.saveGraphicsState()
        let tr = NSAffineTransform()
        tr.translateX(by: b.midX, yBy: b.midY)
        tr.rotate(byDegrees: angle)
        tr.concat()
        g.draw(in: NSRect(x: pos - band / 2, y: -diag, width: band, height: 2 * diag), angle: 0)
        acc.withAlphaComponent(0.5 * fade).setFill()
        NSBezierPath.fill(NSRect(x: pos + band * 0.12, y: -diag, width: 1.5, height: 2 * diag))
        NSGraphicsContext.restoreGraphicsState()
    }
}

// MARK: - Inaugurazione: schermo intero con il logo e il fronte d'onda

private final class LoopWindow: NSWindow {
    var onClose: (() -> Void)?
    private let loopView: LoopView

    init(screen: NSScreen, t0: Date, place: CGPoint) {
        loopView = LoopView(frame: NSRect(origin: .zero, size: screen.frame.size), t0: t0, place: place)
        super.init(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        isReleasedWhenClosed = false
        backgroundColor = .black
        level = .screenSaver
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        contentView = loopView
        loopView.start()
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override var canBecomeKey: Bool { return true }
    override func keyDown(with event: NSEvent) { if event.keyCode == 53 { onClose?() } }   // Esc
    override func mouseDown(with event: NSEvent) { onClose?() }
    func stop() { loopView.stop() }
}

private final class LoopView: NSView {
    private let t0: Date
    private let place: CGPoint
    private var timer: Timer?
    private let logo: NSImage?

    init(frame: NSRect, t0: Date, place: CGPoint) {
        self.t0 = t0
        self.place = place
        logo = Style.currentLogo()
        super.init(frame: frame)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    func start() {
        let tm = Timer(timeInterval: 1.0 / 60, repeats: true) { [weak self] _ in self?.needsDisplay = true }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
    }
    func stop() { timer?.invalidate(); timer = nil }

    /// Logo monocromatico ricolorato (bianco su nero, vermiglio quando passa l'onda).
    private func tinted(_ img: NSImage, _ c: NSColor) -> NSImage {
        let out = NSImage(size: img.size)
        out.lockFocus()
        img.draw(in: NSRect(origin: .zero, size: img.size))
        c.set()
        NSRect(origin: .zero, size: img.size).fill(using: .sourceAtop)
        out.unlockFocus()
        return out
    }

    override func draw(_ dirtyRect: NSRect) {
        let b = bounds
        NSColor.black.setFill()
        NSBezierPath.fill(b)
        let acc = NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 1)
        let el = Date().timeIntervalSince(t0)
        guard el >= 0 else { drawLogo(b, glow: 0, acc: acc); return }
        let cycle = Int(el / Onda.period)
        let ph = (el.truncatingRemainder(dividingBy: Onda.period)) / Onda.period   // 0…1
        var glow: CGFloat = 0
        if cycle % 2 == 0 {
            // giro pari: un fronte attraversa la stanza da sinistra a destra (−0,2 → 1,2 della pianta)
            let front = -0.2 + ph * 1.4
            let w = 0.18   // larghezza della pianta che corrisponde a uno schermo
            let u = (front - (Double(place.x) - w / 2)) / w          // 0…1 mentre il fronte passa su questo schermo
            if u > -0.6 && u < 1.6 {
                let x = CGFloat(u) * b.width
                drawBand(at: x, in: b, acc: acc, vertical: true)
                glow = CGFloat(max(0, 1 - abs(u - 0.5) * 1.6))
            }
        } else {
            // giro dispari: un anello parte dal centro della stanza e si allarga
            let v = Pianta.vector(from: CGPoint(x: 0.5, y: 0.5), to: place)
            let d = v.dist * 2
            let dx = Double(v.dir.dx), dy = Double(v.dir.dy)
            let r = ph * 0.95
            let u = (r - (d - 0.09)) / 0.18
            if u > -0.6 && u < 1.6 {
                let ang = atan2(dy, dx)
                // il fronte entra dal lato opposto al centro della stanza
                let along = CGFloat(u) * (b.width + b.height) / 2
                drawRingFront(progress: along, angle: CGFloat(ang), in: b, acc: acc)
                glow = CGFloat(max(0, 1 - abs(u - 0.5) * 1.6))
            }
        }
        drawLogo(b, glow: glow, acc: acc)
    }

    private func drawBand(at x: CGFloat, in b: NSRect, acc: NSColor, vertical: Bool) {
        let band = b.width * 0.5
        if let g = NSGradient(colors: [acc.withAlphaComponent(0), acc.withAlphaComponent(0.55), acc.withAlphaComponent(0)]) {
            g.draw(in: NSRect(x: x - band / 2, y: b.minY, width: band, height: b.height), angle: 0)
        }
        acc.setFill()
        NSBezierPath.fill(NSRect(x: x + band * 0.1, y: b.minY, width: 2, height: b.height))
    }

    private func drawRingFront(progress: CGFloat, angle: CGFloat, in b: NSRect, acc: NSColor) {
        // arco molto grande che entra dal lato da cui arriva l'onda
        let big = (b.width + b.height) * 1.5
        let ux = cos(angle), uy = -sin(angle)                     // verso schermo (y in alto)
        let cx = b.midX - ux * (big + b.width / 2 - progress), cy = b.midY - uy * (big + b.height / 2 - progress)
        let band: CGFloat = b.width * 0.35
        let outer = NSBezierPath(ovalIn: NSRect(x: cx - big, y: cy - big, width: 2 * big, height: 2 * big))
        outer.append(NSBezierPath(ovalIn: NSRect(x: cx - (big - band), y: cy - (big - band), width: 2 * (big - band), height: 2 * (big - band))).reversed)
        if let g = NSGradient(colors: [acc.withAlphaComponent(0), acc.withAlphaComponent(0.5), acc.withAlphaComponent(0)]) {
            NSGraphicsContext.saveGraphicsState()
            outer.addClip()
            let a = atan2(uy, ux) * 180 / .pi
            let tr = NSAffineTransform()
            tr.translateX(by: b.midX, yBy: b.midY)
            tr.rotate(byDegrees: a)
            tr.concat()
            let diag = hypot(b.width, b.height)
            g.draw(in: NSRect(x: progress - diag / 2 - band, y: -diag, width: band, height: 2 * diag), angle: 0)
            NSGraphicsContext.restoreGraphicsState()
        }
        acc.withAlphaComponent(0.9).setStroke()
        let edge = NSBezierPath(ovalIn: NSRect(x: cx - big, y: cy - big, width: 2 * big, height: 2 * big))
        edge.lineWidth = 2
        edge.stroke()
    }

    private func drawLogo(_ b: NSRect, glow: CGFloat, acc: NSColor) {
        let white = NSColor(white: 1, alpha: 0.88)
        let col = glow > 0 ? (white.blended(withFraction: glow, of: acc) ?? white) : white
        if let l = logo, l.size.width > 0 {
            let maxW = b.width * 0.42, maxH = b.height * 0.22
            let k = min(maxW / l.size.width, maxH / l.size.height)
            let sz = NSSize(width: l.size.width * k, height: l.size.height * k)
            tinted(l, col).draw(in: NSRect(x: b.midX - sz.width / 2, y: b.midY - sz.height / 2, width: sz.width, height: sz.height))
        } else {
            let t = NSAttributedString(string: "Hyper+", attributes: [.font: NSFont.systemFont(ofSize: b.height * 0.12, weight: .semibold), .foregroundColor: col])
            let sz = t.size()
            t.draw(at: NSPoint(x: b.midX - sz.width / 2, y: b.midY - sz.height / 2))
        }
    }
}

// MARK: - Pianta dello studio (editor)

final class PiantaWindow: NSObject, NSWindowDelegate {
    static let shared = PiantaWindow()
    private var panel: NSPanel?
    private var plan: PlanView?

    func show() {
        if panel == nil { build() }
        plan?.reload()
        NSApp.activate(ignoringOtherApps: true)
        panel?.makeKeyAndOrderFront(nil)
    }

    private func build() {
        let r = NSRect(x: 0, y: 0, width: 1100, height: 460)
        let p = NSPanel(contentRect: r, styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
        p.title = "Pianta dello studio"
        p.isReleasedWhenClosed = false
        p.hidesOnDeactivate = false
        p.minSize = NSSize(width: 520, height: 420)
        p.delegate = self
        let v = NSView(frame: r)
        let note = NSTextField(wrappingLabelWithString: "Trascina i computer nella loro posizione: la pianta è la stessa su tutti i Mac. Serve all'onda dei messaggi a «Tutti» e all'inaugurazione. Riporta un nome nella striscia in basso per toglierlo.")
        note.font = Style.font(11)
        note.textColor = Style.muted
        note.frame = NSRect(x: 18, y: r.height - 46, width: r.width - 36, height: 34)
        note.autoresizingMask = [.width, .minYMargin]
        v.addSubview(note)
        let pv = PlanView(frame: NSRect(x: 18, y: 52, width: r.width - 36, height: r.height - 110))
        pv.autoresizingMask = [.width, .height]
        v.addSubview(pv)
        plan = pv
        let pick = NSButton(title: "Scegli la pianta…", target: self, action: #selector(pickPlan))
        pick.bezelStyle = .rounded
        pick.frame = NSRect(x: r.width - 470, y: 12, width: 160, height: 30)
        pick.autoresizingMask = [.minXMargin, .maxYMargin]
        pick.toolTip = "PDF o immagine della pianta dell'ufficio: diventa lo sfondo su cui mettere i computer, su tutti i Mac"
        v.addSubview(pick)
        let clear = NSButton(title: "Togli la pianta", target: self, action: #selector(clearPlan))
        clear.bezelStyle = .rounded
        clear.frame = NSRect(x: r.width - 306, y: 12, width: 150, height: 30)
        clear.autoresizingMask = [.minXMargin, .maxYMargin]
        v.addSubview(clear)
        let test = NSButton(title: "Prova l'onda", target: self, action: #selector(testWave))
        test.bezelStyle = .rounded
        test.frame = NSRect(x: r.width - 150, y: 12, width: 132, height: 30)
        test.autoresizingMask = [.minXMargin, .maxYMargin]
        v.addSubview(test)
        let toggle = NSButton(checkboxWithTitle: "Onda per i messaggi a «Tutti»", target: self, action: #selector(toggleWave(_:)))
        toggle.state = Onda.enabled ? .on : .off
        toggle.frame = NSRect(x: 18, y: 16, width: 280, height: 22)
        toggle.autoresizingMask = [.maxYMargin]
        v.addSubview(toggle)
        p.contentView = v
        // la pianta è una striscia lunga: su uno schermo largo la finestra si allarga, così le postazioni sono più grandi
        if let vf = NSScreen.main?.visibleFrame, vf.width - 80 > r.width {
            p.setContentSize(NSSize(width: min(vf.width - 80, 1700), height: r.height))
        }
        p.center()
        panel = p
    }

    @objc private func testWave() { plan?.preview() }

    @objc private func pickPlan() {
        let op = NSOpenPanel()
        op.allowedFileTypes = ["hppianta", "json", "pdf", "png", "jpg", "jpeg", "tif", "tiff"]
        op.message = "Pianta dell'ufficio: file .hppianta (disegnata in stile Hyper+), PDF o immagine"
        guard op.runModal() == .OK, let u = op.url else { return }
        if ["hppianta", "json"].contains(u.pathExtension.lowercased()) {
            guard let d = try? Data(contentsOf: u), d.count < 400_000, PlanDrawing(json: d) != nil else {
                AppCore.shared.alert("Questo file non è una pianta di Hyper+."); return
            }
            Pianta.setDrawing(d)
            plan?.reload()
            return
        }
        guard let png = Pianta.loadBackground(from: u) else { AppCore.shared.alert("Questo file non si legge come pianta."); return }
        guard png.count < 3_000_000 else { AppCore.shared.alert("La pianta è troppo pesante: esportala più semplice (solo la planimetria)."); return }
        Pianta.setBackground(png)
        plan?.reload()
    }

    @objc private func clearPlan() {
        Pianta.setBackground(nil)
        plan?.reload()
    }
    @objc private func toggleWave(_ s: NSButton) { Onda.enabled = s.state == .on }
    func windowDidBecomeKey(_ notification: Notification) { plan?.reload() }
}

private final class PlanView: NSView {
    private struct Dot { let id: String; let name: String; var pos: CGPoint? }
    private var dots: [Dot] = []
    private var dragging: Int?
    private var hover: Int?
    private var dragPoint: NSPoint = .zero
    private var waveStart: Date?
    private var timer: Timer?
    override var isFlipped: Bool { return true }

    private var trayH: CGFloat { return 44 }
    /// Area della pianta: con lo sfondo prende le sue proporzioni, centrata nello spazio disponibile.
    private var planRect: NSRect {
        let avail = NSRect(x: 0, y: 0, width: bounds.width, height: bounds.height - trayH - 8)
        let size: NSSize
        if let v = Pianta.drawing { size = NSSize(width: v.w, height: v.h) }
        else if let bg = Pianta.background { size = bg.size }
        else { return avail }
        guard size.width > 0, size.height > 0 else { return avail }
        let k = min(avail.width / size.width, avail.height / size.height)
        let w = size.width * k, h = size.height * k
        return NSRect(x: avail.midX - w / 2, y: avail.midY - h / 2, width: w, height: h)
    }
    private var trayRect: NSRect { return NSRect(x: 0, y: bounds.height - trayH, width: bounds.width, height: trayH) }

    func reload() {
        let core = AppCore.shared
        var list = [Dot(id: core.myId, name: core.myName, pos: Pianta.position(core.myId))]
        for p in core.store.peers.values where p.id != core.myId {
            list.append(Dot(id: p.id, name: p.name, pos: Pianta.position(p.id)))
        }
        dots = list.sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
        needsDisplay = true
    }

    /// Raggio del pallino: nella striscia è grande con le iniziali; sulla pianta disegnata è in scala
    /// (circa una postazione, 0,6 m di diametro), così non copre le scrivanie e non si sovrappone.
    private func radius(_ d: Dot) -> CGFloat {
        guard d.pos != nil else { return 13 }
        if let v = Pianta.drawing, v.w > 0 { return max(5, min(11, 0.32 * (planRect.width - 28) / v.w)) }
        return 9
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        trackingAreas.forEach { removeTrackingArea($0) }
        addTrackingArea(NSTrackingArea(rect: bounds, options: [.mouseMoved, .mouseEnteredAndExited, .activeInKeyWindow, .inVisibleRect], owner: self, userInfo: nil))
    }
    private func hit(_ p: NSPoint) -> Int? {
        for (i, d) in dots.enumerated().reversed() {
            let c = point(d, i)
            if hypot(c.x - p.x, c.y - p.y) < max(radius(d) + 4, 9) { return i }
        }
        return nil
    }
    override func mouseMoved(with event: NSEvent) {
        let h = hit(convert(event.locationInWindow, from: nil))
        if h != hover { hover = h; needsDisplay = true }
    }
    override func mouseExited(with event: NSEvent) { if hover != nil { hover = nil; needsDisplay = true } }

    private func point(_ d: Dot, _ i: Int) -> NSPoint {
        if let p = d.pos { return NSPoint(x: planRect.minX + p.x * planRect.width, y: planRect.minY + p.y * planRect.height) }
        let unplaced = dots.enumerated().filter { $0.element.pos == nil }.map { $0.offset }
        let k = unplaced.firstIndex(of: i) ?? 0
        return NSPoint(x: trayRect.minX + 30 + CGFloat(k) * 92, y: trayRect.midY - 6)
    }

    override func draw(_ dirtyRect: NSRect) {
        let pr = planRect
        // carta millimetrata da disegno: fine ogni 5 %, più marcata ogni 25 %
        Style.paper.setFill()
        NSBezierPath.fill(pr)
        for i in 0...20 where Pianta.background == nil && Pianta.drawing == nil {
            let f = CGFloat(i) / 20
            let strong = i % 5 == 0
            (strong ? Style.rule : Style.rule.withAlphaComponent(0.35)).setStroke()
            let v = NSBezierPath(); v.move(to: NSPoint(x: pr.minX + f * pr.width, y: pr.minY)); v.line(to: NSPoint(x: pr.minX + f * pr.width, y: pr.maxY))
            v.lineWidth = strong ? 0.8 : 0.4; v.stroke()
            let h = NSBezierPath(); h.move(to: NSPoint(x: pr.minX, y: pr.minY + f * pr.height)); h.line(to: NSPoint(x: pr.maxX, y: pr.minY + f * pr.height))
            h.lineWidth = strong ? 0.8 : 0.4; h.stroke()
        }
        if let v = Pianta.drawing {
            v.draw(in: pr.insetBy(dx: 14, dy: 14), flipped: true)
        } else if let bg = Pianta.background {
            // tratto della pianta nel colore del tema
            let tinted = NSImage(size: bg.size)
            tinted.lockFocus()
            bg.draw(in: NSRect(origin: .zero, size: bg.size))
            Style.ink.withAlphaComponent(0.75).set()
            NSRect(origin: .zero, size: bg.size).fill(using: .sourceAtop)
            tinted.unlockFocus()
            tinted.draw(in: pr, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
        }
        Style.ink.setStroke()
        let frame = NSBezierPath(rect: pr.insetBy(dx: 0.5, dy: 0.5)); frame.lineWidth = 1.2; frame.stroke()
        // striscia dei computer non ancora messi
        Style.rule.withAlphaComponent(0.25).setFill()
        NSBezierPath(roundedRect: trayRect, xRadius: 8, yRadius: 8).fill()
        if !dots.contains(where: { $0.pos == nil }) {
            Style.label("Tutti i computer sono nella pianta", size: 11, color: Style.muted, spacing: 0.3)
                .draw(at: NSPoint(x: trayRect.minX + 14, y: trayRect.midY - 7))
        }
        // anteprima dell'onda dalla mia scrivania
        if let ws = waveStart, let me = dots.firstIndex(where: { $0.id == AppCore.shared.myId }) {
            let t = CGFloat(Date().timeIntervalSince(ws) / 1.4)
            let c = point(dots[me], me)
            let r = t * hypot(pr.width, pr.height)
            Style.accent.withAlphaComponent(0.6 * (1 - t)).setStroke()
            let ring = NSBezierPath(ovalIn: NSRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r))
            ring.lineWidth = 2
            NSGraphicsContext.saveGraphicsState(); NSBezierPath(rect: pr).addClip(); ring.stroke(); NSGraphicsContext.restoreGraphicsState()
        }
        var tag: (NSPoint, CGFloat, String)?
        for (i, d) in dots.enumerated() {
            let p = dragging == i ? dragPoint : point(d, i)
            let mine = d.id == AppCore.shared.myId
            // mentre lo trascini sulla pianta prende già la misura della postazione
            let onPlan = d.pos != nil || (dragging == i && planRect.contains(dragPoint))
            let r: CGFloat = onPlan ? radius(Dot(id: d.id, name: d.name, pos: .zero)) : 13
            let circle = NSBezierPath(ovalIn: NSRect(x: p.x - r, y: p.y - r, width: 2 * r, height: 2 * r))
            (mine ? Style.accent : Style.paper).setFill(); circle.fill()
            (mine ? Style.accent : Style.ink).setStroke(); circle.lineWidth = r < 8 ? 1 : 1.2; circle.stroke()
            if r >= 9 {
                let ini = Style.label(Style.initials(d.name), size: r >= 12 ? 10 : 8, color: mine ? .white : Style.ink, spacing: 0, medium: true)
                ini.draw(at: NSPoint(x: p.x - ini.size().width / 2, y: p.y - ini.size().height / 2))
            }
            if !onPlan {
                let n = Style.label(d.name, size: 10, color: Style.muted, spacing: 0.2)
                n.draw(at: NSPoint(x: p.x - min(n.size().width, 88) / 2, y: p.y + r + 2))
            } else if hover == i || dragging == i {
                tag = (p, r, d.name)
            }
        }
        // sulla pianta il nome compare solo sotto il puntatore, su un cartellino, così non si accavalla
        if let (p, r, name) = tag {
            let n = Style.label(name, size: 10, color: Style.ink, spacing: 0.2, medium: true)
            let sz = n.size()
            var box = NSRect(x: p.x - sz.width / 2 - 6, y: p.y - r - sz.height - 8, width: sz.width + 12, height: sz.height + 4)
            if box.minY < bounds.minY { box.origin.y = p.y + r + 4 }
            box.origin.x = min(max(box.minX, bounds.minX), bounds.maxX - box.width)
            Style.paper.setFill(); Style.ink.withAlphaComponent(0.5).setStroke()
            let bp = NSBezierPath(roundedRect: box, xRadius: 4, yRadius: 4); bp.lineWidth = 0.8; bp.fill(); bp.stroke()
            n.draw(at: NSPoint(x: box.minX + 6, y: box.minY + 2))
        }
    }

    override func mouseDown(with event: NSEvent) {
        let p = convert(event.locationInWindow, from: nil)
        if let i = hit(p) { dragging = i; dragPoint = p; needsDisplay = true }
    }
    override func mouseDragged(with event: NSEvent) {
        guard dragging != nil else { return }
        dragPoint = convert(event.locationInWindow, from: nil)
        needsDisplay = true
    }
    override func mouseUp(with event: NSEvent) {
        guard let i = dragging else { return }
        dragging = nil
        let p = convert(event.locationInWindow, from: nil)
        let pr = planRect
        if pr.contains(p) {
            let np = CGPoint(x: (p.x - pr.minX) / pr.width, y: (p.y - pr.minY) / pr.height)
            dots[i].pos = np
            Pianta.set(dots[i].id, name: dots[i].name, np)
        } else if trayRect.contains(p) {
            dots[i].pos = nil
            Pianta.set(dots[i].id, name: dots[i].name, nil)
        }
        needsDisplay = true
    }

    func preview() {
        waveStart = Date()
        timer?.invalidate()
        let tm = Timer(timeInterval: 1.0 / 60, repeats: true) { [weak self] t in
            guard let self = self, let ws = self.waveStart else { t.invalidate(); return }
            if Date().timeIntervalSince(ws) > 1.4 { self.waveStart = nil; t.invalidate() }
            self.needsDisplay = true
        }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
    }
}


/// Pianta in stile Hyper+: muri pieni in inchiostro, vetrate a filo, arredi sottili, esterni tratteggiati,
/// nomi delle stanze in maiuscoletto spaziato, un solo accento vermiglio (l'ingresso). Coordinate in metri,
/// origine in alto a sinistra.
struct PlanDrawing {
    var w: CGFloat = 0, h: CGFloat = 0
    var walls: [(CGPoint, CGPoint, CGFloat)] = []
    var glass: [(CGPoint, CGPoint)] = []
    var items: [[Any]] = []
    var outside: [CGRect] = []
    var rooms: [(String, CGPoint)] = []
    var entrance: CGPoint?

    init?(json: Data) {
        guard let o = (try? JSONSerialization.jsonObject(with: json)) as? [String: Any], (o["hp"] as? String) == "pianta",
              let w = (o["w"] as? NSNumber)?.doubleValue, let h = (o["h"] as? NSNumber)?.doubleValue, w > 0, h > 0, w < 1000, h < 1000 else { return nil }
        self.w = CGFloat(w); self.h = CGFloat(h)
        func nums(_ a: Any) -> [CGFloat] { return ((a as? [Any]) ?? []).compactMap { ($0 as? NSNumber).map { CGFloat($0.doubleValue) } } }
        for m in (o["muri"] as? [Any]) ?? [] { let n = nums(m); if n.count >= 5 { walls.append((CGPoint(x: n[0], y: n[1]), CGPoint(x: n[2], y: n[3]), n[4])) } }
        for m in (o["vetri"] as? [Any]) ?? [] { let n = nums(m); if n.count >= 4 { glass.append((CGPoint(x: n[0], y: n[1]), CGPoint(x: n[2], y: n[3]))) } }
        for m in (o["esterni"] as? [Any]) ?? [] { let n = nums(m); if n.count >= 4 { outside.append(CGRect(x: n[0], y: n[1], width: n[2], height: n[3])) } }
        for a in (o["arredi"] as? [Any]) ?? [] { if let arr = a as? [Any], arr.first is String { items.append(arr) } }
        for r in (o["stanze"] as? [Any]) ?? [] {
            if let arr = r as? [Any], arr.count >= 3, let n = arr[0] as? String,
               let x = (arr[1] as? NSNumber)?.doubleValue, let y = (arr[2] as? NSNumber)?.doubleValue { rooms.append((n, CGPoint(x: x, y: y))) }
        }
        let e = nums((o["ingresso"] as? [Any]) ?? [])
        if e.count >= 2 { entrance = CGPoint(x: e[0], y: e[1]) }
    }

    /// Disegna nel rettangolo (proporzioni già giuste); `flipped` = vista con y verso il basso.
    func draw(in r: NSRect, flipped: Bool) {
        let k = min(r.width / w, r.height / h)
        let ox = r.midX - w * k / 2, oy = r.midY - h * k / 2
        func P(_ x: CGFloat, _ y: CGFloat) -> NSPoint { return NSPoint(x: ox + x * k, y: flipped ? oy + y * k : oy + (h - y) * k) }
        func R(_ x: CGFloat, _ y: CGFloat, _ ww: CGFloat, _ hh: CGFloat) -> NSRect {
            let a = P(x, y), b = P(x + ww, y + hh)
            return NSRect(x: min(a.x, b.x), y: min(a.y, b.y), width: abs(b.x - a.x), height: abs(b.y - a.y))
        }
        func num(_ v: Any) -> CGFloat { return CGFloat((v as? NSNumber)?.doubleValue ?? 0) }
        let ink = Style.ink
        // esterni: tratteggio leggero a 45°
        for o in outside {
            let rr = R(o.minX, o.minY, o.width, o.height)
            NSGraphicsContext.saveGraphicsState()
            NSBezierPath(rect: rr).addClip()
            let p = NSBezierPath(); p.lineWidth = 0.6
            // fase comune a tutti i rettangoli: le righe continuano da un esterno all'altro
            let st = max(5, 0.35 * k)
            var c = ((rr.minX + rr.minY) / st).rounded(.down) * st
            while c < rr.maxX + rr.maxY + st {
                p.move(to: NSPoint(x: c - rr.minY, y: rr.minY)); p.line(to: NSPoint(x: c - rr.maxY, y: rr.maxY)); c += st
            }
            ink.withAlphaComponent(0.14).setStroke(); p.stroke()
            NSGraphicsContext.restoreGraphicsState()
        }
        // arredi
        let f = NSBezierPath(); f.lineWidth = max(0.6, 0.04 * k)
        for a in items {
            guard let t = a.first as? String else { continue }
            let n = a.dropFirst().map(num)
            switch t {
            case "r" where n.count >= 4: f.appendRect(R(n[0], n[1], n[2], n[3]))
            case "c" where n.count >= 3: f.appendOval(in: R(n[0] - n[2], n[1] - n[2], n[2] * 2, n[2] * 2))
            case "o" where n.count >= 4:
                let rr = R(n[0], n[1], n[2], n[3]); let rad = min(rr.width, rr.height) / 2
                f.appendRoundedRect(rr, xRadius: rad, yRadius: rad)
            case "l" where n.count >= 4: f.move(to: P(n[0], n[1])); f.line(to: P(n[2], n[3]))
            default: break
            }
        }
        ink.withAlphaComponent(0.38).setStroke(); f.stroke()
        // vetrate e tramezzi leggeri
        let g = NSBezierPath(); g.lineWidth = max(0.8, 0.05 * k)
        for (a, b) in glass { g.move(to: P(a.x, a.y)); g.line(to: P(b.x, b.y)) }
        ink.withAlphaComponent(0.7).setStroke(); g.stroke()
        // muri pieni
        ink.setStroke()
        for (a, b, s) in walls {
            let m = NSBezierPath(); m.lineWidth = max(1.2, s * k); m.lineCapStyle = .square
            m.move(to: P(a.x, a.y)); m.line(to: P(b.x, b.y)); m.stroke()
        }
        // ingresso: l'unico accento
        if let e = entrance {
            let s = max(4, 0.38 * k), c = P(e.x, e.y)
            let up: CGFloat = flipped ? -1 : 1
            let t = NSBezierPath()
            t.move(to: NSPoint(x: c.x, y: c.y + up * s * 0.4)); t.line(to: NSPoint(x: c.x - s, y: c.y - up * s)); t.line(to: NSPoint(x: c.x + s, y: c.y - up * s)); t.close()
            Style.accent.setFill(); t.fill()
        }
        // nomi delle stanze
        let size = max(6.5, min(12, 0.34 * k))
        let attrs: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: size, weight: .semibold),
                                                    .foregroundColor: ink.withAlphaComponent(0.55), .kern: size * 0.14]
        for (name, c) in rooms {
            let lines = name.uppercased().components(separatedBy: "\n")
            let lh = size * 1.25
            for (i, l) in lines.enumerated() {
                let a = NSAttributedString(string: l, attributes: attrs)
                let sz = a.size(), p = P(c.x, c.y)
                let dy = (CGFloat(i) - CGFloat(lines.count - 1) / 2) * lh
                a.draw(at: NSPoint(x: p.x - sz.width / 2, y: p.y + (flipped ? dy : -dy) - sz.height / 2))
            }
        }
    }
}
