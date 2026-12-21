// THE OPEN NOTE'S LATER PARTS, loaded once a note is open (ui/pages/scrap.js), so the wall starts as fast as before:
// the small plus beside highlighted words (handoff 24, ui/components/take-plus.js), and Done in a page's slim top line
// on the phone while he types (handoff 28), which puts the keyboard away so the path, tabs and buttons come back.
import { wireTake } from './take-plus.js';
import { wearTyping } from '../pages/notebook.js';

export function wireExtras(sheet, ctx, getScrap) {
  wearTyping(); // a page's top line and slim typing line (handoff 28)
  wireTake(sheet, ctx, getScrap);
  sheet.el.addEventListener('click', (event) => {
    if (event.target.closest('[data-done-typing]')) document.activeElement?.blur?.();
  });
}
