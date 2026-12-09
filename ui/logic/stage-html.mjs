// A PROJECT'S STAGES ON SCREEN (handoff item 9C, mockups 09 and 10): the path in the project's head, the same dots on
// its folder, Life of the project, and the head over a wall that shows one stage only. Pure strings.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { cutOf, dotColor, dotSvg } from './dots.mjs';
import { dayOf, lifeOf, tidyStages } from './stages.mjs';

// The stages to draw: his, or with none, one "Started" from the day the project began.
export const shownStages = (project) => {
  const stages = tidyStages(project?.stages);
  return stages.length ? stages : [{ name: 'Started', start: project?.made ?? '' }];
};

const dot = (now) => `<i class="st-dot${now ? ' now' : ''}" aria-hidden="true"></i>`;
const ADD = `<button type="button" class="ring-btn stage-add" data-stage-add aria-label="New stage">${icon('add', 16)}</button>`;
// The words that say what the path is (Starky, 2026-12-09: "not totally clear what this does"): a small STAGES over it,
// "Next stage" beside the plus, and while there is only the first stage a grey line on how it works (the Mac; the
// phone's bar has room only for the STAGES word).
const NEXT = `<button type="button" class="stage-next" data-stage-add><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span><span>Next stage</span></button>`;
export const STAGE_HINT = 'Mark when the project moves on. Press a stage to see only what came in then.';
const hintOf = (project) => (tidyStages(project?.stages).length ? '' : `<p class="stage-hint">${STAGE_HINT}</p>`);

// The path in the project's head. Phone: one button (it opens Life of the project): a dot per stage joined by a
// hairline, the current one marked, its name beside it; then a dotted line to the ring plus. Mac: each stage its own
// button with its name and start date under it (pressing one shows only it, and Life beside the wall).
export function stagePathHtml(project, { mac = false } = {}) {
  const stages = shownStages(project);
  const last = stages.length - 1;
  if (mac) {
    const one = (s, i) => `<button type="button" class="st" data-stage-pick="${i}" aria-label="${esc(`Stage ${i + 1}, ${s.name}${i === last ? ', now' : ''}: show only it`)}">${dot(i === last)}<b>${esc(s.name)}</b><small>${esc(dayOf(s.start))}</small></button>`;
    return `<div class="stage-path mac" role="group" aria-label="Stages"><p class="sh stage-label" aria-hidden="true">Stages</p><div class="st-row">${stages.map(one).join('')}<span class="st-more" aria-hidden="true"></span>${NEXT}</div>${hintOf(project)}</div>`;
  }
  const said = `Life of the project: stage ${stages.length}, ${stages[last].name}`;
  return `<div class="stage-path"><button type="button" class="st-line" data-life aria-label="${esc(said)}">${stages.map((_, i) => dot(i === last)).join('')}<span class="st-name"><small class="sh" aria-hidden="true">Stages</small><b>${esc(stages[last].name)}</b></span></button><span class="st-more" aria-hidden="true"></span>${ADD}</div>`;
}

// On the project's folder on the main wall: the same dots and the stage it is in, above the count.
export function folderStageHtml(project) {
  const stages = shownStages(project);
  return `<p class="folder-stage">${stages.map((_, i) => dot(i === stages.length - 1)).join('')}<span>${esc(stages[stages.length - 1].name)}</span></p>`;
}

// Over a wall or a notebook that shows one stage only: "Stage 2 · 4 stickers", its name big, and All stages.
export function stageHeadHtml(project, i, count) {
  const s = tidyStages(project.stages)[i];
  if (!s) return '';
  const n = Math.max(0, Math.floor(Number(count) || 0));
  return `<div class="shelf-head stage-head">${dotSvg({}, 30)}`
    + `<p class="shelf-head-name"><span class="sh">Stage ${i + 1} · ${n} ${n === 1 ? 'sticker' : 'stickers'}</span><b>${esc(s.name)}</b></p>`
    + `<button type="button" class="shelf-head-clear" data-stage-pick=""><span class="sh">All stages</span><span class="ring-btn" aria-hidden="true">${icon('close')}</span></button></div>`;
}

// Life of the project: newest stage first, each with its number, name (press to rename), dates and what was added
// during it. picked: the stage shown alone, or -1. armed: the stage whose Remove was pressed once (press again).
// mac: a panel at the right of the wall (a close ring); the phone: full screen (a back ring, "Add a stage" at the foot).
export function lifeHtml(project, scraps, { mac = false, picked = -1, armed = -1, name = '' } = {}) {
  const real = tidyStages(project.stages).length > 0;
  const life = lifeOf(project, scraps);
  const thing = (t) => `<li class="life-thing"><button type="button" data-open="${esc(t.id)}">${dotSvg(t.kind === 'update' ? {} : { color: dotColor(t.shelf), cut: cutOf(t.kind) }, 14)}<span>${esc(t.line)}</span><small>${esc(dayOf(t.at))}</small></button></li>`;
  const stage = (s) => {
    const i = s.n - 1;
    const now = !s.end;
    const head = real
      ? `<button type="button" class="life-pick" data-stage-pick="${i}" aria-pressed="${picked === i}">${dot(now)}<span class="sh">Stage ${s.n}${now ? ' · now' : ''}</span></button><button type="button" class="life-name" data-stage-rename="${i}" aria-label="${esc(`Rename ${s.name}`)}">${esc(s.name)}</button>`
      : `<p class="life-pick">${dot(true)}<span class="sh">Stage 1 · now</span></p><p class="life-name">${esc(s.name)}</p>`;
    const remove = real ? `<button type="button" class="text-btn life-remove" data-stage-remove="${i}"${armed === i ? ' data-armed="true"' : ''}>${armed === i ? 'Sure? Press again' : 'Remove'}</button>` : '';
    const began = s.began ? `<li class="life-began"><span>${esc(s.began)}</span></li>` : '';
    return `<li class="life-stage${now ? ' now' : ''}">${head}<p class="life-span">${esc(s.span)}</p><ul class="life-things">${s.things.map(thing).join('')}${began}</ul>${remove}</li>`;
  };
  const top = mac
    ? `<div class="life-top"><h2 class="sh">Life of the project</h2><button type="button" class="ring-btn" data-life-close aria-label="Close Life of the project">${icon('close')}</button></div>`
    : `<div class="life-top"><button type="button" class="ring-btn" data-life-close aria-label="Back to the project">${icon('back')}</button><p class="project-name"><span class="sh">${esc(name)}</span><b>Life of the project</b></p></div>`;
  const foot = mac ? '' : `<button type="button" class="life-add" data-stage-add><span>Add a stage</span><span class="ring-btn" aria-hidden="true">${icon('add')}</span></button>`;
  return `<section class="life${mac ? ' mac' : ''}" aria-label="Life of the project">${top}<ol class="life-stages">${life.map(stage).join('')}</ol>${foot}</section>`;
}
