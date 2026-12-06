import { describe, it, expect } from 'vitest';
import { TYPE_STEPS, SIZES, lettersOf, isPlain, typeSizeOf, smallerSize } from '../../ui/logic/note-type.mjs';
import { cardHtml } from '../../ui/logic/card-html.mjs';

const note = (text, kind = 'note') => ({ id: 'a1', kind, shelf: 'Ideas', text, made: '2026-12-06T10:00:00Z', changed: '2026-12-06T10:00:00Z' });
const word = (n) => 'x'.repeat(n);

describe('lettersOf', () => {
  it('counts the letters and one space between words', () => expect(lettersOf('two words')).toBe(9));
  it('runs the lines together with one space', () => expect(lettersOf('one\n\n two  ')).toBe(7));
  it('leaves out markdown marks', () => expect(lettersOf('# **Big** _idea_\n> `q`')).toBe(10));
  it('is 0 for nothing, blank lines or bad input', () => {
    expect(lettersOf('')).toBe(0);
    expect(lettersOf('\n  \n')).toBe(0);
    expect(lettersOf(undefined)).toBe(0);
    expect(lettersOf(null)).toBe(0);
  });
  it('counts an emoji or an accented letter once', () => expect(lettersOf('café ☕')).toBe(6));
  it('counts a very long note', () => expect(lettersOf(word(5000))).toBe(5000));
});

describe('isPlain', () => {
  it('a note, or one with no kind, is plain', () => {
    expect(isPlain(note('hello'))).toBe(true);
    expect(isPlain(note('hello', ''))).toBe(true);
    expect(isPlain({ text: 'hello' })).toBe(true);
  });
  it('a checklist, points or a page is not', () => {
    for (const kind of ['list', 'points', 'page']) expect(isPlain(note('hello', kind))).toBe(false);
  });
  it('a note with ticks or bullets inside is not', () => {
    expect(isPlain(note('Pack\n- [ ] tape'))).toBe(false);
    expect(isPlain(note('Ideas\n- one'))).toBe(false);
  });
  it('nothing at all is not', () => {
    expect(isPlain(null)).toBe(false);
    expect(isPlain(undefined)).toBe(false);
  });
});

describe('typeSizeOf', () => {
  it('steps at 14, 34 and 60 letters', () => {
    expect(typeSizeOf(note(word(1)))).toBe('xl');
    expect(typeSizeOf(note(word(14)))).toBe('xl');
    expect(typeSizeOf(note(word(15)))).toBe('l');
    expect(typeSizeOf(note(word(34)))).toBe('l');
    expect(typeSizeOf(note(word(35)))).toBe('m');
    expect(typeSizeOf(note(word(60)))).toBe('m');
    expect(typeSizeOf(note(word(61)))).toBe('');
  });
  it('counts the whole note, not only its first line', () => {
    expect(typeSizeOf(note('Short\nbut the rest of this note runs on and on for a good while'))).toBe('');
    expect(typeSizeOf(note('Call Nadia\nabout May'))).toBe('l');
  });
  it('is normal for an empty note', () => expect(typeSizeOf(note('  '))).toBe(''));
  it('is normal for a checklist, points, a page, or bad input', () => {
    expect(typeSizeOf(note('Go', 'list'))).toBe('');
    expect(typeSizeOf(note('Go', 'points'))).toBe('');
    expect(typeSizeOf(note('Go', 'page'))).toBe('');
    expect(typeSizeOf(null)).toBe('');
  });
  it('a very long note is normal', () => expect(typeSizeOf(note(word(10000)))).toBe(''));
});

describe('smallerSize', () => {
  it('steps down one size at a time', () => {
    expect(smallerSize('xl')).toBe('l');
    expect(smallerSize('l')).toBe('m');
    expect(smallerSize('m')).toBe('');
  });
  it('the normal title and anything unknown stay normal', () => {
    expect(smallerSize('')).toBe('');
    expect(smallerSize('huge')).toBe('');
    expect(smallerSize(undefined)).toBe('');
  });
  it('the steps run biggest first, each allowing more letters', () => {
    expect(SIZES).toEqual(['xl', 'l', 'm']);
    expect(TYPE_STEPS.map((s) => s.most)).toEqual([14, 34, 60]);
  });
});

describe('the card carries its size', () => {
  it('a one-word note asks for the biggest size', () => {
    expect(cardHtml(note('Tomatoes'))).toContain('<h3 class="card-title" data-want="xl" data-size="xl">');
  });
  it('a long note and a checklist keep the normal title', () => {
    expect(cardHtml(note(word(80)))).toContain('<h3 class="card-title"><button');
    expect(cardHtml(note('- [ ] tape', 'list'))).toContain('<h3 class="card-title"><button');
  });
});
