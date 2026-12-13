// MOVE TO A STAGE (handoff item 13): a note or page pinned to one of its project's stages sits there whatever its date.
// Made-up projects and notes only.
import { describe, expect, it } from 'vitest';
import { fixPins, pinnedAt, pinTo, stageOfThing } from '../../ui/logic/stage-pin.mjs';
import { stageMoveHtml } from '../../ui/logic/stage-pin-html.mjs';
import { columnOf } from '../../ui/logic/stage-column.mjs';
import { addStage, idsInStage, removeStage, renameStage } from '../../ui/logic/stages.mjs';
import { inProject } from '../../ui/logic/projects.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { readScrap as parse, writeScrap as serialize, tidy } from '../../ui/logic/scrap-format.mjs';

const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
const P0 = tidy({ id: '20261201-090000-proj', kind: 'project', title: 'Made-up', made: T(1), text: '' });
const P = addStage(addStage(P0, 'Shoot', T(5)), 'Creation', T(9)); // Idea from 1 Dec, Shoot from 5 Dec, Creation from 9 Dec
const [IDEA, SHOOT, MAKE] = P.stages;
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
  it('a pin wins over the date; with none the date stands', () => {
    const notes = new Map([['a', note('aaaa', 2, { stage: MAKE })], ['b', note('bbbb', 2)]]);
    expect(stageOfThing({ id: 'a' }, 0, P.stages, notes)).toBe(2);
    expect(stageOfThing({ id: 'b' }, 0, P.stages, notes)).toBe(0);
    expect(stageOfThing({}, 1, P.stages, notes)).toBe(1);
  });
});

describe('pinTo', () => {
  const page = note('page', 6);
  it('pins, with the stage as in the project file', () => expect(pinTo(page, MAKE, T(10))).toMatchObject({ stage: MAKE, changed: T(10) }));
  it('By date takes it off', () => expect(pinTo(note('page', 6, { stage: MAKE }), null, T(10)).stage).toBeNull());
  it('the same again changes nothing', () => {
    expect(pinTo(page, null, T(10))).toBe(page);
    const pinned = note('page', 6, { stage: MAKE });
    expect(pinTo(pinned, MAKE, T(10))).toBe(pinned);
  });
  it('a new name for the same stage is written', () => expect(pinTo(note('page', 6, { stage: MAKE }), { ...MAKE, name: 'Made' }, T(10)).stage.name).toBe('Made'));
  it('a stage that does not read pins nothing', () => expect(pinTo(page, { name: '', start: 'x' }, T(10)).stage).toBeNull());
});

describe('fixPins', () => {
  const a = note('aaaa', 2, { stage: MAKE });
  const b = note('bbbb', 6, { stage: SHOOT });
  const c = note('cccc', 6);
  const all = [P, a, b, c, note('else', 3, { project: '20261201-090000-othr', stage: MAKE })];
  it('a rename rewrites the name in the pinned notes', () => {
    const next = renameStage(P, 2, 'Made', T(11));
    expect(fixPins(all, P.id, P.stages, next.stages, T(11))).toEqual([{ ...a, stage: { name: 'Made', start: MAKE.start }, changed: T(11) }]);
  });
  it('removing a stage unpins what was pinned to it, and keeps the rest in theirs', () => {
    const next = removeStage(P, 1, T(11));
    expect(fixPins(all, P.id, P.stages, next.stages, T(11), 1)).toEqual([{ ...b, stage: null, changed: T(11) }]);
  });
  it('removing the first: the next one takes its start, and its notes follow', () => {
    const next = removeStage(P, 0, T(11));
    const fixed = fixPins(all, P.id, P.stages, next.stages, T(11), 0);
    expect(fixed).toEqual([{ ...b, stage: { name: 'Shoot', start: IDEA.start }, changed: T(11) }]);
  });
  it('down to one stage: every pin goes', () => {
    const one = removeStage(removeStage(P, 2, T(11)), 1, T(11));
    expect(fixPins(all, P.id, P.stages, one.stages, T(11), 1).map((n) => n.stage)).toEqual([null, null]);
  });
  it('a pin to a stage already gone goes back to its date', () => {
    const stale = note('oldd', 2, { stage: { name: 'Gone', start: T(20) } });
    expect(fixPins([stale], P.id, P.stages, P.stages, T(11))).toEqual([{ ...stale, stage: null, changed: T(11) }]);
  });
  it('nothing to fix, or no scraps', () => { expect(fixPins([c], P.id, P.stages, P.stages, T(11))).toEqual([]); expect(fixPins(null, P.id, [], [], T(11))).toEqual([]); });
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
  it('By date first, then the stages newest first; where it sits by date says so', () => {
    const html = stageMoveHtml(note('page', 6), projects);
    expect(html).toContain('<h3 class="sh move-sh">Stage</h3>');
    expect([...html.matchAll(/data-pin-stage="([^"]*)" aria-pressed="(\w+)">.*?<span>([^<]+)<\/span>/g)].map((m) => [m[3], m[2]]))
      .toEqual([['By date', 'true'], ['Creation', 'false'], ['Shoot', 'false'], ['Idea', 'false']]);
    expect(html).toMatch(/<span>Shoot<\/span><small class="pin-why">here by date<\/small>/);
  });
  it('pinned: its stage marked, no by-date hint', () => {
    const html = stageMoveHtml(note('page', 6, { stage: MAKE }), projects);
    expect(html).toContain(`data-pin-stage="${MAKE.start}" aria-pressed="true"`);
    expect(html).toContain('data-pin-stage="" aria-pressed="false"');
    expect(html).not.toContain('pin-why');
  });
  it('nothing for one stage, the main wall, a project, or no note', () => {
    expect(stageMoveHtml(note('page', 6), [P0])).toBe(''); expect(stageMoveHtml(note('page', 6), [{ ...P0, stages: [IDEA] }])).toBe('');
    expect(stageMoveHtml({ ...note('page', 6), project: '' }, projects)).toBe('');
    expect(stageMoveHtml(P, projects)).toBe('');
    expect(stageMoveHtml(null, projects)).toBe('');
    expect(stageMoveHtml(note('page', 6))).toBe('');
  });
  it('names are escaped', () => expect(stageMoveHtml(note('page', 6), [renameStage(P, 2, '<b>x</b>', T(11))])).not.toContain('<b>x'));
});
