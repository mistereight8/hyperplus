import Cocoa

// Pulsanti-icona della barra di scrittura, disegnati in codice nello stile di Hyper+ (tratto da disegno tecnico,
// accento vermiglio come il "+" del logo). Niente SF Symbols né emoji: uguali su Mojave e sui macOS recenti.

final class GlyphButton: NSView {
    enum Kind { case tools, clock }

    let kind: Kind
    var onClick: (() -> Void)?
    private var hover = false { didSet { needsDisplay = true } }
    private var pressed = false { didSet { needsDisplay = true } }
    private var tick: Timer?
    private var tracking: NSTrackingArea?

    init(_ kind: Kind, frame: NSRect) {
        self.kind = kind
        super.init(frame: frame)
        setAccessibilityRole(.button)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    deinit { tick?.invalidate() }

    /// Per i menu: tratto pieno, senza effetti di passaggio.
    private var solid = false
    static func image(_ k: Kind, size: CGFloat = 16) -> NSImage {
        let v = GlyphButton(k, frame: NSRect(x: 0, y: 0, width: size, height: size))
        v.solid = true
        return NSImage(size: v.bounds.size, flipped: false) { _ in v.draw(v.bounds); return true }
    }

    // L'orologio segna l'ora vera: si ridisegna a ogni minuto solo mentre è in una finestra.
    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        tick?.invalidate()
        tick = nil
        guard kind == .clock, window != nil else { return }
        let t = Timer(timeInterval: 20, repeats: true) { [weak self] _ in self?.needsDisplay = true }
        RunLoop.main.add(t, forMode: .common)
        tick = t
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }

    override func mouseEntered(with event: NSEvent) { hover = true }
    override func mouseExited(with event: NSEvent) { hover = false; pressed = false }
    override func mouseDown(with event: NSEvent) { pressed = true }
    override func mouseUp(with event: NSEvent) {
        let inside = bounds.contains(convert(event.locationInWindow, from: nil))
        pressed = false
        if inside { onClick?() }
    }
    override func resetCursorRects() { addCursorRect(bounds, cursor: .pointingHand) }

    override func draw(_ dirtyRect: NSRect) {
        // griglia di disegno 20 × 20 (origine in alto a sinistra), centrata nel pulsante
        let side = min(bounds.width, bounds.height)
        let k = side / 20
        let ox = bounds.midX - side / 2, oy = bounds.midY - side / 2
        let flipped = isFlipped
        let lift: CGFloat = pressed ? 0.6 : (hover ? -0.6 : 0)   // in rilievo al passaggio, giù al clic
        func P(_ x: CGFloat, _ y: CGFloat) -> NSPoint {
            let yy = y + lift
            return NSPoint(x: ox + x * k, y: flipped ? oy + yy * k : oy + side - yy * k)
        }
        let ink = hover || solid ? Style.ink : Style.muted
        let lw = max(1, 1.25 * k)
        func stroke(_ p: NSBezierPath, _ c: NSColor, width: CGFloat? = nil) {
            p.lineWidth = width ?? lw
            p.lineCapStyle = .round
            p.lineJoinStyle = .round
            c.setStroke()
            p.stroke()
        }
        func poly(_ pts: [(CGFloat, CGFloat)], close: Bool = true) -> NSBezierPath {
            let p = NSBezierPath()
            p.move(to: P(pts[0].0, pts[0].1))
            for q in pts.dropFirst() { p.line(to: P(q.0, q.1)) }
            if close { p.close() }
            return p
        }
        func line(_ a: (CGFloat, CGFloat), _ b: (CGFloat, CGFloat)) -> NSBezierPath { return poly([a, b], close: false) }

        switch kind {
        case .tools:
            // squadra a 45° con il foro interno e le tacche, più il "+" dello studio in vermiglio
            stroke(poly([(3, 17), (3, 4), (16, 17)]), ink)
            stroke(poly([(5.7, 14.4), (5.7, 9.8), (10.3, 14.4)]), ink, width: lw * 0.8)
            for x: CGFloat in [6.5, 9.5, 12.5] { stroke(line((x, 17), (x, 15.9)), ink, width: lw * 0.8) }
            let acc = Style.accent
            stroke(line((15.6, 3.2), (15.6, 8.2)), acc, width: lw * 1.25)
            stroke(line((13.1, 5.7), (18.1, 5.7)), acc, width: lw * 1.25)
        case .clock:
            // quadrante con le quattro tacche e le lancette sull'ora vera; perno in vermiglio
            let c = (CGFloat(10), CGFloat(10.5)), r: CGFloat = 7.2
            let face = NSBezierPath()
            face.appendArc(withCenter: P(c.0, c.1), radius: r * k, startAngle: 0, endAngle: 360)
            stroke(face, ink)
            for i in 0..<4 {
                let a = CGFloat(i) * .pi / 2
                stroke(line((c.0 + (r - 1.6) * sin(a), c.1 - (r - 1.6) * cos(a)), (c.0 + (r - 0.6) * sin(a), c.1 - (r - 0.6) * cos(a))), ink, width: lw * 0.8)
            }
            let cal = Calendar.current
            let now = Date()
            let h = CGFloat(cal.component(.hour, from: now) % 12), m = CGFloat(cal.component(.minute, from: now))
            let am = m / 60 * 2 * .pi, ah = (h + m / 60) / 12 * 2 * .pi
            stroke(line(c, (c.0 + 3.6 * sin(ah), c.1 - 3.6 * cos(ah))), ink, width: lw * 1.15)
            stroke(line(c, (c.0 + 5.3 * sin(am), c.1 - 5.3 * cos(am))), ink, width: lw * 0.9)
            Style.accent.setFill()
            let pc = P(c.0, c.1)
            NSBezierPath(ovalIn: NSRect(x: pc.x - 1.3 * k, y: pc.y - 1.3 * k, width: 2.6 * k, height: 2.6 * k)).fill()
        }
    }
}
