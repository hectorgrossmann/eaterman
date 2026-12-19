const CACHE = "eaterman-v15";
const ASSETS = [
  "./",
  "./index.html",
  "./installer.html",
  "./play.html",
  "./play/index.html",
  "./styles.css",
  "./script.js",
  "./install.js",
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Ne pas faire échouer l'install PWA si un fichier manque
      await Promise.all(
        ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn("SW cache skip", url, err);
          })
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  // Ne pas intercepter le gros package jeu (trop lourd pour le cache)
  if (url.pathname.includes("eaterman.tar.gz") || url.pathname.includes("eaterman.apk")) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetched = fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetched;
    })
  );
});
