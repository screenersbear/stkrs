// Opens "How it works" (ui/logic/how-html.mjs) as a sheet: by itself the first time STKRS opens on this device, and
// from Options any time. Closing it remembers that he has seen it.
import { openSheet } from '../components/sheet.js';
import { howHtml, opensByItself } from '../logic/how-html.mjs';

const SEEN = 'stkrs-how-seen';

function seen() { try { return localStorage.getItem(SEEN) === '1'; } catch { return false; } }
function remember() { try { localStorage.setItem(SEEN, '1'); } catch { /* private window: it may show again */ } }

export function openHow() {
  const sheet = openSheet({ html: howHtml(), label: 'How it works', onClose: remember });
  sheet.el.addEventListener('click', (event) => { if (event.target.closest('[data-act="close"]')) sheet.close(); });
  return sheet;
}

// Gives the sheet when it opened, else undefined.
export function openHowFirstTime() {
  if (opensByItself({ seen: seen(), automated: navigator.webdriver === true })) return openHow();
  return undefined;
}
