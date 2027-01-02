#!/usr/bin/env python3
"""La voce di Nonno Ben: l'arbitro che mancava, le super dei nuovi, i nomi dei draghi e tutte le speciali.
   voci_ben.py <cartella delle registrazioni>     (non sta nel repo: ben.txt col testo letto, super/fb802aa8*)     Dopo voci_furia.py e voci_bimbi.py, che riscrivono gli stessi file.
Aggiunge a voci.js, voci-super.js, voci-bimbi.js e voci-super-bimbi.js, e scrive voci-mosse.js: quello che c'e' scritto a schermo -> mp3. Solo Ostaria."""
import base64, glob, json, os, re, subprocess, sys
import voci, voci_bimbi as B
S = sys.argv[1] + '/'; t = open(S + 'ben.txt', encoding='utf-8').read().strip().split(' [pausa] '); x = voci.carica(glob.glob(S + 'super/fb802aa8*')[0])
taglio = dict(zip(t, B.allinea(x, t))); p = lambda s: re.sub(r'[!?.]$', '', s); chi = {p(k): v for k, v in taglio.items()}; fatti = {}
def mp3(s, kb='56k'):
    k = (p(s), kb)
    if k not in fatti: fatti[k] = base64.b64encode(voci.fai(x, *chi[p(s)], kb=kb)).decode()
    return fatti[k]
N = json.loads(subprocess.run(['node', '-e', 'const {N}=require("./prove/lib.cjs"),o={};N.personaggi.map(p=>p.id).concat(N.furia.mutazioni).forEach(i=>{const d=N.dati[i];o[i]={n:d.nome,m:d.mosse.map(m=>m.nome),f:N.furia.FF[i]?d.frasi:[]}});console.log(JSON.stringify(o))'], cwd=os.path.dirname(os.path.abspath(__file__)), capture_output=True, check=True, text=True).stdout)
def leggi(f, var): s = open(voci.NFC + '/' + f, encoding='utf-8').read(); m = re.search(r'window\.' + var + r' = (\{.*?\});', s, re.S); return s, m, json.loads(m.group(1))
def riscrivi(f, var, d, uno=False):
    s, m, _ = leggi(f, var); o = sorted(d, key=lambda i: (len(i), i))
    c = json.dumps({i: d[i] for i in o}, ensure_ascii=False) if uno else '{\n' + ',\n'.join('%s:%s' % (json.dumps(i), json.dumps(d[i], ensure_ascii=False)) for i in o) + '\n}'
    open(voci.NFC + '/' + f, 'w', encoding='utf-8').write(s[:m.start(1)] + c + s[m.end(1):])
draghi = [i for i in N if re.match(r'nfc22[89][b-g]$', i) and N[i]['n'] != 'Il Drago del Brolo']
ARBITRO = ('round1 round2 roundf spareggio tempo pari contro parata grazia perso muro1 muro2 muro3 muro4 muro5 muro6 muro7 muro8 muro9 muro10 ancora c5 c4 c3 c2 c1 sfidante steghe rifiutata pronti cata0 cata1 cata2 furia torneo torneodei '
    'bestiario finale boss continua finezogo record campione paroncieo paronstaea plotter machineta sfassatuto sbloccato ultimo varda').split()
ALTRE = {'cata4': 'El Brolo!', 'chiuso4': 'El Cavaliere te speta!', 'brolo': 'Se ga verto el Brolo!', 'brolotui': 'Cavaliere e Drago xe tui!', 'codice': 'Códice giusto!', 'nocodice': 'Códice sbaglià!', 'tutoverto': 'Xe tuto verto!', 'superpronta': 'La super xe pronta!', 'tutido': 'Tuti do par tera!', 'fia': 'Soeo un fià de vita!'}
# Gianluigi dice i nomi dappertutto, e in Dotrina anche super e annunci (gianluigi-brolo.txt, super/acd2f5be*)
gt = open(S + 'gianluigi-brolo.txt', encoding='utf-8').read().strip().split(' [pausa] '); gx = voci.carica(glob.glob(S + 'super/acd2f5be*')[0]); G = {p(s): base64.b64encode(voci.fai(gx, *q)).decode() for s, q in zip(gt, B.allinea(gx, gt))}
# la nonna (voce Tosca): salame, ciabatta, porco
nx = voci.carica(glob.glob(S + 'super/fb7eee3f*')[0]); NONNA = [base64.b64encode(voci.fai(nx, a * 441, b * 441)).decode() for a, b in B.pezzi(nx, 25)]
if __name__ == '__main__':
    for f, di in (('voci.js', None), ('voci-bimbi.js', 'NFC_VOCI_DI')):
        v = leggi(f, 'NFC_VOCI')[2]; v.update({i: G[p(N[i]['n'])] for i in draghi}); riscrivi(f, 'NFC_VOCI', v)
        if di: d = leggi(f, di)[2]; d.update({i: N[i]['n'] for i in draghi}); riscrivi(f, di, d, True)
    for f in ('voci-super.js', 'voci-super-bimbi.js'):
        g = leggi(f, 'NFC_GRIDA')[2]
        for i in N:
            if (i not in g or i[:6] in ('nfc228', 'nfc229')) and p(N[i]['m'][4]) in chi: g[i] = [N[i]['m'][4], G[p(N[i]['m'][4])] if f != 'voci-super.js' and p(N[i]['m'][4]) in G else mp3(N[i]['m'][4])]
        if f == 'voci-super.js':
            if len(ARBITRO) != 51: sys.exit('chiavi dell\'arbitro')
            g.update({k: ['', mp3(s)] for k, s in zip(ARBITRO, t)}); g.update({k: ['', mp3(s)] for k, s in ALTRE.items()})
        else: g.update({k: ['', G[p(s)]] for k, s in ALTRE.items()})
        g.update({'nonna%d' % k: ['', NONNA[k]] for k in ((0, 1, 2) if f == 'voci-super.js' else (0, 1))})      # in Dotrina tira un porselo: la voce direbbe un'altra parola
        riscrivi(f, 'NFC_GRIDA', g); print(f, len(g), 'grida')
    m = {s: mp3(s, '40k') for i in N for s in N[i]['m'][2:4] + N[i]['f'] if p(s) in chi}; F = voci.NFC + '/voci-mosse.js'
    open(F, 'w', encoding='utf-8').write('/* Nutria Fight Club - le speciali e le frasi degli Dei dette a voce: quello che si legge a schermo -> mp3 (scritto da tools/nfc/voci_ben.py). Solo Ostaria. */\nwindow.NFC_MOSSE = {\n' + ',\n'.join('%s:"%s"' % (json.dumps(k, ensure_ascii=False), m[k]) for k in sorted(m)) + '\n};\n')
    print('mosse e frasi', len(m), os.path.getsize(F) // 1024, 'KB; mute:', [s for i in N for s in N[i]['m'][2:4] if s not in m][:5])
