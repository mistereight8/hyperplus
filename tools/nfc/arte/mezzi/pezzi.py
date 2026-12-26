import cv2,numpy as np,json,os
from scipy import ndimage as nd
from maschera import P
im=cv2.imread('/home/claude/mezzi/nfc/scene/c1/arena.jpg').astype(np.float32)
gc=cv2.imread('gc.png',0)
H,W=gc.shape
def poli(s,ss=8):
    x=np.array([[float(v) for v in p.split(',')] for p in s.split()]);x0,y0=np.floor(x.min(0)).astype(int)-2;x1,y1=np.ceil(x.max(0)).astype(int)+3
    a=np.zeros(((y1-y0)*ss,(x1-x0)*ss),np.uint8);cv2.fillPoly(a,[np.round((x-[x0,y0])*ss).astype(np.int32)],255)
    a=cv2.resize(a,None,fx=1/ss,fy=1/ss,interpolation=cv2.INTER_AREA)
    o=np.zeros((H,W),np.float32);X0,Y0=max(0,x0),max(0,y0);X1,Y1=min(W,x1),min(H,y1)
    o[Y0:Y1,X0:X1]=a[Y0-y0:Y1-y0,X0-x0:X1-x0]/255.;return o
S=lambda *a:sum([poli(q) for q in a]).clip(0,1)
# --- sagoma pulita di tutto il braccio: GrabCut meno i buchi da cui si vede lo sfondo
g=gc.copy()
buchi=S("1181,36 1187,36 1193,85 1190,87","1191,85 1207,88 1207,95 1191,92","1271,51 1280,52 1297,71 1294,73 1272,58","1301,72 1318,80 1322,87 1318,87 1303,77",
 "1363,103 1376,103 1385,112 1389,126 1381,125 1367,112","1186,165 1189,170 1190,186 1187,197 1181,201 1178,200 1182,185 1184,168",
 "1068.5,139 1073,138 1075,149 1068.5,150","1070,160 1073,159 1071.5,165 1069,165","1064,167 1070.5,167 1068,180 1064,195 1061.5,207 1058,204 1057,198 1060,185",
 "1066,254 1080,243 1082,262 1066,262","1041,324 1051.5,323.5 1046,334.5","1072,323.5 1075,325 1075.5,333 1073,337 1072,335","1076,113 1078,114 1081,127 1077,131 1074.5,126",
 "1331,227 1341,240 1336,240 1332,234","1044,588 1055,588 1062,602 1046,612 1040,606","1086,588 1100,588 1107,602 1086,602")
g=np.where(buchi>.5,0,g).astype(np.uint8)
def liscia(b,r=.55):                                    # bordo morbido di circa 1 px, appena dentro alla sagoma
    d=nd.distance_transform_edt(b>0)-nd.distance_transform_edt(b==0)
    q=cv2.GaussianBlur((b>0).astype(np.float32),(0,0),1.5)      # prima si lisciano i dentini della maschera
    d=np.where(np.abs(d)<4,(q-.5)*3.9,d)
    return np.clip(d*.8+.5-r*.8,0,1).astype(np.float32)
A=liscia(g)
np.save('A.npy',A)
def pulisci(c,a,b=None):                                # il colore dei bordi viene dall'interno: niente alone di cielo
    sicuro=a>.97
    i=nd.distance_transform_edt(~sicuro,return_distances=False,return_indices=True)
    e=c[i[0],i[1]]
    q=((a<.97)&(a>0))
    return np.where(q[...,None],e,c)
def cuci(c,buco,vert=False,sig=0):
    b=(buco>0).astype(np.uint8)*255
    return cv2.inpaint(np.clip(c,0,255).astype(np.uint8),b,5,cv2.INPAINT_TELEA).astype(np.float32)
def colonne(c,buco,noto):                               # riempie per colonne fra il pixel buono sopra e quello sotto
    o=c.copy()
    for x in np.where(buco.any(0))[0]:
        ys=np.where(buco[:,x])[0];y0,y1=ys[0]-1,ys[-1]+1
        t=(np.arange(y0+1,y1)-y0)/(y1-y0)
        o[y0+1:y1,x]=c[y0-3:y0+1,x].mean(0)*(1-t)[:,None]+c[y1:y1+4,x].mean(0)*t[:,None]
    return o
def righe(c,buco):
    o=c.copy()
    for y in np.where(buco.any(1))[0]:
        xs=np.where(buco[y])[0];x0,x1=xs[0]-1,xs[-1]+1
        t=(np.arange(x0+1,x1)-x0)/(x1-x0)
        o[y,x0+1:x1]=c[y,x0-3:x0+1].mean(0)*(1-t)[:,None]+c[y,x1:x1+4].mean(0)*t[:,None]
    return o
grana=cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,(H,W)).astype(np.float32),(0,0),1.6)[...,None]*9
Z={}
def pezzo(n,c,a,pulito=True):
    if pulito:c=pulisci(c,a)
    ys,xs=np.where(a>.004);x0,x1,y0,y1=xs.min()-1,xs.max()+2,ys.min()-1,ys.max()+2
    x0=max(0,x0);y0=max(0,y0)
    c=c*.87+np.array([34,8,14],np.float32)*.13          # stesso mezzo tono di fondali.js
    o=np.dstack([c,a*255])[y0:y1,x0:x1];o[o[...,3]<1]=0
    Z[n]=[int(x0),int(y0),int(x1-x0),int(y1-y0)]
    cv2.imwrite('s_%s.png'%n,np.clip(o+.5,0,255).astype(np.uint8))
# ================= sagome dei singoli pezzi (interne: dove due pezzi si toccano)
barB="1066,130.5 1079,131 1091,130 1097,135 1099,144 1097,152 1095.5,163 1090,192 1084.5,212 1085.5,218 1083.5,234 1080,243 1071,252 1066,254 1060,251 1040,262 1040,120"
perno_bilanc="1062,300 1064,293 1069,289 1074,288.5 1080,291 1082,297 1091,304 1107,312.5 1122,322 1126,324.5 1130.5,331 1131,338 1128,347 1118,348 1114.5,341 1101,330 1080,311 1074,313.5 1068,312 1063,307"
biella="1010,280 1043,285 1046,287.5 1053,290 1062,288 1070,287 1075,289 1075,313 1073,322 1073,336 1073,374 1056,374 1055,370.5 1033,370.5 1033,386 1026,386 1025,330 1010,330"
steloB="1057,236 1068,238 1058,293 1044,293"
benna="900,390 1000,390 1008,366 1026,364 1027,385 1032,385 1034,370 1056,368 1068,361 1079,359 1086,364 1088,373 1104,373 1106,381 1112,384 1134,374 1150,368 1190,400 1190,640 900,640"
punta="1099,330 1104,340 1103,371 1106,379 1112,383.5 1123,382 1131,376.5 1140,360 1160,300"
canna="1238,37 1246,38 1253,37 1259,43 1266,44 1277,46 1291,57 1301,67 1317,77 1333,85 1334.5,92 1336,100 1338,112 1326,113.5 1318,112 1308,111 1299,107 1288,101 1262,81 1250,81 1236,74 1229,64 1228,56 1240,51"
steloS="1181,14 1183,13 1243,42 1246,58 1240,60 1180,31"
cil="1406.5,229 1412,224 1420,221.5 1424,219.5 1430,222 1434,232 1434.5,241 1432,246 1437,257 1450,288 1463,320 1466,331 1463,340 1458,342.5 1452,339 1445,322 1432,290 1420,262 1412,252 1411,246 1406,236"
steloC="1389,178 1398,174 1421,223 1409,229"
lont="1321.5,244 1325,240 1345,240 1349.5,243 1350.5,252 1355,265 1366,288 1377,312 1385,335 1394,362 1394,373 1387,373 1375,347 1360,320 1345,292 1336,271 1331,265 1325,257 1322,250"
naso=np.zeros((H,W),np.float32);yy,xx=np.mgrid[0:H,0:W];naso=np.clip(34-np.hypot(xx-1205,yy-122)+.5,0,1).astype(np.float32)
B={k:S(globals()[k]) for k in ('barB','perno_bilanc','biella','steloB','benna','punta','canna','steloS','cil','steloC','lont')}
# ================= braccio (dal muso alla cabina)
corpo=S("1190,78 1215,84 1232,90 1248,98 1290,105 1318,110 1334,110 1333,90 1336,82 1345,84 1360,92 1384,97 1400,130 1441,155 1470,205 1482,235 1500,235 1500,330 1440,330 1425,327 1412,320 1402,308 1397,299 1389,290 1379,277 1360,257 1348,244 1330,224 1300,207 1262,192 1200,170 1190,155")
xb=(naso+corpo).clip(0,1)
c=im.copy()
buco=(cv2.dilate(((B['cil']+B['steloC'])>.02).astype(np.uint8),np.ones((13,13)))>0)&(np.hypot(xx-1386,yy-164)>16)
# sotto al pistone vicino: il colore del braccio si ricuce per righe
c=righe(c,buco&(yy<332));c=np.where(buco[...,None],cv2.GaussianBlur(c,(0,0),1.2)+grana*.5,c)
# dietro alla cabina il braccio continua: servono pochi pixel quando scende
a=np.minimum(A,xb)
for y in range(222,330):
    x=1471 if y>246 else 1472
    c[y,x:x+26]=c[y,x-6:x-1].mean(0)*.9;a[y,x:1490]=np.maximum(a[y,x-3],a[y,x:1490])
a[222:236,1474:]=0
a=np.where((xx>1396)&(yy>296)&(xx<1480),np.minimum(1,xb),a)
pezzo('braccio',c,a)
# ================= avambraccio
d=im.copy()
bb=B['barB']>.02
scuro=im[250:290,1083:1108].reshape(-1,3).mean(0)
for y in range(128,256):                                 # sotto al pistone della benna: fianco in ombra
    yo=252+abs((y-128)%64-32)
    x1=1084+max(0,(y-250))*0
    ok=np.where(bb[y])[0]
    if len(ok):
        x2=min(ok.max()+3,1102);d[y,1079:x2]=im[yo,1079+4:x2+4]*.93
sag=A.copy();lato=S("1086,125 1100,125 1100,150 1097,256 1081.5,256 1083,200")
sag=np.where(bb,lato,sag)
pb=cv2.dilate((B['perno_bilanc']>.02).astype(np.uint8),np.ones((7,7)))>0
bi=B['biella']>.02
# bilanciere: si ricuce per colonne; biella: fianco scuro fino al bordo sinistro dell'avambraccio
d=np.where((bi&(xx>=1074))[...,None],d,d)
for y in range(284,374):
    for x in range(1074,1080):
        if pb[y,x] or bi[y,x]: d[y,x]=np.array([22,28,44],np.float32)
e=colonne(d,pb&(xx>1079)&(yy>286),None);d=np.where((pb&(xx>1079))[...,None],e+grana*.6,d)
d=np.where(((xx<1092)&(yy>352)&(yy<374))[...,None],np.array([26,26,38],np.float32)+grana*.4,d)
av=S("1085,40 1120,0 1186,0 1186,36 1194,92 1212,100 1212,150 1196,160 1197,206 1182,212 1160,260 1141,340 1134,370 1131,376.5 1123,382 1112,383.5 1106,379 1103,371.5 1074,371.5 1077,300 1081,262 1081,240 1060,120 1070,95")
av=av*(1-0)
sag=np.where((yy>262)&(yy<372)&(xx<1084),S("1081.5,255 1100,255 1100,371.5 1074.5,371.5 1077,300"),sag)
sag=np.where((yy>262)&(yy<374)&(xx>=1084)&(xx<1128),np.minimum(1,np.maximum(sag,S("1084,255 1128,255 1128,360 1131,371.5 1084,371.5"))),sag)
a=np.minimum(sag,av)
# sotto al muso del braccio l'avambraccio e' intero
im2=d;dentro=np.hypot(xx-1205,yy-122)<35
a=np.where(dentro,np.maximum(a*(1-0),S("1168,90 1194,92 1206,98 1210,120 1206,148 1194,156 1178,160 1168,150")),a)
d=np.where(dentro[...,None],np.array([20,44,96],np.float32)+grana*.4,d)
# in cima il disegno e' tagliato dal bordo: due dita di materiale in piu'
pezzo('avambraccio',d,a)
# ================= benna, col fondo dietro a biella e punta gia' ricostruito
f=im.copy()
bz=S("1024,360 1060,360 1060,386 1024,386")
f=np.where(((xx>=1024)&(xx<1034)&(yy>=369)&(yy<387))[...,None],im[:, 1036:1037]*1.0,f)
pu=cv2.dilate((B['punta']>.02).astype(np.uint8),np.ones((3,3)))>0
f=np.where((pu&(yy>371))[...,None],np.array([52,56,84],np.float32)+grana*.4,f)
a=np.minimum(A,B['benna'])
a=np.minimum(a,1-S("1086,300 1160,300 1150,368 1134,374.5 1104,374 1086,373"))
a=np.where((yy>372)&(yy<386)&(xx>1026)&(xx<1130),np.minimum(1,B['benna']),a)
orecchio=S("1064,362.5 1070,360.5 1079,359.5 1086,364.5 1088.5,374 1087,379 1080,387 1066,389 1054,393 1050,391 1057,377")
YE=[356,394,404,420,440,465,485,510,533,547.5,580,616]
XE=[1077,1084,1077,1071,1067.5,1067.5,1071,1078,1090,1103,1113,1126]
gua=S("1149,366 1138,373.5 1128,378 1104,384 1092,388 "+" ".join("%s,%s"%(x,y) for x,y in zip(XE[1:],YE[1:]))+" 1200,616 1200,360")
pezzo('guancia',f,np.minimum(a*(1-S("1100,330 1140,330 1133,376 1100,378")),gua))
xe=np.interp(np.arange(H),YE,XE)[:,None]
sch=np.clip(xe+4-xx,0,1);sch=np.where(yy<390,1,sch)*np.where((yy<396)&(xx>1086)&(yy>383),0,1)
# sotto alla guancia la schiena prosegue di 4 px con lo stesso colore
i=np.clip(np.minimum(xx,(xe-3).astype(int)),0,W-1);f2=np.where(((yy>396)&(xx>xe-3))[...,None],f[yy,i],f)
sch=sch*(1-S("1100,340 1200,340 1200,392 1100,392"))
via=S("1062,340 1100,340 1100,392 1062,392")*(yy<379);a2=np.minimum(a,sch)*(1-via)
f2=np.where(((orecchio>.01)&(yy>=376))[...,None],np.array([40,34,40],np.float32),f2)
pezzo('schiena',f2,a2)
pezzo('orecchio',im,np.minimum(orecchio,B['benna']),False)
# ================= biella (il corpo a H) e bilanciere
h=im.copy()
h=np.where((pb&(xx>1061))[...,None],np.array([16,20,30],np.float32),h)
h=np.where(((B['steloB']>.02)&(yy<291))[...,None],np.array([24,14,14],np.float32),h)
h=np.where(((xx>=1055)&(yy>=357))[...,None],im[354:357].mean(0,keepdims=True),h)
a=np.minimum(np.maximum(A,(pb&(xx<1075)&(yy<314)).astype(np.float32)),B['biella'])
a=np.minimum(a,1-S("1043,280 1062,280 1059,289.5 1053,294 1044.5,294")*0)
pezzo('biella',h,a)
pezzo('bilanciere',im,np.minimum(A,B['perno_bilanc']))
# ================= canne dei pistoni
k=im.copy()
a=np.minimum(A,B['barB'])
pezzo('cannaB',k,a)
k=im.copy()
for x in range(1330,1352):                               # il fondo della canna continua sotto alla staffa
    dx=x-1326;k[:,x]=nd.shift(im[:,1326],(dx*.554,0),order=1,mode='nearest')
a=np.minimum(A,B['canna']);t=S("1322,81 1352,97.5 1346,122 1322,109")
a=np.where(xx>1327,t,a)
pezzo('cannaS',k,a)
pezzo('cannaC',im,B['cil'])
pezzo('cannaL',im,B['lont'])
# ================= steli: una striscia dritta col profilo vero, verticale, larga come nel disegno
def stelo(n,p,q,larg,lung,sx=None):
    p,q=np.array(p,float),np.array(q,float);u=(q-p)/np.hypot(*(q-p));v=np.array([-u[1],u[0]])
    w=larg+4;ts=np.linspace(0,np.hypot(*(q-p)),40);o=[]
    for j in range(w):
        b=j-(w-1)/2;xs=p[0]+u[0]*ts+v[0]*b;ys=p[1]+u[1]*ts+v[1]*b
        o.append(cv2.remap(im,xs.astype(np.float32)[None],ys.astype(np.float32)[None],cv2.INTER_LINEAR)[0].mean(0))
    o=np.array(o)[::-1];print(n,o.round().astype(int).tolist())
    c=np.repeat(o[None],lung,0)*.87+np.array([34,8,14])*.13
    al=np.ones(w)*255;al[0]=0;al[-1]=0;al[1]=150;al[-2]=150
    c[:,0]=c[:,2];c[:,1]=c[:,2];c[:,-1]=c[:,-3];c[:,-2]=c[:,-3]
    r=np.dstack([c,np.repeat(al[None],lung,0)])
    cv2.imwrite('s_%s.png'%n,np.clip(r,0,255).astype(np.uint8));Z[n]=[0,0,w,lung]
stelo('steloB',(1059,250),(1052,282),13,90)
stelo('steloS',(1188,25),(1234,49),15,110)
stelo('steloC',(1396.3,184),(1412.3,222),11,100)
stelo('steloL',(1318.5,219),(1326.5,236),13,90)
json.dump(Z,open('misure.json','w'));print(Z)
# foglio di controllo su fucsia
json.dump([YE,XE],open('schiena.json','w'))
fogli=[]
for n in Z:
    s=cv2.imread('s_%s.png'%n,-1).astype(np.float32);al=s[...,3:]/255
    fogli.append((n,np.clip(s[...,:3]/.87*al+np.array([255,0,255])*(1-al),0,255).astype(np.uint8)))
C=np.full((1180,1500,3),60,np.uint8);x=y=5;hh=0
for n,s in sorted(fogli,key=lambda q:-q[1].shape[0]):
    s=cv2.resize(s,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    if x+s.shape[1]>1500:x=5;y+=hh+5;hh=0
    if y+s.shape[0]>1180: print('fuori',n);continue
    C[y:y+s.shape[0],x:x+s.shape[1]]=s;x+=s.shape[1]+5;hh=max(hh,s.shape[0])
cv2.imwrite('fogliop.png',C)
