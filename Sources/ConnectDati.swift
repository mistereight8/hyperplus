import Cocoa

/// Ciò che il telefono chiede al proprio Mac (pratiche, da fare, votazioni, decisioni). La domanda passa dal Hub, che non ne
/// tiene copia; risponde solo il Mac della stessa persona. Dal telefono si può spuntare o aggiungere un lavoro e votare: niente altro
/// si modifica. Ogni operazione porta il suo id, così ripeterla (rete caduta a metà) non fa danni.
enum ConnectDati {
    private static var core: AppCore { return AppCore.shared }

    /// Sul thread principale; `done` può arrivare da un altro thread.
    static func answer(_ op: String, _ a: [String: Any], done: @escaping ([String: Any]) -> Void) {
        switch op {
        case "lavori": done(lavori())
        case "lavoro.fatto": done(fatto(a))
        case "lavoro.nuovo": done(nuovo(a))
        case "decisioni": done(decisioni())
        case "votazioni":
            let from = Date().addingTimeInterval(-120 * 86400)
            let l = Votazioni.shared.tutte.filter { $0.date > from }.sorted { $0.date > $1.date }.prefix(60)
            done(["votazioni": l.map(votazione)])
        case "votazione.foto": foto(a, done)
        case "voto": done(voto(a))
        case "sopralluogo": done(Sopralluoghi.stato(a["id"] as? String ?? ""))
        default: done(["errore": "Questa versione di Hyper+ sul Mac non conosce la richiesta: aggiornala."])
        }
    }

    // MARK: Da fare e pratiche

    static func lavori() -> [String: Any] {
        let db = SharedDB.shared, me = core.myId
        let recent = Date().addingTimeInterval(-14 * 86400)
        func v(_ r: Rec, _ k: String) -> String { return SharedDB.val(r, k) }
        let todo: [[String: Any]] = db.records("todo", deleted: false).compactMap { r in
            let on = v(r, "fatto") == "1"
            if on, (r.f["fatto"]?.at ?? .distantPast) < recent { return nil }
            return ["id": r.id, "lavoro": v(r, "lavoro"), "progetto": v(r, "progetto"), "chi": v(r, "assegnato"), "chiId": v(r, "assegnatoId"),
                    "entro": v(r, "entro"), "consegna": v(r, "consegna"), "ora": v(r, "oraConsegna"), "note": v(r, "note"), "team": SharedDB.teamOf(r), "fatto": on]
        }
        let pratiche: [[String: Any]] = !core.isSP ? [] : db.records("pratiche", deleted: false).map { r in
            var d: [String: Any] = ["id": r.id, "inizioEntro": Pratica.inizioEntro(r), "integraEntro": Pratica.integraEntro(r), "attende": Pratica.attendeIntegrazioni(r), "ora": v(r, "oraConsegna"), "chiusa": Pratica.closed(r)]
            for k in ["nome", "progetto", "tipo", "stato", "deposito", "approvazione", "inizio", "varianti", "fine", "consegna", "elaborati", "note"] { d[k] = v(r, k) }
            return d
        }
        var people: [String: (String, [String])] = [:]
        for t in core.myTeams { for p in core.teamPeople(t) { people[p.id] = (p.name, (people[p.id]?.1 ?? []) + [t]) } }
        return ["me": me, "sp": core.isSP, "todo": todo, "pratiche": pratiche,
                "team": core.myTeams.map { ["id": $0, "nome": AppCore.teamTitle($0)] },
                "persone": people.map { ["id": $0.key, "nome": $0.value.0, "team": $0.value.1] as [String: Any] }
                    .sorted { ($0["nome"] as? String ?? "") < ($1["nome"] as? String ?? "") }]
    }

    private static func text(_ a: [String: Any], _ k: String, _ max: Int = 300) -> String {
        return String((a[k] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(max))
    }

    static func fatto(_ a: [String: Any]) -> [String: Any] {
        guard let id = a["id"] as? String, SharedDB.shared.records("todo", deleted: false).contains(where: { $0.id == id }) else {
            return ["errore": "il lavoro non c'è più sul Mac"]
        }
        SharedDB.shared.set(id, col: "todo", ["fatto": (a["on"] as? Bool ?? false) ? "1" : "0"])
        return ["ok": true]
    }

    static func nuovo(_ a: [String: Any]) -> [String: Any] {
        let what = text(a, "lavoro"), entro = text(a, "entro", 10)
        guard let id = a["id"] as? String, UUID(uuidString: id) != nil, !what.isEmpty else { return ["errore": "lavoro senza titolo"] }
        guard !SharedDB.shared.loadFailed else { return ["errore": "l'archivio di questo Mac non si legge"] }
        if SharedDB.shared.recs[id] != nil { return ["ok": true] }   // già aggiunto: la conferma si era persa
        guard entro.isEmpty || DateText.iso.date(from: entro) != nil else { return ["errore": "data non valida"] }
        let team = core.myTeams.contains(text(a, "team")) ? text(a, "team") : core.myTeam
        let who = core.teamPeople(team).first { $0.id == text(a, "chiId") }
        SharedDB.shared.set(id, col: "todo", ["_del": "0", "_creato": DateText.iso.string(from: Date()), "_team": team, "lavoro": what,
                                              "progetto": text(a, "progetto"), "entro": entro, "note": text(a, "note", 2000),
                                              "assegnatoId": who?.id ?? "", "assegnato": who?.name ?? ""])
        return ["ok": true]
    }

    // MARK: Decisioni

    static func decisioni() -> [String: Any] {
        let d = Decisioni.shared
        return ["decisioni": d.list(convKey: nil).sorted { $0.date > $1.date }.prefix(400).map { x -> [String: Any] in
            var on = false
            if case .inVigore = d.stato(x) { on = true }
            return ["id": x.id, "voce": x.voce, "testo": x.testo, "chi": x.byName, "data": Int64(x.date.timeIntervalSince1970 * 1000), "vigore": on,
                    "stato": d.statoText(x), "pratica": x.pratica ?? "", "conv": ConvRef(key: x.convKey).map { core.title($0) } ?? ""]
        }]
    }

    // MARK: Votazioni

    static func votazione(_ p: Poll) -> [String: Any] {
        let vv = Votazioni.shared, mine = vv.myVote(p.id), show = vv.revealed(p)
        var d: [String: Any] = ["id": p.id, "titolo": p.title, "tipo": p.kind, "chi": p.byName, "data": Int64(p.date.timeIntervalSince1970 * 1000), "n": p.files.count,
                                "nomi": p.names, "buio": p.blind, "chiusa": p.closed == true, "stato": vv.statusText(p), "visibile": show, "votato": vv.hasCompleted(p, mine),
                                "fuori": p.voters.map { !$0.contains(core.myId) } ?? false, "voci": p.aspects ?? []]
        if let m = mine {
            var x: [String: Any] = [:]
            if let c = m.choice { x["scelta"] = c }
            if let c = m.marks { x["giudizi"] = c }
            if let c = m.picks { x["voci"] = c }
            d["mio"] = x
        }
        guard show else { return d }   // finché i voti sono coperti non escono nemmeno verso il telefono
        if p.kind == "match" {
            d["esito"] = ["righe": vv.matchRows(p).map { ["i": $0.index, "consenso": Int(($0.consensus * 100).rounded())] }]
        } else if let a = p.aspects, !a.isEmpty {
            d["esito"] = ["voci": vv.aspectResults(p).map { ["voce": $0.aspect, "immagine": $0.image, "voti": $0.votes, "su": $0.voters, "pari": $0.undecided ?? ""] as [String: Any] }]
        } else {
            d["esito"] = ["voti": vv.tally(p)]
        }
        return d
    }

    static func voto(_ a: [String: Any]) -> [String: Any] {
        let vv = Votazioni.shared
        guard let id = a["id"] as? String, let p = vv.poll(id) else { return ["errore": "La votazione non c'è più."] }
        guard p.closed != true else { return ["errore": "La votazione è già chiusa."] }
        if let v = p.voters, !v.contains(core.myId) { return ["errore": "Non sei tra chi vota."] }
        if p.kind == "match" {
            guard let g = a["giudizi"] as? [Int], g.count == p.files.count, g.allSatisfy({ (-1...3).contains($0) }) else { return ["errore": "Voto non valido."] }
            vv.vote(id, marks: g)
        } else if let asp = p.aspects, !asp.isEmpty {
            guard let k = a["voce"] as? Int, let i = a["immagine"] as? Int, asp.indices.contains(k), p.files.indices.contains(i) else { return ["errore": "Voto non valido."] }
            vv.pick(id, aspect: k, image: i, region: nil)
        } else {
            guard let i = a["scelta"] as? Int, p.files.indices.contains(i) else { return ["errore": "Voto non valido."] }
            vv.vote(id, choice: i)
        }
        return ["ok": true, "votazione": votazione(vv.poll(id) ?? p)]
    }

    private static func foto(_ a: [String: Any], _ done: @escaping ([String: Any]) -> Void) {
        guard let id = a["id"] as? String, let i = a["i"] as? Int, let p = Votazioni.shared.poll(id), p.files.indices.contains(i) else { return done(["errore": "Immagine non trovata."]) }
        let u = Votazioni.shared.folder(id).appendingPathComponent(p.files[i])
        DispatchQueue.global(qos: .userInitiated).async {
            guard let d = Foto.jpeg(u, side: 1600) else { return done(["errore": "Immagine non leggibile."]) }
            done(["jpg": Connect.b64u(d)])
        }
    }
}

/// Riduzione di un'immagine senza caricarla intera (render da decine di MB).
enum Foto {
    static func jpeg(_ url: URL, side: Int, quality: Double = 0.8) -> Data? {
        let o: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true, kCGImageSourceThumbnailMaxPixelSize: side]
        guard let s = CGImageSourceCreateWithURL(url as CFURL, nil), let im = CGImageSourceCreateThumbnailAtIndex(s, 0, o as CFDictionary) else { return nil }
        let out = NSMutableData()
        guard let d = CGImageDestinationCreateWithData(out, "public.jpeg" as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(d, im, [kCGImageDestinationLossyCompressionQuality: quality] as CFDictionary)
        return CGImageDestinationFinalize(d) ? out as Data : nil
    }
}

/// Sopralluoghi mandati dal telefono: i file arrivano uno alla volta con nome "Sopralluogo~<id>~<file>", l'elenco per ultimo.
/// Quando ci sono tutti nasce la cartella "Sopralluoghi/<data> <lavoro>" con foto, voci, note e il PDF.
enum Sopralluoghi {
    struct Voce: Codable {
        var n: Int
        var kind: String
        var at: Double
        var text: String?
        var file: String?
        var marked: String?
        var label: String?
        var value: String?
        var unit: String?
    }
    struct Elenco: Codable {
        var id: String
        var title: String
        var at: Double
        var end: Double?
        var items: [Voce]
        var files: [String]
    }

    static let prefix = "Sopralluogo~"
    static var base: URL { return Store.shared.dir.appendingPathComponent("sopralluoghi", isDirectory: true) }
    private static var doneFile: URL { return base.appendingPathComponent("fatti.json") }
    private static var building = Set<String>()

    static func clean(_ s: String, _ max: Int = 80) -> String {
        let bad = CharacterSet(charactersIn: "/:\\").union(.controlCharacters).union(.newlines)
        var t = s.components(separatedBy: bad).joined(separator: "-").trimmingCharacters(in: .whitespaces)
        while t.hasPrefix(".") { t.removeFirst() }
        return String(t.prefix(max)).trimmingCharacters(in: .whitespaces)
    }

    /// "Sopralluogo~id~nome" → (id, nome); nil se non è un pezzo di sopralluogo.
    static func split(_ name: String) -> (String, String)? {
        guard name.hasPrefix(prefix) else { return nil }
        let p = name.dropFirst(prefix.count).split(separator: "~", maxSplits: 1).map(String.init)
        guard p.count == 2, UUID(uuidString: p[0]) != nil else { return nil }
        let f = clean(p[1], 120)
        return f.isEmpty ? nil : (p[0].lowercased(), f)
    }

    private static func fatti() -> [String: String] {
        return (try? Data(contentsOf: doneFile)).flatMap { try? JSONDecoder().decode([String: String].self, from: $0) } ?? [:]
    }

    static func stato(_ id: String) -> [String: Any] {
        let k = id.lowercased()
        guard UUID(uuidString: k) != nil else { return ["stato": "manca"] }
        if FileManager.default.fileExists(atPath: base.appendingPathComponent(k).path) { return ["stato": "arrivo"] }
        if let c = fatti()[k] { return ["stato": "fatto", "cartella": c] }
        return ["stato": "manca"]
    }

    /// Un pezzo appena scaricato (sul thread principale). Restituisce false se non si è potuto mettere da parte.
    @discardableResult
    static func arrived(id: String, name: String, tmp: URL) -> Bool {
        let fm = FileManager.default, dir = base.appendingPathComponent(id, isDirectory: true), dest = dir.appendingPathComponent(name)
        do {
            try fm.createDirectory(at: dir, withIntermediateDirectories: true)
            if fm.fileExists(atPath: dest.path) { try fm.removeItem(at: dest) }
            try fm.moveItem(at: tmp, to: dest)
        } catch { return false }
        tryBuild(id)
        return true
    }

    static func tryBuild(_ id: String) {
        let fm = FileManager.default, dir = base.appendingPathComponent(id, isDirectory: true)
        guard !building.contains(id), let d = try? Data(contentsOf: dir.appendingPathComponent("elenco.json")),
              let e = try? JSONDecoder().decode(Elenco.self, from: d) else { return }
        guard e.files.allSatisfy({ clean($0, 120) == $0 && fm.fileExists(atPath: dir.appendingPathComponent($0).path) }) else { return }
        building.insert(id)
        let root = URL(fileURLWithPath: AppCore.shared.store.settings.receiveFolder, isDirectory: true).appendingPathComponent("Sopralluoghi", isDirectory: true)
        let who = AppCore.shared.myName
        DispatchQueue.global(qos: .userInitiated).async {
            let out = build(e, from: dir, root: root, who: who)
            DispatchQueue.main.async {
                building.remove(id)
                guard let out = out else {
                    AppCore.shared.notifySimple(title: "Sopralluogo non preparato", body: e.title + ": non riesco a scrivere nella cartella dei ricevuti. Riprovo al prossimo avvio.")
                    return
                }
                var f = fatti()
                f[id] = out.lastPathComponent
                try? fm.createDirectory(at: base, withIntermediateDirectories: true)
                if let d = try? JSONEncoder().encode(f) { try? d.write(to: doneFile, options: .atomic) }
                try? fm.removeItem(at: dir)
                AppCore.shared.connectSiteReady(title: e.title, folder: out)
            }
        }
    }

    /// All'avvio: sopralluoghi completi rimasti in sospeso.
    static func resume() {
        for f in (try? FileManager.default.contentsOfDirectory(atPath: base.path)) ?? [] where UUID(uuidString: f) != nil { tryBuild(f) }
    }

    private static func fmt(_ f: String) -> DateFormatter {
        let d = DateFormatter()
        d.locale = Locale(identifier: "it_IT")
        d.dateFormat = f
        return d
    }

    /// Cartella completa, o nil. Si prepara a parte e si sposta in un colpo solo: niente cartelle a metà.
    static func build(_ e: Elenco, from dir: URL, root: URL, who: String) -> URL? {
        let fm = FileManager.default
        let start = Date(timeIntervalSince1970: e.at / 1000), title = clean(e.title).isEmpty ? "Sopralluogo" : clean(e.title)
        let work = root.appendingPathComponent(".in-preparazione-" + e.id, isDirectory: true)
        try? fm.removeItem(at: work)
        do {
            try fm.createDirectory(at: work, withIntermediateDirectories: true)
            for f in e.files { try fm.copyItem(at: dir.appendingPathComponent(f), to: work.appendingPathComponent(f)) }
            let hm = fmt("HH:mm")
            var lines = [title, fmt("EEEE d MMMM yyyy, HH:mm").string(from: start) + "  ·  " + who, ""]
            for i in e.items {
                let t = hm.string(from: Date(timeIntervalSince1970: i.at / 1000)), n = String(format: "%02d", i.n)
                switch i.kind {
                case "misura": lines.append("\(n)  \(t)  Misura: " + misura(i))
                case "nota": lines.append("\(n)  \(t)  " + (i.text ?? ""))
                default: lines.append("\(n)  \(t)  " + (i.file ?? "") + ((i.text ?? "").isEmpty ? "" : ": " + (i.text ?? "")))
                }
            }
            try Data((lines.joined(separator: "\n") + "\n").utf8).write(to: work.appendingPathComponent("Note e misure.txt"))
            guard let pdf = SopralluogoPDF(e, dir: dir, title: e.title.isEmpty ? title : e.title, who: who).data() else { return nil }
            try pdf.write(to: work.appendingPathComponent("Sopralluogo.pdf"))
            let dest = PeerService.uniqueURL(root.appendingPathComponent(DateText.iso.string(from: start) + " " + title, isDirectory: true))
            try fm.moveItem(at: work, to: dest)
            return dest
        } catch {
            try? fm.removeItem(at: work)
            return nil
        }
    }

    static func misura(_ i: Voce) -> String {
        let l = i.label ?? "", v = [i.value ?? "", i.unit ?? ""].filter { !$0.isEmpty }.joined(separator: " ")
        return l.isEmpty ? v : l + " " + v
    }
}

/// Il PDF del sopralluogo: A4 verticale, due foto per pagina, note e misure nell'ordine in cui sono state prese.
final class SopralluogoPDF {
    private let e: Sopralluoghi.Elenco, dir: URL, title: String, who: String
    private let W: CGFloat = 595, H: CGFloat = 842, M: CGFloat = 42
    private var pages: [[(CGContext) -> Void]] = [[]]
    private var y: CGFloat = 0
    private let ink = NSColor(srgbRed: 0.11, green: 0.11, blue: 0.12, alpha: 1), grey = NSColor(srgbRed: 0.45, green: 0.45, blue: 0.48, alpha: 1)
    private let red = NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 1)

    init(_ e: Sopralluoghi.Elenco, dir: URL, title: String, who: String) { self.e = e; self.dir = dir; self.title = title; self.who = who }

    private func font(_ s: CGFloat, _ bold: Bool = false) -> NSFont {
        return NSFont(name: bold ? "HelveticaNeue-Medium" : "HelveticaNeue", size: s) ?? NSFont.systemFont(ofSize: s, weight: bold ? .medium : .regular)
    }
    private func str(_ t: String, _ s: CGFloat, _ bold: Bool = false, _ c: NSColor? = nil) -> NSAttributedString {
        let p = NSMutableParagraphStyle()
        p.lineSpacing = 1.5
        return NSAttributedString(string: t, attributes: [.font: font(s, bold), .foregroundColor: c ?? ink, .paragraphStyle: p])
    }
    private func height(_ a: NSAttributedString, _ w: CGFloat) -> CGFloat {
        return ceil(a.boundingRect(with: NSSize(width: w, height: 100000), options: [.usesLineFragmentOrigin, .usesFontLeading]).height) + 1
    }
    private func newPage() { pages.append([]); y = H - M }
    private func room(_ h: CGFloat) { if y - h < M + 22 { newPage() } }
    /// Testo dal punto corrente in giù; quello più lungo di una pagina continua nella successiva.
    private func text(_ t: String, _ s: CGFloat, _ bold: Bool = false, _ c: NSColor? = nil, x: CGFloat = 0, gap: CGFloat = 4) {
        let w = W - 2 * M - x
        for par in t.components(separatedBy: "\n") {
            var words = par.isEmpty ? [" "] : par.components(separatedBy: " ")
            while !words.isEmpty {
                var a = str(words.joined(separator: " "), s, bold, c), h = height(a, w), take = words.count
                if h > H - 2 * M - 40 {   // paragrafo più alto di una pagina: si divide
                    take = max(1, words.count / 2)
                    while take > 1, height(str(words.prefix(take).joined(separator: " "), s, bold, c), w) > H - 2 * M - 40 { take /= 2 }
                    a = str(words.prefix(take).joined(separator: " "), s, bold, c)
                    h = height(a, w)
                }
                room(h)
                let r = NSRect(x: M + x, y: y - h, width: w, height: h), piece = a
                pages[pages.count - 1].append { _ in piece.draw(with: r, options: [.usesLineFragmentOrigin, .usesFontLeading]) }
                y -= h
                words.removeFirst(take)
            }
        }
        y -= gap
    }
    private func rule(_ c: NSColor, _ w: CGFloat) {
        let yy = y, x0 = M, x1 = W - M
        pages[pages.count - 1].append { g in g.setStrokeColor(c.cgColor); g.setLineWidth(w); g.move(to: CGPoint(x: x0, y: yy)); g.addLine(to: CGPoint(x: x1, y: yy)); g.strokePath() }
    }

    func data() -> Data? {
        let hm = DateFormatter(), day = DateFormatter()
        [hm, day].forEach { $0.locale = Locale(identifier: "it_IT") }
        hm.dateFormat = "HH:mm"
        day.dateFormat = "EEEE d MMMM yyyy"
        func at(_ v: Double) -> String { return hm.string(from: Date(timeIntervalSince1970: v / 1000)) }
        y = H - M
        text(title, 21, true, nil, gap: 2)
        var sub = day.string(from: Date(timeIntervalSince1970: e.at / 1000)) + "  ·  " + at(e.at)
        if let end = e.end, at(end) != at(e.at) { sub += "–" + at(end) }
        text(sub + "  ·  " + who, 10.5, false, grey, gap: 8)
        rule(red, 1.5)
        y -= 16
        for i in e.items {
            let n = String(format: "%02d", i.n), cap = i.text ?? ""
            switch i.kind {
            case "foto":
                guard let f = i.marked ?? i.file, let j = Foto.jpeg(dir.appendingPathComponent(f), side: 1700), let pr = CGDataProvider(data: j as CFData),
                      let im = CGImage(jpegDataProviderSource: pr, decode: nil, shouldInterpolate: true, intent: .defaultIntent) else {
                    text(n + "  Foto non leggibile: " + (i.file ?? ""), 11, false, grey, gap: 12)
                    continue
                }
                let c = str(n + "  ·  " + at(i.at) + (cap.isEmpty ? "" : "  ·  " + cap), 10.5), ch = height(c, W - 2 * M)
                let k = min((W - 2 * M) / CGFloat(im.width), 318 / CGFloat(im.height)), w = CGFloat(im.width) * k, h = CGFloat(im.height) * k
                room(h + min(ch, 60) + 10)
                let r = CGRect(x: M, y: y - h, width: w, height: h)
                pages[pages.count - 1].append { g in g.draw(im, in: r) }
                y -= h + 5
                text(c.string, 10.5, false, nil, gap: 14)
            case "misura":
                let l = str((i.label ?? "").isEmpty ? "Misura" : i.label!, 11.5), v = str([i.value ?? "", i.unit ?? ""].joined(separator: " "), 11.5, true), lw = W - 2 * M - 130, h = max(height(l, lw), 16)
                room(h + 8)
                let yy = y, m = M, ww = W, nn = str(n, 10.5, false, red)
                pages[pages.count - 1].append { _ in
                    nn.draw(with: NSRect(x: m, y: yy - h, width: 24, height: h), options: [.usesLineFragmentOrigin, .usesFontLeading])
                    l.draw(with: NSRect(x: m + 26, y: yy - h, width: lw - 26, height: h), options: [.usesLineFragmentOrigin, .usesFontLeading])
                    v.draw(with: NSRect(x: ww - m - 120, y: yy - h, width: 120, height: h), options: [.usesLineFragmentOrigin, .usesFontLeading])
                }
                y -= h + 4
                rule(NSColor(white: 0.85, alpha: 1), 0.5)
                y -= 6
            case "voce":
                text(n + "  Nota vocale delle " + at(i.at) + ", nel file «" + (i.file ?? "") + "»" + (cap.isEmpty ? "" : ": " + cap), 11, false, grey, gap: 10)
            default:
                text(n + "  " + cap, 11.5, false, nil, gap: 10)
            }
        }
        let out = NSMutableData()
        var box = CGRect(x: 0, y: 0, width: W, height: H)
        guard let cons = CGDataConsumer(data: out as CFMutableData), let g = CGContext(consumer: cons, mediaBox: &box, [kCGPDFContextTitle: title, kCGPDFContextCreator: "Hyper+"] as CFDictionary) else { return nil }
        for (k, p) in pages.enumerated() {
            g.beginPDFPage(nil)
            NSGraphicsContext.saveGraphicsState()
            NSGraphicsContext.current = NSGraphicsContext(cgContext: g, flipped: false)
            p.forEach { $0(g) }
            str(title, 8.5, false, grey).draw(at: NSPoint(x: M, y: 24))
            let num = str("\(k + 1) / \(pages.count)", 8.5, false, grey)
            num.draw(at: NSPoint(x: W - M - num.size().width, y: 24))
            NSGraphicsContext.restoreGraphicsState()
            g.endPDFPage()
        }
        g.closePDF()
        return out.length > 0 ? out as Data : nil
    }
}

/// File mandati dal telefono con "Stampa": si aprono in Print+ (tutti insieme se ne arrivano più d'uno).
enum StampaDalTelefono {
    static let prefix = "Stampa~"
    private static var waiting: [URL] = []
    private static var timer: Timer?

    static func arrived(_ url: URL) {
        waiting.append(url)
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 2, repeats: false) { _ in
            let l = waiting
            waiting = []
            if let err = PrintPlusLink.print(l) {
                AppCore.shared.notifySimple(title: "Stampa dal telefono", body: err.replacingOccurrences(of: "\n", with: " ") + " I file sono in «Dal telefono».")
            } else {
                AppCore.shared.notifySimple(title: "Stampa dal telefono", body: "Aperto in Print+: " + l.map { $0.lastPathComponent }.joined(separator: ", "))
            }
        }
    }
}
