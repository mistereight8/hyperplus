// I sei della Furia contro nutrie, Dei e bestie, computer contro computer dai due lati: quanto vince ognuno (bersaglio 46-57 su 100) e che danno servirebbe per arrivarci
//   node bil-furia.cjs [giri]
const fs = require('fs'), src = fs.readFileSync(__dirname + '/bil-duello.cjs', 'utf8').split('\n'), { N, ids } = require('./lib.cjs');
const duello = eval('(' + src[1].replace(/^function duello/, 'function').replace(/\}\s*$/, '}') + ')'), giri = +process.argv[2] || 1;
const camp = ['01-nane', 'nfc4', 'nfc7', 'nfc12', 'nfc17', 'nfc22', 'nfc28', 'nfc34', 'nfc39', 'nfc45', 'nfc50', 'nfc55', 'nfc60', 'nfc66', 'nfc75', 'nfc90', 'nfc110', 'nfc130', 'nfc160', 'nfc190'].filter((x) => ids.includes(x));
const solo = (process.argv[3] || '').split(',').filter(Boolean);
for (const id of N.furia.ID.concat(N.furia.BROLO)) {
  if (solo.length && !solo.includes(id)) continue;
  const forme = N.furia.catena(id), base = forme.map((f) => N.tempi[f].map((m) => m.danno)); let k = 1, fatto = '';
  for (let giro = 0; giro < giri; giro++) {
    forme.forEach((f, i) => N.tempi[f].forEach((m, j) => (m.danno = Math.max(1, Math.round(base[i][j] * k)))));
    let v = 0, n = 0; for (const b of camp) for (let q = 0; q < 2; q++) { if (duello(id, b, q, 2) === 1) v++; if (duello(b, id, q + 9, 2) === 2) v++; n += 2; }
    const r = (100 * v) / n; fatto += ' x' + k.toFixed(2) + '=' + Math.round(r) + '%'; if (r >= 46 && r <= 57) break; k *= 1 - (r - 51) * 0.006;
  }
  console.log(id, N.dati[id].nome + ':' + fatto);
}
