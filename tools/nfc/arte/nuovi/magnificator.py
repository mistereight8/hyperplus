# Magnificator S: guardia di profilo, pugno disteso (colpo.png, stessa impronta) e ritratto di tre quarti.
# La coda distesa uscirebbe dal riquadro: al suo posto quella arricciata del ritratto, innestata sulla radice.
from fai import *
K,SX=.46,5
MANICO=[(380,30),(520,35),(572,60),(565,120),(522,170),(500,220),(430,222),(380,170)]     # il manico della tazza, dietro alla calotta
CODA=[(200,682),(258,697),(255,735),(150,790),(120,860),(180,905),(232,898),(262,890),(262,962),(215,1012),(120,1040),(0,960),(0,640),(120,640)]
def corpo(f):
    a=pre(pulita(f));h,w=a.shape[:2]
    b=a*(1-masc(h,w,[(0,560),(545,560),(552,640),(526,664),(516,730),(490,752),(470,772),(430,800),(300,830),(0,830)]))
    r=pre(pulita('magnificator-ritratto.png'));r=r*masc(*r.shape[:2],CODA)
    k=.80;M=np.float32([[k,0,540-262*k],[0,k,706-925*k]]);c=np.clip(cv2.warpAffine(r,M,(w,h),flags=cv2.INTER_AREA),0,255)
    c[...,:3]*=.94
    r=pre(pulita('magnificator-ritratto.png'));r=r*masc(*r.shape[:2],MANICO);k=.86
    M=np.float32([[k,0,772-560*k],[0,k,72-85*k]]);t=np.clip(cv2.warpAffine(r,M,(w,h),flags=cv2.INTER_AREA),0,255)
    return dis(sopra(sopra(b,c),t))
G={'magnificator':('nfc64',lambda:corpo('magnificator-guardia.png'),K,SX)}
Q={'magnificator':lambda:pulita('magnificator-ritratto.png')}
if __name__=='__main__':
    fai(G,Q);k,tx,ty=T['magnificator']
    p=nit(scala(corpo('magnificator-pugno.png'),K,512,640,tx*2,ty*2));cv2.imwrite(R+'nfc64/parti/colpo.png',p,[cv2.IMWRITE_PNG_COMPRESSION,9])
    al=p[...,3]>60;print('colpo',np.where(al.any(0))[0][[0,-1]],np.where(al.any(1))[0][[0,-1]])
