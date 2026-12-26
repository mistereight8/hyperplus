import json,subprocess,re,numpy as np
from scipy.io import wavfile
from pezzi import acc
D="/home/claude/hyperplus/Resources/nfc/demo/suoni/";SR=44100
N=dict(barufa="Barufa",festa="FestaDeSagra",polka="PolkaDeFero",tango="TangoDeLeBote",passegiada="Passegiada",valzer="ValzerDeLaVitoria",marcia="MarciaDeiCampioni")
for k,n in N.items():
    f=D+n+".mp3"
    if k not in("barufa","festa"):subprocess.run(["ffmpeg","-v","error","-y","-i",f"mus_{k}.wav","-c:a","libmp3lame","-b:a","144k","-joint_stereo","1",f],check=True)
    x=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-f","f32le","-ac","2","-ar","44100","-"],capture_output=True).stdout,np.float32).reshape(-1,2);J=json.load(open(f"mus_{k}.json"));m=x.mean(1)
    a,b=int(J["da"]*SR),int(J["a"]*SR);w=int(2.*SR);u,v=m[a:a+w],m[b:b+w];cc=float((u*v).sum()/np.sqrt((u*u).sum()*(v*v).sum()))
    X=np.abs(np.fft.rfft(m[:60*SR]))**2;fr=np.fft.rfftfreq(len(m[:60*SR]),1/SR);sp={q:round(float(X[(fr>=l)&(fr<h)].sum()/X.sum()*100)) for q,l,h in(("bassi",0,120),("mb",120,500),("medi",500,2500),("alti",2500,16000))}
    ok=tot=0;male=[]
    for q,c in J["forma"].items():
        t0=(J["intro"]+int(q))*J["bar"]
        for j,z in enumerate(c):
            L=J["bar"]/len(c);y=m[int((t0+j*L)*SR):int((t0+(j+1)*L)*SR)]
            if len(y)<SR*.4:continue
            Y=np.abs(np.fft.rfft(y*np.hanning(len(y)),65536));ff=np.fft.rfftfreq(65536,1/SR);g=(ff>60)&(ff<1500);ch=np.bincount((np.round(69+12*np.log2(ff[g]/440))%12).astype(int),Y[g],12);ch/=ch.max();r,t=acc(z)
            sc=[(ch[rr]*1.2+ch[(rr+7)%12]+.8*max(ch[(rr+3)%12],ch[(rr+4)%12]),rr) for rr in range(12)];tot+=1;h=max(sc)[1]==r;ok+=h
            if not h:male.append(q+":"+z)
    print(n,"%.0fs"%(len(x)/SR),"giro %.4f-%.4f"%(J["da"],J["a"]),"giunta",round(cc,2),"accordi",ok,"/",tot,sp,"KB",__import__("os").path.getsize(f)//1024,male[:8])
# note lunghe della melodia fuori dall'accordo, sui tempi forti
import pezzi2
from pezzi import *
viste=[]
orig=pezzi2.mel
def spia(P,b0,bat,un,s):viste.append((P,b0,bat,un));orig(P,b0,[],un,s)
pezzi2.mel=spia
for q in("polka","tango","passegiada","valzer","marcia"):
    viste.clear();P=getattr(pezzi2,q)();fuori=set()
    for P,b0,bat,un in viste:
        for i,z in enumerate(bat):
            u=0
            for mm,d in z:
                c=P.forma.get(b0+i)
                if mm and c and d>=2 and u%4==0 and u*un<16:
                    cc=c[min(len(c)-1,int(u*un*len(c)/16))];r,t=acc(cc)
                    if (mm-r)%12 not in t and (mm-r)%12 not in(10,2,9):fuori.add((b0+i,cc,mm))
                u+=d
    print(q,"note forti estranee:",sorted(fuori))
