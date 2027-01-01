import Cocoa
import WebKit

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

    /// Le immagini del gioco sono file locali: senza questo WebKit le considera "estranee" e non le passa alla scheda video
    /// (bagliori e onde d'urto di schermo.js). La pagina legge comunque solo la cartella del gioco. Se il sistema non lo
    /// prevede non succede niente: il gioco resta sul disegno normale.
    static func localImages(_ conf: WKWebViewConfiguration) {
        if conf.preferences.responds(to: NSSelectorFromString("_setAllowFileAccessFromFileURLs:")) {
            conf.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")
        }
    }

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

    /// Dove parte il cursore nella scelta: l'ultimo personaggio usato, altrimenti il proprio, altrimenti il primo.
    static func startCharacter() -> String {
        let mine = NFCUnlocks.available().map { $0.id }
        if let last = UserDefaults.standard.string(forKey: "hp.nfc.pers"), mine.contains(last) { return last }
        if let own = NFCUnlocks.characterOf(AppCore.shared.myId), mine.contains(own) { return own }
        return mine.first ?? "01-nane"
    }
    static func remember(_ character: Any?) {
        if let c = character as? String { UserDefaults.standard.set(c, forKey: "hp.nfc.pers") }
    }

    /// Ultimo livello scelto contro il computer (1 facile, 2 normale, 3 difficile).
    static var level: Int {
        get { return min(3, max(1, (UserDefaults.standard.object(forKey: "hp.nfc.livello") as? Int) ?? 2)) }
        set { UserDefaults.standard.set(newValue, forKey: "hp.nfc.livello") }
    }

    /// Tasti scelti su questo Mac (testo JSON di hyper-tasti.js; vuoto = schema di base).
    static var keys: String {
        get { return UserDefaults.standard.string(forKey: "hp.nfc.tasti") ?? "" }
        set { UserDefaults.standard.set(newValue, forKey: "hp.nfc.tasti") }
    }

    /// Impronta dei file che decidono la partita. Le versioni di Hyper+ si installano a mano, Mac per Mac: se il gioco è
    /// diverso gli stessi tasti darebbero due incontri diversi, quindi la sfida non parte.
    static let fingerprint: String = {
        guard let d = dir else { return "" }
        var h: UInt64 = 14695981039346656037
        for f in scripts() + ["hyper-scelta.js", "hyper-host.html"] {
            guard let data = try? Data(contentsOf: d.appendingPathComponent(f)) else { return "" }
            for b in data { h = (h ^ UInt64(b)) &* 1099511628211 }
        }
        return String(h, radix: 16)
    }()
}

// MARK: - Finestra della partita

private final class NFCMessageProxy: NSObject, WKScriptMessageHandler {
    weak var target: NFCWindowController?
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { target?.received(m.body) }
}

final class NFCWindowController: NSObject, NSWindowDelegate, WKNavigationDelegate {
    let window: NSWindow
    private let web: WKWebView
    private let proxy: NFCMessageProxy
    var onMessage: (([String: Any]) -> Void)?
    var onClose: (() -> Void)?

    init(match: [String: Any], title: String) {
        let conf = WKWebViewConfiguration()
        if #available(macOS 10.12, *) { conf.mediaTypesRequiringUserActionForPlayback = [] }
        NFCGame.localImages(conf)
        let cfg = (try? JSONSerialization.data(withJSONObject: match.merging(["dotrina": NFCUnlocks.dotrina]) { $1 })).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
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
        web.navigationDelegate = self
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

    /// La pagina del gioco vive in un processo separato: se finisce la memoria o si blocca la scheda video cade solo quello.
    /// Hyper+ resta aperto; la finestra si chiude come se la si fosse chiusa a mano (l'avversario viene avvisato).
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        window.close()
        AppCore.shared.notifySimple(title: "Nutria Fight Club si è fermato", body: "Il gioco è stato chiuso. Hyper+ continua a funzionare: puoi riaprirlo quando vuoi.")
    }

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

final class NFCCenter: NSObject {
    static let shared = NFCCenter()
    private var core: AppCore { return AppCore.shared }

    private struct Match {
        let id: String
        let peer: String
        let me: Int            // 1 = ha lanciato la sfida, 2 = l'ha accettata
        var started = false    // incontro cominciato: da qui chi chiude si ritira e paga
        var over = false
    }
    private var outgoing: (id: String, peer: String, pers: String, disp: String, scena: String, seme: Int, panel: NFCRetroPanel)?
    private var incoming: [String: NFCRetroPanel] = [:]
    private var match: Match?
    private var link: NFCLink?
    private var gameWin: NFCWindowController?

    var busy: Bool { return match != nil || outgoing != nil || gameWin != nil }

    /// Chiamata in corso o schermo duplicato (proiettore, TV: spesso c'è un cliente a guardare): niente inviti né scherzi.
    static var pleaseDoNotDisturb: Bool { return CallDetector.inCall() || CGDisplayIsInMirrorSet(CGMainDisplayID()) != 0 }

    // --- menu: chi sfidare (colleghi collegati o computer)

    func menuItem() -> NSMenuItem {
        let root = NSMenuItem(title: "Sfida a Nutria Fight Club", action: nil, keyEquivalent: "").hp(.game)
        root.submenu = menu()
        return root
    }
    func menu() -> NSMenu {
        let m = NSMenu()
        m.autoenablesItems = false
        func add(_ title: String, _ sel: Selector?, _ id: String? = nil) {
            let i = NSMenuItem(title: title, action: sel, keyEquivalent: "")
            i.target = self; i.isEnabled = sel != nil; i.representedObject = id
            m.addItem(i)
        }
        if !core.isSala {
            let online = core.sortedPeers().filter { core.net.isOnline($0.id) && !core.isRoom($0.id) }
            add(online.isEmpty ? "Nessun collega collegato" : "Un collega, con un gettone in palio", nil)
            for p in online {
                let ok = core.peerCan(p.id, "nfc")
                add(core.displayName(p.id) + (ok ? "" : "  (Hyper+ da aggiornare)"), ok ? #selector(menuPeer(_:)) : nil, p.id)
            }
            m.addItem(.separator())
        }
        add("Gioca da solo…", #selector(menuAlone))          // prima la sigla, poi si sceglie nel gioco: CPU, torneo, Plotterone, scuola
        m.addItem(.separator())
        add("Collezione dei personaggi…", #selector(menuCollection))
        return m
    }
    @objc private func menuPeer(_ i: NSMenuItem) { if let id = i.representedObject as? String { challenge(id) } }
    @objc private func menuAlone() { training(menu: true) }
    @objc private func menuCollection() { showCollection() }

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
        guard core.peerCan(peer, "nfc") else { core.alert("Il Hyper+ di " + name + " non ha ancora Nutria Fight Club: va aggiornato all'ultima versione."); return }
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
        let pers = NFCGame.startCharacter(), disp = NFCUnlocks.availableIds()
        let scene = NFCGame.scenes().filter { !NFCUnlocks.prizeScenes.contains($0.id) }, scena = scene.isEmpty ? "01-restera" : scene[Int.random(in: 0..<scene.count)].id
        let id = String(UUID().uuidString.prefix(8)).lowercased()
        let seme = Int.random(in: 1...2_000_000_000)
        let panel = NFCRetroPanel(["modo": "attesa", "a": name, "mio": NFCGame.startCharacter(), "palio": 1, "secondi": 45, "muto": !core.soundsOn], seconds: 45)
        panel.onButton = { [weak self] _ in self?.cancelOutgoing(notify: true) }
        panel.onTimeout = { [weak self] in
            self?.cancelOutgoing(notify: true)
            self?.core.alert(name + " non ha risposto alla sfida.")
        }
        outgoing = (id, peer, pers, disp, scena, seme, panel)
        panel.show()
        send(peer, "invito", ["match": id, "pers": pers, "scena": scena, "seme": String(seme), "nome": core.myName, "disp": disp,
                               "gioco": NFCGame.fingerprint])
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
            if (f["gioco"] ?? "") != NFCGame.fingerprint {
                send(h.fromId, "versione", ["match": id])
                GestureCard(image: nil, title: name + " ti ha sfidato a Nutria Fight Club",
                            subtitle: "I due Hyper+ hanno versioni diverse del gioco: va installata l'ultima su tutti e due.", seconds: 8).show()
                return
            }
            if NFCCenter.pleaseDoNotDisturb {
                send(h.fromId, "chiamata", ["match": id])
                core.systemLine("Nutria Fight Club: " + name + " ti ha sfidato mentre eri in chiamata.", in: ConvRef(kind: .direct, id: h.fromId))
                return
            }
            showInvite(h, id: id, f: f)
        case "annulla":
            incoming[id]?.close(); incoming[id] = nil
        case "accetta":
            guard let o = outgoing, o.id == id, o.peer == h.fromId else { return }
            o.panel.close(); outgoing = nil
            start(id: id, peer: h.fromId, me: 1, seme: o.seme, scena: o.scena,
                  p1: (o.pers, core.myShort), p2: (f["pers"] ?? "01-nane", core.displayName(h.fromId, fallback: h.fromName)),
                  disp1: o.disp, disp2: f["disp"] ?? "")
        case "rifiuta", "occupato", "senzagettoni", "chiamata", "versione":
            guard let o = outgoing, o.id == id else { return }
            o.panel.close(); outgoing = nil
            let why = op == "occupato" ? name + " è già impegnato in un'altra sfida."
                : op == "senzagettoni" ? name + " ha finito i gettoni di questa settimana: niente sfida fino a lunedì."
                : op == "chiamata" ? name + " è in chiamata: riprova più tardi."
                : op == "versione" ? "I due Hyper+ hanno versioni diverse del gioco: va installata l'ultima su tutti e due."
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
        let panel = NFCRetroPanel(["modo": "invito", "da": name, "pers": f["pers"] ?? "", "mio": NFCGame.startCharacter(), "palio": 1, "secondi": 40, "muto": !core.soundsOn], seconds: 40)
        panel.onButton = { [weak self, weak panel] i in
            guard let self = self else { return }
            let pers = NFCGame.startCharacter()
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
        let cfg: [String: Any] = ["muto": !core.soundsOn, "tasti": NFCGame.keys, "come": NFCUnlocks.hints(), "seme": seme, "scena": scena, "modo": "partita", "me": me, "online": true, "ritardo": 2,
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

    /// Da solo contro il computer: parte subito, senza animazione di apertura. Personaggio, avversario e livello si scelgono
    /// nel gioco. Con `menu` anche il tipo di gioco: la pagina riceve le impostazioni di tutti e quattro (hyper-menu.js).
    func training(plotter: Bool = false, menu: Bool = false) {
        guard NFCGame.installed else { core.alert("Nutria Fight Club non è ancora installato in questa versione di Hyper+."); return }
        if let w = gameWin { w.show(); return }
        let mine = NFCUnlocks.available(), pers = NFCGame.startCharacter()
        let rivals = NFCGame.characters().filter { c in !c.secret || mine.contains(where: { $0.id == c.id }) }
        let other = rivals.filter { $0.id != pers }
        let opp = other.isEmpty ? pers : other[Int.random(in: 0..<other.count)].id
        let p1 = ["personaggio": pers, "nome": core.myShort]
        let soloMine: [String: Any] = ["p1": mine.map { $0.id }], both: [String: Any] = ["p1": mine.map { $0.id }, "p2": rivals.map { $0.id }]
        let cpu: [String: Any] = ["modo": "partita", "p1": p1, "p2": ["personaggio": opp, "nome": "CPU"], "scelta": both]
        let bonus: [String: Any] = ["modo": "bonus-plotter", "p1": p1, "p2": ["personaggio": NFCUnlocks.plotterone, "nome": "CPU"], "scelta": soloMine]
        var cfg: [String: Any] = ["muto": !core.soundsOn, "tasti": NFCGame.keys, "come": NFCUnlocks.hints(), "colleghi": NFCUnlocks.colleagues.map { $0.id }, "premio": NFCUnlocks.prize, "seme": Int.random(in: 1...2_000_000_000),
                                  "me": 1, "online": false, "cpu": 2, "difficolta": NFCGame.level]
        cfg.merge(plotter ? bonus : cpu) { $1 }
        if menu {
            let tournament: [String: Any] = ["modo": "partita", "p1": p1, "p2": ["personaggio": opp, "nome": "CPU"], "scelta": soloMine, "torneo": true,
                                             "avversari": NFCGame.characters().filter { !$0.secret }.map { $0.id }]
            // lezioni col proprio personaggio, poi si sceglie e si combatte
            let school: [String: Any] = ["modo": "partita", "p1": p1, "p2": ["personaggio": pers == "nfc12" ? "nfc3" : "nfc12", "nome": "Manichino"],
                                         "scuola": true, "dopo": both, "scena": "00-palestra"]
            cfg["menu"] = ["cpu": cpu, "torneo": tournament, "plotter": bonus, "scuola": school]
        }
        var isBonus = plotter, isTournament = false
        let w = NFCWindowController(match: cfg, title: "Nutria Fight Club" + (menu ? "" : plotter ? " — livello bonus del plotter" : " — contro la CPU"))
        gameWin = w
        w.onMessage = { [weak w] o in
            switch o["t"] as? String {
            case "chiudi": w?.close()
            case "modo":                                          // scelto dal menu del gioco
                isBonus = (o["m"] as? String) == "plotter"
                isTournament = (o["m"] as? String) == "torneo"
            case "inizio":
                NFCGame.remember(o["p1"])
                if let l = o["livello"] as? Int { NFCGame.level = l }
            case "fine":
                guard let r = o["r"] as? [String: Any], (r["vincitore"] as? Int) == 1 else { return }
                let level = ((o["chi"] as? [Any])?.last as? Int) ?? 2
                let suffered = ((r["danni"] as? [String: Any])?["p2"] as? Int) ?? -1
                NFCUnlocks.update { p in
                    // livello bonus: la prima volta Plotterone, chi ce l'ha gia' trova Magnificator S (o Amplificator, se gioca con uno della band)
                    if isBonus {
                        let lui = ((o["chi"] as? [Any]) ?? []).dropFirst().first as? String
                        if lui == NFCUnlocks.magnificator { p.magnificator = true }
                        else if lui == NFCUnlocks.amplificator { p.amplificator = true }
                        else { p.plotter = true }
                    }
                    else if (o["dio"] as? Bool) == true { p.god = (p.god ?? 0) + 1 }      // boss finale: una forma alla volta
                    else if level == 3 { p.cpuHard += 1 }
                    if suffered == 0 && level >= 2 { p.perfect += 1 }
                    // in torneo capitano anche i colleghi: chi si batte si sblocca
                    if isTournament, let chi = o["chi"] as? [Any], chi.count > 1, let lui = chi[1] as? String,
                       NFCUnlocks.colleagues.contains(where: { $0.id == lui }), !(p.tournament ?? []).contains(lui) {
                        p.tournament = (p.tournament ?? []) + [lui]
                    }
                }
                // chi si e' appena sbloccato si puo' scegliere subito, senza chiudere e riaprire la finestra
                w?.deliver(NFCUnlocks.forPage())
            case "tasti": NFCGame.keys = (o["v"] as? String) ?? ""
            case "diploma": NFCUnlocks.update { if $0.diploma == nil { $0.diploma = true } }
            case "omaggio":                                       // premio del diploma: una nutria a scelta, una volta sola
                if let id = o["id"] as? String { NFCUnlocks.takePrize(id) }
                w?.deliver(NFCUnlocks.forPage())
            case "codice":                                        // codice di sblocco scritto nel menu del gioco
                NFCUnlocks.redeem(o["v"] as? String == "tutti" ? nil : (o["v"] as? [String]) ?? [])
                w?.deliver(NFCUnlocks.forPage())
            case "dotrina": NFCUnlocks.dotrina = (o["v"] as? NSNumber)?.intValue == 1      // Ostaria o Dotrina: resta anche dopo aver chiuso
            case "elenco": w?.deliver(NFCUnlocks.forPage())               // a ogni ritorno al menu: vale per tutti i segreti e i colleghi
            case "log": if let m = o["m"] as? String { NSLog("Hyper+ NFC: %@", m) }
            default: break
            }
        }
        w.onClose = { [weak self] in self?.gameWin = nil }
        w.show()
    }

    /// Elenco dei personaggi: sbloccati e come si sbloccano gli altri.
    func showCollection() {
        let u = NFCUnlocks.unlocked()
        let all = NFCGame.characters().filter { u.contains($0.id) || !NFCUnlocks.hidden.contains($0.id) }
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
        case "fine": if let r = o["r"] as? [String: Any] { finished(r, chi: (o["chi"] as? [Any]) ?? []) }
        case "inizio":
            guard var m = match else { return }
            m.started = true; match = m
            NFCGame.remember(o[m.me == 1 ? "p1" : "p2"])
        case "perso": abort("Collegamento perso: partita annullata, nessun gettone pagato.")
        case "annullata":
            guard var m = match, !m.over else { return }
            m.over = true; match = m
            core.systemLine("Nutria Fight Club: " + core.displayName(m.peer) + " è uscito prima dell'incontro, nessun gettone.", in: ConvRef(kind: .direct, id: m.peer))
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

    /// chi: personaggi di p1 e p2 (e livello), come li manda la pagina a fine partita.
    private func finished(_ r: [String: Any], chi: [Any]) {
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
            let theirs2 = chi.count > 1 ? (chi[m.me == 1 ? 1 : 0] as? String) ?? "" : ""
            NFCUnlocks.update { p in
                if !p.beaten.contains(peer) { p.beaten.append(peer) }
                // chi gioca con una nutria sbloccata e perde la fa sbloccare all'altro: vale per tutte, anche super segrete, cyborg e quelle col codice
                if NFCGame.characters().contains(where: { $0.id == theirs2 && $0.secret }), !NFCUnlocks.gods.contains(theirs2), !NFCUnlocks.fresh.contains(theirs2), !(p.duels ?? []).contains(theirs2) { p.duels = (p.duels ?? []) + [theirs2] }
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
        if !m.over && !m.started {
            // apertura, sigla e scelta dei personaggi: si può ancora lasciar perdere senza pagare
            for _ in 0..<3 { link?.send(["t": "esce", "prima": 1]) }
            core.systemLine("Nutria Fight Club: sfida con " + core.displayName(m.peer) + " annullata prima dell'incontro, nessun gettone.",
                            in: ConvRef(kind: .direct, id: m.peer))
        } else if !m.over {
            // chi chiude a partita in corso si ritira: perde e paga il gettone
            for _ in 0..<3 { link?.send(["t": "esce"]) }            // ripetuto: un pacchetto si può perdere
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

// MARK: - Sblocchi dei personaggi

/// Chi può usare quale personaggio.
/// - Personaggi liberi: quelli non segreti del gioco.
/// - Personaggi dei colleghi: ognuno ha il proprio da subito; quello di un collega si sblocca battendolo in una sfida
///   giocata fino in fondo. Il collegamento personaggio → collega è automatico dal nome in Hyper+ quando non ci sono
///   dubbi; altrimenti lo assegna a mano l'amministratore dal menu del pallino in pianta.
/// - Bonus: Plotterone (si batte nel livello bonus del plotter), Magnificator S e Amplificator (rifacendo quella sfida quando si ha gia' Plotterone; il secondo solo con uno della band), Ciccio Negà (10 vittorie contro il computer al livello
///   difficile), Il Fantasma del Sile (una vittoria senza subire danni), Babbo Nutria (10 gettoni regalati, esclusi
///   quelli pagati perdendo le sfide), La Gran Nutria del Sile (5 colleghi diversi battuti).
/// I progressi sono di questo Mac; l'elenco degli sbloccati è pubblicato per tutti (collezione).
enum NFCUnlocks {
    static let col = "nfc"

    /// Personaggi dei colleghi e nomi con cui si riconoscono (minuscolo, senza accenti; nome completo o di battesimo/soprannome).
    static let colleagues: [(id: String, names: [String])] = [
        ("nfc36", ["bistecca", "davide"]),
        ("nfc37", ["giorgio"]),
        ("nfc38", ["cesare"]),
        ("nfc39", ["gizem"]),
        ("nfc40", ["ambra"]),
        ("nfc41", ["letizia", "leti"]),
        ("nfc42", ["alessandro", "alessandra", "ale"]),
        ("nfc43", ["alberto", "albi"]),
        ("nfc44", ["flavia"]),
        ("nfc45", ["giacomo", "jack"]),
        ("nfc46", ["giulio"]),
        ("nfc47", ["liming"]),
        ("nfc48", ["sergio"]),
        ("nfc49", ["ludovic", "ludo"]),
    ]
    /// Chi si riconosce dal nome completo: solo l'impronta (FNV-1a), i cognomi non stanno nei sorgenti.
    private static let fullNames: [UInt32: String] = [0x814757e7: "nfc36", 0xd240b4d4: "nfc38"]
    private static func mark(_ t: String) -> UInt32 { return t.utf8.reduce(2166136261 as UInt32) { ($0 ^ UInt32($1)) &* 16777619 } }
    static let plotterone = "nfc31", ciccio = "nfc32", fantasma = "nfc33", babbo = "nfc34", granNutria = "nfc35", magnificator = "nfc64", amplificator = "nfc65"
    static let cyborgs = [magnificator, amplificator]
    /// Arene che non si scelgono: solo nel livello bonus, o col dado.
    static let prizeScenes = ["c91", "c92", "c93", "c94"]
    /// Due lucchetti: escono tutti insieme quando si hanno tutti gli altri (premio finale), o uno alla volta battendo in 1 contro 1 chi li usa.
    static let doubleLocked = ["nfc50", "nfc51", "nfc52", "nfc53"]
    /// Solo con un codice: niente torneo, niente diploma, e non contano per il premio finale.
    static let codeOnly = ["nfc54", "nfc55", "nfc56", "nfc57", "nfc58", "nfc59", "nfc60", "nfc61", "nfc62", "nfc63"] + hidden
    /// Finche' non ce l'ha, a un collega non si dice nemmeno che c'e'.
    static let hidden = ["nfc67"] + gods + fresh
    /// Personaggi del menu nuovo (seconda e terza pagina della scelta): si aprono tutti insieme col loro codice, nella scelta ci si arriva con la freccia.
    static let fresh = (72...260).filter { ![211, 212, 218, 219, 221].contains($0) }.map { "nfc\($0)" }      // con posto per chi arriva dopo; quei cinque sono nutrie, di tutti da subito
    /// Boss finale del torneo: ogni volta che lo si batte se ne sblocca una, nell'ordine (l'ultima e' il vestito bianco della terza).
    static let gods = ["nfc68", "nfc69", "nfc70", "nfc71"]
    /// Modo per bambini del gioco (nomi e frasi addolciti): si cambia dal menu del gioco, e per uscirne serve il codice.
    static var dotrina: Bool {
        get { return UserDefaults.standard.bool(forKey: "hp.nfc.dotrina") }
        set { UserDefaults.standard.set(newValue, forKey: "hp.nfc.dotrina") }
    }
    static let cpuWinsNeeded = 10, giftsNeeded = 10, colleaguesNeeded = 5

    // --- progressi di questo Mac

    struct Progress: Codable {
        var beaten: [String] = []      // id dei Mac dei colleghi battuti in sfida
        var perfect = 0                // vittorie senza subire danni
        var cpuHard = 0                // vittorie contro il computer al livello difficile
        var plotter = false            // Plotterone battuto nel livello bonus
        var magnificator: Bool?        // Magnificator S battuto rifacendo il livello bonus (facoltativo, come gli altri campi nuovi)
        var amplificator: Bool?        // Amplificator, idem, giocando con uno della band
        var paidInGame = 0             // gettoni pagati perdendo le sfide (non contano come regali)
        var diploma: Bool?             // promosso alla Scuola di rissa
        var gift: String?              // nutria scelta come premio del diploma
        var all: Bool?                 // codice di sblocco: tutte le nutrie (i progressi veri restano contati a parte)
        var codes: [String]?           // nutrie sbloccate con un codice
        var duels: [String]?           // nutrie segrete vinte in 1 contro 1 a chi li stava usando
        var god: Int?                  // quante volte si e' battuto il boss finale del torneo (facoltativo, da 0 a 4 conta per gli sblocchi)
        var tournament: [String]?      // personaggi dei colleghi battuti in torneo (facoltativo: i progressi gia' salvati non ce l'hanno)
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
            // prima nome e cognome, poi soprannome, poi solo nome (chi si chiama come un altro ma ha un soprannome suo prende il personaggio del soprannome)
            var pick: String? = nil
            for key in [full, short, first] where pick == nil && !key.isEmpty {
                pick = colleagues.first(where: { $0.names.contains(key) })?.id ?? fullNames[mark(key)]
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
        if p.all == true { return Set(NFCGame.characters().map { $0.id }).subtracting(fresh).union(p.codes ?? []) }      // il codice di tutte le nutrie non svela il menu nuovo
        var s = Set(NFCGame.characters().filter { !$0.secret }.map { $0.id })
        if let mine = map[AppCore.shared.myId] { s.insert(mine) }
        for b in p.beaten { if let c = map[b] { s.insert(c) } }
        s.formUnion(p.tournament ?? [])
        s.formUnion(p.codes ?? [])
        if let g = p.gift { s.insert(g) }
        if p.plotter { s.insert(plotterone) }
        if p.magnificator == true { s.insert(magnificator) }
        if p.amplificator == true { s.insert(amplificator) }
        if p.cpuHard >= cpuWinsNeeded { s.insert(ciccio) }
        if p.perfect >= 1 { s.insert(fantasma) }
        if giftsGiven() >= giftsNeeded { s.insert(babbo) }
        if Set(p.beaten).count >= colleaguesNeeded { s.insert(granNutria) }
        // i due cyborg non contano: chi aveva gia' il premio finale non lo deve perdere
        let others = Set(NFCGame.characters().map { $0.id }).subtracting(doubleLocked).subtracting(codeOnly).subtracting(cyborgs)
        s.subtract(doubleLocked)
        s.subtract(Set(codeOnly).subtracting(p.codes ?? []))
        s.formUnion(p.duels ?? [])
        s.formUnion(gods.prefix(min(gods.count, max(0, p.god ?? 0))))
        if others.count > 1 && others.isSubset(of: s) { s.formUnion(doubleLocked) }
        return s
    }

    /// Id dei personaggi sbloccati, separati da virgola (viaggiano con la sfida).
    static func availableIds() -> String { return available().map { $0.id }.joined(separator: ",") }

    /// Personaggi selezionabili, nell'ordine del gioco.
    static func available() -> [(id: String, name: String, secret: Bool)] {
        let u = unlocked()
        return NFCGame.characters().filter { u.contains($0.id) }
    }

    /// Come si sbloccano i personaggi che questo Mac non ha ancora (testi per la schermata di scelta).
    static func hints() -> [String: String] {
        let u = unlocked()
        var out: [String: String] = [:]
        for c in NFCGame.characters() where !u.contains(c.id) && !hidden.contains(c.id) { out[c.id] = howTo(c.id) }
        return out
    }

    /// Premio del diploma: "si" mai diplomato, "attesa" diplomato e premio da scegliere, "" gia' scelto.
    static var prize: String { let p = progress; return p.gift != nil ? "" : p.diploma == true ? "attesa" : "si" }
    static func takePrize(_ id: String) {
        guard prize == "attesa", !doubleLocked.contains(id), !codeOnly.contains(id), !cyborgs.contains(id), !unlocked().contains(id), NFCGame.characters().contains(where: { $0.id == id }) else { return }
        update { $0.gift = id }
    }

    /// Codice di sblocco (nil = tutte le nutrie). L'elenco lo mostra il gioco: qui niente avvisi, sarebbero uno per nutria.
    static func redeem(_ ids: [String]?) {
        var p = progress
        if let ids = ids {
            let known = Set(NFCGame.characters().map { $0.id })
            p.codes = Set(p.codes ?? []).union(ids.filter { known.contains($0) }).sorted()
        } else { p.all = true }
        progress = p
        publish()
    }

    /// Elenco aggiornato per una finestra del gioco gia' aperta.
    static func forPage() -> [String: Any] { return ["t": "sbloccati", "miei": available().map { $0.id }, "come": hints(), "premio": prize] }

    /// Come si sblocca un personaggio (per l'elenco della collezione).
    static func howTo(_ id: String) -> String {
        if let c = colleagues.first(where: { $0.id == id }) {
            let map = characterMap()
            if let who = map.first(where: { $0.value == c.id })?.key {
                return "batti " + AppCore.shared.displayName(who) + " in una sfida, o il suo personaggio in torneo"
            }
            return "battilo in torneo, o batti il collega in una sfida (personaggio non ancora assegnato)"
        }
        if doubleLocked.contains(id) {
            let others = NFCGame.characters().filter { !doubleLocked.contains($0.id) && !codeOnly.contains($0.id) && !cyborgs.contains($0.id) }, u = unlocked()
            return "batti in 1 contro 1 chi la sta usando, o sblocca tutte le altre nutrie (\(others.filter { u.contains($0.id) }.count)/\(others.count))"
        }
        if codeOnly.contains(id) { return "serve un codice, o batti in 1 contro 1 chi la sta usando" }
        let p = progress
        switch id {
        case plotterone: return "battilo nel livello bonus del plotter"
        case magnificator: return unlocked().contains(plotterone) ? "rifai la sfida di Plotterone: ghe xe na sorpresa" : "prima batti Plotterone, po' rifai la sfida"
        case amplificator: return "rifai la sfida di Plotterone con uno della band"
        case ciccio: return "vinci \(cpuWinsNeeded) partite contro il computer a livello difficile (\(min(p.cpuHard, cpuWinsNeeded))/\(cpuWinsNeeded))"
        case fantasma: return "vinci una partita senza subire danni (contro il computer almeno a livello normale)"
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

/// Il primo clic vale anche se la finestra non è attiva.
private final class NFCWebView: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { return true }
}

private final class NFCInviteProxy: NSObject, WKScriptMessageHandler {
    weak var target: NFCRetroPanel?
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { target?.received(m.body) }
}

/// Invito in arrivo ("!! NUOVO SFIDANTE !!", SÌ/NO) o attesa della risposta (ANNULLA).
/// Compare mentre si lavora: non prende mai la tastiera da solo, altrimenti un Invio scritto in un altro programma
/// accetterebbe la sfida.
/// onButton(0) = accetta (o annulla, in attesa), onButton(1) = rifiuta; onTimeout allo scadere.
final class NFCRetroPanel: NSObject, WKNavigationDelegate {
    private let panel: NFCKeyPanel
    private let web: WKWebView
    private let proxy = NFCInviteProxy()
    private var timer: Timer?
    private var left: Int
    private var done = false
    var onButton: ((Int) -> Void)?
    var onTimeout: (() -> Void)?

    init(_ config: [String: Any], seconds: Int) {
        left = seconds
        let conf = WKWebViewConfiguration()
        if #available(macOS 10.12, *) { conf.mediaTypesRequiringUserActionForPlayback = [] }
        let js = (try? JSONSerialization.data(withJSONObject: config)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        conf.userContentController.addUserScript(WKUserScript(source: "window.INVITO = \(js);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let frame = NSRect(x: 0, y: 0, width: 520, height: 324)
        web = NFCWebView(frame: frame, configuration: conf)
        panel = NFCKeyPanel(contentRect: frame, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        super.init()
        proxy.target = self
        conf.userContentController.add(proxy, name: "nfcInvito")
        web.navigationDelegate = self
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
        panel.initialFirstResponder = web
        panel.orderFrontRegardless()
        let tm = Timer(timeInterval: 1, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
    }
    private func tick() {
        left -= 1
        if left <= 0 && !done { done = true; close(); onTimeout?() }
    }
    /// Invito rimasto senza pagina: vale come scaduto.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        guard !done else { return }
        done = true
        close()
        onTimeout?()
    }
    fileprivate func received(_ body: Any) {
        guard !done, let o = body as? [String: Any] else { return }
        switch o["t"] as? String {
        case "scelta":
            done = true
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

/// Sopra tutto lo schermo, trasparente e attraversabile dai clic, circa 13 secondi. Non parte se lo schermo è duplicato
/// o c'è una chiamata in corso, e non parte per gli inviti scaduti senza risposta.
enum NFCRifiuto {
    private static var win: NSWindow?

    static func show(da name: String) {
        guard win == nil, let dir = NFCGame.dir, let screen = NSScreen.main else { return }
        if NFCCenter.pleaseDoNotDisturb { return }
        let conf = WKWebViewConfiguration()
        if #available(macOS 10.12, *) { conf.mediaTypesRequiringUserActionForPlayback = [] }
        let js = (try? JSONSerialization.data(withJSONObject: ["da": name, "mio": NFCGame.startCharacter(), "muto": !AppCore.shared.soundsOn] as [String: Any])).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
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
        DispatchQueue.main.asyncAfter(deadline: .now() + 13.5) {
            win?.orderOut(nil)
            (win?.contentView as? WKWebView)?.loadHTMLString("", baseURL: nil)
            win = nil
        }
    }
}
