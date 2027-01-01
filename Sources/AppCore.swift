import Cocoa
import UserNotifications

extension Notification.Name {
    static let pfChanged = Notification.Name("HyperplusChanged")
    static let transfersChanged = Notification.Name("HyperplusTransfers")
    static let rocketArrived = Notification.Name("HyperplusRocket")      // messaggio-razzo arrivato
    static let incomingMessage = Notification.Name("HyperplusIncoming")   // anteprima sotto il "+"
}

/// Logica centrale: destinatari, coda, storico, gruppi, notifiche.
final class AppCore {
    static let shared = AppCore()

    let store = Store.shared
    let net = PeerService()

    /// Un trasferimento in corso (in uscita o in arrivo).
    struct Transfer {
        var label: String
        var done: Int64
        var total: Int64
        var started: Date
        var startDone: Int64
        var item: String?

        var progress: Double { return total > 0 ? Double(done) / Double(total) : 0 }
        /// Byte al secondo (dall'inizio di questo tentativo)
        var speed: Double {
            let t = Date().timeIntervalSince(started)
            return t > 0.5 ? Double(done - startDone) / t : 0
        }
        /// "45% · 38 MB/s · 2 min"
        var detail: String {
            var s = String(Int(progress * 100)) + "%"
            let v = speed
            if v > 0 {
                s += "  ·  " + ByteCountFormatter.string(fromByteCount: Int64(v), countStyle: .file) + "/s"
                let left = Double(total - done) / v
                if left >= 1 { s += "  ·  " + (left < 60 ? "\(Int(left)) s" : "\(Int(left / 60) + 1) min") }
            }
            return s
        }
    }

    /// Trasferimenti in corso: chiave -> stato
    var transfers: [String: Transfer] = [:]
    /// Numero di build di questa copia di Hyper+
    static let build: Int = Int(Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "") ?? 0
    /// Funzioni annunciate agli altri Mac nel saluto: chi non le dichiara non riceve quei messaggi.
    static let caps = ["voce", "onda", "foto", "lancio", "nfc"]
    func peerCan(_ id: String, _ cap: String) -> Bool { return store.peers[id]?.caps?.contains(cap) ?? false }
    static let versionText: String = (Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0")
    /// Conversazione visibile in primo piano (per non segnare come "non letto")
    var visibleConvKey: String?
    var visibleThread: String?   // thread aperto nella chat visibile (nil = chat principale)

    private var sending = Set<String>()
    private var sendingItems: [String: String] = [:]   // id invio -> id messaggio (per la barra in chat)
    private var lastProgressPost = Date.distantPast

    /// Aggiorna l'interfaccia al massimo 5 volte al secondo durante i trasferimenti.
    private func progressChanged() {
        let now = Date()
        guard now.timeIntervalSince(lastProgressPost) > 0.2 else { return }
        lastProgressPost = now
        NotificationCenter.default.post(name: .transfersChanged, object: nil)
    }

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
        let phone = Connect.shared.phoneReachable(c)   // chi non è al Mac lo sente sul telefono
        var item = ChatItem(id: UUID().uuidString, date: Date(), fromId: myId, fromName: myName,
                            text: rcpts.isEmpty ? (phone ? "🔔  Chiamata: nessuno al Mac, avviso sul telefono" : "🔔  Chiamata: nessuno in rete")
                                                : "🔔  Chiamata" + (phone ? " (anche sul telefono)" : ""),
                            fileName: nil, filePath: nil, fileSize: nil, outgoing: true)
        item.total = rcpts.count
        item.delivered = 0   // si conta solo l'invio riuscito (punto 52)
        append(item, to: c)
        let itemId = item.id
        Connect.shared.forward(c, id: itemId, kind: "ring", date: item.date)
        for p in rcpts {
            var h = WireHeader(type: "ring", fromId: myId, fromName: myName)
            h.conv = c
            if c.kind == .group { h.group = store.groups[c.id] }
            net.send(to: p, header: h, fileURL: nil, label: "") { [weak self] ok in
                guard ok, let self = self else { return }
                self.updateItem(c.key, itemId) { $0.delivered += 1 }
                self.changed()
            }
        }
        changed()
    }

    /// Chiamata a più persone insieme: ognuno sente "Giulio sta cercando te e Marco".
    func ringPeople(_ ids: [String]) {
        let targets = ids.filter { $0 != myId }
        guard !targets.isEmpty else { return }
        if targets.count == 1 { ring(ConvRef(kind: .direct, id: targets[0])); return }
        if let l = lastRingSent, Date().timeIntervalSince(l) < 5 { return }
        lastRingSent = Date()
        for p in targets {
            let others = targets.filter { $0 != p }.map { displayName($0) }
            let c = ConvRef(kind: .direct, id: p)
            let online = net.isOnline(p)
            var item = ChatItem(id: UUID().uuidString, date: Date(), fromId: myId, fromName: myName,
                                text: "🔔  Chiamata insieme a " + AppCore.listText(others) + (online ? "" : "  (non in rete)"),
                                fileName: nil, filePath: nil, fileSize: nil, outgoing: true)
            item.total = online ? 1 : 0
            item.delivered = 0
            append(item, to: c)
            let itemId = item.id
            Connect.shared.forward(c, id: itemId, kind: "ring", date: item.date)
            if online {
                var h = WireHeader(type: "ring", fromId: myId, fromName: myName)
                h.conv = c
                h.names = others
                net.send(to: p, header: h, fileURL: nil, label: "") { [weak self] ok in
                    guard ok, let self = self else { return }
                    self.updateItem(c.key, itemId) { $0.delivered += 1 }
                    self.changed()
                }
            }
        }
        changed()
    }

    /// Nome da mostrare per questo Mac: soprannome se indicato, altrimenti il nome.
    var myShort: String {
        let s = store.settings
        if let n = s.nick?.trimmingCharacters(in: .whitespaces), !n.isEmpty { return n }
        if let n = s.nome?.trimmingCharacters(in: .whitespaces), !n.isEmpty { return n }
        return firstName(myName)
    }

    /// Nome da mostrare per un collega: il suo soprannome (o nome) indicato in Hyper+; per i Mac con versioni vecchie
    /// la prima parola del nome. Nome e cognome restano in peerName (resoconti, registri, elenchi di scelta).
    func displayName(_ id: String, fallback: String? = nil) -> String {
        if id == myId { return myShort }
        if let p = store.peers[id] {
            if let s = p.short?.trimmingCharacters(in: .whitespaces), !s.isEmpty { return s }
            return firstName(p.name)
        }
        if let f = fallback, !f.isEmpty { return firstName(f) }
        // collega non più in elenco (dimenticato, Mac azzerato) o mai visto: un nome generico. Qui la funzione richiamava se stessa
        // all'infinito e bloccava Hyper+ appena si apriva il menu del + con una vecchia chat a due.
        return "Collega"
    }

    /// Nome, cognome e soprannome (myName diventa "Nome Cognome").
    func setIdentity(nome: String, cognome: String, nick: String) {
        let t = { (s: String) in s.trimmingCharacters(in: .whitespacesAndNewlines) }
        let n = t(nome), c = t(cognome), k = t(nick)
        guard !n.isEmpty else { return }
        store.settings.nome = n
        store.settings.cognome = c.isEmpty ? nil : c
        store.settings.nick = k.isEmpty ? nil : k
        let full = c.isEmpty ? n : n + " " + c
        if full != myName { rename(full) }
        else { for id in net.onlineIds { sendHello(to: id) }; changed() }
    }

    func firstName(_ n: String) -> String {
        return n.components(separatedBy: .whitespaces).first(where: { !$0.isEmpty }) ?? n
    }

    /// "Marco", "Marco e Anna", "Marco, Anna e Luca"
    static func listText(_ names: [String]) -> String {
        if names.count <= 1 { return names.first ?? "" }
        return names.dropLast().joined(separator: ", ") + " e " + names.last!
    }

    private func receiveRing(_ h: WireHeader) {
        if let l = lastRingFrom[h.fromId], Date().timeIntervalSince(l) < 10 { return }
        lastRingFrom[h.fromId] = Date()
        let c = conv(for: h)
        let others = h.names ?? []
        let what = others.isEmpty ? "ti sta cercando" : "sta cercando te e " + AppCore.listText(others)
        let item = ChatItem(id: UUID().uuidString, date: Date(), fromId: h.fromId, fromName: h.fromName,
                            text: "🔔  " + what, fileName: nil, filePath: nil, fileSize: nil, outgoing: false)
        append(item, to: c)
        if !(visibleConvKey == c.key && NSApp.isActive) { store.unread.insert(c.key) }
        let content = UNMutableNotificationContent()
        content.title = h.fromName + " " + what
        content.body = c.kind == .group ? "Gruppo " + title(c) : "Clic per rispondere in chat"
        content.userInfo = ["conv": c.key]
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil),
                                               withCompletionHandler: nil)
        announce(h.fromName + " " + what)
    }

    /// Suono + voce italiana di macOS.
    /// Sempre attiva. Se sei in call (fotocamera o microfono in uso) resta solo la notifica, senza suono.
    /// Se il volume è sotto 1/4 (o in muto) lo alza a 1/4 per l'annuncio e poi lo rimette com'era.
    /// Il volume si alza prima del campanello; la voce parte solo quando il campanello è finito, con la voce già
    /// caricata e una parola d'attacco ("Chiamata"), così il nome non si perde (prima partiva a tempo fisso,
    /// sulla coda del suono e mentre la voce si stava ancora caricando).
    private func announce(_ sentence: String) {
        if CallDetector.inCall() { return }
        let previous = SystemVolume.ensureAtLeast(25)
        let voice = preparedSynth()
        let chime = NSSound(named: "Hero")
        chime?.play()
        let wait = min(3, max(0.8, chime?.duration ?? 1.3)) + 0.35
        speak("Chiamata. " + sentence, with: voice, after: wait)
        if let p = previous {
            DispatchQueue.main.asyncAfter(deadline: .now() + wait + 9) { SystemVolume.restore(p) }
        }
    }

    /// Sintetizzatore con la voce italiana già impostata (si prepara mentre suona il campanello).
    private func preparedSynth() -> NSSpeechSynthesizer {
        let s = NSSpeechSynthesizer()
        let italian = NSSpeechSynthesizer.availableVoices.first { v in
            let loc = NSSpeechSynthesizer.attributes(forVoice: v)[NSSpeechSynthesizer.VoiceAttributeKey.localeIdentifier] as? String
            return loc?.hasPrefix("it") == true
        }
        if let v = italian { _ = s.setVoice(v) }
        return s
    }

    private func speak(_ text: String, with voice: NSSpeechSynthesizer? = nil, after delay: Double) {
        let s = voice ?? preparedSynth()
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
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
        Ricorrenze.mioCompleanno = store.settings.birthday
        NotificationCenter.default.post(name: .festaChanged, object: nil)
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

    /// Riapre l'app (dopo un ripristino o un reset).
    static func relaunch() {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/bin/sh")
        p.arguments = ["-c", "sleep 2; /usr/bin/open \"$0\"", Bundle.main.bundlePath]
        try? p.run()
        StartGuard.clear()
        if !Archivio.frozen { Store.shared.flushNow() }   // non dopo un ripristino o un reset: scriverebbe sopra i file appena sistemati
        exit(0)
    }

    func start() {
        Ricorrenze.mioCompleanno = store.settings.birthday
        Ricorrenze.mioNome = myName
        HyperToolsWindow.installShortcut()   // scorciatoia di Hyper+ Tools (solo con Hyper+ in primo piano)
        NotificationCenter.default.addObserver(forName: .archivioProblema, object: nil, queue: .main) { _ in
            DispatchQueue.main.async { Archivio.alertIfNeeded() }
        }
        // identità illeggibile: non si annuncia in rete un'identità nuova creata per errore (punto 02)
        if store.settingsDamaged {
            let a = NSAlert()
            a.messageText = "Le impostazioni di Hyper+ non si leggono"
            a.informativeText = "Il file con nome e identità di questo Mac è danneggiato. Non è stato toccato (copia in "
                + Archivio.recoveryDir.path + "). Finché non si risolve, Hyper+ non si collega agli altri Mac, "
                + "per non presentarsi come un computer nuovo."
            let canRestore = Archivio.lastGood(store.dir.appendingPathComponent("settings.json")) != nil
            if canRestore { a.addButton(withTitle: "Ripristina l'ultima copia valida e riavvia") }
            a.addButton(withTitle: "Riparti come Mac nuovo")
            a.addButton(withTitle: "Esci")
            NSApp.activate(ignoringOtherApps: true)
            let r = a.runModal()
            if canRestore && r == .alertFirstButtonReturn {
                if Archivio.restore(store.dir.appendingPathComponent("settings.json")) { AppCore.relaunch() }
                alert("Ripristino non riuscito.")
                StartGuard.clear()
                exit(0)
            } else if r == (canRestore ? .alertSecondButtonReturn : .alertFirstButtonReturn) {
                Archivio.allowOverwrite(store.dir.appendingPathComponent("settings.json"))
                store.saveAll()
            } else {
                StartGuard.clear()
                exit(0)
            }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { Archivio.alertIfNeeded() }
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
            SharedDB.shared.retryUnsaved()
            // le modifiche partono subito e chi si ricollega riceve tutto col saluto: il riallineamento completo basta una volta all'ora,
            // sfasato tra i Mac. Un archivio illeggibile non si propaga: si aspetta il ripristino (punto 55)
            self.alignTick += 1
            if self.alignTick % 6 == 0, !SharedDB.shared.loadFailed { for id in self.net.onlineIds { self.sendDB(to: id, SharedDB.shared.all) } }
            self.sendPunchesToAdmins()   // timbrature non ancora arrivate (Mac abilitato spento, rete caduta)
            self.sendAbsencesToAdmins()
        })
        timers.append(Timer.scheduledTimer(withTimeInterval: 3600, repeats: true) { [weak self] _ in
            self?.checkMissingPunches()
            self?.checkDeadlines()
            self?.dailyBackup()
            self?.checkBirthdays()
            self?.dailyCleaning()
        })
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
            StartGuard.run("controllo accessi") { self?.checkMissingPunches() }
            StartGuard.run("scadenze") { self?.checkDeadlines() }
            StartGuard.run("copia di sicurezza") { self?.dailyBackup() }
            StartGuard.run("compleanni") { self?.checkBirthdays() }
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
        DispatchQueue.main.async { _ = Interfono.shared }   // pronto a ricevere voce in diretta (interfono e annunci)
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { Pianta.publishScreens() }   // quanti schermi ha questo Mac (inaugurazione)
        net.onDiskProblem = { [weak self] msg in self?.diskProblem(msg) }
        net.onProgress = { [weak self] key, label, done, total, finished in
            guard let self = self else { return }
            if finished {
                self.transfers.removeValue(forKey: key)
            } else if var t = self.transfers[key] {
                t.done = done
                t.total = total
                self.transfers[key] = t
            } else {
                self.transfers[key] = Transfer(label: label, done: done, total: total, started: Date(), startDone: done,
                                               item: self.store.queue.first { $0.id == key }?.itemId ?? self.sendingItems[key])
            }
            self.progressChanged()
        }
        StartGuard.run("rete") { net.start() }
        StartGuard.run("connect") { Connect.shared.start() }   // telefoni: facoltativo, non blocca nulla
        StartGuard.run("pulizia trasferimenti") { net.cleanupParts() }
        timers.append(Timer.scheduledTimer(withTimeInterval: 30, repeats: true) { [weak self] _ in
            self?.sendDueScheduled()
        })
        timers.append(Timer.scheduledTimer(withTimeInterval: 20, repeats: true) { [weak self] _ in
            // ritenta gli invii rimasti in coda verso chi è in rete (riprendono dal punto in cui si erano fermati)
            guard let self = self else { return }
            for q in self.store.queue where self.net.isOnline(q.peerId) { self.deliver(q) }
        })
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
            StartGuard.run("cartella nella barra del Finder") { self?.addFolderToSidebar() }
            StartGuard.run("calendario") { CalendarSync.shared.sync() }
        }
    }

    func changed(save: Bool = true) {
        if save { store.save() }
        NotificationCenter.default.post(name: .pfChanged, object: nil)
    }

    private var changedPending = false
    /// Per ciò che arriva dalla rete: conferme e letture arrivano a raffica, si ridisegna una volta sola.
    private func changedSoon() {
        store.save()
        guard !changedPending else { return }
        changedPending = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.12) { [weak self] in
            self?.changedPending = false
            NotificationCenter.default.post(name: .pfChanged, object: nil)
        }
    }

    // MARK: - Nomi

    func peerName(_ id: String) -> String {
        return store.peers[id]?.name ?? "Computer sconosciuto"
    }

    func title(_ c: ConvRef) -> String {
        switch c.kind {
        case .all: return "Tutti"
        case .group: return store.groups[c.id]?.name ?? "Gruppo"
        case .direct: return displayName(c.id)
        }
    }

    func subtitle(_ c: ConvRef) -> String {
        switch c.kind {
        case .all:
            return "\(net.onlineIds.count) computer in rete ora"
        case .group:
            guard let g = store.groups[c.id] else { return "" }
            let names = g.members.map { $0 == myId ? "tu" : displayName($0) }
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

    private var alignTick = Int.random(in: 0..<6)
    private var lastFullDB: [String: Date] = [:]

    private func peerFound(_ id: String) {
        lastFullDB[id] = nil
        if store.peers[id] == nil {
            store.peers[id] = Peer(id: id, name: "Mac (in collegamento…)")
        }
        sendHello(to: id)
        flushQueue(for: id)
        changed()
        Onda.shared.peerJoined(id)
    }

    func sendHello(to id: String) {
        var h = WireHeader(type: "hello", fromId: myId, fromName: myName)
        h.ver = AppCore.build
        h.team = myTeam
        h.teams = myTeams
        h.color = myColor
        h.birthday = store.settings.birthday ?? ""
        h.admin = PresenzeAdmin.shared.isAdmin ? true : nil
        h.caps = AppCore.caps
        h.short = myShort
        h.sala = isSala ? true : nil
        if let d = try? Data(contentsOf: avatarURL(myId)) {
            h.avatar = d
            h.avatarHash = AppCore.fnv(d)
        } else {
            h.avatarHash = ""
        }
        net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
    }

    // MARK: - Timbrature (presenze)

    enum Timbro: String { case entrata, uscita }

    func timbra(_ k: Timbro) {
        SharedDB.shared.timbra(kind: k.rawValue)
        PresenzeAdmin.shared.addOwn(myPunches(days: 62))
        sendPunchesToAdmins()
        changed()
    }

    /// Timbrature di chi usa questo Mac negli ultimi `days` giorni (nil = tutte).
    func myPunches(days: Int?) -> [Punch] {
        var from = ""
        if let n = days, let d = Calendar.current.date(byAdding: .day, value: -n, to: Date()) {
            from = DateText.iso.string(from: d)
        }
        return SharedDB.shared.records("timbrature", deleted: false)
            .filter { SharedDB.val($0, "persona") == myId && SharedDB.val($0, "giorno") >= from }
            .map { r in
                // reparto e ruolo del giorno della timbratura (punto 43); le timbrature 1.0.87 non li hanno: si usa il profilo attuale
                Punch(id: r.id, persona: myId, nome: SharedDB.val(r, "nome"),
                      team: SharedDB.val(r, "team").isEmpty ? myTeam : SharedDB.val(r, "team"),
                      kind: SharedDB.val(r, "kind"), ts: SharedDB.val(r, "ts"), giorno: SharedDB.val(r, "giorno"),
                      arrivo: nil, manuale: SharedDB.val(r, "manuale").isEmpty ? nil : SharedDB.val(r, "manuale"),
                      ruolo: SharedDB.val(r, "ruolo").isEmpty ? myRole : SharedDB.val(r, "ruolo"),
                      sig: SharedDB.val(r, "sig").isEmpty ? nil : SharedDB.val(r, "sig"))
            }
    }

    /// Invia, cifrate, le timbrature a un Mac abilitato al resoconto. Se anche questo Mac è abilitato
    /// e `everything`, manda tutto il resoconto (due Mac abilitati si riallineano tra loro).
    func sendPunches(to id: String, everything: Bool = false, completion: ((Bool) -> Void)? = nil) {
        var list = myPunches(days: 62)
        let admin = PresenzeAdmin.shared
        if admin.isAdmin && everything {
            // il resoconto ha la precedenza (porta i segni di eliminazione); si aggiungono le mie non ancora dentro
            let all = admin.all
            let ids = Set(all.map { $0.id })
            list = all + list.filter { !ids.contains($0.id) }
        }
        guard !list.isEmpty else { completion?(true); return }
        guard let plain = try? JSONEncoder().encode(list), let blob = PresenzeCrypto.encrypt(plain) else { completion?(false); return }
        var h = WireHeader(type: "punch", fromId: myId, fromName: myName)
        h.blob = blob
        net.send(to: id, header: h, fileURL: nil, label: "") { ok in completion?(ok) }
    }

    /// Le mie timbrature a tutti i Mac abilitati in rete (chi è spento le riceve quando torna).
    func sendPunchesToAdmins() {
        for id in net.onlineIds where store.peers[id]?.admin == true { sendPunches(to: id) }
    }

    // MARK: - Ferie, permessi, malattia, chiusure

    func submitAbsence(tipo: String, dal: String, al: String, oraDa: String?, oraA: String?, motivo: String?) {
        let a = Absence(id: UUID().uuidString, persona: myId, nome: myName, team: myTeam, ruolo: myRole, tipo: tipo,
                        dal: dal, al: al, oraDa: oraDa, oraA: oraA, motivo: motivo,
                        creata: DateText.isoStamp.string(from: Date()), stato: tipo == "malattia" ? "comunicata" : "in attesa")
        Assenze.shared.addMine(a)
        Assenze.shared.adminMerge([a])
        sendAbsencesToAdmins()
        let admins = net.onlineIds.filter { store.peers[$0]?.admin == true }.count
        alert((tipo == "malattia" ? "Malattia segnata." : "Richiesta inviata.")
              + (admins == 0 && !PresenzeAdmin.shared.isAdmin ? " Nessun Mac dell'ufficio è in rete ora: arriverà appena se ne accende uno." : ""))
    }

    func cancelAbsence(_ id: String) {
        guard Assenze.shared.cancelMine(id), let a = Assenze.shared.mine[id] else { return }
        Assenze.shared.adminMerge([a])
        sendAbsencesToAdmins()
    }

    /// Le mie richieste (cifrate) a un Mac abilitato; tra due Mac abilitati, tutte.
    func sendAbsences(to id: String, everything: Bool = false, completion: ((Bool) -> Void)? = nil) {
        var list = Array(Assenze.shared.mine.values)
        if PresenzeAdmin.shared.isAdmin && everything {
            let all = Array(Assenze.shared.all.values)
            let ids = Set(all.map { $0.id })
            list = all + list.filter { !ids.contains($0.id) }
        }
        guard !list.isEmpty else { completion?(true); return }
        guard let plain = try? JSONEncoder().encode(list), let blob = PresenzeCrypto.encrypt(plain) else { completion?(false); return }
        var h = WireHeader(type: "absreq", fromId: myId, fromName: myName)
        h.blob = blob
        net.send(to: id, header: h, fileURL: nil, label: "") { ok in completion?(ok) }
    }

    func sendAbsencesToAdmins() {
        for id in net.onlineIds where store.peers[id]?.admin == true { sendAbsences(to: id) }
    }

    private func receiveAbsences(_ h: WireHeader) {
        guard let b = h.blob, let k = PresenzeAdmin.shared.key, let plain = PresenzeCrypto.decrypt(b, with: k),
              let list = try? JSONDecoder().decode([Absence].self, from: plain) else {
            if let r = h.msgId { sendSaveAck(r, [], to: h.fromId) }
            return
        }
        let fresh = Assenze.shared.adminMerge(list)
        if let r = h.msgId {
            let onDisk = Assenze.shared.persistedAllIDs()
            sendSaveAck(r, list.map { $0.id }.filter { onDisk.contains($0) }, to: h.fromId)
        }
        var fired = Set(store.settings.alertsFired ?? [])
        for a in fresh where !fired.contains("abs|" + a.id) {
            fired.insert("abs|" + a.id)
            notifySimple(title: a.tipo == "malattia" ? "Malattia segnata" : "Nuova richiesta",
                         body: a.nome + " — " + a.titolo + " " + a.periodText)
        }
        store.settings.alertsFired = Array(fired)
        changed()
    }

    /// Decisione presa su questo Mac abilitato: firmata, va alla persona e agli altri Mac abilitati.
    func decideAbsence(_ id: String, stato: String?, deleted: Bool, nota: String?, causale: String? = nil) {
        guard let a = Assenze.shared.decide(id, stato: stato, deleted: deleted, nota: nota, by: myName, causale: causale) else { return }
        if a.persona == myId {
            _ = Assenze.shared.receiveDecision(a, myId: myId)
        } else {
            var h = WireHeader(type: "absdec", fromId: myId, fromName: myName)
            h.absence = a
            h.admin = true
            deliver(QueuedSend(id: UUID().uuidString, peerId: a.persona, header: h, filePath: nil, convKey: "", itemId: ""))
        }
        for p in net.onlineIds where store.peers[p]?.admin == true { sendAbsences(to: p, everything: true) }
        changed()
    }

    /// Smart working, ferie, malattia o permesso segnati da questo Mac abilitato per una persona.
    func segnaAssenza(persona: String, nome: String, team: String, ruolo: String?, tipo: String, dal: String, al: String,
                      oraDa: String?, oraA: String?, motivo: String?, causale: String? = nil) {
        guard let a = Assenze.shared.registra(persona: persona, nome: nome, team: team, ruolo: ruolo, tipo: tipo, dal: dal, al: al,
                                              oraDa: oraDa, oraA: oraA, motivo: motivo, by: myName, causale: causale) else { return }
        if persona == myId {
            _ = Assenze.shared.receiveDecision(a, myId: myId)
        } else {
            var h = WireHeader(type: "absdec", fromId: myId, fromName: myName)
            h.absence = a
            h.admin = true
            deliver(QueuedSend(id: UUID().uuidString, peerId: persona, header: h, filePath: nil, convKey: "", itemId: ""))
        }
        for p in net.onlineIds where store.peers[p]?.admin == true { sendAbsences(to: p, everything: true) }
        changed()
    }

    /// Tabella degli orari e convalide dei mesi: cifrate, solo tra Mac abilitati.
    func sendOrari(to id: String) {
        guard PresenzeAdmin.shared.isAdmin, !Orari.shared.vuoto,
              let plain = try? JSONEncoder().encode(Orari.shared.pacco), let blob = PresenzeCrypto.encrypt(plain) else { return }
        var h = WireHeader(type: "orari", fromId: myId, fromName: myName)
        h.blob = blob
        net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
    }
    func sendOrariToAdmins() { for id in net.onlineIds where store.peers[id]?.admin == true { sendOrari(to: id) } }

    func addClosure(nome: String, dal: String, al: String) {
        guard Assenze.shared.addClosure(nome: nome, dal: dal, al: al, by: myName) != nil else { return }
        for id in net.onlineIds { sendClosures(to: id) }
    }

    func deleteClosure(_ id: String) {
        guard Assenze.shared.deleteClosure(id, by: myName) != nil else { return }
        for p in net.onlineIds { sendClosures(to: p) }
    }

    /// Chiusure collettive (firmate, comprese quelle eliminate) a un Mac: le vedono tutti.
    func sendClosures(to id: String) {
        let list = Array(Assenze.shared.closures.values)
        guard !list.isEmpty else { return }
        var h = WireHeader(type: "closures", fromId: myId, fromName: myName)
        h.closures = list
        net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
    }

    func notifySimple(title: String, body: String) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = soundsOn ? UNNotificationSound.default : nil
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil),
                                               withCompletionHandler: nil)
    }

    /// Persone che compaiono nel resoconto o tra i Mac conosciuti (per aggiungere una timbratura dimenticata).
    func resocontoPeople() -> [(id: String, name: String, team: String)] {
        var out: [String: (id: String, name: String, team: String)] = [:]
        var latestTs: [String: String] = [:]
        for p in PresenzeAdmin.shared.all where (latestTs[p.persona] ?? "") < p.ts {
            latestTs[p.persona] = p.ts
            out[p.persona] = (p.persona, p.nome, p.team)
        }
        for (id, peer) in store.peers where out[id] == nil {
            out[id] = (id, peer.name, peerTeams(id).first ?? "")
        }
        if out[myId] == nil { out[myId] = (myId, myName, myTeam) }
        return out.values.sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
    }

    /// Timbratura dimenticata, aggiunta da un Mac abilitato: va nel resoconto (marcata "a mano"),
    /// agli altri Mac abilitati e al Mac della persona (che così non vede più l'avviso).
    func addForgottenPunch(persona: String, nome: String, team: String, kind: Timbro, at date: Date) {
        let admin = PresenzeAdmin.shared
        guard admin.isAdmin else { return }
        let now = DateText.isoStamp.string(from: Date())
        var p = Punch(id: UUID().uuidString, persona: persona, nome: nome, team: team, kind: kind.rawValue,
                      ts: DateText.isoStamp.string(from: date), giorno: DateText.iso.string(from: date),
                      arrivo: now, manuale: "aggiunta da " + myName + " il " + AppCore.nowText())
        // firmata con la chiave dei Mac abilitati: chi modifica i file sul proprio Mac non può spacciare
        // una timbratura come "aggiunta dall'ufficio"
        if let k = admin.key, let s = PresenzeCrypto.sign(p.signedText, with: k) { p.sig = s.base64EncodedString() }
        admin.addManual(p)
        if persona == myId {
            storeOwnFix(p)
        } else {
            var h = WireHeader(type: "punchfix", fromId: myId, fromName: myName)
            h.punch = p
            h.admin = true
            deliver(QueuedSend(id: UUID().uuidString, peerId: persona, header: h, filePath: nil, convKey: "", itemId: ""))
        }
        for id in net.onlineIds where store.peers[id]?.admin == true { sendPunches(to: id, everything: true) }
        changed()
    }

    static func nowText() -> String {
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "d/M 'alle' HH:mm"
        return f.string(from: Date())
    }

    /// Timbratura dimenticata che il dipendente può ancora dichiarare: solo quella del giorno lavorativo
    /// precedente, quindi entro il giorno lavorativo successivo (di lunedì per il venerdì).
    func declarableMissing() -> (day: String, missing: Timbro, other: String?)? {
        if isTitolare { return nil }
        guard let day = previousWorkday() else { return nil }
        let recs = SharedDB.shared.records("timbrature", deleted: false)
            .filter { SharedDB.val($0, "persona") == myId && SharedDB.val($0, "giorno") == day }
        let kinds = Set(recs.map { SharedDB.val($0, "kind") })
        guard let m = AppCore.missingKind(kinds), let k = Timbro(rawValue: m) else { return nil }
        // orario dell'altra timbratura del giorno, per non accettare un'uscita prima dell'entrata
        let other = recs.map { SharedDB.val($0, "ts") }.sorted()
        return (day, k, k == .uscita ? other.first : other.last)
    }

    /// Il dipendente dichiara la timbratura dimenticata: segnata come dichiarata a posteriori, non modificabile.
    func declareForgotten(_ k: Timbro, at date: Date) {
        let id = UUID().uuidString
        SharedDB.shared.set(id, col: "timbrature", ["_del": "0", "persona": myId, "nome": myName, "kind": k.rawValue,
                                                    "team": myTeam, "ruolo": myRole ?? "",
                                                    "ts": DateText.isoStamp.string(from: date),
                                                    "giorno": DateText.iso.string(from: date),
                                                    "manuale": "dichiarata dal dipendente il " + AppCore.nowText()])
        PresenzeAdmin.shared.addOwn(myPunches(days: 62))
        sendPunchesToAdmins()
        changed()
    }

    /// Eliminazione dal resoconto (solo Mac abilitati): si propaga agli altri Mac abilitati.
    func deletePunches(_ ids: [String]) {
        PresenzeAdmin.shared.delete(ids)
        for id in net.onlineIds where store.peers[id]?.admin == true { sendPunches(to: id, everything: true) }
    }

    /// Sul Mac della persona: la timbratura aggiunta dall'ufficio entra tra le sue (accettata solo da un Mac abilitato).
    private func receivePunchFix(_ h: WireHeader) {
        // il mittente si dichiara abilitato (anche se il suo "hello" non è ancora arrivato); tocca solo
        // ciò che vede questa persona, non il resoconto, che sta solo sui Mac abilitati
        guard store.peers[h.fromId]?.admin == true || h.admin == true, let p = h.punch, p.persona == myId else { return }
        storeOwnFix(p)
    }

    private func storeOwnFix(_ p: Punch) {
        guard SharedDB.shared.recs[p.id] == nil else { return }
        SharedDB.shared.set(p.id, col: "timbrature", ["_del": "0", "persona": myId, "nome": p.nome, "kind": p.kind,
                                                      "team": p.team, "ruolo": p.ruolo ?? "",
                                                      "ts": p.ts, "giorno": p.giorno, "manuale": p.manuale ?? "ufficio",
                                                      "sig": p.sig ?? ""])
    }

    /// Abilitazione al resoconto con la password: lo si annuncia agli altri, che mandano le loro timbrature.
    func enableResoconto(password: String) -> Bool {
        guard PresenzeAdmin.shared.enable(password: password) else { return false }
        PresenzeAdmin.shared.addOwn(myPunches(days: nil))
        Assenze.shared.adminMerge(Array(Assenze.shared.mine.values))
        for id in net.onlineIds { sendHello(to: id) }
        changed()
        return true
    }

    func disableResoconto() {
        PresenzeAdmin.shared.disable()
        Assenze.shared.adminClear()
        Orari.shared.clear()
        for id in net.onlineIds { sendHello(to: id) }
        changed()
    }

    /// Tipi di timbratura (entrata/uscita) di chi usa questo Mac per giorno, da `start` a ieri.
    private func myPunchKinds(from start: String) -> [String: Set<String>] {
        let today = DateText.iso.string(from: Date())
        var byDay: [String: Set<String>] = [:]
        for r in SharedDB.shared.records("timbrature", deleted: false) where SharedDB.val(r, "persona") == myId {
            let g = SharedDB.val(r, "giorno")
            if g >= start && g < today { byDay[g, default: []].insert(SharedDB.val(r, "kind")) }
        }
        return byDay
    }

    private static func missingKind(_ k: Set<String>) -> String? {
        if k.contains("entrata") && !k.contains("uscita") { return "uscita" }
        if k.contains("uscita") && !k.contains("entrata") { return "entrata" }
        return nil
    }

    /// Irregolarità del mese in corso (oggi escluso), dalla più recente. Per l'avviso rosso nel menu.
    /// Comprende anche il giorno lavorativo precedente quando cade nel mese prima (es. il 1° del mese).
    func missingPunches() -> [(day: String, missing: String)] {
        if isTitolare { return [] }
        var start = String(DateText.iso.string(from: Date()).prefix(7)) + "-01"
        if let prev = previousWorkday(), prev < start { start = prev }
        let byDay = myPunchKinds(from: start)
        return byDay.keys.sorted(by: >).compactMap { day in
            AppCore.missingKind(byDay[day] ?? []).map { (day, $0) }
        }
    }

    /// Giorno lavorativo precedente: l'ultimo giorno prima di oggi con almeno una timbratura
    /// (di lunedì è il venerdì, o il sabato se si è lavorato; dopo le ferie l'ultimo giorno lavorato).
    func previousWorkday() -> String? {
        guard let from = Calendar.current.date(byAdding: .day, value: -45, to: Date()) else { return nil }
        return myPunchKinds(from: DateText.iso.string(from: from)).keys.max()
    }

    static func dayName(_ iso: String) -> String {
        guard let d = DateText.iso.date(from: iso) else { return iso }
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE d MMMM"
        return f.string(from: d)
    }

    /// Notifica (una volta sola) se nel giorno lavorativo precedente manca l'uscita o l'entrata.
    /// Parte all'avvio e ogni ora: di fatto il primo giorno in cui riaccende il Mac.
    func checkMissingPunches() {
        guard !isTitolare, let day = previousWorkday() else { return }
        let byDay = myPunchKinds(from: day)
        guard let missing = AppCore.missingKind(byDay[day] ?? []) else { return }
        var fired = Set(store.settings.alertsFired ?? [])
        var any = false
        for m in [(day: day, missing: missing)] {
            let key = "timbro|" + m.day + "|" + m.missing
            if fired.contains(key) { continue }
            fired.insert(key)
            any = true
            let content = UNMutableNotificationContent()
            content.title = "Timbratura: manca " + (m.missing == "uscita" ? "l'uscita" : "l'entrata")
            content.body = AppCore.dayName(m.day).capitalized + " non hai timbrato "
                + (m.missing == "uscita" ? "l'uscita" : "l'entrata") + ". Avvisa l'ufficio con l'orario giusto."
            content.sound = soundsOn ? UNNotificationSound.default : nil
            let req = UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil)
            UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
        }
        if any {
            store.settings.alertsFired = Array(fired)
            changed()
        }
    }

    /// Oggi: ora della prima entrata e dell'ultima uscita (nil = non timbrata).
    /// Gli orari il dipendente li vede solo per il giorno corrente; per i giorni passati solo le spunte.
    func todayTimes() -> (entrata: String?, uscita: String?) {
        let today = DateText.iso.string(from: Date())
        let mine = SharedDB.shared.records("timbrature", deleted: false)
            .filter { SharedDB.val($0, "persona") == myId && SharedDB.val($0, "giorno") == today }
            .sorted { SharedDB.val($0, "ts") < SharedDB.val($1, "ts") }
        let e = mine.first { SharedDB.val($0, "kind") == "entrata" }
        let u = mine.last { SharedDB.val($0, "kind") == "uscita" }
        return (e.map { DateText.hhmm(SharedDB.val($0, "ts")) }, u.map { DateText.hhmm(SharedDB.val($0, "ts")) })
    }

    /// Ultima timbratura di oggi su questo Mac: "entrata", "uscita" o nil. Per l'arco nella barra.
    func lastPunchToday() -> String? {
        if isTitolare { return nil }
        let today = DateText.iso.string(from: Date())
        return SharedDB.shared.records("timbrature", deleted: false)
            .filter { SharedDB.val($0, "persona") == myId && SharedDB.val($0, "giorno") == today }
            .max { SharedDB.val($0, "ts") < SharedDB.val($1, "ts") }
            .map { SharedDB.val($0, "kind") }
    }

    // MARK: - Dati condivisi

    /// Le pratiche vanno solo ai Mac "Signorotto + Partners"; il "Da fare" a tutti.
    func sendDB(to id: String, _ recs: [Rec]) {
        // ogni società riceve solo i propri dati (pratiche: solo Signorotto + Partners)
        let pt = peerTeams(id)
        guard !pt.isEmpty else { return }
        // le timbrature non viaggiano con i dati condivisi: vanno cifrate ai soli Mac abilitati (sendPunches)
        // "tutti" (pianta dello studio e posizioni dei Mac) va a ogni Mac, qualunque sia la sua società
        var out = recs.filter { $0.col != "timbrature" && (pt.contains(SharedDB.teamOf($0)) || SharedDB.teamOf($0) == "tutti") }
        // lavori passati a un altro reparto: al reparto di prima va solo il riferimento (id e reparto nuovo, punto 30)
        for r in recs where r.col != "timbrature" && !pt.contains(SharedDB.teamOf(r)) && SharedDB.teamOf(r) != "tutti" {
            let prev = Set(SharedDB.val(r, "_teamPrev").split(separator: ",").map(String.init))
            guard !prev.isDisjoint(with: pt) else { continue }
            out.append(Rec(id: r.id, col: r.col, f: r.f.filter { $0.key == "_team" || $0.key == "_teamPrev" }))
        }
        guard !out.isEmpty else { return }
        var h = WireHeader(type: "db", fromId: myId, fromName: myName)
        h.db = out
        net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
    }

    private func receiveDB(_ recs: [Rec]) {
        let mine = Set(myTeams)
        let known = Set(SharedDB.shared.all.map { $0.id })
        let accepted = recs.filter { r in
            guard r.col != "timbrature" else { return false }
            if mine.contains(SharedDB.teamOf(r)) || SharedDB.teamOf(r) == "tutti" { return true }
            // riferimento di un lavoro che avevo e che è passato a un altro reparto: si aggiorna solo il reparto
            return known.contains(r.id) && Set(r.f.keys).isSubset(of: ["_team", "_teamPrev"])
        }
        SharedDB.shared.merge(accepted)
    }

    /// Avvisi a tutti: pratiche a 30, 7, 1 giorno e il giorno stesso; "Da fare" il giorno prima e il giorno stesso;
    /// integrazioni a 15, 7, 3, 1 giorno, il giorno stesso e una volta se il termine è passato; consegne a 3, 1 giorno, il giorno stesso
    /// e nelle ultime tre ore (se l'ora è indicata).
    func checkDeadlines() {
        var fired = Set(store.settings.alertsFired ?? [])
        let before = fired.count
        let db = SharedDB.shared
        func check(_ col: String, _ dateKey: String, _ thresholds: [Int], _ title: (Int) -> String, _ body: (Rec) -> String) {
            for r in db.records(col, deleted: false) {
                if col == "todo" && SharedDB.val(r, "fatto") == "1" { continue }
                if col == "pratiche" && Pratica.closed(r) { continue }
                let date = dateKey == "inizioEntro" ? Pratica.inizioEntro(r) : SharedDB.val(r, dateKey)
                guard let d = DateText.days(date), d >= 0, let t = thresholds.first(where: { d <= $0 }) else { continue }
                let key = col + "|" + r.id + "|" + date + "|" + String(t)
                fire(key, col, r, title(d), body(r) + "  ·  " + DateText.display(date))
            }
        }
        func fire(_ key: String, _ col: String, _ r: Rec, _ title: String, _ body: String) {
            guard fired.insert(key).inserted else { return }
            notifyWindow(title: title, body: body, window: col)
            // sul telefono: tutte le pratiche; dei lavori solo i propri e quelli di nessuno
            let who = SharedDB.val(r, "assegnatoId")
            if col == "pratiche" || who.isEmpty || who == myId {
                Connect.shared.pushAvviso(title: title, body: body, view: col == "todo" ? "lavori" : col)
            }
        }
        func when(_ d: Int) -> String { return d == 0 ? "oggi" : d == 1 ? "domani" : "tra \(d) giorni" }
        let name: (Rec) -> String = { r in
            [SharedDB.val(r, "nome"), SharedDB.val(r, "progetto")].filter { !$0.isEmpty }.joined(separator: " — ")
        }
        if isSP {
            check("pratiche", "fine", [0, 1, 7, 30], { "Fine lavori " + when($0) }, name)
            check("pratiche", "inizioEntro", [0, 1, 7, 30], { "Inizio lavori da comunicare entro " + when($0) }, name)
            for r in db.records("pratiche", deleted: false) where Pratica.attendeIntegrazioni(r) {
                let date = Pratica.integraEntro(r)
                guard let d = DateText.days(date) else {
                    // stato scelto da più di un'ora e termine non scritto: lo si ricorda una volta
                    if SharedDB.val(r, "stato") == "Integrazione richiesta", let at = r.f["stato"]?.at, Date().timeIntervalSince(at) > 3600 {
                        fire("pratiche|" + r.id + "|integra|manca", "pratiche", r, "Integrazione richiesta: manca il termine", name(r))
                    }
                    continue
                }
                guard d >= -30, let t = d < 0 ? -1 : [0, 1, 3, 7, 15].first(where: { d <= $0 }) else { continue }
                fire("pratiche|" + r.id + "|integra|" + date + "|" + String(t), "pratiche", r,
                     d < 0 ? "Termine integrazioni passato" : "Integrazioni da consegnare " + when(d), name(r) + "  ·  " + DateText.display(date))
            }
        }
        let lavoro: (Rec) -> String = { r in
            let who = SharedDB.val(r, "assegnato")
            return SharedDB.val(r, "lavoro") + (who.isEmpty ? "" : " (" + who + ")")
        }
        check("todo", "entro", [0, 1], { "Da fare entro " + when($0) }, lavoro)
        // consegne: finora si vedevano solo nel cronometro
        let hm = DateFormatter()
        hm.locale = Locale(identifier: "it_IT")
        hm.dateFormat = "HH:mm"
        for col in ["pratiche", "todo"] where col == "todo" || isSP {
            for r in db.records(col, deleted: false) {
                let over = col == "todo" ? SharedDB.val(r, "fatto") == "1" : Pratica.closed(r)
                if over { continue }
                let date = SharedDB.val(r, "consegna")
                guard let due = Consegne.due(r), let d = DateText.days(date), d >= 0, due > Date() else { continue }
                let hour = Consegne.time(r) != nil ? " alle " + hm.string(from: due) : ""
                let key = col + "|" + r.id + "|consegna|" + date + hour + "|"
                var body = col == "todo" ? lavoro(r) : name(r)
                if let (a, b) = Consegne.progress(r) { body += "  ·  \(a)/\(b) elaborati" }
                if !hour.isEmpty, due.timeIntervalSinceNow < 3 * 3600 {
                    fired.insert(key + "0")
                    fire(key + "ore", col, r, "Consegna " + when(d) + hour, body)
                } else if let t = [0, 1, 3].first(where: { d <= $0 }) {
                    if col == "todo", t < 3, SharedDB.val(r, "entro") == date { continue }   // già avvisato da "Entro"
                    fire(key + String(t), col, r, "Consegna " + when(d) + hour, body + "  ·  " + DateText.display(date))
                }
            }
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

    /// Una volta al giorno: pacchetti già consegnati, e un avviso per i Mac che non si vedono più da due mesi.
    private func dailyCleaning() {
        let ud = UserDefaults.standard, today = DateText.iso.string(from: Date())
        guard ud.string(forKey: "hp.cleaning.day") != today else { return }
        ud.set(today, forKey: "hp.cleaning.day")
        store.cleanOutbox()
        var told = ud.dictionary(forKey: "hp.gone.told") as? [String: Double] ?? [:]
        for p in store.peers.values {
            guard let seen = p.lastSeen, Date().timeIntervalSince(seen) > 60 * 86400,
                  Date().timeIntervalSince1970 - (told[p.id] ?? 0) > 30 * 86400 else { continue }
            told[p.id] = Date().timeIntervalSince1970
            let n = store.queue.filter { $0.peerId == p.id }.count
            notifySimple(title: p.name + " non si vede da due mesi",
                         body: "Se quel Mac non c'è più, dimenticalo dall'elenco delle persone" + (n > 0 ? ": ha \(n) messaggi in attesa." : "."))
        }
        ud.set(told, forKey: "hp.gone.told")
    }

    /// Copia di sicurezza giornaliera in ~/Library/Application Support/Hyperplus/Backup (ultime 30).
    func dailyBackup() {
        let fm = FileManager.default
        let dir = store.dir.appendingPathComponent("Backup", isDirectory: true)
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        let today = DateText.iso.string(from: Date())
        guard SharedDB.shared.isReliable else { return }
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
        // copia completa dei dati condivisi (per ripristino). Mai da un archivio illeggibile (sarebbe vuota) e le copie
        // vecchie si tolgono solo dopo aver riletto bene quella nuova (revisione 3, punto 55).
        guard SharedDB.shared.isReliable else { return }
        let raw = dir.appendingPathComponent("shared-" + today + ".json")
        if !fm.fileExists(atPath: raw.path), let d = try? JSONEncoder().encode(SharedDB.shared.recs) {
            try? d.write(to: raw, options: .atomic)
        }
        guard let back = try? Data(contentsOf: raw), let check = try? JSONDecoder().decode([String: Rec].self, from: back),
              !check.isEmpty || SharedDB.shared.recs.isEmpty else { return }   // copia nuova non valida: le vecchie restano
        let olds = ((try? fm.contentsOfDirectory(atPath: dir.path)) ?? []).filter { $0.hasPrefix("shared-") }.sorted()
        if olds.count > 30 {
            for f in olds.prefix(olds.count - 30) { try? fm.removeItem(at: dir.appendingPathComponent(f)) }
        }
    }

    /// Dipendente o collaboratore esterno. Gli accessi servono alla sicurezza (sapere chi c'era, per esempio
    /// se c'è un problema su un file del server): per gli esterni funziona tutto uguale, ma nel resoconto
    /// stanno a parte e senza conteggio ore.
    var myRole: String? { return store.settings.ruolo }
    var isCollaboratore: Bool { return store.settings.ruolo == "collaboratore" }
    /// Titolare (o Mac della sala riunioni): non timbra, niente avvisi di timbrature mancanti né richieste di ferie.
    /// Il resoconto degli accessi resta a parte: si abilita con la password, come prima.
    var isTitolare: Bool { return store.settings.ruolo == "titolare" }
    /// Mac di una sala riunioni o postazione condivisa: non timbra (come il titolare, le presenze non cambiano)
    /// e non è una persona: niente gettoni, sfide o personaggio di Nutria Fight Club.
    var isSala: Bool { return store.settings.sala == true }
    func isRoom(_ id: String) -> Bool { return id == myId ? isSala : (store.peers[id]?.sala == true) }
    func setSala(_ on: Bool) {
        guard isSala != on else { return }
        store.settings.sala = on ? true : nil
        if on { setRole("titolare") }
        for id in net.onlineIds { sendHello(to: id) }
        changed()
    }

    func setRole(_ r: String) {
        guard ["dipendente", "collaboratore", "titolare"].contains(r), store.settings.ruolo != r else { return }
        store.settings.ruolo = r
        if r != "titolare" {
            // le timbrature già registrate da titolare non esistono; quelle vecchie restano col ruolo di allora
            PresenzeAdmin.shared.updateOwnRole(myId, r)
            sendPunchesToAdmins()
        }
        changed()
    }

    func rename(_ newName: String) {
        let n = newName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !n.isEmpty else { return }
        store.settings.myName = n
        SharedDB.shared.myName = n
        Ricorrenze.mioNome = n
        for id in net.onlineIds { sendHello(to: id) }
        changed()
    }

    /// Mette la cartella dei file ricevuti nella barra laterale del Finder ("Preferiti"), una volta sola.
    /// Usa un'interfaccia di macOS ormai deprecata: se su una versione recente non funziona, non succede nulla.
    func addFolderToSidebar() {
        // Disattivata dalla 2.1.152: l'interfaccia di sistema (LSSharedFileList, deprecata) fa chiudere Hyper+ su
        // Mojave al primo avvio di ogni versione nuova (rapporti di crash del 21/12/2026). La cartella dei ricevuti
        // si aggiunge alla barra del Finder trascinandola una volta a mano.
        return
    }

    /// Vecchia versione, non più chiamata (tenuta per riferimento).
    private func addFolderToSidebarLegacy() {
        guard store.settings.sidebarAdded != true else { return }
        // da Big Sur in poi questa interfaccia non è affidabile: meglio non toccarla
        if #available(macOS 11.0, *) { return }
        let folder = URL(fileURLWithPath: store.settings.receiveFolder, isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        guard let list = LSSharedFileListCreate(nil, kLSSharedFileListFavoriteItems.takeUnretainedValue(), nil)?.takeRetainedValue() else { return }
        var seed: UInt32 = 0
        if let snap = LSSharedFileListCopySnapshot(list, &seed)?.takeRetainedValue() {
            for obj in (snap as NSArray) {
                let it = obj as! LSSharedFileListItem   // cast di tipo CF: non può fallire
                guard let cf = LSSharedFileListItemCopyResolvedURL(it, 0, nil)?.takeRetainedValue() else { continue }
                if (cf as URL).standardizedFileURL.path == folder.standardizedFileURL.path {
                    store.settings.sidebarAdded = true
                    store.save()
                    return
                }
            }
        }
        if LSSharedFileListInsertItemURL(list, kLSSharedFileListItemLast.takeUnretainedValue(), nil, nil, folder as CFURL, nil, nil) != nil {
            store.settings.sidebarAdded = true
            store.save()
        }
    }

    func setReceiveFolder(_ url: URL) {
        store.settings.receiveFolder = url.path
        store.settings.sidebarAdded = nil
        net.receiveFolder = url
        addFolderToSidebar()
        changed()
    }

    func setLogo(_ choice: String) {
        store.settings.logo = choice
        SharedDB.shared.teams = Set(myTeams)
        for id in net.onlineIds { sendHello(to: id) }   // gli altri Mac rispondono con i dati della nuova società   // gli altri sanno se fai parte di Signorotto + Partners
        changed()
    }

    // MARK: - Reset di questo Mac (protetto dalla password dei Mac abilitati)

    func verifyAdminPassword(_ pw: String) -> Bool {
        return PresenzeCrypto.unlock(pw) != nil
    }

    var onlineAdmins: [String] {
        return net.onlineIds.filter { store.peers[$0]?.admin == true }
    }

    // MARK: - Consegna verificata prima del reset (revisione 3, punto 22)

    private var ackWaiters: [String: (Set<String>) -> Void] = [:]

    private func sendSaveAck(_ req: String, _ ids: [String], to peer: String) {
        var h = WireHeader(type: "pack", fromId: myId, fromName: myName)
        h.msgId = req
        h.ids = ids
        net.send(to: peer, header: h, fileURL: nil, label: "") { _ in }
    }

    /// Esito della consegna: verificato solo se un Mac abilitato conferma di aver SALVATO tutti gli elementi
    /// (non basta la ricezione in rete). Un Mac abilitato con una versione vecchia non conferma: "non verificato".
    struct FlushResult { var verified: Bool; var detail: [String] }

    func flushToAdmins(completion: @escaping (FlushResult) -> Void) {
        let admins = onlineAdmins
        let isAdmin = PresenzeAdmin.shared.isAdmin
        // chi è abilitato passa tutto il resoconto (accessi e richieste di tutti) all'altro Mac abilitato
        var punches = myPunches(days: 62)
        var absences = Array(Assenze.shared.mine.values)
        if isAdmin {
            let all = PresenzeAdmin.shared.all, ids = Set(all.map { $0.id })
            punches = all + punches.filter { !ids.contains($0.id) }
            let aa = Array(Assenze.shared.all.values), aids = Set(aa.map { $0.id })
            absences = aa + absences.filter { !aids.contains($0.id) }
        }
        var detail: [String] = []
        if !isAdmin {
            let older = myPunches(days: nil).count - myPunches(days: 62).count
            if older > 0 { detail.append("\(older) accessi più vecchi di 62 giorni non vengono ritrasmessi: se l'ufficio non li ha già ricevuti, dopo il reset non ci sono più.") }
        }
        guard !admins.isEmpty else {
            detail.insert("Nessun Mac abilitato è in rete.", at: 0)
            completion(FlushResult(verified: punches.isEmpty && absences.isEmpty, detail: detail))
            return
        }
        let wantP = Set(punches.map { $0.id }), wantA = Set(absences.map { $0.id })
        var pending = admins.count
        var anyOK = false
        var finished = false
        func done(_ admin: String, _ ok: Bool, _ why: String?) {
            if ok { anyOK = true } else if let w = why { detail.append(peerName(admin) + ": " + w) }
            pending -= 1
            if pending == 0 && !finished { finished = true; completion(FlushResult(verified: anyOK, detail: detail)) }
        }
        for admin in admins {
            var gotP: Set<String>? = wantP.isEmpty ? [] : nil
            var gotA: Set<String>? = wantA.isEmpty ? [] : nil
            var closed = false
            let check = {
                guard !closed, let p = gotP, let a = gotA else { return }
                closed = true
                let ok = wantP.isSubset(of: p) && wantA.isSubset(of: a)
                done(admin, ok, ok ? nil : "ha ricevuto ma non ha confermato il salvataggio di tutto")
            }
            if !wantP.isEmpty, let plain = try? JSONEncoder().encode(punches), let blob = PresenzeCrypto.encrypt(plain) {
                let r = UUID().uuidString
                ackWaiters[r] = { ids in gotP = ids; check() }
                var h = WireHeader(type: "punch", fromId: myId, fromName: myName)
                h.blob = blob
                h.msgId = r
                net.send(to: admin, header: h, fileURL: nil, label: "") { _ in }
            }
            if !wantA.isEmpty, let plain = try? JSONEncoder().encode(absences), let blob = PresenzeCrypto.encrypt(plain) {
                let r = UUID().uuidString
                ackWaiters[r] = { ids in gotA = ids; check() }
                var h = WireHeader(type: "absreq", fromId: myId, fromName: myName)
                h.blob = blob
                h.msgId = r
                net.send(to: admin, header: h, fileURL: nil, label: "") { _ in }
            }
            check()
            DispatchQueue.main.asyncAfter(deadline: .now() + 25) {
                guard !closed else { return }
                closed = true
                done(admin, false, "nessuna conferma di salvataggio (spento, rete lenta o versione vecchia di Hyper+)")
            }
        }
    }

    // MARK: - File ricevuti da togliere nel reset (revisione 3, punto 01)

    /// Solo i file ricevuti e riconoscibili: dentro la cartella dei ricevuti, arrivati da altri, ancora uguali a come
    /// sono arrivati (stessa dimensione; stessa data di modifica se registrata). Tutto il resto si conserva.
    func receivedFilesForReset() -> (trash: [URL], kept: Int) {
        let fm = FileManager.default
        let root = URL(fileURLWithPath: store.settings.receiveFolder, isDirectory: true).standardizedFileURL.path + "/"
        var trash: [URL] = [], seen = Set<String>(), kept = 0
        for list in store.history.values {
            for it in list where !it.outgoing && it.fileName != nil {
                guard let p = it.filePath else { continue }
                let u = URL(fileURLWithPath: p).standardizedFileURL
                guard u.path.hasPrefix(root), !seen.contains(u.path), fm.fileExists(atPath: u.path) else { continue }
                seen.insert(u.path)
                var isDir: ObjCBool = false
                fm.fileExists(atPath: u.path, isDirectory: &isDir)
                let attrs = try? fm.attributesOfItem(atPath: u.path)
                let size = (attrs?[.size] as? NSNumber)?.int64Value
                let mtime = (attrs?[.modificationDate] as? Date)?.timeIntervalSince1970
                var ok = !isDir.boolValue && size != nil && size == it.fileSize
                if ok, let rec = it.recvMtime, let m = mtime { ok = abs(rec - m) < 2 }
                else if ok, let m = mtime { ok = m <= it.date.addingTimeInterval(7 * 86400).timeIntervalSince1970 }   // modificato molto dopo: si tiene
                if ok { trash.append(u) } else { kept += 1 }
            }
        }
        return (trash, kept)
    }

    /// Azzera questo Mac: nuova identità, niente chat, gruppi, foto, accessi, richieste, chiave del resoconto.
    /// Restano pratiche e "Da fare" (dati dell'ufficio). Revisione 3, punti 01 e 21: prima si prepara e si verifica
    /// fuori dalla cartella dei dati una copia dei soli dati da tenere; se qualcosa non torna il reset si ferma
    /// prima di ogni operazione irreversibile. Dei ricevuti si cestinano solo i file indicati (mai la cartella).
    /// nil = reset avviato; altrimenti il motivo per cui non si è fatto nulla.
    static var resetStaging: URL {
        return Store.shared.dir.deletingLastPathComponent().appendingPathComponent("Hyperplus-reset", isDirectory: true)
    }

    private var resetting = false

    func resetThisMac(trashFiles: [URL]) -> String? {
        let fm = FileManager.default
        let db = SharedDB.shared
        guard !db.loadFailed else { return "L'archivio delle pratiche non si legge: il reset è sospeso per non perderle. Ripristina prima una copia valida." }
        // 1. copia dei soli dati da tenere (pratiche e Da fare, senza accessi), scritta, riletta e confrontata
        let keep = db.recs.filter { $0.value.col != "timbrature" }
        let enc = JSONEncoder()
        enc.outputFormatting = [.sortedKeys]
        guard let data = try? enc.encode(keep) else { return "Non riesco a preparare la copia delle pratiche." }
        let stage = AppCore.resetStaging
        try? fm.removeItem(at: stage)
        do { try fm.createDirectory(at: stage, withIntermediateDirectories: true) } catch { return "Non riesco a creare la copia di sicurezza: " + error.localizedDescription }
        let staged = stage.appendingPathComponent("shared.json")
        do { try data.write(to: staged, options: .atomic) } catch { return "Non riesco a scrivere la copia di sicurezza: " + error.localizedDescription }
        guard let back = try? Data(contentsOf: staged), let check = try? JSONDecoder().decode([String: Rec].self, from: back),
              let again = try? enc.encode(check), again == data, Set(check.keys) == Set(keep.keys) else {
            try? fm.removeItem(at: stage)
            return "La copia di sicurezza delle pratiche non corrisponde all'originale: reset annullato."
        }
        // 2. da qui niente più aggiornamenti in arrivo, poi le operazioni irreversibili
        resetting = true
        Archivio.frozen = true   // e niente più salvataggi: i dati personali non devono ricomparire
        for id in net.onlineIds {
            let h = WireHeader(type: "bye", fromId: myId, fromName: myName)
            net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
        }
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()   // promemoria programmati
        center.removeAllDeliveredNotifications()
        for u in trashFiles where fm.fileExists(atPath: u.path) {
            try? fm.trashItem(at: u, resultingItemURL: nil)   // uno per uno: la cartella e gli altri file restano
        }
        // un attimo per far partire i "bye", poi via i dati personali, dentro la copia verificata e riavvio
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
            guard let self = self else { return }
            let dir = self.store.dir
            self.store.drain()
            for f in (try? fm.contentsOfDirectory(atPath: dir.path)) ?? [] {
                try? fm.removeItem(at: dir.appendingPathComponent(f))
            }
            try? fm.removeItem(at: Archivio.recoveryDir)   // copie di recupero con chat e accessi della postazione
            let dst = dir.appendingPathComponent("shared.json")
            if (try? fm.moveItem(at: staged, to: dst)) == nil { try? fm.copyItem(at: staged, to: dst) }
            if let d = try? Data(contentsOf: dst), d == data { try? fm.removeItem(at: stage) }   // altrimenti resta per il recupero all'avvio
            AppCore.relaunch()   // niente salvataggi in uscita: i file sono già stati azzerati
        }
        return nil
    }

    func forgetPeer(_ id: String) {
        store.peers.removeValue(forKey: id)
        store.queue.removeAll { $0.peerId == id }
        store.unread.remove(ConvRef(kind: .direct, id: id).key)
        changed()
    }

    // MARK: - Invio

    func sendText(_ text: String, to c: ConvRef, replyTo: String? = nil, quote: String? = nil, quoteOf: String? = nil, rocket: Bool = false) {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        let rcpts = recipients(for: c)
        let msgId = UUID().uuidString
        let now = Date()
        var item = ChatItem(id: msgId, date: now, fromId: myId, fromName: myName, text: t,
                            fileName: nil, filePath: nil, fileSize: nil, outgoing: true)
        item.total = rcpts.count
        item.replyTo = replyTo
        item.quote = quote
        item.quoteOf = quoteOf
        if rocket { item.rocket = true }
        append(item, to: c)
        var out: [QueuedSend] = []
        for p in rcpts {
            var h = WireHeader(type: "text", fromId: myId, fromName: myName)
            if rocket { h.rocket = true }
            h.conv = c
            h.msgId = msgId
            h.text = t
            h.date = now
            h.replyTo = replyTo
            h.quote = quote
            h.quoteOf = quoteOf
            if c.kind == .group { h.group = store.groups[c.id] }
            out.append(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: nil, convKey: c.key, itemId: msgId))
        }
        deliverAll(out)
        Connect.shared.forward(c, id: msgId, kind: "text", text: t, date: now, replyTo: replyTo, quote: quote, quoteOf: quoteOf)   // solo se qualcuno ha un telefono collegato
        if c.kind == .all { Onda.shared.messageToAll(from: myId, sentAt: now) }
        changed()
    }

    // MARK: - Calcoli (visibili solo qui)

    func addLocalCalc(_ result: String, query: String, to c: ConvRef) {
        var item = ChatItem(id: UUID().uuidString, date: Date(), fromId: myId, fromName: "Calcolo", text: result,
                            fileName: nil, filePath: nil, fileSize: nil, outgoing: false)
        item.local = true
        item.localQuery = query
        append(item, to: c)
        changed()
    }

    func removeLocal(_ id: String, in c: ConvRef) {
        store.history[c.key]?.removeAll { $0.id == id && $0.local == true }
        changed()
    }

    // MARK: - Promemoria e messaggi programmati

    /// Promemoria su un messaggio: notifica di sistema all'ora scelta (arriva anche con l'app in secondo piano;
    /// serve che il Mac sia acceso).
    func remind(_ itemId: String, in c: ConvRef, at date: Date) {
        guard let it = store.history[c.key]?.first(where: { $0.id == itemId }) else { return }
        let content = UNMutableNotificationContent()
        content.title = "Promemoria · " + title(c)
        let who = it.outgoing ? "Tu" : it.fromName
        // le parti oscurate restano oscurate anche nel promemoria (punto 32)
        content.body = who + ": " + (it.text.map { AppCore.hidingSpoilers($0) }
            ?? (it.spoiler == true ? "📎 Allegato oscurato" : it.fileName.map { "📎 " + $0 }) ?? "")
        content.sound = UNNotificationSound.default
        content.userInfo = ["conv": c.key]
        let comps = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: date)
        let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "remind-" + UUID().uuidString,
                                                                     content: content, trigger: trigger), withCompletionHandler: nil)
    }

    func schedule(_ text: String, to c: ConvRef, at date: Date, replyTo: String? = nil) {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        store.scheduled.append(ScheduledMsg(id: UUID().uuidString, convKey: c.key, text: t, at: date, replyTo: replyTo))
        changed()
    }

    func cancelScheduled(_ id: String) {
        store.scheduled.removeAll { $0.id == id }
        changed()
    }

    /// Invia i messaggi programmati scaduti (anche in ritardo, se il Mac era spento all'ora prevista).
    /// Uno alla volta: si toglie dalla lista e si salva insieme all'invio in coda, così un'interruzione non perde i
    /// successivi. Se la conversazione non esiste più il messaggio resta, sospeso, con il motivo (punto 27).
    func sendDueScheduled() {
        let now = Date()
        for m in store.scheduled where m.at <= now && m.sospeso == nil {
            guard let c = ConvRef(key: m.convKey), ChatWindowController.convExists(c), !recipients(for: c).isEmpty else {
                if let i = store.scheduled.firstIndex(where: { $0.id == m.id }) {
                    store.scheduled[i].sospeso = "la conversazione non esiste più o non ha destinatari"
                    store.save()
                    notifySimple(title: "Messaggio programmato sospeso", body: "\u{201C}" + String(AppCore.hidingSpoilers(m.text).prefix(60)) + "\u{201D}: la conversazione non esiste più.")
                }
                continue
            }
            store.scheduled.removeAll { $0.id == m.id }
            sendText(m.text, to: c, replyTo: m.replyTo)   // salva storico, coda e programmati insieme
        }
    }

    // MARK: - Modifica, eliminazione e messaggi fissati

    /// Operazioni arrivate prima del messaggio a cui si riferiscono (ordine di consegna non garantito).
    private var pendingOps: [String: [WireHeader]] = [:]

    func editMessage(_ itemId: String, in c: ConvRef, text: String) {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        let cur = store.history[c.key]?.first(where: { $0.id == itemId })?.editRev ?? 0
        sendMessageOp("edit", itemId, in: c) { h in h.text = t; h.rev = cur + 1 }
    }

    func deleteMessage(_ itemId: String, in c: ConvRef) {
        sendMessageOp("delete", itemId, in: c) { _ in }
    }

    func setPinned(_ itemId: String, in c: ConvRef, _ on: Bool) {
        sendMessageOp("pin", itemId, in: c) { h in h.pin = on }
    }

    /// Reazioni. Solo emoji che esistono anche su Mojave (Emoji 11), più la nutria disegnata dall'app ("nutria").
    static let reactionEmoji = ["👍", "nutria", "✅", "👀", "❤️", "😂", "🤣", "🙏", "🔥", "🎉", "🥳", "🤔", "😅",
                                "🙄", "😱", "🤬", "🖕", "💩", "☕", "🍺", "🏗️"]

    /// Aggiunge o toglie la mia reazione.
    func toggleReaction(_ itemId: String, in c: ConvRef, _ emoji: String) {
        guard let item = store.history[c.key]?.first(where: { $0.id == itemId }) else { return }
        let on = !(item.reactions?[emoji]?.contains(myId) ?? false)
        sendMessageOp("react", itemId, in: c) { h in h.text = emoji; h.pin = on }
    }

    // MARK: - "Ricevuto" e solleciti

    /// Chiedo (o smetto di chiedere) la conferma "Ricevuto" su un mio messaggio.
    func setAskAck(_ itemId: String, in c: ConvRef, _ on: Bool) {
        sendMessageOp("askack", itemId, in: c) { h in h.pin = on }
    }

    /// Confermo "Ricevuto" su un messaggio di un collega.
    func sendAck(_ itemId: String, in c: ConvRef) {
        guard let it = store.history[c.key]?.first(where: { $0.id == itemId }), !it.outgoing,
              !(it.ackBy ?? []).contains(myId) else { return }
        sendMessageOp("ack", itemId, in: c) { h in h.pin = true }
    }

    /// Chi manca: chi non ha confermato (se chiedo "Ricevuto") o chi non ha ancora letto.
    func missing(for it: ChatItem, in c: ConvRef) -> [String] {
        let all = recipients(for: c)
        if it.askAck == true { return all.filter { !(it.ackBy ?? []).contains($0) } }
        return all.filter { !(it.readBy ?? []).contains($0) }
    }

    private var lastNudge: [String: Date] = [:]

    /// Sollecito a chi manca: sul suo Mac compare un avviso con il messaggio e il pulsante per aprirlo.
    func nudge(_ itemId: String, in c: ConvRef) {
        guard let it = store.history[c.key]?.first(where: { $0.id == itemId }), it.outgoing, it.deleted != true else { return }
        let who = missing(for: it, in: c)
        guard !who.isEmpty else { return }
        if let l = lastNudge[itemId], Date().timeIntervalSince(l) < 60 { alert("Sollecito già mandato meno di un minuto fa."); return }
        lastNudge[itemId] = Date()
        var h = WireHeader(type: "nudge", fromId: myId, fromName: myName)
        h.conv = c
        h.msgId = itemId
        h.text = String(AppCore.hidingSpoilers(it.text ?? ("📎 " + (it.fileName ?? ""))).prefix(140))
        h.pin = it.askAck == true
        if c.kind == .group { h.group = store.groups[c.id] }
        for p in who {
            deliver(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: nil, convKey: c.key, itemId: ""))
        }
        let names = who.map { displayName($0) }
        GestureCard(image: nil, title: "Sollecito mandato", subtitle: AppCore.listText(names), seconds: 3).show()
    }

    private func receiveNudge(_ h: WireHeader) {
        let c = conv(for: h)
        let name = h.fromName.isEmpty ? peerName(h.fromId) : h.fromName
        let img = avatar(h.fromId) ?? Style.badgeImage(Style.initials(name), size: 60)
        let what = h.pin == true ? "aspetta il tuo «Ricevuto»" : "ti chiede di leggere"
        let card = GestureCard(image: img, title: name + " " + what, subtitle: "“" + (h.text ?? "") + "”", button: "Apri", seconds: 20)
        let key = c.key, msg = h.msgId
        let openIt = {
            ChatWindowController.shared.show(convKey: key)
            if let m = msg { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { ChatWindowController.shared.reveal(messageId: m) } }
        }
        card.onButton = openIt
        card.onClick = { [weak card] in card?.close(); openIt() }
        card.show()
        if soundsOn && !CallDetector.inCall() { NSSound(named: "Glass")?.play() }
    }

    /// Unisce i miei messaggi consecutivi in uno solo: il primo prende tutto il testo, gli altri spariscono.
    func mergeMessages(_ ids: [String], in c: ConvRef) {
        guard ids.count >= 2, let list = store.history[c.key] else { return }
        let items = ids.compactMap { id in list.first { $0.id == id } }
        guard items.count == ids.count, items.allSatisfy({ $0.outgoing && $0.fromId == myId && $0.text != nil && $0.deleted != true })
        else { return }
        // ricontrollo al momento dell'unione: i messaggi assorbiti non devono avere risposte (arrivate nel frattempo, punto 53)
        let absorbed = Set(ids.dropFirst())
        if list.contains(where: { $0.replyTo.map { absorbed.contains($0) } ?? false }) {
            alert("Uno dei messaggi da unire ha ricevuto una risposta: l'unione non si fa, per non staccare la risposta dal suo messaggio.")
            return
        }
        let joined = items.compactMap { $0.text }.joined(separator: "\n")
        sendMessageOp("merge", ids[0], in: c) { h in h.text = joined; h.ids = Array(ids.dropFirst()) }
    }

    /// Oscura (o rende visibile) un mio allegato per chi lo riceve.
    func setSpoiler(_ itemId: String, in c: ConvRef, _ on: Bool) {
        sendMessageOp("spoil", itemId, in: c) { h in h.pin = on }
    }

    /// Nome di file sicuro: niente "/" o ":" (un titolo "Cantiere A/B" creerebbe una sottocartella), niente punto iniziale.
    static func safeFileName(_ s: String) -> String {
        var t = s.replacingOccurrences(of: "/", with: "-").replacingOccurrences(of: ":", with: "-")
            .replacingOccurrences(of: "\n", with: " ").trimmingCharacters(in: .whitespaces)
        while t.hasPrefix(".") { t.removeFirst() }
        if t.isEmpty { t = "documento" }
        return String(t.prefix(180))
    }

    /// File temporaneo in una cartella propria (due esportazioni con lo stesso nome non si sovrascrivono: punto 36).
    static func tempFile(_ name: String) -> URL {
        let d = FileManager.default.temporaryDirectory.appendingPathComponent("hyperplus-" + UUID().uuidString, isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d.appendingPathComponent(safeFileName(name))
    }

    /// Testo con le parti ||oscurate|| sostituite (notifiche, anteprime, barra dei fissati).
    static func hidingSpoilers(_ t: String) -> String {
        guard t.contains("||"), let re = try? NSRegularExpression(pattern: "\\|\\|[^|\n]+?\\|\\|", options: []) else { return t }
        return re.stringByReplacingMatches(in: t, options: [], range: NSRange(location: 0, length: (t as NSString).length),
                                           withTemplate: "▒▒▒")
    }

    /// Risposte in thread a un messaggio.
    func replies(to id: String, in convKey: String) -> [ChatItem] {
        return (store.history[convKey] ?? []).filter { $0.replyTo == id }
    }

    /// Applica l'operazione qui e la manda agli altri della conversazione. Chi non ha ancora ricevuto
    /// il messaggio originale (ancora in coda) riceve direttamente la versione aggiornata.
    /// Vero mentre si applica un'operazione arrivata dal mio telefono: il Hub ce l'ha già, non si rimanda.
    private var applyingFromPhone = false

    private func sendMessageOp(_ type: String, _ itemId: String, in c: ConvRef, _ fill: (inout WireHeader) -> Void) {
        guard let item = store.history[c.key]?.first(where: { $0.id == itemId }) else { return }
        if !["pin", "react", "task", "ack"].contains(type) && !(item.outgoing && item.fromId == myId) { return }   // modifica/elimina solo l'autore
        var h = WireHeader(type: type, fromId: myId, fromName: myName)
        h.conv = c
        h.msgId = itemId
        fill(&h)
        if c.kind == .group { h.group = store.groups[c.id] }
        applyLocally(h, convKey: c.key, author: item.fromId)

        var pendingOriginal = Set<String>()
        if type == "edit" || type == "delete" || type == "merge" || type == "spoil" {
            for i in store.queue.indices where store.queue[i].itemId == itemId {
                // invio già in corso: la copia in viaggio è quella vecchia, quindi l'operazione parte a parte (punto 17)
                if !sending.contains(store.queue[i].id) { pendingOriginal.insert(store.queue[i].peerId) }
                if type == "edit" || type == "merge" { store.queue[i].header.text = h.text }
                if type == "spoil" { store.queue[i].header.spoiler = h.pin == true ? true : nil }
            }
            if type == "delete" {
                store.queue.removeAll { $0.itemId == itemId }   // chi non l'aveva ancora ricevuto non lo riceve più
            }
            if type == "merge", let gone = h.ids {
                store.queue.removeAll { gone.contains($0.itemId) }   // i messaggi uniti non partono più da soli
            }
        }
        for p in recipients(for: c) where !pendingOriginal.contains(p) {
            deliver(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: nil, convKey: c.key, itemId: ""))
        }
        // ai telefoni: le stesse operazioni (l'unione diventa modifica del primo ed eliminazione degli altri)
        if !applyingFromPhone {
            switch type {
            case "edit", "react": Connect.shared.forwardUpdate(c, op: type, ref: itemId, text: h.text, on: h.pin ?? false)
            case "delete": Connect.shared.forwardUpdate(c, op: "delete", ref: itemId)
            case "pin", "askack", "ack": Connect.shared.forwardUpdate(c, op: type, ref: itemId, on: h.pin ?? false)
            case "merge":
                Connect.shared.forwardUpdate(c, op: "edit", ref: itemId, text: h.text)
                for g in h.ids ?? [] { Connect.shared.forwardUpdate(c, op: "delete", ref: g) }
            default: break
            }
        }
        changed()
    }

    /// Operazione fatta su un telefono (dal Hub). Dal mio telefono: la applico come se l'avessi fatta qui, così arriva
    /// anche ai Mac in rete; da un collega: come un'operazione arrivata dal suo Mac.
    func connectIncomingUpdate(conv: String, from: String, fromName: String, op: String, ref: String, text: String?, on: Bool) {
        guard ["edit", "delete", "react", "pin", "ack"].contains(op), let c = connectConv(conv) else { return }
        if from == myId {
            applyingFromPhone = true
            defer { applyingFromPhone = false }
            switch op {
            case "edit": if let t = text { editMessage(ref, in: c, text: t) }
            case "delete": deleteMessage(ref, in: c)
            case "react":
                guard let e = text, AppCore.reactionEmoji.contains(e),
                      let item = store.history[c.key]?.first(where: { $0.id == ref }) else { return }
                if (item.reactions?[e]?.contains(myId) ?? false) != on { sendMessageOp("react", ref, in: c) { h in h.text = e; h.pin = on } }
            case "pin": setPinned(ref, in: c, on)
            case "ack": sendAck(ref, in: c)
            default: break
            }
            return
        }
        var h = WireHeader(type: op, fromId: from, fromName: fromName.isEmpty ? peerName(from) : fromName)
        h.conv = c
        h.msgId = ref
        h.text = text
        h.pin = on
        if c.kind == .group { h.group = store.groups[c.id] }
        handle(h)
    }

    /// Bussata dal telefono di un collega: come quella dal suo Mac.
    func connectIncomingKnock(conv: String, from: String, fromName: String, date: Date) {
        guard Date().timeIntervalSince(date) < 120 else { return }
        var h = WireHeader(type: "knock", fromId: from, fromName: fromName.isEmpty ? peerName(from) : fromName)
        h.conv = ConvRef(kind: .direct, id: from)
        handle(h)
    }

    private func applyMessageOp(_ h: WireHeader) {
        guard let id = h.msgId else { return }
        let c = conv(for: h)
        guard let item = store.history[c.key]?.first(where: { $0.id == id }) else {
            pendingOps[id, default: []].append(h)   // il messaggio non è ancora arrivato
            return
        }
        // modifica, eliminazione, unione e oscuramento valgono solo se arrivano dall'autore del messaggio
        if ["edit", "delete", "merge", "spoil", "askack"].contains(h.type) && item.fromId != h.fromId { return }
        applyLocally(h, convKey: c.key, author: item.fromId)
    }

    private func applyLocally(_ h: WireHeader, convKey: String, author: String) {
        guard let id = h.msgId else { return }
        if h.type == "merge", let gone = h.ids {
            store.history[convKey]?.removeAll { gone.contains($0.id) && $0.fromId == author && $0.id != id }
            var ab = store.settings.absorbedIds ?? []
            ab.append(contentsOf: gone.filter { !ab.contains($0) })
            if ab.count > 2000 { ab.removeFirst(ab.count - 2000) }
            store.settings.absorbedIds = ab
        }
        let oldTasks = store.history[convKey]?.first(where: { $0.id == id }).flatMap { it in it.text.map { taskLines($0, convKey: convKey) } } ?? []
        updateItem(convKey, id) { it in
            switch h.type {
            case "edit", "merge":
                // modifica più vecchia di quella già applicata (arrivata fuori ordine): si ignora (punto 53)
                if let r = h.rev, let cur = it.editRev, r <= cur { break }
                if it.deleted != true, let t = h.text {
                    // chi legge vede le differenze rispetto al testo che aveva visto (finché non conferma)
                    if !it.outgoing && h.type == "edit" && t != it.text {
                        if it.editSeen != false || it.previousText == nil { it.previousText = it.text }
                        it.editSeen = false
                    }
                    if it.outgoing { it.editSeenBy = nil }
                    it.text = t
                    it.edited = true
                    it.editRev = h.rev ?? ((it.editRev ?? 0) + 1)
                    // spunte degli incarichi: restano solo sulla stessa riga (stessa persona, stesso testo); mai a terzi (punto 06)
                    if let done = it.tasksDone, !done.isEmpty {
                        let newTasks = AppCore.shared.taskLines(t, convKey: convKey)
                        var keep: [Int] = []
                        for d in done {
                            guard let o = oldTasks.first(where: { $0.line == d }) else { continue }
                            if let n = newTasks.first(where: { $0.who == o.who && $0.text == o.text && !keep.contains($0.line) }) { keep.append(n.line) }
                        }
                        it.tasksDone = keep.isEmpty ? nil : keep.sorted()
                    }
                }
            case "task":
                // spunta valida solo se la manda la persona a cui è assegnata quella riga (chi esegue, non l'autore: punto 06)
                guard let t = it.text, let line = Int(h.text ?? ""),
                      AppCore.shared.taskLines(t, convKey: convKey).contains(where: { $0.line == line && $0.who == h.fromId }) else { break }
                var d = it.tasksDone ?? []
                d.removeAll { $0 == line }
                if h.pin == true { d.append(line) }
                it.tasksDone = d.isEmpty ? nil : d.sorted()
            case "spoil":
                if it.fileName != nil { it.spoiler = h.pin == true ? true : nil }
            case "delete":
                it.deleted = true
                it.text = nil
                it.pinned = nil
            case "pin":
                if it.deleted != true {
                    it.pinned = h.pin == true ? true : nil
                    it.pinnedBy = h.pin == true ? (h.fromId == myId ? "te" : h.fromName) : nil
                }
            case "askack":
                if it.deleted != true { it.askAck = h.pin == true ? true : nil }
            case "ack":
                // "Ricevuto": vale solo da chi ha ricevuto il messaggio, non dall'autore
                guard it.deleted != true, h.fromId != it.fromId else { break }
                var a = it.ackBy ?? []
                if !a.contains(h.fromId) { a.append(h.fromId) }
                it.ackBy = a
            case "react":
                guard let e = h.text, AppCore.reactionEmoji.contains(e), it.deleted != true else { break }
                var r = it.reactions ?? [:]
                var who = r[e] ?? []
                who.removeAll { $0 == h.fromId }
                if h.pin == true { who.append(h.fromId) }
                r[e] = who.isEmpty ? nil : who
                it.reactions = r.isEmpty ? nil : r
            default: break
            }
        }
    }

    /// Dopo l'arrivo di un messaggio: applica le operazioni che lo avevano preceduto.
    private func flushPendingOps(_ id: String) {
        guard let ops = pendingOps.removeValue(forKey: id) else { return }
        for h in ops { applyMessageOp(h) }
    }

    func sendFiles(_ urls: [URL], to c: ConvRef, spoiler: Bool = false, quote: String? = nil, quoteOf: String? = nil, replyTo: String? = nil) {
        for url in urls {
            var isDir: ObjCBool = false
            guard FileManager.default.fileExists(atPath: url.path, isDirectory: &isDir) else { continue }
            if isDir.boolValue {
                zipFolder(url) { [weak self] zip in
                    guard let self = self else { return }
                    if let zip = zip {
                        self.sendFile(zip, to: c, spoiler: spoiler, quote: quote, quoteOf: quoteOf, replyTo: replyTo)
                    } else {
                        self.alert("Impossibile comprimere la cartella \"\(url.lastPathComponent)\".")
                    }
                }
            } else {
                sendFile(url, to: c, spoiler: spoiler, quote: quote, quoteOf: quoteOf, replyTo: replyTo)
            }
        }
    }

    /// replyTo: allegato mandato da un thread, che resta in quel thread anche per chi lo riceve (punto 54).
    private func sendFile(_ url: URL, to c: ConvRef, spoiler: Bool = false, quote: String? = nil, quoteOf: String? = nil, replyTo: String? = nil) {
        let rcpts = recipients(for: c)
        let msgId = UUID().uuidString
        let now = Date()
        let attrs = try? FileManager.default.attributesOfItem(atPath: url.path)
        let size = (attrs?[.size] as? NSNumber)?.int64Value
        var item = ChatItem(id: msgId, date: now, fromId: myId, fromName: myName, text: nil,
                            fileName: url.lastPathComponent, filePath: url.path, fileSize: size, outgoing: true)
        item.total = rcpts.count
        if spoiler { item.spoiler = true }
        item.quote = quote
        item.quoteOf = quoteOf
        item.replyTo = replyTo
        append(item, to: c)
        var out: [QueuedSend] = []
        for p in rcpts {
            var h = WireHeader(type: "file", fromId: myId, fromName: myName)
            h.replyTo = replyTo
            h.conv = c
            h.msgId = msgId
            h.fileName = url.lastPathComponent
            h.date = now
            if spoiler { h.spoiler = true }
            h.quote = quote
            h.quoteOf = quoteOf
            if c.kind == .group { h.group = store.groups[c.id] }
            out.append(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: url.path, convKey: c.key, itemId: msgId))
        }
        deliverAll(out)
        // al Hub solo nome e dimensione: il file resta qui e sale solo se un telefono lo chiede
        if !spoiler { Connect.shared.forward(c, id: msgId, kind: "file", fileName: url.lastPathComponent, fileSize: size, date: now,
                                             replyTo: replyTo, quote: quote, quoteOf: quoteOf) }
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

    /// Il file sta su un disco di rete o esterno che in questo momento non è collegato: non è "sparito", si aspetta.
    static func volumeMissing(_ path: String) -> Bool {
        let c = path.split(separator: "/", maxSplits: 2).map(String.init)
        guard path.hasPrefix("/Volumes/"), c.count >= 2 else { return false }
        let vols = FileManager.default.mountedVolumeURLs(includingResourceValuesForKeys: nil, options: []) ?? []
        return !vols.contains { $0.standardizedFileURL.path == "/Volumes/" + c[1] }
    }

    /// Più destinatari insieme: la coda si scrive su disco una volta sola, prima del primo tentativo.
    private func deliverAll(_ list: [QueuedSend]) {
        guard var first = list.first else { return }
        if let path = first.filePath, let at = try? FileManager.default.attributesOfItem(atPath: path) {
            first.srcSize = (at[.size] as? NSNumber)?.int64Value ?? -1
            first.srcMtime = (at[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0
        }
        let ready = list.map { q -> QueuedSend in var x = q; x.srcSize = first.srcSize; x.srcMtime = first.srcMtime; return x }
        store.queue.append(contentsOf: ready)
        store.saveQueue()
        ready.forEach { deliver($0) }
    }

    /// Invia subito se il destinatario è in rete, altrimenti mette in coda.
    private func deliver(_ q0: QueuedSend) {
        var q = q0
        // versione del file: si fissa alla presa in carico; se poi il file cambia, quell'invio non parte (punto 25)
        if let path = q.filePath, let at = try? FileManager.default.attributesOfItem(atPath: path) {
            let size = (at[.size] as? NSNumber)?.int64Value ?? -1
            let mt = (at[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0
            if q.srcSize == nil {
                q.srcSize = size; q.srcMtime = mt
                if let i = store.queue.firstIndex(where: { $0.id == q.id }) { store.queue[i] = q; store.saveQueue() }
            } else if q.srcSize != size || abs((q.srcMtime ?? 0) - mt) > (path.hasPrefix("/Volumes/") ? 2 : 0.001) {   // i dischi di rete arrotondano l'ora
                store.queue.removeAll { $0.id == q.id }
                store.saveQueue()
                updateItem(q.convKey, q.itemId) { $0.lost = ($0.lost ?? 0) + 1 }
                notifySimple(title: "Invio non eseguito",
                             body: (q.header.fileName ?? "Il file") + " è cambiato dopo l'invio: a " + peerName(q.peerId)
                                + " non è stato mandato, per non consegnare una versione diversa. Rimandalo se serve.")
                changed()
                return
            }
        }
        if let path = q.filePath, !FileManager.default.fileExists(atPath: path) {
            // disco del server non collegato: l'invio resta in coda e riparte quando il disco torna (al massimo 30 giorni)
            if AppCore.volumeMissing(path), (q.header.date ?? Date()) > Date().addingTimeInterval(-30 * 86400) {
                enqueue(q)
                return
            }
            // file originale spostato o cancellato: l'invio non è più possibile, lo si segna nella chat e lo si dice una volta
            store.queue.removeAll { $0.id == q.id }
            updateItem(q.convKey, q.itemId) { $0.lost = ($0.lost ?? 0) + 1 }
            if !q.itemId.isEmpty, lostNoted.insert(q.itemId).inserted {
                notifySimple(title: "Invio non eseguito", body: (q.header.fileName ?? "Il file") + " è stato spostato o cancellato prima della consegna.")
            }
            changedSoon()
            return
        }
        guard net.isOnline(q.peerId) else {
            enqueue(q)
            return
        }
        guard !sending.contains(q.id) else { return }
        // l'invio si annota su disco PRIMA del primo tentativo (revisione 3, punto 26): se l'app si chiude a metà,
        // al riavvio riparte con la stessa identità (il destinatario scarta i doppioni per id del messaggio)
        if !store.queue.contains(where: { $0.id == q.id }) {
            store.queue.append(q)
            store.saveQueue()
        }
        sending.insert(q.id)
        sendingItems[q.id] = q.itemId
        let url = q.filePath.map { URL(fileURLWithPath: $0) }
        let label = (q.header.fileName ?? "messaggio") + " → " + peerName(q.peerId)
        var h = q.header
        if url != nil, store.peers[q.peerId]?.ver != nil {
            // il destinatario sa riprendere un invio interrotto
            h.resume = true
            h.xfer = q.id
        }
        net.send(to: q.peerId, header: h, fileURL: url, label: label, key: q.id) { [weak self] ok in
            guard let self = self else { return }
            self.sending.remove(q.id)
            self.sendingItems.removeValue(forKey: q.id)
            if ok {
                self.store.queue.removeAll { $0.id == q.id }
                self.updateItem(q.convKey, q.itemId) { $0.delivered += 1 }
            }
            // se è fallito la voce resta in coda così com'è ORA (aggiornata da una modifica, o tolta da un'eliminazione):
            // non si rimette la copia vecchia (punto 17)
            self.changedSoon()
        }
    }

    private var lostNoted = Set<String>()

    private func enqueue(_ q: QueuedSend) {
        if !store.queue.contains(where: { $0.id == q.id }) {
            store.queue.append(q)
            store.save()   // chi ha chiamato può non salvare (segni, voti, Pinboard): senza, si perderebbero a una chiusura improvvisa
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
        // oltre il limite si toglie dalla chat il blocco più vecchio, dopo averlo scritto in "storico"; restano i fissati
        // e i messaggi che hanno ancora risposte recenti
        if list.count > 2200 {
            let recent = Set(list.suffix(2000).compactMap { $0.replyTo })
            let cut = list.count - 2000
            let old = list[..<cut].filter { $0.pinned != true && !recent.contains($0.id) }
            let gone = Set(old.map { $0.id })
            store.archive(old, convKey: c.key)
            list = list[..<cut].filter { !gone.contains($0.id) } + list[cut...]
        }
        store.history[c.key] = list
    }

    private func updateItem(_ convKey: String, _ itemId: String, _ change: (inout ChatItem) -> Void) {
        guard var list = store.history[convKey], let i = list.firstIndex(where: { $0.id == itemId }) else { return }
        change(&list[i])
        store.history[convKey] = list
    }

    func markRead(_ c: ConvRef) {
        sendReads(c)
        if store.unread.remove(c.key) != nil {
            // letto qui: il mio telefono non lo segna più come nuovo
            Connect.shared.macRead((store.history[c.key] ?? []).filter { !$0.outgoing }.suffix(200).map { $0.id })
            changed()
        }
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
        if h.type != "hello", let p = store.peers[h.fromId], p.name == h.fromName { return }   // niente di nuovo da scrivere
        var p = store.peers[h.fromId] ?? Peer(id: h.fromId, name: h.fromName)
        p.name = h.fromName
        if h.type == "hello" {
            p.team = h.team ?? ""
            p.teams = h.teams
            if let c = h.color { p.color = c }
            if let b = h.birthday { p.birthday = b }
            p.ver = h.ver
            p.admin = h.admin
            p.caps = h.caps
            p.short = h.short
            p.sala = h.sala
            p.lastSeen = Date()
            if let v = h.ver { checkNewer(v, from: h.fromName) }
            applyAvatar(h, to: &p)
        }
        store.peers[h.fromId] = p
    }

    private func handle(_ h: WireHeader) {
        if resetting { return }
        let known = store.peers[h.fromId] != nil, teamsBefore = peerTeams(h.fromId)
        touchPeer(h)
        let teamsChanged = peerTeams(h.fromId) != teamsBefore
        if h.type == "typing" { Typing.shared.receive(h); return }
        if h.type == "announce" { Interfono.shared.receiveAnnounce(h); return }   // annuncio registrato: niente storico
        if h.type == "waveloop" { Onda.shared.receiveLoop(h); return }            // inaugurazione
        if h.type == "toss" { DispatchQueue.main.async { Lancio.receive(h) }; return }   // pallina o aeroplanino lanciati
        if h.type == "nfc" { DispatchQueue.main.async { NFCCenter.shared.receive(h) }; return }   // sfide a Nutria Fight Club
        if h.type == "bcur" || h.type == "bpres" { Pinboard.shared.receive(h); return }   // cursori: niente salvataggio   // niente salvataggio né ridisegno completo
        switch h.type {
        case "hello":
            flushQueue(for: h.fromId)
            DispatchQueue.main.async { [weak self] in self?.checkBirthdays() }
            // riallinea pratiche e "Da fare"; un nuovo saluto per un cambio di colore o di foto non rimanda tutto l'archivio
            if lastFullDB[h.fromId].map({ Date().timeIntervalSince($0) > 300 }) ?? true || teamsChanged {
                lastFullDB[h.fromId] = Date()
                sendDB(to: h.fromId, SharedDB.shared.all)
            }
            if h.admin == true {
                sendPunches(to: h.fromId, everything: true)
                sendAbsences(to: h.fromId, everything: true)
                sendOrari(to: h.fromId)
            }
            if !Assenze.shared.closures.isEmpty { sendClosures(to: h.fromId) }
            Gesti.shared.sendStat(to: h.fromId)
            _ = PaperPlanes.shared   // avvia il controllo degli aeroplanini fermi
        case "db":
            if let recs = h.db { receiveDB(recs) }
            if known { return }   // merge salva e avvisa da sé quando qualcosa cambia: un riallineamento a vuoto non ridisegna niente
        case "text":
            let c = conv(for: h)
            if alreadyReceived(h, in: c) { break }   // stesso messaggio ritentato dopo una conferma persa
            var item = ChatItem(id: h.msgId ?? UUID().uuidString, date: h.date ?? Date(), fromId: h.fromId,
                                fromName: h.fromName, text: h.text, fileName: nil, filePath: nil,
                                fileSize: nil, outgoing: false)
            if let t = h.text, mentionsMe(t) { item.mention = true }
            item.replyTo = h.replyTo
            item.quote = h.quote
            item.quoteOf = h.quoteOf
            if h.rocket == true {
                item.rocket = true
                NotificationCenter.default.post(name: .rocketArrived, object: nil, userInfo: ["conv": c.key])
            }
            if c.kind == .all { Onda.shared.messageToAll(from: h.fromId, sentAt: h.date ?? Date()) }
            receivedItem(item, in: c, body: (h.rocket == true ? "🚀 " : "") + (h.replyTo != nil || h.quote != nil ? "↪ " : "") + AppCore.hidingSpoilers(h.text ?? ""), filePath: nil)
            flushPendingOps(item.id)
        case "read":
            let c = conv(for: h)
            let ids = Set(h.ids ?? [])
            if var list = store.history[c.key] {
                for i in list.indices where list[i].outgoing && ids.contains(list[i].id) {
                    var r = list[i].readBy ?? []
                    if !r.contains(h.fromId) { r.append(h.fromId) }
                    list[i].readBy = r
                }
                store.history[c.key] = list
            }
        case "edit", "delete", "pin", "react", "merge", "spoil", "task", "askack", "ack":
            applyMessageOp(h)
        case "editseen":
            // vale solo per la modifica attuale (punto 07); si registra l'id di chi conferma
            if let id = h.msgId { updateItem(convOf(h).key, id) { it in
                guard h.rev == nil || h.rev == (it.editRev ?? 0) else { return }
                if h.rev == nil && (it.editRev ?? 0) > 1 { return }   // conferma di una versione vecchia senza numero
                var w = it.editSeenBy ?? []
                if !w.contains(h.fromId) { w.append(h.fromId) }
                it.editSeenBy = w
            } }
        case "tokstat":
            Gesti.shared.receive(h)
            if known { return }
        case "knock", "five", "token":
            Gesti.shared.receive(h)
        case "nudge":
            receiveNudge(h)
        case "decision":
            Decisioni.shared.receive(h)
        case "pollvote", "pollnote", "pollclose":
            Votazioni.shared.receive(h)
        case "plane":
            PaperPlanes.shared.receive(h)
        case "rvmark":
            Reviews.shared.receive(h)
        case "handoff", "handoffok":
            Handoff.shared.receive(h)
        case "bitem", "bpres", "bcur":
            Pinboard.shared.receive(h)
        case "punch":
            if let b = h.blob {
                let saved = PresenzeAdmin.shared.receive(b)
                if let r = h.msgId { sendSaveAck(r, saved, to: h.fromId) }   // conferma di ciò che è davvero su disco
            }
        case "pack":
            if let r = h.msgId, let w = ackWaiters.removeValue(forKey: r) { w(Set(h.ids ?? [])) }
            if known { return }
        case "punchfix":
            receivePunchFix(h)
        case "absreq":
            receiveAbsences(h)
        case "absdec":
            if let a = h.absence, let msg = Assenze.shared.receiveDecision(a, myId: myId) {
                notifySimple(title: "Ferie e permessi", body: msg)
            }
        case "orari":
            if let b = h.blob, let k = PresenzeAdmin.shared.key, let plain = PresenzeCrypto.decrypt(b, with: k),
               let p = try? JSONDecoder().decode(Orari.Pacco.self, from: plain) { Orari.shared.ricevi(p) }
        case "closures":
            if let list = h.closures { Assenze.shared.mergeClosures(list) }
        case "bye":
            // quel Mac è stato azzerato (cambio postazione o dipendente uscito): sparisce dall'elenco
            if h.fromId != myId { forgetPeer(h.fromId) }
        case "ring":
            receiveRing(h)
        case "group":
            if let g = h.group { applyGroup(g, by: h.fromName) }
        default:
            break
        }
        changedSoon()
    }

    private func handleFile(_ h: WireHeader, _ url: URL) {
        if resetting { try? FileManager.default.removeItem(at: url); return }
        touchPeer(h)
        if h.slide != nil {   // foto per l'inaugurazione: non vanno nei ricevuti
            FotoLoop.receive(h, url)
            return
        }
        if let l = h.live {   // messaggio grafico
            LiveMessages.receiveZip(h, l, url)
            return
        }
        if let b = h.boardImage {   // immagine della Pinboard
            Pinboard.shared.receiveImage(b, url)
            return
        }
        if let p = h.poll {   // immagini di una votazione: non vanno nei ricevuti
            Votazioni.shared.receiveZip(h, p, url)
            changed()
            return
        }
        let c = conv(for: h)
        if alreadyReceived(h, in: c) {
            // doppione (conferma persa e invio ritentato): url è una copia nuova "nome (2)", si toglie
            try? FileManager.default.removeItem(at: url)
            changed()
            return
        }
        let item = ChatItem(id: h.msgId ?? UUID().uuidString, date: h.date ?? Date(), fromId: h.fromId,
                            fromName: h.fromName, text: nil, fileName: url.lastPathComponent,
                            filePath: url.path, fileSize: h.fileSize, outgoing: false)
        var it2 = item
        it2.recvMtime = ((try? FileManager.default.attributesOfItem(atPath: url.path))?[.modificationDate] as? Date)?.timeIntervalSince1970
        if h.spoiler == true { it2.spoiler = true }
        it2.quote = h.quote
        it2.quoteOf = h.quoteOf
        it2.replyTo = h.replyTo
        receivedItem(it2, in: c, body: h.spoiler == true ? "📎 Allegato oscurato" : "📎 " + url.lastPathComponent,
                     filePath: h.spoiler == true ? nil : url.path)
        flushPendingOps(item.id)
        changed()
    }

    /// Il mittente ritenta se non riceve la conferma: se il messaggio era già arrivato, non va mostrato di nuovo.
    private func alreadyReceived(_ h: WireHeader, in c: ConvRef) -> Bool {
        if let id = h.msgId, (store.settings.absorbedIds ?? []).contains(id) { return true }   // già unito in un altro
        guard let id = h.msgId, let list = store.history[c.key] else { return false }
        return list.contains { !$0.outgoing && $0.id == id && $0.fromId == h.fromId }
    }

    private var lastDiskWarning: Date?

    /// Problema di disco in ricezione: avviso al massimo ogni 30 minuti (il mittente ritenta ogni 20 secondi).
    private func diskProblem(_ msg: String) {
        if let t = lastDiskWarning, Date().timeIntervalSince(t) < 1800 { return }
        lastDiskWarning = Date()
        let content = UNMutableNotificationContent()
        content.title = "Hyper+ · file non ricevuto"
        content.body = msg
        let req = UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil)
        UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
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
            let title = item.fromName + (item.mention == true ? " ti ha menzionato" : "") + where_
            if item.mention == true {
                if soundsOn { NSSound(named: "Glass")?.play() }
            }
            notify(title: title, body: body, convKey: c.key, filePath: filePath)
            // anteprima sotto il "+" (si vede anche se le notifiche di macOS sono spente)
            NotificationCenter.default.post(name: .incomingMessage, object: nil,
                                            userInfo: ["title": title, "body": body, "conv": c.key])
        } else {
            sendReads(c)
        }
    }

    // MARK: - Versione nuova (solo avviso)

    /// Versione più nuova vista in rete e chi ce l'ha.
    private(set) var newer: (build: Int, from: String)?

    private func checkNewer(_ v: Int, from name: String) {
        guard AppCore.build > 0, v > AppCore.build else { return }
        if let n = newer, n.build >= v { return }
        newer = (v, name)
        var fired = Set(store.settings.alertsFired ?? [])
        let key = "ver|" + String(v)
        guard !fired.contains(key) else { return }
        fired.insert(key)
        store.settings.alertsFired = Array(fired)
        let content = UNMutableNotificationContent()
        content.title = "È uscita Hyper+ 3.1." + String(v)
        content.body = "Ce l'ha già " + name + ". Chiedigli il file oppure scaricala da GitHub."
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: key, content: content, trigger: nil),
                                               withCompletionHandler: nil)
    }

    // MARK: - Menzioni e conferme di lettura

    /// "@Giulio", "@giulio rossi" (nome completo) o "@tutti".
    func mentionsMe(_ text: String) -> Bool {
        let t = text.lowercased()
        let full = myName.lowercased()
        let first = full.components(separatedBy: .whitespaces).first ?? full
        for n in Set([full, first, myShort.lowercased(), "tutti"]) where !n.isEmpty {
            // tutte le occorrenze, non solo la prima ("@Marianna e @Maria": punto 08)
            var from = t.startIndex
            while let r = t.range(of: "@" + n, range: from..<t.endIndex) {
                // la menzione deve finire lì (non "@giuliano" per "@giulio")
                if r.upperBound == t.endIndex { return true }
                let next = t[r.upperBound]
                if !next.isLetter && !next.isNumber { return true }
                from = r.upperBound
            }
        }
        return false
    }

    // MARK: - Incarichi in un messaggio

    /// Righe che iniziano con "@nome": incarichi (se sono almeno due). who = id della persona (nil se non riconosciuta).
    func taskLines(_ text: String, convKey: String? = nil) -> [(line: Int, who: String?, text: String)] {
        // solo chi partecipa alla conversazione; due persone con lo stesso nome = assegnazione ambigua (punto 08)
        var ids = Array(store.peers.keys)
        if let k = convKey, let c = ConvRef(key: k) { ids = recipients(for: c) }
        let people: [(String, String)] = [(myId, myName)] + ids.filter { $0 != myId }.map { ($0, peerName($0)) }
        var out: [(line: Int, who: String?, text: String)] = []
        for (i, l) in text.components(separatedBy: "\n").enumerated() {
            let t = l.trimmingCharacters(in: .whitespaces)
            guard t.hasPrefix("@"), t.count > 2 else { continue }
            let low = String(t.dropFirst()).lowercased()
            var who: String? = nil, best = 0, ambiguous = false
            for (id, name) in people {
                let full = name.lowercased(), first = full.components(separatedBy: " ").first ?? full
                for cand in [full, first] where !cand.isEmpty && cand.count >= best && low.hasPrefix(cand) {
                    let rest = low.dropFirst(cand.count)
                    guard rest.isEmpty || !(rest.first!.isLetter || rest.first!.isNumber) else { continue }
                    if cand.count == best && who != nil && who != id { ambiguous = true; continue }
                    if cand.count > best { ambiguous = false }
                    who = id; best = cand.count
                }
            }
            out.append((i, ambiguous ? nil : who, t))
        }
        return out.count >= 2 ? out : []
    }

    func toggleTask(_ itemId: String, line: Int, in c: ConvRef) {
        guard let it = store.history[c.key]?.first(where: { $0.id == itemId }), let t = it.text,
              taskLines(t, convKey: c.key).contains(where: { $0.line == line && $0.who == myId }) else { return }
        let done = (it.tasksDone ?? []).contains(line)
        sendMessageOp("task", itemId, in: c) { h in h.text = "\(line)"; h.pin = !done }
    }

    /// "Ho visto la modifica": spariscono le differenze e chi l'ha scritta lo sa.
    func ackEdit(_ itemId: String, in c: ConvRef) {
        guard let it = store.history[c.key]?.first(where: { $0.id == itemId }) else { return }
        updateItem(c.key, itemId) { $0.editSeen = true; $0.previousText = nil }
        changed()
        var h = WireHeader(type: "editseen", fromId: myId, fromName: myName)
        h.conv = c
        h.msgId = itemId
        h.rev = it.editRev
        if c.kind == .group { h.group = store.groups[c.id] }
        queueExtra(h, to: it.fromId, conv: c)
    }

    /// Differenze parola per parola: (testo, 0 = uguale, -1 = tolto, 1 = aggiunto).
    static func wordDiff(_ a: String, _ b: String) -> [(String, Int)] {
        func tok(_ s: String) -> [String] {
            var out: [String] = [], cur = ""
            for ch in s {
                if ch == " " || ch == "\n" { if !cur.isEmpty { out.append(cur) }; out.append(String(ch)); cur = "" } else { cur.append(ch) }
            }
            if !cur.isEmpty { out.append(cur) }
            return out
        }
        let x = tok(a), y = tok(b)
        guard x.count * y.count < 250_000 else { return [(a, -1), (b, 1)] }
        var dp = [[Int]](repeating: [Int](repeating: 0, count: y.count + 1), count: x.count + 1)
        for i in stride(from: x.count - 1, through: 0, by: -1) {
            for j in stride(from: y.count - 1, through: 0, by: -1) {
                dp[i][j] = x[i] == y[j] ? dp[i + 1][j + 1] + 1 : max(dp[i + 1][j], dp[i][j + 1])
            }
        }
        var i = 0, j = 0, out: [(String, Int)] = []
        func push(_ s: String, _ k: Int) { if let l = out.last, l.1 == k { out[out.count - 1].0 += s } else { out.append((s, k)) } }
        while i < x.count && j < y.count {
            if x[i] == y[j] { push(x[i], 0); i += 1; j += 1 }
            else if dp[i + 1][j] >= dp[i][j + 1] { push(x[i], -1); i += 1 }
            else { push(y[j], 1); j += 1 }
        }
        while i < x.count { push(x[i], -1); i += 1 }
        while j < y.count { push(y[j], 1); j += 1 }
        return out
    }

    /// Nomi da proporre dopo "@": prima i membri della conversazione.
    func mentionCandidates(for c: ConvRef) -> [String] {
        let ids = recipients(for: c)
        var names = ids.map { displayName($0) }
        if c.kind != .direct { names.append("tutti") }
        return names
    }

    /// Conferma di lettura ai mittenti dei messaggi di questa conversazione non ancora confermati.
    func sendReads(_ c: ConvRef) {
        guard var list = store.history[c.key] else { return }
        var bySender: [String: [String]] = [:]
        // solo i messaggi della vista aperta: le risposte di un thread si confermano quando si apre il thread (punto 18)
        let root = visibleConvKey == c.key ? visibleThread : nil
        func shown(_ it: ChatItem) -> Bool {
            if let r = root { return it.id == r || it.replyTo == r }
            return it.replyTo == nil
        }
        for i in list.indices where !list[i].outgoing && list[i].readSent != true && list[i].system != true && shown(list[i]) {
            bySender[list[i].fromId, default: []].append(list[i].id)
            list[i].readSent = true
        }
        guard !bySender.isEmpty else { return }
        store.history[c.key] = list
        for (sender, ids) in bySender where sender != myId {
            var h = WireHeader(type: "read", fromId: myId, fromName: myName)
            h.conv = c.kind == .direct ? ConvRef(kind: .direct, id: myId) : c
            if c.kind == .group { h.group = store.groups[c.id] }
            h.ids = ids
            deliver(QueuedSend(id: UUID().uuidString, peerId: sender, header: h, filePath: nil, convKey: "", itemId: ""))
        }
        store.save()
    }

    /// "Letto da Marco e Anna" sotto un messaggio inviato.
    func readText(_ item: ChatItem) -> String? {
        guard let r = item.readBy, !r.isEmpty else { return nil }
        if item.total <= 1 { return "Letto" }
        if r.count >= item.total { return "Letto da tutti" }
        let names = r.map { displayName($0) }
        return "Letto da " + names.joined(separator: ", ")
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

    private func applyGroup(_ g: WorkGroup, by: String? = nil) {
        let old = store.groups[g.id]
        if let e = old {
            if e.version > g.version { return }
            if e.version == g.version {
                // due modifiche contemporanee: vince sempre la stessa su tutti i Mac (membri e nome, punto 28)
                let ke = e.members.sorted().joined(separator: ",") + "|" + e.name
                let kg = g.members.sorted().joined(separator: ",") + "|" + g.name
                if ke >= kg { return }
            }
        } else if let left = store.settings.leftGroups?[g.id], g.version <= left {
            return   // composizione vecchia arrivata in ritardo: il gruppo lasciato non ricompare (punto 28)
        }
        if g.members.contains(myId) {
            store.groups[g.id] = g
            store.settings.leftGroups?.removeValue(forKey: g.id)   // nuovo invito, successivo all'uscita
            if let who = by { groupNote(g, old: old, by: who) }
        } else {
            if old != nil || store.settings.leftGroups?[g.id] != nil {
                var l = store.settings.leftGroups ?? [:]
                l[g.id] = max(l[g.id] ?? 0, g.version)
                store.settings.leftGroups = l
            }
            store.groups.removeValue(forKey: g.id)   // sono stato tolto dal gruppo
        }
    }

    /// Riga di servizio nel gruppo: "Giulio ha aggiunto Marco".
    private func groupNote(_ g: WorkGroup, old: WorkGroup?, by who: String) {
        let c = ConvRef(kind: .group, id: g.id)
        var lines: [String] = []
        if let o = old {
            let added = g.members.filter { !o.members.contains($0) }.map { $0 == myId ? "te" : displayName($0) }
            let removed = o.members.filter { !g.members.contains($0) }.map { displayName($0) }
            let subj = who == "Hai" ? "Hai" : who + " ha"
            if !added.isEmpty { lines.append(subj + " aggiunto " + AppCore.listText(added)) }
            if !removed.isEmpty { lines.append(AppCore.listText(removed) + (removed.count == 1 ? " non fa più parte del gruppo" : " non fanno più parte del gruppo")) }
            if o.name != g.name { lines.append(subj + " rinominato il gruppo in \"" + g.name + "\"") }
        } else {
            lines.append(who + " ti ha aggiunto al gruppo")
        }
        for l in lines {
            var item = ChatItem(id: UUID().uuidString, date: Date(), fromId: "", fromName: who, text: l,
                                fileName: nil, filePath: nil, fileSize: nil, outgoing: false)
            item.system = true
            append(item, to: c)
        }
    }

    /// Aggiunge persone a un gruppo esistente (lo può fare qualsiasi membro).
    func addToGroup(_ id: String, _ people: [String]) {
        guard let g = store.groups[id] else { return }
        saveGroup(id: id, name: g.name, members: g.members + people)
    }

    /// Da una chat a due a un gruppo: io, l'altra persona e chi aggiungo.
    @discardableResult
    func groupFromDirect(_ peer: String, adding people: [String], name: String) -> String {
        return saveGroup(id: nil, name: name, members: [peer] + people)
    }

    @discardableResult
    func saveGroup(id: String?, name: String, members: [String]) -> String {
        var all = Set(members)
        all.insert(myId)
        let old = id.flatMap { store.groups[$0] }
        let g = WorkGroup(id: id ?? UUID().uuidString, name: name, members: Array(all), version: (old?.version ?? 0) + 1)
        store.groups[g.id] = g
        if let o = old { groupNote(g, old: o, by: "Hai") } else {
            var item = ChatItem(id: UUID().uuidString, date: Date(), fromId: "", fromName: myName,
                                text: "Hai creato il gruppo con " + AppCore.listText(g.members.filter { $0 != myId }.map { displayName($0) }),
                                fileName: nil, filePath: nil, fileSize: nil, outgoing: false)
            item.system = true
            append(item, to: ConvRef(kind: .group, id: g.id))
        }
        // avvisa i membri attuali e quelli eventualmente tolti
        let targets = Set(g.members).union(old?.members ?? []).subtracting([myId])
        broadcastGroup(g, to: targets)
        changed()
        return g.id
    }

    func leaveGroup(_ id: String) {
        guard var g = store.groups[id] else { return }
        g.members.removeAll { $0 == myId }
        g.version += 1
        var l = store.settings.leftGroups ?? [:]
        l[id] = g.version
        store.settings.leftGroups = l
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

    // MARK: - Per le funzioni in altri file (gesti, decisioni, votazioni)

    /// Messaggio di servizio che resta in coda finché il destinatario non è in rete.
    func queueExtra(_ h: WireHeader, to peer: String, conv c: ConvRef) {
        deliver(QueuedSend(id: UUID().uuidString, peerId: peer, header: h, filePath: nil, convKey: c.key, itemId: ""))
    }

    /// File di servizio (immagini della Pinboard) in coda finché il destinatario non è in rete.
    func queueFile(_ h: WireHeader, file: URL, to peer: String) {
        deliver(QueuedSend(id: UUID().uuidString, peerId: peer, header: h, filePath: file.path, convKey: ConvRef.all.key, itemId: ""))
    }

    /// Riga di servizio grigia in una conversazione ("🪙 Hai regalato un gettone…").
    func systemLine(_ text: String, in c: ConvRef) {
        var item = ChatItem(id: UUID().uuidString, date: Date(), fromId: "", fromName: myName, text: text,
                            fileName: nil, filePath: nil, fileSize: nil, outgoing: false)
        item.system = true
        append(item, to: c)
        changed()
    }

    func convOf(_ h: WireHeader) -> ConvRef { return conv(for: h) }

    /// Messaggio ricevuto da un'altra funzione (votazioni): suono, notifica, non letti.
    func receivedExtra(_ item: ChatItem, in c: ConvRef, body: String) {
        receivedItem(item, in: c, body: body, filePath: nil)
        flushPendingOps(item.id)   // fissato/eliminato/reazioni arrivati prima del pacchetto (punto 10)
        changed()
    }

    /// Messaggio grafico: anteprima in chat per chi lo manda, pacchetto .zip per gli altri.
    func sendLive(id: String, preview: URL, zip: URL, to c: ConvRef, replyTo: String? = nil, quote: String?, quoteOf: String?) {
        let rcpts = recipients(for: c)
        let msgId = UUID().uuidString
        var item = ChatItem(id: msgId, date: Date(), fromId: myId, fromName: myName, text: nil,
                            fileName: "Messaggio grafico.png", filePath: preview.path, fileSize: nil, outgoing: true)
        item.liveId = id
        item.replyTo = replyTo
        item.quote = quote
        item.quoteOf = quoteOf
        item.total = rcpts.count
        append(item, to: c)
        for peer in rcpts {
            var h = WireHeader(type: "file", fromId: myId, fromName: myName)
            h.conv = c
            h.msgId = msgId
            h.date = item.date
            h.fileName = zip.lastPathComponent
            h.live = id
            h.replyTo = replyTo
            h.quote = quote
            h.quoteOf = quoteOf
            if c.kind == .group { h.group = store.groups[c.id] }
            deliver(QueuedSend(id: UUID().uuidString, peerId: peer, header: h, filePath: zip.path, convKey: c.key, itemId: msgId))
        }
        changed()
    }

    /// Invia lo .zip di una votazione a tutta la conversazione, con riga in chat e conferme di consegna.
    func sendPoll(_ p: Poll, zip: URL, to c: ConvRef) {
        let rcpts = recipients(for: c)
        let msgId = UUID().uuidString
        var item = ChatItem(id: msgId, date: Date(), fromId: myId, fromName: myName,
                            text: (p.kind == "match" ? "♡ Moodboard: " : "▦ Confronto: ") + p.title,
                            fileName: nil, filePath: nil, fileSize: nil, outgoing: true)
        item.pollId = p.id
        item.total = rcpts.count
        append(item, to: c)
        for peer in rcpts {
            var h = WireHeader(type: "file", fromId: myId, fromName: myName)
            h.conv = c
            h.msgId = msgId
            h.date = item.date
            h.fileName = zip.lastPathComponent
            h.poll = p
            if c.kind == .group { h.group = store.groups[c.id] }
            deliver(QueuedSend(id: UUID().uuidString, peerId: peer, header: h, filePath: zip.path, convKey: c.key, itemId: msgId))
        }
        changed()
    }

    func alert(_ text: String) {
        let a = NSAlert()
        a.messageText = "Hyper+"
        a.informativeText = text
        NSApp.activate(ignoringOtherApps: true)
        a.runModal()
    }
}

// MARK: - Hyper+ Connect (telefoni)

extension AppCore {
    /// Conversazione di Hyper+ per una conversazione del Hub ("m:" = dal proprio telefono al proprio Mac: nil).
    func connectConv(_ hub: String) -> ConvRef? {
        if hub == "all" { return .all }
        if hub.hasPrefix("g:") { return ConvRef(kind: .group, id: String(hub.dropFirst(2))) }
        if hub.hasPrefix("d:") {
            let parts = hub.dropFirst(2).split(separator: "|").map(String.init)
            guard parts.count == 2 else { return nil }
            return ConvRef(kind: .direct, id: parts[0] == myId ? parts[1] : parts[0])
        }
        return nil
    }

    /// Testo scritto da un telefono.
    /// Chiamata fatta da un telefono: sul Mac di chi è cercato parte l'annuncio a voce, come tra Mac.
    func connectIncomingRing(id: String, conv: String, from: String, fromName: String, date: Date) {
        guard !conv.hasPrefix("m:"), let c = connectConv(conv) else { return }
        if store.history[c.key]?.contains(where: { $0.id == id }) == true { return }
        if from == myId {   // ho chiamato io dal telefono: qui resta traccia
            var item = ChatItem(id: id, date: date, fromId: myId, fromName: myName, text: "🔔  Chiamata (dal telefono)",
                                fileName: nil, filePath: nil, fileSize: nil, outgoing: true)
            item.total = 0
            append(item, to: c)
            changed()
            return
        }
        guard Date().timeIntervalSince(date) < 120 else { return }   // una chiamata vecchia non si annuncia più
        var h = WireHeader(type: "ring", fromId: from, fromName: fromName.isEmpty ? peerName(from) : fromName)
        h.conv = c
        if c.kind == .group { h.group = store.groups[c.id] }
        receiveRing(h)
    }

    func connectIncomingText(id: String, conv: String, from: String, fromName: String, date: Date, text: String,
                             quote: String? = nil, quoteOf: String? = nil) {
        if conv.hasPrefix("m:") {
            guard from == myId else { return }
            notify(title: "📱 Dal tuo telefono", body: text, convKey: "", filePath: nil)
            appendPhoneNote(text, date)
            return
        }
        guard let c = connectConv(conv) else { return }
        if from == myId {
            // scritto dal mio telefono: qui compare come inviato e lo porto ai Mac in rete con lo stesso id
            // (chi l'ha già ricevuto dal Hub lo riconosce e non lo mostra due volte)
            if store.history[c.key]?.contains(where: { $0.id == id }) == true { return }
            let rcpts = recipients(for: c)
            var item = ChatItem(id: id, date: date, fromId: myId, fromName: myName, text: text,
                                fileName: nil, filePath: nil, fileSize: nil, outgoing: true)
            item.total = rcpts.count
            item.quote = quote
            item.quoteOf = quote == nil ? nil : quoteOf
            append(item, to: c)
            for p in rcpts {
                var h = WireHeader(type: "text", fromId: myId, fromName: myName)
                h.conv = c
                h.msgId = id
                h.text = text
                h.date = date
                h.quote = item.quote
                h.quoteOf = item.quoteOf
                if c.kind == .group { h.group = store.groups[c.id] }
                deliver(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: nil, convKey: c.key, itemId: id))
            }
            changed()
            return
        }
        var h = WireHeader(type: "text", fromId: from, fromName: fromName)
        h.conv = c
        h.msgId = id
        h.text = text
        h.date = date
        h.quote = quote
        h.quoteOf = quote == nil ? nil : quoteOf
        handle(h)
    }

    /// Foto o file arrivato da un telefono e già scaricato nella cartella dei ricevuti.
    func connectIncomingFile(id: String, conv: String, from: String, fromName: String, date: Date, url: URL) {
        if conv.hasPrefix("m:") {
            guard from == myId else { return }
            notify(title: "📱 Dal tuo telefono", body: "📎 " + url.lastPathComponent, convKey: "", filePath: url.path)
            return
        }
        guard let c = connectConv(conv) else { return }
        let size = ((try? FileManager.default.attributesOfItem(atPath: url.path))?[.size] as? NSNumber)?.int64Value
        if from == myId {
            if store.history[c.key]?.contains(where: { $0.id == id }) == true { return }
            let rcpts = recipients(for: c)
            var item = ChatItem(id: id, date: date, fromId: myId, fromName: myName, text: nil,
                                fileName: url.lastPathComponent, filePath: url.path, fileSize: size, outgoing: true)
            item.total = rcpts.count
            append(item, to: c)
            for p in rcpts {   // la foto del mio telefono va ai colleghi da Mac a Mac, come ogni file
                var h = WireHeader(type: "file", fromId: myId, fromName: myName)
                h.conv = c
                h.msgId = id
                h.fileName = url.lastPathComponent
                h.date = date
                if c.kind == .group { h.group = store.groups[c.id] }
                deliver(QueuedSend(id: UUID().uuidString, peerId: p, header: h, filePath: url.path, convKey: c.key, itemId: id))
            }
            changed()
            return
        }
        var h = WireHeader(type: "file", fromId: from, fromName: fromName)
        h.conv = c
        h.msgId = id
        h.fileName = url.lastPathComponent
        h.fileSize = size
        h.date = date
        handleFile(h, url)
    }

    /// Lettura fatta su un telefono: conferme per id, come quelle tra Mac.
    /// Sopralluogo arrivato tutto dal telefono: "Apri" apre il PDF, l'altro pulsante mostra la cartella.
    func connectSiteReady(title: String, folder: URL) {
        notify(title: "📱 Sopralluogo arrivato", body: title, convKey: "", filePath: folder.appendingPathComponent("Sopralluogo.pdf").path)
    }

    func connectRead(conv: String, ids: [String], by: String) {
        guard let c = connectConv(conv) else { return }
        if by == myId {
            markRead(c)   // letto sul mio telefono: qui non è più nuovo
            return
        }
        var h = WireHeader(type: "read", fromId: by, fromName: peerName(by))
        h.conv = c
        h.ids = ids
        handle(h)
    }

    /// Percorso di un allegato mandato da questo Mac (per caricarlo quando un telefono lo chiede).
    func connectFilePath(_ id: String) -> String? {
        for (_, list) in store.history {
            if let it = list.first(where: { $0.id == id && $0.outgoing }), let p = it.filePath,
               FileManager.default.fileExists(atPath: p) { return p }
        }
        return nil
    }

    /// Appunti mandati dal telefono a "Il mio Mac": restano in un file di testo nella cartella dei ricevuti.
    private func appendPhoneNote(_ text: String, _ date: Date) {
        let folder = URL(fileURLWithPath: store.settings.receiveFolder, isDirectory: true)
            .appendingPathComponent("Dal telefono", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let f = folder.appendingPathComponent("Appunti dal telefono.txt")
        let fmt = DateFormatter()
        fmt.locale = Locale(identifier: "it_IT")
        fmt.dateFormat = "d MMM yyyy HH:mm"
        let line = Data((fmt.string(from: date) + "  " + text + "\n").utf8)
        let fd = open(f.path, O_WRONLY | O_CREAT | O_APPEND, 0o644)
        guard fd >= 0 else { return }
        _ = PeerService.writeAll(fd, line)
        close(fd)
    }
}
