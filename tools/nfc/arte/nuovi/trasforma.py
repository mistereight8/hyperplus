# La macchina del caffe' che diventa Magnificator S: 24 figure (6 x 4) in un solo JPEG, sopra i colori e sotto la maschera, dentro a hyper-macchina.js.
# Parte da magnificator-trasforma.png (disegno di Giulio, fuori dal repository) e da ../macchina.src.js
import cv2,numpy as np,base64,os,json,sys
Q=os.path.dirname(os.path.abspath(__file__))+'/';K=2;W,H=280,248
a=cv2.imread(Q+'magnificator-trasforma.png',-1);al=np.clip((a[...,3].astype(np.float32)-46)/200,0,1);col=a[...,:3].astype(np.float32)
fogli=[];note=[]
from scipy import ndimage as nd
for r in range(4):
    for c in range(6):
        y0,x0=r*256,c*256;L=6;m=np.zeros((256+0,256+2*L),np.float32);p=np.zeros((256,256+2*L,3),np.float32)
        xa,xb=max(0,x0-L),min(1536,x0+256+L);m[:,xa-x0+L:xb-x0+L]=al[y0:y0+256,xa:xb];p[:,xa-x0+L:xb-x0+L]=col[y0:y0+256,xa:xb]
        l,n=nd.label(m>.3,np.ones((3,3)));s=np.bincount(l.ravel());s[0]=0;k=cv2.dilate((l==s.argmax()).astype(np.uint8),np.ones((5,5)));m*=k
        ys,xs=np.where(m>.5);giu=ys.max();fondo=np.where(m[giu-14:giu+1]>.5)[1];cx=(fondo.min()+fondo.max())/2
        note.append([round(float(cx),1),int(giu),int(xs.min()),int(xs.max()),int(ys.min())])
        # fuori dal contorno si allungano i colori del bordo, cosi' ingrandendo non entra il fondo
        d,i=nd.distance_transform_edt(m<.9,return_indices=True);p=p[i[0],i[1]]
        tx,ty=W/2-cx,H-5-giu;M=np.float32([[K,0,tx*K+(K-1)/2],[0,K,ty*K+(K-1)/2]])
        P=cv2.warpAffine(p,M,(W*K,H*K),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE);P=np.clip(P+.7*(P-cv2.GaussianBlur(P,(0,0),1.6)),0,255)
        A=cv2.warpAffine(m,M,(W*K,H*K),flags=cv2.INTER_CUBIC);A=np.clip((A-.5)*1.7+.5,0,1);A[A<.02]=0
        near=cv2.dilate((A>0).astype(np.uint8),np.ones((9,9)))[...,None];fogli.append((np.where(near>0,P,40).astype(np.uint8),(A*255).astype(np.uint8)))
righe=lambda j:np.vstack([np.hstack([fogli[r*6+c][j] for c in range(6)]) for r in range(4)])
C=righe(0);A=righe(1);cv2.imwrite('/tmp/mag/tr-col.jpg',C)
f=np.vstack([C,cv2.cvtColor(A,cv2.COLOR_GRAY2BGR)]);ok,b=cv2.imencode('.jpg',f,[cv2.IMWRITE_JPEG_QUALITY,84,cv2.IMWRITE_JPEG_OPTIMIZE,1]);print(f.shape,len(b)//1024,'KB');print(note)
s=open(Q+'../macchina.src.js').read().replace('/*IMG*/','data:image/jpeg;base64,'+base64.b64encode(b).decode()).replace('/*CELLA*/',json.dumps([W*K,H*K]))
open(Q+'../../../../Resources/nfc/hyper-macchina.js','w').write(s)
v=(C*(A[...,None]/255.)+np.array([120,150,120])*(1-A[...,None]/255.)).astype(np.uint8);cv2.imwrite('/tmp/mag/tr.jpg',cv2.resize(v,None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA))
