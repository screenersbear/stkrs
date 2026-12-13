// A PAGE'S LOG, DRAWN (handoff item 8B; the 03-page-log mockup, 2026-12-07): "Log · 4 updates", the chartreuse
// "Add an update" bar (a clip for a photo or file, a plus to keep it), then each update on a hairline timeline, newest on
// top: its date in small mono capitals, its words (a box he can change), its photos whole and its files as chips, and a
// small x at the right of its date that asks in the popup before it goes (Starky, 2026-12-12). Lines the app wrote
// ("Started as a note", "Next phase: a shoot") sit on a solid dot; he can type over them and x them out like his own.
// Pure strings; ui/pages/page-log.js wires them.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { isImage, shownName } from './attachments.mjs';
import { entriesOf, shownStamp, updateCount } from './page-log.mjs';

const fileHtml = (name) => (isImage(name)
  ? `<a class="file-open log-photo" data-file="${esc(name)}" target="_blank" rel="noopener"><img data-file="${esc(name)}" alt="${esc(shownName(name))}"></a>`
  : `<a class="file-open log-file" data-file="${esc(name)}" target="_blank" rel="noopener">${icon('attach', 16)}<span>${esc(shownName(name))}</span></a>`);

// The bar to add an update. id: its box's id (a page's is log-words; a project's log has its own, as both can be on
// screen at once).
// words: what the empty bar says. Where two bars are on screen (a page docked in a project on the Mac, handoff 16) the
// page's says "Add an update to this page" and the project's "Add a project update", so they are never confused.
export const PAGE_BAR = 'Add an update to this page';
export const PROJECT_BAR = 'Add a project update';
export function addBarHtml(id = 'log-words', words = 'Add an update/context') {
  return `<form class="log-add" aria-label="${esc(words)}"><label class="visually-hidden" for="${id}">${esc(words)}</label>`
    + `<textarea id="${id}" class="log-words" rows="1" placeholder="${esc(words)}" enterkeyhint="done"></textarea>`
    + `<button type="button" class="log-clip" data-log="clip" aria-label="Add a photo or file to the update">${icon('attach', 18)}</button>`
    + `<input type="file" class="log-file-pick" multiple hidden aria-hidden="true" tabindex="-1">`
    + `<button type="submit" class="log-go" aria-label="Keep the update">${icon('add', 18)}</button><span class="log-picked"></span></form>`;
}

// One update on the timeline. i: its place in the file's log (what its x and its box change).
export function entryHtml(e, i) {
  const when = esc(shownStamp(e.at));
  const words = `<textarea class="log-text" data-entry="${i}" rows="1" aria-label="Update from ${when}" placeholder="${e.app ? 'Add your words' : 'No words'}">${esc(e.text)}</textarea>`;
  const drop = `<button type="button" class="log-drop" data-log="drop" data-entry="${i}" aria-label="Remove the update from ${when}">${icon('close', 14)}</button>`;
  return `<li class="log-entry${e.app ? ' app' : ''}"><div class="log-head"><p class="log-when">${when}</p>${drop}</div>${words}${e.files.map(fileHtml).join('')}</li>`;
}

// A page's log, or with project, a project's (the same log down the side of its wall; Starky, 2026-12-12).
export function logHtml(scrap, { project = false, bar } = {}) {
  const entries = entriesOf(scrap?.text);
  const n = updateCount(scrap?.text);
  return `<aside class="page-log${project ? ' project-log' : ''}" aria-label="${project ? 'Project log' : 'Log'}"><h3 class="sh">Log · ${n} ${n === 1 ? 'update' : 'updates'}</h3>${addBarHtml(project ? 'plog-words' : 'log-words', bar)}`
    + `${entries.length ? `<ol class="log-list">${entries.map((e, i) => entryHtml(e, i)).join('')}</ol>` : ''}</aside>`;
}

// Writing / Log: two tabs at the top of an open page where the log would sit under the writing (the phone, a small
// Mac window, a notebook's dock), so the log is one press away, never a scroll to the bottom (Starky, 2026-12-12).
// tab: the one shown, 'words' (the default) or 'log'.
export function pageTabsHtml(scrap, tab = 'words') {
  const on = tab === 'log' ? 'log' : 'words';
  const n = updateCount(scrap?.text);
  const one = (id, word) => `<button type="button" class="nb-tab" data-page-tab="${id}" aria-pressed="${id === on}">${word}</button>`;
  return `<div class="nb-switch page-tabs" role="group" aria-label="Show the page's">${one('words', 'Writing')}${one('log', n ? `Log · ${n}` : 'Log')}</div>`;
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
