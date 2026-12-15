import Cocoa

// HYPER+ TOOLS · esportazione PDF vettoriale (testo e schemi restano vettori; A4, più pagine se serve).

final class HTExportView: NSView {
    private let moduleTitle: String
    private let inputs: [(String, String)]
    private let output: HTOutput
    private var blocks: [(height: CGFloat, draw: (NSRect) -> Void)] = []
    override var isFlipped: Bool { return true }

    init(module: HTModule, inputs: [(String, String)], output: HTOutput, width: CGFloat) {
        moduleTitle = module.title
        self.inputs = inputs
        self.output = output
        super.init(frame: NSRect(x: 0, y: 0, width: width, height: 100))
        prepare(width)
    }
    required init?(coder: NSCoder) { fatalError("non usato") }

    private let ink = NSColor(white: 0.08, alpha: 1)
    private let muted = NSColor(white: 0.42, alpha: 1)
    private let accent = NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 1)

    private func text(_ s: NSAttributedString, width: CGFloat) {
        let h = ceil(s.boundingRect(with: NSSize(width: width, height: 10_000), options: [.usesLineFragmentOrigin, .usesFontLeading]).height) + 2
        blocks.append((h, { r in s.draw(with: NSRect(x: r.minX, y: r.minY, width: width, height: h), options: [.usesLineFragmentOrigin, .usesFontLeading]) }))
    }
    private func gap(_ h: CGFloat) { blocks.append((h, { _ in })) }
    private func heading(_ t: String, width: CGFloat) {
        gap(10)
        text(Style.label(t.uppercased(), size: 8.5, color: muted, spacing: 1.1, medium: true), width: width)
        let c = ink.withAlphaComponent(0.25)
        blocks.append((6, { r in c.setFill(); NSBezierPath.fill(NSRect(x: r.minX, y: r.minY + 2, width: width, height: 0.5)) }))
    }

    private func prepare(_ w: CGFloat) {
        let df = DateFormatter()
        df.locale = Locale(identifier: "it_IT")
        df.dateFormat = "d MMMM yyyy, HH:mm"
        let head = NSMutableAttributedString(attributedString: Style.label("HYPER+", size: 10, color: ink, spacing: 1.4, medium: true))
        head.append(Style.label("  /  TOOLS", size: 10, color: accent, spacing: 1.4, medium: true))
        text(head, width: w)
        gap(4)
        text(Style.label(moduleTitle, size: 22, color: ink, spacing: -0.2, medium: true), width: w)
        text(Style.label(df.string(from: Date()) + "  ·  " + HTEngineVersion, size: 9, color: muted, spacing: 0.2), width: w)
        let tabs = NSMutableParagraphStyle()
        tabs.tabStops = [NSTextTab(textAlignment: .left, location: 200)]
        tabs.headIndent = 200
        func rows(_ list: [(String, String, Bool)], big: Bool) {
            let s = NSMutableAttributedString()
            for (l, v, hi) in list {
                s.append(Style.label(l + "\t", size: 10, color: muted, spacing: 0, paragraph: tabs))
                s.append(Style.label(v + "\n", size: big ? 12 : 10, color: hi ? accent : ink, spacing: 0, medium: big, paragraph: tabs))
            }
            text(s, width: w)
        }
        if !inputs.isEmpty { heading("Dati", width: w); rows(inputs.map { ($0.0, $0.1, false) }, big: false) }
        heading("Risultati", width: w)
        rows(output.results.map { ($0.label, $0.value, $0.highlight) }, big: true)
        if !output.warnings.isEmpty {
            text(Style.label(output.warnings.map { "⚠  " + $0 }.joined(separator: "\n"), size: 10, color: accent, spacing: 0), width: w)
        }
        for d in output.drawings {
            gap(8)
            let dd = d
            blocks.append((250, { r in
                HTRender.printing = true
                defer { HTRender.printing = false }
                // gli schemi sono pensati in coordinate con l'origine in basso: si ribalta solo per loro
                guard let ctx = NSGraphicsContext.current else { return }
                NSGraphicsContext.saveGraphicsState()
                let t = NSAffineTransform()
                t.translateX(by: 0, yBy: r.maxY + r.minY)
                t.scaleX(by: 1, yBy: -1)
                t.concat()
                // contesto non ribaltato, altrimenti AppKit scriverebbe i testi capovolti
                NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx.cgContext, flipped: false)
                HTRender.draw(dd, in: NSRect(x: r.minX, y: r.minY, width: w, height: 250))
                NSGraphicsContext.current = ctx
                NSGraphicsContext.restoreGraphicsState()
                NSColor(white: 0, alpha: 0.2).setStroke()
                let b = NSBezierPath(rect: NSRect(x: r.minX + 0.25, y: r.minY + 0.25, width: w - 0.5, height: 249.5)); b.lineWidth = 0.5; b.stroke()
            }))
        }
        if !output.details.isEmpty { heading("Dettagli", width: w); rows(output.details.map { ($0.label, $0.value, $0.highlight) }, big: false) }
        if let t = output.table {
            heading(t.title, width: w)
            let p = NSMutableParagraphStyle()
            p.tabStops = (1..<t.headers.count).map { NSTextTab(textAlignment: .left, location: CGFloat($0) * 62) }
            let s = NSMutableAttributedString(attributedString: Style.label(t.headers.joined(separator: "\t") + "\n", size: 8.5, color: muted, spacing: 0.2, medium: true, paragraph: p))
            for (i, r) in t.rows.enumerated() {
                s.append(Style.label((t.chosen == i ? "▸ " : "") + r.joined(separator: "\t") + "\n", size: 8.5, color: t.chosen == i ? accent : (t.ok[i] ? ink : muted), spacing: 0, paragraph: p))
            }
            text(s, width: w)
        }
        if !output.formulas.isEmpty { heading("Formule", width: w); text(Style.label(output.formulas.joined(separator: "\n"), size: 9.5, color: ink, spacing: 0), width: w) }
        if !output.assumptions.isEmpty { heading("Assunzioni", width: w); text(Style.label(output.assumptions.map { "· " + $0 }.joined(separator: "\n"), size: 9.5, color: muted, spacing: 0), width: w) }
        gap(14)
        text(Style.label("Calcolo geometrico eseguito con Hyper+ Tools. Non è una verifica di conformità normativa né un elaborato esecutivo: "
                         + "parametri, limiti e fonti vanno controllati dal progettista.", size: 8, color: muted, spacing: 0), width: w)
        frame.size.height = blocks.reduce(0) { $0 + $1.height } + 4
    }

    override func draw(_ dirtyRect: NSRect) {
        NSColor.white.setFill()
        NSBezierPath.fill(bounds)
        var y: CGFloat = 0
        for b in blocks {
            let r = NSRect(x: 0, y: y, width: bounds.width, height: b.height)
            if r.intersects(dirtyRect) { b.draw(r) }
            y += b.height
        }
    }

    /// Non spezza uno schema o un blocco di testo tra due pagine.
    override func adjustPageHeightNew(_ newBottom: UnsafeMutablePointer<CGFloat>, top oldTop: CGFloat, bottom oldBottom: CGFloat, limit bottomLimit: CGFloat) {
        var y: CGFloat = 0
        for b in blocks {
            let end = y + b.height
            if y < oldBottom && end > oldBottom && y > oldTop && y >= bottomLimit { newBottom.pointee = y; return }
            y = end
        }
        newBottom.pointee = oldBottom
    }
}

enum HTExport {
    static func writePDF(module: HTModule, inputs: [(String, String)], output: HTOutput, to url: URL) -> Bool {
        let info = NSPrintInfo(dictionary: [:])
        info.paperSize = NSSize(width: 595.28, height: 841.89)   // A4
        info.topMargin = 40; info.bottomMargin = 40; info.leftMargin = 40; info.rightMargin = 40
        info.horizontalPagination = .fit
        info.verticalPagination = .automatic
        info.isHorizontallyCentered = false
        info.isVerticallyCentered = false
        let v = HTExportView(module: module, inputs: inputs, output: output, width: 595.28 - 80)
        // si scrive su un file temporaneo e si sostituisce la destinazione scelta solo a lavoro riuscito
        let tmp = AppCore.tempFile(url.lastPathComponent)
        let op2 = NSPrintOperation.pdfOperation(with: v, inside: v.bounds, toPath: tmp.path, printInfo: info)
        op2.showsPrintPanel = false
        op2.showsProgressPanel = false
        guard op2.run(), FileManager.default.fileExists(atPath: tmp.path) else { return false }
        do {
            if FileManager.default.fileExists(atPath: url.path) {
                _ = try FileManager.default.replaceItemAt(url, withItemAt: tmp)
            } else {
                try FileManager.default.moveItem(at: tmp, to: url)
            }
            return true
        } catch {
            return false
        }
    }
}
