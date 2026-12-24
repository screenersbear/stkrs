// The phone's composer (handoff 15): what Save keeps, the empty check, the one-line title and the draft.
import { describe, expect, it } from 'vitest';
import { composed, draftFrom, draftText, nothingIn, titleLine } from '../../ui/logic/jot.mjs';

describe('composed', () => {
  it('keeps a title only as a plain line note, with no title of its own', () => {
    expect(composed({ title: 'drum fill reel', body: '' })).toEqual({ text: 'drum fill reel', title: '', list: false });
  });
  it('keeps a title and a body as the body with that title', () => {
    expect(composed({ title: ' drum  fill reel ', body: 'one song section' })).toEqual({ text: 'one song section', title: 'drum fill reel', list: false });
  });
  it('keeps a body alone as the body', () => {
    expect(composed({ title: '  ', body: 'just words' })).toEqual({ text: 'just words', title: '', list: false });
  });
  it('keeps a checklist with its title', () => {
    expect(composed({ title: 'B&H order', body: '○ gaffer tape\n○ sandbags', list: true })).toEqual({ text: '○ gaffer tape\n○ sandbags', title: 'B&H order', list: true });
  });
  it('makes a checklist with no items a plain note', () => {
    expect(composed({ title: 'B&H order', body: '○ ', list: true })).toEqual({ text: 'B&H order', title: '', list: false });
  });
  it('gives empty words for nothing, or bad input', () => {
    expect(composed()).toEqual({ text: '', title: '', list: false });
    expect(composed({ title: null, body: undefined, list: 'yes' })).toEqual({ text: '', title: '', list: false });
    expect(composed({ title: 'x', body: null })).toEqual({ text: 'x', title: '', list: false });
    expect(composed({ title: 42, body: 7 })).toEqual({ text: '7', title: '42', list: false });
  });
});

describe('nothingIn', () => {
  it('is true with no words, or only rings', () => {
    expect(nothingIn()).toBe(true);
    expect(nothingIn({ title: ' ', body: '○ \n○ ' })).toBe(true);
    expect(nothingIn({ title: null, body: null })).toBe(true);
  });
  it('is false once either has words', () => {
    expect(nothingIn({ title: 'a' })).toBe(false);
    expect(nothingIn({ body: '○ milk' })).toBe(false);
  });
});

describe('titleLine', () => {
  it('leaves one line alone', () => {
    expect(titleLine('drum fill reel')).toEqual({ title: 'drum fill reel', rest: '' });
  });
  it('sends later lines to the body', () => {
    expect(titleLine('title\nfirst\nsecond')).toEqual({ title: 'title', rest: 'first\nsecond' });
    expect(titleLine('title\r\n\nbody')).toEqual({ title: 'title', rest: 'body' });
  });
  it('copes with nothing', () => {
    expect(titleLine()).toEqual({ title: '', rest: '' });
    expect(titleLine(null)).toEqual({ title: '', rest: '' });
  });
});

describe('drafts', () => {
  it('stores and reads back a draft', () => {
    const text = draftText({ title: 'reel', body: 'shots', list: false, page: true });
    expect(draftFrom(text)).toEqual({ title: 'reel', body: 'shots', list: false, page: true });
  });
  it('never has Checklist and Page on together', () => {
    expect(draftFrom(draftText({ title: 'x', list: true, page: true }))).toEqual({ title: 'x', body: '', list: true, page: false });
    expect(draftFrom('{"title":"x","list":true,"page":true}')).toEqual({ title: 'x', body: '', list: true, page: false });
  });
  it('stores a draft with a missing half', () => {
    expect(draftFrom(draftText({ title: null, body: 'b' }))).toEqual({ title: '', body: 'b', list: false, page: false });
    expect(draftFrom(draftText({ title: 't', body: null }))).toEqual({ title: 't', body: '', list: false, page: false });
  });
  it('keeps no draft for nothing', () => {
    expect(draftText()).toBe('');
    expect(draftText({ title: ' ', body: '○ ' })).toBe('');
  });
  it('reads nothing usable as null', () => {
    expect(draftFrom('')).toBeNull();
    expect(draftFrom(null)).toBeNull();
    expect(draftFrom('not json')).toBeNull();
    expect(draftFrom('42')).toBeNull();
    expect(draftFrom('null')).toBeNull();
    expect(draftFrom('{"title":"  "}')).toBeNull();
  });
  it('reads odd fields safely', () => {
    expect(draftFrom('{"title":5,"list":"yes","page":1}')).toEqual({ title: '5', body: '', list: false, page: false });
    expect(draftFrom('{"body":"b"}')).toEqual({ title: '', body: 'b', list: false, page: false });
  });
});

describe('a paragraph in the title line', () => {
  const long = `${'word '.repeat(30)}end`;
  it('goes on in the body when saved, whole (2026-12-24)', () => {
    const got = composed({ title: long, body: 'more' });
    expect(`${got.title} ${got.text}`).toBe(`${long}\nmore`);
    expect(composed({ title: long, body: '○ milk', list: true }).text).toMatch(/^○ word.*end\n○ milk$/);
    expect(composed({ title: long }).text).toBe(long);
  });
});
