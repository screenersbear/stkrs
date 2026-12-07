// Keeps STKRS' own files on the phone so it opens at once, even offline (his scraps live in IndexedDB, never here).
// Network first for the page itself, so an update shows on the next open; the cache answers when there is no network.
const CACHE_NAME = 'stkrs-v32';
self.addEventListener('install', (event) => { self.skipWaiting(); event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(['./', './index.html']))); });
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return; // GitHub's API is never cached
  // no-cache: always ask GitHub Pages whether a file changed, so an update is never held back by the browser's own copy.
  event.respondWith(fetch(event.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)); }
    return res;
  }).catch(() => caches.match(event.request, { ignoreSearch: true })));
});
