// HIS ORDER ON THE WALL (Starky, 2026-12-03: move notes by dragging). Each card sits by its place: a number, higher
// nearer the top. A card he never moved takes the moment it was made, so new notes land at the top and nothing jumps
// when he edits it. Moving a card gives only that card a new place, halfway between its new neighbours, so one drag
// changes one file (and syncs as one change). The place is kept in the note's own header (ui/logic/scrap-format.mjs),
// never anywhere public. Pure functions; ui/pages/drag.js does the pointer work.

export const STEP = 1000; // how far past the top or the bottom card a card goes when it is moved to an end

export function placeOf(scrap) {
  if (Number.isFinite(scrap?.place)) return scrap.place;
  const t = Date.parse(scrap?.made);
  return Number.isNaN(t) ? 0 : t;
}

// Pinned first, then by place, highest first; the same place falls back to the id, so the order never wobbles.
export const byPlace = (a, b) => Number(b.pinned) - Number(a.pinned) || placeOf(b) - placeOf(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// The ids with one moved by delta places (-1 up, +1 down), stopping at the ends. Unknown id: the same order.
export function shifted(ids, id, delta) {
  const list = [...(ids ?? [])];
  const from = list.indexOf(id);
  if (from < 0) return list;
  const to = Math.max(0, Math.min(list.length - 1, from + Math.trunc(Number(delta) || 0)));
  list.splice(from, 1);
  list.splice(to, 0, id);
  return list;
}

// ordered: the scraps of one group (pinned, or loose) in the order he left them, the moved one among them.
// Gives [{ id, place }]: the new place for the moved card, or, in the rare case its neighbours share a place, new
// places for the whole group, spaced out from the top. Nothing to change: [].
export function placesAfterMove(ordered, id) {
  const list = ordered ?? [];
  const at = list.findIndex((s) => s.id === id);
  if (at < 0 || list.length < 2) return [];
  const above = list[at - 1];
  const below = list[at + 1];
  let place;
  if (!above) place = placeOf(below) + STEP;
  else if (!below) place = placeOf(above) - STEP;
  else place = (placeOf(above) + placeOf(below)) / 2;
  const fits = (!above || place < placeOf(above)) && (!below || place > placeOf(below));
  if (fits) return placeOf(list[at]) === place ? [] : [{ id, place }];
  const top = Math.max(...list.map(placeOf));
  return list.map((s, i) => ({ id: s.id, place: top - i * STEP })).filter((p, i) => placeOf(list[i]) !== p.place);
}
