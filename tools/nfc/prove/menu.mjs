import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs';
const T = { html: 'text/html', js: 'text/javascript', jpg: 'image/jpeg', mp4: 'video/mp4', mp3: 'audio/mpeg' };
http.createServer((q, r) => { const f = '/home/claude/pagina-ora' + decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html'); if (!fs.existsSync(f)) { console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(8820);
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const m = process.argv[2] !== 'mac';
const p = await b.newPage(m ? { viewport: { width: 390, height: 743 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 } });
p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 300)));
const info = () => p.evaluate(() => { if (!window.NFCHost) return null; const i = NFCHost.info(); return { menu: i.menu, sigla: i.sigla, intro: i.intro, inc: i.incontro, fin: i.finita, chi: i.chi, tor: i.torneo, sc: !!NFCHost.scuola(), fase: i.stato && (i.stato.s ? i.stato.s.fase : 'scelta' + i.stato.c.fase), schermo: ['#tocco', '#fine', '#carico', '#ferma'].filter(x => getComputedStyle(document.querySelector(x)).display !== 'none').join() }; });
const foto = n => p.screenshot({ path: `/tmp/g-${n}.png` });
await p.goto('http://localhost:8820/index.html'); await p.waitForTimeout(500); await p.waitForFunction(() => /iniziare/.test(document.querySelector('.invito').textContent), null, { timeout: 60000 }); await foto('0inizio');
if (m) await p.touchscreen.tap(200, 400); else await p.keyboard.press('Enter');
await p.waitForTimeout(3000); console.log('sigla', JSON.stringify(await info())); await foto('1sigla');
if (process.argv[3] === 'lunga') { await p.waitForFunction(() => NFCHost.info().menu, null, { timeout: 40000 }); await p.waitForTimeout(120); await foto('2entra'); } else if (m) await p.touchscreen.tap(200, 400); else await p.keyboard.press('Enter');
await p.waitForTimeout(1200); console.log('menu', JSON.stringify(await info())); await foto('2menu');
for (const id of ['cpu', 'torneo', 'plotter', 'scuola']) {
  if (m) await p.evaluate(id => document.querySelector(`[data-modo=${id}]`).click(), id);
  else { for (let k = 0; k < { cpu: 0, torneo: 1, plotter: 1, scuola: 1 }[id]; k++) await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter', { delay: 700 }); }
  await p.waitForTimeout(2500); console.log(id, JSON.stringify(await info())); await foto('3' + id);
  if (id === 'cpu') { for (let k = 0; k < 40; k++) { const i = await info(); if (i.fase === 'lotta') break; await p.keyboard.press('KeyJ', { delay: 80 }); await p.waitForTimeout(500); } console.log('  in partita', JSON.stringify(await info())); await foto('4partita'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await foto('5pausa'); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(800); console.log('  esc ->', JSON.stringify(await info()));
}
await foto('6ritorno'); await b.close(); process.exit();
