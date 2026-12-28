# Altri due pezzi post rock per la band di Giulio: Maree (tre quarti) e Tramontana (veloce, a scatti)
import sys,time
from pezzi5 import *
def suonaci(P):P.sala=(3.4,7200,5);P.man={"gl":.5,"pu":.55,"g":.16,"dr":.16,"or":.4};P.rif={"gl":-17.5,"pu":-18.5,"g":-18.5,"or":-22};P.forma={}
def maree():
    P=Pezzo("Maree",132,3,4,64);P.tagli=(24,);suonaci(P);P.auto=[(0,8,-3.2),(8,16,-1.8),(24,32,-6.5),(32,40,-4),(40,48,-1.5),(56,64,2.)]
    V=[[(69,6)],[(72,4),(69,2)],[(67,6)],[(71,4),(74,2)],[(76,6)],[(77,4),(72,2)],[(76,4),(79,2)],[(74,6)]]
    W=[[(81,6)],[(84,4),(81,2)],[(79,4),(84,2)],[(86,6)],[(88,4),(84,2)],[(89,6)],[(86,4),(83,2)],[(83,4),(80,2)]]
    cV=["Am","F","C","G","Am","F","C","G"];cW=["Am","F","C","G","Am","F","G","E"]
    D1="k:x...x.....x.;s:......X.....;r:x.x.x.x.x.x.";D2="k:x...x...x.x.;s:......X....o;r:x.x.x.x.x.x.";M1="k:x...x.....x.;s:......X.....;o:x..x..x..x..";M2="k:x.x.x...x.x.;s:......X...xx;o:x..x..x..x..";Q="k:x...........;r:x..x..x..x..";T="k:x..x..x..x..;f:x.x.x.x.x.x.;m:....x.....xx"
    def onda(b,c,v=1.,lo=62):
        n=tri(c,lo);n=n+[q+12 for q in n]
        for j,i in enumerate((0,2,3,4,3,2)):puli(P,b,j*2,2.8,n[i],v*(1 if j%3==0 else .82),(-.45,.45)[j%2])
    def culla(b,c):P.forma[b]=[c];onda(b,c);passo_b(P,b,c,((0,3.8,0),(4,1.8,0),(6,3.8,7),(10,1.8,0)),.85);org(P,b,0,11.6,tri(c,50),.28)
    def bassa(b,c):P.forma[b]=[c];onda(b,c,1.1);passo_b(P,b,c,((0,11,0),),.7);org(P,b,0,11.6,tri(c,50),.5)
    def alta(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36)
        for u in range(0,12,2):chit(P,b,u,1.95,(r,r+7,r+12,r+19),False,1 if u%6==0 else .8)
        passo_b(P,b,c,[(u,1.9,0) for u in range(0,12,2)]);onda(b,c,.5,74);org(P,b,0,11.6,tri(c,50),.4)
    for i in range(4):(bassa if i<2 else culla)(i-4,["Am","Am","F","G"][i]);P.drum(i-4,["c:o",Q,D1,"k:x..x..x..x..;s:x.x.xxxxXXXX"][i])
    for b0,note,ac,modo,dr,st,v in((0,V,cV,culla,[D1,D2],[tremolo(P,.55)],.9),(8,V,cV,culla,[D2],[tremolo(P,.7),tremolo(P,.5,12)],.95),(16,W,cW,alta,[M1,M2],[tremolo(P,1.)],1),(24,V,cV,bassa,[Q],[tremolo(P,.4)],.7),(32,V,cV,culla,[T],[tremolo(P,.6)],.9),(40,V,cV,culla,[T,D2],[tremolo(P,.7),tremolo(P,.6,12)],1),(48,W,cW,alta,[M1,M2],[tremolo(P,1.)],1),(56,W,cW,alta,[M2,M1],[tremolo(P,.95),tremolo(P,.7,-12),tremolo(P,.45,12)],1.05)):
        for i in range(8):modo(b0+i,ac[i]);P.drum(b0+i,dr[i%len(dr)],v=v)
        P.drum(b0+7,"t:......x.x...;m:........x.x.;f:..........xx",v=v)
        if v>=1:P.drum(b0,"c:X");P.drum(b0+4,"c:x")
        for q in st:mel(P,b0,note,2,q)
    P.drum(46,"s:x..x..x.x.x.");P.drum(47,"s:xxxxxxxxXXXX");soffio(P,14,2,.6);soffio(P,44,4,.8);return P
def tramontana():
    P=Pezzo("Tramontana",152,4,4,56);P.tagli=(24,);suonaci(P);P.auto=[(0,8,-2.6),(8,16,-1.4),(24,32,-6),(32,40,-3),(48,56,2.)]
    V=[[(76,8)],[(79,4),(76,4)],[(79,8)],[(84,4),(79,4)],[(83,8)],[(86,6),(83,2)],[(81,8)],[(78,4),(81,4)]]
    W=[[(88,8)],[(90,6),(86,2)],[(91,8)],[(86,4),(91,4)],[(88,4),(91,4)],[(93,6),(90,2)],[(95,8)],[(87,4),(90,4)]]
    cV=["Em","Em","C","C","G","G","D","D"];cW=["C","D","Em","G","C","D","Em","B"]
    S1="k:x..x..x...x.x...;s:....X..o.o..X...;h:x.x.x.x.x.x.x.x.";S2="k:x..x..x...x.x.x.;s:....X..o.o..X..x;h:x.x.x.x.x.x.x.x.";M1="k:x.x.x.x.x.x.x.x.;s:....X.......X...;o:x...x...x...x...";M2="k:x.x.x.x.x.x.x.x.;s:....X..x....X.xx;o:x...x...x...x...";Q="r:x..x..x...x.x...;k:x...............";T="k:x...x...x...x...;t:x..x..x.x..x..x.;f:..x..x.x..x..x.x"
    def dita(b,c,v=1.,lo=64):                # due mani sul manico: note vicine che si rincorrono
        n=tri(c,lo);n=n+[q+12 for q in n]
        for j,i in enumerate((0,3,1,4,2,4,1,3,0,3,2,5,1,4,2,3)):puli(P,b,j,1.5,n[i],v*(1 if j in(0,3,6,10,12) else .62),(-.5,.5)[j%2])
    def scatti(b,c):
        P.forma[b]=[c];dita(b,c);r=su(acc(c)[0],40)
        for u,d in((0,2.4),(3,2.4),(6,3.4),(10,1.6),(12,3.4)):bas(P,b,u,d,su(acc(c)[0],28),.95);chit(P,b,u,.9,(r,r+7),True,.7)
        pad(P,b,c,.2)
    def sospesa(b,c):P.forma[b]=[c];dita(b,c,1.1);passo_b(P,b,c,((0,15,0),),.65);pad(P,b,c,.45)
    def muro(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36)
        for u in range(16):chit(P,b,u,.98,(r,r+7,r+12,r+19),False,1 if u%4==0 else .74)
        passo_b(P,b,c,[(u,1.9,0) for u in range(0,16,2)]);pad(P,b,c,.4)
    for i in range(4):(sospesa if i<2 else scatti)(i-4,["Em","Em","C","D"][i]);P.drum(i-4,["c:o",Q,S1,"k:x...x...x...x...;s:x.x.x.x.xxxxXXXX"][i])
    monta(P,[(0,V,cV,scatti,[S1,S2],[tremolo(P,.55)],.9),(8,V,cV,scatti,[S1,S2],[tremolo(P,.75),tremolo(P,.5,12)],.95),(16,W,cW,muro,[M1,M2],[tremolo(P,1.)],1),(24,V,cV,sospesa,[Q],[tremolo(P,.4)],.72),(32,V,cV,scatti,[T],[tremolo(P,.65)],.95),(40,W,cW,muro,[M1,M2],[tremolo(P,1.)],1),(48,W,cW,muro,[M2,M1],[tremolo(P,.95),tremolo(P,.7,-12)],1.05)])
    for b in(16,20,40,44,48,52):P.drum(b,"c:X")
    P.drum(39,"s:x.x.x.x.xxxxXXXX");soffio(P,14,2,.6);soffio(P,36,4,.8);return P
NOMI=dict(maree="Maree",tramontana="Tramontana")
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=globals()[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
