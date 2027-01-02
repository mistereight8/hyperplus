# Modo Dotrina (per bambini): nomi e frasi da cambiare stanno in bimbi.txt. I file del gioco restano quelli di Ostaria; quelli che cambiano si riscrivono in Resources/nfc/bimbi/,
# e hyper-host.html carica gli uni o gli altri. Va rilanciato ogni volta che si tocca un file del gioco (se e' vecchio se ne accorge tools/nfc/prove/dotrina.cjs).
#   python3 bimbi.py     si ferma se una voce di bimbi.txt non serve piu' o se resta una parola vietata
import atexit, json, os, re, shutil, sys, tempfile
Q = os.path.dirname(os.path.abspath(__file__)); VERA = os.path.realpath(Q + '/../../../Resources/nfc'); R = tempfile.mkdtemp(); atexit.register(shutil.rmtree, R, True); ESCLUSI = ('voci.js', 'voci-super.js', 'voci-bimbi.js', 'voci-super-bimbi.js', 'voci-mosse.js', 'voci-cronista.js', 'carattere.js')
shutil.copytree(VERA + '/personaggi', R + '/personaggi', ignore=shutil.ignore_patterns('*.png', '*.jpg'))
for f in os.listdir(VERA):
    if f.endswith(('.js', '.html')) and f not in ESCLUSI: shutil.copy(VERA + '/' + f, R)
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
            if q and not SALVE.search(p) and not (f.endswith('hyper-host.html') and q.group(0).lower() == 'ostaria'): male.append(os.path.relpath(f, R) + ': [' + q.group(0) + '] ' + p[:110])
if male: sys.exit('parole da togliere:\n  ' + '\n  '.join(sorted(set(male))))
# quello che cambia va in bimbi/; le frasi di hyper-host.html, che e' la pagina stessa, diventano una tabella
U = VERA + '/bimbi'; shutil.rmtree(U, True); os.makedirs(U); cambiati = []
for f in sorted(os.listdir(R)):
    if f.endswith('.js'):
        t = open(R + '/' + f, encoding='utf-8').read()
        if t != open(VERA + '/' + f, encoding='utf-8').read(): cambiati.append(f); open(U + '/' + f, 'w', encoding='utf-8').write(t)
pagina = open(VERA + '/hyper-host.html', encoding='utf-8').read()
frasi = {k: v for k, v in via.items() if k in pagina}
open(U + '/elenco.js', 'w', encoding='utf-8').write('/* Modo Dotrina: i file che qui hanno una versione loro, e le frasi da cambiare nella pagina (scritto da tools/nfc/solo/bimbi.py). */\nwindow.NFC_BIMBI = ' + json.dumps(cambiati) + ';\nwindow.NFC_BIMBI_FRASI = ' + json.dumps(frasi, ensure_ascii=False) + ';\n/* super che tacciono anche se la scritta e\' rimasta quella */\nwindow.NFC_ZITTI = [];\n')
print('Dotrina: %d voci cambiate, %d file, nessuna parola vietata' % (len(via), len(cambiati)))
