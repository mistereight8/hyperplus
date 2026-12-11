import Cocoa

final class FlippedView: NSView {
    override var isFlipped: Bool { return true }
}

enum Dialogs {
    static func askText(title: String, message: String, value: String, ok: String) -> String? {
        let a = NSAlert()
        a.messageText = title
        a.informativeText = message
        a.addButton(withTitle: ok)
        a.addButton(withTitle: "Annulla")
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 280, height: 24))
        f.stringValue = value
        a.accessoryView = f
        a.window.initialFirstResponder = f
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return nil }
        let s = f.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        return s.isEmpty ? nil : s
    }

    /// Come askText, ma un campo vuoto è una risposta valida (nil solo se si annulla).
    static func askTextAllowEmpty(title: String, message: String, value: String, ok: String) -> String? {
        let a = NSAlert()
        a.messageText = title
        a.informativeText = message
        a.addButton(withTitle: ok)
        a.addButton(withTitle: "Annulla")
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 120, height: 24))
        f.stringValue = value
        f.placeholderString = "gg/mm"
        a.accessoryView = f
        a.window.initialFirstResponder = f
        NSApp.activate(ignoringOtherApps: true)
        guard a.runModal() == .alertFirstButtonReturn else { return nil }
        return f.stringValue
    }

    /// Scelta di una o più persone (aggiungi al gruppo, chiama più persone).
    /// `name`: se non è nil compare anche un campo per il nome (es. nome del nuovo gruppo).
    static func pickPeople(title: String, message: String, ok: String, exclude: Set<String>,
                           onlineOnly: Bool = false, name: String? = nil) -> (name: String, people: [String])? {
        let core = AppCore.shared
        let peers = core.sortedPeers().filter { !exclude.contains($0.id) && (!onlineOnly || core.net.isOnline($0.id)) }
        if peers.isEmpty {
            core.alert(onlineOnly ? "Nessun altro computer in rete al momento." : "Non ci sono altre persone da aggiungere.")
            return nil
        }
        let a = NSAlert()
        a.messageText = title
        a.informativeText = message
        a.addButton(withTitle: ok)
        a.addButton(withTitle: "Annulla")

        let width: CGFloat = 320
        let rowH: CGFloat = 22
        let listH = CGFloat(peers.count) * rowH + 4
        let visibleH = min(listH, 264)
        let top: CGFloat = name == nil ? 0 : 34
        let container = NSView(frame: NSRect(x: 0, y: 0, width: width, height: visibleH + top))
        var field: NSTextField?
        if let n = name {
            let f = NSTextField(frame: NSRect(x: 0, y: visibleH + 8, width: width, height: 24))
            f.placeholderString = "Nome del gruppo"
            f.stringValue = n
            container.addSubview(f)
            field = f
        }
        let doc = FlippedView(frame: NSRect(x: 0, y: 0, width: width - 20, height: listH))
        var boxes: [(NSButton, String)] = []
        for (i, p) in peers.enumerated() {
            let online = core.net.isOnline(p.id)
            let b = NSButton(checkboxWithTitle: p.name + (online ? "" : "  (non in rete)"), target: nil, action: nil)
            b.frame = NSRect(x: 6, y: CGFloat(i) * rowH + 2, width: width - 34, height: rowH)
            doc.addSubview(b)
            boxes.append((b, p.id))
        }
        let scroll = NSScrollView(frame: NSRect(x: 0, y: 0, width: width, height: visibleH))
        scroll.hasVerticalScroller = true
        scroll.borderType = .bezelBorder
        scroll.documentView = doc
        container.addSubview(scroll)
        a.accessoryView = container
        NSApp.activate(ignoringOtherApps: true)
        while true {
            guard a.runModal() == .alertFirstButtonReturn else { return nil }
            let chosen = boxes.filter { $0.0.state == .on }.map { $0.1 }
            let n = field?.stringValue.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
            if chosen.isEmpty { core.alert("Scegli almeno una persona."); continue }
            if field != nil && n.isEmpty { core.alert("Scrivi un nome per il gruppo."); continue }
            return (n, chosen)
        }
    }

    /// Crea o modifica un gruppo: nome + scelta dei computer.
    static func editGroup(_ existing: WorkGroup?) -> (name: String, members: [String])? {
        let core = AppCore.shared
        let peers = core.sortedPeers()

        let a = NSAlert()
        a.messageText = existing == nil ? "Nuovo gruppo" : "Modifica gruppo"
        a.informativeText = "Dai un nome al gruppo e scegli i computer che ne fanno parte. Il gruppo comparirà anche sui loro Mac."
        a.addButton(withTitle: existing == nil ? "Crea gruppo" : "Salva")
        a.addButton(withTitle: "Annulla")

        let width: CGFloat = 320
        let rowH: CGFloat = 22
        let listH = max(CGFloat(peers.count), 1) * rowH + 4
        let visibleH = min(listH, 264)

        let container = NSView(frame: NSRect(x: 0, y: 0, width: width, height: visibleH + 34))
        let name = NSTextField(frame: NSRect(x: 0, y: visibleH + 8, width: width, height: 24))
        name.placeholderString = "Nome del gruppo (es. Ufficio tecnico)"
        name.stringValue = existing?.name ?? ""
        container.addSubview(name)

        let doc = FlippedView(frame: NSRect(x: 0, y: 0, width: width - 20, height: listH))
        var boxes: [(NSButton, String)] = []
        if peers.isEmpty {
            let l = NSTextField(labelWithString: "Nessun computer trovato finora in rete.")
            l.frame = NSRect(x: 6, y: 2, width: width - 30, height: 20)
            doc.addSubview(l)
        }
        for (i, p) in peers.enumerated() {
            let online = core.net.isOnline(p.id)
            let b = NSButton(checkboxWithTitle: p.name + (online ? "" : "  (non in rete)"), target: nil, action: nil)
            b.frame = NSRect(x: 6, y: CGFloat(i) * rowH + 2, width: width - 34, height: rowH)
            b.state = (existing?.members.contains(p.id) ?? false) ? .on : .off
            doc.addSubview(b)
            boxes.append((b, p.id))
        }
        let scroll = NSScrollView(frame: NSRect(x: 0, y: 0, width: width, height: visibleH))
        scroll.hasVerticalScroller = true
        scroll.borderType = .bezelBorder
        scroll.documentView = doc
        container.addSubview(scroll)

        a.accessoryView = container
        a.window.initialFirstResponder = name
        NSApp.activate(ignoringOtherApps: true)

        while true {
            guard a.runModal() == .alertFirstButtonReturn else { return nil }
            let n = name.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
            let members = boxes.filter { $0.0.state == .on }.map { $0.1 }
            if n.isEmpty {
                core.alert("Scrivi un nome per il gruppo.")
                continue
            }
            if members.isEmpty {
                core.alert("Scegli almeno un computer.")
                continue
            }
            return (n, members)
        }
    }
}
