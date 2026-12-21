// A PROJECT INSIDE A PROJECT (Starky, 2026-12-21: "allow nest of projects in wall"): where one can be moved, and the
// words for what is in one. ui/logic/projects.mjs knows what is inside what; ui/pages/project-acts.js does the presses.
// Pure.
import { allInside, isProject, nameOf, parentsOf, projectsOf } from './projects.mjs';

export const MAIN = 'main'; // the main wall, as a place to pick

// The projects this one can go in: every one on a wall but itself, the one it is in, and the ones inside it.
export function homesFor(project, scraps) {
  const not = new Set([project?.id, parentsOf(project, scraps)[0]?.id, ...allInside(scraps, project?.id).map((s) => s.id)]);
  return projectsOf(scraps).filter((p) => !not.has(p.id));
}

// The Move popup for a project: { title, words, yes, picks }, or null when there is nowhere to move it.
export function nestAsk(project, scraps) {
  const here = parentsOf(project, scraps)[0];
  const picks = homesFor(project, scraps).map((p) => {
    const over = parentsOf(p, scraps)[0];
    return { id: p.id, label: nameOf(p), words: over ? `In ${nameOf(over)}` : '' };
  });
  if (here) picks.unshift({ id: MAIN, label: 'The main wall', words: `Out of ${nameOf(here)}` });
  return picks.length ? { title: `Move ${nameOf(project)}`, words: 'Everything in it goes with it.', yes: '', picks } : null;
}

// The project put in another (its id), or back on the main wall (MAIN). Unchanged when it cannot go there.
export function nestIn(project, to, scraps, now) {
  if (!isProject(project)) return project;
  if (to === MAIN) return project.project ? { ...project, project: '', changed: now } : project;
  return homesFor(project, scraps).some((p) => p.id === to) ? { ...project, project: to, changed: now } : project;
}

const plural = (n, one) => (n ? `${n} ${one}${n === 1 ? '' : 's'}` : '');

// "3 stickers", "1 project" or "3 stickers and 1 project" for a list of scraps; '' for none.
export function insideWords(list) {
  const projects = (list ?? []).filter(isProject).length;
  return [plural((list ?? []).length - projects, 'sticker'), plural(projects, 'project')].filter(Boolean).join(' and ');
}
