import Cocoa
import Carbon.HIToolbox

// DISPOSIZIONE DELLE FINESTRE (come BetterTouchTool o Rectangle)
//
// Sposta e ridimensiona la finestra in primo piano di qualsiasi app: con le scorciatoie ⌃⌥ (metà, terzi,
// quarti, massimo, centro, altro schermo, annulla) e trascinando la finestra contro il bordo dello schermo,
// con l'anteprima della zona. Usa le API di Accessibilità di macOS: serve il permesso in
// Preferenze di Sistema › Sicurezza e privacy › Privacy › Accessibilità. Niente rete, niente dati salvati
// oltre alle due preferenze. Le scorciatoie Carbon funzionano anche senza permesso: se manca, lo si chiede.

final class Finestre {
    static let shared = Finestre()

    enum Zona: UInt32 {
        case sinistra = 1, destra, alto, basso, massimo, centro
        case altoSx, altoDx, bassoSx, bassoDx
        case terzoSx, terzoCentro, terzoDx, dueTerziSx, dueTerziDx
        case schermoPrecedente, schermoSuccessivo, annulla
    }

    // MARK: Preferenze

    var scorciatoie: Bool {
        get { return UserDefaults.standard.object(forKey: "hp.finestre") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "hp.finestre"); registerHotKeys() }
    }
    var trascina: Bool {
        get { return UserDefaults.standard.object(forKey: "hp.finestre.trascina") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "hp.finestre.trascina"); updateMonitors() }
    }
    /// Il permesso c'era: se ora manca, è quasi sempre perché l'app è stata aggiornata.
    private var everTrusted: Bool {
        get { return UserDefaults.standard.bool(forKey: "hp.finestre.everTrusted") }
        set { UserDefaults.standard.set(newValue, forKey: "hp.finestre.everTrusted") }
    }

    static let elenco: [(keys: String, what: String)] = [
        ("⌃⌥←  ⌃⌥→", "metà sinistra, destra (ripeti: 2/3, poi 1/3)"),
        ("⌃⌥↑  ⌃⌥↓", "metà alta, bassa"),
        ("⌃⌥↩", "massimo"),
        ("⌃⌥C", "al centro"),
        ("⌃⌥U  I  J  K", "quarti: alto sx, alto dx, basso sx, basso dx"),
        ("⌃⌥D  F  G", "terzi: sinistro, centrale, destro"),
        ("⌃⌥E  R", "due terzi: sinistra, destra"),
        ("⌃⌥⌘←  ⌃⌥⌘→", "sullo schermo precedente, successivo"),
        ("⌃⌥⌫", "torna com'era"),
    ]

    func start() {
        // una app bloccata non deve bloccare Hyper+: le richieste di Accessibilità rinunciano dopo 0,3 s
        AXUIElementSetMessagingTimeout(AXUIElementCreateSystemWide(), 0.3)
        registerHotKeys()
        updateMonitors()
        if isTrusted() { everTrusted = true }
    }

    // MARK: Permesso di Accessibilità

    func isTrusted() -> Bool { return AXIsProcessTrusted() }

    private var askedThisLaunch = false

    /// Chiede il permesso (una volta per avvio) spiegando dove si dà.
    @discardableResult
    func ensureTrusted() -> Bool {
        if isTrusted() { everTrusted = true; updateMonitors(); return true }
        guard !askedThisLaunch else { return false }
        askedThisLaunch = true
        let a = NSAlert()
        a.messageText = "Disposizione delle finestre"
        a.informativeText = everTrusted
            ? "Dopo l'aggiornamento di Hyper+ macOS non riconosce più il permesso dato alla versione precedente.\n\n"
              + "In Preferenze di Sistema › Sicurezza e privacy › Privacy › Accessibilità seleziona Hyper+, toglilo con «−» "
              + "e poi riattivalo (o aggiungilo di nuovo con «+»)."
            : "Per spostare e ridimensionare le finestre delle altre app, macOS chiede di abilitare Hyper+ in "
              + "Preferenze di Sistema › Sicurezza e privacy › Privacy › Accessibilità.\n\nSi fa una volta sola su questo Mac."
        a.addButton(withTitle: "Apri Accessibilità")
        a.addButton(withTitle: "Non ora")
        NSApp.activate(ignoringOtherApps: true)
        if a.runModal() == .alertFirstButtonReturn { openPrivacy() }
        return false
    }

    func openPrivacy() {
        // la richiesta di sistema aggiunge Hyper+ all'elenco; poi si apre il pannello giusto
        let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
        _ = AXIsProcessTrustedWithOptions([key: true] as CFDictionary)
        if let u = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility") {
            NSWorkspace.shared.open(u)
        }
    }

    // MARK: Scorciatoie (Carbon: niente permesso per riceverle)

    static let signature: OSType = 0x48504657   // "HPFW"
    private static var handlerInstalled = false
    private var refs: [EventHotKeyRef] = []

    private func registerHotKeys() {
        for r in refs { UnregisterEventHotKey(r) }
        refs.removeAll()
        guard scorciatoie else { return }
        if !Finestre.handlerInstalled {
            var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
            InstallEventHandler(GetApplicationEventTarget(), { _, event, _ in
                var hk = EventHotKeyID()
                let st = GetEventParameter(event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID),
                                           nil, MemoryLayout<EventHotKeyID>.size, nil, &hk)
                guard st == noErr, hk.signature == Finestre.signature, let z = Finestre.Zona(rawValue: hk.id) else {
                    return OSStatus(eventNotHandledErr)   // le altre scorciatoie (Hyper+ Tools) proseguono
                }
                DispatchQueue.main.async { Finestre.shared.esegui(z) }
                return noErr
            }, 1, &spec, nil, nil)
            Finestre.handlerInstalled = true
        }
        let co = UInt32(controlKey | optionKey)
        let coc = UInt32(controlKey | optionKey | cmdKey)
        let mappa: [(Int, UInt32, Zona)] = [
            (kVK_LeftArrow, co, .sinistra), (kVK_RightArrow, co, .destra),
            (kVK_UpArrow, co, .alto), (kVK_DownArrow, co, .basso),
            (kVK_Return, co, .massimo), (kVK_ANSI_C, co, .centro),
            (kVK_ANSI_U, co, .altoSx), (kVK_ANSI_I, co, .altoDx), (kVK_ANSI_J, co, .bassoSx), (kVK_ANSI_K, co, .bassoDx),
            (kVK_ANSI_D, co, .terzoSx), (kVK_ANSI_F, co, .terzoCentro), (kVK_ANSI_G, co, .terzoDx),
            (kVK_ANSI_E, co, .dueTerziSx), (kVK_ANSI_R, co, .dueTerziDx),
            (kVK_LeftArrow, coc, .schermoPrecedente), (kVK_RightArrow, coc, .schermoSuccessivo),
            (kVK_Delete, co, .annulla),
        ]
        for (key, mods, z) in mappa {
            var r: EventHotKeyRef?
            let id = EventHotKeyID(signature: Finestre.signature, id: z.rawValue)
            if RegisterEventHotKey(UInt32(key), mods, id, GetApplicationEventTarget(), 0, &r) == noErr, let r = r {
                refs.append(r)
            }
        }
    }

    // MARK: Azioni

    private var lastZona: Zona?
    private var lastFrame: CGRect?
    private var ciclo = 0
    /// Per "torna com'era": ultime posizioni delle finestre spostate.
    private var storia: [(win: AXUIElement, frame: CGRect)] = []

    func esegui(_ z: Zona) {
        guard ensureTrusted(), let w = frontWindow(), let f = frame(of: w) else { return }
        if isFullScreen(w) { NSSound.beep(); return }
        if z == .annulla {
            if let i = storia.lastIndex(where: { CFEqual($0.win, w) }) {
                setFrame(w, storia[i].frame)
                storia.remove(at: i)
            } else { NSSound.beep() }
            lastZona = nil
            return
        }
        let screens = Finestre.axScreens()
        guard !screens.isEmpty else { return }
        let si = Finestre.screenIndex(for: f, in: screens)
        var target: CGRect
        switch z {
        case .schermoPrecedente, .schermoSuccessivo:
            guard screens.count > 1 else { NSSound.beep(); return }
            let to = (si + (z == .schermoSuccessivo ? 1 : screens.count - 1)) % screens.count
            let a = screens[si].visible, b = screens[to].visible
            // stessa posizione relativa; ridotta se non ci sta
            let w2 = min(f.width, b.width), h2 = min(f.height, b.height)
            let rx = a.width > f.width ? (f.minX - a.minX) / (a.width - f.width) : 0
            let ry = a.height > f.height ? (f.minY - a.minY) / (a.height - f.height) : 0
            target = CGRect(x: b.minX + max(0, min(1, rx)) * (b.width - w2), y: b.minY + max(0, min(1, ry)) * (b.height - h2),
                            width: w2, height: h2)
        default:
            // ripetendo ⌃⌥← / ⌃⌥→ sulla stessa finestra: metà → due terzi → un terzo
            var frazione: CGFloat = 0.5
            if (z == .sinistra || z == .destra), z == lastZona, let lf = lastFrame, Finestre.near(lf, f) {
                ciclo = (ciclo + 1) % 3
            } else {
                ciclo = 0
            }
            frazione = [0.5, 2.0 / 3.0, 1.0 / 3.0][ciclo]
            target = Finestre.rect(z, frazione: frazione, in: screens[si].visible, current: f)
        }
        target = target.integral
        storia.append((w, f))
        if storia.count > 30 { storia.removeFirst() }
        setFrame(w, target)
        lastZona = z
        lastFrame = frame(of: w) ?? target
    }

    /// Rettangolo della zona nello spazio di Accessibilità (origine in alto a sinistra, y verso il basso).
    static func rect(_ z: Zona, frazione: CGFloat = 0.5, in v: CGRect, current f: CGRect) -> CGRect {
        let w = v.width, h = v.height
        switch z {
        case .sinistra: return CGRect(x: v.minX, y: v.minY, width: w * frazione, height: h)
        case .destra: return CGRect(x: v.maxX - w * frazione, y: v.minY, width: w * frazione, height: h)
        case .alto: return CGRect(x: v.minX, y: v.minY, width: w, height: h / 2)
        case .basso: return CGRect(x: v.minX, y: v.minY + h / 2, width: w, height: h / 2)
        case .massimo: return v
        case .centro:
            let cw = min(f.width, w), ch = min(f.height, h)
            return CGRect(x: v.midX - cw / 2, y: v.midY - ch / 2, width: cw, height: ch)
        case .altoSx: return CGRect(x: v.minX, y: v.minY, width: w / 2, height: h / 2)
        case .altoDx: return CGRect(x: v.midX, y: v.minY, width: w / 2, height: h / 2)
        case .bassoSx: return CGRect(x: v.minX, y: v.midY, width: w / 2, height: h / 2)
        case .bassoDx: return CGRect(x: v.midX, y: v.midY, width: w / 2, height: h / 2)
        case .terzoSx: return CGRect(x: v.minX, y: v.minY, width: w / 3, height: h)
        case .terzoCentro: return CGRect(x: v.minX + w / 3, y: v.minY, width: w / 3, height: h)
        case .terzoDx: return CGRect(x: v.maxX - w / 3, y: v.minY, width: w / 3, height: h)
        case .dueTerziSx: return CGRect(x: v.minX, y: v.minY, width: w * 2 / 3, height: h)
        case .dueTerziDx: return CGRect(x: v.maxX - w * 2 / 3, y: v.minY, width: w * 2 / 3, height: h)
        case .schermoPrecedente, .schermoSuccessivo, .annulla: return f
        }
    }

    private static func near(_ a: CGRect, _ b: CGRect) -> Bool {
        return abs(a.minX - b.minX) < 4 && abs(a.minY - b.minY) < 4 && abs(a.width - b.width) < 12 && abs(a.height - b.height) < 12
    }

    // MARK: Schermi (coordinate di Accessibilità)

    struct AXScreen { let frame: CGRect; let visible: CGRect }

    private static var primaryHeight: CGFloat { return NSScreen.screens.first?.frame.height ?? 0 }

    /// Da coordinate Cocoa (origine in basso a sinistra dello schermo principale) ad Accessibilità, e ritorno.
    static func toAX(_ r: NSRect) -> CGRect {
        return CGRect(x: r.minX, y: primaryHeight - r.maxY, width: r.width, height: r.height)
    }
    static func toCocoa(_ r: CGRect) -> NSRect {
        return NSRect(x: r.minX, y: primaryHeight - r.maxY, width: r.width, height: r.height)
    }

    static func axScreens() -> [AXScreen] {
        return NSScreen.screens.map { AXScreen(frame: toAX($0.frame), visible: toAX($0.visibleFrame)) }
    }

    static func screenIndex(for f: CGRect, in screens: [AXScreen]) -> Int {
        let c = CGPoint(x: f.midX, y: f.midY)
        if let i = screens.firstIndex(where: { $0.frame.contains(c) }) { return i }
        var best = 0, area: CGFloat = -1
        for (i, s) in screens.enumerated() {
            let r = s.frame.intersection(f)
            let a = r.isNull ? 0 : r.width * r.height
            if a > area { area = a; best = i }
        }
        return best
    }

    // MARK: Accessibilità: finestra, posizione, misura

    func frontWindow() -> AXUIElement? {
        guard let app = NSWorkspace.shared.frontmostApplication else { return nil }
        let ax = AXUIElementCreateApplication(app.processIdentifier)
        var v: CFTypeRef?
        if AXUIElementCopyAttributeValue(ax, kAXFocusedWindowAttribute as CFString, &v) == .success, let w = v,
           CFGetTypeID(w) == AXUIElementGetTypeID() {
            return (w as! AXUIElement)
        }
        return nil
    }

    func frame(of w: AXUIElement) -> CGRect? {
        var p: CFTypeRef?, s: CFTypeRef?
        guard AXUIElementCopyAttributeValue(w, kAXPositionAttribute as CFString, &p) == .success,
              AXUIElementCopyAttributeValue(w, kAXSizeAttribute as CFString, &s) == .success,
              let pv = p, let sv = s, CFGetTypeID(pv) == AXValueGetTypeID(), CFGetTypeID(sv) == AXValueGetTypeID() else { return nil }
        var pt = CGPoint.zero, sz = CGSize.zero
        guard AXValueGetValue(pv as! AXValue, .cgPoint, &pt), AXValueGetValue(sv as! AXValue, .cgSize, &sz) else { return nil }
        return CGRect(origin: pt, size: sz)
    }

    private func isFullScreen(_ w: AXUIElement) -> Bool {
        var v: CFTypeRef?
        guard AXUIElementCopyAttributeValue(w, "AXFullScreen" as CFString, &v) == .success, let b = v as? Bool else { return false }
        return b
    }

    /// Misura, posizione e di nuovo misura: alcune app limitano la misura finché la finestra non è sullo schermo giusto.
    func setFrame(_ w: AXUIElement, _ r: CGRect) {
        var pt = r.origin, sz = r.size
        var settable: DarwinBoolean = false
        let resizable = AXUIElementIsAttributeSettable(w, kAXSizeAttribute as CFString, &settable) == .success && settable.boolValue
        if resizable, let s = AXValueCreate(.cgSize, &sz) { AXUIElementSetAttributeValue(w, kAXSizeAttribute as CFString, s) }
        if let p = AXValueCreate(.cgPoint, &pt) { AXUIElementSetAttributeValue(w, kAXPositionAttribute as CFString, p) }
        if resizable, let s = AXValueCreate(.cgSize, &sz) { AXUIElementSetAttributeValue(w, kAXSizeAttribute as CFString, s) }
    }

    // MARK: Trascinare contro il bordo

    private var monitors: [Any] = []
    private var dragWin: AXUIElement?
    private var dragStart: CGRect?
    private var dragMoved = false
    private var dragZona: Zona?
    private var dragScreen = 0
    private lazy var overlay = FinestreOverlay()

    private func updateMonitors() {
        let want = trascina && isTrusted()
        if want == !monitors.isEmpty { return }
        for m in monitors { NSEvent.removeMonitor(m) }
        monitors.removeAll()
        guard want else { return }
        if let m = NSEvent.addGlobalMonitorForEvents(matching: .leftMouseDown, handler: { [weak self] e in self?.mouseDown(e) }) { monitors.append(m) }
        if let m = NSEvent.addGlobalMonitorForEvents(matching: .leftMouseDragged, handler: { [weak self] e in self?.mouseDragged(e) }) { monitors.append(m) }
        if let m = NSEvent.addGlobalMonitorForEvents(matching: .leftMouseUp, handler: { [weak self] e in self?.mouseUp(e) }) { monitors.append(m) }
    }

    private func mouseDown(_ e: NSEvent) {
        dragWin = nil; dragStart = nil; dragMoved = false; dragZona = nil
        guard trascina else { return }
        let m = NSEvent.mouseLocation
        let p = CGPoint(x: m.x, y: Finestre.primaryHeight - m.y)
        var el: AXUIElement?
        guard AXUIElementCopyElementAtPosition(AXUIElementCreateSystemWide(), Float(p.x), Float(p.y), &el) == .success,
              let hit = el, let w = window(of: hit), let f = frame(of: w) else { return }
        // solo se si afferra la parte alta della finestra (barra del titolo o barra strumenti)
        guard p.y >= f.minY, p.y <= f.minY + 52, !isFullScreen(w) else { return }
        dragWin = w
        dragStart = f
    }

    private func window(of el: AXUIElement) -> AXUIElement? {
        var role: CFTypeRef?
        if AXUIElementCopyAttributeValue(el, kAXRoleAttribute as CFString, &role) == .success,
           (role as? String) == (kAXWindowRole as String) { return el }
        var v: CFTypeRef?
        if AXUIElementCopyAttributeValue(el, kAXWindowAttribute as CFString, &v) == .success, let w = v,
           CFGetTypeID(w) == AXUIElementGetTypeID() { return (w as! AXUIElement) }
        return nil
    }

    private func mouseDragged(_ e: NSEvent) {
        guard let w = dragWin, let start = dragStart else { return }
        if !dragMoved {
            guard let f = frame(of: w), abs(f.minX - start.minX) + abs(f.minY - start.minY) > 3 else { return }
            dragMoved = true
        }
        let m = NSEvent.mouseLocation
        guard let s = NSScreen.screens.first(where: { NSMouseInRect(m, $0.frame, false) }) ?? NSScreen.main else { return }
        let fr = s.frame
        let edge: CGFloat = 4, corner: CGFloat = 60
        let left = m.x <= fr.minX + edge, right = m.x >= fr.maxX - edge - 1
        let top = m.y >= fr.maxY - edge - 1, bottom = m.y <= fr.minY + edge
        let nearTop = m.y >= fr.maxY - corner, nearBottom = m.y <= fr.minY + corner
        let nearLeft = m.x <= fr.minX + corner, nearRight = m.x >= fr.maxX - corner
        var z: Zona?
        if left { z = nearTop ? .altoSx : (nearBottom ? .bassoSx : .sinistra) }
        else if right { z = nearTop ? .altoDx : (nearBottom ? .bassoDx : .destra) }
        else if top { z = nearLeft ? .altoSx : (nearRight ? .altoDx : .massimo) }
        else if bottom { z = nearLeft ? .bassoSx : (nearRight ? .bassoDx : nil) }
        if z != dragZona || (z != nil && dragScreen != (NSScreen.screens.firstIndex(of: s) ?? 0)) {
            dragZona = z
            dragScreen = NSScreen.screens.firstIndex(of: s) ?? 0
            if let z = z {
                let v = Finestre.toAX(s.visibleFrame)
                overlay.show(Finestre.toCocoa(Finestre.rect(z, in: v, current: start)))
            } else {
                overlay.hide()
            }
        }
    }

    private func mouseUp(_ e: NSEvent) {
        defer { dragWin = nil; dragStart = nil; dragMoved = false; dragZona = nil }
        overlay.hide()
        guard dragMoved, let w = dragWin, let z = dragZona, let start = dragStart else { return }
        let screens = NSScreen.screens
        guard dragScreen < screens.count else { return }
        let target = Finestre.rect(z, in: Finestre.toAX(screens[dragScreen].visibleFrame), current: start).integral
        storia.append((w, start))
        if storia.count > 30 { storia.removeFirst() }
        // l'app deve aver finito il suo trascinamento
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.06) { [weak self] in
            self?.setFrame(w, target)
            self?.lastZona = z
            self?.lastFrame = target
            self?.ciclo = 0
        }
    }

    /// Da chiamare quando si apre il menu: se il permesso è arrivato nel frattempo, si accende il trascinamento.
    func refresh() {
        if isTrusted() { everTrusted = true }
        updateMonitors()
    }
}

/// Anteprima della zona mentre si trascina: rettangolo dell'accento di Hyper+, trasparente ai clic.
final class FinestreOverlay {
    private var win: NSWindow?

    func show(_ r: NSRect) {
        let frame = r.insetBy(dx: 6, dy: 6)
        if win == nil {
            let w = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
            w.isOpaque = false
            w.backgroundColor = .clear
            w.hasShadow = false
            w.ignoresMouseEvents = true
            w.level = .floating
            w.collectionBehavior = [.canJoinAllSpaces, .transient, .ignoresCycle]
            w.isReleasedWhenClosed = false
            w.contentView = FinestreOverlayView(frame: NSRect(origin: .zero, size: frame.size))
            w.contentView?.autoresizingMask = [.width, .height]
            win = w
            w.setFrame(frame, display: true)
            w.alphaValue = 0
            w.orderFrontRegardless()
            NSAnimationContext.runAnimationGroup({ c in c.duration = 0.12; w.animator().alphaValue = 1 }, completionHandler: nil)
            return
        }
        guard let w = win else { return }
        if !w.isVisible { w.alphaValue = 0; w.setFrame(frame, display: true); w.orderFrontRegardless() }
        NSAnimationContext.runAnimationGroup({ c in
            c.duration = 0.12
            w.animator().setFrame(frame, display: true)
            w.animator().alphaValue = 1
        }, completionHandler: nil)
    }

    func hide() {
        guard let w = win, w.isVisible else { return }
        w.orderOut(nil)
    }
}

final class FinestreOverlayView: NSView {
    override func draw(_ dirtyRect: NSRect) {
        let p = NSBezierPath(roundedRect: bounds.insetBy(dx: 1, dy: 1), xRadius: 10, yRadius: 10)
        Style.accent.withAlphaComponent(0.16).setFill()
        p.fill()
        Style.accent.withAlphaComponent(0.75).setStroke()
        p.lineWidth = 2
        p.stroke()
    }
}
