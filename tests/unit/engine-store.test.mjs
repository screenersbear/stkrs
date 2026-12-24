// The page on the computer, left open while STKRS updates itself (2026-12-24).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as made from '../../ui/data/engine-store.js';

const makeStore = Object.values(made).find((v) => typeof v === 'function' && v.name.startsWith('make'));
let build;
const fetcher = async () => new Response(JSON.stringify({ ok: true, version: 1, build }));
beforeEach(() => { vi.useFakeTimers(); build = 'one'; });
afterEach(() => vi.useRealTimers());
const watched = (reload, quiet) => {
  const store = makeStore({ fetcher, reload });
  store.watch(() => {}, () => quiet);
};

describe('a page older than its engine', () => {
  const free = { half: () => false, offer: async (run) => run() };
  it('loads the new page when he is not using this one', async () => {
    const reload = vi.fn();
    watched(reload, free);
    await vi.advanceTimersByTimeAsync(6000);
    expect(reload).not.toHaveBeenCalled();
    build = 'two';
    await vi.advanceTimersByTimeAsync(2100);
    expect(reload).toHaveBeenCalled();
  });
  it('waits while he is using it', async () => {
    const reload = vi.fn();
    watched(reload, { half: () => false, offer: async () => {} });
    await vi.advanceTimersByTimeAsync(2100);
    build = 'two';
    await vi.advanceTimersByTimeAsync(6000);
    expect(reload).not.toHaveBeenCalled();
  });
  it('stays when the engine does not say which it is', async () => {
    const reload = vi.fn();
    watched(reload, free);
    await vi.advanceTimersByTimeAsync(2100);
    build = '';
    await vi.advanceTimersByTimeAsync(6000);
    expect(reload).not.toHaveBeenCalled();
  });
});
