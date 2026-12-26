// 1. stato completo: una copia ricaricata a OGNI tick (stato->JSON->carica in un motore nuovo) deve restare identica; valori non finiti o frazionari segnalati
const { N, ids, caso } = require('./lib.cjs'); const J = JSON.stringify;
let div = 0, brutti = {}, ev = { sfonda: 0, lancio: 0, nonna: 0, spareggio: 0 }, no = 0, tick = 0; const n = +process.argv[2] || 60;
function scan(o, p) { for (const k in o) { const v = o[k]; if (typeof v === 'number') { if (!isFinite(v)) brutti[p + k + ' non finito'] = 1; else if (v !== Math.floor(v)) brutti[p + k + ' frazionario'] = 1; } else if (v && typeof v === 'object') scan(v, p + (isNaN(k) ? k : '#') + '.'); else if (v === undefined) brutti[p + k + ' undefined'] = 1; } }
for (let q = 0; q < n; q++) {
  const op = { seme: 77 + q * 1231, modo: 'partita', scena: 'c' + q % 48, p1: { personaggio: ids[q % ids.length] }, p2: { personaggio: ids[(q * 7 + 5) % ids.length] }, cpu: q % 4 === 3 ? 2 : null, difficolta: 1 + q % 3 };
  const g = N.crea(op); let h = N.crea(op), r = caso(q + 3), a = 0, c = 0, k = 0, pr = {};
  while (!g.stato().risultato && k < 30000) {
    if (k % 6 === 0) { a = (r() < .6 ? (q % 2 ? 2 : 1) : 0) | (r() < .7 ? [16, 32, 64, 72, 80, 96, 48, 20, 40][Math.floor(r() * 9)] : 0); c = (r() < .5 ? 1 : 2) | (r() < .5 ? [16, 32, 64, 72, 80, 96, 48][Math.floor(r() * 7)] : r() < .3 ? 128 : 0); }
    g.passo(a, c); h.passo(a, c); k++; tick++;
    const s = g.stato();
    if (J(s) !== J(h.stato())) { div++; console.log('DIVERSO', q, k, op.p1.personaggio, op.p2.personaggio); break; }
    if (k % 5 === 0) scan(s, '');
    if (k % 3 === 0) { h = N.crea(op); h.carica(JSON.parse(J(s))); }
    for (const e of ['sfonda', 'lancio', 'nonna', 'spareggio']) { if (s[e] && !pr[e]) ev[e]++; pr[e] = s[e]; }
  }
  if (!g.stato().risultato) no++;
}
console.log(J({ incontri: n, tick, diversi: div, nonFiniti: no, eventi: ev, brutti: Object.keys(brutti) }));
