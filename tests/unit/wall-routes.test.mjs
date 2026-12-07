import { describe, it, expect } from 'vitest';
import { CELL, CLEAR, DOT, MOST_CELLS, cornersOf, routeBetween, routeFor, routesSvg, sidesFor } from '../../ui/logic/wall-routes.mjs';

// Two columns of 150px cards with a 22px gap, 20px from each side, like the phone.
const card = (col, top, height = 120) => ({ left: 20 + col * 172, right: 170 + col * 172, top, bottom: top + height });
const SIZE = { width: 362, height: 1000 };
const end = (rect, side) => ({ rect, side, y: rect.top + 20 });

// True when no point of the line (sampled every px) is on or within a px of a card, the two end edges aside.
function clearOf(points, cards) {
  for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1], points[i]];
    const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    for (let s = 0; s <= steps; s += 1) {
      const x = a.x + ((b.x - a.x) * s) / (steps || 1);
      const y = a.y + ((b.y - a.y) * s) / (steps || 1);
      if (cards.some((c) => x > c.left + 0.5 && x < c.right - 0.5 && y > c.top + 0.5 && y < c.bottom - 0.5)) return false;
    }
  }
  return true;
}
const orthogonal = (points) => points.every((p, i) => i === 0 || p.x === points[i - 1].x || p.y === points[i - 1].y);

describe('sidesFor', () => {
  it('side by side: the sides that face each other first', () => {
    expect(sidesFor(card(0, 0), card(1, 0))[0]).toEqual(['right', 'left']);
    expect(sidesFor(card(1, 0), card(0, 0))[0]).toEqual(['left', 'right']);
  });
  it('one under the other: both on the same side first', () => {
    expect(sidesFor(card(0, 0), card(0, 300))[0]).toEqual(['right', 'right']);
  });
  it('always offers all four pairs', () => {
    for (const [a, b] of [[card(0, 0), card(1, 0)], [card(1, 0), card(0, 0)], [card(0, 0), card(0, 300)]]) {
      expect(new Set(sidesFor(a, b).map((p) => p.join()))).toEqual(new Set(['right,left', 'right,right', 'left,left', 'left,right']));
    }
  });
});

describe('cornersOf', () => {
  it('keeps the ends and the turns', () => expect(cornersOf([1, 2, 3, 13, 23, 24])).toEqual([1, 3, 23, 24]));
  it('a straight walk is its two ends', () => expect(cornersOf([5, 6, 7, 8])).toEqual([5, 8]));
  it('two squares or one or none stay as they are', () => {
    expect(cornersOf([4, 5])).toEqual([4, 5]);
    expect(cornersOf([4])).toEqual([4]);
    expect(cornersOf([])).toEqual([]);
  });
});

describe('routeBetween', () => {
  it('side by side: straight across the gap, level with the dots, edge to edge', () => {
    const [a, b] = [card(0, 0), card(1, 0)];
    const pts = routeBetween(end(a, 'right'), end(b, 'left'), [a, b], SIZE);
    expect(pts[0]).toEqual({ x: a.right, y: 20 });
    expect(pts[pts.length - 1]).toEqual({ x: b.left, y: 20 });
    expect(pts.every((p) => p.y === 20)).toBe(true);
    expect(clearOf(pts, [a, b])).toBe(true);
  });
  it('side by side at different heights: down the gap between them', () => {
    const [a, b] = [card(0, 0), card(1, 200)];
    const pts = routeBetween(end(a, 'right'), end(b, 'left'), [a, b], SIZE);
    expect(pts[pts.length - 1]).toEqual({ x: b.left, y: 220 });
    expect(orthogonal(pts)).toBe(true);
    expect(clearOf(pts, [a, b])).toBe(true);
    expect(pts.slice(1, -1).every((p) => p.x > a.right && p.x < b.left)).toBe(true);
  });
  it('one under the other in the same column, with a card between: around it, never over it', () => {
    const [a, mid, b] = [card(0, 0), card(0, 142), card(0, 284)];
    const pts = routeBetween(end(a, 'right'), end(b, 'right'), [a, mid, b], SIZE);
    expect(pts).not.toBeNull();
    expect(orthogonal(pts)).toBe(true);
    expect(clearOf(pts, [a, mid, b])).toBe(true);
  });
  it('far apart in the other column, past a stack of cards: still through the gaps', () => {
    const cards = [card(0, 0), card(1, 0), card(1, 142), card(1, 284), card(0, 142), card(0, 284), card(1, 426)];
    const pts = routeBetween(end(cards[0], 'right'), end(cards[6], 'left'), cards, SIZE);
    expect(pts).not.toBeNull();
    expect(clearOf(pts, cards)).toBe(true);
  });
  // Starky, 2026-12-07: the gaps went down to 8px on the phone and 10px on the Mac, and the lines still find a way.
  for (const gap of [8, 10]) {
    it(`finds a way through gaps only ${gap}px wide, across a column and around a card`, () => {
      const tight = (col, top) => ({ left: 20 + col * (150 + gap), right: 170 + col * (150 + gap), top, bottom: top + 120 });
      const cards = [tight(0, 0), tight(1, 0), tight(1, 120 + gap), tight(0, 120 + gap), tight(0, 240 + 2 * gap), tight(1, 240 + 2 * gap)];
      const across = routeBetween(end(cards[0], 'right'), end(cards[5], 'left'), cards, SIZE);
      expect(across).not.toBeNull();
      expect(clearOf(across, cards)).toBe(true);
      const down = routeBetween(end(cards[0], 'right'), end(cards[4], 'right'), cards, SIZE);
      expect(down).not.toBeNull();
      expect(clearOf(down, cards)).toBe(true);
    });
  }
  it('cards well above and below the two are left out of the search', () => {
    const [above, a, b, below] = [card(0, 0, 60), card(0, 400), card(1, 400), card(1, 900, 60)];
    const pts = routeBetween(end(a, 'right'), end(b, 'left'), [above, a, b, below], SIZE);
    expect(pts.map((p) => p.y)).toEqual([420, 420, 420, 420]);
  });
  it('no way through: a card fills the gap, so nothing', () => {
    const [a, b] = [card(0, 0), card(1, 0)];
    const wall = { left: a.right, right: b.left, top: 0, bottom: 1000 };
    expect(routeBetween(end(a, 'right'), end(b, 'left'), [a, b, wall], SIZE)).toBeNull();
  });
  it('a start pressed against the wall edge: nothing', () => {
    const a = { left: 0, right: 362, top: 0, bottom: 100 };
    expect(routeBetween(end(a, 'right'), end(card(0, 300), 'left'), [a], SIZE)).toBeNull();
    expect(routeBetween(end(card(0, 300), 'left'), end(a, 'left'), [a], SIZE)).toBeNull();
  });
  it('an end shut in by another card: nothing', () => {
    const [a, b] = [card(0, 0), card(1, 300)];
    const cover = { left: b.left - 15, right: b.left, top: 250, bottom: 450 };
    expect(routeBetween(end(a, 'right'), end(b, 'left'), [a, b, cover], SIZE)).toBeNull();
  });
  it('an empty or bad wall size: nothing', () => {
    const [a, b] = [card(0, 0), card(1, 0)];
    expect(routeBetween(end(a, 'right'), end(b, 'left'), [a, b], { width: 0, height: 100 })).toBeNull();
    expect(routeBetween(end(a, 'right'), end(b, 'left'), [a, b], {})).toBeNull();
    expect(routeBetween(end(a, 'right'), end(b, 'left'), [a, b], null)).toBeNull();
  });
  it('a wall too tall to search (two cards very far apart): nothing', () => {
    const tall = { width: 362, height: (MOST_CELLS / 60) * CELL * 2 };
    const [a, b] = [card(0, 0), card(1, tall.height - 200)];
    expect(routeBetween(end(a, 'right'), end(b, 'left'), [a, b], tall)).toBeNull();
  });
  it('keeps clear of the cards by at least CLEAR minus half a square', () => {
    const [a, b] = [card(0, 0), card(1, 200)];
    const pts = routeBetween(end(a, 'right'), end(b, 'left'), [a, b], SIZE);
    const inner = pts.slice(1, -1);
    expect(inner.every((p) => p.x >= a.right + CLEAR - CELL / 2 && p.x <= b.left - CLEAR + CELL / 2)).toBe(true);
  });
});

describe('routeFor', () => {
  it('takes the first pair of sides with a way through', () => {
    const [a, b] = [card(0, 0), card(1, 0)];
    const pts = routeFor({ rect: a, y: 20 }, { rect: b, y: 20 }, [a, b], SIZE);
    expect(pts[0].x).toBe(a.right);
    expect(pts[pts.length - 1].x).toBe(b.left);
  });
  it('tries the other sides when the first is shut', () => {
    const [a, b] = [card(0, 0), card(1, 0)];
    const wall = { left: a.right, right: b.left, top: 0, bottom: 1000 };
    const pts = routeFor({ rect: a, y: 20 }, { rect: b, y: 20 }, [a, b, wall], SIZE);
    expect(pts).toBeNull(); // every pair would cross the full-height card in the gap
    const short = { left: a.right, right: b.left, top: 0, bottom: 60 };
    const around = routeFor({ rect: a, y: 20 }, { rect: b, y: 20 }, [a, b, short], { width: 362, height: 1000 });
    expect(around).not.toBeNull();
    expect(clearOf(around, [a, b, short])).toBe(true);
  });
});

describe('routesSvg', () => {
  const pts = [{ x: 170, y: 20 }, { x: 181.04, y: 20 }, { x: 181.04, y: 220 }, { x: 192, y: 220 }];
  it('one dotted path per route and a dot at each end, not read aloud', () => {
    const svg = routesSvg([pts], { width: 362, height: 1000 });
    expect(svg.startsWith('<svg class="wall-routes" aria-hidden="true" width="362" height="1000" viewBox="0 0 362 1000">')).toBe(true);
    expect(svg).toContain('<path d="M170 20L181 20L181 220L192 220"/>');
    expect(svg).toContain(`<circle cx="170" cy="20" r="${DOT}"/><circle cx="192" cy="220" r="${DOT}"/>`);
  });
  it('leaves out routes with no way, and draws nothing when none is left', () => {
    expect(routesSvg([null, pts], { width: 1, height: 1 }).match(/<path/g)).toHaveLength(1);
    expect(routesSvg([null, [{ x: 1, y: 1 }]], { width: 1, height: 1 })).toBe('');
    expect(routesSvg([], {})).toBe('');
    expect(routesSvg(undefined)).toBe('');
  });
  it('a missing size reads as 0', () => expect(routesSvg([pts])).toContain('width="0" height="0"'));
});
