// A note that grew a page wears a folded corner (Starky, 2026-12-07: "it's weird that it looks exactly the same"):
// no new card of its own, just the corner, and a press on the corner opens the page.
import { describe, expect, it } from 'vitest';
import { grownPages } from '../../ui/logic/grow.mjs';
import { cardHtml, grownMarkHtml } from '../../ui/logic/card-html.mjs';
import { wallHtml } from '../../ui/logic/wall-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const T = '2026-12-07T15:00:00.000Z';
const mk = (n, extra = {}) => tidy({ id: `20261207-15${String(n).padStart(4, '0')}-abcd`, made: T, changed: T, shelf: 'Ideas', text: `Made-up note ${n}`, ...extra });
const note = mk(1);
const page = mk(2, { kind: 'page', grewFrom: note.id, made: '2026-12-07T15:05:00.000Z' });

describe('grownPages', () => {
  it('maps each note to the page it grew', () => {
    expect(grownPages([note, page]).get(note.id)).toBe(page.id);
    expect(grownPages([note, page]).has(page.id)).toBe(false);
  });
  it('the newest page wins when a note grew twice; a moved-on or archived page still counts', () => {
    const later = mk(3, { kind: 'page', grewFrom: note.id, made: '2026-12-07T16:00:00.000Z' });
    expect(grownPages([note, later, page]).get(note.id)).toBe(later.id);
    expect(grownPages([note, page, later]).get(note.id)).toBe(later.id);
    expect(grownPages([note, { ...page, archived: T }]).get(note.id)).toBe(page.id);
  });
  it('nothing grown, nothing given, or a page whose note is gone', () => {
    expect(grownPages([note]).size).toBe(0);
    expect(grownPages([]).size).toBe(0);
    expect(grownPages(undefined).size).toBe(0);
    expect(grownPages([page]).get(note.id)).toBe(page.id); // the corner shows only where the note is drawn
  });
});

describe('the folded corner', () => {
  it('a button that opens the page, in the shelf colour', () => {
    const html = grownMarkHtml(note, page.id);
    expect(html).toContain('class="card-grown"');
    expect(html).toContain(`data-open="${page.id}"`);
    expect(html).toContain('aria-label="Open the page it grew into"');
    expect(html).toContain('fill="#57BDA2"');
  });
  it('none without a page', () => {
    expect(grownMarkHtml(note, '')).toBe('');
    expect(grownMarkHtml(note)).toBe('');
  });
  it('on the note\'s card only, never a card of its own', () => {
    expect(cardHtml(note, Date.parse(T), { grown: page.id })).toContain('card-grown');
    expect(cardHtml(note, Date.parse(T))).not.toContain('card-grown');
    expect(cardHtml(note, Date.parse(T), { grown: page.id })).toContain(' data-grown="true"');
  });
  it('the wall puts it on the note that grew, and not on the page', () => {
    const html = wallHtml([note, page], { now: Date.parse(T) });
    expect(html.match(/class="card-grown"/g)).toHaveLength(1);
    expect(html.match(/<article/g)).toHaveLength(2);
    expect(wallHtml([note], { now: Date.parse(T) })).not.toContain('card-grown');
  });
});
