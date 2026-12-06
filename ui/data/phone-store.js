// THE PHONE VERSION'S STORE (docs/SYNC.md). A scrap is kept on the phone first (instant, works offline), then sent
// straight to his private sync repo (rounds-data); the Mac picks it up from there within seconds. Nothing to tap: a save
// sends itself, and while the app is open it looks for the Mac's changes on its own. Until the phone is paired, scraps
// simply stay on the phone and go up the moment it is.
import { allScraps, dropScrap, getMeta, getScrap, putScrap, setMeta } from './idb.js';
import { SyncError, deleteFile, readBlob, readFile, readTree, writeFile } from './github.js';
import { idOfPath, pathOf, readScrap, tidy, writeScrap } from '../logic/scrap-format.mjs';
import { pathFor } from '../logic/file-names.mjs';
import { mergeCopies } from '../logic/merge.mjs';
import { newId } from '../logic/ids.mjs';
import { nextLookMs, planPull, syncLine } from '../logic/sync-plan.mjs';
import { readPair, renamedRepo, validRepo, looksLikeKey } from '../logic/pair.mjs';

const PAIR = 'stkrs-pair';
const OLD_PAIR = 'bandwagon-pair'; // where a phone paired before the rename (2 December 2026) kept it
export function readConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(PAIR) ?? localStorage.getItem(OLD_PAIR) ?? 'null');
    return c && looksLikeKey(c.key) && validRepo(c.repo) ? { ...c, repo: renamedRepo(c.repo) } : null;
  } catch { return null; }
}
export function saveConfig(cfg) { try { localStorage.setItem(PAIR, JSON.stringify(cfg)); localStorage.removeItem(OLD_PAIR); } catch { /* private mode: pairing lasts this visit */ } }
export function forgetConfig() { try { localStorage.removeItem(PAIR); localStorage.removeItem(OLD_PAIR); } catch { /* nothing kept */ } }

// A pairing link in the address: keep the key, and take it out of the address once the app is on the home screen.
export function pairFromAddress(loc = location, hist = history) {
  const got = readPair(loc.hash);
  if (!got) return false;
  saveConfig({ key: got.key, repo: got.repo });
  const standalone = matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) hist.replaceState(null, '', loc.pathname + loc.search);
  return true;
}

export function makePhoneStore() {
  let onChange = () => {};
  let busy = false;
  let quiet = 0;
  let timer = null;
  let error = '';
  let lastAt = null;
  let waiting = 0;
  const dirty = async () => new Set(await getMeta('dirty', []));
  const mark = async (id) => { const d = await dirty(); d.add(id); await setMeta('dirty', [...d]); };

  // Where a scrap's file is: the path GitHub gave last time, the old "<id>.md" for one sent before file names could be
  // read, or a new readable name for one never sent.
  const fileOf = (paths, known, scrap, id) => paths[id] ?? (known[id] || !scrap ? pathOf(id) : pathFor(scrap));

  async function push(cfg) {
    const known = await getMeta('shas', {});
    const paths = await getMeta('paths', {});
    const d = await dirty();
    const gone = await getMeta('deleted', {});
    for (const [id, sha] of Object.entries(gone)) {
      if (await deleteFile(cfg, fileOf(paths, known, null, id), sha, 'Thrown away on the phone')) { delete gone[id]; delete known[id]; delete paths[id]; }
    }
    for (const id of d) {
      let scrap = await getScrap(id);
      if (!scrap) { d.delete(id); continue; }
      const path = fileOf(paths, known, scrap, id);
      let sha = await writeFile(cfg, path, writeScrap(scrap), known[id], 'From the phone');
      if (sha === null) { // the Mac changed it too: join the two, then send again
        const there = await readFile(cfg, path);
        const { keep, extra } = mergeCopies(scrap, there ? readScrap(there.text, id) : null, () => newId(new Date()));
        scrap = keep;
        await putScrap(keep);
        if (extra) { await putScrap(extra); d.add(extra.id); }
        sha = await writeFile(cfg, path, writeScrap(keep), there?.sha, 'From the phone (joined)');
      }
      if (sha) { known[id] = sha; paths[id] = path; d.delete(id); }
    }
    await setMeta('shas', known);
    await setMeta('paths', paths);
    await setMeta('dirty', [...d]);
    await setMeta('deleted', gone);
    waiting = d.size + Object.keys(gone).length;
  }

  async function pull(cfg) {
    // A phone from before readable file names has no paths yet: it looks at the whole list once to learn them.
    const paths = await getMeta('paths', null);
    const got = await readTree(cfg, paths ? await getMeta('etag', '') : '');
    if (!got.changed) return false;
    const known = await getMeta('shas', {});
    const plan = planPull(got.tree, known, await dirty());
    await setMeta('paths', plan.paths);
    for (const { id, sha } of plan.fetch) {
      const scrap = readScrap(await readBlob(cfg, sha), id);
      if (scrap) await putScrap(scrap);
      known[id] = sha;
    }
    for (const id of plan.gone) { await dropScrap(id); delete known[id]; }
    await setMeta('shas', known);
    await setMeta('etag', got.etag);
    return plan.fetch.length + plan.gone.length > 0;
  }

  async function syncNow() {
    const cfg = readConfig();
    if (!cfg || busy) return false;
    busy = true;
    let changed = false;
    try {
      await push(cfg);
      changed = await pull(cfg);
      error = '';
      lastAt = Date.now();
    } catch (ex) {
      error = ex instanceof SyncError && ex.kind === 'offline' ? '' : ex.message;
    } finally {
      busy = false;
    }
    quiet = changed ? 0 : quiet + 1;
    if (changed) onChange();
    return changed;
  }

  const later = (ms) => { clearTimeout(timer); timer = setTimeout(async () => { if (document.visibilityState !== 'hidden') await syncNow(); later(nextLookMs(quiet)); }, ms); };

  return {
    kind: 'phone',
    paired: () => !!readConfig(),
    async hello() { return { ok: true, mode: 'phone' }; },
    async list() { return (await allScraps()).map(tidy).filter(Boolean); },
    async save(scrap) { const s = tidy(scrap); await putScrap(s); await mark(s.id); waiting += 1; quiet = 0; later(250); return s; },
    async remove(id) {
      await dropScrap(id);
      const known = await getMeta('shas', {});
      if (known[id]) { const gone = await getMeta('deleted', {}); gone[id] = known[id]; await setMeta('deleted', gone); }
      const d = await dirty(); d.delete(id); await setMeta('dirty', [...d]);
      later(250);
      return true;
    },
    async importMany(scraps) {
      let added = 0;
      for (const s of scraps) { if (!(await getScrap(s.id))) { await putScrap(tidy(s)); await mark(s.id); added += 1; } }
      later(250);
      return { ok: true, added, skipped: scraps.length - added };
    },
    status: () => (readConfig() ? syncLine({ waiting, online: navigator.onLine, error, lastAt }) : 'Only on this phone. Pair it with your Mac to sync.'),
    lookNow: () => syncNow(),
    watch(cb) {
      onChange = cb;
      later(50);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { quiet = 0; later(50); } });
      addEventListener('online', () => later(50));
    },
    idOf: idOfPath,
  };
}
