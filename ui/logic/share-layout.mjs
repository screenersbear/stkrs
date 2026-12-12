// LAYING OUT A SHARED NOTE for the card and the PDF: its words as blocks (a heading, a line, an item to tick, a point,
// a gap), each block as lines that fit a width, and the lines shared out onto pages. Pure: measure(text) -> width is
// handed in, so the browser's canvas measures and the tests use a simple stand-in.
import { isMoreOfItem } from './words.mjs';

const ITEM = /^\s*[-*]\s+\[( |x|X)\]\s?(.*)$/;
const BULLET = /^\s*[-*]\s+(.*)$/;
const NUMBERED = /^\s*(\d+[.)])\s+(.*)$/;
const HEAD = /^#{1,3}\s+(.*)$/;

// A line's markdown marks taken off: **bold**, *italic*, _italic_, and a [link](https://...) keeps only its words.
export const plainInline = (text) => String(text ?? '')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
  .replace(/\*\*([^*]+)\*\*/g, '$1')
  .replace(/(^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*(?![*\w])/g, '$1$2')
  .replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?]|$)/g, '$1$2');

// The words as blocks: { type: 'heading' | 'line' | 'item' | 'point' | 'gap', text, done?, mark? }. A line under an
// item that belongs to it joins the item. Never two gaps together, and none at either end.
export function blocksOf(words) {
  const out = [];
  const push = (block) => {
    if (block.type === 'gap' && (!out.length || out[out.length - 1].type === 'gap')) return;
    out.push(block);
  };
  for (const raw of String(words ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const last = out[out.length - 1];
    if (last?.type === 'item' && isMoreOfItem(raw)) { last.text += `\n${plainInline(raw.trim())}`; continue; }
    if (!raw.trim()) { push({ type: 'gap', text: '' }); continue; }
    const item = ITEM.exec(raw);
    if (item) { push({ type: 'item', text: plainInline(item[2].trim()), done: item[1] !== ' ' }); continue; }
    const head = HEAD.exec(raw);
    if (head) { push({ type: 'heading', text: plainInline(head[1].trim()) }); continue; }
    const numbered = NUMBERED.exec(raw);
    if (numbered) { push({ type: 'point', text: plainInline(numbered[2].trim()), mark: numbered[1] }); continue; }
    const bullet = BULLET.exec(raw);
    if (bullet) { push({ type: 'point', text: plainInline(bullet[1].trim()) }); continue; }
    push({ type: 'line', text: plainInline(raw.trim()) });
  }
  while (out[out.length - 1]?.type === 'gap') out.pop();
  return out;
}

// One word too wide for the line, cut into pieces that fit (at least one letter each).
function cutWord(word, width, measure) {
  const pieces = [];
  let piece = '';
  for (const letter of Array.from(word)) {
    if (piece && measure(piece + letter) > width) { pieces.push(piece); piece = letter; } else piece += letter;
  }
  pieces.push(piece); // a word always has a letter, so the last piece is never empty
  return pieces;
}

// The text as lines no wider than width. A new line in the text starts a new line; an empty one stays empty.
export function wrapLines(text, width, measure) {
  const lines = [];
  for (const part of String(text ?? '').split('\n')) {
    let line = '';
    for (const word of part.split(/\s+/).filter(Boolean)) {
      const tryLine = line ? `${line} ${word}` : word;
      if (measure(tryLine) <= width) { line = tryLine; continue; }
      if (line) lines.push(line);
      if (measure(word) <= width) { line = word; continue; }
      const pieces = cutWord(word, width, measure);
      lines.push(...pieces.slice(0, -1));
      line = pieces[pieces.length - 1];
    }
    lines.push(line);
  }
  return lines;
}

// At most `most` lines; when some are left out the last one ends with "…" and still fits the width.
export function fitLines(lines, most, width, measure) {
  if (lines.length <= most) return lines;
  if (most <= 0) return [];
  const kept = lines.slice(0, most);
  let last = kept[most - 1].trimEnd();
  while (last && measure(`${last}…`) > width) last = last.slice(0, -1).trimEnd();
  kept[most - 1] = `${last}…`;
  return kept;
}

// Rows ({ height, ... }) shared out onto pages `room` tall (the first one `first` tall, when its top holds more): as
// many as fit on each, in order. A row taller than a whole page gets a page of its own. A gap row never starts a page.
export function paginate(rows, room, first = room) {
  const pages = [];
  let page = [];
  let used = 0;
  for (const row of rows) {
    if (!page.length && row.gap) continue;
    if (page.length && used + row.height > (pages.length ? room : first)) { pages.push(page); page = []; used = 0; if (row.gap) continue; }
    page.push(row);
    used += row.height;
  }
  if (page.length) pages.push(page);
  return pages.length ? pages : [[]];
}

// The lines of one block as rows that stay together on a page or a card (an item never starts on one card and ends on
// the next), unless there are more than `most` of them: then each line is its own row, so a long paragraph can still
// run on. Each row is { height, draw(ctx, x, y) }.
export function keepTogether(rows, most = 6) {
  if (rows.length < 2 || rows.length > most) return rows;
  return [{ height: rows.reduce((sum, r) => sum + r.height, 0), draw: (ctx, x, y) => {
    let at = y;
    for (const r of rows) { r.draw(ctx, x, at); at += r.height; }
  } }];
}

// A photo's size to draw it inside a box (never bigger than it is wide or tall in the box), keeping its shape.
export function fitInside(width, height, boxWidth, boxHeight) {
  if (!(width > 0 && height > 0 && boxWidth > 0 && boxHeight > 0)) return { width: 0, height: 0 };
  const scale = Math.min(boxWidth / width, boxHeight / height);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
