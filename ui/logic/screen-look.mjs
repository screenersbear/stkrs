// Which look a screen gets (Starky, 2026-12-09: the phone site on his iPad looked broken, the phone look stretched wide).
// Where the notes are kept stays the same: an iPad keeps them like the phone. Only the look changes: a screen whose
// short side is a tablet's (600px or more) and that takes a finger gets the Mac's look, with the shelves on the left
// when there is room. A computer's browser has no touch, so it keeps the phone's look there as before.

export const TABLET_SIDE = 600;

// mode: 'phone' (the GitHub Pages site) or anything else (the Mac app). width/height: the screen, in CSS pixels.
// touches: how many fingers the screen reads at once (navigator.maxTouchPoints), 0 for none.
export function lookFor(mode, width, height, touches) {
  if (mode !== 'phone') return 'mac';
  if (!(Number(touches) > 0)) return 'phone';
  const side = Math.min(Number(width) || 0, Number(height) || 0);
  return side >= TABLET_SIDE ? 'mac' : 'phone';
}

// How many fingers the screen reads (nav: navigator, win: window). iOS 12 has no navigator.maxTouchPoints (Safari 13
// added it), so his iPad mini 3 read as a computer: where the count is missing, touch events mean one finger at least.
export function touchesOf(nav, win) {
  const count = nav?.maxTouchPoints;
  if (typeof count === 'number') return count;
  return win && 'ontouchstart' in win ? 1 : 0;
}

// The extra classes a look adds on the page. Only the phone site taking the Mac's look is a tablet: full screen, notes
// over the whole screen. The Mac app and its demo ('mac', 'demo') are computers, whatever the look.
export function lookExtras(mode, look) {
  return mode === 'phone' && look === 'mac' ? ['full', 'tablet'] : [];
}

// Where a new note says it came from (Starky, 2026-12-15: STKRS on the PC too): the phone site writes 'phone'; the
// engine says which computer it runs on (machine: 'pc' on Windows), and anything else is the Mac, as before.
export function fromOf(mode, machine) {
  if (mode === 'phone') return 'phone';
  return machine === 'pc' ? 'pc' : 'mac';
}
