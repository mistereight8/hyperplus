# Quattro brani da arena: Surf de Jeso, Note sul Sile, Disco Neon, Lanterne
import sys,time
from pezzi2 import *
def monta(P,sez,cassa=True):                     # sez: (battuta, note, accordi, base, batteria, [strumenti], volume)
    for b0,note,ac,modo,dr,strum,v in sez:
        for i in range(len(ac)):
            modo(b0+i,ac[i]);P.drum(b0+i,dr[i%len(dr)],v=v)
            if i%4==0:P.drum(b0+i,"c:x" if v>.9 else "c:o")
        P.drum(b0+len(ac)-1,"t:........x.......;m:..........x.x...;f:..............xx",v=v)
        for q in strum:mel(P,b0,note,2,q)
def surf():
    P=Pezzo("Surf",168,4,4,56);P.auto=[(24,32,-1.8),(48,56,.9)];P.forma={}
    A=[[(76,1),(76,1),(79,1),(76,1),(74,1),(76,1),(71,2)],[(76,1),(76,1),(79,1),(81,1),(83,4)],[(81,1),(81,1),(79,1),(76,1),(74,1),(76,1),(79,2)],[(76,6),(71,1),(74,1)],[(76,1),(76,1),(79,1),(76,1),(74,1),(76,1),(71,2)],[(72,1),(74,1),(76,1),(79,1),(84,4)],[(83,1),(81,1),(79,1),(78,1),(75,1),(78,1),(71,2)],[(76,8)]]
    B=[[(83,3),(81,1),(79,4)],[(78,3),(79,1),(81,4)],[(83,2),(86,2),(83,2),(79,2)],[(76,8)],[(84,3),(83,1),(81,4)],[(83,3),(81,1),(79,4)],[(78,2),(79,2),(81,2),(78,2)],[(75,4),(78,2),(83,2)]]
    cA=["Em","Em","Am","Em","Em","C","B","Em"];cB=["G","D","G","Em","Am","Em","D","B"]
    S1="k:x..x..x.x..x..x.;s:....X..x....X...;r:x.x.x.x.x.x.x.x.";S2="k:x..x..x.x..x....;s:....X..x....X.xx;r:x.x.x.x.x.x.x.x.";T1="k:x...x...x...x...;t:x.xxx.xxx.xxx.xx;s:....X.......X...";H="k:x.....x.x.......;p:....x.......x...;h:x.x.x.x.x.x.x.x.;j:..x...x...x...x."
    def riff(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],40);t=acc(c)[1][1]
        for u,o in zip(range(0,16,2),(0,0,t,0,7,0,t,0)):chit(P,b,u,1.5,(r+o,r+o+12),False,.9);bas(P,b,u,1.7,r-12+o if r-12+o>=28 else r+o,.95)
    def largo(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],40)
        for u in(0,3,6,8,11,14):chit(P,b,u,2.2,(r,r+7,r+12,r+19),False,.85)
        passo_b(P,b,c,[(u,1.8,(0,0,7,12)[u//2%4]) for u in range(0,16,2)])
    def vuoto(b,c):P.forma[b]=[c];passo_b(P,b,c,((0,3.6,0),(6,1.6,7),(8,3.6,12),(14,1.6,7)),.95);org(P,b,0,14,tri(c,55),.3)
    for i in range(4):riff(i-4,"Em");P.drum(i-4,["c:x;"+T1,T1,S1,"k:x...x...x...x...;s:x.x.x.x.xxxxXXXX;y:............X..."][i])
    tr=smando(P,1.05);fi=sfisa(P,.9);fa=sfisa(P,.85,0,armon(P));gl=slead(P,.95);ot=sott(P,.8,-12)
    monta(P,[(0,A,cA,riff,[S1,S2],[tr],1),(8,A,cA,riff,[S1,S2],[gl,smando(P,.6)],1),(16,B,cB,largo,[S1,S2],[ot,fi],1),(24,A,cA,vuoto,[H],[smando(P,1.15)],.85),(32,A,cA,riff,[T1],[gl,sott(P,.5,-12)],1),(40,B,cB,largo,[S1,S2],[ot,fa],1),(48,B,cB,largo,[S1,S2],[ot,fa,gl,smando(P,.7)],1)])
    P.drum(31,"s:........xxxxXXXX;y:............X...");soffio(P,30,2);return P
def notte():
    P=Pezzo("Notte",132,4,4,48);P.auto=[(16,24,-1.4),(32,48,.7)];P.forma={}
    A=[[(72,4),(75,3),(74,1)],[(72,2),(71,2),(67,4)],[(68,3),(70,1),(72,2),(75,2)],[(74,6),(71,2)],[(72,4),(79,3),(77,1)],[(75,2),(74,2),(72,4)],[(77,2),(75,2),(74,2),(71,2)],[(72,8)]]
    B=[[(80,3),(79,1),(77,2),(75,2)],[(79,3),(77,1),(75,4)],[(77,3),(75,1),(74,2),(77,2)],[(75,2),(74,2),(72,4)],[(84,3),(82,1),(80,4)],[(79,2),(80,2),(82,2),(79,2)],[(80,2),(77,2),(74,2),(77,2)],[(79,4),(83,4)]]
    cA=["Cm","G","Ab","G","Cm","Cm","G","Cm"];cB=["Ab","Eb","Bb","Cm","Ab","Eb","Bb","G"]
    N1="k:x..x....x.x.....;s:........X.......;h:x.x.x.x.x.x.x.x.;j:....x.......x...";N2="k:x..x....x.x..x..;s:........X.....xx;h:x.x.x.x.x.x.x.x.;o:......x.........";V="k:x.......x.......;j:x.x.x.x.x.x.x.x.;p:............x...";D="k:x...x...x...x...;s:....X.......X...;r:x.x.x.x.x.x.x.x."
    def scura(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36)
        for u,d,o in((0,2.6,0),(3,2.6,0),(6,1.8,12),(8,3.6,0),(12,1.8,7),(14,1.8,acc(c)[1][1])):chit(P,b,u,d*.92,(r+o,r+o+7),u in(3,12,14),.95)
        passo_b(P,b,c,((0,2.7,0),(3,2.7,0),(6,1.8,12),(8,3.6,0),(12,1.8,7),(14,1.8,0)));org(P,b,0,15.4,tri(c,55),.34)
    def larga(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36);chit(P,b,0,7.6,(r,r+7,r+12,r+19));chit(P,b,8,7.6,(r,r+7,r+12,r+19));passo_b(P,b,c,[(u,1.8,0 if u%8<6 else 7) for u in range(0,16,2)]);org(P,b,0,15.4,tri(c,55),.3)
    def sola(b,c):
        P.forma[b]=[c];passo_b(P,b,c,((0,7,0),(8,7,7)),.8);n=tri(c,67);n=n+[n[0]+12]
        for j in range(8):P.metti("ma",b,j*2,mando(n[(0,1,2,3,2,1,2,1)[j]],.3,.7,j+b),1,.4)
        org(P,b,0,15.4,tri(c,52),.4)
    for i in range(4):sola(i-4,["Cm","Cm","Ab","G"][i]);P.drum(i-4,["c:o;"+V,V,V,"k:x...x...x.x.x.x.;s:o.o.o.x.x.xxXXXX"][i])
    fi=sfisa(P,.95);ot=sott(P,.85,-12);gl=slead(P,.75)
    monta(P,[(0,A,cA,scura,[N1,N2],[ot],1),(8,A,cA,scura,[N1,N2],[ot,sfisa(P,.75,0,armon(P))],1),(16,A,cA,sola,[V],[sfisa(P,.8,-12)],.8),(24,B,cB,larga,[N1,N2],[fi,ot],1),(32,A,cA,scura,[D],[ot,gl,smando(P,.7)],1),(40,B,cB,larga,[D],[sfisa(P,.9,0,armon(P)),ot,gl],1)])
    P.drum(23,"s:........xxxxXXXX;y:............X...");soffio(P,22,2);return P
def disco():
    P=Pezzo("Festa",126,4,4,40);P.auto=[(16,24,-2.),(32,40,.8)];P.forma={}
    A=[[(77,1),(0,1),(77,1),(80,1),(0,1),(77,1),(75,1),(77,1)],[(84,2),(82,1),(80,1),(77,4)],[(80,1),(0,1),(80,1),(84,1),(0,1),(80,1),(79,1),(80,1)],[(87,2),(84,1),(82,1),(79,4)],[(82,1),(0,1),(82,1),(85,1),(0,1),(82,1),(80,1),(82,1)],[(84,2),(82,1),(80,1),(77,4)],[(79,1),(80,1),(82,1),(84,1),(85,1),(84,1),(82,1),(79,1)],[(77,2),(72,1),(75,1),(77,4)]]
    B=[[(85,3),(84,1),(80,4)],[(84,3),(82,1),(79,4)],[(80,2),(82,2),(84,2),(87,2)],[(84,6),(80,2)],[(85,3),(84,1),(82,4)],[(84,2),(80,2),(77,4)],[(82,2),(84,2),(85,2),(82,2)],[(84,4),(76,4)]]
    cA=["Fm","Fm","Ab","Eb","Bbm","Fm","Eb","Fm"];cB=["Db","Eb","Ab","Fm","Bbm","Fm","Bbm","C"]
    F1="k:x...x...x...x...;p:....x.......x...;o:..x...x...x...x.;h:x..xx..xx..xx..x";F2="k:x...x...x...x...;s:....X.......X..x;o:..x...x...x...x.;j:x.x.x.x.x.x.x.x.";V="k:x...x...x...x...;h:x.x.x.x.x.x.x.x."
    def base(b,c,v=1.):
        P.forma[b]=[c];passo_b(P,b,c,[(u,.95 if u%4 else 1.6,12 if u%4==2 else 0) for u in(0,2,3,4,6,7,8,10,11,12,14,15)],.95*v);n=tri(c,60)
        for u in(3,6,11,14):org(P,b,u,1.2,n+[n[0]+12],.5*v)
        for u in(2,5,7,10,13,15):chit(P,b,u,.7,tri(c,64),True,.55*v)
    def aperta(b,c):base(b,c);org(P,b,0,15,tri(c,53),.28)
    def cala(b,c):P.forma[b]=[c];passo_b(P,b,c,((0,3,0),(6,1.6,12),(8,3,0),(14,1.6,7)),.85);org(P,b,0,15,tri(c,55),.42)
    for i in range(4):base(i-4,"Fm" if i<3 else "C",.5+.15*i);P.drum(i-4,["c:x;k:x...x...x...x...","k:x...x...x...x...;o:..x...x...x...x.",F1,"k:x...x...x.x.x.x.;s:x.x.x.x.xxxxXXXX;y:............X..."][i])
    gl=slead(P,1.05);fi=sfisa(P,.9);ot=sott(P,.8,-12)
    monta(P,[(0,A,cA,base,[F1],[gl],1),(8,A,cA,base,[F1,F2],[gl,fi],1),(16,A,cA,cala,[V],[smando(P,1.1)],.85),(24,B,cB,aperta,[F2],[ot,sfisa(P,.8,0,armon(P))],1),(32,A,cA,base,[F2],[gl,fi,sott(P,.6,-12)],1)])
    P.drum(23,"s:x...x.x.xxxxXXXX;y:............X...");soffio(P,20,4);return P
def lanterne():
    P=Pezzo("Lanterne",138,4,4,48);P.auto=[(16,24,-1.8),(40,48,.9)];P.forma={}
    A=[[(81,2),(79,1),(76,1),(74,2),(76,2)],[(79,1),(81,1),(84,2),(81,4)],[(76,2),(74,1),(72,1),(69,2),(72,2)],[(74,1),(76,1),(79,2),(76,4)],[(81,1),(84,1),(86,2),(84,1),(81,1),(79,2)],[(76,1),(79,1),(81,2),(79,1),(76,1),(74,2)],[(72,1),(74,1),(76,1),(79,1),(76,1),(74,1),(72,1),(74,1)],[(69,8)]]
    B=[[(84,4),(81,4)],[(79,3),(81,1),(76,4)],[(77,2),(81,2),(84,2),(81,2)],[(79,8)],[(88,3),(86,1),(84,4)],[(86,3),(84,1),(81,4)],[(79,2),(81,2),(84,2),(86,2)],[(81,4),(76,4)]]
    cA=["Am","Am","Am","Em","Am","C","G","Am"];cB=["Am","C","F","G","C","Dm","C","Am"]
    L1="k:x.....x...x.....;s:....X.......X...;n:x.......;t:..x...x...x...x.;h:x.x.x.x.x.x.x.x.";L2="k:x.....x...x...x.;s:....X.......X.xx;t:..x...x...x.....;h:x.x.x.x.x.x.x.x.";V="k:x.......x.......;t:....x..x....x.x.;j:x.x.x.x.x.x.x.x."
    def pent(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],40)
        for u,d,o in((0,2.8,0),(3,.8,0),(4,1.8,7),(6,1.8,12),(8,2.8,0),(11,.8,0),(12,1.8,7),(14,1.8,10 if c.endswith("m") else 9)):chit(P,b,u,d*.9,(r+o,r+o+7) if u%8==0 else (r+o,r+o+12),u in(3,11),.9);bas(P,b,u,d*.9,su((r+o)%12,28),.95)
    def largo(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],40)
        for u,d in((0,6),(6,2),(8,8)):chit(P,b,u,d*.97,(r,r+7,r+12,r+19))
        passo_b(P,b,c,[(u,1.8,0 if u%8<6 else 7) for u in range(0,16,2)])
    def corde(b,c):
        P.forma[b]=[c];passo_b(P,b,c,((0,7,0),(8,7,7)),.8);n=[m for m in(69,72,74,76,79,81)]
        for j in range(8):P.metti("ma",b,j*2+1,mando(n[(0,2,3,5,4,3,2,1)[j]],.25,.6,j+b),1,.45)
        org(P,b,0,15,tri(c,52),.26)
    for i in range(4):(corde if i<2 else pent)(i-4,"Am");P.drum(i-4,["n:x;"+V,V,"c:x;"+L1,"k:x...x...x...x...;t:x.x.x.x.xxxx....;f:............xxxx;y:............X..."][i])
    mel(P,-4,[[(81,2),(79,2),(76,4)],[(74,2),(72,2),(69,4)]],2,smando(P,1.))
    ma=smando(P,1.05);ot=sott(P,.8,-12);fi=sfisa(P,.8);gl=slead(P,.8)
    monta(P,[(0,A,cA,pent,[L1,L2],[ma],1),(8,A,cA,pent,[L1,L2],[ma,ot],1),(16,A,cA,corde,[V],[smando(P,1.15)],.85),(24,B,cB,largo,[L1,L2],[ot,fi],1),(32,A,cA,pent,[L1,L2],[gl,smando(P,.7)],1),(40,B,cB,largo,[L1,L2],[ot,sfisa(P,.75,12),ma],1)])
    P.drum(23,"s:........xxxxXXXX;y:............X...");soffio(P,22,2);return P
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=dict(surf=surf,notte=notte,disco=disco,lanterne=lanterne)[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
