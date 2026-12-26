// solo misure. Il "giocatore" e' un copione: reazione umana (15 tick), colpisce, para una parte dei colpi, usa le speciali, prova la presa; L = quanto spesso si libera
const { N, ids, caso } = require('./lib.cjs'); const n = +process.argv[2] || 96;
function giocatore(r, forza) {   // decide ogni tanto, vede le cose con 15 tick di ritardo, fra un colpo e l'altro lascia i tasti
  let coda = [], visto = [], deciso = -1;
  return (s, i) => {
    visto.push(s); if (visto.length > 15) visto.shift();
    const o = visto[0], a = s.giocatori[i], b = o.giocatori[1 - i];
    if (s.lancio && s.lancio.i !== i) { coda = []; if (!s.lancio.t && deciso !== s.tick) deciso = r() < forza.libera ? s.tick + 16 + Math.floor(r() * 14) : -1; return s.tick === deciso ? 48 : 0; }
    if (s.lancio) { coda = []; return 0; }
    if (coda.length) return coda.shift();
    const metti = (c, k, z) => { for (let q = 0; q < k; q++) coda.push(c); for (let q = 0; q < (z || 0); q++) coda.push(0); }, d = Math.abs(b.x - a.x), av = a.verso > 0 ? 2 : 1, x = r();
    if (b.azione >= 0 && d < 500 && x < forza.para) metti(b.pose === 1 ? 136 : 128, 14);
    else if (d > 340) metti(av, 6);
    else if (a.super >= 100 && x < .4) metti([64, 72, 80][Math.floor(r() * 3)], 3, 12);
    else if (d < 300 && r() < forza.presa) metti(48, 3, 14);
    else if (x < .85) { metti(16, 3, 9); if (r() < .5) metti(32, 3, 14); }
    else metti(0, 8);
    return coda.shift();
  };
}
const righe = [];
for (const [nome, forza] of [['principiante', { para: .1, presa: .05, libera: .3 }], ['bravo', { para: .5, presa: .15, libera: .8 }], ['solo prese', { para: .3, presa: .75, libera: .8 }]]) for (const liv of [1, 2, 3]) {
  let v = 0, tick = 0, tot = 0, pr = [0, 0], lib = [0, 0], sf = 0, nn = 0, ko = 0, rd = 0, spa = 0, dp = [0, 0], dt = [0, 0];
  for (let q = 0; q < n; q++) { const g = N.crea({ seme: 31 + q * 911, scena: 'c' + q % 48, p1: { personaggio: ids[q % ids.length] }, p2: { personaggio: ids[(q * 7 + 11) % ids.length] }, cpu: 2, difficolta: liv }), r = caso(q * 17 + liv), chi = giocatore(r, forza); let s = g.stato(), k = 0, l = null, ds = null, p = s;
    while (!s.risultato && k < 40000) { g.passo(s.fase === 'lotta' ? chi(s, 0) : 0, 0); p = s; s = g.stato(); k++; if (s.fase === 'lotta' && s.sfonda == null) tick++; if (s.lancio && !p.lancio) { pr[s.lancio.i]++; } if (p.lancio && !s.lancio) { const i = p.lancio.i, d = p.giocatori[1 - i].vita - s.giocatori[1 - i].vita; if (d > 0) dp[i] += d; else lib[1 - i]++; } if (s.sfonda && !p.sfonda) sf++; if (s.nonna && !p.nonna) nn++; }
    tot++; const R = s.risultato; if (R) { if (R.vincitore === 2) v++; rd += R.round.length; ko += R.round.filter(x => x.come === 'ko').length; if (s.spareggio) spa++; dt[0] += R.danni.p1; dt[1] += R.danni.p2; } }
  righe.push({ giocatore: nome, livello: liv, 'CPU vince %': Math.round(100 * v / tot), 'sec di lotta': Math.round(tick / 60 / tot), 'round': +(rd / tot).toFixed(1), 'KO %': Math.round(100 * ko / rd), 'spareggi %': Math.round(100 * spa / tot), 'prese mie/inc': +(pr[0] / tot).toFixed(1), 'CPU si libera %': Math.round(100 * lib[1] / Math.max(1, pr[0])), 'prese CPU/inc': +(pr[1] / tot).toFixed(1), 'io mi libero %': Math.round(100 * lib[0] / Math.max(1, pr[1])), 'danno da presa % (io/CPU)': Math.round(100 * dp[0] / dt[0]) + '/' + Math.round(100 * dp[1] / dt[1]), 'sfonda %': Math.round(100 * sf / tot) }); }
console.table(righe);
// CPU contro CPU non esiste nel motore: stesso N.decidi per il giocatore 1, con seme suo
for (const liv of [1, 2, 3]) { let w = [0, 0, 0], tick = 0, pr = 0, li = 0; for (let q = 0; q < n; q++) { const g = N.crea({ seme: 5 + q * 71, scena: 'c1', p1: { personaggio: ids[q % ids.length] }, p2: { personaggio: ids[(q * 7 + 11) % ids.length] }, cpu: 2, difficolta: liv }); let s = g.stato(), ia = { attesa: 0, tieni: 0 }, seme = q * 7 + 3, k = 0, p; while (!s.risultato && k++ < 40000) { let c = 0; if (s.fase === 'lotta') { if (s.gelo) c = s.giocatori[0].ultimo; else { const x = Object.assign({}, s, { ia, seme }); c = N.decidi(x, 0); ia = x.ia; seme = x.seme; } } g.passo(c, 0); p = s; s = g.stato(); if (s.fase === 'lotta') tick++; if (s.lancio && !p.lancio) pr++; if (p.lancio && !s.lancio && s.giocatori[1 - p.lancio.i].vita === p.giocatori[1 - p.lancio.i].vita) li++; } if (s.risultato) w[s.risultato.vincitore]++; } console.log('CPU contro CPU livello', liv, 'pari/1/2', w.join('/'), 'secondi', Math.round(tick / 60 / n), 'prese/incontro', (pr / n).toFixed(1), 'liberate', Math.round(100 * li / Math.max(1, pr)) + '%'); }
