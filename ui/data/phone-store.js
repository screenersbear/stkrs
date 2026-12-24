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
import { mayGo, nextLookMs, planPull, rest, syncLine, troubleLine } from '../logic/sync-plan.mjs';
import { DATA_REPO, readPair } from '../logic/pair.mjs';
import { readConfig, saveConfig } from './pairing.js';

// A pairing link in the address: keep the key, and take it out of the address once the app is on the home screen. Only
// for his own notes repo, and one that would replace the pairing this phone has is asked about first (2026-12-24: any
// link did). Gives '' (nothing in the address, or paired already), 'paired', 'other' (not his repo) or 'ask', for
// ui/app.js to ask and then call this again with sure.
export function pairFromAddress(loc = location, hist = history, sure = false) {
  const got = readPair(loc.hash);
  if (!got) return '';
  if (got.repo !== DATA_REPO) return 'other';
  const has = readConfig();
  if (has && has.key !== got.key && !sure) return 'ask';
  const fresh = has?.key !== got.key;
  if (fresh) saveConfig({ key: got.key, repo: got.repo });
  const standalone = matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) hist.replaceState(null, '', loc.pathname + loc.search);
  return fresh ? 'paired' : '';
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
  let kind = ''; // the last trouble's kind (github.js SyncError)
  let lastAt = null;
  let waiting = 0;
  let since = 0; // when the oldest waiting change began to wait
  let pausedUntil = 0; // GitHub asked for a pause
  let told = ''; // the trouble line the wall shows now
  const resting = new Map(); // what GitHub would not take, left for a while so the rest goes (sync-plan.mjs)
  const waits = (n) => { waiting = n; since = n ? since || Date.now() : 0; };
  // One thing to send. When only this one went wrong it rests, and the next goes; anything else ends the round.
  async function one(name, send, round) {
    if (!mayGo(resting, name, Date.now())) { round.bad ??= resting.get(name).why; return; }
    try { await send(); resting.delete(name); } catch (ex) {
      if (!['server', 'slow'].includes(ex?.kind)) throw ex;
      rest(resting, name, Date.now(), ex);
      round.bad = ex;
      round.times += 1;
      if (round.times > 2) throw ex; // GitHub itself is down
    }
  }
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
  async function pushFiles(cfg, round) {
    for (const name of await getMeta('filesToSend', [])) await one(name, async () => {
      const blob = await bytesOf(name);
      let sent = !blob; // nothing kept under that name: nothing to send
      try { sent = sent || await sendNewFile(cfg, pathOfFile(name), await blobToBase64(blob), 'A file from the phone'); } catch (ex) { if (ex instanceof SyncError) throw ex; }
      if (sent) await off('filesToSend', name);
    }, round);
  }

  // What each send still without an answer holds, by id (no text: it was answered).
  const sentIs = (id, text) => changeMeta('sent', {}, ({ [id]: was, ...rest }) => (text === undefined ? rest : { ...rest, [id]: text }));

  // A note thrown away here, taken out of the repo. True: gone. False: another device changed it since, so it stays.
  // null: GitHub was busy with another write. sha: the version this phone knew ('' for one whose send was never answered).
  async function takeAway(cfg, path, sha, sent) {
    if (sha && await deleteFile(cfg, path, sha, 'Thrown away on the phone')) return true;
    const there = await readFile(cfg, path);
    if (!there) return true;
    if (there.sha !== sha && there.text !== sent) return false;
    return await deleteFile(cfg, path, there.sha, 'Thrown away on the phone') || null;
  }

  async function push(cfg, round) {
    await pushFiles(cfg, round);
    const known = await getMeta('shas', {});
    const paths = await getMeta('paths', {});
    const learned = async () => { await setMeta('shas', known); await setMeta('paths', paths); };
    for (const [id, sha] of Object.entries(await getMeta('deleted', {}))) await one(id, async () => {
      const went = await takeAway(cfg, fileOf(paths, known, null, id), sha, (await getMeta('sent', {}))[id]);
      if (went === null) return; // GitHub was busy: next look
      if (went) { delete known[id]; delete paths[id]; }
      await learned();
      await sentIs(id);
      await changeMeta('deleted', {}, ({ [id]: done, ...rest }) => rest); // changed on the Mac since: that note comes back
    }, round);
    for (const id of await dirty()) await one(id, async () => {
      touched.delete(id);
      let scrap = await getScrap(id);
      if (!scrap) { await off('dirty', id); return; }
      const path = fileOf(paths, known, scrap, id);
      // Where it goes and what goes, noted before it does: if the answer is lost, the next send knows its own words there.
      const before = (await getMeta('sent', {}))[id];
      paths[id] = path;
      await learned();
      await sentIs(id, writeScrap(scrap));
      let sha = await writeFile(cfg, path, writeScrap(scrap), known[id], 'From the phone');
      if (sha === null) {
        const there = await readFile(cfg, path);
        // His own words from a send whose answer was lost, or a refusal only because GitHub was busy: no clash.
        const mine = !there || there.sha === known[id] || there.text === before || there.text === writeScrap(scrap);
        // Else the Mac changed it too: join the two, then send again.
        const { keep, extra } = mergeCopies(scrap, mine ? null : readScrap(there.text, id), freshId, mine ? null : await oldOf(cfg, known[id], id));
        const sent = scrap.changed;
        scrap = keep;
        await changeScrap(id, (now) => (now?.changed === sent ? keep : undefined)); // written in or thrown away since: that stands
        if (extra) await keepHere(extra);
        await sentIs(id, writeScrap(keep));
        sha = await writeFile(cfg, path, writeScrap(keep), there?.sha, 'From the phone (joined)');
      }
      if (!sha) return;
      known[id] = sha;
      await learned();
      await sentIs(id);
      if (!await getScrap(id)) await changeMeta('deleted', {}, (gone) => ({ ...gone, [id]: sha })); // thrown away while it was being sent
      if (!touched.has(id)) await off('dirty', id); // written in while it was being sent: it goes again
    }, round);
    await count();
  }
  const count = async () => { waits((await dirty()).size + Object.keys(await getMeta('deleted', {})).length + (await getMeta('filesToSend', [])).length); };

  // The version both sides started from, so each one's own changes can be told apart; null when GitHub has it no more.
  const oldOf = async (cfg, sha, id) => { try { return sha ? readScrap(await readBlob(cfg, sha), id) : null; } catch (ex) { if (ex?.kind === 'offline') throw ex; return null; } };

  // A note from GitHub, kept here. If he saved the same note while it was on its way, the two are joined and his goes up.
  async function takeIn(cfg, scrap, was) {
    const base = touched.has(scrap.id) ? await oldOf(cfg, was, scrap.id) : null;
    let extra = null;
    await changeScrap(scrap.id, (mine) => {
      if (!touched.has(scrap.id)) return scrap;
      const got = mergeCopies(mine, scrap, freshId, base);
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
    const plan = planPull(got.tree, known, await dirty(), got);
    const sending = Object.keys(await getMeta('sent', {})).filter((id) => paths?.[id]); // not in the list yet, maybe: they keep their place
    await setMeta('paths', { ...(got.partial ? paths : {}), ...Object.fromEntries(sending.map((id) => [id, paths[id]])), ...plan.paths });
    // A few at a time, and the wall shows each batch as it lands: a fresh phone pulls a thousand notes in well under a
    // minute, and one closed halfway carries on from where it stopped.
    let shown = Date.now();
    for (let at = 0; at < plan.fetch.length; at += AT_ONCE) {
      const batch = plan.fetch.slice(at, at + AT_ONCE);
      const texts = await Promise.all(batch.map(({ sha }) => readBlob(cfg, sha)));
      for (const [i, { id, sha }] of batch.entries()) {
        const scrap = readScrap(texts[i], id);
        if (scrap) await takeIn(cfg, scrap, known[id]);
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
    if (!cfg || busy || Date.now() < pausedUntil) return false;
    busy = true;
    const round = { times: 0, bad: null };
    let changed = false;
    try {
      await push(cfg, round);
      changed = await pull(cfg);
      error = round.bad?.message ?? '';
      kind = round.bad?.kind ?? '';
      lastAt = Date.now();
    } catch (ex) {
      kind = ex instanceof SyncError ? ex.kind : '';
      error = kind === 'offline' ? '' : ex.message;
      if (kind === 'wait') pausedUntil = Date.now() + ex.wait * 1000;
    } finally {
      busy = false;
    }
    quiet = changed ? 0 : quiet + 1;
    if (changed || trouble() !== told) onChange();
    return changed;
  }

  const trouble = () => (readConfig() ? troubleLine({ kind, error, since, waiting, online: navigator.onLine }) : '');

  // Put away, it only looks when something still has to go (2026-12-24: a note saved on the way out stayed on the phone).
  const later = (ms) => { clearTimeout(timer); timer = setTimeout(async () => { if (waiting || document.visibilityState !== 'hidden') await syncNow(); later(nextLookMs(quiet)); }, ms); };

  return {
    kind: 'phone',
    paired: () => !!readConfig(),
    async hello() { return { ok: true, mode: 'phone' }; },
    async list() { return (await allScraps()).map(tidy).filter(Boolean); },
    // from: the time of the copy an open note started from; base: that copy. A newer one
    // that synced in since is joined with it (joinSave).
    async save(scrap, from = '', base = null) {
      const s = tidy(scrap);
      const { keep, extra } = joinSave(s, from ? await getScrap(s.id) : null, from, freshId, tidy(base));
      await keepHere(keep);
      if (extra) { await keepHere(extra); setTimeout(() => onChange(), 0); }
      waits(waiting + 1); quiet = 0; later(20);
      return keep;
    },
    async remove(id) {
      await dropScrap(id);
      const known = await getMeta('shas', {});
      if (known[id] || (await getMeta('sent', {}))[id]) await changeMeta('deleted', {}, (gone) => ({ ...gone, [id]: known[id] ?? '' }));
      await off('dirty', id);
      await count(); later(20);
      return true;
    },
    // A photo or file: kept on the phone at once (shown from here), sent to the private repo with the next sync.
    async putFile(name, blob) {
      await keepBytes(name, blob);
      await add('filesToSend', name);
      waits(waiting + 1); quiet = 0; later(20);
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
    status: () => (readConfig() ? syncLine({ waiting, online: navigator.onLine, error, lastAt }) : 'Only on this device. Pair it with your Mac to sync.'),
    // What the wall says when sync needs him ('' when all is well); asking for it is showing it.
    trouble: () => { told = trouble(); return told; },
    lookNow: () => syncNow(),
    watch(cb) {
      onChange = cb;
      count().finally(() => later(50));
      navigator.storage?.persist?.()?.catch?.(() => {}); // his notes here are not the phone's to clear when it is short of room
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { quiet = 0; later(50); } else if (waiting) later(0); });
      addEventListener('online', () => later(50));
    },
    idOf: idOfPath,
  };
}
