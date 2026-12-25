import { describe, expect, it } from 'vitest';
import { groupsOf, keyHtml, shelfListHtml, wallHtml, whenWords, wordCount } from '../../ui/logic/wall-html.mjs';
import { END_R, END_X, GAP, MAP_W, ROW, endsOf, routeMap, routeSvg, routesHtml } from '../../ui/logic/routes-html.mjs';
import { archiveHtml, macSettingsHtml, phoneSettingsHtml, stepHtml } from '../../ui/logic/settings-html.mjs';
import { BUTTONS, ICONS, messageFor, pressOnBar, wordsFor } from '../../ui/logic/window-words.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const NOW = Date.parse('2026-12-02T15:00:00Z');
const mk = (n, extra = {}) => tidy({ id: `20261202-1400${String(n).padStart(2, '0')}-aaaa`, made: '2026-12-01T10:00:00.000Z', changed: '2026-12-02T14:59:30.000Z', shelf: 'Video', text: `Reel ${n}\nmore words`, ...extra });

describe('whenWords', () => {
  it('reads like a person', () => {
    expect(whenWords('2026-12-02T14:59:30Z', NOW)).toBe('Just now');
    expect(whenWords('2026-12-02T14:50:00Z', NOW)).toBe('10 min ago');
    expect(whenWords('2026-12-02T10:00:00Z', NOW)).toBe('5 h ago');
    expect(whenWords('2026-12-01T10:00:00Z', NOW)).toBe('Yesterday');
    expect(whenWords('2026-11-20T10:00:00Z', NOW)).toBe('Nov 20');
    expect(whenWords('nope', NOW)).toBe('');
    expect(whenWords('2030-01-01T00:00:00Z', NOW)).toBe('Just now');
    expect(whenWords(new Date().toISOString())).toBe('Just now');
  });
});

describe('the wall', () => {
  // A note's card (its dot, title, contents and foot) is tested in card-html.test.mjs.
  it('counts words the way he would', () => {
    expect(wordCount("It's a still, from a film-that doesn't exist.")).toBe(8);
    expect(wordCount('')).toBe(0);
    expect(wordCount(undefined)).toBe(0);
    expect(wordCount('— ** 3 rolls')).toBe(2);
  });
  it('groups by shelf in his order, pinned first inside its shelf, Ideas last, moved-on left out', () => {
    const g = groupsOf([mk(1, { shelf: 'Ideas' }), mk(2, { shelf: 'Zines' }), mk(3), mk(4, { pinned: true, changed: '2026-11-01T00:00:00.000Z' }),
      mk(5, { shelf: 'Clients & calls' }), mk(6, { movedOn: '2026-12-01T00:00:00.000Z' }), mk(7, { shelf: '' })]);
    expect(g.map((x) => x.shelf)).toEqual(['Clients & calls', 'Video', 'Zines', 'Ideas']);
    expect(g[1].scraps.map((x) => x.id.slice(13, 15))).toEqual(['04', '03']);
    expect(g[3].scraps).toHaveLength(2);
    expect(groupsOf(undefined)).toEqual([]);
  });
  it('the key and the shelf list', () => {
    const key = keyHtml();
    expect(key.match(/<span>/g)).toHaveLength(5);
    expect(key).toContain('a line</span>');
    expect(key).toContain('points</span>');
    expect(key).toContain('a checklist</span>');
    expect(key.indexOf('a line')).toBeLessThan(key.indexOf('points'));
    expect(key.indexOf('points')).toBeLessThan(key.indexOf('a checklist'));
    expect(key).toContain('pinned</span>');
    expect(keyHtml(12)).toContain('width="12"');
    const all = shelfListHtml([mk(1), mk(2, { shelf: 'Zines' })]);
    expect(all).toContain('<span>Apps</span><span class="m">none loose</span>');
    expect(all).toContain('<span>Video</span><span class="m">1 loose</span>');
    expect(all.indexOf('Ideas')).toBeLessThan(all.indexOf('Zines'));
    expect(all).toContain('width="20"');
    expect(all).toContain('class="ring"');
    expect(shelfListHtml([], { s: 16 })).toContain('width="16"');
    expect(shelfListHtml(undefined).match(/<li>/g)).toHaveLength(7);
  });
  it('the cards: pinned first, then the most recently changed (handoff 9A: no more dragging), the key at the foot', () => {
    const wall = wallHtml([mk(1, { made: '2026-12-01T11:00:00.000Z' }), mk(2, { shelf: 'Writing', changed: '2026-12-02T14:59:00.000Z' }), mk(3, { pinned: true }), mk(4, { movedOn: '2026-12-01T00:00:00.000Z' })], { now: NOW });
    expect(wall).toContain('<section class="card-group" aria-label="Loose"><h3 class="sh rule">Loose · last 2 weeks</h3><div class="cards" data-group="loose">');
    expect(wall).not.toContain('aria-label="Pinned"'); // pinned ones lead Loose, no heading of their own
    expect(wall.indexOf('Reel 3')).toBeLessThan(wall.indexOf('Reel 1'));
    expect(wall.indexOf('Reel 1')).toBeLessThan(wall.indexOf('Reel 2')); // changed at 14:59:30, Reel 2 at 14:59
    const placed = wallHtml([mk(1, { made: '2026-12-01T11:00:00.000Z' }), mk(2, { place: Date.parse('2026-12-01T12:00:00.000Z') })], { now: NOW });
    expect(placed.indexOf('Reel 1')).toBeLessThan(placed.indexOf('Reel 2')); // an old dragged place no longer counts
    expect(wall).not.toContain('Reel 4');
    expect(wall.match(/<article class="card"/g)).toHaveLength(3);
    expect(wall).not.toContain('<h3 class="sh">Video</h3>');
    expect(wall).toContain('class="key"');
    expect(wall).not.toContain('paired-note');
    expect(wallHtml([], { trouble: 'Pair <again>.' })).toContain('<p class="paired-note" role="status">Pair &lt;again&gt;. <button type="button" class="b-second" data-pair>Open Options</button></p>');
    expect(wallHtml([], { trouble: 'x', paired: false })).toContain('Only on this device for now.');
    expect(wall.indexOf('class="project-row"')).toBeLessThan(wall.indexOf('Loose · last 2 weeks'));
  });
  it('older than two weeks: one-line rows under Earlier, never big; pinned ones stay in Loose; an edit brings one back up', () => {
    const old = '2026-11-10T10:00:00.000Z';
    const wall = wallHtml([mk(1), mk(2, { made: old, changed: old, shelf: 'Writing' }), mk(3, { made: old, changed: old, pinned: true })], { now: NOW });
    expect(wall).toContain('<section class="card-group earlier" aria-label="Earlier"><h3 class="sh rule">Earlier · 1</h3><div class="rows">');
    expect(wall).toContain('<article class="card card-row" data-id="20261202-140002-aaaa"');
    expect(wall.indexOf('Reel 3')).toBeLessThan(wall.indexOf('Earlier'));
    expect(wall.indexOf('Earlier')).toBeLessThan(wall.indexOf('Reel 2'));
    const edited = wallHtml([mk(2, { made: old, changed: '2026-12-02T14:00:00.000Z' })], { now: NOW });
    expect(edited).not.toContain('Earlier');
    expect(wallHtml([mk(2, { made: old, changed: old })], { now: NOW })).not.toContain('Loose · last 2 weeks');
  });
  it('a checklist nearly done is one line; one not nearly done is a whole card', () => {
    const items = (done, todo) => ['Kit', ...Array(done).fill('- [x] a'), ...Array(todo).fill('- [ ] b')].join('\n');
    expect(wallHtml([mk(1, { kind: 'list', text: items(9, 1) })], { now: NOW })).toContain('class="card card-nearly"');
    expect(wallHtml([mk(1, { kind: 'list', text: items(5, 5) })], { now: NOW })).not.toContain('card-nearly');
  });
  it('a search keeps whole cards: pinned ones under Pinned, a matching project as its folder', () => {
    const project = tidy({ id: '20261202-150000-proj', kind: 'project', title: 'Reel zine', made: '2026-12-01T10:00:00.000Z' });
    const found = wallHtml([mk(1, { pinned: true }), mk(2), project], { now: NOW, searching: true, query: 'reel' });
    expect(found).toContain('<section class="card-group" aria-label="Pinned"><h3 class="sh rule">Pinned</h3>');
    expect(found).toContain('class="card folder"');
    expect(found).not.toContain('project-row');
    expect(found).not.toContain('Earlier');
    expect(wallHtml([mk(1, { pinned: true })], { now: NOW, searching: true, query: 'reel' })).not.toContain('aria-label="Loose"');
  });
  it('a shelf picked: its heading with the count and All shelves; no Projects row, no Loose heading', () => {
    const wall = wallHtml([mk(1), mk(2, { shelf: 'Writing' })], { now: NOW, shelf: 'Video' });
    expect(wall).toContain('<span class="sh">Shelf · 1 loose</span><b>Video</b>');
    expect(wall).toContain('data-filter=""><span class="sh">All shelves</span>');
    expect(wall).not.toContain('project-row');
    expect(wall).not.toContain('Loose · last 2 weeks');
  });
  it('the halftone at the foot in the colors in use, running numbers and search marks from every scrap', () => {
    const every = [mk(1, { made: '2026-11-30T10:00:00.000Z', shelf: 'Ideas', text: 'Fog lights' }), mk(2, { text: 'Reel fog' }), mk(3, { shelf: 'Writing', movedOn: '2026-12-01T00:00:00.000Z' })];
    const wall = wallHtml([every[1]], { now: NOW, searching: true, query: 'fog', every });
    expect(wall).toContain('<mark>fog</mark>');
    expect(wall).toContain('No. 002 · 1 Dec');
    expect(wall).toContain('<div class="halftone" aria-hidden="true" style="background:linear-gradient(to top,#57BDA2,#6B3FD9)"></div>');
    expect(wall.indexOf('class="key"')).toBeLessThan(wall.indexOf('class="halftone"'));
    expect(wallHtml([mk(1)], { now: NOW })).toContain('No. 001 · 1 Dec');
    expect(wallHtml([mk(1)], { now: NOW })).not.toContain('<mark>');
    expect(wallHtml([], { now: NOW })).not.toContain('halftone');
  });
  it('one shelf only, with no line about it (its ring, pressed again, shows them all)', () => {
    const scraps = [mk(1), mk(2, { shelf: 'Writing' }), mk(3, { shelf: '' })];
    const video = wallHtml(scraps, { now: NOW, shelf: 'Video' });
    expect(video).not.toContain('wall-note');
    expect(video).not.toContain('Show every shelf');
    expect(video.match(/<article/g)).toHaveLength(1);
    expect(wallHtml(scraps, { shelf: 'Ideas' })).toContain('Reel 3');
    expect(wallHtml(scraps, { shelf: 'Apps' })).toContain('Nothing loose on this shelf.');
    expect(wallHtml(scraps)).not.toContain('Show every shelf');
  });
  it('the archive: archived notes are off the wall, and the archive shows only them, with a way back', () => {
    const at = '2026-12-06T12:00:00.000Z';
    const scraps = [mk(1), mk(2, { archived: at }), mk(3, { archived: at, shelf: 'Writing' }), mk(4, { archived: at, movedOn: at })];
    const wall = wallHtml(scraps, { now: NOW });
    expect(wall.match(/<article/g)).toHaveLength(1);
    expect(wall).toContain('Reel 1');
    expect(wall).not.toContain('The archive');
    const put = wallHtml(scraps, { now: NOW, archive: true });
    expect(put.match(/<article/g)).toHaveLength(3);
    expect(put).not.toContain('Reel 1<');
    expect(put).toContain('<p class="wall-note">The archive: off the wall, kept in your files. <button type="button" class="b-second" data-filter="">Back to the wall</button></p>');
    expect(put).toContain('aria-label="Archived"');
    expect(put).not.toContain('aria-label="Loose"');
    expect(wallHtml(scraps, { now: NOW, archive: true, shelf: 'Writing' }).match(/<article/g)).toHaveLength(1);
    expect(wallHtml([mk(1)], { archive: true })).toContain('Nothing in the archive yet. Open a note and press Archive to put it here.');
    expect(wallHtml([mk(2, { archived: at })], { searching: true, archive: true })).toContain('1 note matches');
    expect(groupsOf([mk(1), mk(2, { archived: at })]).flatMap((g) => g.scraps)).toHaveLength(1);
  });
  it('the pairing note and the empty states', () => {
    expect(wallHtml([mk(1)], { paired: false })).toContain('data-pair');
    expect(wallHtml([], { paired: false })).toContain('data-pair');
    expect(wallHtml([mk(1)], { searching: true })).toContain('1 note matches what you typed.');
    expect(wallHtml([mk(1), mk(2)], { searching: true })).toContain('2 notes match what you typed.');
    expect(wallHtml([])).toContain('Nothing loose. Type a thought above');
    expect(wallHtml(undefined)).toContain('Nothing loose.');
    expect(wallHtml([], { searching: true })).toContain('Nothing matches that.');
    expect(wallHtml([], { searching: true, shelf: 'Video' })).toContain('Nothing matches that.');
  });
});

describe('routes', () => {
  const moved = (n, extra) => mk(n, { movedOn: `2026-11-${String(10 + n).padStart(2, '0')}T10:00:00.000Z`, ...extra });
  it('nothing archived yet', () => {
    expect(routesHtml([mk(1)])).toContain('Nothing archived yet.');
    expect(routesHtml(undefined)).toContain('Nothing archived yet.');
    expect(routeMap([])).toEqual({ height: 0, rows: [], ends: [] });
    expect(routeSvg(routeMap([]))).toBe('');
  });
  it('where a scrap went: everything it became, or done', () => {
    expect(endsOf(mk(1, { became: ['video', 'post'] }))).toEqual(['video', 'post']);
    expect(endsOf(mk(1))).toEqual(['done']);
    expect(endsOf({})).toEqual(['done']);
  });
  it('the map: shelves down the left in his order, ends down the right in the became order, done last', () => {
    const m = routeMap([moved(1, { shelf: 'Writing', became: ['newsletter'] }), moved(2, { shelf: 'Clients & calls', became: ['client job'] }),
      moved(3, { shelf: 'Clients & calls' }), moved(4, { shelf: 'Zines', became: ['zine'], kind: 'list' }), moved(5, { shelf: 'Clients & calls', became: ['shoot'] }), mk(6)]);
    expect(m.rows.map((r) => r.shelf)).toEqual(['Clients & calls', 'Writing', 'Zines']);
    expect(m.rows.map((r) => r.y)).toEqual([40, 40 + ROW, 40 + 2 * ROW]);
    expect(m.ends.map((e) => [e.end, e.label, e.count])).toEqual([['shoot', 'Shoot', 1], ['newsletter', 'Newsletter', 1], ['client job', 'Client job', 1], ['zine', 'Zine', 1], ['done', 'Archived', 1]]);
    expect(m.height).toBe(40 + 4 * ROW + 40);
    expect(m.rows[0].dots.map((d) => d.x)).toEqual([11, 31, 51]);
    expect(m.rows[2].dots[0]).toMatchObject({ cut: 'half' });
    expect(m.rows[2].ends).toEqual(['zine']);
  });
  it('shelves and ends he named sort by name after the known ones; a scrap with no shelf goes with the ideas', () => {
    const m = routeMap([moved(1, { shelf: 'Zines', became: ['zine'] }), moved(2, { shelf: 'Apples', became: ['mural'] }), moved(3, { shelf: '' }),
      moved(4, { shelf: 'Video', became: ['zine'] }), moved(5, { shelf: 'Video', became: ['app change'] })]);
    expect(m.rows.map((r) => r.shelf)).toEqual(['Video', 'Ideas', 'Apples', 'Zines']);
    expect(m.ends.map((e) => e.end)).toEqual(['app change', 'mural', 'zine', 'done']);
    expect(m.rows[0].ends).toEqual(['zine', 'app change']);
  });
  it('more than eleven on one shelf: the rest are counted in words', () => {
    const many = Array.from({ length: 14 }, (_, i) => moved(i + 1, { shelf: 'Video' }));
    const m = routeMap(many);
    expect(m.rows[0].dots).toHaveLength(11);
    expect(m.rows[0].more).toBe(3);
    expect(routeSvg(m)).toContain('VIDEO +3</text>');
  });
  it('the latest eleven are the ones drawn, and the rest still have their line (2026-12-24)', () => {
    const m = routeMap(Array.from({ length: 14 }, (_, i) => moved(i + 1, { shelf: 'Video', became: [i ? 'post' : 'zine'] })));
    expect(m.rows[0].dots.map((d) => d.id)).toEqual(Array.from({ length: 11 }, (_, i) => mk(i + 4).id));
    expect(m.rows[0].ends).toEqual(['zine', 'post']);
    expect(routeSvg(m).match(/<line /g)).toHaveLength(2);
  });
  it('a note that became two things counts in both, and its row says both', () => {
    const both = moved(1, { shelf: 'Video', became: ['video', 'post'] });
    expect(routeMap([both]).ends.map((e) => [e.end, e.count])).toEqual([['video', 1], ['post', 1]]);
    expect(routesHtml([both])).toContain('<span class="m">video, post</span>');
  });
  it('the svg: one line per shelf and ring, from the end of its dots, the count in the ring, the name over it', () => {
    const svg = routeSvg(routeMap([moved(1, { shelf: 'Writing', became: ['newsletter'] }), moved(2, { shelf: 'Video', became: ['newsletter'] }), moved(3, { shelf: 'Video', became: ['newsletter'] })]));
    expect(svg).toContain(`viewBox="0 0 ${MAP_W} 150"`);
    expect(svg).toContain(`<line x1="${11 + 20 + 11 + GAP}" y1="40" x2="${END_X}" y2="40"/>`);
    expect(svg).toContain(`<line x1="${11 + 11 + GAP}" y1="110" x2="${END_X}" y2="40"/>`);
    expect(svg.match(/<line /g)).toHaveLength(2);
    expect(svg).toContain(`<circle class="end" cx="${END_X}" cy="40" r="${END_R}"/>`);
    expect(svg).toContain(`<text class="count" x="${END_X}" y="44">3</text>`);
    expect(svg).toContain(`<text class="end-name" x="${END_X}" y="${40 - END_R - 8}">Newsletter</text>`);
    expect(svg).toContain('>WRITING</text>');
  });
  it('hundreds moved on into one ring: still one line per shelf', () => {
    const shelves = ['Clients & calls', 'Shoots & looks', 'Video', 'Writing', 'Apps', 'Lists & errands', 'Ideas'];
    const lots = Array.from({ length: 657 }, (_, i) => moved((i % 19) + 1, { shelf: shelves[i % 7] }));
    const svg = routeSvg(routeMap(lots));
    expect(svg.match(/<line /g)).toHaveLength(7);
    expect(svg).toContain('"/><line x1=');
    expect(svg).toContain('fill="#A1062A"/></g><g class="fd"');
    expect(svg).toContain('+83</text><text class="shelf-name" x="0" y="90">');
    expect(svg).toContain('>657</text>');
  });
  // One way to close (Starky, 2026-12-07): archived notes show by what they became, beside the ones checked off before.
  it('archived notes are on the map and in the latest, by when they were put away', () => {
    const html = routesHtml([moved(1, { text: 'Checked off' }), mk(2, { text: 'Archived <late>', archived: '2026-11-30T10:00:00.000Z', became: ['post'] }), mk(3)]);
    expect(html).toContain('<b>2 archived</b> since 11 November');
    expect(html.indexOf('Archived &lt;late&gt;')).toBeLessThan(html.indexOf('Checked off'));
    expect(routeMap([mk(2, { archived: '2026-11-30T10:00:00.000Z', became: ['post'] })]).ends.map((e) => e.end)).toEqual(['post']);
  });
  it('a shelf that went two ways: two lines from the same point', () => {
    const svg = routeSvg(routeMap([moved(1, { shelf: 'Video', became: ['post'] }), moved(2, { shelf: 'Video' })]));
    expect(svg.match(new RegExp(`<line x1="${31 + 11 + GAP}" y1="40"`, 'g'))).toHaveLength(2);
    expect(svg).toContain('</text><circle class="end"');
  });
  it('the sum and the latest, newest first', () => {
    const html = routesHtml([moved(1, { text: 'Old one', became: ['video'] }), moved(5, { text: 'New <one>' }), mk(3)]);
    expect(html).toContain('<b>2 archived</b> since 11 November');
    expect(html.indexOf('New &lt;one&gt;')).toBeLessThan(html.indexOf('Old one'));
    expect(html).toContain('<span class="m">video</span>');
    expect(html).toContain('<span class="m">archived</span>');
    expect(html).toContain('aria-label="Old one, video"');
    const lots = routesHtml(Array.from({ length: 10 }, (_, i) => moved(i + 1)));
    expect(lots.match(/route-row/g)).toHaveLength(8);
    expect(routesHtml([moved(1, { text: '' })])).toContain('Empty note');
  });
});

describe('options', () => {
  it('two dots joined by a line when in step', () => {
    expect(stepHtml('In step <now>', true)).toContain('<span class="join"></span>');
    expect(stepHtml('In step <now>', true)).toContain('In step &lt;now&gt;');
    expect(stepHtml('x', false)).toContain('<span class="join off"></span>');
    expect(stepHtml('x', false)).toContain('r="9.5" fill="none"');
  });
  it('the Mac: shelves, make a key, paste it, then the code', () => {
    const first = macSettingsHtml({ scraps: [mk(1)], folder: '/x', mother: false, line: '' });
    expect(first).toContain('Make a phone key on GitHub');
    expect(first).toContain('not on this Mac yet');
    expect(first).toContain('<span>Video</span><span class="m">1 loose</span>');
    expect(first).toContain('Your phone sends its notes to your private repo; this Mac');
    expect(first).toContain('How to read a dot');
    expect(first).toContain('data-act="how">How STKRS works</button>');
    expect(phoneSettingsHtml({ scraps: [], paired: false })).toContain('data-act="how"');
    expect(first).toContain('<h3 class="sh">Archive</h3>');
    expect(phoneSettingsHtml({ scraps: [], paired: false })).toContain('data-act="archive">Open the archive</button>');
    expect(first).not.toContain('keep-files'); // Keep was brought in once and taken out (2026-12-06)
    expect(phoneSettingsHtml({ scraps: [], paired: true })).not.toContain('Google Keep');
    expect(macSettingsHtml({ scraps: [], folder: '/x', pairError: 'Nope <x>' })).toContain('Nope &lt;x&gt;');
    const pc = macSettingsHtml({ scraps: [], folder: '/x', machine: 'pc' });
    for (const said of ['Show the folder in File Explorer', 'Mother is not on this PC yet.', 'this PC picks them up', 'never kept on this PC.']) expect(pc).toContain(said);
    expect(pc).not.toContain('this Mac');
    expect(macSettingsHtml({ scraps: [], folder: '/x' })).toContain('Show the folder in Finder');
    const code = macSettingsHtml({ scraps: [], folder: '/a<b', mother: true, line: 'Syncing.', pairLink: 'https://l', qr: '<svg id="q"></svg>' });
    expect(code).toContain('<svg id="q">');
    expect(code).toContain('Connected');
    expect(code).toContain('Syncing.');
    expect(code).toContain('<code>/a&lt;b</code>');
    expect(code).not.toContain('Make a phone key');
  });
  it('the phone: pair, or sync now', () => {
    expect(phoneSettingsHtml({ scraps: [], paired: false })).toContain('Paste the link from your Mac');
    expect(phoneSettingsHtml({ scraps: [], paired: false })).toContain('Not paired yet');
    const paired = phoneSettingsHtml({ scraps: [], paired: true, line: 'Synced.', standalone: true });
    expect(paired).toContain('Sync now');
    expect(paired).toContain('Synced.');
    expect(phoneSettingsHtml({ scraps: [], paired: true, line: '', standalone: true })).toContain('In step with your Mac');
    expect(phoneSettingsHtml({ scraps: [], paired: true, line: '', standalone: true })).not.toContain('Add to Home Screen');
    expect(phoneSettingsHtml({ scraps: [], paired: false, standalone: false })).toContain('Add to Home Screen');
  });
});

describe('icons and the window bar', () => {
  it('the four buttons', () => {
    expect(BUTTONS).toEqual(['close', 'hide', 'compact', 'full']);
    expect(Object.keys(ICONS)).toEqual(BUTTONS);
    expect(wordsFor('close')).toBe('Close (STKRS stays in the menu bar)');
    expect(wordsFor('hide')).toBe('Hide');
    expect(wordsFor('compact')).toBe('Small window');
    expect(wordsFor('compact', { small: true })).toBe('Back to the full window');
    expect(wordsFor('full')).toBe('Full screen');
    expect(wordsFor('full', { full: true })).toBe('Leave full screen');
    expect(wordsFor('full', undefined)).toBe('Full screen');
    expect(messageFor('compact')).toEqual({ compact: true });
    expect(messageFor('compact', true)).toEqual({ compact: false });
    expect(messageFor('close')).toEqual({ window: 'close' });
    expect(pressOnBar({ y: 10, clicks: 1, onControl: false })).toEqual({ drag: true });
    expect(pressOnBar({ y: 10, clicks: 2, onControl: false })).toEqual({ window: 'zoom' });
    expect(pressOnBar({ y: 10, clicks: 1, onControl: true })).toBe(null);
    expect(pressOnBar({ y: 60, clicks: 1, onControl: false })).toBe(null);
    expect(pressOnBar({ y: 60, clicks: 1, onControl: false, barHeight: 70 })).toEqual({ drag: true });
  });
});

describe('archiveHtml: the archive in Options', () => {
  const at = '2026-12-06T12:00:00.000Z';
  it('says how many notes are put away', () => {
    expect(archiveHtml([{ archived: at }, { archived: at }, { archived: '' }])).toContain('<p class="dim">2 notes in the archive, kept in your files.</p>');
    expect(archiveHtml([{ archived: at }])).toContain('1 note in the archive');
  });
  it('none yet says what Archive does', () => {
    expect(archiveHtml([{ archived: '' }])).toContain('Nothing archived yet. Archive takes a note off the wall and keeps it.');
    expect(archiveHtml([])).toContain('Nothing archived yet.');
  });
  it('always has the way in, even with nothing or bad input', () => {
    for (const list of [[], undefined, null]) expect(archiveHtml(list)).toBe('<h3 class="sh">Archive</h3><p class="dim">Nothing archived yet. Archive takes a note off the wall and keeps it.</p><button type="button" class="b-second" data-act="archive">Open the archive</button>');
  });
});
