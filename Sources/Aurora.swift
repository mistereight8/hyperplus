import Cocoa

// "Sta scrivendo" e aurora dello studio.
// Mentre si scrive parte un segnale leggero ("typing") a chi è in rete nella conversazione, al massimo ogni 3 secondi.
// Quando nella stessa conversazione scrivono almeno 2 persone (me compreso), dietro i messaggi compare
// un'aurora con i colori di chi scrive: più persone, più intensa.

extension Notification.Name {
    static let typingChanged = Notification.Name("HyperplusTyping")
}

final class Typing {
    static let shared = Typing()
    static let auroraThreshold = 2
    private var core: AppCore { return AppCore.shared }
    private var others: [String: [String: Date]] = [:]   // conversazione -> persona -> ultimo segnale
    private var lastSent: [String: Date] = [:]
    private(set) var meTypingIn: String?
    private var meSince = Date.distantPast
    private var sweep: Timer?

    /// Chiamato a ogni tasto nel campo di scrittura.
    func iAmTyping(in c: ConvRef, empty: Bool) {
        if empty { meTypingIn = nil; post(); return }
        meTypingIn = c.key
        meSince = Date()
        post()
        if let l = lastSent[c.key], Date().timeIntervalSince(l) < 3 { return }
        lastSent[c.key] = Date()
        for p in core.recipients(for: c) where core.net.isOnline(p) {
            var h = WireHeader(type: "typing", fromId: core.myId, fromName: core.myName)
            h.conv = c
            if c.kind == .group { h.group = core.store.groups[c.id] }
            core.net.send(to: p, header: h, fileURL: nil, label: "") { _ in }
        }
        startSweep()
    }

    func stoppedTyping() { meTypingIn = nil; post() }

    func receive(_ h: WireHeader) {
        let c = core.convOf(h)
        others[c.key, default: [:]][h.fromId] = Date()
        post()
        startSweep()
    }

    /// Chi sta scrivendo adesso (ultimo segnale da meno di 5 secondi), senza di me.
    func people(in key: String) -> [String] {
        let now = Date()
        return (others[key] ?? [:]).filter { now.timeIntervalSince($0.value) < 5 }.map { $0.key }.sorted()
    }

    /// Quanti scrivono, me compreso.
    func count(in key: String) -> Int {
        let me = meTypingIn == key && Date().timeIntervalSince(meSince) < 6 ? 1 : 0
        return people(in: key).count + me
    }

    private func startSweep() {
        guard sweep == nil else { return }
        sweep = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] t in
            guard let self = self else { t.invalidate(); return }
            let now = Date()
            for (k, v) in self.others { self.others[k] = v.filter { now.timeIntervalSince($0.value) < 5 } }
            self.others = self.others.filter { !$0.value.isEmpty }
            if self.meTypingIn != nil && now.timeIntervalSince(self.meSince) > 6 { self.meTypingIn = nil }
            self.post()
            if self.others.isEmpty && self.meTypingIn == nil { t.invalidate(); self.sweep = nil }
        }
    }

    private func post() { NotificationCenter.default.post(name: .typingChanged, object: nil) }
}

/// Aurora boreale leggerissima, dietro i messaggi.
final class AuroraView: NSView {
    var colors: [NSColor] = [] { didSet { target = colors.count >= Typing.auroraThreshold ? min(1, 0.45 + 0.18 * CGFloat(colors.count - 2)) : 0; wake() } }
    private var level: CGFloat = 0
    private var target: CGFloat = 0
    private var phase: CGFloat = 0
    private var timer: Timer?

    override var isFlipped: Bool { return true }
    override func hitTest(_ point: NSPoint) -> NSView? { return nil }   // non intercetta i clic

    private func wake() {
        guard timer == nil, target > 0 || level > 0 else { return }
        timer = Timer.scheduledTimer(withTimeInterval: 1.0 / 30, repeats: true) { [weak self] t in
            guard let self = self else { t.invalidate(); return }
            self.level += (self.target - self.level) * 0.05
            self.phase += 0.012
            self.needsDisplay = true
            if self.target == 0 && self.level < 0.01 { self.level = 0; t.invalidate(); self.timer = nil; self.needsDisplay = true }
        }
    }

    override func draw(_ dirtyRect: NSRect) {
        guard level > 0.01, !colors.isEmpty else { return }
        let w = bounds.width, h = bounds.height
        guard w > 1, h > 1 else { return }   // finestra stretta al minimo: con misura zero il disegno chiudeva l'app
        for (i, c) in colors.enumerated() {
            let p = phase + CGFloat(i) * 1.7
            let path = NSBezierPath()
            let baseY = h * (0.18 + 0.12 * CGFloat(i % 4))
            path.move(to: NSPoint(x: 0, y: baseY))
            var x: CGFloat = 0
            while x <= w {
                let y = baseY + sin(x / w * .pi * 2 + p) * h * 0.06 + sin(x / w * .pi * 5 - p * 1.3) * h * 0.025
                path.line(to: NSPoint(x: x, y: y))
                x += 12
            }
            path.line(to: NSPoint(x: w, y: baseY + h * 0.45))
            x = w
            while x >= 0 {
                let y = baseY + h * 0.38 + sin(x / w * .pi * 3 - p * 0.8) * h * 0.05
                path.line(to: NSPoint(x: x, y: y))
                x -= 12
            }
            path.close()
            let a = 0.13 * level
            NSGradient(colors: [c.withAlphaComponent(0), c.withAlphaComponent(a), c.withAlphaComponent(0)])?.draw(in: path, angle: 90)
        }
    }
}
