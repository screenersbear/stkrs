// NEXT PHASE, PRESSED (handoff items 8B, 12, 12B and 20). Picking a phase on any note or page asks first, in a small
// sheet under the row: "Keep it here" keeps the idea in one note (a small note becomes a page in place, its log starts
// a part for the phase), "Give the shoot its own page" makes a page joined to this one (ui/logic/thread.mjs). Both
// end with Undo. A phase kept here takes a press on the path: it asks "Not a video after all?" and takes it off
// (pressed again in the choices it goes at once); that too has Undo. Right after a new page in a project, its sheet may offer to start a stage of that name (12B).
// s: { scrap, view, ctx, keep(next, said), paint(), sheet, iso(), flush(), now } from ui/pages/scrap.js (now: the note as it is).
import { toast } from '../components/toast.js';
import { labelOf, shortLabel } from '../logic/became.mjs';
import { aOf, keepHere, phasePage, takeOff, unlinkPage } from '../logic/thread.mjs';
import { offeredStage, offerFor } from '../logic/thread-html.mjs';
import { homeOf, stagesOf } from '../logic/stages.mjs';
import { goToStage } from '../components/stage-here.js';

// Undo (Starky, 2026-12-21: "i accidentally made a page into a video... there needs to be a way to undo that"): the
// note back exactly as it was, while nothing has been written since. Written since: fallback(current) instead.
async function undoTo(was, made, s, fallback, said) {
  await s.flush?.(); // words still being typed count as written
  const now = s.now ?? s.ctx.get(was.id);
  const same = s.ctx.get(was.id)?.changed === made.changed && now?.changed === made.changed;
  await s.keep(same ? was : fallback(now ?? made));
  toast(said);
}

// Keep it here (handoff 20): the note stays one piece; a small one becomes a page in place, and the log starts a
// part for the phase. Where the log has its own tab, it opens there.
async function keep(what, s) {
  const { scrap, view, ctx, sheet } = s;
  const kept = keepHere(scrap, what, { date: ctx.now() });
  view.tab = 'log';
  const project = s.ctx.get(kept.project);
  view.offer = project && offerFor(project, what, homeOf(kept, project)) === 'move' ? what : ''; // a stage of that name is there: move to it?
  await s.keep(kept);
  toast(`Kept here: now ${aOf(what)}.`, false, { label: 'Undo', run: () => undoTo(scrap, kept, s, (n) => takeOff(n, what, s.iso()), `Not ${aOf(what)} after all.`) });
  sheet.el.querySelector('#log-words')?.focus(); // the new part's bar, ready for his words
}

// A phase taken off (asked on the path, or pressed again in the choices): off the path, its part folded into the one
// before. Undo puts it back.
async function takeOffPhase(what, s) {
  const was = s.scrap;
  const off = takeOff(was, what, s.iso());
  await s.keep(off);
  toast(`Took off ${labelOf(what).toLowerCase()}.`, false, { label: 'Undo', run: () => undoTo(was, off, s, (n) => n, `Back to ${aOf(what)}.`) });
}

// Undo its own page: the new page goes, and the first one loses the phase and its link (it opens again).
async function undoNewPage(page, child, ctx) {
  try {
    await ctx.unmake(child);
    const now = ctx.get(page.id) ?? page;
    await ctx.save(unlinkPage(now, child, ctx.now().toISOString()));
    ctx.open(page.id);
    toast(`No ${shortLabel(child.cameAs).toLowerCase()} page after all.`);
  } catch (error) { toast(error.message, true); }
}

// The new page for the phase, saved with the first page's mark and link, then opened in its place.
async function newPage(what, s) {
  const { scrap, ctx } = s;
  const from = document.documentElement.dataset.from;
  const { page, child } = phasePage(scrap, what, ctx.all(), { date: ctx.now(), from });
  try { await ctx.save(child); await ctx.save(page); } catch (error) { toast(error.message, true); return; }
  toast(`New page for the ${shortLabel(what).toLowerCase()}. This one stays as it is.`, false, { label: 'Undo', run: () => undoNewPage(page, child, ctx) });
  ctx.open(child.id, { offer: what });
}

// The stage offer answered: Start (a stage named after the phase, with the page in it, and he goes to it), Move (the
// page goes to the stage of that name), or Not now. Either way it goes for good.
async function answerOffer(yes, s) {
  const { view, ctx } = s;
  const what = view.offer;
  view.offer = '';
  const project = ctx.get(s.scrap.project);
  const kind = yes && project ? offerFor(project, what, homeOf(s.scrap, project)) : '';
  if (kind) {
    const { addStage, pinTo } = await import('../logic/stage-changes.mjs');
    if (kind === 'move') {
      const stage = offeredStage(project, what);
      return s.keep(pinTo(s.scrap, stage, s.iso()), `Moved to ${stage.name}.`);
    }
    const next = addStage(project, shortLabel(what), s.iso());
    const last = stagesOf(next).length - 1;
    if (next !== project) {
      try { await ctx.save(next); goToStage(next, last); await s.keep(pinTo(s.scrap, stagesOf(next)[last], s.iso())); toast(`New stage: ${shortLabel(what)}.`); } catch (error) { toast(error.message, true); }
    }
  }
  return s.paint();
}

// A press the phase code owns, or false. hit: the button pressed.
export function phasePressed(hit, s) {
  const { scrap, view, ctx } = s;
  const d = hit.dataset;
  if (d.became) {
    const had = scrap.became.includes(d.became);
    view.open = ''; // the choices fold away after a pick (handoff 14)
    view.off = '';
    if (had) { view.ask = ''; return takeOffPhase(d.became, s); }
    view.ask = view.ask === d.became ? '' : d.became; // asks first, on every kind of note (handoff 20)
    return s.paint();
  }
  if (d.phaseOff) { view.ask = ''; view.open = ''; view.off = view.off === d.phaseOff ? '' : d.phaseOff; return s.paint(); }
  if (d.phaseOffYes) { view.off = ''; return takeOffPhase(d.phaseOffYes, s); }
  if (d.phaseOffNo !== undefined) { view.off = ''; return s.paint(); }
  if (d.phaseCancel !== undefined) { view.ask = ''; return s.paint(); } // nothing marked (handoff 25)
  if (d.phaseKeep) { view.ask = ''; return keep(d.phaseKeep, s); }
  if (d.phaseNew) { view.ask = ''; view.open = ''; return newPage(d.phaseNew, s); }
  if (d.offer) return answerOffer(d.offer === 'yes', s);
  if (d.trailMore !== undefined) { view.more = true; return s.paint(); } // the folded middle of a long phase path
  if (d.open) return ctx.open(d.open); // a page of the thread
  return false;
}
