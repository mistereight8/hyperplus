import Cocoa
import UserNotifications

extension Notification.Name {
    static let pfChanged = Notification.Name("HyperplusChanged")
}

/// Logica centrale: destinatari, coda, storico, gruppi, notifiche.
final class AppCore {
    static let shared = AppCore()

    let store = Store.shared
    let net = PeerService()

    /// Trasferimenti in corso: chiave -> (etichetta, avanzamento)
    var transfers: [String: (label: String, progress: Double)] = [:]
    /// Conversazione visibile in primo piano (per non segnare come "non letto")
    var visibleConvKey: String?

    private var sending = Set<String>()

    var myId: String { return store.settings.myId }
    var myName: String { return store.settings.myName }

    private var timers: [Timer] = []

    // MARK: - Società

    /// Tutte le società previste: quelle dei loghi inclusi + "Altro".
    static let allTeams: [(id: String, title: String)] =
        Style.bundledLogos.map { (id: String($0.id.dropFirst("Logo-".count)), title: $0.title) } + [(id: "altro", title: "Altro")]

    static func teamTitle(_ t: String) -> String {
        return allTeams.first { $0.id == t }?.title ?? t
    }

    /// Società suggerita dal logo (usata finché non si sceglie nulla in "Dipartimenti").
    var logoTeam: String {
        let c = store.settings.logo ?? Style.defaultLogo
        let prefix = "bundle:Logo-"
        return c.hasPrefix(prefix) ? String(c.dropFirst(prefix.count)) : "altro"
    }

    /// Società di cui fa parte chi usa questo Mac (anche più di una).
    var myTeams: [String] {
        if let t = store.settings.teams, !t.isEmpty { return t }
        return [logoTeam]
    }

    /// Società principale: quella dei nuovi "Da fare" quando non se ne sceglie un'altra.
    var myTeam: String { return myTeams.first ?? logoTeam }

    var teamTitle: String { return myTeams.map { AppCore.teamTitle($0) }.joined(separator: ", ") }

    /// La sezione Pratiche è solo per chi fa parte di Signorotto + Partners.
    var isSP: Bool { return myTeams.contains("signorotto") }

    func toggleTeam(_ t: String) {
        var s = myTeams
        if let i = s.firstIndex(of: t) {
            guard s.count > 1 else { return }   // almeno una società
            s.remove(at: i)
        } else {
            s.append(t)
        }
        store.settings.teams = s
        SharedDB.shared.teams = Set(s)
        for id in net.onlineIds { sendHello(to: id) }   // gli altri rispondono con i dati delle società aggiunte
        changed()
    }

    func peerTeams(_ id: String) -> Set<String> {
        guard let p = store.peers[id] else { return [] }
        if let t = p.teams, !t.isEmpty { return Set(t) }
        if let t = p.team, !t.isEmpty { return [t] }
        return []
    }

    // MARK: - Chiamata vocale ("Giulio ti sta cercando")

    private var lastRingFrom: [String: Date] = [:]
    private var lastRingSent: Date?
    private var synth: NSSpeechSynthesizer?

    var ringsOn: Bool { return store.settings.rings ?? true }

    func setRings(_ on: Bool) {
        store.settings.rings = on
        changed()
    }

    /// Fa suonare i Mac in rete della conversazione (persona o gruppo).
    func ring(_ c: ConvRef) {
        if let l = lastRingSent, Date().timeIntervalSince(l) < 5 { return }   // niente raffiche
        lastRingSent = Date()
        let rcpts = recipients(for: c).filter { net.isOnline($0) }
        for p in rcpts {
            var h = WireHeader(type: "ring", fromId: myId, fromName: myName)
            h.conv = c
            if c.kind == .group { h.group = store.groups[c.id] }
            net.send(to: p, header: h, fileURL: nil, label: "") { _ in }
        }
        var item = ChatItem(id: UUID().uuidString, date: Date(), fromId: myId, fromName: myName,
                            text: rcpts.isEmpty ? "🔔  Chiamata: nessuno in rete" : "🔔  Chiamata",
                            fileName: nil, filePath: nil, fileSize: nil, outgoing: true)
        item.total = rcpts.count
        item.delivered = rcpts.count
        append(item, to: c)
        changed()
    }

    private func receiveRing(_ h: WireHeader) {
        if let l = lastRingFrom[h.fromId], Date().timeIntervalSince(l) < 10 { return }
        lastRingFrom[h.fromId] = Date()
        let c = conv(for: h)
        let item = ChatItem(id: UUID().uuidString, date: Date(), fromId: h.fromId, fromName: h.fromName,
                            text: "🔔  ti sta cercando", fileName: nil, filePath: nil, fileSize: nil, outgoing: false)
        append(item, to: c)
        if !(visibleConvKey == c.key && NSApp.isActive) { store.unread.insert(c.key) }
        let content = UNMutableNotificationContent()
        content.title = h.fromName + " ti sta cercando"
        content.body = c.kind == .group ? "Gruppo " + title(c) : "Clic per rispondere in chat"
        content.userInfo = ["conv": c.key]
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil),
                                               withCompletionHandler: nil)
        announce(h.fromName)
    }

    /// Suono + voce italiana di macOS.
    /// Sempre attiva. Se sei in call (fotocamera o microfono in uso) resta solo la notifica, senza suono.
    /// Se il volume è sotto 1/4 (o in muto) lo alza a 1/4 per l'annuncio e poi lo rimette com'era.
    private func announce(_ name: String) {
        if CallDetector.inCall() { return }
        let previous = SystemVolume.ensureAtLeast(25)
        NSSound(named: "Hero")?.play()
        speak(name + " ti sta cercando", after: 1.3)
        if let p = previous {
            DispatchQueue.main.asyncAfter(deadline: .now() + 8) { SystemVolume.restore(p) }
        }
    }

    private func speak(_ text: String, after delay: Double) {
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            let s = NSSpeechSynthesizer()
            let italian = NSSpeechSynthesizer.availableVoices.first { v in
                let loc = NSSpeechSynthesizer.attributes(forVoice: v)[NSSpeechSynthesizer.VoiceAttributeKey.localeIdentifier] as? String
                return loc?.hasPrefix("it") == true
            }
            if let v = italian { _ = s.setVoice(v) }
            self?.synth = s
            _ = s.startSpeaking(text)
        }
    }

    // MARK: - Compleanni

    /// Compleanno come "gg/mm" per i dialoghi.
    var birthdayText: String {
        guard let b = store.settings.birthday, b.count == 5 else { return "" }
        let parts = b.split(separator: "-")
        return parts.count == 2 ? parts[1] + "/" + parts[0] : ""
    }

    /// Accetta "12/3", "12.03", "12-3"; vuoto = cancella. Restituisce false se non valido.
    func setBirthday(_ text: String) -> Bool {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if t.isEmpty {
            store.settings.birthday = nil
        } else {
            let parts = t.components(separatedBy: CharacterSet(charactersIn: "/.- ")).filter { !$0.isEmpty }
            guard parts.count >= 2, let d = Int(parts[0]), let m = Int(parts[1]), (1...12).contains(m) else { return false }
            let maxDay = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
            guard (1...maxDay).contains(d) else { return false }
            store.settings.birthday = String(format: "%02d-%02d", m, d)
        }
        for id in net.onlineIds { sendHello(to: id) }
        changed()
        checkBirthdays()
        return true
    }

    private func todayKeys() -> [String] {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "MM-dd"
        let t = f.string(from: Date())
        let y = Calendar.current.component(.year, from: Date())
        let leap = y % 4 == 0 && (y % 100 != 0 || y % 400 == 0)
        return (t == "02-28" && !leap) ? [t, "02-29"] : [t]   // chi è nato il 29 febbraio festeggia il 28
    }

    /// Una volta al giorno: auguri al festeggiato, avviso a tutti gli altri.
    func checkBirthdays() {
        let today = todayKeys()
        let year = String(Calendar.current.component(.year, from: Date()))
        var fired = Set(store.settings.alertsFired ?? [])
        var any = false
        if let b = store.settings.birthday, today.contains(b), !fired.contains("bday|me|" + year) {
            fired.insert("bday|me|" + year)
            any = true
            celebrateMe()
        }
        for p in store.peers.values {
            guard let b = p.birthday, !b.isEmpty, today.contains(b) else { continue }
            let key = "bday|" + p.id + "|" + year
            if fired.contains(key) { continue }
            fired.insert(key)
            any = true
            let content = UNMutableNotificationContent()
            content.title = "Oggi è il compleanno di " + p.name + " 🎂"
            content.body = "Clic per fargli gli auguri in chat."
            content.sound = soundsOn ? UNNotificationSound.default : nil
            content.userInfo = ["conv": ConvRef(kind: .direct, id: p.id).key]
            UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil),
                                                   withCompletionHandler: nil)
        }
        if any {
            store.settings.alertsFired = Array(fired)
            changed()
        }
    }

    private func celebrateMe() {
        let name = myName
        NSSound(named: "Glass")?.play()
        speak("Tanti auguri, " + name + "!", after: 1.0)
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
            let a = NSAlert()
            a.messageText = "Tanti auguri, " + name + "! 🎂"
            a.informativeText = "Buon compleanno da tutto l'ufficio.\n\n— Hyper+"
            a.addButton(withTitle: "Grazie!")
            NSApp.activate(ignoringOtherApps: true)
            a.runModal()
        }
    }

    // MARK: - Foto personali

    private var avatarCache: [String: NSImage] = [:]
    private var avatarDir: URL { return store.dir.appendingPathComponent("Avatars", isDirectory: true) }

    private func avatarURL(_ id: String) -> URL {
        return avatarDir.appendingPathComponent(id + ".jpg")
    }

    /// JPEG della foto (già ritagliata sul volto), per passarla al gioco.
    func avatarJPEG(_ id: String) -> Data? {
        return try? Data(contentsOf: avatarURL(id))
    }

    func avatar(_ id: String) -> NSImage? {
        if let c = avatarCache[id] { return c }
        guard let img = NSImage(contentsOf: avatarURL(id)) else { return nil }
        avatarCache[id] = img
        return img
    }

    var hasMyPhoto: Bool { return FileManager.default.fileExists(atPath: avatarURL(myId).path) }

    static func fnv(_ d: Data) -> String {
        var h: UInt64 = 0xcbf29ce484222325
        for b in d { h = (h ^ UInt64(b)) &* 0x100000001b3 }
        return String(h, radix: 16)
    }

    private var originalURL: URL { return avatarDir.appendingPathComponent(myId + "-originale.jpg") }

    var hasMyOriginal: Bool { return FileManager.default.fileExists(atPath: originalURL.path) }

    /// Salva la foto: ritaglio automatico sul volto (o al centro se il volto non si trova).
    func setMyPhoto(_ image: NSImage) -> Bool {
        try? FileManager.default.createDirectory(at: avatarDir, withIntermediateDirectories: true)
        if let orig = Photo.reducedOriginal(image) {
            try? orig.write(to: originalURL, options: .atomic)
        }
        let source = NSImage(contentsOf: originalURL) ?? image
        guard let cg = Photo.cgImage(source) else { return false }
        let crop = Photo.faceSquare(cg) ?? Photo.centerSquare(cg)
        return saveMyAvatar(Photo.jpeg(cg, crop: crop))
    }

    /// Regolazione a mano dell'inquadratura, partendo dal ritaglio automatico.
    func adjustMyPhoto() {
        guard let img = NSImage(contentsOf: originalURL), let cg = Photo.cgImage(img) else { return }
        let px = NSSize(width: cg.width, height: cg.height)
        let start = Photo.faceSquare(cg) ?? Photo.centerSquare(cg)
        let view = CropView(image: img, pixelSize: px, initial: start, frame: NSRect(x: 0, y: 30, width: 360, height: 360))
        let slider = NSSlider(value: view.sideFraction, minValue: 0.15, maxValue: 1, target: view, action: #selector(CropView.sliderChanged(_:)))
        slider.frame = NSRect(x: 0, y: 0, width: 360, height: 22)
        let box = NSView(frame: NSRect(x: 0, y: 0, width: 360, height: 392))
        box.addSubview(view)
        box.addSubview(slider)
        let a = NSAlert()
        a.messageText = "Regola l'inquadratura"
        a.informativeText = "Trascina il riquadro sul volto; con il cursore lo ingrandisci o rimpicciolisci."
        a.accessoryView = box
        a.addButton(withTitle: "Usa")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        if !saveMyAvatar(Photo.jpeg(cg, crop: view.pixelCrop(pixelSize: px))) {
            alert("Non riesco a salvare la foto.")
        }
    }

    private func saveMyAvatar(_ data: Data?) -> Bool {
        guard let d = data, (try? d.write(to: avatarURL(myId), options: .atomic)) != nil else { return false }
        avatarCache.removeValue(forKey: myId)
        for id in net.onlineIds { sendHello(to: id) }
        changed()
        return true
    }

    func removeMyPhoto() {
        try? FileManager.default.removeItem(at: avatarURL(myId))
        try? FileManager.default.removeItem(at: originalURL)
        avatarCache.removeValue(forKey: myId)
        for id in net.onlineIds { sendHello(to: id) }
        changed()
    }

    /// Salva o toglie la foto di un collega arrivata con il suo "hello".
    private func applyAvatar(_ h: WireHeader, to p: inout Peer) {
        guard let hash = h.avatarHash else { return }
        if hash.isEmpty {
            if p.avatarHash != nil && p.avatarHash != "" {
                try? FileManager.default.removeItem(at: avatarURL(p.id))
                avatarCache.removeValue(forKey: p.id)
            }
            p.avatarHash = ""
        } else if p.avatarHash != hash, let d = h.avatar {
            try? FileManager.default.createDirectory(at: avatarDir, withIntermediateDirectories: true)
            try? d.write(to: avatarURL(p.id), options: .atomic)
            avatarCache.removeValue(forKey: p.id)
            p.avatarHash = hash
        }
    }

    // MARK: - Colori personali

    /// Colore automatico stabile, finché la persona non ne sceglie uno.
    func autoColor(_ id: String) -> Int {
        let sum = id.unicodeScalars.reduce(0) { $0 + Int($1.value) }
        return sum % Style.personColors.count
    }

    var myColor: Int { return store.settings.colorIndex ?? autoColor(myId) }

    func colorOf(_ id: String) -> Int {
        if id == myId { return myColor }
        return store.peers[id]?.color ?? autoColor(id)
    }

    func setColor(_ i: Int) {
        store.settings.colorIndex = i
        for id in net.onlineIds { sendHello(to: id) }
        changed()
        NotificationCenter.default.post(name: .dbChanged, object: nil)
    }

    func personName(_ id: String) -> String? {
        if id == myId { return myName }
        return store.peers[id]?.name
    }

    /// Persone di una società (per assegnare i "Da fare").
    func teamPeople(_ team: String) -> [(id: String, name: String)] {
        let others = sortedPeers().filter { peerTeams($0.id).contains(team) }.map { (id: $0.id, name: $0.name) }
        return (myTeams.contains(team) ? [(id: myId, name: myName)] : []) + others
    }

    func start() {
        let db = SharedDB.shared
        db.myId = myId
        db.myName = myName
        db.teams = Set(myTeams)
        db.onLocalChange = { [weak self] recs in
            guard let self = self else { return }
            for id in self.net.onlineIds { self.sendDB(to: id, recs) }
        }
        timers.append(Timer.scheduledTimer(withTimeInterval: 600, repeats: true) { [weak self] _ in
            // ogni 10 minuti riallinea tutto con i Mac in rete (copre eventuali invii persi)
            guard let self = self else { return }
            for id in self.net.onlineIds { self.sendDB(to: id, SharedDB.shared.all) }
        })
        timers.append(Timer.scheduledTimer(withTimeInterval: 3600, repeats: true) { [weak self] _ in
            self?.checkDeadlines()
            self?.dailyBackup()
            self?.checkBirthdays()
        })
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
            self?.checkDeadlines()
            self?.dailyBackup()
            self?.checkBirthdays()
        }
        NotificationCenter.default.addObserver(forName: .dbChanged, object: nil, queue: .main) { [weak self] _ in
            self?.checkDeadlines()
        }
        net.myId = myId
        net.receiveFolder = URL(fileURLWithPath: store.settings.receiveFolder, isDirectory: true)
        net.onFound = { [weak self] id in self?.peerFound(id) }
        net.onLost = { [weak self] _ in self?.changed(save: false) }
        net.onHeader = { [weak self] h in self?.handle(h) }
        net.onFile = { [weak self] h, url in self?.handleFile(h, url) }
        net.onProgress = { [weak self] key, label, p in
            guard let self = self else { return }
            if p >= 1 { self.transfers.removeValue(forKey: key) } else { self.transfers[key] = (label, p) }
            NotificationCenter.default.post(name: .pfChanged, object: nil)
        }
        net.start()
    }

    func changed(save: Bool = true) {
        if save { store.save() }
        NotificationCenter.default.post(name: .pfChanged, object: nil)
    }

    // MARK: - Nomi

    func peerName(_ id: String) -> String {
        return store.peers[id]?.name ?? "Computer sconosciuto"
    }

    func title(_ c: ConvRef) -> String {
        switch c.kind {
        case .all: return "Tutti"
        case .group: return store.groups[c.id]?.name ?? "Gruppo"
        case .direct: return peerName(c.id)
        }
    }

    func subtitle(_ c: ConvRef) -> String {
        switch c.kind {
        case .all:
            return "\(net.onlineIds.count) computer in rete ora"
        case .group:
            guard let g = store.groups[c.id] else { return "" }
            let names = g.members.map { $0 == myId ? "tu" : peerName($0) }
            return names.joined(separator: ", ")
        case .direct:
            return net.isOnline(c.id) ? "in rete" : "non in rete: i messaggi restano in coda"
        }
    }

    func sortedPeers() -> [Peer] {
        return store.peers.values.sorted {
            let a = net.isOnline($0.id), b = net.isOnline($1.id)
            if a != b { return a }
            return $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending
        }
    }

    func sortedGroups() -> [WorkGroup] {
        return store.groups.values.sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
    }

    func recipients(for c: ConvRef) -> [String] {
        switch c.kind {
        case .all: return Array(store.peers.keys)
        case .group: return (store.groups[c.id]?.members ?? []).filter { $0 != myId }
        case .direct: return [c.id]
        }
    }

    func statusText(_ item: ChatItem) -> String {
        let queued = store.queue.filter { $0.itemId == item.id }.count
        if item.total == 0 { return "nessun destinatario" }
        if item.delivered >= item.total { return item.total == 1 ? "✓ consegnato" : "✓ consegnato a tutti (\(item.total))" }
        if queued > 0 { return "✓ \(item.delivered)/\(item.total) · in coda per \(queued)" }
        return "invio in corso…"
    }

    // MARK: - Computer trovati

    private func peerFound(_ id: String) {
        if store.peers[id] == nil {
            store.peers[id] = Peer(id: id, name: "Mac (in collegamento…)")
        }
        sendHello(to: id)
        flushQueue(for: id)
        changed()
    }

    func sendHello(to id: String) {
        var h = WireHeader(type: "hello", fromId: myId, fromName: myName)
        h.team = myTeam
        h.teams = myTeams
        h.color = myColor
        h.birthday = store.settings.birthday ?? ""
        if let d = try? Data(contentsOf: avatarURL(myId)) {
            h.avatar = d
            h.avatarHash = AppCore.fnv(d)
        } else {
            h.avatarHash = ""
        }
        net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
    }

    // MARK: - Dati condivisi

    /// Le pratiche vanno solo ai Mac "Signorotto + Partners"; il "Da fare" a tutti.
    func sendDB(to id: String, _ recs: [Rec]) {
        // ogni società riceve solo i propri dati (pratiche: solo Signorotto + Partners)
        let pt = peerTeams(id)
        guard !pt.isEmpty else { return }
        let out = recs.filter { pt.contains(SharedDB.teamOf($0)) }
        guard !out.isEmpty else { return }
        var h = WireHeader(type: "db", fromId: myId, fromName: myName)
        h.db = out
        net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
    }

    private func receiveDB(_ recs: [Rec]) {
        let mine = Set(myTeams)
        let accepted = recs.filter { mine.contains(SharedDB.teamOf($0)) }
        SharedDB.shared.merge(accepted)
    }

    /// Avvisi a tutti: pratiche a 30, 7, 1 giorno e il giorno stesso; "Da fare" il giorno prima e il giorno stesso.
    func checkDeadlines() {
        var fired = Set(store.settings.alertsFired ?? [])
        let before = fired.count
        let db = SharedDB.shared
        func check(_ col: String, _ dateKey: String, _ thresholds: [Int], _ title: (Int) -> String, _ body: (Rec) -> String) {
            for r in db.records(col, deleted: false) {
                if col == "todo" && SharedDB.val(r, "fatto") == "1" { continue }
                let date = SharedDB.val(r, dateKey)
                guard let d = DateText.days(date), d >= 0, let t = thresholds.first(where: { d <= $0 }) else { continue }
                let key = col + "|" + r.id + "|" + date + "|" + String(t)
                if fired.contains(key) { continue }
                fired.insert(key)
                notifyWindow(title: title(d), body: body(r) + "  ·  " + DateText.display(date), window: col)
            }
        }
        func when(_ d: Int) -> String { return d == 0 ? "oggi" : d == 1 ? "domani" : "tra \(d) giorni" }
        if isSP {
            check("pratiche", "fine", [0, 1, 7, 30], { "Fine lavori " + when($0) }) { r in
                [SharedDB.val(r, "nome"), SharedDB.val(r, "progetto")].filter { !$0.isEmpty }.joined(separator: " — ")
            }
        }
        check("todo", "entro", [0, 1], { "Da fare entro " + when($0) }) { r in
            let who = SharedDB.val(r, "assegnato")
            return SharedDB.val(r, "lavoro") + (who.isEmpty ? "" : " (" + who + ")")
        }
        if fired.count != before {
            store.settings.alertsFired = Array(fired)
            changed()
        }
    }

    private func notifyWindow(title: String, body: String, window: String) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = soundsOn ? UNNotificationSound.default : nil
        content.userInfo = ["window": window]
        let req = UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil)
        UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
    }

    /// Copia di sicurezza giornaliera in ~/Library/Application Support/Hyperplus/Backup (ultime 30).
    func dailyBackup() {
        let fm = FileManager.default
        let dir = store.dir.appendingPathComponent("Backup", isDirectory: true)
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        let today = DateText.iso.string(from: Date())
        var sets: [(String, [ColumnSpec])] = [("todo", RecordWindowController.todoSpecs)]
        if isSP { sets.append(("pratiche", RecordWindowController.praticheSpecs)) }
        for (col, specs) in sets {
            let url = dir.appendingPathComponent(col + "-" + today + ".csv")
            if !fm.fileExists(atPath: url.path) {
                try? RecordWindowController.csv(col: col, specs: specs).write(to: url, options: .atomic)
            }
            let old = ((try? fm.contentsOfDirectory(atPath: dir.path)) ?? []).filter { $0.hasPrefix(col + "-") }.sorted()
            if old.count > 30 {
                for f in old.prefix(old.count - 30) { try? fm.removeItem(at: dir.appendingPathComponent(f)) }
            }
        }
        // copia completa dei dati condivisi (per ripristino)
        let raw = dir.appendingPathComponent("shared-" + today + ".json")
        if !fm.fileExists(atPath: raw.path), let d = try? JSONEncoder().encode(SharedDB.shared.recs) {
            try? d.write(to: raw, options: .atomic)
        }
        let olds = ((try? fm.contentsOfDirectory(atPath: dir.path)) ?? []).filter { $0.hasPrefix("shared-") }.sorted()
        if olds.count > 30 {
            for f in olds.prefix(olds.count - 30) { try? fm.removeItem(at: dir.appendingPathComponent(f)) }
        }
    }

    func rename(_ newName: String) {
        let n = newName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !n.isEmpty else { return }
        store.settings.myName = n
        SharedDB.shared.myName = n
        for id in net.onlineIds { sendHello(to: id) }
        changed()
    }

    func setReceiveFolder(_ url: URL) {
        store.settings.receiveFolder = url.path
        net.receiveFolder = url
        changed()
    }

    func setLogo(_ choice: String) {
        store.settings.logo = choice
        SharedDB.shared.teams = Set(myTeams)
        for id in net.onlineIds { sendHello(to: id) }   // gli altri Mac rispondono con i dati della nuova società   // gli altri sanno se fai parte di Signorotto + Partners
        changed()
    }

    func forgetPeer(_ id: String) {
        store.peers.removeValue(forKey: id)
        store.queue.removeAll { $0.peerId == id }
        store.unread.remove(ConvRef(kind: .direct, id: id).key)
        changed()
    }

    // MARK: - Invio

    func sendText(_ text: String, to c: ConvRef) {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        let rcpts = recipients(for: c)
        let msgId = UUID().uuidString
        let now = Date()
        var item = ChatItem(id: msgId, date: now, fromId: myId, fromName: myName, text: t,
                            fileName: nil, filePath: nil, fileSize: nil, outgoing: true)
        item.total = rcpts.count
        append(item, to: c)
        for p in rcpts {
            var h = WireHeader(type: "text", fromId: myId, fromName: myName)
            h.conv = c
            h.msgId = msgId
            h.text = t
            h.date = now
            if c.kind == .group { h.group = store.groups[c.id] }
            deliver(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: nil, convKey: c.key, itemId: msgId))
        }
        changed()
    }

    func sendFiles(_ urls: [URL], to c: ConvRef) {
        for url in urls {
            var isDir: ObjCBool = false
            guard FileManager.default.fileExists(atPath: url.path, isDirectory: &isDir) else { continue }
            if isDir.boolValue {
                zipFolder(url) { [weak self] zip in
                    guard let self = self else { return }
                    if let zip = zip {
                        self.sendFile(zip, to: c)
                    } else {
                        self.alert("Impossibile comprimere la cartella \"\(url.lastPathComponent)\".")
                    }
                }
            } else {
                sendFile(url, to: c)
            }
        }
    }

    private func sendFile(_ url: URL, to c: ConvRef) {
        let rcpts = recipients(for: c)
        let msgId = UUID().uuidString
        let now = Date()
        let attrs = try? FileManager.default.attributesOfItem(atPath: url.path)
        let size = (attrs?[.size] as? NSNumber)?.int64Value
        var item = ChatItem(id: msgId, date: now, fromId: myId, fromName: myName, text: nil,
                            fileName: url.lastPathComponent, filePath: url.path, fileSize: size, outgoing: true)
        item.total = rcpts.count
        append(item, to: c)
        for p in rcpts {
            var h = WireHeader(type: "file", fromId: myId, fromName: myName)
            h.conv = c
            h.msgId = msgId
            h.fileName = url.lastPathComponent
            h.date = now
            if c.kind == .group { h.group = store.groups[c.id] }
            deliver(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: url.path, convKey: c.key, itemId: msgId))
        }
        changed()
    }

    private func zipFolder(_ url: URL, completion: @escaping (URL?) -> Void) {
        let dest = store.outbox
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
            .appendingPathComponent(url.lastPathComponent + ".zip")
        DispatchQueue.global(qos: .userInitiated).async {
            try? FileManager.default.createDirectory(at: dest.deletingLastPathComponent(), withIntermediateDirectories: true)
            let p = Process()
            p.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
            p.arguments = ["-c", "-k", "--sequesterRsrc", "--keepParent", url.path, dest.path]
            var ok = false
            do {
                try p.run()
                p.waitUntilExit()
                ok = p.terminationStatus == 0
            } catch {
                ok = false
            }
            let result: URL? = ok ? dest : nil
            DispatchQueue.main.async { completion(result) }
        }
    }

    /// Invia subito se il destinatario è in rete, altrimenti mette in coda.
    private func deliver(_ q: QueuedSend) {
        if let path = q.filePath, !FileManager.default.fileExists(atPath: path) {
            // file originale spostato o cancellato: l'invio non è più possibile
            store.queue.removeAll { $0.id == q.id }
            return
        }
        guard net.isOnline(q.peerId) else {
            enqueue(q)
            return
        }
        guard !sending.contains(q.id) else { return }
        sending.insert(q.id)
        let url = q.filePath.map { URL(fileURLWithPath: $0) }
        let label = (q.header.fileName ?? "messaggio") + " → " + peerName(q.peerId)
        net.send(to: q.peerId, header: q.header, fileURL: url, label: label) { [weak self] ok in
            guard let self = self else { return }
            self.sending.remove(q.id)
            if ok {
                self.store.queue.removeAll { $0.id == q.id }
                self.updateItem(q.convKey, q.itemId) { $0.delivered += 1 }
            } else {
                self.enqueue(q)
            }
            self.changed()
        }
    }

    private func enqueue(_ q: QueuedSend) {
        if !store.queue.contains(where: { $0.id == q.id }) {
            store.queue.append(q)
        }
    }

    func flushQueue(for peerId: String) {
        for q in store.queue where q.peerId == peerId {
            deliver(q)
        }
    }

    // MARK: - Storico

    private func append(_ item: ChatItem, to c: ConvRef) {
        var list = store.history[c.key] ?? []
        list.append(item)
        if list.count > 2000 { list.removeFirst(list.count - 2000) }
        store.history[c.key] = list
    }

    private func updateItem(_ convKey: String, _ itemId: String, _ change: (inout ChatItem) -> Void) {
        guard var list = store.history[convKey], let i = list.firstIndex(where: { $0.id == itemId }) else { return }
        change(&list[i])
        store.history[convKey] = list
    }

    func markRead(_ c: ConvRef) {
        if store.unread.remove(c.key) != nil { changed() }
    }

    // MARK: - Ricezione

    private func conv(for h: WireHeader) -> ConvRef {
        guard let c = h.conv else { return .all }
        switch c.kind {
        case .all: return .all
        case .direct: return ConvRef(kind: .direct, id: h.fromId)
        case .group:
            if let g = h.group { applyGroup(g) }
            return c
        }
    }

    private func touchPeer(_ h: WireHeader) {
        guard h.fromId != myId else { return }
        var p = store.peers[h.fromId] ?? Peer(id: h.fromId, name: h.fromName)
        p.name = h.fromName
        if h.type == "hello" {
            p.team = h.team ?? ""
            p.teams = h.teams
            if let c = h.color { p.color = c }
            if let b = h.birthday { p.birthday = b }
            applyAvatar(h, to: &p)
        }
        store.peers[h.fromId] = p
    }

    private func handle(_ h: WireHeader) {
        touchPeer(h)
        switch h.type {
        case "hello":
            flushQueue(for: h.fromId)
            DispatchQueue.main.async { [weak self] in self?.checkBirthdays() }
            sendDB(to: h.fromId, SharedDB.shared.all)   // riallinea pratiche e "Da fare"
        case "db":
            if let recs = h.db { receiveDB(recs) }
        case "text":
            let c = conv(for: h)
            let item = ChatItem(id: h.msgId ?? UUID().uuidString, date: h.date ?? Date(), fromId: h.fromId,
                                fromName: h.fromName, text: h.text, fileName: nil, filePath: nil,
                                fileSize: nil, outgoing: false)
            receivedItem(item, in: c, body: h.text ?? "", filePath: nil)
        case "ring":
            receiveRing(h)
        case "group":
            if let g = h.group { applyGroup(g) }
        default:
            break
        }
        changed()
    }

    private func handleFile(_ h: WireHeader, _ url: URL) {
        touchPeer(h)
        let c = conv(for: h)
        let item = ChatItem(id: h.msgId ?? UUID().uuidString, date: h.date ?? Date(), fromId: h.fromId,
                            fromName: h.fromName, text: nil, fileName: url.lastPathComponent,
                            filePath: url.path, fileSize: h.fileSize, outgoing: false)
        receivedItem(item, in: c, body: "📎 " + url.lastPathComponent, filePath: url.path)
        changed()
    }

    var soundsOn: Bool { return store.settings.sounds ?? true }

    func setSounds(_ on: Bool) {
        store.settings.sounds = on
        changed()
    }

    static let coffeeText = "☕  Caffè?"

    /// Suono all'arrivo: più marcato per i file, leggero per i messaggi.
    /// Suona sempre, anche se le notifiche di sistema sono disattivate.
    private func playArrivalSound(file: Bool) {
        guard soundsOn else { return }
        let s = NSSound(named: file ? "Glass" : "Pop") ?? NSSound(named: "Tink")
        s?.play()
    }

    private func receivedItem(_ item: ChatItem, in c: ConvRef, body: String, filePath: String?) {
        append(item, to: c)
        if item.text == AppCore.coffeeText {
            if soundsOn { NSSound(named: "Bottle")?.play() }   // easter egg: il caffè ha il suo suono
        } else {
            playArrivalSound(file: filePath != nil)
        }
        let visible = visibleConvKey == c.key && NSApp.isActive
        if !visible {
            store.unread.insert(c.key)
            let where_ = c.kind == .direct ? "" : " → " + title(c)
            notify(title: item.fromName + where_, body: body, convKey: c.key, filePath: filePath)
        }
    }

    private func notify(title: String, body: String, convKey: String, filePath: String?) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = nil   // il suono lo suona l'app (vedi playArrivalSound)
        var info: [String: String] = ["conv": convKey]
        if let p = filePath {
            info["file"] = p
            content.categoryIdentifier = "FILE"   // pulsanti "Apri" e "Mostra nel Finder"
        }
        content.userInfo = info
        let req = UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil)
        UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
    }

    // MARK: - Gruppi

    private func applyGroup(_ g: WorkGroup) {
        if let existing = store.groups[g.id], existing.version > g.version { return }
        if g.members.contains(myId) {
            store.groups[g.id] = g
        } else {
            store.groups.removeValue(forKey: g.id)   // sono stato tolto dal gruppo
        }
    }

    func saveGroup(id: String?, name: String, members: [String]) {
        var all = Set(members)
        all.insert(myId)
        let old = id.flatMap { store.groups[$0] }
        let g = WorkGroup(id: id ?? UUID().uuidString, name: name, members: Array(all), version: (old?.version ?? 0) + 1)
        store.groups[g.id] = g
        // avvisa i membri attuali e quelli eventualmente tolti
        let targets = Set(g.members).union(old?.members ?? []).subtracting([myId])
        broadcastGroup(g, to: targets)
        changed()
    }

    func leaveGroup(_ id: String) {
        guard var g = store.groups[id] else { return }
        g.members.removeAll { $0 == myId }
        g.version += 1
        store.groups.removeValue(forKey: id)
        store.unread.remove(ConvRef(kind: .group, id: id).key)
        broadcastGroup(g, to: Set(g.members))
        changed()
    }

    private func broadcastGroup(_ g: WorkGroup, to targets: Set<String>) {
        for p in targets {
            var h = WireHeader(type: "group", fromId: myId, fromName: myName)
            h.group = g
            deliver(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: nil, convKey: "", itemId: ""))
        }
    }

    // MARK: - Varie

    func alert(_ text: String) {
        let a = NSAlert()
        a.messageText = "Hyper+"
        a.informativeText = text
        NSApp.activate(ignoringOtherApps: true)
        a.runModal()
    }
}
