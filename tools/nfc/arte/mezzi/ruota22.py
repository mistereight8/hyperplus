import cv2,numpy as np
from maschera import P
im=cv2.imread('/home/claude/mezzi/nfc/scene/c22/arena.jpg').astype(np.float32);H,W=im.shape[:2]
C=np.array([893.5,372.0]);S0=np.array([[145.6,8.2],[8.2,274.]])   # cerchio esterno -> ellisse del disegno
# anello srotolato sul cerchio: raggio esterno 1 = 276 px
R=276;n=2*R+16;yy,xx=np.mgrid[0:n,0:n].astype(np.float32);u=np.stack([(xx-n/2)/R,(yy-n/2)/R],-1)
p=u@S0.T+C
sr=cv2.remap(im,p[...,0].astype(np.float32),p[...,1].astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite('sr.png',sr.clip(0,255))
sc=lambda c:c*.87+np.array([34,8,14],np.float32)*.13
# ------ anello: mezzo giro buono (150..330 gradi) ripetuto due volte
c0=n/2;r=np.hypot(xx-c0,yy-c0)/R;ang=np.degrees(np.arctan2(yy-c0,xx-c0))%360
Ci=np.array([897.25,384.97]);Si=np.array([[119.6,10.9],[10.9,243.65]])
RI=.835                                                   # raggio interno dell'anello rifatto
def interno(a):                                           # dove cade il bordo interno dipinto, lungo la direzione a
    d=S0@np.stack([np.cos(a),np.sin(a)]);q=np.linalg.solve(Si,d);e=np.linalg.solve(Si,C-Ci)
    A=(q*q).sum(0);B=2*(q*e[:,None]).sum(0);D=e@e-1;return (-B+np.sqrt(B*B-4*A*D))/(2*A)
# i giunti dei raggi, dipinti in prospettiva, si riportano a 45 gradi esatti; il mezzo giro buono si usa due volte
th=(ang-180)%180+180;src=np.interp(th,[180,225,270,315,360],[167.7,219,268,311.7,347.7]);sr_a=np.radians(src).astype(np.float32)
ri=interno(sr_a.ravel()).reshape(sr_a.shape)
rr=1-(1-np.clip(r,.80,1.02))/(1-RI)*(1-ri)
an=cv2.remap(sr,(c0+rr*R*np.cos(sr_a)).astype(np.float32),(c0+rr*R*np.sin(sr_a)).astype(np.float32),cv2.INTER_CUBIC)
al=np.clip((1.0-r)*R/1.1,0,1)*np.clip((r-RI)*R/1.1,0,1)
bo=np.maximum(np.clip(1-np.abs(r-.992)*R/2.2,0,1),np.clip(1-np.abs(r-RI-.006)*R/2.4,0,1))[...,None]*.8
an=an*(1-bo)+np.array([14,20,34])*bo
# metodo leggero: 420 px bastano (nel disegno la ruota e' larga 290)
def salva(nome,c,a,dim=None):
    o=np.dstack([sc(c),a*255]);
    if dim:
        pre=o.copy();pre[...,:3]*=a[...,None];pre=cv2.resize(pre,dim,interpolation=cv2.INTER_AREA);aa=np.maximum(pre[...,3:]/255,1e-3);pre[...,:3]/=aa;o=pre
    o[o[...,3]<1]=0;cv2.imwrite('s22_%s.png'%nome,o.clip(0,255).astype(np.uint8));return o.shape
print(salva('anello',an,al))
# ------ raggio: diritto, dal mozzo (in basso) all'anello (in alto)
q=np.float32([[697,120],[826,120],[948,812],[840,822]])/4+[90,20]
M=cv2.getPerspectiveTransform(np.float32([[0,0],[34,0],[34,176],[0,176]]),q.astype(np.float32))
ra=cv2.warpPerspective(sr,M,(34,176),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
ra[:14]=ra[14:28][::-1]
xa=np.arange(34);bo=np.clip(1-np.minimum(xa,33-xa)/3.,0,1)[None,:,None]*.85
ra=ra*(1-bo)+np.array([12,16,26])*bo
print(salva('raggio',ra,np.ones((176,34))*np.clip(np.minimum(xa+.6,33.6-xa),0,1)))
# ------ mozzo con l'albero, che stanno fermi davanti
def poli(s,ss=8):
    from maschera import P
    p=np.array([[float(v) for v in k.split(',')] for k in s.split()])*ss;a=np.zeros((H*2,W*2),np.uint8)
    cv2.fillPoly(a,[np.round(p/ss*2*16).astype(np.int32)],255,cv2.LINE_AA,4);return cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA)/255.
def ritaglia(nome,c,a):
    ys,xs=np.where(a>.004);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    salva(nome,c[y0:y1,x0:x1],a[y0:y1,x0:x1]);return [int(x0),int(y0),int(x1-x0),int(y1-y0)]
mz=cv2.ellipse(np.zeros((H*4,W*4),np.uint8),((914*4,374.5*4),(56*4,127*4),-3),255,-1);mz=cv2.resize(mz,(W,H),interpolation=cv2.INTER_AREA)/255.
mz=np.maximum(mz,poli("925,345 942,338 983,342 988,350 991,384 989,400 925,400"))
mz=mz*(1-poli("917.5,398 1040,398 1040,480 917.5,480"))
D={}
D['mozzo']=ritaglia('mozzo',im,mz)
json_=__import__('json');json_.dump({'anello':[0,0,n,n],'raggio':[0,0,34,176],**D},open('m22.json','w'));print(D)
