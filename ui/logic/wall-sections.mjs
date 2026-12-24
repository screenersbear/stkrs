// THE CALMER WALL (handoff item 9A; Starky, 2026-12-08: "it gets this crazy"). The main wall is split in three: his
// projects in their own row at the top, "Loose · last 2 weeks" as whole cards (pinned ones always here, first), and
// "Earlier" as one-line rows. Nothing is dragged any more: pinned first, then the most recently changed first, so
// changing an old note brings it back up. A long checklist that is nearly done shows as one line with a thin bar.
// Pure; ui/logic/wall-html.mjs draws it.
import { itemsOf } from './words.mjs';
import { allInside, isProject } from './projects.mjs';

export const RECENT_DAYS = 14; // "last 2 weeks" (he turned down 3 weeks, 2026-12-08)
const DAY = 86_400_000;

// When a note was last touched: its change, or when it was made.
export function lastTouched(scrap) {
  const changed = Date.parse(scrap?.changed);
  const made = Date.parse(scrap?.made);
  const best = Math.max(Number.isNaN(changed) ? -Infinity : changed, Number.isNaN(made) ? -Infinity : made);
  return Number.isFinite(best) ? best : 0;
}

// Made or changed in the last 14 days (a date in the future counts as now).
export const isRecent = (scrap, now = Date.now()) => now - lastTouched(scrap) < RECENT_DAYS * DAY;

// The wall's order: pinned first, then the most recently changed first, then by id so it never flickers.
// Most recently changed first, pins or not (a project's notebook lists them so); then by id, so the order never wavers.
export const byNewest = (a, b) => lastTouched(b) - lastTouched(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
export const byTouched = (a, b) => Number(!!b.pinned) - Number(!!a.pinned) || byNewest(a, b);

// A checklist with at least 10 items and 90% or more ticked, but not all: { left, share } (share: how much is done,
// 0 to 1), else null.
export const NEARLY_ITEMS = 10;
export const NEARLY_SHARE = 0.9;
export function nearlyDone(scrap) {
  if (scrap?.kind !== 'list') return null;
  const items = itemsOf(scrap.text);
  const done = items.filter((i) => i.done).length;
  if (items.length < NEARLY_ITEMS || done === items.length || done / items.length < NEARLY_SHARE) return null;
  return { left: items.length - done, share: done / items.length };
}

// The wall in its sections: { recent, earlier }, each in the wall's order. Pinned notes always stay in recent.
export function sectionsOf(scraps, now = Date.now()) {
  const list = [...(scraps ?? [])].sort(byTouched);
  return { recent: list.filter((s) => s.pinned || isRecent(s, now)), earlier: list.filter((s) => !s.pinned && !isRecent(s, now)) };
}

// Older notes by the month they were last touched, newest first: [{ key: '2026-10', scraps }].
export function monthsOf(scraps) {
  const months = new Map();
  for (const scrap of scraps ?? []) {
    const day = new Date(lastTouched(scrap));
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}`;
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(scrap);
  }
  return [...months].map(([key, list]) => ({ key, scraps: list }));
}

// When a project last changed: its own file or anything inside it, all the way down.
export function projectTouched(project, scraps) {
  return Math.max(lastTouched(project), ...allInside(scraps, project?.id).map(lastTouched));
}

// The projects row: the most recently changed project first. scraps: every scrap, to see inside them.
export function projectRowOf(projects, scraps) {
  return (projects ?? []).filter(isProject)
    .map((p) => [p, projectTouched(p, scraps)])
    .sort((a, b) => b[1] - a[1] || (a[0].id < b[0].id ? -1 : 1))
    .map(([p]) => p);
}
