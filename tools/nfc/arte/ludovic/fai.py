import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"../nuovi"))
from figura import *
D='/home/claude/hyperplus/Resources/nfc/personaggi/nfc49';os.makedirs(D+'/parti',exist_ok=True)
a=pulita('guardia.png')
# la baguette si raddrizza di 13 gradi (perno in cima al pugno): cosi' tutta la figura sta nel quadro, centrata come le altre
P=np.array([(946,433),(952,434),(962,440),(972,447),(979,451),(990,447.5),(1000,446),(1010,448),(1019,453),(1199,453),(1199,120),(946,120)])
m=np.zeros(a.shape[:2],np.uint8);cv2.fillPoly(m,[np.round(P*16).astype(np.int32)],255,cv2.LINE_AA,4);m=m[...,None]/255.
f=a.astype(np.float32);f[...,:3]*=f[...,3:]/255;su=f*m;mano=f*(1-m)
def sopra(o,x):return x+o*(1-x[...,3:]/255)
def gira(im,g,dx=0,dy=0):
    M=cv2.getRotationMatrix2D((985,450),g,1);M[0,2]+=dx;M[1,2]+=dy;return cv2.warpAffine(im,M,(1200,1500),flags=cv2.INTER_CUBIC)
o=np.zeros_like(f)
for dx,dy in((-3,16),(-1.5,8),(0,0)):o=sopra(o,np.clip(gira(su,13,dx,dy),0,255))
o=sopra(o,mano);al=o[...,3:];a=np.clip(np.where(al>0,np.concatenate([o[...,:3]*255/np.maximum(al,1),al],2),0),0,255).astype(np.uint8)
xs=np.where((a[...,3]>60).any(0))[0];print(xs.min(),xs.max())
K=.47;p=scala(a,K,512,640,508-xs.max()*K,626-1396*K)
def nit(p,s):
    b=p[...,:3].astype(np.float32);g=cv2.GaussianBlur(b,(0,0),.8);p=p.copy();p[...,:3]=np.clip(b+s*(b-g),0,255);return p
p=nit(p,.35);cv2.imwrite(D+'/parti/posa.png',p,[cv2.IMWRITE_PNG_COMPRESSION,9])
r=pulita('ritratto.png');k=min(312/(1055-117),392/(1401-140));cv2.imwrite(D+'/ritratto.png',nit(scala(r,k,324,404,162-586*k,398-1401*k),.35),[cv2.IMWRITE_PNG_COMPRESSION,9])
al=p[...,3]>90
for u in range(140,254,4):
    y=int(u*2.5);x=np.where(al[y])[0]
    if len(x):
        g=np.where(np.diff(x)>3)[0];s=[x[0]]+[v for j in g for v in(x[j],x[j+1])]+[x[-1]];print(u,[round(v*144/512,1) for v in s])
b=np.full((640,512,3),110,np.uint8);m=p[...,3:]/255.;o=(p[...,:3]*m+b*(1-m)).astype(np.uint8);o=cv2.resize(o,None,fx=2.5,fy=2.5,interpolation=cv2.INTER_CUBIC)
for t in range(0,256,16):
    cv2.line(o,(t*5,0),(t*5,1600),(255,255,0) if t%64==0 else (160,160,90),1);cv2.putText(o,str(t),(t*5+2,12),0,.45,(255,255,255),1)
for t in range(0,320,16):
    cv2.line(o,(0,t*5),(1280,t*5),(255,255,0) if t%64==0 else (160,160,90),1);cv2.putText(o,str(t),(2,t*5+14),0,.45,(255,255,255),1)
cv2.imwrite('g.png',o)
