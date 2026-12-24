// THE ONE FILE ON THE PHONE THAT TALKS TO GITHUB (Rounds' design): his private sync repo (rounds-data), through GitHub's
// API, with the key from pairing (cfg: { repo, key }). Only these calls, only that repo.

import { pathInUrl } from '../logic/file-names.mjs';

const API = 'https://api.github.com';

// kind: offline; key or repo (pair again); wait (GitHub asked for a pause, of `wait` seconds); server or slow (this one
// call went wrong, the next may not).
export class SyncError extends Error {
  constructor(message, kind, wait = 0) { super(message); this.kind = kind; this.wait = wait; }
}
const PATIENCE = 30_000; // ms before a call that never answers is given up; a photo or a file on its way gets longer
const LONG = 180_000;
const SMALL = 60_000; // letters a browser still sends for a page being put away (keepalive)

async function call(cfg, path, { headers = {}, ...opts } = {}) {
  const stop = typeof AbortController === 'function' ? new AbortController() : null;
  const big = (opts.body?.length ?? 0) > SMALL || headers.Accept === 'application/vnd.github.raw';
  const timer = setTimeout(() => stop?.abort(), big ? LONG : PATIENCE);
  const leaving = !big && !!opts.body && document.visibilityState === 'hidden'; // STKRS was just put away: it still goes
  try {
    return await fetch(`${API}${path}`, { cache: 'no-store', ...opts, ...(leaving ? { keepalive: true } : {}), ...(stop ? { signal: stop.signal } : {}),
      headers: { Authorization: `Bearer ${cfg.key}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...headers } });
  } catch {
    if (stop?.signal.aborted) throw new SyncError('GitHub is slow to answer. Your notes wait here and go by themselves.', 'slow');
    throw new SyncError("Offline. Notes wait on this device and send when you're back.", 'offline');
  } finally { clearTimeout(timer); }
}

function explain(res) {
  if (res.status === 401) return new SyncError('GitHub turned the phone key down. Pair again from STKRS on your Mac.', 'key');
  const after = Number(res.headers.get('retry-after')) || 0;
  if (res.status === 429 || (res.status === 403 && (after || res.headers.get('x-ratelimit-remaining') === '0'))) return new SyncError('GitHub asked for a pause. Sync carries on in a few minutes.', 'wait', after || 120);
  if (res.status === 403 || res.status === 404) return new SyncError("The phone key can't reach your notes repo. Pair again from your Mac.", 'repo');
  return new SyncError(`GitHub answered with an error (${res.status}). It tries again by itself.`, 'server');
}

export function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

// Every file in the repo: { changed: false } when nothing moved since etag (that answer costs nothing), else
// { changed: true, etag, tree, partial }. partial: GitHub cut the list short, so a note not on it may still be there.
export async function readTree(cfg, etag = '') {
  const res = await call(cfg, `/repos/${cfg.repo}/git/trees/main?recursive=1`, { headers: etag ? { 'If-None-Match': etag } : {} });
  if (res.status === 304) return { changed: false };
  if (res.status === 409 || res.status === 404) {
    const repo = await call(cfg, `/repos/${cfg.repo}`);
    if (repo.ok) return { changed: true, etag: '', tree: [] }; // the repo is there but still empty
    throw explain(repo);
  }
  if (!res.ok) throw explain(res);
  const got = await res.json();
  return { changed: true, etag: got.truncated ? '' : res.headers.get('etag') ?? '', tree: got.tree ?? [], partial: !!got.truncated };
}

export async function readBlob(cfg, sha) {
  const res = await call(cfg, `/repos/${cfg.repo}/git/blobs/${sha}`);
  if (!res.ok) throw explain(res);
  const got = await res.json();
  return fromBase64(got.content ?? '');
}

// A file's text and version now, or null when there is none.
export async function readFile(cfg, path) {
  const res = await call(cfg, `/repos/${cfg.repo}/contents/${pathInUrl(path)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw explain(res);
  const got = await res.json();
  return { sha: got.sha, text: fromBase64(got.content ?? '') };
}

const put = (cfg, path, content, sha, message) => call(cfg, `/repos/${cfg.repo}/contents/${pathInUrl(path)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message, content, ...(sha ? { sha } : {}) }) });

// Writes over the version sha (none for a new file). Its new version, or null when GitHub has a newer one.
export const writeFile = (cfg, path, text, sha, message) => writeBase64(cfg, path, toBase64(text), sha, message);

// The same, for bytes already in base64 (a photo or a file on a note).
export async function writeBase64(cfg, path, content, sha, message) {
  const res = await put(cfg, path, content, sha, message);
  if (res.status === 409 || res.status === 422) return null;
  if (!res.ok) throw explain(res);
  return (await res.json()).content.sha;
}

// Sends a new photo or file. True once it is in the repo (422: it was there already); false when GitHub was busy with
// another device's write (409), so it has to be sent again.
export async function sendNewFile(cfg, path, content, message) {
  const res = await put(cfg, path, content, undefined, message);
  if (res.status === 409) return false;
  if (!res.ok && res.status !== 422) throw explain(res);
  return true;
}

// A photo or file's bytes, as a Blob, or null when there is none.
export async function readRaw(cfg, path) {
  const res = await call(cfg, `/repos/${cfg.repo}/contents/${pathInUrl(path)}`, { headers: { Accept: 'application/vnd.github.raw' } });
  if (res.status === 404) return null;
  if (!res.ok) throw explain(res);
  return res.blob();
}

export async function deleteFile(cfg, path, sha, message) {
  const res = await call(cfg, `/repos/${cfg.repo}/contents/${pathInUrl(path)}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, sha }) });
  if (res.status === 404) return true;
  if (res.status === 409 || res.status === 422) return false;
  if (!res.ok) throw explain(res);
  return true;
}
