import Cocoa

/// Le timbrature di CHI USA QUESTO MAC: per il giorno corrente gli orari, per gli altri giorni solo
/// se ha timbrato entrata e uscita. Niente ore: il resoconto è solo sui Mac abilitati (ResocontoWindowController).
final class PresenzeWindowController: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate {
    static let shared = PresenzeWindowController()

    private var window: NSWindow!
    private let table = NSTableView()
    private let monthLabel = NSTextField(labelWithString: "")
    private let totalLabel = NSTextField(labelWithString: "")
    private var month = Calendar.current.dateComponents([.year, .month], from: Date())

    private struct Row { var day: String; var entrata: Bool; var uscita: Bool; var inTime: String; var outTime: String }
    private var rows: [Row] = []
    private var core: AppCore { return AppCore.shared }

    static let dayFmt: DateFormatter = {
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEE d"; return f
    }()
    static let monthFmt: DateFormatter = {
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "LLLL yyyy"; return f
    }()

    override init() {
        super.init()
        build()
    }

    private func build() {
        let W: CGFloat = 440, H: CGFloat = 520
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable],
                         backing: .buffered, defer: false)
        w.title = "I miei accessi"
        w.minSize = NSSize(width: 380, height: 340)
        w.delegate = self
        w.center()
        w.setFrameAutosaveName("HyperplusPresenze")
        window = w

        let c = PaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c

        let who = NSTextField(labelWithString: core.myName)
        who.frame = NSRect(x: 20, y: H - 44, width: W - 40, height: 24)
        who.font = Style.font(17, medium: true)
        who.textColor = Style.ink
        who.autoresizingMask = [.width, .minYMargin]
        c.addSubview(who)

        let prev = TextButton("‹", size: 20, frame: NSRect(x: 20, y: H - 78, width: 20, height: 24))
        prev.autoresizingMask = [.minYMargin]
        prev.onClick = { [weak self] in self?.step(-1) }
        c.addSubview(prev)

        monthLabel.frame = NSRect(x: 44, y: H - 76, width: 190, height: 20)
        monthLabel.font = Style.font(13, medium: true)
        monthLabel.textColor = Style.ink
        monthLabel.autoresizingMask = [.minYMargin]
        c.addSubview(monthLabel)

        let next = TextButton("›", size: 20, frame: NSRect(x: 240, y: H - 78, width: 20, height: 24))
        next.autoresizingMask = [.minYMargin]
        next.onClick = { [weak self] in self?.step(1) }
        c.addSubview(next)

        let scroll = NSScrollView(frame: NSRect(x: 20, y: 56, width: W - 40, height: H - 56 - 92))
        scroll.autoresizingMask = [.width, .height]
        scroll.hasVerticalScroller = true
        scroll.borderType = .noBorder
        scroll.drawsBackground = false

        table.backgroundColor = .clear
        table.rowHeight = 26
        table.gridStyleMask = []
        table.usesAlternatingRowBackgroundColors = false
        table.headerView = NSTableHeaderView()
        table.dataSource = self
        table.delegate = self
        for (key, title, width) in [("day", "Giorno", CGFloat(160)), ("in", "Entrata", 100), ("out", "Uscita", 100)] {
            let col = NSTableColumn(identifier: NSUserInterfaceItemIdentifier(key))
            col.title = title
            col.width = width
            col.headerCell.attributedStringValue = Style.label(title, size: 11, color: Style.muted, spacing: 0.6)
            table.addTableColumn(col)
        }
        scroll.documentView = table
        c.addSubview(scroll)

        let line = RuleView(frame: NSRect(x: 0, y: 48, width: W, height: 1))
        line.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(line)

        totalLabel.frame = NSRect(x: 20, y: 16, width: W - 40, height: 20)
        totalLabel.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(totalLabel)
    }

    func show() {
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    private func step(_ n: Int) {
        var d = DateComponents(); d.month = n
        if let base = Calendar.current.date(from: month),
           let moved = Calendar.current.date(byAdding: d, to: base) {
            month = Calendar.current.dateComponents([.year, .month], from: moved)
        }
        reload()
    }

    private func reload() {
        if let d = Calendar.current.date(from: month) {
            monthLabel.stringValue = PresenzeWindowController.monthFmt.string(from: d).capitalized
        }
        let prefix = String(format: "%04d-%02d", month.year ?? 2026, month.month ?? 1)
        let mine = SharedDB.shared.records("timbrature", deleted: false)
            .filter { SharedDB.val($0, "persona") == core.myId && SharedDB.val($0, "giorno").hasPrefix(prefix) }
        var byDay: [String: [Rec]] = [:]
        for r in mine { byDay[SharedDB.val(r, "giorno"), default: []].append(r) }
        let today = DateText.iso.string(from: Date())
        let t = core.todayTimes()
        rows = byDay.keys.sorted().map { day in
            let list = byDay[day] ?? []
            let isToday = day == today
            return Row(day: day,
                       entrata: list.contains { SharedDB.val($0, "kind") == "entrata" },
                       uscita: list.contains { SharedDB.val($0, "kind") == "uscita" },
                       inTime: isToday ? (t.entrata ?? "") : "", outTime: isToday ? (t.uscita ?? "") : "")
        }
        let text = rows.isEmpty ? "Nessuna timbratura in questo mese"
            : "\(rows.count) " + (rows.count == 1 ? "giorno" : "giorni") + " con timbrature"
        totalLabel.attributedStringValue = Style.label(text, size: 12, color: Style.ink, spacing: 0.2, medium: true)
        table.reloadData()
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let r = rows[row]
        let id = tableColumn?.identifier.rawValue ?? ""
        let text: String
        var missing = false
        switch id {
        case "day":
            text = DateText.isoStamp.date(from: r.day + "T00:00:00")
                .map { PresenzeWindowController.dayFmt.string(from: $0).capitalized } ?? r.day
        case "in":
            text = !r.inTime.isEmpty ? r.inTime : (r.entrata ? "✓" : "—")
            missing = !r.entrata
        default:
            text = !r.outTime.isEmpty ? r.outTime : (r.uscita ? "✓" : "—")
            missing = !r.uscita
        }
        let cell = NSTextField(labelWithString: text)
        cell.font = id == "day" ? Style.font(12.5) : Style.font(13, medium: true)
        cell.textColor = missing ? Style.accent : Style.ink
        return cell
    }
}

/// Resoconto presenze di tutti: solo sui Mac abilitati con la password.
final class ResocontoWindowController: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate {
    static let shared = ResocontoWindowController()

    private var window: NSWindow!
    private let table = NSTableView()
    private let monthLabel = NSTextField(labelWithString: "")
    private let totalLabel = NSTextField(labelWithString: "")
    private let personPopup = NSPopUpButton(frame: .zero, pullsDown: false)
    private var month = Calendar.current.dateComponents([.year, .month], from: Date())
    private var people: [(id: String, name: String)] = []

    struct Row {
        var team: String
        var persona: String
        var nome: String
        var day: String
        var entrata: String
        var uscita: String
        var minutes: Int?
        var note: String
        var collab: Bool      // collaboratore esterno: solo registro accessi, niente ore
    }
    private var rows: [Row] = []
    private var core: AppCore { return AppCore.shared }

    override init() {
        super.init()
        build()
        NotificationCenter.default.addObserver(self, selector: #selector(dataChanged), name: .presenzeChanged, object: nil)
    }

    private func build() {
        let W: CGFloat = 820, H: CGFloat = 560
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable],
                         backing: .buffered, defer: false)
        w.title = "Resoconto presenze"
        w.minSize = NSSize(width: 640, height: 360)
        w.delegate = self
        w.center()
        w.setFrameAutosaveName("HyperplusResoconto")
        window = w

        let c = PaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c

        let title = NSTextField(labelWithString: "Resoconto presenze")
        title.frame = NSRect(x: 20, y: H - 44, width: 300, height: 24)
        title.font = Style.font(17, medium: true)
        title.textColor = Style.ink
        title.autoresizingMask = [.minYMargin]
        c.addSubview(title)

        let prev = TextButton("‹", size: 20, frame: NSRect(x: 20, y: H - 78, width: 20, height: 24))
        prev.autoresizingMask = [.minYMargin]
        prev.onClick = { [weak self] in self?.step(-1) }
        c.addSubview(prev)

        monthLabel.frame = NSRect(x: 44, y: H - 76, width: 190, height: 20)
        monthLabel.font = Style.font(13, medium: true)
        monthLabel.textColor = Style.ink
        monthLabel.autoresizingMask = [.minYMargin]
        c.addSubview(monthLabel)

        let next = TextButton("›", size: 20, frame: NSRect(x: 240, y: H - 78, width: 20, height: 24))
        next.autoresizingMask = [.minYMargin]
        next.onClick = { [weak self] in self?.step(1) }
        c.addSubview(next)

        personPopup.frame = NSRect(x: 280, y: H - 80, width: 220, height: 26)
        personPopup.autoresizingMask = [.minYMargin]
        personPopup.target = self
        personPopup.action = #selector(personChanged)
        c.addSubview(personPopup)

        let export = TextButton("Esporta per Excel  ↓", size: 11.5, frame: NSRect(x: W - 180, y: H - 74, width: 160, height: 18))
        export.autoresizingMask = [.minXMargin, .minYMargin]
        export.onClick = { [weak self] in self?.exportCSV() }
        c.addSubview(export)

        let add = TextButton("+ Timbratura dimenticata", size: 11.5, frame: NSRect(x: W - 370, y: H - 74, width: 180, height: 18))
        add.autoresizingMask = [.minXMargin, .minYMargin]
        add.onClick = { [weak self] in self?.addForgotten() }
        c.addSubview(add)

        let scroll = NSScrollView(frame: NSRect(x: 20, y: 56, width: W - 40, height: H - 56 - 96))
        scroll.autoresizingMask = [.width, .height]
        scroll.hasVerticalScroller = true
        scroll.borderType = .noBorder
        scroll.drawsBackground = false

        table.backgroundColor = .clear
        table.rowHeight = 24
        table.gridStyleMask = []
        table.usesAlternatingRowBackgroundColors = false
        table.headerView = NSTableHeaderView()
        table.dataSource = self
        table.delegate = self
        let cols: [(String, String, CGFloat)] = [("team", "Società", 120), ("nome", "Persona", 140), ("day", "Giorno", 90),
                                                 ("in", "Entrata", 60), ("out", "Uscita", 60), ("h", "Ore", 70),
                                                 ("note", "Note", 220)]
        for (key, t, width) in cols {
            let col = NSTableColumn(identifier: NSUserInterfaceItemIdentifier(key))
            col.title = t
            col.width = width
            col.headerCell.attributedStringValue = Style.label(t, size: 11, color: Style.muted, spacing: 0.6)
            table.addTableColumn(col)
        }
        scroll.documentView = table
        c.addSubview(scroll)

        let line = RuleView(frame: NSRect(x: 0, y: 48, width: W, height: 1))
        line.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(line)

        totalLabel.frame = NSRect(x: 20, y: 16, width: W - 40, height: 20)
        totalLabel.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(totalLabel)
    }

    func show() {
        guard PresenzeAdmin.shared.isAdmin else { return }
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    @objc private func dataChanged() {
        guard window.isVisible else { return }
        if !PresenzeAdmin.shared.isAdmin { window.orderOut(nil); return }
        reload()
    }

    @objc private func personChanged() { reload(keepPeople: true) }

    private func step(_ n: Int) {
        var d = DateComponents(); d.month = n
        if let base = Calendar.current.date(from: month),
           let moved = Calendar.current.date(byAdding: d, to: base) {
            month = Calendar.current.dateComponents([.year, .month], from: moved)
        }
        reload()
    }

    private func monthPrefix() -> String {
        return String(format: "%04d-%02d", month.year ?? 2026, month.month ?? 1)
    }

    /// Righe del mese: una per persona e giorno. Ore = prima entrata → ultima uscita.
    static func rows(_ punches: [Punch], monthPrefix: String) -> [Row] {
        let inMonth = punches.filter { $0.giorno.hasPrefix(monthPrefix) }
        // nome e società più recenti di ogni persona (un Mac può essere stato rinominato)
        var latest: [String: Punch] = [:]
        for p in punches where (latest[p.persona]?.ts ?? "") < p.ts { latest[p.persona] = p }
        var groups: [String: [Punch]] = [:]
        for p in inMonth { groups[p.persona + "|" + p.giorno, default: []].append(p) }
        var out: [Row] = []
        for (_, list) in groups {
            let stamps = list.sorted { $0.ts < $1.ts }
            guard let first = stamps.first else { continue }
            let entrate = stamps.filter { $0.kind == "entrata" }
            let uscite = stamps.filter { $0.kind == "uscita" }
            let inP = entrate.first
            let outP = uscite.last
            let who = latest[first.persona] ?? first
            let collab = who.ruolo == "collaboratore"
            var mins: Int? = nil
            if !collab, let a = inP, let b = outP, b.ts > a.ts,
               let x = DateText.isoStamp.date(from: a.ts), let y = DateText.isoStamp.date(from: b.ts) {
                mins = Int(y.timeIntervalSince(x) / 60)
            }
            var notes: [String] = []
            if !collab && inP == nil { notes.append("manca entrata") }
            if !collab && outP == nil { notes.append("manca uscita") }
            for p in stamps {
                if let m = p.manuale {
                    notes.append(p.kind + " " + m)
                    continue
                }
                if collab { continue }
                guard let arr = p.arrivo, let t = DateText.isoStamp.date(from: p.ts),
                      let a = DateText.isoStamp.date(from: arr) else { continue }
                let delta = Int(a.timeIntervalSince(t) / 60)   // arrivo − ora dichiarata
                if delta < -2 {
                    notes.append(p.kind + ": orologio del Mac avanti di \(-delta) min")
                } else if delta > 15 {
                    notes.append(p.kind + ": ricevuta " + ResocontoWindowController.when(arr))
                }
            }
            out.append(Row(team: collab ? "Collaboratore esterno" : AppCore.teamTitle(who.team),
                           persona: first.persona, nome: who.nome, day: first.giorno,
                           entrata: inP.map { DateText.hhmm($0.ts) } ?? "",
                           uscita: outP.map { DateText.hhmm($0.ts) } ?? "",
                           minutes: mins, note: notes.joined(separator: "; "), collab: collab))
        }
        return out.sorted {
            if $0.collab != $1.collab { return !$0.collab }   // collaboratori in fondo
            if $0.team != $1.team { return $0.team < $1.team }
            if $0.nome != $1.nome { return $0.nome.localizedCaseInsensitiveCompare($1.nome) == .orderedAscending }
            return $0.day < $1.day
        }
    }

    static func when(_ ts: String) -> String {
        guard let d = DateText.isoStamp.date(from: ts) else { return ts }
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "d/M 'alle' HH:mm"
        return f.string(from: d)
    }

    private func reload(keepPeople: Bool = false) {
        if let d = Calendar.current.date(from: month) {
            monthLabel.stringValue = PresenzeWindowController.monthFmt.string(from: d).capitalized
        }
        let all = ResocontoWindowController.rows(PresenzeAdmin.shared.all, monthPrefix: monthPrefix())
        if !keepPeople {
            let selected = personPopup.indexOfSelectedItem > 0 ? people[personPopup.indexOfSelectedItem - 1].id : nil
            var seen = Set<String>()
            people = []
            for r in all where !seen.contains(r.persona) {
                seen.insert(r.persona)
                people.append((r.persona, r.nome))
            }
            people.sort { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
            personPopup.removeAllItems()
            personPopup.addItem(withTitle: "Tutte le persone")
            for p in people { personPopup.addItem(withTitle: p.name) }
            if let s = selected, let i = people.firstIndex(where: { $0.id == s }) { personPopup.selectItem(at: i + 1) }
        }
        let i = personPopup.indexOfSelectedItem
        rows = i > 0 && i - 1 < people.count ? all.filter { $0.persona == people[i - 1].id } : all
        let total = rows.compactMap { $0.minutes }.reduce(0, +)
        let n = Set(rows.filter { !$0.collab }.map { $0.persona }).count
        let nc = Set(rows.filter { $0.collab }.map { $0.persona }).count
        var t = "Totale dipendenti: " + ResocontoWindowController.hm(total) + "  ·  \(n) " + (n == 1 ? "persona" : "persone")
        if nc > 0 { t += "  ·  \(nc) " + (nc == 1 ? "collaboratore" : "collaboratori") + " (solo accessi)" }
        totalLabel.attributedStringValue = Style.label(rows.isEmpty ? "Nessun accesso in questo mese" : t,
                                                       size: 12, color: Style.ink, spacing: 0.2, medium: true)
        table.reloadData()
    }

    static func hm(_ minutes: Int) -> String {
        if minutes <= 0 { return "—" }
        return "\(minutes / 60)h \(String(format: "%02d", minutes % 60))m"
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let r = rows[row]
        let id = tableColumn?.identifier.rawValue ?? ""
        let text: String
        switch id {
        case "team": text = r.team
        case "nome": text = r.nome
        case "day":
            text = DateText.isoStamp.date(from: r.day + "T00:00:00")
                .map { PresenzeWindowController.dayFmt.string(from: $0).capitalized } ?? r.day
        case "in": text = r.entrata.isEmpty ? "—" : r.entrata
        case "out": text = r.uscita.isEmpty ? "—" : r.uscita
        case "h": text = r.collab ? "" : ResocontoWindowController.hm(r.minutes ?? 0)
        default: text = r.note
        }
        let cell = NSTextField(labelWithString: text)
        cell.lineBreakMode = .byTruncatingTail
        cell.toolTip = id == "note" && !r.note.isEmpty ? r.note : nil
        cell.font = id == "h" ? Style.font(12, medium: true) : Style.font(12)
        let missing = !r.collab && ((id == "in" && r.entrata.isEmpty) || (id == "out" && r.uscita.isEmpty) || (id == "note" && !r.note.isEmpty))
        cell.textColor = missing ? Style.accent : Style.ink
        return cell
    }

    /// Aggiunge una timbratura dimenticata: persona, entrata/uscita, giorno e ora.
    private func addForgotten() {
        let list = core.resocontoPeople()
        guard !list.isEmpty else { return }
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 300, height: 100))
        let who = NSPopUpButton(frame: NSRect(x: 0, y: 72, width: 300, height: 26), pullsDown: false)
        for p in list { who.addItem(withTitle: p.name) }
        let i = personPopup.indexOfSelectedItem
        if i > 0, i - 1 < people.count, let j = list.firstIndex(where: { $0.id == people[i - 1].id }) { who.selectItem(at: j) }
        v.addSubview(who)
        let kind = NSSegmentedControl(labels: ["Entrata", "Uscita"], trackingMode: .selectOne, target: nil, action: nil)
        kind.frame = NSRect(x: 0, y: 38, width: 200, height: 26)
        kind.selectedSegment = 1
        v.addSubview(kind)
        let when = NSDatePicker(frame: NSRect(x: 0, y: 2, width: 220, height: 26))
        when.datePickerStyle = .textFieldAndStepper
        when.datePickerElements = [.yearMonthDay, .hourMinute]
        when.locale = Locale(identifier: "it_IT")
        when.maxDate = Date()
        // proposta: ieri alle 18:00
        var comps = Calendar.current.dateComponents([.year, .month, .day], from: Date().addingTimeInterval(-86400))
        comps.hour = 18; comps.minute = 0
        when.dateValue = Calendar.current.date(from: comps) ?? Date()
        v.addSubview(when)

        let a = NSAlert()
        a.messageText = "Timbratura dimenticata"
        a.informativeText = "Viene aggiunta al resoconto marcata come inserita a mano da te. Le timbrature originali non cambiano."
        a.addButton(withTitle: "Aggiungi")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let p = list[max(0, who.indexOfSelectedItem)]
        let k: AppCore.Timbro = kind.selectedSegment == 0 ? .entrata : .uscita
        let date = min(when.dateValue, Date())
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE d MMMM 'alle' HH:mm"
        let c = NSAlert()
        c.messageText = "Aggiungere " + (k == .entrata ? "l'entrata" : "l'uscita") + " di " + p.name + "?"
        c.informativeText = f.string(from: date).capitalized + ". Non si potrà modificare."
        c.addButton(withTitle: "Aggiungi")
        c.addButton(withTitle: "Annulla")
        guard c.runModal() == .alertFirstButtonReturn else { return }
        core.addForgottenPunch(persona: p.id, nome: p.name, team: p.team, kind: k, at: date)
    }

    /// CSV per Excel: tutte le righe del mese (o della persona scelta), con il totale di ogni persona.
    private func exportCSV() {
        let p = NSSavePanel()
        p.allowedFileTypes = ["csv"]
        let who = personPopup.indexOfSelectedItem > 0 ? " " + (personPopup.titleOfSelectedItem ?? "") : ""
        p.nameFieldStringValue = "Presenze " + monthPrefix() + who + ".csv"
        p.beginSheetModal(for: window) { [weak self] resp in
            guard let self = self, resp == .OK, let u = p.url else { return }
            func esc(_ s: String) -> String {
                return s.contains(";") || s.contains("\"") ? "\"" + s.replacingOccurrences(of: "\"", with: "\"\"") + "\"" : s
            }
            var out = ["Società;Persona;Giorno;Entrata;Uscita;Ore;Minuti;Note"]
            var currentId = ""
            var currentName = ""
            var sum = 0
            func closePerson() {
                guard !currentId.isEmpty else { return }
                out.append(";" + esc("Totale " + currentName) + ";;;;" + ResocontoWindowController.hm(sum) + ";\(sum);")
                out.append("")
            }
            for r in self.rows where !r.collab {
                if r.persona != currentId {
                    closePerson()
                    currentId = r.persona
                    currentName = r.nome
                    sum = 0
                }
                sum += r.minutes ?? 0
                out.append([esc(r.team), esc(r.nome), DateText.display(r.day), r.entrata, r.uscita,
                            ResocontoWindowController.hm(r.minutes ?? 0), r.minutes.map { String($0) } ?? "",
                            esc(r.note)].joined(separator: ";"))
            }
            closePerson()
            let ext = self.rows.filter { $0.collab }
            if !ext.isEmpty {
                out.append("")
                out.append("Accessi collaboratori esterni (solo registro ingressi; nessun conteggio ore)")
                out.append("Persona;Giorno;Entrata;Uscita;Note")
                for r in ext {
                    out.append([esc(r.nome), DateText.display(r.day), r.entrata, r.uscita, esc(r.note)].joined(separator: ";"))
                }
            }
            let text = "\u{FEFF}" + out.joined(separator: "\r\n") + "\r\n"
            do { try text.data(using: .utf8)?.write(to: u, options: .atomic) }
            catch { self.core.alert("Non riesco a salvare il file.") }
        }
    }
}
