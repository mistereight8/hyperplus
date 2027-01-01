// La Furia degli Dei e il modo Dotrina: mutazioni nell'ordine giusto, stato uguale sui due Mac anche a meta' di una mutazione, forme nascoste fuori da ogni elenco, voci che dicono quello che c'e' scritto
const { N, caso } = require('./lib.cjs'), fs = require('fs'), path = require('path'), cp = require('child_process'), D = process.env.NFCDIR || path.join(__dirname, '../../../Resources/nfc');
let errori = 0; const ok = (c, t) => { if (!c) { errori++; console.log('NO  ' + t); } };
const F = N.furia;
ok(F.ID.length === 6 && F.mutazioni.length === 22 && !F.ID.includes('nfc228'), 'sei e ventidue mutazioni');
ok(!N.personaggi.some((p) => /^nfc22.*[a-g]$/.test(p.id)) && !Object.keys(N.dati).some((k) => /[a-g]$/.test(k) && /^nfc22/.test(k)), 'forme nascoste negli elenchi');
for (const a of F.ID.concat(F.BROLO)) for (let z = 0; z < 6; z++) {
  const crea = () => N.crea({ seme: 50 + z, scena: 'c3', p1: { personaggio: z % 2 ? 'nfc12' : a }, p2: { personaggio: z % 2 ? a : 'nfc12' }, cpu: null, difficolta: 2, brolo: true });
  const g = crea(), h = crea(), r = caso(z * 31 + 7), io = z % 2, viste = []; let t = 0, inMuta = 0, k = [0, 0];
  while (!g.finita() && t < 40000) {
    if (t % 5 === 0) k = [Math.floor(r() * 256), Math.floor(r() * 256)];
    g.passo(k[0], k[1]); h.passo(k[0], k[1]); const s = g.stato(), id = s.giocatori[io].id;
    if (!s.round.length && viste[viste.length - 1] !== id) viste.push(id);
    if (s.muta) { inMuta++; if (inMuta % 50 === 20) h.carica(JSON.parse(JSON.stringify(s))); ok(s.giocatori.every((x) => x.vita > 0 && x.x >= 210 && x.x <= 1710), 'fuori campo mentre muta'); }
    if (t % 240 === 0 || s.muta) { const A = JSON.stringify(s), B = JSON.stringify(h.stato()); if (A !== B) { ok(false, a + ' stati diversi al passo ' + t); break; } }
    if (s.fase === 'round' && s.round.length) ok(id === a, a + ' nel round nuovo non torna alla prima forma');
    ok(s.giocatori.every((x) => Number.isFinite(x.x) && Number.isInteger(x.vita) && Number.isFinite(x.y)), 'numeri sporchi'); t++;
  }
  ok(JSON.stringify(viste) === JSON.stringify(F.catena(a).slice(0, viste.length)), a + ' ordine ' + viste); ok(t < 40000, 'non finisce');
}
// el Brolo: in mano a chi gioca il Cavaliere non muta e il Drago e' un personaggio a se'
for (const a of F.BROLO.slice(0, 1)) { const g = N.crea({ seme: 9, scena: 'c3', p1: { personaggio: a }, p2: { personaggio: 'nfc12' }, cpu: null, difficolta: 2 }), r = caso(5); let k = 0; for (let t = 0; t < 30000 && !g.finita(); t++) { if (t % 5 === 0) k = Math.floor(r() * 256); g.passo(k & 0x0f, k); ok(g.stato().giocatori[0].id === a && !g.stato().muta, a + ' muta da solo'); } }
ok(F.BROLO.every((i) => N.dati[i].nuovo === 4 && N.dati[i].segreto && N.dati[i].nascosto && N.personaggi.some((p) => p.id === i)), 'el Brolo negli elenchi');
// voci
global.window = global; (0, eval)(fs.readFileSync(D + '/voci-super.js', 'utf8')); (0, eval)(fs.readFileSync(D + '/voci.js', 'utf8'));
const tutte = N.personaggi.map((p) => p.id).concat(F.mutazioni);
tutte.forEach((id) => { const g = NFC_GRIDA[id]; if (!g) return console.log('senza super a voce', id, N.dati[id].nome); ok(g[0] === N.dati[id].mosse[4].nome, id + ' la voce dice "' + g[0] + '" e la scritta "' + N.dati[id].mosse[4].nome + '"'); });
{ const senza = F.ID.concat(F.mutazioni, F.BROLO, ['fenex', 'furioso']).filter((i) => !NFC_VOCI[i]); console.log('nomi ancora da registrare:', senza.join(' ')); ok(senza.every((i) => /^nfc22[89][b-g]$/.test(i)), 'nomi senza voce: ' + senza); }
ok(['combatemo', 'ko', 'sfida', 'vinto', 'perfetto', 'round'].every((i) => NFC_GRIDA[i]), 'arbitro');
// Dotrina: la copia e' fresca, stesse regole
const prima = fs.readdirSync(D + '/bimbi').map((f) => f + fs.readFileSync(D + '/bimbi/' + f, 'utf8')).join(''); cp.execSync('python3 ' + path.join(__dirname, '../solo/bimbi.py')); const dopo = fs.readdirSync(D + '/bimbi').map((f) => f + fs.readFileSync(D + '/bimbi/' + f, 'utf8')).join('');
ok(prima === dopo, 'bimbi/ era vecchia: rifatta adesso'); ok(JSON.parse(dopo.match(/NFC_BIMBI = (\[.*?\])/)[1]).every((f) => fs.existsSync(D + '/bimbi/' + f)), 'elenco');
// in Dotrina ogni voce deve dire il nome e la super che si leggono a schermo, mai quelli di Ostaria
const os = require('os'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'dot')); for (const f of fs.readdirSync(D)) if (/\.(js|txt)$/.test(f)) fs.copyFileSync(D + '/' + f, T + '/' + f); for (const f of fs.readdirSync(D + '/bimbi')) fs.copyFileSync(D + '/bimbi/' + f, T + '/' + f);
const B = JSON.parse(cp.execFileSync('node', ['-e', `const {N}=require(${JSON.stringify(path.join(__dirname, 'lib.cjs'))});const o={};N.personaggi.map(p=>p.id).concat(N.furia.mutazioni).forEach(i=>o[i]=[N.dati[i].nome,N.dati[i].mosse[4].nome]);console.log('@'+JSON.stringify(o))`], { env: { ...process.env, NFCDIR: T }, maxBuffer: 1e8 }).toString().split('@').pop()); fs.rmSync(T, { recursive: true });
const vere = NFC_VOCI; (0, eval)(fs.readFileSync(D + '/voci-bimbi.js', 'utf8')); (0, eval)(fs.readFileSync(D + '/voci-super-bimbi.js', 'utf8')); let mute = 0;
for (const i in B) { if (!NFC_VOCI[i] && /^nfc22[89][b-g]$/.test(i)) continue; ok(NFC_VOCI[i] && NFC_VOCI_DI[i] === B[i][0], i + ' in Dotrina si legge "' + B[i][0] + '" e la voce dice "' + NFC_VOCI_DI[i] + '"'); ok(/^nfc22[89]/.test(i) || NFC_VOCI[i] !== vere[i], i + ' in Dotrina parla la voce di Ostaria'); if (!NFC_GRIDA[i]) mute++; else ok(NFC_GRIDA[i][0] === B[i][1], i + ' super ' + NFC_GRIDA[i][0] + ' / ' + B[i][1]); }
if (mute) console.log('super ancora senza voce in Dotrina:', mute);
console.log(errori ? errori + ' ERRORI' : 'FURIA OK'); process.exit(errori ? 1 : 0);
