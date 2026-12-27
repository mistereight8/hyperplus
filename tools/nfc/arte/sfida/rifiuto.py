#!/usr/bin/env python3
"""Scena del rifiuto dai sette fotogrammi di Giulio: python3 rifiuto.py f1.png ... f7.png  -> demo/rifiuto.jpg (scena), rifiuto-f.jpg (mucche e perdente), rifiuto-c.png (la cacca che cade)."""
import sys, os, cv2, numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../Resources/nfc/demo/'); K = 1280 / 1672
F = [cv2.imread(p) for p in sys.argv[1:8]]; b = F[4].copy()
# al posto di "TORNA AL MENU" (qui non c'e' un menu e i clic passano sotto) resta il riquadro vuoto: ci scrive la pagina
b[852:902, 612:1062] = cv2.GaussianBlur(b[852:902, 600:612].mean((0, 1), keepdims=True).repeat(50, 0).repeat(450, 1).astype(np.float32), (0, 0), 1)
def piccola(a): return cv2.resize(a, None, fx=K, fy=K, interpolation=cv2.INTER_AREA)
def sfuma(f, x0, y0, x1, y1, n=22):                                    # il pezzo si perde nella scena di base: niente bordi
    h, w = y1 - y0, x1 - x0; m = np.zeros((h, w), np.float32); m[n:-n, n:-n] = 1; m = cv2.GaussianBlur(m, (0, 0), n / 3)[..., None]; return (b[y0:y1, x0:x1] * (1 - m) + f[y0:y1, x0:x1] * m).astype(np.uint8)
M = (736, 208, 1528, 718); P = (206, 218, 666, 826)                     # zona della mucca e del perdente
pz = [piccola(sfuma(f, *M)) for f in F]; hh, ww = pz[0].shape[:2]; fo = np.zeros((hh * 4, ww * 2, 3), np.uint8)
for i, p in enumerate(pz): fo[(i // 2) * hh:(i // 2 + 1) * hh, (i % 2) * ww:(i % 2 + 1) * ww] = p
q = piccola(sfuma(F[6], *P))
def salva(a, n, k): Image.fromarray(a[:, :, ::-1]).save(R + n, quality=k, optimize=True, progressive=True, subsampling=0); print(n, a.shape[1], a.shape[0], os.path.getsize(R + n))
salva(piccola(b), 'rifiuto.jpg', 86); salva(fo, 'rifiuto-f.jpg', 83); salva(q, 'rifiuto-p.jpg', 86)
# la cacca: dentro al contorno nero, dal fotogramma 7
x0, y0, x1, y1 = 222, 230, 620, 590; a = F[6][y0:y1, x0:x1]; nero = (a.max(2) < 46).astype(np.uint8); chiuso = cv2.morphologyEx(nero, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); chiuso[348:] = 1
z = np.zeros((a.shape[0] + 2, a.shape[1] + 2), np.uint8); f = (1 - chiuso).copy(); cv2.floodFill(f, z, (2, 2), 2)
for s in ((390, 5), (390, 200), (3, 200), (3, 340), (394, 340)):
    if f[s[1], s[0]] == 1: cv2.floodFill(f, z, s, 2)
m = (f != 2).astype(np.uint8); m[344:] = 0; n, l, st, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + st[1:, 4].argmax()).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
al = piccola(m * 255); o = Image.fromarray(np.dstack([piccola(a)[:, :, ::-1], al])); pal = o.convert('RGB').quantize(110, method=Image.MEDIANCUT, dither=Image.NONE); i = np.array(pal) + 1; i[al < 128] = 0
z = Image.fromarray(i.astype(np.uint8), 'P'); z.putpalette([0, 0, 0] + pal.getpalette()[:330]); z.save(R + 'rifiuto-c.png', optimize=True, transparency=0); print('cacca', z.size, os.path.getsize(R + 'rifiuto-c.png'))
g = Image.new('RGB', z.size, (0, 200, 160)); g.paste(z.convert('RGBA'), (0, 0), z.convert('RGBA')); g.save('/tmp/sfida/cacca.png')
