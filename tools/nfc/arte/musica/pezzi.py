# Tre brani originali: Barufa (Mi minore, 4/4), Furlana de Fero (Re minore, 6/8), Festa de Sagra (Sol maggiore)
import sys,numpy as np,json,time
from strum import *
from misura import kw
ACC={'':(0,4,7),'m':(0,3,7)}
NOT=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def acc(n):
    r=NOT[n[0]];i=1
    if len(n)>1 and n[1] in"#b":r+=1 if n[1]=="#" else -1;i=2
    return r%12,ACC[n[i:]]
def su(r,lo): return lo+((r-lo)%12)          # nota piu' vicina sopra lo
def tri(c,lo): r,q=acc(c);return sorted(su(r+x,lo) for x in q)
def chit(P,b,u,d,note,muta=False,v=1.,k="g"):   # due chitarre diverse, una per lato
    for c in(0,1):
        R=rng("c%d"%c,b,u);n=int((d*P.sixt+(.02 if muta else .03))*SR);x=np.zeros(n,f32)
        for j,m in enumerate(note):x+=ks(n,hz(m)*2**(R.uniform(-4,4)/1200),R.integers(1<<30),.42 if muta else .8,.62 if muta else .42,.16 if muta else 3.2,.11+.05*c,v*(.9 if j else 1))
        x*=np.minimum(1,(n-np.arange(n))/(.006*SR));a=P.st2(k)[c];sw=R.uniform(-.003,.004)+.0015*c
        for t in P.volte(b):add(a,t+u*P.sixt+sw,x)
def bas(P,b,u,d,m,v=1.):
    n=int((d*P.sixt+.02)*SR);R=rng("b",b,u);t=np.arange(n)/SR;x=ks(n,hz(m),R.integers(1<<30),.62,.45,1.6,.17,.8)+.55*np.sin(2*np.pi*hz(m)*t)*np.minimum(1,t/.006)*np.exp(-t/1.2)
    P.metti("b",b,u,x*np.minimum(1,(n-np.arange(n))/(.008*SR)),v)
def mel(P,b0,bat,un,suona):                  # lista di battute, ogni nota (midi,durata)
    for i,q in enumerate(bat):
        u=0
        for m,d in q:
            if m:suona(b0+i,u*un,d*un,m)
            u+=d
def sfisa(P,v=1.,ott=0,terza=None,pan=-.15):
    def f(b,u,d,m):
        dd=d*P.sixt*.94;P.metti("fi",b,u,fisa(m+ott,dd,v,int(m+b*7+u)),1,pan)
        if ott==0:P.metti("fi",b,u,fisa(m-12,dd,v*.4,int(m+u)),1,pan)
        if terza:P.metti("fi",b,u,fisa(terza(b,u,m),dd,v*.6,int(m+3+u)),1,pan+.1)
    return f
def smando(P,v=1.,ott=0,trem=True,pan=.4):
    def f(b,u,d,m):
        s=d*P.sixt;q=max(1,int(round(s*13))) if trem and s>.2 else 1
        for i in range(q):P.metti("ma",b,u+i*d/q,mando(m+ott,.3 if q>1 else s,v*(.95 if i%2 else 1)*(1 if i==0 else .8),int(m*3+i+max(b,0))),1,pan)
    return f
def sott(P,v=1.,ott=0,voci=(),cupo=1.,pan=.1):
    def f(b,u,d,m):
        for j,o in enumerate([0]+list(voci)):P.metti("ot",b,u,ottone(m+ott+o,d*P.sixt*.92,v*(1 if j==0 else .7),int(m+j*5+u),cupo),1,pan+.25*(j%2)-.12)
    return f
def slead(P,v=1.,ott=0):
    def f(b,u,d,m):
        n=int((d*P.sixt+.03)*SR);t=np.arange(n)/SR;R=rng("l",b,u);fr=hz(m+ott)*2**((-120*np.exp(-t/.025)+16*np.sin(2*np.pi*5.7*t)*np.minimum(1,np.maximum(0,t-.12)*6))/1200)
        x=(2*((np.cumsum(fr)/SR)%1)-1)*.5+ks(n,hz(m+ott),R.integers(1<<30),.9,.3,3,.1,.5);P.metti("gl",b,u,(x*np.minimum(1,t/.004)*np.minimum(1,(n-np.arange(n))/500)).astype(f32),v)
    return f
def stab(P,b,u,d,note,v=1.):
    for j,m in enumerate(note):P.metti("ot",b,u,ottone(m,d*P.sixt,v*.8,m+j),1,(-.3,.3,-.1,.15,0)[j%5])
def soffio(P,b,batt,v=.5):                   # salita di rumore
    n=int(batt*P.bar*SR);u=np.arange(n)/n;c=300*(30**u);x=nz(n,b+5);P.metti("fx",b,0,(lpv(x-lpv(x,c*.5,.7),c,1.5)*u**2).astype(f32),v)
def org(P,b,u,d,note,v):
    for m in note:P.metti("or",b,u,organo(m,d*P.sixt,v),1,.22)

def barufa():
    P=Pezzo("Barufa",152,4,4,64);P.auto=[(32,40,-2.6),(40,43,-1.6),(44,60,.9)];P.forma={}
    A=[[(71,1),(76,1),(76,1),(78,1),(79,1),(78,1),(76,2)],[(79,1),(81,1),(83,1),(81,1),(79,1),(78,1),(76,1),(75,1)],[(76,3),(79,1),(78,2),(74,2)],[(76,4),(0,2),(71,1),(74,1)],[(76,1),(79,1),(79,1),(81,1),(83,1),(81,1),(79,2)],[(84,1),(83,1),(81,1),(79,1),(81,1),(79,1),(78,1),(76,1)],[(79,2),(78,1),(76,1),(75,2),(78,2)],[(76,6),(0,2)]]
    B=[[(76,3),(79,1),(79,4)],[(78,3),(81,1),(81,2),(78,2)],[(79,3),(83,1),(83,3),(81,1)],[(79,2),(78,2),(74,4)],[(76,3),(79,1),(84,4)],[(83,3),(81,1),(78,4)],[(79,2),(78,2),(75,2),(71,2)],[(75,4),(78,2),(75,2)]]
    Q=[[(83,4),(79,4)],[(81,3),(79,1),(78,4)],[(79,4),(76,4)],[(78,3),(76,1),(75,4)],[(76,4),(79,4)],[(84,3),(83,1),(81,4)],[(79,3),(78,1),(76,4)],[(75,8)]]
    cA=["Em","Em","Em D","Em","Em","C","B","Em"];cB=["C","D","Em","G","C","D","B","B"];cQ=["Em","D","C","B","Em","Am","Em","B"]
    # (sedicesimo, durata, semitoni sopra la fondamentale, stoppata)
    riff=[[(0,2,0,1),(2,1,0,1),(3,1,0,1),(4,2,3,0),(6,1,0,1),(7,1,0,1),(8,2,5,0),(10,1,0,1),(11,1,6,0),(12,2,5,0),(14,2,3,0)],[(0,2,0,1),(2,1,0,1),(3,1,0,1),(4,2,3,0),(6,1,0,1),(7,1,0,1),(8,3,7,0),(11,1,5,0),(12,2,3,0),(14,2,-2,0)]]
    dritto=[(i,1,0,1) for i in(0,2,3,4,6,7,8,10,11,12,14,15)]
    def ritm(b,c,pat):
        cc=c.split();P.forma[b]=cc
        for u,d,o,m in pat:
            r0=acc(cc[min(len(cc)-1,int(u*len(cc)/16))])[0];r=su(r0,39);bb=su(r0,27)+o
            chit(P,b,u,d*(.8 if m else .96),(r+o,r+o+7) if m else (r+o,r+o+7,r+o+12),bool(m));bas(P,b,u,d*.92,bb if bb>=27 else bb+12)
    def aperti(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],39)
        for u,d in((0,6),(6,6),(12,4)):chit(P,b,u,d*.97,(r,r+7,r+12,r+19))
        for u in range(0,16,2):bas(P,b,u,1.85,su(acc(c)[0],28)+(12 if u%8==6 else 0),1 if u%4==0 else .85)
    D1="k:x..x..x.x.x...x.;s:....X..-....X..-;h:x.x.x.x.x.x.x.x.";D2="k:x..x..x.x.x.x...;s:....X..-....X.xx;h:x.x.x.x.x.x.x...;o:..............x."
    DB="k:x.x...x.x.x...xx;s:....X.......X...;c:x...............;r:x...x...x...x...;j:..x...x...x...x."
    HT="k:x..x..x...x.....;s:........X......-;n:x.......x.......;h:x.x.x.x.x.x.x.x."
    em=(64,67,71,76)
    for i in range(4):ritm(i-4,"Em",riff[i%2] if i<3 else [(0,3,0,0),(3,3,0,0),(6,2,3,0),(8,4,6,0),(12,4,5,0)])
    P.drum(-4,"c:x;k:x...............");P.drum(-3,"h:x...x...x...x...");P.drum(-2,"k:x...x...x...x...;h:x.x.x.x.x.x.x.x.;s:............x.x.");P.drum(-1,"k:x..x..x.x...x...;s:....x...x.xxXXXX;t:........x.......;m:..........x.....")
    def sezA(b0,v,m=False,o=False):
        for i in range(8):
            b=b0+i;ritm(b,cA[i],riff[i%2] if cA[i]=="Em" and i<6 else dritto);P.drum(b,D1 if i%2==0 else D2)
            if i%4==0:P.drum(b,"c:x")
            if i==7:P.drum(b,"t:........x.x.....;m:............x.x.;f:..............xx")
            if o and i%2:n=tri(cA[i].split()[0],55);stab(P,b,10,1.4,n,.8);stab(P,b,13,2.4,n,.95)
        mel(P,b0,A,2,sfisa(P,v))
        if m:mel(P,b0,A,2,smando(P,.9))
    def sezB(b0,pieno):
        for i in range(8):
            b=b0+i;aperti(b,cB[i]);P.drum(b,DB);org(P,b,0,15.4,tri(cB[i],55),.34)
            if i in(3,7):P.drum(b,"s:..........x.xxxx;t:........x...;f:............x.x.")
        mel(P,b0,B,2,sott(P,.85,-12,[12] if pieno else []));mel(P,b0,B,2,sfisa(P,.75))
        if pieno:mel(P,b0,B,2,slead(P,.8));mel(P,b0,B,2,smando(P,.6))
    for i in range(8):                       # il riff si presenta, gli ottoni rispondono
        ritm(i,"Em",riff[i%2]);P.drum(i,D1 if i%2==0 else D2)
        if i%4==0:P.drum(i,"c:x")
        if i>=4 and i%2:stab(P,i,10,1.4,em[:3],.8);stab(P,i,13,2.4,em,.95)
        if i%4==3:P.drum(i,"y:............x...")
    sezA(8,1.);sezB(16,False);sezA(24,1.,True,True)
    for i in range(8):                       # pausa: basso, mandolino, battimani
        b=32+i;c=cQ[i];P.forma[b]=[c];r=su(acc(c)[0],28)
        for u,o in((0,0),(3,0),(6,7),(8,12),(11,7),(14,acc(c)[1][1])):bas(P,b,u,1.8 if u%8 else 2.8,r+o,.95)
        P.drum(b,"k:x.....x...x.....;p:....x.......x...;h:..x...x...x...x.;j:x.x.x.x.x.x.x.x.",v=.85)
        for u in(2,6,10,14):org(P,b,u,1.1,tri(c,55),.42)
    P.drum(32,"c:x");mel(P,32,Q,2,smando(P,1.1));mel(P,36,Q[4:],2,sfisa(P,.55,-12))
    for i in range(4):                       # salita
        b=40+i;P.forma[b]=["B"];q=2 if i<2 else 1
        for u in range(0,16,q):chit(P,b,u,q*.7,(47,54),True,.6+.12*i)
        for u in range(0,16,2):bas(P,b,u,1.7,35,.8)
        P.drum(b,["k:x...x...x...x...;s:o...o...o...o...","k:x...x...x...x...;s:o.o.o.o.o.o.o.o.","k:x.x.x.x.x.x.x.x.;s:x.x.x.x.xxxxxxxx","s:xxxxxxxxXXXX....;y:............X..."][i])
        stab(P,b,0,3,[(59,63),(59,63,66),(59,63,66,69),(63,66,69,71)][i],.7+.1*i)
    soffio(P,40,4)
    dr=[[(0,3,0,0),(3,3,0,0),(6,2,3,0),(8,1,0,1),(10,1,0,1),(11,1,0,1),(12,2,-2,0),(14,2,0,0)],[(0,3,0,0),(3,3,0,0),(6,2,6,0),(8,4,5,0),(12,2,3,0),(14,2,-2,0)]]
    F=[[(88,1),(87,1),(88,1),(83,1),(86,1),(83,1),(79,1),(81,1)],[(82,1),(81,1),(79,1),(76,1),(79,2),(74,2)]]
    for i in range(8):                       # drop a meta' tempo
        b=44+i;ritm(b,"Em",dr[i%2]);P.drum(b,HT if i%2==0 else HT.replace("x...x.....;s","x...x.x.xx;s"))
        if i%2==0:P.drum(b,"y:........X.......")
        else:
            for u,d in((8,1.5),(11,1.3),(14,2)):stab(P,b,u,d,em)
        if i%4==0:P.drum(b,"c:x")
        if i>=4:mel(P,b,[F[i%2]],2,sfisa(P,.9))
    P.drum(51,"s:..............XX;t:............x...;f:.............x..")
    sezB(52,True)
    for i in range(4):                       # ritorno verso il giro
        b=60+i;c=["Em","Em","C","B"][i];ritm(b,c,riff[i%2] if i<2 else dritto);P.drum(b,D1 if i<3 else "k:x.x.x.x.x.x.x.x.;s:x..x..x.xxxxXXXX;t:....x.x;f:......x.x");stab(P,b,0,6,tri(c,55),.8)
    mel(P,60,[A[0],A[1],[(84,1),(83,1),(81,1),(79,1),(78,1),(79,1),(81,1),(84,1)],[(83,4),(87,4)]],2,sfisa(P,.95));P.drum(60,"c:x")
    return P
def furlana():
    P=Pezzo("Furlana",144,2,8,112);P.auto=[(48,64,-2.),(64,70,-1.3),(72,104,.9)];P.sixt=P.bar/12;P.forma={}     # 6/8: dodici sedicesimi per battuta
    A=[[(81,1),(82,1),(81,1),(79,2),(77,1)],[(76,2),(77,1),(74,3)],[(77,1),(79,1),(81,1),(84,2),(82,1)],[(81,3),(77,1),(79,1),(81,1)],[(82,1),(81,1),(79,1),(81,2),(77,1)],[(79,1),(77,1),(76,1),(77,2),(74,1)],[(76,1),(77,1),(79,1),(76,2),(73,1)],[(74,3),(74,2),(0,1)]]
    B=[[(84,2),(81,1),(77,2),(81,1)],[(82,2),(79,1),(76,3)],[(79,1),(81,1),(82,1),(81,2),(79,1)],[(77,3),(81,3)],[(86,2),(82,1),(79,2),(82,1)],[(81,2),(77,1),(74,3)],[(76,1),(77,1),(79,1),(82,1),(79,1),(76,1)],[(73,3),(76,3)]]
    Z=[[(74,3),(77,3)],[(82,4),(81,1),(79,1)],[(79,3),(76,3)],[(81,6)],[(86,3),(81,3)],[(82,4),(81,1),(77,1)],[(79,2),(77,1),(76,2),(74,1)],[(73,3),(76,1),(79,1),(81,1)]]
    cA=["Dm","Dm","F","F","Gm","Dm","A","Dm"];cB=["F","C","C","F","Gm","Dm","A","A"];cC=["Dm","Bb","C","Dm","Dm","Bb","Gm","A"];cP=["Dm","Dm","Bb","Bb","Gm","Gm","A","A"]
    def base(b,c,modo):
        P.forma[b]=[c];r=su(acc(c)[0],38);rb=su(acc(c)[0],28)
        if modo=="galoppo":
            for u,d,m in((0,2,0),(2,1,1),(3,1,1),(4,2,1),(6,2,0),(8,1,1),(9,1,1),(10,2,1)):chit(P,b,u,d*(.75 if m else .95),(r,r+7) if m else (r,r+7,r+12),bool(m),.85 if m else 1)
        elif modo=="largo":
            for u,d in((0,6),(6,4),(10,2)):chit(P,b,u,d*.97,(r,r+7,r+12,r+19))
        else:
            for u,d in((0,3),(3,3),(6,2),(8,2),(10,2)):chit(P,b,u,d*.93,(r,r+7,r+12))
        for u,o in((0,0),(2,0),(4,7),(6,0 if modo=="pesto" else 12),(8,7),(10,0)):bas(P,b,u,1.8,rb+o,1 if u%6==0 else .82)
    U="k:x...o.......;s:......X.....;h:x.x.x.x.x.x.";U2="k:x...x...x...;s:......X...o.;h:x.x.x.x.x...;o:..........x.";V="k:x...x.....x.;s:......X.....;r:x.x.x.x.x.x.;j:..x...x...x.";DD="k:xxxxxxxxxxxx;s:......X.....;n:x.....x.....";R="s:x.x.x.xxXXXX;t:..x.........;f:......x."
    for i in range(8):                       # intro: fisarmonica sola, poi si riempie
        b=i-8;c=cA[i];P.forma[b]=[c]
        if i<4:
            for u in(0,6):[P.metti("fi",b,u,fisa(m,P.sixt*3.2,.42,m+i),1,.2) for m in tri(c,50)]
            P.drum(b,"j:x...x.x...x.;p:......x....." if i>1 else "j:x.....x.....")
        else:base(b,c,"galoppo" if i<7 else "pesto");P.drum(b,U if i<7 else R)
    mel(P,-8,A,2,sfisa(P,1.05));P.drum(-4,"c:x")
    def terza(b,u,m):
        r,q=acc(P.forma[b][0]);k=m-3
        while (k-r)%12 not in q:k-=1
        return k
    def sez(b0,note,ac,modo,dr,strum):
        for g in(0,1):
            for i in range(8):
                b=b0+g*8+i;base(b,ac[i],modo);P.drum(b,dr[i%len(dr)])
                if i==0 or (g==1 and i==4):P.drum(b,"c:x")
            P.drum(b0+g*8+7,"t:......x.x...;f:.........x.x" if g==0 else R)
            for q in strum[g]:mel(P,b0+g*8,note,2,q)
    fi=sfisa(P);fi3=sfisa(P,.95,0,terza);ma=smando(P,.95);ma0=smando(P,.8,0,False);ot=sott(P,.85,-12);ot2=sott(P,.8,-12,[12]);gl=slead(P,.75)
    sez(0,A,cA,"galoppo",[U,U2],[[fi],[fi3,ma0]]);sez(16,B,cB,"largo",[V],[[ma,ot],[fi3,ma]]);sez(32,Z,cC,"pesto",[U2,V],[[ot2],[ot2,gl]])
    for i in range(16):                      # pausa: organo e mandolino, passo largo
        b=48+i;c=cP[i%8];P.forma[b]=[c];rb=su(acc(c)[0],28);bas(P,b,0,5.5,rb);bas(P,b,6,3.5,rb+7,.8);bas(P,b,10,1.8,rb+12,.8);org(P,b,0,11.6,tri(c,52),.4)
        n=tri(c,69);n=n+[n[0]+12]
        for j in range(6):P.metti("ma",b,j*2,mando(n[(0,1,2,3,2,1)[j]],.3,.85,j+b),1,.4)
        P.drum(b,"k:x.....o.....;p:......x.....;j:x.x.x.x.x.x." if i<8 else "k:x...x...x...;p:......x.....;h:x.x.x.x.x.x.;j:x.x.x.x.x.x.",v=.85)
        if i>=8:mel(P,b,[[(m if c!="Dm" or i<14 else m,d) for m,d in q] for q in [[(74,3),(77,3)],[(76,2),(77,1),(74,3)],[(74,3),(77,2),(74,1)],[(70,3),(74,3)],[(74,3),(79,2),(77,1)],[(76,1),(74,1),(70,1),(67,3)],[(69,3),(73,3)],[(76,3),(73,3)]][i-8:i-7]],2,sfisa(P,.6))
    P.drum(48,"c:x")
    for i in range(8):                       # salita sul La
        b=64+i;P.forma[b]=["A"];q=2 if i<4 else 1
        for u in range(0,12,q):chit(P,b,u,q*.7,(45,52),True,.55+.06*i)
        for u in range(0,12,2):bas(P,b,u,1.7,33,.85)
        P.drum(b,"k:x.....x.....;s:o.....o....." if i<2 else "k:x..x..x..x..;s:o.o.o.o.o.o." if i<5 else "k:x.x.x.x.x.x.;s:xxxxxxxxxxxx" if i<7 else "s:XXXXXX......;y:......X.....")
        if i%2==0:stab(P,b,0,10,[(57,61),(57,61,64),(61,64,69),(61,64,69,73)][i//2],.65+.05*i)
    soffio(P,64,8)
    sez(72,A,cA,"galoppo",[DD,DD.replace("X.....;n","X...XX;n")],[[fi3,ot],[fi3,ot,gl,ma0]])
    for b in(72,76,80,84):P.drum(b,"y:......X.....")
    sez(88,B,cB,"largo",[V],[[fi3,ot2],[fi3,ma,gl,ot2]])
    for i in range(8):                       # domanda e risposta, poi si ricomincia
        b=104+i;c=cC[i];base(b,c,"pesto");P.drum(b,U2 if i<7 else R);stab(P,b,0,2,tri(c,55),.9);stab(P,b,6,2,tri(c,57),.8)
        if i%2:mel(P,b,[{"Bb":[(86,1),(84,1),(82,1),(81,1),(77,1),(74,1)],"Dm":[(86,1),(84,1),(81,1),(79,1),(77,1),(74,1)],"A":[(73,1),(76,1),(79,1),(82,1),(79,1),(76,1)]}[c]],2,fi)
    P.drum(104,"c:x")
    return P
def festa():
    P=Pezzo("Festa",132,4,2,48);P.auto=[(24,32,-2.4),(32,48,.8)];P.forma={}
    A=[[(74,1),(79,1),(79,1),(81,1),(83,2),(79,2)],[(84,1),(83,1),(81,1),(79,1),(81,4)],[(74,1),(78,1),(78,1),(79,1),(81,2),(78,2)],[(83,1),(81,1),(79,1),(78,1),(79,4)],[(83,1),(83,1),(84,1),(86,3),(83,2)],[(88,2),(86,1),(84,1),(83,2),(79,2)],[(81,1),(83,1),(84,1),(83,1),(81,2),(78,2)],[(79,6),(0,2)]]
    cA=["G","C D","D","G","G","C G","D","G"]
    B=[[(83,3),(81,1),(79,2),(76,2)],[(78,3),(79,1),(81,4)],[(79,3),(78,1),(76,2),(72,2)],[(74,4),(79,4)],[(81,1),(81,1),(83,1),(84,1),(86,2),(84,2)],[(83,2),(81,2),(79,2),(76,2)],[(81,3),(79,1),(78,4)],[(81,2),(83,2),(84,2),(78,2)]]
    cB=["Em","D","C","G","Am","Em","D","D"]
    def base(b,c,pieno=True):
        cc=c.split();P.forma[b]=cc;Lu=16//len(cc)
        for i,q in enumerate(cc):
            rb=su(acc(q)[0],31);n=tri(q,55)
            for u in range(0,Lu,4):
                bas(P,b,i*Lu+u,2.6,rb+(0 if u%8==0 else (7 if rb<38 else -5)));org(P,b,i*Lu+u+2,1.2,n,.42)
                if pieno:
                    chit(P,b,i*Lu+u+2,1.1,n,False,.7)
                    for m in n:P.metti("fi",b,i*Lu+u+2,fisa(m+12,P.sixt*1.1,.22,m+u),1,.3)
    S1="k:x...x...x...x...;s:....X.......X...;h:x.x.x.x.x.x.x.x.;j:..x...x...x...x.";S2="k:x...x...x...x.x.;s:....X..-....X.xx;h:x.x.x.x.x.x.x...;o:..............x."
    P.drum(-2,"s:x..x..x.x.x.x.x.;k:x.......x.......;c:x");P.drum(-1,"s:x..x..x.x.xxXXXX;t:........x;f:............x.x.;k:x.......x.......;y:............X...")
    d=(62,66,69,74);stab(P,-2,0,2,d);stab(P,-2,6,2,d,.9);stab(P,-2,8,7,d)
    for b in(-2,-1):P.forma[b]=["D"];bas(P,b,0,14,38)
    mel(P,-1,[[(74,1),(76,1),(78,1),(79,1),(81,1),(83,1),(84,1),(78,1)]],2,sott(P,.9,0,[-12]))
    def sez(b0,note,ac,strum):
        for i in range(8):
            base(b0+i,ac[i]);P.drum(b0+i,S1 if i%2==0 else S2)
            if i%4==0:P.drum(b0+i,"c:x")
        P.drum(b0+7,"s:..........xxxxXX;t:........x")
        for q in strum:mel(P,b0,note,2,q)
    def armon(b,u,m):
        cc=P.forma[b];r,q=acc(cc[min(len(cc)-1,int(u*len(cc)/16))]);k=m-3
        while (k-r)%12 not in q:k-=1
        return k
    fi=sfisa(P,.95,0,armon);ma=smando(P,.9)
    def ott(b,u,d,m):sott(P,.85,0,[armon(b,u,m)-m,-12],1.1)(b,u,d,m)
    sez(0,A,cA,[ott]);sez(8,A,cA,[fi,ma]);sez(16,B,cB,[ott,sfisa(P,.6)])
    for i in range(8):                       # pausa col battimani
        b=24+i;base(b,cA[i],False);P.drum(b,"k:x...x...x...x...;p:..x...x...x...x.;j:x.x.x.x.x.x.x.x.",v=.9)
        if i in(3,7):P.drum(b,"y:........x...x...")
    P.drum(24,"c:x");P.drum(31,"s:........xxxxXXXX");mel(P,24,A,2,smando(P,1.15));mel(P,28,A[4:],2,sfisa(P,.7,-12))
    sez(32,B,cB,[ott,fi,ma]);sez(40,A,cA,[ott,fi,ma]);P.drum(40,"y:X.......x.......");P.drum(44,"y:X.......x.......")
    return P

SENZA="--senza" in sys.argv
def lu(l,r):
    z=kw(l.astype(float),SR)**2+kw(r.astype(float),SR)**2;q=z[:len(z)//4410*4410].reshape(-1,4410).mean(1);q=np.convolve(q,np.ones(4)/4,"valid");q=q[q>1e-7];q=q[q>q.mean()*.1];return -.691+10*np.log10(q.mean())
def missa(P,uscita,meta=-14.):
    n=P.n;T=int(P.dur*SR);S=P.st;Fe=P.nome=="Festa";F=lambda *a:[C.c_float(q) for q in a]
    tot=[np.zeros(n,f32),np.zeros(n,f32)];rev=[np.zeros(n,f32),np.zeros(n,f32)]
    if "g" in S:
        for c in(0,1):S["g"][c]=ampli(S["g"][c]*.13,g=5 if Fe else 22,lp=4600+300*c,mid=5-c)
    if "gl" in S:x=ampli(S["gl"][0]*.3,g=14,lp=5200,mid=6);S["gl"]=[x,x*.9]
    x=bq(S["b"][0],"hp",35);x=np.tanh(1.3*(.65*x+.5*bq(np.tanh(5*bq(x,"hp",160)),"lp",3200)));x=bq(bq(x,"pk",90,1,2.5),"pk",800,1,3);S["b"]=[x,x.copy()]
    l,r=S["dr"];a,b=l.copy(),r.copy();k=((l+r)*.5).astype(f32);L.comp(p(a),p(b),p(k),n,*F(SR,-28,6,.004,.09,6));S["dr"]=[np.tanh((l+a*1.4)*.8),np.tanh((r+b*1.4)*.8)]
    d=np.zeros(n,f32);e=np.exp(-np.arange(int(.2*SR))/(.055*SR)).astype(f32)   # la cassa fa posto a basso e chitarre
    for t in P.kicks:
        i=int(t*SR);m=min(len(e),n-i)
        if m>0:d[i:i+m]=np.maximum(d[i:i+m],e[:m])
    for k in("b","g","or"):
        if k in S:S[k]=[x*(1-(.42 if k=="b" else .22)*d) for x in S[k]]
    man={"g":.05,"b":0,"dr":.1,"fi":.22,"ma":.26,"ot":.26,"gl":.28,"fx":.3,"hey":.4,"or":.2}
    rif={"g":-24 if Fe else -17.5,"b":-18.5,"dr":-14.5,"fi":-17,"ma":-20,"ot":-18,"gl":-19,"fx":-27,"hey":-22,"or":-23}
    man["pu"]=.34;rif["pu"]=-18.5;man.update(getattr(P,"man",{}));rif.update(getattr(P,"rif",{}))   # chitarra pulita, e i livelli propri del pezzo
    M=T//4410*4410
    for k in list(S):                        # ogni strumento al suo livello medio, sulle parti in cui suona
        l,r=S.pop(k)
        if SENZA and k in("dr","hey","fx"):continue
        q=np.sqrt(((l[:M]**2+r[:M]**2)/2).reshape(-1,4410).mean(1));q=q[q>q.max()*.1];g=10**(rif[k]/20)/np.sqrt((q**2).mean());l=l*g;r=r*g
        if k in("fi","ma","ot","gl","pu"):
            dl=int(3*P.sixt*SR);l2=l.copy();r2=r.copy();r2[dl:]+=.17*l[:-dl];l2[2*dl:]+=.1*r[:-2*dl];l,r=l2,r2
        tot[0]+=l;tot[1]+=r;rev[0]+=l*man[k];rev[1]+=r*man[k]
    for b0,b1,db in P.auto:                  # respiro: la pausa scende, il ritornello finale sale
        i,j=[int((P.intro+q)*P.bar*SR) for q in(b0,b1)];w=int(.12*SR);c=np.interp(np.arange(n),[i-w,i,j-w,j],[0,1,1,0]);g=10**(db*c/20).astype(f32)
        for z in tot+rev:z*=g
    ir=riverbero(*getattr(P,"sala",(1.5,6500,3)))
    for c in(0,1):
        x=rev[c];q=getattr(P,"tagli",())
        if q:                                                                  # e anche la sala: il riverbero del pieno sfuma in un quarto invece di trascinarsi nel vuoto
            i=int((P.intro+q[0])*P.bar*SR);a=x.copy();a[i:]=0;y=fftconvolve(a,ir[c])[:n];w=int(4*P.sixt*SR);y[i:i+w]*=np.linspace(1,.12,w)**1.5;y[i+w:]*=.12**1.5;tot[c]+=(y+fftconvolve(x-a,ir[c])[:n]).astype(f32)*1.6
        else:tot[c]+=fftconvolve(x,ir[c])[:n].astype(f32)*1.6
    l,r=[np.ascontiguousarray(bq(bq(bq(x,"hp",32),"pk",190,.7,2.6),"hs",7500,.7,2.5)[:T],f32).copy() for x in tot]
    k=np.ascontiguousarray(bq((l+r)*.5,"hp",120),f32);L.comp(p(l),p(r),p(k),T,*F(SR,-17,2.2,.018,.16,8))
    tetto=10**(-1.9/20);g=1.
    for giro in range(6):
        a,b=[(np.tanh(x*g*.9)/.9).astype(f32) for x in(l,r)];pk=np.zeros(T,f32)
        for x in(a,b):pk=np.maximum(pk,np.abs(resample_poly(x,4,1))[:4*T].reshape(-1,4).max(1).astype(f32))
        L.limi(p(a),p(b),p(pk),T,C.c_float(tetto),88,*F(.08,SR));m=lu(a,b)
        if abs(m-meta)<.05:break
        g*=10**((meta-m)/20)
    fade=int(.05*SR);a[-fade:]*=np.linspace(1,0,fade);b[-fade:]*=np.linspace(1,0,fade)
    print(P.nome,"LUFS",round(m,2),"riduzione max dB",round(float(20*np.log10(pk.max()/tetto)),1),flush=True)
    from scipy.io import wavfile;wavfile.write(uscita+".wav",SR,np.stack([a,b],1))
    json.dump(dict(bar=P.bar,intro=P.intro,giro=P.giro,da=P.intro*P.bar,a=P.fine,dur=P.dur,forma={str(k):v for k,v in P.forma.items()}),open(uscita+".json","w"))
if __name__=="__main__":
    for q in [x for x in sys.argv[1:] if x[0]!="-"]:
        t=time.time();P=dict(barufa=barufa,furlana=furlana,festa=festa)[q]();print(q,"suonato in",round(time.time()-t),"s, dura",round(P.dur,1),flush=True);missa(P,"/home/claude/suono/mus_"+q+("_nd" if SENZA else ""),-13.5);print("fatto",round(time.time()-t),flush=True)
