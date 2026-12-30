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
    var viva = false          // è cambiata una scadenza: barretta in vermiglio
    var titolo: String? = nil    // se c'è, si legge questo per primo (la pratica, il lavoro, la decisione)
    var sotto = ""
    var open: () -> Void
}

final class RadarWindow: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate {
    private static var current: RadarWindow?
    private let window: NSWindow
    private let table = NSTableView()
    private let people = NSPopUpButton(frame: .zero, pullsDown: false)
    private let jobs = NSPopUpButton(frame: .zero, pullsDown: false)
    private var all: [RadarEvent] = []
    private enum Riga { case giorno(Date), evento(RadarEvent) }
    private var rows: [Riga] = []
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
        let W: CGFloat = 780, H: CGFloat = 660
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
        let title = NSTextField(labelWithString: "")
        title.attributedStringValue = Style.title("Radar", size: 32)
        title.frame = NSRect(x: 24, y: H - 56, width: 200, height: 40)
        title.autoresizingMask = [.minYMargin]
        c.addSubview(title)
        people.frame = NSRect(x: W - 372, y: H - 50, width: 170, height: 26)
        jobs.frame = NSRect(x: W - 194, y: H - 50, width: 170, height: 26)
        for p in [people, jobs] {
            p.autoresizingMask = [.minXMargin, .minYMargin]
            Style.flat(p)
            p.target = self
            p.action = #selector(filterChanged)
            c.addSubview(p)
        }
        let sv = NSScrollView(frame: NSRect(x: 0, y: 0, width: W, height: H - 68))
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true
        sv.drawsBackground = false
        table.headerView = nil
        table.backgroundColor = .clear
        table.rowHeight = 54
        table.selectionHighlightStyle = .none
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
                                     commessa: d.pratica ?? t, icon: .scales, titolo: "Deciso: \(d.voce), \(d.testo.replacingOccurrences(of: "\n", with: " "))", sotto: "\(name(d.byName)), \(d.pratica ?? t)",
                                     open: { DecisioniWindowController.shared.show(convKey: key) }))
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
                    let cosa = fields.isEmpty ? (col == "pratiche" ? "la pratica" : "il lavoro") : fields
                    ev.append(RadarEvent(date: e.0, who: who, text: name(who) + (who == me ? " hai" : " ha") + verb + (e.2 ? " ·" : "") + what,
                                         commessa: job.isEmpty ? label : job, icon: col == "pratiche" ? .pratiche : .todo, viva: e.2,
                                         titolo: label, sotto: "\(name(who)) \(who == me ? "hai" : "ha") aggiornato \(cosa)",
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
        let list = all.filter { e in
            (p == nil || (e.who == core.myName ? "Tu" : e.who) == p!) && (j == nil || e.commessa == j!)
        }
        rows = []
        var day: Date?
        for e in list {
            let d = Calendar.current.startOfDay(for: e.date)
            if d != day { rows.append(.giorno(d)); day = d }
            rows.append(.evento(e))
        }
        empty.isHidden = !rows.isEmpty
        table.reloadData()
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, heightOfRow row: Int) -> CGFloat {
        guard row < rows.count else { return 54 }
        if case .giorno = rows[row] { return row == 0 ? 66 : 84 }
        return 54
    }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        guard row < rows.count else { return nil }
        switch rows[row] {
        case .giorno(let d): return GiornoRow(d)
        case .evento(let e): return RadarRow(e)
        }
    }

    @objc private func openRow() {
        let r = table.clickedRow
        guard r >= 0, r < rows.count, case .evento(let e) = rows[r] else { return }
        e.open()
    }
}

/// Testata di un giorno: numero grande, nome del giorno e del mese, filo d'inchiostro. La stessa della chat.
final class GiornoRow: NSView {
    static let filo: CGFloat = 86   // la colonna degli orari
    private let date: Date
    init(_ d: Date) {
        date = d
        super.init(frame: .zero)
        setAccessibilityElement(true)
        setAccessibilityRole(.staticText)
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE d MMMM"
        setAccessibilityLabel(f.string(from: d))
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
    override var isFlipped: Bool { return true }
    override func draw(_ dirtyRect: NSRect) {
        let cal = Calendar.current, x = GiornoRow.filo, b = bounds.height - 18
        let num = NSAttributedString(string: "\(cal.component(.day, from: date))", attributes: [.font: Style.light(50), .foregroundColor: Style.ink, .kern: -2.5])
        num.draw(at: NSPoint(x: x + 5 - num.size().width, y: b - Style.light(50).ascender + 1))
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "EEEE"
        let name = (cal.isDateInToday(date) ? "oggi, " : (cal.isDateInYesterday(date) ? "ieri, " : "")) + f.string(from: date)
        f.dateFormat = "LLLL"
        let a = Style.label(name, size: 12.5, color: Style.ink, spacing: 0, medium: true), m = Style.label(f.string(from: date), size: 12.5, color: Style.muted, spacing: 0)
        let base = b - Style.font(12.5).ascender
        a.draw(at: NSPoint(x: x + 24, y: base - 16))
        m.draw(at: NSPoint(x: x + 24, y: base))
        let from = x + 24 + max(m.size().width, 0) + 12
        Style.ink.setFill()
        NSBezierPath.fill(NSRect(x: from, y: b - 1, width: max(0, bounds.width - from - 28), height: 1))
    }
}

/// Riga del Radar: ora, barretta, icona, che cosa è successo e per quale lavoro.
private final class RadarRow: NSView {
    private let e: RadarEvent
    private static let ora: DateFormatter = { let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "HH:mm"; return f }()
    private var hover = false { didSet { needsDisplay = true } }
    private var tracking: NSTrackingArea?
    init(_ e: RadarEvent) {
        self.e = e
        super.init(frame: .zero)
        toolTip = e.text + "\nDoppio clic per aprire"
        setAccessibilityElement(true)
        setAccessibilityRole(.staticText)
        setAccessibilityLabel(e.text + ", " + RadarRow.ora.string(from: e.date))
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
    override var isFlipped: Bool { return true }
    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }
    override func mouseEntered(with event: NSEvent) { hover = true }
    override func mouseExited(with event: NSEvent) { hover = false }

    /// Il testo in due pesi: prima del punto chi e che cosa, il resto sotto.
    private var parti: (String, String) {
        if let t = e.titolo, !t.isEmpty { return (t, e.sotto) }
        guard let k = e.text.range(of: " · ") else { return (e.text, e.commessa) }
        let sotto = String(e.text[k.upperBound...])
        return (String(e.text[..<k.lowerBound]), sotto)
    }

    override func draw(_ dirtyRect: NSRect) {
        let x = GiornoRow.filo
        if hover { Style.tint.setFill(); NSBezierPath.fill(NSRect(x: x + 16, y: 2, width: bounds.width - x - 16 - 20, height: bounds.height - 8)) }
        Style.rule.setFill()
        NSBezierPath.fill(NSRect(x: x, y: 0, width: 1, height: bounds.height))
        let t = NSAttributedString(string: RadarRow.ora.string(from: e.date), attributes: [
            .font: NSFont.monospacedDigitSystemFont(ofSize: 11, weight: .regular), .foregroundColor: e.viva ? Style.accent : Style.muted])
        t.draw(at: NSPoint(x: x - 11 - t.size().width, y: 9))
        (e.viva ? Style.accent : Style.ink).setFill()
        NSBezierPath.fill(NSRect(x: x - 2, y: 7, width: 5, height: 17))
        e.icon.draw(in: NSRect(x: x + 24, y: 8, width: 22, height: 22), flipped: true, ink: Style.ink)
        let par = NSMutableParagraphStyle(); par.lineBreakMode = .byTruncatingTail
        let tx = x + 58, w = max(10, bounds.width - tx - 28), (a, b) = parti
        NSAttributedString(string: a, attributes: [.font: Style.font(13.5, medium: true), .foregroundColor: Style.ink, .paragraphStyle: par]).draw(in: NSRect(x: tx, y: 7, width: w, height: 18))
        Style.label(b, size: 12.5, color: Style.muted, spacing: 0, paragraph: par).draw(in: NSRect(x: tx, y: 25, width: w, height: 17))
    }
}
