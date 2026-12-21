// UNDO A PHASE (Starky, 2026-12-21: "i accidentally made a page into a video but that's not the case. there needs to be
// a way to undo that"). A phase kept here takes a press on the path and asks to be taken off; its own page can be
// undone, which unlinks the first page. Made-up notes only.
import { describe, expect, it } from 'vitest';
import { keepHere, phasePage, trailOf, unlinkPage } from '../../ui/logic/thread.mjs';
import { phaseOffHtml, trailHtml } from '../../ui/logic/thread-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { scrapHtml } from '../../ui/logic/scrap-html.mjs';

const D = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h));
const mk = (id, more = {}) => tidy({ id: `20261201-090000-${id}`, kind: 'page', made: D(1).toISOString(), changed: D(1).toISOString(), shelf: 'Ideas', title: 'Made-up page', text: 'made-up words', ...more });
const seq = (...n) => { let i = 0; return () => n[i++ % n.length]; };

describe('trailOf marks', () => {
  it('each phase kept here carries its phase, so a press can take it off', () => {
    const kept = keepHere(keepHere(mk('aaaa'), 'newsletter', { date: D(10), offset: 0 }), 'video', { date: D(11), offset: 0 });
    const marks = trailOf(kept, [kept]).stops.filter((s) => s.mark);
    expect(marks.map((s) => [s.what, s.label, !!s.now])).toEqual([['newsletter', 'Newsletter', false], ['video', 'Video', true]]);
  });
  it('a page of its own is no mark, and has no phase to take off', () => {
    const { page, child } = phasePage(mk('bbbb'), 'shoot', [], { date: D(10), random: seq(0.1, 0.2, 0.3, 0.4) });
    expect(trailOf(page, [page, child]).stops.some((s) => s.what)).toBe(false);
  });
});

describe('the path, drawn', () => {
  const kept = keepHere(keepHere(mk('cccc'), 'newsletter', { date: D(10), offset: 0 }), 'video', { date: D(11), offset: 0 });
  const html = trailHtml(kept, [kept]);
  it('the phase it is now is a button that asks, still reading "now"', () => {
    expect(html).toContain('<li class="tstop plain marked now"><button type="button" class="tstop-in" data-phase-off="video" aria-label="Video: take it off?">');
    expect(html).toMatch(/data-phase-off="video"[^]*<small>now<\/small><\/button>/);
  });
  it('an older phase kept here is a button too, with no "now"', () => {
    expect(html).toMatch(/<li class="tstop plain marked"><button type="button" class="tstop-in" data-phase-off="newsletter"[^>]*>(?:(?!<small>).)*<\/button>/);
  });
  it('a page with no phase has none', () => {
    expect(trailHtml(mk('dddd'), [])).not.toContain('data-phase-off');
  });
  it('his own phase name is escaped', () => {
    const odd = keepHere(mk('eeee'), 'a "zine" <b>', { date: D(10), offset: 0 });
    const out = trailHtml(odd, [odd]);
    expect(out).toContain('data-phase-off="a &quot;zine&quot; &lt;b&gt;"');
    expect(out).not.toContain('<b>');
  });
});

describe('phaseOffHtml', () => {
  it('asks, names the phase, and says the log stays', () => {
    const html = phaseOffHtml(mk('ffff'), 'video');
    expect(html).toContain('Not a video after all?');
    expect(html).toContain("Take Video off this page's path. Every update in its log stays.");
    expect(html).toContain('<button type="button" class="b-main phase-off-yes" data-phase-off-yes="video">Take off Video</button>');
    expect(html).toContain('data-phase-off-no>Keep it</button>');
  });
  it('a note is called a note; no page at all still draws', () => {
    expect(phaseOffHtml(mk('gggg', { kind: 'note' }), 'post')).toContain("this note's path");
    expect(phaseOffHtml(null, 'app change')).toContain('Not an app change after all?');
  });
  it('escapes his own words', () => {
    expect(phaseOffHtml(mk('hhhh'), '<i>x</i>')).not.toContain('<i>');
  });
});

describe('in the open page', () => {
  const kept = keepHere(mk('kkkk'), 'video', { date: D(10), offset: 0 });
  it('the ask shows under the path while he is asked, and not otherwise', () => {
    expect(scrapHtml(kept, { scraps: [kept], off: 'video' })).toContain('Not a video after all?');
    expect(scrapHtml(kept, { scraps: [kept] })).not.toContain('phase-off-yes');
  });
});

describe('unlinkPage', () => {
  const now = D(12).toISOString();
  const { page, child } = phasePage(mk('iiii'), 'video', [], { date: D(10), random: seq(0.5, 0.6, 0.7, 0.8) });
  it('the first page loses the phase and the link to the new page', () => {
    const back = unlinkPage(page, child, now);
    expect(back.became).toEqual([]);
    expect(back.becamePages).toEqual([]);
    expect(back.changed).toBe(now);
    expect(back.text).toBe(page.text);
  });
  it('other phases and other pages stay', () => {
    const more = { ...page, became: ['shoot', 'video'], becamePages: ['20261201-090000-zzzz', child.id] };
    const back = unlinkPage(more, child, now);
    expect(back.became).toEqual(['shoot']);
    expect(back.becamePages).toEqual(['20261201-090000-zzzz']);
  });
  it('already unlinked, or nothing given: as it was', () => {
    const plain = mk('jjjj');
    expect(unlinkPage(plain, child, now)).toBe(plain);
    expect(unlinkPage(null, child, now)).toBe(null);
    expect(unlinkPage(page, null, now)).toBe(page);
  });
  it('a first page with no becamePages line still loses the phase', () => {
    const old = { ...page, becamePages: undefined };
    expect(unlinkPage(old, child, now)).toEqual({ ...old, became: [], becamePages: [], changed: now });
  });
});
