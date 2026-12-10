// GROW KEEPS THE NOTE (Starky, 2026-12-06: "New page beside the note"). Grow no longer turns a note into a page: it
// makes a new page with the note's words, on the same shelf, and the note stays as it was. The page remembers the
// note it grew from (`grew_from:` in its header) so the wall can draw a dotted route between the two, and it lands
// right after the note in his order, so the two sit side by side. Undo throws the new page away. Pure functions;
// ui/pages/scrap.js does the pressing.
import { newId } from './ids.mjs';
import { byPlace, placeOf, STEP } from './order.mjs';
import { onWall } from './scrap-format.mjs';
import { addUpdate } from './page-log.mjs';
import { shownTitle } from './words.mjs';

// Where the new page goes: just after the note among the loose cards (halfway to the next one, or a step below the
// last). A pinned note's page goes to the top of the loose cards, the nearest place to it a loose card can have.
export function placeBeside(scraps, note) {
  const loose = (scraps ?? []).filter((s) => onWall(s) && !s.pinned && s.id !== note.id).sort(byPlace);
  if (note.pinned) return loose.length ? placeOf(loose[0]) + STEP : placeOf(note);
  const below = loose.find((s) => byPlace(note, s) < 0);
  return below ? (placeOf(note) + placeOf(below)) / 2 : placeOf(note) - STEP;
}

// The new page for a note, in the same project as the note (or on the main wall with it). date: a Date (the page's made time). random: for its id, as in ui/logic/ids.mjs. Its log
// starts with "Started as a note: <its title>", dated when the note was made (handoff item 8B). offset: the clock's
// minutes from UTC (the device's own unless told).
export function grownPage(note, scraps, { date, random = Math.random, offset } = {}) {
  const at = date.toISOString();
  const made = Number.isNaN(Date.parse(note.made)) ? date : new Date(note.made);
  const started = addUpdate(note.text, { words: `Started as a note: ${shownTitle(note) || 'a note'}`, app: true }, made, offset ?? made.getTimezoneOffset());
  return {
    id: newId(date, random), made: at, changed: at, kind: 'page', shelf: note.shelf, sortedBy: note.sortedBy,
    pinned: false, movedOn: '', archived: '', became: [], becameNote: '', from: note.from, text: started,
    place: placeBeside(scraps, note), grewFrom: note.id, project: note.project || '', // in the note's project, so it shows in its notebook
  };
}

// Which page each note grew (Starky, 2026-12-07): note id to page id, the newest page when it grew more than once.
// The wall folds the note's corner for it, and a press on the corner opens the page.
export function grownPages(scraps) {
  const newest = new Map();
  for (const s of scraps ?? []) {
    if (!s.grewFrom) continue;
    const had = newest.get(s.grewFrom);
    if (!had || s.made > had.made) newest.set(s.grewFrom, s);
  }
  return new Map([...newest].map(([note, page]) => [note, page.id]));
}
