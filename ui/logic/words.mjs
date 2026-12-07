// READING A SCRAP'S WORDS: its title, whether it is a list, its list items, and ticking one. Lists are plain markdown
// ("- [ ] milk", "- [x] eggs"), so they read the same in any other tool.
import { filesTitle } from './attachments.mjs';

const ITEM = /^\s*[-*]\s+\[( |x|X)\]\s?(.*)$/;
const BULLET = /^\s*[-*]\s+(.*)$/;

// The first line with words, without markdown marks, at most `most` letters.
export function titleOf(text, most = 80) {
  const line = String(text ?? '').split('\n').map((l) => l.replace(/^#+\s*/, '').replace(ITEM, '$2').replace(BULLET, '$1').trim()).find(Boolean) ?? '';
  return line.length > most ? `${line.slice(0, most - 1).trimEnd()}…` : line;
}

// The title a card or an open note shows. A checklist that starts with a thing to tick has no title line, so it is
// called "Checklist" rather than showing its first item twice.
// A title he wrote himself (ui/logic/titles.mjs) comes first.
export function shownTitle(scrap) {
  if (scrap?.title) return scrap.title;
  const text = String(scrap?.text ?? '');
  const first = text.trimStart().split('\n')[0];
  if (scrap?.kind === 'list' && ITEM.test(first)) return 'Checklist';
  return titleOf(text) || filesTitle(scrap); // a note of only photos is called Photo
}

// The words after the title, joined, for a card's preview.
export function restOf(text, most = 220) {
  const lines = String(text ?? '').split('\n').filter((l) => l.trim());
  const rest = lines.slice(1).join(' ').replace(/\s+/g, ' ').trim();
  return rest.length > most ? `${rest.slice(0, most - 1).trimEnd()}…` : rest;
}

// [{ index (its line), done, text }] for every checkbox line.
// A line under an item that belongs to it (Starky, 2026-12-07: Shift-Return goes to the next line in the same item):
// indented two spaces or more, with words, and not a box or bullet of its own.
export const isMoreOfItem = (line) => /^\s{2,}\S/.test(line) && !BULLET.test(line);

export function itemsOf(text) {
  const items = [];
  let open = null;
  String(text ?? '').split('\n').forEach((line, index) => {
    const m = ITEM.exec(line);
    if (m) { open = { index, done: m[1] !== ' ', text: m[2].trim() }; items.push(open); return; }
    if (open && isMoreOfItem(line)) { open.text += `\n${line.trim()}`; return; }
    open = null;
  });
  return items;
}

// The kind, from the words. The stored words: note (a line), points, list (a checklist: "list" stays the stored word
// so older scraps load), page.
//   a checklist  most lines are checkboxes ("- [ ] milk")
//   points       most lines are plain bullets ("- milk"), with or without a title: loose ideas, nothing to tick
//   a page       long: more than 12 lines with words, or 900 letters
//   a line       anything else
// A scrap he grew into a page stays a page; one he made a checklist or points stays so while it has a box or a bullet
// left (keep: its kind until now).
const share = (part, all) => part >= 2 && part / all >= 0.6;
export function kindOf(text, keep = '') {
  if (keep === 'page' || keep === 'project') return keep; // a project's file stays a project, whatever its words
  if (keep === 'list' && itemsOf(text).length) return 'list';
  if (keep === 'points' && pointsOf(text).length) return 'points';
  const lines = String(text ?? '').split('\n').filter((l) => l.trim());
  if (!lines.length) return 'note';
  const boxes = lines.filter((l) => ITEM.test(l)).length;
  const bullets = lines.filter((l) => !ITEM.test(l) && BULLET.test(l)).length;
  if (share(boxes, lines.length)) return 'list';
  if (share(bullets, lines.length)) return 'points';
  return lines.length > 12 || String(text).length > 900 ? 'page' : 'note';
}

// [{ index (its line), text }] for every plain bullet ("- an idea"), never a checkbox.
export function pointsOf(text) {
  return String(text ?? '').split('\n').flatMap((line, index) => {
    if (ITEM.test(line)) return [];
    const m = BULLET.exec(line);
    return m && m[1].trim() ? [{ index, text: m[1].trim() }] : [];
  });
}

// Plain bullets ("- milk") become checkboxes ("- [ ] milk"), so a typed list can be ticked.
export function asChecklist(text) {
  return String(text ?? '').split('\n').map((line) => (ITEM.test(line) ? line : line.replace(/^(\s*)[-*]\s+(.*)$/, '$1- [ ] $2'))).join('\n');
}

// Checkboxes ("- [x] milk") become plain bullets ("- milk"): a checklist turned into points. The words stay.
export function asPoints(text) {
  return String(text ?? '').split('\n').map((line) => line.replace(/^(\s*)[-*]\s+\[( |x|X)\]\s?/, '$1- ')).join('\n');
}

// The words when he changes a note's kind by hand: points to a checklist gets empty ticks, a checklist to points
// drops them, and the words never change. Words with no bullets yet keep the first line as the title and make every
// other line one item. A line or a page keeps the words exactly.
export function wordsForKind(text, kind) {
  const words = String(text ?? '');
  const marked = itemsOf(words).length + pointsOf(words).length > 0;
  if (kind === 'list') return marked ? asChecklist(words) : jotAsList(words);
  if (kind === 'points') return asPoints(marked ? words : jotAsList(words));
  return words;
}

// The jot line's words when he turns Checklist on. Ringed from the first line (the jot bar, since 2026-12-06): every
// line is one thing to do ("- [ ] milk"). Otherwise the first line is the title, every other line one thing to do.
// One line alone is the list's first item. Marks he typed himself are not doubled; a ticked one stays.
// The rings the jot line draws as he types ("○ milk") are only a picture of the box to come: they never reach the file.
const RING = /^\s*○\s?/;
const asItem = (raw) => {
  const line = raw.replace(RING, '');
  const m = ITEM.exec(line);
  return m ? `- [${m[1] === ' ' ? ' ' : 'x'}] ${m[2].trim()}` : `- [ ] ${line.replace(BULLET, '$1').trim()}`;
};
const bare = (line) => line.replace(RING, '').replace(ITEM, '$2').replace(BULLET, '$1').trim();
export function jotAsList(text) {
  const lines = String(text ?? '').split(/\r?\n/).filter((l) => bare(l));
  if (lines.length < 2 || RING.test(lines[0])) return lines.map(asItem).join('\n');
  return [bare(lines[0]), ...lines.slice(1).map(asItem)].join('\n');
}

// The words with the item on line `index` ticked or unticked. Any other line is left exactly as it was.
export function toggleItem(text, index) {
  const lines = String(text ?? '').split('\n');
  const m = ITEM.exec(lines[index] ?? '');
  if (!m) return String(text ?? '');
  lines[index] = lines[index].replace(/\[( |x|X)\]/, m[1] === ' ' ? '[x]' : '[ ]');
  return lines.join('\n');
}

// "3 of 5" for a list's card, or '' when it has no items.
export function tally(text) {
  const items = itemsOf(text);
  return items.length ? `${items.filter((i) => i.done).length} of ${items.length}` : '';
}

// A checklist's items in two groups (Starky, 2026-12-06: ticked items fold away, as in Keep): what is left to do, in
// its order, and what is done, in its order. The words themselves never move, so the file reads as he wrote it.
export function splitItems(text) {
  const items = itemsOf(text);
  return { todo: items.filter((i) => !i.done), done: items.filter((i) => i.done) };
}
