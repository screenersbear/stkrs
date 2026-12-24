// UNDO ON A PAGE (2026-12-24: Command-Z could not bring back words pasted over). A page's lines are made again as he
// writes (ui/components/page-words.js), which the browser's own undo cannot follow, so the page keeps its own list of
// how it was. Letters typed in a row go back together; a paste, a Return, a tick or a writing tool goes back on its own.
// A list is { past: [seen], now: seen, future: [seen], open }: seen is { value, caret }, open the time of the last letter
// that more letters may still join (0: the next one starts a step of its own). Pure.
export const MOST_STEPS = 200;
export const TYPING_GAP = 1000; // ms between letters before they count as a new step

export const startUndo = (value, caret = null) => ({ past: [], now: { value, caret }, future: [], open: 0 });

// The page looks like `seen` now. step: true for a change that stands alone. Nothing changed: only the caret moves.
export function noted(list, seen, { at = 0, step = false } = {}) {
  if (seen.value === list.now.value) return { ...list, now: seen };
  const joins = !step && list.open > 0 && at - list.open < TYPING_GAP;
  const past = joins ? list.past : [...list.past, list.now].slice(-MOST_STEPS);
  return { past, now: seen, future: [], open: step ? 0 : at };
}

// One step back, or forward again. The same list when there is none.
export function undone(list) {
  if (!list.past.length) return list;
  return { past: list.past.slice(0, -1), now: list.past[list.past.length - 1], future: [list.now, ...list.future], open: 0 };
}
export function redone(list) {
  if (!list.future.length) return list;
  return { past: [...list.past, list.now], now: list.future[0], future: list.future.slice(1), open: 0 };
}

// What a key asks for: 'undo', 'redo' or ''. Command-Z on the Mac, Control-Z (and Control-Y) on the PC.
export function undoKey({ key = '', metaKey = false, ctrlKey = false, shiftKey = false, altKey = false } = {}) {
  if (!(metaKey || ctrlKey) || altKey) return '';
  const k = key.toLowerCase();
  if (k === 'z') return shiftKey ? 'redo' : 'undo';
  return k === 'y' && ctrlKey ? 'redo' : '';
}
