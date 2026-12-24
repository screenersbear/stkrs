// THE PHONE'S OWN SHELF (IndexedDB): every scrap is kept here first, so capture is instant and works offline, and the
// sync sends it on. Two stores: scraps (by id) and meta (small values: the versions GitHub last had, what waits to send).

const NAME = 'bandwagon'; // its first name, kept: a new name would leave the scraps already on his phone behind

function open() {
  return new Promise((done, fail) => {
    const req = indexedDB.open(NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('scraps', { keyPath: 'id' });
      req.result.createObjectStore('meta');
    };
    req.onsuccess = () => done(req.result);
    req.onerror = () => fail(req.error);
  });
}

let dbp = null;
const db = () => (dbp ??= open());

async function go(store, mode, work) {
  const d = await db();
  return new Promise((done, fail) => {
    const tx = d.transaction(store, mode);
    const got = work(tx.objectStore(store));
    tx.oncomplete = () => done(got?.result);
    tx.onerror = () => fail(tx.error);
  });
}

export const allScraps = () => go('scraps', 'readonly', (s) => s.getAll());
export const getScrap = (id) => go('scraps', 'readonly', (s) => s.get(id));
export const putScrap = (scrap) => go('scraps', 'readwrite', (s) => s.put(scrap));
export const dropScrap = (id) => go('scraps', 'readwrite', (s) => s.delete(id));
export const getMeta = async (key, fallback) => (await go('meta', 'readonly', (s) => s.get(key))) ?? fallback;
// Reads a value and writes what change(value) gives, in one step, so nothing saved in between is lost.
const swap = (store, key, change, ...at) => go(store, 'readwrite', (s) => {
  const req = s.get(key);
  req.onsuccess = () => { const next = change(req.result); if (next !== undefined) s.put(next, ...at); };
});
export const changeMeta = (key, fallback, change) => swap('meta', key, (value) => change(value ?? fallback), key);
export const changeScrap = (id, change) => swap('scraps', id, change); // change gives the scrap to keep, or undefined to leave it
export const setMeta = (key, value) => go('meta', 'readwrite', (s) => s.put(value, key));
