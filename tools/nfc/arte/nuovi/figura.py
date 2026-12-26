import cv2,numpy as np
from scipy import ndimage as nd
import os;U=os.path.dirname(os.path.abspath(__file__))+'/'
def pulita(f):
    a=cv2.imread(U+f,cv2.IMREAD_UNCHANGED);al=a[...,3]
    l,n=nd.label(al>70,np.ones((3,3)));s=np.bincount(l.ravel());s[0]=0;k=l==s.argmax()
    k=cv2.dilate(k.astype(np.uint8),np.ones((9,9)));al=np.where(k>0,al,0);al=np.where(al<18,0,al).astype(np.uint8)
    a[...,3]=al;return a
def scala(a,k,W,H,tx,ty):
    p=a.astype(np.float32);p[...,:3]*=p[...,3:]/255
    n=(round(a.shape[1]*k),round(a.shape[0]*k));q=cv2.resize(p,n,interpolation=cv2.INTER_AREA)
    o=np.zeros((H,W,4),np.float32)
    x0,y0=round(tx),round(ty);ax,ay=max(0,-x0),max(0,-y0);bx,by=min(n[0],W-x0),min(n[1],H-y0)
    o[y0+ay:y0+by,x0+ax:x0+bx]=q[ay:by,ax:bx]
    al=o[...,3:];o[...,:3]=np.where(al>0,o[...,:3]*255/np.maximum(al,1),0);return np.clip(o,0,255).astype(np.uint8)
if 0 and __name__=='__main__':
    for f in('ritratto.png','guardia.png'):
        a=pulita(f);ys,xs=np.where(a[...,3]>60);print(f,xs.min(),xs.max(),ys.min(),ys.max())
        for v in((60,60,60),(230,120,40)):
            b=np.full(a.shape[:2]+(3,),v,np.uint8);m=a[...,3:]/255.;c=(a[...,:3]*m+b*(1-m)).astype(np.uint8);cv2.imwrite(f[:4]+str(v[0])+'.png',c)
