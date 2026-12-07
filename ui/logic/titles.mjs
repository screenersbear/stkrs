// A STICKER'S OWN TITLE (Starky, 2026-12-07: "add the ability to add titles to stickers... after you hit the plus
// it'll have a popup to prompt it, and then an ability to edit it later"). A title is one line he writes himself, kept
// in the note's header (`title:`), so his words stay exactly as he wrote them below it. Without one, a sticker is
// called by its first line, as before. Pure; ui/app.js asks for it after the plus, ui/pages/scrap.js edits it.

export const MOST_TITLE = 120; // letters in a title

// One line, no header marks, at most MOST_TITLE letters.
export const tidyTitle = (value) => String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/^-{3,}/, '').replace(/\s+/g, ' ').trim().slice(0, MOST_TITLE);

// The note with that title (empty words take it off). Unchanged when nothing changes.
export function withTitle(scrap, title, now) {
  if (!scrap) return scrap;
  const next = tidyTitle(title);
  if (next === tidyTitle(scrap.title)) return scrap;
  return { ...scrap, title: next, changed: now };
}
