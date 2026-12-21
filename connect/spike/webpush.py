#!/usr/bin/env python3
"""Hyper+ Connect, spike push: invio Web Push (RFC 8030) cifrato aes128gcm (RFC 8291) con VAPID (RFC 8292).

Solo la libreria `cryptography`; nessun altro pacchetto. Comandi:

    webpush.py keys                       crea la coppia VAPID (privata in vapid.pem, pubblica stampata)
    webpush.py send SUB.json 'testo'      invia una notifica alla sottoscrizione salvata dalla PWA
    webpush.py selftest                   controlla la cifratura con l'esempio dell'RFC 8291 (§5)

La chiave privata VAPID si legge dalla variabile VAPID_PRIVATE oppure da vapid.pem. Non stamparla mai.
"""
import base64, hashlib, hmac, json, os, struct, sys, time, urllib.error, urllib.parse, urllib.request
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF, HKDFExpand


def b64u(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def unb64u(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def pub_bytes(k) -> bytes:
    return k.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)


def encrypt(payload: bytes, ua_public: bytes, auth: bytes, as_key=None, salt=None, rs=4096) -> bytes:
    """Corpo aes128gcm di un messaggio push (RFC 8291 §3 e §4), un solo record."""
    as_key = as_key or ec.generate_private_key(ec.SECP256R1())
    salt = salt or os.urandom(16)
    as_public = pub_bytes(as_key)
    ua = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), ua_public)
    ecdh = as_key.exchange(ec.ECDH(), ua)
    ikm = HKDF(hashes.SHA256(), 32, auth, b"WebPush: info\x00" + ua_public + as_public).derive(ecdh)
    prk = hmac.new(salt, ikm, hashlib.sha256).digest()          # HKDF-Extract
    cek = HKDFExpand(hashes.SHA256(), 16, b"Content-Encoding: aes128gcm\x00").derive(prk)
    nonce = HKDFExpand(hashes.SHA256(), 12, b"Content-Encoding: nonce\x00").derive(prk)
    if len(payload) + 1 + 16 > rs:
        raise ValueError("contenuto troppo lungo per un record")
    ct = AESGCM(cek).encrypt(nonce, payload + b"\x02", None)
    return salt + struct.pack(">IB", rs, len(as_public)) + as_public + ct


def vapid_header(endpoint: str, key, subject: str) -> str:
    u = urllib.parse.urlparse(endpoint)
    head = b64u(json.dumps({"typ": "JWT", "alg": "ES256"}, separators=(",", ":")).encode())
    claims = b64u(json.dumps({"aud": u.scheme + "://" + u.netloc, "exp": int(time.time()) + 12 * 3600, "sub": subject},
                             separators=(",", ":")).encode())
    der = key.sign((head + "." + claims).encode(), ec.ECDSA(hashes.SHA256()))
    r, s = decode_dss_signature(der)
    jwt = head + "." + claims + "." + b64u(r.to_bytes(32, "big") + s.to_bytes(32, "big"))
    return "vapid t=" + jwt + ", k=" + b64u(pub_bytes(key))


def load_vapid():
    """Chiave privata VAPID: VAPID_PRIVATE (32 byte in base64url, una riga) oppure il file vapid.pem."""
    raw = os.environ.get("VAPID_PRIVATE", "").strip()
    if raw:
        return ec.derive_private_key(int.from_bytes(unb64u(raw), "big"), ec.SECP256R1())
    return serialization.load_pem_private_key(open("vapid.pem", "rb").read(), None)


def send(sub: dict, payload: dict, subject="mailto:info@signorottoandpartners.com", ttl=3600):
    body = encrypt(json.dumps(payload, separators=(",", ":")).encode(), unb64u(sub["keys"]["p256dh"]), unb64u(sub["keys"]["auth"]))
    req = urllib.request.Request(sub["endpoint"], data=body, method="POST", headers={
        "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", "TTL": str(ttl), "Urgency": "high",
        "Authorization": vapid_header(sub["endpoint"], load_vapid(), subject)})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read().decode(errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="replace")


def selftest() -> bool:
    """Esempio dell'RFC 8291, §5: stesse chiavi e stesso sale devono dare lo stesso messaggio."""
    ua_public = unb64u("BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4")
    as_priv = ec.derive_private_key(int.from_bytes(unb64u("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"), "big"), ec.SECP256R1())
    out = encrypt(b"When I grow up, I want to be a watermelon", ua_public, unb64u("BTBZMqHH6r4Tts7J_aSIgg"),
                  as_key=as_priv, salt=unb64u("DGv6ra1nlYgDCS1FRnbzlw"))
    exp = ("DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBr"
           "u3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN")
    return b64u(out) == exp


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "keys":
        k = ec.generate_private_key(ec.SECP256R1())
        with open(os.open("vapid.pem", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "wb") as f:
            f.write(k.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
        d = k.private_numbers().private_value.to_bytes(32, "big")
        with open(os.open("vapid-private.txt", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
            f.write(b64u(d))
        print("Chiave pubblica VAPID (va in web/config.js):\n" + b64u(pub_bytes(k)))
        print("Privata in vapid.pem e, su una riga, in vapid-private.txt (segreto VAPID_PRIVATE): non metterle nel repository.")
    elif cmd == "send" and len(sys.argv) >= 4:
        sub = json.load(open(sys.argv[2])) if os.path.exists(sys.argv[2]) else json.loads(sys.argv[2])
        st, txt = send(sub, {"from": sys.argv[3], "id": b64u(os.urandom(9)), "n": int(sys.argv[4]) if len(sys.argv) > 4 else 1,
                             "t": int(time.time() * 1000)})
        print("Risposta del servizio push:", st, txt[:300])
        sys.exit(0 if 200 <= st < 300 else 1)
    elif cmd == "selftest":
        ok = selftest()
        print("RFC 8291 §5:", "corrisponde" if ok else "NON corrisponde")
        sys.exit(0 if ok else 1)
    else:
        print(__doc__)
