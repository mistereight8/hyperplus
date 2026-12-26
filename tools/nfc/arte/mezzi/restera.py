import cv2,numpy as np,json
from maschera import P
im=cv2.imread('/home/claude/mezzi/nfc/scene/01-restera/arena.jpg').astype(np.float32);H,W=im.shape[:2]
o_=[(1393,312),(1430,319),(1456,336),(1476,362),(1490,390),(1499,420),(1502.4,450),(1502.4,486),(1496,522),(1487,558),(1476,584),(1366,321),(1344,347),(1326,376),(1314,410),(1307,444),(1305.6,470)]
p=np.array(o_);m_=p.mean(0);q=(p-m_)/100;x,y=q.T
c=np.linalg.lstsq(np.c_[x*x,x*y,y*y,x,y],np.ones(len(x)),rcond=None)[0]
A=np.array([[c[0],c[1]/2],[c[1]/2,c[2]]]);ce=-np.linalg.solve(2*A,c[3:]);k=1+ce@A@ce;w,v=np.linalg.eigh(A/k);S0=v@np.diag(w**-.5)@v.T*100;C=ce*100+m_
print('restera',C,S0)
src=open('piatto2.py').read();exec(src[src.index("def laplace"):src.index("# 1) cielo")])
el=lambda d,k:np.array([[*(S0*k@[np.cos(a),np.sin(a)]+C+d)] for a in np.linspace(0,2*np.pi,120)]).round().astype(np.int32)
m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[el((0,0),1.09)],255);cv2.fillPoly(m,[el((60,4),1.13)],255);cv2.fillPoly(m,[el((30,2),1.12)],255)
m[508:]=0;cv2.fillPoly(m,[P('1334,480 1334,459 1352,454 1366,454 1391,460 1391,480')],0);m[440:,:1330]=0
x0,y0,x1,y1=1270,270,1600,540
no=np.zeros((H,W),bool);no[500:]=1
R=np.s_[y0:y1,x0:x1];L=laplace(im[R].copy(),m[R]>0,no[R]&~(m[R]>0))
t=im[300:330,1490:1590]*0;o=im.copy()
o[R]=np.where((m[R]>0)[...,None],L+cv2.GaussianBlur(np.random.default_rng(2).normal(0,1,L.shape[:2]).astype(np.float32),(0,0),1.5)[...,None]*14,o[R])
f=(o*.87+np.array([34,8,14])*.13).clip(0,255).astype(np.uint8)
X0,Y0,X1,Y1=1292,280,1582,470
cv2.imwrite('sR_muro.jpg',f[Y0:Y1,X0:X1],[cv2.IMWRITE_JPEG_QUALITY,85])
a=json.load(open('altri.json'));
# mozzo: il disco, senza il sasso davanti
mz=cv2.ellipse(np.zeros((H*4,W*4),np.uint8),((1392.5*4,477.5*4),(35*4,63*4),0),255,-1);mz=cv2.resize(mz,(W,H),interpolation=cv2.INTER_AREA)/255.
yy,xx=np.mgrid[0:H,0:W];mz=mz*np.where((xx<1389)&(yy>457)|(xx<1393)&(yy>472),0,1)
ys,xs=np.where(mz>.004);bx=[int(xs.min()),int(ys.min()),int(xs.max()-xs.min()+1),int(ys.max()-ys.min()+1)]
z=np.dstack([im*.87+np.array([34,8,14])*.13,mz*255])[bx[1]:bx[1]+bx[3],bx[0]:bx[0]+bx[2]];cv2.imwrite('sR_mozzo.png',z.clip(0,255).astype(np.uint8))
a['01-restera']={'muro':['sR_muro.jpg',[X0,Y0,X1-X0,Y1-Y0]],'mozzo':['sR_mozzo.png',bx]}
json.dump(a,open('altri.json','w'))
cv2.imwrite('m.jpg',cv2.resize(o[260:560,1260:1620].clip(0,255).astype(np.uint8),None,fx=2,fy=2))
