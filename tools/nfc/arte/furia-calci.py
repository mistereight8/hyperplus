#!/usr/bin/env python3
"""I calci della Furia: dalla posa di guardia si stacca la gamba davanti, si piega a ginocchio e caviglia e si tende in avanti.
Scrive furia/<forma>-k (gamba tesa) e -j (ginocchio alzato) e aggiorna furia-dati.js. Va rilanciato dopo furia.py.
Uso: furia-calci.py [forme]      Stramaedetto no: i suoi calci li ha disegnati Giulio."""
import cv2, numpy as np, json, os, sys
from PIL import Image
Q = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, Q); import furia as FU
OUT = FU.OUT; J = OUT + '../furia-dati.js'
# posa di partenza, contorno della gamba (dentro alla gonna dove si stacca), anca, ginocchio, caviglia, punta; poi: angoli di coscia, stinco e piede nel calcio; quanto si piega indietro il corpo
G = {
 'fu': ('g', [(332,446),(340,436),(352,424),(372,412),(392,409),(404,418),(414,434),(430,450),(440,520),(490,560),(490,620),(376,612),(318,560),(312,524),(346,498),(338,470)], (322,392), (398,462), (362,546), (452,592), (-14,-10,-64), .13),
 'fm': ('g', [(408,474),(416,472),(436,466),(472,439),(494,436),(520,436),(560,470),(556,540),(600,580),(630,600),(630,646),(480,640),(470,590),(424,560),(428,530),(440,512),(416,500)], (400,420), (522,486), (452,556), (600,606), (-12,-8,-62), .13),
 'sc': ('g', [(250,402),(246,360),(240,338),(262,338),(284,334),(296,336),(312,356),(330,380),(338,410),(330,440),(322,470),(330,500),(400,540),(400,605),(225,600),(222,550),(262,540),(246,500),(224,480),(226,462),(262,420),(262,404)], (232,340), (322,400), (268,486), (350,560), (-16,-12,-66), .12),
 'sm': ('g', [(302,452),(308,446),(322,438),(324,404),(318,388),(332,393),(350,402),(380,410),(410,440),(402,470),(390,500),(440,540),(515,550),(515,605),(330,600),(330,560),(366,548),(318,508),(318,480),(330,470),(312,462)], (300,384), (396,436), (340,490), (440,570), (-14,-10,-60), .12),
 'in': ('g', [(306,472),(304,446),(308,420),(318,390),(336,388),(350,386),(380,408),(410,440),(416,470),(402,520),(404,560),(470,600),(474,650),(390,650),(366,612),(322,566),(324,530),(340,520),(330,500),(345,480),(320,474)], (300,376), (404,452), (338,548), (440,620), (-15,-10,-58), .12),
 'im': ('h', [(488,444),(490,420),(488,396),(490,372),(484,352),(494,354),(504,364),(520,376),(560,424),(574,440),(566,470),(524,500),(524,520),(570,566),(620,620),(536,624),(520,590),(478,536),(478,508),(504,480),(510,460),(520,452),(500,436)], (470,352), (560,436), (492,518), (584,606), (-14,-8,-56), .03),
 'sa': ('g', [(262,446),(262,420),(266,392),(262,372),(300,362),(330,378),(360,400),(376,430),(366,470),(330,500),(346,530),(400,570),(428,620),(424,634),(350,632),(344,604),(290,560),(272,530),(274,496),(300,480),(298,462),(272,454)], (240,384), (362,430), (300,526), (396,606), (-14,-8,-56), .12),
 'sd': ('g', [(252,498),(262,462),(268,432),(262,420),(300,412),(340,414),(360,426),(380,450),(372,490),(336,520),(360,550),(410,580),(452,630),(446,650),(364,646),(366,610),(300,570),(252,540),(252,514),(290,505),(280,500)], (244,424), (364,466), (290,530), (410,618), (-14,-8,-56), .12),
 'd1': ('g', [(346,428),(356,420),(350,402),(358,388),(376,372),(398,366),(410,372),(430,390),(442,420),(432,450),(408,470),(404,500),(424,524),(500,528),(510,570),(400,566),(328,572),(326,540),(360,530),(346,500),(340,470),(340,450),(362,430)], (338,346), (416,416), (384,510), (460,550), (-15,-10,-66), .13),
 'd2': ('g', [(342,420),(354,410),(350,398),(362,378),(378,358),(396,342),(414,344),(430,370),(462,400),(456,440),(426,470),(412,500),(424,530),(480,536),(512,560),(510,600),(390,592),(372,560),(346,520),(350,500),(360,470),(360,440),(360,430)], (338,344), (436,408), (376,516), (466,566), (-15,-10,-62), .13),
 'd3': ('g', [(306,436),(314,430),(312,412),(314,404),(328,398),(338,384),(352,362),(372,354),(394,366),(400,360),(430,400),(426,440),(400,480),(390,510),(420,530),(470,550),(482,590),(410,592),(300,580),(292,560),(300,530),(304,480),(308,450),(330,440)], (300,356), (404,416), (334,532), (430,566), (-10,-8,-62), .10),
 'd4': ('g', [(362,450),(371,436),(366,420),(364,412),(378,398),(394,370),(406,366),(420,372),(440,390),(462,420),(458,460),(420,496),(416,520),(440,550),(500,560),(520,590),(516,620),(440,612),(340,606),(338,590),(370,568),(352,546),(352,528),(368,510),(360,480),(364,462),(376,452)], (346,362), (440,426), (372,538), (450,588), (-15,-10,-64), .13),
 'd5': ('g', [(262,480),(272,470),(286,456),(290,440),(300,428),(310,414),(322,404),(334,404),(352,418),(380,450),(380,480),(356,520),(340,560),(360,584),(420,600),(434,630),(430,646),(380,640),(280,632),(276,610),(290,590),(282,576),(300,540),(288,510),(300,490),(300,484)], (272,396), (366,456), (304,574), (390,620), (-15,-10,-62), .13),
 'd6': ('g', [(330,446),(342,438),(336,424),(338,414),(352,398),(362,384),(384,380),(404,390),(424,404),(438,430),(424,466),(404,500),(420,534),(480,540),(508,570),(506,604),(440,594),(336,592),(334,570),(366,558),(368,530),(340,490),(338,470),(350,448),(372,440)], (322,356), (420,420), (380,524), (456,564), (-15,-10,-64), .12),
 'd7': ('g', [(356,508),(374,496),(376,480),(372,462),(394,446),(412,428),(424,424),(440,436),(466,470),(464,510),(436,540),(412,576),(410,590),(430,616),(490,620),(516,640),(512,680),(440,664),(334,660),(332,636),(376,620),(360,590),(334,560),(336,530),(360,508)], (352,404), (448,486), (396,584), (450,646), (-15,-10,-66), .12)}
S = 3                                         # si lavora in grande e poi si riduce
def rot(a): return np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
def ang(p, q): return np.arctan2(q[1] - p[1], q[0] - p[0])
def leggi(n): return np.dstack([cv2.imread(OUT + n + '.jpg'), np.array(Image.open(OUT + n + '.png').convert('RGBA'))[..., 3]])
def seg(X, Y, p, q):
    d = np.array(q) - p; L = d @ d; t = np.clip(((X - p[0]) * d[0] + (Y - p[1]) * d[1]) / L, 0, 1); return np.hypot(X - p[0] - t * d[0], Y - p[1] - t * d[1]), t
def gamba(im, m, ossa, dove, M, tela):        # ossa: anca, ginocchio, caviglia, punta; dove: angoli nuovi; M: pezzi di corpo che seguono
    (A, K, C, P) = [np.array(p, float) for p in ossa]; a0 = [ang(A, K), ang(K, C), ang(C, P)]; d = [np.radians(x) - y for x, y in zip(dove, a0)]
    d = [(x + np.pi) % (2 * np.pi) - np.pi for x in d]
    if d[1] > .6: d[1] -= 2 * np.pi
    A1 = M(A); K1 = A1 + rot(d[0]) @ (K - A); C1 = K1 + rot(d[1]) @ (C - K)
    b = cv2.resize(im, None, fx=S * 2, fy=S * 2, interpolation=cv2.INTER_CUBIC); mm = cv2.resize(m, (b.shape[1], b.shape[0]), interpolation=cv2.INTER_LINEAR)
    y, x = np.where((mm > 8) & (b[..., 3] > 8)); col = b[y, x].astype(np.float32); col[:, 3] *= mm[y, x] / 255.; X = (x + .5) / (S * 2); Y = (y + .5) / (S * 2)
    D = [seg(X, Y, p, q)[0] for p, q in ((A, K), (K, C), (C, P))]; sg = 7.
    W = np.exp(-np.minimum(np.array(D) - np.min(D, 0), 60) / sg); W /= W.sum(0)
    # un giunto alla volta: fra coscia e stinco si gira attorno al ginocchio, fra stinco e piede attorno alla caviglia
    alto = W[0] >= W[2]; w1 = W[1] + W[2]; th1 = d[0] * W[0] + d[1] * w1; w0 = W[0] + W[1]; th2 = d[1] * w0 + d[2] * W[2]
    def gira(c, c1, th): u = X - c[0]; v = Y - c[1]; return c1[0] + np.cos(th) * u - np.sin(th) * v, c1[1] + np.sin(th) * u + np.cos(th) * v
    den = (K - A) / np.hypot(*(K - A)) + (C - K) / np.hypot(*(C - K)); nn = np.array([-den[1], den[0]]) / np.hypot(*den); dentro = np.clip(((X - K[0]) * nn[0] + (Y - K[1]) * nn[1]) / 14., 0, 1)      # dalla parte dove il ginocchio si piega
    r1 = 1 - .5 * (4 * W[0] * w1) * dentro
    x1, y1 = gira(K, K1, th1); x1 = K1[0] + (x1 - K1[0]) * r1; y1 = K1[1] + (y1 - K1[1]) * r1; x2, y2 = gira(C, C1, th2); nx = np.where(alto, x1, x2); ny = np.where(alto, y1, y2)
    H, L = tela; o = np.zeros((H * S, L * S, 4), np.float32); n = np.zeros((H * S, L * S), np.float32); ix = np.floor(nx * S).astype(int); iy = np.floor(ny * S).astype(int); ok = (ix >= 0) & (iy >= 0) & (ix < L * S) & (iy < H * S)
    z = np.where(W[2] > .5, 2, np.where(W[1] > .5, 1, 0)); Z = np.full((H * S, L * S), -1)
    for l in (0, 1, 2):                         # il piede davanti allo stinco, lo stinco davanti alla coscia
        q = ok & (z == l); c = np.zeros_like(o); k = np.zeros_like(n); a = col[q, 3:4] / 255.
        np.add.at(c, (iy[q], ix[q]), np.hstack([col[q, :3] * a, a])); np.add.at(k, (iy[q], ix[q]), 1.)
        g = (k > 0).astype(np.uint8); pieno = cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); c = np.where(k[..., None] > 0, c / np.maximum(k, 1)[..., None], 0)
        cb = cv2.GaussianBlur(c, (0, 0), 1.6); kb = cv2.GaussianBlur(g.astype(np.float32), (0, 0), 1.6); buchi = (pieno > 0) & (g == 0); c[buchi] = (cb / np.maximum(kb, 1e-3)[..., None])[buchi]
        o = c + o * (1 - c[..., 3:4])
    return cv2.resize(o, (L, H), interpolation=cv2.INTER_AREA), (A1, K1, C1)
def sopra(a, b): return a + b * (1 - a[..., 3:4])      # colori gia' moltiplicati
def fai(f):
    l, poli, *ossa, dove, piega = G[f]; im = leggi(f + '-' + l); h, w = im.shape[:2]; P = DATI['forme'][f]['p'][l]; suolo = P[3]
    M4 = np.zeros((h * 4, w * 4), np.uint8); cv2.fillPoly(M4, [np.int32(np.array(poli) * 4)], 255); m = cv2.resize(cv2.GaussianBlur(M4, (5, 5), 0), (w, h), interpolation=cv2.INTER_AREA)
    if f not in ('d2', 'in', 'sa', 'sd'):       # l'orlo d'oro della gonna resta alla gonna
        hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV).astype(int); oro = (hsv[..., 0] > 15) & (hsv[..., 0] < 34) & (hsv[..., 1] > 120) & (hsv[..., 2] > 105) & (np.mgrid[0:h, 0:w][0] < ossa[1][1] + 6)
        if f == 'im': oro &= (hsv[..., 1] > 165)
        oro = cv2.dilate(cv2.morphologyEx(oro.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((5, 5), np.uint8)); m = np.where(oro > 0, 0, m).astype(np.uint8)
    corpo = im.copy(); corpo[..., 3] = (im[..., 3].astype(np.float32) * (1 - m / 255.)).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats((corpo[..., 3] > 30).astype(np.uint8))       # le briciole di gamba rimaste indietro
    for i in range(1, n):
        x, y, a, b, ar = st[i]
        if ar < 2200 and x + a / 2 > min(p[0] for p in poli) + 4 and y + b / 2 > min(p[1] for p in poli) + 30: corpo[lb == i, 3] = 0
    fuori = {}
    for nome, ang3, pg in (('k', dove, piega), ('j', (dove[0] + 2, 104, 30), piega * .45)):
        MX, MY = 150, 40; T = (h + MY + 20, w + 2 * MX + 160)
        def M(p, pg=pg): return np.array([p[0] + MX - pg * max(0, suolo - 46 - p[1]), p[1] + MY])
        yy, xx = np.mgrid[0:T[0], 0:T[1]].astype(np.float32); sy = yy - MY; sx = xx - MX + pg * np.maximum(0, suolo - 46 - sy)
        pm = corpo.astype(np.float32) / 255.; pm[..., :3] *= pm[..., 3:4]; c = cv2.remap(pm, sx, sy, cv2.INTER_CUBIC, borderValue=0); c = np.clip(c, 0, 1)
        g, (A1, K1, C1) = gamba(im, m, ossa, ang3, M, T); g[..., :3] /= 255.; r = np.clip(sopra(c, g), 0, 1); a = r[..., 3]; u = np.zeros(T + (4,), np.uint8); u[..., :3] = np.clip(r[..., :3] / np.maximum(a, 1e-3)[..., None] * 255, 0, 255); u[..., 3] = a * 255
        n, lb, st, _ = cv2.connectedComponentsWithStats((u[..., 3] > 8).astype(np.uint8))
        for i in range(1, n):
            if st[i][4] < 40: u[lb == i, 3] = 0              # polvere
        y, x = np.where(u[..., 3] > 14); y0, x0 = y.min(), x.min(); u = u[y0:y.max() + 1, x0:x.max() + 1]
        solo = np.clip(c[..., 3] * 255, 0, 255).astype(np.uint8)[y0:, x0:][:u.shape[0], :u.shape[1]]; px, py = FU.piedi(np.dstack([u[..., :3], solo]))
        centro = P[2] + MX - x0; punta = x.max() - x0; asse = .5 * px + .5 * centro if nome == 'k' else .3 * px + .7 * centro
        FU.salva(u, f + '-' + nome); DATI['forme'][f]['p'][nome] = [u.shape[1], u.shape[0], round(asse), py]; fuori[nome] = (u, punta - asse)
    print(f, {k: (v[0].shape[1], v[0].shape[0], round(v[1])) for k, v in fuori.items()}); return fuori
t = open(J, encoding='utf-8').read(); DATI = json.loads(t[t.index('= ') + 2:t.rindex(';')])
if __name__ == '__main__':
    for f in (sys.argv[1].split(',') if len(sys.argv) > 1 else G): fai(f)
    open(J, 'w', encoding='utf-8').write(t[:t.index('= ') + 2] + json.dumps(DATI, separators=(',', ':')) + ';\n')
