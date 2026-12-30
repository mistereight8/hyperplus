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
    /// Letture dei file da mandare: un server lento ferma solo il suo invio, non la ricezione, le conferme e l'interfono.
    private let disk = DispatchQueue(label: "hyperplus.net.disco", qos: .userInitiated, attributes: .concurrent)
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
    var onDiskProblem: ((String) -> Void)?   // spazio insufficiente o errore di scrittura in ricezione

    var receiveFolder: URL {
        get { folderLock.lock(); defer { folderLock.unlock() }; return _receiveFolder }
        set { folderLock.lock(); _receiveFolder = newValue; folderLock.unlock() }
    }

    var onlineIds: Set<String> { return Set(seen.keys).union(stale) }
    /// Colleghi visti dalla ricerca precedente, in attesa di essere ritrovati da quella nuova (punto 51).
    private var stale = Set<String>()

    func isOnline(_ id: String) -> Bool { return seen[id] != nil || stale.contains(id) }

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

    /// Nuova ricerca: i conteggi ripartono da zero (quelli del browser vecchio potevano restare sbilanciati);
    /// chi era in rete resta tale per 10 secondi, poi, se non è ricomparso, risulta fuori rete.
    private func startBrowser() {
        browser?.stop()
        stale.formUnion(seen.keys)
        seen = [:]
        let b = NetServiceBrowser()
        b.delegate = self
        browser = b
        b.searchForServices(ofType: PeerService.serviceType + ".", inDomain: "local.")
        DispatchQueue.main.asyncAfter(deadline: .now() + 10) { [weak self] in
            guard let self = self, self.browser === b else { return }
            let gone = self.stale
            self.stale = []
            for id in gone where self.seen[id] == nil { self.onLost?(id) }
        }
    }

    func netServiceBrowser(_ browser: NetServiceBrowser, didFind service: NetService, moreComing: Bool) {
        guard browser === self.browser else { return }   // callback di una ricerca superata
        let id = service.name
        guard id != myId, !id.isEmpty else { return }
        let n = (seen[id] ?? 0) + 1
        seen[id] = n
        if n == 1 {
            if stale.remove(id) != nil { return }   // già considerato in rete: niente doppio "ritrovato"
            onFound?(id)
        }
    }

    func netServiceBrowser(_ browser: NetServiceBrowser, didRemove service: NetService, moreComing: Bool) {
        guard browser === self.browser else { return }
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
        guard browser === self.browser else { return }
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
            case .waiting(_):
                // attesa passeggera (rete che cambia, nome non ancora risolto): prima della connessione
                // lascia decidere al timeout di 10 secondi; dopo, è una connessione persa
                if started.value { finish(false) }
            case .failed(_):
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
        guard let f = fileURL else {
            transmit(conn, header: header, handle: nil, total: 0, key: key, label: label, wd: wd, finish: finish)
            return
        }
        disk.async {
            var h = header
            let fd = open(f.path, O_RDONLY)
            guard fd >= 0 else { self.q.async { finish(false) }; return }
            guard let attrs = try? FileManager.default.attributesOfItem(atPath: f.path),
                  let size = (attrs[.size] as? NSNumber)?.int64Value else {
                close(fd)
                self.q.async { finish(false) }
                return
            }
            h.fileSize = size
            let mod = (attrs[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0
            h.fmod = mod
            // stesso file, stessa dimensione e stessa data = stesso trasferimento (si può riprendere)
            // la data va al millesimo e c'è anche il numero del file su disco: un parziale di una versione precedente
            // con stessa dimensione e stesso secondo non viene completato con la nuova (punto 25)
            let ino = (attrs[.systemFileNumber] as? NSNumber)?.int64Value ?? 0
            if h.resume == true { h.xfer = (h.xfer ?? key) + "-" + String(size) + "-" + String(Int64(mod * 1000)) + "-" + String(ino) }
            let ready = h
            self.q.async { self.transmit(conn, header: ready, handle: fd, total: size, key: key, label: label, wd: wd, finish: finish) }
        }
    }

    private func transmit(_ conn: NWConnection, header h: WireHeader, handle: Int32?, total: Int64, key: String, label: String,
                          wd: Watchdog, finish: @escaping (Bool) -> Void) {
        guard let head = PeerService.frame(h) else {
            if let fd = handle { close(fd) }
            finish(false)
            return
        }
        let fileHandle = handle
        let fileTotal = total
        let resume = h.resume == true
        conn.send(content: head, completion: .contentProcessed { [weak self] err in
            guard let self = self, err == nil else {
                if let fd = fileHandle { close(fd) }
                finish(false)
                return
            }
            guard let fd = fileHandle else {
                self.awaitAck(conn, finish)
                return
            }
            let body: (Int64) -> Void = { offset in
                self.sendBody(conn, fd, sent: offset, total: fileTotal, key: key, label: label, wd: wd) { ok in
                    close(fd)
                    if ok { self.awaitAck(conn, finish) } else { finish(false) }
                }
            }
            if resume {
                // il ricevente dice da che byte ripartire (0 = da capo)
                self.readExact(conn, 8) { d in
                    guard let d = d else { close(fd); finish(false); return }
                    var off: Int64 = 0
                    for b in d { off = off << 8 | Int64(b) }
                    body(off >= 0 && off <= fileTotal ? off : 0)
                }
            } else {
                body(0)
            }
        })
    }

    private func sendBody(_ conn: NWConnection, _ fd: Int32, sent: Int64, total: Int64, key: String, label: String,
                          wd: Watchdog, done: @escaping (Bool) -> Void) {
        // lettura con pread: un errore (file su disco staccato, permessi) torna come fallimento
        // invece di far chiudere l'app come le vecchie funzioni di FileHandle
        disk.async {
            let read = PeerService.readChunk(fd, at: sent, max: PeerService.chunkSize)
            self.q.async {   // connessione, conferme e chiusura del file restano sulla coda di rete, una lettura per volta
                guard let chunk = read else { done(false); return }
                if chunk.isEmpty { done(sent == total); return }
                conn.send(content: chunk, completion: .contentProcessed { [weak self] err in
                    guard let self = self, err == nil else { done(false); return }
                    wd.touch()
                    let now = sent + Int64(chunk.count)
                    DispatchQueue.main.async { self.onProgress?(key, label, now, total, false) }
                    self.sendBody(conn, fd, sent: now, total: total, key: key, label: label, wd: wd, done: done)
                })
            }
        }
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
                if h.type == "voice" {
                    // voce in diretta (interfono, annunci): la connessione resta aperta finché chi parla non rilascia
                    wd.stopped = true
                    self.receiveVoice(conn, h)
                    return
                }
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

    // MARK: - Voce in diretta
    //
    // Dopo l'intestazione "voice": blocchi [4 byte lunghezza big-endian][8 byte ora di registrazione in ms][PCM 16 bit 16 kHz mono];
    // un blocco di lunghezza 0 chiude. Al massimo 70 secondi, poi la connessione si chiude comunque.

    /// Blocchi di voce in arrivo: dati, oppure nil alla fine (chiusa o caduta). Chiamata sulla coda di rete.
    var onVoice: ((WireHeader, Data?) -> Void)?

    private func receiveVoice(_ conn: NWConnection, _ h: WireHeader) {
        let started = Date()
        func next() {
            readExact(conn, 4) { [weak self] d in
                guard let self = self else { conn.cancel(); return }
                guard let d = d, Date().timeIntervalSince(started) < 70 else { self.onVoice?(h, nil); conn.cancel(); return }
                let b = [UInt8](d)
                let len = Int(b[0]) << 24 | Int(b[1]) << 16 | Int(b[2]) << 8 | Int(b[3])
                if len == 0 { self.onVoice?(h, nil); conn.cancel(); return }
                guard len > 8, len <= 64_000 else { self.onVoice?(h, nil); conn.cancel(); return }
                self.readExact(conn, len) { chunk in
                    guard let chunk = chunk else { self.onVoice?(h, nil); conn.cancel(); return }
                    self.onVoice?(h, chunk)
                    next()
                }
            }
        }
        next()
    }

    /// Canale di voce verso un collega: si apre, si scrivono i blocchi, si chiude. Se il collega non c'è, i blocchi si perdono.
    final class VoiceSender {
        private let conn: NWConnection
        private var closed = false
        private var pending = 0
        private let lock = NSLock()
        fileprivate init(_ conn: NWConnection) { self.conn = conn }

        func send(_ chunk: Data) {
            lock.lock()
            let skip = closed || pending >= 50   // rete lenta: meglio saltare un pezzo che accumulare ritardo
            if !skip { pending += 1 }
            lock.unlock()
            guard !skip else { return }
            var n = UInt32(chunk.count).bigEndian
            var d = Data(bytes: &n, count: 4)
            d.append(chunk)
            conn.send(content: d, completion: .contentProcessed { [weak self] _ in
                guard let self = self else { return }
                self.lock.lock(); self.pending -= 1; self.lock.unlock()
            })
        }

        func close() {
            lock.lock()
            let was = closed
            closed = true
            lock.unlock()
            guard !was else { return }
            conn.send(content: Data([0, 0, 0, 0]), completion: .contentProcessed { [conn] _ in
                conn.cancel()
            })
        }
    }

    func openVoice(to id: String, header: WireHeader) -> VoiceSender? {
        guard let f = PeerService.frame(header) else { return nil }
        let conn = NWConnection(to: endpoint(id), using: PeerService.params())
        conn.stateUpdateHandler = { state in
            if case .failed(_) = state { conn.cancel() }
        }
        conn.start(queue: q)
        conn.send(content: f, completion: .contentProcessed { _ in })
        return VoiceSender(conn)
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
        let label = safe + " da " + h.fromName
        var offset: Int64 = 0
        if resumable != nil, let attrs = try? fm.attributesOfItem(atPath: tmp.path),
           let have = (attrs[.size] as? NSNumber)?.int64Value, have <= size {
            offset = have
        }
        // spazio libero: quanto manca del file più un margine di 200 MB per il sistema
        if let free = PeerService.freeSpace(folder), free < (size - offset) + 200_000_000 {
            wd.stopped = true
            conn.cancel()
            let msg = "Spazio su disco insufficiente per ricevere " + label + " ("
                + ByteCountFormatter.string(fromByteCount: size - offset, countStyle: .file)
                + "). Libera spazio: l'invio riprenderà da solo."
            DispatchQueue.main.async { self.onDiskProblem?(msg) }
            return
        }
        let fd = open(tmp.path, O_WRONLY | O_CREAT, 0o644)
        guard fd >= 0, ftruncate(fd, off_t(offset)) == 0, lseek(fd, off_t(offset), SEEK_SET) >= 0 else {
            if fd >= 0 { close(fd) }
            wd.stopped = true
            conn.cancel()
            DispatchQueue.main.async { self.onDiskProblem?("Impossibile scrivere nella cartella dei file ricevuti (" + folder.path + ").") }
            return
        }
        let key = resumable ?? UUID().uuidString
        let writeFailed = Flag()
        let start: () -> Void = {
            self.readBody(conn, fd, remaining: size - offset, total: size, key: key, label: label, wd: wd,
                          writeFailed: writeFailed) { [weak self] ok in
                close(fd)
                wd.stopped = true
                guard let self = self else { return }
                if writeFailed.value {
                    let msg = "Errore di scrittura ricevendo " + label + " (disco pieno?). L'invio riprenderà da solo."
                    DispatchQueue.main.async { self.onDiskProblem?(msg) }
                }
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
                if err != nil { close(fd); wd.stopped = true; conn.cancel(); return }
                start()
            })
        } else {
            start()
        }
    }

    private func readBody(_ conn: NWConnection, _ fd: Int32, remaining: Int64, total: Int64, key: String, label: String,
                          wd: Watchdog, writeFailed: Flag, done: @escaping (Bool) -> Void) {
        if remaining <= 0 {
            done(true)
            return
        }
        let maxLen = Int(min(remaining, Int64(PeerService.chunkSize)))
        conn.receive(minimumIncompleteLength: 1, maximumLength: maxLen) { [weak self] data, _, isComplete, error in
            guard let self = self else { done(false); return }
            if let data = data, !data.isEmpty {
                // write POSIX: con disco pieno torna un errore invece di far chiudere l'app
                guard PeerService.writeAll(fd, data) else {
                    writeFailed.value = true
                    done(false)
                    return
                }
                wd.touch()
                let left = remaining - Int64(data.count)
                DispatchQueue.main.async { self.onProgress?(key, label, total - left, total, false) }
                self.readBody(conn, fd, remaining: left, total: total, key: key, label: label, wd: wd,
                              writeFailed: writeFailed, done: done)
                return
            }
            if error != nil || isComplete {
                done(false)
            } else {
                self.readBody(conn, fd, remaining: remaining, total: total, key: key, label: label, wd: wd,
                              writeFailed: writeFailed, done: done)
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

    // MARK: - Lettura e scrittura su disco (POSIX: gli errori tornano come valori, non chiudono l'app)

    /// Legge fino a `max` byte dalla posizione `offset`. nil = errore di lettura; vuoto = fine del file.
    static func readChunk(_ fd: Int32, at offset: Int64, max: Int) -> Data? {
        var d = Data(count: max)
        let got = d.withUnsafeMutableBytes { (raw: UnsafeMutableRawBufferPointer) -> Int in
            guard let base = raw.baseAddress else { return 0 }
            var n = 0
            while n < max {
                let r = pread(fd, base + n, max - n, off_t(offset) + off_t(n))
                if r < 0 {
                    if errno == EINTR { continue }
                    return -1
                }
                if r == 0 { break }
                n += r
            }
            return n
        }
        if got < 0 { return nil }
        d.count = got
        return d
    }

    /// Scrive tutto il blocco. false = errore (es. disco pieno).
    static func writeAll(_ fd: Int32, _ data: Data) -> Bool {
        return data.withUnsafeBytes { (raw: UnsafeRawBufferPointer) -> Bool in
            guard let base = raw.baseAddress else { return true }
            var n = 0
            while n < raw.count {
                let r = write(fd, base + n, raw.count - n)
                if r < 0 {
                    if errno == EINTR { continue }
                    return false
                }
                n += r
            }
            return true
        }
    }

    /// Spazio libero sul volume della cartella (nil se non si riesce a leggerlo: in quel caso non si blocca).
    static func freeSpace(_ folder: URL) -> Int64? {
        guard let v = try? folder.resourceValues(forKeys: [.volumeAvailableCapacityKey]).volumeAvailableCapacity else {
            return nil
        }
        return Int64(v)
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
