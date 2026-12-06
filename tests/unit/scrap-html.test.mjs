import { describe, expect, it } from 'vitest';
import { aboutLines, actionsHtml, becameHtml, checklistHtml, headHtml, kindsHtml, moveHtml, scrapHtml, topHtml, wordsHtml } from '../../ui/logic/scrap-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const mk = (n, extra = {}) => tidy({ id: `20261202-1400${String(n).padStart(2, '0')}-aaaa`, made: '2026-12-01T10:00:00.000Z', changed: '2026-12-02T14:59:30.000Z', shelf: 'Video', text: `Reel ${n}\nmore words`, ...extra });

describe('one scrap', () => {
  it('the head: back and its shelf', () => {
    expect(headHtml(mk(1))).toContain('<span class="sh">Video</span>');
    expect(headHtml(mk(1, { shelf: '' }))).toContain('<span class="sh">Ideas</span>');
    expect(headHtml(mk(1))).toContain('data-act="close" aria-label="Back to the wall"');
  });
  it('the small words beside the big dot', () => {
    expect(aboutLines(mk(1, { kind: 'list', pinned: true, from: 'phone', text: 'a\n- [x] b\n- [ ] c' }))).toEqual(['A checklist, pinned', '1 of 2 done', 'From your phone', '1 December']);
    expect(aboutLines(mk(1, { kind: 'page', text: 'a b c', from: 'keep', movedOn: '2026-12-02T00:00:00.000Z' }))).toEqual(['A page, moved on', '3 words', 'From Google Keep', '1 December']);
    expect(aboutLines(mk(1, { kind: 'list', text: 'no items' }))).toEqual(['A checklist', 'From your Mac', '1 December']);
    expect(aboutLines(mk(1, { kind: 'points', text: 'Looks\n- red\n- blue' }))).toEqual(['Points', '2 points', 'From your Mac', '1 December']);
    expect(aboutLines(mk(1, { kind: 'points', text: 'Looks\n- red' }))[1]).toBe('1 point');
    expect(aboutLines(mk(1, { kind: 'points', text: 'no bullets' }))).toEqual(['Points', 'From your Mac', '1 December']);
    const top = topHtml(mk(1, { pinned: true }));
    expect(top).toContain('<b>A line, pinned</b><span>From your Mac</span><span class="dim">1 December</span>');
    expect(top).toContain('width="96"');
    expect(top).toContain('<button type="button" class="big-dot" data-act="kind" aria-expanded="false" aria-label="Change what kind of note it is: now a line">');
    expect(topHtml(mk(1, { kind: 'points' }), { open: true })).toContain('aria-expanded="true" aria-label="Change what kind of note it is: now points"');
  });
  it('the four kinds, each with its dot, the one it is now pressed', () => {
    const kinds = kindsHtml(mk(1, { kind: 'points', shelf: 'Writing' }));
    expect(kinds).toContain('<h3 class="sh">What kind of note</h3>');
    expect(kinds.match(/data-kind=/g)).toHaveLength(4);
    expect(kinds).toContain('data-kind="points" aria-pressed="true"');
    expect(kinds).toContain('data-kind="list" aria-pressed="false"');
    expect(kinds).toContain('<span>A line</span>');
    expect(kinds).toContain('<span>Points</span>');
    expect(kinds).toContain('<span>A checklist</span>');
    expect(kinds).toContain('<span>A page</span>');
    expect(kinds.indexOf('A line')).toBeLessThan(kinds.indexOf('Points'));
    expect(kinds).toContain('fill="#13803F"');
    expect(kindsHtml(mk(1, { kind: 'page' }))).toContain('data-kind="page" aria-pressed="true"');
  });
  it('a list\'s items are dots: a ring to do, a full dot done', () => {
    const list = checklistHtml(mk(1, { kind: 'list', shelf: 'Clients & calls', text: 'T\n- [ ] ask <tax>\n- [x] usage' }));
    expect(list).toContain('data-tick="1" aria-pressed="false" aria-label="Done: ask &lt;tax&gt;"');
    expect(list).toContain('data-tick="2" aria-pressed="true" aria-label="Not done: usage"');
    expect(list).toContain('<li class="done">');
    expect(list).toContain('stroke="#A1062A" stroke-width="1.5"');
    expect(list).toContain('r="9" fill="#A1062A"');
    expect(checklistHtml(mk(1, { text: 'none' }))).toBe('');
  });
  it('done items fold away under "N done", closed unless he left it open', () => {
    const scrap = mk(1, { kind: 'list', text: 'T\n- [x] a\n- [ ] b\n- [x] c' });
    const list = checklistHtml(scrap);
    expect(list.startsWith('<div class="checklist"><ul><li class=""><button type="button" class="tick" data-tick="2"')).toBe(true);
    expect(list).toContain('<details class="done-items"><summary>2 done</summary><ul><li class="done">');
    expect(list.indexOf('data-tick="1"')).toBeGreaterThan(list.indexOf('<li class="more">'));
    expect(list.indexOf('data-tick="3"')).toBeGreaterThan(list.indexOf('data-tick="1"'));
    expect(checklistHtml(scrap, { doneOpen: true })).toContain('<details class="done-items" open><summary>2 done</summary>');
    expect(checklistHtml(mk(1, { kind: 'list', text: 'T\n- [ ] a' }))).not.toContain('done-items');
    expect(wordsHtml(scrap, { doneOpen: true })).toContain('<details class="done-items" open>');
    expect(wordsHtml(scrap)).toContain('<details class="done-items">');
  });
  it('each item\'s words are a field to type in, and the last row adds one more', () => {
    const list = checklistHtml(mk(1, { kind: 'list', text: 'T\n- [ ] ask <tax>\n- [ ] ' }));
    expect(list).toContain('<input class="item-words" data-line="1" value="ask &lt;tax&gt;" aria-label="Item" enterkeyhint="next">');
    expect(list).toContain('data-line="2" value=""');
    expect(list).toContain('aria-label="Done: empty item"');
    expect(list).toContain('<li class="more">');
    expect(list).toContain('<input class="item-words" data-add placeholder="Add an item" aria-label="Add an item" enterkeyhint="next"></li></ul></div>');
    expect(list.match(/<li/g)).toHaveLength(3);
  });
  it('the words: a box for a line, the items and a box for a list, a page to read or write', () => {
    expect(wordsHtml(mk(1, { text: 'a <b>' }))).toContain('<textarea class="words" id="words"');
    expect(wordsHtml(mk(1, { text: 'a <b>' }))).toContain('a &lt;b&gt;</textarea>');
    expect(wordsHtml(mk(1, { text: 'a' }))).not.toContain('scrap-title');
    const list = wordsHtml(mk(1, { kind: 'list', text: 'Kit\n- [ ] tape' }));
    expect(list).toContain('<h2 class="scrap-title">Kit</h2>');
    expect(list).toContain('<details class="edit"><summary>Edit it all as text</summary>');
    const page = mk(1, { kind: 'page', text: '\n# Manifesto\n\nOne **line**.' });
    expect(wordsHtml(page, { reading: true })).toBe('<h2 class="scrap-title">Manifesto</h2><div class="page-read"><p>One <strong>line</strong>.</p></div>');
    expect(wordsHtml(mk(1, { kind: 'page', text: 'Only a title' }), { reading: true })).toContain('Nothing written under the title yet.');
    expect(wordsHtml(page, { reading: false })).toContain('<textarea');
    expect(wordsHtml(mk(1, { kind: 'list', text: '' }))).toContain('Empty scrap');
  });
  it('what it became: this scrap, then a ring for each answer, the chosen ones full and bold', () => {
    const html = becameHtml(mk(1, { kind: 'list', shelf: 'Clients & calls', became: ['client job', 'zine'], becameNote: 'Job <42>' }));
    expect(html).toContain('<span>This checklist</span>');
    expect(becameHtml(mk(1, { kind: 'points' }))).toContain('<span>These points</span>');
    expect(html).toContain('data-became="client job" aria-pressed="true"');
    expect(html).toContain('data-became="shoot" aria-pressed="false"');
    expect(html).toContain('<span>Client job</span>');
    expect(html).toContain('<span>Full page</span>');
    expect(html).toContain('data-became="zine" aria-pressed="true"');
    expect(html).toContain('value="Job &lt;42&gt;"');
    expect(html.match(/class="stop"/g)).toHaveLength(8);
    expect(becameHtml(mk(1, { kind: 'page' }))).toContain('<span>This page</span>');
    expect(becameHtml(mk(1))).toContain('<span>This line</span>');
    expect(becameHtml(mk(1, { pinned: true }))).not.toContain('class="hair"');
  });
  it('move: the shelves as dots, his own shelf included, and the rules can take it back', () => {
    const own = moveHtml(mk(1, { shelf: 'Zines', sortedBy: 'you' }));
    expect(own).toContain('data-shelf="Zines" aria-pressed="true"');
    expect(own).toContain('data-shelf="Video" aria-pressed="false"');
    expect(own).toContain('Let STKRS sort it again');
    expect(own).toContain('You put it here.');
    const app = moveHtml(mk(1, { text: 'Reel edit' }));
    expect(app).not.toContain('Let STKRS sort it again');
    expect(app).not.toContain('Zines');
    expect(moveHtml(mk(1, { shelf: '' }))).toContain('data-shelf="Ideas" aria-pressed="true"');
  });
  it('the ring buttons: pin, grow or read, move, done or back, bin twice', () => {
    const a = actionsHtml(mk(1));
    expect(a).toContain('data-act="pin" aria-label="Pin"');
    expect(a).toContain('data-act="grow" aria-label="Grow"');
    expect(a).toContain('data-act="move" aria-label="Move" aria-expanded="false"');
    expect(a).toContain('data-act="moved" aria-label="Done"');
    expect(a).toContain('data-act="bin" aria-label="Bin">');
    expect(actionsHtml(mk(1, { pinned: true }))).toContain('aria-label="Unpin"');
    expect(actionsHtml(mk(1, { kind: 'page' }))).toContain('data-act="read" aria-label="Read"');
    expect(actionsHtml(mk(1, { kind: 'page' }), { reading: true })).toContain('data-act="read" aria-label="Write"');
    expect(actionsHtml(mk(1, { movedOn: '2026-12-01T00:00:00.000Z' }))).toContain('data-act="back" aria-label="Back"');
    expect(actionsHtml(mk(1), { armed: true })).toContain('aria-label="Sure?" data-armed="true"');
    expect(actionsHtml(mk(1), { growing: true })).toContain('data-act="grow" aria-label="Sure?" data-armed="true"');
    expect(actionsHtml(mk(1), { growing: true })).toContain('data-act="bin" aria-label="Bin">');
    expect(actionsHtml(mk(1, { kind: 'page' }), { growing: true })).toContain('data-act="read" aria-label="Read"');
    expect(actionsHtml(mk(1), { open: 'move' })).toContain('aria-expanded="true"');
  });
  it('the whole sheet', () => {
    const s = scrapHtml(mk(1));
    expect(s).toContain('Kept as stkrs/scraps/20261202-140001-aaaa.md');
    expect(s).not.toContain('move-panel');
    expect(scrapHtml(mk(1), { open: 'move' })).toContain('move-panel');
    expect(s).not.toContain('kind-panel');
    const kinds = scrapHtml(mk(1), { open: 'kind' });
    expect(kinds).toContain('kind-panel');
    expect(kinds).toContain('aria-expanded="true"');
    expect(kinds.indexOf('kind-panel')).toBeLessThan(kinds.indexOf('<textarea'));
    expect(s.indexOf('sheet-body')).toBeLessThan(s.indexOf('class="acts"'));
  });
});

