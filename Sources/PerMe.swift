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
                let txt = AppCore.hidingSpoilers(it.text ?? ("File " + (it.fileName ?? "")))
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

/// La finestra "Per me": il saluto, tre numeri e l'elenco di quello che aspetta me, un clic per aprirlo.
final class PerMeWindow: NSObject, NSWindowDelegate {
    static let shared = PerMeWindow()
    private var panel: NSPanel?
    private let doc = FlippedView(frame: .zero)
    private var scroll: NSScrollView!
    private let saluto = Saluto.campo(.zero)
    private let cifre = CifreView(frame: .zero)
    private let empty = EmptyNote(.perme, "Niente che aspetti te", "Incarichi, menzioni e consegne vicine si raccolgono qui.")
    private var core: AppCore { return AppCore.shared }

    func show() {
        if panel == nil { build() }
        render()
        NSApp.activate(ignoringOtherApps: true)
        panel?.makeKeyAndOrderFront(nil)
    }

    private func build() {
        let W: CGFloat = 540, H: CGFloat = 680
        let p = NSPanel(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
        p.title = "Per me"
        Style.dress(p)
        p.minSize = NSSize(width: 440, height: 420)
        p.isReleasedWhenClosed = false
        p.hidesOnDeactivate = false
        p.delegate = self
        let c = FlatPaperView(frame: NSRect(x: 0, y: 0, width: W, height: H))
        saluto.frame = NSRect(x: 25, y: H - 96, width: W - 50, height: 80)
        saluto.autoresizingMask = [.width, .minYMargin]
        c.addSubview(saluto)
        cifre.right = false
        cifre.frame = NSRect(x: 28, y: H - 170, width: W - 56, height: 54)
        cifre.autoresizingMask = [.width, .minYMargin]
        c.addSubview(cifre)
        let sv = NSScrollView(frame: NSRect(x: 0, y: 0, width: W, height: H - 190))
        sv.autoresizingMask = [.width, .height]
        sv.hasVerticalScroller = true
        sv.autohidesScrollers = true
        sv.drawsBackground = false
        doc.autoresizingMask = [.width]
        sv.documentView = doc
        c.addSubview(sv)
        scroll = sv
        empty.cover(sv)
        p.contentView = c
        p.center()
        panel = p
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: .dbChanged, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: .pfChanged, object: nil)
    }

    private var scheduled = false
    @objc private func changed() {
        guard !scheduled, panel?.isVisible == true else { return }
        scheduled = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in self?.scheduled = false; if self?.panel?.isVisible == true { self?.render() } }
    }

    private struct Voce { let icon: HPIcon, titolo: String, sotto: String, quando: String, viva: Bool; let open: () -> Void }

    private func render() {
        let df = DateFormatter(); df.locale = Locale(identifier: "it_IT")
        func quando(_ d: Date) -> String {
            df.dateFormat = Calendar.current.isDateInToday(d) ? "HH:mm" : "d MMM"
            return Calendar.current.isDateInYesterday(d) ? "ieri" : df.string(from: d)
        }
        func giornoOra(_ d: Date) -> String { df.dateFormat = "EEEE d MMMM 'alle' H:mm"; return df.string(from: d) }
        var incarichi: [Voce] = [], messaggi: [Voce] = []
        for (gruppo, list) in PerMe.entries() {
            for e in list {
                let task = gruppo == "Incarichi per te", ack = gruppo.hasPrefix("Aspettano")
                let v = Voce(icon: task ? .todo : .chat, titolo: String(e.text.replacingOccurrences(of: "\n", with: " ").prefix(200)),
                             sotto: e.from + " " + e.what.replacingOccurrences(of: " · ", with: ", "), quando: ack ? "da confermare" : quando(e.date), viva: ack) {
                    ChatWindowController.shared.show(convKey: e.convKey)
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { ChatWindowController.shared.reveal(messageId: e.id) }
                }
                if task { incarichi.append(v) } else { messaggi.append(v) }
            }
        }
        // i lavori del registro "Da fare" assegnati a me: scaduti, o da finire entro due settimane
        let mine = SharedDB.shared.records("todo", deleted: false)
            .filter { SharedDB.val($0, "assegnatoId") == core.myId && SharedDB.val($0, "fatto") != "1" }
            .compactMap { r -> (Int, Rec, Date)? in
                let k = SharedDB.val(r, "entro")
                guard let n = DateText.days(k), n <= 14, let d = DateText.iso.date(from: k) else { return nil }
                return (n, r, d)
            }.sorted { $0.0 < $1.0 }
        let lavori = mine.map { (n, r, d) -> Voce in
            let id = r.id, name = SharedDB.val(r, "lavoro")
            return Voce(icon: .todo, titolo: name.isEmpty ? "Lavoro senza nome" : name, sotto: SharedDB.val(r, "progetto"),
                        quando: Fascia.tra(d, scaduta: "scaduto"), viva: n <= 1) { RecordWindowController.todo.show(select: id) }
        }
        let vicine = Consegne.upcoming(days: 7)
        let consegne = vicine.filter { v in !mine.contains { $0.1.id == v.id } }.map { v -> Voce in
            let col = v.col, id = v.id
            return Voce(icon: .handoff, titolo: "Consegna: " + v.name, sotto: giornoOra(v.due) + (v.progress.map { ", \($0.0) elaborati pronti su \($0.1)" } ?? ""), quando: Fascia.tra(v.due),
                        viva: v.due.timeIntervalSinceNow < 3 * 86400) {
                (col == "pratiche" ? RecordWindowController.pratiche : RecordWindowController.todo).show(select: id)
            }
        }
        Saluto.scrivi(saluto, core.firstName(core.myName))
        let n1 = lavori.count + incarichi.count
        cifre.cifre = [Cifra(valore: "\(n1)", sotto: n1 == 1 ? "cosa\nda fare" : "cose\nda fare", viva: lavori.contains { $0.viva }),
                       Cifra(valore: "\(messaggi.count)", sotto: messaggi.count == 1 ? "messaggio\nper te" : "messaggi\nper te"),
                       Cifra(valore: "\(vicine.count)", sotto: vicine.count == 1 ? "consegna\nin settimana" : "consegne\nin settimana")]
        let all = lavori + incarichi + consegne + messaggi
        empty.isHidden = !all.isEmpty
        doc.subviews.forEach { $0.removeFromSuperview() }
        let w = scroll.contentSize.width
        doc.setFrameSize(NSSize(width: w, height: max(scroll.contentSize.height, CGFloat(all.count) * VoceView.alta + 16)))
        for (i, v) in all.enumerated() {
            let r = VoceView(v.icon, v.titolo, v.sotto, v.quando, viva: v.viva, prima: i == 0, frame: NSRect(x: 0, y: CGFloat(i) * VoceView.alta, width: w, height: VoceView.alta))
            r.autoresizingMask = [.width]
            r.onClick = v.open
            doc.addSubview(r)
        }
        if scroll.contentSize.width != w { doc.setFrameSize(NSSize(width: scroll.contentSize.width, height: doc.frame.height)) }
    }

    func windowDidBecomeKey(_ notification: Notification) { render() }
}
