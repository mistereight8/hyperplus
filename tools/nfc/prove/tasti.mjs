// tasti: schemi, scambio, tasti riservati, salvataggio, scritte in partita, pausa e scuola
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs'; import path from 'path';
const DIR = '/home/claude/hyperplus/Resources/nfc', tipi = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => { const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const script = fs.readFileSync(DIR + '/hyper-scripts.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#');
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), attendi = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, ko = 0; const dico = (n, x, e) => { x ? ok++ : ko++; console.log(x ? 'ok  ' : 'ERRORE', n, e === undefined ? '' : JSON.stringify(e)); };
const tutti = []; for (let i = 0; i < 48; i++) tutti.push(i < 2 ? ['01-nane', '02-bepi'][i] : 'nfc' + (i + 1));
const liberi = tutti.slice(0, 30), P1 = { personaggio: 'nfc46', nome: 'Giulio' }, P2 = { personaggio: 'nfc7', nome: 'CPU' }, scelta = { p1: liberi, p2: liberi };
const cpu = { modo: 'partita', p1: P1, p2: P2, scelta }, menu = { cpu, torneo: Object.assign({ torneo: true }, cpu), plotter: { modo: 'bonus-plotter', p1: P1, p2: { personaggio: 'nfc31', nome: 'CPU' }, scelta: { p1: liberi } }, scuola: { modo: 'partita', p1: P1, p2: { personaggio: 'nfc12', nome: 'Manichino' }, scuola: true, dopo: scelta, scena: '00-palestra' } };
async function apri(m) {
  const p = await (await b.newContext({ viewport: { width: 1180, height: 664 } })).newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(([m, s]) => { window.NFC_MATCH = Object.assign({ seme: 5, me: 1, online: false, cpu: 2, difficolta: 1, sigla: false, apertura: false, modo: 'partita', p1: { personaggio: 'nfc46', nome: 'Giulio' }, p2: { personaggio: 'nfc7', nome: 'CPU' } }, m); window.NFC_SCRIPTS = s; window.__o = []; window.NFC_TEST_SEND = o => window.__o.push(o); }, [m, script]);
  await p.goto(`http://localhost:${srv.address().port}/hyper-host.html`); await p.waitForFunction(() => window.NFC && NFC.caricato && window.NFCHost, null, { timeout: 60000 }); await attendi(500);
  p.nome = a => p.evaluate(a => HyperTasti.nome(a), a); p.g = () => p.evaluate(() => { const i = NFCHost.info(), s = i.stato && i.stato.s; return { menu: i.menu, inc: i.incontro, pausa: i.pausa, fase: s && s.fase, g: s && s.giocatori[0] && { az: s.giocatori[0].azione, dif: s.giocatori[0].difesa, x: s.giocatori[0].x, tenta: s.giocatori[0].tenta } }; });
  p.lotta = async () => { for (let i = 0; i < 200; i++) { await p.evaluate(() => { const i = NFCHost.info(); if (i.stato && i.stato.s && i.stato.s.fase === 'round') NFCHost._altera(x => { x.s.fase = 'lotta'; x.s.attesa = 0; x.s.round.push({ vincitore: 0, vite: [1, 1], ko: false }); }); }); if ((await p.g()).fase === 'lotta') return; await attendi(60); } };
  p.premi = async (k, ms = 60) => { let m = -1, d = 0; await p.evaluate(() => { NFCHost._altera(x => { const g = x.s.giocatori[0], h = x.s.giocatori[1]; x.s.cpu = null; g.azione = -1; g.t = 0; g.stordito = 0; g.super = 100; g.vita = h.vita = 1000; g.x = 500; h.x = 1500; x.s.proiettili = []; }); }); await attendi(80); await p.keyboard.down(k); for (let i = 0; i < 6; i++) { await attendi(25); const g = (await p.g()).g; if (g.az >= 0) m = g.az; if (g.tenta) m = 'presa'; d = Math.max(d, g.dif); } const x = (await p.g()).g.x; await p.keyboard.up(k); await attendi(ms); return m === -1 ? (d ? 'parata' : x > 505 ? 'avanti' : x < 495 ? 'indietro' : 'niente') : m; };
  return p;
}
{ const p = await apri({ menu }); let g;
  dico('si parte dal menu', (await p.g()).menu); await p.screenshot({ path: '/tmp/k1.png' });
  await p.click('.hm .tasti'); await attendi(150); await p.screenshot({ path: '/tmp/k2.png' });
  dico('schema di base come concordato', (await Promise.all(['pugno', 'calcio', 'presa', 'spec1', 'spec2', 'super', 'parata'].map(p.nome))).join(' ') === 'J K L U I O SPAZIO');
  await p.click('.ht [data-a=pugno]'); await p.keyboard.press('KeyF'); dico('pugno su F', await p.nome('pugno') === 'F');
  await p.click('.ht [data-a=calcio]'); await p.keyboard.press('KeyF'); dico('tasto occupato: si scambiano', await p.nome('calcio') === 'F' && await p.nome('pugno') === 'K');
  await p.click('.ht [data-a=super]'); await p.keyboard.press('KeyP'); dico('P resta alla pausa', await p.nome('super') === 'O'); await p.screenshot({ path: '/tmp/k3.png' }); await p.keyboard.press('Escape');
  await p.click('.ht [data-s=frecce]'); await p.keyboard.down('ArrowRight'); await p.keyboard.down('KeyA'); await attendi(60); await p.screenshot({ path: '/tmp/k4.png' }); dico('i tasti premuti si accendono', await p.evaluate(() => document.querySelectorAll('.ht-t.giu').length) === 2); await p.keyboard.up('ArrowRight'); await p.keyboard.up('KeyA');
  const salvato = await p.evaluate(() => window.__o.filter(o => o.t === 'tasti').pop().v); dico('schema mandato a Hyper+ da ricordare', JSON.parse(salvato).t.pugno === 'KeyA');
  await p.keyboard.press('Escape'); await attendi(100); g = await p.g(); dico('Esc chiude i tasti, non il gioco', g.menu && !(await p.evaluate(() => window.__o.some(o => o.t === 'chiudi'))), g);
  dico("ritorno al menu: si chiede l'elenco aggiornato", await p.evaluate(() => window.__o.some(o => o.t === 'elenco')));
  await p.evaluate(l => NFCHost.recv({ t: 'sbloccati', miei: l, come: {} }), liberi.concat('nfc31', 'nfc33', 'nfc40'));
  await p.keyboard.press('KeyA', { delay: 300 }); await attendi(700);
  const c = await p.evaluate(() => { NFCHost._altera(x => { x.c.c[0] = 30; }); return NFCHost.info().stato.c.c[0]; }); await attendi(60); await p.keyboard.press('Enter', { delay: 60 }); await attendi(200);
  dico('Plotterone appena sbloccato si sceglie senza riaprire', await p.evaluate(() => NFCHost.info().stato.c.ok[0]) === 1, c); await p.screenshot({ path: '/tmp/k5.png' });
  dico('nessun errore', !p.err.length, p.err); await p.context().close(); }
for (const [nome, salvato, tasti] of [['base', '', { Space: 'parata', KeyJ: 0, KeyK: 1, KeyL: 'presa', KeyU: 2, KeyI: 3, KeyD: 'avanti', ArrowLeft: 'parata', KeyO: 4 }],
  ['frecce', JSON.stringify({ base: 'frecce', t: { sx: 'ArrowLeft', dx: 'ArrowRight', su: 'ArrowUp', giu: 'ArrowDown', pugno: 'KeyA', calcio: 'KeyS', presa: 'KeyD', spec1: 'KeyQ', spec2: 'KeyW', super: 'KeyE', parata: 'Space' }, nomi: {} }), { Space: 'parata', KeyA: 0, KeyS: 1, KeyD: 'presa', KeyQ: 2, KeyW: 3, ArrowRight: 'avanti', KeyJ: 'niente', KeyE: 4 }]]) {
  const p = await apri({ tasti: salvato, scena: 'c3' }); await attendi(900); if (nome === 'frecce') await p.screenshot({ path: '/tmp/k6.png' }); await p.lotta(); const r = {}; let giusto = true;
  for (const k in tasti) { r[k] = await p.premi(k); await attendi(700); if (r[k] !== tasti[k]) giusto = false; }
  dico('in partita, schema ' + nome, giusto, r); await p.keyboard.press('KeyP'); await attendi(200); await p.screenshot({ path: `/tmp/k7${nome}.png` }); await p.keyboard.press('KeyT'); await attendi(100); dico('T dalla pausa apre i tasti', await p.evaluate(() => HyperTasti.aperta())); await p.keyboard.press('Enter'); await attendi(80); dico('Invio chiude i tasti e resta in pausa', (await p.g()).pausa && !(await p.evaluate(() => HyperTasti.aperta()))); dico('nessun errore', !p.err.length, p.err); await p.context().close(); }
{ const p = await apri(Object.assign({ tasti: JSON.stringify({ base: 'frecce', t: { sx: 'ArrowLeft', dx: 'ArrowRight', su: 'ArrowUp', giu: 'ArrowDown', pugno: 'KeyA', calcio: 'KeyS', presa: 'KeyD', spec1: 'KeyQ', spec2: 'KeyW', super: 'KeyE', parata: 'Space' }, nomi: {} }) }, menu.scuola)); await attendi(2500); for (let i = 0; i < 5; i++) { await p.keyboard.press('KeyN'); await attendi(500); } await attendi(2200); await p.screenshot({ path: '/tmp/k8.png' }); dico('scuola senza errori', !p.err.length, p.err); }
{ const come = {}; for (let i = 31; i <= 48; i++) if (i !== 46) come['nfc' + i] = 'prova';           // premio del diploma
  const p = await apri(Object.assign({ come, premio: 'si', menu }, menu.scuola, { menu: undefined })); await attendi(2500); await p.evaluate(() => { const s = NFCHost.scuola(); for (let i = 0; i < 16; i++) s.salta(); });
  await attendi(400); await p.evaluate(() => { NFCHost.scuola().esito.voto = 2; }); await attendi(2500); await p.keyboard.press('Enter', { delay: 60 }); await attendi(400);
  dico('promosso: si apre la scelta del premio', await p.evaluate(() => HyperPremio.aperta() && window.__o.some(o => o.t === 'diploma'))); await p.keyboard.press('KeyD'); await p.keyboard.press('KeyS'); await attendi(150); await p.screenshot({ path: '/tmp/k9.png' });
  await p.keyboard.press('Enter'); await attendi(600); dico('premio scelto e si passa alla scelta', await p.evaluate(() => { const q = window.__o.filter(o => o.t === 'omaggio'); return q.length === 1 && q[0].id; }) === 'nfc41' && !(await p.evaluate(() => !!NFCHost.scuola())), await p.evaluate(() => window.__o.filter(o => o.t === 'omaggio'))); dico('nessun errore', !p.err.length, p.err); await p.context().close(); }
console.log(ok, 'giusti,', ko, 'sbagliati'); await b.close(); process.exit(ko ? 1 : 0);
