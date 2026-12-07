import { describe, expect, it } from 'vitest';
import { aboutLines, actionsHtml, becameHtml, checklistHtml, headHtml, kindsHtml, moveHtml, scrapHtml, topHtml, wordsHtml } from '../../ui/logic/scrap-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { dotColor, dotSvg } from '../../ui/logic/dots.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const mk = (n, extra = {}) => tidy({ id: `20261202-1400${String(n).padStart(2, '0')}-aaaa`, made: '2026-12-01T10:00:00.000Z', changed: '2026-12-02T14:59:30.000Z', shelf: 'Video', text: `Reel ${n}\nmore words`, ...extra });

describe('one scrap', () => {
  it('the head: back and its shelf', () => {
    expect(headHtml(mk(1))).toContain('<span>Video</span>'); // in the button that opens Move
    expect(headHtml(mk(1, { shelf: '' }))).toContain('<span>Ideas</span>');
    expect(headHtml(mk(1))).toContain('data-act="close" aria-label="Back to the wall"');
  });
  it('the small words beside the big dot', () => {
    expect(aboutLines(mk(1, { kind: 'list', pinned: true, from: 'phone', text: 'a\n- [x] b\n- [ ] c' }))).toEqual(['A checklist, pinned', '1 of 2 done', 'From your phone', '1 December']);
    expect(aboutLines(mk(1, { kind: 'page', text: 'a b c', from: 'keep', movedOn: '2026-12-02T00:00:00.000Z' }))).toEqual(['A page, moved on', '3 words', 'From Google Keep', '1 December']);
    expect(aboutLines(mk(1, { archived: '2026-12-06T12:00:00.000Z' }))[0]).toMatch(/, archived$/);
    expect(aboutLines(mk(1))[0]).not.toContain('archived');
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
    expect(list.indexOf('ask &lt;tax&gt;')).toBeLessThan(list.indexOf('<li class="more">'));
    expect(list.indexOf('<li class="more">')).toBeLessThan(list.indexOf('>usage</textarea>'));
    expect(list).toContain('stroke="#A1062A" stroke-width="1.5"');
    expect(list).toContain('r="9" fill="#A1062A"');
    expect(checklistHtml(mk(1, { text: 'none' }))).toBe('');
  });
  it('each item\'s words are a field to type in, and the last row adds one more', () => {
    const list = checklistHtml(mk(1, { kind: 'list', text: 'T\n- [ ] ask <tax>\n- [ ] ' }));
    // A box that wraps onto more lines (Starky, 2026-12-07), so a long item never runs off the screen.
    expect(list).toContain('<textarea class="item-words" data-line="1" rows="1" aria-label="Item" enterkeyhint="next">ask &lt;tax&gt;</textarea>');
    expect(list).toContain('data-line="2" rows="1" aria-label="Item" enterkeyhint="next"></textarea>');
    expect(list).toContain('aria-label="Done: empty item"');
    expect(list).toContain('<li class="more">');
    expect(list).toContain('<textarea class="item-words" data-add rows="1" placeholder="Add an item" aria-label="Add an item" enterkeyhint="next"></textarea></li></ul>');
    expect(list.match(/<li/g)).toHaveLength(3);
  });
  it('done items fold into a closed group under the list, "N done", open only when he left it open', () => {
    const scrap = mk(1, { kind: 'list', text: 'T\n- [x] a\n- [ ] b\n- [x] c' });
    const list = checklistHtml(scrap);
    expect(list.startsWith('<div class="items"><ul class="checklist">')).toBe(true);
    expect(list).toContain('<details class="ticked"><summary>2 done</summary><ul class="checklist">');
    expect(list.indexOf('data-line="2"')).toBeLessThan(list.indexOf('<details'));
    expect(list.indexOf('data-line="1"')).toBeGreaterThan(list.indexOf('<details'));
    expect(list.indexOf('data-line="3"')).toBeGreaterThan(list.indexOf('data-line="1"'));
    expect(checklistHtml(scrap, { doneOpen: true })).toContain('<details class="ticked" open><summary>2 done</summary>');
    expect(wordsHtml(scrap, { doneOpen: true })).toContain('<details class="ticked" open>');
    expect(wordsHtml(scrap)).toContain('<details class="ticked">');
  });
  it('nothing done: no group; all done: only the add row above the group', () => {
    expect(checklistHtml(mk(1, { kind: 'list', text: 'T\n- [ ] a' }))).not.toContain('ticked');
    const all = checklistHtml(mk(1, { kind: 'list', text: 'T\n- [x] a' }));
    expect(all).toContain('<ul class="checklist"><li class="more">');
    expect(all).toContain('<summary>1 done</summary>');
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
  it('the next phase: its heading, and the where-it-lives box only once a phase is picked or a place is written', () => {
    expect(becameHtml(mk(1))).toContain('<h3 class="sh">Next phase for this idea</h3>');
    expect(becameHtml(mk(1))).not.toContain('became-note');
    expect(becameHtml(mk(1, { became: ['shoot'] }))).not.toContain('became-note');
    const asked = becameHtml(mk(1, { became: ['shoot'] }), { ask: true });
    expect(asked).toContain('placeholder="Where is it now? A link, a file or a date"');
    expect(asked).toContain('value=""');
    expect(becameHtml(mk(1, { becameNote: 'reel.mov' }))).toContain('value="reel.mov"');
    expect(becameHtml(mk(1), { ask: false })).not.toContain('<form');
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
    expect(a).toContain('data-act="pin" aria-label="Pin" data-on="false"');
    expect(actionsHtml(mk(1, { pinned: true }))).toContain('data-act="pin" aria-label="Unpin" data-on="true"');
    expect(a).toContain('data-act="grow" aria-label="Grow"');
    expect(a).toContain('data-act="move" aria-label="Move" aria-expanded="false"');
    expect(a).toContain('data-act="moved" aria-label="Done"');
    expect(a).toContain('data-act="bin" aria-label="Bin">');
    expect(actionsHtml(mk(1, { pinned: true }))).toContain('aria-label="Unpin"');
    expect(actionsHtml(mk(1, { kind: 'page' }))).toContain('data-act="read" aria-label="Read"');
    expect(actionsHtml(mk(1, { kind: 'page' }), { reading: true })).toContain('data-act="read" aria-label="Write"');
    expect(actionsHtml(mk(1, { movedOn: '2026-12-01T00:00:00.000Z' }))).toContain('data-act="back" aria-label="Back"');
    expect(a).toContain('data-act="archive" aria-label="Archive"');
    expect(a).not.toContain('data-act="restore"');
    const put = actionsHtml(mk(1, { archived: '2026-12-06T12:00:00.000Z' }));
    expect(put).toContain(`data-act="restore" aria-label="Restore">${icon('undo')}</button><span class="sh">Restore</span>`);
    expect(a).toContain(`data-act="archive" aria-label="Archive">${icon('archive')}</button><span class="sh">Archive</span>`);
    expect(put).not.toContain('data-act="archive"');
    expect(a.indexOf('data-act="moved"')).toBeLessThan(a.indexOf('data-act="archive"'));
    expect(a.indexOf('data-act="archive"')).toBeLessThan(a.indexOf('data-act="bin"'));
    expect(actionsHtml(mk(1), { armed: true })).toContain('aria-label="Sure?" data-armed="true"');
    expect(actionsHtml(mk(1), { growing: true })).toContain('data-act="grow" aria-label="Grow">'); // Grow asks in a popup now
    expect(actionsHtml(mk(1), { growing: true })).toContain('data-act="bin" aria-label="Bin">');
    expect(actionsHtml(mk(1, { kind: 'page' }), { growing: true })).toContain('data-act="read" aria-label="Read"');
    expect(actionsHtml(mk(1), { open: 'move' })).toContain('aria-expanded="true"');
  });
  it('the whole sheet', () => {
    const s = scrapHtml(mk(1));
    expect(s).not.toContain('Kept as');
    expect(s).not.toContain('stkrs/scraps/');
    expect(s.indexOf('Next phase for this idea')).toBeLessThan(s.indexOf('<textarea'));
    expect(s.indexOf('scrap-top')).toBeLessThan(s.indexOf('Next phase for this idea'));
    expect(scrapHtml(mk(1, { became: ['post'] }), { askWhere: true })).toContain('id="became-note"');
    expect(s).not.toContain('id="became-note"');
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


describe('the folded done items and the next phase, exactly', () => {
  it('each row sits right after the last, done ones as full dots in the shelf colour', () => {
    const list = checklistHtml(mk(1, { kind: 'list', text: 'T\n- [ ] a\n- [ ] b\n- [x] c\n- [x] d' }));
    expect(list).toContain('</li><li class=""><button type="button" class="tick" data-tick="2"');
    expect(list).toContain('</li><li class="done"><button type="button" class="tick" data-tick="4"');
    expect(list).toContain(`aria-label="Not done: c">${dotSvg({ color: dotColor('Video'), cut: 'full' }, 18)}</button>`);
    expect(list).toContain('</ul></details></div>');
    expect(list).toContain('<li class="more">');
  });
  it('a picked phase is a full dot; the where box keeps with the done ring', () => {
    const html = becameHtml(mk(1, { became: ['shoot'] }), { ask: true });
    expect(html).toContain(`data-became="shoot" aria-pressed="true"><span class="pad">${dotSvg({ color: dotColor('Video'), cut: 'full' }, 20)}</span>`);
    expect(html).toContain(`aria-label="Keep where it lives">${icon('done', 18)}</button></form>`);
  });
});
