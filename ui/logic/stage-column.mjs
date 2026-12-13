// A PROJECT'S STAGES COLUMN (handoff item 10, Starky, 2026-12-12: "stages are project-wide, the log is per page"). One
// timeline down the right of a project, in place of the project log and Life of the project: newest stage on top, and
// under each stage what came in while it was current, newest first: notes and pages (when they were made), each page
// update, and the project's own updates (kept in the project's file, as before). The automatic "Next stage: X" lines
// that New stage used to write are hidden: the stage headings mark those moments. Pure; stage-column-html.mjs draws it.
import { entriesOf, timeOf } from './page-log.mjs';
import { spanWords, stageAt, thingsOf } from './stages.mjs';
import { tidyStages } from './stage-line.mjs';
import { stageOfThing } from './stage-pin.mjs';

const MINUTE = 60000;

// The line New stage wrote before this item, "Next stage: Shoot". Kept in the file, never shown.
export const isStageLine = (entry) => !!entry?.app && /^Next stage:/.test(entry.text ?? '');

// The stages to draw: his, or with none, one "Started" from the day the project began.
export const stagesOf = (project) => {
  const stages = tidyStages(project?.stages);
  return stages.length ? stages : [{ name: 'Started', start: project?.made ?? '' }];
};

// The project's own updates, each with its place in the file's log (index) and its moment (at, ms; NaN if the stamp
// cannot be read). The hidden stage lines are left out.
export function projectUpdatesOf(project) {
  return entriesOf(project?.text).map((entry, index) => ({ type: 'update', index, entry, at: timeOf(entry.at) }))
    .filter((u) => !isStageLine(u.entry));
}

// The column: newest stage first, each { i, name, start, end, now, span, items } with items newest first. A thing is
// { type: 'thing', id, kind, shelf, line, at }; an update as in projectUpdatesOf. An update whose date cannot be read
// sits in the current stage.
export function columnOf(project, scraps) {
  if (!project) return [];
  const list = stagesOf(project);
  const last = list.length - 1;
  const things = thingsOf(scraps ?? [], project).map((t) => ({ type: 'thing', ...t }));
  const items = [...things, ...projectUpdatesOf(project)];
  // An update's stamp keeps only the minute, so one written in the minute a stage began belongs to that stage.
  const minute = (item) => (item.type === 'update' || item.kind === 'update' ? item.at + MINUTE - 1 : item.at);
  const notes = new Map((scraps ?? []).map((s) => [s.id, s])); // a pinned note and its updates sit in its stage (item 13)
  const pins = tidyStages(project.stages).length ? list : [];
  const stageOf = (item) => stageOfThing(item, Number.isFinite(item.at) ? stageAt(list, minute(item)) : last, pins, notes);
  const newest = (a, b) => (Number.isFinite(b.at) ? b.at : Infinity) - (Number.isFinite(a.at) ? a.at : Infinity);
  return list.map((s, i) => {
    const end = list[i + 1]?.start ?? '';
    return { i, name: s.name, start: s.start, end, now: i === last, span: spanWords(s.start, end),
      items: items.filter((item) => stageOf(item) === i).sort(newest) };
  }).reverse();
}
