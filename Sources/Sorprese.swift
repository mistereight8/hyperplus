import Cocoa

// Sorprese della chat: /plot (la conversazione come tavola tecnica), /matrix, /corona,
// il logo elastico, il razzo, l'emoji come immagine.

extension Style {
    /// Emoji disegnata come immagine (per il logo "cacchina" e simili).
    static func emojiImage(_ e: String, height: CGFloat) -> NSImage {
        let a = NSAttributedString(string: e, attributes: [.font: NSFont.systemFont(ofSize: height * 0.85)])
        let s = a.size()
        return NSImage(size: NSSize(width: ceil(s.width), height: ceil(s.height)), flipped: false) { _ in
            a.draw(at: .zero)
            return true
        }
    }
}

// MARK: - Logo elastico

/// Area sopra il logo: clic = conta i clic (temi segreti); trascinando il logo si deforma e poi torna a posto.
final class ElasticArea: NSView {
    var onClick: (() -> Void)?
    var targets: [NSView] = []
    private var start: NSPoint?
    private var dragged = false
    private var spring: Timer?

    override var mouseDownCanMoveWindow: Bool { return false }

    override func mouseDown(with e: NSEvent) {
        spring?.invalidate()
        start = e.locationInWindow
        dragged = false
        targets.forEach { $0.wantsLayer = true }
    }

    override func mouseDragged(with e: NSEvent) {
        guard let s = start else { return }
        let d = CGPoint(x: e.locationInWindow.x - s.x, y: e.locationInWindow.y - s.y)
        if hypot(d.x, d.y) > 3 { dragged = true }
        apply(rubber(d))
    }

    override func mouseUp(with e: NSEvent) {
        defer { start = nil }
        guard dragged, let s = start else { onClick?(); return }
        let d = rubber(CGPoint(x: e.locationInWindow.x - s.x, y: e.locationInWindow.y - s.y))
        // molla smorzata
        let t0 = Date()
        spring = Timer.scheduledTimer(withTimeInterval: 1.0 / 60, repeats: true) { [weak self] t in
            let x = Date().timeIntervalSince(t0)
            let f = CGFloat(exp(-4.5 * x) * cos(16 * x))
            self?.apply(CGPoint(x: d.x * f, y: d.y * f))
            if x > 1.4 { t.invalidate(); self?.apply(.zero) }
        }
    }

    /// Più si tira, meno cede.
    private func rubber(_ d: CGPoint) -> CGPoint {
        func r(_ v: CGFloat) -> CGFloat { return v * 70 / (70 + abs(v)) }
        return CGPoint(x: r(d.x), y: r(d.y))
    }

    private func apply(_ d: CGPoint) {
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for v in targets {
            guard let l = v.layer else { continue }
            let sx = 1 + abs(d.x) / 90, sy = 1 + abs(d.y) / 60
            let flip: CGFloat = (v.superview?.isFlipped ?? false) ? -1 : 1
            var t = CGAffineTransform(translationX: d.x * 0.6, y: d.y * 0.6 * flip)
            t = t.scaledBy(x: sx / (1 + abs(d.y) / 300), y: sy / (1 + abs(d.x) / 300))
            l.setAffineTransform(t)
        }
        CATransaction.commit()
    }
}

// MARK: - /matrix

final class MatrixOverlay: NSView {
    private static let glyphs = Array("ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789+HYPER")
    private var heads: [CGFloat] = []
    private var speeds: [CGFloat] = []
    private var cols: [[Character]] = []
    private var timer: Timer?
    private var t0 = Date()
    private let cell: CGFloat = 16
    private let duration: Double = 7

    static func run(on v: NSView) {
        let o = MatrixOverlay(frame: v.bounds)
        o.autoresizingMask = [.width, .height]
        v.addSubview(o)
        o.start()
    }

    override var isFlipped: Bool { return true }

    private func start() {
        let n = Int(bounds.width / cell) + 1
        let rows = Int(bounds.height / cell) + 1
        heads = (0..<n).map { _ in CGFloat.random(in: -CGFloat(rows)...0) }
        speeds = (0..<n).map { _ in CGFloat.random(in: 0.35...1.1) }
        cols = (0..<n).map { _ in (0..<rows + 30).map { _ in MatrixOverlay.glyphs.randomElement()! } }
        t0 = Date()
        timer = Timer.scheduledTimer(withTimeInterval: 1.0 / 30, repeats: true) { [weak self] _ in self?.step() }
        if AppCore.shared.soundsOn { NSSound(named: "Submarine")?.play() }
    }

    private func step() {
        for i in heads.indices {
            heads[i] += speeds[i]
            if Int.random(in: 0..<12) == 0, !cols[i].isEmpty { cols[i][Int.random(in: 0..<cols[i].count)] = MatrixOverlay.glyphs.randomElement()! }
        }
        needsDisplay = true
        if Date().timeIntervalSince(t0) > duration { stop() }
    }

    private func stop() {
        timer?.invalidate()
        timer = nil
        removeFromSuperview()
    }

    override func mouseDown(with event: NSEvent) { stop() }

    override func draw(_ dirtyRect: NSRect) {
        let el = Date().timeIntervalSince(t0)
        let fade = CGFloat(min(1, el / 0.6, (duration - el) / 0.8))
        NSColor.black.withAlphaComponent(0.88 * max(0, fade)).setFill()
        NSBezierPath.fill(bounds)
        let font = NSFont.userFixedPitchFont(ofSize: 14) ?? NSFont.systemFont(ofSize: 14)
        let rows = Int(bounds.height / cell) + 1
        for (i, h) in heads.enumerated() {
            let head = Int(h)
            for k in 0..<22 {
                let r = head - k
                guard r >= 0, r < rows, r < cols[i].count else { continue }
                let a = (k == 0 ? 1 : 0.85 * (1 - CGFloat(k) / 22)) * max(0, fade)
                let col = k == 0 ? NSColor(white: 0.92, alpha: a) : NSColor(srgbRed: 0, green: 1, blue: 0.25, alpha: a)
                NSAttributedString(string: String(cols[i][r]), attributes: [.font: font, .foregroundColor: col])
                    .draw(at: NSPoint(x: CGFloat(i) * cell, y: CGFloat(r) * cell))
            }
        }
        if el > 1.5 && el < duration - 1 {
            let msg = NSAttributedString(string: "Svegliati, " + AppCore.shared.firstName(AppCore.shared.myName) + "…",
                                         attributes: [.font: font, .foregroundColor: NSColor(srgbRed: 0, green: 1, blue: 0.25, alpha: fade)])
            msg.draw(at: NSPoint(x: 30, y: 30))
        }
    }
}

// MARK: - /corona

/// Finto render progressivo dell'interfaccia: pass sempre più fini, rumore che cala, denoising.
final class CoronaOverlay: NSView {
    private var shot: NSImage?
    private var timer: Timer?
    private var t0 = Date()
    private let stages: [(name: String, block: CGFloat, noise: CGFloat, at: Double)] = [
        ("Pass 1", 28, 0.55, 0), ("Pass 4", 14, 0.35, 1.2), ("Pass 16", 7, 0.2, 2.3), ("Pass 64", 3, 0.1, 3.3),
        ("Denoising…", 1, 0.04, 4.3), ("Render completed.", 1, 0, 5.2)]
    private let duration = 6.6

    static func run(on v: NSView) {
        guard let rep = v.bitmapImageRepForCachingDisplay(in: v.bounds) else { return }
        v.cacheDisplay(in: v.bounds, to: rep)
        let img = NSImage(size: v.bounds.size)
        img.addRepresentation(rep)
        let o = CoronaOverlay(frame: v.bounds)
        o.shot = img
        o.autoresizingMask = [.width, .height]
        v.addSubview(o)
        o.t0 = Date()
        o.timer = Timer.scheduledTimer(withTimeInterval: 1.0 / 20, repeats: true) { [weak o] _ in o?.tick() }
    }

    override var isFlipped: Bool { return false }

    private func tick() {
        needsDisplay = true
        if Date().timeIntervalSince(t0) > duration {
            timer?.invalidate()
            removeFromSuperview()
        }
    }

    override func mouseDown(with event: NSEvent) { timer?.invalidate(); removeFromSuperview() }

    override func draw(_ dirtyRect: NSRect) {
        guard let img = shot else { return }
        let el = Date().timeIntervalSince(t0)
        let st = stages.last(where: { $0.at <= el }) ?? stages[0]
        let b = bounds
        if st.block > 1 {
            // bassa risoluzione ingrandita senza interpolazione (i "pixelloni" dei primi pass)
            let w = max(1, b.width / st.block), h = max(1, b.height / st.block)
            let small = NSImage(size: NSSize(width: w, height: h))
            small.lockFocus()
            NSGraphicsContext.current?.imageInterpolation = .low
            img.draw(in: NSRect(x: 0, y: 0, width: w, height: h))
            small.unlockFocus()
            NSGraphicsContext.current?.imageInterpolation = .none
            small.draw(in: b, from: .zero, operation: .copy, fraction: 1)
        } else {
            img.draw(in: b, from: .zero, operation: .copy, fraction: 1)
        }
        if st.noise > 0 {
            for _ in 0..<Int(b.width * b.height / 90 * st.noise) {
                NSColor(white: CGFloat.random(in: 0...1), alpha: st.noise).setFill()
                NSBezierPath.fill(NSRect(x: CGFloat.random(in: 0..<b.width), y: CGFloat.random(in: 0..<b.height), width: 2, height: 2))
            }
        }
        // barra del frame buffer
        NSColor(white: 0.08, alpha: 0.85).setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 0, width: b.width, height: 26))
        let pass = st.name.hasPrefix("Pass") ? st.name : (st.name.hasPrefix("Denoising") ? "Pass 256" : "Pass 512")
        let noisePct = st.noise * 100
        let txt = String(format: "Corona  ·  %@  ·  %@  ·  tempo 00:00:%02d  ·  rumore %.1f%%", st.name, pass, Int(el * 7), noisePct)
        NSAttributedString(string: txt, attributes: [.font: NSFont.userFixedPitchFont(ofSize: 11) ?? NSFont.systemFont(ofSize: 11),
                                                     .foregroundColor: st.noise == 0 ? NSColor(srgbRed: 0.4, green: 1, blue: 0.5, alpha: 1) : NSColor(white: 0.9, alpha: 1)])
            .draw(at: NSPoint(x: 10, y: 6))
        let prog = min(1, el / stages.last!.at)
        NSColor(srgbRed: 1, green: 0.55, blue: 0.1, alpha: 1).setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 25, width: b.width * CGFloat(prog), height: 2))
    }
}

// MARK: - /plot: la conversazione come tavola tecnica

final class PlotView: NSView {
    struct Row { var who: String; var initials: String; var time: String; var text: String; var outgoing: Bool; var system: Bool }
    var rows: [Row] = []
    var title = ""
    var revision = 0
    var drawnBy = ""
    var dateText = ""
    private let W: CGFloat = 1190   // proporzioni A1 orizzontale (841 × 594 → 1190 × 841)
    private var layoutH: CGFloat = 841

    override var isFlipped: Bool { return true }

    private let ink = NSColor.black
    private func font(_ s: CGFloat, _ bold: Bool = false) -> NSFont {
        return NSFont(name: bold ? "HelveticaNeue-Medium" : "HelveticaNeue-Light", size: s) ?? NSFont.systemFont(ofSize: s)
    }

    /// Altezza necessaria (la tavola si allunga se i messaggi sono tanti).
    func prepare() {
        var y: CGFloat = 120
        for r in rows { y += boxHeight(r) + 46 }
        layoutH = max(841, y + 220)
        setFrameSize(NSSize(width: W, height: layoutH))
    }

    private func textRect(_ r: Row) -> NSRect {
        let s = NSAttributedString(string: r.text, attributes: [.font: font(11)])
        return s.boundingRect(with: NSSize(width: 460, height: 10_000), options: [.usesLineFragmentOrigin])
    }

    private func boxHeight(_ r: Row) -> CGFloat { return r.system ? 18 : ceil(textRect(r).height) + 22 }

    private func line(_ a: NSPoint, _ b: NSPoint, _ w: CGFloat = 0.6, dash: [CGFloat]? = nil) {
        let p = NSBezierPath(); p.move(to: a); p.line(to: b); p.lineWidth = w
        if let d = dash { p.setLineDash(d, count: d.count, phase: 0) }
        ink.setStroke(); p.stroke()
    }

    private func text(_ s: String, _ at: NSPoint, _ size: CGFloat, bold: Bool = false, center: Bool = false) {
        let a = NSAttributedString(string: s, attributes: [.font: font(size, bold), .foregroundColor: ink])
        let w = a.size().width
        a.draw(at: NSPoint(x: center ? at.x - w / 2 : at.x, y: at.y))
    }

    /// Quota: linea con tratti obliqui alle estremità e valore sopra.
    private func quota(_ x1: CGFloat, _ x2: CGFloat, _ y: CGFloat, _ label: String) {
        line(NSPoint(x: x1, y: y), NSPoint(x: x2, y: y), 0.5)
        for x in [x1, x2] {
            line(NSPoint(x: x, y: y - 6), NSPoint(x: x, y: y + 4), 0.4)
            line(NSPoint(x: x - 3, y: y + 3), NSPoint(x: x + 3, y: y - 3), 1.1)
        }
        text(label, NSPoint(x: (x1 + x2) / 2, y: y - 13), 8.5, center: true)
    }

    private func quotaV(_ x: CGFloat, _ y1: CGFloat, _ y2: CGFloat, _ label: String) {
        line(NSPoint(x: x, y: y1), NSPoint(x: x, y: y2), 0.5)
        for y in [y1, y2] {
            line(NSPoint(x: x - 4, y: y), NSPoint(x: x + 6, y: y), 0.4)
            line(NSPoint(x: x - 3, y: y + 3), NSPoint(x: x + 3, y: y - 3), 1.1)
        }
        NSGraphicsContext.saveGraphicsState()
        let t = NSAffineTransform()
        t.translateX(by: x + 4, yBy: (y1 + y2) / 2)
        t.rotate(byDegrees: -90)
        t.concat()
        text(label, NSPoint(x: 0, y: -2), 8.5, center: true)
        NSGraphicsContext.restoreGraphicsState()
    }

    private func hatch(_ r: NSRect, step: CGFloat = 6) {
        NSGraphicsContext.saveGraphicsState()
        NSBezierPath(rect: r).addClip()
        var x = r.minX - r.height
        while x < r.maxX {
            line(NSPoint(x: x, y: r.maxY), NSPoint(x: x + r.height, y: r.minY), 0.3)
            x += step
        }
        NSGraphicsContext.restoreGraphicsState()
    }

    private func crocino(_ p: NSPoint) {
        line(NSPoint(x: p.x - 9, y: p.y), NSPoint(x: p.x + 9, y: p.y), 0.5)
        line(NSPoint(x: p.x, y: p.y - 9), NSPoint(x: p.x, y: p.y + 9), 0.5)
        let c = NSBezierPath(ovalIn: NSRect(x: p.x - 5, y: p.y - 5, width: 10, height: 10)); c.lineWidth = 0.5; ink.setStroke(); c.stroke()
    }

    /// Persona come simbolo CAD: cerchio con croce diagonale e sigla.
    private func simbolo(_ center: NSPoint, _ ini: String) {
        let r: CGFloat = 15
        let c = NSBezierPath(ovalIn: NSRect(x: center.x - r, y: center.y - r, width: r * 2, height: r * 2))
        c.lineWidth = 0.8; ink.setStroke(); c.stroke()
        let k = r * 0.707
        line(NSPoint(x: center.x - k, y: center.y - k), NSPoint(x: center.x + k, y: center.y + k), 0.3)
        line(NSPoint(x: center.x - k, y: center.y + k), NSPoint(x: center.x + k, y: center.y - k), 0.3)
        let a = NSAttributedString(string: ini, attributes: [.font: font(9, true), .foregroundColor: ink, .backgroundColor: NSColor.white])
        a.draw(at: NSPoint(x: center.x - a.size().width / 2, y: center.y - a.size().height / 2))
    }

    override func draw(_ dirtyRect: NSRect) {
        NSColor.white.setFill()
        NSBezierPath.fill(bounds)
        let H = layoutH
        // squadratura: bordo esterno sottile, interno spesso, riferimenti di griglia
        let outer = NSRect(x: 14, y: 14, width: W - 28, height: H - 28)
        let inner = outer.insetBy(dx: 18, dy: 18)
        let o = NSBezierPath(rect: outer); o.lineWidth = 0.4; ink.setStroke(); o.stroke()
        let i = NSBezierPath(rect: inner); i.lineWidth = 1.4; i.stroke()
        let nx = 8, ny = max(4, Int(H / 210))
        for k in 0..<nx {
            let x = inner.minX + inner.width * (CGFloat(k) + 0.5) / CGFloat(nx)
            text("\(k + 1)", NSPoint(x: x, y: outer.minY + 3), 9, center: true)
            text("\(k + 1)", NSPoint(x: x, y: inner.maxY + 3), 9, center: true)
            if k > 0 { let xx = inner.minX + inner.width * CGFloat(k) / CGFloat(nx); line(NSPoint(x: xx, y: outer.minY), NSPoint(x: xx, y: inner.minY), 0.4); line(NSPoint(x: xx, y: inner.maxY), NSPoint(x: xx, y: outer.maxY), 0.4) }
        }
        for k in 0..<ny {
            let y = inner.minY + inner.height * (CGFloat(k) + 0.5) / CGFloat(ny)
            let l = String(Character(UnicodeScalar(UInt8(65 + k % 26))))
            text(l, NSPoint(x: outer.minX + 9, y: y - 6), 9, center: true)
            text(l, NSPoint(x: inner.maxX + 9, y: y - 6), 9, center: true)
        }
        for p in [NSPoint(x: inner.minX + 30, y: inner.minY + 30), NSPoint(x: inner.maxX - 30, y: inner.minY + 30),
                  NSPoint(x: inner.minX + 30, y: inner.maxY - 30), NSPoint(x: inner.midX, y: inner.minY + 30)] { crocino(p) }

        // titolo in alto a sinistra
        text(title.uppercased(), NSPoint(x: inner.minX + 60, y: inner.minY + 26), 18, bold: true)
        text("PIANTA DELLA CONVERSAZIONE  ·  quote in caratteri, orari in hh:mm", NSPoint(x: inner.minX + 60, y: inner.minY + 50), 9)

        // nord (sempre verso il primo messaggio)
        let nc = NSPoint(x: inner.maxX - 70, y: inner.minY + 70)
        let nb = NSBezierPath(ovalIn: NSRect(x: nc.x - 20, y: nc.y - 20, width: 40, height: 40)); nb.lineWidth = 0.6; ink.setStroke(); nb.stroke()
        let arrow = NSBezierPath(); arrow.move(to: NSPoint(x: nc.x, y: nc.y - 26)); arrow.line(to: NSPoint(x: nc.x + 7, y: nc.y + 12))
        arrow.line(to: NSPoint(x: nc.x, y: nc.y + 6)); arrow.line(to: NSPoint(x: nc.x - 7, y: nc.y + 12)); arrow.close()
        ink.setFill(); arrow.fill()
        text("N", NSPoint(x: nc.x, y: nc.y - 42), 10, bold: true, center: true)

        // messaggi: "ambienti" con quote
        var y: CGFloat = 130
        let leftX = inner.minX + 150, rightX = inner.maxX - 150 - 480
        for (n, r) in rows.enumerated() {
            let h = boxHeight(r)
            if r.system {
                line(NSPoint(x: inner.minX + 120, y: y + 9), NSPoint(x: inner.maxX - 120, y: y + 9), 0.4, dash: [8, 3, 2, 3])
                let s = NSAttributedString(string: "  " + r.text + "  ", attributes: [.font: font(8.5), .foregroundColor: ink, .backgroundColor: NSColor.white])
                s.draw(at: NSPoint(x: inner.midX - s.size().width / 2, y: y + 3))
                y += h + 30
                continue
            }
            let x = r.outgoing ? rightX : leftX
            let tr = textRect(r)
            let box = NSRect(x: x, y: y, width: max(120, ceil(tr.width) + 28), height: h)
            if r.outgoing { hatch(box) }
            let b = NSBezierPath(rect: box); b.lineWidth = r.outgoing ? 1.2 : 0.8; ink.setStroke(); b.stroke()
            let inside = NSRect(x: box.minX + 14, y: box.minY + 11, width: box.width - 28, height: tr.height)
            if r.outgoing { NSColor.white.setFill(); NSBezierPath.fill(inside.insetBy(dx: -4, dy: -2)) }
            NSAttributedString(string: r.text, attributes: [.font: font(11), .foregroundColor: ink])
                .draw(with: inside, options: [.usesLineFragmentOrigin])
            // quota orizzontale (orario) e verticale (caratteri)
            quota(box.minX, box.maxX, box.minY - 12, r.time + "  ·  " + r.who)
            quotaV(r.outgoing ? box.minX - 16 : box.maxX + 16, box.minY, box.maxY, "\(r.text.count) car.")
            // simbolo della persona
            let sx = r.outgoing ? box.maxX + 40 : box.minX - 40
            simbolo(NSPoint(x: sx, y: box.midY), r.initials)
            line(NSPoint(x: r.outgoing ? sx - 15 : sx + 15, y: box.midY), NSPoint(x: r.outgoing ? box.maxX : box.minX, y: box.midY), 0.3, dash: [3, 2])
            // numero di riferimento
            text(String(format: "%02d", n + 1), NSPoint(x: r.outgoing ? box.maxX + 70 : box.minX - 80, y: box.minY), 8.5)
            y += h + 46
        }

        // cartiglio in basso a destra
        let cw: CGFloat = 360, ch: CGFloat = 150
        let c = NSRect(x: inner.maxX - cw, y: inner.maxY - ch, width: cw, height: ch)
        NSColor.white.setFill(); NSBezierPath.fill(c)
        let cb = NSBezierPath(rect: c); cb.lineWidth = 1.2; ink.setStroke(); cb.stroke()
        let rowsY: [CGFloat] = [34, 62, 90, 118]
        for ry in rowsY { line(NSPoint(x: c.minX, y: c.minY + ry), NSPoint(x: c.maxX, y: c.minY + ry), 0.5) }
        line(NSPoint(x: c.minX + 220, y: c.minY + 62), NSPoint(x: c.minX + 220, y: c.minY + 118), 0.5)
        text("SIGNOROTTO+PARTNERS", NSPoint(x: c.minX + 10, y: c.minY + 9), 15, bold: true)
        text("Elaborato esecutivo della conversazione", NSPoint(x: c.minX + 10, y: c.minY + 42), 10)
        text("TAVOLA", NSPoint(x: c.minX + 10, y: c.minY + 65), 7)
        text(title, NSPoint(x: c.minX + 10, y: c.minY + 74), 10, bold: true)
        text("REV.", NSPoint(x: c.minX + 228, y: c.minY + 65), 7)
        text(String(format: "%02d", revision), NSPoint(x: c.minX + 228, y: c.minY + 74), 10, bold: true)
        text("DATA  " + dateText, NSPoint(x: c.minX + 10, y: c.minY + 96), 9)
        text("DIS.  " + drawnBy, NSPoint(x: c.minX + 228, y: c.minY + 96), 9)
        text("Scala 1:1 — Vietato rilevare le misure dal disegno.", NSPoint(x: c.minX + 10, y: c.minY + 126), 9)
    }
}

final class PlotWindowController: NSObject, NSWindowDelegate {
    private static var windows: [PlotWindowController] = []
    private let window: NSWindow
    private let plot = PlotView(frame: .zero)

    static func open(_ c: ConvRef) {
        let w = PlotWindowController(c)
        windows.append(w)
        w.window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    private init(_ c: ConvRef) {
        let core = AppCore.shared
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1100, height: 760), styleMask: [.titled, .closable, .resizable, .miniaturizable],
                          backing: .buffered, defer: false)
        super.init()
        window.title = "Tavola · " + core.title(c)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        let hist = (core.store.history[c.key] ?? []).filter { $0.local != true && $0.deleted != true && $0.replyTo == nil }
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "HH:mm"
        let d = DateFormatter(); d.locale = Locale(identifier: "it_IT"); d.dateFormat = "dd.MM.yyyy"
        plot.rows = hist.suffix(30).map { it in
            let who = it.outgoing ? core.myName : it.fromName
            var t = it.text.map { AppCore.hidingSpoilers($0) } ?? it.fileName.map { "📎 " + $0 } ?? ""
            if t.count > 420 { t = String(t.prefix(420)) + "…" }
            return PlotView.Row(who: core.firstName(who), initials: Style.initials(who), time: f.string(from: it.date),
                                text: t, outgoing: it.outgoing, system: it.system == true)
        }
        plot.title = core.title(c)
        plot.revision = hist.count
        plot.drawnBy = Style.initials(core.myName)
        plot.dateText = d.string(from: Date())
        plot.prepare()

        let content = FlatPaperView(frame: NSRect(x: 0, y: 0, width: 1100, height: 760))
        content.autoresizingMask = [.width, .height]
        window.contentView = content
        let sv = NSScrollView(frame: NSRect(x: 0, y: 50, width: 1100, height: 710))
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true
        sv.hasHorizontalScroller = true
        sv.allowsMagnification = true
        sv.minMagnification = 0.3
        sv.maxMagnification = 4
        sv.documentView = plot
        content.addSubview(sv)
        sv.magnification = 0.9
        var x: CGFloat = 1100 - 16
        for (t, sel) in [("Stampa con Print+", #selector(printPlus)), ("Esporta PDF…", #selector(exportPDF))] {
            let b = NSButton(title: t, target: self, action: sel)
            b.bezelStyle = .rounded
            b.sizeToFit()
            x -= b.frame.width + 8
            b.frame.origin = NSPoint(x: x, y: 12)
            b.autoresizingMask = [.minXMargin, .maxYMargin]
            content.addSubview(b)
            if t.hasPrefix("Stampa") && !PrintPlusLink.isInstalled { b.isEnabled = false; b.toolTip = "Print+ non è installata su questo Mac" }
        }
        let hint = NSTextField(labelWithString: "Pinch per ingrandire. Vietato rilevare le misure dal disegno.")
        hint.font = Style.font(11)
        hint.textColor = Style.muted
        hint.frame = NSRect(x: 16, y: 18, width: 500, height: 16)
        content.addSubview(hint)
    }

    func windowWillClose(_ notification: Notification) { PlotWindowController.windows.removeAll { $0 === self } }

    private func pdfData() -> Data { return plot.dataWithPDF(inside: plot.bounds) }

    @objc private func exportPDF() {
        let p = NSSavePanel()
        p.allowedFileTypes = ["pdf"]
        p.nameFieldStringValue = "Tavola " + plot.title + " rev" + String(format: "%02d", plot.revision) + ".pdf"
        let data = pdfData()
        p.beginSheetModal(for: window) { r in
            guard r == .OK, let u = p.url else { return }
            try? data.write(to: u, options: .atomic)
        }
    }

    @objc private func printPlus() {
        let u = AppCore.tempFile("Tavola " + plot.title + ".pdf")
        do { try pdfData().write(to: u, options: .atomic) } catch { AppCore.shared.alert("Non riesco a preparare il PDF della tavola."); return }
        if let e = PrintPlusLink.print([u]) { AppCore.shared.alert(e) }
    }
}
