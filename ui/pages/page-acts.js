// THE UPDATE AND PROJECT RINGS, PRESSED (handoff item 22), on an open note or page. Loaded on the first press, so the
// wall opens as fast as before. Update shows a page's log with the bar ready to type in (a page with no updates shows
// none). The Project ring (where Move was, handoff 23) makes the note its own project (ui/logic/own-project.mjs):
// asked first, then saved, the new project opened, and a line with Undo that puts everything back. The note stays put
// (handoff 26); "Became a project" under its title opens the project.
// deps: { scrap, view, ctx, paint, sheet } from ui/pages/scrap.js.
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { notOwn, ownAsk, ownProject, ownSaid } from '../logic/own-project.mjs';

// Update: the log shows (the Log tab on the phone and in the Mac's notebook), the cursor in its bar.
function startLog({ view, paint, sheet }) {
  view.logOn = true;
  view.tab = 'log';
  paint();
  sheet.el.querySelector('#log-words')?.focus();
}

// Undo: the new project gone, and the note as it was (no "Became a project", no log line); whatever was written in it
// since stays. Back where the note lives: its project, or the main wall.
async function undoOwn(made, was, ctx, reopen = false) {
  try {
    const now = ctx.get(made.note.id) ?? made.note;
    await ctx.save(notOwn(now, made, was, ctx.now().toISOString()));
    await ctx.remove(made.project.id);
    if (now.project) ctx.open(now.project); // back inside the project it is in
    if (reopen) ctx.open(now.id); // Cancel: back in the note he was in
    toast('Put back as it was.');
  } catch (error) {
    toast(error.message, true);
  }
}

// Make this a project: it asks for the name first, in the popup (Starky, 2026-12-21: "it should ask you to name that
// project first"). Saves the project first, so the note never points at one that is not there. The note stays where
// it is (handoff 26); the new project opens, its "Where it started" line on top.
async function makeOwn({ scrap, ctx, sheet }) {
  const named = await ask(ownAsk(scrap));
  if (!named.ok) return;
  const made = ownProject(scrap, { name: named.text, date: ctx.now(), from: document.documentElement.dataset.from });
  if (!made) return;
  try {
    for (const s of [made.project, made.note]) await ctx.save(s);
  } catch (error) {
    toast(error.message, true);
    return;
  }
  sheet.close();
  ctx.open(made.project.id); // a project opens its own wall
  const { nameStages } = await import('./name-stages.js'); // item 29: its stages, over the new project
  if (!(await nameStages(made.project, ctx))) return undoOwn(made, scrap, ctx, true);
  toast(ownSaid(made), false, { label: 'Undo', run: () => undoOwn(made, scrap, ctx) });
}

// "Became a project" pressed: the note closes and the project opens.
function toProject({ scrap, ctx, sheet }) {
  sheet.close();
  ctx.open(scrap.becameProject);
}

// act: 'update', 'project' (the ring) or 'to-project' (the line under the title).
export function pagePressed(act, deps) {
  return act === 'update' ? startLog(deps) : act === 'to-project' ? toProject(deps) : makeOwn(deps);
}
