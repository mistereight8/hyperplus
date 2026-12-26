# python3 prepara-gioco.py [cartella del gioco] [cartella di lavoro]: collega il gioco e ne cambia solo la copia (senza barre e cartelli). L'originale non si tocca.
import sys,os,glob,shutil
D=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else '/tmp/pg'); O='/home/claude/intro/'+(sys.argv[2] if len(sys.argv)>2 else 'gioco')
if os.path.isdir(O): shutil.rmtree(O)
os.makedirs(O)
for f in glob.glob(D+'/*'): os.symlink(f,O+'/'+os.path.basename(f))
def cambia(n,L):
    s=open(D+'/'+n).read()
    for a,b in L:
        assert s.count(a)==1,(n,a[:70],s.count(a)); s=s.replace(a,b)
    if os.path.lexists(O+'/'+n): os.remove(O+'/'+n)
    open(O+'/'+n,'w').write(s)
cambia('regia.js',[
 ('    hud(c, s);\n    if (R.misura) R.misura("barre", c);','    if (!N.film) hud(c, s);\n    if (R.misura) R.misura("barre", c);'),
 ('    if (s.lancio) {\n      const l = s.lancio, Y','    if (s.lancio && !N.film) {\n      const l = s.lancio, Y'),
 ('    if (N.pubblico) N.pubblico.voci(c, s);\n    scritte(c, s);','    if (N.pubblico && !N.film) N.pubblico.voci(c, s);\n    if (!N.film) scritte(c, s);'),
 ('    if (cine) {\n      // bande','    if (cine && !N.film) {\n      // bande'),
 ('  R.disegna = function (canvas, s) {','  R.aggiorna = aggiorna;\n  R.disegna = function (canvas, s) {')])
cambia('motore.js',[('TREGUA = 25','TREGUA = 3')])   # nel filmato non ci si libera: si va dritti al lancio
s=open(D+'/hyper-sfascia.js').read(); i=s.index('if (!vita) scritta(c, "SFASSÀ!"'); j=s.index('; else',i); vecchia=s[i:j+6]
cambia('hyper-sfascia.js',[
 ('if (e >= 6 && e < 92) { var q2 = cl((e - 6) / 8); c.globalAlpha = q2 * (1 - cl((e - 80) / 12));','if (e >= 6 && e < 74) { var q2 = cl((e - 6) / 8); c.globalAlpha = q2 * (1 - cl((e - 62) / 10));'),
 (vecchia,'if (!vita) { c.save(); c.translate(300, 95); scritta(c, "SFASSÀ!", 262, 235, "#ff5a26", 1 + 1.3 * Math.pow(1 - q2, 3)); c.restore(); } else'),
 ('if (e >= 100) {','if (e >= 9999) {'),
 ('var f = 1 - cl((e - 120) / 50);','var f = 1 - 0.8 * cl((e - 74) / 26);')])
h=open(D+'/prova-sincronia.html').read(); h=h[:h.index('<script>const log')].replace('<h1>Nutria Fight Club • 60 Hz</h1><pre id="log"></pre>','').replace('<script src="dati.js">','<body><script src="dati.js">')
q=''.join('<script src="%s"></script>'%f for f in('sfonda.js','hyper-sfascia.js') if '"%s"'%f not in h)
open(O+'/film.html','w').write(h+q+''.join('<script src="../%s"></script>'%f for f in('film.js','riprese.js','film2.js')))
print('pronto',O,'da',D)
