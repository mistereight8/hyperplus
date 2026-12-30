import Cocoa

/// Colonna di una tabella condivisa.
struct ColumnSpec {
    enum Kind {
        case text
        case date
        case check
        case days(String)   // giorni mancanti alla data del campo indicato
        case person         // persona assegnata, con il suo colore
        case team           // società (per chi ne segue più di una)
        case choice([String])          // scelta da un elenco (clic sulla cella)
        case computed((Rec) -> String) // data calcolata, non modificabile
    }
    let key: String
    let title: String
    let width: CGFloat
    let kind: Kind

    var isDate: Bool { if case .date = kind { return true }; return false }
}

final class PaperView: NSView {
    override var isFlipped: Bool { return true }
    override func draw(_ dirtyRect: NSRect) {
        Style.paper.setFill()
        NSBezierPath.fill(bounds)
    }
}

/// Come PaperView ma con l'origine in basso (coordinate standard di macOS): la usano le finestre
/// di accessi, resoconto, ferie e chiusure, disegnate misurando dal basso.
extension NSWindow {
    /// Ripristina posizione e dimensione salvate. Va chiamata DOPO aver costruito il contenuto: le viste
    /// sono disegnate sulla misura iniziale e poi seguono la finestra quando cambia dimensione.
    func restoreFrame(_ name: String) {
        setFrameAutosaveName(name)
        if frame.width < minSize.width || frame.height < minSize.height {
            var f = frame
            f.size.width = max(f.width, minSize.width)
            f.size.height = max(f.height, minSize.height)
            setFrame(f, display: false)
        }
    }
}

final class FlatPaperView: NSView {
    override func draw(_ dirtyRect: NSRect) {
        Style.paper.setFill()
        NSBezierPath.fill(bounds)
    }
}

final class RecordTable: NSTableView {
    var onDelete: (() -> Void)?
    override func drawGrid(inClipRect r: NSRect) { drawRowGrid(r) { super.drawGrid(inClipRect: $0) } }
    override func keyDown(with event: NSEvent) {
        if event.keyCode == 51 || event.keyCode == 117 {   // Backspace / Canc
            onDelete?()
        } else {
            super.keyDown(with: event)
        }
    }
}

/// Finestra tabella condivisa: "Pratiche" e "Da fare".
final class RecordWindowController: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate, NSMenuDelegate {

    static let praticheSpecs: [ColumnSpec] = [
        ColumnSpec(key: "nome", title: "Nome", width: 150, kind: .text),
        ColumnSpec(key: "countdown", title: "Cronometro consegna", width: 250, kind: .computed(Consegne.countdown)),
        ColumnSpec(key: "progetto", title: "Progetto", width: 170, kind: .text),
        ColumnSpec(key: "tipo", title: "Titolo", width: 96, kind: .choice(Pratica.tipi)),
        ColumnSpec(key: "stato", title: "Stato", width: 130, kind: .choice(Pratica.stati)),
        ColumnSpec(key: "deposito", title: "Deposito", width: 86, kind: .date),
        ColumnSpec(key: "integraEntro", title: "Integrazioni entro", width: 112, kind: .date),
        ColumnSpec(key: "approvazione", title: "Rilascio / approv.", width: 112, kind: .date),
        ColumnSpec(key: "inizioEntro", title: "Inizio entro", width: 92, kind: .computed(Pratica.inizioEntro)),
        ColumnSpec(key: "inizio", title: "Inizio lavori", width: 92, kind: .date),
        ColumnSpec(key: "varianti", title: "Varianti successive", width: 180, kind: .text),
        ColumnSpec(key: "fine", title: "Fine lavori", width: 86, kind: .date),
        ColumnSpec(key: "mancano", title: "Scadenza", width: 110, kind: .days("fine")),
        ColumnSpec(key: "consegna", title: "Consegna", width: 86, kind: .date),
        ColumnSpec(key: "oraConsegna", title: "Ora", width: 50, kind: .text),
        ColumnSpec(key: "elaborati", title: "Elaborati fatti/totali", width: 130, kind: .text),
        ColumnSpec(key: "note", title: "Note", width: 240, kind: .text)
    ]

    static let todoSpecs: [ColumnSpec] = [
        ColumnSpec(key: "fatto", title: "Fatto", width: 40, kind: .check),
        ColumnSpec(key: "lavoro", title: "Lavoro", width: 280, kind: .text),
        ColumnSpec(key: "_team", title: "Dipartimento", width: 150, kind: .team),
        ColumnSpec(key: "progetto", title: "Progetto", width: 170, kind: .text),
        ColumnSpec(key: "assegnato", title: "Assegnato a", width: 150, kind: .person),
        ColumnSpec(key: "entro", title: "Entro", width: 86, kind: .date),
        ColumnSpec(key: "mancano", title: "", width: 100, kind: .days("entro")),
        ColumnSpec(key: "countdown", title: "Cronometro consegna", width: 250, kind: .computed(Consegne.countdown)),
        ColumnSpec(key: "consegna", title: "Consegna", width: 86, kind: .date),
        ColumnSpec(key: "oraConsegna", title: "Ora", width: 50, kind: .text),
        ColumnSpec(key: "elaborati", title: "Elaborati fatti/totali", width: 130, kind: .text),
        ColumnSpec(key: "note", title: "Note", width: 240, kind: .text)
    ]

    static let pratiche = RecordWindowController(col: "pratiche", title: "Pratiche", newLabel: "+  Nuova pratica",
                                                 specs: praticheSpecs, defaultSort: ["fine"], doneKey: nil, warnDays: 30)
    static let todo = RecordWindowController(col: "todo", title: "Da fare", newLabel: "+  Nuovo lavoro",
                                             specs: todoSpecs, defaultSort: ["fatto", "entro"], doneKey: "fatto", warnDays: 1)

    let col: String
    let titleText: String
    let newLabel: String
    let specs: [ColumnSpec]
    let defaultSort: [String]
    let doneKey: String?
    let warnDays: Int

    private var window: NSWindow!
    private let table = RecordTable()
    private let titleLabel = NSTextField(labelWithString: "")
    private let metaLabel = NSTextField(labelWithString: "")
    private var trashButton: TextButton!
    private var doneButton: TextButton?
    private var rows: [Rec] = []
    private var showDeleted = false
    private var hideDone = false
    private var onlyMine = false
    private var mineButton: TextButton?
    private var companyFilter: String?          // nil = tutte le proprie società
    private var companyButton: TextButton?
    private var sortKeys: [String]
    private var sortAsc = true
    private var reloadScheduled = false

    private init(col: String, title: String, newLabel: String, specs: [ColumnSpec], defaultSort: [String], doneKey: String?, warnDays: Int) {
        self.col = col
        self.titleText = title
        self.newLabel = newLabel
        self.specs = specs
        self.defaultSort = defaultSort
        self.doneKey = doneKey
        self.warnDays = warnDays
        self.sortKeys = defaultSort
        super.init()
        build()
        NotificationCenter.default.addObserver(self, selector: #selector(dbChanged), name: .dbChanged, object: nil)
        reload()
    }

    // MARK: - Costruzione

    private func build() {
        let W: CGFloat = 1120
        let H: CGFloat = 620
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                         backing: .buffered, defer: false)
        w.title = titleText
        w.titleVisibility = .hidden
        w.titlebarAppearsTransparent = true
        w.isReleasedWhenClosed = false
        w.minSize = NSSize(width: doneKey != nil ? 900 : 640, height: 360)
        w.delegate = self
        w.center()
        window = w

        let c = PaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c

        titleLabel.frame = NSRect(x: 24, y: 34, width: 400, height: 28)
        titleLabel.font = Style.font(21, medium: true)
        titleLabel.textColor = Style.ink
        titleLabel.stringValue = titleText
        titleLabel.autoresizingMask = [.maxYMargin]
        c.addSubview(titleLabel)

        metaLabel.frame = NSRect(x: 24, y: 64, width: W - 48, height: 15)
        metaLabel.lineBreakMode = .byTruncatingTail
        metaLabel.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(metaLabel)

        // Pulsanti su una riga loro, da sinistra: restringendo la finestra non si sovrappongono al testo
        var x: CGFloat = 26
        func place(_ text: String, _ width: CGFloat, _ action: @escaping () -> Void) -> TextButton {
            let b = TextButton(text, size: 12, frame: NSRect(x: x, y: 92, width: width, height: 22))
            b.autoresizingMask = [.maxXMargin, .maxYMargin]
            b.onClick = action
            c.addSubview(b)
            x += width + 18
            return b
        }
        _ = place(newLabel, 130) { [weak self] in self?.newRecord() }
        if doneKey != nil {
            mineButton = place("Solo i miei", 84) { [weak self] in self?.toggleMine() }
            doneButton = place("Nascondi fatti", 104) { [weak self] in self?.toggleDone() }
        }
        _ = place("Esporta per Excel", 120) { [weak self] in self?.exportCSV() }
        trashButton = place("Eliminate", 130) { [weak self] in self?.toggleDeleted() }
        if doneKey != nil {
            // in fondo alla riga: se c'è un solo dipartimento è nascosto e non lascia buchi
            companyButton = place("Tutti i dipartimenti", 200) { [weak self] in self?.chooseCompany() }
        }

        let line = RuleView(frame: NSRect(x: 0, y: 124, width: W, height: 1))
        line.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(line)

        let sv = NSScrollView(frame: NSRect(x: 18, y: 125, width: W - 18, height: H - 125))
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true
        sv.hasHorizontalScroller = true
        sv.autohidesScrollers = true
        sv.borderType = .noBorder
        sv.drawsBackground = false

        for s in specs {
            let tc = NSTableColumn(identifier: NSUserInterfaceItemIdentifier(s.key))
            tc.width = s.width
            tc.minWidth = 30
            tc.headerCell.attributedStringValue = Style.label(s.title, size: 11, color: Style.muted, spacing: 0.6)
            switch s.kind {
            case .check:
                let cell = NSButtonCell()
                cell.setButtonType(.switch)
                cell.title = ""
                cell.alignment = .center
                tc.dataCell = cell
                tc.isEditable = true
            case .days, .person, .team, .choice, .computed:
                let cell = MiddleCell()
                cell.font = Style.font(12.5)
                cell.lineBreakMode = .byTruncatingTail
                tc.dataCell = cell
                tc.isEditable = false
            default:
                let cell = MiddleCell()
                cell.font = Style.font(12.5)
                cell.isEditable = true
                cell.lineBreakMode = .byTruncatingTail
                tc.dataCell = cell
                tc.isEditable = true
            }
            table.addTableColumn(tc)
        }
        table.rowHeight = 28
        Style.plain(table, in: sv)
        table.intercellSpacing = NSSize(width: 12, height: 2)
        table.gridStyleMask = [.solidHorizontalGridLineMask]
        table.gridColor = Style.rule
        table.backgroundColor = Style.paper
        table.columnAutoresizingStyle = .noColumnAutoresizing
        table.allowsMultipleSelection = true
        table.dataSource = self
        table.delegate = self
        table.onDelete = { [weak self] in self?.deleteSelected() }
        table.target = self
        table.action = #selector(tableClicked)
        let m = NSMenu()
        m.delegate = self
        table.menu = m
        sv.documentView = table
        c.addSubview(sv)
        empty.cover(sv)
        w.restoreFrame("Hyperplus-" + col)   // dopo i contenuti: così si ridimensionano con la finestra
    }

    // MARK: - Apertura e aggiornamento

    private var minuteTimer: Timer?
    private lazy var empty: EmptyNote = doneKey != nil
        ? EmptyNote(.todo, "Niente da fare", "«+ Nuovo lavoro», oppure da un messaggio della chat: chi lo prende in carico lo vede subito.")
        : EmptyNote(.pratiche, "Nessuna pratica", "«+ Nuova pratica» per cominciare: scadenze, consegne e integrazioni si ricordano da sole.")

    /// Apre la finestra e seleziona un record (dal menu delle consegne, punto 48).
    func show(select id: String) {
        show()
        if let i = rows.firstIndex(where: { $0.id == id }) {
            table.selectRowIndexes(IndexSet(integer: i), byExtendingSelection: false)
            table.scrollRowToVisible(i)
        }
    }

    func show() {
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
        // il cronometro delle consegne scorre: un aggiornamento al minuto finché la finestra è aperta
        if minuteTimer == nil {
            minuteTimer = Timer.scheduledTimer(withTimeInterval: 60, repeats: true) { [weak self] t in
                guard let self = self else { t.invalidate(); return }
                if !self.window.isVisible { t.invalidate(); self.minuteTimer = nil; return }
                self.scheduleReload()
            }
        }
    }

    @objc private func dbChanged() {
        scheduleReload()
    }

    /// Non ricarica mentre si sta scrivendo in una cella (si perderebbe la modifica in corso).
    private func scheduleReload() {
        if reloadScheduled { return }
        reloadScheduled = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [weak self] in
            guard let self = self else { return }
            self.reloadScheduled = false
            if self.table.editedRow >= 0 {
                self.scheduleReload()
            } else {
                self.reload()
            }
        }
    }

    private func reload() {
        let db = SharedDB.shared
        var list = db.records(col, deleted: showDeleted)
        if hideDone, let dk = doneKey {
            list = list.filter { SharedDB.val($0, dk) != "1" }
        }
        let teams = AppCore.shared.myTeams
        if let f = companyFilter, !teams.contains(f) { companyFilter = nil }
        if let f = companyFilter, doneKey != nil {
            list = list.filter { SharedDB.teamOf($0) == f }
        }
        if onlyMine {
            let me = AppCore.shared.myId
            list = list.filter { SharedDB.val($0, "assegnatoId") == me }
        }
        list.sort { a, b in
            for k in sortKeys {
                let x = sortValue(a, k), y = sortValue(b, k)
                if x != y { return sortAsc ? x < y : x > y }
            }
            return SharedDB.val(a, "_creato") < SharedDB.val(b, "_creato")
        }
        rows = list
        empty.isHidden = !rows.isEmpty || showDeleted
        table.reloadData()
        metaLabel.attributedStringValue = Style.label(metaText(), size: 11)
        trashButton.text = showDeleted ? "Torna all'elenco" : "Eliminate"
        doneButton?.text = hideDone ? "Mostra fatti" : "Nascondi fatti"
        mineButton?.text = onlyMine ? "Tutti" : "Solo i miei"
        let multi = teams.count > 1
        companyButton?.isHidden = !multi
        companyButton?.text = companyFilter.map { AppCore.teamTitle($0) + "  ▾" } ?? "Tutti i dipartimenti  ▾"
        table.tableColumn(withIdentifier: NSUserInterfaceItemIdentifier("_team"))?.isHidden = !multi
    }

    private func metaText() -> String {
        let db = SharedDB.shared
        let active = db.records(col, deleted: false)
        if showDeleted { return "Cestino · \(rows.count) eliminate · tasto destro > Ripristina" }
        if let dk = doneKey {
            let done = active.filter { SharedDB.val($0, dk) == "1" }.count
            let who = companyFilter.map { AppCore.teamTitle($0) } ?? AppCore.shared.teamTitle
            return who + "  ·  \(active.count - done) da fare  ·  \(done) fatti  ·  doppio clic su una cella per modificarla"
        }
        let soon = active.filter { r in
            guard let d = DateText.days(SharedDB.val(r, "fine")) else { return false }
            return d >= 0 && d <= warnDays
        }.count
        let wait = active.filter { Pratica.attendeIntegrazioni($0) }.count
        return "\(active.count) pratiche  ·  " + (wait > 0 ? "\(wait) in attesa di integrazioni  ·  " : "") + "\(soon) con fine lavori entro \(warnDays) giorni  ·  doppio clic su una cella per modificarla"
    }

    private func spec(_ c: NSTableColumn?) -> ColumnSpec? {
        guard let id = c?.identifier.rawValue else { return nil }
        return specs.first { $0.key == id }
    }

    private func isDateKey(_ k: String) -> Bool {
        return specs.contains { $0.key == k && $0.isDate }
    }

    private func sortValue(_ r: Rec, _ k: String) -> String {
        if let sp = specs.first(where: { $0.key == k }), case .computed(let fn) = sp.kind {
            let v = fn(r)
            return v.isEmpty ? "9999-99-99" : v
        }
        let v = SharedDB.val(r, k)
        if isDateKey(k) { return v.isEmpty ? "9999-99-99" : v }
        if let dk = doneKey, k == dk { return v == "1" ? "1" : "0" }
        return v.lowercased()
    }

    // MARK: - Tabella

    func numberOfRows(in tableView: NSTableView) -> Int {
        return rows.count
    }

    func tableView(_ tableView: NSTableView, objectValueFor tableColumn: NSTableColumn?, row: Int) -> Any? {
        guard row < rows.count, let s = spec(tableColumn) else { return nil }
        let r = rows[row]
        switch s.kind {
        case .check: return NSNumber(value: SharedDB.val(r, s.key) == "1" ? 1 : 0)
        case .date: return DateText.display(SharedDB.val(r, s.key))
        case .computed(let fn): return DateText.display(fn(r))
        case .choice:
            let v = SharedDB.val(r, s.key)
            if v.isEmpty { return Style.label("scegli…", size: 12, color: Style.faint, spacing: 0.2) }
            return v
        case .days(let from): return DateText.daysText(SharedDB.val(r, from))
        case .text: return SharedDB.val(r, s.key)
        case .team:
            return AppCore.teamTitle(SharedDB.teamOf(r))
        case .person:
            let pid = SharedDB.val(r, s.key + "Id")
            let name = (pid.isEmpty ? nil : AppCore.shared.personName(pid)) ?? SharedDB.val(r, s.key)
            if name.isEmpty {
                return Style.label("scegli…", size: 12, color: Style.faint, spacing: 0.2)
            }
            let color = pid.isEmpty ? Style.faint : Style.personColor(AppCore.shared.colorOf(pid))
            let out = NSMutableAttributedString(string: "■  ", attributes: [.font: Style.font(12), .foregroundColor: color])
            out.append(NSAttributedString(string: name, attributes: [.font: Style.font(12.5, medium: true), .foregroundColor: Style.ink]))
            return out
        }
    }

    func tableView(_ tableView: NSTableView, setObjectValue object: Any?, for tableColumn: NSTableColumn?, row: Int) {
        guard row < rows.count, let s = spec(tableColumn), !showDeleted else { return }
        let r = rows[row]
        let v: String
        switch s.kind {
        case .check:
            v = ((object as? NSNumber)?.intValue ?? 0) != 0 ? "1" : "0"
        case .date:
            guard let p = DateText.parse((object as? String) ?? "") else {
                NSSound.beep()
                return
            }
            v = p
        case .days, .person, .team, .choice, .computed:
            return
        case .text:
            v = ((object as? String) ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        }
        var ch = [s.key: v]
        if col == "pratiche" && s.key == "fine" { ch["_fineOrig"] = v.isEmpty ? "" : "manuale"; ch["_fineAuto"] = "" }   // origine esplicita (punto 15)
        if col == "pratiche" && s.key == "integraEntro" { ch.merge(Pratica.conTermine(r, v)) { a, _ in a } }
        SharedDB.shared.set(r.id, col: col, ch)
        if col == "pratiche" { Pratica.autoFill(r.id) }
    }

    func tableView(_ tableView: NSTableView, shouldEdit tableColumn: NSTableColumn?, row: Int) -> Bool {
        guard let s = spec(tableColumn), !showDeleted else { return false }
        switch s.kind {
        case .days, .person, .team, .choice, .computed: return false
        default: return true
        }
    }

    func tableView(_ tableView: NSTableView, willDisplayCell cell: Any, for tableColumn: NSTableColumn?, row: Int) {
        guard row < rows.count, let s = spec(tableColumn), let tc = cell as? NSTextFieldCell else { return }
        if case .person = s.kind { return }   // colori già nel testo
        let r = rows[row]
        var color = Style.ink
        let done = doneKey.map { SharedDB.val(r, $0) == "1" } ?? false
        if showDeleted || done {
            color = Style.faint
        } else if s.key == "integraEntro" {
            // termine non più attuale (integrazioni consegnate): resta scritto, ma in grigio
            if !Pratica.attendeIntegrazioni(r) { color = Style.faint } else if let d = DateText.days(SharedDB.val(r, s.key)), d <= 15 { color = Style.accent }
        } else if case .days(let from) = s.kind, let d = DateText.days(SharedDB.val(r, from)), d <= warnDays {
            color = Style.accent
        } else if case .computed(let fn) = s.kind, let d = DateText.days(fn(r)), d <= warnDays {
            color = Style.accent
        }
        tc.textColor = color
        let first = specs.first { if case .text = $0.kind { return true }; return false }?.key
        tc.font = s.key == first ? Style.font(12.5, medium: true) : Style.font(12.5)
    }

    func tableView(_ tableView: NSTableView, didClick tableColumn: NSTableColumn) {
        guard let s = spec(tableColumn) else { return }
        var k = s.key
        if case .days(let from) = s.kind { k = from }
        if sortKeys.first == k {
            sortAsc.toggle()
        } else {
            sortKeys = [k]
            sortAsc = true
        }
        reload()
    }

    func tableView(_ tableView: NSTableView, toolTipFor cell: NSCell, rect: NSRectPointer, tableColumn: NSTableColumn?,
                   row: Int, mouseLocation: NSPoint) -> String {
        guard row < rows.count, let s = spec(tableColumn) else { return "" }
        if s.key == "integraEntro" {
            return Pratica.attendeIntegrazioni(rows[row]) ? "Termine scritto nella richiesta di integrazioni. Avvisi a 15, 7, 3, 1 giorno e il giorno stesso."
                : "Conta solo con lo stato «Integrazione richiesta» o «Sospesa»."
        }
        if case .computed = s.kind {
            return "Termine massimo: 1 anno dal rilascio del permesso di costruire (art. 15, c. 2, DPR 380/2001). Se il titolo indica un termine più breve, vale quello."
        }
        if s.key == "fine", Pratica.isPdC(rows[row]), SharedDB.val(rows[row], "fine") == SharedDB.val(rows[row], "_fineAuto"),
           !SharedDB.val(rows[row], "fine").isEmpty {
            return "Calcolata: 3 anni dall'inizio lavori, termine massimo (art. 15, c. 2, DPR 380/2001). Scrivila a mano se il titolo dice diversamente o c'è una proroga."
        }
        var k = s.key
        if case .days(let from) = s.kind { k = from }
        guard let fv = rows[row].f[k] else { return "" }
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "dd/MM/yyyy HH:mm"
        return "Modificato da " + fv.by + " il " + f.string(from: fv.at)
    }

    // MARK: - Azioni

    private func newRecord() {
        if showDeleted { toggleDeleted() }
        let id = SharedDB.shared.create(col, team: col == "pratiche" ? "signorotto" : (companyFilter ?? AppCore.shared.myTeam))
        reload()
        guard let i = rows.firstIndex(where: { $0.id == id }) else { return }
        table.selectRowIndexes(IndexSet(integer: i), byExtendingSelection: false)
        table.scrollRowToVisible(i)
        if let ci = specs.firstIndex(where: { if case .text = $0.kind { return true }; return false }) {
            table.editColumn(ci, row: i, with: nil, select: true)
        }
    }

    private func toggleDeleted() {
        showDeleted.toggle()
        reload()
    }

    private func toggleMine() {
        onlyMine.toggle()
        reload()
    }

    // Clic sulla colonna "Assegnato a": menu con le persone e il loro colore
    private var assignTarget: String?

    @objc private func tableClicked() {
        let row = table.clickedRow, colIndex = table.clickedColumn
        guard !showDeleted, row >= 0, row < rows.count, colIndex >= 0, colIndex < table.tableColumns.count,
              let s = spec(table.tableColumns[colIndex]) else { return }
        assignTarget = rows[row].id
        let m = NSMenu()
        m.autoenablesItems = false
        let core = AppCore.shared
        if case .choice(let options) = s.kind {
            let cur = SharedDB.val(rows[row], s.key)
            for o in options + [""] {
                if o.isEmpty { m.addItem(.separator()) }
                let i = NSMenuItem(title: o.isEmpty ? "Nessuno" : o, action: #selector(setChoice(_:)), keyEquivalent: "")
                i.target = self
                i.representedObject = s.key + "|" + o
                i.state = o == cur && !o.isEmpty ? .on : .off
                m.addItem(i)
            }
            let r = table.frameOfCell(atColumn: colIndex, row: row)
            m.popUp(positioning: nil, at: NSPoint(x: r.minX, y: r.maxY + 2), in: table)
            return
        }
        if case .team = s.kind {
            let cur = SharedDB.teamOf(rows[row])
            for t in core.myTeams {
                let i = NSMenuItem(title: AppCore.teamTitle(t), action: #selector(setTeam(_:)), keyEquivalent: "")
                i.target = self
                i.representedObject = t
                i.state = t == cur ? .on : .off
                m.addItem(i)
            }
            let r = table.frameOfCell(atColumn: colIndex, row: row)
            m.popUp(positioning: nil, at: NSPoint(x: r.minX, y: r.maxY + 2), in: table)
            return
        }
        guard case .person = s.kind else { return }
        let current = SharedDB.val(rows[row], "assegnatoId")
        for p in core.teamPeople(SharedDB.teamOf(rows[row])) {
            let i = NSMenuItem(title: p.id == core.myId ? p.name + " (tu)" : p.name, action: #selector(assign(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = p.id
            i.image = Style.swatch(Style.personColor(core.colorOf(p.id)))
            i.state = p.id == current ? .on : .off
            m.addItem(i)
        }
        m.addItem(.separator())
        let none = NSMenuItem(title: "Nessuno", action: #selector(assign(_:)), keyEquivalent: "")
        none.target = self
        none.representedObject = ""
        m.addItem(none)
        let r = table.frameOfCell(atColumn: colIndex, row: row)
        m.popUp(positioning: nil, at: NSPoint(x: r.minX, y: r.maxY + 2), in: table)
    }

    @objc private func setChoice(_ sender: NSMenuItem) {
        guard let id = assignTarget, let kv = sender.representedObject as? String, let bar = kv.firstIndex(of: "|") else { return }
        assignTarget = nil
        let k = String(kv[kv.startIndex..<bar]), v = String(kv[kv.index(after: bar)...])
        SharedDB.shared.set(id, col: col, [k: v])
        if col == "pratiche" { Pratica.autoFill(id) }
        // il termine lo fissa la richiesta del Comune: si chiede subito, altrimenti nessuno lo ricorda
        if col == "pratiche", k == "stato", v == "Integrazione richiesta", let r = SharedDB.shared.recs[id], SharedDB.val(r, "integraEntro").isEmpty {
            DispatchQueue.main.async { RecordWindowController.askTermine(id) }
        }
    }

    static func askTermine(_ id: String) {
        guard let r = SharedDB.shared.recs[id] else { return }
        var typed = "", msg = SharedDB.val(r, "nome") + "\nEntro che giorno vanno consegnate? È la data scritta nella richiesta (es. 15/3/2027). Hyper+ avviserà tutti in tempo."
        while let t = Dialogs.askTextAllowEmpty(title: "Termine delle integrazioni", message: msg, value: typed, ok: "Salva") {
            if t.trimmingCharacters(in: .whitespaces).isEmpty { return }
            if let d = DateText.parse(t), !d.isEmpty { SharedDB.shared.set(id, col: "pratiche", ["integraEntro": d]); return }
            typed = t
            msg = "Data non riconosciuta: scrivila come 15/3/2027."
        }
    }

    @objc private func setTeam(_ sender: NSMenuItem) {
        guard let id = assignTarget, let t = sender.representedObject as? String else { return }
        assignTarget = nil
        guard let r = SharedDB.shared.all.first(where: { $0.id == id }) else { return }
        let old = SharedDB.teamOf(r)
        guard old != t else { return }
        // il reparto precedente riceve solo il riferimento con il nuovo reparto, così la riga sparisce anche da lui (punto 30)
        var prev = SharedDB.val(r, "_teamPrev").split(separator: ",").map(String.init)
        if !prev.contains(old) { prev.append(old) }
        var fields = ["_team": t, "_teamPrev": prev.joined(separator: ",")]
        // assegnatario che non fa parte del nuovo reparto: l'incarico resta senza assegnatario
        let core = AppCore.shared
        let who = SharedDB.val(r, "assegnatoId")
        if !who.isEmpty {
            let teamsOfWho: Set<String> = who == core.myId ? Set(core.myTeams) : core.peerTeams(who)
            if !teamsOfWho.isEmpty && !teamsOfWho.contains(t) {
                fields["assegnatoId"] = ""; fields["assegnato"] = ""
                core.alert(SharedDB.val(r, "assegnato") + " non fa parte di " + AppCore.teamTitle(t) + ": il lavoro resta senza assegnatario.")
            }
        }
        SharedDB.shared.set(id, col: col, fields)
    }

    private func chooseCompany() {
        let m = NSMenu()
        m.autoenablesItems = false
        let all = NSMenuItem(title: "Tutti i dipartimenti", action: #selector(pickCompany(_:)), keyEquivalent: "")
        all.target = self
        all.representedObject = ""
        all.state = companyFilter == nil ? .on : .off
        m.addItem(all)
        m.addItem(.separator())
        for t in AppCore.shared.myTeams {
            let i = NSMenuItem(title: AppCore.teamTitle(t), action: #selector(pickCompany(_:)), keyEquivalent: "")
            i.target = self
            i.representedObject = t
            i.state = companyFilter == t ? .on : .off
            m.addItem(i)
        }
        if let b = companyButton {
            m.popUp(positioning: nil, at: NSPoint(x: 0, y: b.bounds.height + 2), in: b)
        }
    }

    @objc private func pickCompany(_ sender: NSMenuItem) {
        guard let t = sender.representedObject as? String else { return }
        companyFilter = t.isEmpty ? nil : t
        reload()
    }

    @objc private func assign(_ sender: NSMenuItem) {
        guard let id = assignTarget, let pid = sender.representedObject as? String else { return }
        assignTarget = nil
        let name = pid.isEmpty ? "" : (AppCore.shared.personName(pid) ?? "")
        SharedDB.shared.set(id, col: col, ["assegnatoId": pid, "assegnato": name])
    }

    private func toggleDone() {
        hideDone.toggle()
        reload()
    }

    private func selectedRecords() -> [Rec] {
        var idx = table.selectedRowIndexes
        if table.clickedRow >= 0 && !idx.contains(table.clickedRow) {
            idx = IndexSet(integer: table.clickedRow)
        }
        return idx.filter { $0 < rows.count }.map { rows[$0] }
    }

    private func deleteSelected() {
        let sel = selectedRecords()
        guard !sel.isEmpty, !showDeleted else { return }
        let a = NSAlert()
        a.messageText = sel.count == 1 ? "Eliminare questa riga?" : "Eliminare \(sel.count) righe?"
        a.informativeText = "L'eliminazione vale per tutti i Mac. Le righe restano in \"Eliminate\" e si possono ripristinare."
        a.addButton(withTitle: "Elimina")
        a.addButton(withTitle: "Annulla")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        for r in sel { SharedDB.shared.set(r.id, col: col, ["_del": "1"]) }
    }

    @objc private func deleteFromMenu() {
        deleteSelected()
    }

    @objc private func restoreSelected() {
        for r in selectedRecords() { SharedDB.shared.set(r.id, col: col, ["_del": "0"]) }
    }

    @objc private func showHistory() {
        guard let r = selectedRecords().first else { return }
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "dd/MM/yyyy HH:mm"
        var lines: [String] = []
        for s in specs {
            if case .days = s.kind { continue }
            guard let fv = r.f[s.key] else { continue }
            let shown: String
            switch s.kind {
            case .date: shown = DateText.display(fv.v)
            case .check: shown = fv.v == "1" ? "sì" : "no"
            default: shown = fv.v
            }
            lines.append("\(s.title.isEmpty ? s.key : s.title): \(shown.isEmpty ? "—" : shown)\n    " + fv.by + ", " + f.string(from: fv.at))
        }
        if let c = r.f["_creato"] { lines.insert("Creata da " + c.by + ", " + f.string(from: c.at), at: 0) }
        let a = NSAlert()
        a.messageText = "Storico modifiche"
        a.informativeText = lines.joined(separator: "\n")
        a.runModal()
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        guard table.clickedRow >= 0 else { return }
        if showDeleted {
            add(menu, "Ripristina", #selector(restoreSelected))
        } else {
            add(menu, "Storico modifiche…", #selector(showHistory))
            menu.addItem(.separator())
            add(menu, "Elimina", #selector(deleteFromMenu))
        }
    }

    private func add(_ m: NSMenu, _ title: String, _ sel: Selector) {
        let i = NSMenuItem(title: title, action: sel, keyEquivalent: "")
        i.target = self
        m.addItem(i)
    }

    // MARK: - Esportazione CSV (si apre con Excel)

    private func exportCSV() {
        let p = NSSavePanel()
        p.allowedFileTypes = ["csv"]
        p.nameFieldStringValue = titleText + " " + DateText.iso.string(from: Date()) + ".csv"
        p.beginSheetModal(for: window) { [weak self] resp in
            guard let self = self, resp == .OK, let u = p.url else { return }
            do {
                try RecordWindowController.csv(col: self.col, specs: self.specs).write(to: u, options: .atomic)
            } catch {
                AppCore.shared.alert("Non riesco a salvare il file.")
            }
        }
    }

    /// CSV con ";" e BOM UTF-8: Excel in italiano lo apre direttamente con accenti e colonne giuste.
    static func csv(col: String, specs: [ColumnSpec]) -> Data {
        func esc(_ s: String) -> String {
            if s.contains(";") || s.contains("\"") || s.contains("\n") {
                return "\"" + s.replacingOccurrences(of: "\"", with: "\"\"") + "\""
            }
            return s
        }
        var out = [specs.map { esc($0.title.isEmpty ? "Scadenza" : $0.title) }.joined(separator: ";")]
        let recs = SharedDB.shared.records(col, deleted: false).sorted { SharedDB.val($0, "_creato") < SharedDB.val($1, "_creato") }
        for r in recs {
            out.append(specs.map { s -> String in
                switch s.kind {
                case .date: return esc(DateText.display(SharedDB.val(r, s.key)))
                case .days(let from): return esc(DateText.daysText(SharedDB.val(r, from)))
                case .check: return SharedDB.val(r, s.key) == "1" ? "sì" : ""
                case .text, .choice: return esc(SharedDB.val(r, s.key))
                case .computed(let fn): return esc(DateText.display(fn(r)))
                case .team:
                    return esc(AppCore.teamTitle(SharedDB.teamOf(r)))
                case .person:
                    let pid = SharedDB.val(r, s.key + "Id")
                    return esc((pid.isEmpty ? nil : AppCore.shared.personName(pid)) ?? SharedDB.val(r, s.key))
                }
            }.joined(separator: ";"))
        }
        let text = "\u{FEFF}" + out.joined(separator: "\r\n") + "\r\n"
        return text.data(using: .utf8) ?? Data()
    }
}
