import { describe, expect, it } from 'vitest';
import {
  MAC_GAP, MAC_RING, PHONE_MIN, PHONE_RING, clusterOf, fillPath, halftoneHtml, halftoneOf, lineOf, phoneRowOf, ringFillSvg, ringsHtml,
  WAVE, ringsOf, ringWords, shelfRowsHtml, shelvesShown,
} from '../../ui/logic/rings.mjs';
import { OWN_SHELF } from '../../ui/logic/dots.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const mk = (n, extra = {}) => tidy({ id: `20261202-14${String(n).padStart(4, '0')}-aaaa`, made: '2026-12-01T10:00:00.000Z', shelf: 'Lists & errands', text: `Note ${n}`, ...extra });
const SEVEN = ['Clients & calls', 'Shoots & looks', 'Video', 'Writing', 'Apps', 'Lists & errands', 'Ideas'];
const many = (count, shelf) => Array.from({ length: count }, (_, i) => mk(i + 1, { shelf }));

describe('which rings', () => {
  it('always his seven shelves in his order, even with nothing loose', () => {
    expect(shelvesShown([])).toEqual(SEVEN);
    expect(shelvesShown(undefined)).toEqual(SEVEN);
  });
  it('a shelf he or Mother added comes after, A to Z, even when only moved-on notes sit on it', () => {
    const list = [mk(1, { shelf: 'Zines' }), mk(2, { shelf: 'Books', movedOn: '2026-12-02T00:00:00.000Z' }), mk(3, { shelf: '' }), mk(4, { shelf: 'Zines' })];
    expect(shelvesShown(list)).toEqual([...SEVEN, 'Books', 'Zines']);
  });
  it('each ring\'s count of the loose notes; moved-on notes are not loose', () => {
    const list = [mk(1), mk(2), mk(3), mk(4, { shelf: 'Ideas' }), mk(5, { shelf: 'Video', movedOn: '2026-12-02T00:00:00.000Z' })];
    const rings = ringsOf(list);
    expect(rings).toHaveLength(7);
    expect(rings[5]).toEqual({ shelf: 'Lists & errands', count: 3, fill: WAVE[5], color: '#F6CF3A' });
    expect(rings[6]).toMatchObject({ shelf: 'Ideas', count: 1 });
    expect(rings[2]).toMatchObject({ shelf: 'Video', count: 0 });
    expect(ringsOf([]).every((r) => r.count === 0)).toBe(true);
    expect(ringsOf([mk(1, { shelf: 'Zines' })])[7]).toMatchObject({ shelf: 'Zines', count: 1, color: OWN_SHELF });
  });
  it('archived notes are not loose either', () => {
    const rings = ringsOf([mk(1), mk(2, { archived: '2026-12-06T12:00:00.000Z' })]);
    expect(rings[5]).toMatchObject({ count: 1 });
  });
  // Starky, 2026-12-07: with so many shelves a ring never filled much, so the fills are now set for the look, a wave
  // that rises to the middle ring and falls again, whatever the counts.
  it('the fills are a set wave: low at the ends, fullest in the middle, the same both ways', () => {
    expect(WAVE).toHaveLength(7);
    expect(WAVE).toEqual([...WAVE].reverse());
    expect(Math.max(...WAVE)).toBe(WAVE[3]);
    for (let i = 1; i <= 3; i += 1) expect(WAVE[i]).toBeGreaterThan(WAVE[i - 1]);
    expect(WAVE.every((f) => f > 0 && f < 1)).toBe(true);
  });
  it('the fills never follow the counts: empty, all on one shelf, or none at all', () => {
    const fills = (list) => ringsOf(list).slice(0, 7).map((r) => r.fill);
    expect(fills([])).toEqual(WAVE);
    expect(fills(many(40, 'Video'))).toEqual(WAVE);
    expect(fills(undefined)).toEqual(WAVE);
  });
  it('an added shelf carries the wave on from the start', () => {
    const rings = ringsOf([mk(1, { shelf: 'Zines' }), mk(2, { shelf: 'Books' })]);
    expect(rings.map((r) => r.fill)).toEqual([...WAVE, WAVE[0], WAVE[1]]);
  });
  it('the ring buttons and the shelf rows draw the wave fill', () => {
    const html = ringsHtml([], { phone: true });
    expect(html.match(/<path d=/g)).toHaveLength(7);
    expect(shelfRowsHtml([]).match(/<path d=/g)).toHaveLength(7);
  });
  it('a ring says its shelf in plain words and how many of the loose notes it holds', () => {
    expect(ringWords({ shelf: 'Lists & errands', count: 3 }, 4)).toBe('Lists and errands, 3 of 4 loose');
    expect(ringWords({ shelf: 'Video', count: 0 }, 0)).toBe('Video, 0 of 0 loose');
    expect(ringWords({ shelf: 'A&B', count: 1 }, 1)).toBe('A and B, 1 of 1 loose');
  });
});

describe('one ring', () => {
  it('the line is about 4.5% of the width, never under 3px', () => {
    expect(lineOf(98)).toBe(4.41);
    expect(lineOf(46)).toBe(3);
    expect(lineOf(16)).toBe(3);
    expect(lineOf(200)).toBe(9);
  });
  it('filled flat from the bottom: none, a slice, more than half, all', () => {
    expect(fillPath(100, 0)).toBe('');
    expect(fillPath(100, -1)).toBe('');
    expect(fillPath(100, 'x')).toBe('');
    expect(fillPath(100, 1)).toBe('<circle cx="50" cy="50" r="50"/>');
    expect(fillPath(100, 7)).toBe('<circle cx="50" cy="50" r="50"/>');
    expect(fillPath(100, 0.5)).toBe('<path d="M0 50A50 50 0 0 0 100 50Z"/>');
    expect(fillPath(100, 0.75)).toBe('<path d="M6.7 25A50 50 0 1 0 93.3 25Z"/>');
    expect(fillPath(100, 0.25)).toBe('<path d="M6.7 75A50 50 0 0 0 93.3 75Z"/>');
  });
  it('an outline in the shelf colour over the fill, hidden from screen readers', () => {
    const svg = ringFillSvg(98, '#A1062A', 0.5);
    expect(svg).toBe('<svg class="ring" width="98" height="98" viewBox="0 0 98 98" aria-hidden="true"><g fill="#A1062A"><path d="M0 49A49 49 0 0 0 98 49Z"/></g>'
      + '<circle cx="49" cy="49" r="46.8" fill="none" stroke="#A1062A" stroke-width="4.41"/></svg>');
    expect(ringFillSvg(16)).toContain('<g fill="#313D45"></g>');
    expect(ringFillSvg(16)).toContain('r="6.5"');
  });
});

describe('the Mac\'s cluster', () => {
  it('seven rings in rows of 2, 3, 2, centred, touching but never overlapping', () => {
    const c = clusterOf(7);
    expect(c.width).toBe(3 * MAC_RING + 2 * MAC_GAP);
    expect(c.at.map((p) => p.y)).toEqual([0, 0, 90.07, 90.07, 90.07, 180.13, 180.13]);
    expect(c.at.slice(0, 2).map((p) => p.x)).toEqual([52, 156]);
    expect(c.at.slice(2, 5).map((p) => p.x)).toEqual([0, 104, 208]);
    expect(c.height).toBe(278.13);
    for (const a of c.at) for (const b of c.at) {
      if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(MAC_RING + MAC_GAP - 0.02);
    }
  });
  it('more shelves add rows of up to 3; a short last row still never overlaps', () => {
    const c = clusterOf(9);
    expect(c.at).toHaveLength(9);
    expect(c.at.filter((p) => p.y === c.at[8].y)).toHaveLength(2);
    for (const a of c.at) for (const b of c.at) {
      if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(MAC_RING + MAC_GAP - 0.02);
    }
    const one = clusterOf(1);
    expect(one).toEqual({ width: 98, height: 98, at: [{ x: 0, y: 0 }] });
  });
  it('a ring right under another drops a whole step; one between two drops less', () => {
    const c = clusterOf(4, 10, 0);
    expect(c.at.map((p) => p.y)).toEqual([0, 0, 10, 10]);
    expect(clusterOf(0)).toEqual({ width: 0, height: 0, at: [] });
    expect(clusterOf(-3)).toEqual({ width: 0, height: 0, at: [] });
    const far = clusterOf(3, 10, 0);
    expect(far.at[2]).toEqual({ x: 5, y: 8.66 });
  });
});

describe('the phone\'s row', () => {
  it('seven or fewer: 46px rings in one row', () => {
    expect(phoneRowOf(7)).toEqual({ size: PHONE_RING, perRow: 7 });
    expect(phoneRowOf(1)).toEqual({ size: PHONE_RING, perRow: 1 });
  });
  it('past seven they shrink, then wrap into two rows', () => {
    expect(phoneRowOf(8)).toEqual({ size: 40, perRow: 8 });
    expect(phoneRowOf(9)).toEqual({ size: 46, perRow: 5 });
    expect(phoneRowOf(17)).toEqual({ size: 46, perRow: 6 });
    expect(phoneRowOf(16)).toEqual({ size: 40, perRow: 8 });
    expect(phoneRowOf(30).size).toBeGreaterThanOrEqual(PHONE_MIN);
  });
  it('bad input is one ring; a tiny room never gives a ring of zero', () => {
    expect(phoneRowOf('x')).toEqual({ size: PHONE_RING, perRow: 1 });
    expect(phoneRowOf(undefined)).toEqual({ size: PHONE_RING, perRow: 1 });
    expect(phoneRowOf(3, 2)).toEqual({ size: 2, perRow: 1 });
    expect(phoneRowOf(3, 0)).toEqual({ size: 1, perRow: 1 });
  });
});

describe('the rings as buttons', () => {
  const list = [mk(1), mk(2), mk(3), mk(4, { shelf: 'Ideas' })];
  it('the Mac: seven buttons placed in the cluster, each one showing its shelf', () => {
    const html = ringsHtml(list, { on: 'Ideas' });
    expect(html).toContain('<div class="rings mac-rings" style="width:306px;height:278.13px">');
    expect(html.match(/class="ring-pick"/g)).toHaveLength(7);
    expect(html).toContain('<button type="button" class="ring-pick" data-filter="Lists &amp; errands" aria-pressed="false" aria-label="Lists and errands, 3 of 4 loose" style="left:52px;top:180.13px">');
    expect(html).toContain('data-filter="Ideas" aria-pressed="true"');
    expect(html).toContain('width="98"');
  });
  it('the phone: one row, sized by how many shelves there are', () => {
    const html = ringsHtml(list, { phone: true });
    expect(html).toContain('<div class="rings phone-rings" style="--per-row:7;--ring:46px">');
    expect(html).not.toContain('style="left');
    expect(html).not.toContain('aria-pressed="true"');
    expect(ringsHtml([...list, mk(9, { shelf: 'Zines' })], { phone: true })).toContain('--per-row:8;--ring:40px');
  });
  it('nothing loose: every ring keeps its set fill, saying 0 of 0', () => {
    const html = ringsHtml([]);
    expect(html).toContain('aria-label="Video, 0 of 0 loose"');
    expect(html.match(/<path d=/g)).toHaveLength(7);
  });
});

describe('the Mac\'s shelf list', () => {
  it('every shelf, a small filled ring, the name and a two-digit count; empty ones are marked', () => {
    const html = shelfRowsHtml([mk(1), mk(2), mk(3), mk(4, { shelf: 'Ideas' })], { on: 'Ideas' });
    expect(html.match(/<li>/g)).toHaveLength(7);
    expect(html).toContain('<li><button type="button" class="shelf-pick empty" data-filter="Video" aria-pressed="false" aria-label="Video, 0 of 4 loose">');
    expect(html).toContain('<span>Lists &amp; errands</span><span class="fig">03</span>');
    expect(html).toContain('class="shelf-pick" data-filter="Ideas" aria-pressed="true"');
    expect(html).toContain('width="16"');
  });
  it('counts past 99 stay two digits; nothing at all still lists every shelf', () => {
    expect(shelfRowsHtml(many(120, 'Video'))).toContain('<span>Video</span><span class="fig">99</span>');
    expect(shelfRowsHtml(undefined).match(/class="shelf-pick empty"/g)).toHaveLength(7);
  });
});

describe('the halftone', () => {
  it('the colours of the shelves in use, the last in his order at the bottom', () => {
    expect(halftoneOf([mk(1), mk(2, { shelf: 'Ideas' })])).toBe('linear-gradient(to top,#57BDA2,#F6CF3A)');
    expect(halftoneOf([mk(1, { shelf: 'Video' }), mk(2, { shelf: 'Clients & calls' }), mk(3, { shelf: 'Writing' })])).toBe('linear-gradient(to top,#13803F,#6B3FD9,#A1062A)');
  });
  it('one shelf is one colour; two shelves sharing a colour show it once', () => {
    expect(halftoneOf([mk(1)])).toBe('linear-gradient(to top,#F6CF3A,#F6CF3A)');
    expect(halftoneOf([mk(1, { shelf: 'Zines' }), mk(2, { shelf: 'Books' })])).toBe(`linear-gradient(to top,${OWN_SHELF},${OWN_SHELF})`);
  });
  it('nothing loose, no halftone; otherwise decoration hidden from screen readers', () => {
    expect(halftoneOf([])).toBe('');
    expect(halftoneOf([mk(1, { movedOn: '2026-12-02T00:00:00.000Z' })])).toBe('');
    expect(halftoneHtml([])).toBe('');
    expect(halftoneHtml([mk(1)])).toBe('<div class="halftone" aria-hidden="true" style="background:linear-gradient(to top,#F6CF3A,#F6CF3A)"></div>');
  });
});
