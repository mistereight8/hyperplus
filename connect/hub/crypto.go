package hub

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/x509"
	"encoding/asn1"
	"encoding/base64"
	"errors"
	"math/big"
)

func b64u(b []byte) string { return base64.RawURLEncoding.EncodeToString(b) }

func unb64u(s string) ([]byte, error) { return base64.RawURLEncoding.DecodeString(trimPad(s)) }

func trimPad(s string) string {
	for len(s) > 0 && s[len(s)-1] == '=' {
		s = s[:len(s)-1]
	}
	return s
}

func randBytes(n int) []byte {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return b
}

func randID() string { return b64u(randBytes(16)) }

// ---- HKDF (RFC 5869), SHA-256 ----

func hkdfExtract(salt, ikm []byte) []byte {
	m := hmac.New(sha256.New, salt)
	m.Write(ikm)
	return m.Sum(nil)
}

func hkdfExpand(prk, info []byte, n int) []byte {
	var out, t []byte
	for c := byte(1); len(out) < n; c++ {
		m := hmac.New(sha256.New, prk)
		m.Write(t)
		m.Write(info)
		m.Write([]byte{c})
		t = m.Sum(nil)
		out = append(out, t...)
	}
	return out[:n]
}

// ---- Cifratura a riposo: AES-256-GCM, nonce casuale, dati associati = contesto ----

type Sealer struct{ aead cipher.AEAD }

func NewSealer(key []byte) (*Sealer, error) {
	if len(key) != 32 {
		return nil, errors.New("la chiave dei dati deve essere di 32 byte")
	}
	blk, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	g, err := cipher.NewGCM(blk)
	if err != nil {
		return nil, err
	}
	return &Sealer{g}, nil
}

func (s *Sealer) Seal(plain []byte, context string) []byte {
	n := randBytes(s.aead.NonceSize())
	return s.aead.Seal(n, n, plain, []byte(context))
}

func (s *Sealer) Open(sealed []byte, context string) ([]byte, error) {
	ns := s.aead.NonceSize()
	if len(sealed) < ns+s.aead.Overhead() {
		return nil, errors.New("dato cifrato troncato")
	}
	return s.aead.Open(nil, sealed[:ns], sealed[ns:], []byte(context))
}

// ---- Chiavi dei dispositivi: ECDSA P-256 ----

// ParsePublicKey accetta il punto non compresso (65 byte, WebCrypto "raw" e SecKey) oppure SPKI DER.
func ParsePublicKey(b []byte) (*ecdsa.PublicKey, error) {
	if len(b) == 65 && b[0] == 4 {
		if _, err := ecdh.P256().NewPublicKey(b); err != nil { // controlla che il punto stia sulla curva
			return nil, errors.New("punto non valido")
		}
		x := new(big.Int).SetBytes(b[1:33])
		y := new(big.Int).SetBytes(b[33:])
		return &ecdsa.PublicKey{Curve: elliptic.P256(), X: x, Y: y}, nil
	}
	k, err := x509.ParsePKIXPublicKey(b)
	if err != nil {
		return nil, errors.New("chiave pubblica non riconosciuta")
	}
	pk, ok := k.(*ecdsa.PublicKey)
	if !ok || pk.Curve != elliptic.P256() {
		return nil, errors.New("serve una chiave ECDSA P-256")
	}
	return pk, nil
}

func pubRaw(pk *ecdsa.PublicKey) []byte {
	b := make([]byte, 65)
	b[0] = 4
	pk.X.FillBytes(b[1:33])
	pk.Y.FillBytes(b[33:])
	return b
}

// Fingerprint: 12 caratteri, la stessa impronta mostrata dalla PWA e dal Mac in conferma.
func Fingerprint(raw []byte) string {
	h := sha256.Sum256(raw)
	return b64u(h[:9])
}

// VerifySig accetta la firma in formato IEEE P1363 (r||s, 64 byte: WebCrypto) o DER (SecKey su macOS).
func VerifySig(pk *ecdsa.PublicKey, msg, sig []byte) bool {
	h := sha256.Sum256(msg)
	if len(sig) == 64 {
		r := new(big.Int).SetBytes(sig[:32])
		s := new(big.Int).SetBytes(sig[32:])
		return ecdsa.Verify(pk, h[:], r, s)
	}
	var rs struct{ R, S *big.Int }
	rest, err := asn1.Unmarshal(sig, &rs)
	if err != nil || len(rest) != 0 || rs.R == nil || rs.S == nil {
		return false
	}
	return ecdsa.Verify(pk, h[:], rs.R, rs.S)
}

// signP1363 firma in formato r||s (usato per VAPID e nei test).
func signP1363(k *ecdsa.PrivateKey, msg []byte) ([]byte, error) {
	h := sha256.Sum256(msg)
	r, s, err := ecdsa.Sign(rand.Reader, k, h[:])
	if err != nil {
		return nil, err
	}
	out := make([]byte, 64)
	r.FillBytes(out[:32])
	s.FillBytes(out[32:])
	return out, nil
}
