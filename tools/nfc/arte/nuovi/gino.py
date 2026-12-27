# Gino Peafighe (nfc66) e Pié (nfc67) dai disegni. Gino: dall'affondo si ricavano guardia (rosa tenuta su, gambe piu' raccolte), pugno senza rosa (colpo.png) e la rosa col gambo (oggetto a parte, gira sul polso).
from fai import *
K,SX=.48,5
def largo(a,c,L,q,y0,y1):      # stringe le gambe: ognuna si sposta intera di q verso l'asse c, a crescere fra y0 e y1; quello che sta in mezzo si comprime
    h,w=a.shape[:2];X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32));u=np.clip((Y-y0)/(y1-y0),0,1);u=u*u*(3-2*u)*q
    M=c+np.where(np.abs(X-c)<L-u,(X-c)*L/(L-u),(X-c)+np.sign(X-c)*u);return np.clip(cv2.remap(a,M.astype(np.float32),Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT),0,255)
def coda(a,via,x,kx,ky,yy):    # la coda (poligono via, attaccata in x) si stringe
    h,w=a.shape[:2];m=masc(h,w,via);M=np.float32([[kx,0,x-x*kx],[0,ky,yy-yy*ky]]);return a*(1-m),np.clip(cv2.warpAffine(a*m,M,(w,h),flags=cv2.INTER_AREA),0,255)
BR=[(934,262),(916,285),(902,330),(890,375),(878,414),(900,440),(1536,440),(1536,120),(1000,120)]
def corpo():
    a=pre(pulita('gino-affondo.png'));h,w=a.shape[:2];br=a*masc(h,w,BR);b=a*(1-masc(h,w,BR))
    b,t=coda(b,[(0,440),(300,440),(300,640),(284,664),(268,682),(254,702),(240,730),(232,760),(0,760)],300,.5,.8,735)
    b=largo(b,625,190,112,585,790);t=np.roll(t,58,1);return sopra(t,b),br
def guardia():
    b,br=corpo();h,w=b.shape[:2];m=masc(h,w,[(1056+66*np.cos(q),328+66*np.sin(q)) for q in np.linspace(np.pi/2,np.pi*1.5,24)]+[(1090,120),(1536,120),(1536,470),(1090,470)]);M=cv2.getRotationMatrix2D((1040,325),52,1);M[0,2]+=-130;M[1,2]+=28
    # spazio in piu' sopra per la rosa alzata
    p=140;M[1,2]+=p;v=np.clip(cv2.warpAffine(br*m,M,(w,h+p),flags=cv2.INTER_CUBIC),0,255);B=np.zeros((h+p,w,4),np.float32);B[p:]=b;return dis(sopra(v,B))
def pugno():
    b,br=corpo();h,w=b.shape[:2];br=br*(1-masc(h,w,ROSA));br=np.roll(br,-75,1);p=140;B=np.zeros((h+p,w,4),np.float32);B[p:]=sopra(br,b);return dis(B)
ROSA=[(1274,300),(1250,300),(1244,292),(1262,283),(1262,150),(1536,150),(1536,360),(1274,360)]
def rosa():
    a=pre(pulita('gino-affondo.png'));h,w=a.shape[:2];return dis(a*masc(h,w,ROSA))
# Pié: guardia com'e'; col balon in man la seconda posa (colpo.png), scarpe allo stesso posto della guardia, coda un poco piu' raccolta
KP=.465
def pie():return dis(np.pad(pre(pulita('pie-guardia.png')),((0,0),(0,0),(0,0))))
def palegio():
    a=pre(pulita('pie-palegio.png'));b,t=coda(a,[(0,480),(330,480),(330,640),(372,680),(372,760),(330,800),(0,840)],372,.52,.86,725);return dis(sopra(t,b))
def balon():
    a=pre(pulita('pie-palegio.png'));h,w=a.shape[:2];return dis(a*masc(h,w,[(1116+150*np.cos(q),909+137*np.sin(q)) for q in np.linspace(0,6.283,60)]))
if __name__=='__main__':
    if 'pie' in sys.argv:
        fai({'pie':('nfc67',pie,KP,None)},{'pie':lambda:pulita('pie-ritratto.png')});k,tx,ty=T['pie']
        a=palegio();ys=np.where((a[...,3]>60).any(1))[0];b=pulita('pie-guardia.png');g=lambda z,s:np.where((z[-60:-10,:,3]>90).any(0))[0]
        for z in(a,b):print(z.shape,g(z,0)[[0,-1]])
        p=nit(scala(a,KP,512,640,float(sys.argv[2]),626-ys.max()*KP));cv2.imwrite(R+'nfc67/parti/colpo.png',p,[cv2.IMWRITE_PNG_COMPRESSION,9])
    else:
     fai({'gino':('nfc66',guardia,K,SX)},{'gino':lambda:pulita('gino-ritratto.png')})
     k,tx,ty=T['gino'];p=nit(scala(pugno(),K,512,640,tx*2,ty*2));cv2.imwrite(R+'nfc66/parti/colpo.png',p,[cv2.IMWRITE_PNG_COMPRESSION,9])
    n='nfc67' if 'pie' in sys.argv else 'nfc66';o=[]
    for f in(n+'/parti/posa.png',n+'/parti/colpo.png'):q=cv2.imread(R+f,-1).astype(np.float32);m=q[...,3:]/255;o.append(np.clip(np.float32([90,140,60])*(1-m)+q[...,:3]*m,0,255).astype(np.uint8))
    cv2.imwrite('/tmp/leg/%s.jpg'%n,cv2.resize(np.hstack(o),None,fx=1.5,fy=1.5,interpolation=cv2.INTER_CUBIC))
