# e1-e6 di dio/: parte dai 24 fotogrammi di Giulio (f1, f2, f4 di dio.py), gia' ingranditi quattro volte in /tmp/sr/su (Real-ESRGAN x4plus, girato qui in locale)
# fotogramma di mezzo fra due figure con trasparenza: flusso ottico nei due versi (OpenCV DIS), poi si fondono
import cv2,numpy as np
from PIL import Image
G=np.array((96,100,112),np.float32)
def piano(a):   # rgba -> colori premoltiplicati e alpha
    a=np.asarray(a.convert('RGBA'),np.float32);m=a[...,3:]/255;return a[...,:3]*m,m
def flusso(c0,m0,c1,m1):
    q=[cv2.cvtColor(np.clip(c+(1-m)*G,0,255).astype(np.uint8),cv2.COLOR_RGB2GRAY) for c,m in((c0,m0),(c1,m1))]
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);d.setFinestScale(1);d.setPatchSize(12);d.setPatchStride(4);d.setVariationalRefinementIterations(8)
    f=d.calc(q[0],q[1],None);b=d.calc(q[1],q[0],None);return [cv2.GaussianBlur(x,(0,0),5) for x in(f,b)]
def mezzo(a,b,t,fl=None):
    c0,m0=piano(a);c1,m1=piano(b);f,r=fl or flusso(c0,m0,c1,m1);h,w=f.shape[:2];X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    def sposta(x,v,k):return cv2.remap(x,X+v[...,0]*k,Y+v[...,1]*k,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
    # all'istante t: indietro lungo il flusso
    A=sposta(np.dstack([c0,m0*255]),f,-t);B=sposta(np.dstack([c1,m1*255]),r,-(1-t));o=A*(1-t)+B*t
    al=np.clip(o[...,3:],0,255);rgb=np.where(al>1,o[...,:3]*255/np.maximum(al,1),0);return Image.fromarray(np.dstack([np.clip(rgb,0,255),al]).astype(np.uint8))
# fogli dell'ingresso e del titano: fotogrammi ingranditi, uno di mezzo fra ogni coppia, 24 per file (6 x 4), piedi a 243/256 della cella
import os,sys
D='/home/claude/hyperplus/Resources/nfc/dio/';Q=int(sys.argv[1]) if len(sys.argv)>1 else 576
SR='/tmp/sr/f/';os.makedirs(SR,exist_ok=True)
for n in('f1','f2','f4'):
    for e in('.jpg','.png'):
        if os.path.exists(D+n+e) and not os.path.exists(SR+n+e):os.system('cp %s %s'%(D+n+e,SR))
RIGHE={'f1':[(r*256,256,243) for r in range(4)],'f2':[(r*256,256,243) for r in range(4)],'f4':[(4,256,254),(262,255,253),(518,254,252),(773,244,243)]}
def cella(f,j):
    y,h,piedi=RIGHE[f][j//6];p='/tmp/sr/su/%s-%02d.png'%(f,j)
    if os.path.exists(p):i=Image.open(p)
    else:
        a=Image.open(SR+f+'.jpg').convert('RGB');a.putalpha(Image.open(SR+f+'.png').convert('RGBA').split()[3]);i=a.crop((j%6*256,y,j%6*256+256,y+h))
    k=Q/256;i=i.resize((Q,round(h*k)),Image.LANCZOS);c=Image.new('RGBA',(Q,Q));c.paste(i,(0,round((243-piedi)*k)));return c
def scrivi(nome,l):
    s=Image.new('RGBA',(6*Q,4*Q))
    for i,q in enumerate(l):s.paste(q,(i%6*Q,i//6*Q))
    a=np.asarray(s).copy();m=a[...,3]
    # sotto alla trasparenza i colori si allargano dai bordi: il jpg non sporca il contorno
    pr=a[...,:3].astype(np.float32)*(m[...,None]/255);b=cv2.GaussianBlur(pr,(0,0),7);w=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),7)[...,None];f=np.where(w>.004,b/np.maximum(w,.004),90);x=m[...,None]/255.;v=min(1,1);rgb=np.where(x>.98,a[...,:3],a[...,:3]*x**.3+f*(1-x**.3)) if 0 else np.where(m[...,None]>40,a[...,:3],f)
    Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).save(D+nome+'.jpg',quality=80,optimize=True,progressive=False)
    m=np.asarray(Image.fromarray(m).resize((3*Q,2*Q),Image.LANCZOS))
    q=Image.fromarray(np.round(m/255*31).astype(np.uint8)).copy();q=q.convert('L');q=Image.frombytes('P',q.size,q.tobytes());q.putpalette([255]*96);q.save(D+nome+'.png',transparency=bytes(int(i*255/31+.5) for i in range(32)),bits=5,compress_level=9)
    print(nome,os.path.getsize(D+nome+'.jpg')//1024,os.path.getsize(D+nome+'.png')//1024)
for f,(a,b) in {'f1':('e1','e2'),'f2':('e3','e4'),'f4':('e5','e6')}.items():
    c=[cella(f,j) for j in range(24)];l=[]
    for j in range(24):
        l.append(c[j])
        l.append(mezzo(c[j],c[j+1],.5) if j<23 else c[j])
    scrivi(a,l[:24]);scrivi(b,l[24:])
