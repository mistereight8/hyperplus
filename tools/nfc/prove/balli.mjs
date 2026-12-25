import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
const ids=process.argv[2].split(','), passo=+(process.argv[3]||9), n=+(process.argv[4]||8), da=+(process.argv[5]||60), out=process.argv[6]||'/tmp/balli.jpg';
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('file:///tmp/nfcm/prova-sincronia.html'); await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:60000}); await p.waitForTimeout(600);
const d=await p.evaluate(([ids,passo,n,da])=>{const cv=document.createElement('canvas');cv.width=960;cv.height=540;let T=0;performance.now=()=>T;const W=270,H=270,f=document.createElement('canvas');f.width=W*n;f.height=H*ids.length;const c=f.getContext('2d');
ids.forEach((id,j)=>{T=0;const g=NFC.crea({seme:2*j,modo:'partita',scena:'c'+j,p1:{personaggio:id,nome:'Uno'},p2:{personaggio:id==='nfc7'?'nfc8':'nfc7',nome:'Due'}});const s=g.stato();s.round=[{vincitore:1,ko:true,vite:[500,0]}];s.punti=[2,0];s.risultato={vincitore:1};s.fase='lotta';NFC.disegna(cv,s);s.tick++;s.giocatori[1].vita=0;s.fase='fine';T=1;NFC.disegna(cv,s);
for(let k=0;k<n;k++){T=1+(da+k*passo)/0.06;NFC.disegna(cv,s);c.drawImage(cv,20,0,480,540,k*W,j*H,W*480/540*1.0,H);}});return f.toDataURL('image/jpeg',.85);},[ids,passo,n,da]);
fs.writeFileSync(out,Buffer.from(d.split(',')[1],'base64'));await b.close();
