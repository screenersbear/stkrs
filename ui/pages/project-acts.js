// RENAME AND DELETE PROJECT, from the project's name in its head, its settings, or a held folder's options. Loaded only
// when one is pressed.
//
// RENAME (Starky, 2026-12-21: "there's also no way to rename a project"): the name was only in its settings, so the name
// in the head and a held folder now open a popup with just the name.
//
// DELETE (Starky, 2026-12-21: "there needs to be a delete project option with a confirmation, not just a archive
// option"). From the project's settings or a held folder's options. It always asks first, in the popup in the middle
// (ui/logic/hold-html.mjs has the words): keep what is in it (back on the main wall, as it is) or delete that too, which
// asks once more.
// ctx: { all(), save(scrap), remove(id), now() -> Date }
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { deleteAllAsk, deleteAsk } from '../logic/hold-html.mjs';
import { nameOf, projectWallOf, scatter, withSettings } from '../logic/projects.mjs';
import { MOST_TITLE } from '../logic/titles.mjs';

// Asks for the new name (the old one ready to change). Gives true when a new name was kept.
export async function renameProject(project, ctx) {
  const named = await ask({ title: 'Rename project', field: { label: 'Name', value: nameOf(project), most: MOST_TITLE, oneLine: true }, yes: 'Rename', no: 'Not now' });
  if (!named.ok || !named.text) return false;
  const next = withSettings(project, { name: named.text }, ctx.now().toISOString());
  if (next === project) return false;
  try { await ctx.save(next); } catch (error) { toast(error.message, true); return false; }
  toast(`Renamed ${nameOf(next)}.`);
  return true;
}

// onGone: run once the project is no more (back to the main wall). Gives true when it went.
export async function deleteProject(project, ctx, onGone = () => {}) {
  const first = await ask({ ...deleteAsk(project, ctx.all()), no: 'Not now' });
  if (!first.ok) return false;
  const inside = projectWallOf(ctx.all(), project.id);
  const all = first.pick === 'all';
  if (all && !(await ask({ ...deleteAllAsk(project, ctx.all()), no: 'Not now' })).ok) return false;
  try {
    if (all) for (const s of inside) await ctx.remove(s.id);
    else for (const s of scatter(ctx.all(), project.id, ctx.now().toISOString())) await ctx.save(s);
    await ctx.remove(project.id);
  } catch (error) {
    toast(error.message, true);
    return false;
  }
  onGone();
  const name = nameOf(project);
  toast(all ? `${name} and everything in it are gone.` : inside.length ? `${name} is gone. What was in it is on the main wall.` : `${name} is gone.`);
  return true;
}
