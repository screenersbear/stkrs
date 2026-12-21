// WHAT A SCRAP TURNED INTO (the handoff: "each scrap remembers what it turned into, so he and Mother can see the path
// from loose idea to finished work"). Each answer is a ring on the open scrap's path; Mother and older notes may add
// their own words, which show as they were written.
// One way to close (Starky, 2026-12-07, handoff item 8C): Archive is the only way. Its popup asks what it became,
// where it went and for a file. Notes checked off with the old Done button ("moved on") count as archived too.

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

// The short name under a ring: "Shoot", "App change" (his own words with a capital).
export const shortLabel = (what) => labelOf(what).replace(/^(A|An) /, '').replace(/^./, (c) => c.toUpperCase());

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

// Put away: archived, or checked off with the old Done button. closedAt is when, or ''.
export const isClosed = (scrap) => !!(scrap?.archived || scrap?.movedOn);
export const closedAt = (scrap) => scrap?.archived || scrap?.movedOn || '';

// What it became, in the order of the rings (his own words after them), from the ids ticked in the Archive popup.
export function becameFrom(picked) {
  const names = [...new Set((picked ?? []).map(tidyWhat).filter(Boolean))];
  const rank = (w) => { const at = BECAME.findIndex((b) => b.id === w); return at < 0 ? BECAME.length : at; };
  return names.map((w, i) => [w, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([w]) => w).slice(0, 8);
}

// Into the archive: off the wall and unpinned, kept in his files, with where it went (the popup's "Where did it go?",
// kept in `filed_note`: one line, at most 500 letters) and what it became. Out again, back on the wall: both stay
// with it. An old checked-off note comes back too.
const filed = (note) => String(note ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
export const archive = (scrap, now, note = scrap.filedNote, became = scrap.became) => ({ ...scrap, archived: now, pinned: false, filedNote: filed(note), became: becameFrom(became), changed: now });
export const unarchive = (scrap, now) => ({ ...scrap, archived: '', movedOn: '', changed: now });

// A line for the scrap's card: "Became a video and a newsletter".
export function becameLine(scrap) {
  const names = scrap.became.map((w) => labelOf(w).replace(/^(A|An) /, (m) => m.toLowerCase()));
  if (!names.length) return '';
  const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `Became ${joined}`;
}

// The weekly review of old notes (Starky, 2026-12-15; ui/logic/review.mjs): STKRS asks once a week, on each device.
// last: when it last asked (the page's storage, ISO), '' when it never has. Never for an automated browser (the tests).
export const REVIEW_LAST_KEY = 'stkrs-review-last';
export const REVIEW_DAYS = 7;
export function reviewDue({ last = '', now = Date.now(), automated = false } = {}) {
  if (automated) return false;
  const t = Date.parse(last);
  return Number.isNaN(t) || now - t >= REVIEW_DAYS * 86_400_000;
}

// Whether How it works opens by itself: only the first time on this device, never for an automated browser (the tests).
// Here, not in how-html.mjs, so that guide loads only when it opens.
export const opensByItself = ({ seen = false, automated = false } = {}) => !seen && !automated;
