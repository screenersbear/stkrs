// THE PHONE VERSION'S STORE (docs/SYNC.md). A scrap is kept on the phone first (instant, works offline), then sent
// straight to his private sync repo (rounds-data); the Mac picks it up from there within seconds. Nothing to tap: a save
// sends itself, and while the app is open it looks for the Mac's changes on its own. Until the phone is paired, scraps
// simply stay on the phone and go up the moment it is.
import { allScraps, dropScrap, getMeta, getScrap, putScrap, setMeta } from './idb.js';
import { SyncError, deleteFile, readBlob, readFile, readRaw, readTree, writeBase64, writeFile } from './github.js';
import { blobToBase64 } from './bytes.js';
import { pathOfFile } from '../logic/attachments.mjs';
import { idOfPath, pathOf, readScrap, tidy, writeScrap } from '../logic/scrap-format.mjs';
import { pathFor } from '../logic/file-names.mjs';
import { mergeCopies } from '../logic/merge.mjs';
import { newId } from '../logic/ids.mjs';

const AT_ONCE = 8; // notes fetched from GitHub together on a pull
const REDRAW_EVERY = 5000; // ms between wall redraws on a big first pull: more often left the jot bar hard to tap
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

// A file's bytes on the phone, kept as plain bytes and a type rather than as a Blob: Safari's storage can turn a Blob
// down ("Error preparing Blob/File data"), but always takes an ArrayBuffer.
async function keepBytes(name, blob) {
  await setMeta(`file:${name}`, { type: blob.type || 'application/octet-stream', bytes: await blob.arrayBuffer() });
}
async function bytesOf(name) {
  const kept = await getMeta(`file:${name}`, null);
  if (!kept) return null;
  return kept instanceof Blob ? kept : new Blob([kept.bytes], { type: kept.type });
}

export function makePhoneStore() {
  let onChange = () => {};
  let busy = false;
  let quiet = 0;
  let timer = null;
  let error = '';
  let lastAt = null;
  let waiting = 0;
  const urls = new Map(); // file name -> a URL for its bytes on this phone
  const dirty = async () => new Set(await getMeta('dirty', []));
  const mark = async (id) => { const d = await dirty(); d.add(id); await setMeta('dirty', [...d]); };

  // Where a scrap's file is: the path GitHub gave last time, the old "<id>.md" for one sent before file names could be
  // read, or a new readable name for one never sent.
  const fileOf = (paths, known, scrap, id) => paths[id] ?? (known[id] || !scrap ? pathOf(id) : pathFor(scrap));

  // Photos and files first, so a note never arrives on the Mac before its photo. A file that is already there (sent
  // once, the answer lost) counts as sent.
  async function pushFiles(cfg) {
    const queue = await getMeta('filesToSend', []);
    const left = [];
    for (const name of queue) {
      const blob = await bytesOf(name);
      if (!blob) continue;
      try { await writeBase64(cfg, pathOfFile(name), await blobToBase64(blob), undefined, 'A file from the phone'); } catch (ex) { left.push(name); if (ex instanceof SyncError) throw ex; }
    }
    await setMeta('filesToSend', left);
    return left.length;
  }

  async function push(cfg) {
    const filesLeft = await pushFiles(cfg);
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
    waiting = d.size + Object.keys(gone).length + filesLeft;
  }

  async function pull(cfg) {
    // A phone from before readable file names has no paths yet: it looks at the whole list once to learn them.
    const paths = await getMeta('paths', null);
    const got = await readTree(cfg, paths ? await getMeta('etag', '') : '');
    if (!got.changed) return false;
    const known = await getMeta('shas', {});
    const plan = planPull(got.tree, known, await dirty());
    await setMeta('paths', plan.paths);
    // A few at a time, and the wall shows each batch as it lands: a fresh phone pulls a thousand notes in well under a
    // minute, and one closed halfway carries on from where it stopped.
    let shown = Date.now();
    for (let at = 0; at < plan.fetch.length; at += AT_ONCE) {
      const batch = plan.fetch.slice(at, at + AT_ONCE);
      const texts = await Promise.all(batch.map(({ sha }) => readBlob(cfg, sha)));
      for (const [i, { id, sha }] of batch.entries()) {
        const scrap = readScrap(texts[i], id);
        if (scrap) await putScrap(scrap);
        known[id] = sha;
      }
      await setMeta('shas', known);
      if (Date.now() - shown > REDRAW_EVERY) { shown = Date.now(); onChange(); } // not after every batch: the wall is big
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
    // A photo or file: kept on the phone at once (shown from here), sent to the private repo with the next sync.
    async putFile(name, blob) {
      await keepBytes(name, blob);
      await setMeta('filesToSend', [...new Set([...(await getMeta('filesToSend', [])), name])]);
      waiting += 1; quiet = 0; later(250);
      return name;
    },
    // Where to show it from: the phone's own copy, or, for one from the Mac, fetched once from the repo and kept.
    async fileUrl(name) {
      if (urls.has(name)) return urls.get(name);
      let blob = await bytesOf(name);
      const cfg = readConfig();
      if (!blob && cfg) {
        try { blob = await readRaw(cfg, pathOfFile(name)); } catch { blob = null; }
        if (blob) await keepBytes(name, blob);
      }
      if (!blob) return '';
      urls.set(name, URL.createObjectURL(blob));
      return urls.get(name);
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
