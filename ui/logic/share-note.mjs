// WHAT A SHARED NOTE CARRIES (Starky, 2026-12-12: "add a share button ... pdf, a shareable card ... or a link"): its
// title, its words, its shelf and its day, and its photos with their captions. A page's log stays out: only his
// writing is shared. Pure; ui/components/share.js makes the PDF, the card and the link from it.
import { shownTitle, titleOf } from './words.mjs';
import { wordsOfPage } from './page-log.mjs';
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

// The note as shared: { title, words, kind, shelf, day (YYYY-MM-DD), photos: [{ name, caption }] }.
export function sharedNote(scrap) {
  const photos = (scrap?.files ?? []).filter(isImage).map((name) => ({ name, caption: scrap.captions?.[name] ?? '' }));
  return {
    title: shownTitle(scrap) || 'A note',
    words: wordsUnderTitle(scrap),
    kind: KINDS.includes(scrap?.kind) ? scrap.kind : 'note',
    shelf: String(scrap?.shelf || 'Ideas'),
    day: /^\d{4}-\d{2}-\d{2}/.test(String(scrap?.made ?? '')) ? String(scrap.made).slice(0, 10) : '',
    photos,
  };
}

// The day as words: "12 December 2026" ('' for none or a day that can't be read).
export function dayWords(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day ?? ''));
  if (!m) return '';
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const month = months[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : '';
}

// A name shareFileName could have made: letters, digits, spaces, _ and -, then .pdf or .jpg (the engine keeps only these).
export const isShareName = (name) => typeof name === 'string' && /^[\w -]{1,60}\.(pdf|jpg)$/.test(name) && !/^[ .-]/.test(name);

// A file name for the PDF or the card: the title's first words, plain letters only, then the ending.
export function shareFileName(note, ending) {
  const words = String(note?.title ?? '').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().split(/\s+/).filter(Boolean).slice(0, 6).join(' ');
  return `${words.slice(0, 60).trim() || 'STKRS note'}.${ending}`;
}
