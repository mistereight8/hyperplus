import cv2,numpy as np,json
from maschera import P
src=open('piatto2.py').read();exec(src[src.index("def laplace"):src.index("# 1) cielo")])
A=json.load(open('altri.json'))
sc=lambda c:c*.87+np.array([34,8,14],np.float32)*.13
def poli(H,W,s,ss=4):
    p=np.array([[float(v) for v in k.split(',')] for k in s.split()]);a=np.zeros((H*ss,W*ss),np.uint8)
    cv2.fillPoly(a,[np.round(p*ss*16).astype(np.int32)],255,cv2.LINE_8,4);return cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255.
def salva(id,n,c,a,jpg=False,box=None):
    if box is None:
        ys,xs=np.where(a>.004);box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    x0,y0,x1,y1=map(int,box);f='s%s_%s.%s'%(id,n,'jpg' if jpg else 'png');q=sc(c[y0:y1,x0:x1])
    if jpg:cv2.imwrite(f,q.clip(0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    else:
        o=np.dstack([q,a[y0:y1,x0:x1]*255]);o[o[...,3]<1]=0;cv2.imwrite(f,o.clip(0,255).astype(np.uint8))
    A.setdefault(id,{})[n]=[f,[x0,y0,x1-x0,y1-y0]]
# ---------------- c39: benna appesa
im=cv2.imread('../nfc/scene/c39/arena.jpg').astype(np.float32);H,W=im.shape[:2]
sbarra=poli(H,W,"1240,216.5 1300,201.5 1350,190.5 1350,197 1300,208.5 1240,223")
m=poli(H,W,"1262,96 1272,94 1283,101 1288,101 1290,99 1304,99 1307,102 1316,94.5 1326,95 1336,146 1336,176 1330,196 1262,214 1258,196 1258,146")>0
m&=~(sbarra>.3)
basso=poli(H,W,"1290,207 1306,204 1306,218 1290,218")>0;m|=basso&~(cv2.dilate(sbarra,np.ones((3,3)))>0)
R=np.s_[60:260,1200:1400];o=im.copy()
fermi=poli(H,W,"1240,60 1262,96 1272,94 1283,101 1290,99 1304,99 1307,102 1316,94.5 1336,90 1340,60")>0
fermi|=(cv2.dilate(sbarra,np.ones((5,5)))>0);fermi|=(np.abs(im-cv2.GaussianBlur(im,(0,0),12)).max(2)>40)&~m
L=laplace(im[R].copy(),m[R],(fermi&~m)[R]);o[R]=np.where(m[R][...,None],L,im[R])
salva('c39','fondo',o,None,True,(1254,94,1340,222))
cielo=o;lum=lambda x:x.mean(2)
scuro=np.clip((lum(cielo)-lum(im)-28)/45,0,1)
corpo=poli(H,W,"1262.5,153 1265.5,149.5 1286,147.5 1300,146.8 1328,149.5 1330.5,152 1329,160 1325,172 1324.5,184 1321.5,188 1317.5,184 1312,186 1306,192 1300,193 1299.5,201 1296.5,201 1296,193 1289,191 1277,186.5 1273,186.5 1273.5,194 1271.5,196 1270.5,190 1269.5,186 1271,182 1267,172 1264,160")
corpo*=1-poli(H,W,"1322,174 1323,180 1320,182.5 1318,182")
funi=poli(H,W,"1288,112 1307,112 1307,117 1330,150 1262,150 1264,144")*(1-poli(H,W,"1262,140 1262,96 1273,96 1266,146"))*(1-poli(H,W,"1317,90 1330,90 1330,146 1325,146 1322,140"))
a=np.maximum(corpo,scuro*funi);a[:100]=0
gancio=poli(H,W,"1289,111 1293,110.5 1303,110.5 1306,112 1304.5,116.5 1300,118 1297,119 1291,116 1289,114");a=np.maximum(a,gancio)
c=np.where((a<.98)[...,None]&(corpo<.5)[...,None],np.array([26,12,12],np.float32),im)
salva('c39','benna',c,a)
sb=poli(H,W,"1254,212.5 1300,201.3 1340,192.5 1340,199 1300,208.5 1254,219.5")
salva('c39','sbarra',im,sb)
# ---------------- c15: ruspetta lontana e gancio
im=cv2.imread('../nfc/scene/c15/arena.jpg').astype(np.float32);H,W=im.shape[:2]
asta="337.5,274 339.5,271 344,272 349,277 354,287 358,302 360.5,318 363,340 366,356 367.5,365 364,368 357,372 352,370 349,361 345,352 340,335 335.5,310 335,304 337,300"
secchio="342,367 349,366 353,361 359,360 366,364 371,364 377,364.5 378.5,370 378,386 375,397 366,399.5 353,401.5 350,393 345,382 342,374"
A1=poli(H,W,asta);B1=poli(H,W,secchio)
m=cv2.dilate(np.maximum(A1,B1),np.ones((9,9)))>0;m[:, :338]&=(np.mgrid[0:H,0:338][0]>307)
o=im.copy();T=cv2.warpAffine(im,np.float32([[1,0,-62],[0,1,0]]),(W,H),borderMode=cv2.BORDER_REPLICATE)
T[330:]=cv2.warpAffine(im,np.float32([[1,0,-60],[0,1,1]]),(W,H))[330:]
w=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)[...,None]
cz=m&(np.mgrid[0:H,0:W][0]<332);R=np.s_[200:420,240:460]
brac=poli(H,W,"240,200 285,230 336,270 341,285 341,304 300,290 260,300 240,420")>0
T2=cv2.GaussianBlur(cv2.warpAffine(im,np.float32([[1,0,-60],[0,1,0]]),(W,H)),(0,0),4);T[:318]=T2[:318];f=np.clip((np.arange(H)-318)/12,0,1)[:,None,None];T[318:331]=(T2*(1-f)+T*f)[318:331]
mw=cv2.GaussianBlur(cv2.erode(m.astype(np.uint8),np.ones((3,3))).astype(np.float32),(0,0),.8)[...,None];o=im*(1-mw)+T*mw
wb=cv2.GaussianBlur((m&~cz).astype(np.float32),(0,0),2)[...,None]*(m&~cz)[...,None]
# sotto all'asta resta la punta del braccio
punta=poli(H,W,"326,262 337,272 342,283 344,296 342,306 336,304 326,298");o=o*(1-punta[...,None])+np.where(punta[...,None]>0,np.array([14,40,82],np.float32),0)*punta[...,None]
bv=poli(H,W,"326,276 337,286 341,296 339,304 326,297")[...,None];o=o*(1-bv)+im*bv
salva('c15','fondo',o,None,True,(324,262,390,408))
A2=A1*(1-poli(H,W,"352,361 360,364 368,363 368,376 348,376 349,363"))
salva('c15','asta',im,A2);salva('c15','secchio',im,B1)
# gancio della gru: colonna di cielo pulita
m=poli(H,W,"613,221 629,221 629,246 638,275 640,288 612,288 612,275 616,246")>0;m|=poli(H,W,"617,284 625,284 625,322 617,322")>0
R=np.s_[180:340,560:700];nero=(np.abs(im-cv2.GaussianBlur(im,(0,0),10)).max(2)>30)&~m
L=laplace(im[R].copy(),m[R],nero[R]&~m[R]);o2=im.copy();o2[R]=np.where(m[R][...,None],L,im[R])
salva('c15','cielo',o2,None,True,(608,219,644,324))
sk=cv2.GaussianBlur(o2,(0,0),3);a=np.clip((sk.mean(2)-im.mean(2)-20)/60,0,1)*poli(H,W,"616,237 626,237 626,247 616,247")
salva('c15','gancio',np.where((a<.9)[...,None],np.array([40,30,60],np.float32),im),a)
json.dump(A,open('altri.json','w'))
v=[]
for k,b in(('c39',(1240,85,1350,235)),('c15',(290,220,440,420))):
    pass
x=cv2.resize(np.hstack([cv2.imread('sc39_fondo.jpg')[:128,:86],cv2.copyMakeBorder(cv2.imread('sc15_fondo.jpg')[:128,:66],0,0,4,4,0),cv2.copyMakeBorder(cv2.imread('sc15_cielo.jpg'),0,128-105,0,0,0)]),None,fx=6,fy=6,interpolation=cv2.INTER_CUBIC)
cv2.imwrite('m.jpg',x)
