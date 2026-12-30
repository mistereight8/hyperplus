import Cocoa
import Security
import CommonCrypto

/// Hyper+ Connect: collegamento facoltativo al Hub sul NAS, solo per i telefoni.
/// Tra Mac non passa niente di qui: messaggi e file restano diretti. Se il Hub non risponde, Hyper+ lavora come sempre.
/// Al Hub vanno solo i testi delle conversazioni in cui qualcuno ha un telefono collegato e, degli allegati, nome e
/// dimensione; il file sale solo se un telefono lo chiede.
final class Connect: NSObject, URLSessionDelegate {
    static let shared = Connect()

    // MARK: - Impostazioni

    private let ud = UserDefaults.standard
    private let kEnabled = "hp.connect.enabled", kDevice = "hp.connect.device", kCursor = "hp.connect.cursor", kURL = "hp.connect.url"
    private static let keyTag = "it.signorottoandpartners.hyperplus.connect.key".data(using: .utf8)!
    /// Chiave nuova (dalla 2.1.159): etichetta propria e chiave pubblica ricordata, così il Mac non dipende da una
    /// lettura del portachiavi che su alcuni Mojave fallisce in silenzio o resta in attesa di una conferma.
    private static let keyTag2 = "it.signorottoandpartners.hyperplus.connect.key2".data(using: .utf8)!
    private let kPub = "hp.connect.pub"

    var enabled: Bool {
        get { return ud.object(forKey: kEnabled) as? Bool ?? true }
        set { ud.set(newValue, forKey: kEnabled); newValue ? start() : stop() }
    }
    var base: String { return ud.string(forKey: kURL) ?? "https://connect.serverdos.synology.me" }
    private(set) var deviceId: String? {
        get { return ud.string(forKey: kDevice) }
        set { ud.set(newValue, forKey: kDevice) }
    }
    private var cursor: Int64 {
        get { return (ud.object(forKey: kCursor) as? NSNumber)?.int64Value ?? 0 }
        set { ud.set(NSNumber(value: newValue), forKey: kCursor) }
    }

    /// Stato leggibile per il menu.
    private(set) var status = "spento"
    /// Persone che hanno almeno un telefono collegato (dal Hub).
    private(set) var phones = Set<String>()
    private(set) var maxFile: Int64 = 200 << 20

    var linked: Bool { return deviceId != nil }

    // MARK: - Rete

    private lazy var session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 45
        c.timeoutIntervalForResource = 3600
        c.httpMaximumConnectionsPerHost = 4
        c.requestCachePolicy = .reloadIgnoringLocalCacheData
        return URLSession(configuration: c, delegate: self, delegateQueue: nil)
    }()
    private let q = DispatchQueue(label: "hp.connect")
    private var running = false
    private var generation = 0
    private var backoff: TimeInterval = 5
    private var phonesTimer: Timer?

    /// Identità del Mac, letta sul thread principale (le impostazioni di Hyper+ non si leggono dalla coda di rete).
    private var me = (id: "", name: "", host: "Mac")

    private func captureIdentity() {
        let core = AppCore.shared
        me = (core.myId, core.myName, Host.current().localizedName ?? "Mac")
    }

    func start() {
        guard enabled else { status = "spento"; return }
        if status == "spento" { status = "avvio…" }
        captureIdentity()
        _ = key   // la chiave si crea qui, sul thread principale, prima di usarla dalla coda di rete
        q.async {
            guard !self.running else { return }
            self.running = true
            self.generation += 1
            let g = self.generation
            if self.deviceId == nil { self.enrollLoop(g) } else { self.inboxLoop(g) }
        }
        DispatchQueue.main.async {
            self.phonesTimer?.invalidate()
            self.resumeFiles()
            self.phonesTimer = Timer.scheduledTimer(withTimeInterval: 300, repeats: true) { [weak self] _ in self?.refreshPhones() }
        }
    }

    func stop() {
        q.async { self.running = false; self.generation += 1 }
        DispatchQueue.main.async { self.phonesTimer?.invalidate(); self.phonesTimer = nil }
        status = "spento"
    }

    // MARK: - Chiave del Mac (portachiavi, non esportabile)

    private var cachedKey: SecKey?
    private var keyProblem = ""
    private var key: SecKey? {
        if cachedKey == nil { cachedKey = loadOrCreateKey() }
        return cachedKey
    }

    private static func findKey(_ tag: Data) -> SecKey? {
        let query: [String: Any] = [kSecClass as String: kSecClassKey, kSecAttrApplicationTag as String: tag,
                                    kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom,
                                    kSecAttrKeyClass as String: kSecAttrKeyClassPrivate, kSecReturnRef as String: true]
        var ref: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &ref) == errSecSuccess, let r = ref, CFGetTypeID(r) == SecKeyGetTypeID() else { return nil }
        return (r as! SecKey)
    }

    static func rawPublic(_ k: SecKey) -> Data? {
        guard let pub = SecKeyCopyPublicKey(k), let d = SecKeyCopyExternalRepresentation(pub, nil) as Data?,
              d.count == 65, d.first == 4 else { return nil }
        return d
    }

    private func loadOrCreateKey() -> SecKey? {
        // un Mac già associato resta sulla sua chiave di prima
        if deviceId != nil, ud.data(forKey: kPub) == nil, let old = Connect.findKey(Connect.keyTag) { return old }
        if let k = Connect.findKey(Connect.keyTag2) {
            if ud.data(forKey: kPub) == nil, let p = Connect.rawPublic(k) { ud.set(p, forKey: kPub) }
            return k
        }
        let attrs: [String: Any] = [
            kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom, kSecAttrKeySizeInBits as String: 256,
            kSecAttrLabel as String: "Hyper+ Connect",
            kSecPrivateKeyAttrs as String: [kSecAttrIsPermanent as String: true, kSecAttrApplicationTag as String: Connect.keyTag2,
                                            kSecAttrLabel as String: "Hyper+ Connect", kSecAttrIsExtractable as String: false],
        ]
        var err: Unmanaged<CFError>?
        guard let k = SecKeyCreateRandomKey(attrs as CFDictionary, &err) else {
            keyProblem = (err?.takeRetainedValue()).map { CFErrorGetCode($0) }.map { "chiave non creata (errore \($0))" } ?? "chiave non creata"
            return nil
        }
        if let p = Connect.rawPublic(k) { ud.set(p, forKey: kPub) }
        return k
    }

    /// Chiave pubblica del Mac (65 byte): quella ricordata, altrimenti letta dalla chiave.
    private var publicRaw: Data? {
        if let k = key, let p = Connect.rawPublic(k) { return p }
        if Connect.findKey(Connect.keyTag2) != nil, let saved = ud.data(forKey: kPub), saved.count == 65 { return saved }
        return nil
    }

    /// Impronta della chiave (le stesse 12 lettere che mostrano Hub e telefono).
    static func fingerprint(_ raw: Data) -> String {
        return b64u(sha256(raw).prefix(9))
    }

    // MARK: - Utilità

    static func sha256(_ d: Data) -> Data {
        var out = [UInt8](repeating: 0, count: Int(CC_SHA256_DIGEST_LENGTH))
        d.withUnsafeBytes { p in _ = CC_SHA256(p.baseAddress, CC_LONG(d.count), &out) }
        return Data(out)
    }

    static func sha256(file url: URL) -> Data? {
        let fd = open(url.path, O_RDONLY)   // non FileHandle: un disco che cade durante la lettura chiudeva l'app
        guard fd >= 0 else { return nil }
        defer { close(fd) }
        var ctx = CC_SHA256_CTX(), at: Int64 = 0
        CC_SHA256_Init(&ctx)
        while true {
            guard let chunk = PeerService.readChunk(fd, at: at, max: 1 << 20) else { return nil }
            if chunk.isEmpty { break }
            chunk.withUnsafeBytes { p in _ = CC_SHA256_Update(&ctx, p.baseAddress, CC_LONG(chunk.count)) }
            at += Int64(chunk.count)
        }
        var out = [UInt8](repeating: 0, count: Int(CC_SHA256_DIGEST_LENGTH))
        CC_SHA256_Final(&out, &ctx)
        return Data(out)
    }

    static func hex(_ d: Data) -> String { return d.map { String(format: "%02x", $0) }.joined() }

    static func b64u(_ d: Data) -> String {
        return d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }

    /// Codifica di un valore nella query, identica tra firma e richiesta.
    static func qv(_ s: String) -> String {
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-._~")
        return s.addingPercentEncoding(withAllowedCharacters: allowed) ?? s
    }

    private func randomNonce() -> String {
        var b = [UInt8](repeating: 0, count: 16)
        _ = SecRandomCopyBytes(kSecRandomDefault, b.count, &b)
        return Connect.b64u(Data(b))
    }

    /// Richiesta firmata. pathQuery è esattamente ciò che va dopo l'host (percorso e query già codificati).
    private func request(_ method: String, _ pathQuery: String, bodyHash: String, contentType: String? = nil) -> URLRequest? {
        guard let dev = deviceId, let k = key, let url = URL(string: base + pathQuery) else { return nil }
        let ts = String(Int64(Date().timeIntervalSince1970 * 1000))
        let nonce = randomNonce()
        let canon = ["HP1", method, pathQuery, ts, nonce, bodyHash].joined(separator: "\n")
        var err: Unmanaged<CFError>?
        guard let sig = SecKeyCreateSignature(k, .ecdsaSignatureMessageX962SHA256, Data(canon.utf8) as CFData, &err) as Data? else { return nil }
        var r = URLRequest(url: url)
        r.httpMethod = method
        r.setValue(dev, forHTTPHeaderField: "X-HP-Device")
        r.setValue(ts, forHTTPHeaderField: "X-HP-Time")
        r.setValue(nonce, forHTTPHeaderField: "X-HP-Nonce")
        r.setValue(bodyHash, forHTTPHeaderField: "X-HP-Body")
        r.setValue(Connect.b64u(sig), forHTTPHeaderField: "X-HP-Sig")
        if let ct = contentType { r.setValue(ct, forHTTPHeaderField: "Content-Type") }
        return r
    }

    /// Chiamata JSON firmata; il completamento arriva sulla coda di Connect.
    private func call(_ method: String, _ pathQuery: String, _ body: [String: Any]? = nil, timeout: TimeInterval = 45,
                      done: @escaping (Int, [String: Any]) -> Void) {
        let data = body.flatMap { try? JSONSerialization.data(withJSONObject: $0) } ?? Data()
        guard var r = request(method, pathQuery, bodyHash: Connect.hex(Connect.sha256(data)),
                              contentType: body == nil ? nil : "application/json") else { q.async { done(0, [:]) }; return }
        r.timeoutInterval = timeout
        if body != nil { r.httpBody = data }
        session.dataTask(with: r) { [weak self] d, resp, _ in
            let st = (resp as? HTTPURLResponse)?.statusCode ?? 0
            let js = d.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
            self?.q.async {
                if st == 401, let e = js["error"] as? String, e.contains("sconosciuto") || e.contains("revocato") {
                    self?.forgetDevice("Il Hub non riconosce più questo Mac.")
                }
                done(st, js)
            }
        }.resume()
    }

    private func forgetDevice(_ why: String) {
        deviceId = nil
        cursor = 0
        status = why
        running = false
        generation += 1
    }

    // MARK: - Associazione del Mac (automatica quando l'amministratore apre la finestra sul NAS)

    private func enrollLoop(_ g: Int) {
        guard running, g == generation else { return }
        guard let pub = publicRaw else {
            status = key == nil ? (keyProblem.isEmpty ? "chiave del Mac non disponibile" : keyProblem)
                                : "chiave del Mac non leggibile (portachiavi)"
            q.asyncAfter(deadline: .now() + 60) { self.enrollLoop(g) }
            return
        }
        status = "in attesa di associazione"
        let id = me
        guard !id.id.isEmpty else { status = "manca il nome di questo Mac in Hyper+"; return }
        var r = URLRequest(url: URL(string: base + "/v1/pair/claim")!)
        r.httpMethod = "POST"
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.httpBody = try? JSONSerialization.data(withJSONObject: ["code": pendingCode ?? "", "pub": Connect.b64u(pub),
                                                                  "name": id.host, "person": id.id, "personName": id.name])
        pendingCode = nil
        session.dataTask(with: r) { [weak self] d, resp, _ in
            guard let self = self else { return }
            let st = (resp as? HTTPURLResponse)?.statusCode ?? 0
            let js = d.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
            self.q.async {
                guard st == 200, let pid = js["pairId"] as? String,
                      let u = URL(string: self.base + "/v1/pair/status?id=" + Connect.qv(pid)) else {
                    if st == 409 { self.status = "serve un codice dal NAS (persona già associata)" }
                    else if st == 0 { self.status = "Hub non raggiungibile" }
                    else { self.status = "in attesa della finestra sul NAS (risposta \(st))" }
                    self.q.asyncAfter(deadline: .now() + 120) { self.enrollLoop(g) }
                    return
                }
                self.session.dataTask(with: u) { d2, _, _ in
                    let s = d2.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
                    self.q.async {
                        if s["state"] as? String == "done", let dev = s["device"] as? String {
                            self.deviceId = dev
                            self.cursor = 0
                            self.status = "collegato"
                            self.refreshPhones()
                            self.inboxLoop(g)
                        } else {
                            self.q.asyncAfter(deadline: .now() + 120) { self.enrollLoop(g) }
                        }
                    }
                }.resume()
            }
        }.resume()
    }

    /// Codice dal NAS (hubd enroll-mac) per un Mac che sostituisce quello di prima della stessa persona.
    private var pendingCode: String?
    func enroll(code: String) {
        captureIdentity()
        q.async {
            self.pendingCode = code
            self.running = true
            self.generation += 1
            self.enrollLoop(self.generation)
        }
    }

    // MARK: - Coda in arrivo (long-poll)

    private func inboxLoop(_ g: Int) {
        guard running, g == generation, deviceId != nil else { return }
        call("GET", "/v1/mac/inbox?after=\(cursor)&wait=25&asks=1", timeout: 60) { [weak self] st, js in
            guard let self = self, self.running, g == self.generation else { return }
            if st == 200, let evs = js["events"] as? [[String: Any]] {
                self.status = "collegato"
                self.backoff = 5
                let next = (evs.last?["cursor"] as? NSNumber)?.int64Value
                let qs = js["asks"] as? [[String: Any]] ?? []
                // il cursore avanza dopo: chiudendo l'app a metà, il NAS rimanda gli eventi (testi e file si riconoscono dall'id)
                DispatchQueue.main.async {
                    evs.forEach { self.handle($0) }
                    qs.forEach { self.question($0) }
                    self.q.async {
                        guard self.running, g == self.generation else { return }
                        if let c = next { self.cursor = c }
                        self.inboxLoop(g)
                    }
                }
            } else {
                self.status = st == 0 ? "Hub non raggiungibile" : "errore del Hub (\(st))"
                self.q.asyncAfter(deadline: .now() + self.backoff) { self.inboxLoop(g) }
                self.backoff = min(self.backoff * 2, 120)
            }
        }
    }

    // MARK: - Domande del proprio telefono

    private func question(_ q: [String: Any]) {
        guard let id = q["id"] as? String, let op = q["op"] as? String else { return }
        ConnectDati.answer(op, q["args"] as? [String: Any] ?? [:]) { [weak self] out in
            self?.q.async { self?.call("POST", "/v1/mac/answer", ["id": id, "body": out]) { _, _ in } }
        }
    }

    /// Una scadenza avvisata su questo Mac arriva anche ai telefoni della stessa persona. Il Hub non la conserva.
    func pushAvviso(title: String, body: String, view: String) {
        guard enabled, linked else { return }
        let b: [String: Any] = ["id": UUID().uuidString.lowercased(), "title": title, "body": body, "view": view]
        q.async { self.sendAvviso(b, attempt: 0) }
    }

    private func sendAvviso(_ b: [String: Any], attempt: Int) {
        call("POST", "/v1/mac/notify", b) { [weak self] st, _ in
            guard let self = self else { return }
            if st == 0 || st >= 500, attempt < 5 {
                self.q.asyncAfter(deadline: .now() + Double(60 * (attempt + 1))) { self.sendAvviso(b, attempt: attempt + 1) }
            }
        }
    }

    // MARK: - Eventi (sul thread principale)

    private func handle(_ e: [String: Any]) {
        switch e["type"] as? String {
        case "pair":
            // la finestra di conferma aspetta una persona: gli altri eventi non devono aspettare lei
            if let p = e["pair"] as? [String: Any] { DispatchQueue.main.async { self.confirmPhone(p) } }
        case "message":
            if let m = e["message"] as? [String: Any] { incoming(m) }
        case "read":
            if let conv = e["conv"] as? String, let ids = e["ids"] as? [String], let by = e["by"] as? String {
                AppCore.shared.connectRead(conv: conv, ids: ids, by: by)
            }
        case "fileRequest":
            (e["ids"] as? [String] ?? []).forEach { uploadRequested($0) }
        default:
            break
        }
    }

    private func incoming(_ m: [String: Any]) {
        guard let id = m["id"] as? String, let conv = m["conv"] as? String, let from = m["from"] as? String else { return }
        let name = m["fromName"] as? String ?? ""
        let date = Date(timeIntervalSince1970: ((m["date"] as? NSNumber)?.doubleValue ?? Date().timeIntervalSince1970 * 1000) / 1000)
        let kind = m["kind"] as? String ?? "text"
        if kind == "file", let f = m["file"] as? [String: Any], let fname = f["name"] as? String {
            // finché il file non è arrivato davvero la richiesta resta scritta: un riavvio o una caduta di rete non lo perdono
            var wait = ud.dictionary(forKey: kWaiting) ?? [:]
            wait[id] = ["conv": conv, "from": from, "name": name, "date": date.timeIntervalSince1970, "file": fname]
            ud.set(wait, forKey: kWaiting)
            fetchFile(id, attempt: 0)
            return
        }
        if kind == "ring" {
            DispatchQueue.main.async {
                AppCore.shared.connectIncomingRing(id: id, conv: conv, from: from, fromName: name, date: date)
            }
            return
        }
        if kind == "update" {
            guard let op = m["op"] as? String, let ref = m["ref"] as? String else { return }
            AppCore.shared.connectIncomingUpdate(conv: conv, from: from, fromName: name, op: op, ref: ref,
                                                 text: m["text"] as? String, on: m["on"] as? Bool ?? false)
            return
        }
        if kind == "knock", from != AppCore.shared.myId {
            AppCore.shared.connectIncomingKnock(conv: conv, from: from, fromName: name, date: date)
            return
        }
        let text: String
        switch kind {
        case "ring": text = "📞 Chiamata dal telefono"
        case "knock": text = "✊ Ha bussato dal telefono"
        default: text = m["text"] as? String ?? ""
        }
        AppCore.shared.connectIncomingText(id: id, conv: conv, from: from, fromName: name, date: date, text: text,
                                           quote: m["quote"] as? String, quoteOf: m["quoteOf"] as? String)
    }

    private let kWaiting = "hp.connect.waiting"

    /// File rimasti da scaricare (Mac chiuso o rete caduta a metà): si riprendono all'avvio.
    private func resumeFiles() {
        for id in (ud.dictionary(forKey: kWaiting) ?? [:]).keys { fetchFile(id, attempt: 0) }
        Sopralluoghi.resume()
    }

    private var fetching = Set<String>()
    private func fetchFile(_ id: String, attempt: Int) {
        guard linked, !fetching.contains(id), let w = ud.dictionary(forKey: kWaiting)?[id] as? [String: Any], let conv = w["conv"] as? String, let from = w["from"] as? String,
              let file = w["file"] as? String else { return }
        let mine = conv.hasPrefix("m:") && from == AppCore.shared.myId
        let site = mine ? Sopralluoghi.split(file) : nil, print = mine && file.hasPrefix(StampaDalTelefono.prefix)
        let shown = print ? String(file.dropFirst(StampaDalTelefono.prefix.count)) : file
        fetching.insert(id)
        download(id: id, name: shown, keepIn: site == nil ? nil : FileManager.default.temporaryDirectory) { [weak self] url, gone in
            guard let self = self else { return }
            self.fetching.remove(id)
            guard let url = url else {
                if gone { self.forgetFile(id); return }   // non c'è più sul NAS: inutile insistere
                if attempt < 10 { DispatchQueue.main.asyncAfter(deadline: .now() + Double(min(600, 15 << attempt))) { self.fetchFile(id, attempt: attempt + 1) } }
                return
            }
            if let (sid, name) = site {
                if Sopralluoghi.arrived(id: sid, name: name, tmp: url) { self.forgetFile(id) }
                return
            }
            self.forgetFile(id)
            if print, PrintPlusLink.canPrint(url.path) { StampaDalTelefono.arrived(url); return }
            AppCore.shared.connectIncomingFile(id: id, conv: conv, from: from, fromName: w["name"] as? String ?? "",
                                               date: Date(timeIntervalSince1970: w["date"] as? Double ?? Date().timeIntervalSince1970), url: url)
        }
    }

    private func forgetFile(_ id: String) {
        var w = ud.dictionary(forKey: kWaiting) ?? [:]
        w.removeValue(forKey: id)
        ud.set(w, forKey: kWaiting)
    }

    // MARK: - Verso il Hub

    /// Conversazione del Hub per una conversazione di Hyper+.
    func hubConv(_ c: ConvRef) -> String {
        let me = AppCore.shared.myId
        switch c.kind {
        case .all: return "all"
        case .group: return "g:" + c.id
        case .direct: return "d:" + [me, c.id].sorted().joined(separator: "|")
        }
    }

    /// Ha senso mandare al Hub? Solo se nella conversazione qualcuno (anche io) ha un telefono collegato.
    private func wanted(_ c: ConvRef) -> Bool {
        guard enabled, linked, !phones.isEmpty else { return false }
        let core = AppCore.shared
        switch c.kind {
        case .all: return true
        case .group: return phones.contains(core.myId) || !phones.isDisjoint(with: core.store.groups[c.id]?.members ?? [])
        case .direct: return phones.contains(core.myId) || phones.contains(c.id)
        }
    }

    /// Qualcun altro della conversazione ha un telefono collegato (una chiamata gli arriva anche lì)?
    func phoneReachable(_ c: ConvRef) -> Bool {
        guard enabled, linked else { return false }
        let core = AppCore.shared
        switch c.kind {
        case .all: return !phones.subtracting([core.myId]).isEmpty
        case .group: return !phones.intersection(core.store.groups[c.id]?.members ?? []).subtracting([core.myId]).isEmpty
        case .direct: return phones.contains(c.id)
        }
    }

    func forward(_ c: ConvRef, id: String, kind: String, text: String? = nil, fileName: String? = nil, fileSize: Int64? = nil, date: Date,
                 replyTo: String? = nil, quote: String? = nil, quoteOf: String? = nil) {
        guard wanted(c) else { return }
        let core = AppCore.shared
        var body: [String: Any] = ["id": id, "conv": hubConv(c), "fromName": core.myName, "kind": kind,
                                   "date": Int64(date.timeIntervalSince1970 * 1000)]
        if let t = text { body["text"] = t }
        if let n = fileName { body["file"] = ["name": n, "size": fileSize ?? 0] }
        if let r = replyTo { body["replyTo"] = r }
        if let q = quote, let qo = quoteOf { body["quote"] = String(q.prefix(300)); body["quoteOf"] = qo }
        if c.kind == .group, let g = core.store.groups[c.id] {
            body["members"] = g.members
            body["convName"] = g.name
        }
        q.async { self.send(body, attempt: 0) }
    }

    /// Modifica, eliminazione, reazione, fissato, "Ricevuto" su un messaggio: arriva anche ai telefoni.
    func forwardUpdate(_ c: ConvRef, op: String, ref: String, text: String? = nil, on: Bool = false) {
        guard wanted(c) else { return }
        var body: [String: Any] = ["id": UUID().uuidString, "conv": hubConv(c), "fromName": AppCore.shared.myName, "kind": "update",
                                   "op": op, "ref": ref, "on": on, "date": Int64(Date().timeIntervalSince1970 * 1000)]
        if let t = text { body["text"] = t }
        if c.kind == .group, let g = AppCore.shared.store.groups[c.id] {
            body["members"] = g.members
            body["convName"] = g.name
        }
        q.async { self.send(body, attempt: 0) }
    }

    /// Invio in secondo piano con pochi tentativi: non blocca mai la consegna tra Mac.
    private func send(_ body: [String: Any], attempt: Int) {
        call("POST", "/v1/mac/forward", body) { [weak self] st, _ in
            guard let self = self else { return }
            if st == 0 || st >= 500, attempt < 5 {
                self.q.asyncAfter(deadline: .now() + Double(30 * (attempt + 1))) { self.send(body, attempt: attempt + 1) }
            }
        }
    }

    /// Letti sul Mac: il telefono non li conta più come nuovi.
    func macRead(_ ids: [String]) {
        guard enabled, linked, phones.contains(AppCore.shared.myId), !ids.isEmpty else { return }
        call("POST", "/v1/mac/read", ["ids": Array(ids.suffix(500))]) { _, _ in }
    }

    func refreshPhones() {
        guard linked else { return }
        call("GET", "/v1/mac/phones") { [weak self] st, js in
            guard st == 200 else { return }
            let p = Set(js["persons"] as? [String] ?? [])
            let mf = (js["maxFile"] as? NSNumber)?.int64Value
            DispatchQueue.main.async {
                self?.phones = p
                if let mf = mf { self?.maxFile = mf }
            }
        }
    }

    // MARK: - Allegati

    /// Un telefono ha chiesto un allegato mandato da questo Mac: si carica quel solo file.
    private func uploadRequested(_ id: String) {
        guard let path = AppCore.shared.connectFilePath(id) else { return }
        let url = URL(fileURLWithPath: path)
        let size = ((try? FileManager.default.attributesOfItem(atPath: path))?[.size] as? NSNumber)?.int64Value ?? 0
        guard size <= maxFile else { return }
        q.async {
            guard let sum = Connect.sha256(file: url),
                  let r = self.request("PUT", "/v1/mac/file?id=" + Connect.qv(id), bodyHash: Connect.hex(sum),
                                       contentType: "application/octet-stream") else { return }
            self.session.uploadTask(with: r, fromFile: url) { _, _, _ in }.resume()
        }
    }

    /// Foto o allegato arrivato da un telefono: si scarica nella cartella dei ricevuti (o in `keepIn`).
    /// Secondo valore: vero se sul NAS il file non c'è più.
    private func download(id: String, name: String, keepIn: URL?, done: @escaping (URL?, Bool) -> Void) {
        let receive = AppCore.shared.store.settings.receiveFolder
        func end(_ u: URL?, _ gone: Bool) { DispatchQueue.main.async { done(u, gone) } }
        q.async {
            guard let r = self.request("GET", "/v1/file?id=" + Connect.qv(id), bodyHash: Connect.hex(Connect.sha256(Data()))) else { return end(nil, false) }
            self.session.downloadTask(with: r) { tmp, resp, _ in
                let st = (resp as? HTTPURLResponse)?.statusCode ?? 0
                guard st == 200, let tmp = tmp else { return end(nil, [202, 403, 404, 410].contains(st)) }
                // contenuto diverso da quello mandato (scaricamento a metà): si riprova
                let head = (resp as? HTTPURLResponse)?.allHeaderFields.first { ("\($0.key)").lowercased() == "x-hp-sha256" }
                if let want = head?.value as? String, let got = Connect.sha256(file: tmp), Connect.hex(got) != want.lowercased() { return end(nil, false) }
                let safe = Sopralluoghi.clean(name, 200)
                let folder = keepIn ?? URL(fileURLWithPath: receive, isDirectory: true).appendingPathComponent("Dal telefono", isDirectory: true)
                try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let dest = keepIn == nil ? PeerService.uniqueURL(folder.appendingPathComponent(safe.isEmpty ? "Foto" : safe)) : folder.appendingPathComponent("hp-" + UUID().uuidString)
                do {
                    try FileManager.default.moveItem(at: tmp, to: dest)
                    end(dest, false)
                } catch { end(nil, false) }
            }.resume()
        }
    }

    // MARK: - Telefoni (interfaccia)

    /// "Collega un telefono": codice di 6 cifre valido 2 minuti; la conferma arriva come evento "pair".
    func startPhonePairing() {
        guard linked else {
            AppCore.shared.alert("Questo Mac non è ancora collegato al Hub di Connect.\n\nStato: " + status
                                 + "\n\nIn studio il collegamento è automatico quando l'amministratore lo apre sul NAS.")
            return
        }
        call("POST", "/v1/pair/start", [:]) { st, js in
            DispatchQueue.main.async {
                guard st == 200, let code = js["code"] as? String else {
                    AppCore.shared.alert(st == 0 ? "Hub non raggiungibile: serve la rete dello studio." : "Il Hub non ha dato un codice (\(st)).")
                    return
                }
                let spaced = String(code.prefix(3)) + " " + String(code.suffix(3))
                let a = NSAlert()
                a.messageText = "Collega un telefono"
                a.informativeText = "Sul telefono, nel Wi-Fi dello studio, apri\nconnect.serverdos.synology.me\n\n"
                    + "aggiungi Hyper+ alla schermata Home e inserisci il codice:\n\n" + spaced
                    + "\n\nIl codice vale 2 minuti. Poi qui ti chiederò di confermare il telefono."
                a.addButton(withTitle: "OK")
                NSApp.activate(ignoringOtherApps: true)
                a.runModal()
            }
        }
    }

    private func confirmPhone(_ p: [String: Any]) {
        guard let pid = p["id"] as? String else { return }
        let a = NSAlert()
        a.messageText = "Collegare questo telefono?"
        a.informativeText = "Dispositivo: " + (p["deviceName"] as? String ?? "telefono") + "\nImpronta: "
            + (p["fingerprint"] as? String ?? "?") + "\n\nControlla che sul telefono compaia la stessa impronta. "
            + "Se non hai appena chiesto un codice, rifiuta."
        a.addButton(withTitle: "Collega")
        a.addButton(withTitle: "Rifiuta")
        NSApp.activate(ignoringOtherApps: true)
        let ok = a.runModal() == .alertFirstButtonReturn
        call("POST", "/v1/pair/decide", ["pairId": pid, "accept": ok]) { [weak self] st, _ in
            if ok, st == 200 { self?.refreshPhones() }
            if st != 200 { DispatchQueue.main.async { AppCore.shared.alert("Conferma non riuscita: la richiesta può essere scaduta (2 minuti).") } }
        }
    }

    func showPhones() {
        guard linked else { startPhonePairing(); return }
        call("GET", "/v1/devices") { [weak self] st, js in
            DispatchQueue.main.async {
                guard let self = self else { return }
                let list = (js["devices"] as? [[String: Any]] ?? []).filter { $0["kind"] as? String == "phone" }
                let a = NSAlert()
                a.messageText = "Telefoni collegati"
                if st != 200 {
                    a.informativeText = "Hub non raggiungibile: serve la rete dello studio."
                    a.addButton(withTitle: "OK")
                    a.runModal()
                    return
                }
                let fmt = DateFormatter()
                fmt.dateStyle = .short
                fmt.timeStyle = .short
                fmt.locale = Locale(identifier: "it_IT")
                a.informativeText = list.isEmpty ? "Nessun telefono collegato." : list.map {
                    let seen = ($0["lastSeen"] as? NSNumber).map { fmt.string(from: Date(timeIntervalSince1970: $0.doubleValue / 1000)) } ?? "mai"
                    return "• " + ($0["name"] as? String ?? "telefono") + " — impronta " + ($0["fingerprint"] as? String ?? "")
                        + " — ultimo accesso " + seen + (($0["push"] as? Bool) == true ? "" : " — notifiche spente")
                }.joined(separator: "\n")
                let pop = NSPopUpButton(frame: NSRect(x: 0, y: 0, width: 300, height: 26))
                list.forEach { pop.addItem(withTitle: ($0["name"] as? String ?? "telefono") + " · " + ($0["fingerprint"] as? String ?? "")) }
                a.addButton(withTitle: "Chiudi")
                if !list.isEmpty {
                    a.accessoryView = pop
                    a.addButton(withTitle: "Scollega il telefono scelto")
                }
                a.addButton(withTitle: "Collega un altro telefono…")
                NSApp.activate(ignoringOtherApps: true)
                let r = a.runModal()
                if !list.isEmpty && r == .alertSecondButtonReturn, let dev = list[pop.indexOfSelectedItem]["id"] as? String {
                    self.call("POST", "/v1/device/revoke", ["device": dev]) { st, _ in
                        DispatchQueue.main.async {
                            AppCore.shared.alert(st == 200 ? "Telefono scollegato." : "Non riuscito (\(st)).")
                            self.refreshPhones()
                        }
                    }
                } else if (list.isEmpty && r == .alertSecondButtonReturn) || r == .alertThirdButtonReturn {
                    self.startPhonePairing()
                }
            }
        }
    }

    // MARK: - TLS

    /// Verifica standard del certificato (Let's Encrypt). Nessuna eccezione: se macOS non riconosce la catena,
    /// Connect resta fermo e lo dice nello stato, Hyper+ tra Mac continua normalmente.
    func urlSession(_ session: URLSession, didReceive challenge: URLAuthenticationChallenge,
                    completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        completionHandler(.performDefaultHandling, nil)
    }
}
