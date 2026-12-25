// PROJECTS, DRAWN (handoff item 8A; the 01 and 02 mockups; as folders since item 9A). Made-up notes only.
import { describe, it, expect } from 'vitest';
import { MOST_ROW, NEWEST_ROW, rowShown, STACK, MOST_DOTS, NEW_FOLDER, folderCount, folderFill, projectCardHtml, projectRowHtml, projectHeadHtml, projectSettingsHtml, projectMoveHtml } from '../../ui/logic/project-html.mjs';
import { wallHtml } from '../../ui/logic/wall-html.mjs';
import { moveHtml } from '../../ui/logic/scrap-html.mjs';
import { projectsHtml } from '../../ui/logic/settings-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const P = '20261207-150000-proj';
const project = (over = {}) => tidy({ id: P, kind: 'project', title: 'Summoning <sickness>', made: '2026-12-07T15:00:00.000Z', ...over });
const sticker = (n, over = {}) => tidy({ id: `20261201-1000${String(n).padStart(2, '0')}-ab${String(n).padStart(2, '0')}`, made: `2026-12-01T10:00:${String(n).padStart(2, '0')}.000Z`, text: `Made-up ${n}`, shelf: 'Apps', project: P, ...over });

describe('projectCardHtml (a folder)', () => {
  it('"Project", the name, the start of its first note, the count and a dot per note, on its folder color', () => {
    const html = projectCardHtml(project(), [project(), sticker(1, { shelf: 'Ideas', kind: 'list', text: '- [ ] gaffer tape' }), sticker(2)]);
    expect(html).toContain(`<article class="card folder" data-id="${P}" data-project="true" style="--folder: color-mix(in srgb, #13803F 30%, #fff); --wall: #E9F3EA">`);
    expect(html).toContain('<p class="folder-cap">Project</p>');
    expect(html).toContain(`<h3 class="folder-name"><button type="button" class="card-open" data-open="${P}" aria-label="Project: Summoning &lt;sickness&gt;, 2 notes">Summoning &lt;sickness&gt;</button></h3>`);
    expect(html).toContain('<p class="folder-words">gaffer tape</p>');
    expect(html).toContain('<p class="folder-foot"><span>2 notes</span>');
    expect(html).not.toContain(STACK); // the stack edge and mark went with the folders
    expect(html.match(/<svg class="dot"/g)).toHaveLength(2);
  });
  it('his description, cut on the folder; one note; a pinned project says so', () => {
    const html = projectCardHtml(project({ text: 'x'.repeat(200), pinned: true }), [sticker(1)]);
    expect(html).toContain(`<p class="folder-words">${'x'.repeat(139)}…</p>`);
    expect(html).toContain('<span>1 note</span>');
    expect(html).toContain(', 1 note, pinned"');
  });
  it('an empty project: no words, no dots; many stickers: the dots stop and say how many more', () => {
    expect(projectCardHtml(project(), [])).not.toContain('folder-words');
    expect(projectCardHtml(project(), [])).toContain('<span>0 notes</span><span class="project-dots"></span>');
    const many = Array.from({ length: MOST_DOTS + 3 }, (_, i) => sticker(i + 1));
    const html = projectCardHtml(project({ text: 'x' }), many);
    expect(html.match(/<svg class="dot"/g)).toHaveLength(MOST_DOTS);
    expect(html).toContain('<span class="more">+3</span>');
  });
  it('search words sit on the highlighter', () => {
    expect(projectCardHtml(project({ title: 'Lounge' }), [], { query: 'lounge' })).toContain('<mark>Lounge</mark>');
  });
});

describe('folderCount and folderFill', () => {
  it('notes, then pages when there are some', () => {
    expect(folderCount([sticker(1), sticker(2, { kind: 'page' }), sticker(3, { kind: 'page' })])).toBe('3 notes · 2 pages');
    expect(folderCount([sticker(1, { kind: 'page' })])).toBe('1 note · 1 page');
    expect(folderCount([sticker(1)])).toBe('1 note');
  });
  it('none or nothing: 0 notes', () => {
    expect(folderCount([])).toBe('0 notes');
    expect(folderCount(undefined)).toBe('0 notes');
  });
  it("its wall color's deeper step, 30% into white; Mint for an unknown color", () => {
    expect(folderFill(project({ wallColor: 'peach' }))).toBe('color-mix(in srgb, #FF8A3D 30%, #fff)');
    expect(folderFill(project({ wallColor: 'lilac' }))).toBe('color-mix(in srgb, #6B3FD9 30%, #fff)');
    expect(folderFill(project({ wallColor: 'teal' }))).toBe('color-mix(in srgb, #13803F 30%, #fff)');
    expect(folderFill(undefined)).toBe('color-mix(in srgb, #13803F 30%, #fff)');
  });
});

describe('projectRowHtml', () => {
  it('the caption with its hairline, the folders in the order given, then New project', () => {
    const other = tidy({ id: '20261207-150000-zine', kind: 'project', title: 'Zine' });
    const html = projectRowHtml([other, project()], [other, project()]);
    expect(html).toContain('<section class="project-row" aria-label="Projects"><h3 class="sh rule">Projects</h3><div class="folders">');
    expect(html.indexOf('Zine')).toBeLessThan(html.indexOf('Summoning'));
    expect(html.endsWith(`${NEW_FOLDER}</div></section>`)).toBe(true);
  });
  it('no projects yet: New project is still there, on its own', () => {
    expect(projectRowHtml([], [])).toContain(`<div class="folders">${NEW_FOLDER}</div>`);
    expect(projectRowHtml(undefined, [])).toContain(NEW_FOLDER);
    expect(NEW_FOLDER).toContain('class="folder folder-new" data-new-project');
    // Starky, 2026-12-09: "make the new project button just the + with the circle". The words are for VoiceOver only.
    expect(NEW_FOLDER).toBe(`<button type="button" class="folder folder-new" data-new-project aria-label="New project"><span class="ring-btn" aria-hidden="true">${icon('add')}</span></button>`);
  });
  it('search words reach the folders', () => {
    expect(projectRowHtml([project({ title: 'Lounge' })], [], { query: 'lounge' })).toContain('<mark>Lounge</mark>');
  });
});

describe('projectHeadHtml', () => {
  it('back, "Project" over its name, settings', () => {
    const html = projectHeadHtml(project());
    expect(html).toContain(`data-proj="back" aria-label="Back to the main wall">${icon('back')}</button>`);
    expect(html).toContain('<button type="button" class="project-name" data-proj="rename" aria-label="Rename Summoning &lt;sickness&gt;"><span class="sh">Project</span><b>Summoning &lt;sickness&gt;</b></button>');
    expect(html).toContain(`data-proj="settings" aria-label="Project settings">${icon('options')}</button>`);
  });
});

describe('projectSettingsHtml', () => {
  it('name, description, the five colors with the chosen one pressed, put back, Save and Not now', () => {
    const html = projectSettingsHtml(project({ text: 'an app', wallColor: 'butter' }));
    expect(html).toContain('<input id="set-name" class="set-line" maxlength="120" value="Summoning &lt;sickness&gt;"');
    expect(html).toContain('placeholder="What it is about">an app</textarea>');
    expect(html.match(/class="b-choice swatch"/g)).toHaveLength(5);
    expect(html).toContain('data-wall="butter" aria-pressed="true" aria-label="Butter"><span style="background:#FBF3D0"></span><b>Butter</b>');
    expect(html).toContain('data-wall="mint" aria-pressed="false"');
    expect(html).toContain('<button type="button" class="b-second" data-set="delete">Delete project</button>');
    expect(html).not.toContain('Put its notes back');
    expect(html.indexOf('data-set="save"')).toBeLessThan(html.indexOf('data-set="no"'));
  });
  it('a project with no description shows an empty box', () => {
    expect(projectSettingsHtml({ id: P, kind: 'project' })).toContain('placeholder="What it is about"></textarea>');
  });
});

describe('projectMoveHtml (Move)', () => {
  const other = tidy({ id: '20261207-150000-zine', kind: 'project', title: 'Zine' });
  it('a loose note: each project to put it in, no Start (that is the button at the top)', () => {
    const html = projectMoveHtml(sticker(1, { project: '' }), [project(), other]);
    expect(html).toContain('<h3 class="sh move-sh">Move to a project</h3>');
    expect(html).toContain(`data-into="${P}">${STACK}<span>Summoning &lt;sickness&gt;</span>`);
    expect(html).not.toContain('data-into="new"');
    expect(html).not.toContain('Back on the main wall');
  });
  it('a note in a project: where it is, the others, and the way back', () => {
    const html = projectMoveHtml(sticker(1), [project(), other]);
    expect(html).toContain('<p class="dim">In Summoning &lt;sickness&gt;.</p>');
    expect(html).not.toContain(`data-into="${P}"`);
    expect(html).toContain('data-into="">Back on the main wall</button>');
  });
  it('a note alone in its only project: still the way back', () => {
    expect(projectMoveHtml(sticker(1), [project()])).toContain('Back on the main wall');
  });
  it('no projects yet: nothing; nothing for a project or nothing', () => {
    expect(projectMoveHtml(sticker(1, { project: '' }))).toBe('');
    expect(projectMoveHtml(project(), [])).toBe('');
    expect(projectMoveHtml(undefined, [])).toBe('');
  });
  it('sits over the shelves in Move', () => {
    const html = moveHtml(sticker(1, { project: '' }), [project()]);
    expect(html.indexOf('Move to a project')).toBeGreaterThan(-1);
    expect(html.indexOf('Move to a project')).toBeLessThan(html.indexOf('Move to a shelf'));
  });
});

describe('Move no longer starts a project (handoff 23: the Project ring is the one way)', () => {
  it('has no Start a project button, with or without projects', () => {
    for (const html of [moveHtml(sticker(1, { project: '' })), moveHtml(sticker(1), [project()])]) {
      expect(html).not.toContain('data-into="new"');
      expect(html).not.toContain('Start a project from this');
    }
  });
});

describe('the walls', () => {
  const NOW = Date.parse('2026-12-08T12:00:00.000Z');
  it('the main wall draws its projects as folders in their own row, above Loose', () => {
    const html = wallHtml([project(), sticker(1, { project: '' })], { all: [project(), sticker(1, { project: '' }), sticker(2)], now: NOW });
    expect(html).toContain('class="card folder"');
    expect(html).toContain('<span>1 note</span>');
    expect(html.indexOf('class="project-row"')).toBeLessThan(html.indexOf('Loose · last 2 weeks'));
    expect(html.match(/class="card folder"/g)).toHaveLength(1); // not again among the cards
  });
  it('a shelf on its own leaves the Projects row out', () => {
    const html = wallHtml([project(), sticker(1, { project: '' })], { shelf: 'Apps', now: NOW });
    expect(html).not.toContain('project-row');
    expect(html).not.toContain('card folder');
  });
  it("a project's own wall: no Projects row, no heading of its own (the stage head counts them), pinned first; empty words", () => {
    expect(wallHtml([sticker(1), sticker(2)], { project: project(), now: NOW })).not.toContain('last 2 weeks');
    expect(wallHtml([sticker(1), sticker(2)], { now: NOW })).toContain('Loose · last 2 weeks');
    const both = wallHtml([sticker(1, { pinned: true }), sticker(2)], { project: project(), now: NOW });
    expect(both).not.toContain('project-row');
    expect(both.indexOf('Made-up 1')).toBeLessThan(both.indexOf('Made-up 2'));
    expect(wallHtml([], { project: project(), now: NOW })).toContain('>Type above to add to it, or use Move in a note.');
  });
});

describe('Options: Projects', () => {
  it('how many, and where New project is now', () => {
    expect(projectsHtml([project(), sticker(1)])).toContain('1 project on the wall.');
    expect(projectsHtml([project(), tidy({ id: '20261207-150000-zine', kind: 'project' })])).toContain('2 projects on the wall.');
    expect(projectsHtml([])).toContain('A project holds notes that belong together.');
    expect(projectsHtml(undefined)).toContain('The + at the end of the Projects row, at the top of the wall, starts a new one.');
    expect(projectsHtml([])).not.toContain('data-act');
  });
});

describe('stages on the folder, in the head, and archiving (handoff 9C)', () => {
  const stages = [{ name: 'Idea', start: '2026-12-07T15:00:00.000Z' }, { name: 'Mockups', start: '2026-12-08T10:00:00.000Z' }];
  it('the folder shows its stage above the count', () => {
    const html = projectCardHtml(project({ stages }), [], { stageOf: (p) => ({ here: p.stages.length - 1, holds: [true, false] }) });
    expect(html.indexOf('<p class="folder-stage">')).toBeLessThan(html.indexOf('<p class="folder-foot">'));
    expect(html).toContain('<span>Mockups</span></p>');
    expect(projectCardHtml(project(), [])).toContain('<span>Started</span></p>');
  });
  it('an archived folder says so, and is marked', () => {
    const html = projectCardHtml(project({ archived: '2026-12-09T10:00:00.000Z' }), []);
    expect(html).toContain('<article class="card folder archived"');
    expect(html).toContain('<p class="folder-foot"><span>Archived · 0 notes</span>');
    expect(projectCardHtml(project(), [])).toContain('<article class="card folder" ');
  });
  it('the head has the stage line after the switch, on both; on the phone its name opens the Stages tab (29)', () => {
    const phone = projectHeadHtml(project({ stages }), 'wall', { stage: { here: 1, holds: [true, false] } });
    expect(phone.indexOf('class="stage-line"')).toBeGreaterThan(phone.indexOf('nb-switch'));
    expect(phone).toContain('data-life aria-label="Stage 2 of 2: Mockups. Show the stages"');
    const mac = projectHeadHtml(project({ stages }), 'wall', { mac: true });
    expect(mac).toContain('<p class="st-name"><small class="sh">Stage 1 of 2</small><b>Idea</b></p>');
    expect(mac).not.toContain('data-life');
    expect(mac).toContain('data-proj="back"');
    expect(mac).toContain('data-proj="settings"');
    expect(mac).toContain('data-nb="notebook"');
  });
  it('settings offers Archive project, or Restore project once archived', () => {
    expect(projectSettingsHtml(project())).toContain('<div class="set-acts"><button type="button" class="b-second" data-set="archive">Archive project</button>');
    expect(projectSettingsHtml(project())).not.toContain('Restore project');
    expect(projectSettingsHtml(project({ archived: '2026-12-09T10:00:00.000Z' }))).toContain('data-set="restore">Restore project</button>');
  });
});

describe('the Projects row: the four newest, then all of them', () => {
  const many = Array.from({ length: MOST_ROW + 1 }, (_, i) => project({ id: `20261207-15000${i}-proj`, title: `Made-up ${i}` }));
  it('up to five show, with no button', () => {
    expect(rowShown(many.slice(0, MOST_ROW))).toEqual({ list: many.slice(0, MOST_ROW), button: '' });
    expect(rowShown(undefined)).toEqual({ list: [], button: '' });
  });
  it('more: the four newest and the way to all; pressed, all and the way back', () => {
    const few = rowShown(many);
    expect(few.list).toEqual(many.slice(0, NEWEST_ROW));
    expect(few.button).toBe('<button type="button" class="b-second all-projects" data-all-projects>All 6 projects</button>');
    const all = rowShown(many, { every: true });
    expect(all.list).toEqual(many);
    expect(all.button).toContain('>Show the newest four</button>');
  });
  it('a search shows each one it found', () => expect(rowShown(many, { query: 'made' })).toEqual({ list: many, button: '' }));
  it('drawn: the button stands under the folders', () => {
    const html = projectRowHtml(many, many);
    expect(html.match(/class="card folder"/g)).toHaveLength(NEWEST_ROW);
    expect(html).toContain('</div><button type="button" class="b-second all-projects"');
    expect(projectRowHtml(many, many, { every: true }).match(/class="card folder"/g)).toHaveLength(MOST_ROW + 1);
  });
});
