import Cocoa

// Cronometro condiviso delle consegne: nelle pratiche (e nei lavori "Da fare") si indicano data e ora di
// consegna e gli elaborati fatti/totali; accanto compare "Consegna tra 2 giorni, 4 ore e 32 minuti · 14/18".
// Le consegne dei prossimi 14 giorni compaiono anche nel menu del +.

enum Consegne {
    /// Data e ora di consegna (ora facoltativa: se manca, le 18:00).
    static func due(_ r: Rec) -> Date? {
        let d = SharedDB.val(r, "consegna")
        guard !d.isEmpty, let day = DateText.iso.date(from: d) else { return nil }
        let t = time(r) ?? (18, 0)   // ora assente o non valida: le 18:00 (quella non valida è segnalata)
        return Calendar.current.date(bySettingHour: t.0, minute: t.1, second: 0, of: day)
    }

    /// Ora di consegna letta in modo rigoroso: "9", "9:30", "09.30". nil se assente o non valida (punto 48).
    static func time(_ r: Rec) -> (Int, Int)? {
        let o = SharedDB.val(r, "oraConsegna").trimmingCharacters(in: .whitespaces).replacingOccurrences(of: ".", with: ":")
        guard !o.isEmpty else { return nil }
        let parts = o.split(separator: ":", omittingEmptySubsequences: false).map(String.init)
        guard parts.count <= 2, let h = Int(parts[0]), (0..<24).contains(h) else { return nil }
        if parts.count == 2 {
            guard parts[1].count == 2, let m = Int(parts[1]), (0..<60).contains(m) else { return nil }
            return (h, m)
        }
        return (h, 0)
    }

    static func badTime(_ r: Rec) -> Bool {
        return !SharedDB.val(r, "oraConsegna").trimmingCharacters(in: .whitespaces).isEmpty && time(r) == nil
    }

    /// "14/18" → (14, 18)
    static func progress(_ r: Rec) -> (Int, Int)? {
        let p = SharedDB.val(r, "elaborati").split(whereSeparator: { $0 == "/" || $0 == " " || $0 == "-" }).compactMap { Int($0) }
        guard p.count == 2, p[1] > 0 else { return nil }
        return (min(p[0], p[1]), p[1])
    }

    static func remaining(_ to: Date, from now: Date = Date()) -> String {
        let s = Int(to.timeIntervalSince(now))
        if s <= 0 {
            let late = -s / 60
            return late < 60 ? "Consegna scaduta da \(late) min" : (late < 1440 ? "Consegna scaduta da \(late / 60) ore" : "Consegna scaduta da \(late / 1440) giorni")
        }
        let d = s / 86400, h = (s % 86400) / 3600, m = (s % 3600) / 60
        var parts: [String] = []
        if d > 0 { parts.append("\(d) " + (d == 1 ? "giorno" : "giorni")) }
        if h > 0 || d > 0 { parts.append("\(h) " + (h == 1 ? "ora" : "ore")) }
        parts.append("\(m) " + (m == 1 ? "minuto" : "minuti"))
        let txt = parts.count > 1 ? parts.dropLast().joined(separator: ", ") + " e " + parts.last! : parts[0]
        return "Consegna tra " + txt
    }

    /// Testo della colonna calcolata.
    static func countdown(_ r: Rec) -> String {
        guard let d = due(r) else { return "" }
        var t = remaining(d)
        if let (a, b) = progress(r) { t += "  ·  \(a)/\(b) elaborati" }
        if badTime(r) { t += "  ·  ora non valida: considerate le 18:00" }
        return t
    }

    /// Consegne dei prossimi giorni (pratiche e Da fare), dalla più vicina.
    static func upcoming(days: Int = 14) -> [(name: String, due: Date, progress: (Int, Int)?, col: String, id: String)] {
        let now = Date(), limit = now.addingTimeInterval(Double(days) * 86400)
        var out: [(name: String, due: Date, progress: (Int, Int)?, col: String, id: String)] = []
        let sp = AppCore.shared.isSP
        for col in ["pratiche", "todo"] where col != "pratiche" || sp {
            for r in SharedDB.shared.records(col, deleted: false) {
                guard let d = due(r), d > now.addingTimeInterval(-86400), d < limit else { continue }
                if col == "todo" && SharedDB.val(r, "fatto") == "1" { continue }
                if col == "pratiche" && Pratica.closed(r) { continue }   // come negli avvisi
                let n = col == "pratiche" ? [SharedDB.val(r, "nome"), SharedDB.val(r, "progetto")].filter { !$0.isEmpty }.joined(separator: " · ")
                                          : SharedDB.val(r, "lavoro")
                out.append((n.isEmpty ? "Consegna" : n, d, progress(r), col, r.id))
            }
        }
        return out.sorted { $0.due < $1.due }
    }
}
