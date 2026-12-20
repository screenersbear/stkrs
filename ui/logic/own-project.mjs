// MAKE THIS A PROJECT (handoff item 22; Starky, 2026-12-20: "once an idea grows big enough, you could make it a project
// and then just move that page to that project and then make new pages within it"). One press on a note or page: a new
// project named after its first line, the note moved into it and pinned there (so it is the first thing seen inside),
// its card on the main wall where the note was. From inside a project the old project keeps one plain row where the
// note was, "<name> · now its own project", which opens the new one (`now_project:` in its header). Nothing else in the
// old project changes. Pure; ui/pages/page-acts.js does the presses.
import { newId } from './ids.mjs';
import { inProject, isProject, nameOf, newProject } from './projects.mjs';
import { placeOf } from './order.mjs';
import { shownTitle } from './words.mjs';
import { wordsOfPage } from './page-log.mjs';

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

// { project, note, row }: the new project, the note now in it (pinned), and the row left behind (null when the note was
// on the main wall). null when there is nothing to do (no note, a project, no date).
export function ownProject(note, { date, random = Math.random, from = 'mac' } = {}) {
  if (!note || isProject(note) || !(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const inside = !!note.project;
  const name = shownTitle({ ...note, text: wordsOfPage(note.text) });
  const project = newProject(name, { date, random, from, place: inside ? null : placeOf(note), pinned: inside ? false : !!note.pinned });
  const moved = { ...inProject(note, project.id, date.toISOString()), pinned: true };
  return { project, note: moved, row: inside ? rowFor(note, project, { date, random, from }) : null };
}

// What the toast says once it is done.
export const ownSaid = (made) => `Now its own project: ${nameOf(made.project)}.`;
