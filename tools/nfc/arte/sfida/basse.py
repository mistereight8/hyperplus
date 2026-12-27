#!/usr/bin/env python3
"""Le due nutrie in moto viste da dietro, ad altezza strada (fondo grigio): python3 basse.py immagine.png -> demo/moto-b.jpg e moto-b-m.png (blu, rossa)."""
import sys, os, cv2, numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../Resources/nfc/demo/')
im = cv2.imread(sys.argv[1]); f = im.astype(np.float32); C = []; M = []
for cx in (1160, 510):                                                 # prima la blu
    x0 = cx - 256; c = im[22:906, x0:x0 + 512]; q = f[22:906, x0:x0 + 512]; h, w = c.shape[:2]
    fondo = cv2.GaussianBlur(np.median(np.concatenate([q[:, :10], q[:, -10:]], 1), axis=1, keepdims=True), (1, 41), 0).reshape(h, 1, 3)
    d = np.abs(q - fondo).max(2); s = (d > 7).astype(np.uint8); s[770:, :172] = 0; s[770:, 343:] = 0; s[835:, :184] = 0; s[835:, 333:] = 0; s[866:, :206] = 0; s[866:, 311:] = 0; s[85:172, :138] = 0; s[85:172, 372:] = 0      # ombra a terra e zona dei baffi
    g = np.where(cv2.erode(s, np.ones((5, 5))) > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8); g[d > 40] = cv2.GC_FGD
    lontano = cv2.dilate(cv2.morphologyEx(s, cv2.MORPH_CLOSE, np.ones((25, 25))), np.ones((9, 9))) == 0; g[lontano] = cv2.GC_BGD
    m = cv2.morphologyEx(s, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, l, st, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + st[1:, 4].argmax()).astype(np.uint8)
    n, l, st, _ = cv2.connectedComponentsWithStats(1 - m, connectivity=4)          # buchi: si riempiono quelli dentro al vestito, restano quelli dove si vede il fondo
    for i in range(1, n):
        b = l == i
        if st[i, 0] > 176 and st[i, 0] + st[i, 2] < 340 and st[i, 1] > 470: m[b] = 1; continue      # dentro alla gomma
        if st[i, 4] < h * w * .08 and not (st[i, 4] > 260 and np.median(d[b]) < 4): m[b] = 1
    a = cv2.GaussianBlur(m * 255., (0, 0), 1.1); baffi = np.clip((q.min(2) - fondo.min(2) - 14) / 60, 0, 1) * 255; baffi[260:] = 0; baffi[:90] = 0; a = np.maximum(a, baffi)
    k = 660 / h; z = (round(w * k), 660); C.append(cv2.resize(c, z, interpolation=cv2.INTER_AREA)); M.append(cv2.resize(a.astype(np.float32), z, interpolation=cv2.INTER_AREA))
c = np.hstack(C); a = np.hstack(M).clip(0, 255).astype(np.uint8); e = (c * (cv2.dilate(a, np.ones((9, 9), np.uint8)) > 0)[..., None]).astype(np.uint8)
Image.fromarray(e[:, :, ::-1]).save(R + 'moto-b.jpg', quality=84, optimize=True, subsampling=0)
Image.merge('LA', (Image.new('L', (a.shape[1], a.shape[0])), Image.fromarray((a >> 3) * 8 + (a >> 5)))).save(R + 'moto-b-m.png', optimize=True)
print(c.shape, os.path.getsize(R + 'moto-b.jpg'), os.path.getsize(R + 'moto-b-m.png'))
q = a[..., None] / 255; cv2.imwrite('/tmp/sfida/ritagli.jpg', (np.full(c.shape, (150, 150, 70), np.float32) * (1 - q) + c * q).astype(np.uint8))
