// A PROJECT'S STAGES COLUMN, DRAWN (handoff item 10). "Stages" over the chartreuse "Add an update/context" bar (updates
// about the whole project, landing in the current stage), then each stage newest first: a dot, "Stage 2 · now", its
// name (press to rename), when it started ("Started · 12 Dec") with "Next stage" beside the current one, then what came
// in during it on the hairline timeline: the project's updates as a page's log draws them (a box he can change, an x),
// and notes, pages and page updates as one-line rows that open them. Pressing a stage shows only it on the wall or the
// notebook. Pure strings; ui/pages/project-log.js wires them.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { cutOf, dotColor, dotSvg } from './dots.mjs';
import { addBarHtml, entryHtml } from './log-html.mjs';
import { dayOf } from './stages.mjs';
import { tidyStages } from './stage-line.mjs';
import { columnOf } from './stage-column.mjs';

const dot = (now) => `<i class="st-dot${now ? ' now' : ''}" aria-hidden="true"></i>`;
export const NEXT_STAGE = `<button type="button" class="stage-next" data-stage-add><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span><span>Next stage</span></button>`;

const thingHtml = (t) => `<li class="log-entry sc-thing"><div class="log-head"><p class="log-when">${esc(dayOf(t.at))}</p></div>`
  + `<button type="button" class="sc-open" data-open="${esc(t.id)}">${dotSvg(t.kind === 'update' ? {} : { color: dotColor(t.shelf), cut: cutOf(t.kind) }, 14)}<span>${esc(t.line)}</span></button></li>`;
const itemHtml = (item) => (item.type === 'update' ? entryHtml(item.entry, item.index) : thingHtml(item));

// picked: the stage shown alone (-1 for all). armed: the stage whose Remove was pressed once (press again).
export function stageColumnHtml(project, scraps, { picked = -1, armed = -1 } = {}) {
  const real = tidyStages(project?.stages).length > 0;
  const stage = (s) => {
    const label = `Stage ${s.i + 1}${s.now ? ' · now' : ''}`;
    const pick = real
      ? `<button type="button" class="sc-pick" data-stage-pick="${s.i}" aria-pressed="${picked === s.i}" aria-label="${esc(`${label}, ${s.name}: show only it`)}">${dot(s.now)}<span class="sh">${label}</span></button>`
      : `<p class="sc-pick">${dot(true)}<span class="sh">${label}</span></p>`;
    const name = real
      ? `<button type="button" class="sc-name" data-stage-rename="${s.i}" aria-label="${esc(`Rename ${s.name}`)}">${esc(s.name)}</button>`
      : `<p class="sc-name">${esc(s.name)}</p>`;
    const when = s.now ? `<div class="sc-now"><p class="sc-when">Started · ${esc(dayOf(s.start))}</p>${NEXT_STAGE}</div>` : `<p class="sc-when">${esc(s.span)}</p>`;
    const first = s.i === 0 ? `<p class="sc-began">Project started ${esc(dayOf(project.made))}</p>` : ''; // as Life of the project said
    const list = s.items.length ? `<ol class="log-list">${s.items.map(itemHtml).join('')}</ol>` : first ? '' : '<p class="sc-empty">Nothing came in yet.</p>';
    const remove = real ? `<button type="button" class="text-btn sc-remove" data-stage-remove="${s.i}"${armed === s.i ? ' data-armed="true"' : ''}>${armed === s.i ? 'Sure? Press again' : 'Remove stage'}</button>` : '';
    return `<li class="sc-stage${s.now ? ' now' : ''}">${pick}${name}${when}${list}${first}${remove}</li>`;
  };
  return `<aside class="page-log project-log stage-col" aria-label="Stages"><h3 class="sh">Stages</h3>${addBarHtml('plog-words')}`
    + `<ol class="sc-stages">${columnOf(project, scraps).map(stage).join('')}</ol></aside>`;
}
