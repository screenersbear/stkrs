// With Page on in the composer, the page's writing tools (one icon each) sit over the body (Starky, 2026-12-21:
// "formatting options above the typing area even in the quick type if you select page ... icons for each, not
// words"). Loaded the first time Page is pressed (ui/app.js), so the wall starts no slower. They type plain markdown
// into the body and leave the caret, and the phone's keyboard, there.
import { toolsHtml } from '../logic/scrap-html.mjs';
import { applyTool } from '../logic/write-tools.mjs';

export function wireTools(form, box) {
  form.querySelector('.jot-head').insertAdjacentHTML('afterend', toolsHtml('capture-text'));
  const tools = form.querySelector('.write-tools');
  for (const kind of ['mousedown', 'pointerdown']) tools.addEventListener(kind, (event) => event.preventDefault());
  tools.addEventListener('click', (event) => {
    const tool = event.target.closest('[data-tool]')?.dataset.tool;
    if (!tool) return;
    const got = applyTool(tool, box.value, box.selectionStart, box.selectionEnd);
    box.value = got.value;
    box.focus();
    box.setSelectionRange(got.start, got.end);
  });
  return tools;
}
