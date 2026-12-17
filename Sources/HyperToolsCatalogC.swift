import Foundation

// HYPER+ TOOLS · fase D, grafica e stampa (solo Foundation): proporzioni, ingrandimenti, tipografia, formati,
// risoluzione per distanza di visione, schermi, peso dei video, carta, colonne.
// Calcoli puri; i valori "di pratica" (bitrate, volume della carta, regole di leggibilità) sono indicati come tali.

enum HTCatalogC {
    static let modules: [HTModule] = [proporzioni, ingrandimento, tipografia, formati, distanza, schermi, video, carta, colonne]

    // MARK: Formati di riferimento (mm, o px per schermi e social)

    struct Fmt { let name: String; let w: Double; let h: Double }
    static let formatGroups: [(name: String, px: Bool, list: [Fmt])] = [
        ("Serie A (ISO 216)", false, [Fmt(name: "A0", w: 841, h: 1189), Fmt(name: "A1", w: 594, h: 841), Fmt(name: "A2", w: 420, h: 594),
                                      Fmt(name: "A3", w: 297, h: 420), Fmt(name: "A4", w: 210, h: 297), Fmt(name: "A5", w: 148, h: 210),
                                      Fmt(name: "A6", w: 105, h: 148)]),
        ("Serie B (ISO 216)", false, [Fmt(name: "B0", w: 1000, h: 1414), Fmt(name: "B1", w: 707, h: 1000), Fmt(name: "B2", w: 500, h: 707),
                                      Fmt(name: "B3", w: 353, h: 500), Fmt(name: "B4", w: 250, h: 353), Fmt(name: "B5", w: 176, h: 250),
                                      Fmt(name: "B6", w: 125, h: 176)]),
        ("Buste (ISO 269)", false, [Fmt(name: "C3", w: 324, h: 458), Fmt(name: "C4", w: 229, h: 324), Fmt(name: "C5", w: 162, h: 229),
                                    Fmt(name: "C6", w: 114, h: 162), Fmt(name: "DL", w: 110, h: 220)]),
        ("Nord America", false, [Fmt(name: "Letter", w: 215.9, h: 279.4), Fmt(name: "Legal", w: 215.9, h: 355.6),
                                 Fmt(name: "Tabloid", w: 279.4, h: 431.8), Fmt(name: "ANSI C", w: 431.8, h: 558.8),
                                 Fmt(name: "ANSI D", w: 558.8, h: 863.6), Fmt(name: "ANSI E", w: 863.6, h: 1117.6)]),
        ("Foto", false, [Fmt(name: "10×15", w: 100, h: 150), Fmt(name: "13×18", w: 130, h: 180), Fmt(name: "15×20", w: 150, h: 200),
                         Fmt(name: "20×30", w: 200, h: 300), Fmt(name: "30×40", w: 300, h: 400), Fmt(name: "30×45", w: 300, h: 450),
                         Fmt(name: "40×60", w: 400, h: 600), Fmt(name: "50×70", w: 500, h: 700)]),
        ("Poster e manifesti", false, [Fmt(name: "50×70", w: 500, h: 700), Fmt(name: "70×100", w: 700, h: 1000),
                                       Fmt(name: "100×140", w: 1000, h: 1400), Fmt(name: "140×200", w: 1400, h: 2000),
                                       Fmt(name: "Cartellone 6×3 m", w: 6000, h: 3000)]),
        ("Schermi e video", true, [Fmt(name: "HD 720p", w: 1280, h: 720), Fmt(name: "Full HD", w: 1920, h: 1080),
                                   Fmt(name: "QHD", w: 2560, h: 1440), Fmt(name: "4K UHD", w: 3840, h: 2160),
                                   Fmt(name: "4K DCI", w: 4096, h: 2160), Fmt(name: "5K", w: 5120, h: 2880), Fmt(name: "8K UHD", w: 7680, h: 4320)]),
        ("Social", true, [Fmt(name: "Post quadrato", w: 1080, h: 1080), Fmt(name: "Post verticale 4:5", w: 1080, h: 1350),
                          Fmt(name: "Storie e reel 9:16", w: 1080, h: 1920), Fmt(name: "Link condiviso", w: 1200, h: 630),
                          Fmt(name: "Miniatura video", w: 1280, h: 720), Fmt(name: "Copertina canale", w: 2560, h: 1440)])]

    /// Tutti i formati di carta (non in pixel), per le scelte "da formato a formato".
    static var paperFormats: [Fmt] {
        var seen = Set<String>(), out: [Fmt] = []
        for g in formatGroups where !g.px { for f in g.list where !seen.contains(f.name) { seen.insert(f.name); out.append(f) } }
        return out
    }
    static func paper(_ name: String) -> Fmt? { return paperFormats.first { $0.name == name } }

    static func mm(_ v: Double, _ d: Int = 1) -> String { return HTFormat.num(v, d) + " mm" }

    static func gcd(_ a: Int, _ b: Int) -> Int { var x = abs(a), y = abs(b); while y != 0 { (x, y) = (y, x % y) }; return x }

    // MARK: Proporzioni

    static let rapporti: [(name: String, w: Double, h: Double)] = [
        ("16:9", 16, 9), ("4:3", 4, 3), ("3:2", 3, 2), ("5:4", 5, 4), ("1:1", 1, 1), ("21:9", 21, 9),
        ("Formato A (√2:1)", 2.0.squareRoot(), 1), ("Sezione aurea (1,618:1)", (1 + 5.0.squareRoot()) / 2, 1)]
    static let propModi = ["Altro lato da un rapporto", "Ridimensiona in proporzione", "Rapporto di una misura"]
    static let proporzioni = HTModule(
        id: "proporzioni", title: "Proporzioni", category: "Grafica e stampa",
        summary: "L'altro lato da un rapporto (16:9, formato A, sezione aurea…), ridimensionare in proporzione, riconoscere un rapporto.",
        synonyms: ["proporzione", "proporzioni", "rapporto", "aspect ratio", "16:9", "4:3", "sezione aurea", "radice di 2", "ridimensiona", "regola del tre", "ratio"],
        fields: [
            HTField("modo", "Calcolo", .choice(propModi), section: "Calcolo"),
            HTField("rap", "Rapporto", .choice(rapporti.map { $0.name } + ["Personalizzato"]), section: "Rapporto", when: ("modo", [propModi[0]])),
            HTField("rw", "Rapporto: larghezza", .number(""), section: "Rapporto", when: ("modo", [propModi[0]])),
            HTField("rh", "Rapporto: altezza", .number(""), section: "Rapporto", when: ("modo", [propModi[0]])),
            HTField("lato", "Lato noto", .choice(["Larghezza", "Altezza"]), section: "Misura", when: ("modo", [propModi[0]])),
            HTField("x", "Misura del lato noto", .number(""), help: "Qualsiasi unità: il risultato è nella stessa", section: "Misura", when: ("modo", [propModi[0]])),
            HTField("w0", "Larghezza originale", .number(""), section: "Misura", when: ("modo", [propModi[1], propModi[2]])),
            HTField("h0", "Altezza originale", .number(""), section: "Misura", when: ("modo", [propModi[1], propModi[2]])),
            HTField("w1", "Nuova larghezza", .number(""), help: "Oppure la nuova altezza", section: "Nuova misura", when: ("modo", [propModi[1]])),
            HTField("h1", "Nuova altezza", .number(""), section: "Nuova misura", when: ("modo", [propModi[1]]))],
        solve: { inp in
            var o = HTOutput()
            let modo = propModi.firstIndex(of: inp.c("modo")) ?? 0
            switch modo {
            case 0:
                var rw: Double, rh: Double
                if let r = rapporti.first(where: { $0.name == inp.c("rap") }) { rw = r.w; rh = r.h }
                else if let a = inp.v("rw"), let b = inp.v("rh") { rw = a; rh = b }
                else if inp.c("rap").isEmpty { rw = 16; rh = 9 }
                else { o.missing = ["i due termini del rapporto"]; return o }
                guard rw > 0, rh > 0 else { o.error = "i termini del rapporto devono essere maggiori di zero"; return o }
                guard let x = inp.v("x") else { o.missing = ["misura del lato noto"]; return o }
                guard x > 0 else { o.error = "la misura deve essere maggiore di zero"; return o }
                let isW = inp.c("lato") != "Altezza"
                let w = isW ? x : x * rw / rh, h = isW ? x * rh / rw : x
                // con il rapporto invertito (foglio girato): stesso lato noto
                let gw = isW ? x : x * rh / rw, gh = isW ? x * rw / rh : x
                o.results = [HTRow(label: isW ? "Altezza" : "Larghezza", value: HTFormat.num(isW ? h : w), highlight: true),
                             HTRow(label: "Misura completa", value: HTFormat.num(w) + " × " + HTFormat.num(h)),
                             HTRow(label: "Con il rapporto invertito", value: HTFormat.num(gw) + " × " + HTFormat.num(gh))]
                o.formulas = ["altezza = larghezza · " + HTFormat.num(rh, 4) + " / " + HTFormat.num(rw, 4)]
                o.computed = ["w": w, "h": h]
                o.drawings = [rectDrawing(w, h, caption: "Proporzione " + HTFormat.num(rw, 3) + " : " + HTFormat.num(rh, 3))]
            case 1:
                guard let w0 = inp.v("w0"), let h0 = inp.v("h0") else { o.missing = ["larghezza e altezza originali"]; return o }
                guard w0 > 0, h0 > 0 else { o.error = "le misure devono essere maggiori di zero"; return o }
                let w1 = inp.v("w1"), h1 = inp.v("h1")
                var w: Double, h: Double
                if let a = w1 { w = a; h = a * h0 / w0 } else if let b = h1 { h = b; w = b * w0 / h0 } else { o.missing = ["la nuova larghezza o la nuova altezza"]; return o }
                guard w > 0, h > 0 else { o.error = "la nuova misura deve essere maggiore di zero"; return o }
                if let a = w1, let b = h1, abs(a / b - w0 / h0) > 1e-6 * (w0 / h0) {
                    o.warnings.append("hai scritto entrambe le nuove misure: vale la larghezza, l'altezza in proporzione è " + HTFormat.num(a * h0 / w0))
                }
                o.results = [HTRow(label: w1 != nil ? "Nuova altezza" : "Nuova larghezza", value: HTFormat.num(w1 != nil ? h : w), highlight: true),
                             HTRow(label: "Nuova misura", value: HTFormat.num(w) + " × " + HTFormat.num(h)),
                             HTRow(label: "Fattore di scala", value: HTFormat.num(w / w0 * 100, 2) + " %")]
                o.formulas = ["nuova altezza = nuova larghezza · altezza / larghezza"]
                o.computed = ["w": w, "h": h, "pct": w / w0 * 100]
            default:
                guard let w0 = inp.v("w0"), let h0 = inp.v("h0") else { o.missing = ["larghezza e altezza"]; return o }
                guard w0 > 0, h0 > 0 else { o.error = "le misure devono essere maggiori di zero"; return o }
                let r = w0 / h0
                if w0 == w0.rounded(), h0 == h0.rounded(), w0 < 1e9, h0 < 1e9 {
                    let g = gcd(Int(w0), Int(h0))
                    o.results.append(HTRow(label: "Rapporto esatto", value: "\(Int(w0) / g):\(Int(h0) / g)"))
                }
                o.results.insert(HTRow(label: "Larghezza / altezza", value: HTFormat.num(r, 4) + " : 1", highlight: true), at: 0)
                let cands = rapporti + [("9:16", 9.0, 16.0), ("3:4", 3.0, 4.0), ("2:3", 2.0, 3.0), ("4:5", 4.0, 5.0), ("1:√2 (A verticale)", 1.0, 2.0.squareRoot())]
                if let best = cands.min(by: { abs($0.1 / $0.2 - r) < abs($1.1 / $1.2 - r) }) {
                    let dev = (r / (best.1 / best.2) - 1) * 100
                    o.results.append(HTRow(label: "Rapporto standard più vicino", value: best.0 + (abs(dev) < 0.05 ? " (esatto)" : " (scarto " + HTFormat.num(dev, 2) + " %)")))
                    o.computed["dev"] = dev
                }
                o.computed["r"] = r
            }
            return o
        })

    static func rectDrawing(_ w: Double, _ h: Double, caption: String) -> HTDrawing {
        var d = HTDrawing()
        d.caption = caption
        let s = 100 / max(w, h)
        let W = w * s, H = h * s
        d.poly([HTPt(0, 0), HTPt(W, 0), HTPt(W, H), HTPt(0, H)], closed: true, .strong)
        d.dim(HTPt(0, 0), HTPt(W, 0), -10, HTFormat.num(w, 2))
        d.dim(HTPt(W, 0), HTPt(W, H), -10, HTFormat.num(h, 2))
        return d
    }

    // MARK: Ingrandimento e riduzione

    static let ingModi = ["Da formato a formato", "Da scala a scala", "Scala dopo una stampa in percentuale"]
    static let ingrandimento = HTModule(
        id: "ingrandimento", title: "Ingrandimento e riduzione", category: "Grafica e stampa",
        summary: "La percentuale per passare da un formato a un altro o da una scala a un'altra, e la scala dopo una stampa ridotta.",
        synonyms: ["ingrandimento", "riduzione", "percentuale", "fotocopia", "riduci", "ingrandisci", "a3 a4", "70,7", "141", "cambio scala", "zoom", "adatta"],
        fields: [
            HTField("modo", "Calcolo", .choice(ingModi), section: "Calcolo"),
            HTField("da", "Formato di partenza", .choice(paperFormats.map { $0.name }), initial: "A3", section: "Formati", when: ("modo", [ingModi[0]])),
            HTField("a", "Formato di arrivo", .choice(paperFormats.map { $0.name }), initial: "A4", section: "Formati", when: ("modo", [ingModi[0]])),
            HTField("N1", "Scala di partenza 1:", .number(""), initial: "100", section: "Scale", presets: ["20", "50", "100", "200", "500"], when: ("modo", [ingModi[1], ingModi[2]])),
            HTField("N2", "Scala voluta 1:", .number(""), initial: "50", section: "Scale", presets: ["20", "50", "100", "200", "500"], when: ("modo", [ingModi[1]])),
            HTField("p", "Stampata al", .number("%"), section: "Scale", presets: ["50", "70,7", "141,4", "200"], when: ("modo", [ingModi[2]]))],
        solve: { inp in
            var o = HTOutput()
            let modo = ingModi.firstIndex(of: inp.c("modo")) ?? 0
            switch modo {
            case 0:
                guard let f1 = paper(inp.c("da").isEmpty ? "A3" : inp.c("da")), let f2 = paper(inp.c("a").isEmpty ? "A4" : inp.c("a")) else { o.missing = ["i due formati"]; return o }
                let kw = f2.w / f1.w, kh = f2.h / f1.h
                let k = min(kw, kh)
                o.results = [HTRow(label: "Percentuale (adatta, stesso orientamento)", value: HTFormat.num(k * 100, 1) + " %", highlight: true),
                             HTRow(label: "Sulla larghezza / sull'altezza", value: HTFormat.num(kw * 100, 1) + " % / " + HTFormat.num(kh * 100, 1) + " %")]
                if abs(kw - kh) > 1e-3 { o.warnings.append("proporzioni diverse: adattando avanzano " + HTFormat.num(abs(f2.w - f1.w * k) + abs(f2.h - f1.h * k), 0) + " mm su un lato") }
                o.formulas = ["percentuale = min(larghezza arrivo / partenza, altezza arrivo / partenza)"]
                o.assumptions = ["tra due formati A consecutivi: 70,7 % riducendo, 141,4 % ingrandendo (rapporto √2)"]
                o.computed = ["k": k * 100]
            case 1:
                guard let n1 = inp.v("N1"), let n2 = inp.v("N2") else { o.missing = ["le due scale"]; return o }
                guard n1 > 0, n2 > 0 else { o.error = "le scale devono essere maggiori di zero"; return o }
                let k = n1 / n2
                o.results = [HTRow(label: "Percentuale di stampa", value: HTFormat.num(k * 100, 2) + " %", highlight: true),
                             HTRow(label: "Il foglio deve essere", value: k >= 1 ? HTFormat.num(k, 3) + " volte più grande per lato" : HTFormat.num(1 / k, 3) + " volte più piccolo per lato")]
                o.formulas = ["percentuale = N partenza / N voluta · 100"]
                o.computed = ["k": k * 100]
            default:
                guard let n1 = inp.v("N1"), let p = inp.v("p") else { o.missing = ["scala originale e percentuale"]; return o }
                guard n1 > 0, p > 0 else { o.error = "scala e percentuale devono essere maggiori di zero"; return o }
                let n = n1 * 100 / p
                let std = HTCatalogB.scaleStd.min { abs($0 - n) < abs($1 - n) } ?? n
                o.results = [HTRow(label: "Scala del foglio stampato", value: "1:" + HTFormat.num(n, n == n.rounded() ? 0 : 2), highlight: true)]
                if abs(std - n) / n > 1e-6 {
                    o.warnings.append("non è una scala standard (la più vicina è 1:" + HTFormat.num(std, 0) + "): sulla tavola aggiungi la scala grafica")
                }
                o.formulas = ["N stampata = N originale · 100 / percentuale"]
                o.computed = ["N": n]
            }
            return o
        })

    // MARK: Tipografia

    static let mmPerPt = 25.4 / 72
    static let mmPerDidot = 0.376065                 // punto Didot tradizionale (Fournier-Didot)
    static let tipoUnita: [(name: String, mm: Double)] = [
        ("punti (pt)", mmPerPt), ("mm", 1), ("pica (12 pt)", 12 * mmPerPt), ("pollici", 25.4),
        ("punti Didot", mmPerDidot), ("cicero (12 Didot)", 12 * mmPerDidot), ("Q (0,25 mm)", 0.25)]
    static let tipoModi = ["Converti una misura", "Altezza del testo stampato", "Corpo per una distanza di lettura"]
    static let caratteri: [(name: String, cap: Double, x: Double)] = [
        ("Helvetica, Arial", 0.717, 0.523), ("Futura", 0.70, 0.46), ("Times", 0.662, 0.448), ("Garamond", 0.65, 0.40), ("DIN", 0.70, 0.50)]
    static let tipografia = HTModule(
        id: "tipografia", title: "Tipografia", category: "Grafica e stampa",
        summary: "Punti, mm, pica, Didot e pixel; quanto è alto un testo stampato; corpo minimo per una distanza di lettura.",
        synonyms: ["tipografia", "punti", "pt", "corpo", "carattere", "font", "pica", "didot", "cicero", "altezza testo", "leggibilita", "cartello", "segnaletica", "testo tavole"],
        fields: [
            HTField("modo", "Calcolo", .choice(tipoModi), section: "Calcolo"),
            HTField("x", "Valore", .number(""), section: "Misura", when: ("modo", [tipoModi[0]])),
            HTField("u", "Unità", .choice(tipoUnita.map { $0.name } + ["pixel"]), section: "Misura", when: ("modo", [tipoModi[0]])),
            HTField("ppi", "Risoluzione per i pixel", .number("ppi"), initial: "72", section: "Misura", presets: ["72", "96", "150", "300"], when: ("modo", [tipoModi[0]])),
            HTField("pt", "Corpo", .number("pt"), initial: "10", section: "Testo", presets: ["6", "8", "10", "12", "18", "24", "36", "72"], when: ("modo", [tipoModi[1]])),
            HTField("font", "Carattere", .choice(caratteri.map { $0.name }), section: "Testo", when: ("modo", [tipoModi[1], tipoModi[2]])),
            HTField("D", "Distanza di lettura", .length, section: "Lettura", presets: ["0,5", "1", "3", "10", "30"], when: ("modo", [tipoModi[2]])),
            HTField("crit", "Criterio", .choice(["Cartelli e segnaletica (25 mm ogni 3 m)", "Lettura di testi (occhio della x a 0,2°)"]), section: "Lettura", when: ("modo", [tipoModi[2]]))],
        solve: { inp in
            var o = HTOutput()
            let modo = tipoModi.firstIndex(of: inp.c("modo")) ?? 0
            let font = caratteri.first { $0.name == inp.c("font") } ?? caratteri[0]
            switch modo {
            case 0:
                guard let x = inp.v("x") else { o.missing = ["valore"]; return o }
                guard x >= 0 else { o.error = "il valore non può essere negativo"; return o }
                let ppi = inp.v("ppi") ?? 72
                guard ppi > 0 else { o.error = "la risoluzione deve essere maggiore di zero"; return o }
                let u = inp.c("u").isEmpty ? tipoUnita[0].name : inp.c("u")
                let mmv: Double
                if u == "pixel" { mmv = x / ppi * 25.4 }
                else if let f = tipoUnita.first(where: { $0.name == u }) { mmv = x * f.mm }
                else { o.error = "unità sconosciuta"; return o }
                o.results = tipoUnita.map { HTRow(label: $0.name, value: HTFormat.num(mmv / $0.mm, 3), highlight: $0.name == u) }
                o.results.append(HTRow(label: "pixel a " + HTFormat.num(ppi, 0) + " ppi", value: HTFormat.num(mmv / 25.4 * ppi, 1), highlight: u == "pixel"))
                o.assumptions = ["punto tipografico DTP = 1/72 di pollice = 0,3528 mm; punto Didot tradizionale = 0,3761 mm"]
                o.computed = ["mm": mmv]
            case 1:
                guard let pt = inp.v("pt") else { o.missing = ["corpo"]; return o }
                guard pt > 0 else { o.error = "il corpo deve essere maggiore di zero"; return o }
                let body = pt * mmPerPt
                o.results = [HTRow(label: "Altezza delle maiuscole", value: mm(body * font.cap, 2), highlight: true),
                             HTRow(label: "Occhio (altezza della x)", value: mm(body * font.x, 2)),
                             HTRow(label: "Corpo (riga senza interlinea)", value: mm(body, 2)),
                             HTRow(label: "Interlinea consigliata (120 %)", value: HTFormat.num(pt * 1.2, 1) + " pt = " + mm(body * 1.2, 2))]
                o.assumptions = ["proporzioni medie di " + font.name + ": maiuscole " + HTFormat.num(font.cap * 100, 0) + " % del corpo, x " + HTFormat.num(font.x * 100, 0) + " %; variano un po' tra le versioni"]
                o.computed = ["cap": body * font.cap]
            default:
                guard let D = inp.v("D") else { o.missing = ["distanza di lettura"]; return o }
                guard D > 0 else { o.error = "la distanza deve essere maggiore di zero"; return o }
                let segnal = !inp.c("crit").hasPrefix("Lettura")
                let cap: Double
                if segnal { cap = D * 1000 / 120 }                     // 25 mm ogni 3 m ≈ 1/120 della distanza
                else { cap = D * 1000 * tan(0.2 * .pi / 180) / font.x * font.cap }
                let pt = cap / font.cap / mmPerPt
                o.results = [HTRow(label: "Maiuscole alte almeno", value: mm(cap, 1), highlight: true),
                             HTRow(label: "Corpo minimo (" + font.name + ")", value: HTFormat.num(pt, 1) + " pt")]
                o.assumptions = segnal ? ["regola pratica della segnaletica: 25 mm di maiuscola ogni 3 m di distanza (1/120), per lettere ben contrastate",
                                          "per la segnaletica accessibile valgono le indicazioni specifiche del progetto: questo è un minimo di pratica"]
                                       : ["dimensione critica di lettura: occhio della x che sottende 0,2° (circa 3,5 mm a 1 m); sotto si legge con fatica"]
                o.computed = ["cap": cap, "pt": pt]
            }
            return o
        })

    // MARK: Formati

    static let formati = HTModule(
        id: "formati", title: "Formati", category: "Grafica e stampa",
        summary: "Serie A, B, buste, americani, foto, poster, schermi e social: millimetri, pollici e pixel.",
        synonyms: ["formati", "formato", "a4", "a3", "b2", "buste", "letter", "foto", "poster", "manifesto", "70x100", "full hd", "4k", "instagram", "storie", "social", "schermo"],
        fields: [
            HTField("g", "Gruppo", .choice(formatGroups.map { $0.name }), section: "Formati"),
            HTField("ppi", "Risoluzione per i pixel", .number("ppi"), initial: "300", section: "Formati", presets: ["72", "150", "300"])],
        solve: { inp in
            var o = HTOutput()
            guard let g = formatGroups.first(where: { $0.name == inp.c("g") }) ?? formatGroups.first else { return o }
            let ppi = inp.v("ppi") ?? 300
            guard ppi > 0 else { o.error = "la risoluzione deve essere maggiore di zero"; return o }
            if g.px {
                o.table = HTTable(title: g.name, headers: ["Formato", "Pixel", "Rapporto", "Stampa a " + HTFormat.num(ppi, 0) + " ppi"],
                                  rows: g.list.map { f -> [String] in
                                    let gg = gcd(Int(f.w), Int(f.h))
                                    return [f.name, HTFormat.int(Int(f.w)) + " × " + HTFormat.int(Int(f.h)), "\(Int(f.w) / gg):\(Int(f.h) / gg)",
                                            HTFormat.num(f.w / ppi * 25.4, 0) + " × " + HTFormat.num(f.h / ppi * 25.4, 0) + " mm"] },
                                  ok: g.list.map { _ in true }, chosen: nil)
                o.assumptions = ["le misure dei social cambiano: verifica le indicazioni attuali della piattaforma"]
            } else {
                o.table = HTTable(title: g.name, headers: ["Formato", "mm", "pollici", "Pixel a " + HTFormat.num(ppi, 0) + " ppi"],
                                  rows: g.list.map { f -> [String] in
                                    [f.name, HTFormat.num(f.w, f.w == f.w.rounded() ? 0 : 1) + " × " + HTFormat.num(f.h, f.h == f.h.rounded() ? 0 : 1),
                                     HTFormat.num(f.w / 25.4, 2) + " × " + HTFormat.num(f.h / 25.4, 2),
                                     HTFormat.int(HTPixels.round(f.w / 25.4 * ppi)) + " × " + HTFormat.int(HTPixels.round(f.h / 25.4 * ppi))] },
                                  ok: g.list.map { _ in true }, chosen: nil)
                o.assumptions = ["pixel arrotondati al più vicino; misure verticali (larghezza × altezza)"]
            }
            o.results = [HTRow(label: "Formati", value: "\(g.list.count)", highlight: true)]
            return o
        })

    // MARK: Risoluzione per distanza di visione

    static let arcmin = Double.pi / 180 / 60
    static let distModi = ["Risoluzione per una distanza", "Distanza per una risoluzione"]
    static let distanza = HTModule(
        id: "distanza", title: "Risoluzione e distanza di visione", category: "Grafica e stampa",
        summary: "Quanti ppi servono per un pannello o un banner visto da lontano, e i pixel del file.",
        synonyms: ["distanza di visione", "banner", "pannello", "cartellone", "cartello di cantiere", "ppi", "dpi", "risoluzione", "telo", "stampa grande", "mostra", "roll up"],
        fields: [
            HTField("modo", "Calcolo", .choice(distModi), section: "Calcolo"),
            HTField("D", "Distanza di visione", .length, section: "Dati", presets: ["0,5", "1", "2", "5", "10", "30"], when: ("modo", [distModi[0]])),
            HTField("ppi", "Risoluzione", .number("ppi"), section: "Dati", presets: ["30", "72", "150", "300"], when: ("modo", [distModi[1]])),
            HTField("acu", "Vista", .choice(["Normale (1′ d'arco)", "Molto esigente (0,5′)"]), section: "Dati"),
            HTField("W", "Larghezza del pannello (facoltativa)", .length, unit: "cm", section: "Pannello"),
            HTField("H", "Altezza del pannello", .length, unit: "cm", section: "Pannello")],
        solve: { inp in
            var o = HTOutput()
            let a = inp.c("acu").hasPrefix("Molto") ? arcmin / 2 : arcmin
            let modo = distModi.firstIndex(of: inp.c("modo")) ?? 0
            var ppi: Double
            if modo == 0 {
                guard let D = inp.v("D") else { o.missing = ["distanza di visione"]; return o }
                guard D > 0 else { o.error = "la distanza deve essere maggiore di zero"; return o }
                ppi = 0.0254 / (D * tan(a))
                o.results = [HTRow(label: "Risoluzione sufficiente", value: HTFormat.num(ppi, 0) + " ppi", highlight: true)]
                if ppi < 300 { o.results.append(HTRow(label: "Oltre non serve", value: "più ppi non si vedono da " + HTFormat.m(D))) }
                o.formulas = ["ppi = 25,4 mm / (distanza · tan(angolo))"]
            } else {
                guard let p = inp.v("ppi") else { o.missing = ["risoluzione"]; return o }
                guard p > 0 else { o.error = "la risoluzione deve essere maggiore di zero"; return o }
                ppi = p
                let D = 0.0254 / (p * tan(a))
                o.results = [HTRow(label: "I pixel non si vedono oltre", value: HTFormat.m(D), highlight: true)]
                o.formulas = ["distanza = 25,4 mm / (ppi · tan(angolo))"]
                o.computed["D"] = D
            }
            o.computed["ppi"] = ppi
            if let W = inp.v("W"), let H = inp.v("H"), W > 0, H > 0 {
                let wpx = HTPixels.round(W / 0.0254 * ppi), hpx = HTPixels.round(H / 0.0254 * ppi)
                o.results.append(HTRow(label: "File per il pannello", value: HTFormat.int(wpx) + " × " + HTFormat.int(hpx) + " px"))
                o.results.append(HTRow(label: "Peso non compresso (RGB 8 bit)", value: HTPixels.bytesText(HTPixels.memory(w: wpx, h: hpx, channels: 3, bytes: 1))))
            }
            o.assumptions = ["acuità visiva normale: 1 minuto d'arco; con distanze diverse (una sala, un cantiere) vale la più corta"]
            return o
        })

    // MARK: Schermi

    static let schermi = HTModule(
        id: "schermi", title: "Schermi", category: "Grafica e stampa",
        summary: "Dalla diagonale a larghezza e altezza, ppi del monitor e distanza oltre cui i pixel non si vedono.",
        synonyms: ["schermo", "monitor", "televisore", "tv", "diagonale", "pollici", "ppi", "retina", "proiettore", "display"],
        fields: [
            HTField("d", "Diagonale", .number("pollici"), section: "Schermo", presets: ["13,3", "24", "27", "32", "55", "65", "75"]),
            HTField("wpx", "Pixel in larghezza", .number("px"), section: "Schermo", presets: ["1920", "2560", "3840", "5120"]),
            HTField("hpx", "Pixel in altezza", .number("px"), section: "Schermo", presets: ["1080", "1440", "2160", "2880"]),
            HTField("rap", "Rapporto (se mancano i pixel)", .choice(["16:9", "16:10", "21:9", "4:3", "3:2"]), section: "Schermo")],
        solve: { inp in
            var o = HTOutput()
            guard let d = inp.v("d") else { o.missing = ["diagonale"]; return o }
            guard d > 0 else { o.error = "la diagonale deve essere maggiore di zero"; return o }
            var rw: Double, rh: Double
            let wpx = inp.v("wpx"), hpx = inp.v("hpx")
            if let a = wpx, let b = hpx {
                guard a > 0, b > 0 else { o.error = "i pixel devono essere maggiori di zero"; return o }
                rw = a; rh = b
            } else {
                let p = (inp.c("rap").isEmpty ? "16:9" : inp.c("rap")).split(separator: ":").compactMap { Double($0) }
                guard p.count == 2 else { o.error = "rapporto non valido"; return o }
                rw = p[0]; rh = p[1]
            }
            let diag = (rw * rw + rh * rh).squareRoot()
            let wcm = d * 2.54 * rw / diag, hcm = d * 2.54 * rh / diag
            o.results = [HTRow(label: "Larghezza × altezza", value: HTFormat.num(wcm, 1) + " × " + HTFormat.num(hcm, 1) + " cm", highlight: true)]
            o.computed = ["w": wcm, "h": hcm]
            if let a = wpx, hpx != nil {
                let ppi = a / (wcm / 2.54)
                let dist = 0.0254 / (ppi * tan(arcmin))
                o.results += [HTRow(label: "Densità", value: HTFormat.num(ppi, 0) + " ppi"),
                              HTRow(label: "Pixel invisibili oltre", value: HTFormat.num(dist * 100, 0) + " cm")]
                o.computed["ppi"] = ppi
            } else {
                o.warnings.append("scrivi anche i pixel per avere ppi e distanza")
            }
            o.formulas = ["larghezza = diagonale · rw / √(rw² + rh²)", "ppi = pixel in larghezza / larghezza in pollici"]
            o.assumptions = ["la diagonale dichiarata è quella dell'area visibile; la cornice non è compresa"]
            return o
        })

    // MARK: Peso dei video

    static let videoModi = ["Peso da durata e bitrate", "Bitrate per stare sotto un peso", "Durata massima per un peso"]
    static let video = HTModule(
        id: "video", title: "Peso dei video", category: "Grafica e stampa",
        summary: "Peso da durata e bitrate, bitrate per un limite (email, WeTransfer), durata massima.",
        synonyms: ["video", "animazione", "render video", "bitrate", "mbps", "peso file", "mb", "gb", "wetransfer", "email", "durata", "mp4", "h264"],
        fields: [
            HTField("modo", "Calcolo", .choice(videoModi), section: "Calcolo"),
            HTField("min", "Durata: minuti", .number("min"), section: "Video", when: ("modo", [videoModi[0], videoModi[1]])),
            HTField("s", "Durata: secondi", .number("s"), section: "Video", when: ("modo", [videoModi[0], videoModi[1]])),
            HTField("vb", "Bitrate video", .number("Mbit/s"), section: "Video", presets: ["5", "8", "16", "35", "45"], when: ("modo", [videoModi[0], videoModi[2]])),
            HTField("ab", "Bitrate audio", .number("kbit/s"), initial: "128", section: "Video", presets: ["0", "128", "192", "320"]),
            HTField("lim", "Peso massimo", .number("MB"), section: "Limite", presets: ["10", "25", "100", "2000"], when: ("modo", [videoModi[1], videoModi[2]]))],
        solve: { inp in
            var o = HTOutput()
            let modo = videoModi.firstIndex(of: inp.c("modo")) ?? 0
            let ab = (inp.v("ab") ?? 128) * 1000
            guard ab >= 0 else { o.error = "il bitrate audio non può essere negativo"; return o }
            let t = (inp.v("min") ?? 0) * 60 + (inp.v("s") ?? 0)
            switch modo {
            case 0:
                guard t > 0 else { o.missing = ["durata"]; return o }
                guard let vb = inp.v("vb") else { o.missing = ["bitrate video"]; return o }
                guard vb > 0 else { o.error = "il bitrate deve essere maggiore di zero"; return o }
                let bytes = (vb * 1e6 + ab) * t / 8
                o.results = [HTRow(label: "Peso", value: HTFormat.num(bytes / 1e6, 1) + " MB", highlight: true),
                             HTRow(label: "Come lo mostra Windows", value: HTFormat.num(bytes / 1048576, 1) + " MiB")]
                o.computed = ["MB": bytes / 1e6]
            case 1:
                guard t > 0 else { o.missing = ["durata"]; return o }
                guard let lim = inp.v("lim") else { o.missing = ["peso massimo"]; return o }
                guard lim > 0 else { o.error = "il peso deve essere maggiore di zero"; return o }
                let vb = (lim * 1e6 * 0.98 * 8 / t - ab) / 1e6
                guard vb > 0 else { o.error = "con questa durata l'audio da solo supera il limite"; return o }
                o.results = [HTRow(label: "Bitrate video massimo", value: HTFormat.num(vb, 2) + " Mbit/s", highlight: true)]
                if vb < 2 { o.warnings.append("sotto 2 Mbit/s un Full HD perde molta qualità: riduci la risoluzione o la durata") }
                o.computed = ["vb": vb]
            default:
                guard let vb = inp.v("vb"), let lim = inp.v("lim") else { o.missing = ["bitrate video e peso massimo"]; return o }
                guard vb > 0, lim > 0 else { o.error = "bitrate e peso devono essere maggiori di zero"; return o }
                let secs = lim * 1e6 * 0.98 * 8 / (vb * 1e6 + ab)
                o.results = [HTRow(label: "Durata massima", value: "\(Int(secs) / 60) min \(Int(secs) % 60) s", highlight: true)]
                o.computed = ["s": secs]
            }
            o.formulas = ["peso (byte) = (bitrate video + bitrate audio) · durata / 8"]
            o.assumptions = ["MB = 1 000 000 byte; nei calcoli inversi il 2 % resta al contenitore (MP4)",
                             "bitrate di pratica in H.264: Full HD 8 Mbit/s, 4K 35–45 Mbit/s"]
            return o
        })

    // MARK: Carta

    static let carte: [(name: String, bulk: Double)] = [("Usomano, naturale (1,25 cm³/g)", 1.25), ("Patinata opaca (1,0)", 1.0),
                                                        ("Patinata lucida (0,85)", 0.85), ("Cartoncino (1,3)", 1.3)]
    static let carta = HTModule(
        id: "carta", title: "Carta", category: "Grafica e stampa",
        summary: "Peso di N fogli di un formato, spessore indicativo dalla grammatura, peso del plico.",
        synonyms: ["carta", "grammatura", "g/m2", "grammi", "spessore", "risma", "peso", "spedizione", "plico", "fogli", "cartoncino"],
        fields: [
            HTField("gsm", "Grammatura", .number("g/m²"), initial: "80", section: "Carta", presets: ["80", "90", "120", "170", "250", "300"]),
            HTField("tipo", "Tipo (per lo spessore)", .choice(carte.map { $0.name }), section: "Carta"),
            HTField("fmt", "Formato", .choice(paperFormats.map { $0.name }), initial: "A4", section: "Fogli"),
            HTField("n", "Numero di fogli", .count, initial: "500", section: "Fogli", presets: ["1", "10", "100", "500"])],
        solve: { inp in
            var o = HTOutput()
            guard let g = inp.v("gsm") else { o.missing = ["grammatura"]; return o }
            guard g > 0 else { o.error = "la grammatura deve essere maggiore di zero"; return o }
            let f = paper(inp.c("fmt").isEmpty ? "A4" : inp.c("fmt")) ?? paperFormats[4]
            let n = max(0, inp.i("n") ?? 1)
            let bulk = (carte.first { $0.name == inp.c("tipo") } ?? carte[0]).bulk
            let area = f.w * f.h / 1e6
            let sheet = g * area
            let um = g * bulk
            let tot = sheet * Double(n)
            o.results = [HTRow(label: "Peso di \(n) fogli", value: tot >= 1000 ? HTFormat.num(tot / 1000, 2) + " kg" : HTFormat.num(tot, 1) + " g", highlight: true),
                         HTRow(label: "Un foglio " + f.name, value: HTFormat.num(sheet, 2) + " g"),
                         HTRow(label: "Spessore di un foglio (indicativo)", value: HTFormat.num(um / 1000, 3) + " mm"),
                         HTRow(label: "Spessore del plico", value: HTFormat.num(um * Double(n) / 1000, 1) + " mm")]
            o.formulas = ["peso = grammatura · area", "spessore (µm) ≈ grammatura · volume specifico"]
            o.assumptions = ["il volume specifico cambia da carta a carta: lo spessore esatto è nella scheda del produttore"]
            o.computed = ["g": sheet * Double(n), "um": um]
            return o
        })

    // MARK: Colonne e griglia

    static let colonne = HTModule(
        id: "colonne", title: "Colonne e griglia", category: "Grafica e stampa",
        summary: "Larghezza delle colonne e dei moduli da formato, margini, canalino; schema della griglia.",
        synonyms: ["colonne", "griglia", "impaginazione", "gabbia", "margini", "canalino", "gutter", "layout", "moduli", "impaginato", "tavola"],
        fields: [
            HTField("fmt", "Formato", .choice(paperFormats.map { $0.name } + ["Personalizzato"]), initial: "A3", section: "Foglio"),
            HTField("orient", "Orientamento", .choice(["Orizzontale", "Verticale"]), section: "Foglio"),
            HTField("W", "Larghezza (personalizzato)", .number("mm"), section: "Foglio"),
            HTField("H", "Altezza (personalizzato)", .number("mm"), section: "Foglio"),
            HTField("mt", "Margine superiore", .number("mm"), initial: "15", section: "Margini"),
            HTField("mb", "Margine inferiore", .number("mm"), initial: "15", section: "Margini"),
            HTField("ml", "Margine sinistro (interno)", .number("mm"), initial: "20", section: "Margini"),
            HTField("mr", "Margine destro (esterno)", .number("mm"), initial: "15", section: "Margini"),
            HTField("nc", "Colonne", .count, initial: "6", section: "Griglia", presets: ["2", "3", "4", "6", "12"]),
            HTField("nr", "Righe di moduli", .count, initial: "1", section: "Griglia", presets: ["1", "2", "3", "4", "6"]),
            HTField("g", "Canalino", .number("mm"), initial: "5", section: "Griglia", presets: ["3", "4", "5", "8", "10"])],
        solve: { inp in
            var o = HTOutput()
            var W: Double, H: Double
            if inp.c("fmt") == "Personalizzato" {
                guard let a = inp.v("W"), let b = inp.v("H") else { o.missing = ["larghezza e altezza del foglio"]; return o }
                W = a; H = b
            } else {
                let f = paper(inp.c("fmt").isEmpty ? "A3" : inp.c("fmt")) ?? paperFormats[3]
                let land = inp.c("orient") != "Verticale"
                W = land ? f.h : f.w; H = land ? f.w : f.h
            }
            let mt = inp.v("mt") ?? 0, mb = inp.v("mb") ?? 0, ml = inp.v("ml") ?? 0, mr = inp.v("mr") ?? 0
            let nc = max(1, inp.i("nc") ?? 1), nr = max(1, inp.i("nr") ?? 1), g = inp.v("g") ?? 0
            guard W > 0, H > 0 else { o.error = "il foglio deve avere misure maggiori di zero"; return o }
            guard [mt, mb, ml, mr, g].allSatisfy({ $0 >= 0 }) else { o.error = "margini e canalino non possono essere negativi"; return o }
            let uw = W - ml - mr, uh = H - mt - mb
            let cw = (uw - Double(nc - 1) * g) / Double(nc), rh = (uh - Double(nr - 1) * g) / Double(nr)
            guard uw > 0, uh > 0 else { o.error = "i margini sono più grandi del foglio"; return o }
            guard cw > 0, rh > 0 else { o.error = "troppe colonne o canalino troppo largo per lo spazio utile"; return o }
            o.results = [HTRow(label: "Colonna", value: mm(cw, 2), highlight: true),
                         HTRow(label: "Modulo (altezza)", value: mm(rh, 2)),
                         HTRow(label: "Area utile", value: mm(uw, 1) + " × " + mm(uh, 1)),
                         HTRow(label: "Foglio", value: mm(W, 0) + " × " + mm(H, 0))]
            o.table = HTTable(title: "Inizio delle colonne (da sinistra del foglio)", headers: ["Colonna", "da mm", "a mm"],
                              rows: (0..<nc).map { i -> [String] in
                                let x = ml + Double(i) * (cw + g)
                                return ["\(i + 1)", HTFormat.num(x, 2), HTFormat.num(x + cw, 2)] },
                              ok: (0..<nc).map { _ in true }, chosen: nil)
            o.formulas = ["colonna = (larghezza utile − (colonne − 1) · canalino) / colonne"]
            o.computed = ["cw": cw, "rh": rh]
            var d = HTDrawing()
            d.caption = "Griglia " + "\(nc) × \(nr)"
            let s = 120 / max(W, H)
            d.poly([HTPt(0, 0), HTPt(W * s, 0), HTPt(W * s, H * s), HTPt(0, H * s)], closed: true, .strong)
            for i in 0..<nc {
                for j in 0..<nr {
                    let x = (ml + Double(i) * (cw + g)) * s, y = (mb + Double(j) * (rh + g)) * s
                    d.poly([HTPt(x, y), HTPt(x + cw * s, y), HTPt(x + cw * s, y + rh * s), HTPt(x, y + rh * s)], closed: true, .faint, fill: true)
                }
            }
            d.dim(HTPt(ml * s, H * s), HTPt((ml + cw) * s, H * s), 8, HTFormat.num(cw, 1))
            o.drawings = [d]
            return o
        })
}
