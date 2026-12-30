import Cocoa

/// Se Hyper+ si chiude da solo, si riapre in pochi secondi e lascia scritto il perché.
/// All'avvio parte una copia piccolissima dell'app ("--guardia") che dorme finché Hyper+ è aperto: nessun controllo periodico, la sveglia
/// il sistema quando il programma finisce. Uscita voluta (Esci, riavvio, spegnimento) = il segnale "aperto" è stato tolto e non succede niente.
/// Tre chiusure in dieci minuti = non insiste: un'app che si riapre di continuo è peggio di un'app chiusa.
enum Guardia {
    private static var dir: URL { return Store.shared.dir }
    private static var marker: URL { return dir.appendingPathComponent("aperto.txt") }
    static var reports: URL { return dir.appendingPathComponent("Chiusure", isDirectory: true) }

    // MARK: Dentro Hyper+

    static func start() {
        let pid = ProcessInfo.processInfo.processIdentifier
        guard let exe = Bundle.main.executableURL, Bundle.main.bundlePath.hasSuffix(".app"),
              (try? String(pid).write(to: marker, atomically: true, encoding: .utf8)) != nil else { return }
        let p = Process()
        p.executableURL = exe
        p.arguments = ["--guardia", String(pid), marker.path, Bundle.main.bundlePath]
        p.standardInput = FileHandle.nullDevice
        p.standardOutput = FileHandle.nullDevice
        p.standardError = FileHandle.nullDevice
        try? p.run()
        watchMain()
        DispatchQueue.global(qos: .utility).asyncAfter(deadline: .now() + 20) { collect() }
    }

    /// Da chiamare prima di ogni uscita voluta.
    static func leaving() { try? FileManager.default.removeItem(at: marker) }

    /// I rapporti di sistema delle chiusure di Hyper+ si copiano in "Chiusure" (gli ultimi 10): macOS dopo un po' li butta.
    private static func collect() {
        let fm = FileManager.default, src = fm.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs/DiagnosticReports")
        let name = (Bundle.main.executableURL?.lastPathComponent ?? "Hyperplus")
        let files = ((try? fm.contentsOfDirectory(atPath: src.path)) ?? []).filter { $0.hasPrefix(name) && ($0.hasSuffix(".ips") || $0.hasSuffix(".crash")) }
        guard !files.isEmpty else { return }
        try? fm.createDirectory(at: reports, withIntermediateDirectories: true)
        for f in files where !fm.fileExists(atPath: reports.appendingPathComponent(f).path) {
            try? fm.copyItem(at: src.appendingPathComponent(f), to: reports.appendingPathComponent(f))
        }
        trim()
    }

    private static func trim() {
        let fm = FileManager.default
        let all = ((try? fm.contentsOfDirectory(at: reports, includingPropertiesForKeys: [.contentModificationDateKey])) ?? [])
            .sorted { ((try? $0.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate) ?? .distantPast)
                    > ((try? $1.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate) ?? .distantPast) }
        for u in all.dropFirst(10) { try? fm.removeItem(at: u) }
    }

    static var count: Int { return ((try? FileManager.default.contentsOfDirectory(atPath: reports.path)) ?? []).filter { !$0.hasPrefix(".") }.count }

    // App bloccata (non chiusa): se il thread principale non risponde per 20 secondi si scrive una fotografia di cosa stava facendo.
    private static var beat = DispatchTime.now().uptimeNanoseconds
    private static let lock = NSLock()
    private static var timer: DispatchSourceTimer?

    private static func watchMain() {
        var sampled = false
        let t = DispatchSource.makeTimerSource(queue: DispatchQueue(label: "hyperplus.guardia", qos: .utility))
        t.schedule(deadline: .now() + 10, repeating: 10, leeway: .seconds(3))
        t.setEventHandler {
            lock.lock(); let last = beat; lock.unlock()
            if DispatchTime.now().uptimeNanoseconds > last + 25_000_000_000, !sampled {
                sampled = true   // una volta per avvio
                sample()
            }
            DispatchQueue.main.async { lock.lock(); beat = DispatchTime.now().uptimeNanoseconds; lock.unlock() }
        }
        t.resume()
        timer = t
    }

    private static func sample() {
        try? FileManager.default.createDirectory(at: reports, withIntermediateDirectories: true)
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd HH-mm-ss"
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/usr/bin/sample")
        p.arguments = [String(ProcessInfo.processInfo.processIdentifier), "2", "-file", reports.appendingPathComponent("bloccata " + f.string(from: Date()) + ".txt").path]
        p.standardOutput = FileHandle.nullDevice
        p.standardError = FileHandle.nullDevice
        try? p.run()
    }

    // MARK: Nel processo di guardia

    /// Vero se questo processo è la guardia: in quel caso non torna più.
    static func runIfAsked() {
        let a = CommandLine.arguments
        guard a.count == 5, a[1] == "--guardia", let pid = Int32(a[2]) else { return }
        let marker = URL(fileURLWithPath: a[3]), bundle = a[4]
        let s = DispatchSource.makeProcessSource(identifier: pid, eventMask: .exit, queue: .main)
        var done = false
        let ended = {
            guard !done else { return }
            done = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { reopen(marker, pid, bundle); exit(0) }
        }
        s.setEventHandler(handler: ended)
        s.resume()
        if kill(pid, 0) != 0 { ended() }   // finito prima che la guardia fosse pronta
        withExtendedLifetime(s) { dispatchMain() }
    }

    private static func reopen(_ marker: URL, _ pid: Int32, _ bundle: String) {
        guard (try? String(contentsOf: marker, encoding: .utf8)) == String(pid) else { return }   // uscita voluta, o già riaperta
        try? FileManager.default.removeItem(at: marker)
        let log = marker.deletingLastPathComponent().appendingPathComponent("chiusure-inattese.json")
        let now = Date().timeIntervalSince1970
        var l = ((try? Data(contentsOf: log)).flatMap { try? JSONDecoder().decode([Double].self, from: $0) } ?? []).filter { now - $0 < 86400 * 30 }
        l.append(now)
        if let d = try? JSONEncoder().encode(l) { try? d.write(to: log, options: .atomic) }
        guard l.filter({ now - $0 < 600 }).count <= 3, FileManager.default.fileExists(atPath: bundle) else { return }
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/usr/bin/open")
        p.arguments = [bundle]
        try? p.run()
        p.waitUntilExit()
    }
}
