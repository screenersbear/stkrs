// PROJECTS, PRESSED (handoff item 8A; ui/logic/projects.mjs keeps them, ui/logic/project-html.mjs draws them).
// Opening a project card shows its own wall: the same wall, on the project's light colour, with a back button, its
// name and its settings in the band, and the jot bar reading "Add to this project". Making one: New project in
// Options, "Start a project from this" in Move, or a card held over another card on the main wall.
// ctx: { all() -> every scrap, save(scrap), remove(id), now() -> Date, from: 'phone' or 'mac', render() }
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { bunch, inProject, isProject, nameOf, newProject, scatter, startFrom, topPlace, wallColorOf, withSettings } from '../logic/projects.mjs';
import { projectHeadHtml, projectSettingsHtml } from '../logic/project-html.mjs';
import { MOST_TITLE } from '../logic/titles.mjs';

const root = document.documentElement;

// The band and the wall for the project open now (null: the main wall). onBack, onSettings: its two buttons.
export function showProject(project, { capture, onBack, onSettings }) {
  const head = document.getElementById('project-head');
  // On the phone the head takes the top bar's place (as drawn); on the Mac it sits over the jot bar.
  const home = root.classList.contains('phone') ? document.querySelector('.win-bar') : document.querySelector('.top-band');
  if (head.parentElement !== home) home.prepend(head);
  head.hidden = !project;
  if (project) {
    root.dataset.project = project.id;
    root.style.setProperty('--project-wall', wallColorOf(project).hex);
    head.innerHTML = projectHeadHtml(project);
    head.onclick = (event) => {
      const hit = event.target.closest('[data-proj]');
      if (hit?.dataset.proj === 'back') onBack();
      if (hit?.dataset.proj === 'settings') onSettings(project);
    };
  } else {
    delete root.dataset.project;
    root.style.removeProperty('--project-wall');
    head.innerHTML = '';
  }
  capture.setHint(project ? 'Add to this project' : '');
}

// Saves each scrap in turn; gives false (and says why) when one could not be saved.
async function saveAll(list, ctx) {
  try {
    for (const scrap of list) await ctx.save(scrap);
    return true;
  } catch (error) {
    toast(error.message, true);
    return false;
  }
}

// Undo for a new project: its stickers go back where they were and the project file goes.
const undoMade = (project, before, ctx) => async () => {
  await saveAll(before.map((s) => ({ ...s, changed: ctx.now().toISOString() })), ctx);
  await ctx.remove(project.id);
};

// A held card let go over another while the signal showed (ui/pages/drag.js): a new project, or one more in it.
export async function bunchCards(heldId, underId, ctx) {
  const all = ctx.all();
  const held = all.find((s) => s.id === heldId);
  const under = all.find((s) => s.id === underId);
  const changed = bunch(under, held, { date: ctx.now(), from: ctx.from });
  if (!changed.length || !(await saveAll(changed, ctx))) return;
  if (isProject(under)) {
    toast(`Added to ${nameOf(under)}.`, false, { label: 'Undo', run: () => saveAll([{ ...held, changed: ctx.now().toISOString() }], ctx) });
    return;
  }
  toast(`Made a project: ${nameOf(changed[0])}.`, false, { label: 'Undo', run: undoMade(changed[0], [under, held], ctx) });
}

// New project (Options): asks only for a name, and puts its card at the top of the main wall.
export async function makeProject(ctx) {
  const named = await ask({ title: 'New project', words: 'Its card goes at the top of the wall. Drag stickers onto it, or use Move in a note.',
    field: { label: 'Name', placeholder: 'A name for the project', most: MOST_TITLE, oneLine: true }, yes: 'Make it', no: 'Not now' });
  if (!named.ok || !named.text) return;
  const project = newProject(named.text, { date: ctx.now(), from: ctx.from, place: topPlace(ctx.all()) });
  if (await saveAll([project], ctx)) toast(`Made a project: ${nameOf(project)}.`);
}

// Move in an open note (data-into): a project's id puts it in, '' takes it back to the main wall, 'new' starts a
// project from it. Gives [the note now, what to say] for the note to keep.
export async function moveToProject(note, into, ctx) {
  const now = ctx.now().toISOString();
  if (into === 'new') {
    const [project, moved] = startFrom(note, { date: ctx.now(), from: ctx.from });
    if (!project || !(await saveAll([project], ctx))) return [note, ''];
    return [moved, `Started ${nameOf(project)}. The note is in it.`];
  }
  const project = ctx.all().find((s) => s.id === into && isProject(s));
  return [inProject(note, project ? project.id : '', now), project ? `Moved to ${nameOf(project)}.` : 'Back on the main wall.'];
}

// Project settings: name, description, wall colour, and putting its stickers back (asks first; the project card
// goes, no note is lost). onGone: run once the project is no more (back to the main wall).
export function openProjectSettings(project, ctx, onGone) {
  const back = document.createElement('div');
  back.className = 'ask-back project-back';
  back.innerHTML = projectSettingsHtml(project);
  document.body.append(back);
  const panel = back.querySelector('.project-set');
  let wall = wallColorOf(project).id;
  const close = () => { document.removeEventListener('keydown', onKey, true); back.remove(); };
  function onKey(event) {
    if (event.key === 'Escape') { event.stopImmediatePropagation(); close(); }
    if (event.key === 'Enter' && event.target.id === 'set-name') { event.preventDefault(); save(); }
  }
  async function save() {
    const next = withSettings(project, { name: panel.querySelector('#set-name').value, description: panel.querySelector('#set-words').value, wallColor: wall }, ctx.now().toISOString());
    close();
    if (next !== project && (await saveAll([next], ctx))) toast('Project saved.');
  }
  async function putBack() {
    close();
    const sure = await ask({ title: 'Put its stickers back on the main wall?', words: `The ${nameOf(project)} card goes. Every sticker in it goes back on the main wall, as it is.`, yes: 'Put them back', no: 'Not now' });
    if (!sure.ok) return;
    if (!(await saveAll(scatter(ctx.all(), project.id, ctx.now().toISOString()), ctx))) return;
    await ctx.remove(project.id);
    onGone();
    toast('Back on the main wall.');
  }
  document.addEventListener('keydown', onKey, true);
  back.addEventListener('click', (event) => {
    if (event.target === back) return close();
    const swatch = event.target.closest('[data-wall]');
    if (swatch) {
      wall = swatch.dataset.wall;
      for (const s of panel.querySelectorAll('[data-wall]')) s.setAttribute('aria-pressed', String(s === swatch));
      return undefined;
    }
    const act = event.target.closest('[data-set]')?.dataset.set;
    if (act === 'save') return save();
    if (act === 'no') return close();
    if (act === 'scatter') return putBack();
    return undefined;
  });
  panel.querySelector('#set-name').focus();
}
