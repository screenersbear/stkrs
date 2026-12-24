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

// One connection, kept while it works. A phone short of space can cancel a save (onabort, with no onerror), and iOS can
// drop the connection of an app long in the background: either way it is let go of and the next call opens a new one
// (2026-12-24: it stayed on the broken one, and nothing synced until STKRS was fully closed).
let dbp = null;
const letGo = (one) => { if (dbp === one) dbp = null; one.then((d) => d.close(), () => {}); };
function db() {
  if (dbp) return dbp;
  const one = open();
  dbp = one;
  one.then((d) => { d.onclose = () => letGo(one); d.onversionchange = () => letGo(one); }, () => letGo(one));
  return one;
}

async function go(store, mode, work, again = true) {
  const one = db();
  const d = await one;
  let tx;
  try { tx = d.transaction(store, mode); } catch (error) { // the connection is gone: once more, on a new one
    letGo(one);
    if (again) return go(store, mode, work, false);
    throw error;
  }
  return new Promise((done, fail) => {
    const failed = () => { letGo(one); fail(tx.error ?? new Error('The phone did not keep that.')); };
    tx.oncomplete = () => done(got?.result);
    tx.onerror = failed;
    tx.onabort = failed;
    const got = work(tx.objectStore(store));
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
