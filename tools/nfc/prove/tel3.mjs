import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs';
const T = { html: 'text/html', js: 'text/javascript', jpg: 'image/jpeg', mp4: 'video/mp4', mp3: 'audio/mpeg' };
http.createServer((q, r) => { const f = '/home/claude/artefatto' + decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html'); if (!fs.existsSync(f)) { console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(8795);
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0,300)));
await p.goto('http://localhost:8795/index.html'); await p.waitForFunction(() => !document.getElementById('cpu').disabled, null, { timeout: 60000 });
await p.click('#cpu'); await p.waitForFunction(() => window.NFCHost && NFCHost.info().stato, null, { timeout: 90000 }); 
const st = () => p.evaluate(() => { const i = NFCHost.info(), s = i.stato && i.stato.s; return s ? { f: s.fase, t: s.tempo, az: s.giocatori[0].azione, su: s.giocatori[0].super, inc: i.incontro } : { sigla: i.sigla, intro: i.intro, fase: i.stato && i.stato.c && i.stato.c.fase }; });
for (let i = 0; i < 60; i++) { const s = await st(); if (s.f === 'lotta') break; await p.keyboard.press('KeyJ', { delay: 90 }); await p.waitForTimeout(700); if (i === 59) console.log('mai partito', s); }
console.log(JSON.stringify(await st())); await p.screenshot({ path: '/tmp/tf1.png' });
const tocca = async (k) => { const r = await p.evaluate((k) => { const q = document.querySelector('i[data-k="' + k + '"]').getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, k); await p.touchscreen.tap(r[0], r[1]); };
await tocca('KeyU'); await p.waitForTimeout(250); await p.screenshot({ path: '/tmp/tf2.png' });
const esito = {};
for (const [k, az] of [['KeyL', 2], ['KeyO', 3], ['KeyU', 4]]) { esito[k] = 0;
 for (let n = 0; n < 8; n++) { await p.evaluate(() => NFCHost._altera(q => { const s = q.s || q.l && q; const g = s.giocatori; g[0].super = 100; g[0].vita = g[1].vita = 1000; g[0].azione = -1; g[0].stordito = g[0].colpito = 0; g[0].x = 500; g[1].x = 1500; s.tempo = 4000; }));
  if (!n) { await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/tf3.png' }); }
  await tocca(k); let v = false; for (let j = 0; j < 14 && !v; j++) { v = (await st()).az === az; if (!v) await p.waitForTimeout(40); } if (v) esito[k]++; await p.waitForTimeout(500); } }
console.log('partite su 8 tocchi', JSON.stringify(esito), JSON.stringify(await st())); await b.close(); process.exit();
