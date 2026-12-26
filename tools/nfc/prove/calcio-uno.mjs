import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
const id=process.argv[2]||'nfc47',out=process.argv[3]||'/tmp/lm.jpg';
const dir='/home/claude/hyperplus/Resources/nfc';const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const scr=fs.readFileSync(dir+'/hyper-scripts.txt','utf8').split('\n').filter(x=>x&&x[0]!=='#');const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(`window.requestAnimationFrame=function(){return 0;};window.webkit={messageHandlers:{nfc:{postMessage(){}}}};window.NFC_MATCH={seme:1,me:1,online:false,sigla:false,modo:'partita',muto:true,p1:{personaggio:'nfc3',nome:'A'},p2:{personaggio:'nfc4',nome:'B'}};window.NFC_SCRIPTS=${JSON.stringify(scr)};`);
await p.goto('file://'+dir+'/hyper-host.html');await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:60000});await p.waitForTimeout(500);
const d=await p.evaluate(async id=>{const N=NFC,W=500,H=620,f=document.createElement('canvas');f.width=W*4;f.height=H*3;const c=f.getContext('2d');c.fillStyle='#54708a';c.fillRect(0,0,9999,9999);const A=N.tempi[id][1].attive[0],R=N.tempi[id][1];
const g=N.crea({seme:2,modo:'partita',scena:'c1',p1:{personaggio:id,nome:'U'},p2:{personaggio:'nfc7',nome:'D'}});const s=g.stato(),g0=s.giocatori[0];if(N.prepara)N.prepara(s);
const ts=[[A[0]-6,1],[A[0]-3,1],[A[0]-1,1],[A[0]+1,1],[A[0]-4,2],[A[0]-2,2],[A[0]+1,2],[A[1]+4,2],[A[0]-2,0],[A[0]+1,0],[A[1]+3,0],[2,0]];
for(let r=0;r<2;r++){ts.forEach(([t,po],q)=>{const x=q%4,y=q/4|0;c.save();c.beginPath();c.rect(x*W,y*H,W,H);c.clip();if(!r){}c.fillStyle='#54708a';c.fillRect(x*W,y*H,W,H);c.translate(x*W+W*.36,y*H+H-14);c.scale(1.08,1.08);c.translate(0,-N.terra);N.figura(c,Object.assign({},s,{fase:'lotta',tick:40}),Object.assign({},g0,{x:0,y:po===2?60:0,vy:po===2?-3:0,azione:1,t,pose:po,basso:po===1,piega:po===1?6:0,senzaOmbra:true,senzaScia:true,andatura:0,passi:0,verso:1}),0);c.restore();c.fillStyle='#fff';c.font='18px Arial';c.fillText('t'+t,x*W+6,y*H+20);});await new Promise(r=>setTimeout(r,300));}
return [f.toDataURL('image/jpeg',.92),JSON.stringify(R)];},id);console.log(d[1]);
fs.writeFileSync(out,Buffer.from(d[0].split(',')[1],'base64'));await b.close();
