// A PROJECT'S STAGES (handoff item 9C, mockups 09 and 10). Optional, and his to name. They live once, in the project's
// own file, as one header line: `stages: Idea 2026-12-06T09:00:00.000Z; Shoot 2026-12-08T10:00:00.000Z` (each a name,
// then the moment it started; oldest first). The notes are never touched: what belongs to a stage is whatever was added
// to the project while it was the current one, by the things' own dates. Pure; the HTML is in stage-html.mjs.
import { addUpdate, entriesOf, timeOf, wordsOfPage } from './page-log.mjs';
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

// New stage, as pressed (Starky, 2026-12-12): the stage, and a marked app line in the project's log, "Next stage:
// Shoot", as Next phase writes on a page. date: a Date (the line is stamped in this device's clock).
export function startStage(project, name, date, offset) {
  const next = addStage(project, name, date.toISOString());
  if (next === project) return project;
  const added = tidyStages(next.stages).slice(-1)[0].name;
  return { ...next, text: addUpdate(next.text, { words: `Next stage: ${added}`, app: true }, date, offset) };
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
  const updates = notes.filter((s) => s.kind === 'page').flatMap((s) => entriesOf(s.text)
    .filter((e) => !e.app)
    .map((e) => ({ id: s.id, kind: 'update', shelf: s.shelf, line: `${lineOf(s) || 'A page'}: ${(e.text.split('\n')[0] || 'a file').slice(0, 80)}`, at: timeOf(e.at) })));
  return [...made, ...updates].sort((a, b) => b.at - a.at);
}

// Life of the project: newest stage first, each { n, name, start, end, span, things }. With no stages, one "Started".
// The last line of stage 1 says how the project started.
export function lifeOf(project, scraps) {
  const stages = tidyStages(project.stages);
  const list = stages.length ? stages : [{ name: 'Started', start: project.made }];
  const things = thingsOf(scraps, project);
  return list.map((s, i) => {
    const end = list[i + 1]?.start ?? '';
    const mine = things.filter((t) => stageAt(list, t.at) === i);
    return { n: i + 1, name: s.name, start: s.start, end, span: spanWords(s.start, end), things: mine, began: i === 0 ? `Project started ${dayOf(project.made)}` : '' };
  }).reverse();
}

// The ids of the project's notes added during stage i (a page counts when it was made, or updated, then).
export function idsInStage(project, scraps, i) {
  const stages = tidyStages(project.stages);
  if (!stages[i]) return null;
  return new Set(thingsOf(scraps, project).filter((t) => stageAt(stages, t.at) === i).map((t) => t.id));
}
