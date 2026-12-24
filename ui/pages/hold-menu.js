// A card's options after a press and hold on the wall (Starky, 2026-12-16; ui/logic/hold-html.mjs draws them). Loaded
// only on the first hold, so the wall opens as fast as before. The card stays picked out (`.held`) while they are open.
// ctx: { get(id), all(), save(scrap), remove(id), store(), now() -> Date, open(id), move(id) }
import { holdFocus } from '../components/hold-focus.js';
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { deleteAsk, holdMenuHtml } from '../logic/hold-html.mjs';
import { TINTS, withTint } from '../logic/dots.mjs';
import { unarchive } from '../logic/became.mjs';
import { isProject, WALL_COLORS, withSettings } from '../logic/projects.mjs';
import { archiveProject, restoreProject } from './stages.js';
import { archiveNote } from './wall-acts.js';
import { binnedSaid } from '../components/bin-undo.js';

let shown = null; // the options on screen now, so a second hold (or a right-click after a long press) opens no other

// Saves one scrap and says so; false (and why) when it could not be kept.
async function kept(ctx, scrap, said) {
  try { await ctx.save(scrap); if (said) toast(said); return true; } catch (error) { toast(error.message, true); return false; }
}

// Opens the options for the held card (an element with data-id).
export function openHoldMenu(card, ctx) {
  const scrap = ctx.get(card?.dataset.id);
  if (!scrap || shown) return null;
  const newest = () => ctx.get(scrap.id) ?? scrap; // another device may have changed it while the options were open
  card.classList.add('held');
  const back = document.createElement('div');
  back.className = 'ask-back hold-back';
  back.innerHTML = holdMenuHtml(scrap, ctx.all());
  document.body.append(back);
  shown = back;
  const letGo = holdFocus(back);
  const close = () => {
    document.removeEventListener('keydown', onKey, true);
    back.remove();
    letGo();
    card.classList.remove('held');
    shown = null;
  };
  function onKey(event) { if (event.key === 'Escape') { event.stopImmediatePropagation(); close(); } }
  document.addEventListener('keydown', onKey, true);
  // The finger that held the card is still down when the options rise under it, and letting go clicks whatever is
  // there now (a phone even sends a made-up mouse press there). So a press counts only once a finger or pointer came
  // down on the options (a key's press has no pointer: detail 0).
  let pressedHere = false;
  ['pointerdown', 'touchstart'].forEach((kind) => back.addEventListener(kind, () => { pressedHere = true; }, { passive: true }));
  back.addEventListener('click', (event) => {
    if (!pressedHere && event.detail !== 0) return undefined;
    if (event.target === back) return close();
    const color = event.target.closest('[data-hold-color]');
    if (color) { close(); return recolor(newest(), color.dataset.holdColor, ctx); }
    const act = event.target.closest('[data-hold]')?.dataset.hold;
    if (!act) return undefined;
    close();
    return act === 'no' ? undefined : pressed(act, newest(), ctx);
  });
  back.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  return back;
}

// A color picked: a sticker's paper, or a folder's wall color.
function recolor(scrap, id, ctx) {
  const now = ctx.now().toISOString();
  if (isProject(scrap)) {
    const next = withSettings(scrap, { wallColor: id }, now);
    return next === scrap ? undefined : kept(ctx, next, `${WALL_COLORS.find((c) => c.id === id)?.name} wall.`);
  }
  const next = withTint(scrap, id, now);
  return next === scrap ? undefined : kept(ctx, next, `${TINTS.find((t) => t.id === id)?.name ?? 'Shelf'} color.`);
}

// Open, Move (the note opens on its Move choices; a folder asks where), Rename (a folder), Pin, Archive, Restore or Delete.
async function pressed(act, scrap, ctx) {
  const now = ctx.now().toISOString();
  if (act === 'open') return ctx.open(scrap.id);
  if (act === 'move') return isProject(scrap) ? (await import('./project-acts.js')).moveProject(scrap, ctx) : ctx.move(scrap.id);
  if (act === 'pin') return kept(ctx, { ...scrap, pinned: !scrap.pinned, changed: now }, scrap.pinned ? 'Unpinned.' : 'Pinned to the top.');
  if (act === 'restore') return isProject(scrap) ? restoreProject(scrap, ctx) : kept(ctx, unarchive(scrap, now), 'Back on the wall.');
  if (act === 'archive') {
    if (isProject(scrap)) return archiveProject(scrap, ctx, () => {});
    return archiveNote(scrap, ctx, (next) => ctx.save(next));
  }
  if (act === 'delete') return remove(scrap, ctx);
  if (act === 'rename') return (await import('./project-acts.js')).renameProject(scrap, ctx);
  return undefined;
}

// Delete asks first, in the popup in the middle (his rule). A folder: Delete project (ui/pages/project-acts.js).
async function remove(scrap, ctx) {
  if (isProject(scrap)) return (await import('./project-acts.js')).deleteProject(scrap, ctx);
  const sure = await ask({ ...deleteAsk(scrap, ctx.all()), no: 'Not now' });
  if (!sure.ok) return;
  try {
    const was = ctx.get(scrap.id) ?? scrap;
    await ctx.remove(scrap.id);
    binnedSaid(ctx, [was]);
  } catch (error) {
    toast(error.message, true);
  }
}
