import Cocoa
import IOKit.pwr_mgt
import Quartz
import AVFoundation

// L'onda dello studio.
//
// Pianta: ognuno trascina i computer dello studio nella loro posizione (si condivide tra i Mac come le pratiche).
// In chat: un messaggio a "Tutti" non arriva su tutti gli schermi nello stesso istante, parte dalla scrivania di chi
// scrive e si allarga per lo studio: chi è vicino lo vede prima, sullo schermo entra un'onda vermiglia dal lato da
// cui arriva. Inaugurazione (/inaugurazione, modalità segreta): tutti i Mac a schermo intero con il logo dello studio;
// un fronte d'onda attraversa la pianta a ciclo continuo e accende gli schermi uno dopo l'altro, nell'ordine in cui
// stanno nella stanza. Esc (o un clic) chiude su quel Mac; "/inaugurazione stop" chiude su tutti.

enum Pianta {
    static let col = "pianta"

    /// Posizione nella pianta (0…1, origine in alto a sinistra), se qualcuno l'ha messa.
    static func position(_ id: String) -> CGPoint? {
        guard let r = SharedDB.shared.recs["pianta-" + id], SharedDB.val(r, "_del") != "1",
              let x = Double(SharedDB.val(r, "x")), let y = Double(SharedDB.val(r, "y")) else { return nil }
        return CGPoint(x: min(1, max(0, x)), y: min(1, max(0, y)))
    }

    /// Scrive nella pianta condivisa quanti schermi ha questo Mac (monitor e TV compresi); si aggiorna quando cambiano.
    private static var screensObserver: NSObjectProtocol?
    static func publishScreens() {
        let core = AppCore.shared
        let n = String(max(1, NSScreen.screens.count))
        if let r = SharedDB.shared.recs["pianta-" + core.myId], SharedDB.val(r, "schermi") == n { } else {
            SharedDB.shared.set("pianta-" + core.myId, col: col, ["_team": "tutti", "schermi": n])
        }
        if screensObserver == nil {
            screensObserver = NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification,
                                                                     object: nil, queue: .main) { _ in publishScreens() }
        }
    }

    // MARK: Zone dello studio: decidono dove passa l'onda di tutti i giorni e dove l'inaugurazione

    enum Zona: String, CaseIterable {
        case open, uffici, riunioni, altro
        var title: String {
            switch self {
            case .open: return "Open space"
            case .uffici: return "Uffici"
            case .riunioni: return "Sale riunioni"
            case .altro: return "Altre stanze"
            }
        }
    }

    /// Zona di un Mac: quella scelta nella pianta, altrimenti la stanza più vicina nel disegno della pianta.
    static func zone(_ id: String) -> Zona {
        if let r = SharedDB.shared.recs["pianta-" + id], let z = Zona(rawValue: SharedDB.val(r, "zona")) { return z }
        return roomZone(id)
    }
    /// Zona dedotta dalla stanza più vicina nel disegno della pianta.
    static func roomZone(_ id: String) -> Zona {
        guard let p = position(id), let d = drawing, !d.rooms.isEmpty else { return .open }
        let px = Double(p.x) * Double(d.w), py = Double(p.y) * Double(d.h)
        let near = d.rooms.min { hypot(Double($0.1.x) - px, Double($0.1.y) - py) < hypot(Double($1.1.x) - px, Double($1.1.y) - py) }!
        let n = near.0.lowercased()
        if n.contains("riunion") || n.contains("meeting") { return .riunioni }
        if n.contains("uffic") || n.contains("direzion") { return .uffici }
        if n.contains("open") || n.contains("disegnat") || n.contains("operativ") { return .open }
        return .altro
    }
    static func zoneIsChosen(_ id: String) -> Bool {
        guard let r = SharedDB.shared.recs["pianta-" + id] else { return false }
        return Zona(rawValue: SharedDB.val(r, "zona")) != nil
    }
    static func setZone(_ id: String, _ z: Zona?) {
        SharedDB.shared.set("pianta-" + id, col: col, ["_team": "tutti", "zona": z?.rawValue ?? ""])
    }

    private static func zoneSet(_ field: String, _ def: Set<Zona>) -> Set<Zona> {
        guard let r = SharedDB.shared.recs["pianta-zone"] else { return def }
        let v = SharedDB.val(r, field)
        if v.isEmpty { return def }
        if v == "-" { return [] }
        return Set(v.split(separator: ",").compactMap { Zona(rawValue: String($0)) })
    }
    private static func setZoneSet(_ field: String, _ z: Set<Zona>) {
        let v = z.isEmpty ? "-" : Zona.allCases.filter { z.contains($0) }.map { $0.rawValue }.joined(separator: ",")
        SharedDB.shared.set("pianta-zone", col: col, ["_team": "tutti", field: v])
    }
    /// Zone dove passa l'onda dei messaggi a "Tutti" (uguale su tutti i Mac). Di serie: solo l'open space.
    static var waveZones: Set<Zona> {
        get { return zoneSet("onda", [.open]) }
        set { setZoneSet("onda", newValue) }
    }
    /// Zone dell'inaugurazione (le ultime scelte). Di serie: tutte.
    static var inaugZones: Set<Zona> {
        get { return zoneSet("inaug", Set(Zona.allCases)) }
        set { setZoneSet("inaug", newValue) }
    }

    /// Interno telefonico della postazione (condiviso, lo può scrivere chiunque dalla pianta).
    static func interno(_ id: String) -> String {
        guard let r = SharedDB.shared.recs["pianta-" + id] else { return "" }
        return SharedDB.val(r, "interno")
    }
    static func setInterno(_ id: String, _ v: String) {
        let clean = String(v.trimmingCharacters(in: .whitespacesAndNewlines).prefix(20))
        SharedDB.shared.set("pianta-" + id, col: col, ["_team": "tutti", "interno": clean])
    }

    /// Schermi di un Mac secondo la pianta condivisa (1 se non si sa).
    static func screens(_ id: String) -> Int {
        guard let r = SharedDB.shared.recs["pianta-" + id], let n = Int(SharedDB.val(r, "schermi")), n > 0 else { return 1 }
        return min(n, 8)
    }

    static func set(_ id: String, name: String, _ p: CGPoint?) {
        if let p = p {
            SharedDB.shared.set("pianta-" + id, col: col, ["_del": "0", "_team": "tutti", "nome": name,
                                                           "x": String(format: "%.4f", Double(p.x)), "y": String(format: "%.4f", Double(p.y))])
        } else {
            SharedDB.shared.set("pianta-" + id, col: col, ["_del": "1"])
        }
    }

    // MARK: Sfondo: la pianta vera dello studio (da PDF o immagine), condivisa tra i Mac come tratto su trasparente

    private static var bgCache: (key: String, image: NSImage?) = ("", nil)

    /// Disegno della pianta (tratto nero su trasparente: si ricolora con il tema), se qualcuno l'ha scelto.
    static var background: NSImage? {
        guard let r = SharedDB.shared.recs["pianta-sfondo"], SharedDB.val(r, "_del") != "1", !SharedDB.val(r, "png").isEmpty else { return nil }
        let b64 = SharedDB.val(r, "png")
        let key = String(b64.count) + (r.f["png"].map { String($0.s.c) + $0.s.n } ?? "")
        if bgCache.key == key { return bgCache.image }
        let img = Data(base64Encoded: b64).flatMap { NSImage(data: $0) }
        bgCache = (key, img)
        return img
    }

    /// Larghezza / altezza della pianta: serve a misurare le distanze nelle giuste proporzioni.
    static var aspect: CGFloat {
        if let v = drawing, v.h > 0 { return v.w / v.h }
        guard let b = background, b.size.height > 0 else { return 1.6 }
        return b.size.width / b.size.height
    }

    /// PDF (prima pagina) o immagine → tratto su trasparente, largo al massimo 2400 px.
    static func loadBackground(from url: URL) -> Data? {
        var draw: ((NSRect) -> Void)?
        var size = NSSize.zero
        if url.pathExtension.lowercased() == "pdf" {
            guard let doc = PDFDocument(url: url), let page = doc.page(at: 0) else { return nil }
            let b = page.bounds(for: .mediaBox)
            let rot = page.rotation % 180 != 0
            size = rot ? NSSize(width: b.height, height: b.width) : b.size
            draw = { r in
                guard let ctx = NSGraphicsContext.current?.cgContext else { return }
                ctx.saveGState()
                ctx.scaleBy(x: r.width / size.width, y: r.height / size.height)
                page.draw(with: .mediaBox, to: ctx)
                ctx.restoreGState()
            }
        } else {
            guard let img = NSImage(contentsOf: url), img.size.width > 0 else { return nil }
            size = img.size
            draw = { r in img.draw(in: r) }
        }
        guard size.width > 0, size.height > 0, let paint = draw else { return nil }
        let w = min(2400, max(800, Int(size.width * 2))), h = max(1, Int(CGFloat(w) * size.height / size.width))
        guard let src = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4,
                                         hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
              let ctx = NSGraphicsContext(bitmapImageRep: src) else { return nil }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = ctx
        NSColor.white.setFill()
        NSRect(x: 0, y: 0, width: w, height: h).fill()
        paint(NSRect(x: 0, y: 0, width: w, height: h))
        NSGraphicsContext.restoreGraphicsState()
        guard let dst = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4,
                                         hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
              let sp = src.bitmapData, let dp = dst.bitmapData else { return nil }
        let sbr = src.bytesPerRow, dbr = dst.bytesPerRow
        for y in 0..<h {
            for x in 0..<w {
                let i = y * sbr + x * 4
                let lum = 0.299 * Double(sp[i]) + 0.587 * Double(sp[i + 1]) + 0.114 * Double(sp[i + 2])
                let a = UInt8(max(0, min(255, (255 - lum) * 1.6)))
                let o = y * dbr + x * 4
                dp[o] = 0; dp[o + 1] = 0; dp[o + 2] = 0; dp[o + 3] = a
            }
        }
        return dst.representation(using: .png, properties: [:])
    }

    static func setBackground(_ png: Data?) {
        if let d = png {
            SharedDB.shared.set("pianta-sfondo", col: col, ["_del": "0", "_team": "tutti", "png": d.base64EncodedString(), "vec": ""])
        } else {
            SharedDB.shared.set("pianta-sfondo", col: col, ["_del": "1", "png": "", "vec": ""])
        }
    }

    // MARK: Pianta disegnata (file .hppianta): muri, vetrate, arredi, esterni e nomi in metri; l'app la disegna
    // con i colori del tema, quindi resta nitida a ogni zoom e cambia con chiaro/scuro e con le epoche.

    private static var vecCache: (key: String, plan: PlanDrawing?) = ("", nil)

    static var drawing: PlanDrawing? {
        guard let r = SharedDB.shared.recs["pianta-sfondo"], SharedDB.val(r, "_del") != "1" else { return nil }
        let js = SharedDB.val(r, "vec")
        guard !js.isEmpty else { return nil }
        let key = String(js.count) + (r.f["vec"].map { String($0.s.c) + $0.s.n } ?? "")
        if vecCache.key == key { return vecCache.plan }
        let p = PlanDrawing(json: Data(js.utf8))
        vecCache = (key, p)
        return p
    }

    static func setDrawing(_ json: Data) {
        SharedDB.shared.set("pianta-sfondo", col: col, ["_del": "0", "_team": "tutti", "png": "", "vec": String(decoding: json, as: UTF8.self)])
    }

    /// Distanza nella pianta in proporzione reale (0…1 = diagonale), e direzione.
    static func vector(from a: CGPoint, to b: CGPoint) -> (dist: Double, dir: CGVector) {
        let k = aspect
        let dx = (b.x - a.x) * k, dy = b.y - a.y
        let d = sqrt(dx * dx + dy * dy)
        let diag = sqrt(k * k + 1)
        return (Double(d / diag), d < 0.0001 ? CGVector(dx: 0, dy: 0) : CGVector(dx: dx / d, dy: dy / d))
    }

    /// Posizione da usare per l'onda: quella della pianta, oppure una di ripiego in fila per nome (così l'inaugurazione
    /// funziona anche prima di disegnare la pianta).
    static func place(_ id: String) -> CGPoint {
        if let p = position(id) { return p }
        let core = AppCore.shared
        let ids = ([core.myId] + core.store.peers.keys.filter { $0 != core.myId }).sorted { core.peerName($0) < core.peerName($1) }
        let i = ids.firstIndex(of: id) ?? 0
        return CGPoint(x: (Double(i) + 0.5) / Double(max(1, ids.count)), y: 0.5)
    }
}

final class Onda: NSObject {
    static let shared = Onda()
    private let core = AppCore.shared

    /// Onda per i messaggi a "Tutti" (si spegne dal menu).
    static var enabled: Bool {
        get { return UserDefaults.standard.object(forKey: "hp.onda") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "hp.onda") }
    }

    // MARK: - In chat

    private var lastWave = Date.distantPast

    /// Messaggio a "Tutti": l'onda arriva su questo schermo con il ritardo della distanza da chi l'ha scritto.
    func messageToAll(from sender: String, sentAt: Date) {
        guard Onda.enabled, Pianta.waveZones.contains(Pianta.zone(core.myId)),
              Date().timeIntervalSince(sentAt) < 20, Date().timeIntervalSince(lastWave) > 4 else { return }
        lastWave = Date()
        let v = Pianta.vector(from: Pianta.place(sender), to: Pianta.place(core.myId))
        // circa 1,2 secondi per attraversare tutta la pianta in diagonale
        let at = sentAt.addingTimeInterval(sender == core.myId ? 0 : 0.12 + v.dist * 1.1)
        let dir = v.dist < 0.01 ? CGVector(dx: 0, dy: 0) : v.dir
        let delay = max(0, at.timeIntervalSinceNow)
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) {
            WaveOverlay.play(direction: dir, fromHere: sender == self.core.myId)
        }
    }

    // MARK: - Inaugurazione

    static let period = 7.0
    private var loopWindows: [LoopWindow] = []
    private var assertion: IOPMAssertionID = 0

    var looping: Bool { return !loopWindows.isEmpty }
    /// Istante zero del loop in corso: un Mac che entra dopo riceve questo e si mette allo stesso punto del ciclo.
    private var loopT0: Date?
    private var loopMode: LoopMode = .mix
    /// false per l'anteprima sul solo Mac: in quel caso non si agganciano gli altri.
    private var loopShared = false
    private var loopPhotos: (set: String, count: Int)?
    private var loopZones: Set<Pianta.Zona> = Set(Pianta.Zona.allCases)

    /// Mac in rete che partecipano (zona compresa) e sanno fare la cosa richiesta.
    private func participants(_ zones: Set<Pianta.Zona>, cap: String) -> [String] {
        return core.net.onlineIds.filter { $0 != core.myId && core.peerCan($0, cap) && zones.contains(Pianta.zone($0)) }
    }

    /// Un Mac è appena comparso in rete: se qui l'inaugurazione è in corso, lo aggancio al loop.
    /// Aspetto il suo saluto (che porta le capacità); se è una versione senza onda non gli mando nulla.
    func peerJoined(_ id: String, attempt: Int = 0) {
        guard looping || loopLaunched, loopShared, let t0 = loopT0 else { return }
        let mode = loopMode, photos = loopPhotos, zones = loopZones
        guard zones.contains(Pianta.zone(id)) else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
            guard let self = self, self.looping || self.loopLaunched, self.loopT0 == t0, self.core.net.onlineIds.contains(id) else { return }
            guard self.core.peerCan(id, "onda") else {
                if attempt < 3 { self.peerJoined(id, attempt: attempt + 1) }
                return
            }
            var h = WireHeader(type: "waveloop", fromId: self.core.myId, fromName: self.core.myName)
            h.text = "start"
            h.date = t0
            h.mode = mode.rawValue
            h.zones = zones.map { $0.rawValue }
            if let ph = photos {
                // prima le foto (o il video), poi l'avvio: chi arriva tardi si mette al punto giusto
                guard self.core.peerCan(id, "foto") else { return }
                h.slide = ph.set + "/" + String(ph.count)
                let sendAll: (@escaping () -> Void) -> Void = { done in
                    if mode == .video { FotoLoop.sendVideo(ph.set, to: id, done: done) } else { FotoLoop.send(ph.set, count: ph.count, to: id, done: done) }
                }
                sendAll { [weak self] in
                    guard let self = self, self.looping || self.loopLaunched, self.loopT0 == t0 else { return }
                    self.core.net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
                }
                return
            }
            self.core.net.send(to: id, header: h, fileURL: nil, label: "") { _ in }
        }
    }

    /// Parte (o si ferma) su tutti i Mac in rete, allo stesso istante.
    /// true quando l'ho lanciata io ma questo Mac è fuori dalle zone scelte (fa da regia: aggancia chi arriva dopo).
    private var loopLaunched = false

    func broadcastLoop(_ on: Bool, mode: LoopMode = .mix, photos: (set: String, count: Int)? = nil, zones: Set<Pianta.Zona>? = nil) {
        let t0 = Date().addingTimeInterval(on ? 1.5 : 0)
        let zs = zones ?? Pianta.inaugZones
        var h = WireHeader(type: "waveloop", fromId: core.myId, fromName: core.myName)
        h.text = on ? "start" : "stop"
        h.date = t0
        h.mode = mode.rawValue
        h.zones = zs.map { $0.rawValue }
        if let ph = photos { h.slide = ph.set + "/" + String(ph.count) }
        // lo stop va a tutti (anche a chi fosse in una zona tolta nel frattempo); l'avvio solo alle zone scelte
        let targets = on ? participants(zs, cap: photos == nil ? "onda" : "foto") : core.net.onlineIds.filter { $0 != core.myId && core.peerCan($0, "onda") }
        for p in targets { core.net.send(to: p, header: h, fileURL: nil, label: "") { _ in } }
        if on {
            if zs.contains(Pianta.zone(core.myId)) { startLoop(t0, mode: mode, shared: true, photos: photos, zones: zs) }
            else {
                // non partecipo, ma tengo i dati del loop per agganciare i Mac che si accendono dopo
                stopLoop()
                loopT0 = t0; loopMode = mode; loopShared = true; loopPhotos = photos; loopZones = zs; loopLaunched = true
            }
        } else { stopLoop() }
    }

    /// Inaugurazione con le foto di una cartella: le prepara, le manda a tutti i Mac in rete e parte su tutti.
    /// Con `preview` parte solo su questo Mac.
    func startPhotos(folder: URL, preview: Bool) {
        let prog = FotoProgress.shared
        prog.show("Preparo le foto…")
        DispatchQueue.global(qos: .userInitiated).async {
            let res = FotoLoop.prepare(folder: folder) { k, n in DispatchQueue.main.async { prog.show("Preparo le foto: \(k) di \(n)") } }
            DispatchQueue.main.async {
                guard let ph = res else {
                    prog.close()
                    self.core.alert("Nella cartella non ci sono foto che Hyper+ sa leggere (JPEG, PNG, HEIC, TIFF).")
                    return
                }
                if preview { prog.close(); self.startLoop(Date().addingTimeInterval(0.3), mode: .foto, shared: false, photos: ph); return }
                let zs = Pianta.inaugZones
                let peers = self.participants(zs, cap: "foto")
                var left = peers.count
                var started = false
                let go = {
                    guard !started else { return }
                    started = true
                    prog.close()
                    self.broadcastLoop(true, mode: .foto, photos: ph, zones: zs)
                }
                if left == 0 { go(); return }
                prog.show("Mando \(ph.count) foto a \(left) Mac…")
                for p in peers {
                    FotoLoop.send(ph.set, count: ph.count, to: p) {
                        left -= 1
                        if left > 0 { prog.show("Mando \(ph.count) foto: mancano \(left) Mac…") } else { go() }
                    }
                }
                // un Mac lento non blocca la festa: dopo 2 minuti si parte comunque (riceverà le foto mancanti dopo)
                DispatchQueue.main.asyncAfter(deadline: .now() + 120) { go() }
            }
        }
    }

    /// Inaugurazione con un video: lo converte in 1080p, lo manda a tutti i Mac e lo fa girare in loop su tutti.
    func startVideo(_ url: URL, preview: Bool) {
        let prog = FotoProgress.shared
        prog.show("Preparo il video…")
        FotoLoop.prepareVideo(url, progress: { f in prog.show("Preparo il video: \(Int(f * 100))%") }) { res in
            guard let ph = res else {
                prog.close()
                self.core.alert("Il video non si è potuto preparare. Prova con un file .mov o .mp4.")
                return
            }
            if preview { prog.close(); self.startLoop(Date().addingTimeInterval(0.3), mode: .video, shared: false, photos: ph); return }
            let zs = Pianta.inaugZones
            let peers = self.participants(zs, cap: "foto")
            var left = peers.count
            var started = false
            let go = {
                guard !started else { return }
                started = true
                prog.close()
                self.broadcastLoop(true, mode: .video, photos: ph, zones: zs)
            }
            if left == 0 { go(); return }
            prog.show("Mando il video a \(left) Mac…")
            for p in peers {
                FotoLoop.sendVideo(ph.set, to: p) {
                    left -= 1
                    if left > 0 { prog.show("Mando il video: mancano \(left) Mac…") } else { go() }
                }
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 300) { go() }
        }
    }

    static func pickVideo() -> URL? {
        let op = NSOpenPanel()
        op.canChooseDirectories = false
        op.allowedFileTypes = ["mov", "mp4", "m4v"]
        op.prompt = "Usa questo video"
        op.message = "Video per l'inaugurazione: gira muto, in loop, sincronizzato su tutti i Mac (meglio clip brevi, fino a 3 minuti)"
        NSApp.activate(ignoringOtherApps: true)
        return op.runModal() == .OK ? op.url : nil
    }

    /// Cartella delle foto per l'inaugurazione.
    static func pickPhotoFolder() -> URL? {
        let op = NSOpenPanel()
        op.canChooseDirectories = true
        op.canChooseFiles = false
        op.allowsMultipleSelection = false
        op.prompt = "Usa queste foto"
        op.message = "Cartella con le foto dei lavori: passano in ordine di nome (01, 02, …), 8 secondi l'una, su tutti i Mac"
        NSApp.activate(ignoringOtherApps: true)
        return op.runModal() == .OK ? op.url : nil
    }

    /// Anteprima a schermo intero su questo Mac soltanto (Esc o un clic per uscire).
    func preview(_ mode: LoopMode) { startLoop(Date().addingTimeInterval(0.3), mode: mode, shared: false) }

    func receiveLoop(_ h: WireHeader) {
        if h.text == "start" {
            let t0 = h.date ?? Date()
            var zones = Set(Pianta.Zona.allCases)
            if let z = h.zones { zones = Set(z.compactMap { Pianta.Zona(rawValue: $0) }) }
            guard zones.contains(Pianta.zone(core.myId)) else { return }     // la mia zona non partecipa
            // più Mac possono agganciarmi insieme: se sono già sullo stesso loop non riparto (niente sfarfallio)
            let mode = LoopMode(rawValue: h.mode ?? "") ?? .mix
            var photos: (set: String, count: Int)?
            if mode == .foto || mode == .video {
                let parts = (h.slide ?? "").split(separator: "/").map(String.init)
                guard parts.count == 2, FotoLoop.validSet(parts[0]), let n = Int(parts[1]), n > 0, n <= 200 else { return }
                photos = (parts[0], n)
            }
            if looping, loopShared, let cur = loopT0, abs(cur.timeIntervalSince(t0)) < 0.05, loopMode == mode { return }
            startLoop(t0, mode: mode, shared: true, photos: photos, zones: zones)
        } else { stopLoop() }
    }

    func startLoop(_ t0: Date, mode: LoopMode, shared: Bool, photos: (set: String, count: Int)? = nil,
                   zones: Set<Pianta.Zona> = Set(Pianta.Zona.allCases)) {
        stopLoop()
        loopT0 = t0
        loopMode = mode
        loopShared = shared
        loopPhotos = photos
        loopZones = zones
        let me = Pianta.place(core.myId)
        Pianta.publishScreens()
        let main = NSScreen.screens.first?.frame ?? .zero
        for (si, s) in NSScreen.screens.enumerated() {
            // schermi affiancati: ognuno mostra il pezzo di pianta accanto (6 m per larghezza dello schermo principale)
            let mpp = main.width > 0 ? 6.0 / Double(main.width) : 0
            let shift = CGPoint(x: Double(s.frame.midX - main.midX) * mpp, y: -Double(s.frame.midY - main.midY) * mpp)
            let w = LoopWindow(screen: s, t0: t0, place: me, mode: mode, photos: photos, screenIndex: si, shift: shift, zones: zones)
            w.onClose = { [weak self] in self?.stopLoop() }
            loopWindows.append(w)
            w.makeKeyAndOrderFront(nil)
        }
        NSApp.activate(ignoringOtherApps: true)
        NSCursor.hide()
        // schermi sempre accesi finché dura
        _ = IOPMAssertionCreateWithName(kIOPMAssertionTypeNoDisplaySleep as CFString, IOPMAssertionLevel(kIOPMAssertionLevelOn),
                                        "Hyper+: inaugurazione" as CFString, &assertion)
    }

    func stopLoop() {
        loopT0 = nil
        loopPhotos = nil
        loopLaunched = false
        guard !loopWindows.isEmpty else { return }
        let ws = loopWindows
        loopWindows = []
        ws.forEach { $0.stop(); $0.orderOut(nil) }
        NSCursor.unhide()
        if assertion != 0 { IOPMAssertionRelease(assertion); assertion = 0 }
    }
}

// MARK: - Onda sullo schermo (messaggi a "Tutti")

/// Finestra trasparente sopra a tutto, che non prende i clic: una fascia vermiglia attraversa lo schermo
/// nella direzione da cui arriva il messaggio (o si allarga dal centro, per chi l'ha scritto).
final class WaveOverlay: NSWindow {
    private static var current: [WaveOverlay] = []
    private let view: WaveView

    static func play(direction: CGVector, fromHere: Bool) {
        guard let s = NSScreen.main else { return }
        let w = WaveOverlay(screen: s, direction: direction, ring: fromHere || (direction.dx == 0 && direction.dy == 0))
        current.append(w)
        w.orderFrontRegardless()
        w.view.start { [weak w] in
            guard let w = w else { return }
            w.orderOut(nil)
            WaveOverlay.current.removeAll { $0 === w }
        }
    }

    private init(screen: NSScreen, direction: CGVector, ring: Bool) {
        view = WaveView(frame: NSRect(origin: .zero, size: screen.frame.size), direction: direction, ring: ring)
        super.init(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        isReleasedWhenClosed = false
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        ignoresMouseEvents = true
        level = .statusBar
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        contentView = view
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }
}

private final class WaveView: NSView {
    private let dir: CGVector     // direzione di arrivo nella pianta (x a destra, y in basso)
    private let ring: Bool
    private var t: Double = 0
    private var timer: Timer?
    private var started = Date()
    private var done: (() -> Void)?
    static let duration = 1.25

    init(frame: NSRect, direction: CGVector, ring: Bool) {
        dir = direction
        self.ring = ring
        super.init(frame: frame)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    func start(_ done: @escaping () -> Void) {
        self.done = done
        started = Date()
        let tm = Timer(timeInterval: 1.0 / 60, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
    }

    private func tick() {
        t = Date().timeIntervalSince(started) / WaveView.duration
        if t >= 1 { timer?.invalidate(); timer = nil; done?(); return }
        needsDisplay = true
    }

    override func draw(_ dirtyRect: NSRect) {
        let b = bounds
        let fade = CGFloat(sin(Double.pi * min(1, max(0, t))))   // entra e si spegne
        let acc = Style.accent
        guard let g = NSGradient(colors: [acc.withAlphaComponent(0), acc.withAlphaComponent(0.32 * fade), acc.withAlphaComponent(0)]) else { return }
        if ring {
            // dalla mia scrivania: un anello che si allarga dal centro dello schermo
            let maxR = hypot(b.width, b.height) / 2
            let r = CGFloat(t) * maxR * 1.1
            let band: CGFloat = 140
            let path = NSBezierPath(ovalIn: NSRect(x: b.midX - r, y: b.midY - r, width: 2 * r, height: 2 * r))
            path.append(NSBezierPath(ovalIn: NSRect(x: b.midX - max(0, r - band), y: b.midY - max(0, r - band), width: 2 * max(0, r - band), height: 2 * max(0, r - band))).reversed)
            g.draw(in: path, relativeCenterPosition: .zero)
            acc.withAlphaComponent(0.45 * fade).setStroke()
            let edge = NSBezierPath(ovalIn: NSRect(x: b.midX - r, y: b.midY - r, width: 2 * r, height: 2 * r))
            edge.lineWidth = 1.5
            edge.stroke()
            return
        }
        // fascia che attraversa lo schermo: entra dal lato da cui arriva il messaggio
        // (la pianta ha y verso il basso, lo schermo verso l'alto)
        let ux = dir.dx, uy = -dir.dy
        let angle = atan2(uy, ux) * 180 / .pi
        let diag = hypot(b.width, b.height)
        let pos = (CGFloat(t) * 1.4 - 0.2) * diag - diag / 2   // centro della fascia lungo la direzione
        let band = diag * 0.22
        NSGraphicsContext.saveGraphicsState()
        let tr = NSAffineTransform()
        tr.translateX(by: b.midX, yBy: b.midY)
        tr.rotate(byDegrees: angle)
        tr.concat()
        g.draw(in: NSRect(x: pos - band / 2, y: -diag, width: band, height: 2 * diag), angle: 0)
        acc.withAlphaComponent(0.5 * fade).setFill()
        NSBezierPath.fill(NSRect(x: pos + band * 0.12, y: -diag, width: 1.5, height: 2 * diag))
        NSGraphicsContext.restoreGraphicsState()
    }
}

// MARK: - Inaugurazione: schermo intero con il logo e il fronte d'onda

/// Effetti dell'inaugurazione. Ognuno è una sola scena grande quanto lo studio (in metri, sulla pianta):
/// ogni Mac mostra la finestra di 6 m centrata sulla sua postazione, quindi gli effetti passano da uno schermo
/// all'altro nell'ordine vero della stanza. Tutto dipende solo dall'istante zero comune e da semi fissi:
/// nessun messaggio durante il loop, e un Mac che entra dopo si trova già al punto giusto.
enum LoopMode: String, CaseIterable {
    case mix, fronte, anello, radar, pingpong, collisione, spirale, battito, fuochi, codice, ola, scanner, aurora
    case matrix, halloween, natale, foto, video

    /// Effetti della sequenza; i temi (Matrix, Halloween, Natale) e foto/video vanno scelti da soli.
    static var effects: [LoopMode] { return allCases.filter { ![.mix, .matrix, .halloween, .natale, .foto, .video].contains($0) } }

    var title: String {
        switch self {
        case .mix: return "Tutte in sequenza"
        case .fronte: return "Fronte"
        case .anello: return "Anello"
        case .radar: return "Radar"
        case .pingpong: return "Ping-pong"
        case .collisione: return "Collisione"
        case .spirale: return "Spirale"
        case .battito: return "Battito"
        case .fuochi: return "Fuochi d'artificio"
        case .codice: return "Pioggia di codice"
        case .ola: return "Ola"
        case .scanner: return "Laser"
        case .aurora: return "Aurora"
        case .matrix: return "Matrix"
        case .halloween: return "Halloween"
        case .natale: return "Natale"
        case .foto: return "Foto dei lavori…"
        case .video: return "Video…"
        }
    }

    /// Effetto in scena in un certo giro (in sequenza: uno per giro).
    func at(cycle: Int) -> LoopMode {
        guard self == .mix else { return self }
        let e = LoopMode.effects
        return e[((cycle % e.count) + e.count) % e.count]
    }
}

private final class LoopWindow: NSWindow {
    var onClose: (() -> Void)?
    private let loopView: LoopView

    init(screen: NSScreen, t0: Date, place: CGPoint, mode: LoopMode, photos: (set: String, count: Int)?, screenIndex: Int, shift: CGPoint,
         zones: Set<Pianta.Zona>) {
        loopView = LoopView(frame: NSRect(origin: .zero, size: screen.frame.size), t0: t0, place: place, mode: mode,
                            photos: photos, screenIndex: screenIndex, shift: shift, zones: zones)
        super.init(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        isReleasedWhenClosed = false
        backgroundColor = .black
        level = .screenSaver
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        contentView = loopView
        loopView.start()
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override var canBecomeKey: Bool { return true }
    override func keyDown(with event: NSEvent) { if event.keyCode == 53 { onClose?() } }   // Esc
    override func mouseDown(with event: NSEvent) { onClose?() }
    func stop() { loopView.stop() }
}

/// Numero pseudocasuale 0…1 da tre interi: uguale su tutti i Mac.
private func hpRnd(_ a: Int, _ b: Int, _ c: Int = 0) -> Double {
    var z = (UInt64(bitPattern: Int64(a)) &* 0x9E3779B97F4A7C15) ^ (UInt64(bitPattern: Int64(b)) &* 0xBF58476D1CE4E5B9)
        ^ (UInt64(bitPattern: Int64(c)) &* 0x94D049BB133111EB)
    z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
    z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
    z = z ^ (z >> 31)
    return Double(z >> 11) / Double(UInt64(1) << 53)
}

private final class LoopView: NSView {
    private let t0: Date
    private let mode: LoopMode
    private var timer: Timer?
    private let logo: NSImage?
    private var tintCache: [Int: NSImage] = [:]

    // scena in metri
    private let W: Double, H: Double
    private let P: CGPoint                       // la mia postazione
    private let others: [CGPoint]                // tutte le postazioni (per i bersagli del radar)
    private let span = 6.0                       // metri di pianta che corrispondono alla larghezza dello schermo
    private let period = Onda.period

    private let acc = (0.847, 0.353, 0.188)
    private let gold = (1.0, 0.76, 0.36)
    private let white = (1.0, 1.0, 1.0)
    private let space = CGColorSpaceCreateDeviceRGB()

    private let photos: (set: String, count: Int)?
    private var photoCache: [Int: NSImage] = [:]

    /// Posto di questo schermo nell'ordine di tutti gli schermi dello studio: ogni schermo ha la sua foto.
    private let slot: Int

    init(frame: NSRect, t0: Date, place: CGPoint, mode: LoopMode, photos: (set: String, count: Int)?, screenIndex: Int, shift: CGPoint,
         zones: Set<Pianta.Zona>) {
        self.t0 = t0
        self.mode = mode
        self.photos = photos
        // ordine stabile uguale su tutti i Mac: le postazioni della pianta (condivisa), poi chi non è in pianta
        let me = AppCore.shared.myId
        let placed = SharedDB.shared.all.compactMap { r -> (id: String, x: Double, y: Double)? in
            guard r.col == Pianta.col, r.id.hasPrefix("pianta-"), r.id != "pianta-sfondo", SharedDB.val(r, "_del") != "1",
                  let x = Double(SharedDB.val(r, "x")), let y = Double(SharedDB.val(r, "y")) else { return nil }
            return (String(r.id.dropFirst("pianta-".count)), x, y)
        }.sorted { ($0.x, $0.y, $0.id) < ($1.x, $1.y, $1.id) }
        let placedIds = placed.map { $0.id }
        let rest = Set(Array(AppCore.shared.store.peers.keys) + [me]).subtracting(placedIds).sorted()
        let order = (placedIds + rest).filter { $0 == me || zones.contains(Pianta.zone($0)) }
        // numerazione continua di tutti gli schermi dello studio: prima quelli dei Mac che vengono prima di me
        var offset = 0
        for id in order { if id == me { break }; offset += Pianta.screens(id) }
        slot = offset + screenIndex
        logo = Style.currentLogo()
        if let d = Pianta.drawing, d.w > 0, d.h > 0 { W = Double(d.w); H = Double(d.h) }
        else { W = 40; H = 40 / Double(max(1, Pianta.aspect)) }
        P = CGPoint(x: Double(place.x) * W + Double(shift.x), y: Double(place.y) * H + Double(shift.y))
        var pts: [CGPoint] = []
        for r in SharedDB.shared.all where r.col == Pianta.col && r.id.hasPrefix("pianta-") && r.id != "pianta-sfondo" {
            guard SharedDB.val(r, "_del") != "1", let x = Double(SharedDB.val(r, "x")), let y = Double(SharedDB.val(r, "y")) else { continue }
            pts.append(CGPoint(x: x * W, y: y * H))
        }
        others = pts
        super.init(frame: frame)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    func start() {
        let tm = Timer(timeInterval: 1.0 / (mode == .matrix ? 30 : 45), repeats: true) { [weak self] _ in
            guard let self = self else { return }
            if self.mode != .video || self.player == nil { self.needsDisplay = true }
        }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
        if mode == .video {
            setupVideo()
            let st = Timer(timeInterval: 1, repeats: true) { [weak self] _ in self?.syncVideo() }
            RunLoop.main.add(st, forMode: .common)
            syncTimer = st
        }
    }
    func stop() {
        timer?.invalidate(); timer = nil
        syncTimer?.invalidate(); syncTimer = nil
        if let o = endObserver { NotificationCenter.default.removeObserver(o); endObserver = nil }
        player?.pause(); playerLayer?.removeFromSuperlayer(); player = nil; playerLayer = nil
    }

    // MARK: video (muto, in loop, allineato all'istante zero comune)

    private var player: AVPlayer?
    private var playerLayer: AVPlayerLayer?
    private var videoDur: Double = 0
    private var syncTimer: Timer?
    private var endObserver: NSObjectProtocol?

    private func setupVideo() {
        guard player == nil, let ph = photos else { return }
        let url = FotoLoop.videoFile(ph.set)
        guard FileManager.default.fileExists(atPath: url.path) else { return }   // non ancora arrivato: si riprova ogni secondo
        let asset = AVURLAsset(url: url)
        let d = CMTimeGetSeconds(asset.duration)
        guard d.isFinite, d > 0.5 else { return }
        videoDur = d
        let item = AVPlayerItem(asset: asset)
        let pl = AVPlayer(playerItem: item)
        pl.isMuted = true                         // 15 Mac con l'audio fuori fase sarebbero un'eco
        pl.actionAtItemEnd = .none
        if #available(macOS 10.12, *) { pl.automaticallyWaitsToMinimizeStalling = false }
        let lay = AVPlayerLayer(player: pl)
        lay.videoGravity = .resizeAspectFill
        lay.frame = bounds
        lay.autoresizingMask = [.layerWidthSizable, .layerHeightSizable]
        lay.backgroundColor = NSColor.black.cgColor
        wantsLayer = true
        layer?.addSublayer(lay)
        player = pl; playerLayer = lay
        endObserver = NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: item, queue: .main) { [weak pl] _ in
            pl?.seek(to: .zero); pl?.play()
        }
        syncVideo()
        needsDisplay = true
    }

    private func syncVideo() {
        guard let pl = player, videoDur > 0 else { setupVideo(); return }
        let el = Date().timeIntervalSince(t0)
        guard el >= 0 else { pl.pause(); return }
        let target = el.truncatingRemainder(dividingBy: videoDur)
        let cur = CMTimeGetSeconds(pl.currentTime())
        var diff = abs(cur - target)
        diff = min(diff, videoDur - diff)
        if diff > 0.12 || !cur.isFinite {
            pl.seek(to: CMTime(seconds: min(videoDur - 0.05, target + 0.04), preferredTimescale: 600),
                    toleranceBefore: .zero, toleranceAfter: .zero)
        }
        if pl.rate == 0 { pl.play() }
    }

    // MARK: utilità di disegno (coordinate in metri)

    private func c(_ rgb: (Double, Double, Double), _ a: Double) -> CGColor {
        return CGColor(red: CGFloat(rgb.0), green: CGFloat(rgb.1), blue: CGFloat(rgb.2), alpha: CGFloat(max(0, min(1, a))))
    }
    private func grad(_ cols: [CGColor], _ locs: [CGFloat]) -> CGGradient? {
        return CGGradient(colorsSpace: space, colors: cols as CFArray, locations: locs)
    }
    private var C: CGPoint { return CGPoint(x: W / 2, y: H / 2) }
    private var R: Double { return hypot(W / 2, H / 2) + 8 }
    private func dist(_ a: CGPoint, _ b: CGPoint) -> Double { return Double(hypot(a.x - b.x, a.y - b.y)) }
    private func smooth(_ e0: Double, _ e1: Double, _ x: Double) -> Double {
        let t = max(0, min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t)
    }

    /// Banda verticale con sfumatura da x0 a x1 (colori lungo x).
    private func band(_ g: CGContext, _ vis: CGRect, _ x0: Double, _ x1: Double, _ cols: [CGColor], _ locs: [CGFloat]) {
        guard x1 > x0, x1 > Double(vis.minX), x0 < Double(vis.maxX), let gr = grad(cols, locs) else { return }
        g.saveGState()
        g.clip(to: CGRect(x: x0, y: Double(vis.minY), width: x1 - x0, height: Double(vis.height)))
        g.drawLinearGradient(gr, start: CGPoint(x: x0, y: 0), end: CGPoint(x: x1, y: 0), options: [])
        g.restoreGState()
    }
    private func vline(_ g: CGContext, _ vis: CGRect, _ x: Double, _ w: Double, _ col: CGColor) {
        g.setFillColor(col); g.fill(CGRect(x: x - w / 2, y: Double(vis.minY), width: w, height: Double(vis.height)))
    }
    /// Anello sfumato: trasparente all'interno (r − th) e pieno sul bordo r.
    private func ring(_ g: CGContext, _ ctr: CGPoint, _ r: Double, _ th: Double, _ rgb: (Double, Double, Double), _ a: Double) {
        guard r > 0, let gr = grad([c(rgb, 0), c(rgb, a)], [0, 1]) else { return }
        g.drawRadialGradient(gr, startCenter: ctr, startRadius: CGFloat(max(0, r - th)), endCenter: ctr, endRadius: CGFloat(r), options: [])
        g.setStrokeColor(c(white, min(1, a * 1.5))); g.setLineWidth(0.07)
        g.strokeEllipse(in: CGRect(x: Double(ctr.x) - r, y: Double(ctr.y) - r, width: 2 * r, height: 2 * r))
    }
    private func dot(_ g: CGContext, _ p: CGPoint, _ r: Double, _ col: CGColor) {
        g.setFillColor(col); g.fillEllipse(in: CGRect(x: Double(p.x) - r, y: Double(p.y) - r, width: 2 * r, height: 2 * r))
    }
    private func glow(_ g: CGContext, _ p: CGPoint, _ r: Double, _ rgb: (Double, Double, Double), _ a: Double) {
        guard let gr = grad([c(rgb, a), c(rgb, 0)], [0, 1]) else { return }
        g.drawRadialGradient(gr, startCenter: p, startRadius: 0, endCenter: p, endRadius: CGFloat(r), options: [])
    }
    private func angBehind(_ a: Double, _ b: Double) -> Double {
        let x = (a - b).truncatingRemainder(dividingBy: 2 * .pi); return x < 0 ? x + 2 * .pi : x
    }

    // MARK: disegno

    override func draw(_ dirtyRect: NSRect) {
        let b = bounds
        guard let g = NSGraphicsContext.current?.cgContext else { return }
        g.setFillColor(.black); g.fill(b)
        let el = Date().timeIntervalSince(t0)
        switch mode {
        case .foto: drawPhotos(b, g, el); return
        case .video: if player == nil { g.setFillColor(.black); g.fill(b); drawLogo(b, level: 0, jump: 0, beat: 0) }; return
        case .matrix: drawMatrix(b, g, max(0, el)); return
        case .halloween: drawHalloween(b, g, max(0, el)); return
        case .natale: drawNatale(b, g, max(0, el)); return
        default: break
        }
        var level = 0.0, jump = 0.0, beat = 0.0
        if el >= 0 {
            let cycle = Int(el / period)
            let ph = el.truncatingRemainder(dividingBy: period) / period
            let m = mode.at(cycle: cycle)
            // in sequenza, gli effetti continui entrano ed escono in dissolvenza
            let env = mode == .mix ? smooth(0, 0.06, ph) * (1 - smooth(0.94, 1, ph)) : 1
            let k = Double(b.width) / span
            let vis = CGRect(x: Double(P.x) - span / 2 - 0.5, y: Double(P.y) - Double(b.height) / k / 2 - 0.5,
                             width: span + 1, height: Double(b.height) / k + 1)
            g.saveGState()
            g.translateBy(x: b.midX, y: b.midY)
            g.scaleBy(x: CGFloat(k), y: CGFloat(-k))                 // y della pianta verso il basso
            g.translateBy(x: -P.x, y: -P.y)
            g.setBlendMode(.plusLighter)                             // luce che si somma: gli incroci brillano
            g.setAlpha(CGFloat(m == .battito || m == .collisione || m == .fuochi ? 1 : env))
            let out = scene(m, g, vis, el, cycle, ph)
            g.restoreGState()
            level = out.0 * (m == .battito ? 1 : env); jump = out.1; beat = out.2
        }
        drawLogo(b, level: level, jump: jump, beat: beat)
    }

    /// Disegna l'effetto e restituisce (luce sulla mia postazione 0…1, salto del logo 0…1, battito 0…1).
    private func scene(_ m: LoopMode, _ g: CGContext, _ vis: CGRect, _ el: Double, _ cycle: Int, _ ph: Double) -> (Double, Double, Double) {
        let px = Double(P.x), py = Double(P.y)
        switch m {
        case .mix, .foto, .video, .matrix, .halloween, .natale:
            return (0, 0, 0)

        case .fronte:
            let x = -8 + ph * (W + 16)
            band(g, vis, x - 9, x, [c(acc, 0), c(acc, 0.55)], [0, 1])
            band(g, vis, x - 0.5, x + 0.5, [c(gold, 0), c(gold, 0.5), c(gold, 0)], [0, 0.5, 1])
            vline(g, vis, x, 0.06, c(white, 0.95))
            let d = x - px
            return (d >= 0 && d < 9 ? max(1 - d / 9, abs(d) < 0.6 ? 1 : 0) : 0, 0, 0)

        case .anello:
            var lv = 0.0
            for (delay, a) in [(0.0, 0.6), (0.17, 0.32), (0.3, 0.18)] {
                let r = (ph - delay) * R * 1.15
                guard r > 0 else { continue }
                ring(g, C, r, 5, acc, a)
                let d = r - dist(P, C)
                if d >= 0 && d < 5 { lv = max(lv, (1 - d / 5) * a / 0.6) }
            }
            return (lv, 0, 0)

        case .radar:
            let a = ph * 4 * .pi
            g.setStrokeColor(c(acc, 0.16)); g.setLineWidth(0.03)
            var rr = 3.0
            while rr < R + 10 { g.strokeEllipse(in: CGRect(x: Double(C.x) - rr, y: Double(C.y) - rr, width: 2 * rr, height: 2 * rr)); rr += 3 }
            g.move(to: CGPoint(x: -100, y: C.y)); g.addLine(to: CGPoint(x: W + 100, y: Double(C.y)))
            g.move(to: CGPoint(x: C.x, y: -100)); g.addLine(to: CGPoint(x: Double(C.x), y: H + 100)); g.strokePath()
            let n = 40, sweep = Double.pi * 0.55, big = CGFloat(R * 3)
            for i in 0..<n {
                let a0 = a - Double(i) * sweep / Double(n), a1 = a0 - sweep / Double(n)
                g.setFillColor(c(acc, 0.5 * pow(1 - Double(i) / Double(n), 2)))
                g.move(to: C)
                g.addArc(center: C, radius: big, startAngle: CGFloat(a0), endAngle: CGFloat(a1), clockwise: true)
                g.closePath(); g.fillPath()
            }
            g.setStrokeColor(c(white, 0.95)); g.setLineWidth(0.06)
            g.move(to: C); g.addLine(to: CGPoint(x: Double(C.x) + cos(a) * Double(big), y: Double(C.y) + sin(a) * Double(big))); g.strokePath()
            for q in others {
                let dq = angBehind(a, atan2(Double(q.y - C.y), Double(q.x - C.x)))
                guard dq < 1.4 else { continue }
                let f = 1 - dq / 1.4
                glow(g, q, 0.9, acc, 0.8 * f)
                dot(g, q, 0.12, c(white, f))
            }
            let dp = angBehind(a, atan2(py - Double(C.y), px - Double(C.x)))
            return (max(0, 1 - dp / 1.1), 0, 0)

        case .pingpong:
            func xAt(_ p: Double) -> Double {
                let s = (p * 4).truncatingRemainder(dividingBy: 2)
                let t = s < 1 ? s : 2 - s
                let e = t * t * (3 - 2 * t)
                return -3 + e * (W + 6)
            }
            for gh in stride(from: 9, through: 0, by: -1) {
                let x = xAt(max(0, ph - Double(gh) * 0.010))
                let a = 0.55 * pow(0.7, Double(gh))
                band(g, vis, x - 1.3, x + 1.3, [c(gh == 0 ? gold : acc, 0), c(gh == 0 ? gold : acc, a), c(acc, 0)], [0, 0.5, 1])
            }
            let x = xAt(ph)
            vline(g, vis, x, 0.07, c(white, 0.95))
            return (max(0, 1 - abs(x - px) / 2), 0, 0)

        case .collisione:
            if ph < 0.45 {
                let u = pow(ph / 0.45, 1.6)
                let x1 = -4 + u * (W / 2 + 4), x2 = W + 4 - u * (W / 2 + 4)
                band(g, vis, x1 - 6, x1, [c(acc, 0), c(acc, 0.6)], [0, 1])
                band(g, vis, x2, x2 + 6, [c(gold, 0.6), c(gold, 0)], [0, 1])
                vline(g, vis, x1, 0.06, c(white, 0.95)); vline(g, vis, x2, 0.06, c(white, 0.95))
                let d1 = x1 - px, d2 = px - x2
                let l1 = d1 >= 0 && d1 < 6 ? 1 - d1 / 6 : 0, l2 = d2 >= 0 && d2 < 6 ? 1 - d2 / 6 : 0
                return (max(l1, l2), 0, 0)
            }
            let v = (ph - 0.45) / 0.55
            let tau = v * period * 0.55
            g.setFillColor(c(white, 0.85 * pow(1 - v, 5))); g.fill(vis)        // lampo su tutto lo studio
            let r = v * R * 1.3
            ring(g, C, r, 4, gold, 0.7 * (1 - v))
            ring(g, C, r * 0.8, 3, acc, 0.5 * (1 - v))
            let fade = pow(1 - v, 1.4)
            for i in 0..<110 {
                let ang = hpRnd(cycle, i, 1) * 2 * .pi, sp = 4 + hpRnd(cycle, i, 2) * 12
                let d = sp * (1 - exp(-1.1 * tau)) / 1.1
                let p = CGPoint(x: Double(C.x) + cos(ang) * d, y: Double(C.y) + sin(ang) * d)
                guard vis.insetBy(dx: -1, dy: -1).contains(p) else { continue }
                let col = [acc, gold, white][i % 3]
                dot(g, p, 0.07 + 0.08 * hpRnd(cycle, i, 3), c(col, fade))
            }
            let dd = abs(r - dist(P, C))
            return (max(pow(1 - v, 3), dd < 3 ? (1 - dd / 3) * (1 - v) : 0), 0, 0)

        case .spirale:
            let rot = ph * 2 * .pi
            var lv = 0.0
            let rp = dist(P, C), fp = atan2(py - Double(C.y), px - Double(C.x))
            for arm in 0..<3 {
                let off = Double(arm) * 2 * .pi / 3 + rot
                let path = CGMutablePath()
                var r = 0.3
                path.move(to: CGPoint(x: Double(C.x) + r * cos(r * 0.3 + off), y: Double(C.y) + r * sin(r * 0.3 + off)))
                while r < R + 6 { r += 0.25; path.addLine(to: CGPoint(x: Double(C.x) + r * cos(r * 0.3 + off), y: Double(C.y) + r * sin(r * 0.3 + off))) }
                for (w, col, a) in [(1.8, acc, 0.22), (0.7, gold, 0.35), (0.08, white, 0.9)] {
                    g.addPath(path); g.setLineWidth(CGFloat(w)); g.setStrokeColor(c(col, a)); g.setLineCap(.round); g.strokePath()
                }
                var dlt = (fp - (rp * 0.3 + off)).truncatingRemainder(dividingBy: 2 * .pi)
                if dlt > .pi { dlt -= 2 * .pi }; if dlt < -.pi { dlt += 2 * .pi }
                lv = max(lv, exp(-pow(rp * abs(dlt) / 0.9, 2)))
            }
            glow(g, C, 2.5, white, 0.6)
            return (lv, 0, 0)

        case .battito:
            let u = (ph * 3).truncatingRemainder(dividingBy: 1)
            let pulse = exp(-pow((u - 0.06) / 0.035, 2)) + 0.75 * exp(-pow((u - 0.2) / 0.035, 2))
            g.setFillColor(c(acc, 0.5 * pulse)); g.fill(vis)
            for s in [0.06, 0.2] where u > s {
                let k = (u - s) / 0.8
                guard k < 1 else { continue }
                ring(g, C, k * R * 1.4, 1.6, s < 0.1 ? gold : acc, 0.55 * (1 - k))
            }
            return (min(1, pulse), 0, min(1, pulse))

        case .fuochi:
            var lv = 0.0
            let life = 2.7
            for cy in [cycle - 1, cycle] {
                for i in 0..<14 {
                    let tb = (Double(cy) + (Double(i) + hpRnd(cy, i, 1) * 0.7) / 14) * period
                    let tau = el - tb
                    guard tau >= 0 && tau < life else { continue }
                    let q = CGPoint(x: hpRnd(cy, i, 2) * W, y: (0.15 + 0.7 * hpRnd(cy, i, 3)) * H)
                    let col = [acc, gold, white][Int(hpRnd(cy, i, 4) * 3) % 3]
                    let fade = pow(1 - tau / life, 1.6)
                    if tau < 0.3 { glow(g, q, 3.5, white, 0.9 * (1 - tau / 0.3)) }
                    let near = vis.insetBy(dx: -12, dy: -12).contains(q)
                    if near {
                        for j in 0..<64 {
                            let ang = 2 * .pi * Double(j) / 64 + hpRnd(cy * 14 + i, j, 5) * 0.2
                            let sp = 3 + hpRnd(cy * 14 + i, j, 6) * 5
                            func pos(_ t: Double) -> CGPoint {
                                let d = sp * (1 - exp(-1.6 * t)) / 1.6
                                return CGPoint(x: Double(q.x) + cos(ang) * d, y: Double(q.y) + sin(ang) * d + 0.55 * t * t)
                            }
                            let p1 = pos(tau), p0 = pos(max(0, tau - 0.12))
                            g.setStrokeColor(c(col, fade * 0.8)); g.setLineWidth(0.06)
                            g.move(to: p0); g.addLine(to: p1); g.strokePath()
                            if hpRnd(cy * 14 + i, j, Int(el * 12)) > 0.3 { dot(g, p1, 0.08, c(white, fade)) }   // scintillio
                        }
                    }
                    let rr = 5.5 * (1 - exp(-1.6 * tau)) / 1.6
                    let dd = abs(dist(P, q) - rr)
                    lv = max(lv, dd < 2 ? (1 - dd / 2) * fade : 0, dist(P, q) < 4 && tau < 0.35 ? 1 - tau / 0.35 : 0)
                }
            }
            return (lv, 0, 0)

        case .codice:
            let step = 0.5, cell = 0.32
            var lv = 0.12
            var i = Int(floor(Double(vis.minX) / step))
            while Double(i) * step < Double(vis.maxX) {
                let x = Double(i) * step + step / 2
                let sp = 2.5 + hpRnd(i, 7) * 5.5, len = 2 + hpRnd(i, 8) * 5, off = hpRnd(i, 9) * 60
                let head = (el * sp + off).truncatingRemainder(dividingBy: H + 24) - 12
                let n = Int(len / cell)
                for k in 0..<n {
                    let y = head - Double(k) * cell
                    guard y > Double(vis.minY) - 1 && y < Double(vis.maxY) + 1 else { continue }
                    guard k == 0 || hpRnd(i, k, Int(el * 9) + k) > 0.22 else { continue }    // sfarfallio dei simboli
                    let a = pow(1 - Double(k) / Double(n), 1.3)
                    g.setFillColor(k == 0 ? c(white, 1) : c(k < 3 ? gold : acc, a * 0.9))
                    let s = k == 0 ? 0.24 : 0.18
                    g.fill(CGRect(x: x - s / 2, y: y - s / 2, width: s, height: s))
                }
                if k0(x, px, step) && abs(head - py) < 1.2 { lv = 1 }
                i += 1
            }
            return (lv, 0, 0)

        case .ola:
            let x = -6 + ph * (W + 12)
            func bump(_ gx: Double) -> Double { let u = max(-1, min(1, (gx - x) / 3)); return pow(max(0, cos(u * .pi / 2)), 2) }
            band(g, vis, x - 3, x + 3, [c(acc, 0), c(acc, 0.35), c(acc, 0)], [0, 0.5, 1])
            let bottom = Double(vis.maxY) - 0.6
            var gx = floor(Double(vis.minX) / 0.3) * 0.3
            while gx < Double(vis.maxX) {
                let bmp = bump(gx)
                let h = 0.35 + 3.4 * bmp
                g.setFillColor(c(bmp > 0.4 ? gold : acc, 0.3 + 0.6 * bmp))
                g.fill(CGRect(x: gx + 0.04, y: bottom - h, width: 0.22, height: h))
                if bmp > 0.5 { dot(g, CGPoint(x: gx + 0.15, y: bottom - h - 0.25), 0.1, c(white, bmp)) }
                gx += 0.3
            }
            let j = bump(px)
            return (j, j, 0)

        case .scanner:
            var lv = 0.0
            let fam: [(Double, Double, Double, (Double, Double, Double))] = [(90, 1.6, 2.2, acc), (60, 1.9, -1.7, gold), (-55, 2.3, 1.3, white)]
            let corners = [CGPoint(x: vis.minX, y: vis.minY), CGPoint(x: vis.maxX, y: vis.minY),
                           CGPoint(x: vis.minX, y: vis.maxY), CGPoint(x: vis.maxX, y: vis.maxY)]
            for (deg, spacing, speed, col) in fam {
                let a = deg * .pi / 180, nx = cos(a), ny = sin(a)
                let proj = corners.map { Double($0.x) * nx + Double($0.y) * ny }
                let off = (el * speed).truncatingRemainder(dividingBy: spacing)
                var d = floor((proj.min()! - off) / spacing) * spacing + off
                while d <= proj.max()! {
                    let p0 = CGPoint(x: nx * d - ny * 200, y: ny * d + nx * 200), p1 = CGPoint(x: nx * d + ny * 200, y: ny * d - nx * 200)
                    g.setStrokeColor(c(col, 0.09)); g.setLineWidth(0.4); g.move(to: p0); g.addLine(to: p1); g.strokePath()
                    g.setStrokeColor(c(col, 0.6)); g.setLineWidth(0.04); g.move(to: p0); g.addLine(to: p1); g.strokePath()
                    d += spacing
                }
                let pd = (px * nx + py * ny - off).truncatingRemainder(dividingBy: spacing)
                let near = min(abs(pd), spacing - abs(pd))
                lv += 0.45 * exp(-pow(near / 0.3, 2))
            }
            return (min(1, lv), 0, 0)

        case .aurora:
            var lv = 0.0
            for k in 0..<4 {
                let amp = H * (0.08 + 0.14 * hpRnd(k, 1)), f = 0.10 + hpRnd(k, 2) * 0.18
                let w = 0.35 + hpRnd(k, 3) * 0.55, phs = hpRnd(k, 4) * 2 * .pi, yc = H * (0.25 + 0.5 * hpRnd(k, 5))
                func y(_ x: Double) -> Double { return yc + amp * sin(f * x + w * el + phs) + amp * 0.35 * sin(2.3 * f * x - 1.3 * w * el) }
                let path = CGMutablePath()
                var x = Double(vis.minX) - 1
                path.move(to: CGPoint(x: x, y: y(x)))
                while x < Double(vis.maxX) + 1 { x += 0.2; path.addLine(to: CGPoint(x: x, y: y(x))) }
                let col = k % 2 == 0 ? acc : gold
                for (lw, cc, a) in [(3.4, col, 0.10), (1.7, col, 0.14), (0.6, white, 0.22), (0.07, white, 0.6)] {
                    g.addPath(path); g.setLineWidth(CGFloat(lw)); g.setStrokeColor(c(cc, a)); g.setLineCap(.round); g.strokePath()
                }
                lv = max(lv, exp(-pow((py - y(px)) / 1.2, 2)))
            }
            return (lv, 0, 0)
        }
    }

    // MARK: foto dei lavori

    private func photo(_ i: Int) -> NSImage? {
        guard let ph = photos else { return nil }
        if let im = photoCache[i] { return im }
        guard FotoLoop.have(ph.set, i), let im = NSImage(contentsOf: FotoLoop.file(ph.set, i)) else { return nil }
        if photoCache.count > 3 { photoCache = [:] }
        photoCache[i] = im
        return im
    }

    /// Foto intera nello schermo (niente tagli: sono foto di architettura), con un lento avvicinamento.
    private func drawPhoto(_ im: NSImage, in b: NSRect, zoom: CGFloat) {
        guard im.size.width > 0, im.size.height > 0 else { return }
        let k = min(b.width / im.size.width, b.height / im.size.height) * zoom
        let w = im.size.width * k, h = im.size.height * k
        NSGraphicsContext.current?.imageInterpolation = .high
        im.draw(in: NSRect(x: b.midX - w / 2, y: b.midY - h / 2, width: w, height: h), from: .zero, operation: .sourceOver, fraction: 1)
    }

    /// Ordine delle foto per un giro: rimescolato a ogni cambio, uguale su tutti i Mac. Lo schermo `slot` prende
    /// la foto al suo posto nell'ordine, quindi in ogni momento schermi diversi hanno foto diverse.
    private var permCache: [Int: [Int]] = [:]
    private func photoIndex(_ s: Int, _ n: Int) -> Int {
        if permCache[s] == nil {
            var p = Array(0..<n)
            if n > 1 { for i in stride(from: n - 1, to: 0, by: -1) { p.swapAt(i, Int(hpRnd(s, i, 999) * Double(i + 1)) % (i + 1)) } }
            if permCache.count > 3 { permCache = [:] }
            permCache[s] = p
        }
        let p = permCache[s] ?? [0]
        return p[(((slot % n) + n) % n) % p.count]
    }

    private func drawPhotos(_ b: NSRect, _ g: CGContext, _ el: Double) {
        guard let ph = photos, ph.count > 0, el >= 0 else { drawLogo(b, level: 0, jump: 0, beat: 0); return }
        let s = Int(floor(el / FotoLoop.slide))
        let tau = el - Double(s) * FotoLoop.slide
        let prev = photoIndex(s - 1, ph.count), cur = photoIndex(s, ph.count)
        let zoomCur = CGFloat(1 + 0.035 * tau / FotoLoop.slide)
        // il fronte attraversa la pianta: a sinistra del fronte c'è già la foto nuova
        let k = Double(b.width) / span
        let xFront = -6 + (tau / FotoLoop.sweep) * (W + 12)
        let sx = CGFloat(Double(b.midX) + (xFront - Double(P.x)) * k)
        var lv = 0.0
        if s > 0 && sx < b.maxX + b.width * 0.6 {
            if let old = photo(prev) { drawPhoto(old, in: b, zoom: 1.035) }
            if sx > b.minX {
                NSGraphicsContext.saveGraphicsState()
                NSBezierPath(rect: NSRect(x: b.minX, y: b.minY, width: min(b.width, sx - b.minX), height: b.height)).addClip()
                NSColor.black.setFill(); NSBezierPath.fill(b)
                if let im = photo(cur) { drawPhoto(im, in: b, zoom: zoomCur) }
                NSGraphicsContext.restoreGraphicsState()
            }
            // la luce del fronte
            let bw = b.width * 0.35
            if let gr = NSGradient(colors: [NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 0),
                                            NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 0.6)]) {
                gr.draw(in: NSRect(x: sx - bw, y: b.minY, width: bw, height: b.height), angle: 0)
            }
            NSColor(white: 1, alpha: 0.95).setFill()
            NSBezierPath.fill(NSRect(x: sx - 1.5, y: b.minY, width: 3, height: b.height))
            lv = max(0, 1 - abs(Double(sx - b.midX)) / Double(b.width))
        } else if let im = photo(cur) {
            drawPhoto(im, in: b, zoom: zoomCur)
        } else {
            drawLogo(b, level: 0, jump: 0, beat: 0)     // foto non ancora arrivata su questo Mac
            return
        }
        // logo piccolo in basso a destra, si accende al passaggio del fronte
        if let l = logo, l.size.width > 0 {
            let h = b.height * 0.045, w = l.size.width * h / l.size.height
            let q = Int((lv * 20).rounded())
            let col = NSColor(white: 1, alpha: 0.85).blended(withFraction: CGFloat(q) / 20,
                                                              of: NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 1)) ?? .white
            tinted(l, 100 + q, col).draw(in: NSRect(x: b.maxX - w - b.height * 0.04, y: b.minY + b.height * 0.04, width: w, height: h))
        }
    }

    // MARK: - Modalità a tema (disegnate in coordinate di schermo, posizioni sempre dalla pianta)

    private var kpx: CGFloat { return bounds.width / CGFloat(span) }
    private func sx(_ gx: Double) -> CGFloat { return bounds.midX + CGFloat(gx - Double(P.x)) * kpx }
    private func sy(_ gy: Double) -> CGFloat { return bounds.midY - CGFloat(gy - Double(P.y)) * kpx }
    private func ns(_ r: Double, _ g: Double, _ b: Double, _ a: Double) -> NSColor {
        return NSColor(srgbRed: CGFloat(r), green: CGFloat(g), blue: CGFloat(b), alpha: CGFloat(max(0, min(1, a))))
    }
    private func softDot(_ g: CGContext, _ p: CGPoint, _ r: CGFloat, _ rgb: (Double, Double, Double), _ a: Double, edge: Bool = false) {
        let cols = edge ? [c(rgb, a * 0.75), c(rgb, a), c(rgb, 0)] : [c(rgb, a), c(rgb, a * 0.35), c(rgb, 0)]
        guard let gr = grad(cols, edge ? [0, 0.82, 1] : [0, 0.4, 1]) else { return }
        g.drawRadialGradient(gr, startCenter: p, startRadius: 0, endCenter: p, endRadius: r, options: [])
    }

    /// Logo ricolorato a piacere, con tremolio (Halloween) e sdoppiamento dei colori.
    private func themedLogo(_ b: NSRect, _ col: NSColor, alpha: CGFloat, split: CGFloat = 0, key: Int) {
        guard alpha > 0.01 else { return }
        let draw: (NSColor, CGFloat, Int) -> Void = { cc, dx, kk in
            if let l = self.logo, l.size.width > 0 {
                let k = min(b.width * 0.42 / l.size.width, b.height * 0.22 / l.size.height)
                let sz = NSSize(width: l.size.width * k, height: l.size.height * k)
                self.tinted(l, kk, cc).draw(in: NSRect(x: b.midX - sz.width / 2 + dx, y: b.midY - sz.height / 2, width: sz.width, height: sz.height),
                                            from: .zero, operation: .sourceOver, fraction: alpha)
            }
        }
        if split > 0 {
            draw(ns(0, 1, 1, 1), -split, key + 1); draw(ns(1, 0, 0.1, 1), split, key + 2)
        }
        draw(col, 0, key)
    }

    // MARK: Matrix

    private static let glyphChars = Array("ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789Z:.=*+-<>¦")
    private var glyphs: [Int: [CGImage]] = [:]     // chiave: dimensione in px × 10 + colore

    private func glyphSet(_ px: Int, _ tone: Int) -> [CGImage] {
        let key = px * 10 + tone
        if let g = glyphs[key] { return g }
        let col: NSColor = tone == 0 ? ns(0.86, 1, 0.9, 1) : (tone == 1 ? ns(0.36, 1, 0.48, 1) : ns(0.0, 0.78, 0.27, 1))
        let font = NSFont(name: "HiraginoSans-W3", size: CGFloat(px) * 0.82) ?? NSFont.monospacedDigitSystemFont(ofSize: CGFloat(px) * 0.82, weight: .regular)
        var out: [CGImage] = []
        for ch in LoopView.glyphChars {
            let img = NSImage(size: NSSize(width: px, height: px))
            img.lockFocus()
            let t = NSAffineTransform(); t.translateX(by: CGFloat(px), yBy: 0); t.scaleX(by: -1, yBy: 1); t.concat()   // specchiati, come nel film
            let s = NSAttributedString(string: String(ch), attributes: [.font: font, .foregroundColor: col])
            let sz = s.size()
            s.draw(at: NSPoint(x: (CGFloat(px) - sz.width) / 2, y: (CGFloat(px) - sz.height) / 2))
            img.unlockFocus()
            if let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) { out.append(cg) }
        }
        glyphs[key] = out
        return out
    }

    private func drawMatrix(_ b: NSRect, _ g: CGContext, _ el: Double) {
        g.setFillColor(.black); g.fill(b)
        var lv = 0.0
        for layer in 0..<2 {
            let cell = layer == 0 ? 0.09 : 0.14, spm = layer == 0 ? 0.55 : 1.0, la = layer == 0 ? 0.4 : 1.0
            let px = max(8, Int((CGFloat(cell) * kpx).rounded()))
            let sets = [glyphSet(px, 0), glyphSet(px, 1), glyphSet(px, 2)]
            guard !sets[2].isEmpty else { continue }
            let n = sets[2].count
            var i = Int(floor((Double(P.x) - span / 2) / cell)) - 1
            let iEnd = Int(ceil((Double(P.x) + span / 2) / cell)) + 1
            while i <= iEnd {
              let x = sx(Double(i) * cell)
              for stream in 0..<3 {
                let s = layer * 100_000 + stream * 10
                let sp = (2.5 + hpRnd(i, s + 1) * 5) * spm, len = 12 + Int(hpRnd(i, s + 2) * 30), off = hpRnd(i, s + 3) * 80
                let wrap = 5.0 + Double(len) * cell
                let head = Double(P.y) - 2.5 + (el * sp + off).truncatingRemainder(dividingBy: wrap)
                let headRow = Int(floor(head / cell))
                for kk in 0..<len {
                    let row = headRow - kk
                    let gy = Double(row) * cell
                    let y = sy(gy)
                    guard y > b.minY - CGFloat(px) && y < b.maxY + CGFloat(px) else { continue }
                    let gi = Int(hpRnd(i, row, Int(el * (kk == 0 ? 12 : 1.5)) + s) * Double(n)) % n
                    let tone = kk == 0 ? 0 : (kk < 3 ? 1 : 2)
                    let a = kk == 0 ? 1 : pow(1 - Double(kk) / Double(len), 1.2)
                    g.setAlpha(CGFloat(a * la))
                    g.draw(sets[tone][gi], in: CGRect(x: x, y: y, width: CGFloat(px), height: CGFloat(px)))
                }
                if layer == 1 && abs(Double(i) * cell - Double(P.x)) < 0.4 && abs(head - Double(P.y)) < 0.3 { lv = 1 }
              }
              i += 1
            }
        }
        g.setAlpha(1)
        themedLogo(b, ns(0.75, 1, 0.8, 1).blended(withFraction: CGFloat(lv), of: ns(0.3, 1, 0.45, 1)) ?? .green,
                   alpha: CGFloat(0.55 + 0.45 * lv), key: 300 + Int(lv * 10))
    }

    // MARK: Halloween

    private func drawHalloween(_ b: NSRect, _ g: CGContext, _ el: Double) {
        let cycle = Int(floor(el / period))
        // fondo: buio con un rosso che respira
        g.setFillColor(c((0.02, 0, 0.01), 1)); g.fill(b)
        let breath = 0.5 + 0.5 * sin(el * 2 * .pi * 0.35)
        if let gr = grad([c((0.35, 0, 0.02), 0.28 + 0.12 * breath), c((0, 0, 0), 0)], [0, 1]) {
            g.drawRadialGradient(gr, startCenter: CGPoint(x: b.midX, y: b.midY), startRadius: 0,
                                 endCenter: CGPoint(x: b.midX, y: b.midY), endRadius: max(b.width, b.height) * 0.75, options: [])
        }
        // fulmini: stesso istante su tutti i Mac
        var flash = 0.0, boltX = -1000.0, boltSeed = 0
        for cy in [cycle - 1, cycle] where hpRnd(cy, 1, 77) < 0.7 {
            let tl = (Double(cy) + 0.1 + hpRnd(cy, 2, 77) * 0.7) * period
            let tau = el - tl
            guard tau > -0.01 && tau < 1.6 else { continue }
            let f = exp(-pow(tau / 0.05, 2)) + 0.75 * exp(-pow((tau - 0.2) / 0.06, 2)) + (tau > 0.2 ? 0.25 * exp(-(tau - 0.2) / 0.35) : 0)
            if f > flash { flash = f; boltX = hpRnd(cy, 3, 77) * W; boltSeed = cy }
        }
        // nebbia che scorre lenta sulla pianta
        var j = Int(floor((Double(P.x) - span / 2 - 5) / 2.2))
        while Double(j) * 2.2 < Double(P.x) + span / 2 + 5 {
            for layer in 0..<2 {
                let gx = Double(j) * 2.2 + hpRnd(j, layer, 5) * 1.5 + sin(el * 0.12 + hpRnd(j, layer, 6) * 6) * 1.4
                let gy = H * (0.2 + 0.7 * hpRnd(j, layer, 7)) + sin(el * 0.2 + Double(j)) * 0.6
                let r = (2.2 + 2 * hpRnd(j, layer, 8)) * Double(kpx)
                softDot(g, CGPoint(x: sx(gx), y: sy(gy)), CGFloat(r), (0.45, 0.5, 0.46), 0.07 + 0.25 * flash)
            }
            j += 1
        }
        // occhi nel buio
        for slot in 0..<16 {
            let cy = Int(floor((el + Double(slot) * 0.43) / 4.2))
            let t0e = Double(cy) * 4.2 - Double(slot) * 0.43
            let tau = el - t0e
            let gx = hpRnd(cy, slot, 11) * W, gy = H * (0.15 + 0.7 * hpRnd(cy, slot, 12))
            guard abs(gx - Double(P.x)) < span, hpRnd(cy, slot, 13) < 0.55 else { continue }
            let vis = smooth(0.2, 0.9, tau) * (1 - smooth(3.0, 3.8, tau))
            let blink = abs(tau - 2.0) < 0.09 ? 0.1 : 1.0
            guard vis > 0.01 else { continue }
            let ctr = CGPoint(x: sx(gx), y: sy(gy))
            let e = CGFloat(0.07) * kpx, gap = CGFloat(0.13) * kpx
            for side in [-1.0, 1.0] {
                let p = CGPoint(x: ctr.x + CGFloat(side) * gap, y: ctr.y)
                softDot(g, p, e * 3.2, (0.9, 0.05, 0.02), 0.35 * vis)
                g.saveGState()
                g.translateBy(x: p.x, y: p.y); g.rotate(by: CGFloat(side) * -0.25); g.scaleBy(x: 1, y: CGFloat(0.55 * blink))
                g.setFillColor(c((1, 0.25, 0.05), vis)); g.fillEllipse(in: CGRect(x: -e, y: -e, width: 2 * e, height: 2 * e))
                g.setFillColor(c((0, 0, 0), vis)); g.fillEllipse(in: CGRect(x: -e * 0.2, y: -e * 0.9, width: e * 0.4, height: e * 1.8))
                g.restoreGState()
            }
        }
        // pipistrelli che attraversano lo studio
        for k in 0..<6 {
            let tb = (Double(cycle) + hpRnd(cycle, k, 21)) * period
            for (cyc, start) in [(cycle, tb), (cycle - 1, (Double(cycle - 1) + hpRnd(cycle - 1, k, 21)) * period)] {
                let tau = el - start
                let speed = 4 + hpRnd(cyc, k, 22) * 5
                let gx = -3 + tau * speed, gy = H * (0.1 + 0.8 * hpRnd(cyc, k, 23)) + sin(tau * 3 + Double(k)) * 0.5
                guard tau > 0, gx < W + 3, abs(gx - Double(P.x)) < span else { continue }
                let flap = sin(tau * 22 + Double(k))
                drawBat(g, CGPoint(x: sx(gx), y: sy(gy)), size: CGFloat(0.35 + 0.25 * hpRnd(cyc, k, 24)) * kpx, flap: CGFloat(flap))
            }
        }
        // sangue che cola dal bordo alto
        var d = Int(floor((Double(P.x) - span / 2) / 0.33))
        while Double(d) * 0.33 < Double(P.x) + span / 2 {
            if hpRnd(d, 31) < 0.45 {
                let x = sx(Double(d) * 0.33 + hpRnd(d, 32) * 0.2)
                let w = CGFloat(0.05 + 0.06 * hpRnd(d, 33)) * kpx
                let speed = 0.015 + 0.03 * hpRnd(d, 34)
                let u = (el * speed + hpRnd(d, 35)).truncatingRemainder(dividingBy: 1)
                let len = CGFloat(u) * b.height * CGFloat(0.12 + 0.28 * hpRnd(d, 36))
                let top = b.maxY
                let path = CGMutablePath()
                path.addRect(CGRect(x: x - w / 2, y: top - len, width: w, height: len))
                path.addEllipse(in: CGRect(x: x - w * 0.75, y: top - len - w * 0.9, width: w * 1.5, height: w * 1.7))
                g.addPath(path)
                g.setFillColor(c((0.42, 0, 0.02), 0.95)); g.fillPath()
                g.setFillColor(c((1, 0.5, 0.5), 0.25)); g.fill(CGRect(x: x - w * 0.25, y: top - len, width: w * 0.15, height: len))
            }
            d += 1
        }
        // lampo e saetta
        if flash > 0.01 {
            g.setFillColor(c((0.75, 0.82, 1), min(0.75, 0.6 * flash))); g.fill(b)
            if abs(boltX - Double(P.x)) < span {
                let path = CGMutablePath()
                var x = sx(boltX), y = b.maxY
                path.move(to: CGPoint(x: x, y: y))
                var s = 0
                while y > b.minY {
                    y -= b.height * CGFloat(0.04 + 0.05 * hpRnd(boltSeed, s, 41))
                    x += b.width * CGFloat(hpRnd(boltSeed, s, 42) - 0.5) * 0.08
                    path.addLine(to: CGPoint(x: x, y: y)); s += 1
                }
                for (w, a) in [(18.0, 0.12), (6.0, 0.35), (2.0, 1.0)] {
                    g.addPath(path); g.setLineWidth(CGFloat(w)); g.setStrokeColor(c((0.9, 0.95, 1), a * min(1, flash))); g.setLineJoin(.round); g.strokePath()
                }
            }
        }
        // logo rosso sangue, neon che sfarfalla
        let n = hpRnd(Int(el * 18), 51)
        var alpha: CGFloat = n < 0.06 ? 0.1 : (n < 0.12 ? 0.5 : 0.92)
        if flash > 0.3 { alpha = 1 }
        themedLogo(b, ns(0.75, 0.02, 0.04, 1), alpha: alpha, split: flash > 0.2 || n < 0.03 ? b.width * 0.006 : 0, key: 400)
    }

    private func drawBat(_ g: CGContext, _ p: CGPoint, size s: CGFloat, flap: CGFloat) {
        let w = s, up = flap * s * 0.45
        let path = CGMutablePath()
        path.move(to: CGPoint(x: p.x, y: p.y))
        path.addCurve(to: CGPoint(x: p.x - w, y: p.y + up), control1: CGPoint(x: p.x - w * 0.3, y: p.y + s * 0.25), control2: CGPoint(x: p.x - w * 0.7, y: p.y + up + s * 0.2))
        path.addCurve(to: CGPoint(x: p.x - w * 0.15, y: p.y - s * 0.12), control1: CGPoint(x: p.x - w * 0.75, y: p.y + up - s * 0.25), control2: CGPoint(x: p.x - w * 0.45, y: p.y - s * 0.05))
        path.addLine(to: CGPoint(x: p.x, y: p.y - s * 0.2))
        path.addLine(to: CGPoint(x: p.x + w * 0.15, y: p.y - s * 0.12))
        path.addCurve(to: CGPoint(x: p.x + w, y: p.y + up), control1: CGPoint(x: p.x + w * 0.45, y: p.y - s * 0.05), control2: CGPoint(x: p.x + w * 0.75, y: p.y + up - s * 0.25))
        path.addCurve(to: CGPoint(x: p.x, y: p.y), control1: CGPoint(x: p.x + w * 0.7, y: p.y + up + s * 0.2), control2: CGPoint(x: p.x + w * 0.3, y: p.y + s * 0.25))
        g.addPath(path)
        g.setFillColor(c((0.01, 0, 0), 1)); g.fillPath()
        g.addPath(path); g.setStrokeColor(c((0.5, 0.05, 0.05), 0.6)); g.setLineWidth(1); g.strokePath()
    }

    // MARK: Natale

    private func drawNatale(_ b: NSRect, _ g: CGContext, _ el: Double) {
        if let gr = grad([c((0.07, 0.09, 0.2), 1), c((0.01, 0.02, 0.07), 1)], [0, 1]) {
            g.drawLinearGradient(gr, start: CGPoint(x: 0, y: b.minY), end: CGPoint(x: 0, y: b.maxY), options: [])
        }
        let warm: [(Double, Double, Double)] = [(1, 0.82, 0.55), (1, 0.25, 0.18), (0.3, 0.9, 0.45), (1, 0.7, 0.2), (0.55, 0.7, 1)]
        // luci sfocate sullo sfondo (bokeh)
        g.setBlendMode(.plusLighter)
        var i = Int(floor((Double(P.x) - span / 2 - 2) / 1.3))
        while Double(i) * 1.3 < Double(P.x) + span / 2 + 2 {
            for layer in 0..<2 {
                let gx = Double(i) * 1.3 + hpRnd(i, layer, 61) * 1.3 + sin(el * 0.1 + Double(i)) * 0.2
                let gy = H * hpRnd(i, layer, 62)
                let r = CGFloat(0.35 + 0.8 * hpRnd(i, layer, 63)) * kpx
                let tw = 0.6 + 0.4 * sin(el * (0.6 + hpRnd(i, layer, 64)) + hpRnd(i, layer, 65) * 6)
                softDot(g, CGPoint(x: sx(gx), y: sy(gy)), r, warm[Int(hpRnd(i, layer, 66) * 5) % 5], 0.16 * tw, edge: true)
            }
            i += 1
        }
        g.setBlendMode(.normal)
        // ghirlanda di lucine in alto, catenaria tra ganci ogni 2,4 m; la luce corre lungo tutto lo studio
        let top = b.maxY - b.height * 0.05, sag = b.height * 0.09
        var h = Int(floor((Double(P.x) - span / 2) / 2.4)) - 1
        while Double(h) * 2.4 < Double(P.x) + span / 2 + 2.4 {
            let x0 = Double(h) * 2.4, x1 = x0 + 2.4
            func yAt(_ gx: Double) -> CGFloat { let u = (gx - x0) / 2.4 * 2 - 1; return top - sag * CGFloat(1 - u * u) }
            let wire = CGMutablePath()
            wire.move(to: CGPoint(x: sx(x0), y: yAt(x0)))
            var gx = x0
            while gx < x1 { gx += 0.1; wire.addLine(to: CGPoint(x: sx(gx), y: yAt(min(gx, x1)))) }
            g.addPath(wire); g.setStrokeColor(c((0.05, 0.18, 0.08), 1)); g.setLineWidth(2); g.strokePath()
            // palline appese ad alcuni ganci, che dondolano
            if hpRnd(h, 71) < 0.65 {
                let len = b.height * CGFloat(0.08 + 0.14 * hpRnd(h, 72))
                let ang = 0.07 * sin(el * 1.3 + hpRnd(h, 73) * 6)
                let hook = CGPoint(x: sx(x0), y: top)
                let ctr = CGPoint(x: hook.x + CGFloat(sin(ang)) * len, y: hook.y - CGFloat(cos(ang)) * len)
                g.setStrokeColor(c((0.8, 0.7, 0.4), 0.8)); g.setLineWidth(1)
                g.move(to: hook); g.addLine(to: ctr); g.strokePath()
                drawBauble(g, ctr, r: CGFloat(0.16 + 0.12 * hpRnd(h, 74)) * kpx, kind: Int(hpRnd(h, 75) * 4))
            }
            var k = 0
            var bx = x0 + 0.15
            while bx < x1 {
                let col = warm[(((h * 8 + k) % 4) + 4) % 4]
                let on = 0.45 + 0.55 * max(0, sin(2 * .pi * (bx / 3.0 - el * 0.5)))
                let p = CGPoint(x: sx(bx), y: yAt(bx) - 6)
                g.setBlendMode(.plusLighter)
                softDot(g, p, CGFloat(0.16) * kpx, col, 0.55 * on)
                g.setBlendMode(.normal)
                g.setFillColor(c(col, 0.6 + 0.4 * on))
                g.fillEllipse(in: CGRect(x: p.x - 3.5, y: p.y - 6, width: 7, height: 10))
                bx += 0.3; k += 1
            }
            h += 1
        }
        // neve su tre profondità
        for (layer, (step, r, sp, a)) in [(0.05, 0.012, 0.35, 0.5), (0.11, 0.025, 0.65, 0.75), (0.32, 0.055, 1.15, 0.85)].enumerated() {
            var col = Int(floor((Double(P.x) - span / 2 - 0.5) / step))
            while Double(col) * step < Double(P.x) + span / 2 + 0.5 {
                for f in 0..<2 {
                    let s = layer * 1000 + f
                    let speed = sp * (0.8 + 0.4 * hpRnd(col, s, 81))
                    let gy = (el * speed + hpRnd(col, s, 82) * (H + 6)).truncatingRemainder(dividingBy: H + 6) - 3
                    let gx = Double(col) * step + hpRnd(col, s, 83) * step + sin(el * (0.6 + hpRnd(col, s, 84)) + Double(col)) * 0.18
                    let p = CGPoint(x: sx(gx), y: sy(gy))
                    guard b.insetBy(dx: -20, dy: -20).contains(p) else { continue }
                    let rr = max(1.2, CGFloat(r) * kpx)
                    if layer == 2 { softDot(g, p, rr * 1.8, (1, 1, 1), a * 0.6) }
                    else { g.setFillColor(c((1, 1, 1), a)); g.fillEllipse(in: CGRect(x: p.x - rr, y: p.y - rr, width: 2 * rr, height: 2 * rr)) }
                }
                col += 1
            }
        }
        // neve posata in basso, con qualche scintilla
        if let gr = grad([c((0.92, 0.95, 1), 0.95), c((0.92, 0.95, 1), 0)], [0, 1]) {
            g.drawLinearGradient(gr, start: CGPoint(x: 0, y: b.minY), end: CGPoint(x: 0, y: b.minY + b.height * 0.07), options: [])
        }
        for s in 0..<24 {
            let gx = Double(P.x) - span / 2 + hpRnd(s, 91) * span
            let tw = max(0, sin(el * 3 + hpRnd(s, 92) * 20))
            softDot(g, CGPoint(x: sx(gx), y: b.minY + b.height * CGFloat(0.01 + 0.04 * hpRnd(s, 93))), 4, (1, 1, 1), tw)
        }
        themedLogo(b, ns(1, 0.93, 0.8, 1), alpha: 0.95, key: 500)
    }

    private func drawBauble(_ g: CGContext, _ p: CGPoint, r: CGFloat, kind: Int) {
        let base: [(Double, Double, Double)] = [(0.75, 0.05, 0.08), (0.85, 0.62, 0.15), (0.75, 0.78, 0.82), (0.05, 0.4, 0.2)]
        let col = base[kind % 4]
        let hi = CGPoint(x: p.x - r * 0.35, y: p.y + r * 0.35)
        if let gr = grad([c((min(1, col.0 + 0.45), min(1, col.1 + 0.45), min(1, col.2 + 0.45)), 1), c(col, 1), c((col.0 * 0.25, col.1 * 0.25, col.2 * 0.25), 1)], [0, 0.45, 1]) {
            g.saveGState()
            g.addEllipse(in: CGRect(x: p.x - r, y: p.y - r, width: 2 * r, height: 2 * r)); g.clip()
            g.drawRadialGradient(gr, startCenter: hi, startRadius: 0, endCenter: p, endRadius: r * 1.05, options: [.drawsAfterEndLocation])
            g.restoreGState()
        }
        g.setFillColor(c((1, 1, 1), 0.8))
        g.fillEllipse(in: CGRect(x: hi.x - r * 0.18, y: hi.y - r * 0.1, width: r * 0.32, height: r * 0.2))
        g.setFillColor(c((0.85, 0.72, 0.4), 1))
        g.fill(CGRect(x: p.x - r * 0.18, y: p.y + r * 0.92, width: r * 0.36, height: r * 0.22))
    }

    private func k0(_ x: Double, _ px: Double, _ step: Double) -> Bool { return abs(x - px) < step * 0.75 }

    /// Logo monocromatico ricolorato (bianco su nero, vermiglio quando passa la luce). Cache per livelli.
    private func tinted(_ img: NSImage, _ lv: Int, _ col: NSColor) -> NSImage {
        if let t = tintCache[lv] { return t }
        let out = NSImage(size: img.size)
        out.lockFocus()
        img.draw(in: NSRect(origin: .zero, size: img.size))
        col.set()
        NSRect(origin: .zero, size: img.size).fill(using: .sourceAtop)
        out.unlockFocus()
        tintCache[lv] = out
        return out
    }

    private func drawLogo(_ b: NSRect, level: Double, jump: Double, beat: Double) {
        let accN = NSColor(srgbRed: 0.847, green: 0.353, blue: 0.188, alpha: 1)
        let white = NSColor(white: 1, alpha: 0.88)
        let q = Int((max(0, min(1, level)) * 20).rounded())
        let col = q > 0 ? (white.blended(withFraction: CGFloat(q) / 20, of: accN) ?? white) : white
        let scale = CGFloat(1 + 0.10 * beat + 0.04 * level)
        let lift = CGFloat(jump) * b.height * 0.16
        if let l = logo, l.size.width > 0 {
            let maxW = b.width * 0.42 * scale, maxH = b.height * 0.22 * scale
            let k = min(maxW / l.size.width, maxH / l.size.height)
            let sz = NSSize(width: l.size.width * k, height: l.size.height * k)
            tinted(l, q, col).draw(in: NSRect(x: b.midX - sz.width / 2, y: b.midY - sz.height / 2 + lift, width: sz.width, height: sz.height))
        } else {
            let t = NSAttributedString(string: "Hyper+", attributes: [.font: NSFont.systemFont(ofSize: b.height * 0.12 * scale, weight: .semibold), .foregroundColor: col])
            let sz = t.size()
            t.draw(at: NSPoint(x: b.midX - sz.width / 2, y: b.midY - sz.height / 2 + lift))
        }
    }
}

// MARK: - Pianta dello studio (editor)

final class PiantaWindow: NSObject, NSWindowDelegate {
    static let shared = PiantaWindow()
    private var panel: NSPanel?
    private var plan: PlanView?

    func show() {
        if panel == nil { build() }
        plan?.reload()
        NSApp.activate(ignoringOtherApps: true)
        panel?.makeKeyAndOrderFront(nil)
    }

    private var waveBoxes: [NSButton] = []
    private var inaugBoxes: [NSButton] = []

    private func label(_ t: String, _ x: CGFloat, _ y: CGFloat, _ w: CGFloat) -> NSTextField {
        let l = NSTextField(labelWithString: t)
        l.font = Style.font(11, medium: true)
        l.textColor = Style.ink
        l.frame = NSRect(x: x, y: y, width: w, height: 18)
        l.autoresizingMask = [.maxYMargin]
        return l
    }

    private func build() {
        let r = NSRect(x: 0, y: 0, width: 1100, height: 590)
        let p = NSPanel(contentRect: r, styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
        p.title = "Pianta dello studio"
        p.isReleasedWhenClosed = false
        p.hidesOnDeactivate = false
        p.minSize = NSSize(width: 1000, height: 530)
        p.delegate = self
        Style.dress(p)
        let v = FlatPaperView(frame: r)
        let head = NSTextField(labelWithString: "")
        head.attributedStringValue = Style.title("Pianta dello studio", size: 32)
        head.frame = NSRect(x: 16, y: r.height - 62, width: 500, height: 42)
        head.autoresizingMask = [.minYMargin]
        v.addSubview(head)
        let note = NSTextField(wrappingLabelWithString: "Trascina i computer nella loro posizione (per un Mac collegato a una TV, dove sta la TV): la pianta è la stessa su tutti i Mac. Tasto destro su un computer per la sua zona. Riporta un nome nella striscia in basso per toglierlo.")
        note.font = Style.font(12.5)
        note.textColor = Style.muted
        note.frame = NSRect(x: 16, y: r.height - 100, width: r.width - 36, height: 34)
        note.autoresizingMask = [.width, .minYMargin]
        v.addSubview(note)
        let pv = PlanView(frame: NSRect(x: 18, y: 124, width: r.width - 36, height: r.height - 232))
        pv.autoresizingMask = [.width, .height]
        v.addSubview(pv)
        plan = pv

        // riga 1: onda dei messaggi a «Tutti», per zona (vale per tutto lo studio) + interruttore di questo Mac
        v.addSubview(label("Onda dei messaggi a «Tutti» in:", 18, 92, 210))
        var x: CGFloat = 230
        let wz = Pianta.waveZones
        waveBoxes = Pianta.Zona.allCases.map { z in
            let b = NSButton(checkboxWithTitle: z.title, target: self, action: #selector(zonesChanged))
            b.state = wz.contains(z) ? .on : .off
            b.identifier = NSUserInterfaceItemIdentifier("onda." + z.rawValue)
            b.font = Style.font(12); b.sizeToFit()
            b.frame = NSRect(x: x, y: 90, width: b.frame.width + 2, height: 22); b.autoresizingMask = [.maxYMargin]
            x += b.frame.width + 12
            v.addSubview(b)
            return b
        }
        let toggle = NSButton(checkboxWithTitle: "Su questo Mac", target: self, action: #selector(toggleWave(_:)))
        toggle.state = Onda.enabled ? .on : .off
        toggle.toolTip = "Spegne l'onda solo su questo computer, qualunque sia la sua zona"
        toggle.font = Style.font(12)
        toggle.frame = NSRect(x: x + 14, y: 90, width: 124, height: 22); toggle.autoresizingMask = [.maxYMargin]
        v.addSubview(toggle)
        let test = PaperButton("Prova l'onda", target: self, action: #selector(testWave))
        test.frame = NSRect(x: r.width - 126, y: 87, width: 108, height: 28)
        test.autoresizingMask = [.minXMargin, .maxYMargin]
        v.addSubview(test)

        // riga 2: inaugurazione — effetto, zone, anteprima, avvio e stop su tutti
        v.addSubview(label("Inaugurazione:", 18, 54, 110))
        let modes = NSPopUpButton(frame: NSRect(x: 108, y: 49, width: 170, height: 28), pullsDown: false)
        Style.flat(modes)
        for m in LoopMode.allCases { modes.addItem(withTitle: m.title); modes.lastItem?.representedObject = m.rawValue }
        modes.autoresizingMask = [.maxYMargin]
        v.addSubview(modes)
        modePopup = modes
        v.addSubview(label("in:", 284, 54, 24))
        x = 308
        let iz = Pianta.inaugZones
        inaugBoxes = Pianta.Zona.allCases.map { z in
            let b = NSButton(checkboxWithTitle: z.title, target: self, action: #selector(zonesChanged))
            b.state = iz.contains(z) ? .on : .off
            b.identifier = NSUserInterfaceItemIdentifier("inaug." + z.rawValue)
            b.font = Style.font(12); b.sizeToFit()
            b.frame = NSRect(x: x, y: 52, width: b.frame.width + 2, height: 22); b.autoresizingMask = [.maxYMargin]
            x += b.frame.width + 12
            v.addSubview(b)
            return b
        }
        let prev = PaperButton("Anteprima", target: self, action: #selector(previewLoop))
        prev.frame = NSRect(x: r.width - 288, y: 49, width: 84, height: 28)
        prev.autoresizingMask = [.minXMargin, .maxYMargin]
        prev.toolTip = "Solo su questo Mac, a schermo intero. Esc o un clic per uscire."
        v.addSubview(prev)
        let go = PaperButton("Avvia su tutti", target: self, action: #selector(startLoopAll), primary: true)
        go.frame = NSRect(x: r.width - 196, y: 49, width: 104, height: 28)
        go.autoresizingMask = [.minXMargin, .maxYMargin]
        go.toolTip = "Parte a schermo intero su tutti i Mac delle zone scelte. Esc chiude su un Mac, «Ferma» su tutti."
        v.addSubview(go)
        let stop = PaperButton("Ferma", target: self, action: #selector(stopLoopAll))
        stop.frame = NSRect(x: r.width - 84, y: 49, width: 66, height: 28)
        stop.autoresizingMask = [.minXMargin, .maxYMargin]
        v.addSubview(stop)

        // riga 3: la pianta
        let pick = PaperButton("Scegli la pianta…", target: self, action: #selector(pickPlan))
        pick.frame = NSRect(x: 18, y: 11, width: 130, height: 28)
        pick.autoresizingMask = [.maxYMargin]
        pick.toolTip = "File .hppianta, PDF o immagine della pianta dell'ufficio: diventa lo sfondo su cui mettere i computer, su tutti i Mac"
        v.addSubview(pick)
        let clear = PaperButton("Togli la pianta", target: self, action: #selector(clearPlan))
        clear.frame = NSRect(x: 156, y: 11, width: 118, height: 28)
        clear.autoresizingMask = [.maxYMargin]
        v.addSubview(clear)
        p.contentView = v
        // la pianta è una striscia lunga: su uno schermo largo la finestra si allarga, così le postazioni sono più grandi
        if let vf = NSScreen.main?.visibleFrame, vf.width - 80 > r.width {
            p.setContentSize(NSSize(width: min(vf.width - 80, 1700), height: r.height))
        }
        p.center()
        panel = p
    }

    @objc private func zonesChanged() {
        func read(_ boxes: [NSButton]) -> Set<Pianta.Zona> {
            return Set(boxes.compactMap { b -> Pianta.Zona? in
                guard b.state == .on, let id = b.identifier?.rawValue, let raw = id.split(separator: ".").last else { return nil }
                return Pianta.Zona(rawValue: String(raw))
            })
        }
        Pianta.waveZones = read(waveBoxes)
        Pianta.inaugZones = read(inaugBoxes)
    }

    private var selectedMode: LoopMode {
        return (modePopup?.selectedItem?.representedObject as? String).flatMap { LoopMode(rawValue: $0) } ?? .mix
    }

    @objc private func startLoopAll() {
        zonesChanged()
        guard !Pianta.inaugZones.isEmpty else { AppCore.shared.alert("Scegli almeno una zona per l'inaugurazione."); return }
        switch selectedMode {
        case .foto: if let u = Onda.pickPhotoFolder() { Onda.shared.startPhotos(folder: u, preview: false) }
        case .video: if let u = Onda.pickVideo() { Onda.shared.startVideo(u, preview: false) }
        default: Onda.shared.broadcastLoop(true, mode: selectedMode, zones: Pianta.inaugZones)
        }
    }
    @objc private func stopLoopAll() { Onda.shared.broadcastLoop(false) }

    @objc private func testWave() { plan?.preview() }

    private var modePopup: NSPopUpButton?
    @objc private func previewLoop() {
        let m = selectedMode
        if m == .foto {
            guard let u = Onda.pickPhotoFolder() else { return }
            Onda.shared.startPhotos(folder: u, preview: true)
            return
        }
        if m == .video {
            guard let u = Onda.pickVideo() else { return }
            Onda.shared.startVideo(u, preview: true)
            return
        }
        Onda.shared.preview(m)
    }

    @objc private func pickPlan() {
        let op = NSOpenPanel()
        op.allowedFileTypes = ["hppianta", "json", "pdf", "png", "jpg", "jpeg", "tif", "tiff"]
        op.message = "Pianta dell'ufficio: file .hppianta (disegnata in stile Hyper+), PDF o immagine"
        guard op.runModal() == .OK, let u = op.url else { return }
        if ["hppianta", "json"].contains(u.pathExtension.lowercased()) {
            guard let d = try? Data(contentsOf: u), d.count < 400_000, PlanDrawing(json: d) != nil else {
                AppCore.shared.alert("Questo file non è una pianta di Hyper+."); return
            }
            Pianta.setDrawing(d)
            plan?.reload()
            return
        }
        guard let png = Pianta.loadBackground(from: u) else { AppCore.shared.alert("Questo file non si legge come pianta."); return }
        guard png.count < 3_000_000 else { AppCore.shared.alert("La pianta è troppo pesante: esportala più semplice (solo la planimetria)."); return }
        Pianta.setBackground(png)
        plan?.reload()
    }

    @objc private func clearPlan() {
        Pianta.setBackground(nil)
        plan?.reload()
    }
    @objc private func toggleWave(_ s: NSButton) { Onda.enabled = s.state == .on }
    func windowDidBecomeKey(_ notification: Notification) {
        plan?.reload()
        // le zone sono di tutto lo studio: qualcuno può averle cambiate da un altro Mac
        let wz = Pianta.waveZones, iz = Pianta.inaugZones
        for b in waveBoxes { if let z = b.identifier?.rawValue.split(separator: ".").last.flatMap({ Pianta.Zona(rawValue: String($0)) }) { b.state = wz.contains(z) ? .on : .off } }
        for b in inaugBoxes { if let z = b.identifier?.rawValue.split(separator: ".").last.flatMap({ Pianta.Zona(rawValue: String($0)) }) { b.state = iz.contains(z) ? .on : .off } }
    }
}

private final class PlanView: NSView {
    private struct Dot { let id: String; let name: String; var pos: CGPoint? }
    private var dots: [Dot] = []
    private var dragging: Int?
    private var hover: Int?
    private var dragPoint: NSPoint = .zero
    private var waveStart: Date?
    private var timer: Timer?
    override var isFlipped: Bool { return true }

    private var trayH: CGFloat { return 44 }
    /// Area della pianta: con lo sfondo prende le sue proporzioni, centrata nello spazio disponibile.
    private var planRect: NSRect {
        let avail = NSRect(x: 0, y: 0, width: bounds.width, height: bounds.height - trayH - 8)
        let size: NSSize
        if let v = Pianta.drawing { size = NSSize(width: v.w, height: v.h) }
        else if let bg = Pianta.background { size = bg.size }
        else { return avail }
        guard size.width > 0, size.height > 0 else { return avail }
        let k = min(avail.width / size.width, avail.height / size.height)
        let w = size.width * k, h = size.height * k
        return NSRect(x: avail.midX - w / 2, y: avail.midY - h / 2, width: w, height: h)
    }
    private var trayRect: NSRect { return NSRect(x: 0, y: bounds.height - trayH, width: bounds.width, height: trayH) }

    func reload() {
        let core = AppCore.shared
        var list = [Dot(id: core.myId, name: core.myShort, pos: Pianta.position(core.myId))]
        for p in core.store.peers.values where p.id != core.myId {
            list.append(Dot(id: p.id, name: core.displayName(p.id), pos: Pianta.position(p.id)))
        }
        dots = list.sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
        needsDisplay = true
    }

    /// Raggio del pallino: nella striscia è grande con le iniziali; sulla pianta disegnata è in scala
    /// (circa una postazione, 0,6 m di diametro), così non copre le scrivanie e non si sovrappone.
    private func radius(_ d: Dot) -> CGFloat {
        guard d.pos != nil else { return 13 }
        if let v = Pianta.drawing, v.w > 0 { return max(5, min(11, 0.32 * (planRect.width - 28) / v.w)) }
        return 9
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        trackingAreas.forEach { removeTrackingArea($0) }
        addTrackingArea(NSTrackingArea(rect: bounds, options: [.mouseMoved, .mouseEnteredAndExited, .activeInKeyWindow, .inVisibleRect], owner: self, userInfo: nil))
    }
    private func hit(_ p: NSPoint) -> Int? {
        for (i, d) in dots.enumerated().reversed() {
            let c = point(d, i)
            if hypot(c.x - p.x, c.y - p.y) < max(radius(d) + 4, 9) { return i }
        }
        return nil
    }
    override func mouseMoved(with event: NSEvent) {
        let h = hit(convert(event.locationInWindow, from: nil))
        if h != hover { hover = h; needsDisplay = true }
    }
    override func mouseExited(with event: NSEvent) { if hover != nil { hover = nil; needsDisplay = true } }

    private func point(_ d: Dot, _ i: Int) -> NSPoint {
        if let p = d.pos { return NSPoint(x: planRect.minX + p.x * planRect.width, y: planRect.minY + p.y * planRect.height) }
        let unplaced = dots.enumerated().filter { $0.element.pos == nil }.map { $0.offset }
        let k = unplaced.firstIndex(of: i) ?? 0
        return NSPoint(x: trayRect.minX + 30 + CGFloat(k) * 92, y: trayRect.midY - 6)
    }

    override func draw(_ dirtyRect: NSRect) {
        let pr = planRect
        // carta millimetrata da disegno: fine ogni 5 %, più marcata ogni 25 %
        Style.paper.setFill()
        NSBezierPath.fill(pr)
        for i in 0...20 where Pianta.background == nil && Pianta.drawing == nil {
            let f = CGFloat(i) / 20
            let strong = i % 5 == 0
            (strong ? Style.rule : Style.rule.withAlphaComponent(0.35)).setStroke()
            let v = NSBezierPath(); v.move(to: NSPoint(x: pr.minX + f * pr.width, y: pr.minY)); v.line(to: NSPoint(x: pr.minX + f * pr.width, y: pr.maxY))
            v.lineWidth = strong ? 0.8 : 0.4; v.stroke()
            let h = NSBezierPath(); h.move(to: NSPoint(x: pr.minX, y: pr.minY + f * pr.height)); h.line(to: NSPoint(x: pr.maxX, y: pr.minY + f * pr.height))
            h.lineWidth = strong ? 0.8 : 0.4; h.stroke()
        }
        if let v = Pianta.drawing {
            v.draw(in: pr.insetBy(dx: 14, dy: 14), flipped: true)
        } else if let bg = Pianta.background {
            // tratto della pianta nel colore del tema
            let tinted = NSImage(size: bg.size)
            tinted.lockFocus()
            bg.draw(in: NSRect(origin: .zero, size: bg.size))
            Style.ink.withAlphaComponent(0.75).set()
            NSRect(origin: .zero, size: bg.size).fill(using: .sourceAtop)
            tinted.unlockFocus()
            tinted.draw(in: pr, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
        }
        Style.ink.setStroke()
        let frame = NSBezierPath(rect: pr.insetBy(dx: 0.5, dy: 0.5)); frame.lineWidth = 1.2; frame.stroke()
        // striscia dei computer non ancora messi
        Style.tint.setFill()
        NSBezierPath.fill(trayRect)
        if !dots.contains(where: { $0.pos == nil }) {
            Style.label("Tutti i computer sono nella pianta", size: 11, color: Style.muted, spacing: 0.3)
                .draw(at: NSPoint(x: trayRect.minX + 14, y: trayRect.midY - 7))
        }
        // anteprima dell'onda dalla mia scrivania
        if let ws = waveStart, let me = dots.firstIndex(where: { $0.id == AppCore.shared.myId }) {
            let t = CGFloat(Date().timeIntervalSince(ws) / 1.4)
            let c = point(dots[me], me)
            let r = t * hypot(pr.width, pr.height)
            Style.accent.withAlphaComponent(0.6 * (1 - t)).setStroke()
            let ring = NSBezierPath(ovalIn: NSRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r))
            ring.lineWidth = 2
            NSGraphicsContext.saveGraphicsState(); NSBezierPath(rect: pr).addClip(); ring.stroke(); NSGraphicsContext.restoreGraphicsState()
        }
        var tag: (NSPoint, CGFloat, String)?
        for (i, d) in dots.enumerated() {
            let p = dragging == i ? dragPoint : point(d, i)
            let mine = d.id == AppCore.shared.myId
            // mentre lo trascini sulla pianta prende già la misura della postazione
            let onPlan = d.pos != nil || (dragging == i && planRect.contains(dragPoint))
            let r: CGFloat = onPlan ? radius(Dot(id: d.id, name: d.name, pos: .zero)) : 13
            let circle = NSBezierPath(rect: NSRect(x: p.x - r, y: p.y - r, width: 2 * r, height: 2 * r))   // quadrati come le iniziali in chat
            (mine ? Style.accent : Style.paper).setFill(); circle.fill()
            (mine ? Style.accent : Style.ink).setStroke(); circle.lineWidth = r < 8 ? 1 : 1.2; circle.stroke()
            if r >= 9 {
                let ini = Style.label(Style.initials(d.name), size: r >= 12 ? 10 : 8, color: mine ? .white : Style.ink, spacing: 0, medium: true)
                ini.draw(at: NSPoint(x: p.x - ini.size().width / 2, y: p.y - ini.size().height / 2))
            }
            if !onPlan {
                let n = Style.label(d.name, size: 10, color: Style.muted, spacing: 0.2)
                n.draw(at: NSPoint(x: p.x - min(n.size().width, 88) / 2, y: p.y + r + 2))
            } else if hover == i || dragging == i {
                let int = Pianta.interno(d.id)
                tag = (p, r, d.name + (int.isEmpty ? "" : "  ·  int. " + int))
            }
        }
        // sulla pianta il nome compare solo sotto il puntatore, su un cartellino, così non si accavalla
        if let (p, r, name) = tag {
            let n = Style.label(name, size: 10, color: Style.ink, spacing: 0.2, medium: true)
            let sz = n.size()
            var box = NSRect(x: p.x - sz.width / 2 - 6, y: p.y - r - sz.height - 8, width: sz.width + 12, height: sz.height + 4)
            if box.minY < bounds.minY { box.origin.y = p.y + r + 4 }
            box.origin.x = min(max(box.minX, bounds.minX), bounds.maxX - box.width)
            Style.paper.setFill(); Style.ink.withAlphaComponent(0.5).setStroke()
            let bp = NSBezierPath(roundedRect: box, xRadius: 4, yRadius: 4); bp.lineWidth = 0.8; bp.fill(); bp.stroke()
            n.draw(at: NSPoint(x: box.minX + 6, y: box.minY + 2))
        }
    }

    private var downPoint: NSPoint = .zero
    override func mouseDown(with event: NSEvent) {
        let p = convert(event.locationInWindow, from: nil)
        downPoint = p
        if let i = hit(p) { dragging = i; dragPoint = p; needsDisplay = true }
    }

    /// Tasto destro su un computer della pianta: la sua zona (onda di tutti i giorni e inaugurazione).
    override func menu(for event: NSEvent) -> NSMenu? {
        let p = convert(event.locationInWindow, from: nil)
        guard let i = hit(p), dots[i].pos != nil else { return nil }
        return contactMenu(i)
    }

    /// Scheda della postazione: la pianta come rubrica dello studio.
    private func contactMenu(_ i: Int) -> NSMenu {
        let id = dots[i].id, name = dots[i].name
        let me = id == AppCore.shared.myId
        let m = NSMenu()
        m.autoenablesItems = false
        let int = Pianta.interno(id)
        let head = NSMenuItem(title: name + (int.isEmpty ? "" : "  ·  int. " + int), action: nil, keyEquivalent: "")
        head.isEnabled = false
        m.addItem(head)
        func item(_ t: String, _ sel: Selector, _ icon: HPIcon?) {
            let it = NSMenuItem(title: t, action: sel, keyEquivalent: "")
            it.target = self
            it.representedObject = id
            m.addItem(icon.map { it.hp($0) } ?? it)
        }
        if !me {
            item("Scrivi a " + name, #selector(openChat(_:)), nil)
            item("Chiama su Hyper+", #selector(ringPeer(_:)), nil)
            item("Lancia una pallina di carta", #selector(tossPeer(_:)), nil)
            if NFCGame.installed && !AppCore.shared.isRoom(id) && !AppCore.shared.isSala { item("Sfida a Nutria Fight Club…", #selector(nfcPeer(_:)), nil) }
        }
        if !int.isEmpty { item("Copia l'interno " + int, #selector(copyInterno(_:)), nil) }
        item(int.isEmpty ? "Imposta l'interno telefonico…" : "Cambia l'interno…", #selector(editInterno(_:)), nil)
        if NFCGame.installed && PresenzeAdmin.shared.isAdmin && !AppCore.shared.isRoom(id) { item("Personaggio di Nutria Fight Club…", #selector(assignNFC(_:)), nil) }
        m.addItem(.separator())
        let zh = NSMenuItem(title: "Zona", action: nil, keyEquivalent: "")
        zh.isEnabled = false
        m.addItem(zh)
        let cur = Pianta.zone(id), chosen = Pianta.zoneIsChosen(id)
        for z in Pianta.Zona.allCases {
            let it = NSMenuItem(title: z.title, action: #selector(pickZone(_:)), keyEquivalent: "")
            it.target = self
            it.representedObject = [id, z.rawValue]
            it.state = chosen && z == cur ? .on : .off
            m.addItem(it)
        }
        m.addItem(.separator())
        let auto = NSMenuItem(title: "Come la stanza della pianta (" + Pianta.roomZone(id).title + ")", action: #selector(pickZone(_:)), keyEquivalent: "")
        auto.target = self
        auto.representedObject = [id, ""]
        auto.state = chosen ? .off : .on
        m.addItem(auto)
        return m
    }

    @objc private func openChat(_ it: NSMenuItem) {
        guard let id = it.representedObject as? String else { return }
        ChatWindowController.shared.show(convKey: ConvRef(kind: .direct, id: id).key)
    }
    @objc private func ringPeer(_ it: NSMenuItem) {
        guard let id = it.representedObject as? String else { return }
        AppCore.shared.ring(ConvRef(kind: .direct, id: id))
    }
    /// Solo amministratore: collega il personaggio di Nutria Fight Club a questo collega (o lascia l'abbinamento automatico).
    @objc private func assignNFC(_ it: NSMenuItem) {
        guard let id = it.representedObject as? String else { return }
        let core = AppCore.shared
        let name = id == core.myId ? core.myName : core.peerName(id)
        let chars = NFCGame.characters().filter { c in NFCUnlocks.colleagues.contains(where: { $0.id == c.id }) }
        let man = NFCUnlocks.manual[id], cur = NFCUnlocks.characterOf(id)
        let a = NSAlert()
        a.messageText = "Personaggio di " + name
        a.informativeText = "Il collega lo usa da subito; gli altri lo sbloccano battendolo in una sfida."
        let p = NSPopUpButton(frame: NSRect(x: 0, y: 0, width: 280, height: 26), pullsDown: false)
        let autoName = man == nil ? cur.flatMap { c in chars.first(where: { $0.id == c })?.name } : nil
        p.addItem(withTitle: "Automatico dal nome" + (autoName.map { " (" + $0 + ")" } ?? " (nessuno)")); p.lastItem?.representedObject = ""
        p.addItem(withTitle: "Nessun personaggio"); p.lastItem?.representedObject = "-"
        p.menu?.addItem(.separator())
        for c in chars { p.addItem(withTitle: c.name); p.lastItem?.representedObject = c.id }
        if let m = man, let i = p.itemArray.firstIndex(where: { ($0.representedObject as? String) == m }) { p.selectItem(at: i) }
        a.accessoryView = p
        a.addButton(withTitle: "OK")
        a.addButton(withTitle: "Annulla")
        guard a.runModal() == .alertFirstButtonReturn else { return }
        let v = (p.selectedItem?.representedObject as? String) ?? ""
        NFCUnlocks.assign(id, v.isEmpty ? nil : v)
    }

    @objc private func nfcPeer(_ it: NSMenuItem) {
        guard let id = it.representedObject as? String else { return }
        NFCCenter.shared.challenge(id)
    }
    @objc private func tossPeer(_ it: NSMenuItem) {
        guard let id = it.representedObject as? String else { return }
        Lancio.throwTo(id, kind: .carta, text: nil)
    }
    @objc private func copyInterno(_ it: NSMenuItem) {
        guard let id = it.representedObject as? String else { return }
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(Pianta.interno(id), forType: .string)
    }
    @objc private func editInterno(_ it: NSMenuItem) {
        guard let id = it.representedObject as? String else { return }
        let name = dots.first { $0.id == id }?.name ?? ""
        let a = NSAlert()
        a.messageText = "Interno telefonico di " + name
        a.informativeText = "Lo vedono tutti nella pianta (passando col mouse sulla postazione). Lascia vuoto per toglierlo."
        let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 160, height: 22))
        f.stringValue = Pianta.interno(id)
        f.placeholderString = "es. 214"
        a.accessoryView = f
        a.addButton(withTitle: "Salva")
        a.addButton(withTitle: "Annulla")
        a.window.initialFirstResponder = f
        guard a.runModal() == .alertFirstButtonReturn else { return }
        Pianta.setInterno(id, f.stringValue)
        needsDisplay = true
    }
    @objc private func pickZone(_ it: NSMenuItem) {
        guard let a = it.representedObject as? [String], a.count == 2 else { return }
        Pianta.setZone(a[0], Pianta.Zona(rawValue: a[1]))
        needsDisplay = true
    }
    override func mouseDragged(with event: NSEvent) {
        guard dragging != nil else { return }
        dragPoint = convert(event.locationInWindow, from: nil)
        needsDisplay = true
    }
    override func mouseUp(with event: NSEvent) {
        guard let i = dragging else { return }
        dragging = nil
        let p = convert(event.locationInWindow, from: nil)
        // clic senza trascinare su un computer della pianta: la sua scheda (scrivi, chiama, lancia, interno, zona)
        if hypot(p.x - downPoint.x, p.y - downPoint.y) < 4, dots[i].pos != nil {
            needsDisplay = true
            let m = contactMenu(i)
            m.popUp(positioning: nil, at: p, in: self)
            return
        }
        let pr = planRect
        if pr.contains(p) {
            let np = CGPoint(x: (p.x - pr.minX) / pr.width, y: (p.y - pr.minY) / pr.height)
            dots[i].pos = np
            Pianta.set(dots[i].id, name: dots[i].name, np)
        } else if trayRect.contains(p) {
            dots[i].pos = nil
            Pianta.set(dots[i].id, name: dots[i].name, nil)
        }
        needsDisplay = true
    }

    func preview() {
        waveStart = Date()
        timer?.invalidate()
        let tm = Timer(timeInterval: 1.0 / 60, repeats: true) { [weak self] t in
            guard let self = self, let ws = self.waveStart else { t.invalidate(); return }
            if Date().timeIntervalSince(ws) > 1.4 { self.waveStart = nil; t.invalidate() }
            self.needsDisplay = true
        }
        RunLoop.main.add(tm, forMode: .common)
        timer = tm
    }
}


/// Pianta in stile Hyper+: muri pieni in inchiostro, vetrate a filo, arredi sottili, esterni tratteggiati,
/// nomi delle stanze in maiuscoletto spaziato, un solo accento vermiglio (l'ingresso). Coordinate in metri,
/// origine in alto a sinistra.
struct PlanDrawing {
    var w: CGFloat = 0, h: CGFloat = 0
    var walls: [(CGPoint, CGPoint, CGFloat)] = []
    var glass: [(CGPoint, CGPoint)] = []
    var items: [[Any]] = []
    var outside: [CGRect] = []
    var rooms: [(String, CGPoint)] = []
    var entrance: CGPoint?

    init?(json: Data) {
        guard let o = (try? JSONSerialization.jsonObject(with: json)) as? [String: Any], (o["hp"] as? String) == "pianta",
              let w = (o["w"] as? NSNumber)?.doubleValue, let h = (o["h"] as? NSNumber)?.doubleValue, w > 0, h > 0, w < 1000, h < 1000 else { return nil }
        self.w = CGFloat(w); self.h = CGFloat(h)
        func nums(_ a: Any) -> [CGFloat] { return ((a as? [Any]) ?? []).compactMap { ($0 as? NSNumber).map { CGFloat($0.doubleValue) } } }
        for m in (o["muri"] as? [Any]) ?? [] { let n = nums(m); if n.count >= 5 { walls.append((CGPoint(x: n[0], y: n[1]), CGPoint(x: n[2], y: n[3]), n[4])) } }
        for m in (o["vetri"] as? [Any]) ?? [] { let n = nums(m); if n.count >= 4 { glass.append((CGPoint(x: n[0], y: n[1]), CGPoint(x: n[2], y: n[3]))) } }
        for m in (o["esterni"] as? [Any]) ?? [] { let n = nums(m); if n.count >= 4 { outside.append(CGRect(x: n[0], y: n[1], width: n[2], height: n[3])) } }
        for a in (o["arredi"] as? [Any]) ?? [] { if let arr = a as? [Any], arr.first is String { items.append(arr) } }
        for r in (o["stanze"] as? [Any]) ?? [] {
            if let arr = r as? [Any], arr.count >= 3, let n = arr[0] as? String,
               let x = (arr[1] as? NSNumber)?.doubleValue, let y = (arr[2] as? NSNumber)?.doubleValue { rooms.append((n, CGPoint(x: x, y: y))) }
        }
        let e = nums((o["ingresso"] as? [Any]) ?? [])
        if e.count >= 2 { entrance = CGPoint(x: e[0], y: e[1]) }
    }

    /// Disegna nel rettangolo (proporzioni già giuste); `flipped` = vista con y verso il basso.
    func draw(in r: NSRect, flipped: Bool) {
        let k = min(r.width / w, r.height / h)
        let ox = r.midX - w * k / 2, oy = r.midY - h * k / 2
        func P(_ x: CGFloat, _ y: CGFloat) -> NSPoint { return NSPoint(x: ox + x * k, y: flipped ? oy + y * k : oy + (h - y) * k) }
        func R(_ x: CGFloat, _ y: CGFloat, _ ww: CGFloat, _ hh: CGFloat) -> NSRect {
            let a = P(x, y), b = P(x + ww, y + hh)
            return NSRect(x: min(a.x, b.x), y: min(a.y, b.y), width: abs(b.x - a.x), height: abs(b.y - a.y))
        }
        func num(_ v: Any) -> CGFloat { return CGFloat((v as? NSNumber)?.doubleValue ?? 0) }
        let ink = Style.ink
        // esterni: tratteggio leggero a 45°
        for o in outside {
            let rr = R(o.minX, o.minY, o.width, o.height)
            NSGraphicsContext.saveGraphicsState()
            NSBezierPath(rect: rr).addClip()
            let p = NSBezierPath(); p.lineWidth = 0.6
            // fase comune a tutti i rettangoli: le righe continuano da un esterno all'altro
            let st = max(5, 0.35 * k)
            var c = ((rr.minX + rr.minY) / st).rounded(.down) * st
            while c < rr.maxX + rr.maxY + st {
                p.move(to: NSPoint(x: c - rr.minY, y: rr.minY)); p.line(to: NSPoint(x: c - rr.maxY, y: rr.maxY)); c += st
            }
            ink.withAlphaComponent(0.14).setStroke(); p.stroke()
            NSGraphicsContext.restoreGraphicsState()
        }
        // arredi
        let f = NSBezierPath(); f.lineWidth = max(0.6, 0.04 * k)
        for a in items {
            guard let t = a.first as? String else { continue }
            let n = a.dropFirst().map(num)
            switch t {
            case "r" where n.count >= 4: f.appendRect(R(n[0], n[1], n[2], n[3]))
            case "c" where n.count >= 3: f.appendOval(in: R(n[0] - n[2], n[1] - n[2], n[2] * 2, n[2] * 2))
            case "o" where n.count >= 4:
                let rr = R(n[0], n[1], n[2], n[3]); let rad = min(rr.width, rr.height) / 2
                f.appendRoundedRect(rr, xRadius: rad, yRadius: rad)
            case "l" where n.count >= 4: f.move(to: P(n[0], n[1])); f.line(to: P(n[2], n[3]))
            default: break
            }
        }
        ink.withAlphaComponent(0.38).setStroke(); f.stroke()
        // vetrate e tramezzi leggeri
        let g = NSBezierPath(); g.lineWidth = max(0.8, 0.05 * k)
        for (a, b) in glass { g.move(to: P(a.x, a.y)); g.line(to: P(b.x, b.y)) }
        ink.withAlphaComponent(0.7).setStroke(); g.stroke()
        // muri pieni
        ink.setStroke()
        for (a, b, s) in walls {
            let m = NSBezierPath(); m.lineWidth = max(1.2, s * k); m.lineCapStyle = .square
            m.move(to: P(a.x, a.y)); m.line(to: P(b.x, b.y)); m.stroke()
        }
        // ingresso: l'unico accento
        if let e = entrance {
            let s = max(4, 0.38 * k), c = P(e.x, e.y)
            let up: CGFloat = flipped ? -1 : 1
            let t = NSBezierPath()
            t.move(to: NSPoint(x: c.x, y: c.y + up * s * 0.4)); t.line(to: NSPoint(x: c.x - s, y: c.y - up * s)); t.line(to: NSPoint(x: c.x + s, y: c.y - up * s)); t.close()
            Style.accent.setFill(); t.fill()
        }
        // nomi delle stanze
        let size = max(6.5, min(12, 0.34 * k))
        let attrs: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: size, weight: .semibold),
                                                    .foregroundColor: ink.withAlphaComponent(0.55), .kern: size * 0.14]
        for (name, c) in rooms {
            let lines = name.uppercased().components(separatedBy: "\n")
            let lh = size * 1.25
            for (i, l) in lines.enumerated() {
                let a = NSAttributedString(string: l, attributes: attrs)
                let sz = a.size(), p = P(c.x, c.y)
                let dy = (CGFloat(i) - CGFloat(lines.count - 1) / 2) * lh
                a.draw(at: NSPoint(x: p.x - sz.width / 2, y: p.y + (flipped ? dy : -dy) - sz.height / 2))
            }
        }
    }
}
