// THE NOTES FOLDER ON THIS MAC: one markdown file per scrap in <folder>/stkrs/scraps/. The engine reads it whole (it is
// small: words only) and notices files changed by anyone else (git pulling the phone's scraps, Mother, him in another
// editor) by their change times. Writes go to a temporary file first and are then moved into place, so a file is
// never half written. makeMemoryStore is the same thing kept in memory, for the demo and the tests.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FOLDER, idOfPath, isId, readScrap, tidy, writeScrap } from '../ui/logic/scrap-format.mjs';
import { fileNameFor } from '../ui/logic/file-names.mjs';
import { FILES, isFileName } from '../ui/logic/attachments.mjs';

// A note's photos and files, in <folder>/stkrs/files/ (ui/logic/attachments.mjs). Only stored names are taken, so no
// path can reach outside that folder.
function fileShelf(dir) {
  const files = join(dir, FILES);
  return {
    putFile(name, bytes) {
      if (!isFileName(name)) throw new Error('That is not a file name STKRS keeps.');
      mkdirSync(files, { recursive: true });
      const tmp = join(files, `.${name}.tmp`);
      writeFileSync(tmp, bytes);
      renameSync(tmp, join(files, name));
      return name;
    },
    readFileBytes: (name) => (isFileName(name) && existsSync(join(files, name)) ? readFileSync(join(files, name)) : null),
  };
}

// Puts a freshly written file in place. On the PC a virus check or git can hold a file for a moment, so a busy swap is
// tried again a few times, 50 ms apart, before it counts as failed. rename: renameSync, or a stand-in in the tests.
export function swapIn(from, to, rename = renameSync) {
  for (let tries = 1; ; tries += 1) {
    try { return rename(from, to); } catch (error) {
      if (tries >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(error?.code)) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
}

export function makeFolderStore(dir) {
  const folder = join(dir, FOLDER);
  mkdirSync(folder, { recursive: true });
  const cache = new Map(); // id -> { mtime, scrap }
  const names = new Map(); // id -> its file's name (set once; ui/logic/file-names.mjs)
  let version = 0;
  let stamp = '';

  // Reads what changed since the last look. Gives true when anything did.
  function rescan() {
    const seen = new Set();
    let changed = false;
    for (const name of readdirSync(folder)) {
      const id = idOfPath(`${FOLDER}/${name}`);
      if (!id) continue;
      seen.add(id);
      names.set(id, name);
      let mtime = 0;
      try { mtime = statSync(join(folder, name)).mtimeMs; } catch { continue; }
      if (cache.get(id)?.mtime === mtime) continue;
      let scrap = null;
      try { scrap = readScrap(readFileSync(join(folder, name), 'utf8'), id); } catch { scrap = null; }
      if (scrap) { cache.set(id, { mtime, scrap: { ...scrap, id } }); changed = true; }
    }
    for (const id of [...cache.keys()]) if (!seen.has(id)) { cache.delete(id); names.delete(id); changed = true; }
    if (changed) version += 1;
    return changed;
  }

  const fileOf = (id) => join(folder, names.get(id) ?? `${id}.md`);
  rescan();
  return {
    kind: 'folder',
    dir,
    ...fileShelf(dir),
    list() { rescan(); return [...cache.values()].map((c) => c.scrap); },
    get(id) { rescan(); return cache.get(id)?.scrap ?? null; },
    version() { rescan(); return version; },
    rescan,
    save(raw) {
      const scrap = tidy(raw);
      if (!scrap) throw new Error('That scrap has no id.');
      if (!names.has(scrap.id)) names.set(scrap.id, fileNameFor(scrap));
      const tmp = join(folder, `.${scrap.id}.md.tmp`);
      writeFileSync(tmp, writeScrap(scrap));
      swapIn(tmp, fileOf(scrap.id));
      cache.set(scrap.id, { mtime: statSync(fileOf(scrap.id)).mtimeMs, scrap });
      version += 1;
      stamp = scrap.changed;
      return scrap;
    },
    remove(id) {
      if (!isId(id)) return false;
      rmSync(fileOf(id), { force: true });
      names.delete(id);
      const had = cache.delete(id);
      version += 1;
      return had;
    },
    lastChange: () => stamp,
  };
}

export function makeMemoryStore(seed = []) {
  const all = new Map(seed.map((s) => tidy(s)).filter(Boolean).map((s) => [s.id, s]));
  const files = new Map();
  let version = 1;
  return {
    putFile(name, bytes) { if (!isFileName(name)) throw new Error('That is not a file name STKRS keeps.'); files.set(name, Buffer.from(bytes)); return name; },
    readFileBytes: (name) => files.get(name) ?? null,
    kind: 'memory',
    dir: '(demo: kept in memory only)',
    list: () => [...all.values()],
    get: (id) => all.get(id) ?? null,
    version: () => version,
    rescan: () => false,
    save(raw) {
      const scrap = tidy(raw);
      if (!scrap) throw new Error('That scrap has no id.');
      all.set(scrap.id, scrap);
      version += 1;
      return scrap;
    },
    remove(id) { const had = all.delete(id); version += 1; return had; },
    lastChange: () => '',
  };
}
