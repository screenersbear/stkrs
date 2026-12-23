// WHICH STAGE A THING IS IN (handoff items 13 and 29): a note or page says its stage in its file and sits there whatever its
// date; one from before item 29 says none and sits where its date puts it. Move puts it in another by hand.
// Made-up projects and notes only.
import { describe, expect, it } from 'vitest';
import { stageMoveHtml } from '../../ui/logic/stage-html.mjs';
import { columnOf } from '../../ui/logic/stage-column.mjs';
import { homeOf, idsInStage, pinnedAt, stageOfThing } from '../../ui/logic/stages.mjs';
import { addStage, fixPins, pinTo, renameStage } from '../../ui/logic/stage-changes.mjs';
import { inProject } from '../../ui/logic/projects.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { readScrap as parse, writeScrap as serialize, tidy } from '../../ui/logic/scrap-format.mjs';

const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
const P0 = tidy({ id: '20261201-090000-proj', kind: 'project', title: 'Made-up', made: T(1), text: '' });
const P = addStage(addStage(P0, 'Shoot', T(5)), 'Creation', T(9)); // Started from 1 Dec, Shoot from 5 Dec, Creation from 9 Dec
const [FIRST, SHOOT, MAKE] = P.stages;
const note = (id, d, more = {}) => tidy({ id: `2026120${d}-090000-${id}`, kind: 'page', made: T(d), changed: T(d), project: P.id, shelf: 'Video', text: `Made-up ${id}`, ...more });

describe('the stage line in the file', () => {
  it('written and read back', () => {
    const pinned = note('page', 6, { stage: MAKE });
    const text = serialize(pinned);
    expect(text).toContain(`stage: Creation ${MAKE.start}`);
    expect(parse(text).stage).toEqual(MAKE);
  });
  it('no line when not pinned', () => expect(serialize(note('page', 6))).not.toContain('stage:'));
  it('only inside a project, never on a project, and a line that does not read is dropped', () => {
    expect(tidy({ ...note('page', 6), project: '', stage: MAKE }).stage).toBeNull();
    expect(tidy({ ...P, stage: MAKE }).stage).toBeNull();
    expect(tidy({ ...note('page', 6), stage: 'not a stage' }).stage).toBeNull();
    expect(tidy({ ...note('page', 6), stage: `Creation ${MAKE.start}` }).stage).toEqual(MAKE);
  });
});

describe('pinnedAt and stageOfThing', () => {
  it('the stage it is pinned to, matched by its start', () => {
    expect(pinnedAt(note('aaaa', 6, { stage: MAKE }), P.stages)).toBe(2);
    expect(pinnedAt(note('aaaa', 6, { stage: { ...MAKE, name: 'Old name' } }), P.stages)).toBe(2); // renamed: still there
  });
  it('not pinned, its stage gone, or no note', () => {
    expect(pinnedAt(note('aaaa', 6), P.stages)).toBe(-1);
    expect(pinnedAt(note('aaaa', 6, { stage: { name: 'Gone', start: T(20) } }), P.stages)).toBe(-1);
    expect(pinnedAt(undefined, P.stages)).toBe(-1);
  });
  it('the stage it says wins over its date; with none the date stands', () => {
    const a = note('aaaa', 2, { stage: MAKE });
    const b = note('bbbb', 6);
    expect(homeOf(a, P)).toBe(2);
    expect(homeOf(b, P)).toBe(1);
    expect(homeOf(note('oldd', 6, { made: '2026-11-01T09:00:00.000Z' }), P)).toBe(0); // from before the project
    const notes = new Map([[a.id, a], [b.id, b]]);
    expect(stageOfThing({ id: a.id, kind: 'page', at: 0 }, P, notes)).toBe(2);
    expect(stageOfThing({ id: b.id, kind: 'page', at: 0 }, P, notes)).toBe(1);
  });
  it("a page's updates go with the page when it says its stage, or since item 29; older ones stay by date", () => {
    const a = note('aaaa', 2, { stage: SHOOT });
    const b = note('bbbb', 2);
    const notes = new Map([[a.id, a], [b.id, b]]);
    const upd = (id, at) => stageOfThing({ id, kind: 'update', at: Date.parse(at) }, P, notes);
    expect(upd(a.id, T(12))).toBe(1);
    expect(upd(b.id, T(12))).toBe(2); // by its date
    expect(upd(b.id, '2026-12-22T23:59:00.000Z')).toBe(2);
    expect(upd(b.id, '2026-12-23T00:00:00.000Z')).toBe(0); // with its page
  });
  it("the project's own update: the stage it says, else its date, else the last", () => {
    const own = (at, stage) => stageOfThing({ entry: { stage }, at }, P, new Map());
    expect(own(Date.parse(T(10)), FIRST)).toBe(0);
    expect(own(Date.parse(T(6)))).toBe(1);
    expect(own(Date.parse(T(6)), { name: 'Gone', start: T(20) })).toBe(1);
    expect(own(NaN)).toBe(2);
    expect(own(Date.parse(MAKE.start) - 59999)).toBe(2); // its stamp keeps only the minute
    expect(own(Date.parse(MAKE.start) - 60000)).toBe(1);
  });
});

describe('pinTo', () => {
  const page = note('page', 6);
  it('moves it, with the stage as in the project file', () => expect(pinTo(page, MAKE, T(10))).toMatchObject({ stage: MAKE, changed: T(10) }));
  it('the same again changes nothing', () => {
    const pinned = note('page', 6, { stage: MAKE });
    expect(pinTo(pinned, MAKE, T(10))).toBe(pinned);
  });
  it('a new name for the same stage is written', () => expect(pinTo(note('page', 6, { stage: MAKE }), { ...MAKE, name: 'Made' }, T(10)).stage.name).toBe('Made'));
  it('another stage of the same name is another stage', () => expect(pinTo(note('page', 6, { stage: MAKE }), { ...MAKE, start: T(11) }, T(10)).stage.start).toBe(T(11)));
  it('no stage, or one that does not read, changes nothing', () => {
    expect(pinTo(page, null, T(10))).toBe(page);
    expect(pinTo(page, { name: '', start: 'x' }, T(10))).toBe(page);
  });
});

describe('fixPins, after a stage got a new name', () => {
  const a = note('aaaa', 2, { stage: MAKE });
  const b = note('bbbb', 6, { stage: SHOOT });
  const all = [P, a, b, note('cccc', 6), note('else', 3, { project: '20261201-090000-othr', stage: MAKE })];
  it('rewrites the name in the notes that say that stage, and in no others', () => {
    expect(fixPins(all, renameStage(P, 2, 'Made', T(11)), T(11))).toEqual([{ ...a, stage: { name: 'Made', start: MAKE.start }, changed: T(11) }]);
  });
  it('leaves a note whose stage is gone alone', () => expect(fixPins([note('oldd', 2, { stage: { name: 'Gone', start: T(20) } })], P, T(11))).toEqual([]));
  it('nothing to fix, or no scraps', () => { expect(fixPins(all, P, T(11))).toEqual([]); expect(fixPins(null, P, T(11))).toEqual([]); });
});

describe('where a pinned page shows', () => {
  const made = note('page', 6, { stage: MAKE, text: addUpdate('Made-up shoot', { words: 'Made-up: booked' }, new Date(T(7)), 0) });
  const all = [P, made, note('lose', 6)];
  it('in the Stages column, with its updates and their own dates', () => {
    const col = columnOf(P, all);
    const ids = (name) => col.find((s) => s.name === name).items.map((t) => [t.id, t.kind]);
    expect(ids('Creation')).toEqual([[made.id, 'update'], [made.id, 'page']]);
    expect(ids('Shoot')).toEqual([[all[2].id, 'page']]);
    expect(col.find((s) => s.name === 'Creation').items[0].stamp).toMatch(/^2026-12-07/);
  });
  it('when its stage is picked on the wall or in the notebook', () => {
    expect([...idsInStage(P, all, 2)]).toEqual([made.id]);
    expect(idsInStage(P, all, 1).has(made.id)).toBe(false);
  });
  it('a project with no stages of its own ignores pins', () => {
    const col = columnOf(P0, [P0, { ...made, stage: { name: 'Started', start: P0.made } }]);
    expect(col).toHaveLength(1);
  });
  it('moved to another project, or off it: the pin does not go with it', () => {
    expect(inProject(made, '20261201-090000-othr', T(12)).stage).toBeNull();
    expect(inProject(made, '', T(12)).stage).toBeNull();
  });
});

describe('stageMoveHtml', () => {
  const projects = [P];
  it('the stages first to last, the one it is in marked, said or by its date', () => {
    const rows = (html) => [...html.matchAll(/data-pin-stage="([^"]*)" aria-pressed="(\w+)">.*?<span>([^<]+)<\/span>/g)].map((m) => [m[3], m[2]]);
    const html = stageMoveHtml(note('page', 6), projects);
    expect(html).toContain('<h3 class="sh move-sh">Project stage</h3>');
    expect(rows(html)).toEqual([['Started', 'false'], ['Shoot', 'true'], ['Creation', 'false']]);
    expect(rows(stageMoveHtml(note('page', 6, { stage: MAKE }), projects))).toEqual([['Started', 'false'], ['Shoot', 'false'], ['Creation', 'true']]);
    expect(html).toContain(`data-pin-stage="${MAKE.start}"`);
  });
  it('nothing for one stage, the main wall, a project, or no note', () => {
    expect(stageMoveHtml(note('page', 6), [P0])).toBe(''); expect(stageMoveHtml(note('page', 6), [{ ...P0, stages: [FIRST] }])).toBe('');
    expect(stageMoveHtml({ ...note('page', 6), project: '' }, projects)).toBe('');
    expect(stageMoveHtml(P, projects)).toBe('');
    expect(stageMoveHtml(null, projects)).toBe('');
    expect(stageMoveHtml(note('page', 6))).toBe('');
  });
  it('names are escaped', () => expect(stageMoveHtml(note('page', 6), [renameStage(P, 2, '<b>x</b>', T(11))])).not.toContain('<b>x'));
});
