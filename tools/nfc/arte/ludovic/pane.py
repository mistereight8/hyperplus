import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"../nuovi"))
from figura import *
from PIL import Image;import io,base64,json,subprocess,sys
a=pulita('guardia.png');P=np.array([(946,433),(952,434),(962,440),(972,447),(979,451),(990,447.5),(1000,446),(1010,448),(1019,453),(1199,453),(1199,120),(946,120)])
m=np.zeros(a.shape[:2],np.uint8);cv2.fillPoly(m,[np.round(P*16).astype(np.int32)],255,cv2.LINE_AA,4);f=a.astype(np.float32);f[...,:3]*=f[...,3:]/255;f*=m[...,None]/255.
# asse orizzontale, punta a destra
M=cv2.getRotationMatrix2D((985,450),-(90-21.7),1);M[0,2]+=300-985;M[1,2]+=100-450;q=cv2.warpAffine(f,M,(700,200),flags=cv2.INTER_CUBIC);q=np.clip(q,0,255)
xs=np.where((q[...,3]>60).any(0))[0];x1=xs.max();ys=np.where(q[:,x1-240:x1,3].max(1)>60)[0];cy=(ys.min()+ys.max())/2;print(xs.min(),x1,ys.min(),ys.max())
L=238;H=130;de=cv2.warpAffine(q,np.float32([[1,0,-(x1-L)],[0,1,H/2-cy]]),(L+6,H))   # meta' destra, x=0 al centro
W=2*(L+6);o=np.zeros((H,W,4),np.float32)
piena=np.zeros_like(o);piena[:,L+6-24:]=cv2.warpAffine(q,np.float32([[1,0,-(x1-L)+24],[0,1,H/2-cy]]),(L+6+24,H))
alt=cv2.rotate(piena,cv2.ROTATE_180);u=np.clip((np.arange(W)-(W/2-22))/44,0,1)[None,:,None];o=piena*u+alt*(1-u)
al=o[...,3:];r=np.clip(np.where(al>0,np.concatenate([o[...,:3]*255/np.maximum(al,1),al],2),0),0,255).astype(np.uint8)
r=cv2.cvtColor(r,cv2.COLOR_BGRA2RGBA);im=Image.fromarray(r);b=im.getbbox();im=im.crop(b);im=im.resize((round(im.width*.75),round(im.height*.75)),Image.LANCZOS);im.save('pane.png');print(im.size)
sys.path.insert(0,'/tmp/ogg')
from lista import *
def png(S):
    e=io.BytesIO();S.quantize(256,method=Image.FASTOCTREE,dither=Image.FLOYDSTEINBERG).save(e,'PNG');return e.getvalue()
out={'baguette':[1,im.width,im.height,round(-im.width/2/126,3),round(-im.height/2/126,3),round(1/126,5),base64.b64encode(png(im)).decode()]}
P=168
for n,nf in(('pancioco',8),('camembert',1)):
    ims=[]
    for fr in range(nf):
        c=cmd(n,fr,P,'/tmp/ogg/t.raw');subprocess.run(c,check=True);ims.append(Image.frombytes('RGBA',(P,P),open('/tmp/ogg/t.raw','rb').read()))
    bb=[i.getbbox() for i in ims];b=(min(x[0] for x in bb),min(x[1] for x in bb),max(x[2] for x in bb),max(x[3] for x in bb));w,h=b[2]-b[0],b[3]-b[1];S=Image.new('RGBA',(w*nf,h))
    for i,x in enumerate(ims):S.paste(x.crop(b),(i*w,0))
    k=1/(P/2)*L_[n][3] if 0 else 1/(P/2)*{'pancioco':1.28,'camembert':1.2}[n];d=png(S);print(n,w,h,len(d));out[n]=[nf,w,h,round((b[0]-P/2)*k,3),round((b[1]-P/2)*k,3),round(k,5),base64.b64encode(d).decode()]
f='/home/claude/hyperplus/Resources/nfc/oggetti.js';s=open(f).read();import re
for n in out:s=re.sub(r"    "+n+r": \[[^\n]*\n","",s)
s=s.replace('  const dati = {\n','  const dati = {\n'+''.join('    %s: %s,\n'%(n,json.dumps(v)) for n,v in out.items()),1);open(f,'w').write(s)
B=Image.new('RGB',(900,200),'#5a7a9a');B.paste(im,(20,20),im);i=Image.open(io.BytesIO(base64.b64decode(out['pancioco'][6]))).convert('RGBA');B.paste(i.crop((0,0,500,200)),(400,20),i.crop((0,0,500,200)));B.save('b.png')
