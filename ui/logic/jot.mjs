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
  const next = `${text.slice(0, from)}\n${RING}${text.slice(to)}`;
  return { value: next, caret: from + 1 + RING.length };
}
