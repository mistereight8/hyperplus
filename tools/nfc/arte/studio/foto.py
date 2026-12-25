import cv2,numpy as np,glob,sys,time
sys.path.insert(0,'/home/claude/alta')
fs=sorted(glob.glob('/home/claude/intro/w/f[0-9][0-9][0-9].png'))
F=[cv2.imread(f).astype(np.float32) for f in fs]
# righe del tubo catodico: profilo fisso per riga, ricavato dal cielo ai bordi
m=np.mean([f[:,:].mean((1,2)) for f in F],0); sky=np.mean([f[36:360,1185:1270].mean((1,2)) for f in F],0)
sm=cv2.GaussianBlur(sky[:,None],(1,0) if 0 else (1,15),3)[:,0]; r=sky/sm
print('profilo',np.round(r[60:84],3))
ac=[np.corrcoef(r[20:200],r[20+k:200+k])[0,1] for k in range(1,9)]; print('periodo',np.round(ac,2))
P=int(np.argmax(ac))+1; pr=np.array([np.median(r[10:-10][(np.arange(36,360)[10:-10])%P==k]) for k in range(P)]); print(P,pr)
Y=np.arange(720)%P
for f in F: f/=pr[Y][:,None,None]
ref=F[25]; g=lambda a:cv2.GaussianBlur(cv2.cvtColor(np.clip(a,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY),(0,0),1.2)
mask=np.zeros((720,1280),np.uint8); mask[370:680]=255
S=2; acc=np.zeros((330*S,1280*S,3),np.float32); st=[]
for f in F:
    M=np.eye(2,3,dtype=np.float32)
    _,M=cv2.findTransformECC(g(ref),g(f),M,cv2.MOTION_AFFINE,(3,60,1e-6),mask,1)
    # griglia 2x: x_ref=(u+.5)/S-.5 , y_ref=355+...
    A=np.float32([[1/S,0,.5/S-.5],[0,1/S,355+.5/S-.5],[0,0,1]]); T=(np.vstack([M,[0,0,1]])@A)[:2]
    st.append(cv2.warpAffine(f,T.astype(np.float32),(1280*S,330*S),flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE))
a=np.clip(np.mean(st,0),0,255)
cv2.imwrite('media2x.png',a.astype(np.uint8))
