#!/usr/bin/env python3
# Pagina di prova nel browser (artefatto): il gioco per telefono di prepara.py, con le immagini in pacchetti di testo che si caricano quando servono.
#   python3 artefatto.py <radice con Resources/nfc> <destinazione>      di solito la radice e' l'installabile, che non ha l'ufficio
import base64,glob,json,os,re,shutil,subprocess,sys
Q=os.path.dirname(os.path.abspath(__file__));A=os.path.abspath(sys.argv[1]);D=os.path.abspath(sys.argv[2]);T=D+'-albero'
shutil.rmtree(T,True);shutil.rmtree(D,True);os.makedirs(T+'/tools/nfc');os.symlink(A+'/Resources',T+'/Resources');shutil.copytree(Q,T+'/tools/nfc/telefono');shutil.copytree(Q+'/../solo',T+'/tools/nfc/solo')
subprocess.run([sys.executable,T+'/tools/nfc/telefono/prepara.py',D],check=True);shutil.rmtree(T)
def leggi(f):return open(D+'/'+f,encoding='utf-8').read()
def scrivi(f,s):open(D+'/'+f,'w',encoding='utf-8').write(s)
def cambia(s,a,b):
    if s.count(a)!=1:sys.exit('non trovo una volta sola: '+a[:70])
    return s.replace(a,b)
# la copertina la usa anche un foglio di stile: resta un file
im=sorted(os.path.relpath(f,D) for f in glob.glob(D+'/**/*',recursive=True) if re.search(r'\.(png|jpe?g)$',f) and os.path.isfile(f) and not f.endswith('demo/copertina.jpg'))
def gruppo(r):
    m=re.match(r'nuovi/(nfc\d+)',r) or re.match(r'furia/([a-z]+\d*)-',r) or re.match(r'scene/([^/]+)/arena\.',r) or re.match(r'personaggi/(nfc(?:7[2-9]|[89]\d|\d{3}))/',r)
    if m:return r.split('/')[0]+'-'+m.group(1)
    if r.startswith('dio/'):return 'dio-'+re.match(r'(c-)?\w+',r[4:]).group(0)
    return 'apertura' if r.startswith('demo/') else 'furia-'+r[6:8] if r.startswith('furia/') else ''
def testo(l):return 'Object.assign(window.NFC_IMG = window.NFC_IMG || {}, {\n'+',\n'.join('"%s": "data:image/%s;base64,%s"'%(r,'png' if r.endswith('.png') else 'jpeg',base64.b64encode(open(D+'/'+r,'rb').read()).decode()) for r in l)+'\n});\n'
G={}
for r in im:G.setdefault(gruppo(r),[]).append(r)
# i ritratti di tutti servono nella scelta: partono insieme alle nutrie
avvio=G.pop('');rit=[r for g in list(G) for r in G[g] if r.startswith('personaggi/') and r.endswith('/ritratto.png')];avvio+=rit
for g in list(G):
    G[g]=[r for r in G[g] if r not in set(rit)]
    if not G[g]:del G[g]
P=[[]];n=0
for r in avvio:
    s=os.path.getsize(D+'/'+r)
    if n+s>2.1e6:P.append([]);n=0
    P[-1].append(r);n+=s
for i,l in enumerate(P,1):scrivi('a%d.js'%i,testo(l))
# i gruppi piccoli dello stesso tipo viaggiano insieme, con un numero per nome
dove={};U=[];tipo=pm=None
for g in sorted(G,key=lambda g:(g.split('-')[0],g)):
    m=sum(os.path.getsize(D+'/'+r) for r in G[g]);t=g.split('-')[0]
    if t!=tipo or t=='furia' or pm+m>1.3e6:U.append([]);pm=0
    tipo=t;pm+=m;U[-1]+=G[g]
for i,l in enumerate(U,1):
    scrivi('p%d.js'%i,testo(l));dove.update({r:i for r in l})
for r in im:os.remove(D+'/'+r)
scrivi('p-dove.js','window.NFC_DOVE = '+json.dumps(dove,separators=(',',':'))+';\nwindow.NFC_AVVIO = %d;\n'%len(P))
s=leggi('solo-elenco.js');i=s.index('window.NFC_SOLO.avvio');scrivi('solo-elenco.js',s[:i])
# comandi a schermo: invece di chiedere le immagini una a una si caricano i pacchetti
t=leggi('tocco.js');a=t.index('  // le immagini della partenza si scaricano');b=t.index('  function parti() {')
t=t[:a]+'''  // le immagini stanno in pacchetti di testo: quelle della partenza si caricano durante la copertina, le altre quando il gioco le chiede
  var fatti = 0, pronto = false, pr = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src"), attese = {}, blobSi = null;
  Object.defineProperty(HTMLImageElement.prototype, "src", { configurable: true, get: pr.get, set: function (v) {
    var k = String(v).replace(/^\\.\\//, ""), q = window.NFC_IMG && window.NFC_IMG[k], g = !q && window.NFC_DOVE[k], im = this;
    if (!g) return pr.set.call(im, q || v);
    gruppo(g, function () { pr.set.call(im, window.NFC_IMG[k] || v); });      // se non arriva l'immagine da' errore, e il gioco la richiede
  } });
  function gruppo(g, poi) {
    if (attese[g]) return attese[g].push(poi);
    attese[g] = [poi];
    var x = document.createElement("script"), t = setTimeout(fine, 25000); x.src = "p" + g + ".js";
    function fine() { if (!attese[g]) return; clearTimeout(t); if (x.parentNode) x.parentNode.removeChild(x); alleggerisci(); var l = attese[g]; delete attese[g]; l.forEach(function (f) { f(); }); }
    x.onload = x.onerror = fine; document.body.appendChild(x);
  }
  // il testo pesa: appena arriva diventa un file in memoria. Se il telefono non lo permette resta com'era
  try { var u0 = URL.createObjectURL(new Blob([new Uint8Array([71, 73, 70, 56, 57, 97, 1, 0, 1, 0, 128, 0, 0, 0, 0, 0, 255, 255, 255, 33, 249, 4, 1, 0, 0, 0, 0, 44, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 68, 1, 0, 59])], { type: "image/gif" })), i0 = new Image(); i0.onload = function () { blobSi = true; alleggerisci(); }; i0.onerror = function () { blobSi = false; }; pr.set.call(i0, u0); } catch (e) { blobSi = false; }
  function alleggerisci() {
    if (!blobSi || !window.NFC_IMG) return;
    for (var k in window.NFC_IMG) {
      var t = window.NFC_IMG[k]; if (t.charCodeAt(0) !== 100) continue;
      var v = t.indexOf(","), b = atob(t.slice(v + 1)), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      window.NFC_IMG[k] = URL.createObjectURL(new Blob([a], { type: t.slice(5, t.indexOf(";")) }));
    }
  }
  function pacco(n, volte) {
    var x = document.createElement("script"), chiuso = false; x.src = "a" + n + ".js" + (volte ? "?" + volte : "");
    var t = setTimeout(ancora, 30000);
    function giu() { if (chiuso) return true; chiuso = true; clearTimeout(t); if (x.parentNode) x.parentNode.removeChild(x); return false; }
    function ancora() { if (giu()) return; if (volte < 4) { inizio.invito("Linea lenta, riprovo…"); setTimeout(function () { pacco(n, volte + 1); }, 1000); } else inizio.invito("Una parte non si è caricata: ricarica la pagina"); }
    x.onload = function () { if (giu()) return; alleggerisci(); fatti++; avanti(); if (fatti < NFC_AVVIO) inizio.invito("Carico le nutrie… " + Math.round(fatti / NFC_AVVIO * 100) + "%"); else { pronto = true; inizio.invito(tocca ? "Tocca per iniziare" : "Premi Invio per iniziare", true); } };
    x.onerror = ancora; document.body.appendChild(x);
  }
  var prossimo = 1; function avanti() { if (prossimo <= NFC_AVVIO) pacco(prossimo++, 0); } avanti(); avanti(); avanti();

'''+t[b:]
t=cambia(t,'  $("via").style.display = "block";                             // si esce dalla copertina e dal menu\n','')
t=cambia(t,'    $("via").style.display = i.menu && !i.sigla ? "block" : "none";\n','')
scrivi('tocco.js',t)
h=leggi('index.html')
h=cambia(h,'<script src="solo-elenco.js"></script>','<script src="p-dove.js"></script>\n<script src="solo-elenco.js"></script>')
h=cambia(h,'  <button id="via" aria-label="Torna a Hyper+"><b>‹ Hyper+</b></button>\n','  <button id="via" hidden><b></b></button>\n')
scrivi('index.html',h)
# per provare: tutte le nutrie e gli Dei aperti, il Brolo da conquistare. Gli sblocchi restano in questo browser
scrivi('telefono.js','''/* Pagina di prova: gli sblocchi restano in questo browser. All'inizio e' tutto aperto tranne el Brolo, che si conquista battendo il Cavaliere. */
(function () {
  "use strict";
  var CHIAVE = "nfc-prova-tre", c = [], v; for (var i = 54; i < 228; i++) c.push("nfc" + i);
  v = JSON.stringify({ tutti: 1, codici: c, dotrina: 0 });
  try { v = localStorage.getItem(CHIAVE) || v; } catch (e) { /* senza memoria si gioca lo stesso */ }
  window.NFC_SOLO = { salvato: [v], nome: ["Tu"], prova: false, lento: false, salva: function (t) { try { localStorage.setItem(CHIAVE, t); } catch (e) { /* come sopra */ } }, chiudi: function () { location.reload(); } };
})();
''')
t=leggi('hyper-premio.js');scrivi('hyper-premio.js',cambia(t,'"url(personaggi/" + id + "/ritratto.png)"','"url(" + (window.NFC_IMG["personaggi/" + id + "/ritratto.png"] || "") + ")"'))
os.remove(D+'/versione')
for r in glob.glob(D+'/**/*.json',recursive=True)+[D+'/hyper-scripts.txt']:os.remove(r)      # servono solo a costruire
for d,_,_ in sorted(os.walk(D),key=lambda x:-len(x[0])):
    if not os.listdir(d):os.rmdir(d)
f=[x for x in glob.glob(D+'/**/*',recursive=True) if os.path.isfile(x)];print(len(f),'file',round(sum(map(os.path.getsize,f))/1e6),'MB; partenza',len(P),'pacchetti',round(sum(os.path.getsize(D+'/a%d.js'%(i+1)) for i in range(len(P)))/1e6,1),'MB; gruppi',len(U),'il piu grande',max(os.path.getsize(D+'/p%d.js'%(i+1))//1024 for i in range(len(U))),'KB')
