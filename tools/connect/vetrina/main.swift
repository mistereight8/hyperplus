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
// presenze e assenze: persone e orari inventati, dati direttamente alle finestre (quelli veri sono cifrati e qui non si leggono)
let mesePre = String(day(0).prefix(8)), oggiN = Int(day(0).suffix(2))!
var timbri: [Punch] = []
func timbro(_ i: String, _ n: String, _ g: Int, _ k: String, _ h: String, _ ruolo: String? = nil) {
    let d = mesePre + String(format: "%02d", g)
    var p = Punch(id: "\(i)\(g)\(k)", persona: i, nome: n, team: "signorotto", kind: k, ts: d + "T" + h + ":00", giorno: d); p.ruolo = ruolo; if i == "m" { p.team = Style.bundledLogos.map { String($0.id.dropFirst(5)) }.first { $0 != "signorotto" } ?? "altro" }; timbri.append(p)
}
let lavorativi = (1...oggiN).filter { !Assenze.isWeekend(mesePre + String(format: "%02d", $0)) }
for (k, g) in lavorativi.enumerated() {
    let en = ["08:56", "09:02", "08:51", "09:24", "08:58"], us = ["18:07", "18:15", "17:20", "18:02", "18:34"]
    if k != 3 && k != 4 { timbro("a", "Anna Bianchi", g, "entrata", en[k % 5]); if g != oggiN { timbro("a", "Anna Bianchi", g, "uscita", us[(k + 1) % 5]) } }
    timbro("m", "Marco Verdi", g, "entrata", en[(k + 2) % 5]); if k != 6 && g != oggiN { timbro("m", "Marco Verdi", g, "uscita", us[k % 5]) }
    if k % 4 == 0 { timbro("x", "Paolo Sarti", g, "entrata", "10:10", "collaboratore"); timbro("x", "Paolo Sarti", g, "uscita", "16:40", "collaboratore") }
    for (kind, h) in [("entrata", en[k % 5]), ("uscita", us[k % 5])] where !(kind == "uscita" && (g == oggiN || k == 5)) {
        let d = mesePre + String(format: "%02d", g)
        db.set("tim\(g)\(kind)", col: "timbrature", ["_del": "0", "persona": core.myId, "nome": "Giulia Rossi", "kind": kind, "giorno": d, "ts": d + "T" + h + ":00"])
    }
}
func assenza(_ id: String, _ i: String, _ n: String, _ t: String, _ a: String, _ b: String, _ st: String, _ mot: String? = nil, _ da: String? = nil, _ al: String? = nil, _ chi: String? = nil, _ nota: String? = nil) -> Absence {
    return Absence(id: id, persona: i, nome: n, team: "signorotto", ruolo: nil, tipo: t, dal: a, al: b, oraDa: da, oraA: al, motivo: mot, creata: day(-3) + "T10:20:00", stato: st, decisoDa: chi, decisoIl: nil, nota: nota)
}
let gg = lavorativi.map { mesePre + String(format: "%02d", $0) }
func rol(_ x: Absence, _ c: String) -> Absence { var y = x; y.causale = c; return y }
let assenti = [assenza("f1", "a", "Anna Bianchi", "ferie", gg.count > 4 ? gg[3] : gg[0], gg.count > 4 ? gg[4] : gg[0], "approvata", nil, nil, nil, "Giulia"),
               assenza("f2", "m", "Marco Verdi", "permesso", day(6), day(6), "in attesa", "Visita dal dentista", "09:00", "11:00"),
               assenza("f3", "s", "Sara Neri", "ferie", day(12), day(16), "in attesa"),
               assenza("f4", "l", "Luca Gallo", "altro", day(20), day(20), "rifiutata", "Trasloco", nil, nil, "Giulia", "consegna in Comune"),
               assenza("f6", "a", "Anna Bianchi", "smart", gg.count > 9 ? gg[8] : gg[0], gg.count > 9 ? gg[9] : gg[0], "approvata", nil, nil, nil, "Giulia"),
               rol(assenza("f7", "a", "Anna Bianchi", "permesso", gg.count > 1 ? gg[1] : gg[0], gg.count > 1 ? gg[1] : gg[0], "approvata", nil, "17:20", "18:00", "Giulia"), "rol"),
               assenza("f5", "a", "Anna Bianchi", "malattia", day(-14), day(-13), "comunicata")]
let chiusure = [Closure(id: "c1", nome: "Epifania", dal: day(7), al: day(7), by: "Giulia Rossi", at: day(-9)), Closure(id: "c2", nome: "Ferie d'agosto", dal: day(225), al: day(239), by: "Giulia Rossi", at: day(-9))]
provePresenze()
func orario(_ i: String, _ n: String, _ g: [String], _ t: Int = 5) -> OrarioPersona { return OrarioPersona(id: i, nome: n, dal: day(-300), giorni: g, pausa: 60, tolleranza: t, passo: 1, by: "Giulia Rossi") }
let pieno = "9-13 14-18"
func con(_ x: OrarioPersona, _ soc: String?, _ buono: Int?, tutti: Bool = false) -> OrarioPersona { var y = x; y.societa = soc; y.buono = buono; if tutti { y.comeTutti = true }; return y }
let mezzo = "8:30-12:30 13:30-17:30"
let orari = [orario("*", "", [pieno, pieno, pieno, pieno, pieno, "", ""]), con(orario("a", "Anna Bianchi", [pieno, pieno, pieno, pieno, "9-13", "", ""]), "superconnective", 240),
             con(orario("m", "Marco Verdi", ["9-13", "9-13", "", "9-13", "9-13", "", ""], 10), "signorotto", 240), con(orario("l", "Luca Gallo", [mezzo, mezzo, mezzo, mezzo, "8:30-12:30", "", ""]), "eightoclock", nil),
             con(orario("s", "Sara Neri", [pieno, pieno, pieno, pieno, pieno, "", ""]), "superconnective", 240, tutti: true)]
ResocontoWindowController.shared.fonte = { (timbri, assenti, [], Regole(orari)) }
OrariWindowController.shared.fonte = { ([("a", "Anna Bianchi"), ("e", "Elena Conti"), ("l", "Luca Gallo"), ("m", "Marco Verdi"), ("s", "Sara Neri")].map { (id: $0.0, name: $0.1) }, orari) }
shot("accessi") { PresenzeWindowController.shared.show() }
shot("resoconto") { ResocontoWindowController.shared.apri(persona: "a") }
shot("orari") { OrariWindowController.shared.apri() }
if !dark {
    // la scelta dell'aspetto a finestre aperte: si passa da chiaro a scuro e si fotografa la stessa finestra
    let barra = NSStatusBar.system.statusItem(withLength: 20)
    func nome() -> String { if #available(macOS 10.14, *) { return barra.button?.effectiveAppearance.bestMatch(from: [.aqua, .darkAqua])?.rawValue ?? "?" }; return "?" }
    spin(0.3); let prima = nome()
    shot("aspetto-resoconto") { ResocontoWindowController.shared.apri(persona: "a"); spin(0.8); Aspetto.scegli(.scuro) }
    shot("aspetto-chat", NSSize(width: 1080, height: 640)) { ChatWindowController.shared.show(convKey: "all:all"); spin(0.4); Aspetto.scegli(.chiaro); spin(0.6); Aspetto.scegli(.scuro) }
    print("aspetto: barra dei menu prima \(prima), con Hyper+ scuro \(nome())")
    print((Aspetto.scelto == .scuro ? "ok" : "FAIL") + "   aspetto: la scelta resta salvata")
    Aspetto.scegli(.chiaro); spin(0.5)
    NSStatusBar.system.removeStatusItem(barra)
}
if !dark { shot("resoconto-part-time") { ResocontoWindowController.shared.apri(persona: "m") } }
RichiesteWindowController.shared.fonte = { assenti }
shot("richieste") { RichiesteWindowController.shared.apri() }
if !dark {
    MieRichiesteWindowController.shared.fonte = { assenti }
    shot("mie") { MieRichiesteWindowController.shared.show() }
    ChiusureWindowController.shared.fonte = { chiusure }
    shot("chiusure") { ChiusureWindowController.shared.apri() }
}
exit(0)
