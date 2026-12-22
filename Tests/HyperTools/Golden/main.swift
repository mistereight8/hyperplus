import Foundation

// Equivalenza Mac ↔ telefono: calcola i casi di Tests/HyperTools/golden-cases.json con il motore Swift e scrive
// i risultati completi in JSON. tools/hypertools-golden.mjs fa lo stesso con il motore JavaScript dell'app del
// telefono e confronta: testi identici, numeri con tolleranza relativa 1e-9.
// Uso: golden <casi.json> <uscita.json>

func num(_ v: Double) -> Any { return v.isFinite ? v : (v.isNaN ? "NaN" : (v > 0 ? "inf" : "-inf")) }
func pt(_ p: HTPt) -> [Any] { return [num(p.x), num(p.y)] }
func rowsJSON(_ r: [HTRow]) -> [Any] { return r.map { ["label": $0.label, "value": $0.value, "highlight": $0.highlight] } }

func drawingJSON(_ d: HTDrawing) -> [String: Any] {
    var o: [String: Any] = ["caption": d.caption]
    o["polys"] = d.polys.map { ["pts": $0.pts.map(pt), "closed": $0.closed, "stroke": "\($0.stroke)", "fill": $0.fill] as [String: Any] }
    o["dims"] = d.dims.map { ["a": pt($0.a), "b": pt($0.b), "offset": num($0.offset), "text": $0.text, "highlight": $0.highlight] as [String: Any] }
    o["labels"] = d.labels.map { ["at": pt($0.at), "text": $0.text, "highlight": $0.highlight, "small": $0.small] as [String: Any] }
    o["arcs"] = d.arcs.map { ["center": pt($0.center), "radiusPt": num($0.radiusPt), "from": num($0.from), "to": num($0.to), "text": $0.text, "highlight": $0.highlight] as [String: Any] }
    if let s = d.swatch { o["swatch"] = s.map(num) } else { o["swatch"] = NSNull() }
    return o
}

func outputJSON(_ o: HTOutput) -> [String: Any] {
    var r: [String: Any] = ["results": rowsJSON(o.results), "details": rowsJSON(o.details), "formulas": o.formulas,
                            "assumptions": o.assumptions, "warnings": o.warnings, "missing": o.missing]
    if let e = o.error { r["error"] = e } else { r["error"] = NSNull() }
    var c: [String: Any] = [:]
    for (k, v) in o.computed { c[k] = num(v) }
    r["computed"] = c
    if let t = o.table {
        var tj: [String: Any] = ["title": t.title, "headers": t.headers, "rows": t.rows, "ok": t.ok, "applyValues": t.applyValues]
        if let ch = t.chosen { tj["chosen"] = ch } else { tj["chosen"] = NSNull() }
        if let k = t.applyKey { tj["applyKey"] = k } else { tj["applyKey"] = NSNull() }
        r["table"] = tj
    } else { r["table"] = NSNull() }
    r["drawings"] = o.drawings.map(drawingJSON)
    return r
}

let args = CommandLine.arguments
guard args.count == 3, let data = FileManager.default.contents(atPath: args[1]),
      let cases = (try? JSONSerialization.jsonObject(with: data)) as? [[String: Any]] else {
    print("uso: golden <casi.json> <uscita.json>"); exit(2)
}
var out: [Any] = []
var missingModules = 0
for c in cases {
    let id = c["id"] as? String ?? ""
    guard let m = HTCatalog.module(id) else { out.append(["id": id, "absent": true]); missingModules += 1; continue }
    let texts = c["texts"] as? [String: String] ?? [:]
    let units = c["units"] as? [String: String] ?? [:]
    let locks = Set(c["locks"] as? [String] ?? [])
    let order = c["order"] as? [String] ?? []
    let o = HTInputs.run(m, texts: texts, units: units, locks: locks, order: order)
    out.append(["id": id, "name": c["name"] as? String ?? "", "out": outputJSON(o)])
}
let json = try! JSONSerialization.data(withJSONObject: out, options: [.sortedKeys])
FileManager.default.createFile(atPath: args[2], contents: json)
print("casi calcolati: \(cases.count), moduli assenti: \(missingModules), moduli nel catalogo: \(HTCatalog.all.count)")
