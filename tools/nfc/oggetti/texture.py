# etichette e carte: disegnate a 256x384 e passate al renderer come RGB grezzo
from PIL import Image,ImageDraw,ImageFont
import math
W,H=256,384
B='/usr/share/fonts/truetype/liberation/LiberationSans-BoldItalic.ttf'; S='/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'
def f(p,s): return ImageFont.truetype(p,s)
def salva(im,n): im.convert('RGB').save(f'/tmp/ogg/{n}.png'); open(f'/tmp/ogg/{n}.rgb','wb').write(im.convert('RGB').tobytes())
def pedale(n,nome,sotto,fondo,inch,tema):
    im=Image.new('RGB',(W,H),fondo); d=ImageDraw.Draw(im)
    for i in range(0,W+H,22): d.line((i,0,i-H,H),fill=tuple(max(0,c-16) for c in fondo),width=8)
    d.rounded_rectangle((8,8,W-8,H-8),14,outline=inch,width=5)
    for k,t in enumerate(('VOLUME','TONO','SGNAO')): d.text((44+84*k,118),t,font=f(B,17),fill=inch,anchor='mm')
    for k in range(3):
        for a in range(-140,141,28):
            x,y=44+84*k,62; r1,r2=41,47; q=math.radians(a-90); d.line((x+r1*math.cos(q),y+r1*math.sin(q),x+r2*math.cos(q),y+r2*math.sin(q)),fill=inch,width=3)
    # denti di nutria
    d.rounded_rectangle((8,214,W-8,300),0,fill=inch)
    d.text((W/2,257),nome,font=f(B,58 if len(nome)<7 else 46),fill=tema,anchor='mm')
    d.text((W/2,328),sotto,font=f(B,24),fill=inch,anchor='mm')
    d.text((W/2,358),'TREVISO',font=f(B,16),fill=inch,anchor='mm')
    salva(im,n)
pedale('ped0','SBREGA','DISTORSIONE',(222,140,36),(30,18,16),(255,226,140))
pedale('ped1','CANAL','RIVERBERO',(38,150,140),(14,24,30),(190,255,240))
pedale('ped2','BRONTOLO','OTTAVA BASSA',(186,42,46),(28,12,16),(255,214,190))
def cornice(c): 
    im=Image.new('RGB',(W,H),(246,234,206)); d=ImageDraw.Draw(im); d.rounded_rectangle((12,12,W-12,H-12),12,outline=c,width=5); d.rounded_rectangle((21,21,W-21,H-21),8,outline=c,width=2); return im,d
# tre di coppe
im,d=cornice((150,40,30))
def coppa(x,y,s):
    o=(40,20,20); g=(232,170,44); r=(196,40,40)
    d.pieslice((x-34*s,y-60*s,x+34*s,y+16*s),0,180,fill=g,outline=o,width=3); d.ellipse((x-34*s,y-32*s,x+34*s,y-12*s),fill=r,outline=o,width=3)
    d.polygon([(x-7*s,y+14*s),(x+7*s,y+14*s),(x+9*s,y+38*s),(x-9*s,y+38*s)],fill=g,outline=o); d.ellipse((x-24*s,y+32*s,x+24*s,y+48*s),fill=g,outline=o,width=3); d.ellipse((x-9*s,y+18*s,x+9*s,y+30*s),fill=(40,110,90),outline=o,width=2)
    for k in (-1,1): d.arc((x+k*34*s-13*s,y-30*s,x+k*34*s+13*s,y-2*s),0,360,fill=o,width=4)
coppa(76,118,1.05); coppa(180,118,1.05); coppa(128,276,1.25)
for x,y in ((36,50),(W-36,H-50)): d.text((x,y),'3',font=f(S,40),fill=(150,40,30),anchor='mm')
salva(im,'coppe')
# asso di quadri con nutria
im,d=cornice((30,30,44)); R=(200,32,40)
d.polygon([(128,92),(196,192),(128,292),(60,192)],fill=R,outline=(60,10,16)); d.polygon([(128,118),(178,192),(128,266),(78,192)],outline=(255,220,190),width=3)
d.ellipse((100,158,156,214),fill=(255,232,200)); d.rectangle((116,206,126,232),fill=(255,150,30),outline=(80,20,10)); d.rectangle((129,206,139,232),fill=(255,150,30),outline=(80,20,10)); d.ellipse((110,172,120,184),fill=(30,20,20)); d.ellipse((136,172,146,184),fill=(30,20,20)); d.ellipse((120,190,136,202),fill=(60,20,20))
for x,y,r in ((40,58,0),(W-40,H-58,180)):
    t=Image.new('RGBA',(60,90),(0,0,0,0)); q=ImageDraw.Draw(t); q.text((30,26),'A',font=f(S,50),fill=R,anchor='mm'); q.polygon([(30,50),(42,67),(30,84),(18,67)],fill=R); t=t.rotate(r); im.paste(t,(x-30,y-45),t)
salva(im,'asso')
# fattura
im=Image.new('RGB',(W,H),(248,246,238)); d=ImageDraw.Draw(im); d.rectangle((0,0,W,62),fill=(24,92,74)); d.text((18,31),'FATTURA',font=f(B,34),fill=(255,255,255),anchor='lm')
for i in range(9): d.line((18,92+i*22,W-18-(i%3)*30,92+i*22),fill=(120,130,140),width=4)
d.line((150,84,150,280),fill=(180,186,194),width=3); d.rectangle((120,288,W-18,322),outline=(24,92,74),width=4); d.text((W-26,305),'€ 9.999',font=f(B,24),fill=(24,60,50),anchor='rm')
t=Image.new('RGBA',(230,70),(0,0,0,0)); q=ImageDraw.Draw(t); q.rounded_rectangle((4,4,226,66),8,outline=(206,30,36,230),width=6); q.text((115,36),'DA PAGARE',font=f(B,34),fill=(206,30,36,230),anchor='mm'); t=t.rotate(24,expand=True,resample=Image.BICUBIC); im.paste(t,(4,150),t); salva(im,'fattura')
# dorso
im,d=cornice((160,34,44)); d.rounded_rectangle((28,28,W-28,H-28),6,fill=(168,38,48))
for y in range(44,H-40,26):
    for x in range(44,W-40,26): d.polygon([(x,y-10),(x+10,y),(x,y+10),(x-10,y)],outline=(255,214,170),width=2)
salva(im,'dorso')
