import { describe, expect, it } from 'vitest';
import { foundIn, moreHtml, MOST_FOUND, whereIs } from '../../ui/logic/search-html.mjs';
import { wallHtml } from '../../ui/logic/wall-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const NOW = Date.parse('2026-12-24T12:00:00Z');
const ID = (n) => `20261202-1400${String(n).padStart(2, '0')}-aaaa`;
const mk = (n, extra = {}) => tidy({ id: ID(n), made: `2026-12-02T14:${String(n % 60).padStart(2, '0')}:00.000Z`, text: `Reel ${n}`, shelf: 'Video', ...extra });
const PUT = '2026-12-06T12:00:00.000Z';
const hub = mk(50, { kind: 'project', title: 'The hub', text: '' });

describe('foundIn', () => {
  it('pinned, loose, then archived, each newest first', () => {
    const got = foundIn([mk(1), mk(2, { archived: PUT, pinned: true }), mk(3), mk(4, { pinned: true }), mk(5, { movedOn: PUT })]);
    expect(got.groups.map((g) => [g.name, g.scraps.map((s) => s.id)])).toEqual([['Pinned', [ID(4)]], ['Loose', [ID(3), ID(1)]], ['Archived', expect.arrayContaining([ID(2), ID(5)])]]);
    expect(got).toMatchObject({ count: 5, left: 0 });
  });
  it('the archive: only what is put away', () => {
    expect(foundIn([mk(1), mk(2, { archived: PUT })], { archive: true })).toMatchObject({ count: 1, groups: [{ name: 'Archived' }] });
  });
  it('draws so many, and says how many wait', () => {
    const many = Array.from({ length: 70 }, (_, i) => mk(i));
    expect(foundIn(many)).toMatchObject({ count: 70, left: 70 - MOST_FOUND });
    expect(foundIn([...many, mk(80, { archived: PUT })]).groups.map((g) => g.name)).toEqual(['Loose']); // no empty heading
    expect(foundIn(many, { most: 120 }).left).toBe(0);
    expect(foundIn(many, { most: -1 })).toMatchObject({ groups: [], left: 70 });
  });
  it('nothing', () => { expect(foundIn(undefined)).toEqual({ count: 0, groups: [], left: 0 }); });
});

describe('whereIs', () => {
  it('its project, and the stage when there is more than one', () => {
    const two = { ...hub, stages: [{ name: 'Plan', start: '2026-12-01T10:00:00.000Z' }, { name: 'The look', start: '2026-12-02T10:00:00.000Z' }] };
    const note = mk(1, { project: ID(50) });
    expect(whereIs(note, [hub, note])).toBe('in The hub');
    expect(whereIs(note, [two, note])).toBe('in The hub, The look');
    const inner = mk(51, { kind: 'project', title: 'Inner', project: ID(50) });
    expect(whereIs(inner, [two, inner])).toBe('in The hub');
  });
  it('the main wall, or a project that is gone: nothing', () => {
    expect(whereIs(mk(1), [hub])).toBe('');
    expect(whereIs(mk(1, { project: ID(99) }), [hub])).toBe('');
  });
});

describe('a search on the wall', () => {
  it('finds the archive too, under its heading, and says where each one is', () => {
    const scraps = [mk(1, { project: ID(50) }), mk(2, { archived: PUT })];
    const html = wallHtml(scraps, { now: NOW, searching: true, query: 'reel', all: [hub, ...scraps] });
    expect(html).toContain('2 notes match what you typed.');
    expect(html).toContain('aria-label="Archived"');
    expect(html).toContain('<span>in The hub</span>');
    expect(html).not.toContain('data-found-more');
  });
  it('a nearly done checklist shows whole, with what matched', () => {
    const list = mk(1, { made: '2026-12-23T14:00:00.000Z', kind: 'list', text: `Trip\n${'- [x] a\n'.repeat(10)}- [ ] tape` });
    expect(wallHtml([list], { now: NOW })).toContain('card-nearly');
    expect(wallHtml([list], { now: NOW, searching: true, query: 'tape' })).not.toContain('card-nearly');
  });
  it('Show more after the first ones', () => {
    const html = wallHtml([mk(1), mk(2), mk(3)], { now: NOW, searching: true, most: 2 });
    expect(html.match(/<article/g)).toHaveLength(2);
    expect(html).toContain('Show more <span>1 left</span>');
    expect(moreHtml(0)).toBe('');
  });
});
