import Cocoa
import EventKit

/// Scadenze delle pratiche nel Calendario di macOS (quello iCloud dell'ufficio).
///
/// Lo fa un solo Mac: quello su cui si sceglie il calendario dal menu. Visto che in ufficio
/// siete tutti sullo stesso account iCloud, se lo facessero tutti ogni scadenza comparirebbe 15 volte.
/// Ogni evento porta un indirizzo "hyperplus://…" che lo lega alla pratica: così viene aggiornato
/// o tolto (anche se lo scrive un altro Mac) invece di essere duplicato.
final class CalendarSync {
    static let shared = CalendarSync()

    private let store = EKEventStore()
    private var pending = false
    private var core: AppCore { return AppCore.shared }

    private init() {
        NotificationCenter.default.addObserver(forName: .dbChanged, object: nil, queue: .main) { [weak self] _ in
            self?.schedule()
        }
    }

    var calendarName: String? { return core.store.settings.calendar }

    /// Chiede l'accesso al Calendario (una volta sola: poi macOS ricorda la risposta).
    func requestAccess(_ done: @escaping (Bool) -> Void) {
        let finish: (Bool, Error?) -> Void = { ok, _ in DispatchQueue.main.async { done(ok) } }
        if #available(macOS 14.0, *) {
            store.requestFullAccessToEvents(completion: finish)
        } else {
            store.requestAccess(to: .event, completion: finish)
        }
    }

    /// Elenco per il menu (aggiornato in sottofondo, senza chiedere permessi).
    private(set) var cachedNames: [String] = []

    var authorized: Bool {
        let st = EKEventStore.authorizationStatus(for: .event)
        if #available(macOS 14.0, *) { return st == .fullAccess }
        return st == .authorized
    }

    func refreshNames() {
        guard authorized else { cachedNames = []; return }
        writableCalendars { [weak self] n in self?.cachedNames = n }
    }

    /// Calendari in cui si può scrivere (per il menu).
    func writableCalendars(_ done: @escaping ([String]) -> Void) {
        requestAccess { [weak self] ok in
            guard ok, let self = self else { done([]); return }
            let names = self.store.calendars(for: .event).filter { $0.allowsContentModifications }.map { $0.title }
            done(Array(Set(names)).sorted { $0.localizedCaseInsensitiveCompare($1) == .orderedAscending })
        }
    }

    /// "Nessuno" sospende soltanto: gli eventi già scritti restano (revisione 3, punto 23). Cambiando calendario si
    /// chiede esplicitamente se togliere quelli del calendario precedente (punto 16).
    func setCalendar(_ name: String?) {
        let old = calendarName
        if let o = old { UserDefaults.standard.set(o, forKey: "hp.calendar.last") }
        core.store.settings.calendar = name
        if name != old { core.store.settings.calendarId = nil }
        core.changed()
        if let o = old, let n = name, o != n {
            countEvents(in: o) { [weak self] count in
                guard let self = self, count > 0 else { self?.sync(); return }
                let a = NSAlert()
                a.messageText = "Nel calendario \u{201C}" + o + "\u{201D} ci sono \(count) scadenze scritte da Hyper+"
                a.informativeText = "Da ora Hyper+ scrive in \u{201C}" + n + "\u{201D}. Quelle vecchie restano dove sono, a meno che tu non scelga di toglierle."
                a.addButton(withTitle: "Lasciale")
                a.addButton(withTitle: "Toglile da \u{201C}" + o + "\u{201D}")
                NSApp.activate(ignoringOtherApps: true)
                if a.runModal() == .alertSecondButtonReturn { self.removeAll(from: o) }
                self.sync()
            }
        } else if name != nil {
            sync()
        }
    }

    /// Rimozione volontaria (voce di menu separata), con anteprima del numero e conferma.
    func askRemoveAll() {
        guard let name = calendarName ?? lastCalendar else { core.alert("Non c'è un calendario scelto."); return }
        countEvents(in: name) { [weak self] count in
            guard let self = self else { return }
            guard count > 0 else { self.core.alert("Nel calendario \u{201C}" + name + "\u{201D} non ci sono scadenze di Hyper+."); return }
            let a = NSAlert()
            a.messageText = "Togliere \(count) scadenze di Hyper+ da \u{201C}" + name + "\u{201D}?"
            a.informativeText = "Si tolgono solo gli eventi scritti da Hyper+ (quelli con l'indirizzo hyperplus://). Gli altri eventi del calendario non si toccano."
            a.addButton(withTitle: "Annulla")
            a.addButton(withTitle: "Togli \(count) eventi")
            a.alertStyle = .warning
            NSApp.activate(ignoringOtherApps: true)
            if a.runModal() == .alertSecondButtonReturn { self.removeAll(from: name) }
        }
    }

    private var lastCalendar: String? { return UserDefaults.standard.string(forKey: "hp.calendar.last") }

    private func countEvents(in name: String, _ done: @escaping (Int) -> Void) {
        requestAccess { [weak self] ok in
            guard let self = self, ok, let cal = self.calendar(named: name) else { done(0); return }
            done(self.existing(in: cal, dedupe: false).count)
        }
    }

    private func schedule() {
        guard calendarName != nil, !pending else { return }
        pending = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in
            self?.pending = false
            self?.sync()
        }
    }

    // MARK: - Allineamento

    private struct Wanted {
        var title: String
        var date: Date
        var notes: String
    }

    /// Calendari omonimi: si usa quello scelto la prima volta (identificativo salvato), mai uno a caso.
    private func calendar(named name: String) -> EKCalendar? {
        let all = store.calendars(for: .event).filter { $0.title == name && $0.allowsContentModifications }
        if let id = core.store.settings.calendarId, let c = all.first(where: { $0.calendarIdentifier == id }) { return c }
        if let c = all.first {
            if all.count == 1 || core.store.settings.calendarId == nil { core.store.settings.calendarId = c.calendarIdentifier }
            return c
        }
        return nil
    }

    /// Stessa finestra per la ricerca e per la scrittura (punto 16).
    private var window: (Date, Date) {
        let now = Date(), year: TimeInterval = 365 * 86400
        return (now - year, now + 7 * year)
    }

    /// Eventi di Hyper+ già presenti nel calendario, per chiave.
    private func existing(in cal: EKCalendar, dedupe: Bool = true) -> [String: EKEvent] {
        var out: [String: EKEvent] = [:]
        let (from, to) = window
        let year: TimeInterval = 365 * 86400
        // EventKit cerca al massimo 4 anni per volta: due finestre coprono da un anno fa a 7 anni avanti
        for (a, b) in [(from, from + 4 * year), (from + 4 * year, to)] {
            let pred = store.predicateForEvents(withStart: a, end: b, calendars: [cal])
            for e in store.events(matching: pred) {
                guard let u = e.url, u.scheme == "hyperplus" else { continue }
                let key = u.host.map { $0 + u.path } ?? u.path
                if out[key] != nil {
                    if dedupe, (try? store.remove(e, span: .thisEvent, commit: false)) == nil { errors += 1 }
                } else { out[key] = e }
            }
        }
        return out
    }

    private var errors = 0
    private var warnedMass = false

    private func wanted() -> [String: Wanted] {
        var out: [String: Wanted] = [:]
        for r in SharedDB.shared.records("pratiche", deleted: false) where !Pratica.closed(r) {
            let name = [SharedDB.val(r, "nome"), SharedDB.val(r, "progetto")].filter { !$0.isEmpty }.joined(separator: " — ")
            let label = name.isEmpty ? "pratica senza nome" : name
            let tipo = SharedDB.val(r, "tipo")
            let note = "Da Hyper+ · Pratiche" + (tipo.isEmpty ? "" : " · " + tipo)
            if let d = DateText.iso.date(from: SharedDB.val(r, "fine")), inWindow(d) {
                out["pratica/" + r.id + "/fine"] = Wanted(title: "Fine lavori · " + label, date: d, notes: note)
            }
            if let d = DateText.iso.date(from: Pratica.integraEntro(r)), inWindow(d) {
                out["pratica/" + r.id + "/integra"] = Wanted(title: "Integrazioni entro · " + label, date: d, notes: note + "\nTermine scritto nella richiesta di integrazioni.")
            }
            if let d = DateText.iso.date(from: Pratica.inizioEntro(r)), inWindow(d) {
                out["pratica/" + r.id + "/inizio"] = Wanted(title: "Inizio lavori entro · " + label, date: d,
                                                         notes: note + "\nTermine massimo: 1 anno dal rilascio (art. 15 DPR 380/2001).")
            }
        }
        return out
    }

    private func inWindow(_ d: Date) -> Bool { let (a, b) = window; return d >= a && d <= b }

    /// Un evento si toglie solo per un motivo confermato: pratica cancellata o chiusa, oppure quella data non c'è più
    /// in una pratica presente e leggibile. Una pratica che non si vede (reparto tolto, archivio non letto) non è un motivo.
    private func confirmedGone(_ key: String) -> Bool {
        let p = key.split(separator: "/").map(String.init)
        guard p.count == 3, p[0] == "pratica", let r = SharedDB.shared.recs[p[1]] else { return false }
        if SharedDB.shared.isDeleted(r) || Pratica.closed(r) { return true }
        if p[2] == "fine" { return DateText.iso.date(from: SharedDB.val(r, "fine")) == nil }
        if p[2] == "integra" { return DateText.iso.date(from: Pratica.integraEntro(r)) == nil }
        if p[2] == "inizio" { return DateText.iso.date(from: Pratica.inizioEntro(r)) == nil }
        return false
    }

    func sync() {
        guard let name = calendarName else { return }
        // senza il reparto Signorotto o con l'archivio non letto/non salvato non si scrive niente (punto 23)
        guard core.isSP, SharedDB.shared.isReliable else { return }
        requestAccess { [weak self] ok in
            guard let self = self, ok, let cal = self.calendar(named: name) else { return }
            self.errors = 0
            let have = self.existing(in: cal)
            let want = self.wanted()
            for (key, w) in want {
                let e = have[key] ?? EKEvent(eventStore: self.store)
                let start = Calendar.current.startOfDay(for: w.date)
                let same = have[key] != nil && e.title == w.title && e.startDate == start && e.isAllDay
                if same { continue }
                e.calendar = cal
                e.title = w.title
                e.isAllDay = true
                e.startDate = start
                e.endDate = start
                e.notes = w.notes
                e.url = URL(string: "hyperplus://" + key)
                if e.alarms?.isEmpty ?? true {
                    // avvisi un mese e una settimana prima (le 9 del mattino)
                    e.addAlarm(EKAlarm(relativeOffset: -30 * 86400 + 9 * 3600))
                    e.addAlarm(EKAlarm(relativeOffset: -7 * 86400 + 9 * 3600))
                }
                if (try? self.store.save(e, span: .thisEvent, commit: false)) == nil { self.errors += 1 }
            }
            let gone = have.filter { want[$0.key] == nil && self.confirmedGone($0.key) }
            // molte rimozioni insieme: si sospende e si avvisa invece di cancellare
            if gone.count > 5 && gone.count * 3 > have.count {
                if !self.warnedMass {
                    self.warnedMass = true
                    self.core.notifySimple(title: "Calendario: rimozioni sospese",
                                           body: "Hyper+ dovrebbe togliere \(gone.count) scadenze insieme: non l'ha fatto. Controlla le pratiche; per toglierle usa il menu.")
                }
            } else {
                for (_, e) in gone where (try? self.store.remove(e, span: .thisEvent, commit: false)) == nil { self.errors += 1 }
            }
            do { try self.store.commit() } catch { self.errors += 1 }
            if self.errors > 0 {
                self.core.notifySimple(title: "Calendario", body: "\(self.errors) scadenze non sono state scritte nel calendario: si riprova al prossimo cambiamento.")
            }
        }
    }

    private func removeAll(from name: String) {
        requestAccess { [weak self] ok in
            guard let self = self, ok, let cal = self.calendar(named: name) else { return }
            var err = 0
            for (_, e) in self.existing(in: cal, dedupe: false) where (try? self.store.remove(e, span: .thisEvent, commit: false)) == nil { err += 1 }
            do { try self.store.commit() } catch { err += 1 }
            if err > 0 { self.core.alert("Alcuni eventi non sono stati tolti (\(err)).") }
        }
    }
}
