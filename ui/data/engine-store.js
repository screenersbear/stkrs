// THE MAC VERSION'S STORE: the page talks to the engine on this Mac (bin/stkrs-engine.mjs), which keeps the notes
// folder and syncs it. Every call carries the key the app was started with (?k= in the address).

export function makeEngineStore({ key = '', fetcher = (...a) => fetch(...a) } = {}) {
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
  const store = {
    kind: 'mac',
    async hello() { return call('GET', './api/hello'); },
    async list() { const got = await call('GET', './api/scraps'); version = got.version ?? version; return got.scraps ?? []; },
    async save(scrap) { const got = await call('POST', './api/save', { scrap }); version = got.version ?? version; if (!got.ok) throw new Error(got.error); return got.scrap; },
    async remove(id) { const got = await call('POST', './api/remove', { id }); version = got.version ?? version; return got.ok; },
    async open(what) { return call('POST', './api/open', { what }); },
    async pair(keyText) { return call('POST', './api/pair', { key: keyText }); },
    async lookNow() { return call('POST', './api/look', {}); },
    status: () => syncLine,
    // Asks every 2 seconds whether anything changed (the phone's scraps arriving, Mother filing one); onChange() then.
    watch(onChange) {
      clearInterval(timer);
      timer = setInterval(async () => {
        try {
          const got = await call('GET', './api/version');
          syncLine = got.sync?.error || (got.sync?.lastLook ? 'Syncing with your phone.' : '');
          if (got.version !== undefined && got.version !== version) { version = got.version; onChange(); }
        } catch { syncLine = 'The engine is restarting.'; }
      }, 2000);
    },
  };
  return store;
}
