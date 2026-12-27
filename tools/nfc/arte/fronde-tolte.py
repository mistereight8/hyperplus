import re,json,base64,io
from PIL import Image,ImageDraw
s=open('cielo.orig.js').read();i=s.index('FRONDE = {')+9;j=s.index('}',i)+1;o=json.loads(s[i:j])
def R(a,b,c,d):return[(a,b),(c,b),(c,d),(a,d)]
def crop(x0,y0,x1,y1,w,h,P):return[(x0+(x1-x0)*p/w,y0+(y1-y0)*q/h) for p,q in P]
Z={'c55':[[(.36,.15),(.392,.15),(.437,.235),(.437,.245),(.4275,.25),(.429,.46),(.36,.46)]],
'c61':[crop(.05,.36,.2,.56,660,495,[(5,160),(255,55),(660,100),(660,485),(43,485),(43,172)]),crop(.86,.36,.98,.56,660,619,[(0,85),(270,55),(540,182),(495,195),(500,590),(0,590)]),R(.15,.395,.86,.56)],
'c89':[R(.6985,.3,.8,.66),R(.643,.548,.71,.66),R(.674,.365,.71,.425),R(.328,.27,.402,.6),R(.38,.475,.413,.57),R(.308,.55,.432,.64)],
'c84':[R(.625,.3,.6355,.515),R(.614,.31,.634,.375),R(.575,.45,.602,.52)],
'c74':[R(.277,.3,.2855,.76),R(.4375,.45,.446,.71)],
'c83':[R(.11,.625,.37,.7),R(.63,.625,.885,.7)]}
for k,P in Z.items():
    im=Image.open(io.BytesIO(base64.b64decode(o[k]))).convert('RGBA');W,H=im.size;d=ImageDraw.Draw(im)
    if k=='c55':print(W,H)
    for p in P:d.polygon([((x*1920+65)/2050*W,(y*1080+12)/1104*H) for x,y in p],fill=(0,0,0,0))
    b=io.BytesIO();im.save(b,'PNG');o[k]=base64.b64encode(b.getvalue()).decode()
    print(k,[[(round((x*1920+65)/2050,3),round((y*1080+12)/1104,3)) for x,y in p] for p in P])
s=s[:i]+json.dumps(o,separators=(',',':'))+s[j:]
s=s.replace('c69: [0.68, 0.24, 0]','c69: [0.79, 0.24, 0]')
open('nfc/cielo.js','w').write(s)
