import { describe, expect, it } from 'vitest';
import { STAGE_HINT, folderStageHtml, lifeHtml, shownStages, stageHeadHtml, stagePathHtml } from '../../ui/logic/stage-html.mjs';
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
const NEXT = `<button type="button" class="stage-next" data-stage-add><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span><span>Next stage</span></button>`;
const ADD = `<button type="button" class="ring-btn stage-add" data-stage-add aria-label="New stage">${icon('add', 16)}</button>`;

describe('shownStages', () => {
  it('his stages', () => expect(shownStages(three).map((s) => s.name)).toEqual(['Idea', 'Mockups', 'Build <it>']));
  it('none: one Started, from the day the project began', () => expect(shownStages(P)).toEqual([{ name: 'Started', start: P.made }]));
  it('no project: Started with no day', () => expect(shownStages(undefined)).toEqual([{ name: 'Started', start: '' }]));
});

describe('stagePathHtml', () => {
  it('the phone: one button with a dot per stage, the current named, then a dotted line and the plus', () => {
    expect(stagePathHtml(three)).toBe(`<div class="stage-path"><button type="button" class="st-line" data-life aria-label="Life of the project: stage 3, Build &lt;it&gt;">${DOT}${DOT}${NOW}<span class="st-name"><small class="sh" aria-hidden="true">Stages</small><b>Build &lt;it&gt;</b></span></button><span class="st-more" aria-hidden="true"></span>${ADD}</div>`);
  });
  it('the phone with no stages: Started and the plus', () => {
    expect(stagePathHtml(P)).toContain(`data-life aria-label="Life of the project: stage 1, Started">${NOW}<span class="st-name"><small class="sh" aria-hidden="true">Stages</small><b>Started</b></span></button>`);
    expect(stagePathHtml(P)).not.toContain('stage-hint'); // the phone's bar has no room for the hint
  });
  it('the Mac: each stage its own button with its name and start day', () => {
    const html = stagePathHtml(three, { mac: true });
    expect(html.startsWith('<div class="stage-path mac" role="group" aria-label="Stages"><p class="sh stage-label" aria-hidden="true">Stages</p><div class="st-row">')).toBe(true);
    expect(html).toContain(`<button type="button" class="st" data-stage-pick="0" aria-label="Stage 1, Idea: show only it">${DOT}<b>Idea</b><small>21 Nov</small></button>`);
    expect(html).toContain(`data-stage-pick="2" aria-label="Stage 3, Build &lt;it&gt;, now: show only it">${NOW}<b>Build &lt;it&gt;</b><small>8 Dec</small></button>`);
    expect(html.endsWith(`<span class="st-more" aria-hidden="true"></span>${NEXT}</div></div>`)).toBe(true); // real stages: no hint
    expect(html.match(/class="st"/g)).toHaveLength(3);
  });
  // Starky, 2026-12-09: "not totally clear what this does". STAGES over it, Next stage written out, and a hint at first.
  it('the Mac with only the first stage: the hint under the path', () => {
    const html = stagePathHtml(P, { mac: true });
    expect(html.endsWith(`${NEXT}</div><p class="stage-hint">${STAGE_HINT}</p></div>`)).toBe(true);
    expect(STAGE_HINT).toBe('Mark when the project moves on. Press a stage to see only what came in then.');
    expect(stagePathHtml({ ...P, stages: '' }, { mac: true })).toContain('stage-hint');
    expect(stagePathHtml(undefined, { mac: true })).toContain('stage-hint');
  });
  it('Next stage is written out on the Mac only; the phone keeps the plus alone', () => {
    expect(stagePathHtml(three, { mac: true })).toContain('<span>Next stage</span></button>');
    expect(stagePathHtml(three)).not.toContain('Next stage');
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
  it('nothing for a stage that is not there', () => {
    expect(stageHeadHtml(three, 9, 1)).toBe('');
    expect(stageHeadHtml(P, 0, 1)).toBe('');
  });
});

describe('lifeHtml', () => {
  let text = addUpdate('Made-up page', { words: 'the cassette player' }, new Date(T(8, 12)), 0);
  const notes = [note('20261122-090000-aaaa', 1, { made: '2026-11-22T09:00:00.000Z', shelf: 'Lists & errands', kind: 'list' }), note('20261207-090000-bbbb', 7, { kind: 'page', title: 'A page', text })];
  it('newest stage first: its number, name to rename, dates, and what was added', () => {
    const html = lifeHtml(three, notes, { mac: true, name: 'Made-up' });
    expect(html.startsWith('<section class="life mac" aria-label="Life of the project"><div class="life-top"><h2 class="sh">Life of the project</h2>')).toBe(true);
    expect(html).toContain(`<button type="button" class="ring-btn" data-life-close aria-label="Close Life of the project">${icon('close')}</button>`);
    expect(html.indexOf('Build &lt;it&gt;')).toBeLessThan(html.indexOf('>Mockups<'));
    expect(html).toContain(`<li class="life-stage now"><button type="button" class="life-pick" data-stage-pick="2" aria-pressed="false">${NOW}<span class="sh">Stage 3 · now</span></button><button type="button" class="life-name" data-stage-rename="2" aria-label="Rename Build &lt;it&gt;">Build &lt;it&gt;</button><p class="life-span">since 8 Dec</p>`);
    expect(html).toContain('<p class="life-span">6 Dec to 8 Dec · 2 days</p>');
    expect(html).toContain('<span>A page: the cassette player</span><small>8 Dec</small>');
    expect(html).toContain('<span>A page</span><small>7 Dec</small>');
    expect(html).toContain('<li class="life-began"><span>Project started 21 Nov</span></li>');
    expect(html).toContain('<button type="button" class="text-btn life-remove" data-stage-remove="1">Remove</button>');
    expect(html).not.toContain('life-add');
  });
  it('the picked stage is pressed; the armed one asks again', () => {
    const html = lifeHtml(three, notes, { picked: 1, armed: 0 });
    expect(html).toContain('data-stage-pick="1" aria-pressed="true"');
    expect(html).toContain('data-stage-pick="0" aria-pressed="false"');
    expect(html).toContain('data-stage-remove="0" data-armed="true">Sure? Press again</button>');
  });
  it('the phone: a back ring and the project name, Add a stage at the foot', () => {
    const html = lifeHtml(three, notes, { name: 'Made-up <x>' });
    expect(html).toContain('<section class="life" aria-label="Life of the project">');
    expect(html).toContain(`<button type="button" class="ring-btn" data-life-close aria-label="Back to the project">${icon('back')}</button><p class="project-name"><span class="sh">Made-up &lt;x&gt;</span><b>Life of the project</b></p>`);
    expect(html.endsWith(`<button type="button" class="life-add" data-stage-add><span>Add a stage</span><span class="ring-btn" aria-hidden="true">${icon('add')}</span></button></section>`)).toBe(true);
  });
  it('no stages yet: one Started, nothing to rename or remove', () => {
    const html = lifeHtml(P, notes);
    expect(html).toContain(`<p class="life-pick">${NOW}<span class="sh">Stage 1 · now</span></p><p class="life-name">Started</p>`);
    expect(html).not.toContain('data-stage-rename');
    expect(html).not.toContain('data-stage-remove');
  });
  it('things show their kind in their shelf colour; an update a full ink dot', () => {
    const html = lifeHtml(three, notes);
    expect(html).toContain(`data-open="20261122-090000-aaaa">`);
    expect(html).toContain(dotSvg({ color: dotColor('Lists & errands'), cut: 'half' }, 14));
    expect(html).toContain(`${dotSvg({ color: INK, cut: 'full' }, 14)}<span>A page: the cassette player`);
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
  it('the Mac path: the stages side by side, nothing between them', () => {
    expect(stagePathHtml(two, { mac: true })).toContain('</small></button><button type="button" class="st" data-stage-pick="1"');
  });
  it('the head over one stage: a full ink dot', () => {
    expect(stageHeadHtml(two, 1, 0)).toContain(dotSvg({ color: INK, cut: 'full' }, 30));
  });
  it('Life on the Mac, whole', () => {
    const page = note('20261207-090000-page', 7, { kind: 'page', shelf: 'Video', title: 'A page', text: addUpdate('Made-up', { words: 'cut' }, new Date(T(8)), 0) });
    const html = lifeHtml(two, [page], { mac: true });
    const stage2 = `<li class="life-stage now"><button type="button" class="life-pick" data-stage-pick="1" aria-pressed="false">${NOW}<span class="sh">Stage 2 · now</span></button><button type="button" class="life-name" data-stage-rename="1" aria-label="Rename Mockups">Mockups</button><p class="life-span">since 6 Dec</p><ul class="life-things">`
      + `<li class="life-thing"><button type="button" data-open="${page.id}">${dotSvg({}, 14)}<span>A page: cut</span><small>8 Dec</small></button></li>`
      + `<li class="life-thing"><button type="button" data-open="${page.id}">${dotSvg({ color: dotColor('Video'), cut: 'ring' }, 14)}<span>A page</span><small>7 Dec</small></button></li>`
      + '</ul><button type="button" class="text-btn life-remove" data-stage-remove="1">Remove</button></li>';
    const stage1 = `<li class="life-stage"><button type="button" class="life-pick" data-stage-pick="0" aria-pressed="false">${DOT}<span class="sh">Stage 1</span></button><button type="button" class="life-name" data-stage-rename="0" aria-label="Rename Idea">Idea</button><p class="life-span">21 Nov to 6 Dec · 15 days</p><ul class="life-things"><li class="life-began"><span>Project started 21 Nov</span></li></ul><button type="button" class="text-btn life-remove" data-stage-remove="0">Remove</button></li>`;
    expect(html).toBe(`<section class="life mac" aria-label="Life of the project"><div class="life-top"><h2 class="sh">Life of the project</h2><button type="button" class="ring-btn" data-life-close aria-label="Close Life of the project">${icon('close')}</button></div><ol class="life-stages">${stage2}${stage1}</ol></section>`);
  });
  it('nothing picked when not told; no name when not told', () => {
    const html = lifeHtml(two, []);
    expect(html).not.toContain('aria-pressed="true"');
    expect(html).toContain('<p class="project-name"><span class="sh"></span>');
  });
  it('names with no list: nothing', () => expect(namesHtml({ heading: 'x' })).toBe(''));
});
