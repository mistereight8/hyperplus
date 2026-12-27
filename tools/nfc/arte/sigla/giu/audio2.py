# Colonna sonora della sigla lunga (702 fotogrammi, 29,25 s) -> sigla2.wav. Fino a 10,82 s e' sigla.wav tale e quale.
# Suoni del gioco: aud/gioco.js li rende da Resources/nfc/suono.js (per rifarli: cancella aud/g*.f32).
import numpy as np,wave,os,subprocess
from scipy.signal import butter,sosfilt,sosfiltfilt,oaconvolve
from scipy.ndimage import maximum_filter1d,minimum_filter1d,uniform_filter1d
G='/home/claude/intro/giu/';sr=44100;N=int(29.25*sr);T=np.arange(N)/sr;r=np.random.default_rng(11)
BT=.45454;B=lambda n:.41+BT*n;S=lambda t:int(round(t*sr));asse=lambda d:np.arange(S(d))/sr
def leggi(p):
    w=wave.open(p);return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
def ss(x,p,q):u=np.clip((x-p)/(q-p),0,1);return u*u*(3-2*u)
def fil(x,f,tipo,o=2):return sosfilt(butter(o,f,tipo,fs=sr,output='sos'),x,axis=0)
def bp(x,lo,hi,o=2):return fil(x,[lo,hi],'band',o)
def lp(x,f,o=2):return fil(x,f,'low',o)
def nst(n):return r.standard_normal((n,2))*.8+r.standard_normal((n,1))*.6      # rumore stereo con centro comune: tiene in mono
def metti(o,t,x,pan=0.,g=1.):
    x=np.asarray(x)*g
    if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    i=S(t);n=min(len(x),len(o)-i);o[i:i+n]+=x[:n]
z=lambda:np.zeros((N,2))
a=leggi('/tmp/sig/a.wav');vec=leggi(G+'sigla.wav')

# ---------------------------------------------------------------- dove sta la camera: 1 = dentro la nicchia, 0 = nel pozzo
VIAGGI=[(B(23),B(27),1.),(B(30),B(35),.88),(B(38),B(43),.76)];GIU=(B(46),B(51))
vic=np.ones(N)
for u,p,_ in VIAGGI:vic*=1-ss(T,u-.02,u+.55)*(1-ss(T,p-.50,p-.01))
vic*=1-ss(T,GIU[0]-.02,GIU[0]+.55)*(T<GIU[1]-.03)

# ---------------------------------------------------------------- musica: battute dell'originale, stesso reticolo di battiti
A=lambda b:5.41+BT*b                                                          # battito b dell'originale (0 = battuta vuota, 4 = tema)
#      dove da battiti (prima il seguito naturale di cio' che suona fino a 10,86; poi il giro 4-8-12-16; l'ultima battuta mescola due meta')
PEZZI=[(23,16,4),(27,4,4),(31,8,4),(35,12,4),(39,16,4),(43,4,4),(47,10,2),(49,18,2)]
ANT=-.022                                                                     # nell'originale l'attacco e' 15-38 ms dopo il battito: anticipo, cosi' cade sull'arrivo in nicchia
mu=z();h=S(.010);ant=.014                                                     # si incrocia 14 ms prima del battito: l'attacco resta intero
lo=sosfiltfilt(butter(3,260,'low',fs=sr,output='sos'),a.mean(1));prec=None;giunte=[]
for k,(n,b,q) in enumerate(PEZZI):
    c=S(B(n)-ant+ANT);d=S(A(b)-ant);lag=0
    if prec is not None:                                                      # la nota tenuta di basso si riattacca in fase
        w=S(.014);rif=lo[prec+c-w:prec+c+w];lag=max(range(-S(.0065),S(.0065)+1,4),key=lambda l:float(np.dot(rif,lo[d+l-w:d+l+w])/(np.linalg.norm(lo[d+l-w:d+l+w])+1e-9)))
    prec=d+lag-c;fine=S(B(n+q)-ant+ANT);pre=S(.03) if k==0 else h;x=a[c-pre+prec:fine+h+prec].copy();en=np.ones(len(x));v=np.sin(np.linspace(0,np.pi/2,2*h))**2;en[:2*h]=v
    en[-2*h:]*=1-v;mu[c-pre:fine+h]+=x*en[:,None];giunte.append((round(c/sr,3),round(lag/sr*1000,1)))
for n in (27,43):                                                             # la rincorsa originale che lancia il tema
    x=a[S(7.0):S(7.0)+S(.235)]*np.minimum(1,np.arange(S(.235))/200)[:,None];x=x*np.minimum(1,np.arange(len(x))[::-1]/500)[:,None];metti(mu,B(n)-.228+ANT,fil(x,300,'high'),g=.9)
i0,i1=S(22.66),S(23.50);u=np.arange(i1-i0)/(i1-i0);pos=i0+np.cumsum(1-.72*u**1.5);mu[i0:i1]=np.stack([np.interp(pos,np.arange(N),mu[:,c]) for c in (0,1)],1)   # il nastro cade insieme alla camera
SM=-.036                                                                      # il colpo finale della musica cade sull'impatto a 24,02
x=a[S(A(20)-ant):].copy();x[:300]*=np.linspace(0,1,300)[:,None]
fin=z();metti(fin,B(51)-ant+SM,x)
mu*=1.62;fin*=1.62

# ---------------------------------------------------------------- grotta (riverbero)
def grotta(d,chiaro,seme):
    q=np.random.default_rng(seme);n=S(d);t=np.arange(n)/sr;x=q.standard_normal((n,2))*.75+q.standard_normal((n,1))*.6
    y=lp(x,chiaro,1)*np.exp(-6.2*t/d)[:,None]+lp(x,700,1)*np.exp(-4.6*t/d)[:,None]*.6;y*=np.minimum(1,t/.012)[:,None]
    for i,(g_,k_) in enumerate(((.031,5),(.053,4),(.089,3.4),(.137,2.6),(.211,1.8))):y[S(g_)]+=k_*np.array([1,.8] if i%2 else [.8,1])
    y*=np.minimum(1,(n-np.arange(n))/2000)[:,None];return y/np.sqrt((y**2).sum(0))
IR=grotta(2.1,3200,3);riv=lambda x:.42*np.stack([oaconvolve(fil(x,190,'high')[:,c],IR[:,c])[:N] for c in (0,1)],1)   # i bassi restano asciutti: niente rimbombo
v1=vic[:,None]

# ---------------------------------------------------------------- suoni del gioco, vicini o lontani
if not all(os.path.exists(G+f'aud/g{n}.f32') for n in (1,2,3,4)):subprocess.check_call(['node',G+'aud/gioco.js'])
gst=[np.fromfile(G+f'aud/g{n}.f32','<f4').reshape(-1,2)[:N].astype(float) for n in (1,2,3,4)]
gst[0][S(326/24-.02):]*=1.12;gst[2][:S(20.8)]*=1.55                              # i pugni di Giulio sono piccoli: piu' avanti
gst[2]*=(1-.42*ss(T,20.98,21.25))[:,None]
tutti=gst[0]+gst[1]+gst[2];gi=tutti*v1**1.4;lont=lp(tutti,520,2)*(1-v1)*.40;lont*=(1-ss(T,22.9,23.4))[:,None]
def macerie(o,t0,n,g,dur,lo_=250,hi_=3800):                                      # muro (418), plotter (501), titolo
    for _ in range(n):
        q=asse(.08);metti(o,t0+r.random()**1.5*dur,bp(r.standard_normal(len(q)),lo_*(1+r.random()),hi_*(.4+.6*r.random()))*np.exp(-q*(45+40*r.random())),r.uniform(-.8,.8),g*(.4+.6*r.random()))
mac=z();macerie(mac,418/24+.03,55,.20,.85);macerie(mac,501/24+.05,55,.17,1.0,700,7000)
gi+=mac*v1;lont+=lp(mac,600)*(1-v1)*.5

# ---------------------------------------------------------------- chitarra di Giulio: corde Karplus-Strong + saturazione, in Mi bemolle (nota tenuta del tema)
def corda(f,d,seme,smorza):
    q=np.random.default_rng(seme);P=int(sr/f);n=S(d*1.02)+P*2;y=np.zeros(n);e=q.uniform(-1,1,P+1);e=np.convolve(e,[.25,.5,.25],'same');e=e-np.roll(e,int(P*.17));e-=e.mean();y[:P+1]=e
    for i in range(P+1,n,P):
        m=min(P,n-i);y[i:i+m]=smorza*.5*(y[i-P:i-P+m]+y[i-P-1:i-P-1+m])
    return np.interp(np.arange(S(d))*(f*(P+.5)/sr),np.arange(n),y)
def chit(note,d,seme,spinta=7.,muta=0.,curva=None):
    s=[]
    for lato in (0,1):
        x=sum(corda(f*(1+(.0012 if lato else -.0012)),d*1.05,seme+17*i+100*lato,.93 if muta else .9975) for i,f in enumerate(note))/len(note)
        if curva is not None:x=np.interp(np.cumsum(curva(np.arange(S(d))/sr)),np.arange(len(x)),x)
        x=x[:S(d)];x=fil(x,110,'high',1)*3;x=np.tanh(x*spinta)+.25*np.tanh(x*spinta*2.5+.4);x-=x.mean()
        x=lp(fil(x,75,'high'),4300,3);x=x+.5*bp(x,1400,3200,1);t=np.arange(len(x))/sr
        s.append(x*np.minimum(1,t/.002)*(np.exp(-t*muta) if muta else 1)*np.minimum(1,(d-t)/.04))
    L,R=s;return np.stack([L*.85+R*.35,R*.85+L*.35],1)*.55
Mib=77.78;Sib=116.54;MIB=155.56;ch=z()
for i,f in enumerate((439,455,470)):metti(ch,f/24,chit([Mib,Sib],.30,300+i,7,muta=9),g=.42)
metti(ch,486/24,chit([Mib,Sib,MIB],.44,303,8),g=.34)
for i,f in enumerate((482,497)):metti(ch,f/24-.02,chit([Mib*2**(-2/12),Sib*2**(-2/12)],.16,340+i,7,muta=6),g=.27)                # rincorsa un tono sotto
giuc=lambda t:2**(-(ss(t,.45,2.4)*17)/12)*(1+.006*np.sin(2*np.pi*5.5*t)*ss(t,.12,.4))                                       # accordo del K.O. e leva giu' nella caduta
x=chit([Mib,Sib,MIB,2*MIB],2.55,360,9,curva=giuc);t=np.arange(len(x))/sr;metti(ch,501/24,x*(1-.45*ss(t,.12,.6))[:,None]*(1-ss(t,2.0,2.5))[:,None],g=.42)
fuori=(T<21)[:,None];chitarra=ch*np.where(fuori,v1**1.2,np.maximum(v1**1.2,.36))+lp(ch,700)*(1-v1)*.35*fuori

# ---------------------------------------------------------------- aria: soffio che segue la camera (filtro mobile) e gira nel panorama, piu' svelto a meta' viaggio
def soffio(d,fc,larg,amp,pan):
    n=S(d);F=1024;H=256;x=r.standard_normal((2,n+4*F));w=np.hanning(F+1)[:-1];fr=np.maximum(np.fft.rfftfreq(F,1/sr),20);y=np.zeros((2,n+4*F))
    for i in range(0,n+2*F,H):
        t=min(max((i-F)/sr,0),d);g=np.exp(-.5*(np.log2(fr/fc(t))/larg)**2)/np.sqrt(fc(t)*larg/700)
        for c in (0,1):y[c,i:i+F]+=np.fft.irfft(np.fft.rfft(x[c,i:i+F]*w)*g)*w
    y=y[:,F+F//2:F+F//2+n];t=np.arange(n)/sr;p=(np.clip(pan(t),-1,1)+1)*np.pi/4
    m=(y[0]*.85+y[1]*.5)*amp(t);l=(y[0]*.85-y[1]*.5)*amp(t);m=m*.85+l*.3;return np.stack([m*np.cos(p),m*np.sin(p)],1)*4.2
giro=lambda t,D:np.sin(2*np.pi*ss(t,.10,D-.10))                               # un giro intero; la fase corre di piu' al centro
ar=z();cor=np.zeros(N)
for k,(u,p,pr) in enumerate(VIAGGI):
    D=p-u;verso=1 if k%2==0 else -1
    ap=lambda t:.85*ss(t,0,.10)*np.exp(-np.maximum(0,t-.16)*3.6)+.85*np.exp(-((t-D*.5)/(D*.17))**2)+1.0*ss(t,D-.55,D-.05)**1.6*(1-ss(t,D-.02,D+.12))
    fc=lambda t:pr*(400+800*np.exp(-((t-.18)/.16)**2)+750*np.exp(-((t-D*.5)/(D*.16))**2)+1700*float(ss(t,D-.55,D))**1.5)
    metti(ar,u-.01,soffio(D+.15,fc,.75,ap,lambda t:verso*.85*giro(t,D)),g=.25+.02*k)
    cor+=verso*np.where((T>u)&(T<p),giro(T-u,D),0)
    q=asse(D+.1);x=np.cumsum(nst(len(q)),0)*.02;x=bp(x-x.mean(0),34,130*pr);x/=np.abs(x).max();metti(ar,u,x*(ss(q,.05,.5)*(1-ss(q,D-.2,D+.05)))[:,None],g=.15+.05*k)   # rombo del pozzo
    q=asse(.42);metti(ar,p-.002,np.sin(2*np.pi*np.cumsum(46+70*np.exp(-q*20))/sr)*np.minimum(1,q/.003)*np.exp(-q*10),0,.40);metti(ar,p-.002,bp(nst(len(q)),260,2800)*(np.minimum(1,q/.003)*np.exp(-q*19))[:,None],g=.26)   # tuffo
u=GIU[0];D=23.48-u;C=(GIU[1]-u)                                               # caduta a piombo
q=asse(D);ph=2*np.pi*np.cumsum(165*(30/165)**(q/D))/sr;x=np.tanh((np.sin(ph)+.45*np.sin(2*ph+.4)+.25*np.sin(3*ph))*1.6)*(ss(q,.15,1.5)*.55+.45*ss(q,1.2,D));metti(ar,u,x,0,.27)
metti(ar,u-.01,soffio(D+.02,lambda t:1500*(260/1500)**(t/D)+500*np.exp(-((t-.15)/.14)**2)+500*np.exp(-((t-C/2)/.32)**2),.8,lambda t:.7*ss(t,0,.1)*np.exp(-np.maximum(0,t-.2)*2.5)+.30+.30*np.exp(-((t-C/2)/.33)**2)+.75*ss(t,.6,D)**1.4,lambda t:-.8*giro(t,C)),g=.27)
cor-=np.where((T>u)&(T<u+C),giro(T-u,C),0)*.8

# ---------------------------------------------------------------- folla sotterranea (le gole di audio.py), che si avvicina e si allontana
def folla(D,seme):
    r=np.random.default_rng(seme);x=asse(D);fo=np.zeros((len(x),2))
    for i in range(56):
        f0=r.uniform(105,330);gl=1+.16*r.random()*np.sin(np.pi*x/D)+.012*np.sin(2*np.pi*r.uniform(4,7)*x+r.random()*6);ph=2*np.pi*np.cumsum(f0*gl)/sr+r.random()*6
        v=sum(np.sin(h*ph+r.random()*6)/h**.8*np.exp(-((h*f0-r.uniform(480,760))/260)**2)+np.sin(h*ph)*.10*np.exp(-((h*f0-r.uniform(900,1250))/200)**2) for h in range(1,9));at=ss(x,.02+.35*r.random(),.25+.5*r.random());p=r.uniform(-.8,.8);fo+=np.stack([v*(1-p),v*(1+p)],1)*(at*.5)[:,None]
    fo/=np.abs(fo).max();nb=bp(r.standard_normal((len(x),2)),500,2300);nb/=np.abs(nb).max();fo=fo*.8+nb*.75
    for i in range(int(D*1.8)):
        s=.3+(D-.8)*r.random();q=asse(.38);f=1700+500*r.random()+700*np.sin(np.pi*q/.38);w=np.sin(2*np.pi*np.cumsum(f)/sr)*np.sin(np.pi*q/.38)**.6*.05;j=S(s);w=w[:len(fo)-j];fo[j:j+len(w)]+=w[:,None]*np.array([r.random(),r.random()])
    return fo
fo=z()
for k,(u,p,pr) in enumerate(VIAGGI):
    D=p-u+.5;x=folla(D,40+k);q=np.arange(len(x))/sr;metti(fo,u-.05,x*(ss(q,0,.55)*(1-ss(q,D-.75,D-.05))*(.55+.45*np.exp(-((q-(p-u)*.55)/.35)**2)))[:,None],g=.30+.03*k)
x=folla(2.2,50);q=np.arange(len(x))/sr;metti(fo,GIU[0],x*(ss(q,0,.35)*(1-.75*ss(q,1.1,2.0)))[:,None],g=.34)
x=folla(4.6,51);q=np.arange(len(x))/sr;arena=z();metti(arena,23.57,x*(ss(q,0,.5)*(.45+.55*np.exp(-((q-1.55)/.6)**2))*(1-ss(q,2.0,4.4)))[:,None],g=.20)

# ---------------------------------------------------------------- titolo
ti=z()
def impatto(t0,g,f1,cal,rum):
    q=asse(1.9);at=np.minimum(1,q/.0015);x=np.tanh(1.5*np.sin(2*np.pi*np.cumsum(f1+95*np.exp(-q*16))/sr)*np.exp(-q*cal))/.9*np.minimum(1,(1.9-q)/.2);metti(ti,t0,x*at,0,g)
    metti(ti,t0,lp(nst(len(q)),2400)*(at*np.exp(-q*rum))[:,None],g=.40*g);metti(ti,t0,bp(nst(len(q)),1500,7500)*(at*np.exp(-q*rum*2.6))[:,None],g=.34*g)
q=asse(.40);metti(ti,B(51)-.004,np.sin(2*np.pi*np.cumsum(41+40*np.exp(-q*14))/sr)*np.minimum(1,q/.004)*np.exp(-q*6)*np.minimum(1,(.4-q)/.05),0,.30)      # si accende l'arena
impatto(24.02,.50,41,4.6,8.5);impatto(24.78,.66,34,3.3,5.2)
x=chit([Mib/2,Mib,Sib,MIB],2.9,400,8);q=np.arange(len(x))/sr;metti(ti,24.78,x*np.exp(-q*1.25)[:,None],g=.20)
macerie(ti,24.82,40,.12,.9)
L=.42;metti(ti,24.80,soffio(L,lambda t:1500*3.2**(t/L),.5,lambda t:np.sin(np.pi*np.clip(t/L,0,1))**1.3,lambda t:-.8+1.6*t/L),g=.15)                    # la linea
ti+=gst[3]*.34*(1-ss(T,26.6,28.6))[:,None]                                                                                  # ovazione e gong del gioco sul logo
goc=z()
for t0,f0,g in ((26.10,932.3,.085),(26.24,1244.5,.06),(26.47,1864.7,.028)):                                                  # tre gocce di Sile, sempre in tono
    q=asse(.35);metti(goc,t0,np.sin(2*np.pi*np.cumsum(f0*(1-.35*np.exp(-q*75)))/sr)*np.minimum(1,q/.002)*np.exp(-q*17),(t0-26.25)*1.6,g)

# ---------------------------------------------------------------- banco
eg=uniform_filter1d(maximum_filter1d(np.abs(gi+chitarra).max(1),S(.05)),S(.09));abb=1/(1+.75*np.clip(eg-.12,0,.7))                # la musica si scansa appena sotto i colpi
musica=(mu+.55*fil(mu,2300,'high',1))*v1*abb[:,None]
aperta=(lp(mu,1700,2)*.92+mu*.12)*np.stack([1-.30*cor,1+.30*cor],1)*(1-v1)
bagno=riv(mu*(1-v1)*.62+gi*.10+tutti*(1-v1)*.10+chitarra*.14+ar*.12+fo*.35)
nuovo=musica+aperta+bagno+gi*.56+lont*.56+chitarra*.85+ar*.50+fo
for t0,k in ((413/24,.70),(501/24,.72)):nuovo*=(1-k*ss(T,t0-.085,t0-.03)*(1-ss(T,t0-.004,t0)))[:,None]                             # un vuoto d'aria prima dei due colpi grossi
q=asse(.5);metti(nuovo,501/24,np.sin(2*np.pi*np.cumsum(44+110*np.exp(-q*18))/sr)*np.minimum(1,q/.0015)*np.exp(-q*8),0,.42);metti(nuovo,501/24,bp(nst(len(q)),500,6500)*(np.minimum(1,q/.0015)*np.exp(-q*22))[:,None],g=.30)
metti(nuovo,413/24,np.sin(2*np.pi*np.cumsum(46+90*np.exp(-q*18))/sr)*np.minimum(1,q/.0015)*np.exp(-q*9),0,.34);metti(nuovo,413/24,bp(nst(len(q)),350,4500)*(np.minimum(1,q/.0015)*np.exp(-q*24))[:,None],g=.24)
nuovo*=(1-ss(T,23.450,23.488))[:,None]                                                                                       # fiato sospeso prima del titolo
fin=fin+.4*fil(fin,2300,'high',1)*np.exp(-np.maximum(0,T-24.6)*2)[:,None];tit=fin*(1-.25*ss(T,24.70,24.78)*(1-ss(T,25.0,25.8)))[:,None]+ti+arena+goc;tit+=riv(ti*.16+arena*.2+goc+fin*.10)
nuovo+=tit*ss(T,23.574,23.581)[:,None]
nuovo=fil(nuovo,24,'high')*ss(T,10.822,10.850)[:,None]*(.62+.42*ss(T,10.85,12.5))[:,None]*(1-ss(T,27.9,29.15))[:,None]
# limitatore lento e senza tosatura, solo sulla parte nuova
lim=.93;g=np.minimum(1,lim/np.maximum(np.abs(nuovo).max(1),1e-9));g=uniform_filter1d(uniform_filter1d(minimum_filter1d(g,S(.060)),S(.030)),S(.028));nuovo*=g[:,None]
o=vec[:N]*(1-ss(T,10.822,10.850))[:,None]+nuovo
q=np.round(o*32768);assert np.abs(q).max()<.96*32768 or np.abs(q[S(10.85):]).max()<.95*32768
f=wave.open(G+'sigla2.wav','wb');f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes(np.clip(q,-32768,32767).astype('<i2').tobytes());f.close()
print('giunte musica (s, ritocco ms)',giunte);print('limitatore: massimo %.1f dB, attivo %.1f%%'%(20*np.log10(g.min()),100*(g[S(10.85):]<.99).mean()))
if os.environ.get('PISTE'):np.savez(G+'aud/piste.npz',mu=mu.astype('f4'),musica=(musica+aperta).astype('f4'),gi=(gi*.6+lont*.6).astype('f4'),ch=chitarra.astype('f4'),ar=ar.astype('f4'),fo=fo.astype('f4'),bagno=bagno.astype('f4'),tit=tit.astype('f4'),g=g.astype('f4'))
