// THE RINGS (Starky, 2026-12-05: "perfect, ship it"; they replace the dot field). One ring per shelf, always every
// shelf, in his fixed order, then any shelf he or Mother added (in the own-shelf grey). A ring is outlined in its
// shelf's colour and filled flat from the bottom to a set level: the WAVE, low at the ends and fullest in the middle
// (Starky, 2026-12-07: with so many shelves a ring filled by its share never filled much, so the fills are for the
// look now, not the counts). Rings touch but never overlap. Under them on the Mac the
// shelf list, and at the bottom a halftone in the colours of the shelves in use. No total number anywhere.
// Pure data and strings; ui/pages/wall.js puts them on the page.
import { escapeHtml as esc } from './markdown.mjs';
import { ALL_SHELVES } from './sort.mjs';
import { onWall } from './scrap-format.mjs';
import { dotColor, INK } from './dots.mjs';

const n = (v) => Number(v.toFixed(2));
const shelfOf = (scrap) => scrap.shelf || 'Ideas';

// Every shelf to show: his seven in order, then any other shelf a scrap sits on (loose or moved on), A to Z.
export function shelvesShown(scraps) {
  const added = new Set();
  for (const s of scraps ?? []) if (!ALL_SHELVES.includes(shelfOf(s))) added.add(shelfOf(s));
  return [...ALL_SHELVES, ...[...added].sort((a, b) => a.localeCompare(b))];
}

// The set fills, ring by ring in his order (an added shelf starts the wave again). On the Mac's 2-3-2 cluster the
// middle row is the fullest.
export const WAVE = [0.3, 0.45, 0.6, 0.75, 0.6, 0.45, 0.3];

// [{ shelf, count, fill, color }] for every shelf shown. count: its loose notes. fill: its set level (0 to 1).
export function ringsOf(scraps) {
  const loose = (scraps ?? []).filter((s) => onWall(s) && s.kind !== 'project'); // a project card is not on a shelf
  return shelvesShown(scraps).map((shelf, i) => {
    const count = loose.filter((s) => shelfOf(s) === shelf).length;
    return { shelf, count, fill: WAVE[i % WAVE.length], color: dotColor(shelf) };
  });
}

// The ring's line: about 4.5% of its width, never under 3px.
export const lineOf = (s) => n(Math.max(3, s * 0.045));

// The flat fill from the bottom up to share of the height: a slice of the circle under a level line.
export function fillPath(s, share) {
  const f = Math.max(0, Math.min(1, Number(share) || 0));
  const r = s / 2;
  if (f <= 0) return '';
  if (f >= 1) return `<circle cx="${n(r)}" cy="${n(r)}" r="${n(r)}"/>`;
  const y = s * (1 - f);
  const w = Math.sqrt(r * r - (y - r) * (y - r));
  return `<path d="M${n(r - w)} ${n(y)}A${n(r)} ${n(r)} 0 ${f > 0.5 ? 1 : 0} 0 ${n(r + w)} ${n(y)}Z"/>`;
}

// One ring of size s. Decoration: the button or row around it says the same in words.
export function ringFillSvg(s, color = INK, share = 0) {
  const line = lineOf(s);
  return `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><g fill="${color}">${fillPath(s, share)}</g>`
    + `<circle cx="${n(s / 2)}" cy="${n(s / 2)}" r="${n(s / 2 - line / 2)}" fill="none" stroke="${color}" stroke-width="${line}"/></svg>`;
}

// What a ring button says: "Lists and errands, 3 of 4 loose".
export const ringWords = (ring, total) => `${ring.shelf.replace(/\s*&\s*/g, ' and ')}, ${ring.count} of ${total} loose`;

// THE MAC'S CLUSTER: rows of 2, 3, 2, 3 ... centred, each row as close under the last as it can sit without two
// rings coming nearer than size + gap. { width, height, at: [{ x, y }] }, x and y the top left of each ring.
export const MAC_RING = 98;
export const MAC_GAP = 6;
export function clusterOf(count, size = MAC_RING, gap = MAC_GAP) {
  const step = size + gap;
  const rows = [];
  for (let left = Math.max(0, count), i = 0; left > 0; i += 1) {
    const take = Math.min(left, i % 2 ? 3 : 2);
    rows.push(take);
    left -= take;
  }
  const width = rows.length ? Math.max(...rows) * step - gap : 0;
  const at = [];
  let prev = [];
  let y = 0;
  rows.forEach((take, r) => {
    const xs = Array.from({ length: take }, (_, i) => width / 2 + (i - (take - 1) / 2) * step - size / 2);
    if (r > 0) {
      let drop = 0;
      for (const a of xs) for (const b of prev) {
        const dx = Math.abs(a - b);
        if (dx < step) drop = Math.max(drop, Math.sqrt(step * step - dx * dx));
      }
      y += drop;
    }
    for (const x of xs) at.push({ x: n(x), y: n(y) });
    prev = xs;
  });
  return { width: n(width), height: n(rows.length ? y + size : 0), at };
}

// THE PHONE'S ROW: one row across the top, 46px rings evenly spaced; past seven they shrink (to 36px at the least),
// then wrap into more rows. { size, perRow }. room: the row's width.
export const PHONE_RING = 46;
export const PHONE_MIN = 36;
export function phoneRowOf(count, room = 350) {
  const c = Math.max(1, Math.floor(Number(count) || 0));
  for (let rows = 1; ; rows += 1) {
    const perRow = Math.ceil(c / rows);
    const size = Math.min(PHONE_RING, Math.floor((room - (perRow - 1) * 4) / perRow));
    if (size >= PHONE_MIN || perRow === 1) return { size: Math.max(size, 1), perRow };
  }
}

const ringButton = (ring, total, s, style = '', on = '') => `<button type="button" class="ring-pick" data-filter="${esc(ring.shelf)}" `
  + `aria-pressed="${ring.shelf === on}" aria-label="${esc(ringWords(ring, total))}"${style ? ` style="${style}"` : ''}>${ringFillSvg(s, ring.color, ring.fill)}</button>`;

// The rings, as buttons that show one shelf (on: the shelf shown now). phone: the row; otherwise the Mac's cluster.
export function ringsHtml(scraps, { phone = false, on = '' } = {}) {
  const rings = ringsOf(scraps);
  const total = rings.reduce((sum, r) => sum + r.count, 0);
  if (phone) {
    const { size, perRow } = phoneRowOf(rings.length);
    return `<div class="rings phone-rings" style="--per-row:${perRow};--ring:${size}px">${rings.map((r) => ringButton(r, total, size, '', on)).join('')}</div>`;
  }
  const { width, height, at } = clusterOf(rings.length);
  const buttons = rings.map((r, i) => ringButton(r, total, MAC_RING, `left:${at[i].x}px;top:${at[i].y}px`, on)).join('');
  return `<div class="rings mac-rings" style="width:${width}px;height:${height}px">${buttons}</div>`;
}

const two = (count) => String(Math.min(count, 99)).padStart(2, '0');

// The Mac's shelf list under the rings: every shelf, a small ring with the same fill, the name, "03" in small mono.
// An empty shelf is in grey words. Each row is a button that shows only that shelf, the one shown on a chartreuse block.
export function shelfRowsHtml(scraps, { on = '' } = {}) {
  const rings = ringsOf(scraps);
  const total = rings.reduce((sum, r) => sum + r.count, 0);
  const row = (r) => `<li><button type="button" class="shelf-pick${r.count ? '' : ' empty'}" data-filter="${esc(r.shelf)}" aria-pressed="${r.shelf === on}" `
    + `aria-label="${esc(ringWords(r, total))}">${ringFillSvg(16, r.color, r.fill)}<span>${esc(r.shelf)}</span><span class="fig">${two(r.count)}</span></button></li>`;
  return `<ul class="shelf-list">${rings.map(row).join('')}</ul>`;
}

// THE HALFTONE: the colours of the shelves in use, bottom to top (the last shelf in his order at the bottom), as a
// CSS gradient for the dots to show. '' when nothing is loose: then there is no halftone at all.
export function halftoneOf(scraps) {
  const used = ringsOf(scraps).filter((r) => r.count).map((r) => r.color);
  const colors = [...new Set(used)].reverse();
  if (!colors.length) return '';
  return `linear-gradient(to top,${(colors.length === 1 ? [colors[0], colors[0]] : colors).join(',')})`;
}

export function halftoneHtml(scraps) {
  const paint = halftoneOf(scraps);
  return paint ? `<div class="halftone" aria-hidden="true" style="background:${paint}"></div>` : '';
}
