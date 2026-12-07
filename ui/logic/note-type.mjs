// TYPE THAT FOLLOWS THE NOTE (Starky, 2026-12-06, handoff item 6A): on the wall, a short plain note is set big, so a
// one-word thought reads like a poster and a long one like a paragraph. Only a plain note: not a checklist, not points,
// not a page, and no ticks or bullets inside. The sizes keep today's card title as the unit:
//   up to 14 letters  "xl", about 1.9 times the title    up to 34 letters  "l", about 1.5 times
//   up to 60 letters  "m",  about 1.2 times              longer             the normal title ('')
// The ratios live in ui/styles/wall.css; the Mac sets each about 15% bigger again. A big title that would overflow its
// card (one long word) or run past three lines steps down a size until it fits (ui/pages/fit-type.js).
import { itemsOf, pointsOf } from './words.mjs';

export const TYPE_STEPS = [{ size: 'xl', most: 14 }, { size: 'l', most: 34 }, { size: 'm', most: 60 }];
export const SIZES = TYPE_STEPS.map((step) => step.size);

const NOT_PLAIN = new Set(['list', 'points', 'page']);
const marks = (line) => line.replace(/^#+\s*/, '').replace(/^>\s?/, '').replace(/[*_`]/g, '');

// How many letters (spaces between words count as one) a note's words come to, without markdown marks.
export function lettersOf(text) {
  const words = String(text ?? '').split('\n').map(marks).join(' ').replace(/\s+/g, ' ').trim();
  return [...words].length;
}

// True for a plain note: kind note (or none), with no checklist items and no bullet points in it.
export function isPlain(scrap) {
  if (!scrap || NOT_PLAIN.has(scrap.kind)) return false;
  return !itemsOf(scrap.text).length && !pointsOf(scrap.text).length;
}

// The size a note's card title starts at: 'xl', 'l', 'm', or '' for the normal title.
export function typeSizeOf(scrap) {
  if (!isPlain(scrap) || scrap.title) return ''; // his own title is set as a title, with his words under it
  const letters = lettersOf(scrap.text);
  if (!letters) return '';
  return TYPE_STEPS.find((step) => letters <= step.most)?.size ?? '';
}

// One size down: 'xl' to 'l', 'l' to 'm', 'm' to the normal title (''). Anything else is already normal.
export function smallerSize(size) {
  const at = SIZES.indexOf(size);
  return at < 0 ? '' : SIZES[at + 1] ?? '';
}
