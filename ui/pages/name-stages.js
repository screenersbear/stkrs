// NAME ITS STAGES, PRESSED (item 29; ui/logic/name-stages.mjs draws it). Loaded once a project is made. It opens over the
// new project, which is saved already with one stage, "Started", so closing the app here loses nothing.
import { holdFocus } from '../components/hold-focus.js';
import { nameStagesHtml, namesToOffer, offeredHtml, stageLineField } from '../logic/name-stages.mjs';
import { MOST_STAGES } from '../logic/stages.mjs';
import { plannedStages, usedNames } from '../logic/stage-changes.mjs';
import { projectsOf } from '../logic/projects.mjs';
import { toast } from '../components/toast.js';

// Gives the names typed (none after Skip), or null after Cancel.
function askNames(used) {
  return new Promise((answer) => {
    const back = document.createElement('div');
    back.className = 'ask-back project-back';
    back.innerHTML = nameStagesHtml(used);
    document.body.append(back);
    const letGo = holdFocus(back);
    const list = back.querySelector('.ns-lines');
    const fields = () => [...list.querySelectorAll('input')];
    let at = fields()[0]; // the line he is on: a name he has used goes there
    const offer = () => { back.querySelector('.ns-used').innerHTML = offeredHtml(namesToOffer(used, fields().map((f) => f.value))); };
    const more = () => {
      if (fields().length < MOST_STAGES) list.insertAdjacentHTML('beforeend', stageLineField(fields().length + 1));
      fields().pop().focus();
    };
    const done = (names) => { document.removeEventListener('keydown', onKey, true); back.remove(); letGo(); answer(names); };
    function onKey(event) { // caught before anything under it
      if (event.key === 'Escape') { // the names he typed are kept (2026-12-24: they went with the project, without a word)
        event.stopImmediatePropagation(); event.preventDefault();
        const named = fields().map((f) => f.value).filter((v) => v.trim());
        return done(named.length ? named : null);
      }
      if (event.key !== 'Enter' || event.isComposing || !event.target.matches?.('.ns-lines input')) return;
      event.preventDefault();
      const next = fields()[fields().indexOf(event.target) + 1];
      if (next) next.focus(); else if (event.target.value.trim()) more();
    }
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('focusin', (event) => { if (event.target.matches('.ns-lines input')) at = event.target; });
    back.addEventListener('change', offer);
    back.addEventListener('click', (event) => { // a press beside it does nothing: it would throw the project away
      const use = event.target.closest('[data-use]');
      if (use) {
        const into = at.value.trim() ? fields().find((f) => !f.value.trim()) : at;
        if (!into) more();
        (into ?? at).value = use.dataset.use;
        (into ?? at).focus();
        return offer();
      }
      const act = event.target.closest('[data-ns]')?.dataset.ns;
      if (act === 'more') more();
      if (act === 'start') done(fields().map((f) => f.value).filter((v) => v.trim()));
      if (act === 'skip') done([]);
      if (act === 'cancel') done(null);
      return undefined;
    });
    at.focus();
  });
}

// Asks for the new project's stages and keeps them. Gives false when he pressed Cancel (whoever made the project takes it back).
// ctx: { all(), save(scrap) }
export async function nameStages(project, ctx) {
  const names = await askNames(usedNames(projectsOf(ctx.all())));
  if (!names) return false;
  const now = ctx.all().find((s) => s.id === project.id) ?? project;
  if (names.length) try { await ctx.save({ ...now, stages: plannedStages(names, now.made) }); } catch (error) { toast(error.message, true); }
  return true;
}
