import Cocoa

// Lettura e scrittura protetta degli archivi JSON (revisione 3, punti 02 e 55).
// - Si distingue il file assente (primo avvio) dal file illeggibile.
// - Un file illeggibile non viene mai sovrascritto: se ne conserva una copia in "Recupero" e le scritture
//   su quel file restano sospese finché l'utente non ripristina una copia valida o decide di ripartire da zero.
// - A ogni avvio, di ogni archivio letto bene si tiene "l'ultima copia valida" (per il ripristino).
// - Ogni scrittura restituisce l'esito vero.

extension Notification.Name {
    static let archivioProblema = Notification.Name("HyperplusArchivioProblema")
}

enum Archivio {
    enum Esito<T> { case assente, letto(T), illeggibile }

    // Gli archivi si scrivono anche fuori dal thread principale (Store): questi insiemi passano da un lucchetto.
    private static let mutex = NSRecursiveLock()
    private static func locked<T>(_ f: () -> T) -> T { mutex.lock(); defer { mutex.unlock() }; return f() }
    private static var _damaged = Set<String>(), _writeFailed = Set<String>(), _frozen = false
    private(set) static var damaged: Set<String> {        // percorsi illeggibili (scritture sospese)
        get { return locked { _damaged } }
        set { locked { _damaged = newValue } }
    }
    private(set) static var writeFailed: Set<String> {    // percorsi la cui ultima scrittura è fallita
        get { return locked { _writeFailed } }
        set { locked { _writeFailed = newValue } }
    }
    /// Durante un ripristino o un reset nessun salvataggio rimasto indietro deve scrivere sopra i file appena sistemati.
    static var frozen: Bool {
        get { return locked { _frozen } }
        set { locked { _frozen = newValue } }
    }
    private static var goodCopied = Set<String>()

    static var recoveryDir: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        return base.appendingPathComponent("Hyperplus-Recupero", isDirectory: true)
    }

    private static func stamp() -> String {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyyMMdd-HHmmss"
        return f.string(from: Date())
    }

    /// Nome riconoscibile della copia: cartella dell'archivio + nome file (es. "Hyperplus_history.json").
    private static func tag(_ url: URL) -> String {
        return url.deletingLastPathComponent().lastPathComponent + "_" + url.lastPathComponent
    }

    static func lastGood(_ url: URL) -> URL? {
        let u = recoveryDir.appendingPathComponent(tag(url) + ".ultima-valida")
        return FileManager.default.fileExists(atPath: u.path) ? u : nil
    }

    static func load<T: Decodable>(_ url: URL, as type: T.Type) -> Esito<T> {
        let fm = FileManager.default
        guard fm.fileExists(atPath: url.path) else { return .assente }
        let fail: () -> Esito<T> = {
            locked { _ = _damaged.insert(url.path) }
            try? fm.createDirectory(at: recoveryDir, withIntermediateDirectories: true)
            // i byte originali restano dove sono; in più una copia datata, che nessun salvataggio tocca
            try? fm.copyItem(at: url, to: recoveryDir.appendingPathComponent(tag(url) + "." + stamp() + ".illeggibile"))
            DispatchQueue.main.async { NotificationCenter.default.post(name: .archivioProblema, object: nil) }
            return .illeggibile
        }
        guard let data = try? Data(contentsOf: url) else { return fail() }
        guard let v = try? JSONDecoder().decode(T.self, from: data) else { return fail() }
        if !goodCopied.contains(url.path) {
            goodCopied.insert(url.path)
            try? fm.createDirectory(at: recoveryDir, withIntermediateDirectories: true)
            let dst = recoveryDir.appendingPathComponent(tag(url) + ".ultima-valida")
            let tmp = recoveryDir.appendingPathComponent(tag(url) + ".ultima-valida.tmp")
            try? fm.removeItem(at: tmp)
            if (try? data.write(to: tmp, options: .atomic)) != nil {
                _ = try? fm.replaceItemAt(dst, withItemAt: tmp)
                if !fm.fileExists(atPath: dst.path) { try? fm.moveItem(at: tmp, to: dst) }
            }
        }
        return .letto(v)
    }

    /// Scrive se il file non è sospeso. true = scritto davvero.
    @discardableResult
    static func write(_ data: Data, to url: URL, privateFile: Bool = false) -> Bool {
        guard !frozen, !damaged.contains(url.path) else { return false }
        do {
            try data.write(to: url, options: .atomic)
            if privateFile { try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: url.path) }
            if locked({ _writeFailed.remove(url.path) }) != nil {
                DispatchQueue.main.async { NotificationCenter.default.post(name: .archivioProblema, object: nil) }
            }
            return true
        } catch {
            if locked({ _writeFailed.insert(url.path).inserted }) {
                DispatchQueue.main.async { NotificationCenter.default.post(name: .archivioProblema, object: nil) }
            }
            return false
        }
    }

    @discardableResult
    static func write<T: Encodable>(_ value: T, to url: URL, privateFile: Bool = false) -> Bool {
        guard let d = try? JSONEncoder().encode(value) else { return false }
        return write(d, to: url, privateFile: privateFile)
    }

    /// Ripristina l'ultima copia valida al posto del file illeggibile (che resta in Recupero).
    static func restore(_ url: URL) -> Bool {
        guard let g = lastGood(url) else { return false }
        let fm = FileManager.default, was = frozen
        frozen = true
        var ok = false
        defer { if !ok { frozen = was } }   // riuscito: resta fermo fino al riavvio, che arriva subito dopo
        let tmp = url.appendingPathExtension("ripristino")
        try? fm.removeItem(at: tmp)
        guard (try? fm.copyItem(at: g, to: tmp)) != nil else { return false }
        guard (try? fm.replaceItemAt(url, withItemAt: tmp)) != nil else { return false }
        locked { _ = _damaged.remove(url.path) }
        ok = true
        return true
    }

    /// L'utente sceglie di ripartire da zero per quel file (l'originale resta in Recupero).
    static func allowOverwrite(_ url: URL) { locked { _ = _damaged.remove(url.path) } }

    static var hasProblems: Bool { return !damaged.isEmpty || !writeFailed.isEmpty }

    /// Testo per l'utente.
    static func report() -> String {
        var lines: [String] = []
        for p in damaged.sorted() {
            lines.append("• " + (p as NSString).lastPathComponent + ": illeggibile. Non viene sovrascritto; copia in "
                         + recoveryDir.path + (lastGood(URL(fileURLWithPath: p)) != nil ? " (c'è un'ultima copia valida)" : " (nessuna copia valida)"))
        }
        for p in writeFailed.sorted() {
            lines.append("• " + (p as NSString).lastPathComponent + ": l'ultimo salvataggio non è riuscito (disco pieno o non scrivibile?)")
        }
        return lines.joined(separator: "\n")
    }

    /// Avviso con le scelte possibili (una volta per problema nuovo).
    private static var shown = Set<String>()
    static func alertIfNeeded() {
        let fresh = damaged.union(writeFailed).subtracting(shown)
        guard !fresh.isEmpty else { return }
        shown.formUnion(fresh)
        let a = NSAlert()
        a.messageText = "Hyper+ ha trovato un problema negli archivi"
        a.informativeText = report() + "\n\nNiente è stato cancellato. Finché il problema resta, i dati di quei file restano solo in memoria e non vengono salvati sopra gli originali."
        a.alertStyle = .critical
        let restorable = damaged.filter { lastGood(URL(fileURLWithPath: $0)) != nil }
        if !restorable.isEmpty { a.addButton(withTitle: "Ripristina le ultime copie valide e riavvia") }
        a.addButton(withTitle: "Continua senza salvare quei file")
        a.addButton(withTitle: "Mostra la cartella Recupero")
        NSApp.activate(ignoringOtherApps: true)
        let r = a.runModal()
        if !restorable.isEmpty && r == .alertFirstButtonReturn {
            var ok = true
            for p in restorable { ok = restore(URL(fileURLWithPath: p)) && ok }
            if ok { AppCore.relaunch() } else { frozen = false; AppCore.shared.alert("Ripristino non riuscito: i file originali sono ancora in " + recoveryDir.path) }
        } else if r == (restorable.isEmpty ? NSApplication.ModalResponse.alertSecondButtonReturn : NSApplication.ModalResponse.alertThirdButtonReturn) {
            try? FileManager.default.createDirectory(at: recoveryDir, withIntermediateDirectories: true)
            NSWorkspace.shared.open(recoveryDir)
        }
    }
}
