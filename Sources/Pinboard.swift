import Cocoa

// Pinboard dello studio: una sola superficie condivisa da tutti i Mac (menu del +).
// Ogni elemento è sincronizzato per conto suo (vince la revisione più alta); le immagini viaggiano una volta
// sola, ridotte a 2000 px. Mentre la Pinboard è aperta si vedono i cursori colorati di chi la sta guardando.

extension Notification.Name {
    static let pinboardChanged = Notification.Name("HyperplusPinboard")
}

final class Pinboard {
    static let shared = Pinboard()
    private var core: AppCore { return AppCore.shared }
    let folder = Store.shared.dir.appendingPathComponent("pinboard", isDirectory: true)
    private var url: URL { return folder.appendingPathComponent("pinboard.json") }
    private(set) var items: [String: BoardItem] = [:]
    var viewers = Set<String>()          // chi ha la Pinboard aperta adesso
    var onCursor: ((String, NSPoint) -> Void)?

    private init() {
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        if case .letto(let v) = Archivio.load(url, as: [String: BoardItem].self) { items = v }
    }

    private func save() {
        Archivio.write(items, to: url)
        NotificationCenter.default.post(name: .pinboardChanged, object: nil)
    }

    private var everyone: [String] { return core.store.peers.keys.filter { $0 != core.myId } }

    /// Unione di due versioni dello stesso elemento: vince la revisione più alta (a parità, l'id di chi ha modificato,
    /// uguale su tutti i Mac); i ♥ si uniscono voto per voto tenendo l'azione più recente di ciascuno (punto 13).
    static func merged(_ a: BoardItem?, _ b: BoardItem) -> BoardItem {
        guard let a = a else { return b }
        func key(_ x: BoardItem) -> String { return x.editor ?? x.by }
        var w = (b.rev > a.rev || (b.rev == a.rev && key(b) > key(a))) ? b : a
        if a.deleted == true || b.deleted == true { w.deleted = true }   // un'eliminazione non torna indietro
        if a.voteLog != nil || b.voteLog != nil {
            var log: [String: Double] = [:]
            for x in [a, b] {
                for v in x.votes ?? [] where log[v] == nil { log[v] = 0 }
                for (k, t) in x.voteLog ?? [:] where abs(t) >= abs(log[k] ?? 0) { log[k] = t }
            }
            w.voteLog = log
            let v = log.filter { $0.value >= 0 }.map { $0.key }.sorted()
            w.votes = v.isEmpty ? nil : v
        }
        return w
    }

    func update(_ it0: BoardItem) {
        var it = it0
        it.editor = core.myId
        it = Pinboard.merged(items[it.id], it)
        items[it.id] = it
        save()
        for p in everyone {
            var h = WireHeader(type: "bitem", fromId: core.myId, fromName: core.myName)
            h.conv = ConvRef.all
            h.bitem = it
            core.queueExtra(h, to: p, conv: ConvRef.all)
        }
    }

    /// Immagine nuova: copia locale e invio del file a tutti (una volta sola).
    func addImage(_ src: URL, at p: NSPoint) -> BoardItem? {
        guard let imp = BoardImages.importImage(src, into: folder) else { core.alert("Non riesco a leggere questa immagine."); return nil }
        let name = imp.0, size = imp.1
        let k = min(1, 420 / max(size.width, size.height))
        let it = BoardItem(id: UUID().uuidString, kind: "image", x: Double(p.x), y: Double(p.y), w: Double(size.width * k), h: Double(size.height * k),
                           file: name, link: nil)   // nessun percorso locale nella superficie condivisa (punto 56)
        let fileURL = folder.appendingPathComponent(name)
        for peer in everyone {
            var h = WireHeader(type: "file", fromId: core.myId, fromName: core.myName)
            h.conv = ConvRef.all
            h.fileName = name
            h.boardImage = name
            core.queueFile(h, file: fileURL, to: peer)
        }
        return it
    }

    func receive(_ h: WireHeader) {
        switch h.type {
        case "bitem":
            guard let it = h.bitem else { return }
            items[it.id] = Pinboard.merged(items[it.id], it)
            save()
        case "bpres":
            if h.text == "open" {
                viewers.insert(h.fromId)
                if PinboardWindow.isOpen { presence("here", to: [h.fromId]) }
            } else if h.text == "here" {
                viewers.insert(h.fromId)
            } else {
                viewers.remove(h.fromId)
            }
        case "bcur":
            guard let t = h.text else { return }
            let c = t.split(separator: ",").compactMap { Double($0) }
            if c.count == 2 { viewers.insert(h.fromId); onCursor?(h.fromId, NSPoint(x: c[0], y: c[1])) }
        default: break
        }
    }

    /// Immagine della Pinboard arrivata: va nella sua cartella, non nei ricevuti.
    func receiveImage(_ name: String, _ tmp: URL) {
        let dest = folder.appendingPathComponent((name as NSString).lastPathComponent)
        try? FileManager.default.removeItem(at: dest)
        try? FileManager.default.moveItem(at: tmp, to: dest)
        NotificationCenter.default.post(name: .pinboardChanged, object: nil)
    }

    func presence(_ what: String, to: [String]? = nil) {
        for p in to ?? Array(core.net.onlineIds.filter({ $0 != core.myId })) {
            var h = WireHeader(type: "bpres", fromId: core.myId, fromName: core.myName)
            h.text = what
            core.net.send(to: p, header: h, fileURL: nil, label: "") { _ in }
        }
    }

    private var lastCursor = Date.distantPast
    func sendCursor(_ p: NSPoint) {
        guard Date().timeIntervalSince(lastCursor) > 0.25, !viewers.isEmpty else { return }
        lastCursor = Date()
        for v in viewers where core.net.isOnline(v) {
            var h = WireHeader(type: "bcur", fromId: core.myId, fromName: core.myName)
            h.text = String(format: "%.0f,%.0f", p.x, p.y)
            core.net.send(to: v, header: h, fileURL: nil, label: "") { _ in }
        }
    }
}

final class PinboardWindow: NSObject, NSWindowDelegate {
    private static var current: PinboardWindow?
    static var isOpen: Bool { return current != nil }
    private let window: NSWindow
    private let board: BoardView
    private var core: AppCore { return AppCore.shared }

    static func show() {
        if let w = current { w.window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true); return }
        let w = PinboardWindow()
        current = w
        w.window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        Pinboard.shared.presence("open")
    }

    /// Da un messaggio della chat: immagine/file come immagine, testo come post-it collegato all'originale.
    /// Prima di fissare si mostra cosa vedranno tutti; da una conversazione privata o con parti oscurate serve conferma (punto 56).
    static func pin(_ it: ChatItem, convKey: String) {
        let priv = ConvRef(key: convKey)?.kind != .all
        let hiddenFile = it.spoiler == true
        let hiddenText = (it.text ?? "").contains("||")
        let who = it.outgoing ? AppCore.shared.myName : it.fromName
        let shown = AppCore.shared.firstName(who) + ": "
            + (it.text.map { AppCore.hidingSpoilers($0) } ?? (hiddenFile ? "📎 Allegato oscurato" : (it.fileName.map { "📎 " + $0 } ?? "")))
        let a = NSAlert()
        a.messageText = "Fissare nella Pinboard dello studio?"
        var info = "La Pinboard la vedono tutti i Mac dello studio."
        if priv { info += "\nIl messaggio viene da una conversazione privata: chi non ne fa parte lo vedrà." }
        if hiddenFile { info += "\nL'allegato è oscurato: nella Pinboard va solo un riquadro, non l'immagine." }
        if hiddenText { info += "\nLe parti oscurate restano oscurate." }
        a.informativeText = info + "\n\nAnteprima:\n" + String(shown.prefix(300))
        a.addButton(withTitle: "Fissa")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        show()
        guard let w = current else { return }
        let p = w.board.visibleCenter
        let link = convKey + "|" + it.id
        if !hiddenFile, let path = it.filePath, FileManager.default.fileExists(atPath: path), PrintPlusLink.canPrint(path) {
            if var b = Pinboard.shared.addImage(URL(fileURLWithPath: path), at: p) { b.link = link; w.board.add(b) }
        } else {
            w.board.add(BoardItem(id: UUID().uuidString, kind: "link", x: Double(p.x), y: Double(p.y), w: 240, h: 130,
                                  text: shown, link: link))
        }
    }

    private override init() {
        let W: CGFloat = 1200, H: CGFloat = 800
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.titled, .closable, .resizable, .miniaturizable],
                          backing: .buffered, defer: false)
        board = BoardView(frame: NSRect(x: 0, y: 0, width: 4000, height: 3000), folder: Pinboard.shared.folder)
        super.init()
        window.title = "Pinboard dello studio"
        Style.dress(window, ownTitle: false)
        window.minSize = NSSize(width: 700, height: 480)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        window.contentView = c
        let sv = NSScrollView(frame: NSRect(x: 0, y: 0, width: W, height: H - 40))
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true; sv.hasHorizontalScroller = true
        sv.allowsMagnification = true; sv.minMagnification = 0.25; sv.maxMagnification = 3
        sv.documentView = board
        c.addSubview(sv)
        let bar = boardToolbar(for: board, in: c, frame: NSRect(x: 14, y: H - 32, width: 760, height: 24)) { [weak self] in self?.importImages() }
        bar.autoresizingMask = [.minYMargin]
        var x = W - 16
        for (t, sel) in [("Stampa con Print+", #selector(printPlus)), ("Esporta PDF…", #selector(exportPDF))] {
            let b = TextButton(t, size: 11.5, frame: .zero)
            b.frame = NSRect(x: x - CGFloat(t.count) * 7 - 10, y: H - 30, width: CGFloat(t.count) * 7 + 10, height: 18)
            x = b.frame.minX - 14
            b.autoresizingMask = [.minXMargin, .minYMargin]
            b.onClick = { [weak self] in _ = self?.perform(sel) }
            c.addSubview(b)
            if sel == #selector(printPlus) && !PrintPlusLink.isInstalled { b.isHidden = true }
        }
        board.items = Array(Pinboard.shared.items.values)
        board.onChange = { it in Pinboard.shared.update(it) }
        board.onImport = { [weak self] u, p in
            if let it = Pinboard.shared.addImage(u, at: p) { self?.board.add(it) }
        }
        board.onMouseMove = { p in Pinboard.shared.sendCursor(p) }
        board.onOpenLink = { l in
            let parts = l.split(separator: "|").map(String.init)
            if parts.count == 2 { ChatWindowController.shared.showMessage(convKey: parts[0], id: parts[1]) }
            else if FileManager.default.fileExists(atPath: l) { NSWorkspace.shared.open(URL(fileURLWithPath: l)) }
        }
        Pinboard.shared.onCursor = { [weak self] id, p in
            guard let self = self else { return }
            let peer = AppCore.shared.store.peers[id]
            self.board.cursors[id] = (p, AppCore.shared.displayName(id), Style.personColor(peer?.color ?? 0), Date())
        }
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: .pinboardChanged, object: nil)
        // all'apertura si mostra la zona con gli elementi
        if !board.items.isEmpty { board.scrollToVisible(board.contentBounds) }
    }

    func windowWillClose(_ notification: Notification) {
        Pinboard.shared.presence("close")
        Pinboard.shared.viewers.removeAll()
        Pinboard.shared.onCursor = nil
        NotificationCenter.default.removeObserver(self)
        board.forgetImageCache()
        PinboardWindow.current = nil
    }

    @objc private func changed() {
        board.items = Array(Pinboard.shared.items.values)
    }

    private func importImages() {
        let p = NSOpenPanel()
        p.allowsMultipleSelection = true
        p.allowedFileTypes = ["jpg", "jpeg", "png", "tif", "tiff", "heic", "gif", "bmp", "pdf"]
        guard p.runModal() == .OK else { return }
        for (k, u) in p.urls.enumerated() {
            let pt = NSPoint(x: board.visibleCenter.x + CGFloat(k) * 40, y: board.visibleCenter.y + CGFloat(k) * 40)
            if let it = Pinboard.shared.addImage(u, at: pt) { board.add(it) }
        }
    }

    private func pdf() -> Data {
        let sel = board.contentBounds
        board.showVotes = true
        return board.dataWithPDF(inside: sel)
    }

    @objc private func exportPDF() {
        let s = NSSavePanel()
        s.allowedFileTypes = ["pdf"]
        s.nameFieldStringValue = "Pinboard.pdf"
        let d = pdf()
        s.beginSheetModal(for: window) { r in
            guard r == .OK, let u = s.url else { return }
            try? d.write(to: u, options: .atomic)
        }
    }

    @objc private func printPlus() {
        let u = AppCore.tempFile("Pinboard.pdf")
        do { try pdf().write(to: u, options: .atomic) } catch { core.alert("Non riesco a preparare il PDF della Pinboard."); return }
        if let e = PrintPlusLink.print([u]) { core.alert(e) }
    }
}
