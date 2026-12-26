// tutti i personaggi in grande: node tutti48.mjs <calcio|pugno> -> /tmp/v-<tipo>-N.jpg (12 per foglio)
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
const tipo=process.argv[2]||'calcio';
const dir='/home/claude/hyperplus/Resources/nfc';const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const scr=fs.readFileSync(dir+'/hyper-scripts.txt','utf8').split('\n').filter(x=>x&&x[0]!=='#');const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(`window.requestAnimationFrame=function(){return 0;};window.webkit={messageHandlers:{nfc:{postMessage(){}}}};window.NFC_MATCH={seme:1,me:1,online:false,sigla:false,modo:'partita',muto:true,p1:{personaggio:'nfc3',nome:'A'},p2:{personaggio:'nfc4',nome:'B'}};window.NFC_SCRIPTS=${JSON.stringify(scr)};`);
await p.goto('file://'+dir+'/hyper-host.html');await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:60000});await p.waitForTimeout(500);
const n=await p.evaluate(()=>NFC.personaggi.length);
for(let f=0;f*8<n;f++){const d=await p.evaluate(async([f,tipo])=>{const N=NFC,ids=N.personaggi.map(x=>x.id).slice(f*8,f*8+8),W=310,H=360,k=6,cv=document.createElement('canvas');cv.width=W*k;cv.height=H*4;const c=cv.getContext('2d');const az=tipo==='calcio'?1:0;
 for(let giro=0;giro<2;giro++){ids.forEach((id,q)=>{const A=N.tempi[id][az].attive[0],a=A[0];const g=N.crea({seme:2,modo:'partita',scena:'c1',p1:{personaggio:id,nome:'U'},p2:{personaggio:id==='nfc7'?'nfc8':'nfc7',nome:'D'}});const s=g.stato(),g0=s.giocatori[0];if(N.prepara&&!giro)N.prepara(s);
  [a-3,a-1,a+1].forEach((t,j)=>{const x=(q%2)*3+j,y=q>>1;c.save();c.beginPath();c.rect(x*W,y*H,W,H);c.clip();c.fillStyle=q%2?'#5f7d92':'#54708a';c.fillRect(x*W,y*H,W,H);c.translate(x*W+W*.33,y*H+H-10);c.scale(.68,.68);c.translate(0,-N.terra);N.figura(c,Object.assign({},s,{fase:'lotta',tick:40}),Object.assign({},g0,{x:0,y:0,vy:0,azione:az,t:Math.max(1,t),pose:0,senzaOmbra:true,senzaScia:true,andatura:0,passi:0,verso:1}),0);c.restore();c.fillStyle='#fff';c.font='15px Arial';if(!j)c.fillText(id+' '+N.dati[id].nome,x*W+5,y*H+17);});});await new Promise(r=>setTimeout(r,250));}
 return cv.toDataURL('image/jpeg',.9);},[f,tipo]);fs.writeFileSync(`/tmp/v-${tipo}-${f}.jpg`,Buffer.from(d.split(',')[1],'base64'));}
await b.close();
