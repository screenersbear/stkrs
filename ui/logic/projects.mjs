// PROJECTS (handoff item 8A; Starky, 2026-12-07). A project holds stickers. It is kept as one file of its own beside
// the notes (`kind: project`): its title is the project's name, its words are the description, and `wall_color:` is the
// light colour of its wall. Each sticker inside says so in its own header (`project: <the project's id>`), so every
// note stays one plain file that any notes app and Mother still read. Stickers in a project leave the main wall and
// keep their shelf, kind, pin and order. A note whose project is gone shows on the main wall again: no note is lost.
// Pure; ui/pages/projects.js does the presses.
import { newId } from './ids.mjs';
import { onWall } from './scrap-format.mjs';
import { shownTitle } from './words.mjs';
import { placeOf, STEP } from './order.mjs';
import { tidyTitle } from './titles.mjs';

// The wall colours, all light (handoff 8A). Mint unless he picks another.
export const WALL_COLORS = Object.freeze([
  { id: 'mint', name: 'Mint', hex: '#E9F3EA' },
  { id: 'butter', name: 'Butter', hex: '#FBF3D0' },
  { id: 'mist', name: 'Mist', hex: '#E8EEF4' },
  { id: 'peach', name: 'Peach', hex: '#FBE9DD' },
  { id: 'lilac', name: 'Lilac', hex: '#EEEAF4' },
]);
export const WALL_IDS = Object.freeze(WALL_COLORS.map((c) => c.id));
export const MOST_DESCRIPTION = 500;

export const isProject = (scrap) => scrap?.kind === 'project';
export const wallColorOf = (project) => WALL_COLORS.find((c) => c.id === project?.wallColor) ?? WALL_COLORS[0];

// His projects, A to Z by name.
export function projectsOf(scraps) {
  return (scraps ?? []).filter((s) => isProject(s) && onWall(s)).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}
export const nameOf = (project) => project?.title || 'A project';

// The ids of the projects there are, so a note pointing at one that is gone counts as loose.
const liveIds = (scraps) => new Set(projectsOf(scraps).map((p) => p.id));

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

// The project card's words: his description, or until he writes one, the start of its first note (handoff 8A).
export function descriptionOf(project, scraps) {
  const own = String(project?.text ?? '').trim();
  if (own) return own;
  const first = [...stickersOf(scraps, project?.id)].sort((a, b) => a.made.localeCompare(b.made))[0];
  if (!first) return '';
  // Its lines joined with a dot, leaving out a line that only says the project's name again.
  const same = (line) => line.toLowerCase() === nameOf(project).toLowerCase();
  const lines = [first.title, ...String(first.text).split('\n')].map((l) => l.replace(/^\s*(?:[-*+]\s+(?:\[[ xX]\]\s+)?|#+\s*)/, '').trim());
  return lines.filter((l) => l && !same(l)).join(' · ');
}

// A new, empty project. name: what he typed. place: where its card goes on the main wall (the top unless told).
export function newProject(name, { date, random = Math.random, from = 'mac', place = null, pinned = false, wallColor = 'mint' }) {
  const at = date.toISOString();
  return { id: newId(date, random), made: at, changed: at, kind: 'project', title: tidyTitle(name) || 'A project', shelf: '', sortedBy: 'you',
    pinned, movedOn: '', archived: '', became: [], becameNote: '', from, place, project: '', wallColor, files: [], captions: {}, text: '' };
}

// The place at the top of the main wall (above every card there now).
export function topPlace(scraps) {
  const loose = mainWallOf(scraps).filter((s) => onWall(s) && !s.pinned);
  return loose.length ? Math.max(...loose.map(placeOf)) + STEP : null;
}

// The scrap put in a project (id) or taken out of one (''). Unchanged when it is already there.
export function inProject(scrap, id, now) {
  if (!scrap || isProject(scrap) || (scrap.project || '') === (id || '')) return scrap;
  return { ...scrap, project: id || '', changed: now };
}

// One sticker dropped on another (drag to bunch, handoff 8A): the two become a project named after the one underneath,
// its card where that note was. Gives the scraps to save: the project first, then both stickers. Nothing for a project
// dropped on anything, or a sticker dropped on itself.
export function bunch(under, held, { date, random = Math.random, from = 'mac' }) {
  if (!under || !held || under.id === held.id || isProject(held)) return [];
  const now = date.toISOString();
  if (isProject(under)) return [inProject(held, under.id, now)].filter((s) => s !== held);
  const project = newProject(shownTitle(under), { date, random, from, place: placeOf(under), pinned: under.pinned });
  return [project, inProject(under, project.id, now), inProject(held, project.id, now)];
}

// "Start a project from this" (Move, in an open note): a project named after the note, its card where the note was,
// with the note inside.
export function startFrom(note, { date, random = Math.random, from = 'mac' }) {
  if (!note || isProject(note)) return [];
  const project = newProject(shownTitle(note), { date, random, from, place: placeOf(note), pinned: note.pinned });
  return [project, inProject(note, project.id, date.toISOString())];
}

// "Put its stickers back on the main wall": every sticker in it, out of it (the project card itself then goes).
export function scatter(scraps, id, now) {
  return projectWallOf(scraps, id).map((s) => inProject(s, '', now));
}

// The project after his settings: name, description and wall colour. Unchanged when nothing changes.
export function withSettings(project, { name, description, wallColor }, now) {
  if (!isProject(project)) return project;
  const next = {
    title: name === undefined ? project.title : tidyTitle(name) || nameOf(project),
    text: description === undefined ? project.text : String(description).replace(/\r\n?/g, '\n').trim().slice(0, MOST_DESCRIPTION),
    wallColor: WALL_IDS.includes(wallColor) ? wallColor : project.wallColor,
  };
  if (next.title === project.title && next.text === project.text && next.wallColor === project.wallColor) return project;
  return { ...project, ...next, changed: now };
}
