import Foundation

// MARK: - Dati condivisi (pratiche, da fare) sincronizzati tra tutti i Mac
//
// Ogni record è un insieme di campi. Ogni campo ricorda chi l'ha cambiato e un "timbro"
// (contatore logico + id del computer). Quando due copie si incontrano, per ogni campo
// vince il timbro più recente: così le modifiche a campi diversi della stessa riga
// non si annullano a vicenda, e l'ora sbagliata di un Mac non conta.

struct Stamp: Codable {
    var c: Int
    var n: String

    func newer(than o: Stamp) -> Bool {
        return c != o.c ? c > o.c : n > o.n
    }
}

struct FieldVal: Codable {
    var v: String
    var s: Stamp
    var by: String
    var at: Date
}

struct Rec: Codable {
    var id: String
    var col: String
    var f: [String: FieldVal]
}

extension Notification.Name {
    static let dbChanged = Notification.Name("HyperplusDBChanged")
}

final class SharedDB {
    static let shared = SharedDB()

    private(set) var recs: [String: Rec] = [:]
    private var clock = 0
    private let url: URL
    var myId = ""
    var myName = ""
    /// Società di questo Mac: si vedono solo i dati delle proprie società.
    var teams: Set<String> = ["signorotto"] {
        didSet { if teams != oldValue { NotificationCenter.default.post(name: .dbChanged, object: nil) } }
    }

    /// Le pratiche sono di Signorotto + Partners; i "Da fare" della società che li ha creati.
    static func teamOf(_ r: Rec) -> String {
        if r.col == "pratiche" { return "signorotto" }
        let t = val(r, "_team")
        return t.isEmpty ? "signorotto" : t
    }
    /// Chiamata a ogni modifica locale: AppCore la inoltra agli altri Mac.
    var onLocalChange: (([Rec]) -> Void)?

    /// shared.json esiste ma non si legge: niente scritture sopra, niente calendario, niente reset (punti 02, 23, 55).
    private(set) var loadFailed = false
    /// Modifiche locali non ancora salvate su disco: non si mandano ai colleghi finché il salvataggio non riesce.
    private var unsavedLocal = Set<String>()

    private init() {
        url = Store.shared.dir.appendingPathComponent("shared.json")
        // reset interrotto dopo aver tolto i dati ma prima di rimettere le pratiche: si riprende la copia verificata
        let staged = Store.shared.dir.deletingLastPathComponent().appendingPathComponent("Hyperplus-reset/shared.json")
        if !FileManager.default.fileExists(atPath: url.path) && FileManager.default.fileExists(atPath: staged.path) {
            try? FileManager.default.copyItem(at: staged, to: url)
        }
        switch Archivio.load(url, as: [String: Rec].self) {
        case .letto(let r): recs = r
        case .illeggibile: loadFailed = true
        case .assente: break
        }
        for r in recs.values {
            for fv in r.f.values where fv.s.c > clock { clock = fv.s.c }
        }
    }

    /// true = scritto davvero su disco.
    @discardableResult
    func save() -> Bool {
        return Archivio.write(recs, to: url)
    }

    /// Ritenta il salvataggio delle modifiche rimaste solo in memoria; se riesce, le manda ai colleghi.
    func retryUnsaved() {
        guard !unsavedLocal.isEmpty, save() else { return }
        let list = unsavedLocal.compactMap { recs[$0] }
        unsavedLocal.removeAll()
        onLocalChange?(list)
    }

    /// I dati in memoria sono completi (archivio letto o assente al primo avvio) e salvati.
    var isReliable: Bool { return !loadFailed && unsavedLocal.isEmpty }

    /// Ripristina shared.json da una copia (ultima valida o copia giornaliera) e lo ricarica.
    func restore(from copy: URL) -> Bool {
        guard let d = try? Data(contentsOf: copy), let r = try? JSONDecoder().decode([String: Rec].self, from: d) else { return false }
        Archivio.allowOverwrite(url)
        // si conserva quello che nel frattempo è arrivato dai colleghi
        let arrived = recs
        recs = r
        loadFailed = false
        for rec in r.values { for fv in rec.f.values where fv.s.c > clock { clock = fv.s.c } }
        merge(Array(arrived.values))
        let ok = save()
        NotificationCenter.default.post(name: .dbChanged, object: nil)
        return ok
    }

    static func val(_ r: Rec, _ k: String) -> String {
        return r.f[k]?.v ?? ""
    }

    func isDeleted(_ r: Rec) -> Bool {
        return SharedDB.val(r, "_del") == "1"
    }

    func records(_ col: String, deleted: Bool) -> [Rec] {
        return recs.values.filter { $0.col == col && isDeleted($0) == deleted && ($0.col == "timbrature" || teams.contains(SharedDB.teamOf($0)) || SharedDB.teamOf($0) == "tutti") }
    }

    var all: [Rec] { return Array(recs.values) }

    private func stamp() -> Stamp {
        clock += 1
        return Stamp(c: clock, n: myId)
    }

    func set(_ id: String, col: String, _ changes: [String: String]) {
        var r = recs[id] ?? Rec(id: id, col: col, f: [:])
        var changed = false
        for (k, v) in changes where r.f[k]?.v != v {
            r.f[k] = FieldVal(v: v, s: stamp(), by: myName, at: Date())
            changed = true
        }
        guard changed else { return }
        recs[id] = r
        if save() {
            onLocalChange?([r])
        } else {
            unsavedLocal.insert(id)   // resta in memoria; si ritenta e si avvisa (punto 55)
        }
        NotificationCenter.default.post(name: .dbChanged, object: nil)
    }

    /// Registra una timbratura: scritta una volta con l'ora attuale, mai modificabile.
    func timbra(kind: String) {
        let id = UUID().uuidString
        let now = Date()
        set(id, col: "timbrature", ["_del": "0", "persona": myId, "nome": myName,
                                    "team": AppCore.shared.myTeam, "ruolo": AppCore.shared.myRole ?? "",
                                    "kind": kind, "ts": isoStampNow(now), "giorno": DateText.iso.string(from: now)])
    }
    private func isoStampNow(_ d: Date) -> String { return DateText.isoStamp.string(from: d) }

    func create(_ col: String, team: String) -> String {
        let id = UUID().uuidString
        set(id, col: col, ["_del": "0", "_creato": DateText.iso.string(from: Date()), "_team": team])
        return id
    }

    /// Unisce record arrivati da un altro Mac. Restituisce true se è cambiato qualcosa.
    @discardableResult
    func merge(_ incoming: [Rec]) -> Bool {
        var changed = false
        for r in incoming {
            var cur = recs[r.id] ?? Rec(id: r.id, col: r.col, f: [:])
            var recChanged = false
            for (k, fv) in r.f {
                if fv.s.c > clock { clock = fv.s.c }
                if let mine = cur.f[k], !fv.s.newer(than: mine.s) { continue }
                cur.f[k] = fv
                recChanged = true
            }
            if recChanged || recs[r.id] == nil {
                recs[r.id] = cur
                changed = true
            }
        }
        if changed {
            save()
            NotificationCenter.default.post(name: .dbChanged, object: nil)
        }
        return changed
    }
}

// MARK: - Date: salvate come aaaa-mm-gg, mostrate come gg/mm/aaaa

enum DateText {
    static let isoStamp: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
        return f
    }()

    static let iso: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    static let it: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "dd/MM/yyyy"
        return f
    }()

    static func display(_ s: String) -> String {
        guard let d = iso.date(from: s) else { return s }
        return it.string(from: d)
    }

    /// Accetta 3/5/2026, 03/05/26, 3.5.2026, 3-5-2026, 2026-05-03. Vuoto = data cancellata. nil = non valida.
    static func parse(_ input: String) -> String? {
        let t = input.trimmingCharacters(in: .whitespacesAndNewlines)
        if t.isEmpty { return "" }
        let parts = t.components(separatedBy: CharacterSet(charactersIn: "/.-")).filter { !$0.isEmpty }
        guard parts.count == 3, let a = Int(parts[0]), let b = Int(parts[1]), var c = Int(parts[2]) else { return nil }
        var day = a, month = b
        if parts[0].count == 4 {     // aaaa-mm-gg
            day = c
            month = b
            c = a
        }
        if c < 100 { c += 2000 }
        var comps = DateComponents()
        comps.year = c
        comps.month = month
        comps.day = day
        let cal = Calendar(identifier: .gregorian)
        guard (1...12).contains(month), (1...31).contains(day), let d = cal.date(from: comps),
              cal.component(.day, from: d) == day else { return nil }
        return iso.string(from: d)
    }

    /// Ora "HH:mm" di una timbratura.
    static func hhmm(_ ts: String) -> String {
        guard let d = isoStamp.date(from: ts) else { return "" }
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "HH:mm"
        return f.string(from: d)
    }

    /// Giorni da oggi alla data (negativo = passata).
    static func days(_ s: String) -> Int? {
        guard let d = iso.date(from: s) else { return nil }
        let cal = Calendar.current
        return cal.dateComponents([.day], from: cal.startOfDay(for: Date()), to: cal.startOfDay(for: d)).day
    }

    static func daysText(_ s: String) -> String {
        guard let d = days(s) else { return "" }
        if d == 0 { return "oggi" }
        if d == 1 { return "domani" }
        if d > 1 { return "tra \(d) gg" }
        return "scaduta da \(-d) gg"
    }
}

// MARK: - Pratiche: tipo, stato e termini calcolati

enum Pratica {
    static let tipi = ["PdC", "SCIA", "SCIA alternativa al PdC", "CILA", "Altro"]
    static let stati = ["In preparazione", "Depositata", "Integrazione richiesta", "Sospesa",
                        "Rilasciata", "Lavori in corso", "Fine lavori", "Archiviata"]

    static func isPdC(_ r: Rec) -> Bool { return SharedDB.val(r, "tipo") == "PdC" }

    /// Pratiche chiuse: niente più avvisi né scadenze in calendario.
    static func closed(_ r: Rec) -> Bool {
        let s = SharedDB.val(r, "stato")
        return s == "Fine lavori" || s == "Archiviata"
    }

    /// Termine per consegnare le integrazioni chieste dal Comune: vale finché la pratica è in attesa di integrazioni o sospesa.
    /// La data la fissa la richiesta, non si calcola. Rimessa la pratica in "Depositata" (integrazioni consegnate) non conta più.
    static func attendeIntegrazioni(_ r: Rec) -> Bool {
        let s = SharedDB.val(r, "stato")
        return s == "Integrazione richiesta" || s == "Sospesa"
    }
    static func integraEntro(_ r: Rec) -> String { return attendeIntegrazioni(r) ? SharedDB.val(r, "integraEntro") : "" }

    /// Stato e termine insieme: chi scrive il termine mentre la pratica risulta solo depositata sta dicendo che è arrivata la richiesta.
    static func conTermine(_ r: Rec, _ data: String) -> [String: String] {
        let s = SharedDB.val(r, "stato")
        return !data.isEmpty && (s.isEmpty || s == "In preparazione" || s == "Depositata") ? ["stato": "Integrazione richiesta"] : [:]
    }

    static func addYears(_ iso: String, _ n: Int) -> String {
        guard let d = DateText.iso.date(from: iso),
              let e = Calendar(identifier: .gregorian).date(byAdding: .year, value: n, to: d) else { return "" }
        return DateText.iso.string(from: e)
    }

    /// Termine massimo per l'inizio lavori del PdC: 1 anno dal rilascio (art. 15, c. 2, DPR 380/2001).
    /// Solo finché i lavori non sono iniziati. Se il permesso indica un termine più breve, vale quello.
    static func inizioEntro(_ r: Rec) -> String {
        guard isPdC(r), SharedDB.val(r, "inizio").isEmpty, !closed(r) else { return "" }
        let ril = SharedDB.val(r, "approvazione")
        return ril.isEmpty ? "" : addYears(ril, 1)
    }

    /// Fine lavori del PdC: al massimo 3 anni dall'inizio (art. 15, c. 2, DPR 380/2001).
    /// La compila solo se è vuota o se era stata calcolata in automatico: una data scritta a mano
    /// (termine più breve nel titolo, proroga) non viene mai toccata.
    /// Origine della fine lavori (revisione 3, punto 15): "_fineOrig" = "auto" quando la scrive il calcolo,
    /// "manuale" quando la scrive una persona. Se mancano i dati di partenza (inizio tolto, titolo non più PdC)
    /// si toglie solo una fine sicuramente automatica; negli archivi vecchi senza "_fineOrig" non si tocca niente.
    static func autoFill(_ id: String) {
        guard let r = SharedDB.shared.recs[id] else { return }
        let inizio = SharedDB.val(r, "inizio")
        let fine = SharedDB.val(r, "fine"), auto = SharedDB.val(r, "_fineAuto"), orig = SharedDB.val(r, "_fineOrig")
        guard isPdC(r), !inizio.isEmpty else {
            if orig == "auto" && !auto.isEmpty && fine == auto {
                SharedDB.shared.set(id, col: "pratiche", ["fine": "", "_fineAuto": "", "_fineOrig": ""])
            }
            return
        }
        let want = addYears(inizio, 3)
        let isAuto = fine.isEmpty || (fine == auto && orig != "manuale")
        if isAuto && fine != want {
            SharedDB.shared.set(id, col: "pratiche", ["fine": want, "_fineAuto": want, "_fineOrig": "auto"])
        }
    }
}
