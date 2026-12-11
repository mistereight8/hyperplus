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
        item.menu = mainMenu
        item.button?.toolTip = "Hyper+ – trascina qui file o cartelle da inviare"
        updateIcon()
        setupDrop()
        DispatchQueue.main.async { self.setupDrop() }   // la finestra del pulsante a volte nasce dopo
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: .pfChanged, object: nil)
    }

    private func setupDrop() {
        guard let w = item.button?.window else { return }
        w.registerForDraggedTypes([.fileURL, .string])
        w.delegate = self
    }

    @objc private func changed() {
        updateIcon()
    }

    private func updateIcon() {
        item.button?.image = StatusController.icon(unread: !core.store.unread.isEmpty)
    }

    static func icon(unread: Bool) -> NSImage {
        let img = NSImage(size: NSSize(width: 18, height: 18), flipped: false) { _ in
            NSColor.black.setStroke()
            NSColor.black.setFill()
            let tray = NSBezierPath()
            tray.lineWidth = 1.6
            tray.lineCapStyle = .round
            tray.lineJoinStyle = .round
            tray.move(to: NSPoint(x: 2.5, y: 8))
            tray.line(to: NSPoint(x: 2.5, y: 2.5))
            tray.line(to: NSPoint(x: 14.5, y: 2.5))
            tray.line(to: NSPoint(x: 14.5, y: 8))
            tray.stroke()
            let arrow = NSBezierPath()
            arrow.lineWidth = 1.6
            arrow.lineCapStyle = .round
            arrow.lineJoinStyle = .round
            arrow.move(to: NSPoint(x: 8.5, y: 5.5))
            arrow.line(to: NSPoint(x: 8.5, y: 14.5))
            arrow.move(to: NSPoint(x: 5, y: 11))
            arrow.line(to: NSPoint(x: 8.5, y: 14.5))
            arrow.line(to: NSPoint(x: 12, y: 11))
            arrow.stroke()
            if unread {
                NSBezierPath(ovalIn: NSRect(x: 12.5, y: 12, width: 5.5, height: 5.5)).fill()
            }
            return true
        }
        img.isTemplate = true
        return img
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

        item.menu = m
        item.button?.performClick(nil)   // apre il menu sotto l'icona
        item.menu = mainMenu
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
        guard menu === mainMenu else { return }
        menu.removeAllItems()

        menu.addItem(disabled("Hyper+ — questo computer: " + core.myName))
        menu.addItem(.separator())

        let unread = core.store.unread.count
        menu.addItem(action(unread > 0 ? "Apri chat (\(unread) da leggere)" : "Apri chat", #selector(openChat), key: "o"))
        menu.addItem(action("Invia file…", #selector(sendFilePanel), key: ""))

        if !core.transfers.isEmpty {
            menu.addItem(.separator())
            for (_, t) in core.transfers.sorted(by: { $0.value.label < $1.value.label }) {
                menu.addItem(disabled("⇅ " + t.label + " — " + String(Int(t.progress * 100)) + "%"))
            }
        }

        menu.addItem(.separator())
        let online = core.sortedPeers().filter { core.net.isOnline($0.id) }
        menu.addItem(disabled("Computer in rete (\(online.count))"))
        if online.isEmpty {
            menu.addItem(disabled("   nessuno al momento"))
        }
        for p in online {
            let i = NSMenuItem(title: "●  " + p.name, action: #selector(openDirect(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = p.id
            menu.addItem(i)
        }

        menu.addItem(.separator())
        menu.addItem(action("Nuovo gruppo…", #selector(newGroup), key: ""))
        menu.addItem(action("Rinomina questo computer…", #selector(rename), key: ""))
        menu.addItem(action("Apri cartella file ricevuti", #selector(openFolder), key: ""))
        menu.addItem(action("Cambia cartella file ricevuti…", #selector(changeFolder), key: ""))
        let login = action("Avvia all'accensione", #selector(toggleLogin), key: "")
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
        if let n = Dialogs.askText(title: "Rinomina questo computer",
                                   message: "Questo nome è quello che vedranno gli altri (es. \"Giulio\" o \"Marco – Ufficio tecnico\").",
                                   value: core.myName, ok: "Rinomina") {
            core.rename(n)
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

    @objc private func toggleLogin() {
        LoginItem.setEnabled(!LoginItem.isEnabled)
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
