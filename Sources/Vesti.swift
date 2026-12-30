import Cocoa

// Un solo modo di vestire finestre, pulsanti ed elenchi: carta, inchiostro, filo sottile e un dettaglio in vermiglio.
// Prima ogni finestra nata in un momento diverso aveva i suoi pulsanti di sistema, il suo grigio e le sue emoji.

/// I toni di Hyper+: nero caldo da china, carta bianca, grigi appena caldi. Ognuno ha la sua versione per il tema scuro.
struct Tono {
    private let chiaro: NSColor, scuro: NSColor, vivo: NSColor?
    init(_ l: UInt32, _ d: UInt32) {
        func c(_ h: UInt32) -> NSColor { return NSColor(srgbRed: CGFloat((h >> 16) & 255) / 255, green: CGFloat((h >> 8) & 255) / 255, blue: CGFloat(h & 255) / 255, alpha: 1) }
        let a = c(l), b = c(d)
        chiaro = a; scuro = b
        if #available(macOS 10.15, *) {
            vivo = NSColor(name: nil) { $0.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua ? b : a }
        } else { vivo = nil }   // Mojave: si sceglie al momento, e il cambio di tema ridisegna
    }
    var color: NSColor { return vivo ?? (NSApp.effectiveAppearance.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua ? scuro : chiaro) }

    static let inchiostro = Tono(0x1B1A18, 0xF1EEE7), carta = Tono(0xFFFFFF, 0x191816), grigio = Tono(0x716E65, 0x9E9A90), chiaro = Tono(0xA3A096, 0x6B675F)
    static let filo = Tono(0xDEDBD3, 0x35332F), velo = Tono(0xF4F2ED, 0x25231F)
    static let fascia = Tono(0x1B1A18, 0x0E0D0C), fasciaTesto = Tono(0xF1EEE7, 0xDEDAD1), fasciaGrigio = Tono(0x9A968C, 0x8B877D)
    static let fasciaSpento = Tono(0x77736A, 0x625E56), fasciaFilo = Tono(0x3A3833, 0x2A2825)
}

/// Aspetto delle finestre su questo Mac: come il sistema, sempre chiaro o sempre scuro. L'icona nella barra dei menu segue sempre la barra.
enum Aspetto: String, CaseIterable {
    case auto, chiaro, scuro
    private static let chiave = "hp.aspetto"
    var titolo: String { return ["auto": "Come il Mac", "chiaro": "Chiaro", "scuro": "Scuro"][rawValue] ?? rawValue }

    static var scelto: Aspetto { return UserDefaults.standard.string(forKey: chiave).flatMap { Aspetto(rawValue: $0) } ?? .auto }

    /// All'avvio, prima che nascano le finestre.
    static func applica() {
        guard #available(macOS 10.14, *) else { return }
        NSApp.appearance = scelto == .auto ? nil : NSAppearance(named: scelto == .scuro ? .darkAqua : .aqua)
    }
    static func scegli(_ a: Aspetto) {
        UserDefaults.standard.set(a.rawValue, forKey: chiave)
        applica()
        // dopo un giro: le finestre aperte hanno già il nuovo tema e si ridisegnano con i toni giusti
        DispatchQueue.main.async {
            NotificationCenter.default.post(name: .hyperStyleChanged, object: nil)
            for w in NSApp.windows { w.contentView.map(ridisegna) }
        }
    }
    private static func ridisegna(_ v: NSView) { v.needsDisplay = true; v.subviews.forEach(ridisegna) }
}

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
    /// In alternativa a target e action.
    var onPress: (() -> Void)? { didSet { target = self; action = #selector(pressed) } }
    @objc private func pressed() { onPress?() }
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
    /// Stato di una pratica: davanti al testo va il suo retino.
    var stato: String?
    override func drawInterior(withFrame f: NSRect, in v: NSView) {
        // la riga scelta si legge dal fondo e dalla barretta: il testo non cambia colore
        let h = isHighlighted
        isHighlighted = false
        var r = f
        if let s = stato {
            if !s.isEmpty { Retino.draw(s, in: NSRect(x: f.minX + 2, y: (f.midY - 7).rounded(), width: 14, height: 14), muted: textColor == Style.faint) }
            if !s.isEmpty { r.origin.x += 23; r.size.width = max(1, r.width - 23) }
        }
        super.drawInterior(withFrame: middle(r), in: v)
        isHighlighted = h
    }
    override func highlightColor(withFrame cellFrame: NSRect, in controlView: NSView) -> NSColor? { return nil }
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

/// Intestazione di tabella: scritta piccola in basso e filo d'inchiostro; in vermiglio sotto la colonna per cui è in ordine.
class TestaCell: NSTableHeaderCell {
    var ordinata = false
    override func draw(withFrame f: NSRect, in v: NSView) {
        Style.paper.setFill(); NSBezierPath.fill(f)
        drawText(f)
        line(f)
    }
    func line(_ f: NSRect) {
        Style.ink.setFill()
        NSBezierPath.fill(NSRect(x: f.minX - 1, y: f.maxY - 1.5, width: f.width + 2, height: 1.5))
    }
    func drawText(_ f: NSRect) {
        let par = NSMutableParagraphStyle(); par.lineBreakMode = .byTruncatingTail
        let s = Style.label(attributedStringValue.string, size: 11.5, color: ordinata ? Style.accent : Style.muted, spacing: 0, medium: ordinata, paragraph: par)
        s.draw(with: NSRect(x: f.minX + 8, y: f.maxY - 23, width: max(1, f.width - 12), height: 16), options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])
    }
    override func highlight(_ flag: Bool, withFrame cellFrame: NSRect, in controlView: NSView) { draw(withFrame: cellFrame, in: controlView) }
}

/// Fondo dell'intestazione anche a destra dell'ultima colonna.
final class TestaView: NSTableHeaderView {
    override func draw(_ dirtyRect: NSRect) {
        Style.paper.setFill(); NSBezierPath.fill(bounds)
        Style.ink.setFill(); NSBezierPath.fill(NSRect(x: 0, y: bounds.maxY - 1.5, width: bounds.width, height: 1.5))
        super.draw(dirtyRect)
    }
}

/// Tabella con i fili solo sotto le righe scritte.
/// Dentro una NSTableView il nome "Style" è quello di sistema.
typealias HPStyle = Style

class PaperTable: NSTableView {
    override func highlightSelection(inClipRect clip: NSRect) {
        for i in selectedRowIndexes {
            let r = rect(ofRow: i)
            guard r.intersects(clip) else { continue }
            HPStyle.tint.setFill(); NSBezierPath.fill(r)
            HPStyle.accent.setFill(); NSBezierPath.fill(NSRect(x: r.minX, y: r.minY, width: 3, height: r.height))
        }
    }
    override func drawGrid(inClipRect r: NSRect) { drawRowGrid(r) { super.drawGrid(inClipRect: $0) } }
}

/// Filo d'inchiostro: chiude una testata o apre la zona di scrittura.
final class InkRule: NSView {
    var side = false   // dentro la colonna nera
    override func draw(_ dirtyRect: NSRect) { (side ? Style.sideRule : Style.ink).setFill(); NSBezierPath.fill(bounds) }
}

/// Un numero grande con la sua didascalia su due righe, come i dati di una tavola.
struct Cifra {
    let valore: String, sotto: String
    var viva = false   // in vermiglio: chiede attenzione
}

/// Fila di numeri grandi. Se non c'è spazio si tolgono dal meno importante (il primo).
final class CifreView: NSView {
    var cifre: [Cifra] = [] { didSet { needsDisplay = true; setAccessibilityLabel(cifre.map { $0.valore + " " + $0.sotto.replacingOccurrences(of: "\n", with: " ") }.joined(separator: ", ")) } }
    var right = true
    var size: CGFloat = 46
    override init(frame: NSRect) { super.init(frame: frame); setAccessibilityElement(true); setAccessibilityRole(.staticText) }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
    override var isFlipped: Bool { return true }
    override func hitTest(_ point: NSPoint) -> NSView? { return nil }

    override func draw(_ dirtyRect: NSRect) {
        let gap: CGFloat = 34
        var parts: [(NSAttributedString, NSAttributedString, CGFloat)] = cifre.map { c in
            let n = NSAttributedString(string: c.valore, attributes: [.font: Style.light(size), .foregroundColor: c.viva ? Style.accent : Style.ink, .kern: -size * 0.05])
            let par = NSMutableParagraphStyle(); par.maximumLineHeight = 15; par.minimumLineHeight = 15
            let t = Style.label(c.sotto, size: 12, color: Style.muted, spacing: 0, paragraph: par)
            return (n, t, ceil(n.size().width) + 9 + ceil(t.size().width))
        }
        func total() -> CGFloat { return parts.reduce(0) { $0 + $1.2 } + gap * CGFloat(max(0, parts.count - 1)) }
        while parts.count > 1, total() > bounds.width { parts.removeFirst() }
        guard total() <= bounds.width else { return }
        var x = right ? bounds.width - total() : 0
        let f = Style.light(size), base = bounds.height - 4
        for (n, t, w) in parts {
            n.draw(at: NSPoint(x: x - 2, y: base - f.ascender))
            let th = ceil(t.size().height)
            t.draw(at: NSPoint(x: x + ceil(n.size().width) + 9, y: base - th + 3))
            x += w + gap
        }
    }
}

/// Lo stato di una pratica come un retino: vuoto in preparazione, tratteggiato depositata, vermiglio in attesa di integrazioni, pieno rilasciata.
enum Retino {
    static func draw(_ stato: String, in r: NSRect, muted: Bool = false) {
        let wait = stato == "Integrazione richiesta" || stato == "Sospesa"
        let c = muted ? Style.faint : (wait ? Style.accent : Style.ink)
        let b = r.insetBy(dx: 0.5, dy: 0.5)
        NSGraphicsContext.saveGraphicsState()
        NSBezierPath(rect: r).addClip()
        c.setFill(); c.setStroke()
        switch stato {
        case "Rilasciata": NSBezierPath.fill(r)
        case "Lavori in corso": NSBezierPath.fill(NSRect(x: r.minX, y: r.minY, width: (r.width / 2).rounded(), height: r.height))
        case "Fine lavori", "Archiviata":
            NSBezierPath.fill(r)
            let v = NSBezierPath(); v.lineWidth = 1.6
            v.move(to: NSPoint(x: r.minX + 3.5, y: r.midY + 0.5)); v.line(to: NSPoint(x: r.midX - 1, y: r.maxY - 4)); v.line(to: NSPoint(x: r.maxX - 3, y: r.minY + 4))
            Style.paper.setStroke(); v.stroke(); c.setStroke()
        case "Depositata", "Integrazione richiesta", "Sospesa":
            let h = NSBezierPath(); h.lineWidth = 1.2
            var x = r.minX - r.height
            while x < r.maxX { h.move(to: NSPoint(x: x, y: r.maxY)); h.line(to: NSPoint(x: x + r.height, y: r.minY)); x += 4.2 }
            h.stroke()
        default: break
        }
        let p = NSBezierPath(rect: b); p.lineWidth = 1.2; p.stroke()
        NSGraphicsContext.restoreGraphicsState()
    }
}

/// La conversazione come una tavola: a sinistra la colonna degli orari con una barretta per messaggio, il numero grande per ogni
/// giorno, il filo d'inchiostro che apre la giornata. Il testo resta testo: si seleziona, si copia, lo legge VoiceOver.
final class TavolaTextView: NSTextView {
    static let oraKey = NSAttributedString.Key("hpOra")          // "9:12", con "!" davanti se riguarda me
    static let giornoKey = NSAttributedString.Key("hpGiorno")    // numero del giorno
    static let mioKey = NSAttributedString.Key("hpMio")          // testo scritto da me: fondo tinto

    private var colonna: CGFloat { return textContainerOrigin.x + 5 + 52 }   // dove corre il filo degli orari

    override func draw(_ dirtyRect: NSRect) {
        tavola(dirtyRect)
        super.draw(dirtyRect)
    }

    private func tavola(_ dirty: NSRect) {
        guard let lm = layoutManager, let tc = textContainer, let st = textStorage, st.length > 0 else { return }
        let o = textContainerOrigin
        let area = dirty.insetBy(dx: 0, dy: -90).offsetBy(dx: -o.x, dy: -o.y)
        let chars = lm.characterRange(forGlyphRange: lm.glyphRange(forBoundingRect: area, in: tc), actualGlyphRange: nil)
        guard chars.length > 0 else { return }
        /// Linea di base della riga che contiene il carattere.
        func base(_ i: Int) -> CGFloat {
            let g = lm.glyphIndexForCharacter(at: min(i, st.length - 1))
            return o.y + lm.lineFragmentRect(forGlyphAt: g, effectiveRange: nil).minY + lm.location(forGlyphAt: g).y
        }
        let x = colonna

        // fondo dei miei messaggi
        st.enumerateAttribute(TavolaTextView.mioKey, in: chars, options: []) { v, r0, _ in
            guard v != nil else { return }
            var r = NSRange()
            _ = st.attribute(TavolaTextView.mioKey, at: r0.location, longestEffectiveRange: &r, in: NSRange(location: 0, length: st.length))
            var right: CGFloat = 0, left = CGFloat.greatestFiniteMagnitude
            let g = lm.glyphRange(forCharacterRange: r, actualCharacterRange: nil)
            lm.enumerateLineFragments(forGlyphRange: g) { _, used, _, _, _ in right = max(right, used.maxX); left = min(left, used.minX) }
            guard right > 0, r.length > 0 else { return }
            let top = base(r.location) - 23, bottom = base(NSMaxRange(r) - 1) + 14
            let bx = o.x + left + 5 - 17
            let box = NSRect(x: bx.rounded(), y: top.rounded(), width: (o.x + right + 12 - bx).rounded(), height: (bottom - top).rounded())
            Style.tint.setFill(); NSBezierPath.fill(box)
            Style.ink.setFill(); NSBezierPath.fill(NSRect(x: box.minX, y: box.minY, width: 3, height: box.height))
        }

        // i giorni: numero grande e filo; tra un giorno e l'altro il filo degli orari si interrompe
        var days: [(CGFloat, CGFloat)] = []   // (alto, basso) di ogni testata di giorno
        st.enumerateAttribute(TavolaTextView.giornoKey, in: chars, options: []) { v, r, _ in
            guard let n = v as? String else { return }
            let b = base(r.location)
            days.append((b - 44, b + 8))
            let num = NSAttributedString(string: n, attributes: [.font: Style.light(50), .foregroundColor: Style.ink, .kern: -2.5])
            num.draw(at: NSPoint(x: x + 5 - num.size().width, y: b - Style.light(50).ascender + 1))
            let g = lm.glyphIndexForCharacter(at: r.location)
            let from = o.x + lm.lineFragmentUsedRect(forGlyphAt: g, effectiveRange: nil).maxX + 10
            Style.ink.setFill()
            NSBezierPath.fill(NSRect(x: from, y: (b - 1).rounded(), width: max(0, bounds.width - from - 28), height: 1))
        }

        // orari
        var marks: [(CGFloat, String, Bool)] = []
        st.enumerateAttribute(TavolaTextView.oraKey, in: chars, options: []) { v, r, _ in
            guard let t = v as? String else { return }
            let b = base(r.location)
            marks.append((b, t.replacingOccurrences(of: "!", with: ""), t.hasPrefix("!")))
        }
        guard !marks.isEmpty || !days.isEmpty else { return }
        // il filo: da un giorno al successivo
        let end = o.y + lm.usedRect(for: tc).maxY - 6
        var y = days.first.map { min($0.0, dirty.minY) } ?? dirty.minY
        if let d = days.first, d.0 > dirty.minY, NSMaxRange(chars) > 0, chars.location == 0 { y = d.1 }   // sopra il primo giorno non c'è niente
        Style.rule.setFill()
        func filo(_ a: CGFloat, _ b: CGFloat) { if b > a { NSBezierPath.fill(NSRect(x: x, y: a, width: 1, height: b - a)) } }
        for d in days { filo(y, d.0); y = max(y, d.1) }
        filo(y, min(end, dirty.maxY + 90))
        for (b, t, viva) in marks {
            let s = NSAttributedString(string: t, attributes: [.font: NSFont.monospacedDigitSystemFont(ofSize: 11, weight: .regular), .foregroundColor: viva ? Style.accent : Style.muted])
            s.draw(at: NSPoint(x: x - 11 - s.size().width, y: b - s.size().height + 3))
            (viva ? Style.accent : Style.ink).setFill()
            NSBezierPath.fill(NSRect(x: x - 2, y: (b - 13).rounded(), width: 5, height: 17))
        }
    }
}

/// Riga scelta di una tabella: fondo appena tinto e barretta in vermiglio, al posto dell'azzurro di sistema.
final class RigaView: NSTableRowView {
    override var isEmphasized: Bool { get { return false } set {} }
    /// Il filo sotto ogni riga: nelle tabelle a viste il sistema lo disegna solo sotto l'ultima.
    override func drawBackground(in dirtyRect: NSRect) {
        super.drawBackground(in: dirtyRect)
        Style.rule.setFill(); NSBezierPath.fill(NSRect(x: 0, y: isFlipped ? bounds.maxY - 1 : 0, width: bounds.width, height: 1))
    }
    override func drawSelection(in dirtyRect: NSRect) {
        Style.tint.setFill(); NSBezierPath.fill(bounds)
        Style.accent.setFill(); NSBezierPath.fill(NSRect(x: 0, y: 0, width: 3, height: bounds.height))
    }
}

/// Testo di una cella, centrato in altezza nella riga.
final class CellaView: NSTableCellView {
    init(_ s: NSAttributedString, tip: String? = nil) {
        super.init(frame: .zero)
        // con il testo già composto il taglio va scritto nel paragrafo, altrimenti va a capo e si vede a metà
        let una = NSMutableAttributedString(attributedString: s), par = NSMutableParagraphStyle()
        par.lineBreakMode = .byTruncatingTail
        una.addAttribute(.paragraphStyle, value: par, range: NSRange(location: 0, length: una.length))
        let t = NSTextField(labelWithAttributedString: una)
        t.lineBreakMode = .byTruncatingTail
        t.maximumNumberOfLines = 1
        t.toolTip = tip
        t.translatesAutoresizingMaskIntoConstraints = false
        t.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        addSubview(t)
        textField = t
        NSLayoutConstraint.activate([t.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 2), t.trailingAnchor.constraint(equalTo: trailingAnchor),
                                     t.firstBaselineAnchor.constraint(equalTo: centerYAnchor, constant: 5)])
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
}

/// Voce di un elenco da aprire con un clic: icona, titolo, da dove viene, e a destra quando.
final class VoceView: NSView {
    private let icon: HPIcon, titolo: String, sotto: String, quando: String, viva: Bool, prima: Bool
    var onClick: (() -> Void)?
    private var hover = false { didSet { needsDisplay = true } }
    private var tracking: NSTrackingArea?
    static let alta: CGFloat = 62

    init(_ icon: HPIcon, _ titolo: String, _ sotto: String, _ quando: String, viva: Bool = false, prima: Bool = false, frame: NSRect) {
        self.icon = icon; self.titolo = titolo; self.sotto = sotto; self.quando = quando; self.viva = viva; self.prima = prima
        super.init(frame: frame)
        toolTip = titolo
        setAccessibilityElement(true)
        setAccessibilityRole(.button)
        setAccessibilityLabel([titolo, sotto, quando].filter { !$0.isEmpty }.joined(separator: ", "))
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
    override var isFlipped: Bool { return true }
    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }
    override func mouseEntered(with event: NSEvent) { hover = true }
    override func mouseExited(with event: NSEvent) { hover = false }
    override func mouseDown(with event: NSEvent) { onClick?() }
    override func accessibilityPerformPress() -> Bool { onClick?(); return true }
    override func resetCursorRects() { if onClick != nil { addCursorRect(bounds, cursor: .pointingHand) } }

    override func draw(_ dirtyRect: NSRect) {
        let m: CGFloat = 28
        if hover { Style.tint.setFill(); NSBezierPath.fill(bounds) }
        (prima ? Style.ink : Style.rule).setFill()
        NSBezierPath.fill(NSRect(x: m, y: 0, width: bounds.width - 2 * m, height: prima ? 1.5 : 1))
        if hover { Style.accent.setFill(); NSBezierPath.fill(NSRect(x: 0, y: 0, width: 3, height: bounds.height)) }
        icon.draw(in: NSRect(x: m, y: bounds.midY - 12, width: 24, height: 24), flipped: true, ink: Style.ink)
        let q = Style.label(quando, size: 12.5, color: viva ? Style.accent : Style.muted, spacing: 0, medium: viva)
        let qw = ceil(q.size().width)
        q.draw(at: NSPoint(x: bounds.width - m - qw, y: bounds.midY - q.size().height / 2))
        let par = NSMutableParagraphStyle(); par.lineBreakMode = .byTruncatingTail
        let w = max(10, bounds.width - m - 40 - m - qw - 16)
        NSAttributedString(string: titolo, attributes: [.font: Style.font(14, medium: true), .foregroundColor: Style.ink, .paragraphStyle: par])
            .draw(in: NSRect(x: m + 40, y: bounds.midY - (sotto.isEmpty ? 9 : 19), width: w, height: 19))
        Style.label(sotto, size: 12.5, color: Style.muted, spacing: 0, paragraph: par).draw(in: NSRect(x: m + 40, y: bounds.midY + 1, width: w, height: 17))
    }
}

enum Saluto {
    /// "Buongiorno", "Buon pomeriggio" o "Buonasera" e il nome, su due righe.
    static func testo(_ nome: String, _ now: Date = Date()) -> String {
        let h = Calendar.current.component(.hour, from: now)
        return (h >= 4 && h < 13 ? "Buongiorno" : (h >= 13 && h < 18 ? "Buon pomeriggio" : "Buonasera")) + "\n" + nome + "."
    }
    static func campo(_ frame: NSRect) -> NSTextField {
        let t = NSTextField(labelWithString: "")
        t.maximumNumberOfLines = 2
        t.frame = frame
        return t
    }
    static func scrivi(_ t: NSTextField, _ nome: String) {
        let s = NSMutableAttributedString(attributedString: Style.title(testo(nome), size: 34))
        let p = NSMutableParagraphStyle(); p.maximumLineHeight = 36; p.minimumLineHeight = 36; p.lineBreakMode = .byTruncatingTail
        s.addAttribute(.paragraphStyle, value: p, range: NSRange(location: 0, length: s.length))
        t.attributedStringValue = s
    }
}

/// Scelta fra poche voci: testo e barretta in vermiglio sotto quella scelta, al posto del selettore di sistema.
final class Schede: NSControl {
    var labels: [String] = [] { didSet { needsDisplay = true } }
    var selectedSegment = 0 { didSet { needsDisplay = true; setAccessibilityValue(labels.indices.contains(selectedSegment) ? labels[selectedSegment] : "") } }
    private var over = -1 { didSet { if over != oldValue { needsDisplay = true } } }
    private var tracking: NSTrackingArea?
    static let gap: CGFloat = 20
    // Un NSControl senza cella su Mojave non conserva bersaglio e azione: li tiene questa classe.
    private weak var aChi: AnyObject?
    private var cosa: Selector?
    override var target: AnyObject? { get { return aChi } set { aChi = newValue } }
    override var action: Selector? { get { return cosa } set { cosa = newValue } }

    init(_ labels: [String], frame: NSRect) {
        self.labels = labels
        super.init(frame: frame)
        setAccessibilityElement(true)
        setAccessibilityRole(.radioGroup)
        setAccessibilityValue(labels.first ?? "")
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    private func text(_ i: Int) -> NSAttributedString {
        return Style.label(labels[i], size: 12.5, color: i == selectedSegment ? Style.ink : (i == over ? Style.accent : Style.muted), spacing: 0, medium: i == selectedSegment)
    }
    /// Larghezze con il peso medio, così la fila non si muove quando si cambia scelta.
    private func spans() -> [(CGFloat, CGFloat)] {
        var x: CGFloat = 0
        return labels.map { l in
            let w = ceil(Style.label(l, size: 12.5, spacing: 0, medium: true).size().width)
            defer { x += w + Schede.gap }
            return (x, w)
        }
    }
    var fit: CGFloat { return spans().last.map { $0.0 + $0.1 } ?? 0 }

    override func draw(_ dirtyRect: NSRect) {
        for (i, s) in spans().enumerated() {
            let t = text(i)
            t.draw(at: NSPoint(x: s.0, y: bounds.midY - t.size().height / 2 + 1))
            if i == selectedSegment { Style.accent.setFill(); NSBezierPath.fill(NSRect(x: s.0, y: isFlipped ? bounds.maxY - 3 : 0, width: s.1, height: 3)) }
        }
    }
    private func hit(_ e: NSEvent) -> Int? {
        let x = convert(e.locationInWindow, from: nil).x
        return spans().firstIndex { x >= $0.0 - Schede.gap / 2 && x < $0.0 + $0.1 + Schede.gap / 2 }
    }
    override func mouseDown(with event: NSEvent) {
        guard let i = hit(event), i != selectedSegment else { return }
        selectedSegment = i
        if let a = cosa { NSApp.sendAction(a, to: aChi, from: self) }
    }
    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .mouseMoved, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }
    override func mouseMoved(with event: NSEvent) { over = hit(event) ?? -1 }
    override func mouseExited(with event: NSEvent) { over = -1 }
    override func resetCursorRects() { addCursorRect(bounds, cursor: .pointingHand) }
}

/// Cella del campo di ricerca: tiene le misure di quella con la cornice (la lente non finisce sul testo quando si scrive) ma la cornice non la disegna.
final class CercaCell: NSSearchFieldCell {
    override func draw(withFrame f: NSRect, in v: NSView) { drawInterior(withFrame: f, in: v) }
}
extension NSSearchField {
    /// Cerca: senza cornice, con un filo d'inchiostro sotto (lo mette chi lo dispone). Va chiamata prima di bersaglio e azione.
    func plain() {
        let c = CercaCell(textCell: "")
        c.placeholderString = placeholderString
        c.isEditable = true; c.isSelectable = true; c.isScrollable = true
        c.isBezeled = true
        c.focusRingType = .none
        cell = c
        drawsBackground = false
        focusRingType = .none
        font = Style.font(13)
    }
}
extension NSScrollView {
    /// Dentro una colonna nera la barra di scorrimento sta sopra il contenuto, chiara: quella fissa lascerebbe una striscia bianca.
    func onDark() {
        scrollerStyle = .overlay
        scrollerKnobStyle = .light
    }
}
