import Cocoa

// Live Message: sopra il campo di scrittura si apre una superficie dove mescolare immagini (incolla o trascina),
// testi, frecce, quote e campioni. Invio manda un unico messaggio grafico; chi lo riceve può aprirlo,
// intervenire sulla composizione e rispondere con la sua versione (collegata all'originale).
// Il messaggio viaggia come pacchetto (composizione + immagini + anteprima PNG).

enum LiveMessages {
    static var base: URL { return Store.shared.dir.appendingPathComponent("live", isDirectory: true) }

    /// Nuova bozza vuota, o copia modificabile di un messaggio ricevuto.
    static func draft(from liveId: String? = nil) -> (folder: URL, items: [BoardItem]) {
        let d = base.appendingPathComponent("bozza-" + UUID().uuidString, isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        guard let id = liveId else { return (d, []) }
        let src = base.appendingPathComponent(id, isDirectory: true)
        var items: [BoardItem] = []
        if let data = try? Data(contentsOf: src.appendingPathComponent("composizione.json")),
           let v = try? JSONDecoder().decode([BoardItem].self, from: data) { items = v }
        for it in items { if let f = it.file { try? FileManager.default.copyItem(at: src.appendingPathComponent(f), to: d.appendingPathComponent(f)) } }
        return (d, items)
    }

    /// Prepara il pacchetto e lo manda nella conversazione.
    static func send(_ board: BoardView, to c: ConvRef, quote: String?, quoteOf: String?) {
        let items = board.items.filter { $0.deleted != true }
        guard !items.isEmpty else { return }
        let id = UUID().uuidString
        let dir = base.appendingPathComponent(id, isDirectory: true)
        let fm = FileManager.default
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        for it in items { if let f = it.file { try? fm.copyItem(at: board.folder.appendingPathComponent(f), to: dir.appendingPathComponent(f)) } }
        if let d = try? JSONEncoder().encode(items) { try? d.write(to: dir.appendingPathComponent("composizione.json")) }
        // anteprima PNG dell'area usata
        board.deselect()
        let r = board.contentBounds
        if let rep = board.bitmapImageRepForCachingDisplay(in: r) {
            board.cacheDisplay(in: r, to: rep)
            if let png = rep.representation(using: .png, properties: [:]) { try? png.write(to: dir.appendingPathComponent("anteprima.png")) }
        }
        let zip = Store.shared.outbox.appendingPathComponent(id, isDirectory: true).appendingPathComponent("messaggio-grafico.zip")
        try? fm.createDirectory(at: zip.deletingLastPathComponent(), withIntermediateDirectories: true)
        DispatchQueue.global(qos: .userInitiated).async {
            let p = Process()
            p.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
            p.arguments = ["-c", "-k", dir.path, zip.path]
            var ok = false
            do { try p.run(); p.waitUntilExit(); ok = p.terminationStatus == 0 } catch {}
            DispatchQueue.main.async {
                if ok { AppCore.shared.sendLive(id: id, preview: dir.appendingPathComponent("anteprima.png"), zip: zip, to: c, quote: quote, quoteOf: quoteOf) }
                else { AppCore.shared.alert("Non riesco a preparare il messaggio grafico.") }
            }
        }
    }

    static func receiveZip(_ h: WireHeader, _ id: String, _ zip: URL) {
        let dir = base.appendingPathComponent(id, isDirectory: true)
        if FileManager.default.fileExists(atPath: dir.path) { try? FileManager.default.removeItem(at: zip); return }   // invio ritentato
        let c = AppCore.shared.convOf(h)
        DispatchQueue.global(qos: .userInitiated).async {
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            let p = Process()
            p.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
            p.arguments = ["-x", "-k", zip.path, dir.path]
            var ok = false
            do { try p.run(); p.waitUntilExit(); ok = p.terminationStatus == 0 } catch {}
            try? FileManager.default.removeItem(at: zip)
            DispatchQueue.main.async {
                guard ok else { return }
                let prev = dir.appendingPathComponent("anteprima.png")
                var item = ChatItem(id: h.msgId ?? UUID().uuidString, date: h.date ?? Date(), fromId: h.fromId, fromName: h.fromName, text: nil,
                                    fileName: "Messaggio grafico.png", filePath: prev.path, fileSize: nil, outgoing: false)
                item.liveId = id
                item.quote = h.quote
                item.quoteOf = h.quoteOf
                AppCore.shared.receivedExtra(item, in: c, body: "✎ Messaggio grafico")
            }
        }
    }
}
