# sagoma del cielo di c1 allargata a dove stava il braccio
import re,base64,cv2,numpy as np
from maschera import P
t=open('/home/claude/mezzi/nfc/cielo.js').read();d=re.search(r'"c1":\["([^"]+)"',t).group(1)
m=cv2.imdecode(np.frombuffer(base64.b64decode(d),np.uint8),-1);print(m.shape,np.unique(m.reshape(-1,m.shape[-1]),axis=0))
a=m[...,3]>127;H,W=a.shape
q=np.zeros((936,1760),np.uint8);cv2.fillPoly(q,[P("1040,0 1420,0 1385,45 1362,80 1340,98 1290,107 1240,107 1150,107 1080,107 1060,106")],255)
mk=cv2.imread('mask.png',0);q=cv2.bitwise_and(q,cv2.dilate(mk,np.ones((9,9))))
b=a|(cv2.resize(q,(W,H),interpolation=cv2.INTER_AREA)>127)
b[6:22,250:285]=True
b=cv2.morphologyEx(b.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3)))>0
from PIL import Image
i=Image.fromarray(np.where(b,1,0).astype(np.uint8),'P');i.putpalette([255,255,255,85,124,245]);i.save('cielo_c1.png',bits=1,transparency=bytes([255,0]) if 0 else bytes([0,255]),optimize=True)
c=np.zeros((H,W*2),np.uint8);c[:,:W]=a*255;c[:,W:]=b*255;cv2.imwrite('m.jpg',cv2.resize(c,None,fx=2,fy=2))
