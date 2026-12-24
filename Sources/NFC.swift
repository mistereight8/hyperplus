import Cocoa
import WebKit
import Network

// Nutria Fight Club dentro Hyper+: sfida tra due colleghi, partita in rete locale, gettone a chi vince.
//
// Il gioco vive in Resources/nfc (file del gioco + hyper-host.html, che è di Hyper+): la pagina ospite fa
// avanzare la partita a passi sincronizzati e usa questa parte solo come "postino".
// - Sfida e risposta viaggiano come intestazioni "nfc" sul canale normale di Hyper+.
// - Durante la partita i comandi viaggiano su un collegamento UDP dedicato (Bonjour, solo rete locale): pochi byte,
//   60 volte al secondo, con ripetizione degli ultimi comandi nella pagina ospite per coprire i pacchetti persi.
// - Posta: un gettone a testa. Chi perde regala in automatico un gettone a chi vince (dai suoi della settimana).
//   Chi chiude la finestra a partita in corso perde; se cade la rete la partita è annullata e non paga nessuno.

enum NFCGame {
    static var dir: URL? { return Bundle.main.url(forResource: "nfc", withExtension: nil) }
    static var installed: Bool { return dir.map { FileManager.default.fileExists(atPath: $0.appendingPathComponent("hyper-host.html").path) } ?? false }

    /// File del gioco da caricare, in ordine: hyper-scripts.txt (una riga per file), altrimenti i <script src> di index.html.
    static func scripts() -> [String] {
        guard let d = dir else { return [] }
        if let t = try? String(contentsOf: d.appendingPathComponent("hyper-scripts.txt"), encoding: .utf8) {
            let l = t.split(separator: "\n").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty && !$0.hasPrefix("#") }
            if !l.isEmpty { return l }
        }
        guard let html = try? String(contentsOf: d.appendingPathComponent("index.html"), encoding: .utf8),
              let re = try? NSRegularExpression(pattern: "<script[^>]*src=[\"']([^\"']+)[\"']", options: [.caseInsensitive]) else { return ["motore.js"] }
        let ns = html as NSString
        return re.matches(in: html, range: NSRange(location: 0, length: ns.length)).map { ns.substring(with: $0.range(at: 1)) }
    }

    /// Personaggi (cartelle personaggi/*/personaggio.json): id, nome, segreto.
    static func characters() -> [(id: String, name: String, secret: Bool)] {
        let base: [(id: String, name: String, secret: Bool)] = [(id: "01-nane", name: "Nane del Sile", secret: false)]
        guard let d = dir?.appendingPathComponent("personaggi"),
              let items = try? FileManager.default.contentsOfDirectory(atPath: d.path) else { return base }
        var out: [(id: String, name: String, secret: Bool)] = []
        for it in items.sorted() {
            let j = d.appendingPathComponent(it).appendingPathComponent("personaggio.json")
            guard let data = try? Data(contentsOf: j), let o = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { continue }
            out.append((id: (o["id"] as? String) ?? it, name: (o["nome"] as? String) ?? it, secret: (o["segreto"] as? Bool) ?? false))
        }
        return out.isEmpty ? base : out
    }

    static func scenes() -> [(id: String, name: String)] {
        let base: [(id: String, name: String)] = [(id: "01-restera", name: "Restera del Sile")]
        guard let d = dir?.appendingPathComponent("scene"),
              let items = try? FileManager.default.contentsOfDirectory(atPath: d.path) else { return base }
        var out: [(id: String, name: String)] = []
        for it in items.sorted() {
            let j = d.appendingPathComponent(it).appendingPathComponent("scena.json")
            guard let data = try? Data(contentsOf: j), let o = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { continue }
            out.append((id: (o["id"] as? String) ?? it, name: (o["nome"] as? String) ?? it))
        }
        return out.isEmpty ? base : out
    }

    /// Personaggio scelto l'ultima volta da questo Mac.
    static var lastCharacter: String {
        get { return UserDefaults.standard.string(forKey: "hp.nfc.pers") ?? characters().first?.id ?? "01-nane" }
        set { UserDefaults.standard.set(newValue, forKey: "hp.nfc.pers") }
    }
}

// MARK: - Collegamento UDP della partita

final class NFCLink {
    static let serviceType = "_hpnfc._udp"
    var onMessage: (([String: Any]) -> Void)?
    var onFail: ((String) -> Void)?
    private let q = DispatchQueue(label: "hp.nfc.link")
    private var listener: NWListener?
    private var conn: NWConnection?
    private var name = ""
    private var closed = false
    private var connectTries = 0

    /// Giocatore 2: pubblica il servizio della partita e aspetta il primo pacchetto del giocatore 1.
    func listen(_ match: String) {
        name = match
        guard let l = try? NWListener(using: .udp) else { onFail?("Non riesco ad aprire la partita su questo Mac."); return }
        l.service = NWListener.Service(name: "nfc-" + match, type: NFCLink.serviceType)
        l.newConnectionHandler = { [weak self] c in
            guard let self = self, self.conn == nil else { c.cancel(); return }
            self.use(c)
        }
        l.stateUpdateHandler = { [weak self] st in
            if case .failed(let e) = st { self?.onFail?("Partita non avviata: " + e.localizedDescription) }
        }
        listener = l
        l.start(queue: q)
    }

    /// Giocatore 1: si collega al servizio della partita; riprova finché il giocatore 2 non è pronto (al massimo 30 s).
    func connect(_ match: String) {
        name = match
        q.async { self.attempt() }
    }
    private func attempt() {
        guard !closed else { return }
        connectTries += 1
        let c = NWConnection(to: .service(name: "nfc-" + name, type: NFCLink.serviceType, domain: "local.", interface: nil), using: .udp)
        c.stateUpdateHandler = { [weak self, weak c] st in
            guard let self = self, let c = c else { return }
            switch st {
            case .failed, .waiting:
                c.cancel()
                if self.conn === c { self.conn = nil }
                if self.connectTries < 30 { self.q.asyncAfter(deadline: .now() + 1) { self.attempt() } }
                else { self.onFail?("Non riesco a collegarmi al Mac dell'avversario.") }
            default: break
            }
        }
        use(c)
    }
    private func use(_ c: NWConnection) {
        conn = c
        c.start(queue: q)
        receive(c)
    }
    private func receive(_ c: NWConnection) {
        c.receiveMessage { [weak self, weak c] data, _, _, err in
            guard let self = self, let c = c, !self.closed else { return }
            if let d = data, let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] {
                DispatchQueue.main.async { self.onMessage?(o) }
            }
            if err == nil { self.receive(c) }
        }
    }

    func send(_ o: [String: Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: o) else { return }
        q.async { self.conn?.send(content: d, completion: .contentProcessed { _ in }) }
    }

    func close() {
        closed = true
        q.async {
            self.conn?.cancel(); self.conn = nil
            self.listener?.cancel(); self.listener = nil
        }
    }
}

// MARK: - Finestra della partita

private final class NFCMessageProxy: NSObject, WKScriptMessageHandler {
    weak var target: NFCWindowController?
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { target?.received(m.body) }
}

final class NFCWindowController: NSObject, NSWindowDelegate {
    let window: NSWindow
    private let web: WKWebView
    private let proxy: NFCMessageProxy
    var onMessage: (([String: Any]) -> Void)?
    var onClose: (() -> Void)?

    init(match: [String: Any], title: String) {
        let conf = WKWebViewConfiguration()
        if #available(macOS 10.12, *) { conf.mediaTypesRequiringUserActionForPlayback = [] }
        let cfg = (try? JSONSerialization.data(withJSONObject: match)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        let scr = (try? JSONSerialization.data(withJSONObject: NFCGame.scripts())).flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
        conf.userContentController.addUserScript(WKUserScript(source: "window.NFC_MATCH = \(cfg); window.NFC_SCRIPTS = \(scr);",
                                                              injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let px = NFCMessageProxy()
        proxy = px
        conf.userContentController.add(px, name: "nfc")
        let frame = NSRect(x: 0, y: 0, width: 1280, height: 720)
        web = WKWebView(frame: frame, configuration: conf)
        web.autoresizingMask = [.width, .height]
        window = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        super.init()
        proxy.target = self
        window.title = title
        window.backgroundColor = .black
        window.contentView = web
        window.contentAspectRatio = NSSize(width: 16, height: 9)
        window.minSize = NSSize(width: 640, height: 360)
        window.collectionBehavior = [.fullScreenPrimary]
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        if let d = NFCGame.dir {
            web.loadFileURL(d.appendingPathComponent("hyper-host.html"), allowingReadAccessTo: d)
        }
    }

    func show() {
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
    }

    fileprivate func received(_ body: Any) {
        if let o = body as? [String: Any] { onMessage?(o) }
    }

    /// Pacchetto dall'avversario verso la pagina ospite.
    func deliver(_ o: [String: Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.NFCHost && NFCHost.recv(\(s));", completionHandler: nil)
    }

    func close() { window.close() }

    func windowWillClose(_ notification: Notification) {
        withExtendedLifetime(self) {
            conf_cleanup()
            window.delegate = nil
            onClose?()
        }
    }
    private func conf_cleanup() {
        web.configuration.userContentController.removeScriptMessageHandler(forName: "nfc")
        web.loadHTMLString("", baseURL: nil)
    }
}

// MARK: - Sfide

final class NFCCenter {
    static let shared = NFCCenter()
    private var core: AppCore { return AppCore.shared }

    private struct Match {
        let id: String
        let peer: String
        let me: Int            // 1 = ha lanciato la sfida, 2 = l'ha accettata
        var over = false
    }
    private var outgoing: (id: String, peer: String, pers: String, scena: String, seme: Int, panel: NFCPanel)?
    private var incoming: [String: NFCPanel] = [:]
    private var match: Match?
    private var link: NFCLink?
    private var gameWin: NFCWindowController?

    var busy: Bool { return match != nil || outgoing != nil || gameWin != nil }

    private func header(_ op: String, _ fields: [String: String]) -> WireHeader {
        var h = WireHeader(type: "nfc", fromId: core.myId, fromName: core.myName)
        var f = fields; f["op"] = op
        h.nfc = f
        return h
    }
    private func send(_ peer: String, _ op: String, _ fields: [String: String]) {
        core.net.send(to: peer, header: header(op, fields), fileURL: nil, label: "") { _ in }
    }

    // --- lanciare una sfida

    func challenge(_ peer: String) {
        let name = core.firstName(core.peerName(peer))
        guard NFCGame.installed else { core.alert("Nutria Fight Club non è ancora installato in questa versione di Hyper+."); return }
        guard peer != core.myId else { return }
        guard core.net.isOnline(peer) else { core.alert(name + " non è collegato in questo momento."); return }
        guard core.peerCan(peer, "nfc") else { core.alert("Il Hyper+ di " + name + " non ha ancora Nutria Fight Club: si aggiorna da solo a breve."); return }
        guard !busy else { core.alert("Hai già una sfida in corso."); return }
        guard Gesti.shared.leftThisWeek > 0 else {
            core.alert("Per sfidare serve un gettone da mettere in palio, e quelli di questa settimana li hai già regalati. Lunedì arrivano quelli nuovi.")
            return
        }
        let chars = NFCGame.characters().filter { !$0.secret }, scenes = NFCGame.scenes()
        let a = NSAlert()
        a.messageText = "Sfida " + name + " a Nutria Fight Club"
        a.informativeText = "In palio un gettone a testa: chi perde ne regala uno a chi vince. Al meglio di 3 round."
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 300, height: 62))
        let pc = NSPopUpButton(frame: NSRect(x: 90, y: 34, width: 210, height: 26)), ps = NSPopUpButton(frame: NSRect(x: 90, y: 2, width: 210, height: 26))
        for c in chars { pc.addItem(withTitle: c.name); pc.lastItem?.representedObject = c.id }
        for s in scenes { ps.addItem(withTitle: s.name); ps.lastItem?.representedObject = s.id }
        if let i = chars.firstIndex(where: { $0.id == NFCGame.lastCharacter }) { pc.selectItem(at: i) }
        let l1 = NSTextField(labelWithString: "Combatti con"), l2 = NSTextField(labelWithString: "Dove")
        l1.frame = NSRect(x: 0, y: 38, width: 88, height: 18); l2.frame = NSRect(x: 0, y: 6, width: 88, height: 18)
        [pc, ps, l1, l2].forEach { v.addSubview($0) }
        a.accessoryView = v
        a.addButton(withTitle: "Sfida")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let pers = (pc.selectedItem?.representedObject as? String) ?? "01-nane"
        let scena = (ps.selectedItem?.representedObject as? String) ?? "01-restera"
        NFCGame.lastCharacter = pers
        let id = String(UUID().uuidString.prefix(8)).lowercased()
        let seme = Int.random(in: 1...2_000_000_000)
        let panel = NFCPanel(title: "Sfida a " + name, text: "In attesa che " + name + " accetti…", buttons: ["Annulla"], seconds: 45)
        panel.onButton = { [weak self] _ in self?.cancelOutgoing(notify: true) }
        panel.onTimeout = { [weak self] in
            self?.cancelOutgoing(notify: true)
            self?.core.alert(name + " non ha risposto alla sfida.")
        }
        outgoing = (id, peer, pers, scena, seme, panel)
        panel.show()
        send(peer, "invito", ["match": id, "pers": pers, "scena": scena, "seme": String(seme), "nome": core.myName])
    }

    private func cancelOutgoing(notify: Bool) {
        guard let o = outgoing else { return }
        if notify { send(o.peer, "annulla", ["match": o.id]) }
        o.panel.close()
        outgoing = nil
    }

    // --- messaggi in arrivo

    func receive(_ h: WireHeader) {
        guard let f = h.nfc, let op = f["op"], let id = f["match"] else { return }
        let name = core.firstName(h.fromName)
        switch op {
        case "invito":
            if busy || incoming[id] != nil { send(h.fromId, "occupato", ["match": id]); return }
            showInvite(h, id: id, f: f)
        case "annulla":
            incoming[id]?.close(); incoming[id] = nil
        case "accetta":
            guard let o = outgoing, o.id == id, o.peer == h.fromId else { return }
            o.panel.close(); outgoing = nil
            start(id: id, peer: h.fromId, me: 1, seme: o.seme, scena: o.scena,
                  p1: (o.pers, core.myName), p2: (f["pers"] ?? "01-nane", h.fromName))
        case "rifiuta", "occupato", "senzagettoni":
            guard let o = outgoing, o.id == id else { return }
            o.panel.close(); outgoing = nil
            let why = op == "occupato" ? name + " è già impegnato in un'altra sfida."
                : op == "senzagettoni" ? name + " ha finito i gettoni di questa settimana: niente sfida fino a lunedì."
                : name + " ha rifiutato la sfida."
            GestureCard(image: nil, title: "Nutria Fight Club", subtitle: why, seconds: 6).show()
        default: break
        }
    }

    private func showInvite(_ h: WireHeader, id: String, f: [String: String]) {
        let name = core.firstName(h.fromName)
        guard Gesti.shared.leftThisWeek > 0 else {
            send(h.fromId, "senzagettoni", ["match": id])
            GestureCard(image: nil, title: name + " ti ha sfidato a Nutria Fight Club",
                        subtitle: "Ma non hai più gettoni da mettere in palio questa settimana.", seconds: 8).show()
            return
        }
        let chars = NFCGame.characters().filter { !$0.secret }
        let panel = NFCPanel(title: name + " ti sfida a Nutria Fight Club!",
                             text: "In palio un gettone a testa. Scegli con chi combatti:", buttons: ["Accetta", "Rifiuta"], seconds: 40,
                             choices: chars.map { ($0.id, $0.name) }, selected: NFCGame.lastCharacter)
        panel.onButton = { [weak self, weak panel] i in
            guard let self = self else { return }
            let pers = panel?.choice ?? NFCGame.lastCharacter
            panel?.close()
            self.incoming[id] = nil
            if i == 0 {
                guard !self.busy else { self.send(h.fromId, "occupato", ["match": id]); return }
                NFCGame.lastCharacter = pers
                self.send(h.fromId, "accetta", ["match": id, "pers": pers])
                self.start(id: id, peer: h.fromId, me: 2, seme: Int(f["seme"] ?? "") ?? 1, scena: f["scena"] ?? "01-restera",
                           p1: (f["pers"] ?? "01-nane", h.fromName), p2: (pers, self.core.myName))
            } else {
                self.send(h.fromId, "rifiuta", ["match": id])
            }
        }
        panel.onTimeout = { [weak self] in self?.incoming[id] = nil; self?.send(h.fromId, "rifiuta", ["match": id]) }
        incoming[id] = panel
        panel.show()
        if core.soundsOn { NSSound(named: "Hero")?.play() }
    }

    // --- partita

    private func start(id: String, peer: String, me: Int, seme: Int, scena: String, p1: (String, String), p2: (String, String)) {
        match = Match(id: id, peer: peer, me: me)
        let l = NFCLink()
        link = l
        let cfg: [String: Any] = ["seme": seme, "scena": scena, "modo": "partita", "me": me, "online": true, "ritardo": 2,
                                  "p1": ["personaggio": p1.0, "nome": core.firstName(p1.1)],
                                  "p2": ["personaggio": p2.0, "nome": core.firstName(p2.1)]]
        let w = NFCWindowController(match: cfg, title: "Nutria Fight Club — " + core.firstName(p1.1) + " contro " + core.firstName(p2.1))
        gameWin = w
        l.onMessage = { [weak w] o in w?.deliver(o) }
        l.onFail = { [weak self] why in DispatchQueue.main.async { self?.abort(why) } }
        w.onMessage = { [weak self] o in self?.fromGame(o) }
        w.onClose = { [weak self] in self?.windowClosed() }
        if me == 2 { l.listen(id) } else { l.connect(id) }
        w.show()
    }

    /// Partita di allenamento contro il computer, solo su questo Mac.
    func training() {
        guard NFCGame.installed else { core.alert("Nutria Fight Club non è ancora installato in questa versione di Hyper+."); return }
        if let w = gameWin { w.show(); return }
        let pers = NFCGame.lastCharacter
        let cfg: [String: Any] = ["seme": Int.random(in: 1...2_000_000_000), "scena": NFCGame.scenes().first?.id ?? "01-restera",
                                  "modo": "partita", "me": 1, "online": false, "cpu": 2,
                                  "p1": ["personaggio": pers, "nome": core.firstName(core.myName)],
                                  "p2": ["personaggio": NFCGame.characters().first?.id ?? pers, "nome": "Computer"]]
        let w = NFCWindowController(match: cfg, title: "Nutria Fight Club — allenamento")
        gameWin = w
        w.onMessage = { [weak w] o in if (o["t"] as? String) == "chiudi" { w?.close() } }
        w.onClose = { [weak self] in self?.gameWin = nil }
        w.show()
    }

    private func fromGame(_ o: [String: Any]) {
        switch o["t"] as? String {
        case "rete": if let d = o["d"] as? [String: Any] { link?.send(d) }
        case "fine": if let r = o["r"] as? [String: Any] { finished(r) }
        case "perso": abort("Collegamento perso: partita annullata, nessun gettone pagato.")
        case "ritirato":
            guard var m = match, !m.over else { return }
            m.over = true; match = m
            let peerName = core.firstName(core.peerName(m.peer))
            core.systemLine("Nutria Fight Club: " + peerName + " si è ritirato. Il gettone in palio è tuo.", in: ConvRef(kind: .direct, id: m.peer))
        case "chiudi": gameWin?.close()
        case "log": if let m = o["m"] as? String { NSLog("Hyper+ NFC: %@", m) }
        default: break
        }
    }

    private func finished(_ r: [String: Any]) {
        guard var m = match, !m.over else { return }
        m.over = true; match = m
        let winner = (r["vincitore"] as? Int) ?? 0
        let rounds = (r["round"] as? [[String: Any]]) ?? []
        let w1 = rounds.filter { ($0["vincitore"] as? Int) == 1 }.count, w2 = rounds.filter { ($0["vincitore"] as? Int) == 2 }.count
        let peerName = core.firstName(core.peerName(m.peer))
        let c = ConvRef(kind: .direct, id: m.peer)
        let mine = m.me == 1 ? w1 : w2, theirs = m.me == 1 ? w2 : w1
        if winner == 0 {
            core.systemLine("Nutria Fight Club: pareggio con " + peerName + " (\(mine)–\(theirs)).", in: c)
        } else if winner == m.me {
            core.systemLine("Nutria Fight Club: hai battuto " + peerName + " \(mine)–\(theirs). Il gettone in palio è tuo.", in: c)
        } else {
            let paid = Gesti.shared.payToken(m.peer, reason: "Nutria Fight Club, \(theirs)–\(mine) per te")
            core.systemLine("Nutria Fight Club: " + peerName + " ti ha battuto \(theirs)–\(mine)." + (paid ? " Gli hai dato un gettone." : ""), in: c)
        }
    }

    private func windowClosed() {
        guard let m = match else { gameWin = nil; return }
        if !m.over {
            // chi chiude a partita in corso si ritira: perde e paga il gettone
            link?.send(["t": "esce"])
            let peerName = core.firstName(core.peerName(m.peer))
            let paid = Gesti.shared.payToken(m.peer, reason: "Nutria Fight Club, ritirato")
            core.systemLine("Nutria Fight Club: ti sei ritirato contro " + peerName + "." + (paid ? " Gli hai dato un gettone." : ""),
                            in: ConvRef(kind: .direct, id: m.peer))
        }
        let l = link
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { l?.close() }
        link = nil; match = nil; gameWin = nil
    }

    private func abort(_ why: String) {
        guard var m = match, !m.over else { return }
        m.over = true; match = m           // nessun gettone: la partita non vale
        GestureCard(image: nil, title: "Nutria Fight Club", subtitle: why, seconds: 8).show()
    }
}

// MARK: - Riquadro di sfida (invito in arrivo, attesa)

final class NFCPanel: NSObject {
    private let panel: NSPanel
    private let popup: NSPopUpButton?
    private let countdown = NSTextField(labelWithString: "")
    private var timer: Timer?
    private var left: Int
    var onButton: ((Int) -> Void)?
    var onTimeout: (() -> Void)?
    var choice: String? { return popup?.selectedItem?.representedObject as? String }

    init(title: String, text: String, buttons: [String], seconds: Int, choices: [(String, String)] = [], selected: String? = nil) {
        left = seconds
        let h: CGFloat = choices.isEmpty ? 120 : 156
        let p = NSPanel(contentRect: NSRect(x: 0, y: 0, width: 400, height: h), styleMask: [.titled, .nonactivatingPanel, .hudWindow, .utilityWindow],
                        backing: .buffered, defer: false)
        p.title = "Nutria Fight Club"
        p.level = .floating
        p.isReleasedWhenClosed = false
        p.hidesOnDeactivate = false
        let v = p.contentView!
        let t = NSTextField(labelWithString: title)
        t.font = NSFont.systemFont(ofSize: 15, weight: .bold)
        t.frame = NSRect(x: 18, y: h - 40, width: 364, height: 22)
        v.addSubview(t)
        let s = NSTextField(wrappingLabelWithString: text)
        s.font = NSFont.systemFont(ofSize: 12)
        s.frame = NSRect(x: 18, y: h - 76, width: 364, height: 32)
        v.addSubview(s)
        var pop: NSPopUpButton? = nil
        if !choices.isEmpty {
            let pb = NSPopUpButton(frame: NSRect(x: 16, y: 52, width: 230, height: 26), pullsDown: false)
            for c in choices { pb.addItem(withTitle: c.1); pb.lastItem?.representedObject = c.0 }
            if let sel = selected, let i = choices.firstIndex(where: { $0.0 == sel }) { pb.selectItem(at: i) }
            v.addSubview(pb)
            pop = pb
        }
        panel = p
        popup = pop
        super.init()
        countdown.font = NSFont.monospacedDigitSystemFont(ofSize: 11, weight: .regular)
        countdown.textColor = .secondaryLabelColor
        countdown.frame = NSRect(x: 18, y: 20, width: 80, height: 16)
        v.addSubview(countdown)
        var x: CGFloat = 382
        for (i, b) in buttons.enumerated().reversed() {
            let bt = NSButton(title: b, target: self, action: #selector(pressed(_:)))
            bt.bezelStyle = .rounded
            bt.tag = i
            bt.sizeToFit()
            let w = max(90, bt.frame.width)
            bt.frame = NSRect(x: x - w, y: 12, width: w, height: 30)
            if i == 0 { bt.keyEquivalent = "\r" }
            x = bt.frame.minX - 8
            v.addSubview(bt)
        }
    }

    func show() {
        if let s = NSScreen.main?.visibleFrame {
            panel.setFrameOrigin(NSPoint(x: s.maxX - panel.frame.width - 20, y: s.maxY - panel.frame.height - 20))
        }
        panel.orderFrontRegardless()
        tick()
        let tm = Timer(timeInterval: 1, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
    }
    private func tick() {
        countdown.stringValue = "\(left) s"
        if left <= 0 { close(); onTimeout?() }
        left -= 1
    }
    @objc private func pressed(_ b: NSButton) { onButton?(b.tag) }
    func close() {
        timer?.invalidate(); timer = nil
        panel.orderOut(nil)
    }
}
