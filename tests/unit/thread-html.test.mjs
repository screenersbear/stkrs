// A THREAD OF PAGES, DRAWN (handoff item 12) and the stage offer (12B). Made-up pages and projects only.
import { describe, expect, it } from 'vitest';
import { offerFor, phaseAskHtml, stageOfferHtml, threadLogHtml, threadRowHtml } from '../../ui/logic/thread-html.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { addStage } from '../../ui/logic/stages.mjs';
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
  const html = phaseAskHtml(idea, 'shoot');
  it('says what is happening, in his words', () => {
    expect(html).toContain('This idea is becoming a shoot.');
    expect(html).toContain('Give the shoot its own page? This page stays as it is, and the two stay joined.');
  });
  it('two choices and the first words', () => {
    expect(html).toContain('data-phase-new="shoot"><span>New page for the shoot</span>');
    expect(html).toContain('data-phase-mark="shoot">Just mark it</button>');
    expect(html).toContain('id="phase-words"');
    expect(html).toContain('placeholder="First words for the shoot (or leave it)"');
  });
  it('from a shoot page, an app change', () => expect(phaseAskHtml(shoot, 'app change')).toContain('This shoot is becoming an app change.'));
  it('his own phase words are escaped', () => expect(phaseAskHtml(idea, '<b>zine</b>')).not.toContain('<b>zine'));
});

describe('threadRowHtml', () => {
  const all = [idea, shoot, video];
  it('came from and became, each a page to open', () => {
    const row = threadRowHtml(shoot, all);
    expect(row).toContain(`<span class="sh">Came from</span><button type="button" class="thread-link" data-open="${idea.id}">noise:MCHN</button>`);
    expect(threadRowHtml(idea, all)).toContain(`<span class="sh">Became</span><button type="button" class="thread-link" data-open="${shoot.id}">a shoot</button>`);
  });
  it('the chevron still opens the path, and says if it is open', () => {
    expect(threadRowHtml(idea, all)).toContain('data-act="phase" aria-expanded="false"');
    expect(threadRowHtml(idea, all, { open: true })).toContain('aria-expanded="true"');
  });
  it('several became, with a comma', () => {
    const two = { ...idea, becamePages: [shoot.id, video.id] };
    expect(threadRowHtml(two, all)).toContain('a shoot</button><span class="thread-and">,</span>');
  });
  it('archived: a plain line where the link was', () => {
    const put = [{ ...idea, archived: T(5).toISOString() }, shoot];
    expect(threadRowHtml(shoot, put)).toContain('<span class="thread-gone">noise:MCHN</span>');
    expect(threadRowHtml(idea, [idea, { ...shoot, archived: 'x' }])).toContain('<span class="thread-gone">a shoot</span>');
  });
  it('binned: still a line, with no name to give', () => {
    expect(threadRowHtml(shoot, [shoot])).toContain('<span class="thread-gone">a page that is gone</span>');
    expect(threadRowHtml(idea, [idea])).toContain('<span class="thread-gone">a page that is gone</span>');
  });
  it('a page in no thread: nothing, the plain row shows', () => expect(threadRowHtml(pg('alon', 4), all)).toBe(''));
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
    expect(html).toContain('data-offer="yes"><span>Start Shoot stage</span>');
    expect(html).toContain('data-offer="no">Not now</button>');
  });
  it('not when the stage already has that name, whatever its case', () => {
    expect(offerFor(shootStage, 'shoot')).toBe(false); expect(offerFor(addStage(P, 'SHOOT', T(2).toISOString()), 'shoot')).toBe(false);
    expect(stageOfferHtml(shootStage, 'shoot')).toBe('');
  });
  it('a later phase still asks', () => expect(stageOfferHtml(shootStage, 'video')).toContain('still on <b>Shoot</b>'));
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
  it('the ask, the thread row and the thread log', () => {
    const html = scrapHtml(idea, { ask: 'video', scraps: [idea, shoot] });
    expect(html).toContain('class="phase-ask"'); expect(html).toContain('thread-line'); expect(html).toContain('thread-log');
  });
  it('a page alone keeps its own log', () => expect(scrapHtml(pg('alon', 4), { scraps: [] })).not.toContain('thread-log'));
});

describe('on its card', () => {
  it('the thread words join the foot, and a dotted route joins it to the page it came from', () => {
    const card = cardHtml(shoot, T(5).getTime(), { thread: 'from the idea' });
    expect(card).toContain('from the idea'); expect(card).toContain(`data-grew="${idea.id}"`);
  });
});
