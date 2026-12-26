"""Arene meno dure: ricostruzione x4 senza maschera di contrasto, mescolata all'originale (822 px) per ridare le sfumature.
Dove l'arena e' stata ritoccata a mano (macchine, ruote, scritte) resta il ritocco. python3 ammorbidisci.py [quota originale]"""
import glob, os, subprocess, sys, io
import numpy as np
from PIL import Image, ImageFilter
R = '/home/claude/hyperplus/'; N = R + 'Resources/nfc/scene/'; F = '/home/claude/alta/x4/scene/'; Q = float(sys.argv[1]) if len(sys.argv) > 1 else 0.42
prima = dopo = 0
for p in sorted(glob.glob(N + '*/arena.jpg')):
    s = p.split('/')[-2]
    ora = subprocess.run(['git', '-C', R, 'show', 'HEAD:Resources/nfc/scene/%s/arena.jpg' % s], capture_output=True).stdout
    ora = Image.open(io.BytesIO(ora)).convert('RGB'); x4 = F + s + '/arena.png'
    vec = subprocess.run(['git', '-C', R, 'show', '8586585:Resources/nfc/scene/%s/arena.jpg' % s], capture_output=True).stdout
    if not os.path.exists(x4) or not vec: print(s, 'senza originale, resta com e\''); continue
    g = Image.open(x4).convert('RGB').resize(ora.size, Image.LANCZOS); o = Image.open(io.BytesIO(vec)).convert('RGB').resize(ora.size, Image.LANCZOS)
    m = Image.blend(g, o, Q)
    # ritocchi: dove l'arena di adesso e' lontana dalla ricostruzione, su zone larghe
    d = np.abs(np.asarray(ora, np.int16) - np.asarray(g, np.int16)).mean(2).astype(np.uint8)
    d = Image.fromarray(d).filter(ImageFilter.BoxBlur(7)); k = np.asarray(d, np.float32); a = np.clip((k - 15) / 8, 0, 1)
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)), np.float32)[..., None] / 255
    r = np.asarray(m, np.float32) * (1 - a) + np.asarray(ora, np.float32) * a
    prima += os.path.getsize(p); Image.fromarray((r + .5).clip(0, 255).astype(np.uint8)).save(p, quality=82, optimize=True, progressive=True, subsampling=2); dopo += os.path.getsize(p)
    q = 100 * float((a > .5).mean()); print(s, 'ritocchi %.1f%%' % q if q > .3 else '', end='; ')
print('\nMB', round(prima / 1e6, 1), '->', round(dopo / 1e6, 1))
