#!/usr/bin/env python3
# leggeri.py CARTELLA_NFC [--scrivi] : ricomprime SENZA PERDITA jpg (tabelle Huffman ottimizzate/progressivo) e png (oxipng, stessa resa a pixel).
# Senza --scrivi misura soltanto. Ogni file riscritto e' ricontrollato pixel per pixel; se differisce o non cala, resta com'era. Rilanciabile.
import sys,os,io,subprocess
from collections import defaultdict
import numpy as np
from PIL import Image
import mozjpeg_lossless_optimization as mz, oxipng
R=sys.argv[1].rstrip('/')+'/';W='--scrivi' in sys.argv
def px(b,jpg):
    i=Image.open(io.BytesIO(b));a=np.asarray(i.convert('RGB' if jpg else 'RGBA'))
    if jpg:return a.tobytes()
    return a.tobytes()
S=defaultdict(lambda:[0,0,0]);no=0
for d,_,F in sorted(os.walk(R)):
    for f in sorted(F):
        e=f[-4:]
        if e not in('.jpg','.png'):continue
        if e=='.jpg' and os.path.join(d,f)[len(R):].split('/')[0]!='nuovi':continue   # il progressivo chiede piu' memoria mentre si apre: mai sui fogli grandi (boss, arene)
        p=os.path.join(d,f);b=open(p,'rb').read();k=(p[len(R):].split('/')[0],e)
        if e=='.jpg':
            m=mz.optimize(b)                                   # progressivo, scansioni scelte da mozjpeg
        else:
            m=oxipng.optimize_from_memory(b,level=4,strip=oxipng.StripChunks.safe())
        if len(m)<len(b)-16 and px(m,e=='.jpg')==px(b,e=='.jpg'):
            if W:
                with open(p+'.tmp','wb') as o:o.write(m)
                os.replace(p+'.tmp',p)
        else:
            no+=len(m)<len(b)-16;m=b
        s=S[k];s[0]+=1;s[1]+=len(b);s[2]+=len(m)
t=[0,0]
for k,s in sorted(S.items()):print(*k,s[0],'file',round(s[1]/1e6,2),'->',round(s[2]/1e6,2),'MB  -%.1f%%'%(100-100*s[2]/s[1]));t[0]+=s[1];t[1]+=s[2]
print('TOTALE %.2f -> %.2f MB'%(t[0]/1e6,t[1]/1e6),'| scartati perche\' diversi:',no)
