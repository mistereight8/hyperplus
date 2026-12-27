# pose e ritratti di Tania, Gian Fringueo, Laura e Diego dai disegni (guardia + ritratto); stampa le tabelle per cast.js
from figura import *;import os,sys,json,re
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../Resources/nfc/personaggi/')
def pre(a):f=a.astype(np.float32);f[...,:3]*=f[...,3:]/255;return f
def dis(o):al=o[...,3:];return np.clip(np.where(al>0,np.concatenate([o[...,:3]*255/np.maximum(al,1),al],2),0),0,255).astype(np.uint8)
def masc(h,w,p):
    m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[np.round(np.array(p,np.float32)*16).astype(np.int32)],255,cv2.LINE_AA,4);return m[...,None]/255.
def sopra(o,x):return x+o*(1-x[...,3:]/255)
def nit(p,s=.35):b=p[...,:3].astype(np.float32);g=cv2.GaussianBlur(b,(0,0),.8);p=p.copy();p[...,:3]=np.clip(b+s*(b-g),0,255);return p
def mocio():      # il mocio intero dal ritratto, in piedi; dove c'era la mano passa il manico preso da piu' sotto
    a=pre(pulita('tania-ritratto.png'));M=cv2.getRotationMatrix2D((880,235),2.85,1);M[0,2]+=200-880;q=np.clip(cv2.warpAffine(a,M,(420,1402),flags=cv2.INTER_CUBIC),0,255);return q
def tania():
    a=pre(pulita('tania-guardia.png'));h,w=a.shape[:2]
    via=np.clip(masc(h,w,[(846,424),(866,430),(880,437),(900,400),(1219,400),(1219,0),(900,0),(800,380)])+masc(h,w,[(803,484),(812,496),(826,505),(836,513),(668,748),(660,772),(643,757),(630,749),(618,745)]),0,1)
    b=a*(1-via);q=mocio();x0=200;  # manico x=187..213
    m=np.zeros_like(q);m[30:]=q[30:]
    tubo=q[700:701].repeat(1402,0)*0
    riga=q[560:900].mean(0);riga[:184]=0;riga[217:]=0
    def attrezzo(L):                     # testa di corda + manico lungo L + tappo
        o=np.zeros((L,420,4),np.float32);lima=masc(L,420,[(150,0),(420,0),(420,400),(244,400),(244,300),(224,300),(218,215),(180,215),(150,150)])
        o[:390]=q[30:420]*lima[:390]
        for y in range(195,L-60):o[y]=o[y]+riga*(1-o[y][:,3:]/255) if y<390 else riga
        cap=q[1235:1345].copy();cap[:,:178]=0;cap[:,224:]=0;o[L-120:L-10]=cap;return o
    global LUNGO;LUNGO=attrezzo(1290);corto=attrezzo(760)
    # impugnatura: 480 px sotto alla cima (scala .92), 8 gradi in avanti
    l,n=nd.label(corto[...,3]>60);z=np.bincount(l.ravel());z[0]=0;corto=corto*cv2.dilate((l==z.argmax()).astype(np.uint8),np.ones((3,3)))[...,None]
    k=.92;M=cv2.getRotationMatrix2D((200,500),-9,k);M[0,2]+=857-200;M[1,2]+=470-500;c=np.clip(cv2.warpAffine(corto,M,(1219,1290),flags=cv2.INTER_AREA),0,255)
    # la mano sta davanti al manico, tranne il palmo: le dita coprono
    return sopra(c,b)
def senza_marchio(f,rett):               # via il marchio dalla polo: ci va la stoffa li' accanto
    a=pulita(f);x0,y0,x1,y1=rett;m=np.zeros(a.shape[:2],np.uint8);z=a[y0:y1,x0:x1,:3];lum=z.astype(int).sum(2);m[y0:y1,x0:x1]=((lum>210)*255).astype(np.uint8);m=cv2.dilate(m,np.ones((7,7)))
    b=cv2.inpaint(a[...,:3].copy(),m,5,cv2.INPAINT_TELEA);r=np.random.default_rng(1).normal(0,3.2,b.shape[:2])[...,None];k=cv2.GaussianBlur(m,(0,0),1.5)[...,None]/255.;a[...,:3]=np.clip(b+r*k,0,255);return a
G={ # nome: (id, immagine, K, sinistra)
 'tania':('nfc50',lambda:dis(tania()),.466,None),'gianluca':('nfc51',lambda:senza_marchio('gianluca-guardia.png',(570,445,618,498)),.456,None),
 'laura':('nfc52',lambda:pulita('laura-guardia.png'),.444,29),'diego':('nfc53',lambda:pulita('diego-guardia.png'),.457,None)}
Q={'tania':lambda:pulita('tania-ritratto.png'),'gianluca':lambda:senza_marchio('gianluca-ritratto.png',(625,365,675,415)),'laura':lambda:pulita('laura-ritratto.png'),'diego':lambda:pulita('diego-ritratto.png')}
T={}
def fai(G,Q):
    for n,(i,f,K,sx) in G.items():
        os.makedirs(R+i+'/parti',exist_ok=True);a=f();xs=np.where((a[...,3]>60).any(0))[0];ys=np.where((a[...,3]>60).any(1))[0]
        tx=(sx-xs.min()*K) if sx else 508-xs.max()*K;ty=626-ys.max()*K;p=nit(scala(a,K,512,640,tx,ty));tx,ty=round(tx),round(ty);T[n]=(K/2,tx/2,ty/2)
        cv2.imwrite(R+i+'/parti/posa.png',p,[cv2.IMWRITE_PNG_COMPRESSION,9])
        r=Q[n]();xs=np.where((r[...,3]>60).any(0))[0];ys=np.where((r[...,3]>60).any(1))[0];k=min(312/(xs.max()-xs.min()),392/(ys.max()-ys.min()))
        cv2.imwrite(R+i+'/ritratto.png',nit(scala(r,k,324,404,162-(xs.min()+xs.max())/2*k,398-ys.max()*k)),[cv2.IMWRITE_PNG_COMPRESSION,9])
        al=p[...,3]>90;st=[];mz=[]
        for u in range(176,234,4):
            x=np.where(al[int(u*2.5)])[0];st.append(round(x.max()*144/512))
        for u in(212,236):
            x=np.where(al[int(u*2.5)])[0];g=np.where(np.diff(x)>6)[0];j=max(g,key=lambda v:x[v+1]-x[v]);mz.append((round(x[j]*144/512,1),round(x[j+1]*144/512,1)))
        print(i,'K,tx,ty',[round(v,3) for v in T[n]],'ritratto k',round(k,3),round(162-(xs.min()+xs.max())/2*k),round(398-ys.max()*k),'\n stinco',st,'gambe',mz)
    json.dump(T,open('/home/claude/ludo/T-%s.json'%list(G)[0],'w'))
    o=[]
    for n in G:q=cv2.imread(R+G[n][0]+'/parti/posa.png',-1).astype(np.float32);m=q[...,3:]/255;o.append(np.clip(110*(1-m)+q[...,:3]*m,0,255).astype(np.uint8))
    cv2.imwrite('/home/claude/ludo/t5.png',np.hstack(o))
if __name__=='__main__':fai(G,Q)
