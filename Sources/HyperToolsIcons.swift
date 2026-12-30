import Cocoa

// HYPER+ TOOLS · icone dell'elenco nello stile di Hyper+: pittogramma a tratto da disegno tecnico in inchiostro,
// parti piene in vermiglio (come il "+" del logo), riquadro a filo sottile. Disegnate in codice (niente SF Symbols:
// devono funzionare anche su Mojave); seguono tema, epoche e cianografia.

enum HTIcons {
    static func image(_ m: HTModule, selected: Bool, size: CGFloat = 20, side: Bool = false) -> NSImage {
        let id = m.id
        return NSImage(size: NSSize(width: size, height: size), flipped: true) { r in
            // quadrato a filo come le iniziali della chat; pieno in vermiglio quando è scelto nella colonna nera
            let full = side && selected
            let ink = full ? NSColor.white : (side ? Style.sideInk : (selected ? Style.ink : Style.muted))
            let tile = NSBezierPath(rect: r.insetBy(dx: 0.5, dy: 0.5))
            if full { Style.accent.setFill(); NSBezierPath.fill(r) } else {
                tile.lineWidth = 1
                (side ? Style.sideFaint : (selected ? Style.ink : Style.rule)).setStroke()
                tile.stroke()
            }
            let inset = size * 0.18
            Glyph(box: r.insetBy(dx: inset, dy: inset), color: ink, accent: full ? NSColor.white : Style.accent).draw(id)
            return true
        }
    }
}

/// Pittogrammi in una griglia 12 × 12 (origine in alto a sinistra).
private struct Glyph {
    let box: NSRect
    let color: NSColor
    let accent: NSColor
    var k: CGFloat { return box.width / 12 }

    func P(_ x: CGFloat, _ y: CGFloat) -> NSPoint { return NSPoint(x: box.minX + x * k, y: box.minY + y * k) }

    func stroke(_ p: NSBezierPath, dashed: Bool = false) {
        p.lineWidth = max(1, 1.15 * k)
        p.lineCapStyle = .round
        p.lineJoinStyle = .round
        if dashed { p.setLineDash([1.6 * k, 1.6 * k], count: 2, phase: 0) }
        (dashed ? accent : color).setStroke()   // linee di costruzione in vermiglio
        p.stroke()
    }
    func line(_ pts: [(CGFloat, CGFloat)], close: Bool = false, dashed: Bool = false) {
        guard let f = pts.first else { return }
        let p = NSBezierPath()
        p.move(to: P(f.0, f.1))
        for q in pts.dropFirst() { p.line(to: P(q.0, q.1)) }
        if close { p.close() }
        stroke(p, dashed: dashed)
    }
    func fillPoly(_ pts: [(CGFloat, CGFloat)]) {
        guard let f = pts.first else { return }
        let p = NSBezierPath()
        p.move(to: P(f.0, f.1))
        for q in pts.dropFirst() { p.line(to: P(q.0, q.1)) }
        p.close()
        accent.setFill(); p.fill()
    }
    func rect(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, fill: Bool = false, radius: CGFloat = 0) {
        let r = NSRect(x: box.minX + x * k, y: box.minY + y * k, width: w * k, height: h * k)
        let p = radius > 0 ? NSBezierPath(roundedRect: r, xRadius: radius * k, yRadius: radius * k) : NSBezierPath(rect: r)
        if fill { accent.setFill(); p.fill() } else { stroke(p) }
    }
    func circle(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat, fill: Bool = false) {
        let p = NSBezierPath(ovalIn: NSRect(x: box.minX + (x - r) * k, y: box.minY + (y - r) * k, width: 2 * r * k, height: 2 * r * k))
        if fill { accent.setFill(); p.fill() } else { stroke(p) }
    }
    func curve(_ from: (CGFloat, CGFloat), _ segs: [((CGFloat, CGFloat), (CGFloat, CGFloat), (CGFloat, CGFloat))], close: Bool = false, fill: Bool = false) {
        let p = NSBezierPath()
        p.move(to: P(from.0, from.1))
        for s in segs { p.curve(to: P(s.0.0, s.0.1), controlPoint1: P(s.1.0, s.1.1), controlPoint2: P(s.2.0, s.2.1)) }
        if close { p.close() }
        if fill { accent.setFill(); p.fill() } else { stroke(p) }
    }
    func text(_ s: String, size: CGFloat) {
        let a = NSAttributedString(string: s, attributes: [.font: NSFont.systemFont(ofSize: size * k, weight: .semibold), .foregroundColor: color])
        let z = a.size()
        a.draw(at: NSPoint(x: box.midX - z.width / 2, y: box.midY - z.height / 2))
    }
    func arrowHead(_ tip: (CGFloat, CGFloat), _ dx: CGFloat, _ dy: CGFloat) {
        line([(tip.0 - 2.4 * dx + 2.4 * dy, tip.1 - 2.4 * dy - 2.4 * dx), tip, (tip.0 - 2.4 * dx - 2.4 * dy, tip.1 - 2.4 * dy + 2.4 * dx)])
    }
    func document() { line([(2, 0.5), (8, 0.5), (10.5, 3), (10.5, 11.5), (2, 11.5)], close: true); line([(8, 0.5), (8, 3), (10.5, 3)]) }
    func window() { rect(1.5, 0.5, 9, 11); line([(6, 0.5), (6, 11.5)]); line([(1.5, 6), (10.5, 6)]) }
    func pie() { circle(6, 6, 5.3); line([(6, 0.7), (6, 6), (10.6, 8.6)]) }
    func drop() {
        curve((6, 0.8), [((9.6, 7.6), (7.3, 3), (9.6, 5.2)), ((6, 11.3), (9.6, 9.8), (8, 11.3)),
                         ((2.4, 7.6), (4, 11.3), (2.4, 9.8)), ((6, 0.8), (2.4, 5.2), (4.7, 3))], close: true)
    }

    func draw(_ id: String) {
        switch id {
        case "pendenze": line([(0.8, 11), (11.2, 11), (11.2, 2.5)], close: true)
        case "scale": line([(0.5, 11.5), (0.5, 9), (3.5, 9), (3.5, 6.5), (6.5, 6.5), (6.5, 4), (9.5, 4), (9.5, 1.5), (11.5, 1.5)])
        case "blondel": line([(0.5, 11.5), (0.5, 6), (6, 6), (6, 0.5), (11.5, 0.5)]); line([(0.5, 6), (6, 0.5)], dashed: true)
        case "rampe": line([(0.5, 10.5), (7.5, 4.5), (11.5, 4.5)]); line([(0.5, 10.5), (11.5, 10.5)], dashed: true)
        case "tetti": line([(0.5, 6.5), (6, 1.2), (11.5, 6.5)]); line([(2.2, 5), (2.2, 11.5), (9.8, 11.5), (9.8, 5)])
        case "sottotetti": line([(0.5, 10), (6, 2.5), (11.5, 10)]); line([(1.5, 10), (10.5, 10)]); line([(6, 2.5), (6, 10)], dashed: true)
        case "parapetti": line([(0.5, 2.5), (11.5, 2.5)]); line([(0.5, 11.5), (11.5, 11.5)])
            for x: CGFloat in [1.5, 4.5, 7.5, 10.5] { line([(x, 2.5), (x, 11.5)]) }
        case "ergonomia": line([(3, 0.8), (3, 11.5)]); line([(3, 7), (10, 7), (10, 11.5)])
        case "pixel": rect(0.8, 0.8, 10.4, 10.4); line([(4.27, 0.8), (4.27, 11.2)]); line([(7.73, 0.8), (7.73, 11.2)])
            line([(0.8, 4.27), (11.2, 4.27)]); line([(0.8, 7.73), (11.2, 7.73)]); rect(4.27, 4.27, 3.46, 3.46, fill: true)
        case "stampa": rect(0.5, 3.5, 11, 5)
            for (i, x) in [2.2, 4.1, 6, 7.9, 9.8].enumerated() { line([(CGFloat(x), 3.5), (CGFloat(x), i % 2 == 0 ? 6.3 : 5.2)]) }
        case "ingrandimento": circle(5, 5, 3.9); line([(7.8, 7.8), (11.3, 11.3)])
        case "colori": circle(4.3, 4.6, 3.2); circle(7.7, 4.6, 3.2); circle(6, 7.6, 3.2)
        case "palette": circle(6, 6, 5.4); circle(3.8, 4, 1, fill: true); circle(6.8, 3.1, 1, fill: true); circle(9, 5.8, 1, fill: true); circle(4.2, 8.2, 1.3)
        case "proporzioni": rect(0.5, 2.5, 11, 7); line([(0.5, 9.5), (11.5, 2.5)])
        case "tipografia": text("Aa", size: 9)
        case "formati": rect(0.5, 3, 7, 8.5); line([(3, 3), (3, 0.5), (11.5, 0.5), (11.5, 9), (7.5, 9)])
        case "distanza": curve((0.5, 6), [((11.5, 6), (3.5, 1.2), (8.5, 1.2)), ((0.5, 6), (8.5, 10.8), (3.5, 10.8))], close: true); circle(6, 6, 1.8, fill: true)
        case "schermi": rect(0.5, 1, 11, 7.5, radius: 0.8); line([(6, 8.5), (6, 10.8)]); line([(3.5, 11.2), (8.5, 11.2)])
        case "video": rect(0.5, 2, 11, 8, radius: 1); fillPoly([(4.6, 4), (4.6, 8), (8.2, 6)])
        case "carta": document()
        case "colonne": rect(0.5, 1, 3, 10); rect(4.5, 1, 3, 10); rect(8.5, 1, 3, 10)
        case "indici": rect(2, 0.8, 8, 10.7)
            for y: CGFloat in [2.8, 5.3, 7.8] { rect(3.6, y, 1.6, 1.4, fill: true); rect(6.8, y, 1.6, 1.4, fill: true) }
        case "standard": rect(0.8, 0.8, 10.4, 10.4, radius: 2.2); text("P", size: 8)
        case "bilancio", "riparto": pie()
        case "rai": rect(5, 0.5, 6.5, 11); line([(8.25, 0.5), (8.25, 11.5)]); line([(0.5, 2.5), (3.5, 4.3)]); line([(0.5, 6), (3.5, 6.4)]); line([(0.5, 9.5), (3.5, 8.5)])
        case "serramenti": window()
        case "idraulica": drop()
        case "pioggia": rect(0.8, 1.2, 10.4, 5.4, radius: 2.7)
            for x: CGFloat in [3.2, 6.2, 9.2] { line([(x, 8.6), (x - 0.7, 11.3)]) }
        case "geometria": circle(4, 7.6, 3.6); line([(5.8, 11.2), (11.5, 11.2), (8.6, 1)], close: true)
        case "solidi": rect(0.5, 3.5, 8, 8); line([(0.5, 3.5), (3.5, 0.5), (11.5, 0.5), (8.5, 3.5)]); line([(11.5, 0.5), (11.5, 8.5), (8.5, 11.5)])
        case "materiali": rect(0.5, 2, 11, 8); line([(0.5, 6), (11.5, 6)]); line([(6, 2), (6, 6)]); line([(3.3, 6), (3.3, 10)]); line([(8.7, 6), (8.7, 10)])
        case "sterri": curve((0.5, 7.5), [((11.5, 5.5), (4, 1.5), (7.5, 11.5))]); line([(0.5, 7.5), (11.5, 7.5)], dashed: true)
        case "livellazione": line([(0.5, 10), (11.5, 10)]); line([(3.8, 4), (8.2, 4), (6, 8.2)], close: true); line([(6, 0.8), (6, 4)])
        case "piastrelle": rect(0.5, 0.5, 11, 11); line([(6, 0.5), (6, 11.5)]); line([(0.5, 6), (11.5, 6)]); rect(0.5, 0.5, 5.5, 5.5, fill: true)
        case "economia": text("€", size: 10)
        case "contributo": circle(6, 6, 5.4); text("€", size: 7)
        case "valorecatastale": line([(0.6, 6.2), (6, 1), (11.4, 6.2)]); line([(2.3, 4.8), (2.3, 11.5), (9.7, 11.5), (9.7, 4.8)]); rect(4.9, 7.8, 2.2, 3.7)
        case "parcella": document(); for y: CGFloat in [4.8, 7, 9.2] { line([(4, y), (8.5, y)]) }
        case "date": rect(0.5, 2, 11, 9.5, radius: 1); line([(0.5, 5), (11.5, 5)]); line([(3.5, 0.5), (3.5, 3.3)]); line([(8.5, 0.5), (8.5, 3.3)]); rect(7, 7, 2.2, 2.2, fill: true)
        case "conversioni": line([(1, 4), (11, 4)]); arrowHead((11, 4), 1, 0); line([(11, 8.5), (1, 8.5)]); arrowHead((1, 8.5), -1, 0)
        case "tolleranze": text("±", size: 10)
        case "catastale": rect(0.5, 0.5, 11, 11); line([(6, 0.5), (6, 4.5)]); line([(6, 7), (6, 11.5)]); line([(6, 7), (11.5, 7)])
        case "accessibilita": circle(5, 8.2, 3.3); circle(5.6, 1.6, 1.2, fill: true); line([(5.6, 3.6), (5.6, 6.6), (9, 6.6), (10.8, 10.8)])
        case "distanze": rect(0.5, 3, 3, 8.5); rect(8.5, 3, 3, 8.5); line([(4.3, 7), (7.7, 7)]); arrowHead((7.7, 7), 1, 0); arrowHead((4.3, 7), -1, 0)
        case "superficiret": rect(0.5, 0.5, 11, 11); line([(0.5, 6), (6, 0.5)]); line([(0.5, 11.5), (11.5, 0.5)]); line([(6, 11.5), (11.5, 6)])
        case "requisiti": line([(0.5, 3), (2, 4.5), (4.5, 1.5)]); line([(6.3, 3), (11.5, 3)]); line([(0.5, 8.8), (2, 10.3), (4.5, 7.3)]); line([(6.3, 8.8), (11.5, 8.8)])
        case "trasmittanza": rect(0.5, 0.5, 11, 11); line([(4, 0.5), (4, 11.5)]); line([(7.5, 0.5), (7.5, 11.5)]); rect(4, 0.5, 3.5, 11, fill: true)
        case "luce": circle(6, 4.8, 4); line([(4.4, 9.6), (7.6, 9.6)]); line([(4.9, 11.4), (7.1, 11.4)])
        case "fotovoltaico": circle(6, 6, 2.5)
            for i in 0..<8 { let a = CGFloat(i) * .pi / 4; line([(6 + 3.9 * cos(a), 6 + 3.9 * sin(a)), (6 + 5.6 * cos(a), 6 + 5.6 * sin(a))]) }
        case "ricambi":
            for y: CGFloat in [2.5, 6, 9.5] { curve((0.5, y), [((11.5, y), (4, y - 2.6), (8, y + 2.6))]) }
        case "pdf": document(); rect(0.5, 6.4, 8, 3.6, fill: true)
        case "immagini": rect(0.5, 1.5, 11, 9, radius: 1); line([(1, 10), (4.5, 5.8), (7, 8.3), (8.6, 6.8), (11, 9.5)]); circle(8.6, 4, 1.2, fill: true)
        default: circle(6, 6, 4.5)
        }
    }
}
