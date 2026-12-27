// THE GREEN BOX'S BULLETS, as sums (Starky, 2026-12-27): the box's value and its picked letters in, the same out, or null
// when the key should do what it always does. ui/components/jot-bullets.js wires the ring and the keys.
import { applyTool } from './write-tools.mjs';
import { backLine, enterLines, lineOf } from './page-lines.mjs';

const DASH = /^- (?!\[[ xX]\])/gm; // never a checkbox's

// The ring pressed: a dot before every line touched, or off when all of them have one.
export function bulletTool(value, start, end) {
  const next = applyTool('bullet', value, start, end);
  return { ...next, value: next.value.replace(DASH, '• ') }; // the same length, so the caret holds
}

// The line the caret is in: where it starts and ends, or null when it is not a bullet.
function bulletAt(text, at) {
  const from = at > 0 ? text.lastIndexOf('\n', at - 1) + 1 : 0;
  const stop = text.indexOf('\n', at);
  const to = stop < 0 ? text.length : stop;
  const line = lineOf(text.slice(from, to));
  return line.kind === 'bullet' && at >= from + line.mark.length ? { from, to, ...line } : null;
}

// Return: the next line starts with the same mark; on an empty bullet the list ends.
export function bulletReturn(value, start, end = start) {
  const picked = String(value ?? '');
  const text = picked.slice(0, start) + picked.slice(end);
  const at = bulletAt(text, start);
  if (!at) return null;
  const { lines, caret: [line, shown] } = enterLines(text.slice(at.from, start), text.slice(start, at.to));
  const caret = at.from + (line ? lines[0].length + 1 : 0) + (lines[line].startsWith(at.mark) ? at.mark.length : 0) + shown;
  return { value: text.slice(0, at.from) + lines.join('\n') + text.slice(at.to), start: caret, end: caret };
}

// Backspace just after the mark: the mark goes, the words stay.
export function bulletBack(value, start, end = start) {
  const text = String(value ?? '');
  const at = start === end ? bulletAt(text, start) : null;
  if (!at || start !== at.from + at.mark.length) return null;
  return { value: text.slice(0, at.from) + backLine(text.slice(at.from, at.to)) + text.slice(at.to), start: at.from, end: at.from };
}
