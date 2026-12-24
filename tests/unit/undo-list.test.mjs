// Undo on a page (2026-12-24).
import { describe, expect, it } from 'vitest';
import { MOST_STEPS, noted, redone, startUndo, TYPING_GAP, undoKey, undone } from '../../ui/logic/undo-list.mjs';

const seen = (value, caret = [0, value.length]) => ({ value, caret });
const type = (list, value, at) => noted(list, seen(value), { at });

describe('undo on a page', () => {
  it('starts with nothing to go back to', () => {
    const list = startUndo('one');
    expect(list).toEqual({ past: [], now: { value: 'one', caret: null }, future: [], open: 0 });
    expect(undone(list)).toBe(list);
    expect(redone(list)).toBe(list);
  });
  it('takes letters typed in a row back together', () => {
    let list = startUndo('');
    list = type(list, 'a', 1000);
    list = type(list, 'ab', 1000 + TYPING_GAP - 1);
    list = type(list, 'abc', 1000 + 2 * TYPING_GAP - 2);
    expect(list.past).toHaveLength(1);
    expect(undone(list).now.value).toBe('');
  });
  it('starts a new step after a pause', () => {
    let list = type(startUndo(''), 'a', 1000);
    list = type(list, 'ab', 1000 + TYPING_GAP);
    expect(undone(list).now.value).toBe('a');
  });
  it('takes a paste over everything back on its own, with the caret', () => {
    let list = type(startUndo('Paragraph one'), 'Paragraph one!', 1000);
    list = noted(list, seen('x', [0, 1]), { at: 1001, step: true });
    list = type(list, 'xy', 1002);
    expect(undone(list).now.value).toBe('x');
    const back = undone(undone(list));
    expect(back.now).toEqual(seen('Paragraph one!'));
    expect(redone(redone(back)).now.value).toBe('xy');
  });
  it('forgets what was ahead once he writes again, and never joins onto a step back', () => {
    let list = type(type(startUndo(''), 'a', 1000), 'ab', 5000);
    list = undone(list);
    expect(list.future).toHaveLength(1);
    list = type(list, 'ax', 5001);
    expect(list.future).toEqual([]);
    expect(undone(list).now.value).toBe('a');
    const again = type(redone(undone(list)), 'axe', 5002);
    expect(undone(again).now.value).toBe('ax');
  });
  it('only moves the caret when the words are the same', () => {
    const list = type(startUndo(''), 'a', 1000);
    const moved = noted(list, seen('a', [0, 0]), { at: 9000 });
    expect(moved).toEqual({ ...list, now: seen('a', [0, 0]) });
    expect(noted(list, seen('b')).open).toBe(0);
  });
  it('keeps the newest steps only', () => {
    let list = startUndo('0');
    for (let i = 1; i <= MOST_STEPS + 5; i += 1) list = noted(list, seen(String(i)), { step: true });
    expect(list.past).toHaveLength(MOST_STEPS);
    expect(list.past[0].value).toBe('5');
  });
});

describe('the undo keys', () => {
  it('are Command or Control with Z, and Shift or Control-Y to go forward', () => {
    expect(undoKey({ key: 'z', metaKey: true })).toBe('undo');
    expect(undoKey({ key: 'z', ctrlKey: true })).toBe('undo');
    expect(undoKey({ key: 'Z', metaKey: true, shiftKey: true })).toBe('redo');
    expect(undoKey({ key: 'y', ctrlKey: true })).toBe('redo');
  });
  it('are nothing else', () => {
    expect(undoKey({ key: 'z' })).toBe('');
    expect(undoKey({ key: 'z', metaKey: true, altKey: true })).toBe('');
    expect(undoKey({ key: 'y', metaKey: true })).toBe('');
    expect(undoKey({ key: 'x', ctrlKey: true })).toBe('');
    expect(undoKey()).toBe('');
  });
});
