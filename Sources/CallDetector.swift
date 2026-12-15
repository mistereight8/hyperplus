import Foundation
import CoreAudio
import CoreMediaIO

/// Capisce se chi usa il Mac è in una videochiamata/chiamata: fotocamera o microfono in uso da qualche app.
enum CallDetector {
    static func inCall() -> Bool {
        return cameraInUse() || micInUse()
    }

    static func cameraInUse() -> Bool {
        var addr = CMIOObjectPropertyAddress(
            mSelector: CMIOObjectPropertySelector(kCMIOHardwarePropertyDevices),
            mScope: CMIOObjectPropertyScope(kCMIOObjectPropertyScopeGlobal),
            mElement: CMIOObjectPropertyElement(0))
        let system = CMIOObjectID(kCMIOObjectSystemObject)
        var size: UInt32 = 0
        guard CMIOObjectGetPropertyDataSize(system, &addr, 0, nil, &size) == 0, size > 0 else { return false }
        let count = Int(size) / MemoryLayout<CMIOObjectID>.size
        var devices = [CMIOObjectID](repeating: 0, count: count)
        var used: UInt32 = 0
        guard CMIOObjectGetPropertyData(system, &addr, 0, nil, size, &used, &devices) == 0 else { return false }
        for d in devices {
            var a = CMIOObjectPropertyAddress(
                mSelector: CMIOObjectPropertySelector(kCMIODevicePropertyDeviceIsRunningSomewhere),
                mScope: CMIOObjectPropertyScope(kCMIOObjectPropertyScopeGlobal),
                mElement: CMIOObjectPropertyElement(0))
            var running: UInt32 = 0
            var u: UInt32 = 0
            if CMIOObjectGetPropertyData(d, &a, 0, nil, UInt32(MemoryLayout<UInt32>.size), &u, &running) == 0, running != 0 {
                return true
            }
        }
        return false
    }

    static func micInUse() -> Bool {
        var addr = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultInputDevice,
                                              mScope: kAudioObjectPropertyScopeGlobal, mElement: 0)
        var dev = AudioDeviceID(0)
        var size = UInt32(MemoryLayout<AudioDeviceID>.size)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &dev) == noErr,
              dev != 0 else { return false }
        var a = AudioObjectPropertyAddress(mSelector: kAudioDevicePropertyDeviceIsRunningSomewhere,
                                           mScope: kAudioObjectPropertyScopeGlobal, mElement: 0)
        var running: UInt32 = 0
        var s = UInt32(MemoryLayout<UInt32>.size)
        guard AudioObjectGetPropertyData(dev, &a, 0, nil, &s, &running) == noErr else { return false }
        return running != 0
    }
}

/// Volume di sistema (comandi standard di macOS, nessun permesso richiesto).
enum SystemVolume {
    struct State {
        let volume: Int
        let muted: Bool
        var setTo: Int? = nil   // volume impostato dall'app (si ripristina solo se è ancora quello, punto 52)
    }

    @discardableResult
    private static func run(_ src: String) -> NSAppleEventDescriptor? {
        var err: NSDictionary?
        return NSAppleScript(source: src)?.executeAndReturnError(&err)
    }

    /// Alza il volume almeno al minimo indicato (in %) e toglie il muto. Restituisce lo stato da ripristinare, se cambiato.
    static func ensureAtLeast(_ minimum: Int) -> State? {
        guard let v = run("output volume of (get volume settings)"),
              let m = run("output muted of (get volume settings)") else { return nil }
        var state = State(volume: Int(v.int32Value), muted: m.booleanValue)
        guard state.muted || state.volume < minimum else { return nil }
        if state.volume < minimum { run("set volume output volume \(minimum)") }
        if state.muted { run("set volume without output muted") }
        state.setTo = run("output volume of (get volume settings)").map { Int($0.int32Value) }
        return state
    }

    /// Ripristina solo se nel frattempo nessuno ha toccato il volume o il muto.
    static func restore(_ s: State) {
        guard let now = run("output volume of (get volume settings)"), let mu = run("output muted of (get volume settings)") else { return }
        guard !mu.booleanValue, s.setTo == nil || Int(now.int32Value) == s.setTo else { return }
        run("set volume output volume \(s.volume)")
        if s.muted { run("set volume with output muted") }
    }
}
