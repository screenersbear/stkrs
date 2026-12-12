// SHARING, AS WORDS AND MARKUP: the three ways to share in the popup, and the read-only copy a link opens
// (read.html). Pure strings; ui/components/share.js and ui/pages/read.js use them.
import { escapeHtml as esc, pageHtml } from './markdown.mjs';
import { dotColor } from './dots.mjs';
import { dayWords } from './share-note.mjs';

// The three ways, as the popup shows them (ui/logic/ask-html.mjs picks).
export const SHARE_WAYS = Object.freeze([
  { id: 'pdf', label: 'PDF', words: 'The whole note on A4 pages, photos too.' },
  { id: 'card', label: 'Card', words: 'One picture of the note, ready to post or send.' },
  { id: 'link', label: 'Link', words: 'Opens a copy anyone can read. The words travel inside the link, never stored online. Photos stay out.' },
]);

// What the popup says when the files are ready: the title by way (a card that became a set says so), and the words
// by how many and where they go next (GOES).
export const readyTitle = (way, count) => (way === 'pdf' ? 'Your PDF is ready' : count > 1 ? `Your ${count} cards are ready` : 'Your card is ready');
export function readyWords(way, count, goes) {
  if (way === 'pdf') return `${count} ${count === 1 ? 'page' : 'pages'}. ${goes}`;
  return count > 1 ? `It did not fit on one card, so it is a set to swipe through, first one shown. ${goes}` : goes;
}
export const GOES = Object.freeze({
  sheet: { yes: 'Share', words: 'Send it, or save it to Photos or Files, from the share sheet.' },
  mac: { yes: 'Keep in Downloads', words: 'It goes in Downloads and opens in Preview, where the Share button is.' },
  download: { yes: 'Download', words: 'It downloads to this computer.' },
});

// The read-only copy a link opens: the shelf's dot and name, the title, the day, and the words set like a page.
export function readHtml(note) {
  if (!note) {
    return '<main class="read-card read-none"><h1 class="read-title">This link has no note in it</h1>'
      + '<p class="read-words">It may have been cut short when it was copied. Ask for the link again.</p></main>';
  }
  const day = dayWords(note.day);
  const body = pageHtml(note.words);
  return `<main class="read-card"><p class="read-shelf"><span class="read-dot" style="background:${esc(dotColor(note.shelf))}"></span>${esc(note.shelf)}</p>`
    + `<h1 class="read-title">${esc(note.title)}</h1>${day ? `<p class="read-day">${esc(day)}</p>` : ''}`
    + `${body ? `<div class="page-read read-words">${body}</div>` : ''}</main>`
    + '<p class="read-foot">Shared from STKRS</p>';
}
