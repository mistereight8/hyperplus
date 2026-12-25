import subprocess,sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
from lista import *
P=190; nomi=sys.argv[2:] or list(L); C=11
def fa(a): n,f=a; o=f'/tmp/ogg/a_{n}_{f}.raw'; subprocess.run(cmd(n,f,P,o),check=True); return n,Image.frombytes('RGBA',(P,P),open(o,'rb').read())
lav=[(n,0) for n in nomi] if len(nomi)>6 else [(n,f) for n in nomi for f in range(L[n][5])]
with ThreadPoolExecutor(2) as e: R=list(e.map(fa,lav))
S=Image.new('RGB',(P*C,(P+14)*-(-len(R)//C)),'#6b7682'); d=ImageDraw.Draw(S)
for i,(n,im) in enumerate(R): x,y=(i%C)*P,(i//C)*(P+14); S.paste(im,(x,y+14),im); d.text((x+3,y+2),n,fill='white')
S.save(sys.argv[1],quality=92)
