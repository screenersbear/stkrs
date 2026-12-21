// PROJECTS, PRESSED (handoff item 8A; ui/logic/projects.mjs keeps them, ui/logic/project-html.mjs draws them).
// Opening a project card shows its own wall: the same wall, on the project's light color, with a back button, its
// name and its settings in the band, and the jot bar reading "Add to this project". Making one: the New project folder
// at the end of the main wall's Projects row, or the Project ring on a note (ui/pages/page-acts.js). Nothing is dragged (handoff 9A).
// ctx: { all() -> every scrap, save(scrap), remove(id), now() -> Date, from: 'phone' or 'mac', render() }
import { archiveProject, restoreProject } from './stages.js';
import { ask } from '../components/ask.js';
import { toast } from '../components/toast.js';
import { inProject, isProject, nameOf, newProject, wallColorOf, withSettings } from '../logic/projects.mjs';
import { projectHeadHtml, projectSettingsHtml, updateCaption } from '../logic/project-html.mjs';
import { MOST_TITLE } from '../logic/titles.mjs';

const root = document.documentElement;

// The band and the wall for the project open now (null: the main wall). onBack, onSettings: its two buttons.
// view: 'wall' or 'notebook'; onView(view): the switch pressed.
// parent: the project it is inside, or null.
// onStage({ life, add, pick }): the stage path pressed (9C): open Life, New stage, or one stage only (an index).
export function showProject(project, { capture, onBack, onSettings, view = 'wall', onView = () => {}, onStage = () => {}, parent = null }) {
  const head = document.getElementById('project-head');
  // On the phone the head takes the top bar's place (as drawn); on the Mac it sits over the jot bar.
  const home = root.classList.contains('phone') ? document.querySelector('.win-bar') : document.querySelector('.top-band');
  if (head.parentElement !== home) home.prepend(head);
  head.hidden = !project;
  if (project) {
    root.dataset.project = project.id;
    root.style.setProperty('--project-wall', wallColorOf(project).hex);
    root.dataset.book = view;
    head.innerHTML = projectHeadHtml(project, view, { mac: !root.classList.contains('phone'), parent });
    head.onclick = (event) => {
      const nb = event.target.closest('.nb-tab[data-nb]');
      if (nb) return onView(nb.dataset.nb);
      if (event.target.closest('[data-life]')) return onStage({ life: true });
      if (event.target.closest('[data-stage-add]')) return onStage({ add: true });
      const pick = event.target.closest('[data-stage-pick]');
      if (pick) return onStage({ pick: Number(pick.dataset.stagePick) });
      const hit = event.target.closest('[data-proj]');
      if (hit?.dataset.proj === 'back') onBack();
      if (hit?.dataset.proj === 'settings') onSettings(project);
      if (hit?.dataset.proj === 'rename') onSettings(project, { rename: true }); // the name in the head (2026-12-21)
      return undefined;
    };
  } else {
    delete root.dataset.project;
    delete root.dataset.book;
    root.style.removeProperty('--project-wall');
    head.innerHTML = '';
  }
  capture.setHint(!project ? '' : view === 'notebook' ? 'New page' : 'Add to this project', project ? updateCaption(project) : '');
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

// New project (the dashed folder that ends the Projects row): asks only for a name, then opens the empty project, ready
// for its first sticker (mockup 12). onOpen(id): shows the project's wall.
// inside: the project whose wall it was pressed on, or null (the main wall); the new one starts in it.
export async function makeProject(ctx, onOpen, inside = null) {
  const named = await ask({ title: 'New project', words: `Only a name. It ${inside ? `goes inside ${nameOf(inside)} and ` : ''}opens empty, ready for its first sticker.`,
    field: { label: 'Name', placeholder: 'A name for the project', most: MOST_TITLE, oneLine: true }, yes: 'Start project', no: 'Not now' });
  if (!named.ok || !named.text) return;
  const project = newProject(named.text, { date: ctx.now(), from: ctx.from, project: inside?.id });
  if (await saveAll([project], ctx)) onOpen(project.id);
}

// Move in an open note (data-into): a project's id puts it in, '' takes it back to the main wall. (A new
// project is the Project ring, ui/pages/page-acts.js.) Gives [the note now, what to say] for the note to keep.
export async function moveToProject(note, into, ctx) {
  const now = ctx.now().toISOString();
  const project = ctx.all().find((s) => s.id === into && isProject(s));
  return [inProject(note, project ? project.id : '', now), project ? `Moved to ${nameOf(project)}.` : 'Back on the main wall.'];
}

// Project settings: name, description, wall color, Archive and Delete project (ui/pages/project-acts.js, asks
// first). onGone: run once the project is no more (back to the main wall).
// how.rename: only the Rename popup (the name in the head pressed).
export function openProjectSettings(project, ctx, onGone, how = {}) {
  if (how.rename) return import('./project-acts.js').then((m) => m.renameProject(project, ctx));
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
    if (act === 'delete') { close(); return import('./project-acts.js').then((m) => m.deleteProject(project, ctx, onGone)); }
    if (act === 'move') { close(); return import('./project-acts.js').then((m) => m.moveProject(project, ctx)); }
    if (act === 'archive') { close(); return archiveProject(project, ctx, onGone); }
    if (act === 'restore') { close(); return restoreProject(project, ctx); }
    return undefined;
  });
  panel.querySelector('#set-name').focus();
}
