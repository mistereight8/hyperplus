#!/usr/bin/env python3
"""Voci dei nomi: taglia una registrazione con piu' nomi separati da pause e aggiorna Resources/nfc/voci.js.
   voci.py elenco.json presa1.mp3 [presa2.mp3 ...]
elenco.json = [["Nome nel gioco", "come lo dice la voce"], ...] nell'ordine in cui sono letti. Con piu' prese dello stesso testo
si puo' scegliere quale usare nome per nome con un terzo valore (0 = la prima). Un nome null salta quella lettura. Chi non e' nell'elenco resta com'e'."""
import base64, json, os, re, subprocess, sys
import numpy as np
Q = os.path.dirname(os.path.abspath(__file__)); NFC = os.path.join(Q, '../../Resources/nfc'); OUT = os.path.join(NFC, 'voci.js')
SR = 44100
def carica(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def pezzi(x):
    h = SR // 100; e = np.sqrt(np.convolve(x[:len(x) // h * h].reshape(-1, h).__pow__(2).mean(1), np.ones(3) / 3, 'same') + 1e-12)
    su = e > max(10 ** (-44 / 20), np.percentile(e, 95) * .02); r = []; i = 0
    while i < len(su):
        if su[i]:
            j = i; ultimo = i
            while j < len(su) and j - ultimo < 32:          # una pausa vera dura almeno un terzo di secondo
                if su[j]: ultimo = j
                j += 1
            if ultimo - i > 12: r.append((i * h, (ultimo + 1) * h))
            i = j
        else: i += 1
    return r
def fai(x, a, b, kb='56k'):
    y = x[max(0, a - int(.03 * SR)):b + int(.16 * SR)].astype(np.float64).copy()
    n = int(.012 * SR); m = int(.12 * SR); y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m) ** 2
    q = np.abs(y); forte = np.sqrt((y[q > q.max() * .05] ** 2).mean()); y *= .2 / forte                 # tutti alla stessa forza
    y = np.where(np.abs(y) > .7, np.sign(y) * (.7 + .25 * np.tanh((np.abs(y) - .7) / .25)), y)            # i picchi si arrotondano, non si tagliano
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'highpass=f=70', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', kb, '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=y.astype(np.float32).tobytes(), capture_output=True, check=True)
    return p.stdout
def scrivi(v):
    with open(OUT, 'w') as f:
        f.write('/* Nutria Fight Club - i nomi dei personaggi detti a voce (scritto da tools/nfc/voci.py). Li suona suono.js quando si conferma la scelta. */\nwindow.NFC_VOCI = {\n' + ',\n'.join('"%s":"%s"' % (i, v[i]) for i in sorted(v, key=lambda i: (len(i), i))) + '\n};\n')
if __name__ == '__main__':
    el = json.load(open(sys.argv[1], encoding='utf-8')); prese = []
    for f in sys.argv[2:]:
        x = carica(f); r = pezzi(x)
        if len(r) != len(el): sys.exit('%s: %d nomi sentiti, %d nell\'elenco' % (f, len(r), len(el)))
        prese.append((x, r))
    chi = {}
    for d in os.listdir(NFC + '/personaggi'):
        p = NFC + '/personaggi/' + d + '/personaggio.json'
        if os.path.exists(p): o = json.load(open(p, encoding='utf-8')); chi.setdefault(o['nome'], []).append(o['id'])
    v = {}
    if os.path.exists(OUT): v = json.loads(re.search(r'= (\{.*\});', open(OUT).read(), re.S).group(1))
    for k, e in enumerate(el):
        if not e[0]: continue                               # null = lettura scartata
        x, r = prese[e[2] if len(e) > 2 else 0]; s = base64.b64encode(fai(x, *r[k])).decode()
        for i in chi[e[0]]: v[i] = s                        # i costumi con lo stesso nome dicono la stessa cosa
    scrivi(v)
    print(len(el), 'nomi,', len(v), 'personaggi con la voce,', os.path.getsize(OUT) // 1024, 'KB')
