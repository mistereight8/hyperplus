import Cocoa
import Quartz

/// Contenuto della finestra: accetta file trascinati e segue il tema chiaro/scuro.
final class DropView: NSView {
    // Peek: questa vista fa da "controllore" del pannello Quick Look
    override func acceptsPreviewPanelControl(_ panel: QLPreviewPanel!) -> Bool { return true }
    override func beginPreviewPanelControl(_ panel: QLPreviewPanel!) {
        panel.dataSource = PeekController.shared
        panel.delegate = PeekController.shared
    }
    override func endPreviewPanelControl(_ panel: QLPreviewPanel!) {
        panel.dataSource = nil
        panel.delegate = nil
    }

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
        Epoca.drawBackground(in: bounds, sidebar: NSRect(x: 0, y: 0, width: sidebarWidth, height: bounds.height))
        if Style.rainbow {
            NSGradient(colors: Style.rainbowColors.map { $0.withAlphaComponent(0.22) })?
                .draw(in: NSRect(x: 0, y: 0, width: sidebarWidth, height: bounds.height), angle: 90)
            NSGradient(colors: Style.rainbowColors)?.draw(in: NSRect(x: 0, y: 0, width: bounds.width, height: 4), angle: 0)
        }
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
    private let sideW: CGFloat = 236
    private let headH: CGFloat = 104       // testata della conversazione
    private let composerH: CGFloat = 66    // zona di scrittura
    /// Corpo del testo dei messaggi e rientro dopo la colonna degli orari.
    static let corpo: CGFloat = 14.5
    static let rientro: CGFloat = 78

    private let logoView = NSImageView()
    private let wordmark = NSTextField(labelWithString: "")
    private let myMeta = NSTextField(labelWithString: "")
    private let sideDoc = FlippedView(frame: .zero)
    private var sideScroll: NSScrollView!

    private var callButton: IconTextButton?
    private var internoButton: IconTextButton?
    private var talkButton: HoldTextButton?
    private var addButton: IconTextButton?
    private var folderButton: IconTextButton?
    private var decButton: IconTextButton?
    private var atEnd = true, midY: CGFloat = 0
    private let search = NSSearchField()
    private var query = ""
    private let titleLabel = NSTextField(labelWithString: "")
    private let metaLabel = NSTextField(labelWithString: "")
    private let pinBar = NSTextField(labelWithString: "")      // messaggi fissati, sopra i messaggi
    private var transcriptScroll: NSScrollView?
    private var pinIndex = 0
    private let transcript = TavolaTextView()
    private let input = NSTextField()

    private var current = ConvRef.all {
        willSet { if newValue != current { stashDraft() } }
        didSet { if oldValue != current { restoreDraft() } }
    }
    private var sendButton: SendButton?
    // Live Message: superficie sopra il campo di scrittura
    private var livePanel: NSView?
    private var liveBoard: BoardView?
    private var liveQuote: (id: String, text: String)?
    private let aurora = AuroraView(frame: .zero)
    private var threadRoot: String? {   // vista thread: id del messaggio iniziale
        willSet { if newValue != threadRoot { stashDraft() } }
        didSet {
            if oldValue != threadRoot {
                restoreDraft()
                // letture: valgono per la vista aperta (chat principale o thread), non per tutta la cronologia (punto 18)
                core.visibleThread = threadRoot
                if core.visibleConvKey == current.key { core.markRead(current) }
            }
        }
    }
    private var revealed = Set<String>()   // messaggi con spoiler già scoperti (solo su questo Mac, fino alla chiusura)
    private var pendingQuote: (id: String, text: String, author: String)?   // risposta a una frase
    private let quoteBar = NSTextField(labelWithString: "")
    private var quoteShown = false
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
        transcript.postsFrameChangedNotifications = true
        NotificationCenter.default.addObserver(self, selector: #selector(pageGrew), name: NSView.frameDidChangeNotification, object: transcript)
        NotificationCenter.default.addObserver(self, selector: #selector(festaChanged), name: .festaChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(transfersChanged), name: .transfersChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(changedSoon), name: .decisioniChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(changedSoon), name: .votazioniChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(changedSoon), name: .reviewChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(rocketArrived(_:)), name: .rocketArrived, object: nil)
        SidebarRow.onShake = { [weak self] in self?.shakeWindow() }
        // quarta parete: clic (bussate) sul bordo destro della finestra
        NSEvent.addLocalMonitorForEvents(matching: .leftMouseDown) { [weak self] e in
            guard let self = self, e.window === self.window else { return e }
            let p = self.content.convert(e.locationInWindow, from: nil)
            if p.x > self.content.bounds.width - 8 && p.y > 100 { QuartaParete.shared.knock(at: p, in: self.content) }
            return e
        }
        NotificationCenter.default.addObserver(self, selector: #selector(typingChanged), name: .typingChanged, object: nil)
        // ⌘F: cerca nella conversazione
        NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] e in
            // barra spaziatrice con il campo vuoto: Peek
            if let self = self, self.window.isKeyWindow, e.keyCode == 49,
               e.modifierFlags.intersection([.command, .option, .control, .shift]).isEmpty,
               self.input.stringValue.isEmpty, !(self.window.firstResponder is NSSearchField),
               (self.window.firstResponder as? NSText)?.delegate !== self.search {
                self.peek(from: nil)
                return nil
            }
            // ⌘⌥⇧E: gomma magica
            if let self = self, self.window.isKeyWindow, e.keyCode == 14,
               e.modifierFlags.intersection(.deviceIndependentFlagsMask).isSuperset(of: [.command, .option, .shift]) {
                EraserOverlay.toggle(on: self.content)
                return nil
            }
            guard let self = self, self.window.isKeyWindow, e.modifierFlags.contains(.command),
                  e.charactersIgnoringModifiers?.lowercased() == "f" else { return e }
            self.window.makeFirstResponder(self.search)
            return nil
        }
        reload()
    }

    // MARK: - Costruzione

    private func build() {
        let W: CGFloat = 1040
        let H: CGFloat = 700
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                         backing: .buffered, defer: false)
        w.title = "Hyper+"
        w.titleVisibility = .hidden
        w.titlebarAppearsTransparent = true
        w.isMovableByWindowBackground = true
        w.isReleasedWhenClosed = false
        w.minSize = NSSize(width: 700, height: 440)
        w.delegate = self
        w.center()
        window = w

        let c = DropView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.sidebarWidth = sideW
        c.autoresizingMask = [.width, .height]
        c.onDrop = { [weak self] urls in
            guard let self = self else { return }
            self.core.sendFiles(urls, to: self.current, replyTo: self.threadRoot)
        }
        c.onAppearanceChange = { [weak self] in
            self?.updateLogo()
            self?.render()
        }
        w.contentView = c
        content = c

        // --- Colonna sinistra ---
        logoView.frame = NSRect(x: 20, y: 50, width: sideW - 40, height: 19)
        logoView.imageScaling = .scaleProportionallyDown
        logoView.imageAlignment = .alignLeft
        logoView.autoresizingMask = [.maxYMargin]
        c.addSubview(logoView)

        wordmark.frame = NSRect(x: 20, y: 48, width: sideW - 40, height: 24)
        wordmark.attributedStringValue = NSAttributedString(string: "Hyper+", attributes: [
            .font: Style.bold(19), .kern: -0.4, .foregroundColor: Style.sideInk])
        wordmark.autoresizingMask = [.maxYMargin]
        c.addSubview(wordmark)

        myMeta.frame = NSRect(x: 20, y: 84, width: sideW - 40, height: 15)
        myMeta.autoresizingMask = [.maxYMargin]
        myMeta.lineBreakMode = .byTruncatingTail
        c.addSubview(myMeta)

        let logoClick = ElasticArea(frame: NSRect(x: 20, y: 42, width: sideW - 40, height: 34))
        logoClick.autoresizingMask = [.maxYMargin]
        logoClick.targets = [logoView, wordmark]
        logoClick.onClick = { [weak self] in self?.logoClicked() }
        c.addSubview(logoClick)

        let sideTop: CGFloat = 114
        let sideBottom: CGFloat = 52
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

        let footLine = InkRule(frame: NSRect(x: 0, y: H - sideBottom, width: sideW, height: 1))
        footLine.side = true
        footLine.autoresizingMask = [.minYMargin]
        c.addSubview(footLine)

        let newGroup = TextButton("+  Nuovo gruppo", size: 12.5, frame: NSRect(x: 20, y: H - sideBottom + 13, width: sideW - 40, height: 26))
        newGroup.onDark = true
        newGroup.autoresizingMask = [.minYMargin]
        newGroup.onClick = { [weak self] in self?.newGroup() }
        c.addSubview(newGroup)

        // --- Intestazione conversazione ---
        let x0 = sideW
        let mainW = W - x0
        titleLabel.frame = NSRect(x: x0 + 28, y: 26, width: mainW - 56, height: 40)
        titleLabel.lineBreakMode = .byTruncatingTail
        titleLabel.autoresizingMask = [.maxYMargin]
        c.addSubview(titleLabel)

        metaLabel.frame = NSRect(x: x0 + 30, y: 70, width: mainW - 60, height: 16)
        metaLabel.lineBreakMode = .byTruncatingTail
        metaLabel.autoresizingMask = [.maxYMargin]
        c.addSubview(metaLabel)

        // cerca: solo un filo sotto, come un campo da compilare
        search.frame = NSRect(x: W - 28 - 176, y: 56, width: 176, height: 24)
        search.placeholderString = "Cerca"
        (search.cell as? NSSearchFieldCell)?.isBezeled = false
        (search.cell as? NSSearchFieldCell)?.isBordered = false
        search.drawsBackground = false
        search.focusRingType = .none
        search.font = Style.font(13)
        search.sendsSearchStringImmediately = true
        search.delegate = self
        search.target = self
        search.action = #selector(searchChanged)
        search.autoresizingMask = [.minXMargin, .maxYMargin]
        search.setAccessibilityLabel("Cerca nella chat")
        c.addSubview(search)
        let searchLine = InkRule(frame: NSRect(x: W - 28 - 176, y: 82, width: 176, height: 1))
        searchLine.autoresizingMask = [.minXMargin, .maxYMargin]
        c.addSubview(searchLine)

        let folder = IconTextButton(.folder, "", size: 18, frame: NSRect(x: W - 250, y: 57, width: 24, height: 24))
        folder.autoresizingMask = [.minXMargin, .maxYMargin]
        folder.toolTip = "Cartella dei file ricevuti"
        folder.setAccessibilityLabel("Cartella ricevuti")
        folder.onClick = { [weak self] in self?.openReceived() }
        c.addSubview(folder)
        folderButton = folder

        // interno telefonico della persona (dalla pianta dello studio): clic per copiarlo
        let intB = IconTextButton(.phone, "", size: 12, frame: NSRect(x: W - 537, y: 57, width: 84, height: 24))
        intB.autoresizingMask = [.minXMargin, .maxYMargin]
        intB.isHidden = true
        intB.toolTip = "Interno telefonico: clic per copiarlo"
        intB.onClick = { [weak self, weak intB] in
            guard let self = self, self.current.kind == .direct else { return }
            let n = Pianta.interno(self.current.id)
            guard !n.isEmpty else { return }
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(n, forType: .string)
            intB?.text = "copiato"
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { intB?.text = n }
        }
        c.addSubview(intB)
        internoButton = intB

        let call = IconTextButton(.bell, "", size: 18, frame: NSRect(x: W - 229, y: 57, width: 24, height: 24))
        call.autoresizingMask = [.minXMargin, .maxYMargin]
        call.toolTip = "Chiama: fa suonare il suo Mac"
        call.setAccessibilityLabel("Chiama")
        call.onClick = { [weak self] in
            guard let self = self else { return }
            self.core.ring(self.current)
        }
        c.addSubview(call)
        callButton = call

        // interfono: tieni premuto e la voce esce dal Mac del collega (o dei colleghi del gruppo)
        let talk = HoldTextButton("", active: "Parla…", size: 18, frame: NSRect(x: W - 322, y: 57, width: 24, height: 24))
        talk.icon = .mic
        talk.autoresizingMask = [.minXMargin, .maxYMargin]
        talk.toolTip = "Tieni premuto e parla: ti sente dal suo Mac"
        talk.setAccessibilityLabel("Interfono, tieni premuto per parlare")
        talk.onDown = { [weak self, weak talk] in
            guard let self = self else { return }
            Interfono.shared.onLevel = { l in talk?.level = l }
            Interfono.shared.begin(.intercom, to: Interfono.shared.targets(for: self.current))
        }
        talk.onUp = { Interfono.shared.end() }
        c.addSubview(talk)
        talkButton = talk

        let dec = IconTextButton(.scales, "", size: 18, frame: NSRect(x: W - 429, y: 57, width: 24, height: 24))
        dec.autoresizingMask = [.minXMargin, .maxYMargin]
        dec.toolTip = "Registro delle decisioni di questa conversazione"
        dec.setAccessibilityLabel("Decisioni")
        dec.onClick = { [weak self] in
            guard let self = self else { return }
            DecisioniWindowController.shared.show(convKey: self.current.key)
        }
        c.addSubview(dec)
        decButton = dec

        let addP = IconTextButton(.person, "", size: 18, frame: NSRect(x: W - 324, y: 57, width: 24, height: 24))
        addP.autoresizingMask = [.minXMargin, .maxYMargin]
        addP.toolTip = "Aggiungi una persona"
        addP.setAccessibilityLabel("Aggiungi una persona")
        addP.onClick = { [weak self] in self?.addPeople() }
        c.addSubview(addP)
        addButton = addP

        let headLine = RuleView(frame: NSRect(x: x0, y: headH - 1, width: mainW, height: 1))
        headLine.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(headLine)

        // --- Messaggi ---
        let ts = NSScrollView(frame: NSRect(x: x0, y: headH, width: mainW, height: H - headH - composerH))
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
        transcript.textContainerInset = NSSize(width: 24, height: 20)
        transcript.drawsBackground = false
        transcript.isEditable = false
        transcript.isSelectable = true
        transcript.delegate = self
        transcript.linkTextAttributes = [.foregroundColor: Style.ink, .cursor: NSCursor.pointingHand]
        transcript.unregisterDraggedTypes()
        ts.documentView = transcript
        c.addSubview(ts)
        transcriptScroll = ts
        aurora.frame = ts.frame
        aurora.autoresizingMask = [.width, .height]
        c.addSubview(aurora, positioned: .below, relativeTo: ts)

        // barra dei messaggi fissati (compare solo se ce ne sono): clic = vai al messaggio
        pinBar.frame = NSRect(x: x0 + 30, y: headH + 7, width: mainW - 60, height: 18)
        pinBar.lineBreakMode = .byTruncatingTail
        pinBar.autoresizingMask = [.width, .maxYMargin]
        pinBar.isHidden = true
        pinBar.addGestureRecognizer(NSClickGestureRecognizer(target: self, action: #selector(pinBarClicked)))
        c.addSubview(pinBar)

        // frase a cui si sta rispondendo (sopra il campo di scrittura): clic = togli
        quoteBar.frame = NSRect(x: x0 + 30, y: H - composerH - 25, width: mainW - 60, height: 18)
        quoteBar.lineBreakMode = .byTruncatingTail
        quoteBar.autoresizingMask = [.width, .minYMargin]
        quoteBar.isHidden = true
        quoteBar.toolTip = "Clic per togliere la citazione"
        quoteBar.addGestureRecognizer(NSClickGestureRecognizer(target: self, action: #selector(clearQuote)))
        c.addSubview(quoteBar)

        // --- Scrittura ---
        let compLine = InkRule(frame: NSRect(x: x0, y: H - composerH, width: mainW, height: 2))
        compLine.autoresizingMask = [.width, .minYMargin]
        c.addSubview(compLine)

        let plus = TextButton("+", size: 26, frame: NSRect(x: x0 + 30, y: H - composerH + 17, width: 26, height: 34))
        plus.autoresizingMask = [.minYMargin]
        plus.onClick = { [weak self] in self?.plusMenu() }
        c.addSubview(plus)

        input.frame = NSRect(x: x0 + 70, y: H - composerH + 23, width: mainW - 70 - 170, height: 24)
        input.isBordered = false
        input.drawsBackground = false
        input.focusRingType = .none
        input.font = Style.font(ChatWindowController.corpo)
        input.textColor = Style.ink
        input.target = self
        input.action = #selector(sendText)
        input.delegate = self
        input.autoresizingMask = [.width, .minYMargin]
        c.addSubview(input)

        // Hyper+ Tools: strumenti di calcolo, il risultato si inserisce nella bozza (mai inviato da solo)
        let tools = GlyphButton(.tools, frame: NSRect(x: W - 148, y: H - composerH + 20, width: 28, height: 28))
        tools.autoresizingMask = [.minXMargin, .minYMargin]
        tools.toolTip = "Hyper+ Tools: scale, rampe, tetti, sottotetti, pixel…"
        tools.setAccessibilityRole(.button)
        tools.setAccessibilityLabel("Hyper+ Tools")
        tools.onClick = { [weak self] in HyperToolsWindow.show(fromConv: self?.current.key) }
        c.addSubview(tools)

        let later = GlyphButton(.clock, frame: NSRect(x: W - 108, y: H - composerH + 20, width: 28, height: 28))
        later.autoresizingMask = [.minXMargin, .minYMargin]
        later.toolTip = "Programma l'invio del messaggio"
        later.setAccessibilityLabel("Programma l'invio")
        later.onClick = { [weak self] in self?.scheduleCurrentText() }
        c.addSubview(later)

        let send = SendButton(frame: NSRect(x: W - composerH, y: H - composerH, width: composerH, height: composerH))
        send.autoresizingMask = [.minXMargin, .minYMargin]
        send.onClick = { [weak self] in self?.sendText() }
        send.onLongPress = { [weak self] in self?.sendRocket() }
        send.toolTip = "Invia  ·  tieni premuto 5 secondi per lanciarlo come un razzo"
        sendButton = send
        c.addSubview(send)

        updateLogo()
        w.restoreFrame("HyperplusChat")   // dopo i contenuti: così si ridimensionano con la finestra
    }

    // Easter egg: 5 clic rapidi sul logo = modalità cianografia
    private var logoClicks: [Date] = []

    // 0 normale · 1 multicolore · 2 di nuovo normale · 3 logo-cacchina (poi un clic: normale + modalità colore)
    private var logoStage = 0
    private var poopLogo = false
    private var logoTimer: Timer?

    private func logoClicked() {
        let now = Date()
        logoClicks = logoClicks.filter { now.timeIntervalSince($0) < 3 } + [now]
        // si decide quando i clic si fermano (così 7 clic non fanno scattare prima i 5 della cianografia)
        logoTimer?.invalidate()
        logoTimer = Timer.scheduledTimer(withTimeInterval: 0.6, repeats: false) { [weak self] _ in self?.logoSequence() }
    }

    private func logoSequence() {
        let n = logoClicks.count
        logoClicks = []
        if n >= 7 {
            if logoStage == 2 {
                logoStage = 3
                poopLogo = true
                Style.rainbow = false
                if core.soundsOn { NSSound(named: "Frog")?.play() }
            } else {
                logoStage = 1
                Style.rainbow = true
                Style.blueprint = false
                if core.soundsOn { NSSound(named: "Glass")?.play() }
            }
            applyTheme()
            return
        }
        if logoStage == 1 {           // un clic: torna normale
            logoStage = 2
            Style.rainbow = false
            applyTheme()
            return
        }
        if logoStage == 3 {           // un clic: logo normale e modalità colore sbloccata
            logoStage = 0
            poopLogo = false
            let first = !Style.colorModeUnlocked
            Style.colorModeUnlocked = true
            Style.colorMode = true
            if core.soundsOn { NSSound(named: "Hero")?.play() }
            applyTheme()
            if first { core.alert("Hai sbloccato la modalità colore: nomi e messaggi nel colore di ogni persona.\nLa trovi nel menu del + accanto al campo di scrittura.") }
            return
        }
        guard n >= 5 else { return }
        Style.blueprint.toggle()
        Style.rainbow = false
        NSSound(named: "Morse")?.play()
        applyTheme()
    }

    // MARK: Hyper+ Tools

    /// Conversazione aperta adesso (nil se la finestra della chat non è visibile).
    var visibleConvKey: String? { return window?.isVisible == true ? current.key : nil }
    var visibleConvTitle: String { return core.title(current) }

    /// Aggiunge il testo in fondo alla bozza, senza cancellare quello che c'è e senza inviare.
    func insertIntoDraft(_ text: String) {
        let old = input.stringValue
        input.stringValue = old.isEmpty ? text : old + (old.hasSuffix(" ") || old.hasSuffix("\n") ? "" : "\n") + text
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(input)
        input.currentEditor()?.moveToEndOfDocument(nil)
    }

    @objc private func festaChanged() { applyTheme() }

    private func applyTheme() {
        NotificationCenter.default.post(name: .hyperStyleChanged, object: nil)
        input.textColor = Style.ink
        input.font = Style.font(ChatWindowController.corpo)
        content.needsDisplay = true
        content.subviews.forEach { $0.needsDisplay = true }
        reload()
    }

    private func updateLogo() {
        wordmark.attributedStringValue = NSAttributedString(string: "Hyper+", attributes: [
            .font: Style.bold(19), .kern: -0.4, .foregroundColor: Style.sideInk])
        if poopLogo {
            logoView.image = Style.emojiImage("💩", height: 17)
            logoView.contentTintColor = nil
            logoView.isHidden = false
            wordmark.isHidden = true
        } else if let img = Style.currentLogo() {
            logoView.image = img
            logoView.contentTintColor = Style.sideInk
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

    /// A finestra chiusa o nel Dock non si ridisegna niente: si rifà tutto quando torna in vista.
    private var stale = false

    @objc private func changed() {
        guard window.isVisible else { stale = true; return }
        reload()
    }

    func windowDidDeminiaturize(_ notification: Notification) {
        if stale { reload() }
    }

    /// Votazioni, revisioni e decisioni possono cambiare a raffica (un segno alla volta): un solo ridisegno ogni 0,3 s.
    @objc private func changedSoon() {
        scheduleRender()
    }

    /// Apre la conversazione e porta in vista un messaggio (dal registro decisioni).
    func showMessage(convKey: String, id: String) {
        show(convKey: convKey)
        if !scrollToMessage(id) { core.alert("Il messaggio non c'è più in questa conversazione.") }
    }

    private func reload() {
        stale = false
        if !exists(current) { current = .all }
        if window.isKeyWindow {
            core.visibleConvKey = current.key
            core.store.unread.remove(current.key)
        }
        updateLogo()
        myMeta.attributedStringValue = Style.label(core.myName + ", \(core.net.onlineIds.count) in rete", size: 12, color: Style.sideMuted, spacing: 0)
        buildSidebar()
        render()
    }

    static func convExists(_ c: ConvRef) -> Bool {
        switch c.kind {
        case .all: return true
        case .group: return AppCore.shared.store.groups[c.id] != nil
        case .direct: return AppCore.shared.store.peers[c.id] != nil
        }
    }

    private func exists(_ c: ConvRef) -> Bool {
        switch c.kind {
        case .all: return true
        case .group: return core.store.groups[c.id] != nil
        case .direct: return core.store.peers[c.id] != nil
        }
    }

    // MARK: - Testata

    /// Icone della testata da destra a sinistra, senza buchi per quelle che non servono; il titolo si prende il resto.
    private func layoutHead() {
        guard let c = content else { return }
        var x = c.bounds.width - 28 - 176 - 22
        for b in [folderButton, decButton, addButton, callButton, talkButton, internoButton] as [NSView?] {
            guard let b = b, !b.isHidden else { continue }
            if b === talkButton, talkButton?.held == true { continue }   // mentre si parla non si muove niente
            b.frame.origin.x = x - b.frame.width
            x -= b.frame.width + (b === folderButton || b === decButton || b === addButton || b === callButton ? 14 : 18)
        }
        let left = sideW + 28
        titleLabel.frame.size.width = max(120, c.bounds.width - left - 28)
        metaLabel.frame.size.width = max(80, x - left - 10)
    }

    /// Quanti messaggi di altri aspettano di essere aperti: si contano dal fondo, fermandosi al primo già letto.
    private func nonLetti(_ key: String) -> Int {
        var n = 0
        for it in (core.store.history[key] ?? []).reversed() where it.system != true && it.local != true && it.deleted != true && it.replyTo == nil {
            if it.outgoing || it.readSent == true || n >= 100 { break }
            n += 1
        }
        return n
    }

    // MARK: - Colonna sinistra

    private func buildSidebar() {
        if SidebarRow.dragActive {   // si ricostruisce a trascinamento finito
            SidebarRow.onDragEnded = { [weak self] in self?.buildSidebar() }
            return
        }
        sideDoc.subviews.forEach { $0.removeFromSuperview() }
        let width = sideScroll.contentSize.width
        sideDoc.setFrameSize(NSSize(width: width, height: sideDoc.frame.height))   // prima delle righe, che si allargano con lui
        var y: CGFloat = 0

        func section(_ s: String) {
            let r = SidebarRow(kind: .section(s), frame: NSRect(x: 0, y: y, width: width, height: y == 0 ? 26 : 38))
            r.autoresizingMask = [.width]
            sideDoc.addSubview(r)
            y += r.frame.height
        }

        func row(_ c: ConvRef, title: String, badge: String, online: Bool) {
            let r = SidebarRow(kind: .conv(c), frame: NSRect(x: 0, y: y, width: width, height: 38))
            r.autoresizingMask = [.width]
            r.title = title
            r.badge = badge
            if c.kind == .direct { r.avatar = core.avatar(c.id) }
            r.online = online
            r.selected = c == current
            r.unread = core.store.unread.contains(c.key)
            if r.unread { r.count = nonLetti(c.key) }
            r.onClick = { [weak self] in self?.select(c) }
            r.menuProvider = { [weak self] in self?.contextMenu(for: c) }
            // Magnet: una persona trascinata su un'altra crea un gruppo, su un gruppo la aggiunge
            if c.kind == .direct {
                r.personId = c.id
                r.toolTip = "Doppio clic: bussa alla scrivania  ·  trascina su un'altra persona: gruppo a tre"
                r.onDoubleClick = { Gesti.shared.knock(c.id) }
            }
            if c.kind != .all {
                r.onPersonDropped = { [weak self] who in self?.magnet(who, onto: c) }
            }
            sideDoc.addSubview(r)
            y += 38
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
        if sideScroll.contentSize.width != width { sideDoc.setFrameSize(NSSize(width: sideScroll.contentSize.width, height: sideDoc.frame.height)) }   // barra comparsa o sparita
    }

    private func select(_ c: ConvRef) {
        if c != current { query = ""; search.stringValue = ""; threadRoot = nil }
        current = c
        core.visibleConvKey = c.key
        core.markRead(c)
        reload()
        window.makeFirstResponder(input)
    }

    private func magnet(_ who: String, onto c: ConvRef) {
        switch c.kind {
        case .direct:
            guard who != c.id, who != core.myId else { return }
            let name = [core.myShort, core.displayName(c.id), core.displayName(who)].joined(separator: ", ")
            let id = core.groupFromDirect(c.id, adding: [who], name: name)
            select(ConvRef(kind: .group, id: id))
        case .group:
            guard let g = core.store.groups[c.id] else { return }
            if g.members.contains(who) { NSSound.beep(); return }
            core.addToGroup(g.id, [who])
            select(c)
        case .all:
            break
        }
    }

    private func contextMenu(for c: ConvRef) -> NSMenu? {
        let m = NSMenu()
        switch c.kind {
        case .group:
            add(m, "Modifica gruppo…", #selector(editGroup(_:)), c.id)
            add(m, "Esci dal gruppo", #selector(leaveGroup(_:)), c.id)
        case .direct:
            add(m, "Bussa alla scrivania", #selector(knockPeer(_:)), c.id)
            m.items.last?.image = HPIcon.knock.image()
            add(m, "Batti il cinque", #selector(fivePeer(_:)), c.id)
            m.items.last?.image = HPIcon.five.image()
            if !core.isRoom(c.id) && !core.isSala {
                add(m, "Regala un gettone…  (\(Gesti.shared.leftThisWeek) questa settimana)", #selector(tokenPeer(_:)), c.id)
                m.items.last?.image = HPIcon.coin.image()
            }
            if NFCGame.installed && !core.isRoom(c.id) && !core.isSala {
                add(m, "Sfida a Nutria Fight Club…", #selector(nfcPeer(_:)), c.id)
            }
            m.addItem(.separator())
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

    /// Print+ installata: deciso a ogni ridisegno (pulsante "Stampa" sotto PDF e immagini).
    private var printPlusOK = false

    private var lastRenderedView = ""
    private var endY: CGFloat = -1
    private var movingToEnd = false

    /// La pagina ha cambiato misura (immagini, testo impaginato dopo, finestra): chi era in fondo ci resta.
    @objc private func pageGrew() {
        guard let ts = transcriptScroll, endY >= 0, ts.contentView.bounds.origin.y >= endY - 40 else { return }
        toEnd()
    }

    /// Porta all'ultimo messaggio, con la pagina già misurata tutta (altrimenti ci si ferma a metà).
    private func toEnd() {
        guard !movingToEnd else { return }
        movingToEnd = true
        defer { movingToEnd = false }
        guard let ts = transcriptScroll, let c = transcript.textContainer, let lm = transcript.layoutManager else { return }
        // l'altezza della vista arriva in ritardo sul testo: si misura il testo impaginato e la si mette a posto prima di scorrere
        lm.ensureLayout(for: c)
        // la vista di testo, quando cambia misura, torna da sé dove c'è il cursore: se non è selezionato niente lo si tiene in fondo
        if transcript.selectedRange().length == 0 { transcript.setSelectedRange(NSRange(location: transcript.string.utf16.count, length: 0)) }
        let page = max(ts.contentView.bounds.height, ceil(lm.usedRect(for: c).maxY + transcript.textContainerInset.height * 2))
        if abs(transcript.frame.height - page) > 0.5 { transcript.setFrameSize(NSSize(width: transcript.frame.width, height: page)) }
        // non scrollToEndOfDocument: sui macOS recenti è animato e un ridisegno subito dopo lo fermava a metà strada
        ts.contentView.scroll(to: NSPoint(x: 0, y: max(0, page - ts.contentView.bounds.height)))
        ts.reflectScrolledClipView(ts.contentView)
        endY = ts.contentView.bounds.origin.y
    }

    private var repliesOf: [String: [ChatItem]] = [:]
    private var queuedOf: [String: Int] = [:]

    private func render() {
        // chi sta rileggendo più in alto non viene riportato in fondo a ogni aggiornamento (punto 49)
        let viewKey = current.key + "|" + (threadRoot ?? "") + "|" + query
        var keepY: CGFloat?
        if viewKey == lastRenderedView, let ts = transcriptScroll, let doc = ts.documentView {
            let y = ts.contentView.bounds.origin.y
            let bottom = doc.frame.height - ts.contentView.bounds.height
            if endY >= 0, bottom - y > 40, y < endY - 40 { keepY = y }   // se si è ancora dove finiva la pagina prima, si segue il fondo (le immagini caricate dopo la allungano)
        }
        lastRenderedView = viewKey
        printPlusOK = PrintPlusLink.isInstalled
        callButton?.isHidden = current.kind == .all
        talkButton?.isHidden = current.kind == .all
        addButton?.isHidden = current.kind == .all
        let interno = current.kind == .direct && current.id != core.myId ? Pianta.interno(current.id) : ""
        internoButton?.isHidden = interno.isEmpty
        if !interno.isEmpty { internoButton?.text = interno }
        titleLabel.attributedStringValue = Style.title(core.title(current), size: 32)
        let others = Ricorrenze.compleanniColleghi
        if Ricorrenze.active != nil || !others.isEmpty {
            let s = NSMutableAttributedString(attributedString: titleLabel.attributedStringValue)
            if let f = Ricorrenze.active {
                s.append(NSAttributedString(string: "   " + f.saluto, attributes: [.font: Style.font(13, medium: true), .foregroundColor: f.accent]))
            }
            if !others.isEmpty {
                s.append(NSAttributedString(string: "   🎂 oggi compie gli anni " + AppCore.listText(others), attributes: [.font: Style.font(12), .foregroundColor: Style.muted]))
            }
            titleLabel.attributedStringValue = s
        }
        metaLabel.attributedStringValue = Style.label(metaText(), size: 12.5, spacing: 0)
        layoutHead()
        input.placeholderAttributedString = Style.label(placeholderText(), size: ChatWindowController.corpo, color: Style.faint, spacing: 0)

        let all = core.store.history[current.key] ?? []
        // una passata sola su storico e coda, invece di una per ogni messaggio mostrato
        repliesOf = Dictionary(grouping: all.filter { $0.replyTo != nil }, by: { $0.replyTo! })
        queuedOf = core.store.queue.reduce(into: [:]) { $0[$1.itemId, default: 0] += 1 }
        if let r = threadRoot, !all.contains(where: { $0.id == r }) { threadRoot = nil }
        var items = all
        let q = query.lowercased()
        if !q.isEmpty {
            items = items.filter { ($0.text ?? "").lowercased().contains(q) || ($0.fileName ?? "").lowercased().contains(q) }
        } else if let r = threadRoot {
            items = items.filter { $0.id == r || $0.replyTo == r }
        } else {
            items = items.filter { $0.replyTo == nil }   // le risposte stanno nel loro thread
        }
        let out = NSMutableAttributedString()
        if let r = threadRoot, q.isEmpty, let root = all.first(where: { $0.id == r }) {
            let p = NSMutableParagraphStyle()
            p.paragraphSpacing = 4
            let bar = NSMutableAttributedString()
            bar.append(Style.label("THREAD  ·  " + (root.outgoing ? "tuo messaggio" : core.displayName(root.fromId, fallback: root.fromName)) + "     ", size: 10.5, color: Style.muted, spacing: 1.0, medium: true))
            bar.append(NSAttributedString(string: "← Torna alla chat", attributes: [
                .font: Style.font(11.5, medium: true), .foregroundColor: Style.accent, .link: "back|"]))
            bar.append(NSAttributedString(string: "\n"))
            bar.addAttribute(.paragraphStyle, value: p, range: NSRange(location: 0, length: bar.length))
            out.append(bar)
        }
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

        if q.isEmpty && threadRoot == nil && !items.isEmpty && items.count <= 400 {
            let fp = NSMutableParagraphStyle()
            fp.firstLineHeadIndent = ChatWindowController.rientro
            fp.paragraphSpacingBefore = 26
            fp.paragraphSpacing = 10
            out.append(NSAttributedString(string: "Prima di questo c'era il fax.\n", attributes: [
                .font: NSFontManager.shared.convert(Style.font(12), toHaveTrait: .italicFontMask),
                .foregroundColor: Style.faint, .paragraphStyle: fp]))
        }
        var lastDay: String?, prev: ChatItem?
        for it in items.suffix(400) {
            let day = dayFormatter.string(from: it.date)
            if day != lastDay {
                appendDivider(it.date, to: out)
                lastDay = day
                prev = nil
            }
            appendItem(it, after: prev, to: out)
            prev = it
        }
        appendScheduled(to: out)
        if !q.isEmpty { highlight(q, in: out) }
        // il testo selezionato resta selezionato se il ridisegno non lo ha spostato
        let sel = transcript.selectedRange(), picked = sel.length > 0 ? (transcript.string as NSString).substring(with: sel) : ""
        transcript.textStorage?.setAttributedString(out)
        if !picked.isEmpty, NSMaxRange(sel) <= out.length, (out.string as NSString).substring(with: sel) == picked { transcript.setSelectedRange(sel) }
        if let y = keepY, let ts = transcriptScroll {
            transcript.layoutManager?.ensureLayout(for: transcript.textContainer!)
            ts.contentView.scroll(to: NSPoint(x: 0, y: y))
            ts.reflectScrolledClipView(ts.contentView)
        } else {
            toEnd()
        }
        updatePinBar()
        rareEffects(items)
    }

    /// 1% Club: effetti per i messaggi appena comparsi (inviati o ricevuti) nella conversazione aperta.
    private var seenIds: [String: Set<String>] = [:]

    private func rareEffects(_ items: [ChatItem]) {
        let ids = Set(items.map { $0.id })
        guard let known = seenIds[current.key] else { seenIds[current.key] = ids; return }
        seenIds[current.key] = known.union(ids)
        guard window.isVisible, query.isEmpty else { return }
        for it in items where !known.contains(it.id) && it.system != true && it.local != true && it.deleted != true {
            if it.text != nil && UnoPerCento.hit(it.id, "aeroplanino") {
                UnoPerCento.flyPlane(in: content)
            } else if let path = it.filePath, UnoPerCento.isImage(path), UnoPerCento.hit(it.id, "stampantina"),
                      let img = NSImage(contentsOfFile: path) {
                UnoPerCento.printPhoto(img, in: content)
            }
        }
    }

    private func pinnedItems() -> [ChatItem] {
        return (core.store.history[current.key] ?? []).filter { $0.pinned == true && $0.deleted != true }
    }

    private func updatePinBar() {
        let pins = pinnedItems()
        let show = !pins.isEmpty
        if show {
            let it = pins[pins.count - 1]
            var t = it.text.map { AppCore.hidingSpoilers($0) } ?? it.fileName.map { "File " + $0 } ?? ""
            t = t.replacingOccurrences(of: "\n", with: " ")
            let line = NSMutableAttributedString()
            line.append(Style.label((pins.count > 1 ? "\(pins.count) fissati · " : "Fissato · ") + (it.outgoing ? "Tu" : it.fromName) + ":  ",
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
        _ = storage
        pinIndex = (pinIndex + 1) % pins.count
        scrollToMessage(pins[pins.count - 1 - pinIndex].id)
    }

    /// Porta in vista un messaggio della conversazione aperta (dai solleciti e da "Per me").
    func reveal(messageId: String) { _ = scrollToMessage(messageId) }

    /// Porta in vista un messaggio (se sta in un thread, apre il thread). false se non c'è più.
    @discardableResult
    private func scrollToMessage(_ id: String, depth: Int = 0) -> Bool {
        guard let storage = transcript.textStorage else { return false }
        var found: NSRange?
        storage.enumerateAttribute(ChatWindowController.msgKey, in: NSRange(location: 0, length: storage.length), options: []) { v, r, stop in
            if (v as? String) == id { found = r; stop.pointee = true }
        }
        // al massimo un nuovo tentativo; una risposta il cui messaggio iniziale non c'è più non apre il thread (punto 05)
        if found == nil, depth == 0, query.isEmpty, let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }) {
            let list = core.store.history[current.key] ?? []
            if let root = it.replyTo, root != threadRoot {
                guard list.contains(where: { $0.id == root }) else {
                    core.alert("Il messaggio iniziale di questo thread non è più nella cronologia. La risposta dice:\n\n" + (it.text ?? it.fileName ?? ""))
                    return true
                }
                openThread(root); return scrollToMessage(id, depth: 1)
            }
            if it.replyTo == nil && threadRoot != nil { threadRoot = nil; render(); return scrollToMessage(id, depth: 1) }
        }
        guard let r = found else { return false }
        transcript.scrollRangeToVisible(r)
        transcript.showFindIndicator(for: r)
        return true
    }

    // MARK: - Risposta a una frase

    private func setQuote(id: String, text: String, author: String) {
        var t = text.replacingOccurrences(of: "\n", with: " ").trimmingCharacters(in: .whitespacesAndNewlines)
        if t.count > 240 { t = String(t.prefix(240)) + "…" }
        guard !t.isEmpty else { return }
        pendingQuote = (id, t, author)
        let line = NSMutableAttributedString()
        line.append(Style.label("↪  Rispondi a " + author + ":  ", size: 11, color: Style.muted, spacing: 0.3, medium: true))
        line.append(NSAttributedString(string: "\u{201C}" + t + "\u{201D}", attributes: [
            .font: NSFontManager.shared.convert(Style.font(12), toHaveTrait: .italicFontMask), .foregroundColor: Style.ink]))
        line.append(Style.label("     ✕", size: 11, color: Style.muted, spacing: 0))
        quoteBar.attributedStringValue = line
        showQuoteBar(true)
        window.makeFirstResponder(input)
    }

    @objc private func clearQuote() {
        pendingQuote = nil
        showQuoteBar(false)
    }

    private func showQuoteBar(_ show: Bool) {
        guard quoteShown != show, let ts = transcriptScroll else { return }
        quoteShown = show
        quoteBar.isHidden = !show
        var f = ts.frame
        f.size.height += show ? -24 : 24
        ts.frame = f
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
        metaLabel.attributedStringValue = Style.label(metaText(), size: 12.5, spacing: 0)
        layoutHead()
    }

    /// Testo del campo di scrittura (in modalità cianografia cambia).
    private func placeholderText() -> String {
        if threadRoot != nil { return "Rispondi nel thread   ·   *grassetto*  _corsivo_  `codice`" }
        if Style.blueprint { return "Scrivi in bella copia a " + core.title(current) }
        return "Scrivi a " + core.title(current) + (current.kind == .direct ? "" : "   ·   @ e Tab per menzionare")
    }

    func controlTextDidChange(_ obj: Notification) {
        guard (obj.object as? NSTextField) === input else { return }
        let t = input.stringValue
        Typing.shared.iAmTyping(in: current, empty: t.isEmpty || t.hasPrefix("/"))
    }

    @objc private func typingChanged() {
        metaLabel.attributedStringValue = Style.label(metaText(), size: 12.5, spacing: 0)
        layoutHead()
        var ids = Typing.shared.people(in: current.key)
        if Typing.shared.meTypingIn == current.key { ids.append(core.myId) }
        let cols = ids.map { id -> NSColor in
            let i = id == core.myId ? core.myColor : core.store.peers[id]?.color
            return Style.personColor(i ?? 0)
        }
        aurora.colors = cols.count >= Typing.auroraThreshold ? cols : []
    }

    private func metaText() -> String {
        let typing = Typing.shared.people(in: current.key)
        if !typing.isEmpty {
            let names = typing.map { core.displayName($0) }
            return AppCore.listText(names) + (names.count == 1 ? " sta scrivendo…" : " stanno scrivendo…")
        }
        // trasferimenti in corso di questa conversazione: "⇅ pianta.dwg → Marco  45% · 38 MB/s · 2 min"
        let ids = Set((core.store.history[current.key] ?? []).suffix(200).map { $0.id })
        if let t = core.transfers.values.filter({ $0.item.map { ids.contains($0) } ?? false }).sorted(by: { $0.label < $1.label }).first {
            return t.label + "   " + t.detail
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

    private let giornoFormatter: DateFormatter = { let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE"; return f }()
    private let meseFormatter: DateFormatter = { let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "LLLL"; return f }()
    private let meseAnnoFormatter: DateFormatter = { let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "LLLL yyyy"; return f }()

    /// Un nuovo giorno: il numero grande nella colonna degli orari (lo disegna la vista), giorno e mese qui, poi un filo d'inchiostro.
    private func appendDivider(_ date: Date, to out: NSMutableAttributedString) {
        let cal = Calendar.current
        let p = NSMutableParagraphStyle()
        p.firstLineHeadIndent = ChatWindowController.rientro
        p.headIndent = ChatWindowController.rientro
        p.paragraphSpacingBefore = out.length == 0 ? 6 : 34
        let name = cal.isDateInToday(date) ? "oggi, " + giornoFormatter.string(from: date) : (cal.isDateInYesterday(date) ? "ieri, " + giornoFormatter.string(from: date) : giornoFormatter.string(from: date))
        out.append(NSAttributedString(string: name + "\n", attributes: [.font: Style.font(12.5, medium: true), .foregroundColor: Style.ink, .paragraphStyle: p]))
        let p2 = p.mutableCopy() as! NSMutableParagraphStyle
        p2.paragraphSpacingBefore = 0
        p2.paragraphSpacing = 12
        let month = cal.isDate(date, equalTo: Date(), toGranularity: .year) ? meseFormatter.string(from: date) : meseAnnoFormatter.string(from: date)
        out.append(NSAttributedString(string: month + "\n", attributes: [.font: Style.font(12.5), .foregroundColor: Style.muted, .paragraphStyle: p2,
                                                                         TavolaTextView.giornoKey: "\(cal.component(.day, from: date))"]))
    }

    /// Attributo che lega il testo al messaggio (per il menu del clic destro).
    static let msgKey = NSAttributedString.Key("hpMessageId")

    /// Messaggi della stessa persona a pochi minuti l'uno dall'altro: il nome si scrive una volta sola.
    private func segue(_ it: ChatItem, _ prev: ChatItem?) -> Bool {
        guard let q = prev, query.isEmpty, q.fromId == it.fromId, q.outgoing == it.outgoing, it.date.timeIntervalSince(q.date) < 300 else { return false }
        return ![q, it].contains { $0.system == true || $0.local == true } && it.pinned != true && it.rocket != true
    }

    private func appendItem(_ it: ChatItem, after prev: ChatItem?, to out: NSMutableAttributedString) {
        let start = out.length
        appendItemBody(it, segue: segue(it, prev), to: out)
        if it.system != true && it.local != true && out.length > start {
            let viva = it.mention == true || (it.askAck == true && !it.outgoing && !(it.ackBy ?? []).contains(core.myId))
            out.addAttribute(TavolaTextView.oraKey, value: (viva ? "!" : "") + timeFormatter.string(from: it.date), range: NSRange(location: start, length: 1))
        }
        if it.system != true && out.length > start {
            out.addAttribute(ChatWindowController.msgKey, value: it.id, range: NSRange(location: start, length: out.length - start))
        }
    }

    private func appendItemBody(_ it: ChatItem, segue: Bool, to out: NSMutableAttributedString) {
        if it.local == true {
            appendCalc(it, to: out)
            return
        }
        if it.system == true {
            let p = NSMutableParagraphStyle()
            p.firstLineHeadIndent = ChatWindowController.rientro
            p.headIndent = ChatWindowController.rientro
            p.tailIndent = -30
            p.paragraphSpacingBefore = 14
            out.append(Style.label((it.text ?? "") + ", " + timeFormatter.string(from: it.date) + "\n", size: 12, color: Style.muted, spacing: 0, paragraph: p))
            return
        }
        let indent = ChatWindowController.rientro

        // Riga di testa: il nome (con la foto, se c'è). L'ora sta nella colonna a sinistra, accanto alla sua barretta.
        if !segue {
            let head = NSMutableParagraphStyle()
            head.firstLineHeadIndent = indent
            head.headIndent = indent
            head.paragraphSpacingBefore = 22
            let headLine = NSMutableAttributedString()
            let glasses = !it.outgoing && UnoPerCento.hit(it.id, "occhiali")   // 1% Club
            if !it.outgoing, core.avatar(it.fromId) != nil || glasses {
                let a = NSTextAttachment()
                let face = core.avatar(it.fromId).map { Style.avatarBadge($0, size: 22) } ?? Style.badgeImage(Style.initials(it.fromName), size: 22)
                a.image = glasses ? UnoPerCento.withSunglasses(face) : face
                a.bounds = NSRect(x: 0, y: -6, width: 22, height: 22)
                headLine.append(NSAttributedString(attachment: a))
                headLine.append(Style.label("  ", size: 12.5))
            }
            let ci = it.outgoing ? core.myColor : core.store.peers[it.fromId]?.color
            headLine.append(Style.label(it.outgoing ? "Tu" : core.displayName(it.fromId, fallback: it.fromName), size: 13,
                                        color: Style.colorMode ? Style.personColor(ci) : Style.ink, spacing: 0, medium: true))
            if it.pinned == true { headLine.append(Style.label("   fissato", size: 12, color: Style.accent, spacing: 0)) }
            if it.rocket == true { headLine.append(Style.label("   lanciato come un razzo", size: 12, color: Style.muted, spacing: 0)) }
            headLine.append(NSAttributedString(string: "\n"))
            headLine.addAttribute(.paragraphStyle, value: head, range: NSRange(location: 0, length: headLine.length))
            out.append(headLine)
        }

        let body = NSMutableParagraphStyle()
        body.firstLineHeadIndent = indent
        body.headIndent = indent
        body.paragraphSpacingBefore = 3
        body.lineSpacing = 3
        body.tailIndent = -46
        // i miei messaggi stanno su un fondo appena tinto, con un filo d'inchiostro a sinistra (lo disegna la vista)
        let bodyText: NSMutableParagraphStyle = {
            guard it.outgoing else { return body }
            let q = body.mutableCopy() as! NSMutableParagraphStyle
            q.firstLineHeadIndent = indent + 17
            q.headIndent = indent + 17
            q.tailIndent = -62
            return q
        }()
        if segue {   // senza il nome serve un po' d'aria sopra
            for q in [body, bodyText] where q.paragraphSpacingBefore < 9 { q.paragraphSpacingBefore = 9 }
        }

        if it.deleted == true {
            out.append(NSAttributedString(string: "Messaggio eliminato\n", attributes: [
                .font: NSFontManager.shared.convert(Style.font(13), toHaveTrait: .italicFontMask),
                .foregroundColor: Style.muted, .paragraphStyle: body]))
            return
        }

        if let q = it.quote {
            let qp = body.mutableCopy() as! NSMutableParagraphStyle
            qp.paragraphSpacingBefore = 3
            let whoQ = (core.store.history[current.key] ?? []).first(where: { $0.id == it.quoteOf }).map { $0.outgoing ? "Tu" : $0.fromName }
            let ql = NSMutableAttributedString(string: "▍ " + (whoQ.map { $0 + ": " } ?? ""), attributes: [
                .font: Style.font(11.5, medium: true), .foregroundColor: Style.muted, .paragraphStyle: qp])
            ql.append(NSAttributedString(string: "\u{201C}" + AppCore.hidingSpoilers(q) + "\u{201D}", attributes: [
                .font: NSFontManager.shared.convert(Style.font(12), toHaveTrait: .italicFontMask),
                .foregroundColor: Style.muted, .paragraphStyle: qp]))
            ql.append(NSAttributedString(string: "\n", attributes: [.paragraphStyle: qp]))
            if let qid = it.quoteOf {
                ql.addAttributes([.link: "goto|" + qid, .toolTip: "Vai al messaggio citato"], range: NSRange(location: 0, length: ql.length - 1))
            }
            out.append(ql)
        }

        if let t0 = it.text {
            // incarichi: le righe "@nome …" prendono la casella (spuntabile solo dalla persona indicata)
            let tasks = core.taskLines(t0, convKey: current.key)
            var t = t0
            if !tasks.isEmpty {
                var lines = t0.components(separatedBy: "\n")
                for tk in tasks where tk.line < lines.count {
                    lines[tk.line] = ((it.tasksDone ?? []).contains(tk.line) ? "\u{2611} " : "\u{2610} ") + lines[tk.line]
                }
                t = lines.joined(separator: "\n")
            }
            // modifica non ancora vista: si mostra cosa è cambiato
            let showDiff = !it.outgoing && it.editSeen == false && it.previousText != nil
            let msg: NSMutableAttributedString
            if showDiff, let old = it.previousText {
                msg = NSMutableAttributedString()
                for (piece, k) in AppCore.wordDiff(AppCore.hidingSpoilers(old), AppCore.hidingSpoilers(t0)) {
                    var a: [NSAttributedString.Key: Any] = [.font: Style.font(ChatWindowController.corpo), .foregroundColor: Style.ink, .paragraphStyle: bodyText]
                    if k < 0 { a[.strikethroughStyle] = NSUnderlineStyle.single.rawValue; a[.foregroundColor] = Style.muted }
                    if k > 0 { a[.backgroundColor] = NSColor(srgbRed: 1, green: 0.85, blue: 0.2, alpha: 0.45); a[.font] = Style.font(ChatWindowController.corpo, medium: true) }
                    msg.append(NSAttributedString(string: piece, attributes: a))
                }
            } else {
                msg = ChatWindowController.formatted(t, body: bodyText)
            }
            if !tasks.isEmpty {
                var k = 0
                let ns = msg.string as NSString
                var pos = 0
                while k < tasks.count {
                    let r = ns.rangeOfCharacter(from: CharacterSet(charactersIn: "\u{2610}\u{2611}"), options: [], range: NSRange(location: pos, length: ns.length - pos))
                    if r.location == NSNotFound { break }
                    let tk = tasks[k]
                    let mine = tk.who == core.myId
                    let done = (it.tasksDone ?? []).contains(tk.line)
                    var a: [NSAttributedString.Key: Any] = [.font: Style.font(16, medium: true), .foregroundColor: done ? Style.accent : (mine ? Style.ink : Style.faint)]
                    if mine { a[.link] = "task|" + it.id + "|\(tk.line)"; a[.toolTip] = done ? "Togli la spunta" : "Segna come fatto" }
                    else { a[.toolTip] = tk.who.map { "Può spuntarla solo " + core.peerName($0) } ?? "Nome non riconosciuto" }
                    msg.addAttributes(a, range: r)
                    if done, let lineEnd = Optional(ns.range(of: "\n", options: [], range: NSRange(location: r.location, length: ns.length - r.location))) {
                        let end = lineEnd.location == NSNotFound ? ns.length : lineEnd.location
                        msg.addAttributes([.strikethroughStyle: NSUnderlineStyle.single.rawValue, .foregroundColor: Style.muted],
                                          range: NSRange(location: r.location + 2, length: max(0, end - r.location - 2)))
                    }
                    pos = r.location + r.length
                    k += 1
                }
            }
            // parti ||oscurate||: nascoste finché non si clicca (chi scrive le vede sempre)
            let open = it.outgoing || revealed.contains(it.id)
            msg.enumerateAttribute(ChatWindowController.spoilerKey, in: NSRange(location: 0, length: msg.length), options: []) { v, r, _ in
                guard v != nil else { return }
                if open {
                    msg.addAttribute(.backgroundColor, value: Style.accent.withAlphaComponent(0.10), range: r)
                } else {
                    msg.addAttributes([.backgroundColor: Style.ink, .foregroundColor: Style.ink,
                                       .link: "spoiler|" + it.id, .toolTip: "Clic per vedere"], range: r)
                }
            }
            msg.append(NSAttributedString(string: (it.edited == true ? "  (modificato)" : "") + "\n", attributes: [
                .font: Style.font(ChatWindowController.corpo), .foregroundColor: Style.ink, .paragraphStyle: bodyText]))
            // le menzioni (@nome) in evidenza; se riguardano me, tutto il messaggio
            if let re = try? NSRegularExpression(pattern: "@[\\p{L}][\\p{L}\\p{N}]*", options: []) {
                for m in re.matches(in: msg.string, options: [], range: NSRange(location: 0, length: (msg.string as NSString).length)) {
                    msg.addAttributes([.font: Style.font(ChatWindowController.corpo, medium: true), .foregroundColor: Style.accent], range: m.range)
                }
            }
            if Style.colorMode {
                let ci = it.outgoing ? core.myColor : core.store.peers[it.fromId]?.color
                msg.addAttribute(.backgroundColor, value: Style.personColor(ci).withAlphaComponent(0.10), range: NSRange(location: 0, length: msg.length - 1))
            }
            if it.edited == true {
                let r = (msg.string as NSString).range(of: "  (modificato)", options: .backwards)
                if r.location != NSNotFound {
                    msg.addAttributes([.font: Style.font(11), .foregroundColor: Style.muted], range: r)
                }
            }
            if it.outgoing {
                ChatWindowController.aria(msg, sopra: 9, sotto: 11)
                msg.addAttribute(TavolaTextView.mioKey, value: it.id, range: NSRange(location: 0, length: msg.length))
            }
            out.append(msg)
            let ip = body.mutableCopy() as! NSMutableParagraphStyle
            ip.paragraphSpacingBefore = 2
            if !tasks.isEmpty {
                let done = tasks.filter { (it.tasksDone ?? []).contains($0.line) }.count
                out.append(NSAttributedString(string: "Incarichi \(done)/\(tasks.count)" + (done == tasks.count ? "  ✓ tutti fatti" : "") + "\n", attributes: [
                    .font: Style.font(11.5, medium: true), .foregroundColor: done == tasks.count ? Style.accent : Style.muted, .paragraphStyle: ip]))
            }
            if showDiff {
                out.append(NSAttributedString(string: "✎ Modificato: barrato il testo tolto, evidenziato quello nuovo  ·  ", attributes: [
                    .font: Style.font(11.5), .foregroundColor: Style.muted, .paragraphStyle: ip]))
                out.append(NSAttributedString(string: "✓ Ho visto la modifica\n", attributes: [
                    .font: Style.font(11.5, medium: true), .foregroundColor: Style.accent, .link: "editseen|" + it.id, .paragraphStyle: ip]))
            }
            if it.askAck == true && !it.outgoing {
                if (it.ackBy ?? []).contains(core.myId) {
                    out.append(NSAttributedString(string: "✓ Ricevuto\n", attributes: [
                        .font: Style.font(11.5, medium: true), .foregroundColor: Style.muted, .paragraphStyle: ip]))
                } else {
                    out.append(NSAttributedString(string: core.displayName(it.fromId, fallback: it.fromName) + " chiede conferma  ·  ", attributes: [
                        .font: Style.font(11.5), .foregroundColor: Style.muted, .paragraphStyle: ip]))
                    out.append(NSAttributedString(string: "✓ Ricevuto\n", attributes: [
                        .font: Style.font(11.5, medium: true), .foregroundColor: Style.accent, .link: "ack|" + it.id, .paragraphStyle: ip,
                        .toolTip: "Conferma di averlo preso in carico"]))
                }
            }
            if it.outgoing, let w = it.editSeenBy, !w.isEmpty {
                // id di chi ha confermato (le versioni vecchie salvavano il nome)
                let names = w.map { core.store.peers[$0] != nil ? core.displayName($0) : core.firstName($0) }
                out.append(NSAttributedString(string: "Modifica vista da " + AppCore.listText(names) + "\n", attributes: [
                    .font: Style.font(11), .foregroundColor: Style.muted, .paragraphStyle: ip]))
            }
        }

        if it.fileName != nil, it.spoiler == true, !it.outgoing, !revealed.contains(it.id) {
            let sp = body.mutableCopy() as! NSMutableParagraphStyle
            sp.paragraphSpacingBefore = 6
            out.append(NSAttributedString(string: "  ▒▒▒  Allegato oscurato · clic per vedere  ▒▒▒  \n", attributes: [
                .font: Style.font(12, medium: true), .foregroundColor: Style.paper, .backgroundColor: Style.ink,
                .link: "spoiler|" + it.id, .paragraphStyle: sp]))
        } else if let fname = it.fileName {
            // immagini, PDF e documenti: anteprima e cartiglio in un foglio solo (clic = apri); gli altri solo il cartiglio (clic = Finder)
            var detail = it.fileSize.map { ByteCountFormatter.string(fromByteCount: $0, countStyle: .file) } ?? ""
            if detail.isEmpty { detail = "file" }
            if it.spoiler == true && it.outgoing { detail += ", oscurato per gli altri" }
            let a = NSTextAttachment()
            var attrs: [NSAttributedString.Key: Any] = [:]
            if let path = it.filePath, it.deleted != true, let img = Anteprime.thumbnail(for: path, ready: { [weak self] in self?.scheduleRender() }) {
                let sheet = Style.fileSheet(img, name: fname, detail: detail, filled: it.outgoing)
                a.image = sheet
                a.bounds = NSRect(origin: .zero, size: sheet.size)
                attrs = [.link: "open|" + path, .toolTip: "Apri " + fname]
            } else {
                a.image = Style.fileCard(name: fname, detail: detail, filled: it.outgoing)
                a.bounds = NSRect(x: 0, y: 0, width: 340, height: 46)
                if let path = it.filePath { attrs = [.link: URL(fileURLWithPath: path), .toolTip: "Mostra nel Finder"] }
            }
            let cardStyle = body.mutableCopy() as! NSMutableParagraphStyle
            cardStyle.paragraphSpacingBefore = 7
            cardStyle.lineSpacing = 0
            attrs[.paragraphStyle] = cardStyle
            let card = NSMutableAttributedString(attributedString: NSAttributedString(attachment: a))
            card.addAttributes(attrs, range: NSRange(location: 0, length: card.length))
            card.append(NSAttributedString(string: "\n", attributes: [.paragraphStyle: cardStyle]))
            out.append(card)

            // Pulsanti sotto il cartiglio
            if let path = it.filePath {
                let bp = body.mutableCopy() as! NSMutableParagraphStyle
                bp.paragraphSpacingBefore = 7
                let buttons = NSMutableAttributedString()
                func button(_ title: String, _ action: String) -> NSAttributedString {
                    return NSAttributedString(string: title, attributes: [
                        .font: Style.font(12, medium: true),
                        .foregroundColor: Style.ink,
                        .link: action + "|" + path,
                        .paragraphStyle: bp])
                }
                buttons.append(button("Apri", "open"))
                buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                if printPlusOK && PrintPlusLink.canPrint(path) {
                    buttons.append(button("Stampa", "print"))
                    buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                }
                if PrintPlusLink.canPrint(path) {   // immagini e PDF: lavagna e revisione a livelli
                    buttons.append(button("Annota", "annota"))
                    buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                    buttons.append(button("Revisione", "review"))
                    buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                }
                buttons.append(button("Finder", "reveal"))
                buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                buttons.append(button("Inoltra", "forward"))
                buttons.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: bp]))
                buttons.append(button("Condividi", "share"))
                buttons.append(NSAttributedString(string: "\n", attributes: [.paragraphStyle: bp]))
                out.append(buttons)
            }
        }

        // messaggio grafico: si risponde intervenendo sulla composizione
        if it.liveId != nil {
            let lp = body.mutableCopy() as! NSMutableParagraphStyle
            lp.paragraphSpacingBefore = 3
            out.append(NSAttributedString(string: "Modifica e rispondi sulla composizione\n", attributes: [
                .font: Style.font(11.5, medium: true), .foregroundColor: Style.accent, .link: "live|" + it.id, .paragraphStyle: lp]))
        }

        // votazione: miniature e stato
        if let pid = it.pollId, let p = Votazioni.shared.poll(pid) {
            let pp = body.mutableCopy() as! NSMutableParagraphStyle
            pp.paragraphSpacingBefore = 5
            let strip = NSMutableAttributedString()
            for i in 0..<min(p.files.count, 6) {
                guard let t = pollThumb(p, i) else { continue }
                let a = NSTextAttachment()
                a.image = t
                a.bounds = NSRect(x: 0, y: 0, width: 64, height: 64)
                strip.append(NSAttributedString(attachment: a))
                strip.append(NSAttributedString(string: " "))
            }
            if p.files.count > 6 { strip.append(Style.label("+\(p.files.count - 6)", size: 12, color: Style.muted, spacing: 0)) }
            strip.append(NSAttributedString(string: "\n"))
            strip.addAttributes([.paragraphStyle: pp, .link: "poll|" + pid, .toolTip: "Apri e vota"], range: NSRange(location: 0, length: strip.length))
            out.append(strip)
            let vz = Votazioni.shared
            let mine = vz.hasCompleted(p, vz.myVote(pid))
            let action = p.closed == true || vz.revealed(p) ? "Vedi i risultati" : (mine ? "Hai votato · apri" : "Apri e vota")
            out.append(NSAttributedString(string: action + "  ·  " + vz.statusText(p) + "\n", attributes: [
                .font: Style.font(11.5, medium: true), .foregroundColor: Style.accent, .link: "poll|" + pid, .paragraphStyle: pp]))
        }

        // revisione in corso sul file
        if it.fileName != nil {
            let rs = Reviews.shared.summary(it.id)
            if rs.total > 0 {
                let rp2 = body.mutableCopy() as! NSMutableParagraphStyle
                rp2.paragraphSpacingBefore = 3
                let open = rs.total - rs.resolved
                out.append(NSAttributedString(string: "Revisione · \(rs.total) osservazioni di \(rs.people) " + (rs.people == 1 ? "persona" : "persone")
                                              + (open > 0 ? " · \(open) da risolvere" : " · tutte risolte") + "\n", attributes: [
                    .font: Style.font(11.5, medium: true), .foregroundColor: open > 0 ? Style.accent : Style.muted,
                    .link: "rev|" + it.id, .toolTip: "Apri la revisione", .paragraphStyle: rp2]))
            }
        }

        // messaggio registrato come decisione
        if let d = Decisioni.shared.forMessage(it.id) {
            let dp = body.mutableCopy() as! NSMutableParagraphStyle
            dp.paragraphSpacingBefore = 3
            let st = Decisioni.shared.statoText(d)
            var vig = false
            if case .inVigore = Decisioni.shared.stato(d) { vig = true }
            out.append(NSAttributedString(string: "Decisione · " + d.voce + " · " + st + "\n", attributes: [
                .font: Style.font(11.5, medium: true), .foregroundColor: vig ? Style.accent : Style.muted,
                .link: "dec|", .toolTip: "Apri il registro delle decisioni", .paragraphStyle: dp]))
        }

        // reazioni: clic per aggiungere/togliere la propria
        if let r = it.reactions, !r.isEmpty {
            let rp = body.mutableCopy() as! NSMutableParagraphStyle
            rp.paragraphSpacingBefore = 4
            let line = NSMutableAttributedString()
            for e in AppCore.reactionEmoji {
                guard let who = r[e], !who.isEmpty else { continue }
                let mine = who.contains(core.myId)
                let names = who.map { $0 == core.myId ? "tu" : core.peerName($0) }.joined(separator: ", ")
                    + (e == "nutria" ? " (la nutria approva)" : "")
                // 1% Club: reazione dorata
                let gold = who.contains { UnoPerCento.hit(it.id + "|" + e + "|" + $0, "oro") }
                let attrs: [NSAttributedString.Key: Any] = [
                    .font: Style.font(12, medium: mine || gold), .foregroundColor: gold ? Style.ink : (mine ? Style.accent : Style.ink),
                    .backgroundColor: gold ? UnoPerCento.gold.withAlphaComponent(0.45) : Style.accent.withAlphaComponent(mine ? 0.14 : 0.06),
                    .link: "react|" + it.id + "|" + e, .toolTip: names + (gold ? "  ·  ✨ reazione dorata (capita una volta su cento)" : ""),
                    .paragraphStyle: rp]
                if e == "nutria" {
                    let chip = NSMutableAttributedString(string: " ", attributes: attrs)
                    let a = NSTextAttachment()
                    a.image = ChatWindowController.nutriaImage(16)
                    a.bounds = NSRect(x: 0, y: -3, width: 16, height: 16)
                    let img = NSMutableAttributedString(attachment: a)
                    img.addAttributes(attrs, range: NSRange(location: 0, length: img.length))
                    chip.append(img)
                    chip.append(NSAttributedString(string: " \(who.count) ", attributes: attrs))
                    line.append(chip)
                } else {
                    line.append(NSAttributedString(string: " " + e + (gold ? "✨" : "") + " \(who.count) ", attributes: attrs))
                }
                line.append(NSAttributedString(string: "  ", attributes: [.paragraphStyle: rp]))
            }
            line.append(NSAttributedString(string: "\n", attributes: [.paragraphStyle: rp]))
            out.append(line)
        }

        // risposte in thread (nella chat principale)
        if threadRoot == nil && query.isEmpty && it.replyTo == nil {
            let reps = repliesOf[it.id] ?? []
            if let last = reps.last {
                let tp = body.mutableCopy() as! NSMutableParagraphStyle
                tp.paragraphSpacingBefore = 4
                let unreadMention = reps.contains { $0.mention == true && !$0.outgoing }
                out.append(NSAttributedString(string: "\(reps.count) " + (reps.count == 1 ? "risposta" : "risposte")
                                              + " · ultima " + timeFormatter.string(from: last.date) + (unreadMention ? " · @te" : "") + "\n",
                                              attributes: [.font: Style.font(11.5, medium: true), .foregroundColor: Style.accent,
                                                           .link: "thread|" + it.id, .paragraphStyle: tp]))
            }
        }

        if it.outgoing {
            let p = NSMutableParagraphStyle()
            p.firstLineHeadIndent = indent
            p.headIndent = indent
            p.tailIndent = -46
            p.paragraphSpacingBefore = 5
            let queued = queuedOf[it.id] ?? 0
            let s = NSMutableAttributedString()
            // chiamate, righe di servizio ed eliminati: niente solleciti
            let nudgeable = it.deleted != true && it.system != true && !(it.text?.hasPrefix("🔔") ?? false)
            let missingNames = nudgeable ? core.missing(for: it, in: current).map { core.displayName($0) } : []
            let nudgeLink = { (label: String) in
                let a = NSMutableAttributedString(attributedString: Style.label("  ·  " + label, size: 10.5, color: Style.accent, spacing: 0.4, medium: true))
                a.addAttributes([.link: "nudge|" + it.id, .toolTip: "Manda un sollecito a chi manca"], range: NSRange(location: 5, length: a.length - 5))
                return a
            }
            if it.askAck == true, it.deleted != true {
                // "Ricevuto": conta chi ha preso in carico, non chi ha solo letto
                let n = (it.ackBy ?? []).count, tot = max(it.total, n)
                s.append(Style.label(n >= tot && tot > 0 ? "✓ Ricevuto da tutti" : "Ricevuto \(n)/\(tot)", size: 10.5,
                                     color: n >= tot && tot > 0 ? Style.accent : Style.muted, spacing: 0.4, medium: true))
                if !missingNames.isEmpty {
                    s.append(Style.label("  ·  manca " + AppCore.listText(missingNames), size: 10.5, color: Style.muted, spacing: 0.4))
                    s.append(nudgeLink("Sollecita"))
                }
            } else if let read = core.readText(it) {
                s.append(Style.label(read, size: 10.5, color: Style.muted, spacing: 0.4))
                // chi non l'ha ancora letto (dopo un minuto, per non disturbare subito)
                if it.deleted != true, !missingNames.isEmpty, it.total > 1, Date().timeIntervalSince(it.date) > 60 {
                    s.append(Style.label("  ·  non ancora " + AppCore.listText(missingNames), size: 10.5, color: Style.muted, spacing: 0.4))
                    s.append(nudgeLink("Sollecita"))
                }
            } else if nudgeable, it.total > 0, it.delivered >= it.total, Date().timeIntervalSince(it.date) > 60 {
                s.append(Style.label(it.total == 1 ? "Consegnato, non ancora letto" : "Consegnato a tutti, nessuno l'ha ancora letto", size: 10.5, color: Style.faint, spacing: 0.4))
                s.append(nudgeLink("Sollecita"))
            } else if it.total == 0 {
                s.append(Style.label("Nessun destinatario", size: 10.5, color: Style.faint, spacing: 0.4))
            } else if it.delivered >= it.total {
                s.append(Style.label(it.total == 1 ? "Consegnato" : "Consegnato a tutti  ·  \(it.total)", size: 10.5, color: Style.faint, spacing: 0.4))
            } else {
                s.append(Style.label("Consegnato \(it.delivered)/\(it.total)", size: 10.5, color: Style.faint, spacing: 0.4))
                let lost = it.lost ?? 0
                if lost > 0 {
                    let who = it.total == 1 ? "" : " (\(lost))"
                    s.append(Style.label("  ·  non inviato\(who): file spostato, cancellato o modificato dopo l'invio", size: 10.5, color: Style.accent, spacing: 0.4))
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
        if livePanel != nil { sendLive(); return }   // messaggio grafico aperto: Invio manda la composizione
        // la conversazione di questa bozza non c'è più: non si manda niente altrove (punto 03)
        guard exists(current) else { core.alert("Questa conversazione non esiste più: il messaggio non è stato inviato."); return }
        var t = input.stringValue
        guard !t.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        lastRenderedView = ""   // dopo un proprio invio si torna in fondo
        let cmd = t.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let secret = cmd.replacingOccurrences(of: "/", with: "").components(separatedBy: .whitespaces).filter { !$0.isEmpty }.joined(separator: " ")
        if secret == "cantiere di merda" {
            input.stringValue = ""
            GameWindowController.open()   // easter egg: il gioco
            return
        }
        if cmd == "/festa" || cmd.hasPrefix("/festa ") || cmd == "/feste" {
            input.stringValue = ""
            let want = cmd.split(separator: " ").dropFirst().first.map { String($0) }
            let chosen = want == "compleanno" ? Ricorrenze.compleanno(core.myName) : want.flatMap({ w in Ricorrenze.tutte.first { $0.id == w } })
            guard let f = chosen ?? Ricorrenze.active else {
                core.alert("Oggi non c'è nessuna ricorrenza. Per vederne una in anteprima scrivi /festa seguito da: "
                           + (Ricorrenze.tutte.map { $0.id } + ["compleanno"]).joined(separator: ", "))
                return
            }
            Ricorrenze.showPreview(f)
            Ricorrenze.greetIfNeeded(on: content)
            return
        }
        // Nutria Fight Club: /sfida con un collega sfida lui, altrove fa scegliere tra colleghi e CPU; /cpu = da soli
        if NFCGame.installed, cmd == "/sfida" || cmd == "/nfc" || cmd == "/cpu" || cmd == "/allenamento" || cmd == "/plotter" || cmd == "/collezione" {
            input.stringValue = ""
            if cmd == "/collezione" { NFCCenter.shared.showCollection() }
            else if cmd == "/plotter" { NFCCenter.shared.training(plotter: true) }
            else if cmd == "/cpu" || cmd == "/allenamento" { NFCCenter.shared.training() }
            else if current.kind == .direct, current.id != core.myId { NFCCenter.shared.challenge(current.id) }
            else { NFCCenter.shared.menu().popUp(positioning: nil, at: NSEvent.mouseLocation, in: nil) }
            return
        }
        // lancio: pallina di carta (o aeroplanino) verso la scrivania del collega, nella direzione vera della pianta
        if cmd == "/lancia" || cmd.hasPrefix("/lancia ") {
            input.stringValue = ""
            guard current.kind == .direct, current.id != core.myId else {
                core.alert("Il lancio va a una persona: apri la sua conversazione e scrivi /lancia (o /lancia aereo) seguito, se vuoi, dal messaggio.")
                return
            }
            var rest = t.trimmingCharacters(in: .whitespacesAndNewlines).dropFirst("/lancia".count).trimmingCharacters(in: .whitespaces)
            var kind = Lancio.Kind.carta
            if rest.lowercased().hasPrefix("aereo") { kind = .aereo; rest = String(rest.dropFirst("aereo".count)).trimmingCharacters(in: .whitespaces) }
            Lancio.throwTo(current.id, kind: kind, text: rest)
            return
        }
        // modalità segreta: inaugurazione, l'onda a ciclo continuo su tutti i Mac
        if cmd == "/inaugurazione" || cmd.hasPrefix("/inaugurazione ") {
            input.stringValue = ""
            let arg = cmd.dropFirst("/inaugurazione".count).trimmingCharacters(in: .whitespaces)
            if arg == "stop" { Onda.shared.broadcastLoop(false); return }
            if arg == "foto" {
                if let u = Onda.pickPhotoFolder() { Onda.shared.startPhotos(folder: u, preview: false) }
                return
            }
            if arg == "video" {
                if let u = Onda.pickVideo() { Onda.shared.startVideo(u, preview: false) }
                return
            }
            let norm = arg.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil).replacingOccurrences(of: "-", with: "")
            let mode = arg.isEmpty ? LoopMode.mix
                : LoopMode.allCases.first { $0.rawValue == norm || $0.title.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil).replacingOccurrences(of: "-", with: "") == norm }
            guard let m = mode else {
                core.alert("Effetti dell'inaugurazione: " + (LoopMode.effects + [.matrix, .halloween, .natale]).map { $0.rawValue }.joined(separator: ", ")
                           + ".\n\n/inaugurazione da solo li fa tutti in sequenza; /inaugurazione foto fa passare le foto di una cartella; /inaugurazione video un filmato in loop; /inaugurazione stop chiude su tutti i Mac.")
                return
            }
            Onda.shared.broadcastLoop(true, mode: m)
            return
        }
        // modalità segreta: annuncio con l'altoparlante del supermercato
        if cmd == "/annuncio" || cmd.hasPrefix("/annuncio ") {
            input.stringValue = ""
            let rest = t.trimmingCharacters(in: .whitespacesAndNewlines).dropFirst("/annuncio".count).trimmingCharacters(in: .whitespaces)
            if rest.isEmpty { AnnouncePanel.shared.show() } else { Interfono.shared.speakAnnouncement(rest) }
            return
        }
        switch cmd {
        case "/plot":
            input.stringValue = ""
            PlotWindowController.open(current)
            return
        case "/matrix":
            input.stringValue = ""
            MatrixOverlay.run(on: content)
            return
        case "/corona":
            input.stringValue = ""
            CoronaOverlay.run(on: content)
            return
        case "/strumenti", "/tools":
            input.stringValue = ""
            HyperToolsWindow.show(fromConv: current.key)
            return
        case "/undo":
            input.stringValue = ""
            let e = Epoca.undo { [weak self] in self?.applyTheme() }
            eraBanner(e)
            return
        default:
            break
        }
        // calcoli tecnici (/pendenza, /rampa, /scala…): il risultato resta solo qui
        if let result = Calcoli.run(cmd) {
            input.stringValue = ""
            core.addLocalCalc(result, query: t.trimmingCharacters(in: .whitespacesAndNewlines), to: current)
            return
        }
        // "/ricevuto testo": il messaggio parte già con la richiesta di conferma
        if cmd.hasPrefix("/ricevuto ") {
            let body = t.trimmingCharacters(in: .whitespacesAndNewlines).dropFirst("/ricevuto ".count).trimmingCharacters(in: .whitespaces)
            guard !body.isEmpty else { return }
            input.stringValue = ""
            core.sendText(body, to: current, replyTo: threadRoot)
            if let id = core.store.history[current.key]?.last(where: { $0.outgoing && $0.text == body })?.id { core.setAskAck(id, in: current, true) }
            return
        }
        if cmd == "/caffè" || cmd == "/caffe" || cmd == "/coffee" {
            t = AppCore.coffeeText   // easter egg: invito al caffè, con un suono tutto suo
        }
        input.stringValue = ""
        let q = pendingQuote
        clearQuote()
        core.sendText(t, to: current, replyTo: threadRoot, quote: q?.text, quoteOf: q?.id)
        Typing.shared.stoppedTyping()
        sendButton?.mechanical = Int.random(in: 0..<100) == 0   // 1% Club: fino al prossimo invio
        window.makeFirstResponder(input)
    }

    /// Invio tenuto premuto 5 secondi: il messaggio parte come un razzo (anche sul Mac di chi lo riceve).
    private func sendRocket() {
        let t = input.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty, !t.hasPrefix("/") else { NSSound.beep(); return }
        input.stringValue = ""
        let q = pendingQuote
        clearQuote()
        launchRocket(up: true)
        core.sendText(t, to: current, replyTo: threadRoot, quote: q?.text, quoteOf: q?.id, rocket: true)
        window.makeFirstResponder(input)
    }

    /// Il razzo attraversa la finestra (dal pulsante di invio verso l'alto, o dal basso quando ne arriva uno).
    private func launchRocket(up: Bool) {
        let r = NSTextField(labelWithString: "🚀")
        r.font = NSFont.systemFont(ofSize: 38)
        r.sizeToFit()
        let startX = sendButton.map { $0.frame.midX - r.frame.width / 2 } ?? content.bounds.midX
        let startY = content.bounds.height - 60
        r.frame.origin = NSPoint(x: startX, y: startY)
        r.wantsLayer = true
        content.addSubview(r)
        if core.soundsOn { NSSound(named: up ? "Blow" : "Submarine")?.play() }
        for k in 0..<5 {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.12 * Double(k)) { [weak self] in
                guard let self = self else { return }
                let p = NSTextField(labelWithString: "💨")
                p.font = NSFont.systemFont(ofSize: 20)
                p.sizeToFit()
                p.frame.origin = NSPoint(x: r.frame.minX - CGFloat(k) * 14 + 6, y: r.frame.maxY - 4)
                p.alphaValue = 0.8
                self.content.addSubview(p)
                NSAnimationContext.runAnimationGroup({ c in c.duration = 0.9; p.animator().alphaValue = 0 },
                                                    completionHandler: { p.removeFromSuperview() })
            }
        }
        NSAnimationContext.runAnimationGroup({ c in
            c.duration = 1.1
            c.timingFunction = CAMediaTimingFunction(name: .easeIn)
            r.animator().setFrameOrigin(NSPoint(x: startX - 260, y: -80))
        }, completionHandler: { r.removeFromSuperview() })
    }

    private func eraBanner(_ e: Epoca) {
        let l = NSTextField(labelWithString: "◀︎◀︎  " + e.anno + "  ·  " + e.nome)
        l.font = Style.font(22, medium: true)
        l.textColor = Style.ink
        l.backgroundColor = Style.paper
        l.drawsBackground = true
        l.sizeToFit()
        l.frame.origin = NSPoint(x: (content.bounds.width - l.frame.width) / 2, y: content.bounds.height / 2 - 20)
        content.addSubview(l)
        if core.soundsOn { NSSound(named: "Bottle")?.play() }
        NSAnimationContext.runAnimationGroup({ c in c.duration = 2.2; l.animator().alphaValue = 0 }, completionHandler: { l.removeFromSuperview() })
    }

    @objc private func rocketArrived(_ n: Notification) {
        guard window.isVisible, (n.userInfo?["conv"] as? String) == current.key else { return }
        launchRocket(up: false)
    }

    /// Avatar scosso: la finestra trema.
    private func shakeWindow() {
        let f = window.frame
        let steps: [CGFloat] = [-14, 14, -11, 11, -7, 7, -3, 3, 0]
        for (i, dx) in steps.enumerated() {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.045 * Double(i)) { [weak self] in
                self?.window.setFrameOrigin(NSPoint(x: f.origin.x + dx, y: f.origin.y + (i % 2 == 0 ? 2 : -2)))
            }
        }
        if core.soundsOn { NSSound(named: "Funk")?.play() }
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
            let base = [core.firstName(core.myName), core.displayName(other)]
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

    private func plusMenu() {
        let m = NSMenu()
        for (t, sel) in [("Invia file o cartella…", #selector(attachFromMenu)),
                         ("Confronto immagini A/B/C/D…", #selector(newConfronto)),
                         ("Moodboard: mi piace / scarta…", #selector(newMoodboard))] {
            let i = NSMenuItem(title: t, action: sel, keyEquivalent: "")
            i.target = self
            m.addItem(i)
        }
        m.addItem(.separator())
        let lv = NSMenuItem(title: "Messaggio grafico (Live Message)", action: #selector(liveFromMenu), keyEquivalent: "")
        lv.target = self
        m.insertItem(lv, at: 1)
        let pb = NSMenuItem(title: "Pinboard dello studio", action: #selector(openPinboard), keyEquivalent: "")
        pb.target = self
        m.addItem(pb)
        let mt = NSMenuItem(title: "Riunione" + (Meeting.shared.items.isEmpty ? "…" : " (\(Meeting.shared.items.count) argomenti)…"),
                            action: #selector(startMeeting), keyEquivalent: "")
        mt.target = self
        m.addItem(mt)
        let pl = NSMenuItem(title: "Aeroplanino di carta…", action: #selector(launchPlane), keyEquivalent: "")
        pl.target = self
        m.addItem(pl)
        for p in PaperPlanes.shared.holding {
            let i = NSMenuItem(title: "✈︎  Da rilanciare: aeroplanino di " + core.firstName(p.originName), action: #selector(openPlane(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = p.id
            m.addItem(i)
        }
        for p in PaperPlanes.shared.returned.suffix(5).reversed() {
            let i = NSMenuItem(title: "✈︎  Tornato: \u{201C}" + String(p.text.prefix(30)) + "\u{201D}", action: #selector(openReturned(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = p.id
            m.addItem(i)
        }
        if Style.colorModeUnlocked {
            m.addItem(.separator())
            let i = NSMenuItem(title: "Modalità colore", action: #selector(toggleColorMode), keyEquivalent: "")
            i.target = self
            i.state = Style.colorMode ? .on : .off
            m.addItem(i)
        }
        let pt = NSPoint(x: sideW + 22, y: content.bounds.height - 50)
        m.popUp(positioning: nil, at: pt, in: content)
    }

    @objc private func attachFromMenu() { attachFiles() }
    @objc private func liveFromMenu() { toggleLive(from: nil) }

    /// Apre (o chiude) la superficie del messaggio grafico sopra il campo di scrittura.
    private func toggleLive(from item: ChatItem?) {
        if livePanel != nil && item == nil { closeLive(); return }
        let d = LiveMessages.draft(from: item?.liveId)
        var q: (id: String, text: String)?
        if let it = item, it.liveId != nil { q = (it.id, "✎ messaggio grafico di " + (it.outgoing ? "te" : core.firstName(it.fromName))) }
        openLive(folder: d.folder, items: d.items, quote: q)
    }

    /// Chiude il pannello (la composizione, se c'è, resta nella bozza della conversazione: vedi stashDraft).
    private func closeLive() {
        livePanel?.removeFromSuperview()
        livePanel = nil; liveBoard = nil; liveQuote = nil
        showLiveSpace(false)
    }

    private var liveHeight: CGFloat = 360

    private func openLive(folder: URL, items: [BoardItem], quote: (id: String, text: String)?) {
        if livePanel != nil { livePanel?.removeFromSuperview(); livePanel = nil; showLiveSpace(false) }
        let W = content.bounds.width, H = content.bounds.height
        // altezza in base allo spazio: alla cronologia restano almeno 140 punti (revisione 3, punto 12)
        let ph: CGFloat = max(150, min(360, (transcriptScroll?.frame.height ?? 400) - 140))
        liveHeight = ph
        let panel = NSView(frame: NSRect(x: sideW, y: H - composerH - ph, width: W - sideW, height: ph))
        panel.wantsLayer = true
        panel.layer?.backgroundColor = Style.paper.cgColor
        panel.autoresizingMask = [.width, .minYMargin]
        let d = (folder: folder, items: items)
        let board = BoardView(frame: NSRect(x: 0, y: 0, width: 2400, height: 1400), folder: d.folder)
        board.items = d.items
        let sv = NSScrollView(frame: NSRect(x: 16, y: 4, width: panel.frame.width - 32, height: ph - 36))
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true; sv.hasHorizontalScroller = true
        sv.allowsMagnification = true; sv.minMagnification = 0.3; sv.maxMagnification = 3
        sv.borderType = .lineBorder
        sv.documentView = board
        panel.addSubview(sv)
        let bar = boardToolbar(for: board, in: panel, frame: NSRect(x: 16, y: ph - 28, width: 700, height: 24)) { [weak self, weak board] in
            guard let board = board else { return }
            let p = NSOpenPanel(); p.allowsMultipleSelection = true
            p.allowedFileTypes = ["jpg", "jpeg", "png", "tif", "tiff", "heic", "gif", "bmp", "pdf"]
            guard let w = self?.window else { return }
            p.beginSheetModal(for: w) { r in
                guard r == .OK else { return }
                for (k, u) in p.urls.enumerated() { self?.liveImport(u, at: NSPoint(x: board.visibleCenter.x + CGFloat(k) * 30, y: board.visibleCenter.y), board) }
            }
        }
        bar.autoresizingMask = [.minYMargin]
        let close = TextButton("✕ chiudi", size: 11.5, frame: NSRect(x: panel.frame.width - 90, y: ph - 26, width: 70, height: 18))
        close.autoresizingMask = [.minXMargin, .minYMargin]
        close.onClick = { [weak self] in self?.toggleLive(from: nil) }
        panel.addSubview(close)
        board.onImport = { [weak self, weak board] u, p in if let b = board { self?.liveImport(u, at: p, b) } }
        board.showVotes = false
        liveQuote = quote
        content.addSubview(panel)
        livePanel = panel
        liveBoard = board
        showLiveSpace(true)
        if !d.items.isEmpty { board.scrollToVisible(board.contentBounds) }
        window.makeFirstResponder(board)
    }

    private func liveImport(_ u: URL, at p: NSPoint, _ board: BoardView) {
        guard let imp = BoardImages.importImage(u, into: board.folder) else { NSSound.beep(); return }
        let k = min(1, 360 / max(imp.1.width, imp.1.height))
        board.add(BoardItem(id: UUID().uuidString, kind: "image", x: Double(p.x), y: Double(p.y), w: Double(imp.1.width * k), h: Double(imp.1.height * k), file: imp.0))
    }

    private var liveShown = false
    private func showLiveSpace(_ show: Bool) {
        guard liveShown != show, let ts = transcriptScroll else { return }
        liveShown = show
        var f = ts.frame
        f.size.height += show ? -liveHeight : liveHeight
        ts.frame = f
    }

    /// Destinatario e thread si fissano adesso; il testo parte solo quando il pacchetto grafico è pronto, nello stesso
    /// thread (punto 11). Se la preparazione fallisce la composizione resta lì.
    private func sendLive() {
        guard let b = liveBoard, b.items.contains(where: { $0.deleted != true }) else { NSSound.beep(); return }
        let c = current, thread = threadRoot, q = liveQuote
        let t = input.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        let panel = livePanel
        panel?.alphaValue = 0.5
        LiveMessages.send(b, to: c, replyTo: thread, quote: q?.text, quoteOf: q?.id) { [weak self] ok in
            guard let self = self else { return }
            panel?.alphaValue = 1
            guard ok else { self.core.alert("Il messaggio grafico non si è potuto preparare: la composizione è ancora qui."); return }
            if !t.isEmpty { self.core.sendText(t, to: c, replyTo: thread) }
            // si pulisce solo se si è ancora sulla stessa bozza
            if self.livePanel === panel {
                if self.input.stringValue.trimmingCharacters(in: .whitespacesAndNewlines) == t { self.input.stringValue = "" }
                self.closeLive()
            } else {
                self.drafts.removeValue(forKey: c.key + "|" + (thread ?? ""))
            }
        }
    }

    // MARK: - Bozze per conversazione e thread (revisione 3, punto 03)

    private struct Draft {
        var text: String
        var quote: (id: String, text: String, author: String)?
        var live: (folder: URL, items: [BoardItem], quote: (id: String, text: String)?)?
    }
    private var drafts: [String: Draft] = [:]
    private var draftKey: String { return current.key + "|" + (threadRoot ?? "") }
    private var restoring = false

    private func stashDraft() {
        guard !restoring else { return }
        let live = liveBoard.map { (folder: $0.folder, items: $0.items, quote: liveQuote) }
        let t = input.stringValue
        if t.isEmpty && pendingQuote == nil && live == nil { drafts.removeValue(forKey: draftKey) }
        else { drafts[draftKey] = Draft(text: t, quote: pendingQuote, live: live) }
        input.stringValue = ""
        pendingQuote = nil
        showQuoteBar(false)
        closeLive()
    }

    private func restoreDraft() {
        guard !restoring else { return }
        restoring = true
        defer { restoring = false }
        let d = drafts[draftKey]
        input.stringValue = d?.text ?? ""
        if let q = d?.quote { setQuote(id: q.id, text: q.text, author: q.author) } else { pendingQuote = nil; showQuoteBar(false) }
        if let l = d?.live { openLive(folder: l.folder, items: l.items, quote: l.quote) }
    }

    /// Tutti gli allegati della conversazione ancora presenti su disco (gli oscurati solo se già scoperti).
    private func attachmentsForPeek() -> [(id: String, url: URL)] {
        return (core.store.history[current.key] ?? []).compactMap { it in
            guard let p = it.filePath, it.deleted != true, FileManager.default.fileExists(atPath: p) else { return nil }
            if it.spoiler == true && !it.outgoing && !revealed.contains(it.id) { return nil }
            return (it.id, URL(fileURLWithPath: p))
        }
    }

    private func peek(from id: String?) {
        let list = attachmentsForPeek()
        let i = id.flatMap { m in list.firstIndex { $0.id == m } } ?? (list.count - 1)
        PeekController.shared.toggle(list.map { $0.url }, at: i)
    }

    @objc private func peekFromMenu(_ sender: NSMenuItem) { peek(from: sender.representedObject as? String) }
    @objc private func launchPlane() { PaperPlanes.shared.askLaunch() }
    @objc private func startMeeting() { Meeting.shared.start() }
    @objc private func openPinboard() { PinboardWindow.show() }
    @objc private func openPlane(_ s: NSMenuItem) { if let id = s.representedObject as? String { PaperPlanes.shared.open(id) } }
    @objc private func openReturned(_ s: NSMenuItem) {
        if let id = s.representedObject as? String, let p = PaperPlanes.shared.returned.first(where: { $0.id == id }) { PlaneMapWindow.open(p) }
    }
    @objc private func toggleColorMode() { Style.colorMode.toggle(); render() }
    @objc private func newConfronto() { Votazioni.shared.askNew(in: current, match: false) }
    @objc private func newMoodboard() { Votazioni.shared.askNew(in: current, match: true) }

    private var pollThumbs: [String: NSImage] = [:]

    private func pollThumb(_ p: Poll, _ i: Int) -> NSImage? {
        let k = p.id + "#\(i)"
        if let t = pollThumbs[k] { return t }
        // miniatura già ridotta, preparata in secondo piano: i render originali pesano decine di MB
        guard let f = p.files[safe: i], let img = Anteprime.thumbnail(for: Votazioni.shared.folder(p.id).appendingPathComponent(f).path, ready: { [weak self] in self?.scheduleRender() }),
              img.size.width > 0, img.size.height > 0 else { return nil }
        let s: CGFloat = 64
        let t = NSImage(size: NSSize(width: s, height: s))
        t.lockFocus()
        let k2 = max(s / img.size.width, s / img.size.height)
        let w = img.size.width * k2, h = img.size.height * k2
        img.draw(in: NSRect(x: (s - w) / 2, y: (s - h) / 2, width: w, height: h), from: .zero, operation: .sourceOver, fraction: 1)
        t.unlockFocus()
        pollThumbs[k] = t
        return t
    }

    private func attachFiles() {
        let p = NSOpenPanel()
        p.canChooseFiles = true
        p.canChooseDirectories = true
        p.allowsMultipleSelection = true
        p.prompt = "Invia"
        let spoil = NSButton(checkboxWithTitle: "Oscura (chi lo riceve clicca per vederlo)", target: nil, action: nil)
        spoil.frame = NSRect(x: 0, y: 0, width: 340, height: 30)
        p.accessoryView = spoil
        p.isAccessoryViewDisclosed = true
        let target = current
        let thread = threadRoot   // il thread in cui si è premuto Allega, anche se nel frattempo si cambia vista
        p.beginSheetModal(for: window) { [weak self] resp in
            guard resp == .OK else { return }
            self?.core.sendFiles(p.urls, to: target, spoiler: spoil.state == .on, replyTo: thread)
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

    @objc private func knockPeer(_ sender: NSMenuItem) {
        if let id = sender.representedObject as? String { Gesti.shared.knock(id) }
    }

    @objc private func fivePeer(_ sender: NSMenuItem) {
        if let id = sender.representedObject as? String { Gesti.shared.highFive(id) }
    }

    @objc private func nfcPeer(_ sender: NSMenuItem) {
        if let id = sender.representedObject as? String { NFCCenter.shared.challenge(id) }
    }

    @objc private func tokenPeer(_ sender: NSMenuItem) {
        if let id = sender.representedObject as? String { Gesti.shared.giveToken(id) }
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
        if let url = link as? URL {
            NSWorkspace.shared.open(url)   // link web nel testo
            return true
        }
        if let s = link as? String {
            let parts = s.components(separatedBy: "|")
            switch parts[0] {
            case "thread":
                if parts.count > 1 { openThread(parts[1]) }
                return true
            case "back":
                threadRoot = nil
                render()
                return true
            case "spoiler":
                if parts.count > 1 { revealed.insert(parts[1]); render(); scrollToMessage(parts[1]) }
                return true
            case "poll":
                if parts.count > 1 { PollWindowController.open(parts[1]) }
                return true
            case "live":
                if parts.count > 1, let it = (core.store.history[current.key] ?? []).first(where: { $0.id == parts[1] }) { toggleLive(from: it) }
                return true
            case "task":
                if parts.count > 2, let line = Int(parts[2]) { core.toggleTask(parts[1], line: line, in: current) }
                return true
            case "editseen":
                if parts.count > 1 { core.ackEdit(parts[1], in: current) }
                return true
            case "ack":
                if parts.count > 1 { core.sendAck(parts[1], in: current) }
                return true
            case "nudge":
                if parts.count > 1 { core.nudge(parts[1], in: current) }
                return true
            case "rev":
                if parts.count > 1, let it = (core.store.history[current.key] ?? []).first(where: { $0.id == parts[1] }),
                   let path = it.filePath, FileManager.default.fileExists(atPath: path) {
                    LavagnaWindowController.open(path: path, convKey: current.key, msgId: it.id, author: "", review: true)
                } else {
                    core.alert("Il file di questa revisione non è più su questo Mac.")
                }
                return true
            case "dec":
                DecisioniWindowController.shared.show(convKey: current.key)
                return true
            case "goto":
                if parts.count > 1, !scrollToMessage(parts[1]) { core.alert("Il messaggio citato non c'è più in questa chat.") }
                return true
            case "react":
                if parts.count > 2 { core.toggleReaction(parts[1], in: current, parts[2]) }
                return true
            case "unsched":
                if parts.count > 1 { core.cancelScheduled(parts[1]) }
                return true
            case "sendcalc":
                if parts.count > 1, let it = (core.store.history[current.key] ?? []).first(where: { $0.id == parts[1] }) {
                    core.sendText("🧮 " + (it.localQuery ?? "") + "\n" + (it.text ?? ""), to: current, replyTo: threadRoot)
                }
                return true
            case "delcalc":
                if parts.count > 1 { core.removeLocal(parts[1], in: current) }
                return true
            default:
                break
            }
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
            case "print":
                if let err = PrintPlusLink.print([url]) { core.alert(err) }
            case "review":
                let mid = transcript.textStorage.flatMap { $0.attribute(ChatWindowController.msgKey, at: charIndex, effectiveRange: nil) as? String }
                LavagnaWindowController.open(path: url.path, convKey: current.key, msgId: mid, author: "", review: true)
            case "annota":
                let mid = transcript.textStorage.flatMap { $0.attribute(ChatWindowController.msgKey, at: charIndex, effectiveRange: nil) as? String }
                let who = mid.flatMap { m in (core.store.history[current.key] ?? []).first { $0.id == m } }.map { $0.outgoing ? "te" : $0.fromName } ?? ""
                LavagnaWindowController.open(path: url.path, convKey: current.key, msgId: mid, author: who)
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
              let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }), it.deleted != true,
              it.local != true else { return menu }
        let m = NSMenu()
        m.autoenablesItems = false
        func add(_ title: String, _ sel: Selector) {
            let i = NSMenuItem(title: title, action: sel, keyEquivalent: "")
            i.target = self
            i.representedObject = id
            m.addItem(i)
        }
        // testo selezionato dentro questo messaggio: risposta solo a quella frase
        let sel = view.selectedRange()
        if sel.length > 0, it.text != nil,
           let r = msgRange(id, in: storage), NSIntersectionRange(r, sel).length == sel.length {
            let phrase = (storage.string as NSString).substring(with: sel)
            let i = NSMenuItem(title: "Rispondi a questa frase", action: #selector(replyToPhrase(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = [id, phrase, it.outgoing ? "te stesso" : it.fromName]
            m.addItem(i)
        }
        if it.replyTo == nil && threadRoot == nil { add("Rispondi nel thread", #selector(replyInThread(_:))) }
        if it.text != nil { add("Registra decisione…", #selector(registerDecision(_:))) }
        add(Meeting.shared.contains(current.key, id) ? "Togli dalla riunione" : "Aggiungi alla riunione", #selector(toggleMeeting(_:)))
        add("Metti sulla Pinboard", #selector(pinToBoard(_:)))
        let react = NSMenuItem(title: "Reazione", action: nil, keyEquivalent: "")
        let rm = NSMenu()
        for e in AppCore.reactionEmoji {
            let i = NSMenuItem(title: e == "nutria" ? "La nutria approva" : e, action: #selector(reactFromMenu(_:)), keyEquivalent: "")
            if e == "nutria" { i.image = ChatWindowController.nutriaImage(16) }
            i.target = self
            i.representedObject = id + "|" + e
            i.state = (it.reactions?[e]?.contains(core.myId) ?? false) ? .on : .off
            rm.addItem(i)
        }
        react.submenu = rm
        m.addItem(react)
        let remind = NSMenuItem(title: "Ricordamelo", action: nil, keyEquivalent: "")
        let rem = NSMenu()
        for (title, tag) in [("Tra 1 ora", 1), ("Oggi alle 15:00", 2), ("Domani alle 9:00", 3), ("Lunedì alle 9:00", 4), ("Scegli giorno e ora…", 5)] {
            let i = NSMenuItem(title: title, action: #selector(remindFromMenu(_:)), keyEquivalent: "")
            i.target = self
            i.tag = tag
            i.representedObject = id
            if tag == 2 && Calendar.current.component(.hour, from: Date()) >= 15 { i.isEnabled = false }
            rem.addItem(i)
        }
        remind.submenu = rem
        m.addItem(remind)
        m.addItem(.separator())
        if it.outgoing && it.text != nil { add(it.askAck == true ? "Non chiedere più «Ricevuto»" : "Chiedi conferma «Ricevuto»", #selector(toggleAskAck(_:))) }
        if it.outgoing && !core.missing(for: it, in: current).isEmpty {
            add(it.askAck == true ? "Sollecita chi non ha confermato" : "Sollecita chi non ha letto", #selector(nudgeFromMenu(_:)))
        }
        if it.outgoing && it.text != nil { add("Modifica messaggio…", #selector(editMessage(_:))) }
        if it.outgoing { add("Elimina per tutti…", #selector(deleteMessage(_:))) }
        let run = mergeRun(endingAt: it)
        if run.count >= 2 {
            let i = NSMenuItem(title: "Unisci con i \(run.count - 1) messaggi precedenti", action: #selector(mergeFromMenu(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = run.map { $0.id }
            m.addItem(i)
        }
        if it.outgoing && it.fileName != nil {
            add(it.spoiler == true ? "Togli l'oscuramento" : "Oscura per gli altri", #selector(toggleSpoiler(_:)))
        }
        add(it.pinned == true ? "Togli dai fissati" : "Fissa in alto", #selector(togglePin(_:)))
        if it.filePath != nil, it.deleted != true {
            let pk = NSMenuItem(title: "Anteprima (barra spaziatrice)", action: #selector(peekFromMenu(_:)), keyEquivalent: "")
            pk.target = self
            pk.representedObject = id
            m.insertItem(pk, at: 0)
            m.insertItem(.separator(), at: 1)
        }
        if let path = it.filePath, PrintPlusLink.canPrint(path), it.deleted != true {
            let ann = NSMenuItem(title: "Annota sulla lavagna…", action: #selector(annotaFromMenu(_:)), keyEquivalent: "")
            ann.target = self
            ann.representedObject = [id, path, "0"]
            m.insertItem(ann, at: 0)
            let cg = NSMenuItem(title: "Contagocce…", action: #selector(annotaFromMenu(_:)), keyEquivalent: "")
            cg.target = self
            cg.representedObject = [id, path, "1"]
            m.insertItem(cg, at: 1)
            m.insertItem(.separator(), at: 2)
        }
        if let path = it.filePath, PrintPlusLink.canPrint(path) {
            let i = NSMenuItem(title: "Stampa con Print+…", action: #selector(printWithPrintPlus(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = path
            i.isEnabled = PrintPlusLink.isInstalled
            if !i.isEnabled { i.toolTip = "Print+ non è installata su questo Mac" }
            m.insertItem(i, at: 0)
            m.insertItem(.separator(), at: 1)
        }
        if let t = it.text {
            let i = NSMenuItem(title: "Copia testo", action: #selector(copyText(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = t
            m.addItem(i)
        }
        return m
    }

    private func msgRange(_ id: String, in storage: NSTextStorage) -> NSRange? {
        var found: NSRange?
        storage.enumerateAttribute(ChatWindowController.msgKey, in: NSRange(location: 0, length: storage.length), options: []) { v, r, stop in
            if (v as? String) == id { found = r; stop.pointee = true }
        }
        return found
    }

    @objc private func toggleAskAck(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String, let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }) else { return }
        core.setAskAck(id, in: current, it.askAck != true)
    }

    @objc private func nudgeFromMenu(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        core.nudge(id, in: current)
    }

    @objc private func pinToBoard(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String, let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }) else { return }
        PinboardWindow.pin(it, convKey: current.key)
    }

    @objc private func toggleMeeting(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        Meeting.shared.toggle(current.key, id)
    }

    @objc private func registerDecision(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String,
              let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }) else { return }
        Decisioni.shared.ask(convKey: current.key, text: it.text ?? "", msgId: id)
    }

    @objc private func replyToPhrase(_ sender: NSMenuItem) {
        guard let a = sender.representedObject as? [String], a.count == 3 else { return }
        setQuote(id: a[0], text: a[1], author: a[2])
    }

    /// I miei messaggi di testo consecutivi che finiscono con questo (massimo 10), nello stesso thread.
    private func mergeRun(endingAt it: ChatItem) -> [ChatItem] {
        func ok(_ x: ChatItem) -> Bool {
            return x.outgoing && x.fromId == core.myId && x.text != nil && x.fileName == nil && x.deleted != true
                && x.local != true && x.system != true
        }
        guard ok(it) else { return [] }
        let list = (core.store.history[current.key] ?? []).filter { $0.replyTo == it.replyTo && $0.local != true }
        guard let idx = list.firstIndex(where: { $0.id == it.id }) else { return [] }
        // il primo messaggio riceve il testo, gli altri spariscono: quelli che spariscono non devono avere risposte in thread
        func noReplies(_ x: ChatItem) -> Bool { return core.replies(to: x.id, in: current.key).isEmpty }
        guard noReplies(it) else { return [] }
        var run = [it]
        var i = idx - 1
        while i >= 0, run.count < 10, ok(list[i]), noReplies(run[0]) {
            run.insert(list[i], at: 0)
            i -= 1
        }
        return run
    }

    @objc private func mergeFromMenu(_ sender: NSMenuItem) {
        guard let ids = sender.representedObject as? [String] else { return }
        core.mergeMessages(ids, in: current)
    }

    @objc private func toggleSpoiler(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String,
              let it = (core.store.history[current.key] ?? []).first(where: { $0.id == id }) else { return }
        core.setSpoiler(id, in: current, it.spoiler != true)
    }

    @objc private func annotaFromMenu(_ sender: NSMenuItem) {
        guard let a = sender.representedObject as? [String], a.count == 3 else { return }
        guard FileManager.default.fileExists(atPath: a[1]) else { core.alert("Il file non si trova più in questa posizione:\n" + a[1]); return }
        let it = (core.store.history[current.key] ?? []).first { $0.id == a[0] }
        LavagnaWindowController.open(path: a[1], convKey: current.key, msgId: a[0], author: it.map { $0.outgoing ? "te" : $0.fromName } ?? "",
                                     picker: a[2] == "1")
    }

    @objc private func printWithPrintPlus(_ sender: NSMenuItem) {
        guard let path = sender.representedObject as? String else { return }
        guard FileManager.default.fileExists(atPath: path) else {
            core.alert("Il file non si trova più in questa posizione:\n" + path)
            return
        }
        if let err = PrintPlusLink.print([URL(fileURLWithPath: path)]) { core.alert(err) }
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

    @objc private func replyInThread(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        openThread(id)
    }

    private func openThread(_ id: String) {
        threadRoot = id
        query = ""
        search.stringValue = ""
        render()
        window.makeFirstResponder(input)
    }

    @objc private func reactFromMenu(_ sender: NSMenuItem) {
        guard let s = sender.representedObject as? String else { return }
        let p = s.components(separatedBy: "|")
        if p.count == 2 { core.toggleReaction(p[0], in: current, p[1]) }
    }

    @objc private func remindFromMenu(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        let cal = Calendar.current
        let now = Date()
        func at(_ day: Date, _ h: Int) -> Date? {
            var c = cal.dateComponents([.year, .month, .day], from: day)
            c.hour = h; c.minute = 0
            return cal.date(from: c)
        }
        var when: Date?
        switch sender.tag {
        case 1: when = now.addingTimeInterval(3600)
        case 2: when = at(now, 15)
        case 3: when = cal.date(byAdding: .day, value: 1, to: now).flatMap { at($0, 9) }
        case 4:
            var d = cal.date(byAdding: .day, value: 1, to: now) ?? now
            while cal.component(.weekday, from: d) != 2 { d = cal.date(byAdding: .day, value: 1, to: d) ?? d }
            when = at(d, 9)
        default:
            when = ChatWindowController.askDate(title: "Ricordamelo", message: "Quando vuoi il promemoria?",
                                               initial: now.addingTimeInterval(3600))
        }
        guard let w = when, w > now else { return }
        core.remind(id, in: current, at: w)
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE d MMMM 'alle' HH:mm"
        metaLabel.attributedStringValue = Style.label("Promemoria impostato: " + f.string(from: w), size: 11, color: Style.accent)
    }

    /// Chiede giorno e ora (nil = annullato).
    static func askDate(title: String, message: String, initial: Date) -> Date? {
        let picker = NSDatePicker(frame: NSRect(x: 0, y: 0, width: 220, height: 26))
        picker.datePickerStyle = .textFieldAndStepper
        picker.datePickerElements = [.yearMonthDay, .hourMinute]
        picker.locale = Locale(identifier: "it_IT")
        picker.minDate = Date()
        picker.dateValue = initial
        let a = NSAlert()
        a.messageText = title
        a.informativeText = message
        a.addButton(withTitle: "OK")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = picker
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return nil }
        return picker.dateValue
    }

    /// La nutria che approva (disegnata dall'app: funziona su tutti i macOS, anche Mojave).
    static func nutriaImage(_ size: CGFloat) -> NSImage {
        let img = NSImage(size: NSSize(width: size, height: size), flipped: false) { r in
            let s = r.width / 32
            func rect(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat) -> NSRect {
                return NSRect(x: x * s, y: y * s, width: w * s, height: h * s)
            }
            let fur = NSColor(calibratedRed: 0.52, green: 0.36, blue: 0.22, alpha: 1)
            let dark = NSColor(calibratedRed: 0.30, green: 0.20, blue: 0.12, alpha: 1)
            // orecchie
            fur.setFill()
            NSBezierPath(ovalIn: rect(5, 21, 7, 7)).fill()
            NSBezierPath(ovalIn: rect(17, 21, 7, 7)).fill()
            // testa
            NSBezierPath(ovalIn: rect(3, 4, 23, 22)).fill()
            // muso più chiaro
            NSColor(calibratedRed: 0.72, green: 0.58, blue: 0.44, alpha: 1).setFill()
            NSBezierPath(ovalIn: rect(8, 6, 13, 10)).fill()
            // occhi
            NSColor.black.setFill()
            NSBezierPath(ovalIn: rect(9, 17, 3, 3.4)).fill()
            NSBezierPath(ovalIn: rect(17, 17, 3, 3.4)).fill()
            // naso
            dark.setFill()
            NSBezierPath(roundedRect: rect(12.2, 12.6, 4.6, 3), xRadius: 1.4 * s, yRadius: 1.4 * s).fill()
            // i famosi denti arancioni
            NSColor(calibratedRed: 0.96, green: 0.52, blue: 0.10, alpha: 1).setFill()
            NSBezierPath(roundedRect: rect(12.4, 6.6, 2, 4.6), xRadius: 0.5 * s, yRadius: 0.5 * s).fill()
            NSBezierPath(roundedRect: rect(14.6, 6.6, 2, 4.6), xRadius: 0.5 * s, yRadius: 0.5 * s).fill()
            // baffi
            dark.setStroke()
            let w = NSBezierPath()
            w.lineWidth = 0.7 * s
            for (y1, y2) in [(12.0, 13.0), (10.5, 10.0)] {
                w.move(to: NSPoint(x: 9 * s, y: CGFloat(y1) * s)); w.line(to: NSPoint(x: 3 * s, y: CGFloat(y2) * s))
                w.move(to: NSPoint(x: 20 * s, y: CGFloat(y1) * s)); w.line(to: NSPoint(x: 26 * s, y: CGFloat(y2) * s))
            }
            w.stroke()
            // pollice in su: pollice inclinato sopra il pugno, dita a righe
            let thumb = NSColor(calibratedRed: 1.0, green: 0.80, blue: 0.30, alpha: 1)
            NSGraphicsContext.saveGraphicsState()
            let t = NSAffineTransform()
            t.translateX(by: 23.2 * s, yBy: 9.5 * s)
            t.rotate(byDegrees: 18)
            t.concat()
            let up = NSBezierPath(roundedRect: NSRect(x: -1.8 * s, y: 0, width: 3.8 * s, height: 8.5 * s), xRadius: 1.7 * s, yRadius: 1.7 * s)
            up.lineWidth = 0.8 * s
            thumb.setFill(); up.fill()
            dark.setStroke(); up.stroke()
            NSGraphicsContext.restoreGraphicsState()
            let fist = NSBezierPath(roundedRect: rect(21.5, 1.5, 10, 9), xRadius: 2.2 * s, yRadius: 2.2 * s)
            fist.lineWidth = 0.8 * s
            thumb.setFill(); fist.fill()
            dark.setStroke(); fist.stroke()
            let fingers = NSBezierPath()
            fingers.lineWidth = 0.6 * s
            for y: CGFloat in [4.0, 6.2, 8.4] {
                fingers.move(to: NSPoint(x: 26 * s, y: y * s))
                fingers.line(to: NSPoint(x: 31.2 * s, y: y * s))
            }
            fingers.stroke()
            return true
        }
        return img
    }

    // MARK: - Messaggi programmati

    private func scheduleCurrentText() {
        let t = input.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else {
            core.alert("Scrivi prima il messaggio, poi scegli quando inviarlo.")
            return
        }
        var c = Calendar.current.dateComponents([.year, .month, .day], from: Date().addingTimeInterval(86400))
        c.hour = 9; c.minute = 0
        guard let when = ChatWindowController.askDate(title: "Programma l'invio",
                                                      message: "Il messaggio parte da questo Mac all'ora scelta: il Mac deve essere acceso (se è spento, parte appena si riaccende).",
                                                      initial: Calendar.current.date(from: c) ?? Date()) else { return }
        if when <= Date() {
            sendText()
            return
        }
        core.schedule(t, to: current, at: when, replyTo: threadRoot)
        input.stringValue = ""
    }

    private func appendScheduled(to out: NSMutableAttributedString) {
        let list = core.store.scheduled.filter { $0.convKey == current.key }.sorted { $0.at < $1.at }
        guard !list.isEmpty else { return }
        let p = NSMutableParagraphStyle()
        p.firstLineHeadIndent = ChatWindowController.rientro
        p.headIndent = ChatWindowController.rientro
        p.paragraphSpacingBefore = 14
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEE d/M 'alle' HH:mm"
        for m in list {
            let line = NSMutableAttributedString()
            line.append(Style.label((m.sospeso.map { "Sospeso (" + $0 + "), era per " } ?? "Programmato ") + f.string(from: m.at) + ":  ",
                                    size: 11, color: Style.muted, spacing: 0.3, medium: true))
            line.append(NSAttributedString(string: m.text + "   ", attributes: [.font: Style.font(12.5), .foregroundColor: Style.muted]))
            line.append(NSAttributedString(string: "Annulla", attributes: [.font: Style.font(11.5, medium: true),
                                                                          .foregroundColor: Style.accent, .link: "unsched|" + m.id]))
            line.append(NSAttributedString(string: "\n"))
            line.addAttribute(.paragraphStyle, value: p, range: NSRange(location: 0, length: line.length))
            out.append(line)
        }
    }

    /// Risultato di un calcolo: riquadro visibile solo qui, con "Invia in chat" ed "Elimina".
    private func appendCalc(_ it: ChatItem, to out: NSMutableAttributedString) {
        let p = NSMutableParagraphStyle()
        p.paragraphSpacingBefore = 16
        p.headIndent = ChatWindowController.rientro
        p.firstLineHeadIndent = ChatWindowController.rientro
        let head = NSMutableAttributedString()
        head.append(Style.label((it.localQuery ?? "Calcolo") + "   ·   solo per te", size: 11, color: Style.muted, spacing: 0.4, medium: true))
        head.append(NSAttributedString(string: "\n"))
        head.addAttribute(.paragraphStyle, value: p, range: NSRange(location: 0, length: head.length))
        out.append(head)
        let bp = NSMutableParagraphStyle()
        bp.paragraphSpacingBefore = 4
        bp.headIndent = ChatWindowController.rientro
        bp.firstLineHeadIndent = ChatWindowController.rientro
        bp.lineSpacing = 2
        out.append(NSAttributedString(string: (it.text ?? "") + "\n", attributes: [
            .font: NSFont.userFixedPitchFont(ofSize: 12) ?? Style.font(12), .foregroundColor: Style.ink,
            .backgroundColor: Style.accent.withAlphaComponent(0.05), .paragraphStyle: bp]))
        let lp = NSMutableParagraphStyle()
        lp.paragraphSpacingBefore = 4
        lp.firstLineHeadIndent = ChatWindowController.rientro
        let links = NSMutableAttributedString()
        links.append(NSAttributedString(string: "Invia in chat", attributes: [.font: Style.font(11.5, medium: true),
                                        .foregroundColor: Style.accent, .link: "sendcalc|" + it.id, .paragraphStyle: lp]))
        links.append(NSAttributedString(string: "     ", attributes: [.paragraphStyle: lp]))
        links.append(NSAttributedString(string: "Elimina", attributes: [.font: Style.font(11.5, medium: true),
                                        .foregroundColor: Style.muted, .link: "delcalc|" + it.id, .paragraphStyle: lp]))
        links.append(NSAttributedString(string: "\n", attributes: [.paragraphStyle: lp]))
        out.append(links)
    }

    // MARK: - Formattazione: *grassetto*, _corsivo_, `codice`, elenchi con "- ", link

    /// Parti di testo scritte tra ||…|| (spoiler).
    static let spoilerKey = NSAttributedString.Key("hpSpoiler")

    // si preparano una volta sola: ricrearle per ognuno dei 400 messaggi era il grosso del tempo di ogni ridisegno
    private static let reCode = try? NSRegularExpression(pattern: "`([^`\n]+)`")
    private static let reBold = try? NSRegularExpression(pattern: "(?<![\\w*])\\*([^*\n]+)\\*(?![\\w*])")
    private static let reItalic = try? NSRegularExpression(pattern: "(?<![\\w_])_([^_\n]+)_(?![\\w_])")
    private static let reSpoiler = try? NSRegularExpression(pattern: "\\|\\|([^|\n]+?)\\|\\|")
    private static let linkDetector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue)

    /// Aria sopra il primo e sotto l'ultimo capoverso, per il fondo dei miei messaggi.
    static func aria(_ s: NSMutableAttributedString, sopra: CGFloat, sotto: CGFloat) {
        guard s.length > 0 else { return }
        let ns = s.string as NSString
        let first = ns.paragraphRange(for: NSRange(location: 0, length: 0)), last = ns.paragraphRange(for: NSRange(location: s.length - 1, length: 0))
        func change(_ r: NSRange, _ f: (NSMutableParagraphStyle) -> Void) {
            guard let p = (s.attribute(.paragraphStyle, at: r.location, effectiveRange: nil) as? NSParagraphStyle)?.mutableCopy() as? NSMutableParagraphStyle else { return }
            f(p)
            s.addAttribute(.paragraphStyle, value: p, range: r)
        }
        change(first) { $0.paragraphSpacingBefore += sopra }
        change(last) { $0.paragraphSpacing += sotto }
    }

    static func formatted(_ text: String, body: NSParagraphStyle) -> NSMutableAttributedString {
        let base: [NSAttributedString.Key: Any] = [.font: Style.font(corpo), .foregroundColor: Style.ink, .paragraphStyle: body]
        // elenchi: "- " o "* " a inizio riga diventano "•  "
        let lines = text.components(separatedBy: "\n").map { l -> String in
            if l.hasPrefix("- ") || l.hasPrefix("* ") { return "•  " + l.dropFirst(2) }
            return l
        }
        let s = NSMutableAttributedString(string: lines.joined(separator: "\n"), attributes: base)
        func apply(_ re: NSRegularExpression?, _ mark: Character, _ attrs: @autoclosure () -> [NSAttributedString.Key: Any]) {
            guard let re = re, text.contains(mark) else { return }
            let attrs = attrs()
            while let m = re.firstMatch(in: s.string, options: [], range: NSRange(location: 0, length: s.length)) {
                let inner = m.range(at: 1)
                let content = s.attributedSubstring(from: inner).mutableCopy() as! NSMutableAttributedString
                content.addAttributes(attrs, range: NSRange(location: 0, length: content.length))
                s.replaceCharacters(in: m.range, with: content)
            }
        }
        apply(ChatWindowController.reCode, "`", [.font: NSFont.userFixedPitchFont(ofSize: 12.5) ?? Style.font(12.5),
                               .backgroundColor: Style.accent.withAlphaComponent(0.08)])
        apply(ChatWindowController.reBold, "*", [.font: Style.font(corpo, medium: true)])
        apply(ChatWindowController.reItalic, "_", [.font: NSFontManager.shared.convert(Style.font(corpo), toHaveTrait: .italicFontMask)])
        apply(ChatWindowController.reSpoiler, "|", [ChatWindowController.spoilerKey: true])
        // link cliccabili
        if text.contains("."), let det = ChatWindowController.linkDetector {
            for m in det.matches(in: s.string, options: [], range: NSRange(location: 0, length: s.length)) {
                if let u = m.url { s.addAttributes([.link: u, .underlineStyle: NSUnderlineStyle.single.rawValue], range: m.range) }
            }
        }
        return s
    }

    @objc private func copyText(_ sender: NSMenuItem) {
        guard let t = sender.representedObject as? String else { return }
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(t, forType: .string)
    }

    func textView(_ textView: NSTextView, clickedOn cell: NSTextAttachmentCellProtocol, in cellFrame: NSRect, at charIndex: Int) {
        guard let storage = textView.textStorage, charIndex < storage.length else { return }
        let link = storage.attribute(.link, at: charIndex, effectiveRange: nil)
        if let url = link as? URL { reveal(url); return }
        if let s = link as? String, s.hasPrefix("poll|") {
            PollWindowController.open(String(s.dropFirst(5)))
            return
        }
        // anteprima: apre il file
        if let s = link as? String, s.hasPrefix("open|") {
            let path = String(s.dropFirst(5))
            if FileManager.default.fileExists(atPath: path) {
                NSWorkspace.shared.open(URL(fileURLWithPath: path))
            } else {
                core.alert("Il file non si trova più in questa posizione:\n" + path)
            }
        }
    }

    /// Più anteprime pronte insieme = un solo ridisegno.
    private var renderScheduled = false
    private func scheduleRender() {
        guard !renderScheduled else { return }
        renderScheduled = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [weak self] in
            guard let self = self else { return }
            self.renderScheduled = false
            if self.window.isVisible { self.render() }
        }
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
        Ricorrenze.greetIfNeeded(on: content)
    }

    func windowDidResignKey(_ notification: Notification) {
        core.visibleConvKey = nil
    }

    func windowWillClose(_ notification: Notification) {
        core.visibleConvKey = nil
    }

    /// Chi sta leggendo l'ultimo messaggio lo tiene sott'occhio anche mentre cambia le misure della finestra.
    func windowWillResize(_ sender: NSWindow, to frameSize: NSSize) -> NSSize {
        if let ts = transcriptScroll, let doc = ts.documentView { 
            midY = ts.contentView.bounds.origin.y
            atEnd = (endY >= 0 && midY >= endY - 40) || doc.frame.height - ts.contentView.bounds.maxY <= 40
        }
        return frameSize
    }

    func windowDidResize(_ notification: Notification) {
        buildSidebar()
        layoutHead()
        if atEnd { toEnd() } else if let ts = transcriptScroll { ts.contentView.scroll(to: NSPoint(x: 0, y: midY)); ts.reflectScrolledClipView(ts.contentView) }
    }
}
