// molti incontri a caso e CPU contro CPU: salti di posizione, vita fuori scala, fuori campo, bloccati, round senza fine
const { N, ids, caso } = require('./lib.cjs'); const n = +process.argv[2] || 96, m = {}; let campioni = [];
const segna = (k, x) => { m[k] = (m[k] || 0) + 1; if (m[k] < 4) campioni.push([k, x]); };
for (let q = 0; q < n; q++) { const op = { seme: 4000 + q * 977, scena: 'c' + q % 48, p1: { personaggio: ids[q % ids.length] }, p2: { personaggio: ids[(q * 5 + 17) % ids.length] }, cpu: q % 2 ? 2 : null, difficolta: 1 + q % 3 }; const g = N.crea(op), r = caso(q * 3 + 1); let a = 0, c = 0, k = 0, p = g.stato(), fermo = [0, 0];
  while (k < 40000) { if (k % 5 === 0) { a = (r() < .7 ? 2 : 1) | (r() < .7 ? [16, 32, 64, 72, 80, 48, 36, 128][Math.floor(r() * 8)] : 0); c = (r() < .5 ? 1 : 2) | (r() < .5 ? [16, 32, 64, 72, 80, 48, 128][Math.floor(r() * 7)] : 0); }
    g.passo(a, c); k++; const s = g.stato(); if (s.risultato) break;
    if (s.fase === 'lotta' && p.fase === 'lotta') s.giocatori.forEach((x, i) => { const y = p.giocatori[i];
      if (x.vita < 0 || x.vita > 1000) segna('vita', [q, k, x.vita]); if (x.super < 0 || x.super > 100) segna('super', [q, x.super]);
      if (!s.sfonda && !s.lancio && (x.x < 210 || x.x > 1710)) segna('fuori', [q, k, x.id, x.x]);
      if (x.y < 0 || x.y > 700) segna('altezza', [q, k, x.id, x.y]);
      if (s.sfonda && s.sfonda.t > 84 && Math.abs(x.x - y.x) > 60) segna('scatto dopo il volo', [q, k, x.id, x.x - y.x]);
      if (p.sfonda && !s.sfonda && x.vy) segna('saltello dopo il volo', [q, k, x.id, x.vy]);
      fermo[i] = x.stordito && !s.sfonda && !s.lancio ? fermo[i] + 1 : 0; if (fermo[i] === 130) segna('stordito 130 tick', [q, k, x.id]); });
    if (p.sfonda && !p.sfonda.t && s.fase === 'esito') segna('sfondamento congelato', [q, k]);
    p = s; }
  if (k >= 40000) segna('non finisce', q); }
console.log(JSON.stringify(m), JSON.stringify(campioni));
