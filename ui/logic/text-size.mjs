// TEXT SIZE (Starky, 2026-12-06: "in the settings add a slider on both to adjust the size"). One number of pixels,
// added to every font size in the app (the --plus in ui/styles/base.css). Each device keeps its own. Pure.

export const SMALLEST = -2;
export const BIGGEST = 10;
// The Mac reads at the standard size; the phone 2px bigger (4 was too big, Starky 2026-12-06).
export const defaultSize = (mode) => (mode === 'phone' ? 2 : 0);

// The size kept on this device, or its default when none is kept or it is not a whole number in range.
export function sizeOf(kept, mode) {
  if (kept === null || kept === undefined || String(kept).trim() === '') return defaultSize(mode);
  const n = Number(kept);
  return Number.isInteger(n) && n >= SMALLEST && n <= BIGGEST ? n : defaultSize(mode);
}

// The slider in Options: from Smaller to Bigger, one pixel a step, and a way back to the usual size.
export function textSizeHtml(size, mode) {
  const back = size === defaultSize(mode) ? '' : ' <button type="button" class="text-btn" data-act="text-usual">Usual size</button>';
  return `<h3 class="sh">Text size</h3><div class="text-size"><span class="small-a" aria-hidden="true">A</span>`
    + `<input type="range" id="text-size" min="${SMALLEST}" max="${BIGGEST}" step="1" value="${size}" aria-label="Text size">`
    + `<span class="big-a" aria-hidden="true">A</span></div>${back}`;
}
