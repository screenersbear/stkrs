// THE STAGES COLUMN (handoff item 10): one timeline of stages, each with what came in during it, in place of the
// project log and Life of the project. Made-up projects and notes only.
import { describe, expect, it } from 'vitest';
import { columnOf, isStageLine, projectUpdatesOf, stagesOf } from '../../ui/logic/stage-column.mjs';
import { NEXT_STAGE, stageColumnHtml } from '../../ui/logic/stage-column-html.mjs';
import { addStage } from '../../ui/logic/stages.mjs';
import { addUpdate, entriesOf } from '../../ui/logic/page-log.mjs';
import { addBarHtml, entryHtml } from '../../ui/logic/log-html.mjs';
import { dotColor, dotSvg } from '../../ui/logic/dots.mjs';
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
  it('his stages', () => expect(stagesOf(shoot).map((s) => s.name)).toEqual(['Idea', 'Shoot']));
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

describe('columnOf', () => {
  it('newest stage first; each update lands in the stage its date falls in', () => {
    const col = columnOf(shoot, [shoot, page]);
    expect(col.map((s) => [s.i, s.name, s.now])).toEqual([[1, 'Shoot', true], [0, 'Idea', false]]);
    expect(col[0].items.map((x) => x.type === 'update' ? x.entry.text : x.line)).toEqual(['A page: second', 'Made-up: shot day one']);
    expect(col[1].items.map((x) => x.type === 'update' ? x.entry.text : x.line)).toEqual(['A page', 'A page: first', 'Made-up: booked the studio']); // the page and its first update: the same moment
    expect(col[0].span).toBe('since 6 Dec');
    expect(col[1].span).toBe('1 Dec to 6 Dec · 5 days');
    expect(col[1].end).toBe(T(6).toISOString());
  });
  it('no stages: one Started holding everything', () => {
    const col = columnOf({ ...P, text: upd('', 'Made-up: hello', 2) }, [page]);
    expect(col).toHaveLength(1);
    expect(col[0]).toMatchObject({ i: 0, name: 'Started', now: true });
    expect(col[0].items).toHaveLength(4);
  });
  it('four stages, each with only its own', () => {
    const four = ['A', 'B', 'C'].reduce((p, n, k) => addStage(p, n, T(3 + 2 * k).toISOString()), P);
    const col = columnOf({ ...four, text: upd(upd('', 'in B', 4), 'in C', 6) }, []);
    expect(col.map((s) => s.name)).toEqual(['C', 'B', 'A', 'Idea']);
    expect(col.map((s) => s.items.map((x) => x.entry.text))).toEqual([[], ['in C'], ['in B'], []]);
  });
  it('an update whose date cannot be read sits in the current stage, on top', () => {
    const text = `${upd('', 'Made-up: dated', 7)}\n\n### 2026-13-40 25:61 (+00:00)\nMade-up: undated`;
    const col = columnOf({ ...shoot, text }, []);
    expect(col[0].items.map((x) => x.entry.text)).toEqual(['Made-up: undated', 'Made-up: dated']);
    const first = `## Log\n\n### 2026-13-40 25:61 (+00:00)\nMade-up: undated\n\n### 2026-12-07 09:00 (+00:00)\nMade-up: dated`;
    expect(columnOf({ ...shoot, text: first }, [])[0].items.map((x) => x.entry.text)).toEqual(['Made-up: undated', 'Made-up: dated']);
  });
  it('no project: nothing; no scraps given: only the project\'s own updates', () => {
    expect(columnOf(null, [])).toEqual([]);
    expect(columnOf(shoot).flatMap((s) => s.items)).toHaveLength(2);
  });
});

describe('stageColumnHtml', () => {
  const NOW = '<i class="st-dot now" aria-hidden="true"></i>';
  const DOT = '<i class="st-dot" aria-hidden="true"></i>';
  it('Stages over the bar, then the newest stage, to the letter', () => {
    const html = stageColumnHtml(shoot, [shoot]);
    const entries = entriesOf(shoot.text);
    expect(html.startsWith(`<aside class="page-log project-log stage-col" aria-label="Stages"><h3 class="sh">Stages</h3>${addBarHtml('plog-words')}<ol class="sc-stages">`)).toBe(true);
    expect(html).toContain(`<li class="sc-stage now"><button type="button" class="sc-pick" data-stage-pick="1" aria-pressed="false" aria-label="Stage 2 · now, Shoot: show only it">${NOW}<span class="sh">Stage 2 · now</span></button>`
      + '<button type="button" class="sc-name" data-stage-rename="1" aria-label="Rename Shoot">Shoot</button>'
      + `<div class="sc-now"><p class="sc-when">Started · 6 Dec</p>${NEXT_STAGE}</div><ol class="log-list">${entryHtml(entries[0], 0)}</ol>`
      + '<button type="button" class="text-btn sc-remove" data-stage-remove="1">Remove stage</button></li>');
    expect(html).toContain(`<li class="sc-stage"><button type="button" class="sc-pick" data-stage-pick="0" aria-pressed="false" aria-label="Stage 1, Idea: show only it">${DOT}<span class="sh">Stage 1</span></button>`);
    expect(html).toContain(`<p class="sc-when">1 Dec to 6 Dec · 5 days</p><ol class="log-list">${entryHtml(entries[2], 2)}</ol><p class="sc-began">Project started 1 Dec</p>`);
    expect(html).not.toContain('Next stage: Shoot'); // the old line is hidden
    expect(html.match(/data-stage-add/g)).toHaveLength(1); // Next stage only beside the current one
    expect(NEXT_STAGE).toBe(`<button type="button" class="stage-next" data-stage-add><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span><span>Next stage</span></button>`);
  });
  it('notes, pages and page updates are rows that open them, in their shelf colour; an update a full ink dot', () => {
    const html = stageColumnHtml(shoot, [page, note('20261207-100000-list', 7, { kind: 'list', shelf: 'Lists & errands', text: '- [ ] tape' })]);
    expect(html).toContain(`<li class="log-entry sc-thing"><div class="log-head"><p class="log-when">8 Dec</p></div><button type="button" class="sc-open" data-open="${page.id}">${dotSvg({}, 14)}<span>A page: second</span></button></li>`);
    expect(html).toContain(`${dotSvg({ color: dotColor('Lists & errands'), cut: 'half' }, 14)}<span>Checklist</span>`);
    expect(html).toContain(`${dotSvg({ color: dotColor('Video'), cut: 'ring' }, 14)}<span>A page</span>`);
  });
  it('the picked stage is pressed; the armed one asks again', () => {
    const html = stageColumnHtml(shoot, [], { picked: 0, armed: 1 });
    expect(html).toContain('data-stage-pick="0" aria-pressed="true"');
    expect(html).toContain('data-stage-remove="1" data-armed="true">Sure? Press again</button>');
  });
  it('no stages: Started, with nothing to rename, pick or remove, and Next stage beside it', () => {
    const html = stageColumnHtml(P, []);
    expect(html).toContain(`<li class="sc-stage now"><p class="sc-pick">${NOW}<span class="sh">Stage 1 · now</span></p><p class="sc-name">Started</p><div class="sc-now"><p class="sc-when">Started · 1 Dec</p>${NEXT_STAGE}</div><p class="sc-began">Project started 1 Dec</p></li>`);
    expect(html).not.toMatch(/data-stage-(pick|rename|remove)/);
  });
  it('a later stage with nothing in it says so; names are escaped', () => {
    const html = stageColumnHtml(addStage(addStage(P, 'A <b>', T(3).toISOString()), 'C', T(5).toISOString()), []);
    expect(html).toContain('<p class="sc-empty">Nothing came in yet.</p>');
    expect(html).toContain('>A &lt;b&gt;</button>');
  });
});

describe('the minute a stage begins', () => {
  // A stamp keeps only the minute: an update written just after New stage, in the same minute, is in the new stage.
  it('an update stamped in the minute a stage started lands in that stage', () => {
    const started = addStage(P, 'Shoot', new Date(Date.UTC(2026, 11, 6, 9, 0, 40)).toISOString());
    const pageNote = note('20261206-090000-page', 5, { kind: 'page', title: 'A page', text: upd('Words', 'page word', 6) });
    const col = columnOf({ ...started, text: upd('', 'Made-up: right after', 6) }, [pageNote]);
    expect(col[0].items.map((x) => x.type === 'update' ? x.entry.text : x.line)).toEqual(['A page: page word', 'Made-up: right after']);
    expect(col[1].items.map((x) => x.line)).toEqual(['A page']); // a note keeps its exact moment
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
