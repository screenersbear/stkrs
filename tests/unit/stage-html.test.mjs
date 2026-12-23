import { describe, expect, it } from 'vitest';
import { MOST_STAGE_DOTS, foldStages, folderStageHtml, stageDot, stageHeadHtml, stageLineHtml } from '../../ui/logic/stage-html.mjs';
import { addStage } from '../../ui/logic/stage-changes.mjs';
import { icon } from '../../ui/logic/icons.mjs';
import { askHtml, namesHtml } from '../../ui/logic/ask-html.mjs';

// Made-up projects and notes only.
const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
const P = { id: '20261121-090000-proj', kind: 'project', title: 'Made-up', made: new Date(Date.UTC(2026, 10, 21, 9)).toISOString(), stages: [] };
const three = addStage(addStage(P, 'Mockups', T(6)), 'Build <it>', T(8));
const FULL = '<i class="st-dot" aria-hidden="true"></i>';
const EMPTY = '<i class="st-dot empty" aria-hidden="true"></i>';
const NOW = '<i class="st-dot now" aria-hidden="true"></i>';
const ADD = `<button type="button" class="ring-btn stage-add" data-stage-add aria-label="New stage">${icon('add', 16)}</button>`;
const many = ['4', '5', '6', '7', '8', '9'].reduce((p, n, i) => addStage(p, n, T(9 + i)), three);

describe('stageDot', () => {
  it('filled when it holds something, a ring when empty, marked where he is', () => {
    expect([stageDot(true, false), stageDot(0, false), stageDot(true, true)]).toEqual([FULL, EMPTY, NOW]);
    expect(stageDot(false, true)).toBe('<i class="st-dot empty now" aria-hidden="true"></i>');
  });
});

describe('foldStages', () => {
  it('up to five, every one', () => { expect(foldStages(5, 0)).toEqual([0, 1, 2, 3, 4]); expect(MOST_STAGE_DOTS).toBe(5); });
  it('more: the first, the one he is on with its neighbors, and the last, a count for each gap', () => {
    expect(foldStages(9, 4)).toEqual([0, { more: 2 }, 3, 4, 5, { more: 2 }, 8]);
    expect(foldStages(9, 0)).toEqual([0, 1, { more: 6 }, 8]);
    expect(foldStages(9, 8)).toEqual([0, { more: 6 }, 7, 8]);
    expect(foldStages(6, 2)).toEqual([0, 1, 2, 3, { more: 1 }, 5]);
  });
});

describe('stageLineHtml', () => {
  const go = (i, name, dot, on = '', span = '') => `<button type="button" class="st-go" data-stage-pick="${i}"${on} aria-label="${name}">${dot}${span}</button>`;
  it('the phone: the name opens the Stages tab, a dot per stage goes there, then the dotted line and the plus', () => {
    expect(stageLineHtml(three, { here: 1, holds: [true, true, false] })).toBe('<div class="stage-line"><button type="button" class="st-name" data-life aria-label="Stage 2 of 3: Mockups. Show the stages"><small class="sh">Stage 2 of 3</small><b>Mockups</b></button>'
      + `<div class="st-dots" role="group" aria-label="Go to a stage">${go(0, 'Stage 1: Started', FULL)}${go(1, 'Stage 2: Mockups', NOW, ' aria-current="true"')}${go(2, 'Stage 3: Build &lt;it&gt;, empty', EMPTY)}</div><span class="st-more" aria-hidden="true"></span>${ADD}</div>`);
  });
  it('the Mac: plain words, and each name beside its dot', () => {
    const html = stageLineHtml(three, { here: 0, holds: [true], mac: true });
    expect(html).toContain('<p class="st-name"><small class="sh">Stage 1 of 3</small><b>Started</b></p>');
    expect(html).toContain(go(2, 'Stage 3: Build &lt;it&gt;, empty', EMPTY, '', '<span>Build &lt;it&gt;</span>'));
  });
  it('too many fold into counts: a press on the phone, words on the Mac', () => {
    expect(stageLineHtml(many, { here: 4 })).toContain('<button type="button" class="st-fold" data-life aria-label="2 more stages">+2</button>');
    expect(stageLineHtml(many, { here: 3 })).toContain('aria-label="1 more stage">+1</button>');
    expect(stageLineHtml(many, { here: 4, mac: true })).toContain('<span class="st-fold">+2</span>');
  });
  it('no stages named: Started, 1 of 1', () => expect(stageLineHtml(P)).toContain('<small class="sh">Stage 1 of 1</small><b>Started</b>'));
});

describe('folderStageHtml', () => {
  it('the dots and the stage he is on', () => expect(folderStageHtml(three, { here: 1, holds: [true, true, false] })).toBe(`<p class="folder-stage">${FULL}${NOW}${EMPTY}<span>Mockups</span></p>`));
  it('no stages: Started', () => expect(folderStageHtml(P)).toBe('<p class="folder-stage"><i class="st-dot empty now" aria-hidden="true"></i><span>Started</span></p>'));
  it('too many: a count', () => expect(folderStageHtml(many, { here: 0 })).toContain('<small class="st-fold">+6</small>'));
});

describe('stageHeadHtml', () => {
  const head = (words, more = '') => `<div class="stage-head"><h3 class="sh rule">${words}</h3>${more}</div>`;
  it('how many are in this stage', () => {
    expect(stageHeadHtml(three, 4)).toBe(head('4 stickers in this stage'));
    expect(stageHeadHtml(three, 1)).toBe(head('1 sticker in this stage'));
    expect(stageHeadHtml(three, 2.7)).toBe(head('2 stickers in this stage'));
  });
  it('none, or a count that is not a number', () => [0, 'x', -3, undefined].forEach((n) => expect(stageHeadHtml(three, n)).toBe(head('Nothing in this stage yet'))));
  it('all stages: the way back to the one he is on', () => {
    expect(stageHeadHtml(three, 7, { all: true, here: 2 })).toBe(head('7 stickers in all stages', '<button type="button" class="b-second stage-all" data-stage-pick="2">Only Build &lt;it&gt;</button>'));
    expect(stageHeadHtml(three, 0, { all: true })).toContain('0 stickers in all stages');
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

describe('names, with no list', () => {
  it('names with no list: nothing', () => expect(namesHtml({ heading: 'x' })).toBe(''));
});
