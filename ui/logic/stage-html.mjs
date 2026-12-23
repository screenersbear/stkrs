// A PROJECT'S STAGES ON SCREEN (handoff items 9C and 29, mockup 23): the stage line in the project's head, the dots on
// its folder, Move's stage rows and the tag that says where a project started (the Stages panel is in
// stage-column-html.mjs). here: the stage he is on, as an index. holds: for each stage, whether something is in it.
// Pure strings.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { dotSvg, ringSvg } from './dots.mjs';
import { homeOf, stagesOf } from './stages.mjs';

const ADD = `<button type="button" class="ring-btn stage-add" data-stage-add aria-label="New stage">${icon('add', 16)}</button>`;

// One stage's dot: filled ink when something is in it, an ink ring when it is empty, on chartreuse where he is.
export const stageDot = (held, now) => `<i class="st-dot${held ? '' : ' empty'}${now ? ' now' : ''}" aria-hidden="true"></i>`;

// Which dots show when there are more than fit: the first, the one he is on with its neighbors, and the last; each gap
// between them a count of the stages folded there. Gives indexes and { more: n }.
export const MOST_STAGE_DOTS = 5;
export function foldStages(count, here, most = MOST_STAGE_DOTS) {
  const all = Array.from({ length: count }, (_, i) => i);
  if (count <= most) return all;
  const shown = all.filter((i) => i === 0 || i === count - 1 || Math.abs(i - here) <= 1);
  return shown.flatMap((i, at) => {
    const gap = at ? i - shown[at - 1] - 1 : 0;
    return gap ? [{ more: gap }, i] : [i];
  });
}

// THE STAGE LINE: "Stage 2 of 4" over the stage's name, big; then a dot per stage joined by hairlines (press one to go
// there), a dotted line and the small plus for a new stage. On the phone the name and a folded count open the Stages
// tab; the Mac has the Stages panel beside it, so there they are plain words, and each dot has its name, shown
// when there is room (ui/pages/projects.js).
export function stageLineHtml(project, { here = 0, holds = [], mac = false } = {}) {
  const stages = stagesOf(project);
  const words = `<small class="sh">Stage ${here + 1} of ${stages.length}</small><b>${esc(stages[here].name)}</b>`;
  const name = mac ? `<p class="st-name">${words}</p>` : `<button type="button" class="st-name" data-life aria-label="${esc(`Stage ${here + 1} of ${stages.length}: ${stages[here].name}. Show the stages`)}">${words}</button>`;
  const dot = (i) => `<button type="button" class="st-go" data-stage-pick="${i}"${i === here ? ' aria-current="true"' : ''} aria-label="${esc(`Stage ${i + 1}: ${stages[i].name}${holds[i] ? '' : ', empty'}`)}">${stageDot(holds[i], i === here)}${mac ? `<span>${esc(stages[i].name)}</span>` : ''}</button>`;
  const more = (n) => (mac ? `<span class="st-fold">+${n}</span>` : `<button type="button" class="st-fold" data-life aria-label="${n} more ${n === 1 ? 'stage' : 'stages'}">+${n}</button>`);
  const dots = foldStages(stages.length, here).map((s) => (s.more ? more(s.more) : dot(s))).join('');
  return `<div class="stage-line">${name}<div class="st-dots" role="group" aria-label="Go to a stage">${dots}</div><span class="st-more" aria-hidden="true"></span>${ADD}</div>`;
}

// On the project's folder on the main wall: the same dots and the stage he is on, above the count.
export function folderStageHtml(project, { here = 0, holds = [] } = {}) {
  const stages = stagesOf(project);
  const dots = foldStages(stages.length, here).map((s) => (s.more ? `<small class="st-fold">+${s.more}</small>` : stageDot(holds[s], s === here))).join('');
  return `<p class="folder-stage">${dots}<span>${esc(stages[here].name)}</span></p>`;
}

// Over a project's stickers: "2 stickers in this stage" (or, showing every stage, "in all stages" with the way back to
// the one he is on). A project with one stage shown whole says the same.
export function stageHeadHtml(project, count, { all = false, here = 0 } = {}) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const words = !n && !all ? 'Nothing in this stage yet' : `${n} ${n === 1 ? 'sticker' : 'stickers'} in ${all ? 'all stages' : 'this stage'}`;
  const back = all ? `<button type="button" class="b-second stage-all" data-stage-pick="${here}">Only ${esc(stagesOf(project)[here].name)}</button>` : '';
  return `<div class="stage-head"><h3 class="sh rule">${words}</h3>${back}</div>`;
}

// MOVE TO A STAGE (handoff item 13): in Move, for a note or page inside a project with more than one stage, a small
// "Project stage" heading (handoff 22: "Stages" is only ever a project's word) and the project's stages as rows, first
// to last, the one it is in marked.
// note: the open note. projects: the projects there are (its own is found among them). '' when there is nothing to pick.
export function stageMoveHtml(note, projects = []) {
  const project = note?.project && note.kind !== 'project' ? projects.find((p) => p.id === note.project) : null;
  const stages = stagesOf(project);
  if (stages.length < 2) return '';
  const at = homeOf(note, project);
  const row = (s, i) => `<li><button type="button" class="pick" data-pin-stage="${esc(s.start)}" aria-pressed="${i === at}">`
    + `${i === at ? dotSvg({ color: 'var(--ink)', cut: 'full' }, 16) : ringSvg(16)}<span>${esc(s.name)}</span></button></li>`;
  return `<h3 class="sh move-sh">Project stage</h3><ul class="shelf-picks stage-picks">${stages.map(row).join('')}</ul>`;
}

// The caption over the green box with Update on (handoff 27): where a project update lands.
export const updateCaption = (project, here = 0) => `Project update · lands in ${stagesOf(project)[here].name}`;

// A LUGGAGE TAG (item 29, Starky, 2026-12-21: "the where it came from button should look more interesting"): two left
// corners cut off, a punched hole with a short dotted string, a pale wash, then a caption, a name in heavy type, a
// small mono line and an arrow ring. The whole tag is one button; with no press it is only words. attrs: the button's.
export function tagHtml({ caption, name, meta = '', attrs = '', kind = '' }) {
  const shape = '<svg class="tag-cut" viewBox="0 0 26 100" preserveAspectRatio="none" aria-hidden="true"><path d="M26 .6L.6 27V73L26 99.4"/></svg><i class="tag-hole" aria-hidden="true"></i>';
  const words = `<span class="tag-words"><span class="sh">${esc(caption)}</span><b>${esc(name)}</b>${meta ? `<small>${esc(meta)}</small>` : ''}</span>`;
  return attrs ? `<button type="button" class="tag ${kind}" ${attrs}>${shape}${words}<span class="ring-btn" aria-hidden="true">${icon('move', 16)}</span></button>`
    : `<p class="tag ${kind}">${shape}${words}</p>`;
}
