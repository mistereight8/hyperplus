import Cocoa
import WebKit

// Easter egg "Cantiere": platform originale in stile cianografia.
// Si apre scrivendo "cantiere di merda" in una chat.
// Il gioco vive in Resources/cantiere.html (motore unico, lo stesso provato col simulatore)
// e gira dentro una WKWebView. All'avvio gli passiamo le persone dell'ufficio con le loro foto:
// il primo è chi usa questo Mac (personaggio predefinito), poi tutti gli altri.
//
// Livelli: 1 Permesso di costruire (boss tecnico comunale) → 2 Strutture (boss capo cantiere)
// → 3 Finiture (boss committente che vuole l'agibilità). Segreti: "As built" (porta nascosta nel
// livello 1) e "Impianto fognario" (tombino nascosto dentro l'As built).

final class GameWindowController: NSObject, NSWindowDelegate, WKNavigationDelegate {
    private static var current: GameWindowController?

    private let window: NSWindow
    private let web: WKWebView

    static func open() {
        if current == nil { current = GameWindowController() }
        current?.show()
    }

    private override init() {
        let conf = WKWebViewConfiguration()
        if #available(macOS 10.12, *) { conf.mediaTypesRequiringUserActionForPlayback = [] }
        let script = WKUserScript(source: "window.CANTIERE_CONFIG = \(GameWindowController.configJSON());",
                                  injectionTime: .atDocumentStart, forMainFrameOnly: true)
        conf.userContentController.addUserScript(script)

        let frame = NSRect(x: 0, y: 0, width: 960, height: 540)
        web = WKWebView(frame: frame, configuration: conf)
        web.autoresizingMask = [.width, .height]
        window = NSWindow(contentRect: frame,
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        super.init()
        web.navigationDelegate = self
        window.title = "Cantiere"
        window.backgroundColor = NSColor(calibratedRed: 0.106, green: 0.29, blue: 0.53, alpha: 1)
        window.contentView = web
        window.contentAspectRatio = NSSize(width: 16, height: 9)
        window.minSize = NSSize(width: 640, height: 360)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()

        if let url = Bundle.main.url(forResource: "cantiere", withExtension: "html") {
            web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        } else {
            web.loadHTMLString("<body style='background:#1b4a87;color:#fff;font:16px -apple-system;padding:40px'>"
                               + "Il cantiere è chiuso: manca cantiere.html nell'app.</body>", baseURL: nil)
        }
    }

    /// Persone per il selettore del gioco: io per primo, poi gli altri (online prima, poi alfabetico).
    private static func configJSON() -> String {
        let core = AppCore.shared
        var people: [[String: String]] = []
        func add(_ id: String, _ name: String) {
            var p: [String: String] = ["name": name.isEmpty ? "Direttore" : name]
            if let d = core.avatarJPEG(id) { p["face"] = "data:image/jpeg;base64," + d.base64EncodedString() }
            people.append(p)
        }
        add(core.myId, core.myName)
        for peer in core.sortedPeers() where peer.id != core.myId { add(peer.id, peer.name) }
        guard let data = try? JSONSerialization.data(withJSONObject: ["people": people], options: []),
              let s = String(data: data, encoding: .utf8) else { return "{}" }
        return s
    }

    /// Il gioco gira in un processo a parte: se cade, si chiude solo la sua finestra.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { window.close() }

    private func show() {
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
    }

    func windowWillClose(_ notification: Notification) {
        // ferma musica e ciclo di gioco prima di rilasciare la vista
        web.loadHTMLString("", baseURL: nil)
        GameWindowController.current = nil
    }
}
