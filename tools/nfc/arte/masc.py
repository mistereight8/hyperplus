import io,base64,json
from PIL import Image
OUT={}
import cv2,numpy as np,sys,os,glob
N='/home/claude/hyperplus/Resources/nfc/scene/'
S={ 'c0':'.42,.06 .5,.12 .6,.1','c1':'.35,.04 .45,.06 .55,.04','c2':'.93,.1 .97,.06','c5':'.55,.05 .7,.06 .9,.12','c6':'.95,.14 .9,.1','c7':'.7,.08 .8,.1 .9,.06','c8':'.55,.15 .65,.12 .8,.1 .4,.2','c10':'.6,.07 .67,.06','c11':'.45,.07 .55,.05 .62,.12','c12':'.1,.12 .05,.15','c14':'.3,.17 .45,.15 .6,.14 .2,.18','c15':'.3,.27 .2,.24 .4,.26','c16':'.5,.18 .6,.2 .7,.14','c17':'.35,.12 .5,.15 .7,.12 .85,.1 .15,.15','c18':'.78,.28 .82,.24 .72,.26','c20':'.95,.12 .85,.2','c22':'.95,.12 .9,.05','c23':'.3,.2 .35,.25 .52,.15 .6,.2','c24':'.3,.12 .5,.12 .62,.2 .75,.1','c25':'.3,.12 .5,.2 .7,.18','c26':'.5,.06 .6,.1 .7,.12','c28':'.55,.12 .7,.15 .85,.2 .95,.1','c29':'.5,.1 .6,.12 .9,.12 .8,.1','c30':'.4,.05 .6,.1','c31':'.55,.12 .65,.15 .75,.18','c32':'.2,.05 .45,.12 .6,.12 .35,.1','c33':'.2,.05 .4,.1 .5,.2','c36':'.5,.15 .65,.2 .75,.12 .3,.2','c37':'.62,.08 .75,.05','c38':'.5,.15 .6,.18 .75,.15','c39':'.3,.15 .4,.2 .15,.2 .45,.08','c40':'.35,.08 .45,.1','c41':'.42,.12 .5,.1 .35,.08','c42':'.75,.12 .8,.18','c43':'.45,.2 .55,.2','c44':'.6,.2 .75,.18 .9,.2 .5,.25','c45':'.45,.1 .6,.15 .55,.2 .85,.2','c46':'.45,.05 .55,.08 .5,.04','c47':'.6,.06 .7,.05 .8,.1 .95,.12','01-restera':'.35,.15 .5,.12 .6,.2 .68,.1','02-notte':'.6,.12 .8,.1 .75,.2 .9,.15 .5,.2','03-tempesta':'.3,.12 .5,.1 .65,.2 .7,.05','tv2':'.5,.12 .55,.2 .6,.05','tv3':'.3,.2 .75,.2 .15,.15 .9,.1','tv4':'.3,.15 .45,.12 .2,.1 .8,.08',
 'c48':'.65,.05 .75,.08 .7,.12 .75,.2 .7,.25 .87,.08 .65,.2 .8,.15 .86,.2',
 'c49':' '.join('%.3f,%.3f'%(x,y) for x in(.25,.33,.365,.4,.44,.475,.53,.565,.6,.635,.67,.705,.74,.775,.82,.85,.88) for y in(.13,.17,.23,.28)),
 'c50':'.05,.1 .2,.05 .3,.2 .1,.3 .05,.45 .1,.5 .7,.05 .75,.12 .8,.25 .97,.15 .97,.3 .6,.03 .4,.03 .25,.2 .13,.6',
 'c51':'.4,.05 .5,.08 .45,.15 .55,.2 .7,.05 .72,.12 .42,.23',
 'c52':'.8,.3 .8,.4 .87,.25 .87,.35 .9,.4 .95,.35 .97,.4 .74,.36 .85,.42 .91,.36',
 'c53':'.05,.03 .15,.1 .3,.15 .25,.2 .4,.25 .13,.25 .72,.28 .6,.31 .48,.25 .95,.25 .62,.02',
 'c55':'.45,.05 .5,.1 .55,.05 .6,.1 .5,.2 .55,.25 .6,.2 .5,.3 .55,.32 .47,.24 .62,.03',
 'c56':'.3,.1 .25,.25 .1,.3 .15,.38 .2,.33 .35,.3 .45,.2 .5,.1 .6,.05 .55,.2 .8,.05 .9,.1 .85,.15 .97,.1 .05,.4 .3,.37 .4,.36 .45,.05',
 'c57':'.4,.05 .5,.1 .6,.05 .7,.1 .8,.05 .95,.05 .3,.13 .35,.2 .3,.3 .45,.25 .5,.2 .4,.15 .95,.17 .85,.13 .55,.28',
 'c58':'.45,.05 .55,.1 .7,.05 .9,.05 .6,.2 .55,.3 .75,.3 .8,.25 .9,.15 .47,.3 .6,.4 .72,.38 .55,.42 .53,.2 .63,.12 .66,.42 .46,.4 .78,.33',
 'c60':'.1,.05 .3,.05 .5,.1 .7,.05 .9,.05 .4,.2 .6,.25 .3,.3 .5,.35 .65,.38 .02,.2 .03,.27 .97,.25 .85,.2 .45,.42 .55,.4 .7,.3 .35,.35 .2,.15 .08,.12 .5,.27 .96,.3',
 'c59':'.4,.05 .5,.05 .6,.05 .3,.2 .2,.2 .1,.35 .05,.42 .2,.4 .25,.3 .75,.05 .85,.1 .95,.1 .9,.2 .8,.2 .25,.47 .15,.48 .35,.12 .97,.03',
 'c62':'.45,.03 .55,.05 .65,.05 .75,.04 .85,.08 .9,.12 .93,.08 .16,.2 .14,.3 .12,.2 .16,.38 .1,.26 .15,.25',
 'c63':'.15,.02 .2,.06 .3,.05 .4,.07 .5,.1 .6,.12 .7,.05 .75,.2 .8,.05 .45,.03 .9,.03 .65,.17 .72,.24 .27,.02 .36,.03 .58,.06',
 'c65':'.05,.05 .1,.1 .15,.15 .08,.3 .1,.45 .45,.05 .5,.1 .6,.15 .7,.1 .8,.15 .9,.1 .85,.3 .8,.35 .95,.05 .78,.4 .65,.03 .12,.25 .03,.12 .88,.2',
 'c66':'.4,.04 .5,.08 .6,.06 .65,.13 .7,.25 .7,.4 .68,.2 .67,.32 .55,.13 .7,.15 .69,.45 .45,.03',
 'c67':'.2,.05 .3,.08 .4,.05 .5,.1 .6,.05 .7,.1 .8,.08 .9,.05 .95,.15 .92,.25 .97,.3 .95,.36 .03,.02 .12,.08 .8,.2 .15,.14 .06,.25 .75,.15 .9,.15 .98,.2',
 'c68':'.1,.03 .2,.06 .3,.03 .35,.12 .4,.2 .45,.25 .38,.25 .43,.33 .35,.2 .4,.06 .3,.1 .47,.3 .25,.02 .4,.12 .44,.18',
 'c70':'.02,.02 .05,.15 .1,.2 .2,.05 .2,.15 .3,.08 .3,.2 .4,.05 .4,.15 .5,.05 .5,.2 .6,.03 .6,.2 .7,.05 .7,.18 .75,.24 .8,.05 .8,.12 .9,.05 .9,.18 .97,.1 .97,.02 .05,.03 .12,.12',
 'c61':'.3,.08 .37,.05 .45,.05 .5,.08 .6,.05 .7,.05 .76,.1 .3,.2 .25,.25 .35,.25 .6,.12 .65,.2 .7,.25 .75,.28 .8,.25 .57,.2 .2,.22 .38,.13 .67,.1 .55,.12 .82,.2 .72,.33',
 'c54':'.02,.15 .05,.2 .12,.18 .15,.22 .05,.28 .12,.03 .04,.05 .11,.28'}
ALLARGA={'c48':[(.585,0,.8,.24)]}
FUORI={'c49':[(.8,0,.912,1),(.325,0,.385,.172),(.617,0,.677,.172),(0,.36,1,1)],'c48':[(0,0,.56,1),(0,.33,1,1)],'c52':[(0,0,.65,1),(0,.5,1,1)],'c54':[(.171,0,1,1),(0,.36,1,1)],'c53':[(0,.345,1,1)],'c51':[(0,.27,1,1)],'c55':[(0,.36,1,1)],'c56':[(0,.47,1,1)],'c57':[(0,.35,1,1)],'c58':[(0,0,.41,1),(0,.56,1,1)],'c59':[(0,.62,1,1)],'c60':[(0,.437,1,1),(.062,.288,.186,1),(.816,.29,.944,1)]}
SOLO=[a for a in sys.argv[2:] if a in S]        # python3 masc.py 3 c48 c49: solo quelle (il resto di cielo.js resta com'e')
if SOLO: S={k:S[k] for k in SOLO}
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
    for x0,y0,x1,y1 in FUORI.get(k,[]): r[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]=0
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
        if ar<h*w*.05 and (c[2]>cs[2]-12 and c[1]<max(cs[1]+25,95) or SOLO and c[2]>cs[2]-25 and (c[0]<25 or c[0]>160)): r[l==i]=1      # nei tramonti arancioni conta solo che siano chiare
    for x0,y0,x1,y1 in ALLARGA.get(k,[]):       # cielo che filtra attorno alle foglie: ci arriva solo da vicino
        hs=hsv.astype(int); a=((hs[...,0]<13)|(hs[...,0]>135))&(hs[...,2]>120); z=np.zeros_like(r); z[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]=1
        r[(cv2.dilate(r,np.ones((25,25),np.uint8))>0)&a&(z>0)]=1
        n,l,st,_=cv2.connectedComponentsWithStats(1-r,connectivity=4)
        for i in range(1,n):
            if st[i,4]<260 and z[l==i].all(): r[l==i]=1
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
