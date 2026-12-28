# Tre classici veneti senza diritti, rifatti da battaglia: La mula de Parenzo e Il carnevale di Venezia e La biondina in gondoleta. Suonano nel Bestiario Veneto.
# Le melodie sono quelle vere: Mula da una trascrizione per armonica del canto anonimo istriano, Biondina (Mayr, primi '800) dalla riduzione per chitarra di F. Horetzky,
# Carnevale dalla raccolta di arie tradizionali. Arrangiamenti nostri.
import sys,time
from pezzi8 import *
def giu(note,k):return [[(m+k if m else 0,d) for m,d in q] for q in note]
def arm_(P):
    def f(b,u,m):
        cc=P.forma[b];r,q=acc(cc[min(len(cc)-1,int(u*len(cc)/12))]);k=m-3
        while (k-r)%12 not in q:k-=1
        return k
    return f
W="k:x...........;s:....x...x...;h:x...x...x...;j:....x...x..."
def valzerone(P,b,c,v=1.,fis=True):                      # zum-pa-pa con le chitarre
    P.forma[b]=[c];r=su(acc(c)[0],28);passo_b(P,b,c,((0,3.4,0 if b%2==0 else (7 if r<33 else -5)),),v);n=tri(c,55);a=su(acc(c)[0],38);chit(P,b,0,3,(a,a+7,a+12),False,.9*v)
    for u in(4,8):
        chit(P,b,u,1.3,(a+12,a+19),True,.95*v);org(P,b,u,1.4,n,.4*v)
        if fis:
            for m in n:P.metti("fi",b,u,fisa(m+12,P.sixt*1.4,.22*v,m+u),1,.3)
def corri(P,b,c,v=1.):                                   # punk: ottavi pieni sotto al tre quarti
    P.forma[b]=[c];a=su(acc(c)[0],38)
    for u in range(0,12,2):chit(P,b,u,1.8 if u%4==0 else 1.2,(a,a+7,a+12) if u%4==0 else (a,a+7),u%4!=0,(1 if u%4==0 else .85)*v)
    passo_b(P,b,c,[(u,1.8,0) for u in range(0,12,2)],v)
def mula():
    # Do maggiore, 3/4. Diciannove battute di canto piu' una di fiato
    P=Pezzo("MulaDeFero",208,3,4,88);P.auto=[(40,48,-2.2),(48,60,-.8),(68,88,.9)];P.forma={}
    G,C5,D,Ei,F,G5=67,72,74,76,77,79
    M=[[(G,2),(C5,2),(D,2)],[(Ei,2),(D,2),(C5,2)],[(Ei,2),(Ei,1),(Ei,1),(Ei,1),(Ei,1)],[(Ei,5),(0,1)],[(G,2),(C5,2),(D,2)],[(Ei,2),(D,2),(C5,2)],[(D,2),(G,1),(G,1),(G,1),(G,1)],[(G,5),(0,1)],
       [(G5,2),(G5,2),(G5,2)],[(G5,4),(F,2)],[(Ei,4),(D,2)],[(D,6)],[(G5,2),(G5,2),(G5,2)],[(F,2),(Ei,2),(D,2)],[(C5,6)],[(0,4),(Ei,2)],[(Ei,4),(F,2)],[(D,4),(Ei,2)],[(C5,6)],[(C5,2),(0,4)]]
    cM="C C C C C C G G G G G C C G C C C G C C".split()
    M=giu(M,2);T={"C":"D","G":"A"};cM=[T[c] for c in cM]      # tutto un tono su: Re, dove suonano meglio fisarmonica e chitarre
    fi=sfisa(P,1.,0,arm_(P));fi0=sfisa(P,1.05);ma=smando(P,.9);tr=sott(P,.85);tb=sott(P,.8,-12,[12]);gl=slead(P,.7)
    R="s:x.x.x.xxXXXX;t:..x.........;f:......x.x.x.";PU="k:x...x...x...;s:..X...X...X.;h:x.x.x.x.x.x.";PU2="k:x...x...x.x.;s:..X...X...XX;o:x...x...x..."
    for i in range(4):                                    # attacco: fisarmonica sola sul finale ("perche' no m'ami piu'")
        b=i-4;c=["D","A","D","A"][i];P.forma[b]=[c]
        if i<3:
            for m in tri(c,50):P.metti("fi",b,0,fisa(m,P.sixt*10,.4,m+i),1,.2)
        else:P.drum(b,R);stab(P,b,0,8,(57,61,64,69),.8)
    P.drum(-4,"c:o");P.drum(-2,"j:x...x...x...");mel(P,-4,M[16:19]+[[(64,2),(67,2),(73,2)]],2,fi0)
    def giro_(b0,base,dr,st,v=1.,sil=()):
        for i in range(20):
            base(P,b0+i,cM[i],v);P.drum(b0+i,dr[i%len(dr)],v=v)
            if i in(0,8,12):P.drum(b0+i,"c:x",v=v)
            if i in(2,3,6,7) and b0>0:P.drum(b0+i,"y:....x.x.X..." if i%2==0 else "y:X...........",v=.9)      # "leri lera'"
        P.drum(b0+15,"s:....x.x.xxxx");P.drum(b0+19,R)
        for q in st:mel(P,b0,M,2,q)
    giro_(0,valzerone,[W],[fi0,smando(P,.7)]);giro_(20,corri,[PU,PU2],[tr,fi])
    for i in range(8):                                    # respiro: mandolino e battimani, la frase centrale
        b=40+i;c=cM[8+i];valzerone(P,b,c,.6,False);P.drum(b,"k:x...........;p:....x...x...;j:x.x.x.x.x.x.",v=.85)
    P.drum(40,"c:x");mel(P,40,M[8:16],2,smando(P,1.1));mel(P,44,M[12:16],2,sfisa(P,.6,-12))
    for i in range(12):                                   # salita: fisarmonica e tamburi, la strofa in minore
        b=48+i;c=["Bm","Bm","G","G","Bm","Bm","Em","Em","A","A","A","A"][i];corri(P,b,c,.75+.02*i);P.drum(b,"k:x.....x.....;t:..x.x...x.x." if i<8 else "k:x.x.x.x.x.x.;s:o.o.o.o.o.o." if i<10 else "s:xxxxxxxxxxxx;k:x...x...x..." if i<11 else "s:XXXX........;y:....X...X...")
    mel(P,48,[[(66,2),(71,2),(73,2)],[(74,2),(73,2),(71,2)],[(74,2),(74,1),(74,1),(74,1),(74,1)],[(74,5),(0,1)],[(66,2),(71,2),(73,2)],[(74,2),(73,2),(71,2)],[(76,2),(71,1),(71,1),(71,1),(71,1)],[(71,5),(0,1)],[(81,2),(81,2),(81,2)],[(81,4),(79,2)],[(78,2),(76,2),(73,2)],[(73,2),(0,4)]],2,tb);soffio(P,54,6,.8)
    def tutto(p,b,c,v=1.):
        corri(p,b,c,v);n=tri(c,57)
        for u in(4,8):
            for m in n:p.metti("fi",b,u,fisa(m+12,p.sixt*1.3,.2,m+u),1,.3)
        org(p,b,0,11.4,tri(c,50),.35)
    giro_(60,tutto,[PU2,PU],[fi,tb,gl]);
    for i in range(8):tutto(P,80+i,cM[8+i]);P.drum(80+i,(PU,PU2)[i%2] if i<7 else R)
    P.drum(80,"c:X");mel(P,80,M[8:16],2,fi);mel(P,80,M[8:16],2,sott(P,.85,0,[-12]));mel(P,80,giu(M[8:16],12),2,smando(P,.6))
    return P
def carnevale():
    # Il carnevale di Venezia, da giostra impazzita: La minore per la strofa cattiva, poi il tema vero in Do... tutto riportato in Sol
    P=Pezzo("CarnevaleMato",192,3,4,80);P.man={"vb":.5};P.rif={"vb":-23};P.auto=[(32,48,-2.4),(64,80,.9)];P.forma={}
    # tema (levare compreso), battute 1-16 e 17-32
    A=[[(81,4),(79,2)],[(77,4),(76,2)],[(77,2),(74,4)],[(74,2),(74,2),(76,2)],[(77,4),(79,2)],[(81,4),(79,2)],[(76,6)],[(76,4),(79,2)],[(81,4),(79,2)],[(77,4),(76,2)],[(77,2),(74,4)],[(74,2),(74,2),(76,2)],[(77,4),(79,2)],[(81,4),(79,2)],[(72,6)],[(72,4),(79,2)]]
    B=[[(79,2),(77,2),(76,2)],[(76,2),(74,2),(72,2)],[(72,2),(71,4)],[(71,2),(74,2),(76,2)],[(77,4),(79,2)],[(81,4),(79,2)],[(76,6)],[(76,4),(79,2)],[(84,2),(83,2),(81,2)],[(79,2),(77,2),(76,2)],[(77,2),(74,4)],[(74,2),(74,2),(76,2)],[(77,4),(79,2)],[(81,4),(79,2)],[(72,6)],[(72,4),(79,2)]]
    cA="C C G G G G C C C C G G G G C C".split();cB="C C G G G G C C C C G G G G C C".split()
    def minore(l):return [[({76:75,81:80,83:82,71:71}.get(m,m),d) for m,d in q] for q in l]      # lo stesso tema in Do minore: la festa che va a male
    mA=[{"C":"Cm","G":"G"}[c] for c in cA]
    fi=sfisa(P,1.,0,arm_(P));fi0=sfisa(P,1.1);ma=smando(P,1.);ot=sott(P,.85,-12,[12]);gl=slead(P,.75)
    R="s:x.x.xxxxXXXX;t:..x.........;y:........X..."
    H="k:x.....x.....;s:....X...X...;r:x...x...x...";DD="k:xxxxxxxxxxxx;s:....X...X...;o:x...x...x..."
    for i,c in enumerate(["G","G","G","G"]):              # la giostra che prende giri: organetto e campanelli
        b=i-4;P.forma[b]=[c]
        for u in range(0,12,4 if i<2 else 2):org(P,b,u,1.6,[(55,59,62),(59,62,65),(62,65,67)][(u//2+i)%3],.6);P.metti("ma",b,u,mando((79,83,86,89)[(u//2+i)%4],.3,.7,b+u),1,.4)
        P.drum(b,["c:o;j:x...x...x...","j:x...x...x...;p:....x...x...","j:x.x.x.x.x.x.;s:o.o.o.o.o.o.",R][i])
    mel(P,-1,[[(71,1),(74,1),(77,1),(79,1),(77,1),(79,1)]],2,fi0)
    def sez(b0,note,ac,base,dr,st,v=1.):
        for i in range(len(ac)):
            base(P,b0+i,ac[i],v);P.drum(b0+i,dr[i%len(dr)],v=v)
            if i%8==0:P.drum(b0+i,"c:x",v=v)
        P.drum(b0+len(ac)-1,R)
        for q in st:mel(P,b0,note,2,q)
    def galera(p,b,c,v=1.):                               # chitarre in terzine, basse
        p.forma[b]=[c];a=su(acc(c)[0],36)
        for u,d in((0,3),(4,1),(5,1),(6,1.6),(8,1),(9,1),(10,1.6)):chit(p,b,u,d*.92,(a,a+7,a+12) if d>2 else (a,a+7),d<=1,v)
        passo_b(p,b,c,((0,3.4,0),(4,1.8,0),(6,1.8,0),(8,1.8,7),(10,1.8,0)),v);org(p,b,0,11.4,tri(c,50),.4)
    sez(0,A,cA,valzerone,[W],[fi0,smando(P,.6,12)]);sez(16,minore(A),mA,galera,[H],[ot,gl])
    for i in range(16):                                   # vuoto: carillon in minore, passi di grancassa
        b=32+i;c=mA[i];P.forma[b]=[c];passo_b(P,b,c,((0,9,0),),.8);n=tri(c,72);org(P,b,0,11.4,tri(c,48),.35)
        for j,u in enumerate((0,2,4,6,8,10)):P.metti("ma",b,u,mando((n+[n[0]+12])[(0,2,1,3,1,2)[j]],.3,.55,j+b),1,.45)
        P.drum(b,"k:x...........;p:....o...o..." if i<8 else "k:x.....x.....;p:....x...x...;j:x.x.x.x.x.x.",v=.85)
    mel(P,32,minore(B)[:14]+[[(72,6)],[(0,6)]],2,sfisa(P,.9,-12));mel(P,40,minore(B)[8:14],2,smando(P,.8));campana(P,32,0,60,.8);campana(P,40,0,55,.8);P.drum(47,"s:xxxxxxxxXXXX");soffio(P,44,4,.8)
    sez(48,B,cB,galera,[H,H.replace("r:x...x...x...","o:x...x...x...")],[fi,ot]);sez(64,A[:8]+B[8:],cA[:8]+cB[8:],galera,[DD],[fi,sott(P,.9),gl])
    for b in(64,68,72,76):P.drum(b,"y:X.......x...")
    return P
def biondina():
    # La biondina in gondoleta che ha perso la pazienza: Re, 6/8 di corsa. Il tema vero, il ponte vero, e in mezzo la gondola che va piano
    P=Pezzo("BiondinaFuriosa",150,2,4,80);P.man={"vb":.5};P.rif={"vb":-24};P.sixt=P.bar/12;P.forma={};P.auto=[(40,48,-2.6),(48,56,-1.2),(64,80,.9)]
    # la nota alta della riduzione a terze; il levare sta in fondo alla battuta prima
    T=[[(78,2),(78,1),(78,2),(79,1)],[(83,2),(81,1),(81,1),(79,1),(78,1)],[(76,1),(83,1),(81,1),(79,1),(78,1),(76,1)],[(74,4),(79,1),(78,1)],[(78,2),(78,1),(78,2),(79,1)],[(83,2),(81,1),(81,1),(79,1),(78,1)],[(76,1),(83,1),(81,1),(79,1),(78,1),(76,1)],[(74,4),(0,1),(81,1)]]
    V=[[(81,1),(79,1),(78,1),(78,1),(83,1),(81,1)],[(81,1),(79,3),(79,1),(79,1)],[(79,1),(78,1),(76,1),(83,1),(81,1),(79,1)],[(79,2),(78,1),(74,1),(81,1),(81,1)],[(81,1),(80,1),(79,1),(79,1),(78,1),(79,1)],[(81,4),(79,1),(78,1)],[(81,1),(83,1),(81,1),(80,1),(81,1),(83,1)],[(85,4),(79,1),(78,1)]]
    cT=["D","D","A","D","D","D","A","D"];cV=["B","Em","A","D","E","A","A","A"]
    T0=T[:7]+[[(74,4),(79,1),(78,1)]]
    def galoppo(b,c,v=1.):
        P.forma[b]=[c];a=su(acc(c)[0],38)
        for u,d,m in((0,2,0),(2,1,1),(3,1,1),(4,2,1),(6,2,0),(8,1,1),(9,1,1),(10,2,1)):chit(P,b,u,d*(.75 if m else .95),(a,a+7) if m else (a,a+7,a+12),bool(m),(.85 if m else 1)*v)
        passo_b(P,b,c,((0,1.8,0),(2,1.8,0),(4,1.8,7),(6,1.8,0),(8,1.8,7),(10,1.8,0)),v)
    def levare(b,c,v=1.):                                 # in levare, da balera
        P.forma[b]=[c];n=tri(c,57);a=su(acc(c)[0],50);passo_b(P,b,c,((0,3.2,0),(6,3.2,7 if su(acc(c)[0],28)<33 else -5)),v)
        for u in(2,4,8,10):
            for m in n:P.metti("fi",b,u,fisa(m,P.sixt*1.3,.3*v,m+u),1,.3)
            chit(P,b,u,1.1,(a,a+7,a+12),True,.7*v)
    def pesto(b,c,v=1.):
        P.forma[b]=[c];a=su(acc(c)[0],38)
        for u,d in((0,3),(3,3),(6,2),(8,2),(10,2)):chit(P,b,u,d*.93,(a,a+7,a+12),False,v)
        passo_b(P,b,c,[(u,1.8,0) for u in range(0,12,2)],v);org(P,b,0,11.6,tri(c,50),.35)
    fi=sfisa(P,1.,0,arm_(P));fi0=sfisa(P,1.05);ma=smando(P,.9);ma0=smando(P,.8,0,False);ot=sott(P,.85,-12,[12]);tr=sott(P,.8);gl=slead(P,.7)
    U="k:x...o.......;s:......X.....;h:x.x.x.x.x.x.";U2="k:x...x...x...;s:......X...o.;h:x.x.x.x.x...;o:..........x.";B1="k:x.....x.....;p:......x.....;h:x.x.x.x.x.x.;j:..x.x...x.x.";DD="k:xxxxxxxxxxxx;s:......X.....;n:x.....x.....";R="s:x.x.x.xxXXXX;t:..x.........;f:......x."
    for i,c in enumerate(["D","A","D","A"]):              # attacco: il mandolino chiama, la fisarmonica risponde
        b=i-4;P.forma[b]=[c]
        if i<2:
            for m in tri(c,50):P.metti("fi",b,0,fisa(m,P.sixt*10,.4,m+i),1,.2)
            P.drum(b,"j:x.....x.....;p:......x.....")
        else:galoppo(b,c);P.drum(b,U if i<3 else R)
    mel(P,-4,[[(78,2),(78,1),(78,2),(79,1)],[(76,1),(83,1),(81,1),(79,1),(78,1),(76,1)],[(74,1),(78,1),(81,1),(86,3)],[(85,2),(81,1),(76,1),(79,1),(78,1)]],2,smando(P,1.1));P.drum(-2,"c:x")
    def sez(b0,note,ac,base,dr,st,v=1.):
        for i in range(8):
            base(b0+i,ac[i],v);P.drum(b0+i,dr[i%len(dr)],v=v)
            if i%4==0:P.drum(b0+i,"c:x" if v>.9 else "c:o")
        P.drum(b0+7,R)
        for q in st:mel(P,b0,note,2,q)
    sez(0,T0,cT,levare,[B1],[fi0,ma0]);sez(8,T,cT,galoppo,[U,U2],[fi,ma0]);sez(16,V,cV,pesto,[U2],[ot]);sez(24,T0,cT,galoppo,[U,U2],[ot,fi]);sez(32,T,cT,galoppo,[U2,U],[gl,tr])
    for i in range(8):                                    # la gondola: mandolino, organetto e un campanello
        b=40+i;c=cT[i];P.forma[b]=[c];passo_b(P,b,c,((0,5.4,0),(6,5.4,7 if su(acc(c)[0],28)<33 else -5)),.8);org(P,b,0,11.6,tri(c,52),.4)
        for j in range(6):P.metti("ma",b,j*2,mando((tri(c,50)+[tri(c,50)[0]+12])[(0,2,1,3,1,2)[j]],.3,.35,j+b),1,.45)
        P.drum(b,"p:......x.....;j:x.x.x.x.x.x." if i<6 else "k:x.....x.....;p:......x.....;j:x.x.x.x.x.x.",v=.8)
    mel(P,40,T,2,smando(P,1.2));mel(P,40,T,2,sfisa(P,.45));campana(P,40,0,74,.4);campana(P,44,0,74,.4)
    sez(48,V,cV,levare,["k:x.....x.....;s:o.o.o.o.o.o.","k:x..x..x..x..;s:o.x.o.x.o.x."],[fi0],.85);soffio(P,52,4,.8)
    sez(56,T0,cT,galoppo,[DD],[fi,ot]);sez(64,V,cV,pesto,[U2,DD],[tr,sfisa(P,.8,0),sott(P,.7,-12)]);sez(72,T0,cT,galoppo,[DD,U2],[fi,ot,gl])
    for b in(8,12,24,28,56,60,72,76):P.drum(b,"y:X.....x.....")
    return P
NOMI=dict(mula="MulaDeFero",carnevale="CarnevaleMato",biondina="BiondinaFuriosa")
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=globals()[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
