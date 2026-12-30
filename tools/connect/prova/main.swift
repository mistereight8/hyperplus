import Cocoa

// Prova del lato Mac di Connect su macOS vero, contro il Hub vero: Hyper+ senza finestre, con dati di prova.
// Uso: provaconnect <indirizzo del Hub> <codice del NAS> <cartella di lavoro>. Le finestre di conferma si premono da sole.
let arg = CommandLine.arguments
let work = URL(fileURLWithPath: arg[3], isDirectory: true)
func say(_ s: String) { print(s); fflush(stdout) }

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
UserDefaults.standard.set(arg[1], forKey: "hp.connect.url")
let core = AppCore.shared
core.store.settings.myName = "Prova Mac"
core.store.settings.teams = ["signorotto"]
core.store.settings.receiveFolder = work.path
SharedDB.shared.myId = core.myId
SharedDB.shared.myName = "Prova Mac"
SharedDB.shared.teams = ["signorotto"]

func iso(_ d: Int) -> String { return DateText.iso.string(from: Date().addingTimeInterval(Double(d) * 86400)) }
let db = SharedDB.shared
db.set(UUID().uuidString, col: "todo", ["_del": "0", "_team": "signorotto", "lavoro": "Prospetti di prova", "progetto": "Casa di prova", "entro": iso(1), "assegnatoId": core.myId, "assegnato": "Prova Mac"])
db.set(UUID().uuidString, col: "todo", ["_del": "0", "_team": "eight", "lavoro": "Di un altro reparto"])
let pr = UUID().uuidString
db.set(pr, col: "pratiche", ["_del": "0", "nome": "Pratica di prova", "progetto": "Casa di prova", "tipo": "PdC", "stato": "Rilasciata", "approvazione": iso(-360)])
let ig = UUID().uuidString, ig2 = UUID().uuidString, cs = UUID().uuidString
db.set(ig, col: "pratiche", ["_del": "0", "nome": "Con integrazioni", "stato": "Integrazione richiesta", "integraEntro": iso(5)])
db.set(ig2, col: "pratiche", ["_del": "0", "nome": "Integrazioni consegnate", "stato": "Depositata", "integraEntro": iso(2)])
db.set(cs, col: "todo", ["_del": "0", "_team": "signorotto", "lavoro": "Tavole esecutive", "fatto": "0", "consegna": iso(1), "oraConsegna": "12:00", "elaborati": "14/18", "assegnatoId": core.myId, "assegnato": "Prova Mac"])
say(Pratica.conTermine(Rec(id: "x", col: "pratiche", f: [:]), iso(3)) == ["stato": "Integrazione richiesta"] && Pratica.conTermine(db.recs[ig]!, iso(3)).isEmpty ? "ok   il termine porta la pratica in attesa di integrazioni" : "FAIL stato dal termine")
say(core.displayName("mai-visto") == "Collega" && core.title(ConvRef(kind: .direct, id: "mai-visto")) == "Collega" ? "ok   collega sconosciuto: un nome generico, niente blocco" : "FAIL nome di un collega sconosciuto")
Decisioni.shared.register(convKey: "all:all", voce: "Rivestimento", testo: "Legno", msgId: nil, pratica: nil)
Decisioni.shared.register(convKey: "all:all", voce: "rivestimento", testo: "Intonaco", msgId: nil, pratica: "Pratica di prova")
var imgs: [URL] = []
for (i, c) in [NSColor.red, .green, .blue].enumerated() {
    let im = NSImage(size: NSSize(width: 900, height: 600))
    im.lockFocus(); c.setFill(); NSRect(x: 0, y: 0, width: 900, height: 600).fill(); im.unlockFocus()
    let u = work.appendingPathComponent("img\(i).png")
    try! NSBitmapImageRep(data: im.tiffRepresentation!)!.representation(using: .png, properties: [:])!.write(to: u)
    imgs.append(u)
}
let c = ConvRef.all
Votazioni.shared.create(kind: "confronto", title: "Quale facciata", urls: imgs, blind: true, in: c)
Votazioni.shared.create(kind: "match", title: "Atmosfere", urls: imgs, blind: true, in: c)
Votazioni.shared.create(kind: "confronto", title: "Per voci", urls: imgs, blind: false, aspects: ["Pavimento", "Luci"], in: c)
app.windows.forEach { $0.orderOut(nil) }

// ---------- solidità: archivi, coda, trasferimenti
func ok(_ b: Bool, _ what: String) { say((b ? "ok   " : "FAIL ") + what) }
let store = core.store
func spin(_ s: Double) { RunLoop.main.run(until: Date().addingTimeInterval(s)) }
func onDisk<T: Decodable>(_ n: String, _ t: T.Type) -> T? { return (try? Data(contentsOf: store.dir.appendingPathComponent(n))).flatMap { try? JSONDecoder().decode(t, from: $0) } }
let big = ConvRef(kind: .group, id: "prova-grande")
var many: [ChatItem] = []
for i in 0..<9000 {
    var it = ChatItem(id: "m\(i)", date: Date(), fromId: i % 3 == 0 ? core.myId : "x\(i % 14)", fromName: "Persona \(i % 14)", text: "Messaggio di prova numero \(i) con un po' di *testo* e un indirizzo www.esempio.it",
                      fileName: nil, filePath: nil, fileSize: nil, outgoing: i % 3 == 0)
    if it.outgoing { it.total = 14; it.delivered = 14; it.readBy = (0..<14).map { "persona-\($0)-\(UUID().uuidString)" } }
    many.append(it)
}
store.history[big.key] = many
let t0 = Date(); _ = try? JSONEncoder().encode(store.history); let enc = Date().timeIntervalSince(t0)
let t1 = Date(); for _ in 0..<29 { store.history[big.key]?[0].delivered += 1; store.save() }; let quick = Date().timeIntervalSince(t1)
say(String(format: "     storico di 9000 messaggi: prima ogni salvataggio fermava l'app per %.0f ms; ora 29 di fila la fermano in tutto %.1f ms", enc * 1000, quick * 1000))
spin(3); store.drain(); spin(0.5)
ok(onDisk("history.json", [String: [ChatItem]].self)?[big.key]?.first?.delivered == store.history[big.key]?.first?.delivered, "l'ultimo salvataggio raggruppato è quello giusto")
store.unread.insert("prova"); store.save(); store.flushNow()
ok(onDisk("unread.json", [String].self)?.contains("prova") == true, "uscendo si scrive tutto"); store.unread.remove("prova")
Archivio.frozen = true; store.unread.insert("vietato"); store.flushNow()
ok(onDisk("unread.json", [String].self)?.contains("vietato") == false, "durante un ripristino o un reset nessuno scrive"); Archivio.frozen = false; store.unread.remove("vietato")
store.history[big.key] = nil
ok(AppCore.volumeMissing("/Volumes/DiscoCheNonCe/a/b.pdf") && !AppCore.volumeMissing("/tmp/x") && !AppCore.volumeMissing("/Volumes"), "disco di rete non collegato riconosciuto")

// oltre il limite: i vecchi vanno in "storico", i fissati restano
let lim = ConvRef(kind: .direct, id: "prova-limite")
store.peers["prova-limite"] = Peer(id: "prova-limite", name: "Prova Limite")
store.history[lim.key] = (0..<2199).map { i in var it = ChatItem(id: "v\(i)", date: Date(), fromId: "prova-limite", fromName: "Prova", text: "\(i)", fileName: nil, filePath: nil, fileSize: nil, outgoing: false); it.pinned = i == 5 ? true : nil; return it }
core.sendText("uno", to: lim); core.sendText("due", to: lim)
let now = store.history[lim.key] ?? []
store.drain()
let arch = (try? String(contentsOf: store.dir.appendingPathComponent("storico/direct_prova-limite.jsonl"), encoding: .utf8))?.split(separator: "\n").count ?? 0
ok(now.count == 2001 && now.contains { $0.id == "v5" } && !now.contains { $0.id == "v0" } && arch == 200, "oltre 2200 messaggi: \(arch) archiviati, fissato rimasto")
ok(onDisk("queue.json", [QueuedSend].self)?.filter { $0.peerId == "prova-limite" }.count == 2, "messaggi per un collega spento già scritti in coda")
// file sparito dal disco del server: resta in coda
let q0 = store.queue.count
core.queueFile(WireHeader(type: "file", fromId: core.myId, fromName: "x"), file: URL(fileURLWithPath: "/Volumes/DiscoCheNonCe/tavola.pdf"), to: "prova-limite")
ok(store.queue.count == q0 + 1, "file su un disco non collegato: resta in coda")
core.forgetPeer("prova-limite"); store.history[lim.key] = nil
ok(!store.queue.contains { $0.peerId == "prova-limite" }, "dimenticando un collega la sua coda si svuota")

// due Mac nello stesso programma: un file da 60 MB passa intero, uno che non c'è fallisce subito
let a = PeerService(), b = PeerService(), inbox = work.appendingPathComponent("arrivi", isDirectory: true)
try? FileManager.default.createDirectory(at: inbox, withIntermediateDirectories: true)
a.myId = "prova-a"; b.myId = "prova-b"; a.receiveFolder = inbox; b.receiveFolder = inbox
var got: URL?, sent: Bool?, headers = 0
b.onFile = { _, u in got = u }; b.onHeader = { _ in headers += 1 }
b.start(); a.start()
for _ in 0..<40 where !a.isOnline("prova-b") { spin(0.25) }
if a.isOnline("prova-b") {
    var bytes = Data(count: 60 << 20); bytes.withUnsafeMutableBytes { p in arc4random_buf(p.baseAddress, p.count) }
    let src = work.appendingPathComponent("grande.bin"); try! bytes.write(to: src)
    var h = WireHeader(type: "file", fromId: "prova-a", fromName: "A"); h.fileName = "grande.bin"
    let t = Date()
    a.send(to: "prova-b", header: h, fileURL: src, label: "", key: "k1") { sent = $0 }
    a.send(to: "prova-b", header: WireHeader(type: "text", fromId: "prova-a", fromName: "A"), fileURL: nil, label: "") { _ in }
    for _ in 0..<120 where sent == nil || got == nil { spin(0.25) }
    ok(sent == true && got.flatMap { Connect.sha256(file: $0) } == Connect.sha256(bytes) && headers == 1, String(format: "file da 60 MB arrivato intero in %.1f s, con un messaggio nel mezzo", Date().timeIntervalSince(t)))
    var failed: Bool?
    a.send(to: "prova-b", header: h, fileURL: work.appendingPathComponent("non-c-e.bin"), label: "", key: "k2") { failed = $0 }
    for _ in 0..<40 where failed == nil { spin(0.25) }
    ok(failed == false, "file inesistente: l'invio fallisce subito")
} else { say("     due Mac nello stesso programma: su questa macchina Bonjour non li fa vedere, prova saltata") }

// la chat: ridisegno di 400 messaggi con risposte
let chat = ChatWindowController.shared
let tg = Date(); for i in 0..<400 { _ = ChatWindowController.formatted("Messaggio \(i) con *testo* e www.esempio.it", body: NSParagraphStyle.default) }
say(String(format: "     testo di 400 messaggi preparato in %.0f ms", Date().timeIntervalSince(tg) * 1000)); _ = chat
let f = ChatWindowController.formatted("a *b* _c_ `d` ||e|| www.esempio.it", body: NSParagraphStyle.default)
ok(f.string == "a b c d e www.esempio.it" && f.attribute(.link, at: f.length - 3, effectiveRange: nil) != nil, "formattazione dei messaggi invariata")

/// Testi e pulsanti di una finestra di avviso.
func walk(_ v: NSView, _ f: (NSView) -> Void) { f(v); v.subviews.forEach { walk($0, f) } }
let press = Timer(timeInterval: 0.3, repeats: true) { _ in
    guard let w = app.modalWindow, let v = w.contentView else { return }
    var texts = "", buttons: [NSButton] = []
    walk(v) { x in
        if let b = x as? NSButton { buttons.append(b) } else if let t = x as? NSTextField { texts += t.stringValue + "\n" } else if let t = x as? NSTextView { texts += t.string + "\n" }
    }
    if let r = texts.range(of: "[0-9]{3} [0-9]{3}", options: .regularExpression) {
        try? texts[r].replacingOccurrences(of: " ", with: "").write(to: work.appendingPathComponent("codice.txt"), atomically: true, encoding: .utf8)
    }
    (buttons.first { $0.title == "Collega" } ?? buttons.first { $0.title == "OK" })?.performClick(nil)
}
RunLoop.main.add(press, forMode: .common)
RunLoop.main.add(press, forMode: .modalPanel)

Connect.shared.start()
Connect.shared.enroll(code: arg[2])
var asked = false, last = ""
Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { _ in
    if Connect.shared.status != last { last = Connect.shared.status; say("Connect: " + last) }
    if Connect.shared.linked && !asked { asked = true; DispatchQueue.main.async { Connect.shared.startPhonePairing() } }
    let f = work.appendingPathComponent("scadenze")
    if FileManager.default.fileExists(atPath: f.path) { try? FileManager.default.removeItem(at: f); core.checkDeadlines(); core.checkDeadlines()
        try? JSONEncoder().encode((core.store.settings.alertsFired ?? []).map { $0.replacingOccurrences(of: ig, with: "IG").replacingOccurrences(of: ig2, with: "IG2").replacingOccurrences(of: cs, with: "CS") }).write(to: work.appendingPathComponent("avvisi.json")) }
    if FileManager.default.fileExists(atPath: work.appendingPathComponent("basta").path) { exit(0) }
}
say("PRONTO")
app.run()
