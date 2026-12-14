import Cocoa

// Gomma magica (⌘⌥⇧E): una gomma cancella la grafica della finestra e sotto compare
// il "progetto esecutivo" dell'interfaccia: griglia, ingombri, quote, caratteri, colori, raggi.
// Esc (o di nuovo ⌘⌥⇧E) e tutto torna com'era.

final class EraserOverlay: NSView {
    private var cover: NSImage?       // la grafica, da cancellare
    private var plan: NSImage?        // il disegno tecnico sotto
    private var last: NSPoint?
    private let radius: CGFloat = 26
    private static weak var active: EraserOverlay?

    override var isFlipped: Bool { return true }
    override var acceptsFirstResponder: Bool { return true }

    /// Attiva o spegne la gomma sulla vista indicata.
    static func toggle(on v: NSView) {
        if let a = active { a.removeFromSuperview(); active = nil; return }
        guard let rep = v.bitmapImageRepForCachingDisplay(in: v.bounds) else { return }
        v.cacheDisplay(in: v.bounds, to: rep)
        let o = EraserOverlay(frame: v.bounds)
        let shot = NSImage(size: v.bounds.size)
        shot.addRepresentation(rep)
        let cover = NSImage(size: v.bounds.size, flipped: false) { r in shot.draw(in: r); return true }
        // copia "vera" su cui si può cancellare
        let c2 = NSImage(size: v.bounds.size)
        c2.lockFocus()
        cover.draw(in: NSRect(origin: .zero, size: v.bounds.size))
        c2.unlockFocus()
        o.cover = c2
        o.plan = EraserOverlay.blueprint(of: v)
        o.autoresizingMask = [.width, .height]
        v.addSubview(o)
        active = o
        v.window?.makeFirstResponder(o)
        if AppCore.shared.soundsOn { NSSound(named: "Tink")?.play() }
    }

    override func resetCursorRects() {
        let img = NSImage(size: NSSize(width: 34, height: 22), flipped: false) { r in
            let body = NSBezierPath(roundedRect: r.insetBy(dx: 2, dy: 3), xRadius: 4, yRadius: 4)
            NSColor(srgbRed: 0.98, green: 0.65, blue: 0.7, alpha: 1).setFill(); body.fill()
            NSColor(srgbRed: 0.25, green: 0.35, blue: 0.75, alpha: 1).setFill()
            NSBezierPath.fill(NSRect(x: r.midX, y: 3, width: r.width / 2 - 2, height: r.height - 6))
            NSColor.black.setStroke(); body.lineWidth = 1; body.stroke()
            return true
        }
        addCursorRect(bounds, cursor: NSCursor(image: img, hotSpot: NSPoint(x: 10, y: 11)))
    }

    override func keyDown(with e: NSEvent) {
        if e.keyCode == 53 { removeFromSuperview(); EraserOverlay.active = nil } else { super.keyDown(with: e) }
    }

    override func mouseDown(with e: NSEvent) { last = convert(e.locationInWindow, from: nil); erase(to: last!) }
    override func mouseDragged(with e: NSEvent) { erase(to: convert(e.locationInWindow, from: nil)) }
    override func mouseUp(with e: NSEvent) { last = nil }

    /// Cancella lungo il tratto (coordinate della vista, origine in alto; l'immagine ha l'origine in basso).
    private func erase(to p: NSPoint) {
        guard let c = cover else { return }
        let from = last ?? p
        c.lockFocus()
        NSGraphicsContext.current?.compositingOperation = .clear
        let steps = max(1, Int(hypot(p.x - from.x, p.y - from.y) / 6))
        for k in 0...steps {
            let t = CGFloat(k) / CGFloat(steps)
            let x = from.x + (p.x - from.x) * t, y = bounds.height - (from.y + (p.y - from.y) * t)
            NSBezierPath(ovalIn: NSRect(x: x - radius, y: y - radius, width: radius * 2, height: radius * 2)).fill()
        }
        c.unlockFocus()
        last = p
        needsDisplay = true
    }

    override func draw(_ dirtyRect: NSRect) {
        plan?.draw(in: bounds, from: .zero, operation: .copy, fraction: 1, respectFlipped: true, hints: nil)
        cover?.draw(in: bounds, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
    }

    // MARK: Il disegno tecnico

    private static func hex(_ c: NSColor) -> String {
        guard let s = c.usingColorSpace(.sRGB) else { return "—" }
        return String(format: "#%02X%02X%02X", Int(s.redComponent * 255), Int(s.greenComponent * 255), Int(s.blueComponent * 255))
    }

    static func blueprint(of root: NSView) -> NSImage {
        let size = root.bounds.size
        return NSImage(size: size, flipped: true) { r in
            let blue = NSColor(srgbRed: 0.08, green: 0.22, blue: 0.45, alpha: 1)
            let line = NSColor(white: 1, alpha: 0.85)
            blue.setFill(); NSBezierPath.fill(r)
            // griglia di 8 pt, maggiore ogni 40
            var x: CGFloat = 0
            while x < r.width {
                NSColor(white: 1, alpha: Int(x) % 40 == 0 ? 0.13 : 0.05).setFill()
                NSBezierPath.fill(NSRect(x: x, y: 0, width: 0.5, height: r.height)); x += 8
            }
            var y: CGFloat = 0
            while y < r.height {
                NSColor(white: 1, alpha: Int(y) % 40 == 0 ? 0.13 : 0.05).setFill()
                NSBezierPath.fill(NSRect(x: 0, y: y, width: r.width, height: 0.5)); y += 8
            }
            let small: [NSAttributedString.Key: Any] = [.font: NSFont.userFixedPitchFont(ofSize: 8.5) ?? NSFont.systemFont(ofSize: 8.5),
                                                        .foregroundColor: line]
            func label(_ s: String, _ p: NSPoint) {
                let a = NSAttributedString(string: s, attributes: small)
                blue.withAlphaComponent(0.85).setFill()
                NSBezierPath.fill(NSRect(origin: p, size: a.size()))
                a.draw(at: p)
            }
            // ingombri di tutte le viste, con quote
            var lefts: [CGFloat: Int] = [:]
            func walk(_ v: NSView, depth: Int) {
                for sub in v.subviews where !sub.isHidden && !(sub is EraserOverlay) {
                    let f = root.convert(sub.bounds, from: sub)
                    guard f.width > 6, f.height > 6, f.intersects(r) else { continue }
                    let p = NSBezierPath(rect: f.insetBy(dx: 0.5, dy: 0.5))
                    p.lineWidth = 0.6
                    p.setLineDash([4, 2], count: 2, phase: 0)
                    line.withAlphaComponent(0.55).setStroke(); p.stroke()
                    lefts[f.minX.rounded(), default: 0] += 1
                    var what = String(describing: type(of: sub)).replacingOccurrences(of: "NS", with: "")
                    if let t = sub as? NSTextField, let fnt = t.font {
                        what += "  ·  " + (fnt.displayName ?? fnt.fontName) + " " + String(format: "%.1f", fnt.pointSize) + " pt"
                    }
                    if f.width > 70 && f.height > 14 && depth < 3 {
                        label(what + "  " + String(format: "%.0f×%.0f", f.width, f.height), NSPoint(x: f.minX + 3, y: f.minY + 2))
                    }
                    if f.width > 120 && depth < 2 {   // quota orizzontale sotto l'ingombro
                        let qy = min(f.maxY + 6, r.height - 10)
                        let q = NSBezierPath(); q.move(to: NSPoint(x: f.minX, y: qy)); q.line(to: NSPoint(x: f.maxX, y: qy))
                        q.lineWidth = 0.5; line.setStroke(); q.stroke()
                        for xx in [f.minX, f.maxX] {
                            let tick = NSBezierPath(); tick.move(to: NSPoint(x: xx - 3, y: qy + 3)); tick.line(to: NSPoint(x: xx + 3, y: qy - 3))
                            tick.lineWidth = 1; tick.stroke()
                        }
                        label(String(format: "%.0f", f.width), NSPoint(x: f.midX - 8, y: qy - 11))
                    }
                    if depth < 4 { walk(sub, depth: depth + 1) }
                }
            }
            walk(root, depth: 0)
            // allineamenti ricorrenti: guide verticali
            for (lx, n) in lefts where n >= 3 {
                let g = NSBezierPath(); g.move(to: NSPoint(x: lx, y: 0)); g.line(to: NSPoint(x: lx, y: r.height))
                g.setLineDash([1, 3], count: 2, phase: 0); g.lineWidth = 0.6
                NSColor(srgbRed: 1, green: 0.85, blue: 0.3, alpha: 0.7).setStroke(); g.stroke()
                label("allineamento x=" + String(format: "%.0f", lx) + "  (\(n))", NSPoint(x: lx + 2, y: r.height - 14))
            }
            // legenda: colori, caratteri, raggi
            let lw: CGFloat = 250, lh: CGFloat = 170
            let lg = NSRect(x: r.width - lw - 16, y: r.height - lh - 30, width: lw, height: lh)
            blue.setFill(); NSBezierPath.fill(lg)
            let b = NSBezierPath(rect: lg); b.lineWidth = 1.2; line.setStroke(); b.stroke()
            var ly = lg.minY + 8
            func row(_ s: String, _ col: NSColor? = nil) {
                if let c = col {
                    c.setFill(); NSBezierPath.fill(NSRect(x: lg.minX + 8, y: ly + 1, width: 10, height: 10))
                    line.setStroke(); NSBezierPath(rect: NSRect(x: lg.minX + 8, y: ly + 1, width: 10, height: 10)).stroke()
                }
                NSAttributedString(string: s, attributes: small).draw(at: NSPoint(x: lg.minX + (col == nil ? 8 : 24), y: ly))
                ly += 14
            }
            row("PROGETTO ESECUTIVO DELL'INTERFACCIA")
            row("Hyper+ · tav. UI-01 · scala 1:1 pt")
            row("carta    " + hex(Style.paper), Style.paper)
            row("inchiostro " + hex(Style.ink), Style.ink)
            row("accento  " + hex(Style.accent), Style.accent)
            row("colonna  " + hex(Style.sidebar), Style.sidebar)
            row("testo: Helvetica Neue 13,5 / Medium 21")
            row("etichette: 10,5–11 pt, spaziatura +0,4")
            row("raggi: R0 ovunque (spigolo vivo)")
            row("filo: 1 pt · griglia 8 pt / 40 pt")
            row("Esc: si ricostruisce tutto")
            return true
        }
    }
}
