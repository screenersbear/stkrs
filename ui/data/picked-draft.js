// PHOTOS AND FILES PICKED FOR A NOTE NOT SAVED YET (2026-12-24: the draft brought back the words but not the photos).
// They wait in the page's own storage, as plain bytes (Safari can turn a File down), until the note is kept. Loaded only
// once something is picked, or a draft with files is there to bring back.
export const PICKED_KEY = 'stkrs-draft-files'; // set while some wait, so a start without any never opens the storage

const inStore = (mode, work) => new Promise((done, fail) => {
  const req = indexedDB.open('stkrs-picked', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('files');
  req.onerror = () => fail(req.error);
  req.onsuccess = () => {
    const tx = req.result.transaction('files', mode);
    const got = work(tx.objectStore('files'));
    const end = (how, what) => { req.result.close(); how(what); };
    tx.oncomplete = () => end(done, got.result);
    tx.onabort = () => end(fail, tx.error);
  };
});

let last = Promise.resolve(); // one after another, so an older list never lands on a newer one
export function keepPicked(files) {
  last = last.then(async () => {
    try {
      if (!files.length) { localStorage.removeItem(PICKED_KEY); await inStore('readwrite', (s) => s.delete('now')); return; }
      const plain = await Promise.all(files.map(async (f) => ({ name: f.name, type: f.type, bytes: await f.arrayBuffer() })));
      await inStore('readwrite', (s) => s.put(plain, 'now'));
      localStorage.setItem(PICKED_KEY, '1');
    } catch { /* a private window, or no room: they last while the page is open */ }
  });
  return last;
}
export async function waitingPicked() {
  try { return ((await inStore('readonly', (s) => s.get('now'))) ?? []).map((f) => new File([f.bytes], f.name, { type: f.type })); } catch { return []; }
}
