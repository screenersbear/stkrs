// ROUTES (Dots): where the archived notes went, by what they became (Starky, 2026-12-07: Archive is the one way to
// close; the notes checked off with the old Done button are here too). Each shelf's archived dots sit in a row at the
// left; one 1px line runs from the end of the row to each ring on the right that its notes went to (Starky,
// 2026-12-06: a line for every note was a tangle), with the count in the ring and its name over it, clear of the lines
// coming in from below.
// Then "12 archived since 1 November" and the latest few as rows. Pure: the map's numbers, then its HTML.
import { escapeHtml as esc } from './markdown.mjs';
import { rowName } from './words.mjs';
import { dayWords } from './day.mjs';
import { BECAME, closedAt, isClosed, labelOf } from './became.mjs';
import { ALL_SHELVES } from './sort.mjs';
import { dotColor, dotShapes, dotSvg, INK, ringSvg, cutOf } from './dots.mjs';

export const MAP_W = 350;
export const ROW = 70;
export const END_X = 310;
export const END_R = 17; // room for a count of four figures
export const GAP = 6; // between the last dot and its line
const DOT = 22;
const STEP = 20;
const TOP = 40;
const MOST = 11; // dots in one row, the latest ones; the rest are counted in words

const short = (what) => labelOf(what).replace(/^(A|An) /, '').replace(/^./, (c) => c.toUpperCase());
// Where a note went: everything it became (a video and a post count in both), or simply put away.
// Its row: its shelf, or for a project one of their own (2026-12-24: every project sat under Ideas).
export const PROJECTS = 'Projects';
const rowOf = (scrap) => (scrap.kind === 'project' ? PROJECTS : scrap.shelf || 'Ideas');
const rowColor = (row) => (row === PROJECTS ? INK : dotColor(row));
export const endsOf = (scrap) => (scrap.became?.length ? scrap.became : ['done']);
const endLabel = (end) => (end === 'done' ? 'Archived' : short(end));

// The map's numbers: { height, rows: [{ shelf, y, more, ends, dots: [{ id, x, color, cut }] }], ends: [{ end, label, y, count }] }.
export function routeMap(scraps) {
  const moved = scraps.filter(isClosed).sort((a, b) => closedAt(a).localeCompare(closedAt(b)));
  const shelfRank = (s) => (s === PROJECTS ? -1 : ALL_SHELVES.includes(s) ? ALL_SHELVES.indexOf(s) : ALL_SHELVES.length);
  const shelves = [...new Set(moved.map(rowOf))].sort((a, b) => shelfRank(a) - shelfRank(b) || a.localeCompare(b));
  const endRank = (e) => (e === 'done' ? BECAME.length + 1 : BECAME.findIndex((b) => b.id === e) + 1 || BECAME.length);
  const endNames = [...new Set(moved.flatMap(endsOf))].sort((a, b) => endRank(a) - endRank(b) || a.localeCompare(b));
  const rows = shelves.map((shelf, i) => {
    const mine = moved.filter((s) => rowOf(s) === shelf);
    return { shelf, y: TOP + i * ROW, more: Math.max(0, mine.length - MOST), ends: [...new Set(mine.flatMap(endsOf))], // a line to each, the ones past the row too
      dots: mine.slice(-MOST).map((s, j) => ({ id: s.id, x: DOT / 2 + j * STEP, color: rowColor(shelf), cut: cutOf(s.kind) })) };
  });
  const ends = endNames.map((end, i) => ({ end, label: endLabel(end), y: TOP + i * ROW, count: moved.filter((s) => endsOf(s).includes(end)).length }));
  const height = TOP + (Math.max(rows.length, ends.length) - 1) * ROW + 40;
  return { height: moved.length ? height : 0, rows, ends };
}

export function routeSvg(map) {
  if (!map.rows.length) return '';
  const endY = Object.fromEntries(map.ends.map((e) => [e.end, e.y]));
  const lines = map.rows.flatMap((r) => {
    const from = r.dots[r.dots.length - 1].x + DOT / 2 + GAP;
    return r.ends.map((end) => `<line x1="${from}" y1="${r.y}" x2="${END_X}" y2="${endY[end]}"/>`);
  }).join('');
  const dots = map.rows.flatMap((r) => r.dots.map((d) => `<g class="fd" data-id="${esc(d.id)}">${dotShapes(d, DOT, d.x - DOT / 2, r.y - DOT / 2)}</g>`)).join('');
  const rings = map.ends.map((e) => `<circle class="end" cx="${END_X}" cy="${e.y}" r="${END_R}"/><text class="count" x="${END_X}" y="${e.y + 4}">${e.count}</text><text class="end-name" x="${END_X}" y="${e.y - END_R - 8}">${esc(e.label)}</text>`).join('');
  const names = map.rows.map((r) => `<text class="shelf-name" x="0" y="${r.y - 20}">${esc(r.shelf.toUpperCase())}${r.more ? ` +${r.more}` : ''}</text>`).join('');
  return `<svg class="route-map" viewBox="0 0 ${MAP_W} ${map.height}" width="${MAP_W}" height="${map.height}" aria-hidden="true"><g class="lines">${lines}</g>${dots}${rings}${names}</svg>`;
}

export function routesHtml(scraps, now = Date.now()) {
  const moved = (scraps ?? []).filter(isClosed).sort((a, b) => closedAt(b).localeCompare(closedAt(a)));
  if (!moved.length) return '<p class="wall-empty">Nothing archived yet. Open a note, press Archive and say what it became. Its route shows up here.</p>';
  const first = closedAt(moved[moved.length - 1]);
  const went = (s) => endsOf(s).map(endLabel).join(', ').toLowerCase();
  const row = (s) => `<button type="button" class="row route-row" data-id="${esc(s.id)}" aria-label="${esc(`${rowName(s) || 'Empty note'}, ${went(s)}`)}">${dotSvg({ color: rowColor(rowOf(s)), cut: cutOf(s.kind) }, 18)}<span class="link"></span>${ringSvg(18)}<span class="t">${esc(rowName(s) || 'Empty note')}</span><span class="m">${esc(went(s))}</span></button>`;
  return `<div class="route-wrap">${routeSvg(routeMap(scraps))}</div>
    <p class="route-sum"><b>${moved.length} archived</b> since ${esc(dayWords(first, { month: 'long', now }))}</p>
    <h3 class="sh">Latest</h3>${moved.slice(0, 8).map(row).join('')}`;
}
