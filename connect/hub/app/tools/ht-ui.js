// HYPER+ TOOLS sul telefono · stato dei campi e interfaccia. Il calcolo segue HyperToolsWindow.recompute() del Mac:
// stesse letture dei numeri, stessi campi collegati (bloccati + ultimi modificati), stessi messaggi.
// Funziona senza rete: niente esce dal telefono, i valori restano nel browser.
(function (root) {
  "use strict";
  const HT = root.HT;
  const trim = (s) => HT.trimWS(s == null ? "" : String(s));
  const has = (st, k) => trim(st.texts[k]) !== "";

  // ---------- Catalogo ----------
  HT.module = (id) => HT.modules.find((m) => m.id === id) || null;
  HT.field = (m, k) => m.fields.find((f) => f.key === k) || null;
  HT.norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  HT.search = (q) => {
    const n = HT.norm(q);
    if (!n) return HT.modules.slice();
    const words = n.split(" ").filter((w) => w);
    return HT.modules.filter((m) => {
      const hay = HT.norm([m.title, m.summary, m.category].concat(m.synonyms).join(" "));
      return words.every((w) => hay.includes(w));
    });
  };

  // ---------- Stato di un modulo (come loadValues) ----------
  HT.newState = (m) => {
    const st = { texts: {}, units: {}, locks: [], order: [], images: {} };
    for (const f of m.fields) {
      if (f.initial != null) st.texts[f.key] = f.initial;
      if (f.kind === "length" || f.kind === "slope") st.units[f.key] = f.unit;
      if (f.kind === "choice") st.texts[f.key] = f.initial != null && f.choices.includes(f.initial) ? f.initial : (f.choices[0] || "");
    }
    return st;
  };
  HT.visible = (st, f) => !f.visibleWhen || f.visibleWhen.values.includes(st.texts[f.visibleWhen.key] || "");

  HT.buildInputs = (m, st) => {
    const inp = new HT.Inputs();
    const errors = [];
    const take = (f, r) => { if ("value" in r) inp.values[f.key] = r.value; else if (r.invalid) errors.push([f.key, r.invalid]); };
    for (const f of m.fields) {
      if (!HT.visible(st, f)) continue;
      const raw = st.texts[f.key] || "";
      const unit = st.units[f.key] || f.unit;
      switch (f.kind) {
        case "choice": inp.choices[f.key] = raw; break;
        case "toggle": inp.flags[f.key] = raw === "1"; break;
        case "length": take(f, HT.Num.length(raw, HT.lengthFactor(unit))); break;
        case "slope": take(f, HT.Num.slope(raw, unit === "%")); break;
        case "count": {
          const r = HT.Num.parse(raw);
          if ("value" in r) { if (r.value < 0 || r.value !== HT.roundAway(r.value)) errors.push([f.key, "serve un numero intero"]); else inp.values[f.key] = r.value; }
          else if (r.invalid) errors.push([f.key, r.invalid]);
          break;
        }
        case "number": take(f, HT.Num.parse(raw)); break;
        case "lines": case "files": inp.texts[f.key] = raw; break;
        case "date": take(f, HT.Dates.parse(raw)); break;
      }
    }
    inp.images = st.images || {};
    // campi collegati: contano i bloccati e gli ultimi modificati, fino ai gradi di libertà
    if (m.linked && m.linked.length) {
      const filled = m.linked.filter((k) => inp.values[k] != null);
      if (filled.length > m.dof) {
        const locked = filled.filter((k) => st.locks.includes(k));
        const recent = st.order.slice().reverse().filter((k) => filled.includes(k) && !st.locks.includes(k))
          .concat(filled.filter((k) => !st.order.includes(k) && !st.locks.includes(k)));
        const active = locked.length >= m.dof ? locked : locked.concat(recent.slice(0, m.dof - locked.length));
        for (const k of filled) if (!active.includes(k)) delete inp.values[k];
      }
    }
    return { inp, errors };
  };

  HT.run = (m, st) => {
    const { inp, errors } = HT.buildInputs(m, st);
    let out;
    try { out = m.solve(inp); } catch (e) { out = HT.Output(); out.error = "errore interno del calcolo: " + e.message; }
    for (const [k, msg] of errors.slice().reverse()) out.warnings.unshift(((HT.field(m, k) || {}).label || k) + ": " + msg);
    return out;
  };

  /// Testo modificato in un campo collegato: il più vecchio non bloccato torna incognita (come edited()).
  HT.edited = (m, st, key) => {
    if (!m.linked || !m.linked.includes(key)) return null;
    st.order = st.order.filter((k) => k !== key);
    if (has(st, key)) st.order.push(key);
    const given = m.linked.filter((k) => has(st, k));
    let excess = given.length - m.dof;
    if (excess <= 0) return null;
    let msg = null;
    const lockedCount = given.filter((k) => st.locks.includes(k)).length;
    if (lockedCount >= m.dof && !st.locks.includes(key)) msg = "Valori bloccati sufficienti: sblocca un lucchetto per usare questo dato";
    const cand = st.order.filter((k) => given.includes(k)).concat(given.filter((k) => !st.order.includes(k)))
      .filter((k) => !st.locks.includes(k) && k !== key);
    const cleared = [];
    for (const k of cand) {
      if (excess <= 0) break;
      st.texts[k] = ""; st.order = st.order.filter((x) => x !== k); cleared.push(k); excess--;
    }
    return { msg, cleared };
  };

  HT.fieldText = (v, f, st) => {
    const u = (st && st.units[f.key]) || f.unit;
    switch (f.kind) {
      case "length": return HT.Format.num(v / HT.lengthFactor(u));
      case "slope":
        if (u === "%") return Math.abs(Math.abs(v) - Math.PI / 2) < 1e-12 ? "∞" : HT.Format.num(100 * Math.tan(v), Math.max(2, HT.Format.precision));
        return HT.Format.num(v * 180 / Math.PI, Math.max(2, HT.Format.precision));
      case "count": return String(HT.iround(v));
      case "number": return f.numUnit === "px" ? String(HT.iround(v)) : HT.Format.num(v, 2);
      default: return "";
    }
  };
  const trimmed = (v) => { let s = HT.Format.num(v, 6); while (s.includes(",") && (s.endsWith("0") || s.endsWith(","))) s = s.slice(0, -1); return s; };

  HT.setUnit = (m, st, key, nu) => {
    const f = HT.field(m, key);
    const old = st.units[key] || f.unit;
    st.units[key] = nu;
    const raw = trim(st.texts[key]);
    if (!raw) return;
    if (f.kind === "length") { const r = HT.Num.length(raw, HT.lengthFactor(old)); if ("value" in r) st.texts[key] = trimmed(r.value / HT.lengthFactor(nu)); }
    if (f.kind === "slope") { const r = HT.Num.slope(raw, old === "%"); if ("value" in r) st.texts[key] = nu === "%" ? trimmed(100 * Math.tan(r.value)) : trimmed(r.value * 180 / Math.PI); }
  };
  HT.setChoice = (m, st, key, v) => {
    st.texts[key] = v;
    if (!m.autofill) return;
    const auto = m.autofill(key, v, st.texts) || {};
    for (const k of Object.keys(auto)) {
      st.texts[k] = auto[k];
      if ((HT.field(m, k) || {}).kind === "length") st.units[k] = "cm";
    }
  };
  HT.toggleLock = (m, st, key, out) => {
    if (st.locks.includes(key)) { st.locks = st.locks.filter((k) => k !== key); return; }
    const f = HT.field(m, key);
    if (!has(st, key) && out && out.computed[key] != null && f) {
      st.texts[key] = HT.fieldText(out.computed[key], f, st);
      st.order = st.order.filter((k) => k !== key); st.order.push(key);
    }
    st.locks.push(key);
  };
  /// Riga della tabella → valore nel campo (nell'unità del campo, come la scrive il modulo).
  HT.applyRow = (m, st, out, i) => {
    const t = out.table;
    if (!t || !t.applyKey || i >= t.applyValues.length) return false;
    const f = HT.field(m, t.applyKey);
    st.texts[t.applyKey] = t.applyValues[i];
    if (f && (f.kind === "length" || f.kind === "slope")) st.units[t.applyKey] = f.unit;
    return true;
  };

  /// Testo per copiare o condividere: dati, risultati, tabella, avvisi.
  HT.outputText = (m, st, out) => {
    const L = [m.title, ""];
    for (const f of m.fields) {
      if (!HT.visible(st, f) || f.kind === "files") continue;
      const raw = trim(st.texts[f.key]);
      if (!raw) continue;
      let v = raw;
      if (f.kind === "toggle") { if (raw !== "1") continue; v = "sì"; }
      else if (f.kind === "length" || f.kind === "slope") v = raw + " " + (st.units[f.key] || f.unit);
      else if (f.kind === "number" && f.numUnit) v = raw + " " + f.numUnit;
      else if (f.kind === "lines") v = "\n" + raw;
      L.push(f.label + ": " + v);
    }
    L.push("");
    for (const r of out.results) L.push(r.label + ": " + r.value);
    for (const r of out.details) L.push(r.label + ": " + r.value);
    if (out.table) {
      L.push("", out.table.title, out.table.headers.join("\t"));
      for (const r of out.table.rows) L.push(r.join("\t"));
    }
    if (out.warnings.length) { L.push(""); out.warnings.forEach((w) => L.push("⚠︎ " + w)); }
    if (out.assumptions.length) { L.push(""); out.assumptions.forEach((a) => L.push("· " + a)); }
    L.push("", "Hyper+ Tools");
    return L.join("\n");
  };

  if (typeof document === "undefined") return;     // sotto node: solo il motore

  // =================== Interfaccia ===================
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} },
  };
  const U = { el: null, setTitle: null, mod: null, st: null, out: null, q: "", timer: null };

  function loadState(m) {
    const st = HT.newState(m);
    const saved = LS.get("hp.tools.v." + m.id, null);
    if (saved) {
      for (const k of Object.keys(saved.texts || {})) if (HT.field(m, k) && HT.field(m, k).kind !== "files") st.texts[k] = saved.texts[k];
      Object.assign(st.units, saved.units || {});
      st.locks = (saved.locks || []).filter((k) => HT.field(m, k));
      st.order = (saved.order || []).filter((k) => HT.field(m, k));
    }
    return st;
  }
  function saveState() {
    if (!U.mod) return;
    const texts = {};
    for (const k of Object.keys(U.st.texts)) if ((HT.field(U.mod, k) || {}).kind !== "files") texts[k] = U.st.texts[k];
    LS.set("hp.tools.v." + U.mod.id, { texts, units: U.st.units, locks: U.st.locks, order: U.st.order });
  }

  // ---------- Elenco ----------
  function row(m) {
    return '<li data-id="' + m.id + '">' + HT.iconSVG(m, 34) + '<div class="cv"><b>' + esc(m.title) + "</b><span>" + esc(m.summary) + "</span></div></li>";
  }
  function renderList() {
    U.mod = null;
    U.setTitle("Strumenti");
    const q = U.q;
    let html = '<input id="ht-q" type="search" placeholder="Cerca: scala, pendenza, parcella, 2a+p…" autocomplete="off" value="' + esc(q) + '">';
    if (trim(q)) {
      const found = HT.search(q);
      html += '<h3 class="ht-h">' + (found.length ? "Risultati" : "Nessun risultato") + '</h3><ul class="ht-list">' + found.map(row).join("") + "</ul>";
    } else {
      const rec = LS.get("hp.tools.recent", []).map(HT.module).filter((m) => m).slice(0, 5);
      if (rec.length) html += '<h3 class="ht-h">Recenti</h3><ul class="ht-list">' + rec.map(row).join("") + "</ul>";
      for (const cat of HT.categories) {
        const ms = HT.modules.filter((m) => m.category === cat);
        if (ms.length) html += '<h3 class="ht-h">' + esc(cat) + '</h3><ul class="ht-list">' + ms.map(row).join("") + "</ul>";
      }
      html += '<p class="note ht-foot">' + HT.modules.length + " strumenti, gli stessi di Hyper+ sul Mac. Funzionano anche senza rete. PDF e conversioni di immagini restano sul Mac.</p>";
    }
    U.el.innerHTML = html;
    const inp = U.el.querySelector("#ht-q");
    inp.oninput = () => {
      U.q = inp.value;
      const pos = inp.selectionStart;
      renderList();
      const n = U.el.querySelector("#ht-q"); n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) {}
    };
    U.el.querySelectorAll(".ht-list li").forEach((li) => { li.onclick = () => openModule(li.dataset.id); });
  }

  // ---------- Modulo ----------
  function openModule(id) {
    const m = HT.module(id);
    if (!m) return;
    U.mod = m; U.st = loadState(m);
    LS.set("hp.tools.recent", [id].concat(LS.get("hp.tools.recent", []).filter((x) => x !== id)).slice(0, 8));
    U.setTitle(m.title);
    U.el.innerHTML = '<p class="note ht-sum">' + esc(m.summary) + '</p><form id="ht-form" autocomplete="off"></form>' +
      '<div id="ht-out"></div><div class="ht-btns"><button type="button" id="ht-copy">Copia</button>' +
      (navigator.share ? '<button type="button" id="ht-share">Condividi</button>' : "") +
      '<button type="button" id="ht-reset" class="link">Azzera i campi</button></div><p class="msg" id="ht-msg"></p>';
    U.el.querySelector("#ht-copy").onclick = async () => {
      try { await navigator.clipboard.writeText(HT.outputText(U.mod, U.st, U.out)); say("Copiato"); } catch (_) { say("Copia non riuscita"); }
    };
    const sh = U.el.querySelector("#ht-share");
    if (sh) sh.onclick = () => navigator.share({ title: U.mod.title, text: HT.outputText(U.mod, U.st, U.out) }).catch(() => {});
    U.el.querySelector("#ht-reset").onclick = () => { LS.del("hp.tools.v." + U.mod.id); U.st = HT.newState(U.mod); buildForm(); recompute(); };
    buildForm();
    recompute();
    scrollTo(0, 0);
  }
  function say(t) { const e = U.el.querySelector("#ht-msg"); if (!e) return; e.textContent = t; clearTimeout(U.timer); U.timer = setTimeout(() => { e.textContent = ""; }, 3000); }

  function buildForm() {
    const m = U.mod, st = U.st;
    const form = U.el.querySelector("#ht-form");
    let html = "", sec = null;
    for (const f of m.fields) {
      if (f.section !== sec) {
        if (sec !== null) html += "</fieldset>";
        sec = f.section;
        html += '<fieldset class="ht-sec">' + (sec ? "<legend>" + esc(sec) + "</legend>" : "");
      }
      html += '<div class="ht-f" data-k="' + f.key + '"' + (HT.visible(st, f) ? "" : " hidden") + ">" + fieldHTML(m, st, f) + "</div>";
    }
    if (sec !== null) html += "</fieldset>";
    form.innerHTML = html;
    form.onsubmit = (e) => e.preventDefault();
    for (const f of m.fields) wire(f);
  }

  function fieldHTML(m, st, f) {
    const v = st.texts[f.key] || "";
    const id = "ht-" + f.key;
    const help = f.help ? '<small class="ht-help">' + esc(f.help) + "</small>" : "";
    const label = '<label for="' + id + '">' + esc(f.label) + "</label>";
    const lock = m.linked && m.linked.includes(f.key)
      ? '<button type="button" class="ht-lock' + (st.locks.includes(f.key) ? " on" : "") + '" aria-label="Blocca ' + esc(f.label) + '">' + (st.locks.includes(f.key) ? "🔒" : "🔓") + "</button>" : "";
    const presets = f.presets && f.presets.length
      ? '<div class="ht-pre">' + f.presets.map((p) => '<button type="button" data-v="' + esc(p) + '">' + esc(p) + "</button>").join("") + "</div>" : "";
    switch (f.kind) {
      case "choice":
        return label + '<select id="' + id + '">' + f.choices.map((c) => "<option" + (c === v ? " selected" : "") + ">" + esc(c) + "</option>").join("") + "</select>" + help;
      case "toggle":
        return '<label class="ht-tog"><input type="checkbox" id="' + id + '"' + (v === "1" ? " checked" : "") + "><span>" + esc(f.label) + "</span></label>" + help;
      case "lines":
        return label + '<textarea id="' + id + '" rows="4" spellcheck="false" placeholder="' + esc(f.example || "") + '">' + esc(v) + "</textarea>" + help +
          (f.example ? '<button type="button" class="link ht-ex">Usa l\'esempio</button>' : "");
      case "files":
        return label + '<input type="file" id="' + id + '" accept="image/*"><span class="ht-file">' + esc((st.images[f.key] || {}).name || "") + "</span>" + help;
      case "date":
        return label + '<div class="ht-in"><input id="' + id + '" inputmode="numeric" placeholder="gg/mm/aaaa" value="' + esc(v) + '"></div>' + help + presets;
      default: {
        // tastierino numerico; testo libero dove servono il segno meno o i simboli (pendenze in % o °, dislivelli, quote)
        const free = f.kind === "slope" || /negativ|quota|dislivell/i.test(f.label + " " + f.help);
        const mode = f.kind === "count" ? "numeric" : free ? "text" : "decimal";
        let unit = "";
        if (f.kind === "length" || f.kind === "slope") {
          const us = f.kind === "slope" ? ["%", "°"] : ["m", "cm", "mm"];
          const cur = st.units[f.key] || f.unit;
          unit = '<select class="ht-unit" aria-label="Unità di ' + esc(f.label) + '">' + us.map((u) => "<option" + (u === cur ? " selected" : "") + ">" + u + "</option>").join("") + "</select>";
        } else if (f.kind === "number" && f.numUnit) unit = '<span class="ht-u">' + esc(f.numUnit) + "</span>";
        return label + '<div class="ht-in"><input id="' + id + '" inputmode="' + mode + '" enterkeyhint="next" value="' + esc(v) + '">' + unit + lock + "</div>" + help + presets;
      }
    }
  }

  function wire(f) {
    const m = U.mod, st = U.st;
    const box = U.el.querySelector('.ht-f[data-k="' + f.key + '"]');
    const el = box.querySelector("#ht-" + f.key);
    const after = (relayout) => { saveState(); if (relayout) { buildForm(); } recompute(); };
    switch (f.kind) {
      case "choice": el.onchange = () => { HT.setChoice(m, st, f.key, el.value); after(true); }; break;
      case "toggle": el.onchange = () => { st.texts[f.key] = el.checked ? "1" : ""; after(true); }; break;
      case "files": el.onchange = () => loadImage(f.key, el.files && el.files[0]); break;
      case "lines": {
        el.oninput = () => { st.texts[f.key] = el.value; after(false); };
        const ex = box.querySelector(".ht-ex");
        if (ex) ex.onclick = () => { el.value = f.example; st.texts[f.key] = f.example; after(false); };
        break;
      }
      default: {
        el.oninput = () => {
          st.texts[f.key] = el.value;
          const r = HT.edited(m, st, f.key);
          if (r) {
            r.cleared.forEach((k) => { const o = U.el.querySelector("#ht-" + k); if (o) o.value = ""; });
            if (r.msg) say(r.msg);
          }
          after(false);
        };
        const u = box.querySelector(".ht-unit");
        if (u) u.onchange = () => { HT.setUnit(m, st, f.key, u.value); el.value = st.texts[f.key] || ""; after(false); };
        const lk = box.querySelector(".ht-lock");
        if (lk) lk.onclick = () => { HT.toggleLock(m, st, f.key, U.out); el.value = st.texts[f.key] || ""; lk.classList.toggle("on", st.locks.includes(f.key)); lk.textContent = st.locks.includes(f.key) ? "🔒" : "🔓"; after(false); };
      }
    }
    box.querySelectorAll(".ht-pre button").forEach((b) => {
      b.onclick = () => { st.texts[f.key] = b.dataset.v; el.value = b.dataset.v; HT.edited(m, st, f.key); after(false); };
    });
  }

  // Immagine per la palette: copia ridotta a 256 px sul telefono, l'originale non si carica da nessuna parte.
  function loadImage(key, file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    const done = (rec) => { URL.revokeObjectURL(url); U.st.images[key] = rec; buildForm(); recompute(); };
    img.onload = () => {
      const W = img.naturalWidth, H = img.naturalHeight;
      const k = Math.min(1, 256 / Math.max(W, H));
      const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      let data;
      try { data = ctx.getImageData(0, 0, w, h).data; } catch (_) { done({ name: file.name, error: true, px: [W, H] }); return; }
      done({ name: file.name || "Foto", pixels: data, w, h, px: [W, H] });
    };
    img.onerror = () => done({ name: file.name || "file", error: true, px: [0, 0] });
    img.src = url;
  }

  function recompute() {
    const m = U.mod, st = U.st;
    const out = HT.run(m, st);
    U.out = out;
    // campi: visibilità, incognite calcolate come segnaposto in vermiglio
    for (const f of m.fields) {
      const box = U.el.querySelector('.ht-f[data-k="' + f.key + '"]');
      if (!box) continue;
      const vis = HT.visible(st, f);
      if (box.hidden === vis) box.hidden = !vis;
      const el = box.querySelector("input:not([type=checkbox]):not([type=file])");
      if (!el) continue;
      const empty = trim(st.texts[f.key]) === "";
      const calc = empty && out.computed[f.key] != null && !out.error;
      el.placeholder = calc ? HT.fieldText(out.computed[f.key], f, st) : (f.kind === "date" ? "gg/mm/aaaa" : "");
      el.classList.toggle("calc", calc);
    }
    U.el.querySelector("#ht-out").innerHTML = outputHTML(out);
    U.el.querySelectorAll("#ht-out tr[data-i]").forEach((tr) => {
      tr.onclick = () => { if (HT.applyRow(m, st, U.out, +tr.dataset.i)) { saveState(); buildForm(); recompute(); } };
    });
    U.el.querySelector("#ht-copy").disabled = !(out.results.length && !out.error);
  }

  function outputHTML(o) {
    let h = "";
    if (o.error) h += '<div class="ht-err">' + esc(o.error) + "</div>";
    if (o.missing.length) h += '<div class="ht-miss">Manca: ' + esc(o.missing.join(", ")) + "</div>";
    if (!o.error && o.results.length) {
      h += '<dl class="ht-res">' + o.results.map((r) => '<div class="' + (r.highlight ? "hi" : "") + '"><dt>' + esc(r.label) + "</dt><dd>" + esc(r.value) + "</dd></div>").join("") + "</dl>";
    }
    if (o.warnings.length) h += '<ul class="ht-warn">' + o.warnings.map((w) => "<li>" + esc(w) + "</li>").join("") + "</ul>";
    if (!o.error && o.drawings.length) {
      const W = Math.max(300, Math.min(520, (U.el.clientWidth || 360)));
      h += '<div class="ht-draw">' + HT.drawingsSVG(o.drawings, W, Math.round(W * 0.62)) + "</div>";
    }
    if (!o.error && o.details.length) h += '<dl class="ht-res ht-det">' + o.details.map((r) => "<div><dt>" + esc(r.label) + "</dt><dd>" + esc(r.value) + "</dd></div>").join("") + "</dl>";
    if (!o.error && o.table) {
      const t = o.table;
      h += '<div class="ht-tab"><h4>' + esc(t.title) + "</h4><table><thead><tr>" + t.headers.map((x) => "<th>" + esc(x) + "</th>").join("") + "</tr></thead><tbody>";
      t.rows.forEach((r, i) => {
        const cls = [t.ok[i] === false ? "ko" : "", t.chosen === i ? "ch" : "", t.applyKey && i < t.applyValues.length ? "ap" : ""].join(" ").trim();
        h += "<tr" + (cls ? ' class="' + cls + '"' : "") + (t.applyKey && i < t.applyValues.length ? ' data-i="' + i + '"' : "") + ">" +
          r.map((c, j) => "<td>" + (j === 1 && t.swatches && t.swatches[i] ? '<svg class="sw" viewBox="0 0 12 12"><rect width="12" height="12" rx="3" fill="' + t.swatches[i] + '"/></svg>' : "") + esc(c) + "</td>").join("") + "</tr>";
      });
      h += "</tbody></table>" + (t.applyKey ? '<p class="note">Tocca una riga per provarla.</p>' : "") + "</div>";
    }
    if (o.formulas.length || o.assumptions.length) {
      h += '<details class="ht-more"><summary>Formule e ipotesi</summary>';
      if (o.formulas.length) h += "<ul>" + o.formulas.map((x) => "<li><code>" + esc(x) + "</code></li>").join("") + "</ul>";
      if (o.assumptions.length) h += "<ul>" + o.assumptions.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
      h += "</details>";
    }
    if (!h) h = '<p class="note">Scrivi i dati: il risultato compare qui mentre scrivi.</p>';
    return h;
  }

  root.HTUI = {
    /// el: contenitore; setTitle(testo) per l'intestazione dell'app.
    mount(el, setTitle) { U.el = el; U.setTitle = setTitle; if (U.mod) openModule(U.mod.id); else renderList(); },
    /// Indietro: dal modulo all'elenco (true); dall'elenco esce (false).
    back() { if (U.mod) { saveState(); renderList(); scrollTo(0, 0); return true; } return false; },
    open: openModule,
  };
})(typeof self !== "undefined" ? self : globalThis);
