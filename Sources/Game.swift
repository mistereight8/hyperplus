import Cocoa

// Easter egg "Cantiere": platform originale in stile cianografia.
// Si apre scrivendo "cantiere di merda" in una chat. Sei il Direttore dei Lavori: si parte dal bosco,
// si passa dallo studio Signorotto + Partners e si entra in cantiere. Boss del livello 1: il tecnico comunale.

final class GameWindowController: NSObject, NSWindowDelegate {
    private static var current: GameWindowController?

    private let window: NSWindow
    private let view: GameView

    static func open() {
        if current == nil { current = GameWindowController() }
        current?.show()
    }

    private override init() {
        view = GameView(frame: NSRect(x: 0, y: 0, width: 960, height: 540))
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 960, height: 540),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        super.init()
        window.title = "Cantiere"
        window.contentView = view
        window.contentAspectRatio = NSSize(width: 16, height: 9)
        window.minSize = NSSize(width: 640, height: 360)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
    }

    private func show() {
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(view)
        view.start()
    }

    func windowWillClose(_ notification: Notification) {
        view.stop()
        GameWindowController.current = nil
    }
}

// MARK: - Musica originale 8-bit, generata al volo (nessun file audio)

enum Chiptune {
    static let rate = 22050.0

    static func hz(_ n: Int) -> Double { return 440 * pow(2, Double(n - 69) / 12) }

    static func wav(lead: [Int], bass: [Int], step: Double, repeats: Int) -> Data {
        let stepN = Int(step * rate)
        let n = lead.count * stepN * repeats
        var mix = [Float](repeating: 0, count: n + stepN * 2)
        for r in 0..<repeats {
            for (i, note) in lead.enumerated() {
                let start = (r * lead.count + i) * stepN
                if note > 0 { add(&mix, start: start, len: Int(Double(stepN) * 0.9), f: hz(note), square: true, amp: 0.10) }
                if i % 2 == 0 { add(&mix, start: start, len: stepN * 2, f: hz(bass[(i / 2) % bass.count]), square: false, amp: 0.20) }
            }
        }
        return pack(Array(mix[0..<n]))
    }

    static func jingle(_ notes: [Int]) -> Data {
        let stepN = Int(0.13 * rate)
        var mix = [Float](repeating: 0, count: stepN * (notes.count + 3))
        for (i, n) in notes.enumerated() { add(&mix, start: i * stepN, len: Int(0.22 * rate), f: hz(n), square: true, amp: 0.16) }
        return pack(mix)
    }

    private static func add(_ mix: inout [Float], start: Int, len: Int, f: Double, square: Bool, amp: Float) {
        let period = rate / f
        for k in 0..<len {
            let i = start + k
            if i >= mix.count { break }
            let phase = Double(k).truncatingRemainder(dividingBy: period) / period
            let v: Float = square ? (phase < 0.5 ? 1 : -1) : Float(phase < 0.5 ? 4 * phase - 1 : 3 - 4 * phase)
            let env = Float(1 - Double(k) / Double(len))
            mix[i] += v * amp * env
        }
    }

    private static func pack(_ samples: [Float]) -> Data {
        var d = Data()
        func u32(_ v: UInt32) { var x = v.littleEndian; withUnsafeBytes(of: &x) { d.append(contentsOf: $0) } }
        func u16(_ v: UInt16) { var x = v.littleEndian; withUnsafeBytes(of: &x) { d.append(contentsOf: $0) } }
        let dataBytes = UInt32(samples.count * 2)
        d.append(contentsOf: Array("RIFF".utf8)); u32(36 + dataBytes); d.append(contentsOf: Array("WAVE".utf8))
        d.append(contentsOf: Array("fmt ".utf8)); u32(16); u16(1); u16(1); u32(UInt32(rate)); u32(UInt32(rate) * 2); u16(2); u16(16)
        d.append(contentsOf: Array("data".utf8)); u32(dataBytes)
        for s in samples {
            var v = Int16(max(-1, min(1, s)) * 32000).littleEndian
            withUnsafeBytes(of: &v) { d.append(contentsOf: $0) }
        }
        return d
    }

    static let site = wav(lead: [72,0,76,79,77,76,74,0,72,74,76,72,69,0,67,0,72,0,76,79,81,79,77,76,74,76,74,72,74,0,0,0],
                          bass: [48,55,53,55,48,55,50,43,48,55,53,55,45,52,43,50], step: 0.15, repeats: 4)
    static let boss = wav(lead: [69,72,76,72,74,72,71,68,69,72,76,79,77,76,74,71],
                          bass: [45,52,50,52,45,52,44,52], step: 0.12, repeats: 8)
}

final class GameView: NSView {
    private let LW: CGFloat = 640
    private let LH: CGFloat = 360
    private let T: CGFloat = 20
    private let OFF: CGFloat = 40

    // g prato  # solaio  = trave  o timbro  C cassa col caschetto  x scadenza  w operaio  r rullo  e ruspa
    // O tombino aperto  S tombino speciale (fognario)  A porta dell'archivio (as built)  R parapetto rotto
    // ^ chiodi  P partenza  B boss  F traguardo
    private static let levelSource: [String] = [
        "                                                                                                                                                                                                                    ",
        "                                                                                                                                                                                                                    ",
        "                                                                                                                                                                                                                    ",
        "                                                                                                                                                                                                                    ",
        "                                                                                                                                                                                                                    ",
        "                                                                                                                                                                                                                    ",
        "                                                                                                                                     A                                                                              ",
        "                                                                                                                                                                                                                    ",
        "                                                         ooC                                                      oo                 o                   oo                                                         ",
        "                                                        ====                                    xoo              ====               ===                 ====                                                        ",
        "                                                                            oo                 =====                                                                    o                   o           o           ",
        "                                                   ooR                     ====       ow                    o R                 ow                 o R                 ##  R ow           =====       =====         ",
        "                   o                             =====                              =====  o              =====               =====              =====                 ##  =====                                    ",
        "          o                                                            o                  ##         o                                  oC                           ####                                           ",
        "      o           gg                                                  ###                 ##                                           ###                           ####                                           ",
        "  P      ggg  o   gg   o      o  o  o        o o            x      o  ###    w          x ##                   r      ^^          x    ###        e         w     o C####       x                   B           F   ",
        "gggggggggggggggggggggggggggggggggggggggg##############O#######   ###############   ###########O###  ## #############O###   #################   ##########S####   ##########O######   ###############################",
        "gggggggggggggggggggggggggggggggggggggggg######################   ###############   ###############  ## #################   #################   ###############   #################   ###############################",
    ]

    private enum Phase { case select, play, win, over }
    private enum Kind { case deadline, worker, roller, digger, boss }
    private struct Mob {
        var kind: Kind
        var x: CGFloat, y: CGFloat, w: CGFloat, h: CGFloat
        var vx: CGFloat
        var alive = true
        var cooldown = 60
        var hp = 1
        var hit = 0
        var anim: CGFloat = 0
        var minX: CGFloat = -1e9
        var maxX: CGFloat = 1e9
    }
    private enum ProjKind { case tool, poop, paper, laser, cotton, pencil, square, eraser }
    private struct Proj {
        var kind: ProjKind
        var x: CGFloat, y: CGFloat, vx: CGFloat, vy: CGFloat
        var rot: CGFloat = 0
        var alive = true
        var friendly: Bool { return [.laser, .cotton, .pencil, .square, .eraser].contains(kind) }
    }
    private struct Person { let id: String; let name: String; let face: NSImage?; let photo: NSImage? }

    // Personaggi speciali (dal nome): "Giorgio" vola, spara laser, è invulnerabile.
    // "Davide" / "Bistecca": nutria muscolosa (spara cotone), criceto, capretta, bistecca che annerisce.
    private enum Mode { case normal, boss, morph }

    private var phase = Phase.select
    private var timer: Timer?
    private var map: [[Character]] = []
    private var mobs: [Mob] = []
    private var projs: [Proj] = []
    private var people: [Person] = []
    private var selected = 0

    private var px: CGFloat = 0, py: CGFloat = 0, vx: CGFloat = 0, vy: CGFloat = 0
    private var onGround = false
    private var facing: CGFloat = 1
    private var stepPhase: CGFloat = 0
    private var startX: CGFloat = 0, startY: CGFloat = 0
    private var checkX: CGFloat = 0
    private var lives = 3
    private var stamps = 0, totalStamps = 0
    private var frames = 0
    private var invulnerable = 0
    private var camX: CGFloat = 0
    private var keys = Set<UInt16>()
    private var bossDefeated = false
    private var bossActive = false
    private var poopTimer = 200
    private var cause = ""
    private var message = ""
    private var messageTimer = 0
    private var mode = Mode.normal
    private var form = 0
    private var rotting = 0
    private var shotCooldown = 0
    private var ammo = 0
    private var helmet = false
    private var found = Set<String>()
    private let rotLimit = 420
    private let pw: CGFloat = 14
    private var ph: CGFloat = 26

    // musica
    private var musicOn = UserDefaults.standard.object(forKey: "cantiereMusic") as? Bool ?? true
    private var music: NSSound?
    private var musicTheme = ""
    private var jingleSound: NSSound?

    private let blue = NSColor(srgbRed: 0.106, green: 0.29, blue: 0.53, alpha: 1)
    private let deep = NSColor(srgbRed: 0.086, green: 0.247, blue: 0.467, alpha: 0.92)
    private let white = NSColor(white: 1, alpha: 0.92)
    private let faint = NSColor(white: 1, alpha: 0.28)
    private let red = Style.accent
    private let yellow = NSColor(srgbRed: 0.98, green: 0.78, blue: 0.20, alpha: 1)
    private let brown = NSColor(srgbRed: 0.47, green: 0.31, blue: 0.16, alpha: 1)
    private let pink = NSColor(srgbRed: 0.96, green: 0.65, blue: 0.72, alpha: 1)

    private lazy var whiteLogo: NSImage? = {
        guard let logo = Bundle.main.image(forResource: "Logo-signorotto") else { return nil }
        let out = NSImage(size: logo.size)
        out.lockFocus()
        logo.draw(in: NSRect(origin: .zero, size: logo.size))
        NSColor.white.set()
        NSRect(origin: .zero, size: logo.size).fill(using: .sourceAtop)
        out.unlockFocus()
        return out
    }()

    override var isFlipped: Bool { return true }
    override var acceptsFirstResponder: Bool { return true }

    func start() {
        let core = AppCore.shared
        func person(_ id: String, _ name: String) -> Person {
            let photo = core.avatar(id)
            return Person(id: id, name: name, face: photo.flatMap { Photo.blueprint($0) }, photo: photo)
        }
        var list = [person(core.myId, core.myName)]          // di default: chi usa questo Mac
        for p in core.sortedPeers() { list.append(person(p.id, p.name)) }
        people = list
        selected = 0
        phase = .select
        if timer == nil {
            let t = Timer(timeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in self?.tick() }
            RunLoop.main.add(t, forMode: .common)
            timer = t
        }
        needsDisplay = true
    }

    func stop() {
        timer?.invalidate()
        timer = nil
        stopMusic()
    }

    // MARK: - Musica

    private func playMusic(_ theme: String) {
        guard musicOn else { stopMusic(); return }
        if musicTheme == theme, music?.isPlaying == true { return }
        music?.stop()
        musicTheme = theme
        music = NSSound(data: theme == "boss" ? Chiptune.boss : Chiptune.site)
        music?.loops = true
        music?.volume = 0.45
        music?.play()
    }

    private func stopMusic() {
        music?.stop()
        music = nil
        musicTheme = ""
    }

    private func jingle(_ notes: [Int]) {
        jingleSound = NSSound(data: Chiptune.jingle(notes))
        jingleSound?.volume = 0.6
        jingleSound?.play()
    }

    private func toggleMusic() {
        musicOn.toggle()
        UserDefaults.standard.set(musicOn, forKey: "cantiereMusic")
        if !musicOn { stopMusic() } else if phase == .play { playMusic(bossActive ? "boss" : "site") }
    }

    // MARK: - Livello

    private func resetLevel() {
        map = GameView.levelSource.map { Array($0) }
        mobs = []
        projs = []
        totalStamps = 0
        for (y, row) in map.enumerated() {
            for (x, c) in row.enumerated() {
                let gx = CGFloat(x) * T, floorY = CGFloat(y + 1) * T
                switch c {
                case "P":
                    startX = gx + 3
                    startY = floorY - 26
                    map[y][x] = " "
                case "x":
                    mobs.append(Mob(kind: .deadline, x: gx + 2, y: floorY - 16, w: 16, h: 16, vx: -0.8))
                    map[y][x] = " "
                case "w":
                    mobs.append(Mob(kind: .worker, x: gx + 3, y: floorY - 28, w: 14, h: 28, vx: 0, cooldown: 90 + x % 60))
                    map[y][x] = " "
                case "r":
                    mobs.append(Mob(kind: .roller, x: gx, y: floorY - 28, w: 48, h: 28, vx: 0.6, minX: gx - 70, maxX: gx + 118))
                    map[y][x] = " "
                case "e":
                    mobs.append(Mob(kind: .digger, x: gx, y: floorY - 36, w: 56, h: 36, vx: -0.5, minX: gx - 70, maxX: gx + 126))
                    map[y][x] = " "
                case "B":
                    mobs.append(Mob(kind: .boss, x: gx, y: floorY - 50, w: 30, h: 50, vx: -1.0, cooldown: 120, hp: 3))
                    map[y][x] = " "
                case "o":
                    totalStamps += 1
                default:
                    break
                }
            }
        }
        lives = 3
        stamps = 0
        frames = 0
        helmet = false
        found = []
        let n = people.indices.contains(selected) ? people[selected].name.lowercased() : ""
        mode = n.contains("giorgio") ? .boss : (n.contains("davide") || n.contains("bistecca")) ? .morph : .normal
        form = 0
        rotting = 0
        ph = 26
        bossDefeated = false
        bossActive = false
        checkX = startX
        poopTimer = 200
        cause = ""
        messageTimer = 0
        respawn()
    }

    private func respawn() {
        px = checkX
        py = startY + (26 - ph)
        vx = 0
        vy = 0
        invulnerable = 100
        projs.removeAll { $0.kind != .poop }
    }

    private func beginPlay() {
        resetLevel()
        phase = .play
        playMusic("site")
        needsDisplay = true
    }

    // MARK: - Comandi

    override func keyDown(with event: NSEvent) {
        let k = event.keyCode
        if k == 46 { toggleMusic(); return }                        // M
        switch phase {
        case .select:
            let n = max(people.count, 1)
            if k == 126 || k == 13 { selected = (selected - 1 + n) % n }
            if k == 125 || k == 1 { selected = (selected + 1) % n }
            if k == 36 || k == 49 { beginPlay() }
            if k == 53 { window?.performClose(nil) }
            needsDisplay = true
        case .play:
            keys.insert(k)
            if k == 53 { phase = .select; stopMusic(); needsDisplay = true }
        case .win, .over:
            if k == 36 || k == 49 { beginPlay() }
            if k == 53 { phase = .select }
            needsDisplay = true
        }
    }

    override func keyUp(with event: NSEvent) {
        keys.remove(event.keyCode)
    }

    /// Clic nella schermata iniziale: sul personaggio apre il menu a tendina, altrove fa partire.
    override func mouseDown(with event: NSEvent) {
        window?.makeFirstResponder(self)
        guard phase == .select else {
            if phase != .play { beginPlay() }
            return
        }
        let p = logical(convert(event.locationInWindow, from: nil))
        if NSRect(x: LW / 2 - 150, y: 140, width: 300, height: 110).contains(p) {
            showPeopleMenu(at: convert(event.locationInWindow, from: nil))
        } else if NSRect(x: LW / 2 - 90, y: 262, width: 180, height: 30).contains(p) {
            beginPlay()
        }
    }

    private func logical(_ p: NSPoint) -> NSPoint {
        let s = min(bounds.width / LW, bounds.height / LH)
        let ox = (bounds.width - LW * s) / 2, oy = (bounds.height - LH * s) / 2
        return NSPoint(x: (p.x - ox) / s, y: (p.y - oy) / s)
    }

    private func showPeopleMenu(at point: NSPoint) {
        let m = NSMenu()
        m.autoenablesItems = false
        for (i, p) in people.enumerated() {
            let it = NSMenuItem(title: p.name + (i == 0 ? "  (tu)" : ""), action: #selector(pickPerson(_:)), keyEquivalent: "")
            it.target = self
            it.tag = i
            it.state = i == selected ? .on : .off
            let img: NSImage = p.photo.map { Style.avatarBadge($0, size: 22) } ?? Style.badgeImage(Style.initials(p.name), size: 22)
            img.size = NSSize(width: 22, height: 22)
            it.image = img
            m.addItem(it)
        }
        m.popUp(positioning: m.item(at: selected), at: point, in: self)
    }

    @objc private func pickPerson(_ sender: NSMenuItem) {
        selected = sender.tag
        needsDisplay = true
    }

    private func pressed(_ codes: UInt16...) -> Bool {
        return codes.contains { keys.contains($0) }
    }

    // MARK: - Mappa

    private func tile(_ tx: Int, _ ty: Int) -> Character {
        guard ty >= 0, ty < map.count, tx >= 0, tx < map[ty].count else { return " " }
        return map[ty][tx]
    }

    private func isSolid(_ c: Character) -> Bool { return c == "#" || c == "g" }

    private func standable(_ tx: Int, _ ty: Int) -> Bool {
        let c = tile(tx, ty)
        return isSolid(c) || c == "="
    }

    /// Solai e prato sempre pieni; travi solo per chi scende e stava sopra (beamsBelow = quota dei piedi prima).
    private func collides(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, beamsBelow: CGFloat? = nil) -> Bool {
        let x0 = Int(floor(x / T)), x1 = Int(floor((x + w - 0.01) / T))
        let y0 = max(0, Int(floor(y / T))), y1 = Int(floor((y + h - 0.01) / T))
        if y1 < y0 { return false }
        for ty in y0...y1 {
            for tx in x0...x1 {
                if tx < 0 { return true }
                let c = tile(tx, ty)
                if isSolid(c) { return true }
                if c == "=", let feet = beamsBelow, CGFloat(ty) * T >= feet - 0.5 { return true }
            }
        }
        return false
    }

    private func overlaps(_ ax: CGFloat, _ ay: CGFloat, _ aw: CGFloat, _ ah: CGFloat,
                          _ bx: CGFloat, _ by: CGFloat, _ bw: CGFloat, _ bh: CGFloat) -> Bool {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by
    }

    private func say(_ s: String, _ t: Int = 150) {
        message = s
        messageTimer = t
    }

    // MARK: - Ciclo di gioco

    private func tick() {
        guard phase == .play else { return }
        frames += 1
        if invulnerable > 0 { invulnerable -= 1 }
        if messageTimer > 0 { messageTimer -= 1 }

        movePlayer()
        if phase != .play { return }
        touchTiles()
        if phase != .play { return }
        updateMobs()
        if phase != .play { return }
        updateProjectiles()
        if phase != .play { return }
        if px > OFF * T {                       // nel bosco non piove niente
            poopTimer -= 1
            if poopTimer <= 0 {
                poopTimer = Int.random(in: 150...260)
                projs.append(Proj(kind: .poop, x: camX + CGFloat.random(in: 80...(LW - 40)), y: -10, vx: 0, vy: 0))
            }
        }

        if py > LH + 40 { hurt("Caduto nello scavo"); return }
        for c in [OFF + 27, OFF + 84, OFF + 122] where px > c * T && checkX < c * T { checkX = c * T }
        if !bossActive && px > (OFF + 143) * T {
            bossActive = true
            say("SOPRALLUOGO DEL TECNICO COMUNALE!")
            playMusic("boss")
        }

        let maxCam = CGFloat(map.first?.count ?? 0) * T - LW
        camX = max(0, min(px - LW * 0.4, maxCam))
        needsDisplay = true
    }

    private func movePlayer() {
        let left = pressed(123, 0), right = pressed(124, 2)
        let accel: CGFloat = onGround ? 0.5 : 0.35
        if left { vx -= accel; facing = -1 }
        if right { vx += accel; facing = 1 }
        if !left && !right { vx *= onGround ? 0.75 : 0.95 }
        let maxSpeed: CGFloat = form == 2 ? 3.4 : form == 4 ? 1.9 : mode == .boss ? 3.4 : 2.8
        vx = max(-maxSpeed, min(maxSpeed, vx))
        if abs(vx) < 0.05 { vx = 0 }
        var nx = px + vx
        if collides(nx, py, pw, ph) {
            nx = vx > 0 ? floor((nx + pw) / T) * T - pw - 0.01 : floor(nx / T + 1) * T + 0.01
            vx = 0
        }
        px = max(bossActive ? (OFF + 142) * T : 0, nx)

        let jump = pressed(126, 49, 13)
        if mode == .boss && jump {
            vy = max(vy - 1.1, -5.5)
        } else if jump && onGround {
            vy = form == 3 ? -12.8 : form == 2 ? -9.6 : form == 4 ? -9 : -10.5
            onGround = false
            NSSound(named: "Pop")?.play()
        }
        if mode != .boss && !jump && vy < -3 { vy += 0.6 }
        vy = min(vy + 0.55, 10)
        var ny = py + vy
        onGround = false
        if collides(px, ny, pw, ph, beamsBelow: vy > 0 ? py + ph : nil) {
            if vy > 0 {
                ny = floor((ny + ph) / T) * T - ph - 0.01
                onGround = true
            } else {
                ny = floor(ny / T + 1) * T + 0.01
            }
            vy = 0
        }
        py = max(-10, ny)
        if onGround && vx != 0 { stepPhase += abs(vx) * 0.12 }

        // F o X: laser (Giorgio), cotone (nutria), matite/squadre/gomme (tutti gli altri)
        if shotCooldown > 0 { shotCooldown -= 1 }
        if pressed(3, 7) && shotCooldown == 0 {
            if mode == .boss {
                projs.append(Proj(kind: .laser, x: px + pw / 2 + facing * 8, y: py + 6, vx: facing * 10, vy: 0))
                shotCooldown = 8
                NSSound(named: "Blow")?.play()
            } else if form == 1 {
                projs.append(Proj(kind: .cotton, x: px + pw / 2 + facing * 10, y: py + 10, vx: facing * 5, vy: -0.6))
                shotCooldown = 16
                NSSound(named: "Pop")?.play()
            } else if form == 0 {
                let k: ProjKind = [.pencil, .square, .eraser][ammo % 3]
                ammo += 1
                let sp: CGFloat = k == .pencil ? 6.5 : k == .square ? 4.5 : 3.8
                let up: CGFloat = k == .pencil ? -0.3 : k == .square ? -1.5 : -4
                projs.append(Proj(kind: k, x: px + pw / 2 + facing * 8, y: py + 12, vx: facing * sp, vy: up))
                shotCooldown = 18
                NSSound(named: "Tink")?.play()
            }
        }
        if form == 4 {
            rotting += 1
            if rotting >= rotLimit { end(.over, "Bistecca lasciata fuori dal frigo") }
        }
    }

    private func end(_ p: Phase, _ why: String? = nil) {
        phase = p
        if let w = why { cause = w }
        stopMusic()
        if p == .win {
            jingle([72, 76, 79, 84, 79, 84])
            let best = UserDefaults.standard.integer(forKey: "cantiereBest2")
            if best == 0 || frames < best { UserDefaults.standard.set(frames, forKey: "cantiereBest2") }
        } else {
            jingle([67, 64, 60, 55])
        }
        needsDisplay = true
    }

    private func secret(_ k: String) {
        guard !found.contains(k) else { return }
        found.insert(k)
        if mode == .normal { lives += 1 }
        say(k == "asbuilt" ? "LIVELLO SEGRETO \"AS BUILT\" TROVATO! +1 VITA · si apre col prossimo aggiornamento"
                           : "LIVELLO SEGRETO \"IMPIANTO FOGNARIO\" TROVATO! +1 VITA · si apre col prossimo aggiornamento", 330)
        jingle([79, 83, 86, 91])
    }

    private func touchTiles() {
        let pts = [(px + 2, py + 3), (px + pw - 2, py + 3), (px + 2, py + ph - 2), (px + pw - 2, py + ph - 2), (px + pw / 2, py + ph / 2)]
        for (i, (cx, cy)) in pts.enumerated() {
            let tx = Int(floor(cx / T)), ty = Int(floor(cy / T))
            switch tile(tx, ty) {
            case "o":
                map[ty][tx] = " "
                stamps += 1
                NSSound(named: "Tink")?.play()
            case "C":
                map[ty][tx] = " "
                helmet = true
                say("CASCHETTO! TI PROTEGGE DA UN COLPO")
                jingle([84, 88, 91])
            case "A":
                secret("asbuilt")
            case "S":
                secret("fogna")
                respawn()
                return
            case "^":
                if invulnerable == 0 { hurt("Chiodo nella scarpa") }
                return
            case "O":
                if invulnerable == 0 { hurt("Caduto in un tombino aperto") } else { respawn() }
                return
            case "R":
                guard (i == 2 || i == 3) && vy >= 0 else { continue }
                if invulnerable == 0 { hurt("Appoggiato a un parapetto rotto") }
                return
            case "F":
                guard bossDefeated else { continue }
                end(.win)
                return
            default:
                break
            }
        }
    }

    private func patrol(_ m: inout Mob) {
        let nextX = m.x + m.vx
        let wall = collides(nextX, m.y, m.w, m.h - 1)
        let lead = m.vx > 0 ? nextX + m.w : nextX
        let below = Int(floor((m.y + m.h + 2) / T))
        let gap = !standable(Int(floor(lead / T)), below)
        let out = nextX < m.minX || nextX + m.w > m.maxX
        if wall || gap || out { m.vx = -m.vx } else { m.x = nextX }
    }

    private func damageBoss(_ i: Int) {
        guard mobs[i].hit == 0 else { return }
        mobs[i].hp -= 1
        mobs[i].hit = 60
        mobs[i].vx *= 1.35
        NSSound(named: "Funk")?.play()
        if mobs[i].hp <= 0 {
            mobs[i].alive = false
            bossDefeated = true
            say("PRATICA APPROVATA: VAI A RITIRARE IL PERMESSO!")
            playMusic("site")
            jingle([76, 79, 84])
        } else {
            say(mobs[i].hp == 2 ? "\"Mancano due tavole!\"" : "\"Integrazione documentale!\"")
        }
    }

    private func updateMobs() {
        for i in mobs.indices where mobs[i].alive {
            var m = mobs[i]
            m.anim += 1
            if m.hit > 0 { m.hit -= 1 }
            switch m.kind {
            case .deadline, .roller, .digger:
                patrol(&m)
            case .worker:
                m.cooldown -= 1
                let dx = px - m.x
                if m.cooldown <= 0 && abs(dx) < 320 && abs(py - m.y) < 160 {
                    let dir: CGFloat = dx > 0 ? 1 : -1
                    projs.append(Proj(kind: .tool, x: m.x + 7, y: m.y + 4,
                                      vx: dir * CGFloat.random(in: 1.8...2.9), vy: CGFloat.random(in: -6.5 ... -5)))
                    m.cooldown = Int.random(in: 100...170)
                }
            case .boss:
                guard bossActive else { break }
                if m.hit == 0 { patrol(&m) }
                m.cooldown -= 1
                if m.cooldown <= 0 {
                    let dir: CGFloat = px > m.x ? 1 : -1
                    projs.append(Proj(kind: .paper, x: m.x + m.w / 2, y: m.y + 14,
                                      vx: dir * CGFloat.random(in: 2.0...3.2), vy: CGFloat.random(in: -4.5 ... -2.5)))
                    m.cooldown = max(45, 110 - (3 - m.hp) * 25)
                }
            }
            mobs[i] = m

            guard overlaps(px, py, pw, ph, m.x, m.y, m.w, m.h) else { continue }
            let stomp = vy > 0 && py + ph - vy <= m.y + 7
            switch m.kind {
            case .deadline, .worker:
                if stomp {
                    mobs[i].alive = false
                    vy = -7
                    NSSound(named: "Bottle")?.play()
                } else if invulnerable == 0 {
                    hurt(m.kind == .deadline ? "Scadenza mancata" : "Placcato da un operaio"); return
                }
            case .roller, .digger:
                if stomp {
                    vy = -8.5
                    NSSound(named: "Pop")?.play()
                } else if invulnerable == 0 {
                    hurt(m.kind == .roller ? "Spianato dal rullo" : "Caricato dalla ruspa"); return
                }
            case .boss:
                if stomp && mobs[i].hit == 0 {
                    vy = -9
                    damageBoss(i)
                } else if invulnerable == 0 && mobs[i].hit == 0 {
                    hurt("Respinto dal tecnico comunale"); return
                }
            }
        }
    }

    private func updateProjectiles() {
        for i in projs.indices where projs[i].alive {
            var p = projs[i]
            switch p.kind {
            case .tool: p.vy = min(p.vy + 0.3, 8); p.rot += 0.3
            case .poop: p.vy = min(p.vy + 0.18, 4.5)
            case .paper: p.vy = min(p.vy + 0.12, 2.2)
            case .laser: break
            case .cotton: p.vy = min(p.vy + 0.05, 2)
            case .pencil: p.vy = min(p.vy + 0.04, 2)
            case .square: p.vy = min(p.vy + 0.12, 4); p.rot += 0.35
            case .eraser: p.vy = min(p.vy + 0.32, 7); p.rot += 0.2
            }
            p.x += p.vx
            p.y += p.vy
            let size: CGFloat = p.kind == .poop ? 12 : 10
            if collides(p.x - size / 2, p.y - size / 2, size, size, beamsBelow: p.kind == .poop ? p.y - p.vy : nil)
                || p.y > LH + 20 || p.x < camX - 60 || p.x > camX + LW + 60 {
                p.alive = false
            }
            projs[i] = p
            guard p.alive else { continue }
            if p.friendly {
                for j in mobs.indices where mobs[j].alive {
                    let m = mobs[j]
                    guard overlaps(p.x - size / 2, p.y - size / 2, size, size, m.x, m.y, m.w, m.h) else { continue }
                    if m.kind == .boss {
                        damageBoss(j)
                    } else if p.kind == .laser || m.kind == .deadline || m.kind == .worker {
                        mobs[j].alive = false
                        NSSound(named: "Bottle")?.play()
                    }
                    projs[i].alive = false
                    break
                }
                continue
            }
            if invulnerable == 0 && overlaps(px, py, pw, ph, p.x - size / 2, p.y - size / 2, size, size) {
                projs[i].alive = false
                switch p.kind {
                case .tool: hurt("Colpito da una chiave inglese")
                case .poop: hurt("Centrato dall'alto")
                case .paper: hurt("Sommerso dai verbali")
                default: break
                }
                return
            }
        }
        projs.removeAll { !$0.alive }
    }

    private func hurt(_ why: String) {
        let fell = py > LH - 10 || why.contains("tombino") || why.contains("scavo")
        if mode == .boss {
            if fell { respawn() }
            invulnerable = 30
            return
        }
        if helmet && !fell {
            helmet = false
            invulnerable = 100
            say("IL CASCHETTO TI HA SALVATO!")
            NSSound(named: "Morse")?.play()
            return
        }
        if mode == .morph {
            if form >= 4 { end(.over, why + ", e la bistecca è finita"); return }
            form += 1
            let newH: CGFloat = form == 2 ? 16 : form == 4 ? 22 : 26
            py += ph - newH
            ph = newH
            NSSound(named: "Purr")?.play()
            say(["", "NUTRIA MUSCOLOSA! (F per sparare cotone)", "CRICETO!", "CAPRETTA!", "BISTECCA CON LE GAMBE… sbrigati!"][form])
            invulnerable = 100
            if fell { respawn() }
            return
        }
        lives -= 1
        cause = why
        NSSound(named: "Basso")?.play()
        if lives <= 0 {
            end(.over)
        } else {
            say(why.uppercased())
            respawn()
        }
    }

    // MARK: - Disegno: primitive

    private func ln(_ pts: [(CGFloat, CGFloat)], _ w: CGFloat = 1.3, _ color: NSColor? = nil) {
        guard let f = pts.first else { return }
        (color ?? white).setStroke()
        let b = NSBezierPath()
        b.lineWidth = w
        b.lineCapStyle = .round
        b.lineJoinStyle = .round
        b.move(to: NSPoint(x: f.0, y: f.1))
        for p in pts.dropFirst() { b.line(to: NSPoint(x: p.0, y: p.1)) }
        b.stroke()
    }

    private func box(_ c: NSColor, _ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat) {
        c.setFill()
        NSBezierPath.fill(NSRect(x: x, y: y, width: w, height: h))
    }

    private func frameRect(_ c: NSColor, _ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ lw: CGFloat = 1.2) {
        c.setStroke()
        let p = NSBezierPath(rect: NSRect(x: x, y: y, width: w, height: h))
        p.lineWidth = lw
        p.stroke()
    }

    private func oval(_ c: NSColor, _ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, stroke: Bool = false) {
        let p = NSBezierPath(ovalIn: NSRect(x: x, y: y, width: w, height: h))
        if stroke { c.setStroke(); p.lineWidth = 1.2; p.stroke() } else { c.setFill(); p.fill() }
    }

    private func text(_ s: String, _ size: CGFloat, _ x: CGFloat, _ y: CGFloat, medium: Bool = false, italic: Bool = false,
                      color: NSColor? = nil, center: Bool = false, kern: CGFloat = 1.2) {
        let font: NSFont = italic ? (NSFont(name: "HelveticaNeue-Italic", size: size) ?? Style.font(size)) : Style.font(size, medium: medium)
        let a = NSAttributedString(string: s, attributes: [.font: font, .foregroundColor: color ?? white, .kern: kern])
        let w = a.size().width
        a.draw(at: NSPoint(x: center ? x - w / 2 : x, y: y))
    }

    // MARK: - Disegno: sfondo (bosco, palazzi in costruzione, gru, studio, transenne)

    private var ground: CGFloat { return 16 * T }

    private func conifer(_ x: CGFloat, _ h: CGFloat, _ c: NSColor) {
        let g = ground
        ln([(x, g), (x, g - h * 0.25)], 1, c)
        ln([(x - h * 0.28, g - h * 0.25), (x, g - h), (x + h * 0.28, g - h * 0.25), (x - h * 0.28, g - h * 0.25)], 1, c)
        ln([(x - h * 0.2, g - h * 0.55), (x + h * 0.2, g - h * 0.55)], 0.8, c)
    }

    private func tree(_ x: CGFloat) {
        let c = NSColor(white: 1, alpha: 0.55), g = ground
        ln([(x, g), (x, g - 46)], 1.6, c)
        ln([(x, g - 30), (x + 10, g - 42)], 1.2, c)
        oval(c, x - 18, g - 76, 26, 26, stroke: true)
        oval(c, x - 4, g - 84, 26, 26, stroke: true)
        oval(c, x - 12, g - 60, 28, 22, stroke: true)
    }

    private func frameBuilding(_ x: CGFloat, _ w: CGFloat, _ floors: Int) {
        let c = NSColor(white: 1, alpha: 0.2), fh: CGFloat = 22, g = ground
        for f in 0...floors { ln([(x, g - CGFloat(f) * fh), (x + w, g - CGFloat(f) * fh)], 1, c) }
        var cx: CGFloat = 0
        while cx <= w { ln([(x + cx, g), (x + cx, g - CGFloat(floors) * fh)], 1, c); cx += 30 }
        let top = g - CGFloat(floors) * fh
        cx = 0
        while cx < w { ln([(x + cx, top), (x + cx + 15, top - fh)], 0.7, c); cx += 15 }
        ln([(x, top - fh), (x + w, top - fh)], 0.7, c)
    }

    private func crane(_ x: CGFloat, _ h: CGFloat, _ jib: CGFloat) {
        let c = NSColor(white: 1, alpha: 0.32), g = ground, top = g - h
        ln([(x - 5, g), (x - 5, top)], 1, c)
        ln([(x + 5, g), (x + 5, top)], 1, c)
        var y = g
        while y > top + 10 { ln([(x - 5, y), (x + 5, y - 12)], 0.7, c); y -= 12 }
        ln([(x - 40, top), (x + jib, top)], 1.2, c)
        ln([(x - 40, top + 6), (x + jib, top + 6)], 0.8, c)
        var k: CGFloat = -40
        while k < jib { ln([(x + k, top + 6), (x + k + 5, top)], 0.6, c); k += 10 }
        ln([(x, top - 18), (x + jib * 0.8, top)], 0.7, c)
        ln([(x, top - 18), (x - 40, top)], 0.7, c)
        box(c, x - 40, top + 6, 14, 10)
        let f = CGFloat(frames)
        let hx = x + jib * 0.65, sw = sin(f * 0.02 + x) * 3, hy = top + 60 + sin(f * 0.013 + x) * 20
        ln([(hx, top + 6), (hx + sw, hy)], 0.7, c)
        ln([(hx + sw - 4, hy), (hx + sw + 4, hy), (hx + sw, hy + 5)], 1, c)
    }

    private func studio(_ x: CGFloat) {
        let w = 13 * T, h = 7 * T, g = ground, y = g - h
        box(NSColor(white: 1, alpha: 0.06), x, y, w, h)
        frameRect(white, x, y, w, h, 1.4)
        box(NSColor(white: 1, alpha: 0.12), x, y, w, 26)
        if let logo = whiteLogo, logo.size.width > 0 {
            let lw = w - 30, lh = lw * logo.size.height / logo.size.width
            logo.draw(in: NSRect(x: x + 15, y: y + 13 - lh / 2, width: lw, height: lh), from: .zero, operation: .sourceOver,
                      fraction: 1, respectFlipped: true, hints: nil)
        } else {
            text("SIGNOROTTO + PARTNERS", 10, x + w / 2, y + 7, medium: true, center: true, kern: 2)
        }
        for r in 0..<3 {
            for k in 0..<6 where !(r == 2 && (k == 2 || k == 3)) {
                frameRect(NSColor(white: 1, alpha: 0.6), x + 14 + CGFloat(k) * 40, y + 38 + CGFloat(r) * 30, 26, 18, 1)
            }
        }
        frameRect(white, x + w / 2 - 18, g - 46, 36, 46)
        ln([(x + w / 2, g - 46), (x + w / 2, g)], 0.8)
        text("STUDIO", 7, x + w / 2, g - 56, center: true, kern: 2)
        text("\"l'as built è in archivio, in alto\"", 7, x + w / 2 + 26, g - 22, italic: true, color: NSColor(white: 1, alpha: 0.55), kern: 0.3)
    }

    private func barrier(_ x: CGFloat) {
        let g = ground, y = g - 16
        ln([(x + 2, g), (x + 4, y)], 1.2)
        ln([(x + 30, g), (x + 28, y)], 1.2)
        for k in 0..<4 { box(k % 2 == 1 ? NSColor.white : red, x + CGFloat(k) * 8, y, 8, 6) }
    }

    private func drawBackground() {
        let bx = camX * 0.5, g = ground
        for t in [8, 30, 52, 70, 95, 118, 140, 166, 190, 214, 236] as [CGFloat] {
            let x = t - bx
            if x > -40 && x < LW + 40 { conifer(x, 50 + CGFloat(Int(t) * 7 % 3) * 14, NSColor(white: 1, alpha: 0.18)) }
        }
        for (fx, w, fl) in [(470, 90, 5), (700, 120, 7), (980, 80, 4), (1230, 110, 6), (1500, 95, 8), (1760, 130, 5), (2000, 100, 6)] as [(CGFloat, CGFloat, Int)] {
            let x = fx - bx
            if x > -w - 20 && x < LW + 20 { frameBuilding(x, w, fl) }
        }
        for (cx, h, j) in [(560, 150, 120), (1080, 170, 140), (1600, 160, 110), (2060, 175, 130)] as [(CGFloat, CGFloat, CGFloat)] {
            let x = cx - bx
            if x > -j - 60 && x < LW + 60 { crane(x, h, j) }
        }
        for t in [1, 6, 12, 16, 22] as [CGFloat] {
            let x = t * T - camX
            if x > -40 && x < LW + 40 { tree(x) }
        }
        let sx = 26 * T - camX
        if sx > -300 && sx < LW + 20 { studio(sx) }
        for b in [OFF - 1.5, OFF + 12.2, OFF + 52.2, OFF + 81, OFF + 140.6] {
            let x = b * T - camX
            if x > -40 && x < LW + 10 { barrier(x) }
        }
        let cx = OFF * T - camX + 10
        if cx > -120 && cx < LW + 20 {
            ln([(cx, g), (cx, g - 70)], 1.4)
            box(NSColor(white: 1, alpha: 0.1), cx - 4, g - 98, 104, 30)
            frameRect(white, cx - 4, g - 98, 104, 30)
            text("CANTIERE", 10, cx + 48, g - 95, medium: true, center: true, kern: 2)
            text("vietato ai non addetti", 7, cx + 48, g - 81, color: NSColor(white: 1, alpha: 0.7), center: true, kern: 0.5)
        }
        // indizi dei livelli segreti
        let ax = (OFF + 88) * T - camX
        if ax > -100 && ax < LW + 10 {
            text("archivio ↑", 8, ax, 11 * T + 4, italic: true, color: NSColor(white: 1, alpha: 0.45), kern: 0.5)
            ln([(ax + 50, 11 * T), (ax + 95, 7 * T)], 0.6, NSColor(white: 1, alpha: 0.3))
        }
        let fx = (OFF + 109) * T - camX
        if fx > -100 && fx < LW + 10 {
            ln([(fx + 8, g), (fx + 8, g - 34)], 1.2)
            box(NSColor(white: 1, alpha: 0.08), fx - 14, g - 52, 64, 20)
            frameRect(white, fx - 14, g - 52, 64, 20, 1)
            text("fognatura", 7, fx + 18, g - 49, center: true, kern: 0.5)
            text("in collaudo →", 7, fx + 18, g - 41, color: NSColor(white: 1, alpha: 0.7), center: true, kern: 0.5)
        }
    }

    private func drawGrid() {
        NSColor(white: 1, alpha: 0.06).setStroke()
        let g = NSBezierPath()
        g.lineWidth = 0.5
        var x = -camX.truncatingRemainder(dividingBy: T)
        while x < LW { g.move(to: NSPoint(x: x, y: 0)); g.line(to: NSPoint(x: x, y: LH)); x += T }
        var y: CGFloat = 0
        while y < LH { g.move(to: NSPoint(x: 0, y: y)); g.line(to: NSPoint(x: LW, y: y)); y += T }
        g.stroke()
    }

    // MARK: - Disegno: mondo

    override func draw(_ dirtyRect: NSRect) {
        blue.setFill()
        NSBezierPath.fill(bounds)
        guard let ctx = NSGraphicsContext.current else { return }
        ctx.saveGraphicsState()
        let s = min(bounds.width / LW, bounds.height / LH)
        let t = NSAffineTransform()
        t.translateX(by: (bounds.width - LW * s) / 2, yBy: (bounds.height - LH * s) / 2)
        t.scale(by: s)
        t.concat()
        NSBezierPath(rect: NSRect(x: 0, y: 0, width: LW, height: LH)).addClip()

        switch phase {
        case .select:
            drawSelect()
        case .play:
            drawWorld()
            drawHUD()
        case .win:
            drawWorld()
            drawBanner("PERMESSO DI COSTRUIRE RILASCIATO",
                       "Timbri \(stamps)/\(totalStamps)  ·  segreti \(found.count)/2  ·  tempo \(time(frames))  ·  record \(time(UserDefaults.standard.integer(forKey: "cantiereBest2")))",
                       "Prossimamente: livello 2, il capo cantiere  ·  Invio per rigiocare  ·  Esc per cambiare giocatore")
        case .over:
            drawWorld()
            drawBanner("PRATICA RESPINTA", cause + ".", "Invio per riprovare  ·  Esc per cambiare giocatore")
        }
        ctx.restoreGraphicsState()
    }

    private func time(_ f: Int) -> String {
        let sec = f / 60
        return String(format: "%d:%02d", sec / 60, sec % 60)
    }

    private func drawTiles() {
        let c0 = max(0, Int(camX / T) - 1), c1 = Int((camX + LW) / T) + 1
        let f = CGFloat(frames)
        for (y, row) in map.enumerated() {
            for x in c0...c1 where x < row.count {
                let rx = CGFloat(x) * T - camX, ry = CGFloat(y) * T
                switch row[x] {
                case "#":
                    box(NSColor(white: 1, alpha: 0.10), rx, ry, T, T)
                    let h = NSColor(white: 1, alpha: 0.3)
                    ln([(rx, ry + T), (rx + T, ry)], 0.6, h)
                    ln([(rx, ry + T / 2), (rx + T / 2, ry)], 0.6, h)
                    ln([(rx + T / 2, ry + T), (rx + T, ry + T / 2)], 0.6, h)
                    if !isSolid(tile(x, y - 1)) { ln([(rx, ry), (rx + T, ry)], 1.2) }
                case "g":
                    box(NSColor(white: 1, alpha: 0.08), rx, ry, T, T)
                    if !isSolid(tile(x, y - 1)) {
                        ln([(rx, ry), (rx + T, ry)], 1.2)
                        var k: CGFloat = 2
                        while k < T { ln([(rx + k, ry), (rx + k + 1.5, ry - 4)], 0.8, NSColor(white: 1, alpha: 0.6)); k += 5 }
                    } else {
                        var k: CGFloat = 4
                        while k < T { oval(NSColor(white: 1, alpha: 0.2), rx + k, ry + 8, 2, 2); k += 8 }
                    }
                case "=":
                    frameRect(white, rx, ry + 0.5, T, 7, 1)
                    ln([(rx, ry + 4), (rx + T, ry + 4)], 0.6)
                case "o":
                    frameRect(white, rx + 4, ry + 4, 12, 12)
                    frameRect(white, rx + 7.5, ry + 7.5, 5, 5, 1)
                case "C":
                    box(yellow.withAlphaComponent(0.25), rx + 2, ry + 4, 16, 16)
                    frameRect(yellow, rx + 2, ry + 4, 16, 16, 1.4)
                    ln([(rx + 2, ry + 4), (rx + 18, ry + 20)], 0.8, yellow)
                    ln([(rx + 18, ry + 4), (rx + 2, ry + 20)], 0.8, yellow)
                    for k in 0..<3 {
                        let a = f * 0.08 + CGFloat(k) * 2.1
                        let sx = rx + 10 + cos(a) * 13, sy = ry + 10 + sin(a) * 11, s = 2 + sin(f * 0.2 + CGFloat(k)) * 1.5
                        ln([(sx - s, sy), (sx + s, sy)], 1, .white)
                        ln([(sx, sy - s), (sx, sy + s)], 1, .white)
                    }
                case "A":
                    let p = NSBezierPath(rect: NSRect(x: rx + 4, y: ry + 2, width: 12, height: 18))
                    p.setLineDash([2, 2], count: 2, phase: 0)
                    p.lineWidth = 1
                    NSColor(white: 1, alpha: 0.3).setStroke()
                    p.stroke()
                    text("AB", 5, rx + 10, ry + 8, color: NSColor(white: 1, alpha: 0.35), center: true, kern: 0.2)
                case "^":
                    for i in 0..<3 {
                        let bx = rx + CGFloat(i) * 6.66
                        ln([(bx, ry + T), (bx + 3.33, ry + 8), (bx + 6.66, ry + T)], 1.2, red)
                    }
                case "O", "S":
                    oval(NSColor(white: 0, alpha: 0.55), rx + 2, ry - 3, 16, 7)
                    ln([(rx + 1, ry), (rx + T - 1, ry)], 0.8, red)
                    oval(white, rx + T - 4, ry - 6, 12, 5, stroke: true)
                    if row[x] == "S" {
                        for k in 0..<3 {
                            let t = (f * 0.5 + CGFloat(k) * 12).truncatingRemainder(dividingBy: 36)
                            let c = NSColor(srgbRed: 0.59, green: 0.86, blue: 0.47, alpha: max(0, 0.6 - t / 60))
                            let kx = rx + 6 + CGFloat(k) * 4
                            ln([(kx, ry - 2 - t), (kx + 2, ry - 6 - t), (kx, ry - 10 - t)], 1, c)
                        }
                    }
                case "R":
                    ln([(rx + 4, ry + T), (rx + 7, ry + 2)], 1.4, red)
                    ln([(rx + 7, ry + 4), (rx + 13, ry + 8)], 1.4, red)
                    ln([(rx + 15, ry + 11), (rx + T, ry + 16)], 1.4, red)
                case "F":
                    ln([(rx + 4, ry + T), (rx + 4, ry + T - 90)], 1.5, bossDefeated ? white : faint)
                    if bossDefeated {
                        box(white, rx + 5, ry + T - 90, 120, 22)
                        text("PERMESSO DI COSTRUIRE", 8, rx + 11, ry + T - 84, medium: true, color: blue, kern: 1)
                    } else {
                        frameRect(faint, rx + 5, ry + T - 90, 120, 22, 1)
                        text("IN ISTRUTTORIA", 8, rx + 11, ry + T - 84, color: NSColor(white: 1, alpha: 0.4), kern: 1)
                    }
                default:
                    break
                }
            }
        }
    }

    private func drawWorld() {
        drawGrid()
        drawBackground()
        drawTiles()
        for m in mobs where m.alive { drawMob(m) }
        for p in projs where p.alive { drawProj(p) }
        if !(invulnerable > 0 && (invulnerable / 6) % 2 == 0) { drawPlayer(at: NSPoint(x: px - camX, y: py)) }
        if messageTimer > 0 {
            box(NSColor(srgbRed: 0.05, green: 0.16, blue: 0.31, alpha: 0.7), 0, 38, LW, 24)
            text(message, message.count > 44 ? 10 : 12, LW / 2, 43, medium: true, center: true, kern: 1.2)
        }
    }

    private func drawStick(x: CGFloat, y: CGFloat, h: CGFloat, armUp: Bool) {
        let neck = y + h * 0.36, hip = y + h * 0.7
        ln([(x, neck), (x, hip)], 1.6)
        ln([(x, neck + 3), (x - 5, neck + 9)], 1.6)
        ln(armUp ? [(x, neck + 3), (x + 6, neck - 5)] : [(x, neck + 3), (x + 5, neck + 9)], 1.6)
        ln([(x, hip), (x - 1, y + h)], 1.6)
        ln([(x, hip), (x + 1, y + h)], 1.6)
    }

    private func drawMob(_ m: Mob) {
        let x = m.x - camX, y = m.y, w = m.w, h = m.h, mx = x + w / 2
        if x < -80 || x > LW + 80 { return }
        switch m.kind {
        case .deadline:
            oval(red, x, y, 16, 16)
            ln([(x + 8, y + 8), (x + 8, y + 3)])
            ln([(x + 8, y + 8), (x + 8 + (m.vx > 0 ? 5 : -5), y + 8)])
        case .worker:
            oval(yellow, mx - 6, y, 12, 8)
            box(yellow, mx - 8, y + 6, 16, 2)
            oval(white, mx - 4, y + 7, 8, 8, stroke: true)
            drawStick(x: mx, y: y + 4, h: h - 4, armUp: m.cooldown < 20)
        case .roller:
            frameRect(white, x + 14, y + 4, 32, 14, 1.3)
            ln([(x + 30, y + 4), (x + 30, y - 6), (x + 42, y - 6), (x + 42, y + 4)])
            oval(red, x, y + 6, 22, 22)
            oval(white, x + 34, y + 16, 12, 12, stroke: true)
            let a = m.anim * 0.1 * (m.vx > 0 ? 1 : -1)
            ln([(x + 11 + cos(a) * 9, y + 17 + sin(a) * 9), (x + 11 - cos(a) * 9, y + 17 - sin(a) * 9)])
        case .digger:
            let d: CGFloat = m.vx > 0 ? 1 : -1, sw = sin(m.anim * 0.06) * 6
            frameRect(white, mx - 12, y + 6, 24, 18, 1.3)
            let tr = NSBezierPath(roundedRect: NSRect(x: x + 6, y: y + h - 10, width: w - 12, height: 10), xRadius: 5, yRadius: 5)
            tr.lineWidth = 1.3
            white.setStroke()
            tr.stroke()
            let bk = (mx + 34 * d, y + 18 + sw)
            ln([(mx + 12 * d, y + 10), (mx + 26 * d, y - 4 + sw), bk], 2, red)
            ln([bk, (bk.0 + 6 * d, bk.1 + 2), (bk.0 + 2 * d, bk.1 + 8)], 2, red)
        case .boss:
            let c = m.hit > 0 && (m.hit / 5) % 2 == 0 ? red : white
            oval(c, mx - 8, y, 16, 16, stroke: true)
            ln([(mx - 6, y + 6), (mx - 2, y + 6)], 1, c)
            ln([(mx + 2, y + 6), (mx + 6, y + 6)], 1, c)
            frameRect(c, mx - 9, y + 17, 18, 18, 1.5)
            ln([(mx, y + 17), (mx - 2, y + 28), (mx, y + 31), (mx + 2, y + 28), (mx, y + 17)], 1, red)
            let d: CGFloat = m.vx > 0 ? 1 : -1, bxx = mx + (d > 0 ? 10 : -22)
            frameRect(c, bxx, y + 18, 12, 15, 1)
            ln([(bxx + 3, y + 23), (bxx + 9, y + 23)], 0.8, c)
            ln([(bxx + 3, y + 27), (bxx + 9, y + 27)], 0.8, c)
            let s = sin(m.anim * 0.2) * 3
            ln([(mx - 4, y + 35), (mx - 5 + s, y + h)], 1.8, c)
            ln([(mx + 4, y + 35), (mx + 5 - s, y + h)], 1.8, c)
            if bossActive {
                for i in 0..<3 { box(i < m.hp ? red : NSColor(white: 1, alpha: 0.25), mx - 13 + CGFloat(i) * 9, y - 10, 7, 4) }
            }
        }
    }

    private func drawProj(_ p: Proj) {
        let x = p.x - camX, y = p.y
        switch p.kind {
        case .tool:
            let dx = cos(p.rot) * 6, dy = sin(p.rot) * 6
            ln([(x - dx, y - dy), (x + dx, y + dy)], 2.2)
            oval(white, x + dx - 2.5, y + dy - 2.5, 5, 5, stroke: true)
        case .poop:
            oval(brown, x - 6, y, 12, 5)
            oval(brown, x - 4.5, y - 3.5, 9, 5)
            oval(brown, x - 3, y - 6.5, 6, 4.5)
            oval(brown, x - 1, y - 9, 2.5, 3.5)
        case .paper:
            box(white, x - 5, y - 6, 10, 12)
            ln([(x - 3, y - 2), (x + 3, y - 2)], 0.7, blue)
            ln([(x - 3, y + 1), (x + 3, y + 1)], 0.7, blue)
            oval(red, x + 1, y + 1, 4, 4, stroke: true)
        case .laser:
            ln([(x - p.vx * 3, y - 1.5), (x, y - 1.5)], 2, red)
            ln([(x - p.vx * 3, y + 1.5), (x, y + 1.5)], 2, red)
        case .cotton:
            oval(.white, x - 5, y - 4, 7, 7)
            oval(.white, x - 1, y - 5, 6, 6)
            oval(.white, x - 3, y - 1, 7, 6)
        case .pencil:
            let d: CGFloat = p.vx > 0 ? 1 : -1
            ln([(x - 7 * d, y), (x + 3 * d, y)], 3, yellow)
            ln([(x - 9 * d, y), (x - 7 * d, y)], 3, pink)
            ln([(x + 3 * d, y - 1.5), (x + 8 * d, y), (x + 3 * d, y + 1.5)], 1.2, NSColor(srgbRed: 0.91, green: 0.82, blue: 0.66, alpha: 1))
            ln([(x + 7 * d, y), (x + 8 * d, y)], 1.5, .darkGray)
        case .square:
            func r(_ a: CGFloat) -> (CGFloat, CGFloat) { return (x + cos(p.rot + a) * 8, y + sin(p.rot + a) * 8) }
            ln([r(0), r(.pi * 0.5), r(.pi * 1.25), r(0)], 1.4)
        case .eraser:
            NSGraphicsContext.saveGraphicsState()
            let t = NSAffineTransform()
            t.translateX(by: x, yBy: y)
            t.rotate(byRadians: p.rot)
            t.concat()
            box(pink, -5, -3, 10, 6)
            box(NSColor(srgbRed: 0.23, green: 0.44, blue: 0.71, alpha: 1), -1, -3, 4, 6)
            NSGraphicsContext.restoreGraphicsState()
        }
    }

    private func drawHead(_ person: Person?, in r: NSRect) {
        if let img = person?.face {
            img.draw(in: r, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
            frameRect(white, r.minX + 0.5, r.minY + 0.5, r.width - 1, r.height - 1, 1)
        } else {
            box(white, r.minX, r.minY, r.width, r.height)
            let a = NSAttributedString(string: Style.initials(person?.name ?? "?"),
                                       attributes: [.font: Style.font(r.height * 0.45, medium: true), .foregroundColor: blue])
            let sz = a.size()
            a.draw(at: NSPoint(x: r.midX - sz.width / 2, y: r.midY - sz.height / 2))
        }
    }

    private func hardHat(_ x: CGFloat, _ y: CGFloat, _ s: CGFloat) {
        NSGraphicsContext.saveGraphicsState()
        NSBezierPath(rect: NSRect(x: x - 4, y: y - s, width: s + 8, height: s + 2)).addClip()
        oval(yellow, x - s * 0.05, y - s * 0.4, s * 1.1, s * 0.84)
        NSGraphicsContext.restoreGraphicsState()
        box(yellow, x - 3, y + 1, s + 6, 2.5)
    }

    private func drawPlayer(at p: NSPoint) {
        let person = people.indices.contains(selected) ? people[selected] : nil
        if mode == .morph && form > 0 {
            drawCreature(at: p, person: person)
            return
        }
        let cx = p.x + pw / 2
        if mode == .boss {
            red.setFill()
            let cape = NSBezierPath()
            cape.move(to: NSPoint(x: cx, y: p.y + 16))
            cape.line(to: NSPoint(x: cx - facing * 14, y: p.y + 26 + sin(CGFloat(frames) * 0.3) * 2))
            cape.line(to: NSPoint(x: cx - facing * 4, y: p.y + 26))
            cape.close()
            cape.fill()
        }
        drawHead(person, in: NSRect(x: p.x - 2, y: p.y - 2, width: 18, height: 18))
        if helmet { hardHat(p.x - 2, p.y - 2, 18) }
        let swing = onGround ? sin(stepPhase) * 4 : 3
        ln([(cx, p.y + 16), (cx, p.y + 21)], 1.6)
        ln([(cx, p.y + 18), (cx - 4, p.y + 21 + swing * 0.3)], 1.6)
        ln([(cx, p.y + 18), (cx + 4, p.y + 21 - swing * 0.3)], 1.6)
        ln([(cx, p.y + 21), (cx - 1 + swing, p.y + ph)], 1.6)
        ln([(cx, p.y + 21), (cx + 1 - swing, p.y + ph)], 1.6)
        ln([(cx - 6 * facing, p.y + 17), (cx + 6 * facing, p.y + 20)], 2.4)     // rotolo delle tavole
    }

    private func drawCreature(at p: NSPoint, person: Person?) {
        let cx = p.x + pw / 2, bottom = p.y + ph, d = facing
        let ls = onGround ? sin(stepPhase) * 3 : 2
        switch form {
        case 1:
            let fur = NSColor(srgbRed: 0.45, green: 0.32, blue: 0.20, alpha: 1)
            oval(fur, cx - 11, p.y + 10, 22, 14)
            oval(fur, cx - 15, p.y + 11, 9, 9)
            oval(fur, cx + 6, p.y + 11, 9, 9)
            ln([(cx - d * 10, p.y + 20), (cx - d * 22, p.y + 24 + ls)], 3, NSColor(srgbRed: 0.30, green: 0.22, blue: 0.15, alpha: 1))
            ln([(cx - 5, p.y + 23), (cx - 6 + ls, bottom)], 2.2)
            ln([(cx + 5, p.y + 23), (cx + 6 - ls, bottom)], 2.2)
            drawHead(person, in: NSRect(x: cx - 7, y: p.y - 2, width: 14, height: 14))
            box(NSColor(srgbRed: 0.95, green: 0.55, blue: 0.10, alpha: 1), cx + d * 3 - 2, p.y + 11, 4, 4)
        case 2:
            let c = NSColor(srgbRed: 0.93, green: 0.74, blue: 0.50, alpha: 1)
            oval(c, cx - 9, p.y + 2, 18, 14)
            oval(c, cx - 8, p.y - 1, 5, 5)
            oval(c, cx + 3, p.y - 1, 5, 5)
            drawHead(person, in: NSRect(x: cx - 4 + d * 3, y: p.y + 3, width: 8, height: 8))
        case 3:
            oval(white, cx - 10, p.y + 10, 20, 10)
            for (i, lx) in [cx - 7, cx - 3, cx + 3, cx + 7].enumerated() {
                ln([(lx, p.y + 18), (lx + (i % 2 == 0 ? ls : -ls), bottom)], 1.6)
            }
            drawHead(person, in: NSRect(x: cx + d * 6 - 6, y: p.y, width: 12, height: 12))
            ln([(cx + d * 3, p.y + 1), (cx - d * 2, p.y - 6)], 1.6)
            ln([(cx + d * 8, p.y + 1), (cx + d * 4, p.y - 6)], 1.6)
            ln([(cx + d * 6, p.y + 12), (cx + d * 6, p.y + 16)], 1.4)
        default:
            let k = CGFloat(min(rotting, rotLimit)) / CGFloat(rotLimit)
            NSColor(srgbRed: 0.80 * (1 - k) + 0.08 * k, green: 0.22 * (1 - k) + 0.05 * k, blue: 0.22 * (1 - k) + 0.04 * k, alpha: 1).setFill()
            let s = NSBezierPath()
            s.move(to: NSPoint(x: cx - 11, y: p.y + 6))
            s.curve(to: NSPoint(x: cx + 11, y: p.y + 4), controlPoint1: NSPoint(x: cx - 6, y: p.y - 4), controlPoint2: NSPoint(x: cx + 6, y: p.y - 2))
            s.curve(to: NSPoint(x: cx - 11, y: p.y + 6), controlPoint1: NSPoint(x: cx + 16, y: p.y + 18), controlPoint2: NSPoint(x: cx - 14, y: p.y + 20))
            s.fill()
            ln([(cx - 8, p.y + 6), (cx + 2, p.y + 3), (cx + 9, p.y + 6)], 1.4, NSColor(white: 1, alpha: 0.85 * (1 - k)))
            oval(white, cx + 1, p.y + 7, 5, 5, stroke: true)
            ln([(cx - 4, p.y + 15), (cx - 5 + ls, bottom)], 1.6)
            ln([(cx + 4, p.y + 15), (cx + 5 - ls, bottom)], 1.6)
            if k > 0.5 {
                for i in 0..<Int(k * 5) {
                    let a = CGFloat(frames) * 0.2 + CGFloat(i) * 1.7
                    oval(.black, cx + cos(a) * 14, p.y + 4 + sin(a * 1.3) * 8, 2.5, 2.5)
                }
            }
        }
        if helmet { hardHat(cx - 7, p.y - 2, 14) }
    }

    private func drawHUD() {
        box(deep, 0, 0, LW, 26)
        let name = people.indices.contains(selected) ? people[selected].name : ""
        text("D.L. " + name.uppercased(), 10, 12, 7, medium: true)
        text("TIMBRI  \(stamps)/\(totalStamps)", 10, 200, 7)
        switch mode {
        case .boss:
            text("VOLO (↑)  LASER (F)", 10, 320, 7, color: red)
        case .morph:
            let forms = ["UMANO (F)", "NUTRIA (F)", "CRICETO", "CAPRETTA", "BISTECCA"]
            text("FORMA  " + forms[form], 10, 320, 7, color: form == 4 ? red : nil)
        case .normal:
            text("VITE  " + String(repeating: "■ ", count: max(lives, 0)), 10, 320, 7)
        }
        if helmet { text("CASCHETTO", 10, 440, 7, medium: true, color: yellow) }
        text(time(frames) + (musicOn ? "  ♪" : ""), 10, 560, 7)
    }

    private func drawBanner(_ title: String, _ subtitle: String, _ hint: String) {
        box(deep, 0, 120, LW, 120)
        ln([(0, 120.5), (LW, 120.5)], 0.8)
        ln([(0, 239.5), (LW, 239.5)], 0.8)
        text(title, title.count > 20 ? 20 : 26, LW / 2, 142, medium: true, center: true, kern: 2.5)
        text(subtitle, 11, LW / 2, 186, center: true, kern: 0.6)
        text(hint, 9, LW / 2, 210, color: NSColor(white: 1, alpha: 0.6), center: true, kern: 0.6)
    }

    private func drawSelect() {
        camX = 0
        drawGrid()
        drawBackground()
        box(NSColor(srgbRed: 0.05, green: 0.16, blue: 0.31, alpha: 0.55), 0, 40, LW, 270)
        text("CANTIERE", 34, LW / 2, 56, medium: true, center: true, kern: 8)
        text("Sei il Direttore dei Lavori. Dal bosco al permesso di costruire.", 11, LW / 2, 104,
             color: NSColor(white: 1, alpha: 0.75), center: true, kern: 0.6)
        // personaggio scelto: clic per il menu a tendina con tutte le persone
        let person = people.indices.contains(selected) ? people[selected] : nil
        frameRect(NSColor(white: 1, alpha: 0.5), LW / 2 - 150, 140, 300, 110, 1)
        drawHead(person, in: NSRect(x: LW / 2 - 135, y: 155, width: 80, height: 80))
        text(person?.name ?? "", 16, LW / 2 - 40, 170, medium: true, kern: 0.4)
        text(selected == 0 ? "sei tu" : "giocatore scelto", 9, LW / 2 - 40, 194, color: NSColor(white: 1, alpha: 0.6), kern: 0.6)
        text("cambia personaggio  ▾", 10, LW / 2 - 40, 222, medium: true, kern: 0.8)
        box(.white, LW / 2 - 90, 262, 180, 30)
        text("GIOCA  (Invio)", 12, LW / 2, 270, medium: true, color: blue, center: true, kern: 2)
        text("← →  corri  ·  ↑ / spazio  salta  ·  F  tira matite, squadre e gomme  ·  M  musica  ·  Esc  esci", 9,
             LW / 2, 326, color: NSColor(white: 1, alpha: 0.6), center: true, kern: 0.5)
    }
}
