// MAKE THIS A PROJECT (handoff item 22): a note or page becomes its own project in one press. Made-up notes only.
import { describe, it, expect } from 'vitest';
import { notOwn, ownAsk, ownLine, ownProject, ownSaid, withOwnLine, withoutOwnLine } from '../../ui/logic/own-project.mjs';
import { descriptionOf, projectToOpen, mainWallOf, projectWallOf } from '../../ui/logic/projects.mjs';
import { askHtml } from '../../ui/logic/ask-html.mjs';
import { readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';
import { addUpdate, entriesOf, updateCount, wordsOfPage } from '../../ui/logic/page-log.mjs';
import { hasLog, keepHere, phasePage, turnToPage } from '../../ui/logic/thread.mjs';
import { actionsHtml, scrapHtml } from '../../ui/logic/scrap-html.mjs';
import { notebookHtml, notebookOf } from '../../ui/logic/notebook.mjs';
import { wallHtml } from '../../ui/logic/wall-html.mjs';
import { cardHtml } from '../../ui/logic/card-html.mjs';

const DATE = new Date(Date.UTC(2026, 11, 20, 18, 0));
const NOW = DATE.toISOString();
const random = () => 0.5;
const OLD = '20261207-150000-olds';
const oldProject = tidy({ id: OLD, kind: 'project', title: 'Made-up shoots', made: '2026-12-07T15:00:00.000Z' });
const page = (over = {}) => tidy({ id: '20261210-090000-page', kind: 'page', made: '2026-12-10T09:00:00.000Z', changed: '2026-12-11T09:00:00.000Z', shelf: 'Writing',
  text: 'Directing myself\nan overview, step by step', place: 5000, ...over });

describe('ownProject from the main wall (handoff 26: the note stays where it is)', () => {
  const made = ownProject(page({ pinned: true }), { date: DATE, random, from: 'phone', offset: 0 });
  it('a project named after its first line, its card where the page was, unpinned, remembering the page', () => {
    expect(made.project).toMatchObject({ kind: 'project', title: 'Directing myself', from: 'phone', place: 5000, pinned: false, made: NOW, project: '',
      startedFrom: '20261210-090000-page', startedName: 'Directing myself' });
  });
  it('the page stays where it was, pinned as it was, its words untouched, marked with the project, its log saying so', () => {
    expect(made.note).toMatchObject({ id: '20261210-090000-page', project: '', pinned: true, changed: NOW, kind: 'page', becameProject: made.project.id });
    expect(wordsOfPage(made.note.text)).toBe(page().text);
    expect(entriesOf(made.note.text)).toEqual([{ at: '2026-12-20 18:00 (+00:00)', app: true, text: 'Made into a project: Directing myself', files: [] }]);
    expect(hasLog(made.note, [made.note])).toBe(true); // so the log shows
  });
  it('nothing is left behind and nothing moves in: the project is empty, its description from the page', () => {
    expect(made.row).toBe(undefined);
    const all = [made.project, made.note];
    expect(mainWallOf(all)).toEqual(all);
    expect(projectWallOf(all, made.project.id)).toEqual([]);
    expect(descriptionOf(made.project, all)).toBe('an overview, step by step');
    expect(descriptionOf(made.project, [made.project])).toBe(''); // the page binned: nothing to say
    expect(descriptionOf(made.project, undefined)).toBe('');
  });
  it('a loose note works too, and its title wins over its first line', () => {
    const note = tidy({ id: '20261210-090000-note', made: '2026-12-10T09:00:00.000Z', text: 'a line', title: 'Studio days', shelf: 'Shoots' });
    const got = ownProject(note, { date: DATE, random });
    expect(got.project).toMatchObject({ title: 'Studio days', startedName: 'Studio days', from: 'mac' });
    expect(got.note).toMatchObject({ kind: 'note', project: '', pinned: false, text: 'a line', becameProject: got.project.id }); // a note has no log
  });
  it('takes the name he gives it, in the project and the log line; the page keeps its own name', () => {
    const got = ownProject(page({ project: OLD }), { name: '  Made-up  lounge ', date: DATE, random, offset: 0 });
    expect(got.project).toMatchObject({ title: 'Made-up lounge', startedName: 'Directing myself' });
    expect(entriesOf(got.note.text)[0].text).toBe('Made into a project: Made-up lounge');
    expect(wordsOfPage(got.note.text)).toBe(page().text);
    expect(ownProject(page(), { name: '   ', date: DATE, random }).project.title).toBe('Directing myself');
  });
  it('a page with a log is named from its writing, never its log', () => {
    const logged = page({ text: addUpdate('', { words: 'Booked a made-up studio' }, DATE, 0) });
    expect(ownProject(logged, { date: DATE, random }).project.title).toBe('A project');
  });
});

describe('ownProject from inside a project', () => {
  const stage = { name: 'Shoot', start: '2026-12-08T00:00:00.000Z' };
  const was = page({ project: OLD, pinned: true, stage });
  const made = ownProject(was, { date: DATE, random });
  it('the page stays in its project and stage, pinned as it was', () => {
    expect(made.note).toMatchObject({ project: OLD, pinned: true, stage, becameProject: made.project.id });
  });
  it('the new card goes on the main wall, at the top, unpinned', () => {
    expect(made.project).toMatchObject({ place: null, pinned: false, project: '' });
  });
  it('the old project is untouched: no row, its description as before', () => {
    expect(projectWallOf([oldProject, made.project, made.note], OLD)).toEqual([made.note]);
    expect(projectToOpen(made.note, [oldProject, made.project, made.note])).toBe(''); // the page opens as itself
  });
  it('both marks go through their files', () => {
    expect(readScrap(writeScrap(made.note)).becameProject).toBe(made.project.id);
    expect(readScrap(writeScrap(made.project))).toMatchObject({ startedFrom: was.id, startedName: 'Directing myself' });
  });
});

describe('the rows item 22 left still open their project', () => {
  const row = tidy({ id: '20261220-180000-rowa', kind: 'note', title: 'X · now its own project', project: OLD, nowProject: '20261220-180000-proj' });
  const p = tidy({ id: '20261220-180000-proj', kind: 'project', title: 'X' });
  it('while it is there', () => {
    expect(projectToOpen(row, [oldProject, p, row])).toBe(p.id);
    expect(projectToOpen(row, [oldProject, row])).toBe('');
    expect(projectToOpen(p, [])).toBe(p.id);
    expect(projectToOpen(null, [])).toBe('');
    expect(projectToOpen(row, undefined)).toBe('');
    expect(projectToOpen({ ...row, nowProject: OLD }, [{ ...oldProject, kind: 'note' }])).toBe(''); // only a project
  });
  it('the old project\'s description never starts from it', () => {
    expect(descriptionOf(oldProject, [oldProject, row])).toBe('');
    expect(descriptionOf(undefined, [row])).toBe('');
  });
  it('the old project\'s notebook lists it among its pages as a plain row that opens, its words escaped', () => {
    expect(notebookOf([oldProject, p, row], OLD)).toMatchObject({ pinned: [], pages: [row], stickers: [] });
    expect(notebookHtml([oldProject, p, row], OLD)).toContain(`<button type="button" class="nb-sticker nb-link" data-open="${row.id}"><span>X · now its own project</span><span class="nb-meta">Open</span></button>`);
    expect(notebookHtml([oldProject, { ...row, title: '<b> · now its own project' }], OLD)).toContain('&lt;b&gt; · now its own project');
  });
  it('pinned pages come first under Pinned, with no empty Pages caption when they are all there is', () => {
    const pinned = page({ project: OLD, pinned: true });
    const other = page({ id: '20261219-090000-newr', changed: '2026-12-19T09:00:00.000Z', project: OLD, text: 'Step one' });
    const html = notebookHtml([oldProject, pinned, other], OLD);
    expect(html.indexOf('<h3 class="sh">Pinned</h3>')).toBeLessThan(html.indexOf('Directing myself'));
    expect(html.indexOf('Directing myself')).toBeLessThan(html.indexOf('<h3 class="sh">Pages</h3>'));
    expect(html.indexOf('<h3 class="sh">Pages</h3>')).toBeLessThan(html.indexOf('Step one'));
    const alone = notebookHtml([oldProject, pinned], OLD);
    expect(alone).not.toContain('Pages</h3>');
    expect(alone).not.toContain('No pages yet');
  });
});

describe('Undo (notOwn)', () => {
  it('takes the mark and the log line off; what was written since stays', () => {
    const made = ownProject(page(), { date: DATE, random, offset: 0 });
    const later = { ...made.note, text: addUpdate(made.note.text, { words: 'Wrote more' }, new Date(Date.UTC(2026, 11, 21)), 0) };
    const back = notOwn(later, made, page(), '2026-12-21T10:00:00.000Z');
    expect(back).toMatchObject({ becameProject: '', changed: '2026-12-21T10:00:00.000Z', project: '' });
    expect(entriesOf(back.text).map((e) => e.text)).toEqual(['Wrote more']);
    expect(notOwn(made.note, made, undefined, NOW).text).toBe(page().text);
  });
  it('a second project from the same page: Undo keeps the first one\'s mark and line', () => {
    const first = ownProject(page(), { name: 'One', date: DATE, random, offset: 0 });
    const second = ownProject(first.note, { name: 'Two', date: new Date(Date.UTC(2026, 11, 21)), random: () => 0.1, offset: 0 });
    const back = notOwn(second.note, second, first.note, NOW);
    expect(back.becameProject).toBe(first.project.id);
    expect(entriesOf(back.text).map((e) => e.text)).toEqual(['Made into a project: One']);
  });
  it('withoutOwnLine with a name takes only that one', () => {
    const text = withOwnLine(page({ text: withOwnLine(page(), 'One', DATE, 0) }), 'Two', new Date(Date.UTC(2026, 11, 21)), 0);
    expect(entriesOf(withoutOwnLine(text, 'One')).map((e) => e.text)).toEqual(['Made into a project: Two']);
    expect(withoutOwnLine(text, 'Three')).toBe(text);
  });
});

describe('ownProject, nothing to do', () => {
  it('no note, a project, or no good date', () => {
    expect(ownProject(null, { date: DATE })).toBe(null);
    expect(ownProject(oldProject, { date: DATE })).toBe(null);
    expect(ownProject(page(), {})).toBe(null);
    expect(ownProject(page())).toBe(null);
    expect(ownProject(page(), { date: new Date('nonsense') })).toBe(null);
  });
});

describe('words', () => {
  it('the toast', () => {
    expect(ownSaid({ project: { title: 'Lounge' } })).toBe('Now its own project: Lounge.');
    expect(ownSaid({ project: { title: '' } })).toBe('Now its own project: A project.');
  });
});

describe('a page is just writing until it has a log (hasLog)', () => {
  it('no updates: no log; a first update: a log', () => {
    expect(hasLog(page(), [])).toBe(false);
    expect(hasLog(page({ text: addUpdate('Words', { words: 'First' }, DATE, 0) }), [])).toBe(true);
  });
  it('a note turned into a page has only its "Started as" line: still no log', () => {
    const turned = turnToPage(tidy({ id: '20261210-090000-note', made: '2026-12-10T09:00:00.000Z', text: 'a line' }), { date: DATE, offset: 0 });
    expect(hasLog(turned, [turned])).toBe(false);
  });
  it('a phase kept here gives it a log from then', () => {
    const kept = keepHere(page(), 'shoot', { date: DATE, offset: 0 });
    expect(hasLog(kept, [kept])).toBe(true);
  });
  it('a page in a thread of pages has the thread\'s log', () => {
    const { page: first, child } = phasePage(page(), 'shoot', [page()], { date: DATE, random, offset: 0 });
    expect(hasLog(child, [first, child])).toBe(true);
    expect(hasLog(first, [first, child])).toBe(true);
  });
  it('not a page, or nothing', () => {
    expect(hasLog(tidy({ id: '20261210-090000-note', text: 'a' }), [])).toBe(false);
    expect(hasLog(null, [])).toBe(false);
    expect(hasLog(page(), undefined)).toBe(false);
  });
});

describe('the Update and Project rings', () => {
  const acts = (html) => [...html.matchAll(/data-act="(\w+)"/g)].map((m) => m[1]);
  it('a page with no log has Update in its row, after Attach', () => {
    expect(acts(actionsHtml(page()))).toEqual(['pin', 'attach', 'update', 'project', 'share', 'more']);
    expect(actionsHtml(page())).toContain('aria-label="Update"');
  });
  it('it stays once the page has a log or Update was pressed (2026-12-21); a note has none', () => {
    expect(acts(actionsHtml(page({ text: addUpdate('W', { words: 'x' }, DATE, 0) })))).toEqual(['pin', 'attach', 'update', 'project', 'share', 'more']);
    expect(acts(actionsHtml(page(), { logOn: true }))).toContain('update');
    expect(acts(actionsHtml(tidy({ id: '20261210-090000-note', text: 'a' })))).not.toContain('update');
  });
  it('Project is in the row where Move was, and Move is in More (handoff 23)', () => {
    expect(acts(actionsHtml(tidy({ id: '20261210-090000-note', text: 'a' })))).toEqual(['pin', 'attach', 'project', 'share', 'more']);
    expect(actionsHtml(page())).toContain('<span class="sh">Project</span>');
    expect(acts(actionsHtml(page(), { open: 'more' }))).toEqual(['move', 'archive', 'bin', 'color', 'more']);
  });
  it('Update pressed: the log and its bar show, with the tabs', () => {
    const html = scrapHtml(page(), { logOn: true, tab: 'log', scraps: [] });
    expect(html).toContain('page-tabs');
    expect(html).toContain('class="log-add"');
    expect(html).toContain('<div class="page-cols on-log">');
  });
});

describe('Where it started, on the new project, and Became a project, on the note (handoff 26)', () => {
  const was = page({ project: OLD });
  const made = ownProject(was, { date: DATE, random });
  const all = [oldProject, made.project, made.note];
  it('the new project\'s notebook starts with the slim line, then says it has no pages yet', () => {
    const html = notebookHtml(all, made.project.id);
    expect(html).toContain(`<p class="started"><span class="sh">Where it started</span><button type="button" class="b-link" data-open="${was.id}">Directing myself</button></p>`);
    expect(html.indexOf('class="started"')).toBeLessThan(html.indexOf('No pages yet'));
    expect(notebookOf(all, made.project.id)).toEqual({ pinned: [], pages: [], stickers: [] });
  });
  it('the new project\'s wall: the line on top, nothing else in it', () => {
    const html = wallHtml([], { all, project: made.project });
    expect(html.indexOf('class="started"')).toBeGreaterThan(-1);
    expect(html.indexOf('class="started"')).toBeLessThan(html.indexOf('wall-empty'));
    expect(wallHtml([], { all, project: oldProject })).not.toContain('class="started"');
  });
  it('the page says where it went, and its card says so at the foot', () => {
    const html = scrapHtml(made.note, { scraps: all });
    expect(html).toContain('<p class="became-project"><span class="sh">Became a project</span><button type="button" class="b-link" data-act="to-project">Directing myself</button></p>');
    expect(html.indexOf('scrap-top')).toBeLessThan(html.indexOf('became-project'));
    expect(cardHtml(made.note)).toContain('became a project');
    expect(cardHtml(was)).not.toContain('became a project');
  });
  it('the old project\'s notebook lists the page as before, no row', () => {
    expect(notebookOf(all, OLD)).toMatchObject({ pages: [made.note] });
  });
});

describe('the log line and the popup (Starky, 2026-12-21)', () => {
  it('a page with a log keeps its updates under the new line', () => {
    const logged = page({ text: addUpdate('Words', { words: 'Booked it' }, new Date(Date.UTC(2026, 11, 12)), 0) });
    const text = withOwnLine(logged, 'Lounge', DATE, 0);
    expect(entriesOf(text).map((e) => e.text)).toEqual(['Made into a project: Lounge', 'Booked it']);
    expect(updateCount(text)).toBe(2);
    expect(ownLine('X')).toBe('Made into a project: X');
  });
  it('a note is left as it is', () => {
    expect(withOwnLine(tidy({ id: '20261210-090000-note', text: 'a line' }), 'Lounge', DATE, 0)).toBe('a line');
  });
  it('Undo takes the line out and keeps the rest', () => {
    const logged = addUpdate('Words', { words: 'Booked it' }, new Date(Date.UTC(2026, 11, 12)), 0);
    const text = withOwnLine(page({ text: logged }), 'Lounge', DATE, 0);
    expect(withoutOwnLine(text)).toBe(logged);
    expect(withoutOwnLine(withOwnLine(page(), 'Lounge', DATE, 0))).toBe(page().text); // the log it started goes too
    expect(withoutOwnLine('Just words')).toBe('Just words');
    expect(withoutOwnLine(undefined)).toBe('');
    const his = addUpdate('W', { words: 'Made into a project: mine' }, DATE, 0); // his own words, not the app's
    expect(withoutOwnLine(his)).toBe(his);
  });
  it('the popup says what happens, for a page and a note', () => {
    expect(ownAsk(page())).toEqual({ title: 'Name the new project', words: 'This page stays where it is; the project starts with a link back to it. Its log notes the day.',
      field: { label: 'Name', placeholder: 'A name for the project', most: 120, oneLine: true, need: true },
      names: { heading: 'Or use the page’s title', items: ['Directing myself'] }, yes: 'Make it a project', no: 'Not now' });
    const inside = ownAsk(tidy({ id: '20261210-090000-note', text: 'a', project: OLD }));
    expect(inside.words).toBe('This note stays where it is; the project starts with a link back to it.');
    expect(inside.names).toEqual({ heading: 'Or use the note’s title', items: ['a'] });
    expect(ownAsk(null)).toMatchObject({ words: 'This note stays where it is; the project starts with a link back to it.', names: null });
  });
  it('a page that is only a log offers no title: its log never names a project', () => {
    expect(ownAsk(page({ text: addUpdate('', { words: 'Booked a made-up studio' }, DATE, 0) })).names).toBe(null);
  });
  it('the box he has to fill is marked, any other is not', () => {
    expect(askHtml(ownAsk(page()))).toContain(' data-need=""');
    expect(askHtml({ field: { label: 'Name' } })).not.toContain('data-need');
  });
});
