// A THREAD OF PAGES, DRAWN (handoff item 12, mockup 14). The ask under the phase path ("This idea is becoming a
// shoot." with two choices; the path itself is phase-trail-html.mjs since item 14), and the log
// seen as one thread: the open page's own updates open under "Shoot · this page", every other page of the thread one
// folded line that opens it. Updates are never copied: each stays in its own page's file. Pure strings.
import { escapeHtml as esc } from './markdown.mjs';
import { addBarHtml, entryHtml } from './log-html.mjs';
import { entriesOf, updateCount } from './page-log.mjs';
import { shortLabel } from './became.mjs';
import { dayOf, stagesOf } from './stages.mjs';
import { aOf, foldTrail, pageName, phaseOf, phaseParts, threadOf, trailOf } from './thread.mjs';
import { dotColor, dotSvg, lookOfScrap, ringSvg } from './dots.mjs';

import { nameOf } from './projects.mjs';

const ARROW = '<svg class="thread-arrow" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M2 7h10M8 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// The ask, under the Next phase row (handoff 20, mockup 14-phase-keep-here). page: the open note or page. what: the
// phase picked. Two choices only: Keep it here (the main one: it stays one piece, its log starts a part) or its own page.
// Both on every page and note (Starky, 2026-12-24: "Offer both on every page"; handoff 25 had left a page only its own new
// page), and Cancel.
export function phaseAskHtml(page, what) {
  const name = shortLabel(what);
  const lower = name.toLowerCase();
  const here = page?.kind === 'page' ? 'page' : 'note';
  return `<div class="phase-ask" role="group" aria-label="${esc(`Next phase: ${name}`)}"><p class="sh">Next phase · ${esc(name)}</p>`
    + `<p class="phase-ask-title">This ${esc(phaseOf(page).toLowerCase())} is becoming ${esc(aOf(what))}.</p>`
    + `<p class="phase-ask-words">Keep it in this ${here}? It stays one piece, and its log starts a ${esc(name)} part from today. Its own page is a new one, joined to this.</p>`
    + `<div class="phase-choices"><button type="button" class="b-main phase-keep" data-phase-keep="${esc(what)}">Keep it here</button>`
    + `<button type="button" class="b-second phase-new" data-phase-new="${esc(what)}">Give the ${esc(lower)} its own page</button>`
    + '<button type="button" class="b-second phase-cancel" data-phase-cancel>Cancel</button></div></div>';
}

// TAKE A PHASE OFF (Starky, 2026-12-21: "i accidentally made a page into a video... there needs to be a way to undo
// that"): asked under the path when he presses a phase kept here. what: the phase.
export function phaseOffHtml(page, what) {
  const name = shortLabel(what);
  return `<div class="phase-ask phase-off" role="group" aria-label="${esc(`Take off ${name}`)}"><p class="sh">Phase · ${esc(name)}</p>`
    + `<p class="phase-ask-title">Not ${esc(aOf(what))} after all?</p>`
    + `<p class="phase-ask-words">Take ${esc(name)} off this ${page?.kind === 'page' ? 'page' : 'note'}'s path. Every update in its log stays.</p>`
    + `<div class="phase-choices"><button type="button" class="b-main phase-off-yes" data-phase-off-yes="${esc(what)}">Take off ${esc(name)}</button>`
    + '<button type="button" class="b-second phase-off-no" data-phase-off-no>Keep it</button></div></div>';
}

// THE LOG IN PARTS (handoff 20): one part per phase kept here, newest first, drawn like a project's stages: "PHASE 2 ·
// NOW", its name, "since 13 Dec"; the current part has the update bar and its updates, older ones their dates and
// updates. '' when no phase is kept here (the log is drawn whole).
const dayAt = (ms) => dayOf(new Date(ms).toISOString());
const updates = (n) => `${n} ${n === 1 ? 'update' : 'updates'}`;
const partsHtml = (parts, bar = '') => {
  const when = (p) => {
    if (p.now) return `since ${dayAt(p.start)}`;
    return dayAt(p.start) === dayAt(p.end) ? dayAt(p.start) : `${dayAt(p.start)} to ${dayAt(p.end)}`;
  };
  const list = (p) => (p.entries.length ? `<ol class="log-list">${p.entries.map(({ e, i }) => entryHtml(e, i)).join('')}</ol>` : '');
  return parts.map((p) => `<section class="phase-part${p.now ? ' now' : ''}"><p class="sh">Phase ${p.n}${p.now ? ' · now' : ''}</p>`
    + `<p class="pp-name">${esc(p.name)}</p><p class="pp-when">${esc(when(p))}</p>`
    + `${p.now ? bar : ''}${list(p) || (p.now ? '<p class="thread-none">Nothing in this part yet.</p>' : '')}</section>`).join('');
};
export function phaseLogHtml(page, scraps, { bar } = {}) {
  const parts = phaseParts(page, scraps);
  if (!parts.length) return '';
  return `<aside class="page-log phase-log" aria-label="Log"><h3 class="sh">Log · ${updates(updateCount(page.text))}</h3>`
    + `<div class="phase-body">${partsHtml(parts, addBarHtml('log-words', bar))}</div></aside>`;
}

// The log as one thread, or '' when the page is in no thread (its own log shows as in 8B).
export function threadLogHtml(page, scraps, { bar } = {}) {
  const pages = threadOf(scraps, page);
  if (pages.length < 2) return '';
  const own = entriesOf(page.text);
  const part = (p) => {
    const day = dayOf(p.made);
    if (p.id === page.id) {
      const parts = phaseParts(page, scraps); // phases kept in this page of the thread (2026-12-24)
      if (parts.length) return `<section class="thread-this"><p class="thread-head"><span class="sh">${esc(phaseOf(p))} · this page</span></p>${partsHtml(parts)}</section>`;
      return `<section class="thread-this"><p class="thread-head"><span class="sh">${esc(phaseOf(p))} · this page</span><small>from ${esc(day)}</small></p>`
        + `${own.length ? `<ol class="log-list">${own.map((e, i) => entryHtml(e, i)).join('')}</ol>` : '<p class="thread-none">No updates yet.</p>'}</section>`;
    }
    return `<button type="button" class="thread-fold" data-open="${esc(p.id)}" aria-label="${esc(`Open ${pageName(p)}`)}"><span class="sh">${esc(phaseOf(p))}</span><small>${esc(day)} · ${updates(updateCount(p.text))}</small>${ARROW}</button>`;
  };
  const others = pages.filter((p) => p.id !== page.id);
  const hint = others.length === 1 ? `Press ${phaseOf(others[0])} to open that page. Its updates stay there.` : 'Press a page to open it. Its updates stay there.';
  return `<aside class="page-log thread-log" aria-label="Log"><h3 class="sh">Log · the whole thread</h3>${addBarHtml('log-words', bar)}`
    + `<div class="thread-body">${pages.map(part).join('')}<p class="thread-hint">${esc(hint)}</p></div></aside>`;
}

// THE STAGE OFFER (handoff 12B, mockup 15; Starky, 2026-12-24: "Keep both, offer to match"): a page in a project that
// takes on a phase, kept here or on its own page, gets one line under its head: start a stage of that name, or, when the
// project has one, move the page there. Gives 'start', 'move', or '' when there is nothing to offer (no project, or the
// page is in that stage already). at: the stage the page is in, as an index.
const stageNamed = (project, what) => stagesOf(project).findIndex((s) => s.name.toLowerCase() === shortLabel(what).toLowerCase());
export function offerFor(project, what, at = 0) {
  if (!project || !what) return '';
  const there = stageNamed(project, what);
  return there < 0 ? 'start' : there === at ? '' : 'move';
}
// The stage that is offered, for the move: { name, start }.
export const offeredStage = (project, what) => stagesOf(project)[stageNamed(project, what)];
export function stageOfferHtml(project, what, at = 0) {
  const offer = offerFor(project, what, at);
  if (!offer) return '';
  const name = offer === 'move' ? offeredStage(project, what).name : shortLabel(what);
  const now = `This page is ${esc(aOf(what))} now, in <b>${esc(stagesOf(project)[at].name)}</b>.`;
  const ask = offer === 'move' ? `Move it to the <b>${esc(name)}</b> stage of ${esc(nameOf(project))} too?` : `Start a <b>${esc(name)}</b> stage for ${esc(nameOf(project))} too?`;
  return `<div class="stage-offer" role="group" aria-label="${offer === 'move' ? 'Move to a stage' : 'Start a stage'}"><p>${now}<br>${ask}</p>`
    + `<div class="b-row"><button type="button" class="b-main offer-yes" data-offer="yes">${offer === 'move' ? `Move it to ${esc(name)}` : `Start ${esc(name)} stage`}</button>`
    + '<button type="button" class="b-second offer-no" data-offer="no">Not now</button></div></div>';
}

// A PAGE'S PHASE PATH, DRAWN (handoff item 14). One line where "Next phase" / "Came from" / "Became" was: a filled dot
// per page in the shelf's color, joined by hairlines, each name under it; the other pages open on press, this page
// is the page ring with its name bold and "this page" in small grey; an archived or binned page, or a phase only
// marked, is a plain name with no link. The empty ring at the end, "Next phase", unfolds the choices.
const stopHtml = (s, page) => {
  if (s.more) return `<li class="tstop tmore"><button type="button" class="tstop-in" data-trail-more aria-label="${s.more} more"><span class="pad"><span class="tmore-n">+${s.more}</span></span></button></li>`;
  if (s.me) {
    const own = s.kept ? dotSvg({ color: dotColor(page.shelf), cut: 'full' }, 14) : dotSvg({ ...lookOfScrap(page), pinned: false }, 20); // kept here: a plain dot in its shelf color
    return `<li class="tstop this" aria-current="page"><span class="tstop-in"><span class="pad">${own}</span>`
      + `<span class="tname">${esc(s.label)}</span>${s.kept ? '' : '<small>this page</small>'}</span></li>`; // kept here: one page, so no "this page" (20)
  }
  const dot = `<span class="pad">${dotSvg({ color: s.shelf ? dotColor(s.shelf) : 'var(--grey)', cut: 'full' }, 14)}</span><span class="tname">${esc(s.label)}</span>`;
  if (s.live) return `<li class="tstop"><button type="button" class="tstop-in" data-open="${esc(s.id)}" aria-label="${esc(`Open ${s.label}`)}">${dot}</button></li>`;
  // A phase kept here takes a press: it asks whether to take it off (Starky, 2026-12-21: "a way to undo that").
  if (s.mark) return `<li class="tstop plain marked${s.now ? ' now' : ''}"><button type="button" class="tstop-in" data-phase-off="${esc(s.what)}" aria-label="${esc(`${s.label}: take it off?`)}">${dot}${s.now ? '<small>now</small>' : ''}</button></li>`;
  return `<li class="tstop plain"><span class="tstop-in">${dot}</span></li>`;
};

// page: the open page. scraps: all of them. open: the choices unfolded. more: the folded middle unfolded.
export function trailHtml(page, scraps, { open = false, more = false } = {}) {
  const { stops, ring } = trailOf(page, scraps);
  const shown = foldTrail(stops, ring, { open: more });
  const pick = ring ? `<li class="tstop tring"><button type="button" class="tstop-in" data-act="phase" aria-expanded="${open}"><span class="pad">${ringSvg(20)}</span><span class="tname">Next phase</span></button></li>` : '';
  return `<nav class="trail" aria-label="Phase path"><ol class="trail-stops">${shown.map((s) => stopHtml(s, page)).join('')}${pick}</ol></nav>`;
}
