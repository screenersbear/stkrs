// Keeps STKRS' own files on the phone so it opens at once, even offline (his scraps live in IndexedDB, never here).
// Network first for the page itself, so an update shows on the next open; the cache answers when there is no network.
// The whole app is stored before the copy from the last build goes (2026-12-24: after an update it held the page alone, and
// without signal STKRS opened with no buttons). tools/build-site.mjs writes the build's name and its files in here.
const CACHE_NAME = 'stkrs-v50';
const FILES = ['./', './index.html'];
const OLD_FILES = []; // old/, for a browser that cannot read today's code
const readsToday = () => { try { return !!new Function('var a; return !a?.b'); } catch (e) { return false; } };
const fresh = (path) => new Request(path, { cache: 'no-cache', credentials: 'same-origin' });
self.addEventListener('install', (event) => {
  const all = readsToday() ? FILES : FILES.concat(OLD_FILES);
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(all.map(fresh))).then(() => self.skipWaiting()));
});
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
