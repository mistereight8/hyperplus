import Foundation
import Network

/// Piccolo contenitore per flag condivisi tra le callback di rete
/// (evita di mutare variabili catturate dalle closure).
final class Flag {
    var value = false
}

/// Rete locale: annuncio e ricerca dei computer via Bonjour,
/// invio e ricezione diretti via TCP.
///
/// Protocollo di una trasmissione (una connessione per invio):
///   [4 byte lunghezza big-endian][intestazione JSON][contenuto file, se presente]
/// Il ricevente risponde con 1 byte di conferma quando ha salvato tutto.
final class PeerService: NSObject, NetServiceBrowserDelegate {
    static let serviceType = "_hyperplus._tcp"
    private static let chunkSize = 1 << 20   // 1 MB

    private let q = DispatchQueue(label: "hyperplus.net")
    private var listener: NWListener?
    private var browser: NetServiceBrowser?
    private var seen: [String: Int] = [:]          // id -> numero di interfacce su cui è visibile (solo main)
    private let folderLock = NSLock()
    private var _receiveFolder = FileManager.default.temporaryDirectory

    var myId = ""

    // Callback, sempre chiamate sul thread principale
    var onFound: ((String) -> Void)?
    var onLost: ((String) -> Void)?
    var onHeader: ((WireHeader) -> Void)?
    var onFile: ((WireHeader, URL) -> Void)?
    var onProgress: ((String, String, Double) -> Void)?   // chiave, etichetta, avanzamento 0…1

    var receiveFolder: URL {
        get { folderLock.lock(); defer { folderLock.unlock() }; return _receiveFolder }
        set { folderLock.lock(); _receiveFolder = newValue; folderLock.unlock() }
    }

    var onlineIds: Set<String> { return Set(seen.keys) }

    func isOnline(_ id: String) -> Bool { return seen[id] != nil }

    func start() {
        startListener()
        startBrowser()
    }

    // MARK: - Annuncio (server)

    private func startListener() {
        listener?.cancel()
        do {
            let l = try NWListener(using: .tcp)
            l.service = NWListener.Service(name: myId, type: PeerService.serviceType, domain: nil, txtRecord: nil)
            l.newConnectionHandler = { [weak self] conn in
                self?.receive(on: conn)
            }
            l.stateUpdateHandler = { [weak self] state in
                if case .failed(_) = state {
                    l.cancel()
                    DispatchQueue.main.asyncAfter(deadline: .now() + 3) { self?.startListener() }
                }
            }
            listener = l
            l.start(queue: q)
        } catch {
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in self?.startListener() }
        }
    }

    // MARK: - Ricerca degli altri computer

    private func startBrowser() {
        browser?.stop()
        let b = NetServiceBrowser()
        b.delegate = self
        browser = b
        b.searchForServices(ofType: PeerService.serviceType + ".", inDomain: "local.")
    }

    func netServiceBrowser(_ browser: NetServiceBrowser, didFind service: NetService, moreComing: Bool) {
        let id = service.name
        guard id != myId, !id.isEmpty else { return }
        let n = (seen[id] ?? 0) + 1
        seen[id] = n
        if n == 1 { onFound?(id) }
    }

    func netServiceBrowser(_ browser: NetServiceBrowser, didRemove service: NetService, moreComing: Bool) {
        let id = service.name
        guard let n = seen[id] else { return }
        if n <= 1 {
            seen.removeValue(forKey: id)
            onLost?(id)
        } else {
            seen[id] = n - 1
        }
    }

    func netServiceBrowser(_ browser: NetServiceBrowser, didNotSearch errorDict: [String: NSNumber]) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in self?.startBrowser() }
    }

    private func endpoint(_ id: String) -> NWEndpoint {
        return NWEndpoint.service(name: id, type: PeerService.serviceType, domain: "local.", interface: nil)
    }

    // MARK: - Invio

    func send(to id: String, header: WireHeader, fileURL: URL?, label: String, completion: @escaping (Bool) -> Void) {
        let conn = NWConnection(to: endpoint(id), using: .tcp)
        let finished = Flag()
        let started = Flag()
        let key = UUID().uuidString
        let hasFile = fileURL != nil

        let finish: (Bool) -> Void = { ok in
            if finished.value { return }
            finished.value = true
            conn.cancel()
            DispatchQueue.main.async {
                if hasFile { self.onProgress?(key, label, 1) }
                completion(ok)
            }
        }

        conn.stateUpdateHandler = { [weak self] state in
            switch state {
            case .ready:
                if started.value { return }
                started.value = true
                self?.transmit(conn, header: header, fileURL: fileURL, key: key, label: label, finish: finish)
            case .failed(_), .waiting(_):
                finish(false)
            case .cancelled:
                finish(false)
            default:
                break
            }
        }
        conn.start(queue: q)
        q.asyncAfter(deadline: .now() + 10) {
            if !started.value { finish(false) }
        }
    }

    private func transmit(_ conn: NWConnection, header: WireHeader, fileURL: URL?, key: String, label: String, finish: @escaping (Bool) -> Void) {
        var h = header
        var handle: FileHandle? = nil
        var total: Int64 = 0
        if let f = fileURL {
            guard let fh = try? FileHandle(forReadingFrom: f),
                  let attrs = try? FileManager.default.attributesOfItem(atPath: f.path),
                  let size = (attrs[.size] as? NSNumber)?.int64Value else {
                finish(false)
                return
            }
            handle = fh
            total = size
            h.fileSize = size
        }
        guard let head = PeerService.frame(h) else {
            handle?.closeFile()
            finish(false)
            return
        }
        let fileHandle = handle
        let fileTotal = total
        conn.send(content: head, completion: .contentProcessed { [weak self] err in
            guard let self = self, err == nil else {
                fileHandle?.closeFile()
                finish(false)
                return
            }
            guard let fh = fileHandle else {
                self.awaitAck(conn, finish)
                return
            }
            self.sendBody(conn, fh, sent: 0, total: fileTotal, key: key, label: label) { ok in
                fh.closeFile()
                if ok { self.awaitAck(conn, finish) } else { finish(false) }
            }
        })
    }

    private func sendBody(_ conn: NWConnection, _ fh: FileHandle, sent: Int64, total: Int64, key: String, label: String, done: @escaping (Bool) -> Void) {
        let chunk = fh.readData(ofLength: PeerService.chunkSize)
        if chunk.isEmpty {
            done(sent == total)
            return
        }
        conn.send(content: chunk, completion: .contentProcessed { [weak self] err in
            guard let self = self, err == nil else { done(false); return }
            let now = sent + Int64(chunk.count)
            let fraction = total > 0 ? min(0.999, Double(now) / Double(total)) : 0.999
            DispatchQueue.main.async { self.onProgress?(key, label, fraction) }
            self.sendBody(conn, fh, sent: now, total: total, key: key, label: label, done: done)
        })
    }

    private func awaitAck(_ conn: NWConnection, _ done: @escaping (Bool) -> Void) {
        conn.receive(minimumIncompleteLength: 1, maximumLength: 1) { data, _, _, _ in
            done(data?.count == 1)
        }
    }

    static func frame(_ header: WireHeader) -> Data? {
        guard let json = try? JSONEncoder().encode(header) else { return nil }
        let n = UInt32(json.count)
        var d = Data([UInt8((n >> 24) & 0xff), UInt8((n >> 16) & 0xff), UInt8((n >> 8) & 0xff), UInt8(n & 0xff)])
        d.append(json)
        return d
    }

    // MARK: - Ricezione

    private func receive(on conn: NWConnection) {
        conn.stateUpdateHandler = { state in
            if case .failed(_) = state { conn.cancel() }
        }
        conn.start(queue: q)
        readExact(conn, 4) { [weak self] d in
            guard let self = self, let d = d else { conn.cancel(); return }
            let b = [UInt8](d)
            let len = Int(b[0]) << 24 | Int(b[1]) << 16 | Int(b[2]) << 8 | Int(b[3])
            guard len > 0, len < 64_000_000 else { conn.cancel(); return }
            self.readExact(conn, len) { hd in
                guard let hd = hd, let h = try? JSONDecoder().decode(WireHeader.self, from: hd) else {
                    conn.cancel()
                    return
                }
                if h.type == "file", let size = h.fileSize, let name = h.fileName, size >= 0 {
                    self.receiveFile(conn, h, name: name, size: size)
                } else {
                    DispatchQueue.main.async { self.onHeader?(h) }
                    self.ack(conn)
                }
            }
        }
    }

    private func readExact(_ conn: NWConnection, _ n: Int, _ done: @escaping (Data?) -> Void) {
        conn.receive(minimumIncompleteLength: n, maximumLength: n) { data, _, _, _ in
            if let data = data, data.count == n { done(data) } else { done(nil) }
        }
    }

    private func ack(_ conn: NWConnection) {
        conn.send(content: Data([1]), completion: .contentProcessed { [weak self] _ in
            self?.q.asyncAfter(deadline: .now() + 2) { conn.cancel() }
        })
    }

    private func receiveFile(_ conn: NWConnection, _ h: WireHeader, name: String, size: Int64) {
        let fm = FileManager.default
        let folder = receiveFolder
        try? fm.createDirectory(at: folder, withIntermediateDirectories: true)
        let safe = PeerService.sanitize(name)
        let tmp = folder.appendingPathComponent("." + UUID().uuidString + ".part")
        fm.createFile(atPath: tmp.path, contents: nil)
        guard let fh = try? FileHandle(forWritingTo: tmp) else {
            conn.cancel()
            return
        }
        let key = UUID().uuidString
        let label = safe + " da " + h.fromName
        readBody(conn, fh, remaining: size, total: size, key: key, label: label) { [weak self] ok in
            fh.closeFile()
            guard let self = self else { return }
            if ok {
                let dest = PeerService.uniqueURL(folder.appendingPathComponent(safe))
                do {
                    try fm.moveItem(at: tmp, to: dest)
                } catch {
                    try? fm.removeItem(at: tmp)
                    DispatchQueue.main.async { self.onProgress?(key, label, 1) }
                    conn.cancel()
                    return
                }
                DispatchQueue.main.async {
                    self.onProgress?(key, label, 1)
                    self.onFile?(h, dest)
                }
                self.ack(conn)
            } else {
                try? fm.removeItem(at: tmp)
                DispatchQueue.main.async { self.onProgress?(key, label, 1) }
                conn.cancel()
            }
        }
    }

    private func readBody(_ conn: NWConnection, _ fh: FileHandle, remaining: Int64, total: Int64, key: String, label: String, done: @escaping (Bool) -> Void) {
        if remaining <= 0 {
            done(true)
            return
        }
        let maxLen = Int(min(remaining, Int64(PeerService.chunkSize)))
        conn.receive(minimumIncompleteLength: 1, maximumLength: maxLen) { [weak self] data, _, isComplete, error in
            guard let self = self else { done(false); return }
            if let data = data, !data.isEmpty {
                fh.write(data)
                let left = remaining - Int64(data.count)
                let fraction = total > 0 ? min(0.999, Double(total - left) / Double(total)) : 0.999
                DispatchQueue.main.async { self.onProgress?(key, label, fraction) }
                self.readBody(conn, fh, remaining: left, total: total, key: key, label: label, done: done)
                return
            }
            if error != nil || isComplete {
                done(false)
            } else {
                self.readBody(conn, fh, remaining: remaining, total: total, key: key, label: label, done: done)
            }
        }
    }

    // MARK: - Utilità nomi file

    static func sanitize(_ name: String) -> String {
        var s = name.replacingOccurrences(of: "/", with: "-").replacingOccurrences(of: ":", with: "-")
        while s.hasPrefix(".") { s.removeFirst() }
        s = s.trimmingCharacters(in: .whitespacesAndNewlines)
        return s.isEmpty ? "file" : s
    }

    static func uniqueURL(_ url: URL) -> URL {
        let fm = FileManager.default
        if !fm.fileExists(atPath: url.path) { return url }
        let dir = url.deletingLastPathComponent()
        let ext = url.pathExtension
        let base = url.deletingPathExtension().lastPathComponent
        var n = 2
        while true {
            let name = ext.isEmpty ? "\(base) (\(n))" : "\(base) (\(n)).\(ext)"
            let candidate = dir.appendingPathComponent(name)
            if !fm.fileExists(atPath: candidate.path) { return candidate }
            n += 1
        }
    }
}
