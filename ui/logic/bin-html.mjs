// THE BIN, DRAWN: its part of Options and the sheet that lists what is in it. Pure strings; ui/pages/bin.js wires it.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { cardStyle, dotSvg, lookOfScrap } from './dots.mjs';
import { BIN_DAYS, daysLeft } from './bin.mjs';
import { isProject, nameOf } from './projects.mjs';
import { shownTitle } from './words.mjs';

const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function binSettingsHtml(bin) {
  const n = bin?.length ?? 0;
  const words = n ? `${plural(n, 'thing')} you deleted. Each goes for good ${BIN_DAYS} days after.` : `Nothing in it. What you delete waits here ${BIN_DAYS} days, then goes for good.`;
  return `<h3 class="sh">Bin</h3><p class="dim">${words}</p><button type="button" class="b-second" data-act="open-bin">Open the Bin</button>`;
}

const goes = (days) => (days <= 1 ? 'Goes within a day' : `Goes in ${days} days`);
const row = (s, now) => `<li class="review-row" style="${cardStyle(s)}"><span class="review-tick off">${dotSvg(lookOfScrap(s), 20)}<span><b>${esc(isProject(s) ? nameOf(s) : shownTitle(s) || 'Empty note')}</b><span>${isProject(s) ? 'Project · ' : ''}${goes(daysLeft(s, now))}</span></span></span>`
  + `<button type="button" class="b-second" data-bin-back="${esc(s.id)}">Put back</button></li>`;

export function binHtml(bin, now) {
  const list = bin.length ? `<ul class="review-list">${bin.map((s) => row(s, now)).join('')}</ul><p class="b-row"><button type="button" class="b-second" data-act="empty-bin">Empty the Bin</button></p>`
    : '<p class="wall-empty">The Bin is empty.</p>';
  return `<div class="sheet-head"><button type="button" class="ring-btn" data-act="close" aria-label="Back to the wall">${icon('back')}</button>
  <span class="sh">Bin</span><span class="ring-space"></span></div><div class="sheet-body options review"><p class="dim">Put back returns a note to where it was. Each one goes for good ${BIN_DAYS} days after it was deleted.</p>${list}<p class="way-out"><button type="button" class="b-second" data-act="close">Close</button></p></div>`;
}

export const emptyAsk = (n) => ({ title: 'Empty the Bin?', words: `${plural(n, 'thing')} ${n === 1 ? 'goes' : 'go'} for good, from every device and your notes folder. This cannot be undone.`, yes: 'Empty it', no: 'Not now' });
