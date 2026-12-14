import Cocoa

// /undo: la macchina del tempo. Ogni /undo porta l'interfaccia un'epoca più indietro;
// 30 secondi dopo l'ultimo /undo torna tutto com'era.

struct Epoca {
    var anno: String
    var nome: String
    var paper: NSColor
    var ink: NSColor
    var muted: NSColor
    var faint: NSColor
    var rule: NSColor
    var sidebar: NSColor
    var accent: NSColor
    var font: String
    var fontMedium: String
    var fontScale: CGFloat = 1

    static var index = 0   // 0 = oggi
    static var current: Epoca? { return index > 0 && index < all.count ? all[index] : nil }
    private static var timer: Timer?

    private static func c(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1) -> NSColor { return NSColor(srgbRed: r, green: g, blue: b, alpha: a) }

    static let all: [Epoca] = [
        Epoca(anno: "2026", nome: "Minimal contemporaneo", paper: .white, ink: .black, muted: .gray, faint: .lightGray, rule: .lightGray,
              sidebar: .white, accent: .red, font: "HelveticaNeue", fontMedium: "HelveticaNeue-Medium"),
        Epoca(anno: "2010", nome: "Skeuomorfismo", paper: c(0.93, 0.91, 0.85), ink: c(0.2, 0.15, 0.1), muted: c(0.35, 0.28, 0.2, 0.8),
              faint: c(0.35, 0.28, 0.2, 0.5), rule: c(0.55, 0.45, 0.3, 0.5), sidebar: c(0.42, 0.28, 0.17), accent: c(0.2, 0.45, 0.8),
              font: "LucidaGrande", fontMedium: "LucidaGrande-Bold"),
        Epoca(anno: "2000", nome: "Plastica traslucida", paper: c(0.96, 0.97, 1), ink: c(0.05, 0.1, 0.25), muted: c(0.2, 0.3, 0.5, 0.8),
              faint: c(0.2, 0.3, 0.5, 0.5), rule: c(0.4, 0.6, 0.9, 0.5), sidebar: c(0.82, 0.9, 1), accent: c(0.15, 0.5, 0.95),
              font: "LucidaGrande", fontMedium: "LucidaGrande-Bold"),
        Epoca(anno: "1995", nome: "Desktop grigio", paper: c(0.75, 0.75, 0.75), ink: .black, muted: c(0.2, 0.2, 0.2), faint: c(0.35, 0.35, 0.35),
              rule: c(0.5, 0.5, 0.5), sidebar: c(0.66, 0.66, 0.66), accent: c(0, 0, 0.5), font: "Geneva", fontMedium: "Geneva"),
        Epoca(anno: "1984", nome: "Macintosh monocromatico", paper: .white, ink: .black, muted: .black, faint: c(0.3, 0.3, 0.3), rule: .black,
              sidebar: .white, accent: .black, font: "Monaco", fontMedium: "Monaco", fontScale: 0.92),
        Epoca(anno: "1970", nome: "Terminale verde", paper: c(0.02, 0.05, 0.02), ink: c(0.25, 1, 0.35), muted: c(0.2, 0.8, 0.3, 0.8),
              faint: c(0.2, 0.8, 0.3, 0.5), rule: c(0.2, 0.8, 0.3, 0.4), sidebar: .black, accent: c(0.6, 1, 0.6), font: "Menlo-Regular", fontMedium: "Menlo-Bold", fontScale: 0.9),
        Epoca(anno: "1450", nome: "Carta e inchiostro", paper: c(0.95, 0.89, 0.74), ink: c(0.25, 0.15, 0.07), muted: c(0.35, 0.22, 0.1, 0.8),
              faint: c(0.35, 0.22, 0.1, 0.5), rule: c(0.45, 0.3, 0.15, 0.4), sidebar: c(0.9, 0.82, 0.64), accent: c(0.6, 0.08, 0.05),
              font: "Baskerville", fontMedium: "Baskerville-SemiBold", fontScale: 1.08),
        Epoca(anno: "30.000 a.C.", nome: "Incisioni rupestri", paper: c(0.55, 0.47, 0.4), ink: c(0.35, 0.12, 0.05), muted: c(0.3, 0.15, 0.08, 0.85),
              faint: c(0.3, 0.15, 0.08, 0.55), rule: c(0.25, 0.15, 0.1, 0.4), sidebar: c(0.45, 0.38, 0.32), accent: c(0.65, 0.22, 0.08),
              font: "Chalkduster", fontMedium: "Chalkduster", fontScale: 0.95)
    ]

    /// Un'epoca più indietro (dopo l'ultima resta lì). Restituisce l'epoca raggiunta.
    static func undo(_ apply: @escaping () -> Void) -> Epoca {
        index = min(index + 1, all.count - 1)
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 30, repeats: false) { _ in
            Epoca.index = 0
            apply()
        }
        apply()
        return all[index]
    }

    /// Decori di fondo per alcune epoche (disegnati dalla finestra della chat).
    static func drawBackground(in r: NSRect, sidebar: NSRect) {
        switch index {
        case 1:   // cuciture della pelle e lino
            let p = NSBezierPath(); p.move(to: NSPoint(x: sidebar.maxX - 5, y: 0)); p.line(to: NSPoint(x: sidebar.maxX - 5, y: r.height))
            p.setLineDash([5, 4], count: 2, phase: 0); p.lineWidth = 1.2
            NSColor(white: 1, alpha: 0.5).setStroke(); p.stroke()
            NSColor(white: 0, alpha: 0.035).setFill()
            var y: CGFloat = 0
            while y < r.height { NSBezierPath.fill(NSRect(x: sidebar.maxX, y: y, width: r.width, height: 1)); y += 3 }
        case 2:   // righine Aqua
            NSColor(srgbRed: 0.85, green: 0.9, blue: 1, alpha: 0.5).setFill()
            var y: CGFloat = 0
            while y < r.height { NSBezierPath.fill(NSRect(x: sidebar.maxX, y: y, width: r.width, height: 2)); y += 4 }
        case 4:   // retino a puntini 1 bit nella colonna
            NSColor.black.setFill()
            var y: CGFloat = 0
            while y < r.height {
                var x: CGFloat = (Int(y) / 2) % 2 == 0 ? 0 : 2
                while x < sidebar.width { NSBezierPath.fill(NSRect(x: x, y: y, width: 1, height: 1)); x += 4 }
                y += 2
            }
        case 5:   // righe di scansione
            NSColor(white: 0, alpha: 0.35).setFill()
            var y: CGFloat = 0
            while y < r.height { NSBezierPath.fill(NSRect(x: 0, y: y, width: r.width, height: 1)); y += 3 }
        case 7:   // roccia
            var g = SystemRandomNumberGenerator()
            for _ in 0..<Int(r.width * r.height / 160) {
                NSColor(white: CGFloat.random(in: 0...1, using: &g), alpha: 0.07).setFill()
                NSBezierPath.fill(NSRect(x: CGFloat.random(in: 0..<r.width), y: CGFloat.random(in: 0..<r.height), width: 3, height: 3))
            }
        default:
            break
        }
    }
}
