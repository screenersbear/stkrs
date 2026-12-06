import { describe, expect, it } from 'vitest';
import { marked, spansOf } from '../../ui/logic/highlight.mjs';

describe('search matches on the highlighter', () => {
  it('finds every place each word shows up, capitals and accents aside', () => {
    expect(spansOf('Café in the cafe', 'cafe')).toEqual([[0, 4], [12, 16]]);
    expect(spansOf('Reel for Video', 'VIDEO reel')).toEqual([[0, 4], [9, 14]]);
    expect(spansOf('aaa', 'aa')).toEqual([[0, 3]]);
  });
  it('joins matches that touch or overlap, and keeps them in order', () => {
    expect(spansOf('studio light', 'light studio dio')).toEqual([[0, 6], [7, 12]]);
    expect(spansOf('abcd', 'ab bc')).toEqual([[0, 3]]);
  });
  it('nothing to find, or nothing to look in, is no match', () => {
    expect(spansOf('', 'x')).toEqual([]);
    expect(spansOf(undefined, 'x')).toEqual([]);
    expect(spansOf('words', '')).toEqual([]);
    expect(spansOf('words', '   ')).toEqual([]);
    expect(spansOf('words', 'zebra')).toEqual([]);
  });
  it('letters made of two parts (an emoji, a decomposed accent) keep their place', () => {
    expect(spansOf('😀 film', 'film')).toEqual([[3, 7]]);
    expect(spansOf('café bar', 'bar')).toEqual([[6, 9]]);
  });
  it('gives escaped HTML with each match in a mark', () => {
    expect(marked('Fog & neon <b>', 'neon')).toBe('Fog &amp; <mark>neon</mark> &lt;b&gt;');
    expect(marked('Fog', 'fog')).toBe('<mark>Fog</mark>');
    expect(marked('<i>', '')).toBe('&lt;i&gt;');
    expect(marked(undefined, 'x')).toBe('');
    expect(marked('a & b', '&')).toBe('a <mark>&amp;</mark> b');
  });
});
