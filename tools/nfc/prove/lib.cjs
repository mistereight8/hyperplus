// carica il motore vero (senza grafica) nell'ordine di hyper-scripts.txt
const fs = require('fs'), D = process.env.NFCDIR || '/home/claude/hyperplus/Resources/nfc';
global.window = global; global.Image = class {}; global.addEventListener = () => {};
const ctx = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {}, width: 1, data: [] }), set: (t, k, v) => (t[k] = v, true) });
global.document = { createElement: () => ({ getContext: ctx, width: 1, height: 1, style: {} }), addEventListener() {} };
for (const f of fs.readFileSync(D + '/hyper-scripts.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#')) {
  try { (0, eval)(fs.readFileSync(D + '/' + f, 'utf8')); } catch (e) { if (/motore|ia|taratura|stili|duello|dati|curve/.test(f)) throw e; console.log('salta', f, e.message.slice(0, 80)); }
}
const N = global.NFC, ids = N.personaggi.map(x => x.id);
const caso = (z) => () => { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; };
module.exports = { N, ids, caso };
