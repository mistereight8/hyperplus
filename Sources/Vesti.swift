import Cocoa

// Un solo modo di vestire finestre, pulsanti ed elenchi: carta, inchiostro, filo sottile e un dettaglio in vermiglio.
// Prima ogni finestra nata in un momento diverso aveva i suoi pulsanti di sistema, il suo grigio e le sue emoji.

extension Style {
    /// Barra del titolo dello stesso foglio della finestra. Se la finestra scrive da sé il proprio titolo, quello di sistema si nasconde.
    static func dress(_ w: NSWindow, ownTitle: Bool = true) {
        w.titlebarAppearsTransparent = true
        if ownTitle { w.titleVisibility = .hidden }
        w.backgroundColor = paper
        NotificationCenter.default.addObserver(forName: .hyperStyleChanged, object: nil, queue: .main) { [weak w] _ in w?.backgroundColor = Style.paper }
    }

    /// Menu a comparsa senza cornice, nel carattere di Hyper+.
    static func flat(_ p: NSPopUpButton, size: CGFloat = 12) {
        p.isBordered = false
        p.font = font(size)
    }

    /// Elenco uguale su tutti i macOS (da Big Sur il sistema aggiunge rientri suoi) e barra di scorrimento solo quando serve.
    static func plain(_ t: NSTableView, in sv: NSScrollView) {
        if #available(macOS 11.0, *) { t.style = .plain }
        sv.autohidesScrollers = true
    }
}

/// Pulsante di Hyper+: riquadro a filo e testo; pieno d'inchiostro se è l'azione principale. Si usa come un NSButton.
final class PaperButton: NSButton {
    var primary = false { didSet { needsDisplay = true } }
    private var hover = false { didSet { needsDisplay = true } }
    private var tracking: NSTrackingArea?

    convenience init(_ title: String, target: AnyObject? = nil, action: Selector? = nil, primary: Bool = false) {
        self.init(frame: .zero)
        self.title = title
        self.target = target
        self.action = action
        self.primary = primary
        isBordered = false
        setButtonType(.momentaryChange)
        font = Style.font(12)
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }
    override func mouseEntered(with event: NSEvent) { hover = true }
    override func mouseExited(with event: NSEvent) { hover = false }
    override func sizeToFit() { setFrameSize(NSSize(width: ceil(Style.label(title, size: 12, spacing: 0.2).size().width) + 28, height: 28)) }
    override var focusRingMaskBounds: NSRect { return box }
    override func drawFocusRingMask() { NSBezierPath.fill(box) }

    private var box: NSRect { let h = min(bounds.height, 26); return NSRect(x: 0, y: ((bounds.height - h) / 2).rounded(), width: bounds.width, height: h).insetBy(dx: 0.5, dy: 0.5) }

    override func draw(_ dirtyRect: NSRect) {
        let on = isEnabled, full = on && (primary != isHighlighted)
        let p = NSBezierPath(rect: box)
        p.lineWidth = 1
        if full { Style.ink.setFill(); p.fill() }
        (on ? (hover || full ? Style.ink : Style.faint) : Style.rule).setStroke()
        p.stroke()
        let par = NSMutableParagraphStyle(); par.alignment = .center; par.lineBreakMode = .byTruncatingTail
        let s = Style.label(title, size: 12, color: full ? Style.paper : (on ? Style.ink : Style.faint), spacing: 0.2, paragraph: par)
        let h = ceil(s.size().height)
        s.draw(in: NSRect(x: 6, y: box.midY - h / 2, width: max(1, bounds.width - 12), height: h))
    }
}

/// Elenco vuoto: un'icona grande a filo e una riga che dice come si comincia. Non prende i clic.
final class EmptyNote: NSView {
    private let icon: HPIcon, text: String, hint: String

    init(_ icon: HPIcon, _ text: String, _ hint: String = "") {
        self.icon = icon; self.text = text; self.hint = hint
        super.init(frame: .zero)
        autoresizingMask = [.width, .height]
        setAccessibilityElement(true)
        setAccessibilityRole(.staticText)
        setAccessibilityLabel(text + (hint.isEmpty ? "" : ". " + hint))
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override var isFlipped: Bool { return true }
    override func hitTest(_ point: NSPoint) -> NSView? { return nil }

    /// Copre l'elenco (o qualunque altra vista) finché è vuoto.
    func cover(_ v: NSView) {
        frame = v.frame
        autoresizingMask = v.autoresizingMask
        v.superview?.addSubview(self, positioned: .above, relativeTo: v)
    }

    override func draw(_ dirtyRect: NSRect) {
        let par = NSMutableParagraphStyle(); par.alignment = .center
        let t = Style.label(text, size: 14, color: Style.ink, spacing: 0, medium: true, paragraph: par)
        let h = Style.label(hint, size: 12, color: Style.muted, spacing: 0.1, paragraph: par)
        let w = max(40, min(bounds.width - 40, 420))
        let hh = hint.isEmpty ? 0 : ceil(h.boundingRect(with: NSSize(width: w, height: 200), options: [.usesLineFragmentOrigin]).height)
        let side: CGFloat = 46, all = side + 16 + 18 + 6 + hh
        guard bounds.height > 60 else { return }
        var y = max(4, (bounds.height - all) * 0.42)
        icon.draw(in: NSRect(x: bounds.midX - side / 2, y: y, width: side, height: side), flipped: true, ink: Style.muted)
        y += side + 16
        t.draw(in: NSRect(x: 10, y: y, width: max(1, bounds.width - 20), height: 20))
        y += 24
        if hh > 0 { h.draw(with: NSRect(x: bounds.midX - w / 2, y: y, width: w, height: hh + 2), options: [.usesLineFragmentOrigin]) }
    }
}

/// Testo di tabella centrato in altezza nella riga, anche mentre lo si modifica.
final class MiddleCell: NSTextFieldCell {
    private func middle(_ r: NSRect) -> NSRect {
        let h = min(r.height, cellSize(forBounds: r).height)
        return NSRect(x: r.minX, y: r.minY + ((r.height - h) / 2).rounded(), width: r.width, height: h)
    }
    override func drawInterior(withFrame f: NSRect, in v: NSView) { super.drawInterior(withFrame: middle(f), in: v) }
    override func edit(withFrame f: NSRect, in v: NSView, editor: NSText, delegate: Any?, event: NSEvent?) {
        super.edit(withFrame: middle(f), in: v, editor: editor, delegate: delegate, event: event)
    }
    override func select(withFrame f: NSRect, in v: NSView, editor: NSText, delegate: Any?, start: Int, length: Int) {
        super.select(withFrame: middle(f), in: v, editor: editor, delegate: delegate, start: start, length: length)
    }
}

extension NSTableView {
    /// Fili solo sotto le righe scritte: sul vuoto un elenco sembrerebbe da riempire.
    func drawRowGrid(_ clip: NSRect, _ draw: (NSRect) -> Void) {
        guard numberOfRows > 0 else { return }
        let r = clip.intersection(NSRect(x: bounds.minX, y: 0, width: bounds.width, height: rect(ofRow: numberOfRows - 1).maxY))
        if !r.isEmpty { draw(r) }
    }
}

/// Tabella con i fili solo sotto le righe scritte.
final class PaperTable: NSTableView {
    override func drawGrid(inClipRect r: NSRect) { drawRowGrid(r) { super.drawGrid(inClipRect: $0) } }
}
