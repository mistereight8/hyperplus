(function () {
// ===================== CANTIERE — gioco completo =====================
// Livelli: 1 Permesso di costruire (boss tecnico comunale), 2 Strutture (capo cantiere),
// 3 Finiture (committente → agibilità). Segreti: "As built" (porta in alto nel livello 1)
// e "Impianto fognario" (tombino nascosto dentro l'archivio).

const CFG = window.CANTIERE_CONFIG || {};
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const LW = 640, LH = 360, T = 20, SC = 2, GROUND = 16 * T;
const LV = window.CANTIERE_LEVELS;
const BLUE = '#1b4a87', DEEP = 'rgba(22,63,119,.92)', WHITE = 'rgba(255,255,255,.92)', RED = '#d85a30',
      YEL = '#fac733', BROWN = '#784f29', FAINT = 'rgba(255,255,255,.28)', PINK = '#f4a6b8';
const LOGO = new Image(); if (window.CANTIERE_LOGO) LOGO.src = window.CANTIERE_LOGO;

const LEVELS = {
  l1: { map: LV.l1, title: 'LIVELLO 1 · PERMESSO DI COSTRUIRE', boss: 'tecnico', goal: 'PERMESSO DI COSTRUIRE', clear: 'PERMESSO DI COSTRUIRE RILASCIATO',
        check: [67, 124, 162], arena: 182, rain: ['poop'], music: 'site', bg: BLUE, decor: 'l1', next: 'l2' },
  l2: { map: LV.l2, title: 'LIVELLO 2 · STRUTTURE', boss: 'capo', goal: 'COLLAUDO STATICO', clear: 'STRUTTURE COLLAUDATE',
        check: [18, 64, 114, 137], arena: 151, rain: ['poop', 'brick'], music: 'struct', bg: '#1a4680', decor: 'l2', next: 'l3' },
  l3: { map: LV.l3, title: 'LIVELLO 3 · FINITURE', boss: 'committente', goal: 'AGIBILITÀ', clear: 'AGIBILITÀ RILASCIATA',
        check: [25, 50, 83, 115, 141], arena: 151, rain: [], music: 'finish', bg: '#1d4f8c', decor: 'l3', next: null },
  archivio: { map: LV.archivio, title: 'LIVELLO SEGRETO · AS BUILT', boss: null, goal: 'AS BUILT CONSEGNATO', clear: 'AS BUILT CONSEGNATO',
        check: [40, 80], arena: null, rain: ['binder'], music: 'archive', bg: '#14365f', decor: 'archivio', next: 'l2', secret: true },
  fogna: { map: LV.fogna, title: 'SEGRETO SEGRETO · IMPIANTO FOGNARIO', boss: null, goal: 'USCITA', clear: 'USCITI DAL COLLETTORE',
        check: [34, 74], arena: null, rain: ['drip'], music: 'sewer', bg: '#123c3b', decor: 'fogna', next: 'l3', secret: true }
};

const BOSSES = {
  tecnico: { name: 'TECNICO COMUNALE', hp: 3, w: 30, h: 50, speed: 1, proj: 'paper', cd: 110,
             hit: ['"Mancano due tavole!"', '"Integrazione documentale!"'], win: 'PRATICA APPROVATA: VAI A RITIRARE IL PERMESSO!', intro: 'SOPRALLUOGO DEL TECNICO COMUNALE!' },
  capo: { name: 'CAPO CANTIERE', hp: 4, w: 34, h: 54, speed: 1.15, proj: 'brick', cd: 95,
          hit: ['"Ma chi ha fatto questo getto?"', '"Qui ci vuole un\'altra staffa!"', '"Lo dico al geometra!"'], win: 'STRUTTURE COLLAUDATE!', intro: 'ARRIVA IL CAPO CANTIERE: "FORZA RAGAZZI!"' },
  committente: { name: 'COMMITTENTE', hp: 5, w: 30, h: 52, speed: 1.1, proj: 'variant', cd: 85,
                 hit: ['"E se facessimo un piano in più?"', '"Il bagno lo voglio di là!"', '"Pago a novanta giorni!"', '"Non si potrebbe cambiare il colore?"'],
                 win: '"VA BENE, FIRMO." AGIBILITÀ IN ARRIVO!', intro: 'IL COMMITTENTE VUOLE L\'AGIBILITÀ ENTRO STASERA!' }
};

// ---------------- audio: effetti e musica originale 8-bit ----------------
let ac = null;
function unlockAudio() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
function tone(f, t, d, type, v) {
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) {}
}
function beep(f, d, type) { if (ac) tone(f, ac.currentTime, d, type || 'square', .06); }
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
const THEMES = {
  site:    { step: .15, lead: [72,0,76,79,77,76,74,0,72,74,76,72,69,0,67,0,72,0,76,79,81,79,77,76,74,76,74,72,74,0,0,0], bass: [48,55,53,55,48,55,50,43,48,55,53,55,45,52,43,50] },
  struct:  { step: .14, lead: [74,74,0,78,81,0,78,74,76,0,79,76,74,0,71,0,74,74,0,78,81,0,83,81,79,78,76,74,73,0,0,0], bass: [50,57,50,57,55,62,55,57,50,57,50,57,55,57,45,57] },
  finish:  { step: .16, lead: [76,0,79,84,83,79,81,0,79,77,76,0,74,76,77,0,76,0,79,84,86,84,83,81,79,81,79,77,76,0,0,0], bass: [48,52,53,55,48,52,50,55,48,52,53,55,53,55,48,48] },
  archive: { step: .22, lead: [69,0,72,0,71,0,67,0,69,0,72,0,76,0,74,0], bass: [45,45,43,43,41,41,40,40] },
  sewer:   { step: .2, lead: [62,0,65,0,64,62,0,0,60,0,62,0,57,0,0,0], bass: [38,38,41,41,36,36,33,33] },
  boss:    { step: .12, lead: [69,72,76,72,74,72,71,68,69,72,76,79,77,76,74,71], bass: [45,52,50,52,45,52,44,52] },
  end:     { step: .14, lead: [72,76,79,84,79,76,72,0,74,77,81,86,81,77,74,0,76,79,83,88,83,79,76,0,84,0,84,0,84,0,0,0], bass: [48,55,50,57,52,59,48,48] }
};
const music = { on: true, theme: null, i: 0, next: 0, timer: null };
try { const m = localStorage.getItem('cantiereMusic'); if (m !== null) music.on = m === '1'; } catch (e) {}
function musicTick() {
  if (!ac || !music.theme) return;
  const th = THEMES[music.theme];
  while (music.next < ac.currentTime + .2) {
    const n = th.lead[music.i % th.lead.length];
    if (n) tone(hz(n), music.next, th.step * .9, 'square', .025);
    if (music.i % 2 === 0) tone(hz(th.bass[(music.i / 2 | 0) % th.bass.length]), music.next, th.step * 1.8, 'triangle', .05);
    music.i++; music.next += th.step;
  }
}
function playMusic(theme) {
  if (!music.on || !ac) { music.theme = null; return; }
  if (music.theme === theme) return;
  music.theme = theme; music.i = 0; music.next = ac.currentTime + .05;
  if (!music.timer) music.timer = setInterval(musicTick, 50);
}
function stopMusic() { music.theme = null; }
function jingle(notes) { if (!ac) return; notes.forEach((n, k) => tone(hz(n), ac.currentTime + k * .13, .22, 'square', .05)); }
function toggleMusic() {
  music.on = !music.on;
  try { localStorage.setItem('cantiereMusic', music.on ? '1' : '0'); } catch (e) {}
  if (!music.on) stopMusic(); else if (phase === 'play') playMusic(bossAct ? 'boss' : level.music);
  else if (phase === 'end') playMusic('end');
}

// ---------------- persone ----------------
// people: [{name, face}] — face è un canvas in stile cianografia (o null → iniziali)
let people = [{ name: 'Direttore', face: null }], selected = 0;
const player = () => people[selected] || people[0];

function blueprintFace(img, crop) {
  const c = document.createElement('canvas'); c.width = c.height = 88;
  const g = c.getContext('2d');
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
  const r = crop || { x: (W - Math.min(W, H)) / 2, y: (H - Math.min(W, H)) / 2, s: Math.min(W, H) };
  g.drawImage(img, r.x, r.y, r.s, r.s, 0, 0, 88, 88);
  try {
    const d = g.getImageData(0, 0, 88, 88), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      let l = (.3 * a[i] + .59 * a[i + 1] + .11 * a[i + 2]) / 255;
      l = Math.max(0, Math.min(1, (l - .5) * 1.7 + .56));
      a[i] = 18 + l * 237; a[i + 1] = 51 + l * 204; a[i + 2] = 102 + l * 153;
    }
    g.putImageData(d, 0, 0);
  } catch (e) {}
  return c;
}
if (CFG.people && CFG.people.length) {
  people = CFG.people.map(p => ({ name: p.name || '?', face: null, src: p.face || null }));
  people.forEach(p => {
    if (!p.src) return;
    const im = new Image();
    im.onload = () => { p.face = blueprintFace(im); p.photo = im; };
    im.src = p.src;
  });
}

// ---------------- stato ----------------
let phase = 'title', levelKey = 'l1', level = LEVELS.l1;
let map = [], mobs = [], projs = [], plats = [];
const keys = new Set(), touch = { l: 0, r: 0, j: 0, f: 0 };
let px = 0, py = 0, vx = 0, vy = 0, onGround = false, ride = null, facing = 1, step = 0, startX = 0, startY = 0, checkX = 0;
let lives = 3, stamps = 0, total = 0, frames = 0, clock = 0, runFrames = 0, inv = 0, camX = 0, bossDef = false, bossAct = false, rainT = 200;
let cause = '', msg = '', msgT = 0, ph = 26, mode = 'normal', form = 0, rot = 0, shotCd = 0, ammo = 0, helmet = false;
let found = {}, runStamps = 0, runTotal = 0, pickerOpen = false, flagX = 0;
const pw = 14, ROT = 420, FRIENDLY = ['laser', 'cotton', 'pencil', 'square', 'eraser'];
let best = 0; try { best = +localStorage.getItem('cantiereBestRun') || 0; } catch (e) {}

const L = () => keys.has('arrowleft') || keys.has('a') || touch.l;
const R = () => keys.has('arrowright') || keys.has('d') || touch.r;
const J = () => keys.has('arrowup') || keys.has(' ') || keys.has('w') || touch.j;
const F = () => keys.has('f') || keys.has('x') || touch.f;

function tile(tx, ty) { return (map[ty] && map[ty][tx]) || ' '; }
const isSolid = c => c === '#' || c === 'g';
function standable(tx, ty) { const c = tile(tx, ty); return isSolid(c) || c === '='; }
function collides(x, y, w, h, feet) {
  const x0 = Math.floor(x / T), x1 = Math.floor((x + w - .01) / T);
  const y0 = Math.max(0, Math.floor(y / T)), y1 = Math.floor((y + h - .01) / T);
  if (y1 < y0) return false;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tx < 0) return true;
    const c = tile(tx, ty);
    if (isSolid(c)) return true;
    if (c === '=' && feet != null && ty * T >= feet - .5) return true;
  }
  return false;
}
const ov = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
const mob = (kind, x, y, w, h, v) => ({ kind, x, y, w, h, vx: v, alive: true, cd: 60, hp: 1, hit: 0, anim: 0, jy: 0, jv: 0, charge: 0 });
function say(s, t) { msg = s; msgT = t || 150; }
const sparkOn = () => ((clock / 80) | 0) % 2 === 0;

// ---------------- livelli ----------------
function loadLevel(key, keepRun) {
  levelKey = key; level = LEVELS[key];
  map = level.map.map(r => r.split(''));
  mobs = []; projs = []; plats = []; total = 0; flagX = 0;
  map.forEach((row, y) => row.forEach((c, x) => {
    const gx = x * T, fy = (y + 1) * T;
    const put = m => { mobs.push(m); row[x] = ' '; };
    if (c === 'P') { startX = gx + 3; startY = fy - 26; row[x] = ' '; }
    else if (c === 'x') put(mob('deadline', gx + 2, fy - 16, 16, 16, -.8));
    else if (c === 'k') put(mob('rat', gx, fy - 10, 20, 10, -1.6));
    else if (c === 'w' || c === 'p') { const m = mob(c === 'w' ? 'worker' : 'painter', gx + 3, fy - 28, 14, 28, 0); m.cd = 90 + x % 60; put(m); }
    else if (c === 'r') { const m = mob('roller', gx, fy - 28, 48, 28, .6); m.minX = gx - 70; m.maxX = gx + 118; put(m); }
    else if (c === 'e') { const m = mob('digger', gx, fy - 36, 56, 36, -.5); m.minX = gx - 70; m.maxX = gx + 126; put(m); }
    else if (c === 'b') { const m = mob('mixer', gx, fy - 36, 64, 36, .55); m.minX = gx - 80; m.maxX = gx + 140; put(m); }
    else if (c === 'B') {
      const b = BOSSES[level.boss], m = mob('boss', gx, fy - b.h, b.w, b.h, -b.speed);
      m.cd = 120; m.hp = b.hp; m.type = level.boss; put(m);
    }
    else if (c === 'M') { plats.push({ x0: gx - 60, y0: y * T, x: gx - 60, y: y * T, w: 80, range: 100, per: 270, t: x * 13, vert: false }); row[x] = ' '; }
    else if (c === 'E') { plats.push({ x0: gx - 20, y0: GROUND, x: gx - 20, y: GROUND, w: 54, range: 140, per: 360, t: 0, vert: true }); row[x] = ' '; }
    else if (c === 'o') total++;
    else if (c === 'F') flagX = x;
  }));
  // ascensori: salgono fino al filo del muro accanto
  for (const p of plats) if (p.vert) {
    let tx = Math.floor(p.x0 / T), top = 15;
    while (tx < map[0].length - 1 && !isSolid(tile(tx, 14))) tx++;   // il muro alla sua destra
    p.x0 = p.x = tx * T - p.w;                                         // l'ascensore è accostato al muro
    while (top > 2 && isSolid(tile(tx, top - 1))) top--;
    p.range = GROUND - (top * T - 10);          // a terra è a filo del pavimento: ci si sale camminando
  }
  if (!keepRun) { lives = 3; }
  stamps = 0; frames = 0; ride = null;
  form = 0; rot = 0; ph = 26; bossDef = false; bossAct = false; checkX = startX; rainT = 200; cause = '';
  const n = player().name.toLowerCase();
  mode = n.indexOf('giorgio') >= 0 ? 'boss' : (n.indexOf('davide') >= 0 || n.indexOf('bistecca') >= 0) ? 'morph' : 'normal';
  respawn();
  say(level.title, 200);
  playMusic(level.music);
}
function respawn() {
  px = checkX; py = startY + (26 - ph); vx = 0; vy = 0; inv = 100; ride = null;
  projs = projs.filter(p => p.rain);
}
var PLAY_BTN = { x: LW / 2 - 90, y: 254, w: 180, h: 30 };

function newRun() {
  found = {}; runFrames = 0; runStamps = 0; runTotal = 0; helmet = false;
  shotCd = 0; ammo = 0;   // ogni partita riparte da matita e senza attesa (punto 20)
  phase = 'play'; loadLevel('l1');
}

// ---------------- ciclo ----------------
function tick() {
  clock++;
  if (phase !== 'play') return;
  frames++; runFrames++;
  if (inv > 0) inv--;
  if (msgT > 0) msgT--;
  movePlats();
  movePlayer(); if (phase !== 'play') return;
  touchTiles(); if (phase !== 'play') return;
  updateMobs(); if (phase !== 'play') return;
  updateProjs(); if (phase !== 'play') return;
  rain();
  if (py > LH + 40) { hurt(levelKey === 'fogna' ? 'Finito nel liquame' : 'Caduto nello scavo'); return; }
  for (const c of level.check) if (px > c * T && checkX < c * T) checkX = c * T;
  if (level.boss && !bossAct && px > (level.arena + 1) * T) {
    bossAct = true; say(BOSSES[level.boss].intro); playMusic('boss');
  }
  camX = Math.max(0, Math.min(px - LW * .4, map[0].length * T - LW));
}

function rain() {
  if (!level.rain.length || (levelKey === 'l1' && px < 40 * T)) return;   // nel bosco non piove niente
  if (--rainT > 0) return;
  rainT = 150 + Math.random() * 110 | 0;
  const kind = level.rain[Math.random() * level.rain.length | 0];
  projs.push({ kind, x: camX + 80 + Math.random() * (LW - 120), y: -10, vx: 0, vy: 0, rot: 0, alive: true, rain: true });
}

function movePlats() {
  for (const p of plats) {
    p.t++;
    const k = (1 - Math.cos(p.t * 2 * Math.PI / p.per)) / 2;
    const nx = p.vert ? p.x0 : p.x0 + k * p.range, ny = p.vert ? p.y0 - k * p.range : p.y0;
    p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
  }
  if (ride) {
    px += ride.dx;
    if (ride.dy < 0 || ride.vert) py = ride.y - ph;
    if (!(px + pw > ride.x && px < ride.x + ride.w)) ride = null;
  }
}

function movePlayer() {
  const acc = onGround ? .5 : .35;
  if (L()) { vx -= acc; facing = -1; }
  if (R()) { vx += acc; facing = 1; }
  if (!L() && !R()) vx *= onGround ? .75 : .95;
  const ms = form === 2 ? 3.4 : form === 4 ? 1.9 : mode === 'boss' ? 3.4 : 2.8;
  vx = Math.max(-ms, Math.min(ms, vx));
  if (Math.abs(vx) < .05) vx = 0;
  let nx = px + vx;
  if (collides(nx, py, pw, ph)) {
    nx = vx > 0 ? Math.floor((nx + pw) / T) * T - pw - .01 : Math.floor(nx / T + 1) * T + .01;
    vx = 0;
  }
  px = Math.max(bossAct ? level.arena * T : 0, Math.min(nx, map[0].length * T - pw - 1));

  if (mode === 'boss' && J()) { vy = Math.max(vy - 1.1, -5.5); ride = null; }
  else if (J() && onGround) { vy = form === 3 ? -12.8 : form === 2 ? -9.6 : form === 4 ? -9 : -10.5; onGround = false; ride = null; beep(520, .06); }
  if (mode !== 'boss' && !J() && vy < -3) vy += .6;
  vy = Math.min(vy + .55, 10);
  const prevBottom = py + ph;
  let ny = py + vy;
  onGround = false;
  if (collides(px, ny, pw, ph, vy > 0 ? py + ph : null)) {
    if (vy > 0) { ny = Math.floor((ny + ph) / T) * T - ph - .01; onGround = true; ride = null; }
    else ny = Math.floor(ny / T + 1) * T + .01;
    vy = 0;
  }
  // piattaforme mobili (pallet della gru, ascensori)
  if (vy >= 0) {
    for (const p of plats) {
      if (px + pw > p.x + 2 && px < p.x + p.w - 2 && prevBottom <= p.y + 2 + Math.max(0, -p.dy) && ny + ph >= p.y - 1) {
        ny = p.y - ph; vy = 0; onGround = true; if (ride !== p) vx *= .3; ride = p; break;
      }
    }
  }
  py = Math.max(-10, ny);
  if (onGround && vx) step += Math.abs(vx) * .12;

  if (shotCd > 0) shotCd--;
  if (F() && shotCd === 0) {
    if (mode === 'boss') { projs.push({ kind: 'laser', x: px + pw / 2 + facing * 8, y: py + 6, vx: facing * 10, vy: 0, rot: 0, alive: true }); shotCd = 8; beep(1200, .05, 'sawtooth'); }
    else if (form === 1) { projs.push({ kind: 'cotton', x: px + pw / 2 + facing * 10, y: py + 10, vx: facing * 5, vy: -.6, rot: 0, alive: true }); shotCd = 16; beep(700, .04, 'triangle'); }
    else if (form === 0) {
      const k = ['pencil', 'square', 'eraser'][ammo++ % 3];
      const sp = k === 'pencil' ? 6.5 : k === 'square' ? 4.5 : 3.8;
      projs.push({ kind: k, x: px + pw / 2 + facing * 8, y: py + 12, vx: facing * sp, vy: k === 'pencil' ? -.3 : k === 'square' ? -1.5 : -4, rot: 0, alive: true });
      shotCd = 18; beep(k === 'pencil' ? 900 : k === 'square' ? 650 : 400, .04, 'triangle');
    }
  }
  if (form === 4 && ++rot >= ROT) gameOver('Bistecca lasciata fuori dal frigo');
}

function levelClear() {
  phase = 'clear'; stopMusic();
  runStamps += stamps; runTotal += total;
  jingle([72, 76, 79, 84, 79, 84]);
  if (!level.next) {
    phase = 'end';
    if (!best || runFrames < best) { best = runFrames; try { localStorage.setItem('cantiereBestRun', best); } catch (e) {} }
    setTimeout(() => { if (phase === 'end') playMusic('end'); }, 900);
  }
}
function gameOver(why) { phase = 'over'; if (why) cause = why; stopMusic(); jingle([67, 64, 60, 55]); }

function enterSecret(key) {
  if (found[key]) return;
  found[key] = true;
  runStamps += stamps; runTotal += total;
  jingle([79, 83, 86, 91]);
  phase = 'warp'; warpTo = key; warpT = 150; stopMusic();
}
let warpTo = null, warpT = 0;

function touchTiles() {
  const pts = [[px + 2, py + 3], [px + pw - 2, py + 3], [px + 2, py + ph - 2], [px + pw - 2, py + ph - 2], [px + pw / 2, py + ph / 2]];
  for (let i = 0; i < pts.length; i++) {
    const cx = pts[i][0], cy = pts[i][1];
    const tx = Math.floor(cx / T), ty = Math.floor(cy / T), c = tile(tx, ty);
    if (c === 'o') { map[ty][tx] = ' '; stamps++; beep(1500, .05, 'triangle'); }
    else if (c === 'C') { map[ty][tx] = ' '; helmet = true; say('CASCHETTO! TI PROTEGGE DA UN COLPO'); jingle([84, 88, 91]); }
    else if (c === 'A') { enterSecret('archivio'); return; }
    else if (c === 'S') { enterSecret('fogna'); return; }
    else if (c === '^') { if (inv === 0) hurt('Chiodo nella scarpa'); return; }
    else if (c === '~') { if (sparkOn() && inv === 0 && cy > ty * T + 12) { hurt('Folgorato da un cavo scoperto'); return; } }
    else if (c === 'W') { if (inv === 0) hurt('Finito nel liquame'); else respawn(); return; }
    else if (c === 'O') { if (inv === 0) hurt('Caduto in un tombino aperto'); else respawn(); return; }
    else if (c === 'R') { if (i >= 2 && i <= 3 && vy >= 0) { if (inv === 0) hurt('Appoggiato a un parapetto rotto'); return; } }
  }
  // traguardo: basta raggiungere la colonna della bandiera (anche volando)
  if ((bossDef || !level.boss) && flagX && px + pw > flagX * T + 2) { levelClear(); return; }
}

function patrol(m) {
  const nx = m.x + m.vx;
  const wall = collides(nx, m.y, m.w, m.h - 1);
  const lead = m.vx > 0 ? nx + m.w : nx;
  const below = Math.floor((m.y + m.h + 2) / T);
  const gap = !standable(Math.floor(lead / T), below) || tile(Math.floor(lead / T), below) === 'W';
  const out = m.minX != null && (nx < m.minX || nx + m.w > m.maxX);
  if (wall || gap || out) m.vx = -m.vx; else m.x = nx;
}

function damageBoss(m) {
  if (m.hit) return;
  const b = BOSSES[m.type];
  m.hp--; m.hit = 60; m.vx = Math.sign(m.vx || -1) * Math.abs(m.vx) * 1.25; beep(220, .2, 'square');
  if (m.hp <= 0) { m.alive = false; bossDef = true; say(b.win, 220); playMusic(level.music); jingle([76, 79, 84]); }
  else say(b.hit[(b.hp - m.hp - 1) % b.hit.length]);
}

function updateMobs() {
  for (const m of mobs) {
    if (!m.alive) continue;
    m.anim++; if (m.hit > 0) m.hit--;
    if (m.kind === 'deadline' || m.kind === 'roller' || m.kind === 'digger' || m.kind === 'mixer' || m.kind === 'rat') patrol(m);
    else if (m.kind === 'worker' || m.kind === 'painter') {
      m.cd--;
      const dx = px - m.x;
      if (m.cd <= 0 && Math.abs(dx) < 320 && Math.abs(py - m.y) < 160) {
        const d = dx > 0 ? 1 : -1;
        projs.push({ kind: m.kind === 'worker' ? 'tool' : 'paint', x: m.x + 7, y: m.y + 4, vx: d * (1.8 + Math.random() * 1.1), vy: -5 - Math.random() * 1.5, rot: 0, alive: true, hue: Math.random() * 360 | 0 });
        m.cd = 100 + Math.random() * 70 | 0;
      }
    } else if (m.kind === 'boss' && bossAct) {
      const b = BOSSES[m.type];
      if (m.type === 'capo') {                       // il capo cantiere carica a testa bassa
        if (m.charge > 0) { m.charge--; if (m.charge === 0) m.vx = Math.sign(m.vx) * b.speed * (1 + (b.hp - m.hp) * .2); }
        else if (m.anim % 260 === 0) { m.charge = 70; m.vx = (px > m.x ? 1 : -1) * 3.6; say('"FORZA RAGAZZI!"', 70); }
      }
      if (m.type === 'committente') {                // il committente salta di gioia (o di rabbia)
        if (m.jv !== 0 || m.jy < 0) { m.jv += .45; m.jy = Math.min(0, m.jy + m.jv); if (m.jy === 0) m.jv = 0; }
        else if (m.anim % 150 === 0) m.jv = -8;
      }
      if (!m.hit) patrol(m);
      if (--m.cd <= 0) {
        const d = px > m.x ? 1 : -1;
        projs.push({ kind: b.proj, x: m.x + m.w / 2, y: m.y + m.jy + 14, vx: d * (2 + Math.random() * 1.2), vy: -2.5 - Math.random() * 2.5, rot: 0, alive: true });
        if (m.type === 'committente' && m.hp <= 2) projs.push({ kind: 'variant', x: m.x + m.w / 2, y: m.y + m.jy + 10, vx: d * 1.4, vy: -5, rot: 0, alive: true });
        m.cd = Math.max(40, b.cd - (b.hp - m.hp) * 18);
      }
    }
    const my = m.y + (m.jy || 0);
    if (!ov(px, py, pw, ph, m.x, my, m.w, m.h)) continue;
    const stomp = vy > 0 && py + ph - vy <= my + 7;
    if (m.kind === 'deadline' || m.kind === 'worker' || m.kind === 'painter' || m.kind === 'rat') {
      if (stomp) { m.alive = false; vy = -7; beep(300, .08); }
      else if (!inv) {
        hurt(m.kind === 'deadline' ? 'Scadenza mancata' : m.kind === 'rat' ? 'Morso da una pantegana' : m.kind === 'painter' ? 'Travolto da un imbianchino' : 'Placcato da un operaio');
        return;
      }
    } else if (m.kind === 'roller' || m.kind === 'digger' || m.kind === 'mixer') {
      if (stomp) { vy = -8.5; beep(240, .06, 'triangle'); }
      else if (!inv) { hurt(m.kind === 'roller' ? 'Spianato dal rullo' : m.kind === 'mixer' ? 'Investito dalla betoniera' : 'Caricato dalla ruspa'); return; }
    } else if (m.kind === 'boss') {
      if (stomp && !m.hit) { vy = -9; damageBoss(m); }
      else if (!inv && !m.hit) { hurt('Respinto dal ' + BOSSES[m.type].name.toLowerCase()); return; }
    }
  }
}

const GRAV = { tool: .3, paper: .12, brick: .35, variant: .1, paint: .3, poop: .18, binder: .22, drip: .25, cotton: .05, pencil: .04, square: .12, eraser: .32, laser: 0 };
const CAUSE = { tool: 'Colpito da una chiave inglese', poop: "Centrato dall'alto", paper: 'Sommerso dai verbali', brick: 'Preso da un mattone',
                variant: 'Sepolto dalle varianti', paint: 'Imbiancato a tradimento', binder: 'Travolto da un faldone', drip: 'Gocciolato dal collettore' };

function updateProjs() {
  for (const p of projs) {
    if (!p.alive) continue;
    p.vy = Math.min(p.vy + GRAV[p.kind], p.kind === 'paper' || p.kind === 'variant' ? 2.2 : p.kind === 'poop' || p.kind === 'drip' ? 4.5 : 8);
    if (p.kind === 'tool' || p.kind === 'brick' || p.kind === 'binder') p.rot += .3;
    else if (p.kind === 'square') p.rot += .35; else if (p.kind === 'eraser') p.rot += .2;
    p.x += p.vx; p.y += p.vy;
    const s = p.rain ? 12 : 10;
    if (collides(p.x - s / 2, p.y - s / 2, s, s, p.rain ? p.y - p.vy : null) || p.y > LH + 20 || p.x < camX - 60 || p.x > camX + LW + 60) p.alive = false;
    if (!p.alive) continue;
    if (FRIENDLY.indexOf(p.kind) >= 0) {
      for (const m of mobs) {
        if (!m.alive || !ov(p.x - s / 2, p.y - s / 2, s, s, m.x, m.y + (m.jy || 0), m.w, m.h)) continue;
        if (m.kind === 'boss') damageBoss(m);
        else if (p.kind === 'laser' || m.kind === 'deadline' || m.kind === 'worker' || m.kind === 'painter' || m.kind === 'rat') { m.alive = false; beep(300, .08); }
        p.alive = false; break;
      }
      continue;
    }
    if (!inv && ov(px, py, pw, ph, p.x - s / 2, p.y - s / 2, s, s)) { p.alive = false; hurt(CAUSE[p.kind]); return; }
  }
  projs = projs.filter(p => p.alive);
}

function hurt(why) {
  const fell = py > LH - 10 || why.indexOf('tombino') >= 0 || why.indexOf('scavo') >= 0 || why.indexOf('liquame') >= 0;
  if (mode === 'boss') { if (fell) respawn(); inv = 30; return; }
  if (helmet && !fell) { helmet = false; inv = 100; say('IL CASCHETTO TI HA SALVATO!'); beep(180, .2, 'triangle'); return; }
  if (mode === 'morph') {
    if (form >= 4) { gameOver(why + ', e la bistecca è finita'); return; }
    form++;
    const nh = form === 2 ? 16 : form === 4 ? 22 : 26;
    py += ph - nh; ph = nh;
    say(['', 'NUTRIA MUSCOLOSA! (F per sparare cotone)', 'CRICETO!', 'CAPRETTA!', 'BISTECCA CON LE GAMBE… sbrigati!'][form]);
    beep(330, .25, 'triangle'); inv = 100;
    if (fell) respawn();
    return;
  }
  lives--; cause = why; beep(110, .3);
  if (lives <= 0) gameOver(); else { say(why.toUpperCase()); respawn(); }
}

// ---------------- disegno: primitive ----------------
function line(pts, w, col) {
  ctx.strokeStyle = col || WHITE; ctx.lineWidth = w || 1.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
}
function text(s, size, x, y, o) {
  o = o || {};
  ctx.font = (o.italic ? 'italic ' : '') + (o.bold ? '600 ' : '400 ') + size + 'px "Helvetica Neue",Helvetica,Arial,sans-serif';
  ctx.fillStyle = o.color || WHITE; ctx.textBaseline = 'top';
  if ('letterSpacing' in ctx) ctx.letterSpacing = (o.kern == null ? 1.2 : o.kern) + 'px';
  ctx.textAlign = o.center ? 'center' : 'left';
  ctx.fillText(s, x, y);
}
const fill = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
function oval(c, x, y, w, h, stroke) {
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
  if (stroke) { ctx.strokeStyle = c; ctx.lineWidth = 1.2; ctx.stroke(); } else { ctx.fillStyle = c; ctx.fill(); }
}
function rectS(c, x, y, w, h, lw) { ctx.strokeStyle = c; ctx.lineWidth = lw || 1.2; ctx.strokeRect(x, y, w, h); }
function vis(x, w) { return x > -(w || 60) && x < LW + 60; }

// ---------------- disegno: sfondi ----------------
function conifer(x, h, col) {
  line([[x, GROUND], [x, GROUND - h * .25]], 1, col);
  line([[x - h * .28, GROUND - h * .25], [x, GROUND - h], [x + h * .28, GROUND - h * .25], [x - h * .28, GROUND - h * .25]], 1, col);
  line([[x - h * .2, GROUND - h * .55], [x + h * .2, GROUND - h * .55]], .8, col);
}
function tree(x) {
  const c = 'rgba(255,255,255,.55)';
  line([[x, GROUND], [x, GROUND - 46]], 1.6, c); line([[x, GROUND - 30], [x + 10, GROUND - 42]], 1.2, c);
  oval(c, x - 18, GROUND - 76, 26, 26, true); oval(c, x - 4, GROUND - 84, 26, 26, true); oval(c, x - 12, GROUND - 60, 28, 22, true);
}
function frameBuilding(x, w, floors, a) {
  const c = 'rgba(255,255,255,' + (a || .2) + ')', fh = 22;
  for (let f = 0; f <= floors; f++) line([[x, GROUND - f * fh], [x + w, GROUND - f * fh]], 1, c);
  for (let cx = 0; cx <= w; cx += 30) line([[x + cx, GROUND], [x + cx, GROUND - floors * fh]], 1, c);
  const top = GROUND - floors * fh;
  for (let cx = 0; cx < w; cx += 15) line([[x + cx, top], [x + cx + 15, top - fh]], .7, c);
  line([[x, top - fh], [x + w, top - fh]], .7, c);
}
function crane(x, h, jib) {
  const c = 'rgba(255,255,255,.32)', top = GROUND - h;
  line([[x - 5, GROUND], [x - 5, top]], 1, c); line([[x + 5, GROUND], [x + 5, top]], 1, c);
  for (let y = GROUND; y > top + 10; y -= 12) line([[x - 5, y], [x + 5, y - 12]], .7, c);
  line([[x - 40, top], [x + jib, top]], 1.2, c); line([[x - 40, top + 6], [x + jib, top + 6]], .8, c);
  for (let k = -40; k < jib; k += 10) line([[x + k, top + 6], [x + k + 5, top]], .6, c);
  line([[x, top - 18], [x + jib * .8, top]], .7, c); line([[x, top - 18], [x - 40, top]], .7, c);
  fill(c, x - 40, top + 6, 14, 10);
  const hx = x + jib * .65, sw = Math.sin(clock * .02 + x) * 3, hy = top + 60 + Math.sin(clock * .013 + x) * 20;
  line([[hx, top + 6], [hx + sw, hy]], .7, c); line([[hx + sw - 4, hy], [hx + sw + 4, hy], [hx + sw, hy + 5]], 1, c);
}
function studio(x) {
  const w = 13 * T, h = 7 * T, y = GROUND - h;
  fill('rgba(255,255,255,.06)', x, y, w, h); rectS(WHITE, x, y, w, h, 1.4);
  fill('rgba(255,255,255,.12)', x, y, w, 26);
  if (LOGO.complete && LOGO.naturalWidth) { const lw = w - 30, lh = lw * LOGO.naturalHeight / LOGO.naturalWidth; ctx.drawImage(LOGO, x + 15, y + 13 - lh / 2, lw, lh); }
  else text('SIGNOROTTO + PARTNERS', 10, x + w / 2, y + 8, { bold: 1, center: 1, kern: 2 });
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
    if (r === 2 && (k === 2 || k === 3)) continue;
    rectS('rgba(255,255,255,.6)', x + 14 + k * 40, y + 38 + r * 30, 26, 18, 1);
  }
  rectS(WHITE, x + w / 2 - 18, GROUND - 46, 36, 46, 1.2); line([[x + w / 2, GROUND - 46], [x + w / 2, GROUND]], .8);
  text('STUDIO', 7, x + w / 2, GROUND - 56, { center: 1, kern: 2 });
  text('"l\'as built è in archivio, in alto"', 7, x + w / 2 + 26, GROUND - 22, { italic: 1, kern: .3, color: 'rgba(255,255,255,.55)' });
}
function barrier(x) {
  const y = GROUND - 16;
  line([[x + 2, GROUND], [x + 4, y]], 1.2); line([[x + 30, GROUND], [x + 28, y]], 1.2);
  for (let k = 0; k < 4; k++) fill(k % 2 ? '#fff' : RED, x + k * 8, y, 8, 6);
}
function signBoard(x, a, b) {
  line([[x, GROUND], [x, GROUND - 70]], 1.4); rectS(WHITE, x - 4, GROUND - 98, 110, 30, 1.2); fill('rgba(255,255,255,.1)', x - 4, GROUND - 98, 110, 30);
  text(a, 10, x + 51, GROUND - 95, { bold: 1, center: 1, kern: 2 });
  text(b, 7, x + 51, GROUND - 81, { center: 1, kern: .5, color: 'rgba(255,255,255,.7)' });
}
function shelfBg(x, a) {
  const c = 'rgba(255,255,255,' + a + ')';
  rectS(c, x, GROUND - 200, 80, 200, 1);
  for (let s = 1; s < 6; s++) {
    line([[x, GROUND - s * 34], [x + 80, GROUND - s * 34]], 1, c);
    for (let b = 0; b < 7; b++) rectS(c, x + 4 + b * 11, GROUND - s * 34 + 6 - (b % 3) * 3 - 34 + 34, 8, 22 + (b % 3) * 3, .7);
  }
}
function pipeBg(x, y, w, a) {
  const c = 'rgba(160,230,200,' + a + ')';
  line([[x, y], [x + w, y]], 6, c); line([[x, y], [x + w, y]], 4, 'rgba(18,60,59,1)');
  for (let k = 0; k < w; k += 60) rectS(c, x + k, y - 5, 6, 10, 1);
}

function drawBackground() {
  const bx = camX * .5, d = level.decor;
  if (d === 'l1') {
    [8, 30, 52, 70, 95, 118, 140, 166, 190, 214, 236].forEach(t => { const x = t - bx; if (vis(x)) conifer(x, 50 + (t * 7 % 3) * 14, 'rgba(255,255,255,.18)'); });
    [[470, 90, 5], [700, 120, 7], [980, 80, 4], [1230, 110, 6], [1500, 95, 8], [1760, 130, 5], [2000, 100, 6]].forEach(f => { const x = f[0] - bx; if (vis(x, f[1])) frameBuilding(x, f[1], f[2]); });
    [[560, 150, 120], [1080, 170, 140], [1600, 160, 110], [2060, 175, 130]].forEach(c => { const x = c[0] - bx; if (vis(x, c[2] + 60)) crane(x, c[1], c[2]); });
    [1, 6, 12, 16, 22].forEach(t => { const x = t * T - camX; if (vis(x)) tree(x); });
    const sx = 26 * T - camX; if (vis(sx, 300)) studio(sx);
    [38.5, 52.2, 92.2, 121, 180.6].forEach(b => { const x = b * T - camX; if (vis(x)) barrier(x); });
    const cx = 40 * T - camX + 10; if (vis(cx, 120)) signBoard(cx, 'CANTIERE', 'vietato ai non addetti');
    const ax = 128 * T - camX;
    if (vis(ax, 100)) { text('archivio ↑', 8, ax, 11 * T + 4, { italic: 1, kern: .5, color: 'rgba(255,255,255,.45)' }); line([[ax + 50, 11 * T], [ax + 95, 7 * T]], .6, 'rgba(255,255,255,.3)'); }
  } else if (d === 'l2') {
    for (let i = 0; i < 12; i++) { const x = i * 190 + 60 - bx; if (vis(x, 150)) frameBuilding(x, 120 + (i % 3) * 20, 6 + (i % 4), .22); }
    for (let i = 0; i < 6; i++) { const x = i * 340 + 200 - bx; if (vis(x, 200)) crane(x, 190 + (i % 2) * 20, 140); }
    [0.5, 35, 61.2, 111.2, 150.6].forEach(b => { const x = b * T - camX; if (vis(x)) barrier(x); });
    const cx = 4 * T - camX; if (vis(cx, 120)) signBoard(cx, 'STRUTTURE', 'getti in corso');
  } else if (d === 'l3') {
    for (let i = 0; i < 14; i++) {
      const x = i * 160 - bx; if (!vis(x, 140)) continue;
      rectS('rgba(255,255,255,.18)', x, GROUND - 230, 140, 230, 1);
      for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) rectS('rgba(255,255,255,.14)', x + 12 + k * 32, GROUND - 220 + r * 36, 20, 24, .8);
    }
    for (let i = 0; i < 20; i++) {                       // lampade di cantiere appese
      const x = i * 9 * T + 40 - camX; if (!vis(x)) continue;
      line([[x, 0], [x, 70]], .6, 'rgba(255,255,255,.3)'); oval('rgba(250,199,51,.85)', x - 4, 70, 8, 8);
    }
    const cx = 4 * T - camX; if (vis(cx, 120)) signBoard(cx, 'FINITURE', 'pavimenti freschi');
  } else if (d === 'archivio') {
    for (let i = 0; i < 18; i++) { const x = i * 110 - bx; if (vis(x, 90)) shelfBg(x, .16); }
    const cx = 4 * T - camX; if (vis(cx, 120)) signBoard(cx, 'ARCHIVIO', 'as built 1998–2026');
    const hx = 52 * T - camX;
    if (vis(hx, 120)) {                                   // indizio: la tavola dell'impianto fognario appesa
      rectS(WHITE, hx, 120, 70, 50, 1); fill('rgba(255,255,255,.08)', hx, 120, 70, 50);
      text('TAV. 12', 6, hx + 4, 124, { kern: .5 }); text('imp. fognario', 6, hx + 4, 132, { italic: 1, kern: .3 });
      line([[hx + 8, 160], [hx + 30, 150], [hx + 50, 158], [hx + 64, 148]], 1, 'rgba(150,220,120,.8)');
      text('↓ ispezione', 7, hx + 10, 176, { italic: 1, kern: .3, color: 'rgba(150,220,120,.9)' });
    }
  } else if (d === 'fogna') {
    for (let i = 0; i < 16; i++) {
      const x = i * 140 - bx; if (!vis(x, 140)) continue;
      ctx.strokeStyle = 'rgba(160,230,200,.16)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + 70, GROUND, 70, Math.PI, 0); ctx.stroke();
      for (let r = 0; r < 4; r++) rectS('rgba(160,230,200,.08)', x + 10 + r * 30, GROUND - 160, 24, 12, .8);
    }
    for (let i = 0; i < 8; i++) { const x = i * 300 - bx; if (vis(x, 300)) pipeBg(x, 60 + (i % 3) * 30, 260, .25); }
    const cx = 4 * T - camX; if (vis(cx, 120)) signBoard(cx, 'COLLETTORE', 'non toccare niente');
  }
}

function grid() {
  ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = .5; ctx.beginPath();
  for (let x = -(camX % T); x < LW; x += T) { ctx.moveTo(x, 0); ctx.lineTo(x, LH); }
  for (let y = 0; y < LH; y += T) { ctx.moveTo(0, y); ctx.lineTo(LW, y); }
  ctx.stroke();
}

function drawTiles() {
  const c0 = Math.max(0, (camX / T | 0) - 1), c1 = ((camX + LW) / T | 0) + 1;
  for (let y = 0; y < map.length; y++) {
    const row = map[y];
    for (let x = c0; x <= c1 && x < row.length; x++) {
      const rx = x * T - camX, ry = y * T, c = row[x];
      if (c === ' ') continue;
      if (c === '#') {
        fill('rgba(255,255,255,.10)', rx, ry, T, T);
        const h = 'rgba(255,255,255,.3)';
        line([[rx, ry + T], [rx + T, ry]], .6, h); line([[rx, ry + T / 2], [rx + T / 2, ry]], .6, h); line([[rx + T / 2, ry + T], [rx + T, ry + T / 2]], .6, h);
        if (!isSolid(tile(x, y - 1))) line([[rx, ry], [rx + T, ry]], 1.2);
      } else if (c === 'g') {
        fill('rgba(255,255,255,.08)', rx, ry, T, T);
        if (!isSolid(tile(x, y - 1))) {
          line([[rx, ry], [rx + T, ry]], 1.2);
          for (let k = 2; k < T; k += 5) line([[rx + k, ry], [rx + k + 1.5, ry - 4]], .8, 'rgba(255,255,255,.6)');
        } else for (let k = 4; k < T; k += 8) oval('rgba(255,255,255,.2)', rx + k, ry + 8, 2, 2);
      } else if (c === '=') {
        rectS(WHITE, rx, ry + .5, T, 7, 1); line([[rx, ry + 4], [rx + T, ry + 4]], .6);
      } else if (c === 'o') {
        rectS(WHITE, rx + 4, ry + 4, 12, 12); rectS(WHITE, rx + 7.5, ry + 7.5, 5, 5, 1);
      } else if (c === 'C') {
        fill('rgba(250,199,51,.25)', rx + 2, ry + 4, 16, 16); rectS(YEL, rx + 2, ry + 4, 16, 16, 1.4);
        line([[rx + 2, ry + 4], [rx + 18, ry + 20]], .8, YEL); line([[rx + 18, ry + 4], [rx + 2, ry + 20]], .8, YEL);
        for (let k = 0; k < 3; k++) {
          const a = clock * .08 + k * 2.1, sx = rx + 10 + Math.cos(a) * 13, sy = ry + 10 + Math.sin(a) * 11, s = 2 + Math.sin(clock * .2 + k) * 1.5;
          line([[sx - s, sy], [sx + s, sy]], 1, '#fff'); line([[sx, sy - s], [sx, sy + s]], 1, '#fff');
        }
      } else if (c === 'A') {
        if (ctx.setLineDash) ctx.setLineDash([2, 2]); rectS('rgba(255,255,255,.3)', rx + 4, ry + 2, 12, 18, 1); if (ctx.setLineDash) ctx.setLineDash([]);
        text('AB', 5, rx + 10, ry + 8, { center: 1, kern: .2, color: 'rgba(255,255,255,.35)' });
      } else if (c === '^') {
        for (let i = 0; i < 3; i++) { const bx = rx + i * 6.66; line([[bx, ry + T], [bx + 3.33, ry + 8], [bx + 6.66, ry + T]], 1.2, RED); }
      } else if (c === '~') {
        const on = sparkOn();
        line([[rx, ry + T - 2], [rx + 5, ry + T - 6], [rx + 10, ry + T - 2], [rx + 15, ry + T - 6], [rx + T, ry + T - 2]], 1.4, on ? YEL : 'rgba(255,255,255,.5)');
        if (on) for (let k = 0; k < 2; k++) {
          const sx = rx + 4 + ((clock * 3 + k * 9) % 12), sy = ry + T - 8;
          line([[sx, sy], [sx + 3, sy - 5], [sx + 1, sy - 6], [sx + 4, sy - 11]], 1, '#fff');
        }
      } else if (c === 'W') {
        fill('rgba(90,140,60,.55)', rx, ry, T, T);
        if (!(tile(x, y - 1) === 'W')) line([[rx, ry + 3 + Math.sin(clock * .1 + x) * 1.5], [rx + T / 2, ry + 1 + Math.sin(clock * .1 + x + 1) * 1.5], [rx + T, ry + 3 + Math.sin(clock * .1 + x + 2) * 1.5]], 1.2, 'rgba(170,230,130,.9)');
      } else if (c === 'O' || c === 'S') {
        oval('rgba(0,0,0,.55)', rx + 2, ry - 3, 16, 7); line([[rx + 1, ry], [rx + T - 1, ry]], .8, RED); oval(WHITE, rx + T - 4, ry - 6, 12, 5, true);
        if (c === 'S') for (let k = 0; k < 3; k++) {
          const t = (clock * .5 + k * 12) % 36;
          line([[rx + 6 + k * 4, ry - 2 - t], [rx + 8 + k * 4, ry - 6 - t], [rx + 6 + k * 4, ry - 10 - t]], 1, 'rgba(150,220,120,' + (.6 - t / 60) + ')');
        }
      } else if (c === 'R') {
        line([[rx + 4, ry + T], [rx + 7, ry + 2]], 1.4, RED); line([[rx + 7, ry + 4], [rx + 13, ry + 8]], 1.4, RED); line([[rx + 15, ry + 11], [rx + T, ry + 16]], 1.4, RED);
      } else if (c === 'F') {
        const open = bossDef || !level.boss, gw = Math.max(110, level.goal.length * 7 + 14);
        line([[rx + 4, ry + T], [rx + 4, ry + T - 90]], 1.5, open ? WHITE : FAINT);
        if (open) { fill(WHITE, rx + 5, ry + T - 90, gw, 22); text(level.goal, 8, rx + 11, ry + T - 83, { bold: 1, color: BLUE, kern: 1 }); }
        else { rectS(FAINT, rx + 5, ry + T - 90, gw, 22, 1); text('IN ISTRUTTORIA', 8, rx + 11, ry + T - 83, { color: 'rgba(255,255,255,.4)', kern: 1 }); }
      }
    }
  }
}

function drawPlats() {
  for (const p of plats) {
    const x = p.x - camX; if (!vis(x, p.w)) continue;
    if (p.vert) {
      rectS(YEL, x, p.y, p.w, 8, 1.4); line([[x, p.y + 4], [x + p.w, p.y + 4]], .7, YEL);
      line([[x + 2, p.y], [x + 2, p.y - 30]], 1, YEL); line([[x + p.w - 2, p.y], [x + p.w - 2, p.y - 30]], 1, YEL); line([[x + 2, p.y - 30], [x + p.w - 2, p.y - 30]], 1, YEL);
      line([[x + p.w / 2, p.y - 30], [x + p.w / 2, 0]], .6, 'rgba(255,255,255,.4)');
    } else {
      rectS(WHITE, x, p.y, p.w, 8, 1.3); for (let k = 6; k < p.w; k += 12) line([[x + k, p.y], [x + k, p.y + 8]], .6);
      line([[x + 4, p.y], [x + p.w / 2, p.y - 40]], .7, 'rgba(255,255,255,.6)'); line([[x + p.w - 4, p.y], [x + p.w / 2, p.y - 40]], .7, 'rgba(255,255,255,.6)');
      line([[x + p.w / 2, p.y - 40], [x + p.w / 2, 0]], .7, 'rgba(255,255,255,.5)');
    }
  }
}

function drawWorld() {
  fill(level.bg, 0, 0, LW, LH);
  grid(); drawBackground(); drawTiles(); drawPlats();
  mobs.forEach(m => { if (m.alive) drawMob(m); });
  projs.forEach(drawProj);
  if (!(inv > 0 && (inv / 6 | 0) % 2 === 0)) drawPlayer(px - camX, py);
  if (msgT > 0) {
    fill('rgba(13,42,78,.75)', 0, 38, LW, 24);
    text(msg, msg.length > 44 ? 10 : 12, LW / 2, 44, { bold: 1, center: 1, kern: 1.2 });
  }
}

// ---------------- disegno: personaggi ----------------
function stick(x, y, h, col, armUp) {
  const neck = y + h * .36, hip = y + h * .7;
  line([[x, neck], [x, hip]], 1.6, col);
  line([[x, neck + 3], [x - 5, neck + 9]], 1.6, col);
  line([[x, neck + 3], armUp ? [x + 6, neck - 5] : [x + 5, neck + 9]], 1.6, col);
  line([[x, hip], [x - 1, y + h]], 1.6, col); line([[x, hip], [x + 1, y + h]], 1.6, col);
}

function drawBoss(m, x, y) {
  const w = m.w, h = m.h, mx = x + w / 2, c = m.hit && (m.hit / 5 | 0) % 2 === 0 ? RED : WHITE, d = m.vx > 0 ? 1 : -1, s = Math.sin(m.anim * .2) * 3;
  if (m.type === 'tecnico') {
    oval(c, mx - 8, y, 16, 16, true);
    line([[mx - 6, y + 6], [mx - 2, y + 6]], 1, c); line([[mx + 2, y + 6], [mx + 6, y + 6]], 1, c);
    rectS(c, mx - 9, y + 17, 18, 18, 1.5);
    line([[mx, y + 17], [mx - 2, y + 28], [mx, y + 31], [mx + 2, y + 28], [mx, y + 17]], 1, RED);
    const bx = mx + (d > 0 ? 10 : -22);
    rectS(c, bx, y + 18, 12, 15, 1); line([[bx + 3, y + 23], [bx + 9, y + 23]], .8, c); line([[bx + 3, y + 27], [bx + 9, y + 27]], .8, c);
    line([[mx - 4, y + 35], [mx - 5 + s, y + h]], 1.8, c); line([[mx + 4, y + 35], [mx + 5 - s, y + h]], 1.8, c);
  } else if (m.type === 'capo') {
    // casco bianco con banda rossa, pancione, megafono
    oval(c, mx - 9, y + 6, 18, 16, true);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(mx, y + 8, 11, 8, 0, Math.PI, 0); ctx.fill();
    fill(RED, mx - 11, y + 6, 22, 2); fill('#fff', mx - 13, y + 7, 26, 2);
    line([[mx - 5, y + 18], [mx + 5, y + 18]], 1, c);
    oval(c, mx - 15, y + 22, 30, 22, true);
    const hx = mx + 14 * d;
    line([[mx + 8 * d, y + 28], [hx, y + 24]], 1.6, c);
    line([[hx, y + 20], [hx + 10 * d, y + 15], [hx + 10 * d, y + 33], [hx, y + 28], [hx, y + 20]], 1.4, m.charge ? RED : c);
    line([[mx - 6, y + 44], [mx - 7 + s, y + h]], 2, c); line([[mx + 6, y + 44], [mx + 7 - s, y + h]], 2, c);
  } else {
    // committente: abito, cravatta, occhiali scuri, valigetta con €
    oval(c, mx - 8, y, 16, 16, true);
    fill('#0d1f3a', mx - 7, y + 5, 14, 4);
    rectS(c, mx - 10, y + 17, 20, 20, 1.5);
    line([[mx - 10, y + 17], [mx, y + 26], [mx + 10, y + 17]], 1, c);
    line([[mx, y + 18], [mx - 2, y + 30], [mx, y + 33], [mx + 2, y + 30], [mx, y + 18]], 1, YEL);
    const bx = mx + (d > 0 ? 11 : -25);
    rectS(c, bx, y + 26, 14, 11, 1.2); text('€', 8, bx + 7, y + 27, { bold: 1, center: 1, color: YEL, kern: 0 });
    line([[mx - 4, y + 37], [mx - 5 + s, y + h]], 1.8, c); line([[mx + 4, y + 37], [mx + 5 - s, y + h]], 1.8, c);
  }
  if (bossAct) {
    const b = BOSSES[m.type];
    for (let i = 0; i < b.hp; i++) fill(i < m.hp ? RED : 'rgba(255,255,255,.25)', mx - b.hp * 4.5 + i * 9, y - 10, 7, 4);
  }
}

function drawMob(m) {
  const x = m.x - camX, y = m.y + (m.jy || 0), w = m.w, h = m.h, mx = x + w / 2;
  if (!vis(x, 80)) return;
  if (m.kind === 'deadline') {
    oval(RED, x, y, 16, 16); line([[x + 8, y + 8], [x + 8, y + 3]]); line([[x + 8, y + 8], [x + 8 + (m.vx > 0 ? 5 : -5), y + 8]]);
  } else if (m.kind === 'rat') {
    const d = m.vx > 0 ? 1 : -1;
    oval('#9aa7b0', x + 2, y + 1, 16, 9); oval('#9aa7b0', mx + 7 * d - 3, y, 7, 6);
    line([[mx - 8 * d, y + 6], [mx - 16 * d, y + 3 + Math.sin(m.anim * .4) * 2]], 1, '#c9a3a3');
    fill('#000', mx + 8 * d, y + 2, 1.5, 1.5);
  } else if (m.kind === 'worker' || m.kind === 'painter') {
    const hat = m.kind === 'worker' ? YEL : '#fff';
    oval(hat, mx - 6, y, 12, 8); fill(hat, mx - 8, y + 6, 16, 2); oval(WHITE, mx - 4, y + 7, 8, 8, true);
    stick(mx, y + 4, h - 4, WHITE, m.cd < 20);
    if (m.kind === 'painter') { line([[mx + 5, y + 14], [mx + 9, y + 4]], 1.4, WHITE); fill('hsl(' + (m.anim * 2 % 360) + ',70%,60%)', mx + 7, y + 1, 5, 4); }
  } else if (m.kind === 'roller') {
    rectS(WHITE, x + 14, y + 4, 32, 14, 1.3);
    line([[x + 30, y + 4], [x + 30, y - 6], [x + 42, y - 6], [x + 42, y + 4]]);
    oval(RED, x, y + 6, 22, 22); oval(WHITE, x + 34, y + 16, 12, 12, true);
    const a = m.anim * .1 * (m.vx > 0 ? 1 : -1);
    line([[x + 11 + Math.cos(a) * 9, y + 17 + Math.sin(a) * 9], [x + 11 - Math.cos(a) * 9, y + 17 - Math.sin(a) * 9]]);
  } else if (m.kind === 'digger') {
    const d = m.vx > 0 ? 1 : -1, sw = Math.sin(m.anim * .06) * 6;
    rectS(WHITE, mx - 12, y + 6, 24, 18, 1.3);
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x + 6, y + h - 10, w - 12, 10, 5); else ctx.rect(x + 6, y + h - 10, w - 12, 10);
    ctx.strokeStyle = WHITE; ctx.lineWidth = 1.3; ctx.stroke();
    const bk = [mx + 34 * d, y + 18 + sw];
    line([[mx + 12 * d, y + 10], [mx + 26 * d, y - 4 + sw], bk], 2, RED); line([bk, [bk[0] + 6 * d, bk[1] + 2], [bk[0] + 2 * d, bk[1] + 8]], 2, RED);
  } else if (m.kind === 'mixer') {
    // betoniera: cabina, tamburo che gira, ruote
    const d = m.vx > 0 ? 1 : -1, cab = d > 0 ? x + w - 18 : x;
    rectS(WHITE, cab, y + 8, 18, 18, 1.3); rectS(WHITE, cab + 3, y + 11, 12, 7, .8);
    ctx.save(); ctx.translate(d > 0 ? x + 22 : x + w - 22, y + 14); ctx.rotate(-.15 * d);
    oval(RED, -20, -11, 40, 22); line([[-14, -6 + Math.sin(m.anim * .15) * 4], [14, 6 - Math.sin(m.anim * .15) * 4]], 1.2, '#fff');
    ctx.restore();
    line([[x + 2, y + 27], [x + w - 2, y + 27]], 1.3);
    oval(WHITE, x + 6, y + 26, 10, 10, true); oval(WHITE, x + w / 2 - 5, y + 26, 10, 10, true); oval(WHITE, x + w - 16, y + 26, 10, 10, true);
  } else if (m.kind === 'boss') drawBoss(m, x, y);
}

function drawProj(p) {
  const x = p.x - camX, y = p.y;
  const spin = (draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); draw(); ctx.restore(); };
  switch (p.kind) {
    case 'tool': { const dx = Math.cos(p.rot) * 6, dy = Math.sin(p.rot) * 6; line([[x - dx, y - dy], [x + dx, y + dy]], 2.2); oval(WHITE, x + dx - 2.5, y + dy - 2.5, 5, 5, true); break; }
    case 'poop': oval(BROWN, x - 6, y, 12, 5); oval(BROWN, x - 4.5, y - 3.5, 9, 5); oval(BROWN, x - 3, y - 6.5, 6, 4.5); oval(BROWN, x - 1, y - 9, 2.5, 3.5); break;
    case 'paper': fill(WHITE, x - 5, y - 6, 10, 12); line([[x - 3, y - 2], [x + 3, y - 2]], .7, BLUE); line([[x - 3, y + 1], [x + 3, y + 1]], .7, BLUE); oval(RED, x + 1, y + 1, 4, 4, true); break;
    case 'variant': fill('#fff', x - 6, y - 7, 12, 14); text('V', 8, x, y - 5, { bold: 1, center: 1, color: RED, kern: 0 }); break;
    case 'brick': spin(() => { fill('#c9653d', -7, -4, 14, 8); line([[-7, 0], [7, 0]], .6, '#fff'); line([[0, -4], [0, 0]], .6, '#fff'); }); break;
    case 'binder': spin(() => { fill('#2f4f7a', -5, -8, 10, 16); rectS('#fff', -5, -8, 10, 16, 1); oval('#fff', -2, -1, 4, 4, true); }); break;
    case 'drip': oval('rgba(150,220,120,.95)', x - 3, y - 4, 6, 8); break;
    case 'paint': oval('hsl(' + (p.hue || 0) + ',75%,60%)', x - 5, y - 4, 10, 8); break;
    case 'laser': line([[x - p.vx * 3, y - 1.5], [x, y - 1.5]], 2, RED); line([[x - p.vx * 3, y + 1.5], [x, y + 1.5]], 2, RED); break;
    case 'cotton': oval('#fff', x - 5, y - 4, 7, 7); oval('#fff', x - 1, y - 5, 6, 6); oval('#fff', x - 3, y - 1, 7, 6); break;
    case 'pencil': {
      const d = p.vx > 0 ? 1 : -1;
      line([[x - 7 * d, y], [x + 3 * d, y]], 3, YEL); line([[x - 9 * d, y], [x - 7 * d, y]], 3, PINK);
      line([[x + 3 * d, y - 1.5], [x + 8 * d, y], [x + 3 * d, y + 1.5]], 1.2, '#e9d2a8'); line([[x + 7 * d, y], [x + 8 * d, y]], 1.5, '#333'); break;
    }
    case 'square': { const r = (a, l) => [x + Math.cos(p.rot + a) * l, y + Math.sin(p.rot + a) * l]; line([r(0, 8), r(Math.PI * .5, 8), r(Math.PI * 1.25, 8), r(0, 8)], 1.4); break; }
    case 'eraser': spin(() => { ctx.fillStyle = PINK; ctx.fillRect(-5, -3, 10, 6); ctx.fillStyle = '#3b6fb6'; ctx.fillRect(-1, -3, 4, 6); }); break;
  }
}

function headOf(pers, x, y, s) {
  if (pers && pers.face) { ctx.drawImage(pers.face, x, y, s, s); rectS(WHITE, x + .5, y + .5, s - 1, s - 1, 1); }
  else {
    fill(WHITE, x, y, s, s);
    const name = pers ? pers.name : '?';
    const w = name.trim().split(/[^A-Za-zÀ-ÿ0-9]+/).filter(Boolean);
    const ini = (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toUpperCase();
    text(ini, s * .45, x + s / 2, y + s * .27, { bold: 1, color: BLUE, center: 1, kern: 0 });
  }
}
const head = (x, y, s) => headOf(player(), x, y, s);
function hardHat(x, y, s) {
  ctx.fillStyle = YEL; ctx.beginPath(); ctx.ellipse(x + s / 2, y + 2, s * .55, s * .42, 0, Math.PI, 0); ctx.fill();
  fill(YEL, x - 3, y + 1, s + 6, 2.5);
}

function drawPlayer(x, y) {
  const cx = x + pw / 2, sw = onGround ? Math.sin(step) * 4 : 3;
  if (mode === 'morph' && form > 0) { creature(x, y); return; }
  if (mode === 'boss') {
    ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(cx, y + 16);
    ctx.lineTo(cx - facing * 14, y + 26 + Math.sin(clock * .3) * 2); ctx.lineTo(cx - facing * 4, y + 26); ctx.closePath(); ctx.fill();
  }
  head(x - 2, y - 2, 18);
  if (helmet) hardHat(x - 2, y - 2, 18);
  line([[cx, y + 16], [cx, y + 21]], 1.6);
  line([[cx, y + 18], [cx - 4, y + 21 + sw * .3]], 1.6); line([[cx, y + 18], [cx + 4, y + 21 - sw * .3]], 1.6);
  line([[cx, y + 21], [cx - 1 + sw, y + ph]], 1.6); line([[cx, y + 21], [cx + 1 - sw, y + ph]], 1.6);
  line([[cx - 6 * facing, y + 17], [cx + 6 * facing, y + 20]], 2.4);
}

function creature(x, y) {
  const cx = x + pw / 2, bottom = y + ph, d = facing, ls = onGround ? Math.sin(step) * 3 : 2;
  if (form === 1) {
    const fur = '#735133';
    oval(fur, cx - 11, y + 10, 22, 14); oval(fur, cx - 15, y + 11, 9, 9); oval(fur, cx + 6, y + 11, 9, 9);
    line([[cx - d * 10, y + 20], [cx - d * 22, y + 24 + ls]], 3, '#4d3826');
    line([[cx - 5, y + 23], [cx - 6 + ls, bottom]], 2.2); line([[cx + 5, y + 23], [cx + 6 - ls, bottom]], 2.2);
    head(cx - 7, y - 2, 14); fill('#f28c1a', cx + d * 3 - 2, y + 11, 4, 4);
  } else if (form === 2) {
    const c = '#edbd80'; oval(c, cx - 9, y + 2, 18, 14); oval(c, cx - 8, y - 1, 5, 5); oval(c, cx + 3, y - 1, 5, 5);
    head(cx - 4 + d * 3, y + 3, 8);
  } else if (form === 3) {
    oval(WHITE, cx - 10, y + 10, 20, 10);
    [cx - 7, cx - 3, cx + 3, cx + 7].forEach((lx, i) => line([[lx, y + 18], [lx + (i % 2 ? -ls : ls), bottom]], 1.6));
    head(cx + d * 6 - 6, y, 12);
    line([[cx + d * 3, y + 1], [cx - d * 2, y - 6]], 1.6); line([[cx + d * 8, y + 1], [cx + d * 4, y - 6]], 1.6);
    line([[cx + d * 6, y + 12], [cx + d * 6, y + 16]], 1.4);
  } else {
    const k = Math.min(rot, ROT) / ROT, mix = (a, b) => a * (1 - k) + b * k;
    ctx.fillStyle = 'rgb(' + (mix(204, 20) | 0) + ',' + (mix(56, 13) | 0) + ',' + (mix(56, 10) | 0) + ')';
    ctx.beginPath(); ctx.moveTo(cx - 11, y + 6);
    ctx.bezierCurveTo(cx - 6, y - 4, cx + 6, y - 2, cx + 11, y + 4);
    ctx.bezierCurveTo(cx + 16, y + 18, cx - 14, y + 20, cx - 11, y + 6); ctx.fill();
    line([[cx - 8, y + 6], [cx + 2, y + 3], [cx + 9, y + 6]], 1.4, 'rgba(255,255,255,' + (.85 * (1 - k)) + ')');
    oval(WHITE, cx + 1, y + 7, 5, 5, true);
    line([[cx - 4, y + 15], [cx - 5 + ls, bottom]], 1.6); line([[cx + 4, y + 15], [cx + 5 - ls, bottom]], 1.6);
    if (k > .5) for (let i = 0; i < (k * 5 | 0); i++) { const a = clock * .2 + i * 1.7; oval('#000', cx + Math.cos(a) * 14, y + 4 + Math.sin(a * 1.3) * 8, 2.5, 2.5); }
  }
  if (helmet) hardHat(cx - 7, y - 2, 14);
}

// ---------------- schermate ----------------
const time = f => { const s = f / 60 | 0; return (s / 60 | 0) + ':' + ('0' + s % 60).slice(-2); };

function hud() {
  fill(DEEP, 0, 0, LW, 26);
  text('D.L. ' + player().name.toUpperCase(), 10, 12, 8, { bold: 1 });
  text('TIMBRI  ' + stamps + '/' + total, 10, 200, 8);
  if (mode === 'boss') text('VOLO (↑)  LASER (F)', 10, 320, 8, { color: RED });
  else if (mode === 'morph') text('FORMA  ' + ['UMANO (F)', 'NUTRIA (F)', 'CRICETO', 'CAPRETTA', 'BISTECCA'][form], 10, 320, 8, { color: form === 4 ? RED : WHITE });
  else text('VITE  ' + '■ '.repeat(Math.max(lives, 0)), 10, 320, 8);
  if (helmet) text('CASCHETTO', 10, 440, 8, { bold: 1, color: YEL });
  text(time(runFrames) + (music.on ? '  ♪' : ''), 10, 560, 8);
}

function banner(t, s, hnt) {
  fill(DEEP, 0, 120, LW, 120); line([[0, 120.5], [LW, 120.5]], .8); line([[0, 239.5], [LW, 239.5]], .8);
  text(t, t.length > 22 ? 19 : 26, LW / 2, 142, { bold: 1, center: 1, kern: 2.5 });
  text(s, 11, LW / 2, 186, { center: 1, kern: .6 });
  text(hnt, 9, LW / 2, 210, { center: 1, kern: .6, color: 'rgba(255,255,255,.6)' });
}

function drawTitle() {
  levelKey = 'l1'; level = LEVELS.l1; camX = 0;
  if (!map.length) map = level.map.map(r => r.split(''));
  fill(BLUE, 0, 0, LW, LH); grid(); drawBackground();
  fill('rgba(13,42,78,.6)', 0, 40, LW, 272);
  text('CANTIERE', 34, LW / 2, 54, { bold: 1, center: 1, kern: 8 });
  text('Sei il Direttore dei Lavori. Dal bosco all\'agibilità, in tre livelli (più due segreti).', 10, LW / 2, 100, { center: 1, kern: .5, color: 'rgba(255,255,255,.75)' });
  rectS('rgba(255,255,255,.5)', LW / 2 - 150, 132, 300, 110, 1);
  headOf(player(), LW / 2 - 135, 147, 80);
  text(player().name, 16, LW / 2 - 40, 160, { bold: 1, kern: .4 });
  text(selected === 0 ? (CFG.people ? 'sei tu' : 'giocatore') : 'giocatore scelto', 9, LW / 2 - 40, 184, { kern: .6, color: 'rgba(255,255,255,.6)' });
  if (people.length > 1) text('cambia personaggio  ▾', 10, LW / 2 - 40, 214, { bold: 1, kern: .8 });
  fill('#fff', PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h);
  text('GIOCA  (Invio)', 12, LW / 2, 262, { bold: 1, center: 1, color: BLUE, kern: 2 });
  if (best) text('record: ' + time(best), 9, LW / 2, 292, { center: 1, kern: .6, color: 'rgba(255,255,255,.6)' });
  text('← →  corri  ·  ↑ / spazio  salta  ·  F  tira matite, squadre e gomme  ·  M  musica  ·  Esc  menu', 9, LW / 2, 326, { center: 1, kern: .5, color: 'rgba(255,255,255,.6)' });
}

function drawEnd() {
  // l'edificio finito, con il nastro inaugurato
  fill('#1d4f8c', 0, 0, LW, LH); grid();
  const bx = LW / 2 - 110, by = 60;
  fill('rgba(255,255,255,.07)', bx, by, 220, GROUND - by - 60); rectS(WHITE, bx, by, 220, GROUND - by - 60, 1.4);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) { const lit = (r * 5 + k + (clock / 40 | 0)) % 4 === 0; fill(lit ? 'rgba(250,199,51,.7)' : 'rgba(255,255,255,.12)', bx + 18 + k * 40, by + 14 + r * 32, 22, 18); }
  line([[0, GROUND - 60], [LW, GROUND - 60]], 1.2);
  fill(RED, bx - 30, GROUND - 82, 280, 5);
  for (let i = 0; i < 24; i++) {                          // coriandoli
    const x = (i * 97 + clock * (1 + i % 3)) % LW, y = (i * 53 + clock * 1.5 * (1 + i % 2)) % LH;
    fill(['#fac733', '#d85a30', '#fff', '#7fc4ff'][i % 4], x, y, 3, 5);
  }
  fill('rgba(13,42,78,.85)', 0, 230, LW, 130);
  text('AGIBILITÀ RILASCIATA', 26, LW / 2, 240, { bold: 1, center: 1, kern: 3 });
  const sec = Object.keys(found).length;
  text('Direttore dei Lavori: ' + player().name + '   ·   timbri ' + runStamps + '/' + runTotal + '   ·   segreti ' + sec + '/2   ·   tempo ' + time(runFrames), 10, LW / 2, 278, { center: 1, kern: .5 });
  text('record: ' + time(best) + (runFrames <= best ? '  (nuovo!)' : ''), 9, LW / 2, 296, { center: 1, kern: .5, color: YEL });
  text('Un gioco di Hyper+ per Signorotto + Partners · grazie per aver giocato', 9, LW / 2, 318, { center: 1, kern: .5, color: 'rgba(255,255,255,.7)' });
  text('Invio per tornare all\'inizio', 9, LW / 2, 336, { center: 1, kern: .5, color: 'rgba(255,255,255,.5)' });
}

function draw() {
  ctx.setTransform(SC, 0, 0, SC, 0, 0);
  if (phase === 'title') { drawTitle(); return; }
  if (phase === 'end') { drawEnd(); return; }
  drawWorld();
  if (phase === 'play') hud();
  else if (phase === 'clear') {
    const nxt = LEVELS[level.next];
    banner(level.clear, 'Timbri ' + stamps + '/' + total + '   ·   tempo ' + time(runFrames),
           'Invio per continuare: ' + nxt.title.toLowerCase() + (level.secret ? ' (scorciatoia!)' : ''));
  } else if (phase === 'warp') {
    const t = LEVELS[warpTo];
    banner('LIVELLO SEGRETO!', t.title, warpTo === 'archivio' ? 'Hai trovato l\'archivio degli as built…' : 'Dal tombino si scende nel collettore…');
  } else if (phase === 'over') banner('PRATICA RESPINTA', cause + '.', 'Invio per riprovare il livello  ·  Esc per il menu');
}

// ---------------- ciclo a passo fisso 60 Hz ----------------
let last = performance.now(), accu = 0;
let loopErr = false;
function report(e) { if (window.__cantiereErr) window.__cantiereErr(e); }
function loop(now) {
  try {
  accu = Math.min(accu + (now - last), 200); last = now;
  while (accu >= 1000 / 60) {
    tick(); accu -= 1000 / 60;
    if (phase === 'warp' && --warpT <= 0) { phase = 'play'; loadLevel(warpTo, true); }
  }
  draw();
  } catch (e) { if (!loopErr) { loopErr = true; report(e); } }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function confirm() {
  unlockAudio();
  if (phase === 'title') newRun();
  else if (phase === 'clear') { phase = 'play'; loadLevel(level.next, true); }
  else if (phase === 'over') { phase = 'play'; loadLevel(levelKey, false); }
  else if (phase === 'end') { phase = 'title'; stopMusic(); }
}
function toMenu() { phase = 'title'; stopMusic(); map = []; }

// ---------------- comandi ----------------
addEventListener('keydown', e => { try {
  if (pickerOpen) return;
  const k = e.key.toLowerCase();
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].indexOf(k) >= 0) e.preventDefault();
  unlockAudio();
  if (k === 'm') { toggleMusic(); return; }
  if (phase === 'play') { keys.add(k); if (k === 'escape') toMenu(); return; }
  if (phase === 'title' && (k === 'arrowup' || k === 'arrowdown')) { selected = (selected + (k === 'arrowup' ? -1 : 1) + people.length) % people.length; return; }
  if (k === 'enter' || k === ' ') confirm();
  if (k === 'escape') toMenu();
} catch (err) { report(err); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); for (const k in touch) touch[k] = 0; });

function logical(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * LW, y: (e.clientY - r.top) / r.height * LH };
}
// Safari 12 (Mojave) non ha i pointer event: lì si usa il clic del mouse
cv.addEventListener(window.PointerEvent ? 'pointerdown' : 'mousedown', e => { try {
  unlockAudio();
  if (phase === 'title') {
    const p = logical(e);
    if (people.length > 1 && p.x > LW / 2 - 150 && p.x < LW / 2 + 150 && p.y > 132 && p.y < 242) { openPicker(); return; }
    const b = PLAY_BTN;   // stesso rettangolo del disegno (punto 19)
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) newRun();
    return;
  }
  if (phase !== 'play') confirm();
} catch (err) { report(err); } });

// menu a tendina dei personaggi (faccina + nome)
function openPicker() {
  const box = document.getElementById('picker'); if (!box) return;
  box.innerHTML = '';
  people.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'pick' + (i === selected ? ' on' : '');
    const img = document.createElement(p.photo ? 'img' : 'span');
    if (p.photo) img.src = p.src; else img.textContent = p.name.slice(0, 2).toUpperCase();
    const n = document.createElement('b'); n.textContent = p.name + (i === 0 && CFG.people ? '  (tu)' : '');
    b.appendChild(img); b.appendChild(n);
    b.addEventListener('click', () => { selected = i; closePicker(); });
    box.appendChild(b);
  });
  box.style.display = 'flex'; pickerOpen = true;
  const first = box.querySelector('.on'); if (first) first.focus();
}
function closePicker() { const box = document.getElementById('picker'); if (box) box.style.display = 'none'; pickerOpen = false; cv.focus(); }
addEventListener('keydown', e => { if (pickerOpen && e.key === 'Escape') closePicker(); });

// ganci per la pagina di prova e per i test automatici
window.CANTIERE = {
  setPlayer: (name, face) => { people = [{ name, face }]; selected = 0; },
  toggleMusic, touch, confirm,
  _t: { tick, newRun, loadLevel, tile, st: () => ({ phase, levelKey, px, py, vx, vy, onGround, lives, form, mode, stamps, total, bossDef, bossAct, cause, mobs, projs, plats, ph, helmet, found, warpTo, ride }),
        draw, setPhase: p => { phase = p; }, keys, setName: n => { people = [{ name: n, face: null }]; selected = 0; } }
};
window.__cantiereOK = true;
})();
