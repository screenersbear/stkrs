// HANDOFF 18 (Starky, 2026-12-13: "why does this say shoot twice?"): a page made by a phase never shows that phase as
// a second dot, and the pages saved that way are cleaned. Made-up pages only.
import { describe, expect, it } from 'vitest';
import { selfMark, trailOf, withoutSelfMarks } from '../../ui/logic/thread.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const T = (d) => new Date(Date.UTC(2026, 11, d, 9)).toISOString();
const pg = (id, d, more = {}) => tidy({ id: `2026120${d}-090000-${id}`, kind: 'page', made: T(d), changed: T(d), shelf: 'Shoots & looks', text: `Made-up ${id}`, ...more });
const idea = pg('idea', 1, { title: 'noise:MCHN', becamePages: ['20261202-090000-shot'], became: ['shoot'] });
const shoot = pg('shot', 2, { title: 'noise:MCHN [shoot]: STARBOX', cameFrom: idea.id, cameAs: 'shoot', became: ['shoot'] });
const labels = (t) => t.stops.map((s) => (s.me ? `[${s.label}]` : s.mark ? `(${s.label})` : s.label));

describe('selfMark', () => {
  it('finds the phase a page was made as, carried as its own mark', () => {
    expect(selfMark(shoot, [idea, shoot])).toBe('shoot');
  });
  it('keeps a mark he picked later that has a page of its own', () => {
    const later = pg('sht2', 3, { cameFrom: shoot.id, cameAs: 'shoot' });
    expect(selfMark(shoot, [idea, shoot, later])).toBe('');
  });
  it('is empty for a page with other marks, a page not made by a phase, or nothing', () => {
    expect(selfMark({ ...shoot, became: ['video'] }, [idea])).toBe('');
    expect(selfMark(idea, [idea])).toBe('');
    expect(selfMark(null, [])).toBe('');
    expect(selfMark({ ...shoot, became: undefined }, null)).toBe('');
    expect(selfMark(shoot, null)).toBe('shoot'); // no other pages to look at
  });
});

describe('the path on a page made by a phase', () => {
  it('reads noise:MCHN, then this page, then the ring: no second Shoot', () => {
    const trail = trailOf(shoot, [idea, shoot]);
    expect(labels(trail)).toEqual(['noise:MCHN', '[Shoot]']);
    expect(trail.ring).toBe(true);
  });
  it('a different phase marked on it still shows', () => {
    expect(labels(trailOf({ ...shoot, became: ['shoot', 'video'] }, [idea, shoot]))).toEqual(['noise:MCHN', '[Shoot]', '(Video)']);
  });
  it('never draws two dots in a row for one phase when the second has no page', () => {
    const twice = pg('post', 2, { title: 'Post', became: ['post'] }); // a page named like its own mark
    // Since handoff 20 the mark is a phase kept here: this page's dot reads what it started as, so nothing doubles.
    expect(labels(trailOf(twice, [twice]))).toEqual(['[Idea]', '(Post)']);
    const made = trailOf({ ...shoot, became: ['shoot'] }, [shoot]); // the self mark itself never shows
    expect(labels(made)).toEqual(['Gone', '[Shoot]']);
  });
});

describe('withoutSelfMarks', () => {
  it('cleans only the pages saved with their own phase as a mark', () => {
    const other = pg('vide', 3, { cameFrom: idea.id, cameAs: 'video', became: ['post'] });
    const fixed = withoutSelfMarks([idea, shoot, other], T(9));
    expect(fixed).toHaveLength(1);
    expect(fixed[0]).toMatchObject({ id: shoot.id, became: [], changed: T(9) });
  });
  it('gives nothing for nothing', () => {
    expect(withoutSelfMarks(null, T(9))).toEqual([]);
    expect(withoutSelfMarks([idea], T(9))).toEqual([]);
  });
});
