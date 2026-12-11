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
    var onProgress: ((String, String, Int64, Int64, Bool) -> Void)?   // chiave, etichetta, byte fatti, totale, finito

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
            let l = try NWListener(using: PeerService.params())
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

    // MARK: - Parametri TCP

    /// Keepalive: se il Wi-Fi cade a metà, la connessione se ne accorge in pochi secondi invece di restare appesa.
    static func params() -> NWParameters {
        let t = NWProtocolTCP.Options()
        t.enableKeepalive = true
        t.keepaliveIdle = 10
        t.keepaliveInterval = 5
        t.keepaliveCount = 3
        t.connectionTimeout = 10
        t.noDelay = true
        return NWParameters(tls: nil, tcp: t)
    }

    /// Sorveglianza: se per 30 secondi non passa nemmeno un byte, la connessione viene chiusa
    /// e l'invio torna in coda (riprenderà dal punto in cui si era fermato).
    private final class Watchdog {
        var last = Date()
        var stopped = false
        func touch() { last = Date() }
    }

    private func watch(_ conn: NWConnection, _ w: Watchdog) {
        q.asyncAfter(deadline: .now() + 5) { [weak self] in
            if w.stopped { return }
            if Date().timeIntervalSince(w.last) > 30 {
                w.stopped = true
                conn.cancel()
                return
            }
            self?.watch(conn, w)
        }
    }

    // MARK: - Invio

    /// `key` identifica il trasferimento nell'interfaccia (avanzamento); `header.xfer` lo identifica per la ripresa.
    func send(to id: String, header: WireHeader, fileURL: URL?, label: String, key: String = UUID().uuidString,
              completion: @escaping (Bool) -> Void) {
        let conn = NWConnection(to: endpoint(id), using: PeerService.params())
        let finished = Flag()
        let started = Flag()
        let wd = Watchdog()
        let hasFile = fileURL != nil

        let finish: (Bool) -> Void = { ok in
            if finished.value { return }
            finished.value = true
            wd.stopped = true
            conn.cancel()
            DispatchQueue.main.async {
                if hasFile { self.onProgress?(key, label, 0, 0, true) }
                completion(ok)
            }
        }

        conn.stateUpdateHandler = { [weak self] state in
            switch state {
            case .ready:
                if started.value { return }
                started.value = true
                wd.touch()
                if let self = self { self.watch(conn, wd) }
                self?.transmit(conn, header: header, fileURL: fileURL, key: key, label: label, wd: wd, finish: finish)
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

    private func transmit(_ conn: NWConnection, header: WireHeader, fileURL: URL?, key: String, label: String,
                          wd: Watchdog, finish: @escaping (Bool) -> Void) {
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
            let mod = (attrs[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0
            h.fmod = mod
            // stesso file, stessa dimensione e stessa data = stesso trasferimento (si può riprendere)
            if h.resume == true { h.xfer = (h.xfer ?? key) + "-" + String(size) + "-" + String(Int(mod)) }
        }
        guard let head = PeerService.frame(h) else {
            handle?.closeFile()
            finish(false)
            return
        }
        let fileHandle = handle
        let fileTotal = total
        let resume = h.resume == true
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
            let body: (Int64) -> Void = { offset in
                fh.seek(toFileOffset: UInt64(offset))
                self.sendBody(conn, fh, sent: offset, total: fileTotal, key: key, label: label, wd: wd) { ok in
                    fh.closeFile()
                    if ok { self.awaitAck(conn, finish) } else { finish(false) }
                }
            }
            if resume {
                // il ricevente dice da che byte ripartire (0 = da capo)
                self.readExact(conn, 8) { d in
                    guard let d = d else { fh.closeFile(); finish(false); return }
                    var off: Int64 = 0
                    for b in d { off = off << 8 | Int64(b) }
                    body(off >= 0 && off <= fileTotal ? off : 0)
                }
            } else {
                body(0)
            }
        })
    }

    private func sendBody(_ conn: NWConnection, _ fh: FileHandle, sent: Int64, total: Int64, key: String, label: String,
                          wd: Watchdog, done: @escaping (Bool) -> Void) {
        let chunk = fh.readData(ofLength: PeerService.chunkSize)
        if chunk.isEmpty {
            done(sent == total)
            return
        }
        conn.send(content: chunk, completion: .contentProcessed { [weak self] err in
            guard let self = self, err == nil else { done(false); return }
            wd.touch()
            let now = sent + Int64(chunk.count)
            DispatchQueue.main.async { self.onProgress?(key, label, now, total, false) }
            self.sendBody(conn, fh, sent: now, total: total, key: key, label: label, wd: wd, done: done)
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
        let wd = Watchdog()
        watch(conn, wd)
        readExact(conn, 4) { [weak self] d in
            guard let self = self, let d = d else { wd.stopped = true; conn.cancel(); return }
            let b = [UInt8](d)
            let len = Int(b[0]) << 24 | Int(b[1]) << 16 | Int(b[2]) << 8 | Int(b[3])
            guard len > 0, len < 64_000_000 else { wd.stopped = true; conn.cancel(); return }
            self.readExact(conn, len) { hd in
                guard let hd = hd, let h = try? JSONDecoder().decode(WireHeader.self, from: hd) else {
                    wd.stopped = true
                    conn.cancel()
                    return
                }
                wd.touch()
                if h.type == "file", let size = h.fileSize, let name = h.fileName, size >= 0 {
                    self.receiveFile(conn, h, name: name, size: size, wd: wd)
                } else {
                    wd.stopped = true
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

    /// Nome del file parziale: stabile, così un invio interrotto riparte da dove era arrivato.
    private static func partName(_ h: WireHeader) -> String? {
        guard h.resume == true, let x = h.xfer, !x.isEmpty else { return nil }
        let clean = String(x.unicodeScalars.filter { CharacterSet.alphanumerics.contains($0) || $0 == "-" })
        return ".hp-" + String(h.fromId.prefix(8)) + "-" + clean + ".part"
    }

    private func receiveFile(_ conn: NWConnection, _ h: WireHeader, name: String, size: Int64, wd: Watchdog) {
        let fm = FileManager.default
        let folder = receiveFolder
        try? fm.createDirectory(at: folder, withIntermediateDirectories: true)
        let safe = PeerService.sanitize(name)
        let resumable = PeerService.partName(h)
        let tmp = folder.appendingPathComponent(resumable ?? ("." + UUID().uuidString + ".part"))
        var offset: Int64 = 0
        if resumable != nil, let attrs = try? fm.attributesOfItem(atPath: tmp.path),
           let have = (attrs[.size] as? NSNumber)?.int64Value, have <= size {
            offset = have
        } else {
            fm.createFile(atPath: tmp.path, contents: nil)
        }
        guard let fh = try? FileHandle(forWritingTo: tmp) else {
            wd.stopped = true
            conn.cancel()
            return
        }
        fh.truncateFile(atOffset: UInt64(offset))
        fh.seekToEndOfFile()
        let key = resumable ?? UUID().uuidString
        let label = safe + " da " + h.fromName
        let start: () -> Void = {
            self.readBody(conn, fh, remaining: size - offset, total: size, key: key, label: label, wd: wd) { [weak self] ok in
                fh.closeFile()
                wd.stopped = true
                guard let self = self else { return }
                if ok {
                    let dest = PeerService.uniqueURL(folder.appendingPathComponent(safe))
                    do {
                        try fm.moveItem(at: tmp, to: dest)
                    } catch {
                        try? fm.removeItem(at: tmp)
                        DispatchQueue.main.async { self.onProgress?(key, label, 0, 0, true) }
                        conn.cancel()
                        return
                    }
                    DispatchQueue.main.async {
                        self.onProgress?(key, label, 0, 0, true)
                        self.onFile?(h, dest)
                    }
                    self.ack(conn)
                } else {
                    // interrotto: il parziale resta per la ripresa (se il mittente la supporta)
                    if resumable == nil { try? fm.removeItem(at: tmp) }
                    DispatchQueue.main.async { self.onProgress?(key, label, 0, 0, true) }
                    conn.cancel()
                }
            }
        }
        if resumable != nil {
            var o = UInt64(offset)
            var bytes = [UInt8](repeating: 0, count: 8)
            for i in (0..<8).reversed() { bytes[i] = UInt8(o & 0xff); o >>= 8 }
            conn.send(content: Data(bytes), completion: .contentProcessed { err in
                if err != nil { fh.closeFile(); wd.stopped = true; conn.cancel(); return }
                start()
            })
        } else {
            start()
        }
    }

    private func readBody(_ conn: NWConnection, _ fh: FileHandle, remaining: Int64, total: Int64, key: String, label: String,
                          wd: Watchdog, done: @escaping (Bool) -> Void) {
        if remaining <= 0 {
            done(true)
            return
        }
        let maxLen = Int(min(remaining, Int64(PeerService.chunkSize)))
        conn.receive(minimumIncompleteLength: 1, maximumLength: maxLen) { [weak self] data, _, isComplete, error in
            guard let self = self else { done(false); return }
            if let data = data, !data.isEmpty {
                fh.write(data)
                wd.touch()
                let left = remaining - Int64(data.count)
                DispatchQueue.main.async { self.onProgress?(key, label, total - left, total, false) }
                self.readBody(conn, fh, remaining: left, total: total, key: key, label: label, wd: wd, done: done)
                return
            }
            if error != nil || isComplete {
                done(false)
            } else {
                self.readBody(conn, fh, remaining: remaining, total: total, key: key, label: label, wd: wd, done: done)
            }
        }
    }

    /// Toglie i file parziali abbandonati da più di 7 giorni.
    func cleanupParts() {
        let folder = receiveFolder
        q.async {
            let fm = FileManager.default
            guard let items = try? fm.contentsOfDirectory(atPath: folder.path) else { return }
            for i in items where i.hasPrefix(".hp-") && i.hasSuffix(".part") {
                let u = folder.appendingPathComponent(i)
                if let d = (try? fm.attributesOfItem(atPath: u.path))?[.modificationDate] as? Date,
                   Date().timeIntervalSince(d) > 7 * 86400 {
                    try? fm.removeItem(at: u)
                }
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
