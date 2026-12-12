import Cocoa

/// Contenuto della finestra: accetta file trascinati e segue il tema chiaro/scuro.
final class DropView: NSView {
    var onDrop: (([URL]) -> Void)?
    var onAppearanceChange: (() -> Void)?
    var sidebarWidth: CGFloat = 0

    override init(frame: NSRect) {
        super.init(frame: frame)
        registerForDraggedTypes([.fileURL])
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) non usato")
    }

    override var isFlipped: Bool { return true }

    override func draw(_ dirtyRect: NSRect) {
        Style.paper.setFill()
        NSBezierPath.fill(bounds)
        Style.sidebar.setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 0, width: sidebarWidth, height: bounds.height))
    }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        onAppearanceChange?()
    }

    override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation {
        return .copy
    }

    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        let urls = sender.draggingPasteboard.readObjects(forClasses: [NSURL.self],
                                                         options: [.urlReadingFileURLsOnly: true]) as? [URL] ?? []
        guard !urls.isEmpty else { return false }
        onDrop?(urls)
        return true
    }
}

/// Finestra chat in stile "studio": elenco a sinistra, conversazione a destra.
final class ChatWindowController: NSObject, NSWindowDelegate, NSTextViewDelegate, NSTextFieldDelegate, NSSearchFieldDelegate {
    static let shared = ChatWindowController()

    private var window: NSWindow!
    private var content: DropView!
    private let sideW: CGFloat = 210

    private let logoView = NSImageView()
    private let wordmark = NSTextField(labelWithString: "")
    private let myMeta = NSTextField(labelWithString: "")
    private let sideDoc = FlippedView(frame: .zero)
    private var sideScroll: NSScrollView!

    private var callButton: TextButton?
    private var addButton: TextButton?
    private let search = NSSearchField()
    private var query = ""
    private let titleLabel = NSTextField(labelWithString: "")
    private let metaLabel = NSTextField(labelWithString: "")
    private let pinBar = NSTextField(labelWithString: "")      // messaggi fissati, sopra i messaggi
    private var transcriptScroll: NSScrollView?
    private var pinIndex = 0
    private let transcript = NSTextView()
    private let input = NSTextField()

    private var current = ConvRef.all
    private var core: AppCore { return AppCore.shared }

    private let timeFormatter: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "HH:mm"
        return f
    }()

    private let dayFormatter: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "d MMMM yyyy"
        return f
    }()

    override init() {
        super.init()
        build()
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: .pfChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(transfersChanged), name: .transfersChanged, object: nil)
        // ⌘F: cerca nella conversazione
        NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] e in
            guard let self = self, self.window.isKeyWindow, e.modifierFlags.contains(.command),
                  e.charactersIgnoringModifiers?.lowercased() == "f" else { return e }
            self.window.makeFirstResponder(self.search)
            return nil
        }
        reload()
    }

    // MARK: - Costruzione

    private func build() {
        let W: CGFloat = 860
        let H: CGFloat = 580
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                         backing: .buffered, defer: false)
        w.title = "Hyper+"
        w.titleVisibility = .hidden
        w.titlebarAppearsTransparent = true
        w.isMovableByWindowBackground = true
        w.isReleasedWhenClosed = false
        w.minSize = NSSize(width: 640, height: 420)
        w.delegate = self
        w.center()
        w.setFrameAutosaveName("HyperplusChat")
        window = w

        let c = DropView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.sidebarWidth = sideW
        c.autoresizingMask = [.width, .height]
        c.onDrop = { [weak self] urls in
            guard let self = self else { return }
            self.core.sendFiles(urls, to: self.current)
        }
        c.onAppearanceChange = { [weak self] in
            self?.updateLogo()
            self?.render()
        }
        w.contentView = c
        content = c

        // --- Colonna sinistra ---
        logoView.frame = NSRect(x: 16, y: 46, width: sideW - 32, height: 17)
        logoView.imageScaling = .scaleProportionallyDown
        logoView.imageAlignment = .alignLeft
        logoView.autoresizingMask = [.maxYMargin]
        c.addSubview(logoView)

        wordmark.frame = NSRect(x: 16, y: 44, width: sideW - 32, height: 22)
        wordmark.attributedStringValue = NSAttributedString(string: "Hyper+", attributes: [
            .font: Style.font(17, medium: true), .kern: -0.2, .foregroundColor: Style.ink])
        wordmark.autoresizingMask = [.maxYMargin]
        c.addSubview(wordmark)

        myMeta.frame = NSRect(x: 16, y: 80, width: sideW - 32, height: 15)
        myMeta.autoresizingMask = [.maxYMargin]
        myMeta.lineBreakMode = .byTruncatingTail
        c.addSubview(myMeta)

        let logoClick = ClickArea(frame: NSRect(x: 16, y: 38, width: sideW - 32, height: 32))
        logoClick.autoresizingMask = [.maxYMargin]
        logoClick.onClick = { [weak self] in self?.logoClicked() }
        c.addSubview(logoClick)

        let sideTop: CGFloat = 108
        let sideBottom: CGFloat = 46
        let ss = NSScrollView(frame: NSRect(x: 0, y: sideTop, width: sideW, height: H - sideTop - sideBottom))
        ss.autoresizingMask = [.height]
        ss.drawsBackground = false
        ss.hasVerticalScroller = true
        ss.autohidesScrollers = true
        ss.borderType = .noBorder
        sideDoc.frame = NSRect(x: 0, y: 0, width: sideW, height: 10)
        ss.documentView = sideDoc
        c.addSubview(ss)
        sideScroll = ss

        let footLine = RuleView(frame: NSRect(x: 0, y: H - sideBottom, width: sideW, height: 1))
        footLine.autoresizingMask = [.minYMargin]
        c.addSubview(footLine)

        let newGroup = TextButton("+  Nuovo gruppo", size: 12, frame: NSRect(x: 16, y: H - sideBottom + 10, width: sideW - 32, height: 26))
        newGroup.autoresizingMask = [.minYMargin]
        newGroup.onClick = { [weak self] in self?.newGroup() }
        c.addSubview(newGroup)

        let vLine = RuleView(frame: NSRect(x: sideW, y: 0, width: 1, height: H))
        vLine.autoresizingMask = [.height]
        c.addSubview(vLine)

        // --- Intestazione conversazione ---
        let x0 = sideW + 1
        let mainW = W - x0
        titleLabel.frame = NSRect(x: x0 + 24, y: 34, width: mainW - 48 - 210, height: 28)
        titleLabel.font = Style.font(21, medium: true)
        titleLabel.textColor = Style.ink
        titleLabel.lineBreakMode = .byTruncatingTail
        titleLabel.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(titleLabel)

        metaLabel.frame = NSRect(x: x0 + 24, y: 64, width: mainW - 200, height: 15)
        metaLabel.lineBreakMode = .byTruncatingTail
        metaLabel.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(metaLabel)

        search.frame = NSRect(x: W - 220, y: 36, width: 196, height: 22)
        search.placeholderString = "Cerca nella chat"
        search.sendsSearchStringImmediately = true
        search.delegate = self
        search.target = self
        search.action = #selector(searchChanged)
        search.autoresizingMask = [.minXMargin, .maxYMargin]
        c.addSubview(search)

        let folder = TextButton("Cartella ricevuti  ↗", size: 11, frame: NSRect(x: W - 150, y: 62, width: 130, height: 18))
        folder.autoresizingMask = [.minXMargin, .maxYMargin]
        folder.onClick = { [weak self] in self?.openReceived() }
        c.addSubview(folder)

        let call = TextButton("🔔  Chiama", size: 11, frame: NSRect(x: W - 250, y: 62, width: 80, height: 18))
        call.autoresizingMask = [.minXMargin, .maxYMargin]
        call.onClick = { [weak self] in
            guard let self = self else { return }
            self.core.ring(self.current)
        }
        c.addSubview(call)
        callButton = call

        let addP = TextButton("+  Persona", size: 11, frame: NSRect(x: W - 345, y: 62, width: 85, height: 18))
        addP.autoresizingMask = [.minXMargin, .maxYMargin]
        addP.onClick = { [weak self] in self?.addPeople() }
        c.addSubview(addP)
        addButton = addP

        let headLine = RuleView(frame: NSRect(x: x0, y: 92, width: mainW, height: 1))
        headLine.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(headLine)

        // --- Messaggi ---
        let composerH: CGFloat = 58
        let ts = NSScrollView(frame: NSRect(x: x0, y: 93, width: mainW, height: H - 93 - composerH))
        ts.autoresizingMask = [.width, .height]
        ts.drawsBackground = false
        ts.hasVerticalScroller = true
        ts.autohidesScrollers = true
        ts.borderType = .noBorder
        let cs = ts.contentSize
        transcript.frame = NSRect(x: 0, y: 0, width: cs.width, height: cs.height)
        transcript.minSize = NSSize(width: 0, height: cs.height)
        transcript.maxSize = NSSize(width: CGFloat.greatestFiniteMagnitude, height: CGFloat.greatestFiniteMagnitude)
        transcript.isVerticallyResizable = true
        transcript.isHorizontallyResizable = false
        transcript.autoresizingMask = [.width]
        transcript.textContainer?.containerSize = NSSize(width: cs.width, height: CGFloat.greatestFiniteMagnitude)
        transcript.textContainer?.widthTracksTextView = true
        transcript.textContainerInset = NSSize(width: 20, height: 18)
        transcript.drawsBackground = false
        transcript.isEditable = false
        transcript.isSelectable = true
        transcript.delegate = self
        transcript.linkTextAttributes = [.foregroundColor: Style.ink, .cursor: NSCursor.pointingHand]
        transcript.unregisterDraggedTypes()
        ts.documentView = transcript
        c.addSubview(ts)
        transcriptScroll = ts

        // barra dei messaggi fissati (compare solo se ce ne sono): clic = vai al messaggio
        pinBar.frame = NSRect(x: x0 + 24, y: 97, width: mainW - 48, height: 18)
        pinBar.lineBreakMode = .byTruncatingTail
        pinBar.autoresizingMask = [.width, .maxYMargin]
        pinBar.isHidden = true
        pinBar.addGestureRecognizer(NSClickGestureRecognizer(target: self, action: #selector(pinBarClicked)))
        c.addSubview(pinBar)

        // --- Scrittura ---
        let compLine = RuleView(frame: NSRect(x: x0, y: H - composerH, width: mainW, height: 1))
        compLine.autoresizingMask = [.width, .minYMargin]
        c.addSubview(compLine)

        let plus = TextButton("+", size: 20, frame: NSRect(x: x0 + 22, y: H - composerH + 14, width: 22, height: 30))
        plus.autoresizingMask = [.minYMargin]
        plus.onClick = { [weak self] in self?.attachFiles() }
        c.addSubview(plus)

        input.frame = NSRect(x: x0 + 54, y: H - composerH + 18, width: mainW - 54 - 70, height: 22)
        input.isBordered = false
        input.drawsBackground = false
        input.focusRingType = .none
        input.font = Style.font(13.5)
        input.textColor = Style.ink
        input.target = self
        input.action = #selector(sendText)
        input.delegate = self
        input.autoresizingMask = [.width, .minYMargin]
        c.addSubview(input)

        let send = SendButton(frame: NSRect(x: W - 54, y: H - composerH + 13, width: 32, height: 32))
        send.autoresizingMask = [.minXMargin, .minYMargin]
        send.onClick = { [weak self] in self?.sendText() }
        c.addSubview(send)

        updateLogo()
    }

    // Easter egg: 5 clic rapidi sul logo = modalità cianografia
    private var logoClicks: [Date] = []

    private func logoClicked() {
        let now = Date()
        logoClicks = logoClicks.filter { now.timeIntervalSince($0) < 2 } + [now]
        guard logoClicks.count >= 5 else { return }
        logoClicks = []
        Style.blueprint.toggle()
        NSSound(named: "Morse")?.play()
        applyTheme()
    }

    private func applyTheme() {
        titleLabel.textColor = Style.ink
        input.textColor = Style.ink
        content.needsDisplay = true
        content.subviews.forEach { $0.needsDisplay = true }
        reload()
    }

    private func updateLogo() {
        wordmark.attributedStringValue = NSAttributedString(string: "Hyper+", attributes: [
            .font: Style.font(17, medium: true), .kern: -0.2, .foregroundColor: Style.ink])
        if let img = Style.currentLogo() {
            logoView.image = img
            logoView.contentTintColor = Style.ink
            logoView.isHidden = false
            wordmark.isHidden = true
        } else {
            logoView.isHidden = true
            wordmark.isHidden = false
        }
    }

    // MARK: - Apertura

    func show(convKey: String?) {
        if let k = convKey, let c = ConvRef(key: k) { current = c }
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(input)
        core.visibleConvKey = current.key
        core.markRead(current)
    }

    @objc private func changed() {
        reload()
    }

    private func reload() {
        if !exists(current) { current = .all }
        if window.isKeyWindow {
            core.visibleConvKey = current.key
            core.store.unread.remove(current.key)
        }
        updateLogo()
        myMeta.attributedStringValue = Style.label(core.myName + "  ·  " + "\(core.net.onlineIds.count) in rete", size: 11)
        buildSidebar()
        render()
    }

    private func exists(_ c: ConvRef) -> Bool {
        switch c.kind {
        case .all: return true
        case .group: return core.store.groups[c.id] != nil
        case .direct: return core.store.peers[c.id] != nil
        }
    }

    // MARK: - Colonna sinistra

    private func buildSidebar() {
        sideDoc.subviews.forEach { $0.removeFromSuperview() }
        let width = sideScroll.contentSize.width
        var y: CGFloat = 0

        func section(_ s: String) {
            let r = SidebarRow(kind: .section(s), frame: NSRect(x: 0, y: y, width: width, height: y == 0 ? 22 : 34))
            r.autoresizingMask = [.width]
            sideDoc.addSubview(r)
            y += r.frame.height
        }

        func row(_ c: ConvRef, title: String, badge: String, online: Bool) {
            let r = SidebarRow(kind: .conv(c), frame: NSRect(x: 0, y: y, width: width, height: 32))
            r.autoresizingMask = [.width]
            r.title = title
            r.badge = badge
            if c.kind == .direct { r.avatar = core.avatar(c.id) }
            r.online = online
            r.selected = c == current
            r.unread = core.store.unread.contains(c.key)
            r.onClick = { [weak self] in self?.select(c) }
            r.menuProvider = { [weak self] in self?.contextMenu(for: c) }
            sideDoc.addSubview(r)
            y += 32
        }

        section("Canali")
        row(.all, title: "Tutti", badge: "∗", online: true)

        let groups = core.sortedGroups()
        if !groups.isEmpty {
            section("Gruppi")
            for g in groups {
                row(ConvRef(kind: .group, id: g.id), title: g.name, badge: Style.initials(g.name), online: true)
            }
        }

        let peers = core.sortedPeers()
        if !peers.isEmpty {
            section("Persone")
            for p in peers {
                row(ConvRef(kind: .direct, id: p.id), title: p.name, badge: Style.initials(p.name), online: core.net.isOnline(p.id))
            }
        }
        sideDoc.frame = NSRect(x: 0, y: 0, width: width, height: max(y + 8, sideScroll.contentSize.height))
    }

    private func select(_ c: ConvRef) {
        if c != current { query = ""; search.stringValue = "" }
        current = c
        core.visibleConvKey = c.key
        core.markRead(c)
        reload()
        window.makeFirstResponder(input)
    }

    private func contextMenu(for c: ConvRef) -> NSMenu? {
        let m = NSMenu()
        switch c.kind {
        case .group:
            add(m, "Modifica gruppo…", #selector(editGroup(_:)), c.id)
            add(m, "Esci dal gruppo", #selector(leaveGroup(_:)), c.id)
        case .direct:
            add(m, "Dimentica questo computer", #selector(forgetPeer(_:)), c.id)
        case .all:
            return nil
        }
        return m
    }

    private func add(_ menu: NSMenu, _ title: String, _ sel: Selector, _ obj: String) {
        let it = NSMenuItem(title: title, action: sel, keyEquivalent: "")
        it.target = self
        it.representedObject = obj
        menu.addItem(it)
    }

    // MARK: - Conversazione

    private func render() {
        callButton?.isHidden = current.kind == .all
        addButton?.isHidden = current.kind == .all
        titleLabel.stringValue = core.title(current)
        metaLabel.attributedStringValue = Style.label(metaText(), size: 11)
        input.placeholderAttributedString = Style.label(placeholderText(), size: 13.5, color: Style.faint, spacing: 0)

        var items = core.store.history[current.key] ?? []
        let q = query.lowercased()
        if !q.isEmpty {
            items = items.filter { ($0.text ?? "").lowercased().contains(q) || ($0.fileName ?? "").lowercased().contains(q) }
        }
        let out = NSMutableAttributedString()
        if items.isEmpty && !q.isEmpty {
            let p = NSMutableParagraphStyle()
            p.alignment = .center
            p.paragraphSpacingBefore = 120
            out.append(Style.label("Nessun messaggio con \u{201C}" + query + "\u{201D}", size: 13, color: Style.muted, spacing: 0.2, medium: true, paragraph: p))
        } else if items.isEmpty {
            let p = NSMutableParagraphStyle()
            p.alignment = .center
            p.paragraphSpacingBefore = 120
            out.append(Style.label("Nessun messaggio", size: 13, color: Style.muted, spacing: 0.2, medium: true, paragraph: p))
            out.append(NSAttributedString(string: "\n"))
            let p2 = NSMutableParagraphStyle()
            p2.alignment = .center
            p2.paragraphSpacingBefore = 4
            out.append(Style.label("Scrivi qui sotto o trascina file e cartelle nella finestra.", size: 11, color: Style.faint, spacing: 0.3, paragraph: p2))
        }

        var lastDay: String?
        for it in items.suffix(400) {
            let day = dayFormatter.string(from: it.date)
            if day != lastDay {
                appendDivider(day, to: out)
                lastDay = day
            }
            appendItem(it, to: out)
        }
        if !q.isEmpty { highlight(q, in: out) }
        transcript.textStorage?.setAttributedString(out)
        transcript.scrollToEndOfDocument(nil)
        updatePinBar()
    }

    private func pinnedItems() -> [ChatItem] {
        return (core.store.history[current.key] ?? []).filter { $0.pinned == true && $0.deleted != true }
    }

    private func updatePinBar() {
        let pins = pinnedItems()
        let show = !pins.isEmpty
        if show {
            let it = pins[pins.count - 1]
            var t = it.text ?? it.fileName.map { "📎 " + $0 } ?? ""
            t = t.replacingOccurrences(of: "\n", with: " ")
            let line = NSMutableAttributedString()
            line.append(Style.label("📌  " + (pins.count > 1 ? "\(pins.count) fissati · " : "Fissato · ") + (it.outgoing ? "Tu" : it.fromName) + ":  ",
                                    size: 11, color: Style.muted, spacing: 0.3, medium: true))
            line.append(NSAttributedString(string: t, attributes: [.font: Style.font(12), .foregroundColor: Style.ink]))
            pinBar.attributedStringValue = line
            pinBar.toolTip = "Clic per andare al messaggio" + (pins.count > 1 ? " (clic di nuovo per il successivo)" : "")
        }
        guard pinBar.isHidden == show, let ts = transcriptScroll else { return }
        pinBar.isHidden = !show
        // fa spazio alla barra spostando l'area dei messaggi
        var f = ts.frame
        let d: CGFloat = 24
        if show { f.origin.y += d; f.size.height -= d } else { f.origin.y -= d; f.size.height += d }
        ts.frame = f
    }

    @objc private func pinBarClicked() {
        let pins = pinnedItems()
        guard !pins.isEmpty, let storage = transcript.textStorage else { return }
        pinIndex = (pinIndex + 1) % pins.count
        let id = pins[pins.count - 1 - pinIndex].id
        var found: NSRange?
        storage.enumerateAttribute(ChatWindowController.msgKey, in: NSRange(location: 0, length: storage.length), options: []) { v, r, stop in
            if (v as? String) == id { found = r; stop.pointee = true }
        }
        guard let r = found else { return }
        transcript.scrollRangeToVisible(r)
        transcript.showFindIndicator(for: r)
    }

    private func highlight(_ q: String, in out: NSMutableAttributedString) {
        let text = out.string.lowercased() as NSString
        var r = NSRange(location: 0, length: text.length)
        while true {
            let f = text.range(of: q, options: [], range: r)
            if f.location == NSNotFound { break }
            out.addAttribute(.backgroundColor, value: Style.accent.withAlphaComponent(0.25), range: f)
            let next = f.location + f.length
            r = NSRange(location: next, length: text.length - next)
        }
    }

    @objc private func searchChanged() {
        query = search.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        render()
    }

    @objc private func transfersChanged() {
        metaLabel.attributedStringValue = Style.label(metaText(), size: 11)
    }

    /// Testo del campo di scrittura (in modalità cianografia cambia).
    private func placeholderText() -> String {
        if Style.blueprint { return "Scrivi in bella copia a " + core.title(current) }
        return "Scrivi a " + core.title(current) + (current.kind == .direct ? "" : "   ·   @ e Tab per menzionare")
    }

    private func metaText() -> String {
        // trasferimenti in corso di questa conversazione: "⇅ pianta.dwg → Marco  45% · 38 MB/s · 2 min"
        let ids = Set((core.store.history[current.key] ?? []).suffix(200).map { $0.id })
        if let t = core.transfers.values.filter({ $0.item.map { ids.contains($0) } ?? false }).sorted(by: { $0.label < $1.label }).first {
            return "⇅  " + t.label + "   " + t.detail
        }
        return baseMeta()
    }

    private func baseMeta() -> String {
        switch current.kind {
        case .all:
            return "\(core.store.peers.count) computer  ·  \(core.net.onlineIds.count) in rete"
        case .group:
            guard let g = core.store.groups[current.id] else { return "" }
            let others = g.members.filter { $0 != core.myId }
            let on = others.filter { core.net.isOnline($0) }.count
            return "\(g.members.count) membri  ·  \(on) in rete  ·  " + g.members.map { $0 == core.myId ? "tu" : core.peerName($0) }.joined(separator: ", ")
        case .direct:
            return core.net.isOnline(current.id) ? "In rete" : "Non in rete  ·  gli invii restano in coda"
        }
    }

    private func appendDivider(_ day: String, to out: NSMutableAttributedString) {
        let p = NSMutableParagraphStyle()
        p.alignment = .center
        p.paragraphSpacingBefore = out.length == 0 ? 0 : 18
        p.paragraphSpacing = 6
        let line = NSTextAttachment()
        line.image = Style.lineImage(width: 70)
        line.bounds = NSRect(x: 0, y: 4, width: 70, height: 1)
        let s = NSMutableAttributedString(attributedString: NSAttributedString(attachment: line))
        s.append(Style.label("    " + day + "    ", size: 10.5, color: Style.muted, spacing: 1.0))
        let line2 = NSTextAttachment()
        line2.image = Style.lineImage(width: 70)
        line2.bounds = NSRect(x: 0, y: 4, width: 70, height: 1)
        s.append(NSAttributedString(attachment: line2))
        s.append(NSAttributedString(string: "\n"))
        s.addAttribute(.paragraphStyle, value: p, range: NSRange(location: 0, length: s.length))
        out.append(s)
    }

    /// Attributo che lega il testo al messaggio (per il menu del clic destro).
    static let msgKey = NSAttributedString.Key("hpMessageId")

    private func appendItem(_ it: ChatItem, to out: NSMutableAttributedString) {
        let start = out.length
        appendItemBody(it, to: out)
        if it.system != true && out.length > start {
            out.addAttribute(ChatWindowController.msgKey, value: it.id, range: NSRange(location: start, length: out.length - start))
        }
    }

    private func appendItemBody(_ it: ChatItem, to out: NSMutableAttributedString) {
        if it.system == true {
            let p = NSMutableParagraphStyle()
            p.alignment = .center
            p.paragraphSpacingBefore = 12
            out.append(Style.label((it.text ?? "") + "  ·  " + timeFormatter.string(from: it.date) + "\n", size: 11, color: Style.muted, spacing: 0.3, paragraph: p))
            return
        }
        let indent: CGFloat = it.outgoing ? 0 : 30

        // Riga di testa: iniziali + nome — ora
        let head = NSMutableParagraphStyle()
        head.alignment = it.outgoing ? .right : .left
        head.paragraphSpacingBefore = 14
        let headLine = NSMutableAttributedString()
        if !it.outgoing {
            let a = NSTextAttachment()
            a.image = core.avatar(it.fromId).map { Style.avatarBadge($0) } ?? Style.badgeImage(Style.initials(it.fromName), size: 20)
            a.bounds = NSRect(x: 0, y: -6, width: 20, height: 20)
            headLine.append(NSAttributedString(attachment: a))
            headLine.append(Style.label("   ", size: 11))
        }
        headLine.append(Style.label((it.outgoing ? "Tu" : it.fromName) + "  —  " + timeFormatter.string(from: it.date)
                                    + (it.pinned == true ? "  ·  📌" : ""), size: 11, color: Style.muted, spacing: 0.4))
        headLine.append(NSAttributedString(string: "\n"))
        headLine.addAttribute(.paragraphStyle, value: head, range: NSRange(location: 0, length: headLine.length))
        out.append(headLine)

        let body = NSMutableParagraphStyle()
        body.alignment = it.outgoing ? .right : .left
        body.firstLineHeadIndent = indent
        body.headIndent = indent
        body.paragraphSpacingBefore = 3
        body.lineSpacing = 2
        if !it.outgoing {
            body.tailIndent = -80
        }

        if it.deleted == true {
            out.append(NSAttributedString(string: "Messaggio eliminato\n", attributes: [
                .font: NSFontManager.shared.convert(Style.font(13), toHaveTrait: .italicFontMask),
                .foregroundColor: Style.muted, .paragraphStyle: body]))
            return
        }

        if let t = it.text {
            let msg = NSMutableAttributedString(string: t + (it.edited == true ? "  (modificato)" : "") + "\n", attributes: [
                .font: Style.font(13.5), .foregroundColor: Style.ink, .paragraphStyle: body])
            // le menzioni (@nome) in evidenza; se riguardano me, tutto il messaggio
            if let re = try? NSRegularExpression(pattern: "@[\\p{L}][\\p{L}\\p{N}]*", options: []) {
                for m in re.matches(in: t, options: [], range: NSRange(location: 0, length: (t as NSString).length)) {
                    msg.addAttributes([.font: Style.font(13.5, medium: true), .foregroundColor: Style.accent], range: m.range)
                }
            }
            if it.mention == true {
                msg.addAttribute(.backgroundColor, value: Style.accent.withAlphaComponent(0.10), range: NSRange(location: 0, length: msg.length - 1))
            }
            if it.edited == true {
                let r = (msg.string as NSString).range(of: "  (modificato)", options: .backwards)
                if r.location != NSNotFound {
                    msg.addAttributes([.font: Style.font(11), .foregroundColor: Style.muted], range: r)
                }
            }
            out.append(msg)
        }

        if let fname = it.fileName {
            var detail = it.fileSize.map { ByteCountFormatter.string(fromByteCount: $0, countStyle: .file) } ?? ""
            if detail.isEmpty { detail = "File" }
            let a = NSTextAttachment()
            a.image = Style.fileCard(name: fname, detail: detail, filled: it.outgoing)
            a.bounds = NSRect(x: 0, y: 0, width: 270, height: 42)
            let card = NSMutableAttributedString(attributedString: NSAttributedString(attachment: a))
            let cardStyle = body.mutableCopy() as! NSMutableParagraphStyle
            cardStyle.paragraphSpacingBefore = 6
            var attrs: [NSAttributedString.Key: Any] = [.paragraphStyle: cardStyle]
            if let path = it.filePath {
                attrs[.link] = URL(fileURLWithPath: path)
                attrs[.toolTip] = "Mostra nel Finder"
            }
            card.addAttributes(attrs, range: NSRange(location: 0, length: card.length))
            card.append(NSAttributedString(string: "\n", attributes: [.paragraphStyle: cardStyle]))
            out.append(card)

            // Pulsanti sotto il cartiglio
            if let path = it.filePath {
                let bp = body.mutableCopy() as! NSMutableParagraphStyle
                bp.paragraphSpacingBefore = 5
                let buttons = NSMutableAttributedString()
                func button(_ title: String, _ action: String) -> NSAttributedString {
                    return NSAttributedString(string: title, attributes: [
                        .font: Style.font(11.5, medium: true), .kern: 0.4,
                        .foregroundColor: Style.ink,
                        .underlineStyle: NSUnderlineStyle.single.rawValue,
                        .underlineColor: Style.faint,
                        .link: action + "|" + path,
                        .paragraphStyle: bp])
                }
                buttons.append(button("Apri", "open"))
                buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                buttons.append(button("Mostra nel Finder", "reveal"))
                buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                buttons.append(button("Inoltra", "forward"))
                buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                buttons.append(button("Condividi", "share"))
                buttons.append(NSAttributedString(string: "\n", attributes: [.paragraphStyle: bp]))
                out.append(buttons)
            }
        }

        if it.outgoing {
            let p = NSMutableParagraphStyle()
            p.alignment = .right
            p.paragraphSpacingBefore = 4
            let queued = core.store.queue.filter { $0.itemId == it.id }.count
            let s = NSMutableAttributedString()
            if let read = core.readText(it) {
                s.append(Style.label(read, size: 10.5, color: Style.muted, spacing: 0.4))
            } else if it.total == 0 {
                s.append(Style.label("Nessun destinatario", size: 10.5, color: Style.faint, spacing: 0.4))
            } else if it.delivered >= it.total {
                s.append(Style.label(it.total == 1 ? "Consegnato" : "Consegnato a tutti  ·  \(it.total)", size: 10.5, color: Style.faint, spacing: 0.4))
            } else {
                s.append(Style.label("Consegnato \(it.delivered)/\(it.total)", size: 10.5, color: Style.faint, spacing: 0.4))
                let lost = it.lost ?? 0
                if lost > 0 {
                    let who = it.total == 1 ? "" : " (\(lost))"
                    s.append(Style.label("  ·  non inviato\(who): file spostato o cancellato", size: 10.5, color: Style.accent, spacing: 0.4))
                }
                if queued > 0 {
                    s.append(Style.label("  ·  \(queued) in coda", size: 10.5, color: Style.accent, spacing: 0.4))
                } else if it.delivered + lost < it.total {
                    s.append(Style.label("  ·  invio in corso", size: 10.5, color: Style.faint, spacing: 0.4))
                }
            }
            s.append(NSAttributedString(string: "\n"))
            s.addAttribute(.paragraphStyle, value: p, range: NSRange(location: 0, length: s.length))
            out.append(s)
        }
    }

    // MARK: - Azioni

    @objc private func sendText() {
        var t = input.stringValue
        guard !t.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        let cmd = t.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let secret = cmd.replacingOccurrences(of: "/", with: "").components(separatedBy: .whitespaces).filter { !$0.isEmpty }.joined(separator: " ")
        if secret == "cantiere di merda" {
            input.stringValue = ""
            GameWindowController.open()   // easter egg: il gioco
            return
        }
        if cmd == "/caffè" || cmd == "/caffe" || cmd == "/coffee" {
            t = AppCore.coffeeText   // easter egg: invito al caffè, con un suono tutto suo
        }
        input.stringValue = ""
        core.sendText(t, to: current)
        window.makeFirstResponder(input)
    }

    /// "+ Persona": in un gruppo aggiunge persone; in una chat a due crea un gruppo con una persona in più.
    private func addPeople() {
        switch current.kind {
        case .group:
            guard let g = core.store.groups[current.id] else { return }
            guard let r = Dialogs.pickPeople(title: "Aggiungi al gruppo \u{201C}" + g.name + "\u{201D}",
                                             message: "Chi aggiungi vedrà i messaggi da adesso in poi.",
                                             ok: "Aggiungi", exclude: Set(g.members)) else { return }
            core.addToGroup(g.id, r.people)
        case .direct:
            let other = current.id
            let base = [core.firstName(core.myName), core.firstName(core.peerName(other))]
            guard let r = Dialogs.pickPeople(title: "Aggiungi persone a questa chat",
                                             message: "Si crea un gruppo con te, " + core.peerName(other) + " e chi scegli. Il nome si può cambiare.",
                                             ok: "Crea gruppo", exclude: [other, core.myId], name: base.joined(separator: ", ")) else { return }
            let id = core.groupFromDirect(other, adding: r.people, name: r.name)
            select(ConvRef(kind: .group, id: id))
        case .all:
            break
        }
    }

    // Tab dopo "@gi" completa con il nome ("@Giulio ")
    func control(_ control: NSControl, textView: NSTextView, doCommandBy sel: Selector) -> Bool {
        guard control === input, sel == #selector(NSResponder.insertTab(_:)) else { return false }
        let text = textView.string as NSString
        let cursor = textView.selectedRange().location
        var start = cursor
        while start > 0 {
            let ch = text.substring(with: NSRange(location: start - 1, length: 1))
            if ch == "@" { start -= 1; break }
            if ch.rangeOfCharacter(from: .whitespacesAndNewlines) != nil { return false }
            start -= 1
        }
        guard start < cursor, text.substring(with: NSRange(location: start, length: 1)) == "@" else { return false }
        let prefix = text.substring(with: NSRange(location: start + 1, length: cursor - start - 1)).lowercased()
        let names = core.mentionCandidates(for: current)
        guard let match = names.first(where: { $0.lowercased().hasPrefix(prefix) })
                ?? names.first(where: { $0.lowercased().contains(prefix) }) else { NSSound.beep(); return true }
        let token = "@" + core.firstName(match) + " "
        textView.insertText(token, replacementRange: NSRange(location: start, length: cursor - start))
        return true
    }

    private func attachFiles() {
        let p = NSOpenPanel()
        p.canChooseFiles = true
        p.canChooseDirectories = true
        p.allowsMultipleSelection = true
        p.prompt = "Invia"
        let target = current
        p.beginSheetModal(for: window) { [weak self] resp in
            guard resp == .OK else { return }
            self?.core.sendFiles(p.urls, to: target)
        }
    }

    private func openReceived() {
        let url = URL(fileURLWithPath: core.store.settings.receiveFolder, isDirectory: true)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        NSWorkspace.shared.open(url)
    }

    private func newGroup() {
        if let r = Dialogs.editGroup(nil) {
            core.saveGroup(id: nil, name: r.name, members: r.members)
        }
    }

    @objc private func editGroup(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String, let g = core.store.groups[id] else { return }
        if let r = Dialogs.editGroup(g) {
            core.saveGroup(id: id, name: r.name, members: r.members)
        }
    }

    @objc private func leaveGroup(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String, let g = core.store.groups[id] else { return }
        let a = NSAlert()
        a.messageText = "Uscire dal gruppo \"\(g.name)\"?"
        a.informativeText = "Non riceverai più messaggi e file del gruppo. Gli altri membri resteranno nel gruppo."
        a.addButton(withTitle: "Esci dal gruppo")
        a.addButton(withTitle: "Annulla")
        if a.runModal() == .alertFirstButtonReturn {
            core.leaveGroup(id)
        }
    }

    @objc private func forgetPeer(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        let a = NSAlert()
        a.messageText = "Dimenticare \"\(core.peerName(id))\"?"
        a.informativeText = "Il computer sparisce dall'elenco e gli invii in coda verso di lui vengono annullati. Se torna in rete ricomparirà."
        a.addButton(withTitle: "Dimentica")
        a.addButton(withTitle: "Annulla")
        if a.runModal() == .alertFirstButtonReturn {
            core.forgetPeer(id)
        }
    }

    // MARK: - Clic sui file

    private func reveal(_ url: URL) {
        if FileManager.default.fileExists(atPath: url.path) {
            NSWorkspace.shared.activateFileViewerSelecting([url])
        } else {
            core.alert("Il file non si trova più in questa posizione:\n" + url.path)
        }
    }

    func textView(_ textView: NSTextView, clickedOnLink link: Any, at charIndex: Int) -> Bool {
        if let url = link as? URL, url.isFileURL {
            reveal(url)
            return true
        }
        if let s = link as? String, let bar = s.firstIndex(of: "|") {
            let action = String(s[s.startIndex..<bar])
            let url = URL(fileURLWithPath: String(s[s.index(after: bar)...]))
            guard FileManager.default.fileExists(atPath: url.path) else {
                core.alert("Il file non si trova più in questa posizione:\n" + url.path)
                return true
            }
            switch action {
            case "open":
                NSWorkspace.shared.open(url)
            case "forward":
                showForwardMenu(url, at: rect(forChar: charIndex))
            case "share":
                // AirDrop, Mail, Messaggi… (servizi di condivisione di macOS)
                let picker = NSSharingServicePicker(items: [url])
                sharePicker = picker
                picker.show(relativeTo: rect(forChar: charIndex), of: transcript, preferredEdge: .minY)
            default:
                NSWorkspace.shared.activateFileViewerSelecting([url])
            }
            return true
        }
        return false
    }

    // MARK: - Clic destro su un messaggio: modifica, elimina, fissa

    func textView(_ view: NSTextView, menu: NSMenu, for event: NSEvent, at charIndex: Int) -> NSMenu? {
        guard let storage = view.textStorage, charIndex >= 0, charIndex < storage.length,
              let id = storage.attribute(ChatWindowController.msgKey, at: charIndex, effectiveRange: nil) as? String,
              let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }), it.deleted != true else { return menu }
        let m = NSMenu()
        func add(_ title: String, _ sel: Selector) {
            let i = NSMenuItem(title: title, action: sel, keyEquivalent: "")
            i.target = self
            i.representedObject = id
            m.addItem(i)
        }
        if it.outgoing && it.text != nil { add("Modifica messaggio…", #selector(editMessage(_:))) }
        if it.outgoing { add("Elimina per tutti…", #selector(deleteMessage(_:))) }
        add(it.pinned == true ? "Togli dai fissati" : "Fissa in alto", #selector(togglePin(_:)))
        if let t = it.text {
            let i = NSMenuItem(title: "Copia testo", action: #selector(copyText(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = t
            m.addItem(i)
        }
        return m
    }

    @objc private func editMessage(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String,
              let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }), let old = it.text else { return }
        let a = NSAlert()
        a.messageText = "Modifica messaggio"
        a.informativeText = "Gli altri vedranno il testo nuovo con l'indicazione \"modificato\"."
        a.addButton(withTitle: "Salva")
        a.addButton(withTitle: "Annulla")
        let scroll = NSScrollView(frame: NSRect(x: 0, y: 0, width: 360, height: 110))
        scroll.hasVerticalScroller = true
        scroll.borderType = .bezelBorder
        let tv = NSTextView(frame: scroll.bounds)
        tv.isRichText = false
        tv.font = Style.font(13)
        tv.string = old
        tv.autoresizingMask = [.width]
        scroll.documentView = tv
        a.accessoryView = scroll
        a.window.initialFirstResponder = tv
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let t = tv.string.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty, t != old else { return }
        core.editMessage(id, in: current, text: t)
    }

    @objc private func deleteMessage(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        let a = NSAlert()
        a.messageText = "Eliminare il messaggio per tutti?"
        a.informativeText = "Al suo posto comparirà \"Messaggio eliminato\". Se era un file, chi l'ha già ricevuto lo conserva nella sua cartella."
        a.addButton(withTitle: "Elimina")
        a.addButton(withTitle: "Annulla")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        core.deleteMessage(id, in: current)
    }

    @objc private func togglePin(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String,
              let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }) else { return }
        core.setPinned(id, in: current, it.pinned != true)
    }

    @objc private func copyText(_ sender: NSMenuItem) {
        guard let t = sender.representedObject as? String else { return }
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(t, forType: .string)
    }

    func textView(_ textView: NSTextView, clickedOn cell: NSTextAttachmentCellProtocol, in cellFrame: NSRect, at charIndex: Int) {
        guard let storage = textView.textStorage, charIndex < storage.length,
              let url = storage.attribute(.link, at: charIndex, effectiveRange: nil) as? URL else { return }
        reveal(url)
    }

    // MARK: - Inoltra

    private var forwardURL: URL?
    private var sharePicker: NSSharingServicePicker?

    private func rect(forChar i: Int) -> NSRect {
        guard let lm = transcript.layoutManager, let tc = transcript.textContainer else { return .zero }
        let g = lm.glyphRange(forCharacterRange: NSRange(location: i, length: 1), actualCharacterRange: nil)
        var r = lm.boundingRect(forGlyphRange: g, in: tc)
        r.origin.x += transcript.textContainerOrigin.x
        r.origin.y += transcript.textContainerOrigin.y
        return r
    }

    private func showForwardMenu(_ url: URL, at r: NSRect) {
        forwardURL = url
        let m = NSMenu()
        m.autoenablesItems = false
        let head = NSMenuItem(title: "Inoltra \"\(url.lastPathComponent)\" a:", action: nil, keyEquivalent: "")
        head.isEnabled = false
        m.addItem(head)
        m.addItem(.separator())
        addForward(m, "Tutti (\(core.net.onlineIds.count) in rete)", .all)
        let groups = core.sortedGroups()
        if !groups.isEmpty {
            m.addItem(.separator())
            for g in groups { addForward(m, "Gruppo  " + g.name, ConvRef(kind: .group, id: g.id)) }
        }
        let peers = core.sortedPeers()
        if !peers.isEmpty {
            m.addItem(.separator())
            for p in peers {
                let on = core.net.isOnline(p.id)
                addForward(m, (on ? "●  " : "○  ") + p.name + (on ? "" : "  (va in coda)"), ConvRef(kind: .direct, id: p.id))
            }
        }
        m.popUp(positioning: nil, at: NSPoint(x: r.minX, y: r.maxY + 4), in: transcript)
    }

    private func addForward(_ m: NSMenu, _ title: String, _ c: ConvRef) {
        let i = NSMenuItem(title: title, action: #selector(forwardTo(_:)), keyEquivalent: "")
        i.target = self
        i.representedObject = c.key
        m.addItem(i)
    }

    @objc private func forwardTo(_ sender: NSMenuItem) {
        guard let url = forwardURL, let key = sender.representedObject as? String, let c = ConvRef(key: key) else { return }
        forwardURL = nil
        core.sendFiles([url], to: c)
        select(c)   // apre la conversazione dove è stato inoltrato
    }

    // MARK: - Finestra

    func windowDidBecomeKey(_ notification: Notification) {
        core.visibleConvKey = current.key
        core.markRead(current)
    }

    func windowDidResignKey(_ notification: Notification) {
        core.visibleConvKey = nil
    }

    func windowWillClose(_ notification: Notification) {
        core.visibleConvKey = nil
    }

    func windowDidResize(_ notification: Notification) {
        buildSidebar()
    }
}
