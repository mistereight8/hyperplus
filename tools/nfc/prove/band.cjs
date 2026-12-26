// Checco (nfc59) e Fede (nfc60): controtempo, scosse dal pavimento. node band.cjs
const { N } = require('./lib.cjs'); let ok = 0, ko = 0; const dico = (n, x, e) => { x ? ok++ : ko++; console.log(x ? 'ok  ' : 'ERRORE', n, e === undefined ? '' : JSON.stringify(e)); };
const T = N.tempi, P = 16, K = 32;
function gara(a, b, dx, prima) { const g = N.crea({ seme: 3, modo: 'partita', scena: 'c30', p1: { personaggio: a, nome: 'A' }, p2: { personaggio: b, nome: 'B' } }); let s = g.stato(); s.fase = 'lotta'; s.tempo = 4000; s.giocatori[0].x = 700; s.giocatori[1].x = 700 + dx; g.carica(s); s = g.stato(); s.giocatori[1].verso = -1; if (prima) prima(s); g.carica(s); return g; }
const via = (g, n) => { const m = g.passo || g.avanza || g.tick; for (let i = 0; i < n; i++) m.call(g, 0, 0); };
const mossa = (s, i, k, t) => { const q = s.giocatori[i]; q.azione = k; q.t = t || 0; q.finestra = -1; };
const c = T.nfc59[3].attive[0][0];
{ const g = gara('nfc59', 'nfc7', 280, s => { mossa(s, 0, 3, 4); mossa(s, 1, 0, T.nfc7[0].attive[0][0] - 2); }); via(g, 6); const s = g.stato(); dico('pugno sul manico: Checco non prende danno', s.giocatori[0].vita === 1000); via(g, 26); dico('e la risposta arriva', g.stato().giocatori[1].vita < 1000, g.stato().giocatori.map(x => x.vita)); }
{ const g = gara('nfc59', 'nfc7', 280, s => { mossa(s, 0, 3, c + 11); mossa(s, 1, 0, T.nfc7[0].attive[0][0] - 2); s.giocatori[0].finestra = 0; }); via(g, 8); dico('fuori tempo il colpo passa', g.stato().giocatori[0].vita < 1000, g.stato().giocatori[0].vita); }
{ const g = gara('nfc59', 'nfc17', 480, s => { mossa(s, 0, 3, 4); s.proiettili = [{ da: 1, k: 2, dir: -1, x: 830, y: 200, quota: 200, vel: 30, j: 0, eta: 8, kind: 'w' }]; }); via(g, 8); dico('ferma anche i tiri', g.stato().giocatori[0].vita === 1000 && !g.stato().proiettili.length, g.stato().giocatori[0].vita); }
{ const g = gara('nfc59', 'nfc5', 300, s => { mossa(s, 0, 3, 4); mossa(s, 1, 4, T.nfc5[4].attive[0][0] - 2); }); via(g, 7); dico('la super non si ferma', T.nfc5[4].lancio ? true : g.stato().giocatori[0].vita < 1000, g.stato().giocatori[0].vita); }
for (const [n, k, dx] of [['slap da lontano', 2, 800], ['contrattempo', 3, 600], ['terremoto da un capo all\'altro', 4, 1000]]) {
  const f = T.nfc60[k].attive; let g = gara('nfc60', 'nfc7', dx, s => mossa(s, 0, k)); via(g, 100); dico(n + ': a terra si prende', g.stato().giocatori[1].vita < 1000, 1000 - g.stato().giocatori[1].vita);
  g = gara('nfc60', 'nfc7', dx, s => { mossa(s, 0, k, f[0][0] - 3); s.giocatori[1].y = 160; s.giocatori[1].vy = 6; }); via(g, 8); dico(n + ': chi salta la evita', g.stato().giocatori[1].vita === 1000);
}
{ const f = T.nfc60[3].attive[1]; const g = gara('nfc60', 'nfc7', 500, s => { mossa(s, 0, 3, f[0] - 3); s.giocatori[0].finestra = 0; s.giocatori[1].y = 70; s.giocatori[1].vy = -18; }); let m = 0; for (let i = 0; i < 14; i++) { via(g, 1); m = Math.max(m, g.stato().giocatori[1].stordito); } dico('contrattempo su chi atterra: intontito di piu\'', m > T.nfc60[3].stop + 8, m); }
console.log(ok + ' giusti, ' + ko + ' sbagliati'); process.exit(ko ? 1 : 0);
