// MOVE TO A STAGE (handoff item 13): a press on one of Move's stage rows puts the note there, and it stays until he
// moves it. The logic is in ui/logic/stages.mjs; the rows in stage-html.mjs. Loaded only when pressed.
import { stagesOf } from '../logic/stages.mjs';
import { pinTo } from '../logic/stage-changes.mjs';

// start: the stage's moment. s: the open note's sheet state.
export function stagePinPressed(start, s) {
  const { scrap, ctx, keep, iso } = s;
  const stage = stagesOf(ctx.get(scrap.project)).find((st) => st.start === start);
  return stage ? keep(pinTo(scrap, stage, iso()), `Moved to ${stage.name}.`) : undefined;
}
