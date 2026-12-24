// WHAT A SEARCH SHOWS: the notes on the wall and in every project, then the ones in the archive under their own heading
// (2026-12-24: a search passed them over), each saying where it is. The first MOST_FOUND are drawn, the rest wait
// behind Show more, so a common letter doesn't hold the page up. Pure; ui/logic/wall-html.mjs draws the cards.
import { byTouched } from './wall-sections.mjs';
import { isClosed } from './became.mjs';
import { isProject, nameOf, parentsOf } from './projects.mjs';
import { homeOf, stagesOf } from './stages.mjs';

export const MOST_FOUND = 60;

// Pinned first, then loose, then archived: [{ name, scraps }], none empty, at most `most` in all. left: how many wait.
export function foundIn(scraps, { archive = false, most = MOST_FOUND } = {}) {
  const live = (scraps ?? []).filter((s) => !archive || isClosed(s)).sort(byTouched);
  const groupOf = (s) => (isClosed(s) ? 'Archived' : s.pinned ? 'Pinned' : 'Loose');
  let room = Math.max(0, most);
  const groups = ['Pinned', 'Loose', 'Archived'].map((name) => {
    const list = live.filter((s) => groupOf(s) === name).slice(0, room);
    room -= list.length;
    return { name, scraps: list };
  }).filter((g) => g.scraps.length);
  return { count: live.length, groups, left: live.length - groups.reduce((sum, g) => sum + g.scraps.length, 0) };
}

// Where a note is, for its card's foot: "in The hub, The look" (its project, and the stage when there is more than one),
// or '' on the main wall.
export function whereIs(scrap, all) {
  const project = parentsOf(scrap, all)[0];
  if (!project) return '';
  const stages = stagesOf(project);
  return `in ${nameOf(project)}${stages.length > 1 && !isProject(scrap) ? `, ${stages[homeOf(scrap, project)].name}` : ''}`;
}

export const moreHtml = (left) => (left > 0 ? `<p class="found-more"><button type="button" class="b-second" data-found-more>Show more <span>${left} left</span></button></p>` : '');
