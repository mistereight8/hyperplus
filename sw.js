// Hyper+ Connect, spike: service worker. Mostra sempre una notifica visibile (iOS non ammette push silenziose),
// aggiorna il numero sull'icona e registra l'ora di arrivo per misurare il ritardo.
function db() {
  return new Promise((ok, ko) => { const r = indexedDB.open("hpconnect", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
}
async function appendLog(entry) {
  const d = await db();
  await new Promise((ok, ko) => {
    const tx = d.transaction("kv", "readwrite"), s = tx.objectStore("kv"), g = s.get("log");
    g.onsuccess = () => { const l = g.result || []; l.push(entry); s.put(l.slice(-200), "log"); };
    tx.oncomplete = ok; tx.onerror = () => ko(tx.error);
  });
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) {}
  const from = p.from || "Hyper+";
  e.waitUntil(Promise.all([
    // solo mittente e id opaco: il testo resta nello studio
    self.registration.showNotification(from, { body: "Nuovo messaggio", tag: p.id || undefined, data: { id: p.id || "" } }),
    self.navigator.setAppBadge ? self.navigator.setAppBadge(p.n || 1).catch(() => {}) : Promise.resolve(),
    appendLog({ id: p.id, from, n: p.n || 1, t: p.t || 0, rx: Date.now() })
  ]));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = "./?msg=" + encodeURIComponent((e.notification.data || {}).id || "");
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ("focus" in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
