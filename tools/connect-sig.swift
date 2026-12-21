// Prova di compatibilità: firma come fa Hyper+ (SecKey, ECDSA P-256, DER) e stampa chiave, messaggio e firma
// perché il Hub (Go) li verifichi. Chiave temporanea, non salvata nel portachiavi.
import Foundation
import Security

func b64u(_ d: Data) -> String {
    return d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_")
        .replacingOccurrences(of: "=", with: "")
}
let attrs: [String: Any] = [kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom, kSecAttrKeySizeInBits as String: 256]
var err: Unmanaged<CFError>?
guard let k = SecKeyCreateRandomKey(attrs as CFDictionary, &err), let pub = SecKeyCopyPublicKey(k),
      let raw = SecKeyCopyExternalRepresentation(pub, nil) as Data? else { print("chiave non creata"); exit(1) }
let canon = ["HP1", "GET", "/v1/messages?conv=d%3Amac-a%7Cmac-b&after=0", "1797870000000", "bm9uY2Vub25jZW5vbmNl", String(repeating: "e3", count: 32)].joined(separator: "\n")
guard let sig = SecKeyCreateSignature(k, .ecdsaSignatureMessageX962SHA256, Data(canon.utf8) as CFData, &err) as Data? else { print("firma non riuscita"); exit(1) }
print("HP_SWIFT_PUB=" + b64u(raw))
print("HP_SWIFT_MSG=" + b64u(Data(canon.utf8)))
print("HP_SWIFT_SIG=" + b64u(sig))
