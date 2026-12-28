(function (N) {
  const cache = Object.create(null);
  const morbido = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  function ricolora(c, w, h, acceso, calzoni) {
    const im = c.getImageData(0, 0, w, h),
      d = im.data,
      n = w * h,
      P1 = new Float32Array(n),
      P2 = new Float32Array(n);
    // prima si riconoscono pelo, colori e grigi; poi la mappa si ammorbidisce, cosi' non restano puntini
    for (let giro = 0; giro < 2; giro++) {
    for (let k = 0; k < d.length; k += 4) {
      if (!d[k + 3]) continue;
      const r = d[k] / 255, g = d[k + 1] / 255, b = d[k + 2] / 255,
        M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, q = M - m;
      const sat = q < 0.004 ? 0 : q / (1 - Math.abs(2 * l - 1) + 0.001);
      let u = 0;
      if (q > 0.004) u = M === r ? ((g - b) / q + 6) % 6 : M === g ? (b - r) / q + 2 : (r - g) / q + 4;
      u *= 60;
      // pelo, legno, cuoio e pelle: arancio-marroni non troppo accesi
      const pelo = calzoni && k >> 2 > n * 0.665 && l < 0.42 ? 0 : morbido(4, 13, u) * (1 - morbido(41, 50, u)) * morbido(0.1, 0.2, sat) * (acceso ? 1 - Math.max(0, morbido(0.74, 0.86, sat) * morbido(0.3, 0.4, l) * (1 - morbido(23, 27, u))) : 1),
        p0 = giro ? P1[k >> 2] : 0,
        colore = morbido(0.1, 0.24, sat) * (1 - p0) * (calzoni && u > 4 && u < 50 ? 0 : 1),
        grigio = (1 - morbido(0.1, 0.24, sat)) * morbido(0.05, 0.14, l) * (1 - morbido(0.62, 0.86, l)) * (1 - 0.8 * p0) + (calzoni && u > 4 && u < 50 ? 1 - p0 : 0);
      if (!giro) {
        P1[k >> 2] = pelo;
        continue;
      }
      if (colore + grigio < 0.02) continue;
      const nu = (u + 158) % 360, ns = Math.min(1, sat * 0.95);
      const conv = (hh, ss, ll) => {
        const f = (n) => { const z = (n + hh / 30) % 12; return ll - ss * Math.min(ll, 1 - ll) * Math.max(-1, Math.min(z - 3, 9 - z, 1)); };
        return [f(0), f(8), f(4)];
      };
      const A = conv(nu, ns, l), G = conv(214, 0.42, Math.min(1, l * 1.12 + 0.03));
      const t0 = 1 - colore - grigio;
      d[k] = 255 * (r * t0 + A[0] * colore + G[0] * grigio);
      d[k + 1] = 255 * (g * t0 + A[1] * colore + G[1] * grigio);
      d[k + 2] = 255 * (b * t0 + A[2] * colore + G[2] * grigio);
    }
    if (!giro) {
      const R = (acceso ? 8 : 3) * (w >= 400 && w / h < 0.9 ? 2 : 1);
      [[1, w, h, w, P1, P2], [w, h, w, 1, P2, P1]].forEach(([passo, lung, righe, salto, da, a]) => {
        for (let y = 0; y < righe; y++) {
          let somma = 0;
          const o = y * salto;
          for (let x = -R; x < lung; x++) {
            if (x + R < lung) somma += da[o + (x + R) * passo];
            if (x - R - 1 >= 0) somma -= da[o + (x - R - 1) * passo];
            if (x >= 0) a[o + x * passo] = somma / (2 * R + 1);
          }
        }
      });
      for (let k = 0; k < n; k++) P1[k] = acceso ? morbido(0.42, 0.56, P1[k]) : morbido(0.3, 0.62, P1[k]);
    }
    }
    c.putImageData(im, 0, 0);
  }
  N.specchio = function (id, img) {
    if (!cache[id]) {
      const a = document.createElement("canvas");
      a.width = img.width;
      a.height = img.height;
      a.lw = img.lw;
      a.lh = img.lh;
      const c = a.getContext("2d");
      c.drawImage(img, 0, 0);
      // secondo costume, come nei picchiaduro veri: il pelo resta del suo colore, cambiano i vestiti
      try {
        ricolora(c, a.width, a.height, /^02-bepi/.test(id), /^nfc12/.test(id));        // Bepi ha il gilet arancione, Poldo i calzoni marroni come il pelo
      } catch (e) {
        // immagini non leggibili: velo di colore leggero
        c.globalCompositeOperation = "source-atop";
        c.fillStyle = "rgba(40,120,255,.3)";
        c.fillRect(0, 0, a.width, a.height);
      }
      cache[id] = a;
    }
    return cache[id];
  };
  // i secondi costumi dei personaggi nuovi si rifanno al volo: a partita finita lasciano la memoria
  N.specchio.lascia = function (tieni) { Object.keys(cache).forEach(function (k) { if (/^nfc\d+b?-/.test(k) && !tieni(k)) { cache[k].width = cache[k].height = 1; delete cache[k]; } }); };
  N.personaggi = Object.keys(N.dati).map((id) => ({
    id,
    nome: N.dati[id].nome,
    segreto: !!N.dati[id].segreto,
    doppio: !!N.dati[id].doppio,
    codice: !!N.dati[id].codice,
    nascosto: !!N.dati[id].nascosto,
    costume: N.dati[id].costume || ""
  }));
  N.nomiScene = N.scene;
  N.scene = Object.keys(N.nomiScene).map((id) => ({ id, nome: N.nomiScene[id] }));
  N.pronto = N.pronto.then(() => {
    N.caricato = true;
  });
})(window.NFC);
