// THE UPDATE AND PROJECT RINGS, PRESSED (handoff item 22), on an open note or page. Loaded on the first press, so the
// wall opens as fast as before. Update shows a page's log with the bar ready to type in (a page with no updates shows
// none). Project, and "Start a project from this" in Move, make the note its own project (ui/logic/own-project.mjs):
// asked first, then saved, the new project opened, and a line with Undo that puts everything back.
// deps: { scrap, view, ctx, paint, sheet } from ui/pages/scrap.js.
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { ownAsk, ownProject, ownSaid, withoutOwnLine } from '../logic/own-project.mjs';

// Update: the log shows (the Log tab on the phone and in the Mac's notebook), the cursor in its bar.
function startLog({ view, paint, sheet }) {
  view.logOn = true;
  view.tab = 'log';
  paint();
  sheet.el.querySelector('#log-words')?.focus();
}

// Undo: the note back in the project it was in (or on the main wall), pinned as it was, the row left behind and the new
// project gone. Whatever was written in the note since stays.
async function undoOwn(made, was, ctx) {
  try {
    const now = ctx.get(was.id) ?? made.note;
    await ctx.save({ ...now, project: was.project, pinned: was.pinned, stage: was.stage ?? null, text: withoutOwnLine(now.text), changed: ctx.now().toISOString() });
    if (made.row) await ctx.remove(made.row.id);
    await ctx.remove(made.project.id);
    if (was.project) ctx.open(was.project); // back inside the project it came from
    toast('Put back as it was.');
  } catch (error) {
    toast(error.message, true);
  }
}

// Make this a project: it asks first, in the popup (Starky, 2026-12-21: "it should have a confirmation popup and not
// just make it a project"). Saves the project first, so the note never points at one that is not there.
async function makeOwn({ scrap, ctx, sheet }) {
  const made = ownProject(scrap, { date: ctx.now(), from: document.documentElement.dataset.from });
  if (!made) return;
  const sure = await ask(ownAsk(scrap, made.project));
  if (!sure.ok) return;
  try {
    for (const s of [made.project, made.note, made.row]) if (s) await ctx.save(s);
  } catch (error) {
    toast(error.message, true);
    return;
  }
  sheet.close();
  ctx.open(made.project.id); // a project opens its own wall
  toast(ownSaid(made), false, { label: 'Undo', run: () => undoOwn(made, scrap, ctx) });
}

// act: 'update', or 'project' (the ring, or Move's "Start a project from this").
export function pagePressed(act, deps) {
  return act === 'update' ? startLog(deps) : makeOwn(deps);
}
