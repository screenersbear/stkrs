// ONE WAY TO CLOSE (Starky, 2026-12-07, handoff item 8C): Archive asks what it became, where it went, and for a file.
// The popup's rings and file chip, and what Mother is told. Made-up notes only.
import { describe, it, expect } from 'vitest';
import { askHtml, chipsHtml, choicesHtml, fileRowHtml } from '../../ui/logic/ask-html.mjs';
import { lessonsFor } from '../../engine/logic/mother-notes.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const items = [{ id: 'shoot', label: 'A shoot', on: true }, { id: 'post', label: 'A <post>' }];

describe('choicesHtml', () => {
  it('a ring to tick for each, the ticked ones pressed, under a heading that names the group', () => {
    const html = choicesHtml({ heading: 'What did it become?', items }, '#FF8A3D');
    expect(html).toContain('<h3 class="ask-sh" id="ask-choices">What did it become?</h3>');
    expect(html).toContain('role="group" aria-labelledby="ask-choices" style="--ring: #FF8A3D"');
    expect(html).toContain('data-choice="shoot" aria-pressed="true"');
    expect(html).toContain('data-choice="post" aria-pressed="false"');
    expect(html).toContain('<span>A &lt;post&gt;</span>');
    expect(html.match(/<circle /g)).toHaveLength(2);
  });
  it('ink when no colour is given, and no heading words when none are given', () => {
    expect(choicesHtml({ items })).toContain('style="--ring: currentColor"');
    expect(choicesHtml({ items })).toContain('id="ask-choices"></h3>');
  });
  it('nothing for no rings', () => {
    expect(choicesHtml(null)).toBe('');
    expect(choicesHtml({ heading: 'x', items: [] })).toBe('');
    expect(choicesHtml(undefined)).toBe('');
  });
});

describe('fileRowHtml', () => {
  it('room for what he picks, then Add a file as an underlined word, and a hidden picker (as drawn)', () => {
    const html = fileRowHtml({ label: 'Add a file' });
    expect(html).toContain('<button type="button" class="text-btn ask-file" data-ask-file>Add a file</button>');
    expect(html.indexOf('ask-chips')).toBeLessThan(html.indexOf('data-ask-file'));
    expect(html).toContain('<input type="file" class="ask-file-pick" multiple hidden');
    expect(html).toContain('<span class="ask-chips"></span>');
  });
  it('says Add a file when not told, and escapes its words', () => {
    expect(fileRowHtml({})).toContain('data-ask-file>Add a file</button>');
    expect(fileRowHtml({ label: '<b>' })).toContain('&lt;b&gt;');
  });
  it('nothing without a file row asked for', () => {
    expect(fileRowHtml(null)).toBe('');
    expect(fileRowHtml(undefined)).toBe('');
  });
});

describe('chipsHtml', () => {
  it('a chip for each file he picked: the paperclip, its name, and a way to take it off', () => {
    const html = chipsHtml(['board-v2.png', 'a<b>.txt']);
    expect(html).toContain(`<span class="ask-chip">${icon('attach', 16)}<span>board-v2.png</span><button type="button" data-unpick="0" aria-label="Take off board-v2.png">×</button></span>`);
    expect(html).toContain('data-unpick="1" aria-label="Take off a&lt;b&gt;.txt"');
  });
  it('nothing for no files', () => {
    expect(chipsHtml([])).toBe('');
    expect(chipsHtml(undefined)).toBe('');
  });
});

describe('the Archive popup, whole', () => {
  it('rings, then the box under its question, then the file chip, then the buttons', () => {
    const html = askHtml({ title: 'Archive this note?', choices: { heading: 'What did it become?', items }, color: '#A1062A',
      field: { heading: 'Where did it go?', oneLine: true }, file: { label: 'Add a file' }, yes: 'Archive', no: 'Not now' });
    expect(html).toContain('<label class="ask-sh" for="ask-text">Where did it go?</label>');
    expect(html.indexOf('ask-rings')).toBeLessThan(html.indexOf('ask-text'));
    expect(html.indexOf('ask-text')).toBeLessThan(html.indexOf('ask-file-row'));
    expect(html.indexOf('ask-file-row')).toBeLessThan(html.indexOf('ask-buttons'));
    expect(html).toContain('--ring: #A1062A');
    expect(html.indexOf('data-ask="yes"')).toBeLessThan(html.indexOf('data-ask="no"')); // Archive first, then Not now
  });
  it('a box with no heading keeps its label for screen readers only', () => {
    expect(askHtml({ field: { label: 'Title' } })).toContain('<label class="visually-hidden" for="ask-text">Title</label>');
    expect(askHtml({ field: {} })).toContain('for="ask-text">Your words</label>');
  });
});

describe('what Mother is told when a note is archived', () => {
  const at = '2026-12-07T17:00:00.000Z';
  const before = tidy({ id: '20261207-170000-abcd', shelf: 'Video' });
  it('archived once it became something', () => {
    const after = { ...before, archived: at, became: ['post'] };
    expect(lessonsFor(before, after, at).at(-1)).toMatchObject({ id: 'archived:20261207-170000-abcd', topic: 'notes', text: 'He archived a scrap from the Video shelf once it became something.' });
  });
  it('archived without it becoming anything', () => {
    expect(lessonsFor(before, { ...before, archived: at }, at)[0].text).toBe('He archived a scrap from the Video shelf without it becoming anything.');
  });
  it('nothing new when it was already archived, or for a new note never archived', () => {
    const put = { ...before, archived: at };
    expect(lessonsFor(put, put, at)).toEqual([]);
    expect(lessonsFor(null, before, at)).toEqual([]);
  });
});
