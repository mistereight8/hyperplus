import cv2,numpy as np
from maschera import P
from pezzi import S,pezzo,Z
import json
o=cv2.imread('piatto.png').astype(np.float32);im=cv2.imread('/home/claude/mezzi/nfc/scene/c1/arena.jpg').astype(np.float32)
H,W=o.shape[:2]
# macerie: i sassi grigi si allungano sotto alla benna
def innesto(dst,src,poly):
    dx,dy=dst[0]-src[0],dst[1]-src[1]
    a=cv2.GaussianBlur(S(poly),(0,0),.7)[...,None]
    global o
    M=np.float32([[1,0,dx],[0,1,dy]]);t=cv2.warpAffine(im,M,(W,H))
    o=o*(1-a)+t*a
# sorgente: sassi a destra (x 1140-1290, y 575-640)
innesto((1000,560),(1130,562),"1045,596 1052,590 1063,588 1072,582 1084,584 1094,579 1108,577 1119,581 1130,574 1150,572 1150,628 1125,626 1090,625 1060,626 1045,620")
innesto((925,575),(1190,578),"925,600 936,596 948,593 958,587 972,590 985,585 1000,588 1012,583 1028,588 1044,586 1056,592 1062,602 1058,626 1000,626 925,626")
innesto((1200,150),(1200,197),"1192,140 1262,140 1290,150 1285,206 1192,206")
innesto((1290,150),(1200,197),"1280,140 1352,146 1352,214 1330,214 1280,204")
innesto((1090,520),(1148,520),"1082,590 1094,574 1102,566 1108,551 1119,541 1123,526 1134,517 1141,503 1156,498 1164,512 1164,590")
innesto((1140,500),(1172,520),"1128,530 1137,513 1147,506 1153,497 1164,493 1172,485 1182,482 1196,484 1196,520 1160,530")
innesto((1160,225),(1198,225),"1158,224 1170,217 1188,215 1186,262 1174,272 1160,264")
v=o[238:276,1028:1058].clip(0,255).astype(np.uint8);lu=v.mean(2);o[238:276,1028:1058]=cv2.inpaint(v,cv2.dilate(((lu-cv2.medianBlur(v,11).mean(2))>14).astype(np.uint8),np.ones((3,3))),4,cv2.INPAINT_TELEA)
a=cv2.GaussianBlur(S("1298,340 1298,312 1312,297 1320,300 1331,312 1331,340"),(0,0),.8)[...,None];o=o*(1-a)+im*a
# monti: la giunta si stempera nella foschia
a=cv2.GaussianBlur(S("1040,110 1084,110 1084,152 1040,152"),(0,0),4)[...,None];o=o*(1-a)+cv2.GaussianBlur(o,(0,0),sigmaX=13,sigmaY=1.2)*a
# sotto al piede del braccio, dietro alla cabina: buio del castelletto
a=cv2.GaussianBlur(S("1399,300 1420,285 1476,270 1476,332 1440,332 1425,329 1412,322 1404,310"),(0,0),1.2)[...,None]
o=o*(1-a)+np.array([30,16,14],np.float32)*a
cv2.imwrite('piatto_ok.png',o.clip(0,255).astype(np.uint8))
f=o*.87+np.array([34,8,14],np.float32)*.13
for n,(x0,y0,x1,y1) in dict(fondo1=(1040,0,1486,222),fondo2=(908,222,1204,628),fondo3=(1290,222,1486,346)).items():
    cv2.imwrite('s_%s.jpg'%n,f[y0:y1,x0:x1].clip(0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    Z[n]=[x0,y0,x1-x0,y1-y0]
# davanti: sassi che coprono i denti (taglio lungo i contorni scuri) e cabina
l=o.mean(2)[596:626,905:1160]*1.0
n,m=l.shape;l=l+np.abs(np.arange(n)[:,None]-14)*2.0;C=l.copy();T=np.zeros((n,m),int)
for x in range(1,m):
    for y in range(n):
        r=range(max(0,y-2),min(n,y+3));k=min(r,key=lambda q:C[q,x-1]+abs(q-y)*4);T[y,x]=k;C[y,x]+=C[k,x-1]+abs(k-y)*4
y=int(C[:,-1].argmin());cam=[]
for x in range(m-1,-1,-1):cam.append((905+x,596+y));y=T[y,x]
cam=cam[::-1];print(cam[::12])
pezzo('sassi',o,cv2.GaussianBlur(S(" ".join("%d,%d"%c for c in cam)+" 1159,640 905,640"),(0,0),.6)*(np.arange(H)[:,None]<638),False)
cab=S("1475,227 1483.5,227 1484,233 1486,212 1483,209 1492,204 1504,203 1504,392 1476,392 1475,345 1476.5,308.5 1466,309.5 1466,306 1476.5,303.5 1478,252 1475,242")
pezzo('cabina',im,cab,False)
json.dump(Z,open('misure.json','w'))
cv2.imwrite('m.jpg',o[:660,860:1560])
