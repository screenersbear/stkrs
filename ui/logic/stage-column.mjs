// A PROJECT'S STAGES, EACH WITH WHAT IS IN IT (handoff items 10 and 29). For every stage, first to last: the notes and
// pages in it, each page's updates, and the project's own updates (kept in the project's file), newest first. The
// automatic "Next stage: X" lines that New stage used to write are hidden. Pure; stage-column-html.mjs draws it.
import { entriesOf, timeOf } from './page-log.mjs';
import { dayOf, homeOf, stageOfThing, stagesOf, thingsOf } from './stages.mjs';

export { stagesOf } from './stages.mjs';

// The line New stage wrote before 13 December 2026, "Next stage: Shoot". Kept in the file, never shown.
export const isStageLine = (entry) => !!entry?.app && /^Next stage:/.test(entry.text ?? '');

// The project's own updates, each with its place in the file's log (index) and its moment (at, ms; NaN if the stamp
// cannot be read). The hidden stage lines are left out.
export function projectUpdatesOf(project) {
  return entriesOf(project?.text).map((entry, index) => ({ type: 'update', index, entry, at: timeOf(entry.at) }))
    .filter((u) => !isStageLine(u.entry));
}

// Every stage, first to last: { i, name, start, items, notes, words }. items: newest first, each a thing
// { type: 'thing', id, kind, shelf, line, at } or an update as in projectUpdatesOf. notes: how many stickers and pages
// are in it. words: "2 stickers · since 21 Dec", or "empty".
export function columnOf(project, scraps) {
  if (!project) return [];
  const notes = new Map((scraps ?? []).map((s) => [s.id, s]));
  const things = thingsOf(scraps ?? [], project).map((t) => ({ type: 'thing', ...t }));
  const all = [...things, ...projectUpdatesOf(project)].map((item) => ({ item, at: stageOfThing(item, project, notes) }));
  const newest = (a, b) => (Number.isFinite(b.at) ? b.at : Infinity) - (Number.isFinite(a.at) ? a.at : Infinity);
  return stagesOf(project).map((s, i) => {
    const items = all.filter((x) => x.at === i).map((x) => x.item).sort(newest);
    const inside = items.filter((t) => t.type === 'thing' && t.kind !== 'update' && homeOf(notes.get(t.id), project) === i);
    return { i, name: s.name, start: s.start, items, notes: inside.length, words: holdWords(items, inside) };
  });
}

// "2 stickers · since 21 Dec" (pages alone: "1 page"; only updates: "1 update"), or "empty". Since: its first thing.
function holdWords(items, inside) {
  if (!items.length) return 'empty';
  const one = !inside.length ? 'update' : inside.every((t) => t.kind === 'page') ? 'page' : 'sticker';
  const n = inside.length || items.length;
  const first = Math.min(...items.map((t) => t.at).filter(Number.isFinite));
  return `${n} ${one}${n === 1 ? '' : 's'}${Number.isFinite(first) ? ` · since ${dayOf(first)}` : ''}`;
}
