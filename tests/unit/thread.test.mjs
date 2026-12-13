// A THREAD OF PAGES (handoff item 12): a Next phase can make a page of its own, joined to the first by plain header
// lines. Made-up pages only.
import { describe, expect, it } from 'vitest';
import { aOf, linksOf, pageName, phaseOf, phasePage, theOf, threadFeet, threadOf } from '../../ui/logic/thread.mjs';
import { entriesOf } from '../../ui/logic/page-log.mjs';

const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h));
const pg = (id, d, more = {}) => ({
  id, kind: 'page', title: '', text: `Made-up ${id}`, shelf: 'Ideas', sortedBy: '', made: T(d).toISOString(), changed: T(d).toISOString(),
  pinned: false, movedOn: '', archived: '', became: [], becamePages: [], cameFrom: '', cameAs: '', project: '', place: 0, from: 'mac', ...more,
});
const idea = pg('idea', 1, { title: 'noise:MCHN', project: 'proj' });
const fixed = () => 0.5;

describe('phaseOf, theOf, aOf, pageName', () => {
  it('the first page is the idea', () => { expect(phaseOf(idea)).toBe('Idea'); expect(theOf(idea)).toBe('the idea'); });
  it('a page made for a phase is that phase', () => expect(phaseOf({ cameAs: 'app change' })).toBe('App change'));
  it('nothing reads as the idea', () => expect(phaseOf(null)).toBe('Idea'));
  it('a or an, lower case', () => { expect(aOf('shoot')).toBe('a shoot'); expect(aOf('app change')).toBe('an app change'); });
  it('his own words as they are', () => expect(aOf('zine')).toBe('zine'));
  it('a name: title, else first line, never the log', () => {
    expect(pageName(idea)).toBe('noise:MCHN');
    expect(pageName(pg('x', 1, { text: 'First line\nmore\n\n## Log\n\n### 2026-12-01 09:00 (+00:00)\nold' }))).toBe('First line');
  });
  it('an empty page, or none', () => { expect(pageName(pg('x', 1, { text: '' }))).toBe('A page'); expect(pageName(undefined)).toBe('A page'); });
});

describe('phasePage', () => {
  const { page, child } = phasePage(idea, 'shoot', [idea], { date: T(3), random: fixed, words: '  star/noise box  ', offset: 0 });
  it('names the new page after the first, with the phase', () => expect(child.title).toBe('noise:MCHN [shoot]'));
  it('joins them both ways', () => {
    expect(child.cameFrom).toBe('idea'); expect(child.cameAs).toBe('shoot'); expect(page.becamePages).toEqual([child.id]);
  });
  it('the first page is marked, nothing moves out of it', () => {
    expect(page.became).toEqual(['shoot']); expect(page.text).toBe(idea.text); expect(page.changed).toBe(T(3).toISOString());
  });
  it('same shelf and project, a page from the same place', () => {
    expect(child).toMatchObject({ kind: 'page', shelf: 'Ideas', project: 'proj', from: 'mac', made: T(3).toISOString() });
  });
  it('his words are the writing, and the log starts with them', () => {
    expect(child.text.startsWith('star/noise box')).toBe(true);
    expect(entriesOf(child.text)).toMatchObject([{ app: true, text: 'Started from the idea.\nstar/noise box' }]);
  });
  it('no words: only the log line', () => {
    const made = phasePage(idea, 'video', [idea], { date: T(3), random: fixed, offset: 0, words: null }).child;
    expect(entriesOf(made.text)).toMatchObject([{ app: true, text: 'Started from the idea.' }]);
  });
  it('a page from a shoot says so, and a long name is cut', () => {
    const shoot = pg('s', 2, { title: 'x'.repeat(130), cameAs: 'shoot', cameFrom: 'idea', becamePages: ['old'] });
    const out = phasePage(shoot, 'video', [shoot], { date: T(4), random: fixed, offset: 0, from: 'phone' });
    expect(out.child.title).toHaveLength(120); expect(out.child.from).toBe('phone');
    expect(entriesOf(out.child.text)[0].text).toBe('Started from the shoot.');
    expect(out.page.becamePages).toEqual(['old', out.child.id]);
  });
  it('a page with no project or becamePages yet', () => {
    const bare = { ...pg('b', 1), project: undefined, becamePages: undefined };
    const out = phasePage(bare, 'post', [], { date: T(2), random: fixed, offset: 0 });
    expect(out.child.project).toBe(''); expect(out.page.becamePages).toEqual([out.child.id]);
  });
});

describe('threadOf', () => {
  const shoot = pg('shoot', 2, { cameFrom: 'idea', cameAs: 'shoot' });
  const video = pg('video', 3, { cameFrom: 'shoot', cameAs: 'video' });
  const all = [{ ...idea, becamePages: ['shoot'] }, shoot, video, pg('other', 4)];
  it('read from either end, newest first', () => {
    expect(threadOf(all, idea).map((p) => p.id)).toEqual(['video', 'shoot', 'idea']);
    expect(threadOf(all, video).map((p) => p.id)).toEqual(['video', 'shoot', 'idea']);
  });
  it('a page on its own', () => expect(threadOf(all, all[3]).map((p) => p.id)).toEqual(['other']));
  it('an archived page leaves the thread', () => {
    const put = all.map((p) => (p.id === 'shoot' ? { ...p, archived: T(5).toISOString() } : p));
    expect(threadOf(put, idea).map((p) => p.id)).toEqual(['idea']);
    expect(threadOf(put, video).map((p) => p.id)).toEqual(['video']);
  });
  it('a page seen twice counts once', () => {
    const twice = [...all, { ...video }];
    expect(threadOf(twice, idea).map((p) => p.id)).toEqual(['video', 'shoot', 'idea']);
  });
  it('a loop in the files never runs away', () => {
    const a = pg('a', 1, { cameFrom: 'b' }); const b = pg('b', 2, { cameFrom: 'a' });
    expect(threadOf([a, b], a).map((p) => p.id).sort()).toEqual(['a', 'b']);
  });
  it('no page, or no scraps', () => { expect(threadOf(all, null)).toEqual([]); expect(threadOf(null, idea)).toEqual([idea]); });
});

describe('linksOf', () => {
  const shoot = pg('shoot', 2, { cameFrom: 'idea', cameAs: 'shoot' });
  it('where it came from and what it became', () => {
    expect(linksOf(shoot, [idea, shoot])).toEqual({ came: { id: 'idea', name: 'noise:MCHN', live: true }, became: [] });
    expect(linksOf({ ...idea, becamePages: ['shoot'] }, [idea, shoot])).toEqual({ came: null, became: [{ id: 'shoot', what: 'shoot', live: true }] });
  });
  it('archived or binned: kept as a plain line', () => {
    expect(linksOf(shoot, [{ ...idea, archived: 'x' }]).came).toEqual({ id: 'idea', name: 'noise:MCHN', live: false });
    expect(linksOf(shoot, []).came).toEqual({ id: 'idea', name: '', live: false });
    expect(linksOf({ ...idea, becamePages: ['gone'] }, []).became).toEqual([{ id: 'gone', what: '', live: false }]);
  });
  it('a page in no thread, or none', () => {
    expect(linksOf(idea, [idea])).toEqual({ came: null, became: [] });
    expect(linksOf(undefined, null)).toEqual({ came: null, became: [] });
  });
});

describe('threadFeet', () => {
  const shoot = pg('shoot', 2, { cameFrom: 'idea', cameAs: 'shoot', becamePages: ['video'] });
  const video = pg('video', 3, { cameFrom: 'shoot', cameAs: 'app change' });
  const all = [{ ...idea, becamePages: ['shoot'] }, shoot, video, pg('alone', 4)];
  it('became and from, on each card of the thread', () => {
    const feet = threadFeet(all);
    expect(feet.get('idea')).toBe('became a shoot');
    expect(feet.get('shoot')).toBe('became an app change · from the idea');
    expect(feet.get('video')).toBe('from the shoot');
    expect(feet.has('alone')).toBe(false);
  });
  it('an archived page is left off', () => {
    const put = all.map((p) => (p.id === 'shoot' ? { ...p, archived: 'x' } : p));
    expect(threadFeet(put).has('idea')).toBe(false); expect(threadFeet(put).has('video')).toBe(false);
  });
  it('no scraps, or a note with no thread fields', () => {
    expect(threadFeet(undefined).size).toBe(0); expect(threadFeet([{ id: 'n' }]).size).toBe(0);
  });
});
