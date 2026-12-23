// A PROJECT'S STAGES (handoff item 9C; named places since item 29, Starky, 2026-12-21: "it would help if stages were
// named... you should always be able to jump back and forth between stages though without losing any info"). A stage is
// a named place in the project, not a stretch of time: a sticker, page or project update stays in the stage it was put
// in until he moves it, and stages can be planned before anything is in them. They live once, in the project's own
// file, as one header line: `stages: What and why 2026-12-21T09:00:00.000Z; The look 2026-12-21T09:00:00.001Z` (each a
// name, then the moment it was made, which is how a note says which one it is in: `stage: The look 2026-12-21T...`).
// What was added before item 29 says no stage: it sits where it showed then, by its date. Pure; the HTML is in
// stage-html.mjs and stage-column-html.mjs.
import { entriesOf, joinLog, splitLog, timeOf, wordsOfPage } from './page-log.mjs';
import { projectWallOf } from './projects.mjs';
import { onWall } from './scrap-format.mjs';
import { shownTitle } from './words.mjs';
import { MOST_STAGES, tidyStageName, tidyStages } from './stage-line.mjs';

export { MOST_STAGES, MOST_STAGE_NAME, tidyStageName, tidyStages, stagesLine, stagesFrom } from './stage-line.mjs';

export const FIRST_STAGE = 'Started'; // a project whose stages he has not named has this one
export const NAMED_SINCE = Date.parse('2026-12-23T00:00:00.000Z'); // item 29: a page's updates go with the page since
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const changedTo = (project, stages, now) => ({ ...project, stages: tidyStages(stages), changed: now });

// The project's stages: his, or with none, one "Started" from the day the project began.
export function stagesOf(project) {
  const stages = tidyStages(project?.stages);
  return stages.length ? stages : [{ name: FIRST_STAGE, start: project?.made ?? '' }];
}

// The stages he named when the project started (blank ones left out), planned together: each a millisecond after the
// one before, so every one has a moment of its own. No names: none, which reads as one "Started".
export function plannedStages(names, made) {
  const named = (names ?? []).map(tidyStageName).filter(Boolean).slice(0, MOST_STAGES);
  return named.map((name, i) => ({ name, start: new Date(Date.parse(made) + i).toISOString() }));
}

// A new stage, at the end. The project as it was with no name, or no room for one more.
export function addStage(project, name, now) {
  const named = tidyStageName(name);
  if (!project || !named) return project;
  const before = stagesOf(project);
  if (before.length >= MOST_STAGES) return project;
  const after = Date.parse(before[before.length - 1].start) + 1; // never two at the same moment
  return changedTo(project, [...before, { name: named, start: new Date(Math.max(Date.parse(now), after)).toISOString() }], now);
}

// Stage i with a new name (a blank name leaves it as it was).
export function renameStage(project, i, name, now) {
  const stages = stagesOf(project);
  const named = tidyStageName(name);
  if (!project || !stages[i] || !named || stages[i].name === named) return project;
  return changedTo(project, stages.map((s, at) => (at === i ? { ...s, name: named } : s)), now);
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

// The stage names he has really used, in any project, most recent first, each once.
export function usedNames(projects) {
  const all = (projects?.flatMap((p) => tidyStages(p.stages)) ?? []).sort((a, b) => b.start.localeCompare(a.start));
  const seen = new Set();
  return all.map((s) => s.name).filter((n) => { const k = n.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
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

// Moved to a stage by hand (Move). The same stage again changes nothing.
export function pinTo(note, stage, now) {
  const tidy = tidyStages([stage])[0];
  if (!tidy || (note.stage?.start === tidy.start && note.stage?.name === tidy.name)) return note;
  return { ...note, stage: tidy, changed: now };
}

// After a stage got a new name: the notes in it with the name in their files made new too. Gives only those that change.
export function fixPins(scraps, project, now) {
  const stages = stagesOf(project);
  const inside = (scraps ?? []).filter((n) => n.project === project.id && n.stage);
  return inside.map((n) => pinTo(n, stages[pinnedAt(n, stages)], now)).filter((n, i) => n !== inside[i]);
}

// DELETING A STAGE (item 29): the notes in it (`loose`, the ones he sees, and `put`, the archived ones) and how many
// updates of the project's own.
const ownUpdate = (e) => !(e.app && /^Next stage:/.test(e.text)); // the line New stage wrote before 13 December: hidden
const updateStage = (project, e) => stageOfThing({ entry: e, at: timeOf(e.at) }, project, new Map());
export function inStageNow(project, scraps, i) {
  const notes = projectWallOf(scraps, project.id).filter((n) => homeOf(n, project) === i);
  const updates = entriesOf(project.text).filter((e) => ownUpdate(e) && updateStage(project, e) === i).length;
  return { loose: notes.filter(onWall), put: notes.filter((n) => !onWall(n)), updates };
}

// The project without stage i. how: 'keep' puts what is in it in the stage before (from the first, the next one), 'wall'
// puts its notes on the main wall (its updates, which are the project's own, in the stage before), 'all' deletes them.
// Archived notes are never deleted: they go to the stage before too. Gives { project, save: [notes], remove: [ids] },
// or null when it cannot go (not there, or the only one).
export function deleteStage(project, scraps, i, how, now) {
  const stages = stagesOf(project);
  if (!project || !stages[i] || stages.length < 2) return null;
  const to = stages[i === 0 ? 1 : i - 1];
  const { loose, put } = inStageNow(project, scraps, i);
  const keep = (n) => ({ ...n, stage: to, changed: now });
  const { words, entries } = splitLog(project.text);
  const left = entries.filter((e) => !(how === 'all' && ownUpdate(e) && updateStage(project, e) === i))
    .map((e) => (updateStage(project, e) === i ? { ...e, stage: to } : e));
  return {
    project: { ...changedTo(project, stages.filter((_, at) => at !== i), now), text: entries.length ? joinLog(words, left) : project.text },
    save: [...put.map(keep), ...(how === 'all' ? [] : loose.map(how === 'wall' ? (n) => ({ ...n, project: '', stage: null, changed: now }) : keep))],
    remove: how === 'all' ? loose.map((n) => n.id) : [],
  };
}
