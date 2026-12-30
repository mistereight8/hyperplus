import Cocoa

// Icone di Hyper+ (menu, testate, pulsanti): tratto da disegno tecnico in inchiostro, un dettaglio in vermiglio come il "+"
// del logo. Griglia 20 × 20 con origine in alto a sinistra. Disegnate in codice: uguali su Mojave e sui macOS recenti,
// seguono tema, epoche e cianografia. Generate da tools/hp-icons.py insieme a quelle dell'app del telefono (hp-icons.js).

enum HPIcon: String, CaseIterable {
    case chat, perme, send, pratiche, todo, radar, windows, phone, star, handoff, game, camera, print, coin, crown, bell, mic, megaphone, scales, person, group, knock, five, update, folder, compose, plusi, tools, plan, transfer, calendar

    /// Disegna l'icona nel riquadro dato (anche in viste capovolte).
    func draw(in r: NSRect, flipped: Bool, ink: NSColor, accent: NSColor = Style.accent) {
        let side = min(r.width, r.height)
        let k = side / 20
        let ox = r.midX - side / 2, oy = r.midY - side / 2
        let acc = accent
        func P(_ x: Double, _ y: Double) -> NSPoint {
            return NSPoint(x: ox + CGFloat(x) * k, y: flipped ? oy + CGFloat(y) * k : oy + side - CGFloat(y) * k)
        }
        func stroke(_ p: NSBezierPath, _ c: NSColor, _ w: Double, dashed: Bool = false) {
            p.lineWidth = max(0.8, 1.2 * k * CGFloat(w))
            p.lineCapStyle = .round
            p.lineJoinStyle = .round
            if dashed { p.setLineDash([1.6 * k, 1.6 * k], count: 2, phase: 0) }
            c.setStroke()
            p.stroke()
        }
        func poly(_ pts: [(Double, Double)], close: Bool) -> NSBezierPath {
            let p = NSBezierPath()
            p.move(to: P(pts[0].0, pts[0].1))
            for q in pts.dropFirst() { p.line(to: P(q.0, q.1)) }
            if close { p.close() }
            return p
        }
        func circle(_ cx: Double, _ cy: Double, _ rad: Double, fill: Bool, _ c: NSColor, _ w: Double) {
            let c0 = P(cx, cy), rr = CGFloat(rad) * k
            let p = NSBezierPath(ovalIn: NSRect(x: c0.x - rr, y: c0.y - rr, width: 2 * rr, height: 2 * rr))
            if fill { c.setFill(); p.fill() } else { stroke(p, c, w) }
        }
        func arc(_ cx: Double, _ cy: Double, _ rad: Double, _ a0: Double, _ a1: Double, _ c: NSColor, _ w: Double) {
            let n = max(6, Int(abs(a1 - a0) / 8))
            var pts: [(Double, Double)] = []
            for i in 0...n {
                let a = (a0 + (a1 - a0) * Double(i) / Double(n)) * .pi / 180
                pts.append((cx + rad * cos(a), cy + rad * sin(a)))
            }
            stroke(poly(pts, close: false), c, w)
        }
        func rect(_ x: Double, _ y: Double, _ w: Double, _ h: Double, _ rad: Double, fill: Bool, _ c: NSColor, _ lw: Double) {
            let a = P(x, y), b = P(x + w, y + h)
            let rr = NSRect(x: min(a.x, b.x), y: min(a.y, b.y), width: abs(b.x - a.x), height: abs(b.y - a.y))
            let p = rad > 0 ? NSBezierPath(roundedRect: rr, xRadius: CGFloat(rad) * k, yRadius: CGFloat(rad) * k) : NSBezierPath(rect: rr)
            if fill { c.setFill(); p.fill() } else { stroke(p, c, lw) }
        }
        func curve(_ p0: (Double, Double), _ segs: [((Double, Double), (Double, Double), (Double, Double))], close: Bool, _ c: NSColor) {
            let p = NSBezierPath()
            p.move(to: P(p0.0, p0.1))
            for s in segs { p.curve(to: P(s.0.0, s.0.1), controlPoint1: P(s.1.0, s.1.1), controlPoint2: P(s.2.0, s.2.1)) }
            if close { p.close() }
            stroke(p, c, 1)
        }
        switch self {
        case .chat:
            rect(2.5, 3.5, 15.0, 10.5, 3.0, fill: false, ink, 1.0)
            stroke(poly([(6.0, 14.0), (5.0, 17.5), (10.0, 14.0)], close: false), ink, 1.0, dashed: false)
            circle(10.0, 8.75, 1.15, fill: true, acc, 1.0)
        case .perme:
            circle(10.0, 10.0, 7.2, fill: false, ink, 1.0)
            circle(10.0, 10.0, 3.9, fill: false, ink, 0.85)
            circle(10.0, 10.0, 1.5, fill: true, acc, 1.0)
        case .send:
            stroke(poly([(3.0, 12.0), (3.0, 17.0), (17.0, 17.0), (17.0, 12.0)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(10.0, 13.5), (10.0, 3.0)], close: false), acc, 1.15, dashed: false)
            stroke(poly([(6.5, 6.5), (10.0, 3.0), (13.5, 6.5)], close: false), acc, 1.15, dashed: false)
        case .calendar:
            stroke(poly([(3.5, 4.5), (16.5, 4.5), (16.5, 17.0), (3.5, 17.0)], close: true), ink, 1.0, dashed: false)
            stroke(poly([(3.5, 8.3), (16.5, 8.3)], close: false), ink, 0.85, dashed: false)
            stroke(poly([(7.0, 2.8), (7.0, 5.8)], close: false), ink, 0.9, dashed: false)
            stroke(poly([(13.0, 2.8), (13.0, 5.8)], close: false), ink, 0.9, dashed: false)
            rect(10.8, 11.2, 3.2, 3.2, 0, fill: true, acc, 1.0)
        case .pratiche:
            stroke(poly([(4.0, 2.5), (12.5, 2.5), (16.0, 6.0), (16.0, 17.5), (4.0, 17.5)], close: true), ink, 1.0, dashed: false)
            stroke(poly([(12.5, 2.5), (12.5, 6.0), (16.0, 6.0)], close: false), ink, 0.85, dashed: false)
            stroke(poly([(6.8, 8.0), (11.0, 8.0)], close: false), ink, 0.85, dashed: false)
            circle(11.3, 13.3, 2.6, fill: false, acc, 1.1)
        case .todo:
            stroke(poly([(3.0, 6.0), (4.7, 7.7), (7.5, 4.4)], close: false), acc, 1.2, dashed: false)
            stroke(poly([(10.0, 6.0), (17.0, 6.0)], close: false), ink, 1.0, dashed: false)
            rect(3.0, 11.6, 4.0, 4.0, 0.8, fill: false, ink, 0.9)
            stroke(poly([(10.0, 13.6), (17.0, 13.6)], close: false), ink, 1.0, dashed: false)
        case .radar:
            circle(10.0, 10.0, 7.3, fill: false, ink, 1.0)
            circle(10.0, 10.0, 3.9, fill: false, ink, 0.8)
            stroke(poly([(10.0, 10.0), (15.2, 4.8)], close: false), acc, 1.2, dashed: false)
            circle(12.9, 12.6, 1.25, fill: true, acc, 1.0)
        case .windows:
            rect(2.5, 3.5, 15.0, 13.0, 1.5, fill: false, ink, 1.0)
            stroke(poly([(10.0, 3.5), (10.0, 16.5)], close: false), ink, 0.85, dashed: false)
            stroke(poly([(10.0, 10.0), (17.5, 10.0)], close: false), ink, 0.85, dashed: false)
            rect(11.2, 11.2, 5.1, 4.1, 0.0, fill: true, acc, 1.0)
        case .phone:
            rect(6.0, 2.5, 8.0, 15.0, 2.0, fill: false, ink, 1.0)
            stroke(poly([(8.8, 14.8), (11.2, 14.8)], close: false), acc, 1.3, dashed: false)
        case .star:
            stroke(poly([(10.0, 3.2), (11.88, 8.01), (17.04, 8.31), (13.04, 11.59), (14.35, 16.59), (10.0, 13.8), (5.65, 16.59), (6.96, 11.59), (2.96, 8.31), (8.12, 8.01)], close: true), ink, 1.0, dashed: false)
            circle(10.0, 10.9, 1.1, fill: true, acc, 1.0)
        case .handoff:
            rect(4.0, 4.0, 12.0, 13.5, 1.5, fill: false, ink, 1.0)
            rect(7.0, 2.5, 6.0, 3.0, 1.0, fill: false, ink, 0.9)
            stroke(poly([(7.0, 9.0), (13.0, 9.0)], close: false), ink, 0.85, dashed: false)
            stroke(poly([(7.0, 13.0), (12.8, 13.0)], close: false), acc, 1.1, dashed: false)
            stroke(poly([(10.8, 11.0), (12.8, 13.0), (10.8, 15.0)], close: false), acc, 1.1, dashed: false)
        case .game:
            rect(2.2, 5.5, 15.6, 9.5, 4.2, fill: false, ink, 1.0)
            stroke(poly([(6.6, 8.2), (6.6, 12.4)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(4.5, 10.3), (8.7, 10.3)], close: false), ink, 1.0, dashed: false)
            circle(12.2, 11.6, 1.05, fill: true, acc, 1.0)
            circle(14.8, 8.9, 1.05, fill: true, acc, 1.0)
        case .camera:
            rect(2.5, 6.0, 15.0, 10.5, 2.0, fill: false, ink, 1.0)
            stroke(poly([(6.6, 6.0), (8.0, 3.6), (12.0, 3.6), (13.4, 6.0)], close: false), ink, 1.0, dashed: false)
            circle(10.0, 11.2, 3.2, fill: false, ink, 1.0)
            circle(10.0, 11.2, 1.15, fill: true, acc, 1.0)
        case .print:
            stroke(poly([(5.5, 7.5), (5.5, 2.8), (14.5, 2.8), (14.5, 7.5)], close: false), ink, 1.0, dashed: false)
            rect(2.5, 7.5, 15.0, 6.5, 1.5, fill: false, ink, 1.0)
            rect(5.5, 11.5, 9.0, 6.0, 0.5, fill: false, ink, 1.0)
            stroke(poly([(7.6, 14.6), (12.4, 14.6)], close: false), acc, 1.2, dashed: false)
        case .coin:
            circle(10.0, 10.0, 7.2, fill: false, ink, 1.0)
            circle(10.0, 10.0, 5.0, fill: false, ink, 0.75)
            stroke(poly([(10.0, 7.7), (10.0, 12.3)], close: false), acc, 1.25, dashed: false)
            stroke(poly([(7.7, 10.0), (12.3, 10.0)], close: false), acc, 1.25, dashed: false)
        case .crown:
            stroke(poly([(3.0, 15.5), (3.0, 7.5), (7.0, 11.0), (10.0, 5.5), (13.0, 11.0), (17.0, 7.5), (17.0, 15.5)], close: true), ink, 1.0, dashed: false)
            circle(10.0, 3.6, 1.15, fill: true, acc, 1.0)
        case .bell:
            curve((5.0, 14.0), [((10.0, 3.5), (5.0, 6.2), (7.0, 3.5)), ((15.0, 14.0), (13.0, 3.5), (15.0, 6.2))], close: false, ink)
            stroke(poly([(3.5, 14.0), (16.5, 14.0)], close: false), ink, 1.0, dashed: false)
            circle(10.0, 16.4, 1.45, fill: true, acc, 1.0)
        case .mic:
            rect(7.5, 2.5, 5.0, 9.5, 2.5, fill: false, ink, 1.0)
            arc(10.0, 9.5, 5.3, 0.0, 180.0, ink, 1.0)
            stroke(poly([(10.0, 14.8), (10.0, 17.3)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(7.0, 17.4), (13.0, 17.4)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(10.0, 5.2), (10.0, 8.6)], close: false), acc, 1.2, dashed: false)
        case .megaphone:
            stroke(poly([(3.0, 8.0), (3.0, 12.0), (6.0, 12.0), (13.0, 16.0), (13.0, 4.0), (6.0, 8.0)], close: true), ink, 1.0, dashed: false)
            stroke(poly([(6.0, 8.0), (6.0, 12.0)], close: false), ink, 0.85, dashed: false)
            arc(13.0, 10.0, 3.4, -40.0, 40.0, acc, 1.1)
            arc(13.0, 10.0, 6.0, -40.0, 40.0, acc, 1.1)
        case .scales:
            stroke(poly([(10.0, 3.0), (10.0, 16.8)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(5.5, 16.8), (14.5, 16.8)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(3.5, 6.0), (16.5, 6.0)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(3.5, 6.0), (1.6, 11.0)], close: false), ink, 0.85, dashed: false)
            stroke(poly([(3.5, 6.0), (5.4, 11.0)], close: false), ink, 0.85, dashed: false)
            arc(3.5, 11.0, 2.4, 0.0, 180.0, ink, 1.0)
            stroke(poly([(16.5, 6.0), (14.6, 11.0)], close: false), ink, 0.85, dashed: false)
            stroke(poly([(16.5, 6.0), (18.4, 11.0)], close: false), ink, 0.85, dashed: false)
            arc(16.5, 11.0, 2.4, 0.0, 180.0, ink, 1.0)
            circle(10.0, 6.0, 1.25, fill: true, acc, 1.0)
        case .person:
            circle(8.0, 6.8, 3.2, fill: false, ink, 1.0)
            arc(8.0, 17.5, 5.6, 180.0, 360.0, ink, 1.0)
            stroke(poly([(15.6, 5.7), (15.6, 10.3)], close: false), acc, 1.25, dashed: false)
            stroke(poly([(13.3, 8.0), (17.9, 8.0)], close: false), acc, 1.25, dashed: false)
        case .group:
            circle(7.0, 7.5, 2.6, fill: false, ink, 1.0)
            arc(7.0, 17.0, 4.6, 180.0, 360.0, ink, 1.0)
            circle(13.6, 7.5, 2.6, fill: false, ink, 0.85)
            arc(13.6, 17.0, 4.6, 200.0, 360.0, ink, 0.85)
            stroke(poly([(17.0, 1.7), (17.0, 5.3)], close: false), acc, 1.25, dashed: false)
            stroke(poly([(15.2, 3.5), (18.8, 3.5)], close: false), acc, 1.25, dashed: false)
        case .knock:
            rect(4.5, 2.5, 10.0, 15.0, 1.0, fill: false, ink, 1.0)
            circle(12.0, 10.5, 1.05, fill: true, acc, 1.0)
            stroke(poly([(16.6, 7.2), (18.2, 6.2)], close: false), acc, 1.1, dashed: false)
            stroke(poly([(16.8, 10.5), (18.6, 10.5)], close: false), acc, 1.1, dashed: false)
            stroke(poly([(16.6, 13.8), (18.2, 14.8)], close: false), acc, 1.1, dashed: false)
        case .five:
            stroke(poly([(5.0, 17.5), (9.2, 7.0)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(15.0, 17.5), (10.8, 7.0)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(10.0, 4.3), (10.0, 1.8)], close: false), acc, 1.15, dashed: false)
            stroke(poly([(6.6, 5.3), (5.0, 3.7)], close: false), acc, 1.15, dashed: false)
            stroke(poly([(13.4, 5.3), (15.0, 3.7)], close: false), acc, 1.15, dashed: false)
        case .update:
            circle(10.0, 10.0, 7.2, fill: false, ink, 1.0)
            stroke(poly([(10.0, 14.0), (10.0, 6.0)], close: false), acc, 1.2, dashed: false)
            stroke(poly([(6.8, 9.0), (10.0, 5.8), (13.2, 9.0)], close: false), acc, 1.2, dashed: false)
        case .folder:
            stroke(poly([(2.5, 5.0), (8.0, 5.0), (9.6, 7.2), (17.5, 7.2), (17.5, 16.5), (2.5, 16.5)], close: true), ink, 1.0, dashed: false)
            stroke(poly([(5.5, 12.5), (10.5, 12.5)], close: false), acc, 1.2, dashed: false)
        case .compose:
            stroke(poly([(9.5, 4.0), (3.5, 4.0), (3.5, 16.5), (16.0, 16.5), (16.0, 10.5)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(8.2, 11.8), (16.5, 3.5)], close: false), acc, 1.3, dashed: false)
            stroke(poly([(7.6, 12.4), (8.2, 11.8)], close: false), acc, 1.3, dashed: false)
        case .plusi:
            stroke(poly([(10.0, 4.0), (10.0, 16.0)], close: false), ink, 1.25, dashed: false)
            stroke(poly([(4.0, 10.0), (16.0, 10.0)], close: false), ink, 1.25, dashed: false)
        case .tools:
            stroke(poly([(3.0, 17.0), (3.0, 4.0), (16.0, 17.0)], close: true), ink, 1.0, dashed: false)
            stroke(poly([(5.7, 14.4), (5.7, 9.8), (10.3, 14.4)], close: true), ink, 0.8, dashed: false)
            stroke(poly([(6.5, 17.0), (6.5, 15.9)], close: false), ink, 0.8, dashed: false)
            stroke(poly([(9.5, 17.0), (9.5, 15.9)], close: false), ink, 0.8, dashed: false)
            stroke(poly([(12.5, 17.0), (12.5, 15.9)], close: false), ink, 0.8, dashed: false)
            stroke(poly([(15.6, 3.2), (15.6, 8.2)], close: false), acc, 1.25, dashed: false)
            stroke(poly([(13.1, 5.7), (18.1, 5.7)], close: false), acc, 1.25, dashed: false)
        case .plan:
            rect(2.5, 3.5, 15.0, 13.0, 0.0, fill: false, ink, 1.0)
            stroke(poly([(10.0, 3.5), (10.0, 8.5)], close: false), ink, 0.85, dashed: false)
            stroke(poly([(2.5, 10.0), (6.5, 10.0)], close: false), ink, 0.85, dashed: false)
            arc(2.5, 10.0, 4.0, 0.0, 90.0, ink, 0.85)
            circle(14.0, 12.5, 1.3, fill: true, acc, 1.0)
            circle(6.5, 6.5, 1.3, fill: true, acc, 1.0)
        case .transfer:
            stroke(poly([(4.0, 7.0), (16.0, 7.0)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(13.0, 4.0), (16.0, 7.0), (13.0, 10.0)], close: false), ink, 1.0, dashed: false)
            stroke(poly([(16.0, 13.0), (4.0, 13.0)], close: false), acc, 1.1, dashed: false)
            stroke(poly([(7.0, 10.0), (4.0, 13.0), (7.0, 16.0)], close: false), acc, 1.1, dashed: false)
        }
    }

    /// Per i menu: inchiostro del tema, dettaglio vermiglio.
    func image(size: CGFloat = 16) -> NSImage {
        return NSImage(size: NSSize(width: size, height: size), flipped: false) { r in
            self.draw(in: r, flipped: false, ink: Style.ink)
            return true
        }
    }
}

extension NSMenuItem {
    /// Voce di menu con l'icona di Hyper+.
    func hp(_ icon: HPIcon) -> NSMenuItem { image = icon.image(); return self }
}

/// Pulsante della testata: icona di Hyper+ e testo, come i pulsanti di testo della chat.
final class IconTextButton: NSView {
    var icon: HPIcon { didSet { needsDisplay = true } }
    var text: String { didSet { needsDisplay = true } }
    var size: CGFloat
    var onClick: (() -> Void)?
    private var hover = false { didSet { needsDisplay = true } }
    private var tracking: NSTrackingArea?

    init(_ icon: HPIcon, _ text: String, size: CGFloat = 11, frame: NSRect) {
        self.icon = icon
        self.text = text
        self.size = size
        super.init(frame: frame)
        setAccessibilityRole(.button)
        setAccessibilityLabel(text)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }
    override func mouseEntered(with event: NSEvent) { hover = true }
    override func mouseExited(with event: NSEvent) { hover = false }

    override func draw(_ dirtyRect: NSRect) {
        let s = size + 4
        icon.draw(in: NSRect(x: 0, y: (bounds.height - s) / 2, width: s, height: s), flipped: isFlipped, ink: text.isEmpty ? (hover ? Style.accent : Style.ink) : (hover ? Style.ink : Style.muted))
        if text.isEmpty { return }
        let t = Style.label(text, size: size, color: hover ? Style.accent : Style.ink, spacing: 0.3)
        t.draw(at: NSPoint(x: s + 5, y: (bounds.height - t.size().height) / 2))
    }

    override func mouseDown(with event: NSEvent) { onClick?() }
    override func resetCursorRects() { addCursorRect(bounds, cursor: .pointingHand) }
}
