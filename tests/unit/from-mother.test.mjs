// A NOTE MOTHER WROTE (Dec 8, docs/MOTHER.md): when Starky asks her in her chat, Mother may add a new scrap to the
// folder, marked from: mother. It reads and writes back exactly as she wrote it, says "by Mother" on its card and
// "Written by Mother" when open, and an older note without from: is left as it was.
import { describe, expect, it } from 'vitest';
import { FROMS, readScrap, tidy, writeScrap } from '../../ui/logic/scrap-format.mjs';
import { cardHtml } from '../../ui/logic/card-html.mjs';
import { aboutLines } from '../../ui/logic/scrap-html.mjs';

const HERS = `---
id: 20261208-200000-abcd
made: 2026-12-08T20:00:00.000Z
changed: 2026-12-08T20:00:00.000Z
kind: points
title: Shoot concepts, the last three months
shelf:
sorted_by: mother
pinned: false
moved_on:
archived:
filed_note:
became:
became_note:
from: mother
place:
grew_from:
project:
files:
sticker:
color:
edge:
---
- Rain and red umbrellas. (STKRS, Ideas: rain, 6 Dec 2026)
- A diorama shoot. (OneNote: Diorama shoot, 7 Dec 2026)

Written by Mother on 8 Dec 2026, from STKRS, OneNote/Shakusky's Blackberry.
`;
const OLD = `---
id: 20261101-090000-wxyz
made: 2026-11-01T09:00:00.000Z
changed: 2026-11-01T09:00:00.000Z
kind: note
title:
shelf: Ideas
sorted_by: app
pinned: false
---
an old thought
`;

describe('a note Mother wrote', () => {
  it('is a known source, read as hers', () => {
    expect(FROMS).toContain('mother');
    expect(readScrap(HERS)).toMatchObject({ id: '20261208-200000-abcd', kind: 'points', from: 'mother', sortedBy: 'mother', shelf: '' });
  });
  it('writes back exactly as she wrote it', () => {
    expect(writeScrap(readScrap(HERS))).toBe(HERS);
  });
  it('an older note without from: keeps reading as from the Mac, its words unchanged', () => {
    const old = readScrap(OLD);
    expect(old.from).toBe('mac');
    expect(old.text).toBe('an old thought');
    expect(readScrap(writeScrap(old))).toEqual(old);
  });
  it('an unknown from is still read as the Mac', () => {
    expect(tidy({ id: '20261208-200000-abcd', from: 'someone' }).from).toBe('mac');
  });
  it('says "by Mother" on its card, and "Written by Mother" when open', () => {
    const card = cardHtml(readScrap(HERS), Date.parse('2026-12-08T21:00:00Z'));
    expect(card).toContain('<span>Ideas</span><span class="card-by">by Mother</span><button type="button" class="ring-btn card-pin"');
    expect(card).toContain('Shoot concepts, the last three months. points, Ideas, by Mother');
    expect(aboutLines(readScrap(HERS))).toContain('Written by Mother');
    const his = cardHtml(readScrap(OLD), Date.parse('2026-12-08T21:00:00Z'));
    expect(his).not.toContain('by Mother');
  });
});

describe('a note written on the PC', () => {
  it('reads and writes back as from the PC, and says so when open', () => {
    const pc = HERS.replace('from: mother', 'from: pc').replace('sorted_by: mother', 'sorted_by: app');
    const s = readScrap(pc);
    expect(FROMS).toContain('pc');
    expect(s.from).toBe('pc');
    expect(writeScrap(s)).toBe(pc);
    expect(aboutLines(s)).toContain('From your PC');
  });
});
