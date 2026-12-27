# Dio Nutria: pose, colpi, fogli dell'ingresso e arena dai disegni di Giulio -> Resources/nfc/dio/. Ogni figura = .jpg (colori, allargati oltre il bordo) + .png (solo trasparenza): pesa un quinto di un PNG intero.
import cv2,numpy as np,os,sys
U=os.path.dirname(os.path.abspath(__file__))+'/';D=U+'../../../../Resources/nfc/dio/';os.makedirs(D,exist_ok=True)
def leggi(f):
    a=cv2.imread(U+'dio-'+f+'.png',-1);al=a[...,3].astype(np.float32);al=np.clip((al-10)*255/238,0,255);a=a.copy();a[...,3]=al.astype(np.uint8);return a
def riduci(a,k):
    p=a.astype(np.float32);p[...,:3]*=p[...,3:]/255;q=cv2.resize(p,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC);al=q[...,3:];q[...,:3]=np.where(al>0,q[...,:3]*255/np.maximum(al,1),0);return np.clip(q,0,255).astype(np.uint8)
def salva(n,a,q=84):
    b=a[...,:3].astype(np.float32);m=(a[...,3:]>40).astype(np.float32);s,w=b*m,m.copy()
    out=b.copy();fatto=m[...,0]>0                      # i colori si allargano fuori dal contorno: niente orli
    for r in(3,9,31):
        x=cv2.GaussianBlur(s,(0,0),r);y=cv2.GaussianBlur(w,(0,0),r);y=y[...,None] if y.ndim==2 else y;z=x/np.maximum(y,1e-4);nuovo=(~fatto)&(y[...,0]>.004);out[nuovo]=z[nuovo];fatto|=nuovo
    out[~fatto]=90;cv2.imwrite(D+n+'.jpg',np.clip(out,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_OPTIMIZE,1])
    from PIL import Image;al=a[...,3];al=(np.round(al/255*31)*255/31).astype(np.uint8);t=bytes(range(256));i=Image.fromarray(al,'P');i.putpalette([0]*768);i.save(D+n+'.png',transparency=t,optimize=True)
    print(n,a.shape[1],a.shape[0],os.path.getsize(D+n+'.jpg')//1024,os.path.getsize(D+n+'.png')//1024)
def oro(a):                                            # la posa coi palmi in avanti in oro: ogni tinta prende quella del disegno dorato con la stessa luce; acqua, occhi, canne e denti restano
    b=a.copy();h=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32);L=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2LAB)[...,0].astype(np.float32)
    o=leggi('oro');oh=cv2.cvtColor(o[...,:3],cv2.COLOR_BGR2HSV);oL=cv2.cvtColor(o[...,:3],cv2.COLOR_BGR2LAB)[...,0];buoni=(o[...,3]>250)&(oh[...,0]>14)&(oh[...,0]<27)&(oh[...,1]>90)
    lut=np.zeros((256,3),np.float32);col=o[...,:3][buoni].astype(np.float32);li=oL[buoni]
    for v in range(256):
        q=np.abs(li.astype(int)-v)<=3
        lut[v]=col[q].mean(0) if q.sum()>40 else np.nan
    for c in range(3):i=np.where(~np.isnan(lut[:,c]))[0];lut[:,c]=np.interp(range(256),i,lut[i,c])
    lut=cv2.GaussianBlur(lut,(1,9),0);lut[230:]=lut[230:]*.5+np.array([190,240,255])*.5
    grigio=np.clip((95-h[...,1])/45,0,1);verde=((h[...,0]>78)&(h[...,0]<106)&(h[...,1]>70)&(h[...,2]<150)).astype(np.float32);verde=cv2.GaussianBlur(cv2.morphologyEx(verde,cv2.MORPH_CLOSE,np.ones((5,5))),(0,0),1)
    H,W=L.shape;acqua=np.zeros((H,W),np.float32)
    for p in([(1165,265),(1310,255),(1345,480),(1180,480)],[(1095,495),(1265,495),(1275,725),(1090,725)]):cv2.fillPoly(acqua,[np.int32(p)],1)
    az=((h[...,0]>70)&(h[...,0]<100)&(h[...,1]>45)&(h[...,2]>110)).astype(np.float32)*acqua;az=cv2.GaussianBlur(cv2.dilate(az,np.ones((5,5))),(0,0),1.2)
    bocca=np.zeros((H,W),np.float32);cv2.fillPoly(bocca,[np.int32([(935,350),(1015,350),(1015,430),(950,435)])],1);bocca=cv2.GaussianBlur(bocca,(0,0),3)
    m=np.clip(np.maximum(grigio,verde),0,1)*(1-az)*(1-bocca);Lv=np.clip(L*1.0+verde*46,0,255).astype(int);g=lut[Lv]
    b[...,:3]=np.clip(a[...,:3]*(1-m[...,None])+g*m[...,None],0,255).astype(np.uint8);return b
def strati(f,a,k):                                     # luce = metallo che riflette, acqua = cascate e spire, brace = crepe roventi. Solo trasparenza, a bassa definizione: si muovono nel gioco
    h=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32);b=a[...,:3].astype(np.float32);al=a[...,3]/255.;H,S,V=h[...,0],h[...,1],h[...,2];o={}
    r=lambda x,p,q:np.clip((x-p)/(q-p),0,1)
    if f in('titano','titano-bianco'):
        ac=(r(V,120,190)*r(60-S,0,30)*(b[...,0]>=b[...,2]+4) if f=='titano' else r(b[...,0]-b[...,2],8,26)*r(V,120,190)*(S<120))*al;ac=cv2.GaussianBlur(cv2.morphologyEx(ac.astype(np.float32),cv2.MORPH_OPEN,np.ones((2,2))),(0,0),1.5);v=cv2.blur(ac,(9,61));ac=ac*r(v,.12,.24);ac[:,:235]*=(np.arange(ac.shape[0])>760)[:,None];o['acqua']=ac
        o['brace']=cv2.GaussianBlur(((((H<9)|(H>174))*r(S,150,210)*r(V,120,200) if f=='titano' else ((H>48)&(H<72)&(S>150)&(V>150))*1.)*al).astype(np.float32),(0,0),1.6);o['luce']=r(V,95,200)*r(45-S,0,25)*al*(1-np.clip(ac*2,0,1)) if f=='titano' else r(V,190,250)*al*(1-np.clip(ac*2,0,1))*.6
    else:
        o['acqua']=cv2.GaussianBlur((((H>66)&(H<100)&(S>38)&(V>125))*al).astype(np.float32),(0,0),1.5);o['acqua'][:int(a.shape[0]*.24)]=0
        o['luce']=((H>9)&(H<34))*r(S,70,130)*r(V,90,215)*al
    for n,m in o.items():
        z=np.zeros(a.shape,np.uint8);z[...,3]=np.clip(m*255,0,255);yield n,riduci(z,k)
def opaca(a):                                          # foglio della discesa: arriva su bianco, si toglie il fondo
    c=a[...,:3].astype(np.float32);w=c.min(2);H,W=w.shape;al=np.clip((249-w)/249,0,1);O=np.zeros((H,W),np.float32)
    for r in range(4):
        for q in range(6):
            y0,y1=round(r*H/4),round((r+1)*H/4);x0,x1=q*256,q*256+256;z=w[y0:y1,x0:x1];fuori=(z>206).astype(np.uint8);n,l=cv2.connectedComponents(fuori,connectivity=4);bordo=np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]]));est=np.isin(l,bordo[bordo>0])
            e=lambda k:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k));sat=c[y0:y1,x0:x1].max(2)-z;nu=((z<150)&(sat<135)|(z<100)).astype(np.uint8);k,l2,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(nu,cv2.MORPH_CLOSE,e(7)));nu=(l2==1+np.argmax(st[1:,4])).astype(np.uint8)
            cc,_=cv2.findContours(cv2.morphologyEx(nu,cv2.MORPH_CLOSE,e(9)),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);corpo=np.zeros_like(nu);cv2.drawContours(corpo,cc,-1,1,-1);corpo=corpo*(1-cv2.morphologyEx((z>238).astype(np.uint8),cv2.MORPH_OPEN,e(5)))
            O[y0:y1,x0:x1]=cv2.GaussianBlur(corpo.astype(np.float32),(0,0),.8)
    al=np.maximum(al,O);al[al<.05]=0;a=a.copy();f=np.maximum(al,.02)[...,None];a[...,:3]=np.clip((c-249*(1-al[...,None]))/f,0,255);a[...,3]=al*255;return a
if __name__=='__main__':
    K=.74
    for n,f,k in(('argento','guardia',.72),('argento2','palmi',.72),('oro','oro',.76)):salva(n,riduci(leggi(f),k))
    salva('oro2',riduci(oro(leggi('palmi')),.76))
    for n,f in(('titano','titano'),('bianco','titano-bianco')):salva(n,riduci(leggi(f),.92))
    from PIL import Image
    for n,f in(('argento','guardia'),('argento2','palmi'),('oro','oro'),('oro2','palmi'),('titano','titano'),('bianco','titano-bianco')):
        for q,m in strati(f,oro(leggi(f)) if n=='oro2' else leggi(f),.4):
            al=(np.round(m[...,3]/255*15)*17).astype(np.uint8);i=Image.fromarray(al,'P');i.putpalette([255]*768);i.save(D+n+'-'+q+'.png',transparency=bytes(range(256)),optimize=True);print(n,q,os.path.getsize(D+n+'-'+q+'.png')//1024)
    for n,f,w in(('drago','drago',900),('vortice','vortice',760),('lama','lama',560),('onda','onda',760),('demone','demone',820),('falce','maglio',1000),('maglio','sfera',700)):a=leggi(f);salva('c-'+n,riduci(a,w/a.shape[1]),80)
    for n,f,w in(('argento','ritratto',470),('oro','oro-fronte',560),('titano','titano-fronte',600)):a=leggi(f);salva('r-'+n,riduci(a,w/a.shape[1]),82)
    for i in(1,2,4):salva('f%d'%i,leggi('foglio%d'%i),82)
