#!/usr/bin/env python3
"""Voci del modo Dotrina, tutte della stessa persona: nomi e super coi testi per bambini.
   voci_bimbi.py <cartella delle registrazioni>     (non sta nel repo: bimbi-dodici.json, bimbi-tutti.json, super/)
Le prese hanno pause corte e irregolari: qui si cerca la divisione in cui ogni pezzo dura quanto deve, non si taglia a soglia fissa.
Scrive Resources/nfc/voci-bimbi.js e voci-super-bimbi.js, che la pagina carica al posto di voci.js e voci-super.js."""
import base64, glob, json, os, re, sys
import numpy as np
import voci
SR = voci.SR; h = SR // 100
def pezzi(x, pausa):
    e = np.sqrt(np.convolve(x[:len(x) // h * h].reshape(-1, h).__pow__(2).mean(1), np.ones(3) / 3, 'same') + 1e-12); r = []
    for i in np.where(e > max(10 ** (-44 / 20), np.percentile(e, 95) * .02))[0]:
        if r and i - r[-1][1] < pausa: r[-1][1] = int(i)
        else: r.append([int(i), int(i)])
    return [(a, b + 1) for a, b in r if b - a > 10]
def allinea(x, testi):
    s = pezzi(x, 8); m, n = len(s), len(testi)
    if m < n: sys.exit('troppo pochi pezzi: %d per %d frasi' % (m, n))
    L = np.array([len(re.sub('[^a-zà-ù]', '', t.lower())) for t in testi], float); tot = sum(b - a for a, b in s); att = L * tot / L.sum() * .8 + .2 * tot / n
    G = [s[i + 1][0] - s[i][1] for i in range(m - 1)] + [99]; C = np.full((n + 1, m + 1), 1e18); P = np.zeros((n + 1, m + 1), int); C[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(i, m - (n - i) + 1):
            for k in range(max(i - 1, j - 9), j):
                if C[i - 1, k] > 1e17: continue
                c = 6 * np.log((s[j - 1][1] - s[k][0]) / att[i - 1]) ** 2 + sum((0 if '...' in testi[i - 1] or '?' in testi[i - 1][:-1] else max(0, (G[q] - 9) / 5) ** 2) + .15 for q in range(k, j - 1)) + max(0, (15 - G[j - 1]) / 5) ** 2 * .8
                if C[i - 1, k] + c < C[i, j]: C[i, j] = C[i - 1, k] + c; P[i, j] = k
    if C[n, m] > n * .2: sys.exit('la registrazione non torna con l\'elenco (costo %.0f su %d frasi)' % (C[n, m], n))
    print('costo %.1f' % C[n, m]); o = []; j = m
    for i in range(n, 0, -1): k = P[i, j]; o.append((s[k][0] * h, s[j - 1][1] * h)); j = k
    return o[::-1]
# chiavi dell'arbitro, nell'ordine in cui le frasi sono lette: le usa hyper-voci.js
ARBITRO = ('combatemo ko perfetto vinto sfida round round1 round2 roundf spareggio tempo pari contro parata grazia perso muro1 muro2 muro3 muro4 muro5 muro6 muro7 muro8 muro9 muro10 ancora c5 c4 c3 c2 c1 '
    'sfidante steghe pronti cata0 cata2 torneo bestiario finale boss continua finezogo record campione paroncieo paronstaea plotter machineta sfassatuto sbloccato cata1 furia torneodei rifiutata ultimo varda').split()
if __name__ == '__main__':
    S = sys.argv[1] + '/'; B = json.load(open(S + 'bimbi-dodici.json', encoding='utf-8')); D = json.load(open(S + 'bimbi-tutti.json', encoding='utf-8'))['o']
    PRESE = [('88affc13', 'Nomi', 0, 6), ('b0fd11df', 'Super', 0, 3), ('8a3ca4f8', 'Super', 3, 6)]; A = {'Nomi': {}, 'Super': {}}
    for f, tipo, a, b in PRESE:
        fr = [y for g, k in [q for q in B if q[0].startswith(tipo)][a:b] for y in k]; x = voci.carica(glob.glob(S + 'super/' + f + '*')[0])
        for (testo, _), p in zip(fr, allinea(x, [y[1] for y in fr])): A[tipo][testo] = base64.b64encode(voci.fai(x, *p)).decode()
        print(f, tipo, len(fr), 'frasi')
    v = {i: A['Nomi'][n] for i, (n, _) in D.items()}; v['fenex'] = A['Nomi']['Fenice']; di = {i: n for i, (n, _) in D.items()}
    x = voci.carica(glob.glob(S + 'super/91fa52f0*')[0]); v['nfc228'], v['nfc228b'] = (base64.b64encode(voci.fai(x, *p)).decode() for p in pezzi(x, 30)); v['nfc229'] = v['nfc228b']; di['nfc228'] = 'Il Cavaliere del Brolo'; di['nfc228b'] = di['nfc229'] = 'Il Drago del Brolo'
    T = dict(A['Nomi'], **A['Super'])      # una super puo' chiamarsi come chi la fa
    g = {i: [s, T[s]] for i, (_, s) in D.items() if s in T}
    arb = json.load(open(S + 'arbitro-bimbi.json', encoding='utf-8')); x = voci.carica(glob.glob(S + 'super/c056e53e*')[0])
    for k, p in zip(ARBITRO, allinea(x, arb)): g[k] = ['', base64.b64encode(voci.fai(x, *p)).decode()]
    if len(arb) != len(ARBITRO): sys.exit('arbitro: le chiavi non sono quante le frasi')
    ordine = lambda d: sorted(d, key=lambda i: (len(i), i))
    open(voci.NFC + '/voci-bimbi.js', 'w', encoding='utf-8').write('/* Modo Dotrina - i nomi detti a voce, e il nome che ogni voce dice: se a schermo ce n\'e\' un altro, tace (scritto da tools/nfc/voci_bimbi.py). */\nwindow.NFC_VOCI_DI = ' + json.dumps({i: di[i] for i in ordine(di)}, ensure_ascii=False) + ';\nwindow.NFC_VOCI = {\n' + ',\n'.join('"%s":"%s"' % (i, v[i]) for i in ordine(v)) + '\n};\n')
    open(voci.NFC + '/voci-super-bimbi.js', 'w', encoding='utf-8').write('/* Modo Dotrina - le super gridate e l\'arbitro (scritto da tools/nfc/voci_bimbi.py). */\nwindow.NFC_GRIDA = {\n' + ',\n'.join('%s:%s' % (json.dumps(k), json.dumps(g[k], ensure_ascii=False)) for k in ordine(g)) + '\n};\n')
    print(len(v), 'nomi,', len(g), 'grida; senza super:', len(D) - sum(i in g for i in D))
