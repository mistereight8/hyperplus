"""Mette in cielo.js le sagome appena fatte (cielo.json e fronde.json nella cartella corrente): solo le arene che ci sono dentro, il resto non cambia."""
import json, os, re
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../Resources/nfc/cielo.js'); s = open(f).read()
i, j = s.index('CIELI = {') + 8, s.index('FRONDE = {') + 9
fc = s.index('},\n', i) + 1; ff = s.index('},\n', j) + 1
C = json.loads(s[i:fc]); F = json.loads(s[j:ff]); C.update(json.load(open('cielo.json'))); F.update(json.load(open('fronde.json')))
d = lambda x: json.dumps(x, separators=(',', ':'), ensure_ascii=False)
s = s[:i] + d(C) + s[fc:j] + d(F) + s[ff:]; open(f, 'w').write(s); print(len(C), len(F))
