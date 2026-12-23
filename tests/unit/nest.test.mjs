// A PROJECT INSIDE A PROJECT (Starky, 2026-12-21: "allow nest of projects in wall"). Made-up notes only.
import { describe, it, expect } from 'vitest';
import { MAIN, homesFor, insideWords, nestAsk, nestIn } from '../../ui/logic/nest.mjs';
import { allInside, mainWallOf, newProject, parentsOf, projectsOf, projectWallOf, scatter, subProjectsOf } from '../../ui/logic/projects.mjs';
import { deleteAllAsk, deleteAsk, holdMenuHtml } from '../../ui/logic/hold-html.mjs';
import { folderCount, NEW_INSIDE, projectCardHtml, projectHeadHtml, projectMoveHtml, projectSettingsHtml } from '../../ui/logic/project-html.mjs';
import { projectTouched } from '../../ui/logic/wall-sections.mjs';
import { wallHtml } from '../../ui/logic/wall-html.mjs';
import { readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';

const NOW = '2026-12-21T12:00:00.000Z';
const OLD = '2026-12-01T10:00:00.000Z';
const id = (name) => `20261201-100000-${name}`;
const project = (name, title, inside = '', over = {}) => tidy({ id: id(name), kind: 'project', title, made: OLD, project: inside && id(inside), ...over });
const note = (name, inside = '', over = {}) => tidy({ id: id(name), made: OLD, text: `Made-up ${name}`, shelf: 'Apps', project: inside && id(inside), ...over });
// Studio > Shoots > Pier, and Zine beside them. n1 in Studio, n2 in Shoots, n3 in Pier, n4 loose.
const studio = project('stud', 'Studio');
const shoots = project('shoo', 'Shoots', 'stud');
const pier = project('pier', 'Pier', 'shoo');
const zine = project('zine', 'Zine');
const [n1, n2, n3, n4] = [note('nte1', 'stud'), note('nte2', 'shoo'), note('nte3', 'pier', { changed: NOW }), note('nte4')];
const ALL = [studio, shoots, pier, zine, n1, n2, n3, n4];
const ids = (list) => list.map((s) => s.id.slice(-4));
const LOOP = [project('aaaa', 'A', 'bbbb'), project('bbbb', 'B', 'aaaa'), project('cccc', 'C', 'aaaa')];

describe('what is inside what', () => {
  it('the projects over one, nearest first; none on the main wall, for a missing one, or nothing', () => {
    expect(ids(parentsOf(pier, ALL))).toEqual(['shoo', 'stud']);
    expect(ids(parentsOf(n3, ALL))).toEqual(['pier', 'shoo', 'stud']);
    expect(parentsOf(studio, ALL)).toEqual([]);
    expect(parentsOf(pier, [pier])).toEqual([]);
    expect(parentsOf(project('oddd', 'Odd', 'nte1'), ALL)).toEqual([]); // a note holds nothing
    expect(parentsOf(undefined, ALL)).toEqual([]);
    expect(parentsOf(pier, undefined)).toEqual([]);
  });
  it('two projects inside each other are inside nothing, so both stay on the main wall', () => {
    expect(parentsOf(LOOP[0], LOOP)).toEqual([]);
    expect(ids(parentsOf(LOOP[2], LOOP))).toEqual(['aaaa', 'bbbb']); // and it ends
    expect(ids(mainWallOf(LOOP))).toEqual(['aaaa', 'bbbb']);
    expect(ids(allInside(LOOP, id('aaaa')))).toEqual(['cccc']);
  });
  it('a nested project leaves the main wall; one whose project is gone comes back', () => {
    expect(ids(mainWallOf(ALL))).toEqual(['stud', 'zine', 'nte4']);
    expect(ids(mainWallOf([shoots, pier, n2]))).toEqual(['shoo']);
  });
  it('the projects right inside one, and everything all the way down', () => {
    expect(ids(subProjectsOf(ALL, studio.id))).toEqual(['shoo']);
    expect(subProjectsOf(ALL, '')).toEqual([]);
    expect(subProjectsOf(undefined, studio.id)).toEqual([]);
    expect(ids(allInside(ALL, studio.id))).toEqual(['nte1', 'shoo', 'nte2', 'pier', 'nte3']);
    expect(allInside(ALL, zine.id)).toEqual([]);
    expect(ids(projectWallOf(ALL, studio.id))).toEqual(['nte1']); // stickers only, as before
  });
  it('a project inside an archived one is put away with it', () => {
    const put = ALL.map((s) => (s === studio ? { ...s, archived: NOW } : s));
    expect(ids(projectsOf(put))).toEqual(['zine']);
    expect(ids(projectsOf(ALL))).toEqual(['pier', 'shoo', 'stud', 'zine']);
    expect(ids(mainWallOf(put))).toEqual(['stud', 'zine', 'nte4']);
  });
  it('a change deep inside counts as the outer project changing', () => {
    expect(projectTouched(studio, ALL)).toBe(Date.parse(NOW));
    expect(projectTouched(zine, ALL)).toBe(Date.parse(OLD));
  });
  it('is kept in the project\'s own file, and a project is never inside itself', () => {
    expect(readScrap(writeScrap(shoots)).project).toBe(studio.id);
    expect(project('self', 'Self', 'self').project).toBe('');
  });
  it('a new project starts inside the one it was made in, or on the main wall', () => {
    const date = new Date(NOW);
    expect(newProject('New', { date, project: studio.id }).project).toBe(studio.id);
    expect(newProject('New', { date }).project).toBe('');
    expect(newProject('New', { date, project: undefined }).project).toBe('');
  });
});

describe('moving a project', () => {
  it('can go in any project but itself, where it is, and what is inside it', () => {
    expect(ids(homesFor(shoots, ALL))).toEqual(['zine']);
    expect(ids(homesFor(pier, ALL))).toEqual(['stud', 'zine']);
    expect(ids(homesFor(studio, ALL))).toEqual(['zine']);
    expect(homesFor(studio, [studio])).toEqual([]);
  });
  it('asks where: the main wall first when it is inside one, each project with where it is', () => {
    expect(nestAsk(shoots, ALL)).toEqual({ title: 'Move Shoots', words: 'Everything in it goes with it.', yes: '',
      picks: [{ id: MAIN, label: 'The main wall', words: 'Out of Studio' }, { id: zine.id, label: 'Zine', words: '' }] });
    expect(nestAsk(zine, ALL).picks).toEqual([{ id: pier.id, label: 'Pier', words: 'In Shoots' }, { id: shoots.id, label: 'Shoots', words: 'In Studio' }, { id: studio.id, label: 'Studio', words: '' }]);
    expect(nestAsk(zine, [zine, n4])).toBe(null);
  });
  it('goes in and out, changed now', () => {
    expect(nestIn(zine, studio.id, ALL, NOW)).toEqual({ ...zine, project: studio.id, changed: NOW });
    expect(nestIn(pier, MAIN, ALL, NOW)).toEqual({ ...pier, project: '', changed: NOW });
  });
  it('stays as it was where it cannot go: inside itself or its own, where it is, nowhere, or not a project', () => {
    expect(nestIn(studio, studio.id, ALL, NOW)).toBe(studio);
    expect(nestIn(studio, pier.id, ALL, NOW)).toBe(studio);
    expect(nestIn(pier, shoots.id, ALL, NOW)).toBe(pier);
    expect(nestIn(zine, 'gone', ALL, NOW)).toBe(zine);
    expect(nestIn(zine, MAIN, ALL, NOW)).toBe(zine);
    expect(nestIn(n1, zine.id, ALL, NOW)).toBe(n1);
    expect(nestIn(undefined, zine.id, ALL, NOW)).toBe(undefined);
  });
});

describe('deleting a project with projects in it', () => {
  it('what is kept moves up one: into the project it was in, or the main wall', () => {
    expect(scatter(ALL, shoots.id, NOW).map((s) => [s.id.slice(-4), s.project, s.changed])).toEqual([['nte2', studio.id, NOW], ['pier', studio.id, NOW]]);
    expect(scatter(ALL, studio.id, NOW).map((s) => [s.id.slice(-4), s.project])).toEqual([['nte1', ''], ['shoo', '']]);
    expect(scatter(undefined, studio.id, NOW)).toEqual([]);
  });
  it('says what is inside', () => {
    expect(insideWords([n1])).toBe('1 sticker');
    expect(insideWords([n1, n2, pier])).toBe('2 stickers and 1 project');
    expect(insideWords([pier, zine])).toBe('2 projects');
    expect(insideWords([])).toBe('');
    expect(insideWords(undefined)).toBe('');
  });
  it('asks with the counts: what is right in it to keep, everything to delete', () => {
    const asked = deleteAsk(studio, ALL);
    expect(asked.picks.map((p) => p.label)).toEqual(['Keep its 1 sticker and 1 project', 'Delete its 3 stickers and 2 projects too']);
    expect(asked.picks[0].words).toBe('They go back on the main wall, as they are.');
    const inner = deleteAsk(shoots, ALL);
    expect(inner.picks[0]).toEqual({ id: 'keep', label: 'Keep its 1 sticker and 1 project', words: 'They go up into Studio, as they are.' });
    const only = deleteAsk(shoots, [studio, shoots, pier]);
    expect(only.picks.map((p) => p.label)).toEqual(['Keep its project', 'Delete its project too']);
    expect(only.picks[0].words).toBe('It goes up into Studio, as it is.');
    expect(deleteAsk(zine, ALL).yes).toBe('Delete project');
  });
  it('asks once more with everything counted', () => {
    expect(deleteAllAsk(studio, ALL)).toMatchObject({ title: 'Delete all 3 stickers and 2 projects for good?', yes: 'Delete all 5' });
    expect(deleteAllAsk(shoots, [studio, shoots, pier])).toMatchObject({ title: 'Delete its project for good?', yes: 'Delete it' });
  });
});

describe('drawn', () => {
  it('the folder and the held folder count the projects on its wall, not archived ones', () => {
    expect(folderCount([n1], 2)).toBe('1 sticker · 2\u00a0projects');
    expect(projectCardHtml(studio, ALL)).toContain('<span>1 sticker · 1\u00a0project</span>');
    expect(projectCardHtml(studio, ALL)).toContain('aria-label="Project: Studio, 1 sticker · 1\u00a0project"');
    const put = [studio, { ...shoots, archived: NOW }, n1];
    expect(projectCardHtml(studio, put)).toContain('<span>1 sticker</span>');
    expect(holdMenuHtml(studio, ALL)).toContain('1 on its wall · 1 project<');
    expect(holdMenuHtml(studio, [...ALL, project('more', 'More', 'stud')])).toContain('1 on its wall · 2 projects<');
    expect(holdMenuHtml(studio, put)).toContain('1 on its wall<');
  });
  it("the head names the project it is inside, and back goes there", () => {
    const html = projectHeadHtml(shoots, 'wall', { parent: { ...studio, title: 'Studio <1>' } });
    expect(html).toContain('aria-label="Back to Studio &lt;1&gt;"');
    expect(html).toContain('<span class="sh">In Studio &lt;1&gt;</span><b>Shoots</b>');
  });
  it('its settings move it', () => {
    expect(projectSettingsHtml(studio)).toContain('data-set="move">Move project</button>');
  });
  it("Move in a note says which project a nested one is in", () => {
    const html = projectMoveHtml(n4, projectsOf(ALL));
    expect(html).toContain('<span>Pier <span class="dim">in Shoots</span></span>');
    expect(html).toContain('<span>Studio</span>');
  });
  it("a project's wall: its projects as folders over its stickers, only those right inside", () => {
    const html = wallHtml([n1], { project: studio, all: ALL, now: Date.parse(NOW) });
    expect(html.match(/class="card folder"/g)).toHaveLength(1);
    expect(html).toContain('>Shoots</button>');
    expect(html).not.toContain(NEW_INSIDE);
    expect(html.indexOf('project-row')).toBeLessThan(html.indexOf('Made-up nte1'));
  });
  it('no projects in it yet: a button to start one; neither while a shelf is picked', () => {
    expect(wallHtml([], { project: zine, all: ALL })).toContain(NEW_INSIDE);
    expect(NEW_INSIDE).toContain('data-new-project');
    const picked = wallHtml([n1], { project: studio, all: ALL, shelf: 'Apps' });
    expect(picked).not.toContain('project-row');
    expect(picked).not.toContain('data-new-project');
  });
  it('projects in it but no stickers: it does not say it is empty', () => {
    const html = wallHtml([], { project: studio, all: [studio, shoots] });
    expect(html).toContain('No stickers here yet. Type above to add one.');
    expect(html).not.toContain('Nothing in this project yet.');
    expect(wallHtml([], { project: studio, all: [studio, { ...shoots, archived: NOW }] })).toContain('Type above to add to it, or use Move in a note.');
  });
});
