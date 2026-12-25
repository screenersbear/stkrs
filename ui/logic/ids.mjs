// A NEW SCRAP: its id (the time it was made, in UTC, plus four random letters so two devices never clash) and its
// first fields.
import { kindOf } from './words.mjs';
import { sorted } from './sort.mjs';

const pad = (n, size = 2) => String(n).padStart(size, '0');
const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';

// date: a Date. random: () => a number in [0, 1). Gives "20261202-140812-x7k2".
export function newId(date, random = Math.random) {
  const d = date;
  const stamp = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;
  let tail = '';
  for (let i = 0; i < 4; i += 1) tail += LETTERS[Math.floor(random() * LETTERS.length) % LETTERS.length];
  return `${stamp}-${tail}`;
}

// A scrap from words he just typed. from: phone or mac. kind: 'list' when he turned List on as he typed.
export function newScrap(text, { date, random = Math.random, from = 'mac', kind }) {
  const words = String(text ?? '').replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, '');
  const at = date.toISOString();
  return sorted({ id: newId(date, random), made: at, changed: at, kind: kindOf(words, kind), shelf: '', sortedBy: 'app', pinned: false,
    movedOn: '', archived: '', became: [], becameNote: '', from, text: words });
}

// The scrap after he edits its words: kind and shelf follow the words (unless placed by Mother or him).
export function edited(scrap, text, date) {
  if (text === scrap.text) return scrap;
  return sorted({ ...scrap, text, kind: kindOf(text, scrap.kind, scrap.kindBy === 'you'), changed: date.toISOString() });
}
