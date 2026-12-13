// MOVE TO A STAGE (handoff item 13): a press on one of Move's Stage rows pins the note there, or "By date" puts it back.
// The logic is in ui/logic/stage-pin.mjs; the rows in stage-pin-html.mjs.
import { pinTo } from '../logic/stage-pin.mjs';
import { tidyStages } from '../logic/stage-line.mjs';

// start: the stage's start ('' for By date). s: the open note's sheet state.
export function stagePinPressed(start, s) {
  const { scrap, ctx, keep, iso } = s;
  const stage = start ? tidyStages(ctx.get(scrap.project)?.stages).find((st) => st.start === start) ?? null : null;
  return keep(pinTo(scrap, stage, iso()), stage ? `In ${stage.name}, whatever its date.` : 'Back where its date puts it.');
}
