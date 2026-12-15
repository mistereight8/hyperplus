import Foundation

// Test del motore di Hyper+ Tools (senza interfaccia). Si compilano insieme a
// Sources/HyperToolsMath.swift e Sources/HyperToolsCatalog.swift: tools/hypertools-test.sh.
// Valori attesi calcolati a parte (Tests/HyperTools/expected.py), non ricopiati dal codice.
// Tolleranze: relativa 1e-9 e assoluta 1e-9 dove non indicato diversamente.

var total = 0, failed = 0

func check(_ ok: Bool, _ name: String) {
    total += 1
    if !ok { failed += 1; print("✗ " + name) }
}

func near(_ a: Double?, _ b: Double, _ name: String, rel: Double = 1e-9, abs absTol: Double = 1e-9) {
    guard let a = a else { check(false, name + " (nessun valore)"); return }
    let ok = abs(a - b) <= max(absTol, rel * max(abs(a), abs(b)))
    if !ok { print("   atteso \(b), ottenuto \(a)") }
    check(ok, name)
}

func ok<T>(_ r: Result<T, HTError>, _ name: String) -> T? {
    switch r {
    case .success(let v): return v
    case .failure(let e): check(false, name + " — errore: " + e.message); return nil
    }
}

func fails<T>(_ r: Result<T, HTError>, _ name: String) {
    if case .success = r { check(false, name + " (doveva fallire)") } else { check(true, name) }
}

func rad(_ d: Double) -> Double { return d * .pi / 180 }
func deg(_ r: Double) -> Double { return r * 180 / .pi }

// MARK: Lettura dei numeri
check(HTNum.parse("") == .empty, "campo vuoto ≠ zero")
check(HTNum.parse("   ") == .empty, "solo spazi = vuoto")
check(HTNum.parse("1,5").value == 1.5, "virgola italiana")
check(HTNum.parse("1.5").value == 1.5, "punto decimale")
check(HTNum.parse("-2,25").value == -2.25, "negativo")
check(HTNum.parse("0").value == 0, "zero")
if case .invalid = HTNum.parse("1.234,5") {} else { check(false, "separatori misti rifiutati") }
if case .invalid = HTNum.parse("1,234,5") {} else { check(false, "più separatori rifiutati") }
if case .invalid = HTNum.parse("nan") {} else { check(false, "NaN rifiutato") }
if case .invalid = HTNum.parse("inf") {} else { check(false, "infinito rifiutato") }
if case .invalid = HTNum.parse("1e400") {} else { check(false, "esponente rifiutato") }
if case .invalid = HTNum.parse("99999999999") {} else { check(false, "valore enorme rifiutato") }
if case .invalid = HTNum.parse("12abc") {} else { check(false, "lettere rifiutate") }
near(HTNum.length("45cm", factor: 1).value, 0.45, "suffisso cm")
near(HTNum.length("450 mm", factor: 1).value, 0.45, "suffisso mm con spazio")
near(HTNum.length("17", factor: 0.01).value, 0.17, "unità del campo (cm)")
near(HTNum.length("2,85m", factor: 0.01).value, 2.85, "suffisso m prevale sull'unità del campo")
near(HTNum.slope("8%", percentDefault: false).value, atan(0.08), "pendenza 8%")
near(HTNum.slope("30°", percentDefault: true).value, rad(30), "pendenza 30°")
near(HTNum.slope("30", percentDefault: false).value, rad(30), "pendenza in gradi senza simbolo")
if case .invalid = HTNum.slope("95°", percentDefault: false) {} else { check(false, "angolo oltre 90° rifiutato") }

// MARK: Pendenze
if let s = ok(HTSlopes.solve(H: nil, L: 1, S: nil, theta: rad(30)), "30°") { near(s.percent, 57.735026918962575, "30° = 57,7350269%") }
if let s = ok(HTSlopes.solve(H: nil, L: 1, S: nil, theta: rad(45)), "45°") { near(s.percent, 100, "45° = 100%", rel: 1e-12) }
if let s = ok(HTSlopes.solve(H: 0.5, L: 1, S: nil, theta: nil), "50%") { near(deg(s.theta), 26.56505117707799, "50% = 26,5650512°") }
if let s = ok(HTSlopes.solve(H: 2, L: 1, S: nil, theta: nil), "200%") { near(deg(s.theta), 63.43494882292201, "200% = 63,43°"); near(s.percent, 200, "200%") }
if let s = ok(HTSlopes.solve(H: nil, L: 1, S: nil, theta: rad(89.9)), "89,9°") { near(s.percent, 57295.721335430324, "89,9°", rel: 1e-8) }
if let s = ok(HTSlopes.solve(H: nil, L: 5, S: nil, theta: 0), "0°") { near(s.H, 0, "0° → H = 0"); near(s.S, 5, "0° → S = L") }
if let s = ok(HTSlopes.solve(H: 3, L: 0, S: nil, theta: nil), "verticale") { check(s.vertical, "L = 0 → verticale"); check(s.percent == nil, "verticale: nessuna percentuale finita") }
fails(HTSlopes.solve(H: 0, L: 0, S: nil, theta: nil), "H = L = 0 degenere")
fails(HTSlopes.solve(H: 2, L: nil, S: 1, theta: nil), "S < H impossibile")
fails(HTSlopes.solve(H: 1, L: nil, S: nil, theta: 0), "pendenza nulla con dislivello")
fails(HTSlopes.solve(H: -1, L: nil, S: nil, theta: rad(10)), "segni opposti")
fails(HTSlopes.solve(H: 1, L: nil, S: nil, theta: nil), "un solo dato")
fails(HTSlopes.solve(H: 1, L: 10, S: nil, theta: rad(30)), "sovradeterminato incoerente")
check((try? HTSlopes.solve(H: 1, L: 10, S: nil, theta: atan(0.1)).get()) != nil, "sovradeterminato coerente accettato")
if let s = ok(HTSlopes.solve(H: -0.3, L: 6, S: nil, theta: nil), "discesa") { near(s.percent, -5, "discesa −5%") }
near(0.30 / 6 * 100, 5, "0,30/6 = 5%")
// round-trip diretto/inverso
for (h, l) in [(0.45, 6.0), (1.0, 12.5), (3.2, 1.7), (0.001, 40.0)] {
    if let a = ok(HTSlopes.solve(H: h, L: l, S: nil, theta: nil), "rt"), let b = ok(HTSlopes.solve(H: nil, L: nil, S: a.S, theta: a.theta), "rt inverso") {
        near(b.H, h, "round-trip H \(h)/\(l)", rel: 1e-12, abs: 1e-12); near(b.L, l, "round-trip L \(h)/\(l)", rel: 1e-12, abs: 1e-12)
    }
    if let a = ok(HTSlopes.solve(H: h, L: nil, S: hypot(h, l), theta: nil), "rt HS") { near(a.L, l, "H+S → L \(h)/\(l)", rel: 1e-9, abs: 1e-9) }
}
// i comandi esistenti restano: /pendenza 0,30 6 dà il 5% e non "oltre il 5%"
if let r = Calcoli.run("/pendenza 0,30 6") { check(r.contains("5"), "comando /pendenza invariato") } else { check(false, "comando /pendenza esiste") }

// MARK: Scale
var lim = HTStairLimits(); lim.aMax = 0.17; lim.bTarget = 0.63
if let r = ok(HTStairs.solve(H: 2.85, n: nil, p: nil, L: nil, flights: 1, landing: 0, lim: lim), "scala 285"), let c = r.chosen {
    check(c.n == 17, "H 285, a max 17 → 17 alzate")
    near(c.a, 0.16764705882352943, "alzata 16,76470588 cm")
    near(c.p, 0.29470588235294115, "pedata 29,47058824 cm")
    check(c.treads == 16, "16 pedate")
    near(c.L, 4.715294117647058, "sviluppo 471,5294118 cm")
    let sixteen = HTStairs.option(H: 2.85, n: 16, p: 0.63 - 2 * 2.85 / 16, flights: 1, landing: 0, lim: lim)
    check(!sixteen.ok, "16 alzate non ammissibili con a max 17")
    check(r.options.contains { $0.n == 16 && !$0.ok }, "16 alzate mostrata come alternativa non ammessa")
}
var l15 = HTStairLimits(); l15.aMax = 0.15
if let r = ok(HTStairs.solve(H: 3, n: nil, p: nil, L: nil, flights: 1, landing: 0, lim: l15), "H 3") { check(r.chosen?.n == 20, "H 3 m, a max 0,15 → 20 (non 21)") }
if let r = ok(HTStairs.solve(H: 3.0001, n: nil, p: nil, L: nil, flights: 1, landing: 0, lim: l15), "H 3,0001") { check(r.chosen?.n == 21, "appena sopra la soglia → 21") }
var l10 = HTStairLimits(); l10.aMax = 0.1
if let r = ok(HTStairs.solve(H: 1.1, n: nil, p: nil, L: nil, flights: 1, landing: 0, lim: l10), "1,1/0,1") { check(r.chosen?.n == 11, "1,1 / 0,1 = 11 (non 12 per arrotondamento)") }
if let r = ok(HTStairs.solve(H: 2.85, n: 18, p: nil, L: nil, flights: 1, landing: 0, lim: lim), "n dato") { near(r.chosen?.a, 2.85 / 18, "n dato → a = H/n") }
// sviluppo dato: tutte le combinazioni, ordinate
var lL = HTStairLimits(); lL.aMax = 0.18; lL.aMin = 0.15; lL.pMin = 0.25; lL.pMax = 0.32; lL.bMin = 0.60; lL.bMax = 0.66
if let r = ok(HTStairs.solve(H: 2.85, n: nil, p: nil, L: 4.5, flights: 1, landing: 0, lim: lL), "sviluppo") {
    check(r.options.count > 1, "elenco di alternative")
    check(r.chosen != nil && r.chosen!.ok, "almeno una soluzione con L 4,5")
    if let c = r.chosen { near(c.p, 4.5 / Double(c.n - 1), "p = L/(n−1)"); near(c.a, 2.85 / Double(c.n), "a = H/n") }
    let oks = r.options.filter { $0.ok }
    check(oks.count >= 1 && zip(oks, oks.dropFirst()).allSatisfy { abs($0.blondel - 0.63) <= abs($1.blondel - 0.63) }, "ordinate per vicinanza a 2a+p")
}
if let r = ok(HTStairs.solve(H: 2.85, n: nil, p: nil, L: 2.0, flights: 1, landing: 0, lim: lL), "L corto") {
    check(r.chosen == nil, "L insufficiente: nessuna soluzione"); check(r.warnings.contains { $0.contains("insufficiente") }, "avviso sviluppo insufficiente")
}
check(HTStairs.distribute(17, flights: 2) == [9, 8], "17 alzate su 2 rampe = 9 + 8")
check(HTStairs.distribute(18, flights: 3) == [6, 6, 6], "18 su 3 = 6+6+6")
if let r = ok(HTStairs.solve(H: 2.85, n: 17, p: 0.30, L: nil, flights: 2, landing: 1.2, lim: lim), "due rampe") {
    check(r.chosen?.treads == 15, "2 rampe: pedate = 17 − 2"); near(r.chosen?.L, 15 * 0.30 + 1.2, "sviluppo con pianerottolo")
}
fails(HTStairs.solve(H: 0, n: nil, p: nil, L: nil, flights: 1, landing: 0, lim: lim), "dislivello nullo")
fails(HTStairs.solve(H: 2.85, n: nil, p: nil, L: nil, flights: 1, landing: 0, lim: HTStairLimits()), "dati insufficienti")
fails(HTStairs.solve(H: 2.85, n: 5000, p: nil, L: nil, flights: 1, landing: 0, lim: lim), "alzate enormi rifiutate")

// MARK: Rampe
if let s = ok(HTSlopes.solve(H: 1, L: nil, S: nil, theta: atan(0.08)), "rampa 8%") {
    near(s.L, 12.5, "H 1, 8% → L 12,5")
    near(s.S, 12.539936203984453, "S ≈ 12,53994", rel: 1e-9)
    if let r = ok(HTRamps.solve(slope: s, lMax: 10, basisSloped: false, landing: 1.5, terminals: 0, terminal: 0, width: 1.5, config: .straight), "tratte") {
        check(r.runs == 2 && r.intermediates == 1, "L max 10 → 2 tratte, 1 ripiano"); near(r.develop, 14, "sviluppo 14 m")
    }
    if let r = ok(HTRamps.solve(slope: s, lMax: 12.5, basisSloped: false, landing: 1.5, terminals: 0, terminal: 0, width: 1.5, config: .straight), "esatta") {
        check(r.runs == 1, "L = L max esatta → una tratta")
    }
    if let r = ok(HTRamps.solve(slope: s, lMax: 12.5, basisSloped: true, landing: 1.5, terminals: 2, terminal: 1.5, width: 1.5, config: .straight), "inclinata") {
        check(r.runs == 2, "limite sull'inclinata: S 12,54 > 12,5 → 2 tratte"); near(r.develop, 12.5 + 1.5 + 3, "con ripiani terminali")
    }
}

// MARK: Tetti
if let r = ok(HTRoofs.gable(W: 10, D: 15, z1: 0, z2: 0, t1: 0.3, t2: 0.3, o1: 0.5, o2: 0.5, oSide: 0.5), "due falde") {
    near(r.ridgeZ, 1.5, "H agli appoggi 1,50")
    near(r.area, 183.74939455682568, "superficie 176·√1,09")
    near(r.faldas[0].edgeZ, -0.15, "bordo di gronda abbassato dallo sporto")
}
if let r = ok(HTRoofs.gable(W: 10, D: 15, z1: 0, z2: 0, t1: 0.2, t2: 0.3, o1: 0, o2: 0, oSide: 0), "asimmetrico") {
    near(r.ridgeX, 6, "x = 6"); near(r.ridgeZ, 1.2, "H = 1,2")
}
if let r = ok(HTRoofs.gable(W: 10, D: 8, z1: 0, z2: 0.5, t1: 0.3, t2: 0.3, o1: 0, o2: 0, oSide: 0), "gronde diverse") {
    near(r.ridgeX, 5.833333333333334, "gronde diverse: x = (z2 − z1 + W·t2)/(t1 + t2)")
}
fails(HTRoofs.gable(W: 10, D: 8, z1: 0, z2: 5, t1: 0.3, t2: 0.3, o1: 0, o2: 0, oSide: 0), "colmo fuori pianta")
if let r = ok(HTRoofs.gableRidge(W: 10, D: 8, z1: 0, z2: 0, zc: 2, x: 4, o1: 0, o2: 0, oSide: 0), "colmo imposto") {
    near(tan(r.faldas[0].theta), 0.5, "t1 = 0,5"); near(tan(r.faldas[1].theta), 1.0 / 3, "t2 = 1/3")
}
if let r = ok(HTRoofs.hip(W: 10, D: 15, z: 0, t: 0.3, o: 0), "padiglione") {
    near(r.ridgeLength, 5, "colmo 5 m"); near(r.hipLength, 52.25.squareRoot(), "displuvio √52,25"); near(r.ridgeZ, 1.5, "H 1,5")
    near(r.area, 156.60459763365827, "superficie = pianta/cos θ")
}
if let r = ok(HTRoofs.hip(W: 10, D: 10, z: 0, t: 0.3, o: 0), "quadrato") { near(r.ridgeLength, 0, "padiglione quadrato: colmo nullo") }
if let r = ok(HTRoofs.mansard(W: 10, D: 8, z: 0, w1: 1, tLow: tan(rad(60)), tUp: tan(rad(20)), o: 0, oSide: 0), "mansarda") {
    near(r.ridgeZ, 3.187931744633686, "mansarda: somma degli incrementi")
}
if let r = ok(HTRoofs.mono(W: 6, D: 10, z1: 3, t: 0.1, oLow: 0, oHigh: 0, oSide: 0), "monofalda") { near(r.ridgeZ, 3.6, "monofalda H = W·t"); near(r.area, 60 * sqrt(1.01), "monofalda S·D") }
let q = HTRoofs.quantity(area: 100, waste: 10, pack: 3)
near(q.gross, 110, "sfrido 10%"); check(q.packs == 37, "confezioni per eccesso")

// MARK: Sottotetti
if let p = ok(HTAttics.gable(W: 10, hgL: 1, hgR: 1, hc: 3, xc: 5), "profilo"), let a = ok(HTAttics.solve(profile: p, depth: 15, threshold: 2, strict: false), "sottotetto") {
    near(a.surfaceAbove, 75, "superficie ≥ 2 m = 75 m²"); near(a.volume, 300, "volume 300 m³"); near(a.meanHeight, 2, "h media (1+3)/2")
}
if let p = ok(HTAttics.gable(W: 10, hgL: 1, hgR: 1, hc: 3, xc: 5), "profilo"), let a = ok(HTAttics.solve(profile: p, depth: 15, threshold: 0.5, strict: false), "q < hg") { near(a.surfaceAbove, 150, "q ≤ hg: tutta") }
if let p = ok(HTAttics.gable(W: 10, hgL: 1, hgR: 1, hc: 3, xc: 5), "profilo"), let a = ok(HTAttics.solve(profile: p, depth: 15, threshold: 3, strict: false), "q = hc") { near(a.surfaceAbove, 0, "q ≥ hc: nulla") }
if let p = ok(HTAttics.gable(W: 10, hgL: 2.4, hgR: 2.4, hc: 2.4, xc: 5), "piano") {
    if let a = ok(HTAttics.solve(profile: p, depth: 10, threshold: 2.4, strict: false), "piano ≥") { near(a.surfaceAbove, 100, "soffitto piano alla soglia, ≥: conta") }
    if let a = ok(HTAttics.solve(profile: p, depth: 10, threshold: 2.4, strict: true), "piano >") { near(a.surfaceAbove, 0, "soffitto piano alla soglia, >: non conta") }
}
if let p = ok(HTAttics.gable(W: 8, hgL: 0.5, hgR: 1.5, hc: 3, xc: 3), "asimmetrico"), let a = ok(HTAttics.solve(profile: p, depth: 1, threshold: nil, strict: false), "asim") {
    near(a.sectionArea, 3 * (0.5 + 3) / 2 + 5 * (3 + 1.5) / 2, "sezione asimmetrica per tratti")
}
fails(HTAttics.gable(W: 10, hgL: 2, hgR: 2, hc: 1, xc: 5), "colmo sotto la gronda")

// MARK: Pixel
near(HTPixels.px(cm: 21, ppi: 300), 2480.314960629921, "A4 larghezza 300 ppi")
check(HTPixels.round(HTPixels.px(cm: 21, ppi: 300)) == 2480 && HTPixels.round(HTPixels.px(cm: 29.7, ppi: 300)) == 3508, "A4 300 ppi = 2480 × 3508")
near(HTPixels.ppi(px: 2480, cm: 21), 299.96190476190475, "ppi inverso")
near(HTPixels.cm(px: HTPixels.px(cm: 42, ppi: 150), ppi: 150), 42, "round-trip cm → px → cm", rel: 1e-12)
near(HTPixels.memory(w: 1000, h: 1000, channels: 4, bytes: 2), 8_000_000, "memoria raster")

// MARK: Moduli completi (catalogo)
func run(_ id: String, _ v: [String: Double], _ c: [String: String] = [:], _ f: [String: Bool] = [:]) -> HTOutput {
    return HTCatalog.module(id)!.solve(HTInputs(values: v, choices: c, flags: f))
}
let o1 = run("tetti", ["W": 10, "D": 15, "t1": atan(0.3), "o1": 0.5, "z1": 0], ["tipo": "Due falde"])
check(o1.error == nil && o1.results.contains { $0.value.contains("183,7") }, "modulo tetti: 183,7 m²")
let o2 = run("pendenze", ["H": 1])
check(!o2.missing.isEmpty && o2.error == nil, "pendenze con un dato: dice cosa manca")
let o3 = run("pixel", ["wcm": 0.21, "hcm": 0.297, "ppi": 300], ["modo": HTCatalog.pixelModes[0]])
check(o3.results.first?.value.contains("2\u{202F}480") == true, "modulo pixel: 2 480 px")
let o4 = run("pixel", ["wcm": 0.21, "hcm": 0.297, "wpx": 2480, "hpx": 2000], ["modo": HTCatalog.pixelModes[2]])
check(!o4.warnings.isEmpty, "pixel: proporzioni diverse segnalate")
let o5 = run("sottotetti", ["W": 10, "D": 15, "hg1": 1, "hc": 3, "q": 2])
check(o5.results.contains { $0.value.contains("75") }, "modulo sottotetti: 75 m²")
let o6 = run("scale", ["H": 2.85, "aMax": 0.17, "B": 0.63])
check(o6.results.first?.value == "17", "modulo scale: 17 alzate")
let o7 = run("rampe", ["H": 1, "t": atan(0.08), "lmax": 10, "r": 1.5])
check(o7.results.contains { $0.value.contains("14,000") }, "modulo rampe: sviluppo 14 m")
check(HTCatalog.search("gradini").first?.id == "scale", "ricerca per sinonimo: gradini → scale")
check(HTCatalog.search("DPI").first?.id == "pixel", "ricerca senza maiuscole")
check(HTCatalog.search("abitabilità").contains { $0.id == "sottotetti" }, "ricerca senza accenti")

// MARK: Comandi /
check(HTCommands.run("/gradini", ["2,85", "17cm"])?.contains("17 alzate") == true, "/gradini")
check(HTCommands.run("/tetto", ["10", "30%", "15", "0,5"])?.contains("183,7") == true, "/tetto")
check(HTCommands.run("/dpi", ["a4", "300"])?.contains("2\u{202F}480 × 3\u{202F}508") == true, "/dpi A4 300")
check(HTCommands.run("/dpi", ["2480x3508px", "21x29,7"])?.contains("ppi") == true, "/dpi inverso")
check(HTCommands.run("/dpi", ["ciao"])?.hasPrefix("Scrivi") == true, "/dpi sbagliato: spiega la sintassi")
check(HTCommands.run("/gradini", ["0", "17cm"])?.hasPrefix("Scrivi") == true, "/gradini con zero")
check(HTCommands.run("/nonesiste", []) == nil, "testo normale non intercettato")


// MARK: Fase B — denaro, riparti, idraulica, geometria, date, colori, stampa, DXF
func dec(_ s: String) -> Decimal { return Decimal(string: s)! }
let mod = HTCatalogB.self
let e1 = run("economia", ["x": 122, "al": 22], ["modo": mod.ecoModi[1]])
check(e1.results.first?.value.contains("100,00") == true && e1.results[1].value.contains("22,00"), "scorporo: 122 € con IVA 22% = 100 + 22")
var e2in = HTInputs(values: ["x": 100], choices: ["modo": mod.ecoModi[2]]); e2in.texts["sc"] = "10+20"
let e2 = HTCatalog.module("economia")!.solve(e2in)
check(e2.results.first?.value.contains("72,00") == true, "sconti 10% e 20% su 100 = 72")
if let r = HTMoney.split(total: dec("10"), shares: [1, 1, 1], denominator: 3) {
    check(r.parts.reduce(0, +) == dec("10"), "riparto: la somma torna esatta")
    check(r.parts == [dec("3.34"), dec("3.33"), dec("3.33")], "riparto: il centesimo in più alla prima quota (a parità)")
} else { check(false, "riparto") }
if let r = HTMoney.split(total: dec("100"), shares: [dec("333.33"), dec("333.33"), dec("333.34")], denominator: 1000) {
    check(r.parts.reduce(0, +) == dec("100"), "riparto millesimi: 100,00")
}
check(HTMoney.split(total: 100, shares: [600, 600], denominator: 1000) == nil, "riparto oltre il denominatore rifiutato")
var idr = HTInputs(values: ["h": 50, "i": 60]); idr.texts["rows"] = "Tetto; 150; 0,9"
let i1 = HTCatalog.module("idraulica")!.solve(idr)
check(i1.results.contains { $0.value.contains("6,75") }, "pioggia 150 m², 50 mm, C 0,9 = 6,75 m³")
check(i1.results.contains { $0.value.contains("2,25 L/s") }, "metodo razionale 60 mm/h = 2,25 L/s")
near(try? HTGeo.heron(3, 4, 5).get(), 6, "Erone 3-4-5")
near(try? HTGeo.heron(1, 2, 3).get(), 0, "triangolo degenere: area nulla")
fails(HTGeo.heron(1, 2, 4), "disuguaglianza triangolare")
near(abs(HTGeo.shoelace([HTPt(0, 0), HTPt(12, 0), HTPt(12, 8), HTPt(0, 8)])), 96, "Gauss: rettangolo 12×8")
check(HTGeo.selfIntersects([HTPt(0, 0), HTPt(2, 2), HTPt(2, 0), HTPt(0, 2)]), "poligono a farfalla riconosciuto")
check(!HTGeo.selfIntersects([HTPt(0, 0), HTPt(2, 0), HTPt(2, 2), HTPt(0, 2)]), "quadrato non autointersecante")
check(HTDates.easter(2026) == (4, 5) && HTDates.easter(2027) == (3, 28), "Pasqua 2026 e 2027")
if let a = HTDates.parse("31/12/2026").value, let b = HTDates.parse("07/01/2027").value {
    check(HTDates.workdays(from: Date(timeIntervalSince1970: a), to: Date(timeIntervalSince1970: b), extra: [], saturday: false) == 3, "lavorativi 31/12–7/1 (Capodanno ed Epifania esclusi) = 3")
}
if case .invalid = HTDates.parse("31/02/2027") {} else { check(false, "31 febbraio rifiutato") }
if let c = HTColors.hex("#D85A30") {
    check(c.r == 216 && c.g == 90 && c.b == 48, "HEX → RGB")
    let (h, s2, l) = HTColors.hsl(c); let back = HTColors.fromHSL(h, s2, l)
    check(HTColors.hexText(back) == "#D85A30", "RGB → HSL → RGB")
}
let st = run("stampa", ["W": 25, "H": 18, "mar": 15], ["modo": mod.stampaModi[2], "fmt": "A3"])
check(st.results.contains { $0.value == "1:100" }, "25 × 18 m su A3 con margini 15 mm → 1:100")
let ind = run("indici", ["S": 1000, "I": 0.8, "es": 300])
check(ind.results.first?.value.contains("800") == true && ind.results[1].value.contains("500"), "indici: ammesso 800, residuo 500")
var bil = HTInputs(values: ["T": 1000]); bil.texts["rows"] = "A; 600\nB; 300"
check(!HTCatalog.module("bilancio")!.solve(bil).warnings.isEmpty, "bilancio: differenza dal totale segnalata")
let cv = run("conversioni", ["x": 1], ["k": "Superficie", "u": "ettari"])
check(cv.results.contains { $0.label == "m²" && $0.value.hasPrefix("10000") }, "1 ettaro = 10000 m²")
let dx = HTDXF.write(o1.drawings, title: "Test")
check(dx.contains("ENTITIES") && dx.contains("GEOMETRIA") && dx.contains("QUOTE") && dx.hasSuffix("EOF\r\n"), "DXF con layer ed EOF")
var rai = HTInputs(values: ["si": 8, "sa": 8]); rai.texts["rows"] = "Camera; 16; 1,5; 2,5"
let ra = HTCatalog.module("rai")!.solve(rai)
check(ra.table?.ok.first == false && ra.table?.rows.first?[2].contains("manca 0,50") == true, "RAI: illuminazione 1,5 su 16 m² → mancano 0,50 m²")

print(failed == 0 ? "✓ \(total) controlli superati" : "✗ \(failed) controlli falliti su \(total)")
exit(failed == 0 ? 0 : 1)
