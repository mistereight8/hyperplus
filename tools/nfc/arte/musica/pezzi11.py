# Altri tre per la sfida degli Dei, tutti nostri. "NoteNera" e "CieoRoto": post rock scuro, che parte piano e diventa un muro.
# "Guera": la guerra vista da sotto, tamburi in marcia, sirene, cori che urlano, violini che raschiano.
import sys,time
from pezzi10 import *
import pezzi4 as _p4
puli,tremolo,arpa,pad=_p4.puli,_p4.tremolo,_p4.arpa,_p4.pad
def buio(P):P.sala=(4.,6200,11);P.man={"gl":.5,"pu":.6,"g":.16,"dr":.18,"or":.45,"la":.45,"vb":.6,"vo":.6,"su":.1,"fx":.5};P.rif={"gl":-17.2,"pu":-18.5,"g":-17.8,"or":-22,"la":-18.5,"vb":-21,"vo":-18.5,"su":-20.5,"fx":-25,"dr":-13.8};P.forma={}
def svi(P,v=1.,ott=0,pan=.15):
    def f(b,u,d,m):viola(P,b,u,d*.98,m+ott,v,pan)
    return f
def notenera():
    P=Pezzo("NoteNera",116,4,4,48);P.tagli=(16,);buio(P);P.auto=[(0,8,-3.4),(8,16,-1.6),(24,32,-5.),(40,48,1.6)]
    V=[[(62,8)],[(65,4),(64,4)],[(62,6),(58,2)],[(57,8)],[(62,4),(67,4)],[(65,6),(64,2)],[(62,4),(61,4)],[(62,8)]]
    W=[[(74,8)],[(77,4),(76,4)],[(74,4),(82,4)],[(81,8)],[(82,4),(79,4)],[(81,6),(77,2)],[(76,4),(73,4)],[(74,8)]]
    cV=["Dm","Dm","Bb","A","Gm","Dm","A","Dm"];cW=["Dm","F","Bb","F","Gm","Dm","A","Dm"]
    D1="k:x.....x.x.......;s:........X.......;r:x...x...x...x...";D2="k:x.....x.x...x.x.;s:........X.....x.;r:x...x.x.x...x.x.;f:x..............."
    M1="k:X.....x.X...x.x.;s:....X.......X...;o:x...x...x...x...;f:X.......x.......";M2="k:X..x..x.X..x..x.;s:....X.......X.xx;o:x...x...x...x...";Q="f:X.......x.......";T="f:x..x..x.x..x..x.;k:x.......x.......;m:......x.......xx"
    def goccia(b,c):P.forma[b]=[c];arpa(P,b,c,1.,62,(0,2,3,2,4,2,3,2));passo_b(P,b,c,((0,15,0),),.7);pad(P,b,c,.4)
    def passi(b,c):P.forma[b]=[c];arpa(P,b,c,.9,62,(0,2,3,2,4,2,3,2));passo_b(P,b,c,((0,5.6,0),(6,1.8,0),(8,7.4,0)),.9);pad(P,b,c,.45)
    def nero_(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36)
        for u,d in((0,5.7),(6,1.8),(8,3.8),(12,3.8)):chit(P,b,u,d,(r,r+7,r+12),False,1 if u%8==0 else .85)
        passo_b(P,b,c,[(u,1.9,0) for u in range(0,16,2)]);arpa(P,b,c,.5,74);pad(P,b,c,.5);coro(P,b,0,15.2,tri(c,57),"o",.6)
    def fine(b,c):nero_(b,c);corsa4(P,b,c,.5,69)
    for i in range(4):(goccia if i<3 else passi)(i-4,["Dm","Dm","Bb","A"][i]);P.drum(i-4,["c:o;f:X...............",Q,Q,"f:x...x...x.x.xxxx;s:........x.x.XXXX"][i])
    campana(P,-4,0,38,.9);campana(P,-2,0,38,.7);tremito(P,-4,2.4,.8);soffio(P,-1,1,.8)
    monta(P,[(0,V,cV,passi,[D1,D2],[svi(P,1.),tremolo(P,.4,12)],.92),(8,V,cV,passi,[D2],[svi(P,1.),tremolo(P,.75,12),scoro(P,"o",.6,-12,(0,))],.97),(16,W,cW,nero_,[M1,M2],[tremolo(P,1.),svi(P,.7,-12)],1),(24,V,cV,goccia,[Q,T],[svi(P,1.1,0),scoro(P,"o",.7,0,(0,-12))],.85),(32,W,cW,nero_,[M1,M2],[tremolo(P,1.),scoro(P,"a",.7,-12,(0,))],1),(40,W,cW,fine,[M2,M1],[tremolo(P,.95),tremolo(P,.6,-12),scoro(P,"a",1.,-12,(0,12))],1.05)])
    for b in(16,20,32,36,40,44):P.drum(b,"c:X");campana(P,b,0,38,.8)
    P.drum(31,"s:x.x.x.x.xxxxXXXX;f:X...X...X.X.XXXX");P.drum(15,"s:........x.x.XXXX");soffio(P,14,2,.7);soffio(P,29,3,1.);tremito(P,16,2,.9);tremito(P,40,2,1.);return P
def cieoroto():
    P=Pezzo("CieoRoto",150,4,4,56);P.tagli=(24,);buio(P);P.sala=(3.6,7200,9);P.auto=[(0,8,-2.8),(8,16,-1.4),(24,32,-5.5),(32,40,-2.6),(48,56,1.8)]
    V=[[(75,8)],[(72,4),(75,4)],[(79,8)],[(77,4),(74,4)],[(75,4),(79,4)],[(80,6),(75,2)],[(77,4),(72,4)],[(74,8)]]
    W=[[(87,8)],[(84,4),(87,4)],[(91,6),(87,2)],[(89,4),(86,4)],[(87,4),(91,4)],[(92,6),(87,2)],[(89,4),(84,4)],[(83,8)]]
    c1=["Cm","Ab","Eb","Bb","Cm","Ab","Fm","G"]
    D1="k:x..x..x.x..x..x.;s:....X..o....X...;h:x.x.x.x.x.x.x.x.";D2="k:x..x..x.x..x.x.x;s:....X..o.o..X..x;h:x.x.x.x.x.x.x.x.";BL="k:xxxxxxxxxxxxxxxx;s:..x...x...x...x.;o:x...x...x...x...";M1="k:X.xxx.x.X.xxx.x.;s:....X.......X...;o:x...x...x...x...";Q="k:x...............;r:x..x..x...x.x...";T="k:x...x...x...x...;t:x..x..x.x..x..x.;f:..x..x.x..x..x.x"
    def corda(b,c,v=1.,lo=63):
        n=tri(c,lo);n=n+[q+12 for q in n]
        for j,i in enumerate((0,2,4,2,3,2,4,2,0,2,5,2,4,2,3,1)):puli(P,b,j,1.5,n[i],v*(1 if j%4==0 else .6),(-.5,.5)[j%2])
    def onda(b,c):P.forma[b]=[c];corda(b,c);passo_b(P,b,c,((0,2.6,0),(3,2.6,0),(6,1.8,0),(8,2.6,0),(11,2.6,0),(14,1.8,7)),.9);pad(P,b,c,.3)
    def cielo(b,c):P.forma[b]=[c];corda(b,c,1.1);passo_b(P,b,c,((0,15,0),),.6);pad(P,b,c,.6)
    def tempesta(b,c):
        P.forma[b]=[c];r=su(acc(c)[0],36)
        for u in range(16):chit(P,b,u,.98,(r,r+7,r+12,r+19),False,1 if u%4==0 else .74)
        passo_b(P,b,c,[(u,1.9,0) for u in range(0,16,2)]);pad(P,b,c,.5);coro(P,b,0,15.2,tri(c,60),"a",.55)
    for i in range(4):(cielo if i<2 else onda)(i-4,["Cm","Cm","Ab","G"][i]);P.drum(i-4,["c:o;f:X...............",Q,D1,"k:x...x...x...x...;s:x.x.x.x.xxxxXXXX"][i])
    sirena(P,-2,2,48,60,.5)
    corni=sott(P,.8,-24,(12,))
    monta(P,[(0,V,c1,onda,[D1,D2],[tremolo(P,.6)],.92),(8,V,c1,onda,[D2,D1],[tremolo(P,.8),svi(P,.8,-12)],.97),(16,W,c1,tempesta,[M1],[tremolo(P,1.),corni],1),(24,V,c1,cielo,[Q],[svi(P,1.,-12),tremolo(P,.35)],.75),(32,V,c1,onda,[T],[tremolo(P,.75),svi(P,.9,-12),scoro(P,"o",.6,-12,(0,))],.95),(40,W,c1,tempesta,[M1,BL],[tremolo(P,1.),corni],1),(48,W,c1,tempesta,[BL,BL,M1,BL],[tremolo(P,.95),tremolo(P,.7,-12),corni,scoro(P,"a",.9,-24,(0,12))],1.05)])
    for b in(16,20,40,44,48,52):P.drum(b,"c:X")
    P.drum(39,"s:x.x.x.x.xxxxXXXX;f:X...X...X.X.XXXX");soffio(P,14,2,.7);soffio(P,36,4,1.);tremito(P,16,2,.8);tremito(P,40,2,.9);tremito(P,48,2,.9);return P
def guera():
    P=Pezzo("Guera",176,4,8,72);nero(P);P.man["hey"]=.5;P.rif["hey"]=-16.5;P.rif["vb"]=-18.5;P.auto=[(32,40,-3.4),(56,72,1.)]
    # Do minore con la quinta storta: la chiamata dei corni sono due note sole, poi risponde la folla
    A=[[(60,6),(60,2)],[(66,8)],[(67,3),(66,1),(63,4)],[(61,8)],[(60,6),(60,2)],[(68,8)],[(67,2),(66,2),(63,2),(61,2)],[(60,8)]]
    B=[[(72,4),(72,2),(73,2)],[(75,4),(73,4)],[(72,4),(78,4)],[(79,8)],[(80,4),(79,2),(78,2)],[(75,4),(73,4)],[(72,2),(73,2),(75,2),(73,2)],[(72,8)]]
    gal=[(0,1.8,0),(2,.9,0,1),(3,.9,0,1),(4,1.8,0),(6,.9,0,1),(7,.9,0,1),(8,1.8,1),(10,.9,0,1),(11,.9,0,1),(12,1.8,6),(14,.9,7,1),(15,.9,6,1)]
    ga2=[(0,1.8,0),(2,.9,0,1),(3,.9,0,1),(4,1.8,0),(6,.9,0,1),(7,.9,0,1),(8,1.8,3),(10,1.8,1),(12,1.8,8),(14,1.8,7)]
    maz=[(0,2.7,0),(3,2.7,0),(6,1.8,1),(8,2.7,0),(11,2.7,0),(14,1.8,6)]
    MA="s:X..xX.x.X..xX.xx;f:X.......X.......;k:X.......X.......";MB="s:X..xX.x.X.xxXxXx;f:X...X...X...X...;k:X.......X.......";AS="k:X.xxX.xxX.xxX.xx;s:....X.......X...;o:x...x...x...x...";AT="k:X.xxX.xxX.xxXxxx;s:....X.......X.xx;o:x...x...x...x...;f:X...............";BL="k:xxxxxxxxxxxxxxxx;s:..x...x...x...x.;o:x...x...x...x...";MZ="k:X..X..X.X..X..X.;f:X..X..X.X..X..X.;s:....X.......X...;y:X.......X.......;o:x...x...x...x..."
    CU="k:X.x.............";FN="f:X.X.X.X.XXXXXXXX;s:x.x.x.x.XXXXXXXX;y:X...X...X.X.X.X."
    def forma(b,c="Cm"):P.forma[b]=[c]
    def urlo(b,m0=60,v=1.):                                 # il coro che scivola in su, ogni voce per conto suo
        for q in range(5):
            for j in range(8):coro(P,b,j*2,2.2,(m0+q*3+j*(1+q%2),),"a",v*(.35+.09*j))
    for i in range(8):                                      # sirena, stivali, la marcia che si avvicina
        b=i-8;forma(b);grappolo(P,b,0,15.6,((36,37,48),(36,42,48))[i//2%2],.5+.05*i);P.drum(b,CU if i<2 else MA if i<7 else FN,v=.45+.08*i)
    sirena(P,-8,4,48,72,1.2);sirena(P,-4,4,55,79,1.3);tremito(P,-8,3,1.2);sussurri(P,-8,5,1.2);campana(P,-8,0,36,1.1);corno(P,-6,0,30,48,1.);corno(P,-4,0,30,54,1.1);corno(P,-2,0,28,55,1.2);soffio(P,-2,2,1.1)
    def sez(b0,n,rf,dr,ex=None):
        for i in range(n):
            forma(b0+i);riffo(P,b0+i,rf[i%len(rf)],36);P.drum(b0+i,dr[i%len(dr)])
            if i%4==0:P.drum(b0+i,"c:X")
            if i%8==0:tremito(P,b0+i,2.2,1.);campana(P,b0+i,0,36,.9)
            if ex:ex(b0+i,i)
        P.drum(b0+n-1,FN)
    def rovina(b,i):grappolo(P,b,0,15.4,((48,49,55),(48,54,60))[i//2%2],.55)
    def raschio(b,i):rovina(b,i);stridio(P,b,(72,72,73,78)[i%4],.9)
    def strage(b,i):raschio(b,i);coro(P,b,0,15.2,((60,66,72),(61,67,73),(60,66,72),(63,66,72))[i//2%4],"a",1.)
    corni=sott(P,1.15,-12,(12,));dem=sdemone(P,"a",1.15,-12);folla=scoro(P,"a",1.2,0,(0,-12))
    sez(0,8,[gal,ga2],[MA,MB],rovina);mel(P,0,A,2,corni);mel(P,0,A,2,sdemone(P,"o",.9,-24+12))
    sez(8,8,[gal,ga2],[AS,AT],raschio);mel(P,8,A,2,corni);mel(P,8,A,2,folla)
    sez(16,8,[maz],[MZ],strage);mel(P,16,B,2,folla);mel(P,16,B,2,sott(P,1.,-12))
    sez(24,8,[gal,ga2],[BL,AT],strage);mel(P,24,B,2,folla);mel(P,24,B,2,dem);urlo(31,60,1.)
    for i in range(8):                                      # il terrore: un cuore, i bisbigli, qualcosa che sale
        b=32+i;forma(b);grappolo(P,b,0,15.4,(36,37,42) if i<6 else (36,37,42,48),.45+.04*i);P.drum(b,CU if i<4 else "k:X.x.....X.x.....;f:X..............." if i<6 else MA if i<7 else FN)
        for j in range(0,16,2 if i<4 else 1):arco(P,b,j,.7,(84,85,90)[(i+j)%3],.25+.09*i,(-.6,.6)[j%2])
    sussurri(P,32,7,1.6);campana(P,32,0,36,1.1);campana(P,36,0,42,1.);demone(P,33,0,28,36,"o",1.1);demone(P,36,0,28,37,"a",1.2);sirena(P,34,6,48,78,1.3);tremito(P,32,3.4,1.2);urlo(38,55,.8);urlo(39,60,1.2);soffio(P,37,3,1.3)
    sez(40,16,[gal,ga2],[AT,BL],strage);mel(P,40,B+B,2,folla);mel(P,40,B+B,2,corni);mel(P,48,B,2,dem)
    sez(56,8,[maz],[MZ],strage);mel(P,56,A,2,scoro(P,"a",1.3,0,(0,12)));mel(P,56,A,2,corni);mel(P,56,A,2,dem)
    sez(64,8,[gal,ga2],[BL],strage);mel(P,64,B,2,folla);mel(P,64,B,2,corni);mel(P,64,B,2,dem);sirena(P,64,4,60,72,1.);urlo(71,60,1.);return P
NOMI=dict(notenera="NoteNera",cieoroto="CieoRoto",guera="Guera")
if __name__=="__main__":
    for q in sys.argv[1:]:
        t=time.time();P=globals()[q]();missa(P,"/home/claude/suono/mus_"+q,-13.5);print(q,round(P.dur,1),"fatto",round(time.time()-t),flush=True)
