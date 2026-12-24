import { describe, expect, it } from 'vitest';
import { shelfFor } from '../../ui/logic/sort.mjs';
import { SHELF_WORDS } from '../../ui/logic/shelf-words.mjs';
import { NOTES } from './_sort-notes.mjs';

describe('the word rules on 126 made-up notes', () => {
  const wrong = NOTES.filter(([shelf, words, kind]) => !shelf.split('|').includes(shelfFor(words, kind).shelf));
  it('get nine in ten right (56 in 100 before 2026-12-24)', () => {
    expect(NOTES).toHaveLength(126);
    expect((NOTES.length - wrong.length) / NOTES.length).toBeGreaterThanOrEqual(0.9);
  });
  it('a miss waits with the ideas or on a shelf whose word it says, never anywhere else', () => {
    for (const [, words, kind] of wrong) expect(shelfFor(words, kind).why).toMatch(/^It says|^No shelf words/);
  });
});

describe('the words themselves', () => {
  const all = Object.entries(SHELF_WORDS).flatMap(([shelf, lists]) => Object.values(lists).flat().map((word) => ({ shelf, word })));
  it('small letters without accents, none empty', () => {
    for (const { word } of all) expect(word).toMatch(/^[a-z0-9][a-z0-9 .-]*$/);
  });
  it('no word is on one shelf twice', () => {
    const keys = all.map(({ shelf, word }) => `${shelf}: ${word}`);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });
});
