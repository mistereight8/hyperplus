import Cocoa

/// Le presenze di CHI USA QUESTO MAC: solo le proprie timbrature, mai quelle degli altri.
/// Le timbrature non sono modificabili e non vengono inviate in rete.
final class PresenzeWindowController: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate {
    static let shared = PresenzeWindowController()

    private var window: NSWindow!
    private let table = NSTableView()
    private let monthLabel = NSTextField(labelWithString: "")
    private let totalLabel = NSTextField(labelWithString: "")
    private var month = Calendar.current.dateComponents([.year, .month], from: Date())

    private struct Row { var day: String; var entrata: String; var uscita: String; var minutes: Int? }
    private var rows: [Row] = []
    private var core: AppCore { return AppCore.shared }

    private let dayFmt: DateFormatter = {
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEE d"; return f
    }()
    private let monthFmt: DateFormatter = {
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "LLLL yyyy"; return f
    }()

    override init() {
        super.init()
        build()
    }

    private func build() {
        let W: CGFloat = 560, H: CGFloat = 540
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable],
                         backing: .buffered, defer: false)
        w.title = "Le mie presenze"
        w.minSize = NSSize(width: 460, height: 360)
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

        monthLabel.frame = NSRect(x: 44, y: H - 76, width: 240, height: 20)
        monthLabel.font = Style.font(13, medium: true)
        monthLabel.textColor = Style.ink
        monthLabel.autoresizingMask = [.minYMargin]
        c.addSubview(monthLabel)

        let next = TextButton("›", size: 20, frame: NSRect(x: 240, y: H - 78, width: 20, height: 24))
        next.autoresizingMask = [.minYMargin]
        next.onClick = { [weak self] in self?.step(1) }
        c.addSubview(next)

        let export = TextButton("Esporta per Excel  ↓", size: 11.5, frame: NSRect(x: W - 180, y: H - 74, width: 160, height: 18))
        export.autoresizingMask = [.minXMargin, .minYMargin]
        export.onClick = { [weak self] in self?.exportCSV() }
        c.addSubview(export)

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
        for (key, title, width) in [("day", "Giorno", CGFloat(160)), ("in", "Entrata", 110), ("out", "Uscita", 110), ("h", "Ore", 100)] {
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

    // MARK: - Dati (solo le mie timbrature)

    private func monthPrefix() -> String {
        return String(format: "%04d-%02d", month.year ?? 2026, month.month ?? 1)
    }

    private func reload() {
        if let d = Calendar.current.date(from: month) { monthLabel.stringValue = monthFmt.string(from: d).capitalized }
        let prefix = monthPrefix()
        let mine = SharedDB.shared.records("timbrature", deleted: false)
            .filter { SharedDB.val($0, "persona") == core.myId && SharedDB.val($0, "giorno").hasPrefix(prefix) }

        var byDay: [String: [Rec]] = [:]
        for r in mine { byDay[SharedDB.val(r, "giorno"), default: []].append(r) }

        rows = byDay.keys.sorted().map { day in
            let stamps = byDay[day]!.sorted { SharedDB.val($0, "ts") < SharedDB.val($1, "ts") }
            let entrate = stamps.filter { SharedDB.val($0, "kind") == "entrata" }
            let uscite = stamps.filter { SharedDB.val($0, "kind") == "uscita" }
            let inTs = (entrate.first ?? stamps.first).map { SharedDB.val($0, "ts") } ?? ""
            let outTs = (uscite.last ?? (stamps.count > 1 ? stamps.last : nil)).map { SharedDB.val($0, "ts") } ?? ""
            var mins: Int? = nil
            if !inTs.isEmpty, !outTs.isEmpty, outTs > inTs,
               let a = DateText.isoStamp.date(from: inTs), let b = DateText.isoStamp.date(from: outTs) {
                mins = Int(b.timeIntervalSince(a) / 60)
            }
            return Row(day: day, entrata: SharedDB.hhmm(inTs), uscita: SharedDB.hhmm(outTs), minutes: mins)
        }
        let total = rows.compactMap { $0.minutes }.reduce(0, +)
        totalLabel.attributedStringValue = Style.label(rows.isEmpty ? "Nessuna timbratura in questo mese"
            : "Totale del mese: " + PresenzeWindowController.hm(total) + "  ·  \(rows.count) giorni", size: 12, color: Style.ink, spacing: 0.2, medium: true)
        table.reloadData()
    }

    static func hm(_ minutes: Int) -> String {
        if minutes <= 0 { return "—" }
        return "\(minutes / 60)h \(String(format: "%02d", minutes % 60))m"
    }

    // MARK: - Tabella

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let r = rows[row]
        let id = tableColumn?.identifier.rawValue ?? ""
        let text: String
        switch id {
        case "day":
            text = DateText.isoStamp.date(from: r.day + "T00:00:00").map { dayFmt.string(from: $0).capitalized } ?? r.day
        case "in": text = r.entrata
        case "out": text = r.uscita.isEmpty ? "—" : r.uscita
        default: text = PresenzeWindowController.hm(r.minutes ?? 0)
        }
        let cell = NSTextField(labelWithString: text)
        cell.font = id == "h" ? Style.font(12.5, medium: true) : Style.font(12.5)
        cell.textColor = (id == "out" && r.uscita.isEmpty) ? Style.accent : Style.ink
        return cell
    }

    // MARK: - Export

    private func exportCSV() {
        let p = NSSavePanel()
        p.allowedFileTypes = ["csv"]
        p.nameFieldStringValue = "Presenze " + core.myName + " " + monthPrefix() + ".csv"
        p.beginSheetModal(for: window) { [weak self] resp in
            guard let self = self, resp == .OK, let u = p.url else { return }
            func esc(_ s: String) -> String { return s.contains(";") ? "\"" + s + "\"" : s }
            var out = ["Nome;Giorno;Entrata;Uscita;Ore"]
            for r in self.rows {
                out.append([esc(self.core.myName), r.day, r.entrata, r.uscita, PresenzeWindowController.hm(r.minutes ?? 0)].joined(separator: ";"))
            }
            let total = self.rows.compactMap { $0.minutes }.reduce(0, +)
            out.append("")
            out.append("Totale;;;;" + PresenzeWindowController.hm(total))
            let text = "\u{FEFF}" + out.joined(separator: "\r\n") + "\r\n"
            do { try text.data(using: .utf8)?.write(to: u, options: .atomic) }
            catch { self.core.alert("Non riesco a salvare il file.") }
        }
    }
}
