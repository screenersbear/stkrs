// THE WALL'S SHORT FORMS (handoff item 9A): Earlier rows, nearly finished checklists, the picked shelf's heading.
import './_clock.mjs';
import { describe, it, expect } from 'vitest';
import { shortDate, rowHtml, nearlyHtml, shelfHeadHtml } from '../../ui/logic/row-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const mk = (extra = {}) => tidy({ id: '20261119-100000-aaaa', made: '2026-11-19T10:00:00.000Z', changed: '2026-11-19T10:00:00.000Z', shelf: 'Shoots & looks', text: 'the models should be to help all of us', ...extra });

describe('shortDate', () => {
  it('"19 Nov", from the last change', () => {
    expect(shortDate(mk())).toBe('19 Nov');
    expect(shortDate(mk({ changed: '2026-12-02T10:00:00.000Z' }))).toBe('2 Dec');
  });
  it('a day in another year says which', () => {
    const old = mk({ made: '2025-01-12T10:00:00.000Z', changed: '2025-01-12T10:00:00.000Z' });
    expect(shortDate(old, Date.parse('2026-12-24T12:00:00Z'))).toBe('12 Jan 2025');
    expect(shortDate(old, Date.parse('2025-12-24T12:00:00Z'))).toBe('12 Jan');
  });
  it('no dates: nothing', () => {
    expect(shortDate({})).toBe('');
    expect(shortDate(undefined)).toBe('');
  });
});

describe('rowHtml', () => {
  it('washed in its shelf color: its kind dot, its first line as the button that opens it, the date', () => {
    const html = rowHtml(mk());
    expect(html.startsWith('<article class="card card-row" data-id="20261119-100000-aaaa" data-shelf="Shoots &amp; looks" style="--shelf: #FF8A3D; --shelf-wash: #FFF0E6"><svg class="dot"')).toBe(true);
    expect(html).toContain('<h3 class="row-title"><button type="button" class="card-open" data-open="20261119-100000-aaaa" aria-label="the models should be to help all of us. a line, Shoots &amp; looks, 19 Nov">the models should be to help all of us</button></h3>');
    expect(html).toContain('<span class="row-date">19 Nov</span></article>');
  });
  it('an empty note, no shelf, no date', () => {
    const html = rowHtml({ id: 'x', kind: 'note', text: '' });
    expect(html).toContain('>Empty note</button>');
    expect(html).toContain('data-shelf="Ideas"');
    expect(html).not.toContain('row-date');
  });
  it('words are escaped and search words marked', () => {
    expect(rowHtml(mk({ text: '<b>fog</b> lights' }))).toContain('&lt;b&gt;fog&lt;/b&gt; lights</button>');
    expect(rowHtml(mk({ text: 'fog lights' }), { query: 'fog' })).toContain('<mark>fog</mark> lights');
  });
});

describe('nearlyHtml', () => {
  const list = mk({ kind: 'list', text: 'the eye\n- [ ] a\n- [x] b' });
  it('its dot, its title, a thin bar as full as it is done, and what is left', () => {
    const html = nearlyHtml(list, { left: 3, share: 0.9 });
    expect(html).toContain('<article class="card card-nearly" data-id="20261119-100000-aaaa"');
    expect(html).toContain('aria-label="the eye. A checklist, Shoots &amp; looks, 3 to go">the eye</button>');
    expect(html).toContain('<span class="bar" aria-hidden="true"><span style="width: 90%"></span></span><span class="row-date">3 to go</span>');
  });
  it('odd numbers are kept in bounds', () => {
    expect(nearlyHtml(list, { left: -2, share: 4 })).toContain('width: 100%');
    expect(nearlyHtml(list, { left: -2, share: 4 })).toContain('>0 to go<');
    expect(nearlyHtml(list, undefined)).toContain('width: 0%');
  });
  it('no title: "Checklist"; search words marked', () => {
    expect(nearlyHtml({ id: 'x', kind: 'list', text: '' }, { left: 1, share: 0.9 })).toContain('>Checklist</button>');
    expect(nearlyHtml(list, { left: 1, share: 0.95 }, { query: 'eye' })).toContain('the <mark>eye</mark>');
  });
});

describe('shelfHeadHtml', () => {
  it('its dot, "Shelf · 10 loose", the name big, and All shelves with a ring X that clears it', () => {
    const html = shelfHeadHtml('Shoots & looks', 10);
    expect(html).toContain('fill="#FF8A3D"');
    expect(html).toContain('<span class="sh">Shelf · 10 loose</span><b>Shoots &amp; looks</b>');
    expect(html).toContain(`<button type="button" class="shelf-head-clear" data-filter=""><span class="sh">All shelves</span><span class="ring-btn" aria-hidden="true">${icon('close')}</span></button>`);
  });
  it('none loose: 0', () => {
    expect(shelfHeadHtml('Video', 0)).toContain('Shelf · 0 loose');
  });
  it('a bad count is 0; a shelf of his own is in its grey', () => {
    expect(shelfHeadHtml('Video', 'lots')).toContain('Shelf · 0 loose');
    expect(shelfHeadHtml('Video', -3)).toContain('Shelf · 0 loose');
    expect(shelfHeadHtml('Zines', 2)).toContain('fill="#6B7780"');
  });
});
