# "Hyper Studios" al posto dello studio, solo per l'installabile da solo: marchio, apertura (scena.js e gira-volo.cjs con questo logo.png), fondo del titolo finale e copertina.
# I fotogrammi 0-84 si rifanno con quei due, qui si cambia la riga in fondo dal 625 in poi e si monta tutto: poi ffmpeg con l'audio di demo/Sile.mp4.
import cv2,numpy as np,glob,os,shutil,subprocess
S='/tmp/si/%04d.png'; OUT='/tmp/hs/tutti/'; shutil.rmtree(OUT,True); os.makedirs(OUT)
N=723
X0,X1,Y0,Y1=300,980,520,690
logo=cv2.imread('logo.png',-1)[...,3].astype(np.float32)/255
P=lambda n:cv2.imread(S%n).astype(np.float32)
fin=P(700); g=fin.min(2); box=(slice(588,624),slice(430,850)); m0=np.zeros((720,1280),np.uint8); m0[box]=(g[box]>170)*255
ys,xs=np.where(m0>0); l=cv2.connectedComponentsWithStats(m0); keep=[i for i in range(1,l[0]) if l[2][i][4]>25]; m0=np.isin(l[1],keep).astype(np.uint8)*255; ys,xs=np.where(m0>0); print('testo',xs.min(),xs.max(),ys.min(),ys.max())
nucleo=cv2.erode(m0,np.ones((3,3)))>0; via=cv2.GaussianBlur(cv2.dilate(m0,np.ones((9,9))).astype(np.float32)/255,(7,7),0)
bx0,bx1,by0,by1=xs.min()-.5,xs.max()+1.5,ys.min()-.5,ys.max()+1.5
big=cv2.resize(np.pad(logo,((20,20),(20,20))),None,fx=1,fy=1)
w=bx1-bx0;k=w/2377;M=np.float32([[k,0,bx0-20*k],[0,k,(by0+by1)/2-95*k]])
# riduzione pulita: quattro volte piu' grande e poi media
T=cv2.warpAffine(big,np.float32([[k*4,0,(bx0-20*k)*4],[0,k*4,((by0+by1)/2-95*k)*4]]),(1280*4,720*4),flags=cv2.INTER_AREA); T=cv2.resize(T,(1280,720),interpolation=cv2.INTER_AREA)
ombra=cv2.GaussianBlur(np.roll(T,2,0),(9,9),0)*.5
pul=P(624); gp=cv2.cvtColor(pul.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)
masc=np.zeros((720,1280),np.uint8); masc[545:690,300:980]=255; masc[586:626,425:856]=0; masc[540:590,770:980]=0
def rifai(f,quanta):
    gf=cv2.cvtColor(np.clip(f,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)
    W=np.eye(2,3,dtype=np.float32)
    try: _,W=cv2.findTransformECC(gf[Y0:Y1,X0:X1],gp[Y0:Y1,X0:X1],W,cv2.MOTION_AFFINE,(3,120,1e-6),masc[Y0:Y1,X0:X1],5)
    except cv2.error as e: print('ecc',e)
    c=np.array([[1,0,X0],[0,1,Y0],[0,0,1]],float); A=(c@np.vstack([W,[0,0,1]])@np.linalg.inv(c))[:2].astype(np.float32)
    p=cv2.warpAffine(pul,A,(1280,720),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REFLECT)
    r=(slice(624,660),slice(430,850)); p=p*(f[r].mean((0,1))/p[r].mean((0,1)))
    a=via[...,None]; o=f*(1-a)+p*a; s=(ombra*quanta)[...,None]; o*=1-s; t=(T*quanta)[...,None]; return np.clip(o*(1-t)+np.array([243,243,243.])*t,0,255),W
lim=f0=None
base=pul[nucleo].mean(); pieno=fin[nucleo].mean()
for n in range(1,N+1):
    d=OUT+'%04d.png'%n; i=n-1
    if i<56: cv2.imwrite(d,cv2.resize(cv2.imread('fa/%03d.jpg'%i),(1280,720),interpolation=cv2.INTER_AREA)); continue
    if i<85: cv2.imwrite(d,cv2.resize(cv2.imread('vol/%03d.jpg'%i),(1280,720),interpolation=cv2.INTER_AREA)); continue
    if n<625: os.symlink(S%n,d); continue
    f=P(n); q=float(np.clip((f[nucleo].mean()-base)/(pieno-base),0,1)); q=0 if q<.02 else q; o,W=rifai(f,q); cv2.imwrite(d,o.astype(np.uint8))
    if n in(632,634,636,640,700,723): print(n,round(q,2),W.round(3).tolist())
c=cv2.imread('/home/claude/hyperplus/Resources/nfc/demo/copertina.jpg').astype(np.float32); o,W=rifai(c,1.); print('cop',W.round(3).tolist()); cv2.imwrite('copertina.jpg',o.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
