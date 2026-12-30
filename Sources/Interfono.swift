import Cocoa
import AVFoundation
import CoreAudio

// Interfono e annunci, solo in rete locale.
//
// Interfono: tieni premuto e la voce esce dal vivo dal Mac del collega (o dei colleghi del gruppo).
// Annuncio (modalità segreta, /annuncio): din-don a tre note e voce con l'effetto "altoparlante del supermercato"
// su tutti i Mac. Con un microfono esterno (cuffie, AirPods, USB) va in diretta; con il microfono del Mac si
// registra mentre tieni premuto e parte quando rilasci: niente effetto Larsen tra le casse dello studio.
// "/annuncio testo" lo legge la voce italiana del Mac. Formato in rete: PCM 16 bit, 16 kHz, mono.

final class Interfono: NSObject, NSSpeechSynthesizerDelegate {
    static let shared = Interfono()
    static let rate = 16000.0
    static let maxRecord = 20.0          // secondi di un annuncio registrato
    static let maxLive = 60.0            // secondi di diretta
    static let announceGap = 600.0       // un annuncio ogni 10 minuti per persona (chi riceve lo fa rispettare)

    enum Mode: String { case intercom, announce }

    /// Annunci che ricevo: "si" (tutto), "dindon" (solo il din-don, la voce con "Ascolta"), "no" (solo l'avviso a schermo).
    static var announcePref: String {
        get { return UserDefaults.standard.string(forKey: "hp.annunci") ?? "si" }
        set { UserDefaults.standard.set(newValue, forKey: "hp.annunci") }
    }

    private let core = AppCore.shared
    private let aq = DispatchQueue(label: "hyperplus.voce")
    private let pcm = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: Interfono.rate, channels: 1, interleaved: true)!
    private let flt = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: Interfono.rate, channels: 1, interleaved: false)!

    override init() {
        super.init()
        core.net.onVoice = { [weak self] h, d in self?.voiceChunk(h, d) }
    }

    // MARK: - Chi può ricevere

    func reachable(_ ids: [String]) -> [String] {
        return ids.filter { $0 != core.myId && core.net.isOnline($0) && core.peerCan($0, "voce") }
    }

    func targets(for c: ConvRef) -> [String] {
        switch c.kind {
        case .direct: return [c.id]
        case .group: return core.store.groups[c.id]?.members ?? []
        case .all: return Array(core.net.onlineIds)
        }
    }

    // MARK: - Microfono

    private func withMicrophone(_ go: @escaping (Bool) -> Void) {
        switch AVCaptureDevice.authorizationStatus(for: .audio) {
        case .authorized: go(true)
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .audio) { ok in DispatchQueue.main.async { go(ok) } }
        default:
            core.alert("Hyper+ non può usare il microfono. Attivalo in Preferenze di Sistema → Sicurezza e privacy → Privacy → Microfono.")
            go(false)
        }
    }

    /// Microfono in uso esterno al Mac (cuffie, AirPods, USB): allora l'annuncio può andare in diretta.
    static func externalMic() -> Bool {
        var dev = AudioDeviceID(0)
        var size = UInt32(MemoryLayout<AudioDeviceID>.size)
        var addr = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultInputDevice,
                                              mScope: kAudioObjectPropertyScopeGlobal, mElement: 0)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &dev) == noErr, dev != 0 else { return false }
        var t = UInt32(0)
        size = UInt32(MemoryLayout<UInt32>.size)
        addr.mSelector = kAudioDevicePropertyTransportType
        guard AudioObjectGetPropertyData(dev, &addr, 0, nil, &size, &t) == noErr else { return false }
        return t != kAudioDeviceTransportTypeBuiltIn
    }

    // MARK: - Parlare (tieni premuto)

    private var engine: AVAudioEngine?
    private var converter: AVAudioConverter?
    private var senders: [PeerService.VoiceSender] = []
    private var recorded = Data()
    private var talking: Mode?
    private var live = false
    private var wantTalk = false
    private var sentSamples = 0
    private var talkStart = Date()
    private var limitTimer: Timer?
    private var streamId = ""
    private var talkTargets: [String] = []
    var onLevel: ((Float) -> Void)?       // livello del microfono 0…1 (per l'interfaccia), sul thread principale
    var isTalking: Bool { return talking != nil }

    /// Inizio: interfono sempre in diretta; annuncio in diretta solo con un microfono esterno.
    func begin(_ mode: Mode, to ids: [String]) {
        guard talking == nil else { return }
        let to = reachable(ids)
        guard !to.isEmpty else {
            core.alert(mode == .intercom ? "Nessuno da raggiungere: il collega non è in rete o non ha ancora la versione di Hyper+ con l'interfono."
                                         : "Nessun Mac in rete con la versione di Hyper+ che riceve gli annunci.")
            return
        }
        wantTalk = true
        withMicrophone { [weak self] ok in
            guard let self = self, ok, self.wantTalk, self.talking == nil else { return }
            self.start(mode, to)
        }
    }

    private func start(_ mode: Mode, _ to: [String]) {
        let e = AVAudioEngine()
        let input = e.inputNode
        let inFmt = input.outputFormat(forBus: 0)
        guard inFmt.sampleRate > 0, inFmt.channelCount > 0, let conv = AVAudioConverter(from: inFmt, to: pcm) else {
            core.alert("Nessun microfono disponibile su questo Mac.")
            return
        }
        conv.downmix = true
        talking = mode
        live = mode == .intercom || Interfono.externalMic()
        talkTargets = to
        streamId = UUID().uuidString
        talkStart = Date()
        sentSamples = 0
        recorded = Data()
        converter = conv
        if live {
            var h = WireHeader(type: "voice", fromId: core.myId, fromName: core.myName)
            h.text = mode.rawValue
            h.msgId = streamId
            h.date = talkStart
            senders = to.compactMap { core.net.openVoice(to: $0, header: h) }
        }
        var failed: String?
        let problem = HPTry {
            input.installTap(onBus: 0, bufferSize: 1024, format: inFmt) { [weak self] buf, _ in self?.captured(buf) }
            e.prepare()
            do { try e.start() } catch { failed = error.localizedDescription }
        }
        if let why = failed ?? problem {   // cuffie staccate proprio adesso, microfono occupato: si dice, non si chiude tutto
            _ = HPTry { input.removeTap(onBus: 0) }
            talking = nil
            senders.forEach { $0.close() }
            senders = []
            core.alert("Il microfono non si avvia: " + why)
            return
        }
        engine = e
        let limit = live ? Interfono.maxLive : Interfono.maxRecord
        limitTimer = Timer.scheduledTimer(withTimeInterval: limit, repeats: false) { [weak self] _ in self?.end() }
    }

    /// Fine (rilascio del pulsante o tempo scaduto). Un annuncio registrato parte adesso.
    func end() {
        wantTalk = false
        guard let mode = talking else { return }
        talking = nil
        limitTimer?.invalidate()
        limitTimer = nil
        _ = HPTry { self.engine?.inputNode.removeTap(onBus: 0); self.engine?.stop() }
        engine = nil
        onLevel?(0)
        aq.async { [weak self] in
            guard let self = self else { return }
            self.senders.forEach { $0.close() }
            self.senders = []
            guard !self.live, mode == .announce else { return }
            let clip = self.recorded
            DispatchQueue.main.async {
                guard Double(clip.count) / 2 / Interfono.rate >= 0.5 else {
                    self.core.alert("Annuncio troppo breve: tieni premuto mentre parli.")
                    return
                }
                self.sendClip(clip, caption: nil)
            }
        }
    }

    private func captured(_ buf: AVAudioPCMBuffer) {
        guard let conv = converter else { return }
        let cap = AVAudioFrameCount(Double(buf.frameLength) * Interfono.rate / buf.format.sampleRate + 64)
        guard let out = AVAudioPCMBuffer(pcmFormat: pcm, frameCapacity: cap) else { return }
        var given = false
        var err: NSError?
        conv.convert(to: out, error: &err) { _, status in
            if given { status.pointee = .noDataNow; return nil }
            given = true
            status.pointee = .haveData
            return buf
        }
        guard out.frameLength > 0, let p = out.int16ChannelData else { return }
        let n = Int(out.frameLength)
        var peak: Int32 = 0
        for i in 0..<n { peak = max(peak, abs(Int32(p[0][i]))) }
        let data = Data(bytes: p[0], count: n * 2)
        let level = Float(peak) / 32768
        DispatchQueue.main.async { [weak self] in self?.onLevel?(level) }
        aq.async { [weak self] in
            guard let self = self else { return }
            if self.live {
                // ora di registrazione del blocco: chi ascolta suona tutti i blocchi allo stesso istante
                let ms = (self.talkStart.timeIntervalSince1970 + Double(self.sentSamples) / Interfono.rate) * 1000
                self.sentSamples += n
                var bits = ms.bitPattern.littleEndian
                var chunk = Data(bytes: &bits, count: 8)
                chunk.append(self.gated(data, peak: peak))
                self.senders.forEach { $0.send(chunk) }
            } else if Double(self.recorded.count) / 2 < Interfono.maxRecord * Interfono.rate {
                self.recorded.append(data)
            }
        }
    }

    /// Soglia: tra una parola e l'altra si manda silenzio (niente rumore di fondo né rientri dalle casse vicine).
    private var quietSince: Date?
    private func gated(_ d: Data, peak: Int32) -> Data {
        guard talking == .announce || !live else { return d }
        if peak > 900 { quietSince = nil; return d }
        if quietSince == nil { quietSince = Date() }
        if Date().timeIntervalSince(quietSince!) < 0.35 { return d }
        return Data(count: d.count)
    }

    // MARK: - Annunci registrati e letti dalla voce

    /// Manda una clip a tutti i Mac in rete: suona ovunque allo stesso istante, tra 1,2 secondi.
    func sendClip(_ clip: Data, caption: String?) {
        let to = reachable(Array(core.net.onlineIds))
        guard !to.isEmpty else { core.alert("Nessun Mac in rete con la versione di Hyper+ che riceve gli annunci."); return }
        var h = WireHeader(type: "announce", fromId: core.myId, fromName: core.myName)
        h.blob = clip
        h.text = caption
        h.msgId = UUID().uuidString
        h.date = Date().addingTimeInterval(1.2)
        for p in to { core.net.send(to: p, header: h, fileURL: nil, label: "") { _ in } }
        GestureCard(image: HPIcon.megaphone.image(size: 44), title: "Annuncio partito", subtitle: "Lo sentono \(to.count) Mac dello studio", seconds: 3).show()
    }

    private var synth: NSSpeechSynthesizer?
    private var synthFile: URL?
    private var synthCaption = ""

    /// "/annuncio testo": la voce italiana del Mac lo legge, poi parte come un annuncio registrato.
    func speakAnnouncement(_ text: String) {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty, synth == nil else { return }
        let s = NSSpeechSynthesizer()
        if let v = NSSpeechSynthesizer.availableVoices.first(where: { v in
            (NSSpeechSynthesizer.attributes(forVoice: v)[NSSpeechSynthesizer.VoiceAttributeKey.localeIdentifier] as? String)?.hasPrefix("it") == true
        }) { _ = s.setVoice(v) }
        let url = AppCore.tempFile("annuncio.aiff")
        s.delegate = self
        synth = s
        synthFile = url
        synthCaption = String(t.prefix(200))
        if !s.startSpeaking("Attenzione. " + t, to: url) { synth = nil; core.alert("La voce del Mac non è disponibile.") }
    }

    func speechSynthesizer(_ sender: NSSpeechSynthesizer, didFinishSpeaking finishedSpeaking: Bool) {
        let url = synthFile, caption = synthCaption
        synth = nil
        synthFile = nil
        guard finishedSpeaking, let u = url, let clip = Interfono.loadClip(u, into: pcm) else {
            core.alert("La voce del Mac non è riuscita a preparare l'annuncio.")
            return
        }
        try? FileManager.default.removeItem(at: u)
        sendClip(clip, caption: caption)
    }

    /// File audio → PCM 16 bit 16 kHz mono, al massimo 20 secondi.
    static func loadClip(_ url: URL, into fmt: AVAudioFormat) -> Data? {
        guard let f = try? AVAudioFile(forReading: url),
              let inBuf = AVAudioPCMBuffer(pcmFormat: f.processingFormat, frameCapacity: AVAudioFrameCount(min(f.length, Int64(f.processingFormat.sampleRate * maxRecord)))),
              (try? f.read(into: inBuf)) != nil,
              let conv = AVAudioConverter(from: f.processingFormat, to: fmt) else { return nil }
        conv.downmix = true
        let cap = AVAudioFrameCount(Double(inBuf.frameLength) * rate / f.processingFormat.sampleRate + 64)
        guard let out = AVAudioPCMBuffer(pcmFormat: fmt, frameCapacity: cap) else { return nil }
        var given = false
        var err: NSError?
        conv.convert(to: out, error: &err) { _, status in
            if given { status.pointee = .endOfStream; return nil }
            given = true
            status.pointee = .haveData
            return inBuf
        }
        guard out.frameLength > 0, let p = out.int16ChannelData else { return nil }
        return Data(bytes: p[0], count: Int(out.frameLength) * 2)
    }

    // MARK: - Ascoltare

    private var playEngine: AVAudioEngine?
    private var announcePlayer = AVAudioPlayerNode()
    private var dryPlayer = AVAudioPlayerNode()
    private var lastAnnounce: [String: Date] = [:]
    private var lastClip: [String: Data] = [:]      // per "Ascolta" quando l'annuncio non è stato suonato

    /// Catena audio: annunci con din-don, filtro da altoparlante, distorsione "torre radio" e riverbero da capannone;
    /// interfono solo ripulito dai bassi.
    private func ensureEngine() -> AVAudioEngine? {
        if let e = playEngine, e.isRunning { return e }
        let e = AVAudioEngine()
        announcePlayer = AVAudioPlayerNode()
        dryPlayer = AVAudioPlayerNode()
        let eq = AVAudioUnitEQ(numberOfBands: 3)
        eq.bands[0].filterType = .highPass
        eq.bands[0].frequency = 380
        eq.bands[0].bypass = false
        eq.bands[1].filterType = .lowPass
        eq.bands[1].frequency = 3300
        eq.bands[1].bypass = false
        eq.bands[2].filterType = .parametric
        eq.bands[2].frequency = 1800
        eq.bands[2].bandwidth = 1.2
        eq.bands[2].gain = 5
        eq.bands[2].bypass = false
        let dist = AVAudioUnitDistortion()
        dist.loadFactoryPreset(.speechRadioTower)
        dist.wetDryMix = 30
        let rev = AVAudioUnitReverb()
        rev.loadFactoryPreset(.largeHall2)
        rev.wetDryMix = 26
        let eq2 = AVAudioUnitEQ(numberOfBands: 1)
        eq2.bands[0].filterType = .highPass
        eq2.bands[0].frequency = 120
        eq2.bands[0].bypass = false
        var running = false
        let ann = announcePlayer, dry = dryPlayer
        _ = HPTry {   // senza un'uscita audio valida queste chiamate sollevano un'eccezione invece di dare errore
            for n in [ann, eq, dist, rev, dry, eq2] as [AVAudioNode] { e.attach(n) }
            e.connect(ann, to: eq, format: self.flt)
            e.connect(eq, to: dist, format: self.flt)
            e.connect(dist, to: rev, format: self.flt)
            e.connect(rev, to: e.mainMixerNode, format: nil)
            e.connect(dry, to: eq2, format: self.flt)
            e.connect(eq2, to: e.mainMixerNode, format: nil)
            e.mainMixerNode.outputVolume = 0.85
            e.prepare()
            running = (try? e.start()) != nil
        }
        guard running else { return nil }
        playEngine = e
        return e
    }

    /// Finita la voce il motore si spegne: lasciato acceso consuma e può tenere sveglio il Mac. Al prossimo annuncio si riaccende da sé.
    private var idleTimer: Timer?
    private func stopWhenIdle(after sec: TimeInterval) {
        idleTimer?.invalidate()
        idleTimer = Timer.scheduledTimer(withTimeInterval: sec, repeats: false) { [weak self] _ in
            guard let self = self else { return }
            guard self.incoming.isEmpty else { self.stopWhenIdle(after: 10); return }
            self.announcePlayer.stop()
            self.dryPlayer.stop()
            self.playEngine?.stop()
            self.playEngine = nil
        }
    }

    private func floats(_ d: Data) -> AVAudioPCMBuffer? {
        let n = d.count / 2
        guard n > 0, let b = AVAudioPCMBuffer(pcmFormat: flt, frameCapacity: AVAudioFrameCount(n)), let out = b.floatChannelData else { return nil }
        d.withUnsafeBytes { (raw: UnsafeRawBufferPointer) in
            let s = raw.bindMemory(to: Int16.self)
            for i in 0..<n { out[0][i] = Float(Int16(littleEndian: s[i])) / 32768 }
        }
        b.frameLength = AVAudioFrameCount(n)
        return b
    }

    /// Din-don a tre note (sol, do, mi) con timbro di campana; in discesa alla fine.
    private func chime(up: Bool) -> AVAudioPCMBuffer? {
        let notes: [Double] = up ? [392.0, 523.25, 659.25] : [659.25, 523.25, 392.0]
        let step = up ? 0.42 : 0.3, tail = 1.1
        let total = Int((step * Double(notes.count - 1) + tail) * Interfono.rate)
        guard let b = AVAudioPCMBuffer(pcmFormat: flt, frameCapacity: AVAudioFrameCount(total)), let out = b.floatChannelData else { return nil }
        for i in 0..<total { out[0][i] = 0 }
        for (k, f) in notes.enumerated() {
            let start = Int(step * Double(k) * Interfono.rate)
            for i in start..<total {
                let t = Double(i - start) / Interfono.rate
                let env = exp(-t * 3.2) * min(1, t * 200)
                let v = sin(2 * .pi * f * t) + 0.35 * sin(2 * .pi * f * 2.0 * t) * exp(-t * 6) + 0.12 * sin(2 * .pi * f * 3.01 * t) * exp(-t * 9)
                out[0][i] += Float(0.32 * env * v)
            }
        }
        b.frameLength = AVAudioFrameCount(total)
        return b
    }

    private func silence(_ sec: Double) -> AVAudioPCMBuffer? {
        let n = Int(sec * Interfono.rate)
        guard let b = AVAudioPCMBuffer(pcmFormat: flt, frameCapacity: AVAudioFrameCount(n)), let out = b.floatChannelData else { return nil }
        for i in 0..<n { out[0][i] = 0 }
        b.frameLength = AVAudioFrameCount(n)
        return b
    }

    /// Ora del calendario → ora dell'audio (per suonare tutti insieme).
    private func hostTime(at date: Date) -> AVAudioTime {
        let dt = max(0.03, date.timeIntervalSinceNow)
        return AVAudioTime(hostTime: mach_absolute_time() + AVAudioTime.hostTime(forSeconds: dt))
    }

    /// Si suona davvero? No in chiamata, no se l'ho chiesto, no se la stessa persona ha già annunciato da poco.
    private func mayPlayAnnounce(from id: String) -> (play: Bool, chimeOnly: Bool) {
        if CallDetector.inCall() { return (false, false) }
        if let l = lastAnnounce[id], Date().timeIntervalSince(l) < Interfono.announceGap { return (false, false) }
        switch Interfono.announcePref {
        case "no": return (false, false)
        case "dindon": return (true, true)
        default: return (true, false)
        }
    }

    func receiveAnnounce(_ h: WireHeader) {
        guard let clip = h.blob, clip.count >= 1600, clip.count <= Int(Interfono.maxRecord * Interfono.rate * 2) + 4096 else { return }
        let decision = mayPlayAnnounce(from: h.fromId)
        lastAnnounce[h.fromId] = Date()
        lastClip[h.fromId] = clip
        if decision.play, let e = ensureEngine(), e.isRunning {
            let p = announcePlayer
            p.stop()   // riparte da zero: così suona all'istante stabilito, insieme agli altri Mac
            if let c = chime(up: true) { p.scheduleBuffer(c, completionHandler: nil) }
            if !decision.chimeOnly {
                if let s = silence(0.15) { p.scheduleBuffer(s, completionHandler: nil) }
                if let v = floats(clip) { p.scheduleBuffer(v, completionHandler: nil) }
                if let s = silence(0.3) { p.scheduleBuffer(s, completionHandler: nil) }
                if let c = chime(up: false) { p.scheduleBuffer(c, completionHandler: nil) }
            }
            let when = min(h.date ?? Date(), Date().addingTimeInterval(3))   // orari strani: al massimo 3 secondi di attesa
            _ = HPTry { p.play(at: self.hostTime(at: when)) }
            stopWhenIdle(after: 12 + Double(clip.count) / 2 / Interfono.rate)
        }
        announceCard(h, played: decision.play && !decision.chimeOnly)
    }

    private func announceCard(_ h: WireHeader, played: Bool) {
        let name = h.fromName.isEmpty ? core.peerName(h.fromId) : h.fromName
        let img = core.avatar(h.fromId) ?? Style.badgeImage(Style.initials(name), size: 60)
        let sub = h.text.map { "“" + $0 + "”" } ?? (played ? "parla a tutto lo studio" : "ha fatto un annuncio")
        let card = GestureCard(image: img, title: name + " · annuncio", subtitle: sub, button: played ? nil : "Ascolta", seconds: played ? 8 : 20)
        let from = h.fromId
        card.onButton = { [weak self] in self?.replay(from) }
        card.show()
    }

    /// "Ascolta": la voce dell'ultimo annuncio di quella persona, solo su questo Mac.
    func replay(_ id: String) {
        guard let clip = lastClip[id], let e = ensureEngine(), e.isRunning, let v = floats(clip) else { return }
        let p = announcePlayer
        p.stop()
        if let c = chime(up: true) { p.scheduleBuffer(c, completionHandler: nil) }
        p.scheduleBuffer(v, completionHandler: nil)
        _ = HPTry { p.play() }
        stopWhenIdle(after: 8 + Double(clip.count) / 2 / Interfono.rate)
    }

    // MARK: - Voce in diretta in arrivo

    private final class Incoming {
        let id: String, from: String, name: String, mode: Mode
        var started = false
        var play = true
        var chimeOnly = false
        var clip = Data()
        var card: GestureCard?
        init(id: String, from: String, name: String, mode: Mode) { self.id = id; self.from = from; self.name = name; self.mode = mode }
    }
    private var incoming: [String: Incoming] = [:]

    /// Chiamata sulla coda di rete: si passa al thread principale (pochi blocchi al secondo).
    private func voiceChunk(_ h: WireHeader, _ d: Data?) {
        DispatchQueue.main.async { [weak self] in self?.voiceChunkMain(h, d) }
    }

    private func voiceChunkMain(_ h: WireHeader, _ d: Data?) {
        let key = h.msgId ?? ""
        guard !key.isEmpty, let mode = Mode(rawValue: h.text ?? "") else { return }
        var s = incoming[key]
        if s == nil {
            guard d != nil else { return }
            if incoming.values.contains(where: { $0.mode == mode }) { return }   // ne suona una alla volta
            let st = Incoming(id: key, from: h.fromId, name: h.fromName.isEmpty ? core.peerName(h.fromId) : h.fromName, mode: mode)
            if mode == .announce {
                let dec = mayPlayAnnounce(from: h.fromId)
                st.play = dec.play
                st.chimeOnly = dec.chimeOnly
                lastAnnounce[h.fromId] = Date()
            } else {
                st.play = !CallDetector.inCall()
            }
            incoming[key] = st
            s = st
            startIncoming(st)
        }
        guard let st = s else { return }
        guard let chunk = d else { finishIncoming(st); return }
        guard chunk.count > 8 else { return }
        var bits: UInt64 = 0
        for (i, byte) in chunk.prefix(8).enumerated() { bits |= UInt64(byte) << (8 * UInt64(i)) }
        let ms = Double(bitPattern: bits)
        let audio = chunk.dropFirst(8)
        if st.clip.count < Int(Interfono.maxLive * Interfono.rate * 2) { st.clip.append(audio) }
        guard st.play, !(st.mode == .announce && st.chimeOnly), let e = ensureEngine(), e.isRunning, let buf = floats(Data(audio)) else { return }
        let p = st.mode == .announce ? announcePlayer : dryPlayer
        p.scheduleBuffer(buf, completionHandler: nil)
        if !st.started {
            st.started = true
            // ritardo fisso dall'ora di registrazione: tutti i Mac suonano lo stesso pezzo insieme
            let delay = st.mode == .announce ? 0.35 : 0.15
            let when = Date(timeIntervalSince1970: ms / 1000 + delay)
            p.play(at: hostTime(at: min(when, Date().addingTimeInterval(1))))
        }
    }

    private func startIncoming(_ st: Incoming) {
        let img = core.avatar(st.from) ?? Style.badgeImage(Style.initials(st.name), size: 60)
        if st.mode == .announce {
            // annuncio in diretta: prima il din-don, la voce si accoda (circa 2 secondi dopo chi parla)
            if st.play, let e = ensureEngine(), e.isRunning, let c = chime(up: true) {
                announcePlayer.stop()
                announcePlayer.scheduleBuffer(c, completionHandler: nil)
                _ = HPTry { self.announcePlayer.play() }
            }
            st.started = true
            let card = GestureCard(image: img, title: st.name + " · annuncio", subtitle: "parla a tutto lo studio", seconds: Interfono.maxLive + 5)
            card.show()
            st.card = card
        } else {
            if st.play, let e = ensureEngine(), e.isRunning { dryPlayer.stop() }
            let card = GestureCard(image: img, title: st.name + " · interfono", subtitle: st.play ? "ti parla all'interfono" : "ti ha parlato mentre eri in chiamata",
                                   seconds: Interfono.maxLive + 5)
            card.show()
            st.card = card
        }
    }

    private func finishIncoming(_ st: Incoming) {
        incoming[st.id] = nil
        st.card?.close()
        stopWhenIdle(after: 15)   // coda di voce e din-don di chiusura compresi
        lastClip[st.from] = st.clip
        if st.mode == .announce {
            if st.play && !st.chimeOnly, playEngine?.isRunning == true {
                if let s = silence(0.3) { announcePlayer.scheduleBuffer(s, completionHandler: nil) }
                if let c = chime(up: false) { announcePlayer.scheduleBuffer(c, completionHandler: nil) }
            } else if st.clip.count > 1600 {
                announceCard(WireHeader(type: "announce", fromId: st.from, fromName: st.name), played: false)
            }
        } else if !st.play, st.clip.count > 1600 {
            let img = core.avatar(st.from) ?? Style.badgeImage(Style.initials(st.name), size: 60)
            let card = GestureCard(image: img, title: st.name + " · interfono", subtitle: "ti ha parlato", button: "Ascolta", seconds: 30)
            let from = st.from
            card.onButton = { [weak self] in self?.replayDry(from) }
            card.show()
        }
    }

    private func replayDry(_ id: String) {
        guard let clip = lastClip[id], let e = ensureEngine(), e.isRunning, let v = floats(clip) else { return }
        dryPlayer.stop()
        dryPlayer.scheduleBuffer(v, completionHandler: nil)
        _ = HPTry { self.dryPlayer.play() }
        stopWhenIdle(after: 8 + Double(clip.count) / 2 / Interfono.rate)
    }
}

// MARK: - Pulsante "tieni premuto"

/// Testo come i pulsanti della chat; mentre è premuto diventa vermiglio e mostra il livello della voce.
final class HoldTextButton: NSView {
    var text: String { didSet { needsDisplay = true } }
    var activeText: String
    var size: CGFloat
    var onDown: (() -> Void)?
    var onUp: (() -> Void)?
    var level: Float = 0 { didSet { needsDisplay = true } }
    private(set) var held = false { didSet {
        // solo icona: mentre si parla si allarga verso sinistra per far posto alla scritta e al livello della voce
        if text.isEmpty, held != oldValue { frame = NSRect(x: frame.minX + (held ? -92 : 92), y: frame.minY, width: frame.width + (held ? 92 : -92), height: frame.height) }
        needsDisplay = true
    } }
    var icon: HPIcon? { didSet { needsDisplay = true } }

    init(_ text: String, active: String, size: CGFloat = 11, frame: NSRect) {
        self.text = text
        self.activeText = active
        self.size = size
        super.init(frame: frame)
        setAccessibilityRole(.button)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) non usato") }

    override func draw(_ dirtyRect: NSRect) {
        var x: CGFloat = 0
        if text.isEmpty, let i = icon {
            let side = size + 4
            if held { Style.paper.setFill(); NSBezierPath.fill(bounds) }
            i.draw(in: NSRect(x: bounds.maxX - side - 1, y: (bounds.height - side) / 2, width: side, height: side), flipped: isFlipped, ink: held ? Style.accent : Style.ink)
            guard held else { return }
            let s = Style.label(activeText, size: 12.5, color: Style.accent, spacing: 0, medium: true)
            s.draw(at: NSPoint(x: 0, y: (bounds.height - s.size().height) / 2))
            Style.accent.setFill()
            NSBezierPath.fill(NSRect(x: 0, y: isFlipped ? bounds.maxY - 2 : 0, width: max(2, (bounds.width - side - 8) * CGFloat(min(1, level * 3))), height: 2))
            return
        }
        if let i = icon {
            let side = size + 4
            i.draw(in: NSRect(x: 0, y: (bounds.height - side) / 2, width: side, height: side), flipped: isFlipped,
                   ink: held ? Style.accent : Style.muted)
            x = side + 5
        }
        let s = Style.label(held ? activeText : text, size: size, color: held ? Style.accent : Style.ink, spacing: 0.3, medium: held)
        let sz = s.size()
        s.draw(at: NSPoint(x: x, y: (bounds.height - sz.height) / 2))
        if held {
            let w = min(bounds.width - x - sz.width - 6, 30) * CGFloat(min(1, level * 3))
            Style.accent.setFill()
            NSBezierPath.fill(NSRect(x: x + sz.width + 4, y: bounds.midY - 1, width: max(1, w), height: 2))
        }
    }

    override func mouseDown(with event: NSEvent) { held = true; onDown?() }
    override func mouseUp(with event: NSEvent) { held = false; level = 0; onUp?() }
    override func resetCursorRects() { addCursorRect(bounds, cursor: .pointingHand) }
}

// MARK: - Pannello dell'annuncio (/annuncio)

final class AnnouncePanel: NSObject, NSWindowDelegate {
    static let shared = AnnouncePanel()
    private var panel: NSPanel?
    private var mic: NSTextField?
    private let text = NSTextField()

    func show() {
        if panel == nil { build() }
        mic?.stringValue = Interfono.externalMic()
            ? "Microfono esterno: l'annuncio va in diretta mentre parli."
            : "Microfono del Mac: si registra mentre tieni premuto (al massimo 20 secondi) e parte quando rilasci."
        NSApp.activate(ignoringOtherApps: true)
        panel?.center()
        panel?.makeKeyAndOrderFront(nil)
    }

    private func build() {
        let r = NSRect(x: 0, y: 0, width: 420, height: 312)
        let p = NSPanel(contentRect: r, styleMask: [.titled, .closable], backing: .buffered, defer: false)
        p.title = "Annuncio"
        Style.dress(p)
        p.isReleasedWhenClosed = false
        p.hidesOnDeactivate = false
        p.level = .floating
        p.delegate = self
        let v = FlatPaperView(frame: r)

        let title = NSTextField(labelWithString: "")
        title.attributedStringValue = Style.title("Annuncio", size: 32)
        title.frame = NSRect(x: 24, y: 262, width: 370, height: 42)
        v.addSubview(title)

        let m = NSTextField(wrappingLabelWithString: "")
        m.font = Style.font(12.5)
        m.textColor = Style.muted
        m.frame = NSRect(x: 26, y: 218, width: 366, height: 34)
        v.addSubview(m)
        mic = m

        let hold = HoldTextButton("Tieni premuto e parla", active: "Ti sentono…", size: 16, frame: NSRect(x: 28, y: 168, width: 364, height: 34))
        hold.icon = .mic
        hold.onDown = { [weak hold] in
            Interfono.shared.onLevel = { l in hold?.level = l }
            Interfono.shared.begin(.announce, to: Array(AppCore.shared.net.onlineIds))
        }
        hold.onUp = { Interfono.shared.end() }
        v.addSubview(hold)

        let brioche = PaperButton("Ci sono le brioche!", target: self, action: #selector(preset(_:)))
        brioche.frame = NSRect(x: 28, y: 122, width: 150, height: 28)
        v.addSubview(brioche)

        text.placeholderString = "Scrivi e lo legge la voce del Mac"
        text.isBordered = false
        text.drawsBackground = false
        text.focusRingType = .none
        text.font = Style.font(13.5)
        text.frame = NSRect(x: 26, y: 76, width: 270, height: 22)
        v.addSubview(InkRule(frame: NSRect(x: 28, y: 72, width: 266, height: 1)))
        text.target = self
        text.action = #selector(speak)
        v.addSubview(text)
        let go = PaperButton("Annuncia", target: self, action: #selector(speak), primary: true)
        go.frame = NSRect(x: 306, y: 72, width: 86, height: 28)
        v.addSubview(go)

        let lbl = NSTextField(labelWithString: "Annunci che ricevo:")
        lbl.font = Style.font(12)
        lbl.textColor = Style.muted
        lbl.frame = NSRect(x: 26, y: 26, width: 130, height: 18)
        v.addSubview(lbl)
        let pref = NSPopUpButton(frame: NSRect(x: 156, y: 21, width: 236, height: 28), pullsDown: false)
        pref.addItems(withTitles: ["Con la voce", "Solo il din-don", "Solo un avviso a schermo"])
        pref.selectItem(at: ["si", "dindon", "no"].firstIndex(of: Interfono.announcePref) ?? 0)
        Style.flat(pref)
        pref.target = self
        pref.action = #selector(prefChanged(_:))
        v.addSubview(pref)

        p.contentView = v
        panel = p
    }

    @objc private func preset(_ sender: NSButton) { Interfono.shared.speakAnnouncement("Ci sono le brioche!") }

    @objc private func speak() {
        let t = text.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        text.stringValue = ""
        Interfono.shared.speakAnnouncement(t)
    }

    @objc private func prefChanged(_ sender: NSPopUpButton) {
        Interfono.announcePref = ["si", "dindon", "no"][max(0, min(2, sender.indexOfSelectedItem))]
    }
}
