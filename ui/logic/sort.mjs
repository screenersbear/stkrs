// SORTING WITHOUT FILING (his words: "messy and organized at the same time"). Every scrap lands on a shelf by plain
// word rules, no AI: the shelf whose words it uses most, with words in its first line (its title, when it has one)
// counting double. Mother can file it better (sorted_by: mother) and so can he (sorted_by: you); the rules never move a
// scrap either of them placed, and they learn from the ones he moves himself (learnFrom).
// The words are in ui/logic/shelf-words.mjs.
import { onWall } from './scrap-format.mjs';
import { fold } from './search.mjs';
import { SHELF_WORDS } from './shelf-words.mjs';
import { wordsOfPage } from './page-log.mjs';

export const SHELVES = Object.freeze(Object.keys(SHELF_WORDS).map((id) => ({ id })));
export const DEFAULT_SHELF = 'Ideas';
export const ALL_SHELVES = Object.freeze([...SHELVES.map((s) => s.id), DEFAULT_SHELF]);

const WEIGHT = { strong: 3, words: 2, weak: 1 }; // "newsletter" says more than "post", and "post" more than "set"
const LEARNED = 4; // a word he taught it himself says most
const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patternOf = (word) => new RegExp(`(^|[^a-z0-9])${escape(word)}([^a-z0-9]|$)`);
const RULES = Object.entries(SHELF_WORDS).map(([id, lists]) => ({ id,
  words: Object.keys(WEIGHT).flatMap((how) => lists[how].map((word) => ({ word, weight: WEIGHT[how], at: patternOf(word) }))) }));

// WHAT HE TEACHES IT (2026-12-24: a word landed on the wrong shelf again and again, however often he moved it). A word in
// two or more notes he put on one shelf himself, and in none he put on another, counts for that shelf from then on.
const COMMON = new Set(('about after again also another because been before being both came come could does doing done down each even every from give goes going gone good have here into just keep know like little look looks made make many maybe more most much need needs never next note notes only open other over page part really right same should some something still stuff such take than that them then there these they thing things think this those three through today together tomorrow under until very want wants week well went were what when where which while will with without would your').split(' '));
const lettersOf = (scrap) => new Set((fold(`${scrap.title ?? ''} ${scrap.text}`).match(/[a-z][a-z'-]{3,}/g) ?? []).filter((w) => !COMMON.has(w)));
let learned = []; // [{ word, shelf, at }]
export function learnFrom(scraps) {
  const seen = new Map(); // word -> Map(shelf -> how many)
  for (const s of scraps ?? []) {
    if (s.sortedBy !== 'you' || !s.shelf || s.kind === 'project') continue;
    for (const word of lettersOf(s)) {
      const on = seen.get(word) ?? new Map();
      seen.set(word, on.set(s.shelf, (on.get(s.shelf) ?? 0) + 1));
    }
  }
  learned = [...seen].filter(([, on]) => on.size === 1 && [...on.values()][0] >= 2).map(([word, on]) => ({ word, shelf: [...on.keys()][0], at: patternOf(word) }));
  return learned.length;
}

// { shelf, why }: the rules' shelf for these words and kind, with the words that decided it.
export function shelfFor(text, kind = 'note') {
  const all = fold(text);
  const first = all.split('\n').find((l) => l.trim()) ?? '';
  const taught = [...new Set(learned.map((l) => l.shelf))].filter((id) => !RULES.some((r) => r.id === id)).map((id) => ({ id, words: [] }));
  let best = { shelf: DEFAULT_SHELF, score: 0, top: 0, words: [] };
  for (const shelf of [...RULES, ...taught]) {
    const own = learned.filter((l) => l.shelf === shelf.id).map((l) => ({ ...l, weight: LEARNED }));
    const words = [...own, ...shelf.words].filter((w) => w.at.test(all)).sort((a, b) => b.weight - a.weight);
    let score = words.reduce((sum, w) => sum + w.weight * (w.at.test(first) ? 2 : 1), 0);
    if (shelf.id === 'Lists & errands' && kind === 'list') score += 4; // a checklist is errands; points are loose ideas
    const top = words[0]?.weight ?? 0;
    // Level: the shelf with the plainer word for it wins ("youtube" over "light"), not whichever comes first.
    if (score > best.score || (score === best.score && top > best.top)) best = { shelf: shelf.id, score, top, words: words.map((w) => w.word) };
  }
  if (!best.score) return { shelf: DEFAULT_SHELF, why: 'No shelf words yet, so it waits with the ideas.' };
  if (!best.words.length) return { shelf: best.shelf, why: 'It is a checklist.' };
  return { shelf: best.shelf, why: `It says ${[...new Set(best.words)].slice(0, 3).map((w) => `"${w}"`).join(', ')}.` };
}

// What the rules read: his title first, as the first line, then the words (never a page's app lines).
const readOf = (scrap) => [scrap.title, wordsOfPage(scrap.text)].filter(Boolean).join('\n');

// The scrap with its shelf set by the rules, unless Mother or he placed it (then it is left as it is).
export function sorted(scrap) {
  if (scrap.kind === 'project') return scrap; // a project is on no shelf
  if (scrap.sortedBy === 'mother' || scrap.sortedBy === 'you') return scrap.shelf ? scrap : { ...scrap, shelf: DEFAULT_SHELF };
  if (scrap.cameFrom && scrap.shelf) return scrap; // a page made from another page's phase stays on that page's shelf
  return { ...scrap, shelf: shelfFor(readOf(scrap), scrap.kind).shelf, sortedBy: 'app' };
}

// The words for who put it there, for the scrap's shelf line.
export function placedBy(scrap) {
  if (scrap.sortedBy === 'mother') return 'Mother put it here.';
  if (scrap.sortedBy === 'you') return 'You put it here.';
  const { shelf, why } = shelfFor(readOf(scrap), scrap.kind);
  return scrap.cameFrom && scrap.shelf && scrap.shelf !== shelf ? 'It stays with the page it came from.' : why;
}

// He moves it himself: the shelf is his from now on (an empty name puts it back in the rules' hands).
export function moveTo(scrap, shelf) {
  const name = String(shelf ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return name ? { ...scrap, shelf: name, sortedBy: 'you' } : sorted({ ...scrap, shelf: '', sortedBy: 'app' });
}

// Newest first, pinned ones on top.
export const byNewest = (a, b) => Number(b.pinned) - Number(a.pinned) || (b.changed > a.changed ? 1 : b.changed < a.changed ? -1 : 0);

// The live scraps (not moved on) on shelves: [{ shelf, scraps }], pinned first as its own shelf, then the known shelves in
// order, then any shelf Mother or he named, then Ideas. Empty shelves are left out.
export function shelvesOf(scraps) {
  const live = (scraps ?? []).filter(onWall).sort(byNewest);
  const groups = new Map([['Pinned', []], ...SHELVES.map((s) => [s.id, []])]);
  for (const scrap of live) {
    const name = scrap.pinned ? 'Pinned' : scrap.shelf || DEFAULT_SHELF;
    if (name !== DEFAULT_SHELF && !groups.has(name)) groups.set(name, []);
    if (name !== DEFAULT_SHELF) groups.get(name).push(scrap);
  }
  groups.set(DEFAULT_SHELF, live.filter((s) => !s.pinned && (s.shelf || DEFAULT_SHELF) === DEFAULT_SHELF));
  return [...groups].filter(([, list]) => list.length).map(([shelf, list]) => ({ shelf, scraps: list }));
}
