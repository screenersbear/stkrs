// What this phone is paired with, kept in the page's own storage. On its own, so Settings can use it without the whole
// phone store (the Mac's page never loads that).
import { renamedRepo, validRepo, looksLikeKey } from '../logic/pair.mjs';

const PAIR = 'stkrs-pair';
const OLD_PAIR = 'bandwagon-pair'; // where a phone paired before the rename (2 December 2026) kept it
export function readConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(PAIR) ?? localStorage.getItem(OLD_PAIR) ?? 'null');
    return c && looksLikeKey(c.key) && validRepo(c.repo) ? { ...c, repo: renamedRepo(c.repo) } : null;
  } catch { return null; }
}
export function saveConfig(cfg) { try { localStorage.setItem(PAIR, JSON.stringify(cfg)); localStorage.removeItem(OLD_PAIR); } catch { /* private mode: pairing lasts this visit */ } }
export function forgetConfig() { try { localStorage.removeItem(PAIR); localStorage.removeItem(OLD_PAIR); } catch { /* nothing kept */ } }
