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

// What a page's Next phase row says: where it came from and what it became, each a page to open while it is on the
// wall, or a plain line where the link was once it is archived or binned.
// { came: { id, name, live } | null, became: [{ id, what, live }] }
export function linksOf(page, scraps) {
  const all = byId(scraps);
  const parent = page?.cameFrom ? all.get(page.cameFrom) : null;
  const came = page?.cameFrom ? { id: page.cameFrom, name: parent ? pageName(parent) : '', live: live(parent) } : null;
  const became = (page?.becamePages ?? []).map((id) => {
    const kid = all.get(id);
    return { id, what: kid?.cameAs ?? '', live: live(kid) };
  });
  return { came, became };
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
