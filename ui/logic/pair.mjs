// PAIRING THE PHONE (docs/SYNC.md). The phone version runs from the public GitHub Pages site but keeps his scraps in
// his PRIVATE repo, so it needs a key that can only reach that one repo. The Mac shows the key once as a code to scan;
// the link carries it after a "#", which a browser never sends to any server. These are the pure parts.

// His one private sync repository, shared with his other apps (Starky, 2026-12-03); the scraps are in its stkrs/scraps.
export const DATA_REPO = 'screenersbear/rounds-data';
export const SITE = 'https://screenersbear.github.io/stkrs/';

// The notes had a repo of their own until 3 December 2026 (bandwagon-scraps, then stkrs-scraps). A phone paired before
// then, or an old pairing link, still names it: it's read as the one repo now, and an old key that can't reach it
// asks to pair again.
const OLD_REPOS = Object.freeze({ 'screenersbear/bandwagon-scraps': DATA_REPO, 'screenersbear/stkrs-scraps': DATA_REPO });
export const renamedRepo = (repo) => (Object.prototype.hasOwnProperty.call(OLD_REPOS, repo) ? OLD_REPOS[repo] : repo);

const b64url = (text) => btoa(unescape(encodeURIComponent(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (text) => decodeURIComponent(escape(atob(text.replace(/-/g, '+').replace(/_/g, '/'))));

// A fine-grained key ("github_pat_…") or a classic one ("ghp_…"), of a believable length, with nothing else in it.
export const looksLikeKey = (key) => typeof key === 'string' && /^(github_pat_[A-Za-z0-9_]{50,}|ghp_[A-Za-z0-9]{30,})$/.test(key.trim());
export const validRepo = (repo) => typeof repo === 'string' && /^[\w.-]+\/[\w.-]+$/.test(repo);

// The link the code holds.
export function pairLink({ key, repo = DATA_REPO, site = SITE }) {
  if (!looksLikeKey(key) || !validRepo(repo)) return null;
  return `${site}#pair=${b64url(JSON.stringify({ k: key.trim(), r: repo }))}`;
}

// { key, repo } from a page's #hash, or null.
export function readPair(hash) {
  const m = /(?:^#|&)pair=([A-Za-z0-9_-]+)/.exec(String(hash ?? ''));
  if (!m) return null;
  try {
    const got = JSON.parse(fromB64url(m[1]));
    return looksLikeKey(got.k) && validRepo(got.r) ? { key: got.k.trim(), repo: renamedRepo(got.r) } : null;
  } catch {
    return null;
  }
}

// "github_pat_11…x9Qa": enough to tell two keys apart, never enough to use one.
export const masked = (key) => (looksLikeKey(key) ? `${key.slice(0, 13)}…${key.slice(-4)}` : '');

// GitHub's page for a new key, filled in as far as GitHub allows (he still picks the one repo and presses Generate).
export const NEW_KEY_URL = 'https://github.com/settings/personal-access-tokens/new?name=STKRS%20phone&description=Lets%20the%20STKRS%20phone%20app%20read%20and%20write%20rounds-data%20only&target_name=screenersbear&expires_in=none&contents=write';
