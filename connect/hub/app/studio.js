// Hyper+ Connect — studio: da fare, pratiche, votazioni, decisioni e stampa. I dati li dà il proprio Mac al momento;
// di lavori, pratiche e decisioni il telefono tiene l'ultima copia per leggerli anche fuori.
(() => {
  "use strict";
  const HC = window.HC, { S, $ } = HC;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (text, cls, fn, icon) => { const b = el("button", cls); b.type = "button"; if (icon) b.innerHTML = HPI.svg(icon, 20); b.append((icon ? " " : "") + text); b.onclick = fn; return b; };
  const day0 = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const days = (iso) => (/^\d{4}-\d\d-\d\d$/.test(iso || "") ? Math.round((new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8)) - day0(Date.now())) / 864e5) : null);
  const itDate = (iso) => (/^\d{4}-\d\d-\d\d$/.test(iso || "") ? iso.slice(8) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : iso || "");
  const inDays = (n) => (n === 0 ? "oggi" : n === 1 ? "domani" : n > 1 ? "tra " + n + " giorni" : n === -1 ? "scaduto ieri" : "scaduto da " + -n + " giorni");
  let page = "", token = 0;
  const ui = { mine: true, team: "", closed: false, all: false };
  const PAGES = { lavori: ["Da fare", "todo", works], pratiche: ["Pratiche", "pratiche", practices], votazioni: ["Votazioni", "star", polls], decisioni: ["Decisioni", "scales", decisions], stampa: ["Stampa", "print", printing] };

  function open(p) {
    S.open = null; clearInterval(S.timer);
    page = PAGES[p] ? p : ""; token++;
    HC.show("studio", page ? PAGES[page][0] : "Studio", true);
    $("studio").innerHTML = "";
    if (page) { S.onBack = () => { open(""); return true; }; PAGES[page][2](token); } else menu(token);
  }
  const stale = (t) => t !== token || S.view !== "studio";
  async function menu(t) {
    const ul = el("ul", "rows menu"), info = {};
    Object.keys(PAGES).forEach((k) => {
      const li = el("li"), cv = el("div", "cv"); li.innerHTML = HPI.svg(PAGES[k][1], 26);
      cv.append(el("b", "", PAGES[k][0]), (info[k] = el("span", "", { lavori: "Lavori assegnati e scadenze", pratiche: "Stato e termini", votazioni: "Confronti e moodboard da votare", decisioni: "Cosa è stato deciso", stampa: "Manda un PDF a Print+ sul tuo Mac" }[k])));
      li.appendChild(cv); li.onclick = () => open(k); ul.appendChild(li);
    });
    $("studio").appendChild(ul);
    const sum = (d) => {
      if (!d || stale(t)) return;
      const m = d.todo.filter((x) => !x.fatto && x.chiId === d.me), late = m.filter((x) => days(x.entro) !== null && days(x.entro) <= 1).length;
      info.lavori.textContent = m.length + (m.length === 1 ? " assegnato a te" : " assegnati a te") + (late ? " · " + late + " entro domani" : "");
      ul.children[1].hidden = !d.sp;
      const near = d.pratiche.filter((p) => { const n = next(p); return n && n.d <= 30; }).length;
      info.pratiche.textContent = d.pratiche.filter((p) => !p.chiusa).length + " aperte" + (near ? " · " + near + " con un termine entro 30 giorni" : "");
    };
    const c = await HP.get("lavori"); sum(c && c.data);
    const f = await fetchWorks().catch(() => null); sum(f && f.data);
    const v = await HC.ask("votazioni").catch(() => null);
    if (v && !stale(t)) { const n = v.votazioni.filter((x) => !x.chiusa && !x.votato).length; info.votazioni.textContent = n ? n + (n === 1 ? " aspetta il tuo voto" : " aspettano il tuo voto") : "Niente da votare"; }
  }

  // ---------- Copia sul telefono + ciò che è ancora in coda ----------
  async function fetchWorks() {
    const data = await HC.ask("lavori"), c = { at: Date.now(), data };
    await HP.set("lavori", c);
    return c;
  }
  async function withQueue(d) {
    for (const e of await HC.Coda.list()) {
      if (e.kind !== "ask") continue;
      if (e.op === "lavoro.fatto") { const x = d.todo.find((y) => y.id === e.args.id); if (x) { x.fatto = e.args.on; x.coda = true; } }
      if (e.op === "lavoro.nuovo" && !d.todo.some((y) => y.id === e.args.id)) d.todo.push(Object.assign({ fatto: false, coda: true, chi: (d.persone.find((p) => p.id === e.args.chiId) || {}).nome || "" }, e.args));
    }
    return d;
  }
  // Mostra subito la copia del telefono, poi quella fresca del Mac.
  async function live(t, key, get, render) {
    const m = $("studio"), note = el("p", "note", "Chiedo al tuo Mac…"), box = el("div"); m.append(note, box);
    const old = await HP.get(key);
    if (old && !stale(t)) await render(box, old.data);
    try {
      const c = await get(); if (stale(t)) return;
      note.hidden = true; await render(box, c.data);
    } catch (e) { if (!stale(t)) note.textContent = HC.askWhy(e) + (old ? " Copia del " + new Date(old.at).toLocaleString("it-IT", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + "." : ""); }
  }

  // I numeri grandi in alto, come sul Mac.
  function figures(list) {
    const f = el("div", "cifre");
    list.filter(Boolean).forEach(([n, t, hot]) => { const d = el("div", hot ? "hot" : ""), s = el("span", "", t); d.append(el("b", "", String(n)), s); f.appendChild(d); });
    return f;
  }

  // ---------- Da fare ----------
  function works(t) { return live(t, "lavori", fetchWorks, (box, d) => drawWorks(box, d)); }
  async function drawWorks(box, raw) {
    const d = await withQueue(JSON.parse(JSON.stringify(raw)));
    box.innerHTML = "";
    const mine = d.todo.filter((x) => !x.fatto && x.chiId === d.me), late = d.todo.filter((x) => !x.fatto && (!ui.mine || x.chiId === d.me) && days(x.entro) < 0).length, all = d.todo.filter((x) => !x.fatto).length;
    box.appendChild(figures([[ui.mine ? mine.length : all, ui.mine ? (mine.length === 1 ? "assegnato\na te" : "assegnati\na te") : "lavori\nda fare"], late ? [late, "oltre\nla data", 1] : null]));
    const seg = el("div", "seg");
    [["Miei", true], ["Tutti", false]].forEach(([x, v]) => seg.appendChild(btn(x, ui.mine === v ? "on" : "", () => { ui.mine = v; drawWorks(box, raw); })));
    box.appendChild(seg);
    box.appendChild(btn("Nuovo lavoro", "wide", () => newWork(box, raw, d), "plusi"));
    const l = d.todo.filter((x) => !ui.mine || x.chiId === d.me);
    const g = [["Scaduti", []], ["Oggi e domani", []], ["Prossimi", []], ["Senza data", []], ["Fatti da poco", []]];
    l.sort((a, b) => (a.entro || "9").localeCompare(b.entro || "9") || a.lavoro.localeCompare(b.lavoro, "it")).forEach((x) => {
      const n = days(x.entro); g[x.fatto ? 4 : n === null ? 3 : n < 0 ? 0 : n <= 1 ? 1 : 2][1].push(x);
    });
    g.forEach(([title, rows]) => {
      if (!rows.length) return;
      box.appendChild(el("h3", "grp", title));
      const ul = el("ul", "rows works"); box.appendChild(ul);
      rows.forEach((x) => {
        const li = el("li"), c = btn("", "chk" + (x.fatto ? " on" : ""), async (e) => {
          e.stopPropagation();
          await tick(x.id, !x.fatto, x.lavoro); drawWorks(box, raw);
        });
        c.setAttribute("aria-label", x.fatto ? "Segna da fare" : "Segna fatto");
        const cv = el("div", "cv wrap"), n = days(x.entro);
        cv.append(el("b", "", x.lavoro || "Senza titolo"), el("span", !x.fatto && n !== null && n <= 1 ? "hot" : "", [x.progetto, ui.mine ? "" : x.chi || "di nessuno", x.fatto || n === null ? "" : inDays(n), x.coda ? "in coda" : ""].filter(Boolean).join(" · ")));
        if (x.note) cv.appendChild(el("span", "sub", x.note));
        li.append(c, cv); ul.appendChild(li);
      });
    });
    if (!l.length) box.appendChild(el("p", "empty", ui.mine ? "Niente assegnato a te." : "Nessun lavoro da fare."));
  }
  // una sola voce in coda per lavoro: conta l'ultima scelta
  async function tick(id, on, label) {
    for (const e of await HC.Coda.list()) if (e.kind === "ask" && e.op === "lavoro.fatto" && e.args.id === id) await HP.q.del("out", e.id);
    await HC.enqueue({ kind: "ask", op: "lavoro.fatto", args: { id, on }, label: (on ? "Fatto: " : "Da rifare: ") + label });
  }
  function newWork(box, raw, d) {
    box.innerHTML = "";
    const f = el("div", "form"), I = (ph, type) => { const i = el(type === "area" ? "textarea" : "input", "field"); i.placeholder = ph; if (type === "date") i.type = "date"; f.appendChild(i); return i; };
    const sel = (list, v) => { const s = el("select", "field"); list.forEach((x) => { const o = document.createElement("option"); o.value = x.id; o.textContent = x.nome; o.selected = x.id === v; s.appendChild(o); }); f.appendChild(s); return s; };
    const lab = (x) => f.appendChild(el("label", "lab", x));
    const w = I("Cosa c'è da fare"), p = I("Progetto (facoltativo)");
    lab("Entro"); const e = I("", "date");
    let team = null, who;
    if (d.team.length > 1) { lab("Dipartimento"); team = sel(d.team, d.team[0].id); team.onchange = () => people(); }
    lab("Assegnato a"); who = sel([], "");
    const people = () => { const tm = team ? team.value : d.team[0].id; who.innerHTML = ""; [{ id: "", nome: "Nessuno" }].concat(d.persone.filter((x) => x.team.includes(tm))).forEach((x) => { const o = document.createElement("option"); o.value = x.id; o.textContent = x.id === d.me ? x.nome + " (tu)" : x.nome; o.selected = x.id === d.me; who.appendChild(o); }); };
    people();
    const n = I("Note (facoltative)", "area"); n.rows = 2;
    f.appendChild(btn("Aggiungi", "p wide", async () => {
      const text = w.value.trim(); if (!text) { w.focus(); return; }
      if (await HC.enqueue({ kind: "ask", op: "lavoro.nuovo", args: { id: crypto.randomUUID().toUpperCase(), lavoro: text, progetto: p.value.trim(), entro: e.value, chiId: who.value, team: team ? team.value : d.team[0].id, note: n.value.trim() }, label: "Nuovo lavoro: " + text })) drawWorks(box, raw);
    }));
    f.appendChild(btn("Annulla", "link", () => drawWorks(box, raw)));
    box.appendChild(f); w.focus();
  }

  // ---------- Pratiche (sola lettura) ----------
  function next(p) {
    if (p.chiusa) return null;
    const l = [["Integrazioni entro", p.integraEntro], ["Fine lavori", p.fine], ["Inizio lavori entro", p.inizioEntro], ["Consegna", p.consegna]].map(([t, v]) => ({ t, v, d: days(v) })).filter((x) => x.d !== null && (x.d >= 0 || x.t !== "Consegna")).sort((a, b) => a.d - b.d);
    return l[0] || null;
  }
  function practices(t) { return live(t, "lavori", fetchWorks, (box, d) => drawPractices(box, d)); }
  const RET = { "Depositata": "dep", "Integrazione richiesta": "int", "Sospesa": "int", "Rilasciata": "ril", "Lavori in corso": "lav", "Fine lavori": "fin", "Archiviata": "fin" };   // retino di ogni stato, come sul Mac
  function drawPractices(box, d) {
    box.innerHTML = "";
    if (!d.sp) { box.appendChild(el("p", "empty", "Il registro pratiche è di Signorotto + Partners.")); return; }
    const q = el("input", "field"); q.type = "search"; q.placeholder = "Cerca nome, progetto, stato"; q.value = ui.q || ""; box.appendChild(q);
    const seg = el("div", "seg"), ul = el("ul", "rows"), no = el("p", "empty", "Nessuna pratica.");
    const open = d.pratiche.filter((p) => !p.chiusa), wait = open.filter((p) => p.attende).length, cons = open.map((p) => days(p.consegna)).filter((x) => x !== null && x >= 0).sort((a, b) => a - b)[0];
    box.prepend(figures([[open.length, open.length === 1 ? "pratica\naperta" : "pratiche\naperte"], wait ? [wait, wait === 1 ? "integrazione\nrichiesta" : "integrazioni\nrichieste", 1] : null, cons !== undefined && cons <= 14 ? [cons, "giorni alla\nconsegna", cons <= 7] : null]));
    const fill = () => {
      ui.q = q.value; seg.innerHTML = ""; ul.innerHTML = "";
      [["Aperte", false], ["Tutte", true]].forEach(([x, v]) => seg.appendChild(btn(x, ui.closed === v ? "on" : "", () => { ui.closed = v; fill(); })));
      const k = q.value.trim().toLowerCase();
      const l = d.pratiche.filter((p) => (ui.closed || !p.chiusa) && (!k || [p.nome, p.progetto, p.tipo, p.stato, p.note].join(" ").toLowerCase().includes(k)))
        .sort((a, b) => ((next(a) || { d: 1e6 }).d - (next(b) || { d: 1e6 }).d) || (a.nome || "").localeCompare(b.nome || "", "it"));
      l.forEach((p) => {
        const li = el("li"), cv = el("div", "cv wrap"), n = next(p);
        cv.append(el("b", "", [p.nome, p.progetto].filter(Boolean).join(" · ") || "Senza nome"), el("span", "", [p.tipo, p.stato].filter(Boolean).join(" · ") || "stato non indicato"));
        if (n) cv.appendChild(el("span", n.d <= 7 ? "hot" : "", n.t + " " + itDate(n.v) + " · " + inDays(n.d)));
        if (p.attende && !p.integraEntro) cv.appendChild(el("span", "hot", "Manca il termine delle integrazioni"));
        const from = days(n && n.t === "Fine lavori" ? p.inizio || p.deposito : n && n.t === "Inizio lavori entro" ? p.approvazione : p.deposito);
        if (n && from !== null && from < 0) {   // la barra del Mac: pieno il tempo passato, chiaro quello che resta
          const bar = el("i", "bar" + (n.d <= 7 || n.t === "Integrazioni entro" ? " hot" : "")), in_ = el("i");
          in_.style.width = Math.max(2, Math.min(100, 100 * -from / Math.max(1, n.d - from))) + "%"; bar.appendChild(in_); cv.appendChild(bar);
        }
        li.append(el("i", "ret " + (RET[p.stato] || "")), cv); li.onclick = () => one(p); ul.appendChild(li);
      });
      no.hidden = l.length > 0;
    };
    const one = (p) => {
      box.innerHTML = ""; $("title").textContent = p.nome || "Pratica";
      const old = S.onBack; S.onBack = () => { S.onBack = old; $("title").textContent = "Pratiche"; drawPractices(box, d); return true; };
      const dl = el("dl", "sheet-dl");
      [["Progetto", p.progetto], ["Titolo", p.tipo], ["Stato", p.stato], ["Deposito", itDate(p.deposito)], ["Integrazioni entro", itDate(p.integraEntro)], ["Rilascio / approvazione", itDate(p.approvazione)], ["Inizio lavori entro", itDate(p.inizioEntro)], ["Inizio lavori", itDate(p.inizio)],
        ["Fine lavori", itDate(p.fine)], ["Varianti successive", p.varianti], ["Consegna", [itDate(p.consegna), p.ora].filter(Boolean).join(" ")], ["Elaborati fatti/totali", p.elaborati], ["Note", p.note]].forEach(([a, b]) => {
        if (!b) return;
        const dd = el("dd", a === "Stato" ? "stato" : "", b); if (a === "Stato") dd.prepend(el("i", "ret " + (RET[b] || "")));
        dl.append(el("dt", "", a), dd);
      });
      box.appendChild(dl); box.appendChild(el("p", "note", "Si modificano dal Mac."));
    };
    q.oninput = fill; box.append(seg, ul, no); fill();
  }

  // ---------- Decisioni (sola lettura) ----------
  function decisions(t) {
    return live(t, "decisioni", async () => { const c = { at: Date.now(), data: await HC.ask("decisioni") }; await HP.set("decisioni", c); return c; }, (box, d) => {
      box.innerHTML = "";
      const q = el("input", "field"); q.type = "search"; q.placeholder = "Cerca voce, testo, pratica"; box.appendChild(q);
      const seg = el("div", "seg"), ul = el("ul", "rows"), no = el("p", "empty", "Nessuna decisione registrata.");
      const fill = () => {
        seg.innerHTML = ""; ul.innerHTML = "";
        [["In vigore", false], ["Storico", true]].forEach(([x, v]) => seg.appendChild(btn(x, ui.all === v ? "on" : "", () => { ui.all = v; fill(); })));
        const k = q.value.trim().toLowerCase(), l = d.decisioni.filter((x) => (ui.all || x.vigore) && (!k || [x.voce, x.testo, x.pratica, x.conv].join(" ").toLowerCase().includes(k)));
        l.forEach((x) => {
          const li = el("li"), cv = el("div", "cv wrap");
          cv.append(el("b", "", x.voce), el("span", "txt", x.testo), el("span", "sub", [new Date(x.data).toLocaleDateString("it-IT"), x.chi, x.pratica, x.conv, x.vigore ? "" : x.stato].filter(Boolean).join(" · ")));
          if (!x.vigore) li.className = "old";
          li.appendChild(cv); ul.appendChild(li);
        });
        no.hidden = l.length > 0;
      };
      q.oninput = fill; box.append(seg, ul, no); fill();
    });
  }

  // ---------- Votazioni ----------
  const LET = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const pics = new Map();
  async function pic(id, i) {
    const k = id + "/" + i;
    if (!pics.has(k)) {
      if (pics.size > 24) { const o = pics.keys().next().value; URL.revokeObjectURL(await pics.get(o).catch(() => "")); pics.delete(o); }
      const p = HC.ask("votazione.foto", { id, i }).then((r) => { if (!r.jpg) throw new Error(r.errore || "immagine non disponibile"); return URL.createObjectURL(new Blob([HP.unb64u(r.jpg)], { type: "image/jpeg" })); });
      p.catch(() => pics.delete(k)); pics.set(k, p);
    }
    return pics.get(k);
  }
  function shot(id, i, cls) { const f = el("div", "pic " + (cls || "")), im = el("img"); im.alt = ""; f.appendChild(im); pic(id, i).then((u) => { im.src = u; }, () => { f.appendChild(el("span", "note", "Immagine non arrivata")); }); return f; }
  async function polls(t) {
    const m = $("studio"), note = el("p", "note", "Chiedo al tuo Mac…"), ul = el("ul", "rows"); m.append(note, ul);
    let r; try { r = await HC.ask("votazioni"); } catch (e) { if (!stale(t)) note.textContent = HC.askWhy(e); return; }
    if (stale(t)) return;
    note.hidden = true;
    r.votazioni.forEach((v) => {
      const li = el("li"), cv = el("div", "cv wrap");
      cv.append(el("b", "", v.titolo || "Senza titolo"), el("span", !v.chiusa && !v.votato ? "hot" : "", (v.tipo === "match" ? "Moodboard" : "Confronto") + " · " + v.chi + " · " + (v.chiusa || v.votato ? v.stato : "da votare")));
      li.appendChild(cv); li.onclick = () => poll(v); ul.appendChild(li);
    });
    if (!r.votazioni.length) m.appendChild(el("p", "empty", "Nessuna votazione."));
  }
  async function vote(v, args, again) {
    let r; try { r = await HC.ask("voto", Object.assign({ id: v.id }, args)); } catch (e) { alert(HC.askWhy(e)); return false; }
    if (r.errore) { alert(r.errore); return false; }
    again(r.votazione); return true;
  }
  function poll(v) {
    token++; const m = $("studio"); m.innerHTML = ""; $("title").textContent = v.titolo || "Votazione";
    S.onBack = () => { open("votazioni"); return true; };
    m.appendChild(el("p", "note", [v.stato, v.buio && !v.visibile ? "nessuno vede i voti finché non hanno votato tutti" : ""].filter(Boolean).join(" · ")));
    const can = !v.chiusa && !v.fuori;
    if (v.fuori) m.appendChild(el("p", "note", "Non sei tra chi vota."));
    if (v.tipo === "match") return can && !v.votato ? cards(v, m) : board(v, m);
    if (v.voci && v.voci.length) return aspects(v, m, can);
    const tot = v.esito && v.esito.voti ? v.esito.voti.reduce((a, b) => a + b, 0) : 0;
    for (let i = 0; i < v.n; i++) {
      const c = el("div", "opt" + (v.mio && v.mio.scelta === i ? " on" : "")); c.appendChild(shot(v.id, i));
      const h = el("div", "opt-h"); h.appendChild(el("b", "", LET[i] + (v.nomi[i] ? " · " + v.nomi[i] : "")));
      if (v.visibile && v.esito) h.appendChild(el("span", "", v.esito.voti[i] + (tot ? " su " + tot : "")));
      if (can) h.appendChild(btn(v.mio && v.mio.scelta === i ? "Scelta" : "Scegli " + LET[i], v.mio && v.mio.scelta === i ? "p small" : "small", () => vote(v, { scelta: i }, poll)));
      c.appendChild(h); m.appendChild(c);
    }
  }
  function aspects(v, m, can) {
    const strip = el("div", "strip"); for (let i = 0; i < v.n; i++) { const c = el("div", "opt"); c.append(shot(v.id, i), el("b", "", LET[i] + (v.nomi[i] ? " · " + v.nomi[i] : ""))); strip.appendChild(c); }
    m.appendChild(strip);
    v.voci.forEach((a, k) => {
      const b = el("div", "asp"), mine = v.mio && v.mio.voci ? v.mio.voci[k] : -1, r = v.visibile && v.esito ? v.esito.voci[k] : null; b.appendChild(el("b", "", a));
      const g = el("div", "seg"); for (let i = 0; i < v.n; i++) { const x = btn(LET[i], mine === i ? "on" : "", () => can && vote(v, { voce: k, immagine: i }, poll)); x.disabled = !can; g.appendChild(x); }
      b.appendChild(g); if (r) b.appendChild(el("span", "note", r.pari ? r.pari : "Vince " + LET[r.immagine] + " con " + r.voti + " su " + r.su)); m.appendChild(b);
    });
    if (can) m.appendChild(el("p", "note", "La porzione dell'immagine si indica solo dal Mac: da qui vale l'immagine intera."));
  }
  const MK = [[-1, "Scarta"], [3, "Da vedere meglio"], [1, "Mi piace"], [2, "Preferita"]];
  function cards(v, m) {
    const g = v.mio && v.mio.giudizi && v.mio.giudizi.length === v.n ? v.mio.giudizi.slice() : Array(v.n).fill(0), box = el("div"); m.appendChild(box);
    let i = g.indexOf(0), busy = false;
    const go = () => {
      box.innerHTML = ""; if (i < 0 || i >= v.n) return;
      box.append(el("p", "note", (i + 1) + " di " + v.n + (v.nomi[i] ? " · " + v.nomi[i] : "")), shot(v.id, i, "big"));
      const r = el("div", "tiles two");
      MK.forEach(([k, t]) => r.appendChild(btn(t, g[i] === k ? "p" : "", async () => {
        if (busy) return; busy = true; const old = g[i]; g[i] = k; const last = !g.includes(0);
        const ok = await vote(v, { giudizi: g }, (nv) => { if (last) poll(nv); }); busy = false;
        if (!ok) { g[i] = old; return; } if (!last) { i = g.indexOf(0, i + 1) >= 0 ? g.indexOf(0, i + 1) : g.indexOf(0); go(); }
      })));
      box.appendChild(r); if (i > 0) box.appendChild(btn("Torna alla precedente", "link", () => { i--; go(); }));
      const n = g.indexOf(0, i + 1); if (n > 0) pic(v.id, n).catch(() => {});
    };
    go();
  }
  function board(v, m) {
    const g = el("div", "grid"), l = v.visibile && v.esito ? v.esito.righe : Array.from({ length: v.n }, (_, i) => ({ i }));
    l.forEach((r) => { const c = el("div", "opt"), mine = v.mio && v.mio.giudizi ? (MK.find((x) => x[0] === v.mio.giudizi[r.i]) || [])[1] : ""; c.appendChild(shot(v.id, r.i)); c.appendChild(el("span", "sub", [r.consenso !== undefined ? r.consenso + "% di consenso" : "", mine ? "tu: " + mine.toLowerCase() : ""].filter(Boolean).join(" · "))); g.appendChild(c); });
    m.appendChild(g);
  }

  // ---------- Stampa ----------
  async function printing(t) {
    const m = $("studio"), i = el("input"); i.type = "file"; i.multiple = true; i.hidden = true; i.id = "print-pick"; i.accept = "application/pdf,image/*";
    m.append(i, el("p", "", "Scegli un PDF o un'immagine: arriva sul tuo Mac e si apre in Print+, dove scegli stampante, formato e scala."), btn("Scegli il file", "p wide", () => i.click(), "print"),
      el("p", "note", "Dalla posta o da un'altra app: salva prima il file in File, poi sceglilo qui. Fuori studio resta in coda e si apre quando torni."));
    const ul = el("ul", "rows"); m.appendChild(ul);
    const list = async () => { const l = (await HC.Coda.list()).filter((e) => /^Stampa~/.test(e.name || "")); if (stale(t)) return; ul.innerHTML = ""; l.forEach((e) => { const li = el("li"), c = el("div", "cv"); c.append(el("b", "", e.name.slice(7)), el("span", "", e.err || "in coda")); li.appendChild(c); ul.appendChild(li); }); };
    i.onchange = async () => {
      const f = Array.from(i.files || []); i.value = ""; if (!S.me) return alert("Apri Hyper+ una volta in studio, poi potrai stampare da qui.");
      for (const x of f) {
        if (!/\.(pdf|jpe?g|png|tiff?|heic|heif|gif|bmp|webp)$/i.test(x.name)) { alert("«" + x.name + "»: si stampano solo PDF e immagini."); continue; }
        await HC.queueFile(x, "m:" + S.me, "Stampa~");
      }
      await list();
    };
    printing.list = list; list();
  }
  function flushed() {
    if (S.view !== "studio") return;
    if (page === "stampa" && printing.list) printing.list();
    if (page === "lavori" && !document.querySelector("#studio .form")) open("lavori");
  }
  window.HCStudio = { open, flushed };
})();
