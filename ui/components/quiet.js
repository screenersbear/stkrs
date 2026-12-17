// Watches whether he is using the page, so an update goes in only when he is not (ui/logic/quiet.mjs).
import { halfDone, mayRestart } from '../logic/quiet.mjs';

const SETTLE_MS = 1500; // a title, caption or log line is kept as its box is left: time for that to reach the folder

// Gives { half(), offer(update) }. update(): tells the engine to go ahead.
export function watchQuiet({ now = () => Date.now() } = {}) {
  let touched = now();
  let settling = false;
  for (const what of ['keydown', 'input', 'pointerdown', 'pointermove', 'wheel', 'drop']) addEventListener(what, () => { touched = now(); }, { capture: true, passive: true });
  const composing = () => 'composing' in document.documentElement.dataset;
  const seen = () => ({ touchedMs: now() - touched, open: composing() || !!document.querySelector('.sheet'),
    asking: !!document.querySelector('.ask-back'), files: document.getElementById('jot-picked').children.length });
  return {
    half: () => halfDone(seen()),
    async offer(update) {
      if (settling || !mayRestart(seen())) return;
      settling = true;
      const since = touched;
      if (composing()) document.querySelector('.jot-x').click(); // the X keeps its words as a draft
      document.activeElement?.blur?.();
      await new Promise((done) => { setTimeout(done, SETTLE_MS); });
      settling = false;
      if (touched === since) await update(); // he came back: wait for the next quiet time
    },
  };
}
