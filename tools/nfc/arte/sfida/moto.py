#!/usr/bin/env python3
"""Ritaglia le due nutrie in moto (davanti e da dietro) per l'apertura della sfida.  python3 moto.py dietro.png davanti.png
   -> Resources/nfc/demo/moto.jpg (colori) e moto-m.png (sagome): quattro caselle, blu e rossa davanti, blu e rossa da dietro."""
import sys, os, cv2, numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../Resources/nfc/demo/')
DIE = [(613,20),(595,23),(583,38),(573,62),(568,85),(558,108),(549,125),(541,150),(512,154),(500,153),(486,151),(472,158),(466,170),(454,174),(453,190),(462,191),(466,195),(452,220),(441,245),(437,262),(441,280),(455,290),(470,288),(495,286),(508,286),(505,300),(504,318),(497,321),(487,325),(478,342),(469,362),(465,395),(466,430),(470,455),(460,468),(455,485),(462,500),(464,518),(478,524),(496,520),(500,535),(500,560),(505,600),(510,640),(509,675),(516,700),(527,733),(535,760),(548,785),(565,796),(597,800),
 (630,796),(647,785),(658,760),(665,733),(673,705),(681,675),(684,640),(692,600),(698,560),(698,535),(703,520),(720,523),(735,518),(738,500),(742,485),(738,465),(731,455),(733,430),(734,395),(731,362),(722,342),(713,326),(702,321),(695,318),(695,286),(725,288),(742,290),(757,280),(761,262),(757,240),(745,215),(738,192),(750,190),(751,176),(737,172),(728,158),(712,152),(700,152),(692,150),(685,125),(672,95),(660,65),(647,35),(631,22)]
DAV = [(632,16),(605,20),(593,28),(578,50),(567,75),(560,100),(545,108),(533,120),(515,141),(503,156),(495,175),(480,195),(470,205),(455,218),(443,235),(438,250),(440,262),(432,280),(418,300),(405,320),(399,335),(403,350),(410,380),(420,408),(428,415),(424,440),(413,447),(412,464),(422,468),(440,470),(455,472),(460,482),(460,520),(454,540),(455,560),(465,572),(485,575),(498,568),(499,580),(503,610),(508,640),(508,660),(514,700),(523,733),(532,760),(545,785),(562,798),(597,806),
 (628,798),(645,785),(658,755),(665,733),(678,690),(679,655),(688,620),(694,580),(705,568),(720,575),(742,573),(752,560),(753,540),(746,525),(746,500),(745,470),(765,468),(777,462),(777,445),(765,440),(766,410),(780,390),(790,360),(793,340),(791,325),(782,305),(770,285),(757,262),(755,250),(748,225),(738,205),(737,190),(732,165),(720,140),(710,115),(700,100),(699,85),(690,60),(675,35),(660,20)]
L, A, K = 440, 820, .82                                               # casella nell'originale, e riduzione
def pezzo(im, pol, cx, specchio):
    if specchio: pol = [(specchio(y) - x, y) for x, y in pol]
    m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.array(pol, np.int32)], 255); d = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    q = im.astype(np.float32); sat = q.max(2) - q.min(2); al = np.maximum(cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8)), (0, 0), 1.3).astype(np.float32), cv2.GaussianBlur(d, (0, 0), 2) * np.clip((sat - 60) / 120, 0, 1))
    # le righe della griglia che toccano la sagoma non passano: azzurre, chiare e poco sature
    x0 = cx - L // 2; c = im[0:A, x0:x0 + L]; a = al[0:A, x0:x0 + L]
    if specchio: c = c[:, ::-1]; a = a[:, ::-1]                        # la blu si specchia: cosi' sta a sinistra e pende verso il centro
    s = (round(L * K), round(A * K)); return cv2.resize(c, s, interpolation=cv2.INTER_AREA), cv2.resize(a, s, interpolation=cv2.INTER_AREA)
die, dav = cv2.imread(sys.argv[1]), cv2.imread(sys.argv[2])
P = [pezzo(dav, DAV, 1079, lambda y: 1675 if y < 470 or y > 575 else 1675), pezzo(dav, DAV, 596, None), pezzo(die, DIE, 1069, lambda y: 1666 if y < 530 else 1674), pezzo(die, DIE, 599, None)]
c = np.hstack([p[0] for p in P]); a = np.hstack([p[1] for p in P]).clip(0, 255).astype(np.uint8); c = (c * (cv2.dilate(a, np.ones((9, 9), np.uint8)) > 0)[..., None]).astype(np.uint8)
Image.fromarray(c[:, :, ::-1]).save(R + 'moto.jpg', quality=84, optimize=True, subsampling=0)
Image.merge('LA', (Image.new('L', (a.shape[1], a.shape[0])), Image.fromarray((a >> 3) * 8 + (a >> 5)))).save(R + 'moto-m.png', optimize=True)
print(c.shape, os.path.getsize(R + 'moto.jpg'), os.path.getsize(R + 'moto-m.png'))
f = np.full(c.shape, (120, 120, 60), np.float32); q = a[..., None] / 255; cv2.imwrite('/tmp/sfida/ritagli.jpg', f * (1 - q) + c * q)
