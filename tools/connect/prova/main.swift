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
