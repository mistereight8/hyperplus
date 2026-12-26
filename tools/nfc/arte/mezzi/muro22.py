import cv2,numpy as np,json
exec(open('ruota22.py').read())
import re
src=open('piatto2.py').read();exec(src[src.index("def laplace"):src.index("# 1) cielo")])
from maschera import P
m=np.zeros((H,W),np.uint8)
el=lambda d,k:np.array([[*(S0*k@[np.cos(a),np.sin(a)]+C+d)] for a in np.linspace(0,2*np.pi,120)]).round().astype(np.int32)
cv2.fillPoly(m,[el((0,0),1.045)],255);cv2.fillPoly(m,[P("637,340 637,170 645,158 655,140 667,122 690,101 700,90 733,78 760,78 862,69 886,69 900,84 950,102 965,112 990,150 1000,340")],255)
m[:,:637]=0;m[:,968:]=0
x0,y0,x1,y1=600,0,1040,340
no=np.zeros((H,W),bool);no[:,:637]=1;no[326:]=1;cv2.fillPoly(q:=np.zeros((H,W),np.uint8),[P("600,0 792,0 792,44 742,66 700,50 672,60 640,140 600,200")],1);no|=q>0
R=np.s_[y0:y1,x0:x1]
L=laplace(im[R].copy(),m[R]>0,no[R]&~(m[R]>0))
# grana del muro vero
t=im[4:64,800:896];t=t-cv2.GaussianBlur(t,(0,0),9);t=np.vstack([t,t[::-1]]);t=np.hstack([t,t[:,::-1]]);t=np.tile(t,(4,4,1))[:y1-y0,:x1-x0]
o=im.copy();o[R]=np.where((m[R]>0)[...,None],L+t*.9,o[R])
f=(o*.87+np.array([34,8,14])*.13).clip(0,255).astype(np.uint8)
X0,Y0,X1,Y1=637,66,1004,226
cv2.imwrite('s22_muro.jpg',f[Y0:Y1,X0:X1],[cv2.IMWRITE_JPEG_QUALITY,88])
D['muro']=[X0,Y0,X1-X0,Y1-Y0]
# schizzi bianchi davanti alla ruota
v=im.min(2);ss=np.clip((v-95)/70,0,1);sat=(im.max(2)-v)/np.maximum(im.max(2),1);ss=ss*np.clip((.42-sat)/.12,0,1)
yy2,xx2=np.mgrid[0:H,0:W];ss=ss*np.clip((yy2-452)/40,0,1)*np.clip((612-yy2)/8,0,1)*np.clip((xx2-726)/8,0,1)*np.clip((900-xx2)/8,0,1)
din=np.zeros((H,W),np.uint8);cv2.fillPoly(din,[el((0,0),.84)],255);ss=ss*np.where((din>0)&(yy2<575),0,1)
D['schizzi']=ritaglia('schizzi',im,ss)
from PIL import Image
for k in('anello','raggio','mozzo','schizzi'):
    i=Image.open('s22_%s.png'%k).convert('RGBA').quantize(256 if k!='raggio' else 128,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE);i.save('s22_%s.png'%k,optimize=True)
json.dump({'anello':[0,0,n,n],'raggio':[0,0,34,176],**D},open('m22.json','w'))
A=json.load(open('altri.json')) if __import__('os').path.exists('altri.json') else {}
A['c22']={k:['s22_%s.%s'%(k,'jpg' if k=='muro' else 'png'),v] for k,v in {'anello':[0,0,n,n],'raggio':[0,0,34,176],**D}.items()}
json.dump(A,open('altri.json','w'))
cv2.imwrite('m.jpg',cv2.resize(o[0:400,600:1100].clip(0,255).astype(np.uint8),None,fx=2,fy=2))
