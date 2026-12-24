// THE WEEKLY REVIEW'S HTML (ui/logic/review.mjs): the sheet, one note at a time or all in a list, the bar on the wall
// while he steps out to look at other notes, and its part of Options. Pure strings; ui/pages/review.js wires them.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { cardStyle, dotSvg, INK, lookOfScrap, ringSvg } from './dots.mjs';
import { shownTitle } from './words.mjs';
import { isProject } from './projects.mjs';
import { ageWords, BATCH, leftOf, restOf } from './review.mjs';

const left = (n) => `${n} ${n === 1 ? 'note' : 'notes'} left`;

const head = `<div class="sheet-head"><button type="button" class="ring-btn" data-act="close" aria-label="Step out to the wall (the review waits)">${icon('back')}</button>
  <span class="sh">Weekly review</span><span class="ring-space"></span></div>`;

// One by one, or all in a list.
const switchHtml = (mode) => `<div class="review-switch" role="group" aria-label="How to look">`
  + `<button type="button" class="b-switch" data-review="one" aria-pressed="${mode === 'one'}">One by one</button>`
  + `<button type="button" class="b-switch" data-review="list" aria-pressed="${mode === 'list'}">All in a list</button></div>`;

// How long it has sat, or that he pinned it just now.
const sat = (scrap, what, now) => (what === 'pinned' ? 'Pinned' : esc(ageWords(scrap, now)));

const placeOf = (scrap) => (isProject(scrap) ? 'Project' : esc(scrap.shelf || 'Ideas'));
const shelfLine = (scrap, what, now) => `<p class="review-meta">${dotSvg(lookOfScrap(scrap), 14)}<span>${placeOf(scrap)} · ${sat(scrap, what, now)}</span></p>`;

// What he did with it ('archived', 'pinned' or 'kept'), and the way to undo that.
const doneHtml = (id, what) => (what === 'archived'
  ? `<p class="review-done"><b>Archived.</b> <button type="button" class="b-second" data-review-back="${esc(id)}">Bring it back</button></p>`
  : `<p class="review-done"><b>${what === 'pinned' ? 'Pinned to the top.' : 'Kept on the wall.'}</b> <button type="button" class="b-second" data-review-back="${esc(id)}">Undo</button></p>`);

// Back and Next, under every note (a deleted one too, so he can go on).
const navHtml = (review, open) => `<div class="review-nav"><button type="button" class="b-second" data-review="prev"${review.at === 0 ? ' disabled' : ''}>Back</button>${open}`
  + `<button type="button" class="b-second" data-review="next"${review.at >= review.ids.length - 1 ? ' disabled' : ''}>Next</button></div>`;

// One note: its title, shelf and age, its first words, then Archive / Pin / Keep / Delete, and Back / Open / Next.
export function oneHtml(review, notes, now) {
  const id = review.ids[review.at];
  const scrap = notes[id];
  const count = `<p class="sh review-count">${review.at + 1} of ${review.ids.length} · ${left(leftOf(review))}</p>`;
  if (!scrap) return `${count}<p class="review-done review-empty"><b>${review.done[id] === 'deleted' ? 'Deleted.' : 'This note is gone.'}</b></p>${navHtml(review, '')}`;
  const what = review.done[id];
  const rest = restOf(scrap.text, 400);
  // A project is archived whole or kept; deleting one asks what becomes of its notes, in its own settings.
  const [pin, bin] = isProject(scrap) ? ['', ''] : ['<button type="button" class="b-second" data-review="pin">Pin it</button>', '<button type="button" class="b-second" data-review="delete">Delete</button>'];
  const acts = what ? doneHtml(id, what)
    : `<div class="b-row"><button type="button" class="b-main" data-review="archive">Archive</button>${pin}<button type="button" class="b-second" data-review="keep">Keep it</button>${bin}</div>`;
  return count
    + `<article class="review-note" style="${cardStyle(scrap)}">${shelfLine(scrap, what, now)}<h2>${esc(shownTitle(scrap) || 'Empty note')}</h2>${rest ? `<p>${esc(rest)}</p>` : ''}</article>`
    + acts + navHtml(review, `<button type="button" class="b-second" data-review-open="${esc(id)}">Open the ${isProject(scrap) ? 'project' : 'note'}</button>`);
}

// Every note in a list: a ring to tick each one, Open, and Archive for the ticked ones together.
export function listHtml(review, notes, now) {
  const rows = review.ids.filter((id) => notes[id]).map((id) => {
    const scrap = notes[id];
    const what = review.done[id];
    const on = review.picked.includes(id);
    const title = esc(shownTitle(scrap) || 'Empty note');
    const tick = what === 'archived'
      ? `<span class="review-tick off">${ringSvg(20, INK, 1)}<span><b>${title}</b><span>Archived</span></span></span>`
      : `<button type="button" class="review-tick" data-tick="${esc(id)}" aria-pressed="${on}">${on ? dotSvg({ color: INK, cut: 'full' }, 20) : ringSvg(20, INK, 1.5)}<span><b>${title}</b><span>${placeOf(scrap)} · ${sat(scrap, what, now)}</span></span></button>`;
    const side = what === 'archived' ? `<button type="button" class="b-second" data-review-back="${esc(id)}">Bring it back</button>`
      : `<button type="button" class="b-second" data-review-open="${esc(id)}">Open</button>`;
    return `<li class="review-row" style="${cardStyle(scrap)}">${tick}${side}</li>`;
  }).join('');
  const n = review.picked.length;
  return `<p class="sh review-count">${left(leftOf(review))} · ${n} ticked</p><ul class="review-list">${rows}</ul>`
    + `<div class="b-row review-bulk"><button type="button" class="b-main" data-review="archive-picked"${n ? '' : ' disabled'}>${n ? `Archive ${n} ticked` : 'Tick notes to archive'}</button>`
    + `<button type="button" class="b-second" data-review="pick-all">Tick all</button></div>`;
}

// The whole sheet. notes: { id: scrap } for the review's notes still there.
export function reviewHtml(review, notes, now = Date.now()) {
  const none = !review.ids.length;
  const body = none ? '<p class="dim review-empty">No old notes to look at. Everything on the wall was touched lately, or kept in a review lately.</p>'
    : review.mode === 'list' ? listHtml(review, notes, now) : oneHtml(review, notes, now);
  return `${head}<div class="sheet-body review">${none ? '' : switchHtml(review.mode)}${body}`
    + '<p class="dim review-foot">Archive keeps a note in your files; Restore in the archive brings it back. Delete puts it in the Bin for 30 days. A note you open comes back here when you close it; the back arrow steps out to the wall and the review waits for you.</p>'
    + '<button type="button" class="b-second review-finish" data-review="finish">Finish the review</button></div>';
}

// The bar on the wall while he steps out: how many are left, back to the review, or finish it.
export const reviewBarHtml = (review) => `<span class="review-bar-words">Weekly review · ${left(leftOf(review))}</span>`
  + '<button type="button" class="b-main" data-review="resume">Back to the review</button><button type="button" class="b-second" data-review="finish">Finish</button>';

// Its part of Options: what it does, how many are waiting, when it last asked, and the way to start one now.
export function reviewSettingsHtml({ waiting = 0, last = '' } = {}) {
  const n = Math.max(0, Math.floor(Number(waiting) || 0));
  const t = Date.parse(last);
  const when = Number.isNaN(t) ? '' : ` Last asked ${new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}.`;
  return '<h3 class="sh">Weekly review</h3><p class="dim">Once a week STKRS asks you to look through notes untouched for two weeks and projects untouched for a month, and archive what is done, one by one or in bulk.'
    + ` ${n ? `${n} ${n === 1 ? 'note is' : 'notes are'} waiting now${n > BATCH ? `, the ${BATCH} oldest first` : ''}.` : 'Nothing is waiting now.'}${when}</p>`
    + '<button type="button" class="b-second" data-act="review">Review old notes now</button>';
}
