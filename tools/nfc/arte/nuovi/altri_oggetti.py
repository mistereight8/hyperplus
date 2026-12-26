# oggetti di Marco, Simon, Gio, Gil e Rosanna: resi da r.c, piu' il pallone ritagliato dal disegno
from altri import *;from PIL import Image,ImageDraw;import io,base64,subprocess
from oggetti import png
if __name__=='__main__':
    sys.path.insert(0,'/tmp/ogg');from lista import cmd;out={};B=Image.new('RGB',(1500,900),'#5a7a9a');y=5
    a=cv2.imread(U+'gil-guardia.png',-1);D=Image.fromarray(cv2.cvtColor(a[988:1234,962:1208],cv2.COLOR_BGRA2RGBA));m=Image.new('L',(984,984));ImageDraw.Draw(m).ellipse((16,16,968,968),fill=255);m=m.resize((246,246),Image.LANCZOS)
    f=Image.new('RGBA',(256,256));ImageDraw.Draw(f).ellipse((2,2,253,253),fill=(12,7,14,255));f.paste(D,(5,5),m);f=f.resize((136,136),Image.LANCZOS);out['balon']=[1,136,136,-.8,-.8,round(1.6/136,5),base64.b64encode(png(f)).decode()]
    c,q=gio_colpo();q=dis(q);ys,xs=np.where(q[...,3]>20);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;k=KC;f=Image.fromarray(cv2.cvtColor(q[y0:y1,x0:x1],cv2.COLOR_BGRA2RGBA));f=f.resize((round(f.width*k),round(f.height*k)),Image.LANCZOS)
    u=.004;out['clava']=[1,f.width,f.height,round((x0-PERNO[0])*k*u,3),round((y0-PERNO[1])*k*u,3),u,base64.b64encode(png(f)).decode()]      # disegnata con r=100: 0,4 unita' della figura per pixel di posa
    w,h=f.size;u=round(1.96/w,5);out['persuto']=[1,w,h,round(-w/2*u,3),round(-h/2*u,3),u,out['clava'][6]]
    P=176
    for n,nf,z in(('limone',8,1.3),('canoeo',8,1.28),('saame',1,1.32),('ciucio',1,1.15),('pasticio',1,1.15),('rostbif',1,1.2),('pentola',1,1.3),('fongo',1,1.12)):
        Q=P*2 if n in('saame','persuto','pasticio','rostbif','pentola','fongo') else P
        ims=[]
        for fr in range(nf):subprocess.run(cmd(n,fr,Q,'/tmp/ogg/t.raw'),check=True);ims.append(Image.frombytes('RGBA',(Q,Q),open('/tmp/ogg/t.raw','rb').read()))
        bb=[i.getbbox() for i in ims];b=(min(x[0] for x in bb),min(x[1] for x in bb),max(x[2] for x in bb),max(x[3] for x in bb));w,h=b[2]-b[0],b[3]-b[1];S=Image.new('RGBA',(w*nf,h))
        for i,x in enumerate(ims):S.paste(x.crop(b),(i*w,0))
        u=z/(Q/2);out[n]=[nf,w,h,round((b[0]-Q/2)*u,3),round((b[1]-Q/2)*u,3),round(u,5),base64.b64encode(png(S)).decode()]
    f=os.path.join(R,'../oggetti.js');s=open(f).read()
    for n in out:s=re.sub(r"    "+n+r": \[\d[^\n]*\n","",s)
    s=s.replace('  const dati = {\n','  const dati = {\n'+''.join('    %s: %s,\n'%(n,json.dumps(v)) for n,v in out.items()),1);open(f,'w').write(s)
    for n,v in out.items():
        im=Image.open(io.BytesIO(base64.b64decode(v[6]))).convert('RGBA');print(n,v[:6],len(v[6])//1024,'KB');B.paste(im,((5,y) if v[0]>1 else (5,y)),im);y+=im.height+4 if y<700 else 0
        if y>640:y=5
    B.save('/home/claude/ludo/o2.png')
