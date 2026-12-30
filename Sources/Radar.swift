import Cocoa

// Radar: le attività dello studio, dalla più recente, filtrabili per persona e per commessa.
// Non c'è un archivio a parte: il Radar legge quello che questo Mac già sa (chat, pratiche, decisioni,
// votazioni, revisioni), quindi vede le conversazioni di cui fa parte.

struct RadarEvent {
    var date: Date
    var who: String
    var text: String
    var commessa: String
    var icon: String
    var open: () -> Void
}

final class RadarWindow: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate {
    private static var current: RadarWindow?
    private let window: NSWindow
    private let table = NSTableView()
    private let people = NSPopUpButton(frame: .zero, pullsDown: false)
    private let jobs = NSPopUpButton(frame: .zero, pullsDown: false)
    private var all: [RadarEvent] = []
    private var rows: [RadarEvent] = []
    private var timer: Timer?
    private var core: AppCore { return AppCore.shared }

    static func show() {
        if let w = current { w.reload(); w.window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true); return }
        let w = RadarWindow()
        current = w
        w.window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    private override init() {
        let W: CGFloat = 760, H: CGFloat = 560
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.titled, .closable, .resizable, .miniaturizable],
                          backing: .buffered, defer: false)
        super.init()
        window.title = "Radar dello studio"
        window.minSize = NSSize(width: 560, height: 360)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        window.contentView = c
        let title = NSTextField(labelWithString: "📡  Cosa succede nello studio")
        title.font = Style.font(18, medium: true); title.textColor = Style.ink
        title.frame = NSRect(x: 20, y: H - 44, width: 400, height: 24)
        title.autoresizingMask = [.minYMargin]
        c.addSubview(title)
        people.frame = NSRect(x: W - 440, y: H - 46, width: 200, height: 26)
        jobs.frame = NSRect(x: W - 230, y: H - 46, width: 210, height: 26)
        for p in [people, jobs] {
            p.autoresizingMask = [.minXMargin, .minYMargin]
            p.target = self
            p.action = #selector(filterChanged)
            c.addSubview(p)
        }
        let sv = NSScrollView(frame: NSRect(x: 20, y: 20, width: W - 40, height: H - 76))
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true
        sv.drawsBackground = false
        table.headerView = nil
        table.backgroundColor = .clear
        table.rowHeight = 40
        table.intercellSpacing = NSSize(width: 0, height: 2)
        let col = NSTableColumn(identifier: NSUserInterfaceItemIdentifier("e"))
        col.resizingMask = .autoresizingMask
        table.addTableColumn(col)
        table.columnAutoresizingStyle = .uniformColumnAutoresizingStyle
        table.dataSource = self
        table.delegate = self
        table.target = self
        table.doubleAction = #selector(openRow)
        sv.documentView = table
        c.addSubview(sv)
        for n in [Notification.Name.dbChanged, .decisioniChanged, .votazioniChanged, .reviewChanged] {
            NotificationCenter.default.addObserver(self, selector: #selector(refresh), name: n, object: nil)
        }
        timer = Timer.scheduledTimer(withTimeInterval: 30, repeats: true) { [weak self] _ in self?.reload() }
        reload()
    }

    func windowWillClose(_ notification: Notification) {
        timer?.invalidate()
        NotificationCenter.default.removeObserver(self)
        RadarWindow.current = nil
    }

    private var refreshScheduled = false
    @objc private func refresh() {
        guard !refreshScheduled else { return }
        refreshScheduled = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in self?.refreshScheduled = false; self?.reload() }
    }

    // MARK: Raccolta degli eventi

    private func collect() -> [RadarEvent] {
        let since = Date().addingTimeInterval(-14 * 86400)
        var ev: [RadarEvent] = []
        let me = core.myName
        func name(_ n: String) -> String { return n == me ? "Tu" : core.firstName(n) }

        // chat: file pubblicati (raggruppati per persona e conversazione, a distanza di 15 minuti), votazioni
        for (key, items) in core.store.history {
            guard let c = ConvRef(key: key) else { continue }
            let title = core.title(c)
            var group: (who: String, n: Int, images: Bool, date: Date, id: String)?
            func flush() {
                guard let g = group else { return }
                let what = g.n == 1 ? (g.images ? "un'immagine" : "un file") : "\(g.n) " + (g.images ? "nuove immagini" : "nuovi file")
                let id = g.id
                ev.append(RadarEvent(date: g.date, who: g.who, text: name(g.who) + (g.who == me ? " hai" : " ha") + " pubblicato " + what + " in " + title,
                                     commessa: title, icon: g.images ? "🖼" : "📎",
                                     open: { ChatWindowController.shared.showMessage(convKey: key, id: id) }))
                group = nil
            }
            for it in items where it.date > since && it.deleted != true && it.system != true && it.local != true {
                let who = it.outgoing ? me : it.fromName
                if it.fileName != nil {
                    let img = UnoPerCento.isImage(it.fileName ?? "")
                    if var g = group, g.who == who, it.date.timeIntervalSince(g.date) < 900 {
                        g.n += 1; g.images = g.images && img; g.date = it.date; g.id = it.id; group = g
                    } else { flush(); group = (who, 1, img, it.date, it.id) }
                } else { flush() }
                if let pid = it.pollId, let p = Votazioni.shared.poll(pid) {
                    ev.append(RadarEvent(date: it.date, who: who, text: name(who) + (who == me ? " hai" : " ha") + " aperto una votazione: " + p.title,
                                         commessa: title, icon: "▦", open: { PollWindowController.open(pid) }))
                }
            }
            flush()
        }
        // decisioni
        // registrazione e annullamento sono due eventi distinti, ciascuno con la sua data e il suo autore (punto 59)
        for d in Decisioni.shared.list(convKey: nil) {
            let t = ConvRef(key: d.convKey).map { core.title($0) } ?? ""
            let key = d.convKey
            if d.date > since {
                ev.append(RadarEvent(date: d.date, who: d.byName, text: name(d.byName) + (d.byName == me ? " hai" : " ha")
                                        + " registrato una decisione · " + d.voce + ": " + d.testo,
                                     commessa: d.pratica ?? t, icon: "⚖︎", open: { DecisioniWindowController.shared.show(convKey: key) }))
            }
            if d.revoked == true, let at = d.revokedAt, at > since {
                let who = d.revokedBy ?? "?"
                ev.append(RadarEvent(date: at, who: who, text: name(who) + (who == me ? " hai" : " ha")
                                        + " annullato la decisione · " + d.voce + ": " + d.testo,
                                     commessa: d.pratica ?? t, icon: "⚖︎", open: { DecisioniWindowController.shared.show(convKey: key) }))
            }
        }
        // revisioni
        for r in Reviews.shared.recent(since: since) {
            let key = r.convKey ?? ConvRef.all.key
            let t = ConvRef(key: key).map { core.title($0) } ?? ""
            let msg = r.msgId
            ev.append(RadarEvent(date: r.date, who: r.author, text: name(r.author) + (r.author == me ? " hai" : " ha") + " aggiunto \(r.count) "
                                    + (r.count == 1 ? "osservazione" : "osservazioni") + " a una revisione in " + t,
                                 commessa: t, icon: "✎", open: { ChatWindowController.shared.showMessage(convKey: key, id: msg) }))
        }
        // pratiche e Da fare: chi ha cambiato cosa (le date sono scadenze)
        let dateKeys: Set<String> = ["deposito", "approvazione", "inizio", "fine", "entro", "consegna", "oraConsegna", "integraEntro"]
        let labels: [String: String] = ["stato": "stato", "fine": "fine lavori", "inizio": "inizio lavori", "approvazione": "rilascio",
                                        "deposito": "deposito", "integraEntro": "termine integrazioni", "entro": "scadenza", "consegna": "consegna", "elaborati": "elaborati",
                                        "fatto": "fatto", "varianti": "varianti", "note": "note", "assegnato": "assegnazione"]
        for col in ["pratiche", "todo"] where col != "pratiche" || core.isSP {
            for r in SharedDB.shared.records(col, deleted: false) {
                let job = col == "pratiche" ? SharedDB.val(r, "nome") : SharedDB.val(r, "progetto")
                let label = col == "pratiche" ? [SharedDB.val(r, "nome"), SharedDB.val(r, "progetto")].filter { !$0.isEmpty }.joined(separator: " · ")
                                              : SharedDB.val(r, "lavoro")
                var byWho: [String: (Date, [String], Bool)] = [:]
                for (k, f) in r.f where !k.hasPrefix("_") && f.at > since {
                    var e = byWho[f.by] ?? (f.at, [], false)
                    if f.at > e.0 { e.0 = f.at }
                    if let l = labels[k] { e.1.append(l) }
                    if dateKeys.contains(k) { e.2 = true }
                    byWho[f.by] = e
                }
                for (who, e) in byWho {
                    let fields = Array(Set(e.1)).sorted().joined(separator: ", ")
                    let verb = e.2 ? " modificato una scadenza" : " aggiornato"
                    let what = (col == "pratiche" ? " la pratica " : " il lavoro ") + label + (fields.isEmpty ? "" : " (" + fields + ")")
                    ev.append(RadarEvent(date: e.0, who: who, text: name(who) + (who == me ? " hai" : " ha") + verb + (e.2 ? " ·" : "") + what,
                                         commessa: job.isEmpty ? label : job, icon: e.2 ? "⏱" : (col == "pratiche" ? "🏛" : "☐"),
                                         open: { col == "pratiche" ? RecordWindowController.pratiche.show() : RecordWindowController.todo.show() }))
                }
            }
        }
        return ev.sorted { $0.date > $1.date }
    }

    @objc private func filterChanged() { applyFilter() }

    private func reload() {
        all = collect()
        let selP = people.titleOfSelectedItem, selJ = jobs.titleOfSelectedItem
        people.removeAllItems(); people.addItem(withTitle: "Tutte le persone")
        people.addItems(withTitles: Array(Set(all.map { $0.who == core.myName ? "Tu" : $0.who })).sorted())
        jobs.removeAllItems(); jobs.addItem(withTitle: "Tutte le commesse")
        jobs.addItems(withTitles: Array(Set(all.map { $0.commessa }.filter { !$0.isEmpty })).sorted())
        if let s = selP, people.itemTitles.contains(s) { people.selectItem(withTitle: s) }
        if let s = selJ, jobs.itemTitles.contains(s) { jobs.selectItem(withTitle: s) }
        applyFilter()
    }

    private func applyFilter() {
        let p = people.indexOfSelectedItem > 0 ? people.titleOfSelectedItem : nil
        let j = jobs.indexOfSelectedItem > 0 ? jobs.titleOfSelectedItem : nil
        rows = all.filter { e in
            (p == nil || (e.who == core.myName ? "Tu" : e.who) == p!) && (j == nil || e.commessa == j!)
        }
        table.reloadData()
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return max(rows.count, 1) }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let v = NSTextField(wrappingLabelWithString: "")
        guard row < rows.count else {
            v.stringValue = "Niente di nuovo negli ultimi 14 giorni."
            v.textColor = Style.muted
            return v
        }
        let e = rows[row]
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT")
        f.dateFormat = Calendar.current.isDateInToday(e.date) ? "'oggi' HH:mm" : (Calendar.current.isDateInYesterday(e.date) ? "'ieri' HH:mm" : "EEE d MMM HH:mm")
        let s = NSMutableAttributedString(string: e.icon + "  ", attributes: [.font: Style.font(13)])
        s.append(NSAttributedString(string: e.text, attributes: [.font: Style.font(12.5), .foregroundColor: Style.ink]))
        s.append(NSAttributedString(string: "\n" + f.string(from: e.date) + (e.commessa.isEmpty ? "" : "  ·  " + e.commessa),
                                    attributes: [.font: Style.font(10.5), .foregroundColor: Style.muted]))
        v.attributedStringValue = s
        v.lineBreakMode = .byTruncatingTail
        v.maximumNumberOfLines = 2
        return v
    }

    @objc private func openRow() {
        let r = table.clickedRow
        guard r >= 0, r < rows.count else { return }
        rows[r].open()
    }
}
