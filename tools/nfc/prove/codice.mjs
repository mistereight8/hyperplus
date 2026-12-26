// codici di sblocco dal menu + musica di ogni arena (anche sfondando il muro). Codici da riga di comando: node codice.mjs tutti gruppo1 gruppo2 gruppo3 gruppo4
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs'; import path from 'path';
const DIR = '/home/claude/hyperplus/Resources/nfc', tipi = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => { const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } const n = fs.statSync(p).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, z = m && m[2] ? +m[2] : n - 1; r.writeHead(m ? 206 : 200, Object.assign({ 'Content-Type': tipi[path.extname(p)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Content-Length': z - a + 1 }, m ? { 'Content-Range': `bytes ${a}-${z}/${n}` } : {})); fs.createReadStream(p, { start: a, end: z }).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const script = fs.readFileSync(DIR + '/hyper-scripts.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#'), cod = process.argv.slice(2);
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
let ok = 0, ko = 0; const dico = (n, x, e) => { x ? ok++ : ko++; console.log(x ? 'ok  ' : 'ERRORE', n, e === undefined ? '' : JSON.stringify(e)); };
const ids = [...Array(63)].map((_, i) => i < 2 ? ['01-nane', '02-bepi'][i] : 'nfc' + (i + 1)), liberi = ids.slice(0, 30), come = {}; ids.slice(30).forEach(i => come[i] = 'vinci');
async function apri(m) {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(([m, s]) => { window.INVIATI = []; window.NFC_MATCH = Object.assign({ seme: 5, me: 1, online: false, cpu: 2, difficolta: 2, sigla: false, apertura: false, modo: 'partita', p1: { personaggio: 'nfc3', nome: 'Giulio' }, p2: { personaggio: 'nfc7', nome: 'CPU' } }, m); window.NFC_SCRIPTS = s; window.NFC_TEST_SEND = o => INVIATI.push(o); }, [m, script]);
  await p.goto(`http://localhost:${srv.address().port}/hyper-host.html`); return p;
}
const menu = () => ({ come: JSON.parse(JSON.stringify(come)), premio: 'attesa', menu: { cpu: { scelta: { p1: liberi.slice(), p2: liberi.slice() } }, torneo: {}, plotter: {}, scuola: {} } });
const attesi = ['tutti', ['nfc38', 'nfc39', 'nfc41'], ['nfc36', 'nfc37', 'nfc40', 'nfc44', 'nfc45', 'nfc46', 'nfc47', 'nfc48'], ["nfc42", "nfc43", "nfc49"], ["nfc54", "nfc55", "nfc56", "nfc57", "nfc58"], ["nfc46", "nfc59", "nfc60", "nfc61", "nfc62", "nfc63"]];
for (let q = 0; q < 6; q++) {
  const p = await apri(Object.assign(menu(), { premio: 'si' })); await p.waitForFunction(() => window.NFCHost && NFCHost.info().menu && document.querySelector('.hm .cod'), null, { timeout: 60000 }); await p.waitForTimeout(900);
  if (!q) await p.screenshot({ path: '/tmp/cod0.png' });
  await p.click('.hm .cod'); await p.keyboard.type('mpctab'); await p.keyboard.press('Enter');
  if (!q) { dico('codice sbagliato: niente si sblocca', (await p.textContent('.hk p')).includes('sbagliato') && !(await p.evaluate(() => INVIATI.some(o => o.t === 'codice')))); dico('le lettere vanno nel campo, non nel gioco', await p.inputValue('.hk input') === 'mpctab' && await p.evaluate(() => NFCHost.info().menu)); await p.screenshot({ path: '/tmp/cod1.png' }); }
  await p.keyboard.type(q % 2 ? cod[q].toUpperCase() : ' ' + cod[q] + ' '); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const r = await p.evaluate(() => ({ t: document.querySelector('.hk p').textContent, m: INVIATI.filter(o => o.t === 'codice'), come: Object.keys(NFC_MATCH.come), p1: NFC_MATCH.menu.cpu.scelta.p1 }));
  await p.screenshot({ path: `/tmp/cod${q + 2}.png` });
  const a = attesi[q] === 'tutti' ? ids.slice(30) : attesi[q];
  dico('codice ' + q, r.m.length === 1 && JSON.stringify(r.m[0].v) === JSON.stringify(attesi[q]) && a.every(i => r.p1.includes(i) && !r.come.includes(i)) && r.p1.length === 30 + a.length && r.come.length === 33 - a.length, r.t);
  await p.keyboard.press('Enter'); await p.waitForTimeout(150); if (!q) { dico('tutte aperte: schermata del premio finale', await p.evaluate(() => HyperPremio.aperta() && document.querySelectorAll('.hp-finale .hp-c').length === 4)); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/finale.png' }); await p.keyboard.press('Enter'); await p.waitForTimeout(100); dico('si chiude', await p.evaluate(() => !HyperPremio.aperta())); }
  dico('Invio chiude e resta il menu', await p.evaluate(() => !HyperCodice.aperta() && NFCHost.info().menu));
  await p.click('.hm .cod'); await p.keyboard.type(cod[q]); await p.keyboard.press('Enter'); await p.waitForTimeout(80); dico('due volte: le avevi gia\'', (await p.textContent('.hk p')).includes('avevi')); await p.keyboard.press('Escape');
  dico('Esc chiude', await p.evaluate(() => !HyperCodice.aperta() && NFCHost.info().menu)); dico('nessun errore', !p.err.length, p.err); await p.context().close();
}
const arene = fs.readdirSync(DIR + '/scene').filter(f => fs.existsSync(DIR + '/scene/' + f + '/scena.json')); let p = await apri({ scena: 'c13' });
const L = await p.evaluate(() => NFCSuono.elenco()._lotta || NFCSuono._lotta).catch(() => null) || await p.evaluate(() => NFCSuono._lotta);
const tutte = Object.values(L).flatMap(x => x[1].split(' ')); dico('ogni arena ha una musica, una sola', arene.every(a => tutte.filter(x => x === a).length === 1) && tutte.length === arene.length, [tutte.length, arene.length, arene.filter(a => !tutte.includes(a)), tutte.filter(a => !arene.includes(a))]);
dico('i brani ci sono tutti', Object.keys(L).every(n => fs.existsSync(DIR + '/demo/suoni/' + n + '.mp3') && L[L[n][0]] && L[n][0] !== n));
await p.waitForFunction(() => window.NFCHost && NFCHost.info().incontro, null, { timeout: 60000 }); await p.keyboard.press('KeyS'); await p.waitForTimeout(1500);
const st = () => p.evaluate(() => { const s = NFCSuono.stato(); return [NFCHost.info().stato.s.scena, s.brano, Math.round(s.secondi * 10) / 10, s.volumeMusica > .05]; }); let s = await st(); dico('sala giochi: Disco Neon', s[1] === 'DiscoNeon.mp3' && s[2] > .5 && s[3], s);
for (const [a, f] of [['c41', 'Lanterne'], ['c46', 'TangoDeLeBote'], ['tv2', 'SurfDeJeso'], ['02-notte', 'NoteSulSile']]) { await p.evaluate(a => NFCHost._altera(s => { s.s.scena = a; }), a); await p.waitForTimeout(1300); s = await st(); dico('si passa a ' + a, s[1] === f + '.mp3' && s[2] > .2 && s[2] < 2.5 && s[3], s); }
// nella scelta un brano diverso ogni volta, e il cambio alla fine del giro; la band ha il suo pezzo in ogni arena
p = await apri({ scena: 'c13', p1: { personaggio: 'nfc62', nome: 'Io' } }); await p.waitForFunction(() => window.NFCHost && NFCHost.info().incontro, null, { timeout: 60000 }); await p.keyboard.press('KeyS'); await p.waitForTimeout(1200); s = await st(); dico('band: Temporae', s[1] === 'Temporae.mp3' && s[2] > .3 && s[3], s);
await p.evaluate(() => NFCHost._altera(s => { s.s.scena = 'c41'; })); await p.waitForTimeout(700); s = await st(); dico('band: resta anche se cambia arena', s[1] === 'Temporae.mp3', s);
const giro = await p.evaluate(async () => { const o = []; for (let k = 0; k < 5; k++) { NFCSuono.musica('menu', 5); await new Promise(r => setTimeout(r, 250)); o.push(NFCSuono.stato().brano); NFCSuono.musica('vittoria', 5); await new Promise(r => setTimeout(r, 900)); } return o; }); dico('scelta: cinque brani a turno', new Set(giro).size === 5, giro);
await p.context().close(); p = await apri(Object.assign(menu(), { premio: 'si' })); await p.evaluate(() => { window.__el = []; const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { __el.push(this); return play.call(this); }; });
await p.waitForFunction(() => window.NFCHost && NFCHost.info().menu, null, { timeout: 60000 }); await p.keyboard.press('KeyS'); await p.waitForTimeout(1500);
const cambia = await p.evaluate(async () => { const a = NFCSuono.stato().brano, q = __el.filter(x => !x.paused && x.src.indexOf(a) > 0).pop(); q.currentTime = 200; await new Promise(r => setTimeout(r, 900)); return [a, NFCSuono.stato().brano, Math.round(NFCSuono.stato().secondi * 10) / 10]; }); dico('scelta: finito un brano parte il prossimo', cambia[0] !== cambia[1] && cambia[2] < 1.5, cambia);
dico('nessun errore', !p.err.length, p.err);
console.log(ok, 'giusti,', ko, 'sbagliati'); await b.close(); process.exit(ko ? 1 : 0);
