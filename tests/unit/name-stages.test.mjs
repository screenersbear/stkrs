// NAME ITS STAGES (item 29): the sheet over a project just made, and the words Delete stage asks with. Made up only.
import { describe, expect, it } from 'vitest';
import { deleteStageAsk, nameStagesHtml, namesToOffer, offeredHtml, stageLineField } from '../../ui/logic/name-stages.mjs';
import { plannedStages } from '../../ui/logic/stage-changes.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';
import { icon } from '../../ui/logic/icons.mjs';

const MADE = '2026-12-24T09:00:00.000Z';
const P = { ...tidy({ id: '20261224-090000-proj', kind: 'project', title: 'Made-up', made: MADE, text: '' }), stages: plannedStages(['Why', 'Look'], MADE) };
const note = (id, i, more = {}) => tidy({ id: `20261225-090000-${id}`, kind: 'note', made: MADE, project: P.id, text: 'Made-up', stage: P.stages[i], ...more });

describe('namesToOffer', () => {
  it('the names he used, but not those on the lines, nor Started', () => expect(namesToOffer(['Shoot', 'started', 'Edit', 'Look'], [' look ', ''])).toEqual(['Shoot', 'Edit']));
  it('the eight most recent', () => expect(namesToOffer(Array.from({ length: 12 }, (_, i) => `S${i}`))).toEqual(['S0', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7']));
  it('none used, or nothing given', () => { expect(namesToOffer([])).toEqual([]); expect(namesToOffer(undefined)).toEqual([]); });
});

describe('the sheet', () => {
  it('to the letter: a numbered line, the plus, and the three ways on', () => {
    const line = '<li><span class="ns-n" aria-hidden="true">1</span><input class="set-line" data-stage-name maxlength="40" placeholder="A name for stage 1" aria-label="Stage 1" enterkeyhint="next" autocomplete="off"></li>';
    expect(stageLineField(1)).toBe(line);
    expect(nameStagesHtml()).toBe('<div class="ask name-stages" role="dialog" aria-modal="true" aria-labelledby="ns-title"><h2 class="ask-title" id="ns-title">Name its stages</h2>'
      + `<p class="ask-words">Name the first one, or plan them all now. You can rename, add and remove them later.</p><ol class="ns-lines">${line}</ol><div class="ns-used"></div>`
      + `<button type="button" class="sc-new" data-ns="more"><span class="ring-btn" aria-hidden="true">${icon('add', 16)}</span><span>Another stage</span></button>`
      + '<div class="ask-buttons"><button type="button" class="b-main" data-ns="start">Start project</button><button type="button" class="b-second" data-ns="cancel">Cancel</button></div>'
      + '<button type="button" class="b-second ns-skip" data-ns="skip">Skip, name them later</button></div>');
  });
  it('names he has used, as choices, escaped', () => {
    expect(offeredHtml(['Shoot', '<i>'])).toBe('<h3 class="ask-sh" id="ns-used">Names you have used</h3><div class="ask-names" role="group" aria-labelledby="ns-used"><button type="button" class="b-choice" data-use="Shoot">Shoot</button><button type="button" class="b-choice" data-use="&lt;i&gt;">&lt;i&gt;</button></div>');
    expect(offeredHtml([])).toBe('');
    expect(nameStagesHtml(['Shoot'])).toContain('data-use="Shoot"');
  });
});

describe('deleteStageAsk', () => {
  it('an empty stage asks once', () => expect(deleteStageAsk(P, [], 1)).toEqual({ title: 'Delete this stage?', words: 'Look is empty.', yes: 'Delete', no: 'Cancel' }));
  it('a full one says how many and gives three ways; from the first stage they go to the next', () => {
    expect(deleteStageAsk(P, [note('aaaa', 0), note('bbbb', 0)], 0)).toEqual({ title: 'Delete this stage?', words: 'Why holds 2 stickers.', yes: '', no: 'Cancel', picks: [
      { id: 'keep', label: 'Keep them in the project', words: 'They go to Look.' },
      { id: 'wall', label: 'Move them to the main wall', words: 'Out of the project, as they are.' },
      { id: 'all', label: 'Delete them', words: 'They go for good, from this device and your notes folder.' }] });
  });
  const logged = { ...P, text: addUpdate('', { words: 'hello', stage: P.stages[1] }, new Date(MADE), 0) };
  it('stickers and updates: the updates stay in the project', () => {
    const q = deleteStageAsk(logged, [note('aaaa', 1)], 1);
    expect(q.words).toBe('Look holds 1 sticker and 1 project update.');
    expect(q.picks.map((x) => x.words).slice(0, 2)).toEqual(['They go to Why.', 'The project’s updates go to Why.']);
  });
  it('only updates: nothing to put on the main wall', () => {
    const q = deleteStageAsk(logged, [], 1);
    expect(q.words).toBe('Look holds 1 project update.');
    expect(q.picks.map((x) => x.id)).toEqual(['keep', 'all']);
  });
});
