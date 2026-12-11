import Cocoa

// Easter egg "Cantiere": platform originale in stile cianografia.
// Si apre scrivendo "cantiere di merda" in una chat. Sei il Direttore dei Lavori;
// la testa dell'omino è la foto (ritagliata sul volto) della persona scelta.
// Livello 1: boss il tecnico comunale. Traguardo: Permesso di costruire.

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

final class GameView: NSView {
    private let LW: CGFloat = 640
    private let LH: CGFloat = 360
    private let T: CGFloat = 20

    // # solaio  = trave (attraversabile da sotto)  o timbro  x scadenza  w operaio  r rullo  e ruspa
    // O tombino aperto  R parapetto rotto  ^ chiodi  P partenza  B boss  F traguardo
    private static let levelSource: [String] = [
        "                                                                                                                                                                            ",
        "                                                                                                                                                                            ",
        "                                                                                                                                                                            ",
        "                                                                                                                                                                            ",
        "                                                                                                                                                                            ",
        "                                                                                                                                                                            ",
        "                                                                                                                                                                            ",
        "                                                                                                                                                                            ",
        "                 oo                                                       oo                 o                   oo                                                         ",
        "                ====                                    xoo              ====               ===                 ====                                                        ",
        "                                    oo                 =====                                                                    o                   o           o           ",
        "           ooR                     ====       ow                    o R                 ow                 o R                 ##  R ow           =====       =====         ",
        "         =====                              =====  o              =====               =====              =====                 ##  =====                                    ",
        "                               o                  ##         o                                  o                            ####                                           ",
        "                              ###                 ##                                           ###                           ####                                           ",
        "  P  o o            x      o  ###    w          x ##                r         ^^          x    ###        e         w     o  ####       x                   B           F   ",
        "##############O#######   ###############   ###########O###   #  ############O###   #################   ##########O####   ##########O######   ###############################",
        "######################   ###############   ###############   #  ################   #################   ###############   #################   ###############################",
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
    }
    private enum ProjKind { case tool, poop, paper }
    private struct Proj {
        var kind: ProjKind
        var x: CGFloat, y: CGFloat, vx: CGFloat, vy: CGFloat
        var rot: CGFloat = 0
        var alive = true
    }
    private struct Person { let id: String; let name: String; let face: NSImage? }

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
    private let pw: CGFloat = 14, ph: CGFloat = 26

    private let blue = NSColor(srgbRed: 0.106, green: 0.29, blue: 0.53, alpha: 1)
    private let deep = NSColor(srgbRed: 0.086, green: 0.247, blue: 0.467, alpha: 0.9)
    private let white = NSColor(white: 1, alpha: 0.92)
    private let red = Style.accent
    private let yellow = NSColor(srgbRed: 0.98, green: 0.78, blue: 0.20, alpha: 1)
    private let brown = NSColor(srgbRed: 0.47, green: 0.31, blue: 0.16, alpha: 1)

    override var isFlipped: Bool { return true }
    override var acceptsFirstResponder: Bool { return true }

    func start() {
        let core = AppCore.shared
        var list = [Person(id: core.myId, name: core.myName, face: core.avatar(core.myId).flatMap { Photo.blueprint($0) })]
        for p in core.sortedPeers() {
            list.append(Person(id: p.id, name: p.name, face: core.avatar(p.id).flatMap { Photo.blueprint($0) }))
        }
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
    }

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
                    startY = floorY - ph
                    map[y][x] = " "
                case "x":
                    mobs.append(Mob(kind: .deadline, x: gx + 2, y: floorY - 16, w: 16, h: 16, vx: -0.8))
                    map[y][x] = " "
                case "w":
                    mobs.append(Mob(kind: .worker, x: gx + 3, y: floorY - 28, w: 14, h: 28, vx: 0, cooldown: 90 + x % 60))
                    map[y][x] = " "
                case "r":
                    mobs.append(Mob(kind: .roller, x: gx, y: floorY - 28, w: 48, h: 28, vx: 0.6))
                    map[y][x] = " "
                case "e":
                    mobs.append(Mob(kind: .digger, x: gx, y: floorY - 36, w: 56, h: 36, vx: -0.5))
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
        bossDefeated = false
        bossActive = false
        checkX = startX
        respawn()
    }

    private func respawn() {
        px = checkX
        py = startY
        vx = 0
        vy = 0
        invulnerable = 100
        projs.removeAll { $0.kind != .poop }
    }

    // MARK: - Tastiera

    override func keyDown(with event: NSEvent) {
        let k = event.keyCode
        switch phase {
        case .select:
            let n = max(people.count, 1)
            if k == 126 || k == 13 { selected = (selected - 1 + n) % n }
            if k == 125 || k == 1 { selected = (selected + 1) % n }
            if k == 36 || k == 49 { resetLevel(); phase = .play }
            if k == 53 { window?.performClose(nil) }
            needsDisplay = true
        case .play:
            keys.insert(k)
            if k == 53 { phase = .select; needsDisplay = true }
        case .win, .over:
            if k == 36 || k == 49 { resetLevel(); phase = .play }
            if k == 53 { phase = .select }
            needsDisplay = true
        }
    }

    override func keyUp(with event: NSEvent) {
        keys.remove(event.keyCode)
    }

    private func pressed(_ codes: UInt16...) -> Bool {
        return codes.contains { keys.contains($0) }
    }

    // MARK: - Mappa

    private func tile(_ tx: Int, _ ty: Int) -> Character {
        guard ty >= 0, ty < map.count, tx >= 0, tx < map[ty].count else { return " " }
        return map[ty][tx]
    }

    private func standable(_ tx: Int, _ ty: Int) -> Bool {
        let c = tile(tx, ty)
        return c == "#" || c == "="
    }

    /// Solai sempre pieni; travi solo per chi scende e stava sopra (beamsBelow = quota dei piedi prima).
    private func collides(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, beamsBelow: CGFloat? = nil) -> Bool {
        let x0 = Int(floor(x / T)), x1 = Int(floor((x + w - 0.01) / T))
        let y0 = max(0, Int(floor(y / T))), y1 = Int(floor((y + h - 0.01) / T))
        if y1 < y0 { return false }
        for ty in y0...y1 {
            for tx in x0...x1 {
                if tx < 0 { return true }
                let c = tile(tx, ty)
                if c == "#" { return true }
                if c == "=", let feet = beamsBelow, CGFloat(ty) * T >= feet - 0.5 { return true }
            }
        }
        return false
    }

    private func overlaps(_ ax: CGFloat, _ ay: CGFloat, _ aw: CGFloat, _ ah: CGFloat,
                          _ bx: CGFloat, _ by: CGFloat, _ bw: CGFloat, _ bh: CGFloat) -> Bool {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by
    }

    private func say(_ s: String) {
        message = s
        messageTimer = 150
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
        spawnPoop()

        if py > LH + 40 { hurt("Caduto nello scavo"); return }
        if px > 40 * T && checkX < 40 * T { checkX = 40 * T }      // punti di ripartenza
        if px > 83 * T && checkX < 84 * T { checkX = 84 * T }
        if px > 121 * T && checkX < 122 * T { checkX = 122 * T }
        if !bossActive && px > 143 * T {
            bossActive = true
            say("SOPRALLUOGO DEL TECNICO COMUNALE!")
            NSSound(named: "Sosumi")?.play()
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
        vx = max(-2.8, min(2.8, vx))
        if abs(vx) < 0.05 { vx = 0 }
        var nx = px + vx
        if collides(nx, py, pw, ph) {
            nx = vx > 0 ? floor((nx + pw) / T) * T - pw - 0.01 : floor(nx / T + 1) * T + 0.01
            vx = 0
        }
        // nell'arena non si torna indietro
        let minX: CGFloat = bossActive ? 142 * T : 0
        px = max(minX, nx)

        if pressed(126, 49, 13) && onGround {
            vy = -10.5
            onGround = false
            NSSound(named: "Pop")?.play()
        }
        if !pressed(126, 49, 13) && vy < -3 { vy += 0.6 }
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
        py = ny
        if onGround && vx != 0 { stepPhase += abs(vx) * 0.12 }
    }

    private func touchTiles() {
        let pts = [(px + 2, py + 3), (px + pw - 2, py + 3), (px + 2, py + ph - 2), (px + pw - 2, py + ph - 2), (px + pw / 2, py + ph / 2)]
        for (cx, cy) in pts {
            let tx = Int(floor(cx / T)), ty = Int(floor(cy / T))
            switch tile(tx, ty) {
            case "o":
                map[ty][tx] = " "
                stamps += 1
                NSSound(named: "Tink")?.play()
            case "^":
                hurt("Chiodo nella scarpa"); return
            case "O":
                hurt("Caduto in un tombino aperto"); return
            case "R":
                hurt("Appoggiato a un parapetto rotto"); return
            case "F":
                guard bossDefeated else { continue }
                phase = .win
                NSSound(named: "Glass")?.play()
                let best = UserDefaults.standard.integer(forKey: "cantiereBest1")
                if best == 0 || frames < best { UserDefaults.standard.set(frames, forKey: "cantiereBest1") }
                needsDisplay = true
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
        if wall || gap { m.vx = -m.vx } else { m.x = nextX }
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
            case .roller:
                if invulnerable == 0 { hurt("Spianato dal rullo"); return }
            case .digger:
                if invulnerable == 0 { hurt("Caricato dalla ruspa"); return }
            case .boss:
                if stomp && mobs[i].hit == 0 {
                    mobs[i].hp -= 1
                    mobs[i].hit = 60
                    mobs[i].vx *= 1.35
                    vy = -9
                    NSSound(named: "Funk")?.play()
                    if mobs[i].hp <= 0 {
                        mobs[i].alive = false
                        bossDefeated = true
                        say("PRATICA APPROVATA: VAI A RITIRARE IL PERMESSO!")
                        NSSound(named: "Hero")?.play()
                    } else {
                        say(mobs[i].hp == 2 ? "\"Mancano due tavole!\"" : "\"Integrazione documentale!\"")
                    }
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
            case .tool:
                p.vy = min(p.vy + 0.3, 8); p.rot += 0.3
            case .poop:
                p.vy = min(p.vy + 0.18, 4.5)
            case .paper:
                p.vy = min(p.vy + 0.12, 2.2); p.rot = sin(CGFloat(frames) * 0.2) * 0.4
            }
            p.x += p.vx
            p.y += p.vy
            let size: CGFloat = p.kind == .poop ? 12 : 10
            if collides(p.x - size / 2, p.y - size / 2, size, size, beamsBelow: p.kind == .poop ? p.y - p.vy : nil)
                || p.y > LH + 20 || p.x < camX - 60 || p.x > camX + LW + 60 {
                p.alive = false
            }
            projs[i] = p
            if p.alive && invulnerable == 0 && overlaps(px, py, pw, ph, p.x - size / 2, p.y - size / 2, size, size) {
                projs[i].alive = false
                switch p.kind {
                case .tool: hurt("Colpito da una chiave inglese")
                case .poop: hurt("Centrato dall'alto")
                case .paper: hurt("Sommerso dai verbali")
                }
                return
            }
        }
        projs.removeAll { !$0.alive }
    }

    private func spawnPoop() {
        poopTimer -= 1
        guard poopTimer <= 0 else { return }
        poopTimer = Int.random(in: 110...200)
        let x = camX + CGFloat.random(in: 80...(LW - 40))
        projs.append(Proj(kind: .poop, x: x, y: -10, vx: 0, vy: 0))
    }

    private func hurt(_ why: String) {
        lives -= 1
        cause = why
        NSSound(named: "Basso")?.play()
        if lives <= 0 {
            phase = .over
        } else {
            say(why.uppercased())
            respawn()
        }
        needsDisplay = true
    }

    // MARK: - Disegno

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
                       "Timbri \(stamps)/\(totalStamps)  ·  tempo \(time(frames))  ·  record \(time(UserDefaults.standard.integer(forKey: "cantiereBest1")))",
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

    private func text(_ s: String, _ size: CGFloat, _ p: NSPoint, medium: Bool = false, color: NSColor? = nil,
                      center: Bool = false, kern: CGFloat = 1.2) {
        let a = NSAttributedString(string: s, attributes: [.font: Style.font(size, medium: medium),
                                                           .foregroundColor: color ?? white, .kern: kern])
        let w = a.size().width
        a.draw(at: NSPoint(x: center ? p.x - w / 2 : p.x, y: p.y))
    }

    private func line(_ pts: [NSPoint], width: CGFloat = 1.3, color: NSColor? = nil, close: Bool = false) {
        guard let f = pts.first else { return }
        (color ?? white).setStroke()
        let b = NSBezierPath()
        b.lineWidth = width
        b.lineCapStyle = .round
        b.lineJoinStyle = .round
        b.move(to: f)
        for p in pts.dropFirst() { b.line(to: p) }
        if close { b.close() }
        b.stroke()
    }

    private func drawGrid() {
        NSColor(white: 1, alpha: 0.07).setStroke()
        let g = NSBezierPath()
        g.lineWidth = 0.5
        var x = -camX.truncatingRemainder(dividingBy: T)
        while x < LW { g.move(to: NSPoint(x: x, y: 0)); g.line(to: NSPoint(x: x, y: LH)); x += T }
        var y: CGFloat = 0
        while y < LH { g.move(to: NSPoint(x: 0, y: y)); g.line(to: NSPoint(x: LW, y: y)); y += T }
        g.stroke()
    }

    private func drawWorld() {
        drawGrid()
        let c0 = max(0, Int(camX / T) - 1), c1 = Int((camX + LW) / T) + 1
        for (y, row) in map.enumerated() {
            for x in c0...c1 where x < row.count {
                let r = NSRect(x: CGFloat(x) * T - camX, y: CGFloat(y) * T, width: T, height: T)
                switch row[x] {
                case "#":
                    NSColor(white: 1, alpha: 0.10).setFill()
                    NSBezierPath.fill(r)
                    line([NSPoint(x: r.minX, y: r.maxY), NSPoint(x: r.maxX, y: r.minY)], width: 0.6, color: NSColor(white: 1, alpha: 0.3))
                    line([NSPoint(x: r.minX, y: r.midY), NSPoint(x: r.midX, y: r.minY)], width: 0.6, color: NSColor(white: 1, alpha: 0.3))
                    line([NSPoint(x: r.midX, y: r.maxY), NSPoint(x: r.maxX, y: r.midY)], width: 0.6, color: NSColor(white: 1, alpha: 0.3))
                    if tile(x, y - 1) != "#" { line([NSPoint(x: r.minX, y: r.minY), NSPoint(x: r.maxX, y: r.minY)], width: 1.2) }
                case "=":
                    let b = NSRect(x: r.minX, y: r.minY, width: T, height: 8)
                    white.setStroke()
                    let p = NSBezierPath(rect: b.insetBy(dx: 0, dy: 0.5))
                    p.lineWidth = 1
                    p.stroke()
                    line([NSPoint(x: b.minX, y: b.midY), NSPoint(x: b.maxX, y: b.midY)], width: 0.6)
                case "o":
                    let st = NSRect(x: r.midX - 6, y: r.midY - 6, width: 12, height: 12)
                    white.setStroke()
                    let p = NSBezierPath(rect: st)
                    p.lineWidth = 1.2
                    p.stroke()
                    NSBezierPath(rect: st.insetBy(dx: 3.5, dy: 3.5)).stroke()
                case "^":
                    for i in 0..<3 {
                        let bx = r.minX + CGFloat(i) * 6.66
                        line([NSPoint(x: bx, y: r.maxY), NSPoint(x: bx + 3.33, y: r.minY + 8), NSPoint(x: bx + 6.66, y: r.maxY)], width: 1.2, color: red)
                    }
                case "O":
                    // tombino aperto: buco nero con il coperchio spostato accanto
                    NSColor(white: 0, alpha: 0.55).setFill()
                    NSBezierPath(ovalIn: NSRect(x: r.minX + 2, y: r.minY - 3, width: 16, height: 7)).fill()
                    line([NSPoint(x: r.minX + 1, y: r.minY), NSPoint(x: r.maxX - 1, y: r.minY)], width: 0.8, color: red)
                    white.setStroke()
                    NSBezierPath(ovalIn: NSRect(x: r.maxX - 4, y: r.minY - 6, width: 12, height: 5)).stroke()
                case "R":
                    // parapetto rotto: montante storto e corrente spezzato
                    line([NSPoint(x: r.minX + 4, y: r.maxY), NSPoint(x: r.minX + 7, y: r.minY + 2)], width: 1.4, color: red)
                    line([NSPoint(x: r.minX + 7, y: r.minY + 4), NSPoint(x: r.minX + 13, y: r.minY + 8)], width: 1.4, color: red)
                    line([NSPoint(x: r.minX + 15, y: r.minY + 11), NSPoint(x: r.maxX, y: r.minY + 16)], width: 1.4, color: red)
                case "F":
                    line([NSPoint(x: r.minX + 4, y: r.maxY), NSPoint(x: r.minX + 4, y: r.maxY - 90)], width: 1.5,
                         color: bossDefeated ? white : NSColor(white: 1, alpha: 0.3))
                    let flag = NSRect(x: r.minX + 5, y: r.maxY - 90, width: 120, height: 22)
                    if bossDefeated {
                        white.setFill()
                        NSBezierPath.fill(flag)
                        text("PERMESSO DI COSTRUIRE", 8, NSPoint(x: flag.minX + 6, y: flag.minY + 6), medium: true, color: blue, kern: 1)
                    } else {
                        NSColor(white: 1, alpha: 0.3).setStroke()
                        NSBezierPath(rect: flag).stroke()
                        text("IN ISTRUTTORIA", 8, NSPoint(x: flag.minX + 6, y: flag.minY + 6), color: NSColor(white: 1, alpha: 0.4), kern: 1)
                    }
                default:
                    break
                }
            }
        }

        for m in mobs where m.alive { drawMob(m) }
        for p in projs where p.alive { drawProj(p) }
        drawPlayer(at: NSPoint(x: px - camX, y: py), blink: invulnerable > 0 && (invulnerable / 6) % 2 == 0)

        if messageTimer > 0 {
            text(message, 12, NSPoint(x: LW / 2, y: 44), medium: true, center: true, kern: 1.5)
        }
    }

    private func drawStickFigure(x: CGFloat, y: CGFloat, h: CGFloat, color: NSColor, swing: CGFloat, armUp: Bool) {
        let cx = x
        let neck = y + h * 0.36
        let hip = y + h * 0.7
        line([NSPoint(x: cx, y: neck), NSPoint(x: cx, y: hip)], width: 1.6, color: color)
        line([NSPoint(x: cx, y: neck + 3), NSPoint(x: cx - 5, y: neck + 9 + swing * 0.3)], width: 1.6, color: color)
        if armUp {
            line([NSPoint(x: cx, y: neck + 3), NSPoint(x: cx + 6, y: neck - 5)], width: 1.6, color: color)
        } else {
            line([NSPoint(x: cx, y: neck + 3), NSPoint(x: cx + 5, y: neck + 9 - swing * 0.3)], width: 1.6, color: color)
        }
        line([NSPoint(x: cx, y: hip), NSPoint(x: cx - 1 + swing, y: y + h)], width: 1.6, color: color)
        line([NSPoint(x: cx, y: hip), NSPoint(x: cx + 1 - swing, y: y + h)], width: 1.6, color: color)
    }

    private func drawMob(_ m: Mob) {
        let r = NSRect(x: m.x - camX, y: m.y, width: m.w, height: m.h)
        switch m.kind {
        case .deadline:
            red.setFill()
            NSBezierPath(ovalIn: r).fill()
            line([NSPoint(x: r.midX, y: r.midY), NSPoint(x: r.midX, y: r.minY + 3)])
            line([NSPoint(x: r.midX, y: r.midY), NSPoint(x: r.midX + (m.vx > 0 ? 5 : -5), y: r.midY)])
        case .worker:
            // operaio con casco giallo
            yellow.setFill()
            NSBezierPath(ovalIn: NSRect(x: r.midX - 6, y: r.minY, width: 12, height: 8)).fill()
            NSBezierPath.fill(NSRect(x: r.midX - 8, y: r.minY + 6, width: 16, height: 2))
            white.setStroke()
            NSBezierPath(ovalIn: NSRect(x: r.midX - 4, y: r.minY + 7, width: 8, height: 8)).stroke()
            drawStickFigure(x: r.midX, y: r.minY + 4, h: m.h - 4, color: white, swing: 0, armUp: m.cooldown < 20)
        case .roller:
            white.setStroke()
            let body = NSBezierPath(rect: NSRect(x: r.minX + 14, y: r.minY + 4, width: 32, height: 14))
            body.lineWidth = 1.3
            body.stroke()
            line([NSPoint(x: r.minX + 30, y: r.minY + 4), NSPoint(x: r.minX + 30, y: r.minY - 6), NSPoint(x: r.minX + 42, y: r.minY - 6), NSPoint(x: r.minX + 42, y: r.minY + 4)])
            red.setFill()
            NSBezierPath(ovalIn: NSRect(x: r.minX, y: r.minY + 6, width: 22, height: 22)).fill()
            white.setStroke()
            NSBezierPath(ovalIn: NSRect(x: r.minX + 34, y: r.minY + 16, width: 12, height: 12)).stroke()
            let a = m.anim * 0.1 * (m.vx > 0 ? 1 : -1)
            line([NSPoint(x: r.minX + 11 + cos(a) * 9, y: r.minY + 17 + sin(a) * 9), NSPoint(x: r.minX + 11 - cos(a) * 9, y: r.minY + 17 - sin(a) * 9)])
        case .digger:
            let dir: CGFloat = m.vx > 0 ? 1 : -1
            white.setStroke()
            let cab = NSBezierPath(rect: NSRect(x: r.midX - 12, y: r.minY + 6, width: 24, height: 18))
            cab.lineWidth = 1.3
            cab.stroke()
            let tracks = NSBezierPath(roundedRect: NSRect(x: r.minX + 6, y: r.maxY - 10, width: r.width - 12, height: 10), xRadius: 5, yRadius: 5)
            tracks.lineWidth = 1.3
            tracks.stroke()
            let swing = sin(m.anim * 0.06) * 6
            let shoulder = NSPoint(x: r.midX + 12 * dir, y: r.minY + 10)
            let elbow = NSPoint(x: r.midX + 26 * dir, y: r.minY - 4 + swing)
            let bucket = NSPoint(x: r.midX + 34 * dir, y: r.minY + 18 + swing)
            line([shoulder, elbow, bucket], width: 2, color: red)
            line([bucket, NSPoint(x: bucket.x + 6 * dir, y: bucket.y + 2), NSPoint(x: bucket.x + 2 * dir, y: bucket.y + 8)], width: 2, color: red)
        case .boss:
            // il tecnico comunale: cravatta, cartellina, timbro
            let flash = m.hit > 0 && (m.hit / 5) % 2 == 0
            let c = flash ? red : white
            c.setStroke()
            NSBezierPath(ovalIn: NSRect(x: r.midX - 8, y: r.minY, width: 16, height: 16)).stroke()
            line([NSPoint(x: r.midX - 6, y: r.minY + 6), NSPoint(x: r.midX - 2, y: r.minY + 6)], width: 1, color: c)
            line([NSPoint(x: r.midX + 2, y: r.minY + 6), NSPoint(x: r.midX + 6, y: r.minY + 6)], width: 1, color: c)
            let body = NSBezierPath(rect: NSRect(x: r.midX - 9, y: r.minY + 17, width: 18, height: 18))
            body.lineWidth = 1.5
            body.stroke()
            line([NSPoint(x: r.midX, y: r.minY + 17), NSPoint(x: r.midX - 2, y: r.minY + 28), NSPoint(x: r.midX, y: r.minY + 31), NSPoint(x: r.midX + 2, y: r.minY + 28), NSPoint(x: r.midX, y: r.minY + 17)], width: 1, color: red)
            let dir: CGFloat = m.vx > 0 ? 1 : -1
            let board = NSRect(x: r.midX + (dir > 0 ? 10 : -22), y: r.minY + 18, width: 12, height: 15)
            c.setStroke()
            NSBezierPath(rect: board).stroke()
            line([NSPoint(x: board.minX + 3, y: board.minY + 5), NSPoint(x: board.maxX - 3, y: board.minY + 5)], width: 0.8, color: c)
            line([NSPoint(x: board.minX + 3, y: board.minY + 9), NSPoint(x: board.maxX - 3, y: board.minY + 9)], width: 0.8, color: c)
            let s = sin(m.anim * 0.2) * 3
            line([NSPoint(x: r.midX - 4, y: r.minY + 35), NSPoint(x: r.midX - 5 + s, y: r.maxY)], width: 1.8, color: c)
            line([NSPoint(x: r.midX + 4, y: r.minY + 35), NSPoint(x: r.midX + 5 - s, y: r.maxY)], width: 1.8, color: c)
            if bossActive {
                for i in 0..<3 {
                    let hr = NSRect(x: r.midX - 13 + CGFloat(i) * 9, y: r.minY - 10, width: 7, height: 4)
                    (i < m.hp ? red : NSColor(white: 1, alpha: 0.25)).setFill()
                    NSBezierPath.fill(hr)
                }
            }
        }
    }

    private func drawProj(_ p: Proj) {
        let c = NSPoint(x: p.x - camX, y: p.y)
        switch p.kind {
        case .tool:
            // chiave inglese che ruota
            let dx = cos(p.rot) * 6, dy = sin(p.rot) * 6
            line([NSPoint(x: c.x - dx, y: c.y - dy), NSPoint(x: c.x + dx, y: c.y + dy)], width: 2.2)
            white.setStroke()
            NSBezierPath(ovalIn: NSRect(x: c.x + dx - 2.5, y: c.y + dy - 2.5, width: 5, height: 5)).stroke()
        case .poop:
            brown.setFill()
            NSBezierPath(ovalIn: NSRect(x: c.x - 6, y: c.y, width: 12, height: 5)).fill()
            NSBezierPath(ovalIn: NSRect(x: c.x - 4.5, y: c.y - 3.5, width: 9, height: 5)).fill()
            NSBezierPath(ovalIn: NSRect(x: c.x - 3, y: c.y - 6.5, width: 6, height: 4.5)).fill()
            NSBezierPath(ovalIn: NSRect(x: c.x - 1, y: c.y - 9, width: 2.5, height: 3.5)).fill()
        case .paper:
            let r = NSRect(x: c.x - 5, y: c.y - 6, width: 10, height: 12)
            white.setFill()
            NSBezierPath.fill(r)
            line([NSPoint(x: r.minX + 2, y: r.minY + 4), NSPoint(x: r.maxX - 2, y: r.minY + 4)], width: 0.7, color: blue)
            line([NSPoint(x: r.minX + 2, y: r.minY + 7), NSPoint(x: r.maxX - 2, y: r.minY + 7)], width: 0.7, color: blue)
            red.setStroke()
            NSBezierPath(ovalIn: NSRect(x: r.maxX - 5, y: r.maxY - 5, width: 4, height: 4)).stroke()
        }
    }

    private func drawHead(_ person: Person?, in r: NSRect) {
        if let img = person?.face {
            img.draw(in: r, from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: true, hints: nil)
            white.setStroke()
            let p = NSBezierPath(rect: r.insetBy(dx: 0.5, dy: 0.5))
            p.lineWidth = 1
            p.stroke()
        } else {
            white.setFill()
            NSBezierPath.fill(r)
            let a = NSAttributedString(string: Style.initials(person?.name ?? "?"),
                                       attributes: [.font: Style.font(r.height * 0.45, medium: true), .foregroundColor: blue])
            let sz = a.size()
            a.draw(at: NSPoint(x: r.midX - sz.width / 2, y: r.midY - sz.height / 2))
        }
    }

    private func drawPlayer(at p: NSPoint, blink: Bool) {
        if blink { return }
        let person = people.indices.contains(selected) ? people[selected] : nil
        drawHead(person, in: NSRect(x: p.x - 2, y: p.y - 2, width: 18, height: 18))
        // il Direttore dei Lavori: con il rotolo delle tavole sotto il braccio
        let swing = onGround ? sin(stepPhase) * 4 : 3
        let cx = p.x + pw / 2
        line([NSPoint(x: cx, y: p.y + 16), NSPoint(x: cx, y: p.y + 21)], width: 1.6)
        line([NSPoint(x: cx, y: p.y + 18), NSPoint(x: cx - 4, y: p.y + 21 + swing * 0.3)], width: 1.6)
        line([NSPoint(x: cx, y: p.y + 18), NSPoint(x: cx + 4, y: p.y + 21 - swing * 0.3)], width: 1.6)
        line([NSPoint(x: cx, y: p.y + 21), NSPoint(x: cx - 1 + swing, y: p.y + ph)], width: 1.6)
        line([NSPoint(x: cx, y: p.y + 21), NSPoint(x: cx + 1 - swing, y: p.y + ph)], width: 1.6)
        line([NSPoint(x: cx - 6 * facing, y: p.y + 17), NSPoint(x: cx + 6 * facing, y: p.y + 20)], width: 2.4)
    }

    private func drawHUD() {
        deep.setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 0, width: LW, height: 26))
        let name = people.indices.contains(selected) ? people[selected].name : ""
        text("D.L. " + name.uppercased(), 10, NSPoint(x: 12, y: 7), medium: true)
        text("TIMBRI  \(stamps)/\(totalStamps)", 10, NSPoint(x: 250, y: 7))
        text("VITE  " + String(repeating: "■ ", count: max(lives, 0)), 10, NSPoint(x: 390, y: 7))
        text("LIV. 1   " + time(frames), 10, NSPoint(x: 540, y: 7))
    }

    private func drawBanner(_ title: String, _ subtitle: String, _ hint: String) {
        deep.setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 120, width: LW, height: 120))
        line([NSPoint(x: 0, y: 120.5), NSPoint(x: LW, y: 120.5)], width: 0.8)
        line([NSPoint(x: 0, y: 239.5), NSPoint(x: LW, y: 239.5)], width: 0.8)
        text(title, title.count > 20 ? 20 : 26, NSPoint(x: LW / 2, y: 142), medium: true, center: true, kern: 2.5)
        text(subtitle, 11, NSPoint(x: LW / 2, y: 186), center: true, kern: 0.6)
        text(hint, 9, NSPoint(x: LW / 2, y: 210), color: NSColor(white: 1, alpha: 0.6), center: true, kern: 0.6)
    }

    private func drawSelect() {
        camX = 0
        drawGrid()
        text("CANTIERE", 34, NSPoint(x: LW / 2, y: 34), medium: true, center: true, kern: 8)
        text("Sei il Direttore dei Lavori. Scegli chi gioca  ·  ↑ ↓  ·  Invio per iniziare  ·  Esc per uscire", 10,
             NSPoint(x: LW / 2, y: 82), color: NSColor(white: 1, alpha: 0.65), center: true, kern: 0.6)
        let visible = 6
        let first = max(0, min(selected - visible / 2, people.count - visible))
        for (i, person) in people.enumerated() where i >= first && i < first + visible {
            let y = 110 + CGFloat(i - first) * 36
            let row = NSRect(x: LW / 2 - 140, y: y, width: 280, height: 30)
            if i == selected {
                white.setStroke()
                let p = NSBezierPath(rect: row.insetBy(dx: 0.5, dy: 0.5))
                p.lineWidth = 1
                p.stroke()
            }
            drawHead(person, in: NSRect(x: row.minX + 5, y: row.minY + 3, width: 24, height: 24))
            text(person.name, 13, NSPoint(x: row.minX + 40, y: row.minY + 7), medium: i == selected, kern: 0.4)
        }
        text("Raccogli i timbri. Schiva operai, rullo, ruspa, tombini, parapetti rotti e quello che cade dal cielo.", 9,
             NSPoint(x: LW / 2, y: 322), color: NSColor(white: 1, alpha: 0.55), center: true, kern: 0.5)
        text("← →  corri   ·   ↑ / spazio  salta   ·   salta in testa alle scadenze, agli operai e al tecnico comunale", 9,
             NSPoint(x: LW / 2, y: 338), color: NSColor(white: 1, alpha: 0.55), center: true, kern: 0.5)
    }
}
