// Casi scomodi: chi sta fermo, chi preme altro, angoli, speciali da ogni distanza, tempismo umano
import { campo, passo, bot, semina } from './prova-logica.mjs';
import { gioco } from './carica.mjs';
const N = gioco().NFC, ids = Object.keys(N.dati), nomi = ['passi','salto','pugno','calcio','altobasso','parata','scatto','presa','barra','speciale1','speciale2','super','combo','perfetta','contro','libera'];
let sem = 5; const caso = () => (sem = (sem * 48271) % 2147483647) / 2147483647, gauss = () => (caso() + caso() + caso() + caso() - 2) * 1.73;
const riga = (t, ok) => console.log((ok ? 'ok   ' : 'ERRORE ') + t); let male = 0; const v = (t, ok) => { if (!ok) male++; riga(t, ok); };
const gira = (lez, id, altro, io, n, f, prima) => { const C = campo(id, altro, io, lez); if (prima) { prima(C.s); C.g.carica(C.s); } passo(C, 0); for (let i = 0; i < n && C.sc.lezione === lez && C.sc.fase === 'prova'; i++) passo(C, f(C, i)); return C; };
// 1. fermo un minuto: nessuna lezione si completa, in nessuna voce
{ const f = []; for (let l = 0; l < 16; l++) for (const io of [0, 1]) { const C = gira(l, 'nfc3', 'nfc12', io, 3600, () => 0); if (C.sc.fase !== 'prova' || C.sc.conti.some(x => x)) f.push(nomi[l] + ' ' + C.sc.conti); } v('fermi 60 s in ogni lezione: ' + (f.join('; ') || 'nessuna voce segnata'), !f.length); }
// 2. un tasto sbagliato tenuto o ripetuto: quali lezioni finiscono? si confronta con quello che e' giusto
{ const giusti = { passi: [], salto: [], pugno: [16], calcio: [32], altobasso: [], parata: [], scatto: [], presa: [], barra: [16, 32], speciale1: [64], speciale2: [], super: [], combo: [], perfetta: [], contro: [16], libera: [] }, f = [];
  for (let l = 0; l < 16; l++) for (const bit of [1, 2, 4, 8, 16, 32, 64, 128]) for (const modo of ['tenuto', 'ripetuto']) {
    const C = gira(l, 'nfc3', 'nfc12', 0, 2400, (C, i) => modo === 'tenuto' ? bit : i % 24 < 5 ? bit : 0, (s) => { s.giocatori[1].x = 830; });
    if (C.sc.fase !== 'prova' && !giusti[nomi[l]].includes(bit)) f.push(nomi[l] + ' col bit ' + bit + ' ' + modo);
  } v('un solo tasto sbagliato, tenuto o ripetuto: ' + (f.join('; ') || 'mai promosso'), !f.length); }
// 3. parata martellata: la perfetta non deve venire
{ let n = 0; for (const p of [4, 7, 11, 15, 19]) { const C = gira(13, 'nfc3', 'nfc12', 0, 3600, (C, i) => i % p < p / 2 ? 128 : 0); n += C.sc.conti[0]; } v('Spazio martellato 5 minuti: ' + n + ' parate perfette', n === 0); }
// 4. angoli e scambio di lato: tutto deve restare possibile
{ const f = []; for (const [a, b] of [[210, 432], [1710, 1488], [432, 210], [1488, 1710], [1700, 300]]) for (let l = 0; l < 16; l++) for (const io of [0, 1]) for (const id of ['nfc3', 'nfc44', 'nfc23']) {
    const C = gira(l, id, 'nfc7', io, 3600, (C) => bot(C), (s) => { s.giocatori[io].x = a; s.giocatori[1 - io].x = b; }); if (C.sc.fase === 'prova' && C.sc.lezione === l) f.push(nomi[l] + ' ' + id + ' da ' + a + '/' + b + ' lato ' + io + ' ' + C.sc.conti + ' ' + C.sc.consiglio); } v('angoli e lati scambiati, 480 lezioni: ' + (f.slice(0, 8).join('; ') || 'tutte riuscite'), !f.length); }
// 5. speciali tirate da fermo a ogni distanza, tutti i 48: il manichino si mette lui a tiro
{ const f = []; let peg = [0]; for (const id of ids) for (const l of [9, 10, 11]) for (const d of [222, 330, 450, 650, 900]) {
    const bit = [64, 72, 80][l - 9], C = gira(l, id, 'nfc7', 0, 7200, (C) => { const a = C.s.giocatori[0]; return a.super === 100 && a.azione < 0 && C.tick % 60 < 4 && C.tick > 60 ? bit : 0; }, (s) => { s.giocatori[1].x = 520 + d; });
    if (C.tick > peg[0]) peg = [C.tick, id, nomi[l], d]; if (C.sc.fase === 'prova') f.push(id + ' ' + nomi[l] + ' da ' + d + ' ' + C.sc.conti); } v('speciali da fermi, 720 prove: ' + (f.slice(0, 12).join('; ') || 'tutte a segno') + ' (la piu\' lunga ' + (peg[0] / 60).toFixed(0) + ' s, ' + peg.slice(1).join(' ') + ')', !f.length); }
// 6. tempismo umano: dito che sbaglia di tot millisecondi
for (const [l, centro, c, d] of [[13, 5, 128, 10], [14, 12, 16, 4], [7, 8, 48, 4]]) for (const ms of [30, 50, 80]) {
  let tot = 0, giri = 40, fuori = 0; for (let k = 0; k < giri; k++) {
    let bers = null, giu = 0; const C = gira(l, ids[(k * 5) % 48], ids[(k * 11 + 3) % 48], k & 1, 60 * 90, (C) => {
      if (l === 7 && C.sc.conti[0] < 2) return bot(C);
      const r = C.sc.resta; if (giu > 0) { giu--; return c; } if (r === 60) bers = Math.round(centro + gauss() * ms * 0.06); if (bers !== null && r === Math.max(1, bers)) { bers = null; giu = d; return c; } return 0; });
    tot += C.tick; if (C.sc.fase === 'prova') fuori++; }
  console.log('     ' + nomi[l].padEnd(9), 'errore del dito', ms + ' ms:', (tot / giri / 60).toFixed(1) + ' s in media,', fuori, 'su', giri, 'oltre 90 s'); }
// 7. tasti a caso per 10 minuti: nessun errore, la lezione resta valida
{ let ko = ''; try { for (let k = 0; k < 6; k++) { const C = campo(ids[k * 8], ids[k * 7 + 1], k & 1, 0); let b = 0; for (let i = 0; i < 12000 && !C.sc.finito; i++) { if (i % 7 === 0) b = Math.floor(caso() * 256); if (i % 900 === 899) [C.sc.salta, C.sc.indietro, () => C.sc.tocca(1420, 218), () => C.sc.tocca(1260, 218)][k % 4](); passo(C, b); const s = C.s; if (s.giocatori.some(g => !isFinite(g.x) || g.x < 210 || g.x > 1710)) throw new Error('fuori campo'); } } } catch (e) { ko = e.stack; } v('tasti a caso, salta e indietro: ' + (ko || 'nessun errore'), !ko); }
// 8. ripetibile: stessi comandi, stesso risultato
{ const f = () => { const C = campo('nfc9', 'nfc30', 0, 0); semina(77); for (let i = 0; i < 9000 && !C.sc.finito; i++) passo(C, bot(C)); return JSON.stringify([C.s, C.sc.esito]); }; v('due corse identiche', f() === f()); }
console.log(male ? 'FALLITE ' + male : 'TUTTO BENE');
