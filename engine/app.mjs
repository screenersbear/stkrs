// WHAT THE MAC ENGINE ANSWERS (the window's page asks; engine/server.mjs carries it). Every part that touches the Mac
// is handed in, so the demo and the tests run the same code with stand-ins:
//   store   the notes folder (engine/folder-store.mjs)        sync    the git beat (engine/sync.mjs), or null
//   mother  Mother's connected folder + the status file       opener  opens the key page or the folder
//   shareOut(name, bytes) -> true when a shared PDF or card was kept in Downloads and opened (engine/io/share-out.mjs)
//   updater  looks for a newer STKRS (engine/update.mjs), or null
//   build   which STKRS this is, so a window left open over an update loads the new page ('' when not known)
//   checkKey(key, repo) -> { ok, why? }: can this key reach the private repo?
import { tidy } from '../ui/logic/scrap-format.mjs';
import { pairLink, DATA_REPO, looksLikeKey } from '../ui/logic/pair.mjs';
import { lessonsFor, statusOf } from './logic/mother-notes.mjs';
import { isFileName, MOST_BYTES, typeOf } from '../ui/logic/attachments.mjs';
import { joinSave } from '../ui/logic/merge.mjs';
import { newId } from '../ui/logic/ids.mjs';
import { isShareName } from '../ui/logic/share-note.mjs';

// machine: 'mac' or 'pc' (engine/logic/platform.mjs), so the page marks a new note as from this computer.
export function makeApp({ store, sync = null, mother, opener, shareOut = async () => false, checkKey, updater = null, demo = false, now = () => new Date(), log = () => {}, machine = 'mac', build = '' }) {
  const status = () => statusOf({ scraps: store.list(), sync: sync?.state() ?? {}, at: now().toISOString(), syncs: !!sync });
  let statusTimer = null;
  const noteStatus = () => {
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { try { mother.writeStatus(status()); } catch (error) { log(`status: ${error.message}`); } }, 500);
  };

  // from: the time of the copy an open note started from, base: that copy. A version that synced in since is joined with it.
  function save(raw, from = '', base = null) {
    const before = raw?.id ? store.get(raw.id) : null;
    const { keep, extra } = joinSave(tidy(raw), before, from, () => newId(now()), tidy(base));
    const scrap = store.save(keep);
    if (extra) store.save(extra);
    try { mother.tell(lessonsFor(before, scrap, now().toISOString())); } catch (error) { log(`mother: ${error.message}`); }
    return { scrap, extra };
  }

  const routes = {
    'GET /api/hello': () => ({ ok: true, app: 'stkrs', mode: demo ? 'demo' : 'mac', machine, folder: store.dir, syncs: !!sync, mother: mother.connected() }),
    'GET /api/scraps': () => ({ ok: true, version: store.version(), scraps: store.list() }),
    'GET /api/version': ({ half, why } = {}) => ({ ok: true, version: store.version(), sync: sync?.state() ?? null, update: updater?.heard(half === '1', why) ?? '', build }),
    'GET /api/status': () => ({ ok: true, ...status(), update: updater?.words() ?? '' }),
    'POST /api/update': () => ({ ok: updater?.go() ?? false }), // the page: he is not using STKRS now
    'POST /api/save': ({ scrap, from, base }) => {
      if (!tidy(scrap)) return { code: 400, body: { ok: false, error: 'That note is missing its id.' } };
      const { scrap: saved, extra } = save(scrap, from, base);
      sync?.poke();
      noteStatus();
      return { ok: true, scrap: saved, ...(extra ? {} : { version: store.version() }) }; // no version: the page looks again and shows the other copy
    },
    'POST /api/remove': ({ id }) => {
      const had = store.remove(id);
      sync?.poke();
      noteStatus();
      return { ok: had, version: store.version() };
    },
    // A photo or file for a note: sent as base64, kept in stkrs/files/ (ui/logic/attachments.mjs), synced like the notes.
    'POST /api/file': ({ name, data }) => {
      if (!isFileName(name)) return { code: 400, body: { ok: false, error: 'That is not a file name STKRS keeps.' } };
      const bytes = Buffer.from(String(data ?? ''), 'base64');
      if (!bytes.length || bytes.length > MOST_BYTES) return { code: 400, body: { ok: false, error: 'That file is empty or over 20 MB.' } };
      store.putFile(name, bytes);
      sync?.poke();
      return { ok: true, name };
    },
    'GET /api/file': ({ name }) => {
      const bytes = isFileName(name) ? store.readFileBytes(name) : null;
      return bytes ? { raw: bytes, type: typeOf(name) } : { code: 404, body: { ok: false, error: 'No such file.' } };
    },
    'POST /api/open': async ({ what }) => ({ ok: await opener(what) }),
    // A shared PDF or card (ui/components/share.js), as base64: only a plain name ending .pdf or .jpg.
    'POST /api/share-out': async ({ name, data }) => {
      if (!isShareName(name)) return { code: 400, body: { ok: false, error: 'That is not a name STKRS shares.' } };
      const bytes = Buffer.from(String(data ?? ''), 'base64');
      if (!bytes.length || bytes.length > MOST_BYTES) return { code: 400, body: { ok: false, error: 'That file is empty or over 20 MB.' } };
      return (await shareOut(name, bytes)) ? { ok: true } : { ok: false, error: 'It could not be kept in Downloads.' };
    },
    'POST /api/pair': async ({ key }) => {
      if (!looksLikeKey(key)) return { ok: false, error: 'That does not look like a GitHub key. It starts with github_pat_.' };
      const checked = await checkKey(key.trim(), DATA_REPO);
      return checked.ok ? { ok: true, link: pairLink({ key }) } : { ok: false, error: checked.why };
    },
    'POST /api/look': async () => ({ ok: true, ...(sync ? await sync.tick() : {}), version: store.version() }),
  };
  return { routes, status, introduce: () => mother.introduce(), noteStatus };
}

// The real check: GitHub must let this key see the repo and write to it, and nothing about the key is kept.
export async function checkKeyOnGitHub(key, repo, fetcher = fetch) {
  try {
    const res = await fetcher(`https://api.github.com/repos/${repo}`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/vnd.github+json' } });
    if (res.status === 401) return { ok: false, why: 'GitHub turned that key down. Copy all of it, or make a new one.' };
    if (!res.ok) return { ok: false, why: `That key can't see ${repo}. When you make it, pick "Only select repositories" and choose rounds-data.` };
    const info = await res.json();
    if (info.private !== true) return { ok: false, why: `${repo} is not private. Your notes only sync to a private repo.` };
    if (info.permissions && info.permissions.push !== true) return { ok: false, why: 'That key can read but not write. Give it Contents: Read and write.' };
    return { ok: true };
  } catch {
    return { ok: false, why: "Couldn't reach GitHub to check the key. Try again when you're online." };
  }
}
