import Cocoa
import ImageIO
import QuickLook

/// Anteprime dei file in chat: immagini (ImageIO), PDF (prima pagina) e, tramite Quick Look,
/// i formati che il Mac sa mostrare (Word, Excel, Pages, video, e DWG se c'è un plugin installato).
/// Generate in background e tenute in memoria; nessun file scritto su disco.
enum Anteprime {
    static let maxW: CGFloat = 380
    static let maxH: CGFloat = 260
    private static let queue = DispatchQueue(label: "hyperplus.anteprime", qos: .utility)
    private static var cache: [String: NSImage] = [:]     // chiave: percorso|data modifica; immagine vuota = nessuna anteprima
    private static var pending = Set<String>()
    private static var order: [String] = []               // uso più recente in fondo (punto 49: si toglie il più vecchio)
    private static func touch(_ key: String) {
        if let i = order.lastIndex(of: key) { order.remove(at: i) }
        order.append(key)
    }

    private static let imageExt: Set<String> = ["jpg", "jpeg", "png", "gif", "tif", "tiff", "heic", "bmp", "psd", "webp"]

    /// Anteprima pronta, oppure nil (in quel caso la genera e chiama `ready` sul main thread quando c'è).
    static func thumbnail(for path: String, ready: @escaping () -> Void) -> NSImage? {
        if path.hasPrefix("/Volumes/") { return remote(path, ready: ready) }
        guard let k = key(path) else { return nil }
        return cached(k, path, ready)
    }

    /// Un server che non risponde fermava tutta l'app: qui il disco si interroga in secondo piano e intanto si mostra l'ultima anteprima nota.
    private static var remoteKeys: [String: (key: String, at: Date)] = [:]
    private static var remoteAsking = Set<String>()
    private static let remoteQueue = DispatchQueue(label: "hyperplus.anteprime.server", qos: .utility)
    private static func remote(_ path: String, ready: @escaping () -> Void) -> NSImage? {
        let known = remoteKeys[path]
        if known.map({ Date().timeIntervalSince($0.at) > 60 }) ?? true, remoteAsking.insert(path).inserted {
            remoteQueue.async {
                let k = key(path)
                DispatchQueue.main.async {
                    remoteAsking.remove(path)
                    if remoteKeys.count > 2000 { remoteKeys.removeAll() }
                    remoteKeys[path] = (k ?? "", Date())
                    if let k = k, k != known?.key { if cached(k, path, ready) != nil { ready() } }
                }
            }
        }
        guard let k = known?.key, !k.isEmpty else { return nil }
        return cached(k, path, ready)
    }

    /// Percorso e data di modifica; nil se non è un file mostrabile.
    private static func key(_ path: String) -> String? {
        guard let attrs = try? FileManager.default.attributesOfItem(atPath: path),
              (attrs[.type] as? FileAttributeType) == .typeRegular,
              let size = (attrs[.size] as? NSNumber)?.int64Value, size > 0, size < 400_000_000,
              let mod = attrs[.modificationDate] as? Date else { return nil }
        return path + "|" + String(mod.timeIntervalSince1970)
    }

    private static func cached(_ key: String, _ path: String, _ ready: @escaping () -> Void) -> NSImage? {
        if let img = cache[key] { touch(key); return img.size.width > 0 ? img : nil }
        if pending.contains(key) { return nil }
        pending.insert(key)
        let url = URL(fileURLWithPath: path)
        queue.async {
            let img = make(url)
            DispatchQueue.main.async {
                pending.remove(key)
                cache[key] = img ?? NSImage()
                touch(key)
                // tetto alla memoria: si tolgono le meno usate, non tutte insieme (prima la chat ridisegnava tutto da capo)
                while cache.count > 140, !order.isEmpty { cache.removeValue(forKey: order.removeFirst()) }
                if img != nil { ready() }
            }
        }
        return nil
    }

    private static func make(_ url: URL) -> NSImage? {
        let ext = url.pathExtension.lowercased()
        let px = max(maxW, maxH) * 2   // nitida anche su schermi Retina
        var cg: CGImage?
        if imageExt.contains(ext) {
            cg = imageThumb(url, px)
        } else if ext == "pdf" {
            cg = pdfThumb(url, px)
        }
        if cg == nil {
            let opts = [kQLThumbnailOptionIconModeKey: false] as CFDictionary
            cg = QLThumbnailImageCreate(kCFAllocatorDefault, url as CFURL, CGSize(width: px, height: px), opts)?.takeRetainedValue()
        }
        guard let image = cg else { return nil }
        let w = CGFloat(image.width), h = CGFloat(image.height)
        guard w > 0, h > 0 else { return nil }
        let k = min(maxW / w, maxH / h, 1)
        return NSImage(cgImage: image, size: NSSize(width: max(1, w * k), height: max(1, h * k)))
    }

    private static func imageThumb(_ url: URL, _ px: CGFloat) -> CGImage? {
        guard let src = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let opts: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: Int(px)
        ]
        return CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary)
    }

    /// Prima pagina del PDF su fondo bianco (anche tavole grandi: si disegna solo ridotta).
    private static func pdfThumb(_ url: URL, _ px: CGFloat) -> CGImage? {
        guard let doc = CGPDFDocument(url as CFURL), let page = doc.page(at: 1) else { return nil }
        var box = page.getBoxRect(.cropBox)
        if page.rotationAngle % 180 != 0 { box = CGRect(x: 0, y: 0, width: box.height, height: box.width) }
        guard box.width >= 1, box.height >= 1, box.width < 1e6, box.height < 1e6 else { return nil }
        let k = min(px / box.width, px / box.height)
        let w = max(1, Int(box.width * k)), h = max(1, Int(box.height * k))
        guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                                  space: CGColorSpaceCreateDeviceRGB(),
                                  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        let r = CGRect(x: 0, y: 0, width: w, height: h)
        ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
        ctx.fill(r)
        ctx.interpolationQuality = .high
        // getDrawingTransform riduce ma non ingrandisce: per pagine piccole si scala a mano
        let pageBox = page.getBoxRect(.cropBox)
        let scale = min(CGFloat(w) / (page.rotationAngle % 180 != 0 ? pageBox.height : pageBox.width),
                        CGFloat(h) / (page.rotationAngle % 180 != 0 ? pageBox.width : pageBox.height))
        if scale > 1 {
            ctx.scaleBy(x: scale, y: scale)
            ctx.concatenate(page.getDrawingTransform(.cropBox, rect: CGRect(x: 0, y: 0, width: CGFloat(w) / scale,
                                                                             height: CGFloat(h) / scale), rotate: 0, preserveAspectRatio: true))
        } else {
            ctx.concatenate(page.getDrawingTransform(.cropBox, rect: r, rotate: 0, preserveAspectRatio: true))
        }
        ctx.drawPDFPage(page)
        return ctx.makeImage()
    }
}
