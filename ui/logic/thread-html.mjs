// A THREAD OF PAGES, DRAWN (handoff item 12, mockup 14). The ask under the Next phase row ("This idea is becoming a
// shoot." with two choices), the row that reads "Came from noise:MCHN" / "Became a shoot" in its place, and the log
// seen as one thread: the open page's own updates open under "Shoot · this page", every other page of the thread one
// folded line that opens it. Updates are never copied: each stays in its own page's file. Pure strings.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { addBarHtml, entryHtml } from './log-html.mjs';
import { entriesOf, updateCount } from './page-log.mjs';
import { shortLabel } from './became.mjs';
import { dayOf } from './stages.mjs';
import { aOf, linksOf, pageName, phaseOf, threadOf } from './thread.mjs';
import { stagesOf } from './stage-column.mjs';
import { nameOf } from './projects.mjs';

const MARK = '<svg class="shelf-mark" viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ARROW = '<svg class="thread-arrow" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M2 7h10M8 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// The ask, under the Next phase row. page: the open page. what: the phase picked.
export function phaseAskHtml(page, what) {
  const name = shortLabel(what);
  const lower = name.toLowerCase();
  return `<div class="phase-ask" role="group" aria-label="${esc(`Next phase: ${name}`)}"><p class="sh">Next phase · ${esc(name)}</p>`
    + `<p class="phase-ask-title">This ${esc(phaseOf(page).toLowerCase())} is becoming ${esc(aOf(what))}.</p>`
    + `<p class="phase-ask-words">Give the ${esc(lower)} its own page? This page stays as it is, and the two stay joined.</p>`
    + `<label class="visually-hidden" for="phase-words">First words for the ${esc(lower)} page</label><input id="phase-words" class="phase-words" maxlength="300" placeholder="${esc(`First words for the ${lower} (or leave it)`)}" enterkeyhint="done">`
    + `<button type="button" class="phase-new" data-phase-new="${esc(what)}"><span>New page for the ${esc(lower)}</span><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span></button>`
    + `<button type="button" class="phase-mark" data-phase-mark="${esc(what)}">Just mark it</button></div>`;
}

const pageLink = (id, words) => `<button type="button" class="thread-link" data-open="${esc(id)}">${esc(words)}</button>`;
const plain = (words) => `<span class="thread-gone">${esc(words)}</span>`;

// "Came from noise:MCHN" and "Became a shoot" in the Next phase row's place, with its chevron still opening the path
// (so a thread can go on: idea, shoot, video). '' when the page is in no thread: the plain Next phase row shows.
export function threadRowHtml(page, scraps, { open = false } = {}) {
  const { came, became } = linksOf(page, scraps);
  if (!came && !became.length) return '';
  const from = came ? `<span class="sh">Came from</span>${came.live ? pageLink(came.id, came.name) : plain(came.name || 'a page that is gone')}` : '';
  const to = became.length ? `<span class="sh">Became</span>${became.map((b) => (b.live ? pageLink(b.id, aOf(b.what)) : plain(b.what ? aOf(b.what) : 'a page that is gone'))).join('<span class="thread-and">,</span>')}` : '';
  return `<div class="phase-line thread-line">${from}${to}<button type="button" class="thread-more" data-act="phase" aria-expanded="${open}" aria-label="Next phase">${MARK}</button></div>`;
}

// The log as one thread, or '' when the page is in no thread (its own log shows as in 8B).
export function threadLogHtml(page, scraps) {
  const pages = threadOf(scraps, page);
  if (pages.length < 2) return '';
  const own = entriesOf(page.text);
  const part = (p) => {
    const day = dayOf(p.made);
    if (p.id === page.id) {
      return `<section class="thread-this"><p class="thread-head"><span class="sh">${esc(phaseOf(p))} · this page</span><small>from ${esc(day)}</small></p>`
        + `${own.length ? `<ol class="log-list">${own.map((e, i) => entryHtml(e, i)).join('')}</ol>` : '<p class="thread-none">No updates yet.</p>'}</section>`;
    }
    const n = updateCount(p.text);
    return `<button type="button" class="thread-fold" data-open="${esc(p.id)}" aria-label="${esc(`Open ${pageName(p)}`)}"><span class="sh">${esc(phaseOf(p))}</span><small>${esc(day)} · ${n} ${n === 1 ? 'update' : 'updates'}</small>${ARROW}</button>`;
  };
  const others = pages.filter((p) => p.id !== page.id);
  const hint = others.length === 1 ? `Press ${phaseOf(others[0])} to open that page. Its updates stay there.` : 'Press a page to open it. Its updates stay there.';
  return `<aside class="page-log thread-log" aria-label="Log"><h3 class="sh">Log · the whole thread</h3>${addBarHtml('log-words')}`
    + `<div class="thread-body">${pages.map(part).join('')}<p class="thread-hint">${esc(hint)}</p></div></aside>`;
}

// THE STAGE OFFER (handoff 12B, mockup 15): right after "New page for the shoot" on a page in a project, one line under
// the new page's head. Not when the project's current stage already has that name. project: the project, or null.
export function offerFor(project, what) {
  if (!project || !what) return false;
  const stages = stagesOf(project);
  return stages[stages.length - 1].name.toLowerCase() !== shortLabel(what).toLowerCase();
}
export function stageOfferHtml(project, what) {
  if (!offerFor(project, what)) return '';
  const name = shortLabel(what);
  const stages = stagesOf(project);
  return `<div class="stage-offer" role="group" aria-label="Start a stage"><p>This page is ${esc(aOf(what))} now. The project is still on <b>${esc(stages[stages.length - 1].name)}</b>.<br>Start a <b>${esc(name)}</b> stage for ${esc(nameOf(project))} too?</p>`
    + `<button type="button" class="offer-yes" data-offer="yes"><span>Start ${esc(name)} stage</span><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span></button>`
    + '<button type="button" class="offer-no" data-offer="no">Not now</button></div>';
}
