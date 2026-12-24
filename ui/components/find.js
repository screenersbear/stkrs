// The search under the bar: the magnifying glass opens and closes it, and what he types is looked for a moment after he
// stops (2026-12-24: the first letter held a big wall up). state: the page's own (ui/app.js): query, most, view, archive.
import { MOST_FOUND } from '../logic/search-html.mjs';

const $ = (id) => document.getElementById(id);

// Gives leave(): the search and the archive are left behind, as he goes elsewhere (a project opened from a search looked
// empty, still searching).
export function wireFind(state, render) {
  let timer = 0;
  const leave = () => {
    clearTimeout(timer);
    state.query = '';
    state.archive = false;
    $('find-text').value = '';
    $('find').hidden = true;
    $('search-btn').setAttribute('aria-expanded', 'false');
  };
  $('search-btn').addEventListener('click', () => {
    if (!$('find').hidden) { leave(); render(); return; }
    $('find').hidden = false;
    $('search-btn').setAttribute('aria-expanded', 'true');
    $('find-text').focus();
  });
  $('find-text').addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { state.query = $('find-text').value; state.most = MOST_FOUND; state.view = 'wall'; render(); }, 150);
  });
  return leave;
}
