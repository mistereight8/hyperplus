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

    private init() {
        let fm = FileManager.default
        let base = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let d = base.appendingPathComponent("Hyperplus", isDirectory: true)
        let o = d.appendingPathComponent("Outbox", isDirectory: true)
        try? fm.createDirectory(at: o, withIntermediateDirectories: true)
        dir = d
        outbox = o

        let downloads = fm.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Hyperplus", isDirectory: true)
        let defaultName = Host.current().localizedName ?? "Mac"

        let s: Settings? = Store.load("settings.json", in: d)
        settings = s ?? Settings(myId: UUID().uuidString, myName: defaultName, receiveFolder: downloads.path)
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
    }
}
