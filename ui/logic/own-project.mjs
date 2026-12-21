// MAKE THIS A PROJECT (handoff item 22; Starky, 2026-12-20: "once an idea grows big enough, you could make it a project
// and then just move that page to that project and then make new pages within it"). One press on a note or page asks for
// the new project's name first (Starky, 2026-12-21), then makes the project, its card on the main wall.
// WHERE IT STARTED (handoff 26, Starky, 2026-12-21: "what if the new pinned note said, 'Where it started:' and then had
// the name of the last note after it. and it was just the same note in that other project or wherever it came from?"):
// the note stays exactly where it was. The project keeps its id and name (`started_from:`, `started_name:`) and shows
// "Where it started" on top; the note keeps the project's (`became_project:`) and says "Became a project"
// (ui/logic/project-html.mjs). Pure; ui/pages/page-acts.js does the presses.
import { isProject, nameOf, newProject } from './projects.mjs';
import { placeOf } from './order.mjs';
import { shownTitle } from './words.mjs';
import { MOST_TITLE, tidyTitle } from './titles.mjs';
import { addUpdate, joinLog, splitLog, wordsOfPage } from './page-log.mjs';

// The line a page's log gets (Starky, 2026-12-21: "the log should show a project is made"), marked as the app's own.
export const ownLine = (name) => `Made into a project: ${name}`;
const isOwnLine = (e) => e.app && e.text.startsWith('Made into a project: ');

// The page's text with that line written, dated now; a page with no log yet starts its log with it. A note that is not a
// page has no log, so its words stay as they are. offset: the device's clock, as getTimezoneOffset.
export function withOwnLine(note, name, date, offset) {
  return note.kind === 'page' ? addUpdate(note.text, { words: ownLine(name), app: true }, date, offset) : note.text;
}

// The text with that line taken out again (Undo): the newest one (for that name, when given); an older project's line and
// everything written since stay.
export function withoutOwnLine(text, name) {
  const { words, entries } = splitLog(text);
  const at = entries.findIndex((e) => isOwnLine(e) && (name === undefined || e.text === ownLine(name)));
  return at < 0 ? String(text ?? '') : joinLog(words, entries.filter((_, i) => i !== at));
}

// The note's own title, or its first line; never from its log.
const titleOf = (note) => shownTitle({ ...note, text: wordsOfPage(note?.text) });

// { project, note }: the new project, which remembers the note, and the note, where it was, marked with the project (a
// page's log saying so). name: what he called it (the note's own title when left out). null when there is nothing to
// do (no note, a project, no date).
export function ownProject(note, { name, date, random = Math.random, from = 'mac', offset } = {}) {
  if (!note || isProject(note) || !(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const made = newProject(tidyTitle(name) || titleOf(note), { date, random, from, place: note.project ? null : placeOf(note) });
  const project = { ...made, startedFrom: note.id, startedName: titleOf(note) };
  return { project, note: { ...note, becameProject: project.id, changed: date.toISOString(), text: withOwnLine(note, nameOf(project), date, offset) } };
}

// The note as it was before (Undo): made.note's project mark and log line gone, an earlier project's mark back (was:
// the note before the press); whatever was written since stays.
export const notOwn = (note, made, was, now) => ({ ...note, becameProject: was?.becameProject ?? '', text: withoutOwnLine(note.text, made.project.title), changed: now });

// What the toast says once it is done.
export const ownSaid = (made) => `Now its own project: ${nameOf(made.project)}.`;

// The popup before it is done: it asks for the project's name (Starky, 2026-12-21: "it should ask you to name that
// project first"), the note's own title one press away under the box, and says what will happen. note: the note or page.
export function ownAsk(note) {
  const what = note?.kind === 'page' ? 'page' : 'note';
  const logged = what === 'page' ? ' Its log notes the day.' : '';
  const own = tidyTitle(titleOf(note));
  return { title: 'Name the new project', words: `This ${what} stays where it is; the project starts with a link back to it.${logged}`,
    field: { label: 'Name', placeholder: 'A name for the project', most: MOST_TITLE, oneLine: true, need: true },
    names: own ? { heading: `Or use the ${what}’s title`, items: [own] } : null, yes: 'Make it a project', no: 'Not now' };
}
