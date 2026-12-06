// SORTING WITHOUT FILING (his words: "messy and organized at the same time"). Every scrap lands on a shelf by plain
// word rules, no AI: the shelf whose words it uses most, with words in its first line counting double. Mother can
// file it better (sorted_by: mother) and so can he (sorted_by: you); the rules never move a scrap either of them placed.
import { onWall } from './scrap-format.mjs';

export const SHELVES = Object.freeze([
  { id: 'Clients & calls', words: ['client', 'clients', 'call', 'called', 'booking', 'booked', 'book', 'invoice', 'quote', 'rate', 'rates',
    'brief', 'deposit', 'contract', 'agency', 'campaign', 'deliver', 'delivery', 'deadline', 'meeting', 'email', 'follow up', 'reply',
    'budget', 'usage', 'retouch', 'retouching', 'selects', 'proposal', 'pitch', 'inquiry'] },
  { id: 'Shoots & looks', words: ['shoot', 'shoots', 'model', 'models', 'talent', 'lighting', 'light', 'lens', 'location', 'pose', 'poses',
    'wardrobe', 'styling', 'stylist', 'set', 'moodboard', 'mood board', 'portrait', 'portraits', 'studio', 'prop', 'props', 'casting',
    'backdrop', 'gel', 'gels', 'strobe', 'flash', 'camera', 'film stock', 'look', 'actor', 'actors', 'scene', 'character', 'mua', 'makeup'] },
  { id: 'Video', words: ['video', 'videos', 'reel', 'reels', 'film', 'edit', 'cut', 'youtube', 'tiktok', 'b-roll', 'broll', 'script',
    'trailer', 'footage', 'resolve', 'vlog', 'bts', 'behind the scenes', 'episode'] },
  { id: 'Writing', words: ['newsletter', 'manifesto', 'essay', 'post', 'caption', 'captions', 'blog', 'article', 'substack', 'write',
    'writing', 'thread', 'bio', 'statement', 'chapter', 'quote', 'headline', 'interview', 'documenting fictions'] },
  { id: 'Apps', words: ['app', 'apps', 'bug', 'feature', 'button', 'mother', 'hub', 'claude', 'code', 'screen', 'mockup', 'github',
    'shortcut', 'website', 'site', 'stkrs', 'bandwagon'] },
  { id: 'Lists & errands', words: ['buy', 'groceries', 'grocery', 'pick up', 'errand', 'errands', 'todo', 'to do', 'return', 'order',
    'pharmacy', 'laundry', 'pay', 'milk', 'eggs', 'bank', 'dentist', 'renew', 'cancel', 'insurance', 'tax', 'taxes', 'rent',
    'bill', 'bills', 'appointment', 'license', 'licence', 'passport', 'doctor'] },
]);
export const DEFAULT_SHELF = 'Ideas';
export const ALL_SHELVES = Object.freeze([...SHELVES.map((s) => s.id), DEFAULT_SHELF]);

const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERNS = new Map(SHELVES.flatMap((s) => s.words).map((w) => [w, new RegExp(`(^|[^a-z0-9])${escape(w)}([^a-z0-9]|$)`, 'i')]));
const hit = (word, text) => PATTERNS.get(word).test(text);

// { shelf, why }: the rules' shelf for these words and kind, with the words that decided it.
export function shelfFor(text, kind = 'note') {
  const all = String(text ?? '');
  const first = all.split('\n').find((l) => l.trim()) ?? '';
  let best = { shelf: DEFAULT_SHELF, score: 0, words: [] };
  for (const shelf of SHELVES) {
    const words = shelf.words.filter((w) => hit(w, all));
    let score = words.length + words.filter((w) => hit(w, first)).length;
    if (shelf.id === 'Lists & errands' && kind === 'list') score += 2; // a checklist is errands; points are loose ideas
    if (score > best.score) best = { shelf: shelf.id, score, words };
  }
  if (!best.score) return { shelf: DEFAULT_SHELF, why: 'No shelf words yet, so it waits with the ideas.' };
  if (!best.words.length) return { shelf: best.shelf, why: 'It is a checklist.' };
  return { shelf: best.shelf, why: `It says ${best.words.slice(0, 3).map((w) => `"${w}"`).join(', ')}.` };
}

// The scrap with its shelf set by the rules, unless Mother or he placed it (then it is left as it is).
export function sorted(scrap) {
  if (scrap.sortedBy === 'mother' || scrap.sortedBy === 'you') return scrap.shelf ? scrap : { ...scrap, shelf: DEFAULT_SHELF };
  return { ...scrap, shelf: shelfFor(scrap.text, scrap.kind).shelf, sortedBy: 'app' };
}

// The words for who put it there, for the scrap's shelf line.
export function placedBy(scrap) {
  if (scrap.sortedBy === 'mother') return 'Mother put it here.';
  if (scrap.sortedBy === 'you') return 'You put it here.';
  return shelfFor(scrap.text, scrap.kind).why;
}

// He moves it himself: the shelf is his from now on (an empty name puts it back in the rules' hands).
export function moveTo(scrap, shelf) {
  const name = String(shelf ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return name ? { ...scrap, shelf: name, sortedBy: 'you' } : sorted({ ...scrap, sortedBy: 'app' });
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
