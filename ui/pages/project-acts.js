// RENAME, MOVE AND DELETE PROJECT, from the project's name in its head, its settings, or a held folder's options. Loaded only
// when one is pressed.
//
// RENAME (Starky, 2026-12-21: "there's also no way to rename a project"): the name was only in its settings, so the name
// in the head and a held folder now open a popup with just the name.
//
// MOVE (Starky, 2026-12-21: "allow nest of projects in wall"): puts the project inside another, or back on the main
// wall, with everything in it. Undo puts it back.
//
// DELETE (Starky, 2026-12-21: "there needs to be a delete project option with a confirmation, not just a archive
// option"). From the project's settings or a held folder's options. It always asks first, in the popup in the middle
// (ui/logic/hold-html.mjs has the words): keep what is in it (back on the wall the project was on, as it is) or delete that too, which
// asks once more.
// ctx: { all(), save(scrap), remove(id), now() -> Date }
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { binnedSaid } from '../components/bin-undo.js';
import { updatesPage } from '../logic/bin.mjs';
import { deleteAllAsk, deleteAsk } from '../logic/hold-html.mjs';
import { allInside, nameOf, parentsOf, scatter, withSettings } from '../logic/projects.mjs';
import { MOST_TITLE } from '../logic/titles.mjs';
import { MAIN, nestAsk, nestIn } from '../logic/nest.mjs';

// Asks for the new name (the old one ready to change). Gives true when a new name was kept.
export async function renameProject(project, ctx) {
  const named = await ask({ title: 'Rename project', field: { label: 'Name', value: nameOf(project), most: MOST_TITLE, oneLine: true, need: true }, yes: 'Rename', no: 'Not now' });
  if (!named.ok || !named.text) return false;
  const now = ctx.get(project.id) ?? project; // another device may have changed it while the popup was up
  const next = withSettings(now, { name: named.text }, ctx.now().toISOString());
  if (next === now) return false;
  try { await ctx.save(next); } catch (error) { toast(error.message, true); return false; }
  toast(`Renamed ${nameOf(next)}.`);
  return true;
}

// Asks where the project goes, then moves it.
export async function moveProject(project, ctx) {
  const asked = nestAsk(project, ctx.all());
  if (!asked) return toast('There is no other project to put it in yet.');
  const { ok, pick } = await ask({ ...asked, no: 'Not now' });
  if (!ok) return undefined;
  const newest = () => ctx.all().find((s) => s.id === project.id) ?? project; // it may have changed while he chose
  const from = parentsOf(project, ctx.all())[0]?.id ?? MAIN;
  const put = async (to) => {
    const next = nestIn(newest(), to, ctx.all(), ctx.now().toISOString());
    try { await ctx.save(next); return true; } catch (error) { toast(error.message, true); return false; }
  };
  if (!(await put(pick))) return undefined;
  const into = ctx.all().find((s) => s.id === pick);
  const said = into ? `Moved into ${nameOf(into)}.` : 'Back on the main wall.';
  return toast(said, false, { label: 'Undo', run: async () => { if (await put(from)) toast('Put back where it was.'); } });
}

// onGone: run once the project is no more (back to the main wall). Gives true when it went.
export async function deleteProject(project, ctx, onGone = () => {}) {
  const first = await ask({ ...deleteAsk(project, ctx.all()), no: 'Not now' });
  if (!first.ok) return false;
  const inside = allInside(ctx.all(), project.id);
  const up = parentsOf(project, ctx.all())[0]; // where what is kept goes: the project it is in, or the main wall
  const all = first.pick === 'all';
  if (all && !(await ask({ ...deleteAllAsk(project, ctx.all()), no: 'Not now' })).ok) return false;
  const now = ctx.get(project.id) ?? project;
  const moved = all ? [] : scatter(ctx.all(), project.id, ctx.now().toISOString());
  const was = [now, ...(all ? inside : moved.map((s) => ctx.get(s.id)))];
  const updates = all ? null : updatesPage(now, up?.id ?? '', { date: ctx.now(), from: ctx.from }); // his own updates stay, as a page
  try {
    if (all) for (const s of inside) await ctx.remove(s.id);
    for (const s of moved) await ctx.save(s);
    if (updates) await ctx.save(updates);
    await ctx.remove(project.id);
  } catch (error) {
    toast(error.message, true);
    return false;
  }
  onGone();
  const name = nameOf(project);
  const said = all ? `${name} and everything in it are in the Bin.` : inside.length ? `${name} is in the Bin. What was in it is ${up ? `in ${nameOf(up)}` : 'on the main wall'}.` : `${name} is in the Bin.`;
  binnedSaid(ctx, was, Object.fromEntries(moved.map((s) => [s.id, s])), updates ? () => ctx.unmake(updates) : undefined, said);
  return true;
}
