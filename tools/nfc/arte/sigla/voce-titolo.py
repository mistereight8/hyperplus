import sys,numpy as np,subprocess;sys.path.insert(0,'/home/claude/hyperplus/tools/nfc');import voci
S='/home/claude/scorta/sigla/Sile-senza-voce.mp4';SR=44100;n=lambda t:int(round(t*SR));f,out,ini,fa,da,N,crf=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:7]),sys.argv[7];N=int(N);D=N/24
# immagini: dopo il fotogramma 588 (24,5 s, NUTRIA ferma) avanti e indietro sugli ultimi sei, poi riprende
W,H=1280,720;B=W*H*3//2;raw=subprocess.run(['ffmpeg','-v','error','-i',S,'-f','rawvideo','-pix_fmt','yuv420p','-'],capture_output=True).stdout;q=len(raw)//B
giro=[587,586,585,584,583,584,585,586,587,588];extra=[giro[i%10] for i in range(N)];ordine=list(range(589))+extra+list(range(589,q))
# suono: il pezzo tra i due colpi si allunga, il secondo colpo si sposta con la scritta
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',S,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
t1,t2=24.30,24.74;seg=a[n(t1)-n(.03):n(t2)+n(.03)];seg.tofile('/tmp/nuovi/audio/s.f32');k=(t2-t1+D)/(t2-t1)
L=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','/tmp/nuovi/audio/s.f32','-af','rubberband=tempo=%.6f:transients=smooth:window=long'%(1/k),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
v0=n(t2-t1+D);m=np.zeros((len(a)+n(D),2));m[:n(t1)]=a[:n(t1)];x0=n(.03*k);g=L[x0:x0+v0];g=np.vstack([g,np.zeros((v0-len(g),2))]);m[n(t1):n(t1)+v0]=g;r=a[n(t2):][:len(m)-n(t1)-v0];m[n(t1)+v0:n(t1)+v0+len(r)]=r
c=n(.02)
for p,prima,dopo in((n(t1),a[n(t1):n(t1)+c],None),):m[p:p+c]=prima*np.linspace(1,0,c)[:,None]+m[p:p+c]*np.linspace(0,1,c)[:,None]
p=n(t1)+v0;coda=a[n(t2)-c:n(t2)];m[p-c:p]=m[p-c:p]*np.linspace(1,0,c)[:,None]+coda*np.linspace(0,1,c)[:,None]
# voce
x=voci.carica(f);i,j=voci.pezzi(x)[0];y=np.r_[x[max(0,i-n(.03)):j+n(.2)],np.zeros(n(.05))].astype(float);A=y[n(ini):n(fa)].copy();Bv=y[n(da):].copy()
for z,r in((A,.07),(Bv,.12)):z[:n(.015)]*=np.linspace(0,1,n(.015));z[-n(r):]*=np.linspace(1,0,n(r))
v=np.zeros(len(m));s=n(23.98);v[s:s+len(A)]+=A;b=n(24.76+D);v[b:b+len(Bv)]+=Bv;print('NUTRIA finisce',23.98+fa-ini,'colpo FIGHT',24.78+D)
z=abs(v[v!=0]);v*=.24/np.sqrt((v[abs(v)>z.max()*.05]**2).mean());v=np.where(abs(v)>.7,np.sign(v)*(.7+.25*np.tanh((abs(v)-.7)/.25)),v)
fine=24.76+D+len(Bv)/SR;T=np.arange(len(m))/SR;duck=np.interp(T,[24.0,24.25,24.74+D,24.78+D,25.0+D,fine,fine+.5],[1,.5,.5,.95,.5,.5,1])       # il colpo resta forte, poi giu'
eco=np.zeros(len(v))
for d,w in((.06,.16),(.11,.10)):eco[n(d):]+=v[:-n(d)]*w
m=m*duck[:,None]+(v*.95+eco)[:,None];m.astype(np.float32).tofile('/tmp/nuovi/audio/m.f32')
P=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','yuv420p','-s','1280x720','-r','24','-i','-','-f','f32le','-ar',str(SR),'-ac','2','-i','/tmp/nuovi/audio/m.f32','-map','0:v','-map','1:a','-c:v','libx264','-preset','slow','-crf',crf,'-maxrate','9M','-bufsize','9M','-profile:v','high','-level','3.1','-pix_fmt','yuv420p','-af','alimiter=limit=0.93','-c:a','aac','-b:a','160k','-movflags','+faststart','-map_metadata','-1',out],stdin=subprocess.PIPE)
for o in ordine:P.stdin.write(raw[o*B:(o+1)*B])
P.stdin.close();P.wait();print(out,q,'->',len(ordine))
