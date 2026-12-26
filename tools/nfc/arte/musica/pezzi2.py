# Altri cinque brani originali: Polka de Fero e Tango de le Bote (lotta), Passegiada (menu), Valzer e Marcia (vittoria)
import sys,time
from pezzi import *
def armon(P):
    def f(b,u,m):
        cc=P.forma[b];r,q=acc(cc[min(len(cc)-1,int(u*len(cc)/16))]);k=m-3
        while (k-r)%12 not in q:k-=1
        return k
    return f
def passo_b(P,b,c,colpi,v=1.):                  # basso: (sedicesimo, durata, semitoni)
    r=su(acc(c)[0],28)
    for u,d,o in colpi:bas(P,b,u,d,r+o,v)
def polka():
    P=Pezzo("Polka",160,4,4,56);P.auto=[(32,40,-2.4),(40,48,.5),(48,56,.9)];P.forma={}
    A=[[(76,1),(74,1),(72,1),(71,1),(69,2),(72,2)],[(76,1),(77,1),(76,1),(74,1),(72,2),(69,2)],[(71,1),(72,1),(74,1),(71,1),(68,2),(71,2)],[(74,1),(76,1),(74,1),(72,1),(71,4)],[(77,1),(76,1),(77,1),(79,1),(81,2),(77,2)],[(76,1),(75,1),(76,1),(77,1),(76,2),(72,2)],[(74,1),(72,1),(71,1),(69,1),(68,1),(71,1),(74,1),(76,1)],[(72,2),(69,1),(71,1),(69,4)]]
    B=[[(79,3),(76,1),(79,2),(84,2)],[(83,3),(81,1),(79,4)],[(77,3),(76,1),(74,2),(79,2)],[(76,6),(72,2)],[(81,3),(79,1),(77,2),(81,2)],[(79,3),(77,1),(76,4)],[(74,2),(77,2),(76,2),(74,2)],[(76,2),(74,2),(71,2),(68,2)]]
    Q=[[(72,4),(77,4)],[(79,3),(77,1),(74,4)],[(76,8)],[(72,3),(74,1),(76,4)],[(77,4),(81,4)],[(83,3),(81,1),(79,4)],[(80,4),(76,4)],[(80,8)]]
    cA=["Am","Am","E","E","Dm","Am","E","Am"];cB=["C","G","G","C","F","C","G","E"];cQ=["F","G","Am","Am","F","G","E","E"]
    S1="k:x...x...x...x...;s:..x...x...x...x.;h:x.x.x.x.x.x.x.x.";S2="k:x...x...x...x.x.;s:..x...x...x.x.xx;h:x.x.x.x.x.x.x...;o:..............x.";S3="k:x.x...x.x.x...x.;s:....X.......X...;r:x.x.x.x.x.x.x.x.;j:..x...x...x...x."
    def zum(b,c,duro=True):                      # zum-pa: basso sul battere, chitarra stoppata in levare
        P.forma[b]=[c];r=su(acc(c)[0],40);passo_b(P,b,c,((0,1.8,0),(4,1.8,7),(8,1.8,0),(12,1.8,7 if b%2 else 5)))
        for u in(2,6,10,14):chit(P,b,u,1.3,(r,r+7,r+12),not duro)
    def largo(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],40)
        for u,d in((0,6),(6,6),(12,4)):chit(P,b,u,d*.96,(r,r+7,r+12,r+19))
        passo_b(P,b,c,[(u,1.8,12 if u%8==6 else 0) for u in range(0,16,2)])
    for i in range(4):
        b=i-4;zum(b,"Am",i>1);P.drum(b,["k:x...x...x...x...;c:x","k:x...x...x...x...;h:x.x.x.x.x.x.x.x.",S1,"k:x...x...x.x.x...;s:x.x.x.x.xxxxXXXX;y:............X..."][i])
    mel(P,-2,[A[0],A[7]],2,sfisa(P,.8,-12))
    fi=sfisa(P);fa=sfisa(P,.95,0,armon(P));ma=smando(P,.9);ot=sott(P,.85,-12)
    def sez(b0,note,ac,modo,dr,strum):
        for i in range(8):
            modo(b0+i,ac[i]);P.drum(b0+i,dr[i%len(dr)])
            if i%4==0:P.drum(b0+i,"c:x")
        P.drum(b0+7,"t:........x.x.....;m:............x...;f:..............xx")
        for q in strum:mel(P,b0,note,2,q)
    sez(0,A,cA,zum,[S1,S2],[fi]);sez(8,A,cA,zum,[S1,S2],[fa,ma]);sez(16,B,cB,largo,[S3],[ot,fi]);sez(24,A,cA,zum,[S1,S2],[fa,ma,sott(P,.55,-12)])
    for i in range(8):
        b=32+i;c=cQ[i];P.forma[b]=[c];passo_b(P,b,c,((0,3,0),(6,1.8,7),(8,3,12),(14,1.8,7)),.95)
        for u in(2,6,10,14):org(P,b,u,1.1,tri(c,55),.42)
        P.drum(b,"k:x.....x.x.......;p:....x.......x...;j:x.x.x.x.x.x.x.x.",v=.85)
    mel(P,32,Q,2,smando(P,1.1));mel(P,36,Q[4:],2,sfisa(P,.6,-12));P.drum(39,"s:........xxxxXXXX;y:............X...");soffio(P,38,2)
    pp=[(0,3,0),(3,3,0),(6,2,3),(8,2,0),(10,1,0),(11,1,6),(12,2,5),(14,2,3)]
    for i in range(8):                           # riff pesante, gli ottoni rispondono
        b=40+i;P.forma[b]=["Am"];r=45
        for u,d,o in pp:chit(P,b,u,d*.92,(r+o,r+o+7,r+o+12));bas(P,b,u,d*.9,33+o)
        P.drum(b,"k:x..x..x.x..x....;s:....X.......X...;h:x.x.x.x.x.x.x.x.")
        if i%2:stab(P,b,8,1.4,(64,69,72,76),.8);stab(P,b,11,1.2,(64,69,72,76),.8);stab(P,b,14,1.8,(65,69,74,77),.95)
        if i%4==0:P.drum(b,"c:x;y:........X.......")
    mel(P,44,[A[0],A[1],A[0],A[6]],2,fi);sez(48,B,cB,largo,[S3],[ot,fa,ma,slead(P,.75)])
    return P
def tango():
    P=Pezzo("Tango",126,4,4,40);P.auto=[(16,24,-2.),(32,40,.9)];P.forma={}
    A=[[(74,3),(73,1),(74,2),(79,2)],[(82,3),(81,1),(79,4)],[(78,3),(79,1),(81,2),(84,2)],[(81,2),(78,2),(74,4)],[(75,3),(79,1),(84,2),(82,2)],[(82,1),(81,1),(79,2),(74,4)],[(72,1),(74,1),(75,1),(78,1),(81,2),(78,2)],[(79,4),(67,1),(70,1),(74,1),(79,1)]]
    B=[[(82,4),(77,2),(82,2)],[(81,3),(79,1),(77,4)],[(79,3),(82,1),(86,2),(82,2)],[(81,4),(78,4)],[(87,3),(86,1),(84,2),(79,2)],[(86,3),(84,1),(82,4)],[(84,2),(81,2),(78,2),(81,2)],[(74,2),(78,2),(81,2),(84,2)]]
    cA=["Gm","Gm","D","D","Cm","Gm","D","Gm"];cB=["Bb","F","Gm","D","Eb","Bb","D","D"]
    T1="k:x.....x.x.....x.;s:......o.....X...;h:x.x.x.x.x.x.x.x.;j:....x.......x...";T2="k:x.....x.x...x...;s:......o...o.X.xx;h:x.x.x.x.x.x.x.x.";TB="k:x...x...x...x...;s:....X.......X.xx;r:x.x.x.x.x.x.x.x."
    def aba(b,c,duro=True):                      # habanera: lungo, corto in levare, due colpi
        P.forma[b]=[c];r=su(acc(c)[0],38);passo_b(P,b,c,((0,5,0),(6,1.8,7),(8,3.6,0),(12,3.6,7)))
        for u,d,m in((0,5.6,0),(6,1.6,0),(8,3.4,0),(12,1.4,1),(14,1.4,1)):chit(P,b,u,d*.94,(r,r+7,r+12) if duro else (r,r+7),bool(m) or not duro)
    def largo(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],38)
        for u,d in((0,8),(8,8)):chit(P,b,u,d*.97,(r,r+7,r+12,r+19))
        passo_b(P,b,c,[(u,1.8,0 if u%8<6 else 7) for u in range(0,16,2)])
    for i in range(4):
        b=i-4;aba(b,"Gm" if i<3 else "D",i>1);P.drum(b,["c:x;k:x.....x.x...x...","k:x.....x.x...x...;p:....x.......x...",T1,"k:x...x...x...x...;s:x...x.x.xxxxXXXX"][i])
    for u in(8,11,14):stab(P,-1,u,1.5,(62,66,69,74),.85)
    fi=sfisa(P,1.05);fa=sfisa(P,.95,0,armon(P));ma=smando(P,.85);ot=sott(P,.85,-12)
    def sez(b0,note,ac,modo,dr,strum,duro=True):
        for i in range(8):
            modo(b0+i,ac[i]);P.drum(b0+i,dr[i%len(dr)])
            if i%4==0:P.drum(b0+i,"c:x")
            if modo is aba and i%2:stab(P,b0+i,12,1.1,tri(ac[i],57),.7);stab(P,b0+i,14,1.4,tri(ac[i],57),.8)
        P.drum(b0+7,"t:........x.......;m:..........x.x...;f:..............xx")
        for q in strum:mel(P,b0,note,2,q)
    sez(0,A,cA,aba,[T1,T2],[fi]);sez(8,B,cB,largo,[TB],[ot,sfisa(P,.7)])
    for i in range(8):                           # pausa: mandolino in tremolo sopra all'organo, tacchi e nacchere
        b=16+i;c=cA[i];P.forma[b]=[c];passo_b(P,b,c,((0,5,0),(6,1.6,7),(8,3.4,12),(12,3.4,7)),.9);org(P,b,0,15,tri(c,55),.36)
        P.drum(b,"k:x.....x.x...x...;p:......x.....x...;j:x..xx.x.x..xx.x.",v=.85)
    mel(P,16,A,2,smando(P,1.15));mel(P,20,A[4:],2,sfisa(P,.55,-12));P.drum(23,"s:........xxxxXXXX;y:............X...");soffio(P,22,2)
    sez(24,A,cA,aba,[T1,T2],[fa,ma,sott(P,.5,-12)]);sez(32,B,cB,largo,[TB],[ot,fa,ma,slead(P,.75)])
    return P
def passegiada():
    P=Pezzo("Festa",104,4,2,40);P.auto=[(16,24,-1.6),(32,40,.6)];P.forma={}     # chitarra pulita, come la Festa
    A=[[(74,2),(79,1),(78,1),(79,2),(83,2)],[(83,3),(81,1),(79,4)],[(76,2),(81,1),(80,1),(81,2),(84,2)],[(84,3),(83,1),(81,4)],[(83,2),(86,2),(83,1),(81,1),(79,2)],[(76,3),(78,1),(79,4)],[(76,1),(79,1),(84,2),(83,1),(81,1),(79,1),(76,1)],[(78,2),(81,2),(74,4)]]
    A2=A[:7]+[[(81,1),(83,1),(81,1),(78,1),(74,4)]]
    B=[[(79,4),(84,4)],[(81,3),(79,1),(78,4)],[(78,2),(83,2),(86,2),(83,2)],[(79,6),(76,2)],[(84,3),(83,1),(81,2),(76,2)],[(78,2),(81,2),(84,2),(81,2)],[(83,3),(81,1),(79,4)],[(78,2),(76,2),(74,4)]]
    cA=["G","Em","Am","D","G","Em","C","D"];cB=["C","D","Bm","Em","Am","D","G","D"]
    S1="k:x.....x.x.......;s:....o.......x...;h:x.x.x.x.x.x.x.x.;j:..x...x...x...x.";S2="k:x.....x.x.....x.;s:....o.......x..o;h:x.x.x.x.x.x.x.x.;o:..............o."
    def base(b,c,v=1.):
        P.forma[b]=[c];passo_b(P,b,c,((0,5.2,0),(6,1.6,7),(8,3.4,12 if su(acc(c)[0],28)<34 else 0),(12,1.8,7),(14,1.8,4 if not c.endswith("m") else 3)),.95*v);n=tri(c,55)
        for u in(2,4,7,10,12,15):chit(P,b,u,1.1,n,False,.55*v)
        org(P,b,0,14,tri(c,52),.26*v)
    for i in range(2):base(i-2,["G","D"][i],.8);P.drum(i-2,"j:x.x.x.x.x.x.x.x.;p:....x.......x..." if i==0 else S1)
    mel(P,-2,[[(67,2),(71,2),(74,4)],[(69,1),(71,1),(72,1),(73,1),(74,4)]],2,smando(P,.9))
    def sez(b0,note,ac,strum,v=1.):
        for i in range(8):base(b0+i,ac[i],v);P.drum(b0+i,S1 if i%2==0 else S2,v=.85*v)
        P.drum(b0+7,"s:..........o.xxxx",v=.8)
        for q in strum:mel(P,b0,note,2,q)
    fi=sfisa(P,.85);ma=smando(P,1.)
    sez(0,A,cA,[ma]);sez(8,A2,cA,[fi]);sez(16,B,cB,[sott(P,.5,-12,[],.8),smando(P,.6)],.9);sez(24,A,cA,[sfisa(P,.8,0,armon(P)),smando(P,.7)]);sez(32,B[:6]+[A2[7],[(79,6),(0,2)]],cB[:6]+["G","G"],[fi,ma,sott(P,.4,-12,[],.8)])
    P.drum(0,"c:-");P.drum(32,"c:o")
    return P
def valzer():
    P=Pezzo("Festa",186,3,4,64);P.auto=[(32,48,-1.8),(48,64,.8)];P.forma={}
    A=[[(78,2),(81,2),(86,2)],[(85,1),(86,1),(85,1),(83,1),(81,2)],[(76,2),(79,2),(85,2)],[(83,4),(81,2)],[(76,2),(79,2),(81,2)],[(79,1),(81,1),(79,1),(78,1),(76,2)],[(78,6)],[(81,4),(80,1),(81,1)],[(78,2),(81,2),(86,2)],[(90,4),(86,2)],[(83,2),(86,2),(91,2)],[(90,1),(91,1),(90,1),(88,1),(86,2)],[(83,2),(86,2),(83,2)],[(86,2),(81,2),(78,2)],[(76,2),(79,1),(81,1),(85,2)],[(86,6)]]
    B=[[(83,4),(79,2)],[(83,2),(86,2),(83,2)],[(81,4),(78,2)],[(81,6)],[(79,4),(76,2)],[(79,2),(81,2),(79,2)],[(78,6)],[(74,2),(78,2),(81,2)],[(83,4),(79,2)],[(83,2),(86,2),(91,2)],[(90,4),(86,2)],[(81,6)],[(85,2),(81,2),(79,2)],[(76,2),(79,2),(85,2)],[(86,6)],[(86,2),(0,4)]]
    cA="D D A A A A D D D D G G G D A D".split();cB="G G D D A A D D G G D D A A D D".split()
    W1="k:x...........;s:....x...x...;h:x...x...x...;j:....x...x...";W2="k:x.........x.;s:....x...x.x.;h:x...x...x...;j:....x...x..."
    def base(b,c,v=1.):
        P.forma[b]=[c];passo_b(P,b,c,((0,3.4,0 if b%2==0 else (7 if su(acc(c)[0],28)<33 else -5)),),v);n=tri(c,55)
        for u in(4,8):
            chit(P,b,u,1.4,n,False,.75*v);org(P,b,u,1.4,n,.4*v)
            for m in n:P.metti("fi",b,u,fisa(m+12,P.sixt*1.4,.2*v,m+u),1,.3)
    for i,c in enumerate(["A","A","A","A"]):base(i-4,c);P.drum(i-4,["c:x;s:x.x.x.x.x.x.","s:x...x...x...",W1,"s:x.x.x.xxXXXX;y:........X..."][i])
    mel(P,-4,[[(69,2),(73,2),(76,2)],[(79,4),(76,2)],[(73,2),(76,2),(79,2)],[(81,1),(83,1),(85,1),(86,1),(88,1),(85,1)]],2,sott(P,.85,0,[-12]))
    def arm(b,u,m):
        r,q=acc(P.forma[b][0]);k=m-3
        while (k-r)%12 not in q:k-=1
        return k
    def sez(b0,note,ac,strum,v=1.):
        for i in range(16):
            base(b0+i,ac[i],v);P.drum(b0+i,W1 if i%4<3 else W2)
            if i%8==0:P.drum(b0+i,"c:x")
        P.drum(b0+15,"s:....x.x.xxXX;t:x")
        for q in strum:mel(P,b0,note,2,q)
    fi=sfisa(P,1.,0,arm);ot=sott(P,.8,-12);sez(0,A,cA,[sott(P,.85,-12,[12]),sfisa(P,.5)]);sez(16,A,cA,[fi,smando(P,.85)])
    sez(32,B,cB,[smando(P,1.1),sfisa(P,.6,-12)],.85);sez(48,B,cB,[fi,ot,smando(P,.8)])
    for b in(48,56):P.drum(b,"y:X.......x...")
    return P
def marcia():
    P=Pezzo("Festa",126,4,2,40);P.auto=[(16,24,-2.),(32,40,.9)];P.forma={}
    A=[[(70,2),(74,1),(77,1),(82,4)],[(81,1),(82,1),(81,1),(79,1),(77,4)],[(79,2),(82,1),(84,1),(87,4)],[(86,3),(84,1),(82,4)],[(84,2),(81,1),(77,1),(84,2),(81,2)],[(82,3),(84,1),(86,4)],[(84,1),(82,1),(81,1),(79,1),(77,2),(81,2)],[(82,6),(0,2)]]
    B=[[(82,4),(79,4)],[(81,3),(79,1),(77,4)],[(79,3),(82,1),(87,4)],[(86,4),(82,4)],[(84,3),(82,1),(79,4)],[(81,3),(82,1),(84,4)],[(86,2),(84,2),(82,2),(79,2)],[(81,2),(84,2),(81,2),(77,2)]]
    cA=["Bb","F","Eb","Bb","F","Bb","F","Bb"];cB=["Gm","Dm","Eb","Bb","Cm","F","Bb","F"]
    M1="k:x.......x.......;s:....x..xx.x.x.xx;h:..x...x...x...x.;j:....x.......x...";M2="k:x...x...x...x...;s:x.xxx.x.x.xxx.xx;j:....x.......x..."
    def base(b,c,v=1.):
        P.forma[b]=[c];r=su(acc(c)[0],28);n=tri(c,55);passo_b(P,b,c,((0,3,0),(4,3,7 if r<34 else -5),(8,3,0),(12,3,7 if r<34 else -5)),v)
        for u in(2,6,10,14):chit(P,b,u,1.2,n,False,.6*v);org(P,b,u,1.2,n,.36*v)
    d=(65,70,74,77)
    for i in range(2):P.forma[i-2]=["Bb"];bas(P,i-2,0,14,34)
    for u,l in((0,2),(3,1),(4,3),(8,7)):stab(P,-2,u,l,d)
    P.drum(-2,"c:x;k:x..xx...x.......;s:x..xx...x.xxxxxx");P.drum(-1,"s:x.xxx.xxx.xxXXXX;k:x...x...x...x...;y:............X...");mel(P,-1,[[(65,1),(67,1),(69,1),(70,1),(72,1),(74,1),(75,1),(69,1)]],2,sott(P,.9,0,[-12]))
    def sez(b0,note,ac,strum,v=1.,dr=(M1,M2)):
        for i in range(8):
            base(b0+i,ac[i],v);P.drum(b0+i,dr[i%2],v=v)
            if i%4==0:P.drum(b0+i,"c:x;n:x")
        P.drum(b0+7,"s:........xxxxXXXX;t:....x.x")
        for q in strum:mel(P,b0,note,2,q)
    a=armon(P)
    def ott(b,u,dd,m):sott(P,.9,0,[a(b,u,m)-m,-12],1.1)(b,u,dd,m)
    sez(0,A,cA,[ott]);sez(8,A,cA,[ott,sfisa(P,.7),smando(P,.7)]);sez(16,B,cB,[sfisa(P,1.,0,a),smando(P,.7)],.85);sez(24,B,cB,[ott,sfisa(P,.6)]);sez(32,A,cA,[ott,sfisa(P,.8,0,a),smando(P,.8)])
    for b in(32,36):P.drum(b,"y:X.......x.......")
    return P
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=dict(polka=polka,tango=tango,passegiada=passegiada,valzer=valzer,marcia=marcia)[q]();print(q,"suonato in",round(time.time()-t),"s, dura",round(P.dur,1),flush=True);missa(P,"/home/claude/suono/mus_"+q,-13.5);print("fatto",round(time.time()-t),flush=True)
