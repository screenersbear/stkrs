// THE POPUP IN THE MIDDLE (Starky, 2026-12-07: "anything that needs a confirmation should just be a popup at the
// center of the screen"): a question, a few plain words, sometimes a box for his own words, and two buttons. The yes
// button says what it does. Pure strings; ui/components/ask.js shows it and waits for the answer.
import { escapeHtml as esc } from './markdown.mjs';

// field: { label, value, placeholder, most, oneLine } adds a box for his words, at most `most` letters (500 unless
// said). A oneLine box answers yes on Return.
// photo: a stored file name, shown above the words (ui/components/attach.js puts the picture in).
export function askHtml({ title = '', words = '', field = null, photo = '', yes = 'Yes', no = 'Not now' } = {}) {
  const most = Math.max(1, Math.min(500, Math.round(Number(field?.most) || 500)));
  const box = field
    ? `<label class="visually-hidden" for="ask-text">${esc(field.label ?? 'Your words')}</label><textarea id="ask-text" class="ask-text" rows="${field.oneLine ? 2 : 3}" maxlength="${most}"${field.oneLine ? ' data-one-line=""' : ''} placeholder="${esc(field.placeholder ?? '')}">${esc(field.value ?? '')}</textarea>`
    : '';
  const picture = photo ? `<img class="ask-photo" data-file="${esc(photo)}" alt="">` : '';
  return `<div class="ask" role="alertdialog" aria-modal="true" aria-labelledby="ask-title">${picture}<h2 class="ask-title" id="ask-title">${esc(title)}</h2>`
    + `${words ? `<p class="ask-words">${esc(words)}</p>` : ''}${box}`
    + `<div class="ask-buttons"><button type="button" class="text-btn" data-ask="no">${esc(no)}</button><button type="button" class="ask-yes" data-ask="yes">${esc(yes)}</button></div></div>`;
}
