import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs';
const T = { html: 'text/html', js: 'text/javascript', jpg: 'image/jpeg', mp4: 'video/mp4', mp3: 'audio/mpeg' };
http.createServer((q, r) => { const f = '/home/claude/artefatto' + decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html'); if (!fs.existsSync(f)) { console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(8814);
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0,300)));
await p.goto('http://localhost:8814/index.html'); await p.waitForFunction(() => !document.getElementById('cpu').disabled, null, { timeout: 60000 });
await p.click('#cpu'); await p.waitForFunction(() => window.NFCHost && NFCHost.info().stato, null, { timeout: 90000 }); 
const st = () => p.evaluate(() => { const i = NFCHost.info(), s = i.stato && i.stato.s; return s ? { f: s.fase, t: s.tempo, az: s.giocatori[0].azione, su: s.giocatori[0].super, inc: i.incontro } : { sigla: i.sigla, intro: i.intro, fase: i.stato && i.stato.c && i.stato.c.fase }; });
for (let i = 0; i < 60; i++) { const s = await st(); if (s.f === 'lotta') break; await p.keyboard.press('KeyJ', { delay: 90 }); await p.waitForTimeout(700); if (i === 59) console.log('mai partito', s); }
console.log(JSON.stringify(await st())); await p.screenshot({ path: '/tmp/tf1.png' });

await p.evaluate(()=>{window.__c=setInterval(()=>{},1e9);NFCHost._altera&&NFCHost._altera(x=>{const s=x.s||x;if(!s.giocatori)return;s.giocatori[0].vita=60;});});
let n=0,visto=0;for(let i=0;i<240&&n<7;i++){const q=await p.evaluate(()=>{const f=NFCHost.info(),s=f.stato&&f.stato.s;return {r:!!f.replay,f:s&&s.fase,v:s&&s.giocatori.map(g=>g.vita),n:s&&s.round.length};});
if(i%20==0)console.log(JSON.stringify(q));if(q.f==='round'&&!q.r)await p.evaluate(()=>NFCHost._altera(x=>{const s=x.s||x;if(!s.giocatori)return;s.giocatori[0].vita=60;}));
if(q.r){visto=1;await p.screenshot({path:'/tmp/rx'+n+'.png'});n++;await p.waitForTimeout(150);}else{if(visto){await p.waitForTimeout(500);await p.screenshot({path:'/tmp/rx'+n+'.png'});n++;break;}await p.waitForTimeout(250);}}
console.log('foto',n);await b.close();process.exit();