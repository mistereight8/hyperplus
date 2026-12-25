import cv2,numpy as np
from scipy import ndimage as nd
a=cv2.imread('w/su_p.png').astype(np.float32); H,W=a.shape[:2]
# righe orizzontali residue nel cielo non servono: il cielo si ridipinge
L=a.mean(2); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
sky=np.median(L[:, [120,300,1050,1200,1350,2000,2300]],1); sky=cv2.GaussianBlur(sky[:,None],(1,31),8)[:,0]
sky[250:]=sky[249]
# linea del tetto
tetto=np.full(W,256.); tetto[1640:1682]=np.linspace(236,208,42); tetto[1682:2534]=208; tetto[2534:]=258; tetto[:42]=258
m=np.clip((sky[:,None]*.80-L)/(sky[:,None]*.42),0,1)          # alberi: scuro contro cielo
m[yy>=tetto+3]=0; m[:, 1000:1490]=0; m[:,1720:]=0; m[:,120:640]=0; m[:15]=0
lab,n=nd.label(m>.35); sz=nd.sum(m>.35,lab,range(1,n+1)); ok=np.isin(lab,1+np.where(sz>40)[0]); m*=cv2.dilate(ok.astype(np.uint8),np.ones((5,5)))
m[:,1640:1720]*=(np.arange(1640,1720)<1684)
def bgr(h): return np.float32([int(h[4:],16),int(h[2:4],16),int(h[:2],16)])
def salva(n,rgb,al): cv2.imwrite(n,np.dstack([np.clip(rgb,0,255),np.clip(al,0,1)*255]).astype(np.uint8))
# alberi: sagoma prugna, rami in luce dal vero, bordo arancio verso il tramonto
d=cv2.GaussianBlur(m,(0,0),5); bordo=np.clip((1-d)*1.5,0,1)[...,None]*np.clip((yy-10)/250,.25,1)[...,None]
det=np.clip((L-14)/40,0,1)[...,None]
alb=bgr('181530')*(1-det)+bgr('4a4470')*det; alb=alb*(1-.55*bordo)+bgr('c46a5e')*.55*bordo
salva('l/alberi.png',alb[:280],m[:280])
# edificio
op=np.clip((yy-tetto[None])/1.5+.5,0,1); op[:, :46]=np.maximum(op[:, :46],np.clip((yy[:,:46]-250-6*np.sin(xx[:,:46]/7))/5,0,1))
b=a.copy(); g=b/255.; Lg=(L/255.)[...,None]
fre=bgr('57528c')/255; facc=np.clip(Lg*1.75+.05,0,1)
Ls=np.minimum(Lg,.13+.25*np.clip(Lg-.13,0,1)); off=np.clip(Ls*1.75+.05,0,1)*fre*1.12+.012
vet=np.zeros((H,W),np.float32)
for x0,x1,y0,y1 in[(168,455,302,436),(640,1697,302,436),(1718,1757,297,438),(1854,1893,297,438),(1990,2029,297,438),(2126,2166,297,438),(2400,2440,293,440),(2538,2560,293,440)]: vet[y0:y1,x0:x1]=1
vet=cv2.GaussianBlur(vet,(0,0),.8)[...,None]
# sul vetro spento resta un filo di interno e il riflesso del tramonto
rifl=np.clip((436-yy)/134,0,1)[...,None]; mont=np.clip((L-38)/45,0,1)[...,None]
spento=(Lg*.20*np.float32([1.0,.72,.62]))+mont*((bgr('d9857f')/255)*(1-rifl)*.30+(bgr('5b4a9a')/255)*rifl*.34)+.015
off=off*(1-vet)+spento*vet
# luci accese: interni caldi, colori dei libri vivi
hsv=cv2.cvtColor(np.clip(b,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); hsv[...,1]=np.clip(hsv[...,1]*1.5,0,255)
v=cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)/255
c=np.clip((v-.05)*1.18,0,1.1); c=c*c*(3-2*np.minimum(c,1))*.45+c*.55
caldo=c*np.float32([.60,.90,1.10]); caldo=caldo+np.clip(Lg-.72,0,1)*np.float32([.25,.25,.1])
lume=cv2.GaussianBlur((vet[...,0]*L/255),(0,0),30)[...,None]
fon=facc*fre*1.15+.02+np.clip(Lg-.10,0,1)*np.float32([.35,.75,1.05])*1.1+lume*np.float32([.08,.2,.32])*.8
on=fon*(1-vet)+caldo*vet
# alberello illuminato: resta verde oro
t=np.zeros((H,W),np.float32); t[300:436,460:606]=1; t=cv2.GaussianBlur(t,(0,0),3)[...,None]
alv=np.clip((g[...,1]-g[...,0]*1.25-.06)*6,0,1)[...,None]
wall=c*np.float32([.75,.92,1.08])*1.05+np.float32([.05,.035,.04])
on=on*(1-t)+(wall*(1-alv)+np.clip(v*1.3,0,1.1)*np.float32([.7,1.05,1.12])*alv)*t
# filo di sole sul bordo del tetto
for x in range(W):
    y=int(tetto[x]); 
    if x>=42:
        for k,f in enumerate((.75,.55,.22)): 
            for q in(on,off): q[y+k,x]=q[y+k,x]*(1-f)+np.float32([.50,.62,.98])*f
gz=np.maximum(vet[...,0],0); salva('l/vetri.png',on*255,op*gz); salva('l/muri.png',on*255,op*(1-gz)); salva('l/spento.png',off*255,op)
# alone delle luci, a un quarto
al=np.clip(caldo*vet+np.clip(v*np.float32([.4,.9,.9]),0,1)*alv*t,0,1.1); al=cv2.copyMakeBorder(al,120,120,0,0,cv2.BORDER_CONSTANT); q=cv2.resize(al,(640,190),interpolation=cv2.INTER_AREA)
gl=cv2.GaussianBlur(q,(0,0),4)*.55+cv2.GaussianBlur(q,(0,0),14)*.6; cv2.imwrite('l/alone.png',np.clip(gl*255,0,255).astype(np.uint8))
# ---------- cielo: velature illuminate dal sole basso
rng=np.random.RandomState(7)
def rum(w,h,sx,sy,ott=6,p=.55):
    o=np.zeros((h,w),np.float32); amp=1;tot=0
    for k in range(ott):
        gw=max(2,int(w/sx*2**k)); gh=max(2,int(h/sy*2**k)); r=rng.rand(gh+3,gw+3).astype(np.float32)
        z=cv2.resize(r,(w,h),interpolation=cv2.INTER_CUBIC); o+=z*amp; tot+=amp; amp*=p
    return o/tot
CW,CH=2400,900
yyc=np.linspace(0,1,CH)[:,None]
st=[(0,'0f0e2e'),(.22,'1f1c54'),(.42,'3c337f'),(.58,'74529f'),(.70,'b7669f'),(.80,'e98489'),(.90,'fbab7c'),(1,'ffd08a')]
col=np.stack([np.interp(yyc[:,0],[s[0] for s in st],[bgr(s[1])[i] for s in st]) for i in range(3)],1)
base=np.repeat(col[:,None],CW,1).astype(np.float32)
xs=np.linspace(0,1,CW)[None]; sole=np.exp(-(((xs-.42)/.26)**2+((yyc-1.0)/.30)**2))[...,None]
base=base*(1-.45*sole)+bgr('ffe2a0')*.45*sole; base+= (rng.rand(CH,CW,1)-.5)*3
cv2.imwrite('l/cielo.jpg',np.clip(base,0,255).astype(np.uint8),[1,96])
def nuvole(nome,sx,sy,so,mo,forza,vmin,vmax):
    n=rum(CW,CH,sx,sy); wx=rum(CW,CH,700,200,3); X,Y=np.meshgrid(np.arange(CW,dtype=np.float32),np.arange(CH,dtype=np.float32))
    n=cv2.remap(n,X+(wx-.5)*260,Y+(wx-.5)*70,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    d=np.clip((n-so)/mo,0,1); d=d*d*(3-2*d)
    fascia=np.clip((yyc-vmin)/.15,0,1)*np.clip((vmax-yyc)/.10,0,1); d=d*fascia
    # luce da sotto: dove sotto la nuvola c'e' meno nuvola
    s=cv2.GaussianBlur(d,(0,0),9); luce=np.clip((s-np.roll(s,-16,0))*3.6+.34,0,1)[...,None]*np.clip(.35+yyc,0,1)[...,None]
    k=np.clip((yyc-.35)/.5,0,1)[...,None]
    ombra=bgr('2c2560')*(1-k)+bgr('a0557f')*k; chiaro=bgr('9c6cb4')*(1-k)+bgr('ffc07e')*k
    salva(nome,ombra*(1-luce)+chiaro*luce,d*forza)
nuvole('l/nuv1.png',620,80,.51,.22,.80,.30,1.0)
nuvole('l/nuv2.png',900,150,.52,.17,.92,.12,.92)
# logo: solo la maschera
s=cv2.imread('/home/claude/nfc-lanci/demo/Studio.png',-1); cv2.imwrite('l/logo.png',s)
# nutria: testa e spalle dalla posa grande
