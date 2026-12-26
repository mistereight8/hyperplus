# oggetti dei quattro super segreti: ritagliati dai disegni (mocio, scaimetro, cuore, libro) o resi da r.c (secia, oseo, tastiera, tasto)
from fai import *
from PIL import Image;import io,base64,subprocess
def gir(a,c,g,dst,W,H,k=1.):
    M=cv2.getRotationMatrix2D(c,g,k);M[0,2]+=dst[0]-c[0];M[1,2]+=dst[1]-c[1];return np.clip(cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_CUBIC),0,255)
def pil(o):
    o=o.copy();l,n=nd.label(o[...,3]>60);z=np.bincount(l.ravel());z[0]=0;o*=cv2.dilate((l==z.argmax()).astype(np.uint8),np.ones((5,5)))[...,None]
    r=Image.fromarray(cv2.cvtColor(dis(o),cv2.COLOR_BGRA2RGBA));return r.crop(r.getchannel('A').point(lambda v:255*(v>40)).getbbox())
def oggetti():
    o={}
    import fai;fai.tania();q=fai.LUNGO;o['mocio']=pil(cv2.rotate(q,cv2.ROTATE_90_CLOCKWISE))      # testa a destra
    # scaimetro: il pezzo sopra alla mano, col righello ripetuto; croce a destra
    a=pre(senza_marchio('gianluca-guardia.png',(570,445,618,498)));h,w=a.shape[:2]
    su=a*masc(h,w,[(960,0),(1122,0),(1122,330),(1000,325),(985,322),(970,318),(957,310)]);A=gir(su,(975,310),-75.2,(300,80),620,170)
    x=np.where((A[...,3]>200).sum(0)>34)[0].min()+3;P=112;C=np.zeros((170,900,4),np.float32);y=lambda n:200+n*P;C[:,y(2):y(2)+620-x]=A[:,x:];C[:,y(1):y(2)]=A[:,x:x+P];C[:,y(0):y(1)]=A[:,x:x+P];o['scaimetro']=pil(C);o['scaimetro'].paste((40,26,24,255),(0,round(o['scaimetro'].height*.36),4,round(o['scaimetro'].height*.76)))
    # lecca lecca: raddrizzato, senza il pezzo dove c'e' la mano
    a=pre(pulita('diego-guardia.png'));h,w=a.shape[:2];z=a*masc(h,w,[(800,0),(1122,0),(1122,300),(990,300),(958,436),(908,436),(925,290),(800,300)])+a*masc(h,w,[(886,592),(925,580),(920,740),(850,740)])
    A=gir(z,(947,290),8.1,(300,300),600,800);C=np.zeros((700,600,4),np.float32);C[:436]=A[:436];C[430:700]=A[602:872][:270] if A.shape[0]>=872 else np.pad(A[602:],((0,72),(0,0),(0,0)));o['cuore']=pil(C)
    # libro: copertina raddrizzata, dove c'erano le dita la tela del dorso
    a=pulita('diego-ritratto.png').astype(np.float32);S=np.float32([[263,428],[474,393],[516,667],[306,711]]);W,H=330,430
    M=cv2.getPerspectiveTransform(S,np.float32([[40,0],[W-4,0],[W-4,H],[40,H]]));L=cv2.warpPerspective(a[...,:3],M,(W,H),flags=cv2.INTER_LINEAR)
    pezza=L[48:112,:82].copy();pezza[:,62:]=np.vstack([L[386:402,62:82],L[386:402,62:82][::-1]]*2);pz=np.vstack([pezza,pezza[::-1]]*3)[:270]
    u=np.clip(np.minimum(np.arange(270),269-np.arange(270))/12,0,1)[:,None,None]*np.clip((82-np.arange(82))/6,0,1)[None,:,None];L[112:382,:82]=L[112:382,:82]*(1-u)+pz*u
    L[418:,:46]=L[404:416,:46][::-1][:12] if 0 else L[400:412,:46];r=Image.fromarray(cv2.cvtColor(np.clip(L,0,255).astype(np.uint8),cv2.COLOR_BGR2RGB)).convert('RGBA')
    # taglio delle pagine sopra e bordo a inchiostro
    F=Image.new('RGBA',(W+16,H+34),(18,10,24,255));from PIL import ImageDraw;d=ImageDraw.Draw(F)
    for y in range(5,28):d.line([(22,y),(W+4,y)],fill=(236,214,160,255) if y%3 else (176,146,92,255))
    F.paste(r,(8,28));o['libro']=F;return o
MIS={'mocio':480,'scaimetro':300,'cuore':250,'libro':290}      # lato lungo in pixel
def png(S):
    e=io.BytesIO();S.quantize(256,method=Image.FASTOCTREE,dither=Image.FLOYDSTEINBERG).save(e,'PNG');return e.getvalue()
if __name__=='__main__':
    sys.path.insert(0,'/tmp/ogg');from lista import cmd;out={};B=Image.new('RGB',(1500,900),'#5a7a9a');y=5
    for n,im in oggetti().items():
        k=MIS[n]/max(im.size);im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS);u=2/max(im.size);out[n]=[1,im.width,im.height,round(-im.width/2*u,3),round(-im.height/2*u,3),round(u,5),base64.b64encode(png(im)).decode()]
    P=168
    for n,nf,z in(('secia',1,1.15),('oseo',6,1.12),('tastiera',1,1.15),('tasto',8,1.3)):
        ims=[]
        for fr in range(nf):subprocess.run(cmd(n,fr,P,'/tmp/ogg/t.raw'),check=True);ims.append(Image.frombytes('RGBA',(P,P),open('/tmp/ogg/t.raw','rb').read()))
        bb=[i.getbbox() for i in ims];b=(min(x[0] for x in bb),min(x[1] for x in bb),max(x[2] for x in bb),max(x[3] for x in bb));w,h=b[2]-b[0],b[3]-b[1];S=Image.new('RGBA',(w*nf,h))
        for i,x in enumerate(ims):S.paste(x.crop(b),(i*w,0))
        u=z/(P/2);out[n]=[nf,w,h,round((b[0]-P/2)*u,3),round((b[1]-P/2)*u,3),round(u,5),base64.b64encode(png(S)).decode()]
    f=os.path.join(R,'../oggetti.js');s=open(f).read()
    for n in out:s=re.sub(r"    "+n+r": \[\d[^\n]*\n","",s)
    s=s.replace('  const dati = {\n','  const dati = {\n'+''.join('    %s: %s,\n'%(n,json.dumps(v)) for n,v in out.items()),1);open(f,'w').write(s)
    for n,v in out.items():
        im=Image.open(io.BytesIO(base64.b64decode(v[6]))).convert('RGBA');print(n,v[:6],len(v[6])//1024,'KB');B.paste(im,(5,y),im);y+=im.height+4 if y<700 else 0
    B.save('/home/claude/ludo/o2.png')
