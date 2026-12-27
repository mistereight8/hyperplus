# AquaEterna: il brano di Dio Nutria, il boss finale. Re minore, coro, organo, ottoni, archi a sedicesimi, tamburi grossi e due chitarre sotto
import sys,time
from pezzi7 import *
VOC=dict(a=((760,1.,6),(1180,.8,7),(2700,.4,8)),o=((470,1.,6),(880,.75,7),(2600,.25,8)),e=((520,1.,6),(1800,.6,8),(2500,.4,8)))
def coro(P,b,u,d,note,vo="a",v=1.):                      # quattro persone per nota: denti di sega appena stonati dentro alle vocali
    n=int((d*P.sixt+.22)*SR);t=np.arange(n)/SR
    for j,m in enumerate(note):
        R=rng("co"+vo,b,u+j*.01);x=np.zeros(n,f32)
        for q in range(4):
            f=hz(m)*2**((R.uniform(-13,13)+16*np.sin(2*np.pi*(4.9+.3*q)*t+R.uniform(0,6))*np.minimum(1,t/.5))/1200);x+=(2*((np.cumsum(f)/SR+R.uniform())%1)-1).astype(f32)
        y=sum(bq(x,"bp",f,q)*g for f,g,q in VOC[vo])+.10*bq(x,"lp",420);y+=.05*bq(nz(n,int(m)+b+70),"bp",3200,1)
        P.metti("vo",b,u,(y*np.minimum(1,t/(.05 if d<6 else .14))*np.minimum(1,(n-np.arange(n))/(.2*SR))).astype(f32),v,(-.5,.4,-.2,.55,0)[j%5])
def arco(P,b,u,d,m,v=1.,pan=0):                          # violini corti, presi di punta
    n=int((d*P.sixt+.05)*SR);t=np.arange(n)/SR;R=rng("ar",b,u);x=np.zeros(n,f32)
    for q in range(3):x+=(2*((hz(m)*2**(R.uniform(-9,9)/1200)*t+R.uniform())%1)-1).astype(f32)
    x=bq(bq(x,"lp",3600),"hp",190)+.25*bq(nz(n,int(m)+int(u)),"bp",2600,1)*np.exp(-t/.02);P.metti("la",b,u,(x*np.minimum(1,t/.006)*np.exp(-t/.16)*np.minimum(1,(n-np.arange(n))/500)).astype(f32),v,pan)
def campana(P,b,u,m,v=1.):                               # il campanile
    n=int(4.2*SR);t=np.arange(n)/SR;f=hz(m);y=sum(g*np.sin(2*np.pi*f*r*t+r)*np.exp(-t/k) for r,g,k in((.5,.6,2.2),(1,1,1.6),(1.19,.6,1.2),(1.5,.4,.9),(2,.6,.8),(2.74,.35,.5),(3.76,.25,.3),(5.4,.18,.15)))
    P.metti("vb",b,u,(y*np.minimum(1,t/.002)*np.minimum(1,(n-np.arange(n))/4000)).astype(f32),v,.1)
def aqua():
    P=Pezzo("AquaEterna",144,4,4,56);P.forma={};P.auto=[(0,8,-2.2),(24,32,-4.6),(48,56,1.)];P.sala=(3.2,6400,17)
    P.man={"vo":.55,"la":.3,"ot":.38,"or":.45,"vb":.6,"dr":.16,"g":.1};P.rif={"vo":-19.5,"la":-19.5,"ot":-14.8,"gl":-17,"or":-22.5,"vb":-21,"g":-19,"dr":-13.8}
    # accordi: discesa della strofa, ritornello che si apre sul Si bemolle
    cS=["Dm","Dm","Bb","C","Dm","Dm","Gm","A"];cR=["Bb","C","Dm","Dm","Gm","Dm","Bb","A"];cC=["Dm","C","Bb","F","Gm","Dm","A","A"]
    # temi, in ottavi
    S=[[(62,3),(65,1),(69,4)],[(67,1),(65,1),(64,1),(62,1),(64,2),(57,2)],[(62,3),(65,1),(70,4)],[(72,1),(70,1),(67,1),(64,1),(67,4)],[(69,3),(72,1),(74,4)],[(72,1),(70,1),(69,1),(65,1),(69,4)],[(70,2),(69,1),(67,1),(70,2),(74,2)],[(73,4),(69,4)]]
    T=[[(74,3),(77,1),(77,4)],[(76,3),(74,1),(72,4)],[(74,3),(69,1),(77,4)],[(76,1),(74,1),(72,1),(74,1),(69,4)],[(70,3),(74,1),(79,4)],[(77,3),(76,1),(74,4)],[(77,2),(74,2),(82,2),(79,2)],[(81,4),(85,4)]]
    K1="k:X..x..x.X...x...;s:....X.......X...;t:..............x.;f:x.......x.......";K2="k:X..x..x.X..x..x.;s:....X.......X.xx;f:x.......x...x...";G1="f:X..x..x.X.x.x...;m:....x.......x.x.";G2="f:X..x..x.X.x.x.xx;m:....x...x...x.x.;k:x.......x......."
    B1="k:x.x.x.x.x.x.x.x.;s:....X.......X...;r:x...x...x...x...";B2="k:xxxxxxxxxxxxxxxx;s:....X.......X.xx;o:x...x...x...x..."
    def corsa(b,c,v=1.,lo=62):                           # sedicesimi: fondamentale ribattuta, l'arpeggio salta fuori sugli accenti
        n=tri(c,lo);r=su(acc(c)[0],50);g=(r,r,n[0],r,r,n[1],r,r,n[2],r,r,n[1],r,n[2],n[1],n[0])
        for j,m in enumerate(g):arco(P,b,j,.9,m,v*(1 if j%3==2 or j==0 else .72),(-.35,.35)[j%2])
    def fondo(b,c,colpi=((0,3.6,0),(6,1.7,0),(8,3.6,0),(12,3.6,0)),v=1.):passo_b(P,b,c,colpi,v)
    def gregoriano(b,c,vo="o",v=.8):P.forma[b]=[c];r=su(acc(c)[0],45);coro(P,b,0,15.4,(r,r+7,r+12),vo,v)
    def marcia_(b,i):c=cS[i];P.forma[b]=[c];corsa(b,c,.9);fondo(b,c);org(P,b,0,15.4,tri(c,50),.35)
    def pieno(b,c,alto=62,v=1.):
        P.forma[b]=[c];r=su(acc(c)[0],36)
        for u,d in((0,2.8),(3,2.8),(6,1.8),(8,2.8),(11,2.8),(14,1.8)):chit(P,b,u,d,(r,r+7,r+12),False,1)
        fondo(b,c,((0,2.8,0),(3,2.8,0),(6,1.8,0),(8,2.8,0),(11,2.8,7),(14,1.8,0)));coro(P,b,0,15.2,tri(c,alto),"a",v);org(P,b,0,15.4,tri(c,50)+[r],.6);corsa(b,c,.6,69)
    def battaglia(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],38)
        for u in range(0,16,1):chit(P,b,u,.9,(r,r+7),True,1 if u%4==0 else .8)
        fondo(b,c,[(u,1.8,0) for u in range(0,16,2)],.95);corsa(b,c,.8,69)
        n=tri(c,57)
        for u,d in((0,1.4),(3,1.4),(6,1.4),(10,1.4)):coro(P,b,u,d,n,"e" if u==10 else "a",1.05)
    def quiete(b,c):P.forma[b]=[c];org(P,b,0,15.4,tri(c,62)+[su(acc(c)[0],38)],.9);arpa(P,b,c,.45,74);coro(P,b,0,15.4,tri(c,57),"o",.55)
    corni=sott(P,1.,-12,(12,));tromba=sott(P,.9);unis=sott(P,.7,-12)
    # apertura: campana, l'organo che si spalanca, il coro basso
    for i,c in enumerate(("Dm","Dm","Bb","A")):
        gregoriano(i-4,c,"o" if i<2 else "a",.7+.12*i);org(P,i-4,0,15.6,tri(c,50)+[su(acc(c)[0],26)],.6+.15*i);campana(P,i-4,0,62 if i<3 else 61,1)
    P.drum(-4,"c:o;f:X...............");P.drum(-3,"f:X.......x.......");P.drum(-2,G1);P.drum(-1,"f:x.x.x.x.x.x.xxxx;m:....x...x.x.xxxx;s:........x.x.XXXX");soffio(P,-2,2,.8)
    for i in range(8):marcia_(i,i);P.drum(i,(G1,G2)[i%2])
    for i in range(0,8,2):gregoriano(i,cS[i],"o",.7);gregoriano(i+1,cS[i+1],"a",.7)
    P.drum(0,"c:X");campana(P,0,0,62,.8);campana(P,4,0,62,.7)
    for i in range(8):marcia_(8+i,i);P.drum(8+i,(K1,K2)[i%2])
    mel(P,8,S,2,corni);P.drum(8,"c:X");P.drum(12,"c:x");P.drum(15,"t:........x.x.....;m:..........x.x...;f:............xxxx");soffio(P,14,2,.6)
    def rit(b0,st,v=1.,alto=62,dr=(K1,K2)):
        for i in range(8):pieno(b0+i,cR[i],alto,v);P.drum(b0+i,dr[i%2])
        for q in st:mel(P,b0,T,2,q)
        P.drum(b0,"c:X");P.drum(b0+4,"c:X");P.drum(b0+7,"s:............XXXX;t:........x.x.....;f:..........xx....");campana(P,b0,0,58,.6);campana(P,b0+4,0,55,.6)
    rit(16,[tromba,unis])
    # 24-32: dentro al tempio, solo organo e gocce
    for i in range(8):quiete(24+i,cC[i]);P.drum(24+i,"f:x.......x......." if i<4 else G1,v=.6)
    mel(P,24,[[(a,d) for a,d in q] for q in S],2,flicorno(P,.8,0));campana(P,24,0,62,1);campana(P,28,0,55,.9);P.drum(30,"s:x...x...x.x.x.x.");P.drum(31,"s:x.x.x.x.xxxxXXXX;f:x...x...x.x.xxxx");soffio(P,30,2,1.)
    for i in range(8):battaglia(32+i,cS[i]);P.drum(32+i,(B1,B2)[i//2%2])
    mel(P,32,S,2,slead(P,.8,12));mel(P,36,S[4:],2,corni);P.drum(32,"c:X");P.drum(36,"c:X");P.drum(39,"t:x.x.x.x.........;f:........xxxxXXXX")
    rit(40,[tromba,slead(P,.5)]);rit(48,[tromba,unis,slead(P,.55,12)],1.1,65,(K2,B2));soffio(P,46,2,.7);return P
NOMI=dict(aqua="AquaEterna")
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=globals()[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
