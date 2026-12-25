import sys; sys.path.insert(0,'/home/claude/alta')
from su import *
import cv2; from scipy import ndimage as nd
im=Image.open('/home/claude/hyperplus/Resources/nfc/personaggi/01-nane/posa.png').convert('RGBA'); a=np.array(im); print(a.shape)
a=a[:300]; i=nd.distance_transform_edt(a[...,3]<=200,return_distances=False,return_indices=True); r=ingrandisci(carica('/home/claude/alta/RealESRGAN_x4plus.pth'),a[...,:3][tuple(i)])
al=cv2.resize(a[...,3],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC).astype(np.float32); al=((al-128)*2.2+128).clip(0,255)
cv2.imwrite('l/nane.png',cv2.resize(np.dstack([r[...,::-1],al.astype(np.uint8)]),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
