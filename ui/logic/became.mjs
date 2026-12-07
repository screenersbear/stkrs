// WHAT A SCRAP TURNED INTO (the handoff: "each scrap remembers what it turned into, so he and Mother can see the path
// from loose idea to finished work"). Each answer is a ring on the open scrap's path; Mother and older notes may add
// their own words, which show as they were written.
// Checking a scrap off ("moved on") keeps it, out of the pile, on its route.

export const BECAME = Object.freeze([
  { id: 'shoot', label: 'A shoot' },
  { id: 'video', label: 'A video' },
  { id: 'newsletter', label: 'A newsletter' },
  { id: 'post', label: 'A post' },
  { id: 'client job', label: 'A client job' },
  { id: 'app change', label: 'An app change' },
  { id: 'page', label: 'A full page' },
]);
const KNOWN = new Set(BECAME.map((b) => b.id));
export const isKnown = (what) => KNOWN.has(what);

// The label for one answer (his own words are shown as he typed them).
export const labelOf = (what) => BECAME.find((b) => b.id === what)?.label ?? String(what ?? '');

const tidyWhat = (what) => String(what ?? '').replace(/[,\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 40);

// The scrap with one more thing it became (no repeats). now: an ISO time for changed.
export function addBecame(scrap, what, now) {
  const name = tidyWhat(what);
  if (!name || scrap.became.includes(name)) return scrap;
  return { ...scrap, became: [...scrap.became, name], changed: now };
}

export function dropBecame(scrap, what, now) {
  return scrap.became.includes(what) ? { ...scrap, became: scrap.became.filter((w) => w !== what), changed: now } : scrap;
}

// Checked off, or back in the pile.
export const moveOn = (scrap, now) => ({ ...scrap, movedOn: now, pinned: false, changed: now });
export const bringBack = (scrap, now) => ({ ...scrap, movedOn: '', changed: now });

// Into the archive: off the wall and unpinned, kept in his files, with the note he left when he filed it (Starky,
// 2026-12-07: what it did, or why he put it away), one line, at most 500 letters. Out again, back on the wall: the
// note stays with it.
const filed = (note) => String(note ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
export const archive = (scrap, now, note = scrap.filedNote) => ({ ...scrap, archived: now, pinned: false, filedNote: filed(note), changed: now });
export const unarchive = (scrap, now) => ({ ...scrap, archived: '', changed: now });

// A line for the scrap's card: "Became a video and a newsletter".
export function becameLine(scrap) {
  const names = scrap.became.map((w) => labelOf(w).replace(/^(A|An) /, (m) => m.toLowerCase()));
  if (!names.length) return '';
  const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  return `Became ${joined}`;
}
