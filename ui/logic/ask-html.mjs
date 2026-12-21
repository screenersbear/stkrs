// THE POPUP IN THE MIDDLE (Starky, 2026-12-07: "anything that needs a confirmation should just be a popup at the
// center of the screen"): a question, a few plain words, sometimes a box for his own words, and two buttons. The yes
// button says what it does. Pure strings; ui/components/ask.js shows it and waits for the answer.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';

// A ring to tick in the popup: a hairline ring, a full dot once picked (ui/styles/ask.css fills it).
const RING = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="8.25"/></svg>';

// choices: { heading, items: [{ id, label, on }] }: rings to tick, none, one or several (Archive's "What did it
// become?"), each with its short name under it; a ticked one is a full ink dot (the 2026-12-07 mockup). color: the
// full dot's color (ink unless told).
export function choicesHtml(choices, color = 'currentColor') {
  if (!choices?.items?.length) return '';
  const one = (c) => `<button type="button" class="ask-ring" data-choice="${esc(c.id)}" aria-pressed="${!!c.on}">${RING}<span>${esc(c.label)}</span></button>`;
  return `<h3 class="ask-sh" id="ask-choices">${esc(choices.heading ?? '')}</h3><div class="ask-rings" role="group" aria-labelledby="ask-choices" style="--ring: ${esc(color)}">${choices.items.map(one).join('')}</div>`;
}

// file: { label }: "Add a file" as an underlined word, after the files he picked as chips with the paperclip (as drawn
// in the 2026-12-07 mockup); kept with the note (ui/components/ask.js reads the picker).
export const fileRowHtml = (file) => (file
  ? `<div class="ask-file-row"><span class="ask-chips"></span><button type="button" class="b-second ask-file" data-ask-file>${esc(file.label ?? 'Add a file')}</button><input type="file" class="ask-file-pick" multiple hidden aria-hidden="true" tabindex="-1"></div>`
  : '');

// field: { label, value, placeholder, most, oneLine } adds a box for his words, at most `most` letters (500 unless
// said). A oneLine box answers yes on Return. need: yes waits until something is in the box.
// field.heading shows the box's question over it. photo: a stored file name, shown above the words
// (ui/components/attach.js puts the picture in). choices and file: see above.
// names: { heading, items: [names] }: names to press under the box, each putting itself in it (New stage's "Names you
// have used"). Only real names: no catch-all.
export function namesHtml(names) {
  if (!names?.items?.length) return '';
  return `<h3 class="ask-sh" id="ask-names">${esc(names.heading ?? '')}</h3><div class="ask-names" role="group" aria-labelledby="ask-names">${names.items.map((n) => `<button type="button" class="ask-name" data-fill="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
}

// picks: [{ id, label, words }]: big choices, one under the other; pressing one answers with its id (Share's PDF,
// Card and Link). picture: a picture's address to show above the title (a card or a PDF's first page, made just now).
// yes: '' leaves the yes button out (when the picks are the answers).
export function picksHtml(picks) {
  if (!picks?.length) return '';
  return `<div class="ask-picks">${picks.map((p) => `<button type="button" class="ask-pick" data-ask-pick="${esc(p.id)}"><b>${esc(p.label)}</b>${p.words ? `<span>${esc(p.words)}</span>` : ''}</button>`).join('')}</div>`;
}

export function askHtml({ title = '', words = '', field = null, names = null, photo = '', picture = '', picks = null, choices = null, color, file = null, yes = 'Yes', no = 'Not now' } = {}) {
  const most = Math.max(1, Math.min(500, Math.round(Number(field?.most) || 500)));
  const box = field
    ? `<label class="${field.heading ? 'ask-sh' : 'visually-hidden'}" for="ask-text">${esc(field.heading ?? field.label ?? 'Your words')}</label><textarea id="ask-text" class="ask-text" rows="${field.oneLine ? 1 : 3}" maxlength="${most}"${field.oneLine ? ' data-one-line=""' : ''}${field.need ? ' data-need=""' : ''} placeholder="${esc(field.placeholder ?? '')}">${esc(field.value ?? '')}</textarea>`
    : '';
  const shown = photo ? `<img class="ask-photo" data-file="${esc(photo)}" alt="">`
    : picture ? `<img class="ask-photo ask-picture" src="${esc(picture)}" alt="">` : '';
  return `<div class="ask" role="alertdialog" aria-modal="true" aria-labelledby="ask-title">${shown}<h2 class="ask-title" id="ask-title">${esc(title)}</h2>`
    + `${words ? `<p class="ask-words">${esc(words)}</p>` : ''}${picksHtml(picks)}${choicesHtml(choices, color)}${box}${namesHtml(names)}${fileRowHtml(file)}`
    + `<div class="ask-buttons">${yes ? `<button type="button" class="b-main ask-yes" data-ask="yes">${esc(yes)}</button>` : ''}<button type="button" class="b-second" data-ask="no">${esc(no)}</button></div></div>`;
}

// The files he picked in the popup: a white chip each, the paperclip and its name, and a way to take it off again.
export function chipsHtml(names) {
  if (!names?.length) return '';
  return names.map((name, i) => `<span class="ask-chip">${icon('attach', 16)}<span>${esc(name)}</span><button type="button" data-unpick="${i}" aria-label="Take off ${esc(name)}">×</button></span>`).join('');
}
