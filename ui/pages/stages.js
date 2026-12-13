// A PROJECT'S STAGES (handoff items 9C and 10): New stage, renaming and removing a stage (pressed in the Stages
// column, ui/pages/project-log.js), and Archive project. The logic is in
// ui/logic/stages.mjs and ui/logic/stage-html.mjs.
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { fixPins, startStage, removeStage, renameStage, tidyStages, usedNames, MOST_STAGE_NAME } from '../logic/stages.mjs';
import { stageHeadHtml } from '../logic/stage-html.mjs';
import { nameOf, projectsOf } from '../logic/projects.mjs';
import { archive, BECAME, shortLabel, unarchive } from '../logic/became.mjs';
import { attachTo } from '../components/attach.js';

const iso = (ctx) => ctx.now().toISOString();
async function saved(ctx, scrap, said) {
  try { await ctx.save(scrap); if (said) toast(said); return true; } catch (error) { toast(error.message, true); return false; }
}

// New stage: one typed box, the names he has used as chips under it, and Start stage. It starts now.
export async function newStage(project, ctx) {
  const names = usedNames(projectsOf(ctx.all()).concat(ctx.all().filter((s) => s.id === project.id)));
  const first = !tidyStages(project.stages).length;
  const named = await ask({ title: 'New stage', words: `Starts today. What you add from now on lands in this stage.${first ? ' The time before it becomes stage 1, Idea.' : ''}`,
    field: { label: 'Name', placeholder: 'A name for the stage', most: MOST_STAGE_NAME, oneLine: true },
    names: names.length ? { heading: 'Names you have used', items: names } : null, yes: 'Start stage', no: 'Not now' });
  if (!named.ok || !named.text) return;
  const next = startStage(project, named.text, ctx.now());
  if (next === project) return false;
  return saved(ctx, next, `Stage started: ${tidyStages(next.stages).slice(-1)[0].name}.`); // true: the project then shows it (handoff 17)
}

// Rename stage i: the popup with its name in the box. A blank name leaves it as it was.
export async function renameStageAsk(project, i, ctx) {
  const named = await ask({ title: 'Rename this stage', field: { label: 'Name', value: tidyStages(project.stages)[i]?.name ?? '', most: MOST_STAGE_NAME, oneLine: true }, yes: 'Rename', no: 'Not now' });
  if (!named.ok) return;
  const next = renameStage(project, i, named.text, iso(ctx));
  if (next !== project && await saved(ctx, next, 'Stage renamed.')) await repin(project, next, ctx);
}

// Remove stage i (pressed twice, like Bin): its time folds into the one before. What was pinned to it goes back to its date.
export async function removeStageNow(project, i, ctx) {
  const next = removeStage(project, i, iso(ctx));
  if (await saved(ctx, next, 'Stage removed. Its time is in the one before.')) await repin(project, next, ctx, i);
}

// The notes pinned to the project's stages (handoff 13), kept in step with a rename or a removal.
async function repin(before, after, ctx, removed = -1) {
  for (const note of fixPins(ctx.all(), before.id, before.stages, after.stages, iso(ctx), removed)) await saved(ctx, note);
}

// Archive project (in its settings): the Archive popup from item 8C. The folder and its stickers leave the wall
// together and keep the whole path; Routes shows the project by what it became. Undo brings it back.
export async function archiveProject(project, ctx, onGone) {
  const items = BECAME.map((b) => ({ id: b.id, label: shortLabel(b.id), on: project.became.includes(b.id) }));
  const put = await ask({ title: 'Archive this project?', words: 'Its folder and its stickers leave the wall together, with every stage.',
    choices: { heading: 'What did it become?', items },
    field: { heading: 'Where did it go?', label: 'Where did it go?', value: project.filedNote, placeholder: 'A link, a place, a date, or why it is put away', oneLine: true },
    file: { label: 'Add a file' }, yes: 'Archive', no: 'Not now' });
  if (!put.ok) return;
  let next = project;
  if (put.files.length) next = await attachTo(next, put.files, ctx.store(), iso(ctx), (why) => toast(why, true));
  const done = archive(next, iso(ctx), put.text, put.picked);
  try { await ctx.save(done); } catch (error) { toast(error.message, true); return; }
  onGone();
  toast(`Archived ${nameOf(project)}. It shows in Routes.`, false, { label: 'Undo', run: () => ctx.save(unarchive(done, iso(ctx))) });
}

// Restore project (its settings, from the archive): back on the wall with its stickers.
export const restoreProject = (project, ctx) => saved(ctx, unarchive(project, iso(ctx)), 'Back on the wall.');

// Over the wall, or the notebook's list, when one stage is shown alone: its head, with All stages to clear it.
export function showStageHead(el, project, i, count, phone = false) {
  const into = el.querySelector('.nb-side') ?? el;
  into.querySelector(':scope > .stage-head')?.remove();
  into.insertAdjacentHTML('afterbegin', stageHeadHtml(project, i, count, { phone }));
}
