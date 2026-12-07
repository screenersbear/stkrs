// PROJECTS, DRAWN (handoff item 8A; the 01 and 02 mockups of 2026-12-07). On the main wall a project is one white card
// like the others: the word "Project" with a small stack mark, its name, its description, the count of its stickers and
// a dot for each in its shelf's colour. A thin second edge behind it (hard and flat, ui/styles/projects.css) says it is
// a stack. Inside, the band at the top shows a back button, "Project" and its name, and the settings button; the jot
// bar reads "Add to this project". Pure strings; ui/pages/projects.js puts them on the page.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { dotColor, dotSvg, cutOf } from './dots.mjs';
import { marked } from './highlight.mjs';
import { descriptionOf, MOST_DESCRIPTION, nameOf, stickersOf, WALL_COLORS, wallColorOf } from './projects.mjs';
import { byPlace } from './order.mjs';
import { MOST_TITLE } from './titles.mjs';

export const MOST_DOTS = 12; // dots on a project card, then "+3"
const MOST_WORDS = 140; // letters of its description on the card

// The small stack mark: two hairline squares, one behind the other.
export const STACK = '<svg class="stack" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="4" y="1" width="9" height="9" rx="1.5"/><path d="M1 4v7.5A1.5 1.5 0 0 0 2.5 13H10"/></svg>';

const cut = (text, most) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);
const count = (n) => `${n} ${n === 1 ? 'sticker' : 'stickers'}`;

// One project card on the main wall. scraps: all of them, to find its stickers. query: search words.
export function projectCardHtml(project, scraps, { query = '' } = {}) {
  const inside = stickersOf(scraps, project.id).sort(byPlace);
  const name = nameOf(project);
  const words = cut(descriptionOf(project, scraps), MOST_WORDS);
  const dots = inside.slice(0, MOST_DOTS).map((s) => dotSvg({ color: dotColor(s.shelf), cut: cutOf(s.kind) }, 9)).join('');
  const more = inside.length > MOST_DOTS ? `<span class="more">+${inside.length - MOST_DOTS}</span>` : '';
  const said = `Project: ${name}, ${count(inside.length)}${project.pinned ? ', pinned' : ''}`;
  return `<article class="card project-card" data-id="${esc(project.id)}" data-project="true" style="--wall: ${wallColorOf(project).hex}">`
    + `<p class="card-top">${STACK}<span>Project</span></p>`
    + `<h3 class="card-title"><button type="button" class="card-open" data-open="${esc(project.id)}" aria-label="${esc(said)}">${marked(name, query)}</button></h3>`
    + `${words ? `<p class="card-body">${marked(words, query)}</p>` : ''}`
    + `<p class="card-foot project-foot"><span>${count(inside.length)}</span><span class="project-dots">${dots}${more}</span></p></article>`;
}

// The band's head inside a project: back, "Project" over its name, settings.
export function projectHeadHtml(project) {
  return `<button type="button" class="ring-btn" data-proj="back" aria-label="Back to the main wall">${icon('back')}</button>`
    + `<p class="project-name"><span class="sh">Project</span><b>${esc(nameOf(project))}</b></p>`
    + `<button type="button" class="ring-btn" data-proj="settings" aria-label="Project settings">${icon('options')}</button>`;
}

// Project settings (a sheet at the foot of the phone, a popup on the Mac): name, description, wall colour, and "Put its
// stickers back on the main wall". The chosen colour has a thick ink ring and its name in ink, so colour is never the
// only sign. Save keeps it; Not now leaves it as it was.
export function projectSettingsHtml(project) {
  const on = wallColorOf(project).id;
  const swatch = (c) => `<button type="button" class="swatch" data-wall="${c.id}" aria-pressed="${c.id === on}" aria-label="${c.name}"><span style="background:${c.hex}"></span><b>${c.name}</b></button>`;
  return `<div class="ask project-set" role="dialog" aria-modal="true" aria-labelledby="set-title"><h2 class="sh" id="set-title">Project settings</h2>`
    + `<label class="ask-sh" for="set-name">Name</label><input id="set-name" class="set-line" maxlength="${MOST_TITLE}" value="${esc(nameOf(project))}" enterkeyhint="done">`
    + `<label class="ask-sh" for="set-words">Description</label><textarea id="set-words" class="set-line" rows="2" maxlength="${MOST_DESCRIPTION}" placeholder="What it is about">${esc(project.text ?? '')}</textarea>`
    + `<h3 class="ask-sh" id="set-wall">Wall colour</h3><div class="swatches" role="group" aria-labelledby="set-wall">${WALL_COLORS.map(swatch).join('')}</div>`
    + '<button type="button" class="text-btn set-scatter" data-set="scatter">Put its stickers back on the main wall</button>'
    + '<div class="ask-buttons"><button type="button" class="ask-yes" data-set="save">Save</button><button type="button" class="text-btn" data-set="no">Not now</button></div></div>';
}

// The signal over a card while a held card waits on it (drag to bunch): "Make a project", or "Add to <name>" over a
// project card.
export const bunchWords = (under) => (under?.dataset?.project ? `Add to ${under.querySelector('.card-title')?.textContent ?? 'this project'}` : 'Make a project');

// Move's projects, under its shelves (handoff 8A): "Start a project from this", each project to put it in, and, for a
// sticker in one, the way back to the main wall. projects: his projects (ui/logic/projects.mjs).
export function projectMoveHtml(scrap, projects = []) {
  if (!scrap || scrap.kind === 'project') return '';
  const here = projects.find((p) => p.id === scrap.project);
  const pick = (p) => `<li><button type="button" class="pick" data-into="${esc(p.id)}">${STACK}<span>${esc(nameOf(p))}</span></button></li>`;
  const others = projects.filter((p) => p !== here);
  return `<h3 class="sh move-sh">Move to a project</h3>${here ? `<p class="dim">In ${esc(nameOf(here))}.</p>` : ''}`
    + `${others.length ? `<ul class="shelf-picks">${others.map(pick).join('')}</ul>` : ''}`
    + `<p class="move-project-acts">${here ? `<button type="button" class="text-btn" data-into="">Back on the main wall</button>` : ''}`
    + '<button type="button" class="text-btn" data-into="new">Start a project from this</button></p>';
}
