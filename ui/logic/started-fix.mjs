// THE PROJECTS ITEM 22 MADE, TURNED INTO ITEM 26's (Starky, 2026-12-21). Item 22 moved the note into its new project,
// pinned, and left a row "<name> · now its own project" (`now_project:`) where it had been inside an old project. Item
// 26 leaves the note where it was. This finds those projects and puts each note back: into the old project and stage
// the row marks (or onto the main wall when there is no row, pinned as the project card was), with `became_project:`
// on the note, `started_from:`/`started_name:` on the project, and the row gone. Nothing else in a project changes.
// Pure; bin/where-it-started.mjs reads and writes the files.
import { splitLog, wordsOfPage } from './page-log.mjs';
import { shownTitle } from './words.mjs';

const ITEM_22 = '2026-12-20'; // item 22 was built that day: no project before it was made by it
const nameOfNote = (note) => shownTitle({ ...note, text: wordsOfPage(note.text) });
const saysMade = (note, name) => note.kind === 'page' && splitLog(note.text).entries.some((e) => e.app && e.text === `Made into a project: ${name}`);

// How sure we are that this note is the one the project was made from (0: not it).
function signs(note, project) {
  if (note.kind === 'project' || note.project !== project.id || !note.pinned || !(note.made < project.made)) return 0;
  return [saysMade(note, project.title), note.changed === project.made, nameOfNote(note) === project.title].filter(Boolean).length;
}

// The note a project was made from, or null.
function startOf(project, scraps) {
  const best = scraps.map((s) => ({ s, n: signs(s, project) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.s.made.localeCompare(b.s.made));
  return best[0]?.s ?? null;
}

// { save: scraps to write, remove: ids to delete, moved: how many notes went back }. now: an ISO time, so the sync
// sends the change on.
export function untangle(scraps, now) {
  const all = Array.isArray(scraps) ? scraps.filter(Boolean) : [];
  const save = [];
  const remove = [];
  for (const project of all.filter((p) => p.kind === 'project' && !p.startedFrom && p.made >= ITEM_22)) {
    const note = startOf(project, all);
    if (!note) continue;
    const row = all.find((r) => r.nowProject === project.id && r.kind !== 'project' && r.id !== note.id);
    save.push({ ...note, project: row ? row.project : '', stage: row ? row.stage : null, pinned: row ? row.pinned : project.pinned, becameProject: project.id, changed: now });
    save.push({ ...project, startedFrom: note.id, startedName: nameOfNote(note), changed: now });
    if (row) remove.push(row.id);
  }
  return { save, remove, moved: save.length / 2 };
}
