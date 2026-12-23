// THE STAGES PANEL, DRAWN (handoff items 10 and 29; mockup 23, and Starky, 2026-12-22: "it should have a way of
// switching between stages and then each stage has its own log"). On top the switch: a row per stage with its dot,
// "Stage 2", its name and "2 stickers · since 21 Dec" (or "empty"); the one he is on is a white row with Rename and
// Delete, every other has Go to; then All stages ("i like all stages") and New stage. Under it that stage's log: the
// chartreuse bar for an update about the project, then a row per thing in the stage, newest first: notes and pages (their
// kind dot) and page updates (a ring) open them; the project's own updates (a diamond) are boxes he can change, with
// an x. All stages shows every stage's log in one run, newest stage first; stage 1 ends "Project started".
// Pure strings; ui/pages/project-log.js wires them.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { cutOf, diamondSvg, dotColor, dotSvg, ringSvg } from './dots.mjs';
import { PROJECT_BAR, addBarHtml } from './log-html.mjs';
import { shownStamp } from './page-log.mjs';
import { dayOf } from './stages.mjs';
import { stageDot } from './stage-html.mjs';
import { columnOf } from './stage-column.mjs';

const RING = ringSvg(12); // a page's update, or the day the project started
const DIAMOND = diamondSvg(12); // the project's own update (handoff 27), so it reads apart from pages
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

// One row of the switch. go: what a press on it picks. here: he is on it. acts: its own buttons (the row he is on).
const words = (cap, name, small) => `<span class="sc-words"><span class="sh">${esc(cap)}</span><b>${esc(name)}</b><small>${esc(small)}</small></span>`;
const pickRow = (go, here, dot, text, acts = '') => (here
  ? `<li class="sc-pick here" aria-current="true">${dot}${text}${acts}</li>`
  : `<li class="sc-pick"><button type="button" class="sc-go" data-stage-pick="${go}">${dot}${text}<span class="b-second">Go to</span></button></li>`);

function switchHtml(stages, here, all) {
  const more = stages.length > 1;
  const row = (s) => {
    const on = !all && s.i === here;
    const acts = `<span class="sc-tools"><button type="button" class="b-second" data-stage-rename="${s.i}" aria-label="${esc(`Rename ${s.name}`)}">Rename</button>`
      + `${more ? `<button type="button" class="b-second" data-stage-delete="${s.i}" aria-label="${esc(`Delete ${s.name}`)}">Delete</button>` : ''}</span>`;
    return pickRow(s.i, on, stageDot(s.items.length, s.i === here), words(`Stage ${s.i + 1}${on ? ' · you are here' : ''}`, s.name, s.words), acts);
  };
  const every = more ? pickRow(-1, all, ringSvg(12), words(all ? 'You are here' : 'Everything', 'All stages', 'the whole project')) : '';
  return `<ol class="sc-switch">${stages.map(row).join('')}${every}</ol>`
    + `<button type="button" class="sc-new" data-stage-add><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span><span>New stage</span></button>`;
}

// here: the stage he is on (an index). all: every stage shown in one run.
export function stageColumnHtml(project, scraps, { here = 0, all = false } = {}) {
  const stages = columnOf(project, scraps);
  const log = (s) => {
    const began = s.i === 0 ? `<li class="sc-row sc-began">${RING}<span>Project started</span>${meta(dayOf(project.made))}</li>` : '';
    const rows = s.items.length || began ? `<ul class="sc-rows">${s.items.map(rowHtml).join('')}${began}</ul>` : '<p class="sc-empty">Nothing in this stage yet.</p>';
    return `<section class="sc-stage"><h4 class="sc-name">${esc(s.name)}</h4>${rows}</section>`;
  };
  const shown = all ? [...stages].reverse() : stages.filter((s) => s.i === here);
  return `<aside class="page-log project-log stage-col" aria-label="Stages"><h3 class="sh">Stages</h3>${switchHtml(stages, here, all)}`
    + `${addBarHtml('plog-words', PROJECT_BAR)}<div class="sc-stages">${shown.map(log).join('')}</div></aside>`;
}
