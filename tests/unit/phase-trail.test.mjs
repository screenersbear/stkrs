// A PAGE'S PHASE PATH AS ONE LINE (handoff item 14). Made-up pages only.
import { describe, expect, it } from 'vitest';
import { foldTrail, MOST_SHOWN, trailOf } from '../../ui/logic/thread.mjs';
import { trailHtml } from '../../ui/logic/thread-html.mjs';
import { becameHtml } from '../../ui/logic/scrap-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const T = (d) => new Date(Date.UTC(2026, 11, d, 9)).toISOString();
const pg = (id, d, more = {}) => tidy({ id: `2026120${d}-090000-${id}`, kind: 'page', made: T(d), changed: T(d), shelf: 'Shoots & looks', text: `Made-up ${id}`, ...more });
const idea = pg('idea', 1, { title: 'noise:MCHN', becamePages: ['20261202-090000-shot'], became: ['shoot'] });
const shoot = pg('shot', 2, { cameFrom: idea.id, cameAs: 'shoot', becamePages: ['20261203-090000-vide'], became: ['video', 'post'] });
const video = pg('vide', 3, { cameFrom: shoot.id, cameAs: 'video', becamePages: ['20261204-090000-news'], became: ['newsletter'] });
const news = pg('news', 4, { cameFrom: video.id, cameAs: 'newsletter' });
const all = [idea, shoot, video, news];
const labels = (t) => t.stops.map((s) => (s.me ? `[${s.label}]` : s.mark ? `(${s.label})` : s.label));

describe('trailOf', () => {
  it('a page with no thread: this page and the ring', () => {
    const alone = pg('alon', 1, { title: 'A made-up page' });
    expect(labels(trailOf(alone, [alone]))).toEqual(['[A made-up page]']);
    expect(trailOf(alone, [alone]).ring).toBe(true);
  });
  it('a two-page thread from each page', () => {
    const two = [{ ...idea }, { ...shoot, becamePages: [], became: [] }];
    expect(labels(trailOf(two[0], two))).toEqual(['[noise:MCHN]', 'Shoot']);
    expect(trailOf(two[0], two).ring).toBe(false); // it moved on: the later page sits where the ring was
    expect(labels(trailOf(two[1], two))).toEqual(['noise:MCHN', '[Shoot]']);
    expect(trailOf(two[1], two).ring).toBe(true);
  });
  it('a four-page thread from each page; a phase only marked shows on its page and on the ones after it, with no link', () => {
    expect(labels(trailOf(idea, all))).toEqual(['[noise:MCHN]', 'Shoot', 'Video', 'Newsletter']);
    expect(labels(trailOf(shoot, all))).toEqual(['noise:MCHN', '[Shoot]', '(Post)', 'Video', 'Newsletter']);
    expect(labels(trailOf(video, all))).toEqual(['noise:MCHN', 'Shoot', 'Post', '[Video]', 'Newsletter']);
    expect(labels(trailOf(news, all))).toEqual(['noise:MCHN', 'Shoot', 'Post', 'Video', '[Newsletter]']);
    expect(trailOf(shoot, all).stops[2]).toMatchObject({ mark: true, live: false, id: '' });
  });
  it('a renamed first page: its dot follows', () => expect(trailOf({ ...shoot, becamePages: [], became: [] }, [{ ...idea, title: 'Made-up new name' }])).toMatchObject({ stops: [{ label: 'Made-up new name' }, { me: true }] }));
  it('archived in the middle: a plain name; binned: "Gone"', () => {
    const last = { ...video, becamePages: [], became: [] };
    const put = [idea, { ...shoot, archived: T(5) }, last];
    expect(trailOf(last, put).stops.map((s) => [s.label, s.live])).toEqual([['noise:MCHN', true], ['Shoot', false], ['Post', false], ['Video', true]]);
    expect(trailOf(last, [idea, last]).stops.map((s) => s.label)).toEqual(['Gone', 'Video']); // its parent binned
    expect(trailOf(idea, [idea]).stops.map((s) => [s.label, s.live])).toEqual([['noise:MCHN', true], ['Shoot', false]]); // its child binned: named by its phase
    expect(trailOf({ ...idea, became: [] }, []).stops.map((s) => s.label)).toEqual(['noise:MCHN', 'Gone']); // no phase to name it by
    expect(trailOf(idea, [idea]).ring).toBe(false);
  });
  it('two pages from one: both, in time order', () => {
    const post = pg('post', 5, { cameFrom: idea.id, cameAs: 'post' });
    const both = [{ ...idea, becamePages: [shoot.id, post.id] }, { ...shoot, becamePages: [], became: [] }, post];
    expect(labels(trailOf(both[0], both))).toEqual(['[noise:MCHN]', 'Shoot', 'Post']);
  });
  it('a loop in the files never runs away', () => {
    const a = pg('aaaa', 1, { cameFrom: '20261202-090000-bbbb', cameAs: 'shoot' });
    const b = pg('bbbb', 2, { cameFrom: a.id, cameAs: 'video' });
    expect(labels(trailOf(a, [a, b]))).toEqual(['Video', '[Shoot]']);
    const self = { ...a, cameFrom: '20261202-090000-cccc' };
    const c = pg('cccc', 2, { cameFrom: self.id });
    expect(labels(trailOf(self, [self, c]))).toEqual(['Made-up cccc', '[Shoot]']);
  });
  it('no page; no scraps', () => {
    expect(trailOf(null, all)).toEqual({ stops: [], ring: false });
    expect(labels(trailOf({ ...idea, becamePages: undefined, became: undefined }, undefined))).toEqual(['[noise:MCHN]']);
  });
});

describe('foldTrail', () => {
  const stops = (n, me) => Array.from({ length: n }, (_, i) => ({ label: `p${i}`, me: i === me }));
  it('all of them when they fit', () => {
    expect(foldTrail(stops(5, 4), true)).toHaveLength(5);
    expect(MOST_SHOWN).toBe(6);
  });
  it('a long line keeps the first, this page and its neighbours; each run of the rest is one "+n"', () => {
    const out = foldTrail(stops(9, 5), true);
    expect(out.map((s) => s.more ? `+${s.more}` : s.label)).toEqual(['p0', '+3', 'p4', 'p5', 'p6', '+2']);
    expect(foldTrail(stops(8, 0), false).map((s) => s.more ? `+${s.more}` : s.label)).toEqual(['p0', 'p1', '+6']);
  });
  it('unfolded on press: all of them', () => expect(foldTrail(stops(9, 5), true, { open: true })).toHaveLength(9));
});

describe('trailHtml', () => {
  it('the other pages open, this page is marked, the ring picks', () => {
    const here = { ...shoot, becamePages: [] };
    const html = trailHtml(here, [idea, here]);
    expect(html).toContain(`data-open="${idea.id}" aria-label="Open noise:MCHN"`);
    expect(html).toContain('<li class="tstop this" aria-current="page">');
    expect(html).toContain('<span class="tname">Shoot</span></span></li>'); // phases kept here: one page, no "this page" (20)
    expect(html).toContain('<li class="tstop plain marked">'); // video and post marked, no page behind
    expect(html).toContain('<li class="tstop plain marked now"><button type="button" class="tstop-in" data-phase-off="post" aria-label="Post: take it off?">'); // a press asks to take it off (12-21) // the last one is what it is now
    expect(html).toContain('<small>now</small></button></li>');
    const bare = trailHtml({ ...here, became: [] }, [idea, here]);
    expect(bare).toContain('<span class="tname">Shoot</span><small>this page</small>');
    expect(html).toContain('data-act="phase" aria-expanded="false"><span class="pad">');
    expect(trailHtml(here, [idea, here], { open: true })).toContain('aria-expanded="true"');
  });
  it('a page that moved on has no ring; a gone page has no link', () => {
    const html = trailHtml(idea, [idea]);
    expect(html).not.toContain('data-act="phase"');
    expect(html).toContain('<li class="tstop plain"><span class="tstop-in"><span class="pad">');
    expect(html).toContain('<span class="tname">Shoot</span>');
  });
  it('a long line folds, and opens on press', () => {
    const chain = [pg('p000', 1, { title: 'Start' })];
    for (let i = 1; i < 8; i += 1) chain.push(pg(`p00${i}`, i + 1, { cameFrom: chain[i - 1].id, cameAs: i % 2 ? 'shoot' : 'video' }));
    expect(trailHtml(chain[7], chain)).toContain('data-trail-more aria-label="5 more"');
    expect(trailHtml(chain[7], chain, { more: true })).not.toContain('data-trail-more');
  });
  it('names are escaped', () => expect(trailHtml(pg('esca', 1, { title: '<b>x</b>' }), [])).not.toContain('<b>x'));
});

describe('in the open page', () => {
  it('a page: the path line, and the choices only once the ring is pressed', () => {
    expect(becameHtml(idea, { scraps: all })).toContain('class="trail"');
    expect(becameHtml(idea, { scraps: all })).not.toContain('class="path');
    const open = becameHtml(news, { scraps: all, open: true });
    expect(open).toContain('<div class="path picks">'); expect(open).toContain('data-became="shoot"');
    expect(open).not.toContain('Came from'); expect(open).not.toContain('class="stop this"');
    expect(becameHtml({ ...news, became: ['zine'] }, { scraps: all, open: true })).toContain('data-became="zine"');
  });
  it('a note keeps its Next phase row; a note marked before handoff 20 shows its path', () => {
    expect(becameHtml(tidy({ ...idea, kind: 'note', became: [] }))).toContain('class="b-second phase-line"');
    expect(becameHtml(tidy({ ...idea, kind: 'note', becamePages: [], became: ['post'] }), { scraps: [] })).toContain('class="trail"');
    const archived = tidy({ ...idea, kind: 'note', becamePages: [], became: ['post'], archived: '2026-12-09T09:00:00.000Z' });
    expect(becameHtml(archived, { scraps: [] })).toContain('class="b-second phase-line"'); // what it became when archived: not a phase
  });
});
