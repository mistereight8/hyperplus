# Le musiche degli Dei. "GiornoDeIra": il Dies irae vero (Graduale Romanum 1908, sequenza di modo I) da apocalisse. "Drakar": vichinga, tutta nostra.
# "Abisso" e "TeraVerta": demoni e terremoti, tutte nostre (la prima cita il Dies irae agli ottoni, al rallentatore). Cori bassi, corni, tamburi grossi, chitarre sotto.
import sys,time
from pezzi9 import *
def scoro(P,vo="o",v=1.,ott=0,voci=(0,)):                # il coro che canta la melodia, una voce sola come i monaci (piu' le ottave)
    def f(b,u,d,m):coro(P,b,u,d*.97,tuple(m+ott+o for o in voci),vo,v)
    return f
def viola(P,b,u,d,m,v=1.,pan=0):                         # viola ad arco nordica: corda di crine, ronza e gratta
    n=int((d*P.sixt+.08)*SR);t=np.arange(n)/SR;R=rng("vi",b,u+m);x=np.zeros(n,f32)
    for q in range(3):x+=(2*((np.cumsum(hz(m)*2**((R.uniform(-8,8)+9*np.sin(2*np.pi*(4.6+q*.3)*t+q))/1200))/SR+R.uniform())%1)-1).astype(f32)
    g=nz(n,int(m)*7+b+50);x=x*(1+.5*bq(g,"lp",60)*4);x=bq(bq(bq(x,"lp",2600),"hp",150),"pk",620,1.4,7)+.18*bq(g,"bp",1900,.8);P.metti("la",b,u,(x*np.minimum(1,t/.05)*np.minimum(1,(n-np.arange(n))/(.07*SR))).astype(f32),v,pan)
def corno(P,b,u,d,m,v=1.):                               # corno da guerra: sale alla nota e si apre
    n=int((d*P.sixt+.25)*SR);t=np.arange(n)/SR;y=np.zeros(n,f32)
    for q,(de,am) in enumerate(((-6,1),(5,.9),(1,.5))):
        f=hz(m+(12 if q==2 else 0))*2**((de-260*np.exp(-t/.09)+7*np.sin(2*np.pi*4.2*t)*np.minimum(1,t/1.2))/1200);y+=am*(2*((np.cumsum(f)/SR+q*.3)%1)-1).astype(f32)
    ap=np.minimum(1,t/.35);y=lpv(y,260+1500*ap,.9)*np.minimum(1,t/.07)*np.minimum(1,(n-np.arange(n))/(.25*SR));P.metti("ot",b,u,np.tanh(1.5*y).astype(f32),v,-.1)
def sirena(P,b,batt,m0,m1,v=1.):                         # le trombe del giudizio: un glissando largo
    n=int(batt*P.bar*SR);t=np.arange(n)/n;y=np.zeros(n,f32)
    for q in range(5):f=hz(m0+(m1-m0)*t**1.6+q*7*(q%2)*0+(-.12,.1,0,-.05,.07)[q]);y+=(2*((np.cumsum(f)/SR+q*.21)%1)-1).astype(f32)
    P.metti("fx",b,0,(lpv(y,500+2600*t,1.)*np.minimum(1,t*6)*np.minimum(1,(1-t)*14)).astype(f32),v)
def corsa4(P,b,c,v=1.,lo=62):
    n=tri(c,lo);r=su(acc(c)[0],50);g=(r,r,n[0],r,r,n[1],r,r,n[2],r,r,n[1],r,n[2],n[1],n[0])
    for j,m in enumerate(g):arco(P,b,j,.9,m,v*(1 if j%3==2 or j==0 else .72),(-.35,.35)[j%2])
def muro(P,b,c,v=1.,colpi=((0,2.8),(3,2.8),(6,1.8),(8,2.8),(11,2.8),(14,1.8))):
    P.forma[b]=[c];r=su(acc(c)[0],36)
    for u,d in colpi:chit(P,b,u,d,(r,r+7,r+12) if d>1.5 else (r,r+7),d<=1.5,v)
    passo_b(P,b,c,[(u,d,0) for u,d in colpi],v);org(P,b,0,15.4,tri(c,50)+[r],.55)
def banco(P,**k):
    P.forma={};P.sala=(3.4,5800,17);P.man={"vo":.55,"la":.3,"ot":.4,"or":.45,"vb":.6,"dr":.18,"g":.1,"fx":.4};P.rif={"vo":-17,"la":-20.5,"ot":-15.2,"gl":-17,"or":-22.5,"vb":-20.5,"g":-18.5,"dr":-13.4,"fx":-25};P.man.update(k)
MART=((0,1.6),(2,.8),(3,.8),(4,1.6),(6,.8),(7,.8),(8,1.6),(10,.8),(11,.8),(12,1.6),(14,.8),(15,.8))
K1="k:X..x..x.X...x...;s:....X.......X...;t:..............x.;f:x.......x.......";K2="k:X..x..x.X..x..x.;s:....X.......X.xx;f:x.......x...x...";G1="f:X..x..x.X.x.x...;m:....x.......x.x.";G2="f:X..x..x.X.x.x.xx;m:....x...x...x.x.;k:x.......x.......";DD="k:xxxxxxxxxxxxxxxx;s:....X.......X.xx;o:x...x...x...x..."
SAL="s:x.x.x.x.xxxxXXXX;f:x...x...x.x.xxxx";FI="t:........x.x.....;m:..........x.x...;f:............xxxx"
def ira():
    P=Pezzo("GiornoDeIra",138,4,4,56);nero(P);P.rif["de"]=-17;P.rif["su"]=-20.5;P.rif["vo"]=-17;P.rif["dr"]=-13.4;P.auto=[(16,24,-3.2),(24,28,-1.5),(44,56,1.)]
    # Dies irae, solvet saeclum, teste David: una sillaba un quarto, i melismi in ottavi
    F,E,D,C_,G,A,La,Do,Sb=65,64,62,60,67,69,57,72,70
    S=[[(F,2),(E,2),(F,2),(D,2)],[(E,2),(C_,2),(D,4)],[(F,2),(F,1),(G,1),(F,1),(E,1),(D,1),(C_,1)],[(E,2),(F,2),(E,2),(D,2)],[(La,2),(C_,1),(D,1),(D,2),(D,1),(C_,1)],[(E,2),(F,2),(E,2),(D,2)],[(E,2),(F,2),(E,2),(D,2)],[(D,8)]]
    # Tuba mirum
    T=[[(A,2),(Do,2),(Do,2),(Sb,1),(G,1)],[(A,1),(G,1),(F,1),(G,1),(A,2),(A,1),(D,1)],[(F,2),(E,2),(F,2),(D,2)],[(E,2),(C_,2),(D,4)],[(F,2),(G,1),(A,1),(A,1),(G,1),(F,1),(E,1)],[(D,1),(C_,1),(E,2),(F,2),(E,2)],[(D,8)],[(D,8)]]
    cS=["Dm","C","F","A","Dm","A","Bb","Dm"];cT=["F","Dm","Bb","C","F","A","Dm","A"]
    monaci=scoro(P,"o",1.,-12,(0,-12));folla=scoro(P,"a",1.,0,(0,-12));folla2=scoro(P,"a",.9,0,(0,12));corni=sott(P,1.,-12,(12,));tr=sott(P,.9);
    for i in range(4):                                    # monaci soli, campana a martello, terra che trema
        b=i-4;c=["Dm","C","F","A"][i];P.forma[b]=[c];org(P,b,0,15.6,(38,45),.16+.05*i);campana(P,b,0,38,.8);campana(P,b,8,38,.5);P.drum(b,["f:X...............","f:X.......x.......",G1,SAL][i])
    mel(P,-4,S[:4],2,monaci);mel(P,-4,S[:4],2,scoro(P,"o",.9));soffio(P,-2,2,.9);sirena(P,-2,2,50,62,.8)
    def sez(b0,note,ac,base,dr,st,fin=FI):
        for i in range(8):base(b0+i,ac[i]);P.drum(b0+i,dr[i%len(dr)])
        P.drum(b0,"c:X");P.drum(b0+4,"c:x");P.drum(b0+7,fin)
        for q in st:mel(P,b0,note,2,q)
    def mart(b,c):muro(P,b,c,1.,MART)
    def martc(b,c):mart(b,c);corsa4(P,b,c,.8,69)
    def alto(b,c):muro(P,b,c);corsa4(P,b,c,.6,69);coro(P,b,0,15.2,tri(c,62),"a",.6)
    sez(0,S,cS,mart,[K1,K2],[monaci,corni]);sez(8,T,cT,martc,[K2,K1],[folla,corni],SAL)
    for b in(0,4,8,12):campana(P,b,0,50,.9)
    for i in range(8):                                    # il vuoto: un monaco, i tamburi lontani
        b=16+i;c=cS[i];P.forma[b]=[c];org(P,b,0,15.4,(38,45),.25);campana(P,b,0,38,.35);P.drum(b,("f:X.......x.......","f:X..x..x.........")[i%2],v=.75)
    mel(P,16,S,2,monaci);mel(P,16,S[:4],2,scoro(P,"o",1.1));mel(P,20,S[4:],2,scoro(P,"a",1.1))
    for i in range(4):                                    # le trombe del giudizio
        b=24+i;c=["Dm","Bb","Gm","A"][i];muro(P,b,c,.9,((0,7),(8,3),(12,3)));P.drum(b,(G1,G2,G2,SAL)[i]);coro(P,b,0,15,tri(c,62+i),"a",.7+.1*i);corno(P,b,0,7,50 if i<3 else 57,1);corno(P,b,8,7,57 if i<3 else 61,1)
    sirena(P,24,4,50,69,1.1);soffio(P,24,4,1.)
    sez(28,T,cT,alto,[K1,K2],[folla2,tr]);sez(36,S,cS,martc,[DD,DD,K2,K2],[folla,corni],SAL);sez(44,S,cS,alto,[K2,DD],[folla2,corni,slead(P,.5,12)],FI)
    for i in range(4):c=["Dm","Bb","Gm","A"][i];muro(P,52+i,c);corsa4(P,52+i,c,.8,69);coro(P,52+i,0,15,tri(c,65),"a",1.);P.drum(52+i,(K2,DD)[i%2] if i<3 else SAL);corno(P,52+i,0,14,(50,46,55,57)[i],1.1)
    P.drum(52,"c:X");sirena(P,54,2,57,69,1.)
    for b in(28,32,36,40,44,48,52):campana(P,b,0,38,.9);campana(P,b,8,44,.6)
    for b in(-4,0,8,16,20,24,28,36,44,52):tremito(P,b,2.2 if b in(-4,16,20,24) else 1.4,1.)
    sussurri(P,-4,3,1.);sussurri(P,16,8,1.2);dem=sdemone(P,"o",1.,-12)
    mel(P,8,T,2,sdemone(P,"a",1.,-12));mel(P,36,S,2,dem);mel(P,44,S,2,dem)
    for i in range(4):demone(P,16+2*i,0,14,(38,39,38,44)[i],"oaoe"[i],.9);demone(P,24+i,0,14,(38,46,43,45)[i]-12+12*(i==0)*0,"a",1.)
    return P
def drakar():
    P=Pezzo("Drakar",112,4,4,48);banco(P,la=.35);P.rif.update({"la":-17.5,"ot":-15,"hey":-17.5,"vo":-18});P.man["hey"]=.5;P.auto=[(16,24,-2.4),(36,48,1.)]
    # tutta nostra: Mi naturale, due frasi corte come colpi di remo
    E,F,G,A,B,D,d,e=64,66,67,69,71,62,74,76
    S=[[(E,3),(G,1),(F,2),(E,2)],[(D,2),(E,6)],[(E,3),(G,1),(A,2),(B,2)],[(A,2),(G,2),(F,4)],[(B,3),(A,1),(G,2),(A,2)],[(B,2),(d,2),(B,4)],[(A,2),(G,2),(F,2),(D,2)],[(E,8)]]
    R=[[(e,4),(d,2),(B,2)],[(d,6),(B,2)],[(A,3),(B,1),(d,2),(B,2)],[(A,2),(G,2),(E,4)],[(e,4),(d,2),(B,2)],[(d,4),(e,4)],[(B,2),(A,2),(G,2),(F,2)],[(E,8)]]
    cS=["Em","Em","Em","D","G","G","D","Em"];cR=["Em","G","D","Em","C","G","D","Em"]
    # remi: tamburo di pelle e voci sul battere
    V1="f:X.....x.X...x...;m:....x.........x.;y:........X.......";V2="f:X.....x.X...x.x.;m:....x.....x.....;y:X.......X...X...";V3="f:X..x..x.X..x..x.;m:....x...x...x.xx;k:X.......X.......;s:....X.......X...;y:X.......X......."
    def ronzio(b,c,v=.8):
        P.forma[b]=[c]
        viola(P,b,0,15.8,52,v,-.4);viola(P,b,0,15.8,59,v*.8,.4)
        for u in(0,6,8,14):viola(P,b,u,1.6 if u%8 else 5.4,su(acc(c)[0],40),v*.9,.1)
        passo_b(P,b,c,((0,5.4,0),(6,1.8,0),(8,5.4,0),(14,1.8,0)),.9)
    def nave(b,c):ronzio(b,c,.7);muro(P,b,c,.95,((0,5.6),(6,1.6),(8,5.6),(14,1.6)))
    def assalto(b,c):muro(P,b,c,1.,((0,1.6),(2,.8),(3,.8),(4,.8),(5,.8),(6,1.6),(8,1.6),(10,.8),(11,.8),(12,.8),(13,.8),(14,1.6)));ronzio(b,c,.6)
    uomini=scoro(P,"o",1.1,-12,(0,-12));folla=scoro(P,"a",1.,0,(0,-12));corni=sott(P,.95,-12,(12,))
    def svi(ott=0,v=1.):
        def f(b,u,d,m):viola(P,b,u,d*.98,m+ott,v,.15)
        return f
    for i in range(4):
        b=i-4;ronzio(b,"Em",.7+.1*i);P.drum(b,["f:X...............","f:X.......X.......;y:........X.......",V1,"f:X...X...X.x.xxxx;m:..x...x...x.xxxx;y:X...X...X.X....."][i])
        if i in(0,2):corno(P,b,0,28,40 if i==0 else 47,1.2)
    soffio(P,-1,1,.7)
    def sez(b0,note,ac,base,dr,st,fin=FI):
        for i in range(8):base(b0+i,ac[i]);P.drum(b0+i,dr[i%len(dr)])
        P.drum(b0,"c:X");P.drum(b0+7,fin)
        for q in st:mel(P,b0,note,2,q)
    sez(0,S,cS,ronzio,[V1,V2],[svi(0,1.1),uomini]);sez(8,S,cS,nave,[V3],[uomini,corni,svi(0,1.)],SAL)
    for i in range(8):                                    # la nebbia: solo viola, corno lontano e remi
        b=16+i;ronzio(b,cS[i],.6);P.drum(b,"f:X.......x......." if i<6 else V1 if i<7 else SAL,v=.75)
        if i in(0,4):corno(P,b,0,24,(40,43)[i//4],.8)
    mel(P,16,S,2,svi(12,.9));soffio(P,22,2,.9)
    sez(24,R,cR,assalto,[V3,K1],[folla,corni]);
    for i in range(4):assalto(32+i,["Em","C","D","D"][i]);P.drum(32+i,(V3,V3,"f:X...X...X.x.x.x.;y:X...X...X.X.X.X.",SAL)[i]);corno(P,32+i,0,14,(52,48,50,50)[i],1.2)
    sirena(P,34,2,50,62,.7);P.drum(32,"c:X")
    def tutto(b,c):assalto(b,c);corsa4(P,b,c,.45,64);coro(P,b,0,15,tri(c,57),"a",.6)
    sez(36,R,cR,tutto,[K2,DD],[folla,scoro(P,"a",.5,12),corni,slead(P,.5)])
    for i in range(4):tutto(44+i,["Em","G","D","Em"][i]);P.drum(44+i,V3 if i<3 else FI);corno(P,44+i,0,14,(52,55,50,52)[i],1.2)
    mel(P,44,S[:2]+S[6:],2,uomini);mel(P,44,S[:2]+S[6:],2,scoro(P,"a",1.1));P.drum(44,"c:X");return P
# ---- l'inferno
def tremito(P,b,batt,v=1.,u=0):                          # la terra che trema: rumore sotto i 90 Hz che pulsa, e sotto una nota che scende
    n=int(batt*P.bar*SR);t=np.arange(n)/SR;x=bq(bq(nz(n,b+900),"lp",95),"lp",95)*9;x*=.65+.35*np.sin(2*np.pi*(7+3*np.sin(t*1.7))*t);f=52-20*np.minimum(1,t/(n/SR));y=np.tanh(2.2*(x+.8*np.sin(2*np.pi*np.cumsum(f)/SR)))
    y+=.35*bq(nz(n,b+901),"bp",190,1.2)*np.abs(np.sin(2*np.pi*3.3*t))**6
    P.metti("su",b,u,(y*np.minimum(1,t/.02)*np.minimum(1,(n-np.arange(n))/(.5*SR))*(.45+.55*np.exp(-t/1.4))).astype(f32),v)
def demone(P,b,u,d,m,vo="o",v=1.):                       # voce di demonio: gola che ringhia un'ottava sotto, distorta
    n=int((d*P.sixt+.25)*SR);t=np.arange(n)/SR;y=np.zeros(n,f32)
    for q in range(3):
        R=rng("de"+vo,b,u+q*.1);f=hz(m)*2**((R.uniform(-22,22)-90*np.exp(-t/.12)+22*np.sin(2*np.pi*(3.1+q*.7)*t+q))/1200);ph=np.cumsum(f)/SR+R.uniform()
        x=(2*(ph%1)-1)*(.6+.4*np.sign(np.sin(np.pi*ph)))+.55*nz(n,int(b*31+u*7+q)+9000)*np.maximum(0,np.sin(np.pi*ph))**2
        y+=(sum(bq(x.astype(f32),"bp",ff*(.86+.05*q),5)*g for ff,g,k in VOC[vo])+.35*bq(x.astype(f32),"lp",260)).astype(f32)
    P.metti("de",b,u,(np.tanh(2.6*y)*np.minimum(1,t/.05)*np.minimum(1,(n-np.arange(n))/(.22*SR))).astype(f32),v,0)
def sdemone(P,vo="o",v=1.,ott=0):
    def f(b,u,d,m):demone(P,b,u,d*.95,m+ott,vo,v)
    return f
def sussurri(P,b,batt,v=1.):                             # bisbigli nel buio
    n=int(batt*P.bar*SR);t=np.arange(n)/SR;R=np.random.default_rng(b+77);k=np.repeat(R.uniform(0,1,n//2600+2)**2,2600)[:n];k=lpv(k.astype(f32),14,.7);x=bq(nz(n,b+78),"bp",2600,1.4)+.7*bq(nz(n,b+79),"bp",4300,2)
    P.metti("fx",b,0,(x*np.maximum(0,k)*np.minimum(1,t/1.)*np.minimum(1,(n-np.arange(n))/SR)).astype(f32),v)
def grappolo(P,b,u,d,note,v):                            # organo in rovina: note attaccate
    org(P,b,u,d,note,v)
def riffo(P,b,colpi,r=35,v=1.):                          # chitarre basse: (sedicesimo, durata, semitoni, muta)
    for q in colpi:
        u,d,o=q[:3];mu=len(q)>3
        chit(P,b,u,d*(.8 if mu else .96),(r+o,r+o+7) if mu else (r+o,r+o+7,r+o+12),mu,(.92 if mu else 1.)*v);bas(P,b,u,d,r+o if r+o>30 else r+o+12,.95*v)
def stridio(P,b,lo,v=1.):                                # violini che raschiano su due note vicine
    for j in range(16):arco(P,b,j,.95,lo+(0,1,0,6)[j%4],v*(1 if j%4==0 else .7),(-.5,.5)[j%2])
def nero(P):
    banco(P);P.sala=(4.2,4300,23);P.man.update({"su":.12,"de":.4,"fx":.6});P.rif.update({"su":-19.5,"de":-15.8,"vo":-18.5,"g":-16.6,"dr":-13.6,"or":-21.5,"fx":-25,"vb":-20})
BOATO="f:X...............;k:X...............;c:x"
def abisso():
    P=Pezzo("Abisso",92,4,4,40);nero(P);P.auto=[(16,22,-3.),(30,40,1.)]
    A1=[(0,5.6,0),(6,1.7,0),(8,3.7,1),(12,3.7,6)];A2=[(0,5.6,0),(6,1.7,5),(8,3.7,6),(12,1.8,1),(14,1.8,0)]
    B1=[(0,1.8,0),(2,.9,0,1),(3,.9,0,1),(4,1.8,1),(6,1.8,0),(8,1.8,0),(10,.9,0,1),(11,.9,0,1),(12,1.8,6),(14,1.8,5)];B2=[(0,1.8,0),(2,.9,0,1),(3,.9,0,1),(4,1.8,1),(6,1.8,3),(8,3.7,6),(12,1.8,5),(14,1.8,1)]
    C=[[(47,4),(48,2),(47,2)],[(53,4),(52,2),(48,2)],[(47,3),(48,1),(50,2),(48,2)],[(47,8)],[(54,4),(53,2),(52,2)],[(53,4),(48,4)],[(47,2),(48,2),(52,2),(48,2)],[(47,8)]]
    D=[[(62,4),(61,4)],[(62,4),(59,4)],[(61,4),(57,4)],[(59,8)],[(62,4),(62,2),(64,2)],[(62,2),(61,2),(59,2),(57,2)],[(61,2),(62,2),(61,2),(59,2)],[(59,8)]]      # il Dies irae, al rallentatore
    H1="k:X.....x.X.......;s:........X.......;r:x...x...x...x...;f:X...............";H2="k:X.....x.X...x.x.;s:........X.....x.;r:x...x...x...x...;t:..............x.";H3="k:X.xxx.X.X.xxx.X.;s:....X.......X...;o:x...x...x...x...";H4="k:XxxxXxxxXxxxXxxx;s:....X.......X..x;o:x...x...x...x..."
    def forma(b,c="Bm"):P.forma[b]=[c]
    for i in range(4):                                    # la terra si apre
        b=i-4;forma(b);grappolo(P,b,0,15.6,(35,36,47) if i%2==0 else (35,41,47),.7+.1*i);campana(P,b,0,35,1.1);campana(P,b,8,41,.8);P.drum(b,[BOATO,"f:X...........X...","f:X.......X...X...;m:....x.......x...","f:X...X...X.X.XXXX;s:........x.x.XXXX"][i])
    tremito(P,-4,2.5,1.2);sussurri(P,-4,4,1.);mel(P,-2,C[:2],2,sdemone(P,"o",1.));soffio(P,-1,1,1.);sirena(P,-2,2,47,53,.8)
    def sez(b0,n,rf,dr,extra=None):
        for i in range(n):
            forma(b0+i);riffo(P,b0+i,rf[i%len(rf)]);P.drum(b0+i,dr[i%len(dr)]);
            if i%4==0:P.drum(b0+i,"c:X");tremito(P,b0+i,1.6,1.)
            if i%2==0:campana(P,b0+i,0,35 if i%4==0 else 41,.8)
            if extra:extra(b0+i,i)
        P.drum(b0+n-1,"t:........x.x.....;m:..........x.x...;f:............XXXX")
    def cupo(b,i):grappolo(P,b,0,15.4,((47,48,54),(47,53,59))[i%2],.6)
    def pieno(b,i):cupo(b,i);stridio(P,b,71,.8);coro(P,b,0,15,((59,60,66),(59,65,71),(60,66,72),(59,65,71))[i%4],"a",.9)
    sez(0,8,[A1,A2],[H1,H2],cupo);mel(P,0,C,2,sdemone(P,"o",1.1))
    sez(8,8,[B1,B2],[H3],lambda b,i:(cupo(b,i),stridio(P,b,59,.8)));mel(P,8,C,2,sdemone(P,"a",1.1));mel(P,8,C,2,scoro(P,"a",.9,12,(0,12)))
    for i in range(6):                                    # il fondo: bisbigli, un respiro, passi enormi
        b=16+i;forma(b);grappolo(P,b,0,15.4,((35,47,48),(35,47,53))[i%2],.6);P.drum(b,"f:X.........x....." if i<4 else "f:X...X...X...X...;m:..x...x...x...x." if i<5 else "f:X.X.X.X.XXXXXXXX;s:x...x...x.x.XXXX");campana(P,b,0,35,.9)
        if i%2==0:tremito(P,b,1.8,1.1);demone(P,b,8,7,35,"e",1.)
    sussurri(P,16,6,1.3);mel(P,16,D[:4],2,scoro(P,"o",.9,-12,(0,12)));sirena(P,19,3,47,65,1.1);soffio(P,20,2,1.1)
    corni=sott(P,1.05,-12,(12,));sez(22,8,[A1,A2],[H2,H3],pieno);mel(P,22,D,2,corni);mel(P,22,D,2,scoro(P,"a",1.1,0,(0,-12)))
    sez(30,8,[B1,B2],[H4,H3],pieno);mel(P,30,C,2,sdemone(P,"a",1.2));mel(P,30,C,2,sott(P,.95,0,(-12,)))
    sez(38,2,[A1,A2],[H4],pieno);mel(P,38,C[2:4],2,sdemone(P,"o",1.2));return P
def teraverta():
    P=Pezzo("TeraVerta",168,4,4,72);nero(P);P.auto=[(32,40,-3.),(56,72,1.)]
    G=[(u,.9,o,1) if u%4 else (u,.95,o) for u,o in zip(range(16),(0,0,0,1,0,0,0,6,0,0,0,5,3,3,1,1))];G2=[(u,.9,o,1) if u%4 else (u,.95,o) for u,o in zip(range(16),(0,0,0,1,0,0,0,6,8,8,7,7,6,6,1,1))]
    L1=[(0,7.6,0),(8,7.6,1)];L2=[(0,7.6,6),(8,3.8,5),(12,3.8,1)]
    M=[[(59,3),(60,1),(59,2),(65,2)],[(64,3),(62,1),(60,2),(59,2)],[(59,3),(60,1),(62,2),(65,2)],[(66,4),(65,4)],[(67,3),(66,1),(65,2),(60,2)],[(62,3),(60,1),(59,4)],[(60,2),(62,2),(65,2),(60,2)],[(59,8)]]
    R=[[(59,8)],[(65,8)],[(64,6),(62,2)],[(60,8)],[(59,8)],[(66,8)],[(65,4),(60,4)],[(59,8)]]
    BL="k:xxxxxxxxxxxxxxxx;s:..x...x...x...x.;o:x...x...x...x...";DB="k:xxxxxxxxxxxxxxxx;s:....X.......X...;r:x...x...x...x...";TB="k:X..x..X..x..X.x.;s:....X.......X...;h:x.x.x.x.x.x.x.x.";LG="k:X...............;s:........X.......;c:o;f:X.......X......."
    def forma(b,c="Bm"):P.forma[b]=[c]
    for i in range(8):
        b=i-8;forma(b);grappolo(P,b,0,15.6,(35,36,47) if i%4<2 else (35,41,47),.7);P.drum(b,(BOATO if i==0 else "f:X.......x.......","f:X...x...X...x...","f:X...x...X...x.x.;m:..x...x...x...x.")[min(2,i//2 if i<6 else 2)] if i<7 else "s:XXXXXXXXXXXXXXXX;f:X.X.X.X.XXXXXXXX")
        if i%4==0:tremito(P,b,3,1.2);campana(P,b,0,35,1.1)
        if i>3:riffo(P,b,G if i%2==0 else G2,v=.55+.1*(i-4))
    demone(P,-8,0,60,35,"o",1.1);demone(P,-4,0,56,36,"a",1.1);sirena(P,-4,4,47,71,1.1);sussurri(P,-8,4,1.2);soffio(P,-2,2,1.)
    def sez(b0,n,rf,dr,ex=None):
        for i in range(n):
            forma(b0+i);riffo(P,b0+i,rf[i%len(rf)]);P.drum(b0+i,dr[i%len(dr)])
            if i%4==0:P.drum(b0+i,"c:X")
            if i%8==0:tremito(P,b0+i,2.5,1.);campana(P,b0+i,0,35,1.)
            if ex:ex(b0+i,i)
        P.drum(b0+n-1,"t:........x.x.....;m:..........x.x...;f:............XXXX;s:............XXXX")
    def ruina(b,i):grappolo(P,b,0,15.4,((47,48,54),(47,53,59))[i//2%2],.6)
    def coroni(b,i):ruina(b,i);coro(P,b,0,15.2,((59,65,71),(60,66,72),(59,65,71),(58,64,70))[i//2%4],"a",1.);stridio(P,b,71 if i%4<2 else 72,.8)
    dem=sdemone(P,"a",1.15,-12);corni=sott(P,1.05,-12,(12,))
    sez(0,8,[G,G2],[DB,TB],ruina);mel(P,0,M,2,dem);mel(P,0,M,2,sott(P,.7,-12))
    sez(8,8,[G,G2],[DB,BL],ruina);mel(P,8,M,2,corni);mel(P,8,M,2,scoro(P,"e",.8,0,(0,-12)))
    sez(16,16,[L1,L2],[TB,DB],coroni);mel(P,16,R+R,2,scoro(P,"a",1.2,0,(0,12)));mel(P,16,R+R,2,dem)
    for i in range(8):                                    # crolla tutto: resta il battito
        b=32+i;forma(b);grappolo(P,b,0,15.4,(35,36,47),.5);P.drum(b,LG if i%4==0 else "f:X.......x......." if i<6 else "f:X...X...X...X...;m:..x...x...x...x." if i<7 else "f:XXXXXXXXXXXXXXXX;s:x.x.x.x.XXXXXXXX")
        if i%4==0:tremito(P,b,3.4,1.2);campana(P,b,0,35,1.1)
        if i%2==0:demone(P,b,0,28,(35,36,41,36)[i//2],"oaea"[i//2],1.1)
    sussurri(P,32,7,1.4);sirena(P,36,4,47,77,1.2);soffio(P,38,2,1.2)
    sez(40,16,[G,G2],[BL,DB],coroni);mel(P,40,M+M,2,corni);mel(P,40,M+M,2,dem);mel(P,48,M,2,slead(P,.5))
    sez(56,16,[L1,L2],[DB,BL],coroni);mel(P,56,R+R,2,scoro(P,"a",1.3,0,(0,12)));mel(P,56,R+R,2,corni);mel(P,56,R+R,2,dem);return P
NOMI=dict(ira="GiornoDeIra",drakar="Drakar",abisso="Abisso",teraverta="TeraVerta")
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=globals()[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
