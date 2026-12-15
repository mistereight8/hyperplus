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
    static func send(_ board: BoardView, to c: ConvRef, replyTo: String?, quote: String?, quoteOf: String?, done: @escaping (Bool) -> Void) {
        let items = board.items.filter { $0.deleted != true }
        guard !items.isEmpty else { done(false); return }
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
                let prev = dir.appendingPathComponent("anteprima.png")
                let ready = ok && FileManager.default.fileExists(atPath: prev.path)
                if ready { AppCore.shared.sendLive(id: id, preview: prev, zip: zip, to: c, replyTo: replyTo, quote: quote, quoteOf: quoteOf) }
                done(ready)
            }
        }
    }

    /// Importazione verificata (revisione 3, punto 09): si estrae in una cartella temporanea, si controlla che ci siano
    /// composizione e anteprima, poi si sposta al suo posto. Una cartella rimasta a metà non conta come "già ricevuto".
    static func receiveZip(_ h: WireHeader, _ id: String, _ zip: URL) {
        let fm = FileManager.default
        let dir = base.appendingPathComponent(id, isDirectory: true)
        func complete(_ d: URL) -> Bool {
            return fm.fileExists(atPath: d.appendingPathComponent("anteprima.png").path)
                && fm.fileExists(atPath: d.appendingPathComponent("composizione.json").path)
        }
        if complete(dir) && AppCore.shared.store.history.values.contains(where: { $0.contains { $0.liveId == id } }) {
            try? fm.removeItem(at: zip); return   // invio ritentato di un messaggio già importato
        }
        let c = AppCore.shared.convOf(h)
        let tmp = base.appendingPathComponent("arrivo-" + UUID().uuidString, isDirectory: true)
        DispatchQueue.global(qos: .userInitiated).async {
            try? fm.createDirectory(at: tmp, withIntermediateDirectories: true)
            let p = Process()
            p.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
            p.arguments = ["-x", "-k", zip.path, tmp.path]
            var ok = false
            do { try p.run(); p.waitUntilExit(); ok = p.terminationStatus == 0 } catch {}
            ok = ok && complete(tmp)
            if ok {
                try? fm.removeItem(at: dir)
                ok = (try? fm.moveItem(at: tmp, to: dir)) != nil
            }
            if ok { try? fm.removeItem(at: zip) } else { try? fm.removeItem(at: tmp) }   // lo zip resta nei ricevuti per il recupero
            DispatchQueue.main.async {
                guard ok else {
                    AppCore.shared.notifySimple(title: "Messaggio grafico non importato",
                                                body: "Da " + h.fromName + ": il pacchetto non è completo. Il file è rimasto nei ricevuti.")
                    return
                }
                let prev = dir.appendingPathComponent("anteprima.png")
                var item = ChatItem(id: h.msgId ?? UUID().uuidString, date: h.date ?? Date(), fromId: h.fromId, fromName: h.fromName, text: nil,
                                    fileName: "Messaggio grafico.png", filePath: prev.path, fileSize: nil, outgoing: false)
                item.liveId = id
                item.replyTo = h.replyTo
                item.quote = h.quote
                item.quoteOf = h.quoteOf
                guard !(AppCore.shared.store.history[c.key] ?? []).contains(where: { $0.id == item.id }) else { return }
                AppCore.shared.receivedExtra(item, in: c, body: "✎ Messaggio grafico")
            }
        }
    }
}
