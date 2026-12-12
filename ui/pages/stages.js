// A PROJECT'S STAGES (handoff item 9C): New stage, Life of the project (a panel at the right of the wall on the Mac,
// the whole screen on the phone), renaming and removing a stage, and Archive project. The logic is in
// ui/logic/stages.mjs and ui/logic/stage-html.mjs.
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { startStage, removeStage, renameStage, tidyStages, usedNames, MOST_STAGE_NAME } from '../logic/stages.mjs';
import { lifeHtml, stageHeadHtml } from '../logic/stage-html.mjs';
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
  const next = startStage(project, named.text, ctx.now()); // with its line in the project's log
  if (next !== project) await saved(ctx, next, `Stage started: ${tidyStages(next.stages).slice(-1)[0].name}.`);
}

// Life of the project, drawn into el. view: { mac, picked } and what pressing does: onPick(i or -1), onClose(),
// onOpen(id). Pressing a stage's name renames it; Remove asks by pressing twice, like Bin.
export function showLife(el, project, ctx, view) {
  let armed = -1;
  const paint = () => {
    const now = ctx.all().find((s) => s.id === project.id) ?? project;
    el.innerHTML = lifeHtml(now, ctx.all(), { mac: view.mac, picked: view.picked, armed, name: nameOf(now) });
    return now;
  };
  let current = paint();
  el.onclick = async (event) => {
    const hit = (key) => event.target.closest(`[data-${key}]`);
    if (hit('life-close')) return view.onClose();
    if (hit('stage-add')) return newStage(current, ctx);
    const opened = hit('open');
    if (opened) return view.onOpen(opened.dataset.open);
    const pick = hit('stage-pick');
    if (pick) return view.onPick(view.picked === Number(pick.dataset.stagePick) ? -1 : Number(pick.dataset.stagePick));
    const rename = hit('stage-rename');
    if (rename) {
      const i = Number(rename.dataset.stageRename);
      const named = await ask({ title: 'Rename this stage', field: { label: 'Name', value: tidyStages(current.stages)[i]?.name ?? '', most: MOST_STAGE_NAME, oneLine: true }, yes: 'Rename', no: 'Not now' });
      if (named.ok) { const next = renameStage(current, i, named.text, iso(ctx)); if (next !== current) await saved(ctx, next, 'Stage renamed.'); }
      return undefined;
    }
    const remove = hit('stage-remove');
    if (remove) {
      const i = Number(remove.dataset.stageRemove);
      if (armed !== i) { armed = i; current = paint(); return undefined; }
      armed = -1;
      view.onPick(-1);
      return saved(ctx, removeStage(current, i, iso(ctx)), 'Stage removed. Its time is in the one before.');
    }
    return undefined;
  };
  return { repaint: () => { current = paint(); } };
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
export function showStageHead(el, project, i, count) {
  const into = el.querySelector('.nb-side') ?? el;
  into.querySelector(':scope > .stage-head')?.remove();
  into.insertAdjacentHTML('afterbegin', stageHeadHtml(project, i, count));
}
