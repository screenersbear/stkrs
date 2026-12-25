// A STICKER'S OWN TITLE (Starky, 2026-12-07: "add the ability to add titles to stickers... after you hit the plus
// it'll have a popup to prompt it, and then an ability to edit it later"). A title is one line he writes himself, kept
// in the note's header (`title:`), so his words stay exactly as he wrote them below it. Without one, a sticker is
// called by its first line, as before. Pure; ui/app.js asks for it after the plus, ui/pages/scrap.js edits it.

import { sorted } from './sort.mjs';

export const MOST_TITLE = 120; // letters in a title

// One line, no header marks, at most MOST_TITLE letters.
export const tidyTitle = (value) => String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/^-{3,}/, '').replace(/\s+/g, ' ').trim().slice(0, MOST_TITLE);

// Words too long for a title (a paragraph typed or pasted there): the title ends at a space, and what is over goes on in
// the note, so nothing is cut off (2026-12-24: everything past 120 letters was lost). { title, over }.
export function splitTitle(value) {
  const words = String(value ?? '').replace(/^-{3,}/, '').replace(/\s+/g, ' ').trim();
  if (words.length <= MOST_TITLE) return { title: words, over: '' };
  const space = words.lastIndexOf(' ', MOST_TITLE);
  const at = space > 0 ? space : MOST_TITLE;
  return { title: words.slice(0, at).trim(), over: words.slice(at).trim() };
}

// The note with that title (empty words take it off). Unchanged when nothing changes. What is over goes on top of its
// words: a thing to do on a checklist, a line of its own on anything else. The title counts for its shelf.
export function withTitle(scrap, title, now) {
  if (!scrap) return scrap;
  const { title: next, over } = splitTitle(title);
  if (!over && next === tidyTitle(scrap.title)) return scrap;
  const text = !over ? scrap.text : [scrap.kind === 'list' ? `- [ ] ${over}` : over, scrap.text].filter(Boolean).join('\n');
  return sorted({ ...scrap, title: next, text, changed: now });
}
