// FILE NAMES HE CAN READ (Starky, 2026-12-03: the notes folder opens in any notes app, Obsidian included, with nothing
// to convert). A new note's file is named by its first words, then its id: "Summoning sickness 20261205-100002-abcd.md".
// The name is set once, when the file is first written, and never changes after (a renamed file would look like a
// new note to the phone). Only letters, digits and a few plain marks go in, so the name is safe on the Mac, in git and
// on GitHub. Notes made before 6 December 2026 keep their "<id>.md" names until he says to rename them.
import { FOLDER } from './scrap-format.mjs';
import { titleOf } from './words.mjs';

export const MOST = 50; // letters of words at most, cut at a space

// The first words, cleaned: accents taken off, anything but letters, digits and . , ( ) & + ' - dropped.
export function wordsForName(text) {
  const plain = titleOf(text, 200).normalize('NFD').replace(/[̀-ͯ]/g, '');
  const kept = plain.replace(/[^A-Za-z0-9 .,()&+'-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[.\s-]+|[.\s]+$/g, '');
  if (kept.length <= MOST) return kept;
  const cut = kept.slice(0, MOST + 1);
  const space = cut.lastIndexOf(' ');
  return (space > 10 ? cut.slice(0, space) : kept.slice(0, MOST)).replace(/[.,\s]+$/, '');
}

// The file name for a scrap that has no file yet.
export function fileNameFor(scrap) {
  const words = wordsForName(scrap?.kind === 'project' ? scrap.title : scrap?.text); // a project's file is named by its name
  return words ? `${words} ${scrap.id}.md` : `${scrap?.id}.md`;
}

export const pathFor = (scrap) => `${FOLDER}/${fileNameFor(scrap)}`;

// A file's path as it goes in a GitHub address: each part encoded, the slashes kept.
export const pathInUrl = (path) => String(path ?? '').split('/').map(encodeURIComponent).join('/');

// The one-time renaming of the older "<id>.md" files (only when he says so): [{ from, to }] for each file still named
// by its id alone whose note has words to name it by. files: [{ name, scrap }]. A name already taken is left alone.
export function renamesFor(files) {
  const taken = new Set((files ?? []).map((f) => f.name));
  const out = [];
  for (const { name, scrap } of files ?? []) {
    if (!scrap?.id || name !== `${scrap.id}.md`) continue;
    const to = fileNameFor(scrap);
    if (to === name || taken.has(to)) continue;
    taken.add(to);
    out.push({ from: name, to });
  }
  return out;
}
