// A PROJECT'S NOTEBOOK (handoff item 9B): its pages, then the stickers that are not pages yet. Made-up notes only.
import './_clock.mjs';
import { describe, it, expect } from 'vitest';
import { PAGES_ROOM, STAGES_ROOM, WRITING_ROOM, dockFits, pressedSidebar, stagesFit, sidebarsKey, sidebarsOf, toggledSidebar, VIEWS, notebookOf, pageMeta, viewKey, viewOf, viewSwitchHtml, notebookHtml } from '../../ui/logic/notebook.mjs';
import { projectHeadHtml } from '../../ui/logic/project-html.mjs';
import { headHtml } from '../../ui/logic/scrap-html.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const P = '20261207-150000-proj';
const project = tidy({ id: P, kind: 'project', title: 'Claude', made: '2026-12-07T15:00:00.000Z' });
const at = (day) => `2026-12-0${day}T10:00:00.000Z`;
const note = (n, day, extra = {}) => tidy({ id: `20261201-1000${String(n).padStart(2, '0')}-ab${String(n).padStart(2, '0')}`, made: at(1), changed: at(day), text: `Made-up ${n}`, shelf: 'Apps', project: P, ...extra });
const page = (n, day, extra = {}) => note(n, day, { kind: 'page', text: `Made-up page ${n}\nthree more words`, ...extra });

describe('notebookOf', () => {
  it('its pages, then its other notes, each most recently changed first; pinned ones are not lifted', () => {
    const { pages, stickers } = notebookOf([page(1, 3), page(2, 6), note(3, 2), note(4, 5, { pinned: true }), note(5, 7)], P);
    expect(pages.map((s) => s.id.slice(13, 15))).toEqual(['02', '01']);
    expect(stickers.map((s) => s.id.slice(13, 15))).toEqual(['05', '04', '03']);
  });
  it('leaves out notes in other projects, on the main wall, archived, and the project itself', () => {
    const { pages, stickers } = notebookOf([project, page(1, 3), note(2, 3, { project: '' }), note(3, 3, { project: 'other' }), note(4, 3, { archived: at(4) })], P);
    expect(pages).toHaveLength(1);
    expect(stickers).toHaveLength(0);
  });
  it('nothing: two empty lists', () => {
    expect(notebookOf(undefined, P)).toEqual({ pinned: [], pages: [], stickers: [] });
    expect(notebookOf([page(1, 3)], '')).toEqual({ pinned: [], pages: [], stickers: [] });
  });
});

describe('pageMeta', () => {
  it('its words, its updates and the day', () => {
    const text = addUpdate('Made-up page\nthree more words', { words: 'one update' }, new Date(at(6)), 0);
    expect(pageMeta(page(1, 6, { text }))).toBe('5 words · 1 update · 6 Dec');
    expect(pageMeta(page(1, 6))).toBe('6 words · 6 Dec');
  });
  it('one word, more updates', () => {
    let text = 'Solo';
    text = addUpdate(text, { words: 'a' }, new Date(at(5)), 0);
    text = addUpdate(text, { words: 'b' }, new Date(at(6)), 0);
    expect(pageMeta(page(1, 6, { text }))).toBe('1 word · 2 updates · 6 Dec');
  });
  it('an empty page or nothing: 0 words', () => {
    expect(pageMeta({ text: '' })).toBe('0 words');
    expect(pageMeta(undefined)).toBe('0 words');
  });
});

describe('the view he left a project in', () => {
  it('one key per project; the Wall unless it says Notebook', () => {
    expect(VIEWS).toEqual(['wall', 'notebook']);
    expect(viewKey(P)).toBe(`stkrs-project-view-${P}`);
    expect(viewOf('notebook')).toBe('notebook');
    expect(viewOf('wall')).toBe('wall');
  });
  it('nothing saved, or something odd: the Wall', () => {
    expect(viewOf(null)).toBe('wall');
    expect(viewOf('NOTEBOOK')).toBe('wall');
  });
  it('the switch: two words, the open one pressed', () => {
    const html = viewSwitchHtml('notebook');
    expect(html).toContain('<div class="nb-switch" role="group" aria-label="Show the project as">');
    expect(html).toContain('data-nb="wall" aria-pressed="false">Wall</button>');
    expect(html).toContain('data-nb="notebook" aria-pressed="true">Notebook</button>');
    expect(viewSwitchHtml(undefined)).toContain('data-nb="wall" aria-pressed="true"');
  });
  it('sits in the project head, between the name and settings', () => {
    const head = projectHeadHtml(project, 'notebook');
    expect(head.indexOf('project-name')).toBeLessThan(head.indexOf('nb-switch'));
    expect(head.indexOf('nb-switch')).toBeLessThan(head.indexOf('data-proj="settings"'));
    expect(head).toContain('data-nb="notebook" aria-pressed="true"');
    expect(projectHeadHtml(project)).toContain('data-nb="wall" aria-pressed="true"');
  });
});

describe('notebookHtml', () => {
  const all = [project, page(1, 3), page(2, 6), note(3, 2, { text: '<b>pablo</b>' })];
  it('Pages with their meta, the open one marked, then Notes · not pages yet with their day', () => {
    const html = notebookHtml(all, P, { open: page(2, 6).id });
    expect(html).toContain('<h3 class="sh">Pages</h3>');
    expect(html).toContain(`<button type="button" class="nb-page open" data-open="${page(2, 6).id}" aria-current="true"><b>Made-up page 2</b><span class="nb-meta">6 words · 6 Dec</span></button>`);
    expect(html).toContain(`class="nb-page" data-open="${page(1, 3).id}"><b>`);
    expect(html.indexOf('Made-up page 2')).toBeLessThan(html.indexOf('Made-up page 1'));
    expect(html).toContain('<h3 class="sh">Notes · not pages yet</h3>');
    expect(html).toContain('<span>&lt;b&gt;pablo&lt;/b&gt;</span><span class="nb-meta">2 Dec</span>');
  });
  it('the projects inside it come last, to open, without the archived ones', () => {
    const sub = (n, extra = {}) => ({ ...project, id: `20261201-20000${n}-subp`, title: `Made-up <sub> ${n}`, project: P, ...extra });
    const everything = [...all, sub(1), sub(2, { archived: '2026-12-05T10:00:00.000Z' })];
    const html = notebookHtml(all, P, { all: everything });
    expect(html.endsWith('<h3 class="sh">Projects inside</h3><ul class="nb-list"><li><button type="button" class="nb-sticker nb-link" data-open="20261201-200001-subp"><span>Made-up &lt;sub&gt; 1</span><span class="nb-meta">Open</span></button></li></ul></nav>')).toBe(true);
    expect(html).not.toContain('20261201-200002-subp');
    expect(notebookHtml(all, P)).not.toContain('Projects inside');
  });
  it('the Mac: New page on top; the phone: none', () => {
    const mac = notebookHtml(all, P, { mac: true });
    expect(mac).toContain(`<button type="button" class="nb-new" data-new-page><span class="ring-btn" aria-hidden="true">${icon('add')}</span><span>New page</span></button>`);
    expect(mac.indexOf('data-new-page')).toBeLessThan(mac.indexOf('Pages'));
    expect(notebookHtml(all, P)).not.toContain('data-new-page');
  });
  it('no pages yet: says how to start one; no stickers: no notes heading; an empty page is named', () => {
    expect(notebookHtml([project], P)).toContain('No pages yet. Type above to start one, or open a note and press Page.');
    expect(notebookHtml([project], P, { mac: true })).toContain('No pages yet. Press New page to start one');
    expect(notebookHtml([project], P)).not.toContain('Notes');
    expect(notebookHtml([page(1, 3, { text: '' })], P)).toContain('<b>Empty page</b>');
  });
});

describe('a note in a project names it over the shelf', () => {
  it('the project as a small caption, then the shelf button', () => {
    const head = headHtml(note(1, 3), { project: 'Claude <x>' });
    expect(head).toContain('<span class="head-where"><span class="head-project">Claude &lt;x&gt;</span><button type="button" class="sh shelf-btn"');
  });
  it('no project: the shelf alone', () => {
    expect(headHtml(note(1, 3))).not.toContain('head-where');
    expect(headHtml(note(1, 3), { project: '' })).not.toContain('head-project');
  });
});

describe('the notebook, word for word', () => {
  // Handoff 22 (Starky, 2026-12-20): pinned pages head the notebook, under "Pinned", so the page a project was made from
  // is the first thing seen. (Before, a pinned page was not lifted.)
  it('pinned pages are lifted over newer ones, under their own caption, either way round', () => {
    const older = page(1, 3, { pinned: true });
    const newer = page(2, 6);
    expect(notebookOf([older, newer], P)).toMatchObject({ pinned: [older], pages: [newer] });
    expect(notebookOf([newer, older], P)).toMatchObject({ pinned: [older], pages: [newer] });
    const both = notebookOf([page(3, 6, { pinned: true }), page(4, 3, { pinned: true })], P);
    expect(both.pinned.map((s) => s.id.slice(13, 15))).toEqual(['03', '04']);
    expect(both.pages).toEqual([]);
  });
  it('counts words with numbers in them, and words that start with a number', () => {
    expect(pageMeta(page(1, 6, { text: '2 shoots, 10am and 4K' }))).toBe('5 words · 6 Dec');
  });
  it('the whole list, nothing between its rows', () => {
    const a = page(1, 3);
    const b = page(2, 6);
    const c = note(3, 2);
    const d = note(4, 1);
    const html = notebookHtml([a, b, c, d], P);
    expect(html).toBe('<nav class="nb-index" aria-label="The project\'s pages"><h3 class="sh">Pages</h3><ul class="nb-list">'
      + `<li><button type="button" class="nb-page" data-open="${b.id}"><b>Made-up page 2</b><span class="nb-meta">6 words · 6 Dec</span></button></li>`
      + `<li><button type="button" class="nb-page" data-open="${a.id}"><b>Made-up page 1</b><span class="nb-meta">6 words · 3 Dec</span></button></li></ul>`
      + '<h3 class="sh">Notes · not pages yet</h3><ul class="nb-list">'
      + `<li><button type="button" class="nb-sticker" data-open="${c.id}"><span>Made-up 3</span><span class="nb-meta">2 Dec</span></button></li>`
      + `<li><button type="button" class="nb-sticker" data-open="${d.id}"><span>Made-up 4</span><span class="nb-meta">1 Dec</span></button></li></ul></nav>`);
  });
  it('nothing to list: only the heading and the words', () => {
    expect(notebookHtml([], P)).toBe('<nav class="nb-index" aria-label="The project\'s pages"><h3 class="sh">Pages</h3><p class="nb-empty">No pages yet. Type above to start one, or open a note and press Page.</p></nav>');
  });
  it('the switch, whole', () => {
    expect(viewSwitchHtml('wall')).toBe('<div class="nb-switch" role="group" aria-label="Show the project as"><button type="button" class="nb-tab" data-nb="wall" aria-pressed="true">Wall</button><button type="button" class="nb-tab" data-nb="notebook" aria-pressed="false">Notebook</button></div>');
  });
});

describe('a page with only updates', () => {
  it('is named Empty page, never by its Log heading', () => {
    const text = addUpdate('', { words: 'made-up update' }, new Date('2026-12-08T10:00:00.000Z'), 0);
    expect(notebookHtml([page(1, 3, { text })], P)).toContain('<b>Empty page</b>');
  });
});

describe('dockFits and stagesFit (handoff 28: the writing keeps at least WRITING_ROOM)', () => {
  it('docks in a wide window with the sidebar out, Stages beside it too', () => {
    expect(dockFits(1600)).toBe(true);
    expect(stagesFit(1600)).toBe(true);
    expect(dockFits(390 + PAGES_ROOM + 60 + WRITING_ROOM)).toBe(true);
    expect(stagesFit(390 + PAGES_ROOM + 60 + STAGES_ROOM + WRITING_ROOM)).toBe(true);
  });
  it('a half-screen window still docks, Stages stepping aside first', () => {
    expect(dockFits(1135)).toBe(true);
    expect(stagesFit(1135)).toBe(false);
    expect(dockFits(1280)).toBe(true);
    expect(stagesFit(1280)).toBe(false);
    expect(stagesFit(390 + PAGES_ROOM + 60 + STAGES_ROOM + WRITING_ROOM - 1)).toBe(false);
  });
  it('too narrow even without Stages: the page opens over the window', () => {
    expect(dockFits(1000)).toBe(false);
    expect(dockFits(390 + PAGES_ROOM + 60 + WRITING_ROOM - 1)).toBe(false);
  });
  it('counts the thin spine once the sidebar is hidden, and nothing for a hidden Pages list', () => {
    expect(dockFits(1000, true)).toBe(true);
    expect(stagesFit(1000, true)).toBe(true);
    expect(stagesFit(950, true)).toBe(false);
    expect(stagesFit(950, true, true)).toBe(true);
    expect(dockFits(1000, false, true)).toBe(true);
    expect(dockFits(600, true)).toBe(false);
  });
  it('a narrow window (900 or less) has no sidebar or Stages column beside it', () => {
    expect(dockFits(900)).toBe(true);
    expect(stagesFit(900)).toBe(false);
    expect(dockFits(PAGES_ROOM + 60 + WRITING_ROOM)).toBe(true);
    expect(dockFits(PAGES_ROOM + 60 + WRITING_ROOM - 1)).toBe(false);
  });
  it('bad input never docks', () => {
    expect(dockFits()).toBe(false);
    expect(dockFits('wide')).toBe(false);
    expect(dockFits(-5)).toBe(false);
    expect(dockFits(null, true)).toBe(false);
    expect(stagesFit()).toBe(false);
    expect(stagesFit('wide', true, true)).toBe(false);
  });
});

describe('sidebars (handoff 28: Pages and Stages hide, per project)', () => {
  it('a key per project', () => {
    expect(sidebarsKey('20261201-100000-abcd')).toBe('stkrs-sidebars-20261201-100000-abcd');
  });
  it('reads what was hidden', () => {
    expect(sidebarsOf('pages')).toEqual({ pages: true, stages: false });
    expect(sidebarsOf('pages stages')).toEqual({ pages: true, stages: true });
    expect(sidebarsOf('stages')).toEqual({ pages: false, stages: true });
  });
  it('nothing saved, or nonsense, hides nothing', () => {
    expect(sidebarsOf('')).toEqual({ pages: false, stages: false });
    expect(sidebarsOf(null)).toEqual({ pages: false, stages: false });
    expect(sidebarsOf(undefined)).toEqual({ pages: false, stages: false });
    expect(sidebarsOf('pagesstages')).toEqual({ pages: false, stages: false });
  });
  it('a press hides, a second brings it back, each on its own', () => {
    expect(toggledSidebar('', 'pages')).toBe('pages');
    expect(toggledSidebar('pages', 'stages')).toBe('pages stages');
    expect(toggledSidebar('pages stages', 'pages')).toBe('stages');
    expect(toggledSidebar('stages', 'stages')).toBe('');
  });
  it('an unknown sidebar changes nothing', () => {
    expect(toggledSidebar('pages', 'shelves')).toBe('pages');
    expect(toggledSidebar(null, undefined)).toBe('');
  });
  it('a docked notebook list has its ring to hide it; otherwise none', () => {
    const scraps = [{ id: 'p1', kind: 'project', title: 'Made-up' }];
    expect(notebookHtml(scraps, 'p1', { mac: true, dock: true })).toContain('data-side="pages" aria-label="Hide the pages"');
    expect(notebookHtml(scraps, 'p1', { mac: true })).not.toContain('data-side=');
    expect(notebookHtml(scraps, 'p1', {})).not.toContain('data-side=');
  });
});

describe('pressedSidebar: a sidebar ring pressed', () => {
  const both = { pages: true, stages: true };
  it('hides one, and brings it back', () => {
    expect(pressedSidebar('', 'pages', both, 1600)).toEqual({ saved: 'pages', room: true });
    expect(pressedSidebar('', 'stages', both, 1600)).toEqual({ saved: 'stages', room: true });
    expect(pressedSidebar('stages', 'stages', { stages: false }, 1600)).toEqual({ saved: '', room: true });
    expect(pressedSidebar('pages stages', 'stages', { stages: false }, 1600)).toEqual({ saved: 'pages', room: true });
  });
  it('no room for Stages beside the pages: the pages go instead (2026-12-24: the ring did nothing)', () => {
    expect(stagesFit(1100)).toBe(false);
    expect(pressedSidebar('', 'stages', { stages: false }, 1100)).toEqual({ saved: 'pages', room: true });
  });
  it('no room at all: says so', () => {
    expect(pressedSidebar('', 'stages', undefined, 950)).toEqual({ saved: 'pages', room: false });
  });
});
