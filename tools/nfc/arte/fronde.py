import cv2,numpy as np,glob,os,io,base64,json
from PIL import Image
N='/home/claude/hyperplus/Resources/nfc/scene/'; ESC={'c16':[(.7,.2,1,1)],'c12':[(.4,0,1,1),(0,.45,1,1)],'c28':[(0,.05,.36,1),(.3,.2,1,1)],'c44':[(0,.3,.42,1),(.85,.3,1,1)],'c47':[(.1,0,.4,1)],'c39':[(.8,0,1,1)],'c10':[(0,0,.45,1)],'c0':[(0,.1,.3,1),(.93,.3,1,1)],'c2':[(0,.12,.38,1),(.38,.3,1,1)],'c46':[(0,.3,.25,1)],'c23':[(.8,0,1,1),(0,0,.12,.2)],'c22':[(0,0,.3,1)],'c26':[(0,0,.35,1)],'c45':[(0,0,.32,1),(.95,0,1,1)],'c6':[(.1,0,.75,1)],'c17':[(.88,.2,1,1)],'c37':[(.05,.3,1,1)],'01-restera':[(.77,.25,.93,1),(0,0,.0,0)],'c33':[(0,.5,.2,1),(.85,.45,1,1)]};OUT={}; fogli=[]
NO={'c3','c9','c13','c15','c19','c21','c27','c29','c30','c34','c35','c43','00-palestra','c42','c4','c24','c1'}
for p in sorted(glob.glob(N+'*/arena.jpg'))+sorted(glob.glob(N+'tv*/sfondo.jpg')):
    k=p.split('/')[-2]
    if k in NO: continue
    im=cv2.imread(p); H,W=im.shape[:2]; b=cv2.resize(im,(880,round(880*H/W)),interpolation=cv2.INTER_AREA); h,w=b.shape[:2]
    hsv=cv2.cvtColor(b,cv2.COLOR_BGR2HSV).astype(int); g=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32)
    var=cv2.GaussianBlur(np.abs(cv2.Laplacian(g,cv2.CV_32F)),(0,0),5)
    verde=(hsv[...,0]>=20)&(hsv[...,0]<=92)&(hsv[...,1]>55)
    if k in('c16','c32'): verde|=((hsv[...,0]<20)|(hsv[...,0]>168))&(hsv[...,1]>90)
    if k in('c20','c12','c41'): verde|=(hsv[...,0]>135)&(hsv[...,0]<176)&(hsv[...,1]>40)
    m=(verde&(var>7)).astype(np.uint8)
    for x0,y0,x1,y1 in ESC.get(k,[]): m[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
    lim=int(h*(.66 if k[:2]!='tv' else .75)); m[lim:]=0
    n,l,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,n):
        x,y,ww,hh,ar=st[i]
        if ar<500 or (y>h*.33 and y+hh>h*.6): m[l==i]=0       # via le macchie piccole e le siepi basse
    if m.sum()<2500: continue
    q=cv2.resize(cv2.dilate(m,np.ones((3,3),np.uint8))*255,(300,round(300*h/w)),interpolation=cv2.INTER_AREA)
    P=Image.new('P',(q.shape[1],q.shape[0])); P.putdata((q>127).astype(np.uint8).ravel().tolist()); P.putpalette([255]*768); bio=io.BytesIO(); P.save(bio,'PNG',bits=1,transparency=bytes([0,255]),optimize=True)
    OUT[k]=base64.b64encode(bio.getvalue()).decode()
    o=b.copy(); o[m>0]=(o[m>0]*.5+np.array([0,0,255])*.5).astype(np.uint8); cv2.putText(o,k,(8,30),0,1,(255,255,255),3); fogli.append(cv2.resize(o,(400,225)))
while len(fogli)%6: fogli.append(np.zeros((225,400,3),np.uint8))
cv2.imwrite('/tmp/fronde.jpg',np.vstack([np.hstack(fogli[i:i+6]) for i in range(0,len(fogli),6)])); json.dump(OUT,open('fronde.json','w')); print(len(OUT),os.path.getsize('fronde.json'))
