// A PROJECT'S STAGES (handoff items 9C, 10 and 29): New stage, renaming and deleting a stage (pressed in the Stages
// panel, ui/pages/project-log.js), and Archive project. The logic is in ui/logic/stages.mjs, stage-html.mjs and
// name-stages.mjs. Loaded only when pressed.
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { binnedSaid } from '../components/bin-undo.js';
import { openNow } from '../components/sheet.js';
import { stagesOf, MOST_STAGE_NAME } from '../logic/stages.mjs';
import { addStage, deleteStage, fixPins, renameStage, usedNames } from '../logic/stage-changes.mjs';
import { nameOf, projectsOf } from '../logic/projects.mjs';
import { onWall } from '../logic/scrap-format.mjs';
import { rowName } from '../logic/words.mjs';
import { archive, BECAME, shortLabel, unarchive } from '../logic/became.mjs';
import { attachTo } from '../components/attach.js';

// The project as it is now: another device may have changed it while a popup was up.
const newest = (project, ctx) => ctx.get(project.id) ?? project;
const iso = (ctx) => ctx.now().toISOString();
async function saved(ctx, scrap, said) {
  try { await ctx.save(scrap); if (said) toast(said); return true; } catch (error) { toast(error.message, true); return false; }
}

// New stage: one typed box, the names he has used as chips under it, and Add stage. It goes at the end, empty.
// Gives true once it is there: the project then goes to it.
export async function newStage(project, ctx) {
  const names = usedNames(projectsOf(ctx.all()));
  const named = await ask({ title: 'New stage', words: `It goes after ${stagesOf(project).pop().name}. Nothing moves; what you add while you are on it lands there.`,
    field: { label: 'Name', placeholder: 'A name for the stage', most: MOST_STAGE_NAME, oneLine: true, need: true },
    names: names.length ? { heading: 'Names you have used', items: names } : null, yes: 'Add stage', no: 'Cancel' });
  if (!named.ok) return false;
  const now = newest(project, ctx);
  const next = addStage(now, named.text, iso(ctx));
  if (next === now) { toast('A project holds 30 stages at most.', true); return false; }
  return saved(ctx, next, `New stage: ${stagesOf(next).pop().name}.`);
}

// Rename stage i: the popup with its name in the box. A blank name leaves it as it was.
export async function renameStageAsk(project, i, ctx) {
  const named = await ask({ title: 'Rename this stage', field: { label: 'Name', value: stagesOf(project)[i].name, most: MOST_STAGE_NAME, oneLine: true, need: true }, yes: 'Rename', no: 'Cancel' });
  if (!named.ok) return;
  const now = newest(project, ctx);
  const at = stagesOf(now).findIndex((s) => s.start === stagesOf(project)[i].start); // the same stage, wherever it is now
  const next = renameStage(now, at, named.text, iso(ctx));
  if (next === now || !(await saved(ctx, next, 'Stage renamed.'))) return;
  for (const note of fixPins(ctx.all(), next, iso(ctx))) await saved(ctx, note); // their files say its name
}

// Delete stage i: always asks; one that holds things asks what becomes of them. Gives true when it went.
export async function deleteStageNow(project, i, ctx) {
  const { deleteStageAsk } = await import('../logic/name-stages.mjs');
  const sure = await ask(deleteStageAsk(project, ctx.all(), i));
  if (!sure.ok) return false;
  if (openNow()?.docked) openNow().close(true); // a page open beside the list may be one that goes
  const now = newest(project, ctx);
  const at = stagesOf(now).findIndex((s) => s.start === stagesOf(project)[i].start);
  const plan = deleteStage(now, ctx.all(), at, sure.pick || 'keep', iso(ctx));
  if (!plan) return false;
  const was = [now, ...[...plan.save.map((s) => s.id), ...plan.remove].map((id) => ctx.get(id))];
  const wrote = Object.fromEntries([...plan.save, plan.project].map((s) => [s.id, s]));
  try {
    for (const note of plan.save) await ctx.save(note);
    for (const id of plan.remove) await ctx.remove(id);
    await ctx.save(plan.project);
  } catch (error) { toast(error.message, true); return false; }
  binnedSaid(ctx, was, wrote, undefined, `Deleted the stage ${stagesOf(now)[at].name}.`);
  return true;
}

// Archive project (in its settings): the Archive popup from item 8C. The folder and its stickers leave the wall
// together and keep the whole path; Routes shows the project by what it became. Undo brings it back.
export async function archiveProject(project, ctx, onGone) {
  const items = BECAME.map((b) => ({ id: b.id, label: shortLabel(b.id), on: project.became.includes(b.id) }));
  const put = await ask({ title: 'Archive this project?', words: 'Its folder and its notes leave the wall together, with every stage.',
    choices: { heading: 'What did it become?', items },
    field: { heading: 'Where did it go?', label: 'Where did it go?', value: project.filedNote, placeholder: 'A link, a place or a date', oneLine: true },
    file: { label: 'Add a file' }, yes: 'Archive', no: 'Not now' });
  if (!put.ok) return;
  const first = await startedWith(project, ctx);
  const pinned = newest(project, ctx).pinned;
  let next = newest(project, ctx);
  if (put.files.length) next = await attachTo(next, put.files, ctx.store(), iso(ctx), (why) => toast(why, true));
  const done = archive(next, iso(ctx), put.text, put.picked);
  try { await ctx.save(done); if (first) await ctx.save(archive(first, iso(ctx))); } catch (error) { toast(error.message, true); return; }
  onGone();
  toast(`Archived ${nameOf(project)}. It shows in Routes.`, false, { label: 'Undo', run: async () => {
    if (first) await ctx.save({ ...unarchive(newest(first, ctx), iso(ctx)), pinned: first.pinned });
    return saved(ctx, { ...unarchive(newest(project, ctx), iso(ctx)), pinned }, 'Back on the wall.');
  } });
}

// The note the project started from, when it is still on the wall and he says it goes too (2026-12-24: it stayed behind,
// loose, once the project was finished). Gives the note, or null.
async function startedWith(project, ctx) {
  const note = project.startedFrom && ctx.get(project.startedFrom);
  if (!note || !onWall(note)) return null;
  const also = await ask({ title: 'Archive the note it started from too?', words: `“${rowName(note)}” is still on the wall.`, yes: 'Archive it too', no: 'Leave it' });
  return also.ok ? newest(note, ctx) : null;
}

// Restore project (its settings, from the archive): back on the wall with its stickers.
export const restoreProject = (project, ctx) => saved(ctx, unarchive(project, iso(ctx)), 'Back on the wall.');
