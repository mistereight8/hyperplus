# Versione per bambini dell'installabile da solo: cambia nomi e frasi nella copia del gioco dentro l'app, mai nei file di Hyper+.
#   python3 bimbi.py <cartella nfc copiata>     si ferma se una voce di bimbi.txt non serve piu' o se resta una parola vietata
import json, os, re, sys
R, Q = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
if os.path.realpath(R) == os.path.realpath(Q + '/../../../Resources/nfc'): sys.exit('questa e\' la cartella di Hyper+, non una copia')
nomi = {}; chi = {}
for d in os.listdir(R + '/personaggi'):
    f = R + '/personaggi/' + d + '/personaggio.json'
    if os.path.exists(f): o = json.load(open(f, encoding='utf-8')); nomi[d] = o['nome']; chi[o['id']] = d
via = {}
for l in open(Q + '/bimbi.txt', encoding='utf-8'):
    l = l.rstrip('\n')
    if not l.strip() or l[0] == '#': continue
    if ' => ' in l: a, b = l.split(' => ')
    else: i, b = l.split(' = '); a = nomi[i]
    if via.get(a, b) != b: sys.exit('doppio: ' + a)
    via[a] = b
# chi aveva un nome suo deve tenerlo (due nomi uguali = stesso personaggio con un altro costume), e solo i Dei diventano Imperatori
dopo = {i: via.get(n, n) for i, n in nomi.items()}
for i in nomi:
    if nomi[i].startswith('Dio ') != dopo[i].startswith('Imperat'): sys.exit('pagina sbagliata: ' + dopo[i])
    for k in nomi:
        if (nomi[i] == nomi[k]) != (dopo[i] == dopo[k]): sys.exit('nome ripetuto: ' + dopo[i])
rx = re.compile('|'.join(re.escape(k) for k in sorted(via, key=len, reverse=True))); usati = set()
def cambia(m): usati.add(m.group(0)); return via[m.group(0)]
file = [os.path.join(p, f) for p, _, l in os.walk(R) for f in l if f.endswith(('.js', '.json', '.html'))]
for f in file:
    s = open(f, encoding='utf-8').read(); t = rx.sub(cambia, s)
    if t != s: open(f, 'w', encoding='utf-8').write(t)
# le voci dicono i nomi di Hyper+: qui restano solo quelle di chi non ha cambiato nome
if os.path.exists(R + '/voci.js'):
    s = open(R + '/voci.js', encoding='utf-8').read(); m = re.search(r'= (\{.*\});', s, re.S)
    v = {i: b for i, b in json.loads(m.group(1)).items() if dopo[chi[i]] == nomi[chi[i]]}
    open(R + '/voci.js', 'w', encoding='utf-8').write(s[:m.start(1)] + json.dumps(v, separators=(',\n', ':')) + s[m.end(1):])
inutili = [k for k in via if k not in usati]
if inutili: sys.exit('voci che non trovano niente:\n  ' + '\n  '.join(inutili))
# controllo finale sulle frasi (le stringhe con uno spazio o una maiuscola; i commenti non contano)
VIETATE = re.compile(r"\b(dio|dìo|dèi|merd\w*|mona|mone|casso|càsso|cazz\w*|cul[oi]?|cueo|leca\s?c\w*l|cojon\w*|cagà?\w{0,3}|cagae|piss[aà]r?|sboro|sborr\w*|troia|putt?an\w*|porc[oa]|porco\w*|porcada|boia|boja|ostia|bastard\w*|maroni|rincojon\w*|vac+a|to mare|to sorea|to morti|bestem\w*|madon\w*|cancaro|beco mi|tette|sfiga|imbria\w*|suca|grap+a|graspa|spriss|vin|vino|ostaria|mal(e|a)?di[cs]\w*|copo|coparte|copar|osteria|prosecco|bira|testamento|orassion)\b", re.I)
SALVE = re.compile(r"tuto el dì|Vin(ce|ci|se)")
male = []
for f in file:
    s = open(f, encoding='utf-8').read()
    if f.endswith('.js') or f.endswith('.html'): s = re.sub(r'/\*.*?\*/', '', re.sub(r'(?m)(^|[\s;{},)])//.*$', r'\1', s), flags=re.S)
    for m in re.finditer(r'"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`|\'((?:[^\'\\\n]|\\.)*)\'', s):
        t = next(x for x in m.groups() if x is not None)
        if len(t) > 6000 or not re.search(r'[A-ZÀ-Ù]|[a-zà-ù] [a-zà-ù]', t) or re.search(r'=>|\)\s*[;{]|\bs\.dio', t): continue
        for p in re.split(r'[|\n]', t):
            q = VIETATE.search(p)
            if q and not SALVE.search(p): male.append(os.path.relpath(f, R) + ': [' + q.group(0) + '] ' + p[:110])
if male: sys.exit('parole da togliere:\n  ' + '\n  '.join(sorted(set(male))))
print('versione per bambini: %d voci cambiate, nessuna parola vietata' % len(via))
