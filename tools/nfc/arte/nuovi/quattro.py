# disegni nuovi di Giulio, Liming, Giorgio e Ale, Checco Peà, Fede Babbamia, Ale Battipentoe, Combo e Andrea Tastierón (guardia + ritratto) al posto dei vecchi, sulla stessa impronta
from fai import *
def ale():      # il fumo della teiera lo disegna il gioco (vivi.js): nella posa non c'e'
    a=pulita('ale-guardia.png');h,w=a.shape[:2];a[...,3]=(a[...,3]*(1-masc(h,w,[(925,190),(1121,190),(1121,440),(1060,452),(1030,450),(1000,452),(960,400),(930,340)])[...,0])).astype(np.uint8);return a
def firma(f,p,q):   # via lo scarabocchio dalla paletta: ci va il legno li' attorno
    a=pulita(f);m=np.zeros(a.shape[:2],np.uint8);cv2.line(m,p,q,255,11);b=cv2.inpaint(a[...,:3].copy(),m,4,cv2.INPAINT_TELEA);k=cv2.GaussianBlur(m,(0,0),.8)[...,None]/255.
    a[...,:3]=np.clip(b*k+a[...,:3]*(1-k),0,255);return a
G={'giulio':('nfc46',lambda:pulita('giulio-guardia.png'),0.4461,None),'liming':('nfc47',lambda:pulita('liming-guardia.png'),.449,None),'giorgio':('nfc37',lambda:pulita('giorgio-guardia.png'),.4585,None),'andrea':('nfc63',lambda:pulita('andrea-guardia.png'),0.4406,None),'combo':('nfc62',lambda:firma('combo-guardia.png',(1094,414),(1103,428)),0.4206,None),'batti':('nfc61',lambda:pulita('batti-guardia.png'),0.4227,None),'fede':('nfc60',lambda:pulita('fede-guardia.png'),0.4113,None),'checco':('nfc59',lambda:pulita('checco-guardia.png'),0.4188,None),'ale':('nfc42',ale,.4605,None)}
Q={k:(lambda k=k:pulita(k+'-ritratto.png')) for k in G};Q['combo']=lambda:firma('combo-ritratto.png',(945,132),(958,142))
if __name__=='__main__':
    fai(G,Q)
    # seconda posa di Checco, solo all'inizio della super: si sistema gli occhiali (e' il ritratto, alla statura della guardia)
    cv2.imwrite(R+'nfc59/parti/colpo.png',nit(scala(pulita('checco-ritratto.png'),.403,512,640,34,74)),[cv2.IMWRITE_PNG_COMPRESSION,9])
    # Andrea con le due mani sul synth: stessa posa della guardia, per arpeggio e super
    cv2.imwrite(R+'nfc63/parti/colpo.png',nit(scala(pulita('andrea-suona.png'),G['andrea'][2],512,640,-30.9,102.6)),[cv2.IMWRITE_PNG_COMPRESSION,9])
