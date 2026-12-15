import Cocoa

// Meeting: prima della riunione si mettono da parte messaggi, immagini, documenti e decisioni
// (clic destro "Aggiungi alla riunione"). La presentazione va a schermo intero con il logo dello studio;
// durante la riunione si registrano decisioni (nel registro), incarichi (nei "Da fare") e note.
// Alla fine si esporta il verbale in PDF, lo si manda in chat o lo si stampa con Print+.

struct MeetingItem: Codable, Equatable {
    var convKey: String
    var msgId: String
}

final class Meeting {
    static let shared = Meeting()
    private let key = "hp.meeting.items"
    private(set) var items: [MeetingItem] = []

    private init() {
        if let d = UserDefaults.standard.data(forKey: key), let v = try? JSONDecoder().decode([MeetingItem].self, from: d) { items = v }
    }

    private func save() {
        if let d = try? JSONEncoder().encode(items) { UserDefaults.standard.set(d, forKey: key) }
    }

    func contains(_ convKey: String, _ msgId: String) -> Bool { return items.contains(MeetingItem(convKey: convKey, msgId: msgId)) }

    func toggle(_ convKey: String, _ msgId: String) {
        let it = MeetingItem(convKey: convKey, msgId: msgId)
        if let i = items.firstIndex(of: it) { items.remove(at: i) } else { items.append(it) }
        save()
    }

    func clear() { items = []; save() }

    func chatItem(_ m: MeetingItem) -> ChatItem? {
        return AppCore.shared.store.history[m.convKey]?.first { $0.id == m.msgId }
    }

    /// Prepara la riunione: titolo, poi presentazione.
    func start() {
        let list = items.filter { chatItem($0).map { $0.deleted != true } ?? false }   // niente argomenti eliminati (punto 32)
        guard !list.isEmpty else {
            AppCore.shared.alert("Per preparare la riunione: clic destro sui messaggi, le immagini e i documenti da discutere, poi \u{201C}Aggiungi alla riunione\u{201D}.")
            return
        }
        let a = NSAlert()
        a.messageText = "Riunione · \(list.count) argomenti"
        a.informativeText = "Si apre a schermo intero. Frecce per scorrere; D = decisione, I = incarico, N = nota; Esc per finire e scrivere il verbale."
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 22))
        f.placeholderString = "Titolo (es. Riunione di cantiere Villorba)"
        a.accessoryView = f
        a.addButton(withTitle: "Inizia")
        a.addButton(withTitle: "Svuota l'elenco")
        a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = f
        NSApp.activate(ignoringOtherApps: true)
        let r = a.runModal()
        if r == .alertSecondButtonReturn { clear(); return }
        guard r == .alertFirstButtonReturn else { return }
        let title = f.stringValue.trimmingCharacters(in: .whitespaces).isEmpty ? "Riunione" : f.stringValue.trimmingCharacters(in: .whitespaces)
        PresentationWindow.open(title: title, items: list)
    }
}

/// Voce del verbale.
struct MinuteEntry {
    enum Kind { case decisione, incarico, nota }
    var kind: Kind
    var text: String
    var slide: Int
}

final class KeyWindow: NSWindow {
    override var canBecomeKey: Bool { return true }
    override var canBecomeMain: Bool { return true }
}

final class SlideView: NSView {
    var onKey: ((NSEvent) -> Void)?
    var draw_: ((NSRect) -> Void)?
    override var acceptsFirstResponder: Bool { return true }
    override var isFlipped: Bool { return true }
    override func keyDown(with e: NSEvent) { onKey?(e) }
    override func draw(_ dirtyRect: NSRect) { draw_?(bounds) }
    override func mouseDown(with event: NSEvent) { window?.makeFirstResponder(self) }
}

final class PresentationWindow: NSObject {
    private static var current: PresentationWindow?
    private let window: KeyWindow
    private let view = SlideView(frame: .zero)
    private let title: String
    private let items: [MeetingItem]
    private var index = 0
    private var minutes: [MinuteEntry] = []
    private let started = Date()
    private var core: AppCore { return AppCore.shared }

    static func open(title: String, items: [MeetingItem]) {
        let p = PresentationWindow(title: title, items: items)
        current = p
        p.window.makeKeyAndOrderFront(nil)
        p.window.makeFirstResponder(p.view)
        NSApp.activate(ignoringOtherApps: true)
    }

    private init(title: String, items: [MeetingItem]) {
        self.title = title
        self.items = items
        let screen = NSScreen.main ?? NSScreen.screens[0]
        window = KeyWindow(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        super.init()
        window.level = .floating
        window.backgroundColor = .white
        window.isReleasedWhenClosed = false
        window.collectionBehavior = [.fullScreenPrimary]
        view.frame = NSRect(origin: .zero, size: screen.frame.size)
        view.autoresizingMask = [.width, .height]
        window.contentView = view
        view.onKey = { [weak self] e in self?.key(e) }
        view.draw_ = { [weak self] r in self?.drawSlide(r) }
    }

    private func key(_ e: NSEvent) {
        switch e.keyCode {
        case 124, 49, 125: if index < items.count - 1 { index += 1; view.needsDisplay = true }   // → spazio ↓
        case 123, 126: if index > 0 { index -= 1; view.needsDisplay = true }                     // ← ↑
        case 53: finish()
        default:
            switch e.charactersIgnoringModifiers?.lowercased() {
            case "d": decision()
            case "i": task()
            case "n": note()
            default: break
            }
        }
    }

    // MARK: Disegno

    private func drawSlide(_ r: NSRect) {
        NSColor.white.setFill(); NSBezierPath.fill(r)
        let ink = NSColor.black, muted = NSColor(white: 0.45, alpha: 1)
        let m: CGFloat = max(40, r.width * 0.05)
        if let logo = Style.currentLogo() {
            let h: CGFloat = 34, w = logo.size.height > 0 ? logo.size.width / logo.size.height * h : h
            logo.draw(in: NSRect(x: m, y: m * 0.6, width: w, height: h), from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
        }
        func text(_ s: String, _ rect: NSRect, _ size: CGFloat, medium: Bool = false, color: NSColor = .black, center: Bool = false) {
            let p = NSMutableParagraphStyle(); p.alignment = center ? .center : .left; p.lineBreakMode = .byWordWrapping
            NSAttributedString(string: s, attributes: [.font: Style.font(size, medium: medium), .foregroundColor: color, .paragraphStyle: p])
                .draw(with: rect, options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])
        }
        text(title.uppercased(), NSRect(x: r.width - m - 500, y: m * 0.6 + 8, width: 500, height: 22), 13, medium: true, color: muted)
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "d MMMM yyyy, HH:mm"
        let content = NSRect(x: m, y: m * 0.6 + 70, width: r.width - 2 * m, height: r.height - m * 0.6 - 70 - 90)
        guard let it = Meeting.shared.chatItem(items[index]) else { return }
        let conv = ConvRef(key: items[index].convKey).map { core.title($0) } ?? ""
        let who = it.outgoing ? core.myName : it.fromName
        text(who + "  ·  " + f.string(from: it.date) + "  ·  " + conv, NSRect(x: content.minX, y: content.minY, width: content.width, height: 24), 15, color: muted)
        let body = NSRect(x: content.minX, y: content.minY + 40, width: content.width, height: content.height - 40)
        var img: NSImage?
        let hiddenFile = it.spoiler == true   // allegato oscurato: in proiezione non si mostra (punto 32)
        if hiddenFile {
            text("📎  Allegato oscurato", NSRect(x: body.minX, y: body.minY + body.height * 0.35, width: body.width, height: 60), 34, medium: true, center: true)
        } else if let p = it.filePath, FileManager.default.fileExists(atPath: p) {
            if UnoPerCento.isImage(p) { img = NSImage(contentsOfFile: p) }
            else if p.lowercased().hasSuffix(".pdf") { img = NSImage(contentsOf: Votazioni.imageFile(URL(fileURLWithPath: p))) }
        } else if let pid = it.pollId, let p = Votazioni.shared.poll(pid) {
            img = Votazioni.shared.image(p, 0)
        }
        if let im = img, im.size.width > 0 {
            let hasText = !(it.text ?? "").isEmpty
            let area = hasText ? NSRect(x: body.minX, y: body.minY, width: body.width, height: body.height - 80) : body
            let k = min(area.width / im.size.width, area.height / im.size.height)
            let dst = NSRect(x: area.midX - im.size.width * k / 2, y: area.minY, width: im.size.width * k, height: im.size.height * k)
            im.draw(in: dst, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
            if hasText { text(AppCore.hidingSpoilers(it.text ?? ""), NSRect(x: body.minX, y: body.maxY - 70, width: body.width, height: 70), 20) }
            if img != nil && it.filePath == nil { text(AppCore.hidingSpoilers(it.text ?? ""), NSRect(x: body.minX, y: body.maxY - 30, width: body.width, height: 30), 16, color: muted) }
        } else if hiddenFile {
        } else if let fn = it.fileName {
            text("📎  " + fn, NSRect(x: body.minX, y: body.minY + body.height * 0.35, width: body.width, height: 60), 34, medium: true, center: true)
        } else {
            let t = AppCore.hidingSpoilers(it.text ?? "")
            let size: CGFloat = t.count < 120 ? 44 : (t.count < 400 ? 30 : 22)
            text(t, body.insetBy(dx: 0, dy: 20), size, medium: t.count < 120)
        }
        if let d = Decisioni.shared.forMessage(it.id) {
            text("⚖︎  Decisione · " + d.voce + " · " + Decisioni.shared.statoText(d), NSRect(x: content.minX, y: content.maxY + 8, width: content.width, height: 24), 15, medium: true,
                 color: Style.accent)
        }
        // piede: numero, comandi, voci del verbale già registrate
        let foot = r.height - 44
        text("\(index + 1) / \(items.count)", NSRect(x: m, y: foot, width: 120, height: 20), 13, medium: true, color: muted)
        text("← →  scorri     D  decisione     I  incarico     N  nota     Esc  fine e verbale", NSRect(x: m + 130, y: foot, width: 700, height: 20), 12, color: muted)
        let here = minutes.filter { $0.slide == index }.count
        if here > 0 || !minutes.isEmpty {
            text("Verbale: \(minutes.count) voci" + (here > 0 ? " (\(here) su questo argomento)" : ""), NSRect(x: r.width - m - 360, y: foot, width: 360, height: 20), 12,
                 medium: true, color: ink)
        }
    }

    // MARK: Decisioni, incarichi, note

    private func prompt(_ title: String, _ placeholder: String, extra: NSView? = nil) -> String? {
        window.level = .normal
        defer { window.level = .floating; window.makeFirstResponder(view) }
        let a = NSAlert()
        a.messageText = title
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 360, height: extra == nil ? 24 : 24 + (extra!.frame.height + 8)))
        let f = NSTextField(frame: NSRect(x: 0, y: v.frame.height - 24, width: 360, height: 24))
        f.placeholderString = placeholder
        v.addSubview(f)
        if let e = extra { e.frame.origin = NSPoint(x: 0, y: 0); v.addSubview(e) }
        a.accessoryView = v
        a.addButton(withTitle: "Registra")
        a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = f
        guard a.runModal() == .alertFirstButtonReturn else { return nil }
        let t = f.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        return t.isEmpty ? nil : t
    }

    private func decision() {
        let mi = items[index]
        let it = Meeting.shared.chatItem(mi)
        window.level = .normal
        let d = Decisioni.shared.ask(convKey: mi.convKey, text: it?.text ?? "", msgId: it?.text != nil ? mi.msgId : nil)
        window.level = .floating
        window.makeFirstResponder(view)
        if let d = d { minutes.append(MinuteEntry(kind: .decisione, text: d.voce + ": " + d.testo, slide: index)) }
        view.needsDisplay = true
    }

    private func task() {
        let peers = [core.myId] + core.store.peers.keys.filter { $0 != core.myId }.sorted { core.peerName($0) < core.peerName($1) }
        let box = NSView(frame: NSRect(x: 0, y: 0, width: 360, height: 26))
        let who = NSPopUpButton(frame: NSRect(x: 0, y: 0, width: 220, height: 26), pullsDown: false)
        who.addItems(withTitles: peers.map { $0 == core.myId ? core.myName + " (tu)" : core.peerName($0) })
        box.addSubview(who)
        let date = NSDatePicker(frame: NSRect(x: 230, y: 0, width: 130, height: 26))
        date.datePickerElements = .yearMonthDay
        date.dateValue = Date().addingTimeInterval(7 * 86400)
        box.addSubview(date)
        guard let t = prompt("Incarico", "es. aggiornare le piante del piano terra", extra: box) else { return }
        let p = peers[max(0, who.indexOfSelectedItem)]
        let id = SharedDB.shared.create("todo", team: core.myTeam)
        let conv = ConvRef(key: items[index].convKey).map { core.title($0) } ?? ""
        // stesso formato della finestra Da fare: id per i filtri, nome per la lettura (punto 29)
        SharedDB.shared.set(id, col: "todo", ["lavoro": t, "assegnatoId": p, "assegnato": p == core.myId ? core.myName : core.peerName(p), "entro": DateText.iso.string(from: date.dateValue),
                                              "progetto": conv, "note": "Dalla riunione: " + title])
        minutes.append(MinuteEntry(kind: .incarico, text: t + " → " + core.peerName(p) + ", entro " + Decisioni.day.string(from: date.dateValue), slide: index))
        view.needsDisplay = true
    }

    private func note() {
        guard let t = prompt("Nota del verbale", "es. il cliente chiede una variante al portico") else { return }
        minutes.append(MinuteEntry(kind: .nota, text: t, slide: index))
        view.needsDisplay = true
    }

    // MARK: Verbale

    private func finish() {
        window.orderOut(nil)
        PresentationWindow.current = nil
        let doc = minutesText()
        let a = NSAlert()
        a.messageText = "Fine riunione · verbale"
        a.informativeText = "\(minutes.count) voci: \(minutes.filter { $0.kind == .decisione }.count) decisioni, \(minutes.filter { $0.kind == .incarico }.count) incarichi (già nei Da fare), \(minutes.filter { $0.kind == .nota }.count) note."
        a.addButton(withTitle: "Salva il verbale in PDF…")
        a.addButton(withTitle: "Mandalo in chat")
        if PrintPlusLink.isInstalled { a.addButton(withTitle: "Stampa con Print+") }
        a.addButton(withTitle: "Chiudi")
        NSApp.activate(ignoringOtherApps: true)
        let r = a.runModal()
        let name = AppCore.safeFileName("Verbale " + title + " " + Decisioni.day.string(from: started).replacingOccurrences(of: "/", with: "-") + ".pdf")
        let u = AppCore.tempFile(name)
        switch r {
        case .alertFirstButtonReturn:
            let s = NSSavePanel()
            s.allowedFileTypes = ["pdf"]
            s.nameFieldStringValue = name
            if s.runModal() == .OK, let dest = s.url, !PresentationWindow.writePDF(doc, to: dest) { core.alert("Non riesco a salvare il verbale in PDF.") }
        case .alertSecondButtonReturn:
            // destinazione scelta esplicitamente, senza ripieghi; con argomenti di altre chat si può escluderli (punto 24)
            guard let dest = askDestination() else { return }
            let c = dest.0
            let text = dest.1 ? minutesText(onlyConv: c.key) : doc
            guard ChatWindowController.convExists(c) else {
                core.alert("La conversazione scelta non esiste più: il verbale non è stato inviato."); return
            }
            guard PresentationWindow.writePDF(text, to: u), FileManager.default.fileExists(atPath: u.path) else {
                core.alert("Il PDF del verbale non si è potuto creare: non è stato inviato niente."); return
            }
            core.sendFiles([u], to: c)
            ChatWindowController.shared.show(convKey: c.key)
        case .alertThirdButtonReturn where PrintPlusLink.isInstalled:
            guard PresentationWindow.writePDF(doc, to: u) else { core.alert("Il PDF del verbale non si è potuto creare."); return }
            if let e = PrintPlusLink.print([u]) { core.alert(e) }
        default: break
        }
    }

    /// Scelta della chat a cui mandare il verbale. nil = annullato. only = solo gli argomenti di quella chat.
    private func askDestination() -> (ConvRef, Bool)? {
        var keys: [String] = []
        for m in items where !keys.contains(m.convKey) { keys.append(m.convKey) }
        let convs = keys.compactMap { ConvRef(key: $0) }.filter { ChatWindowController.convExists($0) }
        guard !convs.isEmpty else { core.alert("Le conversazioni degli argomenti non esistono più: salva il verbale in PDF."); return nil }
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 360, height: 60))
        let pop = NSPopUpButton(frame: NSRect(x: 0, y: 32, width: 360, height: 26), pullsDown: false)
        pop.addItems(withTitles: convs.map { c in core.title(c) + "  (\(items.filter { $0.convKey == c.key }.count) argomenti)" })
        v.addSubview(pop)
        let only = NSButton(checkboxWithTitle: "Solo gli argomenti di questa conversazione", target: nil, action: nil)
        only.frame = NSRect(x: 0, y: 4, width: 360, height: 20)
        only.state = keys.count > 1 ? .on : .off
        only.isEnabled = keys.count > 1
        v.addSubview(only)
        let a = NSAlert()
        a.messageText = "A quale conversazione mando il verbale?"
        a.informativeText = keys.count > 1
            ? "Gli argomenti vengono da \(keys.count) conversazioni diverse: chi riceve il verbale vedrebbe anche quelli delle altre, a meno che non li escludi."
            : "Il verbale riporta gli argomenti di questa conversazione."
        a.accessoryView = v
        a.addButton(withTitle: "Invia il verbale")
        a.addButton(withTitle: "Annulla")
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return nil }
        return (convs[max(0, pop.indexOfSelectedItem)], only.state == .on)
    }

    private func minutesText(onlyConv: String) -> NSAttributedString {
        let keepIdx = Set(items.enumerated().filter { $0.element.convKey == onlyConv }.map { $0.offset })
        let saved = minutes
        minutes = minutes.filter { keepIdx.contains($0.slide) }
        let savedItems = itemsFilter
        itemsFilter = keepIdx
        defer { minutes = saved; itemsFilter = savedItems }
        return minutesText()
    }

    private var itemsFilter: Set<Int>?

    private func minutesText() -> NSAttributedString {
        let s = NSMutableAttributedString()
        func add(_ t: String, _ size: CGFloat, medium: Bool = false, color: NSColor = .black, space: CGFloat = 6) {
            let p = NSMutableParagraphStyle(); p.paragraphSpacing = space
            s.append(NSAttributedString(string: t + "\n", attributes: [.font: Style.font(size, medium: medium), .foregroundColor: color, .paragraphStyle: p]))
        }
        let f = DateFormatter(); f.locale = Locale(identifier: "it_IT"); f.dateFormat = "EEEE d MMMM yyyy, HH:mm"
        add("SIGNOROTTO+PARTNERS", 10, medium: true, color: NSColor(white: 0.4, alpha: 1))
        add("Verbale · " + title, 20, medium: true, space: 4)
        add(f.string(from: started) + " – " + DateFormatter.localizedString(from: Date(), dateStyle: .none, timeStyle: .short) + "  ·  redatto da " + core.myName,
            10.5, color: NSColor(white: 0.4, alpha: 1), space: 16)
        for (i, m) in items.enumerated() {
            if let f = itemsFilter, !f.contains(i) { continue }
            guard let it = Meeting.shared.chatItem(m), it.deleted != true else { continue }
            let head = "\(i + 1). " + String((it.text.map { AppCore.hidingSpoilers($0) } ?? (it.spoiler == true ? "Allegato oscurato" : it.fileName) ?? "").replacingOccurrences(of: "\n", with: " ").prefix(140))
            add(head, 12.5, medium: true, space: 4)
            add("da " + (it.outgoing ? core.myName : it.fromName) + ", " + (ConvRef(key: m.convKey).map { core.title($0) } ?? ""), 9.5,
                color: NSColor(white: 0.45, alpha: 1), space: 4)
            for e in minutes where e.slide == i {
                let tag = e.kind == .decisione ? "DECISIONE" : (e.kind == .incarico ? "INCARICO" : "NOTA")
                add("   " + tag + "  " + e.text, 11, medium: e.kind != .nota, space: 3)
            }
            s.append(NSAttributedString(string: "\n"))
        }
        let dec = minutes.filter { $0.kind == .decisione }, inc = minutes.filter { $0.kind == .incarico }
        if !dec.isEmpty { add("Decisioni", 14, medium: true); dec.forEach { add("• " + $0.text, 11) } }
        if !inc.isEmpty { add("Incarichi", 14, medium: true); inc.forEach { add("• " + $0.text, 11) } }
        return s
    }

    /// PDF A4 a più pagine dal testo del verbale.
    @discardableResult
    static func writePDF(_ text: NSAttributedString, to url: URL) -> Bool {
        let pi = NSPrintInfo()
        pi.paperSize = NSSize(width: 595, height: 842)
        pi.topMargin = 56; pi.bottomMargin = 56; pi.leftMargin = 56; pi.rightMargin = 56
        pi.horizontalPagination = .fit
        pi.verticalPagination = .automatic
        pi.jobDisposition = .save
        pi.dictionary()[NSPrintInfo.AttributeKey.jobSavingURL] = url
        let tv = NSTextView(frame: NSRect(x: 0, y: 0, width: 595 - 112, height: 842))
        tv.textStorage?.setAttributedString(text)
        tv.sizeToFit()
        let op = NSPrintOperation(view: tv, printInfo: pi)
        op.showsPrintPanel = false
        op.showsProgressPanel = false
        try? FileManager.default.removeItem(at: url)
        return op.run() && FileManager.default.fileExists(atPath: url.path)
    }
}
