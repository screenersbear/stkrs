// Opens "How it works" (ui/logic/how-html.mjs) as a sheet: by itself the first time STKRS opens on this device, and
// from Options any time. Closing it remembers that he has seen it. The guide's words load only when it opens.
import { openSheet } from '../components/sheet.js';
import { opensByItself } from '../logic/became.mjs';

const SEEN = 'stkrs-how-seen';

function seen() { try { return localStorage.getItem(SEEN) === '1'; } catch { return false; } }
function remember() { try { localStorage.setItem(SEEN, '1'); } catch { /* private window: it may show again */ } }

export async function openHow() {
  const { howHtml } = await import('../logic/how-html.mjs');
  const sheet = openSheet({ html: howHtml(), label: 'How it works', onClose: remember });
  sheet.el.addEventListener('click', (event) => { if (event.target.closest('[data-act="close"]')) sheet.close(); });
  return sheet;
}

// true when it opens by itself now, else false.
export function openHowFirstTime() {
  if (!opensByItself({ seen: seen(), automated: navigator.webdriver === true })) return false;
  openHow();
  return true;
}
