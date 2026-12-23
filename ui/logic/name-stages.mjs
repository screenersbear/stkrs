// NAME ITS STAGES (item 29, mockup 23, screen 1; Starky, 2026-12-21: "when you start a new project, you should get asked
// to name stage one or possibly all of them"). The sheet over a project just made: numbered lines to type on (Return
// goes to the next), the names he has used as choices, a ring plus for one more, then Start project, Cancel (no
// project after all) and Skip. Also the words the popup asks with when a stage is deleted. Pure strings;
// ui/pages/name-stages.js shows it.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { FIRST_STAGE, MOST_STAGE_NAME, stagesOf } from './stages.mjs';
import { inStageNow } from './stage-changes.mjs';

const MOST_USED = 8; // names offered: the most recent ones

export const stageLineField = (n) => `<li><span class="ns-n" aria-hidden="true">${n}</span><input class="set-line" data-stage-name maxlength="${MOST_STAGE_NAME}" placeholder="A name for stage ${n}" aria-label="Stage ${n}" enterkeyhint="next" autocomplete="off"></li>`;

// Which of the names he has used are offered: not the ones on the lines already, nor the one a project gets by itself.
export function namesToOffer(used, typed = []) {
  const there = new Set([FIRST_STAGE, ...typed].map((n) => String(n).trim().toLowerCase()));
  return (used ?? []).filter((n) => !there.has(n.toLowerCase())).slice(0, MOST_USED);
}
export const offeredHtml = (names) => (names.length
  ? `<h3 class="ask-sh" id="ns-used">Names you have used</h3><div class="ask-names" role="group" aria-labelledby="ns-used">${names.map((n) => `<button type="button" class="b-choice" data-use="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : '');

export function nameStagesHtml(used = []) {
  return '<div class="ask name-stages" role="dialog" aria-modal="true" aria-labelledby="ns-title"><h2 class="ask-title" id="ns-title">Name its stages</h2>'
    + '<p class="ask-words">Name the first one, or plan them all now. You can rename, add and remove them later.</p>'
    + `<ol class="ns-lines">${stageLineField(1)}</ol><div class="ns-used">${offeredHtml(namesToOffer(used))}</div>`
    + `<button type="button" class="sc-new" data-ns="more"><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span><span>Another stage</span></button>`
    + '<div class="ask-buttons"><button type="button" class="b-main" data-ns="start">Start project</button><button type="button" class="b-second" data-ns="cancel">Cancel</button></div>'
    + '<button type="button" class="b-second ns-skip" data-ns="skip">Skip, name them later</button></div>';
}

const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
// Deleting stage i: an empty one asks once; one that holds things says how many and gives three ways (his words: "give
// option to move to the rest of the project, move to main wall, or delete those items").
export function deleteStageAsk(project, scraps, i) {
  const stages = stagesOf(project);
  const { loose, updates } = inStageNow(project, scraps, i);
  const title = 'Delete this stage?';
  if (!loose.length && !updates) return { title, words: `${stages[i].name} is empty.`, yes: 'Delete', no: 'Cancel' };
  const to = stages[i === 0 ? 1 : i - 1].name;
  const holds = [loose.length && count(loose.length, 'sticker'), updates && count(updates, 'project update')].filter(Boolean).join(' and ');
  const wall = { id: 'wall', label: 'Move them to the main wall', words: updates ? `The project’s updates go to ${to}.` : 'Out of the project, as they are.' };
  return { title, words: `${stages[i].name} holds ${holds}.`, yes: '', no: 'Cancel', picks: [
    { id: 'keep', label: 'Keep them in the project', words: `They go to ${to}.` }, ...(loose.length ? [wall] : []),
    { id: 'all', label: 'Delete them', words: 'They go for good, from this device and your notes folder.' }] };
}
