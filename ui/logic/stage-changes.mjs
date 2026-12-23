// CHANGING A PROJECT'S STAGES (handoff items 9C, 13 and 29): planning, adding, renaming and deleting them, and moving a
// note to one. Apart from stages.mjs (what a stage is and what is in it), so the wall can open before this is loaded. Pure.
import { entriesOf, joinLog, splitLog, timeOf } from './page-log.mjs';
import { projectWallOf } from './projects.mjs';
import { onWall } from './scrap-format.mjs';
import { MOST_STAGES, tidyStageName, tidyStages } from './stage-line.mjs';
import { homeOf, pinnedAt, stageOfThing, stagesOf } from './stages.mjs';

const changedTo = (project, stages, now) => ({ ...project, stages: tidyStages(stages), changed: now });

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

// The stage names he has really used, in any project, most recent first, each once.
export function usedNames(projects) {
  const all = (projects?.flatMap((p) => tidyStages(p.stages)) ?? []).sort((a, b) => b.start.localeCompare(a.start));
  const seen = new Set();
  return all.map((s) => s.name).filter((n) => { const k = n.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}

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
