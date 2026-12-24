// WHAT THE PHONE DOES ON EACH SYNC (docs/SYNC.md), worked out from GitHub's list of files and what the phone already
// has. Pure: ui/data/phone-sync.js does the calls.
import { idOfPath } from './scrap-format.mjs';

// tree: [{ path, sha, type }] from GitHub (one look at the whole repo). known: { [id]: sha } the version of each scrap
// the phone last saw. dirty: Set of ids changed on the phone and not yet sent. Gives
//   { fetch: [{ id, sha }]  new or changed on GitHub (fetch and take, merging when also dirty)
//     gone:  [id]           deleted elsewhere and unchanged here (drop on the phone)
//     shas:  { [id]: sha }  every scrap's version on GitHub now
//     (partial: GitHub's list was cut short, so nothing counts as gone)
//     paths: { [id]: path } where each scrap's file is (its name is set once, so writes go back to the same file) }
export function planPull(tree, known = {}, dirty = new Set(), { partial = false } = {}) {
  const shas = {};
  const paths = {};
  for (const entry of tree ?? []) {
    const id = entry?.type === 'blob' ? idOfPath(entry.path) : null;
    if (id) { shas[id] = entry.sha; paths[id] = entry.path; }
  }
  const fetch = Object.entries(shas).filter(([id, sha]) => known[id] !== sha).map(([id, sha]) => ({ id, sha }));
  const gone = partial ? [] : Object.keys(known).filter((id) => !(id in shas) && !dirty.has(id));
  return { fetch, gone, shas, paths };
}

// How long to wait before the next look at GitHub: soon after a change, slower when nothing happens, never more than
// 15 seconds while the app is open (a look that finds nothing new is free). quiet: how many looks in a row found nothing new.
export function nextLookMs(quiet) {
  const n = Math.max(0, Math.floor(Number(quiet) || 0));
  return Math.min(15_000, 4_000 * 2 ** Math.min(n, 4));
}

// A short line for the sync status: "Synced just now", "Waiting to send 2", "Offline: 3 will send when you're online".
export function syncLine({ waiting = 0, online = true, error = '', lastAt = null, now = Date.now() }) {
  if (error) return error;
  if (!online) return waiting ? `Offline. ${waiting} will send when you're back online.` : 'Offline. New notes wait here until you are back.';
  if (waiting) return `Sending ${waiting}…`;
  if (!lastAt) return 'Not synced yet.';
  const s = Math.max(0, Math.round((now - lastAt) / 1000));
  return s < 10 ? 'Synced just now.' : s < 60 ? `Synced ${s} seconds ago.` : `Synced ${Math.round(s / 60)} min ago.`;
}

// WHAT KEEPS FAILING RESTS, SO THE REST GOES (2026-12-24: one file GitHub would not take held every later note back).
// resting: Map of a note's id or a file's name to { times, why, until }. Each failure doubles the rest, 30 seconds to 10 minutes.
export const mayGo = (resting, name, now) => !(resting.get(name)?.until > now);
export function rest(resting, name, now, why = null) {
  const times = (resting.get(name)?.times ?? 0) + 1;
  resting.set(name, { times, why, until: now + Math.min(600_000, 30_000 * 2 ** (times - 1)) });
}

// The line on the phone's wall when sync needs him, or has not gone through for over a minute; '' otherwise. kind: the
// last trouble's kind (ui/data/github.js). since: when the oldest waiting change began to wait (0: none waits).
export function troubleLine({ kind = '', error = '', since = 0, waiting = 0, online = true, now = Date.now() } = {}) {
  if (kind === 'key' || kind === 'repo') return error;
  if (!online || !since || !waiting || now - since < 60_000) return '';
  return `${waiting} ${waiting === 1 ? 'change has' : 'changes have'} not left this device yet. ${error || 'STKRS keeps trying.'}`;
}
