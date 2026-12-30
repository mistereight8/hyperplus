import Cocoa

// Lavagna: si disegna sopra un'immagine o una pagina PDF ricevuta in chat (penna, evidenziatore,
// frecce, rettangoli, cerchi, testi, campioni colore) e la si rimanda nella stessa conversazione,
// collegata al messaggio originale. Il contagocce legge il colore e lo dà in HEX, RGB, HSL e CMYK
// con il profilo scelto. I PDF restano vettoriali: le note si disegnano sopra la pagina originale.

struct Segno {
    enum Kind: String { case penna, evidenziatore, freccia, rettangolo, cerchio, testo, campione }
    var kind: Kind
    var color: NSColor
    var width: CGFloat          // in unità della pagina/immagine
    var points: [CGPoint]       // coordinate della pagina/immagine (origine in basso a sinistra)
    var text: String = ""
}

/// Disegno di un segno nel contesto grafico corrente (vista, PNG o PDF: stesse coordinate della pagina).
func disegna(_ s: Segno, pageSize: NSSize) {
    let base = max(pageSize.width, pageSize.height)
    switch s.kind {
    case .penna, .evidenziatore:
        guard s.points.count > 1 else { return }
        let p = NSBezierPath()
        p.lineCapStyle = .round
        p.lineJoinStyle = .round
        p.lineWidth = s.kind == .evidenziatore ? s.width * 4 : s.width
        p.move(to: s.points[0])
        for q in s.points.dropFirst() { p.line(to: q) }
        (s.kind == .evidenziatore ? s.color.withAlphaComponent(0.35) : s.color).setStroke()
        p.stroke()
    case .freccia:
        guard s.points.count == 2 else { return }
        let a = s.points[0], b = s.points[1]
        let p = NSBezierPath()
        p.lineWidth = s.width
        p.lineCapStyle = .round
        p.move(to: a); p.line(to: b)
        let ang = atan2(b.y - a.y, b.x - a.x), l = s.width * 5
        let h = NSBezierPath()
        h.move(to: b)
        h.line(to: CGPoint(x: b.x - l * cos(ang - .pi / 7), y: b.y - l * sin(ang - .pi / 7)))
        h.line(to: CGPoint(x: b.x - l * cos(ang + .pi / 7), y: b.y - l * sin(ang + .pi / 7)))
        h.close()
        s.color.setStroke(); s.color.setFill()
        p.stroke(); h.fill()
    case .rettangolo, .cerchio:
        guard s.points.count == 2 else { return }
        let r = NSRect(x: min(s.points[0].x, s.points[1].x), y: min(s.points[0].y, s.points[1].y),
                       width: abs(s.points[1].x - s.points[0].x), height: abs(s.points[1].y - s.points[0].y))
        let p = s.kind == .rettangolo ? NSBezierPath(rect: r) : NSBezierPath(ovalIn: r)
        p.lineWidth = s.width
        s.color.setStroke()
        p.stroke()
    case .testo:
        guard let pt = s.points.first else { return }
        let size = max(10, base * 0.018) * (s.width / max(base * 0.003, 0.5))
        let attrs: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: size, weight: .semibold), .foregroundColor: s.color]
        let t = NSAttributedString(string: s.text, attributes: attrs)
        let sz = t.size()
        NSColor.white.withAlphaComponent(0.75).setFill()
        NSBezierPath.fill(NSRect(x: pt.x - 3, y: pt.y - 2, width: sz.width + 6, height: sz.height + 4))
        t.draw(at: pt)
    case .campione:
        guard let pt = s.points.first else { return }
        let side = base * 0.06
        let r = NSRect(x: pt.x, y: pt.y, width: side, height: side)
        s.color.setFill()
        NSBezierPath.fill(r)
        NSColor.black.setStroke()
        let b = NSBezierPath(rect: r); b.lineWidth = max(1, base * 0.001); b.stroke()
        let t = NSAttributedString(string: s.text, attributes: [.font: NSFont.systemFont(ofSize: side * 0.22, weight: .medium),
                                                                .foregroundColor: NSColor.black, .backgroundColor: NSColor.white])
        t.draw(at: NSPoint(x: r.minX, y: r.minY - t.size().height - 2))
    }
}

final class LavagnaView: NSView {
    var image: NSImage?                 // immagine (dimensione in pixel)
    var pdfRep: NSPDFImageRep?          // oppure pagina PDF
    var pageSize = NSSize(width: 1000, height: 1000)
    var segni: [Segno] = []
    var tool: Segno.Kind = .penna
    var picking = false                 // contagocce attivo
    var color = NSColor(calibratedRed: 0.86, green: 0.12, blue: 0.1, alpha: 1)
    var widthFactor: CGFloat = 1
    var onPick: ((NSColor, CGPoint) -> Void)?
    var onText: ((CGPoint) -> Void)?
    var background: [Segno] = []                 // Review: segni dei livelli accesi
    var numbers: [(CGPoint, String, Bool)] = []  // Review: numero dell'osservazione (punto, numero, risolta)
    var onNewSegno: ((Segno) -> Void)?
    private var current: Segno?

    var lineWidth: CGFloat { return max(pageSize.width, pageSize.height) * 0.003 * widthFactor }

    /// Dove sta la pagina nella vista.
    var pageRect: NSRect {
        let b = bounds.insetBy(dx: 10, dy: 10)
        guard pageSize.width > 0, pageSize.height > 0 else { return b }
        let k = min(b.width / pageSize.width, b.height / pageSize.height)
        return NSRect(x: b.midX - pageSize.width * k / 2, y: b.midY - pageSize.height * k / 2, width: pageSize.width * k, height: pageSize.height * k)
    }

    private func toPage(_ p: NSPoint) -> CGPoint {
        let r = pageRect
        return CGPoint(x: (p.x - r.minX) / r.width * pageSize.width, y: (p.y - r.minY) / r.height * pageSize.height)
    }

    override func draw(_ dirtyRect: NSRect) {
        Style.ink.withAlphaComponent(0.06).setFill()
        NSBezierPath.fill(bounds)
        let r = pageRect
        NSColor.white.setFill()
        NSBezierPath.fill(r)
        if let rep = pdfRep { rep.draw(in: r) } else { image?.draw(in: r, from: .zero, operation: .sourceOver, fraction: 1) }
        // i segni in coordinate della pagina
        NSGraphicsContext.saveGraphicsState()
        NSBezierPath(rect: r).addClip()
        let t = NSAffineTransform()
        t.translateX(by: r.minX, yBy: r.minY)
        t.scale(by: r.width / pageSize.width)
        t.concat()
        for s in background { disegna(s, pageSize: pageSize) }
        for s in segni { disegna(s, pageSize: pageSize) }
        let nr = max(pageSize.width, pageSize.height) * 0.012
        for (pt, n, done) in numbers {
            let r = NSRect(x: pt.x - nr, y: pt.y - nr, width: nr * 2, height: nr * 2)
            (done ? NSColor(white: 0.5, alpha: 0.8) : NSColor.black).setFill()
            NSBezierPath(ovalIn: r).fill()
            let t = NSAttributedString(string: n, attributes: [.font: NSFont.systemFont(ofSize: nr * 1.1, weight: .semibold), .foregroundColor: NSColor.white])
            t.draw(at: NSPoint(x: pt.x - t.size().width / 2, y: pt.y - t.size().height / 2))
        }
        if let c = current { disegna(c, pageSize: pageSize) }
        NSGraphicsContext.restoreGraphicsState()
    }

    override func resetCursorRects() {
        addCursorRect(pageRect, cursor: picking ? .crosshair : (tool == .testo ? .iBeam : .crosshair))
    }

    override func mouseDown(with e: NSEvent) {
        let v = convert(e.locationInWindow, from: nil)
        guard pageRect.contains(v) else { return }
        let p = toPage(v)
        if picking {
            // colore di quello che si vede (immagine e segni)
            if let rep = bitmapImageRepForCachingDisplay(in: bounds) {
                cacheDisplay(in: bounds, to: rep)
                let sx = rep.size.width > 0 ? CGFloat(rep.pixelsWide) / rep.size.width : 1
                let x = Int(v.x * sx), y = Int((bounds.height - v.y) * sx)
                if let c = rep.colorAt(x: min(max(x, 0), rep.pixelsWide - 1), y: min(max(y, 0), rep.pixelsHigh - 1)) {
                    onPick?(c, p)
                }
            }
            return
        }
        if tool == .testo { onText?(p); return }
        current = Segno(kind: tool, color: color, width: lineWidth, points: [p, p])
        if tool == .penna || tool == .evidenziatore { current?.points = [p] }
    }

    override func mouseDragged(with e: NSEvent) {
        guard current != nil else { return }
        let p = toPage(convert(e.locationInWindow, from: nil))
        if tool == .penna || tool == .evidenziatore { current?.points.append(p) } else { current?.points[1] = p }
        needsDisplay = true
    }

    override func mouseUp(with e: NSEvent) {
        guard let c = current else { return }
        current = nil
        let tiny = c.points.count == 2 && hypot(c.points[0].x - c.points[1].x, c.points[0].y - c.points[1].y) < lineWidth
        if !tiny && c.points.count > 1 {
            if let f = onNewSegno { f(c) } else { segni.append(c) }
        }
        needsDisplay = true
    }
}

// MARK: - Finestra

final class LavagnaWindowController: NSObject, NSWindowDelegate {
    private static var windows: [LavagnaWindowController] = []

    /// path: immagine o PDF; quote: messaggio a cui la versione annotata risponde.
    static func open(path: String, convKey: String, msgId: String?, author: String, picker: Bool = false, review: Bool = false) {
        if review, let m = msgId, let w = windows.first(where: { $0.reviewOf == m }) { w.window.makeKeyAndOrderFront(nil); return }
        let w = LavagnaWindowController(path: path, convKey: convKey, msgId: msgId, author: author, review: review)
        guard w.loaded else { AppCore.shared.alert("Non riesco ad aprire questo file sulla lavagna (servono un'immagine o un PDF)."); return }
        windows.append(w)
        if picker { w.selectTool(-1) }
        w.window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    static let palette: [(String, NSColor)] = [
        ("Rosso", NSColor(calibratedRed: 0.86, green: 0.12, blue: 0.1, alpha: 1)),
        ("Blu", NSColor(calibratedRed: 0.1, green: 0.35, blue: 0.85, alpha: 1)),
        ("Verde", NSColor(calibratedRed: 0.1, green: 0.6, blue: 0.25, alpha: 1)),
        ("Giallo", NSColor(calibratedRed: 0.98, green: 0.78, blue: 0.1, alpha: 1)),
        ("Nero", NSColor.black)]

    private let window: NSWindow
    private let view = LavagnaView(frame: .zero)
    private let source: URL
    private let convKey: String
    private let msgId: String?
    private let author: String
    private var page = 1
    private var pageCount = 1
    private(set) var loaded = false
    private let toolSeg = NSSegmentedControl()
    private let info = NSTextField(labelWithString: "")
    private var profiles: [(String, NSColorSpace)] = []
    private var lastPick: (NSColor, CGPoint)?

    private(set) var reviewOf: String?
    private var hiddenAuthors = Set<String>()
    private var showResolved = true
    private let panelDoc = FlippedView(frame: .zero)
    private let panelScroll = NSScrollView(frame: .zero)

    private init(path: String, convKey: String, msgId: String?, author: String, review: Bool) {
        reviewOf = review ? msgId : nil
        source = URL(fileURLWithPath: path)
        self.convKey = convKey
        self.msgId = msgId
        self.author = author
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1100, height: 760), styleMask: [.titled, .closable, .resizable, .miniaturizable],
                          backing: .buffered, defer: false)
        super.init()
        Style.dress(window, ownTitle: false)
        window.title = "Lavagna · " + source.lastPathComponent
        window.minSize = NSSize(width: 860, height: 520)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        loaded = load()
        guard loaded else { return }
        build()
    }

    private func load() -> Bool {
        if source.pathExtension.lowercased() == "pdf" {
            guard let d = try? Data(contentsOf: source), let rep = NSPDFImageRep(data: d) else { return false }
            pageCount = rep.pageCount
            rep.currentPage = page - 1
            view.pdfRep = rep
            view.pageSize = rep.bounds.size
            return true
        }
        guard let img = NSImage(contentsOf: source) else { return false }
        // dimensione in pixel (non in punti): l'esportazione esce alla risoluzione originale
        if let r = img.representations.first, r.pixelsWide > 0, r.pixelsHigh > 0 {
            view.pageSize = NSSize(width: r.pixelsWide, height: r.pixelsHigh)
        } else {
            view.pageSize = img.size
        }
        view.image = img
        return true
    }

    private func build() {
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: 1100, height: 760))
        c.autoresizingMask = [.width, .height]
        window.contentView = c
        let W: CGFloat = 1100, H: CGFloat = 760

        // strumenti
        let tools = ["Penna", "Evidenziatore", "Freccia", "Rettangolo", "Cerchio", "Testo", "Contagocce"]
        toolSeg.segmentCount = tools.count
        for (i, t) in tools.enumerated() { toolSeg.setLabel(t, forSegment: i); toolSeg.setWidth(0, forSegment: i) }
        toolSeg.trackingMode = .selectOne
        toolSeg.selectedSegment = 0
        toolSeg.target = self
        toolSeg.action = #selector(toolChanged)
        toolSeg.frame = NSRect(x: 16, y: H - 40, width: 600, height: 26)
        toolSeg.autoresizingMask = [.minYMargin]
        c.addSubview(toolSeg)

        let colors = NSPopUpButton(frame: NSRect(x: 630, y: H - 41, width: 110, height: 26), pullsDown: false)
        for (n, col) in LavagnaWindowController.palette {
            colors.addItem(withTitle: n)
            colors.lastItem?.image = LavagnaWindowController.swatch(col)
        }
        Style.flat(colors)
        colors.target = self
        colors.action = #selector(colorChanged(_:))
        colors.autoresizingMask = [.minYMargin]
        c.addSubview(colors)

        let widths = NSPopUpButton(frame: NSRect(x: 750, y: H - 41, width: 100, height: 26), pullsDown: false)
        widths.addItems(withTitles: ["Sottile", "Medio", "Spesso"])
        widths.selectItem(at: 1)
        Style.flat(widths)
        widths.target = self
        widths.action = #selector(widthChanged(_:))
        widths.autoresizingMask = [.minYMargin]
        c.addSubview(widths)

        if pageCount > 1 {
            let pg = NSPopUpButton(frame: NSRect(x: 860, y: H - 41, width: 110, height: 26), pullsDown: false)
            pg.addItems(withTitles: (1...pageCount).map { "Pagina \($0)" })
            Style.flat(pg)
            pg.target = self
            pg.action = #selector(pageChanged(_:))
            pg.autoresizingMask = [.minYMargin]
            c.addSubview(pg)
        }

        let panelW: CGFloat = reviewOf != nil ? 270 : 0
        view.frame = NSRect(x: 16, y: 56, width: W - 32 - panelW, height: H - 108)
        view.autoresizingMask = [.width, .height]
        if reviewOf != nil {
            window.title = "Revisione · " + source.lastPathComponent
            panelScroll.frame = NSRect(x: W - panelW, y: 56, width: panelW - 12, height: H - 108)
            panelScroll.autoresizingMask = [.minXMargin, .height]
            panelScroll.hasVerticalScroller = true
            panelScroll.autohidesScrollers = true
            panelScroll.drawsBackground = false
            panelScroll.documentView = panelDoc
            c.addSubview(panelScroll)
            view.onNewSegno = { [weak self] s in self?.publish(s) }
            NotificationCenter.default.addObserver(self, selector: #selector(reviewChanged), name: .reviewChanged, object: nil)
            reviewChanged()
        }
        view.onPick = { [weak self] col, p in self?.picked(col, at: p) }
        view.onText = { [weak self] p in self?.addText(at: p) }
        c.addSubview(view)

        info.frame = NSRect(x: 16, y: 20, width: W - 560, height: 18)
        info.font = Style.font(11.5)
        info.textColor = Style.muted
        info.lineBreakMode = .byTruncatingTail
        info.autoresizingMask = [.width, .maxYMargin]
        info.stringValue = "Disegna sopra; ⌘Z annulla l'ultimo segno. Il contagocce dà HEX, RGB, HSL e CMYK."
        c.addSubview(info)

        var x = W - 530
        func button(_ t: String, _ wd: CGFloat, _ sel: Selector, key: String = "") {
            let b = PaperButton(t, target: self, action: sel)
            b.frame = NSRect(x: x, y: 15, width: wd, height: 28)
            b.autoresizingMask = [.minXMargin, .maxYMargin]
            if !key.isEmpty { b.keyEquivalent = key; b.keyEquivalentModifierMask = [.command] }
            c.addSubview(b)
            x += wd + 6
        }
        button("Annulla", 80, #selector(undo), key: "z")
        button("Cancella tutto", 110, #selector(clearAll))
        button("Salva come…", 100, #selector(saveAs))
        let send = PaperButton("Rimanda in chat", target: self, action: #selector(sendBack), primary: true)
        send.keyEquivalent = "\r"
        send.frame = NSRect(x: x, y: 15, width: 204, height: 28)
        send.autoresizingMask = [.minXMargin, .maxYMargin]
        c.addSubview(send)
        window.restoreFrame("HyperplusLavagna")
    }

    static func swatch(_ c: NSColor) -> NSImage {
        let i = NSImage(size: NSSize(width: 12, height: 12))
        i.lockFocus()
        c.setFill(); NSBezierPath(ovalIn: NSRect(x: 0, y: 0, width: 12, height: 12)).fill()
        i.unlockFocus()
        return i
    }

    func windowWillClose(_ notification: Notification) {
        LavagnaWindowController.windows.removeAll { $0 === self }
    }

    // MARK: Comandi

    func selectTool(_ i: Int) {
        toolSeg.selectedSegment = i < 0 ? toolSeg.segmentCount - 1 : i
        toolChanged()
    }

    @objc private func toolChanged() {
        let kinds: [Segno.Kind] = [.penna, .evidenziatore, .freccia, .rettangolo, .cerchio, .testo]
        let i = toolSeg.selectedSegment
        view.picking = i == 6
        if i >= 0 && i < kinds.count { view.tool = kinds[i] }
        view.window?.invalidateCursorRects(for: view)
        info.stringValue = view.picking ? "Clic su un punto dell'immagine per leggerne il colore." : "Disegna sopra; ⌘Z annulla l'ultimo segno."
    }

    @objc private func colorChanged(_ p: NSPopUpButton) { view.color = LavagnaWindowController.palette[p.indexOfSelectedItem].1 }
    @objc private func widthChanged(_ p: NSPopUpButton) { view.widthFactor = [0.5, 1, 2][p.indexOfSelectedItem] }

    @objc private func pageChanged(_ p: NSPopUpButton) {
        if !view.segni.isEmpty {
            let a = NSAlert()
            a.messageText = "Cambiare pagina?"
            a.informativeText = "I segni di questa pagina vanno persi (si annota una pagina alla volta)."
            a.addButton(withTitle: "Cambia pagina"); a.addButton(withTitle: "Resta qui")
            guard a.runModal() == .alertFirstButtonReturn else { p.selectItem(at: page - 1); return }
        }
        page = p.indexOfSelectedItem + 1
        view.segni = []
        view.pdfRep?.currentPage = page - 1
        if reviewOf != nil { reviewChanged() }
        if let r = view.pdfRep { view.pageSize = r.bounds.size }
        view.needsDisplay = true
    }

    @objc private func undo() {
        if let m = reviewOf { Reviews.shared.deleteLastMine(msgId: m, page: page); return }
        guard !view.segni.isEmpty else { NSSound.beep(); return }
        view.segni.removeLast()
        view.needsDisplay = true
    }

    @objc private func clearAll() {
        if let m = reviewOf {
            for mk in Reviews.shared.marks(m, page: page) where mk.author == AppCore.shared.myId { Reviews.shared.delete(mk.id, msgId: m) }
            return
        }
        view.segni = []
        view.needsDisplay = true
    }

    private func addText(at p: CGPoint) {
        let a = NSAlert()
        a.messageText = "Testo sulla lavagna"
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 300, height: 22))
        f.placeholderString = "es. spostare il giunto di 5 cm"
        a.accessoryView = f
        a.addButton(withTitle: "Aggiungi"); a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = f
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let t = f.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        let seg = Segno(kind: .testo, color: view.color, width: view.lineWidth, points: [p], text: t)
        if reviewOf != nil { publish(seg) } else { view.segni.append(seg) }
        view.needsDisplay = true
    }

    // MARK: Review

    private func publish(_ s: Segno) {
        guard let m = reviewOf else { return }
        Reviews.shared.add(s, msgId: m, page: page, convKey: convKey)
    }

    @objc private func reviewChanged() {
        guard let m = reviewOf else { return }
        let all = Reviews.shared.marks(m, page: page)
        let visible = all.filter { !hiddenAuthors.contains($0.author) && (showResolved || $0.resolved != true) }
        view.background = visible.map { mk in
            var s = mk.segno
            if mk.resolved == true { s.color = s.color.withAlphaComponent(0.3) }
            return s
        }
        let numbered = Reviews.shared.marks(m)
        view.numbers = visible.compactMap { mk in
            guard let i = numbered.firstIndex(where: { $0.id == mk.id }), let p = mk.points.first, p.count == 2 else { return nil }
            return (CGPoint(x: p[0], y: p[1]), "\(i + 1)", mk.resolved == true)
        }
        view.needsDisplay = true
        buildPanel(numbered)
    }

    private func buildPanel(_ marks: [ReviewMark]) {
        panelDoc.subviews.forEach { $0.removeFromSuperview() }
        let w = panelScroll.frame.width - 16
        var y: CGFloat = 4
        func head(_ t: String) {
            let l = NSTextField(labelWithString: t)
            l.font = Style.font(10.5, medium: true); l.textColor = Style.muted
            l.frame = NSRect(x: 0, y: y, width: w, height: 16)
            panelDoc.addSubview(l)
            y += 22
        }
        head("LIVELLI")
        var authors: [(String, String, Int)] = []
        for mk in marks where !authors.contains(where: { $0.0 == mk.author }) {
            authors.append((mk.author, mk.author == AppCore.shared.myId ? "Tu" : mk.authorName, marks.filter { $0.author == mk.author }.count))
        }
        if authors.isEmpty {
            let l = NSTextField(wrappingLabelWithString: "Nessuna osservazione: disegna o scrivi sull'immagine. I tuoi segni arrivano a tutti i membri della conversazione.")
            l.font = Style.font(11); l.textColor = Style.faint
            l.frame = NSRect(x: 0, y: y, width: w, height: 48)
            panelDoc.addSubview(l)
            y += 54
        }
        for (id, name, n) in authors {
            let b = NSButton(checkboxWithTitle: name + "  (\(n))", target: self, action: #selector(toggleAuthor(_:)))
            b.state = hiddenAuthors.contains(id) ? .off : .on
            b.identifier = NSUserInterfaceItemIdentifier(id)
            b.frame = NSRect(x: 0, y: y, width: w, height: 20)
            panelDoc.addSubview(b)
            y += 24
        }
        let r = NSButton(checkboxWithTitle: "Mostra le risolte", target: self, action: #selector(toggleResolved(_:)))
        r.state = showResolved ? .on : .off
        r.frame = NSRect(x: 0, y: y + 4, width: w, height: 20)
        panelDoc.addSubview(r)
        y += 36
        head("OSSERVAZIONI  ·  spunta = risolta")
        let names: [String: String] = ["penna": "segno a mano", "evidenziatore": "evidenziato", "freccia": "freccia", "rettangolo": "riquadro",
                                       "cerchio": "cerchio", "testo": "nota", "campione": "campione colore"]
        for (i, mk) in marks.enumerated() {
            let who = mk.author == AppCore.shared.myId ? "tu" : AppCore.shared.firstName(mk.authorName)
            let what = mk.text.isEmpty ? (names[mk.kind] ?? mk.kind) : "\u{201C}" + mk.text.trimmingCharacters(in: .whitespaces) + "\u{201D}"
            let b = NSButton(checkboxWithTitle: "\(i + 1)  " + who + " · " + what + (mk.page != page ? "  (p. \(mk.page))" : ""),
                             target: self, action: #selector(toggleMark(_:)))
            b.state = mk.resolved == true ? .on : .off
            b.identifier = NSUserInterfaceItemIdentifier(mk.id)
            b.toolTip = mk.resolvedBy.map { "Risolta da " + $0 }
            b.frame = NSRect(x: 0, y: y, width: w, height: 20)
            (b.cell as? NSButtonCell)?.lineBreakMode = .byTruncatingTail
            panelDoc.addSubview(b)
            y += 24
        }
        panelDoc.frame = NSRect(x: 0, y: 0, width: w, height: max(y + 10, panelScroll.contentSize.height))
    }

    @objc private func toggleAuthor(_ b: NSButton) {
        guard let id = b.identifier?.rawValue else { return }
        if b.state == .on { hiddenAuthors.remove(id) } else { hiddenAuthors.insert(id) }
        reviewChanged()
    }

    @objc private func toggleResolved(_ b: NSButton) { showResolved = b.state == .on; reviewChanged() }

    @objc private func toggleMark(_ b: NSButton) {
        guard let m = reviewOf, let id = b.identifier?.rawValue else { return }
        Reviews.shared.setResolved(id, msgId: m, b.state == .on)
    }

    // MARK: Contagocce

    /// Profili CMYK installati sul Mac (oltre al CMYK generico).
    private func cmykProfiles() -> [(String, NSColorSpace)] {
        if !profiles.isEmpty { return profiles }
        var out: [(String, NSColorSpace)] = [("CMYK generico", NSColorSpace.genericCMYK)]
        let fm = FileManager.default
        let dirs = ["/Library/ColorSync/Profiles", "/System/Library/ColorSync/Profiles",
                    fm.homeDirectoryForCurrentUser.appendingPathComponent("Library/ColorSync/Profiles").path]
        for d in dirs {
            guard let en = fm.enumerator(atPath: d) else { continue }
            for case let f as String in en where f.lowercased().hasSuffix(".icc") || f.lowercased().hasSuffix(".icm") {
                guard let data = fm.contents(atPath: d + "/" + f), let cs = NSColorSpace(iccProfileData: data),
                      cs.colorSpaceModel == .cmyk else { continue }
                let name = cs.localizedName ?? (f as NSString).deletingPathExtension
                if !out.contains(where: { $0.0 == name }) { out.append((name, cs)) }
                if out.count > 40 { break }
            }
        }
        profiles = out
        return out
    }

    private func picked(_ c0: NSColor, at p: CGPoint) {
        guard let c = c0.usingColorSpace(.sRGB) else { return }
        lastPick = (c, p)
        let r = Int((c.redComponent * 255).rounded()), g = Int((c.greenComponent * 255).rounded()), b = Int((c.blueComponent * 255).rounded())
        let hex = String(format: "#%02X%02X%02X", r, g, b)
        // HSL
        let rf = c.redComponent, gf = c.greenComponent, bf = c.blueComponent
        let mx = max(rf, gf, bf), mn = min(rf, gf, bf), l = (mx + mn) / 2
        var h: CGFloat = 0, s: CGFloat = 0
        if mx != mn {
            let d = mx - mn
            s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
            if mx == rf { h = (gf - bf) / d + (gf < bf ? 6 : 0) } else if mx == gf { h = (bf - rf) / d + 2 } else { h = (rf - gf) / d + 4 }
            h *= 60
        }
        let hsl = String(format: "hsl(%d, %d%%, %d%%)", Int(h.rounded()), Int((s * 100).rounded()), Int((l * 100).rounded()))
        let rgb = "rgb(\(r), \(g), \(b))"

        let profs = cmykProfiles()
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 330, height: 150))
        let sw = NSImageView(frame: NSRect(x: 0, y: 96, width: 54, height: 54))
        let si = NSImage(size: NSSize(width: 54, height: 54)); si.lockFocus(); c.setFill(); NSBezierPath.fill(NSRect(x: 0, y: 0, width: 54, height: 54)); si.unlockFocus()
        sw.image = si
        v.addSubview(sw)
        let pop = NSPopUpButton(frame: NSRect(x: 0, y: 60, width: 330, height: 26), pullsDown: false)
        pop.addItems(withTitles: profs.map { $0.0 })
        let lastProfile = UserDefaults.standard.string(forKey: "hp.contagocce.profilo") ?? ""
        if let i = profs.firstIndex(where: { $0.0 == lastProfile }) { pop.selectItem(at: i) }
        v.addSubview(pop)
        let cmykField = NSTextField(labelWithString: "")
        cmykField.frame = NSRect(x: 0, y: 34, width: 330, height: 20)
        cmykField.font = NSFont.userFixedPitchFont(ofSize: 12)
        cmykField.isSelectable = true
        v.addSubview(cmykField)
        func cmyk() -> String {
            let cs = profs[max(0, pop.indexOfSelectedItem)].1
            guard let k = c.usingColorSpace(cs), k.numberOfComponents >= 4 else { return "CMYK non disponibile con questo profilo" }
            var comps = [CGFloat](repeating: 0, count: k.numberOfComponents)
            k.getComponents(&comps)
            return String(format: "C %d  M %d  Y %d  K %d", Int((comps[0] * 100).rounded()), Int((comps[1] * 100).rounded()),
                          Int((comps[2] * 100).rounded()), Int((comps[3] * 100).rounded()))
        }
        cmykField.stringValue = cmyk()
        let helper = PopupHelper { cmykField.stringValue = cmyk() }
        pop.target = helper
        pop.action = #selector(PopupHelper.changed)
        let lines = NSTextField(wrappingLabelWithString: hex + "     " + rgb + "\n" + hsl)
        lines.frame = NSRect(x: 64, y: 100, width: 266, height: 44)
        lines.font = NSFont.userFixedPitchFont(ofSize: 12)
        lines.isSelectable = true
        lines.maximumNumberOfLines = 2
        v.addSubview(lines)
        let note = NSTextField(wrappingLabelWithString: "Valore letto dallo schermo in sRGB; il CMYK è una conversione col profilo scelto.")
        note.frame = NSRect(x: 0, y: 0, width: 330, height: 28)
        note.font = Style.font(10.5)
        note.textColor = Style.muted
        note.maximumNumberOfLines = 2
        note.lineBreakMode = .byWordWrapping
        v.addSubview(note)

        let a = NSAlert()
        a.messageText = "Contagocce · " + hex
        a.accessoryView = v
        a.addButton(withTitle: "Copia HEX")
        a.addButton(withTitle: "Copia tutto")
        a.addButton(withTitle: "Metti un campione sulla lavagna")
        a.addButton(withTitle: "Chiudi")
        let resp = a.runModal()
        _ = helper
        UserDefaults.standard.set(profs[max(0, pop.indexOfSelectedItem)].0, forKey: "hp.contagocce.profilo")
        let all = hex + "\n" + rgb + "\n" + hsl + "\n" + cmykField.stringValue + " (" + (pop.titleOfSelectedItem ?? "") + ")"
        switch resp {
        case .alertFirstButtonReturn: copy(hex)
        case .alertSecondButtonReturn: copy(all)
        case .alertThirdButtonReturn:
            // in Review il campione è un segno del mio livello e va pubblicato come gli altri (punto 34)
            let seg = Segno(kind: .campione, color: c, width: view.lineWidth, points: [p], text: " " + hex + " ")
            if let f = view.onNewSegno { f(seg) } else { view.segni.append(seg) }
            view.needsDisplay = true
        default: break
        }
    }

    private func copy(_ s: String) {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(s, forType: .string)
    }

    // MARK: Esportazione

    private func render(to url: URL) -> Bool {
        let size = view.pageSize
        if let rep = view.pdfRep {
            // pagina PDF vettoriale + segni
            guard let doc = CGPDFDocument(source as CFURL), let pg = doc.page(at: page) else { return false }
            var box = pg.getBoxRect(.cropBox)
            guard let ctx = CGContext(url as CFURL, mediaBox: &box, nil) else { return false }
            ctx.beginPDFPage(nil)
            ctx.drawPDFPage(pg)
            ctx.translateBy(x: box.minX, y: box.minY)
            ctx.scaleBy(x: box.width / rep.bounds.width, y: box.height / rep.bounds.height)
            NSGraphicsContext.saveGraphicsState()
            NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
            for s in view.background + view.segni { disegna(s, pageSize: size) }
            NSGraphicsContext.restoreGraphicsState()
            ctx.endPDFPage()
            ctx.closePDF()
            return true
        }
        guard let img = view.image,
              let bmp = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width), pixelsHigh: Int(size.height), bitsPerSample: 8,
                                         samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .calibratedRGB,
                                         bytesPerRow: 0, bitsPerPixel: 0) else { return false }
        bmp.size = size
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bmp)
        img.draw(in: NSRect(origin: .zero, size: size), from: .zero, operation: .copy, fraction: 1)
        for s in view.background + view.segni { disegna(s, pageSize: size) }   // anche i livelli Review accesi (punto 33)
        NSGraphicsContext.restoreGraphicsState()
        let jpeg = url.pathExtension.lowercased() == "jpg"
        guard let d = jpeg ? bmp.representation(using: .jpeg, properties: [.compressionFactor: 0.9])
                           : bmp.representation(using: .png, properties: [:]) else { return false }
        return (try? d.write(to: url, options: .atomic)) != nil
    }

    private var outName: String {
        let base = source.deletingPathExtension().lastPathComponent + " - note"
        if view.pdfRep != nil { return base + (pageCount > 1 ? " p\(page)" : "") + ".pdf" }
        let big = view.pageSize.width * view.pageSize.height > 12_000_000
        return base + (big ? ".jpg" : ".png")
    }

    @objc private func saveAs() {
        let p = NSSavePanel()
        p.nameFieldStringValue = outName
        p.beginSheetModal(for: window) { [weak self] r in
            guard let self = self, r == .OK, let u = p.url else { return }
            if !self.render(to: u) { AppCore.shared.alert("Non riesco a salvare il file.") }
        }
    }

    @objc private func sendBack() {
        guard !(view.segni.isEmpty && view.background.isEmpty) else { AppCore.shared.alert("Non c'è ancora niente di disegnato."); return }
        let dir = Store.shared.outbox.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let u = dir.appendingPathComponent(outName)
        guard render(to: u), let c = ConvRef(key: convKey) else { AppCore.shared.alert("Non riesco a preparare il file annotato."); return }
        AppCore.shared.sendFiles([u], to: c, quote: "📎 " + source.lastPathComponent, quoteOf: msgId)
        window.close()
        ChatWindowController.shared.show(convKey: convKey)
    }
}

/// Azione di un menu a comparsa dentro un NSAlert (il target deve restare vivo finché l'avviso è aperto).
final class PopupHelper: NSObject {
    private let f: () -> Void
    init(_ f: @escaping () -> Void) { self.f = f }
    @objc func changed() { f() }
}
