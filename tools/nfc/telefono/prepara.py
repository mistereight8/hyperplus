#!/usr/bin/env python3
# Prepara la cartella del gioco per il telefono (Hyper+ Connect): connect/hub/nfc, che il Hub serve su /nfc/. Non va in git: si rifa' da qui.
#   python3 tools/nfc/telefono/prepara.py [destinazione]
import glob,hashlib,json,os,re,shutil,subprocess,sys
Q=os.path.dirname(os.path.abspath(__file__));B=os.path.abspath(Q+'/../../..');R=B+'/Resources/nfc';D=sys.argv[1] if len(sys.argv)>1 else B+'/connect/hub/nfc'
os.makedirs(D,exist_ok=True)
for x in os.listdir(D):
    if x!='.gitignore':(shutil.rmtree if os.path.isdir(D+'/'+x) else os.remove)(D+'/'+x)
FUORI=re.compile(r'(^hyper-(invito|rifiuto|host)\.html|^hyper-pixel\.js|^demo/rifiuto|(^|/)\.)')
for f in glob.glob(R+'/**/*',recursive=True):
    r=os.path.relpath(f,R)
    if os.path.isfile(f) and not FUORI.search(r):os.makedirs(os.path.dirname(D+'/'+r),exist_ok=True);shutil.copyfile(f,D+'/'+r)
# il programma ospite sta scritto dentro la pagina di Hyper+: qui diventa un file, cosi' la pagina non ha programmi in linea
h=open(R+'/hyper-host.html',encoding='utf-8').read()
open(D+'/host.js','w',encoding='utf-8').write(max(re.findall(r'<script>(.*?)</script>',h,re.S),key=len).strip('\n')+'\n')
# Ostaria o Dotrina: lo stesso programma della pagina di Hyper+, che carica i file dell'uno o dell'altro. Le voci non fanno aspettare la copertina
m=[x for x in re.findall(r'<script>(.*?)</script>',h.replace('<\\/script>','<\\/SCRIPT>'),re.S) if 'NFC_FILE = ' in x and len(x)<9000];assert len(m)==1 and ' voci.js ' in m[0]
open(D+'/modo.js','w',encoding='utf-8').write(m[0].replace('<\\/SCRIPT>','<\\/script>').replace(' voci.js ',' ').strip('\n')+'\n')
for f in('index.html','telefono.js','tocco.js'):shutil.copyfile(Q+'/'+f,D+'/'+f)
shutil.copyfile(B+'/tools/nfc/solo/solo.js',D+'/solo.js')
e=subprocess.run([sys.executable,B+'/tools/nfc/solo/elenco.py',R],check=True,capture_output=True,text=True,encoding='utf-8').stdout
# immagini chieste tutte insieme alla partenza: quello che arriva dopo (nutrie nuove, dei, sfondi grandi) si scarica quando serve
def parte(r):return re.search(r'\.(png|jpe?g)$',r) and not re.search(r'^(nuovi|dio|demo)/|/arena\.jpg$|^personaggi/nfc(7[2-9]|[89]\d|\d{3})/',r)
a=sorted(r for r in(os.path.relpath(f,R) for f in glob.glob(R+'/**/*',recursive=True)) if parte(r))
open(D+'/solo-elenco.js','w',encoding='utf-8').write(e+'window.NFC_SOLO.avvio = '+json.dumps(a)+';\n')
# il nome della versione viene dal contenuto: il telefono tiene i file finche' non cambia
m=hashlib.sha256();n=t=0
for r in sorted(os.path.relpath(f,D) for f in glob.glob(D+'/**/*',recursive=True) if os.path.isfile(f)):
    b=open(D+'/'+r,'rb').read();m.update(r.encode()+b'\0'+hashlib.sha256(b).digest());n+=1;t+=len(b)
open(D+'/versione','w').write(m.hexdigest()[:12])
print(m.hexdigest()[:12],n,'file',round(t/1e6),'MB; alla partenza',len(a),'immagini',round(sum(os.path.getsize(R+'/'+r) for r in a)/1e6,1),'MB')
