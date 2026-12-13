// WHAT A SHARED NOTE CARRIES (Starky, 2026-12-12: "add a share button ... pdf, a shareable card ... or a link"): its
// title, its words, its shelf and its day, and its photos with their captions. A page with a log asks first what goes
// (Starky, 2026-12-13: "when you hit share first ask what to export: the page + log, just the page, or just the log,
// and then the export format"): the log is every update, his and the app's, each with its day, words and photos.
// Pure; ui/components/share.js makes the PDF, the card and the link from it.
import { shownTitle, titleOf } from './words.mjs';
import { entriesOf, shownStamp, wordsOfPage } from './page-log.mjs';
import { isImage } from './attachments.mjs';

const KINDS = ['note', 'points', 'list', 'page'];

// The words under the title. With his own title every line is shared; without one the first line is the title, so
// it is not shown twice. A checklist that starts with an item is called "Checklist" and keeps every item.
export function wordsUnderTitle(scrap) {
  const text = String((scrap?.kind === 'page' ? wordsOfPage(scrap?.text) : scrap?.text) ?? '').replace(/\r\n?/g, '\n');
  if (scrap?.title) return text.trim();
  const title = shownTitle(scrap);
  const lines = text.split('\n');
  const first = lines.findIndex((l) => l.trim());
  if (first < 0 || titleOf(lines[first]) !== title) return text.trim();
  return lines.slice(first + 1).join('\n').trim();
}

// A page's log as shared, newest first: [{ when ("7 Dec · 9:12"), words, photos: [names] }]. Every update with words
// or a photo, the app's own lines ("Next phase: Shoot") too; other files are named nowhere. Only a page has a log.
export function logUpdates(scrap) {
  if (scrap?.kind !== 'page') return [];
  return entriesOf(scrap?.text)
    .filter((e) => e.text || e.files.some(isImage))
    .map((e) => ({ when: shownStamp(e.at), words: e.text, photos: e.files.filter(isImage) }));
}

// What can go, asked first on a page with a log: the page and its log, just the page, or just the log.
export const PARTS = Object.freeze(['both', 'page', 'log']);
export const hasLog = (scrap) => logUpdates(scrap).length > 0;

// The words with the log written under them, for the card and the link (the PDF sets the log out on its own): a Log
// heading, then each update's day as a small heading and its words. No log: the words alone.
export function withLogWords(note) {
  const words = String(note?.words ?? '');
  const log = (note?.updates ?? []).filter((u) => u.words).map((u) => `### ${u.when}\n${u.words}`);
  if (!log.length) return words;
  return `${words}${words ? '\n\n' : ''}## Log\n\n${log.join('\n\n')}`;
}

// The newest `most` update photos for the card's strip, set oldest to newest, left to right, like frames on a roll:
// { frames: [{ name, when }], more: how many were left out }.
export function stripOf(updates, most = 3) {
  // Newest first all through: the newest update first, and in each update its last photo first.
  const all = (updates ?? []).flatMap((u) => [...u.photos].reverse().map((name) => ({ name, when: u.when.split(' · ')[0] })));
  return { frames: all.slice(0, most).reverse(), more: Math.max(0, all.length - most) };
}

// Every update photo, oldest to newest, for the card's photo cards: [{ name, when ("7 Dec") }].
export const framesOf = (updates) => stripOf(updates, Infinity).frames;

// A list cut into runs of n (the last one shorter): four photos to a card.
export function chunksOf(list, n) {
  const out = [];
  for (let i = 0; i < (list ?? []).length; i += Math.max(1, n)) out.push(list.slice(i, i + Math.max(1, n)));
  return out;
}

// The note as shared: { title, words, kind, shelf, day (YYYY-MM-DD), photos: [{ name, caption }], updates, part }.
// part (PARTS): 'page' leaves the log out, 'log' leaves the writing and its photos out; anything else keeps both.
export function sharedNote(scrap, part = 'both') {
  const only = PARTS.includes(part) ? part : 'both';
  const photos = (scrap?.files ?? []).filter(isImage).map((name) => ({ name, caption: scrap.captions?.[name] ?? '' }));
  return {
    title: shownTitle(scrap) || 'A note',
    words: only === 'log' ? '' : wordsUnderTitle(scrap),
    kind: KINDS.includes(scrap?.kind) ? scrap.kind : 'note',
    shelf: String(scrap?.shelf || 'Ideas'),
    day: /^\d{4}-\d{2}-\d{2}/.test(String(scrap?.made ?? '')) ? String(scrap.made).slice(0, 10) : '',
    photos: only === 'log' ? [] : photos,
    updates: only === 'page' ? [] : logUpdates(scrap),
    part: only,
  };
}

// The day as words: "12 December 2026" ('' for none or a day that can't be read).
// The heading on a card of log photos: the same name the PDF and the page give the log.
export const logHeading = (i) => (i === 0 ? 'Log' : 'Log, continued');

export function dayWords(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day ?? ''));
  if (!m) return '';
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const month = months[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : '';
}

// A name shareFileName could have made: letters, digits, spaces, _ and -, then .pdf or .jpg (the engine keeps only these).
export const isShareName = (name) => typeof name === 'string' && /^[\w -]{1,60}\.(pdf|jpg)$/.test(name) && !/^[ .-]/.test(name);

// A file name for the PDF or the card: the title's first words, plain letters only, then the ending. Just the log
// says so: "Pier day log.pdf".
export function shareFileName(note, ending) {
  const words = String(note?.title ?? '').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().split(/\s+/).filter(Boolean).slice(0, 6).join(' ');
  const name = words.slice(0, note?.part === 'log' ? 50 : 54).trim() || 'STKRS note';
  return `${name}${note?.part === 'log' ? ' log' : ''}.${ending}`;
}

// The names of a set of cards: one card keeps the plain name; a set is numbered in order ("Pier day 1.jpg", ...).
export function cardNames(note, count) {
  const name = shareFileName(note, 'jpg');
  if (!(count > 1)) return [name];
  return Array.from({ length: count }, (_, i) => name.replace(/\.jpg$/, ` ${i + 1}.jpg`));
}
