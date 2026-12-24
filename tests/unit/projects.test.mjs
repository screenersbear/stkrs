// PROJECTS (handoff item 8A): a project is its own file (kind: project); a sticker in one says so in its header.
// Made-up notes only.
import { describe, it, expect } from 'vitest';
import { WALL_COLORS, WALL_IDS, MOST_DESCRIPTION, isProject, wallColorOf, projectsFor, projectsOf, nameOf, mainWallOf, projectWallOf, stickersOf,
  descriptionOf, newProject, inProject, scatter, withSettings, FOLDER_MIX } from '../../ui/logic/projects.mjs';
import { readScrap, writeScrap, tidy } from '../../ui/logic/scrap-format.mjs';
import { fileNameFor } from '../../ui/logic/file-names.mjs';
import { kindOf } from '../../ui/logic/words.mjs';
import { numbersOf } from '../../ui/logic/card-html.mjs';
import { ringsOf } from '../../ui/logic/rings.mjs';

const DATE = new Date(Date.UTC(2026, 11, 7, 15, 0));
const NOW = DATE.toISOString();
const random = () => 0.5;
const note = (id, over = {}) => tidy({ id, made: '2026-12-01T10:00:00.000Z', text: `Made-up ${id}`, shelf: 'Apps', ...over });
const P = '20261207-150000-proj';
const project = (over = {}) => tidy({ id: P, kind: 'project', title: 'Summoning sickness', made: NOW, ...over });
const A = note('20261201-100000-aaaa', { project: P });
const B = note('20261202-100000-bbbb', { project: P, text: 'lands tapped as dots', made: '2026-12-02T10:00:00.000Z' });
const C = note('20261203-100000-cccc');
const ALL = [project(), A, B, C];

describe('the wall colors', () => {
  it('five light colors, Mint first', () => {
    expect(WALL_IDS).toEqual(['mint', 'butter', 'mist', 'peach', 'lilac']);
    expect(WALL_COLORS[0]).toEqual({ id: 'mint', name: 'Mint', hex: '#E9F3EA', folder: '#13803F' });
    expect(WALL_COLORS.find((c) => c.id === 'peach').folder).toBe('#FF8A3D'); // its folder's deeper step (handoff 9A)
    expect(WALL_COLORS.every((c) => /^#[0-9A-F]{6}$/.test(c.folder))).toBe(true);
    expect(FOLDER_MIX).toBe(30);
    expect(Object.isFrozen(WALL_COLORS)).toBe(true);
  });
  it("a project's color, Mint for none, an unknown one, or nothing", () => {
    expect(wallColorOf(project({ wallColor: 'peach' })).hex).toBe('#FBE9DD');
    expect(wallColorOf(project()).id).toBe('mint');
    expect(wallColorOf(project({ wallColor: 'teal' })).id).toBe('mint');
    expect(wallColorOf(undefined).id).toBe('mint');
  });
});

describe('isProject, nameOf and projectsOf', () => {
  it('knows a project by its kind', () => {
    expect(isProject(project())).toBe(true);
    expect(isProject(A)).toBe(false);
    expect(isProject(null)).toBe(false);
  });
  it('a project is called by its title, or "A project"', () => {
    expect(nameOf(project())).toBe('Summoning sickness');
    expect(nameOf(project({ title: '' }))).toBe('A project');
    expect(nameOf(undefined)).toBe('A project');
  });
  it('his projects A to Z, leaving out archived ones; none for nothing', () => {
    const z = tidy({ id: '20261207-150000-zzzz', kind: 'project', title: 'Zine' });
    const old = tidy({ id: '20261207-150000-oldd', kind: 'project', title: 'Old', archived: NOW });
    expect(projectsOf([z, A, project(), old]).map(nameOf)).toEqual(['Summoning sickness', 'Zine']);
    expect(projectsOf(undefined)).toEqual([]);
  });
});

describe('which wall a note is on', () => {
  it('the main wall: notes in no project, and the project cards', () => {
    expect(mainWallOf(ALL).map((s) => s.id)).toEqual([P, C.id]);
  });
  it('a note whose project is gone is back on the main wall: no note is lost', () => {
    expect(mainWallOf([A, C]).map((s) => s.id)).toEqual([A.id, C.id]);
    expect(mainWallOf(undefined)).toEqual([]);
  });
  it('an archived project keeps its notes with it: they stay off the main wall', () => {
    const shut = { ...project(), archived: NOW };
    expect(mainWallOf([shut, A, B, C]).map((s) => s.id)).toEqual([P, C.id]);
    expect(projectsOf([shut, C])).toEqual([]);
  });
  it("a project's wall: its notes, archived ones too; nothing for no id", () => {
    const gone = { ...A, archived: NOW };
    expect(projectWallOf([project(), gone, B, C], P).map((s) => s.id)).toEqual([A.id, B.id]);
    expect(stickersOf([project(), gone, B, C], P).map((s) => s.id)).toEqual([B.id]);
    expect(projectWallOf(ALL, '')).toEqual([]);
    expect(projectWallOf(undefined, P)).toEqual([]);
  });
});

describe('descriptionOf', () => {
  it('his own description first', () => {
    expect(descriptionOf(project({ text: ' an app about magic ' }), ALL)).toBe('an app about magic');
  });
  it('else the lines of its first note, joined with a dot, without one that only repeats the name', () => {
    const first = note('20261130-100000-ffff', { project: P, made: '2026-11-30T10:00:00.000Z', title: 'Idea', text: 'Summoning sickness\n- [ ] an app\n## about magic' });
    expect(descriptionOf(project(), [...ALL, first])).toBe('Idea · an app · about magic');
  });
  it('empty for a project with nothing in it, or nothing at all', () => {
    expect(descriptionOf(project(), [project()])).toBe('');
    expect(descriptionOf(undefined, undefined)).toBe('');
  });
});

describe('newProject', () => {
  it('a project file with a name, Mint, no shelf, sorted by him', () => {
    const p = newProject('  Made-up zine ', { date: DATE, random });
    expect(p).toMatchObject({ kind: 'project', title: 'Made-up zine', wallColor: 'mint', shelf: '', sortedBy: 'you', made: NOW, place: null, pinned: false, from: 'mac' });
    expect(tidy(p)).toMatchObject({ kind: 'project', title: 'Made-up zine', wallColor: 'mint' });
  });
  it('an empty name is "A project"; place, pin, device and color as told', () => {
    expect(newProject('', { date: DATE, random, place: 5, pinned: true, from: 'phone', wallColor: 'lilac' })).toMatchObject({ title: 'A project', place: 5, pinned: true, from: 'phone', wallColor: 'lilac' });
  });
});

describe('in and out of a project', () => {
  it('puts a note in, and takes it out', () => {
    expect(inProject(C, P, NOW)).toMatchObject({ project: P, changed: NOW });
    expect(inProject(A, '', NOW)).toMatchObject({ project: '', changed: NOW });
    expect(inProject(A, undefined, NOW).project).toBe('');
  });
  it('unchanged when already there, for a project, or nothing', () => {
    expect(inProject(A, P, NOW)).toBe(A);
    expect(inProject(C, '', NOW)).toBe(C);
    expect(inProject(project(), P, NOW).project).toBe('');
    expect(inProject(null, P, NOW)).toBe(null);
  });
  it('putting the notes back takes every one out, archived too', () => {
    expect(scatter([...ALL, { ...A, id: '20261201-100000-arch', archived: NOW }], P, NOW).map((s) => s.project)).toEqual(['', '', '']);
    expect(scatter(ALL, 'none', NOW)).toEqual([]);
  });
});

describe('withSettings', () => {
  it('changes the name, description and color', () => {
    const got = withSettings(project(), { name: ' Lounge ', description: 'Where\r\nideas wait ', wallColor: 'butter' }, NOW);
    expect(got).toMatchObject({ title: 'Lounge', text: 'Where\nideas wait', wallColor: 'butter', changed: NOW });
  });
  it('keeps what is not given, an empty name, and an unknown color', () => {
    const p = project({ wallColor: 'mist', text: 'kept' });
    expect(withSettings(p, { name: '', wallColor: 'teal' }, NOW)).toBe(p);
    expect(withSettings(p, {}, NOW)).toBe(p);
  });
  it('a long description is cut; nothing changes on a note', () => {
    expect(withSettings(project(), { description: 'x'.repeat(900) }, NOW).text).toHaveLength(MOST_DESCRIPTION);
    expect(withSettings(C, { name: 'x' }, NOW)).toBe(C);
  });
});

describe('in the files', () => {
  it("a note's file says which project it is in, and reads back the same", () => {
    const text = writeScrap(A);
    expect(text).toContain(`\ngrew_from:\nproject: ${P}\nfiles:\n`);
    expect(text).not.toContain('wall_color');
    expect(readScrap(text).project).toBe(P);
  });
  it("a project's own file keeps its color, and since 2026-12-21 the project it is inside", () => {
    const text = writeScrap(project({ wallColor: 'Peach', project: '20261201-100000-aaaa', text: 'an app' }));
    expect(text).toContain('\nkind: project\ntitle: Summoning sickness\n');
    expect(text).toContain('\nproject: 20261201-100000-aaaa\nwall_color: peach\nfiles:');
    expect(writeScrap(project({ wallColor: 'peach' }))).toContain('\nproject:\nwall_color: peach\nfiles:');
    expect(readScrap(text)).toMatchObject({ kind: 'project', wallColor: 'peach', text: 'an app', project: '20261201-100000-aaaa' });
  });
  it("a project's stages: one line after its color, read back the same; none, no line", () => {
    const stages = [{ name: 'Idea', start: '2026-11-21T09:00:00.000Z' }, { name: 'With Code', start: '2026-12-08T10:00:00.000Z' }];
    const text = writeScrap(project({ wallColor: 'mint', stages }));
    expect(text).toContain('\nwall_color: mint\nstages: Idea 2026-11-21T09:00:00.000Z; With Code 2026-12-08T10:00:00.000Z\nfiles:');
    expect(readScrap(text).stages).toEqual(stages);
    expect(writeScrap(project())).not.toContain('stages:');
    expect(readScrap(writeScrap(project())).stages).toEqual([]);
  });
  it('only a project has stages, and odd ones are left out', () => {
    expect(tidy({ id: A.id, stages: [{ name: 'Idea', start: '2026-11-21T09:00:00.000Z' }] }).stages).toEqual([]);
    expect(tidy({ id: P, kind: 'project', stages: 'Idea soon; Shoot 2026-12-08T10:00:00.000Z' }).stages).toEqual([{ name: 'Shoot', start: '2026-12-08T10:00:00.000Z' }]);
    expect(tidy({ id: P, kind: 'project' }).stages).toEqual([]);
  });
  it('an odd project or color is left out', () => {
    expect(tidy({ id: A.id, project: '../evil' }).project).toBe('');
    expect(tidy({ id: A.id, project: A.id }).project).toBe('');
    expect(tidy({ id: A.id, wallColor: 'mint' }).wallColor).toBe(''); // only a project has a color
    expect(tidy({ id: P, kind: 'project', wallColor: 'red; x' }).wallColor).toBe('');
  });
  it("a project's file is named by its name; it stays a project whatever its words; it has no number and no shelf ring", () => {
    expect(fileNameFor(project())).toBe(`Summoning sickness ${P}.md`);
    expect(kindOf('- [ ] a\n- [ ] b', 'project')).toBe('project');
    expect(numbersOf(ALL).has(P)).toBe(false);
    expect(numbersOf(ALL).get(A.id)).toBe(1);
    expect(ringsOf([project({ shelf: 'Ideas' })]).find((r) => r.shelf === 'Ideas').count).toBe(0);
  });
});

it('projectsFor: Move offers his projects, and the one the note is in even when it is archived (2026-12-24)', () => {
  const p = (id, title, more = {}) => tidy({ id: `20261201-0900${id}-proj`, kind: 'project', title, ...more });
  const [live, put] = [p('01', 'Zine'), p('02', 'Old', { archived: '2026-12-20T09:00:00.000Z' })];
  const note = tidy({ id: '20261202-090000-note', project: put.id });
  expect(projectsFor(note, [live, put, note]).map((one) => one.title)).toEqual(['Old', 'Zine']);
  expect(projectsFor({ ...note, project: live.id }, [live, put]).map((one) => one.title)).toEqual(['Zine']);
  expect(projectsFor(note, [live])).toEqual([live]);
  expect(projectsFor(null, undefined)).toEqual([]);
});
