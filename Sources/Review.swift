import Cocoa

// Review: revisioni asincrone sulla lavagna. Ognuno annota la stessa immagine (o pagina PDF) sul proprio
// livello; i segni arrivano a tutti i membri della conversazione. Ogni livello si accende o si spegne,
// ogni osservazione si segna come risolta (lo vedono tutti).

struct ReviewMark: Codable {
    var id: String
    var msgId: String          // messaggio con il file in revisione (stesso id su tutti i Mac)
    var page: Int
    var author: String
    var authorName: String
    var kind: String
    var rgba: [Double]
    var width: Double
    var points: [[Double]]
    var text: String
    var date: Date
    var resolved: Bool? = nil
    var resolvedBy: String? = nil
    var deleted: Bool? = nil
    var rev: Int = 1

    var segno: Segno {
        let c = NSColor(srgbRed: CGFloat(rgba[safe: 0] ?? 0), green: CGFloat(rgba[safe: 1] ?? 0), blue: CGFloat(rgba[safe: 2] ?? 0), alpha: CGFloat(rgba[safe: 3] ?? 1))
        return Segno(kind: Segno.Kind(rawValue: kind) ?? .penna, color: c, width: CGFloat(width),
                     points: points.map { CGPoint(x: $0[safe: 0] ?? 0, y: $0[safe: 1] ?? 0) }, text: text)
    }
}

extension Notification.Name {
    static let reviewChanged = Notification.Name("HyperplusReview")
}

private struct ReviewStore: Codable {
    var marks: [String: [String: ReviewMark]] = [:]   // messaggio -> segno
    var convs: [String: String] = [:]                 // messaggio -> conversazione
}

final class Reviews {
    static let shared = Reviews()
    private var core: AppCore { return AppCore.shared }
    private let url = Store.shared.dir.appendingPathComponent("revisioni.json")
    private var data = ReviewStore()

    private init() {
        if case .letto(let v) = Archivio.load(url, as: ReviewStore.self) { data = v }
    }

    private func save() {
        Archivio.write(data, to: url)
        NotificationCenter.default.post(name: .reviewChanged, object: nil)
    }

    /// Segni visibili (non cancellati), in ordine di tempo.
    func marks(_ msgId: String, page: Int? = nil) -> [ReviewMark] {
        return (data.marks[msgId] ?? [:]).values.filter { $0.deleted != true && (page == nil || $0.page == page!) }
            .sorted { $0.date != $1.date ? $0.date < $1.date : $0.id < $1.id }
    }

    /// Per il Radar: osservazioni recenti raggruppate per persona e file.
    func recent(since: Date) -> [(author: String, msgId: String, convKey: String?, count: Int, date: Date)] {
        var out: [String: (author: String, msgId: String, convKey: String?, count: Int, date: Date)] = [:]
        for (msg, marks) in data.marks {
            for m in marks.values where m.deleted != true && m.date > since {
                let k = msg + "|" + m.authorName
                var e = out[k] ?? (m.authorName, msg, data.convs[msg], 0, m.date)
                e.count += 1
                if m.date > e.date { e.date = m.date }
                out[k] = e
            }
        }
        return Array(out.values)
    }

    func summary(_ msgId: String) -> (total: Int, resolved: Int, people: Int) {
        let m = marks(msgId)
        return (m.count, m.filter { $0.resolved == true }.count, Set(m.map { $0.author }).count)
    }

    func add(_ s: Segno, msgId: String, page: Int, convKey: String) {
        let c = s.color.usingColorSpace(.sRGB) ?? s.color
        let m = ReviewMark(id: UUID().uuidString, msgId: msgId, page: page, author: core.myId, authorName: core.myName, kind: s.kind.rawValue,
                           rgba: [Double(c.redComponent), Double(c.greenComponent), Double(c.blueComponent), Double(c.alphaComponent)],
                           width: Double(s.width), points: s.points.map { [Double($0.x), Double($0.y)] }, text: s.text, date: Date())
        data.convs[msgId] = convKey
        store(m)
    }

    func setResolved(_ id: String, msgId: String, _ on: Bool) {
        guard var m = data.marks[msgId]?[id] else { return }
        m.resolved = on ? true : nil
        m.resolvedBy = on ? core.myName : nil
        m.rev += 1
        store(m)
    }

    /// Solo i propri segni si cancellano.
    func delete(_ id: String, msgId: String) {
        guard var m = data.marks[msgId]?[id], m.author == core.myId else { return }
        m.deleted = true
        m.rev += 1
        store(m)
    }

    func deleteLastMine(msgId: String, page: Int) {
        if let m = marks(msgId, page: page).filter({ $0.author == core.myId }).last { delete(m.id, msgId: msgId) } else { NSSound.beep() }
    }

    private func store(_ m: ReviewMark) {
        data.marks[m.msgId, default: [:]][m.id] = m
        save()
        guard let key = data.convs[m.msgId], let c = ConvRef(key: key) else { return }
        for p in core.recipients(for: c) {
            var h = WireHeader(type: "rvmark", fromId: core.myId, fromName: core.myName)
            h.conv = c
            if c.kind == .group { h.group = core.store.groups[c.id] }
            h.rmark = m
            core.queueExtra(h, to: p, conv: c)
        }
    }

    func receive(_ h: WireHeader) {
        guard var m = h.rmark else { return }
        let old = data.marks[m.msgId]?[m.id]
        // un segno nuovo lo può mandare solo il suo autore; "risolta" chiunque; cancellare solo l'autore
        if old == nil && m.author != h.fromId { return }
        if m.deleted == true && m.author != h.fromId && old?.deleted != true { m.deleted = old?.deleted }
        if let o = old {
            // regola di unione (punto 14): la cancellazione vince sempre; a parità di revisione "risolta" vince su "aperta";
            // altrimenti vale la revisione più alta. Il disegno resta quello dell'autore.
            if o.deleted == true { return }
            if o.rev > m.rev && m.deleted != true { return }
            if o.rev == m.rev && m.deleted != true {
                if o.resolved == true && m.resolved != true { return }
                if o.resolved == m.resolved { return }
            }
            if m.author != h.fromId { m.points = o.points; m.text = o.text; m.rgba = o.rgba; m.width = o.width; m.author = o.author }
            m.rev = max(m.rev, o.rev)
        }
        data.convs[m.msgId] = core.convOf(h).key
        data.marks[m.msgId, default: [:]][m.id] = m
        save()
    }
}
