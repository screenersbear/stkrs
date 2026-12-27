import { describe, expect, it } from 'vitest';
import { TOOLS, applyTool, toolKey } from '../../ui/logic/write-tools.mjs';

const run = (tool, marked) => {
  // marked: the text with { and } where the choice starts and ends (or one | for a cursor).
  const start = marked.includes('|') ? marked.indexOf('|') : marked.indexOf('{');
  const plain = marked.replace('|', '').replace('{', '').replace('}', '');
  const end = marked.includes('|') ? start : marked.indexOf('}') - 1;
  const got = applyTool(tool, plain, start, end);
  return got.start === got.end ? `${got.value.slice(0, got.start)}|${got.value.slice(got.start)}` : `${got.value.slice(0, got.start)}{${got.value.slice(got.start, got.end)}}${got.value.slice(got.end)}`;
};

describe('the writing tools', () => {
  it('five plain tools, in order', () => {
    expect(TOOLS.map((t) => t.name)).toEqual(['Heading', 'Bullet', 'Checkbox', 'Bold', 'Italic']);
  });
  it('a line tool puts its mark at the start of the line the cursor is on, and takes it off again', () => {
    expect(run('heading', 'Intro\nPart o|ne\nend')).toBe('Intro\n## Part o|ne\nend');
    expect(run('heading', 'Intro\n## Part o|ne\nend')).toBe('Intro\nPart o|ne\nend');
    expect(run('bullet', 'fo|g')).toBe('- fo|g');
    expect(run('bullet', '- fo|g')).toBe('fo|g');
    expect(run('checkbox', '|milk')).toBe('- [ ] |milk');
    expect(run('checkbox', '- [x] mi|lk')).toBe('mi|lk');
  });
  it('one line mark swaps for another', () => {
    expect(run('checkbox', '- fo|g')).toBe('- [ ] fo|g');
    expect(run('bullet', '- [ ] fo|g')).toBe('- fo|g');
    expect(run('heading', '- fo|g')).toBe('## fo|g');
  });
  it('several lines chosen: all on, unless all have it already', () => {
    expect(run('bullet', '{one\ntwo}\nthree')).toBe('{- one\n- two}\nthree');
    expect(run('bullet', '{- one\n- two}')).toBe('{one\ntwo}');
    expect(run('bullet', '{- one\ntwo}')).toBe('{- one\n- two}');
    expect(run('checkbox', 'a\n{b\n}c')).toBe('a\n{- [ ] b\n}c');
  });
  it('an empty page, or a cursor on an empty line', () => {
    expect(run('heading', '|')).toBe('## |');
    expect(run('bullet', 'a\n|\nb')).toBe('a\n- |\nb');
  });
  it('bold and italic wrap the choice, or sit round the cursor ready to type', () => {
    expect(run('bold', 'a {word} here')).toBe('a **{word}** here');
    expect(run('italic', 'a {word} here')).toBe('a *{word}* here');
    expect(run('bold', 'a | here')).toBe('a **|** here');
  });
  it('pressed again they come off, from just outside or from inside the choice', () => {
    expect(run('bold', 'a **{word}** here')).toBe('a {word} here');
    expect(run('bold', 'a {**word**} here')).toBe('a {word} here');
    expect(run('italic', 'a *{word}* here')).toBe('a {word} here');
    expect(run('italic', 'a {*word*} here')).toBe('a {word} here');
  });
  it('italic inside bold adds its own star instead of taking one of bold\'s', () => {
    expect(run('italic', 'a **{word}** here')).toBe('a ***{word}*** here');
    expect(run('italic', '{**}')).toBe('*{**}*');
  });
  it('bad input: an unknown tool, positions out of range, no text', () => {
    expect(applyTool('nope', 'abc', 1, 2)).toEqual({ value: 'abc', start: 1, end: 2 });
    expect(applyTool('bold', 'abc', -5, 99)).toEqual({ value: '**abc**', start: 2, end: 5 });
    expect(applyTool('bold', 'abc', 2, 1)).toEqual({ value: 'ab****c', start: 4, end: 4 });
    expect(applyTool('bullet', undefined, 'x', 'y')).toEqual({ value: '- ', start: 2, end: 2 });
  });
});

describe('toolKey', () => {
  it('Command or Control with Shift: H, 7 and L', () => {
    expect(toolKey({ code: 'KeyH', metaKey: true, shiftKey: true })).toBe('heading');
    expect(toolKey({ code: 'Digit7', ctrlKey: true, shiftKey: true })).toBe('bullet');
    expect(toolKey({ code: 'KeyL', metaKey: true, shiftKey: true })).toBe('checkbox');
  });
  it('nothing for another key, or without all of them', () => {
    expect(toolKey({ code: 'KeyH', metaKey: true })).toBe('');
    expect(toolKey({ code: 'KeyH', shiftKey: true })).toBe('');
    expect(toolKey({ code: 'KeyH', metaKey: true, shiftKey: true, altKey: true })).toBe('');
    expect(toolKey({ code: 'KeyQ', metaKey: true, shiftKey: true })).toBe('');
    expect(toolKey({ metaKey: true, shiftKey: true })).toBe('');
    expect(toolKey()).toBe('');
  });
});

describe('Bullet on a regular note (Starky, 2026-12-27)', () => {
  it('is the one tool a note has', async () => {
    const { NOTE_TOOLS } = await import('../../ui/logic/write-tools.mjs');
    expect(NOTE_TOOLS).toEqual([{ id: 'bullet', name: 'Bullet' }]);
  });
  it('knows a pasted dot as a bullet: off, or swapped for a heading', () => {
    expect(applyTool('bullet', '• fog', 5, 5).value).toBe('fog');
    expect(applyTool('bullet', '• fog\ngels', 0, 10).value).toBe('- fog\n- gels');
    expect(applyTool('heading', '• fog', 5, 5).value).toBe('## fog');
  });
});
