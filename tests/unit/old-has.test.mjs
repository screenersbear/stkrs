// :has() in the copy for older Safari (Starky's iPad mini 3, iOS 12): each one becomes a class that a few lines of
// code put on the boxes that hold what it asks for.
import { describe, it, expect } from 'vitest';
import { bracketed, boxHas, lowerHas, lowerSelector, scopedOf, subjectAt, topLevelParts } from '../../engine/logic/old-has.mjs';

describe('bracketed', () => {
  it('reads what is inside the brackets, brackets inside too', () => {
    expect(bracketed('a:has(b:not(c)) d', 5)).toEqual({ inside: 'b:not(c)', end: 15 });
  });
  it('gives null when the brackets never close', () => {
    expect(bracketed('a:has(b', 5)).toBeNull();
  });
});

describe('topLevelParts', () => {
  it('splits on commas outside brackets only', () => {
    expect(topLevelParts(' > .a,  > .b:not(.c, .d)')).toEqual(['> .a', '> .b:not(.c, .d)']);
  });
  it('gives nothing for nothing', () => {
    expect(topLevelParts('')).toEqual([]);
    expect(topLevelParts(undefined)).toEqual([]);
  });
});

describe('subjectAt', () => {
  const at = (sel, n = 0) => subjectAt(sel, sel.split(':has(').slice(0, n + 1).join(':has(').length);
  it('is the compound the :has() is on', () => {
    expect(at('html.phone .view.wall:has( > .halftone)')).toBe('.view.wall');
    expect(at('main:has(#view-wall:not([hidden]) > .halftone)')).toBe('main');
  });
  it('steps out of the :not() that holds it, and drops other :not() parts', () => {
    expect(at('.x > .sheet-body:not(.y):not(:has(> .move-panel))')).toBe('.sheet-body');
  });
  it('drops classes already lowered', () => {
    expect(at('.sheet-body.has-1:not(:has(> .a))')).toBe('.sheet-body');
  });
  it('keeps attribute parts whole, spaces inside them too', () => {
    expect(at('a[title="x y"]:has(b)')).toBe('a[title="x y"]');
  });
  it('is any box when the :has() stands alone', () => {
    expect(at('.a :has(b)')).toBe('*');
    expect(subjectAt(':has(b)', 0)).toBe('*');
  });
  it('stops at a bracket that closes with nothing open (broken styles)', () => {
    expect(subjectAt('a):has(c)', 2)).toBe('a');
  });
});

describe('scopedOf', () => {
  it('asks inside the box, the child and the descendant way', () => {
    expect(scopedOf('> .a,  .b c')).toEqual([':scope > .a', ':scope .b c']);
  });
  it('gives nothing for the boxes after this one, or nothing at all', () => {
    expect(scopedOf('+ .a, ~ .b')).toEqual([]);
    expect(scopedOf('')).toEqual([]);
  });
});

describe('lowerSelector', () => {
  it('changes each :has() to a class and remembers what it asks', () => {
    const rules = [];
    expect(lowerSelector('.s > .sheet-body:has( > .page-cols):not(:has( > .m, > .k)) > .page-cols', rules))
      .toBe('.s > .sheet-body.has-1:not(.has-2) > .page-cols');
    expect(rules).toEqual([
      { cls: 'has-1', subject: '.sheet-body', arg: '> .page-cols' },
      { cls: 'has-2', subject: '.sheet-body', arg: '> .m, > .k' },
    ]);
  });
  it('gives the same box and question the same class', () => {
    const rules = [];
    lowerSelector('.card:has(.log) .a', rules);
    expect(lowerSelector('.card:has(.log) .b', rules)).toBe('.card.has-1 .b');
    expect(rules).toHaveLength(1);
  });
  it('leaves a :has( that never closes as it is', () => {
    expect(lowerSelector('.a:has(.b', [])).toBe('.a:has(.b');
  });
  it('leaves a selector with no :has() alone', () => {
    expect(lowerSelector('.a .b', [])).toBe('.a .b');
    expect(lowerSelector(undefined, [])).toBe('');
  });
});

describe('lowerHas', () => {
  it('lowers every rule of a sheet, inside media blocks too, and leaves the rest', () => {
    const css = '.a{color:red}\n@media (min-width: 9px) {\n  .card:has(.x) .y { top: 0 }\n}\n.view:has( > .h) { b: 1 }';
    const { css: out, rules } = lowerHas(css);
    expect(out).toBe('.a{color:red}\n@media (min-width: 9px) {\n  .card.has-1 .y { top: 0 }\n}\n.view.has-2 { b: 1 }');
    expect(rules.map((r) => r.cls)).toEqual(['has-1', 'has-2']);
  });
  it('carries the classes on from sheet to sheet', () => {
    const rules = lowerHas('.a:has(.b){x:1}').rules;
    expect(lowerHas('.c:has(.d){x:1}', rules).css).toBe('.c.has-2{x:1}');
  });
  it('gives an empty sheet for nothing', () => {
    expect(lowerHas(undefined)).toEqual({ css: '', rules: [] });
  });
});

describe('boxHas', () => {
  const box = (found) => ({ querySelector: (sel) => (found.includes(sel) ? {} : null) });
  it('is true when the box holds any of what is asked', () => {
    expect(boxHas(box([':scope > .k']), { arg: '> .m, > .k' })).toBe(true);
  });
  it('is false when it holds none of it, or the ask is one it cannot make', () => {
    expect(boxHas(box([]), { arg: '> .m' })).toBe(false);
    expect(boxHas(box([':scope + .m']), { arg: '+ .m' })).toBe(false);
  });
  it('is false when the browser cannot read the question', () => {
    const picky = { querySelector: () => { throw new Error('bad selector'); } };
    expect(boxHas(picky, { arg: '.a' })).toBe(false);
  });
});
