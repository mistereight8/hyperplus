from PIL import Image, ImageDraw, ImageFilter
import numpy as np, base64, io, json
im=Image.open('/home/claude/hyperplus/Resources/nfc/scene/c30/arena.jpg').convert('RGB').crop((475,322,1196,780))
S=1.5; w,h=round(721*S),round(458*S); K=w/1500
im=im.resize((w,h),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,70,2))
a=np.asarray(im).astype(np.float32); a[...,0]=a[...,0]*1.09+3; a[...,1]=a[...,1]*1.07+2; a[...,2]=a[...,2]*0.88; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
P={'gambaD':[(1240,300),(1412,300),(1404,470),(1400,655),(1440,690),(1428,722),(1392,722),(1391,680),(1352,662),(1300,470)],
'rulli':[(410,322),(560,283),(640,330),(720,560),(735,810),(690,790),(598,776),(592,830),(530,832),(470,800)],
'gambaS':[(78,322),(424,322),(420,600),(472,606),(472,832),(400,850),(355,858),(140,836),(122,790),(132,780)],
'barra':[(440,84),(1000,118),(1240,142),(1300,215),(1292,300),(540,292),(500,240)],
'testaD':[(1203,137),(1340,148),(1366,160),(1392,196),(1412,335),(1325,337),(1296,300),(1288,215)],
'torreS':[(42,112),(76,84),(250,78),(256,57),(468,74),(488,88),(541,182),(541,292),(518,325),(56,325),(41,312)],
'carta':[(552,281),(1000,296),(1205,298),(1252,330),(1284,400),(1350,655),(1390,672),(1394,708),(716,808),(684,792),(684,740),(668,560),(610,330)]}
out={}; X=0; pezzi=[]
for k,p in P.items():
    m=Image.new('L',(w*2,h*2),0); ImageDraw.Draw(m).polygon([(x*K*2,y*K*2) for x,y in p],fill=255); m=m.resize((w,h),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6))
    r=im.convert('RGBA'); r.putalpha(m); b=m.getbbox(); pezzi.append((k,r.crop(b),b))
A=Image.new('RGBA',(max(q[1].size[0] for q in pezzi)+max(q[1].size[0] for q in pezzi[:0]+[pezzi[0]]),10)); 
# atlante a scaffali
pezzi.sort(key=lambda q:-q[1].size[1]); W=1100; x=y=0; riga=0; pos={}
for k,i,b in pezzi:
    if x+i.size[0]>W: x=0; y+=riga+2; riga=0
    pos[k]=(x,y); x+=i.size[0]+2; riga=max(riga,i.size[1])
A=Image.new('RGBA',(W,y+riga),(0,0,0,0))
for k,i,b in pezzi: A.paste(i,pos[k])
q=A.quantize(200,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG); q.save('atlante.png')
J={k:[pos[k][0],pos[k][1],i.size[0],i.size[1],b[0],b[1]] for k,i,b in pezzi}; json.dump({'w':w,'h':h,'p':J},open('pezzi.json','w'))
T=Image.new('RGBA',(w,h),(196,150,110,255))
for k in P:
    i=[z for z in pezzi if z[0]==k][0]; T.alpha_composite(i[1],(i[2][0],i[2][1]))
T.convert('RGB').save('prova.png')
import os; print(A.size,os.path.getsize('atlante.png'),J)
