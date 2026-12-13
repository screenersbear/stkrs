// MOVE TO A STAGE, DRAWN (handoff item 13): in Move, for a note or page inside a project with more than one stage, a
// small "Stage" heading and the project's stages as rows, newest first. "By date" is first and puts a pinned note back.
// The stage it sits in now is marked. No drawing was made for this: Move's own list rows. Pure strings.
import { escapeHtml as esc } from './markdown.mjs';
import { dotSvg, ringSvg } from './dots.mjs';
import { stageAt } from './stages.mjs';
import { tidyStages } from './stage-line.mjs';
import { pinnedAt } from './stage-pin.mjs';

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
  return `<h3 class="sh move-sh">Stage</h3><ul class="shelf-picks stage-picks">${row('', 'By date', pinned < 0)}${rows.join('')}</ul>`;
}
