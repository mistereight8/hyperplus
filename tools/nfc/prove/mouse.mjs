// scelta col mouse vero: da soli e tra due pagine collegate (stesso stato sui due lati)
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs'; import path from 'path';
const DIR = '/home/claude/hyperplus/Resources/nfc', tipi = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => { const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const script = fs.readFileSync(DIR + '/hyper-scripts.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#');
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
const attendi = ms => new Promise(r => setTimeout(r, ms)); let ok = 0, ko = 0; const dico = (n, x, e) => { x ? ok++ : ko++; console.log(x ? 'ok  ' : 'ERRORE', n, e === undefined ? '' : JSON.stringify(e)); };
async function apri(m, W = 960, H = 600, invia) {
  const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message));
  if (invia) await p.exposeFunction('__rete', invia);
  await p.addInitScript(([m, s]) => { window.NFC_MATCH = Object.assign({ seme: 5, me: 1, online: false, cpu: 2, difficolta: 2, sigla: false, apertura: false, modo: 'partita', p1: { personaggio: 'nfc46', nome: 'Giulio' }, p2: { personaggio: 'nfc7', nome: 'Altro' } }, m); window.NFC_SCRIPTS = s; window.NFC_TEST_SEND = o => { if (o.t === 'rete' && window.__rete) window.__rete(o.d); }; }, [m, script]);
  await p.goto(`http://localhost:${srv.address().port}/hyper-host.html`);
  await p.waitForFunction(() => window.NFCHost && NFCHost.info().stato, null, { timeout: 60000 });
  const z = Math.min(W / 1920, H / 1080), a = (x, y) => [(W - 1920 * z) / 2 + x * z, (H - 1080 * z) / 2 + y * z];
  p.casella = n => { n = posto(n); return a(464 + 82.5 * (n % 12) + 37, 128 + 126 * (n / 12 | 0) + 59); }; p.livello = l => a(900, 320 + 126 * (l - 1) + 50); p.punto = a;
  p.c = () => p.evaluate(() => { const i = NFCHost.info(); return i.stato.c ? { c: i.stato.c.c, ok: i.stato.c.ok, fase: i.stato.c.fase, liv: i.stato.c.liv, ar: i.stato.c.ar } : { chi: i.chi }; });
  p.f = async (fn, ms = 15000) => { const t = Date.now(); let i; do { i = await p.c(); if (fn(i)) return i; await attendi(50); } while (Date.now() - t < ms); return Object.assign(i, { scaduto: 1 }); };
  return p;
}
const posto = n => n > 30 ? n + 5 : n;      // dopo Gino Peafighe ci sono le cinque nutrie nuove, di tutti da subito: griglia da 12
const ids = null, tutti = []; for (let i = 0; i < 66; i++) tutti.push(i < 2 ? ['01-nane', '02-bepi'][i] : 'nfc' + (i + 1));
{ const p = await apri({ scelta: { p1: tutti, p2: tutti } }); await attendi(400); let i;
  await p.mouse.move(...p.casella(4)); await attendi(80); dico('sopra a una nutria il puntatore diventa una manina', await p.evaluate(() => document.getElementById('c').style.cursor) === 'pointer');
  await p.mouse.click(...p.casella(4)); i = await p.f(x => x.c && x.c[0] === 4); dico('un clic sceglie Franco', i.c[0] === 4 && !i.ok[0], i);
  await attendi(700); await p.mouse.click(...p.casella(4)); i = await p.f(x => x.ok && x.ok[0]); dico('un altro clic conferma', i.ok[0] === 1 && i.c[0] === 4, i);
  await p.mouse.click(...p.casella(4), { button: 'right' }); i = await p.f(x => x.ok && !x.ok[0]); dico('tasto destro: si torna indietro', i.ok[0] === 0, i);
  await p.mouse.dblclick(...p.casella(46)); i = await p.f(x => x.ok && x.ok[0]); dico('doppio clic: scelto e confermato', i.c[0] === posto(46) && i.ok[0] === 1 && !i.ok[1], i);
  await p.mouse.dblclick(...p.casella(0)); i = await p.f(x => x.fase === 3); dico("doppio clic sull'avversario: si passa al livello", i.fase === 3 && i.c[1] === 0, i);
  await p.mouse.click(...p.livello(3)); i = await p.f(x => x.liv === 3); dico('clic sul livello', i.liv === 3 && i.fase === 3, i); await attendi(700);
  await p.mouse.click(...p.livello(3)); i = await p.f(x => x.fase === 4); dico("poi si sceglie l'arena: parte dal dado", i.fase === 4 && i.ar === 0, i); await attendi(400);
  await p.mouse.click(...p.punto(1690, 330)); i = await p.f(x => x.ar === 1); dico('freccia: arena dopo', i.ar === 1, i);
  await p.keyboard.press('ArrowLeft', { delay: 40 }); await p.f(x => x.ar === 0); await attendi(200); await p.keyboard.press('ArrowLeft', { delay: 40 }); const n = await p.evaluate(() => HyperScelta.quante(NFC)); i = await p.f(x => x.ar === n); dico("a sinistra del dado c'e' l'ultima arena", i.ar === n, i);
  await p.keyboard.press('Space', { delay: 40 }); i = await p.f(x => x.fase === 3); dico('PARATA torna al livello', i.fase === 3, i); await attendi(300); await p.keyboard.press('Enter', { delay: 40 }); await p.f(x => x.fase === 4); await attendi(300);
  const [cx, cy, sc] = await p.evaluate(() => { const n = HyperScelta.quante(NFC) + 1; for (let y = 630; y < 1080; y += 6) for (let x = 70; x < 1850; x += 20) if (HyperScelta.arena(x, y, n - 1) === 31) return [x + 40, y + 20, NFC.scene[29].id]; });
  await p.mouse.click(...p.punto(cx, cy)); i = await p.f(x => x.ar === 30); dico('clic su una miniatura', i.ar === 30, i); await attendi(700);
  await p.mouse.click(...p.punto(cx, cy)); i = await p.f(x => x.chi, 20000); dico("l'arena e' quella scelta", i.chi && i.chi[2] === sc, [i, sc]); dico('si combatte coi personaggi scelti', i.chi && i.chi[0] === 'nfc46' && i.chi[1] === '01-nane' && i.chi[3] === 3, i);
  await p.mouse.click(...p.casella(9)); await attendi(200); dico('nessun errore', !p.err.length, p.err); await p.context().close(); }
{ const p = await apri({ scelta: { p1: tutti.slice(0, 20), p2: tutti } }, 1400, 600); await attendi(300);
  await p.mouse.dblclick(...p.casella(40)); await attendi(500); const i = await p.c(); dico('una nutria col lucchetto non si conferma (finestra larga)', i.c[0] === posto(40) && !i.ok[0], i);
  await p.keyboard.press('ArrowRight', { delay: 40 }); const j = await p.f(x => x.c[0] === posto(41)); dico('le frecce funzionano ancora', j.c[0] === posto(41), j); await p.context().close(); }
{ let A, B; const m = { online: true, cpu: null, scelta: { p1: tutti, p2: tutti, tempo: 60 } };
  const consegna = q => d => attendi(25).then(() => (q() ? q().evaluate(d => NFCHost.recv(d), d).catch(() => {}) : 0));
  A = await apri(Object.assign({ me: 1 }, m), 960, 600, consegna(() => B)); B = await apri(Object.assign({ me: 2 }, m), 960, 600, consegna(() => A));
  await A.f(x => x.c); await attendi(1500);
  await A.mouse.click(...A.casella(20)); await B.mouse.click(...B.casella(33)); await attendi(800);
  let a = await A.c(), z = await B.c(); dico('in rete ognuno muove il suo cursore, uguale sui due lati', JSON.stringify(a) === JSON.stringify(z) && a.c && a.c[0] === 20 && a.c[1] === posto(33), [a, z]);
  await A.mouse.dblclick(...A.casella(20)); await B.mouse.dblclick(...B.casella(47)); a = await A.f(x => x.chi, 30000); z = await B.f(x => x.chi, 30000);
  dico('stesso incontro sui due lati', a.chi && JSON.stringify(a) === JSON.stringify(z) && a.chi[0] === tutti[20] && a.chi[1] === tutti[46], [a, z]); await attendi(4000);
  const r = await A.evaluate(() => NFCHost.info().riallineamenti), r2 = await B.evaluate(() => NFCHost.info().riallineamenti); dico('nessun riallineamento, nessun errore', !r && !r2 && !A.err.length && !B.err.length, [r, r2, A.err, B.err]); }
console.log(ok, 'giusti,', ko, 'sbagliati'); await b.close(); process.exit(ko ? 1 : 0);
