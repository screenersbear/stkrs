// THE CALMER WALL (handoff item 9A): two weeks, then Earlier; nearly finished checklists; the projects row. Made-up notes.
import { describe, it, expect } from 'vitest';
import { RECENT_DAYS, NEARLY_ITEMS, NEARLY_SHARE, lastTouched, isRecent, monthsOf, byTouched, byNewest, nearlyDone, sectionsOf, projectTouched, projectRowOf } from '../../ui/logic/wall-sections.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const NOW = Date.parse('2026-12-08T12:00:00.000Z');
const DAY = 86_400_000;
const ago = (days) => new Date(NOW - days * DAY).toISOString();
const mk = (n, extra = {}) => tidy({ id: `20261201-1000${String(n).padStart(2, '0')}-aaaa`, made: ago(30), changed: ago(n), shelf: 'Ideas', text: `Made-up ${n}`, ...extra });
const list = (done, todo) => ['Kit', ...Array(done).fill('- [x] a'), ...Array(todo).fill('- [ ] b')].join('\n');

describe('lastTouched', () => {
  it('the later of its change and when it was made', () => {
    expect(lastTouched({ made: ago(3), changed: ago(1) })).toBe(NOW - DAY);
    expect(lastTouched({ made: ago(1), changed: ago(3) })).toBe(NOW - DAY);
  });
  it('one date missing or bad: the other one', () => {
    expect(lastTouched({ made: ago(2) })).toBe(NOW - 2 * DAY);
    expect(lastTouched({ made: 'nope', changed: ago(5) })).toBe(NOW - 5 * DAY);
  });
  it('none at all, or nothing: 0', () => {
    expect(lastTouched({})).toBe(0);
    expect(lastTouched(undefined)).toBe(0);
  });
});

describe('isRecent (the last 2 weeks)', () => {
  it('13 days old is recent, 15 days old is not', () => {
    expect(RECENT_DAYS).toBe(14);
    expect(isRecent(mk(13), NOW)).toBe(true);
    expect(isRecent(mk(15), NOW)).toBe(false);
  });
  it('exactly 14 days is Earlier; a moment less is recent; a date ahead of the clock is recent', () => {
    expect(isRecent({ changed: ago(14) }, NOW)).toBe(false);
    expect(isRecent({ changed: new Date(NOW - 14 * DAY + 1).toISOString() }, NOW)).toBe(true);
    expect(isRecent({ changed: ago(-1) }, NOW)).toBe(true);
  });
  it('an old note edited today comes back; one with no dates is Earlier', () => {
    expect(isRecent(mk(0, { made: ago(200) }), NOW)).toBe(true);
    expect(isRecent({}, NOW)).toBe(false);
    expect(typeof isRecent(mk(1))).toBe('boolean'); // the clock's own now
  });
});

describe('byNewest', () => {
  it('the most recently changed first, pinned or not', () => {
    const order = [mk(3), mk(1), mk(5, { pinned: true }), mk(2)].sort(byNewest).map((s) => s.id.slice(13, 15));
    expect(order).toEqual(['01', '02', '03', '05']);
  });
  it('the same moment falls back to the id', () => {
    const a = { ...mk(1), id: 'b' };
    const b = { ...mk(1), id: 'a' };
    expect([a, b].sort(byNewest).map((s) => s.id)).toEqual(['a', 'b']);
    expect([b, a].sort(byNewest).map((s) => s.id)).toEqual(['a', 'b']);
    expect(byNewest(a, a)).toBe(0);
  });
  it('a note with no dates goes last', () => {
    expect([{ id: 'x' }, mk(4)].sort(byNewest).map((s) => s.id)).toEqual([mk(4).id, 'x']);
  });
});

describe('byTouched', () => {
  it('pinned first, then the most recently changed', () => {
    const order = [mk(3), mk(1), mk(5, { pinned: true }), mk(2)].sort(byTouched).map((s) => s.id.slice(13, 15));
    expect(order).toEqual(['05', '01', '02', '03']);
  });
  it('the same moment falls back to the id, so the order never wobbles', () => {
    const a = { ...mk(1), id: 'b' };
    const b = { ...mk(1), id: 'a' };
    expect([a, b].sort(byTouched).map((s) => s.id)).toEqual(['a', 'b']);
    expect(byTouched(a, a)).toBe(0);
  });
  it('a pin left blank counts as not pinned', () => {
    expect([{ id: 'x', changed: ago(1) }, { id: 'y', changed: ago(2), pinned: true }].sort(byTouched)[0].id).toBe('y');
  });
});

describe('nearlyDone', () => {
  it('10 items with 9 ticked, and 27 of 29: one to go, two to go', () => {
    expect(NEARLY_ITEMS).toBe(10);
    expect(NEARLY_SHARE).toBe(0.9);
    expect(nearlyDone({ kind: 'list', text: list(9, 1) })).toEqual({ left: 1, share: 0.9 });
    expect(nearlyDone({ kind: 'list', text: list(27, 2) })).toEqual({ left: 2, share: 27 / 29 });
  });
  it('not nearly: under 90%, fewer than 10 items, all ticked, none', () => {
    expect(nearlyDone({ kind: 'list', text: list(8, 2) })).toBe(null);
    expect(nearlyDone({ kind: 'list', text: list(8, 1) })).toBe(null);
    expect(nearlyDone({ kind: 'list', text: list(12, 0) })).toBe(null);
    expect(nearlyDone({ kind: 'list', text: 'Kit' })).toBe(null);
  });
  it('only a checklist: points, a page or nothing are never nearly done', () => {
    expect(nearlyDone({ kind: 'points', text: list(9, 1) })).toBe(null);
    expect(nearlyDone({ kind: 'page', text: list(9, 1) })).toBe(null);
    expect(nearlyDone(undefined)).toBe(null);
  });
});

describe('sectionsOf', () => {
  it('recent notes and Earlier ones, each newest first', () => {
    const { recent, earlier } = sectionsOf([mk(20), mk(2), mk(16), mk(1)], NOW);
    expect(recent.map((s) => s.id.slice(13, 15))).toEqual(['01', '02']);
    expect(earlier.map((s) => s.id.slice(13, 15))).toEqual(['16', '20']);
  });
  it('a pinned note stays in recent however old, and first', () => {
    const { recent, earlier } = sectionsOf([mk(2), mk(40, { pinned: true })], NOW);
    expect(recent.map((s) => s.id.slice(13, 15))).toEqual(['40', '02']);
    expect(earlier).toEqual([]);
  });
  it('nothing: two empty sections; it never changes what it was given', () => {
    expect(sectionsOf(undefined, NOW)).toEqual({ recent: [], earlier: [] });
    const given = [mk(3), mk(1)];
    sectionsOf(given, NOW);
    expect(given.map((s) => s.id.slice(13, 15))).toEqual(['03', '01']);
    expect(sectionsOf([mk(1)]).recent.length + sectionsOf([mk(1)]).earlier.length).toBe(1);
  });
});

describe('projectTouched and projectRowOf', () => {
  const P = (id, days) => ({ id, kind: 'project', title: id, made: ago(days), changed: ago(days) });
  it('a project counts its own change and anything inside it', () => {
    const scraps = [P('a', 10), { ...mk(1), project: 'a' }, { ...mk(30), project: 'a' }];
    expect(projectTouched(scraps[0], scraps)).toBe(NOW - DAY);
    expect(projectTouched(P('b', 4), [])).toBe(NOW - 4 * DAY);
    expect(projectTouched(undefined, undefined)).toBe(0);
  });
  it('the most recently changed project first; notes in the list are left out', () => {
    const scraps = [P('a', 10), P('b', 3), P('c', 20), { ...mk(1), project: 'c' }, mk(2)];
    expect(projectRowOf(scraps, scraps).map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });
  it('the same moment falls back to the id; none: an empty row', () => {
    expect(projectRowOf([P('z', 2), P('y', 2)], []).map((p) => p.id)).toEqual(['y', 'z']);
    expect(projectRowOf([P('y', 2), P('z', 2)], []).map((p) => p.id)).toEqual(['y', 'z']);
    expect(projectRowOf(undefined, [])).toEqual([]);
  });
});

describe('monthsOf', () => {
  it('older notes by the month they were last touched, in the order they came', () => {
    const at = (n, day) => mk(n, { made: '2025-01-01T12:00:00.000Z', changed: `${day}T12:00:00.000Z` });
    const list = [at(1, '2026-11-20'), at(2, '2026-11-02'), at(3, '2026-09-30'), at(4, '2025-11-05')];
    expect(monthsOf(list)).toEqual([{ key: '2026-11', scraps: list.slice(0, 2) }, { key: '2026-09', scraps: [list[2]] }, { key: '2025-11', scraps: [list[3]] }]);
  });
  it('none for nothing', () => expect([monthsOf([]), monthsOf(undefined)]).toEqual([[], []]));
});
