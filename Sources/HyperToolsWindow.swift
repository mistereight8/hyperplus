import Cocoa
import Carbon

/// Scorciatoia globale di Hyper+ Tools (Carbon: niente permesso di accessibilità, funziona da Mojave).
enum HTHotKey {
    private static var ref: EventHotKeyRef?
    private static var handlerInstalled = false
    private static var action: (() -> Void)?
    static var active: Bool { return ref != nil }

    static func register(_ choice: String, _ act: @escaping () -> Void) {
        if let r = ref { UnregisterEventHotKey(r); ref = nil }
        action = act
        let mods: UInt32
        switch choice {
        case "⌥⌘T": mods = UInt32(cmdKey | optionKey)
        case "⌃⌥T": mods = UInt32(controlKey | optionKey)
        default: return
        }
        if !handlerInstalled {
            var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
            InstallEventHandler(GetApplicationEventTarget(), { _, event, _ in
                // solo la propria scorciatoia: le altre (disposizione delle finestre) proseguono
                var hk = EventHotKeyID()
                let st = GetEventParameter(event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID),
                                           nil, MemoryLayout<EventHotKeyID>.size, nil, &hk)
                guard st == noErr, hk.signature == OSType(0x48505453) else { return OSStatus(eventNotHandledErr) }
                DispatchQueue.main.async { HTHotKey.action?() }
                return noErr
            }, 1, &spec, nil, nil)
            handlerInstalled = true
        }
        var r: EventHotKeyRef?
        let id = EventHotKeyID(signature: OSType(0x48505453), id: 1)
        if RegisterEventHotKey(UInt32(kVK_ANSI_T), mods, id, GetApplicationEventTarget(), 0, &r) == noErr { ref = r }
    }
}

// HYPER+ TOOLS · pannello flottante: elenco degli strumenti (ricerca, preferiti, recenti), campi parametrici
// con valori bloccabili, schema quotato, risultati; Copia / Inserisci in chat / Esporta PDF. Mai invii automatici.

/// Pannello che non ruba la chat: non modale, ridimensionabile, "sempre in primo piano" a scelta.
final class HTPanel: NSPanel {
    var onKey: ((NSEvent) -> Bool)?
    override var canBecomeKey: Bool { return true }
    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        if onKey?(event) == true { return true }
        return super.performKeyEquivalent(with: event)
    }
}

/// Contenuto che si ridispone a ogni cambio di dimensione e si ridisegna col tema.
final class HTContentView: NSView {
    var onLayout: (() -> Void)?
    var onAppearance: (() -> Void)?
    override func resizeSubviews(withOldSize oldSize: NSSize) { super.resizeSubviews(withOldSize: oldSize); onLayout?() }
    override func draw(_ dirtyRect: NSRect) { Style.paper.setFill(); NSBezierPath.fill(bounds) }
    override func viewDidChangeEffectiveAppearance() { onAppearance?() }
}

final class HTSidebarView: NSView {
    override func draw(_ dirtyRect: NSRect) {
        Style.sidebar.setFill(); NSBezierPath.fill(bounds)
        Style.rule.setFill(); NSBezierPath.fill(NSRect(x: bounds.maxX - 1, y: 0, width: 1, height: bounds.height))
    }
}

final class HTFlippedView: NSView { override var isFlipped: Bool { return true } }

/// Una riga del modulo: etichetta, campo o scelta, unità, lucchetto.
final class HTFieldRow {
    let field: HTField
    let label = NSTextField(labelWithString: "")
    var text: NSTextField?
    var unit: NSPopUpButton?
    var unitLabel: NSTextField?
    var choice: NSPopUpButton?
    var toggle: NSButton?
    var lock: HTIconButton?
    var presets: NSPopUpButton?
    var area: NSScrollView?
    var areaText: HTLinesTextView?
    let rule = RuleView(frame: .zero)
    init(_ f: HTField) { field = f }
}

/// Campo a più righe (tabelle "nome; valore") o elenco di file: accetta file trascinati e ne scrive i percorsi.
final class HTLinesTextView: NSTextView {
    var acceptsFiles = false { didSet { registerForDraggedTypes(acceptsFiles ? [.fileURL, .string] : [.string]) } }
    var onChange: (() -> Void)?
    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        if acceptsFiles, let urls = sender.draggingPasteboard.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL], !urls.isEmpty {
            let cur = string.trimmingCharacters(in: .whitespacesAndNewlines)
            string = (cur.isEmpty ? "" : cur + "\n") + urls.map { $0.path }.joined(separator: "\n")
            onChange?()
            return true
        }
        return super.performDragOperation(sender)
    }
}

final class HyperToolsWindow: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate, NSTextFieldDelegate, NSSearchFieldDelegate, NSTextViewDelegate {
    private static var current: HyperToolsWindow?
    private var core: AppCore { return AppCore.shared }

    // MARK: Apertura e scorciatoia

    static func show(fromConv conv: String?) {
        if HTCatalog.appModules.isEmpty { HTCatalog.appModules = HTFileTools.modules }
        let w = current ?? HyperToolsWindow()
        current = w
        if let c = conv { w.originConv = c }
        if !w.panel.isVisible { w.ensureOnScreen(); w.refreshRecents() }
        w.panel.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        w.panel.makeFirstResponder(w.search)
    }

    private static var monitor: Any?
    static let shortcutChoices = ["⌥⌘T", "⌃⌥T", "Nessuna"]
    static var shortcut: String {
        get { return UserDefaults.standard.string(forKey: "hp.tools.shortcut") ?? shortcutChoices[0] }
        set { UserDefaults.standard.set(newValue, forKey: "hp.tools.shortcut") }
    }

    /// Scorciatoia globale (funziona anche con un'altra app in primo piano) registrata con Carbon:
    /// non serve il permesso di accessibilità. Se la combinazione è già occupata, resta quella locale.
    static func installShortcut() {
        if HTCatalog.appModules.isEmpty { HTCatalog.appModules = HTFileTools.modules }
        HTHotKey.register(shortcut) { HyperToolsWindow.show(fromConv: ChatWindowController.shared.visibleConvKey) }
        guard monitor == nil else { return }
        monitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { e in
            guard !HTHotKey.active else { return e }
            let flags = e.modifierFlags.intersection(.deviceIndependentFlagsMask)
            guard e.charactersIgnoringModifiers?.lowercased() == "t" else { return e }
            let want: NSEvent.ModifierFlags?
            switch HyperToolsWindow.shortcut {
            case "⌥⌘T": want = [.option, .command]
            case "⌃⌥T": want = [.control, .option]
            default: want = nil
            }
            guard let w = want, flags == w else { return e }
            HyperToolsWindow.show(fromConv: ChatWindowController.shared.visibleConvKey)
            return nil
        }
    }

    // MARK: Stato

    private let panel: HTPanel
    private let content: HTContentView
    private let sidebar = HTSidebarView()
    private let list = NSTableView()
    private let listScroll = NSScrollView()
    private let brand = NSTextField(labelWithString: "")
    private let search = NSSearchField()
    private let onTop = NSButton(checkboxWithTitle: "In primo piano", target: nil, action: nil)
    private let compactPicker = NSPopUpButton(frame: .zero, pullsDown: false)
    private let titleLabel = NSTextField(labelWithString: "")
    private let titleIcon = NSImageView()
    private let summaryLabel = NSTextField(wrappingLabelWithString: "")
    private let star = HTIconButton(.star, label: "Preferito")
    private let resetButton = NSButton(title: "Azzera", target: nil, action: nil)
    private let formScroll = NSScrollView()
    private let formDoc = HTFlippedView()
    private let drawing = HTDrawingView()
    private let resultsScroll = NSScrollView()
    private let results = NSTextView()
    private let footerRule = RuleView(frame: .zero)
    private let headerRule = RuleView(frame: .zero)
    private let decimals = NSPopUpButton(frame: .zero, pullsDown: false)
    private let options = NSPopUpButton(frame: .zero, pullsDown: true)
    private let copyButton = NSButton(title: "Copia", target: nil, action: nil)
    private let insertButton = NSButton(title: "Inserisci in chat", target: nil, action: nil)
    private let exportButton = NSButton(title: "Esporta PDF…", target: nil, action: nil)
    private let dxfButton = NSButton(title: "DXF…", target: nil, action: nil)
    private let actionButton = NSButton(title: "Esegui…", target: nil, action: nil)
    private let status = NSTextField(labelWithString: "")

    private enum Entry { case header(String), module(HTModule) }
    private var entries: [Entry] = []
    private var module: HTModule = HTCatalog.all[0]
    private var rows: [HTFieldRow] = []
    private var texts: [String: String] = [:]
    private var units: [String: String] = [:]
    private var locks = Set<String>()
    private var order: [String] = []       // ordine delle modifiche nei campi collegati (l'ultimo è il più recente)
    private var output = HTOutput()
    private var parseErrors: [String: String] = [:]
    private var imageInfo: String?
    private var originConv: String?
    private var compact = false
    private var refreshing = false

    private let defaults = UserDefaults.standard
    private var favorites: [String] {
        get { return defaults.stringArray(forKey: "hp.tools.favorites") ?? [] }
        set { defaults.set(newValue, forKey: "hp.tools.favorites") }
    }
    /// Recenti come mostrati nell'elenco: fotografati all'apertura del pannello, così l'elenco non si riordina
    /// sotto il mouse mentre si usano gli strumenti (si aggiornano alla prossima apertura).
    private var shownRecents: [String]?
    fileprivate func refreshRecents() { shownRecents = nil; reloadList() }

    private var recents: [String] {
        get { return defaults.stringArray(forKey: "hp.tools.recents") ?? [] }
        set { defaults.set(Array(newValue.prefix(recentLimit)), forKey: "hp.tools.recents") }
    }
    private var remember: Bool {
        get { return defaults.object(forKey: "hp.tools.remember") as? Bool ?? true }
        set { defaults.set(newValue, forKey: "hp.tools.remember") }
    }
    private var historyOn: Bool {
        get { return defaults.object(forKey: "hp.tools.historyOn") as? Bool ?? true }
        set { defaults.set(newValue, forKey: "hp.tools.historyOn") }
    }
    private var historyLimit: Int {
        let v = defaults.integer(forKey: "hp.tools.historyLimit")
        return v > 0 ? v : 50
    }
    private var recentLimit: Int {
        let v = defaults.integer(forKey: "hp.tools.recentLimit")
        return v > 0 ? v : 6
    }

    private override init() {
        let W: CGFloat = 980, H: CGFloat = 660
        panel = HTPanel(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                        styleMask: [.titled, .closable, .resizable, .miniaturizable, .utilityWindow], backing: .buffered, defer: false)
        content = HTContentView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        super.init()
        panel.title = "Hyper+ Tools"
        panel.minSize = NSSize(width: 560, height: 460)
        panel.isReleasedWhenClosed = false
        panel.hidesOnDeactivate = false
        panel.isFloatingPanel = defaults.bool(forKey: "hp.tools.onTop")
        panel.becomesKeyOnlyIfNeeded = false
        panel.delegate = self
        panel.contentView = content
        panel.onKey = { [weak self] e in self?.keyEquivalent(e) ?? false }
        HTFormat.precision = defaults.object(forKey: "hp.tools.decimals") as? Int ?? 3
        build()
        panel.setFrameAutosaveName("HyperplusTools")
        if panel.frame.width < 560 { panel.setFrame(NSRect(x: 0, y: 0, width: W, height: H), display: false); panel.center() }
        content.onLayout = { [weak self] in self?.layout() }
        content.onAppearance = { [weak self] in self?.applyTheme() }
        NotificationCenter.default.addObserver(self, selector: #selector(themeChanged), name: .hyperStyleChanged, object: nil)
        reloadList()
        let last = defaults.string(forKey: "hp.tools.last").flatMap { HTCatalog.module($0) } ?? HTCatalog.all[0]
        select(last, record: false)
        layout()
    }

    /// Posizione salvata fuori da tutti gli schermi (monitor staccato): si torna al centro dello schermo principale.
    private func ensureOnScreen() {
        let f = panel.frame
        if !NSScreen.screens.contains(where: { $0.visibleFrame.intersects(f.insetBy(dx: 40, dy: 40)) }) { panel.center() }
    }

    func windowWillClose(_ notification: Notification) { saveValues() }

    // MARK: Costruzione

    private func build() {
        let c = content
        c.addSubview(sidebar)
        list.headerView = nil
        list.backgroundColor = .clear
        list.intercellSpacing = NSSize(width: 0, height: 0)
        list.focusRingType = .none
        let col = NSTableColumn(identifier: NSUserInterfaceItemIdentifier("m"))
        list.addTableColumn(col)
        list.dataSource = self
        list.delegate = self
        list.setAccessibilityLabel("Strumenti")
        listScroll.documentView = list
        listScroll.drawsBackground = false
        listScroll.hasVerticalScroller = true
        listScroll.autohidesScrollers = true
        sidebar.addSubview(listScroll)

        brand.isSelectable = false
        c.addSubview(brand)
        search.placeholderString = "Cerca: gradini, falda, dpi…"
        search.delegate = self
        search.target = self
        search.action = #selector(searchChanged)
        search.sendsSearchStringImmediately = true
        search.setAccessibilityLabel("Cerca uno strumento")
        c.addSubview(search)
        onTop.target = self
        onTop.action = #selector(toggleOnTop)
        onTop.state = panel.isFloatingPanel ? .on : .off
        onTop.font = Style.font(11)
        c.addSubview(onTop)
        compactPicker.target = self
        compactPicker.action = #selector(compactPicked)
        compactPicker.isHidden = true
        compactPicker.setAccessibilityLabel("Strumento")
        c.addSubview(compactPicker)
        c.addSubview(headerRule)

        titleLabel.isSelectable = false
        c.addSubview(titleLabel)
        titleIcon.imageScaling = .scaleNone
        c.addSubview(titleIcon)
        summaryLabel.isSelectable = false
        summaryLabel.maximumNumberOfLines = 2
        c.addSubview(summaryLabel)
        star.target = self
        star.action = #selector(toggleFavorite)
        c.addSubview(star)
        resetButton.bezelStyle = .recessed
        resetButton.target = self
        resetButton.action = #selector(resetFields)
        resetButton.toolTip = "Riporta i campi ai valori iniziali"
        c.addSubview(resetButton)

        formScroll.documentView = formDoc
        formScroll.drawsBackground = false
        formScroll.hasVerticalScroller = true
        formScroll.autohidesScrollers = true
        c.addSubview(formScroll)

        drawing.placeholder = "Lo schema compare quando i dati bastano"
        c.addSubview(drawing)

        results.isEditable = false
        results.isSelectable = true
        results.drawsBackground = false
        results.textContainerInset = NSSize(width: 0, height: 6)
        results.isVerticallyResizable = true
        results.autoresizingMask = [.width]
        results.textContainer?.widthTracksTextView = true
        results.setAccessibilityLabel("Risultati")
        resultsScroll.documentView = results
        resultsScroll.drawsBackground = false
        resultsScroll.hasVerticalScroller = true
        resultsScroll.autohidesScrollers = true
        c.addSubview(resultsScroll)

        c.addSubview(footerRule)
        decimals.addItems(withTitles: (0...6).map { "Decimali: \($0)" })
        decimals.selectItem(at: HTFormat.precision)
        decimals.target = self
        decimals.action = #selector(decimalsChanged)
        decimals.controlSize = .small
        decimals.font = Style.font(11)
        decimals.setAccessibilityLabel("Precisione dei risultati")
        c.addSubview(decimals)
        options.controlSize = .small
        options.font = Style.font(11)
        options.target = self
        options.action = #selector(optionPicked)
        c.addSubview(options)
        for (b, sel, key) in [(copyButton, #selector(copyResult), "c"), (insertButton, #selector(insertResult), "\r"), (exportButton, #selector(exportPDF), ""),
                              (dxfButton, #selector(exportDXF), ""), (actionButton, #selector(runAction), "")] {
            b.bezelStyle = .rounded
            b.controlSize = .regular
            b.target = self
            b.action = sel
            if key == "c" { b.keyEquivalent = "c"; b.keyEquivalentModifierMask = [.command, .shift] }
            if key == "\r" { b.keyEquivalent = "\r"; b.keyEquivalentModifierMask = [.command] }
            c.addSubview(b)
        }
        copyButton.toolTip = "Copia risultati, dati, formule e assunzioni (⇧⌘C)"
        insertButton.toolTip = "Aggiunge il risultato alla bozza della chat, senza inviarlo (⌘↩)"
        exportButton.toolTip = "Salva un PDF vettoriale con schema, dati, risultati e formule"
        dxfButton.toolTip = "Schema in DXF 2D (metri, scala 1:1, layer GEOMETRIA / QUOTE / TESTI) per AutoCAD"
        results.delegate = self
        status.font = Style.font(11)
        status.textColor = Style.muted
        status.lineBreakMode = .byTruncatingTail
        c.addSubview(status)
        rebuildOptions()
        applyTheme()
    }

    private func rebuildOptions() {
        options.removeAllItems()
        options.addItem(withTitle: "Opzioni")
        let m = options.menu!
        let rem = NSMenuItem(title: "Ricorda gli ultimi valori di ogni strumento", action: nil, keyEquivalent: "")
        rem.state = remember ? .on : .off
        rem.representedObject = "remember"
        m.addItem(rem)
        let clear = NSMenuItem(title: "Cancella recenti e valori ricordati", action: nil, keyEquivalent: "")
        clear.representedObject = "clear"
        m.addItem(clear)
        let hist = NSMenuItem(title: "Tieni la cronologia dei risultati copiati o esportati", action: nil, keyEquivalent: "")
        hist.state = historyOn ? .on : .off
        hist.representedObject = "historyOn"
        m.addItem(hist)
        let show = NSMenuItem(title: "Mostra la cronologia…", action: nil, keyEquivalent: "")
        show.representedObject = "historyShow"
        m.addItem(show)
        let clearH = NSMenuItem(title: "Cancella la cronologia", action: nil, keyEquivalent: "")
        clearH.representedObject = "historyClear"
        m.addItem(clearH)
        m.addItem(.separator())
        for s in HyperToolsWindow.shortcutChoices {
            let i = NSMenuItem(title: "Scorciatoia: " + s, action: nil, keyEquivalent: "")
            i.state = HyperToolsWindow.shortcut == s ? .on : .off
            i.representedObject = "sc:" + s
            m.addItem(i)
        }
        m.addItem(.separator())
        let screen = NSMenuItem(title: "Riporta la finestra al centro dello schermo", action: nil, keyEquivalent: "")
        screen.representedObject = "center"
        m.addItem(screen)
        for i in m.items { i.target = self; i.action = #selector(optionPicked) }
    }

    // MARK: Disposizione

    private func layout() {
        let b = content.bounds
        let W = b.width, H = b.height
        compact = W < 820
        let headerH: CGFloat = 54, footerH: CGFloat = 46
        let sideW: CGFloat = compact ? 0 : 210
        sidebar.isHidden = compact
        sidebar.frame = NSRect(x: 0, y: footerH, width: sideW, height: H - headerH - footerH)
        listScroll.frame = sidebar.bounds.insetBy(dx: 0, dy: 6)
        list.tableColumns.first?.width = listScroll.contentSize.width
        brand.frame = NSRect(x: 20, y: H - 38, width: 190, height: 24)
        compactPicker.isHidden = !compact
        let searchX: CGFloat = compact ? 200 : sideW + 20
        if compact { compactPicker.frame = NSRect(x: 196, y: H - 40, width: 170, height: 26) }
        search.frame = NSRect(x: compact ? 376 : searchX, y: H - 40, width: min(280, max(120, W - (compact ? 376 : searchX) - 150)), height: 24)
        onTop.frame = NSRect(x: W - 130, y: H - 38, width: 120, height: 20)
        headerRule.frame = NSRect(x: 0, y: H - headerH, width: W, height: 1)
        footerRule.frame = NSRect(x: 0, y: footerH, width: W, height: 1)

        let mx = sideW + 22
        let mw = W - mx - 18
        titleIcon.frame = NSRect(x: mx, y: H - headerH - 37, width: 28, height: 28)
        titleLabel.frame = NSRect(x: mx + 38, y: H - headerH - 38, width: mw - 178, height: 26)
        star.frame = NSRect(x: mx + 38 + min(titleLabel.attributedStringValue.size().width + 8, mw - 198), y: H - headerH - 32, width: 18, height: 18)
        resetButton.frame = NSRect(x: W - 18 - 70, y: H - headerH - 34, width: 70, height: 22)
        summaryLabel.frame = NSRect(x: mx, y: H - headerH - 74, width: mw, height: 34)

        let topY = H - headerH - 84
        let formW: CGFloat = compact ? min(mw, 360) : min(380, max(330, mw * 0.42))
        let narrow = mw - formW < 280
        if narrow {
            // finestra stretta: campi sopra, schema e risultati sotto
            let half = (topY - footerH - 10) / 2
            formScroll.frame = NSRect(x: mx, y: footerH + 10 + half, width: mw, height: half)
            let rx = mx, rw = mw
            resultsScroll.frame = NSRect(x: rx + rw * 0.5, y: footerH + 10, width: rw * 0.5, height: half - 6)
            drawing.frame = NSRect(x: rx, y: footerH + 10, width: rw * 0.5 - 8, height: half - 6)
        } else {
            formScroll.frame = NSRect(x: mx, y: footerH + 10, width: formW, height: topY - footerH - 10)
            let rx = mx + formW + 18, rw = W - rx - 18
            let dh = max(160, (topY - footerH - 10) * 0.56)
            drawing.frame = NSRect(x: rx, y: topY - dh, width: rw, height: dh)
            resultsScroll.frame = NSRect(x: rx, y: footerH + 10, width: rw, height: topY - dh - footerH - 18)
        }
        results.frame.size.width = resultsScroll.contentSize.width
        layoutForm()

        decimals.frame = NSRect(x: 16, y: 12, width: 118, height: 24)
        options.frame = NSRect(x: 140, y: 12, width: 96, height: 24)
        exportButton.frame = NSRect(x: W - 16 - 116, y: 8, width: 116, height: 30)
        var left = exportButton.frame.minX
        dxfButton.isHidden = !module.dxf
        if module.dxf { dxfButton.frame = NSRect(x: left - 70, y: 8, width: 66, height: 30); left -= 70 }
        actionButton.isHidden = module.action == nil
        if let a = module.action {
            actionButton.title = a.title
            actionButton.frame = NSRect(x: left - 140, y: 8, width: 136, height: 30); left -= 140
        }
        insertButton.frame = NSRect(x: left - 140, y: 8, width: 136, height: 30)
        copyButton.frame = NSRect(x: insertButton.frame.minX - 84, y: 8, width: 80, height: 30)
        status.frame = NSRect(x: 246, y: 15, width: max(40, copyButton.frame.minX - 256), height: 16)
    }

    private func applyTheme() {
        brand.attributedStringValue = {
            let s = NSMutableAttributedString(attributedString: Style.label("HYPER+", size: 13, color: Style.ink, spacing: 1.4, medium: true))
            s.append(Style.label("  /  TOOLS", size: 13, color: Style.accent, spacing: 1.4, medium: true))
            return s
        }()
        titleLabel.attributedStringValue = Style.label(module.title, size: 20, color: Style.ink, spacing: -0.2, medium: true)
        titleIcon.image = HTIcons.image(module, selected: true, size: 28)
        summaryLabel.attributedStringValue = Style.label(module.summary, size: 12, color: Style.muted, spacing: 0.1)
        status.textColor = Style.muted
        for r in rows { styleRow(r) }
        content.needsDisplay = true
        sidebar.needsDisplay = true
        drawing.needsDisplay = true
        list.reloadData()
        selectInList()
        renderResults()
    }

    @objc private func themeChanged() { applyTheme() }

    // MARK: Elenco degli strumenti

    private func reloadList() {
        var e: [Entry] = []
        let q = search.stringValue
        if !q.trimmingCharacters(in: .whitespaces).isEmpty {
            let found = HTCatalog.search(q)
            e.append(.header(found.isEmpty ? "NESSUN RISULTATO" : "RISULTATI"))
            e += found.map { Entry.module($0) }
        } else {
            let fav = favorites.compactMap { HTCatalog.module($0) }
            if !fav.isEmpty { e.append(.header("PREFERITI")); e += fav.map { Entry.module($0) } }
            if shownRecents == nil { shownRecents = recents }
            let rec = (shownRecents ?? []).compactMap { HTCatalog.module($0) }.filter { m in !fav.contains { $0.id == m.id } }
            if !rec.isEmpty { e.append(.header("RECENTI")); e += rec.map { Entry.module($0) } }
            for cat in HTCatalog.categories {
                e.append(.header(cat.uppercased()))
                e += HTCatalog.all.filter { $0.category == cat }.map { Entry.module($0) }
            }
        }
        entries = e
        list.reloadData()
        selectInList()
        compactPicker.removeAllItems()
        for m in HTCatalog.all {
            compactPicker.addItem(withTitle: m.title)
            compactPicker.lastItem?.representedObject = m.id
            compactPicker.lastItem?.image = HTIcons.image(m, selected: false, size: 16)
        }
        compactPicker.selectItem(withTitle: module.title)
    }

    private func selectInList() {
        if let i = entries.firstIndex(where: { if case .module(let m) = $0 { return m.id == module.id }; return false }) {
            list.selectRowIndexes(IndexSet(integer: i), byExtendingSelection: false)
        } else {
            list.deselectAll(nil)
        }
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return entries.count }

    func tableView(_ tableView: NSTableView, heightOfRow row: Int) -> CGFloat {
        if case .header = entries[row] { return row == 0 ? 26 : 34 }
        return 28
    }

    func tableView(_ tableView: NSTableView, shouldSelectRow row: Int) -> Bool {
        if case .header = entries[row] { return false }
        return true
    }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let v = NSTableCellView()
        let t = NSTextField(labelWithString: "")
        t.lineBreakMode = .byTruncatingTail
        switch entries[row] {
        case .header(let h):
            t.attributedStringValue = Style.label(h, size: 9.5, color: Style.muted, spacing: 1.2, medium: true)
            t.frame = NSRect(x: 18, y: 4, width: 180, height: 14)
        case .module(let m):
            let sel = m.id == module.id
            let icon = NSImageView(frame: NSRect(x: 14, y: 4, width: 20, height: 20))
            icon.image = HTIcons.image(m, selected: sel)
            icon.imageScaling = .scaleNone
            v.addSubview(icon)
            let s = NSMutableAttributedString(attributedString: Style.label(m.title, size: 13, color: sel ? Style.accent : Style.ink, spacing: 0, medium: sel))
            if favorites.contains(m.id) { s.append(Style.label("  ★", size: 9, color: Style.accent, spacing: 0)) }
            t.attributedStringValue = s
            t.frame = NSRect(x: 42, y: 5, width: 158, height: 18)
            v.setAccessibilityLabel(m.title)
        }
        v.addSubview(t)
        v.textField = t
        return v
    }

    func tableView(_ tableView: NSTableView, rowViewForRow row: Int) -> NSTableRowView? { return HTRowView() }

    func tableViewSelectionDidChange(_ notification: Notification) {
        let r = list.selectedRow
        guard r >= 0, r < entries.count, case .module(let m) = entries[r], m.id != module.id else { return }
        select(m, record: true)
    }

    @objc private func searchChanged() { reloadList() }

    func control(_ control: NSControl, textView: NSTextView, doCommandBy sel: Selector) -> Bool {
        guard control === search else { return false }
        if sel == #selector(NSResponder.insertNewline(_:)) {
            if let first = entries.compactMap({ e -> HTModule? in if case .module(let m) = e { return m }; return nil }).first {
                select(first, record: true)
                focusFirstField()
            }
            return true
        }
        if sel == #selector(NSResponder.moveDown(_:)) { panel.makeFirstResponder(list); return true }
        if sel == #selector(NSResponder.cancelOperation(_:)) { search.stringValue = ""; reloadList(); return true }
        return false
    }

    @objc private func compactPicked() {
        guard let id = compactPicker.selectedItem?.representedObject as? String, let m = HTCatalog.module(id) else { return }
        select(m, record: true)
    }

    // MARK: Scelta dello strumento

    private func select(_ m: HTModule, record: Bool) {
        saveValues()
        module = m
        defaults.set(m.id, forKey: "hp.tools.last")
        if record {
            var r = recents.filter { $0 != m.id }
            r.insert(m.id, at: 0)
            recents = r
        }
        loadValues()
        imageInfo = nil
        star.on = favorites.contains(m.id)
        buildForm()
        if m.id == "pixel" {
            drawing.onDropImage = { [weak self] u in self?.dropImage(u) }
        } else if m.id == "palette" {
            drawing.onDropImage = { [weak self] u in
                guard let s = self else { return }
                s.texts["files"] = u.path
                s.buildForm(); s.layout(); s.recompute()
            }
        } else {
            drawing.onDropImage = nil
        }
        drawing.placeholder = m.id == "pixel" ? "Trascina qui un'immagine per leggerne pixel e risoluzione"
            : (m.id == "palette" ? "Trascina qui un'immagine per vederne i colori principali" : "Lo schema compare quando i dati bastano")
        applyTheme()
        if record { list.reloadData(); selectInList() }   // evidenzia la scelta senza riordinare l'elenco
        layout()
        recompute()
    }

    private func focusFirstField() {
        if let t = rows.first(where: { $0.text != nil && !$0.label.isHidden })?.text { panel.makeFirstResponder(t) }
    }

    @objc private func toggleFavorite() {
        var f = favorites
        if f.contains(module.id) { f.removeAll { $0 == module.id } } else { f.append(module.id) }
        favorites = f
        star.on = f.contains(module.id)
        reloadList()
    }

    @objc private func toggleOnTop() {
        panel.isFloatingPanel = onTop.state == .on
        panel.level = onTop.state == .on ? .floating : .normal
        defaults.set(onTop.state == .on, forKey: "hp.tools.onTop")
    }

    @objc private func decimalsChanged() {
        HTFormat.precision = decimals.indexOfSelectedItem
        defaults.set(HTFormat.precision, forKey: "hp.tools.decimals")
        recompute()
    }

    @objc private func optionPicked(_ sender: Any?) {
        guard let item = (sender as? NSMenuItem) ?? options.selectedItem, let key = item.representedObject as? String else { return }
        switch key {
        case "remember": remember = !remember
        case "clear":
            recents = []
            for m in HTCatalog.all { defaults.removeObject(forKey: "hp.tools.values." + m.id) }
            refreshRecents()
            say("Recenti e valori ricordati cancellati")
        case "center": panel.center()
        case "historyOn": historyOn = !historyOn
        case "historyClear": defaults.removeObject(forKey: "hp.tools.history"); say("Cronologia cancellata")
        case "historyShow": showHistory()
        default:
            if key.hasPrefix("sc:") {
                HyperToolsWindow.shortcut = String(key.dropFirst(3))
                HTHotKey.register(HyperToolsWindow.shortcut) { HyperToolsWindow.show(fromConv: ChatWindowController.shared.visibleConvKey) }
            }
        }
        rebuildOptions()
    }

    // MARK: Valori

    private func loadValues() {
        texts = [:]; units = [:]; locks = []; order = []
        for f in module.fields {
            if let i = f.initial { texts[f.key] = i }
            switch f.kind {
            case .length, .slope: units[f.key] = f.unit
            case .choice(let c): texts[f.key] = f.initial.flatMap { c.contains($0) ? $0 : nil } ?? c.first ?? ""
            default: break
            }
        }
        guard remember, let saved = defaults.dictionary(forKey: "hp.tools.values." + module.id) as? [String: String] else { return }
        for (k, v) in saved {
            if k.hasPrefix("unit.") { units[String(k.dropFirst(5))] = v }
            else if k == "_locks" { locks = Set(v.split(separator: ",").map(String.init)) }
            else if k == "_order" { order = v.split(separator: ",").map(String.init) }
            else if module.field(k) != nil { texts[k] = v }
        }
    }

    private func saveValues() {
        guard remember, !rows.isEmpty else { return }
        var d: [String: String] = texts.filter { k, _ in module.field(k)?.kind != .files }   // i percorsi dei file non si ricordano
        for (k, u) in units { d["unit." + k] = u }
        d["_locks"] = locks.joined(separator: ",")
        d["_order"] = order.joined(separator: ",")
        defaults.set(d, forKey: "hp.tools.values." + module.id)
    }

    @objc private func resetFields() {
        defaults.removeObject(forKey: "hp.tools.values." + module.id)
        let r = remember
        remember = false
        loadValues()
        remember = r
        imageInfo = nil
        buildForm()
        layout()
        recompute()
    }

    // MARK: Campi

    private func visible(_ f: HTField) -> Bool {
        guard let w = f.visibleWhen else { return true }
        return w.values.contains(texts[w.key] ?? "")
    }

    private func buildForm() {
        formDoc.subviews.forEach { $0.removeFromSuperview() }
        rows = []
        for f in module.fields {
            let r = HTFieldRow(f)
            r.label.stringValue = f.label
            r.label.toolTip = f.help.isEmpty ? nil : f.help
            r.label.lineBreakMode = .byTruncatingTail
            formDoc.addSubview(r.label)
            switch f.kind {
            case .choice(let c):
                let p = NSPopUpButton(frame: .zero, pullsDown: false)
                p.addItems(withTitles: c)
                p.selectItem(withTitle: texts[f.key] ?? c.first ?? "")
                p.target = self
                p.action = #selector(choiceChanged(_:))
                p.identifier = NSUserInterfaceItemIdentifier(f.key)
                p.setAccessibilityLabel(f.label)
                r.choice = p
                formDoc.addSubview(p)
            case .lines, .files:
                let isFiles = f.kind == .files
                var example = ""
                if case .lines(let e) = f.kind { example = e }
                let sv = NSScrollView()
                sv.hasVerticalScroller = true
                sv.autohidesScrollers = true
                sv.borderType = .lineBorder
                sv.drawsBackground = false
                let tv = HTLinesTextView(frame: NSRect(x: 0, y: 0, width: 300, height: 80))
                tv.isRichText = false
                tv.isAutomaticQuoteSubstitutionEnabled = false
                tv.isAutomaticDashSubstitutionEnabled = false
                tv.isAutomaticTextReplacementEnabled = false
                tv.allowsUndo = true
                tv.drawsBackground = false
                tv.isVerticallyResizable = true
                tv.autoresizingMask = [.width]
                tv.textContainer?.widthTracksTextView = true
                tv.textContainerInset = NSSize(width: 2, height: 4)
                tv.string = texts[f.key] ?? (isFiles ? "" : "")
                tv.identifier = NSUserInterfaceItemIdentifier(f.key)
                tv.acceptsFiles = isFiles
                tv.delegate = self
                tv.setAccessibilityLabel(f.label)
                tv.toolTip = isFiles ? "Trascina qui i file; l'ordine delle righe è l'ordine di lavoro" : "Esempio:\n" + example
                tv.onChange = { [weak self, weak tv] in
                    guard let self = self, let tv = tv else { return }
                    self.texts[f.key] = tv.string
                    self.recompute()
                }
                sv.documentView = tv
                r.area = sv
                r.areaText = tv
                if !isFiles && (texts[f.key] ?? "").isEmpty { r.label.toolTip = "Esempio:\n" + example }
                formDoc.addSubview(sv)
            case .toggle:
                let b = NSButton(checkboxWithTitle: "", target: self, action: #selector(toggleChanged(_:)))
                b.identifier = NSUserInterfaceItemIdentifier(f.key)
                b.state = texts[f.key] == "1" ? .on : .off
                b.setAccessibilityLabel(f.label)
                r.toggle = b
                formDoc.addSubview(b)
            default:
                let t = NSTextField(string: texts[f.key] ?? "")
                t.isBordered = false
                t.drawsBackground = false
                t.focusRingType = .default
                t.delegate = self
                t.identifier = NSUserInterfaceItemIdentifier(f.key)
                t.alignment = .right
                t.setAccessibilityLabel(f.label)
                t.toolTip = f.help.isEmpty ? nil : f.help
                (t.cell as? NSTextFieldCell)?.usesSingleLineMode = true
                r.text = t
                formDoc.addSubview(t)
                formDoc.addSubview(r.rule)
                switch f.kind {
                case .length, .slope:
                    let u = NSPopUpButton(frame: .zero, pullsDown: false)
                    u.controlSize = .small
                    u.font = Style.font(11)
                    u.addItems(withTitles: f.kind == .slope ? ["%", "°"] : ["m", "cm", "mm"])
                    u.selectItem(withTitle: units[f.key] ?? f.unit)
                    u.target = self
                    u.action = #selector(unitChanged(_:))
                    u.identifier = NSUserInterfaceItemIdentifier(f.key)
                    u.setAccessibilityLabel("Unità di " + f.label)
                    r.unit = u
                    formDoc.addSubview(u)
                case .number(let un):
                    let l = NSTextField(labelWithString: un)
                    r.unitLabel = l
                    formDoc.addSubview(l)
                default: break
                }
                if !f.presets.isEmpty {
                    let p = NSPopUpButton(frame: .zero, pullsDown: true)
                    p.controlSize = .small
                    p.addItem(withTitle: "")
                    for pr in f.presets {
                        let parts = pr.components(separatedBy: "|")
                        p.addItem(withTitle: parts.count > 1 ? parts[1] + "  ·  " + parts[0] : pr)
                        p.lastItem?.representedObject = parts[0]
                    }
                    p.identifier = NSUserInterfaceItemIdentifier(f.key)
                    p.target = self
                    p.action = #selector(presetPicked(_:))
                    p.setAccessibilityLabel("Valori tipici di " + f.label)
                    (p.cell as? NSPopUpButtonCell)?.arrowPosition = .arrowAtCenter
                    r.presets = p
                    formDoc.addSubview(p)
                }
                if module.linked.contains(f.key) {
                    let l = HTIconButton(.lock, label: "Blocca " + f.label)
                    l.identifier = NSUserInterfaceItemIdentifier(f.key)
                    l.target = self
                    l.action = #selector(lockToggled(_:))
                    l.on = locks.contains(f.key)
                    r.lock = l
                    formDoc.addSubview(l)
                }
            }
            styleRow(r)
            rows.append(r)
        }
    }

    private func styleRow(_ r: HTFieldRow) {
        r.label.font = Style.font(12)
        r.label.textColor = Style.ink
        r.text?.font = Style.font(13.5, medium: true)
        r.text?.textColor = parseErrors[r.field.key] != nil ? Style.accent : Style.ink
        r.areaText?.font = Style.font(12)
        r.areaText?.textColor = Style.ink
        r.areaText?.insertionPointColor = Style.ink
        r.unitLabel?.font = Style.font(11)
        r.unitLabel?.textColor = Style.muted
        r.rule.needsDisplay = true
    }

    private func layoutForm() {
        let w = formScroll.contentSize.width
        var y: CGFloat = 4
        var section = ""
        formDoc.subviews.filter { ($0.identifier?.rawValue ?? "").hasPrefix("section.") }.forEach { $0.removeFromSuperview() }
        let fieldX = max(150, w - 210), fieldW: CGFloat = 92
        for r in rows {
            let vis = visible(r.field)
            for v in [r.label, r.text, r.unit, r.unitLabel, r.choice, r.toggle, r.lock, r.presets, r.rule, r.area] as [NSView?] { v?.isHidden = !vis }
            guard vis else { continue }
            if r.field.section != section && !r.field.section.isEmpty {
                section = r.field.section
                y += section.isEmpty ? 0 : 10
                let h = NSTextField(labelWithString: "")
                h.attributedStringValue = Style.label(section.uppercased(), size: 9.5, color: Style.muted, spacing: 1.1, medium: true)
                h.identifier = NSUserInterfaceItemIdentifier("section." + section)
                h.lineBreakMode = .byTruncatingTail
                h.frame = NSRect(x: 0, y: y, width: w - 8, height: 14)
                formDoc.addSubview(h)
                y += 20
            }
            var rowH: CGFloat = 30
            if let a = r.area {
                let h: CGFloat = r.field.kind == .files ? 74 : 86
                r.label.frame = NSRect(x: 0, y: y + 4, width: w - 8, height: 18)
                a.frame = NSRect(x: 0, y: y + 24, width: w - 8, height: h)
                rowH = h + 32
            } else if r.choice != nil || r.toggle != nil {
                r.label.frame = NSRect(x: 0, y: y + 6, width: fieldX - 60, height: 18)
                r.choice?.frame = NSRect(x: max(118, w - 236), y: y + 2, width: min(228, w - 118), height: 26)
                r.toggle?.frame = NSRect(x: fieldX, y: y + 5, width: 22, height: 20)
            } else {
                r.label.frame = NSRect(x: 0, y: y + 7, width: fieldX - 6, height: 18)
                r.text?.frame = NSRect(x: fieldX, y: y + 5, width: fieldW, height: 20)
                r.rule.frame = NSRect(x: fieldX, y: y + 26, width: fieldW, height: 1)
                r.unit?.frame = NSRect(x: fieldX + fieldW + 4, y: y + 4, width: 52, height: 22)
                r.unitLabel?.frame = NSRect(x: fieldX + fieldW + 8, y: y + 8, width: 48, height: 16)
                r.presets?.frame = NSRect(x: fieldX + fieldW + 54, y: y + 4, width: 22, height: 22)
                r.lock?.frame = NSRect(x: fieldX + fieldW + 60, y: y + 6, width: 18, height: 18)
                if r.presets != nil && r.unitLabel != nil { r.presets?.frame.origin.x = fieldX + fieldW + 40 }
            }
            y += rowH
        }
        formDoc.frame = NSRect(x: 0, y: 0, width: w, height: max(y + 10, formScroll.contentSize.height))
    }

    // MARK: Modifiche dell'utente

    func controlTextDidChange(_ obj: Notification) {
        guard let t = obj.object as? NSTextField, t !== search, let key = t.identifier?.rawValue else { return }
        texts[key] = t.stringValue
        edited(key)
        recompute()
    }

    /// Campi collegati (pendenza, dislivello, lunghezze): restano dati i bloccati e gli ultimi modificati,
    /// fino ai gradi di libertà del modulo; il più vecchio non bloccato torna incognita.
    private func edited(_ key: String) {
        guard module.linked.contains(key) else { return }
        order.removeAll { $0 == key }
        let filled = (texts[key] ?? "").trimmingCharacters(in: .whitespaces).isEmpty == false
        if filled { order.append(key) }
        let given = module.linked.filter { !(texts[$0] ?? "").trimmingCharacters(in: .whitespaces).isEmpty }
        var excess = given.count - module.dof
        guard excess > 0 else { return }
        let lockedCount = given.filter { locks.contains($0) }.count
        if lockedCount >= module.dof && !locks.contains(key) {
            say("Valori bloccati sufficienti: sblocca un lucchetto per usare questo dato")
        }
        let candidates = (order.filter { given.contains($0) } + given.filter { !order.contains($0) })
            .filter { !locks.contains($0) && $0 != key }
        for k in candidates where excess > 0 {
            texts[k] = ""
            rows.first { $0.field.key == k }?.text?.stringValue = ""
            order.removeAll { $0 == k }
            excess -= 1
        }
    }

    @objc private func lockToggled(_ sender: HTIconButton) {
        guard let key = sender.identifier?.rawValue else { return }
        if locks.contains(key) {
            locks.remove(key)
        } else {
            // bloccare un'incognita la trasforma in dato con il valore calcolato
            if (texts[key] ?? "").trimmingCharacters(in: .whitespaces).isEmpty, let v = output.computed[key], let f = module.field(key) {
                let s = fieldText(v, f)
                texts[key] = s
                rows.first { $0.field.key == key }?.text?.stringValue = s
                order.removeAll { $0 == key }
                order.append(key)
            }
            locks.insert(key)
        }
        sender.on = locks.contains(key)
        recompute()
    }

    @objc private func choiceChanged(_ sender: NSPopUpButton) {
        guard let key = sender.identifier?.rawValue, let v = sender.titleOfSelectedItem else { return }
        texts[key] = v
        if let auto = module.autofill?(key, v, texts) {
            for (k, s) in auto {
                texts[k] = s
                rows.first { $0.field.key == k }?.text?.stringValue = s
                if module.field(k)?.kind == .length { units[k] = "cm"; rows.first { $0.field.key == k }?.unit?.selectItem(withTitle: "cm") }
            }
        }
        layout()
        recompute()
    }

    @objc private func toggleChanged(_ sender: NSButton) {
        guard let key = sender.identifier?.rawValue else { return }
        texts[key] = sender.state == .on ? "1" : ""
        recompute()
    }

    @objc private func presetPicked(_ sender: NSPopUpButton) {
        guard let key = sender.identifier?.rawValue, let v = (sender.selectedItem?.representedObject as? String) ?? sender.titleOfSelectedItem, !v.isEmpty else { return }
        texts[key] = v
        rows.first { $0.field.key == key }?.text?.stringValue = v
        edited(key)
        recompute()
    }

    /// Cambiare unità converte il valore scritto (la misura resta la stessa).
    @objc private func unitChanged(_ sender: NSPopUpButton) {
        guard let key = sender.identifier?.rawValue, let f = module.field(key), let nu = sender.titleOfSelectedItem else { return }
        let old = units[key] ?? f.unit
        units[key] = nu
        let raw = (texts[key] ?? "").trimmingCharacters(in: .whitespaces)
        if !raw.isEmpty {
            switch f.kind {
            case .length:
                if case .value(let v) = HTNum.length(raw, factor: HTField.lengthFactor(old)) { texts[key] = trimmed(v / HTField.lengthFactor(nu)) }
            case .slope:
                if case .value(let a) = HTNum.slope(raw, percentDefault: old == "%") {
                    texts[key] = nu == "%" ? trimmed(100 * tan(a)) : trimmed(a * 180 / .pi)
                }
            default: break
            }
            rows.first { $0.field.key == key }?.text?.stringValue = texts[key] ?? ""
        }
        recompute()
    }

    private func trimmed(_ v: Double) -> String {
        var s = HTFormat.num(v, 6)
        while s.contains(",") && (s.hasSuffix("0") || s.hasSuffix(",")) { s.removeLast() }
        return s
    }

    private func fieldText(_ v: Double, _ f: HTField) -> String {
        switch f.kind {
        case .length: return HTFormat.num(v / HTField.lengthFactor(units[f.key] ?? f.unit))
        case .slope:
            let u = units[f.key] ?? f.unit
            if u == "%" { return abs(abs(v) - .pi / 2) < 1e-12 ? "∞" : HTFormat.num(100 * tan(v), max(2, HTFormat.precision)) }
            return HTFormat.num(v * 180 / .pi, max(2, HTFormat.precision))
        case .count: return String(Int(v.rounded()))
        case .number(let u): return u == "px" ? String(Int(v.rounded())) : HTFormat.num(v, 2)
        default: return ""
        }
    }

    // MARK: Calcolo

    private func recompute() {
        guard !refreshing else { return }
        refreshing = true
        defer { refreshing = false }
        var inp = HTInputs()
        parseErrors = [:]
        for f in module.fields where visible(f) {
            let raw = texts[f.key] ?? ""
            switch f.kind {
            case .choice: inp.choices[f.key] = raw
            case .toggle: inp.flags[f.key] = raw == "1"
            case .length:
                switch HTNum.length(raw, factor: HTField.lengthFactor(units[f.key] ?? f.unit)) {
                case .value(let v): inp.values[f.key] = v
                case .invalid(let m): parseErrors[f.key] = m
                case .empty: break
                }
            case .slope:
                switch HTNum.slope(raw, percentDefault: (units[f.key] ?? f.unit) == "%") {
                case .value(let v): inp.values[f.key] = v
                case .invalid(let m): parseErrors[f.key] = m
                case .empty: break
                }
            case .count:
                switch HTNum.parse(raw) {
                case .value(let v):
                    if v < 0 || v != v.rounded() { parseErrors[f.key] = "serve un numero intero" } else { inp.values[f.key] = v }
                case .invalid(let m): parseErrors[f.key] = m
                case .empty: break
                }
            case .number:
                switch HTNum.parse(raw) {
                case .value(let v): inp.values[f.key] = v
                case .invalid(let m): parseErrors[f.key] = m
                case .empty: break
                }
            case .lines, .files: inp.texts[f.key] = raw
            case .date:
                switch HTDates.parse(raw) {
                case .value(let v): inp.values[f.key] = v
                case .invalid(let m): parseErrors[f.key] = m
                case .empty: break
                }
            }
        }
        // nei campi collegati contano solo i dati attivi (bloccati + ultimi modificati)
        if !module.linked.isEmpty {
            let filled = module.linked.filter { inp.values[$0] != nil }
            if filled.count > module.dof {
                let lockedKeys = filled.filter { locks.contains($0) }
                // dal più recente; i campi mai modificati in questa sessione contano come i più vecchi
                let recent = order.reversed().filter { filled.contains($0) && !locks.contains($0) }
                    + filled.filter { !order.contains($0) && !locks.contains($0) }
                let active = lockedKeys.count >= module.dof ? lockedKeys : lockedKeys + Array(recent.prefix(module.dof - lockedKeys.count))
                for k in filled where !active.contains(k) { inp.values.removeValue(forKey: k) }
            }
        }
        output = module.solve(inp)
        for (k, m) in parseErrors { output.warnings.insert((module.field(k)?.label ?? k) + ": " + m, at: 0) }
        for r in rows { styleRow(r); updatePlaceholder(r) }
        drawing.drawings = output.error == nil ? output.drawings : []
        renderResults()
        let hasResult = output.hasResult && output.error == nil
        copyButton.isEnabled = hasResult
        insertButton.isEnabled = hasResult
        exportButton.isEnabled = hasResult
        dxfButton.isEnabled = hasResult && !output.drawings.isEmpty
        actionButton.isEnabled = output.error == nil && output.missing.isEmpty
    }

    private func updatePlaceholder(_ r: HTFieldRow) {
        guard let t = r.text else { return }
        let empty = (texts[r.field.key] ?? "").trimmingCharacters(in: .whitespaces).isEmpty
        if empty, let v = output.computed[r.field.key], output.error == nil {
            t.placeholderAttributedString = Style.label(fieldText(v, r.field), size: 13.5, color: Style.accent, spacing: 0, medium: true)
            t.setAccessibilityValueDescription("calcolato: " + fieldText(v, r.field))
        } else {
            t.placeholderAttributedString = Style.label(r.field.kind == .date ? "gg/mm/aaaa" : (r.field.help.isEmpty ? "—" : ""), size: 12, color: Style.faint, spacing: 0)
            t.setAccessibilityValueDescription(nil)
        }
    }

    // MARK: Risultati

    private func renderResults() {
        let o = output
        let s = NSMutableAttributedString()
        let tabs = NSMutableParagraphStyle()
        tabs.tabStops = [NSTextTab(textAlignment: .left, location: 190)]
        tabs.headIndent = 190
        tabs.paragraphSpacing = 3
        func section(_ t: String) {
            if s.length > 0 { s.append(NSAttributedString(string: "\n")) }
            s.append(Style.label(t.uppercased() + "\n", size: 9.5, color: Style.muted, spacing: 1.1, medium: true))
        }
        func row(_ l: String, _ v: String, hi: Bool, big: Bool) {
            let a = NSMutableAttributedString(attributedString: Style.label(l + "\t", size: 12, color: Style.muted, spacing: 0, paragraph: tabs))
            a.append(Style.label(v + "\n", size: big ? 15 : 12, color: hi ? Style.accent : Style.ink, spacing: 0, medium: big, paragraph: tabs))
            s.append(a)
        }
        if let i = imageInfo { s.append(Style.label("Immagine: " + i + "\n", size: 11, color: Style.muted, spacing: 0)) }
        if let e = o.error {
            s.append(Style.label("Non si può calcolare\n", size: 13, color: Style.accent, spacing: 0, medium: true))
            s.append(Style.label(e + "\n", size: 12, color: Style.ink, spacing: 0))
        }
        if !o.missing.isEmpty && o.error == nil {
            s.append(Style.label("Mancano: " + o.missing.joined(separator: "; ") + "\n", size: 12, color: Style.muted, spacing: 0))
        }
        if !o.warnings.isEmpty {
            for w in o.warnings { s.append(Style.label("⚠  " + w + "\n", size: 12, color: Style.accent, spacing: 0)) }
        }
        if o.error == nil && !o.results.isEmpty {
            section("Risultati")
            for r in o.results { row(r.label, r.value, hi: r.highlight, big: true) }
        }
        if o.error == nil && !o.details.isEmpty {
            section("Dettagli")
            for r in o.details { row(r.label, r.value, hi: r.highlight, big: false) }
        }
        if let t = o.table {
            section(t.title)
            let p = NSMutableParagraphStyle()
            p.tabStops = (1..<t.headers.count).map { NSTextTab(textAlignment: .left, location: CGFloat($0) * 64 + (($0 >= 6) ? 20 : 0)) }
            s.append(Style.label(t.headers.joined(separator: "\t") + "\n", size: 10, color: Style.muted, spacing: 0.2, medium: true, paragraph: p))
            for (i, r) in t.rows.enumerated() {
                let chosen = t.chosen == i
                let col = chosen ? Style.accent : (t.ok[i] ? Style.ink : Style.faint)
                let line = NSMutableAttributedString(attributedString: Style.label((chosen ? "▸ " : "") + r.joined(separator: "\t") + "\n", size: 11, color: col, spacing: 0, medium: chosen, paragraph: p))
                if t.applyKey != nil, i < t.applyValues.count, !chosen {
                    line.addAttribute(.link, value: "htapply:\(i)", range: NSRange(location: 0, length: max(0, line.length - 1)))
                    line.addAttribute(.toolTip, value: "Clic: usa questa combinazione", range: NSRange(location: 0, length: max(0, line.length - 1)))
                }
                s.append(line)
            }
            if t.applyKey != nil { s.append(Style.label("Clic su una riga per provarla.\n", size: 10, color: Style.faint, spacing: 0)) }
        }
        if o.error == nil && !o.formulas.isEmpty {
            section("Formule")
            for f in o.formulas { s.append(Style.label(f + "\n", size: 11, color: Style.ink, spacing: 0)) }
        }
        if o.error == nil && !o.assumptions.isEmpty {
            section("Assunzioni")
            for a in o.assumptions { s.append(Style.label("· " + a + "\n", size: 11, color: Style.muted, spacing: 0)) }
        }
        if s.length == 0 { s.append(Style.label("Scrivi i dati che conosci: il resto si calcola.", size: 12, color: Style.faint, spacing: 0)) }
        results.textStorage?.setAttributedString(s)
        results.linkTextAttributes = [.cursor: NSCursor.pointingHand]
    }

    func textView(_ textView: NSTextView, clickedOnLink link: Any, at charIndex: Int) -> Bool {
        guard textView === results, let l = link as? String, l.hasPrefix("htapply:"), let i = Int(l.dropFirst(8)),
              let t = output.table, let key = t.applyKey, i < t.applyValues.count else { return false }
        texts[key] = t.applyValues[i]
        rows.first { $0.field.key == key }?.text?.stringValue = t.applyValues[i]
        recompute()
        return true
    }

    func textDidChange(_ notification: Notification) {
        guard let tv = notification.object as? HTLinesTextView, let key = tv.identifier?.rawValue else { return }
        texts[key] = tv.string
        recompute()
    }

    // MARK: Copia, chat, PDF

    private func inputSummary() -> [(String, String)] {
        var out: [(String, String)] = []
        for f in module.fields where visible(f) {
            let raw = (texts[f.key] ?? "").trimmingCharacters(in: .whitespaces)
            guard !raw.isEmpty else { continue }
            switch f.kind {
            case .choice: out.append((f.label, raw))
            case .toggle: if raw == "1" { out.append((f.label, "sì")) }
            case .length:
                let u = units[f.key] ?? f.unit
                out.append((f.label, raw + (raw.lowercased().hasSuffix("m") ? "" : " " + u)))
            case .slope:
                let u = units[f.key] ?? f.unit
                out.append((f.label, raw + (raw.hasSuffix("%") || raw.hasSuffix("°") ? "" : u) + (locks.contains(f.key) ? " (bloccato)" : "")))
            case .number(let u): out.append((f.label, raw + (u.isEmpty ? "" : " " + u)))
            case .count, .date: out.append((f.label, raw))
            case .lines: out.append((f.label, raw.components(separatedBy: .newlines).filter { !$0.isEmpty }.joined(separator: " | ")))
            case .files: out.append((f.label, raw.components(separatedBy: .newlines).filter { !$0.isEmpty }.map { ($0 as NSString).lastPathComponent }.joined(separator: ", ")))
            }
        }
        return out
    }

    private func reportText() -> String { return HTReport.text(module: module, inputs: inputSummary(), output: output) }

    @objc private func copyResult() {
        guard output.hasResult else { return }
        let pb = NSPasteboard.general
        pb.clearContents()
        pb.setString(reportText(), forType: .string)
        say("Copiato negli appunti")
        logHistory()
    }

    @objc private func insertResult() {
        guard output.hasResult else { return }
        let chat = ChatWindowController.shared
        let text = reportText()
        guard let now = chat.visibleConvKey else {
            copyResult()
            say("La chat non è aperta: il risultato è negli appunti")
            return
        }
        if let o = originConv, o != now {
            let a = NSAlert()
            a.messageText = "La conversazione aperta è cambiata"
            a.informativeText = "Hai aperto gli strumenti da un'altra conversazione. Adesso è aperta «" + chat.visibleConvTitle + "»."
            a.addButton(withTitle: "Inserisci in «" + String(chat.visibleConvTitle.prefix(30)) + "»")
            a.addButton(withTitle: "Copia negli appunti")
            a.addButton(withTitle: "Annulla")
            let r = a.runModal()
            if r == .alertSecondButtonReturn { copyResult(); return }
            guard r == .alertFirstButtonReturn else { return }
        }
        originConv = now
        chat.insertIntoDraft(text)
        logHistory()
        say("Inserito nella bozza di «" + chat.visibleConvTitle + "»: non è stato inviato")
    }

    @objc private func exportPDF() {
        guard output.hasResult else { return }
        let df = DateFormatter()
        df.dateFormat = "yyyy-MM-dd"
        let s = NSSavePanel()
        s.allowedFileTypes = ["pdf"]
        s.nameFieldStringValue = AppCore.safeFileName("Hyper+ Tools " + module.title + " " + df.string(from: Date()) + ".pdf")
        s.beginSheetModal(for: panel) { [weak self] resp in
            guard resp == .OK, let u = s.url, let self = self else { return }
            if HTExport.writePDF(module: self.module, inputs: self.inputSummary(), output: self.output, to: u) {
                self.say("PDF salvato: " + u.lastPathComponent)
                self.logHistory()
            } else {
                self.core.alert("Non riesco a salvare il PDF in quella posizione.")
            }
        }
    }

    @objc private func exportDXF() {
        guard output.hasResult, !output.drawings.isEmpty else { return }
        let s = NSSavePanel()
        s.allowedFileTypes = ["dxf"]
        s.nameFieldStringValue = AppCore.safeFileName("Hyper+ Tools " + module.title + ".dxf")
        let dxf = HTDXF.write(output.drawings, title: module.title)
        s.beginSheetModal(for: panel) { [weak self] resp in
            guard resp == .OK, let u = s.url, let self = self else { return }
            if let e = HTFileTools.safeWrite(to: u, { (try? dxf.data(using: .windowsCP1252, allowLossyConversion: true)?.write(to: $0)) != nil }) {
                self.core.alert(e)
            } else {
                self.say("DXF salvato: " + u.lastPathComponent + " (metri, 1:1)")
                self.logHistory()
            }
        }
    }

    @objc private func runAction() {
        guard let a = module.action else { return }
        var inp = HTInputs()
        for f in module.fields where visible(f) {
            let raw = texts[f.key] ?? ""
            switch f.kind {
            case .choice: inp.choices[f.key] = raw
            case .toggle: inp.flags[f.key] = raw == "1"
            case .lines, .files: inp.texts[f.key] = raw
            default: if let v = HTNum.parse(raw).value { inp.values[f.key] = v }
            }
        }
        actionButton.isEnabled = false
        a.perform(inp) { [weak self] msg in
            DispatchQueue.main.async {
                self?.actionButton.isEnabled = true
                self?.say(msg)
            }
        }
    }

    /// Cronologia locale: strumento, data e primo risultato. Niente dati dei campi a più righe né percorsi.
    private func logHistory() {
        guard historyOn, let first = output.results.first else { return }
        let df = DateFormatter()
        df.dateFormat = "dd/MM/yyyy HH:mm"
        var h = defaults.stringArray(forKey: "hp.tools.history") ?? []
        h.insert(df.string(from: Date()) + "  ·  " + module.title + "  ·  " + first.label + ": " + first.value, at: 0)
        defaults.set(Array(h.prefix(historyLimit)), forKey: "hp.tools.history")
    }

    private func showHistory() {
        let h = defaults.stringArray(forKey: "hp.tools.history") ?? []
        let a = NSAlert()
        a.messageText = "Cronologia di Hyper+ Tools"
        a.informativeText = h.isEmpty ? "Vuota." : h.prefix(30).joined(separator: "\n")
        a.addButton(withTitle: "Chiudi")
        a.addButton(withTitle: "Cancella")
        if a.runModal() == .alertSecondButtonReturn { defaults.removeObject(forKey: "hp.tools.history") }
    }

    private func say(_ t: String) {
        status.stringValue = t
        DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in
            if self?.status.stringValue == t { self?.status.stringValue = "" }
        }
    }

    // MARK: Immagine trascinata (pixel)

    private func dropImage(_ u: URL) {
        guard let info = HTImageInfo.read(u) else { say("Non è un'immagine leggibile"); return }
        imageInfo = info.text
        texts["wpx"] = String(info.px.0)
        texts["hpx"] = String(info.px.1)
        if let r = info.ppi {
            texts["ppi"] = HTFormat.num(min(r.0, r.1), 0)
            texts["modo"] = HTCatalog.pixelModes[1]
        }
        buildForm()
        layout()
        recompute()
    }

    // MARK: Tastiera

    private func keyEquivalent(_ e: NSEvent) -> Bool {
        let f = e.modifierFlags.intersection(.deviceIndependentFlagsMask)
        if f == .command, e.charactersIgnoringModifiers == "f" { panel.makeFirstResponder(search); return true }
        if f == .command, e.charactersIgnoringModifiers == "w" { panel.performClose(nil); return true }
        return false
    }
}

/// Riga dell'elenco: selezione con filetto vermiglio a sinistra, senza riempimenti.
final class HTRowView: NSTableRowView {
    override func drawSelection(in dirtyRect: NSRect) {
        Style.accent.setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 4, width: 2.5, height: bounds.height - 8))
        Style.ink.withAlphaComponent(0.05).setFill()
        NSBezierPath.fill(bounds)
    }
    override func drawBackground(in dirtyRect: NSRect) {}
}
