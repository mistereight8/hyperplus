# disegni nuovi di Giulio, Liming, Giorgio e Ale (guardia + ritratto) al posto dei vecchi, sulla stessa impronta
from fai import *
def ale():      # il fumo della teiera lo disegna il gioco (vivi.js): nella posa non c'e'
    a=pulita('ale-guardia.png');h,w=a.shape[:2];a[...,3]=(a[...,3]*(1-masc(h,w,[(925,190),(1121,190),(1121,440),(1060,452),(1030,450),(1000,452),(960,400),(930,340)])[...,0])).astype(np.uint8);return a
def giulio():   # il cavo dai pedali alla chitarra lo disegna il gioco (cast.js, "cavo"): la chitarra si muove e i pedali no
    a=pulita('giulio-guardia.png');h,w=a.shape[:2];m=np.zeros((h,w),np.uint8)
    cv2.polylines(m,[np.int32([(357,902),(365,920),(375,936),(388,952),(402,966),(415,977),(428,985),(447,991),(462,987),(473,977),(482,962),(487,946)])],False,255,21,cv2.LINE_AA)
    b=cv2.inpaint(a[...,:3].copy(),(m>20).astype(np.uint8)*255,5,cv2.INPAINT_TELEA);k=cv2.GaussianBlur(m,(0,0),1)[...,None]/255.
    g=cv2.GaussianBlur(np.random.default_rng(2).normal(0,1,(h,w)).astype(np.float32),(0,0),1.3);g*=5/g.std();a[...,:3]=np.clip(a[...,:3]*(1-k)+(b+g[...,None])*k,0,255)
    v=masc(h,w,[(419,990),(434,981),(447,973),(461,966),(474,970),(488,974),(504,974),(504,1012),(396,1012)])[...,0]*np.minimum(1,cv2.dilate(m,np.ones((5,5)))/255.);a[...,3]=(a[...,3]*(1-v)).astype(np.uint8);return a
G={'giulio':('nfc46',giulio,.4426,None),'liming':('nfc47',lambda:pulita('liming-guardia.png'),.449,None),'giorgio':('nfc37',lambda:pulita('giorgio-guardia.png'),.4585,None),'ale':('nfc42',ale,.4605,None)}
Q={k:(lambda k=k:pulita(k+'-ritratto.png')) for k in G}
if __name__=='__main__':fai(G,Q)
