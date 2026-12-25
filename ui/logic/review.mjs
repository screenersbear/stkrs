// THE WEEKLY REVIEW OF OLD NOTES (Starky, 2026-12-15: "prompts you once weekly to review old notes and see if you want
// to archive them one by one or in bulk"). Old = a loose note on the main wall that nobody has touched in two weeks
// (the ones under Earlier), not pinned and not put away. A note he chose to keep is left out of the next reviews for a
// while, so each week brings the ones he has not looked at yet. Pure; ui/logic/review-html.mjs draws it and
// ui/pages/review.js runs it. When the prompt is due lives in ui/logic/became.mjs (it is read as STKRS starts).
import { isClosed } from './became.mjs';
import { isProject, mainWallOf } from './projects.mjs';
import { onWall } from './scrap-format.mjs';
import { lastTouched, projectTouched, RECENT_DAYS } from './wall-sections.mjs';

const DAY = 86_400_000;
export const KEPT_KEY = 'stkrs-review-kept'; // { id: when he kept it in a review }, on this device
export const BATCH = 20; // one review: the oldest ones; the rest wait for the next (2026-12-24: 864 at once was no review)
export const QUIET_DAYS = 30; // a project nothing changed in for this long comes up too
export const KEPT_DAYS = 56; // a kept note stays out of the review for 8 weeks

// The kept notes from the page's storage: { id: ISO time } with only the ones kept in the last KEPT_DAYS.
export function keptFrom(json, now = Date.now()) {
  let raw = {};
  try { raw = JSON.parse(json ?? '{}') ?? {}; } catch { raw = {}; }
  if (typeof raw !== 'object' || Array.isArray(raw)) return {};
  const kept = {};
  for (const [id, when] of Object.entries(raw)) {
    const t = Date.parse(when);
    if (!Number.isNaN(t) && now - t < KEPT_DAYS * DAY) kept[id] = new Date(t).toISOString();
  }
  return kept;
}

// One more kept note (a new map; now: a time in ms).
export const withKept = (kept, id, now = Date.now()) => ({ ...(kept ?? {}), [id]: new Date(now).toISOString() });

// The notes to review, oldest first: on the main wall, loose, not a project, not pinned, untouched for two weeks or
// more, and not kept in a review lately; and the projects nothing changed in for a month (2026-12-24: a quiet project was
// never brought back).
export function oldNotes(scraps, now = Date.now(), kept = {}) {
  return mainWallOf(scraps)
    .filter((s) => onWall(s) && !s.pinned && !kept?.[s.id])
    .map((s) => (isProject(s) ? { ...s, touched: projectTouched(s, scraps) } : s))
    .filter((s) => now - touchedAt(s) >= (isProject(s) ? QUIET_DAYS : RECENT_DAYS) * DAY)
    .sort((a, b) => touchedAt(a) - touchedAt(b) || (a.id < b.id ? -1 : 1));
}
// A project was touched when anything in it was (touched, put on it for the review).
const touchedAt = (scrap) => scrap.touched ?? lastTouched(scrap);

// "Untouched for 3 weeks": how long it has sat, in plain words.
export function ageWords(scrap, now = Date.now()) {
  const days = Math.max(0, Math.floor((now - touchedAt(scrap)) / DAY));
  if (!days) return 'Touched today';
  const say = (n, unit) => (n === 1 ? `a ${unit}` : `${n} ${unit}s`);
  if (days >= 365) return `Untouched for ${say(Math.floor(days / 365), 'year')}`;
  if (days >= 60) return `Untouched for ${say(Math.floor(days / 30), 'month')}`;
  if (days >= 14) return `Untouched for ${say(Math.floor(days / 7), 'week')}`;
  return `Untouched for ${say(days, 'day')}`;
}

// A review as he goes: the notes it started with (ids), where he is, the way he is looking (one by one or the list),
// the ones ticked in the list, and what he did with each ('archived', 'pinned', 'kept' or 'deleted').
export const startReview = (ids, mode = 'one') => ({ ids: (ids ?? []).slice(0, BATCH), at: 0, mode: mode === 'list' ? 'list' : 'one', picked: [], done: {} });

// How many are still to look at.
export const leftOf = (review) => review.ids.filter((id) => !review.done[id]).length;

// Back (-1) or Next (+1), never past either end.
export const stepped = (review, by) => ({ ...review, at: Math.min(Math.max(0, review.at + by), Math.max(0, review.ids.length - 1)) });

// After he archives, pins or keeps one: on to the next he has not looked at, after this one (or before it, when it was the
// last), else stay.
export function onToNext(review) {
  const { ids, at, done } = review;
  const after = ids.findIndex((id, i) => i > at && !done[id]);
  const before = ids.findIndex((id) => !done[id]);
  const next = after >= 0 ? after : before >= 0 ? before : at;
  return { ...review, at: next };
}

// One note archived, pinned, kept, or brought back ('' forgets what he did with it).
export function marked(review, id, what) {
  const done = { ...review.done };
  if (what) done[id] = what; else delete done[id];
  return { ...review, done, picked: review.picked.filter((p) => p !== id) };
}

// Archived or deleted: off the wall, so never ticked again.
const gone = (what) => what === 'archived' || what === 'deleted';

// A note ticked or unticked in the list (only one still on the wall).
export function toggled(review, id) {
  if (!review.ids.includes(id) || gone(review.done[id])) return review;
  const picked = review.picked.includes(id) ? review.picked.filter((p) => p !== id) : [...review.picked, id];
  return { ...review, picked };
}

// Pick all: every one still on the wall; pressed again with all picked, none.
export function allPicked(review) {
  const open = review.ids.filter((id) => !gone(review.done[id]));
  const every = open.length > 0 && open.every((id) => review.picked.includes(id));
  return { ...review, picked: every ? [] : open };
}

// Back from a note he opened from the review (Starky, 2026-12-15: "it should go back to the review screen"): what he did
// to it there counts. notes: { id: scrap } for the ones still there. A note gone is deleted, one put away is archived, one pinned is pinned;
// when the note he was on is done now, on to the next.
export function synced(review, notes, isPutAway) {
  let next = review;
  for (const id of review.ids) {
    if (next.done[id]) continue;
    if (!notes?.[id]) next = marked(next, id, 'deleted');
    else if (isPutAway(notes[id])) next = marked(next, id, 'archived');
    else if (notes[id].pinned) next = marked(next, id, 'pinned');
  }
  return next.done[next.ids[next.at]] && !review.done[review.ids[review.at]] ? onToNext(next) : next;
}

// The weekly popup: how many are waiting, and the two ways to look. It always says the review is in Options too.
export function promptOptions(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  return {
    title: 'Time for the weekly review?',
    words: `${n} ${n === 1 ? 'note has' : 'notes have'} sat untouched for two weeks or more. ${n > BATCH ? `Look through the ${BATCH} oldest` : `Look through ${n === 1 ? 'it' : 'them'}`} and archive what is done. You can open any note on the way and come back. The review is always in Options too, whenever you want it.`,
    picks: [
      { id: 'one', label: 'One by one', words: 'Each note on its own: archive it, pin it, keep it or delete it.' },
      { id: 'list', label: 'All in a list', words: 'Tick the ones to archive, then archive them together.' },
    ],
    yes: '', no: 'Not this week',
  };
}

const ITEM = /^\s*[-*]\s+\[( |x|X)\]\s?(.*)$/;
const BULLET = /^\s*[-*]\s+(.*)$/;

// One line as it reads, with no markdown marks: an open ring or a full dot for a thing to tick, a small dot for a bullet.
const plainLine = (line) => line.replace(/^#+\s*/, '')
  .replace(ITEM, (_, tick, words) => `${tick === ' ' ? '○' : '●'} ${words}`).replace(BULLET, '• $1')
  .replace(/(\*\*?)(\S|\S.*?\S)\1/g, '$2').replace(/\s+/g, ' ').trim();

// The words after the title for the review's preview, each line on its own (Starky, 2026-12-22: run together with their
// "- [ ]" marks they looked "formatted weird"), at most `most` letters and `rows` lines.
export function restOf(text, most = 220, rows = 8) {
  const lines = String(text ?? '').split('\n').filter((l) => l.trim()).slice(1).map(plainLine);
  const rest = lines.slice(0, rows).join('\n');
  if (rest.length > most) return `${rest.slice(0, most - 1).trimEnd()}…`;
  return lines.length > rows ? `${rest}\n…` : rest;
}
