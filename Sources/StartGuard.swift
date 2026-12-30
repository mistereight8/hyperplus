import Cocoa

/// Protezione dell'avvio: ogni passaggio delicato scrive il suo nome in un file prima di partire e lo cancella
/// alla fine. Se l'app si chiude di colpo durante un passaggio, al riavvio il file c'è ancora: quel passaggio
/// viene saltato da lì in poi e lo si dice all'utente. Così un problema su un Mac non impedisce di usare l'app.
/// Registra anche le eccezioni Objective-C non gestite in "ultimo-errore.txt".
enum StartGuard {
    private static var dir: URL { return Store.shared.dir }
    private static var stepURL: URL { return dir.appendingPathComponent("passaggio-in-corso.txt") }
    private static var errorURL: URL { return dir.appendingPathComponent("ultimo-errore.txt") }
    private static let skipKey = "hp.startguard.skip"

    /// Passaggi saltati perché in passato hanno fatto chiudere l'app.
    static var skipped: [String] { return UserDefaults.standard.stringArray(forKey: skipKey) ?? [] }

    /// Da chiamare per primo all'avvio. Restituisce il passaggio che ha fatto chiudere l'app l'ultima volta.
    static func begin() -> String? {
        NSSetUncaughtExceptionHandler { e in
            let text = "Eccezione: \(e.name.rawValue)\nMotivo: \(e.reason ?? "")\n\n" + e.callStackSymbols.joined(separator: "\n")
            try? text.write(to: StartGuard.errorURL, atomically: true, encoding: .utf8)
        }
        // nuova versione dell'app: i passaggi saltati si riprovano (la correzione può essere arrivata con l'aggiornamento, punto 50)
        let ver = (Bundle.main.infoDictionary?["CFBundleVersion"] as? String) ?? ""
        if UserDefaults.standard.string(forKey: "hp.startguard.version") != ver {
            UserDefaults.standard.set(ver, forKey: "hp.startguard.version")
            if !skipped.isEmpty || FileManager.default.fileExists(atPath: stepURL.path) {
                UserDefaults.standard.removeObject(forKey: skipKey)
                try? FileManager.default.removeItem(at: stepURL)
                return nil
            }
        }
        guard let step = try? String(contentsOf: stepURL, encoding: .utf8), !step.isEmpty else { return nil }
        try? FileManager.default.removeItem(at: stepURL)
        var s = skipped
        if !s.contains(step) { s.append(step) }
        UserDefaults.standard.set(s, forKey: skipKey)
        return step
    }

    /// Esegue un passaggio dell'avvio, a meno che in passato abbia fatto chiudere l'app.
    static func run(_ step: String, _ block: () -> Void) {
        guard !skipped.contains(step) else { return }
        try? step.write(to: stepURL, atomically: true, encoding: .utf8)
        block()
        try? FileManager.default.removeItem(at: stepURL)
    }

    /// Uscita voluta durante un passaggio: non è un guasto, la volta dopo il passaggio non va saltato.
    static func clear() {
        try? FileManager.default.removeItem(at: stepURL)
        Guardia.leaving()
    }

    static var lastError: String? {
        return try? String(contentsOf: errorURL, encoding: .utf8)
    }

    /// Riattiva tutti i passaggi saltati (dopo un aggiornamento che li corregge).
    static func reset() {
        UserDefaults.standard.removeObject(forKey: skipKey)
        try? FileManager.default.removeItem(at: errorURL)
    }
}
