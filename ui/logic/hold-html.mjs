// PRESS AND HOLD ON THE WALL (Starky, 2026-12-16: "allow press and hold on a folder or sticker to let you select it and
// see options like changing its color deleting or archiving from the wall"). Holding a card (or right-clicking it on the
// Mac) picks it out with a thick ink edge and opens its options: Color, Open, Move (2026-12-21), Rename (a folder), Pin (a
// sticker), Archive (or Restore) and Delete. A sticker's colors are its papers (handoff 99's tints, "Shelf" first); a
// folder's are its wall colors. Pure strings and sums;
// ui/pages/wall-hold.js notices the hold and ui/pages/hold-menu.js wires the options (both load on the first press).
import { escapeHtml as esc } from './markdown.mjs';
import { dotColor, TINTS } from './dots.mjs';
import { allInside, isProject, nameOf, parentsOf, projectWallOf, stickersOf, subProjectsOf, WALL_COLORS, wallColorOf } from './projects.mjs';
import { insideWords } from './nest.mjs';
import { onWall } from './scrap-format.mjs';
import { isClosed } from './became.mjs';
import { ownUpdates } from './bin.mjs';

const KIND = { note: 'Note', points: 'Points', list: 'Checklist', page: 'Page' }; // what it says over the held card's name

export const HOLD_MS = 500; // how long a press is held before the options open
export const HOLD_SLOP = 10; // how far the finger may wander (px) before it counts as a scroll, not a hold
const MOST_NAME = 60; // letters of the note's name at the top of its options

// True once the press has wandered further than `slop` from where it began ({ x, y } each).
export function movedOff(from, to, slop = HOLD_SLOP) {
  if (!from || !to) return true;
  return Math.hypot(to.x - from.x, to.y - from.y) > slop;
}

// What the options call the card: a project's name, a note's title, or its first line of words.
export function heldName(scrap) {
  if (isProject(scrap)) return nameOf(scrap);
  const first = String(scrap?.title || '').trim() || String(scrap?.text ?? '').split('\n').map((l) => l.replace(/^[-*#>\s]+|\[[ xX]\]\s*/g, '').trim()).find(Boolean) || '';
  if (!first) return 'This note';
  return first.length > MOST_NAME ? `${first.slice(0, MOST_NAME - 1).trimEnd()}…` : first;
}

// The colors to pick from: [{ id, name, fill, on }]. A sticker: Shelf (its shelf wash, no tint) then the papers. A
// folder: its wall colors.
export function heldColors(scrap) {
  if (isProject(scrap)) {
    const on = wallColorOf(scrap).id;
    return WALL_COLORS.map((c) => ({ id: c.id, name: c.name, fill: c.hex, on: c.id === on }));
  }
  const on = TINTS.some((t) => t.id === scrap?.tint) ? scrap.tint : '';
  const wash = `color-mix(in srgb, ${dotColor(scrap?.shelf)} 13%, #fff)`;
  return [{ id: '', name: 'Shelf', fill: wash, on: on === '' }, ...TINTS.map((t) => ({ id: t.id, name: t.name, fill: t.hex, on: t.id === on }))];
}

// The words the Delete popup asks with: { title, words, yes }. A folder with stickers in it (archived ones too) asks what
// becomes of them instead, as two big picks and no yes button: "keep" puts them (and any projects in it) back on the wall
// the folder was on, "all" throws them away too, all the way down (and deleteAllAsk asks once more). Delete project (Starky, 2026-12-21), from its settings or a held folder.
export function deleteAsk(scrap, scraps = []) {
  if (isProject(scrap)) {
    const inside = [...projectWallOf(scraps, scrap.id), ...subProjectsOf(scraps, scrap.id)];
    const n = inside.length;
    const up = parentsOf(scrap, scraps)[0];
    const its = (list) => `its ${insideWords(list).replace(/^1 (?!.* and )/, '')}`; // "its note", "its 3 notes"
    const title = `Delete ${nameOf(scrap)}?`;
    if (!n) return { title, words: 'The folder goes to the Bin for 30 days, with its stages and its log. Nothing is in it.', yes: 'Delete project' };
    return { title, words: 'The folder goes to the Bin for 30 days, with its stages and its log. What happens to what is in it?', yes: '', picks: [
      { id: 'keep', label: `Keep ${its(inside)}`, words: `${n === 1 ? 'It goes' : 'They go'} ${up ? `up into ${nameOf(up)}` : 'back on the main wall'}, as ${n === 1 ? 'it is' : 'they are'}.${ownUpdates(scrap).length ? ' The updates you wrote on the project stay too, as a page.' : ''}` },
      { id: 'all', label: `Delete ${its(allInside(scraps, scrap.id))} too`, words: 'Every note and page in it goes to the Bin with it, for 30 days.' }] };
  }
  return { title: 'Delete this note?', words: `"${heldName(scrap)}" goes to the Bin for 30 days, then for good.`, yes: 'Delete' };
}

// The second ask before a folder's stickers are thrown away with it: { title, words, yes }.
export function deleteAllAsk(project, scraps = []) {
  const inside = allInside(scraps, project?.id);
  const n = inside.length;
  const words = insideWords(inside);
  return { title: n === 1 ? `Delete its ${words.slice(2)} too?` : `Delete all ${words || '0 notes'} too?`,
    words: `Every note and page in ${nameOf(project)} goes to the Bin with it. You can put them back for 30 days.`, yes: n === 1 ? 'Delete it' : `Delete all ${n}` };
}

// The options popup for a held card. scraps: every scrap (a folder's count).
export function holdMenuHtml(scrap, scraps = []) {
  const project = isProject(scrap);
  const swatch = (c) => `<button type="button" class="b-choice swatch" data-hold-color="${esc(c.id)}" aria-pressed="${c.on}" aria-label="${esc(c.name)}"><span style="background:#fff;background:${c.fill}"></span><b>${esc(c.name)}</b></button>`;
  const button = (act, words) => `<button type="button" class="b-second" data-hold="${act}">${words}</button>`;
  const pin = project ? '' : button('pin', scrap.pinned ? 'Unpin' : 'Pin');
  const put = isClosed(scrap) ? button('restore', 'Restore') : button('archive', 'Archive');
  const subs = project ? subProjectsOf(scraps, scrap.id).filter(onWall).length : 0;
  const count = project ? `<p class="hold-count">${stickersOf(scraps, scrap.id).length} on its wall${subs ? ` · ${subs} project${subs === 1 ? '' : 's'}` : ''}</p>` : '';
  return `<div class="ask hold-menu" role="dialog" aria-modal="true" aria-labelledby="hold-title">`
    + `<p class="ask-sh hold-cap">${project ? 'Project' : KIND[scrap.kind]}</p><h2 class="ask-title" id="hold-title">${esc(heldName(scrap))}</h2>${count}`
    + `<h3 class="ask-sh" id="hold-colors">Color</h3><div class="swatches" role="group" aria-labelledby="hold-colors">${heldColors(scrap).map(swatch).join('')}</div>`
    + `<div class="hold-acts">${button('open', 'Open')}${project ? button('rename', 'Rename') : ''}${button('move', 'Move')}${pin}${put}${button('delete', 'Delete')}</div>`
    + '<div class="ask-buttons"><button type="button" class="b-second" data-hold="no">Not now</button></div></div>';
}
