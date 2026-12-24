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
    private var outgoing: (id: String, peer: String, pers: String, scena: String, seme: Int, panel: NFCRetroPanel)?
    private var incoming: [String: NFCRetroPanel] = [:]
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
        let name = core.displayName(peer)
        guard NFCGame.installed else { core.alert("Nutria Fight Club non è ancora installato in questa versione di Hyper+."); return }
        guard peer != core.myId else { return }
        guard !core.isRoom(peer), !core.isSala else { core.alert("Nutria Fight Club si gioca tra persone, non con le sale riunioni."); return }
        guard core.net.isOnline(peer) else { core.alert(name + " non è collegato in questo momento."); return }
        guard core.peerCan(peer, "nfc") else { core.alert("Il Hyper+ di " + name + " non ha ancora Nutria Fight Club: si aggiorna da solo a breve."); return }
        guard !busy else { core.alert("Hai già una sfida in corso."); return }
        guard Gesti.shared.leftThisWeek > 0 else {
            core.alert("Per sfidare serve un gettone da mettere in palio, e quelli di questa settimana li hai già regalati. Lunedì arrivano quelli nuovi.")
            return
        }
        let a = NSAlert()
        a.messageText = "Sfidi " + name + " a Nutria Fight Club?"
        a.informativeText = "In palio un gettone a testa: chi perde ne regala uno a chi vince. Personaggi e arena si scelgono nel gioco."
        a.addButton(withTitle: "Sfida")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let pers = NFCGame.lastCharacter                       // solo di riserva, se il gioco non ha la scelta interna
        let scene = NFCGame.scenes(), scena = scene.isEmpty ? "01-restera" : scene[Int.random(in: 0..<scene.count)].id
        let id = String(UUID().uuidString.prefix(8)).lowercased()
        let seme = Int.random(in: 1...2_000_000_000)
        let panel = NFCRetroPanel(["modo": "attesa", "a": name, "palio": 1, "secondi": 45], seconds: 45)
        panel.onButton = { [weak self] _ in self?.cancelOutgoing(notify: true) }
        panel.onTimeout = { [weak self] in
            self?.cancelOutgoing(notify: true)
            self?.core.alert(name + " non ha risposto alla sfida.")
        }
        outgoing = (id, peer, pers, scena, seme, panel)
        panel.show()
        send(peer, "invito", ["match": id, "pers": pers, "scena": scena, "seme": String(seme), "nome": core.myName, "disp": NFCUnlocks.availableIds()])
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
        let name = core.displayName(h.fromId, fallback: h.fromName)
        switch op {
        case "invito":
            if busy || incoming[id] != nil || core.isSala { send(h.fromId, "occupato", ["match": id]); return }
            showInvite(h, id: id, f: f)
        case "annulla":
            incoming[id]?.close(); incoming[id] = nil
        case "accetta":
            guard let o = outgoing, o.id == id, o.peer == h.fromId else { return }
            o.panel.close(); outgoing = nil
            start(id: id, peer: h.fromId, me: 1, seme: o.seme, scena: o.scena,
                  p1: (o.pers, core.myShort), p2: (f["pers"] ?? "01-nane", core.displayName(h.fromId, fallback: h.fromName)),
                  disp1: NFCUnlocks.availableIds(), disp2: f["disp"] ?? "")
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
        let name = core.displayName(h.fromId, fallback: h.fromName)
        guard Gesti.shared.leftThisWeek > 0 else {
            send(h.fromId, "senzagettoni", ["match": id])
            GestureCard(image: nil, title: name + " ti ha sfidato a Nutria Fight Club",
                        subtitle: "Ma non hai più gettoni da mettere in palio questa settimana.", seconds: 8).show()
            return
        }
        let panel = NFCRetroPanel(["modo": "invito", "da": name, "palio": 1, "secondi": 40], seconds: 40)
        panel.onButton = { [weak self, weak panel] i in
            guard let self = self else { return }
            let pers = NFCGame.lastCharacter                  // solo di riserva: il personaggio si sceglie nel gioco
            panel?.close()
            self.incoming[id] = nil
            if i == 0 {
                guard !self.busy else { self.send(h.fromId, "occupato", ["match": id]); return }
                let mine = NFCUnlocks.availableIds()
                self.send(h.fromId, "accetta", ["match": id, "pers": pers, "disp": mine])
                self.start(id: id, peer: h.fromId, me: 2, seme: Int(f["seme"] ?? "") ?? 1, scena: f["scena"] ?? "01-restera",
                           p1: (f["pers"] ?? "01-nane", self.core.displayName(h.fromId, fallback: h.fromName)), p2: (pers, self.core.myShort),
                           disp1: f["disp"] ?? "", disp2: mine)
            } else {
                self.send(h.fromId, "rifiuta", ["match": id])
                NFCRifiuto.show(da: name)                     // cacca gigante e pioggia di cacchette a chi rifiuta
            }
        }
        panel.onTimeout = { [weak self] in self?.incoming[id] = nil; self?.send(h.fromId, "rifiuta", ["match": id]) }
        incoming[id] = panel
        panel.show()
        if core.soundsOn { NSSound(named: "Hero")?.play() }
    }

    // --- partita

    /// disp1/disp2: personaggi sbloccati da ciascun giocatore (id separati da virgola) per la scelta nel gioco.
    private func start(id: String, peer: String, me: Int, seme: Int, scena: String, p1: (String, String), p2: (String, String),
                       disp1: String, disp2: String) {
        match = Match(id: id, peer: peer, me: me)
        let l = NFCLink()
        link = l
        let list = { (s: String) -> [String] in s.split(separator: ",").map { String($0) }.filter { !$0.isEmpty } }
        let cfg: [String: Any] = ["seme": seme, "scena": scena, "modo": "partita", "me": me, "online": true, "ritardo": 2,
                                  "p1": ["personaggio": p1.0, "nome": p1.1],
                                  "p2": ["personaggio": p2.0, "nome": p2.1],
                                  "scelta": ["p1": list(disp1), "p2": list(disp2)]]
        let w = NFCWindowController(match: cfg, title: "Nutria Fight Club — " + p1.1 + " contro " + p2.1)
        gameWin = w
        l.onMessage = { [weak w] o in w?.deliver(o) }
        l.onFail = { [weak self] why in DispatchQueue.main.async { self?.abort(why) } }
        w.onMessage = { [weak self] o in self?.fromGame(o) }
        w.onClose = { [weak self] in self?.windowClosed() }
        if me == 2 { l.listen(id) } else { l.connect(id) }
        w.show()
    }

    /// Partita di allenamento contro il computer, solo su questo Mac (anche il livello bonus del plotter).
    func training(plotter: Bool = false) {
        guard NFCGame.installed else { core.alert("Nutria Fight Club non è ancora installato in questa versione di Hyper+."); return }
        if let w = gameWin { w.show(); return }
        let mine = NFCUnlocks.available(), all = NFCGame.characters(), scenes = NFCGame.scenes()
        let a = NSAlert()
        a.messageText = plotter ? "Nutria Fight Club — livello bonus del plotter" : "Nutria Fight Club — allenamento"
        a.informativeText = plotter ? "Batti Plotterone per sbloccarlo." : "Contro il computer, solo su questo Mac. Personaggi e arena si scelgono nel gioco; le vittorie a livello difficile contano per gli sblocchi."
        let pd = NSPopUpButton(frame: NSRect(x: 0, y: 0, width: 220, height: 26), pullsDown: false)
        for (i, t) in ["Livello facile", "Livello normale", "Livello difficile"].enumerated() { pd.addItem(withTitle: t); pd.lastItem?.tag = i + 1 }
        pd.selectItem(at: 1)
        a.accessoryView = pd
        a.addButton(withTitle: "Gioca")
        a.addButton(withTitle: "Annulla")
        if !plotter { a.addButton(withTitle: "Collezione…") }
        NSApp.activate(ignoringOtherApps: true)
        let resp = a.runModal()
        if resp == .alertThirdButtonReturn { showCollection(); return }
        guard resp == .alertFirstButtonReturn else { return }
        let pers = mine.contains(where: { $0.id == NFCGame.lastCharacter }) ? NFCGame.lastCharacter : (mine.first?.id ?? "01-nane")
        let level = pd.selectedItem?.tag ?? 2
        let rivali = all.filter { c in !c.secret || mine.contains(where: { $0.id == c.id }) }
        let opp = plotter ? NFCUnlocks.plotterone : (rivali.isEmpty ? pers : rivali[Int.random(in: 0..<rivali.count)].id)
        var scelta: [String: Any] = ["p1": mine.map { $0.id }]
        if !plotter { scelta["p2"] = rivali.map { $0.id } }
        let cfg: [String: Any] = ["seme": Int.random(in: 1...2_000_000_000),
                                  "scena": scenes.isEmpty ? "01-restera" : scenes[Int.random(in: 0..<scenes.count)].id,
                                  "modo": plotter ? "bonus-plotter" : "partita", "me": 1, "online": false, "cpu": 2, "difficolta": level,
                                  "p1": ["personaggio": pers, "nome": core.myShort],
                                  "p2": ["personaggio": opp, "nome": "Computer"],
                                  "scelta": scelta]
        let w = NFCWindowController(match: cfg, title: a.messageText)
        gameWin = w
        w.onMessage = { [weak w] o in
            switch o["t"] as? String {
            case "chiudi": w?.close()
            case "fine":
                guard let r = o["r"] as? [String: Any], (r["vincitore"] as? Int) == 1 else { return }
                let suffered = ((r["danni"] as? [String: Any])?["p2"] as? Int) ?? -1
                NFCUnlocks.update { p in
                    if plotter { p.plotter = true }
                    else if level == 3 { p.cpuHard += 1 }
                    if suffered == 0 && level >= 2 { p.perfect += 1 }
                }
            default: break
            }
        }
        w.onClose = { [weak self] in self?.gameWin = nil }
        w.show()
    }

    /// Elenco dei personaggi: sbloccati e come si sbloccano gli altri.
    func showCollection() {
        let u = NFCUnlocks.unlocked()
        let all = NFCGame.characters()
        let locked = all.filter { !u.contains($0.id) }
        var t = "Sbloccati: \(all.count - locked.count) su \(all.count).\n\n"
        if !locked.isEmpty {
            t += "Da sbloccare:\n" + locked.map { "· " + $0.name + " — " + NFCUnlocks.howTo($0.id) }.joined(separator: "\n")
        }
        NFCUnlocks.publish(u)
        core.alert(t)
    }

    private func fromGame(_ o: [String: Any]) {
        switch o["t"] as? String {
        case "rete": if let d = o["d"] as? [String: Any] { link?.send(d) }
        case "fine": if let r = o["r"] as? [String: Any] { finished(r) }
        case "perso": abort("Collegamento perso: partita annullata, nessun gettone pagato.")
        case "ritirato":
            guard var m = match, !m.over else { return }
            m.over = true; match = m
            let peerName = core.displayName(m.peer)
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
        let peerName = core.displayName(m.peer)
        let c = ConvRef(kind: .direct, id: m.peer)
        let mine = m.me == 1 ? w1 : w2, theirs = m.me == 1 ? w2 : w1
        let dmg = r["danni"] as? [String: Any]
        let theirDamage = (dmg?[m.me == 1 ? "p2" : "p1"] as? Int) ?? -1
        if winner == 0 {
            core.systemLine("Nutria Fight Club: pareggio con " + peerName + " (\(mine)–\(theirs)).", in: c)
        } else if winner == m.me {
            core.systemLine("Nutria Fight Club: hai battuto " + peerName + " \(mine)–\(theirs). Il gettone in palio è tuo.", in: c)
            let peer = m.peer
            NFCUnlocks.update { p in
                if !p.beaten.contains(peer) { p.beaten.append(peer) }
                if theirDamage == 0 { p.perfect += 1 }
            }
        } else {
            let paid = Gesti.shared.payToken(m.peer, reason: "Nutria Fight Club, \(theirs)–\(mine) per te")
            if paid { NFCUnlocks.update { $0.paidInGame += 1 } }
            core.systemLine("Nutria Fight Club: " + peerName + " ti ha battuto \(theirs)–\(mine)." + (paid ? " Gli hai dato un gettone." : ""), in: c)
        }
    }

    private func windowClosed() {
        guard let m = match else { gameWin = nil; return }
        if !m.over {
            // chi chiude a partita in corso si ritira: perde e paga il gettone
            link?.send(["t": "esce"])
            let peerName = core.displayName(m.peer)
            let paid = Gesti.shared.payToken(m.peer, reason: "Nutria Fight Club, ritirato")
            if paid { NFCUnlocks.update { $0.paidInGame += 1 } }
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

// MARK: - Sblocchi dei personaggi

/// Chi può usare quale personaggio.
/// - Personaggi liberi: quelli non segreti del gioco.
/// - Personaggi dei colleghi: ognuno ha il proprio da subito; quello di un collega si sblocca battendolo in una sfida
///   giocata fino in fondo. Il collegamento personaggio → collega è automatico dal nome in Hyper+ quando non ci sono
///   dubbi; altrimenti lo assegna a mano l'amministratore dal menu del pallino in pianta.
/// - Bonus: Plotterone (si batte nel livello bonus del plotter), Ciccio Nèga (10 vittorie contro il computer al livello
///   difficile), Il Fantasma del Sile (una vittoria senza subire danni), Babbo Nutria (10 gettoni regalati, esclusi
///   quelli pagati perdendo le sfide), La Gran Nutria del Sile (5 colleghi diversi battuti).
/// I progressi sono di questo Mac; l'elenco degli sbloccati è pubblicato per tutti (collezione).
enum NFCUnlocks {
    static let col = "nfc"

    /// Personaggi dei colleghi e nomi con cui si riconoscono (minuscolo, senza accenti; nome completo o di battesimo/soprannome).
    static let colleagues: [(id: String, names: [String])] = [
        ("nfc36", ["davide perini", "bistecca", "davide"]),
        ("nfc37", ["giorgio"]),
        ("nfc38", ["alberto dal bo", "cesare"]),
        ("nfc39", ["gizem"]),
        ("nfc40", ["ambra"]),
        ("nfc41", ["letizia", "leti"]),
        ("nfc42", ["alessandra", "ale"]),
        ("nfc43", ["alberto", "albi"]),
        ("nfc44", ["flavia"]),
        ("nfc45", ["giacomo", "jack"]),
        ("nfc46", ["giulio"]),
        ("nfc47", ["liming"]),
        ("nfc48", ["sergio"]),
    ]
    static let plotterone = "nfc31", ciccio = "nfc32", fantasma = "nfc33", babbo = "nfc34", granNutria = "nfc35"
    static let cpuWinsNeeded = 10, giftsNeeded = 10, colleaguesNeeded = 5

    // --- progressi di questo Mac

    struct Progress: Codable {
        var beaten: [String] = []      // id dei Mac dei colleghi battuti in sfida
        var perfect = 0                // vittorie senza subire danni
        var cpuHard = 0                // vittorie contro il computer al livello difficile
        var plotter = false            // Plotterone battuto nel livello bonus
        var paidInGame = 0             // gettoni pagati perdendo le sfide (non contano come regali)
    }
    static var progress: Progress {
        get {
            guard let d = UserDefaults.standard.data(forKey: "hp.nfc.progressi"),
                  let p = try? JSONDecoder().decode(Progress.self, from: d) else { return Progress() }
            return p
        }
        set {
            if let d = try? JSONEncoder().encode(newValue) { UserDefaults.standard.set(d, forKey: "hp.nfc.progressi") }
        }
    }

    // --- personaggio di ciascun collega

    static func norm(_ s: String) -> String {
        return s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "it_IT"))
            .lowercased().split(whereSeparator: { $0 == " " || $0 == "\t" }).joined(separator: " ")
    }

    /// Assegnazioni manuali: id Mac → personaggio ("-" = nessuno).
    static var manual: [String: String] {
        var out: [String: String] = [:]
        for r in SharedDB.shared.records(col, deleted: false) where r.id == "nfc-assegna" {
            for (k, v) in r.f where !k.hasPrefix("_") && !v.v.isEmpty { out[k] = v.v }
        }
        return out
    }
    static func assign(_ peer: String, _ charId: String?) {
        SharedDB.shared.set("nfc-assegna", col: col, ["_team": "tutti", peer: charId ?? ""])
    }

    /// Mappa completa id Mac → personaggio: prima le assegnazioni manuali, poi quelle automatiche senza ambiguità.
    static func characterMap() -> [String: String] {
        let core = AppCore.shared
        let man = manual
        var result: [String: String] = [:]
        for (k, v) in man where v != "-" { result[k] = v }
        let taken = Set(result.values)
        var claims: [String: [String]] = [:]       // personaggio → Mac che lo reclamano in automatico
        var ids = Array(core.store.peers.keys)
        if !ids.contains(core.myId) { ids.append(core.myId) }
        for id in ids where man[id] == nil && !core.isRoom(id) {
            let full = norm(id == core.myId ? core.myName : core.peerName(id))
            guard !full.isEmpty else { continue }
            let first = String(full.split(separator: " ").first ?? "")
            let short = norm(core.displayName(id))
            // prima nome e cognome, poi soprannome, poi solo nome (es. "Alberto Dal Bo" o "Cesare" → Cesare Smanetton, non Albi)
            var pick: String? = nil
            for key in [full, short, first] where pick == nil && !key.isEmpty {
                pick = colleagues.first(where: { $0.names.contains(key) })?.id
            }
            if let p = pick, !taken.contains(p) { claims[p, default: []].append(id) }
        }
        for (p, who) in claims where who.count == 1 { result[who[0]] = p }
        return result
    }
    static func characterOf(_ peer: String) -> String? { return characterMap()[peer] }

    // --- personaggi disponibili per questo Mac

    static func giftsGiven() -> Int { return max(0, Gesti.shared.givenTotal - progress.paidInGame) }

    static func unlocked() -> Set<String> {
        let p = progress, map = characterMap()
        var s = Set(NFCGame.characters().filter { !$0.secret }.map { $0.id })
        if let mine = map[AppCore.shared.myId] { s.insert(mine) }
        for b in p.beaten { if let c = map[b] { s.insert(c) } }
        if p.plotter { s.insert(plotterone) }
        if p.cpuHard >= cpuWinsNeeded { s.insert(ciccio) }
        if p.perfect >= 1 { s.insert(fantasma) }
        if giftsGiven() >= giftsNeeded { s.insert(babbo) }
        if Set(p.beaten).count >= colleaguesNeeded { s.insert(granNutria) }
        return s
    }

    /// Id dei personaggi sbloccati, separati da virgola (viaggiano con la sfida).
    static func availableIds() -> String { return available().map { $0.id }.joined(separator: ",") }

    /// Personaggi selezionabili, nell'ordine del gioco.
    static func available() -> [(id: String, name: String, secret: Bool)] {
        let u = unlocked()
        return NFCGame.characters().filter { u.contains($0.id) }
    }

    /// Come si sblocca un personaggio (per l'elenco della collezione).
    static func howTo(_ id: String) -> String {
        if let c = colleagues.first(where: { $0.id == id }) {
            let map = characterMap()
            if let who = map.first(where: { $0.value == c.id })?.key {
                return "batti " + AppCore.shared.displayName(who) + " in una sfida"
            }
            return "batti il collega in una sfida (personaggio non ancora assegnato)"
        }
        let p = progress
        switch id {
        case plotterone: return "battilo nel livello bonus del plotter"
        case ciccio: return "vinci \(cpuWinsNeeded) partite contro il computer a livello difficile (\(min(p.cpuHard, cpuWinsNeeded))/\(cpuWinsNeeded))"
        case fantasma: return "vinci una partita senza subire danni"
        case babbo: return "regala \(giftsNeeded) gettoni (\(min(giftsGiven(), giftsNeeded))/\(giftsNeeded))"
        case granNutria: return "batti \(colleaguesNeeded) colleghi diversi (\(min(Set(p.beaten).count, colleaguesNeeded))/\(colleaguesNeeded))"
        default: return "segreto"
        }
    }

    // --- aggiornamento dopo le partite

    /// Applica una modifica ai progressi e annuncia i personaggi appena sbloccati.
    static func update(_ change: (inout Progress) -> Void) {
        let before = unlocked()
        var p = progress
        change(&p)
        progress = p
        let now = unlocked()
        publish(now)
        let names = NFCGame.characters().filter { now.contains($0.id) && !before.contains($0.id) }.map { $0.name }
        for (i, n) in names.enumerated() {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5 + Double(i) * 3.5) {
                GestureCard(image: nil, title: "Nutria Fight Club: personaggio sbloccato!", subtitle: n, seconds: 6).show()
                if AppCore.shared.soundsOn { NSSound(named: "Glass")?.play() }
            }
        }
    }

    /// Collezione visibile a tutti: personaggi sbloccati da questo Mac.
    static func publish(_ u: Set<String>? = nil) {
        let list = (u ?? unlocked()).sorted().joined(separator: ",")
        SharedDB.shared.set("nfc-" + AppCore.shared.myId, col: col, ["_team": "tutti", "sbloccati": list])
    }
}


// MARK: - Riquadro di sfida in stile cabinato (pagina hyper-invito.html)

private final class NFCKeyPanel: NSPanel {
    override var canBecomeKey: Bool { return true }
}

private final class NFCInviteProxy: NSObject, WKScriptMessageHandler {
    weak var target: NFCRetroPanel?
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { target?.received(m.body) }
}

/// Invito in arrivo ("!! NUOVO SFIDANTE !!", scelta del personaggio, SÌ/NO) o attesa della risposta (ANNULLA).
/// onButton(0) = accetta (o annulla, in attesa), onButton(1) = rifiuta; onTimeout allo scadere.
final class NFCRetroPanel: NSObject {
    private let panel: NFCKeyPanel
    private let web: WKWebView
    private let proxy = NFCInviteProxy()
    private var timer: Timer?
    private var left: Int
    private var done = false
    var onButton: ((Int) -> Void)?
    var onTimeout: (() -> Void)?
    private(set) var choice: String?

    init(_ config: [String: Any], seconds: Int) {
        left = seconds
        let conf = WKWebViewConfiguration()
        if #available(macOS 10.12, *) { conf.mediaTypesRequiringUserActionForPlayback = [] }
        let js = (try? JSONSerialization.data(withJSONObject: config)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        conf.userContentController.addUserScript(WKUserScript(source: "window.INVITO = \(js);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let frame = NSRect(x: 0, y: 0, width: 520, height: 324)
        web = WKWebView(frame: frame, configuration: conf)
        panel = NFCKeyPanel(contentRect: frame, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        super.init()
        proxy.target = self
        conf.userContentController.add(proxy, name: "nfcInvito")
        panel.level = .floating
        panel.isReleasedWhenClosed = false
        panel.hidesOnDeactivate = false
        panel.hasShadow = true
        panel.backgroundColor = .black
        panel.isMovableByWindowBackground = true
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        web.autoresizingMask = [.width, .height]
        panel.contentView = web
        if let d = NFCGame.dir { web.loadFileURL(d.appendingPathComponent("hyper-invito.html"), allowingReadAccessTo: d) }
    }

    func show() {
        if let s = NSScreen.main?.visibleFrame {
            panel.setFrameOrigin(NSPoint(x: s.maxX - panel.frame.width - 20, y: s.maxY - panel.frame.height - 20))
        }
        panel.orderFrontRegardless()
        panel.makeKey()
        panel.makeFirstResponder(web)
        let tm = Timer(timeInterval: 1, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
    }
    private func tick() {
        left -= 1
        if left <= 0 && !done { done = true; close(); onTimeout?() }
    }
    fileprivate func received(_ body: Any) {
        guard !done, let o = body as? [String: Any] else { return }
        switch o["t"] as? String {
        case "scelta":
            done = true
            choice = o["pers"] as? String
            onButton?((o["ok"] as? Bool) == true ? 0 : 1)
        case "annulla":
            done = true
            onButton?(0)
        default: break
        }
    }
    func close() {
        timer?.invalidate(); timer = nil
        panel.orderOut(nil)
        web.configuration.userContentController.removeScriptMessageHandler(forName: "nfcInvito")
    }
}


// MARK: - Scherzo per chi rifiuta una sfida (pagina hyper-rifiuto.html)

/// Sopra tutto lo schermo, trasparente e attraversabile dai clic, circa 6 secondi. Non parte se lo schermo è duplicato
/// (proiettore o TV in duplicazione: spesso c'è un cliente a guardare) e non parte per gli inviti scaduti senza risposta.
enum NFCRifiuto {
    private static var win: NSWindow?

    static func show(da name: String) {
        guard win == nil, let dir = NFCGame.dir, let screen = NSScreen.main else { return }
        if CGDisplayIsInMirrorSet(CGMainDisplayID()) != 0 { return }
        let conf = WKWebViewConfiguration()
        if #available(macOS 10.12, *) { conf.mediaTypesRequiringUserActionForPlayback = [] }
        let js = (try? JSONSerialization.data(withJSONObject: ["da": name])).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        conf.userContentController.addUserScript(WKUserScript(source: "window.RIFIUTO = \(js);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let web = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: conf)
        web.setValue(false, forKey: "drawsBackground")             // pagina trasparente sopra le altre finestre
        web.autoresizingMask = [.width, .height]
        let w = NSWindow(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        w.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.overlayWindow)))
        w.isOpaque = false
        w.backgroundColor = .clear
        w.hasShadow = false
        w.ignoresMouseEvents = true
        w.isReleasedWhenClosed = false
        w.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        w.contentView = web
        w.setFrame(screen.frame, display: false)
        web.loadFileURL(dir.appendingPathComponent("hyper-rifiuto.html"), allowingReadAccessTo: dir)
        w.orderFrontRegardless()
        win = w
        DispatchQueue.main.asyncAfter(deadline: .now() + 11.0) {
            win?.orderOut(nil)
            (win?.contentView as? WKWebView)?.loadHTMLString("", baseURL: nil)
            win = nil
        }
    }
}
