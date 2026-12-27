# Sigla del pozzo, 702 fotogrammi: studio, volo, scavo, caverna, quattro lotte senza stacchi, titolo in fondo
import sys
src=open('/home/claude/intro/giu/monta.py').read().split("for n in range(0,56)")[0].replace('/tmp/giu-tutti','/tmp/pozzo-tutti');exec(src)
TA=[10.8652,14.0469,17.6833,21.3195];TB=[12.6833,16.3196,19.9559,23.5922]
def pieno(t):
    if t<TA[0]:return ss(t,9.3,9.78)
    for i in range(4):
        if t<TB[i]:return max(1-ss(t,TA[i],TA[i]+.42),ss(t,TB[i]-.42,TB[i]-.02))
        if i<3 and t<TA[i+1]:return 1.
    return 1.
def grezzo(k,i):
    o=np.empty((H,W,3),np.uint8);o[:]=(14,5,9);o[35:685]=cv2.imread(f'{G}gra/{k}_{i:03d}.jpg');return o
TAR={}
def targa(o,k,i):
    if i<0:return o
    i=min(i,12)
    if (k,i) not in TAR:
        t=cv2.imread(f'{G}gra/t{k}_{i:02d}.png',cv2.IMREAD_UNCHANGED).astype(np.float32);TAR[k,i]=(t[...,:3],t[...,3:]/255)
    c,a=TAR[k,i];f=o.astype(np.float32);f[35:685]=(f*(1-a)+c*a)[35:685];return f.astype(np.uint8)
PIENE=[(0,236,260,184),(1,305,336,262),(2,392,423,340),(3,479,510,428)]
solo='solo' in sys.argv
if not solo:
    for n in range(0,56):copia(n,f'{I}fa/{n:03d}.jpg')
    for n in range(56,125):copia(n,f'{G}vol/{n:03d}.jpg')
    for n in range(125,184):metti(n,quadro(n,'tunq',lampo=[0,.10,.34,.72][max(0,n-180)] if n>180 else 0,con=1.16))
    for n in range(566,702):
        p=f'{I}ed/{n-126:03d}.png';copia(n,p if os.path.exists(p) else f'{I}fs/{n-126:03d}.jpg')
for n in range(184,566):
    q=next((x for x in PIENE if x[1]<=n<=x[2]),None)
    if q:o=grezzo(q[0],n-q[3])
    else:o=quadro(n,'poz',g=1-pieno(n/24),lampo=[.92,.66,.42,.24,.12,.05][n-184] if n<190 else 0,con=1.14)
    for k,a,b,_ in PIENE:
        if a<=n<=b+7:o=targa(o,k,min(n-a-1,(b+6-n)*2 if n>b-5 else 99))
    metti(n,o)
A2=G+'sigla2.wav'
subprocess.check_call(f'''ffmpeg -v error -y -framerate 24 -i {A}/%03d.jpg -i {A2} -map 0:v -map 1:a -vf "scale=1280:720:in_range=full:out_range=tv,format=yuv420p,setsar=1" -c:v libx264 -preset slow -crf 28 -x264-params "zones=0,73,b=1.45" -maxrate 9M -bufsize 9M -profile:v high -level 3.1 -pix_fmt yuv420p -r 24 -c:a aac -b:a 128k -movflags +faststart -map_metadata -1 {I}Sile-pozzo.mp4''',shell=True)
print(os.path.getsize(I+'Sile-pozzo.mp4'))
