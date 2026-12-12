// A PROJECT'S LOG (Starky, 2026-12-12): the same log a page has, kept under the project's description, with a marked
// line for each new stage, and a Log tab in the phone's switch. Made-up projects only.
import { describe, expect, it } from 'vitest';
import { startStage, addStage } from '../../ui/logic/stages.mjs';
import { addUpdate, entriesOf } from '../../ui/logic/page-log.mjs';
import { descriptionOf, ownDescription, withSettings, MOST_DESCRIPTION } from '../../ui/logic/projects.mjs';
import { addBarHtml, logHtml } from '../../ui/logic/log-html.mjs';
import { viewSwitchHtml } from '../../ui/logic/notebook.mjs';
import { projectHeadHtml, projectSettingsHtml } from '../../ui/logic/project-html.mjs';

const T = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h));
const project = (more = {}) => ({ id: '20261201-090000-proj', kind: 'project', title: 'Made-up project', made: T(1).toISOString(), changed: T(1).toISOString(), stages: [], text: '', wallColor: 'mint', ...more });
const logged = (text) => addUpdate(text, { words: 'Made-up: booked the studio' }, T(5), 0);

describe('startStage', () => {
  it('starts the stage and writes "Next stage: <name>" as an app line in the log', () => {
    const next = startStage(project({ text: 'About magic' }), 'Shoot', T(6), 0);
    expect(next.stages.map((s) => s.name)).toEqual(['Idea', 'Shoot']);
    expect(entriesOf(next.text)).toEqual([{ at: '2026-12-06 09:00 (+00:00)', app: true, text: 'Next stage: Shoot', files: [] }]);
    expect(ownDescription(next)).toBe('About magic');
  });
  it('writes the name as tidied, newest line on top', () => {
    const one = startStage(project(), 'Mock;ups', T(6), 0);
    const two = startStage(one, 'Building', T(8), 0);
    expect(entriesOf(two.text).map((e) => e.text)).toEqual(['Next stage: Building', 'Next stage: Mock ups']);
  });
  it('writes nothing when no stage starts (no name, the same moment, no project)', () => {
    const p = project();
    expect(startStage(p, '  ', T(6), 0)).toBe(p);
    const one = addStage(p, 'Shoot', T(6).toISOString());
    expect(startStage(one, 'Again', T(6), 0)).toBe(one);
    expect(startStage(null, 'Shoot', T(6), 0)).toBe(null);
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

describe('the Log tab', () => {
  it('only when asked: Wall, Notebook, Log, with Log pressed when open', () => {
    const html = viewSwitchHtml('log', { log: true });
    expect(html).toContain('data-nb="log" aria-pressed="true">Log</button>');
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
