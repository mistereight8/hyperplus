import re
exec(open('gru.py').read().split("# ---------------- c39")[0])
im=cv2.imread('../nfc/scene/c3/arena.jpg').astype(np.float32);H,W=im.shape[:2]
b,g,r=im[...,0],im[...,1],im[...,2]
oro=np.clip((r-b-62)/45,0,1)*np.clip((r-95)/40,0,1)
chiaro=np.clip((r-190)/30,0,1)*np.clip((r-b-14)/20,0,1)*np.clip((g-150)/30,0,1)
k=np.maximum(oro,chiaro)
gio=poli(H,W,"752,248 772,246 790,250 800,254 840,240 860,240 872,246 900,246 912,240 940,240 965,250 985,252 1000,246 1018,250 1020,266 1010,274 1000,274 996,266 975,274 950,268 925,262 912,270 900,270 872,268 856,272 846,262 820,264 800,272 784,268 776,266 772,274 762,274 754,262")
gio*=1-poli(H,W,"868,238 904,238 906,262 900,284 872,284 868,262")
cs="758,274 764,270 774,270 776,290 792,320 808,370 822,408 834,411 830,422 812,434 770,438 725,434 704,416 702,410 716,404 730,362 744,322 758,298 754,286"
ps=poli(H,W,cs);pd=poli(H,W,"998,274 1008,272 1012,290 1024,310 1040,360 1060,408 1072,410 1068,420 1050,436 1005,440 965,436 946,420 940,412 956,406 964,384 980,340 996,300 994,286")
def sag(p,lim=.5):
    a=k*p;a=np.maximum(a,cv2.dilate((a>lim).astype(np.uint8),cv2.getStructuringElement(2,(3,3))).astype(np.float32)*.0+a)
    q=(a>.45).astype(np.uint8);q=cv2.morphologyEx(q,cv2.MORPH_CLOSE,np.ones((2,2)))
    n,l,st,_=cv2.connectedComponentsWithStats(q,connectivity=8);t=np.isin(l,[i for i in range(1,n) if st[i,4]>25])
    d=cv2.dilate(t.astype(np.uint8),cv2.getStructuringElement(2,(3,3)))
    return np.clip(cv2.GaussianBlur(d.astype(np.float32),(0,0),.7)*1.15-.05,0,1)
pieno=lambda s:poli(H,W,s)
g1=np.maximum(sag(gio),0);s1=np.maximum(sag(ps),pieno("705,413 828,413 824,421 806,432 770,435.5 730,432 712,422"));d1=np.maximum(sag(pd),pieno("946,415 1068,415 1062,424 1046,434 1005,437.5 970,434 954,424"))
m=(cv2.dilate(np.maximum(np.maximum(g1,s1),d1),np.ones((7,7)))>.02).astype(np.uint8)*255
m=np.maximum(m,(poli(H,W,"846,236 876,236 876,264 846,264")>0).astype(np.uint8)*255)
x0,y0,x1,y1=660,200,1110,470
sc_=poli(H,W,"868,190 904,190 908,300 900,470 870,470 866,300")
stat=((k>.4)&(m==0)).astype(np.uint8)*255
mm=np.maximum(m,cv2.dilate(stat,np.ones((5,5))))
lab=cv2.cvtColor(im[y0:y1,x0:x1].astype(np.uint8),cv2.COLOR_BGR2Lab);d=np.zeros_like(lab)
cv2.xphoto.inpaint(lab,255-mm[y0:y1,x0:x1],d,cv2.xphoto.INPAINT_SHIFTMAP);d=cv2.cvtColor(d,cv2.COLOR_Lab2BGR)
te=cv2.inpaint(im[y0:y1,x0:x1].astype(np.uint8),mm[y0:y1,x0:x1],5,cv2.INPAINT_TELEA)
o=im.copy();mw=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),.8)[...,None];z=im.copy();z[y0:y1,x0:x1]=te;o=im*(1-mw)+z*mw
z2=im.copy();z2[y0:y1,x0:x1]=d
cv2.imwrite('m.jpg',cv2.resize(np.vstack([o[y0:y1,x0:x1],z2[y0:y1,x0:x1]]).astype(np.uint8),None,fx=2,fy=2))
from PIL import Image
salva('c3','fondo',o,None,True,(698,236,1078,444))
sud=poli(H,W,"868,232 904,232 904,262 899,284 872,284 868,262")*np.clip(cv2.GaussianBlur((k>.4).astype(np.float32),(0,0),1.2)*2,0,1);sud=np.maximum(sud,poli(H,W,"874,240 898,240 901,256 896,272 886,282 878,272 872,256"))
for n,a in(('giogo',g1),('piattoS',s1),('piattoD',d1),('scudo',sud)):salva('c3',n,im,a)
json.dump(A,open('altri.json','w'))
for n in('giogo','piattoS','piattoD','scudo'):
    f=A['c3'][n][0];Image.open(f).convert('RGBA').quantize(200,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(f,optimize=True)
