// The calls to GitHub, and what each kind of trouble is called (2026-12-24).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readTree, SyncError, writeFile } from '../../ui/data/github.js';

const cfg = { key: 'k', repo: 'a/b' };
const says = (status, headers = {}, body = '{}') => vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status, headers })));
const look = (s) => Object.defineProperty(document, 'visibilityState', { value: s, configurable: true });
beforeEach(() => vi.useFakeTimers());
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); look('visible'); });

describe('what went wrong', () => {
  it.each([[401, {}, 'key', 0], [404, {}, 'repo', 0], [403, {}, 'repo', 0], [403, { 'retry-after': '60' }, 'wait', 60], [403, { 'x-ratelimit-remaining': '0' }, 'wait', 120], [429, {}, 'wait', 120], [500, {}, 'server', 0]])('%s %o: %s', async (status, headers, kind, wait) => {
    says(status, headers);
    await expect(writeFile(cfg, 'x', 'y', '', 'm')).rejects.toMatchObject({ kind, wait });
  });
  it('no answer at all: offline', async () => {
    vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch'); });
    await expect(readTree(cfg)).rejects.toMatchObject({ kind: 'offline' });
  });
  it('an answer that never comes is given up after half a minute, a big file after three', async () => {
    vi.stubGlobal('fetch', (_, { signal }) => new Promise((_done, no) => { signal.addEventListener('abort', () => no(new Error('stopped'))); }));
    const small = expect(readTree(cfg)).rejects.toMatchObject({ kind: 'slow' });
    let over = false;
    const big = writeFile(cfg, 'x', 'y'.repeat(70_000), '', 'm').catch((ex) => { over = true; return ex; });
    await vi.advanceTimersByTimeAsync(30_000);
    await small;
    expect(over).toBe(false);
    await vi.advanceTimersByTimeAsync(150_000);
    expect(await big).toBeInstanceOf(SyncError);
  });
});

describe('what is sent', () => {
  it('put away, a small note still goes; a big one goes the plain way', async () => {
    look('hidden');
    says(200, {}, '{"content":{"sha":"s"}}');
    await writeFile(cfg, 'x', 'y', '', 'm');
    await writeFile(cfg, 'x', 'y'.repeat(70_000), '', 'm');
    expect(fetch.mock.calls.map(([, o]) => !!o.keepalive)).toEqual([true, false]);
  });
  it('a list cut short says so, and is asked for again next time', async () => {
    says(200, { etag: 'e1' }, '{"tree":[],"truncated":true}');
    expect(await readTree(cfg)).toMatchObject({ partial: true, etag: '' });
    says(200, { etag: 'e1' }, '{"tree":[]}');
    expect(await readTree(cfg)).toMatchObject({ partial: false, etag: 'e1' });
  });
});
