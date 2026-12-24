// The weekly review of old notes (ui/logic/review.mjs): the popup once a week, the review sheet, and the bar on the
// wall while he steps out to look at other notes. The review waits until he presses Finish. Loaded only when needed.
// ctx: { all(), get(id), save(scrap), remove(id), open(id, after), now(), refresh() }
import { openSheet, sheetOpen } from '../components/sheet.js';
import { toast } from '../components/toast.js';
import { binnedSaid } from '../components/bin-undo.js';
import { ask } from '../components/ask.js';
import { isProject } from '../logic/projects.mjs';
import { projectTouched } from '../logic/wall-sections.mjs';
import { archive, isClosed, REVIEW_LAST_KEY, unarchive } from '../logic/became.mjs';
import { allPicked, KEPT_KEY, keptFrom, marked, oldNotes, onToNext, promptOptions, startReview, stepped, synced, toggled, withKept } from '../logic/review.mjs';
import { reviewBarHtml, reviewHtml, reviewSettingsHtml } from '../logic/review-html.mjs';

let review = null; // the review he is in, until Finish
let sheet = null;

const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* a private window: it asks again */ } };
const kept = (now) => keptFrom(read(KEPT_KEY), now);

// Options' part: how many wait now, and when it last asked.
export const settingsPart = (scraps, now = Date.now()) => reviewSettingsHtml({ waiting: oldNotes(scraps, now, kept(now)).length, last: read(REVIEW_LAST_KEY) ?? '' });

// The popup, once a week (app.js asks only when reviewDue says so). Nothing waiting: it asks again next week.
export async function weekly(ctx) {
  const now = ctx.now().getTime();
  write(REVIEW_LAST_KEY, new Date(now).toISOString());
  if (review) return;
  const old = oldNotes(ctx.all(), now, kept(now));
  if (!old.length) return;
  const answer = await ask(promptOptions(old.length));
  if (answer.ok && answer.pick) openReview(ctx, answer.pick);
  else toast('Not this week. The review is always in Options.');
}

// The review: a new one, or the one he stepped out of. mode: 'one' or 'list'.
export function openReview(ctx, mode) {
  const now = ctx.now().getTime();
  if (!review) review = startReview(oldNotes(ctx.all(), now, kept(now)).map((s) => s.id), mode);
  else if (mode) review = { ...review, mode };
  showBar(ctx, false);
  const notes = () => Object.fromEntries(review.ids.map((id) => [id, ctx.get(id)]).filter(([, s]) => s)
    .map(([id, s]) => [id, isProject(s) ? { ...s, touched: projectTouched(s, ctx.all()) } : s]));
  review = synced(review, notes(), isClosed); // what he did in a note he opened from here counts
  sheet = openSheet({ html: reviewHtml(review, notes(), now), label: 'Weekly review', onClose: () => { sheet = null; if (review) showBar(ctx, true); } });
  const el = sheet.el;
  const paint = () => {
    review = synced(review, notes(), isClosed);
    const at = el.querySelector('.sheet-body')?.scrollTop ?? 0;
    el.innerHTML = reviewHtml(review, notes(), ctx.now().getTime());
    el.querySelector('.sheet-body').scrollTop = at;
  };
  const iso = () => ctx.now().toISOString();
  const put = async (ids, what) => {
    for (const id of ids) {
      const scrap = ctx.get(id);
      if (!scrap) continue;
      if (what === 'archived') await ctx.save(archive(scrap, iso()), { quiet: true });
      if (what === 'pinned') await ctx.save({ ...scrap, pinned: true, changed: iso() }, { quiet: true });
      review = marked(review, id, what);
    }
  };

  el.addEventListener('click', async (event) => {
    const hit = event.target.closest('button');
    if (!hit || hit.disabled) return undefined;
    const id = review?.ids[review.at];
    const act = hit.dataset.review ?? hit.dataset.act;
    if (hit.dataset.tick) { review = toggled(review, hit.dataset.tick); return paint(); }
    if (hit.dataset.reviewOpen) { // closing the note, whatever he did in it, comes straight back here (Starky, 2026-12-15)
      const other = hit.dataset.reviewOpen;
      sheet.close(true);
      return ctx.open(other, () => setTimeout(() => { if (review && !sheetOpen()) openReview(ctx); }, 250)); // after its own close, and a Bin's removal
    }
    if (hit.dataset.reviewBack) {
      const back = hit.dataset.reviewBack;
      const scrap = ctx.get(back);
      const was = review.done[back];
      if (was === 'archived' && scrap) await ctx.save(unarchive(scrap, iso()), { quiet: true });
      if (was === 'pinned' && scrap) await ctx.save({ ...scrap, pinned: false, changed: iso() }, { quiet: true });
      if (was === 'kept') write(KEPT_KEY, JSON.stringify(Object.fromEntries(Object.entries(kept(Date.now())).filter(([k]) => k !== back))));
      review = marked(review, back, '');
      if (was === 'archived') toast('Back on the wall.');
      return paint();
    }
    if (act === 'close') return sheet.close();
    if (act === 'finish') return finish(ctx);
    if (act === 'one' || act === 'list') { review = { ...review, mode: act }; return paint(); }
    if (act === 'prev' || act === 'next') { review = stepped(review, act === 'prev' ? -1 : 1); return paint(); }
    if (act === 'archive' && id) { await put([id], 'archived'); review = onToNext(review); toast('Archived.'); return paint(); }
    if (act === 'pin' && id) { await put([id], 'pinned'); review = onToNext(review); toast('Pinned to the top.'); return paint(); } // Starky, 2026-12-22
    if (act === 'keep' && id) {
      write(KEPT_KEY, JSON.stringify(withKept(kept(Date.now()), id, Date.now())));
      review = onToNext(marked(review, id, 'kept'));
      return paint();
    }
    if (act === 'delete' && id) {
      const sure = await ask({ title: 'Delete this note?', words: 'It goes to the Bin for 30 days, then for good. Archive keeps it in your files instead.', yes: 'Delete', no: 'Not now' });
      if (!sure.ok) return undefined;
      const was = ctx.get(id);
      await ctx.remove(id);
      review = onToNext(marked(review, id, 'deleted'));
      binnedSaid(ctx, [was], {}, () => { review = marked(review, id, ''); if (sheet) paint(); });
      return paint();
    }
    if (act === 'pick-all') { review = allPicked(review); return paint(); }
    if (act === 'archive-picked') {
      const n = review.picked.length;
      const sure = await ask({ title: `Archive ${n} ${n === 1 ? 'note' : 'notes'}?`, words: 'They leave the wall and stay in your files. Bring any back here, or Restore it from the archive later.', yes: `Archive ${n}`, no: 'Not now' });
      if (!sure.ok) return undefined;
      await put([...review.picked], 'archived');
      toast(`Archived ${n}.`);
      return paint();
    }
    return undefined;
  });
  return sheet;
}

// Finish: the review ends; the next one comes in a week, or from Options.
function finish(ctx) {
  const n = Object.values(review?.done ?? {}).filter((w) => w === 'archived').length;
  review = null;
  showBar(ctx, false);
  sheet?.close();
  ctx.refresh?.();
  toast(`${n ? `Review done, ${n} archived.` : 'Review done.'} It is always in Options too.`);
}

// The bar at the foot of the wall while the review waits for him.
function showBar(ctx, on) {
  document.getElementById('review-bar')?.remove();
  if (!on || !review) return;
  const bar = document.createElement('div');
  bar.id = 'review-bar';
  bar.className = 'review-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Weekly review');
  bar.innerHTML = reviewBarHtml(review);
  bar.addEventListener('click', (event) => {
    const act = event.target.closest('[data-review]')?.dataset.review;
    if (act === 'resume') openReview(ctx);
    if (act === 'finish') finish(ctx);
  });
  document.body.append(bar);
  ctx.refresh?.();
}
