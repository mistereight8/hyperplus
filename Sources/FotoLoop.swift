import AppKit
import ImageIO
import AVFoundation

/// Inaugurazione con le foto dei lavori: una cartella scelta su un Mac viene preparata (JPEG fino a 2560 px,
/// orientamento giusto, in ordine di nome), mandata a tutti i Mac in rete e poi mostrata a schermo intero su ogni
/// schermo collegato (monitor e TV compresi), tutti sulla stessa foto. Il cambio foto attraversa lo studio come
/// l'onda: un fronte vermiglio porta la foto nuova da uno schermo all'altro nell'ordine della pianta.
/// Le foto restano solo nella cartella di Hyper+ del Mac; arrivando un nuovo gruppo, il precedente si cancella.
enum FotoLoop {
    static let slide = 8.0     // secondi per foto
    static let sweep = 1.8     // secondi del fronte che porta la foto nuova

    static var dir: URL { return Store.shared.dir.appendingPathComponent("inaugurazione", isDirectory: true) }
    static func setDir(_ set: String) -> URL { return dir.appendingPathComponent(set, isDirectory: true) }
    static func file(_ set: String, _ i: Int) -> URL { return setDir(set).appendingPathComponent(String(format: "%03d.jpg", i)) }
    static func have(_ set: String, _ i: Int) -> Bool { return FileManager.default.fileExists(atPath: file(set, i).path) }

    static func validSet(_ s: String) -> Bool {
        return s.count == 8 && s.allSatisfy { $0.isHexDigit || $0 == "-" }
    }

    /// Prepara le foto di una cartella. Restituisce il gruppo e quante foto sono pronte.
    static func prepare(folder: URL, progress: @escaping (Int, Int) -> Void) -> (set: String, count: Int)? {
        let exts: Set<String> = ["jpg", "jpeg", "png", "heic", "heif", "tif", "tiff", "webp", "gif", "bmp"]
        guard let items = try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil, options: [.skipsHiddenFiles]) else { return nil }
        let pics = items.filter { exts.contains($0.pathExtension.lowercased()) }
            .sorted { $0.lastPathComponent.localizedStandardCompare($1.lastPathComponent) == .orderedAscending }
        guard !pics.isEmpty else { return nil }
        let set = String(UUID().uuidString.prefix(8)).lowercased()
        clear(except: set)
        try? FileManager.default.createDirectory(at: setDir(set), withIntermediateDirectories: true)
        var n = 0
        let list = Array(pics.prefix(200))
        for (k, u) in list.enumerated() {
            autoreleasepool {
                progress(k + 1, list.count)
                guard let src = CGImageSourceCreateWithURL(u as CFURL, nil) else { return }
                let opts: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true,
                                             kCGImageSourceCreateThumbnailWithTransform: true,
                                             kCGImageSourceThumbnailMaxPixelSize: 2560]
                guard let cg = CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary) else { return }
                let rep = NSBitmapImageRep(cgImage: cg)
                guard let d = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.86]) else { return }
                if (try? d.write(to: file(set, n))) != nil { n += 1 }
            }
        }
        return n > 0 ? (set, n) : nil
    }

    static func videoFile(_ set: String) -> URL { return setDir(set).appendingPathComponent("video.mp4") }

    /// Converte il video in H.264 fino a 1080p (al massimo 3 minuti) nella cartella di Hyper+.
    static func prepareVideo(_ src: URL, progress: @escaping (Double) -> Void, done: @escaping ((set: String, count: Int)?) -> Void) {
        let set = String(UUID().uuidString.prefix(8)).lowercased()
        clear(except: set)
        try? FileManager.default.createDirectory(at: setDir(set), withIntermediateDirectories: true)
        let asset = AVURLAsset(url: src)
        guard let ex = AVAssetExportSession(asset: asset, presetName: AVAssetExportPreset1920x1080) else { done(nil); return }
        ex.outputURL = videoFile(set)
        ex.outputFileType = .mp4
        ex.shouldOptimizeForNetworkUse = true
        let dur = CMTimeGetSeconds(asset.duration)
        if dur.isFinite && dur > 180 { ex.timeRange = CMTimeRange(start: .zero, duration: CMTime(seconds: 180, preferredTimescale: 600)) }
        let t = Timer(timeInterval: 0.5, repeats: true) { _ in progress(Double(ex.progress)) }
        RunLoop.main.add(t, forMode: .common)
        ex.exportAsynchronously {
            DispatchQueue.main.async {
                t.invalidate()
                done(ex.status == .completed ? (set, 1) : nil)
            }
        }
    }

    static func sendVideo(_ set: String, to peer: String, done: @escaping () -> Void) {
        let core = AppCore.shared
        let u = videoFile(set)
        guard FileManager.default.fileExists(atPath: u.path) else { done(); return }
        var h = WireHeader(type: "file", fromId: core.myId, fromName: core.myName)
        h.conv = ConvRef.all
        h.fileName = "video.mp4"
        let attrs = try? FileManager.default.attributesOfItem(atPath: u.path)
        h.fileSize = (attrs?[.size] as? NSNumber)?.int64Value ?? 0
        h.slide = set + "/v"
        core.net.send(to: peer, header: h, fileURL: u, label: "Video per l'inaugurazione") { _ in DispatchQueue.main.async { done() } }
    }

    /// Tiene solo il gruppo indicato (le foto di prima si cancellano).
    static func clear(except keep: String) {
        guard let all = try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil) else { return }
        for u in all where u.lastPathComponent != keep { try? FileManager.default.removeItem(at: u) }
    }

    /// Foto arrivata da un altro Mac: header.slide = "gruppo/indice".
    static func receive(_ h: WireHeader, _ tmp: URL) {
        let parts = (h.slide ?? "").split(separator: "/").map(String.init)
        guard parts.count == 2, validSet(parts[0]) else { try? FileManager.default.removeItem(at: tmp); return }
        let dest: URL
        if parts[1] == "v" { dest = videoFile(parts[0]) }
        else if let i = Int(parts[1]), i >= 0, i < 200 { dest = file(parts[0], i) }
        else { try? FileManager.default.removeItem(at: tmp); return }
        clear(except: parts[0])
        try? FileManager.default.createDirectory(at: setDir(parts[0]), withIntermediateDirectories: true)
        try? FileManager.default.removeItem(at: dest)
        if (try? FileManager.default.moveItem(at: tmp, to: dest)) == nil { try? FileManager.default.removeItem(at: tmp) }
    }

    /// Manda le foto mancanti a un Mac, una alla volta; `done` alla fine (anche se qualcuna non è passata).
    static func send(_ set: String, count: Int, to peer: String, from i: Int = 0, done: @escaping () -> Void) {
        guard i < count else { done(); return }
        let core = AppCore.shared
        let u = file(set, i)
        guard FileManager.default.fileExists(atPath: u.path) else { send(set, count: count, to: peer, from: i + 1, done: done); return }
        var h = WireHeader(type: "file", fromId: core.myId, fromName: core.myName)
        h.fileName = u.lastPathComponent
        h.conv = ConvRef.all
        let attrs = try? FileManager.default.attributesOfItem(atPath: u.path)
        h.fileSize = (attrs?[.size] as? NSNumber)?.int64Value ?? 0
        h.slide = set + "/" + String(i)
        core.net.send(to: peer, header: h, fileURL: u, label: "Foto per l'inaugurazione") { _ in
            DispatchQueue.main.async { send(set, count: count, to: peer, from: i + 1, done: done) }
        }
    }
}

/// Finestrella di avanzamento mentre si preparano e si mandano le foto.
final class FotoProgress {
    static let shared = FotoProgress()
    private var panel: NSPanel?
    private var label: NSTextField?

    func show(_ text: String) {
        if panel == nil {
            let p = NSPanel(contentRect: NSRect(x: 0, y: 0, width: 380, height: 70), styleMask: [.titled, .utilityWindow],
                            backing: .buffered, defer: false)
            p.title = "Inaugurazione con le foto"
            p.isReleasedWhenClosed = false
            p.level = .floating
            let l = NSTextField(labelWithString: "")
            l.font = Style.font(12)
            l.frame = NSRect(x: 18, y: 24, width: 344, height: 22)
            p.contentView?.addSubview(l)
            p.center()
            panel = p; label = l
        }
        label?.stringValue = text
        panel?.orderFrontRegardless()
    }
    func close() { panel?.orderOut(nil) }
}
