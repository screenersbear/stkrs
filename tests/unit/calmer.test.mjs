// WITH A LOT IN IT (2026-12-24): Earlier by month, a row of its own for projects in Routes, and a weekly review of twenty.
// Made-up notes only.
import './_clock.mjs';
import { describe, it, expect } from 'vitest';
import { MOST_PLAIN, wallHtml } from '../../ui/logic/wall-html.mjs';
import { PROJECTS, routeMap, routesHtml } from '../../ui/logic/routes-html.mjs';
import { scrapHtml } from '../../ui/logic/scrap-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { BATCH, promptOptions, startReview } from '../../ui/logic/review.mjs';
import { listHtml, oneHtml, reviewSettingsHtml } from '../../ui/logic/review-html.mjs';

const mk = (n, extra = {}) => tidy({ id: `20261202-1400${String(n).padStart(2, '0')}-aaaa`, made: '2026-12-01T10:00:00.000Z', changed: '2026-12-02T14:59:30.000Z', shelf: 'Video', text: `Reel ${n}\nmore words`, ...extra });
const REVIEW = Date.UTC(2026, 11, 15, 12);
const ago = (days) => new Date(REVIEW - days * 86_400_000).toISOString();

describe('Earlier by month', () => {
  const now = Date.parse('2026-12-24T12:00:00.000Z');
  const old = (count) => Array.from({ length: count }, (_, i) => mk(i % 60, { id: `20260901-1000${String(i).padStart(2, '0')}-old${i % 10}`, made: i % 2 ? '2026-10-05T12:00:00.000Z' : '2026-11-05T12:00:00.000Z', changed: '' }));
  it('a short list is one plain run of rows', () => {
    const html = wallHtml(old(MOST_PLAIN), { now });
    expect(html).toContain(`Earlier · ${MOST_PLAIN}</h3><div class="rows">`);
    expect(html).not.toContain('<details');
  });
  it('a long one folds by month, the newest open, and keeps what he opened or folded', () => {
    const html = wallHtml(old(MOST_PLAIN + 2), { now });
    expect(html).toContain('<details class="month" data-month="2026-11" open><summary>November 2026 · 13</summary><div class="rows">');
    expect(html).toContain('<details class="month" data-month="2026-10"><summary>October 2026 · 13</summary>');
    const his = wallHtml(old(MOST_PLAIN + 2), { now, folds: { '2026-11': false, '2026-10': true } });
    expect(his).toContain('data-month="2026-11"><summary>');
    expect(his).toContain('data-month="2026-10" open>');
  });
  it('small months open together, until a dozen rows show', () => {
    const one = (n, day) => mk(n, { id: `20260901-1100${String(n).padStart(2, '0')}-one${n}`, made: `${day}T12:00:00.000Z`, changed: '' });
    const html = wallHtml([one(1, '2026-12-02'), one(2, '2026-11-02'), ...old(MOST_PLAIN).map((s) => ({ ...s, made: '2026-10-05T12:00:00.000Z', changed: '2026-10-05T12:00:00.000Z' })), one(3, '2026-09-02')], { now });
    expect(html.match(/<details class="month" data-month="[^"]+" open>/g)).toHaveLength(3);
    expect(html).toContain('data-month="2026-09"><summary>');
  });
  it('a long list of one month has nothing to fold', () => {
    const html = wallHtml(old(MOST_PLAIN + 2).map((s) => ({ ...s, made: '2026-11-05T12:00:00.000Z' })), { now });
    expect(html).not.toContain('<details');
  });
});

describe('Routes: projects have a row of their own', () => {
  it('first, in ink, not under Ideas', () => {
    const at = '2026-12-01T12:00:00.000Z';
    const project = mk(1, { kind: 'project', title: 'Made-up harbor', shelf: '', archived: at });
    const map = routeMap([project, mk(2, { shelf: '', archived: at })]);
    expect(map.rows.map((r) => r.shelf)).toEqual([PROJECTS, 'Ideas']);
    expect(map.rows[0].dots).toHaveLength(1);
    expect(map.rows[0].dots[0].color).toBe('#313D45');
    expect(routesHtml([project], Date.parse(at))).toContain('Made-up harbor');
  });
});

describe('a page of one word', () => {
  it('says 1 word', () => {
    expect(scrapHtml(mk(1, { kind: 'page', text: 'Harbor' }))).toContain('1 word');
    expect(scrapHtml(mk(1, { kind: 'page', text: 'Harbor' }))).not.toContain('1 words');
    expect(scrapHtml(mk(1, { kind: 'page', text: 'Harbor film' }))).toContain('2 words');
  });
});

describe('the weekly review', () => {
  it('one review holds the twenty oldest, and says so', () => {
    const ids = Array.from({ length: BATCH + 5 }, (_, i) => `n${i}`);
    expect(startReview(ids).ids).toEqual(ids.slice(0, BATCH));
    expect(startReview(ids.slice(0, BATCH)).ids).toHaveLength(BATCH);
    expect(promptOptions(BATCH + 1).words).toContain('Look through the 20 oldest and archive what is done.');
    expect(promptOptions(BATCH).words).toContain('Look through them and archive');
    expect(promptOptions(1).words).toContain('1 note has sat untouched for two weeks or more. Look through it and archive');
    expect(reviewSettingsHtml({ waiting: BATCH + 1 })).toContain('21 notes are waiting now, the 20 oldest first.');
    expect(reviewSettingsHtml({ waiting: BATCH })).toContain('20 notes are waiting now.');
  });
  it('a project is archived or kept, never pinned or deleted here', () => {
    const project = tidy({ id: '20261101-000009-pr9j', kind: 'project', made: ago(90), title: 'Made-up harbor' });
    const review = startReview([project.id]);
    const html = oneHtml(review, { [project.id]: project }, REVIEW);
    expect(html).toContain('<span>Project · Untouched for 3 months</span>');
    expect(html).toContain('<div class="b-row"><button type="button" class="b-main" data-review="archive">Archive</button><button type="button" class="b-second" data-review="keep">Keep it</button></div>');
    expect(html).toContain('Open the project</button>');
    expect(listHtml(review, { [project.id]: project }, REVIEW)).toContain('<span>Project · Untouched for 3 months</span>');
    const note = tidy({ id: '20261101-000001-ab1c', made: ago(30), changed: ago(30), text: 'Made-up note', shelf: 'Shoots' });
    expect(oneHtml(startReview([note.id]), { [note.id]: note }, REVIEW)).toContain('Open the note</button>');
  });
});
