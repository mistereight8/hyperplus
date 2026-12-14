import Cocoa

// 1% Club: effetti rarissimi su azioni comuni.
// La scelta è "a sorte" ma deterministica (hash dell'id del messaggio): tutti i Mac vedono lo stesso
// effetto sullo stesso messaggio, senza bisogno di messaggi in più in rete.
// - reazione dorata          (per messaggio + emoji + persona)
// - messaggio con aeroplanino (all'arrivo o all'invio)
// - avatar con occhiali da sole (nella riga di quel messaggio)
// - foto che esce da una stampantina (immagine ricevuta o inviata)
// - pulsante di invio rosso meccanico (questo è casuale e solo locale: dura fino all'invio successivo)

enum UnoPerCento {
    /// true circa una volta su cento, sempre uguale per la stessa chiave.
    static func hit(_ key: String, _ salt: String) -> Bool {
        var h: UInt64 = 0xcbf29ce484222325
        for b in (salt + "|" + key).utf8 { h = (h ^ UInt64(b)) &* 0x100000001b3 }
        return h % 100 == 0
    }

    static func isImage(_ path: String) -> Bool {
        return ["jpg", "jpeg", "png", "heic", "heif", "tif", "tiff", "gif", "webp", "bmp"].contains((path as NSString).pathExtension.lowercased())
    }

    static let gold = NSColor(srgbRed: 0.83, green: 0.66, blue: 0.2, alpha: 1)

    // MARK: Occhiali da sole

    static func withSunglasses(_ base: NSImage) -> NSImage {
        let s = base.size
        return NSImage(size: s, flipped: false) { r in
            base.draw(in: r)
            let w = r.width, y = r.height * 0.52, lh = r.height * 0.2
            NSColor.black.setFill()
            NSBezierPath(roundedRect: NSRect(x: w * 0.12, y: y, width: w * 0.32, height: lh), xRadius: lh * 0.4, yRadius: lh * 0.4).fill()
            NSBezierPath(roundedRect: NSRect(x: w * 0.56, y: y, width: w * 0.32, height: lh), xRadius: lh * 0.4, yRadius: lh * 0.4).fill()
            NSBezierPath.fill(NSRect(x: w * 0.42, y: y + lh * 0.55, width: w * 0.16, height: max(1, lh * 0.18)))
            NSColor(white: 1, alpha: 0.6).setFill()
            NSBezierPath.fill(NSRect(x: w * 0.17, y: y + lh * 0.55, width: w * 0.08, height: max(1, lh * 0.15)))
            NSBezierPath.fill(NSRect(x: w * 0.61, y: y + lh * 0.55, width: w * 0.08, height: max(1, lh * 0.15)))
            return true
        }
    }

    // MARK: Aeroplanino di carta

    static func paperPlane(_ size: CGFloat) -> NSImage {
        return NSImage(size: NSSize(width: size, height: size), flipped: false) { r in
            let w = r.width, h = r.height
            let body = NSBezierPath()
            body.move(to: NSPoint(x: 0, y: h * 0.45))
            body.line(to: NSPoint(x: w, y: h * 0.95))
            body.line(to: NSPoint(x: w * 0.55, y: 0))
            body.line(to: NSPoint(x: w * 0.42, y: h * 0.33))
            body.close()
            NSColor.white.setFill()
            body.fill()
            NSColor(white: 0.25, alpha: 1).setStroke()
            body.lineWidth = 1
            body.stroke()
            let fold = NSBezierPath()
            fold.move(to: NSPoint(x: w, y: h * 0.95))
            fold.line(to: NSPoint(x: w * 0.42, y: h * 0.33))
            fold.line(to: NSPoint(x: w * 0.36, y: h * 0.12))
            fold.lineWidth = 0.8
            fold.stroke()
            return true
        }
    }

    /// L'aeroplanino attraversa la finestra con una piccola onda.
    static func flyPlane(in v: NSView) {
        let iv = NSImageView(frame: NSRect(x: -60, y: 0, width: 46, height: 46))
        iv.image = paperPlane(46)
        v.addSubview(iv)
        let w = v.bounds.width, h = v.bounds.height
        let y0 = v.isFlipped ? h * 0.7 : h * 0.3
        let t0 = Date()
        if AppCore.shared.soundsOn { NSSound(named: "Blow")?.play() }
        Timer.scheduledTimer(withTimeInterval: 1.0 / 60, repeats: true) { t in
            let x = Date().timeIntervalSince(t0) / 2.2
            if x >= 1 { t.invalidate(); iv.removeFromSuperview(); return }
            let px = -60 + (w + 120) * CGFloat(x)
            let wave = sin(CGFloat(x) * .pi * 3) * 30
            let rise = (v.isFlipped ? -1 : 1) * CGFloat(x) * h * 0.35
            iv.frame.origin = NSPoint(x: px, y: y0 + rise + wave)
        }
    }

    // MARK: Stampantina fotografica

    static func printPhoto(_ photo: NSImage, in v: NSView) {
        let o = PrinterOverlay(frame: v.bounds, photo: photo)
        o.autoresizingMask = [.width, .height]
        v.addSubview(o)
        o.start()
    }
}

final class PrinterOverlay: NSView {
    private let photo: NSImage
    private var t0 = Date()
    private var timer: Timer?

    init(frame: NSRect, photo: NSImage) {
        self.photo = photo
        super.init(frame: frame)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override var isFlipped: Bool { return false }

    func start() {
        t0 = Date()
        if AppCore.shared.soundsOn { NSSound(named: "Purr")?.play() }
        timer = Timer.scheduledTimer(withTimeInterval: 1.0 / 60, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            self.needsDisplay = true
            if Date().timeIntervalSince(self.t0) > 4.2 { self.timer?.invalidate(); self.removeFromSuperview() }
        }
    }

    override func mouseDown(with event: NSEvent) { timer?.invalidate(); removeFromSuperview() }

    override func draw(_ dirtyRect: NSRect) {
        let el = Date().timeIntervalSince(t0)
        let fade = CGFloat(min(1, el / 0.3, max(0, (4.2 - el) / 0.5)))
        NSColor(white: 0, alpha: 0.25 * fade).setFill()
        NSBezierPath.fill(bounds)
        // stampantina: corpo, fessura, lucina
        let pw: CGFloat = 190, ph: CGFloat = 70
        let body = NSRect(x: bounds.midX - pw / 2, y: bounds.midY - 120, width: pw, height: ph)
        // foto che esce dalla fessura (prima di disegnare la stampante, così sembra uscire da dentro)
        let fw: CGFloat = 150
        let s = photo.size
        let fh = fw / max(s.width, 1) * max(s.height, 1) * 0.8 + 28
        let k = CGFloat(min(1, max(0, (el - 0.3) / 2.4)))
        let eased = 1 - pow(1 - k, 2)
        let slotY = body.maxY - 8
        let photoRect = NSRect(x: bounds.midX - fw / 2, y: slotY - fh + fh * eased, width: fw, height: fh)
        NSGraphicsContext.saveGraphicsState()
        NSBezierPath(rect: NSRect(x: 0, y: slotY, width: bounds.width, height: bounds.height)).addClip()
        NSColor.white.withAlphaComponent(fade).setFill()
        NSBezierPath.fill(photoRect)
        let inner = photoRect.insetBy(dx: 8, dy: 0)
        let img = NSRect(x: inner.minX, y: photoRect.minY + 24, width: inner.width, height: photoRect.height - 32)
        // l'immagine "si sviluppa": prima grigia e chiara, poi a colori
        photo.draw(in: img, from: .zero, operation: .sourceOver, fraction: fade * CGFloat(min(1, max(0.15, (el - 1.2) / 1.6))))
        NSColor(white: 0.85, alpha: 1).setStroke()
        NSBezierPath(rect: photoRect).stroke()
        NSGraphicsContext.restoreGraphicsState()

        NSColor(srgbRed: 0.93, green: 0.93, blue: 0.95, alpha: fade).setFill()
        NSBezierPath(roundedRect: body, xRadius: 14, yRadius: 14).fill()
        NSColor(white: 0.3, alpha: fade).setStroke()
        let b = NSBezierPath(roundedRect: body, xRadius: 14, yRadius: 14); b.lineWidth = 1.2; b.stroke()
        NSColor(white: 0.15, alpha: fade).setFill()
        NSBezierPath(roundedRect: NSRect(x: bounds.midX - 82, y: slotY - 3, width: 164, height: 6), xRadius: 3, yRadius: 3).fill()
        let on = Int(el * 4) % 2 == 0 && el < 2.8
        (on ? NSColor(srgbRed: 0.2, green: 0.85, blue: 0.3, alpha: fade) : NSColor(white: 0.6, alpha: fade)).setFill()
        NSBezierPath(ovalIn: NSRect(x: body.maxX - 26, y: body.minY + 14, width: 9, height: 9)).fill()
        NSAttributedString(string: "Hyper+ instant", attributes: [.font: Style.font(10, medium: true), .foregroundColor: NSColor(white: 0.35, alpha: fade)])
            .draw(at: NSPoint(x: body.minX + 16, y: body.minY + 12))
    }
}
