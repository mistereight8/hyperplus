# Toglie dalle pose cio' che ora si muove (vapore, fumo, gocce di formaggio: li disegna vivi.js) e fa nero il battipenna di Giulio.
import sys, os, numpy as np, cv2
from PIL import Image, ImageDraw
P = sys.argv[1]; OUT = sys.argv[2]        # cartella personaggi, cartella di uscita
D = 2                                     # le pose da 256x320 sono salvate al doppio
def apri(i): return np.asarray(Image.open(f'{P}/{i}/parti/posa.png').convert('RGBA')).copy()
def salva(i, a): os.makedirs(f'{OUT}/{i}', exist_ok=True); Image.fromarray(a).save(f'{OUT}/{i}/posa.png')
def dentro(a, *pol):
    m = Image.new('L', (a.shape[1], a.shape[0]), 0); d = ImageDraw.Draw(m)
    for p in pol: d.polygon([(x * D, y * D) for x, y in p], fill=255)
    return np.asarray(m) > 0
def via(i, *pol):
    a = apri(i); a[dentro(a, *pol)] = 0; salva(i, a)
via('nfc42', [(216, 42), (256, 42), (256, 97), (231, 97), (219, 91)])
via('nfc39', [(188, 24), (244, 24), (244, 50), (188, 50)])
via('nfc48', [(209.5, 186), (212, 180), (217, 176.5), (222, 176), (226, 178), (233, 176), (236, 222), (204, 222), (207.5, 194)])
# ---- battipenna
a = apri('nfc46'); rgb = a[..., :3].astype(np.float32); lum = rgb.mean(2); sat = rgb.max(2) - rgb.min(2)
zona = dentro(a, [(114, 163), (122, 156), (128, 147), (138, 149), (138, 153), (132.4, 159.6), (127, 165), (126, 168), (134, 174.5), (137, 178), (141, 177), (143, 169), (144, 180), (150, 184.5), (160, 181), (163.5, 174), (166, 180), (161, 191), (150, 196), (138, 201), (131, 212), (126, 226), (119, 237), (113, 240), (109, 235), (111.5, 222), (110.5, 209), (114, 204.5), (110, 200), (102, 190), (120, 192), (124, 186)])
bianco = zona & (lum > 105) & (sat < 62)
m = cv2.morphologyEx(bianco.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) & zona.astype(np.uint8)
pelle = ((rgb[..., 0] - rgb[..., 2]) > 55) & (lum > 50); m[cv2.dilate(pelle.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32) / D
pomelli = [(117.4, 208), (118.2, 218.6), (116.4, 229.2)]
for x, y in pomelli: m[(xx - x) ** 2 + (yy - y) ** 2 < 30] = 1
n, lab, st, _ = cv2.connectedComponentsWithStats(m); grande = 1 + np.argmax(st[1:, 4]); m = np.isin(lab, [j for j in range(1, n) if st[j, 4] > 60]).astype(np.uint8)
cont, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
for k in cont:                             # buchini rimasti dei graffi dipinti (non la mano, che e' grande)
    if cv2.contourArea(k) < 260: cv2.drawContours(m, [k], -1, 1, -1)
f = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7)
luce = np.exp(-(((xx * .8 + yy * .6) - 229) / 4.5) ** 2) * 34 + np.exp(-(((xx * .8 + yy * .6) - 241) / 2.2) ** 2) * 20
nero = np.stack([21 + luce, 20 + luce, 25 + luce * 1.08], 2)
dist = cv2.distanceTransform(m, cv2.DIST_L2, 5); corpo = cv2.dilate((((lum < 75) & (m == 0)) | (a[..., 3] < 40)).astype(np.uint8), np.ones((3, 3), np.uint8))
vicino = cv2.dilate(pelle.astype(np.uint8), np.ones((9, 9), np.uint8)); bordo = ((dist > 0) & (dist < 2.3) & (cv2.dilate(corpo, np.ones((5, 5), np.uint8)) > 0) & (vicino == 0)).astype(np.float32)
bordo = cv2.GaussianBlur(bordo, (0, 0), .6)[..., None]; nero = nero * (1 - bordo) + np.array([214, 206, 192], np.float32) * bordo
for x, y in pomelli:                       # manopole avorio
    r = np.sqrt((xx - x) ** 2 + (yy - y) ** 2); c = np.clip((3.7 - r) * D, 0, 1)[..., None]; o = np.clip((4.5 - r) * D, 0, 1)[..., None]
    col = np.array([236, 226, 204], np.float32) * (1 - .32 * np.clip((r - 1.2) / 3.4, 0, 1))[..., None] + np.exp(-((xx - x + 1.3) ** 2 + (yy - y + 1.4) ** 2) / 1.6)[..., None] * 18
    nero = nero * (1 - o) + np.array([8, 7, 9], np.float32) * o; nero = nero * (1 - c) + col * c
rgb = rgb * (1 - f[..., None]) + nero * f[..., None]; a[..., :3] = np.clip(rgb, 0, 255); salva('nfc46', a)

# ---- battipenna nel ritratto (altro disegno, figura piccola)
r = np.asarray(Image.open(f'{P}/nfc46/ritratto.png').convert('RGBA')).copy(); c = r[..., :3].astype(np.float32); l = c.mean(2); q = c.max(2) - c.min(2)
z = Image.new('L', (r.shape[1], r.shape[0]), 0); ImageDraw.Draw(z).polygon([(160, 182), (170, 178), (186, 187), (196, 202), (214, 200), (213, 214), (192, 230), (172, 250), (150, 282), (140, 276), (146, 250), (150, 232), (161, 224), (162, 205)], fill=255)
m = ((np.asarray(z) > 0) & (l > 100) & (q < 70)).astype(np.uint8); d = cv2.distanceTransform(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)), cv2.DIST_L2, 3)
f = cv2.GaussianBlur((d > 0).astype(np.float32), (0, 0), .5)[..., None]; e = np.clip(1.5 - d, 0, .55)[..., None]
r[..., :3] = np.clip(c * (1 - f) + (np.float32([24, 23, 28]) * (1 - e) + np.float32([200, 192, 178]) * e) * f, 0, 255); os.makedirs(f'{OUT}/nfc46', exist_ok=True); Image.fromarray(r).save(f'{OUT}/nfc46/ritratto.png')
