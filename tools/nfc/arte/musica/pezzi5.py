# Sei brani di festa per chi vince: Stadio, Balera, Levare, Galopo, Cabinato e Arcobaen (la band di Giulio)
import sys,time
from pezzi4 import *
def quadra(P,v=1.,duty=.5,ott=0,pan=0):      # onda quadra da videogioco vecchio, con poche armoniche per non graffiare
    def f(b,u,d,m):
        n=int((d*P.sixt*.92+.01)*SR);t=np.arange(n)/SR;f0=hz(m+ott);vib=1+.004*np.sin(2*np.pi*6*t)*np.minimum(1,np.maximum(0,t-.15)*6);ph=2*np.pi*np.cumsum(f0*vib)/SR;x=np.zeros(n,f32)
        for h in range(1,int(min(24,11000/f0))+1):x+=2*np.sin(np.pi*h*duty)/(h*np.pi)*np.cos(h*ph)
        P.metti("pu",b,u,(x*np.minimum(1,t/.003)*np.minimum(1,(n-np.arange(n))/300)*(.65+.35*np.exp(-t/.12))).astype(f32),v,pan)
    return f
def giro(P,sez):                              # (battuta, note, accordi, modo, batterie, strumenti, volume)
    for b0,note,ac,modo,dr,st,v in sez:
        for i in range(8):modo(b0+i,ac[i]);P.drum(b0+i,dr[i%len(dr)],v=v)
        P.drum(b0,"c:x");P.drum(b0+7,"t:........x.x.....;m:............x...;f:..............xx",v=v)
        for q in st:mel(P,b0,note,2,q)
def stadio():
    P=Pezzo("Stadio",144,4,2,32);P.auto=[(16,24,-1.)];P.forma={}
    A=[[(74,2),(78,2),(81,4)],[(81,3),(79,1),(76,4)],[(78,2),(83,2),(86,4)],[(83,3),(81,1),(79,4)],[(78,2),(81,2),(86,4)],[(85,3),(83,1),(81,4)],[(79,2),(83,2),(86,2),(83,2)],[(85,6),(81,2)]]
    B=[[(86,4),(83,4)],[(85,4),(81,4)],[(81,3),(83,1),(86,4)],[(78,2),(83,2),(86,4)],[(91,4),(86,4)],[(88,3),(85,1),(81,4)],[(86,8)],[(86,6),(0,2)]]
    cA=["D","A","Bm","G","D","A","G","A"];cB=["G","A","D","Bm","G","A","D","D"]
    S1="k:x...x...x...x...;s:....X.......X...;p:....x.......x...;h:x.x.x.x.x.x.x.x.";S2="k:x..xx...x..xx...;s:....X.......X.x.;p:....x.......x...;h:x.x.x.x.x.x.x.x.;y:....x.......x..."
    def duro(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],38)
        for u,d in((0,3.4),(4,1.6),(6,1.6),(8,3.4),(12,3.6)):chit(P,b,u,d,(r,r+7,r+12),False,1)
        passo_b(P,b,c,[(u,1.8,0 if u<12 else 7) for u in range(0,16,2)]);org(P,b,0,15,tri(c,57),.3)
    def largo(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],38)
        for u in(0,8):chit(P,b,u,7.6,(r,r+7,r+12,r+16 if not c.endswith("m") else r+15))
        passo_b(P,b,c,[(u,1.8,0) for u in range(0,16,2)]);org(P,b,0,15,tri(c,57),.45)
    for i in range(2):duro(i-2,["D","A"][i]);P.drum(i-2,"c:X;k:x...x...x...x...;p:....x.......x..." if i==0 else "k:x...x...x.x.x.x.;s:x...x...x.x.XXXX")
    gl=slead(P,1.);ot=sott(P,.8,-12,(7,)) if 0 else sott(P,.8,-12)
    giro(P,[(0,A,cA,duro,[S1,S2],[gl],1),(8,A,cA,duro,[S2],[gl,ot],1),(16,B,cB,largo,[S1,S2],[ot,sott(P,.7)],1),(24,A,cA,duro,[S2],[gl,ot,slead(P,.5,12)],1)]);return P
def balera():
    P=Pezzo("Festa",122,4,2,32);P.auto=[(16,24,-.8)];P.forma={};P.rif={"or":-20.5}
    A=[[(81,1),(84,1),(0,1),(81,1),(84,2),(89,2)],[(88,3),(84,1),(81,4)],[(86,2),(84,1),(81,1),(77,4)],[(82,2),(86,2),(89,4)],[(84,1),(81,1),(84,2),(89,4)],[(88,2),(84,2),(81,2),(84,2)],[(86,3),(84,1),(82,4)],[(79,2),(84,2),(88,4)]]
    B=[[(86,3),(89,1),(86,4)],[(88,3),(84,1),(79,4)],[(84,3),(81,1),(76,4)],[(77,2),(81,2),(86,4)],[(89,4),(86,4)],[(88,4),(84,4)],[(89,8)],[(84,4),(81,4)]]
    cA=["F","Am","Dm","Bb","F","Am","Bb","C"];cB=["Bb","C","Am","Dm","Bb","C","F","F"]
    D1="k:x...x...x...x...;p:....x.......x...;s:....x.......x...;o:..x...x...x...x.;h:x..xx..xx..xx..x";D2="k:x...x...x...x...;p:....x.......x..x;s:....x.......x...;o:..x...x...x...x.;j:x.x.x.x.x.x.x.x."
    def funk(b,c,v=1.):
        P.forma[b]=[c];passo_b(P,b,c,[(u,1.,12 if u%4==2 else 0) for u in range(0,16,2)],.95*v);n=tri(c,62)
        for u in(1,3,4,7,9,11,12,15):chit(P,b,u,.6,n,True,(.6 if u%4 else .8)*v)
        for u in(0,6,10):org(P,b,u,1.6,n+[n[0]+12],.42*v)
        for u in(3,11):stab(P,b,u,1.1,tri(c,65),.45*v)
    for i in range(2):funk(i-2,["F","C"][i],.8);P.drum(i-2,"k:x...x...x...x..." if i==0 else D1)
    fi=sfisa(P,.9);ot=sott(P,.7);gl=slead(P,.8)
    giro(P,[(0,A,cA,funk,[D1,D2],[ot],1),(8,A,cA,funk,[D1,D2],[fi,sott(P,.5,-12)],1),(16,B,cB,funk,[D2],[gl,smando(P,.7)],1),(24,A,cA,funk,[D1,D2],[ot,fi],1)]);return P
def levare():
    P=Pezzo("Levare",160,4,4,40);P.auto=[];P.forma={};P.rif={"g":-19.5}
    A=[[(79,2),(76,1),(79,1),(84,4)],[(81,2),(76,2),(72,4)],[(77,2),(81,2),(84,2),(81,2)],[(83,3),(81,1),(79,4)],[(79,2),(84,2),(88,4)],[(88,1),(86,1),(84,2),(81,4)],[(81,2),(77,2),(74,2),(77,2)],[(79,4),(83,4)]]
    B=[[(81,4),(84,2),(81,2)],[(79,4),(76,4)],[(74,2),(79,2),(83,4)],[(84,8)],[(84,4),(81,4)],[(79,2),(84,2),(88,4)],[(86,2),(83,2),(79,2),(83,2)],[(86,8)]]
    cA=["C","Am","F","G","C","Am","Dm","G"];cB=["F","C","G","C","F","C","G","G"]
    K1="k:x.......x.......;s:....X.......X...;h:x.x.x.x.x.x.x.x.;o:..x...x...x...x.";K2="k:x.....x.x.......;s:....X.......X.xx;h:x.x.x.x.x.x.x.x.;o:..x...x...x...x."
    def ska(b,c):
        P.forma[b]=[c];t=acc(c)[1][1];passo_b(P,b,c,((0,3.4,0),(4,3.4,t),(8,3.4,7),(12,3.4,9 if not c.endswith("m") else 10)))
        for u in(2,6,10,14):chit(P,b,u,.8,tri(c,60),True,1.);org(P,b,u,.9,tri(c,64),.7)
    for i in range(4):ska(i-4,["C","Am","F","G"][i]);P.drum(i-4,["c:x;o:..x...x...x...x.",K1,K1,"k:x...x...x.x.x.x.;s:x.x.x.x.xxxxXXXX;y:............X..."][i])
    ot=sott(P,1.,0,(-12,));sa=sott(P,.8,-5,[],.8);fi=sfisa(P,.9)
    giro(P,[(0,A,cA,ska,[K1,K2],[ot],1),(8,A,cA,ska,[K1,K2],[ot,fi],1),(16,B,cB,ska,[K2],[fi],.95),(24,B,cB,ska,[K1,K2],[ot,smando(P,.7)],1),(32,A,cA,ska,[K2],[ot,fi],1)]);return P
def galopo():
    P=Pezzo("Galopo",156,4,2,32);P.auto=[(24,32,.8)];P.forma={}
    A=[[(79,1),(83,1),(86,1),(83,1),(79,1),(83,1),(86,2)],[(91,1),(90,1),(91,1),(86,1),(83,2),(79,2)],[(78,1),(81,1),(86,1),(81,1),(78,1),(81,1),(86,2)],[(90,1),(88,1),(86,1),(84,1),(81,2),(78,2)],[(79,1),(83,1),(86,1),(88,1),(91,4)],[(88,1),(86,1),(84,1),(83,1),(79,2),(76,2)],[(78,2),(81,2),(86,1),(84,1),(81,1),(78,1)],[(79,4),(0,4)]]
    B=[[(88,2),(83,2),(79,4)],[(84,2),(81,2),(76,4)],[(78,2),(81,2),(86,4)],[(83,4),(79,4)],[(88,2),(91,2),(88,2),(83,2)],[(84,3),(86,1),(88,4)],[(86,2),(81,2),(78,2),(81,2)],[(86,8)]]
    cA=["G","G","D","D","G","C","D","G"];cB=["Em","Am","D","G","Em","Am","D","D"]
    G1="k:x...x...x...x...;s:..x...x...x...x.;j:x.x.x.x.x.x.x.x.";G2="k:x...x...x...x...;s:..x...x...x.x.xx;j:x.x.x.x.x.x.x.x.;p:....x.......x..."
    def zum(b,c):
        P.forma[b]=[c];passo_b(P,b,c,((0,1.8,0),(4,1.8,7),(8,1.8,0),(12,1.8,7)))
        for u in(2,6,10,14):chit(P,b,u,1.1,tri(c,57),True,1.)
        org(P,b,0,15,tri(c,55),.22)
    for i in range(2):zum(i-2,["G","D"][i]);P.drum(i-2,G1 if i==0 else "k:x...x...x.x.x.x.;s:x.x.x.x.xxxxXXXX;y:............X...")
    fi=sfisa(P,1.);ma=smando(P,.7);ot=sott(P,.7,-12)
    giro(P,[(0,A,cA,zum,[G1,G2],[fi],1),(8,A,cA,zum,[G1,G2],[fi,ma],1),(16,B,cB,zum,[G2],[ot,smando(P,1.)],1),(24,A,cA,zum,[G2],[fi,ma,ot],1)]);return P
def cabinato():
    P=Pezzo("Cabinato",150,4,2,32);P.auto=[(16,24,-.6)];P.forma={};P.man={"pu":.08,"dr":.05};P.rif={"pu":-15.5,"b":-19}
    A=[[(84,1),(88,1),(91,2),(88,2),(84,2)],[(86,3),(83,1),(79,4)],[(81,1),(84,1),(88,2),(84,2),(81,2)],[(84,3),(81,1),(77,4)],[(84,2),(88,2),(96,4)],[(95,2),(91,2),(86,4)],[(89,1),(88,1),(86,1),(84,1),(81,4)],[(83,2),(86,2),(91,4)]]
    B=[[(93,4),(89,4)],[(91,4),(86,4)],[(88,3),(91,1),(88,4)],[(84,2),(88,2),(93,4)],[(89,2),(93,2),(96,4)],[(95,3),(93,1),(91,4)],[(96,8)],[(91,2),(88,2),(84,4)]]
    cA=["C","G","Am","F","C","G","F","G"];cB=["F","G","Em","Am","F","G","C","C"]
    C1="k:x.....x.x.....x.;s:....X.......X...;h:x.x.x.x.x.x.x.x.";C2="k:x.....x.x..x....;s:....X..x....X.xx;h:xxx.xxx.xxx.xxx."
    ar=quadra(P,.34,.25,0,-.5);bs=quadra(P,.6,.5,0,0)
    def gioco(b,c):
        P.forma[b]=[c];n=tri(c,60);n=n+[n[0]+12];r=su(acc(c)[0],36)
        for j in range(16):ar(b,j,.8,n[(0,1,2,3)[j%4]]+12)
        for u in range(0,16,2):bs(b,u,1.7,r+(12 if u%4==2 else 0))
        passo_b(P,b,c,[(u,3.6,0) for u in(0,4,8,12)],.7)
    for i in range(2):gioco(i-2,["C","G"][i]);P.drum(i-2,"h:x.x.x.x.x.x.x.x." if i==0 else "k:x...x...x.x.x.x.;s:....x...x.x.xxXX")
    l1=quadra(P,1.,.5,0,.1);l2=quadra(P,.5,.125,-12,.45);l3=quadra(P,.45,.25,-5,-.3)
    giro(P,[(0,A,cA,gioco,[C1],[l1],1),(8,A,cA,gioco,[C1,C2],[l1,l2],1),(16,B,cB,gioco,[C2],[l1,l2],1),(24,A,cA,gioco,[C1,C2],[l1,quadra(P,.45,.25,-12,-.35)],1)]);return P
def arcobaen():
    P=Pezzo("Arcobaen",126,4,2,32);P.auto=[(8,16,-2.5),(24,32,1.2)];P.forma={};P.sala=(3.2,7600,9);P.man={"gl":.5,"pu":.55,"g":.16,"dr":.16,"or":.4};P.rif={"gl":-17,"pu":-18.5,"g":-18.5,"or":-22}
    W=[[(81,8)],[(85,4),(88,4)],[(86,6),(83,2)],[(83,8)],[(86,4),(90,4)],[(88,6),(85,2)],[(91,4),(86,4)],[(88,8)]]
    V=[[(78,6),(81,2)],[(76,8)],[(78,4),(74,4)],[(71,8)],[(74,4),(78,4)],[(81,6),(76,2)],[(79,4),(83,4)],[(81,8)]]
    cW=["D","A","Bm","G","D","A","G","A"]
    M1="k:x..x..x.x.x...x.;s:....X.......X..x;o:x...x...x...x...";M2="k:x.x...x.x..x..x.;s:....X.......X.xx;o:x...x...x...x...";Q="k:x.....x.x.......;s:....x.......x...;r:x.x.x.x.x.x.x.x."
    def muro(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36)
        for u in range(0,16,2):chit(P,b,u,1.95,(r,r+7,r+12,r+19),False,1 if u%8==0 else .82)
        passo_b(P,b,c,[(u,1.9,0) for u in range(0,16,2)]);arpa(P,b,c,.6,74);pad(P,b,c,.4)
    def chiaro(b,c):P.forma[b]=[c];arpa(P,b,c,1.1);passo_b(P,b,c,[(u,3.8,0) for u in(0,4,8,12)],.85);pad(P,b,c,.4)
    for i in range(2):chiaro(i-2,["D","A"][i]);P.drum(i-2,"c:o;r:x.x.x.x.x.x.x.x." if i==0 else "s:x.x.x.x.xxxxXXXX;k:x...x...x...x...")
    giro(P,[(0,W,cW,muro,[M1,M2],[tremolo(P,1.)],1),(8,V,cW,chiaro,[Q],[tremolo(P,.6)],.85),(16,W,cW,muro,[M1,M2],[tremolo(P,1.)],1),(24,W,cW,muro,[M2,M1],[tremolo(P,.95),tremolo(P,.6,12)],1.05)]);soffio(P,14,2,.6);return P
NOMI=dict(stadio="Stadio",balera="Balera",levare="InLevare",galopo="Galopo",cabinato="Cabinato",arcobaen="Arcobaen")
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=globals()[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
