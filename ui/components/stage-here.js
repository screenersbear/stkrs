// THE STAGE HE IS ON IN EACH PROJECT (item 29), kept on this device: going to a stage changes only what shows and where
// new things land, never a file. ui/logic/stages.mjs decides; this reads and keeps it in the page's own storage, which
// may be missing (a private window): then it lasts until the page closes.
import { hereKey, hereOf, inStage, pinnedAt, stagesOf } from '../logic/stages.mjs';
import { columnOf } from '../logic/stage-column.mjs';

const kept = new Map();
let visit = {}; // the project open now, and the stage it opened on: only a press takes him to another
const saved = (id) => {
  const here = () => kept.get(id) ?? (visit.id === id ? visit.start : '');
  try { return localStorage.getItem(hereKey(id)) ?? here(); } catch { return here(); }
};

export const hereIn = (project, scraps) => hereOf(project, scraps, saved(project.id));
// The same, and which stages hold something: what the stage line and a folder draw.
export const stageNow = (project, scraps) => ({ here: hereIn(project, scraps), holds: columnOf(project, scraps).map((s) => s.items.length > 0) });

// A project opened (null: left). Until he picks a stage it stays on the one it opened on, whatever is moved meanwhile.
export function visitStages(project, scraps) {
  visit = {};
  if (project) visit = { id: project.id, start: stagesOf(project)[hereIn(project, scraps)].start };
}

export function goToStage(project, i) {
  const start = stagesOf(project)[i]?.start;
  if (!start) return;
  kept.set(project.id, start);
  try { localStorage.setItem(hereKey(project.id), start); } catch { /* it lasts until the page closes */ }
}

// A note about to be saved, saying its stage: put in a project just now, it lands in the stage he is on there. A note
// already in it never loses its stage to an older copy of itself (one still open while its stage was deleted).
// was: the note as last saved, if any.
export function placed(note, was, scraps) {
  const project = note.project && note.kind !== 'project' ? scraps.find((s) => s.id === note.project && s.kind === 'project') : null;
  if (!project || pinnedAt(note, stagesOf(project)) >= 0) return note;
  if (was?.project === note.project) return was.stage ? { ...note, stage: was.stage } : note;
  return inStage(note, project, hereIn(project, scraps));
}
