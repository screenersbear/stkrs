// A checklist item can hold more than one line (Starky, 2026-12-07: "holding shift and pressing return, like usually
// everywhere, should not make a new bullet point but instead go to the next line in the current one"). In the file
// the extra lines sit under the item, indented two spaces, as markdown writes a longer list item.
import { describe, expect, it } from 'vitest';
import { itemsOf, splitItems, asChecklist, titleOf } from '../../ui/logic/words.mjs';
import { addItemAfter, addItemBefore, appendItem, dropItem, pasteItems, setItemText, splitItem } from '../../ui/logic/item-edits.mjs';

const LIST = 'Kit\n- [ ] gaffer tape\n  the black one\n  two rolls\n- [x] gels\n- [ ] batteries';

describe('itemsOf with lines under an item', () => {
  it('the indented lines under an item belong to it', () => {
    expect(itemsOf(LIST)).toEqual([
      { index: 1, done: false, text: 'gaffer tape\nthe black one\ntwo rolls' },
      { index: 4, done: true, text: 'gels' },
      { index: 5, done: false, text: 'batteries' },
    ]);
  });
  it('an indented box or bullet is its own line, not part of the item above', () => {
    expect(itemsOf('- [ ] one\n  - [ ] sub').map((i) => i.text)).toEqual(['one', 'sub']);
    expect(itemsOf('- [ ] one\n  - a point').map((i) => i.text)).toEqual(['one']);
  });
  it('a line not indented ends the item; lines with no item above stay out', () => {
    expect(itemsOf('- [ ] one\nplain\n  indented').map((i) => i.text)).toEqual(['one']);
    expect(itemsOf('  indented first\n- [ ] one').map((i) => i.text)).toEqual(['one']);
    expect(itemsOf('')).toEqual([]);
  });
  it('one space is not enough to belong', () => {
    expect(itemsOf('- [ ] one\n two').map((i) => i.text)).toEqual(['one']);
  });
  it('the rest of the app reads them as before', () => {
    expect(splitItems(LIST).done.map((i) => i.text)).toEqual(['gels']);
    expect(asChecklist(LIST)).toBe(LIST);
    expect(titleOf(LIST)).toBe('Kit');
  });
});

describe('editing an item with lines', () => {
  it('setItemText writes the extra lines under the item, indented, and drops the old ones', () => {
    expect(setItemText(LIST, 1, 'tape\nsilver')).toBe('Kit\n- [ ] tape\n  silver\n- [x] gels\n- [ ] batteries');
    expect(setItemText(LIST, 1, 'just tape')).toBe('Kit\n- [ ] just tape\n- [x] gels\n- [ ] batteries');
    expect(setItemText(LIST, 4, 'gels\nCTO and CTB')).toBe('Kit\n- [ ] gaffer tape\n  the black one\n  two rolls\n- [x] gels\n  CTO and CTB\n- [ ] batteries');
  });
  it('empty lines inside an item are left out, Windows returns too', () => {
    expect(setItemText('- [ ] a', 0, 'a\r\n\r\nb\n')).toBe('- [ ] a\n  b');
  });
  it('a new item goes under the whole item, its lines included', () => {
    expect(addItemAfter(LIST, 1)).toEqual({ text: 'Kit\n- [ ] gaffer tape\n  the black one\n  two rolls\n- [ ] \n- [x] gels\n- [ ] batteries', index: 4 });
  });
  it('dropping an item takes its lines with it', () => {
    expect(dropItem(LIST, 1)).toEqual({ text: 'Kit\n- [x] gels\n- [ ] batteries', index: -1 });
    expect(dropItem(LIST, 4).text).toBe('Kit\n- [ ] gaffer tape\n  the black one\n  two rolls\n- [ ] batteries');
    expect(dropItem(LIST, 4).index).toBe(1);
  });
  it('appendItem keeps lines too, and goes after the last item\'s lines', () => {
    expect(appendItem('- [ ] one\n  more', 'two\nthree')).toEqual({ text: '- [ ] one\n  more\n- [ ] two\n  three', index: 2 });
    expect(appendItem('', 'only')).toEqual({ text: '- [ ] only', index: 0 });
  });
});

// Starky, 2026-12-09: Return with the caret before an item's first letter moves that item down and keeps him there.
describe('addItemBefore', () => {
  it('puts an empty item above the item, which moves down one', () => {
    expect(addItemBefore('- [ ] milk\n- [ ] eggs', 1)).toEqual({ text: '- [ ] milk\n- [ ] \n- [ ] eggs', index: 1 });
  });
  it('works on the first item, under a title line', () => {
    expect(addItemBefore('Kit\n- [x] tape', 1)).toEqual({ text: 'Kit\n- [ ] \n- [x] tape', index: 1 });
    expect(addItemBefore('- [x] tape', 0)).toEqual({ text: '- [ ] \n- [x] tape', index: 0 });
  });
  it('keeps the indented item it goes above in the same shape', () => {
    expect(addItemBefore('  - [ ] inner', 0)).toEqual({ text: '  - [ ] \n  - [ ] inner', index: 0 });
  });
  it('changes nothing when the line is not an item, or there is none', () => {
    expect(addItemBefore('Kit\n- [ ] tape', 0)).toEqual({ text: 'Kit\n- [ ] tape', index: -1 });
    expect(addItemBefore('- [ ] tape', 5)).toEqual({ text: '- [ ] tape', index: -1 });
    expect(addItemBefore(undefined, 0)).toEqual({ text: '', index: -1 });
  });
});

describe('Return in the middle, and a pasted list (2026-12-24)', () => {
  it('what is after the caret goes on an item of its own', () => {
    expect(splitItem('Kit\n- [x] haze and gels\n- [ ] tape', 1, 'haze', ' and gels')).toEqual({ text: 'Kit\n- [x] haze\n- [ ] and gels\n- [ ] tape', index: 2 });
  });
  it('each pasted line is an item, the marks it came with gone', () => {
    expect(pasteItems('- [ ] tape\n- [ ] end', 0, 'ta', '• haze\n\n- [x] gels\r\n3 clamps', 'pe')).toEqual({ text: '- [ ] tahaze\n- [ ] gels\n- [ ] 3 clampspe\n- [ ] end', index: 2 });
  });
  it('into Add an item: at the end', () => {
    expect(pasteItems('- [ ] tape', -1, '', 'haze\ngels')).toEqual({ text: '- [ ] tape\n- [ ] haze\n- [ ] gels', index: 2 });
  });
  it('one line, or nothing, is a plain paste', () => { for (const one of ['haze', 'haze\n\n', '', null]) expect(pasteItems('- [ ] a', 0, '', one)).toBe(null); });
});
