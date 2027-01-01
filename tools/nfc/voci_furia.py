#!/usr/bin/env python3
"""Voci dei sei Dei della Furia, delle loro mutazioni, di tutte le super e dell'arbitro.
   voci_furia.py <cartella delle registrazioni>     (non sta nel repo: boss/, super-tagliate/, super/, super.json)
Aggiunge i nomi a Resources/nfc/voci.js e riscrive Resources/nfc/voci-super.js, che il gioco carica solo quando serve."""
import base64, glob, json, os, re, sys
import voci
S = sys.argv[1] + '/'; b64 = lambda b: base64.b64encode(b).decode()
def taglia(f, pausa, attesi):
    x = voci.carica(glob.glob(S + f + '*')[0]); h = voci.SR // 100; r = []
    for a, b in voci.pezzi(x):
        if r and a - r[-1][1] < pausa * h: r[-1] = (r[-1][0], b)
        else: r.append((a, b))
    if len(r) != attesi: sys.exit('%s: %d pezzi, ne servono %d' % (f, len(r), attesi))
    return [b64(voci.fai(x, *p)) for p in r]
v = json.loads(re.search(r'= (\{.*\});', open(voci.OUT).read(), re.S).group(1))
v['nfc227'], v['nfc224'] = taglia('boss/7917f5a8', 32, 2)
v['nfc222'], = taglia('boss/eba434a6', 60, 1)
v['nfc222b'], v['nfc224b'], v['fenex'], v['nfc227b'], v['nfc227c'], v['nfc227d'], v['nfc227e'], v['nfc227f'], _, v['furioso'] = taglia('boss/60597c7e', 32, 10)
v['nfc223'], v['nfc223b'] = taglia('boss/35c4559c', 32, 4)[:2]
v['nfc225'], = taglia('boss/6bfd506b', 60, 1)
v['nfc225b'], = taglia('boss/026b00da', 60, 1)
v['nfc226'], v['nfc226b'], v['nfc227g'], _ = taglia('boss/56876abe', 32, 4)
v['nfc228'], v['nfc228b'] = v['nfc228'], v['nfc229'] = taglia('super/91fa52f0', 32, 2)                 # il Cavaliere e il Drago del Brolo, voce di Gianluigi: la stessa anche in Dotrina
voci.scrivi(v)
CHI = dict(fulminato='nfc222', scampa='nfc223', incorona='nfc224', stramaedetto='nfc225', satanasso='nfc226'); CHI.update({k + '-m': i + 'b' for k, i in list(CHI.items())}); CHI.update({'dd%d' % (i + 1): 'nfc227' + 'abcdefg'[i] for i in range(7)}); CHI['dd1'] = 'nfc227'
g = {}
for b in json.load(open(S + 'super.json', encoding='utf-8')):
    for i, _, testo, _ in b: g[CHI.get(i, i)] = [testo, b64(open(S + 'super-tagliate/' + i + '.mp3', 'rb').read())]
x = voci.carica(glob.glob(S + 'super/arbitro*')[0]); r = []
def pezzi(x, pausa):                                       # le parole dell'arbitro sono vicine: pausa piu' corta di quella dei nomi
    import numpy as np
    h = voci.SR // 100; e = np.sqrt(np.convolve(x[:len(x) // h * h].reshape(-1, h).__pow__(2).mean(1), np.ones(3) / 3, 'same') + 1e-12); su = np.where(e > max(10 ** (-44 / 20), np.percentile(e, 95) * .02))[0]; r = []
    for i in su:
        if r and i - r[-1][1] < pausa: r[-1][1] = i
        else: r.append([i, i])
    return [(a * h, (b + 1) * h) for a, b in r if b - a > 12]
a = pezzi(x, 18)
if len(a) != 6: sys.exit('arbitro: %d pezzi' % len(a))
for n, p in zip(('combatemo', 'ko', 'sfida', 'vinto', 'perfetto', 'round'), a): g[n] = ['', b64(voci.fai(x, *p))]
F = os.path.join(voci.NFC, 'voci-super.js')
open(F, 'w', encoding='utf-8').write('/* Nutria Fight Club - la super di ciascuno gridata a voce, e l\'arbitro: id -> [nome della super a schermo, mp3] (scritto da tools/nfc/voci_furia.py). */\nwindow.NFC_GRIDA = {\n' + ',\n'.join('%s:%s' % (json.dumps(k), json.dumps(g[k], ensure_ascii=False)) for k in sorted(g, key=lambda i: (len(i), i))) + '\n};\n')
print(len(v), 'nomi,', len(g), 'grida,', os.path.getsize(F) // 1024, 'KB')
