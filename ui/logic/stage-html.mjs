// A PROJECT'S STAGES ON SCREEN (handoff item 9C, mockups 09 and 10): the path in the project's head, the same dots on
// its folder, and the head over a wall that shows one stage only (the Stages column is in stage-column-html.mjs). Pure strings.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { dotSvg, ringSvg } from './dots.mjs';
import { pinnedAt, stageAt, tidyStages } from './stages.mjs';
import { stagesOf } from './stage-column.mjs';

// The stages to draw: his, or with none, one "Started" from the day the project began.
export const shownStages = stagesOf;

const dot = (now) => `<i class="st-dot${now ? ' now' : ''}" aria-hidden="true"></i>`;
const ADD = `<button type="button" class="ring-btn stage-add" data-stage-add aria-label="New stage">${icon('add', 16)}</button>`;

// The phone's path in the project's head: one button (it opens the Stages tab, handoff 10): a dot per stage joined by
// a hairline, the current one marked, its name beside it; then a dotted line to the ring plus. The Mac has no path in
// its head since handoff 10: the Stages column is it.
export function stagePathHtml(project) {
  const stages = shownStages(project);
  const last = stages.length - 1;
  const said = `Stages: stage ${stages.length}, ${stages[last].name}`;
  return `<div class="stage-path"><button type="button" class="st-line" data-life aria-label="${esc(said)}">${stages.map((_, i) => dot(i === last)).join('')}<span class="st-name"><small class="sh" aria-hidden="true">Stages</small><b>${esc(stages[last].name)}</b></span></button><span class="st-more" aria-hidden="true"></span>${ADD}</div>`;
}

// On the project's folder on the main wall: the same dots and the stage it is in, above the count.
export function folderStageHtml(project) {
  const stages = shownStages(project);
  return `<p class="folder-stage">${stages.map((_, i) => dot(i === stages.length - 1)).join('')}<span>${esc(stages[stages.length - 1].name)}</span></p>`;
}

// Over a wall or a notebook that shows one stage only: "Stage 2 · 4 stickers", its name big (wrapping as it needs), and
// "Show all stages", a second action in words (Starky, 2026-12-21: the x it had read as close, not as show everything). An empty stage says so under it, and where the earlier ones are (handoff 17). phone: "in Stages".
export function stageHeadHtml(project, i, count, { phone = false } = {}) {
  const s = tidyStages(project.stages)[i];
  if (!s) return '';
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const empty = n ? '' : `<p class="stage-empty">Nothing in this stage yet.${i > 0 ? `<br>Earlier stages are ${phone ? 'in Stages' : '<span class="on-right">on the right</span><span class="below">below</span>'}.` : ''}</p>`;
  return `<div class="shelf-head stage-head">${dotSvg({}, 30)}`
    + `<p class="shelf-head-name"><span class="sh">Stage ${i + 1} · ${n} ${n === 1 ? 'sticker' : 'stickers'}</span><b>${esc(s.name)}</b></p>`
    + `<button type="button" class="b-second stage-all" data-stage-pick="">Show all stages</button>${empty}</div>`;
}

// MOVE TO A STAGE (handoff item 13): in Move, for a note or page inside a project with more than one stage, a small
// "Project stage" heading (handoff 22: "Stages" is only ever a project's word) and the project's stages as rows, newest first. "By date" is first and puts a pinned note back. The
// stage it sits in now is marked. No drawing was made for this: Move's own list rows.
// note: the open note. projects: the projects there are (its own is found among them). '' when there is nothing to pick.
export function stageMoveHtml(note, projects = []) {
  const project = note?.project ? projects.find((p) => p.id === note.project) : null;
  const stages = tidyStages(project?.stages);
  if (!note || note.kind === 'project' || stages.length < 2) return '';
  const pinned = pinnedAt(note, stages);
  const byDate = stageAt(stages, note.made);
  const row = (start, name, on, words = '') => `<li><button type="button" class="pick" data-pin-stage="${esc(start)}" aria-pressed="${on}">`
    + `${on ? dotSvg({ color: 'var(--ink)', cut: 'full' }, 16) : ringSvg(16)}<span>${esc(name)}</span>${words ? `<small class="pin-why">${esc(words)}</small>` : ''}</button></li>`;
  const rows = stages.map((s, i) => ({ s, i })).reverse()
    .map(({ s, i }) => row(s.start, s.name, pinned === i, pinned < 0 && i === byDate ? 'here by date' : ''));
  return `<h3 class="sh move-sh">Project stage</h3><ul class="shelf-picks stage-picks">${row('', 'By date', pinned < 0)}${rows.join('')}</ul>`;
}

// The caption over the green box with Update on (handoff 27): where a project update lands.
export function updateCaption(project) {
  const s = tidyStages(project?.stages);
  return s.length ? `Project update · lands in ${s[s.length - 1].name}` : 'Project update · in this project';
}
