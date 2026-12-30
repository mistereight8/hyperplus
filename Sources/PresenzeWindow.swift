import Cocoa

/// Gli accessi di CHI USA QUESTO MAC, solo del mese corrente: per oggi gli orari, per gli altri giorni solo
/// se ha timbrato entrata e uscita. Niente ore: il resoconto è solo sui Mac abilitati (ResocontoWindowController).
final class PresenzeWindowController: NSObject, NSWindowDelegate {
    static let shared = PresenzeWindowController()

    private var window: NSWindow!
    private let who = NSTextField(labelWithString: "")
    private let cifre = CifreView(frame: .zero)
    private let mese = MeseView(frame: .zero)
    private var month = Calendar.current.dateComponents([.year, .month], from: Date())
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
        let W: CGFloat = 540, H: CGFloat = 620
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable],
                         backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false   // la finestra resta viva dopo la chiusura: chi la tiene non punta a memoria liberata
        w.title = "I miei accessi"
        w.minSize = NSSize(width: 500, height: 520)
        w.delegate = self
        w.center()
        window = w
        Style.dress(w)

        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c
        _ = Style.intesta("I miei accessi", in: c, width: W - 48)

        who.frame = NSRect(x: 26, y: H - 86, width: W - 52, height: 18)
        who.font = Style.font(13)
        who.textColor = Style.muted
        who.autoresizingMask = [.width, .minYMargin]
        c.addSubview(who)

        cifre.right = false
        cifre.size = 38
        cifre.frame = NSRect(x: 28, y: H - 152, width: W - 56, height: 44)
        cifre.autoresizingMask = [.width, .minYMargin]
        c.addSubview(cifre)

        // solo il mese corrente: niente frecce per i mesi passati
        mese.frame = NSRect(x: 28, y: 24, width: W - 56, height: H - 24 - 176)
        mese.autoresizingMask = [.width, .height]
        c.addSubview(mese)
        w.restoreFrame("HyperplusPresenze")   // dopo i contenuti: così si ridimensionano con la finestra
    }

    func show() {
        month = Calendar.current.dateComponents([.year, .month], from: Date())
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    private func reload() {
        let nomeMese = Calendar.current.date(from: month).map { PresenzeWindowController.monthFmt.string(from: $0) } ?? ""
        who.stringValue = core.myName + ", " + nomeMese
        let prefix = String(format: "%04d-%02d", month.year ?? 2026, month.month ?? 1)
        let mine = SharedDB.shared.records("timbrature", deleted: false)
            .filter { SharedDB.val($0, "persona") == core.myId && SharedDB.val($0, "giorno").hasPrefix(prefix) }
        var giorni: [Int: MeseView.Giorno] = [:]
        for r in mine {
            guard let g = Int(SharedDB.val(r, "giorno").suffix(2)) else { continue }
            var x = giorni[g] ?? MeseView.Giorno(entrata: false, uscita: false)
            switch SharedDB.val(r, "kind") {
            case "entrata": x.entrata = true
            case "uscita": x.uscita = true
            default: break
            }
            giorni[g] = x
        }
        let t = core.todayTimes()
        cifre.cifre = [Cifra(valore: t.entrata ?? "—", sotto: "entrata\ndi oggi"), Cifra(valore: t.uscita ?? "—", sotto: "uscita\ndi oggi"),
                       Cifra(valore: String(giorni.count), sotto: (giorni.count == 1 ? "giorno" : "giorni") + "\ncon accessi")]
        mese.mese = month
        mese.oggi = Calendar.current.component(.day, from: Date())
        mese.giorni = giorni
    }
}

/// Orario unico di prima della tabella Orari, impostato su questo Mac: vale finché non se ne scrive uno per tutti (vedi OrarioPersona.diPrima).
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
    static func count(_ raw: Int, tolleranza: Int, passo: Int) -> Int {
        guard raw > tolleranza, raw > 0 else { return 0 }
        let p = max(1, passo)
        return (raw + p - 1) / p * p
    }
}

/// Resoconto accessi: solo sui Mac abilitati con la password. Una persona alla volta; tutte insieme solo nel file per Excel.
final class ResocontoWindowController: NSObject, NSWindowDelegate, NSTableViewDataSource, NSTableViewDelegate, NSMenuDelegate {
    typealias Row = RigaAccessi
    static let shared = ResocontoWindowController()

    private var window: NSWindow!
    private let table = PaperTable()
    private let nomi = NSScrollView(frame: .zero)
    private let titolo = NSTextField(labelWithString: "")
    private let sotto = NSTextField(labelWithString: "")
    private let monthLabel = NSTextField(labelWithString: "")
    private let cifre = CifreView(frame: .zero)
    private let empty = EmptyNote(.calendar, "Nessun accesso in questo mese")
    private let stato = NSTextField(labelWithString: "")
    private let convalida = PaperButton("Convalida il mese", primary: true)
    private let togli = PaperButton("Togli la convalida")
    private var asse = AsseOre()
    /// Da dove vengono i dati. Le prove ne mettono di inventati: quelli veri restano cifrati e si leggono solo su un Mac abilitato.
    var fonte: () -> (accessi: [Punch], assenze: [Absence], chiusure: [Closure], orari: Regole) = {
        (PresenzeAdmin.shared.all, Array(Assenze.shared.all.values), Assenze.shared.activeClosures, Orari.shared.regole)
    }
    var convalide: () -> [String: Convalida] = { Orari.shared.convalide }
    private var month = Calendar.current.dateComponents([.year, .month], from: Date())
    private var tutte: [Row] = []       // il mese di tutti
    private var rows: [Row] = []        // il mese della persona scelta
    private var scelta: String?
    private var regole = Regole()
    private var core: AppCore { return AppCore.shared }
    private static let lato: CGFloat = 236

    override init() {
        super.init()
        build()
        NotificationCenter.default.addObserver(self, selector: #selector(dataChanged), name: .presenzeChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(dataChanged), name: .assenzeChanged, object: nil)
    }

    private func build() {
        let W: CGFloat = 1280, H: CGFloat = 740, L = ResocontoWindowController.lato
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                         backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false   // la finestra resta viva dopo la chiusura: chi la tiene non punta a memoria liberata
        w.title = "Resoconto accessi"
        w.minSize = NSSize(width: 1080, height: 480)
        w.delegate = self
        w.center()
        window = w
        Style.dress(w)

        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c

        // colonna nera: chi, e quello che vale per tutti
        let col = HTSidebarView(frame: NSRect(x: 0, y: 0, width: L, height: H))
        col.autoresizingMask = [.height, .maxXMargin]
        c.addSubview(col)
        let testa = NSTextField(labelWithString: "")
        testa.attributedStringValue = Style.title("Accessi", size: 22, color: Style.sideInk)
        testa.frame = NSRect(x: 18, y: H - 76, width: L - 30, height: 30)
        testa.autoresizingMask = [.minYMargin]
        col.addSubview(testa)
        nomi.frame = NSRect(x: 0, y: 156, width: L, height: H - 156 - 88)
        nomi.autoresizingMask = [.height]
        nomi.hasVerticalScroller = true
        nomi.autohidesScrollers = true
        nomi.drawsBackground = false
        nomi.borderType = .noBorder
        nomi.onDark()
        nomi.documentView = ColonnaNomi(frame: NSRect(x: 0, y: 0, width: L, height: 10))
        col.addSubview(nomi)
        let filo = InkRule(frame: NSRect(x: 0, y: 150, width: L, height: 1))
        filo.side = true
        filo.autoresizingMask = [.maxYMargin]
        col.addSubview(filo)
        var y: CGFloat = 116
        for (t, action) in [("Orari di ciascuno…", { OrariWindowController.shared.show() }), ("Ferie, permessi e malattie…", { RichiesteWindowController.shared.show() }),
                            ("Chiusure collettive…", { ChiusureWindowController.shared.show() }), ("Excel per il consulente…", { [weak self] in self?.exportCSV() })] as [(String, () -> Void)] {
            let b = TextButton(t, size: 12.5, frame: NSRect(x: 18, y: y, width: L - 30, height: 22))
            b.onDark = true
            b.autoresizingMask = [.maxYMargin]
            b.onClick = action
            col.addSubview(b)
            y -= 32
        }

        // testata: la persona, il suo orario, i conti del mese
        let x0 = L + 26
        titolo.frame = NSRect(x: x0, y: H - 76, width: 400, height: 42)
        titolo.lineBreakMode = .byTruncatingTail
        titolo.autoresizingMask = [.minYMargin]
        c.addSubview(titolo)
        sotto.frame = NSRect(x: x0 + 2, y: H - 97, width: 640, height: 17)
        sotto.font = Style.font(12.5)
        sotto.textColor = Style.muted
        sotto.lineBreakMode = .byTruncatingTail
        sotto.autoresizingMask = [.minYMargin]
        c.addSubview(sotto)
        cifre.size = 42
        cifre.frame = NSRect(x: x0 + 400, y: H - 84, width: W - x0 - 400 - 28, height: 50)
        cifre.autoresizingMask = [.width, .minYMargin]
        c.addSubview(cifre)

        let prev = TextButton("‹", size: 20, frame: NSRect(x: x0 + 2, y: H - 134, width: 20, height: 24))
        prev.autoresizingMask = [.minYMargin]
        prev.setAccessibilityHelp("Mese precedente")
        prev.onClick = { [weak self] in self?.step(-1) }
        c.addSubview(prev)
        monthLabel.frame = NSRect(x: x0 + 24, y: H - 131, width: 124, height: 18)
        monthLabel.font = Style.font(13, medium: true)
        monthLabel.textColor = Style.ink
        monthLabel.alignment = .center
        monthLabel.autoresizingMask = [.minYMargin]
        c.addSubview(monthLabel)
        let next = TextButton("›", size: 20, frame: NSRect(x: x0 + 156, y: H - 134, width: 20, height: 24))
        next.autoresizingMask = [.minYMargin]
        next.setAccessibilityHelp("Mese successivo")
        next.onClick = { [weak self] in self?.step(1) }
        c.addSubview(next)
        var x = W - 28
        for (t, action) in [("+ Timbratura dimenticata…", { [weak self] in self?.addForgotten() }),
                            ("+ Smart working, ferie, ROL…", { [weak self] in self?.segna() })] as [(String, () -> Void)] {
            let width = ceil(Style.label(t, size: 12, spacing: 0.2, medium: true).size().width) + 8
            x -= width
            let b = TextButton(t, size: 12, frame: NSRect(x: x, y: H - 132, width: width, height: 20))
            b.autoresizingMask = [.minXMargin, .minYMargin]
            b.onClick = action
            c.addSubview(b)
            x -= 22
        }

        let scroll = NSScrollView(frame: NSRect(x: L + 18, y: 56, width: W - L - 18, height: H - 56 - 146))
        Style.tavola(table, in: scroll, [("day", "Giorno", 60), ("giornata", "Giornata", 218), ("in", "Entrata", 50), ("out", "Uscita", 50),
                                        ("prev", "Previste", 54), ("h", "Fatte", 48), ("saldo", "Saldo", 52), ("rit", "Ritardo", 52), ("ant", "Usc. ant.", 54),
                                        ("ass", "Giustificativo", 130), ("note", "Note", 96)], riga: 32)
        table.allowsMultipleSelection = true
        table.dataSource = self
        table.delegate = self
        table.target = self
        table.doubleAction = #selector(doppio)
        let menu = NSMenu()
        menu.delegate = self
        table.menu = menu
        c.addSubview(scroll)
        empty.cover(scroll)

        // piede: la convalida
        let line = RuleView(frame: NSRect(x: L, y: 55, width: W - L, height: 1))
        line.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(line)
        convalida.frame = NSRect(x: W - 28 - 190, y: 13, width: 190, height: 28)
        convalida.autoresizingMask = [.minXMargin, .maxYMargin]
        convalida.onPress = { [weak self] in self?.convalidaMese() }
        c.addSubview(convalida)
        togli.frame = convalida.frame
        togli.autoresizingMask = [.minXMargin, .maxYMargin]
        togli.onPress = { [weak self] in self?.togliConvalida() }
        c.addSubview(togli)
        stato.frame = NSRect(x: x0 + 2, y: 18, width: W - x0 - 2 - 240, height: 18)
        stato.font = Style.font(12.5)
        stato.lineBreakMode = .byTruncatingTail
        stato.autoresizingMask = [.width, .maxYMargin]
        c.addSubview(stato)
        w.restoreFrame("HyperplusResoconto2")   // dopo i contenuti: così si ridimensionano con la finestra
    }

    func show() {
        guard PresenzeAdmin.shared.isAdmin else { return }
        apri()
    }

    /// Senza controllo: la usano show() e le prove. Su un Mac non abilitato non c'è niente da mostrare.
    func apri(persona: String? = nil) {
        if let p = persona { scelta = p }
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    @objc private func dataChanged() {
        guard window.isVisible else { return }
        if !PresenzeAdmin.shared.isAdmin { window.orderOut(nil); return }
        reload()
    }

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

    static func when(_ ts: String) -> String {
        guard let d = DateText.isoStamp.date(from: ts) else { return ts }
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "d/M 'alle' HH:mm"
        return f.string(from: d)
    }

    private struct Persona { var id: String; var nome: String; var societa: String; var esterno: Bool; var daChiarire: Int; var convalidata: Bool }

    private func reload() {
        if let d = Calendar.current.date(from: month) {
            monthLabel.stringValue = PresenzeWindowController.monthFmt.string(from: d).capitalized
        }
        let dati = fonte(), pre = monthPrefix()
        regole = dati.orari
        tutte = Cartellino.rows(dati.accessi, monthPrefix: pre, absences: dati.assenze, closures: dati.chiusure, regole: regole)
        // le persone del mese: i dipendenti società per società, poi gli esterni
        let per = Dictionary(grouping: tutte, by: { $0.persona })
        let fatte = convalide()
        let persone = per.map { (id, r) -> Persona in
            let v = fatte[id + "|" + pre]
            return Persona(id: id, nome: r.last?.nome ?? "?", societa: r.max { $0.day < $1.day }?.societa ?? "", esterno: r.allSatisfy { $0.collab }, daChiarire: r.filter { $0.daChiarire }.count,
                           convalidata: v != nil && v?.deleted != true && v?.impronta == Cartellino.impronta(r))
        }.sorted {
            if $0.esterno != $1.esterno { return !$0.esterno }
            if !$0.esterno, $0.societa != $1.societa { return $0.societa < $1.societa }
            if $0.nome != $1.nome { return $0.nome.localizedCaseInsensitiveCompare($1.nome) == .orderedAscending }
            return $0.id < $1.id
        }
        if scelta == nil || !persone.contains(where: { $0.id == scelta }) { scelta = persone.first?.id }
        disponi(persone)

        rows = scelta.map { Cartellino.mese(tutte, persona: $0, monthPrefix: pre, regole: regole) } ?? []
        let io = persone.first { $0.id == scelta }
        titolo.attributedStringValue = Style.title(io?.nome ?? "Nessuno", size: 32)
        empty.isHidden = !rows.isEmpty
        let t = Cartellino.totali(rows)
        if let p = io, !p.esterno {
            let g = min(pre + "-28", DateText.iso.string(from: Date()))
            let s = regole.scheda(p.id, max(g, pre + "-01"))
            sotto.stringValue = s.descrizione + ", " + Cartellino.oreTonde(s.minutiSettimana) + " ore a settimana" + (regole.propria(p.id, max(g, pre + "-01")) == nil ? " (orario di tutti)" : "")
                + (t.buoni > 0 ? ". Buoni pasto: \(t.buoni)" + (t.buoniSmart > 0 ? ", \(t.buoniSmart) in smart working" : "") : "")
            var c = [Cifra(valore: Cartellino.ore(t.fatte), sotto: "ore fatte\nsu " + Cartellino.ore(t.previste)),
                     Cifra(valore: Cartellino.ore(t.mancano), sotto: "ore che\nmancano", viva: t.mancano > 0)]
            if t.piu > 0 { c.append(Cifra(valore: Cartellino.ore(t.piu), sotto: "ore in più,\na parte")) }
            if t.ritardi + t.anticipate > 0 { c.append(Cifra(valore: String(t.ritardi + t.anticipate), sotto: "minuti da\ngiustificare", viva: true)) }
            if t.daChiarire > 0 { c.append(Cifra(valore: String(t.daChiarire), sotto: t.daChiarire == 1 ? "giorno da\nchiarire" : "giorni da\nchiarire", viva: true)) }
            cifre.size = c.count > 4 ? 34 : 46
            cifre.cifre = c
        } else {
            sotto.stringValue = io == nil ? "" : "Collaboratore esterno: solo le ore, niente orario né ritardi"
            cifre.size = 46
            cifre.cifre = io == nil ? [] : [Cifra(valore: String(rows.count), sotto: rows.count == 1 ? "giorno\nin studio" : "giorni\nin studio"),
                                            Cifra(valore: Cartellino.ore(t.fatte), sotto: "ore\nin studio")]
        }
        asse = AsseOre(rows)
        if let testa = table.tableColumns.first(where: { $0.identifier.rawValue == "giornata" })?.headerCell as? GiornataTesta, testa.asse != asse {
            testa.asse = asse
            table.headerView?.needsDisplay = true
        }
        mostraConvalida(t)
        table.reloadData()
    }

    /// Riempie la colonna nera con le persone.
    private func disponi(_ persone: [Persona]) {
        guard let doc = nomi.documentView else { return }
        doc.subviews.forEach { $0.removeFromSuperview() }
        let L = ResocontoWindowController.lato
        var y: CGFloat = 0
        var gruppo: String?
        for p in persone {
            let g = p.esterno ? "Esterni" : (p.societa.isEmpty ? "Dipendenti" : p.societa)
            if gruppo != g {
                let s = SidebarRow(kind: .section(g), frame: NSRect(x: 0, y: y, width: L, height: gruppo == nil ? 26 : 38))
                doc.addSubview(s)
                y += s.frame.height
                gruppo = g
            }
            let r = PersonaRow(p.nome, id: p.id, daChiarire: p.daChiarire, convalidata: p.convalidata, frame: NSRect(x: 0, y: y, width: L, height: 38))
            r.scelta = p.id == scelta
            r.onClick = { [weak self] in
                guard let self = self, self.scelta != p.id else { return }
                self.scelta = p.id
                self.table.deselectAll(nil)
                self.reload()
            }
            doc.addSubview(r)
            y += 38
        }
        doc.setFrameSize(NSSize(width: L, height: max(y, nomi.contentSize.height)))
    }

    // MARK: - Convalida

    private var meseFinito: Bool { return monthPrefix() < String(DateText.iso.string(from: Date()).prefix(7)) }
    private var convalidaMia: Convalida? {
        guard let p = scelta, let v = convalide()[p + "|" + monthPrefix()], v.deleted != true else { return nil }
        return v
    }

    private func mostraConvalida(_ t: Cartellino.Totali) {
        convalida.isHidden = rows.isEmpty
        togli.isHidden = true
        convalida.isEnabled = true
        convalida.title = "Convalida il mese"
        stato.textColor = Style.muted
        if rows.isEmpty { stato.stringValue = ""; return }
        if let v = convalidaMia {
            let chi = "Convalidato da " + v.by + " il " + ResocontoWindowController.when(v.at)
            if v.impronta == Cartellino.impronta(rows) {
                stato.stringValue = chi
                convalida.isHidden = true
                togli.isHidden = false
                return
            }
            stato.stringValue = chi + ", ma da allora qualcosa è cambiato: va convalidato di nuovo"
            stato.textColor = Style.accent
            convalida.title = "Convalida di nuovo"
        }
        if t.daChiarire > 0 {
            stato.stringValue = t.daChiarire == 1 ? "C'è un giorno da chiarire prima di convalidare" : "Ci sono \(t.daChiarire) giorni da chiarire prima di convalidare"
            stato.textColor = Style.accent
            convalida.isEnabled = false
        } else if !meseFinito {
            stato.stringValue = "Il mese si convalida quando è finito"
            convalida.isEnabled = false
        } else if convalidaMia == nil {
            stato.stringValue = "Tutti i giorni sono spiegati: il mese si può convalidare"
        }
    }

    private func convalidaMese() {
        guard let p = scelta, meseFinito, !rows.contains(where: { $0.daChiarire }) else { return }
        if Orari.shared.convalida(p, monthPrefix(), impronta: Cartellino.impronta(rows), by: core.myName) { core.sendOrariToAdmins() }
    }

    private func togliConvalida() {
        guard let p = scelta else { return }
        if Orari.shared.convalida(p, monthPrefix(), impronta: "", by: core.myName, togli: true) { core.sendOrariToAdmins() }
    }

    // MARK: - Tabella

    static func hm(_ minutes: Int) -> String {
        if minutes <= 0 { return "—" }
        return "\(minutes / 60)h \(String(format: "%02d", minutes % 60))m"
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        guard row < rows.count else { return nil }
        let r = rows[row]
        let id = tableColumn?.identifier.rawValue ?? ""
        if id == "giornata" { return GiornataView(r, asse) }
        let oggi = DateText.iso.string(from: Date())
        let libero = r.vuoto && (r.orario == nil || !r.assenza.isEmpty), futuro = r.vuoto && r.day > oggi
        let conAccessi = !r.ids.isEmpty
        var text = "", color = Style.ink, medium = false, tip: String?
        switch id {
        case "day":
            text = DateText.isoStamp.date(from: r.day + "T00:00:00").map { PresenzeWindowController.dayFmt.string(from: $0).capitalized } ?? r.day
            medium = r.day == oggi || r.daChiarire
            color = r.daChiarire ? Style.accent : (libero || futuro ? Style.faint : Style.ink)
        case "in", "out":
            let v = id == "in" ? r.entrata : r.uscita
            text = v.isEmpty ? (conAccessi ? "—" : "") : v
            if v.isEmpty, r.daChiarire { color = Style.accent }
        case "prev":
            if let p = r.previste, p > 0 { text = Cartellino.ore(p) } else if r.vuoto, !libero, let g = r.orario { text = Cartellino.ore(g.previste()) }
            color = Style.muted
        case "h": text = r.minutes.map { Cartellino.ore($0) } ?? ""; medium = true
        case "saldo":
            text = r.saldo.map { Cartellino.segno($0) } ?? ""
            color = (r.saldo ?? 0) < 0 ? Style.accent : Style.muted
        case "rit": text = (r.ritardo ?? 0) > 0 ? "\(r.ritardo ?? 0) min" : ""; color = Style.accent; medium = true
        case "ant": text = (r.anticipata ?? 0) > 0 ? "\(r.anticipata ?? 0) min" : ""; color = Style.accent; medium = true
        case "ass":
            text = r.daChiarire && r.assenza.isEmpty ? "da chiarire" : r.assenza
            medium = r.daChiarire
            color = r.daChiarire ? Style.accent : (r.vuoto ? Style.faint : Style.muted)
            tip = r.assenza.isEmpty ? nil : r.assenza
        default: text = r.note; color = r.daChiarire ? Style.accent : Style.muted; tip = r.note.isEmpty ? nil : r.note
        }
        return Style.cella(text, 13, medium: medium, color: color, tip: tip)
    }

    func tableView(_ tableView: NSTableView, rowViewForRow row: Int) -> NSTableRowView? { return RigaView() }

    private var selezionate: [Row] { return table.selectedRowIndexes.filter { $0 < rows.count }.map { rows[$0] } }

    /// Doppio clic: su una timbratura mancante la aggiunge, altrimenti apre "Segna".
    @objc private func doppio() {
        guard table.clickedRow >= 0, table.clickedRow < rows.count else { return }
        let r = rows[table.clickedRow]
        if r.daChiarire, r.ids.isEmpty == false { addForgotten() } else if !r.collab { segna() }
    }

    private func segna() {
        guard let p = scelta, let una = rows.last else { return }
        let sel = selezionate
        let oggi = DateText.iso.string(from: Date())
        let dal = sel.first?.day ?? rows.first { $0.daChiarire && $0.ids.isEmpty }?.day ?? oggi
        AssenzeDialogs.segna(persona: p, nome: una.nome, team: core.resocontoPeople().first { $0.id == p }?.team ?? "", ruolo: una.collab ? "collaboratore" : nil,
                             dal: dal, al: sel.last?.day ?? dal, orario: regole.orario(p, dal))
    }

    // MARK: - Eliminazione (solo da qui, cioè da un Mac abilitato)

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        let clicked = table.clickedRow
        if clicked >= 0 && !table.selectedRowIndexes.contains(clicked) {
            table.selectRowIndexes(IndexSet(integer: clicked), byExtendingSelection: false)
        }
        func voce(_ t: String, _ sel: Selector) { let i = NSMenuItem(title: t, action: sel, keyEquivalent: ""); i.target = self; menu.addItem(i) }
        let sel = selezionate
        if !sel.isEmpty {
            voce("Segna smart working, ferie, ROL, malattia…", #selector(segnaMenu))
            if sel.count == 1 { voce("Aggiungi una timbratura dimenticata…", #selector(timbraMenu)) }
            if sel.contains(where: { ($0.ritardo ?? 0) + ($0.anticipata ?? 0) > 0 }) { voce("Copri ritardo e uscita anticipata con ROL…", #selector(copriConRol)) }
            let n = Set(sel.flatMap { $0.assenze }).count
            if n > 0 { voce(n == 1 ? "Togli il giustificativo…" : "Togli \(n) giustificativi…", #selector(togliGiustificativi)) }
            let k = sel.filter { !$0.ids.isEmpty }.count
            if k > 0 { voce(k == 1 ? "Elimina gli accessi di questo giorno…" : "Elimina gli accessi di \(k) giorni…", #selector(deleteSelected)) }
            menu.addItem(.separator())
        }
        if rows.contains(where: { !$0.ids.isEmpty }) { voce("Elimina tutti gli accessi del mese…", #selector(deleteShown)) }
    }

    @objc private func segnaMenu() { segna() }
    @objc private func timbraMenu() { addForgotten() }

    /// Il ritardo e l'uscita anticipata diventano ore di ROL, al minuto.
    @objc private func copriConRol() {
        var pezzi: [(RigaAccessi, Int, Int)] = []
        for r in selezionate {
            guard let o = r.orario else { continue }
            if (r.ritardo ?? 0) > 0, let e = Orario.parse(r.entrata), e > o.da { pezzi.append((r, o.da, e)) }
            if (r.anticipata ?? 0) > 0, let u = Orario.parse(r.uscita), u < o.a { pezzi.append((r, u, o.a)) }
        }
        guard let p = scelta, let una = rows.last, !pezzi.isEmpty else { return }
        let tot = pezzi.reduce(0) { t, x in
            var pausa: [(Int, Int)] = []
            if let p0 = x.0.orario?.pDa, let p1 = x.0.orario?.pA { pausa = [(p0, p1)] }
            return t + GiornoOrario.misura((x.1, x.2), senza: pausa)
        }
        let a = NSAlert()
        a.messageText = "Coprire \(tot) minuti con ROL?"
        a.informativeText = pezzi.map { DateText.display($0.0.day) + "  " + Orario.hhmm($0.1) + "–" + Orario.hhmm($0.2) }.joined(separator: "\n") + "\n\nSi scalano dai ROL di " + una.nome + ", che lo vede tra le sue richieste."
        a.addButton(withTitle: "Copri con ROL")
        a.addButton(withTitle: "Annulla")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let team = core.resocontoPeople().first { $0.id == p }?.team ?? ""
        for x in pezzi {
            core.segnaAssenza(persona: p, nome: una.nome, team: team, ruolo: nil, tipo: "permesso", dal: x.0.day, al: x.0.day,
                              oraDa: Orario.hhmm(x.1), oraA: Orario.hhmm(x.2), motivo: nil, causale: "rol")
        }
    }

    @objc private func togliGiustificativi() {
        let ids = Array(Set(selezionate.flatMap { $0.assenze }))
        let list = fonte().assenze.filter { ids.contains($0.id) }
        guard !list.isEmpty else { return }
        let a = NSAlert()
        a.messageText = list.count == 1 ? "Togliere «" + list[0].titolo + "»?" : "Togliere \(list.count) giustificativi?"
        a.informativeText = list.map { $0.titolo + " " + $0.periodText }.joined(separator: "\n") + "\n\nSi toglie per tutto il periodo indicato. La persona lo vede."
        a.addButton(withTitle: "Togli")
        a.addButton(withTitle: "Annulla")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        for x in list { core.decideAbsence(x.id, stato: nil, deleted: true, nota: nil) }
    }

    @objc private func deleteSelected() {
        let sel = selezionate.filter { !$0.ids.isEmpty }
        guard !sel.isEmpty else { return }
        confirmDelete(sel, what: sel.count == 1 ? "gli accessi di " + sel[0].nome + " del " + DateText.display(sel[0].day)
                                                : "gli accessi di \(sel.count) giorni di " + sel[0].nome)
    }

    @objc private func deleteShown() {
        confirmDelete(rows.filter { !$0.ids.isEmpty }, what: "tutti gli accessi di " + (rows.last?.nome ?? "") + " di " + monthLabel.stringValue)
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

    /// Aggiunge una timbratura dimenticata alla persona scelta. Propone il giorno selezionato e quello che manca.
    private func addForgotten() {
        guard let id = scelta, let una = rows.last else { return }
        let r = selezionate.first ?? rows.first { $0.daChiarire && !$0.ids.isEmpty }
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 300, height: 64))
        let kind = Schede(["Entrata", "Uscita"], frame: NSRect(x: 0, y: 36, width: 200, height: 26))
        kind.selectedSegment = r.map { $0.entrata.isEmpty ? 0 : 1 } ?? 1
        v.addSubview(kind)
        let when = NSDatePicker(frame: NSRect(x: 0, y: 2, width: 220, height: 26))
        when.datePickerStyle = .textFieldAndStepper
        when.datePickerElements = [.yearMonthDay, .hourMinute]
        when.locale = Locale(identifier: "it_IT")
        when.maxDate = Date()
        let giorno = r?.day ?? DateText.iso.string(from: Date().addingTimeInterval(-86400))
        let o = regole.orario(id, giorno)
        let m = kind.selectedSegment == 0 ? (o?.da ?? 540) : (o?.a ?? 1080)
        when.dateValue = min(DateText.isoStamp.date(from: giorno + "T" + Orario.hhmm(m) + ":00") ?? Date(), Date())
        v.addSubview(when)

        let a = NSAlert()
        a.messageText = "Timbratura dimenticata di " + una.nome
        a.informativeText = "Viene aggiunta al resoconto marcata come inserita a mano da te. Le timbrature originali non cambiano."
        a.addButton(withTitle: "Aggiungi")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let k: AppCore.Timbro = kind.selectedSegment == 0 ? .entrata : .uscita
        let date = min(when.dateValue, Date())
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE d MMMM 'alle' HH:mm"
        let c = NSAlert()
        c.messageText = "Aggiungere " + (k == .entrata ? "l'entrata" : "l'uscita") + " di " + una.nome + "?"
        c.informativeText = f.string(from: date).capitalized + ". Non si potrà modificare."
        c.addButton(withTitle: "Aggiungi")
        c.addButton(withTitle: "Annulla")
        guard c.runModal() == .alertFirstButtonReturn else { return }
        core.addForgottenPunch(persona: id, nome: una.nome, team: core.resocontoPeople().first { $0.id == id }?.team ?? "", kind: k, at: date)
    }

    // MARK: - Excel

    /// CSV per Excel: un file per ogni società, perché sono datori di lavoro diversi; oppure una sola, o tutte insieme.
    private func exportCSV() {
        guard !tutte.isEmpty else { core.alert("In questo mese non c'è niente da esportare."); return }
        let societa = Array(Set(tutte.map { $0.societa })).sorted()
        let p = NSSavePanel()
        p.allowedFileTypes = ["csv"]
        p.nameFieldStringValue = "Accessi " + monthPrefix() + ".csv"
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 380, height: 40))
        let l = NSTextField(labelWithString: "Esporta")
        l.font = Style.font(12); l.frame = NSRect(x: 12, y: 11, width: 60, height: 18); v.addSubview(l)
        let quali = NSPopUpButton(frame: NSRect(x: 72, y: 7, width: 296, height: 26), pullsDown: false)
        if societa.count > 1 { quali.addItem(withTitle: "Un file per società (\(societa.count) file)") }
        quali.addItem(withTitle: societa.count > 1 ? "Tutte insieme in un file" : societa[0])
        if societa.count > 1 { for x in societa { quali.addItem(withTitle: "Solo " + x) } }
        v.addSubview(quali)
        p.accessoryView = v
        p.beginSheetModal(for: window) { [weak self] resp in
            guard let self = self, resp == .OK, let u = p.url else { return }
            let i = quali.indexOfSelectedItem
            var file: [(URL, String?)] = [(u, nil)]
            let base = u.deletingPathExtension(), dove = base.deletingLastPathComponent()
            if societa.count > 1, i == 0 {
                file = societa.map { (dove.appendingPathComponent(base.lastPathComponent + " " + ResocontoWindowController.nomeFile($0) + ".csv"), $0) }
            } else if societa.count > 1, i > 1 { file = [(u, societa[i - 2])] }
            // per ogni società due file: il foglio mensile come il cedolino e il dettaglio giorno per giorno
            let tutti = file.map { f -> (foglio: URL, dettaglio: URL, societa: String?) in
                (dove.appendingPathComponent("Foglio " + f.0.lastPathComponent), f.0, f.1)
            }
            let gia = tutti.flatMap { [$0.foglio, $0.dettaglio] }.filter { $0 != u && FileManager.default.fileExists(atPath: $0.path) }
            DispatchQueue.main.async { self.salvaCSV(tutti, gia: gia.map { $0.lastPathComponent }) }
        }
    }

    private func salvaCSV(_ file: [(foglio: URL, dettaglio: URL, societa: String?)], gia: [String]) {
        if !gia.isEmpty {
            let a = NSAlert()
            a.messageText = gia.count == 1 ? "Sostituire il file che c'è già?" : "Sostituire i \(gia.count) file che ci sono già?"
            a.informativeText = gia.joined(separator: "\n")
            a.addButton(withTitle: "Sostituisci")
            a.addButton(withTitle: "Annulla")
            guard a.runModal() == .alertFirstButtonReturn else { return }
        }
        for f in file {
            let righe = f.societa == nil ? tutte : tutte.filter { $0.societa == f.societa }
            let testi = [(f.foglio, Foglio.csv(tutte, mese: monthPrefix(), regole: regole, convalide: convalide(), societa: f.societa)),
                         (f.dettaglio, ResocontoWindowController.csv(righe, mese: monthPrefix(), regole: regole, convalide: convalide(), societa: f.societa, intero: tutte))]
            for (u, t) in testi {
                do { try t.data(using: .utf8)?.write(to: u, options: .atomic) }
                catch { core.alert("Non riesco a salvare «" + u.lastPathComponent + "»."); return }
            }
        }
    }

    /// Nome di una società come pezzo di nome di file: solo lettere, cifre e spazi.
    static func nomeFile(_ s: String) -> String {
        let t = String(s.map { $0.isLetter || $0.isNumber ? $0 : " " })
        return t.split(separator: " ").joined(separator: " ")
    }

    static func esc(_ s0: String) -> String {
        // testo che inizia con = + - @ non diventa una formula in Excel
        let s = s0.first.map { "=+-@".contains($0) } == true ? "'" + s0 : s0
        return s.contains(";") || s.contains("\"") || s.contains("\n") || s.contains("\r")
            ? "\"" + s.replacingOccurrences(of: "\"", with: "\"\"") + "\"" : s
    }

    /// Le colonne di prima restano al loro posto; quelle nuove (previste, mancano, in più, orario, buono pasto) sono in fondo.
    static func csv(_ rows: [Row], mese: String, regole: Regole, convalide: [String: Convalida], societa: String? = nil, intero: [Row]? = nil) -> String {
        func n(_ v: Int?) -> String { return (v ?? 0) > 0 ? String(v ?? 0) : "" }
        let g = regole.diTutti(mese + "-28"), passo = regole.passo(mese + "-28")
        var out = societa.map { [esc($0 + ", accessi " + mese)] } ?? []
        out += [esc("Orario di tutti: " + g.descrizione + "; tolleranza \(g.tolleranza) min; "
                       + (passo > 1 ? "ritardi arrotondati a \(passo) min" : "ritardi in minuti effettivi") + "; chi ha un orario suo lo ha nella colonna Orario"), ""]

        func section(_ list0: [Row], ritardi: Bool) {
            // righe raggruppate per persona (id), nell'ordine in cui compaiono: omonimi o righe non contigue
            // non spezzano né mescolano i totali (punto 42)
            var order: [String] = []
            var byId: [String: [Row]] = [:]
            for r in list0 { if byId[r.persona] == nil { order.append(r.persona) }; byId[r.persona, default: []].append(r) }
            out.append(ritardi ? "Società;Persona;Giorno;Entrata;Uscita;Ore;Minuti;Ritardo (min);Uscita anticipata (min);Da giustificare (min);Assenza;Permesso (min);Note;Previste (min);Mancano (min);In più, a parte (min);Orario;Buono pasto;Codice fiscale"
                               : "Persona;Giorno;Entrata;Uscita;Ore;Minuti;Assenza;Note")
            for id in order {
                let list = (byId[id] ?? []).sorted { $0.day < $1.day }
                var sumP = 0
                var gg: [String: Int] = [:]
                for r in list {
                    sumP += r.permesso ?? 0
                    for k in r.giorniTipi { gg[k, default: 0] += 1 }   // ogni causale conta (le sovrapposizioni sono segnalate nelle note)
                    let h = hm(r.minutes ?? 0), m = r.minutes.map { String($0) } ?? ""
                    if ritardi {
                        let g = (r.ritardo ?? 0) + (r.anticipata ?? 0)
                        let nota = r.daChiarire ? "DA CHIARIRE" + (r.note.isEmpty ? "" : ": " + r.note) : r.note
                        out.append([esc(r.team), esc(r.nome), DateText.display(r.day), r.entrata, r.uscita, h, m,
                                    n(r.ritardo), n(r.anticipata), g > 0 ? String(g) : "", esc(r.assenza), n(r.permesso), esc(nota),
                                    r.previste.map { String($0) } ?? "", n(r.saldo.map { -$0 }), n(r.saldo), r.orario?.breve ?? "", r.buono ? "1" : "", regole.codiceFiscale(r.persona)].joined(separator: ";"))
                    } else {
                        out.append([esc(r.nome), DateText.display(r.day), r.entrata, r.uscita, h, m, esc(r.assenza), esc(r.note)].joined(separator: ";"))
                    }
                }
                let t = Cartellino.totali(list), nome = list.last?.nome ?? ""
                let days = ["Ferie", "Malattia", "Smart working", "Festività", "Chiusura", "Assenza"].compactMap { k in gg[k].map { k + " \($0) gg" } }.joined(separator: ", ")
                let v = convalide[id + "|" + mese]
                // la convalida riguarda il mese intero della persona, anche se ha cambiato società a metà
                let suo = intero?.filter { $0.persona == id } ?? list
                let nota = v != nil && v?.deleted != true && v?.impronta == Cartellino.impronta(suo) ? "convalidato da " + (v?.by ?? "")
                    : "non convalidato" + (t.daChiarire > 0 ? ", \(t.daChiarire) da chiarire" : "")
                if ritardi {
                    out.append(";" + esc("Totale " + nome) + ";;;;" + hm(t.fatte) + ";\(t.fatte);\(t.ritardi);\(t.anticipate);\(t.ritardi + t.anticipate);"
                               + esc(days) + ";" + n(sumP) + ";" + esc(nota) + ";\(t.previste);" + n(t.mancano) + ";" + n(t.piu) + ";;" + (t.buoni > 0 ? String(t.buoni) : "") + ";" + regole.codiceFiscale(id))
                } else {
                    out.append(esc("Totale " + nome) + ";;;;" + hm(t.fatte) + ";\(t.fatte);" + esc(days) + ";")
                }
                out.append("")
            }
        }
        let dip = rows.filter { !$0.collab }, ext = rows.filter { $0.collab }
        if !dip.isEmpty {
            out.append("DIPENDENTI")
            section(dip, ritardi: true)
        }
        if !ext.isEmpty {
            out.append("COLLABORATORI ESTERNI")
            section(ext, ritardi: false)
        }
        return "\u{FEFF}" + out.joined(separator: "\r\n") + "\r\n"
    }
}

/// Contenitore dei nomi nella colonna nera: si riempie dall'alto.
final class ColonnaNomi: NSView { override var isFlipped: Bool { return true } }

/// Una persona nella colonna nera del resoconto: iniziali, nome, giorni da chiarire oppure la spunta del mese convalidato.
final class PersonaRow: NSView {
    private let nome: String, id: String, daChiarire: Int, convalidata: Bool
    var scelta = false { didSet { needsDisplay = true } }
    var onClick: (() -> Void)?
    private var hover = false { didSet { needsDisplay = true } }
    private var tracking: NSTrackingArea?

    init(_ nome: String, id: String, daChiarire: Int, convalidata: Bool, frame: NSRect) {
        self.nome = nome; self.id = id; self.daChiarire = daChiarire; self.convalidata = convalidata
        super.init(frame: frame)
        setAccessibilityElement(true)
        setAccessibilityRole(.button)
        setAccessibilityLabel(nome + (daChiarire > 0 ? ", \(daChiarire) giorni da chiarire" : (convalidata ? ", mese convalidato" : "")))
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
    override var isFlipped: Bool { return true }
    override func accessibilityPerformPress() -> Bool { onClick?(); return true }
    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let t = tracking { removeTrackingArea(t) }
        let t = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(t)
        tracking = t
    }
    override func mouseEntered(with event: NSEvent) { hover = true }
    override func mouseExited(with event: NSEvent) { hover = false }
    override func mouseDown(with event: NSEvent) { onClick?() }

    override func draw(_ dirtyRect: NSRect) {
        if scelta {
            Style.paper.setFill(); NSBezierPath.fill(bounds)
            Style.accent.setFill(); NSBezierPath.fill(NSRect(x: 0, y: 0, width: 4, height: bounds.height))
        } else if hover { Style.sideInk.withAlphaComponent(0.07).setFill(); NSBezierPath.fill(bounds) }
        let q = NSRect(x: 20, y: 7, width: 24, height: 24)
        if scelta { Style.accent.setFill(); NSBezierPath.fill(q) } else {
            Style.sideMuted.setStroke()
            let p = NSBezierPath(rect: q.insetBy(dx: 0.5, dy: 0.5)); p.lineWidth = 1; p.stroke()
        }
        let ini = Style.label(Style.initials(nome), size: 9.5, color: scelta ? .white : Style.sideInk, spacing: 0, medium: true)
        ini.draw(at: NSPoint(x: q.midX - ini.size().width / 2, y: q.midY - ini.size().height / 2))
        var right = bounds.width - 16
        if daChiarire > 0 {
            let n = Style.label(String(daChiarire), size: 11, color: .white, spacing: 0, medium: true)
            let w = max(20, ceil(n.size().width) + 12), b = NSRect(x: right - w, y: 9, width: w, height: 20)
            Style.accent.setFill(); NSBezierPath.fill(b)
            n.draw(at: NSPoint(x: b.midX - n.size().width / 2, y: b.midY - n.size().height / 2))
            right = b.minX - 8
        } else if convalidata {
            let v = NSBezierPath(); v.lineWidth = 1.8
            v.move(to: NSPoint(x: right - 14, y: 19)); v.line(to: NSPoint(x: right - 9, y: 24)); v.line(to: NSPoint(x: right, y: 13))
            (scelta ? Style.ink : Style.sideInk).setStroke(); v.stroke()
            right -= 22
        }
        let par = NSMutableParagraphStyle(); par.lineBreakMode = .byTruncatingTail
        Style.label(nome, size: 13, color: scelta ? Style.ink : Style.sideInk, spacing: 0, medium: scelta || daChiarire > 0, paragraph: par)
            .draw(in: NSRect(x: 56, y: 10, width: max(1, right - 56), height: 18))
    }
}
