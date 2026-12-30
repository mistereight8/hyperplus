import Cocoa
import UserNotifications

// MARK: - Ferie, permessi, malattia e chiusure collettive
//
// - Il dipendente chiede ferie / permesso / altro; la malattia la segna (anche a posteriori), senza dettagli medici.
// - Le richieste vanno cifrate ai soli Mac abilitati (come le timbrature).
// - Le decisioni (approvata / rifiutata / eliminata) le prende un Mac abilitato e sono FIRMATE: il dipendente
//   e gli altri Mac abilitati le accettano solo con firma valida, così nessuno si approva le ferie da solo.
// - Le chiusure collettive (Natale, agosto…) le mette un Mac abilitato, firmate, e arrivano a tutti.
// - I colleghi non vedono le assenze degli altri.

struct Absence: Codable {
    var id: String
    var persona: String
    var nome: String
    var team: String
    var ruolo: String?
    var tipo: String            // ferie | permesso | malattia | smart | altro
    var dal: String             // aaaa-mm-gg
    var al: String
    var oraDa: String?          // solo permesso, "HH:mm"
    var oraA: String?
    var motivo: String?
    var creata: String          // aaaa-mm-ggTHH:mm:ss
    var stato: String           // in attesa | approvata | rifiutata | annullata | comunicata (malattia)
    var decisoDa: String? = nil
    var decisoIl: String? = nil
    var nota: String? = nil
    var deleted: Bool? = nil
    var sig: String? = nil
    var causale: String? = nil  // permesso a ore: "rol" o "exfest" (nil = non indicata). La sceglie l'ufficio; fuori dalla firma, così le versioni vecchie leggono lo stesso

    var signedText: Data {
        return [id, persona, tipo, dal, al, oraDa ?? "", oraA ?? "", stato, decisoDa ?? "", decisoIl ?? "",
                nota ?? "", deleted == true ? "1" : "0"].joined(separator: "|").data(using: .utf8) ?? Data()
    }

    /// Decisione presa da un Mac abilitato (firma valida).
    var decisionVerified: Bool {
        guard decisoIl != nil, let s = sig, let d = Data(base64Encoded: s) else { return false }
        return PresenzeCrypto.verify(signedText, signature: d)
    }

    /// Conta come assenza nel resoconto.
    var valid: Bool { return deleted != true && (stato == "approvata" || stato == "comunicata") }

    static func tipoTitle(_ t: String) -> String {
        switch t {
        case "ferie": return "Ferie"
        case "permesso": return "Permesso"
        case "malattia": return "Malattia"
        case "smart": return "Smart working"
        default: return "Altro"
        }
    }

    static func causaleTitle(_ c: String?) -> String { return c == "rol" ? "ROL" : (c == "exfest" ? "Ex festività" : "Permesso") }
    /// "Ferie", "ROL", "Ex festività"…
    var titolo: String { return tipo == "permesso" ? Absence.causaleTitle(causale) : Absence.tipoTitle(tipo) }

    var periodText: String {
        if tipo == "permesso" { return DateText.display(dal) + "  " + (oraDa ?? "") + "–" + (oraA ?? "") }
        return dal == al ? DateText.display(dal) : DateText.display(dal) + " – " + DateText.display(al)
    }

    var label: String {
        if tipo == "permesso" { return titolo + " " + (oraDa ?? "") + "–" + (oraA ?? "") }
        if tipo == "altro" { return "Assenza" + ((motivo ?? "").isEmpty ? "" : ": " + (motivo ?? "")) }
        return Absence.tipoTitle(tipo)
    }

    func covers(_ day: String) -> Bool { return day >= dal && day <= al }
}

struct Closure: Codable {
    var id: String
    var nome: String
    var dal: String
    var al: String
    var by: String
    var at: String
    var deleted: Bool? = nil
    var sig: String? = nil

    var signedText: Data {
        return [id, nome, dal, al, by, at, deleted == true ? "1" : "0"].joined(separator: "|").data(using: .utf8) ?? Data()
    }
    var verified: Bool {
        guard let s = sig, let d = Data(base64Encoded: s) else { return false }
        return PresenzeCrypto.verify(signedText, signature: d)
    }
}

extension Notification.Name {
    static let assenzeChanged = Notification.Name("HyperplusAssenzeChanged")
}

final class Assenze {
    static let shared = Assenze()

    private let mineURL: URL
    private let allURL: URL
    private let closuresURL: URL
    private(set) var mine: [String: Absence] = [:]       // le mie richieste (su ogni Mac)
    private(set) var all: [String: Absence] = [:]        // tutte (solo sui Mac abilitati)
    private(set) var closures: [String: Closure] = [:]   // chiusure collettive (su tutti i Mac)

    private init() {
        let d = Store.shared.dir
        mineURL = d.appendingPathComponent("assenze-mie.json")
        allURL = d.appendingPathComponent("assenze-resoconto.json")
        closuresURL = d.appendingPathComponent("chiusure.json")
        if case .letto(let v) = Archivio.load(mineURL, as: [String: Absence].self) { mine = v }
        if case .letto(let v) = Archivio.load(allURL, as: [String: Absence].self) { all = v }
        if case .letto(let v) = Archivio.load(closuresURL, as: [String: Closure].self) { closures = v }
    }

    /// ID delle richieste davvero presenti nel resoconto su disco (riletto), per la conferma al mittente (punto 22).
    func persistedAllIDs() -> Set<String> {
        guard let d = try? Data(contentsOf: allURL), let v = try? JSONDecoder().decode([String: Absence].self, from: d) else { return [] }
        return Set(v.keys)
    }

    private func save() {
        let e = JSONEncoder()
        if let d = try? e.encode(mine) { Archivio.write(d, to: mineURL) }
        if PresenzeAdmin.shared.isAdmin, let d = try? e.encode(all) {
            Archivio.write(d, to: allURL, privateFile: true)
        }
        if let d = try? e.encode(closures) { Archivio.write(d, to: closuresURL) }
        NotificationCenter.default.post(name: .assenzeChanged, object: nil)
    }

    /// Mac disabilitato: via le assenze di tutti.
    func adminClear() {
        all = [:]
        try? FileManager.default.removeItem(at: allURL)
        NotificationCenter.default.post(name: .assenzeChanged, object: nil)
    }

    // MARK: Dipendente

    func addMine(_ a: Absence) {
        mine[a.id] = a
        save()
    }

    /// Annulla una mia richiesta ancora da decidere (o una malattia segnata per errore).
    func cancelMine(_ id: String) -> Bool {
        guard var a = mine[id], a.stato == "in attesa" || a.stato == "comunicata" else { return false }
        a.stato = "annullata"
        mine[id] = a
        save()
        return true
    }

    /// Ordine totale tra due decisioni firmate (punto 44): data, poi l'eliminazione vince, poi la firma come spareggio.
    /// Stesso risultato su ogni Mac in qualunque ordine arrivino.
    static func newer(_ a: Absence, than b: Absence) -> Bool {
        let ka = a.decisoIl ?? "", kb = b.decisoIl ?? ""
        if ka != kb { return ka > kb }
        let da = a.deleted == true ? 1 : 0, db = b.deleted == true ? 1 : 0
        if da != db { return da > db }
        return (a.sig ?? "") > (b.sig ?? "")
    }

    static func newer(_ a: Closure, than b: Closure) -> Bool {
        if a.at != b.at { return a.at > b.at }
        let da = a.deleted == true ? 1 : 0, db = b.deleted == true ? 1 : 0
        if da != db { return da > db }
        return (a.sig ?? "") > (b.sig ?? "")
    }

    /// Decisione arrivata da un Mac abilitato: valida solo se firmata. Restituisce il testo per la notifica.
    func receiveDecision(_ a: Absence, myId: String) -> String? {
        guard a.persona == myId, a.decisionVerified else { return nil }
        guard var cur = mine[a.id] else {
            // segnata direttamente dall'ufficio (smart working, ferie…): entra tra le mie
            guard a.deleted != true else { return nil }
            mine[a.id] = a
            save()
            return a.titolo + " " + a.periodText + ": segnato da " + (a.decisoDa ?? "ufficio")
        }
        if cur.decisoIl != nil && !Assenze.newer(a, than: cur) { return nil }
        cur.stato = a.stato
        cur.decisoDa = a.decisoDa
        cur.decisoIl = a.decisoIl
        cur.nota = a.nota
        cur.deleted = a.deleted
        cur.sig = a.sig
        cur.causale = a.causale ?? cur.causale
        mine[a.id] = cur
        save()
        if a.deleted == true { return a.titolo + " " + a.periodText + ": eliminata da " + (a.decisoDa ?? "ufficio") }
        return a.titolo + " " + a.periodText + ": " + a.stato + " da " + (a.decisoDa ?? "ufficio")
            + ((a.nota ?? "").isEmpty ? "" : " — " + (a.nota ?? ""))
    }

    // MARK: Mac abilitato

    /// Richieste arrivate (cifrate) da un dipendente o da un altro Mac abilitato.
    /// Restituisce le nuove richieste da decidere (per la notifica).
    @discardableResult
    func adminMerge(_ list: [Absence]) -> [Absence] {
        guard PresenzeAdmin.shared.isAdmin else { return [] }
        var fresh: [Absence] = []
        var changed = false
        for var a in list {
            if var cur = all[a.id] {
                if a.decisionVerified, let n = a.decisoIl, cur.decisoIl == nil || Assenze.newer(a, than: cur) {
                    cur.stato = a.stato; cur.decisoDa = a.decisoDa; cur.decisoIl = n
                    cur.nota = a.nota; cur.deleted = a.deleted; cur.sig = a.sig
                    cur.causale = a.causale ?? cur.causale
                    all[a.id] = cur
                    changed = true
                } else if a.stato == "annullata" && (cur.stato == "in attesa" || cur.stato == "comunicata") && cur.decisoIl == nil {
                    cur.stato = "annullata"
                    all[a.id] = cur
                    changed = true
                }
                continue
            }
            // prima volta: una decisione senza firma valida non conta (es. file modificato a mano)
            if (a.stato == "approvata" || a.stato == "rifiutata" || a.decisoIl != nil) && !a.decisionVerified {
                a.stato = a.tipo == "malattia" ? "comunicata" : "in attesa"
                a.decisoDa = nil; a.decisoIl = nil; a.nota = nil; a.sig = nil; a.deleted = nil
            }
            all[a.id] = a
            changed = true
            if a.stato == "in attesa" || (a.stato == "comunicata" && a.decisoIl == nil) { fresh.append(a) }
        }
        if changed { save() }
        return fresh
    }

    /// Decisione presa qui: firmata con la chiave dei Mac abilitati.
    func decide(_ id: String, stato: String?, deleted: Bool, nota: String?, by: String, causale: String? = nil) -> Absence? {
        guard let k = PresenzeAdmin.shared.key, var a = all[id] else { return nil }
        if let s = stato { a.stato = s }
        if let c = causale { a.causale = c }
        if deleted { a.deleted = true }
        a.decisoDa = by
        a.decisoIl = DateText.isoStamp.string(from: Date())
        a.nota = (nota ?? "").isEmpty ? nil : nota
        a.sig = PresenzeCrypto.sign(a.signedText, with: k)?.base64EncodedString()
        guard a.sig != nil else { return nil }
        all[id] = a
        save()
        return a
    }

    /// Assenza o smart working segnati direttamente da un Mac abilitato: nascono già decisi e firmati.
    func registra(persona: String, nome: String, team: String, ruolo: String?, tipo: String, dal: String, al: String,
                  oraDa: String?, oraA: String?, motivo: String?, by: String, causale: String? = nil) -> Absence? {
        guard let k = PresenzeAdmin.shared.key else { return nil }
        let now = DateText.isoStamp.string(from: Date())
        var a = Absence(id: UUID().uuidString, persona: persona, nome: nome, team: team, ruolo: ruolo, tipo: tipo, dal: dal, al: al,
                        oraDa: oraDa, oraA: oraA, motivo: motivo, creata: now, stato: tipo == "malattia" ? "comunicata" : "approvata",
                        decisoDa: by, decisoIl: now)
        a.causale = tipo == "permesso" ? causale : nil
        a.sig = PresenzeCrypto.sign(a.signedText, with: k)?.base64EncodedString()
        guard a.sig != nil else { return nil }
        all[a.id] = a
        save()
        return a
    }

    var pending: [Absence] { return all.values.filter { $0.stato == "in attesa" && $0.deleted != true } }

    // MARK: Chiusure collettive

    func addClosure(nome: String, dal: String, al: String, by: String) -> Closure? {
        guard let k = PresenzeAdmin.shared.key else { return nil }
        var c = Closure(id: UUID().uuidString, nome: nome, dal: dal, al: al, by: by, at: DateText.isoStamp.string(from: Date()))
        c.sig = PresenzeCrypto.sign(c.signedText, with: k)?.base64EncodedString()
        guard c.sig != nil else { return nil }
        closures[c.id] = c
        save()
        return c
    }

    func deleteClosure(_ id: String, by: String) -> Closure? {
        guard let k = PresenzeAdmin.shared.key, var c = closures[id] else { return nil }
        c.deleted = true
        c.by = by
        c.at = DateText.isoStamp.string(from: Date())
        c.sig = PresenzeCrypto.sign(c.signedText, with: k)?.base64EncodedString()
        guard c.sig != nil else { return nil }
        closures[id] = c
        save()
        return c
    }

    /// Chiusure arrivate da un altro Mac: solo con firma valida; vince la più recente.
    func mergeClosures(_ list: [Closure]) {
        var changed = false
        for c in list where c.verified {
            if let cur = closures[c.id], !Assenze.newer(c, than: cur) { continue }
            closures[c.id] = c
            changed = true
        }
        if changed { save() }
    }

    var activeClosures: [Closure] {
        return closures.values.filter { $0.deleted != true }.sorted { $0.dal < $1.dal }
    }

    /// Chiusura in corso o entro 30 giorni (per il menu).
    func upcomingClosure() -> Closure? {
        let today = DateText.iso.string(from: Date())
        let limit = DateText.iso.string(from: Date().addingTimeInterval(30 * 86400))
        return activeClosures.first { $0.al >= today && $0.dal <= limit }
    }

    func closure(on day: String) -> Closure? {
        return activeClosures.first { day >= $0.dal && day <= $0.al }
    }

    // MARK: Utilità date

    static func days(_ from: String, _ to: String) -> [String] {
        guard var d = DateText.iso.date(from: from), let end = DateText.iso.date(from: to), d <= end else { return [] }
        var out: [String] = []
        let cal = Calendar.current
        while d <= end && out.count < 400 {
            out.append(DateText.iso.string(from: d))
            guard let n = cal.date(byAdding: .day, value: 1, to: d) else { break }
            d = n
        }
        return out
    }

    static func isWeekend(_ day: String) -> Bool {
        guard let d = DateText.iso.date(from: day) else { return false }
        let w = Calendar.current.component(.weekday, from: d)
        return w == 1 || w == 7
    }
}

// MARK: - Finestre

/// Riquadro con selettori di data per le finestre di richiesta.
private func datePicker(_ date: Date, time: Bool) -> NSDatePicker {
    let p = NSDatePicker(frame: .zero)
    p.datePickerStyle = .textFieldAndStepper
    p.datePickerElements = time ? [.hourMinute] : [.yearMonthDay]
    p.locale = Locale(identifier: "it_IT")
    p.dateValue = date
    return p
}

private func label(_ s: String) -> NSTextField {
    let l = NSTextField(labelWithString: s)
    l.font = Style.font(12)
    return l
}

private func hhmm(_ d: Date) -> String {
    let c = Calendar.current.dateComponents([.hour, .minute], from: d)
    return String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0)
}

enum AssenzeDialogs {
    /// Richiesta di ferie, permesso o altro (dal giorno corrente in poi).
    static func request() {
        let core = AppCore.shared
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 320, height: 176))
        let tipo = NSPopUpButton(frame: NSRect(x: 0, y: 148, width: 200, height: 26), pullsDown: false)
        tipo.addItems(withTitles: ["Ferie", "Permesso (ore)", "Altro"])
        v.addSubview(tipo)
        let l1 = label("Dal"); l1.frame = NSRect(x: 0, y: 118, width: 60, height: 18); v.addSubview(l1)
        let dal = datePicker(Date(), time: false); dal.frame = NSRect(x: 64, y: 114, width: 130, height: 26); v.addSubview(dal)
        let l2 = label("Al"); l2.frame = NSRect(x: 0, y: 88, width: 60, height: 18); v.addSubview(l2)
        let al = datePicker(Date(), time: false); al.frame = NSRect(x: 64, y: 84, width: 130, height: 26); v.addSubview(al)
        var c9 = Calendar.current.dateComponents([.year, .month, .day], from: Date()); c9.hour = 9; c9.minute = 0
        var c11 = c9; c11.hour = 11
        let l3 = label("Ore (permesso)"); l3.frame = NSRect(x: 0, y: 58, width: 100, height: 18); v.addSubview(l3)
        let da = datePicker(Calendar.current.date(from: c9) ?? Date(), time: true); da.frame = NSRect(x: 104, y: 54, width: 80, height: 26); v.addSubview(da)
        let a2 = datePicker(Calendar.current.date(from: c11) ?? Date(), time: true); a2.frame = NSRect(x: 196, y: 54, width: 80, height: 26); v.addSubview(a2)
        let l4 = label("Motivo (facoltativo per ferie e permesso)"); l4.frame = NSRect(x: 0, y: 30, width: 320, height: 18); v.addSubview(l4)
        let motivo = NSTextField(frame: NSRect(x: 0, y: 2, width: 320, height: 24)); v.addSubview(motivo)

        let a = NSAlert()
        a.messageText = "Richiedi ferie o permesso"
        a.informativeText = "La richiesta va all'ufficio, che la approva o la rifiuta. Per un permesso conta solo il giorno \"Dal\" con le ore indicate."
        a.addButton(withTitle: "Invia richiesta")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let today = DateText.iso.string(from: Date())
        let d1 = DateText.iso.string(from: dal.dateValue)
        var d2 = DateText.iso.string(from: al.dateValue)
        let kind = ["ferie", "permesso", "altro"][max(0, tipo.indexOfSelectedItem)]
        let why = motivo.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard d1 >= today else { core.alert("Le richieste si fanno da oggi in poi. Per un'assenza già passata parla con l'ufficio."); return }
        if kind == "permesso" { d2 = d1 }
        guard d2 >= d1 else { core.alert("La data \"Al\" deve essere uguale o successiva a \"Dal\"."); return }
        var from: String? = nil, to: String? = nil
        if kind == "permesso" {
            from = hhmm(da.dateValue); to = hhmm(a2.dateValue)
            guard let f = from, let t = to, f < t else { core.alert("L'ora di fine del permesso deve essere dopo quella di inizio."); return }
        }
        if kind == "altro" && why.isEmpty { core.alert("Per \"Altro\" indica il motivo."); return }
        core.submitAbsence(tipo: kind, dal: d1, al: d2, oraDa: from, oraA: to, motivo: why.isEmpty ? nil : why)
    }

    /// Malattia: si può segnare anche a posteriori. Nessun dettaglio medico.
    static func malattia() {
        let core = AppCore.shared
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 260, height: 62))
        let l1 = label("Dal"); l1.frame = NSRect(x: 0, y: 38, width: 40, height: 18); v.addSubview(l1)
        let dal = datePicker(Date(), time: false); dal.frame = NSRect(x: 44, y: 34, width: 130, height: 26); v.addSubview(dal)
        let l2 = label("Al"); l2.frame = NSRect(x: 0, y: 6, width: 40, height: 18); v.addSubview(l2)
        let al = datePicker(Date(), time: false); al.frame = NSRect(x: 44, y: 2, width: 130, height: 26); v.addSubview(al)
        let a = NSAlert()
        a.messageText = "Segna malattia"
        a.informativeText = "Indica solo le date (anche passate). Non scrivere la diagnosi o altri dati sanitari: all'ufficio non servono. Il certificato segue la procedura INPS."
        a.addButton(withTitle: "Segna")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let d1 = DateText.iso.string(from: dal.dateValue)
        let d2 = DateText.iso.string(from: al.dateValue)
        guard d2 >= d1 else { core.alert("La data \"Al\" deve essere uguale o successiva a \"Dal\"."); return }
        guard Assenze.days(d1, d2).count <= 120 else { core.alert("Periodo troppo lungo: controlla le date."); return }
        core.submitAbsence(tipo: "malattia", dal: d1, al: d2, oraDa: nil, oraA: nil, motivo: nil)
    }
}

extension AssenzeDialogs {
    /// Un Mac abilitato segna smart working, ferie, malattia o un permesso per una persona.
    static func segna(persona: String, nome: String, team: String, ruolo: String?, dal d0: String, al d1: String, orario: GiornoOrario?) {
        let tipi = [("smart", "Smart working"), ("ferie", "Ferie"), ("malattia", "Malattia"), ("rol", "ROL"), ("exfest", "Ex festività"), ("altro", "Altro")]
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 360, height: 176))
        let tipo = Schede(tipi.map { $0.1 }, frame: .zero)
        tipo.frame = NSRect(x: 0, y: 146, width: tipo.fit, height: 26)
        v.setFrameSize(NSSize(width: max(360, tipo.fit), height: 176))
        v.addSubview(tipo)
        func riga(_ s: String, _ y: CGFloat) { let l = label(s); l.frame = NSRect(x: 0, y: y + 3, width: 104, height: 18); v.addSubview(l) }
        riga("Dal", 108); riga("Al", 78); riga("Ore (ROL, ex f.)", 48); riga("Nota", 8)
        let da = datePicker(DateText.iso.date(from: d0) ?? Date(), time: false); da.frame = NSRect(x: 108, y: 106, width: 130, height: 26); v.addSubview(da)
        let al = datePicker(DateText.iso.date(from: d1) ?? Date(), time: false); al.frame = NSRect(x: 108, y: 76, width: 130, height: 26); v.addSubview(al)
        func ora(_ m: Int) -> Date { return Calendar.current.date(bySettingHour: m / 60, minute: m % 60, second: 0, of: Date()) ?? Date() }
        let h0 = datePicker(ora(orario?.da ?? 540), time: true); h0.frame = NSRect(x: 108, y: 46, width: 80, height: 26); v.addSubview(h0)
        let h1 = datePicker(ora(orario?.pDa ?? min(1439, (orario?.da ?? 540) + 120)), time: true); h1.frame = NSRect(x: 200, y: 46, width: 80, height: 26); v.addSubview(h1)
        let nota = NSTextField(frame: NSRect(x: 108, y: 8, width: 252, height: 24)); nota.placeholderString = "facoltativa"; v.addSubview(nota)

        let a = NSAlert()
        a.messageText = "Segna per " + nome
        a.informativeText = "Vale subito, firmato da questo Mac, e la persona lo vede tra le sue richieste. In smart working contano le ore timbrate, senza ritardi e senza saldo. ROL ed ex festività valgono per un giorno solo, con le ore indicate. Per la malattia non scrivere la diagnosi."
        a.addButton(withTitle: "Segna")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let scelto = tipi[max(0, min(tipi.count - 1, tipo.selectedSegment))].0
        let causale = ["rol", "exfest"].contains(scelto) ? scelto : nil, k = causale == nil ? scelto : "permesso"
        let x = DateText.iso.string(from: da.dateValue), y = k == "permesso" ? x : DateText.iso.string(from: al.dateValue)
        let why = nota.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard y >= x else { AppCore.shared.alert("La data \"Al\" deve essere uguale o successiva a \"Dal\"."); return }
        guard Assenze.days(x, y).count <= 366 else { AppCore.shared.alert("Periodo troppo lungo: controlla le date."); return }
        var o0: String? = nil, o1: String? = nil
        if k == "permesso" {
            o0 = hhmm(h0.dateValue); o1 = hhmm(h1.dateValue)
            guard let f = o0, let t = o1, f < t else { AppCore.shared.alert("L'ora di fine del permesso deve essere dopo quella di inizio."); return }
        }
        if k == "altro" && why.isEmpty { AppCore.shared.alert("Per \"Altro\" indica il motivo nella nota."); return }
        AppCore.shared.segnaAssenza(persona: persona, nome: nome, team: team, ruolo: ruolo, tipo: k, dal: x, al: y, oraDa: o0, oraA: o1, motivo: why.isEmpty ? nil : why, causale: causale)
    }
}

/// Le mie richieste (dipendente): elenco con stato e annullamento delle richieste ancora da decidere.
final class MieRichiesteWindowController: NSObject, NSTableViewDataSource, NSTableViewDelegate {
    static let shared = MieRichiesteWindowController()
    private var window: NSWindow!
    private let table = PaperTable()
    private let cifre = CifreView(frame: .zero)
    private let empty = EmptyNote(.calendar, "Nessuna richiesta", "Ferie, permessi e malattie si chiedono dal menu di Hyper+.")
    private var rows: [Absence] = []
    /// Le prove grafiche ne mettono di inventate.
    var fonte: () -> [Absence] = { Array(Assenze.shared.mine.values) }

    override init() {
        super.init()
        let W: CGFloat = 760, H: CGFloat = 460
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.titled, .closable, .resizable],
                         backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false   // la finestra resta viva dopo la chiusura: chi la tiene non punta a memoria liberata
        w.title = "Le mie richieste"
        w.minSize = NSSize(width: 620, height: 320)
        w.center()
        window = w
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c
        Style.dress(w)
        _ = Style.intesta("Le mie richieste", in: c, width: 300)
        cifre.frame = NSRect(x: 330, y: H - 70, width: W - 330 - 28, height: 50)
        cifre.autoresizingMask = [.width, .minYMargin]
        c.addSubview(cifre)
        let cancel = TextButton("Annulla la richiesta selezionata", size: 12, frame: NSRect(x: 26, y: H - 90, width: 240, height: 20))
        cancel.autoresizingMask = [.minYMargin]
        cancel.onClick = { [weak self] in self?.cancelSelected() }
        c.addSubview(cancel)
        let scroll = NSScrollView(frame: NSRect(x: 18, y: 0, width: W - 18, height: H - 102))
        Style.tavola(table, in: scroll, [("tipo", "Tipo", 100), ("per", "Periodo", 180), ("stato", "Stato", 120), ("nota", "Note", 260)])
        table.dataSource = self
        table.delegate = self
        c.addSubview(scroll)
        empty.cover(scroll)
        NotificationCenter.default.addObserver(self, selector: #selector(reload), name: .assenzeChanged, object: nil)
        w.restoreFrame("HyperplusMieRichieste")   // dopo i contenuti: così si ridimensionano con la finestra
    }

    func show() {
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    @objc private func reload() {
        rows = fonte().filter { $0.deleted != true }.sorted { $0.dal > $1.dal }
        let attesa = rows.filter { $0.stato == "in attesa" }.count, ok = rows.filter { $0.stato == "approvata" }.count
        cifre.cifre = rows.isEmpty ? [] : [Cifra(valore: String(ok), sotto: ok == 1 ? "richiesta\napprovata" : "richieste\napprovate"),
                                           Cifra(valore: String(attesa), sotto: "in attesa\ndi risposta")]
        empty.isHidden = !rows.isEmpty
        table.reloadData()
    }

    private func cancelSelected() {
        let i = table.selectedRow
        guard i >= 0, i < rows.count else { return }
        let a = rows[i]
        guard a.stato == "in attesa" || a.stato == "comunicata" else {
            AppCore.shared.alert("Questa richiesta è già stata decisa: per cambiarla parla con l'ufficio.")
            return
        }
        AppCore.shared.cancelAbsence(a.id)
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let a = rows[row]
        let id = tableColumn?.identifier.rawValue ?? ""
        let text: String
        switch id {
        case "tipo": text = a.titolo
        case "per": text = a.periodText
        case "stato": text = a.stato
        default:
            var parts: [String] = []
            if let m = a.motivo, !m.isEmpty { parts.append(m) }
            if let d = a.decisoDa { parts.append("da " + d) }
            if let n = a.nota, !n.isEmpty { parts.append(n) }
            text = parts.joined(separator: " · ")
        }
        if id == "stato" { return StatoView(a.stato) }
        return Style.cella(text, id == "tipo" ? 14 : 13, medium: id == "tipo", color: id == "nota" ? Style.muted : Style.ink, tip: id == "nota" && !text.isEmpty ? text : nil)
    }

    func tableView(_ tableView: NSTableView, rowViewForRow row: Int) -> NSTableRowView? { return RigaView() }
}

/// Richieste di tutti (solo Mac abilitati): approva, rifiuta, elimina.
final class RichiesteWindowController: NSObject, NSTableViewDataSource, NSTableViewDelegate {
    static let shared = RichiesteWindowController()
    private var window: NSWindow!
    private let table = PaperTable()
    private let filter = Schede(["Da decidere", "Tutte"], frame: .zero)
    private let cifre = CifreView(frame: .zero)
    private let empty = EmptyNote(.calendar, "Niente da decidere")
    private var rows: [Absence] = []
    /// Le prove grafiche ne mettono di inventate: quelle vere si leggono solo su un Mac abilitato.
    var fonte: () -> [Absence] = { Array(Assenze.shared.all.values) }

    override init() {
        super.init()
        let W: CGFloat = 1040, H: CGFloat = 520
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.titled, .closable, .resizable],
                         backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false   // la finestra resta viva dopo la chiusura: chi la tiene non punta a memoria liberata
        w.title = "Ferie, permessi e malattie"
        w.minSize = NSSize(width: 760, height: 340)
        w.center()
        window = w
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c
        Style.dress(w)
        _ = Style.intesta("Ferie, permessi e malattie", in: c, width: 460)
        cifre.frame = NSRect(x: 490, y: H - 62, width: W - 490 - 28, height: 50)
        cifre.autoresizingMask = [.width, .minYMargin]
        c.addSubview(cifre)
        filter.frame = NSRect(x: 26, y: H - 99, width: filter.fit, height: 26)
        filter.target = self
        filter.action = #selector(reload)
        filter.autoresizingMask = [.minYMargin]
        c.addSubview(filter)
        var x = W - 28
        for (t, wd, act) in [("Elimina…", CGFloat(88), #selector(deleteSel)), ("Rifiuta…", 88, #selector(rejectSel)), ("Approva", 96, #selector(approveSel))] {
            x -= wd
            let b = PaperButton(t, target: self, action: act, primary: t == "Approva")
            b.frame = NSRect(x: x, y: H - 102, width: wd, height: 28)
            b.autoresizingMask = [.minXMargin, .minYMargin]
            c.addSubview(b)
            x -= 8
        }
        let scroll = NSScrollView(frame: NSRect(x: 18, y: 0, width: W - 18, height: H - 112))
        Style.tavola(table, in: scroll, [("nome", "Persona", 160), ("tipo", "Tipo", 80), ("per", "Periodo", 176), ("motivo", "Motivo", 160),
                                        ("stato", "Stato", 112), ("creata", "Inviata", 110), ("dec", "Decisione", 120)])
        table.allowsMultipleSelection = true
        table.dataSource = self
        table.delegate = self
        c.addSubview(scroll)
        empty.cover(scroll)
        NotificationCenter.default.addObserver(self, selector: #selector(reload), name: .assenzeChanged, object: nil)
        w.restoreFrame("HyperplusRichieste")   // dopo i contenuti: così si ridimensionano con la finestra
    }

    func show() {
        guard PresenzeAdmin.shared.isAdmin else { return }
        apri()
    }

    /// Senza controllo: la usano show() e le prove grafiche. Su un Mac non abilitato non c'è niente da mostrare.
    func apri() {
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    @objc private func reload() {
        let list = fonte().filter { $0.deleted != true }
        let attesa = list.filter { $0.stato == "in attesa" }.count
        cifre.cifre = [Cifra(valore: String(attesa), sotto: attesa == 1 ? "richiesta\nda decidere" : "richieste\nda decidere", viva: attesa > 0)]
        rows = (filter.selectedSegment == 0 ? list.filter { $0.stato == "in attesa" } : list).sorted { $0.creata > $1.creata }
        empty.isHidden = !rows.isEmpty
        table.reloadData()
    }

    private var selected: [Absence] {
        return table.selectedRowIndexes.filter { $0 < rows.count }.map { rows[$0] }
    }

    @objc private func approveSel() {
        let sel = selected.filter { $0.tipo != "malattia" && $0.stato != "annullata" }
        guard !sel.isEmpty else { return }
        // un permesso a ore si scala da ROL o da ex festività: il consulente li tiene separati
        var causale: String?
        let n = sel.filter { $0.tipo == "permesso" }.count
        if n > 0 {
            let da = Schede(["ROL", "Ex festività", "Non indicato"], frame: .zero)
            da.frame = NSRect(x: 0, y: 0, width: da.fit, height: 26)
            let q = NSAlert()
            q.messageText = n == 1 ? "Da dove si scala il permesso?" : "Da dove si scalano i \(n) permessi?"
            q.informativeText = "Finisce nel foglio per il consulente con la sua sigla: RO per i ROL, EO per le ex festività."
            q.accessoryView = da
            q.addButton(withTitle: "Approva")
            q.addButton(withTitle: "Annulla")
            guard q.runModal() == .alertFirstButtonReturn else { return }
            causale = ["rol", "exfest", nil][max(0, min(2, da.selectedSegment))]
        }
        for a in sel { AppCore.shared.decideAbsence(a.id, stato: "approvata", deleted: false, nota: nil, causale: a.tipo == "permesso" ? causale : nil) }
    }

    @objc private func rejectSel() {
        let sel = selected.filter { $0.tipo != "malattia" && $0.stato != "annullata" }
        guard !sel.isEmpty else {
            AppCore.shared.alert("La malattia non si approva né si rifiuta (si può solo eliminare se segnata per errore), e una richiesta annullata dal dipendente non si decide.")
            return
        }
        guard let nota = Dialogs.askTextAllowEmpty(title: "Rifiuta " + (sel.count == 1 ? "la richiesta" : "\(sel.count) richieste"),
                                                   message: "Nota per il dipendente (facoltativa).", value: "", ok: "Rifiuta") else { return }
        for a in sel { AppCore.shared.decideAbsence(a.id, stato: "rifiutata", deleted: false, nota: nota) }
    }

    @objc private func deleteSel() {
        let sel = selected
        guard !sel.isEmpty else { return }
        let a = NSAlert()
        a.messageText = "Eliminare " + (sel.count == 1 ? "la richiesta selezionata" : "\(sel.count) richieste") + "?"
        a.informativeText = "Sparisce dal resoconto su tutti i Mac abilitati; il dipendente vede che è stata eliminata."
        a.addButton(withTitle: "Elimina")
        a.addButton(withTitle: "Annulla")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        for x in sel { AppCore.shared.decideAbsence(x.id, stato: nil, deleted: true, nota: nil) }
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let a = rows[row]
        let id = tableColumn?.identifier.rawValue ?? ""
        let text: String
        switch id {
        case "nome": text = a.nome + (a.ruolo == "collaboratore" ? " (esterno)" : "")
        case "tipo": text = a.titolo
        case "per": text = a.periodText
        case "motivo": text = a.motivo ?? ""
        case "stato": text = a.stato
        case "creata": text = ResocontoWindowController.when(a.creata)
        default: text = a.decisoDa.map { $0 + ((a.nota ?? "").isEmpty ? "" : ": " + (a.nota ?? "")) } ?? ""
        }
        if id == "stato" { return StatoView(a.stato, viva: true) }
        return Style.cella(text, id == "nome" ? 14 : 13, medium: id == "nome", color: id == "creata" || id == "motivo" || id == "dec" ? Style.muted : Style.ink, tip: text)
    }

    func tableView(_ tableView: NSTableView, rowViewForRow row: Int) -> NSTableRowView? { return RigaView() }
}

/// Chiusure collettive (solo Mac abilitati): Natale, agosto, ponti.
final class ChiusureWindowController: NSObject, NSTableViewDataSource, NSTableViewDelegate {
    static let shared = ChiusureWindowController()
    private var window: NSWindow!
    private let table = PaperTable()
    private let empty = EmptyNote(.calendar, "Nessuna chiusura", "Natale, agosto, ponti: valgono per tutti i dipendenti.")
    private var rows: [Closure] = []
    /// Le prove grafiche ne mettono di inventate.
    var fonte: () -> [Closure] = { Assenze.shared.activeClosures }

    override init() {
        super.init()
        let W: CGFloat = 640, H: CGFloat = 420
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.titled, .closable, .resizable],
                         backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false   // la finestra resta viva dopo la chiusura: chi la tiene non punta a memoria liberata
        w.title = "Chiusure collettive"
        w.minSize = NSSize(width: 520, height: 300)
        w.center()
        window = w
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        c.autoresizingMask = [.width, .height]
        w.contentView = c
        Style.dress(w)
        _ = Style.intesta("Chiusure collettive", in: c, width: W - 48)
        let add = TextButton("+ Nuova chiusura", size: 12, frame: NSRect(x: 26, y: H - 90, width: 130, height: 20))
        add.autoresizingMask = [.minYMargin]
        add.onClick = { [weak self] in self?.addClosure() }
        c.addSubview(add)
        let del = TextButton("Elimina la selezionata", size: 12, frame: NSRect(x: 170, y: H - 90, width: 160, height: 20))
        del.autoresizingMask = [.minYMargin]
        del.onClick = { [weak self] in self?.deleteSelected() }
        c.addSubview(del)
        let scroll = NSScrollView(frame: NSRect(x: 18, y: 0, width: W - 18, height: H - 102))
        Style.tavola(table, in: scroll, [("nome", "Nome", 220), ("dal", "Dal", 100), ("al", "Al", 100), ("by", "Inserita da", 130)])
        table.dataSource = self
        table.delegate = self
        c.addSubview(scroll)
        empty.cover(scroll)
        NotificationCenter.default.addObserver(self, selector: #selector(reload), name: .assenzeChanged, object: nil)
    }

    func show() {
        guard PresenzeAdmin.shared.isAdmin else { return }
        apri()
    }

    /// Senza controllo: la usano show() e le prove grafiche.
    func apri() {
        reload()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    @objc private func reload() {
        rows = fonte().reversed()
        empty.isHidden = !rows.isEmpty
        table.reloadData()
    }

    private func addClosure() {
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 280, height: 92))
        let nome = NSTextField(frame: NSRect(x: 0, y: 66, width: 280, height: 24))
        nome.placeholderString = "Nome (es. Natale)"
        v.addSubview(nome)
        let l1 = label("Dal"); l1.frame = NSRect(x: 0, y: 38, width: 40, height: 18); v.addSubview(l1)
        let dal = datePicker(Date(), time: false); dal.frame = NSRect(x: 44, y: 34, width: 130, height: 26); v.addSubview(dal)
        let l2 = label("Al"); l2.frame = NSRect(x: 0, y: 6, width: 40, height: 18); v.addSubview(l2)
        let al = datePicker(Date(), time: false); al.frame = NSRect(x: 44, y: 2, width: 130, height: 26); v.addSubview(al)
        let a = NSAlert()
        a.messageText = "Nuova chiusura collettiva"
        a.informativeText = "Vale per tutti i dipendenti: compare nel loro menu e nel resoconto come ferie collettive."
        a.addButton(withTitle: "Aggiungi")
        a.addButton(withTitle: "Annulla")
        a.accessoryView = v
        a.window.initialFirstResponder = nome
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let n = nome.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        let d1 = DateText.iso.string(from: dal.dateValue), d2 = DateText.iso.string(from: al.dateValue)
        guard !n.isEmpty, d2 >= d1 else { AppCore.shared.alert("Indica un nome e un periodo valido (\"Al\" uguale o dopo \"Dal\")."); return }
        AppCore.shared.addClosure(nome: n, dal: d1, al: d2)
    }

    private func deleteSelected() {
        let i = table.selectedRow
        guard i >= 0, i < rows.count else { return }
        AppCore.shared.deleteClosure(rows[i].id)
    }

    func numberOfRows(in tableView: NSTableView) -> Int { return rows.count }

    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let c = rows[row]
        let id = tableColumn?.identifier.rawValue ?? ""
        let text: String
        switch id {
        case "nome": text = c.nome
        case "dal": text = DateText.display(c.dal)
        case "al": text = DateText.display(c.al)
        default: text = c.by
        }
        return Style.cella(text, id == "nome" ? 14 : 13, medium: id == "nome", color: id == "by" ? Style.muted : Style.ink)
    }

    func tableView(_ tableView: NSTableView, rowViewForRow row: Int) -> NSTableRowView? { return RigaView() }
}
