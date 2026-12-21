package hub

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// Subscription come la restituisce PushManager.subscribe() nella PWA.
type Subscription struct {
	Endpoint string `json:"endpoint"`
	Keys     struct {
		P256dh string `json:"p256dh"`
		Auth   string `json:"auth"`
	} `json:"keys"`
}

// EncryptPush produce il corpo aes128gcm (RFC 8291 §3–4, RFC 8188), un solo record.
// asKey e salt sono parametri solo per riprodurre l'esempio dell'RFC nei test; in uso normale sono nil.
func EncryptPush(payload, uaPublic, auth []byte, asKey *ecdh.PrivateKey, salt []byte) ([]byte, error) {
	const rs = 4096
	if len(payload)+1+16 > rs {
		return nil, errors.New("contenuto troppo lungo per un record")
	}
	curve := ecdh.P256()
	ua, err := curve.NewPublicKey(uaPublic)
	if err != nil {
		return nil, fmt.Errorf("p256dh non valida: %w", err)
	}
	if asKey == nil {
		if asKey, err = curve.GenerateKey(randReader{}); err != nil {
			return nil, err
		}
	}
	if salt == nil {
		salt = randBytes(16)
	}
	asPublic := asKey.PublicKey().Bytes()
	shared, err := asKey.ECDH(ua)
	if err != nil {
		return nil, err
	}
	info := append(append([]byte("WebPush: info\x00"), uaPublic...), asPublic...)
	ikm := hkdfExpand(hkdfExtract(auth, shared), info, 32)
	prk := hkdfExtract(salt, ikm)
	cek := hkdfExpand(prk, []byte("Content-Encoding: aes128gcm\x00"), 16)
	nonce := hkdfExpand(prk, []byte("Content-Encoding: nonce\x00"), 12)
	blk, _ := aes.NewCipher(cek)
	g, _ := cipher.NewGCM(blk)
	ct := g.Seal(nil, nonce, append(append([]byte{}, payload...), 2), nil)
	var head bytes.Buffer
	head.Write(salt)
	binary.Write(&head, binary.BigEndian, uint32(rs))
	head.WriteByte(byte(len(asPublic)))
	head.Write(asPublic)
	return append(head.Bytes(), ct...), nil
}

type randReader struct{}

func (randReader) Read(p []byte) (int, error) { copy(p, randBytes(len(p))); return len(p), nil }

// VAPID (RFC 8292): JWT ES256 firmato con la chiave privata del Hub.
type VAPID struct {
	Key     *ecdsa.PrivateKey
	Subject string // mailto:...
}

// LoadVAPID legge i 32 byte della chiave privata in base64url (stesso formato del segreto VAPID_PRIVATE dello spike).
func LoadVAPID(b64 string, subject string) (*VAPID, error) {
	d, err := unb64u(b64)
	if err != nil || len(d) != 32 {
		return nil, errors.New("chiave VAPID non valida (servono 32 byte in base64url)")
	}
	k := new(ecdsa.PrivateKey)
	k.Curve = elliptic.P256()
	k.D = new(big.Int).SetBytes(d)
	k.X, k.Y = k.Curve.ScalarBaseMult(d)
	return &VAPID{Key: k, Subject: subject}, nil
}

// LoadOrCreateVAPID legge la chiave dal file; se manca la crea (0600) al primo avvio, così non passa mai di mano.
func LoadOrCreateVAPID(path, subject string) (*VAPID, error) {
	b, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
			return nil, err
		}
		k, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
		if err != nil {
			return nil, err
		}
		b = []byte(b64u(k.D.FillBytes(make([]byte, 32))) + "\n")
		if err := os.WriteFile(path, b, 0o600); err != nil {
			return nil, err
		}
	} else if err != nil {
		return nil, err
	}
	return LoadVAPID(strings.TrimSpace(string(b)), subject)
}

func (v *VAPID) PublicKey() string { return b64u(pubRaw(&v.Key.PublicKey)) }

func (v *VAPID) Header(endpoint string, now time.Time) (string, error) {
	u, err := url.Parse(endpoint)
	if err != nil || u.Scheme != "https" || u.Host == "" {
		return "", errors.New("endpoint push non valido")
	}
	head := b64u([]byte(`{"typ":"JWT","alg":"ES256"}`))
	claims, _ := json.Marshal(map[string]any{"aud": u.Scheme + "://" + u.Host, "exp": now.Add(12 * time.Hour).Unix(), "sub": v.Subject})
	signing := head + "." + b64u(claims)
	sig, err := signP1363(v.Key, []byte(signing))
	if err != nil {
		return "", err
	}
	return "vapid t=" + signing + "." + b64u(sig) + ", k=" + v.PublicKey(), nil
}

// Pusher invia le notifiche. Client è sostituibile nei test.
type Pusher struct {
	V      *VAPID
	Client *http.Client
	Now    func() time.Time
}

// ErrGone: l'iscrizione non esiste più (404/410), va rimossa.
var ErrGone = errors.New("iscrizione push scaduta")

func (p *Pusher) Send(sub Subscription, payload []byte, urgency string, ttl int) error {
	ua, err := unb64u(sub.Keys.P256dh)
	if err != nil {
		return err
	}
	auth, err := unb64u(sub.Keys.Auth)
	if err != nil {
		return err
	}
	body, err := EncryptPush(payload, ua, auth, nil, nil)
	if err != nil {
		return err
	}
	now := time.Now
	if p.Now != nil {
		now = p.Now
	}
	vh, err := p.V.Header(sub.Endpoint, now())
	if err != nil {
		return err
	}
	req, _ := http.NewRequest("POST", sub.Endpoint, bytes.NewReader(body))
	req.Header.Set("Content-Encoding", "aes128gcm")
	req.Header.Set("Content-Type", "application/octet-stream")
	req.Header.Set("TTL", fmt.Sprint(ttl))
	req.Header.Set("Urgency", urgency)
	req.Header.Set("Authorization", vh)
	c := p.Client
	if c == nil {
		c = &http.Client{Timeout: 15 * time.Second}
	}
	resp, err := c.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))
	switch {
	case resp.StatusCode == 404 || resp.StatusCode == 410:
		return ErrGone
	case resp.StatusCode >= 200 && resp.StatusCode < 300:
		return nil
	}
	return fmt.Errorf("servizio push: HTTP %d", resp.StatusCode)
}
