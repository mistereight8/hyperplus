// Hyper+ Connect — libreria condivisa da app e service worker. Nessuna dipendenza.
// Chiave del dispositivo: ECDSA P-256 creata con WebCrypto come NON esportabile e conservata in IndexedDB.
(function (root) {
  "use strict";
  const HP = {};

  HP.b64u = (buf) => {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let s = "";
    for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  HP.unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
  HP.hex = (buf) => Array.from(new Uint8Array(buf), (x) => x.toString(16).padStart(2, "0")).join("");

  // ---- IndexedDB: kv (impostazioni e chiave), msgs (copia locale), inbox (testi arrivati con le notifiche) ----
  let dbp = null;
  HP.db = () => dbp || (dbp = new Promise((ok, ko) => {
    const r = indexedDB.open("hyperplus-connect", 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore("kv");
      d.createObjectStore("msgs", { keyPath: ["conv", "seq"] });
      d.createObjectStore("inbox", { keyPath: ["c", "s"] });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  }));
  const tx = async (store, mode, fn) => {
    const d = await HP.db();
    return new Promise((ok, ko) => {
      const t = d.transaction(store, mode);
      const res = fn(t.objectStore(store));
      t.oncomplete = () => ok(res && "result" in res ? res.result : res);
      t.onerror = () => ko(t.error);
    });
  };
  HP.get = (k) => tx("kv", "readonly", (s) => s.get(k));
  HP.set = (k, v) => tx("kv", "readwrite", (s) => s.put(v, k));
  HP.del = (k) => tx("kv", "readwrite", (s) => s.delete(k));
  HP.putAll = (store, items) => tx(store, "readwrite", (s) => { items.forEach((i) => s.put(i)); });
  HP.range = (store, lo, hi) => tx(store, "readonly", (s) => s.getAll(IDBKeyRange.bound(lo, hi)));
  HP.clear = (store) => tx(store, "readwrite", (s) => s.clear());

  // ---- Coda e sopralluoghi: archivio a parte, così l'altro non cambia versione ----
  // out: ciò che aspetta di partire; sites e items: i sopralluoghi con foto, note, misure e voci
  let qp = null;
  HP.qdb = () => qp || (qp = new Promise((ok, ko) => {
    const r = indexedDB.open("hyperplus-connect-coda", 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore("out", { keyPath: "id" });
      d.createObjectStore("sites", { keyPath: "id" });
      d.createObjectStore("items", { keyPath: "id" }).createIndex("sid", "sid");
    };
    r.onsuccess = () => { r.result.onclose = () => { qp = null; }; ok(r.result); };
    r.onerror = () => { qp = null; ko(r.error); };
  }));
  const qtx = async (store, mode, fn) => {
    const d = await HP.qdb();
    return new Promise((ok, ko) => {
      const t = d.transaction(store, mode);
      const res = fn(t.objectStore(store));
      t.oncomplete = () => ok(res && "result" in res ? res.result : res);
      t.onerror = t.onabort = () => ko(t.error || new Error("memoria del telefono piena"));
    });
  };
  HP.q = {
    get: (st, id) => qtx(st, "readonly", (s) => s.get(id)),
    all: (st) => qtx(st, "readonly", (s) => s.getAll()),
    put: (st, v) => qtx(st, "readwrite", (s) => s.put(v)),
    del: (st, id) => qtx(st, "readwrite", (s) => s.delete(id)),
    clear: (st) => qtx(st, "readwrite", (s) => s.clear()),
    items: (sid) => qtx("items", "readonly", (s) => s.index("sid").getAll(sid)),
  };

  // ---- Chiave del dispositivo ----
  HP.deviceKey = async () => {
    let k = await HP.get("key");
    if (!k) {
      k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
      await HP.set("key", k);
    }
    return k;
  };
  HP.publicRaw = async (k) => new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey));
  HP.fingerprint = async (raw) => HP.b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", raw)).slice(0, 9));

  // ---- Richieste firmate (stesso testo del Hub: HP1, metodo, percorso, ora, nonce, hash del corpo) ----
  // ms: attesa massima; fuori studio l'indirizzo del NAS non risponde e senza limite si resterebbe fermi per un minuto.
  HP.within = (ms) => { if (!ms || typeof AbortController === "undefined") return undefined; const a = new AbortController(); setTimeout(() => a.abort(), ms); return a.signal; };
  HP.signedFetch = async (base, dev, key, method, path, body, ms) => {
    const raw = body === undefined ? new Uint8Array() : new TextEncoder().encode(JSON.stringify(body));
    const bodyHash = HP.hex(await crypto.subtle.digest("SHA-256", raw));
    const ts = String(Date.now());
    const nonce = HP.b64u(crypto.getRandomValues(new Uint8Array(16)));
    const canon = ["HP1", method, path, ts, nonce, bodyHash].join("\n");
    const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key.privateKey, new TextEncoder().encode(canon));
    const headers = { "X-HP-Device": dev, "X-HP-Time": ts, "X-HP-Nonce": nonce, "X-HP-Body": bodyHash, "X-HP-Sig": HP.b64u(sig) };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(base + path, { method, headers, body: body === undefined ? undefined : raw, cache: "no-store", signal: HP.within(ms) });
  };

  // Caricamento di un file (foto, video): corpo grezzo, hash firmato nell'intestazione.
  HP.signedUpload = async (base, dev, key, path, blob) => {
    const raw = new Uint8Array(await blob.arrayBuffer());
    const bodyHash = HP.hex(await crypto.subtle.digest("SHA-256", raw));
    const ts = String(Date.now());
    const nonce = HP.b64u(crypto.getRandomValues(new Uint8Array(16)));
    const canon = ["HP1", "PUT", path, ts, nonce, bodyHash].join("\n");
    const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key.privateKey, new TextEncoder().encode(canon));
    return fetch(base + path, { method: "PUT", body: raw, cache: "no-store", headers: { "Content-Type": "application/octet-stream",
      "X-HP-Device": dev, "X-HP-Time": ts, "X-HP-Nonce": nonce, "X-HP-Body": bodyHash, "X-HP-Sig": HP.b64u(sig) } });
  };

  // ---- Testi delle notifiche ----
  HP.notifTitle = (p) => p.f || "Hyper+";
  HP.notifBody = (p) => {
    if (p.k === "ring") return "📞 Ti sta chiamando";
    if (p.k === "knock") return "✊ Ti ha bussato";
    if (p.k === "file") return "📎 " + (p.t || "Allegato");
    return p.t || "Nuovo messaggio";
  };

  if (typeof module !== "undefined" && module.exports) module.exports = HP;
  root.HP = HP;
})(typeof self !== "undefined" ? self : globalThis);
