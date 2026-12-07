// ROUTES ON THE WALL (Starky, 2026-12-06, handoff item 6B): a dotted ink line joins a note to the page that grew from
// it. It leaves each card at the side, level with the card's shelf dot, with a small solid ink dot on the edge, and it
// runs only through the gaps between cards, never over one. When no way through the gaps is found, nothing is drawn.
// Pure numbers and strings; ui/pages/wall-routes.js measures the cards and puts the drawing on the wall.
//
// How the way is found: the wall is cut into small squares (CELL px). A square is open unless it sits on a card or
// within CLEAR px of one. The cheapest walk through open squares wins, where each square costs 1, each turn costs
// TURN (so the line takes few corners), and a square close to a card costs NEAR more (so it keeps to the middle of a
// gap). Only the stretch of wall from a little above the higher card to a little below the lower one is searched.

export const CELL = 5;
export const CLEAR = 1; // gaps are 8-10px (Starky, 2026-12-07), so a square only needs to be off the card
export const TURN = 6;
export const NEAR = 2;
export const MARGIN = 60; // how far above and below the two cards the search may go
export const MOST_CELLS = 400000; // more than this (two cards thousands of px apart) and the route is left out
export const DOT = 3.5; // the end dots' radius (7px across)

const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

// The sides to try, best first: facing each other when one card is beside the other; both on the same side when
// one is under the other.
export function sidesFor(a, b) {
  const ac = (a.left + a.right) / 2;
  const bc = (b.left + b.right) / 2;
  const half = Math.min(a.right - a.left, b.right - b.left) / 2;
  if (Math.abs(ac - bc) < half) return [['right', 'right'], ['left', 'left'], ['right', 'left'], ['left', 'right']];
  return bc > ac ? [['right', 'left'], ['right', 'right'], ['left', 'left'], ['left', 'right']]
    : [['left', 'right'], ['left', 'left'], ['right', 'right'], ['right', 'left']];
}

// A small binary heap of [cost, state] for the walk.
function heap() {
  const items = [];
  const up = (i) => { while (i > 0) { const p = (i - 1) >> 1; if (items[p][0] <= items[i][0]) return; [items[p], items[i]] = [items[i], items[p]]; i = p; } };
  const down = (i) => {
    for (;;) {
      const l = 2 * i + 1; const r = l + 1; let m = i;
      if (l < items.length && items[l][0] < items[m][0]) m = l;
      if (r < items.length && items[r][0] < items[m][0]) m = r;
      if (m === i) return;
      [items[m], items[i]] = [items[i], items[m]]; i = m;
    }
  };
  return {
    get size() { return items.length; },
    push(item) { items.push(item); up(items.length - 1); },
    pop() { const top = items[0]; const last = items.pop(); if (items.length) { items[0] = last; down(0); } return top; },
  };
}

// The corners of a walk of squares (start, every turn, end), as square numbers.
export function cornersOf(cells) {
  if (cells.length < 3) return [...cells];
  const out = [cells[0]];
  for (let i = 1; i < cells.length - 1; i += 1) {
    if (cells[i] - cells[i - 1] !== cells[i + 1] - cells[i]) out.push(cells[i]); // a turn
  }
  out.push(cells[cells.length - 1]);
  return out;
}

// One end of a route: where it leaves a card (the side, level with the shelf dot) and the square just outside.
const edgeX = (rect, side) => (side === 'right' ? rect.right : rect.left);
const outX = (rect, side) => (side === 'right' ? rect.right + CLEAR + CELL / 2 : rect.left - CLEAR - CELL / 2);

// from, to: { rect: { left, top, right, bottom }, y: the shelf dot's height, side: 'left' | 'right' }.
// cards: every card's rect (these two included). size: { width, height } of the wall.
// Gives the points of the line, from the edge of one card to the edge of the other, or null when there is no way.
export function routeBetween(from, to, cards, size) {
  const width = Number(size?.width) || 0;
  const height = Number(size?.height) || 0;
  if (width <= 0 || height <= 0) return null;
  const sx = outX(from.rect, from.side);
  const ex = outX(to.rect, to.side);
  // The squares line up with the start, so the line leaves its card dead level with the dot.
  const ox = sx - CELL / 2 - Math.floor((sx - CELL / 2) / CELL) * CELL;
  const top = Math.max(0, Math.min(from.rect.top, to.rect.top) - MARGIN);
  const bottom = Math.min(height, Math.max(from.rect.bottom, to.rect.bottom) + MARGIN);
  const oy = from.y - CELL / 2 - Math.floor((from.y - CELL / 2 - top) / CELL) * CELL;
  const nx = Math.floor((width - ox) / CELL);
  const ny = Math.floor((bottom - oy) / CELL);
  if (nx <= 0 || ny <= 0 || nx * ny > MOST_CELLS) return null;
  const col = (x) => Math.floor((x - ox) / CELL);
  const row = (y) => Math.floor((y - oy) / CELL);
  const start = [col(sx), row(from.y)];
  const end = [col(ex), row(to.y)];
  if ([start, end].some(([c, r]) => c < 0 || r < 0 || c >= nx || r >= ny)) return null;

  const blocked = new Uint8Array(nx * ny); // 2 on or too close to a card, 1 near one (open, but costs more)
  for (const card of cards) {
    if (card.bottom < top - CELL || card.top > bottom + CELL) continue;
    for (const [pad, mark] of [[CLEAR + 6, 1], [CLEAR, 2]]) {
      const c0 = Math.max(0, col(card.left - pad)); const c1 = Math.min(nx - 1, col(card.right + pad));
      const r0 = Math.max(0, row(card.top - pad)); const r1 = Math.min(ny - 1, row(card.bottom + pad));
      for (let r = r0; r <= r1; r += 1) {
        const cy = oy + (r + 0.5) * CELL;
        if (cy <= card.top - pad || cy >= card.bottom + pad) continue;
        for (let c = c0; c <= c1; c += 1) {
          const cx = ox + (c + 0.5) * CELL;
          if (cx > card.left - pad && cx < card.right + pad) blocked[r * nx + c] = Math.max(blocked[r * nx + c], mark);
        }
      }
    }
  }
  const s = start[1] * nx + start[0];
  const e = end[1] * nx + end[0];
  if (blocked[s] === 2 || blocked[e] === 2) return null;

  // The walk: each state is a square and the way it was entered (0 right, 1 down, 2 left, 3 up).
  const best = new Float64Array(nx * ny * 4).fill(Infinity);
  const came = new Int32Array(nx * ny * 4).fill(-1);
  const queue = heap();
  const first = s * 4 + (from.side === 'right' ? 0 : 2);
  best[first] = 0;
  queue.push([0, first]);
  let found = -1;
  while (queue.size) {
    const [cost, state] = queue.pop();
    if (cost > best[state]) continue;
    const cell = state >> 2;
    const dir = state & 3;
    if (cell === e) { found = state; break; }
    const c = cell % nx;
    const r = (cell - c) / nx;
    for (let d = 0; d < 4; d += 1) {
      if (d === ((dir + 2) & 3)) continue; // never straight back
      const nc = c + DX[d]; const nr = r + DY[d];
      if (nc < 0 || nr < 0 || nc >= nx || nr >= ny) continue;
      const next = nr * nx + nc;
      if (blocked[next] === 2) continue;
      const step = cost + 1 + (d === dir ? 0 : TURN) + (blocked[next] === 1 ? NEAR : 0);
      const ns = next * 4 + d;
      if (step < best[ns]) { best[ns] = step; came[ns] = state; queue.push([step, ns]); }
    }
  }
  if (found < 0) return null;
  const cells = [];
  for (let st = found; st >= 0; st = came[st]) cells.push(st >> 2);
  cells.reverse();
  const points = cornersOf(cells).map((cell) => ({ x: ox + ((cell % nx) + 0.5) * CELL, y: oy + (Math.floor(cell / nx) + 0.5) * CELL }));
  // The last run is set level with the second card's dot (the squares line up with the first card's dot only).
  const endY = points[points.length - 1].y;
  for (let i = points.length - 1; i >= 0 && points[i].y === endY; i -= 1) points[i].y = to.y;
  return [{ x: edgeX(from.rect, from.side), y: from.y }, ...points, { x: edgeX(to.rect, to.side), y: to.y }];
}

// The best route between two cards: each pair of sides in turn until one has a way through. Null when none does.
export function routeFor(from, to, cards, size) {
  for (const [a, b] of sidesFor(from.rect, to.rect)) {
    const points = routeBetween({ ...from, side: a }, { ...to, side: b }, cards, size);
    if (points) return points;
  }
  return null;
}

const n = (v) => Math.round(v * 10) / 10;

// The drawing: one dotted path per route and a solid dot where it meets each card. Not tappable, not read aloud.
export function routesSvg(routes, size) {
  const shown = (routes ?? []).filter((r) => r && r.length > 1);
  if (!shown.length) return '';
  const w = n(Number(size?.width) || 0);
  const h = n(Number(size?.height) || 0);
  const paths = shown.map((pts) => `<path d="M${pts.map((p) => `${n(p.x)} ${n(p.y)}`).join('L')}"/>`).join('');
  const dots = shown.flatMap((pts) => [pts[0], pts[pts.length - 1]]).map((p) => `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${DOT}"/>`).join('');
  return `<svg class="wall-routes" aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`
    + `<g class="route-lines">${paths}</g><g class="route-ends">${dots}</g></svg>`;
}
