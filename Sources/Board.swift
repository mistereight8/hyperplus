import Cocoa

// Superficie libera (motore comune a Pinboard e Live Message): immagini, post-it, testi, frecce,
// quote, campioni colore, collegamenti ai messaggi; si spostano, si ridimensionano, si votano.

struct BoardItem: Codable {
    var id: String
    var kind: String            // image, postit, text, arrow, quota, swatch, link
    var x: Double
    var y: Double
    var w: Double
    var h: Double
    var x2: Double = 0          // freccia e quota: punto finale
    var y2: Double = 0
    var text: String = ""
    var rgba: [Double] = [1, 0.9, 0.45, 1]
    var file: String? = nil     // immagine: nome del file nella cartella della superficie
    var link: String? = nil     // "convKey|msgId" oppure percorso di un file
    var votes: [String]? = nil
    var by: String = ""
    var byName: String = ""
    var z: Double = 0
    var rev: Int = 1
    var deleted: Bool? = nil
    var editor: String? = nil            // chi ha fatto l'ultima modifica (spareggio a parità di revisione, punto 13)
    var voteLog: [String: Double]? = nil // votante -> istante; negativo = voto tolto (i ♥ si uniscono, non si sovrascrivono)

    var rect: NSRect { return NSRect(x: x, y: y, width: w, height: h) }
    var color: NSColor { return NSColor(srgbRed: CGFloat(rgba[safe: 0] ?? 0), green: CGFloat(rgba[safe: 1] ?? 0), blue: CGFloat(rgba[safe: 2] ?? 0), alpha: CGFloat(rgba[safe: 3] ?? 1)) }

    static func rgba(_ c: NSColor) -> [Double] {
        let s = c.usingColorSpace(.sRGB) ?? c
        return [Double(s.redComponent), Double(s.greenComponent), Double(s.blueComponent), Double(s.alphaComponent)]
    }
}

enum BoardImages {
    /// Copia un'immagine nella cartella della superficie, ridotta a 2000 px (JPEG): pesa poco in rete e su disco.
    static func importImage(_ src: URL, into dir: URL) -> (String, NSSize)? {
        let u = Votazioni.imageFile(src)
        guard let img = NSImage(contentsOf: u), let rep0 = img.representations.first else { return nil }
        var size = NSSize(width: rep0.pixelsWide > 0 ? rep0.pixelsWide : Int(img.size.width), height: rep0.pixelsHigh > 0 ? rep0.pixelsHigh : Int(img.size.height))
        let k = min(1, 2000 / max(size.width, size.height, 1))
        size = NSSize(width: max(1, (size.width * k).rounded()), height: max(1, (size.height * k).rounded()))
        guard let bmp = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width), pixelsHigh: Int(size.height), bitsPerSample: 8,
                                         samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .calibratedRGB, bytesPerRow: 0, bitsPerPixel: 0)
        else { return nil }
        bmp.size = size
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bmp)
        NSColor.white.setFill(); NSBezierPath.fill(NSRect(origin: .zero, size: size))
        img.draw(in: NSRect(origin: .zero, size: size))
        NSGraphicsContext.restoreGraphicsState()
        guard let jpg = bmp.representation(using: .jpeg, properties: [.compressionFactor: 0.85]) else { return nil }
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let name = UUID().uuidString + ".jpg"
        guard (try? jpg.write(to: dir.appendingPathComponent(name))) != nil else { return nil }
        return (name, size)
    }
}

final class BoardView: NSView {
    var items: [BoardItem] = [] { didSet { needsDisplay = true } }
    var folder: URL
    var onChange: ((BoardItem) -> Void)?
    var onImport: ((URL, NSPoint) -> Void)?
    var onMouseMove: ((NSPoint) -> Void)?
    var onOpenLink: ((String) -> Void)?
    var cursors: [String: (p: NSPoint, name: String, color: NSColor, at: Date)] = [:] { didSet { needsDisplay = true } }
    var tool = "select"          // select, arrow, quota
    var color = NSColor(srgbRed: 0.85, green: 0.2, blue: 0.15, alpha: 1)
    var showVotes = true
    private(set) var selected: String?
    private var drag: (id: String, start: NSPoint, orig: BoardItem, resize: Bool)?
    private var creating: BoardItem?
    private var cache: [String: NSImage] = [:]
    private var tracking: NSTrackingArea?

    init(frame: NSRect, folder: URL) {
        self.folder = folder
        super.init(frame: frame)
        registerForDraggedTypes([.fileURL])
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override var isFlipped: Bool { return true }
    override var acceptsFirstResponder: Bool { return true }

    override func updateTrackingAreas() {
        if let t = tracking { removeTrackingArea(t) }
        tracking = NSTrackingArea(rect: bounds, options: [.mouseMoved, .activeInKeyWindow, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(tracking!)
    }

    override func mouseMoved(with e: NSEvent) { onMouseMove?(convert(e.locationInWindow, from: nil)) }

    private var visible: [BoardItem] { return items.filter { $0.deleted != true }.sorted { $0.z < $1.z } }

    func image(_ f: String) -> NSImage? {
        if let i = cache[f] { return i }
        let i = NSImage(contentsOf: folder.appendingPathComponent(f))
        if i != nil { cache[f] = i }
        return i
    }

    func forgetImageCache() { cache.removeAll() }
    func deselect() { selected = nil; display() }

    // MARK: Disegno

    override func draw(_ dirtyRect: NSRect) {
        NSColor(white: 0.97, alpha: 1).setFill(); NSBezierPath.fill(dirtyRect)
        NSColor(white: 0.82, alpha: 1).setFill()
        var gx = (dirtyRect.minX / 24).rounded(.down) * 24
        while gx < dirtyRect.maxX {
            var gy = (dirtyRect.minY / 24).rounded(.down) * 24
            while gy < dirtyRect.maxY { NSBezierPath.fill(NSRect(x: gx, y: gy, width: 1.2, height: 1.2)); gy += 24 }
            gx += 24
        }
        for it in visible { drawItem(it) }
        if let c = creating { drawItem(c) }
        for (_, c) in cursors where Date().timeIntervalSince(c.at) < 6 {
            let p = NSBezierPath()
            p.move(to: c.p); p.line(to: NSPoint(x: c.p.x, y: c.p.y + 16)); p.line(to: NSPoint(x: c.p.x + 4.5, y: c.p.y + 12))
            p.line(to: NSPoint(x: c.p.x + 11, y: c.p.y + 12)); p.close()
            c.color.setFill(); p.fill(); NSColor.white.setStroke(); p.stroke()
            NSAttributedString(string: " " + c.name + " ", attributes: [.font: Style.font(10.5, medium: true), .foregroundColor: NSColor.white,
                                                                        .backgroundColor: c.color]).draw(at: NSPoint(x: c.p.x + 10, y: c.p.y + 14))
        }
    }

    private func drawItem(_ it: BoardItem) {
        let r = it.rect
        let txt: (String, NSRect, CGFloat, NSColor) -> Void = { s, rr, size, col in
            let p = NSMutableParagraphStyle(); p.lineBreakMode = .byWordWrapping
            NSAttributedString(string: s, attributes: [.font: Style.font(size), .foregroundColor: col, .paragraphStyle: p])
                .draw(with: rr, options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])
        }
        switch it.kind {
        case "image":
            NSGraphicsContext.saveGraphicsState()
            let sh = NSShadow(); sh.shadowBlurRadius = 6; sh.shadowOffset = NSSize(width: 0, height: -2); sh.shadowColor = NSColor(white: 0, alpha: 0.25); sh.set()
            NSColor.white.setFill(); NSBezierPath.fill(r)
            NSGraphicsContext.restoreGraphicsState()
            if let f = it.file, let img = image(f) { img.draw(in: r, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil) }
            else { txt("immagine in arrivo…", r.insetBy(dx: 8, dy: 8), 11, .gray) }
        case "postit", "link":
            NSGraphicsContext.saveGraphicsState()
            let sh = NSShadow(); sh.shadowBlurRadius = 5; sh.shadowOffset = NSSize(width: 1, height: -3); sh.shadowColor = NSColor(white: 0, alpha: 0.22); sh.set()
            (it.kind == "link" ? NSColor.white : it.color).setFill(); NSBezierPath.fill(r)
            NSGraphicsContext.restoreGraphicsState()
            txt((it.kind == "link" ? "💬 " : "") + it.text, r.insetBy(dx: 10, dy: 10), 13.5, .black)
        case "text":
            txt(it.text, r, 17, it.color)
        case "swatch":
            it.color.setFill(); NSBezierPath.fill(r)
            NSColor.black.setStroke(); NSBezierPath(rect: r).stroke()
            NSAttributedString(string: it.text, attributes: [.font: Style.font(11, medium: true), .foregroundColor: NSColor.black])
                .draw(at: NSPoint(x: r.minX, y: r.maxY + 3))
        case "arrow", "quota":
            let a = NSPoint(x: it.x, y: it.y), b = NSPoint(x: it.x2, y: it.y2)
            let p = NSBezierPath(); p.move(to: a); p.line(to: b); p.lineWidth = it.kind == "arrow" ? 3 : 1.2
            it.color.setStroke(); p.stroke()
            let ang = atan2(b.y - a.y, b.x - a.x)
            if it.kind == "arrow" {
                let h = NSBezierPath(); h.move(to: b)
                h.line(to: NSPoint(x: b.x - 16 * cos(ang - 0.4), y: b.y - 16 * sin(ang - 0.4)))
                h.line(to: NSPoint(x: b.x - 16 * cos(ang + 0.4), y: b.y - 16 * sin(ang + 0.4))); h.close()
                it.color.setFill(); h.fill()
            } else {
                for q in [a, b] {
                    let t = NSBezierPath(); t.lineWidth = 2
                    t.move(to: NSPoint(x: q.x - 6 * cos(ang + .pi / 4), y: q.y - 6 * sin(ang + .pi / 4)))
                    t.line(to: NSPoint(x: q.x + 6 * cos(ang + .pi / 4), y: q.y + 6 * sin(ang + .pi / 4))); t.stroke()
                }
                let s = NSAttributedString(string: it.text, attributes: [.font: Style.font(13, medium: true), .foregroundColor: it.color,
                                                                         .backgroundColor: NSColor(white: 0.97, alpha: 0.9)])
                NSGraphicsContext.saveGraphicsState()
                let tr = NSAffineTransform()
                tr.translateX(by: (a.x + b.x) / 2, yBy: (a.y + b.y) / 2)
                var deg = ang * 180 / .pi
                if deg > 90 || deg < -90 { deg += 180 }
                tr.rotate(byDegrees: deg)
                tr.concat()
                s.draw(at: NSPoint(x: -s.size().width / 2, y: -s.size().height - 3))
                NSGraphicsContext.restoreGraphicsState()
            }
        default: break
        }
        if showVotes, let v = it.votes, !v.isEmpty, it.kind != "arrow" && it.kind != "quota" {
            let s = NSAttributedString(string: " ♥ \(v.count) ", attributes: [.font: Style.font(11, medium: true), .foregroundColor: NSColor.white,
                                                                             .backgroundColor: NSColor(srgbRed: 0.85, green: 0.2, blue: 0.35, alpha: 1)])
            s.draw(at: NSPoint(x: r.maxX - s.size().width + 4, y: r.minY - 8))
        }
        if it.id == selected {
            let sel = it.kind == "arrow" || it.kind == "quota" ? NSRect(x: min(it.x, it.x2), y: min(it.y, it.y2), width: abs(it.x2 - it.x), height: abs(it.y2 - it.y)).insetBy(dx: -6, dy: -6) : r.insetBy(dx: -4, dy: -4)
            let b = NSBezierPath(rect: sel); b.setLineDash([5, 3], count: 2, phase: 0); b.lineWidth = 1.5
            Style.accent.setStroke(); b.stroke()
            if it.kind != "arrow" && it.kind != "quota" { Style.accent.setFill(); NSBezierPath.fill(NSRect(x: r.maxX - 4, y: r.maxY - 4, width: 10, height: 10)) }
        }
    }

    // MARK: Interazione

    private func hit(_ p: NSPoint) -> (BoardItem, Bool)? {
        for it in visible.reversed() {
            if it.kind == "arrow" || it.kind == "quota" {
                let a = NSPoint(x: it.x, y: it.y), b = NSPoint(x: it.x2, y: it.y2)
                let l2 = max(1, pow(b.x - a.x, 2) + pow(b.y - a.y, 2))
                let t = max(0, min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2))
                if hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y))) < 8 { return (it, false) }
                continue
            }
            let handle = NSRect(x: it.rect.maxX - 8, y: it.rect.maxY - 8, width: 16, height: 16)
            if it.id == selected && handle.contains(p) { return (it, true) }
            if it.rect.insetBy(dx: -2, dy: -2).contains(p) { return (it, false) }
        }
        return nil
    }

    override func mouseDown(with e: NSEvent) {
        window?.makeFirstResponder(self)
        let p = convert(e.locationInWindow, from: nil)
        if tool == "arrow" || tool == "quota" {
            creating = BoardItem(id: UUID().uuidString, kind: tool, x: Double(p.x), y: Double(p.y), w: 0, h: 0, x2: Double(p.x), y2: Double(p.y),
                                 rgba: BoardItem.rgba(color))
            return
        }
        if let h = hit(p) {
            let it = h.0
            selected = it.id
            if e.clickCount == 2 { edit(it); return }
            drag = (it.id, p, it, h.1)
        } else {
            selected = nil
        }
        needsDisplay = true
    }

    override func mouseDragged(with e: NSEvent) {
        let p = convert(e.locationInWindow, from: nil)
        onMouseMove?(p)
        if var c = creating { c.x2 = Double(p.x); c.y2 = Double(p.y); creating = c; needsDisplay = true; return }
        guard let d = drag, let i = items.firstIndex(where: { $0.id == d.id }) else { return }
        let dx = Double(p.x - d.start.x), dy = Double(p.y - d.start.y)
        var it = d.orig
        if d.resize {
            let ratio = it.kind == "image" && d.orig.h > 0 ? d.orig.w / d.orig.h : 0
            it.w = max(40, d.orig.w + dx)
            it.h = ratio > 0 ? it.w / ratio : max(30, d.orig.h + dy)
        } else {
            it.x += dx; it.y += dy; it.x2 += dx; it.y2 += dy
        }
        items[i] = it
    }

    override func mouseUp(with e: NSEvent) {
        if var c = creating {
            creating = nil
            guard hypot(c.x2 - c.x, c.y2 - c.y) > 10 else { needsDisplay = true; return }
            if c.kind == "quota" {
                let a = NSAlert(); a.messageText = "Valore della quota"
                let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 200, height: 22)); f.placeholderString = "es. 3,20 m"
                a.accessoryView = f; a.addButton(withTitle: "OK"); a.addButton(withTitle: "Annulla"); a.window.initialFirstResponder = f
                guard a.runModal() == .alertFirstButtonReturn else { needsDisplay = true; return }
                c.text = f.stringValue
            }
            add(c)
            return
        }
        guard let d = drag else { return }
        drag = nil
        if var it = items.first(where: { $0.id == d.id }), it.x != d.orig.x || it.y != d.orig.y || it.w != d.orig.w || it.h != d.orig.h {
            it.rev = d.orig.rev + 1
            commit(it)
        }
    }

    override func keyDown(with e: NSEvent) {
        if (e.keyCode == 51 || e.keyCode == 117), let s = selected, var it = items.first(where: { $0.id == s }) {
            it.deleted = true; it.rev += 1; commit(it); selected = nil
        } else if e.modifierFlags.contains(.command), e.charactersIgnoringModifiers == "v" {
            paste()
        } else {
            super.keyDown(with: e)
        }
    }

    func add(_ i0: BoardItem) {
        var it = i0
        it.by = AppCore.shared.myId
        it.byName = AppCore.shared.myName
        it.z = (items.map { $0.z }.max() ?? 0) + 1
        items.append(it)
        selected = it.id
        onChange?(it)
    }

    func commit(_ it: BoardItem) {
        if let i = items.firstIndex(where: { $0.id == it.id }) { items[i] = it } else { items.append(it) }
        onChange?(it)
    }

    /// Punto libero al centro della parte visibile.
    var visibleCenter: NSPoint { let v = visibleRect; return NSPoint(x: v.midX, y: v.midY) }

    func paste() {
        let pb = NSPasteboard.general
        if let urls = pb.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL], !urls.isEmpty {
            for (k, u) in urls.enumerated() { onImport?(u, NSPoint(x: visibleCenter.x + CGFloat(k) * 30, y: visibleCenter.y + CGFloat(k) * 30)) }
        } else if let img = NSImage(pasteboard: pb), let tiff = img.tiffRepresentation {
            let u = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".tiff")
            try? tiff.write(to: u)
            onImport?(u, visibleCenter)
        } else if let s = pb.string(forType: .string), !s.isEmpty {
            add(BoardItem(id: UUID().uuidString, kind: "postit", x: Double(visibleCenter.x), y: Double(visibleCenter.y), w: 200, h: 140, text: s))
        }
    }

    func edit(_ it0: BoardItem) {
        var it = it0
        if it.kind == "link", let l = it.link { onOpenLink?(l); return }
        guard ["postit", "text", "quota", "swatch"].contains(it.kind) else { return }
        let a = NSAlert(); a.messageText = it.kind == "quota" ? "Valore della quota" : "Testo"
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 22)); f.stringValue = it.text
        a.accessoryView = f; a.addButton(withTitle: "OK"); a.addButton(withTitle: "Annulla"); a.window.initialFirstResponder = f
        guard a.runModal() == .alertFirstButtonReturn else { return }
        it.text = f.stringValue
        it.rev += 1
        commit(it)
    }

    override func menu(for e: NSEvent) -> NSMenu? {
        let p = convert(e.locationInWindow, from: nil)
        guard let hh = hit(p) else { return nil }
        let it = hh.0
        selected = it.id
        needsDisplay = true
        let m = NSMenu()
        func add(_ t: String, _ f: @escaping () -> Void) {
            let i = NSMenuItem(title: t, action: #selector(BoardMenuAction.run(_:)), keyEquivalent: "")
            let act = BoardMenuAction(f); i.target = act; i.representedObject = act
            m.addItem(i)
        }
        let me = AppCore.shared.myId
        if showVotes && it.kind != "arrow" && it.kind != "quota" {
            let mine = (it.votes ?? []).contains(me)
            add(mine ? "Togli il tuo ♥" : "♥ Mi piace") { [weak self] in
                var x = it; var v = x.votes ?? []
                if mine { v.removeAll { $0 == me } } else { v.append(me) }
                var log = x.voteLog ?? [:]
                for o in it.votes ?? [] where log[o] == nil { log[o] = 0 }   // voti di prima: valgono fino a modifica
                log[me] = (mine ? -1 : 1) * Date().timeIntervalSince1970
                x.voteLog = log
                x.votes = v.isEmpty ? nil : v; x.rev += 1; self?.commit(x)
            }
        }
        if ["postit", "text", "quota", "swatch"].contains(it.kind) { add("Modifica il testo…") { [weak self] in self?.edit(it) } }
        if let l = it.link { add("Apri l'originale") { [weak self] in self?.onOpenLink?(l) } }
        add("Porta in primo piano") { [weak self] in
            guard let self = self else { return }
            var x = it; x.z = (self.items.map { $0.z }.max() ?? 0) + 1; x.rev += 1; self.commit(x)
        }
        m.addItem(.separator())
        add("Elimina") { [weak self] in var x = it; x.deleted = true; x.rev += 1; self?.commit(x) }
        return m
    }

    // MARK: Trascinamento di file

    override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation { return .copy }

    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        guard let urls = sender.draggingPasteboard.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL] else { return false }
        let p = convert(sender.draggingLocation, from: nil)
        for (k, u) in urls.enumerated() { onImport?(u, NSPoint(x: p.x + CGFloat(k) * 30, y: p.y + CGFloat(k) * 30)) }
        return true
    }

    /// Ingombro di tutti gli elementi (per l'esportazione).
    var contentBounds: NSRect {
        var r: NSRect?
        for it in visible {
            let b = it.kind == "arrow" || it.kind == "quota" ? NSRect(x: min(it.x, it.x2), y: min(it.y, it.y2), width: abs(it.x2 - it.x) + 1, height: abs(it.y2 - it.y) + 1) : it.rect
            r = r.map { $0.union(b) } ?? b
        }
        return (r ?? NSRect(x: 0, y: 0, width: 400, height: 300)).insetBy(dx: -40, dy: -40)
    }
}

/// Azione di una voce di menu costruita al volo (il menu tiene vivo l'oggetto tramite representedObject).
final class BoardMenuAction: NSObject {
    private let f: () -> Void
    init(_ f: @escaping () -> Void) { self.f = f }
    @objc func run(_ sender: Any?) { f() }
}

/// Barra degli strumenti comune.
func boardToolbar(for v: BoardView, in c: NSView, frame: NSRect, importImage: @escaping () -> Void) -> NSView {
    let bar = NSView(frame: frame)
    var x: CGFloat = 0
    func b(_ t: String, _ f: @escaping () -> Void) {
        let btn = TextButton(t, size: 11.5, frame: NSRect(x: x, y: 2, width: CGFloat(t.count) * 7 + 16, height: 18))
        btn.onClick = f
        bar.addSubview(btn)
        x += btn.frame.width + 8
    }
    b("+ Immagine") { importImage() }
    b("+ Post-it") { v.tool = "select"; v.add(BoardItem(id: UUID().uuidString, kind: "postit", x: Double(v.visibleCenter.x - 90), y: Double(v.visibleCenter.y - 60), w: 180, h: 130, text: "Nota")); if let it = v.items.last { v.edit(it) } }
    b("+ Testo") { v.tool = "select"; v.add(BoardItem(id: UUID().uuidString, kind: "text", x: Double(v.visibleCenter.x - 100), y: Double(v.visibleCenter.y), w: 260, h: 60, text: "Testo", rgba: BoardItem.rgba(.black))); if let it = v.items.last { v.edit(it) } }
    b("↗ Freccia") { v.tool = "arrow" }
    b("↔ Quota") { v.tool = "quota" }
    b("■ Campione") {
        let a = NSAlert(); a.messageText = "Campione colore"
        let w = NSColorWell(frame: NSRect(x: 0, y: 0, width: 60, height: 30)); w.color = v.color
        a.accessoryView = w; a.addButton(withTitle: "Aggiungi"); a.addButton(withTitle: "Annulla")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let s = w.color.usingColorSpace(.sRGB) ?? w.color
        let hex = String(format: "#%02X%02X%02X", Int(s.redComponent * 255), Int(s.greenComponent * 255), Int(s.blueComponent * 255))
        v.add(BoardItem(id: UUID().uuidString, kind: "swatch", x: Double(v.visibleCenter.x), y: Double(v.visibleCenter.y), w: 70, h: 70, text: hex, rgba: BoardItem.rgba(s)))
    }
    b("↖ Seleziona") { v.tool = "select" }
    c.addSubview(bar)
    return bar
}
