// TAKE IT TO A NEW NOTE OR PAGE (handoff 24): highlighted words become a new note or page where the old one lives.
// Made-up notes only.
import { describe, it, expect } from 'vitest';
import { takeAsk, takenHtml, takeSaid, takeTo, takenWords } from '../../ui/logic/take.mjs';
import { askHtml } from '../../ui/logic/ask-html.mjs';
import { readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';
import { mainWallOf, projectWallOf } from '../../ui/logic/projects.mjs';

const DATE = new Date(Date.UTC(2026, 11, 21, 18, 0));
const random = () => 0.5;
const note = (over = {}) => tidy({ id: '20261210-090000-note', kind: 'page', made: '2026-12-10T09:00:00.000Z', shelf: 'Writing',
  text: 'A made-up page\nwith a line worth its own note', ...over });

describe('takenWords', () => {
  it('trims the edges and keeps the lines', () => {
    expect(takenWords('  \n one line\ntwo lines \n\n')).toBe('one line\ntwo lines');
  });
  it('makes Windows line ends and no-break spaces plain', () => {
    expect(takenWords('a\r\nb\rc\u00a0d')).toBe('a\nb\nc d');
  });
  it('gives nothing for nothing', () => {
    expect(takenWords('')).toBe('');
    expect(takenWords('   \n ')).toBe('');
    expect(takenWords(undefined)).toBe('');
    expect(takenWords(null)).toBe('');
  });
});

describe('takeTo', () => {
  it('a new note on the main wall with just the words', () => {
    const made = takeTo(note(), ' a line worth its own note ', 'note', { date: DATE, random, from: 'phone' });
    expect(made).toMatchObject({ kind: 'note', text: 'a line worth its own note', from: 'phone', made: DATE.toISOString() });
    expect(made.id).not.toBe(note().id);
    expect(made.project ?? '').toBe('');
    expect(mainWallOf([made]).map((s) => s.id)).toEqual([made.id]);
  });
  it('Page makes a page, even from one line', () => {
    expect(takeTo(note(), 'one line', 'page', { date: DATE, random }).kind).toBe('page');
  });
  it('a note of ticked items becomes a checklist, as when he types it', () => {
    expect(takeTo(note(), '- [ ] milk\n- [ ] eggs', 'note', { date: DATE, random }).kind).toBe('list');
  });
  it('inside a project it lands in the same project (so in its current stage, by its date)', () => {
    const made = takeTo(note({ project: '20261201-100000-proj' }), 'words', 'note', { date: DATE, random });
    expect(made.project).toBe('20261201-100000-proj');
    expect(projectWallOf([made], '20261201-100000-proj')).toHaveLength(1);
  });
  it('from the project itself (its description) it lands in that project', () => {
    const project = tidy({ id: '20261201-100000-proj', kind: 'project', title: 'Made-up project', made: '2026-12-01T10:00:00.000Z' });
    expect(takeTo(project, 'words', 'page', { date: DATE, random }).project).toBe(project.id);
  });
  it('the old one is not changed; the new one links back to it and sits on its shelf (Starky, 2026-12-24)', () => {
    const was = note();
    const made = takeTo(was, 'with a line', 'note', { date: DATE, random });
    expect(was.text).toBe('A made-up page\nwith a line worth its own note');
    expect(made).toMatchObject({ takenFrom: was.id, shelf: 'Writing' });
  });
  it('keeps and reads back as a plain file', () => {
    const made = takeTo(note(), 'a line', 'note', { date: DATE, random });
    expect(readScrap(writeScrap(made), `${made.id}.md`)).toMatchObject({ id: made.id, text: 'a line', kind: 'note' });
  });
  it('nothing to take, or nothing to take it from: null', () => {
    expect(takeTo(note(), '   ', 'note', { date: DATE })).toBeNull();
    expect(takeTo(null, 'words', 'note', { date: DATE })).toBeNull();
  });
  it('without options it still needs a date and says so', () => {
    expect(() => takeTo(note(), 'words', 'note')).toThrow();
  });
});

describe('takenHtml, the small link back', () => {
  const made = takeTo(note({ title: 'Harbor <call>' }), 'a line', 'note', { date: DATE, random });
  it('names where the words were', () => {
    expect(takenHtml(made, [note({ title: 'Harbor <call>' })])).toBe('<p class="taken-from">Taken from <button type="button" class="b-text" data-act="to-source">Harbor &lt;call&gt;</button></p>');
    expect(takenHtml(made, [note({ text: '' })])).toContain('>a note</button>');
  });
  it('nothing when it is gone, or nothing was taken', () => ['', takenHtml(made, []), takenHtml(made), takenHtml(note(), [note()]), takenHtml(null, null)].forEach((html) => expect(html).toBe('')));
});

describe('takeAsk and takeSaid', () => {
  it('asks "Take this to a new" with Note, Page and Cancel', () => {
    const html = askHtml(takeAsk());
    expect(html).toContain('Take this to a new');
    expect(html).toContain('data-ask-pick="note"');
    expect(html).toContain('data-ask-pick="page"');
    expect(html).toContain('>Cancel<');
    expect(html).not.toContain('data-ask="yes"');
  });
  it('says what it made', () => {
    expect(takeSaid('note')).toBe('Made a note');
    expect(takeSaid('page')).toBe('Made a page');
    expect(takeSaid(undefined)).toBe('Made a note');
  });
});
