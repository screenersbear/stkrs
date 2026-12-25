// THE STAGES PANEL (handoff items 10 and 29): the switch between the stages, and the log of the one he is on or of all.
// Made-up projects and notes only.
import './_clock.mjs';
import { describe, expect, it } from 'vitest';
import { columnOf, isStageLine, projectUpdatesOf, stagesOf } from '../../ui/logic/stage-column.mjs';
import { stageColumnHtml } from '../../ui/logic/stage-column-html.mjs';
import { addStage, plannedStages } from '../../ui/logic/stage-changes.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { addBarHtml } from '../../ui/logic/log-html.mjs';
import { stageDot } from '../../ui/logic/stage-html.mjs';
import { diamondSvg, dotColor, dotSvg, ringSvg } from '../../ui/logic/dots.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h));
const P = { id: '20261201-090000-proj', kind: 'project', title: 'Made-up', made: T(1).toISOString(), stages: [], text: '' };
const note = (id, d, more = {}) => ({ id, kind: 'note', shelf: 'Apps', title: '', text: `Made-up ${id.slice(-4)}`, made: T(d).toISOString(), changed: T(d).toISOString(), project: P.id, movedOn: '', archived: '', ...more });
const upd = (text, words, d, app = false) => addUpdate(text, { words, app }, T(d), 0);
// Written before handoff 10: two updates of his, and the line New stage wrote then.
const oldLog = upd(upd(upd('About it', 'Made-up: booked the studio', 3), 'Next stage: Shoot', 6, true), 'Made-up: shot day one', 7);
const shoot = { ...addStage(P, 'Shoot', T(6).toISOString()), text: oldLog };
const page = note('20261207-090000-page', 5, { kind: 'page', title: 'A page', shelf: 'Video', text: upd(upd('Made-up words', 'first', 5), 'second', 8) });

describe('isStageLine', () => {
  it('the app line New stage wrote', () => expect(isStageLine({ app: true, text: 'Next stage: Shoot' })).toBe(true));
  it('his own words never, even with the same start', () => expect(isStageLine({ app: false, text: 'Next stage: Shoot' })).toBe(false));
  it('other app lines are kept', () => expect(isStageLine({ app: true, text: 'Next phase: a shoot' })).toBe(false));
  it('nothing, or an entry with no text', () => { expect(isStageLine(null)).toBe(false); expect(isStageLine({ app: true })).toBe(false); });
});

describe('stagesOf', () => {
  it('his stages', () => expect(stagesOf(shoot).map((s) => s.name)).toEqual(['Started', 'Shoot']));
  it('none: one Started from the day the project began', () => expect(stagesOf(P)).toEqual([{ name: 'Started', start: P.made }]));
  it('no project: Started with no day', () => expect(stagesOf(undefined)).toEqual([{ name: 'Started', start: '' }]));
});

describe('projectUpdatesOf', () => {
  it('his updates, each with its place in the file, the stage lines left out', () => {
    const list = projectUpdatesOf(shoot);
    expect(list.map((u) => [u.index, u.entry.text])).toEqual([[0, 'Made-up: shot day one'], [2, 'Made-up: booked the studio']]);
    expect(list[0].at).toBe(T(7).getTime());
    expect(list[0].type).toBe('update');
  });
  it('a project with no log, or none at all', () => { expect(projectUpdatesOf(P)).toEqual([]); expect(projectUpdatesOf(null)).toEqual([]); });
});

const said = (s) => s.items.map((x) => (x.type === 'update' ? x.entry.text : x.line));

describe('columnOf', () => {
  it('first to last; what says no stage of its own lands where its date falls', () => {
    const col = columnOf(shoot, [shoot, page]);
    expect(col.map((s) => [s.i, s.name, s.start, s.notes])).toEqual([[0, 'Started', P.made, 1], [1, 'Shoot', T(6).toISOString(), 0]]);
    expect(said(col[1])).toEqual(['A page: second', 'Made-up: shot day one']);
    expect(said(col[0])).toEqual(['A page', 'A page: first', 'Made-up: booked the studio']); // the page and its first update: the same moment
  });
  it('a page that says its stage keeps its updates with it, whatever their dates (29)', () => {
    const col = columnOf(shoot, [shoot, { ...page, stage: shoot.stages[0] }]);
    expect(said(col[0])).toEqual(['A page: second', 'A page', 'A page: first', 'Made-up: booked the studio']);
  });
  it('the line under each name: how many, and since when', () => {
    const two = plannedStages(['Why', 'Look', 'Shoot'], P.made)[1];
    const planned = { ...P, stages: plannedStages(['Why', 'Look', 'Shoot'], P.made), text: addUpdate('', { words: 'hello', stage: two }, T(4), 0) };
    const why = planned.stages[0];
    const words = (scraps) => columnOf(planned, scraps).map((s) => s.words);
    expect(words([])).toEqual(['empty', '1 update · since 4 Dec', 'empty']);
    expect(words([note('20261203-090000-aaaa', 3, { stage: why }), note('20261205-090000-bbbb', 5, { stage: why, kind: 'page' })])[0]).toBe('2 notes · since 3 Dec');
    expect(words([note('20261205-090000-bbbb', 5, { stage: why, kind: 'page' })])[0]).toBe('1 page · since 5 Dec');
    expect(words([note('20261205-090000-bbbb', 5, { stage: two })])[1]).toBe('1 note · since 4 Dec'); // its first thing was the update
  });
  it('no stages: one Started holding everything', () => {
    const col = columnOf({ ...P, text: upd('', 'Made-up: hello', 2) }, [page]);
    expect(col).toHaveLength(1);
    expect(col[0]).toMatchObject({ i: 0, name: 'Started' });
    expect(col[0].items).toHaveLength(4);
  });
  it('an update whose date cannot be read sits in the last stage, on top, and is not its since', () => {
    const text = `${upd('', 'Made-up: dated', 7)}\n\n### 2026-13-40 25:61 (+00:00)\nMade-up: undated`;
    const [, last] = columnOf({ ...shoot, text }, []);
    expect(said(last)).toEqual(['Made-up: undated', 'Made-up: dated']);
    expect(last.words).toBe('2 updates · since 7 Dec');
    const first = '## Log\n\n### 2026-13-40 25:61 (+00:00)\nMade-up: undated\n\n### 2026-12-07 09:00 (+00:00)\nMade-up: dated';
    expect(said(columnOf({ ...shoot, text: first }, [])[1])).toEqual(['Made-up: undated', 'Made-up: dated']);
    expect(columnOf({ ...shoot, text: '## Log\n\n### 2026-13-40 25:61 (+00:00)\nMade-up: undated' }, [])[1].words).toBe('1 update');
  });
  it('no project: nothing; no scraps given: only the project\'s own updates', () => {
    expect(columnOf(null, [])).toEqual([]);
    expect(columnOf(shoot).flatMap((s) => s.items)).toHaveLength(2);
  });
});

describe('stageColumnHtml', () => {
  const RING = ringSvg(12);
  const acts = (i, name) => `<span class="sc-tools"><button type="button" class="b-second" data-stage-rename="${i}" aria-label="Rename ${name}">Rename</button><button type="button" class="b-second" data-stage-delete="${i}" aria-label="Delete ${name}">Delete</button></span>`;
  const words = (cap, name, small) => `<span class="sc-words"><span class="sh">${cap}</span><b>${name}</b><small>${small}</small></span>`;
  const goTo = (pick, dot, text) => `<li class="sc-pick"><button type="button" class="sc-go" data-stage-pick="${pick}">${dot}${text}<span class="b-second">Go to</span></button></li>`;
  const NEW = `<button type="button" class="sc-new" data-stage-add><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span><span>New stage</span></button>`;
  const update = `<li class="sc-row sc-own">${diamondSvg(12)}<textarea class="log-text" data-entry="0" rows="1" aria-label="Project update from 7 Dec · 9:00" placeholder="No words">Made-up: shot day one</textarea>` // a project update: the diamond (handoff 27)
    + `<small class="sc-meta">7 Dec · 9:00</small><button type="button" class="log-drop" data-log="drop" data-entry="0" aria-label="Remove the update from 7 Dec · 9:00">${icon('close', 14)}</button></li>`;

  it('the switch, the bar, then the log of the stage he is on, to the letter', () => {
    expect(stageColumnHtml(shoot, [shoot], { here: 1 })).toBe('<aside class="page-log project-log stage-col" aria-label="Stages"><h3 class="sh">Stages</h3><ol class="sc-switch">'
      + goTo(0, stageDot(true, false), words('Stage 1', 'Started', '1 update · since 3 Dec'))
      + `<li class="sc-pick here" aria-current="true">${stageDot(true, true)}${words('Stage 2 · you are here', 'Shoot', '1 update · since 7 Dec')}${acts(1, 'Shoot')}</li>`
      + goTo(-1, RING, words('Everything', 'All stages', 'the whole project')) + `</ol>${NEW}${addBarHtml('plog-words', 'Add a project update')}`
      + `<div class="sc-stages"><section class="sc-stage"><h4 class="sc-name">Shoot</h4><ul class="sc-rows">${update}</ul></section></div></aside>`);
  });
  it('all stages: the whole project in one run, newest stage first; the one he is on can be gone to', () => {
    const html = stageColumnHtml(shoot, [shoot], { here: 1, all: true });
    expect(html).toContain(`<li class="sc-pick here" aria-current="true">${RING}${words('You are here', 'All stages', 'the whole project')}</li></ol>`);
    expect(html).toContain(goTo(1, stageDot(true, true), words('Stage 2', 'Shoot', '1 update · since 7 Dec')));
    expect(html).not.toContain('data-stage-rename');
    expect([...html.matchAll(/class="sc-name">([^<]+)/g)].map((m) => m[1])).toEqual(['Shoot', 'Started']);
    expect(html).toContain('data-entry="2" rows="1"'); // his update from before Shoot, keeping its place in the file
    expect(html).toContain(`<li class="sc-row sc-began">${RING}<span>Project started</span><small class="sc-meta">1 Dec</small></li></ul>`);
    expect(html).not.toContain('Next stage: Shoot'); // the old line is hidden
  });
  it('notes, pages and page updates are rows that open them, in their shelf color; an update a ring with its day and time', () => {
    const html = stageColumnHtml(shoot, [page, note('20261207-100000-list', 7, { kind: 'list', shelf: 'Lists & errands', text: '- [ ] tape' }), note('20261207-110000-pnts', 7, { kind: 'points', text: 'x' }), note('20261207-120000-note', 7, { kind: 'other' })], { all: true });
    expect(html).toContain(`<li class="sc-row"><button type="button" class="sc-open" data-open="${page.id}" aria-label="A page: second, 8 Dec · 9:00">${RING}<span>second</span><small class="sc-meta">8 Dec · 9:00</small></button></li>`);
    expect(html).toContain(`${dotSvg({ color: dotColor('Lists & errands'), cut: 'half' }, 12)}<span>tape</span><small class="sc-meta">Checklist · 7 Dec</small>`);
    expect(html).toContain(`${dotSvg({ color: dotColor('Video'), cut: 'ring' }, 12)}<span>A page</span><small class="sc-meta">Page · 5 Dec</small>`);
    expect(html).toContain('<small class="sc-meta">Points · 7 Dec</small>');
    expect(html).toContain('<small class="sc-meta">Note · 7 Dec</small>');
  });
  it('one stage: Started, to rename but not delete, and no All stages', () => {
    const html = stageColumnHtml(P, []);
    expect(html).toContain('data-stage-rename="0"');
    expect(html).not.toMatch(/data-stage-(delete|pick)/);
    expect(html).toContain('<ul class="sc-rows"><li class="sc-row sc-began">');
  });
  it('a later stage with nothing in it says so; names are escaped', () => {
    const html = stageColumnHtml(addStage(addStage(P, 'A <b>', T(3).toISOString()), 'C', T(5).toISOString()), [], { here: 1 });
    expect(html).toContain('<p class="sc-empty">Nothing in this stage yet.</p>');
    expect(html).toContain('<h4 class="sc-name">A &lt;b&gt;</h4>');
    expect(html).not.toContain('Project started');
  });
});

describe('the minute a stage begins', () => {
  // A stamp keeps only the minute: an update written just after New stage, in the same minute, is in the new stage.
  it('an update stamped in the minute a stage started lands in that stage', () => {
    const started = addStage(P, 'Shoot', new Date(Date.UTC(2026, 11, 6, 9, 0, 40)).toISOString());
    const pageNote = note('20261206-090000-page', 5, { kind: 'page', title: 'A page', text: upd('Words', 'page word', 6) });
    const col = columnOf({ ...started, text: upd('', 'Made-up: right after', 6) }, [pageNote]);
    expect(said(col[1])).toEqual(['A page: page word', 'Made-up: right after']);
    expect(col[0].items.map((x) => x.line)).toEqual(['A page']); // a note keeps its exact moment
  });
});

describe('one stage shown alone agrees with the column', () => {
  it('a page updated in the minute a stage began shows when that stage is picked', async () => {
    const { idsInStage } = await import('../../ui/logic/stages.mjs');
    const started = addStage(P, 'Shoot', new Date(Date.UTC(2026, 11, 6, 9, 0, 40)).toISOString());
    const pageNote = note('20261206-090000-page', 5, { kind: 'page', title: 'A page', text: upd('Words', 'page word', 6) });
    expect([...idsInStage(started, [pageNote], 1)]).toEqual([pageNote.id]);
  });
});
