(function (N) {
  "use strict";
  const tipi = ["tecnico", "potenza", "assalto", "distanza", "presa", "mobile"];
  const ruoli = [
    0, 1, 2, 3, 4, 3, 2, 5, 0, 4, 5, 1, 3, 0, 4, 1, 3, 1, 1, 2, 0, 5, 1, 3, 2, 5, 5, 0, 4, 3, 4, 2, 5, 1, 1,
    3, 1, 0, 4, 3, 0, 0, 4, 5, 2, 0, 5, 1, 2, 5, 0, 1, 4, 1, 0, 3, 5, 0, 3, 1, 5, 3, 2, 1, 3, 0, 5
  ];
  const corr = [
    6, 11, 0, -5, 6, -4, -2, 0, 3, 3, 0, 1, -4, 0, 5, 2, 0, 3, 0, 1, 0, -3, 5, -5, 4, -8, 5, 7, 3, -4, 0,
    -1, 7, 1, 3, -4, 5, 0, -1, 3, 0, 0, 6, -3, 0, 0, -1, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  ];
  const bonus = [
    0, 10, 0, -2, 10, -14, -6, -2, 0, 6, -10, -3, 11, -4, 4, -3, 14, 1, 4, 8, 0, 2, 16, -3, 6, -20, -1, 12,
    -2, -2, -9, -3, 17, 2, -7, -3, -3, 1, 3, 13, -12, -2, 8, -8, -1, -9, -5, 13, 0, 18, 14, 2, 16, 8, 4, 0, 10, -14, 9, 3, 0, 0, 0, 8, -1, 0, 16
  ];
  Object.keys(N.dati).forEach((id, i) => {
    const d = N.dati[id],
      r = ruoli[i],
      ms = N.tempi[id],
      u = corr[i];
    d.ruolo = tipi[r];
    d.peso = [0, 3, 1, -1, 2, -2][r];
    d.scorza = [200, 224, 208, 192, 216, 184][r];          // vita: 200 = il doppio di una volta, chi e' piu' grosso ne ha di piu'
    d.v = d.v || (i ? 8 : 9);
    ms.forEach((m, k) => {
      if (k === 4 && m.danno * m.attive.length > 360) m.danno = Math.floor(336 / m.attive.length);
      if (k < 2) {
        const t = [0, 1, 0, 1, 0, -1][r];
        m.r += [5, 9, -2, -15, 14, -5][r] + u * 2;
        m.danno += u + [1, 8, -1, -5, 3, -2][r];
        if (i > 1) m.attive = m.attive.map((f) => [Math.max(4, f[0] + t), f[1] + t]);
        m.fine = Math.max(m.attive[0][1] + 7, m.fine + t);
        m.stop = Math.min(m.stop, m.fine - 3);
      } else if (k < 4) {
        if (m.kind === "p" && i !== 46) {
          m.stop = 8;
          m.danno = 38;
          m.fine = Math.max(49, m.fine);
        }
        if (m.kind === "h") m.fine = Math.max(m.fine, 45);
        if (m.kind === "t") {
          m.stop = 23;
          m.fine = 43;
        }
        if (m.kind === "l") m.stop = 21;
        if (i === 1 && k === 2) {
          m.r = 395;
          m.spinta = 7;
        }
        if (i === 1 && k === 3) m.r = 309;
        m.danno += m.attive.length > 1 ? Math.floor(u / 2) : u;
        if (m.kind === "s" && m.lancio && m.lancio < 20) m.lancio += 2;
        if (m.kind === "g" && i === 47) m.lancio = 23;
      }
      m.fine = Math.max(m.fine, m.attive[m.attive.length - 1][1] + 6);
      if (k < 4) m.danno = Math.floor((m.danno * (100 + bonus[i]) + 50) / 100);
      if (k >= 2 && k < 4 && !m.geometria) {
        const delta = [5, 10, 25, 40].includes(i) ? 3 : [4, 12, 22, 27, 32, 39, 47].includes(i) ? -3 : 0;
        m.fine = Math.max(m.attive[m.attive.length - 1][1] + 8, m.fine + delta);
      }
      if (i === 25 && k === 2) {
        m.stop = 7;
        m.danno = 35;
        m.attive = [
          [13, 14],
          [24, 25]
        ];
        m.fine = 53;
      }
      if (i === 25 && k === 3) {
        m.stop = 10;
        m.fine = 49;
        m.r = 348;
      }
    });
  });
})(window.NFC);
// Compensazione della portata in accovacciata e del recupero dopo gli attacchi a vuoto.
(function (N) {
  const correzioni = {
    7: [34, 10, -11],
    17: [26, 8, 1],
    19: [42, 14, -13],
    20: [48, 19, -14],
    22: [37, 12, -9],
    26: [24, 6, -8],
    28: [-7, -2, 6],
    31: [-21, -6, 0],
    35: [-32, -10, 6],
    36: [-29, -8, 5],
    37: [-43, -13, 5],
    38: [-7, -1, 4],
    43: [-9, -2, 6],
    46: [-24, -6, 0],
    47: [16, 5, -9]
  };
  Object.keys(N.dati).forEach((id, i) => {
    const t = correzioni[i + 1];
    if (!t) return;
    N.tempi[id].forEach((m, k) => {
      if (k < 4) m.danno = Math.floor((m.danno * (100 + t[2]) + 50) / 100);
    });
  });
  // Profilo dei normali per ruolo. L'avvio è comune per evitare che
  // il colpo più veloce vinca automaticamente tutti gli scambi ravvicinati.
  const profili = {
    // passo, pugno, calcio, portata pugno, portata calcio, recupero P, recupero K
    tecnico: [9,78,108,339,408,11,16],
    potenza: [9,80,111,335,404,12,17],
    assalto: [9,78,107,338,409,11,16],
    distanza:[9,77,107,340,410,11,16],
    presa:   [9,79,109,337,406,11,17],
    mobile:  [9,76,105,338,407,10,15]
  };
  Object.keys(N.dati).forEach(id=>{
    const d=N.dati[id], r=profili[d.ruolo];
    d.v=r[0];
    N.tempi[id].slice(0,2).forEach((m,k)=>{
      const inizio=k?10:6, fine=k?17:11;
      m.danno=r[1+k];
      m.r=r[3+k];
      m.fine=fine+r[5+k];
      m.attive=[[inizio,fine]];
      m.stop=k?20:18;
      m.spinta=k?42:12;
    });
  });
})(window.NFC);

// Le raffiche speciali non devono incatenare gli impatti senza risposta.
(function (N) {
  for (const id of Object.keys(N.tempi)) {
    for (const m of N.tempi[id].slice(2, 4)) {
      if (!m.lancio || m.attive.length < 2) continue;
      m.stop = Math.min(4, m.stop);
      m.fine += 5;
    }
  }
  const richiamo = N.tempi.nfc17[2];
  richiamo.attive = [
    [14, 15],
    [26, 27],
    [38, 39]
  ];
  richiamo.fine = 67;
  richiamo.danno = 36;
})(window.NFC);

// A parità di carica, riduciamo il divario tra lancio e super.
(function (N) {
  Object.keys(N.tempi).forEach(id => {
    const mosse = N.tempi[id];
    const lancio = mosse.slice(2, 4).find(m => m.lancio);
    if (lancio) {
      const percentuale = id === 'nfc26' ? 125 : 109;
      lancio.danno = Math.floor((lancio.danno * percentuale + 50) / 100);
    } else {
      const superMossa = mosse[4];
      const percentuale = ['nfc7','nfc19','nfc43','nfc31'].includes(id) ? 80 : 87;
      superMossa.danno = Math.floor((superMossa.danno * percentuale + 50) / 100);
    }
  });
})(window.NFC);
