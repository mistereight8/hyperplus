import subprocess,base64,io,json
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from lista import *
try: import imagequant; Q=lambda im: imagequant.quantize_pil_image(im,dithering_level=.8,max_colors=256,min_quality=0,max_quality=95)
except Exception: Q=lambda im: im.quantize(256,method=Image.FASTOCTREE)
try: import oxipng; stringi=lambda b: oxipng.optimize_from_memory(b,level=4)
except Exception: stringi=lambda b: b
P=168; W=2016
def fa(a): n,f=a; o=f'/tmp/ogg/f_{n}_{f}.raw'; subprocess.run(cmd(n,f,P,o),check=True); return (n,f),Image.frombytes('RGBA',(P,P),open(o,'rb').read())
lav=[(n,f) for n in L for f in range(L[n][5])]
with ThreadPoolExecutor(2) as e: R=dict(e.map(fa,lav))
# ogni oggetto ritagliato sul massimo ingombro dei suoi fotogrammi; un PNG a 256 colori per oggetto (colori piu' fedeli)
out={}; tot=0
for n in L:
    ims=[R[(n,f)] for f in range(L[n][5])]; bb=[im.getbbox() for im in ims]; b=(min(x[0] for x in bb),min(x[1] for x in bb),max(x[2] for x in bb),max(x[3] for x in bb))
    w,h=b[2]-b[0],b[3]-b[1]; S=Image.new('RGBA',(w*len(ims),h))
    for i,im in enumerate(ims): S.paste(im.crop(b),(i*w,0))
    o=io.BytesIO(); Q(S).save(o,'PNG',optimize=False); d=stringi(o.getvalue()); tot+=len(d)
    k=1/(P/2)*L[n][3]  # pixel -> unita' del modello
    out[n]=[len(ims),w,h,round((b[0]-P/2)*k,3),round((b[1]-P/2)*k,3),round(k,5),base64.b64encode(d).decode()]
out['fumo']=[6,160,160,-1,-1,round(1/80,5),base64.b64encode(stringi(open('/tmp/ogg/fumo.png','rb').read())).decode()]
out['batuffolo']=[8,168,168,-1.12,-1.12,round(1.12/84,5),base64.b64encode(stringi(open('/tmp/ogg/batuffolo.png','rb').read())).decode()]
js="/* Oggetti lanciati e armi: modelli 3D resi in fotogrammi (tools/nfc/oggetti). nome: [fotogrammi, l, h, x0, y0, scala, PNG] */\n(function (N) {\n  \"use strict\";\n  const dati = {\n"+",\n".join(f'    {n}: {json.dumps(v)}' for n,v in out.items())+"\n  };\n"+open('/tmp/ogg/coda.js').read()
open('/tmp/base6/oggetti.js','w').write(js); print('PNG',tot//1024,'KB, js',len(js)//1024,'KB, fotogrammi',len(lav))
