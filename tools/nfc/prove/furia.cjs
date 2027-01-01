// La Furia degli Dei e il modo Dotrina: mutazioni nell'ordine giusto, stato uguale sui due Mac anche a meta' di una mutazione, forme nascoste fuori da ogni elenco, voci che dicono quello che c'e' scritto
const { N, caso } = require('./lib.cjs'), fs = require('fs'), path = require('path'), cp = require('child_process'), D = process.env.NFCDIR || path.join(__dirname, '../../../Resources/nfc');
let errori = 0; const ok = (c, t) => { if (!c) { errori++; console.log('NO  ' + t); } };
const F = N.furia;
ok(F.ID.length === 6 && F.mutazioni.length === 11, 'sei e undici mutazioni');
ok(!N.personaggi.some((p) => /^nfc22.*[a-g]$/.test(p.id)) && !Object.keys(N.dati).some((k) => /[a-g]$/.test(k) && /^nfc22/.test(k)), 'forme nascoste negli elenchi');
for (const a of F.ID) for (let z = 0; z < 6; z++) {
  const crea = () => N.crea({ seme: 50 + z, scena: 'c3', p1: { personaggio: z % 2 ? 'nfc12' : a }, p2: { personaggio: z % 2 ? a : 'nfc12' }, cpu: null, difficolta: 2 });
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
// voci
global.window = global; (0, eval)(fs.readFileSync(D + '/voci-super.js', 'utf8')); (0, eval)(fs.readFileSync(D + '/voci.js', 'utf8'));
const tutte = N.personaggi.map((p) => p.id).concat(F.mutazioni);
tutte.forEach((id) => { const g = NFC_GRIDA[id]; if (!g) return console.log('senza super a voce', id, N.dati[id].nome); ok(g[0] === N.dati[id].mosse[4].nome, id + ' la voce dice "' + g[0] + '" e la scritta "' + N.dati[id].mosse[4].nome + '"'); });
ok(F.ID.concat(F.mutazioni, ['fenex', 'furioso']).every((i) => NFC_VOCI[i]), 'nomi senza voce: ' + F.ID.concat(F.mutazioni, ['fenex', 'furioso']).filter((i) => !NFC_VOCI[i]));
ok(['combatemo', 'ko', 'sfida', 'vinto', 'perfetto', 'round'].every((i) => NFC_GRIDA[i]), 'arbitro');
// Dotrina: la copia e' fresca, stesse regole
const prima = fs.readdirSync(D + '/bimbi').map((f) => f + fs.readFileSync(D + '/bimbi/' + f, 'utf8')).join(''); cp.execSync('python3 ' + path.join(__dirname, '../solo/bimbi.py')); const dopo = fs.readdirSync(D + '/bimbi').map((f) => f + fs.readFileSync(D + '/bimbi/' + f, 'utf8')).join('');
ok(prima === dopo, 'bimbi/ era vecchia: rifatta adesso'); ok(JSON.parse(dopo.match(/NFC_BIMBI = (\[.*?\])/)[1]).every((f) => fs.existsSync(D + '/bimbi/' + f)), 'elenco');
console.log(errori ? errori + ' ERRORI' : 'FURIA OK'); process.exit(errori ? 1 : 0);
