import Cocoa

/// Collegamento con Print+ (l'app di stampa dello studio, repository mistereight8/printplus).
/// Hyper+ non stampa da sé: passa il file a Print+, che si apre con la tavola già caricata
/// e lì si scelgono stampante, formato, scala e copie.
enum PrintPlusLink {
    static let bundleId = "it.signorottoandpartners.printplus"

    /// Gli stessi formati che Print+ accetta (PDF e immagini).
    static let extensions: Set<String> = ["pdf", "jpg", "jpeg", "png", "tif", "tiff", "heic", "heif", "gif", "bmp", "webp"]

    static func canPrint(_ path: String) -> Bool {
        return extensions.contains((path as NSString).pathExtension.lowercased())
    }

    /// Print+ installata su questo Mac (cercata ogni volta: può essere installata o tolta ad app aperta).
    static var appURL: URL? {
        return NSWorkspace.shared.urlForApplication(withBundleIdentifier: bundleId)
    }

    static var isInstalled: Bool { return appURL != nil }

    /// Apre i file in Print+. Restituisce un messaggio d'errore leggibile, o nil se è andata.
    @discardableResult
    static func print(_ urls: [URL]) -> String? {
        let files = urls.filter { canPrint($0.path) && FileManager.default.fileExists(atPath: $0.path) }
        guard !files.isEmpty else { return "Print+ stampa solo PDF e immagini." }
        guard let app = appURL else {
            return "Print+ non è installata su questo Mac.\nInstallala in Applicazioni e riprova."
        }
        // /usr/bin/open -a: funziona uguale da Mojave all'ultimo macOS, senza API deprecate
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/usr/bin/open")
        p.arguments = ["-a", app.path] + files.map { $0.path }
        do { try p.run() } catch { return "Non riesco ad aprire Print+: " + error.localizedDescription }
        return nil
    }
}
