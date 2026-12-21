// MAKE THIS A PROJECT (handoff item 22; Starky, 2026-12-20: "once an idea grows big enough, you could make it a project
// and then just move that page to that project and then make new pages within it"). One press on a note or page asks for
// the new project's name first (Starky, 2026-12-21), then: the project, the note moved into it and pinned there (so it is the first thing seen inside),
// its card on the main wall where the note was. From inside a project the old project keeps one plain row where the
// note was, "<name> · now its own project", which opens the new one (`now_project:` in its header). Nothing else in the
// old project changes. Pure; ui/pages/page-acts.js does the presses.
import { newId } from './ids.mjs';
import { inProject, isProject, nameOf, newProject } from './projects.mjs';
import { placeOf } from './order.mjs';
import { shownTitle } from './words.mjs';
import { MOST_TITLE, tidyTitle } from './titles.mjs';
import { addUpdate, joinLog, splitLog, wordsOfPage } from './page-log.mjs';

// The words on the row left behind.
export const nowOwnWords = (name) => `${name} · now its own project`;

// The row left in the old project: a plain note dated as the note was, so it sits where the note sat, in the same stage.
function rowFor(note, project, { date, random, from }) {
  const made = newId(date, random);
  const id = made === project.id ? `${made.slice(0, -1)}${made.endsWith('a') ? 'b' : 'a'}` : made; // never the project's id
  return { id, made: note.made, changed: note.changed, kind: 'note', title: nowOwnWords(nameOf(project)), shelf: note.shelf, sortedBy: 'you', pinned: note.pinned,
    movedOn: '', archived: '', became: [], becameNote: '', filedNote: '', from, place: placeOf(note), project: note.project, stage: note.stage ?? null,
    nowProject: project.id, files: [], captions: {}, text: '' }; // a title alone: a plain card, never set big
}

// The line a page's log gets (Starky, 2026-12-21: "the log should show a project is made"), marked as the app's own.
export const ownLine = (name) => `Made into a project: ${name}`;
const isOwnLine = (e) => e.app && e.text.startsWith('Made into a project: ');

// The page's text with that line written, dated now; a page with no log yet starts its log with it. A note that is not a
// page has no log, so its words stay as they are. offset: the device's clock, as getTimezoneOffset.
export function withOwnLine(note, name, date, offset) {
  return note.kind === 'page' ? addUpdate(note.text, { words: ownLine(name), app: true }, date, offset) : note.text;
}

// The text with that line taken out again (Undo); everything written since stays.
export function withoutOwnLine(text) {
  const { words, entries } = splitLog(text);
  const kept = entries.filter((e) => !isOwnLine(e));
  return kept.length === entries.length ? String(text ?? '') : joinLog(words, kept);
}

// The note's own title, or its first line; never from its log.
const titleOf = (note) => shownTitle({ ...note, text: wordsOfPage(note?.text) });

// { project, note, row }: the new project, the note now in it (pinned, a page's log saying so), and the row left behind
// (null when the note was on the main wall). name: what he called it (the note's own title when left out). null when there is nothing to do (no note, a project, no date).
export function ownProject(note, { name, date, random = Math.random, from = 'mac', offset } = {}) {
  if (!note || isProject(note) || !(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const inside = !!note.project;
  const project = newProject(tidyTitle(name) || titleOf(note), { date, random, from, place: inside ? null : placeOf(note), pinned: inside ? false : !!note.pinned });
  const moved = { ...inProject(note, project.id, date.toISOString()), pinned: true, text: withOwnLine(note, nameOf(project), date, offset) };
  return { project, note: moved, row: inside ? rowFor(note, project, { date, random, from }) : null };
}

// What the toast says once it is done.
export const ownSaid = (made) => `Now its own project: ${nameOf(made.project)}.`;

// The popup before it is done: it asks for the project's name (Starky, 2026-12-21: "it should ask you to name that
// project first"), the note's own title one press away under the box, and says what will happen. note: the note or page.
export function ownAsk(note) {
  const what = note?.kind === 'page' ? 'page' : 'note';
  const left = note?.project ? ' Its project keeps a row that opens the new one.' : '';
  const logged = what === 'page' ? ' Its log notes the day.' : '';
  const own = tidyTitle(titleOf(note));
  return { title: 'Name the new project', words: `This ${what} goes in it, pinned first.${logged}${left}`,
    field: { label: 'Name', placeholder: 'A name for the project', most: MOST_TITLE, oneLine: true, need: true },
    names: own ? { heading: `Or use the ${what}’s title`, items: [own] } : null, yes: 'Make it a project', no: 'Not now' };
}
