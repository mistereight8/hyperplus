// La pagina vera con l'innesto: scuola intera, diploma, poi battute e incontro. Tutto a tasti veri.
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import fs from 'fs'; import { execSync } from 'child_process';
const R = '/home/claude/hyperplus/Resources/nfc/', T = '/tmp/nfc-scuola/';
execSync(`cp ${R}*.js ${R}hyper-scripts.txt ${T}`); execSync(`python3 /home/claude/scuola/innesto.py ${R}hyper-host.html ${T}ospite.html`, { stdio: 'inherit' });
const lista = fs.readFileSync(T + 'hyper-scripts.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#'); if (!lista.includes('battute.js')) lista.push('battute.js');
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }), err = [];
p.on('pageerror', e => err.push(e.message));
await p.addInitScript(l => { window.NFC_SCRIPTS = l; window.NFC_MATCH = { seme: 5, me: 1, online: false, cpu: 2, difficolta: 1, sigla: false, scuola: true, scena: 'c1', p1: { personaggio: 'nfc19', nome: 'Giulio' }, p2: { personaggio: 'nfc12', nome: 'Manichino' } }; window.MSG = []; window.NFC_TEST_SEND = o => MSG.push(o); }, lista);
await p.goto('file://' + T + 'ospite.html'); await p.waitForFunction(() => window.NFCHost && NFCHost.info().stato, null, { timeout: 120000 });
const src = fs.readFileSync('/home/claude/scuola/prova-logica.mjs', 'utf8'), bot = src.slice(src.indexOf('export function bot'), src.indexOf('if (process.argv[1]')).replace('export ', '');
await p.evaluate((bot) => { let k = 7; const caso = () => (k = (k * 48271) % 2147483647) / 2147483647, f = eval('(' + bot + ')'); const C = { io: 0 }; NFCHost.leggi(() => { const sc = NFCHost.scuola(); if (!sc || sc.finito) return 0; C.sc = sc; C.s = NFCHost.info().stato.s; return f(C) || 0; }); }, bot);
await p.waitForFunction(() => NFCHost.scuola().finito, null, { timeout: 420000, polling: 500 });
console.log('scuola finita', await p.evaluate(() => JSON.stringify(NFCHost.scuola().esito))); await p.waitForTimeout(4000);
fs.mkdirSync('/home/claude/scuola/foto', { recursive: true }); await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(1500); await p.screenshot({ path: '/home/claude/scuola/foto/ospite-diploma.jpg', type: 'jpeg', quality: 88 });
// costo del disegno del cartello
console.log('cartello, ms a quadro:', await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const x = c.getContext('2d'), sc = HyperScuola.crea({ nfc: NFC, io: 0, lezione: 13 }), g = NFC.crea({ seme: 1, modo: 'allenamento', scena: 'c1' }), s = g.stato(); for (let i = 0; i < 30; i++) sc.passo(s, 0); sc.disegna(x, s, 0); const t = performance.now(); for (let i = 0; i < 300; i++) sc.disegna(x, s, i); x.getImageData(0, 0, 1, 1); return ((performance.now() - t) / 300).toFixed(2); }));
await p.evaluate(() => NFCHost.leggi(() => 0)); await p.keyboard.press('Enter');
await p.waitForFunction(() => { const s = NFCHost.info().stato; return s && s.s && s.s.fase === 'round' && s.s.attesa < 150; }, null, { timeout: 60000 });
await p.screenshot({ path: '/home/claude/scuola/foto/ospite-battute.jpg', type: 'jpeg', quality: 88 });
await p.waitForFunction(() => NFCHost.info().stato.s.fase === 'lotta', null, { timeout: 60000 });
console.log('incontro partito', await p.evaluate(() => JSON.stringify([NFCHost.info().stato.s.modo, NFCHost.info().stato.s.cpu, MSG.map(m => m.t).join()])), 'errori:', err.join('; ') || 'nessuno');
await b.close();
