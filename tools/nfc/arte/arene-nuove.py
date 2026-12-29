"""Arene c48-c92 dai disegni di ChatGPT (1672x941, li ha Giulio: qui non ci sono): taglio, 1760 px, anteprima, scena.json, colori per regia.js.
python3 arene-nuove.py CARTELLA_DISEGNI   (nomi: c48.png ... c92.png; si fanno solo quelle che ci sono)"""
import sys, json, os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../Resources/nfc/scene/')
# nome, righe tolte sopra e sotto (il pavimento deve cominciare sopra al pubblico, riga 0,77)
A = {'c48': ('Forno sul Sile', 30, 0), 'c49': ('Studio lavato di fresco', 30, 0), 'c50': ('Sagrato dei piccioni', 4, 22), 'c51': ('Buco in piazza', 0, 34),
     'c55': ('Buranelli al tramonto', 30, 0), 'c56': ('San Tomaso al tramonto', 6, 0), 'c57': ('Riviera sul Sile', 24, 0), 'c58': ('Parma Retail', 34, 0), 'c59': ('Duomo di Treviso', 6, 0), 'c60': ("Centro Canova", 30, 0), 'c61': ('Villa Margherita', 24, 0), 'c70': ('Zen garden', 0, 24), 'c71': ('Piazza Pola', 24, 0), 'c72': ('Piazza delle Istituzioni', 24, 0), 'c73': ('Porta Santi Quaranta', 24, 0), 'c74': ('Piazza Università', 24, 0), 'c75': ('Loggia dei Cavalieri', 24, 0), 'c76': ('Buranelli', 24, 0), 'c77': ('Villaggio Gescal', 24, 0), 'c78': ('Piazza Santa Maria Maggiore', 24, 0), 'c79': ('Piazza San Leonardo', 24, 0), 'c80': ("Ospedale Ca' Foncello", 24, 0), 'c81': ('Via Ronchese', 24, 0), 'c82': ('Chiostro San Francesco', 24, 0), 'c83': ("Via Pisa", 24, 0), 'c84': ("Piazza Martiri di Belfiore", 24, 0), 'c85': ("Stazione corriere", 24, 0), 'c86': ("Piazza Santa Maria dei Battuti", 24, 0), 'c87': ("Castello Romano", 36, 0), 'c88': ("Il Gazzettino", 6, 18), 'c89': ("Piazza Vittoria", 24, 0), 'c90': ("Osteria Tocai", 24, 0), 'c91': ("Torrefazione", 24, 0), 'c92': ("Sala Valvole", 24, 0), 'c62': ("Piazza Borsa", 24, 0), 'c63': ("Piazza Rinaldi", 24, 0), 'c64': ("Giardinetti Sant'Andrea", 24, 0), 'c65': ("Piazza San Vito", 24, 0), 'c66': ("Via Roma", 24, 0), 'c67': ("Stazione di Treviso", 24, 0), 'c68': ("Le mura", 24, 0), 'c69': ("Pescheria", 24, 0),
     'c94': ('Santa Cristina', 0, 0),
     'c52': ('Ufficio del Piano', 34, 0), 'c53': ("Prato dietro l'ufficio", 34, 0), 'c54': ('Sala delle mappe', 30, 0)}
PIEGA = {'c94': (752, 742)}       # il campanile arriva al bordo: niente taglio sopra, la chiesa si abbassa un filo e il pavimento sale (riga del disegno -> riga su 965)
for k, (nome, su, giu) in A.items():
    if not os.path.exists('%s/%s.png' % (sys.argv[1], k)): continue
    im = Image.open('%s/%s.png' % (sys.argv[1], k)).convert('RGB'); w, h = im.size
    im = im.crop((0, su, w, h - giu)); o = im.resize((1760, round(im.height * 1760 / w)), Image.LANCZOS)
    if k in PIEGA:
        y0, y1 = PIEGA[k]; o = Image.new('RGB', (1760, 965)); o.paste(im.resize((1760, y1), Image.LANCZOS, (0, 0, w, y0)), (0, 0)); o.paste(im.resize((1760, 965 - y1), Image.LANCZOS, (0, y0, w, im.height)), (0, y1)); im = o; w = 1760
    os.makedirs(R + k, exist_ok=True)
    o.save(R + k + '/arena.jpg', quality=82, optimize=True, progressive=True, subsampling=2)
    a = im.resize((276, round(276 * im.height / w)), Image.LANCZOS); a = a.crop((0, 0, 276, min(155, a.height))).resize((276, 155), Image.LANCZOS); a.save(R + k + '/anteprima.jpg', quality=85, optimize=True)
    json.dump({'id': k, 'nome': nome, 'anteprima': 'anteprima.jpg', 'immagine': 'arena.jpg'}, open(R + k + '/scena.json', 'w'), indent=2, ensure_ascii=False)
    q = np.asarray(o, np.float32); n = len(q); m = lambda z: '%02x%02x%02x' % tuple(int(v) for v in z.reshape(-1, 3).mean(0))
    print('    "%s":["%s","%s",%.2f],' % (k, m(q[:int(n * .72)]), m(q[int(n * .76):int(n * .95)]), (q[:int(n * .8)].mean((0, 1)) @ [.3, .59, .11]) / 255), o.size, os.path.getsize(R + k + '/arena.jpg'), os.path.getsize(R + k + '/anteprima.jpg'))
