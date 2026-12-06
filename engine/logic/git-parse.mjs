// READING WHAT GIT SAYS about the notes folder (a copy of his private sync repo, rounds-data). Pure.
import { FOLDER } from '../../ui/logic/scrap-format.mjs';
import { FILES } from '../../ui/logic/attachments.mjs';

// `git status --porcelain` -> the paths that changed on this Mac (by the app, by him in another editor, or by Mother).
export function changedPaths(porcelain) {
  return String(porcelain ?? '').split('\n').filter((l) => l.length > 3).map((l) => {
    const path = l.slice(3).trim();
    const renamed = path.split(' -> ');
    return renamed.at(-1).replace(/^"|"$/g, '');
  });
}

// `git ls-remote origin refs/heads/main` -> main's commit on GitHub, or null.
export function remoteHead(lsRemote) {
  const m = /^([0-9a-f]{40})\s+refs\/heads\/main$/m.exec(String(lsRemote ?? ''));
  return m ? m[1] : null;
}

// `git diff --name-only --diff-filter=U` -> the files a merge left with both sides.
export const conflicted = (text) => String(text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);

// A commit message that says what changed, in his words: "From the Mac: 2 scraps".
// The deleted paths in `git status --porcelain` (a D in either column).
export function gonePaths(porcelain) {
  return String(porcelain ?? '').split('\n').filter((l) => l.length > 3 && l.slice(0, 2).includes('D'))
    .map((l) => l.slice(3).trim().replace(/^"|"$/g, ''));
}

// gone: the paths among them that were thrown away, so a throw-away never reads like a new scrap.
export function commitMessage(paths, where = 'the Mac', gone = []) {
  const scraps = (paths ?? []).filter((p) => p.startsWith(`${FOLDER}/`));
  const out = scraps.filter((p) => gone.includes(p)).length;
  const n = scraps.length - out;
  const files = (paths ?? []).filter((p) => p.startsWith(`${FILES}/`)).length; // photos and files on the notes
  const parts = [n ? `${n} scrap${n === 1 ? '' : 's'}` : '', out ? `${out} thrown away` : '', files ? `${files} file${files === 1 ? '' : 's'}` : ''].filter(Boolean);
  return parts.length ? `From ${where}: ${parts.join(', ')}` : `From ${where}`;
}

// How long the Mac waits before its next look at GitHub: every 4 seconds after a change, easing to 8 seconds when
// nothing has happened for a while, so a scrap from the phone is here within seconds either way. A look is one tiny
// request (git ls-remote). quiet: looks in a row with nothing new.
export const nextLookMs = (quiet) => Math.min(8_000, 4_000 + Math.max(0, Math.floor(Number(quiet) || 0) - 5) * 1_000);
