// PROJECTS, DRAWN (handoff item 8A; the 01 and 02 mockups; as folders since item 9A). Made-up notes only.
import { describe, it, expect } from 'vitest';
import { STACK, MOST_DOTS, NEW_FOLDER, folderCount, folderFill, projectCardHtml, projectRowHtml, projectHeadHtml, projectSettingsHtml, projectMoveHtml, startProjectHtml } from '../../ui/logic/project-html.mjs';
import { wallHtml } from '../../ui/logic/wall-html.mjs';
import { moveHtml } from '../../ui/logic/scrap-html.mjs';
import { projectsHtml } from '../../ui/logic/settings-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const P = '20261207-150000-proj';
const project = (over = {}) => tidy({ id: P, kind: 'project', title: 'Summoning <sickness>', made: '2026-12-07T15:00:00.000Z', ...over });
const sticker = (n, over = {}) => tidy({ id: `20261201-1000${String(n).padStart(2, '0')}-ab${String(n).padStart(2, '0')}`, made: `2026-12-01T10:00:${String(n).padStart(2, '0')}.000Z`, text: `Made-up ${n}`, shelf: 'Apps', project: P, ...over });

describe('projectCardHtml (a folder)', () => {
  it('"Project", the name, the start of its first note, the count and a dot per sticker, on its folder color', () => {
    const html = projectCardHtml(project(), [project(), sticker(1, { shelf: 'Ideas', kind: 'list', text: '- [ ] gaffer tape' }), sticker(2)]);
    expect(html).toContain(`<article class="card folder" data-id="${P}" data-project="true" style="--folder: color-mix(in srgb, #13803F 30%, #fff); --wall: #E9F3EA">`);
    expect(html).toContain('<p class="folder-cap">Project</p>');
    expect(html).toContain(`<h3 class="folder-name"><button type="button" class="card-open" data-open="${P}" aria-label="Project: Summoning &lt;sickness&gt;, 2 stickers">Summoning &lt;sickness&gt;</button></h3>`);
    expect(html).toContain('<p class="folder-words">gaffer tape</p>');
    expect(html).toContain('<p class="folder-foot"><span>2 stickers</span>');
    expect(html).not.toContain(STACK); // the stack edge and mark went with the folders
    expect(html.match(/<svg class="dot"/g)).toHaveLength(2);
  });
  it('his description, cut on the folder; one sticker; a pinned project says so', () => {
    const html = projectCardHtml(project({ text: 'x'.repeat(200), pinned: true }), [sticker(1)]);
    expect(html).toContain(`<p class="folder-words">${'x'.repeat(139)}…</p>`);
    expect(html).toContain('<span>1 sticker</span>');
    expect(html).toContain(', 1 sticker, pinned"');
  });
  it('an empty project: no words, no dots; many stickers: the dots stop and say how many more', () => {
    expect(projectCardHtml(project(), [])).not.toContain('folder-words');
    expect(projectCardHtml(project(), [])).toContain('<span>0 stickers</span><span class="project-dots"></span>');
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
  it('stickers, then pages when there are some', () => {
    expect(folderCount([sticker(1), sticker(2, { kind: 'page' }), sticker(3, { kind: 'page' })])).toBe('3 stickers · 2 pages');
    expect(folderCount([sticker(1, { kind: 'page' })])).toBe('1 sticker · 1 page');
    expect(folderCount([sticker(1)])).toBe('1 sticker');
  });
  it('none or nothing: 0 stickers', () => {
    expect(folderCount([])).toBe('0 stickers');
    expect(folderCount(undefined)).toBe('0 stickers');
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
    expect(html).not.toContain('Put its stickers back');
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
  it('a sticker in a project: where it is, the others, and the way back', () => {
    const html = projectMoveHtml(sticker(1), [project(), other]);
    expect(html).toContain('<p class="dim">In Summoning &lt;sickness&gt;.</p>');
    expect(html).not.toContain(`data-into="${P}"`);
    expect(html).toContain('data-into="">Back on the main wall</button>');
  });
  it('a sticker alone in its only project: still the way back', () => {
    expect(projectMoveHtml(sticker(1), [project()])).toContain('Back on the main wall');
  });
  it('no projects yet: nothing; nothing for a project or nothing', () => {
    expect(projectMoveHtml(sticker(1, { project: '' }))).toBe('');
    expect(projectMoveHtml(project(), [])).toBe('');
    expect(projectMoveHtml(undefined, [])).toBe('');
  });
  it('sits under the shelves in Move', () => {
    const html = moveHtml(sticker(1, { project: '' }), [project()]);
    expect(html.indexOf('Move to a shelf')).toBeLessThan(html.indexOf('Move to a project'));
  });
});

describe('startProjectHtml (the top of Move)', () => {
  it('a button with a + ring for a note or a page', () => {
    const html = startProjectHtml(sticker(1, { kind: 'page' }));
    expect(html).toContain('<button type="button" class="start-project" data-into="new">');
    expect(html).toContain('<span>Start a project from this</span>');
    expect(html).toContain('class="ring-btn small"');
  });
  it('nothing for a project or nothing', () => {
    expect(startProjectHtml(project())).toBe('');
    expect(startProjectHtml(undefined)).toBe('');
  });
  it('comes first in Move, before the shelves, with or without projects', () => {
    for (const html of [moveHtml(sticker(1, { project: '' })), moveHtml(sticker(1), [project()])]) {
      expect(html.indexOf('class="start-project"')).toBeGreaterThan(-1);
      expect(html.indexOf('class="start-project"')).toBeLessThan(html.indexOf('Move to a shelf'));
    }
  });
});

describe('the walls', () => {
  const NOW = Date.parse('2026-12-08T12:00:00.000Z');
  it('the main wall draws its projects as folders in their own row, above Loose', () => {
    const html = wallHtml([project(), sticker(1, { project: '' })], { all: [project(), sticker(1, { project: '' }), sticker(2)], now: NOW });
    expect(html).toContain('class="card folder"');
    expect(html).toContain('<span>1 sticker</span>');
    expect(html.indexOf('class="project-row"')).toBeLessThan(html.indexOf('Loose · last 2 weeks'));
    expect(html.match(/class="card folder"/g)).toHaveLength(1); // not again among the cards
  });
  it('a shelf on its own leaves the Projects row out', () => {
    const html = wallHtml([project(), sticker(1, { project: '' })], { shelf: 'Apps', now: NOW });
    expect(html).not.toContain('project-row');
    expect(html).not.toContain('card folder');
  });
  it("a project's own wall: no Projects row, its stickers counted at the top, pinned first; empty words", () => {
    expect(wallHtml([sticker(1), sticker(2)], { project: project(), now: NOW })).toContain('<h3 class="sh rule">2 stickers · last 2 weeks</h3>');
    expect(wallHtml([sticker(1)], { project: project(), now: NOW })).toContain('<h3 class="sh rule">1 sticker · last 2 weeks</h3>');
    const both = wallHtml([sticker(1, { pinned: true }), sticker(2)], { project: project(), now: NOW });
    expect(both).not.toContain('project-row');
    expect(both.indexOf('Made-up 1')).toBeLessThan(both.indexOf('Made-up 2'));
    expect(wallHtml([], { project: project(), now: NOW })).toContain('Nothing in this project yet. Type above to add to it, or use Move in a note.');
  });
});

describe('Options: Projects', () => {
  it('how many, and where New project is now', () => {
    expect(projectsHtml([project(), sticker(1)])).toContain('1 project on the wall.');
    expect(projectsHtml([project(), tidy({ id: '20261207-150000-zine', kind: 'project' })])).toContain('2 projects on the wall.');
    expect(projectsHtml([])).toContain('A project holds stickers that belong together.');
    expect(projectsHtml(undefined)).toContain('The + at the end of the Projects row, at the top of the wall, starts a new one.');
    expect(projectsHtml([])).not.toContain('data-act');
  });
});

describe('stages on the folder, in the head, and archiving (handoff 9C)', () => {
  const stages = [{ name: 'Idea', start: '2026-12-07T15:00:00.000Z' }, { name: 'Mockups', start: '2026-12-08T10:00:00.000Z' }];
  it('the folder shows its stage above the count', () => {
    const html = projectCardHtml(project({ stages }), []);
    expect(html.indexOf('<p class="folder-stage">')).toBeLessThan(html.indexOf('<p class="folder-foot">'));
    expect(html).toContain('<span>Mockups</span></p>');
    expect(projectCardHtml(project(), [])).toContain('<span>Started</span></p>');
  });
  it('an archived folder says so, and is marked', () => {
    const html = projectCardHtml(project({ archived: '2026-12-09T10:00:00.000Z' }), []);
    expect(html).toContain('<article class="card folder archived"');
    expect(html).toContain('<p class="folder-foot"><span>Archived · 0 stickers</span>');
    expect(projectCardHtml(project(), [])).toContain('<article class="card folder" ');
  });
  it('the phone\'s head has the stage path after the switch; the Mac\'s has none (handoff 10: the Stages column is it)', () => {
    expect(projectHeadHtml(project({ stages })).indexOf('stage-path')).toBeGreaterThan(projectHeadHtml(project({ stages })).indexOf('nb-switch'));
    const mac = projectHeadHtml(project({ stages }), 'wall', { mac: true });
    expect(mac).not.toContain('stage-path');
    expect(mac).not.toContain('Next stage');
    expect(mac).toContain('data-proj="back"');
    expect(mac).toContain('data-proj="settings"');
    expect(mac).toContain('data-nb="notebook"');
    expect(projectHeadHtml(project({ stages }))).toContain('data-life');
  });
  it('settings offers Archive project, or Restore project once archived', () => {
    expect(projectSettingsHtml(project())).toContain('<div class="set-acts"><button type="button" class="b-second" data-set="archive">Archive project</button>');
    expect(projectSettingsHtml(project())).not.toContain('Restore project');
    expect(projectSettingsHtml(project({ archived: '2026-12-09T10:00:00.000Z' }))).toContain('data-set="restore">Restore project</button>');
  });
});
