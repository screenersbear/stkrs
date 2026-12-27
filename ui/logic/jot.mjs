// THE JOT LINE WITH CHECKLIST ON (Starky, 2026-12-03: "the circle should show up even in the chatbox when you are
// originally making the note and hit enter"; 2026-12-06: the first line too). Every line starts with a ring ("○ milk") while he types,
// so it already looks like the checklist it will be. The rings are only a picture: jotAsList (words.mjs) turns each
// ringed line into a box ("- [ ] milk") when it is kept. Pure strings; ui/components/capture.js wires the keys.

import { splitTitle } from './titles.mjs';

export const RING = '○ ';
const RINGED = /^\s*○\s?/;

// The words with the Checklist switch turned on (every line gets a ring, an empty bar its first one) or off (the
// rings go).
export function ringed(text, on) {
  return String(text ?? '').split('\n').map((line) => `${on ? RING : ''}${line.replace(RINGED, '')}`).join('\n');
}

// Return pressed with the caret at start..end: a new line that starts with a ring. { value, caret }.
export function newRingLine(value, start, end = start) {
  const text = String(value ?? '');
  const from = Math.max(0, Math.min(text.length, Number(start) || 0));
  const to = Math.max(from, Math.min(text.length, Number(end) || 0));
  // The caret before a ringed line's words (Starky, 2026-12-09): the line moves down, the caret stays on a new ring.
  const lineStart = text.lastIndexOf('\n', from - 1) + 1;
  const ring = RINGED.exec(text.slice(lineStart));
  const lineEnd = text.indexOf('\n', lineStart) === -1 ? text.length : text.indexOf('\n', lineStart);
  if (ring && from === to && from <= lineStart + ring[0].length && lineEnd > lineStart + ring[0].length) {
    return { value: `${text.slice(0, lineStart)}${RING}\n${text.slice(lineStart)}`, caret: lineStart + RING.length };
  }
  const next = `${text.slice(0, from)}\n${RING}${text.slice(to)}`;
  return { value: next, caret: from + 1 + RING.length };
}

const clamp = (n, most) => Math.max(0, Math.min(most, Math.trunc(Number(n) || 0)));

// Backspace with Checklist on (Starky, 2026-12-09: the ring can't be deleted). Gives { value, caret } when Backspace
// is taken over: in or just after a line's ring nothing is deleted; on an empty line other than the first, the whole
// line goes and the caret ends the line above. null: an ordinary Backspace (in the words, or words picked).
export function backInRing(value, start, end = start) {
  const text = String(value ?? '') || RING;
  const from = clamp(start, text.length);
  if (clamp(end, text.length) !== from) return null;
  const lineStart = text.lastIndexOf('\n', from - 1) + 1;
  if (from > lineStart + RING.length) return null;
  const lineEnd = text.indexOf('\n', lineStart) < 0 ? text.length : text.indexOf('\n', lineStart);
  const words = text.slice(lineStart, lineEnd).replace(RINGED, '');
  if (!words && lineStart > 0) return { value: text.slice(0, lineStart - 1) + text.slice(lineEnd), caret: lineStart - 1 };
  return { value: text, caret: lineStart + RING.length };
}

// Every line with its ring again, after a cut or a paste took one away; the caret stays with the words.
export function keepRings(value, caret) {
  const text = String(value ?? '');
  const at = clamp(caret, text.length);
  const before = ringed(text.slice(0, at), true);
  return { value: ringed(text, true), caret: before.length };
}

// A NOTE'S BULLETS IN THE GREEN BOX (Starky, 2026-12-27). The box is plain text, so a bullet shows as "• milk" while he
// types and is kept as "- milk", like every other bullet in his files. Only a checklist's rings and these are pictures.
export const bulletsKept = (text) => String(text ?? '').replace(/^([^\S\n]*)•(?:[^\S\n]+|$)/gm, '$1- ').replace(/^[^\S\n]*- $/gm, '');

// The box's words when the switch over them changes: a note shows its bullets as dots, a page as the marks its tools
// write, a checklist drops them (its rings are the marks).
export function bulletsFor(text, kind) {
  const words = String(text ?? '');
  if (kind === 'list') return words.replace(/^[^\S\n]*•[^\S\n]*/gm, '');
  if (kind === 'note') return words.replace(/^([^\S\n]*)-[^\S\n]+(?!\[[ xX]\])/gm, '$1• ');
  return bulletsKept(words);
}

// THE PHONE'S COMPOSER (handoff 15, Starky, 2026-12-13: "I dont like giving the title last"). The green bar opens into
// one box: a title line first, then the body. These turn what is in it into what is kept, and keep a draft.

const BARE = /○/g;
const isEmpty = (text) => !String(text ?? '').replace(BARE, '').trim();

// What Save keeps: { text, title, list }. Title only is a plain line note, as before (no title of its own); a title and
// a body is the body with that title; a body alone is the body. Checklist on with no items is a plain note too.
export function composed({ title = '', body = '', list = false } = {}) {
  const typed = String(title ?? '').replace(/\s+/g, ' ').trim();
  if (isEmpty(body)) return { text: typed, title: '', list: false };
  const { title: head, over } = splitTitle(typed); // a title too long for one goes on in the body (ui/logic/titles.mjs)
  const rest = [over && `${list ? RING : ''}${over}`, String(body)].filter(Boolean).join('\n');
  if (!head) return { text: rest, title: '', list: !!list };
  return { text: rest, title: head, list: !!list };
}

// Nothing typed at all: the X closes without keeping anything.
export const nothingIn = ({ title = '', body = '' } = {}) => isEmpty(title) && isEmpty(body);

// The title is one line. Words pasted or typed with line breaks keep their first line as the title; the rest goes to
// the top of the body. { title, rest }.
export function titleLine(value) {
  const lines = String(value ?? '').split(/\r?\n/);
  const title = lines.shift();
  return { title, rest: lines.join('\n').replace(/^\s*\n/, '') };
}

// A draft the X keeps for the next open, as text to store on the device, and read back (null for nothing usable).
export function draftText({ title = '', body = '', list = false, page = false } = {}) {
  if (nothingIn({ title, body })) return '';
  return JSON.stringify({ title: String(title ?? ''), body: String(body ?? ''), list: !!list, page: !!page && !list });
}

export function draftFrom(text) {
  try {
    const d = JSON.parse(String(text ?? ''));
    if (!d || typeof d !== 'object' || nothingIn(d)) return null;
    const list = d.list === true;
    return { title: String(d.title ?? ''), body: String(d.body ?? ''), list, page: d.page === true && !list };
  } catch {
    return null;
  }
}

// Phone: where the open box sits, from the screen's inner height and the part the keyboard leaves (visualViewport
// height and offsetTop). { top, height, keys }: keys is true while the keyboard is up. The top never goes past what
// the keyboard covers, so a scroll that iOS reports late can't push the box down the screen (Starky, 2026-12-14).
export function boxFit({ inner, height, top } = {}) {
  const whole = Number(inner) > 0 ? Number(inner) : 0;
  const shown = Number(height) > 0 ? Math.min(Number(height), whole || Number(height)) : whole;
  const room = Math.max(0, whole - shown);
  const at = Number(top) > 0 ? Math.min(Number(top), room) : 0;
  return { top: Math.round(at), height: Math.round(shown), keys: room > 120 };
}

// An open note's words reach down to its foot: the height left in the note's body under where the words start, less
// the body's own bottom padding (foot). Never below zero, and 0 for bad input (Starky, 2026-12-16).
export function roomBelow({ height, top, foot = 0 } = {}) {
  const [h, t, f] = [height, top, foot].map(Number);
  if (![h, t, f].every(Number.isFinite)) return 0;
  return Math.max(0, Math.round(h - t - f));
}

// While the box is open, a finger drag scrolls only the body's own words (when they run past the box) or the row of
// picked files. Anywhere else, the pills, the title, the green around it, it moves nothing, so the page under the box
// never scrolls (Starky, 2026-12-14: "trying to scroll on mobile pills from the top and breaks the window").
export const mayDrag = ({ inBody = false, bodyScrolls = false, inPicked = false } = {}) => (inBody && bodyScrolls) || inPicked;

// How far to scroll an open note so the line being typed (top/bottom) stays inside its box (boxTop/boxBottom) with
// margin to spare: + down, - up, 0 when it is in sight or the input is bad (Starky, 2026-12-20).
export function revealBy({ top, bottom, boxTop, boxBottom, margin = 0 } = {}) {
  const [t, b, bt, bb, m] = [top, bottom, boxTop, boxBottom, margin].map(Number);
  if (![t, b, bt, bb, m].every(Number.isFinite) || b <= t || bb <= bt) return 0;
  if (b > bb - m) return Math.ceil(b - bb + m);
  if (t < bt + m) return Math.floor(t - bt - m);
  return 0;
}

// A project update's words from the green box (handoff 27): it has no title, so anything typed in the title line
// before Update was turned on starts the words.
export const updateWords = (title, body) => [title, body].map((w) => String(w ?? '').trim()).filter(Boolean).join('\n');
