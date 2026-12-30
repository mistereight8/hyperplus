import Cocoa

// Handoff: a fine giornata si lasciano le consegne a chi prosegue il lavoro (istruzioni, attività aperte, file).
// Chi le riceve le trova riassunte la mattina dopo (all'apertura dell'app o, se il Mac resta acceso,
// al primo controllo dopo le 7). Quando le prende in carico, chi le ha lasciate lo sa.

struct HandoffNote: Codable {
    var id: String
    var from: String
    var fromName: String
    var to: String
    var text: String
    var tasks: [String]
    var files: [String]
    var date: Date
    var done: [Int]? = nil
    var taken: Bool? = nil
}

private struct HandoffStore: Codable {
    var received: [HandoffNote] = []
    var shownDay: String = ""
    var acked: [String]? = nil   // prese in carico già segnate (una riga sola anche se l'invio si ripete, punto 58)
}

final class Handoff {
    static let shared = Handoff()
    private var core: AppCore { return AppCore.shared }
    private let url = Store.shared.dir.appendingPathComponent("consegne-handoff.json")
    private var data = HandoffStore()
    private var timer: Timer?

    var pending: [HandoffNote] { return data.received.filter { $0.taken != true } }

    private init() {
        if case .letto(let v) = Archivio.load(url, as: HandoffStore.self) { data = v }
        timer = Timer.scheduledTimer(withTimeInterval: 600, repeats: true) { [weak self] _ in self?.morningCheck() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in self?.morningCheck() }
    }

    private func save() {
        Archivio.write(data, to: url)
    }

    private static func dayKey(_ d: Date = Date()) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    /// La mattina: consegne arrivate prima di oggi e non ancora prese in carico.
    private func morningCheck() {
        let today = Handoff.dayKey()
        guard data.shownDay != today, Calendar.current.component(.hour, from: Date()) >= 7 else { return }
        let start = Calendar.current.startOfDay(for: Date())
        guard pending.contains(where: { $0.date < start }) else { return }
        data.shownDay = today
        save()
        HandoffWindow.show()
    }

    // MARK: Lasciare le consegne

    func ask() {
        let peers = core.store.peers.keys.filter { $0 != core.myId }.sorted { core.peerName($0) < core.peerName($1) }
        guard !peers.isEmpty else { core.alert("Non c'è nessun altro Mac a cui lasciare le consegne."); return }
        // attività aperte assegnate a me nei "Da fare", come punto di partenza
        let mine = SharedDB.shared.records("todo", deleted: false).filter {
            // assegnatoId (formato della finestra Da fare); "assegnato" con l'id solo nei record creati dalle riunioni 1.0.87
            SharedDB.val($0, "fatto") != "1" && (SharedDB.val($0, "assegnatoId") == core.myId
                || (SharedDB.val($0, "assegnatoId").isEmpty && SharedDB.val($0, "assegnato") == core.myId))
        }.map { r -> String in
            let e = SharedDB.val(r, "entro")
            return SharedDB.val(r, "lavoro") + (e.isEmpty ? "" : " (entro " + e + ")")
        }.filter { !$0.isEmpty }

        let v = NSView(frame: NSRect(x: 0, y: 0, width: 400, height: 300))
        func lab(_ s: String, _ y: CGFloat) {
            let l = NSTextField(labelWithString: s); l.font = Style.font(11, medium: true); l.textColor = Style.muted
            l.frame = NSRect(x: 0, y: y, width: 400, height: 16); v.addSubview(l)
        }
        lab("A CHI", 282)
        let who = NSPopUpButton(frame: NSRect(x: 0, y: 252, width: 400, height: 26), pullsDown: false)
        who.addItems(withTitles: peers.map { core.peerName($0) })
        v.addSubview(who)
        lab("ISTRUZIONI", 230)
        func area(_ y: CGFloat, _ h: CGFloat, _ text: String) -> NSTextView {
            let sv = NSScrollView(frame: NSRect(x: 0, y: y, width: 400, height: h))
            sv.hasVerticalScroller = true; sv.borderType = .bezelBorder
            let tv = NSTextView(frame: NSRect(x: 0, y: 0, width: 382, height: h))
            tv.isRichText = false; tv.font = Style.font(12.5); tv.string = text
            tv.textContainer?.widthTracksTextView = true
            sv.documentView = tv; v.addSubview(sv)
            return tv
        }
        let instr = area(150, 76, "")
        lab("ATTIVITÀ APERTE (una per riga)", 128)
        let tasks = area(40, 84, mine.joined(separator: "\n"))
        let attach = NSButton(checkboxWithTitle: "Allega dei file (li scegli dopo)", target: nil, action: nil)
        attach.frame = NSRect(x: 0, y: 6, width: 400, height: 22)
        v.addSubview(attach)

        let a = NSAlert()
        a.messageText = "Lascia le consegne"
        a.informativeText = "Chi le riceve le trova riassunte domattina, all'apertura di Hyper+."
        a.accessoryView = v
        a.addButton(withTitle: "Lascia le consegne")
        a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = instr
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let to = peers[max(0, who.indexOfSelectedItem)]
        let text = instr.string.trimmingCharacters(in: .whitespacesAndNewlines)
        let list = tasks.string.components(separatedBy: "\n").map { $0.trimmingCharacters(in: CharacterSet(charactersIn: " -•\t")) }.filter { !$0.isEmpty }
        guard !text.isEmpty || !list.isEmpty || attach.state == .on else { core.alert("Le consegne sono vuote."); return }
        var urls: [URL] = []
        if attach.state == .on {
            let p = NSOpenPanel()
            p.allowsMultipleSelection = true
            p.canChooseDirectories = true
            p.prompt = "Allega"
            if p.runModal() == .OK { urls = p.urls }
        }
        // di nuovo dopo la scelta dei file: annullando il pannello le consegne potrebbero essere vuote (punto 57)
        guard !text.isEmpty || !list.isEmpty || !urls.isEmpty else { core.alert("Le consegne sono vuote: non è stato inviato niente."); return }
        let c = ConvRef(kind: .direct, id: to)
        if !urls.isEmpty { core.sendFiles(urls, to: c) }
        let n = HandoffNote(id: UUID().uuidString, from: core.myId, fromName: core.myName, to: to, text: text, tasks: list,
                            files: urls.map { u -> String in
                                // le cartelle viaggiano compresse: il nome è quello che arriva davvero
                                var d: ObjCBool = false
                                return FileManager.default.fileExists(atPath: u.path, isDirectory: &d) && d.boolValue ? u.lastPathComponent + ".zip" : u.lastPathComponent
                            }, date: Date())
        var h = WireHeader(type: "handoff", fromId: core.myId, fromName: core.myName)
        h.conv = c
        h.handoff = n
        core.queueExtra(h, to: to, conv: c)
        core.systemLine("📋  Hai lasciato le consegne a " + core.displayName(to)
                        + " (\(list.count) attività" + (urls.isEmpty ? "" : ", \(urls.count) file: lo stato di consegna è sotto ciascun file") + ")", in: c)
    }

    // MARK: Ricevere

    func receive(_ h: WireHeader) {
        guard let n = h.handoff else { return }
        if h.type == "handoffok" {
            var ack = data.acked ?? []
            guard !ack.contains(n.id) else { return }
            ack.append(n.id)
            if ack.count > 500 { ack.removeFirst(ack.count - 500) }
            data.acked = ack
            save()
            core.systemLine("📋  " + h.fromName + " ha preso in carico le tue consegne"
                            + (n.done.map { $0.isEmpty ? "" : " (\($0.count)/\(n.tasks.count) attività già fatte)" } ?? ""), in: core.convOf(h))
            return
        }
        guard n.to == core.myId, !data.received.contains(where: { $0.id == n.id }) else { return }
        data.received.append(n)
        save()
        core.systemLine("📋  " + h.fromName + " ti ha lasciato le consegne: le trovi riassunte domattina (o nel menu del +)", in: core.convOf(h))
    }

    func toggle(_ id: String, task: Int) {
        guard let i = data.received.firstIndex(where: { $0.id == id }) else { return }
        var d = data.received[i].done ?? []
        if d.contains(task) { d.removeAll { $0 == task } } else { d.append(task) }
        data.received[i].done = d
        save()
    }

    func take(_ id: String) {
        guard let i = data.received.firstIndex(where: { $0.id == id }) else { return }
        data.received[i].taken = true
        save()
        let n = data.received[i]
        var h = WireHeader(type: "handoffok", fromId: core.myId, fromName: core.myName)
        let c = ConvRef(kind: .direct, id: n.from)
        h.conv = c
        h.handoff = n
        core.queueExtra(h, to: n.from, conv: c)
    }
}

// MARK: - Riepilogo del mattino

final class HandoffWindow: NSObject, NSWindowDelegate {
    private static var current: HandoffWindow?
    private let window: NSWindow
    private let doc = FlippedView(frame: .zero)
    private let scroll = NSScrollView(frame: .zero)
    private let saluto = Saluto.campo(.zero)
    private let empty = EmptyNote(.handoff, "Nessuna consegna in sospeso", "Quello che i colleghi ti lasciano a fine giornata lo trovi qui la mattina dopo.")

    static func show() {
        if let w = current { w.rebuild(); w.window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true); return }
        let w = HandoffWindow()
        current = w
        w.window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    private override init() {
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 560, height: 640), styleMask: [.titled, .closable, .resizable],
                          backing: .buffered, defer: false)
        super.init()
        window.title = "Consegne per oggi"
        Style.dress(window)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: 560, height: 640))
        c.autoresizingMask = [.width, .height]
        window.contentView = c
        saluto.frame = NSRect(x: 25, y: 640 - 96, width: 510, height: 80)
        saluto.autoresizingMask = [.width, .minYMargin]
        c.addSubview(saluto)
        let line = InkRule(frame: NSRect(x: 28, y: 640 - 113, width: 504, height: 1.5))
        line.autoresizingMask = [.width, .minYMargin]
        c.addSubview(line)
        scroll.frame = NSRect(x: 28, y: 0, width: 532, height: 640 - 114)
        scroll.autohidesScrollers = true
        scroll.autoresizingMask = [.width, .height]
        scroll.hasVerticalScroller = true
        scroll.drawsBackground = false
        scroll.documentView = doc
        c.addSubview(scroll)
        empty.cover(scroll)
        rebuild()
    }

    func windowWillClose(_ notification: Notification) { HandoffWindow.current = nil }

    private func rebuild() {
        doc.subviews.forEach { $0.removeFromSuperview() }
        let w = scroll.contentSize.width - 28
        var y: CGFloat = 0
        func label(_ s: String, _ size: CGFloat, medium: Bool = false, color: NSColor = Style.ink, height: CGFloat? = nil) {
            let l = NSTextField(wrappingLabelWithString: s)
            l.font = Style.font(size, medium: medium); l.textColor = color
            let h = height ?? max(18, ceil(l.sizeThatFits(NSSize(width: w, height: 2000)).height))
            l.frame = NSRect(x: 0, y: y, width: w, height: h)
            doc.addSubview(l)
            y += h + 6
        }
        let list = Handoff.shared.pending
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE d MMMM, HH:mm"
        Saluto.scrivi(saluto, AppCore.shared.firstName(AppCore.shared.myName))
        empty.isHidden = !list.isEmpty
        for n in list {
            if y > 0 {
                let l = RuleView(frame: NSRect(x: 0, y: y + 6, width: w, height: 1)); l.autoresizingMask = [.width]
                doc.addSubview(l)
                y += 8
            }
            y += 16
            label(n.fromName, 16, medium: true)
            y -= 4
            label(f.string(from: n.date), 12.5, color: Style.muted)
            y += 4
            if !n.text.isEmpty { label(n.text, 14) }
            for (i, t) in n.tasks.enumerated() {
                let b = NSButton(checkboxWithTitle: t, target: self, action: #selector(toggle(_:)))
                b.state = (n.done ?? []).contains(i) ? .on : .off
                b.identifier = NSUserInterfaceItemIdentifier(n.id + "|\(i)")
                b.font = Style.font(13.5)
                b.frame = NSRect(x: 0, y: y, width: w, height: 24)
                doc.addSubview(b)
                y += 28
            }
            if !n.files.isEmpty { label("In chat: " + n.files.joined(separator: ", "), 12, color: Style.muted) }
            y += 6
            let take = PaperButton("Preso in carico", primary: true)
            take.frame = NSRect(x: 0, y: y, width: 128, height: 28)
            take.onPress = { [weak self] in Handoff.shared.take(n.id); self?.rebuild() }
            let open = PaperButton("Apri la chat con " + AppCore.shared.firstName(n.fromName))
            open.sizeToFit()
            open.frame.origin = NSPoint(x: 138, y: y)
            open.onPress = { ChatWindowController.shared.show(convKey: ConvRef(kind: .direct, id: n.from).key) }
            doc.addSubview(open)
            doc.addSubview(take)
            y += 40
        }
        doc.frame = NSRect(x: 0, y: 0, width: w, height: max(y, scroll.contentSize.height))
    }

    @objc private func toggle(_ b: NSButton) {
        let p = (b.identifier?.rawValue ?? "").split(separator: "|")
        guard p.count == 2, let i = Int(p[1]) else { return }
        Handoff.shared.toggle(String(p[0]), task: i)
    }
}
