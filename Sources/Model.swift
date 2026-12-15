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
    var previousText: String? = nil // testo prima della modifica (per mostrare le differenze a chi legge)
    var editSeen: Bool? = nil     // chi legge ha confermato di aver visto la modifica
    var editSeenBy: [String]? = nil // chi scrive: chi ha confermato di aver visto la modifica
    var liveId: String? = nil     // messaggio grafico (Live Message): cartella della composizione
}

/// Messaggio da inviare più tardi (parte dal Mac di chi lo programma, che deve essere acceso).
struct ScheduledMsg: Codable {
    var id: String
    var convKey: String
    var text: String
    var at: Date
    var replyTo: String?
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
    var rmark: ReviewMark? = nil   // segno di una revisione
    var handoff: HandoffNote? = nil // consegne di fine giornata
    var bitem: BoardItem? = nil    // elemento della Pinboard
    var boardImage: String? = nil  // file: immagine della Pinboard
    var live: String? = nil        // file: pacchetto di un Live Message
}

/// Invio in attesa (destinatario offline o errore temporaneo).
struct QueuedSend: Codable {
    var id: String
    var peerId: String
    var header: WireHeader
    var filePath: String?
    var convKey: String
    var itemId: String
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
    var teams: [String]? = nil    // società di cui fa parte (nil = quella del logo)
    var calendar: String? = nil   // calendario in cui scrivere le scadenze (solo sul Mac incaricato)
    var folderMigrated: Bool? = nil
    var homeFolderMigrated: Bool? = nil   // ricevuti spostati da Download/Hyper+ alla cartella Inizio
    var sidebarAdded: Bool? = nil
    var ruolo: String? = nil      // "dipendente" | "collaboratore" (indicato da chi usa il Mac); nil = non ancora indicato
}

// MARK: - Archivio locale (~/Library/Application Support/Hyperplus)

final class Store {
    static let shared = Store()

    let dir: URL
    let outbox: URL
    var settings: Settings
    var peers: [String: Peer]
    var groups: [String: WorkGroup]
    var history: [String: [ChatItem]]
    var queue: [QueuedSend]
    var unread: Set<String>
    var scheduled: [ScheduledMsg]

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

        // Cartella ricevuti: da Download/Hyperplus a Download/Hyper+ (una volta sola, con tutto il contenuto)
        if settings.folderMigrated != true {
            let oldDir = dl.appendingPathComponent("Hyperplus", isDirectory: true)
            if settings.receiveFolder == oldDir.path {
                if !fm.fileExists(atPath: downloads.path) {
                    try? fm.moveItem(at: oldDir, to: downloads)
                } else if let items = try? fm.contentsOfDirectory(atPath: oldDir.path) {
                    for i in items {
                        let dst = PeerService.uniqueURL(downloads.appendingPathComponent(i))
                        try? fm.moveItem(at: oldDir.appendingPathComponent(i), to: dst)
                    }
                    try? fm.removeItem(at: oldDir)
                }
                settings.receiveFolder = downloads.path
            }
            settings.folderMigrated = true
        }
        // Da Download/Hyper+ alla cartella Inizio (una volta sola, con tutto il contenuto). Se l'utente
        // aveva scelto un'altra cartella dal menu, non si tocca.
        if settings.homeFolderMigrated != true {
            if settings.receiveFolder == downloads.path {
                if !fm.fileExists(atPath: homeFolder.path) {
                    try? fm.moveItem(at: downloads, to: homeFolder)
                } else if let items = try? fm.contentsOfDirectory(atPath: downloads.path) {
                    try? fm.createDirectory(at: homeFolder, withIntermediateDirectories: true)
                    for i in items {
                        let dst = PeerService.uniqueURL(homeFolder.appendingPathComponent(i))
                        try? fm.moveItem(at: downloads.appendingPathComponent(i), to: dst)
                    }
                    if ((try? fm.contentsOfDirectory(atPath: downloads.path)) ?? []).isEmpty {
                        try? fm.removeItem(at: downloads)
                    }
                }
                // i file già ricevuti nella chat puntano alla nuova posizione
                let old = downloads.path + "/"
                for (k, list) in history {
                    history[k] = list.map { it in
                        var x = it
                        if let p = x.filePath, p.hasPrefix(old) { x.filePath = homeFolder.path + "/" + p.dropFirst(old.count) }
                        return x
                    }
                }
                settings.receiveFolder = homeFolder.path
                settings.sidebarAdded = nil
            }
            settings.homeFolderMigrated = true
        }
        try? fm.createDirectory(atPath: settings.receiveFolder, withIntermediateDirectories: true)
        save()
    }

    private static func load<T: Decodable>(_ name: String, in dir: URL) -> T? {
        guard let data = try? Data(contentsOf: dir.appendingPathComponent(name)) else { return nil }
        return try? JSONDecoder().decode(T.self, from: data)
    }

    private func write<T: Encodable>(_ value: T, _ name: String) {
        if let data = try? JSONEncoder().encode(value) {
            try? data.write(to: dir.appendingPathComponent(name), options: .atomic)
        }
    }

    func save() {
        write(settings, "settings.json")
        write(peers, "peers.json")
        write(groups, "groups.json")
        write(history, "history.json")
        write(queue, "queue.json")
        write(Array(unread), "unread.json")
        write(scheduled, "scheduled.json")
    }
}
