import Cocoa

// Registro delle decisioni: un messaggio diventa una decisione legata a una "voce"
// (es. "Rivestimento facciata"). Una decisione nuova sulla stessa voce sostituisce quella in vigore;
// le precedenti restano nello storico. Le decisioni viaggiano a tutti i membri della conversazione.

struct Decision: Codable {
    var id: String
    var convKey: String
    var voce: String
    var testo: String
    var by: String
    var byName: String
    var date: Date
    var msgId: String? = nil
    var pratica: String? = nil
    var revoked: Bool? = nil
    var revokedBy: String? = nil
    var rev: Int = 1
    var revokedAt: Date? = nil    // quando è stata annullata (le revoche 1.0.87 non ce l'hanno: non si inventa, punto 59)
}

extension Notification.Name {
    static let decisioniChanged = Notification.Name("HyperplusDecisioniChanged")
}

final class Decisioni {
    static let shared = Decisioni()
    private var core: AppCore { return AppCore.shared }
    private let url = Store.shared.dir.appendingPathComponent("decisioni.json")
    private(set) var all: [String: Decision] = [:]

    private init() {
        if case .letto(let v) = Archivio.load(url, as: [String: Decision].self) { all = v }
    }

    private func save() {
        Archivio.write(all, to: url)
        NotificationCenter.default.post(name: .decisioniChanged, object: nil)
    }

    static func key(_ voce: String) -> String {
        return voce.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            .folding(options: [.diacriticInsensitive], locale: Locale(identifier: "it_IT"))
    }

    // MARK: Stato

    enum Stato { case inVigore, sostituita(Decision), annullata }

    /// Catena di una voce in una conversazione, dalla più vecchia alla più nuova (annullate escluse).
    func chain(_ convKey: String, _ voce: String) -> [Decision] {
        let k = Decisioni.key(voce)
        return all.values.filter { $0.convKey == convKey && Decisioni.key($0.voce) == k && $0.revoked != true }
            .sorted { $0.date != $1.date ? $0.date < $1.date : $0.id < $1.id }
    }

    func stato(_ d: Decision) -> Stato {
        if d.revoked == true { return .annullata }
        let c = chain(d.convKey, d.voce)
        if let i = c.firstIndex(where: { $0.id == d.id }), i + 1 < c.count { return .sostituita(c[i + 1]) }
        return .inVigore
    }

    func statoText(_ d: Decision) -> String {
        switch stato(d) {
        case .inVigore: return "in vigore"
        case .annullata: return "annullata"
        case .sostituita(let n): return "sostituita il " + Decisioni.day.string(from: n.date)
        }
    }

    func list(convKey: String?) -> [Decision] {
        return all.values.filter { convKey == nil || $0.convKey == convKey }
    }

    func forMessage(_ msgId: String) -> Decision? {
        return all.values.filter { $0.msgId == msgId }.sorted { $0.date > $1.date }.first
    }

    func voci(_ convKey: String) -> [String] {
        var seen = Set<String>(), out: [String] = []
        for d in all.values.filter({ $0.convKey == convKey }).sorted(by: { $0.date > $1.date }) where !seen.contains(Decisioni.key(d.voce)) {
            seen.insert(Decisioni.key(d.voce))
            out.append(d.voce)
        }
        return out
    }

    func current(_ convKey: String, _ voce: String) -> Decision? { return chain(convKey, voce).last }

    static let day: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "d/M/yyyy"
        return f
    }()

    static let dayTime: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "d/M/yyyy HH:mm"
        return f
    }()

    // MARK: Registrazione e rete

    @discardableResult
    func register(convKey: String, voce: String, testo: String, msgId: String?, pratica: String?) -> Decision {
        let d = Decision(id: UUID().uuidString, convKey: convKey, voce: voce, testo: testo, by: core.myId, byName: core.myName,
                         date: Date(), msgId: msgId, pratica: pratica)
        let prev = current(convKey, voce)
        all[d.id] = d
        save()
        send(d)
        if let c = ConvRef(key: convKey) {
            core.systemLine("⚖︎  Hai registrato una decisione · " + voce + (prev != nil ? " (sostituisce la precedente)" : ""), in: c)
        }
        return d
    }

    func revoke(_ id: String) {
        guard var d = all[id], d.revoked != true else { return }
        d.revoked = true
        d.revokedBy = core.myName
        d.revokedAt = Date()
        d.rev += 1
        all[id] = d
        save()
        send(d)
        if let c = ConvRef(key: d.convKey) { core.systemLine("⚖︎  Hai annullato la decisione · " + d.voce, in: c) }
    }

    private func send(_ d: Decision) {
        guard let c = ConvRef(key: d.convKey) else { return }
        for p in core.recipients(for: c) {
            var h = WireHeader(type: "decision", fromId: core.myId, fromName: core.myName)
            h.conv = c
            if c.kind == .group { h.group = core.store.groups[c.id] }
            h.decision = d
            core.queueExtra(h, to: p, conv: c)
        }
    }

    func receive(_ h: WireHeader) {
        guard var d = h.decision else { return }
        // nelle chat a due la conversazione, vista da qui, è quella con chi scrive
        let c = core.convOf(h)
        d.convKey = c.key
        if let old = all[d.id], old.rev >= d.rev { return }
        let isNew = all[d.id] == nil
        all[d.id] = d
        save()
        if isNew {
            core.systemLine("⚖︎  " + h.fromName + " ha registrato una decisione · " + d.voce, in: c)
        } else if d.revoked == true {
            core.systemLine("⚖︎  " + h.fromName + " ha annullato la decisione · " + d.voce, in: c)
        }
    }

    // MARK: Finestra di registrazione

    /// Chiede voce, testo ed eventuale pratica. testo = testo del messaggio (modificabile).
    /// Restituisce la decisione creata (nil se annullato), così chi chiama non deve indovinarla (punto 31).
    @discardableResult
    func ask(convKey: String, text: String, msgId: String?) -> Decision? {
        let w: CGFloat = 380
        let isSP = core.isSP
        let v = NSView(frame: NSRect(x: 0, y: 0, width: w, height: isSP ? 196 : 160))
        var y = v.frame.height
        func lab(_ s: String) {
            y -= 18
            let l = NSTextField(labelWithString: s)
            l.font = Style.font(11, medium: true)
            l.textColor = Style.muted
            l.frame = NSRect(x: 0, y: y, width: w, height: 16)
            v.addSubview(l)
        }
        lab("VOCE (es. Rivestimento facciata, Basamento, Velario)")
        y -= 28
        let voce = NSComboBox(frame: NSRect(x: 0, y: y, width: w, height: 26))
        voce.addItems(withObjectValues: voci(convKey))
        voce.completes = true
        v.addSubview(voce)
        lab("DECISIONE")
        y -= 70
        let sv = NSScrollView(frame: NSRect(x: 0, y: y, width: w, height: 66))
        sv.hasVerticalScroller = true
        sv.borderType = .bezelBorder
        let tv = NSTextView(frame: NSRect(x: 0, y: 0, width: w - 18, height: 66))
        tv.isRichText = false
        tv.font = Style.font(12.5)
        tv.string = text
        tv.isVerticallyResizable = true
        tv.textContainer?.widthTracksTextView = true
        sv.documentView = tv
        v.addSubview(sv)
        var praticaPop: NSPopUpButton?
        if isSP {
            lab("PRATICA (facoltativa)")
            y -= 28
            let pop = NSPopUpButton(frame: NSRect(x: 0, y: y, width: w, height: 26), pullsDown: false)
            pop.addItem(withTitle: "Nessuna")
            let names = SharedDB.shared.records("pratiche", deleted: false)
                .map { r -> String in
                    let n = SharedDB.val(r, "nome"), p = SharedDB.val(r, "progetto")
                    return p.isEmpty ? n : (n.isEmpty ? p : n + " · " + p)
                }
                .filter { !$0.isEmpty }.sorted()
            pop.addItems(withTitles: names)
            v.addSubview(pop)
            praticaPop = pop
        }
        let a = NSAlert()
        a.messageText = "Registra decisione"
        a.informativeText = "Entra nel registro della conversazione, visibile a tutti i suoi membri. Se la voce ha già una decisione in vigore, questa la sostituisce e la precedente resta nello storico."
        a.accessoryView = v
        a.addButton(withTitle: "Registra")
        a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = voce
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return nil }
        let vo = voce.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        let te = tv.string.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !vo.isEmpty, !te.isEmpty else { core.alert("Servono la voce e il testo della decisione."); return nil }
        // stessa voce scritta in modo diverso: si usa la forma già presente
        let existing = voci(convKey).first { Decisioni.key($0) == Decisioni.key(vo) } ?? vo
        let pr = praticaPop.flatMap { $0.indexOfSelectedItem > 0 ? $0.titleOfSelectedItem : nil }
        return register(convKey: convKey, voce: existing, testo: te, msgId: msgId, pratica: pr)
    }
}

// MARK: - Finestra del registro

final class DecisioniWindowController: NSObject, NSTableViewDataSource, NSTableViewDelegate, NSWindowDelegate {
    static let shared = DecisioniWindowController()
    private var window: NSWindow!
    private let table = PaperTable()
    private var rows: [Decision] = []
    private var convKey = ConvRef.all.key
    private let history = NSButton(checkboxWithTitle: "Mostra lo storico", target: nil, action: nil)
    private let scope = NSPopUpButton(frame: .zero, pullsDown: false)
    private let header = NSTextField(labelWithString: "")
    private let empty = EmptyNote(.scales, "Nessuna decisione registrata", "Tasto destro su un messaggio della chat, oppure «+ Nuova decisione»: resta scritto che cosa si è deciso, quando e da chi.")
    private var core: AppCore { return AppCore.shared }

    override init() {
        super.init()
        let W: CGFloat = 960, H: CGFloat = 540
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.titled, .closable, .resizable, .miniaturizable],
                         backing: .buffered, defer: false)
        w.title = "Registro decisioni"
        Style.dress(w)
        w.minSize = NSSize(width: 700, height: 320)
        w.isReleasedWhenClosed = false
        w.delegate = self
        w.center()
        window = w
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c

        header.frame = NSRect(x: 24, y: H - 56, width: W - 24 - 380, height: 40)
        header.lineBreakMode = .byTruncatingTail
        header.autoresizingMask = [.width, .minYMargin]
        c.addSubview(header)

        var x: CGFloat = 26
        func button(_ t: String, _ wd: CGFloat, _ f: @escaping () -> Void) {
            let b = TextButton(t, size: 12, frame: NSRect(x: x, y: H - 90, width: wd, height: 20))
            b.autoresizingMask = [.minYMargin]
            b.onClick = f
            c.addSubview(b)
            x += wd + 14
        }
        button("+ Nuova decisione", 130) { [weak self] in
            guard let self = self else { return }
            Decisioni.shared.ask(convKey: self.convKey, text: "", msgId: nil)
        }
        button("Annulla la selezionata", 150) { [weak self] in self?.revokeSelected() }
        button("Vai al messaggio", 120) { [weak self] in self?.openSelected() }
        button("Esporta CSV…", 100) { [weak self] in self?.export() }

        history.frame = NSRect(x: W - 364, y: H - 48, width: 150, height: 22)
        history.autoresizingMask = [.minXMargin, .minYMargin]
        history.font = Style.font(12)
        history.target = self
        history.action = #selector(reload)
        c.addSubview(history)
        scope.frame = NSRect(x: W - 204, y: H - 50, width: 180, height: 26)
        scope.autoresizingMask = [.minXMargin, .minYMargin]
        Style.flat(scope)
        scope.addItems(withTitles: ["Questa conversazione", "Tutte le conversazioni"])
        scope.target = self
        scope.action = #selector(reload)
        c.addSubview(scope)

        let scroll = NSScrollView(frame: NSRect(x: 18, y: 0, width: W - 18, height: H - 102))
        scroll.autoresizingMask = [.width, .height]
        scroll.hasVerticalScroller = true
        scroll.drawsBackground = false
        table.backgroundColor = .clear
        table.rowHeight = 38
        table.headerView = TestaView(frame: NSRect(x: 0, y: 0, width: 100, height: 34))
        table.cornerView = nil
        table.gridStyleMask = [.solidHorizontalGridLineMask]
        table.gridColor = Style.rule
        table.intercellSpacing = NSSize(width: 12, height: 1)
        Style.plain(table, in: scroll)
        table.usesAlternatingRowBackgroundColors = false
        table.columnAutoresizingStyle = .lastColumnOnlyAutoresizingStyle
        table.dataSource = self
        table.delegate = self
        table.target = self
        table.doubleAction = #selector(openSelected)
        for (k, t, wd) in [("voce", "Voce", CGFloat(150)), ("testo", "Decisione", 330), ("stato", "Stato", 120),
                           ("data", "Data", 110), ("chi", "Chi", 100), ("pratica", "Pratica", 120), ("conv", "Conversazione", 120)] {
            let col = NSTableColumn(identifier: NSUserInterfaceItemIdentifier(k))
            col.title = t
            col.width = wd
            col.minWidth = 60
            let testa = TestaCell(textCell: t)
            testa.attributedStringValue = Style.label(t, size: 11.5, color: Style.muted, spacing: 0)
            col.headerCell = testa
            table.addTableColumn(col)
        }
        scroll.documentView = table
        c.addSubview(scroll)
        empty.cover(scroll)
        NotificationCenter.default.addObserver(self, selector: #selector(reload), name: .decisioniChanged, object: nil)
        w.restoreFrame("HyperplusDecisioni")
    }

    func show(convKey: String) {
        self.convKey = convKey
        scope.selectItem(at: 0)
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    private var allScope: Bool { return scope.indexOfSelectedItem == 1 }

    @objc private func reload() {
        let title = ConvRef(key: convKey).map { core.title($0) } ?? ""
        let t = NSMutableAttributedString(attributedString: Style.title("Decisioni", size: 32))
        t.append(Style.label("   " + (allScope ? "tutte le conversazioni" : title), size: 14, color: Style.muted, spacing: 0))
        header.attributedStringValue = t
        let dec = Decisioni.shared
        var list = dec.list(convKey: allScope ? nil : convKey)
        if history.state != .on {
            list = list.filter { if case .inVigore = dec.stato($0) { return true } else { return false } }
        }
        // per voce (alfabetico), dentro la voce dalla più recente
        rows = list.sorted {
            let a = Decisioni.key($0.voce), b = Decisioni.key($1.voce)
            if a != b { return a < b }
            return $0.date > $1.date
        }
        table.tableColumns.first { $0.identifier.rawValue == "conv" }?.isHidden = !allScope
        empty.isHidden = !rows.isEmpty
        table.reloadData()
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        guard row < rows.count else { return nil }   // la tabella può chiedere una riga appena tolta
        let d = rows[row]
        let id = tableColumn?.identifier.rawValue ?? ""
        let st = Decisioni.shared.stato(d)
        var vigore = false
        if case .inVigore = st { vigore = true }
        let text: String
        switch id {
        case "voce": text = d.voce
        case "testo": text = d.testo.replacingOccurrences(of: "\n", with: "  ·  ")
        case "stato": text = Decisioni.shared.statoText(d)
        case "data": text = Decisioni.dayTime.string(from: d.date)
        case "chi": text = d.by == core.myId ? "tu" : d.byName
        case "pratica": text = d.pratica ?? ""
        default: text = ConvRef(key: d.convKey).map { core.title($0) } ?? ""
        }
        return CellaView(NSAttributedString(string: text, attributes: [.font: Style.font(id == "voce" ? 14 : 13, medium: id == "voce" && vigore),
                                                                       .foregroundColor: vigore ? (id == "stato" ? Style.accent : Style.ink) : Style.muted]),
                         tip: id == "testo" ? d.testo : nil)
    }

    func tableView(_ tableView: NSTableView, rowViewForRow row: Int) -> NSTableRowView? { return RigaView() }

    private func selected() -> Decision? {
        let i = table.selectedRow
        return i >= 0 && i < rows.count ? rows[i] : nil
    }

    private func revokeSelected() {
        guard let d = selected() else { return }
        if d.revoked == true { return }
        let a = NSAlert()
        a.messageText = "Annullare la decisione \u{201C}" + d.voce + "\u{201D}?"
        a.informativeText = "Resta nello storico come annullata, per tutti. Se sulla voce c'era una decisione precedente, torna in vigore quella."
        a.addButton(withTitle: "Annulla la decisione")
        a.addButton(withTitle: "Lascia")
        if a.runModal() == .alertFirstButtonReturn { Decisioni.shared.revoke(d.id) }
    }

    @objc private func openSelected() {
        guard let d = selected() else { return }
        guard let m = d.msgId else { core.alert("Questa decisione è stata scritta direttamente nel registro, non viene da un messaggio."); return }
        ChatWindowController.shared.showMessage(convKey: d.convKey, id: m)
    }

    private func export() {
        let p = NSSavePanel()
        p.allowedFileTypes = ["csv"]
        let title = allScope ? "tutte" : (ConvRef(key: convKey).map { core.title($0) } ?? "")
        p.nameFieldStringValue = "Decisioni " + title + ".csv"
        let list = rows
        p.beginSheetModal(for: window) { resp in
            guard resp == .OK, let u = p.url else { return }
            func esc(_ s: String) -> String {
                let t = s.replacingOccurrences(of: "\n", with: " · ")
                return t.contains(";") || t.contains("\"") ? "\"" + t.replacingOccurrences(of: "\"", with: "\"\"") + "\"" : t
            }
            var out = ["Voce;Decisione;Stato;Data;Chi;Pratica;Conversazione"]
            for d in list {
                out.append([d.voce, d.testo, Decisioni.shared.statoText(d), Decisioni.dayTime.string(from: d.date), d.byName,
                            d.pratica ?? "", ConvRef(key: d.convKey).map { AppCore.shared.title($0) } ?? ""].map(esc).joined(separator: ";"))
            }
            let text = "\u{FEFF}" + out.joined(separator: "\r\n") + "\r\n"
            do { try text.data(using: .utf8)?.write(to: u, options: .atomic) } catch { AppCore.shared.alert("Non riesco a salvare il file: " + error.localizedDescription) }
        }
    }
}
