# Sigla: sostituisce la foto dello studio con l arena "Studio sul prato". Da rilanciare dopo ogni importazione di un nuovo ZIP (sistemare i percorsi).
import cv2,numpy as np,subprocess
S='/home/claude/nfc-lanci/demo/Sile.mp4'; W,H=1280,720; T0,T1=35,685
c=cv2.VideoCapture(S); a=cv2.imread('/home/claude/hyperplus/Resources/nfc/scene/c36/arena.jpg')
a=cv2.resize(a,None,fx=1.72,fy=1.72,interpolation=cv2.INTER_LANCZOS4); b=cv2.GaussianBlur(a,(0,0),2); a=cv2.addWeighted(a,1.5,b,-.5,0)
fr=[]
for i in range(576):
    ok,f=c.read()
    if not ok: break
    fr.append(f)
ref=fr[60][60:120,20:100].mean()
out=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1280x720','-r','24','-i','-','-i',S,'-map','0:v','-map','1:a','-c:v','libx264','-preset','slow','-crf','29','-profile:v','high','-level','3.1','-pix_fmt','yuv420p','-vf','scale=out_range=tv','-c:a','aac','-b:a','128k','-movflags','+faststart','-map_metadata','-1','/tmp/sg/Sile.mp4'],stdin=subprocess.PIPE)
for i,f in enumerate(fr):
    if i<104:
        # la foto e' ancora in vista? a destra il cielo blu
        hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV); arancio=(hsv[...,0]>8)&(hsv[...,0]<28)&(hsv[...,1]>150)&(hsv[...,2]>190)
        lim=np.zeros(H,int); wipe=False
        if i>=99:
            rows=[(y,np.where(arancio[y])[0]) for y in list(range(40,110))+list(range(320,430))]
            pt=[(y,x.max()) for y,x in rows if len(x)>8]
            if len(pt)>30:
                k=np.polyfit([p[0] for p in pt],[p[1] for p in pt],1); lim=np.clip(np.polyval(k,np.arange(H))+2,0,W).astype(int); wipe=True
        prato=f[640:680,1150:1270].astype(int); foto=(i<=99) or wipe
        if foto:
            z=1+.035*i/110; w,h=W/z,(T1-T0)/z; x=(a.shape[1]-w)/2; y=(a.shape[0]-h)*.05
            n=cv2.warpAffine(a,np.float32([[z,0,-x*z],[0,z,-y*z]]),(W,T1-T0),flags=cv2.INTER_CUBIC).astype(np.float32)
            n[:260]*=np.linspace(.42,1,260)[:,None,None]   # cielo un po' piu' scuro dietro la scritta
            g=min(1,f[60:120,1180:1260].mean()/ref) if i<40 else 1
            n*=g; F=f[T0:T1].astype(np.float32); m=np.zeros((T1-T0,W),np.float32)
            sk=F[55:300]; bg=(np.median(np.concatenate([sk[:,8:60],sk[:,1225:1272]],1),1)[:,None] if i<96 else BG); BG=bg
            d=np.abs(sk-bg).max(2); m[55:300]=np.clip((d-14)/70,0,1)
            r=n*(1-m[...,None])+F*m[...,None]; o=f.copy(); o[T0:T1]=np.clip(r,0,255)
            for yy in range(T0,T1): o[yy,:lim[yy]]=f[yy,:lim[yy]]
            f=o
    if i in(4,20,60,98,100,101,102,103,106): cv2.imwrite(f'/tmp/sg/{i:03d}.png',cv2.resize(f,(640,360)))
    out.stdin.write(f.tobytes())
out.stdin.close(); out.wait()
g=[cv2.imread(f'/tmp/sg/{i:03d}.png') for i in(4,20,60,98,100,101,102,103,106)]
cv2.imwrite('/tmp/sg/t.jpg',np.vstack([np.hstack(g[k:k+3]) for k in(0,3,6)]))
