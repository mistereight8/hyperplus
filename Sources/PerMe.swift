import Cocoa

// Per me: in un posto solo quello che aspetta me. "Ricevuto" da dare, menzioni, incarichi assegnati a me non ancora
// spuntati, modifiche da confermare, degli ultimi 14 giorni. Si legge dallo storico di questo Mac: nessun dato in più.

enum PerMe {
    struct Entry { let convKey: String; let id: String; let date: Date; let from: String; let what: String; let text: String }

    static func entries() -> [(String, [Entry])] {
        let core = AppCore.shared
        let since = Date().addingTimeInterval(-14 * 86400)
        var ack: [Entry] = [], tasks: [Entry] = [], mentions: [Entry] = [], edits: [Entry] = []
        for (key, list) in core.store.history {
            guard let c = ConvRef(key: key) else { continue }
            let title = core.title(c)
            for it in list where it.date >= since && !it.outgoing && it.deleted != true && it.local != true {
                let txt = AppCore.hidingSpoilers(it.text ?? ("📎 " + (it.fileName ?? "")))
                func e(_ what: String, _ t: String? = nil) -> Entry {
                    return Entry(convKey: key, id: it.id, date: it.date, from: it.fromName, what: what + " · " + title, text: t ?? txt)
                }
                if it.askAck == true && !(it.ackBy ?? []).contains(core.myId) { ack.append(e("aspetta il tuo «Ricevuto»")) }
                if let t = it.text {
                    let done = it.tasksDone ?? []
                    for l in core.taskLines(t, convKey: key) where l.who == core.myId && !done.contains(l.line) {
                        tasks.append(e("incarico per te", l.text))
                    }
                }
                if it.mention == true { mentions.append(e("ti ha menzionato")) }
                if it.editSeen == false { edits.append(e("ha modificato un messaggio")) }
            }
        }
        let sort: ([Entry]) -> [Entry] = { $0.sorted { $0.date > $1.date } }
        return [("Aspettano il tuo «Ricevuto»", sort(ack)), ("Incarichi per te", sort(tasks)),
                ("Ti hanno menzionato", Array(sort(mentions).prefix(30))), ("Modifiche da confermare", sort(edits))]
            .filter { !$0.1.isEmpty }
    }

    /// Numero da mostrare nel menu (senza le menzioni, che restano solo informative).
    static var count: Int {
        return entries().filter { $0.0 != "Ti hanno menzionato" }.reduce(0) { $0 + $1.1.count }
    }
}

final class PerMeWindow: NSObject, NSTextViewDelegate, NSWindowDelegate {
    static let shared = PerMeWindow()
    private var panel: NSPanel?
    private let text = NSTextView()
    private let empty = EmptyNote(.perme, "Niente che aspetti te", "Menzioni, incarichi e domande senza risposta si raccolgono qui.")

    func show() {
        if panel == nil { build() }
        render()
        NSApp.activate(ignoringOtherApps: true)
        panel?.makeKeyAndOrderFront(nil)
    }

    private func build() {
        let r = NSRect(x: 0, y: 0, width: 460, height: 520)
        let p = NSPanel(contentRect: r, styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
        p.title = "Per me"
        Style.dress(p)
        p.isReleasedWhenClosed = false
        p.hidesOnDeactivate = false
        p.delegate = self
        let c = FlatPaperView(frame: r)
        let title = NSTextField(labelWithString: "Per me")
        title.font = Style.font(21, medium: true); title.textColor = Style.ink
        title.frame = NSRect(x: 24, y: r.height - 36, width: 300, height: 28)
        title.autoresizingMask = [.minYMargin]
        c.addSubview(title)
        let line = RuleView(frame: NSRect(x: 0, y: r.height - 52, width: r.width, height: 1))
        line.autoresizingMask = [.width, .minYMargin]
        c.addSubview(line)
        let sv = NSScrollView(frame: NSRect(x: 0, y: 0, width: r.width, height: r.height - 53))
        sv.autohidesScrollers = true
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true
        sv.drawsBackground = false
        text.frame = NSRect(origin: .zero, size: sv.contentSize)
        text.autoresizingMask = [.width]
        text.isEditable = false
        text.drawsBackground = false
        text.textContainerInset = NSSize(width: 21, height: 16)
        text.delegate = self
        text.linkTextAttributes = [.cursor: NSCursor.pointingHand]
        sv.documentView = text
        c.addSubview(sv)
        empty.cover(sv)
        p.contentView = c
        p.center()
        panel = p
    }

    private func render() {
        let out = NSMutableAttributedString()
        let groups = PerMe.entries()
        let df = DateFormatter()
        df.locale = Locale(identifier: "it_IT")
        df.dateFormat = "d MMM HH:mm"
        empty.isHidden = !groups.isEmpty
        for (title, list) in groups {
            out.append(Style.label(title.uppercased() + "  ·  \(list.count)\n", size: 10.5, color: Style.muted, spacing: 0.9, medium: true))
            for e in list {
                let head = NSMutableAttributedString(attributedString: Style.label(e.from + " " + e.what + "  ·  " + df.string(from: e.date) + "\n",
                                                                                     size: 11, color: Style.muted, spacing: 0.2))
                out.append(head)
                let body = NSMutableAttributedString(string: String(e.text.prefix(220)) + "\n\n", attributes: [
                    .font: Style.font(13), .foregroundColor: Style.ink, .link: "go|" + e.convKey + "|" + e.id])
                out.append(body)
            }
        }
        text.textStorage?.setAttributedString(out)
    }

    func textView(_ textView: NSTextView, clickedOnLink link: Any, at charIndex: Int) -> Bool {
        guard let s = link as? String else { return false }
        let parts = s.components(separatedBy: "|")
        guard parts.count == 3, parts[0] == "go" else { return false }
        ChatWindowController.shared.show(convKey: parts[1])
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { ChatWindowController.shared.reveal(messageId: parts[2]) }
        return true
    }

    func windowDidBecomeKey(_ notification: Notification) { render() }
}
