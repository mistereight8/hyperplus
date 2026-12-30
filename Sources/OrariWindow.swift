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
        let W: CGFloat = min(1460, max(1000, (NSScreen.main?.visibleFrame.width ?? 1460) - 40)), H: CGFloat = 600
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
        let guida = NSTextField(labelWithString: "Nei giorni scrivi 9-18, o niente se non lavora. In «Pausa» scrivi 13-14 o 13-13:30: vale per tutti i suoi giorni. Chi non ha un orario suo segue la prima riga. «Buono da»: ore da cui spetta il buono pasto.")
        guida.font = Style.font(12.5)
        guida.textColor = Style.muted
        guida.lineBreakMode = .byTruncatingTail
        guida.frame = NSRect(x: 26, y: H - 86, width: W - 52, height: 17)
        guida.autoresizingMask = [.width, .minYMargin]
        c.addSubview(guida)

        var x: CGFloat = 26
        for (t, f) in [("Copia il lunedì fino al venerdì", { [weak self] in self?.copiaLunedi() }), ("Come tutti gli altri", { [weak self] in self?.comeTutti() }), ("Dati per il consulente…", { [weak self] in self?.datiConsulente() })] as [(String, () -> Void)] {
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
        passo.toolTip = "Studi professionali e Commercio trattengono il ritardo effettivo: quarti d'ora e mezz'ore solo se li prevede il contratto applicato"
        passo.target = self
        passo.action = #selector(passoScelto)
        c.addSubview(passo)

        let scroll = NSScrollView(frame: NSRect(x: 18, y: 56, width: W - 18, height: H - 56 - 130))
        Style.tavola(table, in: scroll, [("nome", "Persona", 140), ("societa", "Società", 160), ("0", "Lunedì", 110), ("1", "Martedì", 110), ("2", "Mercoledì", 110), ("3", "Giovedì", 110), ("4", "Venerdì", 110),
                                        ("5", "Sabato", 50), ("6", "Domenica", 56), ("pausa", "Pausa", 78), ("toll", "Tolleranza", 60), ("buono", "Buono da", 54), ("ore", "Ore", 38), ("dal", "Vale dal", 76)], riga: 38)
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
        // l'ultima riga scritta, anche se vale da una data futura: è quella su cui si lavora
        func vigente(_ id: String) -> OrarioPersona? {
            return d.orari.filter { $0.id == id && $0.deleted != true }.max { $0.dal < $1.dal }
        }
        let base = vigente(OrarioPersona.tutti) ?? r.diTutti(oggi)
        righe = [Riga(id: OrarioPersona.tutti, nome: "Tutti gli altri", orario: base, propria: true)]
        for p in d.persone {
            let suo = vigente(p.id)
            if let o = suo, o.comeTutti != true { righe.append(Riga(id: p.id, nome: p.name, orario: o, propria: true)) } else {
                var o = base; o.id = p.id; o.nome = p.name; o.dal = suo?.dal ?? ""; o.by = suo?.by ?? ""
                o.comeTutti = true; o.societa = suo?.societa; o.buono = suo?.buono; o.cf = suo?.cf; o.ritardi = suo?.ritardi   // l'orario è di tutti, società e buoni sono suoi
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
        avviso.stringValue = errore ?? (n == 0 ? "Ritardi, uscite anticipate e ore contate si calcolano con questi orari, uguali su tutti i Mac abilitati"
                                             : (n == 1 ? "1 riga modificata, da salvare" : "\(n) righe modificate, da salvare"))
    }

    // MARK: - Modifiche

    private func modifica(_ i: Int, _ f: (inout OrarioPersona) -> Void) {
        guard righe.indices.contains(i) else { return }
        var o = righe[i].orario
        let prima = o
        f(&o)
        let orario = o.giorni != prima.giorni || o.pausa != prima.pausa || o.tolleranza != prima.tolleranza
        let regola = o.passo != prima.passo || o.comeTutti != prima.comeTutti
        let dati = o.societa != prima.societa || o.buono != prima.buono
        let consulente = o.cf != prima.cf || o.ritardi != prima.ritardi
        guard orario || regola || dati || consulente else { return }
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
                mostra("«" + t + "» non è un orario: scrivi per esempio 9-18, oppure 8:30-12:30")
                return
            }
            var testo = ""
            // "9-18" prende la pausa della persona; "9-13 14-18" resta come è scritto
            if case .orario(let o) = l { testo = o.pDa != nil ? o.testo : OrarioPersona.conPausa(o, righe[i].orario.pausaFissa) }
            // reload() rifà le celle: si fa a scrittura finita
            DispatchQueue.main.async { [weak self] in self?.modifica(i) { $0.giorni[g] = testo; $0.comeTutti = nil } }
        } else if c.colonna == "buono" {
            // "4" o "4:30": ore di lavoro da cui spetta il buono; vuoto = non spetta
            let v = ["", "-", "—", "0", "no"].contains(t.lowercased()) ? 0 : Orario.parse(t)
            guard let m = v, m <= 720 else {
                NSSound.beep()
                c.stringValue = c.prima
                mostra("Scrivi le ore di lavoro da cui spetta il buono, per esempio 4, oppure lascia vuoto")
                return
            }
            DispatchQueue.main.async { [weak self] in self?.modifica(i) { $0.buono = m == 0 ? nil : m } }
        } else if c.colonna == "pausa" {
            // "13-14": a quell'ora in tutti i giorni; "30": solo i minuti; vuoto o 0: nessuna pausa
            var ora: (Int, Int)? = nil
            var minuti = Int(t.isEmpty || t == "-" || t == "—" ? "0" : t)
            if minuti == nil, case .orario(let o) = GiornoOrario.leggi(t), o.pDa == nil { ora = (o.da, o.a); minuti = o.a - o.da }
            guard let v = minuti, (0...240).contains(v) else {
                NSSound.beep()
                c.stringValue = c.prima
                mostra("Scrivi l'ora della pausa, per esempio 13-14 o 13-13:30, oppure solo i minuti")
                return
            }
            DispatchQueue.main.async { [weak self] in self?.modifica(i) { $0.fissaPausa(ora, minuti: v); $0.comeTutti = nil } }
        } else {
            guard let v = Int(t.isEmpty ? "0" : t), (0...240).contains(v) else {
                NSSound.beep()
                c.stringValue = c.prima
                mostra("Servono i minuti, da 0 a 240")
                return
            }
            DispatchQueue.main.async { [weak self] in self?.modifica(i) { $0.tolleranza = v; $0.comeTutti = nil } }
        }
    }

    private func vai(da i: Int, colonna: String, mossa: Int) {
        let ordine = ["0", "1", "2", "3", "4", "5", "6", "pausa", "toll", "buono"]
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
        let base = righe[0].orario
        modifica(i) { o in o.giorni = base.giorni; o.pausa = base.pausa; o.tolleranza = base.tolleranza; o.comeTutti = true }
    }

    /// Codice fiscale e da dove si scalano i ritardi: servono al foglio per il consulente.
    private func datiConsulente() {
        window.makeFirstResponder(nil)
        let i = table.selectedRow
        guard i > 0, righe.indices.contains(i) else { mostra("Scegli la riga di una persona"); return }
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 280, height: 112))
        func etichetta(_ t: String, _ y: CGFloat) {
            let l = NSTextField(labelWithString: t)
            l.font = Style.font(12); l.textColor = Style.muted
            l.frame = NSRect(x: 0, y: y, width: 280, height: 16)
            v.addSubview(l)
        }
        etichetta("Codice fiscale", 94)
        let f = NSTextField(frame: NSRect(x: 0, y: 66, width: 280, height: 24))
        f.stringValue = righe[i].orario.cf ?? ""
        f.setAccessibilityLabel("Codice fiscale")
        v.addSubview(f)
        etichetta("Ritardi e uscite anticipate si scalano da", 32)
        let da = NSPopUpButton(frame: NSRect(x: -2, y: 2, width: 284, height: 26))
        da.addItems(withTitles: ["ROL", "Ex festività (non ha ancora ROL)"])
        da.selectItem(at: righe[i].orario.ritardi == "exfest" ? 1 : 0)
        da.setAccessibilityLabel("Ritardi e uscite anticipate si scalano da")
        v.addSubview(da)
        let a = NSAlert()
        a.messageText = righe[i].nome
        a.informativeText = "Dati per il consulente. Restano sui Mac abilitati e viaggiano cifrati."
        a.addButton(withTitle: "Va bene")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        a.window.initialFirstResponder = f
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let c = CodiceFiscale.pulito(f.stringValue)
        guard c.isEmpty || CodiceFiscale.valido(c) else { core.alert("Questo codice fiscale non torna: controlla lettere e cifre."); return }
        let ritardi: String? = da.indexOfSelectedItem == 1 ? "exfest" : nil
        modifica(i) { $0.cf = c.isEmpty ? nil : c; $0.ritardi = ritardi }
    }

    @objc private func societaScelta(_ p: SceltaSocieta) {
        guard let i = righe.firstIndex(where: { $0.id == p.persona }) else { return }
        let v = p.scelta
        DispatchQueue.main.async { [weak self] in self?.modifica(i) { $0.societa = v } }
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
        a.informativeText = "Da quel giorno ritardi, uscite anticipate e ore contate si ricalcolano. I giorni prima restano con l'orario che avevano. Un mese già convalidato che cambia va convalidato di nuovo."
        a.addButton(withTitle: "Salva")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let dal = DateText.iso.string(from: p.dateValue)
        let list = bozze.values.map { b -> OrarioPersona in
            var o = b
            o.dal = dal; o.deleted = nil; o.sig = nil
            if o.id != OrarioPersona.tutti { o.passo = nil } else { o.societa = nil; o.buono = nil; o.cf = nil; o.ritardi = nil; o.comeTutti = nil }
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
        case "nome": return Style.cella(r.nome, 14, medium: r.propria, color: bozza ? Style.accent : (r.propria ? Style.ink : Style.muted), tip: [r.propria ? nil : "Segue l'orario della prima riga", r.orario.cf].compactMap { $0 }.joined(separator: "\n"))
        case "ore": return Style.cella(Cartellino.oreTonde(r.orario.minutiSettimana), 13, medium: r.propria, color: colore, tip: "Ore a settimana, tolta la pausa")
        case "dal":
            return Style.cella(bozza ? "da salvare" : (r.orario.dal.isEmpty ? "" : DateText.display(r.orario.dal)), 13, color: bozza || r.orario.dal > oggi ? Style.accent : Style.muted,
                               tip: r.orario.by.isEmpty ? nil : "Scritto da " + r.orario.by)
        case "societa":
            guard r.id != OrarioPersona.tutti else { return nil }
            let p = SceltaSocieta(r.orario.societa, persona: r.id)
            p.target = self
            p.action = #selector(societaScelta(_:))
            return p
        case "buono":
            guard r.id != OrarioPersona.tutti else { return nil }
            let b = r.orario.buono ?? 0
            let c = CampoOrario(b == 0 ? "" : (b % 60 == 0 ? String(b / 60) : Orario.hhmm(b)), riga: row, persona: r.id, colonna: id, colore: Style.ink, segnaposto: "—", delegate: self)
            c.toolTip = "Ore di lavoro nel giorno da cui spetta il buono pasto. Vuoto: non spetta"
            return c
        case "pausa":
            let c = CampoOrario(r.orario.pausaScritta, riga: row, persona: r.id, colonna: id, colore: colore, segnaposto: "0", delegate: self)
            c.toolTip = "Pausa pranzo, che non si timbra: 13-14, 13-13:30, oppure solo i minuti (tolti oltre le 6 ore)"
            return c
        case "toll":
            return CampoOrario(String(r.orario.tolleranza), riga: row, persona: r.id, colonna: id, colore: colore, segnaposto: "0", delegate: self)
        default:
            let k = Int(id) ?? 0
            let c = CampoOrario(r.orario.giornoScritto(k), riga: row, persona: r.id, colonna: id, colore: colore, segnaposto: "—", delegate: self)
            c.toolTip = r.orario.giorno(k)?.breve
            return c
        }
    }

    func tableView(_ tableView: NSTableView, rowViewForRow row: Int) -> NSTableRowView? { return RigaView() }
}

/// Società che assume la persona: quella scelta qui vale più di quella indicata sul suo Mac.
final class SceltaSocieta: NSPopUpButton {
    let persona: String
    private static let voci: [(String?, String)] = [(nil, "Come sul suo Mac")] + AppCore.allTeams.filter { $0.id != "altro" }.map { (Optional($0.id), $0.title) }

    init(_ id: String?, persona: String) {
        self.persona = persona
        super.init(frame: .zero, pullsDown: false)
        for (k, v) in SceltaSocieta.voci.enumerated() { addItem(withTitle: v.1); if v.0 == id { selectItem(at: k) } }
        Style.flat(self, size: 12.5)
        colora(id == nil ? Style.faint : Style.ink)
        setAccessibilityLabel("Società")
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
    var scelta: String? { return SceltaSocieta.voci.indices.contains(indexOfSelectedItem) ? SceltaSocieta.voci[indexOfSelectedItem].0 : nil }

    private func colora(_ c: NSColor) {
        // il testo di un menu a comparsa senza cornice segue il titolo attribuito della voce scelta
        selectedItem?.attributedTitle = NSAttributedString(string: titleOfSelectedItem ?? "", attributes: [.font: Style.font(12.5), .foregroundColor: c])
    }
}

/// Un clic nella cella basta per scrivere, senza scegliere prima la riga.
final class TabellaOrari: PaperTable {
    override func validateProposedFirstResponder(_ responder: NSResponder, for event: NSEvent?) -> Bool {
        if responder is CampoOrario || responder is SceltaSocieta { return true }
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
        font = Style.font(s.count > 18 ? 10 : (colonna == "pausa" && s.count > 8 ? 11.5 : 12.5))   // "8:30-12:30 13:30-17:30" deve starci tutto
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
