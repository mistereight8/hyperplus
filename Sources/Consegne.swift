import Cocoa

// Cronometro condiviso delle consegne: nelle pratiche (e nei lavori "Da fare") si indicano data e ora di
// consegna e gli elaborati fatti/totali; accanto compare "Consegna tra 2 giorni, 4 ore e 32 minuti · 14/18".
// Le consegne dei prossimi 14 giorni compaiono anche nel menu del +.

enum Consegne {
    /// Data e ora di consegna (ora facoltativa: se manca, le 18:00).
    static func due(_ r: Rec) -> Date? {
        let d = SharedDB.val(r, "consegna")
        guard !d.isEmpty, let day = DateText.iso.date(from: d) else { return nil }
        var h = 18, m = 0
        let o = SharedDB.val(r, "oraConsegna").replacingOccurrences(of: ".", with: ":")
        let p = o.split(separator: ":").compactMap { Int($0.trimmingCharacters(in: .whitespaces)) }
        if let hh = p.first, hh >= 0, hh < 24 { h = hh; m = p.count > 1 ? min(max(p[1], 0), 59) : 0 }
        return Calendar.current.date(bySettingHour: h, minute: m, second: 0, of: day)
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
        return t
    }

    /// Consegne dei prossimi giorni (pratiche e Da fare), dalla più vicina.
    static func upcoming(days: Int = 14) -> [(name: String, due: Date, progress: (Int, Int)?)] {
        let now = Date(), limit = now.addingTimeInterval(Double(days) * 86400)
        var out: [(name: String, due: Date, progress: (Int, Int)?)] = []
        let sp = AppCore.shared.isSP
        for col in ["pratiche", "todo"] where col != "pratiche" || sp {
            for r in SharedDB.shared.records(col, deleted: false) {
                guard let d = due(r), d > now.addingTimeInterval(-86400), d < limit else { continue }
                if col == "todo" && SharedDB.val(r, "fatto") == "1" { continue }
                let n = col == "pratiche" ? [SharedDB.val(r, "nome"), SharedDB.val(r, "progetto")].filter { !$0.isEmpty }.joined(separator: " · ")
                                          : SharedDB.val(r, "lavoro")
                out.append((n.isEmpty ? "Consegna" : n, d, progress(r)))
            }
        }
        return out.sorted { $0.due < $1.due }
    }
}
