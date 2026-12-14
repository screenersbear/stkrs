// NEXT PHASE, PRESSED (handoff items 8B, 12, 12B and 20). Picking a phase on any note or page asks first, in a small
// sheet under the row: "Keep it here" keeps the idea in one note (a small note becomes a page in place, its log starts
// a part for the phase), "Give the shoot its own page" makes a page joined to this one (ui/logic/thread.mjs). Taking a
// phase off asks nothing. Right after a new page in a project, its sheet may offer to start a stage of that name (12B).
// s: { scrap, view, ctx, keep(next, said), paint(), sheet, iso() } from ui/pages/scrap.js.
import { toast } from '../components/toast.js';
import { labelOf, shortLabel } from '../logic/became.mjs';
import { aOf, keepHere, phasePage, takeOff } from '../logic/thread.mjs';
import { offerFor } from '../logic/thread-html.mjs';
import { startStage } from '../logic/stages.mjs';

// Keep it here (handoff 20): the note stays one piece; a small one becomes a page in place, and the log starts a
// part for the phase. Where the log has its own tab, it opens there.
function keep(what, s) {
  const { scrap, view, ctx, sheet } = s;
  const kept = keepHere(scrap, what, { date: ctx.now() });
  view.tab = 'log';
  const saved = s.keep(kept, `Kept here: now ${aOf(what)}.`);
  sheet.el.querySelector('#log-words')?.focus(); // the new part's bar, ready for his words
  return saved;
}

// A phase taken off (pressed again in the choices): off the path, its part folded into the one before.
const takeOffPhase = (what, s) => s.keep(takeOff(s.scrap, what, s.iso()), `Took off ${labelOf(what).toLowerCase()}.`);

// The new page for the phase, saved with the first page's mark and link, then opened in its place.
async function newPage(what, s) {
  const { scrap, ctx } = s;
  const from = document.documentElement.dataset.mode === 'phone' ? 'phone' : 'mac';
  const { page, child } = phasePage(scrap, what, ctx.all(), { date: ctx.now(), from });
  try { await ctx.save(child); await ctx.save(page); } catch (error) { toast(error.message, true); return; }
  toast(`New page for the ${shortLabel(what).toLowerCase()}. This one stays as it is.`);
  const project = child.project ? ctx.get(child.project) : null;
  ctx.open(child.id, { offer: offerFor(project, what) ? { what, project: project.id, since: child.made } : null });
}

// The stage offer answered: Start (a stage named after the phase, from the moment its page was made, so the page sits in it) or Not now. Either way
// it goes for good.
async function answerOffer(yes, s) {
  const { view, ctx } = s;
  const offer = view.offer;
  view.offer = null;
  const project = offer && ctx.get(offer.project);
  if (yes && project) {
    const next = startStage(project, shortLabel(offer.what), offer.since ? new Date(offer.since) : ctx.now());
    if (next !== project) {
      try { await ctx.save(next); toast(`Stage started: ${shortLabel(offer.what)}.`); } catch (error) { toast(error.message, true); }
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
    if (had) { view.ask = ''; return takeOffPhase(d.became, s); }
    view.ask = view.ask === d.became ? '' : d.became; // asks first, on every kind of note (handoff 20)
    return s.paint();
  }
  if (d.phaseKeep) { view.ask = ''; return keep(d.phaseKeep, s); }
  if (d.phaseNew) { view.ask = ''; view.open = ''; return newPage(d.phaseNew, s); }
  if (d.offer) return answerOffer(d.offer === 'yes', s);
  if (d.trailMore !== undefined) { view.more = true; return s.paint(); } // the folded middle of a long phase path
  if (d.open) return ctx.open(d.open); // a page of the thread
  return false;
}
