#!/usr/bin/env python3
# macchina-a-parte.py CARTELLA [host] : toglie da hyper-macchina.js i due fogli in base64 (3,3 MB letti sempre) e li mette in macchina-nfc64.js / macchina-nfc65.js, chiesti solo dal livello bonus.
# Inoltre lascia la memoria del foglio originale e della tela quando non servono. CARTELLA = Resources/nfc oppure la pagina (li' l'host si chiama host.js)
import sys,re,os
D=sys.argv[1].rstrip('/')+'/';p=D+'hyper-macchina.js';t=open(p).read();n=0
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a);t=t.replace(a,b)
for i in('nfc64','nfc65'):
    m=re.search(i+r': \{ img: "(data:image/jpeg;base64,[A-Za-z0-9+/=]+)",',t);assert m,i
    open(D+'macchina-'+i+'.js','w').write('/* foglio della trasformazione di '+i+': lo chiede hyper-macchina.js (scritto da macchina-a-parte.py) */\nwindow.NFC_MACCHINA = window.NFC_MACCHINA || {}; window.NFC_MACCHINA.'+i+' = "'+m[1]+'";\n')
    t=t[:m.start()]+i+': {'+t[m.end():]
s('''  function cl(x) {''','''  // il foglio pesa: sta in un file suo e si legge solo per il livello bonus. Se manca si riprova, e intanto si vede subito il personaggio
  // scalda = fa arrivare il file; apri = lo decodifica (solo quello che serve: l'altro, se era rimasto aperto, si lascia)
  var testi = window.NFC_MACCHINA = window.NFC_MACCHINA || {}, chiesti = {}, serve = "";
  function scalda(id) {
    if (!CHI[id] || testi[id] || chiesti[id]) return;
    var k = document.createElement("script"); chiesti[id] = 1; k.src = "macchina-" + id + ".js";
    k.onload = k.onerror = function () { if (k.parentNode) k.parentNode.removeChild(k); chiesti[id] = 0; if (serve === id) decodifica(id); };
    document.body.appendChild(k);
  }
  function decodifica(id) {
    var Q = CHI[id]; if (Q.foglio || Q.tela || !testi[id]) return;
    Q.foglio = new Image(); Q.foglio.onload = function () { prepara(Q); }; Q.foglio.src = testi[id];
  }
  function lascia(Q) { if (Q.tela) { Q.tela.width = Q.tela.height = 0; Q.tela = null; } if (Q.foglio) { Q.foglio.onload = null; Q.foglio.removeAttribute("src"); Q.foglio = null; } }
  function apri(id) { serve = id; Object.keys(CHI).forEach(function (k) { if (k !== id) lascia(CHI[k]); }); scalda(id); decodifica(id); }
  function cl(x) {''')
s('''    b.width = b.height = 1;
    return (Q.tela = a);''','''    b.width = b.height = 1; foglio.onload = null; foglio.removeAttribute("src"); Q.foglio = null;      // aperto pesa 53 MB: ora c'e' la tela
    return (Q.tela = a);''')
s('''    if (!Q.foglio) { Q.foglio = new Image(); Q.foglio.onload = function () { prepara(Q); }; Q.foglio.src = Q.img; }''','''    apri(LUI);''')
s('''get finito() { return finito; }''','''get finito() { if (finito) { serve = ""; lascia(Q); } return finito; }''')
s('''window.HyperMacchina = { crea: crea };''','''window.HyperMacchina = { crea: crea, scalda: scalda, lascia: function () { serve = ""; Object.keys(CHI).forEach(function (k) { lascia(CHI[k]); }); } };''')
open(p,'w').write(t)
h=D+('host.js' if os.path.exists(D+'host.js') else 'hyper-host.html');t=open(h).read()
s('''    function apri(p1, p2, scena, livello, dopo) {
''','''    if (plotter && !M.online && window.HyperMacchina && window.HyperMacchina.scalda && haGia("nfc31")) ["nfc64", "nfc65"].forEach(window.HyperMacchina.scalda);      // intanto che si sceglie
    function apri(p1, p2, scena, livello, dopo) {
''')
s('''NFC.nuovi.sgombera([]);
''','''NFC.nuovi.sgombera([]);
    if (window.HyperMacchina && window.HyperMacchina.lascia) window.HyperMacchina.lascia();
''')
open(h,'w').write(t);print('fatto: hyper-macchina.js ora',os.path.getsize(p)//1024,'KB')
