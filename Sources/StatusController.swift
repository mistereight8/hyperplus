import Cocoa

/// Icona nella barra dei menu: menu principale e trascinamento dei file.
final class StatusController: NSObject, NSMenuDelegate, NSWindowDelegate, NSDraggingDestination {
    let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
    let mainMenu = NSMenu()
    private var pendingFiles: [URL] = []
    private var pendingText: String?

    private var core: AppCore { return AppCore.shared }

    override init() {
        super.init()
        mainMenu.delegate = self
        mainMenu.autoenablesItems = false
        // clic sinistro = apre la chat; clic destro (o ctrl-clic) = menu con impostazioni e il resto
        item.button?.target = self
        item.button?.action = #selector(statusClicked(_:))
        item.button?.sendAction(on: [.leftMouseUp, .rightMouseUp])
        item.button?.toolTip = "Hyper+ – clic: chat · clic destro: menu · trascina qui file o cartelle da inviare"
        updateIcon()
        setupDrop()
        DispatchQueue.main.async { self.setupDrop() }   // la finestra del pulsante a volte nasce dopo
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: .pfChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: .dbChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(incoming(_:)), name: .incomingMessage, object: nil)
        updateExtraIcons()
        // ogni 5 minuti: a mezzanotte l'arco torna vuoto e le scadenze passano al giorno dopo
        Timer.scheduledTimer(withTimeInterval: 300, repeats: true) { [weak self] _ in self?.updateExtraIcons() }
        Finestre.shared.start()
    }

    // MARK: - Anteprima dei messaggi in arrivo sotto il "+"

    private var preview: NSPopover?
    private var previewConv: String?
    private var previewCount = 0
    private var previewTimer: Timer?

    @objc private func incoming(_ n: Notification) {
        guard let info = n.userInfo, let title = info["title"] as? String, let body = info["body"] as? String,
              let conv = info["conv"] as? String, let button = item.button else { return }
        if preview?.isShown == true { previewCount += 1 } else { previewCount = 1 }
        previewConv = conv
        let more = previewCount > 1 ? "  ·  +\(previewCount - 1) altri" : ""
        let vc = NSViewController()
        let v = PreviewView(frame: NSRect(x: 0, y: 0, width: 300, height: 74))
        v.onClick = { [weak self] in self?.openPreview() }
        let t = NSTextField(labelWithString: title + more)
        t.font = Style.font(12.5, medium: true)
        t.textColor = Style.ink
        t.lineBreakMode = .byTruncatingTail
        t.frame = NSRect(x: 14, y: 46, width: 272, height: 18)
        v.addSubview(t)
        let b = NSTextField(wrappingLabelWithString: body)
        b.font = Style.font(12)
        b.textColor = Style.muted
        b.maximumNumberOfLines = 2
        b.lineBreakMode = .byTruncatingTail
        b.frame = NSRect(x: 14, y: 8, width: 272, height: 36)
        v.addSubview(b)
        vc.view = v
        preview?.close()
        let p = NSPopover()
        p.behavior = .applicationDefined
        p.animates = true
        p.contentViewController = vc
        p.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
        preview = p
        previewTimer?.invalidate()
        previewTimer = Timer.scheduledTimer(withTimeInterval: 7, repeats: false) { [weak self] _ in
            self?.preview?.close()
            self?.previewCount = 0
        }
    }

    private func openPreview() {
        preview?.close()
        previewCount = 0
        ChatWindowController.shared.show(convKey: previewConv)
    }

    private func setupDrop() {
        guard let w = item.button?.window else { return }
        w.registerForDraggedTypes([.fileURL, .string])
        w.delegate = self
    }

    @objc private func changed() {
        updateIcon()
        updateExtraIcons()
    }

    // MARK: - Icone Pratiche (△), Da fare (○) e Accessi (arco)

    private var praticheItem: NSStatusItem?
    private var todoItem: NSStatusItem?
    private var timbraItem: NSStatusItem?
    private let timbraMenu = NSMenu()

    /// Le icone compaiono a sinistra del "+": prima △ Pratiche (solo Signorotto + Partners), poi ○ Da fare.
    private func updateExtraIcons() {
        let bar = NSStatusBar.system
        let wantPratiche = core.isSP
        // l'ordine di creazione decide la posizione: se cambia △ si ricrea anche ○
        if wantPratiche != (praticheItem != nil) {
            if let t = todoItem { bar.removeStatusItem(t); todoItem = nil }
            if let p = praticheItem { bar.removeStatusItem(p); praticheItem = nil }
            if wantPratiche {
                let p = bar.statusItem(withLength: NSStatusItem.squareLength)
                p.button?.target = self
                p.button?.action = #selector(openPratiche)
                p.button?.toolTip = "Hyper+ — Pratiche"
                praticheItem = p
            }
        }
        if todoItem == nil {
            let t = bar.statusItem(withLength: NSStatusItem.squareLength)
            t.button?.target = self
            t.button?.action = #selector(openTodo)
            t.button?.toolTip = "Hyper+ — Da fare"
            todoItem = t
        }
        if timbraItem == nil {
            let t = bar.statusItem(withLength: NSStatusItem.squareLength)
            t.button?.toolTip = "Hyper+ — Accessi"
            timbraMenu.delegate = self
            timbraMenu.autoenablesItems = false
            t.menu = timbraMenu
            timbraItem = t
        }
        let db = SharedDB.shared
        let praticheDot = db.records("pratiche", deleted: false).contains { r in
            if let i = DateText.days(Pratica.integraEntro(r)), i <= 7 { return true }   // anche se il termine è passato
            guard !Pratica.closed(r) else { return false }
            return ["fine", "consegna"].contains { k in DateText.days(SharedDB.val(r, k)).map { $0 >= 0 && $0 <= (k == "fine" ? 7 : 1) } ?? false }
        }
        let todoHot = db.records("todo", deleted: false).contains { r in
            guard SharedDB.val(r, "fatto") != "1", let d = DateText.days(SharedDB.val(r, "entro")) else { return false }
            return d <= 1
        }
        praticheItem?.button?.image = StatusController.praticheIcon(dot: praticheDot)
        todoItem?.button?.image = StatusController.todoIcon(hot: todoHot)
        let stato: StatusController.StatoAccessi
        switch core.lastPunchToday() {
        case "entrata"?: stato = .dentro
        case "uscita"?: stato = .uscito
        default: stato = .fuori
        }
        timbraItem?.button?.image = StatusController.accessiIcon(stato, dot: !core.missingPunches().isEmpty)
        timbraItem?.button?.toolTip = "Hyper+ — Accessi" + (stato == .dentro ? " · entrata timbrata" : stato == .uscito ? " · uscita timbrata" : "")
    }

    // MARK: Disegno delle icone
    //
    // Stessa grammatica del "+": griglia 18×18, tratto 1,7 pt, estremità tagliate, solo forme pure.
    // Un solo segnale d'avviso per tutte: il pallino in alto a destra, nel colore della barra, con la forma
    // scavata attorno perché non si incolli alla linea (il colore resta solo al puntino ciano/magenta dell'arco). Senza colori l'icona resta "template" (la colora
    // macOS, anche quando il menu è aperto); con un colore si disegna con l'inchiostro della barra
    // del momento, chiara o scura, letto a ogni disegno.

    /// Inchiostro della barra dei menu nel contesto di disegno attuale.
    private static func barInk() -> NSColor {
        if #available(macOS 10.14, *),
           NSAppearance.current.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua { return .white }
        return .black
    }

    /// `draw` riceve l'inchiostro da usare per le linee.
    private static func barIcon(colored: Bool, dot: Bool, _ draw: @escaping (NSColor) -> Void) -> NSImage {
        let template = !colored
        let img = NSImage(size: NSSize(width: 18, height: 18), flipped: false) { _ in
            let ink = template ? NSColor.black : barInk()
            draw(ink)
            if dot, let ctx = NSGraphicsContext.current {
                ctx.saveGraphicsState()
                ctx.compositingOperation = .clear
                NSBezierPath(ovalIn: NSRect(x: 10.6, y: 10.6, width: 8, height: 8)).fill()
                ctx.restoreGraphicsState()
                ink.setFill()
                NSBezierPath(ovalIn: NSRect(x: 12.1, y: 12.1, width: 5, height: 5)).fill()
            }
            return true
        }
        img.isTemplate = template
        if !template { img.cacheMode = .never }   // la barra può passare da chiara a scura
        return img
    }

    private static func line() -> NSBezierPath {
        let p = NSBezierPath()
        p.lineWidth = 1.7
        p.lineCapStyle = .butt
        p.lineJoinStyle = .miter
        return p
    }

    /// Pratiche: triangolo, otticamente un po' più grande delle altre forme (i triangoli sembrano più piccoli).
    static func praticheIcon(dot: Bool) -> NSImage {
        return barIcon(colored: false, dot: dot) { ink in
            ink.setStroke()
            let p = line()
            p.move(to: NSPoint(x: 9, y: 15.6))
            p.line(to: NSPoint(x: 16.1, y: 2.6))
            p.line(to: NSPoint(x: 1.9, y: 2.6))
            p.close()
            p.stroke()
        }
    }

    /// Da fare: cerchio pulito; pallino d'avviso se qualcosa scade entro domani.
    static func todoIcon(hot: Bool) -> NSImage {
        return barIcon(colored: false, dot: hot) { ink in
            ink.setStroke()
            let c = NSBezierPath(ovalIn: NSRect(x: 2.5, y: 2.5, width: 13, height: 13))
            c.lineWidth = 1.7
            c.stroke()
        }
    }

    enum StatoAccessi { case fuori, dentro, uscito }

    /// Accessi: un portale. Vuoto = oggi non timbrato; puntino ciano dentro = entrata; magenta = uscita.
    /// Il contorno resta nel colore della barra. Pallino d'avviso se manca una timbratura dei giorni passati.
    static func accessiIcon(_ stato: StatoAccessi, dot: Bool) -> NSImage {
        return barIcon(colored: stato != .fuori, dot: dot) { ink in
            func portale(_ r: CGFloat) -> NSBezierPath {
                let p = NSBezierPath()
                p.move(to: NSPoint(x: 9 - r, y: 2.5))
                p.line(to: NSPoint(x: 9 - r, y: 9.4))
                p.appendArc(withCenter: NSPoint(x: 9, y: 9.4), radius: r, startAngle: 180, endAngle: 0, clockwise: true)
                p.line(to: NSPoint(x: 9 + r, y: 2.5))
                return p
            }
            if stato != .fuori {
                // gli stessi ciano e magenta dell'icona di Print+
                let fill: NSColor = stato == .dentro
                    ? NSColor(calibratedRed: 0, green: 160 / 255, blue: 227 / 255, alpha: 1)
                    : NSColor(calibratedRed: 229 / 255, green: 0, blue: 126 / 255, alpha: 1)
                fill.setFill()
                NSBezierPath(ovalIn: NSRect(x: 9 - 2.1, y: 7.4 - 2.1, width: 4.2, height: 4.2)).fill()
            }
            ink.setStroke()
            let arco = portale(5.5)
            arco.lineWidth = 1.7
            arco.lineCapStyle = .butt
            arco.stroke()
        }
    }

    @objc private func openPratiche() {
        RecordWindowController.pratiche.show()
    }

    @objc private func openTodo() {
        RecordWindowController.todo.show()
    }

    /// Voce del cronometro nel menu: apre la finestra giusta sul record giusto (punto 48).
    @objc private func openDeadline(_ sender: NSMenuItem) {
        guard let s = sender.representedObject as? String, let bar = s.firstIndex(of: "|") else { return }
        let col = String(s[..<bar]), id = String(s[s.index(after: bar)...])
        (col == "pratiche" ? RecordWindowController.pratiche : RecordWindowController.todo).show(select: id)
    }

    // MARK: - Timbratura (presenze)

    private func buildTimbraMenu() {
        let m = timbraMenu
        m.removeAllItems()
        m.addItem(disabled("Accessi — " + core.myName + (core.isCollaboratore ? " (collaboratore)" : (core.isSala ? " (sala riunioni)" : (core.isTitolare ? " (titolare)" : "")))))
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE d MMMM"
        m.addItem(disabled(f.string(from: Date()).capitalized))
        m.addItem(.separator())
        if core.isTitolare {
            // niente entrata e uscita: resta solo il controllo degli accessi (con la password)
            m.addItem(disabled("Questo Mac non registra entrate e uscite"))
            if let cl = Assenze.shared.upcomingClosure() {
                m.addItem(disabled("Chiusura " + cl.nome + ": " + DateText.display(cl.dal) + " – " + DateText.display(cl.al)))
            }
            m.addItem(.separator())
            addAdminItems(m)
            return
        }
        let t = core.todayTimes()
        m.addItem(disabled("Oggi:  entrata " + (t.entrata ?? "—") + "   ·   uscita " + (t.uscita ?? "—")))
        // avviso rosso: timbrature incomplete del mese (le più recenti; le altre in "Le mie timbrature")
        let missing = core.missingPunches()
        func red(_ text: String) {
            let i = disabled(text)
            i.attributedTitle = NSAttributedString(string: text, attributes: [.foregroundColor: Style.accent, .font: NSFont.menuFont(ofSize: 0)])
            m.addItem(i)
        }
        for miss in missing.prefix(3) {
            red("⚠︎ " + AppCore.dayName(miss.day).capitalized + ": manca " + (miss.missing == "uscita" ? "l'uscita" : "l'entrata"))
        }
        if missing.count > 3 {
            red("⚠︎ e altri \(missing.count - 3) giorni: vedi I miei accessi")
        }
        if let d = core.declarableMissing() {
            m.addItem(timbra("Dichiara " + (d.missing == .uscita ? "l'uscita" : "l'entrata") + " dimenticata di "
                             + AppCore.dayName(d.day) + "…", #selector(declareForgotten)))
        }
        m.addItem(timbra("Segna entrata", #selector(timbraEntrata)))
        m.addItem(timbra("Segna uscita", #selector(timbraUscita)))
        m.addItem(.separator())
        m.addItem(timbra("I miei accessi…", #selector(openPresenze)))
        m.addItem(timbra("Richiedi ferie o permesso…", #selector(requestAbsence)))
        m.addItem(timbra("Segna malattia…", #selector(markSick)))
        m.addItem(timbra("Le mie richieste…", #selector(openMyRequests)))
        if let cl = Assenze.shared.upcomingClosure() {
            m.addItem(disabled("Chiusura " + cl.nome + ": " + DateText.display(cl.dal) + " – " + DateText.display(cl.al)))
        }
        m.addItem(.separator())
        addAdminItems(m)
    }

    private func addAdminItems(_ m: NSMenu) {
        if PresenzeAdmin.shared.isAdmin {
            m.addItem(timbra("Resoconto accessi…", #selector(openResoconto)))
            m.addItem(timbra("Orari di ciascuno…", #selector(openOrari)))
            let n = Assenze.shared.pending.count
            m.addItem(timbra("Ferie, permessi e malattie…" + (n > 0 ? "  (\(n) da decidere)" : ""), #selector(openRequests)))
            m.addItem(timbra("Chiusure collettive…", #selector(openClosures)))
            m.addItem(timbra("Disabilita resoconto su questo Mac…", #selector(disableResoconto)))
        } else {
            m.addItem(timbra("Abilita resoconto su questo Mac…", #selector(enableResoconto)))
        }
    }

    @objc private func declareForgotten() {
        guard let d = core.declarableMissing(), let dayDate = DateText.iso.date(from: d.day) else { return }
        let word = d.missing == .uscita ? "l'uscita" : "l'entrata"
        let picker = NSDatePicker(frame: NSRect(x: 0, y: 0, width: 120, height: 26))
        picker.datePickerStyle = .textFieldAndStepper
        picker.datePickerElements = [.hourMinute]
        picker.locale = Locale(identifier: "it_IT")
        var comps = Calendar.current.dateComponents([.year, .month, .day], from: dayDate)
        comps.hour = d.missing == .uscita ? 18 : 9
        comps.minute = 0
        picker.dateValue = Calendar.current.date(from: comps) ?? dayDate
        let a = NSAlert()
        a.messageText = "Dichiara " + word + " di " + AppCore.dayName(d.day)
        a.informativeText = "Indica l'orario. Nel resoconto comparirà come dichiarata da te oggi, non come timbratura, e non si potrà modificare."
        a.addButton(withTitle: "Dichiara")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = picker
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        // stesso giorno della timbratura mancante, ora scelta
        let hm = Calendar.current.dateComponents([.hour, .minute], from: picker.dateValue)
        comps.hour = hm.hour
        comps.minute = hm.minute
        guard let date = Calendar.current.date(from: comps) else { return }
        if let o = d.other, let od = DateText.isoStamp.date(from: o) {
            if d.missing == .uscita && date <= od {
                core.alert("L'uscita deve essere dopo l'entrata (" + DateText.hhmm(o) + ").")
                return
            }
            if d.missing == .entrata && date >= od {
                core.alert("L'entrata deve essere prima dell'uscita (" + DateText.hhmm(o) + ").")
                return
            }
        }
        core.declareForgotten(d.missing, at: date)
    }

    @objc private func requestAbsence() { AssenzeDialogs.request() }
    @objc private func markSick() { AssenzeDialogs.malattia() }
    @objc private func openMyRequests() { MieRichiesteWindowController.shared.show() }
    @objc private func openRequests() { RichiesteWindowController.shared.show() }
    @objc private func openClosures() { ChiusureWindowController.shared.show() }

    @objc private func openOrari() { OrariWindowController.shared.show() }

    @objc private func openResoconto() {
        ResocontoWindowController.shared.show()
    }

    @objc private func enableResoconto() {
        let a = NSAlert()
        a.messageText = "Abilita il resoconto presenze"
        a.informativeText = "Inserisci la password. Questo Mac riceverà le timbrature di tutti e potrà esportare il resoconto mensile."
        a.addButton(withTitle: "Abilita")
        a.addButton(withTitle: "Annulla")
        let f = NSSecureTextField(frame: NSRect(x: 0, y: 0, width: 240, height: 24))
        a.accessoryView = f
        a.window.initialFirstResponder = f
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn, !f.stringValue.isEmpty else { return }
        if core.enableResoconto(password: f.stringValue) {
            core.alert("Resoconto abilitato su questo Mac. Le timbrature degli altri arrivano appena i loro Mac sono in rete.")
        } else {
            core.alert("Password non corretta.")
        }
    }

    @objc private func disableResoconto() {
        let a = NSAlert()
        a.messageText = "Disabilitare il resoconto su questo Mac?"
        a.informativeText = "Il resoconto salvato su questo Mac viene cancellato. Gli altri Mac abilitati lo conservano; per riabilitare serve la password."
        a.addButton(withTitle: "Disabilita")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        core.disableResoconto()
    }

    private func timbra(_ title: String, _ sel: Selector) -> NSMenuItem {
        let i = NSMenuItem(title: title, action: sel, keyEquivalent: "")
        i.target = self
        return i
    }

    @objc private func timbraEntrata() { confirmTimbra(.entrata) }
    @objc private func timbraUscita() { confirmTimbra(.uscita) }

    private func confirmTimbra(_ k: AppCore.Timbro) {
        if core.myRole == nil && !askRole() { return }
        guard !core.isTitolare else { return }
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "HH:mm"
        let ora = f.string(from: Date())
        let a = NSAlert()
        a.messageText = (k == .entrata ? "Segnare l'entrata" : "Segnare l'uscita") + " alle " + ora + "?"
        a.informativeText = "Registra l'ora attuale e non è modificabile."
        a.addButton(withTitle: k == .entrata ? "Segna entrata" : "Segna uscita")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        core.timbra(k)
        if core.soundsOn { NSSound(named: "Tink")?.play() }
    }

    @objc private func openPresenze() {
        PresenzeWindowController.shared.show()
    }

    private func updateIcon() {
        let n = core.store.unread.count
        item.button?.image = StatusController.icon(unread: n > 0)
        // numero delle conversazioni da leggere accanto al "+", ben visibile
        if n > 0 {
            item.length = NSStatusItem.variableLength
            item.button?.imagePosition = .imageLeft
            item.button?.attributedTitle = NSAttributedString(string: " \(n)", attributes: [
                .font: NSFont.monospacedDigitSystemFont(ofSize: 12, weight: .semibold)])
        } else {
            item.button?.title = ""
            item.button?.imagePosition = .imageOnly
            item.length = NSStatusItem.squareLength
        }
    }

    /// Il "+" del logo, sottile e con estremità dritte. Pallino in alto a destra se c'è qualcosa da leggere.
    static func icon(unread: Bool) -> NSImage {
        return barIcon(colored: false, dot: unread) { ink in
            ink.setStroke()
            let plus = line()
            plus.move(to: NSPoint(x: 9, y: 2.5))
            plus.line(to: NSPoint(x: 9, y: 15.5))
            plus.move(to: NSPoint(x: 2.5, y: 9))
            plus.line(to: NSPoint(x: 15.5, y: 9))
            plus.stroke()
        }
    }

    // MARK: - Trascinamento sull'icona

    func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation {
        item.button?.highlight(true)
        return .copy
    }

    func draggingUpdated(_ sender: NSDraggingInfo) -> NSDragOperation {
        return .copy
    }

    func draggingExited(_ sender: NSDraggingInfo?) {
        item.button?.highlight(false)
    }

    func prepareForDragOperation(_ sender: NSDraggingInfo) -> Bool {
        return true
    }

    func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        item.button?.highlight(false)
        let pb = sender.draggingPasteboard
        let urls = pb.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL] ?? []
        if !urls.isEmpty {
            pendingFiles = urls
            pendingText = nil
        } else if let s = pb.string(forType: .string), !s.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            pendingText = s
            pendingFiles = []
        } else {
            return false
        }
        DispatchQueue.main.async { self.showRecipientMenu() }
        return true
    }

    // MARK: - Scelta destinatario

    func chooseRecipient(files: [URL]) {
        pendingFiles = files
        pendingText = nil
        DispatchQueue.main.async { self.showRecipientMenu() }
    }

    private func showRecipientMenu() {
        let m = NSMenu()
        m.autoenablesItems = false
        let what: String
        if pendingText != nil {
            what = "Invia il testo a:"
        } else if pendingFiles.count == 1 {
            what = "Invia \"\(pendingFiles[0].lastPathComponent)\" a:"
        } else {
            what = "Invia \(pendingFiles.count) elementi a:"
        }
        m.addItem(disabled(what))
        m.addItem(.separator())
        addRecipient(m, "📣  Tutti (\(core.net.onlineIds.count) in rete)", .all)

        let groups = core.sortedGroups()
        if !groups.isEmpty {
            m.addItem(.separator())
            m.addItem(disabled("Gruppi"))
            for g in groups { addRecipient(m, "👥  " + g.name, ConvRef(kind: .group, id: g.id)) }
        }

        let peers = core.sortedPeers()
        m.addItem(.separator())
        m.addItem(disabled("Computer"))
        if peers.isEmpty {
            m.addItem(disabled("Nessun computer trovato"))
        }
        for p in peers {
            let online = core.net.isOnline(p.id)
            addRecipient(m, (online ? "●  " : "○  ") + p.name + (online ? "" : "  (non in rete, va in coda)"),
                         ConvRef(kind: .direct, id: p.id))
        }
        m.addItem(.separator())
        let cancel = NSMenuItem(title: "Annulla", action: #selector(cancelSend), keyEquivalent: "")
        cancel.target = self
        m.addItem(cancel)

        showMenu(m)
    }

    @objc private func statusClicked(_ sender: Any?) {
        let e = NSApp.currentEvent
        if e?.type == .rightMouseUp || e?.modifierFlags.contains(.control) == true {
            showMenu(mainMenu)
        } else {
            ChatWindowController.shared.show(convKey: nil)
        }
    }

    /// Apre un menu sotto l'icona "+" (il clic normale resta libero per aprire la chat).
    private func showMenu(_ m: NSMenu) {
        item.menu = m
        item.button?.performClick(nil)
        item.menu = nil
    }

    private func disabled(_ title: String) -> NSMenuItem {
        let i = NSMenuItem(title: title, action: nil, keyEquivalent: "")
        i.isEnabled = false
        return i
    }

    private func addRecipient(_ m: NSMenu, _ title: String, _ c: ConvRef) {
        let i = NSMenuItem(title: title, action: #selector(pickRecipient(_:)), keyEquivalent: "")
        i.target = self
        i.representedObject = c.key
        m.addItem(i)
    }

    @objc private func pickRecipient(_ sender: NSMenuItem) {
        guard let key = sender.representedObject as? String, let c = ConvRef(key: key) else { return }
        if let t = pendingText {
            core.sendText(t, to: c)
        } else if !pendingFiles.isEmpty {
            core.sendFiles(pendingFiles, to: c)
        }
        pendingFiles = []
        pendingText = nil
    }

    @objc private func cancelSend() {
        pendingFiles = []
        pendingText = nil
    }

    // MARK: - Menu principale

    func menuNeedsUpdate(_ menu: NSMenu) {
        if menu === timbraMenu { buildTimbraMenu(); return }
        guard menu === mainMenu else { return }
        menu.removeAllItems()

        if NSEvent.modifierFlags.contains(.option) {
            // easter egg: tenendo premuto Opzione mentre si apre il menu
            menu.addItem(disabled("Hyper+ — disegnato con un solo +"))
            menu.addItem(disabled("Linee sottili, nessun server, niente cloud."))
            menu.addItem(disabled("Clicca 5 volte sul logo nella finestra…"))
            menu.addItem(.separator())
        }
        menu.addItem(disabled("Hyper+ " + AppCore.versionText + "  —  questo computer: " + core.myName))
        if let n = core.newer {
            menu.addItem(action("È uscita la versione 3.0." + String(n.build) + " (ce l'ha " + n.from + ")", #selector(newerInfo), key: "").hp(.update))
        }
        menu.addItem(.separator())

        let unread = core.store.unread.count
        menu.addItem(action(unread > 0 ? "Apri chat (\(unread) da leggere)" : "Apri chat", #selector(openChat), key: "o").hp(.chat))
        let forMe = PerMe.count
        menu.addItem(action(forMe > 0 ? "Per me (\(forMe))" : "Per me", #selector(showPerMe), key: "").hp(.perme))
        menu.addItem(action("Invia file…", #selector(sendFilePanel), key: "").hp(.send))
        if core.isSP { menu.addItem(action("Pratiche", #selector(openPratiche), key: "").hp(.pratiche)) }
        menu.addItem(action("Da fare", #selector(openTodo), key: "").hp(.todo))
        menu.addItem(action("Radar dello studio", #selector(showRadar), key: "").hp(.radar))
        let tools = action("Hyper+ Tools", #selector(showTools), key: "")
        tools.image = HPIcon.tools.image()
        menu.addItem(tools)
        menu.addItem(finestreMenuItem())
        menu.addItem(connectMenuItem())
        let feste = action("Temi delle ricorrenze" + (Ricorrenze.active.map { " (oggi: " + $0.nome + ")" } ?? ""), #selector(toggleFeste), key: "")
        feste.state = Ricorrenze.enabled ? .on : .off
        feste.image = HPIcon.star.image()
        feste.toolTip = "Halloween, Natale, Capodanno, Pasqua e inizio delle stagioni: per quel giorno cambiano colore e saluto"
        menu.addItem(feste)
        menu.addItem(action("Lascia le consegne…", #selector(leaveHandoff), key: "").hp(.handoff))
        if !Handoff.shared.pending.isEmpty {
            menu.addItem(action("Consegne ricevute (\(Handoff.shared.pending.count))", #selector(showHandoff), key: "").hp(.handoff))
        }
        for c in Consegne.upcoming().prefix(3) {
            let t = c.name + "  ·  " + Consegne.remaining(c.due) + (c.progress.map { "  ·  \($0.0)/\($0.1)" } ?? "")
            let i = action(t, #selector(openDeadline(_:)), key: "")
            i.representedObject = c.col + "|" + c.id
            i.image = GlyphButton.image(.clock)
            menu.addItem(i)
        }
        menu.addItem(action("Gettoni: \(Gesti.shared.leftThisWeek) da regalare · \(Gesti.shared.receivedThisMonth) ricevuti nel mese",
                            #selector(showTokens), key: "").hp(.coin))
        if NFCGame.installed { menu.addItem(NFCCenter.shared.menuItem()) }
        let king = Gesti.shared.kingLine
        if !king.isEmpty { menu.addItem(action(king.replacingOccurrences(of: "👑", with: "").trimmingCharacters(in: .whitespaces), #selector(showTokens), key: "").hp(.crown)) }

        if !core.transfers.isEmpty {
            menu.addItem(.separator())
            for (_, t) in core.transfers.sorted(by: { $0.value.label < $1.value.label }) {
                menu.addItem(disabled(t.label + "   " + t.detail).hp(.transfer))
            }
        }

        menu.addItem(.separator())
        let online = core.sortedPeers().filter { core.net.isOnline($0.id) }
        menu.addItem(disabled("Computer in rete (\(online.count))"))
        if online.isEmpty {
            menu.addItem(disabled("   nessuno al momento"))
        }
        for p in online {
            let i = NSMenuItem(title: "●  " + p.name + (Gesti.shared.isKing(p.id) ? "  · re del mese" : ""), action: #selector(openDirect(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = p.id
            menu.addItem(i)
            // tenendo premuto ⌥ la voce diventa "Chiama"
            let alt = NSMenuItem(title: "Chiama " + p.name, action: #selector(ringPeer(_:)), keyEquivalent: "").hp(.bell)
            alt.target = self
            alt.representedObject = p.id
            alt.keyEquivalentModifierMask = [.option]
            alt.isAlternate = true
            menu.addItem(alt)
        }

        if online.count > 1 { menu.addItem(action("Chiama più persone…", #selector(ringMany), key: "").hp(.bell)) }

        menu.addItem(.separator())
        menu.addItem(action("Nuovo gruppo…", #selector(newGroup), key: "").hp(.group))
        menu.addItem(action("Pianta dello studio…", #selector(showPianta), key: "").hp(.plan))
        menu.addItem(action("Il tuo nome e ruolo…", #selector(rename), key: ""))
        menu.addItem(action("Reset di questo Mac…", #selector(resetMac), key: ""))
        if !StartGuard.skipped.isEmpty {
            menu.addItem(action("Riprova i passaggi saltati all'avvio (" + StartGuard.skipped.joined(separator: ", ") + ")…", #selector(retrySkipped), key: ""))
        }
        let closures = Guardia.count
        if closures > 0 { menu.addItem(action("Chiusure inattese (\(closures))…", #selector(showClosures), key: "")) }
        menu.addItem(action(core.hasMyPhoto ? "Cambia la mia foto…" : "La mia foto…", #selector(choosePhoto), key: ""))
        let bd = core.birthdayText
        menu.addItem(action(bd.isEmpty ? "Il mio compleanno…" : "Il mio compleanno: " + bd + "…", #selector(editBirthday), key: ""))
        if core.hasMyPhoto && core.hasMyOriginal { menu.addItem(action("Regola inquadratura della foto…", #selector(adjustPhoto), key: "")) }
        if core.hasMyPhoto { menu.addItem(action("Togli la mia foto", #selector(removePhoto), key: "")) }
        menu.addItem(action("Apri cartella file ricevuti", #selector(openFolder), key: ""))
        menu.addItem(action("Cambia cartella file ricevuti…", #selector(changeFolder), key: ""))
        let teamsItem = NSMenuItem(title: "Dipartimenti", action: nil, keyEquivalent: "")
        let tsub = NSMenu()
        tsub.autoenablesItems = false
        for t in AppCore.allTeams {
            let i = action(t.title, #selector(toggleTeam(_:)), key: "")
            i.representedObject = t.id
            i.state = core.myTeams.contains(t.id) ? .on : .off
            tsub.addItem(i)
        }
        teamsItem.submenu = tsub
        menu.addItem(teamsItem)
        let logoItem = NSMenuItem(title: "Logo nella finestra", action: nil, keyEquivalent: "")
        let sub = NSMenu()
        sub.autoenablesItems = false
        let choice = core.store.settings.logo ?? Style.defaultLogo
        for l in Style.bundledLogos {
            let i = action(l.title, #selector(pickLogo(_:)), key: "")
            i.representedObject = "bundle:" + l.id
            i.state = choice == "bundle:" + l.id ? .on : .off
            sub.addItem(i)
        }
        if choice.hasPrefix("file:") {
            let i = action("Logo personale", #selector(pickLogo(_:)), key: "")
            i.representedObject = choice
            i.state = .on
            sub.addItem(i)
        }
        let none = action("Nessun logo (scritta Hyper+)", #selector(pickLogo(_:)), key: "")
        none.representedObject = "none"
        none.state = choice == "none" ? .on : .off
        sub.addItem(none)
        sub.addItem(.separator())
        sub.addItem(action("Scegli un file…", #selector(chooseLogoFile), key: ""))
        logoItem.submenu = sub
        menu.addItem(logoItem)
        let colorItem = NSMenuItem(title: "Il mio colore", action: nil, keyEquivalent: "")
        colorItem.image = Style.swatch(Style.personColor(core.myColor))
        let colors = NSMenu()
        colors.autoenablesItems = false
        for (i, c) in Style.personColors.enumerated() {
            let it = action(c.name, #selector(pickColor(_:)), key: "")
            it.representedObject = i
            it.image = Style.swatch(c.color)
            it.state = i == core.myColor ? .on : .off
            colors.addItem(it)
        }
        colorItem.submenu = colors
        menu.addItem(colorItem)
        let aspetto = NSMenuItem(title: "Aspetto", action: nil, keyEquivalent: ""), am = NSMenu()
        am.autoenablesItems = false
        for a in Aspetto.allCases {
            let it = action(a.titolo, #selector(pickAspetto(_:)), key: "")
            it.representedObject = a.rawValue
            it.state = a == Aspetto.scelto ? .on : .off
            am.addItem(it)
        }
        aspetto.submenu = am
        menu.addItem(aspetto)
        if core.isSP {
            let cs = CalendarSync.shared
            cs.refreshNames()
            let calItem = NSMenuItem(title: cs.calendarName.map { "Scadenze nel Calendario: " + $0 } ?? "Scadenze nel Calendario", action: nil, keyEquivalent: "")
            let csub = NSMenu()
            csub.autoenablesItems = false
            csub.addItem(disabled("Attivalo su UN solo Mac dell'ufficio"))
            csub.addItem(disabled("(con lo stesso iCloud lo vedono tutti)"))
            csub.addItem(.separator())
            let off = action("Nessuno: sospendi (gli eventi già scritti restano)", #selector(pickCalendar(_:)), key: "")
            off.representedObject = ""
            off.state = cs.calendarName == nil ? .on : .off
            csub.addItem(off)
            if cs.authorized {
                for n in cs.cachedNames {
                    let i = action(n, #selector(pickCalendar(_:)), key: "")
                    i.representedObject = n
                    i.state = cs.calendarName == n ? .on : .off
                    csub.addItem(i)
                }
                if cs.cachedNames.isEmpty { csub.addItem(disabled("   carico i calendari… riapri il menu")) }
            } else {
                csub.addItem(action("Consenti l'accesso al Calendario…", #selector(allowCalendar), key: ""))
            }
            csub.addItem(.separator())
            csub.addItem(action("Rimuovi gli eventi di Hyper+ dal calendario…", #selector(removeCalendarEvents), key: ""))
            calItem.submenu = csub
            menu.addItem(calItem)
        }
        let snd = action("Suono all'arrivo di messaggi e file", #selector(toggleSounds), key: "")
        snd.state = core.soundsOn ? .on : .off
        menu.addItem(snd)
        let login = action("Apri all'avvio del Mac", #selector(toggleLogin), key: "")
        login.state = LoginItem.isEnabled ? .on : .off
        menu.addItem(login)
        menu.addItem(.separator())
        menu.addItem(action("Esci da Hyper+", #selector(quit), key: "q"))
    }

    private func action(_ title: String, _ sel: Selector, key: String) -> NSMenuItem {
        let i = NSMenuItem(title: title, action: sel, keyEquivalent: key)
        i.target = self
        return i
    }

    @objc private func leaveHandoff() { Handoff.shared.ask() }

    /// I rapporti delle volte in cui Hyper+ si è chiuso da solo o si è bloccato: da mandare a chi lo sviluppa, poi si possono buttare.
    @objc private func showClosures() { NSWorkspace.shared.activateFileViewerSelecting([Guardia.reports]) }

    @objc private func retrySkipped() {
        let a = NSAlert()
        a.messageText = "Riprovare i passaggi saltati?"
        a.informativeText = "Hyper+ si riavvia ed esegue di nuovo: " + StartGuard.skipped.joined(separator: ", ")
            + ". Se uno di questi fa ancora chiudere l'app, verrà saltato di nuovo."
        a.addButton(withTitle: "Riavvia e riprova")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        StartGuard.reset()
        AppCore.relaunch()
    }
    @objc private func showRadar() { RadarWindow.show() }
    @objc private func toggleFeste() { Ricorrenze.enabled = !Ricorrenze.enabled }

    // MARK: Disposizione delle finestre

    /// Hyper+ Connect: telefoni collegati tramite il Hub sul NAS (facoltativo).
    private func connectMenuItem() -> NSMenuItem {
        let c = Connect.shared
        let root = NSMenuItem(title: "Telefoni", action: nil, keyEquivalent: "").hp(.phone)
        let m = NSMenu()
        m.autoenablesItems = false
        let pair = action("Collega un telefono…", #selector(connectPair), key: "")
        pair.isEnabled = c.enabled
        m.addItem(pair)
        let list = action("Telefoni collegati…", #selector(connectList), key: "")
        list.isEnabled = c.enabled && c.linked
        m.addItem(list)
        m.addItem(.separator())
        let st = NSMenuItem(title: "Stato: " + c.status, action: nil, keyEquivalent: "")
        st.isEnabled = false
        m.addItem(st)
        if c.enabled && !c.linked {
            m.addItem(action("Associa questo Mac con un codice del NAS…", #selector(connectCode), key: ""))
        }
        let on = action("Connect attivo", #selector(connectToggle), key: "")
        on.state = c.enabled ? .on : .off
        on.toolTip = "Se lo spegni, Hyper+ non parla con il NAS: tra Mac funziona tutto come prima"
        m.addItem(on)
        root.submenu = m
        return root
    }

    @objc private func connectPair() { Connect.shared.startPhonePairing() }
    @objc private func connectList() { Connect.shared.showPhones() }
    @objc private func connectToggle() { Connect.shared.enabled.toggle() }
    @objc private func connectCode() {
        let a = NSAlert()
        a.messageText = "Associa questo Mac al Hub"
        a.informativeText = "Inserisci il codice di 6 cifre generato sul NAS (vale 2 minuti)."
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 160, height: 24))
        f.placeholderString = "000000"
        a.accessoryView = f
        a.addButton(withTitle: "Associa")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let code = f.stringValue.filter { $0.isNumber }
        guard code.count == 6 else { core.alert("Il codice ha 6 cifre."); return }
        Connect.shared.enroll(code: code)
    }

    private func finestreMenuItem() -> NSMenuItem {
        let f = Finestre.shared
        f.refresh()
        let root = NSMenuItem(title: "Disposizione finestre", action: nil, keyEquivalent: "").hp(.windows)
        let m = NSMenu()
        m.autoenablesItems = false
        func zona(_ t: String, _ z: Finestre.Zona, _ key: String, _ extra: NSEvent.ModifierFlags = []) {
            let i = NSMenuItem(title: t, action: #selector(finestraZona(_:)), keyEquivalent: key)
            i.keyEquivalentModifierMask = NSEvent.ModifierFlags([.control, .option]).union(extra)
            i.target = self
            i.tag = Int(z.rawValue)
            m.addItem(i)
        }
        func arrow(_ k: Int) -> String { return String(Character(UnicodeScalar(UInt16(k))!)) }
        if !f.isTrusted() {
            let a = action("⚠︎  Consenti in Privacy › Accessibilità…", #selector(finestrePermesso), key: "")
            m.addItem(a)
            m.addItem(.separator())
        }
        zona("Metà sinistra", .sinistra, arrow(NSLeftArrowFunctionKey))
        zona("Metà destra", .destra, arrow(NSRightArrowFunctionKey))
        zona("Metà alta", .alto, arrow(NSUpArrowFunctionKey))
        zona("Metà bassa", .basso, arrow(NSDownArrowFunctionKey))
        zona("Massimo", .massimo, "\r")
        zona("Al centro", .centro, "c")
        zona("Torna com'era", .annulla, "\u{8}")
        m.addItem(.separator())
        m.addItem(disabled("Ripeti ⌃⌥← o ⌃⌥→: metà, 2/3, 1/3"))
        m.addItem(disabled("Quarti ⌃⌥U I J K · terzi ⌃⌥D F G · due terzi ⌃⌥E R"))
        m.addItem(disabled("Altro schermo ⌃⌥⌘← ⌃⌥⌘→"))
        m.addItem(.separator())
        let sc = action("Scorciatoie ⌃⌥ attive", #selector(toggleFinestreScorciatoie), key: "")
        sc.state = f.scorciatoie ? .on : .off
        m.addItem(sc)
        let tr = action("Trascina contro il bordo dello schermo", #selector(toggleFinestreTrascina), key: "")
        tr.state = f.trascina ? .on : .off
        tr.toolTip = "Bordo sinistro o destro: metà · in alto: massimo · negli angoli: quarti"
        m.addItem(tr)
        root.submenu = m
        return root
    }

    @objc private func finestraZona(_ sender: NSMenuItem) {
        guard let z = Finestre.Zona(rawValue: UInt32(sender.tag)) else { return }
        // il menu si chiude prima: la finestra in primo piano torna quella dell'app di prima
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) { Finestre.shared.esegui(z) }
    }
    @objc private func finestrePermesso() { Finestre.shared.openPrivacy() }
    @objc private func toggleFinestreScorciatoie() { Finestre.shared.scorciatoie = !Finestre.shared.scorciatoie }
    @objc private func toggleFinestreTrascina() { Finestre.shared.trascina = !Finestre.shared.trascina }
    @objc private func showPerMe() { PerMeWindow.shared.show() }
    @objc private func showPianta() { PiantaWindow.shared.show() }
    @objc private func showTools() { HyperToolsWindow.show(fromConv: ChatWindowController.shared.visibleConvKey) }
    @objc private func showHandoff() { HandoffWindow.show() }

    @objc private func showTokens() {
        Gesti.shared.showRanking()
    }

    @objc private func openChat() {
        ChatWindowController.shared.show(convKey: nil)
    }

    @objc private func openDirect(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        ChatWindowController.shared.show(convKey: ConvRef(kind: .direct, id: id).key)
    }

    @objc private func sendFilePanel() {
        NSApp.activate(ignoringOtherApps: true)
        let p = NSOpenPanel()
        p.canChooseFiles = true
        p.canChooseDirectories = true
        p.allowsMultipleSelection = true
        p.prompt = "Scegli"
        if p.runModal() == .OK, !p.urls.isEmpty {
            chooseRecipient(files: p.urls)
        }
    }

    @objc private func newGroup() {
        if let r = Dialogs.editGroup(nil) {
            core.saveGroup(id: nil, name: r.name, members: r.members)
        }
    }

    @objc private func rename() {
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 330, height: 210))
        let st = core.store.settings
        func field(_ label: String, _ value: String, _ y: CGFloat, _ hint: String) -> NSTextField {
            let l = NSTextField(labelWithString: label)
            l.frame = NSRect(x: 0, y: y + 3, width: 88, height: 18)
            v.addSubview(l)
            let f = NSTextField(frame: NSRect(x: 90, y: y, width: 230, height: 24))
            f.stringValue = value
            f.placeholderString = hint
            v.addSubview(f)
            return f
        }
        // chi non ha mai indicato nome e cognome: il nome attuale va tutto nel campo Nome
        let f = field("Nome", st.nome ?? core.myName, 184, "es. Davide  (o \"Sala riunioni\")")
        let fc = field("Cognome", st.cognome ?? "", 154, "es. Rossi")
        let fk = field("Soprannome", st.nick ?? "", 124, "facoltativo, es. Bistecca")
        let dip = NSButton(radioButtonWithTitle: "Dipendente", target: nil, action: nil)
        dip.frame = NSRect(x: 0, y: 76, width: 280, height: 20)
        let col = NSButton(radioButtonWithTitle: "Collaboratore esterno", target: nil, action: nil)
        col.frame = NSRect(x: 0, y: 52, width: 280, height: 20)
        let tit = NSButton(radioButtonWithTitle: "Titolare (non timbra)", target: nil, action: nil)
        tit.frame = NSRect(x: 0, y: 28, width: 330, height: 20)
        let sala = NSButton(radioButtonWithTitle: "Sala riunioni o postazione condivisa (non timbra)", target: nil, action: nil)
        sala.frame = NSRect(x: 0, y: 4, width: 330, height: 20)
        // i radio stanno nella stessa vista con la stessa azione: si escludono a vicenda
        let pick = RadioPair(dip, col, tit, sala)   // resta in vita legata al primo bottone
        for b in [dip, col, tit, sala] { b.target = pick; b.action = #selector(RadioPair.clicked(_:)) }
        dip.state = core.myRole == "dipendente" ? .on : .off
        col.state = core.isCollaboratore ? .on : .off
        tit.state = core.isTitolare && !core.isSala ? .on : .off
        sala.state = core.isSala ? .on : .off
        v.addSubview(dip)
        v.addSubview(col)
        v.addSubview(tit)
        v.addSubview(sala)
        let a = NSAlert()
        a.messageText = "Il tuo nome"
        a.informativeText = "Gli altri vedranno il soprannome, se lo indichi, altrimenti il nome. Nome e cognome servono per i resoconti e per riconoscerti senza confusione."
        a.addButton(withTitle: "Salva")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        a.window.initialFirstResponder = f
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        core.setIdentity(nome: f.stringValue, cognome: fc.stringValue, nick: fk.stringValue)
        core.setSala(sala.state == .on)
        if dip.state == .on { core.setRole("dipendente") }
        if col.state == .on { core.setRole("collaboratore") }
        if tit.state == .on || sala.state == .on { core.setRole("titolare") }
    }

    /// Chiede se si è dipendente o collaboratore (la prima volta che si usa il registro accessi).
    private func askRole() -> Bool {
        let a = NSAlert()
        a.messageText = "Sei dipendente, collaboratore esterno o titolare?"
        a.informativeText = "Serve a distinguere i dipendenti dagli esterni nel registro accessi. Il titolare (o il Mac della sala riunioni) non timbra. Si può cambiare da \"Il tuo nome e ruolo…\"."
        a.addButton(withTitle: "Dipendente")
        a.addButton(withTitle: "Collaboratore esterno")
        a.addButton(withTitle: "Titolare")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        switch a.runModal() {
        case .alertFirstButtonReturn: core.setRole("dipendente"); return true
        case .alertSecondButtonReturn: core.setRole("collaboratore"); return true
        case .alertThirdButtonReturn: core.setRole("titolare"); return false
        default: return false
        }
    }

    @objc private func openFolder() {
        let url = URL(fileURLWithPath: core.store.settings.receiveFolder, isDirectory: true)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        NSWorkspace.shared.open(url)
    }

    @objc private func changeFolder() {
        NSApp.activate(ignoringOtherApps: true)
        let p = NSOpenPanel()
        p.canChooseFiles = false
        p.canChooseDirectories = true
        p.canCreateDirectories = true
        p.allowsMultipleSelection = false
        p.prompt = "Usa questa cartella"
        p.directoryURL = URL(fileURLWithPath: core.store.settings.receiveFolder)
        if p.runModal() == .OK, let u = p.url {
            core.setReceiveFolder(u)
        }
    }

    @objc private func toggleTeam(_ sender: NSMenuItem) {
        guard let t = sender.representedObject as? String else { return }
        core.toggleTeam(t)
    }

    @objc private func pickLogo(_ sender: NSMenuItem) {
        guard let c = sender.representedObject as? String else { return }
        core.setLogo(c)
    }

    @objc private func chooseLogoFile() {
        NSApp.activate(ignoringOtherApps: true)
        let p = NSOpenPanel()
        p.canChooseFiles = true
        p.canChooseDirectories = false
        p.allowsMultipleSelection = false
        p.allowedFileTypes = ["png", "jpg", "jpeg", "pdf", "tif", "tiff"]
        p.prompt = "Usa come logo"
        p.message = "Scegli il logo (meglio scuro su fondo bianco o trasparente)."
        guard p.runModal() == .OK, let url = p.url, let img = NSImage(contentsOf: url),
              let png = Style.makeLogoMask(from: img) else { return }
        let dest = core.store.dir.appendingPathComponent("logo-personale.png")
        do {
            try png.write(to: dest, options: .atomic)
            core.setLogo("file:" + dest.path)
        } catch {
            core.alert("Non riesco a salvare il logo scelto.")
        }
    }

    @objc private func choosePhoto() {
        NSApp.activate(ignoringOtherApps: true)
        let p = NSOpenPanel()
        p.canChooseFiles = true
        p.canChooseDirectories = false
        p.allowsMultipleSelection = false
        p.allowedFileTypes = ["jpg", "jpeg", "png", "heic", "tif", "tiff"]
        p.prompt = "Usa questa foto"
        p.message = "Scegli una tua foto: verrà ritagliata al centro in un quadrato."
        guard p.runModal() == .OK, let url = p.url, let img = NSImage(contentsOf: url) else { return }
        if !core.setMyPhoto(img) { core.alert("Non riesco a usare questa immagine.") }
    }

    @objc private func editBirthday() {
        guard let t = Dialogs.askTextAllowEmpty(title: "Il mio compleanno",
                                                message: "Giorno e mese, per esempio 12/03 (l'anno non serve). Quel giorno gli altri ricevono un avviso e l'app ti fa gli auguri. Lascia vuoto per toglierlo.",
                                                value: core.birthdayText, ok: "Salva") else { return }
        if !core.setBirthday(t) { core.alert("Data non valida. Scrivi giorno e mese, per esempio 12/03.") }
    }

    @objc private func adjustPhoto() {
        core.adjustMyPhoto()
    }

    @objc private func removePhoto() {
        core.removeMyPhoto()
    }

    @objc private func pickColor(_ sender: NSMenuItem) {
        guard let i = sender.representedObject as? Int else { return }
        core.setColor(i)
    }

    @objc private func newerInfo() {
        guard let n = core.newer else { return }
        core.alert("È uscita Hyper+ 3.0." + String(n.build) + ": ce l'ha già " + n.from + ".\n\n"
                   + "Per installarla: fatti mandare il file Hyperplus.zip (oppure scaricalo da GitHub), "
                   + "aprilo e trascina Hyper+ in Applicazioni, sostituendo quella vecchia. Poi riapri Hyper+.\n\n"
                   + "Chat, pratiche e impostazioni restano: sono salvate a parte.")
    }

    @objc private func ringMany() {
        guard let r = Dialogs.pickPeople(title: "Chiama più persone",
                                         message: "Ognuno sentirà chi lo cerca e chi altro hai chiamato (es. \u{201C}" + core.firstName(core.myName) + " sta cercando te e Marco\u{201D}).",
                                         ok: "Chiama", exclude: [core.myId], onlineOnly: true) else { return }
        core.ringPeople(r.people)
    }

    @objc private func pickAspetto(_ sender: NSMenuItem) {
        guard let a = (sender.representedObject as? String).flatMap({ Aspetto(rawValue: $0) }), a != Aspetto.scelto else { return }
        Aspetto.scegli(a)
        if #available(macOS 10.15, *) { return }
        core.alert("Fatto. Su questo macOS le finestre già aperte cambiano del tutto quando riapri Hyper+.")
    }

    @objc private func pickCalendar(_ sender: NSMenuItem) {
        guard let n = sender.representedObject as? String else { return }
        CalendarSync.shared.setCalendar(n.isEmpty ? nil : n)
    }

    @objc private func removeCalendarEvents() { CalendarSync.shared.askRemoveAll() }

    @objc private func allowCalendar() {
        CalendarSync.shared.requestAccess { ok in
            if ok { CalendarSync.shared.refreshNames() } else {
                AppCore.shared.alert("Accesso al Calendario negato. Si attiva da Impostazioni di Sistema › Privacy e sicurezza › Calendari.")
            }
        }
    }

    @objc private func ringPeer(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        core.ring(ConvRef(kind: .direct, id: id))
    }

    @objc private func toggleRings() {
        core.setRings(!core.ringsOn)
    }

    @objc private func toggleSounds() {
        core.setSounds(!core.soundsOn)
    }

    @objc private func toggleLogin() {
        LoginItem.setEnabled(!LoginItem.isEnabled)
    }

    /// Reset per cambio postazione o dipendente uscito: serve la password dei Mac abilitati.
    @objc private func resetMac() {
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 300, height: 56))
        let pw = NSSecureTextField(frame: NSRect(x: 0, y: 30, width: 240, height: 24))
        pw.placeholderString = "Password"
        v.addSubview(pw)
        let files = NSButton(checkboxWithTitle: "Sposta nel Cestino i file ricevuti riconosciuti (la cartella resta)", target: nil, action: nil)
        files.frame = NSRect(x: 0, y: 2, width: 300, height: 20)
        v.addSubview(files)
        let a = NSAlert()
        a.messageText = "Reset di questo Mac"
        a.informativeText = "Per un cambio di postazione o un dipendente che va via. Si cancellano: nome, ruolo, foto, chat, gruppi, "
            + "messaggi programmati, promemoria, accessi e richieste di ferie salvati qui"
            + (PresenzeAdmin.shared.isAdmin ? ", e l'abilitazione al resoconto con il resoconto salvato su questo Mac" : "")
            + ". Restano pratiche e \"Da fare\". Gli altri Mac smettono di vedere questa postazione; l'app riparte come nuova."
        a.alertStyle = .critical
        a.addButton(withTitle: "Reset")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        a.window.initialFirstResponder = pw
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        guard core.verifyAdminPassword(pw.stringValue) else {
            core.alert("Password non corretta.")
            return
        }
        guard !SharedDB.shared.loadFailed else {
            core.alert("L'archivio delle pratiche di questo Mac non si legge: il reset è sospeso per non perdere i dati. Ripristina prima una copia valida.")
            return
        }
        // file ricevuti: solo quelli riconosciuti, con riepilogo prima di confermare (punto 01)
        var trash: [URL] = []
        if files.state == .on {
            let sel = core.receivedFilesForReset()
            let names = sel.trash.prefix(12).map { "• " + $0.lastPathComponent }.joined(separator: "\n")
            let w = NSAlert()
            w.messageText = "\(sel.trash.count) file ricevuti andranno nel Cestino"
            w.informativeText = (names.isEmpty ? "Nessun file riconosciuto." : names + (sel.trash.count > 12 ? "\n… e altri \(sel.trash.count - 12)" : ""))
                + "\n\nRestano al loro posto la cartella, i file messi lì a mano e \(sel.kept) file ricevuti ma poi modificati, spostati o di provenienza incerta."
            w.addButton(withTitle: "Continua")
            w.addButton(withTitle: "Annulla")
            guard w.runModal() == .alertFirstButtonReturn else { return }
            trash = sel.trash
        }
        if PresenzeAdmin.shared.isAdmin && core.onlineAdmins.isEmpty {
            let w = NSAlert()
            w.messageText = "Questo è l'unico Mac abilitato in rete"
            w.informativeText = "Il resoconto (accessi, ferie, chiusure) salvato qui potrebbe esistere solo su questo Mac. "
                + "Abilita prima un altro Mac e lascialo in rete qualche minuto, poi fai il reset."
            w.addButton(withTitle: "Annulla")
            w.addButton(withTitle: "Reset comunque")
            guard w.runModal() == .alertSecondButtonReturn else { return }
        }
        // prima consegna accessi e richieste ai Mac abilitati, con conferma di SALVATAGGIO (punto 22)
        core.flushToAdmins { [weak self] res in
            guard let self = self else { return }
            if !res.verified || !res.detail.isEmpty {
                let w = NSAlert()
                w.messageText = res.verified ? "Consegna verificata, con alcune note" : "Salvataggio non verificato"
                w.informativeText = (res.verified ? "Un Mac abilitato ha confermato di aver salvato accessi e richieste di questo Mac." :
                    "Nessun Mac abilitato ha confermato di aver salvato accessi e richieste di questo Mac. Se continui, quello che non è già arrivato all'ufficio si perde. Meglio accendere un Mac abilitato aggiornato e riprovare.")
                    + (res.detail.isEmpty ? "" : "\n\n" + res.detail.joined(separator: "\n"))
                w.addButton(withTitle: "Annulla")
                w.addButton(withTitle: "Reset comunque")
                guard w.runModal() == .alertSecondButtonReturn else { return }
            }
            if let err = self.core.resetThisMac(trashFiles: trash) { self.core.alert(err) }
        }
    }

    @objc private func quit() {
        core.store.save()
        NSApp.terminate(nil)
    }
}

/// Avvio automatico tramite LaunchAgent dell'utente (funziona da 10.14 in poi).
enum LoginItem {
    static var plistURL: URL {
        return FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Library/LaunchAgents/it.hyperplus.app.plist")
    }

    static var isEnabled: Bool {
        return FileManager.default.fileExists(atPath: plistURL.path)
    }

    static func setEnabled(_ on: Bool) {
        let fm = FileManager.default
        if on {
            try? fm.createDirectory(at: plistURL.deletingLastPathComponent(), withIntermediateDirectories: true)
            let dict: NSDictionary = [
                "Label": "it.hyperplus.app",
                "ProgramArguments": ["/usr/bin/open", "-a", Bundle.main.bundlePath],
                "RunAtLoad": true
            ]
            _ = dict.write(to: plistURL, atomically: true)
        } else {
            try? fm.removeItem(at: plistURL)
        }
    }
}

/// Due radio button che si escludono a vicenda (dentro un NSAlert non c'è un gruppo automatico).
final class RadioPair: NSObject {
    private static var key: UInt8 = 0
    let buttons: [NSButton]
    init(_ list: NSButton...) {
        buttons = list
        super.init()
        if let a = list.first { objc_setAssociatedObject(a, &RadioPair.key, self, .OBJC_ASSOCIATION_RETAIN) }
    }
    @objc func clicked(_ sender: NSButton) {
        for b in buttons { b.state = sender === b ? .on : .off }
    }
}

/// Riquadro dell'anteprima: un clic apre la conversazione.
final class PreviewView: NSView {
    var onClick: (() -> Void)?
    override func mouseDown(with event: NSEvent) { onClick?() }
    override func resetCursorRects() { addCursorRect(bounds, cursor: .pointingHand) }
}
