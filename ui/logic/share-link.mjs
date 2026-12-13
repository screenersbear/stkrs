// A NOTE AS A LINK: the note travels inside the link itself, after the #, so it is never stored anywhere online (the
// part after # never even reaches GitHub's servers). The link opens read.html on the phone site, which shows a
// read-only copy. Photos stay out (they would not fit in a link). Pure: ui/components/share.js squeezes the bytes
// when the browser can (deflate), ui/pages/read.js opens them again.
import { SITE } from './pair.mjs';
import { withLogWords } from './share-note.mjs';

export const MOST_LINK = 16000; // letters in the whole link: longer ones are offered as a PDF instead
const KINDS = ['note', 'points', 'list', 'page'];

// What goes in the link: short keys, so the link stays short. The log, when it goes, is written under the words.
export const payloadOf = (note) => JSON.stringify({ v: 1, t: note.title, w: withLogWords(note), k: note.kind, s: note.shelf, d: note.day });

// The note back from the link's words, or null when they are not a shared note.
export function noteOfPayload(text) {
  let got;
  try { got = JSON.parse(text); } catch { return null; }
  if (!got || got.v !== 1 || typeof got.t !== 'string' || typeof got.w !== 'string') return null;
  return {
    title: got.t.slice(0, 300),
    words: got.w,
    kind: KINDS.includes(got.k) ? got.k : 'note',
    shelf: typeof got.s === 'string' ? got.s.slice(0, 60) : 'Ideas',
    day: typeof got.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(got.d) ? got.d : '',
    photos: [],
    updates: [],
    part: 'both',
  };
}

// Bytes as base64url (letters safe in a link, no padding), and back. Bad letters give null.
export function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromBase64Url(code) {
  if (typeof code !== 'string' || !/^[A-Za-z0-9_-]*$/.test(code) || code.length % 4 === 1) return null;
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (code.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

// The link: read.html on the phone site, then "#1z." (squeezed) or "#1p." (plain) and the bytes.
export const linkOf = (bytes, squeezed, site = SITE) => `${site}read.html#1${squeezed ? 'z' : 'p'}.${toBase64Url(bytes)}`;

// From a link's # part: { squeezed, bytes }, or null when it is not a note's.
export function codeOfHash(hash) {
  const m = /^#?1([zp])\.([A-Za-z0-9_-]+)$/.exec(String(hash ?? '').trim());
  if (!m) return null;
  const bytes = fromBase64Url(m[2]);
  return bytes ? { squeezed: m[1] === 'z', bytes } : null;
}

export const fitsInLink = (link) => typeof link === 'string' && link.length <= MOST_LINK;
