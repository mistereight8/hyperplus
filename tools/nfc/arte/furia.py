#!/usr/bin/env python3
"""La Furia degli Dei: dai fogli di Giulio alle pose del gioco (Resources/nfc/furia/ e furia-dati.js).
Uso: furia.py cartella-dei-fogli [solo]     I fogli stanno fuori dal repository. Fondo bianco o gia' trasparente, quattro figure per foglio.
Ogni posa e' un disegno intero con i piedi a terra; gli effetti (archi, fulmini, scudi) si staccano e diventano pezzi a parte."""
import cv2, numpy as np, json, os, re, sys
from scipy import ndimage as nd
from PIL import Image
Q = os.path.dirname(os.path.abspath(__file__)); RI = os.path.join(Q, '../../../Resources/nfc/'); OUT = RI + 'furia/'
sys.path.insert(0, Q)
from aggiungi import scala, pulisci
def apri(f):
    a = cv2.imread(f, -1)
    if a is None: sys.exit('manca ' + f)
    if a.shape[2] == 4 and (a[..., 3] < 60).mean() > .1: return pulisci(a, 1)
    return sbianca(a[..., :3], os.path.basename(f)[:-4])
CHIARE = ('falena', 'leone')                      # bestie bianche: le tasche sottili li' sono piume
SCURE = ('cosmo', 'cosmo-sconfitta', 'idra', 'drago', 'scampa', 'scampa-guardia', 'scampa-muta', 'scampa-catene', 'scampa-eclissi', 'scampa-m', 'scampa-entrata', 'scampa-caduta', 'incorona-m', 'incorona-morso')      # qui il bianco puro e' sempre carta, anche nelle fessure
# bianco del disegno da non bucare (gonnellini, code, musi) e luci che sfumano nella carta: x0, y0, x1, y1 nel foglio
TIENI = {
    'leone': [(823, 324, 1005, 467), (180, 895, 434, 1077), (764, 895, 1070, 1077), (174, 324, 460, 493)],
    'tartaruga': [(156, 323, 441, 479), (759, 310, 1025, 460), (156, 900, 454, 1083), (779, 914, 1090, 1083)],
    'drago': [(213, 342, 479, 492), (797, 342, 1050, 480), (187, 907, 460, 1095), (758, 907, 1083, 1095), (0, 480, 1254, 560), (0, 1170, 1254, 1254), (895, 830, 960, 890)],
    'idra': [(169, 344, 461, 500), (733, 344, 980, 500), (169, 954, 428, 1103), (779, 954, 1025, 1110)],
    'cosmo': [(240, 336, 428, 479), (824, 336, 1025, 479), (195, 953, 428, 1121), (831, 862, 1142, 1083), (363, 143, 532, 247), (779, 104, 974, 208), (234, 662, 402, 779), (792, 623, 948, 740)],
    'cosmo-sconfitta': [(167, 291, 460, 498), (745, 382, 1005, 602), (128, 1044, 473, 1212), (875, 1031, 1018, 1199), (161, 26, 317, 150), (862, 104, 992, 247), (213, 740, 434, 883), (862, 805, 1031, 960)],
    'fulminato': [(0, 272, 169, 467), (577, 272, 740, 467), (19, 909, 220, 1142), (571, 909, 766, 1142), (260, 78, 402, 234)],
    'fulminato-muta': [(65, 290, 234, 486), (667, 323, 810, 472), (35, 940, 200, 1150), (635, 979, 771, 1134)],
    'scampa-muta': [(909, 117, 967, 208), (920, 855, 960, 900)], 'scampa-catene': [(304, 182, 460, 338), (239, 766, 369, 909), (875, 766, 1005, 909)],
    'scampa-eclissi': [(900, 130, 980, 220), (270, 770, 350, 860), (297, 230, 330, 267), (335, 150, 370, 215), (875, 90, 1005, 175), (925, 840, 955, 875)]}
LUCE = {'fenice': [(960, 60, 1254, 370)], 'leone': [(960, 20, 1254, 380)], 'tartaruga': [(1060, 0, 1254, 430)], 'drago': [(1060, 90, 1254, 300)], 'falena': [(1090, 80, 1254, 330)], 'cosmo': [(1095, 120, 1254, 310)],
    'fulminato': [(1030, 110, 1254, 410), (600, 540, 1190, 700)], 'fulminato-m': [(1130, 150, 1254, 365)], 'incorona': [(1080, 90, 1254, 370)], 'fulminato-muta': [(663, 0, 1180, 420), (35, 620, 600, 940)],
    'scampa': [(1130, 90, 1254, 330)], 'scampa-catene': [(790, 0, 1254, 590), (490, 840, 630, 960), (1080, 720, 1254, 1050)], 'scampa-eclissi': [(770, 570, 1110, 820), (240, 570, 390, 690)], 'incorona-morso': [(560, 780, 640, 1000)]}
def sbianca(b, nome='', soglia=243):                     # via la carta bianca: quella che tocca il bordo, e le tasche chiuse fra braccia, ali e code
    mn = b.min(2).astype(int); mx = b.max(2).astype(int); H, W = mn.shape
    carta = (mn >= soglia) & (mx - mn <= 7); l, n = nd.label(carta); bordi = set(np.unique(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]]))) - {0}
    fondo = np.isin(l, list(bordi)); area = nd.sum(carta, l, range(1, n + 1))
    chiara = nome in CHIARE; scura = nome in SCURE or re.match(r'k[d3-5]_', nome) is not None; dentro = lambda s, L: any(q[0] <= (s[1].start + s[1].stop) / 2 <= q[2] and q[1] <= (s[0].start + s[0].stop) / 2 <= q[3] for q in L)
    luce = np.zeros((H, W), bool); ossa = re.match(r'k[67]_', nome) is not None      # Revenant e Abisso: ossa e criniera chiare, carta solo le tasche spesse e grigie
    for q in LUCE.get(nome, []): luce[q[1]:q[3], q[0]:q[2]] = True
    # una tasca e' carta vera: bianca quasi piatta, abbastanza grande e spessa. Le piume bianche hanno tratteggio e ombre
    sp = nd.distance_transform_edt(carta)
    for i, s in enumerate(nd.find_objects(l), 1):
        if i in bordi or area[i - 1] < (14 if scura else 90) or dentro(s, TIENI.get(nome, [])) or (dentro(s, LUCE.get(nome, [])) and area[i - 1] < (160 if nome[:5] == 'fulmi' else 900)): continue
        m = l[s] == i; v = mn[s][m]
        c = np.median(b[s][m], 0); z = sp[s][m].max()
        if z >= 5.2 or (not chiara and z >= 3.3 and v.std() < 3.7 and c.min() >= 250 and c.max() - c.min() <= 2) or (scura and z >= 1.9 and c.min() >= 249) or (ossa and z >= 3.2 and c.max() - c.min() <= 2): fondo[s] |= m
    d = nd.distance_transform_edt(~fondo); f = b.astype(np.float32); a = np.ones((H, W), np.float32)
    # vicino alla carta ogni colore e' mescolato col bianco: si smonta la miscela. Negli aloni colorati la trasparenza va con quanto sono chiari
    alone = luce & (mx - mn > 26) & (mn > 120); R = np.where(nd.uniform_filter(alone.astype(np.float32), 5) > .3, 9., 2.6); vic = (d <= R) & ~fondo
    a = np.where(vic, np.clip((255. - mn) / np.where(alone, 190., 150.), 0, 1), a); a[fondo] = 0
    a = np.where(vic & (d > 1.5) & ~alone, np.maximum(a, np.clip((d - 1) / 1.6, 0, 1)), a)
    c = np.clip((f - 255. * (1 - a[..., None])) / np.maximum(a[..., None], .08), 0, 255)
    a8 = (a * 255).astype(np.uint8); pieno = a > .5; idx = nd.distance_transform_edt(~pieno, return_distances=False, return_indices=True); c = np.where((a < .12)[..., None], c[idx[0], idx[1]], c)
    return np.dstack([c.astype(np.uint8), a8])
def figure(im, n=4):                            # le n figure piu' grandi, in ordine di lettura, ognuna con le sue scintille
    l, k = nd.label(nd.binary_dilation(im[..., 3] > 60, iterations=2)); ob = nd.find_objects(l); area = nd.sum(im[..., 3] > 60, l, range(1, k + 1)); g = sorted(np.argsort(-area)[:n])
    cen = lambda s: ((s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2)
    g = sorted(g, key=lambda i: (cen(ob[i])[0] > im.shape[0] / 2 if n == 4 else 0, cen(ob[i])[1])); out = []
    for i in g: out.append([i])
    for j in range(k):
        if j in g or area[j] < 25: continue
        s = ob[j]; dd = []
        for q in g: t = ob[q]; dd.append(np.hypot(max(0, t[0].start - s[0].stop, s[0].start - t[0].stop), max(0, t[1].start - s[1].stop, s[1].start - t[1].stop)))
        out[int(np.argmin(dd))].append(j)
    return [(np.isin(l, [x + 1 for x in q])) for q in out], [ob[q[0]] for q in out], l, out, area
def taglia(im, m):
    z = im.copy(); z[..., 3][~m] = 0; y, x = np.where(z[..., 3] > 14); return z[y.min():y.max() + 1, x.min():x.max() + 1], x.min(), y.min()
# forma: [altezza della guardia nel gioco, {posa: (foglio, figura)}, [fogli con la loro scala rispetto alla guardia]]
# pose: g guardia, c carica, a colpo, h colpito, v vittoria, m1-m4 mutazione (fino a entrare in questa forma), b1-b4 sequenza lunga, n1-n3 entrata, o1-o4 caduta, e1-e4 super, k calcio, w1 w2 passo, p parata, s salto, q in ginocchio, t a terra
def serie(foglio, lettere): return {l: (foglio, i) for i, l in enumerate(lettere.split()) if l != '-'}
FORME = {
    'fu': dict(alto=620, pose=serie('fulminato', 'c a g v')),
    'fm': dict(alto=650, pose=dict(serie('fulminato-m', 'c a h v'), **serie('fulminato-muta', '- m2 m3 g'))),
    'sc': dict(alto=600, pose=dict(serie('scampa', 'c a h v'), g=('scampa-guardia', 0), **dict(serie('scampa-entrata', 'n1 n2 n3 -'), **serie('scampa-caduta', '- - o3 o4')))),
    'sm': dict(alto=610, pose=dict(serie('scampa-m', 'w1 a h v'), **dict(serie('scampa-catene', 'c b2 b3 g'), **dict(serie('scampa-eclissi', 'e1 e2 e3 e4'), **dict(serie('scampa-muta', '- m2 m3 m4'), **serie('scampa-caduta', 'o1 o2 o3 o4')))))),
    'in': dict(alto=645, pose=serie('incorona', 'c a g v')),
    'im': dict(alto=660, pose=dict(serie('incorona-m', 'c a h v'), **dict(serie('incorona-morso', 'b1 b2 b3 b4'), **serie('incorona-muta', '- m2 m3 g')))),
    'st': dict(alto=605, pose=dict({c: ('strama/' + n + '_1', 0) for c, n in dict(a='attacco', k='calcio', q='ginocchio', w1='passo_a', w2='passo_b', p='parata', s='salto', v='ruggito', t='schianto').items()}, g=('strama/Stramaedetto_Fase_I', 0), f=('strama/Stramaedetto_Fase_I_frontale', 0))),
    'sx': dict(alto=625, pose=dict({c: ('strama/' + n + '_2', 0) for c, n in dict(a='attacco', k='calcio', q='ginocchio', w1='passo_a', w2='passo_b', p='parata', s='salto', v='ruggito', c='schianto', h='stordito', t='terra', m3='mutazione').items()}, g=('strama/Stramaedetto_Fase_II', 0), m2=('strama/mutazione_1', 0))),
    'sa': dict(alto=640, pose=dict(g=('satan/02_Caprone_guardia', 0), a=('satan/03_Caprone_affondo', 0), h=('satan/08_Caprone_colpito', 0), v=('satan/09_Caprone_vittoria', 0), f=('satan/01_Caprone_frontale', 0))),
    'sd': dict(alto=670, pose=dict(g=('satan/06_Tricefalo_guardia', 0), e1=('satan/07_Tricefalo_occhio', 0), h=('satan/10_Tricefalo_colpito', 0), v=('satan/11_Tricefalo_vittoria', 0), f=('satan/05_Tricefalo_frontale', 0), m2=('satan/04_Mutazione', 0))),
    # il Cavaliere del Brolo: una nutria, non un Dio, ma muta anche lui. u montante, k2 calcio alto, b1 soffio
    'kb': dict(alto=585, pose={l: ('cav/k_' + n, 0) for l, n in dict(g='guardia', c='carica', a='pugno', h='colpito', v='vittoria', u='montante', k='calcio', k2='calcioalto', f='frontale').items()}),
    'kd': dict(alto=650, pose={l: ('cav/d_' + n, 0) for l, n in dict(g='guardia', c='carica', a='pugno', h='colpito', v='vittoria', u='montante', k='calcio', k2='calcioalto', b1='soffio', m2='risveglio', m3='ali').items()} | {'z': ('draghi/kd_z', 0)}),
    # le cinque forme dopo il Drago rosso: Ossidiana, Divoratore, Idra, Revenant, Abisso. z a terra
    **{'k%d' % j: dict(alto=h, pose={l: ('draghi/k%d_%s' % (j, l), 0) for l in (['m1', 'm2', 'm3', 'm4'] if j == 3 else ['m2', 'm3']) + 'g a k c b1 h z v u'.split()}) for j, h in ((3, 660), (4, 625), (5, 680), (6, 690), (7, 715))},
    'd1': dict(alto=600, pose=serie('fenice', 'c a g v')), 'd2': dict(alto=600, pose=serie('leone', 'c a g v')), 'd3': dict(alto=595, pose=serie('tartaruga', 'c a g v')), 'd4': dict(alto=620, pose=serie('drago', 'c a g v')),
    'd5': dict(alto=645, pose=serie('idra', 'c a g v')), 'd6': dict(alto=615, pose=serie('falena', 'c a g v')),
    'd7': dict(alto=685, pose=dict(serie('cosmo', 'c a g h'), **dict(serie('cosmo-sconfitta', 'e1 e2 e3 e4'), v=('cosmo-vittoria', 0))))}
# quanto e' alta nel foglio la stessa guardia: fogli diversi disegnano lo stesso corpo a grandezze diverse (misurato su cintura, testa e gambe)
CORPO = {'fulminato': 694, 'fulminato-m': 690, 'fulminato-muta': 623, 'scampa': 690, 'scampa-guardia': 1521, 'scampa-m': 585, 'scampa-catene': 554, 'scampa-eclissi': 560, 'scampa-muta': 606, 'scampa-entrata': 628, 'scampa-caduta': 612, 'incorona': 645, 'incorona-m': 640, 'incorona-morso': 590, 'incorona-muta': 622,
    'fenice': 589, 'leone': 598, 'tartaruga': 598, 'drago': 614, 'idra': 618, 'falena': 618, 'cosmo': 657, 'cosmo-sconfitta': 700, 'cosmo-vittoria': 1560}
CAV = dict(k_guardia=577, k_carica=577, k_pugno=577, k_colpito=615, k_vittoria=605, k_montante=577, k_calcio=577, k_calcioalto=577, k_frontale=940, d_guardia=630, d_carica=580, d_pugno=630, d_colpito=580, d_vittoria=630, d_montante=630, d_calcio=630, d_calcioalto=630, d_soffio=505, d_risveglio=630, d_ali=630)
DRAGHI = dict(k3=629, k4=569, k5=601, k6=628, k7=639)      # altezza della guardia; nei fogli delle mosse lo stesso corpo e' piu' piccolo
SATAN = 1512.; STRAMA = dict({n + '_1': 451. for n in ('attacco', 'ginocchio', 'ruggito')}, **dict({n + '_2': 499. for n in ('attacco', 'ginocchio', 'ruggito')}, **dict({n + '_1': 484. for n in ('passo_a', 'passo_b', 'calcio', 'parata', 'salto', 'schianto')}, **dict({n + '_2': 494. for n in ('passo_a', 'passo_b', 'calcio', 'parata', 'salto', 'schianto')}, mutazione_1=585., mutazione_2=585., stordito_2=600., terra_2=585.))))
# pezzi da usare come colpi in volo: foglio, figura (o None: tutto il foglio), riquadro nel foglio, altezza nel gioco
PEZZI = {'arco': ('fenice', (978, 60, 1254, 372), 300), 'scudo': ('tartaruga', (1068, 20, 1254, 440), 420), 'fiamma': ('drago', (1078, 100, 1254, 290), 200), 'turbine': ('falena', (1135, 80, 1254, 330), 300),
    'vortice': ('cosmo', (1105, 130, 1254, 305), 300), 'lune': ('scampa', (1130, 100, 1254, 330), 300), 'sole': ('scampa-eclissi', (300 - 60, 570, 385, 690), 220)}
# braccia e musi da togliere dai pezzi, in punti del pezzo gia' ridotto
VIA = {'arco': [[(0, 0), (48, 0), (62, 74), (92, 118), (228, 122), (226, 190), (120, 186), (84, 300), (0, 300)]], 'turbine': [[(0, 62), (28, 62), (28, 190), (0, 190)]],
    'lune': [[(0, 62), (72, 62), (78, 130), (72, 206), (0, 206)]], 'scudo': [[(0, 130), (16, 130), (16, 190), (0, 190)], [(0, 300), (20, 300), (20, 420), (0, 420)]], 'fiamma': [[(0, 0), (64, 0), (64, 78), (0, 90)], [(0, 112), (22, 112), (22, 150), (0, 150)]], 'vortice': [[(0, 0), (8, 0), (8, 300), (0, 300)]],
    'sole': [[(0, 0), (46, 0), (46, 220), (0, 220)], [(228, 0), (290, 0), (290, 220), (228, 220)], [(0, 196), (290, 196), (290, 222), (0, 222)], [(0, 40), (88, 50), (88, 112), (0, 112)], [(290, 40), (190, 50), (190, 112), (290, 112)]]}
def tocca(n):                                   # pezzi che nel gioco volano da soli: via dalla posa
    return {('cosmo', 1): [(1100, 120, 1254, 310)], ('scampa', 1): [(1128, 100, 1254, 335)], ('falena', 1): []}.get(n, [])
def salva(im, nome, q=80):
    os.makedirs(OUT, exist_ok=True); a = np.round(im[..., 3] / 17.).astype(np.uint8); cv2.imwrite(OUT + nome + '.jpg', im[..., :3], [cv2.IMWRITE_JPEG_QUALITY, q])
    p = Image.fromarray(a, 'P'); p.putpalette([0] * 48); p.save(OUT + nome + '.png', transparency=bytes(i * 17 for i in range(16)), bits=4, compress_level=9)
def piedi(im):                                  # centro fra i due appoggi, guardando solo la striscia che tocca terra
    a = im[..., 3] > 120; H = a.shape[0]; y = np.where(a.sum(1) > 6)[0].max(); x = np.where(a[max(0, y - int(H * .05)):y + 1].any(0))[0]; return (int(x.min()) + int(x.max())) / 2., int(y)
def spegni(im):                                 # Stramaedetto mutato: la nebbia chiara che il ritaglio ha lasciato dietro alla testa
    b = im[..., :3].astype(np.float32); a = im[..., 3].copy(); mn = b.min(2); mx = b.max(2); g = mn * 0 + b.mean(2); m1 = cv2.blur(g, (5, 5)); sd = np.sqrt(np.maximum(0, cv2.blur(g * g, (5, 5)) - m1 * m1))
    su = np.zeros(g.shape, bool); su[:int(g.shape[0] * .42)] = True; n = su & (mn > 138) & (mx - mn < 56) & (sd < 13) & (a > 0); n = cv2.morphologyEx(n.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
    l, k = nd.label(n); ar = nd.sum(n, l, range(1, k + 1)); n = np.isin(l, [x + 1 for x in range(k) if ar[x] > 60]); n = cv2.dilate(n.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    resto = su & (a < 246) & (mx - mn < 62) & (mn > 90); a[n & (mn > 110)] = 0; a[resto] = 0; im[..., 3] = cv2.GaussianBlur(a, (3, 3), 0); im[..., 3] = np.minimum(im[..., 3], a); return im
def ritratto(im, x, y, l, f):
    Hh = int(l * 1.25); X = int(x - l / 2); Y = int(y - Hh / 2); c = np.zeros((Hh, int(l), 4), np.uint8); a0, b0, a1, b1 = max(0, Y), max(0, X), min(im.shape[0], Y + Hh), min(im.shape[1], X + int(l)); c[a0 - Y:a1 - Y, b0 - X:b1 - X] = im[a0:a1, b0:b1]
    z = cv2.resize(scala(c, 240. / c.shape[1]), (240, 300), interpolation=cv2.INTER_AREA); os.makedirs(os.path.dirname(f), exist_ok=True); Image.fromarray(cv2.cvtColor(z, cv2.COLOR_BGRA2RGBA)).quantize(160, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(f, optimize=True)
def fai(F, solo=None):
    fogli = {}; dati = {'forme': {}, 'pezzi': {}}; J = OUT + '../furia-dati.js'
    if solo and os.path.exists(J): t = open(J, encoding='utf-8').read(); dati = json.loads(t[t.index('= ') + 2:t.rindex(';')])
    def foglio(n):
        if n not in fogli:
            im = apri(F + n + '.png')
            if n.startswith('strama/') and n[-1] == '2': im = spegni(im)
            fogli[n] = (im, figure(im, 1 if '/' in n or n in ('scampa-guardia', 'cosmo-vittoria') else 4)[0])
        return fogli[n]
    for f, d in FORME.items():
        if solo and f not in solo: continue
        P = {}; GA = float(min(720, d['alto']))
        for l, (n, i) in d['pose'].items():
            im, ms = foglio(n); z = im.copy()
            mm = ms[i]
            if tocca((n, i)):                     # solo i pezzi staccati che cadono nel riquadro
                lb, kk = nd.label(nd.binary_dilation(mm & (im[..., 3] > 60), iterations=2)); mm = mm.copy()
                for j, o in enumerate(nd.find_objects(lb), 1):
                    if any(q[0] <= (o[1].start + o[1].stop) / 2 <= q[2] and q[1] <= (o[0].start + o[0].stop) / 2 <= q[3] for q in tocca((n, i))): mm &= lb != j
            t, _, _ = taglia(z, mm)
            dr = n[7:9] if n[:7] == 'draghi/' else ''
            c = (560 if dr == 'kd' else DRAGHI[dr] * (1 if l in ('g', 'm1', 'm2', 'm3', 'm4') else .87)) if dr else CORPO.get(n) or CAV.get(n[4:] if n[:4] == 'cav/' else '') or (SATAN if n[:5] == 'satan' else t.shape[0] * 1.0 if 'Fase' in n else STRAMA[n.split('/')[1]])
            k = GA / c; t = scala(t, k); px, py = piedi(t); px = t.shape[1] * .5 if dr and l == 'c' else px; salva(t, f + '-' + l); P[l] = [t.shape[1], t.shape[0], round(px), py]
        dati['forme'][f] = dict(alto=d['alto'], h=GA, p=P); print(f, {l: v for l, v in P.items()})
    for n, (fg, r, h) in PEZZI.items():
        if solo and n not in solo: continue
        im = foglio(fg)[0][r[1]:r[3], r[0]:r[2]].copy()
        y, x = np.where(im[..., 3] > 20); im = im[y.min():y.max() + 1, x.min():x.max() + 1]; t = scala(im, h / im.shape[0])
        for v in VIA.get(n, []): cv2.fillPoly(z := np.zeros(t.shape[:2], np.uint8), [np.int32(v)], 255, cv2.LINE_AA); t[..., 3] = np.minimum(t[..., 3], 255 - cv2.GaussianBlur(z, (5, 5), 0))
        l, kk = nd.label(t[..., 3] > 40); ar = nd.sum(t[..., 3] > 40, l, range(1, kk + 1))
        if n in ('vortice', 'sole', 'fiamma', 'scudo'): t[..., 3][l != int(np.argmax(ar)) + 1] = 0
        y, x = np.where(t[..., 3] > 20); t = t[y.min():y.max() + 1, x.min():x.max() + 1]
        if n == 'turbine': t[..., 3] = (t[..., 3] * np.clip(np.arange(t.shape[1]) / 62., 0, 1) ** 1.4).astype(np.uint8)      # il lato della mano sfuma
        salva(t, 'z-' + n); dati['pezzi'][n] = [t.shape[1], t.shape[0]]
    if not solo or 'cuore' in solo:
        im = cv2.imread(F + 'cuore.png', -1); H, W = im.shape[:2]
        for n, (c0, r0) in dict(cuore=(0, 2), crepa=(1, 2), rotto=(2, 2)).items():
            z = im[r0 * H // 3:(r0 + 1) * H // 3, c0 * W // 4:(c0 + 1) * W // 4].copy(); z[..., 3][z[..., 3] < 30] = 0; y, x = np.where(z[..., 3] > 40); z = z[y.min():y.max() + 1, x.min():x.max() + 1]; z = scala(z, 200. / z.shape[0]); salva(z, 'z-' + n); dati['pezzi'][n] = [z.shape[1], z.shape[0]]
    open(J, 'w', encoding='utf-8').write('/* La Furia degli Dei: misure delle pose, [larghezza, altezza, centro dei piedi, suolo] (scritto da tools/nfc/arte/furia.py). */\nwindow.NFC_FURIA = ' + json.dumps(dati, separators=(',', ':')) + ';\n')
# musi per le barre e la scelta: forma -> posa, centro e larghezza del riquadro nella posa esportata
VISI = {'k3': ('v', 400, 92, 215), 'k4': ('v', 425, 92, 225), 'k5': ('v', 435, 130, 310), 'k6': ('v', 405, 95, 225), 'k7': ('v', 350, 130, 290), 'kb': ('f', 218, 95, 235), 'kd': ('v', 325, 78, 225), 'fu': ('v', 287, 150, 260), 'fm': ('v', 259, 130, 240), 'sc': ('v', 274, 105, 230), 'sm': ('v', 310, 140, 270), 'in': ('v', 265, 110, 250), 'im': ('v', 289, 130, 280), 'st': ('f', 185, 110, 210), 'sx': ('g', 250, 125, 220), 'sa': ('f', 205, 115, 200), 'sd': ('f', 216, 160, 320), 'd1': ('v', 298, 115, 230), 'd2': ('v', 318, 100, 230), 'd3': ('v', 259, 85, 220), 'd4': ('v', 310, 110, 230), 'd5': ('v', 224, 130, 330), 'd6': ('v', 283, 130, 230), 'd7': ('g', 300, 115, 230)}
CAPI = {'fu': 'nfc222', 'sc': 'nfc223', 'in': 'nfc224', 'st': 'nfc225', 'sa': 'nfc226', 'd1': 'nfc227', 'kb': 'nfc228'}
def visi():
    for f, (l, x, y, w) in VISI.items():
        im = np.dstack([cv2.imread(OUT + f + '-' + l + '.jpg'), np.array(Image.open(OUT + f + '-' + l + '.png').convert('RGBA'))[..., 3]]); k = FORME[f]['alto']; k = min(720, k) / (640. if f in ('sd', 'd7') else 600.); ritratto(im, x * k, y * k, w * k, RI + 'personaggi/' + CAPI[f] + '/ritratto.png' if f in CAPI else OUT + 'r-' + f + '.png')
    import shutil; shutil.copy(OUT + 'r-kd.png', RI + 'personaggi/nfc229/ritratto.png')      # il Drago del Brolo e' anche un personaggio a se'
if __name__ == '__main__' and sys.argv[2:] == ['visi']: visi()
elif __name__ == '__main__': fai(sys.argv[1] + '/', sys.argv[2].split(',') if len(sys.argv) > 2 else None)
