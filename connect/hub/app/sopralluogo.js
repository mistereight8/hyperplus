// Hyper+ Connect — sopralluogo: foto con didascalia e segni, note, misure e voci. Tutto resta sul telefono finché non arriva sul Mac.
(() => {
  "use strict";
  const HC = window.HC, { S, $ } = HC;
  const SIDE = 3000, THUMB = 480;                    // lato massimo di una foto e della sua miniatura
  const RED = "#d85a30", COLORS = [RED, "#ffffff", "#111111"];
  let cur = null, urls = [];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (text, cls, fn, icon) => { const b = el("button", cls); b.type = "button"; if (icon) b.innerHTML = HPI.svg(icon, 20); b.append((icon ? " " : "") + text); b.onclick = fn; return b; };
  const url = (blob) => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
  const free = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
  const p2 = (n) => String(n).padStart(2, "0");
  const sites = async () => (await HP.q.all("sites")).sort((a, b) => b.at - a.at);
  const items = async (sid) => (await HP.q.items(sid)).sort((a, b) => a.n - b.n);
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
  function summary(l) {
    const c = (k) => l.filter((x) => x.kind === k).length;
    return [[c("foto"), "foto", "foto"], [c("voce"), "voce", "voci"], [c("nota"), "nota", "note"], [c("misura"), "misura", "misure"]].filter((x) => x[0]).map((x) => plural(...x)).join(", ") || "vuoto";
  }

  // ---------- Elenco ----------
  async function open() {
    S.open = null; clearInterval(S.timer); stopVoice(true);
    cur = null; free();
    HC.show("site", "Sopralluogo", true);
    const m = $("site"); m.innerHTML = "";
    m.appendChild(btn("Nuovo sopralluogo", "p wide", create, "camera"));
    m.appendChild(el("p", "note", "Foto, note, misure e voci restano su questo telefono anche senza rete. In studio le mandi al tuo Mac: trovi una cartella ordinata con il PDF."));
    const ul = el("ul", "rows"); m.appendChild(ul);
    const out = await HC.Coda.list();
    for (const s of await sites()) {
      const l = await items(s.id), left = out.filter((e) => e.sid === s.id).length;
      const li = el("li"), cv = el("div", "cv wrap");
      cv.appendChild(el("b", "", s.title || "Senza nome"));
      const st = s.state === "fatto" ? "sul Mac ✓" : s.state === "coda" ? (left ? "in coda, mancano " + left + " file" : "arrivato, il Mac lo sta preparando") : "aperto";
      cv.appendChild(el("span", "", HC.fmtDay(s.at) + " · " + summary(l) + " · " + st));
      li.appendChild(cv); li.onclick = () => edit(s.id); ul.appendChild(li);
    }
    if (!ul.children.length) m.appendChild(el("p", "empty", "Nessun sopralluogo su questo telefono."));
    check();
  }
  async function create() {
    const s = { id: crypto.randomUUID(), title: "", at: Date.now(), state: "aperto" };
    try { await HP.q.put("sites", s); } catch (e) { alert("Il telefono non ha spazio: " + (e && e.message || "")); return; }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    edit(s.id);
  }

  // ---------- Un sopralluogo ----------
  async function edit(id) {
    const s = await HP.q.get("sites", id); if (!s) return open();
    cur = s; free();
    HC.show("site", s.title || "Nuovo sopralluogo", true);
    S.onBack = () => { stopVoice(false).then(open); return true; };
    const m = $("site"), locked = s.state !== "aperto"; m.innerHTML = "";
    const t = el("input", "field"); t.placeholder = "Lavoro o indirizzo"; t.value = s.title; t.disabled = locked; t.setAttribute("list", "site-works"); t.maxLength = 80;
    t.onchange = t.onblur = async () => { s.title = t.value.trim(); $("title").textContent = s.title || "Nuovo sopralluogo"; await HP.q.put("sites", s); };
    m.appendChild(t);
    const dl = el("datalist"); dl.id = "site-works"; m.appendChild(dl);
    const c = await HP.get("lavori");
    ((c && c.data && c.data.pratiche) || []).slice(0, 200).forEach((p) => { const o = document.createElement("option"); o.value = [p.nome, p.progetto].filter(Boolean).join(" · "); dl.appendChild(o); });
    const list = el("ul", "rows site-items");
    if (!locked) {
      const cam = el("input"), gal = el("input"); [cam, gal].forEach((i) => { i.type = "file"; i.accept = "image/*"; i.hidden = true; m.appendChild(i); i.onchange = () => { const f = Array.from(i.files || []); i.value = ""; photos(f); }; });
      cam.id = "site-cam"; gal.id = "site-gal"; cam.setAttribute("capture", "environment"); gal.multiple = true;
      const g = el("div", "tiles");
      g.append(btn("Foto", "p", () => cam.click(), "camera"), btn("Galleria", "", () => gal.click(), "folder"), btn("Nota", "", () => add({ kind: "nota", text: "" }), "compose"),
        btn("Misura", "", () => add({ kind: "misura", label: "", value: "", unit: "cm" }), "plan"));
      const v = btn("Voce", "", () => (VOICE.rec ? stopVoice(false) : startVoice(v)), "mic"); v.id = "site-voice"; g.appendChild(v);
      m.appendChild(g);
    } else m.appendChild(el("p", "note", s.state === "fatto" ? "È sul tuo Mac" + (s.folder ? ", nella cartella «" + s.folder + "»" : "") + ". Puoi cancellarlo dal telefono." : "In partenza verso il tuo Mac. Resta qui finché il Mac non conferma di averlo tutto."));
    m.appendChild(list);
    const l = await items(id);
    l.forEach((i) => list.appendChild(row(i, locked)));
    if (!l.length) list.appendChild(el("li", "empty", "Comincia con una foto o una nota."));
    const f = el("div", "site-foot");
    if (!locked) f.appendChild(btn("Manda al mio Mac", "p wide", () => send(s)));
    else if (s.state === "fatto") f.appendChild(btn("Rimanda al Mac", "wide", () => send(s)));
    f.appendChild(btn("Cancella dal telefono", "danger wide", async () => {
      if (!confirm(s.state === "fatto" ? "Cancellarlo dal telefono? Sul Mac resta." : "NON è ancora sul Mac: cancellandolo lo perdi. Continuare?")) return;
      await remove(s.id); open();
    }));
    m.appendChild(f);
  }
  async function remove(sid) {
    for (const e of await HC.Coda.list()) if (e.sid === sid) await HP.q.del("out", e.id);
    for (const i of await HP.q.items(sid)) await HP.q.del("items", i.id);
    await HP.q.del("sites", sid); HC.codaBar();
  }
  function row(i, locked) {
    const li = el("li"); li.dataset.id = i.id;
    const save = () => HP.q.put("items", i).catch((e) => alert("Non salvato: " + (e && e.message)));
    const head = el("div", "it-head"); head.appendChild(el("span", "", { foto: "Foto", voce: "Voce", nota: "Nota", misura: "Misura" }[i.kind] + " " + i.n + " · " + HC.fmtTime(i.at)));
    if (!locked) head.appendChild(btn("Elimina", "link", async () => { if (!confirm("Eliminare?")) return; await HP.q.del("items", i.id); li.remove(); }));
    li.appendChild(head);
    if (i.kind === "foto") {
      const im = el("img", "shot"); im.alt = "Foto " + i.n; im.src = url(i.thumb); li.appendChild(im);
      im.onclick = () => (locked ? null : marks(i, () => { im.src = url(i.thumb); mk.lastChild.textContent = " " + (i.marks && i.marks.length ? "Cambia i segni" : "Segna o misura"); }));
      const mk = btn(i.marks && i.marks.length ? "Cambia i segni" : "Segna o misura", "small", () => im.onclick(), "compose"); if (!locked) li.appendChild(mk);
    }
    if (i.kind === "voce") { const a = el("audio"); a.controls = true; a.preload = "none"; a.src = url(i.blob); li.appendChild(a); }
    if (i.kind === "misura") {
      const w = el("div", "mis"), a = el("input", "field"), b = el("input", "field num"), u = el("select", "field unit");
      a.placeholder = "Cosa (es. luce porta)"; a.value = i.label; b.inputMode = "decimal"; b.placeholder = "0"; b.value = i.value;
      ["cm", "m", "mm", "mq", "°", "%"].forEach((x) => { const o = document.createElement("option"); o.textContent = x; o.selected = x === i.unit; u.appendChild(o); });
      a.oninput = () => { i.label = a.value; save(); }; b.oninput = () => { i.value = b.value.replace(".", ","); save(); }; u.onchange = () => { i.unit = u.value; save(); };
      [a, b, u].forEach((x) => { x.disabled = locked; w.appendChild(x); }); li.appendChild(w);
    } else {
      const t = el("textarea", "field"); t.rows = i.kind === "nota" ? 3 : 1; t.value = i.text || ""; t.disabled = locked;
      t.placeholder = i.kind === "nota" ? "Scrivi la nota" : "Didascalia"; t.oninput = () => { i.text = t.value; save(); }; li.appendChild(t);
    }
    return li;
  }
  let chain = Promise.resolve();                    // un'aggiunta alla volta: i numeri restano in ordine
  function add(i, focus = true) {
    const s = cur; if (!s) return Promise.resolve();
    return (chain = chain.then(async () => {
      const l = await items(s.id);
      Object.assign(i, { id: crypto.randomUUID(), sid: s.id, n: l.length ? l[l.length - 1].n + 1 : 1, at: i.at || Date.now() });
      await HP.q.put("items", i);
      if (!cur || cur.id !== s.id) return;
      const ul = document.querySelector(".site-items"), e = ul.querySelector(".empty"); if (e) e.remove();
      const li = row(i, false); ul.appendChild(li); li.scrollIntoView({ block: "center" });
      const f = focus && li.querySelector("textarea, input"); if (f && i.kind !== "foto") f.focus();
    }).catch((e) => alert("Non salvato: " + (e && e.message || "il telefono non ha spazio"))));
  }

  // ---------- Foto ----------
  function load(blob) {
    return new Promise((ok, ko) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => { URL.revokeObjectURL(u); ko(new Error("immagine non leggibile")); }; im.src = u; });
  }
  function draw(im, side, list) {
    const W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, side / Math.max(W, H)), cv = document.createElement("canvas");
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const c = cv.getContext("2d"); c.drawImage(im, 0, 0, cv.width, cv.height);
    paint(c, list || [], cv.width, cv.height);
    return new Promise((ok, ko) => cv.toBlob((b) => { cv.width = cv.height = 0; b ? ok(b) : ko(new Error("foto troppo grande per il telefono")); }, "image/jpeg", side === THUMB ? .8 : .9));
  }
  async function photos(files) {
    for (const f of files) {
      try {
        const im = await load(f), blob = await draw(im, SIDE), thumb = await draw(im, THUMB);
        await add({ kind: "foto", blob, thumb, text: "", marks: [], at: f.lastModified && f.lastModified <= Date.now() && f.lastModified > Date.now() - 864e5 * 30 ? f.lastModified : Date.now() }, false);
      } catch (e) { alert("«" + (f.name || "foto") + "»: " + e.message + "."); }
    }
  }

  // ---------- Segni sulla foto: penna, freccia, misura ----------
  // Le posizioni sono frazioni della foto: gli stessi segni valgono per la miniatura e per la foto intera.
  function paint(c, list, W, H) {
    const w = Math.max(2, Math.max(W, H) * .006);
    c.lineCap = c.lineJoin = "round";
    list.forEach((m) => {
      const p = m.p.map((q) => [q[0] * W, q[1] * H]); if (p.length < 2 && m.t !== "penna") return;
      const a = p[0], b = p[p.length - 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const line = (col, lw) => {
        c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0], a[1]);
        if (m.t === "penna") { if (p.length < 2) c.lineTo(a[0] + .1, a[1]); p.slice(1).forEach((q) => c.lineTo(q[0], q[1])); } else c.lineTo(b[0], b[1]);
        const tip = (q, d) => { const r = w * 5; c.moveTo(q[0] + Math.cos(ang + d) * r, q[1] + Math.sin(ang + d) * r); c.lineTo(q[0], q[1]); c.lineTo(q[0] + Math.cos(ang - d) * r, q[1] + Math.sin(ang - d) * r); };
        if (m.t === "freccia") tip(b, Math.PI * .84);
        if (m.t === "misura") [a, b].forEach((q) => { const r = w * 3, x = Math.cos(ang + Math.PI / 2) * r, y = Math.sin(ang + Math.PI / 2) * r; c.moveTo(q[0] - x, q[1] - y); c.lineTo(q[0] + x, q[1] + y); });
        c.stroke();
      };
      line(m.c === "#111111" ? "rgba(255,255,255,.75)" : "rgba(0,0,0,.45)", w * 1.9); line(m.c, w);
      if (m.t === "misura" && m.text) {
        const fs = w * 6; let r = ang; if (r > Math.PI / 2 || r < -Math.PI / 2) r += Math.PI;
        c.save(); c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.rotate(r); c.font = "600 " + fs + "px -apple-system, Helvetica, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "alphabetic";
        const tw = c.measureText(m.text).width; c.fillStyle = "rgba(255,255,255,.88)"; c.fillRect(-tw / 2 - fs * .3, -fs * 1.45, tw + fs * .6, fs * 1.15); c.fillStyle = "#111111"; c.fillText(m.text, 0, -fs * .58); c.restore();
      }
    });
  }
  async function marks(i, done) {
    const im = await load(i.blob).catch(() => null); if (!im) return alert("Foto non leggibile.");
    const o = $("marks"), cv = $("marks-cv"), bar = $("marks-bar"), list = JSON.parse(JSON.stringify(i.marks || []));
    let tool = "freccia", col = RED, now = null;
    o.hidden = false; document.body.classList.add("noscroll");
    const fit = () => { const bw = o.clientWidth, bh = o.clientHeight - bar.offsetHeight - 8, k = Math.min(bw / im.naturalWidth, bh / im.naturalHeight), d = Math.min(3, devicePixelRatio || 1);
      cv.style.width = im.naturalWidth * k + "px"; cv.style.height = im.naturalHeight * k + "px"; cv.width = Math.round(im.naturalWidth * k * d); cv.height = Math.round(im.naturalHeight * k * d); redraw(); };
    const redraw = () => { const c = cv.getContext("2d"); c.drawImage(im, 0, 0, cv.width, cv.height); paint(c, now ? list.concat(now) : list, cv.width, cv.height); };
    const at = (e) => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
    cv.onpointerdown = (e) => { e.preventDefault(); if (now) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} now = { t: tool, c: col, p: [at(e)], id: e.pointerId }; };
    cv.onpointermove = (e) => { if (!now || now.id !== e.pointerId) return; const q = at(e); if (now.t === "penna") now.p.push(q); else now.p[1] = q; redraw(); };
    cv.onpointerup = (e) => {
      if (!now || now.id !== e.pointerId) return;
      const m = now, b = m.p[m.p.length - 1], r = cv.getBoundingClientRect(), len = Math.hypot((b[0] - m.p[0][0]) * r.width, (b[1] - m.p[0][1]) * r.height);
      now = null; delete m.id;
      if (m.t !== "penna" && len < 12) return redraw();
      if (m.t === "misura") { redraw(); const t = prompt("Misura (es. 120 cm)", ""); if (!t || !t.trim()) return redraw(); m.text = t.trim().slice(0, 30); }
      list.push(m); redraw();
    };
    cv.onpointercancel = () => { now = null; redraw(); };
    const close = () => { o.hidden = true; document.body.classList.remove("noscroll"); removeEventListener("resize", fit); S.onBack = old; cv.width = cv.height = 0; };
    const old = S.onBack; S.onBack = () => { close(); return true; };
    const build = () => {
      bar.innerHTML = "";
      const g = el("div", "mk-row");
      [["freccia", "Freccia"], ["misura", "Misura"], ["penna", "Penna"]].forEach(([k, t]) => g.appendChild(btn(t, tool === k ? "on" : "", () => { tool = k; build(); })));
      COLORS.forEach((k, n) => { const b = btn("", "dot c" + n + (col === k ? " on" : ""), () => { col = k; build(); }); b.setAttribute("aria-label", ["Rosso", "Bianco", "Nero"][n]); g.appendChild(b); });
      const h = el("div", "mk-row");
      h.append(btn("Annulla l'ultimo", "", () => { list.pop(); redraw(); }), btn("Lascia stare", "", close), btn("Fatto", "p", async () => {
        i.marks = list;
        try { i.thumb = await draw(im, THUMB, list); await HP.q.put("items", i); } catch (e) { return alert("Non salvato: " + (e && e.message)); }
        close(); done();
      }));
      bar.append(g, h);
    };
    build(); addEventListener("resize", fit); fit();
  }

  // ---------- Voce ----------
  const VOICE = { rec: null, end: null };
  async function startVoice(b) {
    const type = HC.voiceType();
    if (type === null || !navigator.mediaDevices) return alert("Questo telefono non registra audio dal browser.");
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) { return alert("Microfono non consentito: attivalo nelle impostazioni del telefono per Hyper+."); }
    const chunks = [], t0 = Date.now(), rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined), site = cur;
    VOICE.rec = rec; VOICE.cancel = false;
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); b.classList.add("rec-on"); b.lastChild.textContent = " Ferma " + Math.floor(s / 60) + ":" + p2(s % 60); if (s >= 600) stopVoice(false); }, 250);
    VOICE.end = new Promise((ok) => { rec.onstop = async () => {
      clearInterval(tick); stream.getTracks().forEach((t) => t.stop()); VOICE.rec = null; b.classList.remove("rec-on"); b.lastChild.textContent = " Voce";
      if (!VOICE.cancel && chunks.length && Date.now() - t0 > 700) { cur = cur || site; await add({ kind: "voce", blob: new Blob(chunks, { type: rec.mimeType || type }), text: "", at: t0 }, false); }
      ok();
    }; });
    rec.start(1000);                                // a pezzi: se il telefono si blocca non si perde tutto
  }
  function stopVoice(cancel) { if (!VOICE.rec) return Promise.resolve(); VOICE.cancel = cancel; const e = VOICE.end; if (VOICE.rec.state !== "inactive") VOICE.rec.stop(); return e; }

  // ---------- Invio ----------
  const ext = (b) => (/webm/.test(b.type) ? "webm" : /aac/.test(b.type) ? "aac" : "m4a");
  const pre = (s) => "Sopralluogo~" + s.id + "~";
  async function send(s) {
    await stopVoice(false); await chain;
    const l = await items(s.id);
    if (!l.length) return alert("Il sopralluogo è vuoto.");
    if (!s.title) { const t = (prompt("Che lavoro è?", "") || "").trim().slice(0, 80); if (!t) return; s.title = t; }
    const conv = "m:" + S.me, at = Date.now(); let n = 0;
    if (!S.me) return alert("Apri Hyper+ una volta in studio, poi potrai mandarlo.");
    const files = [], man = { v: 1, id: s.id, title: s.title, at: s.at, end: l[l.length - 1].at, items: [] }, out = [];
    const push = (name, ref) => { files.push(name); out.push({ kind: "file", conv, sid: s.id, name: pre(s) + name, label: "Sopralluogo~" + s.title + ", " + name, ref, at, n: n++ }); };
    l.forEach((i, k) => {
      const r = { n: k + 1, kind: i.kind, at: i.at, text: (i.text || "").trim() };
      if (i.kind === "foto") { r.file = p2(k + 1) + " foto.jpg"; push(r.file, { id: i.id }); if (i.marks && i.marks.length) { r.marked = p2(k + 1) + " foto con segni.jpg"; push(r.marked, { id: i.id, marks: true }); } }
      if (i.kind === "voce") { r.file = p2(k + 1) + " nota vocale." + ext(i.blob); push(r.file, { id: i.id }); }
      if (i.kind === "misura") Object.assign(r, { label: i.label.trim(), value: i.value.trim(), unit: i.unit });
      if (i.kind === "nota" && !r.text) return;
      if (i.kind === "misura" && !r.value) return;
      man.items.push(r);
    });
    man.files = files;
    out.push({ kind: "file", conv, sid: s.id, name: pre(s) + "elenco.json", label: "Sopralluogo~" + s.title + ", elenco", blob: new Blob([JSON.stringify(man)], { type: "application/json" }), at, n: n++ });
    try { for (const e of await HC.Coda.list()) if (e.sid === s.id) await HP.q.del("out", e.id); for (const e of out) await HC.Coda.add(e); s.state = "coda"; await HP.q.put("sites", s); }
    catch (e) { return alert("Non riesco a metterlo in coda: " + (e && e.message)); }
    if (!S.online) alert("In coda: parte appena apri Hyper+ in studio.");
    HC.Coda.flush(); open();
  }
  // contenuto di un file in coda, preparato solo quando parte
  async function blob(ref) {
    const i = await HP.q.get("items", ref.id); if (!i) return null;
    return ref.marks ? draw(await load(i.blob), SIDE, i.marks) : i.blob;
  }
  let redrawT = null;
  async function sent() { clearTimeout(redrawT); redrawT = setTimeout(() => { if (S.view === "site" && !cur) open(); else check(); }, 1200); }
  // il telefono dà il sopralluogo per arrivato solo quando lo conferma il Mac
  let checking = false;
  async function check(tries = 8) {
    if (checking || !S.online || !S.dev) return;
    checking = true;
    try {
      const out = await HC.Coda.list();
      for (const s of (await sites()).filter((x) => x.state === "coda" && !out.some((e) => e.sid === x.id))) {
        const r = await HC.ask("sopralluogo", { id: s.id }).catch(() => null);
        if (r && r.stato === "fatto") { s.state = "fatto"; s.folder = r.cartella || ""; await HP.q.put("sites", s); if (S.view === "site" && !cur) { checking = false; return open(); } }
        else if (r && tries > 0) setTimeout(() => check(tries - 1), 4000);
      }
    } finally { checking = false; }
  }
  window.HCSite = { open, blob, sent, check, paint };
})();
