// MAY STKRS RESTART FOR AN UPDATE NOW? (Starky, 2026-12-17: STKRS updates itself, when he is not typing.) The page
// decides, since only it knows what he is doing. Pure: what is on the screen and the time are handed in.
export const REST_MS = 2 * 60_000; // nothing pressed, typed or scrolled in STKRS for two minutes
export const OPEN_MS = 30 * 60_000; // a note or the jot box left open: half an hour
export const FRESH_MS = 90_000; // just opened, nothing pressed or typed yet: the update goes in before he starts

// asking: a popup waits for his answer. files: photos picked for a note that is not kept yet. Both would be lost, so
// the update waits for as long as they are there.
export const halfDone = ({ asking = false, files = 0 } = {}) => !!asking || files > 0;

// Why an update has to wait now, in a few words for logs/engine.log, or '' when it may go. touchedMs: how long since
// he last touched the page. open: a note, Options or the jot box is open. fresh: the page has just opened and he has
// not pressed or typed anything in it yet (Dec 23: STKRS had been closed, so the fix waited until he was busy in it).
export function waitWhy({ touchedMs, open = false, asking = false, files = 0, fresh = false } = {}) {
  if (asking) return 'a popup is open';
  if (files > 0) return 'photos are not kept yet';
  if (open) return Number(touchedMs) >= OPEN_MS ? '' : 'a note or the jot box is open';
  return fresh || Number(touchedMs) >= REST_MS ? '' : 'in use';
}

export const mayRestart = (seen) => waitWhy(seen) === '';
