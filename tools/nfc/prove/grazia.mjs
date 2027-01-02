// il colpo di grazia di tutti i personaggi, dai due lati: nessun errore di disegno e nessun fotogramma nero
import { p, b, dorme, err } from '/tmp/host.mjs';
await dorme(5500);
const ids = await p.evaluate(() => Object.getOwnPropertyNames(NFC.dati));
console.log(ids.length + ' personaggi'); let guai = 0;
await p.click('[data-modo=cpu]'); await dorme(1500);
const [parte, di] = (process.argv[2] || '0/1').split('/').map(Number); let fatti = 0;
for (const id of ids.filter((x, i) => i % di === parte)) {
  const r = await p.evaluate(async (id) => {
    const N = NFC, avv = ['01-nane', id], out = { id, max: 0, lenti: 0, e: {}, neri: [] };
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const P = document.createElement('canvas'); P.width = 64; P.height = 36; const pc = P.getContext('2d', { willReadFrequently: true });
    for (const av of avv) for (const lato of [0, 1]) {
      let m; try { m = N.crea({ seme: 3, modo: 'partita', cpu: null, scena: 'c1', p1: { personaggio: lato ? av : id, nome: 'U' }, p2: { personaggio: lato ? id : av, nome: 'D' } }); } catch (e) { out.e['crea ' + e.message] = 1; continue; }
      let n = 0; while (m.stato().fase !== 'lotta' && n++ < 900) m.passo(0, 0);
      const S = JSON.parse(JSON.stringify(m.stato())); S.punti = lato ? [0, 1] : [1, 0]; const v = S.giocatori[1 - lato]; v.vita = 5; S.giocatori[lato].super = 100; v.x = 1100; S.giocatori[lato].x = 860; m.carica(S);
      for (n = 0; n < 200 && m.stato().fase === 'lotta'; n++) m.passo(lato ? 0 : n % 20 ? 0 : 16, lato ? (n % 20 ? 0 : 16) : 0);
      if (m.stato().fase !== 'chiudi') { const q = JSON.parse(JSON.stringify(m.stato())); q.fase = 'chiudi'; q.win = lato; q.attesa = 180; q.giocatori[1 - lato].vita = 0; m.carica(q); }
      m.passo(0, 0); m.passo(lato ? 0 : 64, lato ? 64 : 0);
      if (m.stato().fase !== 'gioia') { out.e['fase ' + m.stato().fase] = 1; continue; }
      if (av === avv[0] && !lato) { for (let k = 0; k < 8; k++) { try { N.disegna(cv, m.stato()); } catch (e) { } await new Promise(r => setTimeout(r, 50)); } }
      n = 0; while (/gioia|esito/.test(m.stato().fase) && n++ < 230) {
        const s = m.stato(); if (n % 24 === 1) { const t0 = performance.now(); try { N.disegna(cv, s); } catch (e) { out.e[e.message + ' @' + s.fase + ' ' + (e.stack || '').split('\n')[1].replace(/.*\//, '')] = 1; }
          pc.drawImage(cv, 0, 0, 64, 36); const d = pc.getImageData(0, 0, 64, 36).data; let l = 0; for (let i = 0; i < d.length; i += 4) l += d[i] + d[i + 1] + d[i + 2]; l /= 64 * 36 * 3; const dt = performance.now() - t0; if (dt > out.max) { out.max = dt; out.dove = av + ' ' + s.fase + s.attesa; } if (dt > 100) out.lenti++; if (l < 24) out.neri.push(av + lato + ' ' + s.fase + s.attesa + ':' + l.toFixed(0)); }
        m.passo(0, 0);
      }
    } return out;
  }, id);
  fatti++; if (Object.keys(r.e).length || r.neri.length) { guai++; console.log(r.id, JSON.stringify(r.e).slice(0, 300), 'neri', r.neri.length, r.neri.slice(0, 3).join(' | ')); }
}
console.log('provati', fatti, 'guai', guai, err); await b.close(); process.exit();
