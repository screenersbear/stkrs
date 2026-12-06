import { describe, expect, it } from 'vitest';
import { findIn, matches, wordsOf } from '../../ui/logic/search.mjs';
import { escapeHtml, inline, pageHtml } from '../../ui/logic/markdown.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const US = 1764684000000000; // 2025-12-02T14:00:00Z in microseconds

describe('search', () => {
  const s = tidy({ id: '20261202-140000-aaaa', text: 'Café shoot', shelf: 'Shoots & looks', became: ['video'], becameNote: 'Reel #4' });
  it('every word must be there, accents and capitals aside', () => {
    expect(matches(s, 'cafe SHOOT')).toBe(true);
    expect(matches(s, 'video reel')).toBe(true);
    expect(matches(s, 'looks')).toBe(true);
    expect(matches(s, 'cafe banana')).toBe(false);
  });
  it('no words match everything', () => {
    expect(matches(s, '  ')).toBe(true);
    expect(wordsOf(null)).toEqual([]);
    expect(findIn([s], 'nope')).toEqual([]);
    expect(findIn(undefined, 'x')).toEqual([]);
  });
});

describe('markdown', () => {
  it('escapes everything first', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
    expect(escapeHtml(null)).toBe('');
    expect(pageHtml('<script>alert(1)</script>')).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });
  it('italic with one star, as most notes apps write it, never confused with bold, a bullet or a sum', () => {
    expect(inline('a *word* and *two words*.')).toBe('a <em>word</em> and <em>two words</em>.');
    expect(inline('*start* and ***both***')).toBe('<em>start</em> and <em><strong>both</strong></em>');
    expect(inline('2 * 3 * 4')).toBe('2 * 3 * 4');
    expect(inline('a*b*c')).toBe('a*b*c');
    expect(inline('**bold**')).toBe('<strong>bold</strong>');
    expect(pageHtml('* item with *em*')).toBe('<ul><li>item with <em>em</em></li></ul>');
  });
  it('bold, italic and safe links', () => {
    expect(inline('**b** and _i_ [x](https://a.b) [y](javascript:x)')).toBe('<strong>b</strong> and <em>i</em> <a href="https://a.b" target="_blank" rel="noopener">x</a> [y](javascript:x)');
    expect(inline('snake_case_word')).toBe('snake_case_word');
  });
  it('headings, lists, checkboxes and paragraphs', () => {
    const html = pageHtml('# Title\nline one\nline two\n\n- a\n- [x] b\n- [ ] c\n1. first\n2) second\nafter\n### Small');
    expect(html).toBe('<h2>Title</h2><p>line one<br>line two</p><ul><li>a</li><li class="done">b</li><li class="todo">c</li></ul><ol><li>first</li><li>second</li></ol><p>after</p><h4>Small</h4>');
  });
  it('empty words are an empty page', () => {
    expect(pageHtml('')).toBe('');
    expect(pageHtml(undefined)).toBe('');
    expect(pageHtml('- a')).toBe('<ul><li>a</li></ul>');
  });
});
