import Cocoa
import ImageIO

// HYPER+ TOOLS · disegno degli schemi (stile disegno tecnico: linee fini, quote con tratti obliqui,
// incognite in vermiglio) e piccoli controlli vettoriali (lucchetto, stella).

extension Notification.Name {
    static let hyperStyleChanged = Notification.Name("HyperplusStyleChanged")   // tema, epoca, cianografia
}

enum HTRender {
    /// Per il PDF: colori fissi da carta (nero, grigi, vermiglio), qualunque sia il tema dello schermo.
    static var printing = false
    static var ink: NSColor { return printing ? NSColor(white: 0.08, alpha: 1) : Style.ink }
    static var muted: NSColor { return printing ? NSColor(white: 0.42, alpha: 1) : Style.muted }
    static var faint: NSColor { return printing ? NSColor(white: 0.62, alpha: 1) : Style.faint }
    static var accent: NSColor { return printing ? NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 1) : Style.accent }
    static var paper: NSColor { return printing ? .white : Style.paper }
    static var rule: NSColor { return printing ? NSColor(white: 0.8, alpha: 1) : Style.rule }
    /// Disegna gli schemi uno sotto l'altro nel rettangolo dato (coordinate con origine in basso).
    static func draw(_ drawings: [HTDrawing], in rect: NSRect) {
        guard !drawings.isEmpty else { return }
        let gap: CGFloat = 10
        let h = (rect.height - gap * CGFloat(drawings.count - 1)) / CGFloat(drawings.count)
        for (i, d) in drawings.enumerated() {
            let r = NSRect(x: rect.minX, y: rect.maxY - CGFloat(i + 1) * h - CGFloat(i) * gap, width: rect.width, height: h)
            draw(d, in: r)
        }
    }

    /// Palette: striscia proporzionale alla superficie e, sotto, un campione per colore con HEX e percentuale.
    static func palette(_ chips: [HTChip], in rect: NSRect) {
        func fill(_ c: HTChip) -> NSColor {
            guard let v = c.rgb, v.count == 3 else { return faint.withAlphaComponent(0.35) }
            return NSColor(srgbRed: CGFloat(v[0]), green: CGFloat(v[1]), blue: CGFloat(v[2]), alpha: 1)
        }
        let area = NSRect(x: rect.minX + 20, y: rect.minY + 14, width: max(10, rect.width - 40), height: max(10, rect.height - 38))
        let stripH = min(44, area.height * 0.32)
        let strip = NSRect(x: area.minX, y: area.maxY - stripH, width: area.width, height: stripH)
        let total = max(1e-9, chips.reduce(0) { $0 + $1.share })
        var x = strip.minX
        for c in chips {
            let wd = strip.width * CGFloat(c.share / total)
            fill(c).setFill()
            NSBezierPath.fill(NSRect(x: x, y: strip.minY, width: wd, height: strip.height))
            x += wd
        }
        rule.setStroke(); NSBezierPath(rect: strip).stroke()

        let named = chips.filter { $0.rgb != nil }
        guard !named.isEmpty else { return }
        let gap: CGFloat = 10
        let below = strip.minY - area.minY - 14
        let cw = (area.width - gap * CGFloat(named.count - 1)) / CGFloat(named.count)
        let showHex = cw >= 58
        let side = max(8, min(cw, below - (showHex ? 30 : 16)))
        for (i, c) in named.enumerated() {
            let cx = area.minX + CGFloat(i) * (cw + gap)
            let sq = NSRect(x: cx + (cw - side) / 2, y: strip.minY - 14 - side, width: side, height: side)
            let path = NSBezierPath(roundedRect: sq, xRadius: 4, yRadius: 4)
            fill(c).setFill(); path.fill()
            rule.setStroke(); path.stroke()
            var y = sq.minY - 14
            if showHex {
                let t = Style.label(c.text, size: 10, color: ink, spacing: 0, medium: i == 0)
                t.draw(at: NSPoint(x: sq.midX - t.size().width / 2, y: y))
                y -= 13
            }
            let pct = Style.label(HTFormat.num(c.share * 100, 1) + " %", size: 9.5, color: i == 0 ? accent : muted, spacing: 0, medium: i == 0)
            pct.draw(at: NSPoint(x: sq.midX - pct.size().width / 2, y: y))
        }
    }

    static func draw(_ d: HTDrawing, in rect: NSRect) {
        if !d.caption.isEmpty {
            Style.label(d.caption.uppercased(), size: 9, color: muted, spacing: 0.9)
                .draw(at: NSPoint(x: rect.minX + 2, y: rect.maxY - 13))
        }
        if !d.palette.isEmpty { palette(d.palette, in: rect); return }
        if let c = d.swatch, c.count == 3 {
            let sw = NSRect(x: rect.minX + 20, y: rect.minY + 20, width: rect.width - 40, height: rect.height - 46)
            NSColor(srgbRed: CGFloat(c[0]), green: CGFloat(c[1]), blue: CGFloat(c[2]), alpha: 1).setFill()
            NSBezierPath.fill(sw)
            rule.setStroke(); NSBezierPath(rect: sw).stroke()
            return
        }
        var pts: [HTPt] = d.polys.flatMap { $0.pts } + d.dims.flatMap { [$0.a, $0.b] } + d.labels.map { $0.at } + d.arcs.map { $0.center }
        if pts.isEmpty { return }
        if pts.count == 1 { pts.append(HTPt(pts[0].x + 1, pts[0].y + 1)) }
        var minX = pts.map { $0.x }.min()!, maxX = pts.map { $0.x }.max()!
        var minY = pts.map { $0.y }.min()!, maxY = pts.map { $0.y }.max()!
        if maxX - minX < 1e-9 { minX -= 0.5; maxX += 0.5 }
        if maxY - minY < 1e-9 { minY -= 0.5; maxY += 0.5 }
        // margini per quote e scritte
        let box = NSRect(x: rect.minX + 46, y: rect.minY + 34, width: max(10, rect.width - 92), height: max(10, rect.height - 34 - 26))
        let sx = box.width / CGFloat(maxX - minX), sy = box.height / CGFloat(maxY - minY)
        let s = min(sx, sy)
        let ox = box.midX - CGFloat((minX + maxX) / 2) * s, oy = box.midY - CGFloat((minY + maxY) / 2) * s
        func P(_ p: HTPt) -> NSPoint { return NSPoint(x: ox + CGFloat(p.x) * s, y: oy + CGFloat(p.y) * s) }

        for p in d.polys where p.fill && p.pts.count >= 3 {
            let path = NSBezierPath()
            path.move(to: P(p.pts[0])); p.pts.dropFirst().forEach { path.line(to: P($0)) }; path.close()
            (p.stroke == .solid ? ink : (p.stroke == .accent ? accent.withAlphaComponent(0.14) : ink.withAlphaComponent(0.06))).setFill()
            path.fill()
        }
        for p in d.polys where p.pts.count >= 2 && p.stroke != .solid {
            let path = NSBezierPath()
            path.move(to: P(p.pts[0])); p.pts.dropFirst().forEach { path.line(to: P($0)) }
            if p.closed { path.close() }
            stroke(path, p.stroke)
        }
        for a in d.arcs {
            let c = P(a.center), r = CGFloat(a.radiusPt)
            let path = NSBezierPath()
            path.appendArc(withCenter: c, radius: r, startAngle: CGFloat(min(a.from, a.to)), endAngle: CGFloat(max(a.from, a.to)))
            stroke(path, a.highlight ? .accent : .thin)
            let mid = (a.from + a.to) / 2 * .pi / 180
            let t = Style.label(a.text, size: 9.5, color: a.highlight ? accent : ink, spacing: 0, medium: a.highlight)
            let tp = NSPoint(x: c.x + (r + 6) * CGFloat(cos(mid)), y: c.y + (r + 6) * CGFloat(sin(mid)) - t.size().height / 2)
            t.draw(at: NSPoint(x: cos(mid) < -0.2 ? tp.x - t.size().width : tp.x, y: tp.y))
        }
        for q in d.dims { dimension(q, P(q.a), P(q.b)) }
        for l in d.labels where !l.text.isEmpty {
            let t = Style.label(l.text, size: l.small ? 9 : 11, color: l.highlight ? accent : muted, spacing: 0.2, medium: l.highlight)
            let p = P(l.at), sz = t.size()
            var x = p.x - sz.width / 2
            x = min(max(x, rect.minX + 2), rect.maxX - sz.width - 2)
            t.draw(at: NSPoint(x: x, y: p.y + 4))
        }
    }

    static func stroke(_ path: NSBezierPath, _ s: HTStroke) {
        switch s {
        case .thin: path.lineWidth = 0.75; ink.setStroke()
        case .strong: path.lineWidth = 1.5; ink.setStroke()
        case .dashed: path.lineWidth = 0.75; path.setLineDash([5, 3], count: 2, phase: 0); muted.setStroke()
        case .accent: path.lineWidth = 1.25; accent.setStroke()
        case .faint: path.lineWidth = 0.6; path.setLineDash([2, 2], count: 2, phase: 0); faint.setStroke()
        case .solid: path.lineWidth = 0; ink.setStroke()
        }
        path.lineCapStyle = .round
        path.lineJoinStyle = .round
        path.stroke()
    }

    /// Quota architettonica: linee di richiamo, linea di quota, tratti obliqui a 45°, testo parallelo.
    static func dimension(_ q: HTDim, _ a: NSPoint, _ b: NSPoint) {
        let dx = b.x - a.x, dy = b.y - a.y
        let len = sqrt(dx * dx + dy * dy)
        guard len > 0.5 else { return }
        let ux = dx / len, uy = dy / len
        let nx = -uy, ny = ux
        let off = CGFloat(q.offset), sg: CGFloat = off >= 0 ? 1 : -1
        let a2 = NSPoint(x: a.x + nx * off, y: a.y + ny * off), b2 = NSPoint(x: b.x + nx * off, y: b.y + ny * off)
        let col = q.highlight ? accent : ink
        let ext = NSBezierPath()
        ext.move(to: NSPoint(x: a.x + nx * 3 * sg, y: a.y + ny * 3 * sg)); ext.line(to: NSPoint(x: a2.x + nx * 3 * sg, y: a2.y + ny * 3 * sg))
        ext.move(to: NSPoint(x: b.x + nx * 3 * sg, y: b.y + ny * 3 * sg)); ext.line(to: NSPoint(x: b2.x + nx * 3 * sg, y: b2.y + ny * 3 * sg))
        ext.lineWidth = 0.5
        muted.setStroke(); ext.stroke()
        let line = NSBezierPath()
        line.move(to: NSPoint(x: a2.x - ux * 4, y: a2.y - uy * 4)); line.line(to: NSPoint(x: b2.x + ux * 4, y: b2.y + uy * 4))
        line.lineWidth = 0.6
        col.setStroke(); line.stroke()
        let tick = NSBezierPath()
        for p in [a2, b2] {
            let tx = (ux + nx) * 3.5, ty = (uy + ny) * 3.5
            tick.move(to: NSPoint(x: p.x - tx, y: p.y - ty)); tick.line(to: NSPoint(x: p.x + tx, y: p.y + ty))
        }
        tick.lineWidth = 1.2
        col.setStroke(); tick.stroke()
        // testo parallelo alla quota, sempre leggibile (da sotto o da destra), dal lato esterno della quota
        var ang = atan2(uy, ux)
        if ang > .pi / 2 + 0.001 { ang -= .pi } else if ang <= -.pi / 2 + 0.001 { ang += .pi }
        let t = Style.label(q.text, size: 10, color: col, spacing: 0, medium: q.highlight)
        let sz = t.size()
        let mid = NSPoint(x: (a2.x + b2.x) / 2, y: (a2.y + b2.y) / 2)
        let upX = -sin(ang), upY = cos(ang)
        let above = (nx * sg * upX + ny * sg * upY) >= 0
        NSGraphicsContext.saveGraphicsState()
        let tr = NSAffineTransform()
        tr.translateX(by: mid.x, yBy: mid.y)
        tr.rotate(byRadians: ang)
        tr.concat()
        let y: CGFloat = above ? 1.5 : -sz.height - 1.5
        paper.withAlphaComponent(0.85).setFill()
        NSBezierPath.fill(NSRect(x: -sz.width / 2 - 2, y: y, width: sz.width + 4, height: sz.height))
        t.draw(at: NSPoint(x: -sz.width / 2, y: y))
        NSGraphicsContext.restoreGraphicsState()
    }
}

/// Vista degli schemi: si ridisegna col tema; accetta un'immagine trascinata (per il modulo pixel).
final class HTDrawingView: NSView {
    var drawings: [HTDrawing] = [] { didSet { needsDisplay = true } }
    var placeholder = "" { didSet { needsDisplay = true } }
    var onDropImage: ((URL) -> Void)? { didSet { registerForDraggedTypes(onDropImage == nil ? [] : [.fileURL]) } }
    private var dropping = false { didSet { needsDisplay = true } }

    override func draw(_ dirtyRect: NSRect) {
        let r = bounds.insetBy(dx: 0.5, dy: 0.5)
        let frame = NSBezierPath(rect: r)
        frame.lineWidth = dropping ? 1.5 : 0.5
        (dropping ? Style.accent : Style.rule).setStroke()
        frame.stroke()
        if drawings.isEmpty {
            let t = Style.label(placeholder, size: 11, color: Style.faint, spacing: 0.3)
            let sz = t.size()
            t.draw(at: NSPoint(x: bounds.midX - sz.width / 2, y: bounds.midY - sz.height / 2))
            return
        }
        HTRender.draw(drawings, in: bounds.insetBy(dx: 10, dy: 8))
    }

    override func viewDidChangeEffectiveAppearance() { needsDisplay = true }

    override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation {
        guard onDropImage != nil, imageURL(sender) != nil else { return [] }
        dropping = true
        return .copy
    }
    override func draggingExited(_ sender: NSDraggingInfo?) { dropping = false }
    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        dropping = false
        guard let u = imageURL(sender) else { return false }
        onDropImage?(u)
        return true
    }
    private func imageURL(_ s: NSDraggingInfo) -> URL? {
        let urls = s.draggingPasteboard.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL]
        return urls?.first
    }

    override var isFlipped: Bool { return false }
    override func accessibilityRole() -> NSAccessibility.Role? { return .image }
    override func accessibilityLabel() -> String? { return drawings.map { $0.caption }.joined(separator: ", ") }
}

/// Informazioni lette da un file immagine (senza modificarlo). I ppi solo se il file li dichiara.
struct HTImageInfo {
    var name: String
    var px: (Int, Int)
    var ppi: (Double, Double)?
    var profile: String?
    var bytes: Int64

    static func read(_ u: URL) -> HTImageInfo? {
        guard let src = CGImageSourceCreateWithURL(u as CFURL, nil),
              let p = CGImageSourceCopyPropertiesAtIndex(src, 0, nil) as? [String: Any],
              let w = (p[kCGImagePropertyPixelWidth as String] as? NSNumber)?.intValue,
              let h = (p[kCGImagePropertyPixelHeight as String] as? NSNumber)?.intValue else { return nil }
        var ppi: (Double, Double)?
        if let x = (p[kCGImagePropertyDPIWidth as String] as? NSNumber)?.doubleValue,
           let y = (p[kCGImagePropertyDPIHeight as String] as? NSNumber)?.doubleValue, x > 0, y > 0 { ppi = (x, y) }
        // orientamento EXIF 5…8: l'immagine si vede ruotata di 90°
        var size = (w, h)
        if let o = (p[kCGImagePropertyOrientation as String] as? NSNumber)?.intValue, o >= 5 { size = (h, w) }
        let bytes = ((try? FileManager.default.attributesOfItem(atPath: u.path))?[.size] as? NSNumber)?.int64Value ?? 0
        return HTImageInfo(name: u.lastPathComponent, px: size, ppi: ppi, profile: p[kCGImagePropertyProfileName as String] as? String, bytes: bytes)
    }

    var text: String {
        var s = name + " · " + HTFormat.int(px.0) + " × " + HTFormat.int(px.1) + " px"
        if let r = ppi { s += " · " + HTFormat.num(r.0, 0) + (abs(r.0 - r.1) > 0.5 ? "×" + HTFormat.num(r.1, 0) : "") + " ppi dichiarati" } else { s += " · risoluzione non dichiarata" }
        if let pr = profile { s += " · " + pr }
        s += " · " + HTPixels.bytesText(Double(bytes))
        return s
    }
}

/// Pulsante vettoriale (lucchetto, stella): vero NSButton, quindi tastiera e VoiceOver funzionano.
final class HTIconButton: NSButton {
    enum Icon { case lock, star }
    let icon: Icon
    var on = false { didSet { needsDisplay = true; setAccessibilityValue(on ? "attivo" : "non attivo") } }

    init(_ icon: Icon, label: String) {
        self.icon = icon
        super.init(frame: NSRect(x: 0, y: 0, width: 18, height: 18))
        isBordered = false
        title = ""
        setButtonType(.momentaryChange)
        setAccessibilityLabel(label)
        toolTip = label
    }
    required init?(coder: NSCoder) { fatalError("non usato") }

    override func draw(_ dirtyRect: NSRect) {
        let c = on ? Style.accent : Style.faint
        let r = bounds.insetBy(dx: 3, dy: 3)
        switch icon {
        case .lock:
            let body = NSBezierPath(rect: NSRect(x: r.minX + 1, y: r.minY, width: r.width - 2, height: r.height * 0.55))
            let shackle = NSBezierPath()
            let cx = r.midX, top = r.maxY - 0.5, rad = (r.width - 5) / 2
            let baseY = r.minY + r.height * 0.55
            shackle.move(to: NSPoint(x: cx - rad, y: baseY))
            shackle.line(to: NSPoint(x: cx - rad, y: top - rad))
            shackle.appendArc(withCenter: NSPoint(x: cx, y: top - rad), radius: rad, startAngle: 180, endAngle: on ? 0 : 20, clockwise: true)
            if on { shackle.line(to: NSPoint(x: cx + rad, y: baseY)) }
            shackle.lineWidth = 1.1
            c.setStroke(); shackle.stroke()
            if on { c.setFill(); body.fill() } else { body.lineWidth = 1; c.setStroke(); body.stroke() }
        case .star:
            let p = NSBezierPath()
            for i in 0..<10 {
                let a = CGFloat(i) * .pi / 5 + .pi / 2
                let rr = (i % 2 == 0 ? r.width / 2 : r.width / 4.6)
                let pt = NSPoint(x: r.midX + rr * cos(a), y: r.midY + rr * sin(a) - 0.5)
                if i == 0 { p.move(to: pt) } else { p.line(to: pt) }
            }
            p.close()
            p.lineWidth = 1
            if on { Style.accent.setFill(); p.fill() } else { Style.muted.setStroke(); p.stroke() }
        }
    }

    override func drawFocusRingMask() { NSBezierPath(rect: bounds).fill() }
    override var focusRingMaskBounds: NSRect { return bounds }
}
