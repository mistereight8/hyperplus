# disegni nuovi di Giulio, Liming, Giorgio e Ale (guardia + ritratto) al posto dei vecchi, sulla stessa impronta
from fai import *
def ale():      # il fumo della teiera lo disegna il gioco (vivi.js): nella posa non c'e'
    a=pulita('ale-guardia.png');h,w=a.shape[:2];a[...,3]=(a[...,3]*(1-masc(h,w,[(925,190),(1121,190),(1121,440),(1060,452),(1030,450),(1000,452),(960,400),(930,340)])[...,0])).astype(np.uint8);return a
G={'giulio':('nfc46',lambda:pulita('giulio-guardia.png'),0.4461,None),'liming':('nfc47',lambda:pulita('liming-guardia.png'),.449,None),'giorgio':('nfc37',lambda:pulita('giorgio-guardia.png'),.4585,None),'ale':('nfc42',ale,.4605,None)}
Q={k:(lambda k=k:pulita(k+'-ritratto.png')) for k in G}
if __name__=='__main__':fai(G,Q)
