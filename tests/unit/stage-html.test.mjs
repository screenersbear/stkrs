import { describe, expect, it } from 'vitest';
import { folderStageHtml, shownStages, stageHeadHtml, stagePathHtml } from '../../ui/logic/stage-html.mjs';
import { addStage } from '../../ui/logic/stages.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { icon } from '../../ui/logic/icons.mjs';
import { askHtml, namesHtml } from '../../ui/logic/ask-html.mjs';
import { dotColor, dotSvg, INK } from '../../ui/logic/dots.mjs';

// Made-up projects and notes only.
const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
const P = { id: '20261121-090000-proj', kind: 'project', title: 'Made-up', made: new Date(Date.UTC(2026, 10, 21, 9)).toISOString(), stages: [] };
const three = addStage(addStage(P, 'Mockups', T(6)), 'Build <it>', T(8));
const note = (id, d, more = {}) => ({ id, kind: 'note', shelf: 'Apps', title: '', text: `Made-up ${id.slice(-4)}`, made: T(d), changed: T(d), project: P.id, movedOn: '', archived: '', ...more });
const DOT = '<i class="st-dot" aria-hidden="true"></i>';
const NOW = '<i class="st-dot now" aria-hidden="true"></i>';
const ADD = `<button type="button" class="ring-btn stage-add" data-stage-add aria-label="New stage">${icon('add', 16)}</button>`;

describe('shownStages', () => {
  it('his stages', () => expect(shownStages(three).map((s) => s.name)).toEqual(['Idea', 'Mockups', 'Build <it>']));
  it('none: one Started, from the day the project began', () => expect(shownStages(P)).toEqual([{ name: 'Started', start: P.made }]));
  it('no project: Started with no day', () => expect(shownStages(undefined)).toEqual([{ name: 'Started', start: '' }]));
});

describe('stagePathHtml', () => {
  it('the phone: one button with a dot per stage, the current named, then a dotted line and the plus', () => {
    expect(stagePathHtml(three)).toBe(`<div class="stage-path"><button type="button" class="st-line" data-life aria-label="Stages: stage 3, Build &lt;it&gt;">${DOT}${DOT}${NOW}<span class="st-name"><small class="sh" aria-hidden="true">Stages</small><b>Build &lt;it&gt;</b></span></button><span class="st-more" aria-hidden="true"></span>${ADD}</div>`);
  });
  it('the phone with no stages: Started and the plus', () => {
    expect(stagePathHtml(P)).toContain(`data-life aria-label="Stages: stage 1, Started">${NOW}<span class="st-name"><small class="sh" aria-hidden="true">Stages</small><b>Started</b></span></button>`);
    expect(stagePathHtml(P)).not.toContain('stage-hint'); // the phone's bar has no room for the hint
  });
  // Handoff item 10: the Mac's head has no path; the Stages column is it. The phone keeps its small path.
  it('the phone keeps the plus alone, with no Next stage words and no hint', () => {
    expect(stagePathHtml(three)).not.toContain('Next stage');
    expect(stagePathHtml(three)).not.toContain('stage-hint');
    expect(stagePathHtml(three)).toContain(ADD);
  });
});

describe('folderStageHtml', () => {
  it('the dots and the stage it is in', () => expect(folderStageHtml(three)).toBe(`<p class="folder-stage">${DOT}${DOT}${NOW}<span>Build &lt;it&gt;</span></p>`));
  it('no stages: Started', () => expect(folderStageHtml(P)).toBe(`<p class="folder-stage">${NOW}<span>Started</span></p>`));
  it('one dot per stage, however many', () => expect(folderStageHtml(addStage(three, 'Out', T(9))).match(/st-dot/g)).toHaveLength(4));
});

describe('stageHeadHtml', () => {
  it('Stage n and the count, the name big, and All stages', () => {
    expect(stageHeadHtml(three, 1, 4)).toBe(`<div class="shelf-head stage-head">${dotSvg({ color: INK, cut: 'full' }, 30)}`
      + '<p class="shelf-head-name"><span class="sh">Stage 2 · 4 stickers</span><b>Mockups</b></p>'
      + `<button type="button" class="shelf-head-clear" data-stage-pick=""><span class="sh">All stages</span><span class="ring-btn" aria-hidden="true">${icon('close')}</span></button></div>`);
  });
  it('one sticker, and a count that is not a number', () => {
    expect(stageHeadHtml(three, 0, 1)).toContain('Stage 1 · 1 sticker</span>');
    expect(stageHeadHtml(three, 0, 'x')).toContain('Stage 1 · 0 stickers</span>');
    expect(stageHeadHtml(three, 0, -3)).toContain('Stage 1 · 0 stickers</span>');
    expect(stageHeadHtml(three, 2, 2.7)).toContain('Build &lt;it&gt;</b>');
  });
  it('an empty stage says so, and where the earlier ones are (handoff 17)', () => {
    expect(stageHeadHtml(three, 2, 0)).toContain('All stages</span><span class="ring-btn" aria-hidden="true">' + icon('close') + '</span></button><p class="stage-empty">Nothing in this stage yet.<br>Earlier stages are <span class="on-right">on the right</span><span class="below">below</span>.</p></div>');
    expect(stageHeadHtml(three, 2, 0, { phone: true })).toContain('Earlier stages are in Stages.</p>');
    expect(stageHeadHtml(three, 0, 0)).toContain('<p class="stage-empty">Nothing in this stage yet.</p>');
    expect(stageHeadHtml(three, 1, 3)).not.toContain('stage-empty');
  });
  it('nothing for a stage that is not there', () => {
    expect(stageHeadHtml(three, 9, 1)).toBe('');
    expect(stageHeadHtml(P, 0, 1)).toBe('');
  });
});

describe('the names he has used, under New stage', () => {
  it('a heading, then each name as a button that puts itself in the box', () => {
    expect(namesHtml({ heading: 'Names you have used', items: ['Mockups', 'With <Code>'] })).toBe('<h3 class="ask-sh" id="ask-names">Names you have used</h3><div class="ask-names" role="group" aria-labelledby="ask-names"><button type="button" class="ask-name" data-fill="Mockups">Mockups</button><button type="button" class="ask-name" data-fill="With &lt;Code&gt;">With &lt;Code&gt;</button></div>');
  });
  it('no names: nothing', () => {
    expect(namesHtml(null)).toBe('');
    expect(namesHtml({ heading: 'x', items: [] })).toBe('');
    expect(namesHtml({ items: ['A'] })).toContain('id="ask-names"></h3>');
  });
  it('sit under the box in the popup', () => {
    const html = askHtml({ title: 'New stage', field: { label: 'Name', oneLine: true }, names: { heading: 'Names you have used', items: ['Out'] }, yes: 'Start stage' });
    expect(html.indexOf('id="ask-text"')).toBeLessThan(html.indexOf('data-fill="Out"'));
    expect(html.indexOf('data-fill="Out"')).toBeLessThan(html.indexOf('Start stage'));
    expect(askHtml({ title: 'x' })).not.toContain('ask-names');
  });
});

describe('stage screens, to the letter', () => {
  const two = addStage(P, 'Mockups', T(6));
  it('the head over one stage: a full ink dot', () => {
    expect(stageHeadHtml(two, 1, 0)).toContain(dotSvg({ color: INK, cut: 'full' }, 30));
  });
  it('names with no list: nothing', () => expect(namesHtml({ heading: 'x' })).toBe(''));
});
