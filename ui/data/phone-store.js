// THE PHONE VERSION'S STORE (docs/SYNC.md). A scrap is kept on the phone first (instant, works offline), then sent
// straight to his private sync repo (rounds-data); the Mac picks it up from there within seconds. Nothing to tap: a save
// sends itself, and while the app is open it looks for the Mac's changes on its own. Until the phone is paired, scraps
// simply stay on the phone and go up the moment it is.
import { allScraps, changeMeta, changeScrap, dropScrap, getMeta, getScrap, putScrap, setMeta } from './idb.js';
import { SyncError, deleteFile, readBlob, readFile, readRaw, readTree, sendNewFile, writeFile } from './github.js';
import { blobToBase64 } from './bytes.js';
import { pathOfFile } from '../logic/attachments.mjs';
import { idOfPath, pathOf, readScrap, tidy, writeScrap } from '../logic/scrap-format.mjs';
import { pathFor } from '../logic/file-names.mjs';
import { joinSave, mergeCopies } from '../logic/merge.mjs';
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
  // The waiting lists change one name at a time, in one step each: a send takes seconds, and what he saves meanwhile
  // must stay on them.
  const add = (list, name) => changeMeta(list, [], (all) => [...new Set([...all, name])]);
  const off = (list, name) => changeMeta(list, [], (all) => all.filter((one) => one !== name));
  const touched = new Set(); // ids saved here since they were last picked up to send
  const keepHere = async (scrap) => { await putScrap(scrap); touched.add(scrap.id); await add('dirty', scrap.id); };
  const freshId = () => newId(new Date());

  // Where a scrap's file is: the path GitHub gave last time, the old "<id>.md" for one sent before file names could be
  // read, or a new readable name for one never sent.
  const fileOf = (paths, known, scrap, id) => paths[id] ?? (known[id] || !scrap ? pathOf(id) : pathFor(scrap));

  // Photos and files first, so a note never arrives on the Mac before its photo. A file that is already there (sent
  // once, the answer lost) counts as sent.
  async function pushFiles(cfg) {
    for (const name of await getMeta('filesToSend', [])) {
      const blob = await bytesOf(name);
      let sent = !blob; // nothing kept under that name: nothing to send
      try { sent = sent || await sendNewFile(cfg, pathOfFile(name), await blobToBase64(blob), 'A file from the phone'); } catch (ex) { if (ex instanceof SyncError) throw ex; }
      if (sent) await off('filesToSend', name);
    }
  }

  async function push(cfg) {
    await pushFiles(cfg);
    const known = await getMeta('shas', {});
    const paths = await getMeta('paths', {});
    const learned = async () => { await setMeta('shas', known); await setMeta('paths', paths); };
    for (const [id, sha] of Object.entries(await getMeta('deleted', {}))) {
      if (!await deleteFile(cfg, fileOf(paths, known, null, id), sha, 'Thrown away on the phone')) continue;
      delete known[id]; delete paths[id];
      await learned();
      await changeMeta('deleted', {}, ({ [id]: done, ...rest }) => rest);
    }
    for (const id of await dirty()) {
      touched.delete(id);
      let scrap = await getScrap(id);
      if (!scrap) { await off('dirty', id); continue; }
      const path = fileOf(paths, known, scrap, id);
      let sha = await writeFile(cfg, path, writeScrap(scrap), known[id], 'From the phone');
      if (sha === null) { // the Mac changed it too: join the two, then send again
        const there = await readFile(cfg, path);
        const { keep, extra } = mergeCopies(scrap, there ? readScrap(there.text, id) : null, freshId);
        const sent = scrap.changed;
        scrap = keep;
        await changeScrap(id, (now) => (now?.changed === sent ? keep : undefined)); // written in or thrown away since: that stands
        if (extra) await keepHere(extra);
        sha = await writeFile(cfg, path, writeScrap(keep), there?.sha, 'From the phone (joined)');
      }
      if (!sha) continue;
      known[id] = sha; paths[id] = path;
      await learned();
      if (!await getScrap(id)) await changeMeta('deleted', {}, (gone) => ({ ...gone, [id]: sha })); // thrown away while it was being sent
      if (!touched.has(id)) await off('dirty', id); // written in while it was being sent: it goes again
    }
    await count();
  }
  const count = async () => { waiting = (await dirty()).size + Object.keys(await getMeta('deleted', {})).length + (await getMeta('filesToSend', [])).length; };

  // A note from GitHub, kept here. If he saved the same note while it was on its way, the two are joined and his goes up.
  async function takeIn(scrap) {
    let extra = null;
    await changeScrap(scrap.id, (mine) => {
      if (!touched.has(scrap.id)) return scrap;
      const got = mergeCopies(mine, scrap, freshId);
      extra = got.extra;
      return got.keep;
    });
    if (extra) await keepHere(extra);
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
        if (scrap) await takeIn(scrap);
        known[id] = sha;
      }
      await setMeta('shas', known);
      if (Date.now() - shown > REDRAW_EVERY) { shown = Date.now(); onChange(); } // not after every batch: the wall is big
    }
    for (const id of plan.gone) { delete known[id]; if (!touched.has(id)) await dropScrap(id); } // written in since: it goes back up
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
    // from: the time of the copy an open note started from; a newer one that synced in since is kept too (joinSave).
    async save(scrap, from = '') {
      const s = tidy(scrap);
      const { extra } = joinSave(s, from ? await getScrap(s.id) : null, from, freshId);
      await keepHere(s);
      if (extra) { await keepHere(extra); setTimeout(() => onChange(), 0); }
      waiting += 1; quiet = 0; later(250);
      return s;
    },
    async remove(id) {
      await dropScrap(id);
      const known = await getMeta('shas', {});
      if (known[id]) await changeMeta('deleted', {}, (gone) => ({ ...gone, [id]: known[id] }));
      await off('dirty', id);
      later(250);
      return true;
    },
    // A photo or file: kept on the phone at once (shown from here), sent to the private repo with the next sync.
    async putFile(name, blob) {
      await keepBytes(name, blob);
      await add('filesToSend', name);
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
