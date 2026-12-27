// sfida vera: due pagine come due Mac, collegate tra loro, con animazione di apertura, sigla saltata da uno solo, scelta, incontro
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs'; import path from 'path';
const DIR=process.env.NFCDIR||'/home/claude/hyperplus/Resources/nfc',tipi={'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),p=path.join(DIR,u);if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':tipi[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r)}).listen(0);await new Promise(r=>srv.on('listening',r));
const PORTA=srv.address().port,script=fs.readFileSync(DIR+'/hyper-scripts.txt','utf8').split('\n').filter(x=>x&&x[0]!=='#');
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const att=ms=>new Promise(r=>setTimeout(r,ms)),P=[];
const disp={p1:['01-nane','nfc46','nfc59','nfc60'],p2:['01-nane','nfc42','nfc56','nfc63']};
for(const me of[1,2]){const x=await b.newContext({viewport:{width:640,height:360}}),p=await x.newPage();p.err=[];p.msg={};p.on('pageerror',e=>p.err.push(e.message));
 await p.exposeFunction('__posta',o=>{p.msg[o.t]=(p.msg[o.t]||0)+1;if(o.t==='rete'){const z=P[2-me];if(z)setTimeout(()=>z.evaluate(d=>window.NFCHost&&NFCHost.recv(d),o.d).catch(()=>{}),4)}});
 await p.addInitScript(([m,s])=>{window.NFC_MATCH=m;window.NFC_SCRIPTS=s;window.NFC_TEST_SEND=o=>window.__posta(JSON.parse(JSON.stringify(o)))},[{muto:true,seme:4711,scena:'c1',modo:'partita',me,online:true,ritardo:2,p1:{personaggio:'nfc46',nome:'Giulio'},p2:{personaggio:'nfc42',nome:'Alessandra'},scelta:disp},script]);P.push(p)}
await Promise.all(P.map(p=>p.goto(`http://localhost:${PORTA}/hyper-host.html`)));
const info=p=>p.evaluate(()=>{const i=NFCHost.info();return{f:i.f,intro:i.intro,sigla:i.sigla,inc:i.incontro,fin:i.finita,chi:i.chi,r:i.riallineamenti,scena:i.stato&&(i.stato.scena||(i.stato.s&&i.stato.s.scena)),k:i.impronte&&Object.keys(i.impronte).length}});
const fino=async(fn,ms,n)=>{const t=Date.now();for(;;){const a=[await info(P[0]),await info(P[1])];if(fn(a))return a;if(Date.now()-t>ms){console.log('SCADUTO',n,JSON.stringify(a));return a}await att(150)}};
const foto=n=>Promise.all(P.map((p,i)=>p.screenshot({path:`/tmp/sfida/due-${n}-${i+1}.jpg`,type:'jpeg'})));
await att(1500);await foto('apertura');let a=await fino(a=>a[0].sigla&&a[1].sigla,90000,'sigla');console.log('sigla su tutti e due',JSON.stringify(a));await att(2500);await foto('sigla');
await P[0].keyboard.press('Space');a=await fino(a=>a[0].intro&&a[1].intro,15000,'fine sigla');console.log('saltata da uno, finita per tutti e due',a[0].intro,a[1].intro);
await fino(a=>a[0].f>20&&a[1].f>20,90000,'scelta');await foto('scelta');
await P[0].keyboard.press('KeyJ',{delay:150});await att(500);await P[1].keyboard.press('KeyJ',{delay:150});a=await fino(a=>a[0].inc&&a[1].inc,60000,'incontro');console.log('incontro',JSON.stringify(a));await att(2500);await foto('incontro');
for(let i=0;i<40;i++){const k=['KeyJ','KeyK','KeyD','KeyA','KeyL'][i%5];await P[i%2].keyboard.press(k,{delay:120});}
await att(500);const imp=await Promise.all(P.map(p=>p.evaluate(()=>NFCHost.info().impronte)));let u=0,d=0;for(const k in imp[0])if(imp[1][k]!==undefined){u++;if(imp[0][k]!==imp[1][k])d++}
a=[await info(P[0]),await info(P[1])];console.log('impronte in comune',u,'diverse',d,JSON.stringify(a),'errori',JSON.stringify([P[0].err,P[1].err]));await b.close();srv.close();
