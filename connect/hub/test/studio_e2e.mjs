// L'app del telefono contro il Hub reale e un Mac finto: coda fuori studio, sopralluogo, lavori, pratiche, votazioni, decisioni, stampa.
// Uso: node test/studio_e2e.mjs <hubd> <foto.jpg> [cartella per le schermate] ; serve playwright.
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require(execFileSync("npm", ["root", "-g"]).toString().trim() + "/playwright"); }
const HP = require("../app/hp.js");
const [, , bin, jpg, foto] = process.argv;
const dir = mkdtempSync(join(tmpdir(), "studio-")), port = 20000 + Math.floor(Math.random() * 20000), base = "http://127.0.0.1:" + port;
const env = { ...process.env, HUB_INSECURE_HTTP: "1", HUB_LISTEN: "127.0.0.1:" + port, HUB_ADMIN: "127.0.0.1:" + (port + 1), HUB_DATA: join(dir, "data"), HUB_KEY_FILE: join(dir, "s", "data.key"), HUB_VAPID_FILE: join(dir, "s", "vapid.txt"),
  HUB_APP_DIR: new URL("../app", import.meta.url).pathname };
const hub = spawn(bin, [], { env, stdio: "ignore" });
let fails = 0; const check = (ok, what, x) => { console.log((ok ? "ok   " : "FAIL ") + what + (ok || x === undefined ? "" : " " + JSON.stringify(x).slice(0, 500))); if (!ok) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, s = 15) => { for (let i = 0; i < s * 5; i++) { const r = await f(); if (r) return r; await sleep(200); } return null; };
const iso = (d) => { const x = new Date(Date.now() + d * 864e5); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };

// ---- Mac finto ----
const M = { id: "", key: null, me: "mac-anna", cur: 0, on: true, files: {}, texts: [], asks: [], pic: "", site: null,
  todo: [{ id: "T1", lavoro: "Prospetti via Roma", progetto: "Casa Rossi", chi: "Anna", chiId: "mac-anna", entro: iso(-2), note: "", team: "signorotto", fatto: false }, { id: "T2", lavoro: "Relazione tecnica", progetto: "Villa Bianchi", chi: "Anna", chiId: "mac-anna", entro: iso(1), note: "Manca il geologo", team: "signorotto", fatto: false },
    { id: "T3", lavoro: "Render cucina", progetto: "", chi: "Bruno", chiId: "mac-bruno", entro: "", note: "", team: "signorotto", fatto: false }],
  pratiche: [{ id: "P1", nome: "Rossi", progetto: "Ampliamento", tipo: "PdC", stato: "Lavori in corso", deposito: "2024-02-01", approvazione: "2024-06-01", inizioEntro: "", inizio: "2024-09-01", varianti: "", fine: iso(5), consegna: "", ora: "", elaborati: "", note: "Proroga da chiedere", chiusa: false },
    { id: "P2", nome: "Bianchi", progetto: "Restauro", tipo: "SCIA", stato: "Integrazione richiesta", integraEntro: iso(9), attende: true, deposito: "2026-11-02", approvazione: "", inizioEntro: "", inizio: "", varianti: "", fine: "", consegna: iso(20), ora: "", elaborati: "14/18", note: "", chiusa: false }, { id: "P3", nome: "Verdi", progetto: "Vecchia", tipo: "CILA", stato: "Archiviata", chiusa: true, note: "" }],
  votes: { V1: {}, V2: {}, V3: {} } };
const poll = (id) => { const v = M.votes[id], b = { id, chi: "Bruno", data: Date.now(), n: 3, nomi: ["Legno", "Pietra", "Intonaco"], buio: true, chiusa: false, fuori: false, voci: [] };
  if (id === "V1") return { ...b, titolo: "Facciata", tipo: "confronto", stato: v.scelta === undefined ? "Al buio · 1/2 hanno votato" : "Hanno votato tutti", visibile: v.scelta !== undefined, votato: v.scelta !== undefined, mio: v.scelta === undefined ? undefined : v, esito: v.scelta === undefined ? undefined : { voti: [0, 1, 1] } };
  if (id === "V2") { const done = v.giudizi && !v.giudizi.includes(0); return { ...b, titolo: "Atmosfere", tipo: "match", stato: done ? "Hanno votato tutti" : "1/2", visibile: !!done, votato: !!done, mio: v.giudizi ? v : undefined, esito: done ? { righe: [{ i: 1, consenso: 100 }, { i: 0, consenso: 50 }, { i: 2, consenso: 0 }] } : undefined }; }
  const done = v.voci && !v.voci.includes(-1); return { ...b, titolo: "Bagno", tipo: "confronto", voci: ["Pavimento", "Luci"], stato: done ? "Hanno votato tutti" : "0/2", visibile: !!done, votato: !!done, mio: v.voci ? v : undefined, esito: done ? { voci: [{ voce: "Pavimento", immagine: 1, voti: 2, su: 2, pari: "" }, { voce: "Luci", immagine: 0, voti: 1, su: 2, pari: "pari merito tra A e B" }] } : undefined }; };
function answer(op, a) {
  if (op === "lavori") return { me: M.me, sp: true, todo: M.todo, pratiche: M.pratiche, team: [{ id: "signorotto", nome: "Signorotto + Partners" }], persone: [{ id: "mac-anna", nome: "Anna", team: ["signorotto"] }, { id: "mac-bruno", nome: "Bruno", team: ["signorotto"] }] };
  if (op === "lavoro.fatto") { M.todo.find((x) => x.id === a.id).fatto = a.on; return { ok: true }; }
  if (op === "lavoro.nuovo") { if (!M.todo.some((x) => x.id === a.id)) M.todo.push({ ...a, chi: "Anna", fatto: false }); return { ok: true }; }
  if (op === "decisioni") return { decisioni: [{ id: "D2", voce: "Rivestimento", testo: "Intonaco a calce, colore sabbia", chi: "Bruno", data: Date.now(), stato: "in vigore", vigore: true, pratica: "Rossi", conv: "Tutti" }, { id: "D1", voce: "Rivestimento", testo: "Legno", chi: "Anna", data: Date.now() - 9e8, stato: "sostituita il 29/12/2026", vigore: false, pratica: "", conv: "Tutti" }] };
  if (op === "votazioni") return { votazioni: ["V1", "V2", "V3"].map(poll) };
  if (op === "votazione.foto") return { jpg: M.pic };
  if (op === "voto") { const v = M.votes[a.id]; if (a.giudizi) v.giudizi = a.giudizi; else if (a.voce !== undefined) { v.voci = v.voci || [-1, -1]; v.voci[a.voce] = a.immagine; } else v.scelta = a.scelta; return { ok: true, votazione: poll(a.id) }; }
  if (op === "sopralluogo") return M.site && M.site.id === a.id ? { stato: "fatto", cartella: "2026-12-30 " + M.site.title } : { stato: "arrivo" };
  return { errore: "sconosciuta" };
}
async function macLoop() {
  while (!M.stop) {
    if (!M.on) { await sleep(200); continue; }
    try {
      const r = await HP.signedFetch(base, M.id, M.key, "GET", "/v1/mac/inbox?after=" + M.cur + "&wait=2&asks=1"), js = await r.json();
      for (const e of js.events || []) {
        M.cur = e.cursor; const m = e.message; if (!m) continue;
        if (m.kind === "file") { const f = await HP.signedFetch(base, M.id, M.key, "GET", "/v1/file?id=" + m.id); M.files[m.file.name] = Buffer.from(await f.arrayBuffer()); const k = m.file.name.match(/^Sopralluogo~([^~]+)~elenco\.json$/); if (k) M.site = JSON.parse(M.files[m.file.name].toString()); }
        else M.texts.push(m);
      }
      for (const q of js.asks || []) { M.asks.push(q.op); await HP.signedFetch(base, M.id, M.key, "POST", "/v1/mac/answer", { id: q.id, body: answer(q.op, q.args || {}) }); }
    } catch (e) { await sleep(300); }
  }
}
let b;
try {
  await until(async () => fetch(base + "/v1/caps").then((r) => r.ok, () => false));
  const code = JSON.parse(execFileSync(bin, ["enroll-mac"], { env }).toString()).code;
  M.key = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const c = await (await fetch(base + "/v1/pair/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, pub: HP.b64u(await HP.publicRaw(M.key)), name: "Mac", person: M.me, personName: "Anna" }) })).json();
  M.id = (await (await fetch(base + "/v1/pair/status?id=" + c.pairId)).json()).device;
  M.pic = HP.b64u(readFileSync(jpg));
  macLoop();
  b = await pw.chromium.launch({ args: ["--no-sandbox", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const x = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ["microphone"], colorScheme: process.env.SCURO ? "dark" : "light" }), p = await x.newPage(), err = [], dlg = [];
  p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/ERR_INTERNET_DISCONNECTED|409|Failed to load resource/.test(m.text())) err.push(m.text().slice(0, 200)); });
  let say = null; p.on("dialog", async (d) => { dlg.push(d.type() + ": " + d.message()); d.type() === "prompt" ? await d.accept(say || "") : await d.accept(); });
  const shot = async (n) => { if (foto) { await sleep(250); await p.screenshot({ path: join(foto, n + ".png") }); } };
  const tap = async (t, r = "button") => p.locator(r, { hasText: t }).locator("visible=true").first().click();
  await p.addInitScript(() => { try { Object.defineProperty(navigator, "standalone", { get: () => true }); } catch (e) { /* già così */ } });
  await p.goto(base + "/");
  const pc = await (await HP.signedFetch(base, M.id, M.key, "POST", "/v1/pair/start", {})).json();
  await p.fill("#code", pc.code); const ev = await until(async () => { const r = await (await fetch(base + "/v1/caps")).ok; return r && (await p.locator("#pair-wait:not([hidden])").count()); }); check(!!ev, "codice accettato");
  const pend = await p.evaluate(() => document.getElementById("fp").textContent); check(pend.length === 12, "impronta mostrata");
  // la richiesta "pair" l'ha già letta il ciclo del Mac: si ricava dall'elenco delle associazioni
  const pid = await until(async () => { const r = await p.evaluate(() => performance.getEntriesByType("resource").map((e) => e.name).find((n) => n.includes("/v1/pair/status?id="))); return r && r.split("id=")[1]; });
  await HP.signedFetch(base, M.id, M.key, "POST", "/v1/pair/decide", { pairId: decodeURIComponent(pid), accept: true });
  await p.waitForSelector("#s-notif:not([hidden]), #list:not([hidden])", { timeout: 15000 }); if (await p.locator("#s-notif:not([hidden])").count()) await p.tap("#b-skip");
  await p.waitForSelector("#list:not([hidden])"); await sleep(800); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForSelector("#list:not([hidden])"); await sleep(800); await shot("01-home");

  // --- Studio ---
  await p.tap("#b-studio"); await until(() => p.locator("text=2 assegnati a te").count()); await sleep(400);
  const menu = await p.locator("#studio").innerText(); check(/2 assegnati a te · 2 entro domani/.test(menu) && /2 aperte · 2 con un termine/.test(menu) && /3 aspettano il tuo voto/.test(menu), "riassunto dello studio", menu); await shot("02-studio");
  await tap("Da fare", "li"); await until(() => p.locator("text=Prospetti via Roma").count()); await sleep(300); let t = await p.locator("#studio").innerText();
  check(/SCADUTI[\s\S]*Prospetti via Roma[\s\S]*OGGI E DOMANI[\s\S]*Relazione tecnica/i.test(t) && !/Render cucina/.test(t), "lavori miei in ordine di scadenza", t); await shot("03-dafare");
  await p.locator(".chk").first().click(); check(!!(await until(() => M.todo[0].fatto)), "spunta arrivata al Mac");
  await tap("Tutti"); check(!!(await until(() => p.locator("text=Render cucina").count())), "lavori di tutti");
  await p.tap("#back"); await tap("Pratiche", "li"); await until(() => p.locator("text=Rossi · Ampliamento").count()); t = await p.locator("#studio").innerText();
  check(/Fine lavori .* tra 5 giorni/.test(t) && !/Verdi/.test(t), "pratiche aperte con il termine", t); check(/Integrazioni entro .* tra 9 giorni/.test(t), "termine delle integrazioni sul telefono", t); await shot("04-pratiche");
  await tap("Rossi", "li"); check(/Proroga da chiedere/.test(await p.locator("#studio").innerText()), "scheda della pratica"); await shot("05-pratica"); await p.tap("#back"); await p.tap("#back");
  await tap("Decisioni", "li"); await until(() => p.locator("text=Intonaco a calce").count()); t = await p.locator("#studio").innerText(); check(!/Legno/.test(t), "decisioni in vigore"); await tap("Storico"); check(/Legno[\s\S]*sostituita/.test(await p.locator("#studio").innerText()), "storico delle decisioni"); await p.tap("#back");
  await tap("Votazioni", "li"); await until(() => p.locator("text=Facciata").count()); await shot("06-votazioni"); await tap("Facciata", "li"); await until(() => p.evaluate(() => [...document.querySelectorAll("#studio .pic img")].filter((i) => i.naturalWidth).length === 3));
  check(!/su 2/.test(await p.locator("#studio").innerText()), "al buio i voti non si vedono"); await shot("07-confronto"); await tap("Scegli B"); await until(() => p.locator("text=1 su 2").count()); check(M.votes.V1.scelta === 1, "voto arrivato al Mac");
  await p.tap("#back"); await tap("Atmosfere", "li"); await sleep(500); await shot("08-moodboard"); for (const k of ["Mi piace", "Preferita", "Scarta"]) { await tap(k); await sleep(400); }
  check(!!(await until(() => p.locator("text=100% di consenso").count())) && M.votes.V2.giudizi.join() === "1,2,-1", "moodboard giudicata", M.votes.V2);
  await p.tap("#back"); await tap("Bagno", "li"); await sleep(300); await p.locator(".asp").nth(0).locator("button", { hasText: "B" }).click(); await until(() => M.votes.V3.voci); await sleep(300); await p.locator(".asp").nth(1).locator("button", { hasText: "A" }).click(); await until(() => p.locator("text=Vince B").count()); check(M.votes.V3.voci.join() === "1,0", "voto per voci", M.votes.V3); await shot("09-voci");
  await p.tap("#back"); await p.tap("#back"); await tap("Stampa", "li"); const pdf = join(dir, "Tavola 01.pdf"); writeFileSync(pdf, "%PDF-1.4 prova"); await p.setInputFiles("#print-pick", pdf); check(!!(await until(() => M.files["Stampa~Tavola 01.pdf"])), "PDF per la stampa arrivato al Mac"); await shot("10-stampa"); await p.tap("#back"); await p.tap("#back");

  // --- Fuori studio: tutto resta in coda, anche riaprendo l'app ---
  await x.setOffline(true); await tap("Tutti", "li"); await p.waitForSelector("#chat:not([hidden])"); await p.fill("#text", "Arrivo in ritardo, sono in cantiere"); await p.tap("#b-send"); await until(() => p.locator("#msgs .pending").count());
  await p.setInputFiles("#pick", jpg); await until(async () => (await p.locator("#msgs .pending").count()) === 2);
  await p.locator("#b-mic").dispatchEvent("pointerdown"); await sleep(1600); await p.locator("#b-mic").dispatchEvent("pointerup"); check(!!(await until(async () => (await p.locator("#msgs .pending").count()) === 3)), "testo, foto e nota vocale in coda fuori studio"); await shot("11-coda-chat");
  check(M.texts.length === 0 && dlg.length === 0, "niente partito e nessun avviso di errore", dlg);
  await p.tap("#back"); await tap("Studio"); await tap("Da fare", "li"); await until(() => p.locator("text=Copia del").count()); check(/Fuori studio/.test(await p.locator("#studio").innerText()) && /Relazione tecnica/.test(await p.locator("#studio").innerText()), "lavori leggibili fuori studio dalla copia"); await shot("12-dafare-fuori");
  await p.locator(".works li", { hasText: "Relazione tecnica" }).locator(".chk").click(); await sleep(300); await tap("Nuovo lavoro"); await p.locator("#studio .form input").nth(0).fill("Sentire il geologo"); await p.locator("#studio .form input[type=date]").fill(iso(3)); await shot("13-nuovo"); await tap("Aggiungi"); await sleep(400);
  check(/Sentire il geologo[\s\S]*in coda/.test(await p.locator("#studio").innerText()), "lavoro aggiunto fuori studio, segnato in coda");
  await p.tap("#back"); await p.tap("#back");

  // sopralluogo senza rete
  await p.tap("#b-site"); await shot("14-sopralluoghi"); await tap("Nuovo sopralluogo"); await p.locator("#site .field").first().fill("Casa Rossi"); await p.locator("#site .field").first().blur(); await p.setInputFiles("#site-cam", jpg); await p.waitForSelector(".shot"); await p.setInputFiles("#site-gal", [jpg, jpg]); await until(async () => (await p.locator(".shot").count()) === 3);
  await p.locator(".site-items li").nth(0).locator("textarea").fill("Distacco dell'intonaco sotto la cornice");
  await p.locator(".site-items li").nth(0).locator("button", { hasText: "Segna" }).click(); await p.waitForSelector("#marks:not([hidden])"); await sleep(300); const r = await p.locator("#marks-cv").boundingBox(), drag = async (a, z) => { await p.mouse.move(r.x + r.width * a[0], r.y + r.height * a[1]); await p.mouse.down(); await p.mouse.move(r.x + r.width * (a[0] + z[0]) / 2, r.y + r.height * (a[1] + z[1]) / 2); await p.mouse.move(r.x + r.width * z[0], r.y + r.height * z[1]); await p.mouse.up(); await sleep(150); };
  await drag([.2, .2], [.45, .5]); await tap("Misura", "#marks-bar button"); say = "320 cm"; await drag([.15, .8], [.85, .78]); await tap("Penna", "#marks-bar button"); await p.locator("#marks-bar .c1").click(); await drag([.6, .3], [.8, .4]); await shot("15-segni"); await tap("Fatto", "#marks-bar button"); await until(() => p.evaluate(() => document.getElementById("marks").hidden));
  await tap("Nota", ".tiles button"); await until(async () => (await p.locator(".site-items li").count()) === 4); await p.locator(".site-items li").nth(3).locator("textarea").fill("Il proprietario tiene i serramenti"); await tap("Misura", ".tiles button"); await until(async () => (await p.locator(".site-items li").count()) === 5); const mi = p.locator(".site-items li").nth(4); await mi.locator("input").nth(0).fill("Luce porta"); await mi.locator("input").nth(1).fill("92.5");
  await p.tap("#site-voice"); await sleep(1500); await p.tap("#site-voice"); check(!!(await until(async () => (await p.locator(".site-items audio").count()) === 1)), "voce registrata"); await p.evaluate(() => scrollTo(0, 0)); await shot("16-sopralluogo"); await p.evaluate(() => scrollTo(0, 9e9)); await shot("17-sopralluogo-fine");
  // l'app si chiude e si riapre senza rete: non si perde niente
  await p.goto(base + "/").catch(() => {}); await p.waitForSelector("#list:not([hidden])", { timeout: 15000 }); await sleep(500); check(/5 elementi in coda · partono in studio/.test(await p.locator("#coda-bar").innerText()), "coda intatta dopo aver chiuso l'app", await p.locator("#coda-bar").innerText()); await shot("18-home-coda");
  await p.tap("#coda-bar"); check(!!(await until(async () => (await p.locator("#coda-list li").count()) === 5)), "elenco della coda"); await shot("19-coda"); await p.tap("#back"); await p.tap("#b-site"); await tap("Casa Rossi", "li"); await until(async () => (await p.locator(".site-items li").count()) === 6); check((await p.locator(".site-items li").nth(4).locator("input").nth(1).inputValue()) === "92,5", "sopralluogo riaperto con tutto dentro");
  dlg.length = 0; await tap("Manda al mio Mac"); await sleep(500); check(dlg.some((d) => /In coda/.test(d)), "sopralluogo in coda fuori studio", dlg); await shot("20-in-coda");

  // --- Rientro in studio con il Mac spento, poi acceso ---
  M.on = false; await sleep(2500); await x.setOffline(false); await p.tap("#back"); await sleep(2000); await until(async () => /^3 elementi|^2 elementi/.test(await p.locator("#coda-bar").innerText().catch(() => "")), 25);
  check(/^2 elementi/.test(await p.locator("#coda-bar").innerText()), "Mac spento: partono messaggi e foto, aspettano solo i due lavori", await p.locator("#coda-bar").innerText());
  M.on = true; await sleep(2500); await p.reload(); const dopo = await until(() => M.todo.find((q) => q.id === "T2").fatto && M.todo.some((q) => q.lavoro === "Sentire il geologo" && q.entro === iso(3)), 30);
  await until(() => p.evaluate(() => document.getElementById("coda-bar").hidden)); check(!!dopo, "lavori fatti fuori studio arrivati al Mac");
  check(M.texts.length === 1 && M.texts[0].text.startsWith("Arrivo in ritardo") && Date.now() - M.texts[0].date > 5000, "testo arrivato con l'ora in cui è stato scritto", M.texts); const nf = Object.keys(M.files); check(nf.some((n) => n.startsWith("Nota vocale")) && nf.includes(jpg.split("/").pop()), "foto e nota vocale arrivate", nf);
  check(!!M.site && M.site.items.length === 6 && M.site.title === "Casa Rossi" && M.site.items[0].marked === "01 foto con segni.jpg" && M.site.items[4].value === "92,5", "sopralluogo completo sul Mac", M.site); const all = M.site.files.every((f) => (M.files["Sopralluogo~" + M.site.id + "~" + f] || []).length > 1000); check(all, "tutti i file del sopralluogo hanno contenuto");
  if (foto) writeFileSync(join(foto, "segni.jpg"), M.files["Sopralluogo~" + M.site.id + "~01 foto con segni.jpg"]);
  await p.tap("#b-site"); check(!!(await until(() => p.locator("text=sul Mac ✓").count(), 20)), "il telefono sa che il Mac ha tutto"); await shot("21-fatto");
  await p.tap("#back"); await tap("Il mio Mac", "li"); await sleep(800); t = await p.locator("#msgs").innerText(); check(!/Sopralluogo~/.test(t) && /Stampa: Tavola 01.pdf/.test(t), "conversazione col Mac pulita", t); await p.tap("#back");
  // avviso di scadenza: si apre la sezione giusta
  await p.goto(base + "/?v=pratiche"); await until(() => p.locator("text=Rossi · Ampliamento").count()); check((await p.locator("#title").innerText()) === "Pratiche", "dall'avviso si arriva alle pratiche");
  check(!err.length, "nessun errore nella pagina", err);
} catch (e) { check(false, String(e && e.stack || e).slice(0, 700)); if (foto && b) await b.contexts()[0].pages()[0].screenshot({ path: join(foto, "99-errore.png") }).catch(() => {}); } finally { M.stop = true; if (b) await b.close(); hub.kill(); }
process.exit(fails ? 1 : 0);
