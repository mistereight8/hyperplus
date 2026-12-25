# batuffolo da tana di criceto: fibre vere, una per una, con ciuffi, trucioli e un seme
import cairocffi as C, numpy as np, math
from PIL import Image
P=168; K=3; N=P*K; F=8; S=Image.new('RGBA',(P*F,P))
rng=np.random.default_rng(3)
G=[(.36*math.cos(k*2.4)*(.35+.65*(k%3)/2),.28*math.sin(k*2.4)*(.35+.65*(k%3)/2),.3*math.sin(k*1.7+1),.31+.13*rng.random()) for k in range(9)]
nf=9000
fib=[]
for k in range(nf):
    g=G[rng.integers(9)]; u=rng.normal(size=3); u/=np.linalg.norm(u); r=g[3]*(.72+.34*rng.random()**2 if k<nf*.86 else 1.0+.2*rng.random())
    p=np.array(g[:3])+u*r; t=np.cross(u,rng.normal(size=3)); t/=np.linalg.norm(t)+1e-9; t=t+u*(.18 if k<nf*.86 else .45)*rng.random()
    b=np.cross(u,t); fib.append((p,u,t,b,(.12+.17*rng.random()),rng.choice([-1,1])*(1.2+1.6*rng.random()),rng.random()))
truc=[]
for k in range(9):
    g=G[rng.integers(9)]; u=rng.normal(size=3); u[2]=abs(u[2]); u/=np.linalg.norm(u); truc.append((np.array(g[:3])+u*g[3]*1.0,rng.normal(size=3)*.12,rng.random()))
L=np.array([-.5,-.72,.55]); L/=np.linalg.norm(L); R=np.array([-.95,-.2,-.2]); R/=np.linalg.norm(R)
def rot(v,a): c,s=math.cos(a),math.sin(a); return np.array([c*v[0]+s*v[2],v[1],-s*v[0]+c*v[2]])
for f in range(F):
    a=2*math.pi*f/F; im=C.ImageSurface(C.FORMAT_ARGB32,N,N); c=C.Context(im); c.scale(N/2/1.12,N/2/1.12); c.translate(1.12,1.12); c.set_line_cap(C.LINE_CAP_ROUND)
    # nucleo morbido in ombra
    for g in sorted(G,key=lambda g:rot(np.array(g[:3]),a)[2]):
        q=rot(np.array(g[:3]),a); w=C.RadialGradient(q[0]-.08,q[1]-.12,0,q[0],q[1],g[3]*1.02); w.add_color_stop_rgba(0,1,.985,.96,1); w.add_color_stop_rgba(.72,.86,.82,.84,.97); w.add_color_stop_rgba(1,.62,.56,.62,0); c.set_source(w); c.arc(q[0],q[1],g[3]*1.02,0,7); c.fill()
    el=[]
    for p,u,t,b,l,cu,q in fib: el.append((rot(p,a),rot(u,a),rot(t,a),rot(b,a),l,cu,q))
    el.sort(key=lambda e:e[0][2])
    for p,u,t,b,l,cu,q in el:
        if p[2]<-.25 and abs(u[2])>.75: continue
        d=max(0,u@L); ri=max(0,u@R)*(1-max(0,u[2])); s=.66+.42*d+.1*(q-.5); prof=min(1,max(0,(p[2]+.75)/1.2)); s*=.74+.26*prof; s*=1-.2*max(0,p[1])
        col=(min(1,s*1.0+ri*.5),min(1,s*.975+ri*.3),min(1,s*.95+.05*(1-d)))
        e1=p+t*l*.9+b*l*cu*.1; e2=p+t*l*.75+b*l*cu*.62
        c.set_source_rgba(*col,.42+.3*q); c.set_line_width(.007+.008*q); c.move_to(p[0],p[1]); c.curve_to(e1[0],e1[1],e1[0]*.4+e2[0]*.6,e1[1]*.6+e2[1]*.4,e2[0],e2[1]); c.stroke()
    for p,t,q in truc:
        p=rot(p,a); t=rot(t,a)
        if p[2]<.05: continue
        for w,col in ((.05,(.2,.11,.06)),(.031,((.86,.62,.3) if q<.7 else (.95,.8,.5)))): c.set_source_rgba(*col,1); c.set_line_width(w); c.move_to(p[0]-t[0]*.6,p[1]-t[1]*.6); c.curve_to(p[0],p[1]-.03,p[0]+.02,p[1]+.02,p[0]+t[0]*.6,p[1]+t[1]*.6); c.stroke()
    q=rot(np.array([.32,.1,.42]),a)
    if q[2]>.05:  # seme di girasole
        c.save(); c.translate(q[0],q[1]); c.rotate(.6+a); c.scale(max(.3,q[2]*1.6),1)
        c.set_source_rgb(.1,.07,.08); c.move_to(0,-.13); c.curve_to(.09,-.02,.07,.1,0,.11); c.curve_to(-.07,.1,-.09,-.02,0,-.13); c.fill_preserve(); c.clip(); c.set_source_rgb(.86,.82,.76); c.set_line_width(.014)
        for x in (-.035,0,.035): c.move_to(x*.3,-.12); c.curve_to(x*1.4,-.02,x*1.4,.05,x*.3,.11); c.stroke()
        c.restore()
    im.flush(); A=np.frombuffer(im.get_data(),np.uint8).reshape(N,N,4)[:,:,[2,1,0,3]].astype(float); al=A[:,:,3:]; rgb=np.where(al>0,A[:,:,:3]*255/np.maximum(al,1),0); A=np.dstack([rgb.clip(0,255),al]).astype('uint8')
    Z=Image.fromarray(A,'RGBA').resize((P,P),Image.BOX)
    from PIL import ImageFilter
    m=Z.getchannel('A').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6)).point(lambda v:int(v*.62)); O=Image.new('RGBA',(P,P),(38,22,30,0)); O.putalpha(m); O.alpha_composite(Z); S.paste(O,(f*P,0))
import imagequant
imagequant.quantize_pil_image(S,dithering_level=.9,max_colors=256,max_quality=96).save('batuffolo.png')
