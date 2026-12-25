// THE WALL'S SHORT FORMS (handoff item 9A, mockups 06, 07, 11, 12 of 2026-12-08). An older note under "Earlier" is one
// row: its kind dot, its first line cut to one line, the date in small mono, washed in its shelf color like a card. A
// checklist that is nearly done is one line too: its dot, its title, a thin bar and what is left ("3 to go"). Pressing
// either opens the note whole. And the heading over the wall when he picks a shelf: its dot, "Shelf · 10 loose", the
// shelf's name big, and "All shelves" with a ring X. Pure strings.
import { escapeHtml as esc } from './markdown.mjs';
import { cardStyle, dotColor, dotSvg, KIND_WORDS, lookOfScrap } from './dots.mjs';
import { marked } from './highlight.mjs';
import { rowName } from './words.mjs';
import { dayWords } from './day.mjs';
import { icon } from './icons.mjs';
import { lastTouched } from './wall-sections.mjs';

// "19 Nov": the day it was last touched ('' when there is none), with its year when that isn't this one.
export function shortDate(scrap, now = Date.now()) {
  const t = lastTouched(scrap);
  return t ? dayWords(t, { now }) : '';
}

const shelfOf = (scrap) => scrap.shelf || 'Ideas';
const washed = (scrap) => `style="${cardStyle(scrap)}"`;

// One row under Earlier. query: search words, on the highlighter.
export function rowHtml(scrap, { query = '', now = Date.now() } = {}) {
  const title = rowName(scrap) || 'Empty note';
  const look = lookOfScrap(scrap);
  const day = shortDate(scrap, now);
  const said = `${title}. ${KIND_WORDS[look.cut]}, ${shelfOf(scrap)}${day ? `, ${day}` : ''}`;
  return `<article class="card card-row" data-id="${esc(scrap.id)}" data-shelf="${esc(shelfOf(scrap))}" ${washed(scrap)}>${dotSvg(look, 14)}`
    + `<h3 class="row-title"><button type="button" class="card-open" data-open="${esc(scrap.id)}" aria-label="${esc(said)}">${marked(title, query)}</button></h3>`
    + `${day ? `<span class="row-date">${esc(day)}</span>` : ''}</article>`;
}

// A nearly finished checklist as one line. nearly: from nearlyDone (ui/logic/wall-sections.mjs).
export function nearlyHtml(scrap, nearly, { query = '' } = {}) {
  const title = rowName(scrap) || 'Checklist';
  const look = lookOfScrap(scrap);
  const share = Math.round(Math.min(1, Math.max(0, Number(nearly?.share) || 0)) * 100);
  const left = Math.max(0, Math.floor(Number(nearly?.left) || 0));
  const said = `${title}. A checklist, ${shelfOf(scrap)}, ${left} to go`;
  return `<article class="card card-nearly" data-id="${esc(scrap.id)}" data-shelf="${esc(shelfOf(scrap))}" ${washed(scrap)}>`
    + `<p class="nearly-top">${dotSvg(look, 14)}<span class="card-title"><button type="button" class="card-open" data-open="${esc(scrap.id)}" aria-label="${esc(said)}">${marked(title, query)}</button></span></p>`
    + `<p class="nearly-foot"><span class="bar" aria-hidden="true"><span style="width: ${share}%"></span></span><span class="row-date">${left} to go</span></p></article>`;
}

// The heading over the wall when a shelf is picked. count: its loose notes.
export function shelfHeadHtml(shelf, count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  return `<div class="shelf-head">${dotSvg({ color: dotColor(shelf), cut: 'full' }, 30)}`
    + `<p class="shelf-head-name"><span class="sh">Shelf · ${n} loose</span><b>${esc(shelf)}</b></p>`
    + `<button type="button" class="shelf-head-clear" data-filter=""><span class="sh">All shelves</span><span class="ring-btn" aria-hidden="true">${icon('close')}</span></button></div>`;
}
