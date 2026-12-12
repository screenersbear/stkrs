// A PAGE'S LOG, DRAWN (handoff item 8B; the 03-page-log mockup, 2026-12-07): "Log · 4 updates", the chartreuse
// "Add an update" bar (a clip for a photo or file, a plus to keep it), then each update on a hairline timeline, newest on
// top: its date in small mono capitals, its words (a box he can change), its photos whole and its files as chips, and
// Remove (press twice, like Bin). Lines the app wrote ("Started as a note", "Next phase") sit on a solid dot and are not
// edited. Pure strings; ui/pages/page-log.js wires them. armed: the index of the update whose Remove was pressed once.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { isImage, shownName } from './attachments.mjs';
import { entriesOf, shownStamp, updateCount } from './page-log.mjs';

const fileHtml = (name) => (isImage(name)
  ? `<a class="file-open log-photo" data-file="${esc(name)}" target="_blank" rel="noopener"><img data-file="${esc(name)}" alt="${esc(shownName(name))}"></a>`
  : `<a class="file-open log-file" data-file="${esc(name)}" target="_blank" rel="noopener">${icon('attach', 16)}<span>${esc(shownName(name))}</span></a>`);

// The bar to add an update. id: where its picked files show (one bar per page, or one on a card).
export function addBarHtml() {
  return `<form class="log-add" aria-label="Add an update/context"><label class="visually-hidden" for="log-words">Add an update/context</label>`
    + `<textarea id="log-words" class="log-words" rows="1" placeholder="Add an update/context" enterkeyhint="done"></textarea>`
    + `<button type="button" class="log-clip" data-log="clip" aria-label="Add a photo or file to the update">${icon('attach', 18)}</button>`
    + `<input type="file" class="log-file-pick" multiple hidden aria-hidden="true" tabindex="-1">`
    + `<button type="submit" class="log-go" aria-label="Keep the update">${icon('add', 18)}</button><span class="log-picked"></span></form>`;
}

function entryHtml(e, i, armed) {
  const words = e.app ? `<p class="log-text">${esc(e.text)}</p>`
    : `<textarea class="log-text" data-entry="${i}" rows="1" aria-label="Update from ${esc(shownStamp(e.at))}" placeholder="No words">${esc(e.text)}</textarea>`;
  const drop = e.app ? '' : `<button type="button" class="log-drop" data-log="drop" data-entry="${i}"${armed === i ? ' data-armed="true"' : ''}>${armed === i ? 'Sure?' : 'Remove'}</button>`;
  return `<li class="log-entry${e.app ? ' app' : ''}"><p class="log-when">${esc(shownStamp(e.at))}</p>${words}${e.files.map(fileHtml).join('')}${drop}</li>`;
}

export function logHtml(scrap, { armed = -1 } = {}) {
  const entries = entriesOf(scrap?.text);
  const n = updateCount(scrap?.text);
  return `<aside class="page-log" aria-label="Log"><h3 class="sh">Log · ${n} ${n === 1 ? 'update' : 'updates'}</h3>${addBarHtml()}`
    + `${entries.length ? `<ol class="log-list">${entries.map((e, i) => entryHtml(e, i, armed)).join('')}</ol>` : ''}</aside>`;
}

// On a page's card on the wall (Starky said yes, 2026-12-07): a small ring plus at its bottom right, and, once pressed,
// a small "Add an update" line right there with the clip, without opening the page.
export const cardLogButtonHtml = (scrap) => (scrap?.kind === 'page'
  ? `<button type="button" class="card-log-add" data-log-add="${esc(scrap.id)}" aria-label="Add an update or context to this page">${icon('add', 16)}</button>`
  : '');
export const cardLogFormHtml = () => `<form class="card-log" aria-label="Add an update/context">`
  + `<textarea class="card-log-words" rows="1" placeholder="Add an update/context" aria-label="Add an update/context" enterkeyhint="done"></textarea>`
  + `<button type="button" class="log-clip" data-card-log="clip" aria-label="Add a photo or file to the update">${icon('attach', 16)}</button>`
  + `<input type="file" class="card-log-pick" multiple hidden aria-hidden="true" tabindex="-1">`
  + `<button type="submit" class="log-go" aria-label="Keep the update">${icon('add', 16)}</button><span class="log-picked"></span></form>`;
