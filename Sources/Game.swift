import Cocoa

// Easter egg: "Cantiere", platform originale in stile cianografia.
// Si apre scrivendo /cantiere in una chat. La testa dell'omino è la foto della persona scelta.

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
    // Mondo logico 640×360, tile 20 px
    private let LW: CGFloat = 640
    private let LH: CGFloat = 360
    private let T: CGFloat = 20

    private static let levelSource: [String] = [
        "                                                                                                                                                                          ",
        "                                                                                                                                                                          ",
        "                                                                                                                                                                          ",
        "                                                                                                                                                                          ",
        "                                                                                                                                                                          ",
        "                                                                                                                                                                          ",
        "                                                                                                                                                                          ",
        "                                                                                                                                                                          ",
        "                 oo                                                       oo                 o                    o                                    oo                 ",
        "                ====                                    xoo              ====               ===                 ====                                  ====                ",
        "                                    oo                 =====                                                                    o                                         ",
        "           oo                      ====       o                     o                   o                  o                   ##    o           o                        ",
        "         =====                              =====  o              =====               =====              =====                 ##  =====       =====                      ",
        "                               o                  ##         o                                  o                            ####                                         ",
        "                              ###                 ##                                           ###                           ####                                         ",
        "  P  o o            x      o  ###     x        x  ##              ^^  x       x           x    ###      ^^  x       x     o  ####      x      ^   x        x        F     ",
        "######################   ###############   ###############   #  ################   #################   ###############   #################   #############################",
        "######################   ###############   ###############   #  ################   #################   ###############   #################   #############################",
    ]

    private enum Phase { case select, play, win, over }
    private struct Enemy { var x: CGFloat; var y: CGFloat; var vx: CGFloat; var alive: Bool }
    private struct Person { let id: String; let name: String; let photo: NSImage? }

    private var phase = Phase.select
    private var timer: Timer?
    private var map: [[Character]] = []
    private var enemies: [Enemy] = []
    private var people: [Person] = []
    private var selected = 0

    // giocatore
    private var px: CGFloat = 0, py: CGFloat = 0, vx: CGFloat = 0, vy: CGFloat = 0
    private var onGround = false
    private var facing: CGFloat = 1
    private var stepPhase: CGFloat = 0
    private var startX: CGFloat = 0, startY: CGFloat = 0
    private var lives = 3
    private var stamps = 0, totalStamps = 0
    private var frames = 0
    private var invulnerable = 0
    private var camX: CGFloat = 0
    private var keys = Set<UInt16>()
    private let pw: CGFloat = 14, ph: CGFloat = 26

    private let blue = NSColor(srgbRed: 0.106, green: 0.29, blue: 0.53, alpha: 1)
    private let white = NSColor(white: 1, alpha: 0.92)
    private let red = Style.accent

    override var isFlipped: Bool { return true }
    override var acceptsFirstResponder: Bool { return true }

    func start() {
        let core = AppCore.shared
        var list = [Person(id: core.myId, name: core.myName, photo: core.avatar(core.myId))]
        for p in core.sortedPeers() { list.append(Person(id: p.id, name: p.name, photo: core.avatar(p.id))) }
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
        enemies = []
        totalStamps = 0
        for (y, row) in map.enumerated() {
            for (x, c) in row.enumerated() {
                switch c {
                case "P":
                    startX = CGFloat(x) * T + 3
                    startY = CGFloat(y + 1) * T - ph
                    map[y][x] = " "
                case "x":
                    enemies.append(Enemy(x: CGFloat(x) * T + 2, y: CGFloat(y) * T + 4, vx: -0.8, alive: true))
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
        respawn()
    }

    private func respawn() {
        px = startX
        py = startY
        vx = 0
        vy = 0
        invulnerable = 90
        camX = 0
    }

    // MARK: - Tastiera

    override func keyDown(with event: NSEvent) {
        let k = event.keyCode
        switch phase {
        case .select:
            if k == 126 || k == 13 { selected = (selected - 1 + people.count) % max(people.count, 1) }
            if k == 125 || k == 1 { selected = (selected + 1) % max(people.count, 1) }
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

    // MARK: - Logica

    private func solid(_ tx: Int, _ ty: Int) -> Bool {
        guard ty >= 0, ty < map.count, tx >= 0, tx < map[ty].count else { return tx < 0 }
        let c = map[ty][tx]
        return c == "#" || c == "="
    }

    private func tileAt(_ x: CGFloat, _ y: CGFloat) -> Character {
        let tx = Int(floor(x / T)), ty = Int(floor(y / T))
        guard ty >= 0, ty < map.count, tx >= 0, tx < map[ty].count else { return " " }
        return map[ty][tx]
    }

    /// Solai "#" sempre pieni. Travi "=" attraversabili da sotto: bloccano solo chi scende
    /// e stava sopra il loro filo superiore (beamsBelow = quota dei piedi prima del movimento).
    private func collides(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, beamsBelow: CGFloat? = nil) -> Bool {
        let x0 = Int(floor(x / T)), x1 = Int(floor((x + w - 0.01) / T))
        let y0 = max(0, Int(floor(y / T))), y1 = Int(floor((y + h - 0.01) / T))
        if y1 < y0 { return false }
        for ty in y0...y1 {
            for tx in x0...x1 {
                if tx < 0 { return true }
                guard ty < map.count, tx < map[ty].count else { continue }
                let c = map[ty][tx]
                if c == "#" { return true }
                if c == "=", let feet = beamsBelow, CGFloat(ty) * T >= feet - 0.5 { return true }
            }
        }
        return false
    }

    private func tick() {
        guard phase == .play else { return }
        frames += 1
        if invulnerable > 0 { invulnerable -= 1 }

        // orizzontale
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
        px = max(0, nx)

        // salto e gravità
        if pressed(126, 49, 13) && onGround {
            vy = -10.5
            onGround = false
            NSSound(named: "Pop")?.play()
        }
        if !pressed(126, 49, 13) && vy < -3 { vy += 0.6 }   // salto più corto se rilasci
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

        // timbri, chiodi, traguardo
        for (cx, cy) in [(px + 2, py + 2), (px + pw - 2, py + 2), (px + 2, py + ph - 2), (px + pw - 2, py + ph - 2), (px + pw / 2, py + ph / 2)] {
            let tx = Int(floor(cx / T)), ty = Int(floor(cy / T))
            switch tileAt(cx, cy) {
            case "o":
                map[ty][tx] = " "
                stamps += 1
                NSSound(named: "Tink")?.play()
            case "^":
                hurt()
                return
            case "F":
                phase = .win
                NSSound(named: "Glass")?.play()
                let best = UserDefaults.standard.integer(forKey: "cantiereBest")
                if best == 0 || frames < best { UserDefaults.standard.set(frames, forKey: "cantiereBest") }
                needsDisplay = true
                return
            default:
                break
            }
        }

        // scadenze
        for i in enemies.indices where enemies[i].alive {
            var e = enemies[i]
            let ahead = e.vx > 0 ? e.x + 16 + e.vx : e.x + e.vx
            let wall = collides(e.x + e.vx, e.y, 16, 16, beamsBelow: nil)
            let gap = !solid(Int(floor(ahead / T)), Int(floor((e.y + 17) / T)))
            if wall || gap { e.vx = -e.vx } else { e.x += e.vx }
            enemies[i] = e
            if px < e.x + 16 && px + pw > e.x && py < e.y + 16 && py + ph > e.y {
                if vy > 0 && py + ph - vy <= e.y + 6 {
                    enemies[i].alive = false
                    vy = -6.5
                    NSSound(named: "Bottle")?.play()
                } else if invulnerable == 0 {
                    hurt()
                    return
                }
            }
        }

        if py > LH + 40 { hurt(); return }

        camX = max(0, min(px - LW * 0.4, CGFloat(map.first?.count ?? 0) * T - LW))
        needsDisplay = true
    }

    private func hurt() {
        lives -= 1
        NSSound(named: "Basso")?.play()
        if lives <= 0 {
            phase = .over
        } else {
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
        case .select: drawSelect()
        case .play: drawWorld(); drawHUD()
        case .win:
            drawWorld()
            drawBanner("AGIBILITÀ RILASCIATA",
                       "Timbri \(stamps)/\(totalStamps)  ·  tempo \(time(frames))  ·  record \(time(UserDefaults.standard.integer(forKey: "cantiereBest")))",
                       "Invio per rigiocare  ·  Esc per cambiare giocatore")
        case .over:
            drawWorld()
            drawBanner("PRATICA RESPINTA", "Le scadenze hanno avuto la meglio.", "Invio per riprovare  ·  Esc per cambiare giocatore")
        }
        ctx.restoreGraphicsState()
    }

    private func time(_ f: Int) -> String {
        let sec = f / 60
        return String(format: "%d:%02d", sec / 60, sec % 60)
    }

    private func text(_ s: String, _ size: CGFloat, _ p: NSPoint, medium: Bool = false, color: NSColor? = nil, center: Bool = false, kern: CGFloat = 1.2) {
        let a = NSAttributedString(string: s, attributes: [.font: Style.font(size, medium: medium), .foregroundColor: color ?? white, .kern: kern])
        let w = a.size().width
        a.draw(at: NSPoint(x: center ? p.x - w / 2 : p.x, y: p.y))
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
                    // solaio in sezione: contorno + tratteggio a 45°
                    NSColor(white: 1, alpha: 0.10).setFill()
                    NSBezierPath.fill(r)
                    NSColor(white: 1, alpha: 0.30).setStroke()
                    let h = NSBezierPath()
                    h.lineWidth = 0.6
                    h.move(to: NSPoint(x: r.minX, y: r.maxY)); h.line(to: NSPoint(x: r.maxX, y: r.minY))
                    h.move(to: NSPoint(x: r.minX, y: r.midY)); h.line(to: NSPoint(x: r.midX, y: r.minY))
                    h.move(to: NSPoint(x: r.midX, y: r.maxY)); h.line(to: NSPoint(x: r.maxX, y: r.midY))
                    h.stroke()
                    if y == 0 || row.count <= x || map[y - 1][x] != "#" {
                        white.setStroke()
                        let top = NSBezierPath()
                        top.lineWidth = 1.2
                        top.move(to: NSPoint(x: r.minX, y: r.minY)); top.line(to: NSPoint(x: r.maxX, y: r.minY))
                        top.stroke()
                    }
                case "=":
                    // trave: profilo a doppio T stilizzato
                    let b = NSRect(x: r.minX, y: r.minY, width: T, height: 8)
                    white.setStroke()
                    let p = NSBezierPath(rect: b.insetBy(dx: 0, dy: 0.5))
                    p.lineWidth = 1
                    p.stroke()
                    let m = NSBezierPath()
                    m.lineWidth = 0.6
                    m.move(to: NSPoint(x: b.minX, y: b.midY)); m.line(to: NSPoint(x: b.maxX, y: b.midY))
                    m.stroke()
                case "o":
                    // timbro
                    let st = NSRect(x: r.midX - 6, y: r.midY - 6, width: 12, height: 12)
                    white.setStroke()
                    let p = NSBezierPath(rect: st)
                    p.lineWidth = 1.2
                    p.stroke()
                    NSBezierPath(rect: st.insetBy(dx: 3.5, dy: 3.5)).stroke()
                case "^":
                    red.setStroke()
                    let p = NSBezierPath()
                    p.lineWidth = 1.2
                    for i in 0..<3 {
                        let bx = r.minX + CGFloat(i) * 6.66
                        p.move(to: NSPoint(x: bx, y: r.maxY)); p.line(to: NSPoint(x: bx + 3.33, y: r.minY + 8)); p.line(to: NSPoint(x: bx + 6.66, y: r.maxY))
                    }
                    p.stroke()
                case "F":
                    white.setStroke()
                    let pole = NSBezierPath()
                    pole.lineWidth = 1.5
                    pole.move(to: NSPoint(x: r.minX + 4, y: r.maxY)); pole.line(to: NSPoint(x: r.minX + 4, y: r.maxY - 90))
                    pole.stroke()
                    let flag = NSRect(x: r.minX + 5, y: r.maxY - 90, width: 78, height: 20)
                    white.setFill()
                    NSBezierPath.fill(flag)
                    text("AGIBILITÀ", 10, NSPoint(x: flag.minX + 6, y: flag.minY + 4), medium: true, color: blue, kern: 1.4)
                default:
                    break
                }
            }
        }

        for e in enemies where e.alive {
            let r = NSRect(x: e.x - camX, y: e.y, width: 16, height: 16)
            red.setFill()
            NSBezierPath(ovalIn: r).fill()
            white.setStroke()
            let h = NSBezierPath()
            h.lineWidth = 1.3
            h.move(to: NSPoint(x: r.midX, y: r.midY)); h.line(to: NSPoint(x: r.midX, y: r.minY + 3))
            h.move(to: NSPoint(x: r.midX, y: r.midY)); h.line(to: NSPoint(x: r.midX + (e.vx > 0 ? 5 : -5), y: r.midY))
            h.stroke()
        }

        drawPlayer(at: NSPoint(x: px - camX, y: py), blink: invulnerable > 0 && (invulnerable / 6) % 2 == 0)
    }

    private func drawHead(_ person: Person?, in r: NSRect) {
        if let img = person?.photo {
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
        drawHead(person, in: NSRect(x: p.x - 1, y: p.y, width: 16, height: 16))
        white.setStroke()
        let b = NSBezierPath()
        b.lineWidth = 1.6
        b.lineCapStyle = .round
        let cx = p.x + pw / 2
        let swing = onGround ? sin(stepPhase) * 4 : 3
        b.move(to: NSPoint(x: cx, y: p.y + 16)); b.line(to: NSPoint(x: cx, y: p.y + 21))                 // busto
        b.move(to: NSPoint(x: cx, y: p.y + 18)); b.line(to: NSPoint(x: cx - 4, y: p.y + 21 + swing * 0.3)) // braccia
        b.move(to: NSPoint(x: cx, y: p.y + 18)); b.line(to: NSPoint(x: cx + 4, y: p.y + 21 - swing * 0.3))
        b.move(to: NSPoint(x: cx, y: p.y + 21)); b.line(to: NSPoint(x: cx - 1 + swing, y: p.y + ph))      // gambe
        b.move(to: NSPoint(x: cx, y: p.y + 21)); b.line(to: NSPoint(x: cx + 1 - swing, y: p.y + ph))
        b.stroke()
    }

    private func drawHUD() {
        NSColor(srgbRed: 0.086, green: 0.247, blue: 0.467, alpha: 0.85).setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 0, width: LW, height: 26))
        let name = people.indices.contains(selected) ? people[selected].name : ""
        text(name.uppercased(), 10, NSPoint(x: 12, y: 7), medium: true)
        text("TIMBRI  \(stamps)/\(totalStamps)", 10, NSPoint(x: 230, y: 7))
        text("VITE  " + String(repeating: "■ ", count: max(lives, 0)), 10, NSPoint(x: 370, y: 7))
        text(time(frames), 10, NSPoint(x: 570, y: 7))
    }

    private func drawBanner(_ title: String, _ line: String, _ hint: String) {
        NSColor(srgbRed: 0.086, green: 0.247, blue: 0.467, alpha: 0.9).setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 120, width: LW, height: 120))
        white.setStroke()
        let r = NSBezierPath()
        r.lineWidth = 0.8
        r.move(to: NSPoint(x: 0, y: 120.5)); r.line(to: NSPoint(x: LW, y: 120.5))
        r.move(to: NSPoint(x: 0, y: 239.5)); r.line(to: NSPoint(x: LW, y: 239.5))
        r.stroke()
        text(title, 26, NSPoint(x: LW / 2, y: 142), medium: true, center: true, kern: 3)
        text(line, 11, NSPoint(x: LW / 2, y: 186), center: true, kern: 0.6)
        text(hint, 10, NSPoint(x: LW / 2, y: 210), color: NSColor(white: 1, alpha: 0.6), center: true, kern: 0.8)
    }

    private func drawSelect() {
        camX = 0
        drawGrid()
        text("CANTIERE", 34, NSPoint(x: LW / 2, y: 40), medium: true, center: true, kern: 8)
        text("Scegli chi gioca  ·  ↑ ↓  ·  Invio per iniziare  ·  Esc per uscire", 10, NSPoint(x: LW / 2, y: 88),
             color: NSColor(white: 1, alpha: 0.65), center: true, kern: 0.8)
        let visible = 6
        let first = max(0, min(selected - visible / 2, people.count - visible))
        for (i, person) in people.enumerated() where i >= first && i < first + visible {
            let y = 118 + CGFloat(i - first) * 36
            let row = NSRect(x: LW / 2 - 140, y: y, width: 280, height: 30)
            if i == selected {
                white.setStroke()
                let p = NSBezierPath(rect: row.insetBy(dx: 0.5, dy: 0.5))
                p.lineWidth = 1
                p.stroke()
            }
            drawHead(person, in: NSRect(x: row.minX + 6, y: row.minY + 4, width: 22, height: 22))
            text(person.name, 13, NSPoint(x: row.minX + 40, y: row.minY + 7), medium: i == selected, kern: 0.4)
        }
        text("Raccogli i timbri, salta sulle scadenze, arriva all'agibilità.   ← →  corri   ·   ↑ / spazio  salta",
             10, NSPoint(x: LW / 2, y: 336), color: NSColor(white: 1, alpha: 0.55), center: true, kern: 0.6)
    }
}
