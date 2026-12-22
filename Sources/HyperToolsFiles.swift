import Cocoa
import PDFKit
import ImageIO

// HYPER+ TOOLS · strumenti sui file (PDF, immagini). Mai modificare gli originali: si scrive sempre
// un file nuovo, su temporaneo, e solo dove l'utente sceglie. Le password non si salvano.

enum HTFileTools {
    static let modules: [HTModule] = [pdf, immagini, palette]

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

    // MARK: Palette

    static let palette = HTModule(
        id: "palette", title: "Palette di un'immagine", category: "Grafica e stampa",
        summary: "I colori principali di un'immagine con la percentuale di superficie che occupano: HEX, RGB e campioni.",
        synonyms: ["palette", "colori principali", "colori dominanti", "percentuale", "estrai colori", "campionario", "moodboard",
                   "foto", "render", "immagine", "tavolozza", "cartella colori"],
        fields: [
            HTField("files", "Immagine (trascinala qui)", .files, section: "Immagine"),
            HTField("n", "Quanti colori", .count, initial: "5", section: "Opzioni", presets: ["3", "5", "8"]),
            HTField("bg", "Ignora lo sfondo bianco", .toggle, help: "Esclude i bianchi quasi puri (fondi di loghi, scontorni, tavole).", section: "Opzioni")],
        action: HTAction(title: "Copia la palette", perform: { inp, done in
            guard let u = urls(inp).first, let r = HTPalette.extract(u, ignoreWhite: inp.f("bg")) else { done("Nessuna immagine leggibile"); return }
            let n = min(12, max(1, inp.i("n") ?? 5))
            let txt = r.colors.prefix(n).map { HTColors.hexText($0.rgb) + "\t" + HTFormat.num($0.share * 100, 1) + " %" }.joined(separator: "\n")
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(txt, forType: .string)
            done("Palette copiata (\(min(n, r.colors.count)) colori)")
        }),
        solve: { inp in
            var o = HTOutput()
            let list = urls(inp)
            guard let u = list.first else { o.missing = ["un'immagine (trascinala nel riquadro)"]; return o }
            let n = inp.i("n") ?? 5
            guard n >= 1, n <= 12 else { o.error = "i colori vanno da 1 a 12"; return o }
            guard let r = HTPalette.extract(u, ignoreWhite: inp.f("bg")) else { o.error = u.lastPathComponent + ": non è un'immagine leggibile"; return o }
            guard !r.colors.isEmpty else { o.error = "nessun pixel utile: l'immagine è trasparente" + (inp.f("bg") ? " o tutta bianca" : ""); return o }
            if list.count > 1 { o.warnings.append("si analizza solo la prima immagine dell'elenco") }
            let top = Array(r.colors.prefix(n))
            let rest = max(0, 1 - top.reduce(0) { $0 + $1.share })
            var rows: [[String]] = []
            for (i, c) in top.enumerated() {
                let hex = HTColors.hexText(c.rgb)
                o.results.append(HTRow(label: "\(i + 1)°", value: hex + "   " + HTFormat.num(c.share * 100, 1) + " %", highlight: i == 0))
                rows.append(["\(i + 1)", hex, "\(Int(c.rgb.r.rounded())), \(Int(c.rgb.g.rounded())), \(Int(c.rgb.b.rounded()))", HTFormat.num(c.share * 100, 1) + " %"])
            }
            if rest >= 0.0005 {
                o.results.append(HTRow(label: "Altri colori", value: HTFormat.num(rest * 100, 1) + " %"))
                rows.append(["", "altri", "", HTFormat.num(rest * 100, 1) + " %"])
            }
            o.table = HTTable(title: "Palette", headers: ["#", "HEX", "RGB", "Superficie"], rows: rows, ok: rows.map { _ in true }, chosen: nil)
            if r.colors.count < n { o.warnings.append("l'immagine ha solo \(r.colors.count) colori distinguibili") }
            if rest > 0.3 { o.warnings.append("immagine molto varia: i primi \(top.count) colori coprono il " + HTFormat.num((1 - rest) * 100, 0) + " % della superficie") }
            if r.excluded > 0.0005 { o.details.append(HTRow(label: "Escluso (trasparente" + (inp.f("bg") ? " o bianco" : "") + ")", value: HTFormat.num(r.excluded * 100, 1) + " % dell'immagine")) }
            o.details.append(HTRow(label: "Immagine", value: HTFormat.int(r.px.0) + " × " + HTFormat.int(r.px.1) + " px"))
            var d = HTDrawing()
            d.caption = "Palette (sRGB) · superficie"
            d.palette = top.map { HTChip(rgb: [$0.rgb.r / 255, $0.rgb.g / 255, $0.rgb.b / 255], share: $0.share, text: HTColors.hexText($0.rgb)) }
            if rest >= 0.005 { d.palette.append(HTChip(rgb: nil, share: rest, text: "altri")) }
            o.drawings = [d]
            o.assumptions = ["analisi su una copia ridotta (lato 256 px) convertita in sRGB: l'originale non si tocca",
                             "percentuali di superficie occupata, non di importanza visiva",
                             "colori molto simili riuniti in uno solo (differenza ΔE < 8)", "zone trasparenti escluse"]
            o.warnings.append("HEX e RGB sono sRGB: nessuna corrispondenza RAL, NCS o Pantone garantita")
            return o
        })
}

/// Colori principali di un'immagine: istogramma su una copia ridotta in sRGB, raggruppamento k-means in CIELAB,
/// fusione dei gruppi quasi uguali. Risultato in cache per file, data di modifica e opzione.
enum HTPalette {
    struct Color { var rgb: HTColors.RGB; var share: Double }
    struct Result { var colors: [Color]; var excluded: Double; var px: (Int, Int) }

    private static var cache: (key: String, result: Result)?

    static func extract(_ u: URL, ignoreWhite: Bool) -> Result? {
        let mtime = ((try? FileManager.default.attributesOfItem(atPath: u.path))?[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0
        let key = u.path + "|" + String(mtime) + "|" + (ignoreWhite ? "1" : "0")
        if let c = cache, c.key == key { return c.result }
        guard let r = compute(u, ignoreWhite: ignoreWhite) else { return nil }
        cache = (key, r)
        return r
    }

    private static func lab(_ r: Double, _ g: Double, _ b: Double) -> (Double, Double, Double) {
        func lin(_ c: Double) -> Double { let v = c / 255; return v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4) }
        let R = lin(r), G = lin(g), B = lin(b)
        let X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047
        let Y = 0.2126 * R + 0.7152 * G + 0.0722 * B
        let Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883
        func f(_ t: Double) -> Double { return t > 0.008856 ? pow(t, 1.0 / 3) : 7.787 * t + 16.0 / 116 }
        let fx = f(X), fy = f(Y), fz = f(Z)
        return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))
    }

    private static func compute(_ u: URL, ignoreWhite: Bool) -> Result? {
        guard let src = CGImageSourceCreateWithURL(u as CFURL, nil), let info = HTImageInfo.read(u) else { return nil }
        let opts: [String: Any] = [kCGImageSourceCreateThumbnailFromImageAlways as String: true,
                                   kCGImageSourceCreateThumbnailWithTransform as String: true,
                                   kCGImageSourceThumbnailMaxPixelSize as String: 256]
        guard let img = CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary),
              let cs = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        let w = img.width, h = img.height
        guard w > 0, h > 0, let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: cs,
                                                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        ctx.clear(CGRect(x: 0, y: 0, width: w, height: h))
        ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
        guard let raw = ctx.data else { return nil }
        let p = raw.bindMemory(to: UInt8.self, capacity: w * h * 4)

        // istogramma a 5 bit per canale, con la media vera dei pixel di ogni cella
        let bins = 32768
        var cnt = [Double](repeating: 0, count: bins), sr = cnt, sg = cnt, sb = cnt
        var used = 0.0, skipped = 0.0
        for i in 0..<(w * h) {
            let a = Double(p[i * 4 + 3])
            if a < 128 { skipped += 1; continue }
            let r = min(255, Double(p[i * 4]) * 255 / a), g = min(255, Double(p[i * 4 + 1]) * 255 / a), b = min(255, Double(p[i * 4 + 2]) * 255 / a)
            if ignoreWhite && r >= 242 && g >= 242 && b >= 242 { skipped += 1; continue }
            let k = (Int(r) >> 3) << 10 | (Int(g) >> 3) << 5 | (Int(b) >> 3)
            cnt[k] += 1; sr[k] += r; sg[k] += g; sb[k] += b
            used += 1
        }
        let all = used + skipped
        guard used > 0 else { return Result(colors: [], excluded: all > 0 ? skipped / all : 0, px: info.px) }

        struct Pt { var rgb: (Double, Double, Double); var lab: (Double, Double, Double); var w: Double }
        var pts: [Pt] = []
        for k in 0..<bins where cnt[k] > 0 {
            let c = (sr[k] / cnt[k], sg[k] / cnt[k], sb[k] / cnt[k])
            pts.append(Pt(rgb: c, lab: lab(c.0, c.1, c.2), w: cnt[k]))
        }
        func d2(_ a: (Double, Double, Double), _ b: (Double, Double, Double)) -> Double {
            let x = a.0 - b.0, y = a.1 - b.1, z = a.2 - b.2
            return x * x + y * y + z * z
        }

        // centri iniziali: la cella più pesante, poi quelle lontane dai centri già scelti pesate per diffusione (deterministico)
        let k = min(pts.count, 16)
        var centers: [(Double, Double, Double)] = [pts.max { $0.w < $1.w }!.lab]
        var near = pts.map { d2($0.lab, centers[0]) }
        while centers.count < k {
            var best = -1.0, bi = 0
            for (i, q) in pts.enumerated() { let s = near[i] * q.w; if s > best { best = s; bi = i } }
            if best <= 0 { break }
            centers.append(pts[bi].lab)
            for i in pts.indices { near[i] = min(near[i], d2(pts[i].lab, pts[bi].lab)) }
        }
        var assign = [Int](repeating: 0, count: pts.count)
        for _ in 0..<24 {
            var changed = false
            for (i, q) in pts.enumerated() {
                var bj = 0, bd = Double.greatestFiniteMagnitude
                for (j, c) in centers.enumerated() { let dd = d2(q.lab, c); if dd < bd { bd = dd; bj = j } }
                if assign[i] != bj { assign[i] = bj; changed = true }
            }
            var acc = [(Double, Double, Double, Double)](repeating: (0, 0, 0, 0), count: centers.count)
            for (i, q) in pts.enumerated() {
                let j = assign[i]
                acc[j].0 += q.lab.0 * q.w; acc[j].1 += q.lab.1 * q.w; acc[j].2 += q.lab.2 * q.w; acc[j].3 += q.w
            }
            for j in centers.indices where acc[j].3 > 0 { centers[j] = (acc[j].0 / acc[j].3, acc[j].1 / acc[j].3, acc[j].2 / acc[j].3) }
            if !changed { break }
        }

        // gruppi: colore = media dei pixel in sRGB, peso = numero di pixel
        struct G { var lab: (Double, Double, Double); var r: Double; var g: Double; var b: Double; var w: Double }
        var groups = [G](repeating: G(lab: (0, 0, 0), r: 0, g: 0, b: 0, w: 0), count: centers.count)
        for (i, q) in pts.enumerated() {
            let j = assign[i]
            groups[j].r += q.rgb.0 * q.w; groups[j].g += q.rgb.1 * q.w; groups[j].b += q.rgb.2 * q.w; groups[j].w += q.w
        }
        groups = groups.filter { $0.w > 0 }.map { (g: G) -> G in var x = g; x.r /= x.w; x.g /= x.w; x.b /= x.w; x.lab = lab(x.r, x.g, x.b); return x }

        // fusione dei gruppi quasi uguali (ΔE76 < 8)
        var merged = true
        while merged && groups.count > 1 {
            merged = false
            var bi = 0, bj = 0, bd = Double.greatestFiniteMagnitude
            for i in groups.indices { for j in (i + 1)..<groups.count { let dd = d2(groups[i].lab, groups[j].lab); if dd < bd { bd = dd; bi = i; bj = j } } }
            if bd < 64 {
                let a = groups[bi], b = groups[bj], W = a.w + b.w
                var m = G(lab: (0, 0, 0), r: (a.r * a.w + b.r * b.w) / W, g: (a.g * a.w + b.g * b.w) / W, b: (a.b * a.w + b.b * b.w) / W, w: W)
                m.lab = lab(m.r, m.g, m.b)
                groups[bi] = m
                groups.remove(at: bj)
                merged = true
            }
        }
        let colors = groups.sorted { $0.w > $1.w }.map { Color(rgb: HTColors.RGB(r: $0.r, g: $0.g, b: $0.b), share: $0.w / used) }
        return Result(colors: colors, excluded: all > 0 ? skipped / all : 0, px: info.px)
    }
}
