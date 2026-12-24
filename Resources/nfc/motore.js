/* Nutria Fight Club — gioco di PROVA per Hyper+ (Nane contro Nane).
 * Rispetta le stesse regole chieste al gioco definitivo:
 *   window.NFC.crea(opzioni) -> { passo(c1, c2), disegna(canvas), stato(), carica(stato), finita() }
 * - logica a passi fissi di 1/60 s, deterministica: solo + - * / e confronti (niente Math.sin/cos/random/Date);
 * - il disegno legge lo stato e non lo cambia mai;
 * - comandi a bit: 1 sinistra, 2 destra, 4 su, 8 giù, 16 pugno, 32 calcio, 64 speciale, 128 parata.
 * Scritto in JavaScript ES2017 per girare anche nel Safari di macOS Mojave.
 */
(function () {
  "use strict";

  var B = { SX: 1, DX: 2, SU: 4, GIU: 8, PUGNO: 16, CALCIO: 32, SPECIALE: 64, PARATA: 128 };

  // ---------------------------------------------------------------- numeri pseudocasuali con seme
  function rng(s) { s = (s >>> 0) || 1; s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; return s >>> 0; }

  // ---------------------------------------------------------------- pezzi del personaggio (coordinate nei disegni)
  var DIR = "personaggi/01-nane/parti/";
  var P = {
    testa:  { f: "01-testa-riposo.png", piv: [165, 372] },
    urlo:   { f: "02-testa-urlo.png",   piv: [165, 372] },
    busto:  { f: "03-busto.png", piv: [340, 600], neck: [350, 118], shN: [520, 210], shF: [212, 222], hipN: [430, 612], hipF: [262, 610], tail: [96, 560] },
    bracN:  { f: "04-braccio-vicino.png",  piv: [118, 52], tip: [96, 302] },
    bracF:  { f: "05-braccio-lontano.png", piv: [120, 52], tip: [96, 294] },
    avN:    { f: "06-avambraccio-vicino.png",  piv: [100, 42], tip: [126, 268] },
    avF:    { f: "07-avambraccio-lontano.png", piv: [105, 42], tip: [126, 266] },
    pugN:   { f: "08-pugno-vicino.png",  piv: [26, 74],  tip: [176, 70] },
    pugF:   { f: "10-pugno-lontano.png", piv: [46, 122], tip: [122, 48] },
    cosN:   { f: "11-coscia-vicina.png",  piv: [150, 60], tip: [132, 336] },
    cosF:   { f: "12-coscia-lontana.png", piv: [150, 60], tip: [140, 330] },
    gamN:   { f: "13-gamba-vicina.png",   piv: [95, 26], tip: [95, 268] },
    gamF:   { f: "14-gamba-lontana.png",  piv: [85, 26], tip: [85, 268] },
    piedeN: { f: "15-piede-vicino.png",  piv: [96, 26] },
    piedeF: { f: "16-piede-lontano.png", piv: [100, 26] },
    codaA:  { f: "17a-coda-base.png",   piv: [22, 62], tip: [200, 30] },
    codaB:  { f: "17b-coda-centro.png", piv: [16, 36], tip: [190, 24] },
    codaC:  { f: "17c-coda-punta.png",  piv: [14, 36], tip: [182, 6] },
    remo:   { f: "18-remo.png", piv: [560, 78], grip: [130, 78] }
  };
  Object.keys(P).forEach(function (k) {
    var p = P[k];
    if (p.tip) { p.len = Math.hypot(p.tip[0] - p.piv[0], p.tip[1] - p.piv[1]); p.nat = Math.atan2(p.tip[1] - p.piv[1], p.tip[0] - p.piv[0]); }
  });
  var IMG = {}, DARK = {}, pronto = false;
  function carica_immagini(cb) {
    var keys = Object.keys(P), n = keys.length;
    keys.forEach(function (k) {
      var im = new Image();
      im.onload = function () { IMG[k] = im; DARK[k] = ombra(im); if (--n === 0) { pronto = true; if (cb) cb(); } };
      im.onerror = function () { if (--n === 0) { pronto = true; if (cb) cb(); } };
      im.src = DIR + P[k].f;
    });
  }
  function ombra(im) {
    var c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    var x = c.getContext("2d"); x.drawImage(im, 0, 0);
    try {
      var d = x.getImageData(0, 0, c.width, c.height), a = d.data;
      for (var i = 0; i < a.length; i += 4) {
        var l = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2];
        a[i] = l * 0.55 + a[i] * 0.12; a[i + 1] = l * 0.62 + a[i + 1] * 0.1; a[i + 2] = Math.min(255, l * 0.95 + 28);
      }
      x.putImageData(d, 0, 0);
    } catch (e) { /* file:// senza permessi: resta a colori */ }
    return c;
  }

  // ---------------------------------------------------------------- dati delle mosse
  // f fotogrammi, act [inizio, fine] attivi, box zona colpita davanti al personaggio [x0, x1, y0, y1] (y verso l'alto negativo)
  var ATK = {
    remo:      { f: 26, act: [8, 13],  dmg: 7, stun: 16, push: 9,  box: [300, 1080, -920, -620] },
    calcio:    { f: 30, act: [10, 15], dmg: 9, stun: 18, push: 12, box: [250, 600, -720, -330] },
    mulinello: { f: 52, act: [16, 34], dmg: 4, stun: 10, push: 6,  box: [-250, 950, -1300, -760], multi: 3 }
  };
  var ARENA = 2600, ROUND_F = 99 * 60;

  // ---------------------------------------------------------------- stato iniziale
  function combattente(x, face, nome) {
    return { x: x, y: 0, vy: 0, vx: 0, face: face, hp: 100, s: "idle", st: 0, atk: "", walk: 0, colpi: 0, stun: 0, push: 0, vinti: 0, nome: nome };
  }
  function nuovo(o) {
    return {
      v: 1, seme: (o.seme >>> 0) || 1, r: (o.seme >>> 0) || 1, tick: 0, modo: o.modo || "partita", cpu: o.cpu || 0,
      round: 1, timer: ROUND_F, fase: "intro", fase_t: 0, pausa: 0, lento: 0, scossa: 0,
      f: [combattente(-620, 1, (o.p1 && o.p1.nome) || "Giocatore 1"), combattente(620, -1, (o.p2 && o.p2.nome) || "Giocatore 2")],
      lampi: [], esiti: [], danni: [0, 0], fine: null
    };
  }
  function nuovo_round(S) {
    for (var i = 0; i < 2; i++) {
      var f = S.f[i], v = f.vinti, n = f.nome;
      S.f[i] = combattente(i ? 620 : -620, i ? -1 : 1, n); S.f[i].vinti = v;
    }
    S.timer = ROUND_F; S.fase = "intro"; S.fase_t = 0; S.lampi = []; S.lento = 0;
  }

  // ---------------------------------------------------------------- CPU (deterministica: usa il generatore dello stato)
  function cpu_comandi(S, i) {
    var f = S.f[i], o = S.f[1 - i], d = Math.abs(o.x - f.x), c = 0;
    var fwd = f.face > 0 ? B.DX : B.SX, back = f.face > 0 ? B.SX : B.DX;
    S.r = rng(S.r); var k = S.r % 100;
    if (d > 860) c |= fwd;
    if (o.s === "atk" && d < 950 && k < 60) c |= back | B.PARATA;
    if (d < 1000 && f.s === "idle" && S.tick % 41 === 0) {
      var q = (S.tick / 41 | 0) % 5;
      if (q < 2 && d > 720) c |= B.PUGNO; else if (q < 4) c |= B.CALCIO; else c |= B.SPECIALE;
    }
    if (d < 700 && k > 50) c |= back;
    return c;
  }

  // ---------------------------------------------------------------- un passo di 1/60 s
  function stato_di(f, s) { f.s = s; f.st = 0; }
  function passo(S, c1, c2) {
    if (S.fine) return;
    S.tick++;
    if (S.scossa > 0) S.scossa = (S.scossa * 85 / 100) | 0;
    for (var k = S.lampi.length - 1; k >= 0; k--) { if (++S.lampi[k].t > 18) S.lampi.splice(k, 1); }
    // fasi del round
    S.fase_t++;
    if (S.fase === "intro") { if (S.fase_t > 120) { S.fase = "lotta"; S.fase_t = 0; } else return; }
    if (S.fase === "ko") {
      if (S.fase_t > 150) {
        var w = S.f[0].vinti, z = S.f[1].vinti;
        if (w >= 2 || z >= 2 || S.round >= 5) { S.fine = { vincitore: w > z ? 1 : z > w ? 2 : 0, round: S.esiti.slice(), danni: { p1: S.danni[0], p2: S.danni[1] } }; return; }
        S.round++; nuovo_round(S); return;
      }
    }
    if (S.pausa > 0) { S.pausa--; return; }
    if (S.lento > 0) { S.lento--; if (S.tick % 3) return; }
    if (S.fase === "lotta" && --S.timer <= 0) { fine_round(S, S.f[0].hp === S.f[1].hp ? -1 : S.f[0].hp > S.f[1].hp ? 0 : 1, "tempo"); return; }

    var cmd = [c1 | 0, c2 | 0];
    if (S.cpu === 1) cmd[0] = cpu_comandi(S, 0);
    if (S.cpu === 2) cmd[1] = cpu_comandi(S, 1);
    if (S.modo === "allenamento" && !S.cpu) cmd[1] = 0;
    if (S.fase !== "lotta") cmd = [0, 0];

    for (var i = 0; i < 2; i++) {
      var f = S.f[i], o = S.f[1 - i], c = cmd[i];
      f.st++;
      if (f.s !== "ko" && f.s !== "atk" && f.s !== "hit" && f.s !== "jump") f.face = o.x > f.x ? 1 : -1;
      var fwd = c & (f.face > 0 ? B.DX : B.SX), back = c & (f.face > 0 ? B.SX : B.DX);
      if (f.s === "ko") continue;
      if (f.s === "hit") { f.x -= f.face * f.push; f.push = (f.push * 82 / 100) | 0; if (f.st > f.stun) stato_di(f, "idle"); }
      else if (f.s === "atk") { if (f.st >= ATK[f.atk].f) stato_di(f, "idle"); if (f.atk === "mulinello") f.x += f.face * 3; }
      else if (f.s === "jump") {
        f.y += f.vy; f.vy += 2; f.x += f.vx;
        if (f.y >= 0) { f.y = 0; stato_di(f, "idle"); S.lampi.push({ x: f.x, y: -10, t: 0, polvere: 1 }); }
      } else {
        if (c & B.SU) { stato_di(f, "jump"); f.vy = -40; f.vx = (fwd ? 9 : back ? -9 : 0) * f.face; }
        else if (c & B.PUGNO) { f.atk = "remo"; f.colpi = 0; stato_di(f, "atk"); }
        else if (c & B.CALCIO) { f.atk = "calcio"; f.colpi = 0; stato_di(f, "atk"); }
        else if (c & B.SPECIALE) { f.atk = "mulinello"; f.colpi = 0; stato_di(f, "atk"); }
        else if ((c & B.PARATA) || (back && o.s === "atk")) { if (f.s !== "block") stato_di(f, "block"); if (back) f.x -= f.face * 2; }
        else if (fwd || back) { if (f.s !== "walk") stato_di(f, "walk"); f.walk++; f.x += f.face * (fwd ? 8 : -6); }
        else if (f.s !== "idle") stato_di(f, "idle");
      }
      if (f.x < -ARENA / 2) f.x = -ARENA / 2; if (f.x > ARENA / 2) f.x = ARENA / 2;
    }
    // non si compenetrano
    var d = S.f[1].x - S.f[0].x, minD = 640;
    if (Math.abs(d) < minD && S.f[0].y > -200 && S.f[1].y > -200) {
      var sp = ((minD - Math.abs(d)) / 2) * (d >= 0 ? 1 : -1); S.f[0].x -= sp; S.f[1].x += sp;
    }
    // colpi
    for (var j = 0; j < 2; j++) {
      var a = S.f[j], b = S.f[1 - j];
      if (a.s !== "atk" || b.s === "ko") continue;
      var m = ATK[a.atk];
      if (a.st < m.act[0] || a.st > m.act[1] || a.colpi >= (m.multi || 1)) continue;
      if (m.multi && (a.st - m.act[0]) % 6 !== 0) continue;
      var bx0 = a.x + a.face * m.box[0], bx1 = a.x + a.face * m.box[1];
      var lo = Math.min(bx0, bx1), hi = Math.max(bx0, bx1), y0 = a.y + m.box[2], y1 = a.y + m.box[3];
      if (hi < b.x - 150 || lo > b.x + 150 || y1 < b.y - 1250 || y0 > b.y) continue;
      a.colpi++;
      var parato = b.s === "block";
      var dd = parato ? Math.ceil(m.dmg * 0.15) : m.dmg;
      S.danni[j] += Math.min(dd, b.hp);
      b.hp = Math.max(0, b.hp - dd);
      var hx = (Math.max(lo, b.x - 150) + Math.min(hi, b.x + 150)) / 2, hy = (Math.max(y0, b.y - 1100) + Math.min(y1, b.y - 200)) / 2;
      S.r = rng(S.r);
      S.lampi.push({ x: hx, y: hy, t: 0, parato: parato ? 1 : 0, forza: m.dmg, seme: S.r });
      S.pausa = parato ? 4 : 7; S.scossa = parato ? 6 : 10 + m.dmg;
      if (!parato) { stato_di(b, "hit"); b.stun = m.stun; b.push = m.push; } else b.x += a.face * m.push * 2;
      if (b.hp <= 0) fine_round(S, j, "ko");
    }
  }
  function fine_round(S, vincitore, come) {
    if (vincitore >= 0) { S.f[vincitore].vinti++; stato_di(S.f[1 - vincitore], "ko"); }
    S.esiti.push({ round: S.round, vincitore: vincitore + 1, come: come });
    S.fase = "ko"; S.fase_t = 0; S.lento = 90; S.pausa = 16;
  }

  // ================================================================ DISEGNO (legge lo stato, non lo cambia)
  var g, W, H, DPR;
  function rot(v, a) { return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerp2(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ik(o, t, l1, l2, bend) {
    var dx = t[0] - o[0], dy = t[1] - o[1], d = Math.hypot(dx, dy), dm = Math.min(d, l1 + l2 - 0.01), base = Math.atan2(dy, dx);
    var c = clamp((l1 * l1 + dm * dm - l2 * l2) / (2 * l1 * Math.max(dm, 1)), -1, 1);
    var a1 = base + bend * Math.acos(c), e = [o[0] + Math.cos(a1) * l1, o[1] + Math.sin(a1) * l1];
    return [a1, Math.atan2(t[1] - e[1], t[0] - e[0]), e];
  }
  var FX = IMG;
  function part(k, pos, ang, bone) {
    var p = P[k], im = FX[k]; if (!im) return;
    g.save(); g.translate(pos[0], pos[1]); g.rotate(bone ? ang - p.nat : ang);
    g.drawImage(im, -p.piv[0], -p.piv[1], im.width * 2, im.height * 2); g.restore();
  }
  function fine_osso(k, pos, ang) { return [pos[0] + Math.cos(ang) * P[k].len, pos[1] + Math.sin(ang) * P[k].len]; }

  function posa(f, t) {
    var br = Math.sin(t * 2.6) * 6, s = f.st;
    var p = { pelvis: [0, -505 + br], lean: 0.05, nod: 0, urlo: false, handN: [175, -770 + br * 0.6], oar: -0.58, farOn: true, handF: null,
      footN: [118, -118], footF: [-132, -118], footNa: 0, tail: Math.sin(t * 2.1) * 0.12 };
    if (f.s === "walk") {
      var w = Math.sin(f.walk * 0.32);
      p.footN = [118 + w * 70, -118 - Math.max(0, w) * 40]; p.footF = [-132 - w * 70, -118 - Math.max(0, -w) * 40]; p.pelvis[1] += Math.abs(w) * 10;
    } else if (f.s === "block") { p.lean = -0.1; p.handN = [120, -850]; p.oar = -1.25; p.pelvis[0] -= 20; }
    else if (f.s === "jump") { p.footN = [90, -210]; p.footF = [-60, -170]; p.handN = [150, -880]; p.oar = -0.9; p.tail = -0.5; }
    else if (f.s === "hit") { var k = 1 - ease(s / 16); p.lean = -0.35 * k; p.pelvis[0] -= 40 * k; p.nod = -0.25 * k; p.urlo = k > 0.3; p.handN = [140, -700]; p.oar = -0.2; }
    else if (f.s === "ko") {
      var q = ease(s / 40);
      p.lean = lerp(-0.4, -1.45, q); p.pelvis = [lerp(-60, -300, q), lerp(-480, -150, q)]; p.nod = -0.5;
      p.footN = [lerp(118, 260, q), -110]; p.footF = [lerp(-132, 40, q), -110]; p.handN = [lerp(100, -200, q), lerp(-700, -160, q)];
      p.oar = lerp(-0.3, 0.1, q); p.farOn = false; p.handF = [lerp(-100, -420, q), lerp(-600, -140, q)];
    } else if (f.s === "atk") {
      var a = ATK[f.atk], u = s / a.f, act = s >= a.act[0] && s <= a.act[1];
      if (f.atk === "remo") {
        var wind = ease(u / 0.3), thr = ease((u - 0.3) / 0.2), back = ease((u - 0.65) / 0.35);
        p.handN = lerp2(lerp2([175, -770], [40, -760], wind), [380, -735], thr - back);
        p.oar = lerp(lerp(-0.58, -0.25, wind), 0.02, thr - back); p.lean = 0.05 + 0.25 * (thr - back);
        p.pelvis[0] += 50 * (thr - back); p.footN[0] += 60 * (thr - back); p.urlo = act;
      } else if (f.atk === "calcio") {
        var kk = ease(u / 0.33) - ease((u - 0.6) / 0.4);
        p.footN = lerp2([118, -118], [430, -560], kk); p.footNa = -0.5 * kk; p.lean = -0.28 * kk; p.pelvis[0] -= 30 * kk;
        p.handN = [120, -820]; p.oar = -1.0 * kk - 0.58 * (1 - kk);
      } else {
        var spin = ease((u - 0.2) / 0.6) * Math.PI * 5, lift = ease(u / 0.2) - ease((u - 0.85) / 0.15);
        p.handN = lerp2([175, -770], [70, -1060], lift); p.oar = lift > 0 ? -0.58 + spin : -0.58;
        p.farOn = false; p.handF = lerp2([-180, -560], [-20, -1040], lift); p.pelvis[1] -= 30 * lift; p.urlo = act;
        p.footN = [150, -118]; p.footF = [-160, -118];
      }
    }
    return p;
  }
  function disegna_combattente(f, t, scuro) {
    var p = posa(f, t), Bu = P.busto, L = p.lean, root = p.pelvis;
    function tw(v) { return add(root, rot([v[0] - Bu.piv[0], v[1] - Bu.piv[1]], L)); }
    var neck = tw(Bu.neck), shN = tw(Bu.shN), shF = tw(Bu.shF), hipN = tw(Bu.hipN), hipF = tw(Bu.hipF), tail = tw(Bu.tail);
    var handF = p.farOn ? add(p.handN, rot([P.remo.grip[0] - P.remo.piv[0], 0], p.oar)) : p.handF;
    var armN = ik(shN, p.handN, P.bracN.len, P.avN.len, 1), armF = ik(shF, handF, P.bracF.len, P.avF.len, 1);
    var legN = ik(hipN, p.footN, P.cosN.len, P.gamN.len, -1), legF = ik(hipF, p.footF, P.cosF.len, P.gamF.len, -1);
    FX = scuro ? DARK : IMG;
    g.save(); g.translate(f.x, f.y); g.scale(f.face, 1);
    g.save(); g.translate(0, -f.y); g.scale(1, 0.18); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(0, 0, 260, 140, 0, 0, 7); g.fill(); g.restore();
    part("bracF", shF, armF[0], true); part("avF", armF[2], armF[1], true); part("pugF", fine_osso("avF", armF[2], armF[1]), armF[1] - 0.6, true);
    var ta = Math.PI * 0.97 + p.tail + L, tp = tail;
    ["codaA", "codaB", "codaC"].forEach(function (k) { part(k, tp, ta, true); tp = fine_osso(k, tp, ta); ta += 0.28 + p.tail * 0.6; });
    part("cosF", hipF, legF[0], true); part("gamF", legF[2], legF[1], true); part("piedeF", p.footF, 0, false);
    part("busto", root, L, false);
    part("cosN", hipN, legN[0], true); part("gamN", legN[2], legN[1], true); part("piedeN", p.footN, p.footNa, false);
    part(p.urlo ? "urlo" : "testa", neck, L + p.nod, false);
    part("remo", p.handN, p.oar, false);
    part("bracN", shN, armN[0], true); part("avN", armN[2], armN[1], true); part("pugN", fine_osso("avN", armN[2], armN[1]), p.oar, true);
    g.restore();
  }

  var SFONDO = null, cam = 0, zoom = 1;
  function sfondo(w, h) {
    function mk(a, b) { var c = document.createElement("canvas"); c.width = a; c.height = b; return c; }
    var far = mk(w, h), x = far.getContext("2d"), gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#2a1f3d"); gr.addColorStop(0.38, "#c0573a"); gr.addColorStop(0.6, "#f1a24c"); gr.addColorStop(0.62, "#f6c46e");
    gr.addColorStop(0.64, "#3e5a4a"); gr.addColorStop(1, "#1f2e27"); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    var sun = [w * 0.62, h * 0.52], sg = x.createRadialGradient(sun[0], sun[1], 0, sun[0], sun[1], h * 0.5);
    sg.addColorStop(0, "rgba(255,236,170,1)"); sg.addColorStop(0.08, "rgba(255,214,130,.9)"); sg.addColorStop(1, "rgba(255,160,80,0)");
    x.fillStyle = sg; x.fillRect(0, 0, w, h);
    function alberi(y0, col, sc, seed) {
      x.fillStyle = col; x.beginPath(); x.moveTo(0, h);
      for (var X = 0; X <= w; X += 6) { var n = Math.sin(X * 0.011 * sc + seed) * 0.5 + Math.sin(X * 0.037 * sc + seed * 2) * 0.3 + Math.sin(X * 0.09 * sc) * 0.12; x.lineTo(X, y0 - (n + 1) * h * 0.045 * sc); }
      x.lineTo(w, h); x.fill();
    }
    alberi(h * 0.6, "#5b3b3f", 1, 1); alberi(h * 0.625, "#3d2c33", 1.4, 4);
    x.fillStyle = "#2c2228"; x.fillRect(w * 0.22, h * 0.47, w * 0.05, h * 0.16);
    x.beginPath(); x.moveTo(w * 0.215, h * 0.47); x.lineTo(w * 0.245, h * 0.42); x.lineTo(w * 0.275, h * 0.47); x.fill();
    gr = x.createLinearGradient(0, h * 0.63, 0, h * 0.78); gr.addColorStop(0, "#d98c4e"); gr.addColorStop(1, "#38534a"); x.fillStyle = gr; x.fillRect(0, h * 0.63, w, h * 0.15);
    gr = x.createLinearGradient(0, h * 0.78, 0, h); gr.addColorStop(0, "#6e5a3e"); gr.addColorStop(1, "#3b2f22"); x.fillStyle = gr; x.fillRect(0, h * 0.78, w, h * 0.22);
    x.fillStyle = "#3f5a2e"; for (var X2 = 0; X2 < w; X2 += 5) x.fillRect(X2, h * 0.775 - (Math.sin(X2 * 0.3) + 1) * 4, 3, 10);
    return { far: far, w: w, h: h };
  }

  function disegna(S, cv) {
    if (!g || g.canvas !== cv) g = cv.getContext("2d");
    DPR = Math.min(2, window.devicePixelRatio || 1);
    var cw = cv.clientWidth || 1280, ch = cv.clientHeight || 720;
    if (cv.width !== Math.round(cw * DPR) || cv.height !== Math.round(ch * DPR)) { cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR); SFONDO = null; }
    W = cw; H = ch;
    if (!SFONDO) SFONDO = sfondo(Math.round(ch * DPR * 2.6), Math.round(ch * DPR));
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    var t = S.tick / 60, mid = (S.f[0].x + S.f[1].x) / 2, spread = Math.abs(S.f[0].x - S.f[1].x);
    cam = lerp(cam, mid, 0.12);
    zoom = lerp(zoom, (S.fase === "ko" && S.lento > 0 ? 1.12 : 1) * clamp(1.15 - spread / 4000, 0.82, 1.1), 0.08);
    var sc = H * 0.52 / 1400 * zoom, gy = H * 0.86, bw = SFONDO.w / DPR, k = H / (SFONDO.h / DPR);
    var off = -((cam * sc * 0.35) % (bw * k)) - bw * k * 0.3;
    for (var i = -1; i < 3; i++) g.drawImage(SFONDO.far, off + i * bw * k, 0, bw * k, H);
    // scossa: dipende dal tempo di gioco, non da numeri casuali, così è identica sui due Mac
    var sx = Math.sin(S.tick * 7.3) * S.scossa * 0.5, sy = Math.cos(S.tick * 5.1) * S.scossa * 0.5;
    g.save(); g.translate(W / 2 - cam * sc + sx, gy + sy); g.scale(sc, sc);
    if (pronto) {
      var ord = S.f[0].s === "hit" ? [1, 0] : [0, 1];
      ord.forEach(function (j) { disegna_combattente(S.f[j], t, j === 1); });
    }
    S.lampi.forEach(function (s) {
      var u = s.t / 18;
      if (s.polvere) { g.fillStyle = "rgba(190,160,120," + (0.5 * (1 - u)) + ")"; [-1, 1].forEach(function (q) { g.beginPath(); g.ellipse(s.x + q * (60 + u * 160), s.y, 60 * (1 - u * 0.5), 26, 0, 0, 7); g.fill(); }); return; }
      var col = s.parato ? "160,210,255" : "255,220,140", R = s.parato ? 140 : 200 + s.forza * 12;
      g.save(); g.translate(s.x, s.y); g.globalCompositeOperation = "lighter";
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, R * (0.4 + u)); gr.addColorStop(0, "rgba(255,255,255," + (1 - u) + ")");
      gr.addColorStop(0.3, "rgba(" + col + "," + 0.8 * (1 - u) + ")"); gr.addColorStop(1, "rgba(" + col + ",0)");
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * (0.4 + u), 0, 7); g.fill();
      g.strokeStyle = "rgba(" + col + "," + (1 - u) + ")"; g.lineCap = "round";
      var r = s.seme;
      for (var q = 0; q < 12; q++) {
        r = rng(r); var a = q / 12 * 6.283 + (r % 100) / 250, l = 0.6 + ((r >>> 8) % 100) / 125;
        g.lineWidth = 16 * (1 - u); g.beginPath(); g.moveTo(Math.cos(a) * R * 0.3 * (1 + u), Math.sin(a) * R * 0.3 * (1 + u));
        g.lineTo(Math.cos(a) * R * l * (0.6 + u), Math.sin(a) * R * l * (0.6 + u)); g.stroke();
      }
      g.restore();
    });
    g.restore();
    hud(S);
  }
  function hud(S) {
    var bw = Math.min(W * 0.38, 460), y = 22, h = 20;
    function barra(x, f, destra) {
      g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(x - 3, y - 3, bw + 6, h + 6); g.fillStyle = "#5b1712"; g.fillRect(x, y, bw, h);
      var w = bw * f.hp / 100, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#ffd36b"); gr.addColorStop(1, "#d85a30");
      g.fillStyle = gr; g.fillRect(destra ? x + bw - w : x, y, w, h);
      g.fillStyle = "#fff"; g.font = "800 15px -apple-system, Arial"; g.textAlign = destra ? "right" : "left";
      g.fillText(f.nome.toUpperCase(), destra ? x + bw : x, y + h + 18);
      for (var v = 0; v < 2; v++) { g.fillStyle = v < f.vinti ? "#ffd36b" : "rgba(255,255,255,.25)"; g.beginPath(); g.arc(destra ? x + bw - 8 - v * 18 : x + 8 + v * 18, y + h + 32, 6, 0, 7); g.fill(); }
    }
    barra(18, S.f[0], false); barra(W - 18 - bw, S.f[1], true);
    g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "900 30px -apple-system, Arial"; g.fillText(String(Math.ceil(S.timer / 60)), W / 2, 44);
    var scritta = "";
    if (S.fase === "intro") scritta = S.fase_t < 70 ? "ROUND " + S.round : "COMBATTI!";
    else if (S.fase === "ko") scritta = S.esiti.length && S.esiti[S.esiti.length - 1].come === "tempo" ? "TEMPO!" : "K.O.";
    if (S.fine) scritta = S.fine.vincitore ? "VINCE " + S.f[S.fine.vincitore - 1].nome.toUpperCase() : "PAREGGIO";
    if (scritta) {
      g.save(); g.translate(W / 2, H * 0.4); g.font = "900 " + Math.min(W * 0.1, 100) + "px -apple-system, Arial"; g.textBaseline = "middle";
      g.lineWidth = 10; g.strokeStyle = "#1b0f0a"; g.strokeText(scritta, 0, 0);
      var gr = g.createLinearGradient(0, -50, 0, 50); gr.addColorStop(0, "#fff3c4"); gr.addColorStop(0.5, "#ffb347"); gr.addColorStop(1, "#d85a30");
      g.fillStyle = gr; g.fillText(scritta, 0, 0); g.restore();
    }
  }

  // ================================================================ interfaccia pubblica
  window.NFC = {
    BIT: B,
    crea: function (o) {
      o = o || {};
      if (!pronto && !Object.keys(IMG).length) carica_immagini(null);
      var S = nuovo(o);
      return {
        passo: function (c1, c2) { passo(S, c1, c2); },
        disegna: function (cv) { disegna(S, cv); },
        stato: function () { return JSON.parse(JSON.stringify(S)); },
        carica: function (s) { S = JSON.parse(JSON.stringify(s)); },
        finita: function () { return S.fine; }
      };
    },
    personaggi: [{ id: "01-nane", nome: "Nane del Sile" }],
    scene: [{ id: "01-restera", nome: "Restera del Sile" }]
  };
})();
