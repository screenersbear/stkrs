// The phone's own storage when it goes wrong (2026-12-24): a save cut off for lack of space, a connection iOS dropped.
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A small stand-in for the browser's IndexedDB: one store of values, and switches for what goes wrong.
const world = { opened: 0, data: new Map(), cut: false, dead: false, refuse: false, last: null };
const soon = (run) => setTimeout(run, 0);
const indexedDB = { open() {
  const req = {};
  world.opened += 1;
  let dead = false;
  const database = { close() { dead = true; }, kill() { dead = true; }, transaction() {
    if (dead) throw new DOMException('The database connection is closing.', 'InvalidStateError');
    const tx = { error: null };
    const cut = world.cut;
    soon(() => { if (cut) { tx.error = new DOMException('full', 'QuotaExceededError'); tx.onabort?.(); } else tx.oncomplete?.(); });
    tx.objectStore = () => ({ get: (k) => ({ result: world.data.get(k) }), put: (v, k) => { if (!cut) world.data.set(k ?? v.id, v); return {}; } });
    return tx;
  } };
  world.last = database;
  soon(() => { if (world.refuse) { req.error = new Error('no'); req.onerror?.(); } else { req.result = database; req.onsuccess?.(); } });
  return req;
} };

let idb;
beforeEach(async () => {
  Object.assign(world, { opened: 0, data: new Map(), cut: false, refuse: false, last: null });
  vi.stubGlobal('indexedDB', indexedDB);
  vi.resetModules();
  idb = await import('../../ui/data/idb.js');
});

describe('the phone storage', () => {
  it('keeps one connection while it works', async () => {
    await idb.putScrap({ id: 'a', text: 'one' });
    expect(await idb.getScrap('a')).toEqual({ id: 'a', text: 'one' });
    expect(world.opened).toBe(1);
  });
  it('says so when a save is cut off, and saves again once there is room', async () => {
    world.cut = true;
    await expect(idb.putScrap({ id: 'a' })).rejects.toThrow('full');
    world.cut = false;
    await idb.putScrap({ id: 'a' });
    expect(await idb.getScrap('a')).toEqual({ id: 'a' });
  });
  it('opens a new connection when the old one was dropped', async () => {
    await idb.putScrap({ id: 'a' });
    world.last.kill();
    expect(await idb.getScrap('a')).toEqual({ id: 'a' });
    expect(world.opened).toBe(2);
  });
  it('opens a new one after the browser closed it or wants to change it', async () => {
    await idb.getScrap('a');
    world.last.onclose();
    await idb.getScrap('a');
    world.last.onversionchange();
    await idb.getScrap('a');
    expect(world.opened).toBe(3);
  });
  it('tries again after an open that failed', async () => {
    world.refuse = true;
    await expect(idb.getScrap('a')).rejects.toThrow('no');
    world.refuse = false;
    expect(await idb.getScrap('a')).toBe(undefined);
  });
});
