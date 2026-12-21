// A PROJECT'S STAGES COLUMN, DRAWN (handoff item 10; the look of mockup 15). "Stages" over the chartreuse "Add an
// update/context" bar (updates about the whole project, landing in the current stage), then each stage newest first:
// its name (the current one on chartreuse; press it to show only that stage on the wall or the notebook), "From 12 Dec"
// or "11 to 12 Dec", and beside the current one the ring plus for Next stage. Under it, one row per thing that came in,
// newest first: notes and pages (their kind dot, the line, "Page · 12 Dec") and page updates (a ring, the words, the
// day and time) open them; the project's own updates are boxes he can change, with an x. Stage 1 ends "Project
// started". Rename and Remove sit quietly under each stage he made. Pure strings; ui/pages/project-log.js wires them.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { cutOf, diamondSvg, dotColor, dotSvg, ringSvg } from './dots.mjs';
import { PROJECT_BAR, addBarHtml } from './log-html.mjs';
import { shownStamp } from './page-log.mjs';
import { dayOf } from './stages.mjs';
import { tidyStages } from './stage-line.mjs';
import { columnOf } from './stage-column.mjs';

const RING = ringSvg(12); // a page's update, or the day the project started
const DIAMOND = diamondSvg(12); // the project's own update (handoff 27), so it reads apart from pages
export const NEXT_STAGE = `<button type="button" class="ring-btn stage-add" data-stage-add aria-label="Next stage">${icon('add', 16)}</button>`;
const KIND = { note: 'Note', points: 'Points', list: 'Checklist', page: 'Page' };

const meta = (words) => `<small class="sc-meta">${esc(words)}</small>`;
function rowHtml(item) {
  if (item.type === 'update') { // the project's own: a box he can change, and its x
    const when = shownStamp(item.entry.at);
    return `<li class="sc-row sc-own">${DIAMOND}<textarea class="log-text" data-entry="${item.index}" rows="1" aria-label="Project update from ${esc(when)}" placeholder="No words">${esc(item.entry.text)}</textarea>`
      + `${meta(when)}<button type="button" class="log-drop" data-log="drop" data-entry="${item.index}" aria-label="Remove the update from ${esc(when)}">${icon('close', 14)}</button></li>`;
  }
  const update = item.kind === 'update';
  const dot = update ? RING : dotSvg({ color: dotColor(item.shelf), cut: cutOf(item.kind) }, 12);
  const words = update ? item.words : item.line;
  const said = update ? shownStamp(item.stamp) : `${KIND[item.kind] ?? 'Note'} · ${dayOf(item.at)}`;
  return `<li class="sc-row"><button type="button" class="sc-open" data-open="${esc(item.id)}" aria-label="${esc(`${item.line}, ${said}`)}">${dot}<span>${esc(words)}</span>${meta(said)}</button></li>`;
}

// picked: the stage shown alone (-1 for all). armed: the stage whose Remove was pressed once (press again).
// phone: the Stages screen, with New stage beside its heading (handoff 27: one press away).
export function stageColumnHtml(project, scraps, { picked = -1, armed = -1, phone = false } = {}) {
  const real = tidyStages(project?.stages).length > 0;
  const stage = (s) => {
    const name = real
      ? `<button type="button" class="sc-name" data-stage-pick="${s.i}" aria-pressed="${picked === s.i}" aria-label="${esc(`Stage ${s.i + 1}${s.now ? ', now' : ''}: ${s.name}. Show only it`)}">${esc(s.name)}</button>`
      : `<p class="sc-name">${esc(s.name)}</p>`;
    const when = s.now ? `From ${dayOf(s.start)}` : s.span.replace(/ · .*$/, '');
    const began = s.i === 0 ? `<li class="sc-row sc-began">${RING}<span>Project started</span>${meta(dayOf(project.made))}</li>` : '';
    const rows = s.items.length || began ? `<ul class="sc-rows">${s.items.map(rowHtml).join('')}${began}</ul>` : '<p class="sc-empty">Nothing came in yet.</p>';
    const tools = real
      ? `<p class="sc-tools"><button type="button" class="b-second" data-stage-rename="${s.i}" aria-label="${esc(`Rename ${s.name}`)}">Rename</button>`
        + `<button type="button" class="b-second sc-remove" data-stage-remove="${s.i}"${armed === s.i ? ' data-armed="true"' : ''}>${armed === s.i ? 'Sure? Press again' : 'Remove'}</button></p>`
      : '';
    return `<li class="sc-stage${s.now ? ' now' : ''}"><div class="sc-head">${name}<span class="sc-when">${esc(when)}</span>${s.now ? NEXT_STAGE : ''}</div>${rows}${tools}</li>`;
  };
  const heading = phone ? '<div class="sc-top"><h3 class="sh">Stages</h3><button type="button" class="b-second sc-new" data-stage-add>New stage</button></div>' : '<h3 class="sh">Stages</h3>';
  return `<aside class="page-log project-log stage-col" aria-label="Stages">${heading}${addBarHtml('plog-words', PROJECT_BAR)}`
    + `<ol class="sc-stages">${columnOf(project, scraps).map(stage).join('')}</ol></aside>`;
}
