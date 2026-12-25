import './_clock.mjs';
import { describe, expect, it } from 'vitest';
import { FIRST_STAGE, MOST_STAGES, MOST_STAGE_NAME, dayOf, homeOf, idsInStage, stageAt, stagesFrom, stagesLine, thingsOf, tidyStageName, tidyStages } from '../../ui/logic/stages.mjs';
import { addStage, plannedStages, renameStage, usedNames } from '../../ui/logic/stage-changes.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';

// Made-up projects and notes only.
const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
const project = (more = {}) => ({ id: '20261121-090000-proj', kind: 'project', title: 'Made-up project', made: T(21 - 20), changed: T(1), stages: [], ...more });
const P = project({ made: new Date(Date.UTC(2026, 10, 21, 9)).toISOString() });
const note = (id, d, more = {}) => ({ id, kind: 'note', shelf: 'Apps', title: '', text: `Made-up ${id}`, made: T(d), changed: T(d), project: P.id, movedOn: '', archived: '', ...more });

describe('tidyStageName', () => {
  it('keeps a plain name', () => expect(tidyStageName('Mockups')).toBe('Mockups'));
  it('makes one line with no semicolons, spaces folded', () => expect(tidyStageName('  With;\nCode  ')).toBe('With Code'));
  it('cuts a long name and copes with nothing', () => {
    expect(tidyStageName('x'.repeat(90))).toHaveLength(MOST_STAGE_NAME);
    expect(tidyStageName(undefined)).toBe('');
    expect(tidyStageName(null)).toBe('');
  });
});

describe('tidyStages', () => {
  it('sorts by start, oldest first', () => {
    expect(tidyStages([{ name: 'B', start: T(8) }, { name: 'A', start: T(6) }]).map((s) => s.name)).toEqual(['A', 'B']);
  });
  it('drops ones with no name, a bad start or the same start as another', () => {
    expect(tidyStages([{ name: '', start: T(6) }, { name: 'A', start: 'soon' }, { name: 'B', start: T(6) }, { name: 'C', start: T(6) }, null])).toEqual([{ name: 'B', start: T(6) }]);
  });
  it('gives none for no list, and keeps only the last 30', () => {
    expect(tidyStages(undefined)).toEqual([]);
    expect(tidyStages('Idea')).toEqual([]);
    const many = Array.from({ length: 35 }, (_, i) => ({ name: `S${i}`, start: new Date(Date.UTC(2026, 0, i + 1)).toISOString() }));
    const kept = tidyStages(many);
    expect(kept).toHaveLength(MOST_STAGES);
    expect(kept[0].name).toBe('S5');
  });
});

describe('stagesLine and stagesFrom', () => {
  const stages = [{ name: 'Idea', start: T(6) }, { name: 'With Code', start: T(8, 10) }];
  it('writes one line, a name then its start, parted by semicolons', () => {
    expect(stagesLine(stages)).toBe('Idea 2026-12-06T09:00:00.000Z; With Code 2026-12-08T10:00:00.000Z');
  });
  it('reads it back the same', () => expect(stagesFrom(stagesLine(stages))).toEqual(stages));
  it('leaves out parts that do not read, and reads nothing as none', () => {
    expect(stagesFrom('Idea; Shoot 2026-12-08T10:00:00.000Z; 2026-12-09T10:00:00.000Z')).toEqual([{ name: 'Shoot', start: '2026-12-08T10:00:00.000Z' }]);
    expect(stagesFrom('')).toEqual([]);
    expect(stagesFrom(undefined)).toEqual([]);
    expect(stagesLine([])).toBe('');
  });
});

describe('addStage', () => {
  it('the first one also makes Started, from when the project began', () => {
    const next = addStage(P, 'Mockups', T(6));
    expect(next.stages).toEqual([{ name: FIRST_STAGE, start: P.made }, { name: 'Mockups', start: T(6) }]);
    expect(next.changed).toBe(T(6));
  });
  it('a later one starts now, after the others', () => {
    const two = addStage(addStage(P, 'Mockups', T(6)), 'Building', T(8));
    expect(two.stages.map((s) => s.name)).toEqual(['Started', 'Mockups', 'Building']);
  });
  it('does nothing with no name, no project, or 30 stages already', () => {
    expect(addStage(P, '  ', T(6))).toBe(P);
    expect(addStage(null, 'Mockups', T(6))).toBe(null);
    const full = { ...P, stages: plannedStages(Array.from({ length: MOST_STAGES }, (_, i) => `S${i}`), P.made) };
    expect(addStage(full, 'One more', T(6))).toBe(full);
    expect(addStage({ ...full, stages: full.stages.slice(1) }, 'One more', T(6)).stages).toHaveLength(MOST_STAGES);
  });
  it('always goes last, a millisecond on when the clock is not past the one before', () => {
    const one = addStage(P, 'Mockups', T(6));
    expect(addStage(one, 'Again', T(6)).stages[2]).toEqual({ name: 'Again', start: '2026-12-06T09:00:00.001Z' });
    expect(addStage(one, 'Earlier', T(5)).stages[2]).toEqual({ name: 'Earlier', start: '2026-12-06T09:00:00.001Z' });
  });
});

describe('renameStage', () => {
  const three = addStage(addStage(P, 'Mockups', T(6)), 'Building', T(8));
  it('renames one and keeps its start', () => {
    const next = renameStage(three, 0, 'Sketches', T(9));
    expect(next.stages[0]).toEqual({ name: 'Sketches', start: P.made });
    expect(next.changed).toBe(T(9));
  });
  it('leaves it with a blank or the same name', () => {
    expect(renameStage(three, 1, ' ', T(9))).toBe(three);
    expect(renameStage(three, 1, 'Mockups', T(9))).toBe(three);
  });
  it('leaves it for a stage that is not there', () => {
    expect(renameStage(three, 7, 'X', T(9))).toBe(three);
    expect(renameStage(null, 0, 'X', T(9))).toBe(null);
  });
});

describe('plannedStages (item 29)', () => {
  it('the names he typed, in order, each a moment of its own; blank lines left out', () => {
    expect(plannedStages(['What and why', '  ', ' The look '], T(6))).toEqual([{ name: 'What and why', start: '2026-12-06T09:00:00.000Z' }, { name: 'The look', start: '2026-12-06T09:00:00.001Z' }]);
  });
  it('no names, or none given: no stages', () => {
    expect(plannedStages(['', ' '], T(6))).toEqual([]);
    expect(plannedStages(undefined, T(6))).toEqual([]);
  });
  it('never more than 30', () => expect(plannedStages(Array.from({ length: 40 }, (_, i) => `S${i}`), T(6))).toHaveLength(MOST_STAGES));
});

describe('stageAt', () => {
  const stages = [{ name: 'A', start: T(1) }, { name: 'B', start: T(6) }, { name: 'C', start: T(8) }];
  it('finds the last that began at or before the moment', () => {
    expect(stageAt(stages, T(7))).toBe(1);
    expect(stageAt(stages, T(6))).toBe(1);
    expect(stageAt(stages, Date.parse(T(9)))).toBe(2);
  });
  it('a moment before them all is the first', () => expect(stageAt(stages, T(1, 2))).toBe(0));
  it('of stages planned together, the first of them; one made on its own later counts', () => {
    const planned = plannedStages(['A', 'B', 'C'], T(6));
    expect(stageAt(planned, T(20))).toBe(0);
    expect(stageAt([{ name: 'Z', start: T(1) }, ...planned], T(20))).toBe(1);
    expect(stageAt([...planned, { name: 'D', start: T(8) }], T(20))).toBe(3);
    expect(stageAt([{ name: 'A', start: '2026-12-06T09:00:00.000Z' }, { name: 'B', start: '2026-12-06T09:00:00.100Z' }], T(20))).toBe(1); // a tenth of a second apart: made by hand
  });
  it('with no stages, the first', () => expect(stageAt([], T(1))).toBe(0));
});

describe('usedNames', () => {
  it('each name once, most recent first, across projects', () => {
    const a = { stages: [{ name: 'Idea', start: T(1) }, { name: 'Mockups', start: T(6) }] };
    const b = { stages: [{ name: 'idea', start: T(2) }, { name: 'Out', start: T(9) }] };
    expect(usedNames([a, b])).toEqual(['Out', 'Mockups', 'idea']);
  });
  it('none for projects with no stages', () => expect(usedNames([P])).toEqual([]));
  it('none for nothing', () => expect(usedNames(undefined)).toEqual([]));
});

describe('dayOf', () => {
  it('names the day', () => expect(dayOf('2026-12-06T12:00:00.000Z')).toBe('6 Dec'));
});

describe('thingsOf', () => {
  it('notes by when they were made, never before the project began, newest first', () => {
    const old = note('20261101-090000-aaaa', 1, { made: '2026-11-01T09:00:00.000Z' });
    const things = thingsOf([old, note('20261207-090000-bbbb', 7)], P);
    expect(things.map((t) => t.id)).toEqual(['20261207-090000-bbbb', '20261101-090000-aaaa']);
    expect(things[1].at).toBe(Date.parse(P.made));
    expect(things[0].line).toBe('Made-up 20261207-090000-bbbb');
  });
  it('a page adds each of his updates (not the app lines), and leaves out archived notes', () => {
    let text = addUpdate('Made-up page words', { words: 'Started as a note: x', app: true }, new Date(T(6)), 0);
    text = addUpdate(text, { words: 'the cassette player' }, new Date(T(8)), 0);
    text = addUpdate(text, { files: ['20261206-090000-page-1-board.jpg'] }, new Date(T(9)), 0);
    const page = note('20261206-090000-page', 6, { kind: 'page', title: 'A page', text });
    const gone = note('20261207-090000-gone', 7, { archived: T(8) });
    const things = thingsOf([page, gone], P);
    expect(things.map((t) => t.line)).toEqual(['A page: a file', 'A page: the cassette player', 'A page']);
    expect(things[0].kind).toBe('update');
    expect(things[1]).toMatchObject({ words: 'the cassette player', stamp: '2026-12-08 09:00 (+00:00)' });
  });
  it('a page made from another page\'s phase shows its first line, "Started from the idea." (handoff 12)', () => {
    const text = addUpdate('Made-up', { words: 'Started from the idea.', app: true }, new Date(T(8)), 0);
    const page = note('20261208-090000-page', 8, { kind: 'page', title: 'P [shoot]', text });
    expect(thingsOf([page], P).map((t) => t.words ?? t.line).sort()).toEqual(['P [shoot]', 'Started from the idea.']);
  });
  it('a page with no words is named A page in its updates', () => {
    const text = addUpdate('', { words: 'made-up update' }, new Date(T(8)), 0);
    const bare = note('20261206-090000-bare', 6, { kind: 'page', text });
    expect(thingsOf([bare], P)[0].line).toBe('A page: made-up update');
  });
  it('nothing for an empty project, and an empty note says so', () => {
    expect(thingsOf([], P)).toEqual([]);
    expect(thingsOf([note('20261207-090000-cccc', 7, { text: '' })], P)[0].line).toBe('Empty note');
  });
});

describe('idsInStage', () => {
  const three = addStage(addStage(P, 'Mockups', T(6)), 'Building', T(8));
  const notes = [note('20261122-090000-aaaa', 1, { made: '2026-11-22T09:00:00.000Z' }), note('20261207-090000-bbbb', 7)];
  it('the notes added during that stage', () => {
    expect([...idsInStage(three, notes, 1)]).toEqual(['20261207-090000-bbbb']);
    expect([...idsInStage(three, notes, 0)]).toEqual(['20261122-090000-aaaa']);
  });
  it('none during a stage where nothing was added', () => expect([...idsInStage(three, notes, 2)]).toEqual([]));
  it('a project with no stages has the one, Started, holding everything', () => expect(idsInStage(P, notes, 0).size).toBe(2));
  it('no scraps: none; a project whose day does not read still puts a note somewhere', () => {
    expect(idsInStage(three, undefined, 0).size).toBe(0);
    expect(homeOf(note('20261207-090000-dddd', 7), { ...three, made: '' })).toBe(1);
  });
  it('null for a stage that is not there', () => {
    expect(idsInStage(three, notes, 5)).toBe(null);
  });
});

describe('stages, to the letter', () => {
  it('every month is named', () => {
    const names = Array.from({ length: 12 }, (_, m) => dayOf(new Date(2026, m, 15, 12).toISOString()));
    expect(names).toEqual(['15 Jan', '15 Feb', '15 Mar', '15 Apr', '15 May', '15 Jun', '15 Jul', '15 Aug', '15 Sep', '15 Oct', '15 Nov', '15 Dec']);
  });
  it('renaming one leaves the others as they were', () => {
    const three = addStage(addStage(P, 'Mockups', T(6)), 'Building', T(8));
    expect(renameStage(three, 1, 'Sketches', T(9)).stages.map((s) => s.name)).toEqual(['Started', 'Sketches', 'Building']);
  });
  it('names that differ only in a way upper case would join stay apart', () => {
    const a = { stages: [{ name: 'Maße', start: T(1) }, { name: 'MASSE', start: T(2) }] };
    expect(usedNames([a])).toEqual(['MASSE', 'Maße']);
  });
  it('a line read with spaces round its parts, and a part with something after its time left out', () => {
    expect(stagesFrom(' Shoot   2026-12-08T10:00:00.000Z ; Edit 2026-12-09T10:00:00.000Z later')).toEqual([{ name: 'Shoot', start: '2026-12-08T10:00:00.000Z' }]);
  });
  it('a note with a Log of its own adds no updates; an update line is cut at 80 letters', () => {
    const logged = addUpdate('Made-up', { words: 'x' }, new Date(T(8)), 0);
    expect(thingsOf([note('20261206-090000-stik', 6, { text: logged })], P)).toHaveLength(1);
    const long = addUpdate('Made-up page', { words: 'y'.repeat(120) }, new Date(T(8)), 0);
    const line = thingsOf([note('20261206-090000-long', 6, { kind: 'page', title: 'P', text: long })], P)[0].line;
    expect(line).toBe(`P: ${'y'.repeat(80)}`);
  });
});
