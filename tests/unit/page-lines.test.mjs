import { describe, expect, it } from 'vitest';
import { backLine, editorHtml, enterLines, lineHtml, lineOf, pasteLines, runsText, shownLength, tickLine, toolLines, withShortcut, wordsHtml } from '../../ui/logic/page-lines.mjs';

describe('lineOf: what kind of line, its mark, its words', () => {
  it('reads headings of each size', () => {
    expect(lineOf('# Shoot')).toEqual({ kind: 'h1', mark: '# ', words: 'Shoot' });
    expect(lineOf('## Light')).toEqual({ kind: 'h2', mark: '## ', words: 'Light' });
    expect(lineOf('###   Gear')).toEqual({ kind: 'h3', mark: '###   ', words: 'Gear' });
  });
  it('reads bullets, boxes and ticked boxes, indented too', () => {
    expect(lineOf('- fog')).toEqual({ kind: 'bullet', mark: '- ', words: 'fog' });
    expect(lineOf('* fog')).toEqual({ kind: 'bullet', mark: '* ', words: 'fog' });
    expect(lineOf('  - fog')).toEqual({ kind: 'bullet', mark: '  - ', words: 'fog' });
    expect(lineOf('- [ ] tape')).toEqual({ kind: 'todo', mark: '- [ ] ', words: 'tape' });
    expect(lineOf('- [x] tape')).toEqual({ kind: 'done', mark: '- [x] ', words: 'tape' });
    expect(lineOf('- [X] tape')).toEqual({ kind: 'done', mark: '- [X] ', words: 'tape' });
    expect(lineOf('- [ ]')).toEqual({ kind: 'todo', mark: '- [ ]', words: '' });
  });
  it('a plain line, an empty one, and marks that are not marks', () => {
    expect(lineOf('Just words')).toEqual({ kind: 'p', mark: '', words: 'Just words' });
    expect(lineOf('')).toEqual({ kind: 'p', mark: '', words: '' });
    expect(lineOf('#hashtag')).toEqual({ kind: 'p', mark: '', words: '#hashtag' });
    expect(lineOf('#### four')).toEqual({ kind: 'p', mark: '', words: '#### four' });
    expect(lineOf('**bold** start')).toEqual({ kind: 'p', mark: '', words: '**bold** start' });
    expect(lineOf('1. one')).toEqual({ kind: 'p', mark: '', words: '1. one' });
  });
  it('bad input is an empty plain line', () => {
    expect(lineOf(undefined)).toEqual({ kind: 'p', mark: '', words: '' });
    expect(lineOf(null)).toEqual({ kind: 'p', mark: '', words: '' });
  });
});

describe('wordsHtml: bold and italic as they look, everything escaped', () => {
  it('bold, italic and both', () => {
    expect(wordsHtml('a **b** c')).toBe('a <b>b</b> c');
    expect(wordsHtml('a *b* c')).toBe('a <i>b</i> c');
    expect(wordsHtml('a _b_ c')).toBe('a <i>b</i> c');
    expect(wordsHtml('***both***')).toBe('<b><i>both</i></b>');
  });
  it('leaves lone stars, inner underscores and links as written', () => {
    expect(wordsHtml('2 * 3 = 6')).toBe('2 * 3 = 6');
    expect(wordsHtml('snake_case_name')).toBe('snake_case_name');
    expect(wordsHtml('[site](https://a.co/x_y_z)')).toBe('[site](https://a.co/x_y_z)');
  });
  it('escapes anything that could run', () => {
    expect(wordsHtml('<img src=x onerror="go()">')).toBe('&lt;img src=x onerror=&quot;go()&quot;&gt;');
    expect(wordsHtml(undefined)).toBe('');
  });
});

describe('lineHtml and editorHtml', () => {
  it('one line keeps its kind and mark; an empty one holds a <br> to type on', () => {
    expect(lineHtml('## Light')).toBe('<div class="ln" data-kind="h2" data-mark="## ">Light</div>');
    expect(lineHtml('- [x] **tape**')).toBe('<div class="ln" data-kind="done" data-mark="- [x] "><b>tape</b></div>');
    expect(lineHtml('')).toBe('<div class="ln" data-kind="p" data-mark=""><br></div>');
    expect(lineHtml('  - in')).toBe('<div class="ln" data-kind="bullet" data-mark="  - " data-deep="">in</div>');
  });
  it('a whole page, one line each, Windows line ends too', () => {
    expect(editorHtml('# A\r\n- b')).toBe('<div class="ln" data-kind="h1" data-mark="# ">A</div><div class="ln" data-kind="bullet" data-mark="- ">b</div>');
    expect(editorHtml('')).toBe('<div class="ln" data-kind="p" data-mark=""><br></div>');
    expect(editorHtml(null)).toBe(editorHtml(''));
  });
});

describe('runsText: runs of words back to markdown', () => {
  it('plain, bold, italic and both', () => {
    expect(runsText([{ text: 'a ' }, { text: 'b', b: true }, { text: ' c' }])).toBe('a **b** c');
    expect(runsText([{ text: 'i', i: true }])).toBe('*i*');
    expect(runsText([{ text: 'x', b: true, i: true }])).toBe('***x***');
  });
  it('joins runs that look the same, and keeps spaces outside the stars', () => {
    expect(runsText([{ text: 'fo', b: true }, { text: 'g ', b: true }, { text: 'on' }])).toBe('**fog** on');
    expect(runsText([{ text: '  ', b: true }, { text: 'x' }])).toBe('  x');
    expect(runsText([{ text: ' lead', i: true }])).toBe(' *lead*');
  });
  it('skips empty runs and bad input', () => {
    expect(runsText([{ text: '' }, null, { text: 'ok' }])).toBe('ok');
    expect(runsText(undefined)).toBe('');
    expect(runsText('nope')).toBe('');
  });
  it('reads back what wordsHtml showed (round trip)', () => {
    expect(runsText([{ text: 'Line 0: like ' }, { text: 'moments', i: true }, { text: ' from ' }, { text: 'stories', b: true }])).toBe('Line 0: like *moments* from **stories**');
  });
});

describe('withShortcut', () => {
  it('[] and [ ] at the start make a box', () => {
    expect(withShortcut('[] milk')).toBe('- [ ] milk');
    expect(withShortcut('[ ] milk')).toBe('- [ ] milk');
    expect(withShortcut('  [] in')).toBe('  - [ ] in');
  });
  it('anything else stays', () => {
    expect(withShortcut('a [] b')).toBe('a [] b');
    expect(withShortcut('[x] done')).toBe('[x] done');
    expect(withShortcut(undefined)).toBe('');
  });
});

describe('enterLines: Return in a line', () => {
  it('a bullet carries on to the next line', () => {
    expect(enterLines('- fog', '')).toEqual({ lines: ['- fog', '- '], caret: [1, 0] });
    expect(enterLines('- fo', 'g')).toEqual({ lines: ['- fo', '- g'], caret: [1, 0] });
    expect(enterLines('  * in', '')).toEqual({ lines: ['  * in', '  * '], caret: [1, 0] });
  });
  it('a box carries on as an empty box, even under a ticked one', () => {
    expect(enterLines('- [ ] tape', '')).toEqual({ lines: ['- [ ] tape', '- [ ] '], caret: [1, 0] });
    expect(enterLines('- [x] tape', '')).toEqual({ lines: ['- [x] tape', '- [ ] '], caret: [1, 0] });
  });
  it('Return on an empty item leaves the list', () => {
    expect(enterLines('- ', '')).toEqual({ lines: [''], caret: [0, 0] });
    expect(enterLines('- [ ] ', ' ')).toEqual({ lines: [''], caret: [0, 0] });
  });
  it('before an item\'s first letter it moves down and he types on a new one where it was', () => {
    expect(enterLines('- [ ] ', 'tape')).toEqual({ lines: ['- [ ] ', '- [ ] tape'], caret: [0, 0] });
    expect(enterLines('- [x] ', 'tape')).toEqual({ lines: ['- [ ] ', '- [x] tape'], caret: [0, 0] });
  });
  it('a heading goes on as a plain line; before its first letter a plain line opens above', () => {
    expect(enterLines('## Light', '')).toEqual({ lines: ['## Light', ''], caret: [1, 0] });
    expect(enterLines('## Li', 'ght')).toEqual({ lines: ['## Li', 'ght'], caret: [1, 0] });
    expect(enterLines('## ', 'Light')).toEqual({ lines: ['', '## Light'], caret: [1, 0] });
  });
  it('a numbered line counts on, and an empty number ends it', () => {
    expect(enterLines('1. one', '')).toEqual({ lines: ['1. one', '2. '], caret: [1, 3] });
    expect(enterLines('  9) nine', 'x')).toEqual({ lines: ['  9) nine', '  10) x'], caret: [1, 6] });
    expect(enterLines('3. ', '')).toEqual({ lines: [''], caret: [0, 0] });
  });
  it('a plain line splits; Shift-Return always makes a plain line', () => {
    expect(enterLines('ab', 'cd')).toEqual({ lines: ['ab', 'cd'], caret: [1, 0] });
    expect(enterLines('- fog', '', true)).toEqual({ lines: ['- fog', ''], caret: [1, 0] });
    expect(enterLines(undefined, undefined)).toEqual({ lines: ['', ''], caret: [1, 0] });
  });
});

describe('backLine: Backspace before the first letter', () => {
  it('a marked line goes back to plain, keeping its words', () => {
    expect(backLine('## Light')).toBe('Light');
    expect(backLine('- [x] tape')).toBe('tape');
    expect(backLine('- ')).toBe('');
  });
  it('a plain line is an ordinary Backspace', () => {
    expect(backLine('words')).toBeNull();
    expect(backLine('')).toBeNull();
    expect(backLine(undefined)).toBeNull();
  });
});

describe('toolLines: Heading, Bullet, Checkbox on the picked lines', () => {
  it('turns a mark on, swaps another, and takes it off when all have it', () => {
    expect(toolLines('heading', ['tape'])).toEqual(['## tape']);
    expect(toolLines('heading', ['- [ ] tape'])).toEqual(['## tape']);
    expect(toolLines('bullet', ['a', '- b'])).toEqual(['- a', '- b']);
    expect(toolLines('bullet', ['- a', '- b'])).toEqual(['a', 'b']);
    expect(toolLines('checkbox', ['## tape'])).toEqual(['- [ ] tape']);
  });
  it('bad input', () => {
    expect(toolLines('heading', undefined)).toEqual(['## ']);
    expect(toolLines('nope', ['a', null])).toEqual(['a', '']);
  });
});

describe('tickLine', () => {
  it('ticks and unticks a box', () => {
    expect(tickLine('- [ ] tape')).toBe('- [x] tape');
    expect(tickLine('- [x] tape')).toBe('- [ ] tape');
    expect(tickLine('  * [X] in')).toBe('  * [ ] in');
  });
  it('leaves other lines and bad input alone', () => {
    expect(tickLine('- fog')).toBe('- fog');
    expect(tickLine('[ ] not a box')).toBe('[ ] not a box');
    expect(tickLine(undefined)).toBe('');
  });
});

describe('pasteLines', () => {
  it('one line goes in where the caret is', () => {
    expect(pasteLines('- fo', 'g and', ' haze')).toEqual({ lines: ['- fog and haze'], caret: [0, 7] });
  });
  it('several lines become lines of their own, with their marks', () => {
    expect(pasteLines('Intro: ', 'one\n- two\r\n## three', ' end')).toEqual({ lines: ['Intro: one', '- two', '## three end'], caret: [2, 5] });
  });
  it('the caret counts the letters shown, not the stars', () => {
    expect(pasteLines('**big** ', 'x', '')).toEqual({ lines: ['**big** x'], caret: [0, 5] });
  });
  it('bad input', () => {
    expect(pasteLines(undefined, undefined, undefined)).toEqual({ lines: [''], caret: [0, 0] });
  });
});

describe('shownLength', () => {
  it('counts the letters he sees', () => {
    expect(shownLength('a **b** *c*')).toBe(5);
    expect(shownLength('a & b < c')).toBe(9);
    expect(shownLength('')).toBe(0);
  });
});

describe('edges of the marks', () => {
  it('italic over several words, at the start and the end of a line', () => {
    expect(wordsHtml('*two soft words* then')).toBe('<i>two soft words</i> then');
    expect(wordsHtml('_at the start_ and _at the end_')).toBe('<i>at the start</i> and <i>at the end</i>');
    expect(wordsHtml('*a* b')).toBe('<i>a</i> b');
    expect(wordsHtml('* not * italic')).toBe('* not * italic');
  });
  it('marks with more spaces, only at the start of a line', () => {
    expect(lineOf('-  [ ]  wide')).toEqual({ kind: 'todo', mark: '-  [ ] ', words: ' wide' });
    expect(lineOf('-   fog')).toEqual({ kind: 'bullet', mark: '-   ', words: 'fog' });
    expect(lineOf('a - [ ] b').kind).toBe('p');
    expect(lineOf('a - b').kind).toBe('p');
  });
  it('numbers of two digits and with more spaces count on; a number mid-line does not', () => {
    expect(enterLines('10.  ten', '')).toEqual({ lines: ['10.  ten', '11. '], caret: [1, 4] });
    expect(enterLines('see 1. this', '')).toEqual({ lines: ['see 1. this', ''], caret: [1, 0] });
  });
  it('old Mac line ends split lines too', () => {
    expect(editorHtml('a\rb')).toBe(editorHtml('a\nb'));
    expect(pasteLines('', 'a\rb', '').lines).toEqual(['a', 'b']);
  });
  it('italic and bold runs, with spaces on both sides', () => {
    expect(runsText([{ text: ' x ', b: true, i: true }])).toBe(' ***x*** ');
    expect(runsText([{ text: 'a b', i: true }])).toBe('*a b*');
  });
});

it('a dot pasted from another app is a bullet, kept as he pasted it', () => {
  expect(lineOf('• fog')).toEqual({ kind: 'bullet', mark: '• ', words: 'fog' });
  expect(enterLines('• fog', '')).toEqual({ lines: ['• fog', '• '], caret: [1, 0] });
  expect(lineOf('•fog').kind).toBe('p');
});
