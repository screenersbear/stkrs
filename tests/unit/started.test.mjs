// WHERE IT STARTED (handoff item 26): a project made from a note links back to it; the note links on. Made-up notes.
import { describe, it, expect } from 'vitest';
import { becameProjectHtml, becameProjectOf, startedHtml, startedOf } from '../../ui/logic/notebook.mjs';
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
  it('a slim line: the caption and the name as a link that opens the note', () => {
    expect(startedHtml(project(), [note()])).toBe('<p class="started"><span class="sh">Where it started</span><button type="button" class="b-link" data-open="20261210-090000-note">Directing myself</button></p>');
  });
  it('plain words once the note is archived or binned', () => {
    expect(startedHtml(project(), [])).toBe('<p class="started"><span class="sh">Where it started</span><span>Directing myself</span></p>');
  });
  it('escapes the name; nothing when there is no start', () => {
    expect(startedHtml(project(), [note({ text: '<b>x</b>' })])).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(startedHtml(project({ startedFrom: '' }), [])).toBe('');
    expect(startedHtml(null, null)).toBe('');
  });
});

describe('becameProjectOf and becameProjectHtml', () => {
  const marked = note({ becameProject: '20261221-090000-proj' });
  it('the project, while it is there', () => {
    expect(becameProjectOf(marked, [project(), marked])).toEqual(project());
    expect(becameProjectOf(marked, [marked])).toBe(null);
    expect(becameProjectOf(note(), [project()])).toBe(null);
  });
  it('a line under the title: Became a project, and its name, which opens it', () => {
    expect(becameProjectHtml(marked, [project()])).toBe('<p class="became-project"><span class="sh">Became a project</span><button type="button" class="b-link" data-act="to-project">Directing myself</button></p>');
  });
  it('a project with no title still reads; nothing once it is gone or for bad input', () => {
    expect(becameProjectHtml(marked, [{ ...project(), title: '' }])).toContain('>A project</button>');
    expect(becameProjectHtml(marked, [])).toBe('');
    expect(becameProjectHtml(undefined, undefined)).toBe('');
    expect(becameProjectOf(marked, [{ id: '20261221-090000-proj', kind: 'note' }])).toBe(null);
  });
});
