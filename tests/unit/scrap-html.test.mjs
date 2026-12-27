import './_clock.mjs';
import { describe, expect, it } from 'vitest';
import { aboutLines, actionsHtml, becameHtml, checklistHtml, headHtml, kindsHtml, moveHtml, scrapHtml, toolsHtml, topHtml, wordsHtml } from '../../ui/logic/scrap-html.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { dotColor, dotSvg, lookOfScrap } from '../../ui/logic/dots.mjs';
import { BECAME } from '../../ui/logic/became.mjs';
import { icon } from '../../ui/logic/icons.mjs';
const SHELF_MARK = '<svg class="shelf-mark" viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const mk = (n, extra = {}) => tidy({ id: `20261202-1400${String(n).padStart(2, '0')}-aaaa`, made: '2026-12-01T10:00:00.000Z', changed: '2026-12-02T14:59:30.000Z', shelf: 'Video', text: `Reel ${n}\nmore words`, ...extra });

describe('one scrap', () => {
  it('the head: back and its shelf', () => {
    expect(headHtml(mk(1))).toContain('<span>Video</span>'); // in the button that opens Move
    expect(headHtml(mk(1, { shelf: '' }))).toContain('<span>Ideas</span>');
    expect(headHtml(mk(1))).toContain('data-act="close" aria-label="Back to the wall"');
  });
  it('the small words beside the dot', () => {
    expect(aboutLines(mk(1, { kind: 'list', pinned: true, from: 'phone', text: 'a\n- [x] b\n- [ ] c' }))).toEqual(['A checklist, pinned', '1 of 2 done', 'From your phone', '1 December']);
    expect(aboutLines(mk(1, { kind: 'page', text: 'a b c', from: 'keep', movedOn: '2026-12-02T00:00:00.000Z' }))).toEqual(['A page, archived', '3 words', 'From Google Keep', '1 December']);
    expect(aboutLines(mk(1, { archived: '2026-12-06T12:00:00.000Z' }))[0]).toMatch(/, archived$/);
    expect(aboutLines(mk(1))[0]).not.toContain('archived');
    expect(aboutLines(mk(1, { kind: 'list', text: 'no items' }))).toEqual(['A checklist', 'From your Mac', '1 December']);
    expect(aboutLines(mk(1, { kind: 'points', text: 'Looks\n- red\n- blue' }))).toEqual(['Points', '2 points', 'From your Mac', '1 December']);
    expect(aboutLines(mk(1, { kind: 'points', text: 'Looks\n- red' }))[1]).toBe('1 point');
    expect(aboutLines(mk(1, { kind: 'points', text: 'no bullets' }))).toEqual(['Points', 'From your Mac', '1 December']);
    const top = topHtml(mk(1, { pinned: true }));
    // One quiet line (Starky, 2026-12-09: the top was "too distracting"): a small dot, then the words with dots between.
    expect(top).toContain('<b>A line, pinned</b><span> · From your Mac</span><span> · 1 December</span>');
    expect(top).toContain('width="22"');
    expect(top).not.toContain('width="96"');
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
    expect(wordsHtml(mk(1, { text: 'a <b>' }))).toContain('<page-words class="words page-words" id="words"');
    expect(wordsHtml(mk(1, { text: 'a <b>' }))).toContain('a &lt;b&gt;</div></page-words>');
    expect(wordsHtml(mk(1, { text: 'a' }))).not.toContain('scrap-title');
    const list = wordsHtml(mk(1, { kind: 'list', text: 'Kit\n- [ ] tape' }));
    expect(list).toContain('<h2 class="scrap-title">Kit</h2>');
    expect(list).toContain('<details class="edit"><summary>Edit it all as text</summary>');
    const page = mk(1, { kind: 'page', text: '\n# Manifesto\n\nOne **line**.' });
    // A page is always written as it looks (no read mode): heading and bold shown, the marks kept in the lines.
    expect(wordsHtml(page)).toContain('<div class="ln" data-kind="h1" data-mark="# ">Manifesto</div><div class="ln" data-kind="p" data-mark=""><br></div><div class="ln" data-kind="p" data-mark="">One <b>line</b>.</div>');
    expect(wordsHtml(page, { reading: true })).toBe(wordsHtml(page));
    expect(wordsHtml(page)).not.toContain('<textarea class="words"');
    expect(wordsHtml(mk(1, { kind: 'list', text: '' }))).toContain('Empty note');
  });
  it('what it became: this scrap, then a ring for each answer, the chosen ones full and bold', () => {
    const html = becameHtml(mk(1, { kind: 'list', shelf: 'Clients & calls', became: ['client job', 'zine'], becameNote: 'Job <42>' }), { open: true });
    expect(becameHtml(mk(1, { kind: 'list' }), { open: true })).toContain('<span>This checklist</span>');
    expect(html).toContain('<span class="tname">Idea</span>'); // marked: its path, what it started as first (handoff 20)
    expect(becameHtml(mk(1, { kind: 'points' }), { open: true })).toContain('<span>These points</span>');
    expect(html).toContain('data-became="client job" aria-pressed="true"');
    expect(html).toContain('data-became="shoot" aria-pressed="false"');
    expect(html).toContain('<span>Client job</span>');
    expect(html).toContain('<span>Full page</span>');
    expect(html).toContain('data-became="zine" aria-pressed="true"');
    expect(html).not.toContain('Job &lt;42&gt;'); // where it went shows under "Where it went", not in a box here
    expect(html.match(/class="stop"/g)).toHaveLength(8); // seven phases and his own
    expect(becameHtml(mk(1, { kind: 'page' }), { open: true })).toContain('<small>this page</small>'); // a page: its phase path (handoff 14)
    expect(becameHtml(mk(1), { open: true })).toContain('<span>This line</span>');
    expect(becameHtml(mk(1, { pinned: true }), { open: true })).not.toContain('class="hair"');
  });
  // One way to close (Starky, 2026-12-07): picking a phase only marks it; there is no "Where is it now?" box.
  // Folded to one small line until pressed (Starky, 2026-12-09), naming what is picked.
  // A clear button since 2026-12-16 (his ask): a plus, "Next phase", and no "Not yet" when nothing is picked.
  it('the next phase folded: a button naming the picks, nothing more with none, the path only when open', () => {
    const shut = becameHtml(mk(1));
    expect(shut).toBe(`<button type="button" class="b-second phase-line" data-act="phase" aria-expanded="false">${icon('add')}<span class="sh">Next phase</span>${SHELF_MARK}</button>`);
    expect(becameHtml(mk(1, { became: ['shoot'], archived: '2026-12-02T10:00:00.000Z' }))).toContain('<span class="phase-picked">Shoot</span>'); // an archived note names its pick
    const marked = becameHtml(mk(1, { became: ['shoot', 'client job'] })); // marked: the path instead (handoff 20)
    expect(marked).toContain('<span class="tname">Shoot</span>');
    expect(marked).toContain('<span class="tname">Client job</span>');
    expect(becameHtml(mk(1, { became: ['a <zine>'] }))).toContain('<span class="tname">A &lt;zine&gt;</span>');
    const open = becameHtml(mk(1), { open: true });
    expect(open.startsWith('<button type="button" class="b-second phase-line" data-act="phase" aria-expanded="true">')).toBe(true);
    expect(open).toContain('<div class="path">');
    expect(shut).not.toContain('class="path"');
  });
  it('the open path: this scrap\'s own dot first, then the phases and his own, nothing between them', () => {
    const one = mk(1, { kind: 'points', shelf: 'Writing', pinned: true });
    const open = becameHtml(one, { open: true });
    expect(open).toContain(`<div class="path"><span class="stop this"><span class="pad">${dotSvg({ ...lookOfScrap(one), pinned: false }, 20)}</span><span>These points</span></span><button type="button" class="stop" data-became="${BECAME[0].id}"`);
    expect(open.endsWith('<span>Full page</span></button></div>')).toBe(true);
    expect(open).toContain(`</span></button><button type="button" class="stop" data-became="${BECAME[1].id}"`);
    const marked = becameHtml({ ...one, became: ['a zine'] }, { open: true }); // marked: the path, then the choices with his own last
    expect(marked).toContain('</span></button><button type="button" class="stop" data-became="a zine" aria-pressed="true">');
    expect(marked.endsWith('<span>a zine</span></button></div>')).toBe(true);
    const two = becameHtml(mk(1, { became: ['a zine', 'a mural'] }), { open: true });
    expect(two).toContain('<span>a zine</span></button><button type="button" class="stop" data-became="a mural"');
  });
  it('the next phase: no box for where it is now', () => {
    expect(becameHtml(mk(1))).not.toContain('became-note');
    expect(becameHtml(mk(1, { became: ['shoot'] }))).not.toContain('became-note');
    expect(becameHtml(mk(1, { becameNote: 'reel.mov' }))).not.toContain('<form');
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
  it('the ring buttons: pin, grow or read, attach, move, archive or restore, bin twice (no Done)', () => {
    const row = actionsHtml(mk(1));
    const a = actionsHtml(mk(1), { open: 'more' }); // Page, Archive, Bin and Color sit behind More (2026-12-16)
    expect(row).toContain('data-act="pin" aria-label="Pin" data-on="false"');
    expect(actionsHtml(mk(1, { pinned: true }))).toContain('data-act="pin" aria-label="Unpin" data-on="true"');
    expect(a).toContain('data-act="grow" aria-label="Page"');
    expect(a).toContain('data-act="move" aria-label="Move" aria-expanded="false"'); // in More (handoff 23)
    expect(actionsHtml(mk(1), { open: 'move' })).not.toContain('data-act="move"'); // Move open: the row is back
    expect(a).not.toContain('data-act="moved"');
    expect(a).toContain('data-act="bin" aria-label="Bin" title="Bin">');
    expect(actionsHtml(mk(1, { pinned: true }))).toContain('aria-label="Unpin"');
    expect(actionsHtml(mk(1, { kind: 'page' }), { open: 'more' })).not.toContain('data-act="read"'); // no read mode
    expect(actionsHtml(mk(1, { kind: 'page' }), { open: 'more' })).not.toContain('data-act="grow"'); // already a page
    expect(actionsHtml(mk(1, { movedOn: '2026-12-01T00:00:00.000Z' }), { open: 'more' })).toContain('data-act="restore" aria-label="Restore"'); // checked off before
    expect(actionsHtml(mk(1, { movedOn: '2026-12-01T00:00:00.000Z' }), { open: 'more' })).not.toContain('data-act="back"');
    expect(a).toContain('data-act="archive" aria-label="Archive"');
    expect(a).not.toContain('data-act="restore"');
    const put = actionsHtml(mk(1, { archived: '2026-12-06T12:00:00.000Z' }), { open: 'more' });
    expect(put).toContain(`data-act="restore" aria-label="Restore" title="Restore">${icon('undo')}</button><span class="sh">Restore</span>`);
    expect(a).toContain(`data-act="archive" aria-label="Archive" title="Archive">${icon('archive')}</button><span class="sh">Archive</span>`);
    expect(put).not.toContain('data-act="archive"');
    expect(row).not.toContain('data-act="move"');
    expect(a.indexOf('data-act="archive"')).toBeLessThan(a.indexOf('data-act="bin"'));
    expect(actionsHtml(mk(1), { armed: true, open: 'more' })).toContain('aria-label="Sure?" data-armed="true"');
    expect(actionsHtml(mk(1), { growing: true, open: 'more' })).toContain('data-act="grow" aria-label="Page" title="Page">'); // Grow asks in a popup now
    expect(actionsHtml(mk(1), { growing: true, open: 'more' })).toContain('data-act="bin" aria-label="Bin" title="Bin">');
    expect(actionsHtml(mk(1, { kind: 'page' }), { growing: true })).toContain('data-act="pin"');
    expect(scrapHtml(mk(1), { open: 'move' })).toContain('data-act="move" aria-expanded="true"'); // Move open: the shelf name at the top says so
  });
  // His pick, 2026-12-16 ("Four buttons + More"): the row is Pin, Attach, Move, Share and More. Since 2026-12-21 More
  // keeps the row's shape: the rest of the buttons in the same row, its X where More was.
  it('the row is four buttons and More; More shows the rest in the same row with an X', () => {
    const row = actionsHtml(mk(1));
    expect([...row.matchAll(/data-act="(\w+)"/g)].map((m) => m[1])).toEqual(['pin', 'attach', 'project', 'share', 'more']);
    const more = actionsHtml(mk(1), { open: 'more' });
    expect(more.startsWith('<div class="acts more-row">')).toBe(true);
    expect(more).not.toContain('tint-panel');
    expect([...more.matchAll(/data-act="(\w+)"/g)].map((m) => m[1])).toEqual(['grow', 'move', 'archive', 'bin', 'color', 'more']); // Move: handoff 23
    expect(more).toContain('data-act="more" aria-label="Close" aria-expanded="true"');
    expect([...actionsHtml(mk(1, { kind: 'page', archived: '2026-12-06T12:00:00.000Z' }), { open: 'more' }).matchAll(/data-act="(\w+)"/g)].map((m) => m[1])).toEqual(['move', 'restore', 'bin', 'color', 'more']);
  });
  it('the whole sheet', () => {
    const s = scrapHtml(mk(1));
    expect(s).not.toContain('Kept as');
    expect(s).not.toContain('stkrs/scraps/');
    expect(s.indexOf('class="b-second phase-line"')).toBeLessThan(s.indexOf('<textarea'));
    expect(s.indexOf('scrap-top')).toBeLessThan(s.indexOf('class="b-second phase-line"'));
    expect(s).not.toContain('class="path"');
    expect(scrapHtml(mk(1), { open: 'phase' })).toContain('class="path"');
    expect(scrapHtml(mk(1, { became: ['post'] }), { askWhere: true })).not.toContain('id="became-note"');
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
  it('each row sits right after the last, done ones as full dots in the shelf color', () => {
    const list = checklistHtml(mk(1, { kind: 'list', text: 'T\n- [ ] a\n- [ ] b\n- [x] c\n- [x] d' }));
    expect(list).toContain('</li><li class=""><button type="button" class="tick" data-tick="2"');
    expect(list).toContain('</li><li class="done"><button type="button" class="tick" data-tick="4"');
    expect(list).toContain(`aria-label="Not done: c">${dotSvg({ color: dotColor('Video'), cut: 'full' }, 18)}</button>`);
    expect(list).toContain('</ul></details></div>');
    expect(list).toContain('<li class="more">');
  });
  it('a picked phase is a full dot, and nothing more is asked', () => {
    const html = becameHtml(mk(1, { became: ['shoot'] }), { open: true });
    expect(html).toContain(`data-became="shoot" aria-pressed="true"><span class="pad">${dotSvg({ color: dotColor('Video'), cut: 'full' }, 20)}</span>`);
    expect(html).not.toContain(icon('done', 18));
  });
});

describe('a page\'s slim line while typing on the phone (handoff 28)', () => {
  const page = (text) => tidy({ id: '20261221-090000-page', kind: 'page', made: '2026-12-21T09:00:00.000Z', shelf: 'Writing', text });
  it('a page carries its name and Done in its head (typing.css shows them while the keyboard is up)', () => {
    const html = headHtml(page('Made-up page name\nits writing\n\n## Log\n\n### 2026-12-21 10:00 (+00:00)\n\nan update'));
    expect(html).toContain('<span class="head-name">Made-up page name</span>');
    expect(html).toContain('<button type="button" class="b-second head-done" data-done-typing>Done</button>');
  });
  it('an empty page is named Empty page; its name is escaped', () => {
    expect(headHtml(page(''))).toContain('<span class="head-name">Empty page</span>');
    expect(headHtml(page('<b>made-up</b>'))).toContain('&lt;b&gt;made-up&lt;/b&gt;');
  });
  it('a note has neither', () => {
    const html = headHtml(tidy({ id: '20261221-090000-note', kind: 'note', made: '2026-12-21T09:00:00.000Z', text: 'a made-up note' }));
    expect(html).not.toContain('head-name');
    expect(html).not.toContain('data-done-typing');
  });
  it('every ring button has its name on hover', () => {
    expect(actionsHtml(tidy({ id: '20261221-090000-note', kind: 'page', made: '2026-12-21T09:00:00.000Z', text: 'x' }))).toContain('data-act="update" aria-label="Update" title="Update">');
  });
});

// Starky, 2026-12-21: the writing tools are icons, not words, on a page and in the composer.
describe('toolsHtml', () => {
  it('one icon button per tool, named for touch readers and on hover, no words shown', () => {
    const html = toolsHtml();
    expect(html).toContain('aria-controls="words"');
    for (const [id, name] of [['heading', 'Heading'], ['bullet', 'Bullet'], ['checkbox', 'Checkbox'], ['bold', 'Bold'], ['italic', 'Italic']]) {
      expect(html).toContain(`data-tool="${id}" aria-label="${name}" title="${name}">${icon(id, 20)}</button>`);
    }
    expect(html.replace(/<[^>]+>/g, '')).toBe('');
  });
  it('names the box it writes into (the composer body)', () => {
    expect(toolsHtml('capture-text')).toContain('aria-controls="capture-text"');
  });
  it('an empty name falls back to nothing odd: still a toolbar', () => {
    expect(toolsHtml('')).toContain('role="toolbar"');
  });
});

// Starky, 2026-12-27: "bullet point should be there for regular notes".
describe('Bullet on a regular note', () => {
  it('a note and points have Bullet alone; a page all five; a checklist none', () => {
    const tools = (kind) => (wordsHtml(mk(1, { kind, text: 'Kit\n- fog' })).match(/data-tool="[a-z]+"/g) ?? []);
    expect(tools('note')).toEqual(['data-tool="bullet"']);
    expect(tools('points')).toEqual(['data-tool="bullet"']);
    expect(tools('page')).toHaveLength(5);
    expect(wordsHtml(mk(1, { kind: 'list', text: 'Kit\n- [ ] fog' }))).not.toContain('data-tool');
  });
  it('a note shows a bullet as it looks, with every line it has', () => {
    const html = wordsHtml(mk(1, { text: 'Kit\n- fog\n## Log' }));
    expect(html).toContain('data-kind="bullet" data-mark="- ">fog</div>');
    expect(html).toContain('>Log</div>');
  });
});
