import Cocoa

// Le barre nel tempo di Pratiche e Da fare: per ogni riga da quando si è cominciato a quando scade, con la linea di oggi.
// Nessun dato in più: si legge da date e stato già scritti nella tabella.

/// La barra di una riga: inizio, fine e che cosa dice.
struct Fascia {
    var inizio: Date
    var fine: Date
    var testo: String
    var viva = false      // in vermiglio: è vicina, scaduta o aspetta noi
    var chiusa = false    // in grigio: è finita

    private static func giorno(_ r: Rec, _ k: String) -> Date? { return DateText.iso.date(from: SharedDB.val(r, k)) }

    /// "oggi", "domani", "tra 12 giorni", "tra 5 mesi"; per le date passate "scaduta da 3 giorni".
    static func tra(_ d: Date, scaduta: String = "scaduta", _ now: Date = Date()) -> String {
        let cal = Calendar.current
        let n = cal.dateComponents([.day], from: cal.startOfDay(for: now), to: cal.startOfDay(for: d)).day ?? 0
        if n == 0 { return "oggi" }
        if n == 1 { return "domani" }
        if n == -1 { return scaduta + " ieri" }
        func quanto(_ g: Int) -> String {
            if g < 90 { return "\(g) giorni" }
            let m = Int((Double(g) / 30.4).rounded())
            return m < 24 ? "\(m) mesi" : "\(m / 12) anni"
        }
        return n > 0 ? "tra " + quanto(n) : scaduta + " da " + quanto(-n)
    }

    static func di(_ r: Rec, col: String, _ now: Date = Date()) -> Fascia? {
        let cal = Calendar.current, today = cal.startOfDay(for: now)
        func manca(_ d: Date) -> Int { return cal.dateComponents([.day], from: today, to: cal.startOfDay(for: d)).day ?? 0 }
        let nata = giorno(r, "_creato") ?? r.f["_creato"]?.at ?? today
        /// Una barra ha sempre un po' di corpo, anche se inizio e fine coincidono o sono scritti al contrario.
        func fascia(_ a: Date, _ b: Date, _ t: String, viva: Bool = false, chiusa: Bool = false) -> Fascia {
            let lo = min(a, b), hi = max(max(a, b), lo.addingTimeInterval(86400))
            return Fascia(inizio: lo, fine: hi, testo: t, viva: viva, chiusa: chiusa)
        }
        /// Consegna: con l'ora, se è oggi.
        func consegna(_ d: Date) -> Fascia {
            let n = manca(d)
            var t = "consegna " + tra(d, now)
            if n == 0, let h = Consegne.time(r) { t = "consegna oggi alle " + String(format: "%d:%02d", h.0, h.1) }
            return fascia(min(nata, today), d, t, viva: n <= 3)
        }

        if col == "todo" {
            if SharedDB.val(r, "fatto") == "1" {
                let at = r.f["fatto"]?.at ?? today
                return fascia(nata, at, "fatto", chiusa: true)
            }
            if let d = giorno(r, "consegna") { return consegna(d) }
            if let d = giorno(r, "entro") { return fascia(min(nata, today), d, tra(d, scaduta: "scaduto", now), viva: manca(d) <= 1) }
            return nil
        }

        let stato = SharedDB.val(r, "stato"), dep = giorno(r, "deposito"), ril = giorno(r, "approvazione"), ini = giorno(r, "inizio"), fine = giorno(r, "fine")
        if Pratica.closed(r) {
            guard let b = fine ?? ril ?? dep else { return nil }
            return fascia(ini ?? dep ?? nata, min(b, today), stato.lowercased(), chiusa: true)
        }
        if Pratica.attendeIntegrazioni(r) {
            if let d = giorno(r, "integraEntro") { return fascia(dep ?? min(nata, today), d, "integrazioni " + tra(d, scaduta: "scadute", now), viva: true) }
            return fascia(dep ?? nata, today, stato == "Sospesa" ? "sospesa" : "manca il termine delle integrazioni", viva: true)
        }
        // una consegna già passata conta solo se la pratica non è ancora partita
        if let d = giorno(r, "consegna"), manca(d) >= 0 || stato.isEmpty || stato == "In preparazione" { return consegna(d) }
        if stato == "Lavori in corso" || ini != nil, let b = fine {
            return fascia(ini ?? ril ?? nata, b, "fine lavori " + tra(b, now), viva: manca(b) <= 30)
        }
        let entro = Pratica.inizioEntro(r)
        if let b = DateText.iso.date(from: entro), let a = ril { return fascia(a, b, "inizio lavori entro " + DateText.display(entro), viva: manca(b) <= 30) }
        if let b = ril { return fascia(dep ?? nata, b, "rilasciata", chiusa: true) }
        if let a = dep {
            let n = -manca(a)
            return fascia(a, max(a, today), n < 0 ? "deposito " + tra(a, now) : (n == 0 ? "depositata oggi" : (n == 1 ? "depositata ieri" : "depositata da \(n) giorni")))
        }
        return nil
    }
}

/// Il tratto di calendario che si vede: tre mesi indietro, due avanti. Le barre più lunghe escono dal bordo.
struct Calendario {
    let da: Date, a: Date
    let mesi: [Date]
    init(_ now: Date = Date()) {
        let cal = Calendar.current
        let m0 = cal.date(from: cal.dateComponents([.year, .month], from: now)) ?? now
        mesi = (-3...1).compactMap { cal.date(byAdding: .month, value: $0, to: m0) }
        da = mesi.first ?? now
        a = cal.date(byAdding: .month, value: 2, to: m0) ?? now.addingTimeInterval(60 * 86400)
    }
    func x(_ d: Date, _ f: NSRect) -> CGFloat {
        let k = d.timeIntervalSince(da) / max(1, a.timeIntervalSince(da))
        return f.minX + CGFloat(min(1, max(0, k))) * f.width
    }
    static let nomi: DateFormatter = { let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "LLLL"; return f }()
}

final class TempiCell: NSTextFieldCell {
    var fascia: Fascia?
    var spenta = false
    override func highlightColor(withFrame cellFrame: NSRect, in controlView: NSView) -> NSColor? { return nil }
    override func draw(withFrame f: NSRect, in v: NSView) { drawInterior(withFrame: f, in: v) }

    override func drawInterior(withFrame f: NSRect, in v: NSView) {
        guard f.width > 40 else { return }
        let c = Calendario(), now = Date(), xo = c.x(now, f)
        NSGraphicsContext.saveGraphicsState()
        NSBezierPath(rect: f.insetBy(dx: 0, dy: -2)).addClip()
        // i mesi si intuiscono dietro le barre
        Style.rule.setFill()
        for m in c.mesi.dropFirst() { NSBezierPath.fill(NSRect(x: c.x(m, f).rounded(), y: f.minY - 1, width: 1, height: f.height + 2)) }
        if let b = fascia {
            let ink = spenta || b.chiusa ? Style.faint : (b.viva ? Style.accent : Style.ink)
            let x0 = c.x(b.inizio, f).rounded(), x1 = max(x0 + 4, c.x(b.fine, f).rounded())
            let h: CGFloat = 14, y = (f.midY - h / 2).rounded()
            let past = min(x1, max(x0, b.chiusa ? x1 : xo))
            ink.withAlphaComponent(0.24).setFill()
            NSBezierPath.fill(NSRect(x: x0, y: y, width: x1 - x0, height: h))
            ink.setFill()
            NSBezierPath.fill(NSRect(x: x0, y: y, width: max(past - x0, b.fine < now || past > x0 ? 3 : 0), height: h))
            // la scritta va dove c'è posto: prima della barra, dopo, o sopra in negativo
            let s = Style.label(b.testo, size: 12.5, color: spenta || b.chiusa ? Style.muted : (b.viva ? Style.accent : Style.ink), spacing: 0, medium: b.viva && !spenta)
            let w = ceil(s.size().width), ty = (f.midY - s.size().height / 2).rounded()
            func scrivi(_ x: CGFloat) {   // un po' di foglio sotto, così i fili dei mesi non la attraversano
                (v as? NSTableView).map { $0.selectedRowIndexes.contains($0.row(at: NSPoint(x: f.midX, y: f.midY))) ? Style.tint.setFill() : Style.paper.setFill() }
                NSBezierPath.fill(NSRect(x: x - 4, y: ty, width: w + 8, height: ceil(s.size().height)))
                s.draw(at: NSPoint(x: x, y: ty))
            }
            let dopo = max(x1, x1 > xo - 4 ? x1 : (x1 + 10 + w > xo - 6 ? xo : x1)) + 10
            if x0 - 10 - w >= f.minX { scrivi(x0 - 10 - w) }
            else if dopo + w <= f.maxX { scrivi(dopo) }
            else {
                let neg = NSMutableAttributedString(attributedString: s)
                neg.addAttribute(.foregroundColor, value: NSColor.white, range: NSRange(location: 0, length: neg.length))
                if !b.viva { neg.addAttribute(.foregroundColor, value: Style.paper, range: NSRange(location: 0, length: neg.length)) }
                if past - x0 > w + 12 { neg.draw(at: NSPoint(x: x0 + 7, y: ty)) }
            }
        }
        Style.accent.setFill()
        NSBezierPath.fill(NSRect(x: xo.rounded(), y: f.minY - 2, width: 1.5, height: f.height + 4))
        NSGraphicsContext.restoreGraphicsState()
    }
}

/// Intestazione della colonna dei tempi: i mesi e la bandierina di oggi.
final class TempiTesta: TestaCell {
    override func draw(withFrame whole: NSRect, in v: NSView) {
        Style.paper.setFill(); NSBezierPath.fill(whole)
        line(whole)
        let gap = ((v as? NSTableHeaderView)?.tableView?.intercellSpacing.width ?? 12) / 2
        let f = whole.insetBy(dx: gap, dy: 0)   // come le celle sotto, che lasciano mezzo spazio per parte
        guard f.width > 40 else { return }
        let c = Calendario(), xo = c.x(Date(), f).rounded()
        let flag = Style.label("oggi", size: 11, color: .white, spacing: 0, medium: true)
        let fw = ceil(flag.size().width) + 14, fx = min(f.maxX - fw, max(f.minX, xo - fw / 2))
        for (i, m) in c.mesi.enumerated() {
            let x = c.x(m, f).rounded(), next = i + 1 < c.mesi.count ? c.x(c.mesi[i + 1], f) : f.maxX
            Style.ink.setFill()
            NSBezierPath.fill(NSRect(x: x, y: f.maxY - 8, width: 1, height: 8))
            let s = Style.label(Calendario.nomi.string(from: m), size: 11.5, color: Style.muted, spacing: 0)
            if s.size().width + 8 < next - x { s.draw(at: NSPoint(x: x + 6, y: f.maxY - 23)) }
        }
        Style.accent.setFill()
        NSBezierPath.fill(NSRect(x: xo, y: f.minY + 17, width: 1.5, height: f.height - 17))
        NSBezierPath.fill(NSRect(x: fx, y: f.minY, width: fw, height: 17))
        flag.draw(at: NSPoint(x: fx + 7, y: f.minY + (17 - flag.size().height) / 2))
    }
}
