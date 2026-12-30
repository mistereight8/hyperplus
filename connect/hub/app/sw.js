// Service worker di Hyper+ Connect: notifiche, numero sull'icona, copia dei testi arrivati, app disponibile senza rete.
importScripts("hp.js");

const SHELL = "hp-shell-10";
const FILES = ["./", "index.html", "app.js", "sopralluogo.js", "studio.js", "hp.js", "hp-icons.js", "style.css", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png",
  "tools/ht-core.js", "tools/ht-cat-a.js", "tools/ht-cat-b.js", "tools/ht-cat-c.js", "tools/ht-cat-d.js", "tools/ht-cat-e.js",
  "tools/ht-files.js", "tools/ht-icons.js", "tools/ht-render.js", "tools/ht-ui.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// L'app si apre anche fuori dallo studio: file dell'app dalla cache, le API sempre dalla rete. Il gioco (/nfc/) è grande e resta fuori da qui.
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || u.pathname.startsWith("/v1/") || u.pathname.startsWith("/nfc/") || e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok) caches.open(SHELL).then((c) => c.put(e.request, r.clone()));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});

self.addEventListener("push", (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { p = {}; }
  e.waitUntil((async () => {
    if (p.c && p.s) await HP.putAll("inbox", [{ c: p.c, s: p.s, f: p.f || "", t: p.t || "", k: p.k || "text", at: Date.now() }]).catch(() => {});
    if (typeof p.n === "number" && self.navigator.setAppBadge) {
      try { p.n > 0 ? await self.navigator.setAppBadge(p.n) : await self.navigator.clearAppBadge(); } catch (_) {}
    }
    // Una notifica per conversazione: la nuova sostituisce la precedente (iOS propone di silenziare l'app se si accumulano).
    await self.registration.showNotification(HP.notifTitle(p), {
      body: HP.notifBody(p), tag: p.c || (p.id ? "avviso-" + p.id : "hp"), renotify: true, icon: "icon-192.png", badge: "icon-192.png",
      data: { c: p.c, s: p.s, v: p.v || "" },
    });
    const cs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    cs.forEach((c) => c.postMessage({ type: "push", c: p.c, s: p.s }));
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const tag = (e.notification.data && e.notification.data.c) || "", v = (e.notification.data && e.notification.data.v) || "";
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of cs) {
      c.postMessage({ type: "open", c: tag, v });
      if ("focus" in c) return c.focus();
    }
    return self.clients.openWindow("./?" + (v ? "v=" + encodeURIComponent(v) : "c=" + encodeURIComponent(tag)));
  })());
});
