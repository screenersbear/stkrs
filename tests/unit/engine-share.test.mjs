// @vitest-environment node
// A shared PDF or card on the Mac (Starky, 2026-12-12): the engine keeps it in Downloads and opens it. The tests use
// a temp folder for Downloads and the demo's stand-in, so nothing real is written or opened.
import { afterAll, describe, expect, it } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeApp } from '../../engine/app.mjs';
import { makeDemo } from '../../engine/demo.mjs';
import { makeShareOut } from '../../engine/io/share-out.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'stkrs-share-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('POST /api/share-out', () => {
  const demo = makeDemo();
  const r = makeApp({ ...demo, demo: true }).routes;
  const data = Buffer.from('%PDF-1.4 made up').toString('base64');
  it('hands a shared PDF or card to shareOut', async () => {
    expect(await r['POST /api/share-out']({ name: 'Pier day.pdf', data })).toEqual({ ok: true });
    expect(demo.opened).toContain('share:Pier day.pdf');
  });
  it('turns down a name it would not make, and empty or huge files', async () => {
    expect((await r['POST /api/share-out']({ name: '../x.pdf', data })).code).toBe(400);
    expect((await r['POST /api/share-out']({ name: 'x.sh', data })).code).toBe(400);
    expect((await r['POST /api/share-out']({ name: 'x.pdf', data: '' })).code).toBe(400);
    expect((await r['POST /api/share-out']({ name: 'x.pdf' })).code).toBe(400);
    const big = Buffer.alloc(20 * 1024 * 1024 + 1).toString('base64');
    expect((await r['POST /api/share-out']({ name: 'x.pdf', data: big })).code).toBe(400);
  });
  it('says so when it could not be kept, and without a shareOut', async () => {
    const plain = makeApp({ ...makeDemo(), shareOut: undefined, demo: true }).routes;
    expect(await plain['POST /api/share-out']({ name: 'x.pdf', data })).toEqual({ ok: false, error: 'It could not be kept in Downloads.' });
  });
});

describe('makeShareOut', () => {
  it('keeps the file under a free name, never over one kept before', async () => {
    const dir = join(tmp, 'Downloads');
    const opened = [];
    const out = makeShareOut(dir, async (path) => { opened.push(path); return true; });
    expect(await out('Pier.pdf', Buffer.from('one'))).toBe(true);
    await out('Pier.pdf', Buffer.from('two'));
    expect(readdirSync(dir).sort()).toEqual(['Pier 2.pdf', 'Pier.pdf']);
    expect(readFileSync(join(dir, 'Pier 2.pdf'), 'utf8')).toBe('two');
    expect(opened).toEqual([join(dir, 'Pier.pdf'), join(dir, 'Pier 2.pdf')]);
  });
  it('answers false when the folder cannot be made', async () => {
    writeFileSync(join(tmp, 'a-file'), 'not a folder');
    expect(await makeShareOut(join(tmp, 'a-file', 'Downloads'), async () => true)('x.pdf', Buffer.from('x'))).toBe(false);
  });
});
