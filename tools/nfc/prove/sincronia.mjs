import fs from 'fs';
import pw from '/opt/npm-tools/node_modules/playwright/index.js';
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const dir=process.env.NFCDIR||'/home/claude/hyperplus/Resources/nfc',scr=fs.readFileSync(dir+'/hyper-scripts.txt','utf8').split('\n').filter(x=>x&&x[0]!=='#');
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(`window.requestAnimationFrame=function(){return 0;};window.webkit={messageHandlers:{nfc:{postMessage(){}}}};window.NFC_MATCH={seme:1,me:1,online:false,sigla:false,modo:'partita',muto:true,p1:{personaggio:'nfc3',nome:'A'},p2:{personaggio:'nfc4',nome:'B'}};window.NFC_SCRIPTS=${JSON.stringify(scr)};`);
await p.goto('file://'+dir+'/hyper-host.html');await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:90000});
console.log(await p.evaluate(()=>{const N=NFC,ids=N.personaggi.map(x=>x.id);let div=0,sf=0,sfW=0,no=0,neg=0,fuori=0,camb=0;for(let q=0;q<40;q++){const op={seme:900+q*31,modo:'partita',scena:'c'+(90-q*2%91),p1:{personaggio:ids[(q*5+3)%ids.length]},p2:{personaggio:ids[ids.length-1-q%20]}},g=N.crea(op),h=N.crea(op);let z=q+5,k=0;const rnd=()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296;};let a=0,c=0,st=0;
while(!g.stato().risultato&&k<30000){if(k%6===0){a=(rnd()<.6?(q%2?2:1):0)|(rnd()<.6?[16,32,80,96,48][Math.floor(rnd()*5)]:0);c=(rnd()<.5?1:0)|(rnd()<.4?[16,32,80,96][Math.floor(rnd()*4)]:rnd()<.3?128:0);}g.passo(a,c);h.passo(a,c);k++;if(k%211===0){const x=JSON.parse(JSON.stringify(g.stato()));h.carica(x);}const s=g.stato();if(s.sfonda&&s.sfonda.t===1)sf++;if(s.sfonda&&s.sfonda.t===41&&s.scena===s.sfonda.a)camb++;if(!s.sfonda&&s.giocatori.some(y=>y.x<200||y.x>1720))fuori++;if(s.giocatori.some(y=>y.vita<0))neg++;}
if(JSON.stringify(g.stato())!==JSON.stringify(h.stato()))div++;if(!g.stato().risultato)no++;}return {div,sf,camb,no,neg,fuori};}));await b.close();
