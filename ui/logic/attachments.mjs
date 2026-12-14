// PHOTOS AND FILES ON A NOTE (Starky, 2026-12-06: "add the ability to add a photo or other file"). A note lists its
// files in its own header (`files:`, ui/logic/scrap-format.mjs), and each file sits beside the notes in his private
// sync repo, in `stkrs/files/` (on the Mac, ~/Documents/STKRS/stkrs/files). Never in the public code repo. A file's
// stored name starts with its note's id and a number, then its own name made safe: 20261206-191000-abcd-1-beach.jpg.
// A photo is made smaller before it is kept (2000px on its long side, as a JPEG), so the repo stays light; any other
// file is kept as it is, up to MOST_BYTES. Pure strings and numbers; ui/components/attach.js does the reading.
import { escapeHtml as esc } from './markdown.mjs';

export const FILES = 'stkrs/files';
export const MOST_BYTES = 20 * 1024 * 1024; // the biggest file kept (a photo is made smaller first)
export const MOST_FILES = 20; // on one note
export const LONG_SIDE = 2000; // a photo's longest side once kept, in px
const NAME = /^[0-9]{8}-[0-9]{6}-[a-z0-9]{4}-[0-9]{1,3}-[a-z0-9][a-z0-9._-]{0,79}$/;
const IMAGES = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf',
  txt: 'text/plain; charset=utf-8', md: 'text/markdown; charset=utf-8', mp4: 'video/mp4', mov: 'video/quicktime', mp3: 'audio/mpeg', m4a: 'audio/mp4' };

// A file's own name, safe in a path and in a header line: no folders, lower case, letters, digits, dots and dashes.
export function safeName(name) {
  const base = String(name ?? '').split(/[\\/]/).pop().toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
  const clean = base.replace(/[^a-z0-9._-]+/g, '-').replace(/-{2,}/g, '-').replace(/^[-.]+|[-.]+$/g, '').replace(/\.{2,}/g, '.');
  if (!clean) return 'file';
  const dot = clean.lastIndexOf('.');
  if (dot <= 0) return clean.slice(0, 60);
  return `${clean.slice(0, Math.min(dot, 50)).replace(/[-.]+$/, '')}${clean.slice(dot, dot + 11)}`; // never empty: it starts with a letter or digit
}

export const isFileName = (name) => typeof name === 'string' && NAME.test(name) && !name.includes('..');
export const extOf = (name) => { const m = /\.([a-z0-9]{1,10})$/.exec(String(name ?? '').toLowerCase()); return m ? m[1] : ''; };
export const isImage = (name) => IMAGES.has(extOf(name));
export const typeOf = (name) => TYPES[extOf(name)] ?? 'application/octet-stream';
export const pathOfFile = (name) => `${FILES}/${name}`;
// The name he sees: the stored name without the note's id and number in front.
export const shownName = (name) => String(name ?? '').replace(/^[0-9]{8}-[0-9]{6}-[a-z0-9]{4}-[0-9]{1,3}-/, '');

// The next free number on a note (1, 2, ...), so two files of the same name never clash.
export function nextNumber(scrap) {
  const used = (scrap?.files ?? []).map((n) => Number(/^[0-9]{8}-[0-9]{6}-[a-z0-9]{4}-([0-9]{1,3})-/.exec(n)?.[1] ?? 0));
  return Math.max(0, ...used) + 1;
}

// The stored name for a file he picked. A photo made smaller is kept as a JPEG (asJpeg).
export function storedName(scrap, original, { asJpeg = false, number = nextNumber(scrap) } = {}) {
  let name = safeName(original);
  if (asJpeg) name = `${name.replace(/\.[a-z0-9]{1,10}$/, '')}.jpg`; // a safe name always has words before its dot
  return `${scrap.id}-${number}-${name}`;
}

// The size a photo is drawn at: as it is when it fits, else scaled down to LONG_SIDE on its longest side.
export function fitSize(width, height, most = LONG_SIDE) {
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  const scale = Math.min(1, most / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

// Whether a picked file can be kept: { ok } or { ok: false, why }.
export function checkFile({ size = 0, name = '' } = {}, scrap = null) {
  if ((scrap?.files?.length ?? 0) >= MOST_FILES) return { ok: false, why: `A note holds ${MOST_FILES} files at most.` };
  if (!(Number(size) > 0)) return { ok: false, why: `${name || 'That file'} is empty.` };
  if (size > MOST_BYTES) return { ok: false, why: `${name || 'That file'} is over 20 MB, too big to keep here.` };
  return { ok: true };
}

export function withFile(scrap, name, now) {
  if (!isFileName(name) || scrap.files?.includes(name)) return scrap;
  return { ...scrap, files: [...(scrap.files ?? []), name], changed: now };
}
export function withoutFile(scrap, name, now) {
  if (!scrap.files?.includes(name)) return scrap;
  return { ...scrap, files: scrap.files.filter((n) => n !== name), changed: now };
}

// The title for a note with no words, only files: "Photo" or the first file's name.
export const filesTitle = (scrap) => (scrap?.files?.length ? (isImage(scrap.files[0]) ? 'Photo' : shownName(scrap.files[0])) : '');

const fileLine = (name) => `<span class="file-name">${esc(shownName(name))}</span>`;

// On a card: the first photo (a fixed 4:3 box, so the wall never jumps as it loads), its caption if it has one
// (caption(name) gives the words, ui/logic/captions.mjs), and one line naming the rest.
export function cardFilesHtml(scrap, caption = () => '') {
  const files = scrap?.files ?? [];
  if (!files.length) return '';
  const photo = files.find(isImage);
  const rest = files.filter((n) => n !== photo);
  const more = rest.length === 1 ? fileLine(rest[0]) : rest.length ? `<span class="file-name">${rest.length} more files</span>` : '';
  const words = photo ? caption(photo) : '';
  return `${photo ? `<img class="card-photo" data-file="${esc(photo)}" alt="">` : ''}${words ? `<p class="card-caption">${esc(words)}</p>` : ''}${more ? `<p class="card-files">${more}</p>` : ''}`;
}

// In the open note: every photo whole and every file as a link, each with a Remove button. captionHtml(name) gives
// what goes under a photo (its caption box, ui/logic/captions.mjs).
export function noteFilesHtml(scrap, captionHtml = () => '') {
  const files = scrap?.files ?? [];
  if (!files.length) return '';
  const one = (name) => `<li class="note-file${isImage(name) ? ' is-photo' : ''}">`
    + `<a class="file-open" data-file="${esc(name)}" target="_blank" rel="noopener">${isImage(name) ? `<img data-file="${esc(name)}" alt="${esc(shownName(name))}">` : fileLine(name)}</a>`
    + `${isImage(name) ? captionHtml(name) : ''}<button type="button" class="b-second file-drop" data-act="unfile" data-file="${esc(name)}" aria-label="Remove ${esc(shownName(name))}">Remove</button></li>`;
  return `<ul class="note-files" aria-label="Photos and files">${files.map(one).join('')}</ul>`;
}

// Under the jot bar: the files picked for the note being written, each with a way to take it off again.
export function pickedHtml(picked) {
  if (!picked?.length) return '';
  return picked.map((p, i) => `<span class="picked">${esc(p.name)}<button type="button" data-unpick="${i}" aria-label="Take off ${esc(p.name)}">×</button></span>`).join('');
}
