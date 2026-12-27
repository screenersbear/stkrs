// THE PLAIN WRITING TOOLS ON A PAGE (Starky, 2026-12-03: "plain writing tools only"): Heading, Bullet, Checkbox,
// Bold, Italic. Each one only types ordinary markdown into the words, so the file stays plain and reads the same in
// any notes app. The line tools turn the lines the cursor touches on or off; Bold and Italic wrap what is chosen (or
// put the marks round the cursor, ready to type in). Pure: value, start and end in, the same out.
// A regular note and points have Bullet alone (Starky, 2026-12-27: "bullet point should be there for regular notes").

export const TOOLS = Object.freeze([
  { id: 'heading', name: 'Heading' },
  { id: 'bullet', name: 'Bullet' },
  { id: 'checkbox', name: 'Checkbox' },
  { id: 'bold', name: 'Bold' },
  { id: 'italic', name: 'Italic' },
]);
export const NOTE_TOOLS = Object.freeze(TOOLS.filter((t) => t.id === 'bullet'));

// The keys for the line tools, as in Apple Notes (2026-12-24): Command (Control on the PC), Shift and H, 7 or L. '' for
// any other key.
const KEYS = { KeyH: 'heading', Digit7: 'bullet', KeyL: 'checkbox' };
export function toolKey({ code = '', metaKey = false, ctrlKey = false, shiftKey = false, altKey = false } = {}) {
  return (metaKey || ctrlKey) && shiftKey && !altKey ? KEYS[code] ?? '' : '';
}

const LINE = {
  heading: { mark: '## ', has: /^#{1,3}\s+/ },
  bullet: { mark: '- ', has: /^[-*•]\s+(?!\[[ xX]\])/ },
  checkbox: { mark: '- [ ] ', has: /^[-*]\s+\[[ xX]\]\s?/ },
};
const ANY_MARK = /^(#{1,3}\s+|[-*]\s+\[[ xX]\]\s?|[-*•]\s+)/;
const WRAP = { bold: '**', italic: '*' };

// The lines from start to end: on when any of them lacks the mark, off when all have it. Another line mark is swapped.
function lineTool(tool, value, start, end) {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  const stop = value.indexOf('\n', end > start && value[end - 1] === '\n' ? end - 1 : end);
  const to = stop < 0 ? value.length : stop;
  const lines = value.slice(from, to).split('\n');
  const { mark, has } = LINE[tool];
  const off = lines.every((l) => has.test(l));
  const next = lines.map((l) => (off ? l.replace(has, '') : `${mark}${l.replace(ANY_MARK, '')}`));
  const text = next.join('\n');
  // A choice from the start of a line keeps the new mark inside it; a cursor goes after the mark.
  const first = start === from && end > start ? from : Math.max(from, start + next[0].length - lines[0].length);
  return { value: value.slice(0, from) + text + value.slice(to), start: first, end: Math.max(first, end + text.length - (to - from)) };
}

// Wraps the choice in ** or *, or takes the marks off when it already has them just outside or inside.
function wrapTool(tool, value, start, end) {
  const m = WRAP[tool];
  const chosen = value.slice(start, end);
  // Italic's one star is not half of a bold's two.
  const lone = tool !== 'italic' || (value[start - 2] !== '*' && value[end + 1] !== '*');
  const outside = start >= m.length && value.slice(start - m.length, start) === m && value.slice(end, end + m.length) === m && lone;
  if (outside) return { value: value.slice(0, start - m.length) + chosen + value.slice(end + m.length), start: start - m.length, end: end - m.length };
  if (chosen.length > 2 * m.length && chosen.startsWith(m) && chosen.endsWith(m)) {
    const inner = chosen.slice(m.length, -m.length);
    return { value: value.slice(0, start) + inner + value.slice(end), start, end: start + inner.length };
  }
  return { value: value.slice(0, start) + m + chosen + m + value.slice(end), start: start + m.length, end: end + m.length };
}

export function applyTool(tool, value, start, end) {
  const text = String(value ?? '');
  const a = Math.max(0, Math.min(text.length, Math.floor(Number(start) || 0)));
  const b = Math.max(a, Math.min(text.length, Math.floor(Number(end) || 0)));
  if (LINE[tool]) return lineTool(tool, text, a, b);
  if (WRAP[tool]) return wrapTool(tool, text, a, b);
  return { value: text, start: a, end: b };
}
