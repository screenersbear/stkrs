// THE POPUP IN THE MIDDLE (Starky, 2026-12-07: "anything that needs a confirmation should just be a popup at the
// center of the screen"): a question, a few plain words, sometimes a box for his own words, and two buttons. The yes
// button says what it does. Pure strings; ui/components/ask.js shows it and waits for the answer.
import { escapeHtml as esc } from './markdown.mjs';

// field: { label, value, placeholder } adds a box for his words, at most 500 letters.
export function askHtml({ title = '', words = '', field = null, yes = 'Yes', no = 'Not now' } = {}) {
  const box = field
    ? `<label class="visually-hidden" for="ask-text">${esc(field.label ?? 'Your words')}</label><textarea id="ask-text" class="ask-text" rows="3" maxlength="500" placeholder="${esc(field.placeholder ?? '')}">${esc(field.value ?? '')}</textarea>`
    : '';
  return `<div class="ask" role="alertdialog" aria-modal="true" aria-labelledby="ask-title"><h2 class="ask-title" id="ask-title">${esc(title)}</h2>`
    + `${words ? `<p class="ask-words">${esc(words)}</p>` : ''}${box}`
    + `<div class="ask-buttons"><button type="button" class="text-btn" data-ask="no">${esc(no)}</button><button type="button" class="ask-yes" data-ask="yes">${esc(yes)}</button></div></div>`;
}
