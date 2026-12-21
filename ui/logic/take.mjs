// TAKE IT TO A NEW NOTE OR PAGE (handoff 24). He highlights some words in an open note or page, presses the small plus
// beside them, and picks Note or Page: a new one with those words. It lands where the one he was in lives (the same
// project, so its current stage, or the main wall); the words stay where they were too, and nothing links the two.
// Pure: ui/components/take-plus.js shows the plus and the popup.
import { newScrap } from './ids.mjs';

// The words he highlighted, tidy: Windows line ends and no-break spaces made plain, blank edges off.
export const takenWords = (text) => String(text ?? '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();

// The new note or page. source: the open note, page or project. kind: 'page', or a note (its words pick note or
// checklist, as when he types). Gives null when there are no words to take.
export function takeTo(source, text, kind, { date, random = Math.random, from = 'mac' } = {}) {
  const words = takenWords(text);
  if (!source || !words) return null;
  const made = newScrap(words, { date, random, from, kind: kind === 'page' ? 'page' : undefined });
  const project = source.kind === 'project' ? source.id : source.project || '';
  return project ? { ...made, project } : made;
}

// The popup: two big choices, and Cancel (handoff 25: every ask has a way out).
export const takeAsk = () => ({ title: 'Take this to a new', words: 'The words stay here too.',
  picks: [{ id: 'note', label: 'Note' }, { id: 'page', label: 'Page' }], yes: '', no: 'Cancel' });

// What the line at the bottom says once it is made.
export const takeSaid = (kind) => (kind === 'page' ? 'Made a page' : 'Made a note');
