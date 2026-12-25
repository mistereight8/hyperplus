from su import *
import os,glob,sys
from scipy import ndimage as nd
N='/home/claude/hyperplus/Resources/nfc/'; F='/home/claude/alta/x4/'
def pieno(rgba):   # il colore si allarga sotto il bordo trasparente, cosi' il contorno non si sporca
    a=rgba[...,3]>200
    if a.all() or not a.any(): return rgba[...,:3]
    i=nd.distance_transform_edt(~a,return_distances=False,return_indices=True); return rgba[...,:3][tuple(i)]
def fai(m,p):
    o=F+os.path.relpath(p,N).rsplit('.',1)[0]+'.png'
    if os.path.exists(o): return
    os.makedirs(os.path.dirname(o),exist_ok=True); im=Image.open(p); t=time.time()
    if p.endswith('.jpg'): r=Image.fromarray(ingrandisci(m,np.array(im.convert('RGB'))))
    else:
        a=np.array(im.convert('RGBA')); c=ingrandisci(m,pieno(a)); al=Image.fromarray(a[...,3]).resize((a.shape[1]*4,a.shape[0]*4),Image.LANCZOS)
        al=np.array(al).astype(np.float32); al=((al-128)*2.2+128).clip(0,255).astype(np.uint8)  # bordo netto ma morbido
        r=Image.fromarray(np.dstack([c,al]))
    r.save(o,compress_level=1); print(os.path.relpath(p,N),round(time.time()-t,1),flush=True)
if sys.argv[1]=='arene':
    m=carica('realesr-general-x4v3.pth')
    for p in sorted(glob.glob(N+'scene/*/arena.jpg'))+sorted(glob.glob(N+'scene/*/sfondo.jpg')): 
        if Image.open(p).size[0]<1700: fai(m,p)
else:
    m=carica('RealESRGAN_x4plus.pth')
    for p in sorted(glob.glob(N+'personaggi/*/parti/posa.png'))+sorted(glob.glob(N+'personaggi/*/ritratto.png')): fai(m,p)
print('FINITO',sys.argv[1])
