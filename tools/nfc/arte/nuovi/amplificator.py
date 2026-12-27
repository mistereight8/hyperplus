# Amplificator, il cyborg che trova la band di Giulio: guardia di profilo, pugno disteso ricavato girando l'avambraccio, ritratto di fronte.
# Sulle targhette dei disegni c'era una marca vera: qui diventa SILE CITY. La coda di cavi si stringe quanto basta per stare nel riquadro.
from fai import *
from PIL import Image,ImageDraw,ImageFont
K,SX=.485,5
F='/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
if not os.path.exists(F):F='/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
def targa(a,q,scritta='SILE CITY',luce=(236,232,228)):   # q = i quattro angoli interni della targhetta, da in alto a sinistra in senso orario
    W,H=1200,230;im=Image.new('RGB',(W,H),(24,22,22));d=ImageDraw.Draw(im);f=ImageFont.truetype(F,190);b=d.textbbox((0,0),scritta,font=f);t=Image.new('L',(b[2]-b[0],b[3]-b[1]),0);ImageDraw.Draw(t).text((-b[0],-b[1]),scritta,font=f,fill=255)
    t=t.resize((1060,142),Image.LANCZOS);im.paste(luce[::-1] if 0 else luce,(70,44),t);p=np.array(im)[...,::-1].copy();p=np.clip(p+np.random.default_rng(2).normal(0,4,p.shape[:2])[...,None],0,255).astype(np.uint8)
    S=4;x0,y0=int(min(v[0] for v in q))-4,int(min(v[1] for v in q))-4;w,h=int(max(v[0] for v in q))+5-x0,int(max(v[1] for v in q))+5-y0
    M=cv2.getPerspectiveTransform(np.float32([(0,0),(W,0),(W,H),(0,H)]),np.float32([((x-x0)*S,(y-y0)*S) for x,y in q]))
    g=cv2.warpPerspective(cv2.GaussianBlur(p,(0,0),2.2),M,(w*S,h*S),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE);m=cv2.warpPerspective(np.full((H,W),255,np.uint8),M,(w*S,h*S))
    g=cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32);m=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA)[...,None]/255.;z=a[y0:y0+h,x0:x0+w,:3];z[:]=np.clip(g*m+z*(1-m),0,255).astype(np.uint8);return a
def corpo():
    a=targa(pulita('amplificator-guardia.png'),[(750,93),(890,110.5),(891,140.5),(750,128)]);a=pre(a);h,w=a.shape[:2]
    via=[(0,700),(409,745),(412,836),(402,850),(392,886),(330,930),(262,1000),(258,1050),(232,1078),(222,1100),(222,1119),(0,1130)]
    m=masc(h,w,via);b=a*(1-m);c=a*masc(h,w,[(0,700),(424,745),(424,840),(402,850),(392,886),(330,930),(262,1000),(258,1050),(262,1078),(262,1119),(0,1130)])
    kx,ky=.66,.86;M=np.float32([[kx,0,424-424*kx],[0,ky,792-792*ky]]);return sopra(b,np.clip(cv2.warpAffine(c,M,(w,h),flags=cv2.INTER_AREA),0,255)*np.float32([.95,.95,.95,1]))
BR=[(842,560),(852,540),(900,520),(1005,488),(1012,400),(1200,400),(1200,620),(1080,640),(1000,690),(900,700),(850,692),(838,640)]
def pugno():
    a=corpo();h,w=a.shape[:2];m=masc(h,w,BR);v=a*m;b=a*(1-np.clip(m+masc(h,w,[(824,470),(1220,380),(1220,720),(790,720),(790,622),(824,622)]),0,1))
    M=cv2.getRotationMatrix2D((860,612),-25,1);M[0,2]-=17;M[1,2]-=44;return dis(sopra(np.clip(cv2.warpAffine(v,M,(w,h),flags=cv2.INTER_CUBIC),0,255),b))
def ritratto():
    a=pulita('amplificator-ritratto.png');a=targa(a,[(601,44),(807,69),(807,98),(601,75)]);return targa(a,[(543,594),(786,596),(785,631),(543,629)])
G={'amplificator':('nfc65',lambda:dis(corpo()),K,SX)};Q={'amplificator':ritratto}
if __name__=='__main__':
    fai(G,Q);k,tx,ty=T['amplificator'];p=nit(scala(pugno(),K,512,640,tx*2,ty*2));cv2.imwrite(R+'nfc65/parti/colpo.png',p,[cv2.IMWRITE_PNG_COMPRESSION,9])
    al=p[...,3]>60;print('colpo',np.where(al.any(0))[0][[0,-1]],np.where(al.any(1))[0][[0,-1]])
