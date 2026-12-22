// Prova fine a fine del client JavaScript (hp.js) contro il binario hubd reale.
// Uso: node test/pwa_e2e.mjs <hubd> ; avvia il Hub su una porta locale con dati temporanei.
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const HP = require("../app/hp.js");

const bin = process.argv[2];
const dir = mkdtempSync(join(tmpdir(), "hub-"));
const port = 20000 + Math.floor(Math.random() * 20000), admin = port + 1;
const env = { ...process.env, HUB_INSECURE_HTTP: "1", HUB_LISTEN: "127.0.0.1:" + port, HUB_ADMIN: "127.0.0.1:" + admin,
  HUB_DATA: join(dir, "data"), HUB_KEY_FILE: join(dir, "s", "data.key"), HUB_VAPID_FILE: join(dir, "s", "vapid.txt"),
  HUB_APP_DIR: new URL("../app", import.meta.url).pathname };
const hub = spawn(bin, [], { env, stdio: ["ignore", "inherit", "inherit"] });
const base = "http://127.0.0.1:" + port;
let fails = 0;
const check = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (p, b) => fetch(base + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });

try {
  for (let i = 0; i < 50; i++) { try { await fetch(base + "/v1/caps"); break; } catch { await sleep(100); } }
  const caps = await (await fetch(base + "/v1/caps")).json();
  check(caps.proto === 1 && caps.vapid && HP.unb64u(caps.vapid).length === 65, "caps con chiave VAPID creata al primo avvio");

  const page = await fetch(base + "/");
  const csp = page.headers.get("content-security-policy") || "";
  check(page.ok && (await page.text()).includes("Hyper") && csp.includes("script-src 'self'"), "app servita con CSP");
  check((await fetch(base + "/sw.js")).headers.get("cache-control") === "no-cache", "sw.js senza cache");

  // Mac di Giulio e di Anna (chiavi esportabili: qui non conta)
  const enroll = async (person, name) => {
    const code = JSON.parse(execFileSync(bin, ["enroll-mac"], { env }).toString()).code;
    const key = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pub = HP.b64u(await HP.publicRaw(key));
    const c = await (await post("/v1/pair/claim", { code, pub, name: "Mac", person, personName: name })).json();
    const s = await (await fetch(base + "/v1/pair/status?id=" + c.pairId)).json();
    return { id: s.device, key };
  };
  const macG = await enroll("mac-giulio", "Giulio");
  const macA = await enroll("mac-anna", "Anna");
  const call = async (who, m, p, b) => { const r = await HP.signedFetch(base, who.id, who.key, m, p, b); return { st: r.status, js: await r.json().catch(() => ({})) }; };
  check(macG.id && macA.id, "Mac associati con codice dal NAS");

  // Telefono: chiave NON esportabile, come nella PWA
  const pk = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
  let threw = false; try { await crypto.subtle.exportKey("pkcs8", pk.privateKey); } catch { threw = true; }
  check(threw, "chiave privata del telefono non esportabile");
  const start = await call(macG, "POST", "/v1/pair/start", {});
  const pub = await HP.publicRaw(pk);
  const claim = await (await post("/v1/pair/claim", { code: start.js.code, pub: HP.b64u(pub), name: "iPhone" })).json();
  check(claim.fingerprint === (await HP.fingerprint(pub)), "impronta calcolata uguale da PWA e Hub");
  const inbox = await call(macG, "GET", "/v1/mac/inbox?after=0&wait=0");
  check(inbox.js.events[0].pair.fingerprint === claim.fingerprint, "il Mac vede l'impronta da confermare");
  await call(macG, "POST", "/v1/pair/decide", { pairId: claim.pairId, accept: true });
  const st = await (await fetch(base + "/v1/pair/status?id=" + claim.pairId)).json();
  const phone = { id: st.device, key: pk };
  check(st.state === "done" && st.owner === "mac-giulio", "telefono collegato a Giulio");

  const conv = "d:mac-anna|mac-giulio";
  const id1 = crypto.randomUUID();
  await call(macA, "POST", "/v1/mac/forward", { id: id1, conv, fromName: "Anna", kind: "text", text: "Ciao Giulio 👋 è pronta la tavola?" });
  const cv = await call(phone, "GET", "/v1/convs");
  const mine = cv.js.convs.find((c) => c.conv === conv) || {};
  check(cv.st === 200 && mine.unread === 1 && cv.js.persons["mac-anna"] === "Anna", "elenco conversazioni firmato dalla PWA");
  check(cv.js.convs.some((c) => c.conv === "all"), "\"Tutti\" presente anche senza messaggi");
  const ms = await call(phone, "GET", "/v1/messages?conv=" + encodeURIComponent(conv) + "&after=0");
  check(ms.js.messages[0].text === "Ciao Giulio 👋 è pronta la tavola?", "testo con emoji e accenti intatto");
  const sent = await call(phone, "POST", "/v1/send", { id: crypto.randomUUID(), conv, text: "Sì, arrivo", date: Date.now() });
  check(sent.st === 200 && sent.js.seq === 2, "risposta dal telefono");
  const evA = await call(macA, "GET", "/v1/mac/inbox?after=0&wait=0");
  check(evA.js.events.some((e) => e.message && e.message.text === "Sì, arrivo"), "il Mac di Anna riceve la risposta");
  // Allegato: resta sul Mac di Anna finché il telefono non lo chiede.
  const fid = crypto.randomUUID();
  const fileData = new TextEncoder().encode("contenuto della tavola");
  const fsum = HP.hex(await crypto.subtle.digest("SHA-256", fileData));
  await call(macA, "POST", "/v1/mac/forward", { id: fid, conv, fromName: "Anna", kind: "file", file: { name: "Tavola 1.pdf", size: fileData.length, sha256: fsum } });
  const r1 = await HP.signedFetch(base, phone.id, phone.key, "GET", "/v1/file?id=" + fid);
  const j1 = await r1.json();
  check(r1.status === 202 && j1.senderMac === true && j1.from === "Anna", "allegato chiesto al Mac di Anna, non già sul NAS");
  const evF = await call(macA, "GET", "/v1/mac/inbox?after=0&wait=0");
  check(evF.js.events.some((e) => e.type === "fileRequest" && e.ids[0] === fid), "il Mac riceve la richiesta del file");
  const up = await fetch(base + "/v1/mac/file?id=" + fid, { method: "PUT", body: fileData, headers: await (async () => {
    const ts = String(Date.now()), nonce = HP.b64u(crypto.getRandomValues(new Uint8Array(16)));
    const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, macA.key.privateKey, new TextEncoder().encode(["HP1", "PUT", "/v1/mac/file?id=" + fid, ts, nonce, fsum].join("\n")));
    return { "X-HP-Device": macA.id, "X-HP-Time": ts, "X-HP-Nonce": nonce, "X-HP-Body": fsum, "X-HP-Sig": HP.b64u(sig) };
  })() });
  check(up.status === 200, "il Mac carica solo il file richiesto");
  const r2 = await HP.signedFetch(base, phone.id, phone.key, "GET", "/v1/file?id=" + fid);
  check(r2.status === 200 && new TextDecoder().decode(await r2.arrayBuffer()) === "contenuto della tavola" && r2.headers.get("x-hp-sha256") === fsum, "il telefono scarica l'allegato");
  // Foto dal telefono al proprio Mac, con la stessa funzione della PWA.
  const pid = crypto.randomUUID();
  const photo = new Blob([crypto.getRandomValues(new Uint8Array(50000))], { type: "image/jpeg" });
  const pu = await HP.signedUpload(base, phone.id, phone.key, "/v1/upload?conv=" + encodeURIComponent("m:mac-giulio") + "&id=" + pid + "&name=IMG_0001.JPG", photo);
  check(pu.status === 200, "foto caricata dal telefono");
  const evG = await call(macG, "GET", "/v1/mac/inbox?after=1&wait=0");
  check(evG.js.events.some((e) => e.message && e.message.id === pid && e.message.file.name === "IMG_0001.JPG"), "il Mac di Giulio riceve la foto");
  const g1 = await HP.signedFetch(base, macG.id, macG.key, "GET", "/v1/file?id=" + pid);
  check(g1.status === 200 && (await g1.arrayBuffer()).byteLength === 50000, "il Mac scarica la foto");
  const g2 = await HP.signedFetch(base, phone.id, phone.key, "GET", "/v1/file?id=" + pid);
  check(g2.status === 202, "dopo la consegna la foto non è più sul NAS");
  const rd = await call(phone, "POST", "/v1/read", { conv, upTo: 2 });
  check(rd.st === 200, "letto fino a 2");
  const sub = await call(phone, "POST", "/v1/push/subscribe", { endpoint: "https://web.push.apple.com/prova", keys: { p256dh: caps.vapid, auth: HP.b64u(new Uint8Array(16)) } });
  check(sub.st === 200, "iscrizione alle notifiche accettata");
  // Firma alterata: deve fallire
  const bad = await HP.signedFetch(base, phone.id, (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign"])) && { privateKey: (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign"])).privateKey }, "GET", "/v1/convs");
  check(bad.status === 401, "chiave diversa rifiutata");
  check(HP.notifBody({ k: "file", t: "Tavola 1.pdf" }) === "📎 Tavola 1.pdf" && HP.notifBody({ k: "ring" }).startsWith("📞"), "testi delle notifiche");
} catch (e) { console.error(e); fails++; }
hub.kill();
console.log(fails ? fails + " controlli falliti" : "tutti i controlli superati");
process.exit(fails ? 1 : 0);
