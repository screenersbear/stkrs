// STAGES ARE PLACES (item 29): the stage he is on, what a stage holds, and deleting one three ways. Made-up projects and
// notes only.
import { describe, expect, it } from 'vitest';
import { hereKey, hereOf, homeOf, inStage } from '../../ui/logic/stages.mjs';
import { deleteStage, inStageNow, plannedStages } from '../../ui/logic/stage-changes.mjs';
import { addUpdate, entriesOf } from '../../ui/logic/page-log.mjs';
import { readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';

const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
const P0 = tidy({ id: '20261224-090000-proj', kind: 'project', title: 'Made-up', made: T(24), text: '' });
const P = { ...P0, stages: plannedStages(['Why', 'Look', 'Shoot'], T(24)) };
const [WHY, LOOK, SHOOT] = P.stages;
const note = (id, stage, more = {}) => tidy({ id: `20261225-090000-${id}`, kind: 'note', made: T(25), changed: T(25), project: P.id, shelf: 'Video', text: `Made-up ${id}`, stage, ...more });

describe('hereOf: the stage he is on', () => {
  it('the one he went to last on this device', () => expect(hereOf(P, [P, note('aaaa', LOOK)], SHOOT.start)).toBe(2));
  it('never been here, or that stage is gone: the furthest that holds something', () => {
    const all = [P, note('aaaa', LOOK), note('bbbb', WHY)];
    expect(hereOf(P, all)).toBe(1);
    expect(hereOf(P, all, T(1))).toBe(1);
  });
  it('just planned: the first; an archived note does not count', () => {
    expect(hereOf(P, [P])).toBe(0);
    expect(hereOf(P, [P, note('gone', SHOOT, { archived: T(26) })])).toBe(0);
  });
  it('a stage made on its own since is where he is', () => expect(hereOf({ ...P, stages: [...P.stages, { name: 'Edit', start: T(26) }] }, [P])).toBe(3));
  it('no project: the first', () => expect(hereOf(null, [])).toBe(0));
  it('each project keeps its own', () => expect(hereKey('abc')).toBe('stkrs-stage-abc'));
});

describe('inStage and jumping back and forth', () => {
  it('the note says its stage in its file, and stays there through a round trip', () => {
    const kept = readScrap(writeScrap(inStage(note('aaaa', null), P, 1)));
    expect(kept.stage).toEqual(LOOK);
    expect(homeOf(kept, P)).toBe(1);
  });
  it('a stage that is not there says none', () => expect(inStage(note('aaaa', LOOK), P, 9).stage).toBeNull());
});

const text = ['one', 'two'].reduce((t, words, i) => addUpdate(t, { words, stage: P.stages[i] }, new Date(T(25, 10 + i)), 0), 'About it');
const full = { ...P, text: addUpdate(text, { words: 'Next stage: Look', app: true, stage: LOOK }, new Date(T(25, 13)), 0) };
const a = note('aaaa', LOOK);
const b = note('bbbb', LOOK, { archived: T(26) });
const c = note('cccc', WHY);
const all = [full, a, b, c, note('else', LOOK, { project: '20261201-090000-othr' })];

describe('inStageNow', () => {
  it('the notes he sees, the archived ones, and his updates (not the old Next stage line)', () => {
    expect(inStageNow(full, all, 1)).toEqual({ loose: [a], put: [b], updates: 1 });
    expect(inStageNow(full, all, 2)).toEqual({ loose: [], put: [], updates: 0 });
  });
});

describe('deleteStage', () => {
  const stagesIn = (p) => entriesOf(p.text).map((e) => [e.text, e.stage?.name]);
  it('keep: everything goes to the stage before', () => {
    const { project, save, remove } = deleteStage(full, all, 1, 'keep', T(27));
    expect(project.stages).toEqual([WHY, SHOOT]);
    expect(project.changed).toBe(T(27));
    expect(save).toEqual([{ ...b, stage: WHY, changed: T(27) }, { ...a, stage: WHY, changed: T(27) }]);
    expect(remove).toEqual([]);
    expect(stagesIn(project)).toEqual([['Next stage: Look', 'Why'], ['two', 'Why'], ['one', 'Why']]);
    expect(project.text.startsWith('About it\n')).toBe(true);
  });
  it('from the first stage, to the next one', () => {
    const { project, save } = deleteStage(full, all, 0, 'keep', T(27));
    expect(project.stages).toEqual([LOOK, SHOOT]);
    expect(save).toEqual([{ ...c, stage: LOOK, changed: T(27) }]);
    expect(stagesIn(project).map((x) => x[1])).toEqual(['Look', 'Look', 'Look']);
  });
  it('wall: the notes leave the project; the archived one and the updates stay in it', () => {
    const { project, save, remove } = deleteStage(full, all, 1, 'wall', T(27));
    expect(save).toEqual([{ ...b, stage: WHY, changed: T(27) }, { ...a, project: '', stage: null, changed: T(27) }]);
    expect(remove).toEqual([]);
    expect(stagesIn(project)[1]).toEqual(['two', 'Why']);
  });
  it('all: the notes and updates he sees go; the archived one is kept', () => {
    const { project, save, remove } = deleteStage(full, all, 1, 'all', T(27));
    expect(remove).toEqual([a.id]);
    expect(save).toEqual([{ ...b, stage: WHY, changed: T(27) }]);
    expect(stagesIn(project)).toEqual([['Next stage: Look', 'Why'], ['one', 'Why']]);
  });
  it('an empty stage takes nothing with it, and a project with no log keeps its words', () => {
    expect(deleteStage({ ...P, text: 'About it' }, [], 2, 'keep', T(27))).toEqual({ project: { ...P, text: 'About it', stages: [WHY, LOOK], changed: T(27) }, save: [], remove: [] });
  });
  it('never the only one, one not there, or with no project', () => {
    expect(deleteStage(P0, [], 0, 'keep', T(27))).toBeNull();
    expect(deleteStage(P, [], 3, 'keep', T(27))).toBeNull();
    expect(deleteStage(null, [], 0, 'keep', T(27))).toBeNull();
  });
});

describe("the stage of a project's own update, in its file", () => {
  it('a last line that reads back as the same stage, never as his words', () => {
    const t = addUpdate('', { words: 'booked it', stage: LOOK }, new Date(T(25)), 0);
    expect(t).toContain(`booked it\n· in Look ${LOOK.start}`);
    expect(entriesOf(t)[0]).toMatchObject({ text: 'booked it', stage: LOOK });
  });
  it('his own line that only starts the same stays his', () => {
    expect(entriesOf(addUpdate('', { words: '· in the studio' }, new Date(T(25)), 0))[0]).toEqual({ at: '2026-12-25 09:00 (+00:00)', app: false, text: '· in the studio', files: [] });
  });
});
