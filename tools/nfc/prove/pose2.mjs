import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
const ids=process.argv[2].split(',');
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('file:///tmp/nfcm/prova-sincronia.html'); await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:60000}); await p.waitForTimeout(600);
const d=await p.evaluate((ids)=>{const N=window.NFC,cols=10,W=300,H=300,f=document.createElement('canvas');f.width=W*cols;f.height=H*ids.length;const c=f.getContext('2d');c.fillStyle='#345';c.fillRect(0,0,9999,9999);if(!N.figura)return 'NO '+Object.keys(N).join();
ids.forEach((id,j)=>{const g=NFC.crea({seme:2*j,modo:'partita',scena:'c1',p1:{personaggio:id,nome:'Uno'},p2:{personaggio:'nfc7',nome:'Due'}});const s=g.stato(),g0=s.giocatori[0];const base={x:0,y:0,vy:0,azione:-1,t:0,pose:0,senzaOmbra:true,senzaScia:true,andatura:0,passi:0,verso:1};
const m=N.tempi[id];const mid=k=>m[k].attive[0][0]+1;
[{},{azione:0,t:mid(0)},{azione:0,t:3},{azione:1,t:mid(1)},{azione:1,t:mid(1)-6},{azione:2,t:mid(2)},{azione:3,t:mid(3)},{azione:4,t:mid(4)},{y:120,vy:0},{piega:6}].forEach((v,k)=>{c.save();c.beginPath();c.rect(k*W,j*H,W,H);c.clip();c.translate(k*W+W/2,j*H+H-14);c.scale(.47,.47);c.translate(0,-N.terra);N.figura(c,Object.assign({},s,{fase:'lotta',tick:40}),Object.assign({},g0,base,v),0);c.restore();});});return f.toDataURL('image/jpeg',.85);},ids);
if(d.startsWith('NO'))console.log(d);else fs.writeFileSync('/tmp/pose.jpg',Buffer.from(d.split(',')[1],'base64'));await b.close();
