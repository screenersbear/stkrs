// THE JOT LINE WITH CHECKLIST ON (Starky, 2026-12-03: "the circle should show up even in the chatbox when you are
// originally making the note and hit enter"; 2026-12-06: the first line too). Every line starts with a ring ("○ milk") while he types,
// so it already looks like the checklist it will be. The rings are only a picture: jotAsList (words.mjs) turns each
// ringed line into a box ("- [ ] milk") when it is kept. Pure strings; ui/components/capture.js wires the keys.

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
