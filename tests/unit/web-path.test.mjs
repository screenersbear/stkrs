// @vitest-environment node
// Broken web addresses (2026-12-23): one malformed address, with no key, used to stop the whole engine.
import { request } from 'node:http';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer } from '../../engine/server.mjs';
import { addressOf, fileIn } from '../../engine/logic/web-path.mjs';

describe('addressOf', () => {
  it('reads a normal address, with its path and its question', () => {
    const url = addressOf('/api/file?name=a.png');
    expect(url.pathname).toBe('/api/file');
    expect(url.searchParams.get('name')).toBe('a.png');
  });
  it('reads the shortest address', () => expect(addressOf('/').pathname).toBe('/'));
  it('gives null for one that is not an address', () => {
    expect(addressOf('//')).toBeNull();
    expect(addressOf('http://[')).toBeNull();
  });
});

describe('fileIn', () => {
  const ui = join(tmpdir(), 'app', 'ui');
  it('gives the file inside the folder', () => {
    expect(fileIn(ui, '/index.html')).toBe(join(ui, 'index.html'));
    expect(fileIn(ui, 'pages/a%20b.js')).toBe(join(ui, 'pages', 'a b.js'));
  });
  it('takes a folder written with a slash at its end', () => expect(fileIn(`${ui}/`, '/app.js')).toBe(join(ui, 'app.js')));
  it('gives null for a path that cannot be read', () => {
    expect(fileIn(ui, '/%')).toBeNull();
    expect(fileIn(ui, '/%E0%A4%A')).toBeNull();
  });
  it('gives null for a path out of the folder, or into one beside it with a longer name', () => {
    expect(fileIn(ui, '/..%2Fsecret.txt')).toBeNull();
    expect(fileIn(ui, '/..%2Fui-private%2Fa.txt')).toBeNull();
  });
});

describe('the server, asked for a broken address', () => {
  let top, server, port;
  // fetch would tidy the address first, so it is sent as it is.
  const ask = (path) => new Promise((done, fail) => {
    request({ host: '127.0.0.1', port, path }, (res) => {
      let text = '';
      res.on('data', (part) => { text += part; });
      res.on('end', () => done({ code: res.statusCode, text }));
    }).on('error', fail).end();
  });
  beforeAll(async () => {
    top = mkdtempSync(join(tmpdir(), 'web-path-'));
    for (const name of ['ui', 'ui-private', 'icons']) mkdirSync(join(top, name));
    writeFileSync(join(top, 'ui', 'index.html'), 'the page');
    writeFileSync(join(top, 'ui-private', 'a.txt'), 'private');
    port = await new Promise((onReady) => {
      server = startServer({ uiDir: join(top, 'ui'), iconDir: join(top, 'icons'), routes: {}, token: 'key', onReady });
    });
  });
  afterAll(() => {
    server?.close();
    rmSync(top, { recursive: true, force: true });
  });
  it.each(['/%', '/icons/%', '//', '/..%2Fui-private%2Fa.txt'])('says not found to %s and keeps running', async (path) => {
    expect((await ask(path)).code).toBe(404);
    expect(await ask('/')).toEqual({ code: 200, text: 'the page' });
  });
  it('still asks for the key', async () => expect((await ask('/api/state')).code).toBe(403));
});
