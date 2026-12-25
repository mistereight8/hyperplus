import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
// zoom.mjs id  pose:azione:tNum,...  -> /tmp/zoom.jpg
const id=process.argv[2];const out=process.argv[3]||'/tmp/zoom.jpg';
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('file:///tmp/nfcm/prova-sincronia.html'); await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:60000}); await p.waitForTimeout(500);
const d=await p.evaluate((id)=>{const N=NFC,W=460,H=470,cols=5,f=document.createElement('canvas');const m=N.tempi[id],A=m[1].attive[0][0];
const v=[{},{azione:1,t:A-6},{azione:1,t:A-3},{azione:1,t:A+1},{azione:1,t:A+6},{azione:1,t:A+12},{azione:1,t:A+1,pose:1,basso:true,piega:6},{azione:1,t:A+1,pose:2,y:120},{piega:6,basso:true},{andatura:6,passi:60},{andatura:6,passi:120},{andatura:6,passi:180},{azione:0,t:7},{colpito:10,stordito:12},{y:160,vy:10}];
f.width=W*cols;f.height=H*Math.ceil(v.length/cols);const c=f.getContext('2d');c.fillStyle='#54708a';c.fillRect(0,0,9999,9999);
v.forEach((q,k)=>{const g=N.crea({seme:2,modo:'partita',scena:'c1',p1:{personaggio:id,nome:'U'},p2:{personaggio:'nfc7',nome:'D'}});const s=g.stato(),g0=s.giocatori[0],base={x:0,y:0,vy:0,azione:-1,t:0,pose:0,senzaOmbra:true,senzaScia:true,andatura:0,passi:0,verso:1};
c.save();c.translate((k%cols)*W+W*.42,Math.floor(k/cols)*H+H-20);c.scale(.82,.82);c.translate(0,-N.terra);N.figura(c,Object.assign({},s,{fase:'lotta',tick:40}),Object.assign({},g0,base,q),0);c.restore();});return f.toDataURL('image/jpeg',.9);},id);
fs.writeFileSync(out,Buffer.from(d.split(',')[1],'base64'));await b.close();
