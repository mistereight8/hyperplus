// Hyper+ Connect — app per iPhone e Android (PWA). Nessuna dipendenza, nessun dato fuori dal telefono e dal Hub.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const S = { dev: null, key: null, me: "", persons: {}, convs: [], open: null, online: true, timer: null, busy: false, onBack: null };
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(navigator.userAgent);
  const standalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

  // ---------- Viste ----------
  function show(view, title, back) {
    document.querySelectorAll("main").forEach((m) => { m.hidden = m.id !== view; });
    S.view = view; S.onBack = null;
    $("title").innerHTML = "";
    if (title) $("title").textContent = title; else $("title").innerHTML = "Hyper<b>+</b>";
    $("back").hidden = !back;
    $("b-ring").hidden = true;
    $("b-knock").hidden = true;
  }
  function setupStep(step) {
    show("setup");
    ["s-install", "s-pair", "s-notif"].forEach((s) => { $(s).hidden = s !== step; });
  }
  function setOnline(on) {
    S.online = on;
    $("net").hidden = on;
    $("chat-off").hidden = on;
  }

  // ---------- Chiamate al Hub ----------
  const offline = (e) => e.status === undefined;      // nessuna risposta: rete assente o NAS non raggiungibile
  const why = (e, text) => (offline(e) ? text : e.message);
  function bad(status, msg) { const e = new Error(msg); e.status = status; return e; }
  async function api(method, path, body, ms) {
    const r = await HP.signedFetch("", S.dev.id, S.key, method, path, body, ms);
    if (r.status === 401) {
      const e = await r.json().catch(() => ({}));
      if (/sconosciuto|revocato/.test(e.error || "")) { await forget(); throw bad(401, "Questo telefono è stato scollegato dal Mac."); }
      throw bad(401, e.error || "Richiesta rifiutata");
    }
    if (!r.ok) throw bad(r.status, (await r.json().catch(() => ({}))).error || "Errore " + r.status);
    return r;
  }
  const apiJSON = async (m, p, b, ms) => (await api(m, p, b, ms)).json();
  // Domanda al proprio Mac: passa dal Hub, che non ne tiene copia.
  const ask = (op, args, id) => apiJSON("POST", "/v1/ask", { id: id || crypto.randomUUID(), op, args: args || {} }, 32000);
  const askWhy = (e) => (offline(e) ? "Fuori studio: qui serve il Wi-Fi dello studio."
    : e.status === 409 ? "Il tuo Mac non è in ascolto: dev'essere acceso, con Hyper+ aperto e aggiornato." : e.status === 504 ? "Il tuo Mac non ha risposto: forse è in stop." : e.message);

  // ---------- Avvio ----------
  async function start() {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
    navigator.serviceWorker && navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data && e.data.type === "push") refresh();
      if (e.data && e.data.type === "open") { if (e.data.v) window.HCStudio.open(e.data.v); else openByTag(e.data.c); }
    });
    if (isIOS && !standalone()) { setupStep("s-install"); return; }
    if (isAndroid && !standalone()) $("s-install-android").hidden = false;
    S.dev = await HP.get("dev");
    if (!S.dev) { setupStep("s-pair"); return; }
    S.key = await HP.deviceKey();
    if ("Notification" in window && Notification.permission === "default" && !(await HP.get("notifSkip"))) { setupStep("s-notif"); return; }
    await home();
    const par = new URLSearchParams(location.search), tag = par.get("c"), view = par.get("v");
    if (tag || view) { history.replaceState(null, "", "./"); if (view) window.HCStudio.open(view); else openByTag(tag); }
  }

  // ---------- Associazione ----------
  function deviceName() {
    if (/iPhone/.test(navigator.userAgent)) return "iPhone";
    if (isIOS) return "iPad";
    if (isAndroid) return "Android";
    return "Browser";
  }
  async function pair() {
    const code = $("code").value.replace(/\D/g, "");
    if (code.length !== 6) { $("pair-msg").textContent = "Il codice ha 6 cifre."; return; }
    $("b-pair").disabled = true; $("pair-msg").textContent = "";
    try {
      S.key = await HP.deviceKey();
      const pub = await HP.publicRaw(S.key);
      const r = await fetch("/v1/pair/claim", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, pub: HP.b64u(pub), name: deviceName() }) });
      const out = await r.json();
      if (!r.ok) throw new Error(out.error === "codice non valido o scaduto" ? "Codice errato o scaduto: chiedine uno nuovo al Mac." : out.error);
      $("fp").textContent = out.fingerprint; $("pair-wait").hidden = false;
      const until = Date.now() + 4 * 60 * 1000;
      while (Date.now() < until) {
        await new Promise((ok) => setTimeout(ok, 2000));
        const s = await fetch("/v1/pair/status?id=" + encodeURIComponent(out.pairId), { cache: "no-store" });
        if (s.status === 404) throw new Error("Richiesta scaduta: ricomincia dal Mac.");
        const st = await s.json();
        if (st.state === "refused") throw new Error("Il Mac ha rifiutato il collegamento.");
        if (st.state === "done") {
          S.dev = { id: st.device, owner: st.owner };
          await HP.set("dev", S.dev);
          setupStep("Notification" in window ? "s-notif" : null);
          if (!("Notification" in window)) await home();
          return;
        }
      }
      throw new Error("Nessuna conferma dal Mac: riprova.");
    } catch (e) {
      $("pair-msg").textContent = e instanceof TypeError ? "Hub non raggiungibile: devi essere sul Wi-Fi dello studio." : e.message;
      $("pair-wait").hidden = true;
    } finally { $("b-pair").disabled = false; }
  }

  // ---------- Notifiche ----------
  async function enableNotifications(msgEl) {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") throw new Error("Notifiche non consentite: attivale in Impostazioni → Notifiche → Hyper+.");
      const caps = await (await fetch("/v1/caps", { cache: "no-store" })).json();
      if (!caps.vapid) throw new Error("Notifiche non attive sul Hub.");
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      const want = HP.b64u(HP.unb64u(caps.vapid));
      if (sub && sub.options && sub.options.applicationServerKey && HP.b64u(sub.options.applicationServerKey) !== want) { await sub.unsubscribe(); sub = null; }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: HP.unb64u(caps.vapid) });
      await apiJSON("POST", "/v1/push/subscribe", sub.toJSON());
      await HP.set("notif", "on");
      return true;
    } catch (e) {
      if (msgEl) msgEl.textContent = e instanceof TypeError ? "Hub non raggiungibile: devi essere sul Wi-Fi dello studio." : e.message;
      return false;
    }
  }

  // ---------- Elenco conversazioni ----------
  function convTitle(c) {
    if (c.conv.startsWith("m:")) return "Il mio Mac";
    if (c.name) return c.name;
    if (c.conv === "all") return "Tutti";
    if (c.conv.startsWith("d:")) {
      const [a, b] = c.conv.slice(2).split("|");
      const other = a === S.me ? b : a;
      return S.persons[other] || other;
    }
    return "Gruppo";
  }
  const initials = (t) => (t.match(/\p{L}/gu) || ["?"]).slice(0, 2).join("").toUpperCase();

  async function refresh() {
    if (S.busy) return;
    S.busy = true;
    try {
      const out = await apiJSON("GET", "/v1/convs", undefined, 8000);
      S.me = out.me; S.persons = out.persons || {}; S.convs = out.convs || [];
      // "Il mio Mac" c'è sempre: serve per mandare foto e appunti al proprio Mac.
      if (!S.convs.some((c) => c.conv === "m:" + S.me)) S.convs.unshift({ conv: "m:" + S.me, tag: "", lastSeq: 0, read: 0, unread: 0, members: [S.me] });
      await HP.set("cache", { me: S.me, persons: S.persons, convs: S.convs });
      setOnline(true);
    } catch (e) {
      const c = await HP.get("cache");
      if (c) { S.me = c.me; S.persons = c.persons; S.convs = c.convs; }
      setOnline(false);
    } finally { S.busy = false; }
    // Fuori studio: i testi arrivati con le notifiche contano come nuovi.
    const inbox = await HP.range("inbox", ["", 0], ["\uffff", Infinity]);
    const total = S.convs.reduce((n, c) => {
      const extra = S.online ? 0 : inbox.filter((i) => i.c === c.tag && i.s > c.lastSeq).length;
      c._unread = c.unread + extra;
      c._preview = (inbox.filter((i) => i.c === c.tag).pop() || {});
      return n + c._unread;
    }, 0);
    if (navigator.setAppBadge) { try { total ? navigator.setAppBadge(total) : navigator.clearAppBadge(); } catch (_) {} }
    if (S.online) Coda.flush();
    if (!$("list").hidden) { renderList(); codaBar(); }
    if (S.open && !$("chat").hidden) await loadChat(false);
  }

  function renderList() {
    const ul = $("convs");
    ul.innerHTML = "";
    const pin = (c) => (c.conv.startsWith("m:") ? 1 : 0);
    const items = S.convs.slice().sort((a, b) => pin(b) - pin(a) || (b._preview.at || 0) - (a._preview.at || 0) || b.lastSeq - a.lastSeq);
    items.forEach((c) => {
      const li = document.createElement("li");
      const t = convTitle(c);
      li.innerHTML = '<div class="av"></div><div class="cv"><b></b><span></span></div>';
      li.querySelector(".av").textContent = c.conv.startsWith("m:") ? "Mac" : t === "Tutti" ? "+" : initials(t);
      if (c.conv.startsWith("m:")) li.className = "mine";
      li.querySelector("b").textContent = t;
      const p = c._preview;
      li.querySelector("span").textContent = p.s ? (p.f && !c.conv.startsWith("d:") ? p.f + ": " : "") + HP.notifBody(p)
        : c.conv.startsWith("m:") ? "Foto, video e appunti verso il tuo Mac" : "";
      if (c._unread) { const b = document.createElement("span"); b.className = "badge"; b.textContent = c._unread; li.appendChild(b); }
      li.onclick = () => openConv(c.conv);
      ul.appendChild(li);
    });
    $("no-convs").hidden = items.length > 0;
  }

  // ---------- Nuovo messaggio: chat a due con una persona dello studio ----------
  function directConv(other) { return "d:" + [S.me, other].sort().join("|"); }

  function people() {
    S.open = null;
    clearInterval(S.timer);
    show("people", "Nuovo messaggio", true);
    const ul = $("people-list");
    ul.innerHTML = "";
    const ids = Object.keys(S.persons).filter((id) => id !== S.me)
      .sort((a, b) => (S.persons[a] || "").localeCompare(S.persons[b] || "", "it"));
    ids.forEach((id) => {
      const li = document.createElement("li");
      li.innerHTML = '<div class="av"></div><div class="cv"><b></b></div>';
      li.querySelector(".av").textContent = initials(S.persons[id] || "?");
      li.querySelector("b").textContent = S.persons[id] || id;
      li.onclick = () => {
        const conv = directConv(id);
        if (!S.convs.some((c) => c.conv === conv)) S.convs.push({ conv, tag: "", lastSeq: 0, read: 0, unread: 0, members: [S.me, id].sort(), _unread: 0, _preview: {} });
        openConv(conv);
      };
      ul.appendChild(li);
    });
    $("no-people").hidden = ids.length > 0;
  }

  async function home() {
    S.open = null;
    show("list");
    renderList(); codaBar();
    await refresh();
    clearInterval(S.timer);
    S.timer = setInterval(() => document.visibilityState === "visible" && refresh(), 15000);
    await gameHere();
  }
  // Il gioco sta sul NAS: il pulsante c'è solo quando il NAS risponde e lo ha.
  async function gameHere() {
    let ok = false;
    try { const r = await fetch("/nfc/versione", { cache: "no-store" }); ok = r.ok && /^[0-9a-f]{12}$/.test((await r.text()).trim()); } catch (e) { /* fuori studio */ }
    $("b-game").hidden = !ok;
    return ok;
  }
  // replace: senza una pagina precedente lo scorrimento dal bordo dell'iPhone non butta fuori dall'incontro
  async function game() { if (await gameHere()) location.replace("/nfc/"); }

  // ---------- Conversazione ----------
  function openByTag(tag) {
    const c = S.convs.find((x) => x.tag === tag);
    if (c) openConv(c.conv);
  }

  async function openConv(conv) {
    S.open = conv;
    const c = S.convs.find((x) => x.conv === conv) || { conv };
    show("chat", convTitle(c), true);
    $("b-ring").hidden = conv.startsWith("m:");
    $("b-knock").hidden = !conv.startsWith("d:");
    clearQuote();
    $("msgs").innerHTML = "";
    await loadChat(true);
    clearInterval(S.timer);
    S.timer = setInterval(() => document.visibilityState === "visible" && loadChat(false), 4000);
  }

  async function loadChat(scroll) {
    const conv = S.open;
    let cached = await HP.range("msgs", [conv, 0], [conv, Infinity]);
    let last = cached.length ? cached[cached.length - 1].seq : 0;
    if (S.online) {
      try {
        for (let i = 0; i < 20; i++) {
          const out = await apiJSON("GET", "/v1/messages?conv=" + encodeURIComponent(conv) + "&after=" + last);
          if (!out.messages.length) break;
          await HP.putAll("msgs", out.messages);
          cached = cached.concat(out.messages);
          last = out.messages[out.messages.length - 1].seq;
          if (last >= out.lastSeq) break;
        }
        setOnline(true);
      } catch (e) { setOnline(false); }
    }
    const c = S.convs.find((x) => x.conv === conv) || {};
    const pushed = c.tag ? (await HP.range("inbox", [c.tag, last + 1], [c.tag, Infinity])) : [];
    if (S.open !== conv) return;
    renderMsgs(cached, pushed, scroll, (await Coda.list()).filter((e) => e.conv === conv && !e.sid));
    if (S.online && last > (c.read || 0)) {
      apiJSON("POST", "/v1/read", { conv, upTo: last }).then(() => { c.read = last; c.unread = 0; }).catch(() => {});
      closeNotifications(c.tag);
    }
  }

  async function closeNotifications(tag) {
    try {
      const reg = await navigator.serviceWorker.ready;
      (await reg.getNotifications({ tag })).forEach((n) => n.close());
    } catch (_) {}
  }

  const fmtTime = (ms) => new Date(ms).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  const fmtDay = (ms) => new Date(ms).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
  const fmtSize = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  // Aggiornamenti (modifica, eliminazione, reazioni, fissati, "Ricevuto"): si applicano nell'ordine delle sequenze.
  function applyUpdates(msgs) {
    const byId = new Map(), list = [];
    for (const m of msgs) {
      if (m.kind !== "update") { const c = Object.assign({}, m, { reactions: {}, ackBy: [] }); byId.set(m.id, c); list.push(c); continue; }
      const t = byId.get(m.ref);
      if (!t) continue;
      switch (m.op) {
        case "edit": if (m.from === t.from && !t.deleted) { t.text = m.text; t.edited = true; } break;
        case "delete": if (m.from === t.from) { t.deleted = true; t.text = ""; t.file = null; } break;
        case "react": {
          const r = (t.reactions[m.text] || []).filter((x) => x !== m.from);
          if (m.on) r.push(m.from);
          if (r.length) t.reactions[m.text] = r; else delete t.reactions[m.text];
          break;
        }
        case "pin": t.pinned = !!m.on; break;
        case "askack": if (m.from === t.from) t.askAck = !!m.on; break;
        case "ack": if (m.from !== t.from && !t.ackBy.includes(m.from)) t.ackBy.push(m.from); break;
      }
    }
    return list;
  }
  const REACT = ["👍", "✅", "👀", "❤️", "😂", "🙏", "🔥", "🎉"];
  const emojiShow = (e) => (e === "nutria" ? "🦫" : e);

  // Un nuovo giorno: numero grande nella colonna degli orari, giorno e mese accanto al filo.
  function dayHead(li, ms) {
    const d = new Date(ms), t = new Date(), y = new Date(Date.now() - 864e5), is = (a) => a.toDateString() === d.toDateString();
    const n = document.createElement("b"), s = document.createElement("span");
    n.textContent = d.getDate(); s.textContent = d.toLocaleDateString("it-IT", { month: "long" });
    li.append(n, (is(t) ? "oggi, " : is(y) ? "ieri, " : "") + d.toLocaleDateString("it-IT", { weekday: "long" }), s);
  }
  function renderMsgs(msgs, pushed, scroll, queued) {
    const ol = $("msgs");
    const atBottom = ol.lastElementChild ? (innerHeight + scrollY >= document.body.scrollHeight - 80) : true;
    ol.innerHTML = "";
    let day = "";
    const add = (m, cls) => {
      const d = m.date ? fmtDay(m.date) : "";
      if (d && d !== day) { day = d; const s = document.createElement("li"); s.className = "day"; dayHead(s, m.date); ol.appendChild(s); }
      const li = document.createElement("li");
      li.className = cls;
      ol.appendChild(li);
      return li;
    };
    const list = applyUpdates(msgs);
    S.view_msgs = new Map(list.map((m) => [m.id, m]));
    const conv = S.convs.find((x) => x.conv === S.open) || {};
    const others = (conv.members || []).filter((x) => x !== S.me);
    const first = (S.persons[S.me] || "").split(/\s+/)[0].toLowerCase();
    list.forEach((m) => {
      if (m.file && /^Sopralluogo~/.test(m.file.name)) return;      // pezzi di un sopralluogo: si vedono nella loro sezione
      const mine = m.from === S.me;
      if (m.kind === "ring" || m.kind === "knock") {
        const sys = add(m, "sys");
        sys.innerHTML = HPI.svg(m.kind === "ring" ? "bell" : "knock", 15);
        sys.append(" " + (mine ? (m.kind === "ring" ? "Hai chiamato" : "Hai bussato") : (m.fromName || "") + (m.kind === "ring" ? " ha chiamato" : " ha bussato")) + " · " + fmtTime(m.date));
        return;
      }
      const forMe = !mine && !m.deleted && ((m.askAck && !m.ackBy.includes(S.me)) || (first && (m.text || "").toLowerCase().includes("@" + first)));
      const li = add(m, (mine ? "me" : "") + (m.deleted ? " del" : "") + (forMe ? " hot" : ""));
      li.dataset.id = m.id;
      const who = document.createElement("span"); who.className = "who"; who.textContent = (m.fromName || S.persons[m.from] || "") + (m.pinned ? " · fissato" : "");
      li.appendChild(who);
      if (m.deleted) { li.appendChild(document.createTextNode("Messaggio eliminato")); }
      else {
        if (m.quote) {
          const q = document.createElement("span"); q.className = "q"; q.textContent = "“" + m.quote + "”";
          q.onclick = (e) => { e.stopPropagation(); const t = ol.querySelector('li[data-id="' + m.quoteOf + '"]'); if (t) t.scrollIntoView({ block: "center", behavior: "smooth" }); };
          li.appendChild(q);
        }
        if (m.kind === "file" && m.file) {
          const a = document.createElement("a");
          const voice = /^Nota vocale/.test(m.file.name);
          a.href = "#"; a.innerHTML = HPI.svg(voice ? "mic" : "send", 15); a.append(" " + m.file.name.replace(/^Stampa~/, "Stampa: ") + " · " + fmtSize(m.file.size || 0));
          a.onclick = (e) => { e.preventDefault(); e.stopPropagation(); download(m, a); };
          li.appendChild(a);
        } else li.appendChild(document.createTextNode(m.text || ""));
        if (m.edited) { const ed = document.createElement("span"); ed.className = "ed"; ed.textContent = " (modificato)"; li.appendChild(ed); }
        const rk = Object.keys(m.reactions);
        if (rk.length) {
          const row = document.createElement("span"); row.className = "rx";
          rk.forEach((e) => {
            const b = document.createElement("button"); b.type = "button";
            const minev = m.reactions[e].includes(S.me);
            b.className = minev ? "on" : ""; b.textContent = emojiShow(e) + " " + m.reactions[e].length;
            b.onclick = (ev) => { ev.stopPropagation(); update(m, "react", e, !minev); };
            row.appendChild(b);
          });
          li.appendChild(row);
        }
        if (m.askAck) {
          const ak = document.createElement("span"); ak.className = "ack";
          if (mine) {
            const n = m.ackBy.length, tot = others.length || n;
            ak.textContent = n >= tot && tot > 0 ? "✓ Ricevuto da tutti" : "Ricevuto " + n + "/" + tot;
          } else if (m.ackBy.includes(S.me)) ak.textContent = "✓ Ricevuto";
          else {
            const b = document.createElement("button"); b.type = "button"; b.className = "ackb"; b.textContent = "✓ Ricevuto";
            b.onclick = (ev) => { ev.stopPropagation(); update(m, "ack", "", true); };
            ak.appendChild(b);
          }
          li.appendChild(ak);
        }
        li.onclick = () => sheet(m);
      }
      const tm = document.createElement("span"); tm.className = "tm"; tm.textContent = fmtTime(m.date);
      li.appendChild(tm);
    });
    pushed.forEach((p) => {
      const li = add({ date: p.at }, "push");
      const who = document.createElement("span"); who.className = "who"; who.textContent = p.f; li.appendChild(who);
      li.appendChild(document.createTextNode(HP.notifBody(p)));
      const tm = document.createElement("span"); tm.className = "tm long"; tm.textContent = "dalla notifica · " + fmtTime(p.at); li.appendChild(tm);
    });
    (queued || []).forEach((q) => {
      const li = add({ date: q.at }, "me pending");
      li.appendChild(document.createTextNode(q.label.replace(/^Stampa~/, "Stampa: ")));
      const tm = document.createElement("span"); tm.className = "tm long";
      tm.textContent = q.err ? "non accettato: " + q.err : (S.online ? "in partenza · " : "in coda · ") + fmtTime(q.at);
      li.appendChild(tm);
      li.onclick = () => queuedSheet(q);
    });
    if (scroll || atBottom) scrollTo(0, document.body.scrollHeight);
  }

  // ---------- Coda: ciò che si scrive parte sempre da qui, così fuori studio non si perde niente ----------
  const Coda = {
    busy: false, again: false,
    async list() { return (await HP.q.all("out").catch(() => [])).sort((a, b) => a.at - b.at || (a.n || 0) - (b.n || 0)); },
    async add(e) {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      e.id = e.id || crypto.randomUUID(); e.at = e.at || Date.now();
      await HP.q.put("out", e);
      return e;
    },
    // Rilegge i file uno alla volta: un sopralluogo intero in memoria sarebbe troppo per il telefono.
    async blob(e) { return e.blob || (e.ref ? window.HCSite.blob(e.ref) : null); },
    async flush() {
      if (!S.dev) return;
      if (Coda.busy) { Coda.again = true; return; }
      Coda.busy = true;
      let sent = 0;
      try {
        do {
          Coda.again = false;
          const l = (await Coda.list()).filter((e) => !e.err);
          if (!l.length) break;
          try { const r = await fetch("/v1/caps", { cache: "no-store", signal: HP.within(5000) }); if (!r.ok) break; } catch (_) { setOnline(false); break; }
          let macOff = false, stop = false;
          for (const e of l) {
            if (e.kind === "ask" && macOff) continue;
            try {
              if (e.kind === "ask") {
                const out = await ask(e.op, e.args, crypto.randomUUID());
                if (out && out.errore) throw bad(422, out.errore);
              } else if (e.kind === "file") {
                const b = await Coda.blob(e);
                if (!b) throw bad(410, "file non più sul telefono");
                const path = "/v1/upload?conv=" + encodeURIComponent(e.conv) + "&id=" + e.id + "&name=" + encodeURIComponent(e.name) + "&date=" + e.at;
                const r = await HP.signedUpload("", S.dev.id, S.key, path, b);
                if (!r.ok) throw bad(r.status, (await r.json().catch(() => ({}))).error || "Errore " + r.status);
              } else await apiJSON("POST", "/v1/send", e.body, 15000);
              await HP.q.del("out", e.id); sent++;
              if (e.sid) await window.HCSite.sent(e.sid);
            } catch (x) {
              if (!S.dev) return;
              if (e.kind === "ask" && [409, 429, 504].includes(x.status)) { macOff = true; continue; }      // Mac spento: resta in coda, il resto parte
              if (offline(x)) { setOnline(false); stop = true; break; }
              if (x.status === 401 || x.status >= 500) { stop = true; break; }                               // si riprova al prossimo giro
              e.err = x.message; await HP.q.put("out", e);
            }
          }
          if (stop) break;
        } while (Coda.again);
      } finally { Coda.busy = false; }
      if (sent) { if (S.open && S.view === "chat") await loadChat(false); if (window.HCStudio) window.HCStudio.flushed(); }
      codaBar();
    },
  };
  async function enqueue(e) {
    try { await Coda.add(e); } catch (x) { alert("Non riesco a tenerlo sul telefono: " + (x && x.message || "memoria piena") + "."); return false; }
    if (S.open === e.conv) await loadChat(true);
    Coda.flush();
    return true;
  }
  async function codaBar() {
    const l = await Coda.list(), b = $("coda-bar"), ko = l.filter((e) => e.err).length;
    b.hidden = !l.length;
    if (l.length) b.textContent = l.length + (l.length === 1 ? " elemento in coda" : " elementi in coda") + (ko ? " · " + ko + " da rivedere" : S.online ? " · in partenza" : " · partono in studio");
    if (S.view === "coda") codaView();
  }
  function queuedSheet(q) {
    const s = $("sheet2"), box = document.createElement("div"); box.className = "box"; s.innerHTML = "";
    const act = (label, fn, cls) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; if (cls) b.className = cls; b.onclick = async () => { s.hidden = true; await fn(); }; box.appendChild(b); };
    const p = document.createElement("p"); p.className = "note"; p.textContent = q.label.replace(/^(Stampa|Sopralluogo)~/, "") + (q.err ? " · non accettato: " + q.err : ""); box.appendChild(p);
    act("Riprova adesso", async () => { delete q.err; await HP.q.put("out", q); Coda.flush(); });
    act("Togli dalla coda", async () => { if (confirm("Toglierlo dalla coda? Non partirà.")) { await HP.q.del("out", q.id); codaBar(); if (S.view === "chat") loadChat(false); if (window.HCStudio) window.HCStudio.flushed(); } }, "danger");
    act("Annulla", () => {}, "link");
    s.appendChild(box); s.hidden = false; s.onclick = (e) => { if (e.target === s) s.hidden = true; };
  }
  async function codaView() {
    if (S.view !== "coda") { S.open = null; clearInterval(S.timer); show("coda", "In coda", true); }
    const l = await Coda.list(), ul = $("coda-list"); ul.innerHTML = "";
    l.forEach((e) => {
      const li = document.createElement("li"); li.innerHTML = '<div class="cv"><b></b><span></span></div>';
      li.querySelector("b").textContent = e.label.replace(/^Stampa~/, "Stampa: ").replace(/^Sopralluogo~/, "Sopralluogo: ");
      const c = S.convs.find((x) => x.conv === e.conv);
      li.querySelector("span").textContent = (e.err ? "Non accettato: " + e.err : (e.kind === "ask" ? "Verso il tuo Mac" : e.conv === "m:" + S.me ? "Verso il tuo Mac" : c ? "Verso " + convTitle(c) : "") + " · " + fmtDay(e.at) + " " + fmtTime(e.at));
      li.onclick = () => queuedSheet(e);
      ul.appendChild(li);
    });
    $("coda-empty").hidden = l.length > 0;
  }

  // ---------- Azioni su un messaggio ----------
  async function update(m, op, text, on) {
    if (!S.online) { alert("Si può fare solo in studio."); return; }
    try {
      await apiJSON("POST", "/v1/send", { id: crypto.randomUUID(), conv: S.open, kind: "update", op, ref: m.id, text: text || "", on: !!on, date: Date.now() });
      await loadChat(false);
    } catch (e) { alert(why(e, "Non riuscito: devi essere in studio.")); }
  }

  function closeSheet() { const s = $("sheet"); s.hidden = true; s.innerHTML = ""; }
  function sheet(m) {
    const mine = m.from === S.me;
    const s = $("sheet");
    s.innerHTML = "";
    const box = document.createElement("div"); box.className = "box";
    const row = document.createElement("div"); row.className = "rxrow";
    REACT.forEach((e) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = e;
      const on = (m.reactions[e] || []).includes(S.me);
      if (on) b.className = "on";
      b.onclick = () => { closeSheet(); update(m, "react", e, !on); };
      row.appendChild(b);
    });
    box.appendChild(row);
    const act = (label, fn, cls) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; if (cls) b.className = cls; b.onclick = () => { closeSheet(); fn(); }; box.appendChild(b); };
    act("Rispondi", () => startQuote(m));
    if (m.askAck && !mine && !m.ackBy.includes(S.me)) act("Ricevuto", () => update(m, "ack", "", true));
    if (mine && m.kind === "text") act(m.askAck ? "Non chiedere più «Ricevuto»" : "Chiedi conferma «Ricevuto»", () => update(m, "askack", "", !m.askAck));
    act(m.pinned ? "Togli dai fissati" : "Fissa in alto", () => update(m, "pin", "", !m.pinned));
    if (m.text) act("Copia", () => navigator.clipboard && navigator.clipboard.writeText(m.text).catch(() => {}));
    if (mine && m.kind === "text") act("Modifica", () => { const t = prompt("Modifica il messaggio", m.text || ""); if (t && t.trim() && t.trim() !== m.text) update(m, "edit", t.trim(), false); });
    if (mine) act("Elimina per tutti", () => { if (confirm("Eliminare il messaggio per tutti?")) update(m, "delete", "", false); }, "danger");
    act("Annulla", () => {}, "link");
    s.appendChild(box);
    s.hidden = false;
    s.onclick = (e) => { if (e.target === s) closeSheet(); };
  }

  function startQuote(m) {
    S.quote = { id: m.id, text: (m.text || (m.file ? m.file.name : "")).slice(0, 160) };
    $("quote-text").textContent = "“" + S.quote.text + "”";
    $("quote-bar").hidden = false;
    $("text").focus();
  }
  function clearQuote() { S.quote = null; $("quote-bar").hidden = true; }

  // Gli allegati restano sul Mac di chi li manda: il Hub glielo chiede solo ora, e lo tiene al massimo 24 ore.
  async function download(m, a) {
    if (!S.online) { alert("Gli allegati si aprono solo in studio."); return; }
    const label = a.textContent;
    try {
      const until = Date.now() + 2 * 60 * 1000;
      let r;
      for (;;) {
        r = await api("GET", "/v1/file?id=" + encodeURIComponent(m.id));
        if (r.status !== 202) break;
        const st = await r.json();
        const who = st.from || m.fromName || "mittente";
        if (!st.senderMac) throw new Error("Disponibile quando il Mac di " + who + " è acceso.");
        if (Date.now() > until) throw new Error("Il Mac di " + who + " non ha risposto: forse è spento o in stop. Riprova più tardi.");
        a.textContent = "Lo chiedo al Mac di " + who + "…";
        await new Promise((ok) => setTimeout(ok, 3000));
      }
      a.textContent = "Scarico…";
      const blob = await r.blob();
      const want = r.headers.get("X-HP-SHA256");
      if (want && HP.hex(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer())) !== want) throw new Error("File danneggiato");
      const url = URL.createObjectURL(blob);
      const dl = document.createElement("a");
      dl.href = url; dl.download = m.file.name; document.body.appendChild(dl); dl.click(); dl.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { alert(e.message); } finally { a.textContent = label; }
  }

  async function send(e) {
    e.preventDefault();
    const text = $("text").value.trim();
    if (!text || !S.open) return;
    $("text").value = ""; grow();
    const q = S.quote, id = crypto.randomUUID(), at = Date.now();
    clearQuote();
    const body = { id, conv: S.open, text, date: at };
    if (q) { body.quote = q.text; body.quoteOf = q.id; }
    if (!(await enqueue({ id, at, kind: "send", conv: S.open, label: text, body }))) { $("text").value = text; grow(); }
  }
  // Chiamata: sul Mac di chi è cercato parte l'avviso a voce ("Giulio ti sta cercando"); chi ha il telefono riceve la notifica.
  async function ring() {
    if (!S.open || S.open.startsWith("m:")) return;
    const c = S.convs.find((x) => x.conv === S.open) || { conv: S.open };
    if (!confirm("Chiamare " + convTitle(c) + "?\nSul suo Mac parte l'avviso a voce, sul telefono la notifica.")) return;
    if (!S.online) { alert("Si chiama solo dallo studio."); return; }
    try {
      await apiJSON("POST", "/v1/send", { id: crypto.randomUUID(), conv: S.open, kind: "ring", date: Date.now() });
      await loadChat(true);
    } catch (e) { alert(why(e, "Chiamata non partita: devi essere in studio.")); }
  }

  // Bussata: sulla scrivania del collega compare l'avviso con il doppio colpo (o la notifica sul suo telefono).
  async function knock() {
    if (!S.open || !S.open.startsWith("d:")) return;
    if (!S.online) { alert("Si bussa solo dallo studio."); return; }
    try {
      await apiJSON("POST", "/v1/send", { id: crypto.randomUUID(), conv: S.open, kind: "knock", date: Date.now() });
      await loadChat(true);
    } catch (e) { alert(why(e, "Non riuscito: devi essere in studio.")); }
  }

  // Note vocali: tieni premuto il microfono, rilascia per mandare (al massimo 2 minuti). Viaggiano come un allegato.
  const VOICE = { rec: null, chunks: [], start: 0, timer: null, stream: null, cancel: false };
  function voiceType() {
    if (!window.MediaRecorder) return null;
    for (const t of ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"]) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t;
    return "";
  }
  async function voiceStart(e) {
    e.preventDefault();
    if (!S.open) return;
    const type = voiceType();
    if (type === null || !navigator.mediaDevices) { alert("Questo telefono non registra audio dal browser."); return; }
    try {
      VOICE.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (_) { alert("Microfono non consentito: attivalo nelle impostazioni del telefono per Hyper+."); return; }
    VOICE.chunks = []; VOICE.cancel = false; VOICE.conv = S.open;
    VOICE.rec = new MediaRecorder(VOICE.stream, type ? { mimeType: type } : undefined);
    VOICE.rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) VOICE.chunks.push(ev.data); };
    VOICE.rec.onstop = voiceSend;
    VOICE.rec.start();
    VOICE.start = Date.now();
    $("rec").hidden = false;
    $("b-mic").classList.add("on");
    const tick = () => { const s = Math.floor((Date.now() - VOICE.start) / 1000); $("rec-t").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); if (s >= 120) voiceStop(); };
    tick(); VOICE.timer = setInterval(tick, 250);
  }
  function voiceStop(cancel) {
    if (!VOICE.rec || VOICE.rec.state === "inactive") return;
    VOICE.cancel = !!cancel;
    clearInterval(VOICE.timer);
    VOICE.rec.stop();
    VOICE.stream.getTracks().forEach((t) => t.stop());
    $("rec").hidden = true;
    $("b-mic").classList.remove("on");
  }
  async function voiceSend() {
    const dur = Date.now() - VOICE.start;
    if (VOICE.cancel || dur < 800 || !VOICE.chunks.length) return;
    const type = VOICE.rec.mimeType || "audio/mp4";
    const ext = /webm/.test(type) ? "webm" : "m4a";
    const blob = new Blob(VOICE.chunks, { type });
    const d = new Date(), p2 = (n) => String(n).padStart(2, "0");
    const name = "Nota vocale " + d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) + " " + p2(d.getHours()) + "-" + p2(d.getMinutes()) + "-" + p2(d.getSeconds()) + "." + ext;
    await enqueue({ kind: "file", conv: VOICE.conv, name, label: name, blob, at: VOICE.start });
  }

  // Foto, video e file dal telefono: passano dal NAS solo finché i Mac non li scaricano.
  async function attach() {
    const files = Array.from($("pick").files || []);
    $("pick").value = "";
    if (!files.length || !S.open) return;
    for (const f of files) await queueFile(f, S.open, "");
  }
  // Copia vera del contenuto: il riferimento al file scelto dalla galleria può scadere prima del rientro in studio.
  async function queueFile(f, conv, prefix) {
    const max = 200 << 20;
    if (f.size > max) { alert("«" + f.name + "» supera i 200 MB: dal telefono non passa."); return false; }
    let blob;
    try { blob = new Blob([await f.arrayBuffer()], { type: f.type }); } catch (_) { alert("Non riesco a leggere «" + f.name + "»."); return false; }
    const name = prefix + (f.name || ("Foto " + new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-") + ".jpg"));
    return enqueue({ kind: "file", conv, name, label: name, blob });
  }

  function grow() { const t = $("text"); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 140) + "px"; }

  // ---------- Per me: "Ricevuto" da dare, menzioni, chiamate e bussate degli ultimi giorni ----------
  async function perMe() {
    S.open = null;
    clearInterval(S.timer);
    show("perme", "Per me", true);
    const ul = $("perme-list");
    ul.innerHTML = '<li class="note">Cerco…</li>';
    const first = (S.persons[S.me] || "").split(/\s+/)[0].toLowerCase();
    const since = Date.now() - 7 * 86400000;
    const rows = [];
    for (const c of S.convs) {
      if (c.conv.startsWith("m:")) continue;
      let msgs = await HP.range("msgs", [c.conv, Math.max(0, c.lastSeq - 120)], [c.conv, Infinity]).catch(() => []);
      if (S.online) {
        try {
          const last = msgs.length ? msgs[msgs.length - 1].seq : Math.max(0, c.lastSeq - 120);
          const out = await apiJSON("GET", "/v1/messages?conv=" + encodeURIComponent(c.conv) + "&after=" + last);
          if (out.messages.length) { await HP.putAll("msgs", out.messages); msgs = msgs.concat(out.messages); }
        } catch (_) {}
      }
      for (const m of applyUpdates(msgs)) {
        if (m.from === S.me || m.deleted || (m.date || 0) < since) continue;
        let what = "";
        if (m.askAck && !m.ackBy.includes(S.me)) what = "aspetta il tuo «Ricevuto»";
        else if (m.kind === "text" && first && (m.text || "").toLowerCase().includes("@" + first)) what = "ti ha menzionato";
        else if ((m.kind === "ring" || m.kind === "knock") && Date.now() - m.date < 86400000) what = m.kind === "ring" ? "ti ha chiamato" : "ti ha bussato";
        if (what) rows.push({ c, m, what });
      }
    }
    rows.sort((a, b) => b.m.date - a.m.date);
    ul.innerHTML = "";
    rows.slice(0, 60).forEach(({ c, m, what }) => {
      const li = document.createElement("li");
      li.innerHTML = '<div class="cv"><b></b><span></span></div>';
      li.querySelector("b").textContent = (m.fromName || S.persons[m.from] || "") + " " + what;
      li.querySelector("span").textContent = convTitle(c) + " · " + fmtTime(m.date) + (m.text ? " · " + m.text : "");
      li.onclick = () => openConv(c.conv);
      ul.appendChild(li);
    });
    $("perme-empty").hidden = rows.length > 0;
    $("perme-off").hidden = S.online;
  }

  // ---------- Strumenti (Hyper+ Tools): tutto sul telefono, anche senza rete e senza collegamento ----------
  function tools() {
    S.open = null;
    clearInterval(S.timer);
    show("tools", "Strumenti", true);
    window.HTUI.mount($("tools"), (t) => { $("title").textContent = t; });
  }
  function back() {
    if (S.onBack && S.onBack()) return;
    if (S.view === "tools" && window.HTUI && window.HTUI.back()) return;
    if (!S.dev) { setupStep(isIOS && !standalone() ? "s-install" : "s-pair"); return; }
    home();
  }

  // ---------- Impostazioni ----------
  async function settings() {
    show("settings", "Impostazioni", true);
    $("my-fp").textContent = await HP.fingerprint(await HP.publicRaw(S.key));
    $("my-notif").textContent = "Notification" in window ? (Notification.permission === "granted" ? "attive" : "non attive") : "non disponibili";
    fetch("/v1/caps", { cache: "no-store" }).then((r) => r.json()).then((c) => { $("proto").textContent = c.proto; }).catch(() => { $("proto").textContent = "—"; });
  }
  async function forget() {
    try { const reg = await navigator.serviceWorker.ready; const s = await reg.pushManager.getSubscription(); s && (await s.unsubscribe()); } catch (_) {}
    await Promise.all(["dev", "key", "cache", "notif", "notifSkip"].map(HP.del));
    await HP.clear("msgs"); await HP.clear("inbox");
    for (const st of ["out", "sites", "items"]) await HP.q.clear(st).catch(() => {});
    await Promise.all(["lavori", "decisioni"].map(HP.del));
    if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    S.dev = null; S.key = null;
    setupStep("s-pair");
  }

  // ---------- Eventi ----------
  $("b-pair").onclick = pair;
  $("code").addEventListener("input", () => { $("code").value = $("code").value.replace(/\D/g, "").slice(0, 6); if ($("code").value.length === 6) pair(); });
  $("b-notif").onclick = async () => { if (await enableNotifications($("notif-msg"))) home(); };
  $("b-skip").onclick = async () => { await HP.set("notifSkip", true); home(); };
  $("b-notif2").onclick = async () => { await enableNotifications(null); settings(); };
  $("b-settings").onclick = settings;
  $("b-new").onclick = people;
  $("b-unpair").onclick = async () => {
    const n = (await Coda.list()).length, k = (await HP.q.all("sites").catch(() => [])).filter((x) => x.state !== "fatto").length;
    const left = [n ? n + " elementi in coda" : "", k ? k + " sopralluoghi non ancora sul Mac" : ""].filter(Boolean).join(" e ");
    if (confirm((left ? "ATTENZIONE: su questo telefono ci sono " + left + ": andranno persi.\n\n" : "") + "Scollegare questo telefono? Chiedi poi al Mac di revocarlo dall'elenco dei dispositivi.")) forget();
  };
  $("back").onclick = back;
  $("b-tools").onclick = tools;
  $("b-perme").onclick = perMe;
  $("b-game").onclick = game;
  $("b-site").onclick = () => window.HCSite.open();
  $("b-studio").onclick = () => window.HCStudio.open("");
  $("coda-bar").onclick = codaView;
  document.querySelectorAll(".b-tools-free").forEach((b) => { b.onclick = tools; });
  $("composer").onsubmit = send;
  $("b-attach").onclick = () => $("pick").click();
  $("b-ring").onclick = ring;
  $("b-knock").onclick = knock;
  $("quote-x").onclick = clearQuote;
  $("b-mic").addEventListener("pointerdown", voiceStart);
  $("b-mic").addEventListener("pointerup", () => voiceStop(false));
  $("b-mic").addEventListener("pointercancel", () => voiceStop(true));
  $("b-mic").addEventListener("pointerleave", () => voiceStop(false));
  $("b-mic").addEventListener("contextmenu", (e) => e.preventDefault());
  $("pick").onchange = attach;
  $("text").addEventListener("input", grow);
  $("text").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !isIOS && !isAndroid) send(e); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.dev) refresh(); });

  window.HC = { S, $, show, ask, askWhy, api, enqueue, queueFile, Coda, codaBar, home, voiceType, fmtDay, fmtTime, fmtSize, convTitle };
  start();
})();
