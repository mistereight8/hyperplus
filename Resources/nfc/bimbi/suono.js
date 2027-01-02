/* Suono di Nutria Fight Club: effetti sintetizzati al volo, pubblico, musica.
   Nessun file per gli effetti: i campioni nascono qui, a fettine di pochi millisecondi, e restano in memoria.
   Funziona anche in node (senza audio) per poterlo misurare: NFCSuono.rendi(nome) restituisce i campioni. */
(function (W) {
  "use strict";
  const PI = Math.PI,
    SR = 44100;
  const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
  const ora = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

  // ================================================================== strumenti di sintesi
  // Tela = un pezzo di suono in costruzione. Ogni strumento ci somma sopra il suo strato.
  function Tela(dur, sr, seme) {
    this.sr = sr;
    this.n = Math.ceil(dur * sr);
    this.b = new Float32Array(this.n);
    this.s = (seme * 2654435761) >>> 0 || 1;
    for (let i = 0; i < 6; i++) this.c();
  }
  Tela.prototype.c = function () {                     // caso 0..1, sempre uguale a parita' di seme
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Tela.prototype.tra = function (a, b) { return a + (b - a) * this.c(); };
  Tela.prototype.giu = function (p) { return 1 + (this.c() * 2 - 1) * (p || 0.06); };

  const K = new Float64Array(5);                       // coefficienti dell'ultimo filtro calcolato
  function coef(tipo, f, q, sr) {
    const w = (2 * PI * lim(f, 15, sr * 0.46)) / sr,
      cs = Math.cos(w),
      al = Math.sin(w) / (2 * q),
      a0 = 1 + al;
    let b0, b1, b2;
    if (tipo === "lp") { b1 = 1 - cs; b0 = b2 = b1 / 2; }
    else if (tipo === "hp") { b1 = -1 - cs; b0 = b2 = -b1 / 2; }
    else { b0 = al; b1 = 0; b2 = -al; }
    K[0] = b0 / a0; K[1] = b1 / a0; K[2] = b2 / a0; K[3] = (-2 * cs) / a0; K[4] = (1 - al) / a0;
  }
  const BL = 32, PEZZO = 2048;
  // inviluppi: "giu" = attacco e discesa; "arco" = sale fino a p e scende; "su" = cresce fino in fondo
  function invi(tipo, u, p, r) {
    if (u >= 1) return 0;
    if (tipo === "arco") return u < p ? Math.pow(u / p, 1.7) : Math.pow((1 - u) / (1 - p), 2);
    if (tipo === "su") return Math.pow(u, r || 2.2) * lim((1 - u) * 30, 0, 1);
    if (tipo === "piano") return lim((1 - u) / (p || 0.2), 0, 1);
    return Math.exp(-(r || 6.2) * u) * lim((1 - u) * 8, 0, 1);
  }
  // rumore filtrato: t inizio, d durata, v volume, f->g frequenza, q risonanza, a attacco, e inviluppo, tr tremolo [Hz, quanto]
  function rumK(z, k0, k1) {
    const b = z.b, sr = z.sr, o = z.o, na = z.na, i0 = z.i0, due = o.z === 2;
    let s = z.s, x1 = z.x1, x2 = z.x2, y1 = z.y1, y2 = z.y2, w1 = z.w1, w2 = z.w2, e0 = z.e0, br = z.br;
    for (let k = k0; k < k1; k += BL) {
      const u = k / z.n, fine = Math.min(k + BL, k1);
      let e1 = invi(z.e, (k + BL) / z.n, z.p, o.r) * o.v;
      if (o.tr) e1 *= 1 - o.tr[1] * (0.5 + 0.5 * Math.sin((2 * PI * o.tr[0] * k) / sr + (o.tr[2] || 0)));
      if (o.fl && (k & 511) === 0) z.fl = 1 - o.fl * z.S.c();
      if (o.fl) e1 *= z.fl;
      const f = z.e === "arco" ? z.f + (z.g - z.f) * invi("arco", u, z.p) : z.f * Math.pow(z.g / z.f, o.h ? 1 - Math.exp(-k / sr / o.h) : u);
      coef(z.tipo, f, z.q, sr);
      const b0 = K[0], b1 = K[1], b2 = K[2], a1 = K[3], a2 = K[4],
        comp = z.tipo === "bp" ? Math.min(7, Math.sqrt((9000 * z.q) / f)) : z.tipo === "lp" ? Math.min(6, Math.sqrt(9000 / f)) : 1,
        de = (e1 - e0) / BL;
      for (let i = k; i < fine; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) | 0;
        let x = s / 2147483648;
        if (o.sc) { br = br * 0.96 + x * 0.28; x = br; }
        let y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x;
        if (due) {
          const m = b0 * y + b1 * y1 + b2 * y2 - a1 * w1 - a2 * w2;
          w2 = w1; w1 = m; y2 = y1; y1 = y; y = m;
        } else { y2 = y1; y1 = y; }
        e0 += de;
        b[i0 + i] += y * e0 * comp * (i < na ? i / na : 1);
      }
      e0 = e1;
    }
    z.s = s; z.x1 = x1; z.x2 = x2; z.y1 = y1; z.y2 = y2; z.w1 = w1; z.w2 = w2; z.e0 = e0; z.br = br;
  }
  function* rum(S, o) {
    const i0 = Math.floor((o.t || 0) * S.sr), n = Math.floor(o.d * S.sr), m = Math.min(n, S.n - i0);
    if (m <= 0) return;
    const z = { S, b: S.b, sr: S.sr, o, i0, n, na: Math.max(1, (o.a === undefined ? 0.0006 : o.a) * S.sr), e: o.e || "giu", p: o.p || 0.4, tipo: o.b || "bp", f: o.f, g: o.g || o.f, q: o.q || 0.8,
      s: (S.c() * 4294967296) | 0, x1: 0, x2: 0, y1: 0, y2: 0, w1: 0, w2: 0, br: 0, fl: 1, e0: 0 };
    z.e0 = invi(z.e, 0, z.p, o.r) * o.v;
    for (let k = 0; k < m; k += PEZZO) { rumK(z, k, Math.min(m, k + PEZZO)); yield; }
  }
  // tono: f->g in un tempo h, onda sin/tri/saw/sq, k saturazione, fm [rapporto, indice, discesa], vi vibrato [Hz, quanto]
  function tonK(z, k0, k1) {
    const b = z.b, sr = z.sr, o = z.o, na = z.na, i0 = z.i0, on = z.on, kk = o.k || 0, nk = kk ? 1 / Math.tanh(kk) : 1, fm = o.fm;
    let ph = z.ph, pm = z.pm, e0 = z.e0;
    for (let k = k0; k < k1; k += BL) {
      const t = k / sr, fine = Math.min(k + BL, k1), e1 = invi(z.e, (k + BL) / z.n, z.p, o.r) * o.v * (o.tr ? 1 - o.tr[1] * (0.5 + 0.5 * Math.sin(2 * PI * o.tr[0] * t)) : 1);
      let f = o.pt ? punti(o.pt, k / z.n) : o.h ? z.g + (z.f - z.g) * Math.exp(-t / o.h) : z.f * Math.pow(z.g / z.f, k / z.n);
      if (o.vi) f *= 1 + o.vi[1] * Math.sin(2 * PI * o.vi[0] * t) * Math.min(1, t * 6);
      const dp = f / sr, de = (e1 - e0) / BL, ix = fm ? fm[1] * Math.exp(-t / (fm[2] || 0.2)) : 0;
      for (let i = k; i < fine; i++) {
        ph += dp;
        if (ph >= 1) ph -= 1;
        let y;
        if (fm) { pm += dp * fm[0]; if (pm >= 1) pm -= Math.floor(pm); y = Math.sin(2 * PI * ph + ix * Math.sin(2 * PI * pm)); }
        else if (on === 0) y = Math.sin(2 * PI * ph);
        else if (on === 1) y = 4 * Math.abs(ph - 0.5) - 1;
        else {
          y = 2 * ph - 1 - blep(ph, dp);
          if (on === 3) { let q = ph + (o.la || 0.5); if (q >= 1) q -= 1; y = y - (2 * q - 1 - blep(q, dp)); }
        }
        if (kk) y = Math.tanh(kk * y) * nk;
        e0 += de;
        b[i0 + i] += y * e0 * (i < na ? i / na : 1);
      }
      e0 = e1;
    }
    z.ph = ph; z.pm = pm; z.e0 = e0;
  }
  function blep(t, dt) {
    if (t < dt) { t /= dt; return t + t - t * t - 1; }
    if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
    return 0;
  }
  function punti(p, u) {                               // spezzata [u, valore, u, valore...] ammorbidita
    let j = 0;
    while (j + 2 < p.length && p[j + 2] <= u) j += 2;
    if (j + 2 >= p.length) return p[p.length - 1];
    let q = (u - p[j]) / (p[j + 2] - p[j]);
    q = q * q * (3 - 2 * q);
    return p[j + 1] + (p[j + 3] - p[j + 1]) * q;
  }
  const ONDE = { sin: 0, tri: 1, saw: 2, sq: 3 };
  function* ton(S, o) {
    const i0 = Math.floor((o.t || 0) * S.sr), n = Math.floor(o.d * S.sr), m = Math.min(n, S.n - i0);
    if (m <= 0) return;
    const z = { b: S.b, sr: S.sr, o, i0, n, na: Math.max(1, (o.a === undefined ? 0.001 : o.a) * S.sr), e: o.e || "giu", p: o.p || 0.4, f: o.f, g: o.g || o.f, on: ONDE[o.o || "sin"], ph: o.ph || 0, pm: 0, e0: 0 };
    z.e0 = invi(z.e, 0, z.p, o.r) * o.v;
    for (let k = 0; k < m; k += PEZZO) { tonK(z, k, Math.min(m, k + PEZZO)); yield; }
  }
  // corpo che risuona: parziali [rapporto, ampiezza, durata]; a = quanto tarda a fiorire
  function modK(z, b, i0, k0, m, w, amp, r, na) {
    const c = 2 * Math.cos(w) * r, rr = r * r;
    let y1 = k0 ? z[0] : 0, y2 = k0 ? z[1] : -Math.sin(w) / r;
    for (let i = k0; i < m; i++) {
      const y = c * y1 - rr * y2;
      y2 = y1; y1 = y;
      b[i0 + i] += y * amp * (i < na ? i / na : 1);
    }
    z[0] = y1; z[1] = y2;
  }
  function* mod(S, o) {
    const i0 = Math.floor((o.t || 0) * S.sr);
    const z = [0, 0];
    let fatti = 0;
    for (let j = 0; j < o.p.length; j++) {
      const q = o.p[j], f = o.f * q[0] * (1 + (S.c() - 0.5) * (o.sp || 0)), dec = q[2] * (o.l || 1);
      if (f > S.sr * 0.45) continue;
      const m = Math.min(Math.floor(dec * 1.25 * S.sr), S.n - i0);
      if (m <= 0) continue;
      for (let k = 0; k < m; k += 8192) {
        modK(z, S.b, i0, k, Math.min(m, k + 8192), (2 * PI * f) / S.sr, q[1] * o.v, Math.exp(-6.9 / (dec * S.sr)), Math.max(1, (o.a || 0.0004) * (q[3] || 1) * S.sr));
        fatti += 8192;
        if (fatti > 16000) { fatti = 0; yield; }
      }
    }
  }
  // grani: n briciole di rumore (o "s" goccioline intonate) sparse in d secondi; po > 1 le addensa all'inizio
  function* gra(S, o) {
    for (let j = 0; j < o.n; j++) {
      const u = Math.pow(S.c(), o.po || 1), f = o.f[0] * Math.pow(o.f[1] / o.f[0], S.c()), l = S.tra(o.l[0], o.l[1]), v = o.v * S.tra(0.35, 1) * (o.ca ? 1 - u * o.ca : 1), t = (o.t || 0) + u * o.d;
      if (o.b === "s") yield* ton(S, { t, d: l, v, f, g: f * (o.gl || 1), a: 0.0015 });
      else yield* rum(S, { t, d: l, v, f, g: f * (o.gl || 0.85), q: o.q || 1.4, a: 0.0003 });
    }
  }
  // corda pizzicata (Karplus-Strong)
  function corK(z, k0, k1) {
    const L = z.L, N = L.length, b = z.b, n = z.n;
    let p = z.p, y1 = z.y1;
    for (let i = k0; i < k1; i++) {
      const q = p + 1 === N ? 0 : p + 1, x = L[p] * (1 - z.fr) + L[q] * z.fr, y = (x * (1 - z.sm) + y1 * z.sm) * z.g;
      y1 = x; L[p] = y; p = q;
      b[z.i0 + i] += y * z.v * lim((n - i) / 400, 0, 1);
    }
    z.p = p; z.y1 = y1;
  }
  function* cor(S, o) {
    const i0 = Math.floor((o.t || 0) * S.sr), n = Math.min(Math.floor(o.d * S.sr), S.n - i0), T = S.sr / o.f - (o.sm || 0.4), N = Math.max(4, Math.floor(T) + 1);
    if (n <= 0) return;
    const L = new Float32Array(N);
    let y = 0;
    for (let i = 0; i < N; i++) { y += (S.c() * 2 - 1 - y) * (o.br || 0.7); L[i] = y; }
    const z = { b: S.b, i0, n, L, p: 0, y1: 0, fr: lim(N - T, 0, 1), sm: o.sm || 0.4, g: Math.exp(-6.9 / (o.f * (o.de || o.d))), v: o.v };
    for (let k = 0; k < n; k += PEZZO) { corK(z, k, Math.min(n, k + PEZZO)); yield; }
  }
  // voce: corde vocali a dente di sega piu' fiato, dentro quattro risonanze. vo = vocali da attraversare, f0 = spezzata
  const VOC = { a: [760, 1180, 2600, 3500], o: [470, 830, 2500, 3300], u: [330, 700, 2350, 3200], e: [460, 1800, 2500, 3400], i: [300, 2200, 2900, 3500], m: [250, 1100, 2200, 3200] };
  const PES = [1, 0.62, 0.3, 0.16];
  function voceK(z, k0, k1) {
    const b = z.b, sr = z.sr, o = z.o, st = z.st, C = z.C, vo = o.vo, al = o.al || 1;
    let ph = z.ph, s = z.s, tl = z.tl, e0 = z.e0;
    for (let k = k0; k < k1; k += 64) {
      const u = k / z.n, fine = Math.min(k + 64, k1), pu = u * (vo.length - 1), j = Math.min(vo.length - 1, Math.floor(pu)), A = VOC[vo[j]], B = VOC[vo[Math.min(vo.length - 1, j + 1)]], fr = pu - j;
      for (let q = 0; q < 4; q++) { coef("bp", (A[q] + (B[q] - A[q]) * fr) * al, 5 + q * 2.5, sr); C[q * 3] = K[0]; C[q * 3 + 1] = K[3]; C[q * 3 + 2] = K[4]; }
      if ((k & 255) === 0) z.ji = 1 + (z.S.c() - 0.5) * 0.03;
      const f = punti(o.f0, u) * z.ji * (1 + 0.018 * Math.sin((2 * PI * 5.3 * k) / sr + z.fv)), dp = f / sr, e1 = invi(z.e, (k + 64) / z.n, z.p, o.r) * o.v, de = (e1 - e0) / 64, so = o.so || 0.1;
      for (let i = k; i < fine; i++) {
        ph += dp;
        if (ph >= 1) ph -= 1;
        s = (Math.imul(s, 1664525) + 1013904223) | 0;
        tl += (2 * ph - 1 - blep(ph, dp) - tl) * 0.35;
        const x = tl * (1 - so) + (s / 2147483648) * so;
        let y = 0;
        for (let q = 0; q < 4; q++) {
          const p = q * 4, c = q * 3, w = C[c] * (x - st[p + 1]) - C[c + 1] * st[p + 2] - C[c + 2] * st[p + 3];
          st[p + 1] = st[p]; st[p] = x; st[p + 3] = st[p + 2]; st[p + 2] = w;
          y += w * PES[q];
        }
        e0 += de;
        b[z.i0 + i] += y * e0 * 3 * (i < z.na ? i / z.na : 1);
      }
      e0 = e1;
    }
    z.ph = ph; z.s = s; z.tl = tl; z.e0 = e0;
  }
  function* voce(S, o) {
    const i0 = Math.floor((o.t || 0) * S.sr), n = Math.floor(o.d * S.sr), m = Math.min(n, S.n - i0);
    if (m <= 0) return;
    const z = { S, b: S.b, sr: S.sr, o, i0, n, na: Math.max(1, (o.a || 0.02) * S.sr), e: o.e || "piano", p: o.p || 0.3, st: new Float64Array(16), C: new Float64Array(12), ph: S.c(), s: (S.c() * 4294967296) | 0, tl: 0, ji: 1, fv: S.c() * 6, e0: 0 };
    z.e0 = invi(z.e, 0, z.p, o.r) * o.v;
    for (let k = 0; k < m; k += PEZZO) { voceK(z, k, Math.min(m, k + PEZZO)); yield; }
  }
  // fiati: tre denti di sega scordati per nota dentro un passa-basso che si apre e si chiude
  function* fia(S, o) {
    const n = Math.ceil(o.d * S.sr), T = { b: new Float32Array(n), n, sr: S.sr }, i0 = Math.floor((o.t || 0) * S.sr);
    for (let j = 0; j < o.n.length; j++) {
      const f = 440 * Math.pow(2, (o.n[j] - 69) / 12);
      for (let q = -1; q < 2; q++) yield* ton(T, { d: o.d, v: 1, f: f * 0.975 * (1 + q * 0.0045), g: f * (1 + q * 0.0045), h: 0.018, o: "saw", e: "piano", p: o.co || 0.25, a: 0.012, ph: S.c(), vi: o.d > 0.5 ? [5.4, 0.006] : null });
    }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, w1 = 0, w2 = 0;
    const lu = o.lu || 1, v = o.v / Math.sqrt(o.n.length * 3);
    for (let k = 0; k < n; k += BL) {
      const t = k / S.sr;
      coef("lp", lu * (500 + 3600 * Math.min(1, t / 0.035) * (0.45 + 0.55 * Math.exp(-t / 0.16))), 0.9, S.sr);
      for (let i = k; i < Math.min(n, k + BL); i++) {
        const x = T.b[i], y = K[0] * x + K[1] * x1 + K[2] * x2 - K[3] * y1 - K[4] * y2, w = K[0] * y + K[1] * y1 + K[2] * y2 - K[3] * w1 - K[4] * w2;
        x2 = x1; x1 = x; y2 = y1; y1 = y; w2 = w1; w1 = w;
        if (i0 + i < S.n) S.b[i0 + i] += Math.tanh(w * 1.3) * v;
      }
      if ((k & 4095) === 0) yield;
    }
  }
  function* sat(S, k) {                                // saturazione: piu' corpo e picchi domati
    const b = S.b, c = 1 / Math.tanh(k);
    for (let i = 0; i < S.n; i += 16384) { for (let j = i; j < Math.min(S.n, i + 16384); j++) b[j] = Math.tanh(b[j] * k) * c; yield; }
  }
  function* fil(S, tipo, f, q, t0, t1, g) {            // filtro su tutto (o su un tratto), anche mobile verso g
    const b = S.b, a = Math.floor((t0 || 0) * S.sr), z = Math.min(S.n, t1 ? Math.floor(t1 * S.sr) : S.n);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let k = a; k < z; k += BL) {
      if (k === a || g) coef(tipo, g ? f * Math.pow(g / f, (k - a) / (z - a)) : f, q || 0.707, S.sr);
      const b0 = K[0], b1 = K[1], b2 = K[2], a1 = K[3], a2 = K[4];
      for (let i = k; i < Math.min(z, k + BL); i++) { const x = b[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; b[i] = y; }
      if (((k - a) & 8191) === 0) { const c = K.slice(); yield; K.set(c); }
    }
  }
  function* pareggia(S, meta) {                        // porta tutte le scene alla stessa forza, piegando i picchi
    const b = S.b, n = S.n, w = Math.floor(S.sr * 0.1);
    let e = 0, m = 1e-9, p = 0;
    for (let i = 0; i < n; i++) { const d = b[i] - p * 0.9; p = b[i]; e += d * d; if (i >= w) { const q = b[i - w] - (i > w ? b[i - w - 1] : 0) * 0.9; e -= q * q; } if (e > m) m = e; }
    const k = (meta * 0.62) / Math.sqrt(m / w);        // misura un po' schiarita: i bassi contano meno, come per l'orecchio
    yield;
    for (let i = 0; i < n; i++) { b[i] = Math.tanh(b[i] * Math.min(k, 9)); if ((i & 16383) === 16383) yield; }
    S.pari = true;
  }
  function* finisci(S) {                               // toglie la continua, sfuma i bordi, porta il picco a 1
    yield* fil(S, "hp", 24, 0.707);
    const b = S.b, n = S.n, a = Math.min(12, n), z = Math.min(Math.floor(S.sr * 0.012), n >> 1);
    if (!S.giro) {
      for (let i = 0; i < a; i++) b[i] *= i / a;
      for (let i = 0; i < z; i++) b[n - 1 - i] *= 0.5 - 0.5 * Math.cos((PI * i) / z);
    }
    yield;
    let p = 1e-9;
    for (let i = 0; i < n; i++) { const x = b[i] < 0 ? -b[i] : b[i]; if (x > p) p = x; }
    if (S.pari && p < 0.97) return;                    // scene gia' pareggiate
    p = 1 / p;
    for (let i = 0; i < n; i++) b[i] *= p;
  }

  // ================================================================== ricette dei suoni di base
  // un colpo e' fatto di strati: schiocco (transiente), pelle, nocche, corpo che scende, botta bassa, briciole
  function* colpo(S, o) {
    const t = o.t || 0, w = o.w, j = () => S.giu(0.09), v = o.v || 1;
    yield* rum(S, { t, d: 0.008 + 0.005 * w, v: 1.5 * v, f: 4300 * j(), q: 0.5, a: 0.0001 });
    yield* rum(S, { t: t + 0.0005, d: 0.05 + 0.07 * w, v: (1.7 + 0.5 * w) * v, f: o.p * j(), g: o.p * 0.42, q: 0.75, a: 0.0003, r: 4.6 });
    yield* rum(S, { t: t + S.tra(0.008, 0.014), d: 0.05 + 0.07 * w, v: 1.15 * v, f: o.p * 0.7 * j(), g: o.p * 0.32, q: 1, a: 0.0005, r: 4.6 });
    yield* rum(S, { t, d: 0.08 + 0.17 * w, v: (1.3 + 0.5 * w) * v, f: 560 * j(), g: 230, q: 0.8, a: 0.0008, r: 4.6 });
    yield* ton(S, { t, d: 0.09 + 0.15 * w, v: (0.62 + 0.2 * w) * v, f: o.f * 3.6 * j(), g: o.f * 1.25 * j(), h: 0.016 + 0.014 * w, k: 2 + w * 2, a: 0.0008, r: 5 });
    if (w > 0.35) yield* ton(S, { t, d: 0.14 + 0.2 * w, v: 0.42 * w * v, f: o.f * 1.7, g: o.f * 0.7, h: 0.06, k: 1.6, a: 0.004, r: 4.5 });
    if (o.br) yield* gra(S, { t: t + 0.02, d: 0.05 + 0.16 * w, n: o.br, v: 0.7 * v, f: [900, 4200], l: [0.006, 0.02 + 0.02 * w], po: 1.7, ca: 0.7 });
    if (w > 0.7) yield* rum(S, { t: t + 0.03, d: 0.4 * w, v: 0.8 * v, f: 1500, g: 300, q: 0.55, a: 0.012 });
  }
  const sfer = (S, o) => rum(S, Object.assign({ e: "arco", z: 2, q: 1.1, a: 0.002 }, o));
  function* applauso(S, t0, d, n, v) {                 // tante mani vere, ognuna col suo passo e il suo timbro
    for (let j = 0; j < n; j++) {
      const passo = S.tra(0.17, 0.27), f = S.tra(850, 2600), q = S.tra(1.1, 2.6), l = S.tra(0.014, 0.034), g = v * S.tra(0.25, 1);
      let t = t0 + S.c() * 0.5;
      const via = t0 + d * S.tra(0.7, 1);
      while (t < via) {
        const u = (t - t0) / d;
        yield* rum(S, { t, d: l * S.giu(0.2), v: g * Math.min(1, u * 5) * Math.min(1, (1 - u) * 2.6) * S.tra(0.65, 1), f: f * S.giu(0.06), g: f * 0.8, q, a: 0.0004, r: 5 });
        t += passo * S.giu(0.13);
      }
    }
  }
  function* coro(S, n, fn) { for (let j = 0; j < n; j++) yield* fn(j); }

  // nome: [durata, variazioni, volume, precedenza, riverbero, ricetta(S, variazione), campionamento]
  const R = {
    // ------------------------------------------------------------ colpi
    pugno_l: [0.19, 5, 0.5, 0, 0.05, function* (S) { yield* colpo(S, { w: 0.12, p: 2700, f: 118, br: 2 }); yield* sat(S, 1.7); }],
    pugno_m: [0.28, 5, 0.66, 0, 0.07, function* (S) { yield* colpo(S, { w: 0.42, p: 2150, f: 94, br: 5 }); yield* sat(S, 2.1); }],
    calcio: [0.36, 4, 0.74, 0, 0.09, function* (S) { yield* sfer(S, { d: 0.05, v: 0.1, f: 500, g: 1500 }); yield* colpo(S, { t: 0.004, w: 0.6, p: 1500, f: 76, br: 4 }); yield* sat(S, 2.3); }],
    pugno_p: [0.55, 5, 0.78, 0, 0.13, function* (S) { yield* colpo(S, { w: 1, p: 1900, f: 66, br: 10 }); yield* rum(S, { t: 0.012, d: 0.1, v: 0.5, f: 1100 * S.giu(), g: 420, q: 1.6 }); yield* sat(S, 2.7); }],
    lancio: [0.85, 3, 0.9, 1, 0.2, function* (S) {
      yield* colpo(S, { w: 1.1, p: 1100, f: 54, br: 0 });
      yield* rum(S, { d: 0.55, v: 1.2, f: 900, g: 170, q: 0.6 });
      yield* mod(S, { v: 0.16, f: 92 * S.giu(), sp: 0.03, p: [[1, 1, 0.3], [1.52, 0.7, 0.22], [2.31, 0.5, 0.16], [3.4, 0.4, 0.1]] });
      yield* gra(S, { t: 0.05, d: 0.5, n: 26, v: 0.7, f: [500, 3800], l: [0.008, 0.035], po: 1.6, ca: 0.85 });
      yield* colpo(S, { t: 0.17, w: 0.3, p: 900, f: 80, v: 0.3 });
      yield* sat(S, 2.4);
    }],
    parata: [0.26, 5, 0.5, 0, 0.08, function* (S) {
      yield* rum(S, { d: 0.016, v: 1.7, f: 3400 * S.giu(), q: 0.7, a: 0.0002 });
      yield* rum(S, { d: 0.12, v: 1.5, f: 900 * S.giu(), g: 420, q: 1.2 });
      yield* mod(S, { v: 0.34, f: 420 * S.giu(0.05), sp: 0.04, p: [[1, 1, 0.09], [1.83, 0.7, 0.07], [2.9, 0.5, 0.05], [5.1, 0.35, 0.035]] });
      yield* ton(S, { d: 0.12, v: 0.6, f: 260, g: 105, h: 0.02, k: 1.5 });
      yield* sat(S, 1.6);
    }],
    // tintinnio della parata perfetta: il soffio al contrario finisce quando il gioco riparte (10 fotogrammi)
    perfetta: [1.35, 2, 0.8, 1, 0.42, function* (S, v) {
      const f = v ? 2349.3 : 2217.5, P = [[1, 1, 1.0], [1.003, 0.6, 1.1], [2.76, 0.62, 0.62], [5.4, 0.34, 0.3], [8.93, 0.16, 0.14]];
      yield* rum(S, { d: 0.009, v: 1.1, f: 7200, q: 0.6, a: 0.0001 });
      yield* mod(S, { v: 0.62, f, p: P });
      yield* mod(S, { v: 0.3, f: f * 1.4983, p: P, l: 0.7 });
      yield* ton(S, { d: 0.1, v: 0.55, f: 330, g: 120, h: 0.018, k: 1.6 });
      yield* rum(S, { d: 0.17, v: 0.4, f: 1800, g: 9000, e: "su", q: 1.2, a: 0.02 });
      yield* ton(S, { d: 0.17, v: 0.16, f: f * 0.5, g: f, e: "su", a: 0.02 });
      yield* mod(S, { t: 0.168, v: 0.34, f: f * 2, p: P, l: 0.55 });
      yield* rum(S, { t: 0.168, d: 0.35, v: 0.12, f: 8800, b: "hp", q: 0.7 });
    }],
    contro: [0.75, 2, 0.8, 1, 0.24, function* (S) {
      yield* colpo(S, { w: 0.8, p: 2600, f: 72, br: 8 });
      yield* mod(S, { v: 0.3, f: 880 * S.giu(0.02), sp: 0.02, p: [[1, 1, 0.4], [1.41, 0.8, 0.34], [2.2, 0.6, 0.24], [3.17, 0.45, 0.16], [4.6, 0.3, 0.1]] });
      yield* rum(S, { d: 0.13, v: 0.55, f: 3600, g: 1300, q: 1.8 });
      yield* ton(S, { t: 0.02, d: 0.4, v: 0.25, f: 620, g: 120, o: "saw", k: 2 });
      yield* sat(S, 2.2);
    }],
    botto: [1.5, 2, 0.88, 1, 0.3, function* (S) {
      yield* colpo(S, { w: 1.15, p: 1500, f: 50, br: 0 });
      yield* rum(S, { d: 0.32, v: 1.5, f: 2400, g: 900, q: 0.5, r: 5 });
      yield* rum(S, { d: 1.35, v: 0.8, f: 1500, g: 170, h: 0.22, q: 0.6, r: 5 });
      yield* rum(S, { d: 0.9, v: 0.7, f: 1500, g: 90, h: 0.2, b: "lp", q: 0.8, r: 4.5 });
      yield* ton(S, { d: 1.1, v: 0.6, f: 150, g: 41, h: 0.13, k: 2.6, r: 4 });
      yield* gra(S, { t: 0.06, d: 0.9, n: 34, v: 0.75, f: [400, 4500], l: [0.01, 0.05], po: 1.8, ca: 0.9 });
      yield* mod(S, { v: 0.14, f: 140, sp: 0.05, p: [[1, 1, 0.8], [1.47, 0.8, 0.7], [2.09, 0.7, 0.55], [2.56, 0.5, 0.45], [3.9, 0.4, 0.3]] });
      yield* sat(S, 1.9);
    }],
    ko: [3.4, 1, 1, 1, 0.5, function* (S) {
      yield* colpo(S, { w: 1.2, p: 1700, f: 47, br: 0, v: 1.1 });
      yield* colpo(S, { t: 0.055, w: 0.9, p: 900, f: 60, br: 6, v: 0.6 });
      yield* ton(S, { d: 2.6, v: 0.62, f: 170, g: 36, h: 0.24, k: 3, r: 4.2 });
      yield* rum(S, { d: 0.45, v: 1.6, f: 3000, g: 1100, q: 0.45, r: 5 });
      yield* rum(S, { d: 3.1, v: 0.95, f: 1700, g: 130, h: 0.45, q: 0.55, r: 5 });
      yield* rum(S, { d: 1.2, v: 0.22, f: 7000, g: 3000, q: 0.6, r: 5 });
      yield* rum(S, { t: 0.04, d: 3, v: 0.4, f: 220, g: 90, q: 0.7, a: 0.05, r: 4, fl: 0.35 });
      yield* mod(S, { v: 0.16, f: 73.4, sp: 0.01, p: [[1, 1, 2.8], [1.49, 0.9, 2.4], [2.14, 0.7, 2], [2.76, 0.6, 1.6], [4.07, 0.45, 1.2], [5.43, 0.35, 0.9], [7.9, 0.25, 0.6]] });
      yield* gra(S, { t: 0.1, d: 1.9, n: 48, v: 0.8, f: [280, 4800], l: [0.012, 0.07], po: 1.7, ca: 0.92 });
      yield* sat(S, 1.9);
    }],
    // ------------------------------------------------------------ movimento
    fendente_l: [0.2, 5, 0.27, 0, 0.03, function* (S) { const f = S.giu(0.12); yield* sfer(S, { d: 0.17 * S.giu(0.1), v: 0.8, f: 500, g: 2500 * f, p: 0.42 }); yield* sfer(S, { t: 0.015, d: 0.12, v: 0.3, f: 1800, g: 6200 * f, p: 0.4 }); }],
    fendente_p: [0.34, 5, 0.42, 0, 0.05, function* (S) { const f = S.giu(0.12); yield* sfer(S, { d: 0.31, v: 0.9, f: 170, g: 950 * f, p: 0.45, q: 1.3 }); yield* sfer(S, { t: 0.03, d: 0.22, v: 0.4, f: 700, g: 3200 * f, p: 0.42 }); yield* ton(S, { d: 0.28, v: 0.12, f: 90, g: 150, e: "arco", p: 0.45 }); }],
    scatto: [0.32, 4, 0.4, 0, 0.05, function* (S) {
      yield* gra(S, { d: 0.05, n: 5, v: 0.4, f: [700, 2600], l: [0.006, 0.018] });
      yield* sfer(S, { d: 0.27, v: 1.6, f: 380, g: 1500 * S.giu(0.1), p: 0.25 });
      yield* rum(S, { d: 0.2, v: 0.35, f: 2600, g: 900, q: 0.8, a: 0.01, fl: 0.6 });
      yield* ton(S, { d: 0.09, v: 0.5, f: 150, g: 60, h: 0.02 });
    }],
    salto: [0.24, 4, 0.32, 0, 0.04, function* (S) {
      yield* rum(S, { d: 0.06, v: 1, f: 800 * S.giu(), g: 320, q: 0.8 });
      yield* ton(S, { d: 0.07, v: 0.35, f: 150, g: 70, h: 0.02 });
      yield* sfer(S, { t: 0.01, d: 0.21, v: 1.2, f: 420, g: 1700 * S.giu(0.1), p: 0.55 });
    }],
    terra: [0.3, 5, 0.44, 0, 0.08, function* (S) {
      yield* ton(S, { d: 0.17, v: 0.7, f: 190 * S.giu(), g: 66, h: 0.02, k: 2 });
      yield* rum(S, { d: 0.09, v: 1.6, f: 620 * S.giu(), g: 200, q: 0.7 });
      yield* rum(S, { t: S.tra(0.02, 0.035), d: 0.08, v: 1.1, f: 560, g: 200, q: 0.9 });
      yield* gra(S, { t: 0.01, d: 0.17, n: 8, v: 0.6, f: [900, 4200], l: [0.004, 0.014], po: 1.4 });
      yield* sat(S, 1.4);
    }],
    getto: [0.42, 4, 0.5, 0, 0.1, function* (S) {
      yield* ton(S, { d: 0.09, v: 0.8, f: 240, g: 80, h: 0.02, k: 1.6 });
      yield* sfer(S, { d: 0.4, v: 0.75, f: 420, g: 2300 * S.giu(0.1), p: 0.18 });
      yield* rum(S, { d: 0.03, v: 0.5, f: 2400, q: 0.8 });
      yield* ton(S, { d: 0.26, v: 0.2, f: 820 * S.giu(), g: 260, o: "tri" });
    }],
    // ------------------------------------------------------------ super e round
    "super": [1.25, 1, 0.86, 1, 0.34, function* (S) {
      yield* rum(S, { d: 0.42, v: 0.6, f: 300, g: 6500, e: "su", q: 1.1, r: 1.6 });
      yield* ton(S, { d: 0.42, v: 0.34, f: 98, g: 784, o: "saw", e: "su", r: 1.5, k: 1.5 });
      yield* ton(S, { d: 0.42, v: 0.26, f: 147, g: 1176, o: "saw", e: "su", r: 1.5, k: 1.5 });
      yield* ton(S, { d: 0.16, v: 0.7, f: 170, g: 52, h: 0.03, k: 2 });
      yield* colpo(S, { t: 0.42, w: 1, p: 1300, f: 50, br: 0 });
      yield* ton(S, { t: 0.42, d: 0.75, v: 0.5, f: 120, g: 42, h: 0.1, k: 2.6, r: 4 });
      yield* rum(S, { t: 0.42, d: 0.8, v: 1, f: 3600, g: 300, h: 0.12, q: 0.5 });
      yield* fia(S, { t: 0.42, d: 0.6, v: 0.6, n: [38, 45, 50, 57], co: 0.8 });
      yield* sat(S, 2);
    }],
    gong: [3.6, 1, 0.72, 1, 0.35, function* (S) {
      yield* ton(S, { d: 0.2, v: 0.6, f: 150, g: 70, h: 0.03, k: 1.4 });
      yield* rum(S, { d: 0.06, v: 0.45, f: 900, g: 400, q: 0.8 });
      const p = [];
      for (let j = 0; j < 30; j++) { const r = 1 + j * 0.47 + S.c() * 0.4 + j * j * 0.011; p.push([r, (j === 0 ? 0.9 : 1) / (1 + j * 0.07), 5.2 / (1 + j * 0.07), 1 + j * 1.6]); }
      yield* mod(S, { v: 0.32, f: 98, a: 0.004, p });
      yield* mod(S, { v: 0.2, f: 98.9, a: 0.006, p: [[1, 1, 4.6], [1.98, 0.7, 3.8], [2.74, 0.5, 3]] });
      yield* rum(S, { d: 1.1, v: 0.16, f: 2600, g: 1500, q: 0.6, e: "arco", p: 0.12 });
      yield* sat(S, 1.5);
    }],
    via: [1.35, 1, 0.8, 1, 0.3, function* (S) {
      yield* colpo(S, { w: 0.9, p: 1600, f: 62, br: 5 });
      yield* fia(S, { d: 0.13, v: 0.75, n: [50, 57, 62, 69], lu: 1.2 });
      yield* fia(S, { t: 0.15, d: 0.8, v: 0.95, n: [45, 57, 64, 69, 73, 76], co: 0.6, lu: 1.3 });
      yield* ton(S, { t: 0.15, d: 0.5, v: 0.8, f: 180, g: 55, h: 0.04, k: 1.8 });
      yield* rum(S, { t: 0.15, d: 1.1, v: 0.3, f: 5500, b: "hp", q: 0.7 });
      yield* sat(S, 1.7);
    }],
    tic: [0.22, 2, 0.5, 2, 0.12, function* (S, v) {
      yield* rum(S, { d: 0.008, v: 0.7, f: 5200, q: 0.8, a: 0.0002 });
      yield* mod(S, { v: 0.6, f: v ? 1318 : 988, p: [[1, 1, 0.13], [2.76, 0.4, 0.06], [4.1, 0.25, 0.04]] });
      yield* ton(S, { d: 0.09, v: 0.5, f: 190, g: 90, h: 0.02 });
    }],
    cicala: [1.25, 1, 0.66, 2, 0.25, function* (S) {
      for (const q of [[233, 0.5], [236.5, 0.5], [349.6, 0.4], [118, 0.6]]) yield* ton(S, { d: 1.15, v: q[1], f: q[0], o: "sq", e: "piano", p: 0.08, a: 0.006, tr: [58, 0.35] });
      yield* fil(S, "lp", 2600, 0.8);
      yield* rum(S, { d: 0.03, v: 0.6, f: 1500, q: 0.8 });
      yield* sat(S, 2.2);
    }],
    piena: [0.95, 1, 0.5, 1, 0.3, function* (S) {
      yield* rum(S, { d: 0.26, v: 0.25, f: 900, g: 7000, e: "su", q: 1.2 });
      for (const q of [[81, 0], [85, 0.055], [88, 0.11], [93, 0.165]]) yield* mod(S, { t: q[1], v: 0.4, f: 440 * Math.pow(2, (q[0] - 69) / 12), p: [[1, 1, 0.5], [2, 0.35, 0.35], [2.76, 0.3, 0.2], [5.4, 0.15, 0.1]] });
      yield* fia(S, { t: 0.165, d: 0.4, v: 0.3, n: [57, 64, 69], co: 0.8 });
      yield* rum(S, { t: 0.165, d: 0.6, v: 0.08, f: 9000, b: "hp", q: 0.7 });
    }],
    porselo: [0.75, 3, 0.5, 1, 0.12, function* (S) {   // il porselo della nonna: un grugnito e lo strillo
      for (const q of [[0, 0.1], [0.12, 0.09]]) { yield* ton(S, { t: q[0], d: q[1], v: 0.6, f: 130 * S.giu(), g: 88, o: "saw", h: 0.03, tr: [31, 0.8] }); yield* rum(S, { t: q[0], d: q[1], v: 0.8, f: 700, g: 380, q: 1.4 }); }
      yield* ton(S, { t: 0.24, d: 0.42, v: 0.55, f: 1250 * S.giu(0.1), g: 620, o: "saw", h: 0.18, p: 0.5, tr: [23, 0.45] });
      yield* ton(S, { t: 0.24, d: 0.42, v: 0.3, f: 1880 * S.giu(0.1), g: 930, o: "sq", h: 0.18, p: 0.5, tr: [23, 0.45] });
      yield* rum(S, { t: 0.24, d: 0.4, v: 0.5, f: 3200, g: 1500, q: 1.6 });
      yield* sat(S, 1.6);
    }],
    nastro: [1.1, 1, 0.42, 1, 0.15, function* (S) {   // il giradischi che si ferma
      yield* ton(S, { d: 1, v: 0.5, f: 420, g: 26, o: "saw", h: 0.3, e: "piano", p: 0.6 });
      yield* ton(S, { d: 1, v: 0.4, f: 636, g: 39, o: "sq", h: 0.3, e: "piano", p: 0.6 });
      yield* rum(S, { d: 1, v: 0.35, f: 2600, g: 120, h: 0.3, q: 0.9, e: "piano", p: 0.6 });
      yield* fil(S, "lp", 3200, 0.8, 0, 0, 220);
    }],
    cuore: [0.5, 1, 0.5, 2, 0.05, function* (S) {
      yield* ton(S, { d: 0.18, v: 1, f: 95, g: 48, h: 0.03, k: 1.4, a: 0.004 });
      yield* ton(S, { t: 0.2, d: 0.2, v: 0.7, f: 82, g: 42, h: 0.03, k: 1.4, a: 0.004 });
      yield* rum(S, { d: 0.05, v: 0.15, f: 300, q: 0.8 });
    }],
    // ------------------------------------------------------------ menu, gettone, presentazione
    muovi: [0.1, 4, 0.26, 0, 0.04, function* (S, v) {  // nocca sul bancone
      yield* rum(S, { d: 0.006, v: 0.5, f: 3800, q: 0.8, a: 0.0002 });
      yield* mod(S, { v: 0.7, f: 640 * [1, 1.06, 0.95, 1.12][v], p: [[1, 1, 0.055], [2.3, 0.5, 0.035], [4.2, 0.3, 0.02]] });
      yield* ton(S, { d: 0.05, v: 0.4, f: 210, g: 130, h: 0.02 });
    }],
    conferma: [0.95, 1, 0.55, 0, 0.25, function* (S) { // cin cin
      const B = [[1, 1, 0.7], [1.006, 0.5, 0.75], [2.62, 0.55, 0.42], [4.75, 0.3, 0.2], [7.3, 0.18, 0.1]];
      yield* rum(S, { d: 0.006, v: 0.7, f: 6500, q: 0.8, a: 0.0001 });
      yield* mod(S, { v: 0.45, f: 1568, p: B });
      yield* mod(S, { t: 0.075, v: 0.5, f: 2093, p: B });
      yield* ton(S, { d: 0.14, v: 0.7, f: 200, g: 70, h: 0.025, k: 1.6 });
      yield* fia(S, { t: 0.02, d: 0.24, v: 0.35, n: [55, 62, 67], co: 0.7 });
    }],
    annulla: [0.3, 1, 0.42, 0, 0.08, function* (S) {
      yield* mod(S, { v: 0.6, f: 420, p: [[1, 1, 0.08], [2.3, 0.4, 0.05]] });
      yield* mod(S, { t: 0.085, v: 0.7, f: 300, p: [[1, 1, 0.1], [2.3, 0.4, 0.06]] });
      yield* ton(S, { t: 0.085, d: 0.15, v: 0.7, f: 150, g: 70, h: 0.03 });
      yield* rum(S, { d: 0.12, v: 0.2, f: 1200, g: 400, q: 0.9 });
    }],
    nega: [0.32, 1, 0.45, 0, 0.06, function* (S) {
      for (const t of [0, 0.13]) { yield* ton(S, { t, d: 0.13, v: 0.6, f: 118, o: "sq", e: "piano", p: 0.25, k: 1.5 }); yield* ton(S, { t, d: 0.13, v: 0.4, f: 124, o: "saw", e: "piano", p: 0.25 }); }
      yield* fil(S, "lp", 1500, 0.9);
    }],
    caso: [0.95, 1, 0.45, 2, 0.12, function* (S) {     // dadi sul tavolo che rallentano
      let t = 0, p = 0.035;
      while (t < 0.7) { yield* mod(S, { t, v: S.tra(0.4, 0.8), f: S.tra(900, 1700), p: [[1, 1, 0.03], [2.7, 0.5, 0.02]] }); yield* rum(S, { t, d: 0.012, v: 0.3, f: S.tra(2000, 4000) }); t += p; p *= 1.13; }
      yield* mod(S, { t: 0.76, v: 0.8, f: 1318, p: [[1, 1, 0.16], [2.76, 0.4, 0.08]] });
      yield* ton(S, { t: 0.76, d: 0.12, v: 0.6, f: 180, g: 80, h: 0.02 });
    }],
    gettone: [1.1, 1, 0.55, 1, 0.22, function* (S) {
      const P = [[1, 1, 0.8], [1.008, 0.7, 0.7], [2.41, 0.6, 0.45], [3.9, 0.4, 0.25], [5.6, 0.25, 0.15]];
      yield* rum(S, { d: 0.005, v: 0.7, f: 7000, q: 0.8, a: 0.0001 });
      yield* mod(S, { v: 0.35, f: 1975, p: P, l: 0.3 });
      yield* mod(S, { t: 0.085, v: 0.6, f: 2637, p: P });
      for (let j = 0; j < 5; j++) yield* mod(S, { t: 0.4 + j * 0.07 - j * j * 0.005, v: 0.12 - j * 0.018, f: 3100, p: P, l: 0.12 });
      yield* ton(S, { t: 0.085, d: 0.1, v: 0.4, f: 260, g: 110, h: 0.02 });
    }],
    vs: [1.7, 1, 0.92, 1, 0.4, function* (S) {
      yield* rum(S, { d: 0.22, v: 0.45, f: 500, g: 5000, e: "su", q: 1 });
      yield* colpo(S, { t: 0.22, w: 1.15, p: 1500, f: 48, br: 12 });
      yield* mod(S, { t: 0.22, v: 0.2, f: 187, sp: 0.02, p: [[1, 1, 1.1], [1.51, 0.9, 1], [2.27, 0.8, 0.8], [3.1, 0.6, 0.6], [4.42, 0.5, 0.45], [6.1, 0.4, 0.3]] });
      yield* rum(S, { t: 0.22, d: 0.35, v: 1.3, f: 3000, g: 900, q: 0.5, r: 5 });
      yield* rum(S, { t: 0.22, d: 1.4, v: 0.7, f: 1600, g: 180, h: 0.25, q: 0.6, r: 5 });
      yield* fia(S, { t: 0.22, d: 0.9, v: 0.6, n: [33, 45, 52, 57], co: 0.8 });
      yield* sat(S, 2.3);
    }],
    // ------------------------------------------------------------ pubblico
    folla: [6, 1, 0.55, 2, 0, function* (S) {          // brusio da sagra: 16 voci che chiacchierano, chiude in cerchio
      const vo = ["aeo", "oai", "euo", "iao", "aoe", "oie"], g = 0.6, L = S.n;
      const T = new Tela(6 + g, S.sr, 77);
      yield* coro(T, 16, function* () {
        let t = -T.c() * 0.5;
        const f = T.c() < 0.55 ? T.tra(95, 150) : T.tra(170, 250), v = T.tra(0.05, 0.18), al = f > 160 ? 1.14 : 1;
        while (t < 6 + g) {
          const d = T.tra(0.13, 0.32), a = f * T.giu(0.14);
          if (t >= 0) yield* voce(T, { t, d, v: v * T.tra(0.4, 1), vo: vo[Math.floor(T.c() * 6)], f0: [0, a, 1, a * T.tra(0.82, 1.12)], so: 0.2, al, e: "arco", p: 0.4 });
          t += d * 0.9 + (T.c() < 0.2 ? T.tra(0.2, 0.9) : 0);
        }
      });
      yield* rum(T, { d: 6 + g, v: 0.022, f: 520, q: 0.5, e: "piano", p: 0.001, fl: 0.3 });
      for (let k = 0; k < 9; k++) yield* mod(T, { t: T.tra(0, 6), v: 0.02, f: T.tra(1900, 3300), p: [[1, 1, 0.2], [2.7, 0.4, 0.1]] });
      yield* fil(T, "lp", 3400, 0.7);
      const m = Math.floor(g * S.sr);
      S.b.set(T.b.subarray(0, L));
      yield;
      for (let i = 0; i < m; i++) { const u = i / m; S.b[i] = T.b[i] * Math.sqrt(u) + T.b[L + i] * Math.sqrt(1 - u); }
      S.giro = true;
    }, 22050],
    ooh: [1.5, 2, 0.6, 2, 0.35, function* (S, v) {
      yield* coro(S, 15, function* () {
        const f = S.c() < 0.6 ? S.tra(120, 185) : S.tra(210, 300), d = S.tra(0.95, 1.35);
        yield* voce(S, { t: S.tra(0, 0.13), d, v: S.tra(0.3, 0.8), vo: v ? "aou" : "uoou", f0: [0, f * 0.9, 0.25, f * 1.3, 1, f * 0.72], so: 0.16, al: f > 200 ? 1.13 : 1, e: "arco", p: 0.24, a: 0.05 });
      });
      yield* rum(S, { d: 1.3, v: 0.12, f: 650, q: 0.7, e: "arco", p: 0.25 });
      yield* sat(S, 1.3);
    }, 32000],
    ovazione: [3.4, 2, 0.72, 2, 0.4, function* (S) {
      yield* coro(S, 18, function* () {
        const f = S.c() < 0.55 ? S.tra(170, 260) : S.tra(290, 430), d = S.tra(1.3, 2.7);
        yield* voce(S, { t: S.tra(0, 0.3), d, v: S.tra(0.25, 0.6), vo: S.c() < 0.5 ? "eaae" : "iee", f0: [0, f * 0.8, 0.15, f * 1.2, 0.6, f * 1.1, 1, f * 0.75], so: 0.22, al: f > 280 ? 1.15 : 1.03, e: "arco", p: 0.22, a: 0.05 });
      });
      yield* rum(S, { d: 3, v: 0.14, f: 1100, q: 0.6, e: "arco", p: 0.2 });
      yield* applauso(S, 0.1, 3.2, 52, 2);
      for (const q of [[0.5, 1900, 3100], [1.15, 2100, 2700]]) yield* ton(S, { t: q[0], d: 0.42, v: 0.09, f: q[1], pt: [0, q[1], 0.35, q[2], 0.6, q[1], 1, q[2] * 1.05], e: "piano", p: 0.2, a: 0.02 });
      yield* sat(S, 1.4);
    }, 32000],
    risata: [1.9, 1, 0.55, 2, 0.3, function* (S) {
      yield* coro(S, 11, function* () {
        const f = S.c() < 0.55 ? S.tra(150, 230) : S.tra(260, 390), passo = S.tra(0.15, 0.21), n = Math.floor(S.tra(4, 8)), vo = ["a", "a", "e", "o", "i"][Math.floor(S.c() * 5)], g = S.tra(0.3, 0.8);
        let t = S.tra(0, 0.35);
        for (let k = 0; k < n && t < 1.6; k++) {
          const h = f * (1.25 - 0.55 * (k / n)) * S.giu(0.04);
          yield* rum(S, { t, d: 0.05, v: g * 0.14, f: 1500, q: 0.7, e: "arco" });
          yield* voce(S, { t: t + 0.03, d: passo * 0.68, v: g * (1 - (0.5 * k) / n), vo: vo + vo, f0: [0, h * 1.12, 1, h * 0.86], so: 0.2, al: f > 250 ? 1.15 : 1, e: "arco", p: 0.3, a: 0.01 });
          t += passo * S.giu(0.06);
        }
      });
      yield* sat(S, 1.3);
    }, 32000],
    fischi: [2.2, 1, 0.55, 2, 0.32, function* (S) {
      yield* coro(S, 12, function* () {
        const f = S.tra(95, 210);
        yield* voce(S, { t: S.tra(0, 0.4), d: S.tra(1.1, 1.7), v: S.tra(0.3, 0.7), vo: "ouu", f0: [0, f * 1.1, 0.3, f, 1, f * 0.72], so: 0.14, e: "arco", p: 0.3, a: 0.06 });
      });
      for (let j = 0; j < 5; j++) { const f = S.tra(1700, 2700); yield* ton(S, { t: S.tra(0, 1.1), d: S.tra(0.4, 0.8), v: S.tra(0.05, 0.13), f, pt: [0, f * 0.8, 0.2, f * 1.25, 0.55, f * 1.2, 1, f * 0.7], vi: [24, 0.02], e: "piano", p: 0.25, a: 0.02 }); }
      yield* sat(S, 1.3);
    }, 32000],
    // ------------------------------------------------------------ squilli finali
    vittoria: [2.9, 1, 0.8, 2, 0.35, function* (S) {
      const N = [[0, 0.13, [55, 62, 67, 71]], [0.15, 0.13, [55, 62, 67, 71]], [0.3, 0.13, [55, 62, 67, 74]], [0.45, 0.32, [52, 60, 67, 76]], [0.82, 0.15, [50, 57, 66, 74]], [1.02, 1.5, [43, 55, 62, 67, 71, 79]]];
      for (const q of N) { yield* fia(S, { t: q[0], d: q[1] + 0.05, v: 0.8, n: q[2], co: 0.5, lu: 1.3 }); yield* ton(S, { t: q[0], d: 0.22, v: 0.5, f: 170, g: 82, h: 0.03, k: 1.5 }); }
      yield* rum(S, { t: 0.7, d: 0.32, v: 0.3, f: 900, g: 7000, e: "su", q: 0.8 });
      yield* rum(S, { t: 1.02, d: 1.8, v: 0.3, f: 5200, b: "hp", q: 0.7, r: 4.5 });
      yield* mod(S, { t: 1.02, v: 0.16, f: 1568, p: [[1, 1, 1], [1.5, 0.6, 0.8], [2, 0.6, 0.8], [3.01, 0.3, 0.5]] });
      yield* sat(S, 1.5);
    }],
    vinto: [1.9, 1, 0.82, 2, 0.35, function* (S) {     // round vinto: tre squilli e l'accordo, mentre si balla
      const N = [[0, 0.1, [55, 62, 67, 71]], [0.12, 0.1, [57, 64, 69, 72]], [0.24, 0.1, [59, 66, 71, 74]], [0.4, 1.05, [43, 55, 62, 67, 74, 79]]];
      for (const q of N) { yield* fia(S, { t: q[0], d: q[1] + 0.05, v: 0.85, n: q[2], co: 0.55, lu: 1.35 }); yield* ton(S, { t: q[0], d: 0.2, v: 0.5, f: 170, g: 82, h: 0.03, k: 1.5 }); }
      yield* rum(S, { t: 0.4, d: 1.2, v: 0.28, f: 5200, b: "hp", q: 0.7, r: 4.5 });
      yield* sat(S, 1.5);
    }],
    perfect: [2.2, 1, 0.76, 2, 0.4, function* (S) {    // arpeggio che sale e accordo luminoso
      const A = [67, 71, 74, 79, 83, 86, 91];
      for (let j = 0; j < 7; j++) yield* mod(S, { t: j * 0.055, v: 0.36, f: 440 * Math.pow(2, (A[j] - 69) / 12), p: [[1, 1, 0.8], [2, 0.4, 0.5], [2.76, 0.3, 0.3], [5.4, 0.15, 0.12]] });
      yield* fia(S, { t: 0.4, d: 1.2, v: 0.75, n: [43, 55, 62, 66, 71, 78], co: 0.7, lu: 1.2 });
      yield* ton(S, { t: 0.4, d: 0.5, v: 0.7, f: 170, g: 50, h: 0.04, k: 1.7 });
      yield* rum(S, { t: 0.4, d: 1.6, v: 0.2, f: 6800, b: "hp", q: 0.7, r: 4.5 });
      yield* sat(S, 1.4);
    }],
    // ------------------------------------------------------------ carica: l'aria attorno a chi prepara la mossa
    carica_fiamme: [0.5, 1, 0.42, 2, 0.15, function* (S) { yield* rum(S, { d: 0.48, v: 0.8, f: 300, g: 1500, q: 0.7, e: "su", r: 1, fl: 0.5, a: 0.03 }); yield* gra(S, { d: 0.42, n: 16, v: 0.4, f: [1500, 6000], l: [0.003, 0.01] }); }],
    carica_orbita: [0.5, 1, 0.36, 2, 0.15, function* (S) { for (let j = 0; j < 5; j++) yield* sfer(S, { t: j * 0.08, d: 0.13, v: 0.3 + j * 0.13, f: 500, g: 1300 + j * 420 }); yield* ton(S, { d: 0.46, v: 0.25, f: 220, g: 660, o: "tri", e: "su", r: 1, tr: [12, 0.7] }); }],
    carica_cerchi: [0.5, 1, 0.38, 2, 0.2, function* (S) { for (const q of [1, 1.5, 2.01]) yield* ton(S, { d: 0.47, v: 0.4 / q, f: 130 * q, g: 390 * q, e: "su", r: 1.1, tr: [16, 0.6], a: 0.02 }); yield* rum(S, { d: 0.46, v: 0.2, f: 600, g: 3000, e: "su", q: 2 }); }],
    carica_fulmini: [0.5, 1, 0.4, 2, 0.15, function* (S) { yield* ton(S, { d: 0.46, v: 0.4, f: 100, g: 140, o: "saw", e: "su", r: 0.7, tr: [50, 0.8], k: 2 }); yield* gra(S, { d: 0.44, n: 26, v: 0.6, f: [2500, 8000], l: [0.002, 0.012], po: 0.7 }); }],
    carica_bolle: [0.55, 1, 0.42, 2, 0.15, function* (S) { yield* gra(S, { d: 0.46, n: 15, v: 0.6, f: [280, 1200], l: [0.03, 0.07], b: "s", gl: 1.9 }); yield* rum(S, { d: 0.5, v: 0.25, f: 400, g: 900, e: "arco", p: 0.7 }); }],
    carica_vento: [0.55, 1, 0.4, 2, 0.15, function* (S) { yield* sfer(S, { d: 0.54, v: 0.8, f: 300, g: 1700, p: 0.75, q: 2.2 }); yield* sfer(S, { d: 0.5, v: 0.35, f: 900, g: 4200, p: 0.7 }); }],
    carica_scosse: [0.55, 1, 0.46, 2, 0.15, function* (S) { yield* rum(S, { d: 0.52, v: 0.9, f: 90, g: 190, b: "lp", q: 0.9, e: "su", r: 0.8, fl: 0.5 }); yield* gra(S, { d: 0.48, n: 16, v: 0.45, f: [500, 2600], l: [0.005, 0.02], po: 0.7 }); yield* sat(S, 1.5); }],
    carica_neve: [0.6, 1, 0.38, 2, 0.25, function* (S) { for (let j = 0; j < 9; j++) yield* mod(S, { t: j * 0.05, v: 0.35, f: S.tra(2800, 4600), p: [[1, 1, 0.12], [1.52, 0.6, 0.09], [2.3, 0.4, 0.06]] }); yield* sfer(S, { d: 0.55, v: 0.3, f: 900, g: 3000, p: 0.6 }); }]
  };

  // ================================================================== materiali: un solo tocco per ciascuno
  // (S, t inizio, v volume, p altezza, g 1 se e' il tocco grosso)
  const G = (r, a, d) => [r, a, d];
  const M = {
    pesce: function* (S, t, v, p, g) {                 // schiaffo bagnato e guizzo
      yield* rum(S, { t, d: 0.05, v: v * 0.8, f: 1500 * p, g: 600, q: 0.9 });
      yield* ton(S, { t, d: 0.11, v: v * 0.6, f: 300 * p, g: 110, h: 0.02 });
      for (let j = 0; j < 3; j++) yield* ton(S, { t: t + 0.03 + j * 0.022, d: 0.03, v: v * 0.35, f: S.tra(500, 900) * p, g: S.tra(1100, 1900) * p });
      if (g) yield* gra(S, { t: t + 0.02, d: 0.25, n: 12, v: v * 0.3, f: [600, 2400], l: [0.01, 0.03], b: "s", gl: 1.6, ca: 0.6 });
    },
    acqua: function* (S, t, v, p, g) {
      yield* rum(S, { t, d: g ? 0.6 : 0.2, v: v * 0.75, f: 2600 * p, g: 700, q: 0.6, a: 0.006, fl: 0.3 });
      yield* ton(S, { t, d: 0.09, v: v * 0.35, f: 420 * p, g: 150, h: 0.03 });
      yield* gra(S, { t: t + 0.01, d: g ? 0.5 : 0.16, n: g ? 18 : 6, v: v * 0.42, f: [420 * p, 1700 * p], l: [0.02, 0.05], b: "s", gl: 1.8, ca: 0.5 });
    },
    sasso: function* (S, t, v, p, g) {
      yield* rum(S, { t, d: 0.02, v: v * 0.8, f: 1900 * p, q: 1 });
      yield* mod(S, { t, v: v * 0.5, f: 210 * p, sp: 0.1, p: [G(1, 1, 0.07), G(1.63, 0.8, 0.05), G(2.7, 0.7, 0.04), G(4.4, 0.4, 0.03)] });
      yield* ton(S, { t, d: 0.14, v: v * 0.6, f: 170 * p, g: 60, h: 0.02, k: 1.5 });
      yield* gra(S, { t: t + 0.01, d: g ? 0.6 : 0.12, n: g ? 24 : 5, v: v * 0.4, f: [500, 3600], l: [0.006, g ? 0.04 : 0.018], po: 1.5, ca: 0.8 });
    },
    stoffa: function* (S, t, v, p) {
      yield* rum(S, { t, d: 0.13, v: v * 0.6, f: 900 * p, g: 2200 * p, q: 0.7, e: "arco", p: 0.25 });
      yield* rum(S, { t, d: 0.05, v: v * 0.6, f: 420 * p, q: 0.8 });
      yield* ton(S, { t, d: 0.1, v: v * 0.5, f: 190 * p, g: 80, h: 0.02 });
    },
    monete: function* (S, t, v, p, g) {
      const n = g ? 9 : 2;
      for (let j = 0; j < n; j++) yield* mod(S, { t: t + (j ? S.c() * (g ? 0.32 : 0.05) : 0), v: v * (j ? 0.24 : 0.36), f: S.tra(2300, 3900) * p, sp: 0.02, p: [G(1, 1, 0.2), G(1.013, 0.6, 0.18), G(2.43, 0.6, 0.11), G(3.87, 0.35, 0.06)] });
      yield* rum(S, { t, d: 0.008, v: v * 0.4, f: 6500, q: 0.8 });
    },
    catena: function* (S, t, v, p, g) {
      const n = g ? 16 : 5, l = g ? 0.42 : 0.1;
      for (let j = 0; j < n; j++) yield* mod(S, { t: t + (l * j) / n + S.c() * 0.012, v: v * S.tra(0.1, 0.3), f: S.tra(900, 2100) * p, sp: 0.05, p: [G(1, 1, 0.06), G(1.57, 0.8, 0.05), G(2.31, 0.6, 0.035), G(3.9, 0.4, 0.02)] });
      yield* rum(S, { t, d: 0.04, v: v * 0.5, f: 3000 * p, g: 1500, q: 1 });
      if (g) yield* mod(S, { t, v: v * 0.35, f: 310 * p, sp: 0.03, p: [G(1, 1, 0.4), G(1.73, 0.8, 0.3), G(2.9, 0.6, 0.2), G(4.3, 0.4, 0.12)] });
    },
    fuoco: function* (S, t, v, p, g) {
      yield* rum(S, { t, d: g ? 0.7 : 0.26, v: v * 0.8, f: 320 * p, g: 900 * p, q: 0.6, e: "arco", p: 0.2, fl: 0.5 });
      yield* rum(S, { t, d: g ? 0.6 : 0.2, v: v * 0.3, f: 2400, g: 1000, q: 0.6, a: 0.02, fl: 0.6 });
      yield* gra(S, { t, d: g ? 0.7 : 0.25, n: g ? 26 : 8, v: v * 0.4, f: [1500, 6500], l: [0.002, 0.009], ca: 0.5 });
    },
    vetro: function* (S, t, v, p, g) {
      yield* rum(S, { t, d: 0.02, v: v * 0.6, f: 5200, q: 0.8 });
      const n = g ? 12 : 3;
      for (let j = 0; j < n; j++) yield* mod(S, { t: t + (j ? S.c() * (g ? 0.35 : 0.06) : 0), v: v * S.tra(0.12, 0.3), f: S.tra(1800, 4600) * p, p: [G(1, 1, 0.12), G(2.62, 0.5, 0.07), G(4.7, 0.25, 0.04)] });
    },
    pugno: function* (S, t, v, p, g) { yield* colpo(S, { t, w: g ? 0.9 : 0.25, p: 2100 * p, f: 88 * p, br: g ? 5 : 0, v }); },
    sberla: function* (S, t, v, p, g) {                // mano aperta
      for (const q of [0, 0.006, 0.012]) yield* rum(S, { t: t + q, d: g ? 0.09 : 0.04, v: v * 0.75, f: S.tra(1500, 2300) * p, g: 900, q: 0.9, a: 0.0002 });
      yield* ton(S, { t, d: 0.09, v: v * 0.5, f: 260 * p, g: 110, h: 0.015 });
      if (g) yield* rum(S, { t: t + 0.02, d: 0.4, v: v * 0.22, f: 1500, g: 500, q: 0.6 });
    },
    chiodo: function* (S, t, v, p, g) {
      yield* rum(S, { t, d: 0.01, v: v * 0.8, f: 4200, q: 0.9 });
      yield* mod(S, { t, v: v * 0.42, f: 1450 * p, sp: 0.02, p: [G(1, 1, g ? 0.4 : 0.14), G(2.76, 0.8, 0.12), G(5.4, 0.4, 0.06)] });
      yield* ton(S, { t, d: 0.07, v: v * 0.6, f: 240, g: 100, h: 0.015 });
    },
    lama: function* (S, t, v, p, g) {
      yield* sfer(S, { t, d: 0.1, v: v * 0.6, f: 1200 * p, g: 6500 * p, p: 0.5 });
      yield* mod(S, { t: t + 0.045, v: v * 0.2, f: 2700 * p, sp: 0.02, p: [G(1, 1, g ? 0.5 : 0.22), G(1.34, 0.8, 0.2), G(2.1, 0.6, 0.14), G(3.3, 0.4, 0.09)] });
      yield* rum(S, { t: t + 0.045, d: 0.03, v: v * 0.6, f: 5200, g: 2600, q: 1 });
    },
    vino: function* (S, t, v, p, g) {                  // glu glu
      const n = g ? 9 : 3;
      for (let j = 0; j < n; j++) { const f = S.tra(210, 330) * p * (1 + (0.6 * j) / n); yield* ton(S, { t: t + j * 0.052, d: 0.055, v: v * 0.6, f, g: f * 1.75, a: 0.005, e: "arco", p: 0.3 }); }
      yield* rum(S, { t, d: g ? 0.5 : 0.14, v: v * 0.5, f: 1700 * p, g: 700, q: 0.7, a: 0.006 });
      yield* ton(S, { t, d: 0.1, v: v * 0.45, f: 300, g: 100, h: 0.02 });
    },
    carta: function* (S, t, v, p, g) {
      yield* rum(S, { t, d: 0.022, v: v * 0.8, f: 3300 * p, g: 1900, q: 0.8, a: 0.0002 });
      yield* gra(S, { t: t + 0.004, d: g ? 0.35 : 0.06, n: g ? 22 : 6, v: v * 0.55, f: [1800 * p, 6500], l: [0.003, 0.012], q: 1.2, ca: 0.6 });
      yield* rum(S, { t, d: 0.05, v: v * 0.4, f: 700 * p, q: 1 });
    },
    carne: function* (S, t, v, p, g) {                 // panza e gelatina
      yield* ton(S, { t, d: g ? 0.42 : 0.17, v: v * 0.9, f: 120 * p, g: 70 * p, vi: [13, 0.35], k: 1.3 });
      yield* rum(S, { t, d: 0.09, v: v * 0.6, f: 650 * p, g: 260, q: 1.2 });
      for (let j = 0; j < (g ? 5 : 2); j++) yield* ton(S, { t: t + 0.02 + j * 0.045, d: 0.045, v: v * 0.35, f: S.tra(260, 420) * p, g: S.tra(520, 820) * p, e: "arco" });
    },
    flipper: function* (S, t, v, p, g) {               // campanello e funghetto
      yield* rum(S, { t, d: 0.01, v: v * 0.6, f: 2600, q: 0.8 });
      yield* ton(S, { t, d: 0.05, v: v * 0.6, f: 210, g: 90, h: 0.01 });
      const f = [1047, 1319, 1568, 2093][Math.floor(S.c() * 4)] * p;
      for (let j = 0; j < (g ? 5 : 2); j++) yield* mod(S, { t: t + j * 0.045, v: v * 0.4 * (1 - j * 0.13), f, p: [G(1, 1, 0.3), G(2.01, 0.5, 0.2), G(3.02, 0.3, 0.12), G(5.4, 0.15, 0.06)] });
    },
    paglia: function* (S, t, v, p, g) {
      yield* gra(S, { t, d: g ? 0.6 : 0.16, n: g ? 55 : 16, v: v * 0.75, f: [1700 * p, 7000], l: [0.003, 0.014], q: 1, ca: 0.6 });
      yield* rum(S, { t, d: 0.13, v: v * 0.55, f: 380 * p, g: 180, q: 0.8 });
    },
    anatra: function* (S, t, v, p, g) {                // qua!
      const n = g ? 3 : 1;
      for (let j = 0; j < n; j++) {
        const f = S.tra(300, 390) * p, d = 0.15;
        yield* voce(S, { t: t + j * 0.17, d, v: v * 0.85, vo: "eae", f0: [0, f * 1.05, 0.25, f * 1.25, 1, f * 0.8], al: 1.55, so: 0.24, e: "arco", p: 0.22, a: 0.004 });
        yield* ton(S, { t: t + j * 0.17, d, v: v * 0.22, f: f * 1.2, g: f * 0.85, o: "sq", la: 0.14, e: "arco", p: 0.22, tr: [68, 0.7] });
      }
      yield* rum(S, { t, d: 0.09, v: v * 0.25, f: 1400, g: 2600, e: "arco" });
    },
    gomma: function* (S, t, v, p, g) {                 // rimbalzo e stridio
      yield* ton(S, { t, d: 0.18, v: v * 0.85, f: 105 * p, g: 185 * p, h: 0.05, k: 1.4 });
      yield* rum(S, { t, d: 0.06, v: v * 0.5, f: 420 * p, q: 1.1 });
      if (g) { yield* ton(S, { t: t + 0.03, d: 0.34, v: v * 0.2, f: 1050 * p, g: 720 * p, o: "saw", vi: [37, 0.05], e: "arco", p: 0.3, k: 1.5 }); yield* rum(S, { t: t + 0.03, d: 0.34, v: v * 0.3, f: 1900 * p, g: 1300, q: 3, e: "arco", p: 0.3 }); }
    },
    phon: function* (S, t, v, p, g) {                  // asciugacapelli
      const d = g ? 0.7 : 0.24;
      yield* ton(S, { t, d, v: v * 0.3, f: 210 * p, g: 430 * p, h: 0.07, o: "saw", e: "arco", p: 0.4, k: 1.5 });
      yield* rum(S, { t, d, v: v * 0.8, f: 1500 * p, g: 2600, q: 0.7, e: "arco", p: 0.4 });
    },
    borsa: function* (S, t, v, p, g) { yield* M.stoffa(S, t, v, p * 0.85, g); yield* M.monete(S, t + 0.012, v * 0.5, 0.9, g); yield* mod(S, { t: t + 0.05, v: v * 0.25, f: 1900, p: [G(1, 1, 0.03), G(2.3, 0.6, 0.02)] }); },
    nacchere: function* (S, t, v, p, g) {
      const n = g ? 7 : 3;
      for (let j = 0; j < n; j++) { const q = t + j * (g ? 0.048 : 0.036); yield* mod(S, { t: q, v: v * (j === n - 1 ? 0.8 : 0.5), f: (j % 2 ? 1500 : 1750) * p, p: [G(1, 1, 0.035), G(1.72, 0.7, 0.026), G(2.9, 0.4, 0.016)] }); yield* rum(S, { t: q, d: 0.007, v: v * 0.4, f: 3200, q: 0.9 }); }
    },
    polenta: function* (S, t, v, p, g) {               // splot!
      yield* rum(S, { t, d: g ? 0.2 : 0.1, v: v * 0.7, f: 480 * p, g: 190, q: 1.3 });
      yield* ton(S, { t, d: g ? 0.24 : 0.13, v: v * 0.9, f: 170 * p, g: 62, h: 0.045, k: 1.5 });
      yield* ton(S, { t: t + 0.05, d: 0.09, v: v * 0.6, f: 180 * p, g: 560 * p, e: "arco", p: 0.6 });
      yield* gra(S, { t: t + 0.03, d: g ? 0.5 : 0.14, n: g ? 14 : 4, v: v * 0.42, f: [230, 700], l: [0.03, 0.07], b: "s", gl: 1.9, ca: 0.4 });
    },
    basso: function* (S, t, v, p, g) {                 // cassa dritta
      yield* ton(S, { t, d: g ? 0.42 : 0.2, v: v * 0.8, f: 210 * p, g: 50 * p, h: 0.035, k: 3.2, r: 4 });
      yield* rum(S, { t, d: 0.014, v: v * 1.5, f: 3000, q: 0.7 });
      yield* rum(S, { t, d: 0.06, v: v * 0.8, f: 420, g: 240, q: 1 });
      if (g) yield* ton(S, { t: t + 0.03, d: 0.5, v: v * 0.45, f: 55 * p, o: "saw", tr: [9.2, 0.85], k: 3, r: 2.5 });
    },
    graffio: function* (S, t, v, p, g) {               // il disco avanti e indietro
      const n = g ? 4 : 2, l = 0.085;
      for (let j = 0; j < n; j++) {
        const su = j % 2 === 0, a = su ? 380 : 1900, b = su ? 2300 : 330;
        yield* rum(S, { t: t + j * l, d: l, v: v * 0.8, f: a * p, g: b * p, q: 2.6, e: "arco", p: 0.5 });
        yield* ton(S, { t: t + j * l, d: l, v: v * 0.4, f: a * 0.4 * p, g: b * 0.4 * p, o: "saw", e: "arco", p: 0.5, k: 1.8 });
      }
    },
    ruota: function* (S, t, v, p, g) {                 // drin drin e ruota libera
      const n = g ? 9 : 4;
      for (let j = 0; j < n; j++) yield* mod(S, { t: t + j * 0.034, v: v * 0.3, f: (j % 2 ? 2350 : 2480) * p, p: [G(1, 1, 0.22), G(2.7, 0.5, 0.12), G(5.1, 0.2, 0.06)] });
      for (let j = 0; j < n * 1.5; j++) yield* rum(S, { t: t + j * 0.024, d: 0.004, v: v * 0.4, f: 3600, q: 1.5 });
    },
    righello: function* (S, t, v, p, g) {              // righello che vibra sul bordo del tavolo
      const d = g ? 0.42 : 0.22;
      yield* ton(S, { t, d, v: v * 0.55, f: 95 * p, g: 210 * p, o: "tri", tr: [27, 0.6], k: 2 });
      yield* rum(S, { t, d: 0.008, v: v * 0.7, f: 2600, q: 0.9 });
      yield* mod(S, { t, v: v * 0.35, f: 830 * p, p: [G(1, 1, 0.05), G(2.4, 0.6, 0.03)] });
    },
    campana: function* (S, t, v, p, g) {
      const l = g ? 1.5 : 0.55;
      yield* mod(S, { t, v: v * 0.36, f: 392 * p, l, p: [G(0.5, 0.7, 1.3), G(1, 1, 1), G(1.19, 0.75, 0.8), G(1.5, 0.45, 0.6), G(2, 0.9, 0.6), G(2.52, 0.4, 0.35), G(3.01, 0.35, 0.28), G(4.1, 0.25, 0.18)] });
      yield* rum(S, { t, d: 0.02, v: v * 0.5, f: 2400, q: 0.9 });
    },
    cassa: function* (S, t, v, p, g) {                 // registratore di cassa: cha-ching
      yield* rum(S, { t, d: 0.025, v: v * 0.6, f: 1700, q: 1 });
      yield* mod(S, { t, v: v * 0.3, f: 500, p: [G(1, 1, 0.05), G(2.1, 0.7, 0.04)] });
      yield* mod(S, { t: t + 0.07, v: v * 0.42, f: 2093 * p, p: [G(1, 1, g ? 0.6 : 0.3), G(1.26, 0.8, 0.3), G(2.76, 0.4, 0.15)] });
      yield* M.monete(S, t + 0.09, v * 0.5, 1, g);
    },
    motore: function* (S, t, v, p, g) {                // carrello del plotter
      const n = g ? 4 : 1;
      for (let j = 0; j < n; j++) {
        const a = j % 2 ? 620 : 380, b = j % 2 ? 380 : 620;
        yield* ton(S, { t: t + j * 0.13, d: 0.12, v: v * 0.42, f: a * p, g: b * p, o: "sq", e: "piano", p: 0.2, tr: [95, 0.4] });
        yield* rum(S, { t: t + j * 0.13, d: 0.12, v: v * 0.5, f: 2600 * p, g: 3600, q: 1.4, e: "piano", p: 0.2 });
        yield* rum(S, { t: t + j * 0.13 + 0.12, d: 0.01, v: v * 0.6, f: 1400, q: 1 });
      }
    },
    fantasma: function* (S, t, v, p, g) {              // buuu
      const f = S.tra(250, 330) * p, d = g ? 0.95 : 0.4;
      yield* voce(S, { t, d, v: v * 0.7, vo: "uuou", f0: [0, f * 0.8, 0.35, f * 1.35, 1, f * 0.75], so: 0.24, al: 1.1, e: "arco", p: 0.35, a: 0.03 });
      yield* ton(S, { t, d, v: v * 0.25, f: f * 2, pt: [0, f * 1.6, 0.35, f * 2.7, 1, f * 1.5], e: "arco", p: 0.35, vi: [6, 0.03] });
      yield* rum(S, { t, d, v: v * 0.25, f: 900, g: 1700, q: 2.5, e: "arco", p: 0.35 });
    },
    regalo: function* (S, t, v, p, g) {                // carta da pacchi e sonagli
      yield* M.carta(S, t, v * 0.7, 0.8, g);
      for (let j = 0; j < (g ? 9 : 3); j++) yield* mod(S, { t: t + j * 0.045, v: v * 0.2, f: S.tra(3300, 4300) * p, sp: 0.04, p: [G(1, 1, 0.1), G(1.31, 0.8, 0.08), G(1.83, 0.6, 0.06)] });
      yield* ton(S, { t, d: 0.11, v: v * 0.6, f: 180, g: 75, h: 0.02 });
    },
    sputo: function* (S, t, v, p, g) {                 // sput! pop!
      yield* ton(S, { t, d: 0.05, v: v * 0.8, f: 300 * p, g: 1000 * p, e: "arco", p: 0.6 });
      yield* rum(S, { t, d: 0.03, v: v * 0.55, f: 1500 * p, q: 1 });
      yield* rum(S, { t: t + 0.02, d: g ? 0.45 : 0.13, v: v * 0.45, f: 3000 * p, g: 800, q: 0.6, a: 0.005, tr: g ? [34, 0.7] : null });
    },
    glitch: function* (S, t, v, p, g) {
      const n = g ? 12 : 4;
      for (let j = 0; j < n; j++) {
        const q = t + j * 0.03, f = [110, 220, 440, 880, 1760, 3520][Math.floor(S.c() * 6)] * p, x = S.c();
        if (x < 0.55) yield* ton(S, { t: q, d: 0.028, v: v * 0.42, f, o: "sq", e: "piano", p: 0.08, a: 0.0005 });
        else if (x < 0.85) yield* rum(S, { t: q, d: 0.026, v: v * 0.6, f: S.tra(700, 6000), q: 3, e: "piano", p: 0.08 });
      }
      yield* ton(S, { t, d: 0.09, v: v * 0.5, f: 160, g: 60, o: "sq", h: 0.02 });
    },
    fumo: function* (S, t, v, p, g) {                  // boccata: bolle nella pipa ad acqua e pufff
      yield* gra(S, { t, d: g ? 0.4 : 0.13, n: g ? 14 : 5, v: v * 0.6, f: [170 * p, 420 * p], l: [0.03, 0.06], b: "s", gl: 1.7 });
      yield* rum(S, { t: t + 0.02, d: g ? 0.8 : 0.28, v: v * 0.75, f: 1300 * p, g: 420, q: 0.6, e: "arco", p: 0.18 });
    },
    laser: function* (S, t, v, p, g) {
      yield* ton(S, { t, d: g ? 0.34 : 0.17, v: v * 0.6, f: 3400 * p, g: 190 * p, h: 0.05, o: "saw", k: 1.6 });
      yield* ton(S, { t, d: g ? 0.3 : 0.14, v: v * 0.4, f: 5000 * p, g: 320 * p, h: 0.04, fm: [1.5, 3, 0.1] });
      yield* rum(S, { t, d: 0.05, v: v * 0.4, f: 5200, g: 1500, q: 1 });
    },
    teiera: function* (S, t, v, p, g) {                // porcellana, bollore, fischio
      yield* mod(S, { t, v: v * 0.4, f: 1250 * p, p: [G(1, 1, 0.16), G(2.3, 0.7, 0.1), G(3.9, 0.4, 0.05)] });
      yield* rum(S, { t, d: g ? 0.7 : 0.25, v: v * 0.6, f: 5200, g: 3000, q: 0.6, a: 0.01 });
      yield* gra(S, { t, d: g ? 0.6 : 0.2, n: g ? 14 : 5, v: v * 0.35, f: [350, 900], l: [0.02, 0.045], b: "s", gl: 1.8 });
    },
    treccia: function* (S, t, v, p, g) {               // frustata
      yield* sfer(S, { t, d: 0.1, v: v * 0.55, f: 500 * p, g: 3600 * p, p: 0.85 });
      yield* rum(S, { t: t + 0.085, d: 0.012, v: v, f: 4200 * p, q: 0.7, a: 0.0001 });
      yield* rum(S, { t: t + 0.087, d: g ? 0.3 : 0.1, v: v * 0.45, f: 2300, g: 700, q: 0.7 });
    },
    palla: function* (S, t, v, p, g) {                 // pallone calciato
      yield* ton(S, { t, d: 0.19, v: v * 0.95, f: 240 * p, g: 92 * p, h: 0.02, k: 1.7 });
      yield* rum(S, { t, d: 0.03, v: v * 0.7, f: 1300 * p, q: 0.9 });
      yield* mod(S, { t, v: v * 0.25, f: 330 * p, p: [G(1, 1, 0.09), G(1.6, 0.6, 0.06)] });
      if (g) yield* gra(S, { t: t + 0.03, d: 0.3, n: 14, v: v * 0.3, f: [400, 1800], l: [0.01, 0.03], ca: 0.6 });
    },
    chitarra: function* (S, t, v, p, g) {              // accordo distorto
      const d = g ? 1.1 : 0.3, n = Math.ceil(d * S.sr), T = new Tela(d, S.sr, 5 + Math.floor(S.c() * 900)), i0 = Math.floor(t * S.sr);
      for (const f of [82.4, 123.5, 164.8, 247]) { yield* cor(T, { d, v: 0.5, f: f * p, br: 0.9, sm: 0.35, de: g ? 2.6 : 0.5 }); yield* cor(T, { d, v: 0.4, f: f * p * 1.004, br: 0.8, sm: 0.35, de: g ? 2.6 : 0.5 }); }
      yield* fil(T, "hp", 130, 0.7);
      yield* sat(T, 9);
      yield* fil(T, "lp", 4200, 0.8);
      yield* fil(T, "lp", 5200, 0.7);
      if (g) yield* ton(T, { t: 0.3, d: 0.75, v: 0.35, f: 1318 * p, g: 1318 * p, e: "arco", p: 0.7, vi: [6, 0.012], k: 2 });
      for (let i = 0; i < n && i0 + i < S.n; i++) S.b[i0 + i] += T.b[i] * v * 0.55 * lim((n - i) / 900, 0, 1);
    },
    ventaglio: function* (S, t, v, p, g) {             // seta che schiocca
      yield* gra(S, { t, d: 0.05, n: 7, v: v * 0.5, f: [1800, 4200], l: [0.004, 0.009], po: 0.8 });
      yield* rum(S, { t: t + 0.05, d: 0.03, v: v * 0.8, f: 2100 * p, g: 1200, q: 0.8, a: 0.0002 });
      yield* sfer(S, { t: t + 0.03, d: g ? 0.4 : 0.18, v: v * 0.5, f: 500, g: 2300 * p, p: 0.3 });
    },
    formaggio: function* (S, t, v, p, g) {             // il filo che si tira e poi schiocca
      const d = g ? 0.5 : 0.22, f = 230 * p;
      yield* ton(S, { t, d, v: v * 0.4, f, g: f * 2.6, o: "saw", e: "su", r: 0.5, vi: [31, 0.06], a: 0.01 });
      yield* rum(S, { t, d, v: v * 0.5, f: 700 * p, g: 1900 * p, q: 4, e: "su", r: 0.6, tr: [31, 0.6] });
      yield* ton(S, { t: t + d, d: 0.08, v: v * 0.8, f: 640 * p, g: 150, h: 0.015 });
      yield* M.polenta(S, t + d + 0.01, v * 0.7, 1.2, g);
    },
    fulmine: function* (S, t, v, p, g) {
      yield* rum(S, { t, d: 0.018, v: v, f: 5200, q: 0.6, a: 0.0001 });
      yield* gra(S, { t, d: g ? 0.3 : 0.12, n: g ? 32 : 12, v: v * 0.7, f: [1600, 7500], l: [0.002, 0.012], po: 1.4 });
      yield* ton(S, { t, d: g ? 0.28 : 0.12, v: v * 0.35, f: 100 * p, o: "saw", tr: [50, 0.8], k: 3 });
      if (g) yield* rum(S, { t, d: 0.8, v: v * 0.6, f: 700, g: 90, b: "lp", q: 0.7, fl: 0.4 });
    },
    timbro: function* (S, t, v) {
      yield* ton(S, { t, d: 0.22, v, f: 190, g: 48, h: 0.022, k: 2 });
      yield* rum(S, { t, d: 0.03, v: v * 0.8, f: 1300, q: 0.8 });
      yield* mod(S, { t, v: v * 0.4, f: 240, p: [G(1, 1, 0.12), G(1.7, 0.7, 0.08), G(2.8, 0.5, 0.05)] });
    }
  };

  // ================================================================== scene: gli stessi tempi del disegno (in fotogrammi)
  // (S, m materiale, q 1 super / 0.45 speciale, m2 materiale di contorno)
  const F60 = 1 / 60;
  function* tuono(S, t, v, q) {                        // botta sotto la scena: piano, il colpo vero lo da' gia' il banco
    v *= 0.45;
    yield* ton(S, { t, d: 0.25 + 0.4 * q, v: v * 0.6, f: 170, g: 48, h: 0.04 + 0.04 * q, k: 2.4, r: 4.8 });
    yield* rum(S, { t, d: 0.2 + 0.45 * q, v: v * 1.1, f: 1300, g: 260, q: 0.55, r: 4.8 });
  }
  const C = {
    esplode: function* (S, m, q) {
      yield* tuono(S, 0, 0.6, q);
      yield* m(S, 0, 1, 0.85, 1);
      const n = Math.round(5 + 9 * q);
      for (let j = 0; j < n; j++) yield* m(S, 0.22 + 0.55 * S.c(), S.tra(0.16, 0.4), S.tra(0.9, 1.35), 0);
    },
    stelle: function* (S, m, q) {                      // uccellini in testa
      yield* m(S, 0, 1, 1, 1);
      yield* tuono(S, 0, 0.45, q * 0.5);
      const passo = S.c() < 0.5 ? 1 : 5, tr = Math.pow(2, Math.floor(S.tra(-5, 4)) / 12);
      for (let j = 0; j < 6; j++) { const f = [2093, 2637, 2349, 2794, 2637, 3136][(j * passo + 2) % 6] * tr; yield* ton(S, { t: 0.13 + j * 0.075, d: 0.055, v: 0.17, f: f * 0.92, g: f * 1.12, e: "arco", p: 0.4 }); if (j % 2) yield* mod(S, { t: 0.13 + j * 0.075, v: 0.12, f: f / 2, p: [G(1, 1, 0.2), G(2.76, 0.3, 0.08)] }); }
    },
    raffica: function* (S, m, q) {
      const n = Math.round(7 + 11 * q), p = q > 0.6 ? 2.6 : 1.8;
      for (let j = 0; j < n; j++) { const t = (j * p + 5) * F60; yield* sfer(S, { t: Math.max(0, t - 0.07), d: 0.09, v: 0.16, f: 900, g: 3000, p: 0.7 }); yield* m(S, t, S.tra(0.55, 0.85), S.tra(0.85, 1.25), 0); yield* ton(S, { t, d: 0.08, v: 0.2, f: 190, g: 85, h: 0.015, k: 2 }); }
      if (q > 0.6) { yield* m(S, (n * p + 5) * F60, 1, 0.75, 1); yield* tuono(S, (n * p + 5) * F60, 0.8, 0.6); }
    },
    pioggia: function* (S, m, q) {
      yield* m(S, 0, 0.7, 0.9, 1);
      yield* ton(S, { d: 0.35, v: 0.12, f: 1900, g: 500, vi: [9, 0.03], e: "arco" });
      const n = Math.round(24 * q);
      for (let j = 0; j < n; j++) yield* m(S, (S.c() * 30 + S.tra(11, 16)) * F60, S.tra(0.25, 0.65), S.tra(0.8, 1.35), 0);
      yield* tuono(S, 0.2, 0.5, q);
    },
    vortice: function* (S, m, q) {
      const d = 0.55 + 0.45 * q;
      for (let j = 0; j < 4 + 4 * q; j++) yield* sfer(S, { t: j * 0.105, d: 0.2, v: 0.5, f: 300 + j * 60, g: 1300 + j * 170, q: 2, p: 0.5 });
      yield* rum(S, { d, v: 0.5, f: 350, g: 1500, q: 2.4, e: "arco", p: 0.6, tr: [9.5, 0.6] });
      for (let j = 0; j < 4 + 5 * q; j++) yield* m(S, j * 0.1 + S.c() * 0.03, S.tra(0.3, 0.6), S.tra(0.9, 1.3), 0);
      yield* tuono(S, 0, 0.5, q);
    },
    tornado: function* (S, m, q) {
      const d = 0.6 + 0.6 * q;
      yield* rum(S, { d, v: 0.9, f: 260, g: 900, q: 1.6, e: "arco", p: 0.55, tr: [11, 0.5] });
      yield* rum(S, { d, v: 0.45, f: 1300, g: 3600, q: 3, e: "arco", p: 0.55, tr: [11, 0.7, 2] });
      yield* ton(S, { d, v: 0.2, f: 180, pt: [0, 170, 0.55, 460, 1, 210], e: "arco", p: 0.55, o: "tri", vi: [7, 0.05] });
      for (let j = 0; j < 3 + 4 * q; j++) yield* m(S, 0.02 + j * 0.13, 0.5, S.tra(0.9, 1.25), j === 0 ? 1 : 0);
      yield* tuono(S, 0, 0.5, q);
    },
    rotola: function* (S, m, q) {                      // passa sulla vittima al fotogramma 15
      const pt = 15 * F60;
      yield* rum(S, { d: 40 * F60, v: 1, f: 90, g: 260, q: 0.8, e: "arco", p: 0.4, tr: [15, 0.5] });
      yield* gra(S, { d: 36 * F60, n: 26, v: 0.35, f: [400, 2600], l: [0.006, 0.022] });
      yield* m(S, 0, 0.5, 1.1, 0);
      yield* m(S, pt, 1, 0.75, 1);
      yield* tuono(S, pt, 0.95, q);
      for (let j = 0; j < 3; j++) yield* m(S, pt + 0.11 + j * 0.1, 0.4 - j * 0.1, 0.9, 0);
    },
    schianto: function* (S, m, q) {                    // fischio da cartone, poi giu'
      const t = 7 * F60;
      yield* ton(S, { d: t + 0.02, v: 0.35, f: 2100, g: 700, e: "piano", p: 0.1, vi: [22, 0.02] });
      yield* tuono(S, t, 1.1, 1);
      yield* m(S, t, 1, 0.65, 1);
      yield* gra(S, { t: t + 0.03, d: 0.7, n: 22, v: 0.3, f: [500, 3200], l: [0.008, 0.035], po: 1.5, ca: 0.8 });
      yield* m(S, t + 0.32, 0.4, 0.9, 0);
    },
    sberlone: function* (S) {
      const t = 8 * F60;
      yield* sfer(S, { d: t + 0.05, v: 0.9, f: 200, g: 1700, p: 0.85 });
      yield* M.sberla(S, t, 1.2, 0.72, 1);
      yield* M.sberla(S, t + 0.02, 0.7, 0.5, 1);
      yield* tuono(S, t, 0.95, 1);
      yield* mod(S, { t: t + 0.02, v: 0.12, f: 1100, p: [G(1, 1, 0.9), G(1.01, 0.8, 0.9), G(2.4, 0.4, 0.5)] });
    },
    onda: function* (S, m, q) {                        // l'onda arriva addosso a meta' strada
      const d = 0.75 + 0.35 * q;
      yield* rum(S, { d, v: 1, f: 240, g: 1300, q: 0.55, e: "arco", p: 0.42 });
      yield* rum(S, { d, v: 0.55, f: 1500, g: 4600, q: 0.55, e: "arco", p: 0.45, fl: 0.25 });
      yield* ton(S, { t: 0.2, d: 0.7, v: 0.8 * q + 0.2, f: 90, g: 38, k: 1.6 });
      yield* M.acqua(S, 21 * F60, 0.9, 0.7, 1);
      yield* gra(S, { t: 0.35, d: 0.7 * d, n: 26, v: 0.3, f: [350, 1600], l: [0.02, 0.06], b: "s", gl: 1.8, ca: 0.5 });
      yield* m(S, 21 * F60, 0.7, 0.9, 1);
    },
    geyser: function* (S, m, q) {
      const d = 0.55 + 0.5 * q;
      yield* tuono(S, 0, 0.8, q);
      yield* rum(S, { d, v: 0.9, f: 700, g: 2800, q: 0.6, e: "arco", p: 0.25, fl: 0.25 });
      yield* rum(S, { d: 0.3, v: 0.5, f: 200, g: 900, q: 1.5, e: "su", r: 0.6 });
      yield* gra(S, { d: d, n: 34, v: 0.34, f: [500, 2200], l: [0.015, 0.05], b: "s", gl: 1.7 });
      yield* m(S, 0.03, 0.8, 1, 1);
      yield* M.acqua(S, d * 0.8, 0.5, 1, 1);
    },
    piena: function* (S, m, q) { yield* rum(S, { d: 1.3, v: 1, f: 70, g: 170, b: "lp", q: 0.8, e: "arco", p: 0.4, fl: 0.4 }); yield* C.onda(S, m, q); yield* C.geyser(S, m, q * 0.6); },
    colata: function* (S, m, q) {
      yield* ton(S, { d: 0.42, v: 0.4, f: 420, g: 120, vi: [8, 0.12], o: "tri", e: "arco", p: 0.3 });
      yield* rum(S, { d: 0.5 + 0.3 * q, v: 0.6, f: 520, g: 210, q: 2.2, e: "arco", p: 0.3, tr: [17, 0.5] });
      yield* m(S, 0, 0.9, 0.8, 1);
      yield* M.polenta(S, 0.02, 0.8, 0.8, 1);
      for (let j = 0; j < 3 + 5 * q; j++) yield* m(S, 0.24 + j * 0.095, S.tra(0.25, 0.5), S.tra(0.9, 1.5), 0);
    },
    sommerge: function* (S, m) {
      const t = 7 * F60;
      yield* ton(S, { d: t + 0.03, v: 0.3, f: 1500, g: 420, e: "piano", p: 0.1 });
      yield* M.polenta(S, t, 1.2, 0.6, 1);
      yield* M.polenta(S, t + 0.03, 0.9, 0.85, 1);
      yield* tuono(S, t, 1, 1);
      for (let j = 0; j < 9; j++) yield* m(S, t + 0.18 + j * 0.075, S.tra(0.25, 0.5), S.tra(0.8, 1.6), 0);
    },
    fiammata: function* (S, m, q) {
      yield* M.fuoco(S, 0, 1.1, 0.8, 1);
      yield* rum(S, { d: 0.5 + 0.6 * q, v: 0.8, f: 180, g: 620, q: 0.7, e: "arco", p: 0.22, fl: 0.45 });
      yield* tuono(S, 0, 0.8, q);
      yield* m(S, 0.04, 0.6, 1, 1);
    },
    stormo: function* (S, m, q) {                      // passano tutti in fila
      const n = Math.round(7 + 10 * q);
      for (let j = 0; j < n; j++) { const t = (13 + Math.ceil(j / 2) * 2.6) * F60 + S.c() * 0.02; yield* sfer(S, { t: Math.max(0, t - 0.13), d: 0.24, v: 0.26, f: 420, g: 1500 * S.giu(0.25), p: 0.55 }); yield* m(S, t, S.tra(0.35, 0.75), S.tra(0.8, 1.35), 0); }
      yield* rum(S, { d: 0.95, v: 0.4, f: 300, g: 900, q: 0.8, e: "arco", p: 0.45 });
      yield* tuono(S, 13 * F60, 0.6, q);
    },
    morso: function* (S, m) {
      const t = 6 * F60;
      yield* rum(S, { d: t, v: 0.4, f: 400, g: 1700, q: 1.5, e: "su", r: 1.2 });
      for (const q of [0, 0.008, 0.017]) yield* mod(S, { t: t + q, v: 0.6, f: S.tra(780, 1150), p: [G(1, 1, 0.045), G(2.2, 0.7, 0.03), G(3.7, 0.4, 0.02)] });
      yield* gra(S, { t, d: 0.13, n: 14, v: 0.75, f: [900, 4200], l: [0.004, 0.016], po: 1.5 });
      yield* tuono(S, t, 0.9, 0.5);
      yield* m(S, t + 0.02, 0.75, 1, 1);
    },
    tagli: function* (S, m) {
      for (let j = 0; j < 6; j++) { const t = j * 2.6 * F60; yield* M.lama(S, t, 0.85, S.tra(0.8, 1.25), j === 5 ? 1 : 0); yield* rum(S, { t: t + 0.045, d: 0.06, v: 0.4, f: 1100, g: 500, q: 1 }); if (j % 2 === 0) yield* m(S, t + 0.04, 0.5, S.tra(0.9, 1.2), 0); }
      yield* tuono(S, 13 * F60, 0.7, 0.4);
    },
    catene: function* (S, m, q) {
      for (let j = 0; j < (q > 0.6 ? 6 : 3); j++) yield* sfer(S, { t: j * 0.015, d: 0.12, v: 0.3, f: 400, g: 2200, p: 0.8 });
      yield* M.catena(S, 0, 0.5, 1.1, 0);
      yield* M.catena(S, 6 * F60, 1.1, 0.85, 1);
      if (q > 0.6) for (let j = 1; j < 5; j++) yield* M.catena(S, 6 * F60 + j * 0.13, 0.75 - j * 0.1, S.tra(0.8, 1.2), 1);
      yield* tuono(S, 6 * F60, 0.95, q);
    },
    inchioda: function* (S) {
      for (let j = 0; j < 13; j++) { yield* sfer(S, { t: j * 2 * F60, d: 0.07, v: 0.14, f: 1500, g: 4200, p: 0.8 }); yield* M.chiodo(S, (j * 2 + 4) * F60, 0.7, 0.85 + j * 0.03, j === 12 ? 1 : 0); }
      yield* tuono(S, 28 * F60, 1.1, 1);
      yield* M.chiodo(S, 28 * F60, 1.1, 0.6, 1);
    },
    ventaglio: function* (S, m, q) {
      for (let j = 0; j < 11; j++) { const t = j * 0.9 * F60; yield* rum(S, { t, d: 0.014, v: 0.4 + j * 0.04, f: 2100 + j * 190, q: 1.3, a: 0.0002 }); }
      yield* m(S, 10 * F60, 0.9, 1, 1);
      yield* tuono(S, 10 * F60, 0.7, q);
      for (let j = 0; j < 7; j++) { yield* sfer(S, { t: 22 * F60 + j * 0.026, d: 0.12, v: 0.25, f: 700, g: 3200, p: 0.35 }); yield* m(S, 22 * F60 + 0.05 + j * 0.03, 0.45, S.tra(0.95, 1.3), 0); }
    },
    rimbalzi: function* (S, m, q) {
      const n = Math.round(6 + 8 * q);
      let t = 0;
      for (let j = 0; j < n; j++) { yield* m(S, t, S.tra(0.6, 0.95), [1, 1.26, 1.5, 1.12, 0.94][j % 5], j % 4 === 0 ? 1 : 0); t += S.tra(0.05, 0.095); }
      yield* tuono(S, 0, 0.7, q);
    },
    scossa: function* (S, m, q) {
      yield* M.fulmine(S, 0, 1, 1, 1);
      for (let j = 1; j < 5; j++) yield* M.fulmine(S, j * 0.083, 0.65, S.tra(0.9, 1.2), 0);
      yield* m(S, 0.02, 0.7, 1, 1);
      yield* tuono(S, 0, 0.8, q);
    },
    crepa: function* (S, m, q) {                       // la terra si apre
      yield* tuono(S, 0, 1.1, 0.6 + 0.4 * q);
      for (let j = 0; j < 7; j++) yield* rum(S, { t: j * 0.021 + S.c() * 0.01, d: 0.035, v: 0.7 - j * 0.06, f: S.tra(700, 2600), g: 500, q: 1.2, a: 0.0002 });
      yield* M.sasso(S, 0, 1, 0.8, 1);
      yield* rum(S, { d: 0.6 + 0.6 * q, v: 0.75, f: 120, g: 60, b: "lp", q: 0.9, fl: 0.6, a: 0.02 });
      yield* gra(S, { t: 0.06, d: 0.5 + 0.4 * q, n: 26, v: 0.4, f: [350, 2600], l: [0.01, 0.04], po: 1.4, ca: 0.8 });
      if (m !== M.sasso) yield* m(S, 0, 0.7, 0.9, 1);
    },
    crollo: function* (S, m, q) { yield* C.crepa(S, m, q); for (let j = 0; j < 17; j++) yield* M.sasso(S, 0.18 + 0.55 * S.c(), S.tra(0.35, 0.8), S.tra(0.6, 1.3), 0); },
    budino: function* (S, m) {                         // boing
      yield* m(S, 0, 0.9, 1, 1);
      for (let j = 0; j < 4; j++) { const f = 150 - j * 13; yield* ton(S, { t: j * 5 * F60, d: 0.2, v: 0.8 - j * 0.15, f, pt: [0, f * 0.8, 0.3, f * 2.1, 0.6, f * 1.2, 1, f * 1.7], e: "arco", p: 0.25, k: 1.3 }); }
      yield* tuono(S, 0, 0.7, 0.4);
    },
    sonoro: function* (S, m, q) {                      // muro di casse
      yield* ton(S, { d: 0.7 + 0.5 * q, v: 0.7, f: 150, g: 46, h: 0.16, k: 3.4, r: 3.4 });
      yield* ton(S, { d: 0.7 + 0.5 * q, v: 0.4, f: 220, g: 92, h: 0.16, o: "saw", tr: [12, 0.7], k: 2, r: 3 });
      yield* rum(S, { d: 0.12, v: 1, f: 900, g: 300, q: 0.7 });
      for (let j = 0; j < (q > 0.6 ? 5 : 3); j++) { yield* M.basso(S, j * 0.166, 0.75, 1, 0); yield* rum(S, { t: j * 0.166 + 0.083, d: 0.04, v: 0.3, f: 7500, b: "hp", q: 0.7 }); }
      yield* m(S, 0, 0.75, 1, 1);
      if (q > 0.6) yield* m(S, 0.5, 0.6, 1.15, 1);
    },
    fulmini: function* (S, m, q) {
      for (let j = 0; j < (q > 0.6 ? 6 : 3); j++) yield* M.fulmine(S, j * 6 * F60, 0.95 - j * 0.07, S.tra(0.8, 1.2), j % 2 === 0 ? 1 : 0);
      yield* tuono(S, 0, 1, q);
      yield* m(S, 0, 0.8, 1, 1);
    },
    concerto: function* (S) {
      yield* M.chitarra(S, 0, 1.1, 1, 1);
      yield* M.chitarra(S, 0.36, 0.7, 1.189, 0);
      yield* M.chitarra(S, 0.54, 0.8, 1.335, 0);
      yield* tuono(S, 0, 0.9, 1);
      for (let j = 0; j < 4; j++) yield* M.basso(S, j * 0.18, 0.6, 1, 0);
      yield* rum(S, { d: 1.3, v: 0.25, f: 6000, b: "hp", q: 0.7 });
      yield* coro(S, 8, function* () { const f = S.tra(170, 380); yield* voce(S, { t: S.tra(0.1, 0.4), d: 0.95, v: S.tra(0.08, 0.2), vo: "eaae", f0: [0, f * 0.8, 0.2, f * 1.2, 1, f], so: 0.25, e: "arco", p: 0.3 }); });
    },
    raggi: function* (S, m, q) {
      for (let j = 0; j < (q > 0.6 ? 7 : 3); j++) yield* M.laser(S, j * 3 * F60, 0.8, 1 + j * 0.07, 0);
      yield* M.laser(S, (q > 0.6 ? 21 : 9) * F60, 0.9, 0.7, 1);
      yield* tuono(S, 0, 0.7, q);
      yield* m(S, 0.02, 0.4, 1, 0);
    },
    progetto: function* (S, m, q) {                    // matita, poi volano le squadre
      for (let j = 0; j < 5; j++) yield* rum(S, { t: j * 0.03, d: 0.028, v: 0.5, f: S.tra(2600, 4200), g: S.tra(2600, 5200), q: 2.4, e: "arco" });
      yield* C.raffica(S, function* (T, t, v, p, g) { yield* m(S, t + 8 * F60, v, p, g); }, q);
      yield* tuono(S, 8 * F60, 0.7, q);
    },
    gru: function* (S, m) {                            // scende, si schianta, piovono rotoli
      const t = 11 * F60;
      yield* ton(S, { d: t, v: 0.35, f: 160, g: 90, o: "saw", e: "piano", p: 0.1, tr: [28, 0.5], k: 1.6 });
      yield* M.catena(S, 0.02, 0.5, 0.8, 1);
      yield* tuono(S, t, 1.2, 1);
      yield* mod(S, { t, v: 0.35, f: 130, sp: 0.02, p: [G(1, 1, 1.1), G(1.58, 0.9, 0.9), G(2.24, 0.7, 0.7), G(3.4, 0.6, 0.5), G(5.1, 0.4, 0.3)] });
      yield* M.sasso(S, t, 0.9, 0.7, 1);
      for (let j = 0; j < 10; j++) yield* m(S, t + 0.2 + S.c() * 0.5, S.tra(0.25, 0.5), S.tra(0.8, 1.2), 0);
    },
    timbro: function* (S, m) {
      const t = 9 * F60;
      yield* sfer(S, { d: t + 0.03, v: 0.5, f: 200, g: 1100, p: 0.9 });
      yield* M.timbro(S, t, 1.2);
      yield* tuono(S, t, 1, 1);
      yield* M.carta(S, t + 0.03, 0.7, 0.8, 1);
      yield* M.cassa(S, t + 0.3, 0.75, 1, 1);
      yield* m(S, t, 0.5, 1, 0);
    },
    stampa: function* (S, m) {
      yield* M.motore(S, 0, 0.6, 1.2, 1);
      yield* tuono(S, 12 * F60, 1.1, 1);
      yield* M.timbro(S, 12 * F60, 0.9);
      yield* m(S, 12 * F60, 0.8, 0.8, 1);
      for (let j = 0; j < 4; j++) yield* M.motore(S, 0.35 + j * 0.13, 0.6, j % 2 ? 0.9 : 1.1, 0);
      yield* rum(S, { t: 0.92, d: 0.09, v: 0.8, f: 4200, g: 1800, q: 1.2 });
    },
    campanone: function* (S) {
      const t = 7 * F60;
      yield* sfer(S, { d: t + 0.04, v: 0.6, f: 160, g: 700, p: 0.9 });
      yield* tuono(S, t, 1, 1);
      yield* M.campana(S, t, 1.5, 0.375, 1);
      yield* M.campana(S, t, 0.8, 0.75, 1);
      yield* M.campana(S, t + 0.45, 0.6, 1, 1);
      yield* M.campana(S, t + 0.7, 0.45, 1.26, 1);
    },
    spettri: function* (S, m, q) {
      for (let j = 0; j < 2 + 3 * q; j++) yield* M.fantasma(S, j * 0.13, 0.8, [0.8, 1.06, 0.67, 1.2, 0.9][j], 1);
      yield* rum(S, { d: 0.6 + 0.6 * q, v: 0.5, f: 420, g: 900, q: 2.6, e: "arco", p: 0.5, tr: [5, 0.5] });
      yield* tuono(S, 0, 0.7, q);
    },
    nebbia: function* (S, m, q) {
      yield* rum(S, { d: 0.6 + 0.6 * q, v: 0.9, f: 700, g: 300, q: 0.6, e: "arco", p: 0.25 });
      yield* rum(S, { d: 0.6 + 0.6 * q, v: 0.3, f: 2600, g: 1200, q: 0.6, e: "arco", p: 0.2 });
      if (q > 0.6) for (const f of [87.3, 110.6]) yield* ton(S, { t: 0.05, d: 1.1, v: 0.32, f, o: "saw", e: "arco", p: 0.35, k: 2 });   // corno da nebbia
      yield* m(S, 0, 0.8, 1, 1);
      yield* tuono(S, 0, 0.6, q);
    },
    teiera: function* (S) {                            // fischio, poi versa
      yield* ton(S, { d: 0.3, v: 0.4, f: 1700, g: 2700, h: 0.1, e: "su", r: 0.6, vi: [19, 0.012] });
      yield* rum(S, { d: 0.3, v: 0.3, f: 5000, q: 0.8, e: "su", r: 0.8 });
      const t = 14 * F60;
      yield* M.teiera(S, t, 1, 0.8, 1);
      yield* rum(S, { t, d: 0.75, v: 0.85, f: 1100, g: 2100, q: 0.7, e: "arco", p: 0.25, fl: 0.25 });
      yield* gra(S, { t, d: 0.7, n: 28, v: 0.4, f: [300, 900], l: [0.02, 0.05], b: "s", gl: 1.8 });
      yield* rum(S, { t: t + 0.1, d: 0.8, v: 0.35, f: 7000, b: "hp", q: 0.7, a: 0.05 });
      yield* tuono(S, t, 0.8, 1);
    },
    sepolto: function* (S, m, q) {                     // si accumula, trema, scoppia
      const b = (q > 0.6 ? 42 : 24) * F60, n = Math.round(8 + 9 * q);
      for (let j = 0; j < n; j++) yield* m(S, (j / n) * (b - 0.2), 0.45, 0.9 + j * 0.03, 0);
      yield* ton(S, { t: b - 0.2, d: 0.2, v: 0.4, f: 90, g: 300, e: "su", r: 1, tr: [30, 0.7], o: "tri" });
      yield* tuono(S, b, 1.1, q);
      yield* M.sputo(S, b, 1.2, 0.6, 1);
      yield* rum(S, { t: b, d: 0.5, v: 0.6, f: 1700, g: 500, q: 0.6 });
    },
    glitch: function* (S, m, q) {
      yield* M.glitch(S, 0, 1, 1, 1);
      yield* m(S, 0.02, 0.6, 1, 0);
      yield* tuono(S, 0, 0.8, q);
      if (q > 0.6) for (let j = 0; j < 3; j++) { const t = (5 + j * 7) * F60; for (const f of [392, 494]) yield* ton(S, { t, d: 0.1, v: 0.35, f, o: "sq", e: "piano", p: 0.15 }); yield* M.glitch(S, t + 0.1, 0.6, 0.8, 0); }
      if (q > 0.6) yield* ton(S, { t: 0.55, d: 0.5, v: 0.4, f: 640, g: 40, o: "sq", h: 0.14, tr: [22, 0.6] });
    },
    mischia: function* (S, m) {
      for (let j = 0; j < 9; j++) { yield* M.pugno(S, 0.05 + j * 0.07, S.tra(0.4, 0.8), S.tra(0.7, 1), 0); const f = S.tra(90, 150); if (j % 2) yield* voce(S, { t: 0.05 + j * 0.07, d: 0.16, v: 0.4, vo: "uo", f0: [0, f * 1.3, 1, f * 0.8], so: 0.3, e: "arco", p: 0.2 }); }
      yield* tuono(S, 0.1, 0.9, 1);
      yield* m(S, 0.62, 1, 0.9, 1);
      yield* coro(S, 7, function* () { const f = S.tra(180, 380); yield* voce(S, { t: 0.66 + S.c() * 0.08, d: 0.75, v: S.tra(0.12, 0.25), vo: "eaa", f0: [0, f * 0.85, 0.2, f * 1.25, 1, f], so: 0.22, e: "arco", p: 0.25 }); });
    },
    petali: function* (S, m) {
      yield* mod(S, { v: 0.35, f: 170, a: 0.003, p: [G(1, 1, 1.3), G(1.48, 0.8, 1.1, 2), G(2.13, 0.7, 0.9, 4), G(2.9, 0.6, 0.7, 6), G(4.1, 0.5, 0.5, 8), G(5.7, 0.4, 0.4, 9)] });
      yield* tuono(S, 0, 0.7, 0.7);
      for (let j = 0; j < 7; j++) yield* M.ventaglio(S, 0.04 + j * 0.11, S.tra(0.5, 0.85), S.tra(0.85, 1.2), j % 3 === 0 ? 1 : 0);
      for (let j = 0; j < 6; j++) yield* cor(S, { t: 0.08 + j * 0.08, d: 0.5, v: 0.4, f: 440 * Math.pow(2, ([74, 76, 79, 81, 84, 86][j] - 69) / 12), br: 0.8, sm: 0.3 });
    }
  };

  // materiale di ogni oggetto, e correzioni per chi ha oggetti generici
  const OGG = { tassina: "vetro", pesce: "pesce", sasso: "sasso", berretto: "stoffa", monete: "monete", catena: "catena", catena2: "catena", grappa: "vetro", guanto: "pugno", chiodo: "chiodo", vino: "vino", asso: "carta", stinco: "carne",
    coppe: "carta", sfera: "flipper", balla: "paglia", anatra: "anatra", copertone: "gomma", cotone: "fumo", borsetta: "borsa", petalo: "nacchere", polenta: "polenta", oro: "monete", disco: "graffio", ruota: "ruota",
    squadra: "righello", campana: "campana", fattura: "cassa", rotolo: "carta", salvagente: "gomma", pacco: "regalo", batuffolo: "sputo", cubi: "glitch", rosa: "acqua", rugby: "palla", pedale0: "chitarra", gonna: "ventaglio",
    fuso: "formaggio", pancioco: "polenta", camembert: "formaggio", baguette: "paglia", secia: "acqua", mocio: "acqua", scaimetro: "righello", oseo: "anatra", tasto: "cassa", tastiera: "cassa", cuore: "vetro", libro: "borsa", canoeo: "polenta", saame: "carne", limone: "gomma", ciucio: "anatra", balon: "palla", basket: "palla", fiore: "nacchere", pasticio: "polenta", fongo: "polenta", rostbif: "carne", persuto: "carne", pentola: "campana", bao: "polenta", raviolo: "polenta", acqua: "acqua", sile: "acqua", fumo: "fumo" };
  // id: [materiale, scena 1, scena 2, super, carica] - stesse scene di spettacolo.js, che se presente ha la precedenza
  C.puzza = C.nebbia; C.baguettata = C.librata = C.stelle; C.secchiata = C.geyser; C.schiuma = C.nebbia; C.mociada = C.onda; C.picchio = C.raffica; C.salumeria = C.pioggia; C.pianto = C.geyser; C.spremuta = C.colata; C.ragu = C.sommerge; C.ristreto = C.colata; C.ondese = C.concerto; C.sguardo = C.stelle; C.mazurca = C.raffica; C.limonfatal = C.petali; C.canestro = C.esplode; C.sciaciada = C.schianto; C.accordi = C.concerto; C.bassi = C.crollo;
  const CHI = {
    "01-nane": ["pesce", "esplode", "stelle", "onda", "bolle"], "02-bepi": ["sasso", "crepa", "stelle", "crollo", "scosse"], nfc3: ["stoffa", "esplode", "stelle", "schianto", "fiamme"], nfc4: ["monete", "esplode", "raffica", "pioggia", "orbita"],
    nfc5: ["catena", "catene", "stelle", "catene", "fiamme"], nfc6: ["vetro", "fiammata", "stelle", "fiammata", "bolle"], nfc7: ["pugno", "raffica", "stelle", "raffica", "fiamme"], nfc8: ["chiodo", "tagli", "tagli", "inchioda", "vento"],
    nfc9: ["vino", "esplode", "vortice", "onda", "bolle"], nfc10: ["carta", "ventaglio", "stelle", "ventaglio", "orbita"], nfc11: ["pesce", "raffica", "morso", "stormo", "bolle"], nfc12: ["carne", "budino", "budino", "schianto", "scosse"],
    nfc13: ["carta", "ventaglio", "tagli", "pioggia", "orbita"], nfc14: ["flipper", "rimbalzi", "scossa", "rimbalzi", "cerchi"], nfc15: ["paglia", "esplode", "tagli", "rotola", "vento"], nfc16: ["sasso", "esplode", "crepa", "crepa", "scosse"],
    nfc17: ["anatra", "raffica", "morso", "stormo", "orbita"], nfc18: ["gomma", "rotola", "crepa", "rotola", "vento"], nfc19: ["sberla", "raffica", "raffica", "sberlone", "fiamme"], nfc20: ["phon", "tornado", "tagli", "tornado", "vento"],
    nfc21: ["borsa", "stelle", "raffica", "schianto", "cerchi"], nfc22: ["nacchere", "tornado", "vortice", "vortice", "fiamme"], nfc23: ["polenta", "esplode", "stelle", "sommerge", "bolle"], nfc24: ["monete", "esplode", "stelle", "pioggia", "orbita"],
    nfc25: ["basso", "sonoro", "rotola", "sonoro", "cerchi"], nfc26: ["graffio", "raffica", "sonoro", "sonoro", "cerchi"], nfc27: ["ruota", "rotola", "tagli", "stormo", "vento"], nfc28: ["righello", "raffica", "tagli", "progetto", "orbita"],
    nfc29: ["campana", "sonoro", "stelle", "campanone", "cerchi"], nfc30: ["cassa", "esplode", "stelle", "timbro", "orbita"], nfc31: ["motore", "rotola", "tagli", "stampa", "fulmini"], nfc32: ["gomma", "esplode", "onda", "onda", "bolle"],
    nfc33: ["fantasma", "spettri", "onda", "spettri", "vento"], nfc34: ["regalo", "esplode", "stelle", "pioggia", "neve"], nfc35: ["acqua", "onda", "geyser", "piena", "bolle"], nfc36: ["sputo", "esplode", "sepolto", "sepolto", "orbita"],
    nfc37: ["carta", "raffica", "crepa", "gru", "orbita"], nfc38: ["glitch", "glitch", "scossa", "glitch", "fulmini"], nfc39: ["fumo", "nebbia", "vortice", "nebbia", "vento"], nfc40: ["laser", "raggi", "stelle", "raggi", "fulmini"],
    nfc41: ["acqua", "geyser", "stelle", "geyser", "bolle"], nfc42: ["teiera", "nebbia", "esplode", "teiera", "bolle"], nfc43: ["catena", "catene", "tagli", "fulmini", "fiamme"], nfc44: ["treccia", "tagli", "vortice", "tornado", "vento"],
    nfc45: ["palla", "raffica", "budino", "mischia", "scosse"], nfc46: ["chitarra", "fulmini", "sonoro", "concerto", "fulmini"], nfc47: ["ventaglio", "esplode", "tagli", "petali", "orbita"], nfc48: ["formaggio", "colata", "stelle", "colata", "bolle"],
    nfc49: ["paglia", "esplode", "puzza", "baguettata", "orbita"],
    nfc50: ["acqua", "secchiata", "schiuma", "mociada", "bolle"], nfc51: ["righello", "esplode", "stelle", "stormo", "orbita"], nfc52: ["cassa", "esplode", "raffica", "picchio", "scosse"], nfc53: ["vetro", "esplode", "librata", "schianto", "orbita"],
    nfc54: ["polenta", "esplode", "schianto", "salumeria", "orbita"], nfc55: ["gomma", "esplode", "tagli", "spremuta", "orbita"], nfc56: ["anatra", "esplode", "pianto", "schianto", "bolle"], nfc57: ["palla", "rimbalzi", "crepa", "fulmini", "fulmini"], nfc58: ["polenta", "esplode", "schianto", "ragu", "orbita"], nfc59: ["chitarra", "sonoro", "stelle", "accordi", "cerchi"], nfc60: ["chitarra", "crepa", "crepa", "bassi", "scosse"], nfc61: ["catena", "raffica", "esplode", "pioggia", "cerchi"], nfc62: ["chitarra", "sonoro", "vortice", "accordi", "cerchi"], nfc63: ["flipper", "rimbalzi", "tagli", "accordi", "bolle"],
    nfc64: ["vetro", "esplode", "nebbia", "ristreto", "bolle"],
    nfc65: ["chitarra", "sonoro", "scossa", "ondese", "fulmini"],
    nfc66: ["nacchere", "sguardo", "mazurca", "limonfatal", "orbita"], nfc67: ["palla", "canestro", "rimbalzi", "sciaciada", "scosse"],
    nfc68: ["acqua", "geyser", "geyser", "piena", "bolle"], nfc69: ["acqua", "vortice", "geyser", "piena", "fulmini"], nfc70: ["sasso", "fiammata", "tagli", "crollo", "fiamme"], nfc71: ["sasso", "fiammata", "tagli", "crollo", "fiamme"]
  };
  function scenaDi(o) {                                // [scena, materiale, 1 se super] di una mossa speciale
    const c = CHI[o.id] || null, t = W.NFC && W.NFC.spettacolo && W.NFC.spettacolo.dati && W.NFC.spettacolo.dati[o.id], k = o.k >= 2 ? o.k : 2;
    const sc = o.scena || (t && t[4] && t[4][k - 2]) || (c && c[k - 1]) || "esplode", ma = (o.ogg && OGG[o.ogg]) || (c && c[0]) || (t && OGG[t[0]]) || "pugno";
    return [C[sc] ? sc : "esplode", M[ma] ? ma : "pugno", k === 4 ? 1 : 0];
  }
  const semeDi = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 99991; };
  // generatore di un campione: chiave "nome#variazione" oppure "@scena|materiale|super"
  function* genera(chiave, sr) {
    let S;
    if (chiave[0] === "@") {
      const p = chiave.slice(1).split("|"), q = p[2] === "1" ? 1 : 0.45;
      S = new Tela(q === 1 ? 1.9 : 1.15, sr, semeDi(chiave));
      yield* C[p[0]](S, M[p[1]], q);
      yield* fil(S, "lp", 15000, 0.7);
      yield* pareggia(S, 0.36);
      for (let i = Math.floor(S.n * 0.8); i < S.n; i++) S.b[i] *= Math.pow((S.n - i) / (S.n * 0.2), 1.5);
    } else {
      const p = chiave.split("#"), r = R[p[0]];
      S = new Tela(r[0], sr, semeDi(p[0]) + 7919 * (+p[1] + 1));
      yield* r[5](S, +p[1]);
    }
    yield* finisci(S);
    return S.b;
  }

  // ================================================================== banco dei campioni, costruito un po' alla volta
  const banco = Object.create(null), attese = [], VOLSC = [0.62, 0.8];
  let orologio = 0, finitoBase = null, FETTA = 5;
  const pronto = typeof Promise !== "undefined" ? new Promise((ok) => (finitoBase = ok)) : { then: function () {} };
  const misure = { fetta: 0, fette: 0, lavoro: 0, errori: 0, ultimo: "" };
  function guaio(e) { misure.errori++; misure.ultimo = String((e && e.stack) || e).slice(0, 300); }
  function metti(chiave, prec, davanti) {
    if (banco[chiave]) return banco[chiave];
    for (let i = 0; i < attese.length; i++) if (attese[i].c === chiave) { if (davanti && i) attese.splice(1, 0, attese.splice(i, 1)[0]); return null; }
    const q = { c: chiave, p: prec, g: null };
    if (davanti) attese.splice(Math.min(1, attese.length), 0, q);
    else { let i = attese.length; while (i > 1 && attese[i - 1].p > prec) i--; attese.splice(i, 0, q); }
    sveglia();
    return null;
  }
  const freqDi = (c) => (c[0] === "@" ? SR : R[c.split("#")[0]][6] || SR);
  function sveglia() { if (!orologio && attese.length && typeof setTimeout !== "undefined") orologio = setTimeout(lavora, 9); }
  function lavora() {
    orologio = 0;
    const t0 = ora();
    let t = t0, chi = "";
    try {
      while (attese.length && t - t0 < FETTA) {
        const q = attese[0];
        chi = q.c;
        if (!q.g) q.g = genera(q.c, freqDi(q.c));
        const r = q.g.next();
        if (r.done) { banco[q.c] = { d: r.value, sr: freqDi(q.c), b: null, uso: ora() }; attese.shift(); if (q.c[0] === "@") sfoltisci(); }
        t = ora();
      }
    } catch (e) { guaio(e); attese.shift(); }
    t -= t0;
    misure.fette++; misure.lavoro += t;
    if (t > misure.fetta) { misure.fetta = t; misure.lenta = chi; }
    if (finitoBase && base && !attese.some((q) => q.c[0] !== "@")) { finitoBase(true); finitoBase = null; }
    sveglia();
  }
  function sfoltisci() {                               // le scene occupano memoria: si tengono le ultime 20
    const l = Object.keys(banco).filter((c) => c[0] === "@");
    if (l.length <= 20) return;
    l.sort((a, b) => banco[a].uso - banco[b].uso);
    for (let i = 0; i < l.length - 20; i++) delete banco[l[i]];
  }
  let base = false;
  function preparaBase() {
    if (base) return;
    base = true;
    // prima una variazione di ogni suono dei colpi, poi le altre, poi menu, pubblico e squilli
    Object.keys(R).forEach((n) => { for (let v = 0; v < R[n][1]; v++) metti(n + "#" + v, R[n][3] * 2 + (v ? 1 : 0) + (v > 2 ? 1 : 0)); });
  }
  function prepara(ids) {                              // appena si sa chi combatte: le sue scene passano davanti
    try { [].concat(ids || []).forEach((id) => [2, 3, 4].forEach((k) => metti("@" + scenaDi({ id, k }).join("|"), 1.5))); } catch (e) { guaio(e); }
  }

  // ================================================================== uscita: canali, riverbero, limitatore, voci
  let AC = null, morto = false, muto_ = false, vol = 1, N_ = null;
  const VOCI = 24, voci = [], giri = Object.create(null), ultimo = Object.create(null);
  function curva() {                                   // ultimo argine: oltre 0.8 si piega dolcemente, mai oltre 0.98
    const n = 2049, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x) * 2, y = a < 0.8 ? a : 0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18); c[i] = x < 0 ? -y : y; }
    return c;
  }
  function impulso(ctx, d, chiaro, seme) {             // stanza: riflessioni vicine e coda che si scurisce
    const sr = ctx.sampleRate, n = Math.floor(d * sr), B = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const S = new Tela(0.01, sr, seme + c), b = B.getChannelData(c);
      let y = 0;
      for (let i = 0; i < n; i++) { const u = i / n, k = chiaro * (1 - 0.82 * u); y += (S.c() * 2 - 1 - y) * k; b[i] = y * Math.exp(-6.2 * u) * Math.min(1, i / (0.004 * sr)); }
      for (let j = 0; j < 9; j++) { const i = Math.floor(S.tra(0.004, 0.05) * sr); if (i < n) b[i] += (S.c() < 0.5 ? -1 : 1) * S.tra(0.3, 0.8); }
    }
    return B;
  }
  function monta(ctx) {
    const g = (v, a) => { const q = ctx.createGain(); q.gain.value = v; if (a) q.connect(a); return q; };
    const n = {};
    n.scala = ctx.createWaveShaper(); n.scala.curve = curva(); n.scala.connect(ctx.destination);
    n.dim = g(0.5, n.scala);                           // la curva copre fino a +6 dB
    n.lim = ctx.createDynamicsCompressor();
    n.lim.threshold.value = -9; n.lim.knee.value = 6; n.lim.ratio.value = 12; n.lim.attack.value = 0.002; n.lim.release.value = 0.14;
    n.lim.connect(n.dim);
    n.master = g(0.72, n.lim);
    n.eff = g(1, n.master);
    n.pub = g(0.8, n.master);
    n.mus = g(1, n.master);
    n.stanza = ctx.createConvolver(); n.stanza.buffer = impulso(ctx, 0.55, 0.75, 11); n.stanza.connect(g(0.75, n.master));
    n.grande = ctx.createConvolver(); n.grande.buffer = impulso(ctx, 2.4, 0.5, 23); n.grande.connect(g(0.8, n.master));
    return n;
  }
  function panna(ctx, x) {                             // x -1..1; nei Safari vecchi manca StereoPanner
    let p;
    if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = x; return p; }
    p = ctx.createPanner();
    p.panningModel = "equalpower";
    p.setPosition(x, 0, 1 - Math.abs(x));
    return p;
  }
  function riprendi() {
    try { if (AC && AC.state !== "running" && AC.state !== "closed") { const p = AC.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) { guaio(e); }
  }
  let avviato = -1e9;
  function avvia(ctx) {
    try {
      if (!AC || AC.state !== "running") avviato = ora();
      preparaBase();
      if (!AC && !morto) {
        const K2 = W.AudioContext || W.webkitAudioContext;
        if (ctx && ctx.createGain) AC = ctx;           // contesto dato da fuori: serve alle prove
        else if (K2) AC = new K2();
        else morto = true;
        if (AC) {
          N_ = monta(AC);
          applicaVolume(0);
          const zitto = AC.createBufferSource();       // iPhone: un campione muto dentro il tocco apre l'audio
          zitto.buffer = AC.createBuffer(1, 32, SR); zitto.connect(AC.destination); zitto.start(0);
          if (typeof document !== "undefined" && document.addEventListener) {
            ["touchend", "mousedown", "keydown"].forEach((e) => document.addEventListener(e, riprendi, true));
            document.addEventListener("visibilitychange", () => { if (!document.hidden) riprendi(); });
          }
        }
      }
      riprendi();
      sbloccaMusica();
    } catch (e) { guaio(e); if (!N_) { AC = null; morto = true; } }
  }
  function applicaVolume(t) {
    if (!N_) return;
    const v = muto_ ? 0 : 0.72 * vol;
    try { const g = N_.master.gain; g.cancelScheduledValues(AC.currentTime); if (t === 0) g.value = v; else g.setTargetAtTime(v, AC.currentTime, 0.03); } catch (e) { guaio(e); }
  }
  // sostituti finche' il suono giusto non e' pronto
  const VICE = { pugno_m: "pugno_l", pugno_p: "pugno_m", calcio: "pugno_m", contro: "pugno_p", botto: "pugno_p", ko: "botto", lancio: "pugno_p", perfetta: "parata", fendente_p: "fendente_l", scatto: "fendente_l", salto: "fendente_l", getto: "fendente_p", "super": "fendente_p", via: "gong", vs: "botto" };
  function prendi(nome) {
    let n = nome;
    for (let giro = 0; giro < 4 && n; giro++) {
      const q = R[n][1], da = (giri[n] = ((giri[n] || 0) + 1) % q);
      for (let j = 0; j < q; j++) { const c = banco[n + "#" + ((da + j) % q)]; if (c) return c; }
      metti(n + "#0", 0, true);
      n = VICE[n];
    }
    return null;
  }
  function togliVoce(v, dopo) {
    const i = voci.indexOf(v);
    if (i >= 0) voci.splice(i, 1);
    if (dopo) try { const t = AC.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.006); v.s.stop(t + 0.05); } catch (e) { /* gia' finita */ }
  }
  // o: v volume, x -1..1, r velocita', riv riverbero, grande, prec precedenza (alta = importante), dopo secondi, pub
  function lancia(c, o) {
    if (!c || !AC || !N_ || AC.state === "closed" || (AC.state !== "running" && !AC.startRendering && ora() - avviato > 400)) return null;    // il primo tocco suona appena l'audio si apre
    const t = AC.currentTime + (o.dopo || 0);
    for (let i = voci.length - 1; i >= 0; i--) if (voci[i].fine < AC.currentTime) voci.splice(i, 1);
    if (voci.length >= VOCI) {
      let p = null;
      voci.forEach((v) => { if (!p || v.prec < p.prec || (v.prec === p.prec && v.da < p.da)) p = v; });
      if (p.prec > (o.prec || 1)) return null;
      togliVoce(p, true);
    }
    if (!c.b) { c.b = AC.createBuffer(1, c.d.length, c.sr); c.b.getChannelData(0).set(c.d); c.d = null; }
    c.uso = ora();
    const s = AC.createBufferSource(), g = AC.createGain(), p = panna(AC, lim(o.x || 0, -1, 1)), r = o.r || 1;
    s.buffer = c.b; s.playbackRate.value = r; g.gain.value = o.v;
    s.connect(g); g.connect(p); p.connect(o.pub ? N_.pub : N_.eff);
    if (o.riv > 0.01) { const w = AC.createGain(); w.gain.value = o.riv; p.connect(w); w.connect(o.grande ? N_.grande : N_.stanza); }
    const v = { s, g, prec: o.prec || 1, da: t, fine: t + c.b.duration / r + 0.03 };
    s.onended = () => { togliVoce(v); try { p.disconnect(); g.disconnect(); } catch (e) { /* */ } };
    s.start(t);
    voci.push(v);
    misure.voci = Math.max(misure.voci || 0, voci.length);
    return v;
  }
  const PREC = { ko: 9, "super": 7, botto: 7, via: 8, gong: 8, vittoria: 9, vinto: 9, perfect: 9, perfetta: 7, contro: 6, lancio: 6, pugno_p: 5, calcio: 4, pugno_m: 4, pugno_l: 3, parata: 3, vs: 9, cicala: 8, tic: 6, piena: 5, ovazione: 5, ooh: 4, risata: 4, fischi: 4, nastro: 6 };
  const GRANDE = { ko: 1, "super": 1, botto: 1, vs: 1, gong: 1, vittoria: 1, vinto: 1, perfect: 1, ovazione: 1, via: 1 };
  function colpisci(nome, o, k, extra) {               // un suono del banco, con pan e piccole differenze
    const q = R[nome], e = extra || {};
    return lancia(prendi(nome), { v: q[2] * k * (e.v || 1) * (0.94 + Math.random() * 0.12), x: o.x === undefined ? 0 : lim((o.x - 960) / 960, -1, 1) * 0.72, r: (e.r || 1) * (q[3] < 1 ? 0.95 + Math.random() * 0.1 : 1),
      riv: q[4], grande: GRANDE[nome], prec: PREC[nome] || 2, dopo: (o.dopo || 0) + (e.dopo || 0), pub: /^(ooh|ovazione|risata|fischi)$/.test(nome) });
  }
  function scena(o, k) {                               // il suono proprio della mossa speciale
    const q = scenaDi(o), c = "@" + q.join("|"), t = AC ? AC.currentTime : 0;
    if (ultimo[c] !== undefined && t - ultimo[c] < 0.9 && t >= ultimo[c]) return;         // le raffiche toccano piu' volte: la scena e' una
    ultimo[c] = t;
    const b = metti(c, 0, true);
    if (b) lancia(b, { v: VOLSC[q[2]] * k, x: o.x === undefined ? 0 : ((lim(o.x, 0, 1920) - 960) / 960) * 0.6, r: 0.98 + Math.random() * 0.04, riv: q[2] ? 0.3 : 0.18, grande: q[2], prec: q[2] ? 8 : 6, dopo: o.dopo || 0 });
  }
  // nomi degli eventi del motore -> suoni del banco
  const EVENTI = {
    fendente: (o, f) => colpisci(o.k > 0 ? "fendente_p" : "fendente_l", o, f),
    colpo: (o, f) => {
      const k = o.k === undefined ? (o.forza < 0.35 ? 0 : o.forza > 0.75 ? 2 : -1) : o.k;
      if (k >= 2) { colpisci("pugno_p", o, f); if (o.id || o.scena || o.ogg) scena(o, f); }
      else if (k === 1) colpisci("calcio", o, f);
      else colpisci(k === -1 || (o.forza !== undefined && o.forza > 0.6) || giri.colpo % 3 === 2 ? "pugno_m" : "pugno_l", o, f);
      giri.colpo = (giri.colpo || 0) + 1;
    },
    botto: (o, f) => { colpisci(o.presa ? "lancio" : "botto", o, f); if (!o.presa) { if (o.id || o.scena || o.ogg) scena(Object.assign({}, o, { k: 4 }), f); abbassa(0.5, 700); } },
    presa: (o, f) => colpisci("lancio", o, f),
    scena: (o, f) => scena(o, f),
    carica: (o, f) => { const c = CHI[o.id]; colpisci("carica_" + (R["carica_" + o.scena] ? o.scena : c ? c[4] : "fiamme"), o, f); },
    "super": (o, f) => { colpisci("super", o, f); abbassa(0.6, 1100); },
    ko: (o, f) => { colpisci("ko", o, f); abbassa(0.85, 2400); }
  };
  function suona(nome, o) {
    try {
      o = o || {};
      if (muto_ || !AC || !N_) return;
      const f = o.forza === undefined ? 1 : 0.62 + 0.38 * lim(+o.forza || 0, 0, 1);
      const t = AC.currentTime, u = ultimo[nome];
      if (u !== undefined && t - u < 0.024 && t >= u && !o.dopo) return;                   // due uguali nello stesso istante: ne basta uno
      ultimo[nome] = t;
      if (EVENTI[nome]) EVENTI[nome](o, f);
      else if (R[nome]) colpisci(nome, o, f, nome === "tic" && o.ultimo ? { r: 1.33, v: 1.2 } : null);
      misure.suonati = (misure.suonati || 0) + 1;
    } catch (e) { guaio(e); }
  }

  // ------------------------------------------------------------------ brusio del pubblico: lo stesso giro due volte, sfasato, a sinistra e a destra
  let bru = null, bruV = 0;
  function folla(v) {
    try {
      bruV = lim(+v || 0, 0, 1);
      if (!AC || !N_) return;
      const c = banco["folla#0"];
      if (!bru && bruV > 0) {
        if (!c) { pronto.then(() => { if (!bru && bruV > 0 && banco["folla#0"]) folla(bruV); }); return; }
        if (!c.b) { c.b = AC.createBuffer(1, c.d.length, c.sr); c.b.getChannelData(0).set(c.d); c.d = null; }
        bru = { g: AC.createGain(), s: [] };
        bru.g.gain.value = 0;
        bru.g.connect(N_.pub);
        [[-0.75, 0, 1], [0.75, 2.7, 0.97]].forEach((q) => { const s = AC.createBufferSource(), p = panna(AC, q[0]); s.buffer = c.b; s.loop = true; s.playbackRate.value = q[2]; s.connect(p); p.connect(bru.g); s.start(0, q[1]); bru.s.push(s); });
      }
      if (bru) bru.g.gain.setTargetAtTime(bruV * R.folla[2] * 0.6, AC.currentTime, 0.45);
    } catch (e) { guaio(e); }
  }

  // ================================================================== musica: file mp3 su normali elementi audio
  // Due elementi per brano: verso la fine parte il secondo, muto, si allinea al primo e gli da' il cambio.
  // da/a = punto in cui il giro ricomincia / finisce; oltre "a" il file ripete l'inizio del giro per la sovrapposizione.
  const DIR = "demo/suoni/";
  const BRANI = {
    sigla: [{ f: "Treviso.mp3", v: 1, una: true }],
    menu: [{ f: "AlBanco.mp3", v: 1, a: 47.6, da: 0.55, secco: true }],
    tabellone: [{ f: "Passegiada.mp3", v: 0.72, da: 4.6154, a: 96.9231 }, { f: "Galeria.mp3", v: 0.66, da: 3.75, a: 78.75 }, { f: "Caigo.mp3", v: 0.72, da: 5, a: 85 }, { f: "Spriseto.mp3", v: 0.68, da: 4.0678, a: 85.4237 }],
    lotta: [{ f: "Barufa.mp3", v: 0.66, da: 6.3158, a: 107.3684 }, { f: "FurlanaDeFero.mp3", v: 0.66, da: 6.6667, a: 100 }, { f: "RissaSulSile.mp3", v: 0.92, a: 95.98, da: 0, secco: true }, { f: "PolkaDeFero.mp3", v: 0.66, da: 6, a: 90 }, { f: "TangoDeLeBote.mp3", v: 0.66, da: 7.6190, a: 83.8095 },
      { f: "SurfDeJeso.mp3", v: 0.66, da: 5.7143, a: 85.7143 }, { f: "NoteSulSile.mp3", v: 0.66, da: 7.2727, a: 94.5455 }, { f: "DiscoNeon.mp3", v: 0.66, da: 7.6190, a: 83.8095 }, { f: "Lanterne.mp3", v: 0.66, da: 6.9565, a: 90.4348 }, { f: "Temporae.mp3", v: 0.7, da: 6.9565, a: 104.3478 }, { f: "Maree.mp3", v: 0.7, da: 5.4545, a: 92.7273 }, { f: "Tramontana.mp3", v: 0.7, da: 6.3158, a: 94.7368 },
      { f: "Inceppato.mp3", v: 0.68, da: 6.8571, a: 89.1429 }, { f: "CafeCorreto.mp3", v: 0.72, da: 5.4545, a: 92.7273 }, { f: "Ondese.mp3", v: 0.68, da: 6.4865, a: 97.2973 }, { f: "AquaEterna.mp3", v: 0.72, da: 6.6667, a: 100 },
      { f: "MulaDeFero.mp3", v: 0.66, da: 3.4615, a: 79.6154 }, { f: "CarnevaleMato.mp3", v: 0.66, da: 3.75, a: 78.75 }, { f: "BiondinaFuriosa.mp3", v: 0.66, da: 3.2, a: 67.2 }, { f: "GiornoDeIra.mp3", v: 0.7, da: 6.9565, a: 104.3478 }, { f: "Abisso.mp3", v: 0.7, da: 10.4348, a: 114.7826 }, { f: "TeraVerta.mp3", v: 0.7, da: 5.7143, a: 108.5714 }, { f: "Drakar.mp3", v: 0.7, da: 8.5714, a: 111.4286 }, { f: "NoteNera.mp3", v: 0.7, da: 8.2759, a: 107.5862 }, { f: "CieoRoto.mp3", v: 0.7, da: 6.4, a: 96 }, { f: "Guera.mp3", v: 0.72, da: 10.9091, a: 109.0909 }],
    vittoria: [{ f: "FestaDeSagra.mp3", v: 0.62, da: 3.6364, a: 90.9091 }, { f: "ValzerDeLaVitoria.mp3", v: 0.62, da: 3.8710, a: 65.8065 }, { f: "MarciaDeiCampioni.mp3", v: 0.62, da: 3.8095, a: 80 },
      { f: "Stadio.mp3", v: 0.62, da: 3.3333, a: 56.6667 }, { f: "Balera.mp3", v: 0.62, da: 3.9344, a: 66.8852 }, { f: "InLevare.mp3", v: 0.62, da: 6, a: 66 }, { f: "Galopo.mp3", v: 0.62, da: 3.0769, a: 52.3077 }, { f: "Cabinato.mp3", v: 0.58, da: 3.2, a: 54.4 }, { f: "Arcobaen.mp3", v: 0.66, da: 3.8095, a: 64.7619 }]
  };
  // Ogni arena ha la sua musica. Sfondando il muro si passa a quella dell'arena accanto (se e' la stessa, al brano che le fa da riserva).
  const LOTTA = {
    Barufa: ["DiscoNeon", "00-palestra 03-tempesta c1 c4 c29 c35 c39 c44 c60 c77 c88"],
    FurlanaDeFero: ["PolkaDeFero", "c10 c14 c22 c42 c47 c51 c56 c63 c72 c84 c89 tv3"],
    RissaSulSile: ["SurfDeJeso", "01-restera c2 c7 c27 c34 c36 c45 c53 c79 c87 tv0 tv4"],
    PolkaDeFero: ["RissaSulSile", "c5 c6 c11 c18 c20 c33 c69 c75 c83 c94 tv1 tv5"],
    TangoDeLeBote: ["NoteSulSile", "c3 c8 c9 c12 c21 c23 c48 c55 c65 c73 c86 c90"],
    SurfDeJeso: ["Barufa", "c0 c17 c24 c26 c31 c49 c61 c66 c76 c81 c85 tv2"],
    NoteSulSile: ["Lanterne", "02-notte c15 c28 c30 c32 c50 c57 c64 c68 c70 c82"],
    DiscoNeon: ["SurfDeJeso", "c13 c19 c25 c37 c40 c43 c52 c58 c67 c74 c80"],
    Lanterne: ["TangoDeLeBote", "c16 c38 c41 c46 c54 c59 c62 c71 c78"],
    CafeCorreto: ["Lanterne", "c91"],
    Ondese: ["DiscoNeon", "c92"],
    AquaEterna: ["TangoDeLeBote", "c93"]
  };
  const PERARENA = {};
  Object.keys(LOTTA).forEach((n) => LOTTA[n][1].split(" ").forEach((a) => { PERARENA[a] = n; }));
  const diLotta = (n) => BRANI.lotta.filter((b) => b.f === n + ".mp3")[0];
  function brano(nome, l, seme) {
    if (nome === "menu") return l[0];                  // menu e scelta: sempre la stessa, da capo quando finisce
    if (nome === "tabellone") return aTurno(nome, l);
    if (nome === "vittoria") return festa(seme);
    if (nome === "lotta" && mu.capo) return diLotta(CAPI[mu.capo]);
    if (nome === "lotta" && mu.sacro) return (mu.dellaBand = mu.dellaBand || sacra(seme));
    if (nome === "lotta" && mu.band) return (mu.dellaBand = mu.dellaBand || delleBand(seme));
    const n = nome === "lotta" && PERARENA[mu.scena];
    return n ? diLotta(mu.cambiata === n ? LOTTA[n][0] : n) : mu.insieme ? l[Math.abs(Math.floor(+seme || 0)) % l.length] : scegli(nome, l, seme);
  }
  // Partita tra due Mac nella stessa stanza: stesso brano e stesso punto. L'orologio comune e' quello del giocatore 1 (off = quanto e' avanti
  // rispetto a questo Mac, in secondi: lo misura la pagina coi ping); lui dice anche che brano suona e quando e' cominciato, l'altro lo segue.
  // Chi e' fuori posto rallenta o accelera di un soffio, o salta se e' lontano.
  function insieme(off) { mu.insieme = true; mu.off = off; }
  const comune = () => ora() / 1000 + (mu.off || 0);
  const detta = () => (mu.insieme && mu.su && mu.nome && !mu.nastro ? [mu.nome, mu.su.b.f, Math.round(mu.base * 1000) / 1000] : null);
  function segueAltro(m) {
    try {
      if (!m || !mu.su || mu.nastro || m[0] !== mu.nome) { mu.diverso = 0; return; }
      if (m[1] === mu.su.b.f) { mu.base = m[2]; mu.diverso = 0; return; }
      if (++mu.diverso < 3) return;                    // puo' essere solo un attimo piu' avanti: si aspetta che insista
      const b = BRANI[mu.nome].filter((x) => x.f === m[1])[0];
      if (b) { attacca(mu.nome, b); mu.base = m[2]; }
      mu.diverso = 0;
    } catch (e) { guaio(e); }
  }
  function fuoriPosto(b, ct) {
    const T = comune() - mu.base, L = b.a - b.da;
    let q = T < b.a ? Math.max(0, T) : b.da + (T - b.a) % L, e = ct - q;
    if (e > L / 2) e -= L; else if (e < -L / 2) e += L;
    return { e, q };
  }
  // sul tabellone dei tornei i brani si danno il cambio: uno nuovo ogni volta che ci si torna. Lo stesso a ogni vittoria.
  function aTurno(nome, l) {
    const k = "nfc-brano-" + nome;
    if (mu.turno[nome] === undefined) { mu.turno[nome] = Math.floor(Math.random() * l.length); try { const v = W.localStorage.getItem(k); if (v !== null) mu.turno[nome] = +v || 0; } catch (e) { /* senza memoria */ } }
    const i = mu.turno[nome] = (mu.turno[nome] + 1) % l.length;
    try { W.localStorage.setItem(k, i); } catch (e) { /* senza memoria */ }
    return l[i];
  }
  // chi vince: la band ha la sua festa, gli altri si dividono le rimanenti
  function festa(seme) {
    const suo = BRANI.vittoria.filter((b) => b.f === "Arcobaen.mp3")[0];
    if (mu.vinceBand && suo) return suo;
    const l = BRANI.vittoria.filter((b) => b !== suo);
    return mu.insieme ? l[Math.abs(Math.floor(+seme || 0)) % l.length] : aTurno("vittoria", l);
  }
  // la band di Giulio ha i suoi tre pezzi, uno per incontro a turno, in qualunque arena combatta uno di loro
  function delleBand(seme) {
    const l = ["Temporae", "Maree", "Tramontana"].map(diLotta);
    return mu.insieme ? l[Math.abs(Math.floor(+seme || 0)) % l.length] : aTurno("band", l);
  }
  // Dei e Bestiario Veneto: demoni, terremoti e giudizio universale per gli uni, classici veneti di ferro per gli altri. Se in campo ci sono tutti e due vale il secondo giocatore
  const SACRE = { 1: ["Guera", "NoteNera", "Abisso", "CieoRoto", "TeraVerta", "GiornoDeIra", "Drakar"], 2: ["MulaDeFero", "CarnevaleMato", "BiondinaFuriosa"], 3: ["GiornoDeIra", "Abisso", "CieoRoto", "Guera", "NoteNera"], 4: ["Drakar", "TeraVerta"] }, GIUDIZIO = "Imperatore Triplo Porselin";
  function sacra(seme) {
    if (mu.giudizio) return diLotta("GiornoDeIra");
    const l = (SACRE[mu.sacro] || SACRE[1]).map(diLotta);
    return mu.insieme ? l[Math.abs(Math.floor(+seme || 0)) % l.length] : aTurno("sacra" + mu.sacro, l);
  }
  // Plotterone e i due cyborg si portano dietro il loro brano, chiunque li usi: vengono prima della band. Se sono in due, vale il secondo giocatore
  const CAPI = { nfc31: "Inceppato", nfc64: "CafeCorreto", nfc65: "Ondese", nfc68: "AquaEterna", nfc69: "AquaEterna", nfc70: "AquaEterna", nfc71: "AquaEterna" };
  const BAND = ["nfc46", "nfc59", "nfc60", "nfc61", "nfc62", "nfc63"];
  // arena in corso: se cambia a meta' incontro la musica la segue
  function arena(a, chi) {
    try {
      if (chi) { mu.band = chi.some((g) => BAND.indexOf(g.id) >= 0); mu.capo = chi.map((g) => g.id).filter((i) => CAPI[i]).pop() || ""; const D = chi.map((g) => (W.NFC && W.NFC.dati && W.NFC.dati[g.id]) || {}); mu.sacro = D.map((d) => d.nuovo | 0).filter(Boolean).pop() || 0; mu.giudizio = D.some((d) => d.nome === GIUDIZIO); }
      if (!a || a === mu.scena) return;
      const prima = mu.scena; mu.scena = a;
      if (mu.nome !== "lotta" || !mu.su || mu.nastro || mu.ferma) { mu.cambiata = ""; return; }
      mu.cambiata = mu.su.b.f.replace(".mp3", "");
      if (!prima || !PERARENA[a]) return;
      attacca("lotta", brano("lotta", BRANI.lotta, mu.seme));
    } catch (e) { guaio(e); }
  }
  const MUSVOL = 0.5;
  // quale brano: lo stesso per tutto l'incontro, mai due volte di fila (si ricorda anche da una volta all'altra)
  const usciti = {};
  function scegli(nome, l, seme) {
    const k = "nfc-brano-" + nome; let u = usciti[nome];
    if (u && u.seme === seme) return l[u.i];
    let ultimo = u ? u.i : -1;
    if (!u) try { const v = W.localStorage.getItem(k); if (v !== null) ultimo = +v; } catch (e) { /* senza memoria */ }
    let i = Math.abs(Math.floor(+seme || 0)) % l.length;
    if (i === ultimo && l.length > 1) i = (i + 1 + Math.abs(Math.floor((+seme || 0) / 7)) % (l.length - 1)) % l.length;
    usciti[nome] = { seme, i };
    try { W.localStorage.setItem(k, i); } catch (e) { /* senza memoria */ }
    return l[i];
  }
  const mu = { nome: null, seme: 0, brano: null, el: [], su: null, giu: [], t: 0, bloccato: null, web: false, duck: 0, duckFino: 0, tens: 0, tensV: 0, nastro: null, sblocco: false, cambi: 0, scarto: 0, insieme: false, off: 0, base: 0, diverso: 0, turno: {}, vinceBand: false };
  const MUTO_WAV = "data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQgAAAAAAAAAAAAAAA==";
  function elemento() {
    const a = new W.Audio(), q = { a, n: null, v: 0, libero: true };
    a.preload = "auto";
    if (mu.bloccato === null) {                        // iPhone: il volume degli elementi non si puo' cambiare
      a.volume = 0.5;
      mu.bloccato = a.volume !== 0.5;
      mu.web = mu.bloccato && typeof location !== "undefined" && /^http/.test(location.protocol);
    }
    a.volume = mu.bloccato ? 1 : 0;
    if (mu.web && AC) try { const s = AC.createMediaElementSource(a); q.n = AC.createGain(); q.n.gain.value = 0; s.connect(q.n); q.n.connect(N_.mus); } catch (e) { guaio(e); }
    return q;
  }
  const suonaEl = (a) => { try { const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { guaio(e); } };
  function sbloccaMusica() {
    if (mu.sblocco || !W.Audio) return;
    mu.sblocco = true;
    while (mu.el.length < 4) mu.el.push(elemento());
    // dentro il gesto dell'utente si fanno partire tutti, muti: cosi' poi possono ripartire da soli
    mu.el.forEach((q) => { if (q.libero) { q.a.src = MUTO_WAV; suonaEl(q.a); } });
    if (mu.nome && !mu.su) { const n = mu.nome; mu.nome = null; musica(n, mu.seme); }
  }
  function volEl(q, v) {
    v = muto_ ? 0 : lim(v, 0, 1);
    if (q.v === v) return;
    q.v = v;
    if (q.n) q.n.gain.setTargetAtTime(v, AC.currentTime, 0.012);
    else if (!mu.bloccato) q.a.volume = v;
    else q.a.muted = v < 0.02;                         // iPhone senza rete: almeno acceso o spento
  }
  function libera(q) { try { volEl(q, 0); q.a.pause(); q.a.playbackRate = 1; } catch (e) { /* */ } q.libero = true; }
  function prendiEl(src) {
    let q = null;
    for (let i = 0; i < mu.el.length && !q; i++) if (mu.el[i].libero) q = mu.el[i];
    if (!q) { q = mu.giu.length ? mu.giu.shift().q : elemento(); if (mu.el.indexOf(q) < 0) mu.el.push(q); else libera(q); }
    q.libero = false;
    q.a.loop = false;
    if (q.src !== src || q.a.error) { q.src = src; q.a.src = src; try { q.a.load(); } catch (e) { /* */ } }
    ["preservesPitch", "webkitPreservesPitch", "mozPreservesPitch"].forEach((k) => { if (k in q.a) q.a[k] = false; });
    return q;
  }
  function vai(q, t) { try { q.a.currentTime = t; } catch (e) { /* non ancora caricato */ } }
  function musica(nome, seme, forza) {
    try {
      if (nome && !BRANI[nome]) return;
      if (mu.ferma && nome === "lotta" && !forza) return;                                // fermata dal K.O.: riparte col round nuovo
      mu.ferma = false;
      if (nome !== "lotta") { mu.cambiata = ""; mu.dellaBand = null; }
      if (nome === mu.nome && (seme === undefined || seme === mu.seme) && (mu.su || !nome)) { if (mu.su && mu.su.q.a.paused && !mu.nastro && !(mu.su.b.una && mu.su.q.a.ended)) suonaEl(mu.su.q.a); return; }
      if (nome && nome === mu.nome && mu.su && !mu.nastro) { if (seme !== undefined) mu.seme = seme; return; }     // suona gia': non si cambia brano a meta'
      mu.nome = nome || null;
      if (seme !== undefined) mu.seme = seme;
      if (!W.Audio || !mu.sblocco) return;             // si parte al primo avvia()
      const l = nome ? BRANI[nome] : null, b = l ? brano(nome, l, mu.seme) : null;
      attacca(nome, b);
    } catch (e) { guaio(e); }
  }
  function attacca(nome, b) {
    if (b && mu.su && mu.su.b.f === b.f && !mu.nastro) { mu.su.b = b; mu.brano = b; return; }
    if (mu.su) { mu.giu.push({ q: mu.su.q, v: mu.su.q.v, t: ora(), d: nome ? 420 : 700 }); if (mu.su.due) libera(mu.su.due); mu.su = null; }
    mu.nastro = null; mu.brano = b;
    if (b) {
      const q = prendiEl(DIR + b.f);
      vai(q, 0);
      mu.su = { q, b, due: null, t0: ora(), sale: nome === "lotta" || nome === "vittoria" ? 60 : 350, fatto: 0 };
      suonaEl(q.a);
      mu.base = comune(); mu.diverso = 0;
    }
    gira();
  }
  function gira() { if (!mu.t && typeof setInterval !== "undefined") mu.t = setInterval(passoMusica, 20); }
  function passoMusica() {
    try {
      const t = ora();
      mu.giu = mu.giu.filter((g) => { const u = (t - g.t) / g.d; volEl(g.q, g.v * Math.max(0, 1 - u)); if (u >= 1) { libera(g.q); return false; } return true; });
      const s = mu.su;
      if (!s) { if (!mu.giu.length) { clearInterval(mu.t); mu.t = 0; } return; }
      // abbassamento e tensione inseguiti con calma
      const meta = t < mu.duckFino ? mu.duckA : 0;
      mu.duck += (meta - mu.duck) * (meta > mu.duck ? 0.35 : 0.045);
      mu.tensV += (mu.tens - mu.tensV) * 0.03;
      let v = MUSVOL * vol * s.b.v * (1 - mu.duck) * (0.86 + 0.24 * (mu.nome === "lotta" ? mu.tensV : 0.5)) * lim((t - s.t0) / s.sale, 0, 1), r = 1;
      if (mu.nome === "lotta" && mu.tensV > 0.5) r = 1 + Math.round((mu.tensV - 0.5) * 12) / 100;            // fino a +6%: un semitono
      if (mu.nastro) {
        const u = (t - mu.nastro.t) / mu.nastro.d;
        if (u >= 1) { if (s.due) libera(s.due); libera(s.q); mu.su = null; mu.nome = null; mu.nastro = null; return; }
        r = Math.max(0.12, Math.pow(1 - u, 1.4)); v *= Math.pow(1 - u, 0.7);
      }
      const a = s.q.a;
      if (mu.insieme) {
        if (!mu.nastro) r = 1;                         // niente accelerata a fine round: i due Mac andrebbero per conto loro
        if (!mu.nastro && !s.passa && a.readyState >= 2 && !a.paused) {
          const z = fuoriPosto(s.b, a.currentTime);
          mu.fuori = z.e;
          if (Math.abs(z.e) > 0.2) { if (t - (s.salto || 0) > 900) { if (s.salto) s.mira = lim((s.mira || 0) - z.e, -0.3, 0.3); vai(s.q, Math.max(0, z.q + (s.mira || 0))); s.salto = t; } }
          else r = 1 - lim(z.e * 0.7, -0.05, 0.05);
        }
      }
      if (Math.abs(a.playbackRate - r) > (mu.insieme ? 0.0005 : 0.004)) a.playbackRate = r;
      if (!s.b.una && !mu.nastro) cambio(s, a, v, r, t);
      if (mu.su === s && !s.passa) volEl(s.q, v);
      if (s.b.una && a.ended) { libera(s.q); mu.su = null; mu.nome = null; }
    } catch (e) { guaio(e); }
  }
  function cambio(s, a, v, r, t) {                     // il giro ricomincia: il secondo elemento da' il cambio al primo
    const b = s.b, ct = a.currentTime;
    if (a.ended) { vai(s.q, b.da); suonaEl(a); return; }                                  // scheda rimasta indietro: si riparte e basta
    if (!s.due && ct > b.a - 6 && ct < b.a - 0.2) { s.due = prendiEl(DIR + b.f); s.due.via = false; s.due.prove = 0; vai(s.due, b.secco ? b.da : Math.max(0, b.da - 1.5)); return; }
    const d = s.due;
    if (!d) return;
    if (b.secco) {                                     // brani vecchi, senza sovrapposizione: attacco al volo
      if (ct >= b.a - 0.03) { d.a.playbackRate = r; volEl(d, v); suonaEl(d.a); mu.giu.push({ q: s.q, v: s.q.v, t: t, d: 90 }); s.q = d; s.due = null; mu.cambi++; }
      return;
    }
    if (!d.via && ct >= b.a - 1.5) { d.a.playbackRate = r; volEl(d, 0); suonaEl(d.a); d.via = true; d.quando = t; }
    if (!d.via) return;
    if (!s.passa) {
      const sc = d.a.currentTime - b.da - (ct - b.a);  // quanto il secondo e' avanti
      if (t - d.quando > 260 && !d.a.paused) {
        if (Math.abs(sc) > 0.12) { if (d.prove++ < 4) { vai(d, b.da + (ct - b.a) + 0.03); d.quando = t; } }
        else d.a.playbackRate = r * (1 - lim(sc * 1.6, -0.06, 0.06));                      // muto: lo si rincorre senza salti
      }
      if (ct >= b.a + 0.12) { s.passa = t; mu.scarto = sc; d.a.playbackRate = r; }
    }
    if (s.passa) {
      const u = lim((t - s.passa) / 120, 0, 1);
      volEl(d, v * u); volEl(s.q, v * (1 - u));
      if (u >= 1) { libera(s.q); s.q = d; s.due = null; s.passa = 0; mu.cambi++; }
    }
  }
  const tensione = (v) => { mu.tens = lim(+v || 0, 0, 1); };
  function abbassa(quanto, ms) { const t = ora(); quanto = lim(+quanto || 0, 0, 1); if (t < mu.duckFino && mu.duckA > quanto) return; mu.duckA = quanto; mu.duckFino = t + (ms || 600); }
  // il nome del personaggio detto a voce (voci.js): uno alla volta, chi arriva dopo sfuma quello di prima. Chi non ha la voce resta muto
  const detti = {}; let parla = null;
  const nome = (id, dopo) => { const di = W.NFC_VOCI_DI && W.NFC_VOCI_DI[id], q = W.NFC && W.NFC.dati && W.NFC.dati[id]; gridato(id, di && q && q.nome !== di ? null : W.NFC_VOCI && W.NFC_VOCI[id], dopo); };      // in Dotrina la voce tace se il nome a schermo non e' quello registrato
  function gridato(id, s, dopo) {
    try {
      const mio = (parla = { q: parla && parla.q, g: parla && parla.g });
      const zitto = () => { if (mio.q) { try { mio.g.gain.setTargetAtTime(0, AC.currentTime, 0.02); mio.q.stop(AC.currentTime + 0.12); } catch (e) { /* aveva gia' finito */ } mio.q = null; } };
      if (!AC || !N_) return;
      zitto();
      if (!s || muto_) return;
      const vai = (b) => {
        if (!/^cronaca:/.test(id)) detti[id] = b;      // le frasi del cronista sono trecento: decodificate peserebbero cento mega
        if (parla !== mio || muto_) return;
        mio.q = AC.createBufferSource(); mio.g = AC.createGain(); mio.g.gain.value = 1.5; mio.q.buffer = b; mio.q.connect(mio.g); mio.g.connect(N_.master); mio.q.start(AC.currentTime + (dopo || 0));
        mio.fine = AC.currentTime + (dopo || 0) + b.duration; abbassa(0.55, b.duration * 1000 + 250); misure.nomi = (misure.nomi | 0) + 1;
      };
      if (detti[id]) return vai(detti[id]);
      const t = W.atob(s), u = new Uint8Array(t.length);
      for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
      AC.decodeAudioData(u.buffer, vai, () => { misure.errori++; });
    } catch (e) { guaio(e); }
  }
  const parlando = () => !!(AC && parla && parla.fine > AC.currentTime);      // c'e' gia' una voce: chi vale poco aspetta la prossima
  function ferma(ms) {
    try { if (mu.su && !mu.nastro) { mu.nastro = { t: ora(), d: ms || 700 }; mu.ferma = true; suona("nastro"); } } catch (e) { guaio(e); }
  }
  function muto(b) { muto_ = !!b; applicaVolume(1); if (muto_) mu.el.forEach((q) => volEl(q, 0)); }
  function volume(v) { vol = lim(+v || 0, 0, 1); applicaVolume(1); }

  // ================================================================== regista del suono: legge il motore e fa tutto da solo
  // Va chiamato dopo ogni passo dell'incontro: segui(lotta.suoni(), lotta.stato()).
  let P = null;
  function segui(l, s) {
    try {
      if (!s || !s.giocatori || !s.giocatori.length) return;
      if (!P || P.partita !== s.partita || s.tick < P.tick) { P = { partita: s.partita, tick: s.tick, fase: "", sec: 99, sup: [0, 0], sp: [null, null], pieno: 1000, combo: [0, 0], cuore: 0 }; prepara(s.giocatori.map((g) => g.id)); folla(0.45); tensione(0); }
      const G2 = s.giocatori, nuovaFase = s.fase !== P.fase;
      arena(s.scena, s.giocatori);
      if (nuovaFase && (s.fase === "round" || s.fase === "lotta") && mu.nome !== "lotta") musica("lotta", s.partita, true);
      if (nuovaFase && s.fase === "round") { P.sec = 99; P.pieno = Math.max(G2[0].vita, G2[1].vita); P.sup = [0, 0]; }
      G2.forEach((g, i) => {
        if (g.azione >= 2 && (!P.sp[i] || P.sp[i].k !== g.azione || g.t < P.sp[i].t)) {     // comincia una speciale: l'aria si carica
          if (s.fase === "lotta" && g.azione < 4) suona("carica", { id: g.id, x: g.x, forza: 0.6 });
          P.sp[i] = { k: g.azione, tick: s.tick, t: g.t };
        } else if (g.azione >= 2) { P.sp[i].t = g.t; P.sp[i].tick = s.tick; }
        else if (P.sp[i]) P.sp[i].t = 999;
        if (g.super >= 100 && P.sup[i] < 100 && s.fase === "lotta") suona("piena", { x: g.x, forza: 0.7 });
        P.sup[i] = g.super;
      });
      const chi = (f) => (f(G2[0]) && !f(G2[1]) ? 0 : f(G2[1]) && !f(G2[0]) ? 1 : -1);
      for (let j = 0; j < l.length; j++) {
        const e = l[j];
        if (e === "tic") continue;                     // il conto alla rovescia lo fa gia' segui, con gli ultimi tre piu' acuti
        let i = -1, o = {};
        if (e === "colpo" || e === "contro" || e === "botto") {
          const v = s.fase === "gioia" ? 1 - s.win : chi((g) => g.colpito >= 11), a = v < 0 ? 0 : 1 - v, A = G2[a], q = P.sp[a];
          const k = s.fase === "gioia" ? 4 : A.azione >= 0 ? A.azione : q && s.tick - q.tick < 150 ? q.k : 0;
          o = { x: G2[1 - a].x, id: A.id, k };
          if (e === "botto" && G2[1 - a].rialzo >= 23) { o.presa = true; suona("ooh", { forza: 0.3 }); }
          else if (e === "colpo" && k < 2) o.forza = lim(0.35 + 0.1 * (G2[1 - a].serie || 0), 0, 1);
          if (e === "botto" && !o.presa) suona("ooh", { forza: 0.8, dopo: 0.25 });
          if (e === "contro") suona("ooh", { forza: 0.2, dopo: 0.08 });
        } else if (e === "ko") {
          const r = s.round[s.round.length - 1] || {}, w = r.vincitore ? G2[r.vincitore - 1] : null;
          if (r.ko) {
            suona("ko", { x: 960 }); ferma(650); suona("ovazione", { dopo: 0.45 }); folla(0.9);
            if (w && w.vita >= P.pieno) suona("perfect", { dopo: 1.25 });
          } else { suona("cicala"); abbassa(0.7, 1200); suona(w ? "ovazione" : "fischi", { dopo: 0.6, forza: 0.5 }); }
          tensione(0);
          continue;
        } else if (e === "fendente") i = s.lancio ? s.lancio.i : chi((g) => g.azione >= 0 && g.t <= 1);
        else if (e === "super") i = s.fase === "gioia" ? s.win : chi((g) => g.azione === 4 && g.t <= 1);
        else if (e === "parata" || e === "perfetta") i = chi((g) => g.difesa > 0);
        else if (e === "scatto") i = chi((g) => g.scatto >= 13);
        else if (e === "salto") i = chi((g) => g.vy >= 27);
        else if (e === "terra") i = chi((g) => g.atterra >= 6);
        else if (e === "getto") i = chi((g) => g.azione >= 2);
        if (i >= 0) o = { x: G2[i].x, id: G2[i].id, k: G2[i].azione >= 0 ? G2[i].azione : 0 };
        suona(e, o);
      }
      if (s.fase === "round" && s.attesa === 45) G2.forEach((g) => { if (g.id === "nfc57") { colpisci("calcio", { x: g.x }, 1); scena({ id: g.id, k: 2, x: g.x }, 0.5); } if (g.id === "nfc67") colpisci("pugno", { x: g.x }, 0.8); });      // Gil spara la palla in cielo, Pie' la scaglia via
      if (s.fase === "round" && s.dio && s.attesa > 85) {       // ingresso di Imperatore Nutria: il getto, l'aura che si accende, lo scoppio, l'atterraggio
        const t = 85 + W.NFC.dio.INGRESSO - s.attesa, x = s.giocatori[1].x;
        if (t === 47) scena({ id: "nfc68", k: 2, x }, 0.9);
        if (t === 262) scena({ id: "nfc69", scena: "fulmini", k: 2, x }, 0.7);
        if (t === 330) scena({ id: "nfc69", scena: "fulmini", k: 2, x }, 0.9);
        if (t === 396) scena({ id: "nfc69", scena: "esplode", k: 4, x }, 1);
        if (t === 434) { scena({ id: "nfc68", scena: "crollo", k: 2, x }, 0.9); scena({ id: "nfc68", k: 3, x }, 0.8); }
      }
      if (s.fase === "round" && (s.attesa === 78 || s.attesa === 64)) G2.forEach((g) => { if (g.id === "nfc67") colpisci("calcio", { x: g.x }, 0.45); });      // i due palleggi
      if (nuovaFase && s.fase === "lotta" && P.fase === "round") suona("via");
      // chi ha vinto il round balla: squillo; se ha vinto l'incontro attacca subito la musica di festa, che continua fino alla fine
      const rr = s.round[s.round.length - 1];
      if (s.fase === "esito" && s.attesa <= 78 && rr && rr.vincitore && P.vinto !== s.round.length) {
        P.vinto = s.round.length;
        suona("vinto");
        if (s.punti[rr.vincitore - 1] >= 2 || s.round.length >= 3 || s.modo === "bonus-plotter") { mu.vinceBand = BAND.indexOf(G2[rr.vincitore - 1].id) >= 0; musica("vittoria", mu.insieme ? s.partita : undefined); abbassa(0.45, 900); }
        else abbassa(0.8, 1500);
      }
      if (s.fase === "lotta") {
        const sec = Math.ceil(s.tempo / 60), vita = Math.min(G2[0].vita, G2[1].vita) / (P.pieno || 1000);
        if (s.modo !== "allenamento") {
          if (sec < P.sec) { P.sec = sec; if (sec <= 10 && sec > 0) suona("tic", { ultimo: sec <= 3 }); }
          tensione(Math.max(sec <= 10 ? 1 : 0, vita < 0.15 ? 1 : vita < 0.3 ? 0.75 : vita < 0.5 ? 0.3 : 0));
          folla(vita < 0.3 || sec <= 10 ? 0.8 : 0.45);
          if (vita < 0.15 && s.tick - P.cuore > 62) { P.cuore = s.tick; suona("cuore", { forza: 0.4 }); }
        }
      }
      P.fase = s.fase; P.tick = s.tick;
    } catch (e) { guaio(e); }
  }

  // ================================================================== per le prove
  function rendi(nome, o, sr) {
    o = o || {}; sr = sr || SR;
    let c, v = 1;
    if (nome === "scena" || nome[0] === "@") { const q = nome[0] === "@" ? nome.slice(1).split("|").map((x, i) => (i === 2 ? +x : x)) : scenaDi(o); c = "@" + q.join("|"); v = VOLSC[q[2]]; }
    else {
      const ali = { fendente: o.k > 0 ? "fendente_p" : "fendente_l", colpo: o.k >= 2 ? "pugno_p" : o.k === 1 ? "calcio" : "pugno_l", presa: "lancio" };
      nome = ali[nome] || nome;
      if (!R[nome]) return new Float32Array(0);
      c = nome + "#" + ((o.v || 0) % R[nome][1]); v = R[nome][2];
    }
    const g = genera(c, sr);
    let r = g.next();
    while (!r.done) r = g.next();
    const b = r.value;
    if (!o.pieno) for (let i = 0; i < b.length; i++) b[i] *= v;
    return b;
  }
  function stato() {
    const l = Object.keys(banco);
    let byte = 0;
    l.forEach((c) => { byte += 4 * (banco[c].d ? banco[c].d.length : banco[c].b.length); });
    return { audio: AC ? AC.state : morto ? "assente" : "spento", hz: AC ? AC.sampleRate : 0, campioni: l.length, inCoda: attese.length, megabyte: Math.round(byte / 10485.76) / 100, voci: voci.length, vociMassime: misure.voci || 0, suonati: misure.suonati || 0, nomi: misure.nomi || 0,
      fettaMassima: Math.round(misure.fetta * 10) / 10, lavoro: Math.round(misure.lavoro), fette: misure.fette, fettaDi: misure.lenta, errori: misure.errori, ultimoErrore: misure.ultimo, muto: muto_, volume: vol,
      musica: mu.nome, insieme: mu.insieme, fuori: mu.fuori, brano: mu.brano && mu.brano.f, secondi: mu.su ? mu.su.q.a.currentTime : 0, passo: mu.su ? mu.su.q.a.playbackRate : 0, volumeMusica: mu.su ? mu.su.q.v : 0, cambi: mu.cambi, scarto: mu.scarto, volumeBloccato: mu.bloccato, viaWebAudio: mu.web, tensione: mu.tensV, folla: bruV };
  }
  W.NFCSuono = { avvia, insieme, detta, segueAltro, suona, nome, voce: gridato, parlando, muto, volume, folla, musica, arena, tensione, abbassa, ferma, segui, prepara, pronto, stato, rendi,
    elenco: () => ({ suoni: Object.keys(R).map((n) => [n, R[n][1], R[n][2]]), scene: Object.keys(C), materiali: Object.keys(M), chi: CHI, eventi: Object.keys(EVENTI) }), _brani: BRANI, _lotta: LOTTA };
  if (typeof module !== "undefined" && module.exports) module.exports = W.NFCSuono;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
