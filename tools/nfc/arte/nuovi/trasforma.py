# Le trasformazioni dei due cyborg: 24 figure ciascuna (6 x 4) in un solo JPEG, sopra i colori e sotto la maschera, dentro a hyper-macchina.js.
# Parte da magnificator-trasforma.png e amplificator-trasforma.png (disegni di Giulio, fuori dal repository) e da ../macchina.src.js
import cv2,numpy as np,base64,os,json,sys
from scipy import ndimage as nd
Q=os.path.dirname(os.path.abspath(__file__))+'/';K=2;W,H=280,248
# targhetta dell'amplificatore, figura per figura (angoli interni, da in alto a sinistra in senso orario). C'era una marca vera: diventa SILE CITY,
# scritta a specchio perche' nel gioco la figura e' girata verso chi gioca
TARGHE=[[(128,61),(209,59),(209,74),(128,76)],[(128,61),(209,59),(209,74),(128,76)],[(130,61),(209,59),(209,72.5),(130,75)],[(129,60),(207,58),(207,72.5),(129,75)],[(129,55),(205,53),(205,66.5),(129,68.5)],[(127,50),(203,47),(203,59.5),(127,62)],
[(131.5,43.5),(204,41),(204,54),(131.5,56)],[(133,46),(203,45),(203,55.5),(133,56.5)],[(138,47),(204,46),(204,56.5),(138,57.5)],[(139,45.5),(200,44),(200,56.5),(139,58)],[(138.5,45.5),(198,45),(198,57),(138.5,57.5)],[(138.5,45.5),(196.5,45),(196.5,57),(138.5,57.5)],
[(137.5,44.5),(195.5,44.5),(195.5,55),(137.5,55)],[(141.5,41),(197,42.5),(197,52),(141.5,51)],[(141.5,40),(195.5,41.5),(195.5,50),(141.5,49.5)],[(142,32.3),(193.5,34.1),(193.5,45),(142,43)],
[(149,29),(192,32),(191.5,41.5),(149,38.5)],[(155.5,28.5),(188.5,32.2),(188.5,38.7),(155.5,35.5)],[(155.3,28.5),(188.3,32.2),(188.3,38.5),(155.3,35.4)],[(158,29.2),(189,32.2),(189,38.5),(158,36)],[(156.5,29),(189.8,31.8),(189.8,38.2),(156.5,35.8)],[(157.5,29.2),(188.8,31.8),(188.8,38.5),(157.5,36)],[(161.5,28),(192,30.8),(192,37.5),(161.5,34.8)],[(161.5,27.8),(191.5,31),(191.5,37),(161.5,34.8)]]
def foglio(nome,targhe=None):
    global fogli
    a=cv2.imread(Q+nome,-1)
    if targhe:
        from amplificator import targa
        for n,q in enumerate(targhe):
            r,c=divmod(n,6);z=[(x+c*256+.5,y+r*256+.5) for x,y in q];targa(a,[z[1],z[0],z[3],z[2]])          # angoli scambiati = scritta a specchio
    return fai(a)
def fai(a):
    al=np.clip((a[...,3].astype(np.float32)-46)/200,0,1);col=a[...,:3].astype(np.float32)
    fogli=[];note=[]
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
    v=(C*(A[...,None]/255.)+np.array([120,150,120])*(1-A[...,None]/255.)).astype(np.uint8);cv2.imwrite('/tmp/mag/tr.jpg',cv2.resize(v,None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA))
    return 'data:image/jpeg;base64,'+base64.b64encode(b).decode()
if __name__=='__main__':
    s=open(Q+'../macchina.src.js').read().replace('/*CELLA*/',json.dumps([W*K,H*K])).replace('/*IMG64*/',foglio('magnificator-trasforma.png')).replace('/*IMG65*/',foglio('amplificator-trasforma.png',TARGHE))
    open(Q+'../../../../Resources/nfc/hyper-macchina.js','w').write(s)
