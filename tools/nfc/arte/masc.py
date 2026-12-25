import io,base64,json
from PIL import Image
OUT={}
import cv2,numpy as np,sys,os,glob
N='/home/claude/hyperplus/Resources/nfc/scene/'
S={ 'c0':'.42,.06 .5,.12 .6,.1','c1':'.35,.04 .45,.06 .55,.04','c2':'.93,.1 .97,.06','c5':'.55,.05 .7,.06 .9,.12','c6':'.95,.14 .9,.1','c7':'.7,.08 .8,.1 .9,.06','c8':'.55,.15 .65,.12 .8,.1 .4,.2','c10':'.6,.07 .67,.06','c11':'.45,.07 .55,.05 .62,.12','c12':'.1,.12 .05,.15','c14':'.3,.17 .45,.15 .6,.14 .2,.18','c15':'.3,.27 .2,.24 .4,.26','c16':'.5,.18 .6,.2 .7,.14','c17':'.35,.12 .5,.15 .7,.12 .85,.1 .15,.15','c18':'.78,.28 .82,.24 .72,.26','c20':'.95,.12 .85,.2','c22':'.95,.12 .9,.05','c23':'.3,.2 .35,.25 .52,.15 .6,.2','c24':'.3,.12 .5,.12 .62,.2 .75,.1','c25':'.3,.12 .5,.2 .7,.18','c26':'.5,.06 .6,.1 .7,.12','c28':'.55,.12 .7,.15 .85,.2 .95,.1','c29':'.5,.1 .6,.12 .9,.12 .8,.1','c30':'.4,.05 .6,.1','c31':'.55,.12 .65,.15 .75,.18','c32':'.2,.05 .45,.12 .6,.12 .35,.1','c33':'.2,.05 .4,.1 .5,.2','c36':'.5,.15 .65,.2 .75,.12 .3,.2','c37':'.62,.08 .75,.05','c38':'.5,.15 .6,.18 .75,.15','c39':'.3,.15 .4,.2 .15,.2 .45,.08','c40':'.35,.08 .45,.1','c41':'.42,.12 .5,.1 .35,.08','c42':'.75,.12 .8,.18','c43':'.45,.2 .55,.2','c44':'.6,.2 .75,.18 .9,.2 .5,.25','c45':'.45,.1 .6,.15 .55,.2 .85,.2','c46':'.45,.05 .55,.08 .5,.04','c47':'.6,.06 .7,.05 .8,.1 .95,.12','01-restera':'.35,.15 .5,.12 .6,.2 .68,.1','02-notte':'.6,.12 .8,.1 .75,.2 .9,.15 .5,.2','03-tempesta':'.3,.12 .5,.1 .65,.2 .7,.05','tv2':'.5,.12 .55,.2 .6,.05','tv3':'.3,.2 .75,.2 .15,.15 .9,.1','tv4':'.3,.15 .45,.12 .2,.1 .8,.08'}
T=float(sys.argv[1]) if len(sys.argv)>1 else 3
os.makedirs('m',exist_ok=True); fogli=[]
for k,v in S.items():
    p=N+k+('/sfondo.jpg' if k[:2]=='tv' else '/arena.jpg'); im=cv2.imread(p); H,W=im.shape[:2]
    b=cv2.resize(im,(880,round(880*H/W)),interpolation=cv2.INTER_AREA); h,w=b.shape[:2]
    lab=cv2.cvtColor(cv2.bilateralFilter(b,7,28,5),cv2.COLOR_BGR2LAB)
    # barriera: bordi forti e colori di foglie/muri (verde o piu' scuri del cielo)
    g=cv2.cvtColor(cv2.GaussianBlur(b,(3,3),0),cv2.COLOR_BGR2GRAY).astype(np.float32); G=np.hypot(cv2.Sobel(g,3,1,0),cv2.Sobel(g,3,0,1)) if False else np.hypot(cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1))
    m=np.zeros((h+2,w+2),np.uint8); m[1:-1,1:-1][cv2.dilate((G>T*26).astype(np.uint8),np.ones((2,2),np.uint8))>0]=1
    fermi=m.copy()
    for s in v.split():
        x,y=map(float,s.split(',')); x,y=int(x*w),int(y*h)
        # il seme si sposta sul punto libero piu' vicino
        yy,xx=np.where(m[1:-1,1:-1][max(0,y-22):y+22,max(0,x-22):x+22]==0)
        if not len(yy): continue
        yy+=max(0,y-22); xx+=max(0,x-22); i=np.argmin((yy-y)**2+(xx-x)**2)
        cv2.floodFill(lab,m,(int(xx[i]),int(yy[i])),0,(T,T,T),(T,T,T),4|(2<<8)|cv2.FLOODFILL_MASK_ONLY)
    r=(m[1:-1,1:-1]==2).astype(np.uint8)
    r[int(h*(.62 if k[:2]!='tv' else .7)):]=0
    r=cv2.morphologyEx(r,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); r=cv2.morphologyEx(r,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(r); 
    for i in range(1,n):
        if st[i,4]<120: r[l==i]=0
    # nuvole dipinte dentro al cielo: buchi chiari e poco saturi, si riempiono; lanterne, corde e gru no
    if r.sum()<300: print('vuoto',k); continue
    hsv=cv2.cvtColor(b,cv2.COLOR_BGR2HSV); cs=np.median(hsv[r>0],axis=0); n,l,st,_=cv2.connectedComponentsWithStats(1-r,connectivity=4)
    for i in range(1,n):
        x,y,ww,hh,ar=st[i]
        if y+hh>=h-1: continue
        c=hsv[l==i].mean(0)
        if c[2]>cs[2]-12 and c[1]<max(cs[1]+25,95) and ar<h*w*.05: r[l==i]=1
    q=cv2.erode(r,np.ones((3,3),np.uint8)); q=cv2.resize(q*255,(440,round(440*h/w)),interpolation=cv2.INTER_AREA)
    med=b[r>0].mean(0)[::-1]; notte=int(med.mean()<84)
    P=Image.new('P',(q.shape[1],q.shape[0])); P.putdata((q>127).astype(np.uint8).ravel().tolist()); P.putpalette([255]*6+[0]*(768-6)); bio=io.BytesIO(); P.save(bio,'PNG',bits=1,transparency=bytes([0,255]),optimize=True)
    yy,xx=np.where(cv2.erode(q,np.ones((9,9),np.uint8))>200); rng=np.random.default_rng(3); st2=[]
    if notte and len(yy)>50:
        for j in rng.choice(len(yy),46,replace=len(yy)<46): st2+= [round(float(xx[j]/q.shape[1]),3),round(float(yy[j]/q.shape[0]),3)]
    OUT[k]=[base64.b64encode(bio.getvalue()).decode(),'%02x%02x%02x'%tuple(int(v) for v in med),notte,st2]
    cv2.imwrite('m/'+k+'.png',r*255)
    o=b.copy(); o[r>0]=(o[r>0]*.45+np.array([255,0,255])*.55).astype(np.uint8); cv2.putText(o,k,(8,30),0,1,(255,255,255),3); fogli.append(cv2.resize(o,(440,247)))
while len(fogli)%5: fogli.append(np.zeros((247,440,3),np.uint8))
cv2.imwrite('/tmp/cielo.jpg',np.vstack([np.hstack(fogli[i:i+5]) for i in range(0,len(fogli),5)]))

json.dump(OUT,open('cielo.json','w'),separators=(',',':')); print(os.path.getsize('cielo.json'),{k:v[1:3] for k,v in OUT.items()})
