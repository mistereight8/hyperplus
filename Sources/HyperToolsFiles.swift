import Cocoa
import PDFKit
import ImageIO
import CoreImage

// HYPER+ TOOLS · strumenti sui file (PDF, immagini, QR). Mai modificare gli originali: si scrive sempre
// un file nuovo, su temporaneo, e solo dove l'utente sceglie. Le password non si salvano.

enum HTFileTools {
    static let modules: [HTModule] = [pdf, immagini, qr]

    static func urls(_ inp: HTInputs, _ key: String = "files") -> [URL] {
        return inp.t(key).components(separatedBy: .newlines).map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }.map { URL(fileURLWithPath: ($0 as NSString).expandingTildeInPath) }
    }

    /// Pagine "1-3, 5, 8-6" (numerate da 1) → indici, nell'ordine scritto.
    static func pages(_ s: String, count: Int) -> Result<[Int], HTError> {
        var out: [Int] = []
        for part in s.split(whereSeparator: { $0 == "," || $0 == ";" || $0 == " " || $0 == "\n" }).map(String.init) {
            let r = part.split(separator: "-").map { Int($0.trimmingCharacters(in: .whitespaces)) }
            if r.count == 1, let a = r[0] { out.append(a) }
            else if r.count == 2, let a = r[0], let b = r[1] { out += a <= b ? Array(a...b) : Array((b...a).reversed()) }
            else { return .failure(HTError("intervallo non valido: «" + part + "»")) }
        }
        if out.isEmpty { return .failure(HTError("scrivi le pagine, es. 1-3, 5")) }
        if let bad = out.first(where: { $0 < 1 || $0 > count }) { return .failure(HTError("la pagina \(bad) non esiste (il documento ne ha \(count))")) }
        return .success(out.map { $0 - 1 })
    }

    /// Scrive su un file temporaneo e lo sposta nella destinazione scelta solo se tutto è andato bene.
    static func safeWrite(to url: URL, _ write: (URL) -> Bool) -> String? {
        let tmp = AppCore.tempFile(url.lastPathComponent)
        guard write(tmp), FileManager.default.fileExists(atPath: tmp.path) else { return "Scrittura non riuscita (spazio su disco o permessi)." }
        do {
            if FileManager.default.fileExists(atPath: url.path) { _ = try FileManager.default.replaceItemAt(url, withItemAt: tmp) }
            else { try FileManager.default.moveItem(at: tmp, to: url) }
            return nil
        } catch { return "Non riesco a salvare in quella posizione: " + error.localizedDescription }
    }

    static func uniqueURL(_ dir: URL, _ name: String) -> URL {
        var u = dir.appendingPathComponent(name)
        let base = (name as NSString).deletingPathExtension, ext = (name as NSString).pathExtension
        var i = 2
        while FileManager.default.fileExists(atPath: u.path) { u = dir.appendingPathComponent("\(base) \(i)" + (ext.isEmpty ? "" : "." + ext)); i += 1 }
        return u
    }

    /// Apre un PDF; se è protetto chiede la password (usata solo adesso, mai salvata).
    static func openPDF(_ u: URL, ask: Bool) -> (PDFDocument?, String?) {
        guard let d = PDFDocument(url: u) else { return (nil, u.lastPathComponent + ": non è un PDF leggibile o è danneggiato") }
        if d.isLocked {
            guard ask else { return (d, nil) }
            let a = NSAlert()
            a.messageText = "«" + u.lastPathComponent + "» è protetto da password"
            a.informativeText = "La password serve solo per questa operazione e non viene salvata."
            let f = NSSecureTextField(frame: NSRect(x: 0, y: 0, width: 240, height: 24))
            a.accessoryView = f
            a.addButton(withTitle: "Apri")
            a.addButton(withTitle: "Annulla")
            a.window.initialFirstResponder = f
            guard a.runModal() == .alertFirstButtonReturn, d.unlock(withPassword: f.stringValue) else { return (nil, u.lastPathComponent + ": password mancante o errata") }
        }
        return (d, nil)
    }

    static func pdfNotes(_ d: PDFDocument) -> [String] {
        var forms = 0, sigs = 0, notes = 0, boxes = 0
        for i in 0..<d.pageCount {
            guard let p = d.page(at: i) else { continue }
            if p.bounds(for: .cropBox) != p.bounds(for: .mediaBox) { boxes += 1 }
            for a in p.annotations {
                if a.type == "Widget" {
                    forms += 1
                    if a.widgetFieldType == .signature { sigs += 1 }
                } else if a.type != "Link" { notes += 1 }
            }
        }
        var w: [String] = []
        if sigs > 0 { w.append("contiene \(sigs) firme digitali: nel file nuovo non saranno più valide") }
        if forms > 0 { w.append("contiene campi di modulo: potrebbero non funzionare più") }
        if notes > 0 { w.append("contiene \(notes) annotazioni: la conservazione non è garantita") }
        if d.outlineRoot != nil { w.append("ha dei segnalibri: nel file nuovo potrebbero mancare") }
        if boxes > 0 { w.append("\(boxes) pagine hanno area di ritaglio diversa dal foglio (CropBox ≠ MediaBox): si conservano entrambe") }
        return w
    }

    // MARK: PDF

    static let pdfOps = ["Unisci nell'ordine dell'elenco", "Estrai pagine", "Ruota pagine", "Riordina pagine", "Dividi in un file per pagina"]
    static let pdf = HTModule(
        id: "pdf", title: "PDF", category: "PDF, immagini e utilità",
        summary: "Unire, estrarre, ruotare, riordinare e dividere PDF senza toccare gli originali.",
        synonyms: ["pdf", "unisci", "unire", "merge", "estrai", "pagine", "ruota", "dividi", "split", "riordina", "tavole"],
        fields: [
            HTField("files", "File PDF (trascinali qui; l'ordine è quello delle righe)", .files, section: "File"),
            HTField("op", "Operazione", .choice(pdfOps), section: "Operazione"),
            HTField("pp", "Pagine (es. 1-3, 5)", .lines("1-3, 5"), section: "Operazione", when: ("op", ["Estrai pagine", "Ruota pagine", "Riordina pagine"])),
            HTField("rot", "Rotazione", .choice(["90° in senso orario", "180°", "90° in senso antiorario"]), section: "Operazione", when: ("op", ["Ruota pagine"]))],
        action: HTAction(title: "Esegui…", perform: { inp, done in runPDF(inp, done) }),
        solve: { inp in
            var o = HTOutput()
            let list = urls(inp)
            guard !list.isEmpty else { o.missing = ["almeno un PDF (trascinalo nel riquadro)"]; return o }
            let op = pdfOps.firstIndex(of: inp.c("op")) ?? 0
            var rows: [[String]] = [], ok: [Bool] = [], total = 0
            for u in list {
                let (d, err) = openPDF(u, ask: false)
                if let e = err { rows.append([u.lastPathComponent, "—", e]); ok.append(false); continue }
                guard let doc = d else { continue }
                if doc.isLocked { rows.append([u.lastPathComponent, "?", "protetto: la password verrà chiesta"]); ok.append(true); continue }
                total += doc.pageCount
                rows.append([u.lastPathComponent, String(doc.pageCount), "leggibile"]); ok.append(true)
                for w in pdfNotes(doc) { o.warnings.append(u.lastPathComponent + ": " + w) }
            }
            o.table = HTTable(title: "File", headers: ["File", "Pagine", "Stato"], rows: rows, ok: ok, chosen: nil)
            if op != 0 && list.count > 1 { o.warnings.append("questa operazione usa solo il primo file dell'elenco") }
            if op == 1 || op == 2 || op == 3, let first = list.first, let d = PDFDocument(url: first), !d.isLocked {
                switch pages(inp.t("pp"), count: d.pageCount) {
                case .failure(let e): o.error = e.message; return o
                case .success(let idx):
                    if op == 3 && Set(idx).count != idx.count { o.warnings.append("alcune pagine sono ripetute") }
                    if op == 3 && Set(idx).count < d.pageCount { o.warnings.append("le pagine non elencate verranno escluse") }
                    o.details.append(HTRow(label: "Pagine scelte", value: String(idx.count)))
                }
            }
            o.results = [HTRow(label: "File", value: String(list.count)), HTRow(label: "Pagine in totale", value: String(total))]
            o.results.append(HTRow(label: "Operazione", value: pdfOps[op], highlight: true))
            o.assumptions = ["gli originali non vengono modificati; il risultato si salva dove scegli", "le password servono solo per l'operazione e non si salvano"]
            return o
        })

    static func runPDF(_ inp: HTInputs, _ done: @escaping (String) -> Void) {
        let list = urls(inp)
        let op = pdfOps.firstIndex(of: inp.c("op")) ?? 0
        var docs: [PDFDocument] = []
        for u in (op == 0 ? list : Array(list.prefix(1))) {
            let (d, err) = openPDF(u, ask: true)
            if let e = err { done(e); return }
            if let d = d { docs.append(d) }
        }
        guard let first = docs.first, let firstURL = list.first else { done("Nessun PDF da elaborare"); return }
        let out = PDFDocument()
        switch op {
        case 0:
            for d in docs { for i in 0..<d.pageCount { if let p = d.page(at: i)?.copy() as? PDFPage { out.insert(p, at: out.pageCount) } } }
        case 4:
            let pick = NSOpenPanel()
            pick.canChooseDirectories = true; pick.canChooseFiles = false; pick.canCreateDirectories = true
            pick.prompt = "Salva qui"
            pick.message = "Cartella dove salvare una pagina per file"
            guard pick.runModal() == .OK, let dir = pick.url else { done("Annullato"); return }
            let base = firstURL.deletingPathExtension().lastPathComponent
            var written = 0
            for i in 0..<first.pageCount {
                guard let p = first.page(at: i)?.copy() as? PDFPage else { continue }
                let one = PDFDocument(); one.insert(p, at: 0)
                let u = uniqueURL(dir, base + " p\(i + 1).pdf")
                if let e = safeWrite(to: u, { one.write(to: $0) }) { done(e); return }
                written += 1
            }
            done("Creati \(written) file in «" + dir.lastPathComponent + "»")
            return
        default:
            guard case .success(let idx) = pages(inp.t("pp"), count: first.pageCount) else { done("Pagine non valide"); return }
            if op == 2 {
                let deg = inp.c("rot").hasPrefix("180") ? 180 : (inp.c("rot").contains("antiorario") ? -90 : 90)
                let set = Set(idx)
                for i in 0..<first.pageCount {
                    guard let p = first.page(at: i)?.copy() as? PDFPage else { continue }
                    if set.contains(i) { p.rotation = ((p.rotation + deg) % 360 + 360) % 360 }
                    out.insert(p, at: out.pageCount)
                }
            } else {
                for i in idx { if let p = first.page(at: i)?.copy() as? PDFPage { out.insert(p, at: out.pageCount) } }
            }
        }
        let s = NSSavePanel()
        s.allowedFileTypes = ["pdf"]
        s.nameFieldStringValue = AppCore.safeFileName(firstURL.deletingPathExtension().lastPathComponent + (op == 0 ? " unito" : " modificato") + ".pdf")
        guard s.runModal() == .OK, let dest = s.url else { done("Annullato"); return }
        if list.contains(where: { $0.standardizedFileURL == dest.standardizedFileURL }) { done("Non si sovrascrive un originale: scegli un altro nome"); return }
        if let e = safeWrite(to: dest, { out.write(to: $0) }) { done(e); return }
        done("Salvato «" + dest.lastPathComponent + "» (\(out.pageCount) pagine)")
    }

    // MARK: Immagini

    static let imgOps = ["Ridimensiona (lato lungo)", "Ridimensiona e ritaglia a una proporzione", "Converti formato", "Comprimi JPEG"]
    static let immagini = HTModule(
        id: "immagini", title: "Immagini", category: "PDF, immagini e utilità",
        summary: "Ridimensionare, ritagliare, convertire e comprimere immagini; profilo colore e orientamento conservati.",
        synonyms: ["immagine", "foto", "jpeg", "jpg", "png", "ridimensiona", "comprimi", "converti", "ritaglia", "metadati", "exif", "render"],
        fields: [
            HTField("files", "Immagini (trascinale qui)", .files, section: "File"),
            HTField("op", "Operazione", .choice(imgOps), section: "Operazione"),
            HTField("lato", "Lato lungo", .number("px"), initial: "2000", section: "Operazione", when: ("op", ["Ridimensiona (lato lungo)", "Ridimensiona e ritaglia a una proporzione"])),
            HTField("ratio", "Proporzione", .choice(["16:9", "4:3", "3:2", "1:1", "9:16", "A (√2)"]), section: "Operazione", when: ("op", ["Ridimensiona e ritaglia a una proporzione"])),
            HTField("fmt", "Formato", .choice(["JPEG", "PNG", "TIFF"]), section: "Uscita"),
            HTField("q", "Qualità JPEG", .number("%"), initial: "85", section: "Uscita"),
            HTField("strip", "Togli i metadati (EXIF, GPS) dalla copia", .toggle, section: "Uscita")],
        action: HTAction(title: "Salva le copie…", perform: { inp, done in runImages(inp, done) }),
        solve: { inp in
            var o = HTOutput()
            let list = urls(inp)
            guard !list.isEmpty else { o.missing = ["almeno un'immagine (trascinala nel riquadro)"]; return o }
            var rows: [[String]] = [], ok: [Bool] = []
            for u in list {
                if let i = HTImageInfo.read(u) {
                    let t = target(i.px, inp)
                    rows.append([u.lastPathComponent, "\(i.px.0)×\(i.px.1)", "\(t.0)×\(t.1)", i.ppi.map { HTFormat.num($0.0, 0) + " ppi" } ?? "—", i.profile ?? "nessun profilo"])
                    ok.append(true)
                } else { rows.append([u.lastPathComponent, "non leggibile", "", "", ""]); ok.append(false) }
            }
            o.table = HTTable(title: "Immagini", headers: ["File", "Pixel", "Risultato", "Risoluzione", "Profilo"], rows: rows, ok: ok, chosen: nil)
            o.results = [HTRow(label: "Immagini", value: String(ok.filter { $0 }.count) + " su " + String(list.count), highlight: true),
                         HTRow(label: "Operazione", value: inp.c("op").isEmpty ? imgOps[0] : inp.c("op"))]
            if inp.c("fmt") == "JPEG" && rows.contains(where: { $0.count > 4 && $0[4] == "nessun profilo" }) { o.warnings.append("immagini senza profilo colore: verranno trattate come sRGB") }
            o.assumptions = ["copie nuove nella cartella scelta, con nome diverso: gli originali restano intatti",
                             "profilo colore conservato; orientamento applicato ai pixel", "nessun ingrandimento oltre la dimensione originale"]
            return o
        })

    static func ratioValue(_ s: String) -> Double {
        if s.hasPrefix("A") { return sqrt(2) }
        let p = s.split(separator: ":").compactMap { Double($0) }
        return p.count == 2 && p[1] > 0 ? p[0] / p[1] : 1
    }

    static func target(_ px: (Int, Int), _ inp: HTInputs) -> (Int, Int) {
        let op = imgOps.firstIndex(of: inp.c("op")) ?? 0
        var w = Double(px.0), h = Double(px.1)
        if op == 1 {
            var r = ratioValue(inp.c("ratio").isEmpty ? "16:9" : inp.c("ratio"))
            if (w < h) != (r < 1) && inp.c("ratio") != "1:1" && !inp.c("ratio").hasPrefix("9:16") && !inp.c("ratio").hasPrefix("A") { r = 1 / r }
            if inp.c("ratio").hasPrefix("A") && w < h { r = 1 / r }
            if w / h > r { w = h * r } else { h = w / r }
        }
        if op <= 1, let L = inp.v("lato"), L > 0 {
            let k = min(1, L / max(w, h))
            w *= k; h *= k
        }
        return (max(1, Int(w.rounded())), max(1, Int(h.rounded())))
    }

    static func runImages(_ inp: HTInputs, _ done: @escaping (String) -> Void) {
        let list = urls(inp)
        let pick = NSOpenPanel()
        pick.canChooseDirectories = true; pick.canChooseFiles = false; pick.canCreateDirectories = true
        pick.prompt = "Salva qui"
        pick.message = "Cartella per le copie (gli originali non si toccano)"
        guard pick.runModal() == .OK, let dir = pick.url else { done("Annullato"); return }
        let fmt = inp.c("fmt").isEmpty ? "JPEG" : inp.c("fmt")
        let (uti, ext) = fmt == "PNG" ? ("public.png", "png") : (fmt == "TIFF" ? ("public.tiff", "tif") : ("public.jpeg", "jpg"))
        let q = min(1, max(0.05, (inp.v("q") ?? 85) / 100))
        let op = imgOps.firstIndex(of: inp.c("op")) ?? 0
        var ok = 0, errors: [String] = []
        for u in list {
            guard let src = CGImageSourceCreateWithURL(u as CFURL, nil), let info = HTImageInfo.read(u) else { errors.append(u.lastPathComponent); continue }
            let t = target(info.px, inp)
            // miniatura alla dimensione voluta, con l'orientamento EXIF applicato
            let maxSide = op <= 1 ? max(t.0, t.1) : max(info.px.0, info.px.1)
            let opts: [String: Any] = [kCGImageSourceCreateThumbnailFromImageAlways as String: true, kCGImageSourceCreateThumbnailWithTransform as String: true,
                                       kCGImageSourceThumbnailMaxPixelSize as String: op == 1 ? max(info.px.0, info.px.1) : maxSide]
            guard var img = CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary) else { errors.append(u.lastPathComponent); continue }
            if op == 1 {
                let r = Double(t.0) / Double(t.1)
                var cw = Double(img.width), ch = Double(img.height)
                if cw / ch > r { cw = ch * r } else { ch = cw / r }
                let rect = CGRect(x: (Double(img.width) - cw) / 2, y: (Double(img.height) - ch) / 2, width: cw, height: ch).integral
                guard let c = img.cropping(to: rect) else { errors.append(u.lastPathComponent); continue }
                img = c
                if max(img.width, img.height) > max(t.0, t.1), let cs = img.colorSpace ?? CGColorSpace(name: CGColorSpace.sRGB),
                   let ctx = CGContext(data: nil, width: t.0, height: t.1, bitsPerComponent: 8, bytesPerRow: 0, space: cs,
                                       bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
                    ctx.interpolationQuality = .high
                    ctx.draw(img, in: CGRect(x: 0, y: 0, width: t.0, height: t.1))
                    if let r2 = ctx.makeImage() { img = r2 }
                }
            }
            let dest = uniqueURL(dir, u.deletingPathExtension().lastPathComponent + " " + (op == 3 ? "compressa" : "copia") + "." + ext)
            var props: [String: Any] = [:]
            if !inp.f("strip"), let p = CGImageSourceCopyPropertiesAtIndex(src, 0, nil) as? [String: Any] {
                for k in [kCGImagePropertyExifDictionary, kCGImagePropertyIPTCDictionary, kCGImagePropertyTIFFDictionary, kCGImagePropertyDPIWidth, kCGImagePropertyDPIHeight] {
                    if let v = p[k as String] { props[k as String] = v }
                }
                if var tiff = props[kCGImagePropertyTIFFDictionary as String] as? [String: Any] {
                    tiff[kCGImagePropertyTIFFOrientation as String] = 1
                    props[kCGImagePropertyTIFFDictionary as String] = tiff
                }
            }
            props[kCGImagePropertyOrientation as String] = 1
            if uti == "public.jpeg" { props[kCGImageDestinationLossyCompressionQuality as String] = q }
            let err = safeWrite(to: dest) { tmp in
                guard let d = CGImageDestinationCreateWithURL(tmp as CFURL, uti as CFString, 1, nil) else { return false }
                CGImageDestinationAddImage(d, img, props as CFDictionary)
                return CGImageDestinationFinalize(d)
            }
            if err == nil { ok += 1 } else { errors.append(u.lastPathComponent) }
        }
        done("Salvate \(ok) copie in «" + dir.lastPathComponent + "»" + (errors.isEmpty ? "" : "; non riuscite: " + errors.joined(separator: ", ")))
    }

    // MARK: QR

    static let qr = HTModule(
        id: "qr", title: "Codice QR", category: "PDF, immagini e utilità",
        summary: "QR generato sul Mac, senza servizi esterni, con margine e contrasto corretti; PNG o PDF.",
        synonyms: ["qr", "qrcode", "codice", "link", "cartello", "cantiere", "wifi"],
        fields: [
            HTField("txt", "Contenuto (testo o indirizzo)", .lines("https://"), section: "Contenuto"),
            HTField("ecc", "Correzione d'errore", .choice(["M (15%)", "L (7%)", "Q (25%)", "H (30%)"]), section: "Aspetto"),
            HTField("quiet", "Margine bianco", .number("moduli"), initial: "4", section: "Aspetto"),
            HTField("mod", "Dimensione del modulo (PNG)", .number("px"), initial: "10", section: "Aspetto"),
            HTField("fmt", "Salva come", .choice(["PNG", "PDF vettoriale"]), section: "Aspetto")],
        action: HTAction(title: "Salva QR…", perform: { inp, done in runQR(inp, done) }),
        solve: { inp in
            var o = HTOutput()
            let t = inp.t("txt").trimmingCharacters(in: .whitespacesAndNewlines)
            guard !t.isEmpty, t != "https://" else { o.missing = ["il contenuto del codice"]; return o }
            guard let m = matrix(t, ecc: String(inp.c("ecc").prefix(1))) else { o.error = "contenuto troppo lungo per un codice QR"; return o }
            let quiet = max(0, Int(inp.v("quiet") ?? 4))
            let px = max(1, Int(inp.v("mod") ?? 10))
            let n = m.count + 2 * quiet
            o.results = [HTRow(label: "Moduli", value: "\(m.count) × \(m.count) (+ margine \(quiet))", highlight: true),
                         HTRow(label: "PNG", value: "\(n * px) × \(n * px) px")]
            if quiet < 4 { o.warnings.append("margine sotto i 4 moduli raccomandati: alcuni lettori potrebbero non riconoscerlo") }
            o.assumptions = ["generato sul Mac (CoreImage), nessun servizio esterno", "il contenuto non viene aperto né verificato: controlla l'indirizzo prima di stamparlo"]
            var d = HTDrawing()
            d.caption = "Anteprima"
            d.poly([HTPt(0, 0), HTPt(Double(n), 0), HTPt(Double(n), Double(n)), HTPt(0, Double(n))], closed: true, .faint)
            for (y, row) in m.enumerated() {
                for (x, on) in row.enumerated() where on {
                    let X = Double(x + quiet), Y = Double(m.count - 1 - y + quiet)
                    d.poly([HTPt(X, Y), HTPt(X + 1, Y), HTPt(X + 1, Y + 1), HTPt(X, Y + 1)], closed: true, .solid, fill: true)
                }
            }
            o.drawings = [d]
            return o
        })

    /// Matrice dei moduli (true = scuro), senza margine.
    static func matrix(_ text: String, ecc: String) -> [[Bool]]? {
        guard let f = CIFilter(name: "CIQRCodeGenerator") else { return nil }
        f.setValue(text.data(using: .utf8), forKey: "inputMessage")
        f.setValue(["L", "M", "Q", "H"].contains(ecc) ? ecc : "M", forKey: "inputCorrectionLevel")
        guard let ci = f.outputImage else { return nil }
        let ctx = CIContext(options: nil)
        guard let cg = ctx.createCGImage(ci, from: ci.extent) else { return nil }
        let w = cg.width, h = cg.height
        guard let data = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(),
                                   bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return nil }
        data.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
        guard let buf = data.data?.assumingMemoryBound(to: UInt8.self) else { return nil }
        var m: [[Bool]] = (0..<h).map { y in (0..<w).map { x in buf[y * w + x] < 128 } }
        // via le righe e colonne bianche di bordo (il margine lo aggiungiamo noi)
        while let r = m.first, !r.contains(true) { m.removeFirst() }
        while let r = m.last, !r.contains(true) { m.removeLast() }
        while !m.isEmpty, !m.contains(where: { $0.first == true }) { m = m.map { Array($0.dropFirst()) } }
        while !m.isEmpty, !m.contains(where: { $0.last == true }) { m = m.map { Array($0.dropLast()) } }
        return m.isEmpty ? nil : m
    }

    static func runQR(_ inp: HTInputs, _ done: @escaping (String) -> Void) {
        let t = inp.t("txt").trimmingCharacters(in: .whitespacesAndNewlines)
        guard let m = matrix(t, ecc: String(inp.c("ecc").prefix(1))) else { done("Contenuto non valido"); return }
        let quiet = max(0, Int(inp.v("quiet") ?? 4)), px = max(1, Int(inp.v("mod") ?? 10))
        let n = m.count + 2 * quiet
        let pdf = inp.c("fmt").hasPrefix("PDF")
        let s = NSSavePanel()
        s.allowedFileTypes = [pdf ? "pdf" : "png"]
        s.nameFieldStringValue = "QR." + (pdf ? "pdf" : "png")
        guard s.runModal() == .OK, let dest = s.url else { done("Annullato"); return }
        let err = safeWrite(to: dest) { tmp in
            if pdf {
                var box = CGRect(x: 0, y: 0, width: n * 8, height: n * 8)
                guard let ctx = CGContext(tmp as CFURL, mediaBox: &box, nil) else { return false }
                ctx.beginPDFPage(nil)
                ctx.setFillColor(CGColor(gray: 1, alpha: 1)); ctx.fill(box)
                ctx.setFillColor(CGColor(gray: 0, alpha: 1))
                for (y, row) in m.enumerated() { for (x, on) in row.enumerated() where on {
                    ctx.fill(CGRect(x: (x + quiet) * 8, y: (m.count - 1 - y + quiet) * 8, width: 8, height: 8))
                } }
                ctx.endPDFPage(); ctx.closePDF()
                return true
            }
            let side = n * px
            guard let ctx = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceGray(),
                                      bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return false }
            ctx.setFillColor(CGColor(gray: 1, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: side, height: side))
            ctx.setFillColor(CGColor(gray: 0, alpha: 1))
            for (y, row) in m.enumerated() { for (x, on) in row.enumerated() where on {
                ctx.fill(CGRect(x: (x + quiet) * px, y: (m.count - 1 - y + quiet) * px, width: px, height: px))
            } }
            guard let img = ctx.makeImage(), let d = CGImageDestinationCreateWithURL(tmp as CFURL, "public.png" as CFString, 1, nil) else { return false }
            CGImageDestinationAddImage(d, img, nil)
            return CGImageDestinationFinalize(d)
        }
        done(err ?? "QR salvato: «" + dest.lastPathComponent + "»")
    }
}
