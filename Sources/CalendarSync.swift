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

    func setCalendar(_ name: String?) {
        let old = calendarName
        core.store.settings.calendar = name
        core.changed()
        if name == nil, let o = old {
            removeAll(from: o)
        } else {
            sync()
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

    private func calendar(named name: String) -> EKCalendar? {
        return store.calendars(for: .event).first { $0.title == name && $0.allowsContentModifications }
    }

    /// Eventi di Hyper+ già presenti nel calendario, per chiave.
    private func existing(in cal: EKCalendar) -> [String: EKEvent] {
        var out: [String: EKEvent] = [:]
        let now = Date()
        // EventKit cerca al massimo 4 anni per volta: due finestre coprono da un anno fa a 7 anni avanti
        let year: TimeInterval = 365 * 86400
        for (a, b) in [(now - year, now + 3 * year), (now + 3 * year, now + 7 * year)] {
            let pred = store.predicateForEvents(withStart: a, end: b, calendars: [cal])
            for e in store.events(matching: pred) {
                guard let u = e.url, u.scheme == "hyperplus" else { continue }
                let key = u.host.map { $0 + u.path } ?? u.path
                if out[key] != nil { try? store.remove(e, span: .thisEvent, commit: false) } else { out[key] = e }
            }
        }
        return out
    }

    private func wanted() -> [String: Wanted] {
        var out: [String: Wanted] = [:]
        for r in SharedDB.shared.records("pratiche", deleted: false) where !Pratica.closed(r) {
            let name = [SharedDB.val(r, "nome"), SharedDB.val(r, "progetto")].filter { !$0.isEmpty }.joined(separator: " — ")
            let label = name.isEmpty ? "pratica senza nome" : name
            let tipo = SharedDB.val(r, "tipo")
            let note = "Da Hyper+ · Pratiche" + (tipo.isEmpty ? "" : " · " + tipo)
            if let d = DateText.iso.date(from: SharedDB.val(r, "fine")) {
                out["pratica/" + r.id + "/fine"] = Wanted(title: "Fine lavori · " + label, date: d, notes: note)
            }
            if let d = DateText.iso.date(from: Pratica.inizioEntro(r)) {
                out["pratica/" + r.id + "/inizio"] = Wanted(title: "Inizio lavori entro · " + label, date: d,
                                                         notes: note + "\nTermine massimo: 1 anno dal rilascio (art. 15 DPR 380/2001).")
            }
        }
        return out
    }

    func sync() {
        guard let name = calendarName else { return }
        requestAccess { [weak self] ok in
            guard let self = self, ok, let cal = self.calendar(named: name) else { return }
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
                try? self.store.save(e, span: .thisEvent, commit: false)
            }
            for (key, e) in have where want[key] == nil {
                try? self.store.remove(e, span: .thisEvent, commit: false)
            }
            try? self.store.commit()
        }
    }

    private func removeAll(from name: String) {
        requestAccess { [weak self] ok in
            guard let self = self, ok, let cal = self.calendar(named: name) else { return }
            for (_, e) in self.existing(in: cal) { try? self.store.remove(e, span: .thisEvent, commit: false) }
            try? self.store.commit()
        }
    }
}
