import Foundation

// MARK: - Tipi base

struct Peer: Codable {
    var id: String
    var name: String
    var team: String? = nil   // società principale (es. "signorotto")
    var teams: [String]? = nil // tutte le società di cui fa parte
    var color: Int? = nil     // colore personale (indice in Style.personColors)
    var avatarHash: String? = nil
    var birthday: String? = nil
    var ver: Int? = nil       // numero di build di Hyper+
    var admin: Bool? = nil    // Mac abilitato al resoconto presenze
    var caps: [String]? = nil // funzioni che il suo Hyper+ sa gestire (per esempio "voce": interfono e annunci)
    var short: String? = nil  // nome da mostrare: soprannome se indicato, altrimenti il nome (nil = Hyper+ vecchio)
    var lastSeen: Date? = nil // ultimo saluto ricevuto (per accorgersi dei Mac dismessi)
    var sala: Bool? = nil     // Mac di una sala riunioni o postazione condivisa (non è una persona)
}

enum ConvKind: String, Codable {
    case all, group, direct
}

/// Riferimento a una conversazione: "Tutti", un gruppo o un singolo computer.
struct ConvRef: Codable, Hashable {
    var kind: ConvKind
    var id: String

    static let all = ConvRef(kind: .all, id: "all")

    var key: String { return kind.rawValue + ":" + id }

    init(kind: ConvKind, id: String) {
        self.kind = kind
        self.id = id
    }

    init?(key: String) {
        guard let r = key.range(of: ":"),
              let k = ConvKind(rawValue: String(key[key.startIndex..<r.lowerBound])) else { return nil }
        self.kind = k
        self.id = String(key[r.upperBound...])
    }
}

struct WorkGroup: Codable {
    var id: String
    var name: String
    var members: [String]   // id dei computer (incluso chi l'ha creato)
    var version: Int
}

struct ChatItem: Codable {
    var id: String
    var date: Date
    var fromId: String
    var fromName: String
    var text: String?
    var fileName: String?
    var filePath: String?
    var fileSize: Int64?
    var outgoing: Bool
    var total: Int = 0       // destinatari (solo messaggi inviati)
    var delivered: Int = 0   // consegne riuscite
    var readBy: [String]? = nil   // chi l'ha letto (solo messaggi inviati)
    var readSent: Bool? = nil     // conferma di lettura già spedita (solo ricevuti)
    var mention: Bool? = nil      // mi hanno menzionato con @nome
    var system: Bool? = nil       // riga di servizio ("Giulio ha aggiunto Marco")
    var lost: Int? = nil          // invii saltati: file spostato o cancellato prima della consegna
    var edited: Bool? = nil       // testo modificato dall'autore
    var deleted: Bool? = nil      // eliminato dall'autore (resta la riga "Messaggio eliminato")
    var pinned: Bool? = nil       // fissato in alto nella conversazione
    var pinnedBy: String? = nil
    var reactions: [String: [String]]? = nil   // emoji -> id di chi ha reagito
    var replyTo: String? = nil    // risposta in thread: id del messaggio iniziale
    var local: Bool? = nil        // calcolo visibile solo qui (non inviato)
    var localQuery: String? = nil // il comando che l'ha prodotto
    var quote: String? = nil      // risposta a una frase: la frase citata
    var quoteOf: String? = nil    // id del messaggio da cui viene la frase
    var spoiler: Bool? = nil      // allegato oscurato: chi lo riceve clicca per vederlo
    var pollId: String? = nil     // confronto o moodboard da votare
    var rocket: Bool? = nil       // lanciato come un razzo (invio tenuto premuto 5 secondi)
    var tasksDone: [Int]? = nil   // incarichi (righe "@nome …") spuntati, per indice di riga
    var askAck: Bool? = nil       // chi scrive chiede "Ricevuto" (presa in carico, non solo lettura)
    var ackBy: [String]? = nil    // chi ha confermato "Ricevuto"
    var previousText: String? = nil // testo prima della modifica (per mostrare le differenze a chi legge)
    var editSeen: Bool? = nil     // chi legge ha confermato di aver visto la modifica
    var editSeenBy: [String]? = nil // chi scrive: chi ha confermato di aver visto la modifica
    var liveId: String? = nil     // messaggio grafico (Live Message): cartella della composizione
    var recvMtime: Double? = nil  // file ricevuto: data di modifica all'arrivo (per riconoscerlo nel reset, punto 01)
    var editRev: Int? = nil       // numero della modifica (punti 07 e 53)
}

/// Messaggio da inviare più tardi (parte dal Mac di chi lo programma, che deve essere acceso).
struct ScheduledMsg: Codable {
    var id: String
    var convKey: String
    var text: String
    var at: Date
    var replyTo: String?
    var sospeso: String? = nil   // motivo per cui non è partito (la conversazione non c'è più)
}

/// Intestazione JSON che precede ogni trasmissione in rete.
struct WireHeader: Codable {
    var type: String          // hello | text | file | group
    var fromId: String
    var fromName: String
    var conv: ConvRef? = nil
    var msgId: String? = nil
    var text: String? = nil
    var fileName: String? = nil
    var fileSize: Int64? = nil
    var group: WorkGroup? = nil
    var date: Date? = nil
    var team: String? = nil
    var teams: [String]? = nil
    var color: Int? = nil
    var avatar: Data? = nil        // foto personale (JPEG quadrato 160 px)
    var avatarHash: String? = nil  // "" = nessuna foto
    var birthday: String? = nil    // "MM-dd" o "" se non indicato
    var db: [Rec]? = nil
    var ver: Int? = nil            // build di Hyper+ di chi scrive
    var xfer: String? = nil        // id stabile del trasferimento (per riprendere)
    var resume: Bool? = nil        // il mittente sa riprendere: il ricevente risponde con l'offset
    var fmod: Double? = nil        // data di modifica del file inviato
    var ids: [String]? = nil       // conferme di lettura: messaggi letti
    var names: [String]? = nil     // chiamata multipla: chi altro viene cercato
    var admin: Bool? = nil         // hello: questo Mac è abilitato al resoconto presenze
    var blob: Data? = nil          // timbrature cifrate per i Mac abilitati
    var punch: Punch? = nil        // timbratura dimenticata aggiunta da un Mac abilitato, per il Mac di quella persona
    var pin: Bool? = nil           // "pin": true = fissa, false = togli; "react": true = aggiungi, false = togli
    var replyTo: String? = nil     // messaggio in thread: id del messaggio iniziale
    var absence: Absence? = nil    // decisione firmata su ferie/permesso/malattia, per il Mac della persona
    var closures: [Closure]? = nil // chiusure collettive firmate
    var quote: String? = nil       // risposta a una frase: la frase citata
    var quoteOf: String? = nil     // id del messaggio citato
    var spoiler: Bool? = nil       // file: oscurato finché chi lo riceve non clicca
    var decision: Decision? = nil  // registro decisioni
    var poll: Poll? = nil          // votazione (con lo .zip delle immagini)
    var vote: PollVote? = nil
    var note: PollNote? = nil
    var rocket: Bool? = nil
    var plane: Plane? = nil        // aeroplanino a catena
    var rev: Int? = nil            // numero di revisione (modifiche e conferme di lettura delle modifiche)
    var mode: String? = nil        // inaugurazione: effetto (vuoto = tutti in sequenza)
    var zones: [String]? = nil     // inaugurazione: zone dello studio che partecipano
    var slide: String? = nil       // inaugurazione con foto: "gruppo/indice" (file) o "gruppo/quante" (avvio)
    var rmark: ReviewMark? = nil   // segno di una revisione
    var handoff: HandoffNote? = nil // consegne di fine giornata
    var bitem: BoardItem? = nil    // elemento della Pinboard
    var boardImage: String? = nil  // file: immagine della Pinboard
    var live: String? = nil        // file: pacchetto di un Live Message
    var caps: [String]? = nil      // hello: funzioni che questo Hyper+ sa gestire ("voce")
    var short: String? = nil       // hello: nome da mostrare (soprannome o nome); fromName resta nome e cognome
    var sala: Bool? = nil          // hello: questo Mac è una sala riunioni / postazione condivisa
    var nfc: [String: String]? = nil // Nutria Fight Club: sfida, risposta, annullo ("op", "match", …)
}

/// Invio in attesa (destinatario offline o errore temporaneo).
struct QueuedSend: Codable {
    var id: String
    var peerId: String
    var header: WireHeader
    var filePath: String?
    var convKey: String
    var itemId: String
    var srcSize: Int64? = nil     // versione del file alla presa in carico (punto 25)
    var srcMtime: Double? = nil
}

struct Settings: Codable {
    var myId: String
    var myName: String
    var receiveFolder: String
    var logo: String? = nil   // "bundle:<nome>", "file:<percorso>" o "none"
    var sounds: Bool? = nil   // nil = attivi
    var loginSetupDone: Bool? = nil
    var alertsFired: [String]? = nil
    var colorIndex: Int? = nil
    var rings: Bool? = nil   // nil = chiamate vocali attive
    var birthday: String? = nil   // "MM-dd", senza anno
    var nome: String? = nil       // nome, cognome e soprannome indicati da chi usa il Mac (myName = nome e cognome)
    var cognome: String? = nil
    var nick: String? = nil
    var sala: Bool? = nil         // sala riunioni / postazione condivisa: per le presenze vale come "titolare" (non timbra)
    var teams: [String]? = nil    // società di cui fa parte (nil = quella del logo)
    var calendar: String? = nil   // calendario in cui scrivere le scadenze (solo sul Mac incaricato)
    var folderMigrated: Bool? = nil
    var homeFolderMigrated: Bool? = nil   // ricevuti spostati da Download/Hyper+ alla cartella Inizio
    var sidebarAdded: Bool? = nil
    var ruolo: String? = nil      // "dipendente" | "collaboratore" | "titolare" (indicato da chi usa il Mac); nil = non ancora indicato
    var calendarId: String? = nil // calendario scelto (identificativo: tra calendari omonimi si usa sempre quello)
    var leftGroups: [String: Int]? = nil // gruppi lasciati o da cui sono stato tolto: versione dell'uscita (punto 28)
    var absorbedIds: [String]? = nil // messaggi uniti dentro un altro: se arrivano tardi non ricompaiono (punto 53)
}

// MARK: - Archivio locale (~/Library/Application Support/Hyperplus)

final class Store {
    static let shared = Store()

    let dir: URL
    let outbox: URL
    var settings: Settings { didSet { dirty.insert("settings") } }
    var peers: [String: Peer] { didSet { dirty.insert("peers") } }
    var groups: [String: WorkGroup] { didSet { dirty.insert("groups") } }
    var history: [String: [ChatItem]] { didSet { dirty.insert("history") } }
    var queue: [QueuedSend] { didSet { dirty.insert("queue") } }
    var unread: Set<String> { didSet { dirty.insert("unread") } }
    var scheduled: [ScheduledMsg] { didSet { dirty.insert("scheduled") } }

    // Prima ogni messaggio riscriveva tutti e sette i file (storico intero compreso) sul thread principale. Ora si segna
    // che cosa è cambiato e si scrive una volta sola poco dopo, in secondo piano, partendo da una copia dei dati.
    // Lo storico, che è grande, ha una coda sua: la coda degli invii non lo aspetta mai.
    private var dirty = Set<String>()
    private var flushPending = false, historyBusy = false
    private let io = DispatchQueue(label: "hyperplus.archivi", qos: .utility)
    private let ioHistory = DispatchQueue(label: "hyperplus.storico", qos: .utility)

    private init() {
        let fm = FileManager.default
        let base = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let d = base.appendingPathComponent("Hyperplus", isDirectory: true)
        let o = d.appendingPathComponent("Outbox", isDirectory: true)
        try? fm.createDirectory(at: o, withIntermediateDirectories: true)
        dir = d
        outbox = o

        let dl = fm.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        let downloads = dl.appendingPathComponent("Hyper+", isDirectory: true)
        // cartella dei file ricevuti: nella cartella Inizio dell'utente (quella col nome dell'utente del Mac)
        let homeFolder = fm.homeDirectoryForCurrentUser.appendingPathComponent("Hyper+", isDirectory: true)
        let defaultName = Host.current().localizedName ?? "Mac"

        let s: Settings? = Store.load("settings.json", in: d)
        settings = s ?? Settings(myId: UUID().uuidString, myName: defaultName, receiveFolder: homeFolder.path)
        if s == nil { settings.folderMigrated = true; settings.homeFolderMigrated = true }
        let p: [String: Peer]? = Store.load("peers.json", in: d)
        peers = p ?? [:]
        let g: [String: WorkGroup]? = Store.load("groups.json", in: d)
        groups = g ?? [:]
        let h: [String: [ChatItem]]? = Store.load("history.json", in: d)
        history = h ?? [:]
        let q: [QueuedSend]? = Store.load("queue.json", in: d)
        queue = q ?? []
        let u: [String]? = Store.load("unread.json", in: d)
        unread = Set(u ?? [])
        let sc: [ScheduledMsg]? = Store.load("scheduled.json", in: d)
        scheduled = sc ?? []

        // Migrazioni della cartella dei ricevuti (revisione 3, punto 04). Ogni file spostato viene annotato in un registro
        // (migrazione-allegati.json) con il percorso realmente ottenuto; chat e coda puntano a quel percorso. La cartella
        // di partenza si toglie solo se è davvero vuota. Se l'app si interrompe a metà, al riavvio si riprende da dove
        // si era: i file ancora nella vecchia cartella vengono spostati, i riferimenti si riparano dal registro.
        let oldDir = dl.appendingPathComponent("Hyperplus", isDirectory: true)
        if settings.folderMigrated != true {
            if settings.receiveFolder == oldDir.path {
                if Store.migrateFolder(from: oldDir, to: downloads, journal: d) { settings.folderMigrated = true }
                settings.receiveFolder = downloads.path
            } else if fm.fileExists(atPath: oldDir.path) && Store.journalHas(from: oldDir, journal: d)
                        && (settings.receiveFolder == downloads.path || settings.receiveFolder == homeFolder.path) {
                // ripresa di una migrazione interrotta: i file rimasti vanno dove si trova ora la cartella
                if Store.migrateFolder(from: oldDir, to: URL(fileURLWithPath: settings.receiveFolder, isDirectory: true), journal: d) {
                    settings.folderMigrated = true
                }
            } else {
                settings.folderMigrated = true
            }
        }
        // Da Download/Hyper+ alla cartella Inizio. Se l'utente aveva scelto un'altra cartella dal menu, non si tocca.
        if settings.homeFolderMigrated != true {
            if settings.receiveFolder == downloads.path {
                if Store.migrateFolder(from: downloads, to: homeFolder, journal: d) {
                    settings.homeFolderMigrated = true
                }
                settings.receiveFolder = homeFolder.path
                settings.sidebarAdded = nil
            } else {
                settings.homeFolderMigrated = true
            }
        } else if fm.fileExists(atPath: downloads.path) && settings.receiveFolder == homeFolder.path
                    && Store.journalHas(from: downloads, journal: d) {
            _ = Store.migrateFolder(from: downloads, to: homeFolder, journal: d)   // ripresa dopo un'interruzione
        }
        // riferimenti in chat e in coda: dal registro (anche le catene vecchia → intermedia → nuova)
        let map = Store.journal(d)
        if !map.isEmpty {
            func fix(_ p: String) -> String? {
                var cur = p, changed = false
                for _ in 0..<3 {   // al massimo due passaggi di migrazione
                    if let n = map[cur] { cur = n; changed = true; continue }
                    // file dentro una cartella spostata
                    var found = false
                    for (o, n) in map where cur.hasPrefix(o + "/") { cur = n + String(cur.dropFirst(o.count)); changed = true; found = true; break }
                    if !found { break }
                }
                return changed ? cur : nil
            }
            for (k, list) in history {
                history[k] = list.map { it in
                    var x = it
                    if let p = x.filePath, !fm.fileExists(atPath: p), let n = fix(p) { x.filePath = n }
                    return x
                }
            }
            queue = queue.map { q in
                var x = q
                if let p = x.filePath, !fm.fileExists(atPath: p), let n = fix(p) { x.filePath = n }
                return x
            }
            dirty.formUnion(["history", "queue"])
        }
        dirty.insert("settings")
        try? fm.createDirectory(atPath: settings.receiveFolder, withIntermediateDirectories: true)
        save()
    }

    /// nil sia per file assente sia per file illeggibile; nel secondo caso Archivio conserva l'originale e
    /// sospende le scritture su quel file (revisione 3, punto 02).
    private static func load<T: Decodable>(_ name: String, in dir: URL) -> T? {
        if case .letto(let v) = Archivio.load(dir.appendingPathComponent(name), as: T.self) { return v }
        return nil
    }

    private func write<T: Encodable>(_ value: T, _ name: String) -> Bool {
        return Archivio.write(value, to: dir.appendingPathComponent(name + ".json"))
    }

    /// settings.json illeggibile: l'identità in memoria è provvisoria e non va annunciata in rete.
    var settingsDamaged: Bool { return Archivio.damaged.contains(dir.appendingPathComponent("settings.json").path) }

    // MARK: Migrazione dei ricevuti (punto 04)

    private static func journalURL(_ d: URL) -> URL { return d.appendingPathComponent("migrazione-allegati.json") }

    static func journal(_ d: URL) -> [String: String] {
        guard let data = try? Data(contentsOf: journalURL(d)),
              let m = try? JSONDecoder().decode([String: String].self, from: data) else { return [:] }
        return m
    }

    static func journalHas(from: URL, journal d: URL) -> Bool {
        return journal(d).keys.contains { $0.hasPrefix(from.path + "/") }
    }

    /// Sposta il contenuto di `from` in `to`, voce per voce, annotando ogni spostamento riuscito.
    /// true = la cartella di partenza è vuota (e rimossa) o non esiste più.
    static func migrateFolder(from: URL, to: URL, journal d: URL) -> Bool {
        let fm = FileManager.default
        guard fm.fileExists(atPath: from.path) else { return true }
        // cartella di arrivo assente: basta rinominare (un'operazione sola, niente stati intermedi)
        if !fm.fileExists(atPath: to.path) {
            if (try? fm.moveItem(at: from, to: to)) != nil {
                var m = journal(d)
                m[from.path] = to.path
                Archivio.write(m, to: journalURL(d))
                return true
            }
        }
        try? fm.createDirectory(at: to, withIntermediateDirectories: true)
        guard let items = try? fm.contentsOfDirectory(atPath: from.path) else { return false }   // illeggibile: non è "vuota"
        var m = journal(d)
        for i in items {
            let src = from.appendingPathComponent(i)
            let dst = PeerService.uniqueURL(to.appendingPathComponent(i))
            if (try? fm.moveItem(at: src, to: dst)) != nil {
                m[src.path] = dst.path   // il percorso realmente ottenuto (es. "Pianta 2.pdf")
                Archivio.write(m, to: journalURL(d))
            }
        }
        guard let rest = try? fm.contentsOfDirectory(atPath: from.path) else { return false }
        if rest.filter({ $0 != ".DS_Store" }).isEmpty {
            try? fm.removeItem(at: from)
            return true
        }
        return false   // qualcosa non si è spostato: resta lì, si riprova al prossimo avvio
    }

    /// La coda degli invii, subito su disco: va scritta prima di ogni primo tentativo.
    func saveQueue() {
        let v = queue
        var ok = false
        io.sync { ok = write(v, "queue") }
        if ok { dirty.remove("queue") } else { retryLater("queue") }
    }

    /// Salvataggio: parte entro mezzo secondo e raccoglie tutto ciò che è cambiato nel frattempo. Solo dal thread principale.
    func save() {
        guard !dirty.isEmpty, !flushPending else { return }
        flushPending = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { [weak self] in self?.flush() }
    }

    /// Tutto da riscrivere (si riparte da zero dopo un archivio illeggibile).
    func saveAll() {
        dirty = ["settings", "peers", "groups", "history", "queue", "unread", "scheduled"]
        save()
    }

    private func flush() {
        flushPending = false
        let names = dirty
        dirty.removeAll()
        for n in names.sorted() where n != "history" {
            let job: () -> Bool
            switch n {
            case "settings": let v = settings; job = { self.write(v, n) }
            case "peers": let v = peers; job = { self.write(v, n) }
            case "groups": let v = groups; job = { self.write(v, n) }
            case "queue": let v = queue; job = { self.write(v, n) }
            case "unread": let v = Array(unread); job = { self.write(v, n) }
            default: let v = scheduled; job = { self.write(v, n) }
            }
            io.async { if !job() { DispatchQueue.main.async { self.retryLater(n) } } }
        }
        guard names.contains("history") else { return }
        if historyBusy { dirty.insert("history"); return }   // si riparte da qui quando la scrittura in corso finisce
        historyBusy = true
        let v = history
        ioHistory.async {
            let ok = self.write(v, "history")
            DispatchQueue.main.async {
                self.historyBusy = false
                if !ok { self.retryLater("history") } else if self.dirty.contains("history") { self.save() }
            }
        }
    }

    /// Scrittura non riuscita (disco pieno, volume non pronto): resta da fare e si riprova. Un archivio illeggibile no: è sospeso apposta.
    private func retryLater(_ n: String) {
        dirty.insert(n)
        guard !Archivio.frozen, !Archivio.damaged.contains(dir.appendingPathComponent(n + ".json").path) else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 30) { [weak self] in self?.save() }
    }

    /// Prima di uscire o di andare in stop: si aspetta che sia tutto scritto.
    func flushNow() {
        ioHistory.sync {}
        historyBusy = false
        flush()
        drain()
    }

    func drain() { io.sync {}; ioHistory.sync {} }

    // MARK: Messaggi più vecchi del limite

    /// Oltre il limite i messaggi più vecchi lasciano la chat ma restano scritti in "storico", una riga per messaggio.
    func archive(_ items: [ChatItem], convKey: String) {
        guard !items.isEmpty else { return }
        let folder = dir.appendingPathComponent("storico", isDirectory: true)
        let name = convKey.components(separatedBy: CharacterSet(charactersIn: "/:")).joined(separator: "_") + ".jsonl"
        ioHistory.async {
            try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            var d = Data()
            let e = JSONEncoder()
            for i in items { if let j = try? e.encode(i) { d.append(j); d.append(10) } }
            let fd = open(folder.appendingPathComponent(name).path, O_WRONLY | O_CREAT | O_APPEND, 0o600)
            guard fd >= 0 else { return }
            _ = PeerService.writeAll(fd, d)
            close(fd)
        }
    }

    /// Una volta al giorno: pacchetti già consegnati e bozze grafiche abbandonate. Mai ciò che è ancora in coda.
    func cleanOutbox() {
        let inUse = Set(queue.compactMap { $0.filePath })
        let out = outbox, live = dir.appendingPathComponent("live", isDirectory: true)
        io.async {
            let fm = FileManager.default
            func old(_ u: URL, _ days: Double) -> Bool {
                guard let d = (try? fm.attributesOfItem(atPath: u.path))?[.modificationDate] as? Date else { return false }
                return d < Date().addingTimeInterval(-days * 86400)
            }
            for f in (try? fm.contentsOfDirectory(at: out, includingPropertiesForKeys: nil)) ?? [] {
                if inUse.contains(where: { $0 == f.path || $0.hasPrefix(f.path + "/") }) || !old(f, 30) { continue }
                try? fm.removeItem(at: f)
            }
            for f in (try? fm.contentsOfDirectory(at: live, includingPropertiesForKeys: nil)) ?? [] where f.lastPathComponent.hasPrefix("bozza-") && old(f, 7) {
                try? fm.removeItem(at: f)
            }
        }
    }
}
