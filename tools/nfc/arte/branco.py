# Chei Cani dei To Morti: dal foglio con le tre pose (seduti, in marcia, all'attacco) ai pezzi: morti senza catena, cani coi loro anelli, un tratto di catena da ripetere.
# Uso: branco.py foglio.png dati.json   (scrive nuovi/nfc150-p, -l, -f, il ritratto e la tabella NFC_BRANCO in branco.json)
import cv2,numpy as np,json,sys,os
Q=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,Q)
from aggiungi import scala,salva,ritratto,maglia,RI
I=cv2.imread(sys.argv[1],-1);I[...,3][I[...,3]<36]=0;H0,W0=I.shape[:2];K=1.5
def zona(p,im=I):
    m=np.zeros((H0*4,W0*4),np.uint8);cv2.fillPoly(m,[np.int32(np.array(p)*4)],255);m=cv2.resize(m,(W0,H0),interpolation=cv2.INTER_AREA)/255.;z=im.copy();z[...,3]=(z[...,3]*m).astype(np.uint8);return z
def senza(im,p):
    m=np.zeros((H0,W0),np.uint8);cv2.fillPoly(m,[np.int32(p)],255);z=im.copy();z[...,3][m>0]=0;return z
def via_catena(im,tratto,largo,fuori):                      # gli anelli sopra le vesti si ricoprono col colore attorno; dove dietro non c'e' niente, si tolgono
    m=np.zeros((H0,W0),np.uint8);cv2.polylines(m,[np.int32(tratto)],False,255,largo,cv2.LINE_AA);z=im.copy();z[...,:3]=cv2.inpaint(z[...,:3],(m>60).astype(np.uint8)*255,5,cv2.INPAINT_TELEA);return senza(z,fuori)
P={}
P['r1']=zona([(0,0),(535,0),(535,334),(0,334)])
P['g2']=via_catena(zona([(0,340),(300,340),(300,440),(326,455),(328,478),(318,492),(298,510),(278,545),(250,600),(242,640),(232,680),(0,680)]),[(203,478),(208,492),(216,508),(224,524),(233,539),(243,554),(252,566)],15,[(238,556),(247,548),(300,575),(300,640),(246,640),(240,600)])
P['g3']=via_catena(zona([(0,684),(360,684),(360,836),(330,850),(300,960),(240,1020),(0,1020)]),[(205,818),(214,828),(226,838),(240,846),(256,855),(272,862),(288,867),(303,870)],16,[(302,858),(420,858),(420,890),(302,890)])
c2=senza(senza(zona([(243,680),(243,650),(262,610),(278,600),(276,545),(300,535),(328,520),(330,505),(345,500),(400,490),(470,455),(620,452),(705,470),(705,680)]),[(320,455),(404,484),(404,511),(385,508),(360,498),(340,512),(320,500)]),[(240,545),(268,566),(303,588),(303,606),(284,604),(262,592),(240,575)])
P['c2']=c2
linea=[(640,893),(905,893),(950,877),(1005,871),(1036,864),(1056,858),(1190,862),(1196,893),(1360,893)]
P['c3a']=senza(zona(linea[:]+[(1360,735),(860,735),(860,840),(820,860),(820,893)]),[(640,735),(985,735),(985,794),(960,798),(640,812)])
P['c3b']=senza(zona(linea[::-1]+[(640,1020),(1300,1020),(1300,893)]),[(640,880),(835,880),(835,908),(800,911),(640,911)])
P['d1']=zona([(188,322),(189,293),(200,280),(203,262),(236,257),(256,222),(300,188),(400,143),(530,143),(530,332),(188,332)])
# un pezzo di catena dritta: quattro passi
t=I[886:914,690:815];g=cv2.cvtColor(t[...,:3],cv2.COLOR_BGR2GRAY).astype(float)*(t[...,3]/255.);r=g.sum(0)-g.sum(0).mean();ac=[np.corrcoef(r[:-l],r[l:])[0,1] for l in range(18,36)];passo=18+int(np.argmax(ac));print('passo',passo,max(ac))
z=I[888:912,691:691+passo*2].copy();P['cat']=z
pz=[];org={}
for n,im in P.items():
    if n in('d1','c2'):b,v,ro=[im[...,j].astype(int) for j in range(3)];im=im.copy();im[...,3][(v-ro>28)&(b-ro>10)]=0
    if n!='cat':
        l,s=cv2.connectedComponentsWithStats((im[...,3]>40).astype(np.uint8))[1:3];im=im.copy()
        for j in range(1,len(s)):
            if s[j,4]<120:im[...,3][l==j]=0
    y,x=np.where(im[...,3]>20);q=im[y.min():y.max()+1,x.min():x.max()+1];org[n]=(int(x.min()),int(y.min()),q.shape[1],q.shape[0]);pz.append((n,scala(q,K)))
pz.sort(key=lambda v:-v[1].shape[0]);W=1500;x=y=h=0;A=np.zeros((2200,W,4),np.uint8);T={}
for n,q in pz:
    a,b=q.shape[:2]
    if x+b+4>W:x=0;y+=h+4;h=0
    A[y:y+a,x:x+b]=q;T[n]=[x,y,b,a]+list(org[n]);x+=b+4;h=max(h,a)
A=A[:y+h+2];salva(A,'nfc150-p',84);T['passo']=passo;json.dump(T,open(os.path.join(Q,'branco.json'),'w'),separators=(',',':'));print(A.shape,json.dumps(T,separators=(',',':')))
r=P['r1'];y,x=np.where(r[...,3]>20);r=r[y.min():y.max()+1,x.min():x.max()+1];k=600/r.shape[0];q=scala(r,k);salva(q,'nfc150-l');salva(scala(r,560/r.shape[0]),'nfc150-f',80)
D=json.load(open(sys.argv[2]));s=lambda v:[round((v[0]-x.min())*k),round((v[1]-y.min())*k)]
D['d']['nfc150']=dict(w=q.shape[1],h=600,p={a:s(b) for a,b in dict(G=(205,60),T=(180,50),N=(165,100),S=(230,170),E=(380,230),M=(500,250),A=(515,250),P=(240,215),K=(330,260),F=(410,320),k=(180,260),f=(150,320)).items()},m=maglia(q),f=[round(r.shape[1]*560/r.shape[0]),560]);json.dump(D,open(sys.argv[2],'w'))
ritratto(P['r1'],196,95,240,'nfc150')
