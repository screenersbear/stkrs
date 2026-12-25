import { blobToBase64 } from './bytes.js';

// THE MAC VERSION'S STORE: the page talks to the engine on this Mac (bin/stkrs-engine.mjs), which keeps the notes
// folder and syncs it. Every call carries the key the app was started with (?k= in the address).

export function makeEngineStore({ key = '', fetcher = (...a) => fetch(...a), reload = () => location.reload() } = {}) {
  const call = async (method, path, body) => {
    const res = await fetcher(path, { method, cache: 'no-store', headers: { 'x-bw-token': key, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    const got = await res.json().catch(() => ({ ok: false, error: 'The engine did not answer.' }));
    if (!res.ok && !got.error) got.error = `The engine answered ${res.status}.`;
    return got;
  };
  let version = -1;
  let timer = null;
  let syncLine = '';
  let build = ''; // the STKRS this page came from
  const store = {
    kind: 'mac',
    async hello() { return call('GET', './api/hello'); },
    async list() { const got = await call('GET', './api/scraps'); version = got.version ?? version; return got.scraps ?? []; },
    async save(scrap, from, base) { const got = await call('POST', './api/save', { scrap, from, base }); version = got.version ?? version; if (!got.ok) throw new Error(got.error); return got.scrap; },
    async remove(id) { const got = await call('POST', './api/remove', { id }); version = got.version ?? version; return got.ok; },
    // A photo or file for a note, kept by the engine in stkrs/files/ (it syncs with the notes).
    async putFile(name, blob) {
      const got = await call('POST', './api/file', { name, data: await blobToBase64(blob) });
      if (!got.ok) throw new Error(got.error);
      return name;
    },
    // A photo shown in the page can't send the key in a header, so it rides in the address (this Mac only).
    fileUrl: async (name) => `./api/file?name=${encodeURIComponent(name)}&k=${encodeURIComponent(key)}`,
    // A shared PDF or card (ui/components/share.js): kept in Downloads on this Mac and opened, where the Mac's own Share is.
    async shareOut(name, blob) { return call('POST', './api/share-out', { name, data: await blobToBase64(blob) }); },
    async open(what) { return call('POST', './api/open', { what }); },
    async pair(keyText) { return call('POST', './api/pair', { key: keyText }); },
    async lookNow() { return call('POST', './api/look', {}); },
    status: () => syncLine,
    // Asks every 2 seconds whether anything changed (the phone's scraps arriving, Mother filing one); onChange() then.
    // loadQuiet(): the page's watch on whether he is using it (ui/components/quiet.js), so a newer STKRS goes in only
    // then. Loaded with the first look, two seconds in, so the page opens as fast without it.
    watch(onChange, loadQuiet) {
      clearInterval(timer);
      let loading = null;
      let pressed = false; // pressed or typed anything since the page opened, before the watch loaded
      for (const what of ['keydown', 'input', 'pointerdown', 'wheel', 'drop']) addEventListener(what, () => { pressed = true; }, { capture: true, passive: true, once: true });
      timer = setInterval(async () => {
        loading = loading || Promise.resolve(loadQuiet?.({ pressedBefore: () => pressed })).catch(() => { loading = null; });
        const quiet = await loading;
        try {
          const why = quiet?.why?.() ?? ''; // why an update would wait now, for the engine's log
          const got = await call('GET', `./api/version${quiet?.half() ? '?half=1&' : '?'}why=${encodeURIComponent(why)}`);
          syncLine = got.sync?.error || (got.sync?.lastLook ? 'Syncing with your phone.' : '');
          if (got.version !== undefined && got.version !== version) { version = got.version; onChange(); }
          // The engine is a newer STKRS than this page (the PC, updated with the window open): load the new page, when he
          // is not using this one (2026-12-24: it stayed old until the window was closed).
          build = build || got.build || '';
          if (got.build && got.build !== build) await quiet?.offer(reload);
          if (got.update) await quiet?.offer(() => call('POST', './api/update', {}));
        } catch { syncLine = 'The engine is restarting.'; }
      }, 2000);
    },
  };
  return store;
}
