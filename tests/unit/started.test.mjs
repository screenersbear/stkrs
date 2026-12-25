// WHERE IT STARTED (handoff item 26): a project made from a note links back to it; the note links on. Made-up notes.
import './_clock.mjs';
import { describe, it, expect } from 'vitest';
import { becameProjectHtml, becameProjectsOf, startedHtml, startedOf } from '../../ui/logic/notebook.mjs';
import { tagHtml } from '../../ui/logic/stage-html.mjs';
import { icon } from '../../ui/logic/icons.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const note = (over = {}) => tidy({ id: '20261210-090000-note', made: '2026-12-10T09:00:00.000Z', text: 'Directing myself\nstep by step', ...over });
const project = (over = {}) => tidy({ id: '20261221-090000-proj', kind: 'project', title: 'Directing myself', made: '2026-12-21T09:00:00.000Z',
  startedFrom: '20261210-090000-note', startedName: 'Directing myself', ...over });

describe('startedOf', () => {
  it('the note, its name as it is now, and a link while it is on a wall', () => {
    expect(startedOf(project(), [note({ text: 'Directing me\nmore' })])).toEqual({ id: '20261210-090000-note', name: 'Directing me', link: true });
  });
  it('a page is named by its writing, never its log; an empty page has a name too', () => {
    expect(startedOf(project(), [note({ kind: 'page', text: 'Writing first\n\n## Log\n\n### 2026-12-21 09:00 (+00:00)\n\nLater' })]).name).toBe('Writing first');
    expect(startedOf(project(), [note({ kind: 'page', text: '' })]).name).toBe('Empty page');
  });
  it('archived or checked off: plain words, no link', () => {
    expect(startedOf(project(), [note({ archived: '2026-12-21T10:00:00.000Z' })]).link).toBe(false);
    expect(startedOf(project(), [note({ movedOn: '2026-12-21T10:00:00.000Z' })]).link).toBe(false);
  });
  it('binned: the name it had, as plain words', () => {
    expect(startedOf(project({ startedName: 'Old name' }), [])).toEqual({ id: '20261210-090000-note', name: 'Old name', link: false });
    expect(startedOf(project({ startedName: '' }), undefined).name).toBe('a note');
  });
  it('null for a project made any other way, or nothing', () => {
    expect(startedOf(project({ startedFrom: '' }), [note()])).toBe(null);
    expect(startedOf(undefined, [note()])).toBe(null);
  });
});

describe('startedHtml', () => {
  const tag = (meta, attrs = 'data-open="20261210-090000-note"') => tagHtml({ caption: 'Where it started', name: 'Directing myself', meta, attrs, kind: 'started' });
  it('a luggage tag that opens the note: its kind, where it is and its day (29)', () => {
    expect(startedHtml(project(), [note()])).toBe(tag('Note · on the main wall · 10 Dec'));
    expect(startedHtml(project(), [note({ kind: 'page' })])).toBe(tag('Page · on the main wall · 10 Dec'));
    expect(startedHtml(project(), [note({ kind: 'list' })])).toContain('Checklist · on the main wall');
    expect(startedHtml(project(), [note({ kind: 'points' })])).toContain('Points · on the main wall');
  });
  it('in another project: its name', () => {
    const noise = tidy({ id: '20261201-090000-nois', kind: 'project', title: 'Made-up noise', made: '2026-12-01T09:00:00.000Z' });
    expect(startedHtml(project(), [note({ project: noise.id }), noise])).toBe(tag('Note · in Made-up noise · 10 Dec'));
    expect(startedHtml(project(), [note({ project: noise.id }), { ...noise, title: '' }])).toBe(tag('Note · in a project · 10 Dec'));
  });
  it('no press once the note is archived or binned', () => {
    expect(startedHtml(project(), [])).toBe(tag('', ''));
    expect(startedHtml(project(), [note({ archived: '2026-12-21T10:00:00.000Z' })])).toBe(tag('Note · in the archive · 10 Dec', ''));
  });
  it('escapes the name; nothing when there is no start', () => {
    expect(startedHtml(project(), [note({ text: '<b>x</b>' })])).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(startedHtml(project({ startedFrom: '' }), [])).toBe('');
    expect(startedHtml(null, null)).toBe('');
  });
});

describe('becameProjectsOf and becameProjectHtml', () => {
  const marked = note({ becameProject: '20261221-090000-proj' });
  it('the project, while it is there', () => {
    expect(becameProjectsOf(marked, [project(), marked])).toEqual([project()]);
    expect(becameProjectsOf(marked, [marked])).toEqual([]);
    expect(becameProjectsOf(note(), [project({ startedFrom: '' })])).toEqual([]);
  });
  it('every project made from it, oldest first', () => {
    const later = project({ id: '20261222-090000-prj2', made: '2026-12-22T09:00:00.000Z', title: 'The second' });
    const both = becameProjectHtml({ ...marked, becameProject: later.id }, [later, project()]);
    expect([...both.matchAll(/data-to="([^"]+)"/g)].map((m) => m[1])).toEqual(['20261221-090000-proj', later.id]);
  });
  it('a tag under the title: Became a project, and its name, which opens it', () => {
    expect(becameProjectHtml(marked, [project()])).toBe(tagHtml({ caption: 'Became a project', name: 'Directing myself', meta: 'Project · since 21 Dec', attrs: 'data-act="to-project" data-to="20261221-090000-proj"', kind: 'became-project' }));
  });
  it('a project with no title still reads; nothing once it is gone or for bad input', () => {
    expect(becameProjectHtml(marked, [{ ...project(), title: '' }])).toContain('<b>A project</b>');
    expect(becameProjectHtml(marked, [])).toBe('');
    expect(becameProjectHtml(undefined, undefined)).toBe('');
    expect(becameProjectsOf(marked, [{ id: '20261221-090000-proj', kind: 'note' }])).toEqual([]);
  });
});

describe('tagHtml, to the letter', () => {
  const shape = '<svg class="tag-cut" viewBox="0 0 26 100" preserveAspectRatio="none" aria-hidden="true"><path d="M26 .6L.6 27V73L26 99.4"/></svg><i class="tag-hole" aria-hidden="true"></i>';
  it('one button, with its arrow ring; everything escaped', () => {
    expect(tagHtml({ caption: 'A & b', name: '<i>', meta: '"m"', attrs: 'data-open="x"', kind: 'started' })).toBe(`<button type="button" class="tag started" data-open="x">${shape}<span class="tag-words"><span class="sh">A &amp; b</span><b>&lt;i&gt;</b><small>&quot;m&quot;</small></span><span class="ring-btn" aria-hidden="true">${icon('move', 16)}</span></button>`);
  });
  it('with nothing to press, only words', () => expect(tagHtml({ caption: 'A', name: 'B' })).toBe(`<p class="tag ">${shape}<span class="tag-words"><span class="sh">A</span><b>B</b></span></p>`));
});
