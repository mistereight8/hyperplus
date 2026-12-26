// un personaggio in partita vera: speciali, super, presa, ballo, scelta. node mosse.mjs cosa id -> foto in /tmp/lu-*.jpg
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
const DIR = '/home/claude/hyperplus/Resources/nfc', tipi = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => { const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const script = fs.readFileSync(DIR + '/hyper-scripts.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#');
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const cosa = process.argv[2] || 'tutto', ID = process.argv[3] || 'nfc49', D = +process.argv[4] || 0;
async function apri(m, W = 1280, H = 720) { const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 400)));
  await p.addInitScript(([m, s, ID]) => { window.NFC_MATCH = Object.assign({ seme: 5, me: 1, online: false, cpu: null, difficolta: 1, sigla: false, apertura: false, modo: 'partita', p1: { personaggio: ID, nome: 'Io' }, p2: { personaggio: 'nfc7', nome: 'Renzo' }, scena: 'tv4' }, m); window.NFC_SCRIPTS = s; window.NFC_TEST_SEND = () => {};
    /* orologio a passi: ogni foto a un tick preciso */ }, [m, script, ID]);
  await p.goto(`http://localhost:${srv.address().port}/hyper-host.html`); await p.waitForFunction(() => window.NFCHost && NFCHost.info().stato, null, { timeout: 60000 }); return p; }

if (cosa === 'scelta' || cosa === 'tutto') { const ids = []; for (let i = 1; i < 54; i++) ids.push(i < 3 ? ['01-nane', '02-bepi'][i - 1] : 'nfc' + i); const p = await apri({ scelta: { p1: ids.filter((_, i) => i % 9 !== 4 && i < 49), p2: ids }, cpu: 2, come: { nfc50: 'sblocca tutte le altre nutrie (43/49)' } }, 1440, 810);
  await p.waitForTimeout(900); for (let k = 0; k < 1; k++) { await p.keyboard.press('ArrowLeft', { delay: 60 }); } await p.keyboard.press('ArrowUp', { delay: 60 }); await p.waitForTimeout(200); await p.waitForTimeout(1200); console.log(await p.evaluate(() => NFCHost.info().stato.c.c)); await p.screenshot({ path: '/tmp/lu-scelta.jpg', quality: 90, type: 'jpeg' });
  const x = await p.evaluate(() => { const G = HyperScelta.griglia; return [G.x + 4.5 * G.px, G.y + 5.5 * G.py]; }), z = 1440 / 1920; await p.mouse.click(x[0] * z, x[1] * z); await p.waitForTimeout(1500); console.log(await p.evaluate(() => NFCHost.info().stato.c.c)); await p.screenshot({ path: '/tmp/lu-scelta2.jpg', quality: 90, type: 'jpeg' }); await p.context().close(); }
if (cosa !== 'scelta') { const p = await apri({}); await p.waitForFunction(() => NFCHost.info().stato.s && NFCHost.info().stato.s.fase === 'lotta', null, { timeout: 60000 }); await p.waitForTimeout(300);
  for (const [n, tasto, dx, quando] of [['uno', 'KeyU', 800 + D, [12, 20, 26, 32, 40, 50]], ['due', 'KeyI', 420 + D, [6, 12, 17, 24, 32, 44]], ['super', 'KeyO', 420 + D, [10, 18, 26, 34, 42, 50, 58, 68]], ['presa', 'KeyL', 170, [6, 14, 24, 34, 44, 54]]]) {
    if (cosa !== 'tutto' && !(cosa === 'mosse' && n !== 'presa') && cosa !== n) continue;
    await p.evaluate(dx => NFCHost._altera(s => { const q = s.s; q.giocatori.forEach((g, i) => { g.x = i ? 700 + dx : 700; g.vita = 1000; g.super = 100; g.y = g.vy = g.vx = g.stordito = 0; g.azione = -1; }); q.tempo = 5000; q.proiettili = []; }), dx);
    const foto = [], t0 = await p.evaluate(() => NFCHost.info().stato.s.tick); await p.keyboard.down(tasto); let k = 0;
    while (k < quando.length) { const t = await p.evaluate(() => NFCHost.info().stato.s.tick); if (t - t0 > 4) await p.keyboard.up(tasto); if (t - t0 >= quando[k]) { const f = `/tmp/lu_${n}_${k}.jpg`; await p.screenshot({ path: f, quality: 85, type: 'jpeg' }); foto.push(f); k++; } }
    execSync(`montage ${foto.join(' ')} -tile 2x -geometry 960x540+4+4 /tmp/lu-${ID}-${n}.jpg`); await p.waitForTimeout(1800); }
  if (cosa === 'ballo' || cosa === 'tutto') { await p.evaluate(() => NFCHost._altera(s => { const q = s.s; q.punti = [1, 0]; q.giocatori[1].vita = 5; q.giocatori[0].x = 800; q.giocatori[1].x = 1020; q.giocatori[0].azione = -1; })); await p.keyboard.press('KeyJ', { delay: 60 }); const foto = []; for (let k = 0; k < 8; k++) { await p.waitForTimeout(k ? 900 : 2200); const f = `/tmp/lu_b_${k}.jpg`; await p.screenshot({ path: f, quality: 85, type: 'jpeg' }); foto.push(f); } execSync(`montage ${foto.join(' ')} -tile 2x -geometry 960x540+4+4 /tmp/lu-ballo.jpg`); } }
await b.close(); process.exit();
