# Il suono della discesa: sigla originale, 131 fotogrammi (12 battiti) in piu' a partire da 4,375 s.
import numpy as np,wave
from scipy.signal import butter,sosfilt,sosfiltfilt
sr=44100;w=wave.open('/tmp/sig/a.wav');a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').reshape(-1,2).astype(float)/32768
D=131/24;N=int((24+D)*sr);o=np.zeros((N,2));r=np.random.default_rng(5);T=np.arange(N)/sr
S=lambda t:int(round(t*sr))
def ss(x,p,q):u=np.clip((x-p)/(q-p),0,1);return u*u*(3-2*u)
def bp(x,lo,hi,o_=2):return sosfilt(butter(o_,[lo,hi],'band',fs=sr,output='sos'),x,axis=0)
def lp(x,f,o_=2):return sosfilt(butter(o_,f,'low',fs=sr,output='sos'),x,axis=0)
def metti(t,x,pan=0,g=1):
    i=S(t);x=np.asarray(x)*g
    if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    n=min(len(x),N-i);o[i:i+n]+=x[:n]
# originale prima e dopo
t=np.arange(len(a))/sr;prima=a*(1-ss(t,3.95,4.30))[:,None];o[:len(a)]+=prima
dopo=a[S(4.375):].copy();n=S(.02);dopo[:n]*=np.linspace(0,1,n)[:,None];o[S(4.375)+S(D):][:len(dopo)]+=dopo[:N-S(4.375)-S(D)]
# musica delle lotte da sotto terra: battute 7,23-12,68 della sigla spostate a 5,41-10,87, ovattata e poi aperta
b0=5.41-.02;src=a[S(7.23-.02):S(7.23-.02)+S(5.48)];tb=b0+np.arange(len(src))/sr
muf=sosfilt(butter(4,210,'low',fs=sr,output='sos'),src,axis=0)*1.9;mez=sosfilt(butter(3,620,'low',fs=sr,output='sos'),src,axis=0)*1.35
k1=ss(tb,6.4,7.55);ape=(tb>=7.68).astype(float);ape=np.convolve(ape,np.ones(200)/200,'same')
bed=(muf*(1-k1)[:,None]+mez*k1[:,None])*(1-ape)[:,None]*(.35+.85*ss(tb,5.4,7.6))[:,None]+src*ape[:,None]*1.0
bed*=(1-.45*ss(tb,9.75,9.95))[:,None]*(1-ss(tb,10.80,10.87))[:,None];o[S(b0):S(b0)+len(bed)]+=bed
# aria del volo: sale e si gira
x=np.arange(S(2.1))/sr;no=r.standard_normal((len(x),2));l=bp(no,180,700)*np.sin(np.pi*np.clip(x/1.9,0,1))[:,None]**1.5+bp(no,700,2600)*(np.sin(np.pi*np.clip((x-.7)/1.35,0,1))**2)[:,None]*.6;metti(3.25,l,g=.15)
# zolle che ricadono sull'erba
for i in range(26):
    q=np.arange(S(.09))/sr;metti(3.45+r.random()**1.3*1.5,bp(r.standard_normal(len(q)),160,900+900*r.random())*np.exp(-q*55),r.uniform(-.5,.7),.10+.16*r.random())
# dentro la terra: rombo
x=np.arange(S(3.0))/sr;br=lp(np.cumsum(r.standard_normal((len(x),2)),0)*.02,95,3);br-=br.mean(0);br=sosfilt(butter(2,28,'high',fs=sr,output='sos'),br,axis=0);br/=np.abs(br).max();metti(4.85,br*(ss(x,0,.7)*(1-ss(x,2.80,2.92))*(.55+.45*ss(x,1,2.8)))[:,None],g=.42)
# unghiate, una per zampa, a tempo con le braccia del disegno
t0=5.05;k=0
while t0<7.6:
    q=np.arange(S(.17))/sr;g=.5+.5*ss(np.array([t0]),5.0,6.2)[0];gr=r.standard_normal(len(q))*(.35+.65*(np.sin(2*np.pi*(95+30*r.random())*q+r.random()*6)>.1));z=bp(gr,650,3300)*.8+bp(gr,220,640)*1.1
    en=np.minimum(q/.02,1)*np.exp(-np.maximum(0,q-.05)*26);metti(t0,z*en,.55 if k%2 else -.55,.34*g);
    q=np.arange(S(.12))/sr;metti(t0+.06,lp(r.standard_normal(len(q)),260)*np.exp(-q*30),-.3 if k%2 else .3,.55*g);k+=1;t0+=np.pi/17
for i in range(60):
    q=np.arange(S(.05))/sr;metti(5.2+r.random()*2.45,bp(r.standard_normal(len(q)),900,4200)*np.exp(-q*120),r.uniform(-1,1),.10+.14*r.random())
# crepe che si aprono e botto
x=np.arange(S(.62))/sr;metti(7.06,bp(r.standard_normal((len(x),2)),300,5200)*((x/.62)**2.6)[:,None]*(.55+.45*np.sign(np.sin(2*np.pi*(9+26*x)*x)))[:,None],g=.24)
x=np.arange(S(1.5))/sr;f=36+70*np.exp(-x*7);metti(7.675,np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-x*3.1),0,.62);metti(7.675,lp(r.standard_normal((len(x),2)),2600)*np.exp(-x*7)[:,None],g=.42);metti(7.675,bp(r.standard_normal((len(x),2)),1400,7000)*np.exp(-x*15)[:,None],g=.20)
for i in range(70):
    q=np.arange(S(.07))/sr;metti(7.75+r.random()**1.4*1.5,bp(r.standard_normal(len(q)),250+500*r.random(),1500+2500*r.random())*np.exp(-q*70),r.uniform(-1,1),.08+.13*r.random())
# folla: tante gole che fanno "ooo" e fischi, piu' il brusio
x=np.arange(S(2.55))/sr;en=ss(x,.0,.45)*(1-ss(x,1.95,2.5));en=en*(.62+.38*np.exp(-((x-1.45)/.33)**2)*1.6);fo=np.zeros((len(x),2))
for i in range(70):
    f0=r.uniform(105,330);gl=1+.16*r.random()*np.sin(np.pi*np.clip(x/2.4,0,1))+.012*np.sin(2*np.pi*r.uniform(4,7)*x+r.random()*6);ph=2*np.pi*np.cumsum(f0*gl)/sr+r.random()*6
    v=sum(np.sin(h*ph+r.random()*6)/h**.8*np.exp(-((h*f0-r.uniform(480,760))/260)**2)+np.sin(h*ph)*.10*np.exp(-((h*f0-r.uniform(900,1250))/200)**2) for h in range(1,9));at=ss(x,.02+.35*r.random(),.25+.5*r.random());p=r.uniform(-1,1);fo+=np.stack([v*(1-p),v*(1+p)],1)*(at*.5)[:,None]
fo/=np.abs(fo).max();nb=bp(r.standard_normal((len(x),2)),500,2300);nb/=np.abs(nb).max();fo=fo*.8+nb*.75
for i in range(5):
    s=.35+i*.36;q=np.arange(S(.38))/sr;f=1700+500*r.random()+700*np.sin(np.pi*q/.38);z=np.sin(2*np.pi*np.cumsum(f)/sr)*np.sin(np.pi*q/.38)**.6*.05;j=S(s);fo[j:j+len(z)]+=z[:,None]*np.array([r.random(),r.random()])
metti(7.72,fo*en[:,None],g=.36)
# Nane che cade, atterra; tuffo nella nicchia; tuono
x=np.arange(S(1.15))/sr;f=1250*np.exp(-x*1.0);metti(7.88,np.sin(2*np.pi*np.cumsum(f*(1+.02*np.sin(2*np.pi*7*x)))/sr)*np.sin(np.pi*x/1.15)**.7,0,.055)
x=np.arange(S(.5))/sr;metti(9.0417,np.sin(2*np.pi*np.cumsum(48+95*np.exp(-x*22))/sr)*np.exp(-x*9),-.1,.60);metti(9.0417,bp(r.standard_normal((len(x),2)),300,4500)*np.exp(-x*17)[:,None],g=.24)
x=np.arange(S(.75))/sr;metti(9.12,bp(r.standard_normal((len(x),2)),250,2400)*((x/.70).clip(0,1)**2.2*(1-ss(x,.69,.75)))[:,None],g=.26)
x=np.arange(S(1.3))/sr;metti(9.80,lp(r.standard_normal((len(x),2)),420,2)*(np.minimum(x/.015,1)*np.exp(-x*3.2)*(.6+.4*np.sin(2*np.pi*7*x+1)))[:,None],g=.62)
# coda di grotta dal botto in poi
z0=S(7.675);z1=S(9.83);sec=o[z0:z1].copy();rv=np.zeros((N,2))
for d,g in ((.053,.20),(.089,.17),(.137,.14),(.211,.10),(.307,.07),(.421,.05)):
    i=z0+S(d);n=min(len(sec),N-i);rv[i:i+n]+=lp(sec[:n],3000,1)[:,::-1]*g
rv*=(1-ss(T,9.83,10.3))[:,None];o+=rv
pk=np.abs(o[S(3):S(11)]).max();print('picco',pk);lim=.90;env=np.abs(o).max(1);win=S(.004);from_=np.lib.stride_tricks.sliding_window_view(np.pad(env,(win,win)),2*win+1).max(1) if False else None
from scipy.ndimage import maximum_filter1d,uniform_filter1d
g=np.minimum(1,lim/np.maximum(uniform_filter1d(maximum_filter1d(env,S(.006)),S(.012)),1e-6));g=uniform_filter1d(np.minimum(g,1),S(.004));o*=g[:,None];o=np.clip(o,-.98,.98)
f=wave.open('sigla.wav','wb');f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((o*32767).astype('<i2').tobytes());f.close()
m=o.mean(1);print(' '.join('%.2f:%d'%(i*.25,20*np.log10(np.sqrt((m[int(i*.25*sr):int((i+1)*.25*sr)]**2).mean())+1e-6)) for i in range(10,48)))
