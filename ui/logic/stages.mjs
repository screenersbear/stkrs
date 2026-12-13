// A PROJECT'S STAGES (handoff item 9C, mockups 09 and 10). Optional, and his to name. They live once, in the project's
// own file, as one header line: `stages: Idea 2026-12-06T09:00:00.000Z; Shoot 2026-12-08T10:00:00.000Z` (each a name,
// then the moment it started; oldest first). The notes are never touched: what belongs to a stage is whatever was added
// to the project while it was the current one, by the things' own dates. Pure; the HTML is in stage-html.mjs.
import { entriesOf, timeOf, wordsOfPage } from './page-log.mjs';
import { projectWallOf } from './projects.mjs';
import { onWall } from './scrap-format.mjs';
import { shownTitle } from './words.mjs';
import { tidyStageName, tidyStages } from './stage-line.mjs';

export { MOST_STAGES, MOST_STAGE_NAME, tidyStageName, tidyStages, stagesLine, stagesFrom } from './stage-line.mjs';

export const FIRST_STAGE = 'Idea'; // the time before the first stage he adds
const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const changedTo = (project, stages, now) => ({ ...project, stages: tidyStages(stages), changed: now });

// A new stage, starting now. The first he adds also turns the time before it into stage 1, "Idea".
export function addStage(project, name, now) {
  const named = tidyStageName(name);
  const stages = tidyStages(project?.stages);
  if (!project || !named) return project;
  const before = stages.length ? stages : [{ name: FIRST_STAGE, start: project.made }];
  if (Date.parse(now) <= Date.parse(before[before.length - 1].start)) return project; // never two at the same moment
  return changedTo(project, [...before, { name: named, start: now }], now);
}

// New stage, as pressed. date: a Date. Since handoff item 10 it writes no "Next stage: X" line in the project's log
// (the stage's heading in the Stages column marks the moment).
export function startStage(project, name, date) {
  return addStage(project, name, date.toISOString());
}

// Stage i with a new name (a blank name leaves it as it was).
export function renameStage(project, i, name, now) {
  const stages = tidyStages(project?.stages);
  const named = tidyStageName(name);
  if (!stages[i] || !named || stages[i].name === named) return project;
  return changedTo(project, stages.map((s, at) => (at === i ? { ...s, name: named } : s)), now);
}

// Stage i taken out: its time folds into the one before (the first one's into the next, which then starts when it did).
// Taking out the last but one leaves none: a project with one stage is the same as a project with none.
export function removeStage(project, i, now) {
  const stages = tidyStages(project?.stages);
  if (!stages[i]) return project;
  const left = i === 0 ? [{ ...stages[1], start: stages[0].start }, ...stages.slice(2)] : stages.filter((_, at) => at !== i);
  return changedTo(project, left.length > 1 ? left : null, now);
}

// Which stage a moment belongs to: the last that started at or before it (before them all: the first).
export function stageAt(stages, when) {
  const t = typeof when === 'number' ? when : Date.parse(when);
  let at = 0;
  stages.forEach((s, i) => { if (Date.parse(s.start) <= t) at = i; });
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
// "6 Dec to 8 Dec · 2 days", or for the current one "since 8 Dec".
export function spanWords(start, end) {
  if (!end) return `since ${dayOf(start)}`;
  const days = Math.max(0, Math.round((Date.parse(end) - Date.parse(start)) / DAY));
  return `${dayOf(start)} to ${dayOf(end)} · ${days === 1 ? '1 day' : `${days} days`}`;
}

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

// WHICH STAGE A PROJECT SHOWS (handoff 17, Starky, 2026-12-13: "the new stage needs to be the default and the other
// pages dont show from other stages"). picked: null for the default, the current (newest) stage; -1 for All stages;
// else the stage he pressed. Gives the stage to show alone, or -1 for everything (a project with no stages, or All).
export function stageShown(project, picked) {
  const count = tidyStages(project?.stages).length;
  if (picked === null || picked === undefined) return count - 1;
  const i = Number(picked);
  return Number.isInteger(i) && i >= 0 && i < count ? i : -1;
}

// The ids of the project's notes added during stage i (a page counts when it was made, or updated, then).
export function idsInStage(project, scraps, i) {
  const stages = tidyStages(project.stages);
  if (!stages[i]) return null;
  // An update's stamp keeps only the minute: one written in the minute a stage began belongs to it (as in the column).
  const when = (t) => (t.kind === 'update' ? t.at + 59999 : t.at);
  const notes = new Map(scraps.map((s) => [s.id, s])); // a note pinned to a stage sits there whatever its date (item 13)
  return new Set(thingsOf(scraps, project).filter((t) => stageOfThing(t, stageAt(stages, when(t)), stages, notes) === i).map((t) => t.id));
}

// A NOTE PINNED TO A STAGE (handoff item 13, Starky, 2026-12-12: "i was thinking of moving that page for the shoot to
// the creation stage"). A pin puts one note or page in a stage whatever its date, and its updates go with it (they keep
// their own dates and times). In the note's file: `stage: Creation 2026-12-13T03:00:00.000Z`, the stage's name and
// the moment it started. The moment is what matches, so a renamed stage keeps its notes.

// The stage a note is pinned to, as an index into stages, or -1 (not pinned, or that stage is gone).
export function pinnedAt(note, stages) {
  if (!note?.stage) return -1;
  return tidyStages(stages).findIndex((s) => s.start === note.stage.start);
}

// The stage a thing of the project (from stages.mjs thingsOf) sits in: its note's pin, else byDate (the stage its date
// falls in). notes: id to note.
export function stageOfThing(thing, byDate, stages, notes) {
  const pinned = pinnedAt(notes.get(thing.id), stages);
  return pinned >= 0 ? pinned : byDate;
}

// Pinned to stage i of the project (a stage as in its file), or back to its date with no stage.
export function pinTo(note, stage, now) {
  const tidy = stage ? tidyStages([stage])[0] ?? null : null;
  if ((note.stage?.start ?? '') === (tidy?.start ?? '') && (note.stage?.name ?? '') === (tidy?.name ?? '')) return note;
  return { ...note, stage: tidy, changed: now };
}

// After the project's stages changed (renamed, removed): every note pinned to it, fixed. removed: the index taken out,
// or -1. A note pinned to the stage taken out, or whose stage is gone, goes back to its date. Gives only the notes that
// change.
export function fixPins(scraps, projectId, before, after, now, removed = -1) {
  const old = tidyStages(before);
  const next = tidyStages(after);
  const pinned = (scraps ?? []).filter((n) => n.project === projectId && n.stage);
  return pinned.map((n) => {
    const at = pinnedAt(n, old);
    const to = at < 0 || at === removed ? -1 : at - (removed >= 0 && at > removed ? 1 : 0);
    return pinTo(n, next[to] ?? null, now);
  }).filter((n, i) => n !== pinned[i]);
}
