// scene costruite: nonna, grida, conto alla rovescia, colpo di grazia, spareggio
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.stack)); await p.goto('file:///tmp/nfcm/prova-sincronia.html'); await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:90000}); await p.waitForTimeout(400);
const d=await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=1920;cv.height=1080;const f=document.createElement('canvas');f.width=1800;f.height=1530;const c=f.getContext('2d');let q=0;
const foto=()=>{c.drawImage(cv,(q%2)*900,Math.floor(q/2)*510,900,506);q++;};
const nuovo=(sc,m)=>NFC.crea({seme:41,modo:m||'partita',scena:sc,p1:{personaggio:'nfc46',nome:'Giulio'},p2:{personaggio:'nfc22',nome:'CPU'}});
let g=nuovo('c0'),s=g.stato();const vai=(n)=>{for(let i=0;i<n;i++){g.avanza?g.avanza(0,0):g.passo(0,0);}};
window.K=Object.keys(g);
vai(200);s=g.stato();const vivo=s;NFC.disegna(cv,s);s.tick++;s.giocatori[1].vita-=200;s.giocatori[1].colpito=14;NFC.disegna(cv,s);
const pl=NFC.pubblico.stato();pl.voce={j:0,t:s.tick,f:"Te si mojo come un arnato!"};pl.nonna={t:s.tick,f:"MAGNA, CHE TE SI SECO!"};for(let i=0;i<40;i++){s.tick++;NFC.disegna(cv,s);}foto();
s.tempo=60*4+30;NFC.disegna(cv,s);foto();
s.fase='chiudi';s.attesa=100;s.win=0;for(let i=0;i<20;i++){s.tick++;s.attesa--;NFC.disegna(cv,s);}foto();
s.fase='round';s.spareggio=1;s.attesa=85;s.tick++;NFC.disegna(cv,s);for(let i=0;i<26;i++){s.tick++;s.attesa--;NFC.disegna(cv,s);}foto();
s.fase='lotta';s.tempo=3000;s.giocatori[0].super=43;NFC.vuota={g:0,t:performance.now()};s.tick++;NFC.vuota.t=performance.now();NFC.disegna(cv,s);NFC.vuota.t=performance.now()-200;NFC.disegna(cv,s);foto();
s.fase='esito';s.attesa=121;s.round=[{vincitore:1,vite:[1,0]},{vincitore:2,vite:[0,1]},{vincitore:0,vite:[0,0],ko:true}];s.punti=[1,1];s.spareggio=0;for(let i=0;i<64;i++){s.tick++;s.attesa--;NFC.disegna(cv,s);}foto();
return f.toDataURL('image/jpeg',.88);});fs.writeFileSync('/tmp/vedi.jpg',Buffer.from(d.split(',')[1],'base64'));console.log(await p.evaluate(()=>K));await b.close();
