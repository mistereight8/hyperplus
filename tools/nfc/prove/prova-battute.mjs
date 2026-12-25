import fs from 'fs'; import { gioco } from './carica.mjs';
const N = gioco(['battute.js']).NFC, ids = Object.keys(N.dati), src = fs.readFileSync('/home/claude/hyperplus/Resources/nfc/spettacolo.js', 'utf8'), tab = src.slice(src.indexOf('const FRASI'), src.indexOf('Object.keys(FRASI)'));
const pul = x => x.toLowerCase().replace(/[^a-zàèéìòù ]/g, ''), usate = [...tab.matchAll(/"([^"]+)"/g)].map(m => pul(m[1])), tutte = [...Object.values(N.battute.sfide).flat(), ...N.battute.risposte, ...Object.values(N.battute.grida).flat()], err = [];
for (const f of tutte) { if (f.length >= 60) err.push('lunga ' + f); if (usate.includes(pul(f))) err.push('gia usata ' + f); if (/\b(la|gnanca|sarà|tu|non)\b/i.test(f)) err.push('regole ' + f); }
for (const a of ids) { if (!N.battute.sfide[a]) err.push('manca ' + a); for (const b of ids) for (let s = 0; s < 6; s++) { const v = N.battute.per(a, b, s); if (JSON.stringify(v) !== JSON.stringify(N.battute.per(a, b, s)) || v.length !== 2 || v[0].chi === v[1].chi || v.some(q => !q.testo || /[*{}|]|undefined/.test(q.testo))) err.push(a + b + JSON.stringify(v)); } }
console.log(tutte.length, 'frasi, errori:', err.join('; ') || 'nessuno');
