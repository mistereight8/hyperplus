import Cocoa

/// Tabella degli orari (solo Mac abilitati): una riga per persona, una colonna per giorno. Si scrive nella cella: "9-13 14-18", o niente se quel giorno non lavora.
/// Le modifiche restano in bozza finché non si salvano, scegliendo da quando valgono: i mesi prima non cambiano.
final class OrariWindowController: NSObject, NSTableViewDataSource, NSTableViewDelegate, NSTextFieldDelegate, NSWindowDelegate {
    static let shared = OrariWindowController()

    private var window: NSWindow!
    private let table = TabellaOrari()
    private let avviso = NSTextField(labelWithString: "")
    private let salva = PaperButton("Salva…", primary: true)
    private let annulla = PaperButton("Annulla le modifiche")
    private let passo = NSPopUpButton(frame: .zero, pullsDown: false)
    private var core: AppCore { return AppCore.shared }

    private struct Riga { var id: String; var nome: String; var orario: OrarioPersona; var propria: Bool }
    private var righe: [Riga] = []
    private var bozze: [String: OrarioPersona] = [:]
    /// Le prove ne mettono di inventati.
    var fonte: () -> (persone: [(id: String, name: String)], orari: [OrarioPersona]) = {
        let esterni = Set(PresenzeAdmin.shared.all.filter { $0.ruolo == "collaboratore" }.map { $0.persona })
        return (AppCore.shared.resocontoPeople().filter { !esterni.contains($0.id) }.map { (id: $0.id, name: $0.name) }, Array(Orari.shared.orari.values))
    }

    override init() {
        super.init()
        build()
        NotificationCenter.default.addObserver(self, selector: #selector(dataChanged), name: .assenzeChanged, object: nil)
    }

    private func build() {
        let W: CGFloat = 1300, H: CGFloat = 600
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.titled, .closable, .miniaturizable, .resizable],
                         backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false
        w.title = "Orari"
        w.minSize = NSSize(width: 960, height: 360)
        w.delegate = self
        w.center()
        window = w
        Style.dress(w)
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c
        _ = Style.intesta("Orari", in: c, width: 300)
        let guida = NSTextField(labelWithString: "Scrivi nella cella 9-13 14-18, oppure lascia vuoto se quel giorno non lavora. Chi non ha un orario suo segue la prima riga.")
        guida.font = Style.font(12.5)
        guida.textColor = Style.muted
        guida.lineBreakMode = .byTruncatingTail
        guida.frame = NSRect(x: 26, y: H - 86, width: W - 52, height: 17)
        guida.autoresizingMask = [.width, .minYMargin]
        c.addSubview(guida)

        var x: CGFloat = 26
        for (t, f) in [("Copia il lunedì fino al venerdì", { [weak self] in self?.copiaLunedi() }), ("Come tutti gli altri", { [weak self] in self?.comeTutti() })] as [(String, () -> Void)] {
            let wd = ceil(Style.label(t, size: 12, spacing: 0.2, medium: true).size().width) + 8
            let b = TextButton(t, size: 12, frame: NSRect(x: x, y: H - 120, width: wd, height: 20))
            b.autoresizingMask = [.minYMargin]
            b.onClick = f
            c.addSubview(b)
            x += wd + 22
        }
        passo.addItems(withTitles: ["Ritardi in minuti effettivi", "Ritardi per quarti d'ora", "Ritardi per mezz'ore"])
        Style.flat(passo)
        passo.frame = NSRect(x: W - 28 - 210, y: H - 123, width: 210, height: 26)
        passo.autoresizingMask = [.minXMargin, .minYMargin]
        passo.toolTip = "Il CCNL Studi professionali 2024 (art. 155) conta il ritardo effettivo: quarti d'ora e mezz'ore solo se lo prevede il contratto applicato"
        passo.target = self
        passo.action = #selector(passoScelto)
        c.addSubview(passo)

        let scroll = NSScrollView(frame: NSRect(x: 18, y: 56, width: W - 18, height: H - 56 - 130))
        Style.tavola(table, in: scroll, [("nome", "Persona", 146), ("0", "Lunedì", 128), ("1", "Martedì", 128), ("2", "Mercoledì", 128), ("3", "Giovedì", 128), ("4", "Venerdì", 128),
                                        ("5", "Sabato", 60), ("6", "Domenica", 60), ("pausa", "Pausa", 40), ("toll", "Tolleranza", 62), ("ore", "Ore", 40), ("dal", "Vale dal", 74)], riga: 38)
        table.dataSource = self
        table.delegate = self
        c.addSubview(scroll)

        let line = RuleView(frame: NSRect(x: 0, y: 55, width: W, height: 1))
        line.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(line)
        salva.frame = NSRect(x: W - 28 - 100, y: 13, width: 100, height: 28)
        salva.autoresizingMask = [.minXMargin, .maxYMargin]
        salva.onPress = { [weak self] in self?.salvaTutto() }
        c.addSubview(salva)
        annulla.frame = NSRect(x: W - 28 - 100 - 8 - 160, y: 13, width: 160, height: 28)
        annulla.autoresizingMask = [.minXMargin, .maxYMargin]
        annulla.onPress = { [weak self] in self?.bozze = [:]; self?.reload() }
        c.addSubview(annulla)
        avviso.frame = NSRect(x: 26, y: 18, width: W - 330, height: 18)
        avviso.font = Style.font(12.5)
        avviso.lineBreakMode = .byTruncatingTail
        avviso.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(avviso)
        w.restoreFrame("HyperplusOrari")
    }

    func show() {
        guard PresenzeAdmin.shared.isAdmin else { return }
        apri()
    }
    /// Senza controllo: la usano show() e le prove.
    func apri() {
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    @objc private func dataChanged() {
        guard window.isVisible else { return }
        if !PresenzeAdmin.shared.isAdmin { window.orderOut(nil); return }
        if window.firstResponder is NSTextView { return }   // qualcuno sta scrivendo in una cella
        reload()
    }

    private var oggi: String { return DateText.iso.string(from: Date()) }

    private func reload() {
        let d = fonte(), r = Regole(d.orari)
        // l'orario in vigore oggi, o quello già scritto per i prossimi giorni
        func vigente(_ id: String) -> OrarioPersona? {
            let mie = d.orari.filter { $0.id == id && $0.deleted != true }
            return (mie.filter { $0.dal <= oggi }.max { $0.dal < $1.dal } ?? mie.min { $0.dal < $1.dal })
        }
        let base = vigente(OrarioPersona.tutti) ?? r.diTutti(oggi)
        righe = [Riga(id: OrarioPersona.tutti, nome: "Tutti gli altri", orario: base, propria: true)]
        for p in d.persone {
            if let o = vigente(p.id), o.comeTutti != true { righe.append(Riga(id: p.id, nome: p.name, orario: o, propria: true)) } else {
                var o = base; o.id = p.id; o.nome = p.name; o.dal = ""
                righe.append(Riga(id: p.id, nome: p.name, orario: o, propria: false))
            }
        }
        for i in righe.indices {
            guard let b = bozze[righe[i].id] else { continue }
            righe[i].orario = b
            righe[i].propria = b.comeTutti != true
        }
        // chi segue tutti vede anche le modifiche non salvate della prima riga
        if let b = bozze[OrarioPersona.tutti] {
            for i in righe.indices where !righe[i].propria && bozze[righe[i].id] == nil {
                righe[i].orario.giorni = b.giorni; righe[i].orario.pausa = b.pausa; righe[i].orario.tolleranza = b.tolleranza
            }
        }
        let k = righe[0].orario.passo ?? 1
        passo.selectItem(at: k == 15 ? 1 : (k == 30 ? 2 : 0))
        let sel = table.selectedRowIndexes
        table.reloadData()
        table.selectRowIndexes(sel.filteredIndexSet { $0 < righe.count }, byExtendingSelection: false)
        mostra(nil)
    }

    private func mostra(_ errore: String?) {
        let n = bozze.count
        salva.isEnabled = n > 0
        annulla.isHidden = n == 0
        avviso.textColor = errore != nil || n > 0 ? Style.accent : Style.muted
        avviso.stringValue = errore ?? (n == 0 ? "Ritardi, uscite anticipate e saldo si calcolano con questi orari, uguali su tutti i Mac abilitati"
                                             : (n == 1 ? "1 riga modificata, da salvare" : "\(n) righe modificate, da salvare"))
    }

    // MARK: - Modifiche

    private func modifica(_ i: Int, _ f: (inout OrarioPersona) -> Void) {
        guard righe.indices.contains(i) else { return }
        var o = righe[i].orario
        let prima = o
        f(&o)
        guard o.giorni != prima.giorni || o.pausa != prima.pausa || o.tolleranza != prima.tolleranza || o.passo != prima.passo || o.comeTutti != prima.comeTutti else { return }
        bozze[righe[i].id] = o
        reload()
    }

    func controlTextDidEndEditing(_ n: Notification) {
        guard let c = n.object as? CampoOrario, righe.indices.contains(c.riga), righe[c.riga].id == c.persona else { return }
        let t = c.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        let i = c.riga
        // Tab passa alla cella accanto, Invio a quella sotto: si compila la tabella senza toccare il mouse
        let mossa = (n.userInfo?["NSTextMovement"] as? Int) ?? 0
        defer { if mossa != 0 { DispatchQueue.main.async { [weak self] in self?.vai(da: i, colonna: c.colonna, mossa: mossa) } } }
        guard t != c.prima else { return }
        if let g = Int(c.colonna) {
            let l = GiornoOrario.leggi(t, pausa: righe[i].orario.pausa)
            if l == .errore {
                NSSound.beep()
                c.stringValue = c.prima
                mostra("«" + t + "» non è un orario: scrivi per esempio 9-13 14-18, oppure 8:30-12:30")
                return
            }
            var testo = ""
            if case .orario(let o) = l { testo = o.testo }
            // reload() rifà le celle: si fa a scrittura finita
            DispatchQueue.main.async { [weak self] in self?.modifica(i) { $0.giorni[g] = testo; $0.comeTutti = nil } }
        } else {
            guard let v = Int(t.isEmpty ? "0" : t), (0...240).contains(v) else {
                NSSound.beep()
                c.stringValue = c.prima
                mostra("Servono i minuti, da 0 a 240")
                return
            }
            let pausa = c.colonna == "pausa"
            DispatchQueue.main.async { [weak self] in self?.modifica(i) { if pausa { $0.pausa = v } else { $0.tolleranza = v }; $0.comeTutti = nil } }
        }
    }

    private func vai(da i: Int, colonna: String, mossa: Int) {
        let ordine = ["0", "1", "2", "3", "4", "5", "6", "pausa", "toll"]
        guard var k = ordine.firstIndex(of: colonna) else { return }
        var r = i
        switch mossa {
        case NSTextMovement.tab.rawValue: k += 1; if k == ordine.count { k = 0; r += 1 }
        case NSTextMovement.backtab.rawValue: k -= 1; if k < 0 { k = ordine.count - 1; r -= 1 }
        case NSTextMovement.return.rawValue: r += 1
        default: return
        }
        guard righe.indices.contains(r), let col = table.tableColumns.firstIndex(where: { $0.identifier.rawValue == ordine[k] }) else { return }
        table.selectRowIndexes(IndexSet(integer: r), byExtendingSelection: false)
        table.scrollRowToVisible(r)
        table.scrollColumnToVisible(col)
        if let v = table.view(atColumn: col, row: r, makeIfNecessary: true) { window.makeFirstResponder(v) }
    }

    private func copiaLunedi() {
        window.makeFirstResponder(nil)
        let i = table.selectedRow
        guard i >= 0 else { mostra("Scegli prima una riga"); return }
        modifica(i) { o in for g in 1...4 { o.giorni[g] = o.giorni[0] }; o.comeTutti = nil }
    }

    private func comeTutti() {
        window.makeFirstResponder(nil)
        let i = table.selectedRow
        guard i > 0, righe.indices.contains(i) else { mostra("Scegli la riga di una persona"); return }
        let id = righe[i].id
        if !fonte().orari.contains(where: { $0.id == id && $0.deleted != true && $0.comeTutti != true }) { bozze[id] = nil; reload(); return }
        let base = righe[0].orario
        modifica(i) { o in o.giorni = base.giorni; o.pausa = base.pausa; o.tolleranza = base.tolleranza; o.comeTutti = true }
    }

    @objc private func passoScelto() {
        let v = [1, 15, 30][max(0, min(2, passo.indexOfSelectedItem))]
        modifica(0) { $0.passo = v }
    }

    private func salvaTutto() {
        window.makeFirstResponder(nil)
        guard !bozze.isEmpty else { return }
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 260, height: 28))
        let l = NSTextField(labelWithString: "Vale dal")
        l.font = Style.font(12); l.frame = NSRect(x: 0, y: 5, width: 60, height: 18); v.addSubview(l)
        let p = NSDatePicker(frame: NSRect(x: 64, y: 1, width: 130, height: 26))
        p.datePickerStyle = .textFieldAndStepper
        p.datePickerElements = [.yearMonthDay]
        p.locale = Locale(identifier: "it_IT")
        p.dateValue = DateText.iso.date(from: String(oggi.prefix(7)) + "-01") ?? Date()
        v.addSubview(p)
        let a = NSAlert()
        a.messageText = "Da quando valgono questi orari?"
        a.informativeText = "Da quel giorno ritardi, uscite anticipate e saldo si ricalcolano. I giorni prima restano con l'orario che avevano. Un mese già convalidato che cambia va convalidato di nuovo."
        a.addButton(withTitle: "Salva")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let dal = DateText.iso.string(from: p.dateValue)
        let list = bozze.values.map { b -> OrarioPersona in
            var o = b
            o.dal = dal; o.deleted = nil; o.sig = nil
            if o.id != OrarioPersona.tutti { o.passo = nil }
            return o
        }
        guard Orari.shared.scrivi(list, by: core.myName) else { core.alert("Non riesco a salvare gli orari su questo Mac."); return }
        bozze = [:]
        core.sendOrariToAdmins()
        reload()
    }

    func windowShouldClose(_ sender: NSWindow) -> Bool {
        window.makeFirstResponder(nil)
        guard !bozze.isEmpty else { return true }
        let a = NSAlert()
        a.messageText = "Chiudere senza salvare gli orari?"
        a.informativeText = bozze.count == 1 ? "C'è una riga modificata." : "Ci sono \(bozze.count) righe modificate."
        a.addButton(withTitle: "Torna agli orari")
        a.addButton(withTitle: "Chiudi senza salvare")
        guard a.runModal() == .alertSecondButtonReturn else { return false }
        bozze = [:]
        return true
    }

    // MARK: - Tabella

    func numberOfRows(in tableView: NSTableView) -> Int { return righe.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        guard row < righe.count else { return nil }
        let r = righe[row], id = tableColumn?.identifier.rawValue ?? ""
        let bozza = bozze[r.id] != nil, colore = r.propria ? Style.ink : Style.faint
        switch id {
        case "nome": return Style.cella(r.nome, 14, medium: r.propria, color: bozza ? Style.accent : (r.propria ? Style.ink : Style.muted), tip: r.propria ? nil : "Segue l'orario della prima riga")
        case "ore": return Style.cella(Cartellino.oreTonde(r.orario.minutiSettimana), 13, medium: r.propria, color: colore, tip: "Ore a settimana, tolta la pausa")
        case "dal":
            return Style.cella(bozza ? "da salvare" : (r.propria && !r.orario.dal.isEmpty ? DateText.display(r.orario.dal) : ""), 13, color: bozza ? Style.accent : Style.muted,
                               tip: r.orario.by.isEmpty ? nil : "Scritto da " + r.orario.by)
        case "pausa", "toll":
            let v = id == "pausa" ? r.orario.pausa : r.orario.tolleranza
            return CampoOrario(String(v), riga: row, persona: r.id, colonna: id, colore: colore, segnaposto: "0", delegate: self)
        default:
            let g = Int(id).flatMap { r.orario.giorno($0) }
            return CampoOrario(g?.breve ?? "", riga: row, persona: r.id, colonna: id, colore: colore, segnaposto: "—", delegate: self)
        }
    }

    func tableView(_ tableView: NSTableView, rowViewForRow row: Int) -> NSTableRowView? { return RigaView() }
}

/// Un clic nella cella basta per scrivere, senza scegliere prima la riga.
final class TabellaOrari: PaperTable {
    override func validateProposedFirstResponder(_ responder: NSResponder, for event: NSEvent?) -> Bool {
        if responder is CampoOrario { return true }
        return super.validateProposedFirstResponder(responder, for: event)
    }
}

/// Cella in cui si scrive: testo semplice, filo in vermiglio sotto mentre si scrive.
final class CampoOrario: NSTextField {
    let riga: Int, persona: String, colonna: String, prima: String

    init(_ s: String, riga: Int, persona: String, colonna: String, colore: NSColor, segnaposto: String, delegate d: NSTextFieldDelegate) {
        self.riga = riga; self.persona = persona; self.colonna = colonna; prima = s
        super.init(frame: .zero)
        cell = CellaMezzo(textCell: s)
        isEditable = true
        isSelectable = true
        isBordered = false
        drawsBackground = false
        focusRingType = .none
        font = Style.font(s.count > 18 ? 11 : 12.5)   // "8:30-12:30 13:30-17:30" deve starci tutto
        textColor = colore
        usesSingleLineMode = true
        lineBreakMode = .byTruncatingTail
        placeholderString = segnaposto
        stringValue = s
        delegate = d
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override func draw(_ dirtyRect: NSRect) {
        super.draw(dirtyRect)
        guard currentEditor() != nil else { return }
        Style.accent.setFill()
        NSBezierPath.fill(NSRect(x: 2, y: isFlipped ? bounds.maxY - 7 : 5, width: bounds.width - 4, height: 2))
    }
}

/// Testo centrato in altezza nella cella, anche mentre si scrive.
final class CellaMezzo: NSTextFieldCell {
    private func mezzo(_ r: NSRect) -> NSRect {
        let h = min(r.height, cellSize(forBounds: r).height)
        // stessa linea di base delle altre celle: 5 punti sotto il centro
        return NSRect(x: r.minX, y: (r.midY + 5 - (font?.ascender ?? 12)).rounded(), width: r.width, height: h)
    }
    override func drawInterior(withFrame f: NSRect, in v: NSView) { super.drawInterior(withFrame: mezzo(f), in: v) }
    override func edit(withFrame f: NSRect, in v: NSView, editor: NSText, delegate: Any?, event: NSEvent?) {
        super.edit(withFrame: mezzo(f), in: v, editor: editor, delegate: delegate, event: event)
    }
    override func select(withFrame f: NSRect, in v: NSView, editor: NSText, delegate: Any?, start: Int, length: Int) {
        super.select(withFrame: mezzo(f), in: v, editor: editor, delegate: delegate, start: start, length: length)
    }
}
