// A PROJECT'S STAGES (handoff item 9C; named places since item 29, Starky, 2026-12-21: "it would help if stages were
// named... you should always be able to jump back and forth between stages though without losing any info"). A stage is
// a named place in the project, not a stretch of time: a sticker, page or project update stays in the stage it was put
// in until he moves it, and stages can be planned before anything is in them. They live once, in the project's own
// file, as one header line: `stages: What and why 2026-12-21T09:00:00.000Z; The look 2026-12-21T09:00:00.001Z` (each a
// name, then the moment it was made, which is how a note says which one it is in: `stage: The look 2026-12-21T...`).
// What was added before item 29 says no stage: it sits where it showed then, by its date. Pure; what changes
// them is in stage-changes.mjs, the HTML in stage-html.mjs and stage-column-html.mjs.
import { entriesOf, timeOf, wordsOfPage } from './page-log.mjs';
import { projectWallOf } from './projects.mjs';
import { onWall } from './scrap-format.mjs';
import { shownTitle } from './words.mjs';
import { tidyStages } from './stage-line.mjs';

export { MOST_STAGES, MOST_STAGE_NAME, tidyStageName, tidyStages, stagesLine, stagesFrom } from './stage-line.mjs';

export const FIRST_STAGE = 'Started'; // a project whose stages he has not named has this one
export const NAMED_SINCE = Date.parse('2026-12-23T00:00:00.000Z'); // item 29: a page's updates go with the page since
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// The project's stages: his, or with none, one "Started" from the day the project began.
export function stagesOf(project) {
  const stages = tidyStages(project?.stages);
  return stages.length ? stages : [{ name: FIRST_STAGE, start: project?.made ?? '' }];
}

// Which stage a moment falls in, for what says no stage of its own: the last one made at or before it (before them all:
// the first). Of stages planned together (milliseconds apart) it is the first: nobody had moved on to the others yet.
export function stageAt(stages, when) {
  const t = typeof when === 'number' ? when : Date.parse(when);
  const start = (i) => Date.parse(stages[i].start);
  let at = 0;
  stages.forEach((s, i) => { if (start(i) <= t) at = i; });
  while (at > 0 && start(at) - start(at - 1) < 100) at -= 1;
  return at;
}

// "6 Dec"
export const dayOf = (iso) => { const d = new Date(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };

// What was added to the project, each with its moment: notes and pages by when they were made (never before the
// project began), and each update kept on a page.
// A note's line: its title or first line (a page's from its writing, never its log).
const lineOf = (s) => shownTitle({ ...s, text: wordsOfPage(s.text) });

export function thingsOf(scraps, project) {
  const begun = Date.parse(project.made);
  const notes = projectWallOf(scraps, project.id).filter(onWall);
  const made = notes.map((s) => ({ id: s.id, kind: s.kind, shelf: s.shelf, line: lineOf(s) || 'Empty note', at: Math.max(Date.parse(s.made), begun) }));
  // His updates, and the line a page made from another page's phase starts with ("Started from the idea.", item 12).
  const shown = (e) => !e.app || /^Started from /.test(e.text);
  const updates = notes.filter((s) => s.kind === 'page').flatMap((s) => entriesOf(s.text)
    .filter(shown)
    .map((e) => {
      const words = (e.text.split('\n')[0] || 'a file').slice(0, 80);
      return { id: s.id, kind: 'update', shelf: s.shelf, line: `${lineOf(s) || 'A page'}: ${words}`, words, stamp: e.at, at: timeOf(e.at) };
    }));
  return [...made, ...updates].sort((a, b) => b.at - a.at);
}

// WHERE A THING IS. The stage a note, page or update says it is in (its `stage`), as an index into stages, or -1 (it
// says none, or that stage is gone). The moment is what matches, so a renamed stage keeps its things.
export function pinnedAt(thing, stages) {
  if (!thing?.stage) return -1;
  return tidyStages(stages).findIndex((s) => s.start === thing.stage.start);
}

// The stage a note or page of the project is in: the one it says, else by the day it was made (never before the
// project began).
export function homeOf(note, project) {
  const stages = stagesOf(project);
  const said = pinnedAt(note, stages);
  return said >= 0 ? said : stageAt(stages, Math.max(Date.parse(note.made), Date.parse(project.made) || 0));
}

const MINUTE = 60000;
// The stage a row of the project sits in (one of thingsOf, or an update of the project's own, { entry, at }). A page's
// updates go with the page; the ones from before item 29 on a page that says no stage stay where their date put them.
// notes: id to note. An update's stamp keeps only the minute, so one from the minute a stage began belongs to it. An
// update whose date cannot be read sits in the last stage.
export function stageOfThing(thing, project, notes) {
  const stages = stagesOf(project);
  const note = notes.get(thing.id);
  if (note && (thing.kind !== 'update' || pinnedAt(note, stages) >= 0 || thing.at >= NAMED_SINCE)) return homeOf(note, project);
  const said = pinnedAt(thing.entry, stages);
  if (said >= 0) return said;
  return Number.isFinite(thing.at) ? stageAt(stages, thing.at + MINUTE - 1) : stages.length - 1;
}
const byId = (scraps) => new Map((scraps ?? []).map((s) => [s.id, s]));

// The ids of the project's notes that show in stage i, or null for a stage that is not there.
export function idsInStage(project, scraps, i) {
  if (!stagesOf(project)[i]) return null;
  const notes = byId(scraps);
  return new Set(thingsOf(scraps, project).filter((t) => stageOfThing(t, project, notes) === i).map((t) => t.id));
}

// THE STAGE HE IS ON: where new things land, and what the project shows. saved: the moment of the stage he went to last
// on this device ('' for none, or it is gone). Then it is the furthest stage that holds something, or the newest one
// made since, whichever is later; a project just planned starts at its first.
export function hereOf(project, scraps, saved = '') {
  const stages = stagesOf(project);
  const at = saved ? stages.findIndex((s) => s.start === saved) : -1;
  if (at >= 0) return at;
  return projectWallOf(scraps, project?.id).filter(onWall).reduce((far, n) => Math.max(far, homeOf(n, project)), stageAt(stages, Infinity));
}
export const hereKey = (id) => `stkrs-stage-${id}`; // where the page keeps it, per device

// The note in stage i of the project, saying so in its file.
export const inStage = (note, project, i) => ({ ...note, stage: stagesOf(project)[i] ?? null });
