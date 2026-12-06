// WHAT THE PHONE DOES ON EACH SYNC (docs/SYNC.md), worked out from GitHub's list of files and what the phone already
// has. Pure: ui/data/phone-sync.js does the calls.
import { idOfPath } from './scrap-format.mjs';

// tree: [{ path, sha, type }] from GitHub (one look at the whole repo). known: { [id]: sha } the version of each scrap
// the phone last saw. dirty: Set of ids changed on the phone and not yet sent. Gives
//   { fetch: [{ id, sha }]  new or changed on GitHub (fetch and take, merging when also dirty)
//     gone:  [id]           deleted elsewhere and unchanged here (drop on the phone)
//     shas:  { [id]: sha }  every scrap's version on GitHub now
//     paths: { [id]: path } where each scrap's file is (its name is set once, so writes go back to the same file) }
export function planPull(tree, known = {}, dirty = new Set()) {
  const shas = {};
  const paths = {};
  for (const entry of tree ?? []) {
    const id = entry?.type === 'blob' ? idOfPath(entry.path) : null;
    if (id) { shas[id] = entry.sha; paths[id] = entry.path; }
  }
  const fetch = Object.entries(shas).filter(([id, sha]) => known[id] !== sha).map(([id, sha]) => ({ id, sha }));
  const gone = Object.keys(known).filter((id) => !(id in shas) && !dirty.has(id));
  return { fetch, gone, shas, paths };
}

// How long to wait before the next look at GitHub: soon after a change, slower when nothing happens, never more than
// a minute while the app is open. quiet: how many looks in a row found nothing new.
export function nextLookMs(quiet) {
  const n = Math.max(0, Math.floor(Number(quiet) || 0));
  return Math.min(60_000, 4_000 * 2 ** Math.min(n, 4));
}

// A short line for the sync status: "Synced just now", "Waiting to send 2", "Offline: 3 will send when you're online".
export function syncLine({ waiting = 0, online = true, error = '', lastAt = null, now = Date.now() }) {
  if (error) return error;
  if (!online) return waiting ? `Offline. ${waiting} will send when you're back online.` : 'Offline. New scraps wait here until you are back.';
  if (waiting) return `Sending ${waiting}…`;
  if (!lastAt) return 'Not synced yet.';
  const s = Math.max(0, Math.round((now - lastAt) / 1000));
  return s < 10 ? 'Synced just now.' : s < 60 ? `Synced ${s} seconds ago.` : `Synced ${Math.round(s / 60)} min ago.`;
}
