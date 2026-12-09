// THE ORDER HE ONCE DRAGGED (Starky, 2026-12-03: move notes by dragging; dragging went on 2026-12-08, handoff 9A). Each
// note may carry a place in its header (`place:`, ui/logic/scrap-format.mjs): a number, higher nearer the top, or the
// moment it was made. The wall no longer sorts by it (ui/logic/wall-sections.mjs: most recently changed first), but
// the header stays readable, and a page that grew from a note still takes a place beside it (ui/logic/grow.mjs).

export const STEP = 1000; // how far apart two places are kept

export function placeOf(scrap) {
  if (Number.isFinite(scrap?.place)) return scrap.place;
  const t = Date.parse(scrap?.made);
  return Number.isNaN(t) ? 0 : t;
}

// Pinned first, then by place, highest first; the same place falls back to the id, so the order never wobbles.
export const byPlace = (a, b) => Number(b.pinned) - Number(a.pinned) || placeOf(b) - placeOf(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
