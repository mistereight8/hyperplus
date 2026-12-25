import sys; sys.path.insert(0,'/home/claude/alta')
from su import *
import cv2
a=cv2.imread('media2x.png'); a=cv2.resize(a,(1280,330),interpolation=cv2.INTER_AREA).astype(np.float32)
a=np.clip(a+1.0*(a-cv2.GaussianBlur(a,(0,0),1.1)),0,255).astype(np.uint8)[:260]
rgb=a[...,::-1].copy(); 
for n,p in(('g','realesr-general-x4v3.pth'),('p','RealESRGAN_x4plus.pth')):
    t=time.time(); r=ingrandisci(carica('/home/claude/alta/'+p),rgb); print(n,time.time()-t,flush=True)
    r=cv2.resize(r[...,::-1],(2560,520),interpolation=cv2.INTER_AREA); cv2.imwrite('su_%s.png'%n,r)
c=[cv2.imread('su_%s.png'%n)[180:470,560:1760] for n in 'gp']; cv2.imwrite('c.png',np.vstack(c))
