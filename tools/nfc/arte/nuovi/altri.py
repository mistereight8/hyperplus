# pose e ritratti di Marco Saeame, Simon Limon, Gio Prosiuto, Gil Stecchetto e Rosanna Fonghi dai disegni (guardia + ritratto)
from fai import *
def togli(f,rett,prova,r=9):          # toglie disegni e strisce da un vestito: ci va la stoffa li' attorno, con la sua grana
    a=pulita(f);m=np.zeros(a.shape[:2],np.uint8)
    for x0,y0,x1,y1 in rett:z=a[y0:y1,x0:x1,:3].astype(int);m[y0:y1,x0:x1]=np.where(prova(z[...,0],z[...,1],z[...,2]),255,0)
    m=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9))),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r)))
    b=cv2.inpaint(a[...,:3].copy(),m,6,cv2.INPAINT_TELEA);b=np.where(m[...,None]>0,cv2.GaussianBlur(b,(0,0),3),b).astype(np.float32)
    g=np.random.default_rng(3).normal(0,1,b.shape[:2]).astype(np.float32);g=cv2.GaussianBlur(g,(0,0),1.6);g*=7/g.std();k=cv2.GaussianBlur(m,(0,0),2)[...,None]/255.
    a[...,:3]=np.clip((b+g[...,None])*k+a[...,:3]*(1-k),0,255);return a
def coda_corta(a,pol,rad,k):           # la coda che esce dal quadro si rimpicciolisce attorno all'attacco
    h,w=a.shape[:2];p=pre(a);m=masc(h,w,pol);t=np.clip(cv2.warpAffine(p*m,np.float32([[k,0,rad[0]*(1-k)],[0,k,rad[1]*(1-k)]]),(w,h),flags=cv2.INTER_AREA),0,255);return dis(sopra(t,p*(1-m)))
def rosanna(f):
    a=coda_corta(rughe(f),[(0,520),(270,520),(270,605),(170,700),(186,818),(203,888),(203,920),(0,920)],(204,855),.74)
    h,w=a.shape[:2];a[...,3]=(a[...,3]*(1-masc(h,w,[(596,948),(690,968),(758,921),(800,1060),(560,1060)])[...,0])).astype(np.uint8);return a   # il lembo rosso finiva fra le gambe
occhi=lambda b,g,r:(b+g+r<215)|((r>g*1.05)&(r>150)&(g>105)&(b<90))
bianco=lambda b,g,r:(b>105)
def gio(f):
    r={'guardia':[(538,495,748,556),(574,556,684,592),(684,556,740,597),(350,910,446,978)],'colpo':[(466,412,622,502),(288,708,376,766)],'ritratto':[(428,508,638,612),(350,940,444,1006)]}
    return togli(f,r[f[4:-4]],occhi,11)
# seconda posa di Gio: il prosciutto e' un pezzo a parte (oggetti.js, "clava") che gira sul polso
KC,XC,YC,PERNO=.558,-14,67,(915,460)
def gio_colpo():
    a=pre(gio('gio-colpo.png'));h,w=a.shape[:2];m=masc(h,w,[(902,340),(1030,340),(1100,330),(1536,320),(1536,660),(1150,660),(985,520),(936,506),(944,488),(951,466),(946,446),(938,424),(926,410),(908,408)]).astype(np.float32)
    p=a*m;c=a*(1-m)
    q=p.copy();z=p[424:500,956:1016][:,::-1];q[424:500,896:956]=sopra(z,q[424:500,896:956])          # sotto al pugno il gambetto continua
    c=dis(c);c=coda_corta(c,[(0,530),(180,530),(180,600),(120,700),(182,752),(182,812),(0,820)],(182,780),.9);return c,q
def gil(f):
    a=togli(f,[(766,1115,860,1186),(80,1145,132,1200)] if 'guardia' in f else [(776,1076,860,1124),(254,1284,300,1330)],bianco,7)
    if 'guardia' in f:                 # il pallone lo lancia: nella posa non c'e'
        h,w=a.shape[:2];a[...,3]=(a[...,3]*(1-np.clip(masc(h,w,[(986,1000),(1231,980),(1231,1240),(1010,1236),(988,1192),(972,1160),(960,1120),(968,1060)])[...,0],0,1))).astype(np.uint8)
    return a
def simone():       # busto della guardia sulle gambe del ritratto: l'affondo intero e' largo il doppio di una posa
    g=pre(pulita('simone-guardia.png'));r=pre(pulita('simone-ritratto.png'));h,w=g.shape[:2]
    su=g*masc(h,w,[(560,0),(1774,0),(1774,440),(1010,440),(1003,470),(1002,492),(1012,500),(1062,494),(1040,560),(1040,640),(1062,712),(1062,752),(1000,745),(975,620),(925,633),(870,634),(880,752),(820,752),(840,640),(790,622),(745,612),(672,566),(700,535),(560,480)])
    dx,dy=-325,137;H,W=r.shape[:2];o=np.zeros((H,1260,4),np.float32)
    cal=r*masc(H,W,[(0,1070),(212,1070),(345,794),(500,794),(516,740),(566,740),(562,794),(1122,794),(1122,H),(0,H)]);coda=r*masc(H,W,[(0,640),(372,640),(420,700),(420,790),(0,1100)])
    p=r[806:880,404:478];p=np.hstack([p,p[:,::-1]]);p=np.vstack([p,p[::-1]]);z=np.tile(p,(12,8,1))[:H,:W]*masc(H,W,[(377,802),(404,690),(716,690),(751,802)])   # sotto alla giacca i pantaloni salgono ancora un poco
    coda=np.clip(cv2.warpAffine(coda,np.float32([[.8,0,395*.2],[0,.8,730*.2]]),(W,H),flags=cv2.INTER_AREA),0,255);o[:,:W]=sopra(sopra(coda,z),cal)
    M=np.float32([[1,0,dx],[0,1,dy]]);s=np.clip(cv2.warpAffine(su,M,(1260,H)),0,255);return dis(sopra(o,s))
# rughe disegnate a mano sul viso di Rosanna, solo nella guardia: il ritratto le ha gia': solco scuro, filo di luce sotto; [punti, spessore, forza]
RUGHE={'rosanna-guardia.png':[[(666,163),(645,157),(626,147),4.5,.85],[(667,169),(645,171),(624,170),4.5,.9],[(671,175),(652,185),(633,193),4.5,.8],[(680,181),(702,191),(724,181),4.5,.9],[(676,189),(694,199),(712,198),3.5,.5],[(738,199),(717,218),(709,250),5,.95],[(722,262),(709,280),(717,300),4.5,.85],[(664,150),(686,136),(712,139),4,.8],[(655,139),(684,125),(716,127),4,.8],[(690,207),(680,232),(686,262),4,.6],[(655,205),(662,228),(658,250),3.5,.5]]}
def rughe(f):
    a=pulita(f);h,w=a.shape[:2];S=np.zeros((h,w),np.float32);C=S.copy()
    for *p,g,k in RUGHE[f]:
        (x0,y0),(x1,y1),(x2,y2)=p;x1,y1=2*x1-(x0+x2)/2,2*y1-(y0+y2)/2;t=np.linspace(0,1,60)
        X=(1-t)**2*x0+2*t*(1-t)*x1+t*t*x2;Y=(1-t)**2*y0+2*t*(1-t)*y1+t*t*y2;m=np.zeros((h,w),np.float32)
        for i in range(60):cv2.circle(m,(round(X[i]*16),round(Y[i]*16)),max(8,round(g*6.6*np.sin(np.pi*(.12+.88*t[i]))**.6*1.)),float(k*(.55+.45*np.sin(np.pi*t[i]))),-1,cv2.LINE_AA,4)
        S=np.maximum(S,cv2.GaussianBlur(m,(0,0),.8));C=np.maximum(C,cv2.GaussianBlur(cv2.warpAffine(m,np.float32([[1,0,1],[0,1,g*.95]]),(w,h)),(0,0),1.6))
    b=a[...,:3].astype(np.float32);b=b*(1-S[...,None]*np.float32([.8,.66,.42]));C=np.clip(C-S,0,1)[...,None];b=b+(np.float32([170,205,238])-b)*C*.34
    a[...,:3]=np.clip(b,0,255);return a
G={'marco':('nfc54',lambda:coda_corta(pulita('marco-guardia.png'),[(0,580),(250,580),(250,640),(120,760),(118,880),(166,926),(138,992),(0,1000)],(150,960),.86),.452,None),'simone':('nfc55',simone,.446,None),'gio':('nfc56',lambda:gio('gio-guardia.png'),.455,None),'gil':('nfc57',lambda:gil('gil-guardia.png'),.478,None),'rosanna':('nfc58',lambda:rosanna('rosanna-guardia.png'),.452,None)}
Q={'marco':lambda:pulita('marco-ritratto.png'),'simone':lambda:pulita('simone-ritratto.png'),'gio':lambda:gio('gio-ritratto.png'),'gil':lambda:gil('gil-ritratto.png'),'rosanna':lambda:pulita('rosanna-ritratto.png')}
if __name__=='__main__':
    fai(G,Q);c,q=gio_colpo();cv2.imwrite(R+'nfc56/parti/colpo.png',nit(scala(c,KC,512,640,XC,YC)),[cv2.IMWRITE_PNG_COMPRESSION,9])
