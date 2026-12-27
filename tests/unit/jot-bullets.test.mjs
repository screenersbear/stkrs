// The green box's bullets (Starky, 2026-12-27): the ring, Return and Backspace, and how they are kept.
import { describe, it, expect } from 'vitest';
import { bulletBack, bulletReturn, bulletTool } from '../../ui/logic/jot-bullets.mjs';
import { bulletsFor, bulletsKept } from '../../ui/logic/jot.mjs';

const at = (value, start, end = start) => ({ value, start, end });

describe('bulletTool: the ring', () => {
  it('puts a dot before the caret\'s line alone', () => {
    expect(bulletTool('Kit\nfog', 5, 5)).toEqual(at('Kit\n• fog', 7));
    expect(bulletTool('', 0, 0)).toEqual(at('• ', 2));
  });
  it('covers every line picked, and takes the dots off when all have one', () => {
    const on = bulletTool('fog\ngels', 0, 8);
    expect(on.value).toBe('• fog\n• gels');
    expect(bulletTool(on.value, 0, on.value.length).value).toBe('fog\ngels');
  });
  it('leaves a checkbox on another line as it is', () => expect(bulletTool('- [ ] a\nfog', 9, 9).value).toBe('- [ ] a\n• fog'));
  it('nothing in, a bullet out', () => expect(bulletTool(undefined, 0, 0).value).toBe('• '));
});

describe('bulletReturn: Return in the box', () => {
  it('carries the dot on, at the end and in the middle of the words', () => {
    expect(bulletReturn('• fog', 5)).toEqual(at('• fog\n• ', 8));
    expect(bulletReturn('Kit\n• fog gels\nend', 9)).toEqual(at('Kit\n• fog\n•  gels\nend', 12));
  });
  it('ends the list on an empty bullet', () => expect(bulletReturn('• fog\n• ', 8)).toEqual(at('• fog\n', 6)));
  it('before the first letter: the bullet moves down, the caret stays on a new one', () => {
    expect(bulletReturn('• fog', 2)).toEqual(at('• \n• fog', 2));
  });
  it('letters picked go first', () => expect(bulletReturn('• fog gels', 5, 10)).toEqual(at('• fog\n• ', 8)));
  it('is an ordinary Return off a bullet, before its dot, or with nothing', () => {
    expect(bulletReturn('fog', 3)).toBeNull();
    expect(bulletReturn('• fog', 0)).toBeNull();
    expect(bulletReturn('• fog', 1)).toBeNull();
    expect(bulletReturn('• fog\nplain', 11)).toBeNull();
    expect(bulletReturn(undefined, 0)).toBeNull();
  });
});

describe('bulletBack: Backspace just after a dot', () => {
  it('takes the dot, keeps the words', () => {
    expect(bulletBack('Kit\n• fog\nend', 6)).toEqual(at('Kit\nfog\nend', 4));
    expect(bulletBack('• ', 2)).toEqual(at('', 0));
  });
  it('is an ordinary Backspace anywhere else', () => {
    expect(bulletBack('• fog', 3)).toBeNull();
    expect(bulletBack('• fog', 2, 5)).toBeNull();
    expect(bulletBack('fog', 0)).toBeNull();
    expect(bulletBack(null, 0)).toBeNull();
  });
});

describe('bulletsKept: how they are written in the file', () => {
  it('dots become dashes; other lines stay', () => expect(bulletsKept('Kit • one\n• fog\n  • gels\nend')).toBe('Kit • one\n- fog\n  - gels\nend'));
  it('a bullet with no words is left out', () => {
    expect(bulletsKept('• fog\n• ')).toBe('- fog\n');
    expect(bulletsKept('• fog\n•\nend')).toBe('- fog\n\nend');
  });
  it('a dot with no space is his own, and bad input is empty', () => {
    expect(bulletsKept('•fog')).toBe('•fog');
    expect(bulletsKept(undefined)).toBe('');
  });
});

describe('bulletsFor: the switch over the box changes', () => {
  it('a page gets the marks its tools write, a note its dots back', () => {
    expect(bulletsFor('Kit\n• fog', 'page')).toBe('Kit\n- fog');
    expect(bulletsFor('Kit\n- fog\n  - gels', 'note')).toBe('Kit\n• fog\n  • gels');
    expect(bulletsFor('• fog', 'update')).toBe('- fog');
  });
  it('a note leaves a checkbox alone', () => expect(bulletsFor('- [ ] tape\n- [x] fog', 'note')).toBe('- [ ] tape\n- [x] fog'));
  it('a checklist drops the dots', () => expect(bulletsFor('• fog\n  • gels\ntape', 'list')).toBe('fog\ngels\ntape'));
  it('bad input is empty', () => { for (const k of ['note', 'list', 'page']) expect(bulletsFor(null, k)).toBe(''); });
});
