const SHELL_VERSION = 18;
const CACHE_SHELL = `tab-shell-v${SHELL_VERSION}`;
const CACHE_RUNTIME = `tab-runtime-v${SHELL_VERSION}`;

const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./inventory.js",
  "./inventory-store.js",
  "./inventory-media.js",
  "./inventory-media-store.js",
  "./inventory-extended.js",
  "./inventory-places.js",
  "./inventory-duplicates.js",
  "./persist-queue.js",
];

const NETWORK_FIRST_NAMES = new Set([
  "index.html",
  "app.js",
  "styles.css",
  "inventory.js",
  "inventory-store.js",
  "inventory-media.js",
  "inventory-media-store.js",
  "inventory-extended.js",
  "inventory-places.js",
  "inventory-duplicates.js",
  "persist-queue.js",
  "tab-sw.js",
]);

// Every module is network-first: a stale cached module beside a fresh app.js
// can miss an export the new app imports, and then nothing boots.
function isNetworkFirst(url) {
  const base = url.pathname.split("/").pop() || "";
  return NETWORK_FIRST_NAMES.has(base) || base.endsWith(".js") || base.endsWith(".css");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_SHELL).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE_SHELL && key !== CACHE_RUNTIME).map((key) => caches.delete(key)),
    )).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (isNetworkFirst(url)) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_RUNTIME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html"))),
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_RUNTIME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => cached);
      return cached || network;
    }),
  );
});