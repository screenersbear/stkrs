// Watches whether he is using the page, so an update goes in only when he is not (ui/logic/quiet.mjs).
import { FRESH_MS, halfDone, waitWhy } from '../logic/quiet.mjs';

const SETTLE_MS = 1500; // a title, caption or log line is kept as its box is left: time for that to reach the folder

// Gives { half(), why(), offer(update) }. update(): tells the engine to go ahead. pressedBefore(): pressed or typed
// anything before this watch loaded.
export function watchQuiet({ now = () => Date.now(), pressedBefore = () => false } = {}) {
  const opened = now();
  let touched = opened;
  let settling = false;
  let pressed = false; // a key, a press, a scroll or a drop since the page opened (a pointer passing by does not count)
  for (const what of ['keydown', 'input', 'pointerdown', 'pointermove', 'wheel', 'drop']) {
    addEventListener(what, () => { touched = now(); if (what !== 'pointermove') pressed = true; }, { capture: true, passive: true });
  }
  const composing = () => 'composing' in document.documentElement.dataset;
  const seen = () => ({ touchedMs: now() - touched, open: composing() || !!document.querySelector('.sheet'),
    asking: !!document.querySelector('.ask-back'), files: document.getElementById('jot-picked').children.length,
    fresh: !pressed && !pressedBefore() && now() - opened < FRESH_MS });
  return {
    half: () => halfDone(seen()),
    why: () => waitWhy(seen()),
    async offer(update) {
      if (settling || waitWhy(seen())) return;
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
