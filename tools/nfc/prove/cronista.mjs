import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('file:///tmp/nl/prova-sincronia.html'); await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:90000}); for(const f of ['cronista','replay'])await p.addScriptTag({path:'/tmp/nfcm/'+f+'.js'});
const r=await p.evaluate(()=>{const N=NFC,ids=N.personaggi.map(x=>x.id),out=[];const cv=document.createElement('canvas');cv.width=960;cv.height=540;const c=cv.getContext('2d');let foto=null,dette=0,rep=[];
let orig=c.fillText.bind(c);const viste=[];
for(let q=0;q<8;q++){const op={seme:300+q*7,modo:'partita',scena:'c'+q,cpu:2,difficolta:2,p1:{personaggio:ids[(q*5+3)%48],nome:'A'},p2:{personaggio:ids[(q*11+9)%48],nome:'B'}};const g=N.crea(op),R=HyperReplay.crea(N,op);let z=q+5,k=0;const rnd=()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296;};let com=0,detti=[],ult='';
while(!g.stato().risultato&&k<20000){const s=g.stato(),a=s.giocatori[0],e=s.giocatori[1];if(k%7===0)com=(rnd()<.7?(a.x<e.x?2:1):8)|(rnd()<.6?[16,32,64,48][Math.floor(rnd()*4)]:0);R.prima(s,com,0);g.passo(com,0);const t=g.stato();R.dopo(t);
c.setTransform(.5,0,0,.5,0,0);c.fillText=(x)=>{if(x.length>ult.length||x.indexOf(ult.slice(0,8))!==0){if(x.slice(0,8)!==ult.slice(0,8))detti.push(t.tick+': '+x);else detti[detti.length-1]=detti[detti.length-1].split(': ')[0]+': '+x;}ult=x;};N.cronista.disegna(c,t);k++;}
c.fillText=orig;dette+=detti.length;out.push([g.stato().round.length+' round',k,detti.length,detti.slice(0,q<3?40:4)]);
const s=g.stato();rep.push([s.round[s.round.length-1].ko,R.parti(()=>{})]);}
return {out,rep,dette};});console.log(JSON.stringify(r,null,0).replace(/","/g,'"\n  "'));await b.close();
