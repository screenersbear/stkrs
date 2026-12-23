// A THREAD OF PAGES, DRAWN (handoff item 12) and the stage offer (12B). Made-up pages and projects only.
import { describe, expect, it } from 'vitest';
import { offerFor, phaseAskHtml, stageOfferHtml, threadLogHtml } from '../../ui/logic/thread-html.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { addStage } from '../../ui/logic/stage-changes.mjs';
import { scrapHtml } from '../../ui/logic/scrap-html.mjs';
import { cardHtml } from '../../ui/logic/card-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h));
const pg = (id, d, more = {}) => tidy({ id: `2026120${d}-090000-${id}`, kind: 'page', made: T(d).toISOString(), changed: T(d).toISOString(), shelf: 'Ideas', text: `Made-up ${id}`, ...more });
const idea = pg('idea', 1, { title: 'noise:MCHN', becamePages: ['20261202-090000-shot'], became: ['shoot'], text: addUpdate('Made-up idea', { words: 'talked about it' }, T(1), 0) });
const shoot = pg('shot', 2, { title: 'noise:MCHN [shoot]', cameFrom: idea.id, cameAs: 'shoot' });
const video = pg('vide', 3, { cameFrom: shoot.id, cameAs: 'video', text: addUpdate(addUpdate('x', { words: 'a' }, T(3), 0), { words: 'b' }, T(4), 0) });
const P = tidy({ id: '20261201-080000-proj', kind: 'project', title: 'Made-up project', made: T(1, 8).toISOString(), text: '' });

describe('phaseAskHtml', () => {
  const sticker = tidy({ id: '20261201-090000-stik', made: T(1).toISOString(), shelf: 'Ideas', text: 'Made-up sticker' });
  const html = phaseAskHtml(sticker, 'shoot');
  const onPage = phaseAskHtml(idea, 'shoot');
  it('says what is happening, in his words', () => {
    expect(html).toContain('This idea is becoming a shoot.');
    expect(html).toContain('Keep it in this note? It stays one piece, and its log starts a Shoot part from today.');
    expect(onPage).toContain('This idea is becoming a shoot.');
    expect(onPage).toContain('A separate new page for the shoot, joined to this one.');
  });
  it('a sticker: Keep it here (main), its own page (second) and Cancel; no Just mark it (handoff 20, 25)', () => {
    expect(html).toContain('<div class="phase-choices"><button type="button" class="b-main phase-keep" data-phase-keep="shoot">Keep it here</button>');
    expect(html).toContain('<button type="button" class="b-second phase-new" data-phase-new="shoot">Give the shoot its own page</button><button type="button" class="b-second phase-cancel" data-phase-cancel>Cancel</button></div>');
    expect(html).not.toContain('phase-mark');
    expect(html).not.toContain('id="phase-words"');
    expect(phaseAskHtml(sticker, 'app change')).toContain('Give the app change its own page');
  });
  it('a page: only a separate new page (main) and Cancel, never Keep it here (handoff 25)', () => {
    expect(onPage).toContain('<div class="phase-choices"><button type="button" class="b-main phase-new" data-phase-new="shoot">New page for the shoot</button><button type="button" class="b-second phase-cancel" data-phase-cancel>Cancel</button></div>');
    expect(onPage).not.toContain('phase-keep');
    expect(phaseAskHtml(undefined, 'shoot')).toContain('phase-keep'); // nothing to go by: a sticker's choices
  });
  it('from a shoot page, an app change', () => expect(phaseAskHtml(shoot, 'app change')).toContain('This shoot is becoming an app change.'));
  it('his own phase words are escaped', () => {
    expect(phaseAskHtml(idea, '<b>zine</b>')).not.toContain('<b>zine');
    expect(phaseAskHtml(sticker, '<b>zine</b>')).not.toContain('<b>zine');
  });
});

describe('threadLogHtml', () => {
  const all = [idea, shoot, video];
  it('the open page\'s updates open, every other page one folded line', () => {
    const log = threadLogHtml(shoot, all);
    expect(log).toContain('Log · the whole thread');
    expect(log).toContain('<span class="sh">Shoot · this page</span><small>from 2 Dec</small>');
    expect(log).toContain('No updates yet.');
    expect(log).toContain(`data-open="${idea.id}" aria-label="Open noise:MCHN"><span class="sh">Idea</span><small>1 Dec · 1 update</small>`);
    expect(log).toContain('<span class="sh">Video</span><small>3 Dec · 2 updates</small>');
    expect(log).toContain('Press a page to open it. Its updates stay there.');
  });
  it('newest page first', () => {
    const log = threadLogHtml(idea, all);
    expect(log.indexOf('Video')).toBeLessThan(log.indexOf('Shoot')); expect(log.indexOf('Shoot')).toBeLessThan(log.indexOf('Idea · this page'));
  });
  it('its own updates as in its log, and one other page by name', () => {
    const log = threadLogHtml(idea, [idea, shoot]);
    expect(log).toContain('talked about it'); expect(log).toContain('data-entry="0"');
    expect(log).toContain('Press Shoot to open that page. Its updates stay there.');
  });
  it('a page in no thread: nothing (its own log shows)', () => {
    expect(threadLogHtml(pg('alon', 4), all)).toBe('');
    expect(threadLogHtml(shoot, [shoot])).toBe('');
  });
});

describe('the stage offer', () => {
  const shootStage = addStage(P, 'Shoot', T(2).toISOString());
  it('offered when the project is on another stage', () => {
    expect(offerFor(P, 'shoot')).toBe(true);
    const html = stageOfferHtml(P, 'shoot');
    expect(html).toContain('This page is a shoot now. The project is still on <b>Started</b>.<br>Start a <b>Shoot</b> stage for Made-up project too?');
    expect(html).toContain('class="b-main offer-yes" data-offer="yes">Start Shoot stage</button>');
    expect(html).toContain('data-offer="no">Not now</button>');
  });
  it('not when the stage already has that name, whatever its case', () => {
    expect(offerFor(shootStage, 'shoot')).toBe(false); expect(offerFor(addStage(P, 'SHOOT', T(2).toISOString()), 'shoot')).toBe(false);
    expect(stageOfferHtml(shootStage, 'shoot')).toBe('');
  });
  it('not when any of its stages has that name, not only the one he is on (29)', () => expect(offerFor(addStage(shootStage, 'Edit', T(3).toISOString()), 'shoot')).toBe(false));
  it('a later phase still asks, and says the stage he is on', () => expect(stageOfferHtml(shootStage, 'video', 'Shoot')).toContain('still on <b>Shoot</b>'));
  it('no project (the main wall), or no phase', () => {
    expect(offerFor(null, 'shoot')).toBe(false); expect(offerFor(P, '')).toBe(false); expect(stageOfferHtml(undefined, 'shoot')).toBe('');
  });
});

describe('in the open page', () => {
  const kid = { ...shoot, project: P.id };
  it('the offer shows under the head, for the project the page is in', () => {
    const html = scrapHtml(kid, { offer: { project: P.id, what: 'shoot' }, scraps: [P, idea, kid] });
    expect(html).toContain('class="stage-offer"'); expect(html).toContain('for Made-up project too?');
  });
  it('no offer when the project is gone', () => expect(scrapHtml(kid, { offer: { project: P.id, what: 'shoot' }, scraps: [kid] })).not.toContain('stage-offer'));
  it('the ask, the phase path and the thread log', () => {
    const html = scrapHtml(idea, { ask: 'video', scraps: [idea, shoot] });
    expect(html).toContain('class="phase-ask"'); expect(html).toContain('class="trail"'); expect(html).toContain('thread-log');
  });
  it('a page alone keeps its own log', () => expect(scrapHtml(pg('alon', 4), { scraps: [] })).not.toContain('thread-log'));
});

describe('on its card', () => {
  it('the thread words join the foot, and a dotted route joins it to the page it came from', () => {
    const card = cardHtml(shoot, T(5).getTime(), { thread: 'from the idea' });
    expect(card).toContain('from the idea'); expect(card).toContain(`data-grew="${idea.id}"`);
  });
});
