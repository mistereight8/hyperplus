// figure in guardia su fondo trasparente, per le versioni a pixel: node pose.mjs /tmp/px
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
const fuori=process.argv[2],dir='/home/claude/hyperplus/Resources/nfc',b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const scr=fs.readFileSync(dir+'/hyper-scripts.txt','utf8').split('\n').filter(x=>x&&x[0]!=='#'),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(`window.requestAnimationFrame=function(){return 0;};window.webkit={messageHandlers:{nfc:{postMessage(){}}}};window.NFC_MATCH={seme:1,me:1,online:false,sigla:false,modo:'partita',muto:true,p1:{personaggio:'nfc3',nome:'A'},p2:{personaggio:'nfc4',nome:'B'}};window.NFC_SCRIPTS=${JSON.stringify(scr)};`);
await p.goto('file://'+dir+'/hyper-host.html');await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:60000});await p.waitForTimeout(400);
const ids=await p.evaluate(()=>NFC.personaggi.map(x=>x.id));fs.writeFileSync(fuori+'/ids.json',JSON.stringify(ids));
for(const id of ids){const d=await p.evaluate(async id=>{const N=NFC,cv=document.createElement('canvas');cv.width=720;cv.height=640;const c=cv.getContext('2d');
 const g=N.crea({seme:2,modo:'partita',scena:'c1',p1:{personaggio:id,nome:'U'},p2:{personaggio:id==='nfc7'?'nfc8':'nfc7',nome:'D'}}),s=g.stato(),g0=s.giocatori[0];if(N.prepara)N.prepara(s);
 for(let k=0;k<3;k++){c.clearRect(0,0,720,640);c.save();c.translate(360,620);c.translate(0,-N.terra);N.figura(c,Object.assign({},s,{fase:'lotta',tick:40}),Object.assign({},g0,{x:0,y:0,vy:0,senzaOmbra:true,senzaScia:true,andatura:0,passi:0,verso:1}),0);c.restore();await new Promise(r=>setTimeout(r,200));}
 return cv.toDataURL('image/png');},id);fs.writeFileSync(`${fuori}/${id}.png`,Buffer.from(d.split(',')[1],'base64'));}
await b.close();console.log(ids.length);
