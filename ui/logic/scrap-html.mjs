// ONE SCRAP, OPEN (Dots): a small dot with a few small words beside it on one line (a press on the dot opens the four kinds),
// "Next phase for this idea" as a hairline path of rings, the title, the words (a checklist's items are dots: a thin
// ring to do, a full dot done), and a row of ring buttons along the bottom: Pin, Grow (Read on a page), Move, Done, Bin. Pure strings; ui/pages/scrap.js wires the presses.
import { projectMoveHtml } from './project-html.mjs';
import { escapeHtml as esc } from './markdown.mjs';
import { NOTE_TOOLS, TOOLS } from './write-tools.mjs';
import { editorHtml } from './page-lines.mjs';
import { itemsOf, pointsOf, shownTitle, splitItems, tally } from './words.mjs';
import { ALL_SHELVES, placedBy } from './sort.mjs';
import { BECAME, isClosed, labelOf, shortLabel } from './became.mjs';
import { icon } from './icons.mjs';
import { dotColor, dotSvg, KINDS_SHOWN, lookOfScrap, ringSvg, TINTS } from './dots.mjs';
import { wordCount } from './wall-html.mjs';
import { noteFilesHtml } from './attachments.mjs';
import { captionFieldHtml } from './captions.mjs';
import { wordsOfPage } from './page-log.mjs';
import { logHtml, PAGE_BAR, pageTabsHtml } from './log-html.mjs';
import { stageMoveHtml } from './stage-html.mjs';
import { phaseAskHtml, phaseLogHtml, phaseOffHtml, stageOfferHtml, threadLogHtml, trailHtml } from './thread-html.mjs';
import { startedAs } from './thread.mjs';
import { homeOf } from './stages.mjs';
import { staysPage } from './change-kind.mjs';
import { takenHtml } from './take.mjs';
import { nameOf } from './projects.mjs';
import { becameProjectHtml } from './notebook.mjs';
import { dayWords } from './day.mjs';

const countOf = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const KIND = { note: 'A line', points: 'Points', list: 'A checklist', page: 'A page' };
const THIS = { note: 'This line', points: 'These points', list: 'This checklist', page: 'This page' };
const FROM = { phone: 'From your phone', mac: 'From your Mac', pc: 'From your PC', keep: 'From Google Keep', mother: 'Written by Mother' };
const short = (label) => label.replace(/^(A|An) /, '').replace(/^./, (c) => c.toUpperCase());

// The small words beside the dot.
export function aboutLines(scrap, now = Date.now()) {
  const points = pointsOf(scrap.text).length;
  const words = scrap.kind === 'page' ? countOf(wordCount(wordsOfPage(scrap.text)), 'word')
    : scrap.kind === 'list' && tally(scrap.text) ? `${tally(scrap.text)} done`
      : scrap.kind === 'points' && points ? `${points} ${points === 1 ? 'point' : 'points'}` : '';
  // A page a note turned into still says what it began as (handoff 21): "A page · started as a line · 70 words".
  const began = startedAs(scrap) ? `started as ${startedAs(scrap)}` : '';
  return [`${KIND[scrap.kind]}${scrap.pinned ? ', pinned' : ''}${isClosed(scrap) ? ', archived' : ''}`, began, words, FROM[scrap.from], dayWords(scrap.made, { month: 'long', now })].filter(Boolean);
}

// The shelf's name at the top is a button: it opens Move, the shelves to put it on (Starky, 2026-12-07: "an ability
// to change the shelf a sticker is on if it got mislabeled"). open: true while they show.
// project: the name of the project it is in, as a small caption over the shelf (handoff 9B), or ''.
export function headHtml(scrap, { open = false, project = '' } = {}) {
  const shelf = scrap.shelf || 'Ideas';
  const shelfBtn = `<button type="button" class="sh shelf-btn" data-act="move" aria-expanded="${open}" aria-label="Shelf: ${esc(shelf)}. Change the shelf">${dotSvg({ color: dotColor(shelf), cut: 'full' }, 10)}<span>${esc(shelf)}</span>${SHELF_MARK}</button>`;
  const middle = project ? `<span class="head-where"><span class="head-project">${esc(project)}</span>${shelfBtn}</span>` : shelfBtn;
  // A page on the phone, while he types (handoff 28): only back, its name and Done stay up there (shown by typing.css; scrap.css hides them otherwise).
  const typing = scrap.kind === 'page' ? `<span class="head-name">${esc(shownTitle({ ...scrap, text: wordsOfPage(scrap.text) }) || 'Empty page')}</span><button type="button" class="b-second head-done" data-done-typing>Done</button>` : '';
  return `<div class="sheet-head"><button type="button" class="ring-btn" data-act="close" aria-label="Back to the wall">${icon('back')}</button>
    ${middle}${typing}<span class="ring-space"></span></div>`;
}
// A small hairline chevron after the shelf's name, so it reads as something to press.
const SHELF_MARK = '<svg class="shelf-mark" viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// One quiet line over the writing (Starky, 2026-12-09: "the stuff at the top is too distracting ... show more of your
// note so you can get to typing"): a small dot that opens the four kinds (open: true while they show), then what it
// is, where it came from and when, in small grey words.
export function topHtml(scrap, { open = false } = {}) {
  const [first, ...rest] = aboutLines(scrap);
  return `<div class="scrap-top"><button type="button" class="big-dot" data-act="kind" aria-expanded="${open}" aria-label="Change what kind of note it is: now ${esc(KIND[scrap.kind].toLowerCase())}">${dotSvg(lookOfScrap(scrap), 22)}</button>
    <p class="about"><b>${esc(first)}</b>${rest.map((line) => `<span> · ${esc(line)}</span>`).join('')}</p></div>`;
}

// Every panel that opens over a note has a named way out (handoff 25, Starky, 2026-12-21: "i had to esc. out of there
// with no cancel button"): Cancel, which closes it again and changes nothing.
const WAY_OUT = (act) => `<p class="way-out"><button type="button" class="b-second" data-act="${act}">Cancel</button></p>`;

// The four kinds, each with its dot and its name; the one it is now in bold. Picking one changes it. A page with a log
// stays a page, and says why (2026-12-24: made a line, its raw log stood in his words).
export function kindsHtml(scrap) {
  if (staysPage(scrap)) return `<div class="kind-panel"><h3 class="sh">What kind of note</h3><p class="dim">A page. It has a log, so it stays one: its updates have no place in the other kinds.</p>${WAY_OUT('kind')}</div>`;
  const color = dotColor(scrap.shelf);
  return `<div class="kind-panel"><h3 class="sh">What kind of note</h3><ul class="kind-picks">${KINDS_SHOWN.map((k) => `<li><button type="button" class="pick" data-kind="${k.kind}" aria-pressed="${k.kind === scrap.kind}">${dotSvg({ color, cut: k.cut }, 16)}<span>${esc(k.name.replace(/^./, (c) => c.toUpperCase()))}</span></button></li>`).join('')}</ul>${WAY_OUT('kind')}</div>`;
}

// Color (Starky, 2026-12-14): the note's paper, as choices (item 19's `.b-choice`, like a project's wall colors): a
// small round dot of the color beside its name. "Shelf" first (its shelf wash, no tint), then the light papers. The
// chosen one is chartreuse with its name in bold, so color is never the only sign. (Without `.b-choice` the dots had
// collapsed to thin lines: Starky, 2026-12-15.) It opens at the FOOT of the note, in the bottom row's place, covering
// the buttons until a color is picked or the X closes it (Starky, 2026-12-16: "if you tap color on the bottom, the
// shelf popup should be at the bottom, not the top").
export function tintHtml(scrap) {
  const on = TINTS.some((t) => t.id === scrap.tint) ? scrap.tint : '';
  const wash = `color-mix(in srgb, ${dotColor(scrap.shelf)} 13%, #fff)`;
  const swatch = (id, name, fill) => `<button type="button" class="b-choice swatch" data-tint="${id}" aria-pressed="${id === on}" aria-label="${name}"><span style="background:#fff;background:${fill}"></span><b>${name}</b></button>`;
  const head = `<div class="tint-head"><h3 class="sh">Color</h3><button type="button" class="b-second" data-act="color">Close</button></div>`;
  return `<div class="tint-panel">${head}<div class="swatches" role="group" aria-label="Color">${swatch('', 'Shelf', wash)}${TINTS.map((t) => swatch(t.id, t.name, t.hex)).join('')}</div></div>`;
}

// A checklist's items: a dot that ticks it, then its words to type straight into. The last row adds one more. What is
// done sits apart, folded away under the list.
export function checklistHtml(scrap, { doneOpen = false } = {}) {
  const items = itemsOf(scrap.text);
  if (!items.length) return '';
  const color = dotColor(scrap.shelf);
  const row = (i) => `<li class="${i.done ? 'done' : ''}"><button type="button" class="tick" data-tick="${i.index}" aria-pressed="${i.done}" aria-label="${i.done ? 'Not done' : 'Done'}: ${esc(i.text) || 'empty item'}">${i.done ? dotSvg({ color, cut: 'full' }, 18) : ringSvg(18, color, 1.5)}</button><textarea class="item-words" data-line="${i.index}" rows="1" aria-label="Item" enterkeyhint="next">${esc(i.text)}</textarea></li>`;
  const more = `<li class="more">${ringSvg(18, '#55616A', 1)}<textarea class="item-words" data-add rows="1" placeholder="Add an item" aria-label="Add an item" enterkeyhint="next"></textarea></li>`;
  const { todo, done } = splitItems(scrap.text);
  // Ticked items fold into a closed group under the list; a press on "3 done" opens it (doneOpen keeps it open).
  const folded = done.length ? `<details class="ticked"${doneOpen ? ' open' : ''}><summary>${done.length} done</summary><ul class="checklist">${done.map(row).join('')}</ul></details>` : '';
  return `<div class="items"><ul class="checklist">${todo.map(row).join('')}${more}</ul>${folded}</div>`;
}

// A page's box holds only his writing; its log is drawn beside it (ui/logic/log-html.mjs).
// A page is written as it looks (ui/components/page-words.js): headings big, bullets and boxes drawn, no marks shown.
// A regular note and points are written the same way since 2026-12-27, so their bullets show as dots too; only a checklist's
// "Edit it all as text" is a plain text box.
const box = (scrap) => (scrap.kind !== 'list'
  ? `<page-words class="words page-words" id="words" contenteditable="true" role="textbox" aria-multiline="true" aria-label="The words" data-empty="Write as much or as little as you like.">${editorHtml(scrap.kind === 'page' ? wordsOfPage(scrap.text) : scrap.text)}</page-words>`
  : `<label class="visually-hidden" for="words">The words</label><textarea class="words" id="words" placeholder="Write as much or as little as you like.">${esc(scrap.text)}</textarea>`);

// A page being written: the plain writing tools over the words (ui/logic/write-tools.mjs), one icon each, its name
// for touch readers and on hover (Starky, 2026-12-21). The composer shows the same row over its body with Page on.
export const toolsHtml = (words = 'words', tools = TOOLS) => `<div class="write-tools" role="toolbar" aria-label="Writing tools" aria-controls="${words}">${tools.map((t) => `<button type="button" class="write-tool" data-tool="${t.id}" aria-label="${t.name}" title="${t.name}">${icon(t.id, 20)}</button>`).join('')}</div>`;

// His own title, in a box at the top of the words (Starky, 2026-12-07: "an ability to edit it later"). Kept as he
// leaves it; Return keeps it too.
export const titleBoxHtml = (scrap) => `<textarea class="title-words" id="title-words" rows="1" placeholder="Add a title" aria-label="Title" enterkeyhint="done">${esc(scrap.title ?? '')}</textarea>`;

// A page has no separate read mode (Starky, 2026-12-12: "all formatting should always be visible"): it is always
// written as it looks.
export function wordsHtml(scrap, view = {}) {
  const title = `<h2 class="scrap-title">${esc(shownTitle(scrap) || 'Empty note')}</h2>`;
  const own = titleBoxHtml(scrap);
  if (scrap.kind === 'list') return `${own}${scrap.title ? '' : title}${checklistHtml(scrap, view)}<details class="edit"><summary>Edit it all as text</summary>${box(scrap)}</details>`;
  // A note's Bullet comes first, so it sits at the right of the Next phase line and the writing starts as high as ever.
  return scrap.kind === 'page' ? `${own}${toolsHtml()}${box(scrap)}` : `${toolsHtml('words', NOTE_TOOLS)}${own}${box(scrap)}`;
}

// The next phase for this idea (Starky, 2026-12-06; it was "What it became"): this scrap's dot at the left, then every
// phase as a ring on one hairline. A chosen one is a full dot in the scrap's color with its name in bold. Picking one
// only marks it (Starky, 2026-12-07): where it went is asked once, when he archives it.
// Folded to one small line until pressed (Starky, 2026-12-09), naming the phases picked so far. open: true shows the path.
export function becameHtml(scrap, { open = false, scraps = [], more = false } = {}) {
  const color = dotColor(scrap.shelf);
  const stop = (id, label) => {
    const on = scrap.became.includes(id);
    return `<button type="button" class="stop" data-became="${esc(id)}" aria-pressed="${on}"><span class="pad">${on ? dotSvg({ color, cut: 'full' }, 20) : ringSvg(20)}</span><span>${esc(label)}</span></button>`;
  };
  const theirs = scrap.became.filter((w) => !BECAME.some((b) => b.id === w)).map((w) => stop(w, labelOf(w)));
  const picked = scrap.became.map((w) => shortLabel(w)).join(', ');
  // A page shows its phase path as one line, always (handoff 14); the ring at its end unfolds the choices.
  // A note marked before handoff 20 ("Just mark it") counts as kept here: it shows the path too. An archived note's
  // "what did it become" is not a phase: it keeps its folded row.
  // A page is never offered "A full page" (handoff 25).
  const offered = scrap.kind === 'page' ? BECAME.filter((b) => b.id !== 'page') : BECAME;
  if (scrap.kind === 'page' || (scrap.became.length && !isClosed(scrap))) return `${trailHtml(scrap, scraps, { open, more })}${open ? `<div class="path picks">${offered.map((b) => stop(b.id, short(b.label))).join('')}${theirs.join('')}</div>` : ''}`;
  // A clear button (Starky, 2026-12-16: "can we make the next phase a clear button?"): item 19's second action, a plus,
  // "Next phase", what is picked (an archived note's) and the chevron that turns while the choices show.
  const fold = `<button type="button" class="b-second phase-line" data-act="phase" aria-expanded="${open}">${icon('add')}<span class="sh">Next phase</span>${picked ? `<span class="phase-picked">${esc(picked)}</span>` : ''}${SHELF_MARK}</button>`;
  if (!open) return fold;
  return `${fold}<div class="path"><span class="stop this"><span class="pad">${dotSvg({ ...lookOfScrap(scrap), pinned: false }, 20)}</span><span>${THIS[scrap.kind]}</span></span>${BECAME.map((b) => stop(b.id, short(b.label))).join('')}${theirs.join('')}</div>`;
}

// Move: the stages, then the projects, then the shelves as dots (2026-12-24: on the phone the projects came last, far down). The rules can take it back unless they placed it.
// Starting a project is the Project ring alone now (handoff 23: one way).
export function moveHtml(scrap, projects = []) {
  const names = ALL_SHELVES.includes(scrap.shelf) || !scrap.shelf ? ALL_SHELVES : [...ALL_SHELVES, scrap.shelf];
  const now = scrap.shelf || 'Ideas';
  return `<div class="move-panel">${stageMoveHtml(scrap, projects)}${projectMoveHtml(scrap, projects)}<h3 class="sh move-sh">Move to a shelf</h3><p class="dim">${esc(placedBy(scrap))}</p>
    <ul class="shelf-picks">${names.map((s) => `<li><button type="button" class="pick" data-shelf="${esc(s)}" aria-pressed="${s === now}">${dotSvg({ color: dotColor(s), cut: s === now ? 'full' : 'ring' }, 16)}<span>${esc(s)}</span></button></li>`).join('')}</ul>
    ${scrap.sortedBy === 'app' ? '' : '<button type="button" class="b-second" data-shelf="">Let STKRS sort it again</button>'}${WAY_OUT('move')}</div>`;
}

const act = (id, iconId, word, extra = '') => `<div class="act"><button type="button" class="ring-btn" data-act="${id}" aria-label="${word}"${extra} title="${word}">${icon(iconId)}</button><span class="sh">${word}</span></div>`;

// Page (Grow until handoff 21) asks first, in a popup in the middle of the screen (ui/components/ask.js), then turns the
// note into a page in place; Bin turns to Sure? on the first press and throws it away on the second (Starky, 2026-12-07).
export function actionsHtml(scrap, { armed = false, open = '' } = {}) {
  const grow = scrap.kind === 'page' ? '' : act('grow', 'grow', 'Page'); // already a page: nothing to turn
  // Every page has Update (handoff 22): it opens the log with the cursor in its bar, and on a page with no log yet starts
  // one. It stays once the log is there (Starky, 2026-12-21: "it's great to keep the update button"). Project makes the
  // note its own project (22).
  const update = scrap.kind === 'page' ? act('update', 'add', 'Update') : '';
  const project = act('project', 'project', 'Project');
  // Archive is the one way to close (Starky, 2026-12-07; there is no Done button): off the wall and kept. An archived
  // note, or one checked off before, offers Restore instead.
  const put = isClosed(scrap) ? act('restore', 'undo', 'Restore') : act('archive', 'archive', 'Archive');
  // Attach adds a photo or a file (Starky, 2026-12-06); the picker is the hidden input beside it.
  // Share: a PDF, a card or a link (Starky, 2026-12-12; ui/components/share.js), down here with the others (his ask).
  const attach = `${act('attach', 'attach', 'Attach')}<input type="file" class="file-pick" multiple hidden aria-hidden="true" tabindex="-1">`;
  // FOUR AND MORE (Starky, 2026-12-16, his pick "Four buttons + More"): the row keeps Pin, Attach, Project and Share; More
  // opens the rest at the foot of the note, in the row's place like Color, until one is pressed or its X.
  const color = act('color', 'color', 'Color', ` aria-expanded="${open === 'color'}"`);
  const bin = act('bin', 'bin', armed ? 'Sure?' : 'Bin', armed ? ' data-armed="true"' : '');
  // More open keeps the row's shape (Starky, 2026-12-21: "the bottom bar shouldn't change the shape when you open other
  // options"): the same one row of rings, the rest in place of the four, and an X where More was.
  // Project sits where Move was, and Move is inside More (handoff 23, Starky, 2026-12-21: "move the 'move' button into
  // the settings button and make 'project' where move was"). The shelf name at the top opens Move too.
  const move = act('move', 'move', 'Move', ` aria-expanded="${open === 'move'}"`);
  if (open === 'more') return `<div class="acts more-row">${grow}${move}${put}${bin}${color}${act('more', 'close', 'Close', ' aria-expanded="true"')}</div>`;
  return `<div class="acts">${act('pin', 'pin', scrap.pinned ? 'Unpin' : 'Pin', ` data-on="${!!scrap.pinned}"`)}${attach}${update}${project}${act('share', 'share', 'Share')}${act('more', 'more', 'More', ' aria-expanded="false"')}</div>`;
}

// Where it went, as he said when he archived it (`filed_note`), kept with the note after Restore too. A note from
// before 7 December 2026 may have said it in the old "Where is it now?" box (`became_note`): shown too, as written.
export function filedHtml(scrap) {
  const lines = [...new Set([scrap.filedNote, scrap.becameNote].filter(Boolean))];
  return lines.length ? `<div class="filed"><h3 class="sh">Where it went</h3>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : '';
}

// A page's writing and its log: one under the other on the phone, side by side on the Mac (ui/styles/log.css).
export function scrapHtml(scrap, view = {}) {
  const writing = `${wordsHtml(scrap, view)}${noteFilesHtml(scrap, (name) => captionFieldHtml(scrap, name))}`;
  // A page always has its Log tab, or its log beside it on the Mac (Starky, 2026-12-24: "Always").
  const bar = view.docked ? PAGE_BAR : undefined;
  const log = () => threadLogHtml(scrap, view.scraps, { bar }) || phaseLogHtml(scrap, view.scraps, { bar }) || logHtml(scrap, { bar });
  const main = scrap.kind === 'page' ? `${pageTabsHtml(scrap, view.tab)}<div class="page-cols${view.tab === 'log' ? ' on-log' : ''}"><div class="page-main">${writing}</div>${log()}</div>` : writing;
  const project = view.scraps?.find((p) => p.id === scrap.project && p.kind === 'project');
  const caption = project ? `${nameOf(project)}${isClosed(project) ? ', archived' : ''}` : ''; // its project, named over the shelf
  const parts = [
    view.open === 'move' ? moveHtml(scrap, view.projects) : '',
    topHtml(scrap, { open: view.open === 'kind' }),
    becameProjectHtml(scrap, view.scraps),
    takenHtml(scrap, view.scraps),
    view.open === 'kind' ? kindsHtml(scrap) : '',
    becameHtml(scrap, { open: view.open === 'phase', scraps: view.scraps, more: view.more }),
    view.offer && project ? stageOfferHtml(project, view.offer, homeOf(scrap, project)) : '',
    view.ask ? phaseAskHtml(scrap, view.ask) : '',
    view.off ? phaseOffHtml(scrap, view.off) : '',
    filedHtml(scrap),
  ];
  return `${headHtml(scrap, { open: view.open === 'move', project: caption })}<div class="sheet-body">${parts.join('')}${main}</div>${view.open === 'color' ? tintHtml(scrap) : actionsHtml(scrap, view)}`;
}
