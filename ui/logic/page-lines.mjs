// A PAGE, WRITTEN AS IT LOOKS (Starky, 2026-12-12: "why is heading hashtags and bullet and check box text based, and
// those list ones don't repeat when you go to the next line?"). While he writes a page, a heading shows big, a bullet
// shows a dot and a checkbox a ring he can tick, with no # or - [ ] in sight; bold and italic show bold and italic.
// The file stays plain markdown: each line keeps its mark (data-mark) and is written back with it, so nothing he did
// not touch changes. Return carries a bullet or a checkbox on to the next line, and leaves the list on an empty one.
// Pure strings; ui/components/page-words.js wires them to the page.
import { escapeHtml as esc } from './markdown.mjs';
import { applyTool } from './write-tools.mjs';

const HEAD = /^(#{1,3})\s+/;
const BOX = /^\s*[-*]\s+\[([ xX])\]\s?/;
const DOT = /^\s*[-*•]\s+/; // "•" too: what other apps put on the clipboard
const NUM = /^(\s*)(\d+)([.)])\s+/;
const LISTY = new Set(['bullet', 'todo', 'done']);

// One line of markdown: its kind (h1-h3, bullet, todo, done or p), its mark as written, and the words after it.
export function lineOf(raw) {
  const line = String(raw ?? '');
  const head = HEAD.exec(line);
  const box = BOX.exec(line);
  const dot = DOT.exec(line);
  const mark = head?.[0] ?? box?.[0] ?? dot?.[0] ?? '';
  let kind = 'p';
  if (head) kind = `h${head[1].length}`;
  else if (box) kind = box[1] === ' ' ? 'todo' : 'done';
  else if (dot) kind = 'bullet';
  return { kind, mark, words: line.slice(mark.length) };
}

// Bold and italic inside a line, shown as they look. Everything else (links too) stays as written.
export function wordsHtml(words) {
  return esc(words)
    .replace(/\*\*\*([^*]+)\*\*\*/g, '<b><i>$1</i></b>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*(?![*\w])/g, '$1<i>$2</i>')
    .replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?]|$)/g, '$1<i>$2</i>');
}

// One line as the page shows it. An indented mark (a list inside a list) sits further in.
export function lineHtml(raw) {
  const { kind, mark, words } = lineOf(raw);
  const deep = /^\s/.test(mark) ? ' data-deep=""' : '';
  return `<div class="ln" data-kind="${kind}" data-mark="${esc(mark)}"${deep}>${wordsHtml(words) || '<br>'}</div>`;
}

// The whole page's words, one line each (an empty page still has one line to type on).
export const editorHtml = (text) => String(text ?? '').replace(/\r\n?/g, '\n').split('\n').map(lineHtml).join('');

// The words of a line back as markdown, from its runs of text ({ text, b, i }). Spaces at the edge of a bold run go
// outside its stars, so "**fog **" is never written.
export function runsText(runs) {
  const joined = [];
  for (const r of Array.isArray(runs) ? runs : []) {
    const text = String(r?.text ?? '');
    if (!text) continue;
    const last = joined[joined.length - 1];
    if (last && last.b === !!r.b && last.i === !!r.i) last.text += text;
    else joined.push({ text, b: !!r.b, i: !!r.i });
  }
  return joined.map(({ text, b, i }) => {
    const stars = (b ? '**' : '') + (i ? '*' : '');
    const [, lead, core, tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    if (!stars || !core) return text;
    return `${lead}${stars}${core}${[...stars].reverse().join('')}${tail}`;
  }).join('');
}

// Shortcuts typed at the start of a plain line: "[] " or "[ ] " makes a checkbox (# and - work by themselves).
export const withShortcut = (md) => String(md ?? '').replace(/^(\s*)\[ ?\]\s/, '$1- [ ] ');

// The mark a new line under this one starts with: the same bullet, an empty box under a box (ticked or not).
const nextMark = (kind, mark) => (kind === 'done' ? mark.replace(/\[[xX]\]/, '[ ]') : mark);

// Return pressed in a line, split into head (with its mark) and tail (the words after the caret). Gives the lines
// that take its place and where the caret goes: [line, letters shown before it]. plain: Shift-Return, a new plain line.
export function enterLines(head, tail, plain = false) {
  const h = String(head ?? '');
  const t = String(tail ?? '');
  const { kind, mark, words } = lineOf(h);
  if (plain) return { lines: [h, t], caret: [1, 0] };
  const listy = LISTY.has(kind);
  // An empty item: Return leaves the list, as in any notes app.
  if (listy && !words.trim() && !t.trim()) return { lines: [''], caret: [0, 0] };
  // The caret before an item's first letter: it moves down one and he types on a new one where it was.
  if (listy && !words && t) return { lines: [nextMark(kind, mark), `${mark}${t}`], caret: [0, 0] };
  if (listy) return { lines: [h, `${nextMark(kind, mark)}${t}`], caret: [1, 0] };
  // Before a heading's first letter: a plain line opens above it and the heading keeps the caret.
  if (kind !== 'p' && !words && t) return { lines: ['', `${mark}${t}`], caret: [1, 0] };
  const num = kind === 'p' ? NUM.exec(words) : null;
  if (num && words === num[0] && !t.trim()) return { lines: [''], caret: [0, 0] };
  if (num) {
    const more = `${num[1]}${Number(num[2]) + 1}${num[3]} `;
    return { lines: [h, `${more}${t}`], caret: [1, more.length] };
  }
  return { lines: [h, t], caret: [1, 0] };
}

// Backspace before a line's first letter: a heading, bullet or box goes back to a plain line first (its words stay).
// null: an ordinary Backspace (a plain line joins the one above).
export function backLine(md) {
  const { kind, words } = lineOf(md);
  return kind === 'p' ? null : words;
}

// Heading, Bullet or Checkbox pressed with these lines picked: the lines with the mark on, or off when all have it.
export function toolLines(tool, lines) {
  const text = (Array.isArray(lines) ? lines : []).map((l) => String(l ?? '')).join('\n');
  return applyTool(tool, text, 0, text.length).value.split('\n');
}

// A tick pressed: a box ticked or unticked, the rest of the line as it was. Other lines stay.
export function tickLine(md) {
  const line = String(md ?? '');
  const { kind, mark, words } = lineOf(line);
  if (kind === 'todo') return `${mark.replace('[ ]', '[x]')}${words}`;
  if (kind === 'done') return `${mark.replace(/\[[xX]\]/, '[ ]')}${words}`;
  return line;
}

// Pasted words in a line, between head (with its mark) and tail: the lines they make, and the caret after them.
export function pasteLines(head, pasted, tail) {
  const parts = String(pasted ?? '').replace(/\r\n?/g, '\n').split('\n');
  const lines = parts.map((p, i) => (i === 0 ? `${String(head ?? '')}${p}` : p));
  const lastLine = lines.length - 1;
  const { words } = lineOf(lines[lastLine]);
  lines[lastLine] += String(tail ?? '');
  return { lines, caret: [lastLine, shownLength(words)] };
}

// How many letters a line's words show (bold and italic stars are not shown).
export function shownLength(words) {
  const shown = wordsHtml(words).replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39);/g, '_');
  return shown.length;
}
