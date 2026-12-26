import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs';
const [,,id,da,a,conf,out,passo='1']=process.argv;const dir='/home/claude/hyperplus/Resources/nfc';const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const scr=fs.readFileSync(dir+'/hyper-scripts.txt','utf8').split('\n').filter(x=>x&&x[0]!=='#');const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(`window.requestAnimationFrame=function(){return 0;};window.webkit={messageHandlers:{nfc:{postMessage(){}}}};window.NFC_MATCH={seme:1,me:1,online:false,sigla:false,modo:'partita',muto:true,p1:{personaggio:'nfc3',nome:'A'},p2:{personaggio:'nfc4',nome:'B'}};window.NFC_SCRIPTS=${JSON.stringify(scr)};`);
await p.goto('file://'+dir+'/hyper-host.html');await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:60000});await p.waitForTimeout(400);
const u=await p.evaluate(async([id,da,a,conf,passo])=>{const N=NFC,W=1920,H=1080,cv=document.createElement('canvas');cv.width=W;cv.height=H;const E=N.personaggi.map(p=>p.id);
 const S=HyperScelta.crea({nfc:N,seme:5,me:1,cpu:2,nomi:['Tu','CPU'],elenco1:E,elenco2:E,iniziale1:id,iniziale2:'nfc20',fisso2:null,scena:null,tempo:0,livello:2,come:{},tocco:true});
 const n=Math.ceil((a-da)/passo),cols=Math.min(6,n),w=330,h=380,m=document.createElement('canvas');m.width=cols*w;m.height=Math.ceil(n/cols)*h;const c=m.getContext('2d');let k=0;
 for(let i=0;i<a;i++){S.passo(conf&&i>60&&i<64?16:0,0);S.disegna(cv);if(i%4===0)await new Promise(r=>setTimeout(r,8));if(i>=da&&(i-da)%passo===0){c.drawImage(cv,20,200,660,760,(k%cols)*w,(k/cols|0)*h,w,h);c.fillStyle='#fff';c.font='20px Arial';c.fillText(i,(k%cols)*w+8,(k/cols|0)*h+22);k++;}}
 return m.toDataURL('image/jpeg',.88);},[id,+da,+a,conf==='ok',+passo]);fs.writeFileSync(out,Buffer.from(u.split(',')[1],'base64'));await b.close();
