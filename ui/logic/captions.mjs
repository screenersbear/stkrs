// A CAPTION ON A PHOTO (Starky, 2026-12-07: "when you add an image to a sticker that already had other notes, allow
// the user to put a caption on it, something relating directly to it"). A caption is one line that belongs to one
// photo. In the note's file it is a header line of its own, named by the photo's number, so it reads plainly by hand,
// by Mother and in any notes app:
//
//   files: 20261207-101500-abcd-1-pier.jpg, 20261207-101500-abcd-2-roll.jpg
//   caption_2: The second roll, after the rain
//
// In the app a note keeps them as { stored file name: words }. Pure strings; ui/pages/scrap.js asks for one.
import { isImage, shownName } from './attachments.mjs';
import { escapeHtml as esc } from './markdown.mjs';

export const MOST_CAPTION = 200; // letters in one caption
const KEY = /^caption_([0-9]{1,3})$/;
const one = (value) => String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/^-{3,}/, '').trim().slice(0, MOST_CAPTION);

// A stored file's number on its note (1, 2, ...), or 0 when the name has none.
export const numberOf = (name) => Number(/^[0-9]{8}-[0-9]{6}-[a-z0-9]{4}-([0-9]{1,3})-/.exec(String(name ?? ''))?.[1] ?? 0);

// The captions kept: only for files on the note, each one line, empty ones left out.
export function tidyCaptions(raw, files = []) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const name of files) {
    const words = one(raw[name]);
    if (words) out[name] = words;
  }
  return out;
}

// From the header read back: every caption_N line, joined to the file with that number.
export function captionsFromHead(head, files = []) {
  const byNumber = {};
  for (const [key, value] of Object.entries(head ?? {})) {
    const m = KEY.exec(key);
    if (m) byNumber[Number(m[1])] = value;
  }
  const out = {};
  for (const name of files) if (byNumber[numberOf(name)] !== undefined) out[name] = byNumber[numberOf(name)];
  return tidyCaptions(out, files);
}

// The header lines for a note's captions, in the order of its files: [['caption_2', 'The second roll'], ...].
export const captionLines = (scrap) => (scrap?.files ?? [])
  .filter((name) => one(scrap.captions?.[name]) && numberOf(name) > 0)
  .map((name) => [`caption_${numberOf(name)}`, one(scrap.captions[name])]);

export const captionOf = (scrap, name) => one(scrap?.captions?.[name]);

// The note with that photo's caption set (empty words take it off). Unchanged when nothing changes.
export function withCaption(scrap, name, words, now) {
  if (!scrap?.files?.includes(name)) return scrap;
  const text = one(words);
  if (text === captionOf(scrap, name)) return scrap;
  const captions = { ...(scrap.captions ?? {}) };
  if (text) captions[name] = text;
  else delete captions[name];
  return { ...scrap, captions, changed: now };
}

// The photos he has just added that the popup offers a caption for: only when the note already had words.
export function photosToCaption(before, after) {
  if (!String(before?.text ?? '').trim()) return [];
  const had = new Set(before?.files ?? []);
  return (after?.files ?? []).filter((name) => !had.has(name) && isImage(name));
}

// Every caption on the note, for search.
export const captionWords = (scrap) => Object.values(scrap?.captions ?? {}).join(' ');

// In the open note, under a photo: a box for its caption, wrapping like a checklist item. Shown when the photo has a
// caption or the note has words of its own (a note of only a photo is the photo).
export function captionFieldHtml(scrap, name) {
  const words = captionOf(scrap, name);
  if (!words && !String(scrap?.text ?? '').trim()) return '';
  return `<textarea class="file-caption" rows="1" maxlength="${MOST_CAPTION}" data-caption="${esc(name)}" aria-label="Caption for ${esc(shownName(name))}" placeholder="Add a caption">${esc(words)}</textarea>`;
}
