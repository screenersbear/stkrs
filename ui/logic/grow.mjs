// PAGES THAT GREW BESIDE A NOTE. From 2026-12-06 to 2026-12-15 Grow made a new page beside a note (`grew_from:` in
// its header) and the wall joined the two with a dotted route and a folded corner. Since handoff 21 (Starky,
// 2026-12-15: "keep it in place") the Page ring turns the note itself into a page (turnToPage in ./thread.mjs), so no
// new `grew_from` pages are made; the old ones stay as they are and keep their corner and route. placeBeside also
// places a phase's own page (./thread.mjs). Pure functions.
import { byPlace, placeOf, STEP } from './order.mjs';
import { onWall } from './scrap-format.mjs';

// Where the new page goes: just after the note among the loose cards (halfway to the next one, or a step below the
// last). A pinned note's page goes to the top of the loose cards, the nearest place to it a loose card can have.
export function placeBeside(scraps, note) {
  const loose = (scraps ?? []).filter((s) => onWall(s) && !s.pinned && s.id !== note.id).sort(byPlace);
  if (note.pinned) return loose.length ? placeOf(loose[0]) + STEP : placeOf(note);
  const below = loose.find((s) => byPlace(note, s) < 0);
  return below ? (placeOf(note) + placeOf(below)) / 2 : placeOf(note) - STEP;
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
