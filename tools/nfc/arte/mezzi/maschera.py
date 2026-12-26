import cv2,numpy as np
im=cv2.imread('/home/claude/mezzi/nfc/scene/c1/arena.jpg')
P=lambda s:np.array([[float(v) for v in p.split(',')] for p in s.split()]).round().astype(np.int32)
# contorno largo del braccio completo (fuori = sfondo sicuro)
largo=P("1140,0 1185,0 1195,18 1245,38 1262,36 1300,55 1345,80 1380,92 1398,112 1402,128 1440,150 1470,200 1485,225 1485,400 1380,400 1300,400 1305,300 1328,265 1310,215 1285,205 1200,175 1198,200 1185,215 1172,240 1140,360 1165,370 1180,410 1165,520 1152,530 1150,560 1140,560 1136,616 930,620 912,470 925,430 960,395 1005,385 1012,300 1018,285 1040,285 1042,245 1050,190 1062,130 1072,120 1072,100 1085,60 1090,40 1130,0")
stretto=P("1150,8 1172,8 1186,40 1192,85 1205,100 1290,112 1385,128 1430,160 1465,215 1475,240 1475,320 1430,320 1370,250 1310,195 1200,160 1180,180 1160,260 1132,345 1130,375 1160,385 1165,410 1140,520 1125,560 960,560 928,480 930,450 960,410 1020,390 1080,380 1082,250 1090,130 1095,60 1130,30")
m=np.full(im.shape[:2],cv2.GC_BGD,np.uint8)
cv2.fillPoly(m,[largo],cv2.GC_PR_FGD); 
cv2.fillPoly(m,[stretto],cv2.GC_FGD)
if __name__!="__main__": raise_=1
x0,y0,x1,y1=860,0,1500,640
r=im[y0:y1,x0:x1];mm=m[y0:y1,x0:x1].copy()
b=np.zeros((1,65));f=np.zeros((1,65))
cv2.grabCut(r,mm,None,b,f,6,cv2.GC_INIT_WITH_MASK)
g=np.zeros(im.shape[:2],np.uint8);g[y0:y1,x0:x1]=((mm==1)|(mm==3))*255
cv2.imwrite('gc.png',g)
v=im.copy();v[g==0]=(v[g==0]*.25+np.array([200,0,200])*.75).astype(np.uint8)
from zoom import griglia
cv2.imwrite('v1.png',griglia(v,1000,0,1420,260,4));cv2.imwrite('v2.png',griglia(v,900,230,1240,640,4))
