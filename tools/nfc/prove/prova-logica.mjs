// Ogni lezione deve riuscire a chi fa la cosa giusta, e mai a chi sta fermo o preme altro
import { gioco } from './carica.mjs';
const w = gioco(['hyper-scuola.js']), N = w.NFC, ids = Object.keys(N.dati);
let seme = 99; export const semina = (n) => { seme = n; }; const caso = () => (seme = (seme * 48271) % 2147483647) / 2147483647;

export function campo(id, altro, io, lez) {
  const p = [{ personaggio: id, nome: 'Io' }, { personaggio: altro, nome: 'Lui' }]; if (io) p.reverse();
  const g = N.crea({ seme: 7, modo: 'allenamento', scena: '00-palestra', cpu: null, p1: p[0], p2: p[1] });
  const sc = w.HyperScuola.crea({ nfc: N, io, lezione: lez || 0, personaggio: id });
  return { g, sc, io, suoi: 0, s: g.stato(), tick: 0 };
}
export function passo(C, c) {
  C.g.passo(C.io ? C.suoi : c, C.io ? c : C.suoi); C.s = C.g.stato(); C.suoi = C.sc.passo(C.s, c); C.tick++;
  if (C.sc.prepara) { C.sc.preparaStato(C.s); C.g.carica(C.s); }
}
// giocatore di prova: usa solo quello che si vede sullo schermo
export function bot(C) {
  const m = C.bot || (C.bot = { t: 0, coda: [] }), s = C.s, a = s.giocatori[C.io], b = s.giocatori[1 - C.io], av = a.verso > 0 ? 2 : 1, ind = 3 - av, d = Math.abs(a.x - b.x), co = C.sc.conti, r = C.sc.resta, id = C.sc.lezioni[C.sc.lezione].id;
  if (C.sc.fase !== 'prova') { m.coda = []; return 0; }
  if (m.coda.length) return m.coda.shift();
  const quieto = a.azione < 0 && !a.stordito && !a.y && !a.tenta && !s.lancio && !s.gelo && !a.scatto;
  const fai = (...l) => { l.forEach(([bit, n]) => { for (let i = 0; i < n; i++) m.coda.push(bit); }); return m.coda.shift(); };
  const vai = (max) => d > max ? av : null;
  if (id === 'parata') return co[0] < 2 ? 128 : 136;
  if (id === 'perfetta') return r >= (C.da || 1) && r <= (C.a || 6) ? fai([128, 9], [0, 26]) : 0;
  if (id === 'contro') return r >= 11 && r <= 14 ? fai([16, 3], [0, 20]) : 0;
  if (!quieto) return 0;
  switch (id) {
    case 'passi': return !co[0] ? av : !co[1] ? ind : 8;
    case 'salto': return co[0] < 1 ? fai([4, 2], [0, 40]) : fai([4 | av, 34], [0, 12]);
    case 'pugno': return vai(300) || fai([16, 3], [0, 20]);
    case 'calcio': return vai(360) || fai([32, 3], [0, 25]);
    case 'altobasso': return vai(330) || (co[0] < 2 ? fai([8, 3], [40, 3], [8, 20], [0, 10]) : fai([4, 2], [0, 18], [32, 3], [0, 25]));
    case 'scatto': return co[0] < 2 ? fai([av, 3], [0, 3], [av, 3], [0, 30]) : fai([ind, 3], [0, 3], [ind, 3], [0, 30]);
    case 'presa': if (co[0] < 2) return vai(250) || fai([48, 3], [0, 30]); return r > 0 && r < 12 ? fai([48, 3], [0, 20]) : 0;
    case 'barra': return vai(300) || fai([16, 3], [0, 20]);
    case 'speciale1': return a.super < 100 ? 0 : vai(330) || fai([64, 3], [0, 30]);
    case 'speciale2': return a.super < 100 ? 0 : vai(330) || fai([72, 3], [0, 30]);
    case 'super': return a.super < 100 ? 0 : vai(330) || fai([80, 3], [0, 30]);
    case 'combo': return vai(300) || fai([16, 3], [0, 6], [32, 3], [0, 25]);
    case 'libera': if (b.azione >= 0 && d < 450) return fai([128, 14]); if (a.super === 100) return vai(330) || fai([64, 3], [0, 30]); return vai(300) || fai([16, 3], [0, 8 + Math.floor(caso() * 30)]);
  }
}
if (process.argv[1].endsWith('prova-logica.mjs')) {
  const err = [], tempi = {}, max = {}; let corse = 0;
  const giri = process.argv[2] ? ids.filter(x => process.argv[2].split(',').includes(x)) : ids;
  for (const id of giri) for (const io of [0, 1]) {
    const altro = ids[(ids.indexOf(id) * 7 + 5 + io) % ids.length], C = campo(id, altro, io); let ini = 0, lz = 0;
    corse++;
    while (!C.sc.finito && C.tick < 40000) {
      passo(C, bot(C));
      if (C.sc.lezione !== lz || C.sc.finito) { const n = C.sc.lezioni[lz].id, t = C.tick - ini; (tempi[n] = tempi[n] || []).push(t); if (t > (max[n] || [0])[0]) max[n] = [t, id, io]; lz = C.sc.lezione; ini = C.tick; }
      if (C.tick - ini > 3600) { err.push(`${id} contro ${altro} lato ${io}: ferma alla lezione ${C.sc.lezioni[lz].id} ${C.sc.conti} "${C.sc.consiglio}"`); C.sc.salta(); ini = C.tick; lz = C.sc.lezione; }
    }
    if (C.sc.finito && C.sc.esito.voto !== 3) err.push(id + ' ' + io + ' ' + JSON.stringify(C.sc.esito));
  }
  console.log('percorsi completi', corse, 'errori', err.length); err.slice(0, 30).forEach(x => console.log(' ', x));
  let tot = 0; for (const n in tempi) { const l = tempi[n].sort((a, b) => a - b), med = l[l.length >> 1]; tot += med; console.log(n.padEnd(10), 'mediana', (med / 60).toFixed(1) + 's', 'peggiore', (max[n][0] / 60).toFixed(1) + 's', max[n].slice(1).join(' lato ')); }
  console.log('totale mediano', (tot / 60).toFixed(0) + 's');
}
