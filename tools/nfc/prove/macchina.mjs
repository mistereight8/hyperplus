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
const prova = (p, che, id, lui = 'nfc64') => p.evaluate(async ([che, id, lui]) => {
  const N = NFC, cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
  const G = window[che].crea(N, { seme: 5, p1: id, p2: lui, nome: 'Io', scena: lui === 'nfc65' ? 'c92' : 'c91' }); await new Promise(r => setTimeout(r, 1500));
  if (N.prepara) N.prepara(G.stato());
  window.G = G; window.cv = cv; return true;
}, [che, id, lui]);
const foto = async (p, n) => { const d = await p.evaluate(() => { G.disegna(cv); return cv.toDataURL('image/jpeg', .9); }); if (FOTO) fs.writeFileSync(`${FOTO}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); };
const base = ['01-nane', 'nfc7', 'nfc46'];
let p, r, n = 1;
for (const [io, lui] of [['nfc7', 'nfc64'], ['nfc46', 'nfc65']]) {
p = await apri(io, base);
await prova(p, 'HyperMacchina', io, lui);
await p.evaluate(() => { for (let i = 0; i < 40; i++) G.passo(0); }); await foto(p, lui + '-00'); dico(lui + ': i fotogrammi ci sono', await p.evaluate(() => G.pronta));
r = await p.evaluate(() => { let i = 0; for (; i < 60; i++) G.passo(0); while (G.fase === 1 && i < 2000) { const s = G.stato().giocatori; G.passo(s[1].x - s[0].x > 260 ? 2 : i % 24 < 3 ? 16 : 0); i++; } return { i, fase: G.fase, quando: G.quando }; });
dico(lui + ': dopo qualche botta si trasforma', r.fase === 2 && r.i < 480, r);
const T = await p.evaluate(() => [G.tutto, G.fine]);
for (let e = 0; e <= T[1] - 4; e += 11) { await p.evaluate(e => { while (G.quando < e && !G.finito) G.passo(0); }, e); await foto(p, lui + '-' + String(n++).padStart(2, '0')); }
r = await p.evaluate(() => { let i = 0; while (!G.finito && i++ < 60) G.passo(0); return { finito: G.finito, x: G.stato().giocatori.map(g => g.x), esito: G.esito }; }); dico(lui + ': la trasformazione finisce', r.finito && r.esito.vita === 1000, r);
if (lui === 'nfc64') await p.close();
}
r = await p.evaluate(async () => { const G2 = HyperMacchina.crea(NFC, { seme: 9, p1: 'nfc64', p2: 'nfc64', nome: 'Io', scena: 'c91' }); await new Promise(r => setTimeout(r, 400)); let i = 0; while (!G2.finito && i++ < 3000) { G2.passo(0); if (i % 60 === 0) G2.disegna(cv); } return { i, finito: G2.finito, nome: NFC.dati.nfc64.nome, faccia: !!NFC.immagini.nfc64.parti[1] }; });
dico('anche a mani ferme si trasforma, e i dati restano a posto', r.finito && r.nome === 'Magnificator S' && r.i < 1000, r);
// l'incontro vero
r = await p.evaluate(() => { const a = NFC.crea({ seme: 3, modo: 'bonus-plotter', p1: { personaggio: 'nfc7' }, p2: { personaggio: 'nfc31' } }).stato(), c = NFC.crea({ seme: 3, modo: 'bonus-plotter', p1: { personaggio: 'nfc7' }, p2: { personaggio: 'nfc64' } }).stato(); const d = NFC.crea({ seme: 3, modo: 'bonus-plotter', p1: { personaggio: 'nfc7' }, p2: { personaggio: 'nfc65' } }).stato(); return [a.giocatori[1].id, a.scena, c.giocatori[1].id, c.scena, c.scelte[1].nome, d.giocatori[1].id, d.scena, d.scelte[1].nome]; });
dico('avversario e arena giusti', r.join() === 'nfc31,c27,nfc64,c91,Magnificator S,nfc65,c92,Amplificator', r);
await p.close();
// dentro alla pagina: scelta -> prologo giusto, anche se Plotterone si sblocca con la finestra aperta
for (const [nome, miei, poi, atteso, io = 'nfc7'] of [['prima volta', base, null, 'nfc31 c27'], ['chi ha Plotterone', base.concat('nfc31'), null, 'nfc64 c91'], ['appena sbloccato, stessa finestra', base, base.concat('nfc31'), 'nfc64 c91'], ['prima volta, uno della band', base, null, 'nfc31 c27', 'nfc46'], ['la band la seconda volta', base.concat('nfc31'), null, 'nfc65 c92', 'nfc46'], ['e un altro della band', base.concat('nfc31', 'nfc64', 'nfc62'), null, 'nfc65 c92', 'nfc62']]) {
  p = await apri(io, miei);
if (poi) await p.evaluate(m => NFCHost.recv({ t: 'sbloccati', miei: m, come: {}, premio: '' }), poi);
  r = await p.evaluate(async io => { NFCHost._altera(s => { s.l = [io, 'nfc31', 'c27', 1]; s.s = {}; }); await new Promise(r => setTimeout(r, 200)); const s = NFCHost.info().stato; return s.l[1] + ' ' + s.s.scena; }, io);
  dico(nome, r === atteso, r); await p.close();
}
p = await apri('nfc7', base);
r = await p.evaluate(() => { const N = NFC, conta = (e1, e2, cpu) => { const v = {}; for (let k = 0; k < 1500; k++) { const S = HyperScelta.crea({ nfc: N, seme: 77 + k * 7919, me: 1, cpu: cpu ? 2 : null, nomi: ['a', 'b'], elenco1: e1, elenco2: e2, iniziale1: '01-nane', iniziale2: '02-bepi', fisso2: null, scena: null, tempo: 0, livello: 2, come: {}, prova: true }); const st = S.stato(); st.fase = 4; st.ar = 0; st.ak = 0; st.ok = [1, 1]; S.carica(st); S.passo(0, 0); S.passo(16, 0); let n = 0; while (!S.finita() && n++ < 900) S.passo(0, 0); const a = (S.finita() || {}).scena; v[a] = (v[a] || 0) + 1; } return [v.c91 || 0, v.c92 || 0, Object.keys(v).length]; };
  const b = ['01-nane', '02-bepi']; return { senza: conta(b, b, true), uno: conta(b.concat('nfc64'), b, true), due: conta(b, b.concat('nfc64', 'nfc65'), true), griglia: HyperScelta.quante(N), tutte: N.scene.length }; });
dico('le arene dei cyborg: fuori dalla griglia, dal dado solo con il personaggio', r.senza[0] + r.senza[1] === 0 && r.uno[0] > 0 && r.uno[1] === 0 && r.due[0] > 0 && r.due[1] > 0 && r.griglia === r.tutte - 4, r); await p.close();
console.log(ok + ' giusti, ' + no + ' sbagliati'); await b.close(); process.exit(no ? 1 : 0);
