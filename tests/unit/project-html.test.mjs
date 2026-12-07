// PROJECTS, DRAWN (handoff item 8A; the 01 and 02 mockups). Made-up notes only.
import { describe, it, expect } from 'vitest';
import { STACK, MOST_DOTS, projectCardHtml, projectHeadHtml, projectSettingsHtml, bunchWords, projectMoveHtml } from '../../ui/logic/project-html.mjs';
import { wallHtml } from '../../ui/logic/wall-html.mjs';
import { moveHtml } from '../../ui/logic/scrap-html.mjs';
import { projectsHtml } from '../../ui/logic/settings-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const P = '20261207-150000-proj';
const project = (over = {}) => tidy({ id: P, kind: 'project', title: 'Summoning <sickness>', made: '2026-12-07T15:00:00.000Z', ...over });
const sticker = (n, over = {}) => tidy({ id: `20261201-1000${String(n).padStart(2, '0')}-ab${String(n).padStart(2, '0')}`, made: `2026-12-01T10:00:${String(n).padStart(2, '0')}.000Z`, text: `Made-up ${n}`, shelf: 'Apps', project: P, ...over });

describe('projectCardHtml', () => {
  it('"Project" with the stack mark, the name, the start of its first note, the count and a dot per sticker', () => {
    const html = projectCardHtml(project(), [project(), sticker(1, { shelf: 'Ideas', kind: 'list', text: '- [ ] gaffer tape' }), sticker(2)]);
    expect(html).toContain(`<article class="card project-card" data-id="${P}" data-project="true" style="--wall: #E9F3EA">`);
    expect(html).toContain(`<p class="card-top">${STACK}<span>Project</span></p>`);
    expect(html).toContain(`data-open="${P}" aria-label="Project: Summoning &lt;sickness&gt;, 2 stickers">Summoning &lt;sickness&gt;</button>`);
    expect(html).toContain('<p class="card-body">gaffer tape</p>');
    expect(html).toContain('<span>2 stickers</span>');
    expect(html.match(/<svg class="dot"/g)).toHaveLength(2);
  });
  it('his description, cut on the card; one sticker; a pinned project says so', () => {
    const html = projectCardHtml(project({ text: 'x'.repeat(200), pinned: true }), [sticker(1)]);
    expect(html).toContain(`<p class="card-body">${'x'.repeat(139)}…</p>`);
    expect(html).toContain('<span>1 sticker</span>');
    expect(html).toContain(', 1 sticker, pinned"');
  });
  it('an empty project: no words, no dots; many stickers: the dots stop and say how many more', () => {
    expect(projectCardHtml(project(), [])).not.toContain('card-body');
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

describe('projectHeadHtml', () => {
  it('back, "Project" over its name, settings', () => {
    const html = projectHeadHtml(project());
    expect(html).toContain(`data-proj="back" aria-label="Back to the main wall">${icon('back')}</button>`);
    expect(html).toContain('<p class="project-name"><span class="sh">Project</span><b>Summoning &lt;sickness&gt;</b></p>');
    expect(html).toContain(`data-proj="settings" aria-label="Project settings">${icon('options')}</button>`);
  });
});

describe('projectSettingsHtml', () => {
  it('name, description, the five colours with the chosen one pressed, put back, Save and Not now', () => {
    const html = projectSettingsHtml(project({ text: 'an app', wallColor: 'butter' }));
    expect(html).toContain('<input id="set-name" class="set-line" maxlength="120" value="Summoning &lt;sickness&gt;"');
    expect(html).toContain('placeholder="What it is about">an app</textarea>');
    expect(html.match(/class="swatch"/g)).toHaveLength(5);
    expect(html).toContain('data-wall="butter" aria-pressed="true" aria-label="Butter"><span style="background:#FBF3D0"></span><b>Butter</b>');
    expect(html).toContain('data-wall="mint" aria-pressed="false"');
    expect(html).toContain('data-set="scatter">Put its stickers back on the main wall</button>');
    expect(html.indexOf('data-set="save"')).toBeLessThan(html.indexOf('data-set="no"'));
  });
  it('a project with no description shows an empty box', () => {
    expect(projectSettingsHtml({ id: P, kind: 'project' })).toContain('placeholder="What it is about"></textarea>');
  });
});

describe('bunchWords', () => {
  it('"Make a project" over a note, "Add to <name>" over a project card', () => {
    expect(bunchWords({ dataset: {} })).toBe('Make a project');
    expect(bunchWords({ dataset: { project: 'true' }, querySelector: () => ({ textContent: 'Lounge' }) })).toBe('Add to Lounge');
    expect(bunchWords({ dataset: { project: 'true' }, querySelector: () => null })).toBe('Add to this project');
    expect(bunchWords(undefined)).toBe('Make a project');
  });
});

describe('projectMoveHtml (Move)', () => {
  const other = tidy({ id: '20261207-150000-zine', kind: 'project', title: 'Zine' });
  it('a loose note: each project to put it in, and Start a project from this', () => {
    const html = projectMoveHtml(sticker(1, { project: '' }), [project(), other]);
    expect(html).toContain('<h3 class="sh move-sh">Move to a project</h3>');
    expect(html).toContain(`data-into="${P}">${STACK}<span>Summoning &lt;sickness&gt;</span>`);
    expect(html).toContain('data-into="new">Start a project from this</button>');
    expect(html).not.toContain('Back on the main wall');
  });
  it('a sticker in a project: where it is, the others, and the way back', () => {
    const html = projectMoveHtml(sticker(1), [project(), other]);
    expect(html).toContain('<p class="dim">In Summoning &lt;sickness&gt;.</p>');
    expect(html).not.toContain(`data-into="${P}"`);
    expect(html).toContain('data-into="">Back on the main wall</button>');
  });
  it('no projects yet: only Start; nothing for a project or nothing', () => {
    expect(projectMoveHtml(sticker(1, { project: '' }))).not.toContain('shelf-picks');
    expect(projectMoveHtml(project(), [])).toBe('');
    expect(projectMoveHtml(undefined, [])).toBe('');
  });
  it('sits under the shelves in Move', () => {
    const html = moveHtml(sticker(1, { project: '' }), [project()]);
    expect(html.indexOf('Move to a shelf')).toBeLessThan(html.indexOf('Move to a project'));
    expect(moveHtml(sticker(1, { project: '' }))).toContain('Start a project from this');
  });
});

describe('the walls', () => {
  it('the main wall draws a project as its card', () => {
    const html = wallHtml([project(), sticker(1, { project: '' })], { all: [project(), sticker(1, { project: '' }), sticker(2)] });
    expect(html).toContain('class="card project-card"');
    expect(html).toContain('<span>1 sticker</span>');
  });
  it('a shelf on its own leaves the project cards out', () => {
    expect(wallHtml([project(), sticker(1, { project: '' })], { shelf: 'Apps' })).not.toContain('project-card');
  });
  it("a project's own wall: its stickers counted at the top; Pinned and Loose when some are pinned; empty words", () => {
    expect(wallHtml([sticker(1), sticker(2)], { project: project() })).toContain('<h3 class="sh">2 stickers</h3>');
    expect(wallHtml([sticker(1)], { project: project() })).toContain('<h3 class="sh">1 sticker</h3>');
    const both = wallHtml([sticker(1, { pinned: true }), sticker(2)], { project: project() });
    expect(both).toContain('<h3 class="sh">Pinned</h3>');
    expect(both).toContain('<h3 class="sh">Loose</h3>');
    expect(wallHtml([], { project: project() })).toContain('Nothing in this project yet.');
  });
});

describe('Options: Projects', () => {
  it('how many, and New project', () => {
    expect(projectsHtml([project(), sticker(1)])).toContain('1 project on the wall.');
    expect(projectsHtml([project(), tidy({ id: '20261207-150000-zine', kind: 'project' })])).toContain('2 projects on the wall.');
    expect(projectsHtml([])).toContain('drag one card onto another');
    expect(projectsHtml(undefined)).toContain('data-act="new-project">New project</button>');
  });
});
