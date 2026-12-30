import Cocoa

// Il disegno di presenze e assenze: la giornata come barretta sulle ore, il mese come calendario, lo stato di una richiesta come retino.
// Qui si disegna soltanto: ore, ritardi e firme si calcolano in Presenze.swift, Assenze.swift e ResocontoWindowController.rows.

extension Style {
    /// Tabella su carta: testate piccole col filo d'inchiostro, fili sottili solo sotto le righe scritte.
    static func tavola(_ t: NSTableView, in s: NSScrollView, _ cols: [(String, String, CGFloat)], riga: CGFloat = 38) {
        s.autoresizingMask = [.width, .height]
        s.hasVerticalScroller = true
        s.hasHorizontalScroller = true
        s.borderType = .noBorder
        s.drawsBackground = false
        t.backgroundColor = .clear
        t.rowHeight = riga
        t.headerView = TestaView(frame: NSRect(x: 0, y: 0, width: 100, height: 34))
        t.cornerView = nil
        t.gridStyleMask = [.solidHorizontalGridLineMask]
        t.gridColor = Style.rule
        t.intercellSpacing = NSSize(width: 12, height: 1)
        t.usesAlternatingRowBackgroundColors = false
        t.columnAutoresizingStyle = .lastColumnOnlyAutoresizingStyle
        plain(t, in: s)
        for (k, nome, wd) in cols {
            let c = NSTableColumn(identifier: NSUserInterfaceItemIdentifier(k))
            c.title = nome
            c.width = wd
            c.minWidth = 40
            let testa: TestaCell = k == "giornata" ? GiornataTesta(textCell: nome) : TestaCell(textCell: nome)
            testa.attributedStringValue = label(nome, size: 11.5, color: muted, spacing: 0)
            c.headerCell = testa
            t.addTableColumn(c)
        }
        s.documentView = t
    }

    /// Titolo grande di una finestra, sulla prima riga.
    static func intesta(_ s: String, in c: NSView, width: CGFloat) -> NSTextField {
        let l = NSTextField(labelWithString: "")
        l.attributedStringValue = title(s, size: 32)
        l.lineBreakMode = .byTruncatingTail
        l.frame = NSRect(x: 24, y: c.bounds.height - 62, width: width, height: 42)
        l.autoresizingMask = [.minYMargin]
        c.addSubview(l)
        return l
    }

    static func cella(_ s: String, _ size: CGFloat = 13, medium: Bool = false, color: NSColor? = nil, tip: String? = nil) -> CellaView {
        return CellaView(NSAttributedString(string: s, attributes: [.font: font(size, medium: medium), .foregroundColor: color ?? ink]), tip: tip)
    }
}

/// Le ore mostrate nella colonna "Giornata": da un'ora prima dell'inizio a un'ora dopo la fine, di più se qualcuno è entrato prima o uscito dopo.
struct AsseOre: Equatable {
    var da = 8 * 60, a = 19 * 60

    init(_ rows: [ResocontoWindowController.Row] = []) {
        let ore = rows.flatMap { [Orario.parse($0.entrata), Orario.parse($0.uscita)] }.compactMap { $0 }
        let primo = min(ore.min() ?? Orario.inizio, Orario.inizio - 30), ultimo = max(ore.max() ?? Orario.fine, Orario.fine + 30)
        da = max(0, primo / 60 * 60)
        a = min(24 * 60, (ultimo + 59) / 60 * 60)
        if a - da < 120 { da = 0; a = 24 * 60 }
    }
    func x(_ m: Int, _ f: NSRect) -> CGFloat { return f.minX + f.width * CGFloat(min(max(m, da), a) - da) / CGFloat(a - da) }
}

/// Una giornata: barretta piena da entrata a uscita; in vermiglio il ritardo e l'uscita anticipata, o la timbratura rimasta sola.
final class GiornataView: NSTableCellView {
    private let r: ResocontoWindowController.Row, asse: AsseOre

    init(_ r: ResocontoWindowController.Row, _ asse: AsseOre) {
        self.r = r; self.asse = asse
        super.init(frame: .zero)
        setAccessibilityElement(false)   // entrata, uscita e ritardo sono scritti nelle colonne accanto
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override func draw(_ dirtyRect: NSRect) {
        let f = bounds.insetBy(dx: 2, dy: 0)
        guard f.width > 40 else { return }
        let h: CGFloat = 13, y = (f.midY - h / 2).rounded()
        func fill(_ a: Int, _ b: Int, _ c: NSColor) {
            let x0 = asse.x(a, f).rounded(), x1 = asse.x(b, f).rounded()
            c.setFill(); NSBezierPath.fill(NSRect(x: x0, y: y, width: max(2, x1 - x0), height: h))
        }
        // i fili dell'orario di riferimento
        Style.rule.setFill()
        for m in [Orario.inizio, Orario.fine] { NSBezierPath.fill(NSRect(x: asse.x(m, f).rounded(), y: f.minY - 1, width: 1, height: f.height + 2)) }

        if r.ids.isEmpty {   // giorno senza accessi: fascia chiara con la causale
            let t = r.assenza.components(separatedBy: ":").first ?? r.assenza
            let x0 = asse.x(Orario.inizio, f).rounded(), x1 = asse.x(Orario.fine, f).rounded()
            guard x1 - x0 > 30 else { return }
            let box = NSRect(x: x0, y: y - 3, width: x1 - x0, height: h + 6)
            Style.tint.setFill(); NSBezierPath.fill(box)
            let p = NSMutableParagraphStyle(); p.lineBreakMode = .byTruncatingTail
            let s = Style.label(t, size: 11, color: Style.muted, spacing: 0, paragraph: p)
            s.draw(in: NSRect(x: box.minX + 8, y: box.midY - 7, width: box.width - 14, height: 14))
            return
        }
        let e = Orario.parse(r.entrata), u = Orario.parse(r.uscita)
        if let e = e, let u = u, u >= e {
            fill(e, u, r.collab ? Style.faint : Style.ink)
            if (r.ritardo ?? 0) > 0, e > Orario.inizio { fill(Orario.inizio, e, Style.accent) }
            if (r.anticipata ?? 0) > 0, u < Orario.fine { fill(u, Orario.fine, Style.accent) }
        } else {   // una sola timbratura
            for m in [e, u].compactMap({ $0 }) {
                Style.accent.setFill(); NSBezierPath.fill(NSRect(x: asse.x(m, f).rounded() - 2, y: y - 2, width: 5, height: h + 4))
            }
        }
    }
}

/// Testata della colonna "Giornata": le ore.
final class GiornataTesta: TestaCell {
    var asse = AsseOre()
    override func draw(withFrame whole: NSRect, in v: NSView) {
        Style.paper.setFill(); NSBezierPath.fill(whole)
        line(whole)
        let gap = ((v as? NSTableHeaderView)?.tableView?.intercellSpacing.width ?? 12) / 2
        let f = whole.insetBy(dx: gap + 2, dy: 0)
        guard f.width > 40 else { return }
        var last = -CGFloat.greatestFiniteMagnitude
        for o in stride(from: asse.da, through: asse.a, by: 60) {
            let x = asse.x(o, f).rounded()
            let s = Style.label(String(o / 60), size: 11, color: Style.muted, spacing: 0), w = ceil(s.size().width)
            Style.ink.setFill()
            if x - w / 2 > last + 12, x - w / 2 >= whole.minX, x + w / 2 <= whole.maxX {
                NSBezierPath.fill(NSRect(x: x, y: f.maxY - 7, width: 1, height: 7))
                s.draw(at: NSPoint(x: x - w / 2, y: f.maxY - 23))
                last = x + w / 2
            }
        }
    }
}

/// Il mese come calendario: per ogni giorno due barrette, entrata e uscita. Piena se c'è, vuota in vermiglio se manca.
final class MeseView: NSView {
    struct Giorno { var entrata: Bool; var uscita: Bool }
    var mese = DateComponents() { didSet { needsDisplay = true } }
    var giorni: [Int: Giorno] = [:] { didSet { needsDisplay = true; racconta() } }
    var oggi = 0 { didSet { needsDisplay = true } }   // 0 se il mese non è quello corrente

    override init(frame: NSRect) { super.init(frame: frame); setAccessibilityElement(true); setAccessibilityRole(.staticText) }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
    override var isFlipped: Bool { return true }

    private func racconta() {
        setAccessibilityLabel(giorni.keys.sorted().map { g -> String in
            let x = giorni[g] ?? Giorno(entrata: false, uscita: false)
            return "\(g): " + (x.entrata ? "entrata" : "manca l'entrata") + ", " + (x.uscita ? "uscita" : (g == oggi ? "uscita non ancora" : "manca l'uscita"))
        }.joined(separator: ". "))
    }

    override func draw(_ dirtyRect: NSRect) {
        var cal = Calendar(identifier: .gregorian); cal.firstWeekday = 2
        guard bounds.width > 140, bounds.height > 120, let first = cal.date(from: mese), let n = cal.range(of: .day, in: .month, for: first)?.count else { return }
        let start = (cal.component(.weekday, from: first) + 5) % 7   // lunedì = 0
        let righe = (start + n + 6) / 7
        let testa: CGFloat = 26, w = bounds.width / 7, h = min(64, (bounds.height - testa) / CGFloat(righe))
        for (i, g) in ["lun", "mar", "mer", "gio", "ven", "sab", "dom"].enumerated() {
            Style.label(g, size: 11.5, color: i > 4 ? Style.faint : Style.muted, spacing: 0).draw(at: NSPoint(x: CGFloat(i) * w + 8, y: 2))
        }
        Style.ink.setFill(); NSBezierPath.fill(NSRect(x: 0, y: testa - 1.5, width: bounds.width, height: 1.5))
        for r in 0..<righe {
            Style.rule.setFill(); NSBezierPath.fill(NSRect(x: 0, y: (testa + CGFloat(r + 1) * h).rounded() - 1, width: bounds.width, height: 1))
        }
        for g in 1...n {
            let k = start + g - 1, col = k % 7
            let c = NSRect(x: (CGFloat(col) * w).rounded(), y: (testa + CGFloat(k / 7) * h).rounded(), width: w.rounded(), height: h.rounded())
            if g == oggi {
                Style.tint.setFill(); NSBezierPath.fill(NSRect(x: c.minX, y: c.minY, width: c.width, height: c.height - 1))
                Style.accent.setFill(); NSBezierPath.fill(NSRect(x: c.minX, y: c.minY, width: 3, height: c.height - 1))
            }
            let x = giorni[g]
            let num = Style.label(String(g), size: 14, color: x != nil || g == oggi ? Style.ink : (col > 4 || (oggi > 0 && g > oggi) ? Style.faint : Style.muted), spacing: 0, medium: x != nil || g == oggi)
            num.draw(at: NSPoint(x: c.minX + 8, y: c.minY + 6))
            guard let d = x, h > 34 else { continue }
            let bw = max(6, (c.width - 16 - 3) / 2), by = c.maxY - 14
            for (i, si) in [d.entrata, d.uscita].enumerated() {
                let b = NSRect(x: c.minX + 8 + CGFloat(i) * (bw + 3), y: by, width: bw, height: 6)
                if si { Style.ink.setFill(); NSBezierPath.fill(b); continue }
                (g == oggi ? Style.faint : Style.accent).setStroke()   // oggi l'uscita può ancora arrivare
                let p = NSBezierPath(rect: b.insetBy(dx: 0.5, dy: 0.5)); p.lineWidth = 1; p.stroke()
            }
        }
    }
}

/// Stato di una richiesta: retino e parola. Tratteggiato in attesa, pieno approvata, croce in vermiglio rifiutata, vuoto annullata.
final class StatoView: NSTableCellView {
    private let stato: String, viva: Bool
    init(_ stato: String, viva: Bool = false) {
        self.stato = stato; self.viva = viva
        super.init(frame: .zero)
        setAccessibilityElement(true); setAccessibilityRole(.staticText); setAccessibilityLabel(stato)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override func draw(_ dirtyRect: NSRect) {
        let q = NSRect(x: 2, y: (bounds.midY - 7).rounded(), width: 14, height: 14)
        let no = stato == "rifiutata", via = stato == "annullata"
        switch stato {
        case "in attesa": Retino.draw(viva ? "Sospesa" : "Depositata", in: q)
        case "approvata", "comunicata": Retino.draw("Rilasciata", in: q)
        case "rifiutata":
            Style.accent.setStroke()
            let p = NSBezierPath(rect: q.insetBy(dx: 0.5, dy: 0.5)); p.lineWidth = 1.2
            p.move(to: NSPoint(x: q.minX + 3.5, y: q.minY + 3.5)); p.line(to: NSPoint(x: q.maxX - 3.5, y: q.maxY - 3.5))
            p.move(to: NSPoint(x: q.minX + 3.5, y: q.maxY - 3.5)); p.line(to: NSPoint(x: q.maxX - 3.5, y: q.minY + 3.5))
            p.stroke()
        default: Retino.draw("", in: q, muted: true)
        }
        let par = NSMutableParagraphStyle(); par.lineBreakMode = .byTruncatingTail
        let s = Style.label(stato, size: 13, color: no || (viva && stato == "in attesa") ? Style.accent : (via ? Style.muted : Style.ink), spacing: 0, paragraph: par)
        s.draw(in: NSRect(x: 25, y: bounds.midY - 8, width: max(1, bounds.width - 25), height: 17))
    }
}
