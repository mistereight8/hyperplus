import sys,glob,os,numpy as np,json
from scipy.io import wavfile
from scipy.signal import lfilter
import warnings;warnings.filterwarnings("ignore")
D=(sys.argv+["wav"])[1]
def kw(x,sr):
    # filtro K (BS.1770) a sr qualsiasi
    f0,G,Q=1681.974450955533,3.999843853973347,0.7071752369554196
    K=np.tan(np.pi*f0/sr);Vh=10**(G/20);Vb=Vh**0.4996667741545416;a0=1+K/Q+K*K
    y=lfilter([(Vh+Vb*K/Q+K*K)/a0,2*(K*K-Vh)/a0,(Vh-Vb*K/Q+K*K)/a0],[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0],x)
    f0,Q=38.13547087602444,0.5003270373238773;K=np.tan(np.pi*f0/sr);a0=1+K/Q+K*K
    return lfilter([1,-2,1],[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0],y)
def fin(y,sr,w):
    n=int(w*sr);c=np.cumsum(np.concatenate([[0],np.pad(y,(0,n))**2]));return -0.691+10*np.log10(max(1e-12,np.max(c[n:]-c[:-n])/n))
def mis(f):
    sr,x=wavfile.read(f);x=x.astype(np.float64);y=kw(x,sr)
    X=np.abs(np.fft.rfft(x))**2;fr=np.fft.rfftfreq(len(x),1/sr)
    e=np.convolve(np.abs(x),np.ones(44)/44,'same');att=np.argmax(e>0.9*e.max())/sr*1000
    act=np.where(e>e.max()*10**(-40/20))[0]
    return dict(dur=len(x)/sr,att40=act[-1]/sr,peak=20*np.log10(abs(x).max()+1e-9),rms=20*np.log10(np.sqrt(np.mean(x**2))+1e-9),L100=fin(y,sr,.1),L400=fin(y,sr,.4),dc=abs(x.mean()),att=att,cen=float((X*fr).sum()/X.sum()),sub=float(X[fr<120].sum()/X.sum()),ini=abs(x[0]),fine=np.abs(x[-20:]).max(),salto=np.abs(np.diff(x[-400:])).max()),x
if __name__=="__main__":
    G={}
    for f in sorted(glob.glob(D+"/*.wav")):
        n=os.path.basename(f)[:-4];m,x=mis(f);G.setdefault(n.split(".")[0],[]).append((n,m,x))
    print(f"{'suono':34s}n  dur  -40dB peak  L100  L400  attms  centr  <120  bordi   diff")
    R={}
    for k,l in G.items():
        a=lambda q:np.mean([m[q] for _,m,_ in l])
        # quanto sono diverse le variazioni: 1 - correlazione massima dello spettrogramma log
        d=9
        def sp(x):
            n=min(len(v[2]) for v in l);x=x[:n];W=512;q=np.array([np.abs(np.fft.rfft(x[i:i+W]*np.hanning(W))) for i in range(0,max(1,n-W),256)]);return np.log(q+1e-3).ravel()
        if len(l)>1:
            S=[sp(v[2]) for v in l];d=min(np.sqrt(np.mean((S[i]-S[j])**2))*8.686 for i in range(len(S)) for j in range(i))
        R[k]={q:float(a(q)) for q in l[0][1]}
        print(f"{k:34s}{len(l)} {a('dur'):5.2f} {a('att40'):5.2f} {max(m['peak'] for _,m,_ in l):6.1f} {a('L100'):6.1f} {a('L400'):6.1f} {a('att'):6.1f} {a('cen'):6.0f} {a('sub'):5.2f} {max(max(m['ini'],m['fine']) for _,m,_ in l):.4f} {'' if len(l)<2 else f'{d:.1f}dB'}")
    print("DC max",max(m['dc'] for l in G.values() for _,m,_ in l))
    json.dump(R,open("/home/claude/suono/misure.json","w"))
