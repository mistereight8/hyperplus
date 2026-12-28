# Temporae (la band di Giulio, post rock) e tre brani per la scelta: Caigo, Spriseto, Galeria
import sys,time
from pezzi3 import *
def puli(P,b,u,d,m,v=1.,pan=0):              # chitarra pulita col suo coro: due corde appena stonate
    n=int((d*P.sixt+.5)*SR);t=np.arange(n)/SR;R=rng("pu",b,u);x=sum(ks(n,hz(m)*2**(c/1200),R.integers(1<<30),.55,.36,2.6,.13+.09*i,.6) for i,c in enumerate((-5,6)))
    x=bq(bq(x,"hp",150),"pk",2600,1,3);P.metti("pu",b,u,(x*np.minimum(1,(n-np.arange(n))/(.12*SR))).astype(f32),v,pan)
def tremolo(P,v=1.,ott=0,voci=()):           # la nota lunga ribattuta a sedicesimi, che cresce: il suono del genere
    def f(b,u,d,m):
        q=int(round(d))
        for o in[0]+list(voci):
            for i in range(q):
                n=int(P.sixt*2.6*SR);R=rng("tr%d"%o,b,u+i);x=ks(n,hz(m+ott+o)*2**(R.uniform(-5,5)/1200),R.integers(1<<30),.85,.34,2.2,.12,.5)
                P.metti("gl",b,u+i,(x*np.minimum(1,(n-np.arange(n))/(.02*SR))).astype(f32),v*(.7 if o else 1)*(1 if i%2==0 else .82)*(.72+.28*np.sin(np.pi*(i+.5)/q)))
    return f
def arpa(P,b,c,v=1.,lo=62,giro=(0,2,1,3,2,4,3,1)):
    n=tri(c,lo);n=n+[q+12 for q in n]
    for j,i in enumerate(giro):puli(P,b,j*2,2.6,n[i],v*(1 if j%4==0 else .82),(-.45,.45)[j%2])
def pad(P,b,c,v):org(P,b,0,15.6,tri(c,50),v)
def temporae():
    P=Pezzo("Temporae",138,4,4,56);P.tagli=(24,);P.auto=[(0,8,-3.4),(8,16,-2.),(24,32,-6),(32,40,-3.6),(40,48,1.),(48,56,2.2)];P.forma={};P.sala=(3.4,7200,5);P.man={"gl":.5,"pu":.55,"g":.16,"dr":.16,"or":.4};P.rif={"gl":-17.5,"pu":-19,"g":-18.5,"or":-22}
    W=[[(78,8)],[(74,4),(79,4)],[(81,6),(78,2)],[(76,8)],[(78,4),(83,4)],[(86,6),(83,2)],[(79,4),(76,4)],[(78,4),(73,4)]]
    V=[[(66,8)],[(71,8)],[(67,8)],[(74,6),(71,2)],[(66,4),(69,4)],[(74,8)],[(73,4),(69,4)],[(64,8)]]
    Z=[[(90,8)],[(86,4),(91,4)],[(93,6),(90,2)],[(88,8)],[(90,4),(95,4)],[(98,6),(95,2)],[(91,4),(88,4)],[(90,4),(85,4)]]
    cP=["Bm","Bm","G","G","D","D","A","A"];cM=["Bm","G","D","A","Bm","G","Em","F#m"]
    D1="k:x.....x.x.....x.;r:x.x.x.x.x.x.x.x.;s:....X.......X...";D2="k:x..x..x.x..x..x.;r:x.x.x.x.x.x.x.x.;s:....X..o....X.o.";M1="k:x..x..x.x.x...x.;s:....X.......X..x;o:x...x...x...x...";M2="k:x.x...x.x..x..x.;s:....X.......X.xx;o:x...x...x...x...";T="k:x...x...x...x...;f:x..x..x.x..x..x.;m:......x.......xx";Q="k:x.......x.......;r:x...x...x...x..."
    def piova(b,c):P.forma[b]=[c];arpa(P,b,c);passo_b(P,b,c,[(u,1.9,0) for u in range(0,16,2)],.85);pad(P,b,c,.25)
    def quieta(b,c):P.forma[b]=[c];arpa(P,b,c,1.1);passo_b(P,b,c,((0,15,0),),.7);pad(P,b,c,.5)
    def muro(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36)
        for u in range(0,16,2):chit(P,b,u,1.95,(r,r+7,r+12,r+19),False,1 if u%8==0 else .82)
        passo_b(P,b,c,[(u,1.9,0 if u<12 else 7) for u in range(0,16,2)]);arpa(P,b,c,.5,74);pad(P,b,c,.4)
    for i in range(4):(quieta if i<2 else piova)(i-4,["Bm","Bm","G","A"][i]);P.drum(i-4,["c:o",Q,D1,"k:x...x...x...x...;s:x.x.x.x.xxxxXXXX;f:x...x...x.x.x.x."][i])
    P.drum(0,"c:X");soffio(P,-2,2)
    monta(P,[(0,V,cP,piova,[D1,D2],[tremolo(P,.55)],.9),(8,V,cP,piova,[D2],[tremolo(P,.7),tremolo(P,.55,12)],.95),(16,W,cM,muro,[M1,M2],[tremolo(P,1.)],1),(24,V,cP,quieta,[Q],[tremolo(P,.4)],.72),(32,V,cP,piova,[T],[tremolo(P,.6,0,(12,))],.95),(40,W,cM,muro,[M1,M2],[tremolo(P,1.,0,(7,)) if 0 else tremolo(P,1.)],1),(48,Z,cM,muro,[M2,M1],[tremolo(P,.95),tremolo(P,.7,-12)],1.05)])
    for b in(16,20,40,44,48,52):P.drum(b,"c:X;n:....x...")
    P.drum(38,"s:x...x...x.x.x.x.");P.drum(39,"s:x.x.x.x.xxxxXXXX;f:x...x...x...x...");soffio(P,14,2,.6);soffio(P,36,4,.8);return P
def caigo():
    P=Pezzo("Caigo",96,4,2,32);P.auto=[(16,24,-1.)];P.forma={};P.sala=(3.8,5200,7);P.man={"pu":.6,"gl":.6,"or":.5,"ma":.5,"dr":.2};P.rif={"pu":-15.5,"gl":-23,"or":-20,"dr":-20.5,"b":-19.5}
    A=[[(81,6),(79,2)],[(76,8)],[(77,4),(81,4)],[(74,8)],[(81,4),(84,4)],[(79,6),(76,2)],[(77,4),(74,4)],[(72,8)]]
    B=[[(74,6),(77,2)],[(82,8)],[(81,4),(77,4)],[(79,8)],[(77,4),(81,4)],[(82,6),(81,2)],[(79,4),(76,4)],[(76,8)]]
    cA=["F","C","Dm","Bb","F","C","Bb","F"];cB=["Dm","Bb","F","C","Dm","Bb","C","C"]
    N1="k:x.....x.........;s:........o.......;r:x...x.x.x...x.x.";N2="k:x.....x...x.....;s:........o.....-.;r:x...x.x.x...x.x."
    def lento(b,c):P.forma[b]=[c];arpa(P,b,c,1.,60);passo_b(P,b,c,((0,7.6,0),(8,5.6,0),(14,1.8,7)),.8);pad(P,b,c,.4)
    def solo(b,c):P.forma[b]=[c];arpa(P,b,c,1.,65,(0,1,2,3,4,3,2,1));pad(P,b,c,.5);passo_b(P,b,c,((0,15,0),),.7)
    for i in range(2):solo(i-2,["F","C"][i])
    for b0,note,ac,modo,dr,st in((0,A,cA,lento,(N1,N2),[smando(P,.8)]),(8,A,cA,lento,(N1,N2),[smando(P,.8),tremolo(P,.6,-12)]),(16,B,cB,solo,("r:x...x...x...x...",),[tremolo(P,.6)]),(24,B,cB,lento,(N1,N2),[smando(P,.8),tremolo(P,.7)])):
        for i in range(8):modo(b0+i,ac[i]);P.drum(b0+i,dr[i%len(dr)],v=.8)
        for q in st:mel(P,b0,note,2,q)
    P.drum(0,"c:-");P.drum(24,"c:o");soffio(P,22,2,.4);return P
def spriseto():
    P=Pezzo("Festa",118,4,2,40);P.auto=[(16,24,-1.2)];P.forma={}
    A=[[(77,2),(76,1),(74,3),(69,2)],[(71,2),(74,2),(79,3),(77,1)],[(76,2),(79,1),(84,3),(83,2)],[(81,6),(0,2)],[(77,2),(76,1),(74,3),(77,2)],[(79,2),(83,2),(86,3),(83,1)],[(84,2),(83,1),(79,3),(76,2)],[(72,6),(0,2)]]
    B=[[(81,3),(84,1),(81,2),(77,2)],[(79,3),(83,1),(79,2),(76,2)],[(77,3),(81,1),(77,2),(74,2)],[(76,4),(72,4)],[(81,3),(84,1),(89,2),(84,2)],[(83,3),(79,1),(76,4)],[(74,2),(77,2),(81,2),(84,2)],[(83,4),(79,4)]]
    cA=["Dm","G","C","Am","Dm","G","C","C"];cB=["F","Em","Dm","C","F","Em","Dm","G"]
    B1="k:x.....x.x.....x.;j:x.x.x.x.x.x.x.x.;t:x..x..x...x..x..;h:..x...x...x...x.";B2="k:x.....x.x.....x.;j:x.x.x.x.x.x.x.x.;t:x..x..x...x..x..;h:..x...x...x...x.;s:............o..o"
    def bossa(b,c,v=1.):
        P.forma[b]=[c];q=12 if su(acc(c)[0],28)<33 else 0;passo_b(P,b,c,((0,2.6,0),(3,.9,7),(4,3.4,7),(8,2.6,q),(11,.9,7),(12,3.4,7)),.95*v);n=tri(c,57);n=n+[n[0]+12]
        for u in(0,3,6,10,13):
            for m in n:puli(P,b,u,1.3,m,.4*v,-.3)
        org(P,b,2,2,tri(c,60),.22*v);org(P,b,8,5,tri(c,60),.22*v)
    for i in range(2):bossa(i-2,["Dm","G"][i],.85);P.drum(i-2,"j:x.x.x.x.x.x.x.x.;t:x..x..x...x..x.." if i==0 else B1,v=.8)
    fi=sfisa(P,.8);ma=smando(P,.9);ot=sott(P,.55,0,[],.7)
    for b0,note,ac,st in((0,A,cA,[ma]),(8,A,cA,[fi,smando(P,.5,12)]),(16,B,cB,[ot]),(24,B,cB,[fi,ot]),(32,A,cA,[ot,ma])):
        for i in range(8):bossa(b0+i,ac[i]);P.drum(b0+i,B1 if i%2==0 else B2,v=.8)
        P.drum(b0+7,"m:..........x.x...;f:..............x.",v=.7)
        for q in st:mel(P,b0,note,2,q)
    P.drum(0,"n:o");P.drum(16,"c:-");return P
def galeria():
    P=Pezzo("Galeria",128,4,2,40);P.auto=[(16,24,-1.4),(32,40,.6)];P.forma={};P.rif={"or":-18.5,"g":-20.5}
    A=[[(76,2),(79,2),(83,3),(81,1)],[(79,4),(76,4)],[(79,2),(76,2),(72,2),(76,2)],[(78,6),(74,2)],[(76,2),(79,2),(83,3),(86,1)],[(86,4),(83,4)],[(84,2),(81,2),(76,2),(81,2)],[(83,4),(78,4)]]
    B=[[(84,3),(83,1),(79,4)],[(81,3),(79,1),(78,4)],[(79,2),(83,2),(88,4)],[(86,4),(83,4)],[(84,3),(86,1),(88,4)],[(86,3),(84,1),(81,4)],[(83,2),(78,2),(75,2),(78,2)],[(83,8)]]
    cA=["Em","Em","C","D","Em","G","Am","B"];cB=["C","D","Em","G","C","D","B","B"]
    G1="k:x...x...x...x...;p:....x.......x...;h:x.xxx.xxx.xxx.xx;o:..x...x...x...x.";G2="k:x...x...x..x..x.;p:....x.......x..x;h:x.xxx.xxx.xxx.xx;o:..x...x...x...x."
    def sala(b,c,v=1.,forte=False):
        P.forma[b]=[c];passo_b(P,b,c,[(u,.9,12 if u%4==2 else 0) for u in(0,2,3,6,7,8,10,11,14,15)],.95*v);n=tri(c,64);n=n+[q+12 for q in n]
        for j in range(16):org(P,b,j,.8,[n[(0,2,4,2,1,3,5,3)[j%8]]],(.6 if j%4==0 else .42)*v)
        if forte:
            r=su(acc(c)[0],40)
            for u in(0,6,12):chit(P,b,u,3.4,(r,r+7,r+12),False,.8)
        else:
            for u in(3,6,11,14):chit(P,b,u,.7,tri(c,59),True,.6*v)
    for i in range(2):sala(i-2,["Em","B"][i],.8);P.drum(i-2,"k:x...x...x...x..." if i==0 else "k:x...x...x...x...;s:....x...x.x.xxXX;p:....x.......x...")
    gl=slead(P,1.);ot=sott(P,.8,-12)
    for b0,note,ac,st,fo in((0,A,cA,[gl],0),(8,A,cA,[gl,sott(P,.7,0)],0),(16,B,cB,[smando(P,1.)],0),(24,B,cB,[ot,sott(P,.7,0)],1),(32,A,cA,[gl,ot],1)):
        for i in range(8):sala(b0+i,ac[i],1,fo);P.drum(b0+i,G1 if i%2==0 else G2)
        P.drum(b0+7,"t:........x.x.....;m:............x.x.");P.drum(b0,"c:x")
        for q in st:mel(P,b0,note,2,q)
    soffio(P,22,2,.5);return P
NOMI=dict(temporae="Temporae",caigo="Caigo",spriseto="Spriseto",galeria="Galeria")
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=globals()[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
