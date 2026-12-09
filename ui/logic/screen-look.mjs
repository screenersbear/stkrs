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
