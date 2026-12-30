import Cocoa

// Confronto di immagini e votazioni.
// - "confronto": 2–6 alternative (A, B, C…), un voto a testa, voto palese o al buio.
// - "match": moodboard di molte immagini; ognuno le sfoglia e per ciascuna sceglie
//   Mi piace / Scarta / Preferita / Da approfondire. Alla fine si vedono le percentuali di consenso.
// Le immagini partono tutte insieme in un unico .zip (un solo invio, con ripresa); voti e commenti
// sono messaggi brevi che arrivano a tutti i membri della conversazione.
// Anonimato: l'app non mostra mai chi ha votato cosa, ma ogni voto parte dal Mac di chi vota.

struct Poll: Codable {
    var id: String
    var convKey: String
    var by: String
    var byName: String
    var date: Date
    var kind: String          // "confronto" | "match"
    var title: String
    var files: [String]       // nomi dei file nella cartella della votazione, in ordine
    var names: [String]       // nomi originali (didascalie)
    var blind: Bool
    var closed: Bool? = nil
    var aspects: [String]? = nil   // Compare: voci da scegliere (pavimento, divano…), ognuna da un'immagine
    var voters: [String]? = nil    // aventi diritto fissati alla creazione (punto 38); nil nelle votazioni vecchie
    var closedAt: Date? = nil      // chiusura: valgono i voti espressi prima di questo istante (punto 37)
}

struct PollVote: Codable {
    var poll: String
    var voter: String
    var choice: Int? = nil    // confronto: indice dell'immagine scelta
    var marks: [Int]? = nil   // match: per immagine 0 = da vedere, 1 = mi piace, 2 = preferita, 3 = da approfondire, -1 = scarta
    var date: Date
    var picks: [Int]? = nil       // Compare: per voce, l'immagine scelta (-1 = non ancora)
    var regions: [[Double]]? = nil // Compare: per voce, la porzione scelta [x, y, w, h] 0…1 (vuota = tutta l'immagine)
}

struct PollNote: Codable {
    var id: String
    var poll: String
    var image: Int
    var x: Double             // punto commentato, 0…1 da sinistra
    var y: Double             // 0…1 dal basso
    var text: String
    var by: String
    var byName: String
    var date: Date
}

private struct PollStore: Codable {
    var polls: [String: Poll] = [:]
    var votes: [String: [String: PollVote]] = [:]   // votazione -> votante -> voto
    var notes: [String: [PollNote]] = [:]
    var early: [String: [WireHeader]]? = nil          // voti/note/chiusure arrivati prima delle immagini (punto 37)
}

extension Notification.Name {
    static let votazioniChanged = Notification.Name("HyperplusVotazioniChanged")
}

final class Votazioni {
    static let shared = Votazioni()
    static let letters = ["A", "B", "C", "D", "E", "F", "G", "H"]
    private var core: AppCore { return AppCore.shared }
    private let base = Store.shared.dir.appendingPathComponent("votazioni", isDirectory: true)
    private var url: URL { return base.appendingPathComponent("votazioni.json") }
    private var data = PollStore()
    private var imageCache: [String: NSImage] = [:]

    private init() {
        try? FileManager.default.createDirectory(at: base, withIntermediateDirectories: true)
        if case .letto(let v) = Archivio.load(url, as: PollStore.self) { data = v }
    }

    private func save() {
        Archivio.write(data, to: url)
        NotificationCenter.default.post(name: .votazioniChanged, object: nil)
    }

    func poll(_ id: String) -> Poll? { return data.polls[id] }
    var tutte: [Poll] { return Array(data.polls.values) }
    func votes(_ id: String) -> [PollVote] { return Array((data.votes[id] ?? [:]).values) }
    func myVote(_ id: String) -> PollVote? { return data.votes[id]?[core.myId] }
    func notes(_ id: String) -> [PollNote] { return (data.notes[id] ?? []).sorted { $0.date < $1.date } }

    func folder(_ id: String) -> URL { return base.appendingPathComponent(id, isDirectory: true) }

    /// Le immagini delle votazioni possono essere render da decine di MB: si tengono in memoria solo quelle in uso.
    func forgetImages(_ pollId: String) {
        imageCache = imageCache.filter { !$0.key.hasPrefix(pollId + "/") }
    }

    func image(_ p: Poll, _ i: Int) -> NSImage? {
        guard i >= 0, i < p.files.count else { return nil }
        let k = p.id + "/" + p.files[i]
        if let im = imageCache[k] { return im }
        if imageCache.count > 24 { imageCache.removeAll() }
        let im = NSImage(contentsOf: folder(p.id).appendingPathComponent(p.files[i]))
        imageCache[k] = im
        return im
    }

    /// Quanti dovrebbero votare: i membri della conversazione, me compreso.
    func expected(_ p: Poll) -> Int {
        if let v = p.voters, !v.isEmpty { return v.count }
        guard let c = ConvRef(key: p.convKey) else { return 1 }
        switch c.kind {
        case .all: return core.store.peers.count + 1
        case .group: return core.store.groups[c.id]?.members.count ?? 1
        case .direct: return 2
        }
    }

    /// Risultati visibili: votazione chiusa, oppure hanno votato tutti; nel voto palese, dopo aver votato.
    func revealed(_ p: Poll) -> Bool {
        if p.closed == true { return true }
        let n = completedVoters(p)
        if n >= expected(p) { return true }
        if !p.blind && p.kind == "confronto" && hasCompleted(p, myVote(p.id)) { return true }
        return false
    }

    /// Ha completato il voto (stesso criterio per chat, conteggio e finestra: punto 60).
    func hasCompleted(_ p: Poll, _ v: PollVote?) -> Bool {
        guard let v = v else { return false }
        if p.kind == "match" { return (v.marks ?? []).count == p.files.count && !(v.marks ?? []).contains(0) }
        if let a = p.aspects, !a.isEmpty { return (v.picks ?? []).count == a.count && !(v.picks ?? []).contains(-1) }
        return v.choice != nil
    }

    /// Chi ha finito di votare (nel match: chi ha giudicato tutte le immagini).
    func completedVoters(_ p: Poll) -> Int {
        // solo gli aventi diritto fissati alla creazione, quando ci sono (punto 38)
        return votes(p.id).filter { v in (p.voters == nil || p.voters!.contains(v.voter)) && hasCompleted(p, v) }.count
    }

    func statusText(_ p: Poll) -> String {
        let n = completedVoters(p), e = expected(p)
        if p.closed == true { return "Chiusa · \(n) " + (n == 1 ? "voto" : "voti") }
        if revealed(p) && n >= e { return "Hanno votato tutti" }
        return (p.blind ? "Al buio · " : "") + "\(n)/\(e) hanno votato"
    }

    // MARK: Creazione e invio

    func create(kind: String, title: String, urls: [URL], blind: Bool, aspects: [String]? = nil, in c: ConvRef) {
        let id = UUID().uuidString
        let dir = folder(id)
        let fm = FileManager.default
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        var files: [String] = [], names: [String] = []
        for (i, u) in urls.enumerated() {
            let ext = u.pathExtension.lowercased()
            let name = String(format: "%02d", i + 1) + (ext.isEmpty ? "" : "." + ext)
            do { try fm.copyItem(at: u, to: dir.appendingPathComponent(name)) } catch { continue }
            files.append(name)
            names.append(u.deletingPathExtension().lastPathComponent)
        }
        guard files.count >= 2 else {
            core.alert("Servono almeno due immagini leggibili.")
            return
        }
        var p = Poll(id: id, convKey: c.key, by: core.myId, byName: core.myName, date: Date(), kind: kind,
                     title: title, files: files, names: names, blind: blind)
        p.voters = [core.myId] + core.recipients(for: c)
        if let a = aspects, !a.isEmpty { p.aspects = a }
        data.polls[id] = p
        save()
        // pacchetto unico da inviare
        let zip = Store.shared.outbox.appendingPathComponent(id, isDirectory: true).appendingPathComponent("votazione-" + String(id.prefix(8)) + ".zip")
        DispatchQueue.global(qos: .userInitiated).async {
            try? fm.createDirectory(at: zip.deletingLastPathComponent(), withIntermediateDirectories: true)
            let pr = Process()
            pr.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
            pr.arguments = ["-c", "-k", dir.path, zip.path]
            var ok = false
            do { try pr.run(); pr.waitUntilExit(); ok = pr.terminationStatus == 0 } catch {}
            DispatchQueue.main.async {
                if ok {
                    AppCore.shared.sendPoll(p, zip: zip, to: c)
                } else {
                    AppCore.shared.alert("Non riesco a preparare le immagini della votazione.")
                }
            }
        }
        PollWindowController.open(id)
    }

    /// Arrivato lo .zip di una votazione: si estrae nella sua cartella e compare in chat.
    func receiveZip(_ h: WireHeader, _ p0: Poll, _ zip: URL) {
        if data.polls[p0.id] != nil { try? FileManager.default.removeItem(at: zip); return }   // invio ritentato
        var p = p0
        let c = core.convOf(h)
        p.convKey = c.key
        let dir = folder(p.id)
        let tmp = base.appendingPathComponent("arrivo-" + UUID().uuidString, isDirectory: true)
        DispatchQueue.global(qos: .userInitiated).async {
            let fm = FileManager.default
            try? fm.createDirectory(at: tmp, withIntermediateDirectories: true)
            let pr = Process()
            pr.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
            pr.arguments = ["-x", "-k", zip.path, tmp.path]
            var ok = false
            do { try pr.run(); pr.waitUntilExit(); ok = pr.terminationStatus == 0 } catch {}
            // tutte le immagini annunciate devono esserci (punto 09)
            ok = ok && p.files.allSatisfy { fm.fileExists(atPath: tmp.appendingPathComponent($0).path) }
            if ok { try? fm.removeItem(at: dir); ok = (try? fm.moveItem(at: tmp, to: dir)) != nil }
            if ok { try? fm.removeItem(at: zip) } else { try? fm.removeItem(at: tmp) }
            DispatchQueue.main.async { [weak self] in
                guard let self = self, ok else {
                    AppCore.shared.notifySimple(title: "Votazione non importata", body: "Da " + h.fromName + ": il pacchetto delle immagini non è completo.")
                    return
                }
                self.data.polls[p.id] = p
                self.save()
                self.applyEarly(p.id)
                var item = ChatItem(id: h.msgId ?? UUID().uuidString, date: h.date ?? Date(), fromId: h.fromId, fromName: h.fromName,
                                    text: (p.kind == "match" ? "♡ Moodboard: " : "▦ Confronto: ") + p.title,
                                    fileName: nil, filePath: nil, fileSize: nil, outgoing: false)
                item.pollId = p.id
                self.core.receivedExtra(item, in: c, body: (p.kind == "match" ? "♡ Moodboard da votare: " : "▦ Confronto da votare: ") + p.title)
            }
        }
    }

    private func broadcast(_ type: String, _ p: Poll, _ fill: (inout WireHeader) -> Void) {
        guard let c = ConvRef(key: p.convKey) else { return }
        // solo agli aventi diritto che fanno ancora parte della conversazione
        let now = core.recipients(for: c)
        let to = p.voters.map { v in now.filter { v.contains($0) } } ?? now
        for peer in to {
            var h = WireHeader(type: type, fromId: core.myId, fromName: core.myName)
            h.conv = c
            if c.kind == .group { h.group = core.store.groups[c.id] }
            fill(&h)
            core.queueExtra(h, to: peer, conv: c)
        }
    }

    // MARK: Voti, commenti, chiusura

    func vote(_ pollId: String, choice: Int? = nil, marks: [Int]? = nil) {
        guard let p = data.polls[pollId], p.closed != true else { return }
        let wasRevealed = revealed(p)
        var v = data.votes[pollId]?[core.myId] ?? PollVote(poll: pollId, voter: core.myId, date: Date())
        if let ch = choice { v.choice = ch }
        if let m = marks { v.marks = m }
        v.date = Date()
        data.votes[pollId, default: [:]][core.myId] = v
        save()
        broadcast("pollvote", p) { $0.vote = v }
        if !wasRevealed && revealed(p) { revealNow(p) }
    }

    /// Compare: per la voce `aspect` sceglie l'immagine `image`, con la porzione (nil = tutta l'immagine).
    func pick(_ pollId: String, aspect: Int, image: Int, region: [Double]?) {
        guard let p = data.polls[pollId], p.closed != true, let asp = p.aspects, aspect < asp.count else { return }
        let wasRevealed = revealed(p)
        var v = data.votes[pollId]?[core.myId] ?? PollVote(poll: pollId, voter: core.myId, date: Date())
        var picks = v.picks ?? [Int](repeating: -1, count: asp.count)
        var regs = v.regions ?? [[Double]](repeating: [], count: asp.count)
        if picks.count < asp.count { picks += [Int](repeating: -1, count: asp.count - picks.count) }
        if regs.count < asp.count { regs += [[Double]](repeating: [], count: asp.count - regs.count) }
        picks[aspect] = image
        regs[aspect] = region ?? []
        v.picks = picks
        v.regions = regs
        v.date = Date()
        data.votes[pollId, default: [:]][core.myId] = v
        save()
        broadcast("pollvote", p) { $0.vote = v }
        if !wasRevealed && revealed(p) { revealNow(p) }
    }

    struct AspectResult {
        var aspect: String; var image: Int; var votes: Int; var voters: Int; var region: [Double]?; var tally: [Int]
        var undecided: String? = nil   // "nessun voto" o "pari merito tra A e B": niente vincitrice (punto 39)
    }

    /// Compare: per ogni voce l'immagine più scelta e la porzione media indicata da chi l'ha scelta.
    func aspectResults(_ p: Poll) -> [AspectResult] {
        guard let asp = p.aspects else { return [] }
        let vs = votes(p.id)
        return asp.enumerated().map { k, name in
            var t = [Int](repeating: 0, count: p.files.count)
            for v in vs { if let pk = v.picks, k < pk.count, pk[k] >= 0, pk[k] < t.count { t[pk[k]] += 1 } }
            let best = t.indices.max(by: { t[$0] < t[$1] }) ?? 0
            let top = t.indices.filter { t[$0] == t[best] }
            var und: String?
            if t[best] == 0 { und = "nessun voto" }
            else if top.count > 1 { und = "pari merito tra " + top.map { Votazioni.letters[safe: $0] ?? "\($0 + 1)" }.joined(separator: " e ") }
            let regs = vs.compactMap { v -> [Double]? in
                guard let pk = v.picks, k < pk.count, pk[k] == best, let r = v.regions, k < r.count, r[k].count == 4 else { return nil }
                return r[k]
            }
            // non la media (due riquadri lontani darebbero una zona che nessuno ha scelto) ma la selezione reale
            // più condivisa: quella che si sovrappone di più alle altre
            func overlap(_ a: [Double], _ b: [Double]) -> Double {
                let w = max(0, min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0])), h = max(0, min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]))
                return w * h
            }
            let chosen = regs.max { x, y in regs.reduce(0) { $0 + overlap(x, $1) } < regs.reduce(0) { $0 + overlap(y, $1) } }
            return AspectResult(aspect: name, image: best, votes: t[best], voters: t.reduce(0, +), region: und == nil ? chosen : nil, tally: t, undecided: und)
        }
    }

    /// Tavola riepilogativa (PDF A3 orizzontale): per ogni voce la porzione vincente.
    func summaryPDF(_ p: Poll) -> Data {
        let res = aspectResults(p)
        let v = SummaryBoard(frame: NSRect(x: 0, y: 0, width: 1190, height: 842))
        v.poll = p
        v.results = res
        return v.dataWithPDF(inside: v.bounds)
    }

    func addNote(_ pollId: String, image: Int, x: Double, y: Double, text: String) {
        guard let p = data.polls[pollId] else { return }
        let n = PollNote(id: UUID().uuidString, poll: pollId, image: image, x: x, y: y, text: text,
                         by: core.myId, byName: core.myName, date: Date())
        data.notes[pollId, default: []].append(n)
        save()
        broadcast("pollnote", p) { $0.note = n }
    }

    func close(_ pollId: String) {
        guard var p = data.polls[pollId], p.by == core.myId, p.closed != true else { return }
        p.closed = true
        p.closedAt = Date()
        data.polls[pollId] = p
        save()
        let at = p.closedAt
        broadcast("pollclose", p) { h in h.text = pollId; h.date = at }
        revealNow(p)
    }

    /// Operazioni arrivate prima del pacchetto: si conservano e si applicano una volta, dopo l'importazione (punto 37).
    private func earlyKey(_ h: WireHeader) -> String? {
        switch h.type {
        case "pollvote": return h.vote?.poll
        case "pollnote": return h.note?.poll
        case "pollclose": return h.text
        default: return nil
        }
    }

    func applyEarly(_ pollId: String) {
        guard let ops = data.early?.removeValue(forKey: pollId) else { return }
        save()
        for h in ops { receive(h) }
    }

    func receive(_ h: WireHeader) {
        if let k = earlyKey(h), data.polls[k] == nil {
            var e = data.early ?? [:]
            var list = e[k] ?? []
            if list.count < 500 { list.append(h) }
            e[k] = list
            data.early = e
            save()
            return
        }
        switch h.type {
        case "pollvote":
            guard let v = h.vote, v.voter == h.fromId, let p = data.polls[v.poll] else { return }
            if let el = p.voters, !el.contains(v.voter) { return }   // non era tra gli aventi diritto alla creazione
            // voto della stessa persona arrivato fuori ordine: vale il più recente
            if let old = data.votes[v.poll]?[v.voter], old.date > v.date { return }
            // a votazione chiusa valgono solo i voti espressi prima della chiusura (anche se arrivano dopo)
            if p.closed == true, let ca = p.closedAt, v.date > ca { return }
            let was = revealed(p)
            data.votes[v.poll, default: [:]][v.voter] = v
            save()
            if !was && revealed(p) { revealNow(p) }
        case "pollnote":
            guard let n = h.note, n.by == h.fromId, data.polls[n.poll] != nil,
                  !(data.notes[n.poll] ?? []).contains(where: { $0.id == n.id }) else { return }
            data.notes[n.poll, default: []].append(n)
            save()
        case "pollclose":
            guard let id = h.text, var p = data.polls[id], p.by == h.fromId, p.closed != true else { return }
            p.closed = true
            p.closedAt = h.date ?? Date()
            data.polls[id] = p
            save()
            revealNow(p)
        default:
            break
        }
    }

    /// Risultati svelati: se la finestra è aperta parte l'animazione, altrimenti una notifica.
    private func revealNow(_ p: Poll) {
        if let c = ConvRef(key: p.convKey) {
            core.systemLine((p.kind == "match" ? "♡ " : "▦ ") + p.title + ": risultati visibili", in: c)
        }
        if !PollWindowController.reveal(p.id) {
            core.notifySimple(title: (p.kind == "match" ? "Moodboard: " : "Confronto: ") + p.title, body: "Risultati visibili: apri la chat per vederli.")
        }
    }

    // MARK: Risultati

    /// Confronto: voti per immagine.
    func tally(_ p: Poll) -> [Int] {
        var t = [Int](repeating: 0, count: p.files.count)
        for v in votes(p.id) { if let c = v.choice, c >= 0, c < t.count { t[c] += 1 } }
        return t
    }

    struct MatchRow { var index: Int; var like: Int; var fav: Int; var deep: Int; var no: Int; var consensus: Double }

    /// Match: per immagine, consenso = (mi piace + preferita) / chi l'ha giudicata.
    func matchRows(_ p: Poll) -> [MatchRow] {
        var rows: [MatchRow] = []
        for i in 0..<p.files.count {
            var r = MatchRow(index: i, like: 0, fav: 0, deep: 0, no: 0, consensus: 0)
            for v in votes(p.id) {
                guard let m = v.marks, i < m.count else { continue }
                switch m[i] { case 1: r.like += 1; case 2: r.fav += 1; case 3: r.deep += 1; case -1: r.no += 1; default: break }
            }
            let n = r.like + r.fav + r.deep + r.no
            r.consensus = n == 0 ? 0 : Double(r.like + r.fav) / Double(n)
            rows.append(r)
        }
        return rows.sorted { $0.consensus != $1.consensus ? $0.consensus > $1.consensus : $0.fav > $1.fav }
    }

    func label(_ p: Poll, _ i: Int) -> String {
        if p.kind == "match" { return p.names[safe: i] ?? "\(i + 1)" }
        return (Votazioni.letters[safe: i] ?? "\(i + 1)") + (p.names[safe: i].map { "  ·  " + $0 } ?? "")
    }

    /// Prima finestra: tipo, titolo, immagini.
    func askNew(in c: ConvRef, match: Bool) {
        let p = NSOpenPanel()
        p.allowsMultipleSelection = true
        p.canChooseDirectories = false
        p.allowedFileTypes = ["jpg", "jpeg", "png", "tif", "tiff", "heic", "gif", "bmp", "pdf"]
        p.message = match ? "Scegli le immagini della moodboard (fino a 40)." : "Scegli da 2 a 6 immagini da confrontare (A, B, C…)."
        p.prompt = "Avanti"
        NSApp.activate(ignoringOtherApps: true)
        guard p.runModal() == .OK else { return }
        var urls = p.urls.sorted { $0.lastPathComponent.localizedStandardCompare($1.lastPathComponent) == .orderedAscending }
        let maxN = match ? 40 : 6
        if urls.count < 2 { core.alert("Servono almeno due immagini."); return }
        if urls.count > maxN { urls = Array(urls.prefix(maxN)); core.alert("Prese le prime \(maxN) immagini.") }

        let v = NSView(frame: NSRect(x: 0, y: 0, width: 320, height: match ? 30 : 116))
        let t = NSTextField(frame: NSRect(x: 0, y: v.frame.height - 26, width: 320, height: 24))
        t.placeholderString = match ? "es. Moodboard materiali hall" : "es. Inquadratura render facciata"
        v.addSubview(t)
        var blindBox: NSButton?
        var aspectsField: NSTextField?
        if !match {
            let b = NSButton(checkboxWithTitle: "Al buio: nessuno vede i voti fino alla chiusura", target: nil, action: nil)
            b.frame = NSRect(x: 0, y: 58, width: 320, height: 22)
            b.state = .on
            v.addSubview(b)
            blindBox = b
            let al = NSTextField(labelWithString: "Voci da scegliere (facoltative, separate da virgole):")
            al.font = Style.font(11)
            al.frame = NSRect(x: 0, y: 34, width: 320, height: 16)
            v.addSubview(al)
            let af = NSTextField(frame: NSRect(x: 0, y: 6, width: 320, height: 24))
            af.placeholderString = "es. Pavimento, Divano, Illuminazione, Composizione"
            v.addSubview(af)
            aspectsField = af
        }
        let a = NSAlert()
        a.messageText = match ? "Nuova moodboard (\(urls.count) immagini)" : "Nuovo confronto (\(urls.count) immagini)"
        a.informativeText = match
            ? "Ognuno sfoglia le immagini per conto suo: → mi piace, ← scarta, ↑ preferita, ↓ da approfondire. Le percentuali si vedono quando hanno finito tutti o quando chiudi."
            : "Voto al buio: i risultati compaiono solo alla chiusura (o quando hanno votato tutti) e l'app non mostra chi ha votato cosa; i voti però partono dal Mac di chi vota, quindi non è un voto anonimo in senso stretto."
        a.accessoryView = v
        a.addButton(withTitle: "Invia")
        a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = t
        guard a.runModal() == .alertFirstButtonReturn else { return }
        var title = t.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        if title.isEmpty { title = match ? "Moodboard" : "Confronto" }
        // i PDF diventano immagini (prima pagina)
        let ready = urls.map { Votazioni.imageFile($0) }
        let asp = (aspectsField?.stringValue ?? "").split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        create(kind: match ? "match" : "confronto", title: title, urls: ready, blind: match ? true : (blindBox?.state == .on),
               aspects: asp.isEmpty ? nil : Array(asp.prefix(8)), in: c)
    }

    /// PDF → PNG della prima pagina (in una cartella temporanea); le immagini restano come sono.
    static func imageFile(_ u: URL) -> URL {
        guard u.pathExtension.lowercased() == "pdf", let doc = CGPDFDocument(u as CFURL), let page = doc.page(at: 1) else { return u }
        let box = page.getBoxRect(.cropBox)
        guard box.width >= 1, box.height >= 1, box.width < 1e6, box.height < 1e6 else { return u }
        let scale = min(3000 / max(box.width, box.height), 4)
        let w = Int(box.width * scale), h = Int(box.height * scale)
        guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                                  space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return u }
        ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
        ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
        ctx.scaleBy(x: scale, y: scale)
        ctx.translateBy(x: -box.minX, y: -box.minY)
        ctx.drawPDFPage(page)
        guard let img = ctx.makeImage() else { return u }
        let out = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try? FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
        let dest = out.appendingPathComponent(u.deletingPathExtension().lastPathComponent + ".png")
        let rep = NSBitmapImageRep(cgImage: img)
        guard let png = rep.representation(using: .png, properties: [:]), (try? png.write(to: dest)) != nil else { return u }
        return dest
    }
}

extension Array {
    subscript(safe i: Int) -> Element? { return i >= 0 && i < count ? self[i] : nil }
}

// MARK: - Ingrandimento condiviso

/// Stesso ingrandimento e stesso punto per tutte le immagini della finestra.
final class ZoomState {
    var scale: CGFloat = 1
    var center = CGPoint(x: 0.5, y: 0.5)   // punto dell'immagine al centro, 0…1
    var views: [NSView] = []

    func clamp() {
        scale = min(max(scale, 1), 12)
        let h = 0.5 / scale
        center.x = min(max(center.x, h), 1 - h)
        center.y = min(max(center.y, h), 1 - h)
    }

    func changed() { clamp(); views.forEach { $0.needsDisplay = true } }
    func reset() { scale = 1; center = CGPoint(x: 0.5, y: 0.5); changed() }
}

/// Rettangolo in cui disegnare l'immagine: adattata al riquadro, poi ingrandita intorno al centro condiviso.
private func zoomedRect(_ img: NSImage, in fit: NSRect, _ z: ZoomState) -> (NSRect, NSRect) {
    let s = img.size
    guard s.width > 0, s.height > 0 else { return (fit, fit) }
    let k = min(fit.width / s.width, fit.height / s.height)
    let base = NSRect(x: fit.midX - s.width * k / 2, y: fit.midY - s.height * k / 2, width: s.width * k, height: s.height * k)
    let w = base.width * z.scale, h = base.height * z.scale
    let r = NSRect(x: base.midX - z.center.x * w, y: base.midY - z.center.y * h, width: w, height: h)
    return (base, r)
}

/// Un'immagine con lettera, ingrandimento condiviso e punti commentati.
final class ImagePane: NSView {
    var image: NSImage?
    var letter = ""
    var caption = ""
    var chosen = false
    var pins: [(n: Int, x: Double, y: Double, text: String)] = [] { didSet { updateTips() } }
    let zoom: ZoomState
    var onComment: ((Double, Double) -> Void)?
    private var dragStart: NSPoint?
    // Compare: porzioni scelte (etichetta, [x, y, w, h] 0…1, colore) e selezione con il trascinamento
    var selections: [(label: String, rect: [Double], color: NSColor)] = []
    var onSelect: (([Double]?) -> Void)?
    private var selStart: (Double, Double)?
    private var selNow: (Double, Double)?

    init(frame: NSRect, zoom: ZoomState) {
        self.zoom = zoom
        super.init(frame: frame)
        zoom.views.append(self)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    private var fitRect: NSRect { return NSRect(x: 6, y: 18, width: max(1, bounds.width - 12), height: max(1, bounds.height - 24)) }

    override func draw(_ dirtyRect: NSRect) {
        Style.ink.withAlphaComponent(0.04).setFill()
        NSBezierPath.fill(bounds)
        let fit = fitRect
        if let img = image {
            let (base, r) = zoomedRect(img, in: fit, zoom)
            NSGraphicsContext.saveGraphicsState()
            NSBezierPath(rect: base).addClip()
            img.draw(in: r, from: .zero, operation: .sourceOver, fraction: 1)
            for s in selections {
                let sr = s.rect.count == 4 ? NSRect(x: r.minX + CGFloat(s.rect[0]) * r.width, y: r.minY + CGFloat(s.rect[1]) * r.height,
                                                    width: CGFloat(s.rect[2]) * r.width, height: CGFloat(s.rect[3]) * r.height) : base.insetBy(dx: 3, dy: 3)
                s.color.withAlphaComponent(0.12).setFill(); NSBezierPath.fill(sr)
                let b = NSBezierPath(rect: sr); b.lineWidth = 2.5; s.color.setStroke(); b.stroke()
                NSAttributedString(string: " " + s.label + " ", attributes: [.font: Style.font(11, medium: true), .foregroundColor: NSColor.white,
                                                                             .backgroundColor: s.color]).draw(at: NSPoint(x: sr.minX + 3, y: sr.maxY - 18))
            }
            if let a = selStart, let b = selNow {
                let sr = NSRect(x: r.minX + CGFloat(min(a.0, b.0)) * r.width, y: r.minY + CGFloat(min(a.1, b.1)) * r.height,
                                width: CGFloat(abs(b.0 - a.0)) * r.width, height: CGFloat(abs(b.1 - a.1)) * r.height)
                let d = NSBezierPath(rect: sr); d.setLineDash([5, 3], count: 2, phase: 0); d.lineWidth = 1.5
                Style.accent.setStroke(); d.stroke()
            }
            for p in pins {
                let pt = NSPoint(x: r.minX + CGFloat(p.x) * r.width, y: r.minY + CGFloat(p.y) * r.height)
                let c = NSRect(x: pt.x - 9, y: pt.y - 9, width: 18, height: 18)
                Style.accent.setFill()
                NSBezierPath(ovalIn: c).fill()
                NSColor.white.setStroke()
                let o = NSBezierPath(ovalIn: c.insetBy(dx: 0.5, dy: 0.5)); o.lineWidth = 1; o.stroke()
                let t = NSAttributedString(string: "\(p.n)", attributes: [.font: Style.font(10, medium: true), .foregroundColor: NSColor.white])
                t.draw(at: NSPoint(x: pt.x - t.size().width / 2, y: pt.y - t.size().height / 2))
            }
            NSGraphicsContext.restoreGraphicsState()
        }
        if !letter.isEmpty {
            let t = NSAttributedString(string: " " + letter + " ", attributes: [
                .font: Style.font(13, medium: true), .foregroundColor: Style.paper, .backgroundColor: Style.ink])
            t.draw(at: NSPoint(x: 10, y: bounds.height - 24))
        }
        if !caption.isEmpty {
            let p = NSMutableParagraphStyle(); p.lineBreakMode = .byTruncatingTail
            NSAttributedString(string: caption, attributes: [.font: Style.font(10.5), .foregroundColor: Style.muted, .paragraphStyle: p])
                .draw(in: NSRect(x: 10, y: 2, width: bounds.width - 20, height: 14))
        }
        let border = NSBezierPath(rect: bounds.insetBy(dx: chosen ? 1.5 : 0.5, dy: chosen ? 1.5 : 0.5))
        border.lineWidth = chosen ? 3 : 1
        (chosen ? Style.accent : Style.ink.withAlphaComponent(0.25)).setStroke()
        border.stroke()
    }

    private func updateTips() {
        removeAllToolTips()
        needsDisplay = true
    }

    /// Punto dell'immagine (0…1) sotto il mouse.
    private func imagePoint(_ e: NSEvent) -> (Double, Double)? {
        guard let img = image else { return nil }
        let (base, r) = zoomedRect(img, in: fitRect, zoom)
        let p = convert(e.locationInWindow, from: nil)
        guard base.contains(p) else { return nil }
        return (Double((p.x - r.minX) / r.width), Double((p.y - r.minY) / r.height))
    }

    override func scrollWheel(with e: NSEvent) {
        let d = e.hasPreciseScrollingDeltas ? e.scrollingDeltaY * 0.01 : e.scrollingDeltaY * 0.08
        zoomBy(1 + d, at: e)
    }

    override func magnify(with e: NSEvent) { zoomBy(1 + e.magnification, at: e) }

    private func zoomBy(_ f: CGFloat, at e: NSEvent) {
        let before = imagePoint(e)
        zoom.scale *= f
        zoom.clamp()
        // il punto sotto il mouse resta fermo
        if let b = before, let img = image {
            let (base, _) = zoomedRect(img, in: fitRect, zoom)
            let p = convert(e.locationInWindow, from: nil)
            zoom.center.x = CGFloat(b.0) - (p.x - base.midX) / (base.width * zoom.scale)
            zoom.center.y = CGFloat(b.1) - (p.y - base.midY) / (base.height * zoom.scale)
        }
        zoom.changed()
    }

    override func mouseDown(with e: NSEvent) {
        dragStart = convert(e.locationInWindow, from: nil)
        if onSelect != nil && !e.modifierFlags.contains(.option) {   // Compare: trascina = porzione, clic = tutta l'immagine
            selStart = imagePoint(e)
            selNow = selStart
            return
        }
        if e.clickCount == 2 { zoom.reset() }
    }

    override func mouseUp(with e: NSEvent) {
        guard let a = selStart, let f = onSelect else { return }
        let b = selNow ?? a
        selStart = nil
        selNow = nil
        let w = abs(b.0 - a.0), h = abs(b.1 - a.1)
        f(w < 0.03 || h < 0.03 ? nil : [max(0, min(a.0, b.0)), max(0, min(a.1, b.1)), min(1, w), min(1, h)])
        needsDisplay = true
    }

    override func mouseDragged(with e: NSEvent) {
        if selStart != nil {
            if let p = imagePoint(e) { selNow = p; needsDisplay = true }
            return
        }
        guard let s = dragStart, let img = image else { return }
        let p = convert(e.locationInWindow, from: nil)
        let (base, _) = zoomedRect(img, in: fitRect, zoom)
        zoom.center.x -= (p.x - s.x) / (base.width * zoom.scale)
        zoom.center.y -= (p.y - s.y) / (base.height * zoom.scale)
        dragStart = p
        zoom.changed()
    }

    override func menu(for e: NSEvent) -> NSMenu? {
        guard onComment != nil, let pt = imagePoint(e) else { return nil }
        let m = NSMenu()
        let i = NSMenuItem(title: "Commenta questo punto…", action: #selector(commentHere(_:)), keyEquivalent: "")
        i.target = self
        i.representedObject = [pt.0, pt.1]
        m.addItem(i)
        return m
    }

    @objc private func commentHere(_ sender: NSMenuItem) {
        guard let a = sender.representedObject as? [Double], a.count == 2 else { return }
        onComment?(a[0], a[1])
    }
}

/// Due immagini sovrapposte con un divisore scorrevole.
final class SplitPane: NSView {
    var left: NSImage?
    var right: NSImage?
    var leftLabel = "A"
    var rightLabel = "B"
    var divider: CGFloat = 0.5
    let zoom: ZoomState
    private var mode = 0   // 1 = sposta il divisore, 2 = sposta l'immagine
    private var last: NSPoint?

    init(frame: NSRect, zoom: ZoomState) {
        self.zoom = zoom
        super.init(frame: frame)
        zoom.views.append(self)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    private var fit: NSRect { return bounds.insetBy(dx: 6, dy: 6) }

    override func draw(_ dirtyRect: NSRect) {
        Style.ink.withAlphaComponent(0.04).setFill()
        NSBezierPath.fill(bounds)
        let x = bounds.minX + bounds.width * divider
        if let r = right {
            let (base, rr) = zoomedRect(r, in: fit, zoom)
            NSGraphicsContext.saveGraphicsState()
            NSBezierPath(rect: base).addClip()
            r.draw(in: rr, from: .zero, operation: .sourceOver, fraction: 1)
            NSGraphicsContext.restoreGraphicsState()
        }
        if let l = left {
            let (base, lr) = zoomedRect(l, in: fit, zoom)
            NSGraphicsContext.saveGraphicsState()
            NSBezierPath(rect: NSRect(x: base.minX, y: base.minY, width: max(0, x - base.minX), height: base.height)).addClip()
            Style.paper.setFill()
            NSBezierPath.fill(base)
            l.draw(in: lr, from: .zero, operation: .sourceOver, fraction: 1)
            NSGraphicsContext.restoreGraphicsState()
        }
        Style.paper.setFill()
        NSBezierPath.fill(NSRect(x: x - 1, y: bounds.minY, width: 2, height: bounds.height))
        Style.ink.setFill()
        let knob = NSRect(x: x - 9, y: bounds.midY - 18, width: 18, height: 36)
        NSBezierPath(roundedRect: knob, xRadius: 9, yRadius: 9).fill()
        let arrows = NSAttributedString(string: "‹›", attributes: [.font: Style.font(12, medium: true), .foregroundColor: Style.paper])
        arrows.draw(at: NSPoint(x: x - arrows.size().width / 2, y: bounds.midY - arrows.size().height / 2))
        for (t, px) in [(leftLabel, CGFloat(10)), (rightLabel, bounds.width - 30)] {
            NSAttributedString(string: " " + t + " ", attributes: [.font: Style.font(13, medium: true), .foregroundColor: Style.paper,
                                                                    .backgroundColor: Style.ink]).draw(at: NSPoint(x: px, y: bounds.height - 24))
        }
    }

    override func mouseDown(with e: NSEvent) {
        let p = convert(e.locationInWindow, from: nil)
        if e.clickCount == 2 { zoom.reset(); return }
        let x = bounds.width * divider
        mode = abs(p.x - x) < 24 || zoom.scale <= 1.01 ? 1 : 2
        last = p
        if mode == 1 { divider = min(max(p.x / bounds.width, 0), 1); needsDisplay = true }
    }

    override func mouseDragged(with e: NSEvent) {
        let p = convert(e.locationInWindow, from: nil)
        if mode == 1 {
            divider = min(max(p.x / bounds.width, 0), 1)
            needsDisplay = true
        } else if let l = last, let img = left ?? right {
            let (base, _) = zoomedRect(img, in: fit, zoom)
            zoom.center.x -= (p.x - l.x) / (base.width * zoom.scale)
            zoom.center.y -= (p.y - l.y) / (base.height * zoom.scale)
            zoom.changed()
        }
        last = p
    }

    override func scrollWheel(with e: NSEvent) {
        let d = e.hasPreciseScrollingDeltas ? e.scrollingDeltaY * 0.01 : e.scrollingDeltaY * 0.08
        zoom.scale *= 1 + d
        zoom.changed()
    }

    override func magnify(with e: NSEvent) {
        zoom.scale *= 1 + e.magnification
        zoom.changed()
    }
}

/// Barre dei risultati, che crescono quando si svelano.
final class BarsView: NSView {
    var rows: [(label: String, value: Double, text: String, best: Bool)] = []
    private var progress: CGFloat = 1
    private var timer: Timer?

    override var isFlipped: Bool { return true }

    func animate() {
        progress = 0
        timer?.invalidate()
        let start = Date()
        timer = Timer.scheduledTimer(withTimeInterval: 1.0 / 60, repeats: true) { [weak self] t in
            guard let self = self else { t.invalidate(); return }
            let x = min(1, CGFloat(Date().timeIntervalSince(start) / 0.9))
            self.progress = 1 - pow(1 - x, 3)
            self.needsDisplay = true
            if x >= 1 { t.invalidate() }
        }
    }

    override func draw(_ dirtyRect: NSRect) {
        var y: CGFloat = 4
        let maxV = max(rows.map { $0.value }.max() ?? 1, 0.0001)
        for r in rows {
            let p = NSMutableParagraphStyle(); p.lineBreakMode = .byTruncatingTail
            NSAttributedString(string: r.label, attributes: [.font: Style.font(12.5, medium: r.best), .foregroundColor: Style.ink, .paragraphStyle: p])
                .draw(in: NSRect(x: 0, y: y, width: bounds.width - 60, height: 15))
            NSAttributedString(string: r.text, attributes: [.font: Style.font(12.5, medium: r.best), .foregroundColor: r.best ? Style.accent : Style.muted])
                .draw(at: NSPoint(x: bounds.width - 56, y: y))
            let w = (bounds.width) * CGFloat(r.value / maxV) * progress
            Style.ink.withAlphaComponent(0.08).setFill()
            NSBezierPath.fill(NSRect(x: 0, y: y + 19, width: bounds.width, height: 10))
            (r.best ? Style.accent : Style.ink).setFill()
            NSBezierPath.fill(NSRect(x: 0, y: y + 19, width: w, height: 10))
            y += 42
        }
    }
}

// MARK: - Finestra della votazione

final class PollWindowController: NSObject, NSWindowDelegate {
    private static var windows: [String: PollWindowController] = [:]

    static func open(_ id: String) {
        if let w = windows[id] { w.show(); return }
        guard Votazioni.shared.poll(id) != nil else { AppCore.shared.alert("Questa votazione non è più su questo Mac."); return }
        let w = PollWindowController(id)
        windows[id] = w
        w.show()
    }

    /// true se la finestra è aperta (e allora parte l'animazione dei risultati).
    static func reveal(_ id: String) -> Bool {
        guard let w = windows[id], w.window.isVisible else { return false }
        w.rebuild(animate: true)
        return true
    }

    private let id: String
    private let window: NSWindow
    private let content = FlatPaperView(frame: .zero)
    private let zoom = ZoomState()
    private let thumbZoom = ZoomState()
    private var mode = 0        // confronto: 0 griglia, 1 due a confronto
    private var leftIdx = 0, rightIdx = 1
    private var cursor = 0      // match: immagine corrente
    private var aspectIdx = 0   // Compare: voce attiva
    static let aspectColors: [NSColor] = [NSColor(srgbRed: 0.85, green: 0.2, blue: 0.15, alpha: 1), NSColor(srgbRed: 0.15, green: 0.45, blue: 0.85, alpha: 1),
                                          NSColor(srgbRed: 0.1, green: 0.6, blue: 0.3, alpha: 1), NSColor(srgbRed: 0.85, green: 0.55, blue: 0.05, alpha: 1),
                                          NSColor(srgbRed: 0.55, green: 0.25, blue: 0.75, alpha: 1), NSColor(srgbRed: 0.1, green: 0.6, blue: 0.65, alpha: 1),
                                          NSColor(srgbRed: 0.75, green: 0.2, blue: 0.5, alpha: 1), NSColor(srgbRed: 0.4, green: 0.4, blue: 0.4, alpha: 1)]
    private var core: AppCore { return AppCore.shared }
    private var keyMonitor: Any?

    private init(_ id: String) {
        self.id = id
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1100, height: 720),
                          styleMask: [.titled, .closable, .resizable, .miniaturizable], backing: .buffered, defer: false)
        super.init()
        window.minSize = NSSize(width: 820, height: 560)
        Style.dress(window)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.contentView = content
        window.center()
        if let p = Votazioni.shared.poll(id), p.kind == "match", let v = Votazioni.shared.myVote(id), let m = v.marks {
            cursor = m.firstIndex(of: 0) ?? (m.count < p.files.count ? m.count : 0)
        }
        NotificationCenter.default.addObserver(self, selector: #selector(dataChanged), name: .votazioniChanged, object: nil)
        // match: frecce della tastiera
        keyMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] e in
            guard let self = self, self.window.isKeyWindow, let p = Votazioni.shared.poll(self.id), p.kind == "match" else { return e }
            switch e.keyCode {
            case 124: self.mark(1); return nil    // →
            case 123: self.mark(-1); return nil   // ←
            case 126: self.mark(2); return nil    // ↑
            case 125: self.mark(3); return nil    // ↓
            default: return e
            }
        }
        rebuild(animate: false)
    }

    func show() {
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    func windowWillClose(_ notification: Notification) {
        if let m = keyMonitor { NSEvent.removeMonitor(m) }
        keyMonitor = nil
        NotificationCenter.default.removeObserver(self)
        PollWindowController.windows[id] = nil
        Votazioni.shared.forgetImages(id)
    }

    func windowDidResize(_ notification: Notification) {
        rebuild(animate: false)
    }

    private var lastRevealed = false
    private var lastSignature = ""

    @objc private func dataChanged() {
        guard let p = Votazioni.shared.poll(id) else { return }
        let rev = Votazioni.shared.revealed(p)
        let sig = "\(rev)|\(Votazioni.shared.votes(id).count)|\(Votazioni.shared.notes(id).count)|\(p.closed == true)|\(Votazioni.shared.myVote(id)?.choice ?? -9)"
        guard sig != lastSignature else { return }
        rebuild(animate: rev && !lastRevealed)
    }

    // MARK: Costruzione

    @discardableResult
    private func label(_ s: String, _ size: CGFloat, medium: Bool = false, color: NSColor = Style.ink, frame: NSRect) -> NSTextField {
        let l = NSTextField(labelWithString: s)
        l.font = Style.font(size, medium: medium)
        l.textColor = color
        l.lineBreakMode = .byTruncatingTail
        l.frame = frame
        content.addSubview(l)
        return l
    }

    @discardableResult
    private func textButton(_ s: String, _ frame: NSRect, _ f: @escaping () -> Void) -> TextButton {
        let b = TextButton(s, size: 11.5, frame: frame)
        b.onClick = f
        content.addSubview(b)
        return b
    }

    private func voteButton(_ s: String, _ frame: NSRect, primary: Bool = false, _ f: @escaping () -> Void) {
        let b = PaperButton(s, primary: primary)
        b.frame = frame
        b.onPress = f
        content.addSubview(b)
    }

    func rebuild(animate: Bool) {
        guard let p = Votazioni.shared.poll(id) else { window.close(); return }
        let vz = Votazioni.shared
        let rev = vz.revealed(p)
        lastRevealed = rev
        lastSignature = "\(rev)|\(vz.votes(id).count)|\(vz.notes(id).count)|\(p.closed == true)|\(vz.myVote(id)?.choice ?? -9)"
        zoom.views = []
        thumbZoom.views = []
        content.subviews.forEach { $0.removeFromSuperview() }
        content.frame = window.contentView?.bounds ?? content.frame
        let W = content.bounds.width, H = content.bounds.height
        window.title = (p.kind == "match" ? "Moodboard · " : "Confronto · ") + p.title

        let sideW: CGFloat = 280
        label("", 19, frame: NSRect(x: 26, y: H - 62, width: W - sideW - 80, height: 42)).attributedStringValue = Style.title(p.title, size: 32)
        let who = p.by == core.myId ? "tu" : p.byName
        label("Proposto da " + who + ", " + vz.statusText(p) + (p.blind ? ". Voto al buio: risultati alla chiusura o quando hanno votato tutti" : ""), 12.5, color: Style.muted,
              frame: NSRect(x: 26, y: H - 84, width: W - sideW - 80, height: 17))

        let main = NSRect(x: 28, y: 64, width: W - sideW - 84, height: H - 64 - 134)
        if p.kind == "match" { buildMatch(p, main, rev) } else { buildConfronto(p, main) }

        // colonna destra: risultati e commenti
        let sx = W - sideW - 28
        let line = RuleView(frame: NSRect(x: sx - 14, y: 20, width: 1, height: H - 40))
        content.addSubview(line)
        label("Risultati", 14, medium: true, frame: NSRect(x: sx, y: H - 52, width: sideW, height: 20))
        content.addSubview(InkRule(frame: NSRect(x: sx + 2, y: H - 60, width: sideW, height: 1.5)))
        var y = H - 72
        if rev {
            let bars = BarsView(frame: .zero)
            if p.kind == "match" {
                let voters = vz.completedVoters(p)
                bars.rows = vz.matchRows(p).prefix(10).map { r in
                    (label: vz.label(p, r.index) + (r.consensus >= 1 && voters > 1 ? ", d’accordo tutti" : ""),
                     value: r.consensus, text: "\(Int((r.consensus * 100).rounded()))%", best: r.consensus >= 1 && voters > 1)
                }
            } else if let asp = p.aspects, !asp.isEmpty {
                bars.rows = vz.aspectResults(p).map { r in
                    let pct = r.voters == 0 ? 0 : Double(r.votes) / Double(r.voters)
                    return (label: r.aspect + " → " + (r.undecided ?? (Votazioni.letters[safe: r.image] ?? "?")), value: r.undecided == nil ? pct : 0,
                            text: "\(r.votes)/\(r.voters)", best: r.undecided == nil && pct >= 0.5)
                }
            } else {
                let t = vz.tally(p), tot = max(t.reduce(0, +), 1), best = t.max() ?? 0
                bars.rows = t.enumerated().map { i, n in
                    (label: vz.label(p, i), value: Double(n), text: "\(n) · \(Int((Double(n) / Double(tot) * 100).rounded()))%", best: n == best && n > 0)
                }
            }
            let h = CGFloat(bars.rows.count) * 42 + 6
            bars.frame = NSRect(x: sx, y: y - h, width: sideW, height: h)
            content.addSubview(bars)
            if animate { bars.animate(); if core.soundsOn { NSSound(named: "Glass")?.play() } }
            y -= h + 14
            if let asp = p.aspects, !asp.isEmpty {
                _ = textButton("Tavola riepilogativa (PDF)…", NSRect(x: sx, y: y - 18, width: sideW, height: 18)) { [weak self] in self?.exportSummary(print: false) }
                y -= 24
                if PrintPlusLink.isInstalled {
                    _ = textButton("Stampa la tavola con Print+", NSRect(x: sx, y: y - 18, width: sideW, height: 18)) { [weak self] in self?.exportSummary(print: true) }
                    y -= 24
                }
                y -= 6
            }
        } else {
            let t = p.blind ? "Al buio: i risultati compaiono quando votano tutti o quando " + (p.by == core.myId ? "chiudi la votazione." : p.byName + " la chiude.")
                            : "I risultati compaiono dopo il tuo voto."
            let l = label(t, 12.5, color: Style.muted, frame: NSRect(x: sx, y: y - 48, width: sideW, height: 46))
            l.maximumNumberOfLines = 3
            l.lineBreakMode = .byWordWrapping
            y -= 62
        }
        if p.by == core.myId && p.closed != true {
            voteButton("Chiudi e mostra i risultati", NSRect(x: sx + 2, y: y - 24, width: 200, height: 28)) { [weak self] in
                guard let self = self else { return }
                let a = NSAlert()
                a.messageText = "Chiudere la votazione?"
                a.informativeText = "Nessuno potrà più votare; i risultati diventano visibili a tutti."
                a.addButton(withTitle: "Chiudi e mostra")
                a.addButton(withTitle: "Annulla")
                if a.runModal() == .alertFirstButtonReturn { Votazioni.shared.close(self.id) }
            }
            y -= 48
        }

        // commenti sui particolari
        label("Commenti sui particolari", 14, medium: true, frame: NSRect(x: sx, y: y - 22, width: sideW, height: 20))
        content.addSubview(InkRule(frame: NSRect(x: sx + 2, y: y - 30, width: sideW, height: 1.5)))
        let notes = vz.notes(id)
        let sv = NSScrollView(frame: NSRect(x: sx, y: 20, width: sideW, height: max(60, y - 38 - 20)))
        sv.hasVerticalScroller = true
        sv.autohidesScrollers = true
        sv.drawsBackground = false
        sv.borderType = .noBorder
        let tv = NSTextView(frame: NSRect(x: 0, y: 0, width: sideW, height: 10))
        tv.isEditable = false
        tv.drawsBackground = false
        tv.isVerticallyResizable = true
        tv.textContainer?.widthTracksTextView = true
        let s = NSMutableAttributedString()
        if notes.isEmpty {
            s.append(Style.label("Clic destro su un punto di un'immagine: \u{201C}Commenta questo punto\u{201D}.", size: 12.5, color: Style.muted, spacing: 0))
        }
        for (n, note) in notes.enumerated() {
            let head = "\(n + 1)  " + (Votazioni.letters[safe: note.image].map { p.kind == "match" ? (p.names[safe: note.image] ?? $0) : $0 } ?? "") + "  ·  "
                + (note.by == core.myId ? "tu" : note.byName) + "\n"
            s.append(NSAttributedString(string: head, attributes: [.font: Style.font(11, medium: true), .foregroundColor: Style.accent]))
            s.append(NSAttributedString(string: note.text + "\n\n", attributes: [.font: Style.font(13), .foregroundColor: Style.ink]))
        }
        tv.textStorage?.setAttributedString(s)
        sv.documentView = tv
        content.addSubview(sv)

        label("Rotella o pinch ingrandisce tutte insieme, trascinando si sposta, doppio clic per vederla intera, clic destro per commentare un punto",
              11.5, color: Style.faint, frame: NSRect(x: 26, y: 20, width: W - sideW - 60, height: 14))
    }

    private func pins(_ p: Poll, _ i: Int) -> [(n: Int, x: Double, y: Double, text: String)] {
        return Votazioni.shared.notes(id).enumerated().filter { $0.element.image == i }.map { (n: $0.offset + 1, x: $0.element.x, y: $0.element.y, text: $0.element.text) }
    }

    private func commentHandler(_ i: Int) -> (Double, Double) -> Void {
        return { [weak self] x, y in
            guard let self = self else { return }
            let a = NSAlert()
            a.messageText = "Commento su questo punto"
            let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 300, height: 22))
            f.placeholderString = "es. il giunto qui è troppo marcato"
            a.accessoryView = f
            a.addButton(withTitle: "Aggiungi")
            a.addButton(withTitle: "Annulla")
            a.window.initialFirstResponder = f
            guard a.runModal() == .alertFirstButtonReturn else { return }
            let t = f.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
            if !t.isEmpty { Votazioni.shared.addNote(self.id, image: i, x: x, y: y, text: t) }
        }
    }

    private func buildConfronto(_ p: Poll, _ r: NSRect) {
        let vz = Votazioni.shared
        let n = p.files.count
        let seg = Schede(["Tutte", "Due a confronto"], frame: .zero)
        seg.target = self
        seg.action = #selector(modeChanged(_:))
        seg.selectedSegment = mode
        seg.frame = NSRect(x: r.minX, y: r.maxY + 10, width: seg.fit, height: 26)
        content.addSubview(seg)
        let mine = vz.myVote(id)?.choice
        let canVote = p.closed != true

        if mode == 1 {
            let letters = (0..<n).map { Votazioni.letters[safe: $0] ?? "\($0 + 1)" }
            let l = NSPopUpButton(frame: NSRect(x: r.minX + 240, y: r.maxY + 10, width: 70, height: 26), pullsDown: false)
            Style.flat(l); l.addItems(withTitles: letters); l.selectItem(at: leftIdx); l.target = self; l.action = #selector(leftChanged(_:))
            content.addSubview(l)
            let rr = NSPopUpButton(frame: NSRect(x: r.minX + 320, y: r.maxY + 10, width: 70, height: 26), pullsDown: false)
            Style.flat(rr); rr.addItems(withTitles: letters); rr.selectItem(at: rightIdx); rr.target = self; rr.action = #selector(rightChanged(_:))
            content.addSubview(rr)
            let sp = SplitPane(frame: NSRect(x: r.minX, y: r.minY + 34, width: r.width, height: r.height - 34), zoom: zoom)
            sp.left = vz.image(p, leftIdx); sp.right = vz.image(p, rightIdx)
            sp.leftLabel = letters[safe: leftIdx] ?? "A"; sp.rightLabel = letters[safe: rightIdx] ?? "B"
            content.addSubview(sp)
            if canVote {
                for (k, idx) in [leftIdx, rightIdx].enumerated() {
                    let t = (mine == idx ? "Hai votato " : "Vota ") + (letters[safe: idx] ?? "")
                    voteButton(t, NSRect(x: k == 0 ? r.minX : r.maxX - 120, y: r.minY, width: 120, height: 28), primary: mine == idx) {
                        Votazioni.shared.vote(self.id, choice: idx)
                    }
                }
            }
            return
        }

        // Compare: voce attiva (si sceglie in alto), trascinando su un'immagine si indica la porzione
        let asp = p.aspects ?? []
        var r = r
        if !asp.isEmpty {
            let popup = NSPopUpButton(frame: NSRect(x: r.minX + 240, y: r.maxY + 10, width: 220, height: 26), pullsDown: false)
            Style.flat(popup)
            popup.addItems(withTitles: asp.enumerated().map { k, a in
                let pk = vz.myVote(id)?.picks?[safe: k] ?? -1
                return a + (pk >= 0 ? "  ✓ " + (Votazioni.letters[safe: pk] ?? "") : "")
            })
            popup.selectItem(at: min(aspectIdx, asp.count - 1))
            popup.target = self
            popup.action = #selector(aspectChanged(_:))
            content.addSubview(popup)
            label(canVote ? "Scegli la voce, poi trascina sull'immagine la parte che preferisci (clic = tutta l'immagine; ⌥ trascina = sposta)"
                          : "Votazione chiusa.", 10.5, color: Style.muted, frame: NSRect(x: r.minX + 470, y: r.maxY + 15, width: r.width - 470, height: 14))
        }
        // griglia: 2 → affiancate, 3 → in fila, 4 → 2×2, 5–6 → 3×2
        let cols = n <= 3 ? n : (n == 4 ? 2 : 3)
        let rowsN = Int(ceil(Double(n) / Double(cols)))
        let gap: CGFloat = 10
        let cellW = (r.width - gap * CGFloat(cols - 1)) / CGFloat(cols)
        let cellH = (r.height - gap * CGFloat(rowsN - 1)) / CGFloat(rowsN)
        for i in 0..<n {
            let c = i % cols, row = i / cols
            let f = NSRect(x: r.minX + CGFloat(c) * (cellW + gap), y: r.maxY - CGFloat(row + 1) * cellH - CGFloat(row) * gap,
                           width: cellW, height: cellH)
            let pane = ImagePane(frame: NSRect(x: f.minX, y: f.minY + 36, width: f.width, height: f.height - 36), zoom: zoom)
            pane.image = vz.image(p, i)
            pane.letter = Votazioni.letters[safe: i] ?? "\(i + 1)"
            pane.caption = p.names[safe: i] ?? ""
            pane.chosen = asp.isEmpty && mine == i
            pane.pins = pins(p, i)
            pane.onComment = commentHandler(i)
            if !asp.isEmpty {
                let v = vz.myVote(id)
                pane.selections = asp.enumerated().compactMap { k, a in
                    guard let pk = v?.picks?[safe: k], pk == i else { return nil }
                    return (label: a, rect: v?.regions?[safe: k] ?? [], color: PollWindowController.aspectColors[k % PollWindowController.aspectColors.count])
                }
                if canVote {
                    pane.onSelect = { [weak self] region in
                        guard let self = self else { return }
                        Votazioni.shared.pick(self.id, aspect: self.aspectIdx, image: i, region: region)
                        if self.aspectIdx < asp.count - 1 { self.aspectIdx += 1 }   // passa alla voce successiva
                        self.rebuild(animate: false)
                    }
                }
            }
            content.addSubview(pane)
            if canVote && asp.isEmpty {
                let t = (mine == i ? "Hai votato " : "Vota ") + pane.letter
                voteButton(t, NSRect(x: f.minX, y: f.minY, width: min(150, f.width), height: 28), primary: mine == i) { [weak self] in
                    guard let self = self else { return }
                    Votazioni.shared.vote(self.id, choice: i)
                }
            }
        }
    }

    @objc private func aspectChanged(_ s: NSPopUpButton) { aspectIdx = s.indexOfSelectedItem; rebuild(animate: false) }

    @objc private func modeChanged(_ s: Schede) { mode = s.selectedSegment; rebuild(animate: false) }
    @objc private func leftChanged(_ s: NSPopUpButton) { leftIdx = s.indexOfSelectedItem; rebuild(animate: false) }
    @objc private func rightChanged(_ s: NSPopUpButton) { rightIdx = s.indexOfSelectedItem; rebuild(animate: false) }

    // MARK: Match

    private func myMarks(_ p: Poll) -> [Int] {
        var m = Votazioni.shared.myVote(id)?.marks ?? []
        if m.count < p.files.count { m += [Int](repeating: 0, count: p.files.count - m.count) }
        return m
    }

    private func mark(_ v: Int) {
        guard let p = Votazioni.shared.poll(id), p.closed != true, cursor < p.files.count else { return }
        var m = myMarks(p)
        m[cursor] = v
        cursor = m.firstIndex(of: 0) ?? p.files.count
        Votazioni.shared.vote(id, marks: m)
        rebuild(animate: false)
    }

    private func buildMatch(_ p: Poll, _ r: NSRect, _ rev: Bool) {
        let m = myMarks(p)
        let done = m.filter { $0 != 0 }.count
        if cursor < p.files.count && p.closed != true {
            label("\(min(cursor + 1, p.files.count)) di \(p.files.count)  ·  già giudicate \(done)", 11.5, medium: true, color: Style.muted,
                  frame: NSRect(x: r.minX, y: r.maxY + 8, width: 300, height: 16))
            let pane = ImagePane(frame: NSRect(x: r.minX, y: r.minY + 40, width: r.width, height: r.height - 40), zoom: zoom)
            pane.image = Votazioni.shared.image(p, cursor)
            pane.caption = p.names[safe: cursor] ?? ""
            pane.pins = pins(p, cursor)
            pane.onComment = commentHandler(cursor)
            content.addSubview(pane)
            let opts: [(String, Int)] = [("←  Scarta", -1), ("↓  Da approfondire", 3), ("↑  Preferita", 2), ("→  Mi piace", 1)]
            let bw = r.width / 4
            for (k, o) in opts.enumerated() {
                let b = PaperButton(o.0, target: self, action: #selector(markButton(_:)), primary: o.1 == 1)
                b.tag = o.1
                b.frame = NSRect(x: r.minX + CGFloat(k) * bw + 4, y: r.minY + 4, width: bw - 8, height: 30)
                content.addSubview(b)
            }
            if cursor > 0 {
                _ = textButton("‹ indietro", NSRect(x: r.maxX - 90, y: r.maxY + 8, width: 90, height: 16)) { [weak self] in
                    guard let self = self else { return }
                    self.cursor -= 1
                    self.rebuild(animate: false)
                }
            }
            return
        }
        // finito (o chiusa): miniature con il proprio giudizio
        label(p.closed == true ? "Votazione chiusa." : (rev ? "Hai finito. Ecco come la pensa lo studio." : "Hai finito. Le percentuali compaiono quando hanno finito tutti."),
              12.5, medium: true, frame: NSRect(x: r.minX, y: r.maxY + 8, width: r.width, height: 18))
        let cols = 6
        let gap: CGFloat = 8
        let cw = (r.width - gap * CGFloat(cols - 1)) / CGFloat(cols)
        let rowsMap: [Int: Votazioni.MatchRow] = Dictionary(uniqueKeysWithValues: Votazioni.shared.matchRows(p).map { ($0.index, $0) })
        for i in 0..<p.files.count {
            let c = i % cols, row = i / cols
            let f = NSRect(x: r.minX + CGFloat(c) * (cw + gap), y: r.maxY - CGFloat(row + 1) * (cw + 22) , width: cw, height: cw)
            guard f.minY > r.minY - 20 else { break }
            let pane = ImagePane(frame: f, zoom: thumbZoom)
            pane.image = Votazioni.shared.image(p, i)
            let sym = [1: "♡", 2: "★", 3: "?", -1: "✕"][m[i]] ?? "·"
            pane.letter = sym
            pane.chosen = rev && (rowsMap[i]?.consensus ?? 0) >= 1 && Votazioni.shared.completedVoters(p) > 1
            pane.caption = rev ? "\(Int(((rowsMap[i]?.consensus ?? 0) * 100).rounded()))%" : (p.names[safe: i] ?? "")
            content.addSubview(pane)
            if p.closed != true {
                let b = ClickArea(frame: f)
                b.onClick = { [weak self] in self?.cursor = i; self?.rebuild(animate: false) }
                content.addSubview(b)
            }
        }
    }

    @objc private func markButton(_ b: NSButton) { mark(b.tag) }

    private func exportSummary(print: Bool) {
        guard let p = Votazioni.shared.poll(id) else { return }
        let data = Votazioni.shared.summaryPDF(p)
        let name = AppCore.safeFileName("Tavola " + p.title + ".pdf")
        if print {
            let u = AppCore.tempFile(name)
            do { try data.write(to: u, options: .atomic) } catch { core.alert("Non riesco a preparare la tavola riepilogativa."); return }
            if let e = PrintPlusLink.print([u]) { core.alert(e) }
            return
        }
        let s = NSSavePanel()
        s.allowedFileTypes = ["pdf"]
        s.nameFieldStringValue = name
        s.beginSheetModal(for: window) { r in
            guard r == .OK, let u = s.url else { return }
            try? data.write(to: u, options: .atomic)
        }
    }
}

// MARK: - Tavola riepilogativa del Compare

/// A3 orizzontale: per ogni voce la porzione dell'immagine scelta dallo studio, con le percentuali.
final class SummaryBoard: NSView {
    var poll: Poll?
    var results: [Votazioni.AspectResult] = []
    override var isFlipped: Bool { return true }

    override func draw(_ dirtyRect: NSRect) {
        NSColor.white.setFill(); NSBezierPath.fill(bounds)
        guard let p = poll else { return }
        let ink = NSColor.black
        func t(_ s: String, _ at: NSPoint, _ size: CGFloat, bold: Bool = false, color: NSColor = .black) {
            NSAttributedString(string: s, attributes: [.font: NSFont(name: bold ? "HelveticaNeue-Medium" : "HelveticaNeue-Light", size: size) ?? NSFont.systemFont(ofSize: size),
                                                       .foregroundColor: color]).draw(at: at)
        }
        let frame = bounds.insetBy(dx: 28, dy: 28)
        let fb = NSBezierPath(rect: frame); fb.lineWidth = 1.2; ink.setStroke(); fb.stroke()
        t(p.title.uppercased(), NSPoint(x: frame.minX + 20, y: frame.minY + 16), 20, bold: true)
        t("Le preferenze dello studio, voce per voce", NSPoint(x: frame.minX + 20, y: frame.minY + 44), 11)
        let n = max(results.count, 1)
        let cols = n <= 2 ? n : (n <= 4 ? 2 : (n <= 6 ? 3 : 4))
        let rows = Int(ceil(Double(n) / Double(cols)))
        let area = NSRect(x: frame.minX + 20, y: frame.minY + 76, width: frame.width - 40, height: frame.height - 76 - 70)
        let gap: CGFloat = 16
        let cw = (area.width - gap * CGFloat(cols - 1)) / CGFloat(cols)
        let ch = (area.height - gap * CGFloat(rows - 1)) / CGFloat(rows)
        for (k, r) in results.enumerated() {
            let c = k % cols, row = k / cols
            let cell = NSRect(x: area.minX + CGFloat(c) * (cw + gap), y: area.minY + CGFloat(row) * (ch + gap), width: cw, height: ch)
            let pic = NSRect(x: cell.minX, y: cell.minY, width: cell.width, height: cell.height - 40)
            NSColor(white: 0.95, alpha: 1).setFill(); NSBezierPath.fill(pic)
            if let u = r.undecided {
                t("Nessuna preferenza univoca: " + u, NSPoint(x: pic.minX + 12, y: pic.midY - 8), 13, bold: true, color: NSColor(white: 0.4, alpha: 1))
            } else if let img = Votazioni.shared.image(p, r.image), img.size.width > 0 {
                var src = NSRect(origin: .zero, size: img.size)
                if let g = r.region, g.count == 4 {
                    src = NSRect(x: CGFloat(g[0]) * img.size.width, y: CGFloat(g[1]) * img.size.height,
                                 width: max(4, CGFloat(g[2]) * img.size.width), height: max(4, CGFloat(g[3]) * img.size.height))
                }
                let k2 = min(pic.width / src.width, pic.height / src.height)
                let dst = NSRect(x: pic.midX - src.width * k2 / 2, y: pic.midY - src.height * k2 / 2, width: src.width * k2, height: src.height * k2)
                img.draw(in: dst, from: src, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
            }
            let col = PollWindowController.aspectColors[k % PollWindowController.aspectColors.count]
            let bb = NSBezierPath(rect: pic); bb.lineWidth = 2; col.setStroke(); bb.stroke()
            let pct = r.voters == 0 ? 0 : Int((Double(r.votes) / Double(r.voters) * 100).rounded())
            t(r.aspect, NSPoint(x: cell.minX, y: pic.maxY + 6), 13, bold: true, color: col)
            t((r.undecided ?? ("dalla " + (Votazioni.letters[safe: r.image] ?? "?") + (p.names[safe: r.image].map { " · " + $0 } ?? "")))
              + "   ·   \(r.votes) voti su \(r.voters) (\(pct)%)" + (r.region != nil ? "   ·   riquadro: la scelta più condivisa" : ""),
              NSPoint(x: cell.minX, y: pic.maxY + 23), 9.5)
        }
        // cartiglio
        let cart = NSRect(x: frame.maxX - 330, y: frame.maxY - 56, width: 330, height: 56)
        let cb = NSBezierPath(rect: cart); cb.lineWidth = 1.2; ink.setStroke(); cb.stroke()
        t("SIGNOROTTO+PARTNERS", NSPoint(x: cart.minX + 10, y: cart.minY + 8), 13, bold: true)
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "dd.MM.yyyy"
        t("Compare · " + f.string(from: Date()) + " · " + Votazioni.shared.statusText(p), NSPoint(x: cart.minX + 10, y: cart.minY + 32), 9.5)
    }
}
