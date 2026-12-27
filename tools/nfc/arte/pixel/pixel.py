#!/usr/bin/env python3
"""Dalle figure in guardia (pose.mjs) alle nutrie a pixel della sfida: hyper-pixel.js.  python3 pixel.py /tmp/px"""
import sys, json, base64, io, os, numpy as np, cv2
from PIL import Image
D = sys.argv[1]; ids = json.load(open(D + '/ids.json')); C = 72; COL = 9; K = 8.9            # un pixel ogni K punti della figura
R = (len(ids) + COL - 1) // COL; F = np.zeros((R * C, COL * C, 4), np.uint8)
for n, i in enumerate(ids):
    a = cv2.imread(f'{D}/{i}.png', -1).astype(np.float32); h, w = a.shape[:2]; al = a[..., 3:] / 255; a[..., :3] *= al
    W, H = round(w / K), round(h / K); b = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA); m = b[..., 3] > 118
    rgb = b[..., :3] / np.maximum(b[..., 3:] / 255, .02); hsv = cv2.cvtColor(rgb.clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = (hsv[..., 1] * 1.18).clip(0, 255); hsv[..., 2] = ((hsv[..., 2] - 128) * 1.22 + 142).clip(0, 255); rgb = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)
    y = np.where(m.any(1))[0]; x = np.where(m.any(0))[0]; cx = W // 2                               # i piedi restano al centro della cella
    d = cv2.dilate(m.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)) > 0
    o = np.zeros((H, W, 4), np.uint8); o[d] = (16, 6, 34, 255); o[m, :3] = rgb[m]
    y1 = y[-1] + 2; y0 = max(0, y1 - C); x0 = cx - C // 2; q = o[y0:y1, max(0, x0):x0 + C]
    Y, X = divmod(n, COL); F[Y * C + C - q.shape[0]:Y * C + C, X * C:X * C + q.shape[1]] = q
im = Image.fromarray(F[..., :3]).quantize(95, method=Image.MEDIANCUT, dither=Image.NONE); p = np.array(im) + 1; p[F[..., 3] == 0] = 0
z = Image.fromarray(p.astype(np.uint8), 'P'); z.putpalette([0, 0, 0] + im.getpalette()[:95 * 3]); b = io.BytesIO(); z.save(b, 'PNG', optimize=True, transparency=0)
js = '''/* Le nutrie a pixel della sfida (invito e scena del 1990), ricavate dalle figure vere: tools/nfc/arte/pixel. Solo disegno. */
(function () {
  "use strict";
  var IDS = "%s".split(" "), C = %d, COL = %d, im = new Image();
  im.src = "data:image/png;base64,%s";
  window.HyperPixel = {
    // piedi in x,y; verso 1 guarda a destra, -1 a sinistra. Un personaggio che non c'e' diventa Nane.
    disegna: function (c, id, x, y, verso, k) {
      var n = Math.max(0, IDS.indexOf(id)); k = k || 1;
      if (!im.complete || !im.naturalWidth) return false;
      c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(verso < 0 ? -k : k, k); c.imageSmoothingEnabled = false;
      c.drawImage(im, (n %% COL) * C, Math.floor(n / COL) * C, C, C, -C / 2, -C, C, C); c.restore();
      return true;
    }
  };
})();
''' % (' '.join(ids), C, COL, base64.b64encode(b.getvalue()).decode())
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../Resources/nfc/hyper-pixel.js'), 'w').write(js); print(len(js), z.size)
f = Image.new('RGB', z.size, (90, 20, 110)); f.paste(z.convert('RGBA'), (0, 0), z.convert('RGBA')); f.resize((z.size[0] * 2, z.size[1] * 2), Image.NEAREST).save(D + '/foglio.png')
