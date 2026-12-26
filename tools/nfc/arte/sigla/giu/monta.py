# 707 fotogrammi: studio, volo, tunnel, caverna, sigla di prima
import cv2,numpy as np,os,subprocess,sys
I='/home/claude/intro/';G=I+'giu/';A='/tmp/giu-tutti';os.makedirs(A,exist_ok=True);H,W=720,1280
yy,xx=np.mgrid[35:685,0:1280].astype(np.float32);r=np.hypot((xx-640)*.92,(yy-360)*1.15);vig=(1-.50*np.clip((r-330)/470,0,1)**1.4)[...,None]
rn=np.random.default_rng(1);gr=[cv2.GaussianBlur(rn.standard_normal((650,1280)).astype(np.float32),(0,0),.8)*2.6 for _ in range(6)]
def ss(x,a,b):
    u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)
def quadro(f,cart,g=1.0,lampo=0.0,con=1.10):
    m=cv2.imread(f'{G}{cart}/{f:03d}.ppm')
    if g>0: # grana del campionamento: mediana dove il punto e' isolato, poi una passata leggera
        md=cv2.medianBlur(m,3);k=np.clip((np.abs(m.astype(np.int16)-md).max(2,keepdims=True)-10)/22.,0,1)*g;p=(m*(1-k)+md*k).astype(np.uint8);p=cv2.fastNlMeansDenoisingColored(p,None,5,5,3,11);m=cv2.addWeighted(p,g,m,1-g,0)
    m=cv2.resize(m,(1280,650),interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    if g>0:
        s=cv2.GaussianBlur(m,(0,0),1.3);q=m+(m-s)*.45*g;l=q@np.array([.114,.587,.299],np.float32);q=l[...,None]+(q-l[...,None])*(1+.16*g);q=(q-60)*(1+(con-1)*g)+60-3*g;q=q*(1-g+g*vig)+gr[f%6][...,None]*g;m=q
    if lampo>0:m=m*(1-lampo)+np.array([150,222,255],np.float32)*lampo
    o=np.empty((H,W,3),np.uint8);o[:]=(14,5,9);o[35:685]=np.clip(m,0,255);return o
def metti(n,im):cv2.imwrite(f'{A}/{n:03d}.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,96])
def copia(n,p):
    m=cv2.imread(p);assert m is not None,p
    if m.shape[1]!=1280:m=cv2.resize(m,(1280,720),interpolation=cv2.INTER_AREA)
    metti(n,m)
for n in range(0,56):copia(n,f'{I}fa/{n:03d}.jpg')
for n in range(56,125):copia(n,f'{G}vol/{n:03d}.jpg')
for n in range(125,184):metti(n,quadro(n,'tunq',lampo=[0,.10,.34,.72][max(0,n-180)] if n>180 else 0,con=1.16))
for n in range(184,236):metti(n,quadro(n,'cav',g=1-ss(n/24,9.3,9.78),lampo=[.92,.66,.42,.24,.12,.05][n-184] if n<190 else 0,con=1.14))
for n in range(236,242):copia(n,f'{G}pre/{n-131}.jpg')
for n in range(242,707):
    p=f'{I}ed/{n-131:03d}.png';copia(n,p if os.path.exists(p) else f'{I}fs/{n-131:03d}.jpg')
subprocess.check_call(f'''ffmpeg -v error -y -framerate 24 -i {A}/%03d.jpg -i {G}sigla.wav -map 0:v -map 1:a -vf "scale=1280:720:in_range=full:out_range=tv,format=yuv420p,setsar=1" -c:v libx264 -preset slow -crf 28 -x264-params "zones=0,73,b=1.45" -maxrate 9M -bufsize 9M -profile:v high -level 3.1 -pix_fmt yuv420p -r 24 -c:a aac -b:a 128k -movflags +faststart -map_metadata -1 {I}Sile-discesa.mp4''',shell=True)
print(os.path.getsize(I+'Sile-discesa.mp4'))
