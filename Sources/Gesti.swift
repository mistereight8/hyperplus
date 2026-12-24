import Cocoa

// Gesti tra colleghi: bussata alla scrivania, cinque virtuale, gettoni simbolici.
// Viaggiano come messaggi brevi ("knock", "five", "token", "tokstat") e compaiono in una
// scheda flottante in alto a destra. Bussata e cinque solo a chi è in rete (non hanno senso dopo ore).

// MARK: - Scheda flottante

final class GestureCard: NSObject {
    private static var openCards: [GestureCard] = []

    let panel: NSPanel
    private let box: CardBox
    private let titleField = NSTextField(labelWithString: "")
    private let subField = NSTextField(labelWithString: "")
    private var button: NSButton?
    private var timer: Timer?
    var onClick: (() -> Void)?
    var onButton: (() -> Void)?
    var onExpire: (() -> Void)?
    static let size = NSSize(width: 340, height: 92)

    init(image: NSImage?, title: String, subtitle: String, button: String? = nil, seconds: Double) {
        let r = NSRect(origin: .zero, size: GestureCard.size)
        panel = NSPanel(contentRect: r, styleMask: [.nonactivatingPanel, .borderless], backing: .buffered, defer: false)
        box = CardBox(frame: r)
        super.init()
        panel.isReleasedWhenClosed = false
        panel.level = .statusBar
        panel.isFloatingPanel = true
        panel.hidesOnDeactivate = false
        panel.hasShadow = true
        panel.backgroundColor = .clear
        panel.isOpaque = false
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        panel.contentView = box
        box.onClick = { [weak self] in self?.onClick?() }

        var x: CGFloat = 16
        if let img = image {
            let iv = NSImageView(frame: NSRect(x: 16, y: (r.height - 60) / 2, width: 60, height: 60))
            iv.image = img
            iv.imageScaling = .scaleProportionallyUpOrDown
            box.addSubview(iv)
            x = 90
        }
        titleField.frame = NSRect(x: x, y: r.height - 40, width: r.width - x - 14, height: 20)
        titleField.font = Style.font(14, medium: true)
        titleField.textColor = Style.ink
        titleField.stringValue = title
        titleField.lineBreakMode = .byTruncatingTail
        box.addSubview(titleField)
        subField.frame = NSRect(x: x, y: button == nil ? 22 : 40, width: r.width - x - 14, height: 16)
        subField.font = Style.font(11.5)
        subField.textColor = Style.muted
        subField.stringValue = subtitle
        subField.lineBreakMode = .byTruncatingTail
        box.addSubview(subField)
        titleField.frame.origin.y = button == nil ? 44 : 58
        if let b = button {
            let btn = NSButton(title: b, target: self, action: #selector(buttonPressed))
            btn.bezelStyle = .rounded
            btn.frame = NSRect(x: x - 6, y: 8, width: 150, height: 28)
            box.addSubview(btn)
            self.button = btn
        }
        timer = Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { [weak self] _ in
            guard let self = self else { return }
            self.onExpire?()
            self.close()
        }
    }

    func show() {
        let screen = NSScreen.main ?? NSScreen.screens.first
        let vf = screen?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        let n = CGFloat(GestureCard.openCards.count)
        let s = GestureCard.size
        panel.setFrameOrigin(NSPoint(x: vf.maxX - s.width - 16, y: vf.maxY - s.height - 12 - n * (s.height + 8)))
        GestureCard.openCards.append(self)
        panel.alphaValue = 0
        panel.orderFrontRegardless()
        NSAnimationContext.runAnimationGroup({ c in c.duration = 0.2; panel.animator().alphaValue = 1 }, completionHandler: nil)
    }

    func close() {
        timer?.invalidate()
        timer = nil
        guard GestureCard.openCards.contains(where: { $0 === self }) else { return }
        GestureCard.openCards.removeAll { $0 === self }
        NSAnimationContext.runAnimationGroup({ c in c.duration = 0.2; panel.animator().alphaValue = 0 },
                                            completionHandler: { [panel] in panel.orderOut(nil) })
    }

    func set(title: String? = nil, subtitle: String? = nil) {
        if let t = title { titleField.stringValue = t }
        if let s = subtitle { subField.stringValue = s }
    }

    func hideButton() { button?.isHidden = true }

    /// Scossone orizzontale (bussata).
    func shake() {
        let o = panel.frame.origin
        let steps: [CGFloat] = [-9, 9, -7, 7, -4, 4, 0]
        for (i, dx) in steps.enumerated() {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.05 * Double(i)) { [panel] in
                panel.setFrameOrigin(NSPoint(x: o.x + dx, y: o.y))
            }
        }
    }

    /// Le due mani si incontrano al centro della scheda.
    func highFive() {
        hideButton()
        let r = box.bounds
        let left = NSTextField(labelWithString: "🤚")
        let right = NSTextField(labelWithString: "✋")
        for l in [left, right] { l.font = NSFont.systemFont(ofSize: 40); l.sizeToFit() }
        left.setFrameOrigin(NSPoint(x: 8, y: (r.height - left.frame.height) / 2))
        right.setFrameOrigin(NSPoint(x: r.width - right.frame.width - 8, y: (r.height - right.frame.height) / 2))
        box.subviews.forEach { $0.isHidden = true }
        box.addSubview(left)
        box.addSubview(right)
        NSAnimationContext.runAnimationGroup({ c in
            c.duration = 0.35
            left.animator().setFrameOrigin(NSPoint(x: r.midX - left.frame.width + 4, y: left.frame.origin.y))
            right.animator().setFrameOrigin(NSPoint(x: r.midX - 4, y: right.frame.origin.y))
        }, completionHandler: { [weak self] in
            guard let self = self else { return }
            left.removeFromSuperview()
            right.removeFromSuperview()
            let clap = NSTextField(labelWithString: "👏  Cinque!")
            clap.font = Style.font(22, medium: true)
            clap.textColor = Style.ink
            clap.sizeToFit()
            clap.setFrameOrigin(NSPoint(x: (r.width - clap.frame.width) / 2, y: (r.height - clap.frame.height) / 2))
            self.box.addSubview(clap)
            if AppCore.shared.soundsOn { NSSound(named: "Pop")?.play() }
            self.timer?.invalidate()
            self.timer = Timer.scheduledTimer(withTimeInterval: 2.2, repeats: false) { [weak self] _ in self?.close() }
        })
    }

    @objc private func buttonPressed() {
        onButton?()
    }
}

private final class CardBox: NSView {
    var onClick: (() -> Void)?
    override func draw(_ dirtyRect: NSRect) {
        Style.paper.setFill()
        NSBezierPath.fill(bounds)
        Style.ink.setStroke()
        let p = NSBezierPath(rect: bounds.insetBy(dx: 0.5, dy: 0.5))
        p.lineWidth = 1
        p.stroke()
    }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { return true }
    override func mouseDown(with event: NSEvent) { onClick?() }
}

// MARK: - Gesti

struct TokenGift: Codable {
    var id: String? = nil
    var from: String
    var name: String
    var date: Date
    var reason: String?
}

struct TokenStore: Codable {
    var given: [String: Int] = [:]      // settimana ("2026-W51") -> gettoni regalati
    var received: [TokenGift] = []
    var stats: [String: [String: Int]] = [:]   // persona -> mese ("2026-12") -> gettoni ricevuti (comunicati dai loro Mac)
    var crowned: String? = nil          // ultimo mese di cui si è già annunciato il re ("2026-11")
}

final class Gesti {
    static let shared = Gesti()
    static let perWeek = 10

    private var core: AppCore { return AppCore.shared }
    private let url = Store.shared.dir.appendingPathComponent("gettoni.json")
    private(set) var tokens = TokenStore()
    private var lastKnockSent: [String: Date] = [:]
    private var lastKnockFrom: [String: Date] = [:]
    private var fiveWaiting: [String: GestureCard] = [:]   // id del cinque -> scheda di chi aspetta

    private init() {
        if case .letto(let t) = Archivio.load(url, as: TokenStore.self) { tokens = t }
        // Re del mese: si annuncia qualche minuto dopo l'avvio (il tempo di ricevere i conteggi dei colleghi) e poi
        // si ricontrolla ogni ora, così il primo giorno del mese arriva anche a chi non spegne mai il Mac.
        DispatchQueue.main.asyncAfter(deadline: .now() + 180) { [weak self] in self?.announceKingIfNeeded() }
        Timer.scheduledTimer(withTimeInterval: 3600, repeats: true) { [weak self] _ in self?.announceKingIfNeeded() }
    }

    private func save() {
        Archivio.write(tokens, to: url)
    }

    private func header(_ type: String) -> WireHeader {
        return WireHeader(type: type, fromId: core.myId, fromName: core.myName)
    }

    private func faceImage(_ id: String, name: String) -> NSImage {
        return core.avatar(id) ?? Style.badgeImage(Style.initials(name), size: 60)
    }

    func receive(_ h: WireHeader) {
        switch h.type {
        case "knock": receiveKnock(h)
        case "five": receiveFive(h)
        case "token": receiveToken(h)
        case "tokstat": receiveStat(h)
        default: break
        }
    }

    // MARK: Bussata

    func knock(_ peer: String) {
        guard core.net.isOnline(peer) else {
            // Mac spento o lontano: se ha il telefono collegato, la bussata arriva lì
            let c = ConvRef(kind: .direct, id: peer)
            if Connect.shared.phoneReachable(c) {
                if let l = lastKnockSent[peer], Date().timeIntervalSince(l) < 10 { return }
                lastKnockSent[peer] = Date()
                Connect.shared.forward(c, id: UUID().uuidString, kind: "knock", date: Date())
                GestureCard(image: faceImage(peer, name: core.peerName(peer)), title: "Toc toc",
                            subtitle: "Hai bussato sul telefono di " + core.displayName(peer), seconds: 2.5).show()
                return
            }
            core.alert(core.peerName(peer) + " non è in rete: la bussata arriva solo a chi ha il Mac acceso o il telefono collegato.")
            return
        }
        if let l = lastKnockSent[peer], Date().timeIntervalSince(l) < 10 { return }
        lastKnockSent[peer] = Date()
        core.net.send(to: peer, header: header("knock"), fileURL: nil, label: "") { _ in }
        let c = GestureCard(image: faceImage(peer, name: core.peerName(peer)), title: "Toc toc",
                            subtitle: "Hai bussato alla scrivania di " + core.displayName(peer), seconds: 2.5)
        c.show()
    }

    private func receiveKnock(_ h: WireHeader) {
        if let l = lastKnockFrom[h.fromId], Date().timeIntervalSince(l) < 20 { return }   // niente raffiche
        lastKnockFrom[h.fromId] = Date()
        let from = h.fromId
        let c = GestureCard(image: faceImage(from, name: h.fromName), title: h.fromName,
                            subtitle: "bussa alla tua scrivania · clic per scrivergli", seconds: 7)
        c.onClick = { [weak c] in
            c?.close()
            ChatWindowController.shared.show(convKey: ConvRef(kind: .direct, id: from).key)
        }
        c.show()
        c.shake()
        if core.soundsOn && !CallDetector.inCall() { Gesti.playKnock() }
    }

    /// Due colpi sordi sul legno, generati al momento (nessun file audio).
    static func playKnock() {
        let rate = 44100.0
        var samples: [Int16] = []
        func hit(_ amp: Double) {
            let n = Int(rate * 0.09)
            for i in 0..<n {
                let t = Double(i) / rate
                let env = exp(-t * 55)
                let v = (sin(2 * .pi * 170 * t) * 0.7 + sin(2 * .pi * 420 * t) * 0.3 + (Double.random(in: -1...1)) * 0.25 * exp(-t * 160)) * env * amp
                samples.append(Int16(max(-1, min(1, v)) * 30000))
            }
        }
        func silence(_ s: Double) { samples.append(contentsOf: [Int16](repeating: 0, count: Int(rate * s))) }
        hit(1); silence(0.11); hit(0.85); silence(0.05)
        var d = Data()
        func u32(_ v: UInt32) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 4)) }
        func u16(_ v: UInt16) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 2)) }
        let dataLen = UInt32(samples.count * 2)
        d.append("RIFF".data(using: .ascii)!); u32(36 + dataLen); d.append("WAVE".data(using: .ascii)!)
        d.append("fmt ".data(using: .ascii)!); u32(16); u16(1); u16(1); u32(UInt32(rate)); u32(UInt32(rate) * 2); u16(2); u16(16)
        d.append("data".data(using: .ascii)!); u32(dataLen)
        samples.withUnsafeBufferPointer { d.append(Data(buffer: $0)) }
        knockSound = NSSound(data: d)
        knockSound?.play()
    }
    private static var knockSound: NSSound?

    // MARK: Cinque

    func highFive(_ peer: String) {
        guard core.net.isOnline(peer) else {
            core.alert(core.peerName(peer) + " non è in rete: il cinque si batte solo con chi c'è.")
            return
        }
        let id = UUID().uuidString
        var h = header("five")
        h.msgId = id
        h.text = "up"
        core.net.send(to: peer, header: h, fileURL: nil, label: "") { _ in }
        let name = core.displayName(peer)
        let c = GestureCard(image: faceImage(peer, name: core.peerName(peer)), title: "✋  Mano alzata…",
                            subtitle: "Aspetti che " + name + " ricambi (10 secondi)", seconds: 12)
        c.onExpire = { [weak self] in
            self?.fiveWaiting[id] = nil
            let miss = GestureCard(image: nil, title: "🙄  Niente cinque",
                                   subtitle: name + " ti ha lasciato con la mano alzata", seconds: 3)
            miss.show()
        }
        fiveWaiting[id] = c
        c.show()
    }

    private func receiveFive(_ h: WireHeader) {
        guard let id = h.msgId else { return }
        if h.text == "ok" {
            guard let c = fiveWaiting.removeValue(forKey: id) else { return }   // arrivato troppo tardi
            c.onExpire = nil
            c.highFive()
            return
        }
        let from = h.fromId
        let c = GestureCard(image: faceImage(from, name: h.fromName), title: h.fromName + " ti batte il cinque!",
                            subtitle: "Hai 10 secondi per ricambiare", button: "✋  Ricambia", seconds: 10)
        c.onButton = { [weak self, weak c] in
            guard let self = self, let c = c else { return }
            var r = self.header("five")
            r.msgId = id
            r.text = "ok"
            self.core.net.send(to: from, header: r, fileURL: nil, label: "") { _ in }
            c.highFive()
        }
        c.show()
        if core.soundsOn { NSSound(named: "Tink")?.play() }
    }

    // MARK: Gettoni (simbolici, solo per gioco)

    static func weekKey(_ d: Date = Date()) -> String {
        var cal = Calendar(identifier: .iso8601)
        cal.timeZone = TimeZone.current
        let c = cal.dateComponents([.yearForWeekOfYear, .weekOfYear], from: d)
        return String(format: "%04d-W%02d", c.yearForWeekOfYear ?? 0, c.weekOfYear ?? 0)
    }

    static func monthKey(_ d: Date = Date()) -> String {
        let c = Calendar.current.dateComponents([.year, .month], from: d)
        return String(format: "%04d-%02d", c.year ?? 0, c.month ?? 0)
    }

    /// Gettoni regalati in tutto (tutte le settimane registrate).
    var givenTotal: Int { return tokens.given.values.reduce(0, +) }
    var leftThisWeek: Int { return max(0, Gesti.perWeek - (tokens.given[Gesti.weekKey()] ?? 0)) }

    var receivedThisMonth: Int { return received(in: Gesti.monthKey()) }

    func received(in month: String) -> Int {
        return tokens.received.filter { Gesti.monthKey($0.date) == month }.count
    }

    // MARK: Re del mese

    static func previousMonthKey(_ d: Date = Date()) -> String {
        return monthKey(Calendar.current.date(byAdding: .month, value: -1, to: d) ?? d)
    }

    /// "novembre" da "2026-11"
    static func monthName(_ key: String) -> String {
        let p = key.split(separator: "-")
        guard p.count == 2, let y = Int(p[0]), let m = Int(p[1]),
              let d = Calendar.current.date(from: DateComponents(year: y, month: m, day: 1)) else { return key }
        let f = DateFormatter()
        f.locale = Locale(identifier: "it_IT")
        f.dateFormat = "LLLL"
        return f.string(from: d)
    }

    /// Gettoni ricevuti da una persona in un mese: i miei li conto io, quelli dei colleghi li comunicano i loro Mac.
    func count(_ id: String, month: String) -> Int {
        return id == core.myId ? received(in: month) : (tokens.stats[id]?[month] ?? 0)
    }

    /// Chi ha ricevuto più gettoni nel mese (tutti, se a pari merito). Nessuno se il massimo è zero.
    /// Il conteggio riparte ogni mese da zero: vale solo il mese indicato.
    func kings(month: String = Gesti.previousMonthKey()) -> [String] {
        var ids = Set(tokens.stats.keys)
        ids.insert(core.myId)
        let counts = ids.map { ($0, count($0, month: month)) }
        guard let top = counts.map({ $0.1 }).max(), top > 0 else { return [] }
        return counts.filter { $0.1 == top }.map { $0.0 }.sorted()
    }

    func isKing(_ id: String) -> Bool { return kings().contains(id) }

    /// "👑 Re di novembre: Gizem (12)" — testo per il menu; vuoto se nessuno ha ricevuto gettoni.
    var kingLine: String {
        let m = Gesti.previousMonthKey()
        let k = kings(month: m)
        guard !k.isEmpty else { return "" }
        let names = k.map { $0 == core.myId ? "tu" : core.displayName($0) }
        return "👑  Re di " + Gesti.monthName(m) + ": " + AppCore.listText(names) + " (\(count(k[0], month: m)))"
    }

    /// Il primo giorno utile del mese annuncia una volta sola chi è stato il re del mese prima.
    func announceKingIfNeeded() {
        let m = Gesti.previousMonthKey()
        guard tokens.crowned != m else { return }
        tokens.crowned = m
        save()
        let k = kings(month: m)
        guard !k.isEmpty else { return }
        let n = count(k[0], month: m)
        let me = k.contains(core.myId)
        let others = k.filter { $0 != core.myId }.map { core.displayName($0) }
        let who = me ? (others.isEmpty ? "Sei tu" : "Sei tu, insieme a " + AppCore.listText(others))
                     : AppCore.listText(others)
        let card = GestureCard(image: nil, title: "👑  Re di " + Gesti.monthName(m) + ": " + who,
                               subtitle: "\(n) gettoni ricevuti. Da oggi il conteggio riparte da zero.", seconds: 12)
        card.onClick = { [weak self, weak card] in card?.close(); self?.showRanking() }
        card.show()
        if core.soundsOn { NSSound(named: me ? "Glass" : "Purr")?.play() }
    }

    func giveToken(_ peer: String) {
        guard peer != core.myId else { return }
        guard !core.isRoom(peer), !core.isSala else { core.alert("I gettoni sono tra persone: le sale riunioni non ne danno né ricevono."); return }
        guard leftThisWeek > 0 else {
            core.alert("Hai già regalato i tuoi \(Gesti.perWeek) gettoni di questa settimana. Lunedì arrivano quelli nuovi.")
            return
        }
        let name = core.displayName(peer)
        let a = NSAlert()
        a.messageText = "🪙  Un gettone a " + name
        a.informativeText = "Per cosa? (facoltativo, lo vede solo " + name + ")\nTe ne restano \(leftThisWeek - 1) questa settimana. È solo un gioco: non vale niente, se non un grazie."
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 280, height: 22))
        f.placeholderString = "es. per l'aiuto con il render"
        a.accessoryView = f
        a.addButton(withTitle: "Regala")
        a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = f
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let reason = f.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        tokens.given[Gesti.weekKey(), default: 0] += 1
        save()
        var h = header("token")
        h.msgId = UUID().uuidString
        h.text = reason.isEmpty ? nil : reason
        h.date = Date()
        let c = ConvRef(kind: .direct, id: peer)
        h.conv = c
        core.queueExtra(h, to: peer, conv: c)
        core.systemLine("🪙  Hai regalato un gettone a " + name + (reason.isEmpty ? "" : ": \u{201C}" + reason + "\u{201D}"), in: c)
    }

    /// Gettone pagato senza domande (Nutria Fight Club: chi perde paga chi vince). Falso se non ne restano questa settimana.
    @discardableResult
    func payToken(_ peer: String, reason: String) -> Bool {
        guard peer != core.myId, leftThisWeek > 0 else { return false }
        tokens.given[Gesti.weekKey(), default: 0] += 1
        save()
        var h = header("token")
        h.msgId = UUID().uuidString
        h.text = reason
        h.date = Date()
        let c = ConvRef(kind: .direct, id: peer)
        h.conv = c
        core.queueExtra(h, to: peer, conv: c)
        return true
    }

    private func receiveToken(_ h: WireHeader) {
        guard let id = h.msgId, !tokens.received.contains(where: { $0.id == id }) else { return }   // invio ritentato
        let g = TokenGift(id: id, from: h.fromId, name: h.fromName, date: h.date ?? Date(), reason: h.text)
        tokens.received.append(g)
        if tokens.received.count > 300 { tokens.received.removeFirst(tokens.received.count - 300) }
        save()
        let c = ConvRef(kind: .direct, id: h.fromId)
        core.systemLine("🪙  " + h.fromName + " ti ha regalato un gettone" + (h.text.map { ": \u{201C}" + $0 + "\u{201D}" } ?? ""), in: c)
        let card = GestureCard(image: nil, title: "🪙  Un gettone da " + core.firstName(h.fromName),
                               subtitle: h.text ?? "Questo mese ne hai ricevuti \(receivedThisMonth)", seconds: 6)
        card.onClick = { [weak card] in card?.close(); ChatWindowController.shared.show(convKey: c.key) }
        card.show()
        if core.soundsOn { NSSound(named: "Purr")?.play() }
        broadcastStat()
    }

    /// Ognuno comunica agli altri quanti gettoni ha ricevuto nel mese (per la classifica).
    func sendStat(to peer: String) {
        // il mese in corso e quello prima: chi era spento a fine mese riceve comunque il conteggio finale per il re
        for m in [Gesti.monthKey(), Gesti.previousMonthKey()] {
            var h = header("tokstat")
            h.text = m
            h.color = received(in: m)
            core.net.send(to: peer, header: h, fileURL: nil, label: "") { _ in }
        }
    }

    private func broadcastStat() {
        for p in core.net.onlineIds where p != core.myId { sendStat(to: p) }
    }

    private func receiveStat(_ h: WireHeader) {
        guard let m = h.text, let n = h.color, m.count == 7, n >= 0, n <= 10_000 else { return }
        tokens.stats[h.fromId, default: [:]][m] = n
        save()
    }

    /// Classifica del mese: chi ha ricevuto più gettoni (per chi è in rete o è stato visto questo mese).
    func ranking() -> [(name: String, count: Int)] {
        let m = Gesti.monthKey()
        var r: [(String, Int)] = [(core.myName + " (tu)", receivedThisMonth)]
        for (id, months) in tokens.stats where id != core.myId && core.store.peers[id] != nil {
            r.append((core.peerName(id), months[m] ?? 0))
        }
        return r.sorted { $0.1 != $1.1 ? $0.1 > $1.1 : $0.0 < $1.0 }.map { (name: $0.0, count: $0.1) }
    }

    func showRanking() {
        let r = ranking()
        let lines = r.enumerated().map { i, x in
            (i == 0 && x.count > 0 ? "🏆 " : "     ") + x.name + "   " + String(repeating: "🪙", count: min(x.count, 15)) + (x.count > 15 ? " +\(x.count - 15)" : "") + "  \(x.count)"
        }
        let recent = tokens.received.suffix(5).reversed().map { "· " + $0.name + ($0.reason.map { ": " + $0 } ?? "") }
        let king = kingLine
        core.alert((king.isEmpty ? "" : king + "\n\n") + "Gettoni ricevuti a " + Gesti.monthName(Gesti.monthKey())
                   + " (si riparte da zero ogni mese; chi ne riceve di più diventa il re del mese)\n\n" + lines.joined(separator: "\n")
                   + (recent.isEmpty ? "" : "\n\nUltimi ricevuti da te:\n" + recent.joined(separator: "\n"))
                   + "\n\nTe ne restano \(leftThisWeek) da regalare questa settimana.")
    }
}
