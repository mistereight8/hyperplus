// Il telefono della prova: si collega al Mac vero attraverso il Hub vero e usa ogni funzione nuova di Connect.
// Uso: node telefono.mjs <hubd> <programma del Mac> <cartella di lavoro> <foto jpg>
import { spawn, execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
const HP = createRequire(import.meta.url)("../../../connect/hub/app/hp.js");
const [, , hubd, mac, work, jpg] = process.argv;
mkdirSync(work, { recursive: true });
const port = 21000 + Math.floor(Math.random() * 20000), base = "http://127.0.0.1:" + port, dir = join(work, "hub");
const env = { ...process.env, HUB_INSECURE_HTTP: "1", HUB_LISTEN: "127.0.0.1:" + port, HUB_ADMIN: "127.0.0.1:" + (port + 1), HUB_DATA: join(dir, "data"), HUB_KEY_FILE: join(dir, "s", "data.key"), HUB_VAPID_FILE: join(dir, "s", "vapid.txt") };
const hub = spawn(hubd, [], { env, stdio: "inherit" });
let fails = 0; const check = (ok, what, x) => { console.log((ok ? "ok   " : "FAIL ") + what + (ok || x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); if (!ok) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, s = 40) => { for (let i = 0; i < s * 4; i++) { const r = await f(); if (r) return r; await sleep(250); } return null; };
let m;
try {
  await until(async () => fetch(base + "/v1/caps").then((r) => r.ok, () => false));
  const code = JSON.parse(execFileSync(hubd, ["enroll-mac"], { env }).toString()).code;
  m = spawn(mac, [base, code, work], { stdio: "inherit" });
  const six = await until(() => existsSync(join(work, "codice.txt")) && readFileSync(join(work, "codice.txt"), "utf8"));
  check(!!six, "il Mac si collega e dà il codice per il telefono");
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
  const claim = await (await fetch(base + "/v1/pair/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: six, pub: HP.b64u(await HP.publicRaw(k)), name: "iPhone" }) })).json();
  const st = await until(async () => { const s = await (await fetch(base + "/v1/pair/status?id=" + claim.pairId)).json(); return s.state === "done" && s; });
  check(!!st, "telefono confermato dal Mac"); const id = st.device, me = st.owner;
  const post = async (p, b) => { const r = await HP.signedFetch(base, id, k, "POST", p, b); return { st: r.status, js: await r.json() }; };
  const ask = async (op, args) => (await post("/v1/ask", { id: crypto.randomUUID(), op, args: args || {} })).js;
  const up = async (name, data, conv = "m:" + me) => { const p = "/v1/upload?conv=" + encodeURIComponent(conv) + "&id=" + crypto.randomUUID() + "&name=" + encodeURIComponent(name) + "&date=" + Date.now(); return (await HP.signedUpload(base, id, k, p, new Blob([data]))).status; };
  // da fare e pratiche
  let d = await ask("lavori");
  check(d.todo && d.todo.length === 2 && d.todo.some((q) => q.lavoro === "Prospetti di prova" && q.chiId === me), "lavori del proprio reparto soltanto", d);
  check(d.pratiche.length === 3 && d.pratiche.find((q) => q.nome === "Pratica di prova").inizioEntro.length === 10 && d.pratiche.find((q) => q.nome === "Con integrazioni").integraEntro.length === 10 && d.pratiche.find((q) => q.nome === "Integrazioni consegnate").integraEntro === "" && d.sp === true, "pratiche con il termine calcolato", d.pratiche);
  check(d.persone.some((p) => p.id === me && p.team.includes("signorotto")), "persone a cui assegnare");
  const nid = crypto.randomUUID().toUpperCase(), nuovo = { id: nid, lavoro: "Chiamare l'impresa", progetto: "Casa", entro: "2027-01-10", chiId: me, team: "signorotto", note: "dal telefono" };
  check((await ask("lavoro.nuovo", nuovo)).ok && (await ask("lavoro.nuovo", nuovo)).ok, "lavoro aggiunto; ripeterlo non lo raddoppia");
  check((await ask("lavoro.nuovo", { ...nuovo, id: crypto.randomUUID(), entro: "31/02" })).errore === "data non valida", "data sbagliata rifiutata");
  check((await ask("lavoro.fatto", { id: nid, on: true })).ok, "lavoro spuntato");
  d = await ask("lavori"); const x = d.todo.filter((t) => t.id === nid);
  check(x.length === 1 && x[0].fatto === true && x[0].chi === "Prova Mac" && x[0].entro === "2027-01-10", "il lavoro è sul Mac, fatto e assegnato", x);
  check(!!(await ask("lavoro.fatto", { id: "non-c-e", on: true })).errore, "lavoro inesistente: errore chiaro");
  // decisioni
  const dec = (await ask("decisioni")).decisioni;
  check(dec.length === 2 && dec.filter((q) => q.vigore).length === 1 && dec.find((q) => q.vigore).testo === "Intonaco", "decisioni: in vigore solo l'ultima", dec);
  // votazioni
  let v = (await ask("votazioni")).votazioni, f = v.find((q) => q.titolo === "Quale facciata");
  check(v.length === 3 && f && f.n === 3 && !f.votato, "votazioni elencate", v);
  const img = await ask("votazione.foto", { id: f.id, i: 1 }); const raw = HP.unb64u(img.jpg || "");
  check(raw[0] === 0xff && raw[1] === 0xd8, "immagine della votazione", img.errore);
  let o = await ask("voto", { id: f.id, scelta: 2 });
  check(o.ok && o.votazione.mio.scelta === 2 && o.votazione.votato && o.votazione.visibile && o.votazione.esito.voti.join() === "0,0,1", "voto sul confronto", o);
  check(!!(await ask("voto", { id: f.id, scelta: 9 })).errore, "voto fuori elenco rifiutato");
  const mt = v.find((q) => q.titolo === "Atmosfere"); o = await ask("voto", { id: mt.id, giudizi: [1, 0, 0] });
  check(o.ok && !o.votazione.votato && !o.votazione.visibile && !o.votazione.esito, "moodboard a metà: risultati coperti", o);
  o = await ask("voto", { id: mt.id, giudizi: [1, -1, 2] }); check(o.votazione.votato && o.votazione.esito.righe[2].consenso === 0, "moodboard finita", o);
  const asp = v.find((q) => q.titolo === "Per voci"); await ask("voto", { id: asp.id, voce: 0, immagine: 1 }); o = await ask("voto", { id: asp.id, voce: 1, immagine: 0 });
  check(o.votazione.votato && o.votazione.esito.voci[0].immagine === 1 && o.votazione.mio.voci.join() === "1,0", "voto per voci", o);
  // sopralluogo: l'elenco parte per ultimo ma i file possono arrivare in qualsiasi ordine
  const sid = crypto.randomUUID(), foto = readFileSync(jpg), pre = "Sopralluogo~" + sid + "~", t0 = Date.now() - 3600e3;
  const items = [{ n: 1, kind: "foto", at: t0, text: "Facciata sud, distacco dell'intonaco sotto la cornice", file: "01 foto.jpg", marked: "01 foto con segni.jpg" }, { n: 2, kind: "nota", at: t0 + 6e4, text: "Il proprietario vuole tenere i serramenti.\nVerificare la quota del marciapiede." },
    { n: 3, kind: "misura", at: t0 + 12e4, text: "", label: "Luce porta d'ingresso", value: "92,5", unit: "cm" }, { n: 4, kind: "misura", at: t0 + 13e4, text: "", label: "Altezza interna", value: "2,71", unit: "m" },
    { n: 5, kind: "voce", at: t0 + 2e5, text: "", file: "05 nota vocale.m4a" }, { n: 6, kind: "foto", at: t0 + 3e5, text: "", file: "06 foto.jpg" }, { n: 7, kind: "nota", at: t0 + 4e5, text: "Parola ".repeat(2500) }];
  const files = ["01 foto.jpg", "01 foto con segni.jpg", "05 nota vocale.m4a", "06 foto.jpg"];
  check((await ask("sopralluogo", { id: sid })).stato === "manca", "sopralluogo non ancora arrivato");
  await up(pre + "elenco.json", JSON.stringify({ v: 1, id: sid, title: "Casa/di: prova", at: t0, end: t0 + 4e5, items, files }));
  for (const q of files) await up(pre + q, q.endsWith("m4a") ? "voce" : foto);
  const fine = await until(async () => { const r = await ask("sopralluogo", { id: sid }); return r.stato === "fatto" && r; }, 60);
  check(!!fine && /^\d{4}-\d\d-\d\d Casa-di- prova$/.test(fine.cartella), "sopralluogo completo sul Mac", fine);
  const box = join(work, "Sopralluoghi", fine ? fine.cartella : ""), got = readdirSync(box).sort();
  check(files.concat("Note e misure.txt", "Sopralluogo.pdf").every((q) => got.includes(q)) && got.length === 6, "cartella con foto, voce, note e PDF", got);
  check(readFileSync(join(box, "Note e misure.txt"), "utf8").includes("Luce porta d'ingresso 92,5 cm"), "note e misure in testo");
  check(readFileSync(join(box, "Sopralluogo.pdf")).subarray(0, 5).toString() === "%PDF-", "PDF scritto"); writeFileSync(join(work, "pdf.txt"), join(box, "Sopralluogo.pdf"));
  check(readdirSync(join(work, "Sopralluoghi")).filter((q) => q !== ".DS_Store").length === 1, "nessun avanzo di lavorazione", readdirSync(join(work, "Sopralluoghi")));
  // stampa senza Print+: il file resta comunque sul Mac, col suo nome
  await up("Stampa~Tavola 1.pdf", readFileSync(join(box, "Sopralluogo.pdf")));
  check(!!(await until(() => existsSync(join(work, "Dal telefono", "Tavola 1.pdf")))), "PDF da stampare arrivato sul Mac");
  // un pezzo con un nome che prova a uscire dalla cartella
  await up("Sopralluogo~" + sid + "~../../fuori.txt", "x"); await sleep(2500);
  check(!existsSync(join(work, "fuori.txt")) && !existsSync(join(work, "..", "fuori.txt")), "nomi con percorsi neutralizzati");
  // scadenze: la prova ne ha due (lavoro domani, inizio lavori entro 5 giorni circa)
  const ua = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const http = await import("node:http"); check((await post("/v1/push/subscribe", { endpoint: "https://127.0.0.1:1/p", keys: { p256dh: HP.b64u(new Uint8Array(await crypto.subtle.exportKey("raw", ua.publicKey))), auth: HP.b64u(crypto.getRandomValues(new Uint8Array(16))) } })).st === 200, "telefono iscritto agli avvisi");
  writeFileSync(join(work, "scadenze"), ""); await sleep(3000);
  check(!existsSync(join(work, "scadenze")), "controllo delle scadenze eseguito");
  const av = JSON.parse(readFileSync(join(work, "avvisi.json"), "utf8"));
  check(av.filter((q) => /\|IG\|integra\|.*\|7$/.test(q)).length === 1, "integrazioni tra 5 giorni: un avviso solo", av); check(!av.some((q) => q.includes("IG2")), "integrazioni già consegnate: nessun avviso", av); check(av.some((q) => /^todo\|CS\|consegna\|.* alle 12:00\|(1|0|ore)$/.test(q)), "consegna di domani avvisata", av);
  // Mac spento: risposta immediata
  writeFileSync(join(work, "basta"), ""); await sleep(1500); const t1 = Date.now(); let r; for (let i = 0; i < 12; i++) { r = await post("/v1/ask", { id: crypto.randomUUID(), op: "lavori" }); if (r.st === 409) break; await sleep(2000); }
  check(r.st === 409, "Mac chiuso: il telefono lo sa", r);
} catch (e) { check(false, String(e && e.stack || e).slice(0, 600)); } finally { if (m) m.kill(); hub.kill(); }
process.exit(fails ? 1 : 0);
