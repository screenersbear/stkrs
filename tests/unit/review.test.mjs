// THE WEEKLY REVIEW OF OLD NOTES (Starky, 2026-12-15): which notes are old, when it asks, going one by one or ticking
// several, and what it draws. Made-up notes only.
import './_clock.mjs';
import { describe, it, expect } from 'vitest';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { REVIEW_DAYS, REVIEW_LAST_KEY, reviewDue } from '../../ui/logic/became.mjs';
import { ageWords, allPicked, KEPT_DAYS, KEPT_KEY, keptFrom, leftOf, marked, oldNotes, onToNext, promptOptions, QUIET_DAYS, startReview, stepped, synced, toggled, withKept } from '../../ui/logic/review.mjs';
import { isClosed } from '../../ui/logic/became.mjs';
import { listHtml, oneHtml, reviewBarHtml, reviewHtml, reviewSettingsHtml } from '../../ui/logic/review-html.mjs';
import { macSettingsHtml, phoneSettingsHtml } from '../../ui/logic/settings-html.mjs';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 15, 12);
const ago = (days) => new Date(NOW - days * DAY).toISOString();
const mk = (n, days, extra = {}) => tidy({ id: `20261101-00000${n}-ab${n}c`, made: ago(days), changed: ago(days), text: `Made-up note ${n}\nmore words ${n}`, shelf: 'Shoots', ...extra });

describe('reviewDue', () => {
  it('asks when it never has, and once a week after that', () => {
    expect(reviewDue({ last: '', now: NOW })).toBe(true);
    expect(reviewDue({ last: ago(REVIEW_DAYS), now: NOW })).toBe(true);
    expect(reviewDue({ last: ago(6.9), now: NOW })).toBe(false);
    expect(reviewDue({ last: ago(0), now: NOW })).toBe(false);
  });
  it('never in an automated browser, and a bad date counts as never', () => {
    expect(reviewDue({ last: '', now: NOW, automated: true })).toBe(false);
    expect(reviewDue({ last: 'not a date', now: NOW })).toBe(true);
    expect(reviewDue()).toBe(true);
    expect(REVIEW_LAST_KEY).toBe('stkrs-review-last');
  });
});

describe('keptFrom / withKept', () => {
  it('reads the kept notes, dropping the ones kept too long ago and bad dates', () => {
    const json = JSON.stringify({ a: ago(1), b: ago(KEPT_DAYS + 1), c: 'nope' });
    expect(keptFrom(json, NOW)).toEqual({ a: ago(1) });
    expect(KEPT_KEY).toBe('stkrs-review-kept');
  });
  it('bad or missing storage is nothing kept', () => {
    expect(keptFrom(null, NOW)).toEqual({});
    expect(keptFrom('{oops', NOW)).toEqual({});
    expect(keptFrom('[1,2]', NOW)).toEqual({});
    expect(keptFrom('5', NOW)).toEqual({});
    expect(keptFrom('null', NOW)).toEqual({});
    expect(keptFrom(undefined)).toEqual({});
  });
  it('adds one, leaving the others', () => {
    expect(withKept({ a: ago(1) }, 'b', NOW)).toEqual({ a: ago(1), b: ago(0) });
    expect(withKept(null, 'b', NOW)).toEqual({ b: ago(0) });
    expect(Object.keys(withKept(undefined, 'x'))).toEqual(['x']);
  });
});

describe('oldNotes', () => {
  it('loose notes on the main wall untouched for two weeks, oldest first', () => {
    const scraps = [mk(1, 20), mk(2, 40), mk(3, 3), mk(4, 14)];
    expect(oldNotes(scraps, NOW).map((s) => s.id)).toEqual([mk(2, 40).id, mk(1, 20).id, mk(4, 14).id]);
  });
  it('leaves out pinned, archived, checked-off, kept and in-project notes, and a project something changed in lately', () => {
    const project = tidy({ id: '20261101-000009-pr9j', kind: 'project', made: ago(90), title: 'Made-up project' });
    const lately = mk(7, 5, { project: project.id });
    const scraps = [mk(1, 30, { pinned: true }), mk(2, 30, { archived: ago(1) }), mk(3, 30, { movedOn: ago(1) }), mk(4, 30), mk(5, 30, { project: project.id }), project, lately, mk(6, 30)];
    expect(oldNotes(scraps, NOW, { [mk(4, 30).id]: ago(1) }).map((s) => s.id)).toEqual([mk(6, 30).id]);
  });
  it('a project nothing changed in for a month comes up, with when anything in it last changed', () => {
    const project = tidy({ id: '20261101-000009-pr9j', kind: 'project', made: ago(90), title: 'Made-up project' });
    const quiet = (days) => oldNotes([project, mk(5, days, { project: project.id })], NOW);
    expect(quiet(QUIET_DAYS).map((s) => s.id)).toEqual([project.id]);
    expect(ageWords(quiet(35)[0], NOW)).toBe('Untouched for 5 weeks');
    expect(quiet(QUIET_DAYS - 1)).toEqual([]);
    expect(oldNotes([{ ...project, archived: ago(80) }], NOW)).toEqual([]);
  });
  it('a changed date counts, the same age sorts by id, and nothing gives nothing', () => {
    const touched = mk(1, 60, { changed: ago(1) });
    expect(oldNotes([touched], NOW)).toEqual([]);
    expect(oldNotes([mk(2, 30), mk(1, 30)], NOW).map((s) => s.id)).toEqual([mk(1, 30).id, mk(2, 30).id]);
    expect(oldNotes([mk(1, 30), mk(2, 30)], NOW).map((s) => s.id)).toEqual([mk(1, 30).id, mk(2, 30).id]);
    expect(oldNotes(null, NOW)).toEqual([]);
    expect(oldNotes([mk(1, 30)], NOW, null)).toHaveLength(1);
    expect(oldNotes([mk(1, 3)])).toEqual([]);
  });
});

describe('ageWords', () => {
  it('days, weeks, months and years, one or more', () => {
    expect(ageWords(mk(1, 1), NOW)).toBe('Untouched for a day');
    expect(ageWords(mk(1, 5), NOW)).toBe('Untouched for 5 days');
    expect(ageWords(mk(1, 14), NOW)).toBe('Untouched for 2 weeks');
    expect(ageWords(mk(1, 59), NOW)).toBe('Untouched for 8 weeks');
    expect(ageWords(mk(1, 60), NOW)).toBe('Untouched for 2 months');
    expect(ageWords(mk(1, 364), NOW)).toBe('Untouched for 12 months');
    expect(ageWords(mk(1, 365), NOW)).toBe('Untouched for a year');
    expect(ageWords(mk(1, 800), NOW)).toBe('Untouched for 2 years');
  });
  it('a date ahead is no time at all', () => {
    expect(ageWords(mk(1, -3), NOW)).toBe('Touched today');
    expect(ageWords(mk(1, -3650))).toBe('Touched today');
  });
});

describe('a review as he goes', () => {
  const r = () => startReview(['a', 'b', 'c']);
  it('starts at the first, one by one unless the list is asked for', () => {
    expect(r()).toEqual({ ids: ['a', 'b', 'c'], at: 0, mode: 'one', picked: [], done: {} });
    expect(startReview(['a'], 'list').mode).toBe('list');
    expect(startReview(['a'], 'odd').mode).toBe('one');
    expect(startReview(null).ids).toEqual([]);
    expect(leftOf(r())).toBe(3);
  });
  it('Back and Next stop at the ends', () => {
    expect(stepped(r(), 1).at).toBe(1);
    expect(stepped(stepped(stepped(r(), 1), 1), 1).at).toBe(2);
    expect(stepped(r(), -1).at).toBe(0);
    expect(stepped(startReview([]), 1).at).toBe(0);
  });
  it('after one is done, on to the next not done, wrapping to an earlier one, else staying', () => {
    let v = marked(r(), 'a', 'kept');
    expect(onToNext(v).at).toBe(1);
    v = { ...marked(marked(r(), 'a', 'kept'), 'c', 'archived'), at: 2 };
    expect(onToNext(v).at).toBe(1);
    v = { ...marked(marked(marked(r(), 'a', 'kept'), 'b', 'kept'), 'c', 'kept'), at: 2 };
    expect(onToNext(v).at).toBe(2);
    expect(leftOf(v)).toBe(0);
  });
  it('marking forgets it from the ticked ones, and an empty mark brings it back', () => {
    const v = marked({ ...r(), picked: ['a', 'b'] }, 'a', 'archived');
    expect(v.done).toEqual({ a: 'archived' });
    expect(v.picked).toEqual(['b']);
    expect(marked(v, 'a', '').done).toEqual({});
  });
  it('ticks and unticks, but never an archived one or one not in the review', () => {
    const v = toggled(r(), 'b');
    expect(v.picked).toEqual(['b']);
    expect(toggled(v, 'b').picked).toEqual([]);
    expect(toggled(r(), 'zz').picked).toEqual([]);
    expect(toggled(marked(r(), 'a', 'archived'), 'a').picked).toEqual([]);
    expect(toggled(marked(r(), 'a', 'kept'), 'a').picked).toEqual(['a']);
    expect(toggled(marked(r(), 'a', 'deleted'), 'a').picked).toEqual([]);
  });
  it('Tick all takes every one not archived or deleted, and pressed again none', () => {
    const v = allPicked(marked(r(), 'a', 'archived'));
    expect(v.picked).toEqual(['b', 'c']);
    expect(allPicked(marked(r(), 'c', 'deleted')).picked).toEqual(['a', 'b']);
    expect(allPicked(v).picked).toEqual([]);
    expect(allPicked(startReview([])).picked).toEqual([]);
  });
});

describe('synced: back from a note opened in the review', () => {
  const put = (s) => !!s.archived;
  const notes = { a: { id: 'a' }, b: { id: 'b', archived: 'x' }, c: { id: 'c' } };
  it('a note gone is deleted, one put away archived, the rest as they were', () => {
    const v = synced(startReview(['a', 'b', 'c', 'd']), notes, put);
    expect(v.done).toEqual({ b: 'archived', d: 'deleted' });
    expect(v.at).toBe(0);
  });
  it('a note he pinned in there counts as pinned, and an archived one stays archived', () => {
    const v = synced(startReview(['a', 'b']), { a: { id: 'a', pinned: true }, b: { id: 'b', pinned: true, archived: 'x' } }, put);
    expect(v.done).toEqual({ a: 'pinned', b: 'archived' });
  });
  it('the note he was on, done in it now, moves him on to the next', () => {
    const v = synced({ ...startReview(['a', 'b', 'c']), at: 1 }, notes, put);
    expect(v.at).toBe(2);
    const gone = synced(startReview(['x', 'a']), { a: notes.a }, put);
    expect(gone.done).toEqual({ x: 'deleted' });
    expect(gone.at).toBe(1);
  });
  it('what he already did stays, and he stays where he is', () => {
    const v = { ...marked(startReview(['a', 'b']), 'b', 'kept'), at: 1 };
    expect(synced(v, { a: notes.a, b: { id: 'b', archived: 'x' } }, put)).toEqual(v);
    expect(synced(startReview(['a']), null, put).done).toEqual({ a: 'deleted' });
  });
  it('works with the real put-away test', () => {
    expect(synced(startReview(['a']), { a: mk(1, 30, { movedOn: ago(1) }) }, isClosed).done).toEqual({ a: 'archived' });
  });
});

describe('promptOptions', () => {
  it('says how many, the two ways, and that it is always in Options', () => {
    const p = promptOptions(12);
    expect(p.title).toBe('Time for the weekly review?');
    expect(p.words).toContain('12 notes have sat untouched');
    expect(p.words).toContain('always in Options too');
    expect(p.words).toContain('open any note on the way and come back');
    expect(p.picks.map((x) => x.id)).toEqual(['one', 'list']);
    expect(p.yes).toBe('');
    expect(p.no).toBe('Not this week');
  });
  it('one note, and bad counts', () => {
    expect(promptOptions(1).words).toContain('1 note has sat');
    expect(promptOptions('x').words).toContain('0 notes have');
    expect(promptOptions(-2).words).toContain('0 notes have');
  });
});

describe('review HTML', () => {
  const a = mk(1, 30, { text: 'A <made-up> idea\nthe rest of it' });
  const b = mk(2, 400, { title: 'Second', tint: 'butter' });
  const notes = { [a.id]: a, [b.id]: b };
  const start = (mode) => startReview([a.id, b.id], mode);
  it('one by one: where he is, the note, Archive and Keep, Back and Next', () => {
    const html = oneHtml(start('one'), notes, NOW);
    expect(html).toContain('1 of 2 · 2 notes left');
    expect(html).toContain('<h2>A &lt;made-up&gt; idea</h2>');
    expect(html).toContain('<p>the rest of it</p>');
    expect(html).toContain('Shoots · Untouched for 4 weeks');
    expect(html).toContain('data-review="archive">Archive</button>');
    expect(html).toContain('data-review="keep">Keep it</button>');
    expect(html).toContain('data-review="delete">Delete</button>');
    expect(html).toContain('data-review="pin">Pin it</button>');
    expect(html).toContain('data-review="prev" disabled>Back</button>');
    expect(html).toContain(`data-review-open="${a.id}">Open the note</button>`);
    expect(html).toContain('data-review="next">Next</button>');
  });
  it('the last note has no Next; a done one shows what he did and the way back', () => {
    const v = { ...marked(start('one'), b.id, 'archived'), at: 1 };
    const html = oneHtml(v, notes, NOW);
    expect(html).toContain('2 of 2 · 1 note left');
    expect(html).toContain('data-review="next" disabled>Next</button>');
    expect(html).toContain(`<b>Archived.</b> <button type="button" class="b-second" data-review-back="${b.id}">Bring it back</button>`);
    expect(html).not.toContain('data-review="archive"');
    expect(html).toContain('--wash');
    expect(html).not.toContain('<p>the rest');
    expect(oneHtml(marked(start('one'), a.id, 'kept'), notes, NOW)).toContain('<b>Kept on the wall.</b>');
    expect(oneHtml(marked(start('one'), a.id, 'kept'), notes, NOW)).toContain('>Undo</button>');
  });
  it('a pinned one says so with Undo, and in the list too; the preview shows no raw marks', () => {
    const v = marked(start('one'), a.id, 'pinned');
    expect(oneHtml(v, notes, NOW)).toContain(`<b>Pinned to the top.</b> <button type="button" class="b-second" data-review-back="${a.id}">Undo</button>`);
    expect(oneHtml(v, notes, NOW)).not.toContain('data-review="pin"');
    expect(oneHtml(v, notes, NOW)).toContain('<span>Shoots · Pinned</span>');
    expect(listHtml(v, notes, NOW)).toContain('<span>Shoots · Pinned</span>');
    const list = mk(4, 30, { text: 'Made-up list\n- [ ] one\n- [x] two' });
    expect(oneHtml(startReview([list.id]), { [list.id]: list }, NOW)).toContain('<p>○ one\n● two</p>');
  });
  it('a note gone since, an empty one and one with no shelf', () => {
    expect(oneHtml(startReview(['gone']), notes, NOW)).toContain('<b>This note is gone.</b>');
    const deleted = oneHtml({ ...marked(start('one'), 'gone', 'deleted'), ids: [a.id, 'gone'], at: 1 }, notes, NOW);
    expect(deleted).toContain('2 of 2 · 1 note left');
    expect(deleted).toContain('<b>Deleted.</b>');
    expect(deleted).toContain('data-review="prev">Back</button>');
    expect(deleted).not.toContain('data-review-open');
    const empty = mk(3, 30, { text: '', shelf: '' });
    const html = oneHtml(startReview([empty.id]), { [empty.id]: empty }, NOW);
    expect(html).toContain('<h2>Empty note</h2>');
    expect(html).toContain('Ideas · Untouched');
  });
  it('the list: a ring to tick each, Open, and Archive for the ticked ones', () => {
    let html = listHtml(start('list'), notes, NOW);
    expect(html).toContain('2 notes left · 0 ticked');
    expect(html).toContain(`data-tick="${a.id}" aria-pressed="false"`);
    expect(html).toContain(`data-review-open="${b.id}">Open</button>`);
    expect(html).toContain('data-review="archive-picked" disabled>Tick notes to archive</button>');
    expect(html).toContain('data-review="pick-all">Tick all</button>');
    html = listHtml(marked(toggled(start('list'), a.id), b.id, 'archived'), notes, NOW);
    expect(html).toContain(`data-tick="${a.id}" aria-pressed="true"`);
    expect(html).toContain('data-review="archive-picked">Archive 1 ticked</button>');
    expect(html).toContain('<span>Archived</span>');
    expect(html).toContain(`data-review-back="${b.id}">Bring it back</button>`);
    expect(html).not.toContain(`data-tick="${b.id}"`);
    const empty = mk(3, 30, { text: '', shelf: '' });
    expect(listHtml(startReview([empty.id, 'gone']), { [empty.id]: empty }, NOW)).toContain('<b>Empty note</b><span>Ideas ·');
  });
  it('the whole sheet: the switch, the right view, Finish and the words about stepping out', () => {
    const one = reviewHtml(start('one'), notes, NOW);
    expect(one).toContain('<span class="sh">Weekly review</span>');
    expect(one).toContain('data-review="one" aria-pressed="true"');
    expect(one).toContain('data-review="list" aria-pressed="false"');
    expect(one).toContain('data-review="finish">Finish the review</button>');
    expect(one).toContain('steps out to the wall and the review waits');
    expect(reviewHtml(start('list'), notes, NOW)).toContain('class="review-list"');
    const none = reviewHtml(startReview([]), {}, NOW);
    expect(none).toContain('No old notes to look at.');
    expect(none).not.toContain('review-switch');
    expect(reviewHtml(start('one'), notes)).toContain('Untouched for');
  });
  it('the bar on the wall', () => {
    const html = reviewBarHtml(marked(start('one'), a.id, 'kept'));
    expect(html).toContain('Weekly review · 1 note left');
    expect(html).toContain('data-review="resume">Back to the review</button>');
    expect(html).toContain('data-review="finish">Finish</button>');
  });
  it('its part of Options: what it does, how many wait, when it last asked', () => {
    const html = reviewSettingsHtml({ waiting: 3, last: '2026-12-08T10:00:00.000Z' });
    expect(html).toContain('<h3 class="sh">Weekly review</h3>');
    expect(html).toContain('one by one or in bulk');
    expect(html).toContain('3 notes are waiting now. Last asked 8 Dec.');
    expect(html).toContain('data-act="review">Review old notes now</button>');
    expect(reviewSettingsHtml({ waiting: 1 })).toContain('1 note is waiting now.</p>');
    expect(reviewSettingsHtml()).toContain('Nothing is waiting now.</p>');
    expect(reviewSettingsHtml({ waiting: 'x', last: 'bad' })).toContain('Nothing is waiting now.</p>');
  });
  it('Options shows it under the archive, on both, when given', () => {
    const part = reviewSettingsHtml({ waiting: 2 });
    expect(macSettingsHtml({ scraps: [], folder: '/x', review: part })).toContain(`Open the archive</button>${part}`);
    expect(phoneSettingsHtml({ scraps: [], paired: false, review: part })).toContain(`Open the archive</button>${part}`);
    expect(phoneSettingsHtml({ scraps: [], paired: false })).not.toContain('Weekly review');
  });
});
