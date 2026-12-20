// A PROJECT'S LOG (Starky, 2026-12-12): the same log a page has, kept under the project's description, with a marked
// line for each new stage, and a Log tab in the phone's switch. Made-up projects only.
import { describe, expect, it } from 'vitest';
import { startStage, addStage } from '../../ui/logic/stages.mjs';
import { addUpdate, entriesOf } from '../../ui/logic/page-log.mjs';
import { descriptionOf, ownDescription, withSettings, MOST_DESCRIPTION } from '../../ui/logic/projects.mjs';
import { addBarHtml, logHtml, pageTabsHtml } from '../../ui/logic/log-html.mjs';
import { scrapHtml } from '../../ui/logic/scrap-html.mjs';
import { viewSwitchHtml } from '../../ui/logic/notebook.mjs';
import { projectHeadHtml, projectSettingsHtml } from '../../ui/logic/project-html.mjs';

const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h));
const project = (more = {}) => ({ id: '20261201-090000-proj', kind: 'project', title: 'Made-up project', made: T(1).toISOString(), changed: T(1).toISOString(), stages: [], text: '', wallColor: 'mint', ...more });
const logged = (text) => addUpdate(text, { words: 'Made-up: booked the studio' }, T(5), 0);

describe('startStage', () => {
  // Handoff item 10: the stage heading in the Stages column marks the moment, so no "Next stage" line is written.
  it('starts the stage and writes nothing in the log', () => {
    const next = startStage(project({ text: 'About magic' }), 'Shoot', T(6));
    expect(next.stages.map((s) => s.name)).toEqual(['Idea', 'Shoot']);
    expect(next.stages[1].start).toBe(T(6).toISOString());
    expect(entriesOf(next.text)).toEqual([]);
    expect(next.text).toBe('About magic');
  });
  it('keeps the updates already written as they are', () => {
    const one = startStage(project({ text: logged('About') }), 'Mock;ups', T(6));
    const two = startStage(one, 'Building', T(8));
    expect(two.stages.map((s) => s.name)).toEqual(['Idea', 'Mock ups', 'Building']);
    expect(entriesOf(two.text).map((e) => e.text)).toEqual(['Made-up: booked the studio']);
  });
  it('changes nothing when no stage starts (no name, the same moment, no project)', () => {
    const p = project();
    expect(startStage(p, '  ', T(6))).toBe(p);
    const one = addStage(p, 'Shoot', T(6).toISOString());
    expect(startStage(one, 'Again', T(6))).toBe(one);
    expect(startStage(null, 'Shoot', T(6))).toBe(null);
  });
});

describe('a project\'s description beside its log', () => {
  it('the description is the words above the log', () => {
    const p = project({ text: logged('An app about magic') });
    expect(ownDescription(p)).toBe('An app about magic');
    expect(descriptionOf(p, [p])).toBe('An app about magic');
  });
  it('a project with only a log still borrows its first note\'s words, never the log', () => {
    const p = project({ text: logged('') });
    const first = { id: 'n1', kind: 'note', project: p.id, title: '', text: 'Made-up first sticker', made: T(2).toISOString(), changed: T(2).toISOString(), movedOn: '', archived: '' };
    expect(descriptionOf(p, [p, first])).toBe('Made-up first sticker');
    expect(ownDescription(project({ text: undefined }))).toBe('');
  });
  it('settings change the description and keep the log', () => {
    const p = project({ text: logged('Old words') });
    const next = withSettings(p, { description: 'New words' }, T(9).toISOString());
    expect(ownDescription(next)).toBe('New words');
    expect(entriesOf(next.text)).toEqual(entriesOf(p.text));
    expect(withSettings(p, { description: ' Old words ' }, T(9).toISOString())).toBe(p);
    expect(ownDescription(withSettings(p, { description: 'x'.repeat(900) }, T(9).toISOString()))).toHaveLength(MOST_DESCRIPTION);
  });
  it('the settings box shows the description only', () => {
    const html = projectSettingsHtml(project({ text: logged('An app') }));
    expect(html).toContain('placeholder="What it is about">An app</textarea>');
    expect(html).not.toContain('booked the studio');
  });
});

describe('the log drawn for a project', () => {
  it('is the page log with its own name and its own box id', () => {
    const html = logHtml(project({ text: logged('An app') }), { project: true });
    expect(html).toContain('<aside class="page-log project-log" aria-label="Project log">');
    expect(html).toContain('id="plog-words"');
    expect(html).toContain('for="plog-words"');
    expect(html).toContain('Log · 1 update');
    expect(html).toContain('Made-up: booked the studio');
  });
  it('a page keeps its own', () => {
    expect(logHtml({ text: '' })).toContain('<aside class="page-log" aria-label="Log">');
    expect(addBarHtml()).toContain('id="log-words"');
    expect(addBarHtml('x-words')).toContain('for="x-words"');
  });
});

describe('the phone\'s Stages tab (it was Log before handoff 10)', () => {
  it('only when asked: Wall, Notebook, Stages, with Stages pressed when open', () => {
    const html = viewSwitchHtml('log', { log: true });
    expect(html).toContain('data-nb="log" aria-pressed="true">Stages</button>');
    expect(html).toContain('data-nb="wall" aria-pressed="false"');
    expect(viewSwitchHtml('wall', { log: true })).toContain('data-nb="log" aria-pressed="false"');
  });
  it('without it, "log" reads as the wall and there is no third tab', () => {
    const html = viewSwitchHtml('log');
    expect(html).not.toContain('data-nb="log"');
    expect(html).toContain('data-nb="wall" aria-pressed="true"');
  });
  it('the phone\'s project head has it, the Mac\'s does not', () => {
    expect(projectHeadHtml(project(), 'log')).toContain('data-nb="log" aria-pressed="true"');
    expect(projectHeadHtml(project(), 'wall', { mac: true })).not.toContain('data-nb="log"');
  });
});

describe('Writing / Log tabs on a page', () => {
  const page = (text) => ({ id: '20261212-090000-page', kind: 'page', shelf: 'Writing', title: '', text, made: T(1).toISOString(), changed: T(1).toISOString(), became: [], files: [], captions: {}, movedOn: '', archived: '', project: '' });
  it('Writing is shown unless Log is asked for; Log counts its updates', () => {
    const html = pageTabsHtml(page(logged('Words')));
    expect(html).toContain('<div class="nb-switch page-tabs" role="group" aria-label="Show the page\'s">');
    expect(html).toContain('data-page-tab="words" aria-pressed="true">Writing</button>');
    expect(html).toContain('data-page-tab="log" aria-pressed="false">Log · 1</button>');
    expect(pageTabsHtml(page(''), 'log')).toContain('data-page-tab="log" aria-pressed="true">Log</button>');
    expect(pageTabsHtml(null, 'nonsense')).toContain('data-page-tab="words" aria-pressed="true"');
  });
  it('an open page carries them above its columns, which know the tab', () => {
    const html = scrapHtml(page(logged('Words')), { tab: 'log' });
    expect(html.indexOf('page-tabs')).toBeLessThan(html.indexOf('page-cols'));
    expect(html).toContain('<div class="page-cols on-log">');
    expect(scrapHtml(page(logged('Words')))).toContain('<div class="page-cols">');
    // No updates yet: just the writing, no tabs (handoff 22).
    expect(scrapHtml(page('Words'), { tab: 'log' })).toContain('<div class="page-cols no-log"><div class="page-main">');
    expect(scrapHtml(page('Words'))).not.toContain('page-tabs');
    expect(scrapHtml({ ...page('Words'), kind: 'note' })).not.toContain('page-tabs');
  });
});
