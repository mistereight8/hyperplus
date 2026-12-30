import Cocoa

// Fotografa le finestre di Hyper+ con dati di esempio inventati (chiaro e scuro), per controllare la grafica. Uso: vetrina <cartella> <chiaro|scuro>
let out = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true), dark = CommandLine.arguments[2] == "scuro"
let app = NSApplication.shared
app.setActivationPolicy(.regular)
if #available(macOS 10.14, *) { app.appearance = NSAppearance(named: dark ? .darkAqua : .aqua) }
func spin(_ s: Double) { RunLoop.main.run(until: Date().addingTimeInterval(s)) }
UserDefaults.standard.set(false, forKey: "hp.connect.enabled")
let core = AppCore.shared, store = core.store, db = SharedDB.shared
store.settings.myName = "Giulia Rossi"; store.settings.nome = "Giulia"; store.settings.cognome = "Rossi"; store.settings.teams = ["signorotto"]; store.settings.receiveFolder = out.path; store.settings.ruolo = "titolare"
db.myId = core.myId; db.myName = "Giulia Rossi"; db.teams = ["signorotto"]
let who = [("a", "Anna Bianchi"), ("m", "Marco Verdi"), ("s", "Sara Neri"), ("l", "Luca Gallo"), ("e", "Elena Conti")]
for (i, w) in who.enumerated() { var p = Peer(id: w.0, name: w.1); p.color = i; store.peers[w.0] = p }
store.groups["g1"] = WorkGroup(id: "g1", name: "Villa sul Sile", members: [core.myId, "a", "m"], version: 1)
let now = Date()
func item(_ id: String, _ from: String?, _ min: Double, _ t: String) -> ChatItem {
    var x = ChatItem(id: id, date: now.addingTimeInterval(-min * 60), fromId: from ?? core.myId, fromName: who.first { $0.0 == from }?.1 ?? "Giulia Rossi", text: t, fileName: nil, filePath: nil, fileSize: nil, outgoing: from == nil)
    if from == nil { x.total = 3; x.delivered = 3; x.readBy = ["a"] }
    return x
}
let im = NSImage(size: NSSize(width: 900, height: 600), flipped: false) { r in
    NSGradient(starting: NSColor(white: 0.93, alpha: 1), ending: NSColor(white: 0.72, alpha: 1))!.draw(in: r, angle: 90)
    NSColor(white: 0.25, alpha: 1).setFill(); NSRect(x: 160, y: 120, width: 420, height: 230).fill(); NSColor.white.setFill(); for i in 0..<5 { NSRect(x: 190 + i * 78, y: 170, width: 50, height: 120).fill() }
    return true
}
var imgs: [URL] = []
for (i, n) in ["Facciata nord.jpg", "Facciata sud.jpg", "Corte interna.jpg"].enumerated() {
    let u = out.appendingPathComponent(n); let r = NSBitmapImageRep(data: im.tiffRepresentation!)!
    try! r.representation(using: .jpeg, properties: [.compressionFactor: 0.6 + Double(i) * 0.1])!.write(to: u); imgs.append(u)
}
var msgs = [item("1", "a", 190, "Buongiorno. Ho messo in cartella le piante aggiornate del piano terra."), item("2", nil, 184, "Grazie, le guardo prima di mezzogiorno."),
            item("3", "m", 95, "@Giulia puoi controllare la scala?\n- alzata 17 cm\n- pedata 30 cm"), item("4", "s", 60, "La consegna in Comune è spostata a *venerdì* alle 12."), item("5", nil, 42, "Perfetto, avviso io il geologo.")]
var f = item("6", "a", 30, ""); f.text = nil; f.fileName = "Facciata nord.jpg"; f.filePath = imgs[0].path; f.fileSize = 248_000; msgs.append(f)
var g = item("7", nil, 12, "Bella. Tengo questa."); g.reactions = ["👍": ["a", "m"]]; msgs.append(g)
store.history["all:all"] = msgs
store.history["direct:a"] = [item("9", "a", 5, "Hai cinque minuti per la facciata?")]
store.history["group:g1"] = [item("20", "m", 50, "Ho aggiornato il computo."), item("21", "a", 48, "Visto."), item("22", "m", 20, "Domani sopralluogo alle 9.")]
store.unread = ["direct:a", "group:g1"]
if let i = store.history["all:all"]!.firstIndex(where: { $0.id == "3" }) { store.history["all:all"]![i].mention = true }
var vecchio = item("0", "l", 1600, "Il preventivo del serramentista è nella cartella."); vecchio.readSent = true; store.history["all:all"]!.insert(vecchio, at: 0)
store.history["all:all"]!.insert(item("4b", "s", 58, "Porto io le copie."), at: 5)
func day(_ d: Int) -> String { let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"; return f.string(from: now.addingTimeInterval(Double(d) * 86400)) }
for (n, p, t, s, dep, c) in [("Rossi", "Casa sul Sile", "PdC", "In preparazione", 0, 2), ("Condominio Alba", "Ristrutturazione atrio", "CILA", "Integrazione richiesta", -20, 0), ("Neri", "Ampliamento", "SCIA", "In preparazione", 0, 6), ("Studio Medico", "Cambio d'uso", "SCIA", "Rilasciata", -95, 0), ("Gallo", "Barchessa", "PdC", "Depositata", -20, 0), ("Bruni", "Casa bifamiliare", "PdC", "Lavori in corso", -300, 0)] {
    let id = db.create("pratiche", team: "signorotto")
    db.set(id, col: "pratiche", ["nome": n, "progetto": p, "tipo": t, "stato": s, "deposito": dep == 0 ? "" : day(dep), "consegna": c == 0 ? "" : day(c), "elaborati": "Tavole, relazione", "integraEntro": s.hasPrefix("Integ") ? day(9) : "", "approvazione": s == "Rilasciata" ? day(-30) : "", "inizio": s == "Lavori in corso" ? day(-200) : "", "fine": s == "Lavori in corso" ? day(22) : ""])
    db.set(id, col: "pratiche", ["_creato": day(dep == 0 ? -35 : dep - 10)])
}
for (l, a, i, e) in [("Relazione paesaggistica", "Anna Bianchi", "a", 1), ("Render ingresso", "Marco Verdi", "m", 4), ("Computo opere murarie", "Giulia Rossi", core.myId, -1), ("Dettaglio parapetto", "Sara Neri", "s", 12)] {
    let id = db.create("todo", team: "signorotto"); db.set(id, col: "todo", ["lavoro": l, "assegnato": a, "assegnatoId": i, "entro": day(e), "progetto": "Casa sul Sile", "_creato": day(-14)])
}
let status = StatusController()
func posizione(_ name: String) {
    func scrolls(_ v: NSView) { if let s = v as? NSScrollView, s.documentView is NSTextView { print("\(name): scorrimento \(Int(s.contentView.bounds.minY))-\(Int(s.contentView.bounds.maxY)) su \(Int(s.documentView!.frame.height))") }; v.subviews.forEach(scrolls) }
    for w in app.windows where w.isVisible { if let c = w.contentView { scrolls(c) } }
}
func shot(_ name: String, _ size: NSSize? = nil, _ open: () -> Void) {
    let before = Set(app.windows.filter { $0.isVisible }.map { $0.windowNumber })
    open()
    if name.hasPrefix("chat") { for _ in 0..<6 { posizione(name + " apertura"); spin(0.2) } } else { spin(1.2) }
    guard let w = app.windows.filter({ $0.isVisible && !before.contains($0.windowNumber) && $0.frame.width > 150 }).max(by: { $0.frame.width < $1.frame.width }) else { print("nessuna finestra: \(name)"); return }
    if let s = size { _ = w.delegate?.windowWillResize?(w, to: s); w.setContentSize(s); if name.hasPrefix("chat") { posizione(name + " allargata") }; spin(0.6) }
    if name.hasPrefix("chat") { posizione(name + " misurata") }
    guard let v = w.contentView?.superview ?? w.contentView, let r = v.bitmapImageRepForCachingDisplay(in: v.bounds) else { return }
    v.cacheDisplay(in: v.bounds, to: r)
    let bg = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: r.pixelsWide, pixelsHigh: r.pixelsHigh, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bg)
    (dark ? NSColor(white: 0.13, alpha: 1) : NSColor.white).setFill(); let all = NSRect(x: 0, y: 0, width: r.pixelsWide, height: r.pixelsHigh); all.fill(); r.draw(in: all)
    NSGraphicsContext.restoreGraphicsState()
    let t = Array(bg.representation(using: .jpeg, properties: [.compressionFactor: 0.8])!.base64EncodedString())
    stride(from: 0, to: t.count, by: 2000).forEach { print("IMG_\(name)_\(dark ? "scuro" : "chiaro") " + String(t[$0..<min($0 + 2000, t.count)])) }
    fflush(stdout); w.close(); spin(0.3)
}
shot("chat", NSSize(width: 1180, height: 820)) { ChatWindowController.shared.show(convKey: "all:all") }
shot("pratiche", NSSize(width: 1180, height: 480)) { RecordWindowController.pratiche.show() }
shot("dafare", NSSize(width: 1180, height: 440)) { RecordWindowController.todo.show() }
shot("radar") { RadarWindow.show() }
shot("perme") { PerMeWindow.shared.show() }
shot("tools") { HyperToolsWindow.show(fromConv: nil) }
if !dark {
    core.store.settings.myName = "Giulia Rossi"
    Votazioni.shared.create(kind: "confronto", title: "Quale facciata", urls: Array(imgs.prefix(2)), blind: false, in: .all); spin(8)
    app.windows.filter { $0.isVisible && $0.styleMask.contains(.closable) }.forEach { $0.close() }; spin(0.5)
    if let p = Votazioni.shared.tutte.first { Votazioni.shared.vote(p.id, choice: 1); shot("votazione") { PollWindowController.open(p.id) } }
    let d0 = Decision(id: "d1", convKey: "all:all", voce: "Pavimento atrio", testo: "Seminato veneziano, fondo chiaro", by: "a", byName: "Anna Bianchi", date: now.addingTimeInterval(-86400), pratica: "Condominio Alba")
    var dh = WireHeader(type: "decision", fromId: "a", fromName: "Anna Bianchi"); dh.decision = d0; dh.conv = .all; dh.date = now; Decisioni.shared.receive(dh); spin(0.5)
    shot("decisioni") { DecisioniWindowController.shared.show(convKey: "all:all") }
    shot("pinboard") { PinboardWindow.show() }
    shot("pianta") { PiantaWindow.shared.show() }
    if let f = imgs.first { shot("lavagna") { LavagnaWindowController.open(path: f.path, convKey: "all:all", msgId: nil, author: "a") } }
    shot("annuncio") { AnnouncePanel.shared.show() }
    shot("chat-persona", NSSize(width: 1080, height: 640)) { ChatWindowController.shared.show(convKey: "direct:a") }
    var hh = WireHeader(type: "handoff", fromId: "a", fromName: "Anna Bianchi"); hh.conv = ConvRef(kind: .direct, id: "a"); hh.date = now
    hh.handoff = HandoffNote(id: "h1", from: "a", fromName: "Anna Bianchi", to: core.myId, text: "La relazione è quasi finita: manca il paragrafo sui materiali.", tasks: ["Rileggere il capitolo 3", "Chiamare il geologo"], files: ["Relazione.pdf"], date: now.addingTimeInterval(-50000)); Handoff.shared.receive(hh); spin(1)
    shot("consegne") { HandoffWindow.show() }
}
exit(0)
