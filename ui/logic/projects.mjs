// PROJECTS (handoff item 8A; Starky, 2026-12-07). A project holds stickers. It is kept as one file of its own beside
// the notes (`kind: project`): its title is the project's name, its words are the description, and `wall_color:` is the
// light color of its wall. Each sticker inside says so in its own header (`project: <the project's id>`), so every
// note stays one plain file that any notes app and Mother still read. Stickers in a project leave the main wall and
// keep their shelf, kind, pin and order. A note whose project is gone shows on the main wall again: no note is lost.
// Pure; ui/pages/projects.js does the presses.
import { newId } from './ids.mjs';
import { onWall } from './scrap-format.mjs';
import { tidyTitle } from './titles.mjs';
import { wordsOfPage, withWords } from './page-log.mjs';

// The wall colors, all light (handoff 8A). Mint unless he picks another. folder: the deeper step its folder on the main
// wall is filled with (handoff 9A): a color mixed 30% into white, as Mint's is print green and Peach's tangerine.
export const WALL_COLORS = Object.freeze([
  { id: 'mint', name: 'Mint', hex: '#E9F3EA', folder: '#13803F' },
  { id: 'butter', name: 'Butter', hex: '#FBF3D0', folder: '#F2B600' },
  { id: 'mist', name: 'Mist', hex: '#E8EEF4', folder: '#0A4FD6' },
  { id: 'peach', name: 'Peach', hex: '#FBE9DD', folder: '#FF8A3D' },
  { id: 'lilac', name: 'Lilac', hex: '#EEEAF4', folder: '#6B3FD9' },
]);
export const FOLDER_MIX = 30; // percent of the folder color in white
export const WALL_IDS = Object.freeze(WALL_COLORS.map((c) => c.id));
export const MOST_DESCRIPTION = 500;

export const isProject = (scrap) => scrap?.kind === 'project';
export const wallColorOf = (project) => WALL_COLORS.find((c) => c.id === project?.wallColor) ?? WALL_COLORS[0];

// His projects, A to Z by name.
export function projectsOf(scraps) {
  return (scraps ?? []).filter((s) => isProject(s) && onWall(s)).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}
export const nameOf = (project) => project?.title || 'A project';

// The project a press on this opens: a project itself, or the row a page left behind when it became its own project
// (handoff 22) while that project is there. '' for anything else (it opens as a note).
export function projectToOpen(scrap, scraps) {
  if (isProject(scrap)) return scrap.id;
  return scrap?.nowProject && (scraps ?? []).some((s) => s.id === scrap.nowProject && isProject(s)) ? scrap.nowProject : '';
}

// The ids of the projects there are, archived ones too (an archived project keeps its stickers with it, handoff 9C),
// so a note pointing at one that is gone counts as loose.
const liveIds = (scraps) => new Set((scraps ?? []).filter(isProject).map((p) => p.id));

// The main wall's scraps: everything not inside a project (the project cards themselves included).
export function mainWallOf(scraps) {
  const live = liveIds(scraps);
  return (scraps ?? []).filter((s) => !live.has(s.project));
}

// A project's own wall: its stickers, archived ones too (the wall shows only the loose ones).
export function projectWallOf(scraps, id) {
  return (scraps ?? []).filter((s) => !isProject(s) && id && s.project === id);
}

// The stickers a project card counts: the loose ones inside it, in his order.
export const stickersOf = (scraps, id) => projectWallOf(scraps, id).filter(onWall);

// His description: the project file's words above its log (since 2026-12-12 a project keeps a log like a page's).
export const ownDescription = (project) => wordsOfPage(project?.text).trim();

// The project card's words: his description, or until he writes one, the start of its first note (handoff 8A).
export function descriptionOf(project, scraps) {
  const own = ownDescription(project);
  if (own) return own;
  // Still empty: the note it started from (handoff 26), wherever it is now.
  const first = stickersOf(scraps, project?.id).filter((s) => !s.nowProject).sort((a, b) => a.made.localeCompare(b.made))[0] ?? (project?.startedFrom ? (scraps ?? []).find((s) => s.id === project.startedFrom) : undefined);
  if (!first) return '';
  // Its lines joined with a dot, leaving out a line that only says the project's name again.
  const same = (line) => line.toLowerCase() === nameOf(project).toLowerCase();
  const lines = [first.title, ...wordsOfPage(first.text).split('\n')].map((l) => l.replace(/^\s*(?:[-*+]\s+(?:\[[ xX]\]\s+)?|#+\s*)/, '').trim());
  return lines.filter((l) => l && !same(l)).join(' · ');
}

// A new, empty project. name: what he typed. place: where its card goes on the main wall (the top unless told).
export function newProject(name, { date, random = Math.random, from = 'mac', place = null, pinned = false, wallColor = 'mint' }) {
  const at = date.toISOString();
  return { id: newId(date, random), made: at, changed: at, kind: 'project', title: tidyTitle(name) || 'A project', shelf: '', sortedBy: 'you',
    pinned, movedOn: '', archived: '', became: [], becameNote: '', from, place, project: '', wallColor, files: [], captions: {}, text: '' };
}

// The scrap put in a project (id) or taken out of one (''). Unchanged when it is already there. A pin to the old
// project's stage (handoff 13) does not go with it.
export function inProject(scrap, id, now) {
  if (!scrap || isProject(scrap) || (scrap.project || '') === (id || '')) return scrap;
  return { ...scrap, project: id || '', stage: null, changed: now };
}

// "Put its stickers back on the main wall": every sticker in it, out of it (the project card itself then goes).
export function scatter(scraps, id, now) {
  return projectWallOf(scraps, id).map((s) => inProject(s, '', now));
}

// The project after his settings: name, description and wall color (its log kept as it is). Unchanged when nothing
// changes.
export function withSettings(project, { name, description, wallColor }, now) {
  if (!isProject(project)) return project;
  const next = {
    title: name === undefined ? project.title : tidyTitle(name) || nameOf(project),
    text: description === undefined ? project.text : withWords(project.text, String(description).replace(/\r\n?/g, '\n').trim().slice(0, MOST_DESCRIPTION)),
    wallColor: WALL_IDS.includes(wallColor) ? wallColor : project.wallColor,
  };
  if (next.title === project.title && next.text === project.text && next.wallColor === project.wallColor) return project;
  return { ...project, ...next, changed: now };
}
