import cv2,numpy as np,time
from maschera import P
im=cv2.imread('/home/claude/mezzi/nfc/scene/c1/arena.jpg')
g=cv2.imread('gc.png',0)
# aggiunte: pistone lontano, zone scure del castelletto
ex=np.zeros_like(g)
cv2.fillPoly(ex,[P("1306,212 1330,214 1352,240 1360,262 1372,290 1372,322 1355,312 1330,268 1318,250 1318,240")],255)
m=cv2.dilate(g|ex,cv2.getStructuringElement(2,(27,27)))
# cio' che resta fermo: cabina, castelletto
fermo=np.zeros_like(g)
cv2.fillPoly(fermo,[P("1474,226 1500,200 1759,200 1759,935 1200,935 1230,480 1290,390 1300,340 1318,322 1364,322 1376,300 1396,298 1405,306 1440,330 1474,330")],255)
m[fermo>0]=0
m[618:]=0
cv2.imwrite('mask.png',m)
x0,y0,x1,y1=700,0,1560,760
r=cv2.cvtColor(im[y0:y1,x0:x1],cv2.COLOR_BGR2Lab)
# il castelletto non deve fare da sorgente: si toglie anche lui (riempito poi con l'originale)
caste=np.zeros_like(g);caste[136:176,948:1032]=255
mm=(m|fermo|caste)[y0:y1,x0:x1]
if __name__=='__main__':
    for nome,alg in (('shift',cv2.xphoto.INPAINT_SHIFTMAP),):
        t=time.time();d=np.zeros_like(r)
        cv2.xphoto.inpaint(r,255-mm,d,alg);d=cv2.cvtColor(d,cv2.COLOR_Lab2BGR)
        o=im.copy();o[y0:y1,x0:x1]=np.where(m[y0:y1,x0:x1,None]>0,d,r if 0 else im[y0:y1,x0:x1])
        cv2.imwrite('p_%s.png'%nome,o);print(nome,time.time()-t)
    v=im.copy();v[m>0]=(255,0,255);cv2.imwrite('m.jpg',np.hstack([v[:660,860:1560],o[:660,860:1560]]))
