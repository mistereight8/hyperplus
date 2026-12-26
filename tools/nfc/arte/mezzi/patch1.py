s=open('pezzi.py').read()
# fondo del braccio sotto al pistone: striscia piu' larga, senza il filo di luce
s=s.replace("np.ones((5,5)))>0)&(np.hypot(xx-1386,yy-164)>15)","np.ones((13,13)))>0)&(np.hypot(xx-1386,yy-164)>16)")
# benna: schiena a righe orizzontali + guancia
s=s.replace("""pezzo('benna',f,a)
""","""YE=[356,394,404,420,440,465,485,510,533,547.5,580,616]
XE=[1077,1084,1077,1071,1067.5,1067.5,1071,1078,1090,1103,1113,1126]
gua=S("1140,360 1134,374.5 1104,384 1092,388 "+" ".join("%s,%s"%(x,y) for x,y in zip(XE[1:],YE[1:]))+" 1200,616 1200,360")
pezzo('guancia',f,np.minimum(a,gua))
xe=np.interp(np.arange(H),YE,XE)[:,None]
sch=np.clip(xe+4-xx,0,1);sch=np.where(yy<390,1,sch)*np.where((yy<396)&(xx>1086)&(yy>383),0,1)
# sotto alla guancia la schiena prosegue di 4 px con lo stesso colore
i=np.clip(np.minimum(xx,(xe-3).astype(int)),0,W-1);f2=np.where(((yy>396)&(xx>xe-3))[...,None],f[yy,i],f)
pezzo('schiena',f2,np.minimum(a,sch))
""")
s=s.replace("o=np.array(o);print(","o=np.array(o)[::-1];print(")
s=s.replace("(1397,184),(1413,222),13","(1396.3,184),(1412.3,222),11").replace("(1318,219),(1326,236),12","(1318.5,219),(1326.5,236),13")
s=s.replace("fogli=[]","json.dump([YE,XE],open('schiena.json','w'))\nfogli=[]")
open('pezzi.py','w').write(s)
