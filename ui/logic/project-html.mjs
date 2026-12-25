// PROJECTS, DRAWN (handoff item 8A, the 01 and 02 mockups of 2026-12-07; as folders since item 9A, mockups 06, 07 and
// 12 of 2026-12-08). On the main wall a project is a folder in the Projects row: a tab at its top left, the ink edge,
// filled with a deeper step of its own wall color, and straight on the color (no white box) the word "Project", its
// name in heavy type, its description (two lines at most), and the count in small mono ("5 stickers · 2 pages"); on the
// Mac a dot per sticker in its shelf color at the right of the count. A dashed folder, "New project", always ends the
// row. Inside, the band at the top shows a back button, "Project" and its name, and the settings button; the jot bar
// reads "Add to this project". Pure strings; ui/pages/projects.js puts them on the page.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { dotColor, dotSvg, cutOf } from './dots.mjs';
import { marked } from './highlight.mjs';
import { descriptionOf, FOLDER_MIX, MOST_DESCRIPTION, nameOf, ownDescription, stickersOf, subProjectsOf, WALL_COLORS, wallColorOf } from './projects.mjs';
import { byTouched } from './wall-sections.mjs';
import { onWall } from './scrap-format.mjs';
import { MOST_TITLE } from './titles.mjs';
import { viewSwitchHtml } from './notebook.mjs';
import { folderStageHtml, stageLineHtml } from './stage-html.mjs';

export { updateCaption } from './stage-html.mjs'; // for the green box (handoff 27)

export const MOST_DOTS = 12; // dots on a project folder, then "+3"
const MOST_WORDS = 140; // letters of its description on the folder

// The small stack mark beside a project in Move: two hairline squares, one behind the other.
export const STACK = '<svg class="stack" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="4" y="1" width="9" height="9" rx="1.5"/><path d="M1 4v7.5A1.5 1.5 0 0 0 2.5 13H10"/></svg>';

const cut = (text, most) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

// "5 stickers · 2 pages · 1 project" ("0 stickers" when it is empty; no pages, no page count). projects: how many are in it.
export function folderCount(inside, projects = 0) {
  const pages = (inside ?? []).filter((s) => s.kind === 'page').length;
  return `${plural((inside ?? []).length, 'note')}${pages ? ` · ${plural(pages, 'page')}` : ''}${projects ? ` · ${plural(projects, 'project').replace(' ', '\u00a0')}` : ''}`; // never broken mid-phrase on the phone
}

// The folder's fill: its wall color's deeper step, mixed into white.
export const folderFill = (project) => `color-mix(in srgb, ${wallColorOf(project).folder} ${FOLDER_MIX}%, #fff)`;

// One project's folder on the main wall. scraps: all of them, to find its stickers. query: search words. stageOf:
// (project) -> the stage he is on in it and which hold something, { here, holds } (ui/components/stage-here.js).
export function projectCardHtml(project, scraps, { query = '', stageOf = () => ({}) } = {}) {
  const inside = stickersOf(scraps, project.id).sort(byTouched);
  const count = folderCount(inside, subProjectsOf(scraps, project.id).filter(onWall).length);
  const name = nameOf(project);
  const words = cut(descriptionOf(project, scraps), MOST_WORDS);
  const dots = inside.slice(0, MOST_DOTS).map((s) => dotSvg({ color: dotColor(s.shelf), cut: cutOf(s.kind) }, 9)).join('');
  const more = inside.length > MOST_DOTS ? `<span class="more">+${inside.length - MOST_DOTS}</span>` : '';
  const said = `Project: ${name}, ${count}${project.pinned ? ', pinned' : ''}`;
  const shut = project.archived ? 'Archived · ' : '';
  return `<article class="card folder${project.archived ? ' archived' : ''}" data-id="${esc(project.id)}" data-project="true" style="--folder: ${folderFill(project)}; --wall: ${wallColorOf(project).hex}">`
    + '<p class="folder-cap">Project</p>'
    + `<h3 class="folder-name"><button type="button" class="card-open" data-open="${esc(project.id)}" aria-label="${esc(said)}">${marked(name, query)}</button></h3>`
    + `${words ? `<p class="folder-words">${marked(words, query)}</p>` : ''}`
    + folderStageHtml(project, stageOf(project))
    + `<p class="folder-foot"><span>${shut}${count}</span><span class="project-dots">${dots}${more}</span></p></article>`;
}

// The + in its ring that always ends the Projects row: it asks only for a name, then opens the empty project.
export const NEW_FOLDER = `<button type="button" class="folder folder-new" data-new-project aria-label="New project"><span class="ring-btn" aria-hidden="true">${icon('add')}</span></button>`;

// On the wall of a project with no projects in it yet, a small button in place of the row starts the first one.
export const NEW_INSIDE = `<p class="new-inside"><button type="button" class="b-second" data-new-project>${icon('add', 16)}<span>New project inside</span></button></p>`;

// With more than five projects the row shows the four newest, and a button for the rest (2026-12-24: eleven folders put the
// notes three screens down on the phone). every: he pressed it. A search shows each one it found.
export const MOST_ROW = 5;
export const NEWEST_ROW = 4;
export function rowShown(projects, { every = false, query = '' } = {}) {
  const list = projects ?? [];
  const long = list.length > MOST_ROW && !query;
  const button = !long ? '' : `<button type="button" class="b-second all-projects" data-all-projects>${every ? 'Show the newest four' : `All ${list.length} projects`}</button>`;
  return { list: long && !every ? list.slice(0, NEWEST_ROW) : list, button };
}

// The Projects row at the top of the main wall, and of a project with projects in it: a small caption with a hairline, the folders, then New project.
// projects: in the row's order (ui/logic/wall-sections.mjs projectRowOf). scraps: every scrap.
export function projectRowHtml(projects, scraps, { query = '', stageOf, every = false } = {}) {
  const { list, button } = rowShown(projects, { every, query });
  return `<section class="project-row" aria-label="Projects"><h3 class="sh rule">Projects</h3><div class="folders">${list.map((p) => projectCardHtml(p, scraps, { query, stageOf })).join('')}${NEW_FOLDER}</div>${button}</section>`;
}

// The band's head inside a project: back, "Project" over its name, the Wall / Notebook switch (handoff 9B: beside the
// name on the Mac, in a row of its own under it on the phone), its stage line (handoff 29) and settings. stage: { here,
// holds }, the stage he is on. view: the one open now. The phone's switch has a third tab, Stages (view 'log'). parent: the project this one is inside, which back
// goes to; its name then takes the place of "Project".
export function projectHeadHtml(project, view = 'wall', { mac = false, parent = null, stage = {} } = {}) {
  return `<button type="button" class="ring-btn" data-proj="back" aria-label="Back to ${parent ? esc(nameOf(parent)) : 'the main wall'}">${icon('back')}</button>`
    + `<button type="button" class="project-name" data-proj="rename" aria-label="Rename ${esc(nameOf(project))}"><span class="sh">${parent ? `In ${esc(nameOf(parent))}` : 'Project'}</span><b>${esc(nameOf(project))}</b></button>${viewSwitchHtml(view, { log: !mac })}${stageLineHtml(project, { ...stage, mac })}`
    + `<button type="button" class="ring-btn" data-proj="settings" aria-label="Project settings">${icon('options')}</button>`;
}

// Project settings (a sheet at the foot of the phone, a popup on the Mac): name, description, wall color, Archive (or
// Restore) project and Delete project (Starky, 2026-12-21; it asks first, and keeping what is in it is one of its
// answers, so it took the place of "Put its stickers back on the main wall"). The chosen color is a chartreuse choice with its name in bold, so color is never the
// only sign. Save keeps it; Not now leaves it as it was.
export function projectSettingsHtml(project) {
  const on = wallColorOf(project).id;
  const swatch = (c) => `<button type="button" class="b-choice swatch" data-wall="${c.id}" aria-pressed="${c.id === on}" aria-label="${c.name}"><span style="background:${c.hex}"></span><b>${c.name}</b></button>`;
  return `<div class="ask project-set" role="dialog" aria-modal="true" aria-labelledby="set-title"><h2 class="sh" id="set-title">Project settings</h2>`
    + `<label class="ask-sh" for="set-name">Name</label><input id="set-name" class="set-line" maxlength="${MOST_TITLE}" value="${esc(nameOf(project))}" enterkeyhint="done">`
    + `<label class="ask-sh" for="set-words">Description</label><textarea id="set-words" class="set-line" rows="2" maxlength="${MOST_DESCRIPTION}" placeholder="What it is about">${esc(ownDescription(project))}</textarea>`
    + `<h3 class="ask-sh" id="set-wall">Wall color</h3><div class="swatches" role="group" aria-labelledby="set-wall">${WALL_COLORS.map(swatch).join('')}</div>`
    + `<div class="set-acts">${project.archived ? '<button type="button" class="b-second" data-set="restore">Restore project</button>' : '<button type="button" class="b-second" data-set="archive">Archive project</button>'}`
    + '<button type="button" class="b-second" data-set="move">Move project</button>'
    + '<button type="button" class="b-second" data-set="delete">Delete project</button></div>'
    + '<div class="ask-buttons"><button type="button" class="b-main ask-yes" data-set="save">Save</button><button type="button" class="b-second" data-set="no">Not now</button></div></div>';
}

// Move's projects, under its shelves (handoff 8A): each project to put it in, and, for a sticker in one, the way back to
// the main wall. Starting a new one is the Project ring (handoff 23). projects: ui/logic/projects.mjs.
export function projectMoveHtml(scrap, projects = []) {
  if (!scrap || scrap.kind === 'project') return '';
  const here = projects.find((p) => p.id === scrap.project);
  const over = (p) => { const up = projects.find((q) => q.id === p.project); return up ? ` <span class="dim">in ${esc(nameOf(up))}</span>` : ''; };
  const pick = (p) => `<li><button type="button" class="pick" data-into="${esc(p.id)}">${STACK}<span>${esc(nameOf(p))}${over(p)}</span></button></li>`;
  const others = projects.filter((p) => p !== here);
  if (!here && !others.length) return '';
  return `<h3 class="sh move-sh">Move to a project</h3>${here ? `<p class="dim">In ${esc(nameOf(here))}.</p>` : ''}`
    + `${others.length ? `<ul class="shelf-picks">${others.map(pick).join('')}</ul>` : ''}`
    + (here ? '<p class="move-project-acts"><button type="button" class="b-second" data-into="">Back on the main wall</button></p>' : '');
}
