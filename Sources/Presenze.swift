import Foundation
import Security
import CommonCrypto

// MARK: - Timbrature verso i Mac abilitati al resoconto
//
// Ogni Mac tiene le proprie timbrature (SharedDB, collezione "timbrature") e le invia,
// cifrate con la chiave pubblica di AdminKey, ai Mac che si annunciano come abilitati.
// Solo chi ha la chiave privata (sbloccata con la password) le può leggere: un Mac che
// si finge abilitato riceve solo dati illeggibili.
// Il dipendente vede solo se ha timbrato entrata e uscita, non le ore.

/// Una timbratura come viaggia e come la salva il Mac abilitato.
struct Punch: Codable {
    var id: String
    var persona: String     // id del Mac
    var nome: String
    var team: String        // società principale di chi timbra
    var kind: String        // entrata | uscita
    var ts: String          // ora della timbratura (orologio del Mac di chi timbra)
    var giorno: String
    var arrivo: String?     // ora in cui l'ha ricevuta il primo Mac abilitato (orologio di quel Mac)
    var manuale: String? = nil   // timbratura dimenticata, aggiunta da un Mac abilitato: "chi, quando"
    var ruolo: String? = nil     // "collaboratore" = esterno (a parte nel resoconto, niente ritardi); altrimenti dipendente
    var deleted: Bool? = nil     // eliminata da un Mac abilitato: resta come segno, così non rientra se reinviata
    var sig: String? = nil       // firma di un Mac abilitato sulle timbrature aggiunte dall'ufficio

    /// Testo firmato: identità, tipo, orario e chi l'ha aggiunta.
    var signedText: Data {
        return [id, persona, kind, ts, giorno, manuale ?? ""].joined(separator: "|").data(using: .utf8) ?? Data()
    }

    /// Aggiunta dall'ufficio con firma valida (non falsificabile modificando i file sul Mac della persona).
    var officeVerified: Bool {
        guard manuale != nil, let s = sig, let d = Data(base64Encoded: s) else { return false }
        return PresenzeCrypto.verify(signedText, signature: d)
    }
}

enum PresenzeCrypto {
    static let algorithm = SecKeyAlgorithm.eciesEncryptionCofactorX963SHA256AESGCM

    private static func key(_ raw: Data, isPrivate: Bool) -> SecKey? {
        let attrs: [String: Any] = [
            kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom,
            kSecAttrKeyClass as String: isPrivate ? kSecAttrKeyClassPrivate : kSecAttrKeyClassPublic,
            kSecAttrKeySizeInBits as String: 256
        ]
        return SecKeyCreateWithData(raw as CFData, attrs as CFDictionary, nil)
    }

    static func publicKey() -> SecKey? {
        guard let d = Data(base64Encoded: AdminKey.publicKey) else { return nil }
        return key(d, isPrivate: false)
    }

    static func privateKey(_ raw: Data) -> SecKey? {
        return key(raw, isPrivate: true)
    }

    static func encrypt(_ d: Data) -> Data? {
        guard let k = publicKey() else { return nil }
        var err: Unmanaged<CFError>?
        guard let out = SecKeyCreateEncryptedData(k, algorithm, d as CFData, &err) else { return nil }
        return out as Data
    }

    static func decrypt(_ d: Data, with k: SecKey) -> Data? {
        var err: Unmanaged<CFError>?
        guard let out = SecKeyCreateDecryptedData(k, algorithm, d as CFData, &err) else { return nil }
        return out as Data
    }

    static let signAlgorithm = SecKeyAlgorithm.ecdsaSignatureMessageX962SHA256

    static func sign(_ d: Data, with k: SecKey) -> Data? {
        var err: Unmanaged<CFError>?
        guard let out = SecKeyCreateSignature(k, signAlgorithm, d as CFData, &err) else { return nil }
        return out as Data
    }

    static func verify(_ d: Data, signature: Data) -> Bool {
        guard let k = publicKey() else { return false }
        var err: Unmanaged<CFError>?
        return SecKeyVerifySignature(k, signAlgorithm, d as CFData, signature as CFData, &err)
    }

    /// Password → chiave privata (byte X9.63). nil se la password è sbagliata.
    static func unlock(_ password: String) -> Data? {
        guard let b = Data(base64Encoded: AdminKey.blob), b.count > 64 + 16 else { return nil }
        let bytes = [UInt8](b)
        let salt = Array(bytes[0..<16])
        let iv = Array(bytes[16..<32])
        let ct = Array(bytes[32..<(bytes.count - 32)])
        let mac = Array(bytes[(bytes.count - 32)...])
        let body = Array(bytes[0..<(bytes.count - 32)])
        guard let dk = pbkdf2(password, salt: salt, rounds: AdminKey.iterations, length: 64) else { return nil }
        let encKey = Array(dk[0..<32])
        let macKey = Array(dk[32..<64])
        guard equal(hmacSHA256(key: macKey, body), mac) else { return nil }
        guard let plain = aesDecrypt(ct, key: encKey, iv: iv) else { return nil }
        return Data(plain)
    }

    private static func pbkdf2(_ password: String, salt: [UInt8], rounds: UInt32, length: Int) -> [UInt8]? {
        let pw = Array(password.utf8).map { Int8(bitPattern: $0) }
        var out = [UInt8](repeating: 0, count: length)
        let st = CCKeyDerivationPBKDF(CCPBKDFAlgorithm(kCCPBKDF2), pw, pw.count, salt, salt.count,
                                      CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256), rounds, &out, out.count)
        return Int(st) == kCCSuccess ? out : nil
    }

    private static func hmacSHA256(key: [UInt8], _ msg: [UInt8]) -> [UInt8] {
        var out = [UInt8](repeating: 0, count: Int(CC_SHA256_DIGEST_LENGTH))
        CCHmac(CCHmacAlgorithm(kCCHmacAlgSHA256), key, key.count, msg, msg.count, &out)
        return out
    }

    private static func aesDecrypt(_ input: [UInt8], key: [UInt8], iv: [UInt8]) -> [UInt8]? {
        var out = [UInt8](repeating: 0, count: input.count + kCCBlockSizeAES128)
        var moved = 0
        let st = CCCrypt(CCOperation(kCCDecrypt), CCAlgorithm(kCCAlgorithmAES), CCOptions(kCCOptionPKCS7Padding),
                         key, key.count, iv, input, input.count, &out, out.count, &moved)
        guard Int(st) == kCCSuccess else { return nil }
        return Array(out[0..<moved])
    }

    /// Confronto a tempo costante.
    private static func equal(_ a: [UInt8], _ b: [UInt8]) -> Bool {
        guard a.count == b.count else { return false }
        var d: UInt8 = 0
        for i in 0..<a.count { d |= a[i] ^ b[i] }
        return d == 0
    }
}

extension Notification.Name {
    static let presenzeChanged = Notification.Name("HyperplusPresenzeChanged")
}

/// Archivio del resoconto: esiste solo sui Mac abilitati con la password.
final class PresenzeAdmin {
    static let shared = PresenzeAdmin()

    private let keyURL: URL
    private let dataURL: URL
    private(set) var key: SecKey?
    private(set) var punches: [String: Punch] = [:]

    var isAdmin: Bool { return key != nil }

    private init() {
        keyURL = Store.shared.dir.appendingPathComponent("admin.key")
        dataURL = Store.shared.dir.appendingPathComponent("presenze-resoconto.json")
        if let raw = try? Data(contentsOf: keyURL), let k = PresenzeCrypto.privateKey(raw) {
            key = k
            if case .letto(let p) = Archivio.load(dataURL, as: [String: Punch].self) { punches = p }
        }
    }

    /// Abilita questo Mac. false = password sbagliata.
    func enable(password: String) -> Bool {
        guard let raw = PresenzeCrypto.unlock(password), let k = PresenzeCrypto.privateKey(raw) else { return false }
        let fm = FileManager.default
        fm.createFile(atPath: keyURL.path, contents: raw, attributes: [.posixPermissions: 0o600])
        try? fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: keyURL.path)
        key = k
        NotificationCenter.default.post(name: .presenzeChanged, object: nil)
        return true
    }

    /// Disabilita questo Mac: toglie la chiave e il resoconto salvato qui.
    func disable() {
        try? FileManager.default.removeItem(at: keyURL)
        try? FileManager.default.removeItem(at: dataURL)
        key = nil
        punches = [:]
        NotificationCenter.default.post(name: .presenzeChanged, object: nil)
    }

    @discardableResult
    private func save() -> Bool {
        return Archivio.write(punches, to: dataURL, privateFile: true)
    }

    /// ID delle timbrature davvero presenti nel file su disco (riletto), per la conferma al mittente (punto 22).
    func persistedIDs() -> Set<String> {
        guard let d = try? Data(contentsOf: dataURL), let p = try? JSONDecoder().decode([String: Punch].self, from: d) else { return [] }
        return Set(p.keys)
    }

    /// Timbrature arrivate cifrate da un altro Mac. Una timbratura già ricevuta non viene mai
    /// sovrascritta (non si può correggere a posteriori); si tiene solo l'ora di arrivo più vecchia.
    /// Restituisce gli ID ricevuti che risultano salvati su disco (vuoto se niente è stato acquisito).
    @discardableResult
    func receive(_ blob: Data) -> [String] {
        guard let k = key, let plain = PresenzeCrypto.decrypt(blob, with: k),
              let list = try? JSONDecoder().decode([Punch].self, from: plain) else { return [] }
        let now = DateText.isoStamp.string(from: Date())
        var changed = false
        for var p in list {
            if var cur = punches[p.id] {
                // orari e tipo non cambiano mai; si aggiornano solo l'ora di arrivo più vecchia e il ruolo
                var recChanged = false
                if let a = p.arrivo, let b = cur.arrivo, a < b { cur.arrivo = a; recChanged = true }
                // il ruolo si completa se mancava, ma non si riscrive a posteriori (punto 43)
                if let r = p.ruolo, cur.ruolo == nil { cur.ruolo = r; recChanged = true }
                if p.deleted == true && cur.deleted != true { cur.deleted = true; recChanged = true }
                if recChanged { punches[p.id] = cur; changed = true }
                continue
            }
            if p.arrivo == nil { p.arrivo = now }
            punches[p.id] = p
            changed = true
        }
        if changed {
            save()
            NotificationCenter.default.post(name: .presenzeChanged, object: nil)
        }
        let onDisk = persistedIDs()
        return list.map { $0.id }.filter { onDisk.contains($0) }
    }

    /// Le timbrature di questo Mac, aggiunte al resoconto (ricevute "subito").
    func addOwn(_ list: [Punch]) {
        guard isAdmin else { return }
        var changed = false
        for var p in list where punches[p.id] == nil {
            if p.arrivo == nil { p.arrivo = p.ts }
            punches[p.id] = p
            changed = true
        }
        if changed {
            save()
            NotificationCenter.default.post(name: .presenzeChanged, object: nil)
        }
    }

    /// Ruolo cambiato su questo Mac: vale per tutte le sue timbrature nel resoconto.
    func updateOwnRole(_ persona: String, _ r: String) {
        guard isAdmin else { return }
        var changed = false
        for (id, p) in punches where p.persona == persona && p.ruolo != r {
            var q = p
            q.ruolo = r
            punches[id] = q
            changed = true
        }
        if changed {
            save()
            NotificationCenter.default.post(name: .presenzeChanged, object: nil)
        }
    }

    /// Eliminazione dal resoconto: i record restano come segno "eliminato" (si propaga agli altri Mac abilitati
    /// e impedisce che il Mac della persona li faccia rientrare reinviandoli).
    func delete(_ ids: [String]) {
        guard isAdmin else { return }
        var changed = false
        for id in ids {
            guard var p = punches[id], p.deleted != true else { continue }
            p.deleted = true
            punches[id] = p
            changed = true
        }
        if changed {
            save()
            NotificationCenter.default.post(name: .presenzeChanged, object: nil)
        }
    }

    /// Timbratura dimenticata, aggiunta a mano da questo Mac abilitato.
    func addManual(_ p: Punch) {
        guard isAdmin, punches[p.id] == nil else { return }
        punches[p.id] = p
        save()
        NotificationCenter.default.post(name: .presenzeChanged, object: nil)
    }

    var all: [Punch] { return Array(punches.values) }
}
