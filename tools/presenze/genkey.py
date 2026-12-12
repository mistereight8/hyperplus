#!/usr/bin/env python3
"""Genera la coppia di chiavi del resoconto presenze e scrive Sources/AdminKey.swift.

La password NON viene salvata da nessuna parte: nel sorgente finisce solo la chiave
pubblica (con cui ogni Mac cifra le proprie timbrature) e la chiave privata cifrata
con la password (PBKDF2-SHA256 + AES-256-CBC + HMAC-SHA256).

Uso:  python3 tools/presenze/genkey.py         (chiede la password)
      HP_PASSWORD=... python3 tools/presenze/genkey.py

Cambiare password = nuova coppia di chiavi: dopo l'aggiornamento i Mac abilitati
vanno riabilitati con la nuova password.
"""
import base64, getpass, hmac, hashlib, os, sys
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization, padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

ITER = 1_000_000

def main():
    pw = os.environ.get("HP_PASSWORD") or getpass.getpass("Password resoconto: ")
    if not pw:
        sys.exit("password vuota")
    key = ec.generate_private_key(ec.SECP256R1())
    pub = key.public_key().public_bytes(serialization.Encoding.X962,
                                        serialization.PublicFormat.UncompressedPoint)
    d = key.private_numbers().private_value.to_bytes(32, "big")
    priv = pub + d                                   # formato X9.63 di SecKeyCreateWithData
    salt, iv = os.urandom(16), os.urandom(16)
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, ITER, 64)
    p = padding.PKCS7(128).padder()
    data = p.update(priv) + p.finalize()
    enc = Cipher(algorithms.AES(dk[:32]), modes.CBC(iv)).encryptor()
    ct = enc.update(data) + enc.finalize()
    body = salt + iv + ct
    blob = body + hmac.new(dk[32:], body, hashlib.sha256).digest()
    out = os.path.join(os.path.dirname(__file__), "..", "..", "Sources", "AdminKey.swift")
    with open(out, "w") as f:
        f.write("// Generato da tools/presenze/genkey.py: non modificare a mano.\n")
        f.write("// Chiave pubblica: ogni Mac cifra le proprie timbrature per i Mac abilitati al resoconto.\n")
        f.write("// Blob: chiave privata cifrata con la password (PBKDF2-SHA256, AES-256-CBC, HMAC-SHA256).\n")
        f.write("enum AdminKey {\n")
        f.write('    static let publicKey = "%s"\n' % base64.b64encode(pub).decode())
        f.write('    static let blob = "%s"\n' % base64.b64encode(blob).decode())
        f.write("    static let iterations: UInt32 = %d\n" % ITER)
        f.write("}\n")
    print("scritto", os.path.normpath(out))

if __name__ == "__main__":
    main()
