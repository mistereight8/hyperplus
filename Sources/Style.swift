import Cocoa

/// Linguaggio grafico: bianco e nero, linee sottili, Helvetica Neue, un solo accento vermiglio.
enum Style {
    static var accent: NSColor {
        if let e = Epoca.current { return e.accent }
        if !blueprint && !rainbow, let f = Ricorrenze.active { return f.accent }   // per un giorno, il colore della festa
        return rainbow ? NSColor(srgbRed: 0.93, green: 0.18, blue: 0.55, alpha: 1) : NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 1)
    }

    /// Easter egg: "cianografia" (blu e bianco come una copia eliografica). Si attiva cliccando 5 volte sul logo.
    static var blueprint = false
    /// Easter egg: tema multicolore (7 clic sul logo).
    static var rainbow = false
    /// Modalità colore (sbloccata con la sequenza del logo): nomi e messaggi nel colore di ogni persona.
    static var colorMode: Bool {
        get { return UserDefaults.standard.bool(forKey: "hp.colorMode") }
        set { UserDefaults.standard.set(newValue, forKey: "hp.colorMode") }
    }
    static var colorModeUnlocked: Bool {
        get { return UserDefaults.standard.bool(forKey: "hp.colorMode.unlocked") }
        set { UserDefaults.standard.set(newValue, forKey: "hp.colorMode.unlocked") }
    }
    private static let rbInk = NSColor(srgbRed: 0.22, green: 0.1, blue: 0.42, alpha: 1)

    static var ink: NSColor { if let e = Epoca.current { return e.ink }; return blueprint ? NSColor(white: 1, alpha: 0.95) : (rainbow ? rbInk : Tono.inchiostro.color) }
    static var paper: NSColor { if let e = Epoca.current { return e.paper }; return blueprint ? NSColor(srgbRed: 0.106, green: 0.29, blue: 0.53, alpha: 1) : (rainbow ? NSColor(srgbRed: 1, green: 0.975, blue: 0.94, alpha: 1) : Tono.carta.color) }
    static var muted: NSColor { if let e = Epoca.current { return e.muted }; return blueprint ? NSColor(white: 1, alpha: 0.7) : (rainbow ? rbInk.withAlphaComponent(0.68) : Tono.grigio.color) }
    static var faint: NSColor { if let e = Epoca.current { return e.faint }; return blueprint ? NSColor(white: 1, alpha: 0.45) : (rainbow ? rbInk.withAlphaComponent(0.42) : Tono.chiaro.color) }
    static var rule: NSColor { if let e = Epoca.current { return e.rule }; return blueprint ? NSColor(white: 1, alpha: 0.28) : (rainbow ? NSColor(srgbRed: 0.93, green: 0.18, blue: 0.55, alpha: 0.35) : Tono.filo.color) }
    static var sidebar: NSColor { if let e = Epoca.current { return e.sidebar }; return blueprint ? NSColor(srgbRed: 0.086, green: 0.247, blue: 0.467, alpha: 1) : (rainbow ? NSColor(srgbRed: 0.97, green: 0.93, blue: 1, alpha: 1) : Tono.fascia.color) }

    /// Aspetto normale (niente epoche, cianografia o arcobaleno): la colonna laterale è nera e la conversazione aperta si stacca in chiaro.
    static var plainLook: Bool { return Epoca.current == nil && !blueprint && !rainbow }
    static var tint: NSColor { return plainLook ? Tono.velo.color : ink.withAlphaComponent(0.06) }
    static var sideInk: NSColor { return plainLook ? Tono.fasciaTesto.color : ink }
    static var sideMuted: NSColor { return plainLook ? Tono.fasciaGrigio.color : muted }
    static var sideFaint: NSColor { return plainLook ? Tono.fasciaSpento.color : faint }
    static var sideRule: NSColor { return plainLook ? Tono.fasciaFilo.color : rule }

    /// Arcobaleno per il tema multicolore.
    static let rainbowColors: [NSColor] = [
        NSColor(srgbRed: 1, green: 0.42, blue: 0.42, alpha: 1), NSColor(srgbRed: 1, green: 0.66, blue: 0.3, alpha: 1),
        NSColor(srgbRed: 1, green: 0.88, blue: 0.35, alpha: 1), NSColor(srgbRed: 0.45, green: 0.85, blue: 0.5, alpha: 1),
        NSColor(srgbRed: 0.35, green: 0.7, blue: 1, alpha: 1), NSColor(srgbRed: 0.7, green: 0.5, blue: 1, alpha: 1)]

    /// Colori personali per i "Da fare" (tinte sobrie, il vermiglio resta per gli avvisi).
    static let personColors: [(name: String, color: NSColor)] = [
        ("Blu", NSColor(srgbRed: 0.216, green: 0.541, blue: 0.867, alpha: 1)),
        ("Verde acqua", NSColor(srgbRed: 0.114, green: 0.620, blue: 0.459, alpha: 1)),
        ("Viola", NSColor(srgbRed: 0.498, green: 0.467, blue: 0.867, alpha: 1)),
        ("Ocra", NSColor(srgbRed: 0.729, green: 0.459, blue: 0.090, alpha: 1)),
        ("Rosa", NSColor(srgbRed: 0.831, green: 0.325, blue: 0.494, alpha: 1)),
        ("Verde", NSColor(srgbRed: 0.388, green: 0.600, blue: 0.133, alpha: 1)),
        ("Blu notte", NSColor(srgbRed: 0.094, green: 0.373, blue: 0.647, alpha: 1)),
        ("Mattone", NSColor(srgbRed: 0.600, green: 0.235, blue: 0.114, alpha: 1)),
        ("Oliva", NSColor(srgbRed: 0.470, green: 0.490, blue: 0.200, alpha: 1)),
        ("Grigio", NSColor(srgbRed: 0.529, green: 0.529, blue: 0.529, alpha: 1))
    ]

    static func personColor(_ i: Int?) -> NSColor {
        guard let i = i, i >= 0, i < personColors.count else { return faint }
        return personColors[i].color
    }

    static func swatch(_ c: NSColor) -> NSImage {
        return NSImage(size: NSSize(width: 12, height: 12), flipped: false) { r in
            c.setFill()
            NSBezierPath.fill(r.insetBy(dx: 1, dy: 1))
            return true
        }
    }

    /// Ritaglia al centro un quadrato e lo riduce a 160 px (JPEG leggero, ~10 KB).
    static func squareJPEG(_ image: NSImage, size: Int = 160) -> Data? {
        guard let tiff = image.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff), let cg = rep.cgImage else { return nil }
        let w = cg.width, h = cg.height, side = min(w, h)
        guard side > 0, let crop = cg.cropping(to: CGRect(x: (w - side) / 2, y: (h - side) / 2, width: side, height: side)),
              let out = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8,
                                         samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                         colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0) else { return nil }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: out)
        NSGraphicsContext.current?.imageInterpolation = .high
        NSColor.white.setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 0, width: size, height: size))
        NSImage(cgImage: crop, size: NSSize(width: side, height: side))
            .draw(in: NSRect(x: 0, y: 0, width: size, height: size))
        NSGraphicsContext.restoreGraphicsState()
        return out.representation(using: .jpeg, properties: [.compressionFactor: 0.82])
    }

    /// Foto quadrata con filo sottile, al posto delle iniziali.
    static func drawAvatar(_ img: NSImage, in r: NSRect, strong: Bool) {
        img.draw(in: r, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
        let p = NSBezierPath(rect: r.insetBy(dx: 0.5, dy: 0.5))
        p.lineWidth = strong ? 1.5 : 1
        (strong ? ink : rule).setStroke()
        p.stroke()
    }

    static func avatarBadge(_ img: NSImage, size: CGFloat = 20) -> NSImage {
        return NSImage(size: NSSize(width: size, height: size), flipped: false) { r in
            Style.drawAvatar(img, in: r, strong: false)
            return true
        }
    }

    /// Titoli grandi.
    static func bold(_ size: CGFloat) -> NSFont {
        if Epoca.current != nil { return font(size, medium: true) }
        return NSFont(name: "HelveticaNeue-Bold", size: size) ?? NSFont.boldSystemFont(ofSize: size)
    }
    /// Numeri grandi, a tratto sottile.
    static func light(_ size: CGFloat) -> NSFont {
        if Epoca.current != nil { return font(size) }
        return NSFont(name: "HelveticaNeue-Light", size: size) ?? NSFont.systemFont(ofSize: size, weight: .light)
    }
    /// Titolo di finestra: grande, stretto, in inchiostro.
    static func title(_ s: String, size: CGFloat = 30, color: NSColor = Style.ink) -> NSAttributedString {
        let p = NSMutableParagraphStyle(); p.lineBreakMode = .byTruncatingTail
        return NSAttributedString(string: s, attributes: [.font: bold(size), .foregroundColor: color, .kern: -size * 0.028, .paragraphStyle: p])
    }

    static func font(_ size: CGFloat, medium: Bool = false) -> NSFont {
        if let e = Epoca.current, let f = NSFont(name: medium ? e.fontMedium : e.font, size: size * e.fontScale) ?? NSFont(name: e.font, size: size * e.fontScale) {
            return f
        }
        let name = medium ? "HelveticaNeue-Medium" : "HelveticaNeue"
        if let f = NSFont(name: name, size: size) { return f }
        return medium ? NSFont.boldSystemFont(ofSize: size) : NSFont.systemFont(ofSize: size)
    }

    /// Testo piccolo spaziato (etichette, metadati).
    static func label(_ s: String, size: CGFloat = 11, color: NSColor = Style.muted, spacing: CGFloat = 0.6,
                      medium: Bool = false, paragraph: NSParagraphStyle? = nil) -> NSAttributedString {
        var a: [NSAttributedString.Key: Any] = [.font: font(size, medium: medium), .foregroundColor: color, .kern: spacing]
        if let p = paragraph { a[.paragraphStyle] = p }
        return NSAttributedString(string: s, attributes: a)
    }

    static func initials(_ name: String) -> String {
        let words = name.components(separatedBy: CharacterSet.alphanumerics.inverted).filter { !$0.isEmpty }
        if words.count >= 2 {
            return (String(words[0].prefix(1)) + String(words[1].prefix(1))).uppercased()
        }
        if let w = words.first { return String(w.prefix(2)).uppercased() }
        return "?"
    }

    /// Quadrato con iniziali, come nei cartigli.
    static func drawBadge(_ text: String, in r: NSRect, filled: Bool, dashed: Bool) {
        let p = NSBezierPath(rect: r.insetBy(dx: 0.5, dy: 0.5))
        p.lineWidth = 1
        if filled {
            ink.setFill()
            p.fill()
        } else {
            if dashed { p.setLineDash([2, 2], count: 2, phase: 0) }
            (dashed ? faint : muted).setStroke()
            p.stroke()
        }
        let s = NSAttributedString(string: text, attributes: [
            .font: font(floor(r.height * 0.42), medium: true),
            .foregroundColor: filled ? paper : (dashed ? faint : ink)])
        let sz = s.size()
        s.draw(at: NSPoint(x: r.midX - sz.width / 2, y: r.midY - sz.height / 2))
    }

    static func badgeImage(_ text: String, size: CGFloat = 20, filled: Bool = false) -> NSImage {
        return NSImage(size: NSSize(width: size, height: size), flipped: false) { r in
            Style.drawBadge(text, in: r, filled: filled, dashed: false)
            return true
        }
    }

    /// Cartiglio del file: tipo a sinistra, nome e dati a destra.
    static func fileCard(name: String, detail: String, filled: Bool, width: CGFloat = 340) -> NSImage {
        let h: CGFloat = 46
        return NSImage(size: NSSize(width: width, height: h), flipped: true) { r in
            let frame = NSBezierPath(rect: r.insetBy(dx: 0.5, dy: 0.5))
            frame.lineWidth = 1
            Style.ink.setStroke()
            frame.stroke()

            let cell = NSRect(x: 0, y: 0, width: 54, height: h)
            if filled {
                Style.ink.setFill()
                NSBezierPath.fill(cell)
            } else {
                let sep = NSBezierPath()
                sep.move(to: NSPoint(x: 54.5, y: 0))
                sep.line(to: NSPoint(x: 54.5, y: h))
                sep.lineWidth = 1
                sep.stroke()
            }
            var ext = (name as NSString).pathExtension.uppercased()
            if ext.isEmpty || ext.count > 4 { ext = "FILE" }
            let t = NSAttributedString(string: ext, attributes: [
                .font: Style.font(11, medium: true), .kern: 0.8,
                .foregroundColor: filled ? Style.paper : Style.ink])
            let ts = t.size()
            t.draw(at: NSPoint(x: cell.midX - ts.width / 2, y: cell.midY - ts.height / 2))

            let p = NSMutableParagraphStyle()
            p.lineBreakMode = .byTruncatingMiddle
            let n = NSAttributedString(string: name, attributes: [
                .font: Style.font(12.5, medium: true), .foregroundColor: Style.ink, .paragraphStyle: p])
            n.draw(with: NSRect(x: 66, y: 8, width: width - 78, height: 16), options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])
            let d = Style.label(detail, size: 10.5, color: Style.muted, spacing: 0.4, paragraph: p)
            d.draw(with: NSRect(x: 66, y: 25, width: width - 78, height: 14), options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])
            return true
        }
    }

    /// Immagine o tavola con il suo cartiglio sotto, come su un foglio: tipo, nome, peso.
    static func fileSheet(_ img: NSImage, name: String, detail: String, filled: Bool) -> NSImage {
        let strip: CGFloat = 32, w = max(300, ceil(img.size.width)) + 2, ih = ceil(img.size.height), h = ih + strip + 2
        return NSImage(size: NSSize(width: w, height: h), flipped: true) { r in
            NSColor.white.setFill()   // il foglio: le tavole hanno sempre fondo bianco, anche col tema scuro
            if img.size.width < w - 2 { Style.tint.setFill() }
            NSBezierPath.fill(NSRect(x: 0, y: 0, width: w, height: ih + 1))
            img.draw(in: NSRect(x: ((w - img.size.width) / 2).rounded(), y: 1, width: img.size.width, height: img.size.height),
                     from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: [.interpolation: NSImageInterpolation.high.rawValue])
            let top = ih + 1
            var ext = (name as NSString).pathExtension.uppercased()
            if ext.isEmpty || ext.count > 4 { ext = "FILE" }
            if filled { Style.ink.setFill(); NSBezierPath.fill(NSRect(x: 0, y: top, width: 54, height: strip + 1)) }
            Style.ink.setStroke()
            let lines = NSBezierPath(); lines.lineWidth = 1
            lines.appendRect(r.insetBy(dx: 0.5, dy: 0.5))
            lines.move(to: NSPoint(x: 0, y: top + 0.5)); lines.line(to: NSPoint(x: w, y: top + 0.5))
            lines.move(to: NSPoint(x: 54.5, y: top)); lines.line(to: NSPoint(x: 54.5, y: h))
            lines.stroke()
            func put(_ s: NSAttributedString, _ x: CGFloat, _ wd: CGFloat) {
                let sz = s.size()
                s.draw(with: NSRect(x: x, y: top + 1 + ((strip - sz.height) / 2).rounded(), width: wd, height: sz.height + 1), options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])
            }
            let t = NSAttributedString(string: ext, attributes: [.font: Style.font(10.5, medium: true), .kern: 0.6, .foregroundColor: filled ? Style.paper : Style.ink])
            put(t, 27 - t.size().width / 2, 54)
            let d = Style.label(detail, size: 11, color: Style.muted, spacing: 0.1)
            let dw = min(ceil(d.size().width), w * 0.4)
            put(d, w - dw - 12, dw + 2)
            let p = NSMutableParagraphStyle(); p.lineBreakMode = .byTruncatingMiddle
            put(NSAttributedString(string: (name as NSString).deletingPathExtension, attributes: [.font: Style.font(12, medium: true), .foregroundColor: Style.ink, .paragraphStyle: p]),
                66, w - 66 - dw - 26)
            return true
        }
    }

    static func lineImage(width: CGFloat) -> NSImage {
        return NSImage(size: NSSize(width: width, height: 1), flipped: false) { r in
            Style.rule.setFill()
            NSBezierPath.fill(r)
            return true
        }
    }

    /// Loghi inclusi nell'app (Resources/Logo-*.png). Ognuno sceglie il suo dal menu dell'icona.
    static let bundledLogos: [(title: String, id: String)] = [
        ("Signorotto + Partners", "Logo-signorotto"),
        ("Super Connective", "Logo-superconnective"),
        ("eight o' clock", "Logo-eightoclock")
    ]
    static let defaultLogo = "bundle:Logo-signorotto"

    /// Logo scelto su questo Mac (nil = scritta "Hyper+"). Monocromatico: si adatta a tema chiaro e scuro.
    static func currentLogo() -> NSImage? {
        let choice = Store.shared.settings.logo ?? defaultLogo
        var img: NSImage?
        if choice.hasPrefix("bundle:") {
            img = Bundle.main.image(forResource: String(choice.dropFirst(7)))
        } else if choice.hasPrefix("file:") {
            img = NSImage(contentsOfFile: String(choice.dropFirst(5)))
        }
        img?.isTemplate = true
        return img
    }

    /// Trasforma un'immagine qualsiasi (anche JPEG su fondo bianco) in un logo nero su trasparente, ritagliato.
    static func makeLogoMask(from image: NSImage) -> Data? {
        guard let tiff = image.tiffRepresentation, let src = NSBitmapImageRep(data: tiff) else { return nil }
        let w = src.pixelsWide
        let h = src.pixelsHigh
        guard w > 0, h > 0,
              let dst = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8,
                                         samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                         colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0) else { return nil }
        var minX = w, minY = h, maxX = -1, maxY = -1
        for y in 0..<h {
            for x in 0..<w {
                var a: CGFloat = 0
                if let c = src.colorAt(x: x, y: y)?.usingColorSpace(.deviceRGB) {
                    let lum = 0.299 * c.redComponent + 0.587 * c.greenComponent + 0.114 * c.blueComponent
                    a = c.alphaComponent * max(0, min(1, (0.85 - lum) / 0.7))
                }
                dst.setColor(NSColor(deviceRed: 0, green: 0, blue: 0, alpha: a), atX: x, y: y)
                if a > 0.05 {
                    if x < minX { minX = x }
                    if x > maxX { maxX = x }
                    if y < minY { minY = y }
                    if y > maxY { maxY = y }
                }
            }
        }
        guard maxX >= minX, maxY >= minY, let cg = dst.cgImage,
              let cropped = cg.cropping(to: CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1)) else { return nil }
        return NSBitmapImageRep(cgImage: cropped).representation(using: .png, properties: [:])
    }
}

/// Area cliccabile invisibile (usata sopra il logo).
final class ClickArea: NSView {
    var onClick: (() -> Void)?
    override func mouseDown(with event: NSEvent) {
        onClick?()
    }
}

/// Linea sottile orizzontale o verticale.
final class RuleView: NSView {
    override func draw(_ dirtyRect: NSRect) {
        Style.rule.setFill()
        NSBezierPath.fill(bounds)
    }
}

/// Pulsante invio: quadrato nero con freccia.
final class SendButton: NSView {
    var onClick: (() -> Void)?
    var onLongPress: (() -> Void)?      // tenuto premuto 5 secondi: il messaggio parte come un razzo
    static let holdSeconds = 5.0
    private var holdStart: Date?
    private var holdTimer: Timer?
    private var redraw: Timer?
    private var fired = false
    /// 1% Club: pulsante rosso meccanico.
    var mechanical = false { didSet { needsDisplay = true } }
    private var pressed = false

    override func draw(_ dirtyRect: NSRect) {
        if mechanical {
            let r = bounds.insetBy(dx: 1, dy: 1)
            NSColor(white: 0.25, alpha: 1).setFill()
            NSBezierPath(ovalIn: r).fill()
            let cap = r.insetBy(dx: 4, dy: 4).offsetBy(dx: 0, dy: pressed ? 0 : (isFlipped ? -2 : 2))
            let g = NSGradient(starting: NSColor(srgbRed: 1, green: 0.35, blue: 0.3, alpha: 1), ending: NSColor(srgbRed: 0.7, green: 0.05, blue: 0.05, alpha: 1))
            g?.draw(in: NSBezierPath(ovalIn: cap), angle: isFlipped ? 90 : -90)
            NSColor(white: 1, alpha: 0.45).setFill()
            NSBezierPath(ovalIn: NSRect(x: cap.minX + cap.width * 0.25, y: isFlipped ? cap.minY + 3 : cap.maxY - 8, width: cap.width * 0.4, height: 4)).fill()
            return
        }
        Style.ink.setFill()
        NSBezierPath.fill(bounds)
        if let s = holdStart {
            let k = CGFloat(min(1, Date().timeIntervalSince(s) / SendButton.holdSeconds))
            Style.accent.setFill()
            let h = bounds.height * k
            NSBezierPath.fill(NSRect(x: 0, y: isFlipped ? bounds.maxY - h : 0, width: bounds.width, height: h))
        }
        let a = NSBezierPath()
        a.lineWidth = 1.6
        a.lineCapStyle = .round
        a.lineJoinStyle = .round
        let cx = bounds.midX
        let half = min(10, bounds.height / 2 - 9)
        let top = isFlipped ? bounds.midY - half : bounds.midY + half
        let bottom = isFlipped ? bounds.midY + half : bounds.midY - half
        let dir: CGFloat = isFlipped ? 1 : -1
        a.move(to: NSPoint(x: cx, y: bottom))
        a.line(to: NSPoint(x: cx, y: top))
        a.move(to: NSPoint(x: cx - 5, y: top + 5 * dir))
        a.line(to: NSPoint(x: cx, y: top))
        a.line(to: NSPoint(x: cx + 5, y: top + 5 * dir))
        Style.paper.setStroke()
        a.stroke()
    }

    override func mouseDown(with event: NSEvent) {
        fired = false
        if mechanical {
            pressed = true
            needsDisplay = true
            if AppCore.shared.soundsOn { NSSound(named: "Pop")?.play() }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) { [weak self] in self?.pressed = false; self?.needsDisplay = true }
        }
        guard onLongPress != nil else { onClick?(); return }
        holdStart = Date()
        holdTimer = Timer.scheduledTimer(withTimeInterval: SendButton.holdSeconds, repeats: false) { [weak self] _ in
            guard let self = self else { return }
            self.fired = true
            self.stopHold()
            self.onLongPress?()
        }
        redraw = Timer.scheduledTimer(withTimeInterval: 1.0 / 30, repeats: true) { [weak self] _ in self?.needsDisplay = true }
    }

    override func mouseUp(with event: NSEvent) {
        guard onLongPress != nil else { return }
        let wasHolding = holdStart != nil
        stopHold()
        if wasHolding && !fired { onClick?() }
    }

    private func stopHold() {
        holdTimer?.invalidate(); holdTimer = nil
        redraw?.invalidate(); redraw = nil
        holdStart = nil
        needsDisplay = true
    }

    override func resetCursorRects() {
        addCursorRect(bounds, cursor: .pointingHand)
    }
}

/// Riga dell'elenco a sinistra: etichetta di sezione o conversazione.
final class SidebarRow: NSView, NSDraggingSource {
    enum Kind {
        case section(String)
        case conv(ConvRef)
    }

    let kind: Kind
    var title = ""
    var badge = ""
    var selected = false
    var online = true
    var unread = false
    var count = 0                               // messaggi non letti, se si sa quanti sono
    var avatar: NSImage?
    private var hover = false { didSet { needsDisplay = true } }
    private var tracking: NSTrackingArea?

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }
    override func mouseEntered(with event: NSEvent) { hover = true }
    override func mouseExited(with event: NSEvent) { hover = false }

    /// Iniziali nel quadrato: vermiglio pieno per la conversazione aperta, tratteggiato per chi non è in rete.
    private func drawMark(_ text: String, in r: NSRect, dashed: Bool) {
        let p = NSBezierPath(rect: r.insetBy(dx: 0.5, dy: 0.5))
        p.lineWidth = 1
        if selected { Style.accent.setFill(); NSBezierPath.fill(r) } else {
            if dashed { p.setLineDash([2, 2], count: 2, phase: 0) }
            (dashed ? Style.sideFaint : Style.sideMuted).setStroke()
            p.stroke()
        }
        let s = NSAttributedString(string: text, attributes: [.font: Style.font(text == "+" ? 15 : 9.5, medium: true),
                                                              .foregroundColor: selected ? NSColor.white : (dashed ? Style.sideFaint : Style.sideInk)])
        s.draw(at: NSPoint(x: r.midX - s.size().width / 2, y: r.midY - s.size().height / 2))
    }
    var onClick: (() -> Void)?
    var onDoubleClick: (() -> Void)?
    var menuProvider: (() -> NSMenu?)?
    var personId: String?                       // persona trascinabile (Magnet)
    var onPersonDropped: ((String) -> Void)?    // qui si può lasciare una persona

    static let personType = NSPasteboard.PasteboardType("it.signorottoandpartners.hyperplus.person")
    /// Durante il trascinamento l'elenco non si ricostruisce (la riga di partenza deve restare viva).
    static var dragActive = false
    static var onDragEnded: (() -> Void)?
    static var onShake: (() -> Void)?           // avatar scosso velocemente mentre lo si trascina
    private var shakeXs: [(x: CGFloat, t: Date)] = []
    private var lastShake = Date.distantPast

    private var downPoint: NSPoint?
    private var dragging = false
    private var dropHighlight = false

    init(kind: Kind, frame: NSRect) {
        self.kind = kind
        super.init(frame: frame)
        if case .conv = kind { registerForDraggedTypes([SidebarRow.personType]) }
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) non usato")
    }

    override var isFlipped: Bool { return true }

    override func draw(_ dirtyRect: NSRect) {
        switch kind {
        case .section(let s):
            Style.label(s, size: 11, color: Style.sideMuted, spacing: 0.4)
                .draw(at: NSPoint(x: 20, y: bounds.height - 20))
        case .conv(let c):
            if dropHighlight {
                Style.accent.withAlphaComponent(0.12).setFill()
                NSBezierPath.fill(bounds)
                Style.accent.setStroke()
                let hp = NSBezierPath(rect: bounds.insetBy(dx: 1, dy: 1))
                hp.lineWidth = 1
                hp.stroke()
            }
            if selected {
                Style.paper.setFill()
                NSBezierPath.fill(bounds)
                Style.accent.setFill()
                NSBezierPath.fill(NSRect(x: 0, y: 0, width: 4, height: bounds.height))
            } else if hover {
                Style.sideInk.withAlphaComponent(0.07).setFill()
                NSBezierPath.fill(bounds)
            }
            let b = NSRect(x: 20, y: floor((bounds.height - 24) / 2), width: 24, height: 24)
            if let a = avatar, c.kind == .direct {
                Style.drawAvatar(a, in: b, strong: selected)
                if !online && !selected {   // non in rete: foto velata
                    Style.sidebar.withAlphaComponent(0.55).setFill()
                    NSBezierPath.fill(b)
                }
            } else {
                drawMark(c.kind == .all ? "+" : badge, in: b, dashed: !online && !selected)
            }

            let p = NSMutableParagraphStyle()
            p.lineBreakMode = .byTruncatingTail
            let t = NSAttributedString(string: title, attributes: [
                .font: Style.font(13.5, medium: selected || unread),
                .foregroundColor: selected ? Style.ink : (online || unread ? Style.sideInk : Style.sideFaint),
                .paragraphStyle: p])
            let right: CGFloat = unread ? 44 : 20
            t.draw(with: NSRect(x: 56, y: floor((bounds.height - 17) / 2), width: max(10, bounds.width - 56 - right), height: 18),
                   options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])

            if unread {
                let n = NSAttributedString(string: count > 99 ? "99" : (count > 0 ? "\(count)" : ""), attributes: [.font: Style.font(11, medium: true), .foregroundColor: NSColor.white])
                let side = count > 0 ? max(20, ceil(n.size().width) + 10) : 10
                let q = NSRect(x: bounds.width - 16 - side, y: floor(bounds.midY - (count > 0 ? 10 : 5)), width: side, height: count > 0 ? 20 : 10)
                Style.accent.setFill()
                NSBezierPath.fill(q)
                n.draw(at: NSPoint(x: q.midX - n.size().width / 2, y: q.midY - n.size().height / 2))
            }
        }
    }

    override func mouseDown(with event: NSEvent) {
        downPoint = event.locationInWindow
        dragging = false
    }

    override func mouseDragged(with event: NSEvent) {
        guard let id = personId, let p = downPoint, !dragging else { return }
        let q = event.locationInWindow
        guard hypot(q.x - p.x, q.y - p.y) > 5 else { return }
        dragging = true
        let pi = NSPasteboardItem()
        pi.setString(id, forType: SidebarRow.personType)
        let di = NSDraggingItem(pasteboardWriter: pi)
        let img = avatar.map { Style.avatarBadge($0, size: 28) } ?? Style.badgeImage(badge, size: 28)
        let local = convert(event.locationInWindow, from: nil)
        di.setDraggingFrame(NSRect(x: local.x - 14, y: local.y - 14, width: 28, height: 28), contents: img)
        SidebarRow.dragActive = true
        beginDraggingSession(with: [di], event: event, source: self)
    }

    override func mouseUp(with event: NSEvent) {
        defer { downPoint = nil }
        guard !dragging, downPoint != nil, case .conv = kind else { return }
        if event.clickCount >= 2 { onDoubleClick?() } else { onClick?() }
    }

    func draggingSession(_ session: NSDraggingSession, sourceOperationMaskFor context: NSDraggingContext) -> NSDragOperation {
        return context == .withinApplication ? .copy : []
    }

    func draggingSession(_ session: NSDraggingSession, movedTo screenPoint: NSPoint) {
        let now = Date()
        shakeXs.append((screenPoint.x, now))
        shakeXs = shakeXs.filter { now.timeIntervalSince($0.t) < 1.2 }
        // inversioni di direzione ampie e rapide = scossone
        var turns = 0, dir: CGFloat = 0, anchor = shakeXs.first?.x ?? 0
        for p in shakeXs.dropFirst() {
            let d = p.x - anchor
            if abs(d) > 18 {
                let nd: CGFloat = d > 0 ? 1 : -1
                if dir != 0 && nd != dir { turns += 1 }
                dir = nd
                anchor = p.x
            }
        }
        if turns >= 5 && now.timeIntervalSince(lastShake) > 2 {
            lastShake = now
            shakeXs = []
            SidebarRow.onShake?()
        }
    }

    func draggingSession(_ session: NSDraggingSession, endedAt screenPoint: NSPoint, operation: NSDragOperation) {
        shakeXs = []
        dragging = false
        SidebarRow.dragActive = false
        DispatchQueue.main.async { SidebarRow.onDragEnded?() }
    }

    private func droppedId(_ info: NSDraggingInfo) -> String? {
        guard onPersonDropped != nil, let id = info.draggingPasteboard.string(forType: SidebarRow.personType),
              id != personId else { return nil }
        return id
    }

    override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation {
        guard droppedId(sender) != nil else { return [] }
        dropHighlight = true
        needsDisplay = true
        return .copy
    }

    override func draggingExited(_ sender: NSDraggingInfo?) {
        dropHighlight = false
        needsDisplay = true
    }

    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        dropHighlight = false
        needsDisplay = true
        guard let id = droppedId(sender) else { return false }
        let f = onPersonDropped
        DispatchQueue.main.async { f?(id) }
        return true
    }

    override func menu(for event: NSEvent) -> NSMenu? {
        return menuProvider?()
    }
}

/// Bottone di solo testo (es. "+ Nuovo gruppo").
final class TextButton: NSView {
    var text: String { didSet { needsDisplay = true } }
    var size: CGFloat
    var onDark = false   // nella colonna nera
    var onClick: (() -> Void)?

    init(_ text: String, size: CGFloat = 12, frame: NSRect) {
        self.text = text
        self.size = size
        super.init(frame: frame)
        setAccessibilityElement(true)
        setAccessibilityRole(.button)
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) non usato")
    }

    override func accessibilityLabel() -> String? { return text }
    override func accessibilityPerformPress() -> Bool { onClick?(); return true }

    private var hover = false { didSet { needsDisplay = true } }
    private var tracking: NSTrackingArea?
    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }
    override func mouseEntered(with event: NSEvent) { hover = true }
    override func mouseExited(with event: NSEvent) { hover = false }

    /// Il "+" davanti al testo è in vermiglio come nel logo; sotto il mouse tutta la scritta.
    override func draw(_ dirtyRect: NSRect) {
        let s = NSMutableAttributedString(attributedString: Style.label(text, size: size, color: hover ? Style.accent : (onDark ? Style.sideInk : Style.ink), spacing: 0.1))
        if text.hasPrefix("+") { s.addAttribute(.foregroundColor, value: Style.accent, range: NSRange(location: 0, length: 1)) }
        let sz = s.size()
        s.draw(at: NSPoint(x: 0, y: (bounds.height - sz.height) / 2))
    }

    override func mouseDown(with event: NSEvent) {
        onClick?()
    }

    override func resetCursorRects() {
        addCursorRect(bounds, cursor: .pointingHand)
    }
}
