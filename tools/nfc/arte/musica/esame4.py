# mp3 dei brani di pezzi4.py (o pezzi5: python3 esame4.py pezzi5) e controlli: accordi riconosciuti, giunta del giro, bande, volume di ogni sezione, note forti fuori accordo
import json,subprocess,os,sys,importlib,numpy as np
import pezzi3,pezzi2,pezzi4 as p4,pezzi5 as p5
pezzi4=importlib.import_module(sys.argv[1] if len(sys.argv)>1 else "pezzi4")
from pezzi import acc
D="/home/claude/hyperplus/Resources/nfc/demo/suoni/";SR=44100
viste=[];orig=pezzi3.mel
def spia(P,b0,bat,un,s):viste.append((P,b0,bat,un))
for k,n in pezzi4.NOMI.items():
    f=D+n+".mp3";subprocess.run(["ffmpeg","-v","error","-y","-i",f"mus_{k}.wav","-c:a","libmp3lame","-b:a","128k","-joint_stereo","1",f],check=True)
    x=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-f","f32le","-ac","2","-ar","44100","-"],capture_output=True).stdout,np.float32).reshape(-1,2);J=json.load(open(f"mus_{k}.json"));m=x.mean(1)
    a,b=int(J["da"]*SR),int(J["a"]*SR);w=2*SR;u,v=m[a:a+w],m[b:b+w];cc=float((u*v).sum()/np.sqrt((u*u).sum()*(v*v).sum()))
    X=np.abs(np.fft.rfft(m[10*SR:50*SR]))**2;fr=np.fft.rfftfreq(40*SR,1/SR);sp=[round(float(X[(fr>=l)&(fr<h)].sum()/X.sum()*100)) for l,h in((0,120),(120,500),(500,2500),(2500,16000))]
    ok=tot=0;male=[]
    for q,c in J["forma"].items():
        t0=(J["intro"]+int(q))*J["bar"];y=m[int(t0*SR):int((t0+J["bar"])*SR)]
        if len(y)<SR*.4:continue
        Y=np.abs(np.fft.rfft(y*np.hanning(len(y)),131072));ff=np.fft.rfftfreq(131072,1/SR);g=(ff>60)&(ff<1500);ch=np.bincount((np.round(69+12*np.log2(ff[g]/440))%12).astype(int),Y[g],12);ch/=ch.max()
        sc=[(ch[r]*1.2+ch[(r+7)%12]+.8*max(ch[(r+3)%12],ch[(r+4)%12]),r) for r in range(12)];tot+=1;h=max(sc)[1]==acc(c[0])[0];ok+=h
        if not h:male.append(q+":"+c[0])
    sez=[round(float(20*np.log10(np.sqrt((m[int((J["intro"]+i)*J["bar"]*SR):int((J["intro"]+i+8)*J["bar"]*SR)]**2).mean())+1e-9)),1) for i in range(0,J["giro"],8)]
    viste.clear();pezzi2.mel=pezzi3.mel=p4.mel=p5.mel=pezzi4.mel=spia;P=getattr(pezzi4,k)();pezzi2.mel=pezzi3.mel=p4.mel=p5.mel=pezzi4.mel=orig;fuori=set()
    for P,b0,bat,un in viste:
        for i,z in enumerate(bat):
            s=0
            for mm,d in z:
                c=P.forma.get(b0+i)
                if mm and c and d>=2 and s%4==0 and (mm-acc(c[0])[0])%12 not in acc(c[0])[1]+(10,2,9):fuori.add((b0+i,c[0],mm))
                s+=d
    print(n,"%.0fs"%(len(x)/SR),"giro %.4f-%.4f"%(J["da"],J["a"]),"giunta",round(cc,2),"accordi",ok,"/",tot,male[:6],"bande",sp,"sezioni dB",sez,"KB",os.path.getsize(f)//1024,"estranee",sorted(fuori))
