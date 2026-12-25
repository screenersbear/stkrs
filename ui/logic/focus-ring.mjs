// Where Tab goes inside an open popup: round its own buttons and boxes, never out to the wall behind it. Pure;
// ui/components/hold-focus.js moves the focus.

// count: how many there are; at: the one with the focus now, -1 for none of them; back: Shift is down. Gives the index
// to go to, or -1 to leave it to the browser (a step inside the popup).
export function tabTo(count, at, back = false) {
  if (!count) return -1;
  if (at < 0) return back ? count - 1 : 0;
  if (back) return at === 0 ? count - 1 : -1;
  return at === count - 1 ? 0 : -1;
}
