import Cocoa

/// Gli accessi di CHI USA QUESTO MAC, solo del mese corrente: per oggi gli orari, per gli altri giorni solo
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
        w.isReleasedWhenClosed = false   // la finestra resta viva dopo la chiusura: chi la tiene non punta a memoria liberata
        w.title = "I miei accessi"
        w.minSize = NSSize(width: 380, height: 340)
        w.delegate = self
        w.center()
        window = w

        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c

        let who = NSTextField(labelWithString: core.myName)
        who.frame = NSRect(x: 20, y: H - 44, width: W - 40, height: 24)
        who.font = Style.font(17, medium: true)
        who.textColor = Style.ink
        who.autoresizingMask = [.width, .minYMargin]
        c.addSubview(who)

        // solo il mese corrente: niente frecce per i mesi passati
        monthLabel.frame = NSRect(x: 20, y: H - 76, width: 240, height: 20)
        monthLabel.font = Style.font(13, medium: true)
        monthLabel.textColor = Style.ink
        monthLabel.autoresizingMask = [.minYMargin]
        c.addSubview(monthLabel)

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
        w.restoreFrame("HyperplusPresenze")   // dopo i contenuti: così si ridimensionano con la finestra
    }

    func show() {
        month = Calendar.current.dateComponents([.year, .month], from: Date())
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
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
        let text = rows.isEmpty ? "Nessun accesso in questo mese"
            : "\(rows.count) " + (rows.count == 1 ? "giorno" : "giorni") + " con accessi"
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

/// Orario di riferimento per ritardi e uscite anticipate (solo dipendenti). Impostato sul Mac abilitato.
enum Orario {
    private static let d = UserDefaults.standard
    static var inizio: Int { get { return d.object(forKey: "hp.orario.inizio") as? Int ?? 9 * 60 } set { d.set(newValue, forKey: "hp.orario.inizio") } }
    static var fine: Int { get { return d.object(forKey: "hp.orario.fine") as? Int ?? 18 * 60 } set { d.set(newValue, forKey: "hp.orario.fine") } }
    static var pausa: Int { get { return d.object(forKey: "hp.orario.pausa") as? Int ?? 60 } set { d.set(newValue, forKey: "hp.orario.pausa") } }
    static var tolleranza: Int { get { return d.object(forKey: "hp.orario.tolleranza") as? Int ?? 0 } set { d.set(newValue, forKey: "hp.orario.tolleranza") } }
    /// 1 = minuti effettivi; 15 / 30 = arrotondamento per eccesso (solo se lo prevede il CCNL)
    static var passo: Int { get { return d.object(forKey: "hp.orario.passo") as? Int ?? 1 } set { d.set(newValue, forKey: "hp.orario.passo") } }

    static func hhmm(_ m: Int) -> String { return String(format: "%02d:%02d", m / 60, m % 60) }
    static func parse(_ s: String) -> Int? {
        let p = s.trimmingCharacters(in: .whitespaces).components(separatedBy: CharacterSet(charactersIn: ":.,"))
        guard let h = Int(p[0]), (0...23).contains(h) else { return nil }
        let m = p.count > 1 ? Int(p[1]) ?? -1 : 0
        guard (0...59).contains(m) else { return nil }
        return h * 60 + m
    }
    static func minuteOfDay(_ ts: String) -> Int? {
        guard let d = DateText.isoStamp.date(from: ts) else { return nil }
        let c = Calendar.current.dateComponents([.hour, .minute], from: d)
        return (c.hour ?? 0) * 60 + (c.minute ?? 0)
    }
    /// Minuti oltre la tolleranza; superata la tolleranza contano tutti, arrotondati per eccesso al passo.
    static func count(_ raw: Int) -> Int {
        guard raw > tolleranza, raw > 0 else { return 0 }
        let p = max(1, passo)
        return (raw + p - 1) / p * p
    }
    /// Ore lavorate: da prima entrata a ultima uscita, meno la pausa se si superano le 6 ore.
    static func worked(_ span: Int) -> Int {
        return span > 360 ? max(0, span - pausa) : span
    }
}

/// Resoconto accessi di tutti: solo sui Mac abilitati con la password.
final class ResocontoWindowController: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate, NSMenuDelegate {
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
        var ritardo: Int?        // solo dipendenti
        var anticipata: Int?     // solo dipendenti
        var note: String
        var collab: Bool
        var ids: [String]
        var assenza: String = ""     // ferie, permesso, malattia, chiusura collettiva
        var permesso: Int? = nil     // minuti di permesso approvato nel giorno
        var giorniTipi: [String] = [] // causali di assenza dell'intera giornata (Ferie, Malattia, Chiusura, Assenza), punto 45
    }
    private var rows: [Row] = []
    private var core: AppCore { return AppCore.shared }

    override init() {
        super.init()
        build()
        NotificationCenter.default.addObserver(self, selector: #selector(dataChanged), name: .presenzeChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(dataChanged), name: .assenzeChanged, object: nil)
    }

    private func build() {
        let W: CGFloat = 1100, H: CGFloat = 580
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable],
                         backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false   // la finestra resta viva dopo la chiusura: chi la tiene non punta a memoria liberata
        w.title = "Resoconto accessi"
        w.minSize = NSSize(width: 1060, height: 360)
        w.delegate = self
        w.center()
        window = w

        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c

        let title = NSTextField(labelWithString: "Resoconto accessi")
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

        let buttons: [(String, CGFloat, () -> Void)] = [
            ("Esporta per Excel  ↓", 160, { [weak self] in self?.exportCSV() }),
            ("+ Timbratura dimenticata", 180, { [weak self] in self?.addForgotten() }),
            ("Orario e ritardi…", 130, { [weak self] in self?.editOrario() })
        ]
        var x = W - 20
        for (t, width, action) in buttons {
            x -= width
            let b = TextButton(t, size: 11.5, frame: NSRect(x: x, y: H - 74, width: width, height: 18))
            b.autoresizingMask = [.minXMargin, .minYMargin]
            b.onClick = action
            c.addSubview(b)
            x -= 16
        }

        let scroll = NSScrollView(frame: NSRect(x: 20, y: 56, width: W - 40, height: H - 56 - 96))
        scroll.autoresizingMask = [.width, .height]
        scroll.hasVerticalScroller = true
        scroll.borderType = .noBorder
        scroll.drawsBackground = false

        table.backgroundColor = .clear
        table.rowHeight = 24
        table.gridStyleMask = []
        table.usesAlternatingRowBackgroundColors = false
        table.allowsMultipleSelection = true
        table.headerView = NSTableHeaderView()
        table.dataSource = self
        table.delegate = self
        let cols: [(String, String, CGFloat)] = [("team", "Società", 120), ("nome", "Persona", 130), ("day", "Giorno", 80),
                                                 ("in", "Entrata", 58), ("out", "Uscita", 58), ("h", "Ore", 68),
                                                 ("rit", "Ritardo", 62), ("ant", "Usc. ant.", 62), ("ass", "Assenza", 140),
                                                 ("note", "Note", 220)]
        for (key, t, width) in cols {
            let col = NSTableColumn(identifier: NSUserInterfaceItemIdentifier(key))
            col.title = t
            col.width = width
            col.headerCell.attributedStringValue = Style.label(t, size: 11, color: Style.muted, spacing: 0.6)
            table.addTableColumn(col)
        }
        let menu = NSMenu()
        menu.delegate = self
        table.menu = menu
        scroll.documentView = table
        c.addSubview(scroll)

        let line = RuleView(frame: NSRect(x: 0, y: 48, width: W, height: 1))
        line.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(line)

        totalLabel.frame = NSRect(x: 20, y: 16, width: W - 400, height: 20)
        totalLabel.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(totalLabel)

        let req = TextButton("Ferie, permessi e malattie…", size: 11.5, frame: NSRect(x: W - 380, y: 17, width: 200, height: 18))
        req.autoresizingMask = [.minXMargin, .maxYMargin]
        req.onClick = { RichiesteWindowController.shared.show() }
        c.addSubview(req)
        let clo = TextButton("Chiusure collettive…", size: 11.5, frame: NSRect(x: W - 170, y: 17, width: 150, height: 18))
        clo.autoresizingMask = [.minXMargin, .maxYMargin]
        clo.onClick = { ChiusureWindowController.shared.show() }
        c.addSubview(clo)
        w.restoreFrame("HyperplusResoconto")   // dopo i contenuti: così si ridimensionano con la finestra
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

    /// Righe del mese: una per persona e giorno (accessi, assenze approvate, malattie, chiusure collettive).
    /// Ore = prima entrata → ultima uscita (meno la pausa oltre le 6 ore). Un permesso approvato copre
    /// il ritardo o l'uscita anticipata nelle stesse ore.
    static func rows(_ all: [Punch], monthPrefix: String, absences: [Absence] = [], closures: [Closure] = []) -> [Row] {
        let punches = all.filter { $0.deleted != true }
        let inMonth = punches.filter { $0.giorno.hasPrefix(monthPrefix) }
        // nome, società e ruolo più recenti di ogni persona
        // profilo di riferimento: il più recente entro la fine del mese del rapporto, non uno successivo (punto 43)
        var info: [String: (nome: String, team: String, collab: Bool)] = [:]
        var latestTs: [String: String] = [:]
        let upTo = punches.filter { String($0.giorno.prefix(7)) <= monthPrefix }
        for p in (upTo.isEmpty ? punches : upTo) where (latestTs[p.persona] ?? "") < p.ts {
            latestTs[p.persona] = p.ts
            info[p.persona] = (p.nome, p.team, p.ruolo == "collaboratore")
        }
        for a in absences where info[a.persona] == nil {
            info[a.persona] = (a.nome, a.team, a.ruolo == "collaboratore")
        }
        let abs = absences.filter { $0.valid }
        func absenceLabels(_ persona: String, _ day: String) -> [String] {
            var out = abs.filter { $0.persona == persona && $0.covers(day) }.map { $0.label }
            if let c = closures.first(where: { $0.deleted != true && day >= $0.dal && day <= $0.al }),
               info[persona]?.collab != true {
                out.append("Chiusura: " + c.nome)
            }
            return out
        }
        func permessi(_ persona: String, _ day: String) -> [(Int, Int)] {
            let raw = abs.filter { $0.persona == persona && $0.tipo == "permesso" && $0.dal == day }.compactMap { a -> (Int, Int)? in
                guard let f = a.oraDa.flatMap({ Orario.parse($0) }), let t = a.oraA.flatMap({ Orario.parse($0) }), t > f else { return nil }
                return (f, t)
            }.sorted { $0.0 < $1.0 }
            // permessi sovrapposti contano una volta sola: unione degli intervalli (punto 41)
            var merged: [(Int, Int)] = []
            for iv in raw {
                if let last = merged.last, iv.0 <= last.1 { merged[merged.count - 1].1 = max(last.1, iv.1) } else { merged.append(iv) }
            }
            return merged
        }
        func overlap(_ a: (Int, Int), _ b: (Int, Int)) -> Int { return max(0, min(a.1, b.1) - max(a.0, b.0)) }
        /// Causali strutturate della giornata, non ricavate dal testo mostrato (punto 45).
        func dayCategories(_ persona: String, _ day: String) -> [String] {
            var out: [String] = []
            for a in abs where a.persona == persona && a.covers(day) && a.tipo != "permesso" {
                let k = a.tipo == "ferie" ? "Ferie" : (a.tipo == "malattia" ? "Malattia" : "Assenza")
                if !out.contains(k) { out.append(k) }
            }
            if info[persona]?.collab != true, closures.contains(where: { $0.deleted != true && day >= $0.dal && day <= $0.al }) {
                out.append("Chiusura")
            }
            return out
        }
        /// Giorni di un periodo che cadono nel mese del rapporto (niente tetto fisso: punto 45).
        func monthDays(_ from: String, _ to: String) -> [String] {
            let start = max(from, monthPrefix + "-01")
            guard var d = DateText.iso.date(from: start) else { return [] }
            var out: [String] = []
            while out.count < 3700 {
                let s = DateText.iso.string(from: d)
                guard s.hasPrefix(monthPrefix), s <= to else { break }
                out.append(s)
                guard let n = Calendar.current.date(byAdding: .day, value: 1, to: d) else { break }
                d = n
            }
            return out
        }

        var groups: [String: [Punch]] = [:]
        for p in inMonth { groups[p.persona + "|" + p.giorno, default: []].append(p) }
        var out: [Row] = []
        for (_, list) in groups {
            let stamps = list.sorted { $0.ts < $1.ts }
            guard let first = stamps.first else { continue }
            // reparto e ruolo registrati quel giorno (ultima timbratura del giorno), non quelli attuali
            let base = info[first.persona] ?? (first.nome, first.team, first.ruolo == "collaboratore")
            let dayCtx = stamps.last ?? first
            let who = (nome: base.nome, team: dayCtx.team, collab: dayCtx.ruolo == "collaboratore")
            let collab = who.collab
            let inP = stamps.first { $0.kind == "entrata" }
            let outP = stamps.last { $0.kind == "uscita" }
            var mins: Int? = nil
            if let a = inP, let b = outP, b.ts > a.ts,
               let x = DateText.isoStamp.date(from: a.ts), let y = DateText.isoStamp.date(from: b.ts) {
                mins = Orario.worked(Int(y.timeIntervalSince(x) / 60))
            }
            let perm = permessi(first.persona, first.giorno)
            let permMin = perm.reduce(0) { $0 + ($1.1 - $1.0) }
            var rit: Int? = nil, ant: Int? = nil
            if !collab {
                if let a = inP, let m = Orario.minuteOfDay(a.ts) {
                    let covered = perm.reduce(0) { $0 + overlap($1, (Orario.inizio, m)) }
                    rit = Orario.count(max(0, (m - Orario.inizio) - covered))   // tolleranza e arrotondamento sul residuo (punto 41)
                }
                if let b = outP, let m = Orario.minuteOfDay(b.ts) {
                    let covered = perm.reduce(0) { $0 + overlap($1, (m, Orario.fine)) }
                    ant = Orario.count(max(0, (Orario.fine - m) - covered))
                }
            }
            var notes: [String] = []
            if inP == nil { notes.append("manca entrata") }
            if outP == nil { notes.append("manca uscita") }
            for p in stamps {
                if let m = p.manuale, p.officeVerified {
                    notes.append(p.kind + " " + m)    // aggiunta da un Mac abilitato (firma valida)
                    continue
                }
                if p.manuale != nil {
                    notes.append(p.kind + " dichiarata dal dipendente" + (p.arrivo.map { ", ricevuta " + ResocontoWindowController.when($0) } ?? ""))
                    continue
                }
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
                           minutes: mins, ritardo: rit, anticipata: ant,
                           note: notes.joined(separator: "; "), collab: collab, ids: stamps.map { $0.id },
                           assenza: absenceLabels(first.persona, first.giorno).joined(separator: ", "),
                           permesso: permMin > 0 ? permMin : nil))
        }

        // giorni senza accessi ma con assenza approvata, malattia o chiusura collettiva (weekend esclusi)
        var have = Set(out.map { $0.persona + "|" + $0.day })
        func addEmpty(_ persona: String, _ day: String) {
            guard day.hasPrefix(monthPrefix), !Assenze.isWeekend(day), !have.contains(persona + "|" + day),
                  let who = info[persona] else { return }
            let labels = absenceLabels(persona, day)
            guard !labels.isEmpty else { return }
            let perm = permessi(persona, day).reduce(0) { $0 + ($1.1 - $1.0) }
            have.insert(persona + "|" + day)
            let cats = dayCategories(persona, day)
            out.append(Row(team: who.collab ? "Collaboratore esterno" : AppCore.teamTitle(who.team), persona: persona,
                           nome: who.nome, day: day, entrata: "", uscita: "", minutes: nil, ritardo: nil, anticipata: nil,
                           note: cats.count > 1 ? "più causali nello stesso giorno (" + cats.joined(separator: " + ") + "): da verificare" : "",
                           collab: who.collab, ids: [], assenza: labels.joined(separator: ", "),
                           permesso: perm > 0 ? perm : nil, giorniTipi: cats))
        }
        for a in abs { for d in monthDays(a.dal, a.al) { addEmpty(a.persona, d) } }
        for c in closures where c.deleted != true {
            for d in monthDays(c.dal, c.al) {
                for (persona, who) in info where !who.collab { addEmpty(persona, d) }
            }
        }

        return out.sorted {
            if $0.collab != $1.collab { return !$0.collab }   // esterni in fondo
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
        let all = ResocontoWindowController.rows(PresenzeAdmin.shared.all, monthPrefix: monthPrefix(),
                                                 absences: Array(Assenze.shared.all.values),
                                                 closures: Assenze.shared.activeClosures)
        if !keepPeople {
            let i0 = personPopup.indexOfSelectedItem
            let selected = i0 > 0 && i0 - 1 < people.count ? people[i0 - 1].id : nil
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
        let dip = rows.filter { !$0.collab }
        let total = dip.compactMap { $0.minutes }.reduce(0, +)
        let rit = dip.compactMap { $0.ritardo }.reduce(0, +) + dip.compactMap { $0.anticipata }.reduce(0, +)
        let n = Set(dip.map { $0.persona }).count
        let nc = Set(rows.filter { $0.collab }.map { $0.persona }).count
        var t = "Dipendenti: " + ResocontoWindowController.hm(total) + " · \(n) " + (n == 1 ? "persona" : "persone")
        if rit > 0 { t += " · da giustificare \(rit) min" }
        if nc > 0 { t += "   ·   esterni: \(nc)" }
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
        case "h": text = ResocontoWindowController.hm(r.minutes ?? 0)
        case "rit": text = (r.ritardo ?? 0) > 0 ? "\(r.ritardo!) min" : ""
        case "ant": text = (r.anticipata ?? 0) > 0 ? "\(r.anticipata!) min" : ""
        case "ass": text = r.assenza
        default: text = r.note
        }
        let cell = NSTextField(labelWithString: text)
        cell.lineBreakMode = .byTruncatingTail
        cell.toolTip = (id == "note" && !r.note.isEmpty) ? r.note : (id == "ass" && !r.assenza.isEmpty ? r.assenza : nil)
        cell.font = id == "h" ? Style.font(12, medium: true) : Style.font(12)
        let absent = !r.assenza.isEmpty && r.ids.isEmpty
        let warn = (!absent && id == "in" && r.entrata.isEmpty) || (!absent && id == "out" && r.uscita.isEmpty)
            || (id == "note" && !r.note.isEmpty) || id == "rit" || id == "ant"
        cell.textColor = warn ? Style.accent : Style.ink
        return cell
    }

    // MARK: - Eliminazione (solo da qui, cioè da un Mac abilitato)

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        let clicked = table.clickedRow
        if clicked >= 0 && !table.selectedRowIndexes.contains(clicked) {
            table.selectRowIndexes(IndexSet(integer: clicked), byExtendingSelection: false)
        }
        let n = table.selectedRowIndexes.count
        if n > 0 {
            let i = NSMenuItem(title: n == 1 ? "Elimina questa riga…" : "Elimina \(n) righe…", action: #selector(deleteSelected), keyEquivalent: "")
            i.target = self
            menu.addItem(i)
        }
        let m = NSMenuItem(title: "Elimina tutto il mese mostrato…", action: #selector(deleteShown), keyEquivalent: "")
        m.target = self
        m.isEnabled = !rows.isEmpty
        menu.addItem(m)
    }

    @objc private func deleteSelected() {
        let sel = table.selectedRowIndexes.filter { $0 < rows.count }.map { rows[$0] }
        confirmDelete(sel, what: sel.count == 1 ? "gli accessi di " + sel[0].nome + " del " + DateText.display(sel[0].day)
                                                : "\(sel.count) righe")
    }

    @objc private func deleteShown() {
        let who = personPopup.indexOfSelectedItem > 0 ? " di " + (personPopup.titleOfSelectedItem ?? "") : ""
        confirmDelete(rows, what: "tutti gli accessi" + who + " di " + monthLabel.stringValue)
    }

    private func confirmDelete(_ list: [Row], what: String) {
        guard !list.isEmpty else { return }
        let a = NSAlert()
        a.messageText = "Eliminare " + what + "?"
        a.informativeText = "Spariscono dal resoconto su tutti i Mac abilitati e non tornano anche se il Mac della persona li reinvia. Non si può annullare."
        a.addButton(withTitle: "Elimina")
        a.addButton(withTitle: "Annulla")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        core.deletePunches(list.flatMap { $0.ids })
    }

    // MARK: - Orario e ritardi

    private func editOrario() {
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 300, height: 156))
        func field(_ label: String, _ value: String, _ y: CGFloat) -> NSTextField {
            let l = NSTextField(labelWithString: label)
            l.frame = NSRect(x: 0, y: y + 3, width: 170, height: 18)
            v.addSubview(l)
            let f = NSTextField(frame: NSRect(x: 176, y: y, width: 70, height: 24))
            f.stringValue = value
            v.addSubview(f)
            return f
        }
        let fi = field("Inizio (hh:mm)", Orario.hhmm(Orario.inizio), 128)
        let ff = field("Fine (hh:mm)", Orario.hhmm(Orario.fine), 98)
        let fp = field("Pausa oltre 6 ore (min)", String(Orario.pausa), 68)
        let ft = field("Tolleranza (min)", String(Orario.tolleranza), 38)
        let step = NSPopUpButton(frame: NSRect(x: 0, y: 2, width: 300, height: 26), pullsDown: false)
        step.addItems(withTitles: ["Minuti effettivi", "Per quarti d'ora (solo se lo prevede il CCNL)",
                                   "Per mezz'ore (solo se lo prevede il CCNL)"])
        step.selectItem(at: Orario.passo == 15 ? 1 : Orario.passo == 30 ? 2 : 0)
        v.addSubview(step)
        let a = NSAlert()
        a.messageText = "Orario e ritardi (solo dipendenti)"
        a.informativeText = "Ritardo = entrata dopo l'inizio oltre la tolleranza (superata la tolleranza contano tutti i minuti). Uscita anticipata = uscita prima della fine. Vale per il calcolo su questo Mac."
        a.addButton(withTitle: "Salva")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        guard a.runModal() == .alertFirstButtonReturn else { return }
        guard let i = Orario.parse(fi.stringValue), let f = Orario.parse(ff.stringValue), f > i,
              let p = Int(fp.stringValue.trimmingCharacters(in: .whitespaces)), p >= 0,
              let t = Int(ft.stringValue.trimmingCharacters(in: .whitespaces)), t >= 0 else {
            core.alert("Valori non validi: orari come 09:00 e 18:00 (fine dopo l'inizio), minuti come numeri interi.")
            return
        }
        Orario.inizio = i
        Orario.fine = f
        Orario.pausa = p
        Orario.tolleranza = t
        Orario.passo = [1, 15, 30][max(0, step.indexOfSelectedItem)]
        reload(keepPeople: true)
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

    /// CSV per Excel: dipendenti (con ore, ritardi, uscite anticipate e totali) e, a parte, gli esterni.
    private func exportCSV() {
        let p = NSSavePanel()
        p.allowedFileTypes = ["csv"]
        let who = personPopup.indexOfSelectedItem > 0 ? " " + (personPopup.titleOfSelectedItem ?? "") : ""
        p.nameFieldStringValue = "Accessi " + monthPrefix() + who + ".csv"
        p.beginSheetModal(for: window) { [weak self] resp in
            guard let self = self, resp == .OK, let u = p.url else { return }
            func esc(_ s0: String) -> String {
                // testo che inizia con = + - @ non diventa una formula in Excel
                let s = s0.first.map { "=+-@".contains($0) } == true ? "'" + s0 : s0
                return s.contains(";") || s.contains("\"") || s.contains("\n") || s.contains("\r")
                    ? "\"" + s.replacingOccurrences(of: "\"", with: "\"\"") + "\"" : s
            }
            func n(_ v: Int?) -> String { return (v ?? 0) > 0 ? String(v!) : "" }
            var out = [esc("Orario di riferimento " + Orario.hhmm(Orario.inizio) + "-" + Orario.hhmm(Orario.fine)
                       + ", tolleranza \(Orario.tolleranza) min, pausa \(Orario.pausa) min oltre 6 ore, "
                       + (Orario.passo > 1 ? "arrotondamento \(Orario.passo) min" : "minuti effettivi")), ""]

            func section(_ list0: [Row], ritardi: Bool) {
                // righe raggruppate per persona (id), nell'ordine in cui compaiono: omonimi o righe non contigue
                // non spezzano né mescolano i totali (punto 42)
                var order: [String] = []
                var byId: [String: [Row]] = [:]
                for r in list0 { if byId[r.persona] == nil { order.append(r.persona) }; byId[r.persona, default: []].append(r) }
                let list = order.flatMap { byId[$0] ?? [] }
                out.append(ritardi ? "Società;Persona;Giorno;Entrata;Uscita;Ore;Minuti;Ritardo (min);Uscita anticipata (min);Da giustificare (min);Assenza;Permesso (min);Note"
                                   : "Persona;Giorno;Entrata;Uscita;Ore;Minuti;Assenza;Note")
                var currentId = "", currentName = ""
                var sum = 0, sumR = 0, sumA = 0, sumP = 0
                var gg: [String: Int] = [:]
                func close() {
                    guard !currentId.isEmpty else { return }
                    let tot = ResocontoWindowController.hm(sum)
                    let days = ["Ferie", "Malattia", "Chiusura", "Assenza"].compactMap { k in gg[k].map { k + " \($0) gg" } }
                        .joined(separator: ", ")
                    if ritardi {
                        out.append(";" + esc("Totale " + currentName) + ";;;;" + tot + ";\(sum);\(sumR);\(sumA);\(sumR + sumA);"
                                   + esc(days) + ";" + (sumP > 0 ? String(sumP) : "") + ";")
                    } else {
                        out.append(esc("Totale " + currentName) + ";;;;" + tot + ";\(sum);" + esc(days) + ";")
                    }
                    out.append("")
                }
                for r in list {
                    if r.persona != currentId {
                        close()
                        currentId = r.persona; currentName = r.nome
                        sum = 0; sumR = 0; sumA = 0; sumP = 0; gg = [:]
                    }
                    sum += r.minutes ?? 0
                    sumR += r.ritardo ?? 0
                    sumA += r.anticipata ?? 0
                    sumP += r.permesso ?? 0
                    if r.ids.isEmpty {   // giorno intero di assenza: ogni causale conta (le sovrapposizioni sono segnalate nelle note)
                        for k in r.giorniTipi { gg[k, default: 0] += 1 }
                    }
                    let h = ResocontoWindowController.hm(r.minutes ?? 0)
                    let m = r.minutes.map { String($0) } ?? ""
                    if ritardi {
                        let g = (r.ritardo ?? 0) + (r.anticipata ?? 0)
                        out.append([esc(r.team), esc(r.nome), DateText.display(r.day), r.entrata, r.uscita, h, m,
                                    n(r.ritardo), n(r.anticipata), g > 0 ? String(g) : "", esc(r.assenza), n(r.permesso),
                                    esc(r.note)].joined(separator: ";"))
                    } else {
                        out.append([esc(r.nome), DateText.display(r.day), r.entrata, r.uscita, h, m, esc(r.assenza),
                                    esc(r.note)].joined(separator: ";"))
                    }
                }
                close()
            }
            let dip = self.rows.filter { !$0.collab }
            let ext = self.rows.filter { $0.collab }
            if !dip.isEmpty {
                out.append("DIPENDENTI")
                section(dip, ritardi: true)
            }
            if !ext.isEmpty {
                out.append("COLLABORATORI ESTERNI")
                section(ext, ritardi: false)
            }
            let text = "\u{FEFF}" + out.joined(separator: "\r\n") + "\r\n"
            do { try text.data(using: .utf8)?.write(to: u, options: .atomic) }
            catch { self.core.alert("Non riesco a salvare il file.") }
        }
    }
}
