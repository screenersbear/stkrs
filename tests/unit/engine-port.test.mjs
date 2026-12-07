// @vitest-environment node
// The Mac app's page keeps the same address each time (Starky, 2026-12-07: "I keep getting the popup with the app
// overview every time i open"). The engine took a new port at every start, so the page's own memory (How it works
// seen, Text size) started empty each time. Now the app asks for one fixed port, and only takes another when that one
// is busy.
import { afterAll, describe, expect, it } from 'vitest';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { APP_PORT, portFor } from '../../engine/logic/ports.mjs';
import { startServer } from '../../engine/server.mjs';

const ui = mkdtempSync(join(tmpdir(), 'stkrs-port-'));
const open = [];
afterAll(() => { for (const s of open) s.close(); rmSync(ui, { recursive: true, force: true }); });

describe('portFor', () => {
  it('the Mac app gets the same fixed port every time', () => {
    expect(portFor({ app: true })).toBe(APP_PORT);
    expect(portFor({ app: true })).toBe(portFor({ app: true }));
  });
  it('the fixed port stays clear of the ones the tests and other apps use', () => {
    expect([0, 4173, 4192, 4380, 4391]).not.toContain(APP_PORT);
    expect(APP_PORT).toBeGreaterThan(1024);
    expect(APP_PORT).toBeLessThan(65536);
  });
  it('a --port given by hand wins, for the app too', () => {
    expect(portFor({ flagged: '4380' })).toBe(4380);
    expect(portFor({ flagged: '4380', app: true })).toBe(4380);
    expect(portFor({ flagged: 0, app: true })).toBe(0);
  });
  it('without the app or a port: any free port (0)', () => {
    expect(portFor({})).toBe(0);
    expect(portFor()).toBe(0);
  });
  it('a bad --port is left out', () => {
    for (const bad of ['abc', '-1', '70000', '12.5', '', null]) expect(portFor({ flagged: bad, app: true })).toBe(APP_PORT);
    expect(portFor({ flagged: 'abc' })).toBe(0);
  });
});

describe('startServer on a busy port', () => {
  it('takes another free port and still says it is ready', async () => {
    const blocker = createServer();
    await new Promise((done) => blocker.listen(0, '127.0.0.1', done));
    open.push(blocker);
    const busy = blocker.address().port;
    const got = await new Promise((done) => { open.push(startServer({ uiDir: ui, routes: {}, port: busy, onReady: done })); });
    expect(got).toBeGreaterThan(0);
    expect(got).not.toBe(busy);
  });
  it('uses the port asked for when it is free', async () => {
    const probe = createServer();
    await new Promise((done) => probe.listen(0, '127.0.0.1', done));
    const free = probe.address().port;
    await new Promise((done) => probe.close(done));
    const got = await new Promise((done) => { open.push(startServer({ uiDir: ui, routes: {}, port: free, onReady: done })); });
    expect(got).toBe(free);
  });
});
