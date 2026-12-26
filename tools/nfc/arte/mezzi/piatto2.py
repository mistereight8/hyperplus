import cv2,numpy as np
from scipy import ndimage as nd
from maschera import P
im=cv2.imread('/home/claude/mezzi/nfc/scene/c1/arena.jpg').astype(np.float32)
s=cv2.imread('p_shift.png').astype(np.float32); m=cv2.imread('mask.png',0)>0
fermo=np.zeros(m.shape,np.uint8)
cv2.fillPoly(fermo,[P("1474,226 1500,200 1759,200 1759,935 1200,935 1230,480 1290,390 1300,340 1318,322 1364,322 1376,300 1396,298 1405,306 1440,330 1474,330")],1)
def laplace(a,buco,bloccati=None,n=4000):
    # riempimento armonico (multigriglia povera): a dove buco=False resta com'e'
    H,W=buco.shape
    if min(H,W)>40:
        p=lambda x:cv2.resize(x,(W//2,H//2),interpolation=cv2.INTER_AREA)
        pes=(~buco).astype(np.float32); 
        if bloccati is not None: pes[bloccati]=0
        w=p(pes); q=p(a*pes[...,None])/np.maximum(w,1e-6)[...,None]
        r=laplace(q,w<.5,None,n)
        up=cv2.resize(r,(W,H),interpolation=cv2.INTER_LINEAR)
    else:
        up=np.zeros_like(a)+a[~buco].mean(0) if (~buco).any() else a
    o=np.where(buco[...,None],up,a)
    if bloccati is not None: o=np.where(bloccati[...,None],up,o); buco=buco|bloccati
    for i in range(60):
        b=cv2.blur(o,(3,3)); o=np.where(buco[...,None],b,o)
    return o
# 1) cielo liscio: sopra la cresta dei monti e delle piante
cielo=np.zeros(m.shape,np.uint8); cv2.fillPoly(cielo,[P("900,0 1420,0 1385,45 1362,82 1340,98 1290,107 1240,107 1150,107 1080,107 1000,104 900,112")],1)
cz=(cielo>0)&m
x0,y0,x1,y1=880,0,1500,640
R=np.s_[y0:y1,x0:x1]
solo=cielo[R]>0
o=s.copy()
a=im[R].copy(); buco=cz[R]|~solo
L=laplace(a,cz[R],~solo)
L+=cv2.GaussianBlur(np.random.default_rng(1).normal(0,1,L.shape[:2]).astype(np.float32),(0,0),1.2)[...,None]*2
o[R]=np.where(cz[R][...,None],L,o[R])
# 2) la differenza di tono al bordo del ritaglio si spalma dentro (solo dal bordo vero, non dalla macchina)
lontano=m&~cz
bordo=nd.binary_dilation(m,iterations=5)&~m&~(fermo>0)
diff=cv2.GaussianBlur((im-s)*bordo[...,None],(0,0),6)/np.maximum(cv2.GaussianBlur(bordo.astype(np.float32),(0,0),6),1e-3)[...,None]
# s fuori maschera e' uguale all'originale: il salto si misura fra le due fasce ai lati del bordo
dentro=nd.binary_erosion(m,iterations=2)&~nd.binary_erosion(m,iterations=9)&~cz
fuori=nd.binary_dilation(m,iterations=8)&~nd.binary_dilation(m,iterations=1)&~(fermo>0)&~(cielo>0)
sf=lambda k:(cv2.GaussianBlur(s*k[...,None].astype(np.float32),(0,0),7),cv2.GaussianBlur(k.astype(np.float32),(0,0),7))
A,wa=sf(fuori);B,wb=sf(dentro)
ok=(wa>.06)&(wb>.06)&m&~cz
d=np.where(ok[...,None],A/np.maximum(wa,1e-3)[...,None]-B/np.maximum(wb,1e-3)[...,None],0)
banda=m&~nd.binary_erosion(m,iterations=2)&ok
D=laplace(np.where(banda[...,None],d,0)[R].astype(np.float32),m[R]&~banda[R],~m[R])
o[R]+=np.where((m&~cz)[R][...,None],np.clip(D,-45,45),0)
o=np.where(m[...,None],np.clip(o,0,255),im)
w=cv2.GaussianBlur(nd.binary_dilation(m,iterations=1).astype(np.float32),(0,0),1.5)[...,None]
cv2.imwrite('piatto.png',o)
cv2.imwrite('m.jpg',o[:660,860:1560])
