# I brani dei tre padroni di casa: Inceppato (Plotterone, brostep), CafeCorreto (Magnificator S, bar anni sessanta), Ondese (Amplificator, rock duro)
import sys,time
from pezzi5 import *
# ---------------------------------------------------------------- voci da macchina
def morbo(P,b,u,d,m,forma="uai",v=1.,giri=2,k="w"):      # basso che parla: denti di sega in fase, distorti, con due formanti che si muovono
    n=int(d*P.sixt*SR);t=np.arange(n)/SR;q=t/max(1e-6,d*P.sixt);f0=hz(m);R=rng("mo"+forma,b,u)
    ph=np.cumsum(np.full(n,f0))/SR;x=np.zeros(n,f32)
    for c in(0,.007,-.006):x+=2*((ph*(1+c)+R.uniform())%1)-1
    fm=np.sin(2*np.pi*ph*2+(2.5+2*np.sin(2*np.pi*giri*q))*np.sin(2*np.pi*ph));x=np.tanh(1.6*(.5*x+.8*fm))
    lf=.5-.5*np.cos(2*np.pi*giri*q)
    if forma=="uai":a,z=350+650*lf,900+1700*lf
    elif forma=="rrr":a,z=500+300*np.sign(np.sin(2*np.pi*giri*4*q)),1500+900*np.sign(np.sin(2*np.pi*giri*4*q+1))
    elif forma=="iii":a,z=300+80*lf,2300-900*q
    elif forma=="giu":a,z=900*(.3**q)+120,3200*(.22**q)+300
    else:a,z=500+0*q,1200+900*q                           # stampante
    w=np.zeros(n,f32)
    for cut,g,r in((a,1.,4.5),(z,.9,5.5)):
        c=np.asarray(cut,f32);w+=(lpv(x.astype(f32),c*1.12,r)-lpv(x.astype(f32),c*.72,1.))*g
    w=np.tanh(2.6*w+.5*x*(.3+.7*lf));w=.75*w+.4*bq(w,"hp",2500)
    if forma=="stampa":w*=(np.sin(2*np.pi*(26+22*q)*t)>-.2)
    e=np.minimum(1,t/.003)*np.minimum(1,(n-np.arange(n))/(.006*SR));P.metti(k,b,u,(w*e).astype(f32),v,0)
    s=np.sin(2*np.pi*hz(m-12 if m>=36 else m)*t)*e;P.metti("b",b,u,s.astype(f32),v)
def raschio(P,b,u,d,m0,m1,v=1.):                         # sirena che sale o scende: il carrello che corre
    n=int(d*P.sixt*SR);q=np.arange(n)/n;f=hz(m0)*(hz(m1)/hz(m0))**q;ph=np.cumsum(f)/SR;x=np.tanh(2.2*(np.sin(2*np.pi*ph+3*np.sin(2*np.pi*ph*1.5))+.4*np.sign(np.sin(2*np.pi*ph*.5))))
    P.metti("la",b,u,(x*np.minimum(1,q*60)*np.minimum(1,(1-q)*40)).astype(f32),v,.2)
def bip(P,b,u,m,v=1.,pan=0,d=.9):                        # tasto della stampante
    n=int(d*P.sixt*SR);t=np.arange(n)/SR;x=np.sign(np.sin(2*np.pi*hz(m)*t))*.6+.5*np.sin(2*np.pi*hz(m)*2*t);P.metti("la",b,u,(bq(x.astype(f32),"lp",5200)*np.exp(-t/.05)).astype(f32),v,pan)
def robot(P,b,u,sill,m,v=1.):                            # voce sintetica: vocali su un dente di sega
    VOC=dict(a=(750,1200,2600),e=(480,1900,2600),i=(300,2300,3000),o=(480,900,2500),u=(330,800,2400))
    for j,(c,d) in enumerate(sill):
        n=int(d*P.sixt*.92*SR);t=np.arange(n)/SR;ph=hz(m)*t;x=(2*(ph%1)-1+.5*(2*((ph*1.008)%1)-1)).astype(f32);y=sum(bq(x,"bp",f,9)*g for f,g in zip(VOC[c],(1,.8,.45)));y=np.tanh(3*y)*(.75+.25*np.sign(np.sin(2*np.pi*hz(m-12)*t)))
        s=nz(n,900+b*7+j)*np.exp(-t/.012);y=(y+.5*bq(s,"hp",3000))*np.minimum(1,t/.006)*np.minimum(1,(n-np.arange(n))/(.02*SR));P.metti("vo",b,u,y.astype(f32),v);u+=d
def inceppato():
    P=Pezzo("Inceppato",140,4,4,48);P.forma={};P.auto=[(0,8,-2.4),(16,24,-2.2),(24,28,-3.5),(28,32,-1.4)];P.sala=(1.7,6000,9)
    P.man={"w":.05,"la":.22,"vo":.2,"dr":.12,"gl":.2,"or":.35};P.rif={"w":-13.5,"la":-22,"vo":-19,"dr":-12.5,"or":-21,"b":-15.5,"fx":-21}
    # mezzo tempo: cassa sul primo, rullante sul terzo; sotto corrono i sedicesimi
    D1="k:X.....x.........;s:........X.......;h:x.x.x.x.x.x.x.xx";D2="k:X..x..x...x...;s:........X......-;h:x.x.x.xxx.x.x.x.".replace("x...x...;","x...x.x.;");D3="k:X.....x...x.....;s:........X.......;h:xxx.xxx.xxx.xxxx;o:....x.......x..."
    G="F"  # tutto sul Fa, che scende al Re bemolle e al Mi bemolle
    def botta(b,c,frase):
        P.forma[b]=[c];r=su(acc(c)[0],29)
        for u,d,o,fo,gi in frase:
            if fo=="bip":
                for j in range(int(d*2)):bip(P,b,u+j*.5,77+(j*7)%19,.8,(-.5,.5)[j%2],.5)
            elif fo=="su":raschio(P,b,u,d,53+o,77+o,.9)
            elif fo=="giuu":raschio(P,b,u,d,89+o,41+o,.9)
            else:morbo(P,b,u,d*.97,r+o,fo,1.,gi)
    F1=[(0,3,0,"uai",1),(3,1,12,"iii",1),(4,2,0,"rrr",1),(6,2,0,"uai",2),(8,3,3,"giu",1),(11,1,12,"iii",1),(12,4,0,"uai",4)]
    F2=[(0,2,0,"uai",1),(2,2,0,"stampa",1),(4,4,0,"rrr",2),(8,2,5,"uai",1),(10,2,3,"uai",1),(12,2,0,"su",1),(14,2,0,"bip",1)]
    F3=[(0,4,0,"uai",3),(4,1,12,"iii",1),(5,1,12,"iii",1),(6,2,0,"giu",1),(8,4,0,"stampa",1),(12,1,0,"rrr",1),(13,1,3,"rrr",1),(14,2,5,"uai",2)]
    F4=[(0,6,0,"giu",1),(6,2,0,"uai",2),(8,2,0,"bip",1),(10,2,0,"giuu",1),(12,4,0,"rrr",3)]
    F5=[(0,1.5,0,"uai",1),(1.5,1.5,0,"uai",1),(3,1,12,"iii",1),(4,1.5,3,"uai",1),(5.5,1.5,3,"uai",1),(7,1,12,"iii",1),(8,4,0,"stampa",1),(12,4,0,"uai",6)]
    ca=["Fm","Fm","Db","Eb","Fm","Fm","Db","C"]
    M=[[(72,1),(77,1),(80,1),(84,1),(80,1),(77,1),(80,1),(84,1)],[(85,1),(84,1),(80,1),(77,1),(80,2),(77,2)],[(73,1),(77,1),(80,1),(85,1),(80,1),(77,1),(80,1),(85,1)],[(87,1),(85,1),(82,1),(79,1),(82,2),(79,2)]]
    def lead(b0,v,w=8):
        for i in range(w):
            u=0
            for m,d in M[i%4]:
                if ca[i]!="C" or 1:
                    for j in range(int(d*2)):bip(P,b0+i,u+j,m+(0 if ca[i]!="C" else 0),v,(-.35,.35)[int(u+j)%2],1.4)
                u+=d*2
    def tappeto(b,c,v=.5):P.forma[b]=[c];org(P,b,0,15.6,tri(c,53),v);org(P,b,0,15.6,[su(acc(c)[0],41)],v)
    # intro: la stampante si sveglia
    for i in range(4):
        tappeto(i-4,"Fm",.3+.1*i)
        for j in range(0,16,2 if i<2 else 1):bip(P,i-4,j,(77,84,80,89)[(j+i)%4],.35+.12*i,(-.5,.5)[j%2])
    P.drum(-4,"c:o");P.drum(-3,"k:x.......x.......");P.drum(-2,"k:x...x...x...x...;s:....o.......o...");P.drum(-1,"k:x.x.x.x.xxxx....;s:x.x.x.x.xxxxXXXX")
    robot(P,-1,8,(("a",1.5),("o",1.5)),53);raschio(P,-2,0,24,41,89,.7);soffio(P,-2,2,.7)
    def sez(b0,frasi,dr,voci=True,v=1):
        for i in range(8):
            c=ca[i];botta(b0+i,c,frasi[i%len(frasi)]);P.drum(b0+i,dr[i%len(dr)],v=v)
        P.drum(b0,"c:X");P.drum(b0+4,"c:x");P.drum(b0+7,"s:............xxXX;t:........x.x.....;f:..........xx....")
    # 0-8 marcia con l'arpeggio, 8-16 primo crollo, 16-24 secondo, 24-32 sospeso e salita, 32-48 crollo grosso
    for i in range(8):
        c=ca[i];P.forma[i]=[c];r=su(acc(c)[0],29)
        for u in range(0,16,2):morbo(P,i,u,1.6,r+(12 if u%8==6 else 0),"uai" if u%4 else "rrr",.8,1)
        P.drum(i,"k:x...x...x...x...;p:....X.......X...;h:..x...x...x...x.;j:x.x.x.x.x.x.x.x.");org(P,i,0,15,tri(c,53),.25)
    lead(0,.75);P.drum(0,"c:X");P.drum(6,"s:x...x...x.x.x.x.");P.drum(7,"s:x.x.x.x.xxxxXXXX");soffio(P,4,4,.7);raschio(P,7,0,12,53,89,.7);robot(P,7,12,(("a",1),("o",1),("a",2)),53,1.1)
    sez(8,[F1,F2,F1,F4],[D1,D2]);sez(16,[F3,F2,F5,F4],[D3,D2])
    for i in range(8):tappeto(24+i,ca[i],.55)
    lead(24,.6);lead(28,.45,4)
    for i in range(4):P.drum(28+i,["k:x...x...x...x...;s:x...x...x...x...","k:x...x...x...x...;s:x.x.x.x.x.x.x.x.","s:xxxxxxxxxxxxxxxx;k:x.x.x.x.x.x.x.x.","s:xxxxXXXX........"][i])
    P.drum(24,"c:x;f:x...............");soffio(P,28,4,1.);raschio(P,28,0,56,41,96,.8);robot(P,31,8,(("i",2),("e",2),("a",4)),53,1.3)
    sez(32,[F1,F3,F5,F4],[D1,D3]);sez(40,[F5,F2,F3,F4],[D3,D2]);lead(40,.35)
    for b in(9,13,17,21,33,37,41,45):robot(P,b,14,(("o",1),("a",1)),53,.9)
    return P
# ---------------------------------------------------------------- bar
def spazzola(s=0,lunga=False):
    n=int((.3 if lunga else .13)*SR);t=np.arange(n)/SR;x=bq(bq(nz(n,300+s),"hp",1900),"lp",7500);e=np.minimum(1,t/(.05 if lunga else .008))*np.exp(-t/(.13 if lunga else .035));return (x*e*.8*np.minimum(1,(n-np.arange(n))/400)).astype(f32)
def vibra(P,v=1.,ott=0,voci=(),pan=.25):                 # vibrafono: tre parziali e il motorino
    def f(b,u,d,m):
        for o in(0,)+tuple(voci):
            n=int((d*P.sixt+.9)*SR);t=np.arange(n)/SR;f0=hz(m+ott+o);y=np.sin(2*np.pi*f0*t)*np.exp(-t/.9)+.32*np.sin(2*np.pi*3.98*f0*t)*np.exp(-t/.22)+.12*np.sin(2*np.pi*9.7*f0*t)*np.exp(-t/.05)
            P.metti("vb",b,u,(y*(1-.28*(.5+.5*np.sin(2*np.pi*5.6*t)))*np.minimum(1,t/.002)*np.minimum(1,(n-np.arange(n))/3000)).astype(f32),v*(1 if o==0 else .55),pan)
    return f
def piano(P,b,u,d,note,v=1.):                            # pianoforte da bar: armoniche un filo stonate, martelletto
    for j,m in enumerate(note):
        n=int((d*P.sixt+.25)*SR);t=np.arange(n)/SR;f0=hz(m);y=np.zeros(n,f32)
        for h in range(1,int(min(14,9000/f0))+1):
            fh=f0*h*np.sqrt(1+.0004*h*h)
            for c in(-1.5,1.7):y+=np.sin(2*np.pi*fh*2**(c/1200)*t+h)*np.exp(-t*(1.6+.55*h))/h**1.15
        y+=.5*bq(nz(n,int(m)+b+50),"bp",2200,1)*np.exp(-t/.006);rel=np.minimum(1,np.maximum(0,(d*P.sixt+.2-t))/.18);P.metti("pn",b,u,(y*rel*.4).astype(f32),v,(-.35+.12*j))
def contra(P,b,u,d,m,v=1.):                              # contrabbasso pizzicato
    n=int((d*P.sixt+.05)*SR);t=np.arange(n)/SR;R=rng("cb",b,u);x=ks(n,hz(m),R.integers(1<<30),.3,.6,1.1,.22,.8)+.9*np.sin(2*np.pi*hz(m)*t*(1+.01*np.exp(-t/.02)))*np.exp(-t/.42)+.12*bq(nz(n,b+53),"bp",900,1)*np.exp(-t/.01)
    P.metti("b",b,u,(x*np.minimum(1,(n-np.arange(n))/(.02*SR))).astype(f32),v)
def flicorno(P,v=1.,ott=0,pan=-.1):return sott(P,v,ott,[],.42,pan)
QUAL={'':(0,4,7,11),'m':(0,3,7,10)}
def setti(c,lo,dom=False):                               # accordo di quattro note, senza la fondamentale in basso
    r,q=acc(c);z=QUAL['m' if len(q)>1 and q[1]==3 else ''];z=(0,4,7,10) if dom else z;return sorted(su(r+x,lo) for x in z[1:]+(14,))
def cafe():
    P=Pezzo("Festa",176,4,4,64);P.forma={};P.auto=[(32,40,-1.5),(56,64,.6)];P.sala=(1.3,5200,11)
    P.man={"vb":.35,"pn":.2,"ot":.34,"dr":.18,"or":.25,"sp":.12};P.rif={"vb":-17.5,"pn":-18.5,"ot":-18.5,"dr":-22.5,"b":-16.5,"or":-22,"sp":-22,"ma":-20}
    sw=2/3                                                  # terzina: l'ottavo in levare cade a due terzi del quarto
    DOM={"D7","G7","C7","A7","E7","F7","B7"}
    A=[("Dm","G7"),("C","A7"),("Dm","G7"),("C","C7"),("F","F"),("Em","A7"),("Dm","G7"),("C","A7")]
    B=[("Am","Am"),("D7","D7"),("Dm","G7"),("C","C"),("Bm","E7"),("Am","D7"),("Dm","Dm"),("G7","G7")]
    pul=lambda c:c.rstrip("7")
    # tema: (quarto, durata in quarti, nota)
    TA=[[(0,1,81),(1+sw,.6,77),(2+sw,1.2,79)],[(0,1.6,76),(2,.6,72),(2+sw,.4,74),(3,1,76)],[(0,1,81),(1+sw,.6,77),(2+sw,1.2,83)],[(0,2.5,79),(3,.6,76),(3+sw,.4,79)],[(0,1,84),(1+sw,.6,81),(2+sw,1.2,84)],[(0,1.6,83),(2,.6,79),(3,1,73)],[(0,.6,77),(sw,.5,81),(1+sw,.6,84),(2+sw,1.2,83)],[(0,2.6,76)]]
    TB=[[(0,2.6,84),(3,.6,83),(3+sw,.4,81)],[(0,1.6,78),(2,2,81)],[(0,1.6,81),(2,1.6,79)],[(0,3,76)],[(0,1.6,78),(2,1.6,80)],[(0,1.6,81),(2,1.6,78)],[(0,.6,77),(sw,.4,81),(1,.6,84),(2,1.6,86)],[(0,1,83),(1+sw,.6,81),(2+sw,1.2,79)]]
    def cammina(b,c1,c2,dopo):                             # contrabbasso che cammina
        r1,q1=acc(pul(c1));r2,q2=acc(pul(c2));rn=acc(pul(dopo))[0];a=su(r1,29);z=su(r2,31);n=su(rn,29);t1=3 if q1[1]==3 else 4
        g=[a,a+t1 if c1==c2 else a+7,z if c1!=c2 else a+7,(n-1 if (b%2) else n+1)] if c1!=c2 else [a,a+t1,a+7,n+1 if b%2 else n-1]
        for j,m in enumerate(g):contra(P,b,j*4,3.6,m if m>=28 else m+12,1 if j%2==0 else .9)
        if b%4==3:contra(P,b,(3+sw)*4,1,g[3]+0,.6)
    def base(b,c1,c2,dopo,come,v=1.):
        P.forma[b]=[pul(c1),pul(c2)] if c1!=c2 else [pul(c1)];cammina(b,c1,c2,dopo)
        P.metti("sp",b,0,spazzola(b%5,True),.7);P.metti("sp",b,8,spazzola(b%7+9,True),.7)
        for q in(0,1,2,3):
            P.metti("dr",b,q*4,ride(q%3),.62*v,.4)
            if q%2:P.metti("dr",b,(q+sw)*4,ride((q+1)%3),.42*v,.4);P.metti("dr",b,q*4,hat(b%4),.4*v,.35);P.metti("sp",b,q*4,spazzola(q),1.1*v)
        if b%2==0:P.metti("dr",b,0,kick(0),.32*v)
        if b%4==2:P.metti("dr",b,(2+sw)*4,kick(1),.3*v)
        pat={"rado":[(1+sw,.7),(3,.6)],"fitto":[(sw,.5),(1+sw,.6),(3,.5),(3+sw,.4)],"largo":[(0,3.6)]}[come]
        for q,d in pat:
            c=c1 if q<2 else c2;piano(P,b,q*4,d*4,setti(pul(c),57,c in DOM),.8*v)
    def tema(b0,T,suona):
        for i,z in enumerate(T):
            for q,d,m in z:suona(b0+i,q*4,d*4,m)
    AA=A;giri=[(0,A,TA,"rado",[vibra(P,1.)]),(8,A,TA,"fitto",[vibra(P,.9),flicorno(P,.7,-12)]),(16,B,TB,"rado",[flicorno(P,1.)]),(24,A,TA,"fitto",[vibra(P,1.,0,(-5,))]),(32,A,None,"largo",[]),(40,A,None,"fitto",[]),(48,B,TB,"rado",[flicorno(P,.9),vibra(P,.5,12)]),(56,A,TA,"fitto",[vibra(P,1.),flicorno(P,.8,-12)])]
    for i in range(4):
        c=[("Dm","G7"),("C","A7"),("Dm","G7"),("G7","G7")][i];base(i-4,c[0],c[1],"Dm" if i%2 else "C","rado",.8)
    for q,m in((0,86),(1,83),(1+sw,81),(2+sw,79)):vibra(P,.7)(-1,q*4,2,m)
    for b0,ac,T,come,st in giri:
        for i in range(8):
            d=ac[(i+1)%8][0] if i<7 else "Dm";base(b0+i,ac[i][0],ac[i][1],d,come)
        P.metti("dr",b0,0,crash(1,1.2),.28,-.4)
        for q in st:tema(b0,T,q)
        P.drum(b0+7,"g:........x.x.xx.x",v=1.2)
    # assolo di vibrafono (32-40) e botta e risposta piano e fiati (40-48): scale di passaggio sugli accordi, scritte da un seme fisso
    R=np.random.default_rng(23);vv=vibra(P,.95)
    m=79
    for i in range(8):
        c1,c2=A[i]
        for q in(0,sw,1,1+sw,2,2+sw,3,3+sw):
            if R.uniform()<.2 and q>0:continue
            c=c1 if q<2 else c2;n=setti(pul(c),66,c in DOM);n=n+[x+12 for x in n]+[x-12 for x in n];sc=[(x+0)%12 for x in(0,2,4,5,7,9,11)]
            if q in(0,2):k=min(n,key=lambda x:abs(x-m-R.integers(-3,4)))
            else:
                k=m+int(R.choice([-2,-1,1,2]));k=k if k%12 in sc else k+1
            m=int(np.clip(k,69,91));vv(32+i,q*4,1.6,m)
    risp=[(0,.5),(1+sw,.5)],[(sw,.5),(2,.5),(3,.5)]
    for i in range(8):
        c1,c2=A[i]
        if i%2==0:
            for q,d in((0,.5),(sw,.4),(1+sw,.6),(3,.8)):c=c1 if q<2 else c2;n=setti(pul(c),62,c in DOM);piano(P,40+i,q*4,d*4,[n[-1]+12,n[1]+12],.9)
        else:
            for q,d in((sw,.4),(1,.6),(2+sw,.9)):
                c=c1 if q<2 else c2
                for j,x in enumerate(setti(pul(c),62,c in DOM)[1:]):P.metti("ot",40+i,q*4,ottone(x,d*4*P.sixt,.7,x+i,.75),1,(-.3,0,.3)[j])
    return P
# ---------------------------------------------------------------- rock duro
def ondese():
    P=Pezzo("Ondese",148,4,4,56);P.forma={};P.auto=[(24,32,-3.5),(40,56,.8)];P.sala=(1.9,6800,13);P.man={"gl":.32,"g":.09,"or":.25};P.rif={"gl":-17,"g":-15.5,"or":-22,"dr":-13.5}
    # riff in La, con la quinta diminuita e la nota tirata; ritornello aperto
    R1=[(0,1.4,0,0),(2,.8,0,1),(3,.8,0,1),(4,1.6,3,0),(6,1.6,5,0),(8,.8,0,1),(9,.8,0,1),(10,1.4,6,0),(12,1.4,5,0),(14,1.6,3,0)]
    R2=[(0,1.4,0,0),(2,.8,0,1),(3,.8,0,1),(4,1.6,3,0),(6,1.6,5,0),(8,3.6,7,0),(12,1.6,10,0),(14,1.6,7,0)]
    R3=[(0,.9,0,1),(1,.9,0,1),(2,1.8,0,0),(4,.9,0,1),(5,.9,0,1),(6,1.8,3,0),(8,.9,0,1),(9,.9,0,1),(10,1.8,5,0),(12,3.6,3,0)]
    def riff(b,c,pat):
        P.forma[b]=[c];r=su(acc(c)[0],40)
        for u,d,o,m in pat:chit(P,b,u,d,(r+o,r+o+7) if m else (r+o,r+o+7,r+o+12),bool(m),1);bas(P,b,u,d,su(acc(c)[0],28)+o,1)
    def aperto(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36);te=15 if c.endswith("m") else 16
        for u,d in((0,2.8),(3,2.8),(6,3.6),(10,1.8),(12,3.8)):chit(P,b,u,d,(r,r+7,r+12,r+te),False,1)
        passo_b(P,b,c,[(u,1.8,0 if u%8<6 else 7) for u in range(0,16,2)]);org(P,b,0,15.4,tri(c,57),.45)
    def mezzo(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36);chit(P,b,0,7.6,(r,r+7,r+12),False,1);chit(P,b,10,1.5,(r,r+7),False,.8);passo_b(P,b,c,((0,7,0),(8,1.8,0),(10,1.8,0),(12,3.4,7)),.95);org(P,b,0,15.4,tri(c,57),.5)
    D1="k:x..x..x...x.x...;s:....X.......X...;h:x.x.x.x.x.x.x.x.";D2="k:x..x..x...x.x.x.;s:....X.......X..x;h:x.x.x.x.x.x.x...;o:..............x.";C1="k:x..x..x.x.x...x.;s:....X.......X...;r:x.x.x.x.x.x.x.x.;n:x...............";C2="k:x..x..x.x.x.x...;s:....X.......X.xx;r:x.x.x.x.x.x.x.x."
    H1="k:X.........x.....;s:........X.......;r:x...x...x...x...";DP="k:xxxxxxxxxxxxxxxx;s:....X.......X...;o:x...x...x...x..."
    V=[[(69,1),(0,1),(72,1),(74,1),(76,3),(0,1)],[(74,1),(72,1),(74,1),(72,1),(69,4)],[(69,1),(0,1),(72,1),(74,1),(76,2),(79,2)],[(81,6),(0,2)],[(81,1),(79,1),(76,2),(79,1),(76,1),(74,2)],[(76,1),(74,1),(72,2),(74,1),(72,1),(69,2)],[(72,2),(74,2),(75,1),(74,1),(72,2)],[(69,6),(0,2)]]
    W=[[(81,3),(84,1),(81,4)],[(83,3),(79,1),(74,4)],[(81,3),(84,1),(88,4)],[(86,3),(84,1),(83,4)],[(84,3),(88,1),(89,4)],[(88,3),(86,1),(84,4)],[(83,2),(86,2),(83,2),(79,2)],[(80,4),(83,4)]]
    cW=["F","G","Am","G","F","C","G","E"]
    S=[[(81,.5),(84,.5),(81,.5),(84,.5),(88,1),(86,1),(84,1),(81,1),(84,2)],[(83,.5),(86,.5),(83,.5),(86,.5),(91,1),(88,1),(86,1),(83,1),(86,2)],[(93,2),(91,1),(88,1),(91,1),(88,1),(84,1),(81,1)],[(86,.5),(88,.5),(86,.5),(83,.5),(79,2),(83,1),(86,1),(91,2)],[(89,1),(88,1),(84,1),(81,1),(89,1),(88,1),(84,1),(81,1)],[(91,1),(88,1),(84,1),(79,1),(91,1),(88,1),(84,1),(79,1)],[(93,.5),(91,.5),(88,.5),(86,.5),(83,1),(86,1),(93,.5),(91,.5),(88,.5),(86,.5),(95,2)],[(92,2),(95,2),(100,4)]]
    # intro: fischio di ritorno, poi il riff da solo
    n=int(6*P.sixt*8*SR/4);t=np.arange(int(1.8*P.bar*SR))/SR;y=np.sin(2*np.pi*(1318+6*np.sin(2*np.pi*5*t))*t)*np.minimum(1,t/1.4)**2*np.minimum(1,(t[-1]-t)/.05);P.metti("fx",-4,0,(y*.5).astype(f32),.8,.2)
    for i in range(4):riff(i-4,"Am",R1 if i%2==0 else R2);P.drum(i-4,["h:x...x...x...x...","h:x...x...x...x...;k:x.......x.......",D1,"k:x...x...x.x.x.x.;s:x...x...xxxxXXXX;t:....x..........."][i])
    gl=slead(P,1.);g2=slead(P,.55,12);ot=sott(P,.6,-12)
    def sez(b0,modo,dr,T,st,v=1.):
        for i in range(8):modo(b0+i,i);P.drum(b0+i,dr[i%len(dr)],v=v)
        P.drum(b0,"c:X");P.drum(b0+4,"c:x");P.drum(b0+7,"t:........x.x.....;m:..........x.x...;f:............xxxx",v=v)
        for q in st:mel(P,b0,T,2,q)
    strofa=lambda b,i:riff(b,"Am" if i not in(4,5) else "D",(R1,R2)[i%2])
    rit=lambda b,i:aperto(b,cW[i])
    sez(0,strofa,[D1,D2],V,[gl]);sez(8,strofa,[D1,D2],V,[gl,slead(P,.5,-12)]);sez(16,rit,[C1,C2],W,[gl,ot])
    sez(24,lambda b,i:mezzo(b,cW[i]),[H1],W,[sott(P,.8,-12),slead(P,.5)],.95)
    sez(32,rit,[DP,C2],S,[gl]);sez(40,strofa,[D1,D2],V,[gl,g2]);sez(48,rit,[C1,DP],W,[gl,g2,ot])
    P.drum(31,"s:x.x.x.x.xxxxXXXX");soffio(P,30,2,.8);soffio(P,14,2,.4);return P
NOMI=dict(inceppato="Inceppato",cafe="CafeCorreto",ondese="Ondese")
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=globals()[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
