import { describe, expect, it } from 'vitest';
import { RING, newRingLine, ringed } from '../../ui/logic/jot.mjs';
import { addItemAfter, appendItem, dropItem, setItemText } from '../../ui/logic/item-edits.mjs';
import { jotAsList } from '../../ui/logic/words.mjs';

describe('the jot line with Checklist on', () => {
  // Starky, 2026-12-06: "the first line of text doesn't have the check circle". Every line is a thing to tick.
  it('turning it on rings every line, the first too; off takes the rings away', () => {
    expect(ringed('Kit\nhaze\nsandbags', true)).toBe('○ Kit\n○ haze\n○ sandbags');
    expect(ringed('○ Kit\n○ haze\n○ sandbags', false)).toBe('Kit\nhaze\nsandbags');
    expect(ringed('○ Kit\n○ haze', true)).toBe('○ Kit\n○ haze');
  });
  it('one line, nothing, or bad input: an empty bar gets its first ring at once', () => {
    expect(ringed('Kit', true)).toBe('○ Kit');
    expect(ringed('', true)).toBe('○ ');
    expect(ringed('', false)).toBe('');
    expect(ringed(null, false)).toBe('');
    expect(ringed('Kit\n', true)).toBe('○ Kit\n○ ');
  });
  it('Return makes a new ringed line where the caret is', () => {
    expect(RING).toBe('○ ');
    expect(newRingLine('Kit', 3)).toEqual({ value: 'Kit\n○ ', caret: 6 });
    expect(newRingLine('Kit\n○ haze', 10)).toEqual({ value: 'Kit\n○ haze\n○ ', caret: 13 });
    expect(newRingLine('Kitchen', 3)).toEqual({ value: 'Kit\n○ chen', caret: 6 });
  });
  it('a selection is replaced; a caret past either end is kept inside', () => {
    expect(newRingLine('Kit abc', 4, 7)).toEqual({ value: 'Kit \n○ ', caret: 7 });
    expect(newRingLine('Kit', 99)).toEqual({ value: 'Kit\n○ ', caret: 6 });
    expect(newRingLine('Kit', -5)).toEqual({ value: '\n○ Kit', caret: 3 });
    expect(newRingLine('Kit', 2, 1)).toEqual({ value: 'Ki\n○ t', caret: 5 });
    expect(newRingLine(undefined, 'x')).toEqual({ value: '\n○ ', caret: 3 });
  });
  it('the rings never reach the file: they become boxes when kept', () => {
    expect(jotAsList('Kit\n○ haze\n○ sandbags\n○ ')).toBe('Kit\n- [ ] haze\n- [ ] sandbags');
    expect(jotAsList('○ only')).toBe('- [ ] only');
    expect(jotAsList('○ milk\n○ eggs\n○ ')).toBe('- [ ] milk\n- [ ] eggs');
    expect(jotAsList('○ ')).toBe('');
    expect(jotAsList('Kit\n○ - [x] done')).toBe('Kit\n- [x] done');
  });
});

const LIST = 'Kit\n- [ ] tape\n- [x] gels\nnotes';

describe('typing straight into a checklist', () => {
  it('an item says new words, its tick kept', () => {
    expect(setItemText(LIST, 1, 'black tape')).toBe('Kit\n- [ ] black tape\n- [x] gels\nnotes');
    expect(setItemText(LIST, 2, '')).toBe('Kit\n- [ ] tape\n- [x] \nnotes');
    expect(setItemText('- [ ]tight', 0, 'loose')).toBe('- [ ] loose');
    // Since 2026-12-07 a second line stays a line of the same item (Shift-Return), indented under it.
    expect(setItemText(LIST, 1, 'two\nlines')).toBe('Kit\n- [ ] two\n  lines\n- [x] gels\nnotes');
  });
  it('a line that is not an item, or no line at all, is left alone', () => {
    expect(setItemText(LIST, 0, 'x')).toBe(LIST);
    expect(setItemText(LIST, 9, 'x')).toBe(LIST);
    expect(setItemText(null, 0, 'x')).toBe('');
    expect(setItemText(LIST, 1, undefined)).toBe('Kit\n- [ ] \n- [x] gels\nnotes');
  });
  it('Return adds an empty item right under it', () => {
    expect(addItemAfter(LIST, 1)).toEqual({ text: 'Kit\n- [ ] tape\n- [ ] \n- [x] gels\nnotes', index: 2 });
    expect(addItemAfter(LIST, 2)).toEqual({ text: 'Kit\n- [ ] tape\n- [x] gels\n- [ ] \nnotes', index: 3 });
  });
  it('Return on a line that is not an item adds at the end', () => {
    expect(addItemAfter(LIST, 0)).toEqual({ text: `${LIST}\n- [ ] `, index: 4 });
    expect(addItemAfter('', 5)).toEqual({ text: '\n- [ ] ', index: 1 });
  });
  it('Add an item goes after the last item, not after the notes', () => {
    expect(appendItem(LIST, 'clamps')).toEqual({ text: 'Kit\n- [ ] tape\n- [x] gels\n- [ ] clamps\nnotes', index: 3 });
    expect(appendItem('Kit', 'first')).toEqual({ text: 'Kit\n- [ ] first', index: 1 });
    expect(appendItem('', 'first')).toEqual({ text: '- [ ] first', index: 0 });
    expect(appendItem(undefined, 'a\nb')).toEqual({ text: '- [ ] a\n  b', index: 0 });
  });
  it('Backspace in an empty item takes it away; the cursor goes to the item before', () => {
    expect(dropItem(LIST, 2)).toEqual({ text: 'Kit\n- [ ] tape\nnotes', index: 1 });
    expect(dropItem(LIST, 1)).toEqual({ text: 'Kit\n- [x] gels\nnotes', index: -1 });
    expect(dropItem('Kit\n- [ ] a\nmid\n- [ ] b', 3)).toEqual({ text: 'Kit\n- [ ] a\nmid', index: 1 });
  });
  it('a line that is not an item is never taken away', () => {
    expect(dropItem(LIST, 0)).toEqual({ text: LIST, index: -1 });
    expect(dropItem(LIST, 3)).toEqual({ text: LIST, index: -1 });
    expect(dropItem(null, 0)).toEqual({ text: '', index: -1 });
    expect(dropItem(LIST, 9)).toEqual({ text: LIST, index: -1 });
  });
});

// Starky, 2026-12-09: "if im on a list and I put the cursor in front of the first letter of a bullet point and hit
// enter, move that current entry down an entry and let me type where I left the cursor".
describe('newRingLine at the start of a ringed line', () => {
  it('moves the line down and keeps the caret on a new empty ring where it was', () => {
    expect(newRingLine('○ milk', 2)).toEqual({ value: '○ \n○ milk', caret: 2 });
  });
  it('does the same for a later line, leaving the lines above alone', () => {
    expect(newRingLine('○ milk\n○ eggs', 9)).toEqual({ value: '○ milk\n○ \n○ eggs', caret: 9 });
    expect(newRingLine('○ milk\n○ eggs', 2)).toEqual({ value: '○ \n○ milk\n○ eggs', caret: 2 });
  });
  it('treats a caret before or inside the ring as the start of the words', () => {
    expect(newRingLine('○ milk', 0)).toEqual({ value: '○ \n○ milk', caret: 2 });
    expect(newRingLine('○ milk\n○ eggs', 8)).toEqual({ value: '○ milk\n○ \n○ eggs', caret: 9 });
  });
  it('still makes a new line under an empty ringed line', () => {
    expect(newRingLine('○ ', 2)).toEqual({ value: '○ \n○ ', caret: 5 });
    expect(newRingLine('○ \n○ eggs', 2)).toEqual({ value: '○ \n○ \n○ eggs', caret: 5 });
  });
  it('looks only at the line the caret is on', () => {
    expect(newRingLine('○ milk\n○ eggs', 5)).toEqual({ value: '○ mil\n○ k\n○ eggs', caret: 8 });
    expect(newRingLine('Kit\n○ tape', 6)).toEqual({ value: 'Kit\n○ \n○ tape', caret: 6 });
  });
  it('still splits the words when the caret is after the first letter, or words are picked', () => {
    expect(newRingLine('○ milk', 3)).toEqual({ value: '○ m\n○ ilk', caret: 6 });
    expect(newRingLine('○ milk', 2, 4)).toEqual({ value: '○ \n○ lk', caret: 5 });
  });
});
