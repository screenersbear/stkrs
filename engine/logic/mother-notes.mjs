// WHAT STKRS TELLS MOTHER (her connected-apps format, shakusky-brain engine/connected.mjs): who it is, and one short
// lesson each time a scrap becomes something or moves on. Only the shelf and what it became, never his words: she reads
// the words herself from the notes folder (docs/MOTHER.md). Pure.

export const APP = Object.freeze({ id: 'stkrs', name: 'STKRS',
  blurb: 'Loose thoughts that grow into finished work: what each scrap became, by shelf.' });

const shelfWords = (shelf) => (shelf ? `the ${shelf} shelf` : 'the ideas');
const article = (what) => (/^[aeiou]/.test(what) ? `an ${what}` : `a ${what}`);

// Lessons for one save: before and after are the same scrap (before null for a new one). at: ISO time.
export function lessonsFor(before, after, at) {
  if (!after) return [];
  const had = new Set(before?.became ?? []);
  const notes = after.became.filter((w) => !had.has(w)).map((what) => ({ v: 1, at, kind: 'lesson', id: `became:${after.id}:${what}`.slice(0, 80).replace(/[^A-Za-z0-9:._-]/g, '-'),
    topic: 'notes', text: `A scrap from ${shelfWords(after.shelf)} became ${article(what)}.` }));
  if (after.movedOn && !before?.movedOn) {
    notes.push({ v: 1, at, kind: 'lesson', id: `moved:${after.id}`, topic: 'notes',
      text: after.became.length ? `He checked off a scrap from ${shelfWords(after.shelf)} once it moved on.` : `He checked off a scrap from ${shelfWords(after.shelf)} without it becoming anything.` });
  }
  // Archive is the one way to close since 7 December 2026: what it became is said there.
  if (after.archived && !before?.archived) {
    notes.push({ v: 1, at, kind: 'lesson', id: `archived:${after.id}`, topic: 'notes',
      text: after.became.length ? `He archived a scrap from ${shelfWords(after.shelf)} once it became something.` : `He archived a scrap from ${shelfWords(after.shelf)} without it becoming anything.` });
  }
  return notes;
}

// The status file the hub and Mother can read: counts and the last sync, never words.
// syncs: false when the notes folder is not a clone of the private repo yet (scraps stay on this Mac).
export function statusOf({ scraps: all = [], sync = {}, at, syncs = true }) {
  const scraps = all.filter((s) => !s.binned); // not what waits in the Bin
  const live = scraps.filter((s) => !s.movedOn && !s.archived);
  const error = sync.error ?? '';
  const count = `${live.length} loose ${live.length === 1 ? 'scrap' : 'scraps'}`;
  const line = error ? `${count}. ${error}` : syncs ? `${count}, syncing with your phone` : `${count}, on this Mac only`;
  return { app: APP.id, at, scraps: scraps.length, live: live.length, pinned: live.filter((s) => s.pinned).length,
    movedOn: scraps.filter((s) => s.movedOn).length, archived: scraps.filter((s) => s.archived).length, became: scraps.filter((s) => s.became.length).length,
    lastPull: sync.lastPull ?? null, lastPush: sync.lastPush ?? null, error, line };
}
