import Cocoa

// Radar: le attività dello studio, dalla più recente, filtrabili per persona e per commessa.
// Non c'è un archivio a parte: il Radar legge quello che questo Mac già sa (chat, pratiche, decisioni,
// votazioni, revisioni), quindi vede le conversazioni di cui fa parte.

struct RadarEvent {
    var date: Date
    var who: String
    var text: String
    var commessa: String
    var icon: HPIcon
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
    private let empty = EmptyNote(.radar, "Niente di nuovo negli ultimi 14 giorni", "File, pratiche, decisioni e votazioni compaiono qui da soli, dal più recente.")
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
        Style.dress(window)
        window.minSize = NSSize(width: 560, height: 360)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        window.contentView = c
        let title = NSTextField(labelWithString: "Cosa succede nello studio")
        title.font = Style.font(21, medium: true); title.textColor = Style.ink
        title.frame = NSRect(x: 24, y: H - 36, width: 300, height: 28)
        title.autoresizingMask = [.minYMargin]
        c.addSubview(title)
        people.frame = NSRect(x: W - 366, y: H - 36, width: 170, height: 26)
        jobs.frame = NSRect(x: W - 192, y: H - 36, width: 170, height: 26)
        let line = RuleView(frame: NSRect(x: 0, y: H - 52, width: W, height: 1))
        line.autoresizingMask = [.width, .minYMargin]
        c.addSubview(line)
        for p in [people, jobs] {
            p.autoresizingMask = [.minXMargin, .minYMargin]
            Style.flat(p)
            p.target = self
            p.action = #selector(filterChanged)
            c.addSubview(p)
        }
        let sv = NSScrollView(frame: NSRect(x: 26, y: 0, width: W - 26, height: H - 53))
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true
        sv.drawsBackground = false
        table.headerView = nil
        table.backgroundColor = .clear
        table.rowHeight = 50
        table.intercellSpacing = NSSize(width: 0, height: 0)
        Style.plain(table, in: sv)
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
        empty.cover(sv)
        table.sizeLastColumnToFit()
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
                                     commessa: title, icon: g.images ? .camera : .folder,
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
                                         commessa: title, icon: .star, open: { PollWindowController.open(pid) }))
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
                                     commessa: d.pratica ?? t, icon: .scales, open: { DecisioniWindowController.shared.show(convKey: key) }))
            }
            if d.revoked == true, let at = d.revokedAt, at > since {
                let who = d.revokedBy ?? "?"
                ev.append(RadarEvent(date: at, who: who, text: name(who) + (who == me ? " hai" : " ha")
                                        + " annullato la decisione · " + d.voce + ": " + d.testo,
                                     commessa: d.pratica ?? t, icon: .scales, open: { DecisioniWindowController.shared.show(convKey: key) }))
            }
        }
        // revisioni
        for r in Reviews.shared.recent(since: since) {
            let key = r.convKey ?? ConvRef.all.key
            let t = ConvRef(key: key).map { core.title($0) } ?? ""
            let msg = r.msgId
            ev.append(RadarEvent(date: r.date, who: r.author, text: name(r.author) + (r.author == me ? " hai" : " ha") + " aggiunto \(r.count) "
                                    + (r.count == 1 ? "osservazione" : "osservazioni") + " a una revisione in " + t,
                                 commessa: t, icon: .compose, open: { ChatWindowController.shared.showMessage(convKey: key, id: msg) }))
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
                                         commessa: job.isEmpty ? label : job, icon: col == "pratiche" ? .pratiche : .todo,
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
        empty.isHidden = !rows.isEmpty
        table.reloadData()
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        guard row < rows.count else { return nil }
        let e = rows[row]
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT")
        f.dateFormat = Calendar.current.isDateInToday(e.date) ? "'oggi' HH:mm" : (Calendar.current.isDateInYesterday(e.date) ? "'ieri' HH:mm" : "EEE d MMM HH:mm")
        return RadarRow(e, when: f.string(from: e.date))
    }

    @objc private func openRow() {
        let r = table.clickedRow
        guard r >= 0, r < rows.count else { return }
        rows[r].open()
    }
}

/// Riga del Radar: icona, che cosa è successo, quando e per quale lavoro.
private final class RadarRow: NSView {
    private let e: RadarEvent, when: String
    init(_ e: RadarEvent, when: String) {
        self.e = e; self.when = when
        super.init(frame: .zero)
        toolTip = e.text
        setAccessibilityElement(true)
        setAccessibilityRole(.staticText)
        setAccessibilityLabel(e.text + ", " + when)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
    override var isFlipped: Bool { return true }
    override func draw(_ dirtyRect: NSRect) {
        e.icon.draw(in: NSRect(x: 0, y: 15, width: 20, height: 20), flipped: true, ink: Style.ink)
        let par = NSMutableParagraphStyle(); par.lineBreakMode = .byTruncatingTail
        let w = max(10, bounds.width - 34 - 16)
        NSAttributedString(string: e.text, attributes: [.font: Style.font(13), .foregroundColor: Style.ink, .paragraphStyle: par]).draw(in: NSRect(x: 34, y: 8, width: w, height: 18))
        Style.label(when + (e.commessa.isEmpty ? "" : "  ·  " + e.commessa), size: 11, color: Style.muted, spacing: 0.3, paragraph: par).draw(in: NSRect(x: 34, y: 27, width: w, height: 16))
        Style.rule.setFill()
        NSBezierPath.fill(NSRect(x: 34, y: bounds.height - 1, width: bounds.width - 34, height: 1))
    }
}
