// THE STAGES COLUMN (handoff item 10): one timeline of stages, each with what came in during it, in place of the
// project log and Life of the project. Made-up projects and notes only.
import { describe, expect, it } from 'vitest';
import { columnOf, isStageLine, projectUpdatesOf, stagesOf } from '../../ui/logic/stage-column.mjs';
import { NEXT_STAGE, stageColumnHtml } from '../../ui/logic/stage-column-html.mjs';
import { addStage } from '../../ui/logic/stages.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { addBarHtml } from '../../ui/logic/log-html.mjs';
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
  const RING = ringSvg(12);
  it('Stages over the bar, then the newest stage, to the letter', () => {
    const html = stageColumnHtml(shoot, [shoot]);
    expect(html.startsWith(`<aside class="page-log project-log stage-col" aria-label="Stages"><h3 class="sh">Stages</h3>${addBarHtml('plog-words', 'Add a project update')}<ol class="sc-stages">`)).toBe(true);
    expect(html).toContain('<li class="sc-stage now"><div class="sc-head"><button type="button" class="sc-name" data-stage-pick="1" aria-pressed="false" aria-label="Stage 2, now: Shoot. Show only it">Shoot</button>'
      + `<span class="sc-when">From 6 Dec</span>${NEXT_STAGE}</div><ul class="sc-rows">`
      + `<li class="sc-row sc-own">${diamondSvg(12)}<textarea class="log-text" data-entry="0" rows="1" aria-label="Project update from 7 Dec · 9:00" placeholder="No words">Made-up: shot day one</textarea>` // a project update: the diamond (handoff 27)
      + `<small class="sc-meta">7 Dec · 9:00</small><button type="button" class="log-drop" data-log="drop" data-entry="0" aria-label="Remove the update from 7 Dec · 9:00">${icon('close', 14)}</button></li></ul>`
      + '<p class="sc-tools"><button type="button" class="b-second" data-stage-rename="1" aria-label="Rename Shoot">Rename</button><button type="button" class="b-second sc-remove" data-stage-remove="1">Remove</button></p></li>');
    expect(html).toContain('<span class="sc-when">1 Dec to 6 Dec</span></div>'); // a past stage: its dates, no plus
    expect(html).toContain(`data-entry="2" rows="1"`); // his update from before Shoot, under Idea, keeping its place in the file
    expect(html).toContain(`<li class="sc-row sc-began">${RING}<span>Project started</span><small class="sc-meta">1 Dec</small></li></ul>`);
    expect(html).not.toContain('Next stage: Shoot'); // the old line is hidden
    expect(html.match(/data-stage-add/g)).toHaveLength(1); // Next stage only beside the current one
    expect(NEXT_STAGE).toBe(`<button type="button" class="ring-btn stage-add" data-stage-add aria-label="Next stage">${icon('add', 16)}</button>`);
  });
  it('notes, pages and page updates are rows that open them, in their shelf color; an update a ring with its day and time', () => {
    const html = stageColumnHtml(shoot, [page, note('20261207-100000-list', 7, { kind: 'list', shelf: 'Lists & errands', text: '- [ ] tape' }), note('20261207-110000-pnts', 7, { kind: 'points', text: 'x' }), note('20261207-120000-note', 7, { kind: 'other' })]);
    expect(html).toContain(`<li class="sc-row"><button type="button" class="sc-open" data-open="${page.id}" aria-label="A page: second, 8 Dec · 9:00">${RING}<span>second</span><small class="sc-meta">8 Dec · 9:00</small></button></li>`);
    expect(html).toContain(`${dotSvg({ color: dotColor('Lists & errands'), cut: 'half' }, 12)}<span>Checklist</span><small class="sc-meta">Checklist · 7 Dec</small>`);
    expect(html).toContain(`${dotSvg({ color: dotColor('Video'), cut: 'ring' }, 12)}<span>A page</span><small class="sc-meta">Page · 5 Dec</small>`);
    expect(html).toContain('<small class="sc-meta">Points · 7 Dec</small>');
    expect(html).toContain('<small class="sc-meta">Note · 7 Dec</small>');
  });
  it('the picked stage is pressed; the armed one asks again', () => {
    const html = stageColumnHtml(shoot, [], { picked: 0, armed: 1 });
    expect(html).toContain('data-stage-pick="0" aria-pressed="true"');
    expect(html).toContain('data-stage-remove="1" data-armed="true">Sure? Press again</button>');
  });
  it('no stages: Started on chartreuse with Next stage beside it, nothing to pick, rename or remove', () => {
    const html = stageColumnHtml(P, []);
    expect(html).toContain(`<li class="sc-stage now"><div class="sc-head"><p class="sc-name">Started</p><span class="sc-when">From 1 Dec</span>${NEXT_STAGE}</div><ul class="sc-rows"><li class="sc-row sc-began">`);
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
