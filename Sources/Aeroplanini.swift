import Cocoa

// Aeroplanino a catena: un messaggio senza destinatario che vola a un collega a caso.
// Chi lo riceve può aggiungere una frase e rilanciarlo. Se resta fermo più di 4 ore riparte da solo.
// Quando ha visitato tutti, torna a chi l'ha lanciato con tutte le frasi e la mappa del viaggio.

struct PlaneNote: Codable {
    var who: String
    var name: String
    var text: String?
    var date: Date
    var skipped: Bool? = nil
}

struct Plane: Codable {
    var id: String
    var origin: String
    var originName: String
    var text: String
    var date: Date
    var notes: [PlaneNote] = []
    var visited: [String] = []
    var back: Bool? = nil
}

private struct PlaneStore: Codable {
    var holding: [Plane] = []
    var arrived: [String: Date] = [:]
    var returned: [Plane] = []
    var legs: [String: Date]? = nil   // tappe già ricevute ("id|tappa"): un invio ritentato non torna dopo il rilancio (punto 58)
}

final class PaperPlanes {
    static let shared = PaperPlanes()
    static let maxHold: TimeInterval = 4 * 3600
    private var core: AppCore { return AppCore.shared }
    private let url = Store.shared.dir.appendingPathComponent("aeroplanini.json")
    private var data = PlaneStore()
    private var timer: Timer?

    var holding: [Plane] { return data.holding }
    var returned: [Plane] { return data.returned }

    private init() {
        if case .letto(let v) = Archivio.load(url, as: PlaneStore.self) { data = v }
        timer = Timer.scheduledTimer(withTimeInterval: 600, repeats: true) { [weak self] _ in self?.autoRelaunch() }
    }

    private func save() {
        Archivio.write(data, to: url)
    }

    // MARK: Lancio

    func askLaunch() {
        let a = NSAlert()
        a.messageText = "✈︎  Aeroplanino di carta"
        a.informativeText = "Scrivi qualcosa: vola a un collega a caso, che può aggiungere una frase e rilanciarlo. Quando ha fatto il giro dello studio torna da te con tutte le frasi e la mappa del viaggio."
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 22))
        f.placeholderString = "es. Il miglior caffè della zona è…"
        a.accessoryView = f
        a.addButton(withTitle: "Lancia")
        a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = f
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let t = f.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        guard core.store.peers.keys.contains(where: { $0 != core.myId }) else { core.alert("Non c'è nessun altro Mac a cui mandarlo."); return }
        let p = Plane(id: UUID().uuidString, origin: core.myId, originName: core.myName, text: t, date: Date(), visited: [core.myId])
        sendNext(p)
        UnoPerCento.flyPlane(in: NSApp.keyWindow?.contentView ?? NSView())
    }

    /// Al prossimo collega non ancora visitato (prima chi è in rete); se non ne restano, torna a casa.
    private func sendNext(_ p0: Plane) {
        var p = p0
        let left = core.store.peers.keys.filter { $0 != core.myId && $0 != p.origin && !p.visited.contains($0) }
        let online = left.filter { core.net.isOnline($0) }
        let to: String
        if let n = (online.isEmpty ? left : online).randomElement() {
            to = n
        } else {
            p.back = true
            if p.origin == core.myId { arrivedHome(p); return }
            to = p.origin
        }
        var h = WireHeader(type: "plane", fromId: core.myId, fromName: core.myName)
        let c = ConvRef(kind: .direct, id: to)
        h.conv = c
        h.plane = p
        core.queueExtra(h, to: to, conv: c)
        DispatchQueue.main.async { Lancio.animate(to: to, kind: .aereo) }   // vola davvero da una scrivania all'altra
    }

    func receive(_ h: WireHeader) {
        guard let p = h.plane else { return }
        if p.back == true {
            guard p.origin == core.myId, !data.returned.contains(where: { $0.id == p.id }) else { return }
            arrivedHome(p)
            return
        }
        guard !data.holding.contains(where: { $0.id == p.id }) else { return }   // invio ritentato
        // la tappa è il numero di colleghi già visitati: lo stesso giro può ripassare di qui solo con una tappa nuova
        let leg = p.id + "|" + String(p.visited.count)
        var legs = (data.legs ?? [:]).filter { $0.value > Date().addingTimeInterval(-60 * 86400) }
        guard legs[leg] == nil else { return }
        legs[leg] = Date()
        data.legs = legs
        data.holding.append(p)
        data.arrived[p.id] = Date()
        save()
        let card = GestureCard(image: UnoPerCento.paperPlane(56), title: "Ti è arrivato un aeroplanino di carta",
                               subtitle: "Clic per leggerlo e rilanciarlo", seconds: 9)
        card.onClick = { [weak self, weak card] in card?.close(); self?.open(p.id) }
        card.show()
        if core.soundsOn { NSSound(named: "Blow")?.play() }
    }

    private func arrivedHome(_ p: Plane) {
        data.returned.append(p)
        save()
        let card = GestureCard(image: UnoPerCento.paperPlane(56), title: "Il tuo aeroplanino è tornato!",
                               subtitle: "Ha fatto il giro di \(p.notes.count) colleghi · clic per la mappa", seconds: 10)
        card.onClick = { [weak card] in card?.close(); PlaneMapWindow.open(p) }
        card.show()
        if core.soundsOn { NSSound(named: "Hero")?.play() }
    }

    // MARK: Lettura e rilancio

    func open(_ id: String) {
        guard let p = data.holding.first(where: { $0.id == id }) else { return }
        let a = NSAlert()
        a.messageText = "✈︎  Un aeroplanino di " + core.firstName(p.originName)
        var body = "\u{201C}" + p.text + "\u{201D}"
        for n in p.notes {
            body += "\n\n" + core.firstName(n.name) + ": " + (n.text.map { "\u{201C}" + $0 + "\u{201D}" } ?? (n.skipped == true ? "(non l'ha visto, è ripartito da solo)" : "(l'ha rilanciato senza scrivere)"))
        }
        a.informativeText = body + "\n\nAggiungi una frase e rilancialo. Se non lo fai, tra qualche ora riparte da solo."
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 22))
        f.placeholderString = "La tua frase (facoltativa)"
        a.accessoryView = f
        a.addButton(withTitle: "Rilancia")
        a.addButton(withTitle: "Più tardi")
        a.window.initialFirstResponder = f
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let t = f.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        relaunch(id, text: t.isEmpty ? nil : t, skipped: false)
    }

    private func relaunch(_ id: String, text: String?, skipped: Bool) {
        guard let i = data.holding.firstIndex(where: { $0.id == id }) else { return }
        var p = data.holding.remove(at: i)
        data.arrived[id] = nil
        p.notes.append(PlaneNote(who: core.myId, name: core.myName, text: text, date: Date(), skipped: skipped ? true : nil))
        if !p.visited.contains(core.myId) { p.visited.append(core.myId) }
        save()
        sendNext(p)
    }

    private func autoRelaunch() {
        let now = Date()
        for p in data.holding where now.timeIntervalSince(data.arrived[p.id] ?? now) > PaperPlanes.maxHold {
            relaunch(p.id, text: nil, skipped: true)
        }
    }
}

// MARK: - Mappa del viaggio

final class PlaneMapView: NSView {
    var plane: Plane?
    override var isFlipped: Bool { return true }

    override func draw(_ dirtyRect: NSRect) {
        Style.paper.setFill(); NSBezierPath.fill(bounds)
        guard let p = plane else { return }
        let core = AppCore.shared
        let stops = [p.originName] + p.notes.map { $0.name } + [p.originName]
        let n = max(stops.count - 1, 1)
        let c = NSPoint(x: bounds.midX, y: bounds.midY + 10)
        let rad = min(bounds.width, bounds.height) * 0.36
        var pts: [NSPoint] = []
        for i in 0..<n {
            let a = -CGFloat.pi / 2 + CGFloat(i) / CGFloat(n) * 2 * .pi
            pts.append(NSPoint(x: c.x + cos(a) * rad, y: c.y + sin(a) * rad))
        }
        pts.append(pts[0])
        // rotta tratteggiata con frecce
        for i in 0..<(pts.count - 1) {
            let a = pts[i], b = pts[i + 1]
            let l = NSBezierPath(); l.move(to: a)
            l.curve(to: b, controlPoint1: NSPoint(x: (a.x + c.x) / 2, y: (a.y + c.y) / 2), controlPoint2: NSPoint(x: (b.x + c.x) / 2, y: (b.y + c.y) / 2))
            l.setLineDash([6, 4], count: 2, phase: 0); l.lineWidth = 1
            Style.accent.setStroke(); l.stroke()
            let mid = NSPoint(x: (a.x + b.x) / 2 * 0.7 + c.x * 0.3, y: (a.y + b.y) / 2 * 0.7 + c.y * 0.3)
            UnoPerCento.paperPlane(18).draw(in: NSRect(x: mid.x - 9, y: mid.y - 9, width: 18, height: 18))
        }
        for (i, pt) in pts.dropLast().enumerated() {
            let r = NSRect(x: pt.x - 16, y: pt.y - 16, width: 32, height: 32)
            (i == 0 ? Style.accent : Style.paper).setFill(); NSBezierPath(ovalIn: r).fill()
            Style.ink.setStroke(); NSBezierPath(ovalIn: r).stroke()
            let num = NSAttributedString(string: i == 0 ? "✈︎" : "\(i)", attributes: [.font: Style.font(12, medium: true), .foregroundColor: i == 0 ? Style.paper : Style.ink])
            num.draw(at: NSPoint(x: pt.x - num.size().width / 2, y: pt.y - num.size().height / 2))
            let name = NSAttributedString(string: core.firstName(stops[i]), attributes: [.font: Style.font(11.5, medium: true), .foregroundColor: Style.ink])
            name.draw(at: NSPoint(x: pt.x - name.size().width / 2, y: pt.y + 19))
        }
    }
}

final class PlaneMapWindow: NSObject, NSWindowDelegate {
    private static var windows: [PlaneMapWindow] = []
    private let window: NSWindow

    static func open(_ p: Plane) {
        let w = PlaneMapWindow(p)
        windows.append(w)
        w.window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    private init(_ p: Plane) {
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 900, height: 560), styleMask: [.titled, .closable, .resizable],
                          backing: .buffered, defer: false)
        super.init()
        window.title = "Il viaggio dell'aeroplanino"
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: 900, height: 560))
        c.autoresizingMask = [.width, .height]
        window.contentView = c
        let map = PlaneMapView(frame: NSRect(x: 0, y: 0, width: 520, height: 560))
        map.plane = p
        map.autoresizingMask = [.width, .height]
        c.addSubview(map)
        let sv = NSScrollView(frame: NSRect(x: 530, y: 20, width: 350, height: 520))
        sv.autoresizingMask = [.minXMargin, .height]
        sv.hasVerticalScroller = true
        sv.drawsBackground = false
        let tv = NSTextView(frame: NSRect(x: 0, y: 0, width: 350, height: 10))
        tv.isEditable = false
        tv.drawsBackground = false
        let s = NSMutableAttributedString()
        let core = AppCore.shared
        s.append(NSAttributedString(string: "Partito da te\n", attributes: [.font: Style.font(11, medium: true), .foregroundColor: Style.muted]))
        s.append(NSAttributedString(string: "\u{201C}" + p.text + "\u{201D}\n\n", attributes: [.font: Style.font(15, medium: true), .foregroundColor: Style.ink]))
        for (i, n) in p.notes.enumerated() {
            s.append(NSAttributedString(string: "\(i + 1)  " + core.firstName(n.name) + "\n", attributes: [.font: Style.font(11, medium: true), .foregroundColor: Style.accent]))
            let t = n.text ?? (n.skipped == true ? "non l'ha visto: è ripartito da solo" : "l'ha rilanciato senza scrivere")
            s.append(NSAttributedString(string: t + "\n\n", attributes: [.font: Style.font(n.text == nil ? 12 : 13), .foregroundColor: n.text == nil ? Style.muted : Style.ink]))
        }
        tv.textStorage?.setAttributedString(s)
        sv.documentView = tv
        c.addSubview(sv)
    }

    func windowWillClose(_ notification: Notification) { PlaneMapWindow.windows.removeAll { $0 === self } }
}
