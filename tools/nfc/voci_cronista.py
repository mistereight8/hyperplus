#!/usr/bin/env python3
"""La voce del cronista: le frasi senza nomi, come si leggono a schermo -> mp3.
   voci_cronista.py <cartella delle registrazioni>     (non sta nel repo: cronista.txt le frasi a schermo, super/8694c2ed* la presa, cronista-tagli.json inizio e fine di ognuna in centesimi)
I tagli vengono da un riconoscitore in locale: nel parlato veloce le pause dentro le frasi sono lunghe come quelle fra una e l'altra. Scrive voci-cronista.js."""
import base64, glob, json, os, sys
import voci
S = sys.argv[1] + '/'; t = open(S + 'cronista.txt', encoding='utf-8').read().strip().split(' [pausa] '); x = voci.carica(glob.glob(S + 'super/8694c2ed*')[0]); o = json.load(open(S + 'cronista-tagli.json')); F = voci.NFC + '/voci-cronista.js'
m = {t[i]: base64.b64encode(voci.fai(x, a * 441, b * 441, kb='40k')).decode() for i, (a, b) in enumerate(o)}
# le ultime tre mancano nella presa buona (crediti finiti): vengono dalla prima, stessa voce
y = voci.carica(glob.glob(S + 'super/459ef57e*')[0]); u = json.load(open(S + 'cronista-tagli-ultime.json')); m.update({t[len(o) + i]: base64.b64encode(voci.fai(y, a * 441, b * 441, kb='40k')).decode() for i, (a, b) in enumerate(u)})
open(F, 'w', encoding='utf-8').write('/* Nutria Fight Club - il cronista a voce: la frase che si legge in basso -> mp3 (scritto da tools/nfc/voci_cronista.py). Quelle coi nomi dei lottatori restano scritte. */\nwindow.NFC_CRONACA = {\n' + ',\n'.join('%s:"%s"' % (json.dumps(k, ensure_ascii=False), m[k]) for k in sorted(m)) + '\n};\n')
print(len(m), 'frasi,', os.path.getsize(F) // 1024, 'KB; mute:', [k for k in t if k not in m])
