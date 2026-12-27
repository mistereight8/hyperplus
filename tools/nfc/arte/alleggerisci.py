# Alleggerisce le figure dei personaggi: 256 colori scelti due volte. La seconda volta i punti venuti peggio (occhi, orecchie, gioielli) contano di piu',
# cosi' i colori rari non virano. Salva solo se guadagna; una figura gia' a tavolozza resta com'e', e cosi' quelle in cui un colore virerebbe a vista (soglia 8).  python3 alleggerisci.py [cartella]    (pip: imagequant)
import glob,os,sys,io,numpy as np,cv2,imagequant
from multiprocessing import Pool
from PIL import Image
def quant(a,n=256):return imagequant.quantize_pil_image(Image.fromarray(a),dithering_level=.85,max_colors=n,min_quality=0,max_quality=100)
def pre(a):return a[...,:3].astype(np.float32)*(a[...,3:]/255.)
def errore(a,q):
    z=np.array(q.convert('RGBA'))[:a.shape[0]];d=pre(z)-pre(a);d=np.dstack([cv2.GaussianBlur(d[...,i],(0,0),2.2) for i in range(3)]);return np.sqrt((d*d).sum(2))       # sfumato: conta la tinta che si vede, non la grana
def fa(f):
    im=Image.open(f);s=os.path.getsize(f)
    if im.mode=='P':return f,s,s,0,0
    a=np.array(im.convert('RGBA'));a[a[...,3]==0]=0;h,w=a.shape[:2];q=quant(a);e0=errore(a,q);R=np.random.default_rng(1);best=(np.sort(e0.ravel())[-400:].mean(),q)
    peso=np.zeros((h,w))
    for giro in range(4):
        e=errore(a,q);peso+=np.where(a[...,3]>200,np.maximum(e-2,0)**2,0)
        if peso.sum()<=0:break
        k=h*w//3;i=R.choice(h*w,k-k%w,p=peso.ravel()/peso.sum());x=a.reshape(-1,4)[i];x=x[np.lexsort((x[:,2],x[:,1],x[:,0]))].reshape(-1,w,4);q=quant(np.vstack([a,x]));m=np.sort(errore(a,q).ravel())[-400:].mean()
        if m<best[0]:best=(m,q)
    q=best[1].crop((0,0,w,h));b=io.BytesIO();q.save(b,'PNG',compress_level=9,optimize=False);d=b.getvalue()
    if len(d)>s*.9 or best[0]>8:return f,s,s,0,0
    open(f,'wb').write(d);return f,s,len(d),float(np.sort(e0.ravel())[-400:].mean()),float(best[0])
if __name__=='__main__':
    D=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.abspath(__file__))+'/../../../Resources/nfc/personaggi'
    with Pool(2) as p:A=p.map(fa,sorted(glob.glob(D+'/**/*.png',recursive=True)),2)
    T=[x for x in A if x[1]!=x[2]];print(len(T),'figure su',len(A),round(sum(x[1] for x in A)/1e6,1),'->',round(sum(x[2] for x in A)/1e6,1),'MB; tinta peggiore',sorted([(round(x[4],1),round(x[3],1),x[0][-28:]) for x in T])[-5:])
