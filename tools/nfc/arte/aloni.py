# ritratti vecchi: via l'alone chiaro rimasto attorno allo scontorno, chiusi i buchi nelle parti bianche, bordo morbido. python3 aloni.py cartella_uscita [id...]
import cv2,numpy as np,sys,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../Resources/nfc/personaggi/')
def fuori(t):                          # trasparente collegato al bordo
    n,l=cv2.connectedComponents(np.pad(t.astype(np.uint8),1,constant_values=1),connectivity=4);return (l==l[0,0])[1:-1,1:-1]
# sacche di fondo rimaste chiuse fra braccia, capelli e oggetti: un punto dentro a ognuna (pixel del ritratto)
SEMI={'nfc13':[(240,140),(252,112),(236,170)],'nfc15':[(30,28),(242,250),(212,120)],'nfc17':[(75,75),(72,100),(40,12),(74,130),(295,270)],'nfc19':[(120,50),(116,85),(237,55),(262,255)],'nfc20':[(250,105),(250,140),(244,128),(228,240),(263,272)],'nfc21':[(304,261)],'nfc22':[(244,83),(225,140),(215,170),(200,215)],'nfc23':[(237,139),(284,122),(20,233),(279,222),(290,95)],'nfc24':[(274,167),(241,222),(291,133),(255,180)],'nfc25':[(25,165),(60,240),(42,60),(12,130),(30,215)],'nfc28':[(223,111),(254,42),(279,108),(284,189),(309,72),(65,22),(268,215)],'nfc36':[(232,68),(226,85),(238,78)],'nfc41':[(263,50),(268,62)],'nfc43':[(247,56,234),(243,83,234)],'nfc44':[(200,60),(210,110),(192,95),(200,140),(225,72),(222,62),(236,128),(219,222),(61,194),(100,197),(42,228),(67,255)],'nfc45':[(95,75),(102,83),(110,65),(228,58),(152,283),(241,288)]}
# tele bianche mangiate dallo scontorno: contorno da richiudere con la stoffa li' attorno
TELE={'nfc23':[(76,22),(96,8),(130,3),(166,4),(200,12),(212,28),(196,40),(160,36),(120,44),(92,46)]}
TOL={'nfc34':13,'nfc23':16}
def pulisci(p,tol=26,liscio=9,buco=260,semi=(),tela=None):
    a=cv2.imread(p,-1);b=a[...,:3].astype(np.float32);op=a[...,3]>110;fu=fuori(~op)
    # colore dell'alone: quello piu' comune fra i pixel chiari a ridosso del vuoto
    mn,mx=b.min(2),b.max(2);chiaro=(mn>168)&(mx-mn<62)&op
    giro=cv2.dilate(fu.astype(np.uint8),np.ones((7,7)))>0;z=b[giro&chiaro]
    if len(z)<60:return a,0
    q=(z/12).astype(int);k=q[:,0]*10000+q[:,1]*100+q[:,2];v,c=np.unique(k,return_counts=True);col=np.median(z[k==v[c.argmax()]],0)
    g=b.mean(2);m1=cv2.blur(g,(5,5));sd=np.sqrt(np.maximum(cv2.blur(g*g,(5,5))-m1*m1,0));w=op.astype(np.float32)
    # la grana si misura solo dentro
    n=cv2.blur(w,(5,5))+1e-3;m1=cv2.blur(g*w,(5,5))/n;sd=np.sqrt(np.maximum(cv2.blur(g*g*w,(5,5))/n-m1*m1,0))
    d=np.abs(b-col).max(2);cand=chiaro&(d<tol)&((sd<liscio)|giro)
    n,l=cv2.connectedComponents((cand|fu).astype(np.uint8),connectivity=4);via=(l==l[fu][0])&cand if fu.any() else cand&False
    via=cv2.morphologyEx(via.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3)))>0
    for x,y,*x0 in semi:
        if not op[y,x] or via[y,x] or mn[y,x]<120:continue
        f=np.pad((~op).astype(np.uint8),1);u=cv2.GaussianBlur(a[...,:3],(3,3),0);cv2.floodFill(u.copy(),f,(x,y),0,(24,)*3,(24,)*3,4|cv2.FLOODFILL_MASK_ONLY|cv2.FLOODFILL_FIXED_RANGE|(2<<8))
        r=f[1:-1,1:-1]==2
        if x0:r[:,:x0[0]]=False
        if r.sum()<4200:via|=cv2.morphologyEx(r.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5)))>0
        else:print('troppo',x,y,int(r.sum()),end=' ')
    via&=op;op2=op&~via
    # briciole staccate
    n,l,s,_=cv2.connectedComponentsWithStats(op2.astype(np.uint8),connectivity=8)
    for i in range(1,n):
        if s[i,4]<90:op2[l==i]=False
    # buchi: vuoti piccoli circondati di chiaro
    fu2=fuori(~op2);n,l,s,_=cv2.connectedComponentsWithStats((~op2&~fu2).astype(np.uint8),connectivity=4);m=np.zeros(op.shape,np.uint8)
    for i in range(1,n):
        h=l==i;o=(cv2.dilate(h.astype(np.uint8),np.ones((5,5)))>0)&op2
        if s[i,4]<buco and o.any() and (s[i,4]<14 or np.median(mn[o])>105):m[h]=1
    if tela:h=np.zeros(op.shape,np.uint8);cv2.fillPoly(h,[np.int32(tela)],1);m|=h&(~op2)
    c=a[...,:3].copy();op3=op2|(m>0)
    # il colore del bordo si riprende da due pixel piu' dentro: niente filo bianco
    den=cv2.erode(op2.astype(np.uint8),np.ones((3,3)),iterations=2)>0;orlo=op3&~den&(((mn>150)&(mx-mn<75))|(m>0))&(giro|(m>0)|(cv2.dilate(via.astype(np.uint8),np.ones((7,7)))>0))
    c=cv2.inpaint(c,(orlo|~op3).astype(np.uint8),3,cv2.INPAINT_TELEA)
    al=cv2.GaussianBlur(op3.astype(np.float32),(0,0),.85);al=np.clip((al-.32)/.5,0,1);o=np.dstack([c,(al*255).astype(np.uint8)]);return o,int(via.sum())
if __name__=='__main__':
    U=sys.argv[1]
    for i in sys.argv[2:]:
        o,n=pulisci(R+i+'/ritratto.png',TOL.get(i,26),semi=SEMI.get(i,()),tela=TELE.get(i));cv2.imwrite(os.path.join(U,i+'.png'),o,[cv2.IMWRITE_PNG_COMPRESSION,9]);print(i,n,end=' | ')
