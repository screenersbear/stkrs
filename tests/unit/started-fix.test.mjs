// The projects item 22 made, turned into item 26's: each note back where it was. Made-up notes only.
import { describe, it, expect } from 'vitest';
import { untangle } from '../../ui/logic/started-fix.mjs';
import { ownProject } from '../../ui/logic/own-project.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';

const NOW = '2026-12-22T09:00:00.000Z';
const DATE = new Date(Date.UTC(2026, 11, 20, 18, 0));
const OLD = '20261207-150000-olds';
const stage = { name: 'Shoot', start: '2026-12-08T09:00:00.000Z' };
const page = (over = {}) => tidy({ id: '20261210-090000-page', kind: 'page', made: '2026-12-10T09:00:00.000Z', text: 'Directing myself\nstep by step', ...over });
// What item 22 left: the note moved in and pinned, a row in the old project (when there was one).
const made22 = (over = {}) => {
  const note = page(over);
  const p = tidy({ id: '20261220-180000-proj', kind: 'project', title: 'Directing myself', made: DATE.toISOString(), changed: DATE.toISOString(), pinned: !!over.cardPinned });
  const moved = { ...note, project: p.id, pinned: true, stage: null, changed: DATE.toISOString(), text: addUpdate(note.text, { words: 'Made into a project: Directing myself', app: true }, DATE, 0) };
  const row = note.project ? tidy({ id: '20261220-180000-rowa', kind: 'note', title: 'Directing myself · now its own project', made: note.made, project: note.project, stage: note.stage, pinned: note.pinned, nowProject: p.id }) : null;
  return { p, moved, row, was: note };
};

describe('untangle', () => {
  it('from inside a project: the note goes back to its project and stage, unpinned as it was; the row goes', () => {
    const { p, moved, row } = made22({ project: OLD, stage });
    const out = untangle([tidy({ id: OLD, kind: 'project', title: 'Old', made: '2026-12-07T15:00:00.000Z' }), p, moved, row], NOW);
    expect(out.moved).toBe(1);
    expect(out.remove).toEqual([row.id]);
    expect(out.save[0]).toMatchObject({ id: moved.id, project: OLD, stage, pinned: false, becameProject: p.id, changed: NOW, text: moved.text });
    expect(out.save[1]).toMatchObject({ id: p.id, startedFrom: moved.id, startedName: 'Directing myself', changed: NOW, title: 'Directing myself' });
  });
  it('from the main wall: back on it, pinned as the project card was', () => {
    const { p, moved } = made22({ cardPinned: true });
    const out = untangle([p, moved], NOW);
    expect(out.remove).toEqual([]);
    expect(out.save[0]).toMatchObject({ project: '', stage: null, pinned: true, becameProject: p.id });
  });
  it('a note (no log line) is found by its name and the moment it moved', () => {
    const { p, moved } = made22({ kind: 'note' });
    expect(untangle([p, { ...moved, text: 'Directing myself\nstep by step' }], NOW).moved).toBe(1);
  });
  it('the strongest match wins over a pinned page with only the name', () => {
    const { p, moved } = made22();
    const other = page({ id: '20261209-090000-othr', made: '2026-12-09T09:00:00.000Z', project: p.id, pinned: true, changed: '2026-12-21T09:00:00.000Z' });
    expect(untangle([p, other, moved], NOW).save[0].id).toBe(moved.id);
  });
  it('the same strength: the older note wins', () => {
    const { p } = made22();
    const a = page({ id: '20261209-090000-aaaa', made: '2026-12-09T09:00:00.000Z', project: p.id, pinned: true });
    const b = page({ id: '20261210-090000-bbbb', made: '2026-12-10T09:00:00.000Z', project: p.id, pinned: true });
    expect(untangle([p, b, a], NOW).save[0].id).toBe(a.id);
  });
  it('leaves alone: item 26 projects, projects from before item 22, unpinned or newer notes, other projects', () => {
    const { p, moved } = made22();
    expect(untangle([{ ...p, startedFrom: moved.id }, moved], NOW).moved).toBe(0);
    expect(untangle([{ ...p, made: '2026-12-19T09:00:00.000Z' }, moved], NOW).moved).toBe(0);
    expect(untangle([p, { ...moved, pinned: false }], NOW).moved).toBe(0);
    expect(untangle([p, { ...moved, made: '2026-12-21T09:00:00.000Z' }], NOW).moved).toBe(0);
    expect(untangle([p, { ...moved, project: OLD }], NOW).moved).toBe(0);
    expect(untangle([p, { ...moved, title: 'Else', text: 'Else', changed: NOW }], NOW).moved).toBe(0);
  });
  it('what ownProject makes now is never changed', () => {
    const made = ownProject(page(), { date: DATE, random: () => 0.5 });
    expect(untangle([made.project, made.note], NOW).moved).toBe(0);
  });
  it('bad input: nothing to do', () => {
    expect(untangle(undefined, NOW)).toEqual({ save: [], remove: [], moved: 0 });
    expect(untangle([null, undefined], NOW)).toEqual({ save: [], remove: [], moved: 0 });
  });
});
