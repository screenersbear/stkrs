// MAKE THIS A PROJECT (handoff item 22): a note or page becomes its own project in one press. Made-up notes only.
import { describe, it, expect } from 'vitest';
import { nowOwnWords, ownAsk, ownLine, ownProject, ownSaid, withOwnLine, withoutOwnLine } from '../../ui/logic/own-project.mjs';
import { descriptionOf, projectToOpen, mainWallOf, projectWallOf } from '../../ui/logic/projects.mjs';
import { askHtml } from '../../ui/logic/ask-html.mjs';
import { readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';
import { addUpdate, entriesOf, updateCount, wordsOfPage } from '../../ui/logic/page-log.mjs';
import { hasLog, keepHere, phasePage, turnToPage } from '../../ui/logic/thread.mjs';
import { actionsHtml, scrapHtml } from '../../ui/logic/scrap-html.mjs';
import { notebookHtml, notebookOf } from '../../ui/logic/notebook.mjs';

const DATE = new Date(Date.UTC(2026, 11, 20, 18, 0));
const NOW = DATE.toISOString();
const random = () => 0.5;
const OLD = '20261207-150000-olds';
const oldProject = tidy({ id: OLD, kind: 'project', title: 'Made-up shoots', made: '2026-12-07T15:00:00.000Z' });
const page = (over = {}) => tidy({ id: '20261210-090000-page', kind: 'page', made: '2026-12-10T09:00:00.000Z', changed: '2026-12-11T09:00:00.000Z', shelf: 'Writing',
  text: 'Directing myself\nan overview, step by step', place: 5000, ...over });

describe('ownProject from the main wall', () => {
  const made = ownProject(page({ pinned: true }), { date: DATE, random, from: 'phone', offset: 0 });
  it('a project named after its first line, its card where the page was, pinned as it was', () => {
    expect(made.project).toMatchObject({ kind: 'project', title: 'Directing myself', from: 'phone', place: 5000, pinned: true, made: NOW, project: '' });
  });
  it('the page moves in, pinned, its words untouched, its log starting with the project (2026-12-21)', () => {
    expect(made.note).toMatchObject({ id: '20261210-090000-page', project: made.project.id, pinned: true, changed: NOW, kind: 'page' });
    expect(wordsOfPage(made.note.text)).toBe(page().text);
    expect(entriesOf(made.note.text)).toEqual([{ at: '2026-12-20 18:00 (+00:00)', app: true, text: 'Made into a project: Directing myself', files: [] }]);
    expect(hasLog(made.note, [made.note])).toBe(true); // so the log shows
  });
  it('no row is left behind on the main wall', () => expect(made.row).toBe(null));
  it('the project card counts it, and its description is the page\'s first lines', () => {
    const all = [made.project, made.note];
    expect(mainWallOf(all)).toEqual([made.project]);
    expect(projectWallOf(all, made.project.id)).toEqual([made.note]);
    expect(descriptionOf(made.project, all)).toBe('an overview, step by step');
  });
  it('an unpinned page makes an unpinned project card', () => {
    expect(ownProject(page(), { date: DATE, random }).project.pinned).toBe(false);
  });
  it('a loose note works too, and its title wins over its first line', () => {
    const note = tidy({ id: '20261210-090000-note', made: '2026-12-10T09:00:00.000Z', text: 'a line', title: 'Studio days', shelf: 'Shoots' });
    const got = ownProject(note, { date: DATE, random });
    expect(got.project.title).toBe('Studio days');
    expect(got.note).toMatchObject({ kind: 'note', project: got.project.id, pinned: true, text: 'a line' }); // a note has no log
    expect(got.project.from).toBe('mac');
  });
  it('takes the name he gives it, in the project, the log line and the row left behind', () => {
    const got = ownProject(page({ project: OLD }), { name: '  Made-up  lounge ', date: DATE, random, offset: 0 });
    expect(got.project.title).toBe('Made-up lounge');
    expect(entriesOf(got.note.text)[0].text).toBe('Made into a project: Made-up lounge');
    expect(got.row.title).toBe('Made-up lounge · now its own project');
    expect(wordsOfPage(got.note.text)).toBe(page().text); // the page keeps its own title
    expect(ownProject(page(), { name: '   ', date: DATE, random }).project.title).toBe('Directing myself');
  });
  it('a page with a log is named from its writing, never its log', () => {
    const logged = page({ text: addUpdate('', { words: 'Booked a made-up studio' }, DATE, 0) });
    expect(ownProject(logged, { date: DATE, random }).project.title).toBe('A project');
  });
});

describe('ownProject from inside a project', () => {
  const was = page({ project: OLD, pinned: true, stage: { name: 'Shoot', start: '2026-12-08T00:00:00.000Z' } });
  const made = ownProject(was, { date: DATE, random });
  it('the page leaves the old project for the new one, its stage pin left behind', () => {
    expect(made.note).toMatchObject({ project: made.project.id, pinned: true, stage: null });
  });
  it('the new card goes on the main wall, at the top, unpinned', () => {
    expect(made.project).toMatchObject({ place: null, pinned: false, project: '' });
  });
  it('the old project keeps one plain row where the page was, dated as it was, that names the new project', () => {
    expect(made.row).toMatchObject({ kind: 'note', project: OLD, nowProject: made.project.id, title: 'Directing myself · now its own project', text: '',
      made: was.made, changed: was.changed, place: 5000, pinned: true, shelf: 'Writing', sortedBy: 'you', stage: was.stage });
    expect(made.row.id).not.toBe(made.project.id);
    expect(made.row.id).not.toBe(was.id);
  });
  it('two ids made in the same second never clash, even with the same letters', () => {
    expect(made.row.id).toMatch(/^20261220-180000-/);
    expect(made.project.id).toBe('20261220-180000-ssss'); // the same letters both times: the row's last one changes
    expect(made.row.id).toBe('20261220-180000-sssa');
    const a = ownProject(was, { date: DATE, random: () => 0 });
    expect([a.project.id, a.row.id]).toEqual(['20261220-180000-aaaa', '20261220-180000-aaab']);
    let n = 0;
    const steps = () => (n++ < 4 ? 0.5 : 0.1);
    expect(ownProject(was, { date: DATE, random: steps }).row.id).toBe('20261220-180000-dddd');
  });
  it('the row opens the new project while it is there; otherwise it is a plain note', () => {
    const all = [oldProject, made.project, made.note, made.row];
    expect(projectToOpen(made.row, all)).toBe(made.project.id);
    expect(projectToOpen(made.row, [oldProject, made.row])).toBe('');
    expect(projectToOpen(made.project, [])).toBe(made.project.id);
    expect(projectToOpen(made.note, all)).toBe('');
    expect(projectToOpen(null, all)).toBe('');
    expect(projectToOpen(made.row, undefined)).toBe('');
    expect(projectToOpen({ ...made.row, nowProject: made.note.id }, all)).toBe(''); // only a project
  });
  it('the old project\'s description never starts from the row', () => {
    expect(descriptionOf(oldProject, [oldProject, made.row])).toBe('');
  });
  it('the row keeps its header line through its file', () => {
    const file = writeScrap(made.row);
    expect(file).toContain(`\nnow_project: ${made.project.id}\n`);
    expect(readScrap(file).nowProject).toBe(made.project.id);
    expect(writeScrap(was)).not.toContain('now_project');
    expect(tidy({ ...made.row, nowProject: 'nonsense' }).nowProject).toBe('');
    expect(tidy({ ...made.row, nowProject: made.row.id }).nowProject).toBe('');
    expect(tidy({ ...oldProject, nowProject: made.project.id }).nowProject).toBe('');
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
  it('the row and the toast', () => {
    expect(nowOwnWords('Lounge')).toBe('Lounge · now its own project');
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

describe('the notebook after Make this a project', () => {
  const was = page({ project: OLD });
  const made = ownProject(was, { date: DATE, random });
  it('the new project\'s notebook has the starting page first, under Pinned', () => {
    const other = page({ id: '20261219-090000-newr', changed: '2026-12-19T09:00:00.000Z', project: made.project.id, pinned: false, text: 'Step one' });
    const all = [made.project, made.note, other];
    expect(notebookOf(all, made.project.id)).toMatchObject({ pinned: [made.note], pages: [other] });
    const html = notebookHtml(all, made.project.id);
    expect(html.indexOf('<h3 class="sh">Pinned</h3>')).toBeLessThan(html.indexOf('Directing myself'));
    expect(html.indexOf('Directing myself')).toBeLessThan(html.indexOf('<h3 class="sh">Pages</h3>'));
    expect(html.indexOf('<h3 class="sh">Pages</h3>')).toBeLessThan(html.indexOf('Step one'));
  });
  it('only pinned pages: no empty Pages caption', () => {
    const html = notebookHtml([made.project, made.note], made.project.id);
    expect(html).toContain('<h3 class="sh">Pinned</h3>');
    expect(html).not.toContain('Pages</h3>');
    expect(html).not.toContain('No pages yet');
  });
  it('the old project lists the row among its pages, as a plain row that opens', () => {
    const all = [oldProject, made.project, made.note, made.row];
    expect(notebookOf(all, OLD)).toMatchObject({ pinned: [], pages: [made.row], stickers: [] });
    expect(notebookHtml(all, OLD)).toContain(`<button type="button" class="nb-sticker nb-link" data-open="${made.row.id}"><span>Directing myself · now its own project</span><span class="nb-meta">Open</span></button>`);
  });
  it('the row\'s words are escaped', () => {
    const row = { ...made.row, title: '<b> · now its own project' };
    expect(notebookHtml([oldProject, row], OLD)).toContain('&lt;b&gt; · now its own project');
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
  it('the popup says what happens, for a page, a note and from inside a project', () => {
    expect(ownAsk(page())).toEqual({ title: 'Name the new project', words: 'This page goes in it, pinned first. Its log notes the day.',
      field: { label: 'Name', placeholder: 'A name for the project', most: 120, oneLine: true, need: true },
      names: { heading: 'Or use the page’s title', items: ['Directing myself'] }, yes: 'Make it a project', no: 'Not now' });
    const inside = ownAsk(tidy({ id: '20261210-090000-note', text: 'a', project: OLD }));
    expect(inside.words).toBe('This note goes in it, pinned first. Its project keeps a row that opens the new one.');
    expect(inside.names).toEqual({ heading: 'Or use the note’s title', items: ['a'] });
    expect(ownAsk(null)).toMatchObject({ words: 'This note goes in it, pinned first.', names: null });
  });
  it('a page that is only a log offers no title: its log never names a project', () => {
    expect(ownAsk(page({ text: addUpdate('', { words: 'Booked a made-up studio' }, DATE, 0) })).names).toBe(null);
  });
  it('the box he has to fill is marked, any other is not', () => {
    expect(askHtml(ownAsk(page()))).toContain(' data-need=""');
    expect(askHtml({ field: { label: 'Name' } })).not.toContain('data-need');
  });
});
