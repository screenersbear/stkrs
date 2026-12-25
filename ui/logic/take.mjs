// TAKE IT TO A NEW NOTE OR PAGE (handoff 24). He highlights some words in an open note or page, presses the small plus
// beside them, and picks Note or Page: a new one with those words. It lands where the one he was in lives (the same
// project, so its current stage, or the main wall) and on its shelf. The words stay where they were too. The new one has a
// small link back to where its words were (Starky, 2026-12-24: "Add a small link back"; `taken_from:`).
// Pure: ui/components/take-plus.js shows the plus and the popup.
import { newScrap } from './ids.mjs';
import { escapeHtml as esc } from './markdown.mjs';
import { wordsOfPage } from './page-log.mjs';
import { rowName } from './words.mjs';

// The words he highlighted, tidy: Windows line ends and no-break spaces made plain, blank edges off.
export const takenWords = (text) => String(text ?? '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();

// The new note or page. source: the open note, page or project. kind: 'page', or a note (its words pick note or
// checklist, as when he types). Gives null when there are no words to take.
export function takeTo(source, text, kind, { date, random = Math.random, from = 'mac' } = {}) {
  const words = takenWords(text);
  if (!source || !words) return null;
  const made = newScrap(words, { date, random, from, kind: kind === 'page' ? 'page' : undefined });
  const inProject = source.kind === 'project';
  const project = inProject ? source.id : source.project || '';
  return { ...made, takenFrom: source.id, project, ...(inProject ? {} : { shelf: source.shelf, sortedBy: source.sortedBy }) };
}

// The link, under the title: "Taken from Harbor call". '' when that note is not there any more.
export function takenHtml(note, scraps) {
  const from = note?.takenFrom && (scraps ?? []).find((s) => s.id === note.takenFrom);
  if (!from) return '';
  const name = rowName({ ...from, text: wordsOfPage(from.text) }) || 'a note';
  return `<p class="taken-from">Taken from <button type="button" class="b-text" data-act="to-source">${esc(name)}</button></p>`;
}

// The popup: two big choices, and Cancel (handoff 25: every ask has a way out).
export const takeAsk = () => ({ title: 'Take this to a new', words: 'The words stay here too.',
  picks: [{ id: 'note', label: 'Note' }, { id: 'page', label: 'Page' }], yes: '', no: 'Cancel' });

// What the line at the bottom says once it is made.
export const takeSaid = (kind) => (kind === 'page' ? 'Made a page' : 'Made a note');
