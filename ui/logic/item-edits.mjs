// WRITING STRAIGHT INTO A CHECKLIST'S ITEMS (Starky, 2026-12-03: editing a list was "cumbersome", behind "Edit the
// words"). Each item in an open checklist is a line he types in; Return makes a new item under it, Backspace in an
// empty item takes it away, and the last row adds one more. Every change keeps the plain markdown ("- [ ] milk") and
// leaves every other line exactly as it was. Line numbers are the item's line in the words (itemsOf's `index`).

import { isMoreOfItem } from './words.mjs';

const ITEM = /^(\s*[-*]\s+\[( |x|X)\]\s?)(.*)$/;
const lines = (text) => String(text ?? '').split('\n');
// An item's words: its first line, then any more lines (Shift-Return) under it, indented two spaces. Empty lines go.
const clean = (words) => String(words ?? '').split(/\r?\n|\r/).map((l) => l.trim()).filter(Boolean).join('\n  ');
// How many lines the item on line `index` takes: itself and the lines under it that belong to it.
const spanOf = (all, index) => { let n = 1; while (index + n < all.length && isMoreOfItem(all[index + n])) n += 1; return n; };

// The item on line `index` now says `words` (its box, ticked or not, stays).
export function setItemText(text, index, words) {
  const all = lines(text);
  const m = ITEM.exec(all[index] ?? '');
  if (!m) return String(text ?? '');
  all.splice(index, spanOf(all, index), `${m[1].endsWith(' ') ? m[1] : `${m[1]} `}${clean(words)}`);
  return all.join('\n');
}

// A new empty item right under line `index` (or at the end when that line is not an item). { text, index }.
export function addItemAfter(text, index) {
  const all = lines(text);
  const at = ITEM.test(all[index] ?? '') ? index + spanOf(all, index) : all.length;
  all.splice(at, 0, '- [ ] ');
  return { text: all.join('\n'), index: at };
}

// Return in the middle of an item: what is after the caret goes on a new item under it (2026-12-24: it added an empty
// one). before, after: the item's words on each side of the caret. { text, index: the new item's line }.
export function splitItem(text, index, before, after) {
  const next = addItemAfter(setItemText(text, index, before), index);
  return { text: setItemText(next.text, next.index, after), index: next.index };
}

// A list pasted into an item, or into Add an item (index -1): its first line where he pasted, each other line an item of
// its own under it (2026-12-24: three lines made one item). before, after: the item's words around the caret; what was
// after it stays after the last. Fewer than two lines: null, a plain paste. { text, index: the last one's line }.
export function pasteItems(text, index, before, pasted, after = '') {
  const got = String(pasted ?? '').split(/\r?\n|\r/).map((l) => l.replace(/^\s*(?:[-*•○]\s+)?(?:\[[ xX]\]\s?)?/, '').trim()).filter(Boolean);
  if (got.length < 2) return null;
  got[0] = `${before}${got[0]}`;
  got[got.length - 1] += after;
  let at = index < 0 ? appendItem(text, got[0]) : { text: setItemText(text, index, got[0]), index };
  for (const words of got.slice(1)) {
    const next = addItemAfter(at.text, at.index);
    at = { text: setItemText(next.text, next.index, words), index: next.index };
  }
  return at;
}

// A new empty item right above the item on line `index`, which moves down one (Starky, 2026-12-09: Return with the
// caret before its first letter). It takes that item's indent. { text, index: the new item's line, or -1 }.
export function addItemBefore(text, index) {
  const all = lines(text);
  const m = ITEM.exec(all[index]);
  if (!m) return { text: String(text ?? ''), index: -1 };
  all.splice(index, 0, `${m[1].match(/\s*/)[0]}- [ ] `);
  return { text: all.join('\n'), index };
}

// A new item with these words at the end of the checklist (after its last item). { text, index }.
export function appendItem(text, words) {
  const all = lines(text);
  const last = all.reduce((at, line, i) => (ITEM.test(line) ? i : at), -1);
  const at = last === -1 ? (all.length === 1 && !all[0].trim() ? 0 : all.length) : last + spanOf(all, last);
  if (at === 0) all[0] = `- [ ] ${clean(words)}`;
  else all.splice(at, 0, `- [ ] ${clean(words)}`);
  return { text: all.join('\n'), index: at };
}

// Line `index` taken away, if it is an item. { text, index: the item before it, or -1 }.
export function dropItem(text, index) {
  const all = lines(text);
  if (!ITEM.test(all[index] ?? '')) return { text: String(text ?? ''), index: -1 };
  all.splice(index, spanOf(all, index));
  let before = -1;
  for (let i = index - 1; i >= 0; i -= 1) if (ITEM.test(all[i])) { before = i; break; }
  return { text: all.join('\n'), index: before };
}
