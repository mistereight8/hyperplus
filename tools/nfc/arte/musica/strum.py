# strumenti e missaggio per le musiche di Nutria Fight Club
import numpy as np, ctypes as C
from scipy.signal import lfilter, resample_poly, fftconvolve, butter, sosfilt, sosfiltfilt
SR=44100; L=C.CDLL("/home/claude/suono/dsp.so"); fp=C.POINTER(C.c_float)
def p(a): return a.ctypes.data_as(fp)
f32=np.float32
def hz(m): return 440*2**((m-69)/12)
def rng(*k): return np.random.default_rng(abs(hash(tuple(int(round(x*1000)) if not isinstance(x,str) else sum(map(ord,x)) for x in k)))%2**32)
def ks(n,f,seed,br=.6,sm=.5,t60=2,pk=.13,v=1.):
    o=np.zeros(n,f32); L.ks(p(o),n,C.c_float(f),C.c_float(SR),C.c_uint(int(seed)&0xffffffff),*[C.c_float(float(q)) for q in(br,sm,t60,pk,v)]); return o
def lpv(x,cut,q=.8):
    x=np.ascontiguousarray(x,f32).copy(); c=np.ascontiguousarray(np.broadcast_to(cut,x.shape),f32).copy(); L.lpv(p(x),len(x),p(c),C.c_float(q),C.c_float(SR)); return x
def bq(x,t,f,q=.707,g=0,sr=SR):
    w=2*np.pi*f/sr;c,s=np.cos(w),np.sin(w);a=s/2/q;A=10**(g/40)
    if t=="lp":b=[(1-c)/2,1-c,(1-c)/2];d=[1+a,-2*c,1-a]
    elif t=="hp":b=[(1+c)/2,-1-c,(1+c)/2];d=[1+a,-2*c,1-a]
    elif t=="bp":b=[a,0,-a];d=[1+a,-2*c,1-a]
    elif t=="pk":b=[1+a*A,-2*c,1-a*A];d=[1+a/A,-2*c,1-a/A]
    elif t=="ls":r=2*np.sqrt(A)*a;b=[A*(A+1-(A-1)*c+r),2*A*(A-1-(A+1)*c),A*(A+1-(A-1)*c-r)];d=[A+1+(A-1)*c+r,-2*(A-1+(A+1)*c),A+1+(A-1)*c-r]
    else:r=2*np.sqrt(A)*a;b=[A*(A+1+(A-1)*c+r),-2*A*(A-1+(A+1)*c),A*(A+1+(A-1)*c-r)];d=[A+1-(A-1)*c+r,2*(A-1-(A+1)*c),A+1-(A-1)*c-r]
    return lfilter(np.array(b)/d[0],np.array(d)/d[0],x).astype(f32)
def env(n,a,d_end,rel=.02):
    t=np.arange(n)/SR; e=np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d_end-t))/rel) ; return e.astype(f32)
def add(buf,t,x,g=1.):
    i=int(round(t*SR)); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(buf)-i)
    if n>0: buf[i:i+n]+=x[:n]*g
# ---------------------------------------------------------------- batteria (campioni fatti una volta, tre variazioni)
def nz(n,s): return np.random.default_rng(s).uniform(-1,1,n).astype(f32)
def kick(s=0):
    n=int(.42*SR);t=np.arange(n)/SR;f=47+150*np.exp(-t/.028)+900*np.exp(-t/.0025);y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.13)
    y=np.tanh(2.3*y)+.5*bq(nz(n,s),"bp",3800,.8)*np.exp(-t/.004)*3+.35*bq(nz(n,s+9),"bp",1400,1)*np.exp(-t/.009)*2
    y=bq(bq(y,"pk",300,1,-6),"pk",3500,1,4);return y*np.minimum(1,(n-np.arange(n))/2000)*.8
def snare(s=0,v=1):
    n=int(.36*SR);t=np.arange(n)/SR;r=1+.01*(s%3)
    y=np.sin(2*np.pi*(188*r*t+3*(1-np.exp(-t/.01))))*np.exp(-t/.06)+.6*np.sin(2*np.pi*335*r*t)*np.exp(-t/.04)
    x=nz(n,40+s);y=.8*y+1.1*bq(x,"bp",2300,.5)*np.exp(-t/(.075+.03*v))*1.6+.55*bq(x,"hp",5200)*np.exp(-t/.1)+1.4*bq(nz(n,7+s),"hp",1800)*np.exp(-t/.003)
    return np.tanh(1.6*y).astype(f32)*.75
def cembalo(n,s,f0=1):   # sei onde quadre stonate: il metallo dei piatti
    t=np.arange(n)/SR;y=sum(np.sign(np.sin(2*np.pi*f*f0*t+i)) for i,f in enumerate([263,400,421,474,587,845,1123,1381]));return (y/8+.9*nz(n,s)).astype(f32)
def hat(s=0,ap=False):
    n=int((.34 if ap else .07)*SR);t=np.arange(n)/SR;y=bq(bq(cembalo(n,60+s,1.6),"hp",7200),"hp",6000)*np.exp(-t/(.11 if ap else .016+.004*s));return y*.7*np.minimum(1,(n-np.arange(n))/300)
def crash(s=0,d=1.9):
    n=int(d*SR);t=np.arange(n)/SR;x=cembalo(n,80+s,1.3+.13*s);y=bq(x,"hp",3200)*np.exp(-t/(.33*d/1.9))+.5*bq(x,"bp",2300,.6)*np.exp(-t/.16)+1.2*bq(nz(n,s),"hp",6000)*np.exp(-t/.02);return y*.5*np.minimum(1,(n-np.arange(n))/4000)
def ride(s=0):
    n=int(.5*SR);t=np.arange(n)/SR;return (bq(cembalo(n,90+s,2.1),"hp",5200)*np.exp(-t/.13)*.6+.35*np.sin(2*np.pi*5230*t)*np.exp(-t/.05))*.5*np.minimum(1,(n-np.arange(n))/2000)
def tom(f,s=0):
    n=int(.42*SR);t=np.arange(n)/SR;y=np.sin(2*np.pi*np.cumsum(f*(1+.7*np.exp(-t/.02)))/SR)*np.exp(-t/.12)+.5*bq(nz(n,s),"bp",1500,.6)*np.exp(-t/.012)*2;return np.tanh(1.8*y).astype(f32)*.7
def clap(s=0):
    n=int(.28*SR);t=np.arange(n)/SR;y=np.zeros(n,f32)
    for j,q in enumerate([0,.011,.021,.034]):y+=np.where(t>=q,np.exp(-np.maximum(0,t-q)/(.007 if j<3 else .06)),0)*nz(n,20+j+s*7)
    return np.tanh(2*bq(y,"bp",1500,.8)).astype(f32)*.9
def tambo(s=0):
    n=int(.12*SR);t=np.arange(n)/SR;return bq(cembalo(n,130+s,2.7),"hp",8200)*(np.exp(-t/.025)+.5*np.exp(-((t-.03)/.012)**2))*.7
def hey(s=0,base=170,vo=(480,1850,2600),d=.34):
    n=int(d*SR);t=np.arange(n)/SR;y=np.zeros(n,f32);R=np.random.default_rng(s)
    for k in range(12):
        f=base*(1+R.uniform(-.14,.2))*(1.6 if k%4==3 else 1);dl=int(R.uniform(0,.018)*SR);ph=np.cumsum(f*(1.12-.25*t/d))/SR;x=(2*(ph%1)-1)*.8+.35*nz(n,s*31+k)
        z=sum(bq(x,"bp",v*R.uniform(.95,1.08)*(1.1 if k%4==3 else 1),6)*g for v,g in zip(vo,(1,.7,.4)));e=np.minimum(1,t/.018)*np.minimum(1,(d-t)/.12);y[dl:]+=(z*e)[:n-dl]
    return np.tanh(y*.55).astype(f32)
KIT=dict(k=[kick(i) for i in range(3)],s=[snare(i) for i in range(4)],g=[snare(i+4,.2)*.3 for i in range(3)],h=[hat(i) for i in range(4)],o=[hat(i,True) for i in range(2)],c=[crash(0),crash(1)],n=[crash(3,1.1)],r=[ride(i) for i in range(3)],
  t=[tom(165)],m=[tom(118)],f=[tom(82)],p=[clap(i) for i in range(3)],j=[tambo(i) for i in range(3)],y=[hey(i) for i in range(3)])
PAN=dict(k=0,s=0,g=0,h=.35,o=.35,c=-.45,n=.5,r=.45,t=-.3,m=.1,f=.4,p=-.1,j=-.4,y=0); GD=dict(k=1.05,s=.95,g=1,h=.34,o=.3,c=.5,n=.5,r=.32,t=.8,m=.85,f=.9,p=.6,j=.3,y=.7)
# ---------------------------------------------------------------- corde, mantici, fiati
def ampli(x,g=26,lp=4700,mid=5):   # distorsore + cassa, con sovracampionamento
    x=bq(bq(x,"hp",105),"pk",750,.8,mid);y=resample_poly(x,2,1).astype(f32);y=np.tanh(g*y+.12)-np.tanh(.12);y=bq(y,"lp",6500,.7,sr=2*SR);y=np.tanh(1.7*y);y=resample_poly(y,1,2).astype(f32)
    y=bq(bq(y,"hp",82),"hp",70);y=bq(bq(y,"pk",420,1.2,-3.5),"pk",2500,1.1,4.5);return bq(bq(y,"lp",lp,.9),"lp",lp*1.12,.6)
def fisa(m,d,v=1,seed=0,tremolo=13):   # fisarmonica: tre ance stonate, mantice, casse di legno
    n=int((d+.05)*SR);t=np.arange(n)/SR;y=np.zeros(n,f32);R=np.random.default_rng(seed)
    for c,g,o in((0,1,1),(tremolo,.8,1),(-tremolo*.8,.7,1),(3,.35,.5),(-2,.22,2)):
        f=hz(m)*o*2**(c/1200);ph=(f*t+R.uniform())%1;K=int(min(28,15000/f));x=np.zeros(n,f32)
        for h in range(1,K+1):x+=np.sin(2*np.pi*h*(ph))*(np.sin(np.pi*h*.27)/(h**.82))
        y+=x*g
    y=bq(bq(bq(y,"pk",1150,1.1,5),"pk",2900,1.2,4),"lp",6800);e=np.minimum(1,t/.018)**.7*np.minimum(1,np.maximum(0,d+.04-t)/.045)*(1+.12*np.exp(-t/.05));e*=1-.05*np.sin(2*np.pi*4.7*t+seed)
    return y*e*v*.16
def mando(m,d,v=1,seed=0):
    n=int(max(d,.25)*1.5*SR);y=sum(ks(n,hz(m)*2**(c/1200),seed*7+i,.85,.28,1.1,.09,.6) for i,c in enumerate((-4,5)));t=np.arange(n)/SR
    y=bq(bq(bq(y,"hp",220),"pk",620,1.4,5),"pk",3200,1,4);return y*v*np.minimum(1,(n-np.arange(n))/900)
def ottone(m,d,v=1,seed=0,cupo=1.):
    n=int((d+.08)*SR);t=np.arange(n)/SR;R=np.random.default_rng(seed);y=np.zeros(n,f32)
    for k in range(4):
        f=hz(m)*2**((R.uniform(-9,9)-70*np.exp(-t/.02))/1200)*(1+.004*np.sin(2*np.pi*5.4*t+k)*np.minimum(1,np.maximum(0,t-.18)*5));ph=(np.cumsum(f)/SR+R.uniform())%1;y+=2*ph-1
    c=cupo*(hz(m)*1.2+500+4200*v*np.minimum(1,t/.03)*(.42+.58*np.exp(-t/.13)));y=lpv(y,c,.9);e=np.minimum(1,t/.022)*np.minimum(1,np.maximum(0,d+.03-t)/.06)
    return bq(np.tanh(.9*y)*e,"pk",1500,1,3)*v*.42
def organo(m,d,v=1):
    n=int((d+.03)*SR);t=np.arange(n)/SR;ph=2*np.pi*hz(m)*t+.6*np.sin(2*np.pi*6.6*t);y=sum(a*np.sin(r*ph) for r,a in((.5,.7),(1,1),(1.5,.6),(2,.7),(3,.35),(4,.4),(6,.15),(8,.2)))
    e=np.minimum(1,t/.006)*np.minimum(1,np.maximum(0,d+.02-t)/.02)*(1-.18*np.sin(2*np.pi*6.6*t+1));y=y+.35*np.sin(3*ph)*np.exp(-t/.05)*2;return (np.tanh(.75*y)*e*v*.42).astype(f32)
def riverbero(d,lp,seed,pre=.012):
    n=int(d*SR);R=np.random.default_rng(seed);t=np.arange(n)/SR;o=[]
    for c in(0,1):
        x=R.normal(0,1,n)*np.exp(-6.9*t/d);x=lpv(x.astype(f32),lp*(.15+.85*np.exp(-t/(d*.25))),.6);x=bq(x,"hp",220);x=np.concatenate([np.zeros(int(pre*SR)),x]);o.append(x/np.sqrt((x**2).sum()))
    return o
# ---------------------------------------------------------------- pezzo
class Pezzo:
    """Il giro si suona due volte: intro + giro + inizio del secondo giro. Cosi' la giunta e' musica vera, con le sue code."""
    def __init__(s,nome,bpm,quarti,intro,giro,coda=3.2,ott=1):
        s.nome=nome;s.bar=quarti*60/bpm;s.intro=intro;s.giro=giro;s.fine=(intro+giro)*s.bar;s.dur=s.fine+coda;s.n=int((s.dur+3)*SR);s.st={};s.sixt=60/bpm/4;s.kicks=[];s.acc={}
    def st2(s,k):
        if k not in s.st:s.st[k]=[np.zeros(s.n,f32),np.zeros(s.n,f32)]
        return s.st[k]
    def volte(s,b):   # tempo assoluto di una battuta del giro (b<0 = intro), anche nella ripetizione
        o=[(s.intro+b)*s.bar]
        if b>=0 and b*s.bar<6:o.append((s.intro+s.giro+b)*s.bar)
        return [t for t in o if t<s.dur]
    def metti(s,k,b,u,x,g=1,pan=0,sw=0):   # battuta b, u sedicesimi
        l,r=s.st2(k);a=(pan+1)*np.pi/4
        for t in s.volte(b):
            tt=t+u*s.sixt+sw
            for q in getattr(s,'tagli',()):              # dove il pezzo si svuota di colpo le code delle note di prima si fermano sul battere
                T0=(s.intro+q)*s.bar;m=int((T0-tt)*SR)
                if -.02*SR<m<0 and b<q:m=0
                if 0<=m<len(x) and b<q:
                    f=int(.05*SR);x=x[:m+f].copy();x[m:]=x[m:]*np.linspace(1,0,len(x)-m)**2
            add(l,tt,x,g*np.cos(a)*1.414);add(r,tt,x,g*np.sin(a)*1.414)
    def drum(s,b,pat,unita=1.,v=1.):   # pat: "k:x..x...;s:....x" ogni carattere = unita sedicesimi; X accento, x normale, - piano
        for q in pat.split(";"):
            k,z=q.split(":")
            for i,c in enumerate(z):
                if c in".| ":continue
                e=dict(X=1.12,x=.95,o=.78)
                g=e.get(c,.5);R=rng(k,b*100+i);sw=0 if k in"k" else R.uniform(-.004,.005);x=KIT[k][int(R.integers(len(KIT[k])))]
                s.metti("dr" if k!="y" else "hey",b,i*unita,x,GD[k]*g*v*R.uniform(.93,1.05),PAN[k],sw)
                if k=="k":s.kicks+=[t+i*unita*s.sixt for t in s.volte(b)]
