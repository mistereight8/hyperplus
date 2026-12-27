#!/usr/bin/env python3
"""Ripassa a pennello le arene che hanno la grana da fotografia (vedi pennello.c).
   python3 pennello.py cartella-originali [c68 c82 ...]    gli originali si chiamano c68.jpg o c68.png, gia' tagliati come arena.jpg
   Da rifare sempre dagli originali: passarlo due volte impasta."""
import sys, os, subprocess, cv2, numpy as np
from PIL import Image
Q = os.path.dirname(os.path.abspath(__file__)); N = os.path.join(Q, '../../../../Resources/nfc/scene/')
# dove comincia il pavimento (0 in alto, 1 in basso), raggio sopra e raggio sul pavimento, in punti
A = {'c58': (.66, 2, 5), 'c60': (.68, 2, 6), 'c61': (.55, 2.6, 6), 'c62': (.8, 2, 4), 'c63': (.68, 2.2, 5), 'c64': (.64, 2.6, 5), 'c65': (.78, 2, 4.5), 'c66': (.64, 2.4, 6), 'c67': (.7, 2, 5),
     'c68': (.55, 2.8, 6), 'c69': (.62, 2, 5), 'c70': (.74, 2.6, 6), 'c71': (.8, 2.2, 5), 'c72': (.73, 2, 5), 'c73': (.76, 2.2, 5), 'c74': (.7, 2.2, 5), 'c75': (.77, 2.2, 5), 'c76': (.8, 2.2, 5), 'c77': (.77, 2.4, 6),
     'c78': (.8, 2, 5), 'c79': (.74, 2, 5), 'c80': (.66, 2, 5), 'c81': (.72, 2.4, 6), 'c82': (.73, 2.5, 6), 'c83': (.8, 2, 5), 'c84': (.7, 2.4, 5)}
def passa(b, pav, su, giu, ink=.5):
    H, W = b.shape[:2]; y = np.arange(H) / H; m = np.empty((H, W), np.float32)
    m[:] = np.where(y < pav, su, giu * (.6 + .4 * (y - pav) / (1 - pav)))[:, None]; m = (cv2.GaussianBlur(m, (0, 0), 4) * 16).clip(0, 255).astype('uint8')
    r = subprocess.run(['/tmp/pennello', str(W), str(H), str(ink)], input=b[:, :, ::-1].tobytes() + m.tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(r, 'uint8').reshape(H, W, 3)[:, :, ::-1]
if __name__ == '__main__':
    subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-o', '/tmp/pennello', Q + '/pennello.c', '-lm'], check=True)
    for k in sys.argv[2:] or A:
        o = next(p for p in (os.path.join(sys.argv[1], k + e) for e in ('.jpg', '.png')) if os.path.exists(p)); r = passa(cv2.imread(o), *A[k])
        Image.fromarray(r[:, :, ::-1]).save(N + k + '/arena.jpg', quality=77, optimize=True, progressive=True, subsampling=2)
        a = cv2.imread(N + k + '/anteprima.jpg'); h, w = a.shape[:2]; cv2.imwrite(N + k + '/anteprima.jpg', cv2.resize(r, (w, h), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 84])
        print(k, os.path.getsize(o), os.path.getsize(N + k + '/arena.jpg'))
