// Prova del gioco sul telefono contro il Hub reale: pulsante nell'app, caricamento, menu, scelta, incontro, uscita, regole della pagina.
// Uso: node test/gioco_e2e.mjs <hubd> [cartella per le schermate] ; serve playwright e la cartella nfc/ preparata.
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require(execFileSync("npm", ["root", "-g"]).toString().trim() + "/playwright"); }
const bin = process.argv[2], foto = process.argv[3], motore = process.env.MOTORE || "chromium";
const dir = mkdtempSync(join(tmpdir(), "gioco-")), port = 20000 + Math.floor(Math.random() * 20000);
const env = { ...process.env, HUB_INSECURE_HTTP: "1", HUB_LISTEN: "127.0.0.1:" + port, HUB_ADMIN: "127.0.0.1:" + (port + 1), HUB_DATA: join(dir, "data"), HUB_KEY_FILE: join(dir, "s", "data.key"),
  HUB_VAPID_FILE: join(dir, "s", "vapid.txt"), HUB_APP_DIR: new URL("../app", import.meta.url).pathname, HUB_GAME_DIR: new URL("../nfc", import.meta.url).pathname };
const hub = spawn(bin, [], { env, stdio: "ignore" }), base = "http://127.0.0.1:" + port;
let fails = 0; const check = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let b;
try {
  for (let i = 0; i < 50; i++) { try { await fetch(base + "/v1/caps"); break; } catch { await sleep(100); } }
  b = await pw[motore].launch(motore === "chromium" ? { args: ["--autoplay-policy=no-user-gesture-required", "--no-sandbox"] } : {});
  const x = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "allow" });
  const p = await x.newPage(), err = [], rete = [];
  p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => { if (m.type() === "error") err.push(m.text().slice(0, 200)); });
  p.on("response", (r) => { if (r.url().includes("/nfc/") && r.status() >= 400) rete.push(r.status() + " " + r.url().slice(-60)); });
  const scatta = async (n) => { if (foto) await p.screenshot({ path: join(foto, n + ".png") }); };
  await p.addInitScript(() => { try { Object.defineProperty(navigator, "standalone", { get: () => true }); } catch (e) { /* già così */ } });      // come aperta dall'icona
  // app con un telefono già collegato (finto: basta vedere l'elenco)
  await p.goto(base + "/");
  await p.evaluate(async () => { await HP.deviceKey(); await HP.set("dev", { id: "prova", owner: "mac-prova" }); await HP.set("notifSkip", 1); await HP.set("cache", { me: "mac-prova", persons: { "mac-prova": "Prova" }, convs: [] }); });
  await p.route("**/v1/convs", (r) => r.fulfill({ json: { me: "mac-prova", persons: { "mac-prova": "Prova", "mac-anna": "Anna" }, convs: [{ conv: "all", tag: "t1", lastSeq: 0, read: 0, unread: 0, members: [] }] } }));
  await p.goto(base + "/"); const elenco = await p.waitForSelector("#b-game:not([hidden])", { timeout: 8000 }).then(() => true, () => false);
  if (!elenco && motore === "webkit") console.log("     il WebKit di prova non conserva il telefono finto: si parte dalla pagina del gioco"); else check(elenco, "nell'app c'è il pulsante del gioco");
  await sleep(500); await scatta("1-connect");
  err.length = 0;
  const t0 = Date.now(); if (elenco) await p.tap("#b-game"); else await p.goto(base + "/nfc/"); await p.waitForURL(/\/nfc\/[0-9a-f]{12}\/$/); check(true, "si arriva al gioco");
  await p.waitForFunction(() => /Tocca per iniziare/i.test(document.body.innerText) || /Tocca per iniziare/i.test(document.body.textContent), null, { timeout: 60000 });
  console.log("     pronto in", Date.now() - t0, "ms"); await sleep(400); await scatta("2-copertina");
  await p.touchscreen.tap(195, 422);
  await p.waitForFunction(() => window.NFCHost && NFCHost.info(), null, { timeout: 30000 }); await sleep(2500); await p.touchscreen.tap(150, 422);
  await p.waitForFunction(() => { const i = NFCHost.info(); return i.menu && !i.sigla; }, null, { timeout: 60000 }); await sleep(1500); await scatta("3-menu");
  check(await p.evaluate(() => getComputedStyle(document.getElementById("via")).display !== "none"), "nel menu c'è il ritorno a Hyper+");
  const batti = (k) => p.evaluate((k) => { dispatchEvent(new KeyboardEvent("keydown", { code: k, cancelable: true })); setTimeout(() => dispatchEvent(new KeyboardEvent("keyup", { code: k, cancelable: true })), 60); }, k);
  await batti("Enter"); await sleep(2500); await scatta("4-scelta");
  for (let i = 0; i < 60; i++) { if (await p.evaluate(() => NFCHost.info().incontro)) break; await batti("Enter"); await sleep(500); }
  check(await p.evaluate(() => NFCHost.info().incontro), "l'incontro parte"); await sleep(6000); await scatta("5-incontro");
  const f0 = await p.evaluate(() => NFCHost.info().f); await sleep(2000); const f1 = await p.evaluate(() => NFCHost.info().f); console.log("     passi al secondo", (f1 - f0) / 2);
  check(await p.evaluate(() => getComputedStyle(document.getElementById("tocco")).display === "block" && getComputedStyle(document.getElementById("via")).display === "none"), "comandi a schermo accesi, ritorno nascosto durante l'incontro");
  // gli sblocchi restano sul telefono
  await p.evaluate(() => NFC_TEST_SEND({ t: "fine", r: { vincitore: 1, danni: { p2: 0 } }, chi: ["01-nane", "nfc5", 3] }));
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem("nfc-progressi"))); check(s.difficile === 1 && s.perfette === 1, "vittoria segnata sul telefono");
  await p.goto(base + "/nfc/"); await p.waitForFunction(() => window.NFC_MATCH); check(await p.evaluate(() => NFC_MATCH.menu.cpu.scelta.p1.includes("nfc33")), "alla riapertura la nutria sbloccata c'è");
  const casse = await p.evaluate(async () => { let n = 0; for (const k of await caches.keys()) for (const q of await (await caches.open(k)).keys()) if (q.url.includes("/nfc/")) n++; return n; }); check(casse === 0, "il gioco non finisce nella copia dell'app");
  await p.tap("#via"); await p.waitForSelector(elenco ? "#list:not([hidden])" : "#setup:not([hidden])", { timeout: 8000 }); check(new URL(p.url()).pathname === "/", "si torna a Hyper+");
  check(!rete.length, "nessun file mancante " + rete.slice(0, 5).join(" | ")); check(!err.length, "nessun errore nella pagina " + err.slice(0, 5).join(" | "));
} catch (e) { check(false, String(e).slice(0, 400)); try { const p = b.contexts()[0].pages()[0]; console.log("     " + p.url(), (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 300), await p.evaluate(() => window.NFCHost ? JSON.stringify({ ...NFCHost.info(), stato: 0 }) : "")); } catch (x) { /* pagina chiusa */ } } finally { if (b) await b.close(); hub.kill(); }
process.exit(fails ? 1 : 0);
