// rivincita del livello bonus: node macchina.mjs [cartella foto]. Prima volta Plotterone; chi ce l'ha gia' trova la macchina del caffe' che diventa Magnificator S
import pw from '/opt/npm-tools/node_modules/playwright/index.js'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../Resources/nfc'), FOTO = process.argv[2], tipi = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => { const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), script = fs.readFileSync(DIR + '/hyper-scripts.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#');
let ok = 0, no = 0; const dico = (n, v, x) => { v ? ok++ : no++; console.log(v ? 'ok ' : 'NO ', n, x === undefined ? '' : JSON.stringify(x)); };
async function apri(p1, miei) {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', e => { dico('errore di pagina', false, e.stack.slice(0, 300)); });
  await p.addInitScript(([p1, miei, s]) => {
    window.mandati = []; window.webkit = { messageHandlers: { nfc: { postMessage: o => window.mandati.push(o) } } };
    window.requestAnimationFrame = () => 0;                                    // i passi li fa la prova
    window.NFC_MATCH = { seme: 5, me: 1, online: false, cpu: 2, difficolta: 1, modo: 'bonus-plotter', muto: true, sigla: false, apertura: false, p1: { personaggio: p1, nome: 'Io' }, p2: { personaggio: 'nfc31', nome: 'CPU' }, scelta: { p1: miei } }; window.NFC_SCRIPTS = s;
  }, [p1, miei, script]);
  await p.goto(`http://localhost:${srv.address().port}/hyper-host.html`); await p.waitForFunction(() => window.NFCHost && NFCHost.info().stato, null, { timeout: 60000 }); await p.waitForTimeout(300); return p;
}
// qui si prova il pezzo da solo, a passi, senza orologio
const prova = (p, che, id) => p.evaluate(async ([che, id]) => {
  const N = NFC, cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
  const G = window[che].crea(N, { seme: 5, p1: id, nome: 'Io', scena: che === 'HyperMacchina' ? 'c91' : 'c27' }); await new Promise(r => setTimeout(r, 1500));
  if (N.prepara) N.prepara(G.stato());
  window.G = G; window.cv = cv; return true;
}, [che, id]);
const foto = async (p, n) => { const d = await p.evaluate(() => { G.disegna(cv); return cv.toDataURL('image/jpeg', .9); }); if (FOTO) fs.writeFileSync(`${FOTO}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); };
const base = ['01-nane', 'nfc7', 'nfc46'];
let p = await apri('nfc7', base);
await prova(p, 'HyperMacchina', 'nfc7');
await p.evaluate(() => { for (let i = 0; i < 40; i++) G.passo(0); }); await foto(p, '00');
let r = await p.evaluate(() => { let i = 0; for (; i < 60; i++) G.passo(0); while (G.fase === 1 && i < 2000) { const s = G.stato().giocatori; G.passo(s[1].x - s[0].x > 260 ? 2 : i % 24 < 3 ? 16 : 0); i++; } return { i, fase: G.fase, quando: G.quando }; });
dico('dopo qualche botta si trasforma', r.fase === 2 && r.i < 480, r);
let visti = [], n = 1; const T = await p.evaluate(() => [G.tutto, G.fine]);
for (let e = 0; e <= T[1] - 4; e += 11) { await p.evaluate(e => { while (G.quando < e && !G.finito) G.passo(0); }, e); await foto(p, String(n++).padStart(2, '0')); }
r = await p.evaluate(() => { let i = 0; while (!G.finito && i++ < 60) G.passo(0); return { finito: G.finito, x: G.stato().giocatori.map(g => g.x), esito: G.esito }; }); dico('la trasformazione finisce', r.finito && r.esito.vita === 1000, r);
r = await p.evaluate(async () => { const G2 = HyperMacchina.crea(NFC, { seme: 9, p1: 'nfc64', nome: 'Io', scena: 'c91' }); await new Promise(r => setTimeout(r, 400)); let i = 0; while (!G2.finito && i++ < 3000) { G2.passo(0); if (i % 60 === 0) G2.disegna(cv); } return { i, finito: G2.finito, nome: NFC.dati.nfc64.nome, faccia: !!NFC.immagini.nfc64.parti[1] }; });
dico('anche a mani ferme si trasforma, e i dati restano a posto', r.finito && r.nome === 'Magnificator S' && r.i < 1000, r);
// l'incontro vero
r = await p.evaluate(() => { const a = NFC.crea({ seme: 3, modo: 'bonus-plotter', p1: { personaggio: 'nfc7' }, p2: { personaggio: 'nfc31' } }).stato(), c = NFC.crea({ seme: 3, modo: 'bonus-plotter', p1: { personaggio: 'nfc7' }, p2: { personaggio: 'nfc64' } }).stato(); return [a.giocatori[1].id, a.scena, c.giocatori[1].id, c.scena, c.scelte[1].nome]; });
dico('avversario e arena giusti', r.join() === 'nfc31,c27,nfc64,c91,Magnificator S', r);
await p.close();
// dentro alla pagina: scelta -> prologo giusto, anche se Plotterone si sblocca con la finestra aperta
for (const [nome, miei, poi, atteso] of [['prima volta', base, null, 'nfc31 c27'], ['chi ha Plotterone', base.concat('nfc31'), null, 'nfc64 c91'], ['appena sbloccato, stessa finestra', base, base.concat('nfc31'), 'nfc64 c91']]) {
  p = await apri('nfc7', miei);
if (poi) await p.evaluate(m => NFCHost.recv({ t: 'sbloccati', miei: m, come: {}, premio: '' }), poi);
  r = await p.evaluate(async () => { NFCHost._altera(s => { s.l = ['nfc7', 'nfc31', 'c27', 1]; s.s = {}; }); await new Promise(r => setTimeout(r, 200)); const s = NFCHost.info().stato; return s.l[1] + ' ' + s.s.scena; });
  dico(nome, r === atteso, r); await p.close();
}
console.log(ok + ' giusti, ' + no + ' sbagliati'); await b.close(); process.exit(no ? 1 : 0);
