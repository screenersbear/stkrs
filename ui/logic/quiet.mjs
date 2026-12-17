// MAY STKRS RESTART FOR AN UPDATE NOW? (Starky, 2026-12-17: STKRS updates itself, when he is not typing.) The page
// decides, since only it knows what he is doing. Pure: what is on the screen and the time are handed in.
export const REST_MS = 2 * 60_000; // nothing pressed, typed or scrolled in STKRS for two minutes
export const OPEN_MS = 30 * 60_000; // a note or the jot box left open: half an hour

// asking: a popup waits for his answer. files: photos picked for a note that is not kept yet. Both would be lost, so
// the update waits for as long as they are there.
export const halfDone = ({ asking = false, files = 0 } = {}) => !!asking || files > 0;

// touchedMs: how long since he last touched the page. open: a note, Options or the jot box is open.
export function mayRestart({ touchedMs, open = false, asking = false, files = 0 } = {}) {
  if (halfDone({ asking, files })) return false;
  return Number(touchedMs) >= (open ? OPEN_MS : REST_MS);
}
