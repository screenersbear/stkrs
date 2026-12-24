// KEEP IT HERE (handoff 20): a Next phase keeps the idea in one note. A small note becomes a page in place, its log
// gains a dated part per phase, the card says what it is now, and taking a phase off folds its part back. Made-up
// notes only.
import './_clock.mjs';
import { describe, expect, it } from 'vitest';
import { keepHere, keptHere, phaseParts, phasesNow, takeOff, withPhaseLines } from '../../ui/logic/thread.mjs';
import { phaseLogHtml, threadLogHtml } from '../../ui/logic/thread-html.mjs';
import { addUpdate, entriesOf, updateCount, wordsOfPage } from '../../ui/logic/page-log.mjs';
import { footOf, cardHtml } from '../../ui/logic/card-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const D = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h));
const mk = (id, more = {}) => tidy({ id: `20261201-090000-${id}`, kind: 'note', made: D(1).toISOString(), changed: D(1).toISOString(), shelf: 'Ideas', text: 'the doubt\nsoon as you have a good idea', ...more });
const line = mk('line');

describe('keepHere', () => {
  it('a line becomes a page in place: same id, writing untouched, started-as and phase lines in its log', () => {
    const kept = keepHere(line, 'newsletter', { date: D(13), offset: 0 });
    expect(kept.id).toBe(line.id);
    expect(kept.kind).toBe('page');
    expect(kept.became).toEqual(['newsletter']);
    expect(wordsOfPage(kept.text)).toBe(line.text);
    expect(entriesOf(kept.text).map((e) => [e.at, e.app, e.text])).toEqual([
      ['2026-12-13 09:00 (+00:00)', true, 'Next phase: a newsletter'],
      ['2026-12-01 09:00 (+00:00)', true, 'Started as a line: the doubt'],
    ]);
    expect(kept.changed).toBe(D(13).toISOString());
  });
  it('points and a checklist say so; a page stays the page it is, with only the phase line', () => {
    expect(keepHere(mk('ptss', { kind: 'points', text: '- one\n- two' }), 'video', { date: D(13), offset: 0 }).text).toContain('Started as points: ');
    expect(keepHere(mk('chkl', { kind: 'list', text: '- [ ] tape' }), 'shoot', { date: D(13), offset: 0 }).text).toContain('Started as a checklist: ');
    const page = mk('page', { kind: 'page', text: 'Manifesto' });
    const kept = keepHere(page, 'post', { date: D(13), offset: 0 });
    expect(entriesOf(kept.text).map((e) => e.text)).toEqual(['Next phase: a post']);
    expect(wordsOfPage(kept.text)).toBe('Manifesto');
  });
  it('a second phase adds its line on the same page; the same phase again changes nothing', () => {
    const one = keepHere(line, 'newsletter', { date: D(13), offset: 0 });
    const two = keepHere(one, 'video', { date: D(14), offset: 0 });
    expect(two.became).toEqual(['newsletter', 'video']);
    expect(entriesOf(two.text).filter((e) => /^Next phase/.test(e.text))).toHaveLength(2);
    expect(keepHere(two, 'video', { date: D(15) })).toBe(two);
    expect(keepHere(two, '  ', { date: D(15) })).toBe(two);
  });
  it('bad input: a note with no text or no date made still keeps', () => {
    const bare = keepHere({ ...line, text: undefined, made: 'soon', title: '' }, 'post', { date: D(13), offset: 0 });
    expect(bare.kind).toBe('page');
    expect(entriesOf(bare.text).map((e) => e.text)).toEqual(['Next phase: a post', 'Started as a line:']);
    expect(keepHere({ ...line, kind: 'odd' }, 'post', { date: D(13), offset: 0 }).text).toContain('Started as a note: the doubt');
  });
});

describe('takeOff', () => {
  const two = keepHere(keepHere(line, 'newsletter', { date: D(13), offset: 0 }), 'video', { date: D(14), offset: 0 });
  it('the phase leaves the path and its line goes; updates stay; it stays a page', () => {
    const withNews = { ...two, text: addUpdate(two.text, { words: 'drafted it' }, D(14, 12), 0) };
    const off = takeOff(withNews, 'video', D(15).toISOString());
    expect(off.became).toEqual(['newsletter']);
    expect(off.kind).toBe('page');
    expect(entriesOf(off.text).map((e) => e.text)).toEqual(['drafted it', 'Next phase: a newsletter', 'Started as a line: the doubt']);
  });
  it('an old mark with no line just leaves the path; a phase it does not have changes nothing', () => {
    const old = mk('oldd', { became: ['post'] });
    expect(takeOff(old, 'post', D(15).toISOString())).toEqual({ ...old, became: [], changed: D(15).toISOString() });
    expect(takeOff(old, 'video', D(15).toISOString())).toBe(old);
  });
});

describe('keptHere', () => {
  it('every mark but those with a page of their own and a page\'s own phase', () => {
    const idea = mk('idea', { kind: 'page', became: ['shoot', 'post'] });
    const child = mk('kidd', { kind: 'page', cameFrom: idea.id, cameAs: 'shoot', became: ['shoot', 'video'] });
    expect(keptHere(idea, [idea, child])).toEqual(['post']);
    expect(keptHere(child, [idea, child])).toEqual(['video']);
    expect(keptHere(null, null)).toEqual([]);
    expect(keptHere(idea, undefined)).toEqual(['shoot', 'post']);
  });
});

describe('phaseParts', () => {
  const two = keepHere(keepHere(line, 'newsletter', { date: D(13), offset: 0 }), 'video', { date: D(14), offset: 0 });
  const busy = { ...two, text: addUpdate(addUpdate(two.text, { words: 'idea talk' }, D(5), 0), { words: 'cut it' }, D(14, 12), 0) };
  it('newest first, one per phase, each update in the part current when it was written', () => {
    const parts = phaseParts(busy, [busy]);
    expect(parts.map((p) => [p.n, p.name, p.now])).toEqual([[3, 'Video', true], [2, 'Newsletter', false], [1, 'Idea', false]]);
    expect(parts[0].entries.map((x) => x.e.text)).toEqual(['cut it']);
    expect(parts[1].entries).toEqual([]);
    expect(parts[2].entries.map((x) => x.e.text)).toEqual(['idea talk', 'Started as a line: the doubt']);
    expect(parts[0].end).toBeNull();
    expect(parts[2].end).toBe(parts[1].start);
  });
  it('"Started as" always sits in the first part, even kept the same minute it was made', () => {
    const fresh = keepHere({ ...line, made: D(13).toISOString() }, 'post', { date: D(13), offset: 0 });
    const parts = phaseParts(fresh, [fresh]);
    expect(parts[1].entries.map((x) => x.e.text)).toEqual(['Started as a line: the doubt']);
    expect(parts[0].entries).toEqual([]);
  });
  it('each update keeps its place in the file, so its box and x still work', () => {
    const parts = phaseParts(busy, [busy]);
    expect(entriesOf(busy.text)[parts[0].entries[0].i].text).toBe('cut it');
  });
  it('an old mark with no line starts on the day it was last changed; nothing kept: no parts', () => {
    const old = mk('oldd', { kind: 'page', became: ['post'], changed: D(9).toISOString(), text: addUpdate('Made-up', { words: 'early' }, D(3), 0) });
    const parts = phaseParts(old, [old]);
    expect(parts.map((p) => p.name)).toEqual(['Post', 'Idea']);
    expect(parts[0].start).toBe(D(9).getTime());
    expect(parts[1].entries.map((x) => x.e.text)).toEqual(['early']);
    expect(phaseParts(line, [line])).toEqual([]);
    expect(phaseParts(null, [])).toEqual([]);
  });
  it('bad dates fall back: a made time that is not a date, an update with no time', () => {
    const odd = { ...mk('oddd', { kind: 'page', became: ['post'], made: 'x', changed: 'y' }), text: 'w\n\n## Log\n\n### soon\nlost' };
    const parts = phaseParts(odd, [odd]);
    expect(parts.map((p) => [p.name, p.start])).toEqual([['Post', 0], ['Idea', 0]]);
  });
});

describe('phasesNow and the card', () => {
  it('what a page is now, from its last phase kept here', () => {
    const kept = keepHere(line, 'newsletter', { date: D(13), offset: 0 });
    const small = mk('small', { became: ['post'] }); // a small note marked before: no "Page" foot to add it to
    expect([...phasesNow([kept, small, line, null].filter(Boolean))]).toEqual([[kept.id, 'a newsletter']]);
    expect(phasesNow(undefined).size).toBe(0);
    const idea = mk('idea', { kind: 'page', became: ['shoot'] });
    const kid = mk('kidd', { kind: 'page', cameFrom: idea.id, cameAs: 'shoot' });
    expect(phasesNow([idea, kid]).has(idea.id)).toBe(false); // its own page: the thread feet say "became a shoot"
  });
  it('the foot reads "Page · now a newsletter", on the card too', () => {
    const kept = keepHere(line, 'newsletter', { date: D(13), offset: 0 });
    expect(footOf(kept, D(20).getTime(), 'a newsletter')).toBe('Page · now a newsletter');
    expect(footOf(kept, D(20).getTime())).toBe('Page · 9 words'); // the phase line is a part's heading, not an update
    expect(cardHtml(kept, D(20).getTime(), { phase: 'a newsletter' })).toContain('Page · now a newsletter');
  });
  it('"Started as" and "Next phase" lines are never counted as updates', () => {
    expect(updateCount(keepHere(line, 'post', { date: D(13), offset: 0 }).text)).toBe(0);
  });
});

describe('phaseLogHtml', () => {
  const kept = keepHere(line, 'newsletter', { date: D(13), offset: 0 });
  it('the parts drawn: Phase 2 · now with the bar, then Phase 1 with its dates and lines', () => {
    const html = phaseLogHtml(kept, [kept]);
    expect(html).toContain('<aside class="page-log phase-log" aria-label="Log"><h3 class="sh">Log · 0 updates</h3>');
    expect(html).toContain('<section class="phase-part now"><p class="sh">Phase 2 · now</p><p class="pp-name">Newsletter</p><p class="pp-when">since 13 Dec</p><form class="log-add"');
    expect(html).toContain('<p class="thread-none">Nothing in this part yet.</p></section>');
    expect(html).toContain('<section class="phase-part"><p class="sh">Phase 1</p><p class="pp-name">Idea</p><p class="pp-when">1 Dec to 13 Dec</p>');
    expect(html).toContain('Started as a line: the doubt');
    expect(html).not.toContain('>Next phase: a newsletter<'); // the part heading is that line
  });
  it('a part on one day shows that day; the bar can say it belongs to the page; updates count', () => {
    const quick = keepHere(keepHere({ ...line, made: D(13, 8).toISOString() }, 'post', { date: D(13, 9), offset: 0 }), 'video', { date: D(13, 10), offset: 0 });
    const withOne = { ...quick, text: addUpdate(quick.text, { words: 'a' }, D(13, 11), 0) };
    const html = phaseLogHtml(withOne, [withOne], { bar: 'Add an update to this page' });
    expect(html).toContain('<p class="pp-when">13 Dec</p>');
    expect(html).toContain('placeholder="Add an update to this page"');
    expect(html).toContain('Log · 1 update');
    expect(html).not.toContain('Nothing in this part yet.');
  });
  it('nothing kept here: nothing drawn', () => expect(phaseLogHtml(line, [line])).toBe(''));
});

describe('withPhaseLines: an update lands in the phase it is written in (2026-12-24)', () => {
  const at = (d) => new Date(Date.UTC(2026, 11, d, 9));
  const old = tidy({ id: '20261201-090000-mark', kind: 'page', made: at(1).toISOString(), changed: at(5).toISOString(), became: ['newsletter', 'post'], text: addUpdate('Words', { words: 'before' }, at(2), 0) });
  it('a phase with no line gets one first, once', () => {
    const ready = withPhaseLines(old, [old], at(9), 0);
    expect(entriesOf(ready.text).map((e) => e.text)).toEqual(['Next phase: a post', 'Next phase: a newsletter', 'before']);
    expect(withPhaseLines(ready, [ready], at(10), 0)).toBe(ready);
    const written = { ...ready, text: addUpdate(ready.text, { words: 'now' }, at(9), 0) };
    const [now, , first] = phaseParts(written, [written]);
    expect(now.entries.map((x) => x.e.text)).toEqual(['now']);
    expect(first.entries.map((x) => x.e.text)).toEqual(['before']);
  });
  it('nothing missing, not a page, or nothing: as it was', () => {
    const plain = { ...old, became: [] };
    expect(withPhaseLines(plain, [plain], at(9), 0)).toBe(plain);
    const note = { ...old, kind: 'note' };
    expect(withPhaseLines(note, [note], at(9), 0)).toBe(note);
    expect(withPhaseLines(undefined, [], at(9), 0)).toBe(undefined);
  });
});

it('a page in a thread shows the phases kept in it, in its part of the log', () => {
  const at = (d) => new Date(Date.UTC(2026, 11, d, 9));
  const first = tidy({ id: '20261201-090000-frst', kind: 'page', made: at(1).toISOString(), title: 'Noche', becamePages: ['20261202-090000-kid1'], became: ['shoot'], text: 'x' });
  const kid = keepHere(tidy({ id: '20261202-090000-kid1', kind: 'page', made: at(2).toISOString(), title: 'Noche [shoot]', cameFrom: first.id, cameAs: 'shoot', text: 'y' }), 'video', { date: at(3), offset: 0 });
  const log = threadLogHtml(kid, [first, kid]);
  expect(log).toContain('Shoot · this page');
  expect(log).toContain('<p class="pp-name">Video</p>');
  expect(log.match(/class="log-add"/g)).toHaveLength(1);
});
