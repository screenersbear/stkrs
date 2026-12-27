// A NOTE AS A CARD ON THE WALL (Starky, 2026-12-02: "part of the appeal of google keep is that you could see most of a
// note or all of it at a glance"). Washed in its shelf color (handoff 9A), a 1px ink edge, 10px corners. Top to bottom: its dot and shelf name, the
// title, the contents, one small grey line at the foot. A checklist shows what is left to do (ticking is done in the
// open note); points show every bullet; a page shows its opening lines; a line shows its words. Very long notes are cut
// and the foot says what is left. Pure strings and numbers; ui/pages/wall.js packs the cards into columns.
import { escapeHtml as esc } from './markdown.mjs';
import { itemsOf, pointsOf, shownTitle, splitItems } from './words.mjs';
import { labelOf } from './became.mjs';
import { cardStyle, dotColor, dotSvg, KIND_WORDS, lookOfScrap, ringSvg } from './dots.mjs';
import { marked } from './highlight.mjs';
import { typeSizeOf } from './note-type.mjs';
import { cardFilesHtml } from './attachments.mjs';
import { captionOf } from './captions.mjs';
import { updateCount, wordsOfPage } from './page-log.mjs';
import { cardLogButtonHtml } from './log-html.mjs';
import { icon } from './icons.mjs';
import { dayWords } from './day.mjs';

export const MOST_ITEMS = 6; // a checklist or points show this many, then "and 9 more" (12 until 2026-12-06: long cards ran on)
export const MOST_LINES = 5; // a page or a line shows this many lines of words
export const MOST_LETTERS = 220; // and at most this many letters of them

const wordsIn = (text) => (String(text).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
const sameDay = (a, b) => a.toDateString() === b.toDateString();
const plain = (line) => line.replace(/^\s*[-*•]\s+(?!\[[ xX]\])/, '• ').replace(/^#+\s*/, '').replace(/^>\s?/, '').replace(/[*_`]/g, '').trim();

// The words after the title, as plain lines (no markdown marks), at most MOST_LINES of them and MOST_LETTERS long.
export function openingOf(text, { titled = false } = {}) {
  const lines = String(text ?? '').split('\n').map(plain).filter(Boolean).slice(titled ? 0 : 1);
  const kept = [];
  let letters = 0;
  for (const line of lines.slice(0, MOST_LINES)) {
    if (letters + line.length > MOST_LETTERS) {
      kept.push(`${line.slice(0, Math.max(0, MOST_LETTERS - letters)).trimEnd()}…`);
      return { lines: kept, cut: true };
    }
    kept.push(line);
    letters += line.length;
  }
  return { lines: kept, cut: lines.length > MOST_LINES };
}

// True when every line under the title is a bullet. Bullets with plain writing between them show as his words, in order,
// so the card never leaves the writing out (2026-12-27: any line of a note can be a bullet).
export function onlyPoints(scrap) {
  const lines = String(scrap?.text ?? '').split('\n').filter((l) => l.trim());
  const points = pointsOf(scrap?.text).length;
  const title = !scrap?.title && lines.length > 0 && !pointsOf(lines[0]).length ? 1 : 0;
  return points > 0 && points === lines.length - title;
}

// The small grey line at the foot, or '' when there is nothing to say.
// phase: the phase a page is now, kept here (handoff 20): "Page · now a newsletter".
export function footOf(scrap, now = Date.now(), phase = '') {
  const more = (count) => (count > MOST_ITEMS ? `, and ${count - MOST_ITEMS} more` : '');
  if (scrap.kind === 'list') {
    const { todo, done } = splitItems(scrap.text);
    if (todo.length || done.length) return `${done.length} of ${todo.length + done.length} done${more(todo.length)}`;
  }
  if (scrap.kind === 'points') {
    const points = pointsOf(scrap.text).length;
    if (points) return `${points} ${points === 1 ? 'point' : 'points'}${onlyPoints(scrap) ? more(points) : ''}`;
  }
  if (scrap.kind === 'page') { // "Page", its updates, where it came from or how long it is (Starky, 2026-12-06/07)
    if (phase) return `Page · now ${phase}`;
    const updates = updateCount(scrap.text);
    if (updates) return `Page · ${updates} ${updates === 1 ? 'update' : 'updates'}`;
    if (scrap.grewFrom) return 'Page · grew from a note';
    const words = wordsIn(wordsOfPage(scrap.text));
    return `Page · ${words} ${words === 1 ? 'word' : 'words'}`;
  }
  if (scrap.became?.length) return `to ${labelOf(scrap.became[0]).toLowerCase()}`;
  const t = Date.parse(scrap.changed);
  return !Number.isNaN(t) && sameDay(new Date(t), new Date(now)) ? 'today' : '';
}

// A checklist's items still to do, each with its thin ring. Not buttons: pressing anywhere on the card opens the note
// and he ticks there (Starky, 2026-12-06: touching a card shouldn't check anything off). Ticked ones leave the card
// (Starky, 2026-12-06); the foot counts them ("2 of 5 done") and the open note keeps them folded under the list.
// query: what he searched for, whose matches sit on the chartreuse block (ui/logic/highlight.mjs).
function checklistOf(scrap, query) {
  const color = dotColor(scrap.shelf);
  const left = splitItems(scrap.text).todo.slice(0, MOST_ITEMS);
  if (!left.length) return '';
  return `<ul class="card-items">${left.map((i) => `<li class="item">${ringSvg(10, color, 1.5)}<span>${marked(i.text, query)}</span></li>`).join('')}</ul>`;
}

const pointsList = (scrap, query) => `<ul class="card-points">${pointsOf(scrap.text).slice(0, MOST_ITEMS).map((p) => `<li>${marked(p.text, query)}</li>`).join('')}</ul>`;

function bodyOf(scrap, query) {
  const text = scrap.kind === 'page' ? wordsOfPage(scrap.text) : scrap.text; // a page's card shows its writing, not its log
  const { lines } = openingOf(text, { titled: !!scrap.title }); // with his own title, the first line is words too
  return lines.length ? `<p class="card-body">${lines.map((line) => marked(line, query)).join('<br>')}</p>` : '';
}

export function contentsOf(scrap, query = '') {
  if (scrap.kind === 'list' && itemsOf(scrap.text).length) return checklistOf(scrap, query);
  if (scrap.kind === 'points' && onlyPoints(scrap)) return pointsList(scrap, query);
  return bodyOf(scrap, query);
}

// Each note's running number, counted from his first note (moved-on ones count too, so a number never changes).
export function numbersOf(scraps) {
  const order = (scraps ?? []).filter((s) => s.kind !== 'project') // a project's own file has no number
    .sort((a, b) => a.made.localeCompare(b.made) || a.id.localeCompare(b.id));
  return new Map(order.map((s, i) => [s.id, i + 1]));
}

// The Mac's small mono label at a card's bottom right: "No. 004 · 5 Dec" (its number and the day it was made).
export function labelOfCard(scrap, no, now = Date.now()) {
  const day = dayWords(scrap.made, { now });
  return `No. ${String(Math.max(0, Math.floor(Number(no) || 0))).padStart(3, '0')}${day ? ` · ${day}` : ''}`;
}

// The foot: the grey words at the left, the Mac's label at the right. A foot with only the label is hidden on the phone.
const footHtml = (foot, label) => (foot || label
  ? `<p class="card-foot${foot ? '' : ' only-no'}"><span>${esc(foot)}</span>${label ? `<span class="card-no">${esc(label)}</span>` : ''}</p>`
  : '');

// A note that grew a page wears a folded corner in its shelf color (Starky, 2026-12-07): no card of its own, and a
// press on the corner opens the page. page: the page's id ('' for none).
export function grownMarkHtml(scrap, page = '') {
  if (!page) return '';
  return `<button type="button" class="card-grown" data-open="${esc(page)}" aria-label="Open the page it grew into">`
    + `<svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true"><path class="cut" d="M0 0H26V26Z"/>`
    + `<path d="M0 0V26H26Z" fill="${dotColor(scrap.shelf)}" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg></button>`;
}

// The pin at the right of a card's shelf line (Starky, 2026-12-09: "dont make the user have to open to unpin or pin"):
// a small ring, on chartreuse while pinned, and a press pins or unpins without opening the note.
export const cardPinHtml = (scrap, title) => `<button type="button" class="ring-btn card-pin" data-pin="${esc(scrap.id)}" data-on="${!!scrap.pinned}" aria-pressed="${!!scrap.pinned}" aria-label="${scrap.pinned ? 'Unpin' : 'Pin'} ${esc(title)}">${icon('pin', 15)}</button>`;

// One card. The title is the button that opens the note; a press anywhere else on the card opens it too.
// no: its running number (the Mac shows the label; the phone hides it, where it would wrap). query: search words.
// grown: the id of the page this note grew, for the folded corner. thread: "became a shoot" / "from the idea" for a page
// in a thread (handoff 12, ui/logic/thread.mjs threadFeet), added to its foot. phase: what it is now, kept here (20).
// where: the project it is in, on a search's cards. project: whether a project made from it is there.
export function cardHtml(scrap, now = Date.now(), { no = 0, query = '', grown = '', thread = '', phase = '', where = '', project = !!scrap.becameProject } = {}) {
  const title = shownTitle(scrap) || 'Empty note';
  const look = lookOfScrap(scrap);
  const foot = [where, footOf(scrap, now, phase), thread, project && 'became a project'].filter(Boolean).join(' · ');
  const shelf = scrap.shelf || 'Ideas';
  const size = typeSizeOf(scrap); // a short plain note is set big (ui/logic/note-type.mjs)
  const sized = size ? ` data-want="${size}" data-size="${size}"` : '';
  const hers = scrap.from === 'mother'; // a note Mother wrote for him says so on its card
  const said = `${title}. ${KIND_WORDS[look.cut]}, ${shelf}${hers ? ', by Mother' : ''}${scrap.pinned ? ', pinned' : ''}${foot ? `, ${foot}` : ''}`;
  const joined = scrap.grewFrom || scrap.cameFrom; // a dotted route joins it to its note, or to the page it came from
  const grew = joined ? ` data-grew="${esc(joined)}"` : '';
  return `<article class="card" data-id="${esc(scrap.id)}" data-shelf="${esc(shelf)}" style="${cardStyle(scrap)}"${grew}${grown ? ' data-grown="true"' : ''}>`
    + `${grownMarkHtml(scrap, grown)}<p class="card-top">${dotSvg(look, 14)}<span>${esc(shelf)}</span>${hers ? '<span class="card-by">by Mother</span>' : ''}${cardPinHtml(scrap, title)}</p>`
    + `<h3 class="card-title"${sized}><button type="button" class="card-open" data-open="${esc(scrap.id)}" aria-label="${esc(said)}">${marked(title, query)}</button></h3>`
    + `${cardFilesHtml(scrap, (name) => captionOf(scrap, name))}${contentsOf(scrap, query)}${footHtml(foot, no ? labelOfCard(scrap, no, now) : '')}${cardLogButtonHtml(scrap)}</article>`;
}

// How many columns of cards: 2 on a phone; on the Mac 3, more as the window widens (one per 260px), 2 when narrow.
export function columnsFor(width, phone = false) {
  if (phone) return 2;
  const w = Number(width) || 0;
  if (w > 0 && w < 320) return 1;
  if (w < 560) return 2;
  return Math.max(3, Math.min(6, Math.floor(w / 260)));
}

// Keep-style packing: the next card goes in the shortest column (the leftmost when two are level).
export function shortestColumn(heights) {
  if (!heights?.length) return 0;
  return heights.reduce((best, h, i) => (h < heights[best] ? i : best), 0);
}
