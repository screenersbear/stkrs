// NEXT PHASE, PRESSED (handoff items 8B, 12 and 12B). Picking a phase on a page asks first, in a small sheet under the
// row: "New page for the shoot" makes a page joined to this one (ui/logic/thread.mjs), "Just mark it" does what Next
// phase always did (marks it, and writes "Next phase: a shoot" in the page's log). On a note, or taking a phase off,
// nothing is asked. Right after a new page in a project, its sheet may offer to start a stage of that name (12B).
// s: { scrap, view, ctx, keep(next, said), paint(), sheet, iso() } from ui/pages/scrap.js.
import { toast } from '../components/toast.js';
import { addBecame, dropBecame, labelOf, shortLabel } from '../logic/became.mjs';
import { addUpdate } from '../logic/page-log.mjs';
import { phasePage } from '../logic/thread.mjs';
import { offerFor } from '../logic/thread-html.mjs';
import { startStage } from '../logic/stages.mjs';

// Picking a phase only marks it (Starky, 2026-12-07): where it went is asked when he archives it. On a page it also
// writes a line in the log ("Next phase: an app change", handoff item 8B), ready for his own words.
function mark(what, had, s) {
  const { scrap, view, ctx, sheet } = s;
  const marked = had ? dropBecame(scrap, what, s.iso()) : addBecame(scrap, what, s.iso());
  const logged = !had && scrap.kind === 'page' ? { ...marked, text: addUpdate(marked.text, { words: `Next phase: ${labelOf(what).toLowerCase()}`, app: true }, ctx.now()) } : marked;
  if (logged !== marked) view.tab = 'log'; // where the log has its own tab, it opens on the new line
  const kept = s.keep(logged, had ? `Took off ${labelOf(what).toLowerCase()}.` : `Next phase: ${labelOf(what).toLowerCase()}.`);
  const line = logged !== marked && sheet.el.querySelector('.log-entry.app .log-text[data-entry="0"]');
  if (line) { line.focus(); line.setSelectionRange(line.value.length, line.value.length); }
  return kept;
}

// The new page for the phase, saved with the first page's mark and link, then opened in its place.
async function newPage(what, s) {
  const { scrap, ctx, sheet } = s;
  const words = sheet.el.querySelector('#phase-words')?.value ?? '';
  const from = document.documentElement.dataset.mode === 'phone' ? 'phone' : 'mac';
  const { page, child } = phasePage(scrap, what, ctx.all(), { date: ctx.now(), words, from });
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
    if (scrap.kind === 'page') view.open = ''; // on a page the choices fold away after a pick (handoff 14)
    if (!had && scrap.kind === 'page') { view.ask = view.ask === d.became ? '' : d.became; return s.paint(); } // asks first
    view.ask = '';
    return mark(d.became, had, s);
  }
  if (d.phaseMark) { view.ask = ''; return mark(d.phaseMark, false, s); }
  if (d.phaseNew) { view.ask = ''; view.open = ''; return newPage(d.phaseNew, s); }
  if (d.offer) return answerOffer(d.offer === 'yes', s);
  if (d.trailMore !== undefined) { view.more = true; return s.paint(); } // the folded middle of a long phase path
  if (d.open) return ctx.open(d.open); // a page of the thread
  return false;
}
