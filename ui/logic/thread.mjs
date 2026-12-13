// A THREAD OF PAGES (handoff item 12, Starky, 2026-12-12: "if from this idea, a shoot idea sprang from it, how do they
// stay connected?"). Picking a Next phase on a page can make a new page for it: "noise:MCHN [shoot]", in the same shelf
// and project, joined to the first. The first page is not changed beyond the phase it is marked with; nothing moves
// out of it. Each file keeps a plain header line: the new page `came_from: <id>` and `came_as: shoot`, the first
// `became_pages: <id>`. So a thread can run idea, shoot, video, one page each. Pure; thread-html.mjs draws it.
import { newId } from './ids.mjs';
import { addUpdate, wordsOfPage } from './page-log.mjs';
import { onWall } from './scrap-format.mjs';
import { addBecame, labelOf, shortLabel } from './became.mjs';
import { placeBeside } from './grow.mjs';
import { shownTitle } from './words.mjs';

const MOST_THREAD = 40; // never walk further than this, whatever the files say

// The phase a page stands for in its thread: what it came as ("Shoot"), or for the first page, "Idea".
export const phaseOf = (page) => (page?.cameAs ? shortLabel(page.cameAs) : 'Idea');
// "the idea", "the shoot", "the app change"
export const theOf = (page) => `the ${phaseOf(page).toLowerCase()}`;
// "a shoot", "an app change" (his own words as he typed them)
export const aOf = (what) => labelOf(what).replace(/^(A|An) /, (m) => m.toLowerCase());
// A page's name: its title, or its writing's first line (never its log).
export const pageName = (page) => shownTitle({ ...page, text: wordsOfPage(page?.text) }) || 'A page';

// The new page for a phase, and the first page marked with it. date: a Date. words: what he typed with the phase (its
// first line). Its log starts "Started from the idea." (with his words under it), dated now.
export function phasePage(page, what, scraps, { date, random = Math.random, words = '', offset, from = page.from } = {}) {
  const at = date.toISOString();
  const said = String(words ?? '').trim();
  const name = `${pageName(page)} [${shortLabel(what).toLowerCase()}]`;
  const child = {
    id: newId(date, random), made: at, changed: at, kind: 'page', title: name.slice(0, 120), shelf: page.shelf, sortedBy: page.sortedBy,
    pinned: false, movedOn: '', archived: '', became: [], becameNote: '', filedNote: '', from, files: [], captions: {},
    text: addUpdate(said, { words: `Started from ${theOf(page)}.${said ? `\n${said}` : ''}`, app: true }, date, offset),
    place: placeBeside(scraps, page), grewFrom: '', cameFrom: page.id, cameAs: what, becamePages: [], project: page.project || '',
  };
  const marked = addBecame(page, what, at);
  return { page: { ...marked, becamePages: [...(page.becamePages ?? []), child.id], changed: at }, child };
}

const byId = (scraps) => new Map((scraps ?? []).map((s) => [s.id, s]));
const live = (s) => !!s && onWall(s);

// Every page in the thread a page belongs to, newest first (on the wall only: an archived or binned page leaves it).
// A page on its own: just it.
export function threadOf(scraps, page) {
  if (!page) return [];
  const all = byId(scraps);
  let root = page;
  for (let n = 0; n < MOST_THREAD && live(all.get(root.cameFrom)); n += 1) root = all.get(root.cameFrom);
  const seen = new Set([root.id]);
  const out = [root];
  for (let i = 0; i < out.length && out.length < MOST_THREAD; i += 1) {
    for (const s of scraps ?? []) {
      if (s.cameFrom === out[i].id && live(s) && !seen.has(s.id)) { seen.add(s.id); out.push(s); }
    }
  }
  return out.sort((a, b) => b.made.localeCompare(a.made));
}

// The small words on a card's foot: "became a shoot" and "from the idea". scraps: all of them. Gives id to words.
export function threadFeet(scraps) {
  const all = byId(scraps);
  const feet = new Map();
  for (const s of scraps ?? []) {
    const kids = (s.becamePages ?? []).map((id) => all.get(id)).filter(live);
    const parent = all.get(s.cameFrom);
    const words = [kids.length ? `became ${aOf(kids[kids.length - 1].cameAs)}` : '', live(parent) ? `from ${theOf(parent)}` : ''].filter(Boolean);
    if (words.length) feet.set(s.id, words.join(' · '));
  }
  return feet;
}

// A PAGE'S PHASE PATH AS ONE LINE (handoff item 14, Starky, 2026-12-12: "would it make sense if these stages were just
// visible and not hidden under came from?"). Only the real path of its thread, left to right in time: the pages before
// it, this page, what it was only marked as ("Just mark it", no page behind it), the pages after it. Then, on the last
// page of the thread, the empty ring that picks the next phase. Long lines fold their middle into "+2".
export const MOST_SHOWN = 6; // stops on one line, the ring counted, before the middle folds

// A stop: { id, label, live, me, mark, shelf }. A page that is gone (binned) has no name left: "Gone".
const stopOf = (p, me = false) => ({ id: p.id, label: p.cameAs ? shortLabel(p.cameAs) : pageName(p), live: onWall(p), me, mark: false, shelf: p.shelf });
const goneStop = (id) => ({ id, label: 'Gone', live: false, me: false, mark: false, shelf: '' });

// The line's stops, and whether the ring follows (only on the last page of its thread). page: the open page.
export function trailOf(page, scraps) {
  if (!page) return { stops: [], ring: false };
  const list = scraps ?? [];
  const all = new Map(list.map((s) => [s.id, s]));
  const up = [];
  for (let at = page, n = 0; at.cameFrom && n < MOST_THREAD; n += 1) {
    const parent = all.get(at.cameFrom);
    if (!parent) { up.unshift(goneStop(at.cameFrom)); break; }
    if (parent.id === page.id || up.some((s) => s.id === parent.id)) break; // a loop in the files
    up.unshift(stopOf(parent));
    at = parent;
  }
  const seen = new Set([page.id, ...up.map((s) => s.id)]);
  const walk = [page];
  const gone = [];
  let marks = [];
  for (let i = 0; i < walk.length && walk.length <= MOST_THREAD; i += 1) {
    const from = walk[i];
    const kids = list.filter((s) => s.cameFrom === from.id);
    for (const s of kids) if (!seen.has(s.id)) { seen.add(s.id); walk.push(s); }
    // Its phases with no page behind them. A binned page takes its name from the last of them; the rest, on the open
    // page, are phases only marked ("Just mark it").
    const loose = (from.became ?? []).filter((w) => !kids.some((k) => k.cameAs === w));
    for (const id of from.becamePages ?? []) {
      if (all.has(id) || seen.has(id)) continue;
      seen.add(id);
      gone.push({ ...goneStop(id), label: loose.length ? shortLabel(loose.pop()) : 'Gone' });
    }
    if (from === page) marks = loose.filter((w) => w !== selfMark(page, list)).map((w) => ({ id: '', label: shortLabel(w), live: false, me: false, mark: true, shelf: page.shelf }));
  }
  const later = walk.slice(1).sort((a, b) => a.made.localeCompare(b.made));
  const after = [...later.map((s) => stopOf(s)), ...gone];
  const stops = [...up, stopOf(page, true), ...marks, ...after];
  // Never two dots in a row for one phase when the second has no page behind it (handoff 18).
  return { stops: stops.filter((s, i) => !(s.mark && i > 0 && stops[i - 1].label === s.label)), ring: !after.length };
}

// HANDOFF 18 (Starky, 2026-12-13: "why does this say shoot twice?"): a page made by a phase never carries that phase
// as its own mark; its own Next phase starts empty. The mark it should not have, or ''. A mark he picked later for a
// page of its own (a later page made as that phase) is his, and stays.
export function selfMark(page, scraps) {
  const what = page?.cameAs;
  if (!what || !(page.became ?? []).includes(what)) return '';
  return (scraps ?? []).some((s) => s.cameFrom === page.id && s.cameAs === what) ? '' : what;
}

// The pages saved with that mark, cleaned, for bin/fix-self-marks.mjs. now: their new changed time.
export function withoutSelfMarks(scraps, now) {
  return (scraps ?? []).filter((s) => selfMark(s, scraps)).map((s) => ({ ...s, became: s.became.filter((w) => w !== s.cameAs), changed: now }));
}

// The stops to draw: all of them when they fit (or he unfolded them), else the first, this page and its neighbours,
// with each run of the others as one { more: n }.
export function foldTrail(stops, ring, { open = false, most = MOST_SHOWN } = {}) {
  if (open || stops.length + (ring ? 1 : 0) <= most) return stops;
  const me = stops.findIndex((s) => s.me);
  const keep = new Set([0, me - 1, me, me + 1]);
  const out = [];
  for (let i = 0; i < stops.length; i += 1) {
    if (keep.has(i)) { out.push(stops[i]); continue; }
    const last = out[out.length - 1];
    if (last?.more) last.more += 1; else out.push({ more: 1 });
  }
  return out;
}
