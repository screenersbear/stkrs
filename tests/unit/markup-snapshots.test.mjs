// The exact markup of every screen part, pinned. A change to any of it shows up here as a diff to look at and accept
// on purpose (npx vitest run -u), so no word, class or icon changes by accident. Made-up scraps only.
import './_clock.mjs';
import { describe, expect, it } from 'vitest';
import { wallHtml } from '../../ui/logic/wall-html.mjs';
import { ringsHtml, shelfRowsHtml } from '../../ui/logic/rings.mjs';
import { cardHtml } from '../../ui/logic/card-html.mjs';
import { routesHtml } from '../../ui/logic/routes-html.mjs';
import { scrapHtml } from '../../ui/logic/scrap-html.mjs';
import { macSettingsHtml, phoneSettingsHtml } from '../../ui/logic/settings-html.mjs';
import { ICON_IDS, icon } from '../../ui/logic/icons.mjs';
import { pageHtml } from '../../ui/logic/markdown.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const NOW = Date.parse('2026-12-02T15:00:00Z');
const mk = (n, extra = {}) => tidy({ id: `20261202-1400${String(n).padStart(2, '0')}-aaaa`, made: '2026-12-01T10:00:00.000Z',
  changed: '2026-12-02T14:00:00.000Z', shelf: 'Video', text: `Reel ${n}\nmore words`, ...extra });
const LIST = [
  mk(1, { pinned: true, from: 'phone' }),
  mk(2, { kind: 'list', shelf: 'Lists & errands', text: 'Gaffer tape\n- [ ] black\n- [x] white' }),
  mk(3, { kind: 'page', shelf: 'Writing', text: `# Manifesto\n${'word '.repeat(200)}`, became: ['newsletter'] }),
  mk(4, { shelf: 'Shoots & looks', became: ['shoot', 'zine'], movedOn: '2026-12-02T12:00:00.000Z', from: 'keep' }),
  mk(5, { shelf: 'Clients & calls', became: ['client job'] }),
  mk(6, { shelf: 'Zines', text: 'Short line', sticker: 'oval', color: 'lime', edge: 'both' }),
  mk(7, { kind: 'points', shelf: 'Ideas', text: 'Looks\n- fog\n- neon' }),
];

describe('pinned markup', () => {
  it('the rings, the shelf list, the cards and the wall', () => {
    expect(ringsHtml(LIST, { on: 'Video' })).toMatchSnapshot();
    expect(ringsHtml(LIST, { phone: true })).toMatchSnapshot();
    expect(shelfRowsHtml(LIST, { on: 'Zines' })).toMatchSnapshot();
    expect(LIST.map((s, i) => cardHtml(s, NOW, { no: i + 1, query: 'reel' }))).toMatchSnapshot();
    expect(wallHtml(LIST, { now: NOW, shelf: 'Video' })).toMatchSnapshot();
    expect(wallHtml(LIST, { now: NOW, paired: true })).toMatchSnapshot();
    expect(wallHtml(LIST, { now: NOW, paired: false, searching: true })).toMatchSnapshot();
  });
  it('routes', () => {
    expect(routesHtml(LIST, NOW)).toMatchSnapshot();
  });
  it('one scrap, plain and with move open', () => {
    for (const s of LIST) {
      expect(scrapHtml(s)).toMatchSnapshot();
      expect(scrapHtml(s, { open: 'move', reading: true, armed: true })).toMatchSnapshot();
      expect(scrapHtml(s, { open: 'kind' })).toMatchSnapshot();
    }
  });
  it('settings', () => {
    expect(macSettingsHtml({ scraps: LIST, folder: '/Users/x/Documents/STKRS', mother: true, line: 'Synced just now.' })).toMatchSnapshot();
    expect(macSettingsHtml({ scraps: [], folder: '/x', mother: false, line: '', pairLink: 'https://l', qr: '<svg></svg>', pairError: '' })).toMatchSnapshot();
    expect(phoneSettingsHtml({ scraps: LIST, paired: false, standalone: false, line: '' })).toMatchSnapshot();
    expect(phoneSettingsHtml({ scraps: LIST, paired: true, standalone: true, line: 'Synced.' })).toMatchSnapshot();
  });
  it('every line icon', () => {
    expect(Object.fromEntries(ICON_IDS.map((id) => [id, icon(id)]))).toMatchSnapshot();
  });
  it('a long page', () => {
    expect(pageHtml('# A\n## B\n### C\ntext **bold** _it_ [l](https://x.y)\n\n- [ ] a\n- [x] b\n- c\n\n1. one\n2. two\n\nend')).toMatchSnapshot();
  });
});
