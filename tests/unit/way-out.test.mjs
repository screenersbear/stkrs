// EVERY ASK HAS A WAY OUT (handoff 25; Starky, 2026-12-21: "i had to esc. out of there with no cancel button"). Each
// panel, sheet and popup's HTML carries a named button that closes it and changes nothing. Made-up notes only.
import { describe, expect, it } from 'vitest';
import { becameHtml, kindsHtml, moveHtml, scrapHtml, tintHtml } from '../../ui/logic/scrap-html.mjs';
import { macSettingsHtml, phoneSettingsHtml } from '../../ui/logic/settings-html.mjs';
import { askHtml } from '../../ui/logic/ask-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const note = tidy({ id: '20261210-090000-note', made: '2026-12-10T09:00:00.000Z', shelf: 'Ideas', text: 'A made-up line' });
const page = tidy({ ...note, kind: 'page' });
const WAY = /<button type="button" class="b-second"[^>]*>(Cancel|Close|Not now)<\/button>/;

describe('a named way out', () => {
  it('Move: Cancel, which closes Move again', () => {
    expect(moveHtml(note)).toContain('<p class="way-out"><button type="button" class="b-second" data-act="move">Cancel</button></p>');
  });
  it('the four kinds: Cancel, which closes them', () => {
    expect(kindsHtml(note)).toContain('<p class="way-out"><button type="button" class="b-second" data-act="kind">Cancel</button></p>');
  });
  it('Color: a named Close, not an X alone', () => {
    expect(tintHtml(note)).toContain('<button type="button" class="b-second" data-act="color">Close</button>');
    expect(tintHtml(note)).not.toContain('aria-label="Close the colors"');
  });
  it('Options, on the Mac and the phone: Close at the foot', () => {
    expect(macSettingsHtml({ scraps: [] })).toMatch(WAY);
    expect(phoneSettingsHtml({ scraps: [] })).toMatch(WAY);
  });
  it('every popup, even one with only picks', () => {
    expect(askHtml({ title: 'x', picks: [{ id: 'a', label: 'A' }], yes: '' })).toMatch(WAY);
    expect(askHtml({ title: 'x' })).toMatch(WAY);
  });
  it('the phase ask, open in the note', () => {
    expect(scrapHtml(note, { ask: 'shoot', scraps: [] })).toContain('data-phase-cancel>Cancel</button>');
    expect(scrapHtml(page, { ask: 'shoot', scraps: [] })).toContain('data-phase-cancel>Cancel</button>');
  });
});

describe('a page is never offered A full page (handoff 25)', () => {
  it('a page\'s choices leave it out; a sticker\'s keep it', () => {
    expect(becameHtml(page, { open: true, scraps: [page] })).not.toContain('data-became="page"');
    expect(becameHtml(page, { open: true, scraps: [page] })).toContain('data-became="shoot"');
    expect(becameHtml(note, { open: true })).toContain('data-became="page"');
  });
});
