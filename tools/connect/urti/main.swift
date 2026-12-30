import Cocoa
import WebKit

// Cerca di far cadere Hyper+: messaggi di rete senza senso, file rovinati, finestre strapazzate, numeri assurdi negli strumenti, giochi uccisi.
// Se il programma si chiude, l'ultimo passo scritto in "ultimo.txt" e il rapporto di sistema dicono dove.
// Uso: urti <rete|file|strumenti|gioco|audio> <seme> <cartella>
let mode = CommandLine.arguments[1], seed = UInt64(CommandLine.arguments[2])!, work = URL(fileURLWithPath: CommandLine.arguments[3], isDirectory: true)
func say(_ s: String) { print(s); fflush(stdout) }
struct Caso { var s: UInt64
    mutating func next() -> UInt64 { s = s &* 6364136223846793005 &+ 1442695040888963407; return (s >> 33) ^ s >> 7 }
    mutating func n(_ k: Int) -> Int { return Int(next() % UInt64(max(1, k))) }
    mutating func si(_ p: Int = 50) -> Bool { return n(100) < p }
    mutating func uno<T>(_ a: [T]) -> T { return a[n(a.count)] }
}
var R = Caso(s: seed &* 977 &+ 13)
let last = work.appendingPathComponent("ultimo.txt")
func step(_ s: String) { try? (mode + " " + String(seed) + "\n" + s).write(to: last, atomically: false, encoding: .utf8) }
func spin(_ s: Double) { RunLoop.main.run(until: Date().addingTimeInterval(s)) }

/// Come l'app vera, ma prima di chiudersi dice il motivo delle eccezioni di sistema.
final class Applicazione: NSApplication {
    @objc(_crashOnException:) func motivo(_ e: NSException) {
        print("ECCEZIONE", e.name.rawValue, String((e.reason ?? "").prefix(700))); e.callStackSymbols.prefix(26).forEach { print("   ", $0) }; fflush(stdout); exit(77)
    }
}
let app: NSApplication = Applicazione.shared
var status: StatusController!
app.setActivationPolicy(.accessory)
UserDefaults.standard.set(false, forKey: "hp.connect.enabled")
/// Qualunque finestra di avviso si chiude da sola, su un pulsante a caso.
func walk(_ v: NSView, _ f: (NSView) -> Void) { f(v); v.subviews.forEach { walk($0, f) } }
let press = Timer(timeInterval: 0.15, repeats: true) { _ in
    guard let w = app.modalWindow, let v = w.contentView else { return }
    var b: [NSButton] = []
    walk(v) { if let x = $0 as? NSButton, x.isEnabled, !x.title.isEmpty, x.action != nil { b.append(x) } }
    if w is NSSavePanel { app.stopModal(withCode: .cancel) } else if b.isEmpty { app.abortModal() } else { b.last?.performClick(nil) }
}
RunLoop.main.add(press, forMode: .common); RunLoop.main.add(press, forMode: .modalPanel)

let core = AppCore.shared
core.store.settings.myName = "Prova"; core.store.settings.nome = "Prova"; core.store.settings.teams = ["signorotto"]; core.store.settings.receiveFolder = work.path; core.store.settings.ruolo = "titolare"
SharedDB.shared.myId = core.myId; SharedDB.shared.teams = ["signorotto"]

let ids = [core.myId, "p1", "p2", "p3", "mai-visto", ""], convs = ["all", "p1", "p2", "g1", "g2", "", "mai-visto"]
let msgs = (0..<40).map { "m\($0)" }
let texts = ["", " ", "ciao", "@Prova guarda", "*g* _c_ `x` ||segreto||", "||", "@", "@@@", "\n\n\n", "- uno\n- due", "@Prova uno\n@Anna due", "https://", "www.a.it http://x.y/z?q=à", "👩‍👩‍👧‍👦🏗️🇮🇹", "e\u{301}\u{301}\u{301}", "\u{200F}עברית العربية", "\u{0}\u{1}", "☕  Caffè?", "/plot", String(repeating: "parola ", count: 3000), String(repeating: "W", count: 9000), "%@ %d %n", "2026-13-45", "2026-02-30", "99:99", "14/0", "-1/-1", "1e400", "nan", "🔔", "👍", "nutria"]
let nums: [Double] = [0, 1, -1, 0.5, 2, 100, -100, 1e9, -1e9, 1e18, 1e300, -1e300, 3.7, 1e-300]
func T() -> String { return R.uno(texts) }
func N() -> Double { return R.uno(nums) }
func I() -> Int { return R.uno([0, 1, -1, 2, 3, 7, 40, 1000, -1000, Int(Int32.max), Int.max / 4, Int.min / 4]) }
func L<X>(_ f: () -> X) -> [X] { return (0..<R.uno([0, 1, 2, 3, 7, 60])).map { _ in f() } }
func conv() -> [String: Any] { return ["kind": R.uno(["all", "group", "direct"]), "id": R.uno(convs)] }
func item() -> [String: Any] {
    return ["id": R.uno(msgs), "kind": R.uno(["image", "postit", "text", "arrow", "quota", "swatch", "link", "boh", ""]), "x": N(), "y": N(), "w": N(), "h": N(), "x2": N(), "y2": N(), "text": T(), "rgba": L(N), "z": N(), "rev": I(), "by": R.uno(ids), "byName": T(),
            "file": T(), "link": T(), "votes": L { R.uno(ids) }, "voteLog": ["p1": N(), "p2": N()], "deleted": R.si(20)]
}
func rec() -> [String: Any] {
    let col = R.uno(["pratiche", "todo", "pianta", "boh"]), keys = ["nome", "progetto", "tipo", "stato", "deposito", "approvazione", "inizio", "fine", "consegna", "oraConsegna", "elaborati", "note", "lavoro", "assegnato", "assegnatoId", "entro", "fatto", "integraEntro", "_team", "_teamPrev", "_del", "_fineAuto", "_fineOrig", "x", "y", "mac", "sfondo", "zona"]
    let vals = texts + ["PdC", "Rilasciata", "Integrazione richiesta", "Sospesa", "2026-12-31", "2027-01-02", "0001-01-01", "9999-12-31", "1", "0", "tutti", "signorotto", "eight"]
    var f: [String: Any] = [:]
    for k in keys where R.si(60) { f[k] = ["v": R.uno(vals), "s": ["c": abs(I()) % 1_000_000, "n": R.uno(ids)], "by": T(), "at": N() / 1e6] }
    return ["id": R.uno(msgs), "col": col, "f": f]
}
func header() -> [String: Any] {
    let types = ["hello", "text", "file", "group", "db", "read", "edit", "delete", "pin", "react", "merge", "spoil", "task", "askack", "ack", "editseen", "knock", "five", "token", "tokstat", "nudge", "decision", "pollvote", "pollnote", "pollclose", "plane", "rvmark", "handoff", "handoffok",
                 "bitem", "bpres", "bcur", "pack", "bye", "ring", "typing", "announce", "waveloop", "toss", "nfc", "boh", ""]
    var h: [String: Any] = ["type": R.uno(types), "fromId": R.uno(["p1", "p2", "p3", "mai-visto-\(R.n(4))"]), "fromName": T()]
    func put(_ k: String, _ v: @autoclosure () -> Any, _ p: Int = 45) { if R.si(p) { h[k] = v() } }
    put("conv", conv(), 80); put("msgId", R.uno(msgs), 85); put("text", T(), 80); put("fileName", T()); put("fileSize", I()); put("date", N() / 1e3, 60); put("team", R.uno(["signorotto", "eight", ""])); put("teams", L { R.uno(["signorotto", "eight", "", "boh"]) }); put("color", I())
    put("avatar", Data([1, 2, 3]).base64EncodedString()); put("avatarHash", T()); put("birthday", R.uno(["", "12-30", "99-99", "x"])); put("ver", I()); put("ids", L { R.uno(msgs) }); put("names", L(T)); put("pin", R.si()); put("replyTo", R.uno(msgs)); put("quote", T()); put("quoteOf", R.uno(msgs)); put("spoiler", R.si())
    put("rocket", R.si()); put("rev", I()); put("mode", R.uno(["foto", "video", "matrix", "natale", "", "boh"])); put("zones", L(T)); put("slide", R.uno(["a/1", "/", "x/y/z", "a/-1", ""])); put("live", T(), 10); put("boardImage", T(), 10); put("caps", L(T)); put("short", T()); put("sala", R.si(10)); put("blob", Data((0..<R.uno([0, 5, 2000, 40000])).map { UInt8($0 & 255) }).base64EncodedString())
    put("group", ["id": R.uno(["g1", "g2", ""]), "name": T(), "members": L { R.uno(ids) } + (R.si(80) ? [core.myId] : []), "version": I()], 60)
    put("db", (0..<R.n(6)).map { _ in rec() }, 50)
    put("decision", ["id": R.uno(msgs), "convKey": R.uno(["all:all", "direct:p1", "x", ""]), "voce": T(), "testo": T(), "by": R.uno(ids), "byName": T(), "date": N() / 1e3, "rev": I(), "revoked": R.si(20), "pratica": T()])
    put("vote", ["poll": R.uno(["v1", "v2", "v3", "x"]), "voter": h["fromId"]!, "choice": I(), "marks": L(I), "picks": L(I), "regions": L { L(N) }, "date": N() / 1e3])
    put("note", ["id": R.uno(msgs), "poll": R.uno(["v1", "v2", "v3"]), "image": I(), "x": N(), "y": N(), "text": T(), "by": h["fromId"]!, "byName": T(), "date": 0])
    put("plane", ["id": R.uno(msgs), "origin": R.uno(ids), "originName": T(), "text": T(), "date": 0, "notes": [], "visited": L { R.uno(ids) }, "back": R.si()])
    put("rmark", ["id": R.uno(msgs), "msgId": R.uno(msgs), "page": I(), "author": R.uno(ids), "authorName": T(), "kind": R.uno(["penna", "freccia", "testo", "rettangolo", "boh"]), "rgba": L(N), "width": N(), "points": L { L(N) }, "text": T(), "date": 0, "rev": I()])
    put("handoff", ["id": R.uno(msgs), "from": R.uno(ids), "fromName": T(), "to": core.myId, "text": T(), "tasks": L(T), "files": L(T), "date": 0, "done": L(I)])
    put("bitem", item()); put("nfc", ["op": R.uno(["sfida", "accetta", "rifiuta", "annulla", "pronto", "via", "boh"]), "match": R.uno(msgs), "pers": T(), "scena": T(), "seme": T()])
    return h
}
var windows: [String] = []
func shake() {
    for w in app.windows where w.isVisible && w.styleMask.contains(.titled) && R.si(40) {
        w.setFrame(NSRect(x: 0, y: 0, width: CGFloat(R.uno([10, 200, 420, 700, 1100, 1800, 3000])), height: CGFloat(R.uno([10, 150, 300, 600, 900, 2000]))), display: true)
    }
}
func open() {
    let k = R.n(16); step("apre \(k)")
    switch k {
    case 0, 1, 2, 3: ChatWindowController.shared.show(convKey: R.uno(["all:all", "direct:p1", "direct:p2", "group:g1", "direct:mai-visto", "x", ""]))
    case 4: RecordWindowController.pratiche.show()
    case 5: RecordWindowController.todo.show()
    case 6: RadarWindow.show()
    case 7: PinboardWindow.show()
    case 8: DecisioniWindowController.shared.show(convKey: R.uno(["all:all", "direct:p1", "boh"]))
    case 9: PollWindowController.open(R.uno(["v1", "v2", "v3", "x"]))
    case 10: PiantaWindow.shared.show()
    case 11: HyperToolsWindow.show(fromConv: nil)
    case 12: PerMeWindow.shared.show()
    case 13: ChatWindowController.shared.showMessage(convKey: "all:all", id: R.uno(msgs))
    case 14: status.menuNeedsUpdate(status.mainMenu)
    default: app.windows.filter { $0.styleMask.contains(.closable) && $0.isVisible }.randomElement()?.performClose(nil)
    }
}

switch mode {
case "rete":
    core.start()
    status = StatusController()
    core.store.peers["p1"] = Peer(id: "p1", name: "Anna Bianchi"); core.store.peers["p2"] = Peer(id: "p2", name: "")
    core.store.groups["g1"] = WorkGroup(id: "g1", name: "Gruppo", members: [core.myId, "p1", "mai-visto"], version: 1)
    var imgs: [URL] = []
    for i in 0..<3 {
        let im = NSImage(size: NSSize(width: 60 + i * 40, height: 50), flipped: false) { r in NSColor.red.setFill(); r.fill(); return true }
        let u = work.appendingPathComponent("i\(seed)-\(i).png"); try! NSBitmapImageRep(data: im.tiffRepresentation!)!.representation(using: .png, properties: [:])!.write(to: u); imgs.append(u)
    }
    var fed = 0
    let end = Date().addingTimeInterval(75)
    while Date() < end {
        for _ in 0..<R.uno([1, 5, 30]) {
            let j = header()
            guard let d = try? JSONSerialization.data(withJSONObject: j), let h = try? JSONDecoder().decode(WireHeader.self, from: d) else { continue }
            try? d.write(to: last)
            fed += 1
            if h.type == "file", R.si(60) {
                let u = work.appendingPathComponent("r\(seed)-\(fed).\(R.uno(["png", "pdf", "zip", "dwg", "txt"]))"); try? Data((0..<200).map { _ in UInt8(R.n(256)) }).write(to: u)
                core.net.onFile?(h, u)
            } else { core.net.onHeader?(h) }
        }
        if R.si(35) { open() }
        if R.si(20) { step("dimensioni"); shake() }
        if R.si(10) { step("invio"); core.sendText(T(), to: R.uno([.all, ConvRef(kind: .direct, id: "p1"), ConvRef(kind: .group, id: "g1"), ConvRef(kind: .direct, id: "mai-visto")])) }
        if R.si(6) { step("file"); core.sendFiles([R.uno(imgs), work.appendingPathComponent("non-c-e")], to: .all) }
        if R.si(5) { step("dimentica"); core.forgetPeer(R.uno(["p1", "p2", "p3", "mai-visto-1"])) }
        if R.si(4) { step("votazione"); Votazioni.shared.create(kind: R.uno(["match", "confronto"]), title: T(), urls: imgs, blind: R.si(), aspects: R.si() ? ["A", "B"] : nil, in: .all) }
        if R.si(4), let p = Votazioni.shared.tutte.randomElement() { step("voto"); Votazioni.shared.vote(p.id, choice: R.n(3), marks: [1, -1, 2]); _ = Votazioni.shared.summaryPDF(p); PollWindowController.open(p.id); _ = ConnectDati.votazione(p) }
        if R.si(5) { step("telefono"); for op in ["lavori", "decisioni", "votazioni", "boh"] { ConnectDati.answer(op, ["id": R.uno(msgs)]) { o in _ = JSONSerialization.isValidJSONObject(o) } } }
        spin(0.03)
    }
    core.store.flushNow()
    say("ok   rete, seme \(seed): \(fed) messaggi senza senso, nessuna chiusura")
case "file":
    func pdf(_ box: String) -> Data { return Data("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[\(box)]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF".utf8) }
    var list: [(String, Data)] = []
    for (i, b) in ["0 0 0 0", "0 0 1e30 1e30", "0 0 -100 -100", "0 0 0.0001 9", "5 5 5 5", "a b c d", "0 0 595 842", "0 0 99999999 1", "-1e9 -1e9 1e9 1e9"].enumerated() { list.append(("strano\(i).pdf", pdf(b))) }
    let good = NSBitmapImageRep(data: NSImage(size: NSSize(width: 300, height: 200), flipped: false) { r in NSColor.blue.setFill(); r.fill(); return true }.tiffRepresentation!)!
    for (e, t) in [("png", NSBitmapImageRep.FileType.png), ("jpg", .jpeg), ("gif", .gif), ("bmp", .bmp), ("tif", .tiff)] {
        let d = good.representation(using: t, properties: [:])!
        list.append(("buono." + e, d)); list.append(("vuoto." + e, Data()))
        for k in 0..<12 { var x = d; if k % 2 == 0 { x = x.prefix(max(1, R.n(x.count))) } else { for _ in 0..<20 where x.count > 0 { x[x.startIndex + R.n(x.count)] = UInt8(R.n(256)) } }; list.append(("rotto\(k)." + e, Data(x))) }
    }
    for e in ["dwg", "docx", "xlsx", "mp4", "zip", "psd", "heic", "webp", "txt"] { list.append(("caso." + e, Data((0..<3000).map { _ in UInt8(R.n(256)) }))) }
    var n = 0
    for (name, d) in list {
        let u = work.appendingPathComponent("\(seed)-" + name); try? d.write(to: u); step(name + " " + d.prefix(120).base64EncodedString()); n += 1
        _ = Anteprime.thumbnail(for: u.path) {}
        _ = Votazioni.imageFile(u); _ = BoardImages.importImage(u, into: work.appendingPathComponent("tavola")); _ = Foto.jpeg(u, side: 800); _ = Connect.sha256(file: u)
        spin(0.05)
        LavagnaWindowController.open(path: u.path, convKey: "all:all", msgId: nil, author: "x"); spin(0.08); app.windows.filter { $0.isVisible && $0.styleMask.contains(.closable) }.forEach { $0.performClose(nil) }
        // un sopralluogo con questi file
        let e = Sopralluoghi.Elenco(id: UUID().uuidString, title: T(), at: N(), end: N(), items: [Sopralluoghi.Voce(n: 1, kind: "foto", at: N(), text: T(), file: u.lastPathComponent), Sopralluoghi.Voce(n: I(), kind: "misura", at: 0, label: T(), value: T(), unit: T()), Sopralluoghi.Voce(n: 3, kind: "nota", at: 0, text: T())], files: [u.lastPathComponent])
        _ = Sopralluoghi.build(e, from: work, root: work.appendingPathComponent("sop"), who: T())
    }
    spin(3)
    say("ok   file, seme \(seed): \(n) file strani o rovinati, nessuna chiusura")
case "strumenti":
    let raw = ["", "0", "-1", "1", "2,5", "1e400", "1e18", "-1e18", "999999999999", "0,0000001", "nan", "inf", "30%", "1:0", "1/0", "15/03/2026", "31/02/2026", "a\nb\n3 4 5", "0 0 0\n0 0 0", "1;2;3\n4;5;6", "#zzzzzz", "#ffffff", "١٢", "🙂", "4x4", "1:200"]
    var runs = 0
    for m in HTCatalog.all { for _ in 0..<60 {
        var t: [String: String] = [:]
        for f in m.fields { if case .choice(let c) = f.kind { t[f.key] = c.isEmpty ? "" : R.uno(c) } else if case .toggle = f.kind { t[f.key] = R.uno(["0", "1"]) } else { t[f.key] = R.uno(raw) } }
        step(m.id + " \(t)")
        let t0 = Date(); _ = HTInputs.run(m, texts: t, units: [:], locks: [], order: []); runs += 1
        if Date().timeIntervalSince(t0) > 3 { say("FAIL lento: \(m.id) \(t)") }
    } }
    for c in ["/pendenza", "/gradini", "/tetto", "/dpi", "/scala", "/calc", "/carta", "/m2", "/"] { for _ in 0..<30 { let s = c + " " + R.uno(raw) + " " + R.uno(raw); step(s); _ = Calcoli.run(s); _ = HTCommands.run(c, [R.uno(raw), R.uno(raw)]) } }
    say("ok   strumenti, seme \(seed): \(runs) calcoli con valori assurdi, nessuna chiusura")
case "gioco":
    guard NFCGame.installed else { say("FAIL gioco non trovato nel pacchetto"); exit(1) }
    var closed = false
    var w: NFCWindowController? = NFCWindowController(match: ["seme": 1], title: "Prova")
    w?.onClose = { closed = true }
    w?.show(); spin(8); step("processo del gioco ucciso")
    let k = Process(); k.executableURL = URL(fileURLWithPath: "/usr/bin/pkill"); k.arguments = ["-9", "-f", "com.apple.WebKit.WebContent"]; try? k.run(); k.waitUntilExit()
    spin(5); w = nil; spin(1)
    say(closed ? "ok   gioco: ucciso il suo processo, Hyper+ resta aperto e chiude solo quella finestra" : "FAIL la finestra del gioco non si è chiusa")
default:
    // audio: su questa macchina può non esserci né microfono né uscita, ed è proprio il caso da provare
    _ = Interfono.shared
    core.start()
    for i in 0..<12 {
        step("audio \(i)")
        var h = WireHeader(type: "announce", fromId: "p\(i)", fromName: "Anna"); h.blob = Data(count: 32000); h.date = Date()
        Interfono.shared.receiveAnnounce(h); spin(0.3); Interfono.shared.replay("p\(i)"); spin(0.2)
    }
    core.store.peers["p1"] = Peer(id: "p1", name: "Anna"); Interfono.shared.begin(.announce, to: ["p1"]); spin(1); Interfono.shared.end(); spin(20)
    say("ok   audio: annunci e microfono senza dispositivi, nessuna chiusura")
}
exit(0)
